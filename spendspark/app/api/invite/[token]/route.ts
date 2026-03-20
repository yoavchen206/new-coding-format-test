import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params

  const invite = await prisma.inviteLink.findUnique({
    where: { token },
    include: {
      creator: {
        select: {
          id: true,
          displayName: true,
          avatarUrl: true,
          currentStreakDays: true,
          totalBadgesEarned: true,
        },
      },
    },
  })

  if (!invite || invite.expiresAt < new Date()) {
    return errors.notFound('This invite link is invalid or has expired.')
  }

  return NextResponse.json({
    inviter: {
      displayName: invite.creator.displayName,
      avatarUrl: invite.creator.avatarUrl,
      currentStreak: invite.creator.currentStreakDays,
      badgesEarned: invite.creator.totalBadgesEarned,
    },
    valid: true,
    expiresAt: invite.expiresAt.toISOString(),
  })
}
