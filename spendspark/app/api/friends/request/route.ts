import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const body = await request.json().catch(() => null)
  if (!body?.userId) return errors.badRequest('userId is required')

  const targetId = body.userId
  if (targetId === session.user.id) return errors.badRequest('Cannot send a friend request to yourself.')

  const target = await prisma.user.findUnique({ where: { id: targetId } })
  if (!target) return errors.notFound('User')

  const existing = await prisma.friendship.findFirst({
    where: {
      OR: [
        { requesterId: session.user.id, addresseeId: targetId },
        { requesterId: targetId, addresseeId: session.user.id },
      ],
    },
  })

  if (existing) return errors.conflict('A friend request already exists between these users.')

  const friendship = await prisma.friendship.create({
    data: {
      requesterId: session.user.id,
      addresseeId: targetId,
      status: 'pending',
    },
  })

  return NextResponse.json({ friendship }, { status: 201 })
}
