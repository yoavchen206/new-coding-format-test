import { auth } from '@/auth'
import { errors } from '@/lib/errors'
import { autoCategorize } from '@/lib/auto-categorize'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q') ?? ''

  const result = autoCategorize(q)
  return NextResponse.json(result)
}
