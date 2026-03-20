import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { UpdateExpenseSchema } from '@/lib/validation'
import { NextResponse } from 'next/server'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const expense = await prisma.expense.findUnique({ where: { id } })
  if (!expense) return errors.notFound('Expense')
  if (expense.userId !== session.user.id) return errors.forbidden()

  return NextResponse.json({ data: expense })
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const expense = await prisma.expense.findUnique({ where: { id } })
  if (!expense) return errors.notFound('Expense')
  if (expense.userId !== session.user.id) return errors.forbidden()

  const body = await request.json().catch(() => null)
  if (!body) return errors.badRequest('Invalid JSON')

  const parsed = UpdateExpenseSchema.safeParse(body)
  if (!parsed.success) {
    return errors.validation(parsed.error.errors[0].message, parsed.error.errors[0].path[0] as string)
  }

  const { amount_cents, category, description, expense_date } = parsed.data
  const today = new Date().toISOString().split('T')[0]

  const updated = await prisma.expense.update({
    where: { id },
    data: {
      ...(amount_cents !== undefined && { amountCents: amount_cents }),
      ...(category !== undefined && { category }),
      ...(description !== undefined && { description }),
      ...(expense_date !== undefined && { expenseDate: expense_date, isFuture: expense_date > today }),
    },
  })

  return NextResponse.json({ data: updated })
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()
  const { id } = await params

  const expense = await prisma.expense.findUnique({ where: { id } })
  if (!expense) return errors.notFound('Expense')
  if (expense.userId !== session.user.id) return errors.forbidden()

  await prisma.expense.delete({ where: { id } })
  return NextResponse.json({ message: 'Expense deleted successfully.', id })
}
