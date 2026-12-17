import { maskCardNumber, onlyDigits } from '@/ui'
import { sampleNumber } from '../wallet/mocks'
import { INITIAL_USERS, PLANS, type PlanKey } from '../settings/mocks'

export type OrderItem = { id: 'plan' | 'agent' | 'messages'; name: string; detail: string; price: number; qty: number }

export const planFrom = (raw: string | null): PlanKey => PLANS.find((p) => p.key === raw)?.key ?? 'Business'

export const orderFor = (plan: PlanKey): OrderItem[] => [
  { id: 'plan', name: `${plan} plan`, detail: 'per seat/month', price: PLANS.find((p) => p.key === plan)!.price, qty: INITIAL_USERS.filter((u) => u.status === 'Active').length },
  { id: 'agent', name: 'Extra AI agent', detail: 'per agent/month', price: 59, qty: 1 },
  { id: 'messages', name: 'Conversation pack', detail: 'per 5k/month', price: 79, qty: 1 },
]

/** Demo coupon. */
export const COUPON = { code: 'GLASS10', rate: 0.1 }

/** First digits of a Mastercard Black with zeros after them, to show the identification. */
export const TEST_CARD = { number: maskCardNumber(sampleNumber('520048')), expiry: '12/30', cvv: '123' }
/** Public test number: simulates a decline. Any other valid number is approved. */
export const DECLINED_NUMBER = '4000000000000002'

/**
 * Mock billing: nothing leaves the browser.
 * In production, use your payment provider's fields or token: the card number and CVV must not go through your server.
 */
export function charge(number: string): Promise<{ ok: true; receipt: string } | { ok: false }> {
  return new Promise((resolve) =>
    setTimeout(
      () => resolve(onlyDigits(number) === DECLINED_NUMBER ? { ok: false } : { ok: true, receipt: `GL-${Math.floor(100000 + Math.random() * 900000)}` }),
      2700,
    ),
  )
}
