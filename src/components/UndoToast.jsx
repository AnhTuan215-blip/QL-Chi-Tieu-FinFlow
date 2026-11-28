import { useEffect, useState } from 'react'

export default function UndoToast({ message, onUndo, onDismiss, durationMs = 5000 }) {
  const [timeLeft, setTimeLeft] = useState(Math.ceil(durationMs / 1000))

  useEffect(() => {
    if (!message) return
    setTimeLeft(Math.ceil(durationMs / 1000))
    const timer = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timer); onDismiss?.(); return 0 }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [message])

  if (!message) return null

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl shadow-lg"
      style={{ backgroundColor: '#213145', color: '#EAF1FF' }}>
      <span className="material-symbols-outlined text-[20px] text-red-300">delete</span>
      <span className="text-sm">{message}</span>
      <button onClick={onUndo}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-dark transition-colors">
        <span className="material-symbols-outlined text-[14px]">undo</span>
        Hoàn tác ({timeLeft}s)
      </button>
      <button onClick={onDismiss} className="p-1 rounded-lg hover:bg-white/10 transition-colors">
        <span className="material-symbols-outlined text-[18px]">close</span>
      </button>
    </div>
  )
}
