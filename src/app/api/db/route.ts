import { NextRequest, NextResponse } from 'next/server'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { executeD1Query } from '@/lib/d1/executor'
import { verifySession, SESSION_COOKIE_NAME } from '@/lib/auth/session'
import { QueryRequest } from '@/lib/d1/query-builder'

const PUBLIC_READ_TABLES = new Set([
    'articles',
    'categories',
    'advertisements',
    'banners',
    'site_settings',
    'navigation_links',
    'pages',
    'profiles',
])

export async function POST(request: NextRequest) {
    try {
        const body = (await request.json()) as QueryRequest | { rpc: string; args?: any }

        const { env } = await getCloudflareContext({ async: true })
        const db = (env as any).DB as D1Database | undefined
        if (!db) {
            return NextResponse.json(
                { data: null, error: { message: 'D1 database binding (DB) is not configured' } },
                { status: 500 }
            )
        }

        // Handle RPC
        if ('rpc' in body) {
            if (body.rpc === 'increment_article_views' && body.args?.article_id) {
                await db
                    .prepare('UPDATE articles SET views_count = COALESCE(views_count, 0) + 1 WHERE id = ?')
                    .bind(body.args.article_id)
                    .run()
                return NextResponse.json({ data: null, error: null })
            }
            return NextResponse.json({ data: null, error: { message: `Unknown RPC: ${body.rpc}` } }, { status: 400 })
        }

        const isPublicRead = body.action === 'select' && PUBLIC_READ_TABLES.has(body.table)
        if (!isPublicRead) {
            const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
            const session = await verifySession(token)
            if (!session) {
                return NextResponse.json(
                    { data: null, error: { message: 'Unauthorized: admin login required' } },
                    { status: 401 }
                )
            }
        }

        const result = await executeD1Query(db, body)
        return NextResponse.json(result)
    } catch (err: any) {
        return NextResponse.json(
            { data: null, error: { message: err?.message || 'Internal DB API error' } },
            { status: 500 }
        )
    }
}
