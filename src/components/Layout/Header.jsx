import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../utils/api'
import { formatCurrency, formatDate } from '../../utils/format'

export default function Header({ onNewTransaction, refreshKey }) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [alerts, setAlerts] = useState([])
  const [notifOpen, setNotifOpen] = useState(false)
  const notifRef = useRef(null)

  const today = new Date()
  const dateStr = `01/${String(today.getMonth() + 1).padStart(2, '0')}/${today.getFullYear()} - ${formatDate(today)}`

  useEffect(() => {
    api.getBudgets({ year: today.getFullYear(), month: today.getMonth() + 1 })
      .then(res => {
        const list = (res.data || [])
          .map(b => ({ ...b, pct: b.limit > 0 ? (b.spent / b.limit) * 100 : 0 }))
          .filter(b => b.pct >= 80)
          .sort((a, b) => b.pct - a.pct)
        setAlerts(list)
      })
      .catch(() => {})
  }, [refreshKey])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    const q = search.trim()
    navigate(q ? `/transactions?search=${encodeURIComponent(q)}` : '/transactions')
  }

  return (
    <header className="fixed top-0 left-64 right-0 h-16 bg-white/90 backdrop-blur-xl border-b border-gray-100 z-20 flex items-center px-6 gap-4">
      <button
        onClick={() => navigate('/transactions')}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-outline-variant bg-surface-low text-xs font-medium text-on-surface hover:bg-surface-container transition-colors whitespace-nowrap"
        title="Xem giao dịch tháng này"
      >
        <span className="material-symbols-outlined text-[16px] text-secondary">calendar_month</span>
        <span>{dateStr}</span>
        <span className="material-symbols-outlined text-[16px] text-secondary">expand_more</span>
      </button>

      <form onSubmit={handleSearchSubmit} className="flex-1 relative max-w-sm">
        <span className="material-symbols-outlined text-[18px] text-secondary absolute left-3 top-1/2 -translate-y-1/2">search</span>
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Tìm kiếm giao dịch, hóa đơn... (Enter)"
          className="w-full pl-9 pr-4 py-2 rounded-xl border border-outline-variant bg-white text-sm text-on-surface placeholder-secondary focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
        />
      </form>

      <div className="flex-1" />

      <button onClick={onNewTransaction} className="btn-primary whitespace-nowrap">
        <span className="material-symbols-outlined text-[18px]">add</span>
        Giao dịch mới
      </button>

      <div className="relative" ref={notifRef}>
        <button
          onClick={() => setNotifOpen(o => !o)}
          className="relative p-2 rounded-xl hover:bg-surface-low transition-colors"
          aria-label="Thông báo"
        >
          <span className="material-symbols-outlined text-[22px] text-secondary">notifications</span>
          {alerts.length > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 border-2 border-white" />
          )}
        </button>

        {notifOpen && (
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 p-4 z-50">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-bold text-on-surface">Cảnh báo ngân sách</p>
              <span className="badge-info">{alerts.length} thông báo</span>
            </div>
            {alerts.length === 0 ? (
              <p className="text-xs text-secondary py-4 text-center">Mọi danh mục ngân sách đều đang ở mức an toàn.</p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {alerts.map((a, i) => {
                  const isOver = a.pct > 100
                  return (
                    <button
                      key={a.id || i}
                      onClick={() => { setNotifOpen(false); navigate('/budget') }}
                      className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                        isOver ? 'bg-red-50/70 border-red-200 hover:bg-red-50' : 'bg-amber-50/70 border-amber-200 hover:bg-amber-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-on-surface">{a.category}</span>
                        <span className={isOver ? 'badge-error' : 'badge-warning'}>{a.pct.toFixed(1)}%</span>
                      </div>
                      <p className="text-[11px] text-secondary mt-1">
                        Đã chi {formatCurrency(a.spent)} / {formatCurrency(a.limit)}
                      </p>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
