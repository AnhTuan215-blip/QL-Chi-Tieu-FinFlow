import { useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import Sidebar from './components/Layout/Sidebar'
import Header from './components/Layout/Header'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Budget from './pages/Budget'
import Reports from './pages/Reports'
import TransactionDrawer from './components/TransactionDrawer'

export default function App() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editTransaction, setEditTransaction] = useState(null)
  const [refreshKey, setRefreshKey] = useState(0)

  const openNewTransaction = () => {
    setEditTransaction(null)
    setDrawerOpen(true)
  }

  const openEditTransaction = (tx) => {
    setEditTransaction(tx)
    setDrawerOpen(true)
  }

  const triggerRefresh = () => setRefreshKey(k => k + 1)

  return (
    <div className="min-h-screen bg-surface">
      <Sidebar />
      <Header onNewTransaction={openNewTransaction} refreshKey={refreshKey} />

      <main className="pl-64 pt-16 min-h-screen">
        <Routes>
          <Route path="/" element={<Dashboard onNewTransaction={openNewTransaction} refreshKey={refreshKey} />} />
          <Route path="/transactions" element={
            <Transactions
              onNewTransaction={openNewTransaction}
              onEditTransaction={openEditTransaction}
              onDataChanged={triggerRefresh}
              refreshKey={refreshKey}
            />
          } />
          <Route path="/budget" element={<Budget refreshKey={refreshKey} onDataChanged={triggerRefresh} />} />
          <Route path="/reports" element={<Reports refreshKey={refreshKey} />} />
        </Routes>
      </main>

      <TransactionDrawer
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setEditTransaction(null) }}
        onSaved={triggerRefresh}
        editData={editTransaction}
      />
    </div>
  )
}
