import { useEffect, useState, useMemo } from 'react'
import { api } from '../utils/api'
import { formatCurrency, formatCurrencyShort, formatDate, downloadCSV } from '../utils/format'
import { CATEGORY_COLORS, DEFAULT_CATEGORY_COLOR } from '../utils/constants'
import {
  ComposedChart, Bar, Line, LabelList, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer
} from 'recharts'

const FALLBACK_COLORS = ['#645EFB', '#006948', '#D97706', '#0EA5E9', '#64748B', '#E11D48']

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-card-md p-3 text-xs">
      <p className="font-semibold text-on-surface mb-2">{label}</p>
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 mb-1">
          <span className="w-2.5 h-2.5 rounded-full" style={{ background: p.color || p.fill }} />
          <span className="text-secondary">{p.name}:</span>
          <span className="font-medium text-on-surface">{formatCurrency(p.value)}</span>
        </div>
      ))}
    </div>
  )
}

export default function Reports({ refreshKey }) {
  const now = new Date()
  const year = now.getFullYear()

  const [period, setPeriod] = useState('month') // 'month' | 'quarter' | 'year'
  const [monthly, setMonthly] = useState([])
  const [topExpenses, setTopExpenses] = useState([])
  const [categories, setCategories] = useState([])
  const [showTrend, setShowTrend] = useState(true)
  const [showPeakLabels, setShowPeakLabels] = useState(true)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    Promise.all([
      api.getMonthlyTrend(year),
      api.getTopExpenses({ year, limit: 5 }),
      api.getCategoryBreakdown({ year }),
    ])
      .then(([mRes, topRes, catRes]) => {
        if (!active) return
        setMonthly(mRes?.data || [])
        setTopExpenses(topRes?.data || [])
        setCategories(catRes?.data || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [year, refreshKey])

  const chartData = useMemo(() => {
    if (period === 'quarter') {
      return [0, 1, 2, 3].map(q => {
        const slice = monthly.slice(q * 3, q * 3 + 3)
        const income = slice.reduce((s, m) => s + (m.income || 0), 0)
        const expense = slice.reduce((s, m) => s + (m.expense || 0), 0)
        return { label: `Q${q + 1}`, income, expense, net: income - expense }
      })
    }
    if (period === 'year') {
      const income = monthly.reduce((s, m) => s + (m.income || 0), 0)
      const expense = monthly.reduce((s, m) => s + (m.expense || 0), 0)
      return [{ label: `Năm ${year}`, income, expense, net: income - expense }]
    }
    return monthly.map(m => ({ ...m, label: m.month, net: (m.income || 0) - (m.expense || 0) }))
  }, [monthly, period, year])

  const activeMonths = monthly.filter(m => m.income > 0 || m.expense > 0)
  const divisor = activeMonths.length || 1
  const totalSaved = monthly.reduce((s, m) => s + ((m.income || 0) - (m.expense || 0)), 0)
  const totalIncomeYear = monthly.reduce((s, m) => s + (m.income || 0), 0)
  const totalExpenseYear = monthly.reduce((s, m) => s + (m.expense || 0), 0)
  const avgIncome = Math.round(totalIncomeYear / divisor)
  const avgExpense = Math.round(totalExpenseYear / divisor)
  const savingRate = totalIncomeYear > 0 ? ((totalIncomeYear - totalExpenseYear) / totalIncomeYear) * 100 : 0

  const peakMonth = activeMonths.reduce((best, m) => (m.net > (best?.net ?? -Infinity) ? m : best), null)
  const peakRate = peakMonth && peakMonth.income > 0 ? ((peakMonth.net / peakMonth.income) * 100).toFixed(1) : '0.0'

  const top5Sum = topExpenses.reduce((s, e) => s + (e.amount || 0), 0)
  const top5Share = totalExpenseYear > 0 ? ((top5Sum / totalExpenseYear) * 100).toFixed(1) : '0.0'

  const handleExportReport = () => {
    const headers = ['Kỳ', 'Thu nhập (VND)', 'Chi tiêu (VND)', 'Tích lũy ròng (VND)']
    const rows = chartData.map(d => [d.label, d.income, d.expense, d.net])
    downloadCSV(`finflow-bao-cao-${year}.csv`, headers, rows)
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[10px] font-semibold tracking-widest text-secondary uppercase">Phân tích dữ liệu</span>
          <span className="text-secondary text-[10px]">•</span>
          <span className="text-[10px] text-secondary">
            Dữ liệu phân tích cập nhật lúc {now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} ngày {formatDate(now)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 mt-2 flex-wrap">
          <h1 className="text-2xl font-bold text-on-surface">Báo cáo & Phân tích tài chính cá nhân</h1>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex rounded-xl border border-outline-variant overflow-hidden">
              {[
                { k: 'month', l: 'Theo Tháng' },
                { k: 'quarter', l: 'Theo Quý' },
                { k: 'year', l: `Năm ${year}` },
              ].map(({ k, l }) => (
                <button key={k} onClick={() => setPeriod(k)}
                  className={`px-4 py-2 text-xs font-medium transition-colors border-r border-outline-variant last:border-0 whitespace-nowrap ${
                    period === k ? 'bg-primary text-white' : 'bg-white text-secondary hover:bg-surface-low'
                  }`}>{l}</button>
              ))}
            </div>
            <button onClick={() => window.print()} className="btn-secondary">
              <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
              In báo cáo PDF
            </button>
            <button onClick={handleExportReport} className="btn-primary">
              <span className="material-symbols-outlined text-[18px]">ios_share</span>
              Xuất báo cáo chi tiết
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="card p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-secondary">Tổng Tích Lũy Năm {year}</p>
              <p className="text-xl font-bold text-on-surface mt-1 truncate" title={formatCurrency(totalSaved)}>
                {loading && !monthly.length ? '...' : formatCurrency(totalSaved)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-purple-500 text-[22px]">savings</span>
            </div>
          </div>
          <p className="text-[11px] text-primary font-medium mt-2">Tổng hợp từ {activeMonths.length} tháng có giao dịch</p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-secondary">Thu Nhập TB Tháng</p>
              <p className="text-xl font-bold text-primary mt-1 truncate" title={formatCurrency(avgIncome)}>
                {loading && !monthly.length ? '...' : formatCurrency(avgIncome)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-primary text-[22px]">payments</span>
            </div>
          </div>
          <p className="text-[11px] text-secondary mt-2">Tổng thu năm: {formatCurrencyShort(totalIncomeYear)} ₫</p>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-secondary">Chi Tiêu TB Tháng</p>
              <p className="text-xl font-bold text-on-surface mt-1 truncate" title={formatCurrency(avgExpense)}>
                {loading && !monthly.length ? '...' : formatCurrency(avgExpense)}
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-red-400 text-[22px]">shopping_bag</span>
            </div>
          </div>
          <div className="flex items-center gap-1 mt-2">
            <span className="material-symbols-outlined text-primary text-[14px]">south</span>
            <p className="text-[11px] text-primary font-medium">Tổng chi năm: {formatCurrencyShort(totalExpenseYear)} ₫</p>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-secondary">Tỷ Lệ Tiết Kiệm TB</p>
              <p className="text-xl font-bold text-primary mt-1">{savingRate.toFixed(1)}%</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center flex-shrink-0">
              <span className="material-symbols-outlined text-primary text-[22px]">health_and_safety</span>
            </div>
          </div>
          <span className={`mt-2 inline-flex ${savingRate >= 20 ? 'badge-success' : 'badge-warning'}`}>
            {savingRate >= 20 ? 'Mức tiết kiệm tốt' : 'Cần cải thiện tiết kiệm'}
          </span>
        </div>
      </div>

      {/* Monthly Combo Chart */}
      <div className="card p-5">
        <div className="flex items-start justify-between mb-4 gap-4 flex-wrap">
          <div>
            <h3 className="font-semibold text-on-surface">
              Diễn biến Thu nhập & Chi tiêu ({period === 'quarter' ? `Quý 1 - 4/${year}` : period === 'year' ? `Năm ${year}` : `T1 - T12/${year}`})
            </h3>
            <p className="text-xs text-secondary mt-0.5">So sánh trực quan biến động dòng tiền và xu hướng gia tăng thặng dư ròng</p>
          </div>
          <div className="flex items-center gap-4 text-xs flex-wrap">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm inline-block bg-primary" />
              Thu nhập
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm inline-block" style={{ background: '#f43f5e' }} />
              Chi tiêu
            </span>
            {showTrend && (
              <span className="flex items-center gap-1.5">
                <span className="w-6 border-t-2 border-dashed inline-block" style={{ borderColor: '#645EFB' }} />
                Tích lũy ròng
              </span>
            )}
          </div>
        </div>

        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={chartData} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#565E74' }} />
            <YAxis tick={{ fontSize: 11, fill: '#565E74' }} tickFormatter={v => `${(v / 1e6).toFixed(0)}M`} />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="income" name="Thu nhập" fill="#006948" radius={[4, 4, 0, 0]} maxBarSize={28}>
              {showPeakLabels && (
                <LabelList dataKey="income" position="top" formatter={v => v > 0 ? formatCurrencyShort(v) : ''} style={{ fontSize: 10, fill: '#006948' }} />
              )}
            </Bar>
            <Bar dataKey="expense" name="Chi tiêu" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={28} />
            {showTrend && (
              <Line
                type="monotone"
                dataKey="net"
                name="Tích lũy ròng"
                stroke="#645EFB"
                strokeWidth={2}
                strokeDasharray="6 3"
                dot={{ fill: '#645EFB', r: 4 }}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>

        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between gap-4 flex-wrap">
          <p className="text-xs text-secondary">
            {peakMonth ? (
              <>
                <span className="font-medium text-on-surface">{peakMonth.month}/{year}</span> ghi nhận mức thặng dư ròng cao nhất năm ({formatCurrency(peakMonth.net)}, đạt {peakRate}% trên tổng thu)
              </>
            ) : (
              'Chưa có đủ dữ liệu so sánh giữa các tháng'
            )}
          </p>
          <div className="flex items-center gap-4 text-xs text-secondary">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={showTrend} onChange={e => setShowTrend(e.target.checked)} className="rounded" />
              Dòng xu hướng tích lũy
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={showPeakLabels} onChange={e => setShowPeakLabels(e.target.checked)} className="rounded" />
              Gắn nhãn giá trị đỉnh
            </label>
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-secondary">order_approve</span>
              <h3 className="font-semibold text-on-surface">Top 5 Khoản Chi Tiêu Lớn Nhất</h3>
            </div>
            <span className="badge-info">Năm {year}</span>
          </div>
          {topExpenses.length === 0 ? (
            <div className="py-8 text-center text-xs text-secondary">Chưa có khoản chi tiêu nào trong năm {year}</div>
          ) : (
            <div className="space-y-3">
              {topExpenses.map((e, i) => {
                const share = totalExpenseYear > 0 ? ((e.amount / totalExpenseYear) * 100).toFixed(1) : '0.0'
                return (
                  <div key={e.id || i} className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 font-bold text-sm ${
                      i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-gray-100 text-secondary' : 'bg-surface-low text-secondary'
                    }`}>
                      {i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-on-surface truncate">{e.description}</p>
                      <p className="text-[11px] text-secondary">{e.category} • {formatDate(e.date)}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-sm font-semibold text-red-600">{formatCurrency(e.amount)}</p>
                      <p className="text-[11px] text-secondary">{share}% tổng chi</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-secondary">
            <span>Tổng 5 khoản chi lớn chiếm <span className="font-semibold text-on-surface">{top5Share}%</span> tổng chi năm</span>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px] text-secondary">donut_small</span>
              <h3 className="font-semibold text-on-surface">Cơ Cấu Chi Tiêu Theo Danh Mục</h3>
            </div>
            <span className="badge-info">Năm {year}</span>
          </div>
          {categories.length === 0 ? (
            <div className="py-8 text-center text-xs text-secondary">Chưa có dữ liệu chi tiêu theo danh mục</div>
          ) : (
            <div className="space-y-4">
              {categories.slice(0, 6).map((c, i) => {
                const color = CATEGORY_COLORS[c.category] || FALLBACK_COLORS[i % FALLBACK_COLORS.length] || DEFAULT_CATEGORY_COLOR
                return (
                  <div key={c.category}>
                    <div className="flex items-center justify-between mb-1.5 gap-2">
                      <span className="text-sm text-on-surface truncate">{c.category}</span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-xs text-secondary">{formatCurrencyShort(c.total_amount)} ₫</span>
                        <span className="text-sm font-bold text-on-surface">{c.pct}%</span>
                      </div>
                    </div>
                    <div className="progress-bar-track">
                      <div className="progress-bar-fill" style={{ width: `${c.pct}%`, background: color }} />
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-secondary">
            <span>Tổng số danh mục phát sinh chi tiêu: <span className="font-semibold text-on-surface">{categories.length}</span></span>
            <span>Tổng chi: <span className="font-semibold text-on-surface">{formatCurrency(totalExpenseYear)}</span></span>
          </div>
        </div>
      </div>
    </div>
  )
}
