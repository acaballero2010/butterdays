import { sound } from './sound.js';
import { state, saveState } from './state.js';
import { upsertCustomer, getCustomerByEmail, getCustomerTier, storeConfig } from './storeConfig.js';
import {
  isFirebaseConfigured,
  firebaseSignUp,
  firebaseSignIn,
  firebaseGoogleSignIn,
  firebaseResetPassword,
  firebaseSignOut
} from './firebase.js';
import { updateTotalsAndUI, showToast, switchStorefrontView } from './ui.js';

export function getInitials(name) {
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

function friendlyAuthError(err) {
  const code = err?.code || '';
  if (code.includes('email-already-in-use')) return 'That email is already registered — try Sign In.';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
    return 'Incorrect email or password.';
  }
  if (code.includes('weak-password')) return 'Password must be at least 6 characters.';
  if (code.includes('operation-not-allowed')) {
    return 'Enable Email/Password sign-in in Firebase Console → Authentication.';
  }
  return err?.message || 'Could not sign in right now.';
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
  const errorMsg = document.getElementById('auth-error-msg');
  const forgotBtn = document.getElementById('auth-forgot-btn');
  const googleBtn = document.getElementById('auth-google-btn');
  let isSignUpMode = true;

  const closeAuthModal = () => {
    authModal.classList.add('hidden');
    authModal.classList.remove('flex');
    if (errorMsg) errorMsg.textContent = '';
  };

  const openAuthModal = () => {
    sound.playPickup();
    if (errorMsg) errorMsg.textContent = '';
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
    if (errorMsg) errorMsg.textContent = '';
    tabSignup.classList.add('bg-[#43242b]', 'text-white');
    tabSignup.classList.remove('text-[#5b313a]');
    tabSignin.classList.remove('bg-[#43242b]', 'text-white');
    tabSignin.classList.add('text-[#5b313a]');
    nameGroup.classList.remove('hidden');
    if (phoneGroup) phoneGroup.classList.remove('hidden');
    if (forgotBtn) forgotBtn.classList.add('hidden');
    modalTitle.textContent = 'Create your bakery pass';
    submitBtn.textContent = `Join Sweet Club & Unlock ${storeConfig.loyalty.memberDiscountPct}% Off ✨`;
  });

  tabSignin.addEventListener('click', () => {
    isSignUpMode = false;
    if (errorMsg) errorMsg.textContent = '';
    tabSignin.classList.add('bg-[#43242b]', 'text-white');
    tabSignin.classList.remove('text-[#5b313a]');
    tabSignup.classList.remove('bg-[#43242b]', 'text-white');
    tabSignup.classList.add('text-[#5b313a]');
    nameGroup.classList.add('hidden');
    if (phoneGroup) phoneGroup.classList.add('hidden');
    if (forgotBtn) forgotBtn.classList.remove('hidden');
    modalTitle.textContent = 'Welcome back, sweet tooth';
    submitBtn.textContent = 'Sign In to Sweet Club ♥';
  });

  if (forgotBtn) {
    forgotBtn.addEventListener('click', async () => {
      const email = document.getElementById('auth-email-input').value.trim();
      if (!email) {
        if (errorMsg) errorMsg.textContent = 'Enter your email address above first.';
        return;
      }
      if (!isFirebaseConfigured) {
        showToast('Password reset requires Firebase Auth.', '✉️');
        return;
      }
      try {
        await firebaseResetPassword(email);
        if (errorMsg) errorMsg.textContent = '';
        showToast(`Password reset email sent to ${email}!`, '✉️');
      } catch (err) {
        if (errorMsg) errorMsg.textContent = friendlyAuthError(err);
      }
    });
  }

  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      if (errorMsg) errorMsg.textContent = '';
      if (!isFirebaseConfigured) {
        showToast('Configure Firebase Auth to enable Google Sign-In.', '🔐');
        return;
      }
      try {
        const fbUser = await firebaseGoogleSignIn();
        if (!fbUser) return;
        const displayName = fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'Member');
        state.user = {
          uid: fbUser.uid,
          name: displayName,
          email: fbUser.email || '',
          phone: '',
          initials: getInitials(displayName)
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
      } catch (err) {
        sound.playRemove();
        if (errorMsg) {
          errorMsg.textContent =
            err?.code === 'auth/operation-not-allowed'
              ? 'Enable Google provider in Firebase Console → Authentication.'
              : friendlyAuthError(err);
        }
      }
    });
  }

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (errorMsg) errorMsg.textContent = '';

    const rawEmail = document.getElementById('auth-email-input').value.trim();
    const rawPassword = document.getElementById('auth-password-input').value;
    const rawName = document.getElementById('auth-name-input').value.trim();
    const rawPhone = isSignUpMode ? document.getElementById('auth-phone-input').value.trim() : '';

    let displayName = isSignUpMode && rawName ? rawName : rawEmail.split('@')[0];
    let uid = null;

    submitBtn.disabled = true;
    const prevLabel = submitBtn.textContent;
    submitBtn.textContent = isSignUpMode ? 'Creating bakery pass…' : 'Signing in…';

    try {
      if (isFirebaseConfigured) {
        const fbUser = isSignUpMode
          ? await firebaseSignUp(rawEmail, rawPassword, displayName, rawPhone)
          : await firebaseSignIn(rawEmail, rawPassword);
        if (fbUser) {
          uid = fbUser.uid;
          if (fbUser.displayName) displayName = fbUser.displayName;
        }
      }

      const initials = getInitials(displayName);
      state.user = {
        uid,
        name: displayName,
        email: rawEmail,
        phone: rawPhone,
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
    } catch (err) {
      sound.playRemove();
      if (errorMsg) errorMsg.textContent = friendlyAuthError(err);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = prevLabel;
    }
  });

  document.getElementById('auth-signout-btn').addEventListener('click', async () => {
    try {
      await firebaseSignOut();
    } catch {
      // Ignore sign-out errors
    }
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
