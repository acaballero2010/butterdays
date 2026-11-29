import { getPickupTimes } from './catalog.js';
import { submitCheckoutOrder } from './payments.js';
import { saveOrderToCloud } from './firebase.js';
import {
  storeConfig,
  formatMoney,
  validatePromoCode,
  getCustomerByEmail,
  upsertCustomer,
  decrementCatalogStock,
  saveStoreConfig
} from './storeConfig.js';
import { renderDrizzleOverlaySVG } from './sprites.js';
import { sound } from './sound.js';
import {
  state,
  MAX_SLOTS,
  getFilledCount,
  calculatePricingBreakdown,
  saveState,
  escapeHtml
} from './state.js';
import {
  removeItemFromBox,
  renderBoxSlots,
  renderDisplayCaseShelf,
  spawnSparkles,
  updateOrdersBadge,
  updateTotalsAndUI,
  switchStorefrontView
} from './ui.js';

let pickupTimes = getPickupTimes();
let selectedTimeIndex = 0;
let selectedPaymentMethod = 'counter'; // 'counter' | 'online'
let isSubmittingOrder = false;

function refreshAvailablePickupTimes() {
  pickupTimes = getPickupTimes({
    openHour: storeConfig.store.openHour,
    closeHour: storeConfig.store.closeHour,
    maxBoxesPerSlot: storeConfig.store.maxBoxesPerSlot,
    existingOrders: state.orders
  });
  if (pickupTimes.length === 0) {
    pickupTimes = getPickupTimes();
  }
  selectedTimeIndex = 0;
}

function updateFlipClockDisplay() {
  const slot = pickupTimes[selectedTimeIndex] || pickupTimes[0];
  document.getElementById('flip-clock-time').textContent = slot.time;
  document.getElementById('flip-clock-ampm').textContent = slot.ampm;
  const spotsSuffix =
    typeof slot.remaining === 'number' && slot.remaining <= 2
      ? ` · ${slot.remaining} ${slot.remaining === 1 ? 'spot' : 'spots'} left`
      : '';
  document.getElementById('pickup-label-text').textContent = `${slot.label}${spotsSuffix}`;
}

function renderEditorialCheckoutItems() {
  const receiptItemsEl = document.getElementById('receipt-items');
  const receiptTotalAmountEl = document.getElementById('receipt-total-amount');
  const discountRowEl = document.getElementById('receipt-discount-row');
  const redeemRowEl = document.getElementById('redeem-points-row');
  const redeemLabelEl = document.getElementById('redeem-points-label');
  const redeemCheckbox = document.getElementById('redeem-points-checkbox');

  const filledEntries = state.boxSlots
    .map((item, slotIdx) => (item ? { item, slotIdx } : null))
    .filter(Boolean);

  if (filledEntries.length === 0) {
    receiptItemsEl.innerHTML = `
      <div class="py-6 text-center text-xs text-[#8d6473]">
        Your pink box is empty — close to add pastries!
      </div>
    `;
    discountRowEl.classList.add('hidden');
    if (redeemRowEl) redeemRowEl.classList.add('hidden');
    receiptTotalAmountEl.textContent = formatMoney(0);
    return;
  }

  receiptItemsEl.innerHTML = filledEntries
    .map(({ item, slotIdx }) => {
      const drizzleCost = (item.drizzles || []).reduce((sum, d) => sum + d.price, 0);
      const lineTotal = (item.price || 0) + drizzleCost;
      const subtitle =
        item.drizzles && item.drizzles.length > 0
          ? item.drizzles.map((d) => d.name || d.shortName).join(' · ')
          : '';

      return `
        <div class="py-2 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 rounded-full bg-white/85 border border-[#e6c5d4] flex items-center justify-center p-1 relative shrink-0 shadow-sm">
              ${item.svg}
              ${renderDrizzleOverlaySVG(item.drizzles, false)}
            </div>
            <div class="min-w-0 leading-tight">
              <div class="text-xs sm:text-sm font-semibold text-[#3d1f26] truncate">
                ${escapeHtml(item.name)}
              </div>
              ${
                subtitle
                  ? `<div class="text-[11px] text-[#7e5564] truncate mt-0.5">${escapeHtml(subtitle)}</div>`
                  : ''
              }
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <span class="font-mono-reg text-xs sm:text-sm font-semibold text-[#4b2730]">
              ${formatMoney(lineTotal)}
            </span>
            <button
              type="button"
              data-checkout-remove="${slotIdx}"
              aria-label="Remove ${escapeHtml(item.name)}"
              class="w-6 h-6 rounded-full bg-[#e5cde0] hover:bg-[#d5b3ce] text-[#5b313a] text-xs font-bold flex items-center justify-center transition active:scale-90 cursor-pointer"
              title="Remove from box"
            >
              ×
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  receiptItemsEl.querySelectorAll('[data-checkout-remove]').forEach((btn) => {
    btn.addEventListener('click', () => {
      removeItemFromBox(Number(btn.dataset.checkoutRemove));
      renderEditorialCheckoutItems();
      if (getFilledCount() === 0) {
        setTimeout(() => closeEditorialCheckoutModal(), 250);
      }
    });
  });

  // Loyalty points redemption option
  const crmCustomer = state.user ? getCustomerByEmail(state.user.email) : null;
  const threshold = storeConfig.loyalty.rewardThresholdPts || 150;
  const rewardVal = storeConfig.loyalty.rewardValue || 5;
  if (redeemRowEl && redeemLabelEl && redeemCheckbox) {
    if (storeConfig.loyalty.enabled && crmCustomer && crmCustomer.points >= threshold) {
      redeemRowEl.classList.remove('hidden');
      redeemLabelEl.textContent = `Redeem ${threshold} pts for -${formatMoney(rewardVal)} (${crmCustomer.points} pts available)`;
      redeemCheckbox.checked = state.redeemPoints;
    } else {
      redeemRowEl.classList.add('hidden');
      state.redeemPoints = false;
      redeemCheckbox.checked = false;
    }
  }

  // Render dynamic discount breakdown
  const pricing = calculatePricingBreakdown();
  const discountLines = [];

  if (pricing.memberDiscount > 0) {
    discountLines.push(`
      <div class="flex items-center justify-between text-[#9e4f65] font-semibold">
        <span>Sweet Club (-${storeConfig.loyalty.memberDiscountPct}%)</span>
        <span class="font-mono-reg">-${formatMoney(pricing.memberDiscount)}</span>
      </div>
    `);
  }
  if (pricing.bundleDiscount > 0) {
    discountLines.push(`
      <div class="flex items-center justify-between text-[#9e4f65] font-semibold">
        <span>Full 6-Box Bundle (-${storeConfig.loyalty.fullBoxBundlePct}%)</span>
        <span class="font-mono-reg">-${formatMoney(pricing.bundleDiscount)}</span>
      </div>
    `);
  }
  if (pricing.promoDiscount > 0 && pricing.activePromo) {
    discountLines.push(`
      <div class="flex items-center justify-between text-[#9e4f65] font-semibold">
        <span>Promo (${escapeHtml(pricing.activePromo.code)})</span>
        <span class="font-mono-reg">-${formatMoney(pricing.promoDiscount)}</span>
      </div>
    `);
  }
  if (pricing.pointsDiscount > 0) {
    discountLines.push(`
      <div class="flex items-center justify-between text-[#9e4f65] font-semibold">
        <span>Loyalty Reward (${pricing.pointsRedeemed} pts)</span>
        <span class="font-mono-reg">-${formatMoney(pricing.pointsDiscount)}</span>
      </div>
    `);
  }

  if (discountLines.length > 0) {
    discountRowEl.classList.remove('hidden');
    discountRowEl.innerHTML = `
      <div class="flex items-center justify-between">
        <span>Subtotal</span>
        <span class="font-mono-reg">${formatMoney(pricing.subtotal)}</span>
      </div>
      ${discountLines.join('')}
    `;
  } else {
    discountRowEl.classList.add('hidden');
  }

  receiptTotalAmountEl.textContent = formatMoney(pricing.total);
}

function resetSlideToOrder() {
  const thumb = document.getElementById('slide-thumb');
  const fill = document.getElementById('slide-fill');
  const prompt = document.getElementById('slide-prompt');
  const checkoutFormCol = document.getElementById('checkout-form-column');
  const orderConfirmedPanel = document.getElementById('order-confirmed-panel');
  const bagPickupBand = document.getElementById('bag-pickup-band');

  isSubmittingOrder = false;
  thumb.style.transition = 'left 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
  fill.style.transition = 'width 0.28s cubic-bezier(0.22, 1, 0.36, 1)';
  thumb.style.left = '4px';
  thumb.setAttribute('aria-valuenow', '0');
  fill.style.width = '44px';
  prompt.style.opacity = '1';

  checkoutFormCol.classList.remove('hidden');
  orderConfirmedPanel.classList.add('hidden');
  orderConfirmedPanel.classList.remove('flex');
  if (bagPickupBand) {
    bagPickupBand.classList.add('hidden');
    bagPickupBand.classList.remove('animate-band-reveal');
  }
}

async function completeSlideOrder() {
  if (getFilledCount() === 0) {
    isSubmittingOrder = false;
    return;
  }

  const checkoutModal = document.getElementById('checkout-modal');
  const checkoutFormCol = document.getElementById('checkout-form-column');
  const orderConfirmedPanel = document.getElementById('order-confirmed-panel');
  const bagPickupBand = document.getElementById('bag-pickup-band');
  const bagBandPickupText = document.getElementById('bag-band-pickup-text');
  const confirmedPickupDay = document.getElementById('confirmed-pickup-day');
  const confirmedPickupTime = document.getElementById('confirmed-pickup-time');
  const confirmedOrderNum = document.getElementById('confirmed-order-num');

  const giftNoteInput = document.getElementById('gift-note-input');
  const giftNote = giftNoteInput ? giftNoteInput.value.trim().slice(0, 80) : '';

  const slot = pickupTimes[selectedTimeIndex] || pickupTimes[0];
  const pricing = calculatePricingBreakdown();
  const packedItems = state.boxSlots.filter(Boolean).map((item) => ({
    id: item.id,
    name: item.name,
    price: item.price,
    svg: item.svg,
    drizzles: [...(item.drizzles || [])]
  }));

  let orderResult;
  try {
    orderResult = await submitCheckoutOrder({
      items: packedItems.map((it) => ({
        id: it.id,
        name: it.name,
        drizzleIds: (it.drizzles || []).map((d) => d.id)
      })),
      pickupLabel: slot.label,
      promoCode: pricing.activePromo ? pricing.activePromo.code : '',
      redeemPoints: state.redeemPoints,
      paymentMethod: selectedPaymentMethod,
      clientTotal: pricing.total,
      customer: state.user || {}
    });
  } catch (err) {
    isSubmittingOrder = false;
    resetSlideToOrder();
    const promoFeedback = document.getElementById('promo-feedback-text');
    if (promoFeedback) {
      promoFeedback.textContent = err.message || 'Could not complete checkout.';
      promoFeedback.className = 'text-[10px] font-semibold text-[#a4133c] mt-1';
    }
    return;
  }

  sound.playChaChing();
  const orderNum = orderResult.orderId;

  if (pricing.activePromo) {
    pricing.activePromo.uses = (pricing.activePromo.uses || 0) + 1;
    saveStoreConfig();
  }

  decrementCatalogStock(packedItems);

  if (state.user) {
    upsertCustomer(state.user, {
      total: orderResult.total,
      items: packedItems,
      pickupLabel: slot.label,
      pointsRedeemed: pricing.pointsRedeemed
    });
  }

  const newOrderRecord = {
    id: orderNum,
    pickupLabel: slot.label,
    total: orderResult.total,
    paymentMethod: selectedPaymentMethod,
    paymentStatus: orderResult.paymentStatus,
    customerName: state.user ? state.user.name : 'Guest Sweet Tooth',
    customerEmail: state.user ? state.user.email : '',
    promoCode: pricing.activePromo ? pricing.activePromo.code : '',
    giftNote,
    items: packedItems,
    stage: 1,
    createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  state.orders.unshift(newOrderRecord);
  saveOrderToCloud(newOrderRecord);

  state.boxSlots = Array(MAX_SLOTS).fill(null);
  state.pendingSlots.clear();
  state.appliedPromoCode = null;
  state.redeemPoints = false;
  state.isPouring = false;
  saveState();
  renderDisplayCaseShelf();
  renderBoxSlots(-1, -1);
  updateOrdersBadge();

  const [dayPart, timePart] = slot.label.split(' · ');
  const displayTime = timePart || `${slot.time} ${slot.ampm}`;
  const displayDay = (dayPart || 'Today').toLowerCase();

  if (confirmedPickupDay) confirmedPickupDay.textContent = `Pick up ${displayDay} at`;
  if (confirmedPickupTime) confirmedPickupTime.textContent = displayTime;
  if (confirmedOrderNum) confirmedOrderNum.textContent = String(orderNum);
  if (bagBandPickupText) bagBandPickupText.textContent = `Pickup · ${displayTime}`;

  const confirmedGiftNoteEl = document.getElementById('confirmed-gift-note');
  if (confirmedGiftNoteEl) {
    if (giftNote) {
      confirmedGiftNoteEl.textContent = `💌 “${giftNote}”`;
      confirmedGiftNoteEl.classList.remove('hidden');
    } else {
      confirmedGiftNoteEl.classList.add('hidden');
    }
  }

  checkoutFormCol.classList.add('hidden');
  orderConfirmedPanel.classList.remove('hidden');
  orderConfirmedPanel.classList.add('flex');
  if (bagPickupBand) {
    bagPickupBand.classList.remove('hidden');
    bagPickupBand.classList.add('animate-band-reveal');
  }

  const rect = checkoutModal.getBoundingClientRect();
  spawnSparkles(rect.width / 2, rect.height / 2);
  setTimeout(() => spawnSparkles(rect.width * 0.38, rect.height * 0.45), 140);
  setTimeout(() => spawnSparkles(rect.width * 0.62, rect.height * 0.45), 240);
}

export function openEditorialCheckoutModal() {
  if (getFilledCount() === 0) return;
  const checkoutModal = document.getElementById('checkout-modal');
  const promoInput = document.getElementById('promo-code-input');
  const promoFeedback = document.getElementById('promo-feedback-text');
  const giftNoteInput = document.getElementById('gift-note-input');
  if (promoInput) promoInput.value = state.appliedPromoCode || '';
  if (promoFeedback) promoFeedback.textContent = '';
  if (giftNoteInput) giftNoteInput.value = '';

  sound.playPickup();
  refreshAvailablePickupTimes();
  updateFlipClockDisplay();
  renderEditorialCheckoutItems();
  resetSlideToOrder();
  checkoutModal.classList.remove('hidden');
  checkoutModal.classList.add('flex');
}

export function closeEditorialCheckoutModal() {
  const checkoutModal = document.getElementById('checkout-modal');
  checkoutModal.classList.add('hidden');
  checkoutModal.classList.remove('flex');
}

export function setupCheckout() {
  const checkoutModal = document.getElementById('checkout-modal');
  const checkoutBtn = document.getElementById('checkout-btn');
  const closeModalBtn = document.getElementById('close-modal-btn');
  const startNewBoxBtn = document.getElementById('start-new-box-btn');
  const trackOrderNowBtn = document.getElementById('track-order-now-btn');
  const applyPromoBtn = document.getElementById('apply-promo-btn');
  const promoInput = document.getElementById('promo-code-input');
  const promoFeedback = document.getElementById('promo-feedback-text');
  const redeemCheckbox = document.getElementById('redeem-points-checkbox');

  if (applyPromoBtn && promoInput && promoFeedback) {
    applyPromoBtn.addEventListener('click', () => {
      sound.playKeyClick();
      const raw = promoInput.value.trim();
      if (!raw) {
        state.appliedPromoCode = null;
        promoFeedback.textContent = '';
        renderEditorialCheckoutItems();
        updateTotalsAndUI();
        return;
      }
      const subtotal = calculatePricingBreakdown().subtotal;
      const res = validatePromoCode(raw, subtotal);
      if (res.valid) {
        state.appliedPromoCode = res.promo.code;
        promoFeedback.textContent = `✓ ${res.promo.code} applied (-${formatMoney(res.discount)})`;
        promoFeedback.className = 'text-[10px] font-semibold text-[#2d6a4f] mt-1';
        sound.playChaChing();
      } else {
        state.appliedPromoCode = null;
        promoFeedback.textContent = res.message;
        promoFeedback.className = 'text-[10px] font-semibold text-[#a4133c] mt-1';
      }
      renderEditorialCheckoutItems();
      updateTotalsAndUI();
    });
  }

  if (redeemCheckbox) {
    redeemCheckbox.addEventListener('change', () => {
      sound.playKeyClick();
      state.redeemPoints = redeemCheckbox.checked;
      renderEditorialCheckoutItems();
      updateTotalsAndUI();
    });
  }

  // Payment method switcher (Pay at Counter vs Online Card / GCash / Maya)
  document.querySelectorAll('.pay-method-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playKeyClick();
      selectedPaymentMethod = btn.dataset.payMethod === 'online' ? 'online' : 'counter';
      document.querySelectorAll('.pay-method-btn').forEach((b) => {
        const active = b.dataset.payMethod === selectedPaymentMethod;
        b.classList.toggle('bg-[#43242b]', active);
        b.classList.toggle('text-white', active);
        b.classList.toggle('text-[#5b313a]', !active);
      });
    });
  });

  document.getElementById('time-prev-btn').addEventListener('click', () => {
    sound.playKeyClick();
    selectedTimeIndex = (selectedTimeIndex - 1 + pickupTimes.length) % pickupTimes.length;
    updateFlipClockDisplay();
  });

  document.getElementById('time-next-btn').addEventListener('click', () => {
    sound.playKeyClick();
    selectedTimeIndex = (selectedTimeIndex + 1) % pickupTimes.length;
    updateFlipClockDisplay();
  });

  checkoutBtn.addEventListener('click', openEditorialCheckoutModal);

  closeModalBtn.addEventListener('click', () => {
    sound.playKeyClick();
    closeEditorialCheckoutModal();
  });

  checkoutModal.addEventListener('click', (e) => {
    if (e.target === checkoutModal) {
      sound.playKeyClick();
      closeEditorialCheckoutModal();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !checkoutModal.classList.contains('hidden')) {
      closeEditorialCheckoutModal();
    }
  });

  startNewBoxBtn.addEventListener('click', () => {
    sound.playPickup();
    closeEditorialCheckoutModal();
  });

  trackOrderNowBtn.addEventListener('click', () => {
    sound.playPickup();
    closeEditorialCheckoutModal();
    switchStorefrontView('orders');
  });

  // Tactile Slide-to-Order
  const track = document.getElementById('slide-track');
  const thumb = document.getElementById('slide-thumb');
  const fill = document.getElementById('slide-fill');
  const prompt = document.getElementById('slide-prompt');
  let dragging = false;
  let startX = 0;

  const triggerOrderSlideComplete = () => {
    if (isSubmittingOrder || getFilledCount() === 0) return;
    isSubmittingOrder = true;
    const maxTravel = Math.max(1, track.clientWidth - thumb.clientWidth - 8);
    thumb.style.transition = 'left 0.18s ease';
    fill.style.transition = 'width 0.18s ease';
    thumb.style.left = `${4 + maxTravel}px`;
    thumb.setAttribute('aria-valuenow', '100');
    fill.style.width = `${track.clientWidth}px`;
    prompt.style.opacity = '0';
    setTimeout(() => completeSlideOrder(), 180);
  };

  thumb.addEventListener('pointerdown', (e) => {
    if (isSubmittingOrder || getFilledCount() === 0) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    dragging = true;
    startX = e.clientX;
    thumb.style.transition = 'none';
    fill.style.transition = 'none';
    try {
      thumb.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  });

  thumb.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      triggerOrderSlideComplete();
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const maxTravel = Math.max(1, track.clientWidth - thumb.clientWidth - 8);
    const offset = Math.max(0, Math.min(e.clientX - startX, maxTravel));
    thumb.style.left = `${4 + offset}px`;
    thumb.setAttribute('aria-valuenow', String(Math.round((offset / maxTravel) * 100)));
    fill.style.width = `${44 + offset}px`;
    prompt.style.opacity = `${Math.max(0, 1 - (offset / maxTravel) * 1.4)}`;
  });

  const releaseSlide = (e) => {
    if (!dragging) return;
    dragging = false;
    const maxTravel = Math.max(1, track.clientWidth - thumb.clientWidth - 8);
    const offset = Math.max(0, Math.min(e.clientX - startX, maxTravel));

    if (offset >= maxTravel * 0.82) {
      triggerOrderSlideComplete();
    } else {
      resetSlideToOrder();
    }
  };

  window.addEventListener('pointerup', releaseSlide);
  window.addEventListener('pointercancel', releaseSlide);
}
