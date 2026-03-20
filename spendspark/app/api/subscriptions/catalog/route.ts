import { auth } from '@/auth'
import { errors } from '@/lib/errors'
import { NextResponse } from 'next/server'

const CATALOG = [
  { name: 'Spotify Premium', defaultAmount: 9.99, defaultFrequency: 'MONTHLY', category: 'SUBSCRIPTIONS', logoUrl: null },
  { name: 'Netflix', defaultAmount: 15.49, defaultFrequency: 'MONTHLY', category: 'ENTERTAINMENT', logoUrl: null },
  { name: 'Hulu', defaultAmount: 7.99, defaultFrequency: 'MONTHLY', category: 'ENTERTAINMENT', logoUrl: null },
  { name: 'Apple Music', defaultAmount: 10.99, defaultFrequency: 'MONTHLY', category: 'SUBSCRIPTIONS', logoUrl: null },
  { name: 'Disney+', defaultAmount: 7.99, defaultFrequency: 'MONTHLY', category: 'ENTERTAINMENT', logoUrl: null },
  { name: 'HBO Max', defaultAmount: 15.99, defaultFrequency: 'MONTHLY', category: 'ENTERTAINMENT', logoUrl: null },
  { name: 'Amazon Prime', defaultAmount: 14.99, defaultFrequency: 'MONTHLY', category: 'SUBSCRIPTIONS', logoUrl: null },
  { name: 'YouTube Premium', defaultAmount: 13.99, defaultFrequency: 'MONTHLY', category: 'SUBSCRIPTIONS', logoUrl: null },
  { name: 'Apple TV+', defaultAmount: 9.99, defaultFrequency: 'MONTHLY', category: 'ENTERTAINMENT', logoUrl: null },
  { name: 'Adobe Creative Cloud', defaultAmount: 54.99, defaultFrequency: 'MONTHLY', category: 'SUBSCRIPTIONS', logoUrl: null },
  { name: 'Microsoft 365', defaultAmount: 9.99, defaultFrequency: 'MONTHLY', category: 'SUBSCRIPTIONS', logoUrl: null },
  { name: 'iCloud+', defaultAmount: 2.99, defaultFrequency: 'MONTHLY', category: 'SUBSCRIPTIONS', logoUrl: null },
  { name: 'Google One', defaultAmount: 2.99, defaultFrequency: 'MONTHLY', category: 'SUBSCRIPTIONS', logoUrl: null },
  { name: 'Duolingo Plus', defaultAmount: 6.99, defaultFrequency: 'MONTHLY', category: 'EDUCATION', logoUrl: null },
  { name: 'Planet Fitness', defaultAmount: 10.00, defaultFrequency: 'MONTHLY', category: 'HEALTH_AND_BEAUTY', logoUrl: null },
]

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return errors.unauthorized()

  return NextResponse.json({ data: CATALOG })
}
