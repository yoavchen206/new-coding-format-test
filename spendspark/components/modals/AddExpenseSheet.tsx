'use client'

import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { X } from 'lucide-react'
import { EXPENSE_CATEGORIES, CATEGORY_LABELS, CATEGORY_EMOJIS, ExpenseCategory } from '@/types'
import { useQueryClient } from '@tanstack/react-query'

const schema = z.object({
  amount: z.string().min(1, 'Amount is required'),
  description: z.string().optional(),
  category: z.string(),
  expense_date: z.string(),
})

type FormData = z.infer<typeof schema>

interface AddExpenseSheetProps {
  onClose: () => void
}

export function AddExpenseSheet({ onClose }: AddExpenseSheetProps) {
  const queryClient = useQueryClient()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [autoCategory, setAutoCategory] = useState<string>('other')
  const [badgesAwarded, setBadgesAwarded] = useState<{ name: string; iconEmoji: string }[]>([])
  const [showSuccess, setShowSuccess] = useState(false)

  const today = new Date().toISOString().split('T')[0]

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { category: 'other', expense_date: today },
  })

  const description = watch('description')
  const selectedCategory = watch('category')

  // Auto-categorize on description change
  useEffect(() => {
    if (!description || description.length < 2) return
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/expenses/categorize?q=${encodeURIComponent(description)}`)
        if (res.ok) {
          const data = await res.json()
          if (data.confidence !== 'none' && data.confidence !== 'low') {
            setAutoCategory(data.suggested)
            setValue('category', data.suggested)
          }
        }
      } catch {}
    }, 400)
    return () => clearTimeout(timer)
  }, [description, setValue])

  const onSubmit = async (data: FormData) => {
    setSaving(true)
    setError('')
    try {
      const amountCents = Math.round(parseFloat(data.amount) * 100)
      if (isNaN(amountCents) || amountCents <= 0) {
        setError('Please enter a valid amount greater than $0')
        setSaving(false)
        return
      }

      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount_cents: amountCents,
          category: data.category,
          description: data.description || undefined,
          expense_date: data.expense_date,
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        setError(err.error?.message ?? 'Failed to save expense')
        setSaving(false)
        return
      }

      const result = await res.json()
      if (result.badgesAwarded?.length > 0) {
        setBadgesAwarded(result.badgesAwarded)
      }

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['streak'] })
      queryClient.invalidateQueries({ queryKey: ['badges-pending'] })

      setShowSuccess(true)
      setTimeout(onClose, 1200)
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/40 z-50 animate-fade-in"
        onClick={onClose}
      />

      {/* Sheet */}
      <div className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up">
        <div className="bg-white rounded-t-3xl px-6 pt-4 pb-8 max-w-lg mx-auto">
          {/* Drag handle */}
          <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />

          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-gray-900">Log Expense</h2>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100">
              <X size={20} className="text-gray-500" />
            </button>
          </div>

          {showSuccess ? (
            <div className="text-center py-8">
              <div className="text-5xl mb-3">✅</div>
              <p className="text-lg font-semibold text-gray-900">Saved!</p>
              {badgesAwarded.length > 0 && (
                <p className="text-purple-700 mt-2">
                  {badgesAwarded.map((b) => `${b.iconEmoji} ${b.name}`).join(', ')}
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* Amount */}
              <div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400">$</span>
                  <input
                    {...register('amount')}
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    inputMode="decimal"
                    autoFocus
                    className="w-full text-3xl font-bold text-center py-3 border-b-2 border-gray-200 focus:border-purple-600 outline-none bg-transparent pl-8"
                  />
                </div>
                {errors.amount && (
                  <p className="text-red-500 text-xs mt-1">{errors.amount.message}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <input
                  {...register('description')}
                  placeholder="Where'd it go? (optional)"
                  className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 focus:ring-2 focus:ring-purple-100 outline-none"
                />
              </div>

              {/* Category chips */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-2">Category</p>
                <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                  {EXPENSE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setValue('category', cat)}
                      className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                        selectedCategory === cat
                          ? 'bg-purple-100 text-purple-700 ring-2 ring-purple-400'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      <span>{CATEGORY_EMOJIS[cat as ExpenseCategory]}</span>
                      <span>{CATEGORY_LABELS[cat as ExpenseCategory]}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Date */}
              <div>
                <p className="text-xs font-medium text-gray-500 mb-2">Date</p>
                <input
                  {...register('expense_date')}
                  type="date"
                  className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
                />
              </div>

              {error && (
                <p className="text-red-500 text-sm bg-red-50 rounded-xl px-4 py-2">{error}</p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full bg-purple-700 text-white font-semibold py-4 rounded-2xl hover:bg-purple-800 active:scale-[0.98] transition-all disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Expense'}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full text-gray-500 font-medium py-2"
              >
                Cancel
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  )
}
