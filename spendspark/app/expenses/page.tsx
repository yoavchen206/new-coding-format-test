'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { CATEGORY_COLORS, CATEGORY_EMOJIS, CATEGORY_LABELS, ExpenseCategory } from '@/types'
import { formatCents } from '@/lib/utils'
import { Pencil, Trash2, X } from 'lucide-react'

interface Expense {
  id: string
  amountCents: number
  category: string
  description: string | null
  expenseDate: string
  createdAt: string
}

export default function ExpensesPage() {
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['expenses'],
    queryFn: async () => {
      const res = await fetch('/api/expenses?pageSize=50&sortBy=expense_date&sortOrder=desc')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const expenses: Expense[] = data?.data ?? []

  // Group by date
  const grouped = expenses.reduce<Record<string, Expense[]>>((acc, exp) => {
    const date = exp.expenseDate
    if (!acc[date]) acc[date] = []
    acc[date].push(exp)
    return acc
  }, {})

  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a))

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this expense?')) return
    setDeletingId(id)
    try {
      await fetch(`/api/expenses/${id}`, { method: 'DELETE' })
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    } finally {
      setDeletingId(null)
    }
  }

  const formatDateLabel = (dateStr: string) => {
    const today = new Date().toISOString().split('T')[0]
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]
    if (dateStr === today) return 'Today'
    if (dateStr === yesterday) return 'Yesterday'
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric'
    })
  }

  return (
    <AppLayout>
      <div className="px-4 pt-6 pb-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">My Expenses</h1>
        {expenses.length > 0 && (
          <p className="text-sm text-gray-500 mb-4">
            {expenses.length} expenses · {formatCents(expenses.reduce((s, e) => s + e.amountCents, 0))} total
          </p>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 animate-pulse">
                <div className="h-4 bg-gray-100 rounded w-3/4 mb-2" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : expenses.length === 0 ? (
          <div className="text-center py-16">
            <div className="text-5xl mb-4">📋</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No expenses yet</h3>
            <p className="text-gray-500">Tap + to log your first expense</p>
          </div>
        ) : (
          <div className="space-y-4">
            {sortedDates.map((date) => (
              <div key={date}>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 px-1">
                  {formatDateLabel(date)}
                </p>
                <div className="space-y-2">
                  {grouped[date].map((exp) => (
                    <ExpenseRow
                      key={exp.id}
                      expense={exp}
                      onEdit={() => setEditingExpense(exp)}
                      onDelete={() => handleDelete(exp.id)}
                      isDeleting={deletingId === exp.id}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editingExpense && (
        <EditExpenseSheet
          expense={editingExpense}
          onClose={() => setEditingExpense(null)}
        />
      )}
    </AppLayout>
  )
}

function ExpenseRow({
  expense, onEdit, onDelete, isDeleting
}: {
  expense: Expense
  onEdit: () => void
  onDelete: () => void
  isDeleting: boolean
}) {
  const color = CATEGORY_COLORS[expense.category as ExpenseCategory] ?? '#9CA3AF'
  const emoji = CATEGORY_EMOJIS[expense.category as ExpenseCategory] ?? '📦'

  return (
    <div
      className="bg-white rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3"
      style={{ borderLeft: `4px solid ${color}` }}
    >
      <span className="text-xl">{emoji}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 truncate">
          {expense.description ?? CATEGORY_LABELS[expense.category as ExpenseCategory]}
        </p>
        <p className="text-xs text-gray-400">
          {CATEGORY_LABELS[expense.category as ExpenseCategory]}
        </p>
      </div>
      <span className="text-sm font-bold text-gray-900">{formatCents(expense.amountCents)}</span>
      <div className="flex gap-1">
        <button
          onClick={onEdit}
          className="p-1.5 rounded-xl hover:bg-gray-100 text-gray-400"
        >
          <Pencil size={14} />
        </button>
        <button
          onClick={onDelete}
          disabled={isDeleting}
          className="p-1.5 rounded-xl hover:bg-red-50 text-red-400 disabled:opacity-50"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  )
}

function EditExpenseSheet({ expense, onClose }: { expense: Expense; onClose: () => void }) {
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState(String(expense.amountCents / 100))
  const [description, setDescription] = useState(expense.description ?? '')
  const [category, setCategory] = useState(expense.category)
  const [expenseDate, setExpenseDate] = useState(expense.expenseDate)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    const amountCents = Math.round(parseFloat(amount) * 100)
    await fetch(`/api/expenses/${expense.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount_cents: amountCents, category, description: description || null, expense_date: expenseDate }),
    })
    queryClient.invalidateQueries({ queryKey: ['expenses'] })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    setSaving(false)
    onClose()
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-50 animate-fade-in" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up">
        <div className="bg-white rounded-t-3xl px-6 pt-4 pb-8 max-w-lg mx-auto">
          <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-semibold">Edit Expense</h2>
            <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Amount</label>
              <input
                type="number" step="0.01" value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-lg font-semibold focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Description</label>
              <input
                value={description} onChange={(e) => setDescription(e.target.value)}
                placeholder="Merchant or note"
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-2">Category</label>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => (
                  <button
                    key={cat} type="button" onClick={() => setCategory(cat)}
                    className={`flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium ${
                      category === cat ? 'bg-purple-100 text-purple-700 ring-2 ring-purple-400' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {CATEGORY_EMOJIS[cat]} {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Date</label>
              <input
                type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              />
            </div>

            <button
              onClick={handleSave} disabled={saving}
              className="w-full bg-purple-700 text-white font-semibold py-4 rounded-2xl hover:bg-purple-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
