import { sound } from './sound.js';

const STEPS = [
  {
    slot: 0,
    label: 'Rice',
    title: 'PICK YOUR RICE',
    sub: 'Tap or drag a bowl with chopsticks into slot 1',
    items: [
      { id: 'sesame-rice', name: 'Sesame rice', price: 3, emoji: '🍚', img: './assets/bento/sesame-rice.png' },
      { id: 'furikake-rice', name: 'Furikake rice', price: 3, emoji: '🍙', img: './assets/bento/sesame-rice.png' },
      { id: 'garlic-rice', name: 'Garlic butter rice', price: 4, emoji: '🧄', img: './assets/bento/sesame-rice.png' },
      { id: 'multigrain-rice', name: 'Tokyo multigrain', price: 4, emoji: '🌾', img: './assets/bento/sesame-rice.png' }
    ]
  },
  {
    slot: 1,
    label: 'Main',
    title: 'PICK YOUR MAIN',
    sub: 'Choose your crispy katsu or glazed grill centerpiece',
    items: [
      { id: 'chicken-katsu', name: 'Chicken katsu', price: 7, emoji: '🍗', img: './assets/bento/chicken-katsu.png' },
      { id: 'teriyaki-salmon', name: 'Teriyaki salmon', price: 9, emoji: '🐟', img: './assets/bento/teriyaki-salmon.png' },
      { id: 'pork-tonkatsu', name: 'Crispy tonkatsu', price: 8, emoji: '🥩', img: './assets/bento/chicken-katsu.png' },
      { id: 'karaage', name: 'Crispy karaage', price: 7, emoji: '🍤', img: './assets/bento/chicken-katsu.png' }
    ]
  },
  {
    slot: 2,
    label: 'Side',
    title: 'PICK YOUR SIDE',
    sub: 'Pan-seared dumplings or street-style sides',
    items: [
      { id: 'yaki-gyoza', name: 'Yaki gyoza', price: 5, emoji: '🥟', img: './assets/bento/yaki-gyoza.png' },
      { id: 'ebi-tempura', name: 'Ebi tempura', price: 6, emoji: '🍤', img: './assets/bento/yaki-gyoza.png' },
      { id: 'takoyaki', name: 'Osaka takoyaki', price: 5, emoji: '🐙', img: './assets/bento/yaki-gyoza.png' },
      { id: 'age-tofu', name: 'Agedashi tofu', price: 4, emoji: '🧈', img: './assets/bento/tamagoyaki.png' }
    ]
  },
  {
    slot: 3,
    label: 'Sauce',
    title: 'PICK YOUR SAUCE',
    sub: 'A glossy dipping cup for the center well',
    items: [
      {
        id: 'tonkatsu-sauce',
        name: 'Tonkatsu glaze',
        price: 1,
        emoji: '🥢',
        sauceStyle: {
          center: '#5b2209',
          mid: '#341004',
          rim: '#1b0601',
          sheen: 'rgba(255,220,190,0.68)',
          garnish: 'sesame'
        }
      },
      {
        id: 'yuzu-ponzu',
        name: 'Yuzu ponzu',
        price: 1,
        emoji: '🥢',
        sauceStyle: {
          center: '#92400e',
          mid: '#642608',
          rim: '#361102',
          sheen: 'rgba(255,245,190,0.72)',
          garnish: 'yuzu'
        }
      },
      {
        id: 'spicy-mayo',
        name: 'Spicy mentaiko',
        price: 1,
        emoji: '🥢',
        sauceStyle: {
          center: '#f79c6e',
          mid: '#ea6c3c',
          rim: '#c2411c',
          sheen: 'rgba(255,245,235,0.78)',
          garnish: 'chili'
        }
      },
      {
        id: 'sesame-tare',
        name: 'Roasted sesame',
        price: 1,
        emoji: '🥢',
        sauceStyle: {
          center: '#d8a468',
          mid: '#b0783c',
          rim: '#7c4d1e',
          sheen: 'rgba(255,246,225,0.72)',
          garnish: 'sesame'
        }
      }
    ]
  },
  {
    slot: 4,
    label: 'Pickles',
    title: 'PICK YOUR PICKLE',
    sub: 'Crisp tsukemono to balance every bite',
    items: [
      { id: 'cucumber-pickles', name: 'Cucumber pickles', price: 2, emoji: '🥒', img: './assets/bento/cucumber-pickles.png' },
      { id: 'takuan', name: 'Takuan radish', price: 2, emoji: '🟡', img: './assets/bento/takuan.png' },
      { id: 'kimchi', name: 'House kimchi', price: 2, emoji: '🌶️', img: './assets/bento/kimchi.png' },
      { id: 'edamame', name: 'Salted edamame', price: 2, emoji: '🫛', img: './assets/bento/edamame.png' }
    ]
  },
  {
    slot: 5,
    label: 'Extra',
    title: 'PICK YOUR EXTRA',
    sub: 'Finish your bento with sweet tamago or crisp sides',
    items: [
      { id: 'tamagoyaki', name: 'Tamagoyaki roll', price: 3, emoji: '🍳', img: './assets/bento/tamagoyaki.png' },
      { id: 'edamame-extra', name: 'Sea-salt edamame', price: 2, emoji: '🫛', img: './assets/bento/edamame.png' },
      { id: 'takuan-extra', name: 'Golden takuan', price: 2, emoji: '🟡', img: './assets/bento/takuan.png' },
      { id: 'kimchi-extra', name: 'Aged kimchi', price: 2, emoji: '🌶️', img: './assets/bento/kimchi.png' }
    ]
  }
];

const nigiState = {
  activeStep: 0,
  slots: Array(6).fill(null)
};

function renderGlossySauceSvg(s, sizeClass) {
  let garnishMarkup = '';
  if (s.garnish === 'sesame') {
    garnishMarkup = `
      <ellipse cx="42" cy="40" rx="2.4" ry="1.3" transform="rotate(-25 42 40)" fill="#fff7e0"/>
      <ellipse cx="58" cy="46" rx="2.2" ry="1.2" transform="rotate(35 58 46)" fill="#f7e3b5"/>
      <ellipse cx="48" cy="60" rx="2.3" ry="1.2" transform="rotate(12 48 60)" fill="#fff7e0"/>
      <ellipse cx="64" cy="57" rx="2.1" ry="1.1" transform="rotate(-40 64 57)" fill="#f5dca4"/>
      <ellipse cx="38" cy="54" rx="2.0" ry="1.1" transform="rotate(60 38 54)" fill="#2d1a10"/>
      <ellipse cx="54" cy="36" rx="1.9" ry="1.0" transform="rotate(-15 54 36)" fill="#2d1a10"/>
    `;
  } else if (s.garnish === 'yuzu') {
    garnishMarkup = `
      <path d="M40,42 Q46,39 50,43" fill="none" stroke="#fde047" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M56,56 Q62,53 65,58" fill="none" stroke="#facc15" stroke-width="2" stroke-linecap="round"/>
      <circle cx="46" cy="58" r="2.2" fill="#84cc16" opacity="0.9"/>
      <circle cx="58" cy="41" r="1.8" fill="#fef08a"/>
    `;
  } else if (s.garnish === 'chili') {
    garnishMarkup = `
      <circle cx="44" cy="44" r="1.8" fill="#b91c1c"/>
      <circle cx="57" cy="48" r="1.6" fill="#991b1b"/>
      <circle cx="50" cy="58" r="1.9" fill="#dc2626"/>
      <circle cx="42" cy="56" r="1.4" fill="#15803d"/>
      <circle cx="58" cy="39" r="1.5" fill="#15803d"/>
      <path d="M36,52 C42,42 58,42 64,52" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2.6" stroke-linecap="round"/>
    `;
  }

  const gradId = `sauce_${s.center.replace('#', '')}_${s.garnish}`;
  return `
    <svg viewBox="0 0 100 100" class="${sizeClass} pointer-events-none drop-shadow-[0_4px_6px_rgba(0,0,0,0.28)]" aria-hidden="true">
      <defs>
        <radialGradient id="${gradId}" cx="42%" cy="38%" r="58%">
          <stop offset="0%" stop-color="${s.center}"/>
          <stop offset="68%" stop-color="${s.mid}"/>
          <stop offset="100%" stop-color="${s.rim}"/>
        </radialGradient>
      </defs>
      <!-- Glossy Liquid Pool with Meniscus Rim -->
      <circle cx="50" cy="50" r="44" fill="url(#${gradId})" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/>
      <!-- Soft Liquid Surface Depth Ring -->
      <circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>
      <!-- Curved Studio Window Specular Reflection -->
      <path d="M24,36 C30,22 46,16 62,20" fill="none" stroke="${s.sheen}" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M22,46 C23,41 25,37 28,34" fill="none" stroke="${s.sheen}" stroke-width="2.8" stroke-linecap="round" opacity="0.7"/>
      <ellipse cx="68" cy="68" rx="9" ry="4" transform="rotate(-35 68 68)" fill="rgba(255,255,255,0.16)"/>
      ${garnishMarkup}
    </svg>
  `;
}

function renderDishVisual(item, sizeClass = 'w-full h-full') {
  if (item.img) {
    return `
      <img
        src="${item.img}"
        alt="${item.name}"
        draggable="false"
        onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"
        class="${sizeClass} object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.35)] pointer-events-none"
      />
      <div class="hidden ${sizeClass} items-center justify-center text-3xl">${item.emoji}</div>
    `;
  }
  if (item.sauceStyle) {
    return renderGlossySauceSvg(item.sauceStyle, sizeClass);
  }
  if (item.color) {
    return `
      <div class="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center text-2xl shadow-inner border-2 border-white/60 pointer-events-none" style="background: radial-gradient(circle at 35% 30%, rgba(255,255,255,0.45), ${item.color});">
        ${item.emoji}
      </div>
    `;
  }
  return `<span class="text-3xl pointer-events-none">${item.emoji}</span>`;
}

let toastTimer = null;
function showNigiToast(msg) {
  const el = document.getElementById('nigi-toast');
  const txt = document.getElementById('nigi-toast-text');
  if (!el || !txt) return;
  txt.textContent = msg;
  el.classList.remove('opacity-0', '-translate-y-2');
  el.classList.add('opacity-100', 'translate-y-0');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('opacity-0', '-translate-y-2');
    el.classList.remove('opacity-100', 'translate-y-0');
  }, 2000);
}

function getTotal() {
  return nigiState.slots.reduce((sum, it) => sum + (it ? it.price : 0), 0);
}

function selectDishForStep(stepIdx, itemId) {
  const step = STEPS[stepIdx];
  if (!step) return;
  const item = step.items.find((i) => i.id === itemId);
  if (!item) return;

  nigiState.slots[step.slot] = item;
  sound.playDrop();
  showNigiToast(`Added ${item.name} (+$${item.price})`);

  // Auto-advance to the next empty step for effortless guided packing
  const nextEmpty = STEPS.findIndex((s) => nigiState.slots[s.slot] === null);
  if (nextEmpty !== -1) {
    nigiState.activeStep = nextEmpty;
  }

  renderAll(step.slot);
}

function renderTurntable() {
  const step = STEPS[nigiState.activeStep];
  document.getElementById('nigi-step-badge').textContent = `STEP ${nigiState.activeStep + 1} / 6`;
  document.getElementById('nigi-plaque-step').textContent = `STEP ${nigiState.activeStep + 1} / 6`;
  document.getElementById('nigi-plaque-title').textContent = step.title;
  document.getElementById('nigi-plaque-sub').textContent = step.sub;

  const grid = document.getElementById('nigi-dishes-grid');
  grid.innerHTML = step.items
    .map(
      (item) => `
      <div class="flex flex-col items-center gap-1.5">
        <div
          class="dish-bowl-draggable ceramic-bowl w-24 h-24 sm:w-28 sm:h-28 rounded-full p-2.5 flex items-center justify-center relative"
          role="button"
          tabindex="0"
          data-step="${nigiState.activeStep}"
          data-dish-id="${item.id}"
          title="Tap or drag ${item.name} ($${item.price})"
        >
          ${renderDishVisual(item, 'w-[86%] h-[86%]')}
        </div>
        <span class="bg-white/95 border border-[#18181b] rounded-sm px-2 py-0.5 text-[10px] font-mono-receipt font-bold text-[#18181b] shadow-sm text-center leading-tight">
          ${item.name.toUpperCase()} · $${item.price}
        </span>
      </div>
    `
    )
    .join('');
}

function renderBentoCompartments(popSlot = -1) {
  const activeSlot = STEPS[nigiState.activeStep].slot;
  document.querySelectorAll('.bento-compartment').forEach((el) => {
    const slotIdx = Number(el.dataset.slot);
    const item = nigiState.slots[slotIdx];
    const stepDef = STEPS.find((s) => s.slot === slotIdx);

    el.classList.toggle('active-step', slotIdx === activeSlot);

    if (item) {
      el.innerHTML = `
        <div class="relative w-full h-full flex items-center justify-center group ${popSlot === slotIdx ? 'animate-bento-pop' : ''}">
          ${renderDishVisual(item, 'w-[92%] h-[92%]')}
          <button
            type="button"
            data-clear-slot="${slotIdx}"
            aria-label="Remove ${item.name}"
            class="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#18181b]/90 hover:bg-[#f6d436] hover:text-[#18181b] text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition flex items-center justify-center cursor-pointer z-20"
          >
            ×
          </button>
        </div>
      `;
    } else {
      el.innerHTML = `
        <div class="flex flex-col items-center justify-center text-center pointer-events-none opacity-80">
          <span class="w-6 h-6 rounded-full bg-[#18181b]/75 text-[#f6d436] font-mono-receipt text-[11px] font-bold flex items-center justify-center">
            ${slotIdx + 1}
          </span>
          <span class="text-[9px] font-bold uppercase tracking-wider text-white/75 mt-1">${stepDef?.label || ''}</span>
        </div>
      `;
    }
  });

  document.querySelectorAll('[data-clear-slot]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const s = Number(btn.dataset.clearSlot);
      nigiState.slots[s] = null;
      nigiState.activeStep = STEPS.findIndex((st) => st.slot === s);
      sound.playRemove();
      renderAll();
    });
  });
}

function renderStepPills() {
  const pillsEl = document.getElementById('nigi-step-pills');
  pillsEl.innerHTML = STEPS.map((s, idx) => {
    const filled = Boolean(nigiState.slots[s.slot]);
    const active = idx === nigiState.activeStep;
    return `
      <button
        type="button"
        data-jump-step="${idx}"
        class="px-3 py-1 rounded-full text-[11px] font-extrabold border-2 transition cursor-pointer ${
          active
            ? 'bg-[#f6d436] text-[#18181b] border-[#18181b] shadow-md'
            : filled
              ? 'bg-[#18181b] text-white border-white/30'
              : 'bg-white/90 text-[#18181b] border-[#18181b]/40 hover:bg-white'
        }"
      >
        ${idx + 1}. ${s.label}${filled ? ' ✓' : ''}
      </button>
    `;
  }).join('');

  pillsEl.querySelectorAll('[data-jump-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sound.playKeyClick();
      nigiState.activeStep = Number(btn.dataset.jumpStep);
      renderAll();
    });
  });
}

function renderReceipt() {
  const linesEl = document.getElementById('nigi-receipt-lines');
  const totalEl = document.getElementById('nigi-receipt-total');
  const packBtn = document.getElementById('nigi-pack-btn');
  const clearBtn = document.getElementById('nigi-clear-btn');

  linesEl.innerHTML = STEPS.map((step) => {
    const item = nigiState.slots[step.slot];
    if (item) {
      return `
        <div class="flex items-center justify-between gap-2 text-[#18181b]">
          <span class="truncate font-bold">${item.name}</span>
          <span class="shrink-0">$${item.price}</span>
        </div>
      `;
    }
    return `
      <div class="flex items-center justify-between gap-2 text-[#94a3b8]">
        <span>${step.label}</span>
        <span>---</span>
      </div>
    `;
  }).join('');

  const total = getTotal();
  const filledCount = nigiState.slots.filter(Boolean).length;
  totalEl.textContent = `$${total}`;
  packBtn.disabled = filledCount === 0;
  clearBtn.classList.toggle('hidden', filledCount === 0);
}

function renderAll(popSlot = -1) {
  renderTurntable();
  renderBentoCompartments(popSlot);
  renderStepPills();
  renderReceipt();
}

function setupChopsticksDragAndTap() {
  const dragGhost = document.getElementById('nigi-drag-ghost');
  const bentoBox = document.getElementById('nigi-bento-box');
  let drag = null;

  document.addEventListener('pointerdown', (e) => {
    if (drag) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const bowl = e.target.closest('.dish-bowl-draggable');
    if (!bowl) return;

    e.preventDefault();
    sound.playPickup();
    const stepIdx = Number(bowl.dataset.step);
    const dishId = bowl.dataset.dishId;
    const item = STEPS[stepIdx]?.items.find((i) => i.id === dishId);
    if (!item) return;

    drag = { bowl, stepIdx, dishId, item, startX: e.clientX, startY: e.clientY, moved: false, pointerId: e.pointerId };
    try {
      bowl.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  });

  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8) {
      drag.moved = true;
      document.body.classList.add('nigi-grabbing');
      dragGhost.innerHTML = renderDishVisual(drag.item, 'w-20 h-20');
      dragGhost.style.display = 'block';
      drag.bowl.style.opacity = '0.4';
    }
    if (drag.moved) {
      dragGhost.style.left = `${e.clientX}px`;
      dragGhost.style.top = `${e.clientY}px`;
      const r = bentoBox.getBoundingClientRect();
      const over = e.clientX >= r.left - 20 && e.clientX <= r.right + 20 && e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20;
      bentoBox.classList.toggle('drag-over', over);
    }
  });

  const finish = (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const d = drag;
    drag = null;
    document.body.classList.remove('nigi-grabbing');
    d.bowl.style.opacity = '1';
    dragGhost.style.display = 'none';
    bentoBox.classList.remove('drag-over');

    if (!d.moved) {
      selectDishForStep(d.stepIdx, d.dishId);
      return;
    }

    const r = bentoBox.getBoundingClientRect();
    if (e.clientX >= r.left - 24 && e.clientX <= r.right + 24 && e.clientY >= r.top - 24 && e.clientY <= r.bottom + 24) {
      selectDishForStep(d.stepIdx, d.dishId);
    }
  };

  document.addEventListener('pointerup', finish);
  document.addEventListener('pointercancel', finish);

  // Click any bento compartment to jump straight to that step
  document.querySelectorAll('.bento-compartment').forEach((el) => {
    el.addEventListener('click', () => {
      const slotIdx = Number(el.dataset.slot);
      const stepIdx = STEPS.findIndex((s) => s.slot === slotIdx);
      if (stepIdx !== -1) {
        sound.playKeyClick();
        nigiState.activeStep = stepIdx;
        renderAll();
      }
    });
  });
}

window.addEventListener('DOMContentLoaded', () => {
  renderAll();
  setupChopsticksDragAndTap();

  document.getElementById('nigi-step-prev').addEventListener('click', () => {
    sound.playKeyClick();
    nigiState.activeStep = (nigiState.activeStep - 1 + STEPS.length) % STEPS.length;
    renderAll();
  });

  document.getElementById('nigi-step-next').addEventListener('click', () => {
    sound.playKeyClick();
    nigiState.activeStep = (nigiState.activeStep + 1) % STEPS.length;
    renderAll();
  });

  document.getElementById('nigi-preset-btn').addEventListener('click', () => {
    STEPS.forEach((s) => {
      nigiState.slots[s.slot] = s.items[0];
    });
    sound.playChaChing();
    showNigiToast("Chef's Omakase Bento packed!");
    renderAll();
  });

  document.getElementById('nigi-clear-btn').addEventListener('click', () => {
    nigiState.slots = Array(6).fill(null);
    nigiState.activeStep = 0;
    sound.playRemove();
    renderAll();
  });

  const soundBtn = document.getElementById('nigi-sound-toggle');
  soundBtn.addEventListener('click', () => {
    sound.muted = !sound.muted;
    soundBtn.textContent = sound.muted ? '🔇' : '🔊';
    if (!sound.muted) sound.playKeyClick();
  });

  // Checkout Modal
  const modal = document.getElementById('nigi-checkout-modal');
  const formView = document.getElementById('nigi-modal-form');
  const confirmedView = document.getElementById('nigi-modal-confirmed');

  const closeModal = () => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  };

  document.getElementById('nigi-pack-btn').addEventListener('click', () => {
    sound.playPickup();
    formView.classList.remove('hidden');
    confirmedView.classList.add('hidden');
    confirmedView.classList.remove('flex');

    const filled = nigiState.slots.filter(Boolean);
    document.getElementById('nigi-modal-summary').innerHTML = filled
      .map(
        (it) => `
        <div class="flex items-center justify-between">
          <span>${it.emoji} ${it.name}</span>
          <span class="font-bold">$${it.price}</span>
        </div>
      `
      )
      .join('');
    document.getElementById('nigi-modal-total').textContent = `$${getTotal()}`;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  });

  document.getElementById('nigi-close-modal').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.getElementById('nigi-confirm-order-btn').addEventListener('click', () => {
    sound.playChaChing();
    document.getElementById('nigi-order-num').textContent = String(Math.floor(8000 + Math.random() * 1999));
    formView.classList.add('hidden');
    confirmedView.classList.remove('hidden');
    confirmedView.classList.add('flex');
    nigiState.slots = Array(6).fill(null);
    nigiState.activeStep = 0;
    renderAll();
  });

  document.getElementById('nigi-new-bento-btn').addEventListener('click', () => {
    sound.playKeyClick();
    closeModal();
  });
});
