import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { UpdateUserSchema } from '@/lib/validation'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const user = await prisma.user.findUnique({ where: { id: session.user.id } })
  if (!user) return errors.notFound('User')

  return NextResponse.json({ data: user })
}

export async function PATCH(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const body = await request.json().catch(() => null)
  if (!body) return errors.badRequest('Invalid JSON')

  const parsed = UpdateUserSchema.safeParse(body)
  if (!parsed.success) {
    return errors.validation(parsed.error.errors[0].message, parsed.error.errors[0].path[0] as string)
  }

  const { display_name, monthly_budget_cents, avatar_url, username } = parsed.data

  // Check username uniqueness
  if (username) {
    const existing = await prisma.user.findFirst({
      where: { username, NOT: { id: session.user.id } },
    })
    if (existing) return errors.conflict('Username already taken.')
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(display_name !== undefined && { displayName: display_name }),
      ...(monthly_budget_cents !== undefined && { monthlyBudgetCents: monthly_budget_cents }),
      ...(avatar_url !== undefined && { avatarUrl: avatar_url }),
      ...(username !== undefined && { username }),
    },
  })

  return NextResponse.json({ data: user })
}

export async function DELETE(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const body = await request.json().catch(() => null)
  if (body?.confirmationText !== 'DELETE') {
    return errors.badRequest('Please type DELETE to confirm account deletion.')
  }

  await prisma.user.delete({ where: { id: session.user.id } })
  return NextResponse.json({ message: 'Account and all data permanently deleted.' })
}
