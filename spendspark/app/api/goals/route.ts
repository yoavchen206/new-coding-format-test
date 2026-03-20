import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { CreateGoalSchema } from '@/lib/validation'
import { evaluateBadges } from '@/lib/badges'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') ?? 'active'

  const where = {
    userId: session.user.id,
    ...(status === 'active' ? { completedAt: null, deletedAt: null } :
       status === 'completed' ? { completedAt: { not: null }, deletedAt: null } :
       status === 'archived' ? { deletedAt: { not: null } } : {}),
  }

  const goals = await prisma.savingsGoal.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })

  const today = new Date().toISOString().split('T')[0]

  const data = goals.map((g) => {
    const progressPct = g.targetAmountCents > 0
      ? Math.min(100, Math.round((g.currentAmountCents / g.targetAmountCents) * 100 * 10) / 10)
      : 0

    const daysRemaining = g.deadline ? Math.ceil((new Date(g.deadline).getTime() - new Date(today).getTime()) / (1000 * 60 * 60 * 24)) : null

    return {
      ...g,
      progressPct,
      daysRemaining,
      isCompleted: !!g.completedAt,
      isArchived: !!g.deletedAt,
    }
  })

  return NextResponse.json({
    data,
    meta: { total: data.length, page: 1, pageSize: 20, hasMore: false },
  })
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const body = await request.json().catch(() => null)
  if (!body) return errors.badRequest('Invalid JSON')

  const parsed = CreateGoalSchema.safeParse(body)
  if (!parsed.success) {
    const err = parsed.error.errors[0]
    return errors.validation(err.message, err.path[0] as string)
  }

  // Check 5 goal limit
  const activeCount = await prisma.savingsGoal.count({
    where: { userId: session.user.id, completedAt: null, deletedAt: null },
  })
  if (activeCount >= 5) {
    return NextResponse.json(
      { error: { code: 'GOAL_LIMIT_REACHED', message: 'Free tier allows up to 5 active goals. Archive a goal to create a new one.' } },
      { status: 422 }
    )
  }

  const goal = await prisma.savingsGoal.create({
    data: {
      userId: session.user.id,
      name: parsed.data.name,
      targetAmountCents: parsed.data.target_amount_cents,
      deadline: parsed.data.deadline ?? null,
      iconEmoji: parsed.data.icon_emoji ?? '🎯',
    },
  })

  const newBadges = await evaluateBadges(session.user.id, 'goal_created')
  const badgeDetails = newBadges.length > 0
    ? await prisma.badgeDefinition.findMany({ where: { id: { in: newBadges } } })
    : []

  return NextResponse.json(
    {
      goal: { ...goal, progressPct: 0, isCompleted: false, isArchived: false },
      badgesAwarded: badgeDetails.map((b) => ({ slug: b.id, name: b.name, iconEmoji: b.iconEmoji })),
    },
    { status: 201 }
  )
}
