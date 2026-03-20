'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { formatCents } from '@/lib/utils'
import { Plus, X } from 'lucide-react'

interface Goal {
  id: string
  name: string
  targetAmountCents: number
  currentAmountCents: number
  progressPct: number
  deadline: string | null
  iconEmoji: string | null
  isCompleted: boolean
  daysRemaining: number | null
}

export default function GoalsPage() {
  const [showAdd, setShowAdd] = useState(false)
  const [addingProgressTo, setAddingProgressTo] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['goals'],
    queryFn: async () => {
      const res = await fetch('/api/goals')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const goals: Goal[] = data?.data ?? []

  const handleAddProgress = async (goalId: string, amountCents: number) => {
    const res = await fetch(`/api/goals/${goalId}/contributions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount_cents: amountCents }),
    })
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ['goals'] })
      setAddingProgressTo(null)
    }
  }

  return (
    <AppLayout>
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900">My Goals</h1>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 bg-purple-700 text-white text-sm font-semibold px-4 py-2 rounded-xl"
          >
            <Plus size={16} />
            New Goal
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 animate-pulse">
                <div className="h-5 bg-gray-100 rounded w-1/2 mb-3" />
                <div className="h-3 bg-gray-100 rounded mb-2" />
                <div className="h-2 bg-gray-100 rounded w-3/4" />
              </div>
            ))}
          </div>
        ) : goals.length === 0 ? (
          <div className="text-center py-14">
            <div className="text-5xl mb-4">🎯</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Set your first goal</h3>
            <p className="text-gray-500 mb-6">Start making your dreams happen ✨</p>
            <button
              onClick={() => setShowAdd(true)}
              className="bg-purple-700 text-white font-semibold px-6 py-3 rounded-2xl"
            >
              + Create Goal
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {goals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                onAddProgress={() => setAddingProgressTo(goal.id)}
              />
            ))}

            {goals.length < 5 && (
              <button
                onClick={() => setShowAdd(true)}
                className="w-full border-2 border-dashed border-gray-200 rounded-2xl py-4 text-gray-400 text-sm font-medium hover:border-purple-300 hover:text-purple-500 transition-colors"
              >
                + Create a new goal
              </button>
            )}
          </div>
        )}
      </div>

      {showAdd && <AddGoalSheet onClose={() => setShowAdd(false)} />}
      {addingProgressTo && (
        <AddProgressSheet
          goalId={addingProgressTo}
          onClose={() => setAddingProgressTo(null)}
          onSave={handleAddProgress}
        />
      )}
    </AppLayout>
  )
}

function GoalCard({ goal, onAddProgress }: { goal: Goal; onAddProgress: () => void }) {
  const pct = goal.progressPct

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{goal.iconEmoji ?? '🎯'}</span>
          <div>
            <h3 className="font-semibold text-gray-900">{goal.name}</h3>
            {goal.deadline && goal.daysRemaining !== null && (
              <p className={`text-xs mt-0.5 ${goal.daysRemaining < 0 ? 'text-red-400' : 'text-gray-400'}`}>
                {goal.daysRemaining < 0
                  ? `${Math.abs(goal.daysRemaining)}d overdue`
                  : `${goal.daysRemaining}d left`}
              </p>
            )}
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-gray-900">{pct.toFixed(0)}%</p>
        </div>
      </div>

      <div className="mb-3">
        <div className="flex justify-between text-xs text-gray-500 mb-1.5">
          <span>{formatCents(goal.currentAmountCents)}</span>
          <span>{formatCents(goal.targetAmountCents)}</span>
        </div>
        <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-purple-600 rounded-full transition-all duration-700"
            style={{ width: `${Math.min(100, pct)}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-gray-400">
          {formatCents(goal.targetAmountCents - goal.currentAmountCents)} to go
        </p>
        <button
          onClick={onAddProgress}
          className="text-xs font-semibold text-purple-700 bg-purple-50 px-3 py-1.5 rounded-xl hover:bg-purple-100 transition-colors"
        >
          Add Progress
        </button>
      </div>
    </div>
  )
}

function AddGoalSheet({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [deadline, setDeadline] = useState('')
  const [emoji, setEmoji] = useState('🎯')
  const [saving, setSaving] = useState(false)

  const EMOJIS = ['🎯', '✈️', '💻', '🏠', '🚗', '👗', '📚', '🎵', '💍', '🌴']

  const handleSave = async () => {
    if (!name || !targetAmount) return
    setSaving(true)
    const targetAmountCents = Math.round(parseFloat(targetAmount) * 100)
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name, target_amount_cents: targetAmountCents,
        deadline: deadline || undefined, icon_emoji: emoji,
      }),
    })
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ['goals'] })
      onClose()
    }
    setSaving(false)
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-50 animate-fade-in" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up">
        <div className="bg-white rounded-t-3xl px-6 pt-4 pb-8 max-w-lg mx-auto">
          <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-semibold">New Goal</h2>
            <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-xs font-medium text-gray-500 mb-2">Icon</p>
              <div className="flex gap-2 flex-wrap">
                {EMOJIS.map((e) => (
                  <button
                    key={e} onClick={() => setEmoji(e)}
                    className={`text-2xl p-2 rounded-xl transition-all ${emoji === e ? 'bg-purple-100 ring-2 ring-purple-400' : 'bg-gray-50'}`}
                  >
                    {e}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Goal Name *</label>
              <input
                value={name} onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Southeast Asia Trip"
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Target Amount *</label>
              <input
                type="number" step="0.01" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="3000.00"
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Deadline (optional)</label>
              <input
                type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)}
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              />
            </div>

            <button
              onClick={handleSave} disabled={saving || !name || !targetAmount}
              className="w-full bg-purple-700 text-white font-semibold py-4 rounded-2xl hover:bg-purple-800 disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create Goal'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}

function AddProgressSheet({
  goalId, onClose, onSave
}: {
  goalId: string
  onClose: () => void
  onSave: (goalId: string, amountCents: number) => void
}) {
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!amount) return
    setSaving(true)
    const amountCents = Math.round(parseFloat(amount) * 100)
    await onSave(goalId, amountCents)
    setSaving(false)
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-50 animate-fade-in" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up">
        <div className="bg-white rounded-t-3xl px-6 pt-4 pb-8 max-w-lg mx-auto">
          <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-semibold">Add Progress</h2>
            <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Amount saved *</label>
              <input
                type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                placeholder="250.00" autoFocus
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-lg font-semibold focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Note (optional)</label>
              <input
                value={note} onChange={(e) => setNote(e.target.value)}
                placeholder="Skipped coffee this week!"
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              />
            </div>
            <button
              onClick={handleSave} disabled={saving || !amount}
              className="w-full bg-purple-700 text-white font-semibold py-4 rounded-2xl hover:bg-purple-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Add Progress 🚀'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
