export type FilterItem = {
    type: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'ilike' | 'in' | 'is' | 'not' | 'or'
    col?: string
    val?: any
    op?: string
}

export type OrderItem = {
    col: string
    ascending: boolean
    foreignTable?: string
}

export interface QueryRequest {
    table: string
    action: 'select' | 'insert' | 'update' | 'upsert' | 'delete'
    columns?: string
    count?: 'exact'
    head?: boolean
    filters: FilterItem[]
    orders: OrderItem[]
    limit?: number
    foreignLimits: Record<string, number>
    range?: { from: number; to: number }
    single?: 'single' | 'maybeSingle'
    payload?: any
    onConflict?: string
    returning?: boolean
}

export interface QueryResult<T = any> {
    data: T
    error: { message: string; code?: string } | null
    count?: number | null
}

export type QueryExecutor = (req: QueryRequest) => Promise<QueryResult>

/**
 * Chainable PostgREST-compatible query builder backed by Cloudflare D1.
 * Implements PromiseLike so `await supabase.from(...).select(...)` works identically.
 */
export class D1QueryBuilder implements PromiseLike<QueryResult> {
    private req: QueryRequest
    private executor: QueryExecutor

    constructor(table: string, executor: QueryExecutor) {
        this.executor = executor
        this.req = {
            table,
            action: 'select',
            filters: [],
            orders: [],
            foreignLimits: {},
        }
    }

    select(columns = '*', options?: { count?: 'exact'; head?: boolean }) {
        if (this.req.action === 'insert' || this.req.action === 'update' || this.req.action === 'upsert') {
            this.req.returning = true
            this.req.columns = columns
        } else {
            this.req.action = 'select'
            this.req.columns = columns
        }
        if (options?.count) this.req.count = options.count
        if (options?.head) this.req.head = options.head
        return this
    }

    insert(payload: any) {
        this.req.action = 'insert'
        this.req.payload = payload
        return this
    }

    update(payload: any) {
        this.req.action = 'update'
        this.req.payload = payload
        return this
    }

    upsert(payload: any, options?: { onConflict?: string }) {
        this.req.action = 'upsert'
        this.req.payload = payload
        if (options?.onConflict) this.req.onConflict = options.onConflict
        return this
    }

    delete() {
        this.req.action = 'delete'
        return this
    }

    eq(col: string, val: any) {
        this.req.filters.push({ type: 'eq', col, val })
        return this
    }

    neq(col: string, val: any) {
        this.req.filters.push({ type: 'neq', col, val })
        return this
    }

    gt(col: string, val: any) {
        this.req.filters.push({ type: 'gt', col, val })
        return this
    }

    gte(col: string, val: any) {
        this.req.filters.push({ type: 'gte', col, val })
        return this
    }

    lt(col: string, val: any) {
        this.req.filters.push({ type: 'lt', col, val })
        return this
    }

    lte(col: string, val: any) {
        this.req.filters.push({ type: 'lte', col, val })
        return this
    }

    like(col: string, val: string) {
        this.req.filters.push({ type: 'like', col, val })
        return this
    }

    ilike(col: string, val: string) {
        this.req.filters.push({ type: 'ilike', col, val })
        return this
    }

    in(col: string, val: any[]) {
        this.req.filters.push({ type: 'in', col, val })
        return this
    }

    is(col: string, val: any) {
        this.req.filters.push({ type: 'is', col, val })
        return this
    }

    not(col: string, op: string, val: any) {
        this.req.filters.push({ type: 'not', col, op, val })
        return this
    }

    or(expr: string) {
        this.req.filters.push({ type: 'or', val: expr })
        return this
    }

    order(col: string, options?: { ascending?: boolean; foreignTable?: string }) {
        this.req.orders.push({
            col,
            ascending: options?.ascending !== false,
            foreignTable: options?.foreignTable,
        })
        return this
    }

    limit(count: number, options?: { foreignTable?: string }) {
        if (options?.foreignTable) {
            this.req.foreignLimits[options.foreignTable] = count
        } else {
            this.req.limit = count
        }
        return this
    }

    range(from: number, to: number) {
        this.req.range = { from, to }
        return this
    }

    single() {
        this.req.single = 'single'
        return this
    }

    maybeSingle() {
        this.req.single = 'maybeSingle'
        return this
    }

    then<TResult1 = QueryResult, TResult2 = never>(
        onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null
    ): Promise<TResult1 | TResult2> {
        return this.executor(this.req).then(onfulfilled, onrejected)
    }
}
