import { cookies } from 'next/headers'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { D1QueryBuilder, QueryRequest, QueryResult } from '@/lib/d1/query-builder'
import { executeD1Query } from '@/lib/d1/executor'
import { verifySession, SESSION_COOKIE_NAME } from '@/lib/auth/session'

async function getD1(): Promise<D1Database | null> {
    try {
        const { env } = await getCloudflareContext({ async: true })
        return ((env as any).DB as D1Database) || null
    } catch {
        return null
    }
}

async function serverExecutor(req: QueryRequest): Promise<QueryResult> {
    const db = await getD1()
    if (!db) {
        return { data: null, error: { message: 'D1 database binding (DB) not available' } }
    }
    return executeD1Query(db, req)
}

function makeServerClient(getCookieToken?: () => Promise<string | undefined>) {
    return {
        from(table: string) {
            return new D1QueryBuilder(table, serverExecutor)
        },
        async rpc(fnName: string, args?: Record<string, any>): Promise<QueryResult> {
            const db = await getD1()
            if (!db) {
                return { data: null, error: { message: 'D1 database binding (DB) not available' } }
            }
            if (fnName === 'increment_article_views' && args?.article_id) {
                try {
                    await db
                        .prepare('UPDATE articles SET views_count = COALESCE(views_count, 0) + 1 WHERE id = ?')
                        .bind(args.article_id)
                        .run()
                    return { data: null, error: null }
                } catch (err: any) {
                    return { data: null, error: { message: err?.message || 'RPC error' } }
                }
            }
            return { data: null, error: { message: `Unknown RPC: ${fnName}` } }
        },
        auth: {
            async getUser() {
                const token = getCookieToken ? await getCookieToken() : undefined
                const session = await verifySession(token)
                if (!session) return { data: { user: null }, error: null }
                return {
                    data: {
                        user: {
                            id: session.id,
                            email: session.email,
                            user_metadata: {
                                full_name: session.full_name,
                                role: session.role,
                            },
                        },
                    },
                    error: null,
                }
            },
            async getSession() {
                const token = getCookieToken ? await getCookieToken() : undefined
                const session = await verifySession(token)
                if (!session) return { data: { session: null }, error: null }
                return {
                    data: {
                        session: {
                            user: {
                                id: session.id,
                                email: session.email,
                                user_metadata: {
                                    full_name: session.full_name,
                                    role: session.role,
                                },
                            },
                        },
                    },
                    error: null,
                }
            },
            async signOut() {
                return { error: null }
            },
        },
    }
}

export async function createClient() {
    const cookieStore = await cookies()
    return makeServerClient(async () => cookieStore.get(SESSION_COOKIE_NAME)?.value)
}

export function createPublicClient() {
    return makeServerClient()
}

export function createAdminClient() {
    return makeServerClient()
}
