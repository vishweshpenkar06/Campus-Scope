export interface PaymentProvider {
  createOrder(input: {
    amountPaisa: number
    currency: string
    purpose: string
  }): Promise<{ providerOrderId: string }>
}

export function isPaymentConfigured(): boolean {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
}

export class RazorpayProvider implements PaymentProvider {
  constructor(
    private readonly keyId: string,
    private readonly keySecret: string,
  ) {}

  async createOrder(input: {
    amountPaisa: number
    currency: string
    purpose: string
  }): Promise<{ providerOrderId: string }> {
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        authorization: `Basic ${Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64')}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        amount: input.amountPaisa,
        currency: input.currency,
        receipt: input.purpose.slice(0, 40),
        payment_capture: 1,
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!response.ok) throw new Error('Razorpay order creation failed')
    const body = (await response.json().catch(() => null)) as { id?: string } | null
    if (!body?.id) throw new Error('Razorpay order creation failed')
    return { providerOrderId: body.id }
  }
}

export function getPaymentProvider(): PaymentProvider {
  const keyId = process.env.RAZORPAY_KEY_ID
  const keySecret = process.env.RAZORPAY_KEY_SECRET
  if (!keyId || !keySecret) {
    throw new Error('Payments are not configured: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are required')
  }
  return new RazorpayProvider(keyId, keySecret)
}
