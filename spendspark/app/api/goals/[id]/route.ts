import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { UpdateGoalSchema } from '@/lib/validation'
import { NextResponse } from 'next/server'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const goal = await prisma.savingsGoal.findUnique({
    where: { id },
    include: { contributions: { orderBy: { contributionDate: 'desc' } } },
  })
  if (!goal) return errors.notFound('Goal')
  if (goal.userId !== session.user.id) return errors.forbidden()

  const progressPct = goal.targetAmountCents > 0
    ? Math.min(100, Math.round((goal.currentAmountCents / goal.targetAmountCents) * 100 * 10) / 10)
    : 0

  return NextResponse.json({
    goal: { ...goal, progressPct },
    contributions: goal.contributions,
  })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const goal = await prisma.savingsGoal.findUnique({ where: { id } })
  if (!goal) return errors.notFound('Goal')
  if (goal.userId !== session.user.id) return errors.forbidden()

  const body = await request.json().catch(() => null)
  if (!body) return errors.badRequest('Invalid JSON')

  const parsed = UpdateGoalSchema.safeParse(body)
  if (!parsed.success) {
    return errors.validation(parsed.error.errors[0].message, parsed.error.errors[0].path[0] as string)
  }

  const updated = await prisma.savingsGoal.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined && { name: parsed.data.name }),
      ...(parsed.data.target_amount_cents !== undefined && { targetAmountCents: parsed.data.target_amount_cents }),
      ...(parsed.data.deadline !== undefined && { deadline: parsed.data.deadline }),
      ...(parsed.data.icon_emoji !== undefined && { iconEmoji: parsed.data.icon_emoji }),
    },
  })

  return NextResponse.json({ data: updated })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const goal = await prisma.savingsGoal.findUnique({ where: { id } })
  if (!goal) return errors.notFound('Goal')
  if (goal.userId !== session.user.id) return errors.forbidden()

  await prisma.savingsGoal.update({
    where: { id },
    data: { deletedAt: new Date() },
  })

  return NextResponse.json({ message: 'Goal deleted. Any badges earned for this goal have been retained.' })
}
