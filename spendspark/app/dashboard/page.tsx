'use client'

import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { AppLayout } from '@/components/layout/AppLayout'
import { CATEGORY_COLORS, CATEGORY_EMOJIS, CATEGORY_LABELS, ExpenseCategory } from '@/types'
import { formatCents } from '@/lib/utils'
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, Tooltip, ResponsiveContainer
} from 'recharts'

export default function DashboardPage() {
  const { data: session } = useSession()

  const { data: summaryData, isLoading: summaryLoading } = useQuery({
    queryKey: ['dashboard', 'monthly'],
    queryFn: async () => {
      const res = await fetch('/api/expenses/summary?period=monthly')
      if (!res.ok) throw new Error('Failed')
      const d = await res.json()
      return d.data
    },
  })

  const { data: streakData } = useQuery({
    queryKey: ['streak'],
    queryFn: async () => {
      const res = await fetch('/api/streak')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const { data: nudgesData } = useQuery({
    queryKey: ['nudges'],
    queryFn: async () => {
      const res = await fetch('/api/nudges')
      if (!res.ok) throw new Error('Failed')
      return res.json()
    },
  })

  const displayName = session?.user?.name?.split(' ')[0] ?? 'there'

  return (
    <AppLayout>
      <div className="px-4 pt-6 pb-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-gray-500">Hey {displayName} 👋</p>
            <h1 className="text-2xl font-bold text-gray-900">SpendSpark ✨</h1>
          </div>
          {streakData?.currentStreak > 0 && (
            <div className="flex items-center gap-1 bg-orange-100 text-orange-700 px-3 py-1.5 rounded-full text-sm font-semibold">
              🔥 {streakData.currentStreak}d streak
            </div>
          )}
        </div>

        {summaryLoading ? (
          <DashboardSkeleton />
        ) : summaryData ? (
          <>
            {/* Budget Summary Card */}
            <BudgetSummaryCard summary={summaryData} />

            {/* Chart */}
            {summaryData.byCategory.length > 0 && (
              <SpendingChart summary={summaryData} />
            )}

            {/* Category Tiles */}
            <CategoryTiles summary={summaryData} />

            {/* Bar Chart Trend */}
            {summaryData.dailyTrend.length > 0 && (
              <TrendChart dailyTrend={summaryData.dailyTrend} />
            )}

            {/* Nudges */}
            {nudgesData?.data?.length > 0 && (
              <NudgeCards nudges={nudgesData.data} />
            )}
          </>
        ) : (
          <EmptyDashboard />
        )}
      </div>
    </AppLayout>
  )
}

function BudgetSummaryCard({ summary }: { summary: { totalSpendCents: number; monthlyBudgetCents: number | null; budgetUtilizationPct: number | null; startDate: string; endDate: string } }) {
  const utilPct = summary.budgetUtilizationPct ?? 0
  const barColor = utilPct >= 100 ? '#EF4444' : utilPct >= 80 ? '#F59E0B' : '#7C3AED'

  return (
    <div className="bg-white rounded-2xl p-5 mb-4 shadow-sm">
      <div className="flex items-end justify-between mb-3">
        <div>
          <p className="text-4xl font-bold text-gray-900">{formatCents(summary.totalSpendCents)}</p>
          <p className="text-sm text-gray-500 mt-0.5">spent this month</p>
        </div>
        {summary.monthlyBudgetCents && (
          <div className="text-right">
            <p className="text-sm font-medium text-gray-700">{formatCents(summary.monthlyBudgetCents)}</p>
            <p className="text-xs text-gray-400">budget</p>
          </div>
        )}
      </div>

      {summary.monthlyBudgetCents && (
        <div>
          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden mb-1">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${Math.min(100, utilPct)}%`, backgroundColor: barColor }}
            />
          </div>
          <div className="flex justify-between text-xs text-gray-400">
            <span>{utilPct.toFixed(0)}% used</span>
            <span>{formatCents(Math.max(0, summary.monthlyBudgetCents - summary.totalSpendCents))} left</span>
          </div>
        </div>
      )}
    </div>
  )
}

function SpendingChart({ summary }: { summary: { byCategory: Array<{ category: string; totalCents: number }>; totalSpendCents: number } }) {
  const topCategories = summary.byCategory.slice(0, 6)
  const otherTotal = summary.byCategory.slice(6).reduce((sum, c) => sum + c.totalCents, 0)

  const chartData = [
    ...topCategories.map((c) => ({
      name: CATEGORY_LABELS[c.category as ExpenseCategory] ?? c.category,
      value: c.totalCents,
      color: CATEGORY_COLORS[c.category as ExpenseCategory] ?? '#9CA3AF',
    })),
    ...(otherTotal > 0 ? [{ name: 'Other', value: otherTotal, color: '#9CA3AF' }] : []),
  ]

  return (
    <div className="bg-white rounded-2xl p-5 mb-4 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Spending Breakdown</h3>
      <div className="flex items-center justify-center">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={2}
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number) => formatCents(value)}
              labelStyle={{ fontWeight: 600 }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      {/* Legend */}
      <div className="flex flex-wrap gap-2 mt-2 justify-center">
        {chartData.map((d) => (
          <div key={d.name} className="flex items-center gap-1 text-xs text-gray-600">
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: d.color }} />
            {d.name}
          </div>
        ))}
      </div>
    </div>
  )
}

function CategoryTiles({ summary }: { summary: { byCategory: Array<{ category: string; totalCents: number; pctOfTotal: number; pctOfBudget: number | null; budgetCents: number | null }>; totalSpendCents: number } }) {
  return (
    <div className="mb-4">
      <h3 className="text-sm font-semibold text-gray-700 mb-3">By Category</h3>
      <div className="space-y-2">
        {summary.byCategory.map((cat) => {
          const color = CATEGORY_COLORS[cat.category as ExpenseCategory] ?? '#9CA3AF'
          const budgetStatus = cat.pctOfBudget !== null
            ? cat.pctOfBudget >= 100 ? 'over' : cat.pctOfBudget >= 80 ? 'warning' : 'ok'
            : null

          return (
            <div
              key={cat.category}
              className="bg-white rounded-2xl px-4 py-3 shadow-sm flex items-center gap-3"
              style={{ borderLeft: `4px solid ${color}` }}
            >
              <span className="text-xl">{CATEGORY_EMOJIS[cat.category as ExpenseCategory] ?? '📦'}</span>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-900 truncate">
                    {CATEGORY_LABELS[cat.category as ExpenseCategory] ?? cat.category}
                  </span>
                  <span className="text-sm font-semibold text-gray-900 ml-2 flex-shrink-0">
                    {formatCents(cat.totalCents)}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, cat.pctOfBudget ?? cat.pctOfTotal)}%`,
                        backgroundColor: budgetStatus === 'over' ? '#EF4444' : budgetStatus === 'warning' ? '#F59E0B' : color,
                      }}
                    />
                  </div>
                  <span className="text-xs text-gray-400 flex-shrink-0">{cat.pctOfTotal.toFixed(0)}%</span>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function TrendChart({ dailyTrend }: { dailyTrend: Array<{ date: string; totalCents: number }> }) {
  const data = dailyTrend.map((d) => ({
    date: d.date.slice(8),
    amount: d.totalCents / 100,
  }))

  return (
    <div className="bg-white rounded-2xl p-5 mb-4 shadow-sm">
      <h3 className="text-sm font-semibold text-gray-700 mb-4">Daily Trend</h3>
      <ResponsiveContainer width="100%" height={120}>
        <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9CA3AF' }} tickLine={false} axisLine={false} interval={6} />
          <Tooltip
            formatter={(value: number) => [`$${value.toFixed(2)}`, 'Spent']}
            contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }}
          />
          <Bar dataKey="amount" fill="#7C3AED" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

function NudgeCards({ nudges }: { nudges: Array<{ id: string; message: string; triggerType: string }> }) {
  return (
    <div className="mb-4 space-y-2">
      <h3 className="text-sm font-semibold text-gray-700">Heads Up 👀</h3>
      {nudges.map((nudge) => (
        <div key={nudge.id} className="bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3 flex items-start gap-3">
          <span className="text-blue-500 mt-0.5">ℹ️</span>
          <p className="text-sm text-gray-700 flex-1">{nudge.message}</p>
        </div>
      ))}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      {[...Array(3)].map((_, i) => (
        <div key={i} className="bg-white rounded-2xl p-5 shadow-sm animate-pulse">
          <div className="h-6 bg-gray-100 rounded w-3/4 mb-3" />
          <div className="h-4 bg-gray-100 rounded w-1/2" />
        </div>
      ))}
    </div>
  )
}

function EmptyDashboard() {
  return (
    <div className="text-center py-16">
      <div className="text-6xl mb-4">✨</div>
      <h3 className="text-xl font-semibold text-gray-900 mb-2">Your spending story starts here</h3>
      <p className="text-gray-500 mb-6">Tap the + button to log your first expense</p>
    </div>
  )
}
