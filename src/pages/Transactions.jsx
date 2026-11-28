import { useEffect, useState, useCallback, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../utils/api'
import { formatCurrency, formatDate, toISODate, downloadCSV } from '../utils/format'
import { CATEGORIES, ACCOUNTS, ACCOUNT_LABELS, CATEGORY_ICONS } from '../utils/constants'
import UndoToast from '../components/UndoToast'

const TYPE_OPTIONS = [
  { value: '', label: 'Loại: Tất cả' },
  { value: 'income', label: 'Chỉ Tiền thu (+)' },
  { value: 'expense', label: 'Chỉ Tiền chi (-)' },
]

const PAGE_SIZES = [10, 25, 50]

export default function Transactions({ onNewTransaction, onEditTransaction, onDataChanged, refreshKey }) {
  const [searchParams] = useSearchParams()
  const initialSearch = searchParams.get('search') || ''
  const initialCategory = searchParams.get('category') || ''

  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1

  const [transactions, setTransactions] = useState([])
  const [total, setTotal] = useState(0)
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  const [filters, setFilters] = useState({ type: '', category: initialCategory, account: '', search: initialSearch })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [quickDate, setQuickDate] = useState('month')
  const [customRange, setCustomRange] = useState({ startDate: `${year}-${String(month).padStart(2, '0')}-01`, endDate: toISODate(now) })
  const [showCustomDate, setShowCustomDate] = useState(false)

  const [selectedIds, setSelectedIds] = useState([])
  const [detailItem, setDetailItem] = useState(null)
  const [toast, setToast] = useState({ show: false, message: '', deletedData: null })
  const importInputRef = useRef(null)

  useEffect(() => {
    const s = searchParams.get('search') || ''
    const c = searchParams.get('category') || ''
    setFilters(f => ({ ...f, search: s, category: c || f.category }))
    setPage(1)
  }, [searchParams])

  const getDateRangeParams = useCallback(() => {
    const todayStr = toISODate(new Date())
    if (quickDate === 'today') {
      return { startDate: todayStr, endDate: todayStr }
    }
    if (quickDate === '7days') {
      const d = new Date()
      d.setDate(d.getDate() - 6)
      return { startDate: toISODate(d), endDate: todayStr }
    }
    if (quickDate === 'custom' && customRange.startDate && customRange.endDate) {
      return { startDate: customRange.startDate, endDate: customRange.endDate }
    }
    return { year, month }
  }, [quickDate, customRange, year, month])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const dateParams = getDateRangeParams()
      const [txRes, sumRes] = await Promise.all([
        api.getTransactions({ page, pageSize, ...dateParams, ...filters }),
        api.getSummary({ year, month }),
      ])
      setTransactions(txRes.data || [])
      setTotal(txRes.total || 0)
      setSummary(sumRes)
      setSelectedIds([])
    } catch {
      // keep previous or empty state
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, filters, getDateRangeParams, year, month])

  useEffect(() => { fetchData() }, [fetchData, refreshKey])

  const handleDelete = async (item) => {
    try {
      await api.deleteTransaction(item.id)
      setToast({ show: true, message: 'Đã xóa 1 giao dịch thành công.', deletedData: item })
      fetchData()
      onDataChanged?.()
    } catch (e) {
      alert(e.message)
    }
  }

  const handleBulkDelete = async () => {
    if (!selectedIds.length || !confirm(`Xóa ${selectedIds.length} giao dịch đã chọn?`)) return
    try {
      await Promise.all(selectedIds.map(id => api.deleteTransaction(id)))
      setToast({ show: true, message: `Đã xóa ${selectedIds.length} giao dịch.`, deletedData: null })
      fetchData()
      onDataChanged?.()
    } catch (e) {
      alert(e.message)
    }
  }

  const handleUndo = async () => {
    if (toast.deletedData) {
      const { id, created_at, updated_at, ...payload } = toast.deletedData
      try {
        await api.createTransaction(payload)
        fetchData()
        onDataChanged?.()
      } catch {}
    }
    setToast({ show: false, message: '', deletedData: null })
  }

  const handleExportCSV = () => {
    const headers = ['Ngày GD', 'Loại', 'Mô tả', 'Danh mục', 'Tài khoản', 'Số tiền (VND)', 'Ghi chú & Tag']
    const rows = transactions.map(t => [
      formatDate(t.date),
      t.type === 'income' ? 'Thu nhập' : 'Chi tiêu',
      t.description,
      t.category,
      ACCOUNT_LABELS[t.account] || t.account,
      t.type === 'income' ? t.amount : -t.amount,
      t.tags || '',
    ])
    downloadCSV(`finflow-giao-dich-${year}-${month}.csv`, headers, rows)
  }

  const handleImportCSV = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const text = await file.text()
      const lines = text.split(/\r?\n/).filter(l => l.trim())
      if (lines.length < 2) {
        alert('File CSV không có dữ liệu hợp lệ (cần tiêu đề và ít nhất 1 dòng).')
        return
      }
      let imported = 0
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].split(',').map(c => c.replace(/^"|"$/g, '').trim())
        if (cols.length < 6) continue
        const [dateRaw, typeRaw, desc, cat, acc, amtRaw, tags = ''] = cols
        const amount = Math.abs(parseFloat(amtRaw.replace(/[^\d.-]/g, '')))
        if (!amount || !desc) continue
        const isoDate = /^\d{2}\/\d{2}\/\d{4}$/.test(dateRaw)
          ? dateRaw.split('/').reverse().join('-')
          : toISODate()
        const type = /thu|income/i.test(typeRaw) ? 'income' : 'expense'
        await api.createTransaction({
          type,
          amount,
          date: isoDate,
          category: cat || 'Khoản khác',
          account: acc || 'VCB-8998',
          description: desc,
          tags,
        })
        imported++
      }
      alert(`Đã nhập thành công ${imported} giao dịch!`)
      fetchData()
      onDataChanged?.()
    } catch (err) {
      alert('Lỗi khi đọc file CSV: ' + err.message)
    }
  }

  const setFilter = (k, v) => { setFilters(f => ({ ...f, [k]: v })); setPage(1) }
  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  const totalIncome = summary?.total_income ?? 0
  const totalExpense = summary?.total_expense ?? 0
  const netFlow = totalIncome - totalExpense
  const budgetLimit = summary?.budget_limit || 32000000
  const budgetPct = budgetLimit > 0 ? Math.min((totalExpense / budgetLimit) * 100, 100).toFixed(1) : '0.0'
  const savingRate = totalIncome > 0 ? ((netFlow / totalIncome) * 100).toFixed(1) : '0.0'

  const allSelected = transactions.length > 0 && selectedIds.length === transactions.length
  const toggleSelectAll = () => setSelectedIds(allSelected ? [] : transactions.map(t => t.id))
  const toggleSelect = (id) => setSelectedIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id])

  return (
    <div className="p-6 space-y-6">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-semibold tracking-widest text-secondary uppercase">Hồ sơ tài chính cá nhân</span>
            <span className="text-secondary text-[10px]">•</span>
            <span className="text-[10px] text-secondary">
              Cập nhật lúc {now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} hôm nay ({formatDate(now)})
            </span>
          </div>
          <h1 className="text-2xl font-bold text-on-surface">Sổ giao dịch Thu & Chi</h1>
        </div>
        <div className="flex items-center gap-3">
          {selectedIds.length > 0 && (
            <button onClick={handleBulkDelete} className="btn-secondary text-red-600 border-red-200 hover:bg-red-50">
              <span className="material-symbols-outlined text-[18px]">delete</span>
              Xóa ({selectedIds.length})
            </button>
          )}
          <button onClick={handleExportCSV} className="btn-secondary">
            <span className="material-symbols-outlined text-[18px]">file_download</span>
            Xuất Excel/CSV
          </button>
          <input ref={importInputRef} type="file" accept=".csv" className="hidden" onChange={handleImportCSV} />
          <button onClick={() => importInputRef.current?.click()} className="btn-secondary">
            <span className="material-symbols-outlined text-[18px]">upload_file</span>
            Nhập sao kê
          </button>
          <button onClick={onNewTransaction} className="btn-primary">
            <span className="material-symbols-outlined text-[18px]">add</span>
            Thêm giao dịch
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-secondary">Tổng thu tháng {month}/{year}</p>
              <p className="text-2xl font-bold text-primary mt-1">{formatCurrency(totalIncome)}</p>
            </div>
            <span className="material-symbols-outlined text-primary text-[28px]">trending_up</span>
          </div>
          <div className="mt-3 flex items-center gap-1">
            <span className="badge-success">Tổng thu ghi nhận trong tháng</span>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-secondary">Tổng chi tháng {month}/{year}</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{formatCurrency(totalExpense)}</p>
            </div>
            <span className="material-symbols-outlined text-red-500 text-[28px]">trending_down</span>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between text-[11px] text-secondary mb-1">
              <span>Hạn mức ngân sách: {formatCurrency(budgetLimit)}</span>
              <span className="font-medium text-on-surface">{budgetPct}%</span>
            </div>
            <div className="progress-bar-track">
              <div className="progress-bar-fill bg-amber-400" style={{ width: `${budgetPct}%` }} />
            </div>
          </div>
        </div>
        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-secondary">Dòng tiền ròng tích lũy</p>
              <p className={`text-2xl font-bold mt-1 ${netFlow >= 0 ? 'text-primary' : 'text-red-600'}`}>
                {netFlow >= 0 ? '+' : ''}{formatCurrency(netFlow)}
              </p>
            </div>
            <span className="material-symbols-outlined text-primary text-[28px]">account_balance</span>
          </div>
          <div className="mt-3">
            <span className={netFlow >= 0 ? 'badge-success' : 'badge-error'}>
              Tỷ lệ thặng dư tiết kiệm {savingRate}%
            </span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-48">
            <span className="material-symbols-outlined text-[18px] text-secondary absolute left-3 top-1/2 -translate-y-1/2">search</span>
            <input
              type="text" value={filters.search}
              onChange={e => setFilter('search', e.target.value)}
              placeholder="Tìm theo mô tả, danh mục, #tag..."
              className="input-field pl-9"
            />
          </div>
          <select value={filters.type} onChange={e => setFilter('type', e.target.value)} className="select-field w-auto min-w-36">
            {TYPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <select value={filters.category} onChange={e => setFilter('category', e.target.value)} className="select-field w-auto min-w-44">
            <option value="">Danh mục: Tất cả</option>
            {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.value}</option>)}
          </select>
          <select value={filters.account} onChange={e => setFilter('account', e.target.value)} className="select-field w-auto min-w-40">
            <option value="">Tài khoản: Tất cả</option>
            {ACCOUNTS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-xs text-secondary">Khoảng ngày:</span>
          {[
            { k: 'today', l: 'Hôm nay' },
            { k: '7days', l: '7 ngày qua' },
            { k: 'month', l: `Tháng ${month}/${year}` },
          ].map(({ k, l }) => (
            <button key={k} onClick={() => { setQuickDate(k); setShowCustomDate(false); setPage(1) }}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${quickDate === k ? 'bg-primary text-white' : 'border border-outline-variant text-secondary hover:bg-surface-low'}`}>
              {l}
            </button>
          ))}
          <button
            onClick={() => { setQuickDate('custom'); setShowCustomDate(s => !s) }}
            className={`flex items-center gap-1 px-3 py-1 rounded-full border text-xs transition-colors ${quickDate === 'custom' ? 'bg-primary text-white border-primary' : 'border-outline-variant text-secondary hover:bg-surface-low'}`}
          >
            <span className="material-symbols-outlined text-[14px]">calendar_today</span>
            Tùy chọn...
          </button>

          {showCustomDate && (
            <div className="flex items-center gap-2">
              <input type="date" value={customRange.startDate}
                onChange={e => { setCustomRange(r => ({ ...r, startDate: e.target.value })); setPage(1) }}
                className="border border-outline-variant rounded-lg px-2 py-1 text-xs" />
              <span className="text-xs text-secondary">-</span>
              <input type="date" value={customRange.endDate}
                onChange={e => { setCustomRange(r => ({ ...r, endDate: e.target.value })); setPage(1) }}
                className="border border-outline-variant rounded-lg px-2 py-1 text-xs" />
            </div>
          )}

          <div className="flex-1" />
          <span className="text-xs text-secondary">Đã tìm thấy <span className="font-semibold text-on-surface">{total}</span> giao dịch</span>
          <button onClick={() => { setFilters({ type: '', category: '', account: '', search: '' }); setQuickDate('month'); setShowCustomDate(false); setPage(1) }}
            className="flex items-center gap-1 text-xs text-secondary hover:text-primary transition-colors">
            <span className="material-symbols-outlined text-[16px]">restart_alt</span>
            Đặt lại bộ lọc
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 bg-surface/50">
                <th className="px-2.5 py-3 text-left"><input type="checkbox" checked={allSelected} onChange={toggleSelectAll} className="rounded" /></th>
                <th className="px-2.5 py-3 text-left text-xs font-semibold text-secondary uppercase tracking-wide whitespace-nowrap">Ngày GD</th>
                <th className="px-2.5 py-3 text-left text-xs font-semibold text-secondary uppercase tracking-wide">Mô tả</th>
                <th className="px-2.5 py-3 text-left text-xs font-semibold text-secondary uppercase tracking-wide">Loại</th>
                <th className="px-2.5 py-3 text-left text-xs font-semibold text-secondary uppercase tracking-wide">Danh mục</th>
                <th className="px-2.5 py-3 text-left text-xs font-semibold text-secondary uppercase tracking-wide whitespace-nowrap">Tài khoản</th>
                <th className="px-2.5 py-3 text-right text-xs font-semibold text-secondary uppercase tracking-wide whitespace-nowrap">Số tiền</th>
                <th className="px-2.5 py-3 text-left text-xs font-semibold text-secondary uppercase tracking-wide hidden xl:table-cell">Tag</th>
                <th className="px-2.5 py-3 text-center text-xs font-semibold text-secondary uppercase tracking-wide whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={9} className="p-8 text-center text-secondary">
                  <span className="material-symbols-outlined animate-spin text-[32px]">sync</span>
                  <p className="mt-2 text-sm">Đang tải...</p>
                </td></tr>
              ) : transactions.length === 0 ? (
                <tr><td colSpan={9} className="p-8 text-center text-secondary">
                  <span className="material-symbols-outlined text-[40px] text-outline-variant">receipt_long</span>
                  <p className="mt-2 text-sm">Chưa có giao dịch nào phù hợp</p>
                </td></tr>
              ) : transactions.map((t) => (
                <tr key={t.id} className="table-row">
                  <td className="px-2.5 py-3">
                    <input type="checkbox" checked={selectedIds.includes(t.id)} onChange={() => toggleSelect(t.id)} className="rounded" />
                  </td>
                  <td className="px-2.5 py-3 text-xs text-secondary whitespace-nowrap">{formatDate(t.date)}</td>
                  <td className="px-2.5 py-3">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${t.type === 'income' ? 'bg-green-50' : 'bg-red-50'}`}>
                        <span className={`material-symbols-outlined text-[15px] ${t.type === 'income' ? 'text-primary' : 'text-red-500'}`}>
                          {CATEGORY_ICONS[t.category] || 'receipt'}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-on-surface truncate max-w-[140px] xl:max-w-[200px]" title={t.description}>{t.description}</p>
                    </div>
                  </td>
                  <td className="px-2.5 py-3 whitespace-nowrap">
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${t.type === 'income' ? 'bg-green-50 text-primary' : 'bg-red-50 text-red-600'}`}>
                      {t.type === 'income' ? 'Thu' : 'Chi'}
                    </span>
                  </td>
                  <td className="px-2.5 py-3 text-xs text-secondary truncate max-w-[125px]" title={t.category}>{t.category}</td>
                  <td className="px-2.5 py-3 text-xs text-secondary whitespace-nowrap">{ACCOUNT_LABELS[t.account] || t.account}</td>
                  <td className={`px-2.5 py-3 text-xs font-semibold text-right whitespace-nowrap ${t.type === 'income' ? 'text-primary' : 'text-red-600'}`}>
                    {t.type === 'income' ? '+' : '-'}{formatCurrency(Math.abs(t.amount))}
                  </td>
                  <td className="px-2.5 py-3 text-xs text-secondary max-w-[110px] truncate hidden xl:table-cell">{t.tags || '—'}</td>
                  <td className="px-2.5 py-3">
                    <div className="flex items-center justify-center gap-0.5">
                      <button onClick={() => setDetailItem(t)} className="p-1 rounded-lg hover:bg-surface-low transition-colors" title="Xem chi tiết">
                        <span className="material-symbols-outlined text-[15px] text-secondary">receipt</span>
                      </button>
                      <button onClick={() => onEditTransaction?.(t)} className="p-1 rounded-lg hover:bg-surface-low transition-colors" title="Chỉnh sửa">
                        <span className="material-symbols-outlined text-[15px] text-secondary">edit</span>
                      </button>
                      <button onClick={() => handleDelete(t)} className="p-1 rounded-lg hover:bg-red-50 transition-colors" title="Xóa">
                        <span className="material-symbols-outlined text-[15px] text-red-400">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100">
          <span className="text-xs text-secondary">
            Hiển thị {total === 0 ? 0 : (page - 1) * pageSize + 1} - {Math.min(page * pageSize, total)} trên {total} giao dịch
          </span>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs text-secondary">
              Số dòng:
              <select value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1) }}
                className="border border-outline-variant rounded-lg px-2 py-1 text-xs focus:outline-none bg-white">
                {PAGE_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="flex items-center gap-1">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                className="p-1.5 rounded-lg border border-outline-variant disabled:opacity-40 hover:bg-surface-low transition-colors">
                <span className="material-symbols-outlined text-[16px]">chevron_left</span>
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)}
                  className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${page === p ? 'bg-primary text-white' : 'border border-outline-variant hover:bg-surface-low text-secondary'}`}>
                  {p}
                </button>
              ))}
              {totalPages > 5 && <span className="text-secondary text-xs">...</span>}
              <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
                className="p-1.5 rounded-lg border border-outline-variant disabled:opacity-40 hover:bg-surface-low transition-colors">
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Detail Modal */}
      {detailItem && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={() => setDetailItem(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-on-surface text-lg">Chi tiết giao dịch</h3>
              <button onClick={() => setDetailItem(null)} className="p-1 rounded-lg hover:bg-surface-low">
                <span className="material-symbols-outlined text-secondary">close</span>
              </button>
            </div>
            <div className="p-4 rounded-xl bg-surface-low flex items-center justify-between">
              <div>
                <p className="text-xs text-secondary">{detailItem.type === 'income' ? 'Thu nhập' : 'Chi tiêu'} • {formatDate(detailItem.date)}</p>
                <p className="text-base font-bold text-on-surface mt-0.5">{detailItem.description}</p>
              </div>
              <p className={`text-lg font-bold ${detailItem.type === 'income' ? 'text-primary' : 'text-red-600'}`}>
                {detailItem.type === 'income' ? '+' : '-'}{formatCurrency(Math.abs(detailItem.amount))}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-gray-100">
                <p className="text-secondary">Danh mục</p>
                <p className="font-semibold text-on-surface mt-0.5">{detailItem.category}</p>
              </div>
              <div className="p-3 rounded-xl border border-gray-100">
                <p className="text-secondary">Tài khoản</p>
                <p className="font-semibold text-on-surface mt-0.5">{ACCOUNT_LABELS[detailItem.account] || detailItem.account}</p>
              </div>
              <div className="p-3 rounded-xl border border-gray-100 col-span-2">
                <p className="text-secondary">Thẻ phân loại & Ghi chú</p>
                <p className="font-semibold text-on-surface mt-0.5">{detailItem.tags || 'Không có ghi chú'}</p>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => { const item = detailItem; setDetailItem(null); onEditTransaction?.(item) }} className="btn-secondary flex-1 justify-center">
                <span className="material-symbols-outlined text-[16px]">edit</span>
                Chỉnh sửa
              </button>
              <button onClick={() => setDetailItem(null)} className="btn-primary flex-1 justify-center">Đóng</button>
            </div>
          </div>
        </div>
      )}

      <UndoToast
        message={toast.show ? toast.message : ''}
        onUndo={handleUndo}
        onDismiss={() => setToast(t => ({ ...t, show: false }))}
      />
    </div>
  )
}
