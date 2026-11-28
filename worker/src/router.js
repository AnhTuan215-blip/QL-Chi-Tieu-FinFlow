/**
 * FinFlow Shared API Router for Cloudflare Workers & Pages Functions
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  })
}

function err(message, status = 400) {
  return json({ error: message }, status)
}

async function parseBody(req) {
  try { return await req.json() } catch { return {} }
}

function getMonthBounds(year, month) {
  const y = parseInt(year, 10)
  const m = parseInt(month, 10)
  const pad = String(m).padStart(2, '0')
  return {
    year: y,
    month: m,
    startDate: `${y}-${pad}-01`,
    endDate: `${y}-${pad}-31`,
  }
}

let schemaPromise = null

async function ensureSchema(db) {
  if (!schemaPromise) {
    schemaPromise = (async () => {
      await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          type TEXT NOT NULL CHECK(type IN ('expense', 'income', 'both')),
          icon TEXT DEFAULT 'category',
          color TEXT DEFAULT '#64748B',
          created_at TEXT DEFAULT (datetime('now'))
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS accounts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          type TEXT NOT NULL CHECK(type IN ('bank', 'ewallet', 'cash')),
          account_number TEXT,
          balance REAL DEFAULT 0,
          color TEXT DEFAULT '#006948',
          is_active INTEGER DEFAULT 1,
          created_at TEXT DEFAULT (datetime('now'))
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS transactions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
          amount REAL NOT NULL,
          date TEXT NOT NULL,
          category TEXT NOT NULL,
          account TEXT NOT NULL,
          description TEXT NOT NULL,
          tags TEXT DEFAULT '',
          receipt_url TEXT DEFAULT '',
          created_at TEXT DEFAULT (datetime('now')),
          updated_at TEXT DEFAULT (datetime('now'))
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS budgets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          year INTEGER NOT NULL,
          month INTEGER NOT NULL,
          category TEXT NOT NULL,
          icon TEXT DEFAULT 'category',
          limit_amount REAL NOT NULL DEFAULT 0,
          created_at TEXT DEFAULT (datetime('now')),
          updated_at TEXT DEFAULT (datetime('now')),
          UNIQUE(year, month, category)
        )`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date)`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type)`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category)`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account)`),
        db.prepare(`CREATE INDEX IF NOT EXISTS idx_budgets_period ON budgets(year, month)`),
      ])
    })().catch((e) => {
      schemaPromise = null
      throw e
    })
  }
  return schemaPromise
}

export async function handleApiRequest(request, db, path) {
  const url = new URL(request.url)
  const method = request.method.toUpperCase()

  if (method === 'OPTIONS') {
    return new Response(null, { headers: CORS })
  }

  if (!db) {
    return err('Database not configured. Check D1 binding in Cloudflare settings.', 503)
  }

  try {
    await ensureSchema(db)

    if (path === '/health' && method === 'GET') {
      const tables = await db.prepare(`SELECT name FROM sqlite_master WHERE type='table'`).all()
      return json({ ok: true, db_bound: true, tables: (tables.results || []).map(r => r.name) })
    }

    if (path === '/summary' && method === 'GET') return await handleSummary(url, db)

    if (path === '/transactions') {
      if (method === 'GET') return await handleGetTransactions(url, db)
      if (method === 'POST') return await handleCreateTransaction(await parseBody(request), db)
    }
    const txMatch = path.match(/^\/transactions\/(\d+)$/)
    if (txMatch) {
      const id = txMatch[1]
      if (method === 'PUT') return await handleUpdateTransaction(id, await parseBody(request), db)
      if (method === 'DELETE') return await handleDeleteTransaction(id, db)
    }

    if (path === '/budgets') {
      if (method === 'GET') return await handleGetBudgets(url, db)
      if (method === 'POST') return await handleCreateBudget(await parseBody(request), db)
    }
    if (path === '/budgets/copy' && method === 'POST') return await handleCopyBudgets(await parseBody(request), db)
    if (path === '/budgets/cover' && method === 'POST') return await handleCoverBudgetOverspend(await parseBody(request), db)
    const bgMatch = path.match(/^\/budgets\/(\d+)$/)
    if (bgMatch) {
      const id = bgMatch[1]
      if (method === 'PUT') return await handleUpdateBudget(id, await parseBody(request), db)
      if (method === 'DELETE') return await handleDeleteBudget(id, db)
    }

    if (path === '/categories' && method === 'GET') return await handleGetCategories(db)
    if (path === '/accounts' && method === 'GET') return await handleGetAccounts(db)

    if (path === '/reports/monthly' && method === 'GET') return await handleMonthlyTrend(url, db)
    if (path === '/reports/top-expenses' && method === 'GET') return await handleTopExpenses(url, db)
    if (path === '/reports/category-breakdown' && method === 'GET') return await handleCategoryBreakdown(url, db)

    return err('Not found', 404)
  } catch (e) {
    console.error(e)
    return err(e?.message || 'Internal server error', 500)
  }
}

async function handleSummary(url, db) {
  const now = new Date()
  const { year, month, startDate, endDate } = getMonthBounds(
    url.searchParams.get('year') || now.getFullYear(),
    url.searchParams.get('month') || (now.getMonth() + 1)
  )

  const [incomeRow, expenseRow, budgetRow, dailyRows] = await Promise.all([
    db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type='income' AND date BETWEEN ? AND ?`)
      .bind(startDate, endDate).first(),
    db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type='expense' AND date BETWEEN ? AND ?`)
      .bind(startDate, endDate).first(),
    db.prepare(`SELECT COALESCE(SUM(limit_amount), 0) as total FROM budgets WHERE year=? AND month=?`)
      .bind(year, month).first(),
    db.prepare(
      `SELECT date,
        COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END), 0) as expense
       FROM transactions WHERE date BETWEEN ? AND ?
       GROUP BY date ORDER BY date ASC`
    ).bind(startDate, endDate).all(),
  ])

  const daily_trend = (dailyRows.results || []).map(r => {
    const [, m, d] = r.date.split('-')
    return { date: r.date, day: `${d}/${m}`, income: r.income, expense: r.expense }
  })

  const totalIncome = incomeRow?.total || 0
  const totalExpense = expenseRow?.total || 0

  return json({
    total_income: totalIncome,
    total_expense: totalExpense,
    net: totalIncome - totalExpense,
    budget_limit: budgetRow?.total || 0,
    daily_trend,
    year,
    month,
  })
}

async function handleGetTransactions(url, db) {
  const now = new Date()
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10))
  const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get('pageSize') || '10', 10)))
  const offset = (page - 1) * pageSize
  const type = url.searchParams.get('type') || ''
  const category = url.searchParams.get('category') || ''
  const account = url.searchParams.get('account') || ''
  const search = url.searchParams.get('search') || ''

  let startDate = url.searchParams.get('startDate') || ''
  let endDate = url.searchParams.get('endDate') || ''

  if (!startDate || !endDate) {
    const bounds = getMonthBounds(
      url.searchParams.get('year') || now.getFullYear(),
      url.searchParams.get('month') || (now.getMonth() + 1)
    )
    startDate = bounds.startDate
    endDate = bounds.endDate
  }

  const where = ['date BETWEEN ? AND ?']
  const params = [startDate, endDate]

  if (type) { where.push('type = ?'); params.push(type) }
  if (category) { where.push('category = ?'); params.push(category) }
  if (account) { where.push('account = ?'); params.push(account) }
  if (search) {
    where.push('(description LIKE ? OR tags LIKE ? OR category LIKE ?)')
    const q = `%${search}%`
    params.push(q, q, q)
  }

  const whereStr = 'WHERE ' + where.join(' AND ')

  const [countRow, rows] = await Promise.all([
    db.prepare(`SELECT COUNT(*) as total FROM transactions ${whereStr}`).bind(...params).first(),
    db.prepare(`SELECT * FROM transactions ${whereStr} ORDER BY date DESC, id DESC LIMIT ? OFFSET ?`)
      .bind(...params, pageSize, offset).all(),
  ])

  return json({ data: rows.results || [], total: countRow?.total || 0, page, pageSize })
}

async function handleCreateTransaction(body, db) {
  const { type, amount, date, category, account, description, tags = '' } = body
  const numAmount = Math.abs(Number(amount))
  if (!type || !Number.isFinite(numAmount) || numAmount <= 0 || !date || !category || !account || !description) {
    return err('Vui lòng nhập đầy đủ thông tin hợp lệ.')
  }
  const result = await db.prepare(
    `INSERT INTO transactions (type, amount, date, category, account, description, tags) VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).bind(type, numAmount, date, category, account, description.trim(), tags.trim()).run()

  return json({ id: result.meta?.last_row_id, success: true }, 201)
}

async function handleUpdateTransaction(id, body, db) {
  const { type, amount, date, category, account, description, tags = '' } = body
  const numAmount = Math.abs(Number(amount))
  if (!type || !Number.isFinite(numAmount) || numAmount <= 0 || !date || !category || !account || !description) {
    return err('Vui lòng nhập đầy đủ thông tin hợp lệ.')
  }
  await db.prepare(
    `UPDATE transactions SET type=?, amount=?, date=?, category=?, account=?, description=?, tags=?, updated_at=datetime('now') WHERE id=?`
  ).bind(type, numAmount, date, category, account, description.trim(), tags.trim(), id).run()
  return json({ success: true })
}

async function handleDeleteTransaction(id, db) {
  await db.prepare(`DELETE FROM transactions WHERE id=?`).bind(id).run()
  return json({ success: true })
}

async function handleGetBudgets(url, db) {
  const now = new Date()
  const { year, month, startDate, endDate } = getMonthBounds(
    url.searchParams.get('year') || now.getFullYear(),
    url.searchParams.get('month') || (now.getMonth() + 1)
  )

  const rows = await db.prepare(
    `SELECT b.*, b.limit_amount as "limit",
      COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.category=b.category AND t.type='expense' AND t.date BETWEEN ? AND ?), 0) as spent,
      COALESCE((SELECT COUNT(*) FROM transactions t WHERE t.category=b.category AND t.type='expense' AND t.date BETWEEN ? AND ?), 0) as tx_count
     FROM budgets b WHERE b.year=? AND b.month=? ORDER BY b.limit_amount DESC`
  ).bind(startDate, endDate, startDate, endDate, year, month).all()

  return json({ data: rows.results || [], year, month })
}

async function handleCreateBudget(body, db) {
  const { year, month, category, icon = 'category', limit } = body
  const numLimit = Number(limit)
  if (!year || !month || !category || !Number.isFinite(numLimit) || numLimit <= 0) {
    return err('Vui lòng chọn danh mục và nhập hạn mức lớn hơn 0.')
  }
  const result = await db.prepare(
    `INSERT INTO budgets (year, month, category, icon, limit_amount) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(year, month, category) DO UPDATE SET limit_amount=excluded.limit_amount, icon=excluded.icon, updated_at=datetime('now')`
  ).bind(parseInt(year, 10), parseInt(month, 10), category.trim(), icon, numLimit).run()
  return json({ id: result.meta?.last_row_id, success: true }, 201)
}

async function handleUpdateBudget(id, body, db) {
  const numLimit = Number(body.limit)
  if (!Number.isFinite(numLimit) || numLimit <= 0) {
    return err('Hạn mức phải lớn hơn 0.')
  }
  await db.prepare(`UPDATE budgets SET limit_amount=?, icon=COALESCE(?, icon), updated_at=datetime('now') WHERE id=?`)
    .bind(numLimit, body.icon || null, id).run()
  return json({ success: true })
}

async function handleDeleteBudget(id, db) {
  await db.prepare(`DELETE FROM budgets WHERE id=?`).bind(id).run()
  return json({ success: true })
}

async function handleCopyBudgets(body, db) {
  const { from_year, from_month, to_year, to_month } = body
  if (!from_year || !from_month || !to_year || !to_month) return err('Thiếu thông tin tháng nguồn hoặc đích.')
  const rows = await db.prepare(`SELECT * FROM budgets WHERE year=? AND month=?`).bind(from_year, from_month).all()
  const list = rows.results || []
  for (const r of list) {
    await db.prepare(
      `INSERT INTO budgets (year, month, category, icon, limit_amount) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(year, month, category) DO UPDATE SET limit_amount=excluded.limit_amount`
    ).bind(to_year, to_month, r.category, r.icon, r.limit_amount).run()
  }
  return json({ success: true, copied: list.length })
}

async function handleCoverBudgetOverspend(body, db) {
  const { year, month, target_category, amount } = body
  const transfer = Math.abs(Number(amount))
  if (!year || !month || !target_category || !Number.isFinite(transfer) || transfer <= 0) {
    return err('Thông tin bù đắp không hợp lệ.')
  }
  await db.prepare(
    `UPDATE budgets SET limit_amount = limit_amount + ?, updated_at=datetime('now') WHERE year=? AND month=? AND category=?`
  ).bind(transfer, year, month, target_category).run()

  await db.prepare(
    `UPDATE budgets SET limit_amount = MAX(0, limit_amount - ?), updated_at=datetime('now') WHERE year=? AND month=? AND category='Quỹ dự phòng'`
  ).bind(transfer, year, month).run()

  return json({ success: true })
}

async function handleGetCategories(db) {
  const rows = await db.prepare(`SELECT * FROM categories ORDER BY type, name`).all()
  return json({ data: rows.results || [] })
}

async function handleGetAccounts(db) {
  const rows = await db.prepare(`SELECT * FROM accounts WHERE is_active=1 ORDER BY name`).all()
  return json({ data: rows.results || [] })
}

async function handleMonthlyTrend(url, db) {
  const year = String(url.searchParams.get('year') || new Date().getFullYear())
  const rows = await db.prepare(
    `SELECT strftime('%m', date) as m, type, COALESCE(SUM(amount), 0) as total
     FROM transactions WHERE strftime('%Y', date)=?
     GROUP BY m, type`
  ).bind(year).all()

  const map = {}
  for (const r of rows.results || []) {
    const mNum = parseInt(r.m, 10)
    if (!map[mNum]) map[mNum] = { income: 0, expense: 0 }
    map[mNum][r.type] = r.total
  }

  const months = Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1
    const income = map[m]?.income || 0
    const expense = map[m]?.expense || 0
    return { month: `T${m}`, month_num: m, income, expense, net: income - expense }
  })

  return json({ data: months, year: parseInt(year, 10) })
}

async function handleTopExpenses(url, db) {
  const year = String(url.searchParams.get('year') || new Date().getFullYear())
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '5', 10)))
  const rows = await db.prepare(
    `SELECT * FROM transactions WHERE type='expense' AND strftime('%Y', date)=? ORDER BY amount DESC LIMIT ?`
  ).bind(year, limit).all()
  return json({ data: rows.results || [] })
}

async function handleCategoryBreakdown(url, db) {
  const now = new Date()
  const year = String(url.searchParams.get('year') || now.getFullYear())
  const month = url.searchParams.get('month')

  let dateFilter = `strftime('%Y', date)=?`
  let params = [year]

  if (month) {
    const bounds = getMonthBounds(year, month)
    dateFilter = `date BETWEEN ? AND ?`
    params = [bounds.startDate, bounds.endDate]
  }

  const [totalRow, rows] = await Promise.all([
    db.prepare(`SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE type='expense' AND ${dateFilter}`)
      .bind(...params).first(),
    db.prepare(`SELECT category, SUM(amount) as total_amount, COUNT(*) as tx_count FROM transactions WHERE type='expense' AND ${dateFilter} GROUP BY category ORDER BY total_amount DESC`)
      .bind(...params).all(),
  ])

  const total = totalRow?.total || 0
  const data = (rows.results || []).map(r => ({
    ...r,
    pct: total > 0 ? Math.round((r.total_amount / total) * 1000) / 10 : 0,
  }))

  return json({ data, total_expense: total })
}
