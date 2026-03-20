'use client'

import { useSession } from 'next-auth/react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'

export default function SettingsPage() {
  const { data: session } = useSession()
  const queryClient = useQueryClient()
  const [deleteConfirm, setDeleteConfirm] = useState('')
  const [saving, setSaving] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  const { data: userData } = useQuery({
    queryKey: ['user-me'],
    queryFn: async () => {
      const res = await fetch('/api/users/me')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const user = userData?.data

  const handleSettingToggle = async (field: string, value: boolean) => {
    setSaving(field)
    await fetch('/api/users/me/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: value }),
    })
    queryClient.invalidateQueries({ queryKey: ['user-me'] })
    setSaving(null)
    setMessage('Saved ✓')
    setTimeout(() => setMessage(''), 2000)
  }

  const handleUpdateBudget = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const budget = formData.get('budget') as string
    setSaving('budget')
    await fetch('/api/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ monthly_budget_cents: budget ? Math.round(parseFloat(budget) * 100) : null }),
    })
    queryClient.invalidateQueries({ queryKey: ['user-me'] })
    setSaving(null)
    setMessage('Budget updated ✓')
    setTimeout(() => setMessage(''), 2000)
  }

  return (
    <AppLayout>
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/profile" className="p-2 rounded-xl bg-white shadow-sm">
            <ArrowLeft size={20} className="text-gray-600" />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        </div>

        {message && (
          <div className="bg-green-50 text-green-700 text-sm font-medium px-4 py-2 rounded-xl mb-4">
            {message}
          </div>
        )}

        {/* Budget */}
        <section className="bg-white rounded-2xl p-5 shadow-sm mb-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Monthly Budget</h3>
          <form onSubmit={handleUpdateBudget} className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">$</span>
              <input
                name="budget"
                type="number"
                step="0.01"
                defaultValue={user?.monthlyBudgetCents ? user.monthlyBudgetCents / 100 : ''}
                placeholder="2000.00"
                className="w-full border border-gray-200 rounded-xl pl-7 pr-4 py-2.5 text-sm focus:border-purple-600 outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={saving === 'budget'}
              className="bg-purple-700 text-white text-sm font-medium px-4 py-2.5 rounded-xl disabled:opacity-60"
            >
              Save
            </button>
          </form>
        </section>

        {/* Privacy */}
        <section className="bg-white rounded-2xl p-5 shadow-sm mb-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Privacy</h3>
          <div className="space-y-4">
            <ToggleSetting
              label="Leaderboard Visibility"
              description="Show on friends leaderboard"
              value={user?.leaderboardVisible ?? true}
              onChange={(v) => handleSettingToggle('leaderboard_visible', v)}
              saving={saving === 'leaderboard_visible'}
            />
            <ToggleSetting
              label="Public Profile"
              description="Allow friend searches to find you"
              value={user?.profilePublic ?? true}
              onChange={(v) => handleSettingToggle('profile_public', v)}
              saving={saving === 'profile_public'}
            />
          </div>
        </section>

        {/* Notifications */}
        <section className="bg-white rounded-2xl p-5 shadow-sm mb-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Notifications</h3>
          <div className="space-y-4">
            <ToggleSetting
              label="Weekly Recap"
              description="Get your weekly spending summary"
              value={user?.weeklyRecapEnabled ?? true}
              onChange={(v) => handleSettingToggle('weekly_recap_enabled', v)}
              saving={saving === 'weekly_recap_enabled'}
            />
            <ToggleSetting
              label="Spending Nudges"
              description="Budget warnings and insights"
              value={user?.nudgesEnabled ?? true}
              onChange={(v) => handleSettingToggle('nudges_enabled', v)}
              saving={saving === 'nudges_enabled'}
            />
          </div>
        </section>

        {/* About */}
        <section className="bg-white rounded-2xl p-5 shadow-sm mb-4">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">About</h3>
          <div className="space-y-2 text-sm text-gray-500">
            <div className="flex justify-between">
              <span>Version</span>
              <span>1.0.0</span>
            </div>
            <a href="#" className="block text-purple-600">Privacy Policy</a>
            <a href="#" className="block text-purple-600">Terms of Service</a>
          </div>
        </section>

        {/* Danger zone */}
        <section className="bg-white rounded-2xl p-5 shadow-sm border border-red-100">
          <h3 className="text-sm font-semibold text-red-600 mb-3">Danger Zone</h3>
          <p className="text-xs text-gray-500 mb-3">
            Permanently delete your account and all data. This cannot be undone.
          </p>
          <input
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder='Type "DELETE" to confirm'
            className="w-full border border-red-200 rounded-xl px-4 py-2.5 text-sm focus:border-red-400 outline-none mb-3"
          />
          <button
            disabled={deleteConfirm !== 'DELETE'}
            onClick={async () => {
              await fetch('/api/users/me', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ confirmationText: 'DELETE' }),
              })
            }}
            className="w-full bg-red-500 text-white text-sm font-semibold py-2.5 rounded-xl disabled:opacity-40 hover:bg-red-600 transition-colors"
          >
            Delete Account
          </button>
        </section>
      </div>
    </AppLayout>
  )
}

function ToggleSetting({
  label, description, value, onChange, saving
}: {
  label: string
  description: string
  value: boolean
  onChange: (v: boolean) => void
  saving: boolean
}) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <p className="text-sm font-medium text-gray-900">{label}</p>
        <p className="text-xs text-gray-400">{description}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        disabled={saving}
        className={`relative w-11 h-6 rounded-full transition-colors duration-200 disabled:opacity-60 ${
          value ? 'bg-purple-600' : 'bg-gray-200'
        }`}
      >
        <div
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ${
            value ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  )
}
