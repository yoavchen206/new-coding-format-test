import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const recap = await prisma.weeklyRecap.findFirst({
    where: { userId: session.user.id },
    orderBy: { weekStartDate: 'desc' },
  })

  return NextResponse.json({
    recap: recap
      ? {
          ...recap,
          badgesEarned: JSON.parse(recap.badgesEarned ?? '[]'),
        }
      : null,
  })
}
