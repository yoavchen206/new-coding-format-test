import { prisma } from './prisma'

export async function evaluateBadges(
  userId: string,
  trigger: string,
  metadata?: Record<string, unknown>
): Promise<string[]> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      userBadges: true,
      expenses: true,
      subscriptions: { where: { archivedAt: null } },
      savingsGoals: true,
      friendshipsAsRequester: { where: { status: 'accepted' } },
      friendshipsAsAddressee: { where: { status: 'accepted' } },
    },
  })

  if (!user) return []

  const earnedBadgeIds = new Set(user.userBadges.map((b) => b.badgeId))
  const newBadges: string[] = []

  async function awardBadge(badgeId: string) {
    if (earnedBadgeIds.has(badgeId)) return
    await prisma.userBadge.create({
      data: { userId, badgeId, notificationShown: false },
    })
    await prisma.user.update({
      where: { id: userId },
      data: { totalBadgesEarned: { increment: 1 } },
    })
    earnedBadgeIds.add(badgeId)
    newBadges.push(badgeId)
  }

  // First expense
  if (trigger === 'expense_created') {
    if (user.expenses.length === 1) {
      await awardBadge('first-log')
    }

    // Streak badges
    const streak = user.currentStreakDays
    if (streak >= 3) await awardBadge('three-day-streak')
    if (streak >= 7) await awardBadge('week-warrior')
    if (streak >= 14) await awardBadge('two-week-grind')
    if (streak >= 30) await awardBadge('month-master')

    // Traveler badge
    if (metadata?.category === 'travel_and_experiences') {
      await awardBadge('traveler')
    }
  }

  if (trigger === 'onboarding_complete') {
    await awardBadge('welcome-spark')
  }

  if (trigger === 'subscription_added') {
    const subCount = user.subscriptions.length
    if (subCount >= 1) await awardBadge('sub-spotter')
  }

  if (trigger === 'subscription_cancelled') {
    await awardBadge('sub-slayer')
  }

  if (trigger === 'goal_created') {
    const goalCount = user.savingsGoals.filter((g) => !g.deletedAt).length
    if (goalCount >= 1) await awardBadge('goal-setter')
  }

  if (trigger === 'goal_milestone') {
    const milestone = metadata?.milestone as number
    if (milestone >= 50) await awardBadge('halfway-there')
    if (milestone >= 100) await awardBadge('goal-crusher')
  }

  if (trigger === 'friend_added') {
    const friendCount =
      user.friendshipsAsRequester.length + user.friendshipsAsAddressee.length
    if (friendCount >= 1) await awardBadge('social-spark')
  }

  if (trigger === 'challenge_accepted') {
    await awardBadge('challenge-accepted')
  }

  if (trigger === 'challenge_won') {
    await awardBadge('challenge-winner')
  }

  return newBadges
}
