import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { UpdateSubscriptionSchema } from '@/lib/validation'
import { monthlyEquivalentCents } from '@/lib/utils'
import { NextResponse } from 'next/server'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const sub = await prisma.subscription.findUnique({ where: { id } })
  if (!sub) return errors.notFound('Subscription')
  if (sub.userId !== session.user.id) return errors.forbidden()

  return NextResponse.json({
    data: {
      ...sub,
      monthlyEquivalentCents: monthlyEquivalentCents(sub.amountCents, sub.frequency),
    },
  })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const sub = await prisma.subscription.findUnique({ where: { id } })
  if (!sub) return errors.notFound('Subscription')
  if (sub.userId !== session.user.id) return errors.forbidden()

  const body = await request.json().catch(() => null)
  if (!body) return errors.badRequest('Invalid JSON')

  const parsed = UpdateSubscriptionSchema.safeParse(body)
  if (!parsed.success) {
    return errors.validation(parsed.error.errors[0].message, parsed.error.errors[0].path[0] as string)
  }

  const updated = await prisma.subscription.update({
    where: { id },
    data: {
      ...(parsed.data.name && { name: parsed.data.name }),
      ...(parsed.data.amount_cents && { amountCents: parsed.data.amount_cents }),
      ...(parsed.data.frequency && { frequency: parsed.data.frequency }),
      ...(parsed.data.next_renewal_date && { nextRenewalDate: parsed.data.next_renewal_date }),
      ...(parsed.data.category && { category: parsed.data.category }),
    },
  })

  return NextResponse.json({
    data: {
      ...updated,
      monthlyEquivalentCents: monthlyEquivalentCents(updated.amountCents, updated.frequency),
    },
  })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const sub = await prisma.subscription.findUnique({ where: { id } })
  if (!sub) return errors.notFound('Subscription')
  if (sub.userId !== session.user.id) return errors.forbidden()

  await prisma.subscription.delete({ where: { id } })
  return NextResponse.json({ message: 'Subscription deleted successfully.', id })
}
