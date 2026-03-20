'use client'

import { useState } from 'react'
import { BottomNav } from './BottomNav'
import { AddExpenseSheet } from '../modals/AddExpenseSheet'

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [showAddExpense, setShowAddExpense] = useState(false)

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <main className="max-w-lg mx-auto">
        {children}
      </main>
      <BottomNav onAddExpense={() => setShowAddExpense(true)} />
      {showAddExpense && (
        <AddExpenseSheet onClose={() => setShowAddExpense(false)} />
      )}
    </div>
  )
}
