import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { monthlyEquivalentCents, daysUntil } from '@/lib/utils'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const subscriptions = await prisma.subscription.findMany({
    where: { userId: session.user.id, archivedAt: null },
    orderBy: { nextRenewalDate: 'asc' },
  })

  const monthlyTotal = subscriptions.reduce(
    (sum, s) => sum + monthlyEquivalentCents(s.amountCents, s.frequency),
    0
  )

  const renewingSoon = subscriptions
    .map((s) => ({ ...s, days: daysUntil(s.nextRenewalDate) }))
    .filter((s) => s.days >= 0 && s.days <= 7)

  return NextResponse.json({
    activeCount: subscriptions.length,
    monthlyTotal: monthlyTotal / 100,
    annualTotal: (monthlyTotal * 12) / 100,
    renewingSoonCount: renewingSoon.length,
    renewingSoonItems: renewingSoon.map((s) => ({
      id: s.id,
      name: s.name,
      amount: s.amountCents / 100,
      billingFrequency: s.frequency.toUpperCase(),
      nextRenewalDate: s.nextRenewalDate,
      daysUntilRenewal: s.days,
    })),
  })
}
