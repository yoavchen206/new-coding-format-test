import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const pending = await prisma.userBadge.findMany({
    where: { userId: session.user.id, notificationShown: false },
    include: { badge: true },
    orderBy: { earnedAt: 'asc' },
  })

  return NextResponse.json({
    data: pending.map((ub) => ({
      id: ub.id,
      badgeId: ub.badgeId,
      name: ub.badge.name,
      description: ub.badge.description,
      iconEmoji: ub.badge.iconEmoji,
      category: ub.badge.category,
      earnedAt: ub.earnedAt,
    })),
  })
}

export async function PATCH(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const body = await request.json().catch(() => ({}))
  const badgeId = body.badgeId

  if (badgeId) {
    await prisma.userBadge.updateMany({
      where: { userId: session.user.id, badgeId },
      data: { notificationShown: true },
    })
  } else {
    await prisma.userBadge.updateMany({
      where: { userId: session.user.id, notificationShown: false },
      data: { notificationShown: true },
    })
  }

  return NextResponse.json({ message: 'Badge notifications marked as shown.' })
}
