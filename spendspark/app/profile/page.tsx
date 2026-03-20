'use client'

import { useSession, signOut } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import Link from 'next/link'
import Image from 'next/image'
import { Settings, Users } from 'lucide-react'

export default function ProfilePage() {
  const { data: session } = useSession()

  const { data: userStats } = useQuery({
    queryKey: ['user-stats'],
    queryFn: async () => {
      const res = await fetch('/api/users/me/stats')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const { data: badgesData } = useQuery({
    queryKey: ['badges'],
    queryFn: async () => {
      const res = await fetch('/api/badges')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const { data: streakData } = useQuery({
    queryKey: ['streak'],
    queryFn: async () => {
      const res = await fetch('/api/streak')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const badges = badgesData?.data ?? []
  const earnedBadges = badges.filter((b: { earned: boolean }) => b.earned)
  const stats = userStats?.data

  return (
    <AppLayout>
      <div className="px-4 pt-6 pb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Profile</h1>
          <div className="flex gap-2">
            <Link href="/friends" className="p-2 rounded-xl bg-white shadow-sm">
              <Users size={20} className="text-gray-500" />
            </Link>
            <Link href="/settings" className="p-2 rounded-xl bg-white shadow-sm">
              <Settings size={20} className="text-gray-500" />
            </Link>
          </div>
        </div>

        {/* User card */}
        <div className="bg-white rounded-2xl p-5 shadow-sm mb-4">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-purple-100 flex items-center justify-center overflow-hidden flex-shrink-0">
              {session?.user?.image ? (
                <Image
                  src={session.user.image}
                  alt="Avatar"
                  width={80}
                  height={80}
                  className="rounded-full"
                />
              ) : (
                <span className="text-3xl">
                  {session?.user?.name?.charAt(0) ?? '?'}
                </span>
              )}
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">{session?.user?.name ?? 'User'}</h2>
              <p className="text-sm text-gray-500">{session?.user?.email}</p>
              {streakData?.currentStreak > 0 && (
                <div className="flex items-center gap-1 mt-1.5">
                  <span className="text-orange-500 font-bold text-sm">🔥 {streakData.currentStreak}-day streak</span>
                </div>
              )}
            </div>
          </div>

          {/* Stats row */}
          {stats && (
            <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-gray-100">
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900">{stats.totalExpensesLogged}</p>
                <p className="text-xs text-gray-400">Expenses</p>
              </div>
              <div className="text-center border-x border-gray-100">
                <p className="text-xl font-bold text-gray-900">{stats.badgesEarned}</p>
                <p className="text-xs text-gray-400">Badges</p>
              </div>
              <div className="text-center">
                <p className="text-xl font-bold text-gray-900">{stats.longestStreakDays}d</p>
                <p className="text-xs text-gray-400">Best Streak</p>
              </div>
            </div>
          )}
        </div>

        {/* Badges */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-gray-700">
              Badges ({earnedBadges.length}/{badges.length})
            </h3>
          </div>
          <div className="grid grid-cols-4 gap-3">
            {badges.map((badge: { id: string; iconEmoji: string; name: string; earned: boolean; unlockCondition: string }) => (
              <div
                key={badge.id}
                className="flex flex-col items-center gap-1"
                title={badge.earned ? `Earned: ${badge.name}` : `Locked: ${badge.unlockCondition}`}
              >
                <div
                  className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl transition-all ${
                    badge.earned
                      ? 'bg-purple-50 shadow-sm'
                      : 'bg-gray-100 opacity-40 grayscale'
                  }`}
                >
                  {badge.iconEmoji}
                </div>
                <p className="text-[10px] text-gray-500 text-center leading-tight line-clamp-2">{badge.name}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Sign out */}
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="w-full py-3 text-red-500 font-medium text-sm border border-red-100 rounded-2xl hover:bg-red-50 transition-colors"
        >
          Sign Out
        </button>
      </div>
    </AppLayout>
  )
}
