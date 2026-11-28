const env = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
const CHECKOUT_API_URL = env.VITE_CHECKOUT_API_URL || '';

/**
 * Submits a bakery box order.
 * - When VITE_CHECKOUT_API_URL is set, calls the atomic server-side Cloud Function
 *   (which verifies prices/stock and creates Stripe/PayMongo payment intents).
 * - Otherwise completes locally in demo mode.
 */
export async function submitCheckoutOrder(payload) {
  if (CHECKOUT_API_URL) {
    const response = await fetch(CHECKOUT_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.error || 'Server checkout failed.');
    }
    return {
      mode: 'cloud',
      orderId: data.orderId,
      total: data.total,
      paymentStatus: data.paymentStatus,
      checkoutUrl: data.checkoutUrl || null
    };
  }

  return {
    mode: 'local',
    orderId: Math.floor(1000 + Math.random() * 9000),
    total: payload.clientTotal,
    paymentStatus: payload.paymentMethod === 'online' ? 'paid_demo' : 'pay_at_counter',
    checkoutUrl: null
  };
}
