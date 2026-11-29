import { ORDER_STAGES } from './catalog.js';
import {
  storeConfig,
  saveStoreConfig,
  resetStoreConfig,
  formatMoney,
  getCustomerTier,
  clampNumber,
  sanitizeImageUrl
} from './storeConfig.js';
import { sound } from './sound.js';
import { state, saveState, escapeHtml } from './state.js';
import {
  showToast,
  renderDisplayCaseShelf,
  initHomeFeaturedGrid,
  initSauces,
  updateTotalsAndUI,
  syncStoreBrandingUI
} from './ui.js';

const ADMIN_PIN = '1234';
const ADMIN_SESSION_KEY = 'butterdays_admin_unlocked';
let activeAdminTab = 'menu'; // 'menu' | 'orders' | 'promos' | 'loyalty' | 'crm'
let crmSearchQuery = '';

function isAdminUnlocked() {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function setAdminUnlocked(unlocked) {
  try {
    if (unlocked) sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    else sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

function refreshStorefrontLive() {
  saveStoreConfig();
  syncStoreBrandingUI();
  initHomeFeaturedGrid();
  renderDisplayCaseShelf();
  initSauces();
  updateTotalsAndUI();
}

function renderAdminKPIs() {
  const kpiEl = document.getElementById('admin-kpi-strip');
  if (!kpiEl) return;

  const totalRevenue = state.orders.reduce((sum, o) => sum + Number(o.total || 0), 0);
  const inStockCount = storeConfig.catalog.filter((c) => c.inStock !== false).length;
  const activePromos = storeConfig.promos.filter((p) => p.active).length;

  kpiEl.innerHTML = `
    <div class="bg-white/90 border border-[#e6c2d0] rounded-2xl p-3.5 shadow-sm">
      <div class="text-[10px] font-bold uppercase tracking-wider text-[#9e6b43]">Session Revenue</div>
      <div class="font-mono-reg font-bold text-xl text-[#3d1f26] mt-0.5">${formatMoney(totalRevenue)}</div>
      <div class="text-[11px] text-[#7a4b56]">${state.orders.length} box orders</div>
    </div>
    <div class="bg-white/90 border border-[#e6c2d0] rounded-2xl p-3.5 shadow-sm">
      <div class="text-[10px] font-bold uppercase tracking-wider text-[#9e6b43]">Active Menu</div>
      <div class="font-mono-reg font-bold text-xl text-[#3d1f26] mt-0.5">${inStockCount} / ${storeConfig.catalog.length}</div>
      <div class="text-[11px] text-[#7a4b56]">Treats in stock</div>
    </div>
    <div class="bg-white/90 border border-[#e6c2d0] rounded-2xl p-3.5 shadow-sm">
      <div class="text-[10px] font-bold uppercase tracking-wider text-[#9e6b43]">Active Promos</div>
      <div class="font-mono-reg font-bold text-xl text-[#3d1f26] mt-0.5">${activePromos}</div>
      <div class="text-[11px] text-[#7a4b56]">${storeConfig.promos.length} total codes</div>
    </div>
    <div class="bg-white/90 border border-[#e6c2d0] rounded-2xl p-3.5 shadow-sm">
      <div class="text-[10px] font-bold uppercase tracking-wider text-[#9e6b43]">CRM Members</div>
      <div class="font-mono-reg font-bold text-xl text-[#3d1f26] mt-0.5">${storeConfig.customers.length}</div>
      <div class="text-[11px] text-[#7a4b56]">Sweet Club regulars</div>
    </div>
  `;
}

function renderMenuTab(panel) {
  panel.innerHTML = `
    <div class="space-y-5">
      <!-- Add New Treat Card -->
      <form id="admin-add-item-form" class="bg-white/92 border border-[#e6c2d0] rounded-2xl p-4 space-y-3 shadow-sm">
        <div class="flex items-center justify-between">
          <h3 class="font-display font-bold text-base text-[#3d1f26]">+ Add New Cookie or Pastry</h3>
          <button type="button" id="admin-reset-catalog-btn" class="text-[11px] font-semibold text-[#9e4f65] hover:underline cursor-pointer">
            Reset Store Defaults
          </button>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          <input id="new-item-name" type="text" required placeholder="Treat name (e.g. Pistachio Croissant)" class="sm:col-span-2 px-3 py-2 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs focus:outline-none focus:border-[#9e4f65]"/>
          <select id="new-item-category" class="px-3 py-2 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs focus:outline-none">
            <option value="cookie">NY Cookie</option>
            <option value="pastry">Pastry</option>
          </select>
          <input id="new-item-price" type="number" step="0.25" min="0.5" required placeholder="Price (5.50)" class="px-3 py-2 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs focus:outline-none focus:border-[#9e4f65]"/>
          <button type="submit" class="bg-[#43242b] hover:bg-[#5b313a] text-white text-xs font-bold py-2 px-4 rounded-xl cursor-pointer transition">
            Add to Case
          </button>
        </div>
        <input id="new-item-image" type="url" placeholder="Optional custom image URL (leave blank for procedural bakery art)" class="w-full px-3 py-1.5 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs focus:outline-none focus:border-[#9e4f65]"/>
      </form>

      <!-- Editable Treats Grid -->
      <div class="space-y-2.5">
        <h3 class="font-display font-bold text-base text-[#3d1f26]">Cookies &amp; Pastries (${storeConfig.catalog.length})</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${storeConfig.catalog
            .map(
              (item, idx) => `
            <div class="bg-white/92 border border-[#e6c2d0] rounded-2xl p-3 flex items-center gap-3 shadow-sm">
              <div class="w-12 h-12 rounded-xl bg-[#fdf6e7] border border-[#e6c2d0] flex items-center justify-center p-1 shrink-0 overflow-hidden">
                <img src="${escapeHtml(item.imageUrl || `./assets/items/${item.id}.png`)}" alt="${escapeHtml(item.name)}" class="w-full h-full object-contain" onerror="this.style.opacity='0.25'"/>
              </div>
              <div class="flex-1 min-w-0 space-y-1.5">
                <div class="flex items-center gap-1.5">
                  <input type="text" data-edit-name="${idx}" value="${escapeHtml(item.name)}" class="w-full px-2 py-1 rounded-lg bg-[#fffafc] border border-[#e6c2d0] text-xs font-bold text-[#3d1f26] focus:outline-none focus:border-[#9e4f65]"/>
                  <select data-edit-cat="${idx}" class="px-1.5 py-1 rounded-lg bg-[#fffafc] border border-[#e6c2d0] text-[10px] font-semibold text-[#5c353f]">
                    <option value="pastry" ${item.category === 'pastry' ? 'selected' : ''}>Pastry</option>
                    <option value="cookie" ${item.category === 'cookie' ? 'selected' : ''}>Cookie</option>
                  </select>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <label class="flex items-center gap-1 text-[10px] font-bold text-[#6e424c]">
                    <span>${escapeHtml(storeConfig.store.currencySymbol)}</span>
                    <input type="number" step="0.25" min="0" data-edit-price="${idx}" value="${Number(item.price).toFixed(2)}" class="w-16 px-1.5 py-0.5 rounded-lg bg-[#fffafc] border border-[#e6c2d0] font-mono-reg text-xs text-[#3d1f26]"/>
                  </label>
                  <label class="flex items-center gap-1 text-[10px] font-bold text-[#6e424c]">
                    <span>Stock:</span>
                    <input type="number" min="0" data-edit-stock="${idx}" value="${item.stockCount ?? 24}" class="w-14 px-1.5 py-0.5 rounded-lg bg-[#fffafc] border border-[#e6c2d0] font-mono-reg text-xs text-[#3d1f26]"/>
                  </label>
                  <button type="button" data-toggle-stock="${idx}" class="px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition ${
                    item.inStock !== false
                      ? 'bg-[#e6f5ec] text-[#1f6b43] border border-[#b7e4c7]'
                      : 'bg-[#fde8ee] text-[#9e2a47] border border-[#f5c2d1]'
                  }">
                    ${item.inStock !== false ? 'In Stock' : 'Sold Out'}
                  </button>
                  <button type="button" data-delete-item="${idx}" class="ml-auto text-[10px] font-bold text-[#a4133c] hover:underline cursor-pointer" title="Remove treat">
                    Delete
                  </button>
                </div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>

      <!-- Dipping Sauces Pricing -->
      <div class="space-y-2.5">
        <h3 class="font-display font-bold text-base text-[#3d1f26]">Warm Dipping Sauces</h3>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          ${storeConfig.sauces
            .map(
              (sauce, sIdx) => `
            <div class="bg-white/92 border border-[#e6c2d0] rounded-2xl p-3 space-y-2 shadow-sm">
              <input type="text" data-sauce-name="${sIdx}" value="${escapeHtml(sauce.shortName)}" class="w-full px-2 py-1 rounded-lg bg-[#fffafc] border border-[#e6c2d0] text-xs font-bold text-[#3d1f26]"/>
              <div class="flex items-center justify-between gap-2">
                <label class="flex items-center gap-1 text-[10px] font-bold text-[#6e424c]">
                  <span>+${escapeHtml(storeConfig.store.currencySymbol)}</span>
                  <input type="number" step="0.25" min="0" data-sauce-price="${sIdx}" value="${Number(sauce.price).toFixed(2)}" class="w-16 px-1.5 py-0.5 rounded-lg bg-[#fffafc] border border-[#e6c2d0] font-mono-reg text-xs"/>
                </label>
                <button type="button" data-sauce-toggle="${sIdx}" class="px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                  sauce.inStock !== false
                    ? 'bg-[#e6f5ec] text-[#1f6b43] border border-[#b7e4c7]'
                    : 'bg-[#fde8ee] text-[#9e2a47] border border-[#f5c2d1]'
                }">
                  ${sauce.inStock !== false ? 'Available' : 'Sold Out'}
                </button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;

  // Wire Add Item
  panel.querySelector('#admin-add-item-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = panel.querySelector('#new-item-name').value.trim().slice(0, 48);
    const category = panel.querySelector('#new-item-category').value === 'pastry' ? 'pastry' : 'cookie';
    const price = clampNumber(panel.querySelector('#new-item-price').value, 0.25, 999, 5.0);
    const rawImg = panel.querySelector('#new-item-image').value.trim();
    const imageUrl = sanitizeImageUrl(rawImg);
    if (rawImg && !imageUrl) {
      showToast('Image URL must use https:// or ./assets/ path.', '⚠️');
      return;
    }
    if (!name) return;

    const id = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-3)}`;
    storeConfig.catalog.unshift({
      id,
      name,
      category,
      price,
      imageUrl,
      inStock: true,
      stockCount: 20,
      seed: Math.floor(Math.random() * 9000) + 100
    });
    refreshStorefrontLive();
    sound.playChaChing();
    showToast(`Added "${name}" to the display case!`, '🥐');
    renderAdminDashboard();
  });

  panel.querySelector('#admin-reset-catalog-btn').addEventListener('click', () => {
    resetStoreConfig();
    refreshStorefrontLive();
    sound.playKeyClick();
    showToast('Store settings & menu reset to defaults.', '✨');
    renderAdminDashboard();
  });

  panel.querySelectorAll('[data-edit-name]').forEach((input) => {
    input.addEventListener('change', () => {
      const idx = Number(input.dataset.editName);
      if (storeConfig.catalog[idx]) {
        storeConfig.catalog[idx].name = input.value.trim() || storeConfig.catalog[idx].name;
        refreshStorefrontLive();
      }
    });
  });

  panel.querySelectorAll('[data-edit-cat]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const idx = Number(sel.dataset.editCat);
      if (storeConfig.catalog[idx]) {
        storeConfig.catalog[idx].category = sel.value;
        refreshStorefrontLive();
      }
    });
  });

  panel.querySelectorAll('[data-edit-price]').forEach((input) => {
    input.addEventListener('change', () => {
      const idx = Number(input.dataset.editPrice);
      const val = parseFloat(input.value);
      if (storeConfig.catalog[idx] && !Number.isNaN(val) && val >= 0) {
        storeConfig.catalog[idx].price = val;
        refreshStorefrontLive();
      }
    });
  });

  panel.querySelectorAll('[data-edit-stock]').forEach((input) => {
    input.addEventListener('change', () => {
      const idx = Number(input.dataset.editStock);
      const val = parseInt(input.value, 10);
      if (storeConfig.catalog[idx] && !Number.isNaN(val) && val >= 0) {
        storeConfig.catalog[idx].stockCount = val;
        storeConfig.catalog[idx].inStock = val > 0;
        refreshStorefrontLive();
        renderAdminDashboard();
      }
    });
  });

  panel.querySelectorAll('[data-toggle-stock]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playKeyClick();
      const idx = Number(btn.dataset.toggleStock);
      if (storeConfig.catalog[idx]) {
        const next = storeConfig.catalog[idx].inStock === false;
        storeConfig.catalog[idx].inStock = next;
        if (next && (storeConfig.catalog[idx].stockCount || 0) === 0) {
          storeConfig.catalog[idx].stockCount = 12;
        }
        refreshStorefrontLive();
        renderAdminDashboard();
      }
    });
  });

  panel.querySelectorAll('[data-delete-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (storeConfig.catalog.length <= 1) {
        showToast('Keep at least 1 treat in the display case!', '🎀');
        return;
      }
      sound.playRemove();
      const idx = Number(btn.dataset.deleteItem);
      const removed = storeConfig.catalog.splice(idx, 1)[0];
      refreshStorefrontLive();
      showToast(`Removed "${removed.name}" from menu.`, '🗑️');
      renderAdminDashboard();
    });
  });

  panel.querySelectorAll('[data-sauce-name]').forEach((input) => {
    input.addEventListener('change', () => {
      const idx = Number(input.dataset.sauceName);
      if (storeConfig.sauces[idx]) {
        storeConfig.sauces[idx].shortName = input.value.trim() || storeConfig.sauces[idx].shortName;
        storeConfig.sauces[idx].name = storeConfig.sauces[idx].shortName;
        refreshStorefrontLive();
      }
    });
  });

  panel.querySelectorAll('[data-sauce-price]').forEach((input) => {
    input.addEventListener('change', () => {
      const idx = Number(input.dataset.saucePrice);
      const val = parseFloat(input.value);
      if (storeConfig.sauces[idx] && !Number.isNaN(val) && val >= 0) {
        storeConfig.sauces[idx].price = val;
        refreshStorefrontLive();
      }
    });
  });

  panel.querySelectorAll('[data-sauce-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playKeyClick();
      const idx = Number(btn.dataset.sauceToggle);
      if (storeConfig.sauces[idx]) {
        storeConfig.sauces[idx].inStock = storeConfig.sauces[idx].inStock === false;
        refreshStorefrontLive();
        renderAdminDashboard();
      }
    });
  });
}

function renderKitchenOrdersTab(panel) {
  if (state.orders.length === 0) {
    panel.innerHTML = `
      <div class="bg-white/90 border border-[#e6c2d0] rounded-2xl p-8 text-center space-y-2">
        <div class="text-2xl">👩‍🍳</div>
        <h3 class="font-display font-bold text-lg text-[#3d1f26]">Kitchen Queue is Clear</h3>
        <p class="text-xs text-[#6e424c]">Orders placed from the storefront will appear here in real time for staff fulfillment.</p>
      </div>
    `;
    return;
  }

  panel.innerHTML = `
    <div class="space-y-3">
      ${state.orders
        .map(
          (order, idx) => `
        <div class="bg-white/92 border border-[#e6c2d0] rounded-2xl p-4 space-y-3 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div class="flex items-center gap-2">
                <span class="font-mono-reg font-bold text-sm text-[#3d1f26]">#${escapeHtml(order.id)}</span>
                <span class="bg-[#fce7ef] border border-[#d4a359] text-[#874756] text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                  ${escapeHtml(ORDER_STAGES[order.stage] || ORDER_STAGES[0])}
                </span>
                ${
                  order.promoCode
                    ? `<span class="bg-[#e6f5ec] text-[#1f6b43] text-[10px] font-bold px-2 py-0.5 rounded-full">Promo: ${escapeHtml(order.promoCode)}</span>`
                    : ''
                }
              </div>
              <div class="text-xs text-[#6e424c] mt-0.5">
                <strong>${escapeHtml(order.customerName)}</strong> · Pickup: <strong>${escapeHtml(order.pickupLabel)}</strong>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="font-mono-reg font-bold text-base text-[#3d1f26]">${formatMoney(order.total)}</span>
              ${
                order.stage < 3
                  ? `<button type="button" data-kds-advance="${idx}" class="bg-[#43242b] hover:bg-[#5b313a] text-white text-xs font-bold px-3.5 py-1.5 rounded-full cursor-pointer transition">
                      Advance to "${escapeHtml(ORDER_STAGES[order.stage + 1])}" →
                    </button>`
                  : `<span class="text-xs font-bold text-[#1f6b43] bg-[#e6f5ec] px-3 py-1 rounded-full">Ready ✓</span>`
              }
            </div>
          </div>
          ${
            order.giftNote
              ? `<div class="bg-[#faf2c8]/85 border border-[#e3d18d] rounded-xl px-3 py-1.5 text-xs text-[#5c353f] font-display italic">
                  💌 Gift Card Note: "${escapeHtml(order.giftNote)}"
                </div>`
              : ''
          }
          <div class="flex flex-wrap gap-1.5">
            ${order.items
              .map(
                (it) => `
              <span class="bg-[#fdf6e7] border border-[#e6c2d0] rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#43242b]">
                ${escapeHtml(it.name)}${
                  it.drizzles && it.drizzles.length > 0
                    ? ` <span class="text-[#9e4f65]">(+${it.drizzles.map((d) => escapeHtml(d.shortName)).join(', ')})</span>`
                    : ''
                }
              </span>
            `
              )
              .join('')}
          </div>
        </div>
      `
        )
        .join('')}
    </div>
  `;

  panel.querySelectorAll('[data-kds-advance]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.kdsAdvance);
      if (state.orders[idx] && state.orders[idx].stage < 3) {
        state.orders[idx].stage += 1;
        saveState();
        sound.playChaChing();
        showToast(
          `Order #${state.orders[idx].id} moved to "${ORDER_STAGES[state.orders[idx].stage]}"`,
          '🎀'
        );
        renderAdminDashboard();
      }
    });
  });
}

function renderPromosTab(panel) {
  panel.innerHTML = `
    <div class="space-y-4">
      <form id="admin-add-promo-form" class="bg-white/92 border border-[#e6c2d0] rounded-2xl p-4 space-y-3 shadow-sm">
        <h3 class="font-display font-bold text-base text-[#3d1f26]">+ Create Promo Code</h3>
        <div class="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          <input id="promo-new-code" type="text" required placeholder="Code (e.g. PINK20)" class="uppercase px-3 py-2 rounded-xl bg-[#fffafc] border border-[#dfb6c6] font-mono-reg text-xs"/>
          <select id="promo-new-type" class="px-3 py-2 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs">
            <option value="percent">% Off</option>
            <option value="fixed">Fixed Amount Off</option>
          </select>
          <input id="promo-new-value" type="number" step="0.5" min="1" required placeholder="Value (e.g. 20)" class="px-3 py-2 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs"/>
          <input id="promo-new-min" type="number" step="1" min="0" value="0" placeholder="Min order ($)" class="px-3 py-2 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs"/>
          <button type="submit" class="bg-[#43242b] hover:bg-[#5b313a] text-white text-xs font-bold py-2 px-4 rounded-xl cursor-pointer">
            Launch Promo
          </button>
        </div>
      </form>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${storeConfig.promos
          .map(
            (p, idx) => `
          <div class="bg-white/92 border border-[#e6c2d0] rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm">
            <div>
              <div class="flex items-center gap-2">
                <span class="font-mono-reg font-bold text-sm text-[#3d1f26] bg-[#fdf6e7] border border-[#d4a359] px-2.5 py-0.5 rounded-lg">${escapeHtml(p.code)}</span>
                <span class="text-xs font-bold text-[#9e4f65]">
                  ${p.type === 'percent' ? `${p.value}% OFF` : `${formatMoney(p.value)} OFF`}
                </span>
              </div>
              <div class="text-[11px] text-[#6e424c] mt-1">
                ${p.minOrder > 0 ? `Min order ${formatMoney(p.minOrder)} · ` : 'No minimum · '}Used ${p.uses || 0} times
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button type="button" data-promo-toggle="${idx}" class="px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                p.active
                  ? 'bg-[#e6f5ec] text-[#1f6b43] border border-[#b7e4c7]'
                  : 'bg-[#f4e4ea] text-[#7a4b56] border border-[#e0c2cd]'
              }">
                ${p.active ? 'Active' : 'Paused'}
              </button>
              <button type="button" data-promo-delete="${idx}" class="text-[11px] font-bold text-[#a4133c] hover:underline cursor-pointer">
                Delete
              </button>
            </div>
          </div>
        `
          )
          .join('')}
      </div>
    </div>
  `;

  panel.querySelector('#admin-add-promo-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = panel.querySelector('#promo-new-code').value.trim().toUpperCase().replace(/\s+/g, '');
    const type = panel.querySelector('#promo-new-type').value;
    const value = parseFloat(panel.querySelector('#promo-new-value').value) || 10;
    const minOrder = parseFloat(panel.querySelector('#promo-new-min').value) || 0;
    if (!code) return;

    storeConfig.promos.unshift({
      code,
      type,
      value,
      minOrder,
      active: true,
      uses: 0,
      description: type === 'percent' ? `${value}% off` : `${formatMoney(value)} off`
    });
    saveStoreConfig();
    sound.playChaChing();
    showToast(`Promo code "${code}" is now live!`, '🎟️');
    renderAdminDashboard();
  });

  panel.querySelectorAll('[data-promo-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playKeyClick();
      const idx = Number(btn.dataset.promoToggle);
      if (storeConfig.promos[idx]) {
        storeConfig.promos[idx].active = !storeConfig.promos[idx].active;
        saveStoreConfig();
        renderAdminDashboard();
      }
    });
  });

  panel.querySelectorAll('[data-promo-delete]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playRemove();
      const idx = Number(btn.dataset.promoDelete);
      storeConfig.promos.splice(idx, 1);
      saveStoreConfig();
      renderAdminDashboard();
    });
  });
}

function renderLoyaltySettingsTab(panel) {
  const l = storeConfig.loyalty;
  const s = storeConfig.store;

  panel.innerHTML = `
    <form id="admin-settings-form" class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div class="bg-white/92 border border-[#e6c2d0] rounded-2xl p-4 space-y-3 shadow-sm">
        <h3 class="font-display font-bold text-base text-[#3d1f26]">👑 Sweet Club Loyalty Rules</h3>
        <label class="flex items-center justify-between text-xs font-semibold text-[#43242b]">
          <span>Enable Sweet Club Member Perks</span>
          <input id="set-loyalty-enabled" type="checkbox" ${l.enabled ? 'checked' : ''} class="w-4 h-4 accent-[#43242b]"/>
        </label>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[10px] font-bold text-[#6e424c] mb-1">Member Discount (%)</label>
            <input id="set-member-pct" type="number" min="0" max="50" value="${l.memberDiscountPct}" class="w-full px-3 py-1.5 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs font-mono-reg"/>
          </div>
          <div>
            <label class="block text-[10px] font-bold text-[#6e424c] mb-1">6-Box Bundle Bonus (%)</label>
            <input id="set-bundle-pct" type="number" min="0" max="50" value="${l.fullBoxBundlePct}" class="w-full px-3 py-1.5 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs font-mono-reg"/>
          </div>
          <div>
            <label class="block text-[10px] font-bold text-[#6e424c] mb-1">Points per $1 Spent</label>
            <input id="set-pts-dollar" type="number" min="1" max="100" value="${l.pointsPerDollar}" class="w-full px-3 py-1.5 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs font-mono-reg"/>
          </div>
          <div>
            <label class="block text-[10px] font-bold text-[#6e424c] mb-1">Reward Threshold (Pts)</label>
            <input id="set-pts-threshold" type="number" min="10" step="10" value="${l.rewardThresholdPts}" class="w-full px-3 py-1.5 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs font-mono-reg"/>
          </div>
        </div>
        <div>
          <label class="block text-[10px] font-bold text-[#6e424c] mb-1">Reward Redemption Value (${escapeHtml(s.currencySymbol)})</label>
          <input id="set-reward-val" type="number" step="0.5" min="1" value="${l.rewardValue}" class="w-full px-3 py-1.5 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs font-mono-reg"/>
        </div>
      </div>

      <div class="bg-white/92 border border-[#e6c2d0] rounded-2xl p-4 space-y-3 shadow-sm">
        <h3 class="font-display font-bold text-base text-[#3d1f26]">🎀 Storefront Settings</h3>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[10px] font-bold text-[#6e424c] mb-1">Currency Symbol</label>
            <select id="set-currency" class="w-full px-3 py-1.5 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs font-bold">
              <option value="$" ${s.currencySymbol === '$' ? 'selected' : ''}>USD ($)</option>
              <option value="₱" ${s.currencySymbol === '₱' ? 'selected' : ''}>PHP (₱)</option>
              <option value="€" ${s.currencySymbol === '€' ? 'selected' : ''}>EUR (€)</option>
              <option value="£" ${s.currencySymbol === '£' ? 'selected' : ''}>GBP (£)</option>
            </select>
          </div>
          <div>
            <label class="block text-[10px] font-bold text-[#6e424c] mb-1">Max Boxes / 30m Slot</label>
            <input id="set-max-boxes" type="number" min="1" max="50" value="${s.maxBoxesPerSlot}" class="w-full px-3 py-1.5 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs font-mono-reg"/>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[10px] font-bold text-[#6e424c] mb-1">Open Hour (0-22)</label>
            <input id="set-open-hour" type="number" min="0" max="22" value="${s.openHour ?? 9}" class="w-full px-3 py-1.5 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs font-mono-reg"/>
          </div>
          <div>
            <label class="block text-[10px] font-bold text-[#6e424c] mb-1">Close Hour (1-23)</label>
            <input id="set-close-hour" type="number" min="1" max="23" value="${s.closeHour ?? 19}" class="w-full px-3 py-1.5 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs font-mono-reg"/>
          </div>
        </div>
        <div>
          <label class="block text-[10px] font-bold text-[#6e424c] mb-1">Top Promo Announcement Banner (Optional)</label>
          <input id="set-announcement" type="text" maxlength="120" value="${escapeHtml(s.announcement || '')}" placeholder="e.g. Free Pistachio Glaze on orders $20+ with code SWEET15!" class="w-full px-3 py-2 rounded-xl bg-[#fffafc] border border-[#dfb6c6] text-xs"/>
        </div>
        <button type="submit" class="w-full bg-[#43242b] hover:bg-[#5b313a] text-white text-xs font-bold py-2.5 rounded-full shadow-sm cursor-pointer transition">
          Save Store &amp; Loyalty Settings ✨
        </button>
      </div>
    </form>
  `;

  panel.querySelector('#admin-settings-form').addEventListener('submit', (e) => {
    e.preventDefault();
    storeConfig.loyalty.enabled = panel.querySelector('#set-loyalty-enabled').checked;
    storeConfig.loyalty.memberDiscountPct = clampNumber(panel.querySelector('#set-member-pct').value, 0, 80, 10);
    storeConfig.loyalty.fullBoxBundlePct = clampNumber(panel.querySelector('#set-bundle-pct').value, 0, 80, 5);
    storeConfig.loyalty.pointsPerDollar = Math.round(clampNumber(panel.querySelector('#set-pts-dollar').value, 1, 100, 10));
    storeConfig.loyalty.rewardThresholdPts = Math.round(clampNumber(panel.querySelector('#set-pts-threshold').value, 10, 10000, 150));
    storeConfig.loyalty.rewardValue = clampNumber(panel.querySelector('#set-reward-val').value, 0.5, 500, 5);
    storeConfig.store.currencySymbol = panel.querySelector('#set-currency').value;
    storeConfig.store.maxBoxesPerSlot = Math.round(clampNumber(panel.querySelector('#set-max-boxes').value, 1, 100, 6));
    const openH = Math.round(clampNumber(panel.querySelector('#set-open-hour').value, 0, 22, 9));
    const closeH = Math.round(clampNumber(panel.querySelector('#set-close-hour').value, openH + 1, 23, 19));
    storeConfig.store.openHour = openH;
    storeConfig.store.closeHour = closeH;
    storeConfig.store.announcement = panel.querySelector('#set-announcement').value.trim().slice(0, 120);

    refreshStorefrontLive();
    sound.playChaChing();
    showToast('Store & loyalty settings updated live!', '👑');
    renderAdminDashboard();
  });
}

function renderCRMTab(panel) {
  const q = crmSearchQuery.trim().toLowerCase();
  const filtered = storeConfig.customers.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.tags || []).some((t) => t.toLowerCase().includes(q))
  );

  panel.innerHTML = `
    <div class="space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <input id="crm-search-input" type="search" value="${escapeHtml(crmSearchQuery)}" placeholder="Search customers by name, email, or tag (e.g. VIP)..." class="flex-1 min-w-[220px] px-3.5 py-2 rounded-full bg-white/95 border border-[#dfb6c6] text-xs focus:outline-none focus:border-[#9e4f65]"/>
        <span class="text-xs font-semibold text-[#6e424c]">${filtered.length} customers</span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        ${filtered
          .map((cust) => {
            const realIdx = storeConfig.customers.indexOf(cust);
            const tier = getCustomerTier(cust.points);
            return `
              <div class="bg-white/92 border border-[#e6c2d0] rounded-2xl p-4 space-y-2.5 shadow-sm">
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-display font-bold text-base text-[#3d1f26]">${escapeHtml(cust.name)}</span>
                      <span class="bg-[#fce7ef] border border-[#d4a359] text-[#874756] text-[9px] font-bold px-2 py-0.5 rounded-full">${escapeHtml(tier)}</span>
                    </div>
                    <div class="text-[11px] text-[#6e424c]">${escapeHtml(cust.email)}${cust.phone ? ` · ${escapeHtml(cust.phone)}` : ''}</div>
                  </div>
                  <div class="text-right">
                    <div class="font-mono-reg font-bold text-sm text-[#3d1f26]">${formatMoney(cust.totalSpend)}</div>
                    <div class="text-[10px] text-[#7a4b56]">${cust.orderCount} orders</div>
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 bg-[#fdf6e7] border border-[#e6c2d0] rounded-xl px-3 py-1.5">
                  <span class="text-xs font-bold text-[#43242b]">👑 ${cust.points || 0} pts</span>
                  <button type="button" data-crm-bonus="${realIdx}" class="text-[10px] font-bold bg-[#43242b] text-white px-2.5 py-1 rounded-full cursor-pointer hover:bg-[#5b313a]">
                    +50 Bonus Pts
                  </button>
                </div>

                ${
                  cust.favorites && cust.favorites.length > 0
                    ? `<div class="text-[11px] text-[#6e424c]"><strong>Favorites:</strong> ${cust.favorites.map(escapeHtml).join(', ')}</div>`
                    : ''
                }

                <div>
                  <input type="text" data-crm-note="${realIdx}" value="${escapeHtml(cust.notes || '')}" placeholder="Add baker's CRM note (allergies, preferences)..." class="w-full px-2.5 py-1.5 rounded-lg bg-[#fffafc] border border-[#e6c2d0] text-[11px] text-[#43242b] focus:outline-none focus:border-[#9e4f65]"/>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;

  const searchInput = panel.querySelector('#crm-search-input');
  searchInput.addEventListener('input', () => {
    crmSearchQuery = searchInput.value;
    renderCRMTab(panel);
    const nextInput = panel.querySelector('#crm-search-input');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
    }
  });

  panel.querySelectorAll('[data-crm-bonus]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.crmBonus);
      if (storeConfig.customers[idx]) {
        storeConfig.customers[idx].points = (storeConfig.customers[idx].points || 0) + 50;
        saveStoreConfig();
        sound.playChaChing();
        showToast(`Awarded +50 pts to ${storeConfig.customers[idx].name}!`, '👑');
        renderAdminDashboard();
      }
    });
  });

  panel.querySelectorAll('[data-crm-note]').forEach((input) => {
    input.addEventListener('change', () => {
      const idx = Number(input.dataset.crmNote);
      if (storeConfig.customers[idx]) {
        storeConfig.customers[idx].notes = input.value.trim();
        saveStoreConfig();
      }
    });
  });
}

function renderPinGate(panel) {
  panel.innerHTML = `
    <div class="max-w-sm mx-auto py-6 text-center space-y-4">
      <div class="w-12 h-12 rounded-full bg-[#fce7ef] border-2 border-[#d4a359] flex items-center justify-center text-xl mx-auto shadow-sm">
        🔐
      </div>
      <div>
        <h3 class="font-display font-bold text-xl text-[#3d1f26]">Owner Console Locked</h3>
        <p class="text-xs text-[#6e424c] mt-1">Enter the bakery staff PIN to edit cookies, pricing, promos, and CRM records.</p>
      </div>
      <form id="admin-pin-form" class="flex items-center justify-center gap-2">
        <input
          id="admin-pin-input"
          type="password"
          inputmode="numeric"
          maxlength="8"
          required
          placeholder="PIN (demo: 1234)"
          class="w-44 px-3.5 py-2 rounded-full bg-white border border-[#dfb6c6] text-center font-mono-reg text-sm tracking-widest focus:outline-none focus:border-[#9e4f65]"
        />
        <button type="submit" class="bg-[#43242b] hover:bg-[#5b313a] text-white text-xs font-bold px-5 py-2.5 rounded-full shadow-sm cursor-pointer">
          Unlock
        </button>
      </form>
      <p id="admin-pin-error" class="text-[11px] font-semibold text-[#a4133c] min-h-[16px]"></p>
    </div>
  `;

  panel.querySelector('#admin-pin-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = panel.querySelector('#admin-pin-input').value.trim();
    if (val === ADMIN_PIN) {
      setAdminUnlocked(true);
      sound.playChaChing();
      renderAdminDashboard();
    } else {
      sound.playRemove();
      panel.querySelector('#admin-pin-error').textContent = 'Incorrect staff PIN. (Demo PIN: 1234)';
    }
  });
}

export function renderAdminDashboard() {
  const kpiStrip = document.getElementById('admin-kpi-strip');
  const tabsBar = document.getElementById('admin-tabs-bar');
  const lockBtn = document.getElementById('admin-lock-btn');
  const panel = document.getElementById('admin-tab-panel');
  if (!panel) return;

  const unlocked = isAdminUnlocked();
  if (kpiStrip) kpiStrip.classList.toggle('hidden', !unlocked);
  if (tabsBar) tabsBar.classList.toggle('hidden', !unlocked);
  if (lockBtn) lockBtn.classList.toggle('hidden', !unlocked);

  if (!unlocked) {
    renderPinGate(panel);
    return;
  }

  renderAdminKPIs();

  document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    const isActive = btn.dataset.adminTab === activeAdminTab;
    btn.classList.toggle('bg-[#43242b]', isActive);
    btn.classList.toggle('text-white', isActive);
    btn.classList.toggle('text-[#5c353f]', !isActive);
    btn.classList.toggle('hover:bg-[#fce7ef]', !isActive);
  });

  if (activeAdminTab === 'menu') renderMenuTab(panel);
  else if (activeAdminTab === 'orders') renderKitchenOrdersTab(panel);
  else if (activeAdminTab === 'promos') renderPromosTab(panel);
  else if (activeAdminTab === 'loyalty') renderLoyaltySettingsTab(panel);
  else if (activeAdminTab === 'crm') renderCRMTab(panel);
}

export function setupAdminDashboard() {
  document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playKeyClick();
      activeAdminTab = btn.dataset.adminTab;
      renderAdminDashboard();
    });
  });

  const lockBtn = document.getElementById('admin-lock-btn');
  if (lockBtn) {
    lockBtn.addEventListener('click', () => {
      sound.playKeyClick();
      setAdminUnlocked(false);
      renderAdminDashboard();
    });
  }
}
