import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { CreateSubscriptionSchema } from '@/lib/validation'
import { evaluateBadges } from '@/lib/badges'
import { monthlyEquivalentCents, daysUntil } from '@/lib/utils'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status') ?? 'active'

  const where = {
    userId: session.user.id,
    ...(status === 'active' ? { archivedAt: null } :
       status === 'cancelled' ? { archivedAt: { not: null } } : {}),
  }

  const subscriptions = await prisma.subscription.findMany({
    where,
    orderBy: { nextRenewalDate: 'asc' },
  })

  const data = subscriptions.map((s) => ({
    ...s,
    monthlyEquivalentCents: monthlyEquivalentCents(s.amountCents, s.frequency),
    daysUntilRenewal: daysUntil(s.nextRenewalDate),
    isRenewingSoon: daysUntil(s.nextRenewalDate) >= 0 && daysUntil(s.nextRenewalDate) <= 7,
    isCancelled: !!s.archivedAt,
    cancelledAt: s.archivedAt,
  }))

  return NextResponse.json({
    data,
    meta: { total: data.length, page: 1, pageSize: 50, hasMore: false },
  })
}

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const body = await request.json().catch(() => null)
  if (!body) return errors.badRequest('Invalid JSON')

  const parsed = CreateSubscriptionSchema.safeParse(body)
  if (!parsed.success) {
    const err = parsed.error.errors[0]
    return errors.validation(err.message, err.path[0] as string)
  }

  const sub = await prisma.subscription.create({
    data: {
      userId: session.user.id,
      name: parsed.data.name,
      amountCents: parsed.data.amount_cents,
      frequency: parsed.data.frequency,
      nextRenewalDate: parsed.data.next_renewal_date,
      category: parsed.data.category,
      presetServiceId: parsed.data.preset_service_id ?? null,
    },
  })

  const newBadges = await evaluateBadges(session.user.id, 'subscription_added')
  const badgeDetails = newBadges.length > 0
    ? await prisma.badgeDefinition.findMany({ where: { id: { in: newBadges } } })
    : []

  return NextResponse.json(
    {
      subscription: {
        ...sub,
        monthlyEquivalentCents: monthlyEquivalentCents(sub.amountCents, sub.frequency),
        isCancelled: false,
        cancelledAt: null,
      },
      badgesAwarded: badgeDetails.map((b) => ({ slug: b.id, name: b.name, iconEmoji: b.iconEmoji })),
    },
    { status: 201 }
  )
}
