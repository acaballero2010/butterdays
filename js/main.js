import { sound } from './sound.js';
import {
  loadStoreConfig,
  storeConfig,
  saveStoreConfig,
  getLiveCatalog,
  getLiveSauces,
  upsertCustomer
} from './storeConfig.js';
import {
  isFirebaseConfigured,
  subscribeToCloudStoreConfig,
  subscribeToAuthChanges,
  subscribeToCustomerOrders
} from './firebase.js';
import { state, loadState, saveState, getFilteredCatalog } from './state.js';
import {
  initHomeFeaturedGrid,
  initPresetBoxes,
  renderDisplayCaseShelf,
  initSauces,
  initRegisterKeys,
  renderBoxSlots,
  clearBox,
  updateOrdersBadge,
  updateTotalsAndUI,
  renderOrdersList,
  switchStorefrontView,
  setBeforeViewSwitchCallback,
  setAdminViewEnterCallback,
  syncStoreBrandingUI
} from './ui.js';
import { cancelActivePour } from './pourEngine.js';
import { setupPointerInteractions } from './interactions.js';
import { setupCheckout, openEditorialCheckoutModal } from './checkout.js';
import { setupAccountAuth, syncAccountUI, getInitials } from './auth.js';

let adminModulePromise = null;
let adminInitialized = false;

async function loadAndRenderAdmin() {
  if (!adminModulePromise) {
    adminModulePromise = import('./admin.js');
  }
  const mod = await adminModulePromise;
  if (!adminInitialized) {
    mod.setupAdminDashboard();
    adminInitialized = true;
  }
  mod.renderAdminDashboard();
}

window.addEventListener('error', () => {
  cancelActivePour();
  document.body.classList.remove('is-grabbing');
});

window.addEventListener('unhandledrejection', () => {
  cancelActivePour();
  document.body.classList.remove('is-grabbing');
});

window.addEventListener('DOMContentLoaded', () => {
  loadStoreConfig();
  loadState();
  syncStoreBrandingUI();
  syncAccountUI();
  updateOrdersBadge();
  setBeforeViewSwitchCallback(() => cancelActivePour());
  setAdminViewEnterCallback(() => loadAndRenderAdmin());

  initHomeFeaturedGrid();
  initPresetBoxes();
  renderDisplayCaseShelf();
  initSauces();
  initRegisterKeys(openEditorialCheckoutModal);
  renderBoxSlots(-1, -1);
  setupPointerInteractions();
  setupCheckout();
  setupAccountAuth();

  // Treat info modal close handlers
  const treatInfoModal = document.getElementById('treat-info-modal');
  const closeTreatInfoBtn = document.getElementById('close-treat-info-btn');
  if (treatInfoModal && closeTreatInfoBtn) {
    const closeInfo = () => {
      treatInfoModal.classList.add('hidden');
      treatInfoModal.classList.remove('flex');
    };
    closeTreatInfoBtn.addEventListener('click', closeInfo);
    treatInfoModal.addEventListener('click', (e) => {
      if (e.target === treatInfoModal) closeInfo();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !treatInfoModal.classList.contains('hidden')) closeInfo();
    });
  }

  // Live Firestore store & Auth session sync when Firebase env vars are configured
  if (isFirebaseConfigured) {
    subscribeToCloudStoreConfig((cloudData) => {
      if (cloudData.catalog) storeConfig.catalog = cloudData.catalog;
      if (cloudData.sauces) storeConfig.sauces = cloudData.sauces;
      if (cloudData.promos) storeConfig.promos = cloudData.promos;
      if (cloudData.loyalty) storeConfig.loyalty = { ...storeConfig.loyalty, ...cloudData.loyalty };
      if (cloudData.store) storeConfig.store = { ...storeConfig.store, ...cloudData.store };
      saveStoreConfig();
      syncStoreBrandingUI();
      renderDisplayCaseShelf();
      initSauces();
      updateTotalsAndUI();
    });

    let unsubOrders = null;
    subscribeToAuthChanges((fbUser) => {
      if (unsubOrders) {
        unsubOrders();
        unsubOrders = null;
      }
      if (fbUser) {
        const displayName = fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Member');
        state.user = {
          uid: fbUser.uid,
          name: displayName,
          email: fbUser.email || '',
          phone: state.user?.phone || '',
          initials: getInitials(displayName)
        };
        upsertCustomer(state.user);
        saveState();
        syncAccountUI();
        updateTotalsAndUI();

        unsubOrders = subscribeToCustomerOrders(fbUser.uid, (cloudOrders) => {
          if (!Array.isArray(cloudOrders) || cloudOrders.length === 0) return;
          const catalog = getLiveCatalog();
          const sauces = getLiveSauces();
          state.orders = cloudOrders.map((ord) => ({
            id: ord.id,
            pickupLabel: ord.pickupLabel,
            total: ord.total,
            paymentMethod: ord.paymentMethod || 'counter',
            paymentStatus: ord.paymentStatus || 'pay_at_counter',
            customerName: ord.customerName || displayName,
            customerEmail: ord.customerEmail || fbUser.email || '',
            promoCode: ord.promoCode || '',
            stage: ord.stage ?? 1,
            createdAt: ord.createdAtText || '',
            items: (ord.items || []).map((it) => {
              const p = catalog.find((c) => c.id === it.id);
              return {
                id: it.id,
                name: it.name || p?.name || 'Bakery Treat',
                svg: p?.svg || '',
                drizzles: (it.drizzleIds || [])
                  .map((dId) => sauces.find((s) => s.id === dId))
                  .filter(Boolean)
              };
            })
          }));
          saveState();
          updateOrdersBadge();
          if (state.activeView === 'orders') renderOrdersList();
        });
      }
    });
  }

  // Clear Box button
  document.getElementById('clear-box-btn').addEventListener('click', clearBox);

  // Sound Mute Toggle
  document.getElementById('sound-toggle').addEventListener('click', () => {
    sound.muted = !sound.muted;
    document.getElementById('icon-sound-on').classList.toggle('hidden', sound.muted);
    document.getElementById('icon-sound-off').classList.toggle('hidden', !sound.muted);
    if (!sound.muted) sound.playKeyClick();
  });

  // Global Storefront Navigation Buttons
  document.addEventListener('click', (e) => {
    const navTarget = e.target.closest('[data-nav]');
    if (navTarget) {
      sound.playKeyClick();
      switchStorefrontView(navTarget.dataset.nav);
    }
  });

  // Display Case Category Filters
  document.querySelectorAll('.case-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playKeyClick();
      state.caseFilter = btn.dataset.filter;
      state.casePage = 0;
      document.querySelectorAll('.case-filter-btn').forEach((b) => {
        b.classList.remove('bg-[#43242b]', 'text-white');
        b.classList.add('text-[#5c353f]', 'hover:bg-[#fce7ef]');
      });
      btn.classList.add('bg-[#43242b]', 'text-white');
      btn.classList.remove('text-[#5c353f]', 'hover:bg-[#fce7ef]');
      renderDisplayCaseShelf();
    });
  });

  // Tray Pagination Arrows
  document.getElementById('case-prev-btn').addEventListener('click', () => {
    if (state.casePage > 0) {
      sound.playKeyClick();
      state.casePage -= 1;
      renderDisplayCaseShelf();
    }
  });

  document.getElementById('case-next-btn').addEventListener('click', () => {
    const totalPages = Math.ceil(getFilteredCatalog().length / 6);
    if (state.casePage < totalPages - 1) {
      sound.playKeyClick();
      state.casePage += 1;
      renderDisplayCaseShelf();
    }
  });
});
