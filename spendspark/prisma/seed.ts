import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

const badges = [
  { id: 'welcome-spark', name: 'Welcome Spark', description: 'You completed onboarding and joined SpendSpark!', iconEmoji: '🎉', category: 'onboarding', unlockCondition: 'Complete the onboarding flow', sortOrder: 1 },
  { id: 'first-log', name: 'First Log', description: 'You logged your first expense!', iconEmoji: '📝', category: 'milestone', unlockCondition: 'Log your first expense', sortOrder: 2 },
  { id: 'three-day-streak', name: '3-Day Streak', description: 'You logged expenses 3 days in a row!', iconEmoji: '🔥', category: 'streak', unlockCondition: 'Log expenses 3 days in a row', sortOrder: 3 },
  { id: 'week-warrior', name: 'Week Warrior', description: 'You logged expenses 7 days in a row!', iconEmoji: '🔥', category: 'streak', unlockCondition: 'Log expenses 7 days in a row', sortOrder: 4 },
  { id: 'two-week-grind', name: 'Two-Week Grind', description: '14-day logging streak!', iconEmoji: '💪', category: 'streak', unlockCondition: 'Log expenses 14 days in a row', sortOrder: 5 },
  { id: 'month-master', name: 'Month Master', description: '30-day logging streak!', iconEmoji: '🏅', category: 'streak', unlockCondition: 'Log expenses 30 days in a row', sortOrder: 6 },
  { id: 'sub-spotter', name: 'Sub Spotter', description: 'You added your first subscription!', iconEmoji: '👀', category: 'subscriptions', unlockCondition: 'Add your first subscription', sortOrder: 7 },
  { id: 'sub-slayer', name: 'Sub Slayer', description: 'You cancelled your first subscription!', iconEmoji: '✂️', category: 'subscriptions', unlockCondition: 'Cancel your first subscription', sortOrder: 8 },
  { id: 'goal-setter', name: 'Goal Setter', description: 'You created your first savings goal!', iconEmoji: '🎯', category: 'goals', unlockCondition: 'Create your first savings goal', sortOrder: 9 },
  { id: 'halfway-there', name: 'Halfway There', description: 'You reached 50% on a savings goal!', iconEmoji: '🚀', category: 'goals', unlockCondition: 'Reach 50% on any savings goal', sortOrder: 10 },
  { id: 'goal-crusher', name: 'Goal Crusher', description: 'You completed a savings goal!', iconEmoji: '🏆', category: 'goals', unlockCondition: 'Complete a savings goal', sortOrder: 11 },
  { id: 'social-spark', name: 'Social Spark', description: 'You added your first friend!', iconEmoji: '👫', category: 'social', unlockCondition: 'Add your first friend', sortOrder: 12 },
  { id: 'challenge-accepted', name: 'Challenge Accepted', description: 'You accepted a friend challenge!', iconEmoji: '🥊', category: 'social', unlockCondition: 'Accept a friend challenge', sortOrder: 13 },
  { id: 'challenge-winner', name: 'Challenge Winner', description: 'You won a friend challenge!', iconEmoji: '🏆', category: 'social', unlockCondition: 'Win a friend challenge', sortOrder: 14 },
  { id: 'frugal-week', name: 'Frugal Week', description: 'Under budget all categories for 7 days!', iconEmoji: '💚', category: 'insights', unlockCondition: 'Stay under budget in all categories for 7 days', sortOrder: 15 },
  { id: 'food-watcher', name: 'Food Watcher', description: 'You logged food expenses 7 consecutive days!', iconEmoji: '🍕', category: 'category', unlockCondition: 'Log food expenses 7 consecutive days', sortOrder: 16 },
  { id: 'traveler', name: 'Traveler', description: 'You logged a Travel & Experiences expense!', iconEmoji: '✈️', category: 'category', unlockCondition: 'Log a Travel & Experiences expense', sortOrder: 17 },
]

async function main() {
  for (const badge of badges) {
    await prisma.badgeDefinition.upsert({ where: { id: badge.id }, update: badge, create: badge })
  }
  console.log('Seeded badge definitions')
}

main().catch(console.error).finally(() => prisma.$disconnect())
