import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')

  if (!q || q.length < 2) {
    return errors.validation('Search query must be at least 2 characters.', 'q')
  }

  const users = await prisma.user.findMany({
    where: {
      profilePublic: true,
      NOT: { id: session.user.id },
      OR: [
        { username: { contains: q } },
        { displayName: { contains: q } },
      ],
    },
    take: 10,
    select: {
      id: true,
      displayName: true,
      username: true,
      avatarUrl: true,
      friendshipsAsRequester: {
        where: {
          OR: [
            { requesterId: session.user.id },
            { addresseeId: session.user.id },
          ],
        },
        select: { status: true },
      },
      friendshipsAsAddressee: {
        where: {
          OR: [
            { requesterId: session.user.id },
            { addresseeId: session.user.id },
          ],
        },
        select: { status: true },
      },
    },
  })

  const results = users.map((u) => {
    const friendship =
      u.friendshipsAsRequester[0] || u.friendshipsAsAddressee[0]
    return {
      id: u.id,
      displayName: u.displayName,
      username: u.username,
      avatarUrl: u.avatarUrl,
      friendshipStatus: friendship?.status?.toUpperCase() ?? null,
    }
  })

  return NextResponse.json({ data: results })
}
