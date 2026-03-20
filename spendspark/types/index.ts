export const EXPENSE_CATEGORIES = [
  'food_and_drink',
  'fashion',
  'entertainment',
  'transport',
  'subscriptions',
  'health_and_beauty',
  'travel_and_experiences',
  'education',
  'other',
] as const

export type ExpenseCategory = typeof EXPENSE_CATEGORIES[number]

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  food_and_drink: 'Food & Drink',
  fashion: 'Fashion',
  entertainment: 'Entertainment',
  transport: 'Transport',
  subscriptions: 'Subscriptions',
  health_and_beauty: 'Health & Beauty',
  travel_and_experiences: 'Travel & Experiences',
  education: 'Education',
  other: 'Other',
}

export const CATEGORY_EMOJIS: Record<ExpenseCategory, string> = {
  food_and_drink: '🍕',
  fashion: '👗',
  entertainment: '🎬',
  transport: '🚌',
  subscriptions: '📱',
  health_and_beauty: '💄',
  travel_and_experiences: '✈️',
  education: '📚',
  other: '📦',
}

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  food_and_drink: '#F97316',
  fashion: '#EC4899',
  entertainment: '#8B5CF6',
  transport: '#3B82F6',
  subscriptions: '#06B6D4',
  health_and_beauty: '#10B981',
  travel_and_experiences: '#F59E0B',
  education: '#6366F1',
  other: '#9CA3AF',
}

export type BillingFrequency = 'weekly' | 'monthly' | 'annual'
export type FriendshipStatus = 'pending' | 'accepted' | 'blocked'
export type ChallengeStatus = 'pending' | 'active' | 'completed' | 'declined' | 'cancelled'

export interface User {
  id: string
  email: string
  displayName: string
  username: string | null
  avatarUrl: string | null
  monthlyBudgetCents: number | null
  currentStreakDays: number
  longestStreakDays: number
  lastLogDate: string | null
  totalBadgesEarned: number
  leaderboardVisible: boolean
  profilePublic: boolean
  weeklyRecapEnabled: boolean
  nudgesEnabled: boolean
  onboardingCompleted: boolean
  createdAt: string
  updatedAt: string
}

export interface Expense {
  id: string
  userId: string
  amountCents: number
  category: ExpenseCategory
  description: string | null
  expenseDate: string
  isFuture: boolean
  autoCategorySuggested: ExpenseCategory | null
  categoryWasOverridden: boolean
  createdAt: string
  updatedAt: string
}

export interface Subscription {
  id: string
  userId: string
  name: string
  amountCents: number
  frequency: BillingFrequency
  nextRenewalDate: string
  category: ExpenseCategory
  presetServiceId: string | null
  archivedAt: string | null
  monthlyEquivalentCents: number
  createdAt: string
  updatedAt: string
}

export interface SavingsGoal {
  id: string
  userId: string
  name: string
  targetAmountCents: number
  currentAmountCents: number
  progressPct: number
  deadline: string | null
  iconEmoji: string | null
  milestone25At: string | null
  milestone50At: string | null
  milestone75At: string | null
  milestone100At: string | null
  completedAt: string | null
  deletedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface GoalContribution {
  id: string
  goalId: string
  userId: string
  amountCents: number
  contributionDate: string
  note: string | null
  createdAt: string
}

export interface BadgeDefinition {
  id: string
  name: string
  description: string
  iconEmoji: string
  category: string
  unlockCondition: string
  sortOrder: number
}

export interface UserBadge {
  badgeId: string
  earnedAt: string
  notificationShown: boolean
}

export interface BadgeWithStatus extends BadgeDefinition {
  earned: boolean
  earnedAt: string | null
  notificationShown: boolean
}

export interface PublicUserProfile {
  id: string
  displayName: string
  username: string | null
  avatarUrl: string | null
  currentStreakDays: number
  totalBadgesEarned: number
  leaderboardVisible: boolean
  profilePublic: boolean
}

export interface PaginationMeta {
  page: number
  pageSize: number
  total: number
  totalPages: number
  hasNextPage: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  meta: { pagination: PaginationMeta }
}

export interface CategorySummary {
  category: ExpenseCategory
  totalCents: number
  pctOfTotal: number
  pctOfBudget: number | null
  budgetCents: number | null
  transactionCount: number
}

export interface DailyTrendPoint {
  date: string
  totalCents: number
}

export interface ExpenseSummary {
  period: 'weekly' | 'monthly' | 'custom'
  startDate: string
  endDate: string
  totalSpendCents: number
  monthlyBudgetCents: number | null
  budgetUtilizationPct: number | null
  byCategory: CategorySummary[]
  dailyTrend: DailyTrendPoint[]
}

export interface NudgeCard {
  type: string
  message: string
  category?: ExpenseCategory
  periodKey: string
}

export interface LeaderboardEntry {
  rank: number
  user: PublicUserProfile
  score: number
  streakDays: number
  trend: 'up' | 'down' | 'same'
  isCurrentUser: boolean
}
