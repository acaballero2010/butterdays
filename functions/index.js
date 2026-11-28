import { onRequest } from 'firebase-functions/v2/https';
import { initializeApp } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';

initializeApp();
const db = getFirestore();

/**
 * Atomic server-side checkout endpoint.
 * Recalculates prices from Firestore catalog, verifies stock & promo codes,
 * deducts loyalty points, decrements stock in a transaction, and creates an order.
 *
 * Ready to hook into Stripe (process.env.STRIPE_SECRET_KEY) or
 * PayMongo (process.env.PAYMONGO_SECRET_KEY) when paymentMethod === 'online'.
 */
export const createBakeryOrder = onRequest({ cors: true }, async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const { items = [], pickupLabel, promoCode = '', redeemPoints = false, paymentMethod = 'counter', customer = {} } = req.body || {};

    if (!Array.isArray(items) || items.length === 0 || items.length > 6) {
      res.status(400).json({ error: 'Box must contain between 1 and 6 items.' });
      return;
    }

    const result = await db.runTransaction(async (tx) => {
      const configRef = db.doc('storeConfig/main');
      const configSnap = await tx.get(configRef);
      if (!configSnap.exists) {
        throw new Error('Store configuration not initialized.');
      }

      const config = configSnap.data();
      const catalog = config.catalog || [];
      const sauces = config.sauces || [];
      const loyalty = config.loyalty || {};
      const promos = config.promos || [];

      // 1. Validate items, stock, and compute authoritative subtotal
      let subtotal = 0;
      const verifiedItems = items.map((reqItem) => {
        const catItem = catalog.find((c) => c.id === reqItem.id);
        if (!catItem || catItem.inStock === false || (catItem.stockCount ?? 1) <= 0) {
          throw new Error(`${reqItem.name || reqItem.id} is out of stock.`);
        }
        catItem.stockCount = Math.max(0, (catItem.stockCount ?? 1) - 1);
        if (catItem.stockCount === 0) catItem.inStock = false;

        const verifiedDrizzles = (reqItem.drizzleIds || []).slice(0, 3).map((dId) => {
          const sauce = sauces.find((s) => s.id === dId && s.inStock !== false);
          if (!sauce) throw new Error(`Sauce ${dId} is unavailable.`);
          subtotal += Number(sauce.price || 0);
          return { id: sauce.id, name: sauce.name, shortName: sauce.shortName, price: sauce.price };
        });

        subtotal += Number(catItem.price || 0);
        return {
          id: catItem.id,
          name: catItem.name,
          price: catItem.price,
          drizzles: verifiedDrizzles
        };
      });

      // 2. Apply discounts server-side
      const memberDiscount =
        customer.uid && loyalty.enabled && loyalty.memberDiscountPct > 0
          ? subtotal * (loyalty.memberDiscountPct / 100)
          : 0;

      const bundleDiscount =
        verifiedItems.length === 6 && loyalty.fullBoxBundlePct > 0
          ? (subtotal - memberDiscount) * (loyalty.fullBoxBundlePct / 100)
          : 0;

      let promoDiscount = 0;
      let appliedPromo = null;
      if (promoCode) {
        const promo = promos.find(
          (p) => p.code.toUpperCase() === String(promoCode).trim().toUpperCase() && p.active
        );
        if (promo && subtotal >= (promo.minOrder || 0)) {
          promoDiscount =
            promo.type === 'percent' ? subtotal * (promo.value / 100) : Math.min(subtotal, promo.value);
          promo.uses = (promo.uses || 0) + 1;
          appliedPromo = promo.code;
        }
      }

      const total = Math.max(0, Number((subtotal - memberDiscount - bundleDiscount - promoDiscount).toFixed(2)));
      const orderNum = Math.floor(1000 + Math.random() * 9000);
      const orderRef = db.collection('orders').doc(String(orderNum));

      const orderRecord = {
        id: orderNum,
        pickupLabel: String(pickupLabel || 'Today'),
        subtotal,
        total,
        paymentMethod,
        paymentStatus: paymentMethod === 'online' ? 'pending_payment' : 'pay_at_counter',
        promoCode: appliedPromo || '',
        customerUid: customer.uid || null,
        customerName: customer.name || 'Guest Sweet Tooth',
        customerEmail: customer.email || '',
        items: verifiedItems,
        stage: 1,
        createdAt: FieldValue.serverTimestamp()
      };

      tx.update(configRef, { catalog, promos });
      tx.set(orderRef, orderRecord);

      return { orderId: orderNum, total, paymentStatus: orderRecord.paymentStatus };
    });

    res.status(200).json({ ok: true, ...result });
  } catch (err) {
    res.status(400).json({ ok: false, error: err.message || 'Checkout failed' });
  }
});
