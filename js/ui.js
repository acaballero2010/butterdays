import { ORDER_STAGES, PRESET_BOXES } from './catalog.js';
import {
  storeConfig,
  getLiveCatalog,
  getLiveSauces,
  formatMoney
} from './storeConfig.js';
import { renderDrizzleOverlaySVG } from './sprites.js';
import { sound } from './sound.js';
import {
  state,
  MAX_SLOTS,
  getFilledCount,
  calculateTotal,
  getFilteredCatalog,
  saveState,
  escapeHtml
} from './state.js';

let toastTimeout = null;
let totalAnimFrameId = null;
let onBeforeViewSwitchCallback = null;
let onAdminViewEnterCallback = null;

export function setBeforeViewSwitchCallback(cb) {
  onBeforeViewSwitchCallback = cb;
}

export function setAdminViewEnterCallback(cb) {
  onAdminViewEnterCallback = cb;
}

export function syncStoreBrandingUI() {
  const bannerEl = document.getElementById('store-announcement-bar');
  const bannerText = document.getElementById('store-announcement-text');
  const msg = (storeConfig.store.announcement || '').trim();
  if (bannerEl && bannerText) {
    bannerText.textContent = msg;
    bannerEl.classList.toggle('hidden', !msg);
  }
}

export function showToast(message, icon = '✨') {
  const banner = document.getElementById('toast-banner');
  document.getElementById('toast-text').textContent = message;
  document.getElementById('toast-icon').textContent = icon;
  banner.classList.remove('opacity-0', '-translate-y-2');
  banner.classList.add('opacity-100', 'translate-y-0');

  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => {
    banner.classList.add('opacity-0', '-translate-y-2');
    banner.classList.remove('opacity-100', 'translate-y-0');
  }, 2400);
}

export function spawnFloatingPrice(x, y, price) {
  const tag = document.createElement('div');
  tag.className =
    'floating-price-tag bg-[#43242b] text-[#fff8ee] font-mono-reg text-xs sm:text-sm font-bold px-2.5 py-1 rounded-full shadow-lg border border-[#d4a359]';
  tag.style.left = `${x}px`;
  tag.style.top = `${y}px`;
  tag.textContent = `+${formatMoney(price)}`;
  document.body.appendChild(tag);
  setTimeout(() => tag.remove(), 900);
}

export function spawnSparkles(x, y) {
  const colors = ['#d4a359', '#f49cb8', '#ffffff', '#ffdf8e'];
  for (let i = 0; i < 8; i++) {
    const dot = document.createElement('div');
    const angle = (Math.PI * 2 * i) / 8;
    const dist = 24 + Math.random() * 22;
    dot.style.cssText = `
      position: fixed;
      left: ${x}px;
      top: ${y}px;
      width: 6px;
      height: 6px;
      border-radius: 999px;
      background: ${colors[i % colors.length]};
      pointer-events: none;
      z-index: 9999;
      transition: transform 0.55s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.55s ease;
    `;
    document.body.appendChild(dot);
    requestAnimationFrame(() => {
      dot.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(0.2)`;
      dot.style.opacity = '0';
    });
    setTimeout(() => dot.remove(), 600);
  }
}

export function updateOrdersBadge() {
  const badges = [
    document.getElementById('nav-orders-badge'),
    ...document.querySelectorAll('.nav-orders-badge-sync')
  ].filter(Boolean);

  badges.forEach((badge) => {
    if (state.orders.length > 0) {
      badge.textContent = state.orders.length;
      badge.classList.remove('hidden');
      badge.classList.add('flex');
    } else {
      badge.classList.add('hidden');
      badge.classList.remove('flex');
    }
  });
}

export function updateTotalsAndUI() {
  const boxFractionEl = document.getElementById('box-fraction');
  const headerBoxCountEl = document.getElementById('header-box-count');
  const checkoutBtn = document.getElementById('checkout-btn');
  const clearBoxBtn = document.getElementById('clear-box-btn');
  const registerTotalEl = document.getElementById('register-total');
  const barTotalEl = document.getElementById('bar-total');
  const clubDiscountPill = document.getElementById('club-discount-pill');
  const emptyHintEl = document.getElementById('box-empty-hint');

  const count = getFilledCount();
  const targetTotal = calculateTotal();

  boxFractionEl.textContent = `${count} / ${MAX_SLOTS}`;
  headerBoxCountEl.textContent = count;
  checkoutBtn.disabled = count === 0;
  clearBoxBtn.classList.toggle('hidden', count === 0);
  if (clubDiscountPill) {
    const pct = storeConfig.loyalty.memberDiscountPct || 0;
    const showClub = Boolean(state.user && storeConfig.loyalty.enabled && pct > 0 && count > 0);
    clubDiscountPill.textContent = `-${pct}% Club`;
    clubDiscountPill.classList.toggle('hidden', !showClub);
  }
  if (emptyHintEl) {
    emptyHintEl.classList.toggle('hidden', count > 0);
  }

  if (totalAnimFrameId !== null) {
    cancelAnimationFrame(totalAnimFrameId);
    totalAnimFrameId = null;
  }

  const startVal = state.displayedTotal;
  const duration = 260;
  const startTime = performance.now();

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = startVal + (targetTotal - startVal) * eased;
    const formatted = formatMoney(current);
    registerTotalEl.textContent = formatted;
    barTotalEl.textContent = formatted;
    if (progress < 1) {
      totalAnimFrameId = requestAnimationFrame(tick);
    } else {
      state.displayedTotal = targetTotal;
      totalAnimFrameId = null;
    }
  }
  totalAnimFrameId = requestAnimationFrame(tick);
}

export function renderBoxSlots(newlyAddedIndex = -1, newlyDrizzledIndex = -1) {
  const boxSlotsGridEl = document.getElementById('box-slots-grid');
  boxSlotsGridEl.innerHTML = '';

  state.boxSlots.forEach((item, idx) => {
    const slot = document.createElement('div');
    slot.dataset.slotIndex = idx;
    slot.className = `box-slot aspect-square flex flex-col items-center justify-center p-1 ${item ? 'occupied' : ''}`;

    if (item) {
      const isPop = idx === newlyAddedIndex;
      const isNewDrizzle = idx === newlyDrizzledIndex;
      const hasDrizzles = item.drizzles && item.drizzles.length > 0;
      const badgeText = hasDrizzles
        ? `${item.name} + ${item.drizzles.map((d) => d.shortName).join(', ')}`
        : item.name;

      slot.innerHTML = `
        <div class="relative w-full h-full flex items-center justify-center group ${isPop ? 'animate-slot-pop' : ''}">
          <div class="w-[90%] h-[90%] flex items-center justify-center relative">
            ${item.svg}
            ${renderDrizzleOverlaySVG(item.drizzles, isNewDrizzle)}
          </div>
          <button
            type="button"
            aria-label="Remove ${escapeHtml(badgeText)}"
            data-remove-index="${idx}"
            class="remove-item-btn absolute -top-1 -right-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#43242b] text-white text-xs font-bold shadow-md opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity flex items-center justify-center hover:bg-[#9e2a47] cursor-pointer z-20"
            title="Remove ${escapeHtml(badgeText)}"
          >
            ×
          </button>
          ${
            hasDrizzles
              ? `<span class="absolute bottom-0.5 left-1/2 -translate-x-1/2 bg-[#fffdf9]/95 border border-[#d4a359] text-[8px] font-bold text-[#43242b] px-1.5 py-0.5 rounded-full shadow-sm whitespace-nowrap z-20">
                  ${
                    item.drizzles.length > 1
                      ? `+${item.drizzles.length} glazes`
                      : `+${escapeHtml(item.drizzles[0].shortName)}`
                  }
                </span>`
              : ''
          }
        </div>
      `;
    } else {
      slot.innerHTML = `
        <span class="text-[10px] font-semibold text-[#b8926c]/55 pointer-events-none">+</span>
      `;
    }

    boxSlotsGridEl.appendChild(slot);
  });

  boxSlotsGridEl.querySelectorAll('.remove-item-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeItemFromBox(Number(btn.dataset.removeIndex));
    });
  });

  updateTotalsAndUI();
}

export function addPastryToBox(pastryId, dropCoords = null, preferredSlot = -1) {
  const pastry = getLiveCatalog().find((p) => p.id === pastryId);
  if (!pastry) return false;
  if (pastry.inStock === false) {
    showToast(`${pastry.name} is sold out right now!`, '🎀');
    return false;
  }

  const bakeryBoxEl = document.getElementById('bakery-box');
  const boxSlotsGridEl = document.getElementById('box-slots-grid');

  let targetIndex = -1;
  if (preferredSlot >= 0 && preferredSlot < MAX_SLOTS && state.boxSlots[preferredSlot] === null) {
    targetIndex = preferredSlot;
  } else {
    targetIndex = state.boxSlots.findIndex((slot) => slot === null);
  }

  if (targetIndex === -1) {
    showToast('Your 6-pastry box is full! Checkout or remove one.', '🎀');
    bakeryBoxEl.classList.add('scale-95');
    setTimeout(() => bakeryBoxEl.classList.remove('scale-95'), 160);
    return false;
  }

  state.boxSlots[targetIndex] = { ...pastry, drizzles: [] };
  saveState();
  sound.playDrop();
  renderBoxSlots(targetIndex, -1);

  const pill = document.getElementById('top-box-pill');
  pill.classList.add('scale-110');
  setTimeout(() => pill.classList.remove('scale-110'), 200);

  const crank = document.getElementById('register-crank');
  if (crank) {
    crank.classList.remove('animate-crank');
    void crank.offsetWidth;
    crank.classList.add('animate-crank');
  }

  const slotEl = boxSlotsGridEl.children[targetIndex];
  const rect = slotEl ? slotEl.getBoundingClientRect() : bakeryBoxEl.getBoundingClientRect();
  const fxX = dropCoords ? dropCoords.x : rect.left + rect.width / 2;
  const fxY = dropCoords ? dropCoords.y : rect.top + rect.height / 2;

  spawnFloatingPrice(fxX, fxY - 12, pastry.price);
  spawnSparkles(fxX, fxY);
  return true;
}

export function removeItemFromBox(index) {
  if (!state.boxSlots[index]) return;
  state.boxSlots[index] = null;
  saveState();
  sound.playRemove();
  renderBoxSlots(-1, -1);
}

export function clearBox() {
  if (getFilledCount() === 0) return;
  state.boxSlots = Array(MAX_SLOTS).fill(null);
  saveState();
  sound.playRemove();
  renderBoxSlots(-1, -1);
}

export function renderDisplayCaseShelf() {
  const shelfTopEl = document.getElementById('shelf-top');
  const shelfBottomEl = document.getElementById('shelf-bottom');

  const fullCatalog = getLiveCatalog();
  const pastryCount = fullCatalog.filter((p) => p.category === 'pastry').length;
  const cookieCount = fullCatalog.filter((p) => p.category === 'cookie').length;

  const filterAllBtn = document.querySelector('.case-filter-btn[data-filter="all"]');
  const filterPastryBtn = document.querySelector('.case-filter-btn[data-filter="pastry"]');
  const filterCookieBtn = document.querySelector('.case-filter-btn[data-filter="cookie"]');
  if (filterAllBtn) filterAllBtn.textContent = `All (${fullCatalog.length})`;
  if (filterPastryBtn) filterPastryBtn.textContent = `Pastries (${pastryCount})`;
  if (filterCookieBtn) filterCookieBtn.textContent = `NY Cookies (${cookieCount})`;

  const items = getFilteredCatalog();
  const perPage = 6;
  const totalPages = Math.max(1, Math.ceil(items.length / perPage));
  if (state.casePage >= totalPages) state.casePage = totalPages - 1;
  if (state.casePage < 0) state.casePage = 0;

  const pageItems = items.slice(state.casePage * perPage, (state.casePage + 1) * perPage);
  shelfTopEl.innerHTML = '';
  shelfBottomEl.innerHTML = '';

  pageItems.forEach((pastry, idx) => {
    const container = idx < 3 ? shelfTopEl : shelfBottomEl;
    const isSoldOut = pastry.inStock === false;
    const card = document.createElement('div');
    card.className = 'flex flex-col items-center justify-end relative group animate-shelf-page';
    card.innerHTML = `
      <div
        class="pastry-draggable w-28 h-20 sm:w-36 sm:h-24 lg:w-44 lg:h-28 flex items-end justify-center relative z-10 -mb-4 sm:-mb-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a359] rounded-xl ${isSoldOut ? 'opacity-45 grayscale-[35%]' : ''}"
        role="button"
        tabindex="0"
        data-type="pastry"
        data-id="${pastry.id}"
        aria-label="${isSoldOut ? `${escapeHtml(pastry.name)} (Sold Out)` : `Add ${escapeHtml(pastry.name)} (${formatMoney(pastry.price)}) to box`}"
        title="${isSoldOut ? 'Sold out' : `Drag or tap to add ${escapeHtml(pastry.name)}`}"
      >
        ${pastry.shelfSvg}
        ${
          isSoldOut
            ? '<span class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#43242b]/90 text-[#fff8fa] text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border border-[#d4a359] shadow-md z-20 whitespace-nowrap">Sold Out</span>'
            : ''
        }
      </div>
      <div class="oval-plate w-32 h-6 sm:w-40 sm:h-7 lg:w-44 lg:h-8"></div>
      <div class="price-pill -mt-1.5 relative z-20 px-2.5 py-0.5 rounded-full text-center leading-tight flex items-center gap-1.5">
        <div class="min-w-0">
          <div class="text-[9px] sm:text-[11px] font-bold text-[#43242b] truncate max-w-[100px] sm:max-w-[128px]">${escapeHtml(pastry.name)}</div>
          <div class="text-[9px] sm:text-[10px] font-semibold text-[#9e4f65]">${formatMoney(pastry.price)}</div>
        </div>
        <button
          type="button"
          data-info-id="${pastry.id}"
          aria-label="Tasting notes & allergens for ${escapeHtml(pastry.name)}"
          title="Tasting notes & allergens"
          class="treat-info-btn w-4 h-4 rounded-full bg-[#fce7ef] hover:bg-[#43242b] hover:text-white text-[#874756] text-[9px] font-bold flex items-center justify-center shrink-0 transition cursor-pointer"
        >
          i
        </button>
      </div>
    `;
    container.appendChild(card);
  });

  shelfTopEl.querySelectorAll('.treat-info-btn').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playKeyClick();
      openTreatInfoModal(btn.dataset.infoId);
    });
  });
  shelfBottomEl.querySelectorAll('.treat-info-btn').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.playKeyClick();
      openTreatInfoModal(btn.dataset.infoId);
    });
  });

  const pageIndicator = document.getElementById('case-page-indicator');
  const prevBtn = document.getElementById('case-prev-btn');
  const nextBtn = document.getElementById('case-next-btn');
  if (pageIndicator) pageIndicator.textContent = `Tray ${state.casePage + 1} / ${totalPages}`;
  if (prevBtn) {
    prevBtn.disabled = state.casePage === 0;
    prevBtn.classList.toggle('hidden', totalPages <= 1);
  }
  if (nextBtn) {
    nextBtn.disabled = state.casePage >= totalPages - 1;
    nextBtn.classList.toggle('hidden', totalPages <= 1);
  }
}

export function openTreatInfoModal(pastryId) {
  const modal = document.getElementById('treat-info-modal');
  if (!modal) return;
  const pastry = getLiveCatalog().find((p) => p.id === pastryId);
  if (!pastry) return;

  document.getElementById('treat-info-image').innerHTML = pastry.svg;
  document.getElementById('treat-info-name').textContent = pastry.name;
  document.getElementById('treat-info-price').textContent = formatMoney(pastry.price);
  document.getElementById('treat-info-note').textContent = pastry.tastingNote;
  document.getElementById('treat-info-allergens').innerHTML = (pastry.allergens || [])
    .map(
      (a) =>
        `<span class="bg-[#fce7ef] border border-[#e3b5c3] text-[#6e3545] text-[10px] font-bold px-2.5 py-0.5 rounded-full">${escapeHtml(a)}</span>`
    )
    .join('');

  const addBtn = document.getElementById('treat-info-add-btn');
  addBtn.disabled = pastry.inStock === false;
  addBtn.textContent = pastry.inStock === false ? 'Currently Sold Out' : 'Add to My Box +';
  addBtn.onclick = () => {
    if (addPastryToBox(pastry.id)) {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  };

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

export function initPresetBoxes() {
  const container = document.getElementById('home-preset-boxes');
  if (!container) return;
  const catalog = getLiveCatalog();

  container.innerHTML = PRESET_BOXES.map((preset) => {
    const resolved = preset.itemIds
      .map((id) => catalog.find((p) => p.id === id))
      .filter(Boolean);
    const total = resolved.reduce((s, p) => s + p.price, 0);
    return `
      <div class="bg-white/90 border border-[#e6c2d0] rounded-3xl p-4 shadow-sm flex flex-col justify-between gap-3">
        <div>
          <div class="flex items-center justify-between gap-2">
            <span class="font-display font-bold text-base text-[#3d1f26]">${preset.emoji} ${escapeHtml(preset.name)}</span>
            <span class="font-mono-reg text-xs font-bold text-[#9e4f65]">${formatMoney(total)}</span>
          </div>
          <p class="text-xs text-[#6e424c] mt-0.5">${escapeHtml(preset.tagline)}</p>
          <div class="flex items-center -space-x-2 mt-2.5">
            ${resolved
              .slice(0, 6)
              .map(
                (p) =>
                  `<div class="w-9 h-9 rounded-full bg-[#fdf6e7] border border-[#e3b5c3] p-1 shadow-sm flex items-center justify-center">${p.svg}</div>`
              )
              .join('')}
          </div>
        </div>
        <button
          type="button"
          data-pack-preset="${preset.id}"
          class="w-full py-2 rounded-full bg-[#43242b] hover:bg-[#5b313a] active:scale-[0.98] text-white text-xs font-bold transition cursor-pointer"
        >
          Pack This 6-Box →
        </button>
      </div>
    `;
  }).join('');

  container.querySelectorAll('[data-pack-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const preset = PRESET_BOXES.find((p) => p.id === btn.dataset.packPreset);
      if (!preset) return;
      const liveCat = getLiveCatalog();
      const packed = Array(MAX_SLOTS).fill(null);
      let filled = 0;
      preset.itemIds.slice(0, MAX_SLOTS).forEach((id, idx) => {
        const item = liveCat.find((p) => p.id === id && p.inStock !== false);
        if (item) {
          packed[idx] = { ...item, drizzles: [] };
          filled += 1;
        }
      });
      if (filled === 0) {
        showToast('Items in this preset are currently sold out.', '🎀');
        return;
      }
      state.boxSlots = packed;
      saveState();
      sound.playChaChing();
      switchStorefrontView('shop');
      showToast(`Packed "${preset.name}" — customize glazes or checkout!`, preset.emoji);
    });
  });
}

export function initHomeFeaturedGrid() {
  const homeGrid = document.getElementById('home-featured-grid');
  if (!homeGrid) return;
  const catalog = getLiveCatalog();
  const picks = [catalog[0], catalog[1], catalog[9] || catalog[2]].filter(Boolean);
  homeGrid.innerHTML = picks
    .map(
      (p) => `
      <div class="bg-white/85 border border-[#e6c2d0] rounded-2xl p-2 flex flex-col items-center">
        <div class="w-16 h-14 flex items-center justify-center">${p.svg}</div>
        <span class="text-[10px] font-bold text-[#3d1f26] truncate w-full text-center mt-1">${escapeHtml(p.name)}</span>
      </div>
    `
    )
    .join('');
}

export function initSauces() {
  const saucesContainerEl = document.getElementById('sauces-container');
  saucesContainerEl.innerHTML = '';
  getLiveSauces().forEach((sauce) => {
    const isSoldOut = sauce.inStock === false;
    const wrapper = document.createElement('div');
    wrapper.className = 'flex flex-col items-center justify-end';
    wrapper.innerHTML = `
      <div
        class="sauce-draggable w-16 h-14 sm:w-20 sm:h-16 lg:w-[92px] lg:h-[76px] flex items-center justify-center relative z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a359] rounded-xl ${isSoldOut ? 'opacity-40 grayscale-[40%]' : ''}"
        role="button"
        tabindex="0"
        data-type="sauce"
        data-id="${sauce.id}"
        aria-label="${isSoldOut ? `${escapeHtml(sauce.name)} (Sold Out)` : `Pour ${escapeHtml(sauce.name)} (+${formatMoney(sauce.price)})`}"
        title="${isSoldOut ? 'Sold out' : `Drag onto a pastry in your box (or tap) to pour ${escapeHtml(sauce.name)}`}"
      >
        ${sauce.svg}
      </div>
      <div class="price-pill mt-1 px-2 py-1 rounded-2xl text-center w-full min-w-[82px]">
        <div class="text-[9px] sm:text-[10px] font-bold text-[#43242b] leading-tight">${escapeHtml(sauce.shortName)}</div>
        <div class="text-[8px] sm:text-[9px] font-semibold text-[#9e4f65] mt-0.5">${isSoldOut ? 'Sold out' : `+${formatMoney(sauce.price)}`}</div>
      </div>
    `;
    saucesContainerEl.appendChild(wrapper);
  });
}

export function initRegisterKeys(onOpenCheckout) {
  const keysEl = document.getElementById('register-keys');
  const matrixLabels = [
    '9', '8', '7', '6', '5',
    '4', '3', '2', '1', '0',
    '9', '8', '7', '6', '5',
    '4', '3', '2', '1', '0',
    '5', '10', '25', '50', '00'
  ];

  keysEl.innerHTML = `
    <div class="flex-1 grid grid-cols-5 gap-1">
      ${matrixLabels
        .map(
          (lbl) => `
        <button
          type="button"
          class="reg-key-round aspect-square rounded-full text-[6px] lg:text-[7px] font-bold text-[#43242b] flex items-center justify-center cursor-pointer"
          data-key="${lbl}"
        >
          ${lbl}
        </button>
      `
        )
        .join('')}
    </div>
    <div class="w-5 lg:w-6 flex flex-col gap-1">
      <button
        type="button"
        class="reg-key-burgundy h-4 lg:h-5 rounded-full text-[7px] font-bold text-[#fff5f7] flex items-center justify-center cursor-pointer"
        data-key="C"
        title="Clear box"
      >
        C
      </button>
      <button
        type="button"
        class="reg-key-burgundy h-4 lg:h-5 rounded-full text-[7px] font-bold text-[#fff5f7] flex items-center justify-center cursor-pointer"
        data-key="+"
        title="Add"
      >
        +
      </button>
      <button
        type="button"
        class="reg-key-burgundy flex-1 rounded-full text-[8px] font-bold text-[#fff5f7] flex items-center justify-center cursor-pointer"
        data-key="♥"
        title="Ring up & Checkout"
      >
        ♥
      </button>
    </div>
  `;

  const pullCrank = () => {
    const crank = document.getElementById('register-crank');
    if (!crank) return;
    crank.classList.remove('animate-crank');
    void crank.offsetWidth;
    crank.classList.add('animate-crank');
  };

  keysEl.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playKeyClick();
      if (btn.dataset.key === 'C' || btn.dataset.key === 'AC') {
        clearBox();
      } else if (btn.dataset.key === '♥') {
        pullCrank();
        if (getFilledCount() > 0 && onOpenCheckout) {
          onOpenCheckout();
        }
      }
    });
  });

  const crankBtn = document.getElementById('register-crank');
  if (crankBtn) {
    crankBtn.addEventListener('click', () => {
      pullCrank();
      sound.playChaChing();
      if (getFilledCount() > 0 && onOpenCheckout) {
        onOpenCheckout();
      }
    });
  }
}

function renderPickupPassBarcode(orderId) {
  const seed = String(orderId || '1042');
  const bars = [];
  let x = 2;
  for (let i = 0; i < 24; i++) {
    const code = seed.charCodeAt(i % seed.length) + i * 7;
    const w = (code % 3) + 1;
    bars.push(`<rect x="${x}" y="0" width="${w}" height="20" fill="#43242b" rx="0.5"/>`);
    x += w + ((code % 2) + 1.4);
  }
  return `
    <div class="inline-flex items-center gap-2 bg-[#fdf6e7] border border-[#d4a359] rounded-xl px-2.5 py-1.5">
      <svg viewBox="0 0 ${Math.ceil(x + 2)} 20" class="h-5 w-20" aria-hidden="true">${bars.join('')}</svg>
      <div class="leading-none">
        <div class="text-[8px] uppercase tracking-wider font-bold text-[#9e6b43]">Counter Pass</div>
        <div class="font-mono-reg text-[10px] font-bold text-[#3d1f26]">BD-${escapeHtml(seed)}</div>
      </div>
    </div>
  `;
}

export function renderOrdersList() {
  const container = document.getElementById('orders-list-container');
  if (!container) return;

  if (state.orders.length === 0) {
    container.innerHTML = `
      <div class="hero-card-glow rounded-3xl p-8 text-center space-y-3">
        <div class="text-3xl">🎀</div>
        <h3 class="font-display font-bold text-xl text-[#3d1f26]">No pink boxes packed yet</h3>
        <p class="text-xs sm:text-sm text-[#6e424c] max-w-md mx-auto">Head over to our display case, drag your favorite cookies and pastries into a gift box, and place your first order.</p>
        <button type="button" data-nav="shop" class="bg-[#43242b] text-white text-xs sm:text-sm font-bold px-5 py-2.5 rounded-full cursor-pointer">
          Build Your First Box →
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = state.orders
    .map(
      (order, idx) => `
      <div class="hero-card-glow rounded-3xl p-5 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4c7d3] pb-3">
          <div>
            <div class="flex items-center gap-2">
              <span class="font-mono-reg font-bold text-base text-[#3d1f26]">Order #${escapeHtml(order.id)}</span>
              <span class="bg-[#fce7ef] border border-[#d4a359] text-[#874756] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                ${escapeHtml(ORDER_STAGES[order.stage] || ORDER_STAGES[0])}
              </span>
            </div>
            <div class="text-xs text-[#6e424c] mt-0.5">
              For <span class="font-semibold">${escapeHtml(order.customerName)}</span> · Pickup <span class="font-bold">${escapeHtml(order.pickupLabel)}</span>
            </div>
          </div>
          <div class="text-right">
            <div class="font-mono-reg font-bold text-lg text-[#3d1f26]">${formatMoney(order.total)}</div>
            <button type="button" data-advance-order="${idx}" class="text-[11px] font-bold text-[#9e4f65] hover:underline cursor-pointer">
              ${order.stage < 3 ? 'Simulate Next Kitchen Step →' : 'Completed ✓'}
            </button>
          </div>
        </div>

        <!-- 4-Step Progress Bar -->
        <div class="grid grid-cols-4 gap-2">
          ${ORDER_STAGES.map(
            (label, sIdx) => `
            <div class="space-y-1">
              <div class="h-1.5 rounded-full ${sIdx <= order.stage ? 'bg-[#43242b]' : 'bg-[#e8ccd7]'}"></div>
              <div class="text-[10px] font-bold ${sIdx <= order.stage ? 'text-[#3d1f26]' : 'text-[#9e7580]'}">${escapeHtml(label)}</div>
            </div>
          `
          ).join('')}
        </div>

        <!-- Gift Note & Packed Box Preview + Counter Pass + Reorder -->
        ${
          order.giftNote
            ? `<div class="bg-[#faf2c8]/80 border border-[#e3d18d] rounded-xl px-3 py-1.5 text-xs text-[#5c353f] font-display italic">
                💌 "${escapeHtml(order.giftNote)}"
              </div>`
            : ''
        }
        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div class="flex flex-wrap items-center gap-2">
            ${order.items
              .map(
                (it) => `
              <div class="bg-white/90 border border-[#e3b5c3] rounded-2xl px-2.5 py-1.5 flex items-center gap-2">
                <div class="w-8 h-8 relative flex items-center justify-center">
                  ${it.svg}
                  ${renderDrizzleOverlaySVG(it.drizzles, false)}
                </div>
                <span class="text-xs font-semibold text-[#3d1f26]">${escapeHtml(it.name)}</span>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="flex items-center gap-2 ml-auto">
            ${renderPickupPassBarcode(order.id)}
            <button
              type="button"
              data-reorder-idx="${idx}"
              class="bg-[#43242b] hover:bg-[#5b313a] text-white text-[11px] font-bold px-3.5 py-2 rounded-full shadow-sm transition cursor-pointer"
            >
              Reorder Box ↻
            </button>
          </div>
        </div>
      </div>
    `
    )
    .join('');

  container.querySelectorAll('[data-advance-order]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const oIdx = Number(btn.dataset.advanceOrder);
      if (state.orders[oIdx] && state.orders[oIdx].stage < 3) {
        state.orders[oIdx].stage += 1;
        saveState();
        sound.playChaChing();
        renderOrdersList();
      }
    });
  });

  container.querySelectorAll('[data-reorder-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const oIdx = Number(btn.dataset.reorderIdx);
      const order = state.orders[oIdx];
      if (!order) return;
      const liveCat = getLiveCatalog();
      const packed = Array(MAX_SLOTS).fill(null);
      let filled = 0;
      (order.items || []).slice(0, MAX_SLOTS).forEach((it, sIdx) => {
        const match = liveCat.find(
          (p) => (p.id === it.id || p.name === it.name) && p.inStock !== false
        );
        if (match) {
          packed[sIdx] = { ...match, drizzles: [...(it.drizzles || [])] };
          filled += 1;
        }
      });
      if (filled === 0) {
        showToast('Those treats are currently sold out.', '🎀');
        return;
      }
      state.boxSlots = packed;
      saveState();
      sound.playChaChing();
      switchStorefrontView('shop');
      showToast(`Reordered box from Order #${order.id}!`, '🎀');
    });
  });
}

export function switchStorefrontView(viewName) {
  if (onBeforeViewSwitchCallback) onBeforeViewSwitchCallback(viewName);
  state.activeView = viewName;
  ['home', 'shop', 'orders', 'admin'].forEach((v) => {
    const el = document.getElementById(`view-${v}`);
    const navBtns = [
      document.getElementById(`nav-btn-${v}`),
      ...document.querySelectorAll(`[data-nav-sync="${v}"]`)
    ].filter(Boolean);

    if (el) el.classList.toggle('view-hidden', v !== viewName);
    navBtns.forEach((navBtn) => {
      if (v === viewName) {
        navBtn.classList.add('bg-[#43242b]', 'text-white');
        navBtn.classList.remove('text-[#5c353f]', 'hover:bg-[#fce7ef]');
      } else {
        navBtn.classList.remove('bg-[#43242b]', 'text-white');
        navBtn.classList.add('text-[#5c353f]', 'hover:bg-[#fce7ef]');
      }
    });
  });

  if (viewName === 'orders') renderOrdersList();
  if (viewName === 'shop') {
    renderDisplayCaseShelf();
    initSauces();
    renderBoxSlots(-1, -1);
  }
  if (viewName === 'admin' && onAdminViewEnterCallback) {
    onAdminViewEnterCallback();
  }
}
