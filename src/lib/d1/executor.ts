import { FilterItem, QueryRequest, QueryResult } from './query-builder'

const BOOL_COLS = new Set([
    'is_published',
    'is_breaking',
    'is_premium',
    'is_active',
    'show_on_home',
    'is_footer',
])

const ALLOWED_TABLES = new Set([
    'articles',
    'categories',
    'advertisements',
    'banners',
    'site_settings',
    'navigation_links',
    'pages',
    'profiles',
])

function safeIdent(name: string): string {
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
        throw new Error(`Invalid SQL identifier: ${name}`)
    }
    return name
}

function toSqlVal(val: any): any {
    if (val === undefined) return null
    if (typeof val === 'boolean') return val ? 1 : 0
    if (val !== null && typeof val === 'object' && !(val instanceof Date)) {
        return JSON.stringify(val)
    }
    if (val instanceof Date) return val.toISOString()
    return val
}

function hydrateRow(row: Record<string, any> | null): Record<string, any> | null {
    if (!row) return null
    const out: Record<string, any> = {}
    for (const [k, v] of Object.entries(row)) {
        if (BOOL_COLS.has(k) && (v === 0 || v === 1)) {
            out[k] = v === 1
        } else {
            out[k] = v
        }
    }
    return out
}

interface ParsedRelation {
    alias: string
    table: string
    fkCol?: string // explicit !fk_col
    cols: string[]
}

function parseSelect(columnsStr?: string): { baseCols: string[]; relations: ParsedRelation[] } {
    if (!columnsStr || columnsStr.trim() === '*') {
        return { baseCols: ['*'], relations: [] }
    }

    // Split top-level commas (ignoring commas inside parentheses)
    const parts: string[] = []
    let cur = ''
    let depth = 0
    for (const ch of columnsStr) {
        if (ch === '(') depth++
        else if (ch === ')') depth--
        if (ch === ',' && depth === 0) {
            if (cur.trim()) parts.push(cur.trim())
            cur = ''
        } else {
            cur += ch
        }
    }
    if (cur.trim()) parts.push(cur.trim())

    const baseCols: string[] = []
    const relations: ParsedRelation[] = []

    for (const part of parts) {
        const relMatch = part.match(/^([a-zA-Z_][a-zA-Z0-9_]*)(?::([a-zA-Z_][a-zA-Z0-9_]*))?(?:!([a-zA-Z_][a-zA-Z0-9_]*))?\(([^)]*)\)$/)
        if (relMatch) {
            const [, first, second, fkHint, inner] = relMatch
            const alias = first
            const table = second || first
            const cols = inner
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean)
            relations.push({
                alias,
                table: safeIdent(table),
                fkCol: fkHint ? safeIdent(fkHint) : undefined,
                cols: cols.length ? cols : ['*'],
            })
        } else {
            baseCols.push(part === '*' ? '*' : safeIdent(part))
        }
    }

    return {
        baseCols: baseCols.length ? baseCols : ['*'],
        relations,
    }
}

function buildWhere(filters: FilterItem[], targetPrefix?: string): { sql: string; params: any[] } {
    const clauses: string[] = []
    const params: any[] = []

    for (const f of filters) {
        const colName = f.col || ''
        // Separate foreign-table filters (e.g. articles.is_published) from base-table filters
        if (targetPrefix) {
            if (!colName.startsWith(`${targetPrefix}.`)) continue
        } else {
            if (colName.includes('.')) continue
        }

        const cleanCol = targetPrefix ? colName.slice(targetPrefix.length + 1) : colName

        if (f.type === 'or') {
            // Simple PostgREST OR parser: e.g. "title.ilike.%foo%,content.ilike.%foo%"
            const expr = String(f.val || '')
            const subParts = expr.split(',').map((s) => s.trim()).filter(Boolean)
            const orClauses: string[] = []
            for (const sp of subParts) {
                const m = sp.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\.(eq|neq|ilike|like)\.(.*)$/)
                if (m) {
                    const [, c, op, v] = m
                    const sc = safeIdent(c)
                    if (op === 'eq') {
                        orClauses.push(`${sc} = ?`)
                        params.push(toSqlVal(v))
                    } else if (op === 'neq') {
                        orClauses.push(`${sc} != ?`)
                        params.push(toSqlVal(v))
                    } else {
                        orClauses.push(`${sc} LIKE ?`)
                        params.push(v)
                    }
                }
            }
            if (orClauses.length) {
                clauses.push(`(${orClauses.join(' OR ')})`)
            }
            continue
        }

        const sc = safeIdent(cleanCol)
        switch (f.type) {
            case 'eq':
                if (f.val === null) clauses.push(`${sc} IS NULL`)
                else {
                    clauses.push(`${sc} = ?`)
                    params.push(toSqlVal(f.val))
                }
                break
            case 'neq':
                if (f.val === null) clauses.push(`${sc} IS NOT NULL`)
                else {
                    clauses.push(`${sc} != ?`)
                    params.push(toSqlVal(f.val))
                }
                break
            case 'gt':
                clauses.push(`${sc} > ?`)
                params.push(toSqlVal(f.val))
                break
            case 'gte':
                clauses.push(`${sc} >= ?`)
                params.push(toSqlVal(f.val))
                break
            case 'lt':
                clauses.push(`${sc} < ?`)
                params.push(toSqlVal(f.val))
                break
            case 'lte':
                clauses.push(`${sc} <= ?`)
                params.push(toSqlVal(f.val))
                break
            case 'like':
            case 'ilike':
                clauses.push(`${sc} LIKE ?`)
                params.push(String(f.val))
                break
            case 'in': {
                const arr = Array.isArray(f.val) ? f.val : []
                if (arr.length === 0) {
                    clauses.push('1 = 0')
                } else {
                    clauses.push(`${sc} IN (${arr.map(() => '?').join(', ')})`)
                    arr.forEach((v) => params.push(toSqlVal(v)))
                }
                break
            }
            case 'is':
                if (f.val === null) clauses.push(`${sc} IS NULL`)
                else {
                    clauses.push(`${sc} IS ?`)
                    params.push(toSqlVal(f.val))
                }
                break
            case 'not':
                if (f.op === 'is' && f.val === null) clauses.push(`${sc} IS NOT NULL`)
                else {
                    clauses.push(`NOT (${sc} = ?)`)
                    params.push(toSqlVal(f.val))
                }
                break
        }
    }

    return {
        sql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
        params,
    }
}

export async function executeD1Query(db: D1Database, req: QueryRequest): Promise<QueryResult> {
    try {
        const table = safeIdent(req.table)
        if (!ALLOWED_TABLES.has(table)) {
            return { data: null, error: { message: `Table not allowed: ${table}` } }
        }

        if (req.action === 'select') {
            const { baseCols, relations } = parseSelect(req.columns)
            const where = buildWhere(req.filters)

            let totalCount: number | null = null
            if (req.count === 'exact') {
                const countSql = `SELECT COUNT(*) AS cnt FROM ${table} ${where.sql}`
                const countRes = await db.prepare(countSql).bind(...where.params).first<{ cnt: number }>()
                totalCount = countRes?.cnt ?? 0
            }

            if (req.head) {
                return { data: null, error: null, count: totalCount }
            }

            // Ensure FK columns needed for relations are selected
            const selectCols = [...baseCols]
            if (!selectCols.includes('*')) {
                for (const rel of relations) {
                    if (rel.fkCol && !selectCols.includes(rel.fkCol)) {
                        selectCols.push(rel.fkCol)
                    } else if (rel.table === 'categories' && table === 'articles' && !selectCols.includes('category_id')) {
                        selectCols.push('category_id')
                    } else if (rel.table === 'profiles' && table === 'articles' && !selectCols.includes('author_id')) {
                        selectCols.push('author_id')
                    } else if (rel.table === 'articles' && table === 'categories' && !selectCols.includes('id')) {
                        selectCols.push('id')
                    }
                }
            }

            const baseOrders = req.orders.filter((o) => !o.foreignTable)
            const orderSql = baseOrders.length
                ? `ORDER BY ${baseOrders.map((o) => `${safeIdent(o.col)} ${o.ascending ? 'ASC' : 'DESC'}`).join(', ')}`
                : ''

            let limitSql = ''
            const limitParams: any[] = []
            if (req.range) {
                const limit = req.range.to - req.range.from + 1
                limitSql = 'LIMIT ? OFFSET ?'
                limitParams.push(limit, req.range.from)
            } else if (req.limit !== undefined) {
                limitSql = 'LIMIT ?'
                limitParams.push(req.limit)
            } else if (req.single) {
                limitSql = 'LIMIT 1'
            }

            const sql = `SELECT ${selectCols.join(', ')} FROM ${table} ${where.sql} ${orderSql} ${limitSql}`
            const res = await db.prepare(sql).bind(...where.params, ...limitParams).all<Record<string, any>>()
            let rows = (res.results || []).map((r) => hydrateRow(r)!)

            // Resolve nested relations
            if (relations.length > 0 && rows.length > 0) {
                for (const rel of relations) {
                    if (!ALLOWED_TABLES.has(rel.table)) continue
                    const relCols = rel.cols.includes('*') ? '*' : rel.cols.map(safeIdent).join(', ')

                    if (rel.table === 'articles' && table === 'categories') {
                        // One-to-many: category -> articles
                        const fWhere = buildWhere(req.filters, rel.table)
                        const fOrders = req.orders.filter((o) => o.foreignTable === rel.table)
                        const fOrderSql = fOrders.length
                            ? `ORDER BY ${fOrders.map((o) => `${safeIdent(o.col)} ${o.ascending ? 'ASC' : 'DESC'}`).join(', ')}`
                            : 'ORDER BY created_at DESC'
                        const fLimit = req.foreignLimits[rel.table]
                        const fLimitSql = fLimit ? `LIMIT ${Number(fLimit)}` : ''

                        await Promise.all(
                            rows.map(async (row) => {
                                const catWhere = fWhere.sql
                                    ? `${fWhere.sql} AND category_id = ?`
                                    : 'WHERE category_id = ?'
                                const artSql = `SELECT ${relCols} FROM articles ${catWhere} ${fOrderSql} ${fLimitSql}`
                                const artRes = await db
                                    .prepare(artSql)
                                    .bind(...fWhere.params, row.id)
                                    .all<Record<string, any>>()
                                row[rel.alias] = (artRes.results || []).map((r) => hydrateRow(r)!)
                            })
                        )
                    } else {
                        // Many-to-one: e.g. articles -> categories / profiles, or categories -> advertisements
                        const fkCol =
                            rel.fkCol ||
                            (rel.table === 'categories'
                                ? 'category_id'
                                : rel.table === 'profiles'
                                  ? 'author_id'
                                  : `${rel.table}_id`)

                        const ids = Array.from(new Set(rows.map((r) => r[fkCol]).filter(Boolean)))
                        if (ids.length === 0) {
                            rows.forEach((r) => (r[rel.alias] = null))
                        } else {
                            const needId = relCols !== '*' && !rel.cols.includes('id')
                            const selectRelCols = needId ? `id, ${relCols}` : relCols
                            const relSql = `SELECT ${selectRelCols} FROM ${rel.table} WHERE id IN (${ids.map(() => '?').join(', ')})`
                            const relRes = await db.prepare(relSql).bind(...ids).all<Record<string, any>>()
                            const map = new Map<string, any>()
                            for (const rr of relRes.results || []) {
                                map.set(rr.id, hydrateRow(rr))
                            }
                            rows.forEach((r) => {
                                r[rel.alias] = r[fkCol] ? map.get(r[fkCol]) ?? null : null
                            })
                        }
                    }
                }
            }

            if (req.single === 'single') {
                if (rows.length === 0) {
                    return { data: null, error: { message: 'No rows found', code: 'PGRST116' }, count: totalCount }
                }
                return { data: rows[0], error: null, count: totalCount }
            }
            if (req.single === 'maybeSingle') {
                return { data: rows[0] ?? null, error: null, count: totalCount }
            }

            return { data: rows, error: null, count: totalCount }
        }

        if (req.action === 'insert' || req.action === 'upsert') {
            const items = Array.isArray(req.payload) ? req.payload : [req.payload]
            if (items.length === 0) return { data: [], error: null }

            const now = new Date().toISOString()
            const insertedRows: any[] = []

            for (const item of items) {
                const row: Record<string, any> = { ...item }
                if (!row.id) row.id = crypto.randomUUID()
                if (!row.created_at && table !== 'site_settings') row.created_at = now

                const keys = Object.keys(row).map(safeIdent)
                const vals = keys.map((k) => toSqlVal(row[k]))
                const placeholders = keys.map(() => '?').join(', ')

                let sql = `INSERT INTO ${table} (${keys.join(', ')}) VALUES (${placeholders})`
                if (req.action === 'upsert') {
                    const conflictCol = safeIdent(req.onConflict || 'id')
                    const updates = keys
                        .filter((k) => k !== conflictCol && k !== 'id')
                        .map((k) => `${k} = excluded.${k}`)
                        .join(', ')
                    sql += updates
                        ? ` ON CONFLICT(${conflictCol}) DO UPDATE SET ${updates}`
                        : ` ON CONFLICT(${conflictCol}) DO NOTHING`
                }

                await db.prepare(sql).bind(...vals).run()

                if (req.returning) {
                    const sel = await db.prepare(`SELECT * FROM ${table} WHERE id = ?`).bind(row.id).first<Record<string, any>>()
                    if (sel) insertedRows.push(hydrateRow(sel))
                } else {
                    insertedRows.push(hydrateRow(row))
                }
            }

            if (req.single) {
                return { data: insertedRows[0] ?? null, error: null }
            }
            return { data: insertedRows, error: null }
        }

        if (req.action === 'update') {
            const row: Record<string, any> = { ...req.payload }
            const keys = Object.keys(row).map(safeIdent)
            if (keys.length === 0) return { data: null, error: null }

            const where = buildWhere(req.filters)
            const setSql = keys.map((k) => `${k} = ?`).join(', ')
            const setVals = keys.map((k) => toSqlVal(row[k]))

            const sql = `UPDATE ${table} SET ${setSql} ${where.sql}`
            await db.prepare(sql).bind(...setVals, ...where.params).run()

            if (req.returning) {
                const res = await db.prepare(`SELECT * FROM ${table} ${where.sql}`).bind(...where.params).all<Record<string, any>>()
                const rows = (res.results || []).map((r) => hydrateRow(r)!)
                return { data: req.single ? rows[0] ?? null : rows, error: null }
            }

            return { data: null, error: null }
        }

        if (req.action === 'delete') {
            const where = buildWhere(req.filters)
            const sql = `DELETE FROM ${table} ${where.sql}`
            await db.prepare(sql).bind(...where.params).run()
            return { data: null, error: null }
        }

        return { data: null, error: { message: `Unsupported action: ${req.action}` } }
    } catch (err: any) {
        console.error('[D1 Executor Error]', err)
        return { data: null, error: { message: err?.message || 'Database error' } }
    }
}
