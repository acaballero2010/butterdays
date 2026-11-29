import {
  storeConfig,
  getLiveCatalog,
  getLiveSauces,
  validatePromoCode,
  getCustomerByEmail
} from './storeConfig.js';

export const MAX_SLOTS = 6;
const STORAGE_KEY = 'butterdays_storefront_v1';

export const state = {
  activeView: 'home', // 'home' | 'shop' | 'orders' | 'admin'
  caseFilter: 'all',  // 'all' | 'pastry' | 'cookie'
  casePage: 0,
  boxSlots: Array(MAX_SLOTS).fill(null),
  pendingSlots: new Set(),
  appliedPromoCode: null,
  redeemPoints: false,
  displayedTotal: 0,
  isPouring: false,
  user: null,
  orders: []
};

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getFilledCount() {
  return state.boxSlots.filter(Boolean).length;
}

export function calculateSubtotal() {
  return state.boxSlots.reduce((acc, item) => {
    if (!item) return acc;
    const drizzleCost = (item.drizzles || []).reduce((sum, d) => sum + d.price, 0);
    return acc + item.price + drizzleCost;
  }, 0);
}

export function calculatePricingBreakdown() {
  const subtotal = calculateSubtotal();
  const count = getFilledCount();
  const loyalty = storeConfig.loyalty;

  let memberDiscount = 0;
  if (state.user && loyalty.enabled && loyalty.memberDiscountPct > 0) {
    memberDiscount = subtotal * (loyalty.memberDiscountPct / 100);
  }

  let bundleDiscount = 0;
  if (count === MAX_SLOTS && loyalty.fullBoxBundlePct > 0) {
    bundleDiscount = (subtotal - memberDiscount) * (loyalty.fullBoxBundlePct / 100);
  }

  let promoDiscount = 0;
  let activePromo = null;
  if (state.appliedPromoCode) {
    const res = validatePromoCode(state.appliedPromoCode, subtotal);
    if (res.valid) {
      promoDiscount = res.discount;
      activePromo = res.promo;
    }
  }

  let pointsDiscount = 0;
  let pointsRedeemed = 0;
  if (state.redeemPoints && state.user && loyalty.enabled) {
    const cust = getCustomerByEmail(state.user.email);
    const threshold = loyalty.rewardThresholdPts || 150;
    if (cust && cust.points >= threshold) {
      pointsDiscount = loyalty.rewardValue || 5.0;
      pointsRedeemed = threshold;
    }
  }

  const rawTotal = subtotal - memberDiscount - bundleDiscount - promoDiscount - pointsDiscount;
  const total = Math.max(0, Number(rawTotal.toFixed(2)));

  return {
    subtotal,
    memberDiscount,
    bundleDiscount,
    promoDiscount,
    activePromo,
    pointsDiscount,
    pointsRedeemed,
    total
  };
}

export function calculateTotal() {
  return calculatePricingBreakdown().total;
}

export function getFilteredCatalog() {
  const catalog = getLiveCatalog();
  if (state.caseFilter === 'all') return catalog;
  return catalog.filter((p) => p.category === state.caseFilter);
}

export function saveState() {
  try {
    const payload = {
      user: state.user,
      boxSlots: state.boxSlots.map((slot) =>
        slot
          ? {
              id: slot.id,
              drizzleIds: (slot.drizzles || []).map((d) => d.id)
            }
          : null
      ),
      orders: state.orders.map((order) => ({
        id: order.id,
        pickupLabel: order.pickupLabel,
        total: order.total,
        customerName: order.customerName,
        customerEmail: order.customerEmail || '',
        promoCode: order.promoCode || '',
        giftNote: order.giftNote || '',
        stage: order.stage,
        createdAt: order.createdAt,
        items: order.items.map((it) => ({
          id: it.id,
          name: it.name,
          drizzleIds: (it.drizzles || []).map((d) => d.id)
        }))
      }))
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function hydrateDrizzles(drizzleIds = []) {
  const sauces = getLiveSauces();
  return drizzleIds
    .map((id) => sauces.find((s) => s.id === id))
    .filter(Boolean)
    .map((sauce) => ({
      id: sauce.id,
      name: sauce.name,
      shortName: sauce.shortName,
      price: sauce.price,
      drizzleColor: sauce.drizzleColor,
      drizzleStroke: sauce.drizzleStroke,
      dotColor: sauce.dotColor
    }));
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    const catalog = getLiveCatalog();

    if (saved.user && saved.user.email) {
      state.user = saved.user;
    }

    if (Array.isArray(saved.boxSlots)) {
      state.boxSlots = Array(MAX_SLOTS)
        .fill(null)
        .map((_, idx) => {
          const entry = saved.boxSlots[idx];
          if (!entry || !entry.id) return null;
          const pastry = catalog.find((p) => p.id === entry.id);
          if (!pastry) return null;
          return {
            ...pastry,
            drizzles: hydrateDrizzles(entry.drizzleIds)
          };
        });
    }

    if (Array.isArray(saved.orders)) {
      state.orders = saved.orders.map((order) => ({
        ...order,
        items: (order.items || []).map((it) => {
          const pastry = catalog.find((p) => p.id === it.id);
          return {
            id: it.id,
            name: it.name || pastry?.name || 'Bakery Treat',
            svg: pastry?.svg || '',
            drizzles: hydrateDrizzles(it.drizzleIds)
          };
        })
      }));
    }
  } catch {
    // Ignore malformed localStorage entries
  }
}
