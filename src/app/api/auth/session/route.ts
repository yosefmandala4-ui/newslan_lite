import { NextRequest, NextResponse } from 'next/server'
import { verifySession, SESSION_COOKIE_NAME } from '@/lib/auth/session'

export async function GET(request: NextRequest) {
    const token = request.cookies.get(SESSION_COOKIE_NAME)?.value
    const session = await verifySession(token)
    if (!session) {
        return NextResponse.json({ user: null, session: null })
    }
    const user = {
        id: session.id,
        email: session.email,
        user_metadata: {
            full_name: session.full_name,
            role: session.role,
        },
    }
    return NextResponse.json({ user, session: { user } })
}
