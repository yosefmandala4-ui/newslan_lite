import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

function loadEnvLocal() {
    const envPath = path.resolve(process.cwd(), '.env.local')
    if (!fs.existsSync(envPath)) return {}
    const out = {}
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
        const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
        if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
    }
    return out
}

const env = { ...loadEnvLocal(), ...process.env }
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SERVICE_KEY) {
    console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
    process.exit(1)
}

function fetchBatch(table, offset, limit) {
    const url = `${SUPABASE_URL}/rest/v1/${table}?select=*&limit=${limit}&offset=${offset}`
    const raw = execFileSync(
        'curl.exe',
        [
            '-sS',
            '--max-time',
            '30',
            '-H',
            `apikey: ${SERVICE_KEY}`,
            '-H',
            `Authorization: Bearer ${SERVICE_KEY}`,
            url,
        ],
        { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 }
    )
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
        throw new Error(`Unexpected response for ${table}: ${raw.slice(0, 300)}`)
    }
    return parsed
}

function fetchAll(table) {
    const all = []
    const batchSize = 500
    let offset = 0
    while (true) {
        const rows = fetchBatch(table, offset, batchSize)
        all.push(...rows)
        process.stdout.write(`  ${table}: fetched ${all.length} rows...\r`)
        if (rows.length < batchSize) break
        offset += batchSize
    }
    console.log(`  ${table}: ${all.length} rows total`)
    return all
}

function sqlLit(val) {
    if (val === null || val === undefined) return 'NULL'
    if (typeof val === 'boolean') return val ? '1' : '0'
    if (typeof val === 'number') return Number.isFinite(val) ? String(val) : 'NULL'
    if (typeof val === 'object') {
        return `'${JSON.stringify(val).replace(/'/g, "''")}'`
    }
    return `'${String(val).replace(/'/g, "''")}'`
}

const TABLE_COLS = {
    profiles: ['id', 'username', 'full_name', 'avatar_url', 'role', 'created_at', 'updated_at'],
    advertisements: ['id', 'title', 'type', 'image_url', 'link_url', 'html_content', 'placement', 'is_active', 'created_at', 'updated_at', 'width', 'height'],
    categories: ['id', 'name', 'slug', 'description', 'created_at', 'show_on_home', 'display_order', 'bg_color', 'sidebar_ad_id', 'sidebar_ad_2_id', 'sidebar_ad_3_id'],
    banners: ['id', 'title', 'image_url', 'link_url', 'display_order', 'is_active', 'created_at', 'updated_at'],
    articles: ['id', 'title', 'slug', 'content', 'excerpt', 'featured_image', 'category_id', 'author_id', 'is_premium', 'is_published', 'is_breaking', 'views_count', 'seo_title', 'seo_description', 'created_at', 'updated_at', 'focus_keyword', 'source_url', 'product_placement'],
    site_settings: ['id', 'setting_key', 'setting_value', 'created_at', 'updated_at'],
    navigation_links: ['id', 'label', 'url', 'icon', 'display_order', 'is_active', 'location', 'created_at'],
}

const tables = Object.keys(TABLE_COLS)
const seedDir = path.resolve(process.cwd(), 'db/seed')
fs.mkdirSync(seedDir, { recursive: true })
for (const f of fs.readdirSync(seedDir)) {
    if (f.endsWith('.sql')) fs.unlinkSync(path.join(seedDir, f))
}

const statements = []
let supabaseStorageImages = 0
let base64Images = 0

for (const table of tables) {
    const rows = fetchAll(table)
    const cols = TABLE_COLS[table]

    if (table === 'articles') {
        for (const r of rows) {
            if (typeof r.featured_image === 'string') {
                if (r.featured_image.includes('supabase.co/storage')) supabaseStorageImages++
                if (r.featured_image.startsWith('data:image')) base64Images++
            }
            if (typeof r.content === 'string' && r.content.includes('data:image')) {
                base64Images++
            }
        }
    }

    for (const row of rows) {
        const vals = cols.map((c) => sqlLit(row[c]))
        statements.push(`INSERT OR REPLACE INTO ${table} (${cols.join(', ')}) VALUES (${vals.join(', ')});`)
    }
}

// Split into ~50-statement chunks (~200KB each) so wrangler d1 execute never times out
const CHUNK_SIZE = 50
let fileIdx = 1
for (let i = 0; i < statements.length; i += CHUNK_SIZE) {
    const slice = statements.slice(i, i + CHUNK_SIZE)
    const fname = `seed-${String(fileIdx).padStart(3, '0')}.sql`
    fs.writeFileSync(path.join(seedDir, fname), slice.join('\n') + '\n', 'utf8')
    fileIdx++
}

console.log(`\nSaved ${fileIdx - 1} SQL chunk files in ${seedDir} (${statements.length} statements total)`)
console.log(`Articles with supabase.co/storage featured_image: ${supabaseStorageImages}`)
console.log(`Articles with base64 data:image: ${base64Images}`)
