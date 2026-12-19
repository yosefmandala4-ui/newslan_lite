import { D1QueryBuilder, QueryRequest, QueryResult } from '@/lib/d1/query-builder'

async function browserExecutor(req: QueryRequest): Promise<QueryResult> {
    try {
        const res = await fetch('/api/db', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(req),
        })
        const json = await res.json()
        return json as QueryResult
    } catch (err: any) {
        return { data: null, error: { message: err?.message || 'Network error' } }
    }
}

export function createClient() {
    return {
        from(table: string) {
            return new D1QueryBuilder(table, browserExecutor)
        },
        async rpc(fnName: string, args?: Record<string, any>): Promise<QueryResult> {
            try {
                const res = await fetch('/api/db', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ rpc: fnName, args }),
                })
                return (await res.json()) as QueryResult
            } catch (err: any) {
                return { data: null, error: { message: err?.message || 'Network error' } }
            }
        },
        auth: {
            async signInWithPassword({ email, password }: { email: string; password: string }) {
                try {
                    const res = await fetch('/api/auth/login', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, password }),
                    })
                    const json = await res.json()
                    if (!res.ok) {
                        return { data: { user: null, session: null }, error: { message: json.error || 'Login gagal' } }
                    }
                    return { data: { user: json.user, session: { user: json.user } }, error: null }
                } catch (err: any) {
                    return { data: { user: null, session: null }, error: { message: err?.message || 'Login gagal' } }
                }
            },
            async signUp() {
                return {
                    data: { user: null, session: null },
                    error: { message: 'Registrasi publik dinonaktifkan. Hubungi admin.' },
                }
            },
            async signOut() {
                await fetch('/api/auth/logout', { method: 'POST' })
                return { error: null }
            },
            async getUser() {
                try {
                    const res = await fetch('/api/auth/session', { cache: 'no-store' })
                    const json = await res.json()
                    return { data: { user: json.user ?? null }, error: null }
                } catch {
                    return { data: { user: null }, error: null }
                }
            },
            async getSession() {
                try {
                    const res = await fetch('/api/auth/session', { cache: 'no-store' })
                    const json = await res.json()
                    return { data: { session: json.session ?? null }, error: null }
                } catch {
                    return { data: { session: null }, error: null }
                }
            },
            async updateUser() {
                return { data: { user: null }, error: null }
            },
            onAuthStateChange() {
                return { data: { subscription: { unsubscribe: () => {} } } }
            },
        },
    }
}
