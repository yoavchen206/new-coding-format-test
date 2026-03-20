import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { getCurrentMonthRange, getCurrentWeekRange } from '@/lib/utils'
import { NextResponse } from 'next/server'
import { EXPENSE_CATEGORIES, ExpenseCategory } from '@/types'

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const { searchParams } = new URL(request.url)
  const period = searchParams.get('period') ?? 'monthly'

  let startDate: string, endDate: string
  if (period === 'monthly') {
    const range = getCurrentMonthRange()
    startDate = range.start
    endDate = range.end
  } else if (period === 'weekly') {
    const range = getCurrentWeekRange()
    startDate = range.start
    endDate = range.end
  } else {
    startDate = searchParams.get('startDate') ?? getCurrentMonthRange().start
    endDate = searchParams.get('endDate') ?? getCurrentMonthRange().end
  }

  const [expenses, user, categoryPrefs] = await Promise.all([
    prisma.expense.findMany({
      where: {
        userId: session.user.id,
        expenseDate: { gte: startDate, lte: endDate },
      },
    }),
    prisma.user.findUnique({ where: { id: session.user.id } }),
    prisma.userCategoryPreference.findMany({
      where: { userId: session.user.id },
    }),
  ])

  const totalSpendCents = expenses.reduce((sum, e) => sum + e.amountCents, 0)

  const categoryMap = new Map<string, { total: number; count: number }>()
  for (const exp of expenses) {
    const existing = categoryMap.get(exp.category) ?? { total: 0, count: 0 }
    categoryMap.set(exp.category, {
      total: existing.total + exp.amountCents,
      count: existing.count + 1,
    })
  }

  const budgetMap = new Map(categoryPrefs.map((p) => [p.category, p.budgetCents]))

  const byCategory = EXPENSE_CATEGORIES
    .filter((cat) => categoryMap.has(cat))
    .map((cat) => {
      const data = categoryMap.get(cat)!
      const budgetCents = budgetMap.get(cat) ?? null
      return {
        category: cat as ExpenseCategory,
        totalCents: data.total,
        pctOfTotal: totalSpendCents > 0 ? Math.round((data.total / totalSpendCents) * 100 * 10) / 10 : 0,
        pctOfBudget: budgetCents ? Math.round((data.total / budgetCents) * 100 * 10) / 10 : null,
        budgetCents,
        transactionCount: data.count,
      }
    })
    .sort((a, b) => b.totalCents - a.totalCents)

  // Build daily trend
  const dateSet = new Map<string, number>()
  for (const exp of expenses) {
    dateSet.set(exp.expenseDate, (dateSet.get(exp.expenseDate) ?? 0) + exp.amountCents)
  }

  const dailyTrend: { date: string; totalCents: number }[] = []
  const start = new Date(startDate)
  const end = new Date(endDate)
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0]
    dailyTrend.push({ date: dateStr, totalCents: dateSet.get(dateStr) ?? 0 })
  }

  const monthlyBudgetCents = user?.monthlyBudgetCents ?? null

  return NextResponse.json({
    data: {
      period,
      startDate,
      endDate,
      totalSpendCents,
      monthlyBudgetCents,
      budgetUtilizationPct: monthlyBudgetCents
        ? Math.round((totalSpendCents / monthlyBudgetCents) * 100 * 10) / 10
        : null,
      byCategory,
      dailyTrend,
    },
  })
}
