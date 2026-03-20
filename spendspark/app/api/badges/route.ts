import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const [allBadges, userBadges] = await Promise.all([
    prisma.badgeDefinition.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.userBadge.findMany({ where: { userId: session.user.id } }),
  ])

  const earnedMap = new Map(userBadges.map((ub) => [ub.badgeId, ub]))

  const data = allBadges.map((b) => {
    const earned = earnedMap.get(b.id)
    return {
      ...b,
      earned: !!earned,
      earnedAt: earned?.earnedAt ?? null,
      notificationShown: earned?.notificationShown ?? false,
    }
  })

  return NextResponse.json({ data })
}
