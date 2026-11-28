// Format VND currency
export const formatCurrency = (amount) => {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '0 ₫'
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    minimumFractionDigits: 0,
  }).format(amount)
}

// Format short currency (e.g., 48.5M)
export const formatCurrencyShort = (amount) => {
  if (!amount) return '0'
  if (Math.abs(amount) >= 1_000_000_000) return (amount / 1_000_000_000).toFixed(1) + 'B'
  if (Math.abs(amount) >= 1_000_000) return (amount / 1_000_000).toFixed(1) + 'M'
  if (Math.abs(amount) >= 1_000) return (amount / 1_000).toFixed(0) + 'K'
  return amount.toString()
}

// Format date safely (handles YYYY-MM-DD without timezone drift)
export const formatDate = (dateInput) => {
  if (!dateInput) return ''
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split('-')
    return `${d}/${m}/${y}`
  }
  const d = new Date(dateInput)
  if (Number.isNaN(d.getTime())) return String(dateInput)
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// Convert Date object to YYYY-MM-DD in local timezone
export const toISODate = (d = new Date()) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

// Download CSV with UTF-8 BOM for Vietnamese Excel compatibility
export const downloadCSV = (filename, headers, rows) => {
  const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`
  const csv = [
    headers.map(escape).join(','),
    ...rows.map(row => row.map(escape).join(','))
  ].join('\r\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
