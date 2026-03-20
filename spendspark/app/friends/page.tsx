'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import Image from 'next/image'
import { useState } from 'react'
import { UserPlus, X, Copy, Check } from 'lucide-react'

export default function FriendsPage() {
  const [showInvite, setShowInvite] = useState(false)
  const [inviteLink, setInviteLink] = useState('')
  const [copied, setCopied] = useState(false)
  const queryClient = useQueryClient()

  const { data: friendsData, isLoading } = useQuery({
    queryKey: ['friends'],
    queryFn: async () => {
      const res = await fetch('/api/friends')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const { data: leaderboardData } = useQuery({
    queryKey: ['leaderboard'],
    queryFn: async () => {
      const res = await fetch('/api/leaderboard')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const friends = friendsData?.data ?? []
  const pendingRequests = friendsData?.pendingRequests ?? []
  const leaderboard = leaderboardData?.entries ?? []

  const handleGenerateInvite = async () => {
    const res = await fetch('/api/invite', { method: 'POST' })
    if (res.ok) {
      const data = await res.json()
      setInviteLink(data.inviteLink)
      setShowInvite(true)
    }
  }

  const handleCopy = async () => {
    await navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleAcceptRequest = async (id: string) => {
    await fetch(`/api/friends/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'accept' }),
    })
    queryClient.invalidateQueries({ queryKey: ['friends'] })
    queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
  }

  const handleDeclineRequest = async (id: string) => {
    await fetch(`/api/friends/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'decline' }),
    })
    queryClient.invalidateQueries({ queryKey: ['friends'] })
  }

  return (
    <AppLayout>
      <div className="px-4 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-bold text-gray-900">Friends</h1>
          <button
            onClick={handleGenerateInvite}
            className="flex items-center gap-1.5 bg-purple-700 text-white text-sm font-semibold px-4 py-2 rounded-xl"
          >
            <UserPlus size={16} />
            Invite +
          </button>
        </div>

        {/* Pending requests */}
        {pendingRequests.length > 0 && (
          <div className="mb-4">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Friend Requests ({pendingRequests.length})
            </p>
            {pendingRequests.map((req: { id: string; from: { displayName: string; username: string | null; avatarUrl: string | null } }) => (
              <div key={req.id} className="bg-white rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3 mb-2">
                <UserAvatar user={req.from} size={40} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{req.from.displayName}</p>
                  {req.from.username && <p className="text-xs text-gray-400">@{req.from.username}</p>}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleAcceptRequest(req.id)}
                    className="text-xs font-semibold bg-purple-700 text-white px-3 py-1.5 rounded-xl"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => handleDeclineRequest(req.id)}
                    className="text-xs font-semibold bg-gray-100 text-gray-600 px-3 py-1.5 rounded-xl"
                  >
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Leaderboard */}
        <div className="mb-4">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            This Week&apos;s Rankings
          </p>

          {leaderboard.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
              <div className="text-4xl mb-3">🎉</div>
              <p className="font-semibold text-gray-900 mb-1">The leaderboard gets fun with friends!</p>
              <p className="text-sm text-gray-500 mb-4">Invite yours to start competing</p>
              <button
                onClick={handleGenerateInvite}
                className="bg-purple-700 text-white font-semibold px-5 py-2.5 rounded-xl text-sm"
              >
                Invite Friends
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {leaderboard.map((entry: {
                rank: number
                user: { id: string; displayName: string; username: string | null; avatarUrl: string | null }
                score: number
                streakDays: number
                trend: string
                isCurrentUser: boolean
              }) => (
                <div
                  key={entry.user.id}
                  className={`bg-white rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3 ${
                    entry.isCurrentUser ? 'ring-2 ring-purple-300' : ''
                  }`}
                >
                  <span className="text-lg w-8 text-center">
                    {entry.rank === 1 ? '🥇' : entry.rank === 2 ? '🥈' : entry.rank === 3 ? '🥉' : `#${entry.rank}`}
                  </span>
                  <UserAvatar user={entry.user} size={36} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {entry.user.displayName}
                      {entry.isCurrentUser && <span className="text-purple-500 ml-1 text-xs">(you)</span>}
                    </p>
                    <p className="text-xs text-gray-400">🔥 {entry.streakDays}d streak</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">{entry.score}</p>
                    <p className="text-xs text-gray-400">pts</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Friends list */}
        {friends.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
              Friends ({friends.length})
            </p>
            <div className="space-y-2">
              {friends.map((f: { id: string; friend: { id: string; displayName: string; username: string | null; avatarUrl: string | null; currentStreakDays: number } }) => (
                <div key={f.id} className="bg-white rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3">
                  <UserAvatar user={f.friend} size={40} />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">{f.friend.displayName}</p>
                    {f.friend.username && <p className="text-xs text-gray-400">@{f.friend.username}</p>}
                  </div>
                  {f.friend.currentStreakDays > 0 && (
                    <span className="text-xs text-orange-500 font-semibold">🔥 {f.friend.currentStreakDays}d</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Invite modal */}
      {showInvite && (
        <>
          <div className="fixed inset-0 bg-black/40 z-50 animate-fade-in" onClick={() => setShowInvite(false)} />
          <div className="fixed bottom-0 left-0 right-0 z-50 animate-slide-up">
            <div className="bg-white rounded-t-3xl px-6 pt-4 pb-8 max-w-lg mx-auto">
              <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-xl font-semibold">Invite Friends</h2>
                <button onClick={() => setShowInvite(false)}><X size={20} className="text-gray-400" /></button>
              </div>

              <p className="text-sm text-gray-500 mb-4">Share this link to invite someone to SpendSpark:</p>

              <div className="flex gap-2 mb-4">
                <div className="flex-1 bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-600 truncate">
                  {inviteLink}
                </div>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-2 bg-purple-700 text-white px-4 py-3 rounded-xl font-medium text-sm"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>

              <p className="text-xs text-gray-400 text-center">Link expires in 7 days</p>
            </div>
          </div>
        </>
      )}
    </AppLayout>
  )
}

function UserAvatar({ user, size = 40 }: { user: { displayName: string; avatarUrl: string | null }; size?: number }) {
  if (user.avatarUrl) {
    return (
      <Image
        src={user.avatarUrl}
        alt={user.displayName}
        width={size}
        height={size}
        className="rounded-full flex-shrink-0"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <div
      className="rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0 text-purple-700 font-semibold"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {user.displayName.charAt(0).toUpperCase()}
    </div>
  )
}
