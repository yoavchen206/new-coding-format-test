import { auth } from '@/auth'
import { prisma } from '@/lib/prisma'
import { errors } from '@/lib/errors'
import { UpdateSettingsSchema } from '@/lib/validation'
import { NextResponse } from 'next/server'

export async function PATCH(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const body = await request.json().catch(() => null)
  if (!body) return errors.badRequest('Invalid JSON')

  const parsed = UpdateSettingsSchema.safeParse(body)
  if (!parsed.success) {
    return errors.validation(parsed.error.errors[0].message)
  }

  const user = await prisma.user.update({
    where: { id: session.user.id },
    data: parsed.data,
  })

  return NextResponse.json({ data: user })
}
