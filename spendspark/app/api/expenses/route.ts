import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { CreateExpenseSchema } from '@/lib/validation'
import { updateStreak } from '@/lib/streak'
import { evaluateBadges } from '@/lib/badges'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const { searchParams } = new URL(request.url)
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1'))
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') ?? '20')))
  const categories = searchParams.get('category')?.split(',').filter(Boolean)
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  const minAmount = searchParams.get('minAmount') ? parseInt(searchParams.get('minAmount')!) : undefined
  const maxAmount = searchParams.get('maxAmount') ? parseInt(searchParams.get('maxAmount')!) : undefined
  const sortBy = searchParams.get('sortBy') ?? 'expense_date'
  const sortOrder = (searchParams.get('sortOrder') ?? 'desc') as 'asc' | 'desc'

  const where = {
    userId: session.user.id,
    ...(categories?.length ? { category: { in: categories } } : {}),
    ...(from || to ? {
      expenseDate: {
        ...(from ? { gte: from } : {}),
        ...(to ? { lte: to } : {}),
      },
    } : {}),
    ...(minAmount !== undefined || maxAmount !== undefined ? {
      amountCents: {
        ...(minAmount !== undefined ? { gte: minAmount } : {}),
        ...(maxAmount !== undefined ? { lte: maxAmount } : {}),
      },
    } : {}),
  }

  const orderByField = sortBy === 'amount' ? 'amountCents' :
                       sortBy === 'created_at' ? 'createdAt' : 'expenseDate'

  const [expenses, total] = await Promise.all([
    prisma.expense.findMany({
      where,
      orderBy: { [orderByField]: sortOrder },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.expense.count({ where }),
  ])

  return NextResponse.json({
    data: expenses,
    meta: {
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
        hasNextPage: page * pageSize < total,
      },
    },
  })
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const body = await request.json().catch(() => null)
  if (!body) return errors.badRequest('Invalid JSON')

  const parsed = CreateExpenseSchema.safeParse(body)
  if (!parsed.success) {
    const err = parsed.error.errors[0]
    return errors.validation(err.message, err.path[0] as string)
  }

  const { amount_cents, category, description, expense_date, auto_category_suggested, category_was_overridden } = parsed.data

  const today = new Date().toISOString().split('T')[0]
  const expenseDate = expense_date ?? today
  const isFuture = expenseDate > today

  const expense = await prisma.expense.create({
    data: {
      userId: session.user.id,
      amountCents: amount_cents,
      category,
      description: description ?? null,
      expenseDate,
      isFuture,
      autoCategorySuggested: auto_category_suggested ?? null,
      categoryWasOverridden: category_was_overridden ?? false,
    },
  })

  // Update streak
  const { streakDays } = await updateStreak(session.user.id)

  // Evaluate badges
  const newBadges = await evaluateBadges(session.user.id, 'expense_created', { category })

  // Get badge details
  const badgeDetails = newBadges.length > 0
    ? await prisma.badgeDefinition.findMany({ where: { id: { in: newBadges } } })
    : []

  return NextResponse.json(
    {
      expense,
      badgesAwarded: badgeDetails.map((b) => ({
        id: b.id,
        slug: b.id,
        name: b.name,
        description: b.description,
        iconEmoji: b.iconEmoji,
        category: b.category,
        earnedAt: new Date().toISOString(),
      })),
      streakUpdated: true,
      newStreakCount: streakDays,
    },
    { status: 201 }
  )
}
