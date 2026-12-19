import { NextResponse, type NextRequest } from 'next/server'
import { verifySession, SESSION_COOKIE_NAME } from '@/lib/auth/session'

export async function updateSession(request: NextRequest) {
    if (request.nextUrl.pathname.startsWith('/admin')) {
        const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
        const session = await verifySession(token)
        if (!session) {
            const url = request.nextUrl.clone()
            url.pathname = '/auth/login'
            return NextResponse.redirect(url)
        }
    }

    return NextResponse.next({ request })
}
