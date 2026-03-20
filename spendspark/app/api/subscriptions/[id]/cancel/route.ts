import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { evaluateBadges } from '@/lib/badges'
import { NextResponse } from 'next/server'

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const sub = await prisma.subscription.findUnique({ where: { id } })
  if (!sub) return errors.notFound('Subscription')
  if (sub.userId !== session.user.id) return errors.forbidden()

  const updated = await prisma.subscription.update({
    where: { id },
    data: { archivedAt: new Date() },
  })

  const newBadges = await evaluateBadges(session.user.id, 'subscription_cancelled')
  const badgeDetails = newBadges.length > 0
    ? await prisma.badgeDefinition.findMany({ where: { id: { in: newBadges } } })
    : []

  return NextResponse.json({
    subscription: {
      id: updated.id,
      name: updated.name,
      isCancelled: true,
      cancelledAt: updated.archivedAt,
    },
    badgesAwarded: badgeDetails.map((b) => ({ slug: b.id, name: b.name, iconEmoji: b.iconEmoji })),
  })
}
