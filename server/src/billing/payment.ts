import type { Tier } from '../domain/plans.js'

/** Payment provider interface (D9). Razorpay is the intended implementation; not integrated yet. */
export interface PaymentProvider {
  name: string
  createCheckout(input: { userId: string; product: 'proMonthly' | 'proYearly' | 'placementPass' | 'pack-5' | 'pack-15' }): Promise<{ checkoutUrl: string; orderId: string }>
  verifyWebhook(rawBody: string, signature: string): Promise<{ userId: string; tier: Tier; periodEnd: Date } | null>
}
