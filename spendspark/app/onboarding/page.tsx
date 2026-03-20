'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { EXPENSE_CATEGORIES, CATEGORY_LABELS, CATEGORY_EMOJIS, ExpenseCategory } from '@/types'

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [displayName, setDisplayName] = useState('')
  const [monthlyBudget, setMonthlyBudget] = useState('')
  const [selectedCategories, setSelectedCategories] = useState<string[]>([
    'food_and_drink', 'fashion', 'entertainment', 'transport'
  ])
  const [loading, setLoading] = useState(false)

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    )
  }

  const handleComplete = async () => {
    setLoading(true)
    const res = await fetch('/api/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        display_name: displayName || undefined,
        monthly_budget_cents: monthlyBudget ? Math.round(parseFloat(monthlyBudget) * 100) : undefined,
        categories: selectedCategories,
      }),
    })
    if (res.ok) {
      router.push('/dashboard')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-white flex flex-col px-6 py-8 max-w-md mx-auto">
      {/* Progress indicator */}
      <div className="flex gap-2 mb-8">
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full transition-all ${
              s <= step ? 'bg-purple-600' : 'bg-gray-200'
            }`}
          />
        ))}
      </div>

      {step === 1 && (
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome to SpendSpark! 🎉</h1>
          <p className="text-gray-500 mb-6">Let&apos;s set up your profile</p>

          <div className="space-y-4 mb-8">
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">Your Name</label>
              <input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Maya"
                className="w-full border border-gray-200 rounded-2xl px-4 py-3 text-sm focus:border-purple-600 outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 block mb-1">
                Monthly Budget <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                <input
                  type="number"
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(e.target.value)}
                  placeholder="2000.00"
                  className="w-full border border-gray-200 rounded-2xl pl-8 pr-4 py-3 text-sm focus:border-purple-600 outline-none"
                />
              </div>
            </div>
          </div>

          <button
            onClick={() => setStep(2)}
            className="w-full bg-purple-700 text-white font-semibold py-4 rounded-2xl"
          >
            Continue →
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="flex-1">
          <button onClick={() => setStep(1)} className="text-sm text-gray-400 mb-4">← Back</button>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">What do you spend on? 🛍️</h1>
          <p className="text-gray-500 mb-6">Pick what fits your life (select at least 2)</p>

          <div className="grid grid-cols-2 gap-3 mb-8">
            {EXPENSE_CATEGORIES.map((cat) => {
              const selected = selectedCategories.includes(cat)
              return (
                <button
                  key={cat}
                  onClick={() => toggleCategory(cat)}
                  className={`flex items-center gap-3 p-4 rounded-2xl border-2 text-left transition-all ${
                    selected
                      ? 'bg-purple-50 border-purple-400 text-purple-700'
                      : 'bg-white border-gray-200 text-gray-600'
                  }`}
                >
                  <span className="text-2xl">{CATEGORY_EMOJIS[cat as ExpenseCategory]}</span>
                  <div>
                    <p className="text-xs font-medium">{CATEGORY_LABELS[cat as ExpenseCategory]}</p>
                    {selected && <p className="text-xs text-purple-500">✓ Selected</p>}
                  </div>
                </button>
              )
            })}
          </div>

          <button
            onClick={() => setStep(3)}
            disabled={selectedCategories.length < 2}
            className="w-full bg-purple-700 text-white font-semibold py-4 rounded-2xl disabled:opacity-60"
          >
            Continue →
          </button>
          <button onClick={() => setStep(3)} className="w-full text-gray-400 py-2 text-sm mt-2">
            Skip for now
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="flex-1">
          <button onClick={() => setStep(2)} className="text-sm text-gray-400 mb-4">← Back</button>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Almost there! 🚀</h1>
          <p className="text-gray-500 mb-8">Your account is ready to go. Start tracking your spending and earn your first badge!</p>

          <div className="bg-purple-50 rounded-2xl p-5 mb-8">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-3xl">📝</span>
              <div>
                <p className="font-semibold text-gray-900">First Log Badge</p>
                <p className="text-xs text-gray-500">Log your first expense to earn it!</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-3xl">🎉</span>
              <div>
                <p className="font-semibold text-gray-900">Welcome Spark Badge</p>
                <p className="text-xs text-gray-500">Complete onboarding to earn it!</p>
              </div>
            </div>
          </div>

          <button
            onClick={handleComplete}
            disabled={loading}
            className="w-full bg-purple-700 text-white font-semibold py-4 rounded-2xl disabled:opacity-60"
          >
            {loading ? 'Setting up...' : "Let's Go! 🎉"}
          </button>
        </div>
      )}
    </div>
  )
}
