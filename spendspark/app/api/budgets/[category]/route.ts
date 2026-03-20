import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { UpdateCategoryBudgetSchema } from '@/lib/validation'
import { EXPENSE_CATEGORIES } from '@/types'
import { NextResponse } from 'next/server'

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ category: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { category } = await params

  if (!EXPENSE_CATEGORIES.includes(category as never)) {
    return errors.validation('Invalid category.', 'category')
  }

  const body = await request.json().catch(() => null)
  if (!body) return errors.badRequest('Invalid JSON')

  const parsed = UpdateCategoryBudgetSchema.safeParse(body)
  if (!parsed.success) {
    return errors.validation(parsed.error.errors[0].message, 'budget_cents')
  }

  const pref = await prisma.userCategoryPreference.upsert({
    where: { userId_category: { userId: session.user.id, category } },
    create: { userId: session.user.id, category, budgetCents: parsed.data.budget_cents },
    update: { budgetCents: parsed.data.budget_cents },
  })

  return NextResponse.json({
    category: pref.category,
    amount: (pref.budgetCents ?? 0) / 100,
    updatedAt: new Date().toISOString(),
  })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ category: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { category } = await params

  await prisma.userCategoryPreference.updateMany({
    where: { userId: session.user.id, category },
    data: { budgetCents: null },
  })

  return NextResponse.json({ message: `Budget for ${category} removed.` })
}
