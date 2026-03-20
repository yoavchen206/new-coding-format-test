import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { evaluateBadges } from '@/lib/badges'
import { NextResponse } from 'next/server'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ friendshipId: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { friendshipId } = await params

  const friendship = await prisma.friendship.findUnique({ where: { id: friendshipId } })
  if (!friendship) return errors.notFound('Friendship')
  if (friendship.addresseeId !== session.user.id) return errors.forbidden()

  const body = await request.json().catch(() => ({}))
  const action = body.action // 'accept' | 'decline'

  if (action === 'accept') {
    const updated = await prisma.friendship.update({
      where: { id: friendshipId },
      data: { status: 'accepted' },
    })

    // Award social-spark badge to both users
    const newBadges = await evaluateBadges(session.user.id, 'friend_added')
    await evaluateBadges(friendship.requesterId, 'friend_added')

    const badgeDetails = newBadges.length > 0
      ? await prisma.badgeDefinition.findMany({ where: { id: { in: newBadges } } })
      : []

    return NextResponse.json({
      friendship: { id: updated.id, status: 'ACCEPTED', updatedAt: updated.updatedAt },
      badgesAwarded: badgeDetails.map((b) => ({ slug: b.id, name: b.name, iconEmoji: b.iconEmoji })),
    })
  } else if (action === 'decline') {
    await prisma.friendship.update({ where: { id: friendshipId }, data: { status: 'pending' } })
    await prisma.friendship.delete({ where: { id: friendshipId } })
    return NextResponse.json({ message: 'Friend request declined.' })
  }

  return errors.badRequest('Action must be accept or decline.')
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ friendshipId: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { friendshipId } = await params

  const friendship = await prisma.friendship.findUnique({ where: { id: friendshipId } })
  if (!friendship) return errors.notFound('Friendship')

  if (friendship.requesterId !== session.user.id && friendship.addresseeId !== session.user.id) {
    return errors.forbidden()
  }

  await prisma.friendship.delete({ where: { id: friendshipId } })
  return NextResponse.json({ message: 'Friend removed successfully.' })
}
