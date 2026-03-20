import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { AddContributionSchema } from '@/lib/validation'
import { evaluateBadges } from '@/lib/badges'
import { NextResponse } from 'next/server'

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const goal = await prisma.savingsGoal.findUnique({ where: { id } })
  if (!goal) return errors.notFound('Goal')
  if (goal.userId !== session.user.id) return errors.forbidden()

  const body = await request.json().catch(() => null)
  if (!body) return errors.badRequest('Invalid JSON')

  const parsed = AddContributionSchema.safeParse(body)
  if (!parsed.success) {
    const err = parsed.error.errors[0]
    return errors.validation(err.message, err.path[0] as string)
  }

  const { amount_cents, contribution_date, note } = parsed.data
  const today = new Date().toISOString().split('T')[0]

  const contribution = await prisma.goalContribution.create({
    data: {
      goalId: id,
      userId: session.user.id,
      amountCents: amount_cents,
      contributionDate: contribution_date ?? today,
      note: note ?? null,
    },
  })

  const prevAmount = goal.currentAmountCents
  const newAmount = prevAmount + amount_cents
  const prevPct = Math.floor((prevAmount / goal.targetAmountCents) * 100)
  const newPct = Math.min(100, Math.floor((newAmount / goal.targetAmountCents) * 100))

  // Check milestones
  const milestonesCrossed: number[] = []
  const now = new Date()
  const milestoneUpdates: Record<string, Date> = {}

  if (prevPct < 25 && newPct >= 25) { milestonesCrossed.push(25); milestoneUpdates.milestone25At = now }
  if (prevPct < 50 && newPct >= 50) { milestonesCrossed.push(50); milestoneUpdates.milestone50At = now }
  if (prevPct < 75 && newPct >= 75) { milestonesCrossed.push(75); milestoneUpdates.milestone75At = now }
  if (prevPct < 100 && newPct >= 100) { milestonesCrossed.push(100); milestoneUpdates.milestone100At = now }

  const isCompleted = newPct >= 100

  const updatedGoal = await prisma.savingsGoal.update({
    where: { id },
    data: {
      currentAmountCents: newAmount,
      ...(isCompleted && !goal.completedAt ? { completedAt: now } : {}),
      ...milestoneUpdates,
    },
  })

  // Evaluate badges based on milestones
  let newBadges: string[] = []
  if (milestonesCrossed.length > 0) {
    newBadges = await evaluateBadges(session.user.id, 'goal_milestone', {
      milestone: milestonesCrossed[milestonesCrossed.length - 1],
    })
  }

  const badgeDetails = newBadges.length > 0
    ? await prisma.badgeDefinition.findMany({ where: { id: { in: newBadges } } })
    : []

  return NextResponse.json(
    {
      contribution,
      updatedGoal: {
        currentAmountCents: updatedGoal.currentAmountCents,
        progressPct: newPct,
        isCompleted,
        newMilestoneAwarded: milestonesCrossed.length > 0 ? milestonesCrossed[milestonesCrossed.length - 1] : null,
      },
      badgesAwarded: badgeDetails.map((b) => ({ slug: b.id, name: b.name, iconEmoji: b.iconEmoji })),
    },
    { status: 201 }
  )
}
