import type { Bubble, ChartItem } from '@/ui'

/* Dark screen: the day, as it happens. */
export const GOAL = { reached: 86, forecast: 97 }
export const SCALES = [
  { label: 'Conversion', value: 3.8, max: 6, format: (v: number) => `${v.toFixed(1)}%` },
  { label: 'Customer score', value: 68, max: 100, format: (v: number) => String(Math.round(v)) },
  { label: 'Reply time', value: 14, max: 40, format: (v: number) => `${Math.round(v)} min` },
]
export const REVENUE_TODAY = [4, 6, 9, 14, 20, 27, 31, 30, 36, 44, 49, 47, 56, 66, 72, 84]
export const REVENUE_YESTERDAY = [5, 8, 10, 13, 17, 22, 27, 29, 33, 38, 41, 44, 47, 55, 60, 63]
export const PAYOUTS = [22, 31, 27, 38, 34, 45, 52]
/** Orders per hour, from midnight. */
export const ORDERS_BY_HOUR = [6, 4, 3, 2, 2, 4, 9, 18, 31, 44, 52, 58, 63, 55, 57, 66, 61, 54, 60, 71, 64, 42, 24, 12]
export const TARGETS: ChartItem[] = [{ label: 'Sales', value: 86 }, { label: 'Retention', value: 72 }, { label: 'Reviews', value: 94 }]

/* Light screen: the business, by period. Sales in thousands of dollars. */
export type Period = 'week' | 'month' | 'year'
const sales = (labels: string, values: number[]) => labels.split(' ').map((label, i) => ({ label, value: values[i] }))
export const PERIODS: Record<Period, { revenue: number; orders: number; average: number; filled: number; best: number; step: number; sales: { label: string; value: number }[] }> = {
  week: { revenue: 77_600, orders: 1140, average: 68, filled: 0.72, best: 5, step: 5, sales: sales('Mon Tue Wed Thu Fri Sat Sun', [7.6, 12.4, 13.1, 8.4, 11.2, 15.6, 9.3]) },
  month: { revenue: 277_000, orders: 4020, average: 69, filled: 0.81, best: 3, step: 25, sales: sales('W1 W2 W3 W4', [58, 71, 66, 82]) },
  year: { revenue: 2_655_000, orders: 39_800, average: 67, filled: 0.9, best: 9, step: 100, sales: sales('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov', [190, 204, 221, 214, 238, 251, 246, 263, 270, 281, 277]) },
}
export const AVERAGE_TREND = [9, 13, 11, 18, 16, 22, 20, 27]
export const CHANNELS: ChartItem[] = [{ label: 'Online store', value: 44 }, { label: 'Marketplace', value: 26 }, { label: 'Retail', value: 18 }, { label: 'Partners', value: 12 }]
export const HEALTH = { axes: ['Traffic', 'Conversion', 'Basket', 'Loyalty', 'Speed'], now: [88, 64, 79, 58, 92], before: [70, 72, 60, 66, 71] }
/** Spend and revenue in thousands of dollars. */
export const CAMPAIGNS: Bubble[] = [
  { label: 'Search', x: 9, y: 38, size: 30, color: 'var(--c1)' },
  { label: 'Shopping', x: 17, y: 44, size: 36, color: 'var(--c1)' },
  { label: 'Email', x: 4, y: 17, size: 20, color: 'var(--c4)' },
  { label: 'Creators', x: 22, y: 31, size: 27, color: 'var(--c2)' },
  { label: 'Reels', x: 18, y: 10, size: 22, color: 'var(--c2)' },
  { label: 'Referral', x: 12, y: 22, size: 24, color: 'var(--c3)' },
]
