import { z } from 'zod'
import { EXPENSE_CATEGORIES } from '@/types'

export const ExpenseCategorySchema = z.enum(EXPENSE_CATEGORIES)

export const CreateExpenseSchema = z.object({
  amount_cents: z.number().int().positive('Amount must be greater than 0').max(9999999),
  category: ExpenseCategorySchema,
  description: z.string().max(100).optional(),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  auto_category_suggested: ExpenseCategorySchema.optional(),
  category_was_overridden: z.boolean().optional(),
})

export const UpdateExpenseSchema = z.object({
  amount_cents: z.number().int().positive().max(9999999).optional(),
  category: ExpenseCategorySchema.optional(),
  description: z.string().max(100).optional().nullable(),
  expense_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
})

export const CreateSubscriptionSchema = z.object({
  name: z.string().min(1).max(100),
  amount_cents: z.number().int().positive(),
  frequency: z.enum(['weekly', 'monthly', 'annual']),
  next_renewal_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: ExpenseCategorySchema.optional().default('subscriptions'),
  preset_service_id: z.string().optional(),
})

export const UpdateSubscriptionSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  amount_cents: z.number().int().positive().optional(),
  frequency: z.enum(['weekly', 'monthly', 'annual']).optional(),
  next_renewal_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  category: ExpenseCategorySchema.optional(),
})

export const CreateGoalSchema = z.object({
  name: z.string().min(1).max(40),
  target_amount_cents: z.number().int().positive(),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  icon_emoji: z.string().max(10).optional(),
})

export const UpdateGoalSchema = z.object({
  name: z.string().min(1).max(40).optional(),
  target_amount_cents: z.number().int().positive().optional(),
  deadline: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  icon_emoji: z.string().max(10).optional().nullable(),
})

export const AddContributionSchema = z.object({
  amount_cents: z.number().int().positive(),
  contribution_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  note: z.string().max(100).optional(),
})

export const UpdateUserSchema = z.object({
  display_name: z.string().min(1).max(30).optional(),
  monthly_budget_cents: z.number().int().min(0).optional().nullable(),
  avatar_url: z.string().url().optional(),
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/).optional(),
})

export const UpdateSettingsSchema = z.object({
  leaderboard_visible: z.boolean().optional(),
  profile_public: z.boolean().optional(),
  weekly_recap_enabled: z.boolean().optional(),
  nudges_enabled: z.boolean().optional(),
})

export const UpdateCategoryBudgetSchema = z.object({
  budget_cents: z.number().int().min(0),
})
