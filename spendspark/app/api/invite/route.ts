import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'
import { randomBytes } from 'crypto'

export async function POST() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const token = randomBytes(8).toString('hex')
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

  await prisma.inviteLink.create({
    data: { creatorId: session.user.id, token, expiresAt },
  })

  const baseUrl = process.env.NEXTAUTH_URL ?? 'http://localhost:3000'

  return NextResponse.json(
    {
      inviteLink: `${baseUrl}/join/${token}`,
      token,
      expiresAt: expiresAt.toISOString(),
    },
    { status: 201 }
  )
}
