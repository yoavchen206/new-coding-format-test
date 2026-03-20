import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const userId = session.user.id

  // Get friends
  const friendships = await prisma.friendship.findMany({
    where: {
      status: 'accepted',
      OR: [{ requesterId: userId }, { addresseeId: userId }],
    },
  })

  const friendIds = friendships.map((f) =>
    f.requesterId === userId ? f.addresseeId : f.requesterId
  )

  const participantIds = [userId, ...friendIds]

  // Get all participants with their data
  const users = await prisma.user.findMany({
    where: { id: { in: participantIds } },
    include: {
      savingsGoals: { where: { deletedAt: null, completedAt: null } },
      userBadges: true,
    },
  })

  // Compute scores
  const scored = users
    .filter((u) => u.id === userId || u.leaderboardVisible)
    .map((u) => {
      const streakComponent = u.currentStreakDays * 3
      const avgGoalProgress =
        u.savingsGoals.length > 0
          ? u.savingsGoals.reduce((sum, g) => {
              return sum + Math.min(100, (g.currentAmountCents / g.targetAmountCents) * 100)
            }, 0) / u.savingsGoals.length
          : 0
      const goalComponent = Math.round(avgGoalProgress * 2)
      const badgeComponent = u.totalBadgesEarned * 5
      const score = streakComponent + goalComponent + badgeComponent

      return {
        user: {
          id: u.id,
          displayName: u.displayName,
          username: u.username,
          avatarUrl: u.avatarUrl,
          currentStreakDays: u.currentStreakDays,
          totalBadgesEarned: u.totalBadgesEarned,
          leaderboardVisible: u.leaderboardVisible,
          profilePublic: u.profilePublic,
        },
        score,
        streakPoints: streakComponent,
        goalPoints: goalComponent,
        badgePoints: badgeComponent,
      }
    })
    .sort((a, b) => b.score - a.score)

  let rank = 1
  const entries = scored.map((s, i) => ({
    rank: i + 1,
    user: s.user,
    score: s.score,
    streakDays: s.user.currentStreakDays,
    streakPoints: s.streakPoints,
    goalPoints: s.goalPoints,
    badgePoints: s.badgePoints,
    trend: 'same' as 'up' | 'down' | 'same',
    isCurrentUser: s.user.id === userId,
  }))

  const currentUserRank = entries.find((e) => e.isCurrentUser)?.rank ?? 0

  return NextResponse.json({
    updatedAt: new Date().toISOString(),
    entries,
    currentUserRank,
    totalFriends: friendIds.length,
  })
}
