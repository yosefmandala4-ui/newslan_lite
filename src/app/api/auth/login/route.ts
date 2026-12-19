import { NextRequest, NextResponse } from 'next/server'
import { getCloudflareContext } from '@opennextjs/cloudflare'
import { signSession, verifyPassword, SESSION_COOKIE_NAME } from '@/lib/auth/session'

export async function POST(request: NextRequest) {
    try {
        const { email, password } = await request.json()
        if (!email || !password) {
            return NextResponse.json({ error: 'Email dan password wajib diisi' }, { status: 400 })
        }

        const normalizedEmail = String(email).trim().toLowerCase()

        // 1. Check D1 profiles table
        let userRow: any = null
        try {
            const { env } = await getCloudflareContext({ async: true })
            const db = (env as any).DB as D1Database | undefined
            if (db) {
                userRow = await db
                    .prepare('SELECT id, email, username, full_name, role, password_hash FROM profiles WHERE LOWER(email) = ? OR LOWER(username) = ? LIMIT 1')
                    .bind(normalizedEmail, normalizedEmail)
                    .first()
            }
        } catch (err) {
            console.warn('[auth/login] D1 lookup failed:', err)
        }

        let authenticatedUser: { id: string; email: string; role: string; full_name?: string } | null = null

        if (userRow && userRow.password_hash) {
            const valid = await verifyPassword(password, userRow.password_hash)
            if (valid) {
                authenticatedUser = {
                    id: userRow.id,
                    email: userRow.email || normalizedEmail,
                    role: userRow.role || 'admin',
                    full_name: userRow.full_name || userRow.username || 'Admin',
                }
            }
        }

        // 2. Fallback to env ADMIN_EMAIL / ADMIN_PASSWORD (useful right after migration)
        if (!authenticatedUser) {
            const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
            const envPass = process.env.ADMIN_PASSWORD || ''
            if (envEmail && envPass && normalizedEmail === envEmail && password === envPass) {
                authenticatedUser = {
                    id: userRow?.id || '00000000-0000-0000-0000-000000000001',
                    email: envEmail,
                    role: userRow?.role || 'admin',
                    full_name: userRow?.full_name || 'Admin',
                }
            }
        }

        if (!authenticatedUser) {
            return NextResponse.json({ error: 'Email atau password salah' }, { status: 401 })
        }

        const token = await signSession(authenticatedUser)
        const response = NextResponse.json({
            user: {
                id: authenticatedUser.id,
                email: authenticatedUser.email,
                user_metadata: { full_name: authenticatedUser.full_name, role: authenticatedUser.role },
            },
        })

        response.cookies.set(SESSION_COOKIE_NAME, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            path: '/',
            maxAge: 60 * 60 * 24 * 7,
        })

        return response
    } catch (err: any) {
        return NextResponse.json({ error: err?.message || 'Login gagal' }, { status: 500 })
    }
}
