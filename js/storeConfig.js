import { PASTRIES, SAUCES } from './catalog.js';
import { buildBakerySprites } from './sprites.js';
import { isFirebaseConfigured, pushCloudStoreConfig } from './firebase.js';

const ADMIN_STORAGE_KEY = 'butterdays_admin_config_v1';

function buildDefaultCatalog() {
  return PASTRIES.map((p, idx) => ({
    id: p.id,
    name: p.name,
    price: p.price,
    category: p.category,
    tastingNote: p.tastingNote || '',
    allergens: p.allergens || ['Wheat', 'Dairy', 'Eggs'],
    imageUrl: `./assets/items/${p.id}.png`,
    inStock: true,
    stockCount: 24,
    seed: (idx + 1) * 137
  }));
}

function buildDefaultSauces() {
  return SAUCES.map((s) => ({
    id: s.id,
    name: s.name,
    shortName: s.shortName,
    price: s.price,
    inStock: true
  }));
}

function buildDefaultState() {
  return {
    store: {
      shopName: 'Butter Days',
      tagline: 'Small-Batch Parisian & NY Bakery · Baked Warm Hourly',
      currencySymbol: '$',
      openHour: 9,
      closeHour: 19,
      maxBoxesPerSlot: 6,
      announcement: ''
    },
    loyalty: {
      enabled: true,
      memberDiscountPct: 10,
      pointsPerDollar: 10,
      rewardThresholdPts: 150,
      rewardValue: 5.0,
      fullBoxBundlePct: 5
    },
    promos: [
      {
        code: 'SWEET15',
        type: 'percent',
        value: 15,
        minOrder: 20,
        active: true,
        uses: 4,
        description: '15% off orders $20 or more'
      },
      {
        code: 'WELCOME2',
        type: 'fixed',
        value: 2,
        minOrder: 0,
        active: true,
        uses: 11,
        description: '$2.00 off your bakery box'
      }
    ],
    catalog: buildDefaultCatalog(),
    sauces: buildDefaultSauces(),
    customers: [
      {
        id: 'cust-1',
        name: 'Camille Laurent',
        email: 'camille@butterdays.com',
        phone: '+63 917 555 0192',
        points: 240,
        totalSpend: 68.5,
        orderCount: 3,
        lastOrderAt: 'Today · 10:30 AM',
        favorites: ['Cinnamon Roll', 'Classic OG Cookie'],
        tags: ['Sweet Club', 'VIP'],
        notes: 'Loves extra cream cheese glaze on cinnamon rolls.'
      },
      {
        id: 'cust-2',
        name: 'Mateo Rivera',
        email: 'mateo.r@example.com',
        phone: '+63 917 555 0144',
        points: 110,
        totalSpend: 31.25,
        orderCount: 1,
        lastOrderAt: 'Yesterday · 2:00 PM',
        favorites: ['Blackout Fudge', 'Pistachio cream'],
        tags: ['Sweet Club'],
        notes: 'Prefers afternoon pickup.'
      }
    ]
  };
}

export let storeConfig = buildDefaultState();

export function loadStoreConfig() {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    const defaults = buildDefaultState();
    storeConfig = {
      store: { ...defaults.store, ...(saved.store || {}) },
      loyalty: { ...defaults.loyalty, ...(saved.loyalty || {}) },
      promos: Array.isArray(saved.promos) ? saved.promos : defaults.promos,
      catalog: Array.isArray(saved.catalog) && saved.catalog.length > 0 ? saved.catalog : defaults.catalog,
      sauces: Array.isArray(saved.sauces) && saved.sauces.length > 0 ? saved.sauces : defaults.sauces,
      customers: Array.isArray(saved.customers) ? saved.customers : defaults.customers
    };
  } catch {
    storeConfig = buildDefaultState();
  }
}

export function saveStoreConfig() {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(storeConfig));
    }
    if (isFirebaseConfigured) {
      pushCloudStoreConfig(storeConfig);
    }
  } catch {
    // Ignore quota errors
  }
}

export function resetStoreConfig() {
  storeConfig = buildDefaultState();
  saveStoreConfig();
}

export function clampNumber(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

/**
 * Only allows safe https://, http://localhost, or relative ./assets/ image URLs.
 */
export function sanitizeImageUrl(rawUrl) {
  const url = String(rawUrl || '').trim();
  if (!url) return '';
  if (url.startsWith('./assets/') && !url.includes('..')) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || (parsed.protocol === 'http:' && parsed.hostname === 'localhost')) {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

function escapeAttr(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function formatMoney(amount) {
  const sym = storeConfig.store.currencySymbol || '$';
  return `${sym}${Number(amount || 0).toFixed(2)}`;
}

// Cache generated sprite markup per catalog item
const spriteCache = new Map();

function buildCustomItemSprites(item) {
  const safeCustomUrl = sanitizeImageUrl(item.imageUrl);
  const cacheKey = `${item.id}|${item.name}|${safeCustomUrl}`;
  if (spriteCache.has(cacheKey)) return spriteCache.get(cacheKey);

  const base = PASTRIES.find((p) => p.id === item.id);
  const safeName = escapeAttr(item.name);
  const safeSeed = clampNumber(item.seed, 1, 999999, 137);

  let sprites;
  if (safeCustomUrl && (!base || safeCustomUrl !== `./assets/items/${item.id}.png`)) {
    const escapedUrl = escapeAttr(safeCustomUrl);
    sprites = {
      shelfSvg: `
        <div class="relative w-full h-full flex items-end justify-center pointer-events-none">
          <div class="w-[78%] h-3.5 rounded-full bg-[#3a160c]/32 blur-[3px] absolute bottom-0.5"></div>
          <img src="${escapedUrl}" alt="${safeName}" draggable="false" decoding="async" onerror="window.__butterdaysFallback && window.__butterdaysFallback(this, 'classic-og', ${safeSeed})" class="w-[92%] h-[96%] object-contain drop-shadow-[0_8px_9px_rgba(58,22,12,0.38)] relative z-10"/>
        </div>
      `,
      boxSvg: `
        <img src="${escapedUrl}" alt="${safeName}" draggable="false" decoding="async" onerror="window.__butterdaysFallback && window.__butterdaysFallback(this, 'classic-og', ${safeSeed})" class="w-full h-full object-contain drop-shadow-[0_7px_9px_rgba(58,22,12,0.36)] pointer-events-none select-none"/>
      `
    };
  } else if (base) {
    sprites = { shelfSvg: base.shelfSvg, boxSvg: base.svg };
  } else {
    sprites = buildBakerySprites('classic-og', item.name, safeSeed);
  }

  spriteCache.set(cacheKey, sprites);
  return sprites;
}

export function getLiveCatalog() {
  return storeConfig.catalog.map((item) => {
    const base = PASTRIES.find((p) => p.id === item.id);
    const sprites = buildCustomItemSprites(item);
    return {
      ...item,
      tastingNote: item.tastingNote || base?.tastingNote || 'Freshly baked in small batches every hour.',
      allergens: Array.isArray(item.allergens) && item.allergens.length > 0
        ? item.allergens
        : base?.allergens || ['Wheat', 'Dairy', 'Eggs'],
      shelfSvg: sprites.shelfSvg,
      svg: sprites.boxSvg
    };
  });
}

export function getLiveSauces() {
  return storeConfig.sauces.map((s) => {
    const base = SAUCES.find((orig) => orig.id === s.id) || SAUCES[0];
    return {
      ...base,
      ...s
    };
  });
}

export function validatePromoCode(rawCode, subtotal) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { valid: false, message: 'Enter a promo code.' };
  const promo = storeConfig.promos.find((p) => p.code.toUpperCase() === code);
  if (!promo) return { valid: false, message: `Promo "${code}" not found.` };
  if (!promo.active) return { valid: false, message: `Promo "${code}" is currently paused.` };
  if (subtotal < (promo.minOrder || 0)) {
    return {
      valid: false,
      message: `"${code}" requires a minimum order of ${formatMoney(promo.minOrder)}.`
    };
  }
  const discount =
    promo.type === 'percent'
      ? subtotal * (promo.value / 100)
      : Math.min(subtotal, promo.value);
  return { valid: true, promo, discount };
}

export function getCustomerTier(points = 0) {
  if (points >= 300) return 'VIP Gold';
  if (points >= 150) return 'Rose Gold';
  return 'Rose Member';
}

export function upsertCustomer(userInfo, orderSummary = null) {
  if (!userInfo || !userInfo.email) return null;
  const emailLower = userInfo.email.trim().toLowerCase();
  let customer = storeConfig.customers.find((c) => c.email.toLowerCase() === emailLower);

  if (!customer) {
    customer = {
      id: `cust-${Date.now()}`,
      name: userInfo.name || emailLower.split('@')[0],
      email: userInfo.email.trim(),
      phone: userInfo.phone || '',
      points: 25, // Welcome bonus
      totalSpend: 0,
      orderCount: 0,
      lastOrderAt: 'Just joined',
      favorites: [],
      tags: ['Sweet Club'],
      notes: ''
    };
    storeConfig.customers.unshift(customer);
  } else {
    if (userInfo.name) customer.name = userInfo.name;
    if (userInfo.phone) customer.phone = userInfo.phone;
  }

  if (orderSummary) {
    const ptsEarned = Math.round(
      (orderSummary.total || 0) * (storeConfig.loyalty.pointsPerDollar || 10)
    );
    const ptsRedeemed = orderSummary.pointsRedeemed || 0;
    customer.points = Math.max(0, (customer.points || 0) - ptsRedeemed + ptsEarned);
    customer.totalSpend = Number(((customer.totalSpend || 0) + (orderSummary.total || 0)).toFixed(2));
    customer.orderCount = (customer.orderCount || 0) + 1;
    customer.lastOrderAt = orderSummary.pickupLabel || 'Today';

    const itemNames = (orderSummary.items || []).map((i) => i.name);
    const mergedFavs = Array.from(new Set([...itemNames, ...(customer.favorites || [])])).slice(0, 4);
    customer.favorites = mergedFavs;

    if (customer.points >= 300 && !customer.tags.includes('VIP')) {
      customer.tags.push('VIP');
    }
  }

  saveStoreConfig();
  return customer;
}

export function getCustomerByEmail(email) {
  if (!email) return null;
  const emailLower = email.trim().toLowerCase();
  return storeConfig.customers.find((c) => c.email.toLowerCase() === emailLower) || null;
}

export function decrementCatalogStock(items = []) {
  items.forEach((it) => {
    const entry = storeConfig.catalog.find((c) => c.id === it.id);
    if (!entry) return;
    if (typeof entry.stockCount === 'number' && entry.stockCount > 0) {
      entry.stockCount -= 1;
      if (entry.stockCount === 0) entry.inStock = false;
    }
  });
  saveStoreConfig();
}
