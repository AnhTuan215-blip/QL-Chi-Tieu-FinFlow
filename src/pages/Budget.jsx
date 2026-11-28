import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../utils/api'
import { formatCurrency } from '../utils/format'
import { EXPENSE_CATEGORIES, CATEGORY_ICONS } from '../utils/constants'

function BudgetCard({ budget, onEdit, daysLeft }) {
  const pct = budget.limit > 0 ? Math.round((budget.spent / budget.limit) * 1000) / 10 : 0
  const remaining = budget.limit - budget.spent
  const isOver = pct > 100
  const isWarning = pct >= 80 && pct <= 100

  const statusLabel = isOver ? 'Vượt ngân sách' : pct >= 92 ? 'Cận hạn mức' : pct >= 80 ? 'Cảnh báo 80%+' : pct >= 56 ? 'Tốt' : pct >= 20 ? 'An toàn' : 'Rất an toàn'
  const statusClass = isOver ? 'badge-error' : isWarning ? 'badge-warning' : 'badge-success'
  const safeDaysLeft = Math.max(daysLeft, 1)

  return (
    <div className={`card p-4 flex flex-col gap-3 ${isOver ? 'ring-1 ring-red-200' : isWarning ? 'ring-1 ring-amber-200' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isOver ? 'bg-red-50' : isWarning ? 'bg-amber-50' : 'bg-surface-low'}`}>
            <span className={`material-symbols-outlined text-[20px] ${isOver ? 'text-red-500' : isWarning ? 'text-amber-500' : 'text-secondary'}`}>
              {budget.icon || CATEGORY_ICONS[budget.category] || 'category'}
            </span>
          </div>
          <span className="text-[11px] text-secondary whitespace-nowrap">{budget.tx_count || 0} giao dịch</span>
        </div>
        <span className={statusClass}>{statusLabel}</span>
      </div>

      <p className="text-sm font-semibold text-on-surface leading-snug">{budget.category}</p>

      <div className="flex items-end justify-between">
        <div>
          <p className="text-[11px] text-secondary">Hạn mức</p>
          <p className="text-sm font-bold text-on-surface">{formatCurrency(budget.limit)}</p>
        </div>
        <div className="text-right">
          <p className="text-[11px] text-secondary">{isOver ? 'Bội chi' : 'Còn lại'}</p>
          <p className={`text-sm font-bold ${isOver ? 'text-red-600' : 'text-primary'}`}>
            {isOver ? `+${formatCurrency(Math.abs(remaining))}` : formatCurrency(remaining)}
          </p>
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] text-secondary">Tiến độ chi: {pct}%</span>
          <span className="text-[11px] font-semibold text-on-surface">{formatCurrency(budget.spent)}</span>
        </div>
        <div className="progress-bar-track">
          <div
            className="progress-bar-fill"
            style={{
              width: `${Math.min(pct, 100)}%`,
              background: isOver ? '#EF4444' : isWarning ? '#F59E0B' : '#006948',
            }}
          />
        </div>
        <p className="text-[10px] text-secondary mt-1">
          {isOver
            ? 'Đã vượt hạn mức cho phép'
            : `${formatCurrency(Math.round(remaining / safeDaysLeft))} / ngày (${safeDaysLeft} ngày còn lại)`}
        </p>
      </div>

      <button
        onClick={() => onEdit(budget)}
        className={`flex items-center gap-1.5 w-full justify-center py-2 rounded-xl text-xs font-semibold transition-colors ${
          isOver
            ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200'
            : 'bg-surface-low text-secondary hover:bg-surface-container hover:text-on-surface border border-outline-variant'
        }`}
      >
        <span className="material-symbols-outlined text-[14px]">{isOver ? 'add_circle' : 'edit'}</span>
        {isOver ? 'Tăng hạn mức ngay' : 'Chỉnh sửa hạn mức'}
      </button>
    </div>
  )
}

function EditBudgetModal({ budget, year, month, onClose, onSaved }) {
  const isNew = !budget?.id
  const [category, setCategory] = useState(budget?.category || EXPENSE_CATEGORIES[0].value)
  const [limit, setLimit] = useState(String(budget?.limit || ''))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const selectedCat = EXPENSE_CATEGORIES.find(c => c.value === category)

  const handleSave = async () => {
    const numLimit = parseFloat(limit)
    if (!category || !Number.isFinite(numLimit) || numLimit <= 0) {
      setError('Vui lòng chọn danh mục và nhập hạn mức lớn hơn 0.')
      return
    }
    setSaving(true)
    setError('')
    try {
      if (!isNew) {
        await api.updateBudget(budget.id, {
          limit: numLimit,
          icon: selectedCat?.icon || budget.icon || 'category',
        })
      } else {
        await api.createBudget({
          year,
          month,
          category,
          icon: selectedCat?.icon || 'category',
          limit: numLimit,
        })
      }
      onSaved()
      onClose()
    } catch (e) {
      setError(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 space-y-4" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-on-surface">{isNew ? 'Tạo ngân sách mới' : 'Chỉnh sửa hạn mức'}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-surface-low transition-colors">
            <span className="material-symbols-outlined text-secondary">close</span>
          </button>
        </div>

        {error && <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}

        {isNew ? (
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-2">Danh mục chi tiêu</label>
            <select value={category} onChange={e => setCategory(e.target.value)} className="select-field">
              {EXPENSE_CATEGORIES.map(c => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        ) : (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-low">
            <span className="material-symbols-outlined text-secondary text-[24px]">{budget.icon || CATEGORY_ICONS[budget.category] || 'category'}</span>
            <div>
              <p className="text-sm font-semibold text-on-surface">{budget.category}</p>
              <p className="text-xs text-secondary">Đã chi: {formatCurrency(budget.spent || 0)}</p>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-on-surface-variant mb-2">Hạn mức tháng {month}/{year} (VND)</label>
          <div className="relative">
            <input
              type="number"
              min="1"
              value={limit}
              onChange={e => setLimit(e.target.value)}
              className="input-field pr-8 text-lg font-semibold"
              placeholder="0"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary text-sm">₫</span>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1 justify-center">Hủy</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1 justify-center">
            {saving ? 'Đang lưu...' : 'Lưu hạn mức'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Budget({ refreshKey, onDataChanged }) {
  const navigate = useNavigate()
  const now = new Date()
  const [selectedPeriod, setSelectedPeriod] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 })
  const [budgets, setBudgets] = useState([])
  const [loading, setLoading] = useState(true)
  const [editItem, setEditItem] = useState(null)
  const [filterMode, setFilterMode] = useState('all') // 'all' | 'alerts' | 'safe'
  const [sortBy, setSortBy] = useState('limit') // 'limit' | 'pct'
  const [copying, setCopying] = useState(false)
  const [dismissedWarning, setDismissedWarning] = useState(false)

  const { year, month } = selectedPeriod
  const daysInMonth = new Date(year, month, 0).getDate()
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1
  const daysLeft = isCurrentMonth ? Math.max(daysInMonth - now.getDate(), 0) : 0

  const fetchBudgets = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.getBudgets({ year, month })
      setBudgets(res.data || [])
    } catch {
      setBudgets([])
    } finally {
      setLoading(false)
    }
  }, [year, month])

  useEffect(() => { fetchBudgets() }, [fetchBudgets, refreshKey])

  const handleCopyPreviousMonth = async () => {
    const prevMonth = month === 1 ? 12 : month - 1
    const prevYear = month === 1 ? year - 1 : year
    setCopying(true)
    try {
      const res = await api.copyBudgets({ from_year: prevYear, from_month: prevMonth, to_year: year, to_month: month })
      alert(`Đã sao chép ${res.copied || 0} hạn mức từ tháng ${prevMonth}/${prevYear}!`)
      fetchBudgets()
      onDataChanged?.()
    } catch (e) {
      alert(e.message)
    } finally {
      setCopying(false)
    }
  }

  const handleCoverOverspend = async (budget) => {
    const overAmount = Math.max(budget.spent - budget.limit, 0)
    if (overAmount <= 0) return
    try {
      await api.coverBudgetOverspend({
        year,
        month,
        target_category: budget.category,
        amount: overAmount,
      })
      fetchBudgets()
      onDataChanged?.()
    } catch (e) {
      alert(e.message)
    }
  }

  const totalLimit = budgets.reduce((s, b) => s + (b.limit || 0), 0)
  const totalSpent = budgets.reduce((s, b) => s + (b.spent || 0), 0)
  const totalPct = totalLimit > 0 ? (totalSpent / totalLimit) * 100 : 0
  const totalLeft = totalLimit - totalSpent

  const warningBudgets = budgets.filter(b => {
    const p = b.limit > 0 ? (b.spent / b.limit) * 100 : 0
    return p >= 80 && p <= 100
  })
  const overBudgets = budgets.filter(b => b.limit > 0 && b.spent > b.limit)

  const filteredBudgets = budgets
    .filter(b => {
      const pct = b.limit > 0 ? (b.spent / b.limit) * 100 : 0
      if (filterMode === 'alerts') return pct >= 80
      if (filterMode === 'safe') return pct < 80
      return true
    })
    .sort((a, b) => {
      if (sortBy === 'pct') {
        const pctA = a.limit > 0 ? a.spent / a.limit : 0
        const pctB = b.limit > 0 ? b.spent / b.limit : 0
        return pctB - pctA
      }
      return (b.limit || 0) - (a.limit || 0)
    })

  const periodOptions = [0, -1, -2].map(offset => {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1)
    return { year: d.getFullYear(), month: d.getMonth() + 1 }
  })

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1 flex-wrap">
          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-widest bg-surface-container text-tertiary uppercase">Chu kỳ tài chính</span>
          <span className="text-[11px] text-secondary">
            Đang áp dụng: 01/{String(month).padStart(2, '0')}/{year} - {daysInMonth}/{String(month).padStart(2, '0')}/{year}
            {isCurrentMonth ? ` (Còn ${daysLeft} ngày nữa chốt sổ)` : ' (Kỳ trước)'}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 mt-2 flex-wrap">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-on-surface">Thiết lập & Theo dõi ngân sách</h1>
              <select
                value={`${year}-${month}`}
                onChange={e => {
                  const [y, m] = e.target.value.split('-').map(Number)
                  setSelectedPeriod({ year: y, month: m })
                }}
                className="select-field w-auto py-1.5 px-3 text-xs font-medium text-secondary whitespace-nowrap"
              >
                {periodOptions.map(p => (
                  <option key={`${p.year}-${p.month}`} value={`${p.year}-${p.month}`}>
                    Tháng {p.month}/{p.year}
                  </option>
                ))}
              </select>
            </div>
            <p className="text-sm text-secondary mt-1">Giám sát dòng tiền, hạn mức chi theo hạng mục và chủ động nhận cảnh báo vượt ngưỡng an toàn.</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={handleCopyPreviousMonth} disabled={copying} className="btn-secondary">
              <span className="material-symbols-outlined text-[18px]">content_copy</span>
              {copying ? 'Đang sao chép...' : 'Sao chép từ tháng trước'}
            </button>
            <button onClick={() => setEditItem({})} className="btn-primary">
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              Tạo ngân sách mới
            </button>
          </div>
        </div>
      </div>

      {/* Overall Summary */}
      <div className="card p-5">
        <h3 className="font-semibold text-on-surface mb-4">Tổng quan ngân sách chung</h3>
        <div className="flex items-start gap-6 flex-wrap lg:flex-nowrap">
          <div className="flex-shrink-0">
            <p className="text-[11px] text-secondary uppercase tracking-wide">Tổng hạn mức phê duyệt</p>
            <p className="text-3xl font-bold text-on-surface mt-1">{formatCurrency(totalLimit)}</p>
          </div>
          <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4 lg:pl-6 lg:border-l border-gray-100 w-full">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
              <p className="text-[11px] text-amber-700 font-medium">Đã giải ngân</p>
              <p className="text-lg font-bold text-on-surface mt-0.5">{formatCurrency(totalSpent)}</p>
              <p className="text-[11px] text-secondary">{totalPct.toFixed(1)}% ngân sách</p>
            </div>
            <div className="p-3 rounded-xl bg-green-50 border border-green-100">
              <p className="text-[11px] text-primary font-medium">Còn lại được chi</p>
              <p className="text-lg font-bold text-on-surface mt-0.5">{formatCurrency(Math.max(totalLeft, 0))}</p>
              <p className="text-[11px] text-secondary">Còn {daysLeft} ngày</p>
            </div>
            <div className="p-3 rounded-xl bg-surface-low border border-outline-variant">
              <p className="text-[11px] text-secondary font-medium">Định mức an toàn</p>
              <p className="text-lg font-bold text-on-surface mt-0.5">
                {formatCurrency(daysLeft > 0 ? Math.round(Math.max(totalLeft, 0) / daysLeft) : Math.max(totalLeft, 0))}
              </p>
              <p className="text-[11px] text-secondary">{daysLeft > 0 ? `cho ${daysLeft} ngày còn lại` : 'Đã chốt sổ kỳ'}</p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <div className="relative">
            <div className="progress-bar-track h-3">
              <div
                className="progress-bar-fill h-3"
                style={{
                  width: `${Math.min(totalPct, 100)}%`,
                  background: totalPct >= 100 ? '#EF4444' : totalPct >= 80 ? '#F59E0B' : '#006948',
                }}
              />
              <div className="absolute top-0 bottom-0 w-0.5 bg-amber-400" style={{ left: '80%' }} />
            </div>
            <div className="flex justify-between mt-2 text-[11px] text-secondary">
              <span>0 ₫</span>
              <span className="text-amber-600">Ngưỡng 80% ({formatCurrency(Math.round(totalLimit * 0.8))})</span>
              <span>Hạn mức: {formatCurrency(totalLimit)}</span>
            </div>
          </div>
          <p className="text-xs font-medium text-secondary mt-2">Đã tiêu {totalPct.toFixed(1)}%</p>
        </div>
      </div>

      {/* Alert Banners */}
      {((warningBudgets.length > 0 && !dismissedWarning) || overBudgets.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {warningBudgets.length > 0 && !dismissedWarning && (
            <div className="card p-4 border-l-4 border-amber-400 bg-amber-50/50">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-amber-500 text-[24px] flex-shrink-0">warning_amber</span>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <p className="text-sm font-semibold text-on-surface">Cảnh báo ngưỡng 80%+</p>
                    <span className="badge-warning">{((warningBudgets[0].spent / warningBudgets[0].limit) * 100).toFixed(1)}% Đã tiêu</span>
                  </div>
                  <p className="text-xs text-secondary leading-relaxed">
                    Danh mục <strong>{warningBudgets[0].category}</strong> đã tiêu {formatCurrency(warningBudgets[0].spent)} trên tổng mức {formatCurrency(warningBudgets[0].limit)}.
                    Còn lại {formatCurrency(warningBudgets[0].limit - warningBudgets[0].spent)} cho {Math.max(daysLeft, 1)} ngày cuối tháng.
                  </p>
                  <div className="flex items-center gap-3 mt-2">
                    <button onClick={() => setEditItem(warningBudgets[0])} className="text-xs font-medium text-amber-700 hover:underline">Điều chỉnh hạn mức</button>
                    <span className="text-outline-variant">•</span>
                    <button onClick={() => setDismissedWarning(true)} className="text-xs text-secondary hover:text-on-surface">Tạm ẩn thông báo</button>
                  </div>
                </div>
              </div>
            </div>
          )}
          {overBudgets.length > 0 && (
            <div className="card p-4 border-l-4 border-red-500 bg-red-50/50">
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-red-500 text-[24px] flex-shrink-0">error</span>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-sm font-semibold text-on-surface">Vượt hạn mức khẩn cấp</p>
                    <span className="badge-error">{((overBudgets[0].spent / overBudgets[0].limit) * 100).toFixed(1)}% Vượt</span>
                  </div>
                  <p className="text-xs text-secondary leading-relaxed">
                    Danh mục <strong>{overBudgets[0].category}</strong> đã cán mức {formatCurrency(overBudgets[0].spent)} / hạn mức {formatCurrency(overBudgets[0].limit)}.
                    Khoản chi lố là {formatCurrency(overBudgets[0].spent - overBudgets[0].limit)}.
                  </p>
                  <div className="flex items-center gap-3 mt-2">
                    <button
                      onClick={() => handleCoverOverspend(overBudgets[0])}
                      className="flex items-center gap-1 text-xs font-semibold text-white bg-red-500 px-2.5 py-1 rounded-lg hover:bg-red-600 transition-colors"
                    >
                      Bù đắp từ Quỹ dự phòng
                    </button>
                    <button
                      onClick={() => navigate(`/transactions?category=${encodeURIComponent(overBudgets[0].category)}`)}
                      className="text-xs text-secondary hover:text-on-surface"
                    >
                      Chi tiết hóa đơn
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Category Budget Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-on-surface">Danh mục ngân sách chi tiết</h3>
            <span className="badge-info">{filteredBudgets.length} Hạng mục</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilterMode(m => m === 'all' ? 'alerts' : m === 'alerts' ? 'safe' : 'all')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs transition-colors ${filterMode !== 'all' ? 'border-primary bg-primary/10 text-primary font-semibold' : 'border-outline-variant text-secondary hover:bg-surface-low'}`}
              title="Lọc trạng thái ngân sách"
            >
              <span className="material-symbols-outlined text-[16px]">filter_list</span>
              {filterMode === 'all' ? 'Tất cả' : filterMode === 'alerts' ? 'Cảnh báo / Vượt' : 'An toàn'}
            </button>
            <button
              onClick={() => setSortBy(s => s === 'limit' ? 'pct' : 'limit')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-outline-variant text-xs text-secondary hover:bg-surface-low transition-colors"
              title="Đổi thứ tự sắp xếp"
            >
              <span className="material-symbols-outlined text-[16px]">sort</span>
              {sortBy === 'limit' ? 'Theo hạn mức' : 'Theo % sử dụng'}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12 text-secondary">
            <span className="material-symbols-outlined animate-spin text-[36px]">sync</span>
          </div>
        ) : filteredBudgets.length === 0 ? (
          <div className="card p-10 text-center space-y-3">
            <span className="material-symbols-outlined text-[42px] text-outline-variant">account_balance_wallet</span>
            <p className="text-sm text-secondary">Chưa có danh mục ngân sách nào cho tháng {month}/{year}.</p>
            <div className="flex items-center justify-center gap-3">
              <button onClick={handleCopyPreviousMonth} className="btn-secondary">Sao chép tháng trước</button>
              <button onClick={() => setEditItem({})} className="btn-primary">Tạo ngân sách đầu tiên</button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBudgets.map((b) => (
              <BudgetCard key={b.id} budget={b} onEdit={setEditItem} daysLeft={daysLeft} />
            ))}
          </div>
        )}
      </div>

      {editItem && (
        <EditBudgetModal
          budget={editItem}
          year={year}
          month={month}
          onClose={() => setEditItem(null)}
          onSaved={() => { fetchBudgets(); onDataChanged?.() }}
        />
      )}
    </div>
  )
}
