import { NavLink } from 'react-router-dom'

const navItems = [
  { to: '/', icon: 'dashboard', label: 'Tổng quan', end: true },
  { to: '/transactions', icon: 'receipt_long', label: 'Thu & Chi' },
  { to: '/budget', icon: 'account_balance_wallet', label: 'Ngân sách' },
  { to: '/reports', icon: 'query_stats', label: 'Báo cáo & Thống kê' },
]

export default function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-100 shadow-card z-30 flex flex-col">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center flex-shrink-0">
          <span className="text-primary-fixed font-bold text-sm">FF</span>
        </div>
        <div className="flex flex-col">
          <span className="font-bold text-on-surface text-base leading-none">FinFlow</span>
          <span className="text-xs text-secondary mt-0.5">Cá nhân</span>
        </div>
        <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-semibold bg-surface-low text-primary border border-primary/20">
          Cá nhân
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <p className="text-[10px] font-semibold tracking-widest text-secondary uppercase px-3 mb-2">Điều hướng</p>
        {navItems.map(({ to, icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `nav-link ${isActive ? 'active' : ''}`
            }
          >
            <span className="material-symbols-outlined text-[20px]">{icon}</span>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-4 py-4 border-t border-gray-100">
        <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-low">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-[16px]">person</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-on-surface truncate">Người dùng</p>
            <p className="text-[10px] text-secondary">Tài khoản cá nhân</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
