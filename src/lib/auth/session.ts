export const SESSION_COOKIE_NAME = 'newslan_admin_session'

export interface AdminSession {
    id: string
    email: string
    role: string
    full_name?: string
    exp: number
}

function getSecret(): string {
    return (
        process.env.ADMIN_SESSION_SECRET ||
        process.env.FLAZZ_INTERNAL_SECRET ||
        'newslan-d1-admin-session-secret'
    )
}

function toBase64Url(bytes: Uint8Array): string {
    let bin = ''
    for (let i = 0; i < bytes.length; i++) {
        bin += String.fromCharCode(bytes[i])
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(str: string): Uint8Array {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4)
    const bin = atob(b64)
    const out = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) {
        out[i] = bin.charCodeAt(i)
    }
    return out
}

async function getHmacKey(usage: 'sign' | 'verify'): Promise<CryptoKey> {
    const enc = new TextEncoder().encode(getSecret())
    return crypto.subtle.importKey('raw', enc, { name: 'HMAC', hash: 'SHA-256' }, false, [usage])
}

export async function signSession(payload: Omit<AdminSession, 'exp'>, ttlSeconds = 60 * 60 * 24 * 7): Promise<string> {
    const fullPayload: AdminSession = {
        ...payload,
        exp: Date.now() + ttlSeconds * 1000,
    }
    const dataBytes = new TextEncoder().encode(JSON.stringify(fullPayload))
    const dataB64 = toBase64Url(dataBytes)
    const key = await getHmacKey('sign')
    const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(dataB64))
    const sigB64 = toBase64Url(new Uint8Array(sigBuf))
    return `${dataB64}.${sigB64}`
}

export async function verifySession(token: string | undefined | null): Promise<AdminSession | null> {
    if (!token || !token.includes('.')) return null
    try {
        const [dataB64, sigB64] = token.split('.')
        if (!dataB64 || !sigB64) return null

        const key = await getHmacKey('verify')
        const ok = await crypto.subtle.verify(
            'HMAC',
            key,
            fromBase64Url(sigB64),
            new TextEncoder().encode(dataB64)
        )
        if (!ok) return null

        const decoded = JSON.parse(new TextDecoder().decode(fromBase64Url(dataB64))) as AdminSession
        if (!decoded.exp || decoded.exp < Date.now()) return null
        return decoded
    } catch {
        return null
    }
}

export async function hashPassword(password: string, existingSalt?: string): Promise<string> {
    const saltBytes = existingSalt
        ? fromBase64Url(existingSalt)
        : crypto.getRandomValues(new Uint8Array(16))
    const keyMaterial = await crypto.subtle.importKey(
        'raw',
        new TextEncoder().encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
    )
    const derived = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
        keyMaterial,
        256
    )
    return `pbkdf2$${toBase64Url(saltBytes)}$${toBase64Url(new Uint8Array(derived))}`
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
    if (!storedHash) return false
    if (storedHash.startsWith('pbkdf2$')) {
        const parts = storedHash.split('$')
        if (parts.length !== 3) return false
        const candidate = await hashPassword(password, parts[1])
        return candidate === storedHash
    }
    return password === storedHash
}
