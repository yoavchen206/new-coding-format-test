import { prisma } from './prisma'

export async function updateStreak(userId: string): Promise<{ streakDays: number; updated: boolean }> {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) return { streakDays: 0, updated: false }

  const today = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]

  if (user.lastLogDate === today) {
    return { streakDays: user.currentStreakDays, updated: false }
  }

  let newStreak: number
  if (user.lastLogDate === yesterday) {
    newStreak = user.currentStreakDays + 1
  } else {
    newStreak = 1
  }

  const longestStreak = Math.max(newStreak, user.longestStreakDays)

  await prisma.user.update({
    where: { id: userId },
    data: {
      currentStreakDays: newStreak,
      longestStreakDays: longestStreak,
      lastLogDate: today,
    },
  })

  return { streakDays: newStreak, updated: true }
}

export async function checkStreakReset(userId: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user || !user.lastLogDate) return

  const today = new Date().toISOString().split('T')[0]
  const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]

  if (user.lastLogDate !== today && user.lastLogDate !== yesterday) {
    await prisma.user.update({
      where: { id: userId },
      data: { currentStreakDays: 0 },
    })
  }
}
