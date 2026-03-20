import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return errors.notFound('User')

  const today = new Date().toISOString().split('T')[0]
  const isStreakActiveToday = user.lastLogDate === today

  const milestones = [3, 7, 14, 30]
  const nextMilestone = milestones.find((m) => m > user.currentStreakDays) ?? null
  const daysToNextMilestone = nextMilestone ? nextMilestone - user.currentStreakDays : null

  return NextResponse.json({
    currentStreak: user.currentStreakDays,
    longestStreak: user.longestStreakDays,
    lastLoggedDate: user.lastLogDate,
    isStreakActiveToday,
    streakBroken: !isStreakActiveToday && user.currentStreakDays === 0 && !!user.lastLogDate,
    nextMilestone,
    daysToNextMilestone,
  })
}
