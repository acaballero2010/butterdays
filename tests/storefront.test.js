import test from 'node:test';
import assert from 'node:assert/strict';

import { getPickupTimes, PRESET_BOXES } from '../js/catalog.js';
import {
  storeConfig,
  resetStoreConfig,
  clampNumber,
  sanitizeImageUrl,
  validatePromoCode,
  getLiveCatalog
} from '../js/storeConfig.js';
import { state, MAX_SLOTS, calculatePricingBreakdown } from '../js/state.js';

test('sanitizeImageUrl allows safe https and local assets, blocks unsafe protocols', () => {
  assert.equal(sanitizeImageUrl('./assets/items/cinnamon-roll.png'), './assets/items/cinnamon-roll.png');
  assert.equal(sanitizeImageUrl('https://cdn.example.com/cookie.png'), 'https://cdn.example.com/cookie.png');
  assert.equal(sanitizeImageUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeImageUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeImageUrl('./assets/../../etc/passwd'), '');
});

test('clampNumber bounds values and handles NaN safely', () => {
  assert.equal(clampNumber(120, 0, 80, 10), 80);
  assert.equal(clampNumber(-5, 0, 80, 10), 0);
  assert.equal(clampNumber('not-a-number', 0, 80, 10), 10);
});

test('getPickupTimes respects store hours and skips full capacity slots', () => {
  const tenAm = new Date(2026, 10, 28, 10, 0, 0);
  const fullSlotLabel = 'Today · 10:30 AM';
  const slots = getPickupTimes({
    now: tenAm,
    openHour: 9,
    closeHour: 19,
    maxBoxesPerSlot: 2,
    existingOrders: [{ pickupLabel: fullSlotLabel }, { pickupLabel: fullSlotLabel }]
  });

  assert.equal(slots.length, 6);
  assert.equal(slots[0].label, 'Today · 11:00 AM');
  assert.equal(slots[0].remaining, 2);
});

test('validatePromoCode enforces minimum order and active state', () => {
  resetStoreConfig();
  const tooLow = validatePromoCode('SWEET15', 12);
  assert.equal(tooLow.valid, false);

  const validPct = validatePromoCode('sweet15', 20);
  assert.equal(validPct.valid, true);
  assert.equal(validPct.discount, 3);

  const validFixed = validatePromoCode('WELCOME2', 10);
  assert.equal(validFixed.valid, true);
  assert.equal(validFixed.discount, 2);
});

test('calculatePricingBreakdown stacks Sweet Club, 6-box bundle, and promo accurately', () => {
  resetStoreConfig();
  state.boxSlots = Array(MAX_SLOTS)
    .fill(null)
    .map((_, i) => ({ id: `c-${i}`, name: 'Cookie', price: 5.0, drizzles: [] }));
  state.user = { name: 'Camille Laurent', email: 'camille@butterdays.com' };
  state.appliedPromoCode = 'WELCOME2';
  state.redeemPoints = false;

  const pricing = calculatePricingBreakdown();
  assert.equal(pricing.subtotal, 30);
  assert.equal(pricing.memberDiscount, 3); // 10% of 30
  assert.equal(pricing.bundleDiscount, 1.35); // 5% of (30 - 3)
  assert.equal(pricing.promoDiscount, 2); // $2 off
  assert.equal(pricing.total, 23.65);

  // Clean up test state
  state.boxSlots = Array(MAX_SLOTS).fill(null);
  state.user = null;
  state.appliedPromoCode = null;
});

test('PRESET_BOXES map to valid 6-slot catalog treats with tasting notes and allergens', () => {
  resetStoreConfig();
  const catalog = getLiveCatalog();
  assert.equal(PRESET_BOXES.length, 3);
  for (const preset of PRESET_BOXES) {
    assert.equal(preset.itemIds.length, 6);
    for (const id of preset.itemIds) {
      const item = catalog.find((c) => c.id === id);
      assert.ok(item, `Preset item ${id} must exist in catalog`);
      assert.ok(item.tastingNote && item.tastingNote.length > 10);
      assert.ok(Array.isArray(item.allergens) && item.allergens.length > 0);
    }
  }
});
