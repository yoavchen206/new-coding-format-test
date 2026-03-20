import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string; cid: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id, cid } = await params

  const goal = await prisma.savingsGoal.findUnique({ where: { id } })
  if (!goal) return errors.notFound('Goal')
  if (goal.userId !== session.user.id) return errors.forbidden()

  const contribution = await prisma.goalContribution.findUnique({ where: { id: cid } })
  if (!contribution) return errors.notFound('Contribution')
  if (contribution.userId !== session.user.id) return errors.forbidden()

  await prisma.goalContribution.delete({ where: { id: cid } })

  const newAmount = Math.max(0, goal.currentAmountCents - contribution.amountCents)
  const updatedGoal = await prisma.savingsGoal.update({
    where: { id },
    data: { currentAmountCents: newAmount },
  })

  const progressPct = goal.targetAmountCents > 0
    ? Math.min(100, Math.round((newAmount / goal.targetAmountCents) * 100 * 10) / 10)
    : 0

  return NextResponse.json({
    message: 'Contribution removed.',
    updatedGoal: { currentAmountCents: updatedGoal.currentAmountCents, progressPct },
  })
}
