import { sound } from './sound.js';
import { state, saveState } from './state.js';
import { upsertCustomer, getCustomerByEmail, getCustomerTier, storeConfig } from './storeConfig.js';
import { updateTotalsAndUI, showToast, switchStorefrontView } from './ui.js';

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return (parts[0] || 'BD').slice(0, 2).toUpperCase();
}

export function syncAccountUI() {
  const label = document.getElementById('account-btn-label');
  if (label) {
    label.textContent = state.user ? state.user.name : 'Sign In';
  }
}

export function setupAccountAuth() {
  const authModal = document.getElementById('auth-modal');
  const authFormView = document.getElementById('auth-form-view');
  const authProfileView = document.getElementById('auth-profile-view');
  const authForm = document.getElementById('auth-form');
  const tabSignup = document.getElementById('tab-signup');
  const tabSignin = document.getElementById('tab-signin');
  const nameGroup = document.getElementById('auth-name-group');
  const phoneGroup = document.getElementById('auth-phone-group');
  const modalTitle = document.getElementById('auth-modal-title');
  const submitBtn = document.getElementById('auth-submit-btn');
  let isSignUpMode = true;

  const closeAuthModal = () => {
    authModal.classList.add('hidden');
    authModal.classList.remove('flex');
  };

  const openAuthModal = () => {
    sound.playPickup();
    if (state.user) {
      authFormView.classList.add('hidden');
      authProfileView.classList.remove('hidden');
      document.getElementById('profile-avatar-initials').textContent = state.user.initials;
      document.getElementById('profile-display-name').textContent = state.user.name;
      document.getElementById('profile-display-email').textContent = state.user.email;
      const crmRecord = getCustomerByEmail(state.user.email);
      const pts = crmRecord ? crmRecord.points : 25;
      const tier = getCustomerTier(pts);
      const tierEl = document.getElementById('profile-tier-label');
      const ptsEl = document.getElementById('profile-points-label');
      if (tierEl) {
        tierEl.textContent = `${tier} (${storeConfig.loyalty.memberDiscountPct}% Off)`;
      }
      if (ptsEl) {
        ptsEl.textContent = `${pts} Sweet Club pts`;
      }
    } else {
      authFormView.classList.remove('hidden');
      authProfileView.classList.add('hidden');
    }
    authModal.classList.remove('hidden');
    authModal.classList.add('flex');
  };

  document.getElementById('account-btn').addEventListener('click', openAuthModal);
  document.getElementById('hero-join-club-btn').addEventListener('click', openAuthModal);
  document.getElementById('close-auth-modal-btn').addEventListener('click', closeAuthModal);

  authModal.addEventListener('click', (e) => {
    if (e.target === authModal) closeAuthModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !authModal.classList.contains('hidden')) {
      closeAuthModal();
    }
  });

  tabSignup.addEventListener('click', () => {
    isSignUpMode = true;
    tabSignup.classList.add('bg-[#43242b]', 'text-white');
    tabSignup.classList.remove('text-[#5b313a]');
    tabSignin.classList.remove('bg-[#43242b]', 'text-white');
    tabSignin.classList.add('text-[#5b313a]');
    nameGroup.classList.remove('hidden');
    if (phoneGroup) phoneGroup.classList.remove('hidden');
    modalTitle.textContent = 'Create your bakery pass';
    submitBtn.textContent = 'Join Sweet Club & Unlock 10% Off ✨';
  });

  tabSignin.addEventListener('click', () => {
    isSignUpMode = false;
    tabSignin.classList.add('bg-[#43242b]', 'text-white');
    tabSignin.classList.remove('text-[#5b313a]');
    tabSignup.classList.remove('bg-[#43242b]', 'text-white');
    tabSignup.classList.add('text-[#5b313a]');
    nameGroup.classList.add('hidden');
    if (phoneGroup) phoneGroup.classList.add('hidden');
    modalTitle.textContent = 'Welcome back, sweet tooth';
    submitBtn.textContent = 'Sign In to Sweet Club ♥';
  });

  authForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const rawEmail = document.getElementById('auth-email-input').value.trim();
    const rawName = document.getElementById('auth-name-input').value.trim();
    const displayName = isSignUpMode && rawName ? rawName : rawEmail.split('@')[0];
    const initials = getInitials(displayName);

    state.user = {
      name: displayName,
      email: rawEmail,
      phone: isSignUpMode ? document.getElementById('auth-phone-input').value.trim() : '',
      initials
    };

    upsertCustomer(state.user);
    saveState();
    syncAccountUI();
    sound.playChaChing();
    closeAuthModal();
    updateTotalsAndUI();
    showToast(
      `Welcome ${displayName}! ${storeConfig.loyalty.memberDiscountPct}% Sweet Club discount applied.`,
      '👑'
    );
  });

  document.getElementById('auth-signout-btn').addEventListener('click', () => {
    state.user = null;
    authForm.reset();
    saveState();
    syncAccountUI();
    closeAuthModal();
    updateTotalsAndUI();
    showToast('Signed out of Sweet Club.', '👋');
  });

  document.getElementById('profile-view-orders-btn').addEventListener('click', () => {
    closeAuthModal();
    switchStorefrontView('orders');
  });
}
