import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const userId = session.user.id

  const [friendships, pendingRequests] = await Promise.all([
    prisma.friendship.findMany({
      where: {
        status: 'accepted',
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
      include: {
        requester: { select: { id: true, displayName: true, username: true, avatarUrl: true, currentStreakDays: true } },
        addressee: { select: { id: true, displayName: true, username: true, avatarUrl: true, currentStreakDays: true } },
      },
    }),
    prisma.friendship.findMany({
      where: { addresseeId: userId, status: 'pending' },
      include: {
        requester: { select: { id: true, displayName: true, username: true, avatarUrl: true } },
      },
    }),
  ])

  const friends = friendships.map((f) => ({
    id: f.id,
    friend: f.requesterId === userId ? f.addressee : f.requester,
    since: f.createdAt,
  }))

  return NextResponse.json({
    data: friends,
    pendingRequests: pendingRequests.map((p) => ({
      id: p.id,
      from: p.requester,
      sentAt: p.createdAt,
    })),
    totalFriends: friends.length,
    pendingCount: pendingRequests.length,
  })
}
