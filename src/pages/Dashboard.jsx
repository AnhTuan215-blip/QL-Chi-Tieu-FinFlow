import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../utils/api'
import { formatCurrency, formatCurrencyShort, formatDate } from '../utils/format'
import { ACCOUNT_LABELS, CATEGORY_ICONS, CATEGORY_COLORS, DEFAULT_CATEGORY_COLOR } from '../utils/constants'
import {
  AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

const FALLBACK_COLORS = ['#006948', '#645EFB', '#E11D48', '#0284C7', '#D97706', '#64748B']

function KpiCard({ icon, iconBg, label, value, badge, sub, progress, progressPct, progressLabel }) {
  return (
    <div className="card p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1 min-w-0 flex-1">
          <span className="text-xs font-medium text-secondary">{label}</span>
          <span className="text-xl xl:text-2xl font-bold text-on-surface truncate" title={value}>{value}</span>
        </div>
        <span className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBg}`}>
          <span className="material-symbols-outlined text-[20px]">{icon}</span>
        </span>
      </div>
      {badge && <div className="flex items-center gap-1.5 flex-wrap">{badge}</div>}
      {progress && (
        <div>
          <div className="progress-bar-track">
            <div
              className="progress-bar-fill"
              style={{
                width: `${Math.min(Math.max(progressPct, 0), 100)}%`,
                background: progressPct >= 100 ? '#EF4444' : progressPct >= 80 ? '#F59E0B' : '#006948',
              }}
            />
          </div>
          {progressLabel && <p className="text-[11px] text-secondary mt-1">{progressLabel}</p>}
        </div>
      )}
      {sub && <p className="text-xs text-secondary">{sub}</p>}
    </div>
  )
}

export default function Dashboard({ onNewTransaction, refreshKey }) {
  const navigate = useNavigate()
  const [summary, setSummary] = useState(null)
  const [recentTx, setRecentTx] = useState([])
  const [budgets, setBudgets] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)

  const today = new Date()
  const year = today.getFullYear()
  const month = today.getMonth() + 1
  const daysInMonth = new Date(year, month, 0).getDate()
  const daysLeft = Math.max(daysInMonth - today.getDate(), 0)
  const todayStr = today.toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' })

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      api.getSummary({ year, month }),
      api.getTransactions({ year, month, page: 1, pageSize: 5 }),
      api.getBudgets({ year, month }),
      api.getCategoryBreakdown({ year, month }),
    ])
      .then(([sumRes, txRes, bgRes, catRes]) => {
        if (!active) return
        setSummary(sumRes)
        setRecentTx(txRes.data || [])
        setBudgets(bgRes.data || [])
        setCategories(catRes.data || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [year, month, refreshKey])

  const totalIncome = summary?.total_income ?? 0
  const totalExpense = summary?.total_expense ?? 0
  const balance = totalIncome - totalExpense
  const budgetLimit = summary?.budget_limit ?? 0
  const budgetPct = budgetLimit > 0 ? (totalExpense / budgetLimit) * 100 : 0
  const dailyTrend = summary?.daily_trend || []

  const avgDailyIncome = today.getDate() > 0 ? Math.round(totalIncome / today.getDate()) : 0
  const avgDailyExpense = today.getDate() > 0 ? Math.round(totalExpense / today.getDate()) : 0
  const peakExpenseDay = dailyTrend.reduce(
    (max, d) => (d.expense > (max?.expense || 0) ? d : max),
    null
  )

  const categoryChartData = categories.slice(0, 6).map((c, i) => ({
    name: c.category,
    value: c.total_amount,
    pct: c.pct,
    color: CATEGORY_COLORS[c.category] || FALLBACK_COLORS[i % FALLBACK_COLORS.length],
  }))

  const topCategory = categoryChartData[0]
  const overBudget = budgets.find(b => b.limit > 0 && b.spent > b.limit)
  const warningBudget = budgets.find(b => b.limit > 0 && (b.spent / b.limit) * 100 >= 80 && b.spent <= b.limit)
  const financialHealth = balance >= 0 && !overBudget ? 'Tích cực' : overBudget ? 'Cần chú ý' : 'Ổn định'

  return (
    <div className="p-6 space-y-6">
      {/* Page intro */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="text-sm text-secondary">
            Hôm nay là ngày {todayStr} •{' '}
            <span className="text-on-surface font-medium">
              Tình hình tài chính tổng thể của bạn đang ở mức{' '}
              <span className={financialHealth === 'Cần chú ý' ? 'text-amber-600 font-semibold' : 'text-primary font-semibold'}>
                {financialHealth}
              </span>
            </span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/budget')} className="btn-secondary">
            <span className="material-symbols-outlined text-[18px]">tune</span>
            Đặt lại ngân sách
          </button>
          <button onClick={onNewTransaction} className="btn-primary">
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            Thêm giao dịch
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          icon="arrow_downward_alt"
          iconBg="bg-green-50 text-primary"
          label="Tổng thu nhập tháng"
          value={loading && !summary ? '...' : formatCurrency(totalIncome)}
          badge={
            <span className="badge-success">
              <span className="material-symbols-outlined text-[14px]">trending_up</span>
              Tháng {month}/{year}
            </span>
          }
        />
        <KpiCard
          icon="arrow_upward_alt"
          iconBg="bg-red-50 text-red-500"
          label="Tổng chi tiêu tháng"
          value={loading && !summary ? '...' : formatCurrency(totalExpense)}
          badge={
            <span className={budgetPct > 100 ? 'badge-error' : 'badge-success'}>
              <span className="material-symbols-outlined text-[14px]">
                {budgetPct > 100 ? 'trending_up' : 'trending_down'}
              </span>
              {budgetLimit > 0 ? `${budgetPct.toFixed(1)}% hạn mức` : 'Chưa đặt hạn mức'}
            </span>
          }
        />
        <KpiCard
          icon="savings"
          iconBg="bg-purple-50 text-purple-600"
          label="Số dư tích lũy"
          value={loading && !summary ? '...' : formatCurrency(balance)}
          badge={
            <span className="badge-info">
              {totalIncome > 0
                ? `Tỷ lệ tiết kiệm ${((balance / totalIncome) * 100).toFixed(1)}%`
                : `Tháng ${month}/${year}`}
            </span>
          }
        />
        <KpiCard
          icon="account_balance_wallet"
          iconBg="bg-amber-50 text-amber-600"
          label="Ngân sách chung"
          value={loading && !summary ? '...' : `${formatCurrencyShort(totalExpense)} / ${formatCurrencyShort(budgetLimit)} ₫`}
          progress
          progressPct={budgetPct}
          progressLabel={
            budgetLimit > 0
              ? `Còn lại: ${formatCurrency(Math.max(budgetLimit - totalExpense, 0))} • ${daysLeft} ngày nữa chốt sổ`
              : 'Chưa thiết lập ngân sách tháng này'
          }
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h3 className="font-semibold text-on-surface">Dòng tiền Thu • Chi theo ngày</h3>
              <p className="text-xs text-secondary mt-0.5">Đối chiếu dòng tiền vào - ra hàng ngày trong Tháng {month}/{year}</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-full bg-primary inline-block" />Thu nhập</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-1.5 rounded-full bg-red-400 inline-block" />Chi tiêu</span>
            </div>
          </div>

          {dailyTrend.length === 0 ? (
            <div className="h-[180px] flex items-center justify-center text-xs text-secondary">
              Chưa có dữ liệu dòng tiền trong tháng {month}/{year}
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={180}>
              <AreaChart data={dailyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#006948" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#006948" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#565E74' }} />
                <YAxis tick={{ fontSize: 11, fill: '#565E74' }} tickFormatter={v => v >= 1e6 ? `${(v / 1e6).toFixed(0)}M` : formatCurrencyShort(v)} />
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Area type="monotone" dataKey="income" stroke="#006948" strokeWidth={2} fill="url(#incomeGrad)" name="Thu nhập" />
                <Area type="monotone" dataKey="expense" stroke="#f43f5e" strokeWidth={2} fill="url(#expenseGrad)" name="Chi tiêu" />
              </AreaChart>
            </ResponsiveContainer>
          )}

          <div className="grid grid-cols-3 gap-4 mt-4 pt-4 border-t border-gray-100">
            <div>
              <p className="text-[11px] text-secondary">Thu bình quân/ngày</p>
              <p className="text-sm font-semibold text-on-surface">{formatCurrency(avgDailyIncome)}</p>
            </div>
            <div>
              <p className="text-[11px] text-secondary">Chi bình quân/ngày</p>
              <p className="text-sm font-semibold text-on-surface">{formatCurrency(avgDailyExpense)}</p>
            </div>
            <div>
              <p className="text-[11px] text-secondary">Ngày chi đỉnh điểm</p>
              <p className="text-sm font-semibold text-red-600">
                {peakExpenseDay && peakExpenseDay.expense > 0
                  ? `${peakExpenseDay.day} (-${formatCurrencyShort(peakExpenseDay.expense)} ₫)`
                  : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Spending donut */}
        <div className="card p-5">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="font-semibold text-on-surface">Cơ cấu chi tiêu</h3>
              <p className="text-xs text-secondary mt-0.5">Phân loại theo danh mục</p>
            </div>
            <span className="badge-info">Tổng: {formatCurrencyShort(totalExpense)}</span>
          </div>
          {categoryChartData.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-xs text-secondary">
              Chưa có khoản chi nào trong tháng này
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={categoryChartData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} dataKey="value" nameKey="name">
                    {categoryChartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {categoryChartData.map((c, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: c.color }} />
                    <span className="flex-1 text-secondary truncate">{c.name}</span>
                    <span className="font-medium text-on-surface">{c.pct}%</span>
                  </div>
                ))}
              </div>
              {topCategory && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <p className="text-[11px] text-secondary">Hạng mục chi nhiều nhất:</p>
                  <p className="text-xs font-semibold text-on-surface mt-0.5">
                    {topCategory.name} ({formatCurrency(topCategory.value)})
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px] text-secondary">receipt_long</span>
                <h3 className="font-semibold text-on-surface">Giao dịch gần đây</h3>
              </div>
              <p className="text-xs text-secondary mt-0.5 ml-7">Cập nhật trực tiếp từ cơ sở dữ liệu Cloudflare D1</p>
            </div>
            <button onClick={() => navigate('/transactions')} className="flex items-center gap-1 text-xs font-medium text-primary hover:underline whitespace-nowrap">
              Xem tất cả giao dịch
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </button>
          </div>
          {recentTx.length === 0 ? (
            <div className="py-10 text-center text-xs text-secondary">
              Chưa có giao dịch nào trong tháng {month}/{year}. Nhấn "Thêm giao dịch" để bắt đầu!
            </div>
          ) : (
            <div className="space-y-1">
              {recentTx.map((t) => {
                const isIncome = t.type === 'income'
                return (
                  <div key={t.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-low transition-colors">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${isIncome ? 'bg-green-50' : 'bg-red-50'}`}>
                      <span className={`material-symbols-outlined text-[18px] ${isIncome ? 'text-primary' : 'text-red-500'}`}>
                        {CATEGORY_ICONS[t.category] || 'receipt'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{t.description}</p>
                      <p className="text-[11px] text-secondary">
                        {formatDate(t.date)} • {ACCOUNT_LABELS[t.account] || t.account} • {t.category}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={`text-sm font-semibold ${isIncome ? 'text-primary' : 'text-red-600'}`}>
                        {isIncome ? '+' : '-'}{formatCurrency(Math.abs(t.amount))}
                      </p>
                      <p className="text-[11px] text-secondary">{isIncome ? 'Đã nhận' : 'Thành công'}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Budget progress */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-amber-500">warning</span>
              <h3 className="font-semibold text-on-surface">Tiến độ ngân sách</h3>
            </div>
            <button onClick={() => navigate('/budget')} className="p-1 rounded-lg hover:bg-surface-low transition-colors" title="Quản lý ngân sách">
              <span className="material-symbols-outlined text-[20px] text-secondary">more_horiz</span>
            </button>
          </div>
          <p className="text-xs text-secondary mb-4">Giới hạn chi theo danh mục</p>

          {budgets.length === 0 ? (
            <div className="py-8 text-center text-xs text-secondary">
              Chưa có ngân sách nào cho tháng {month}/{year}.
            </div>
          ) : (
            <div className="space-y-3">
              {budgets.slice(0, 4).map((b) => {
                const pct = b.limit > 0 ? Math.round((b.spent / b.limit) * 1000) / 10 : 0
                const status = pct > 100 ? 'error' : pct >= 80 ? 'warning' : 'safe'
                return (
                  <div key={b.id} className={`p-3 rounded-xl ${status === 'error' ? 'bg-red-50 border border-red-200' : status === 'warning' ? 'bg-amber-50 border border-amber-200' : ''}`}>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="material-symbols-outlined text-[16px] text-secondary flex-shrink-0">{b.icon || CATEGORY_ICONS[b.category] || 'category'}</span>
                        <span className="text-xs font-medium text-on-surface truncate">{b.category}</span>
                      </div>
                      {status === 'error' ? (
                        <span className="badge-error text-[11px] px-1.5">
                          <span className="material-symbols-outlined text-[12px]">error</span>
                          Vượt {(pct - 100).toFixed(1)}%
                        </span>
                      ) : (
                        <span className={`text-[11px] font-medium whitespace-nowrap ${status === 'warning' ? 'text-amber-600' : 'text-primary'}`}>{pct}%</span>
                      )}
                    </div>
                    <div className="progress-bar-track">
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${Math.min(pct, 100)}%`,
                          background: status === 'error' ? '#EF4444' : status === 'warning' ? '#F59E0B' : '#006948',
                        }}
                      />
                    </div>
                    <p className="text-[10px] text-secondary mt-1">{formatCurrency(b.spent)} / Hạn mức: {formatCurrency(b.limit)}</p>
                  </div>
                )
              })}
            </div>
          )}

          <div className="mt-4 p-3 rounded-xl bg-surface-low flex items-start gap-2">
            <span className="material-symbols-outlined text-amber-500 text-[18px] flex-shrink-0">lightbulb</span>
            <div>
              <p className="text-[11px] font-semibold text-on-surface">Lời khuyên tài chính</p>
              <p className="text-[11px] text-secondary mt-0.5">
                {overBudget
                  ? `Danh mục "${overBudget.category}" đã vượt hạn mức. Hãy cân nhắc bù đắp từ Quỹ dự phòng hoặc cắt giảm chi tiêu trong ${daysLeft} ngày còn lại.`
                  : warningBudget
                  ? `Danh mục "${warningBudget.category}" đã chạm ngưỡng cảnh báo (>80%). Hãy theo dõi sát chi tiêu cuối tháng.`
                  : 'Chi tiêu của bạn đang được kiểm soát tốt trong giới hạn ngân sách tháng này.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
