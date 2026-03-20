import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { getCurrentMonthRange, getPeriodKey, daysUntil } from '@/lib/utils'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user || !user.nudgesEnabled) {
    return NextResponse.json({ data: [], total: 0 })
  }

  const periodKey = getPeriodKey()
  const { start, end } = getCurrentMonthRange()

  const [dismissals, expenses, categoryPrefs, subscriptions] = await Promise.all([
    prisma.nudgeDismissal.findMany({
      where: { userId: session.user.id, periodKey },
    }),
    prisma.expense.findMany({
      where: { userId: session.user.id, expenseDate: { gte: start, lte: end } },
    }),
    prisma.userCategoryPreference.findMany({ where: { userId: session.user.id } }),
    prisma.subscription.findMany({
      where: { userId: session.user.id, archivedAt: null },
    }),
  ])

  const dismissedTypes = new Set(dismissals.map((d) => d.nudgeType))

  const nudges: { id: string; message: string; triggerType: string; category?: string; createdAt: string }[] = []

  // Category budget nudges
  const categoryTotals = new Map<string, number>()
  for (const exp of expenses) {
    categoryTotals.set(exp.category, (categoryTotals.get(exp.category) ?? 0) + exp.amountCents)
  }

  for (const pref of categoryPrefs) {
    if (!pref.budgetCents) continue
    const total = categoryTotals.get(pref.category) ?? 0
    const pct = (total / pref.budgetCents) * 100

    if (pct >= 100 && !dismissedTypes.has(`category_budget_exceeded_${pref.category}`)) {
      nudges.push({
        id: `nudge_over_${pref.category}`,
        message: `You're over your ${pref.category.replace(/_/g, ' ')} budget for this month. No worries — new month incoming 💪`,
        triggerType: 'CATEGORY_OVER_100_PCT',
        category: pref.category,
        createdAt: new Date().toISOString(),
      })
    } else if (pct >= 80 && pct < 100 && !dismissedTypes.has(`category_budget_80pct_${pref.category}`)) {
      nudges.push({
        id: `nudge_80pct_${pref.category}`,
        message: `Almost at your ${pref.category.replace(/_/g, ' ')} limit! $${((pref.budgetCents - total) / 100).toFixed(2)} left for the rest of the month`,
        triggerType: 'CATEGORY_OVER_80_PCT',
        category: pref.category,
        createdAt: new Date().toISOString(),
      })
    }
  }

  // No logging in 3 days nudge
  if (!dismissedTypes.has('no_log_3_days') && user.lastLogDate) {
    const daysSinceLog = Math.floor((Date.now() - new Date(user.lastLogDate).getTime()) / (1000 * 60 * 60 * 24))
    if (daysSinceLog >= 3) {
      nudges.push({
        id: 'nudge_no_log',
        message: "Haven't seen you in a while! Log an expense to keep your streak alive 🔥",
        triggerType: 'NO_LOG_3_DAYS',
        createdAt: new Date().toISOString(),
      })
    }
  }

  // Subscription renewal in 3 days
  for (const sub of subscriptions) {
    const days = daysUntil(sub.nextRenewalDate)
    if (days >= 0 && days <= 3 && !dismissedTypes.has(`subscription_renewal_${sub.id}`)) {
      nudges.push({
        id: `nudge_renewal_${sub.id}`,
        message: `Heads up: ${sub.name} renews in ${days} day${days !== 1 ? 's' : ''} ($${(sub.amountCents / 100).toFixed(2)}) — still using it?`,
        triggerType: 'SUBSCRIPTION_RENEWAL_SOON',
        category: 'subscriptions',
        createdAt: new Date().toISOString(),
      })
    }
  }

  // Return max 2 nudges
  const topNudges = nudges.slice(0, 2)
  return NextResponse.json({ data: topNudges, total: topNudges.length })
}
