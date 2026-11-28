import { useState, useEffect, useRef } from 'react'
import { api } from '../utils/api'
import { formatCurrency, toISODate } from '../utils/format'
import { CATEGORIES, ACCOUNTS } from '../utils/constants'

const QUICK_AMOUNTS = [50000, 100000, 500000, 1000000]

export default function TransactionDrawer({ open, onClose, onSaved, editData = null }) {
  const today = toISODate()
  const fileInputRef = useRef(null)

  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    date: today,
    category: '',
    account: 'VCB-8998',
    description: '',
    tags: '',
  })
  const [fileName, setFileName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (editData) {
      setForm({
        type: editData.type || 'expense',
        amount: String(Math.abs(editData.amount) || ''),
        date: editData.date ? editData.date.split('T')[0] : today,
        category: editData.category || '',
        account: editData.account || 'VCB-8998',
        description: editData.description || '',
        tags: editData.tags || '',
      })
    } else {
      setForm({ type: 'expense', amount: '', date: today, category: '', account: 'VCB-8998', description: '', tags: '' })
    }
    setFileName('')
    setError('')
  }, [editData, open, today])

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleTypeChange = (nextType) => {
    const valid = CATEGORIES.some(c => c.value === form.category && (c.type === nextType || c.type === 'both'))
    setForm(f => ({
      ...f,
      type: nextType,
      category: valid ? f.category : '',
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const parsedAmount = parseFloat(String(form.amount).replace(/\./g, ''))
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Vui lòng nhập số tiền hợp lệ lớn hơn 0.')
      return
    }
    if (!form.category || !form.description.trim() || !form.date) {
      setError('Vui lòng điền đầy đủ thông tin bắt buộc.')
      return
    }
    setSaving(true)
    setError('')
    try {
      const payload = {
        type: form.type,
        amount: parsedAmount,
        date: form.date,
        category: form.category,
        account: form.account,
        description: form.description.trim(),
        tags: form.tags.trim(),
      }
      if (editData?.id) {
        await api.updateTransaction(editData.id, payload)
      } else {
        await api.createTransaction(payload)
      }
      onSaved?.()
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const addAmount = (val) => {
    const current = parseFloat(String(form.amount || '0').replace(/\./g, '')) || 0
    set('amount', String(current + val))
  }

  const filteredCategories = CATEGORIES.filter(c => c.type === form.type || c.type === 'both')

  return (
    <>
      {open && <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />}

      <div className={`fixed top-0 right-0 h-full w-[480px] max-w-full bg-white z-50 shadow-2xl flex flex-col transition-transform duration-300 ${open ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div>
            <p className="text-[10px] font-semibold tracking-widest text-secondary uppercase">Biểu mẫu dữ liệu</p>
            <h2 className="text-lg font-bold text-on-surface">{editData ? 'Sửa giao dịch' : 'Thêm giao dịch mới'}</h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-xl hover:bg-surface-low transition-colors">
            <span className="material-symbols-outlined text-secondary">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>}

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-2">Phân loại giao dịch</label>
            <div className="flex rounded-xl border border-outline-variant overflow-hidden">
              {[
                { v: 'expense', icon: 'remove_circle', label: 'Chi tiêu' },
                { v: 'income', icon: 'add_circle', label: 'Thu nhập' },
              ].map(({ v, icon, label }) => (
                <button
                  key={v} type="button"
                  onClick={() => handleTypeChange(v)}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-medium transition-colors border-r last:border-r-0 border-outline-variant ${
                    form.type === v
                      ? v === 'expense' ? 'bg-red-50 text-red-600' : 'bg-primary/10 text-primary'
                      : 'bg-white text-secondary hover:bg-surface-low'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">{icon}</span>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-2">Số tiền giao dịch (VND) *</label>
            <div className="relative">
              <input
                type="number"
                min="1"
                value={form.amount}
                onChange={e => set('amount', e.target.value)}
                placeholder="0"
                className="input-field pr-8 text-lg font-semibold"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-secondary text-sm font-medium">₫</span>
            </div>
            <div className="flex gap-2 mt-2 flex-wrap">
              {QUICK_AMOUNTS.map(a => (
                <button key={a} type="button" onClick={() => addAmount(a)}
                  className="px-3 py-1 rounded-full border border-outline-variant text-xs font-medium text-secondary hover:bg-surface-low hover:text-primary transition-colors">
                  +{formatCurrency(a).replace(' ₫', '')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-2">Ngày giao dịch *</label>
            <input type="date" value={form.date} onChange={e => set('date', e.target.value)} className="input-field" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-2">Danh mục *</label>
            <select value={form.category} onChange={e => set('category', e.target.value)} className="select-field">
              <option value="">-- Chọn danh mục --</option>
              {filteredCategories.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-2">Tài khoản nguồn / Ví *</label>
            <select value={form.account} onChange={e => set('account', e.target.value)} className="select-field">
              {ACCOUNTS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-2">Mô tả ngắn *</label>
            <input type="text" value={form.description} onChange={e => set('description', e.target.value)}
              placeholder="Ví dụ: Ăn trưa cùng đồng nghiệp phòng Marketing"
              className="input-field" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-2">Thẻ phân loại (#Tag) & Ghi chú</label>
            <input type="text" value={form.tags} onChange={e => set('tags', e.target.value)}
              placeholder="#CôngTác #ĂnTrưa #DựÁn"
              className="input-field" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-2">Hóa đơn chứng từ (Hình ảnh / PDF)</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={e => setFileName(e.target.files?.[0]?.name || '')}
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-outline-variant rounded-xl p-4 text-center hover:border-primary/50 transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-secondary text-[32px]">upload_file</span>
              <p className="text-xs text-secondary mt-1">
                {fileName ? `Đã chọn: ${fileName}` : 'Nhấn để chọn hình ảnh hoặc PDF'}
              </p>
            </div>
          </div>
        </form>

        <div className="flex items-center gap-3 px-6 py-4 border-t border-gray-100">
          <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Hủy bỏ</button>
          <button onClick={handleSubmit} disabled={saving} className="btn-primary flex-1 justify-center">
            {saving ? (
              <span className="animate-spin material-symbols-outlined text-[18px]">sync</span>
            ) : (
              <span className="material-symbols-outlined text-[18px]">check</span>
            )}
            {saving ? 'Đang lưu...' : 'Lưu giao dịch'}
          </button>
        </div>
      </div>
    </>
  )
}
