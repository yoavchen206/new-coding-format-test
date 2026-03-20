import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const userId = session.user.id

  const [user, expenseStats, goalStats] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId } }),
    prisma.expense.aggregate({
      where: { userId },
      _count: { id: true },
      _sum: { amountCents: true },
    }),
    prisma.savingsGoal.aggregate({
      where: { userId, deletedAt: null },
      _sum: { currentAmountCents: true },
    }),
  ])

  if (!user) return errors.notFound('User')

  return NextResponse.json({
    data: {
      totalExpensesLogged: expenseStats._count.id,
      totalAmountTrackedCents: expenseStats._sum.amountCents ?? 0,
      totalSavedTowardGoalsCents: goalStats._sum.currentAmountCents ?? 0,
      badgesEarned: user.totalBadgesEarned,
      currentStreakDays: user.currentStreakDays,
      longestStreakDays: user.longestStreakDays,
    },
  })
}
