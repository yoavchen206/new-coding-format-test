'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { formatCents } from '@/lib/utils'
import { Plus, X, AlertCircle } from 'lucide-react'
import { EXPENSE_CATEGORIES, CATEGORY_LABELS, ExpenseCategory } from '@/types'

interface Subscription {
  id: string
  name: string
  amountCents: number
  frequency: string
  nextRenewalDate: string
  category: string
  monthlyEquivalentCents: number
  daysUntilRenewal: number
  isRenewingSoon: boolean
  isCancelled: boolean
  cancelledAt: string | null
}

export default function SubscriptionsPage() {
  const [showAdd, setShowAdd] = useState(false)
  const queryClient = useQueryClient()

  const { data: subsData, isLoading } = useQuery({
    queryKey: ['subscriptions'],
    queryFn: async () => {
      const res = await fetch('/api/subscriptions')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const { data: summaryData } = useQuery({
    queryKey: ['subscriptions-summary'],
    queryFn: async () => {
      const res = await fetch('/api/subscriptions/summary')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const subscriptions: Subscription[] = subsData?.data ?? []
  const renewingSoon = subscriptions.filter((s) => s.isRenewingSoon)

  const handleCancel = async (id: string) => {
    if (!confirm('Cancel this subscription?')) return
    await fetch(`/api/subscriptions/${id}/cancel`, { method: 'PATCH' })
    queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
    queryClient.invalidateQueries({ queryKey: ['subscriptions-summary'] })
  }

  return (
    <AppLayout>
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900">Subscriptions</h1>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 bg-purple-700 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-purple-800 transition-colors"
          >
            <Plus size={16} />
            Add
          </button>
        </div>

        {/* Hero summary card */}
        {summaryData && (
          <div className="bg-gradient-to-br from-purple-600 to-purple-800 rounded-2xl p-5 mb-4 text-white">
            <p className="text-3xl font-bold">${summaryData.monthlyTotal?.toFixed(2) ?? '0.00'}<span className="text-lg font-normal opacity-80">/month</span></p>
            <p className="text-purple-200 text-sm mt-0.5">
              ${summaryData.annualTotal?.toFixed(2) ?? '0.00'}/year across {summaryData.activeCount ?? 0} subscriptions
            </p>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-4 animate-pulse">
                <div className="h-4 bg-gray-100 rounded w-1/2 mb-2" />
                <div className="h-3 bg-gray-100 rounded w-1/3" />
              </div>
            ))}
          </div>
        ) : subscriptions.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">👀</div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No subscriptions tracked</h3>
            <p className="text-gray-500 mb-4">Most people have 6+ — let&apos;s find yours</p>
            <button
              onClick={() => setShowAdd(true)}
              className="bg-purple-700 text-white font-semibold px-6 py-3 rounded-2xl"
            >
              + Add Subscription
            </button>
          </div>
        ) : (
          <>
            {renewingSoon.length > 0 && (
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <AlertCircle size={14} className="text-amber-500" />
                  <p className="text-xs font-semibold text-amber-600 uppercase tracking-wider">Renewing Soon</p>
                </div>
                {renewingSoon.map((sub) => (
                  <SubscriptionCard key={sub.id} sub={sub} onCancel={handleCancel} highlight />
                ))}
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Active</p>
              <div className="space-y-2">
                {subscriptions.filter((s) => !s.isRenewingSoon).map((sub) => (
                  <SubscriptionCard key={sub.id} sub={sub} onCancel={handleCancel} />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {showAdd && <AddSubscriptionSheet onClose={() => setShowAdd(false)} />}
    </AppLayout>
  )
}

function SubscriptionCard({
  sub, onCancel, highlight = false
}: {
  sub: Subscription
  onCancel: (id: string) => void
  highlight?: boolean
}) {
  return (
    <div className={`bg-white rounded-2xl px-4 py-3 shadow-sm mb-2 ${highlight ? 'border border-amber-200' : ''}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-gray-900">{sub.name}</p>
          <p className="text-xs text-gray-400 mt-0.5">
            {formatCents(sub.amountCents)}/{sub.frequency === 'annual' ? 'yr' : sub.frequency === 'weekly' ? 'wk' : 'mo'}
            {sub.frequency !== 'monthly' && (
              <span className="ml-1 text-gray-300">({formatCents(sub.monthlyEquivalentCents)}/mo)</span>
            )}
          </p>
        </div>
        <div className="text-right">
          {highlight ? (
            <span className="text-xs font-semibold bg-amber-100 text-amber-700 px-2 py-0.5 rounded-full">
              In {sub.daysUntilRenewal}d
            </span>
          ) : (
            <p className="text-xs text-gray-400">Next: {sub.nextRenewalDate}</p>
          )}
          <button
            onClick={() => onCancel(sub.id)}
            className="text-xs text-red-400 hover:text-red-600 mt-1 block"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}

function AddSubscriptionSheet({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [frequency, setFrequency] = useState('monthly')
  const [renewalDate, setRenewalDate] = useState(new Date().toISOString().split('T')[0])
  const [category, setCategory] = useState('subscriptions')
  const [saving, setSaving] = useState(false)

  const { data: catalog } = useQuery({
    queryKey: ['subs-catalog'],
    queryFn: async () => {
      const res = await fetch('/api/subscriptions/catalog')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const handleSave = async () => {
    if (!name || !amount) return
    setSaving(true)
    const amountCents = Math.round(parseFloat(amount) * 100)
    const res = await fetch('/api/subscriptions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name, amount_cents: amountCents, frequency,
        next_renewal_date: renewalDate, category,
      }),
    })
    if (res.ok) {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
      queryClient.invalidateQueries({ queryKey: ['subscriptions-summary'] })
      onClose()
    }
    setSaving(false)
  }

  const handleCatalogSelect = (item: { name: string; defaultAmount: number; defaultFrequency: string; category: string }) => {
    setName(item.name)
    setAmount(String(item.defaultAmount))
    setFrequency(item.defaultFrequency.toLowerCase())
    setCategory(item.category.toLowerCase())
  }

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-50 animate-fade-in" onClick={onClose} />
      <div className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up">
        <div className="bg-white rounded-t-3xl px-6 pt-4 pb-8 max-w-lg mx-auto max-h-[85vh] overflow-y-auto">
          <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-semibold">Add Subscription</h2>
            <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
          </div>

          {/* Quick catalog */}
          {catalog?.data && (
            <div className="mb-4">
              <p className="text-xs font-medium text-gray-500 mb-2">Quick Add</p>
              <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
                {catalog.data.map((item: { name: string; defaultAmount: number; defaultFrequency: string; category: string }) => (
                  <button
                    key={item.name}
                    onClick={() => handleCatalogSelect(item)}
                    className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      name === item.name ? 'bg-purple-100 text-purple-700 border-purple-300' : 'bg-white text-gray-600 border-gray-200'
                    }`}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Service Name *</label>
              <input
                value={name} onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Spotify"
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Amount *</label>
              <input
                type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                placeholder="9.99"
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-2">Billing Frequency</label>
              <div className="flex gap-2">
                {['weekly', 'monthly', 'annual'].map((f) => (
                  <button
                    key={f} onClick={() => setFrequency(f)}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium transition-all ${
                      frequency === f ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Next Renewal Date</label>
              <input
                type="date" value={renewalDate} onChange={(e) => setRenewalDate(e.target.value)}
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-2">Category</label>
              <select
                value={category} onChange={(e) => setCategory(e.target.value)}
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{CATEGORY_LABELS[cat as ExpenseCategory]}</option>
                ))}
              </select>
            </div>

            <button
              onClick={handleSave} disabled={saving || !name || !amount}
              className="w-full bg-purple-700 text-white font-semibold py-4 rounded-2xl hover:bg-purple-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Add Subscription'}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
