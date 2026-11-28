export const CATEGORIES = [
  { value: 'Ăn uống & Cafe', label: '🍽️ Ăn uống & Cafe', type: 'expense', icon: 'restaurant', color: '#006948' },
  { value: 'Nhà cửa & Tiện ích', label: '🏠 Nhà cửa & Tiện ích', type: 'expense', icon: 'apartment', color: '#645EFB' },
  { value: 'Di chuyển & Xăng xe', label: '🛵 Di chuyển & Xăng xe', type: 'expense', icon: 'local_gas_station', color: '#0284C7' },
  { value: 'Mua sắm cá nhân', label: '🛍️ Mua sắm cá nhân', type: 'expense', icon: 'shopping_bag', color: '#E11D48' },
  { value: 'Giải trí & Xem phim', label: '🎬 Giải trí & Xem phim', type: 'expense', icon: 'movie', color: '#D97706' },
  { value: 'Y tế & Sức khỏe', label: '💊 Y tế & Sức khỏe', type: 'expense', icon: 'medical_services', color: '#10B981' },
  { value: 'Học tập & Phát triển', label: '📚 Học tập & Phát triển', type: 'expense', icon: 'school', color: '#0EA5E9' },
  { value: 'Hóa đơn tiện ích', label: '⚡ Hóa đơn tiện ích', type: 'expense', icon: 'bolt', color: '#4B41E1' },
  { value: 'Quỹ dự phòng', label: '🔒 Quỹ dự phòng', type: 'expense', icon: 'savings', color: '#64748B' },
  { value: 'Lương & Thưởng', label: '💼 Lương & Thưởng', type: 'income', icon: 'payments', color: '#006948' },
  { value: 'Freelance', label: '💻 Freelance', type: 'income', icon: 'laptop_chromebook', color: '#645EFB' },
  { value: 'Đầu tư tài chính', label: '📈 Đầu tư tài chính', type: 'income', icon: 'trending_up', color: '#D97706' },
  { value: 'Khoản khác', label: '📦 Khoản khác', type: 'both', icon: 'category', color: '#64748B' },
]

export const EXPENSE_CATEGORIES = CATEGORIES.filter(c => c.type === 'expense' || c.type === 'both')

export const ACCOUNTS = [
  { value: 'VCB-8998', label: 'Vietcombank (*8998)', short: 'VCB - 8998' },
  { value: 'TCB-2241', label: 'Techcombank (*2241)', short: 'TCB - 2241' },
  { value: 'MOMO', label: 'Ví MoMo', short: 'Ví MoMo' },
  { value: 'CASH', label: 'Tiền mặt', short: 'Tiền mặt' },
]

export const ACCOUNT_LABELS = Object.fromEntries(ACCOUNTS.map(a => [a.value, a.short]))
export const CATEGORY_ICONS = Object.fromEntries(CATEGORIES.map(c => [c.value, c.icon]))
export const CATEGORY_COLORS = Object.fromEntries(CATEGORIES.map(c => [c.value, c.color]))
export const DEFAULT_CATEGORY_COLOR = '#64748B'
