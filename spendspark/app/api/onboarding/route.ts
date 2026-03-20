import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { evaluateBadges } from '@/lib/badges'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const body = await request.json().catch(() => ({}))
  const { categories, monthly_budget_cents, display_name } = body

  const updateData: Record<string, unknown> = { onboardingCompleted: true }
  if (display_name) updateData.displayName = display_name
  if (monthly_budget_cents !== undefined) updateData.monthlyBudgetCents = monthly_budget_cents

  await prisma.user.update({
    where: { id: session.user.id },
    data: updateData,
  })

  // Save category preferences
  if (categories?.length) {
    for (const category of categories) {
      await prisma.userCategoryPreference.upsert({
        where: { userId_category: { userId: session.user.id, category } },
        create: { userId: session.user.id, category },
        update: {},
      })
    }
  }

  const newBadges = await evaluateBadges(session.user.id, 'onboarding_complete')
  const badgeDetails = newBadges.length > 0
    ? await prisma.badgeDefinition.findMany({ where: { id: { in: newBadges } } })
    : []

  return NextResponse.json({
    message: 'Onboarding complete!',
    badgesAwarded: badgeDetails.map((b) => ({ slug: b.id, name: b.name, iconEmoji: b.iconEmoji })),
  })
}
