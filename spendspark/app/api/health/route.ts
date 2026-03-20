import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({
      status: 'ok',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      services: { database: 'ok' },
    })
  } catch {
    return NextResponse.json(
      {
        status: 'degraded',
        services: { database: 'error' },
      },
      { status: 503 }
    )
  }
}
