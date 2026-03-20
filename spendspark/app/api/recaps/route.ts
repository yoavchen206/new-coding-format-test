import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const recaps = await prisma.weeklyRecap.findMany({
    where: { userId: session.user.id },
    orderBy: { weekStartDate: 'desc' },
    take: 4,
  })

  return NextResponse.json({
    data: recaps.map((r) => ({
      ...r,
      badgesEarned: JSON.parse(r.badgesEarned ?? '[]'),
    })),
  })
}
