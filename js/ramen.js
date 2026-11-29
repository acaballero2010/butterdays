import { sound } from './sound.js';

// Organic tangled cooked ramen noodle mound (44 interwoven glossy strands, never rigid parallel lines)
function svgNoodles(style = 'curly') {
  const palette = {
    curly: { base: '#f4c44e', shadow: '#b57414', mid: '#e2a62c', hi: '#fff4c4', width: 6.2 },
    udon: { base: '#faf3e0', shadow: '#c2ae89', mid: '#e8dbc0', hi: '#ffffff', width: 9.2 },
    straight: { base: '#f7d574', shadow: '#b88820', mid: '#e3b848', hi: '#fff7d6', width: 4.6 },
    soba: { base: '#a8947a', shadow: '#5e4c38', mid: '#877259', hi: '#dcd0be', width: 4.8 }
  }[style] || { base: '#f4c44e', shadow: '#b57414', mid: '#e2a62c', hi: '#fff4c4', width: 6.2 };

  let s = style === 'curly' ? 19 : style === 'udon' ? 47 : style === 'straight' ? 83 : 127;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const strands = [];
  const count = style === 'udon' ? 28 : 46;
  for (let i = 0; i < count; i++) {
    const a1 = rand() * Math.PI * 2;
    const r1 = 18 + rand() * 68;
    const x1 = 100 + Math.cos(a1) * r1;
    const y1 = 100 + Math.sin(a1) * r1;

    const span = (0.7 + rand() * 1.4) * (rand() > 0.5 ? 1 : -1);
    const a2 = a1 + span;
    const r2 = 16 + rand() * 68;
    const x2 = 100 + Math.cos(a2) * r2;
    const y2 = 100 + Math.sin(a2) * r2;

    const midA = (a1 + a2) / 2 + (rand() - 0.5) * 0.7;
    const midR = 14 + rand() * 76;
    const cx1 = 100 + Math.cos(midA - 0.35) * midR;
    const cy1 = 100 + Math.sin(midA - 0.35) * midR;
    const cx2 = 100 + Math.cos(midA + 0.35) * (midR * (0.75 + rand() * 0.45));
    const cy2 = 100 + Math.sin(midA + 0.35) * (midR * (0.75 + rand() * 0.45));

    const d = `M ${x1.toFixed(1)},${y1.toFixed(1)} C ${cx1.toFixed(1)},${cy1.toFixed(1)} ${cx2.toFixed(1)},${cy2.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
    const shade = i < count * 0.4 ? palette.mid : palette.base;
    strands.push(
      `<path d="${d}" fill="none" stroke="${palette.shadow}" stroke-width="${(palette.width + 2.6).toFixed(1)}" stroke-linecap="round" opacity="0.88"/>`,
      `<path d="${d}" fill="none" stroke="${shade}" stroke-width="${palette.width.toFixed(1)}" stroke-linecap="round"/>`,
      `<path d="${d}" fill="none" stroke="${palette.hi}" stroke-width="${Math.max(1.3, palette.width * 0.28).toFixed(1)}" stroke-linecap="round" opacity="0.72"/>`
    );
  }

  return `
    <svg viewBox="0 0 200 200" class="w-[92%] h-[92%] drop-shadow-[0_8px_12px_rgba(0,0,0,0.42)]">
      <defs>
        <clipPath id="noodleClip_${style}"><circle cx="100" cy="100" r="88"/></clipPath>
        <radialGradient id="noodleBed_${style}" cx="45%" cy="42%" r="55%">
          <stop offset="0%" stop-color="${palette.mid}"/>
          <stop offset="100%" stop-color="${palette.shadow}"/>
        </radialGradient>
      </defs>
      <g clip-path="url(#noodleClip_${style})">
        <circle cx="100" cy="100" r="85" fill="url(#noodleBed_${style})"/>
        ${strands.join('')}
      </g>
    </svg>
  `;
}

// Centered generous topping SVGs (look full inside the 96px ceramic bowls AND positioned cleanly inside the ramen bowl!)
function svgShiitake() {
  const slice = (x, y, rot, sc = 1) => `
    <g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})">
      <path d="M -26,8 C -26,-16 26,-16 26,8 C 16,15 -16,15 -26,8 Z" fill="#3a1909" stroke="#1c0a03" stroke-width="1.6"/>
      <path d="M -20,7 C -18,-8 18,-8 20,7 C 12,11 -12,11 -20,7 Z" fill="#cf9960"/>
      <path d="M -14,5 C -11,-2 11,-2 14,5" fill="none" stroke="#854b1e" stroke-width="1.8"/>
      <path d="M -16,-4 C -5,-12 9,-12 17,-4" fill="none" stroke="rgba(255,235,205,0.52)" stroke-width="2.4" stroke-linecap="round"/>
    </g>
  `;
  return `
    <svg viewBox="0 0 120 120" class="w-full h-full drop-shadow-[0_5px_7px_rgba(0,0,0,0.44)]">
      ${slice(44, 42, -28, 1.05)}${slice(76, 36, -8, 1.0)}${slice(38, 72, -38, 1.05)}${slice(72, 68, -16, 1.08)}${slice(56, 92, -22, 1.0)}
    </svg>
  `;
}

function svgChashu() {
  const piece = (x, y, rot) => `
    <g transform="translate(${x} ${y}) rotate(${rot})">
      <ellipse cx="0" cy="0" rx="34" ry="24" fill="#6b3018" stroke="#361206" stroke-width="2.6"/>
      <ellipse cx="0" cy="0" rx="28" ry="19" fill="#d88f6a"/>
      <path d="M -18,-6 C -6,-15 15,-10 20,3 C 15,13 -10,13 -18,3" fill="none" stroke="#f8e1cc" stroke-width="5.5" stroke-linecap="round" opacity="0.88"/>
      <ellipse cx="-10" cy="-5" rx="6" ry="3" fill="rgba(255,255,255,0.38)"/>
    </g>
  `;
  return `
    <svg viewBox="0 0 120 120" class="w-full h-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.44)]">
      ${piece(48, 46, -20)}${piece(70, 74, 10)}
    </svg>
  `;
}

function svgKatsuTop() {
  return `<img src="./assets/bento/chicken-katsu.png" alt="Crispy katsu" draggable="false" class="w-[62%] h-[62%] -translate-x-5 -translate-y-2 object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)] pointer-events-none"/>`;
}

function svgSalmonTop() {
  return `<img src="./assets/bento/teriyaki-salmon.png" alt="Teriyaki salmon" draggable="false" class="w-[60%] h-[60%] -translate-x-5 -translate-y-2 object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)] pointer-events-none"/>`;
}

function svgScallions() {
  const rings = [
    [118, 80, 6], [132, 76, 5.5], [142, 88, 6], [124, 94, 6.5], [136, 98, 5.5],
    [112, 92, 5], [128, 108, 6], [144, 104, 5], [120, 104, 5.5], [134, 86, 6],
    [116, 70, 5], [146, 95, 5.5], [126, 72, 5.5], [138, 110, 5], [110, 82, 5]
  ];
  return `
    <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_4px_5px_rgba(0,0,0,0.32)]">
      ${rings
        .map(
          ([x, y, r], i) => `
        <circle cx="${x}" cy="${y}" r="${r}" fill="${i % 2 === 0 ? '#4d9e36' : '#6cc24a'}" stroke="#2d631e" stroke-width="1.1"/>
        <circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#e9f9dc"/>
      `
        )
        .join('')}
    </svg>
  `;
}

function svgBokChoy() {
  return `
    <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_5px_6px_rgba(0,0,0,0.35)]">
      <g transform="translate(128 92) rotate(22)">
        <path d="M 0,28 C -22,12 -26,-18 -8,-28 C 4,-34 24,-22 22,2 C 20,16 10,24 0,28 Z" fill="#2e7d32" stroke="#1b5e20" stroke-width="1.8"/>
        <path d="M 0,26 C -8,14 -8,-4 0,-18 C 8,-4 8,14 0,26 Z" fill="#dcfce7"/>
        <path d="M 0,22 L 0,-14" stroke="#86efac" stroke-width="2"/>
      </g>
    </svg>
  `;
}

function svgCorn() {
  const kernels = [
    [116, 82], [126, 78], [136, 84], [122, 92], [132, 94], [142, 92],
    [118, 102], [128, 104], [138, 102], [126, 86], [136, 76], [114, 92]
  ];
  return `
    <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_4px_5px_rgba(0,0,0,0.32)]">
      ${kernels
        .map(
          ([x, y]) => `
        <ellipse cx="${x}" cy="${y}" rx="5.5" ry="4.5" fill="#facc15" stroke="#ca8a04" stroke-width="1"/>
        <ellipse cx="${x - 1.5}" cy="${y - 1.2}" rx="2" ry="1.2" fill="#fef9c3"/>
      `
        )
        .join('')}
    </svg>
  `;
}

function svgMenma() {
  const shoots = [
    [118, 78, 18], [128, 88, 28], [136, 98, 12], [122, 102, 34]
  ];
  return `
    <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_4px_5px_rgba(0,0,0,0.35)]">
      ${shoots
        .map(
          ([x, y, rot]) => `
        <rect x="${x - 18}" y="${y - 4}" width="36" height="8" rx="3" transform="rotate(${rot} ${x} ${y})" fill="#d4a359" stroke="#8c5a20" stroke-width="1.3"/>
      `
        )
        .join('')}
    </svg>
  `;
}

function svgJammyEgg() {
  const half = (x, y, rot) => `
    <g transform="translate(${x} ${y}) rotate(${rot})">
      <ellipse cx="0" cy="0" rx="19" ry="24" fill="#d9a066" stroke="#8c5424" stroke-width="1.5"/>
      <ellipse cx="0" cy="0" rx="16.5" ry="21.5" fill="#fffdf8"/>
      <circle cx="0" cy="3" r="10.5" fill="#f97316"/>
      <circle cx="0" cy="3" r="8" fill="#fb923c"/>
      <ellipse cx="-3" cy="-1" rx="3.2" ry="1.8" transform="rotate(-25 -3 -1)" fill="rgba(255,255,255,0.75)"/>
    </g>
  `;
  return `
    <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.42)]">
      ${half(86, 136, -18)}${half(116, 134, 20)}
    </svg>
  `;
}

function svgNori() {
  return `
    <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_6px_8px_rgba(0,0,0,0.45)]">
      <g transform="translate(132 52) rotate(24)">
        <rect x="-24" y="-20" width="48" height="38" rx="3" fill="#14261c" stroke="#0b1710" stroke-width="1.5"/>
        <path d="M -20,-10 L 20,-10 M -20,0 L 20,0 M -20,10 L 20,10" stroke="#223d2d" stroke-width="1.2" opacity="0.7"/>
      </g>
      <g transform="translate(148 64) rotate(36)">
        <rect x="-22" y="-18" width="44" height="34" rx="3" fill="#1b3326" stroke="#0b1710" stroke-width="1.5"/>
      </g>
    </svg>
  `;
}

function svgNarutomaki() {
  const cake = (x, y, rot) => `
    <g transform="translate(${x} ${y}) rotate(${rot})">
      <circle cx="0" cy="0" r="16" fill="#ffffff" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="4 2"/>
      <path d="M 0,0 C 4,-4 9,0 6,5 C 2,10 -7,8 -8,1 C -9,-7 1,-12 9,-7" fill="none" stroke="#f472b6" stroke-width="3" stroke-linecap="round"/>
    </g>
  `;
  return `
    <svg viewBox="0 0 200 200" class="w-full h-full drop-shadow-[0_5px_6px_rgba(0,0,0,0.36)]">
      ${cake(90, 136, -10)}${cake(114, 132, 22)}
    </svg>
  `;
}

function svgBlackGarlic() {
  return `
    <svg viewBox="0 0 200 200" class="w-full h-full">
      <path d="M 48,118 C 72,146 124,148 148,114 C 132,128 84,132 58,112" fill="none" stroke="#18120e" stroke-width="6.5" stroke-linecap="round" opacity="0.88"/>
      <circle cx="64" cy="132" r="4" fill="#18120e" opacity="0.85"/>
      <circle cx="136" cy="126" r="5" fill="#18120e" opacity="0.85"/>
      <circle cx="100" cy="144" r="3.5" fill="#18120e" opacity="0.8"/>
    </svg>
  `;
}

function svgBroth(center, mid, rim, oilColor) {
  const id = `broth_${center.replace('#', '')}`;
  return `
    <svg viewBox="0 0 200 200" class="w-full h-full animate-broth-rise">
      <defs>
        <radialGradient id="${id}" cx="45%" cy="42%" r="55%">
          <stop offset="0%" stop-color="${center}"/>
          <stop offset="70%" stop-color="${mid}"/>
          <stop offset="100%" stop-color="${rim}"/>
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="96" fill="url(#${id})"/>
      <circle cx="46" cy="54" r="5" fill="${oilColor}" opacity="0.55"/>
      <circle cx="156" cy="68" r="4" fill="${oilColor}" opacity="0.5"/>
      <circle cx="144" cy="146" r="6" fill="${oilColor}" opacity="0.45"/>
      <circle cx="54" cy="142" r="3.5" fill="${oilColor}" opacity="0.5"/>
      <path d="M 38,62 C 50,34 84,22 118,28" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="6" stroke-linecap="round"/>
    </svg>
  `;
}

function renderRamenVisual(item, posClass = 'w-[86%] h-[86%]') {
  if (item.img) {
    return `
      <img
        src="${item.img}"
        alt="${item.name}"
        draggable="false"
        onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex'"
        class="${posClass} object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.42)] pointer-events-none"
      />
      <div class="hidden ${posClass} items-center justify-center pointer-events-none">${item.bowlSvg}</div>
    `;
  }
  return `<div class="${posClass} flex items-center justify-center pointer-events-none">${item.bowlSvg}</div>`;
}

const RAMEN_STEPS = [
  {
    key: 'noodle',
    label: 'Noodle',
    title: 'PICK YOUR NOODLE',
    sub: 'Drag your pick into the bowl, or tap to serve.',
    items: [
      { id: 'curly-ramen', name: 'Curly ramen', price: 5, img: './assets/ramen/curly-ramen.png', pos: 'w-[88%] h-[88%]', bowlSvg: svgNoodles('curly') },
      { id: 'thick-udon', name: 'Thick udon', price: 5, img: './assets/ramen/thick-udon.png', pos: 'w-[88%] h-[88%]', bowlSvg: svgNoodles('udon') },
      { id: 'hakata-straight', name: 'Hakata straight', price: 5, img: './assets/ramen/hakata-straight.png', pos: 'w-[88%] h-[88%]', bowlSvg: svgNoodles('straight') },
      { id: 'buckwheat-soba', name: 'Buckwheat soba', price: 6, img: './assets/ramen/buckwheat-soba.png', pos: 'w-[88%] h-[88%]', bowlSvg: svgNoodles('soba') }
    ]
  },
  {
    key: 'protein',
    label: 'Topping',
    title: 'PICK YOUR PROTEIN',
    sub: 'Braised shiitake, torched chashu, or crispy katsu.',
    items: [
      { id: 'shiitake', name: 'Shiitake', price: 3, img: './assets/ramen/shiitake.png', pos: 'w-[54%] h-[54%] -translate-x-7 -translate-y-4', bowlSvg: svgShiitake() },
      { id: 'chashu', name: 'Torched chashu', price: 4, img: './assets/ramen/chashu.png', pos: 'w-[56%] h-[56%] -translate-x-6 -translate-y-3', bowlSvg: svgChashu() },
      { id: 'katsu-top', name: 'Crispy katsu', price: 5, img: './assets/bento/chicken-katsu.png', pos: 'w-[58%] h-[58%] -translate-x-5 -translate-y-2', bowlSvg: svgKatsuTop() },
      { id: 'salmon-top', name: 'Teriyaki salmon', price: 5, img: './assets/bento/teriyaki-salmon.png', pos: 'w-[56%] h-[56%] -translate-x-5 -translate-y-2', bowlSvg: svgSalmonTop() }
    ]
  },
  {
    key: 'greens',
    label: 'Greens',
    title: 'ADD SOME GREENS',
    sub: 'Crisp aromatics & sweet Hokkaido crunch.',
    items: [
      { id: 'scallions', name: 'Scallions', price: 1, img: './assets/ramen/scallions.png', pos: 'w-[44%] h-[44%] translate-x-7 -translate-y-2', bowlSvg: svgScallions() },
      { id: 'bok-choy', name: 'Baby bok choy', price: 2, img: './assets/ramen/bok-choy.png', pos: 'w-[48%] h-[48%] translate-x-7 -translate-y-2', bowlSvg: svgBokChoy() },
      { id: 'sweet-corn', name: 'Buttered corn', price: 1, img: './assets/ramen/sweet-corn.png', pos: 'w-[42%] h-[42%] translate-x-7 -translate-y-2', bowlSvg: svgCorn() },
      { id: 'edamame-top', name: 'Salted edamame', price: 2, img: './assets/bento/edamame.png', pos: 'w-[44%] h-[44%] translate-x-7 -translate-y-2', bowlSvg: svgMenma() }
    ]
  },
  {
    key: 'extra',
    label: 'Extra',
    title: 'ONE LAST EXTRA',
    sub: 'Drag your pick into the bowl, or tap to serve.',
    items: [
      { id: 'jammy-egg', name: 'Jammy egg', price: 2, img: './assets/ramen/jammy-egg.png', pos: 'w-[44%] h-[44%] translate-y-10', bowlSvg: svgJammyEgg() },
      { id: 'roasted-nori', name: 'Roasted nori', price: 1, img: './assets/ramen/roasted-nori.png', pos: 'w-[42%] h-[42%] translate-x-10 -translate-y-12', bowlSvg: svgNori() },
      { id: 'kimchi-extra', name: 'House kimchi', price: 2, img: './assets/bento/kimchi.png', pos: 'w-[40%] h-[40%] translate-y-10', bowlSvg: svgNarutomaki() },
      { id: 'black-garlic', name: 'Black garlic oil', price: 2, img: './assets/ramen/black-garlic.png', pos: 'w-[76%] h-[76%]', bowlSvg: svgBlackGarlic() }
    ]
  },
  {
    key: 'broth',
    label: 'Broth',
    title: 'POUR YOUR BROTH',
    sub: '18-hour simmering broth ladled piping hot.',
    items: [
      { id: 'tonkotsu', name: 'Rich tonkotsu', price: 4, bowlSvg: svgBroth('#f5e1b9', '#d9b578', '#9e7538', '#f97316') },
      { id: 'shoyu', name: 'Tokyo shoyu', price: 3, bowlSvg: svgBroth('#9a4f1c', '#6e320c', '#3d1804', '#facc15') },
      { id: 'spicy-miso', name: 'Red miso spice', price: 4, bowlSvg: svgBroth('#d95326', '#a42e12', '#611606', '#ef4444') },
      { id: 'yuzu-shio', name: 'Yuzu shio', price: 4, bowlSvg: svgBroth('#f7e69c', '#d4b856', '#947a24', '#fef08a') }
    ]
  }
];

const ramenState = {
  activeStep: 0,
  picks: {
    noodle: null,
    protein: null,
    greens: null,
    extra: null,
    broth: null
  }
};

let toastTimer = null;
function showRamenToast(msg) {
  const el = document.getElementById('ramen-toast');
  const txt = document.getElementById('ramen-toast-text');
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

function getRamenTotal() {
  return Object.values(ramenState.picks).reduce((sum, it) => sum + (it ? it.price : 0), 0);
}

function selectRamenItem(stepIdx, itemId) {
  const step = RAMEN_STEPS[stepIdx];
  if (!step) return;
  const item = step.items.find((i) => i.id === itemId);
  if (!item) return;

  ramenState.picks[step.key] = item;
  if (step.key === 'broth') sound.playPour();
  else sound.playDrop();

  showRamenToast(`Added ${item.name} (+$${item.price})`);

  const nextEmpty = RAMEN_STEPS.findIndex((s) => !ramenState.picks[s.key]);
  if (nextEmpty !== -1) {
    ramenState.activeStep = nextEmpty;
  }

  renderAll();
}

function renderTurntable() {
  const step = RAMEN_STEPS[ramenState.activeStep];
  document.getElementById('ramen-step-badge').textContent = `STEP ${ramenState.activeStep + 1} / 5`;
  document.getElementById('ramen-plaque-step').textContent = `STEP ${ramenState.activeStep + 1} / 5`;
  document.getElementById('ramen-plaque-title').textContent = step.title;
  document.getElementById('ramen-plaque-sub').textContent = step.sub;

  const grid = document.getElementById('ramen-dishes-grid');
  grid.innerHTML = step.items
    .map(
      (item) => `
      <div class="flex flex-col items-center gap-1.5">
        <div
          class="dish-bowl-draggable ceramic-bowl relative overflow-hidden"
          role="button"
          tabindex="0"
          data-step="${ramenState.activeStep}"
          data-dish-id="${item.id}"
          title="Tap or drag ${item.name} ($${item.price})"
        >
          <div class="w-full h-full flex items-center justify-center pointer-events-none">${renderRamenVisual(item, 'w-[84%] h-[84%]')}</div>
        </div>
        <span class="bg-white/95 border border-[#18181b] rounded-sm px-2 py-0.5 text-[10px] font-mono-receipt font-bold text-[#18181b] shadow-sm text-center leading-tight">
          ${item.name.toUpperCase()} · $${item.price}
        </span>
      </div>
    `
    )
    .join('');
}

function renderBowl() {
  const hasAny = Object.values(ramenState.picks).some(Boolean);
  document.getElementById('ramen-empty-prompt').classList.toggle('hidden', hasAny);

  ['broth', 'noodle', 'protein', 'greens', 'extra'].forEach((key) => {
    const el = document.getElementById(`layer-${key}`);
    const item = ramenState.picks[key];
    el.innerHTML = item ? renderRamenVisual(item, item.pos || 'w-[84%] h-[84%]') : '';
  });

  document.getElementById('layer-steam').classList.toggle('hidden', !ramenState.picks.broth);
}

function renderStepPills() {
  const pillsEl = document.getElementById('ramen-step-pills');
  pillsEl.innerHTML = RAMEN_STEPS.map((s, idx) => {
    const filled = Boolean(ramenState.picks[s.key]);
    const active = idx === ramenState.activeStep;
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
      ramenState.activeStep = Number(btn.dataset.jumpStep);
      renderAll();
    });
  });
}

function renderReceipt() {
  const linesEl = document.getElementById('ramen-receipt-lines');
  const totalEl = document.getElementById('ramen-receipt-total');
  const orderBtn = document.getElementById('ramen-order-btn');
  const clearBtn = document.getElementById('ramen-clear-btn');

  linesEl.innerHTML = RAMEN_STEPS.map((step) => {
    const item = ramenState.picks[step.key];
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

  const filledCount = Object.values(ramenState.picks).filter(Boolean).length;
  totalEl.textContent = `$${getRamenTotal()}`;
  orderBtn.disabled = filledCount === 0;
  clearBtn.classList.toggle('hidden', filledCount === 0);
}

function renderAll() {
  renderTurntable();
  renderBowl();
  renderStepPills();
  renderReceipt();
}

function setupRamenInteractions() {
  const dragGhost = document.getElementById('nigi-drag-ghost');
  const bowlZone = document.getElementById('ramen-bowl-dropzone');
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
    const item = RAMEN_STEPS[stepIdx]?.items.find((i) => i.id === dishId);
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
      dragGhost.innerHTML = `<div class="w-20 h-20 flex items-center justify-center">${drag.item.bowlSvg}</div>`;
      dragGhost.style.display = 'block';
      drag.bowl.style.opacity = '0.4';
    }
    if (drag.moved) {
      dragGhost.style.left = `${e.clientX}px`;
      dragGhost.style.top = `${e.clientY}px`;
      const r = bowlZone.getBoundingClientRect();
      const over = e.clientX >= r.left - 20 && e.clientX <= r.right + 20 && e.clientY >= r.top - 20 && e.clientY <= r.bottom + 20;
      bowlZone.classList.toggle('drag-over', over);
    }
  });

  const finish = (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const d = drag;
    drag = null;
    document.body.classList.remove('nigi-grabbing');
    d.bowl.style.opacity = '1';
    dragGhost.style.display = 'none';
    bowlZone.classList.remove('drag-over');

    if (!d.moved) {
      selectRamenItem(d.stepIdx, d.dishId);
      return;
    }

    const r = bowlZone.getBoundingClientRect();
    if (e.clientX >= r.left - 24 && e.clientX <= r.right + 24 && e.clientY >= r.top - 24 && e.clientY <= r.bottom + 24) {
      selectRamenItem(d.stepIdx, d.dishId);
    }
  };

  document.addEventListener('pointerup', finish);
  document.addEventListener('pointercancel', finish);
}

window.addEventListener('DOMContentLoaded', () => {
  renderAll();
  setupRamenInteractions();

  document.getElementById('ramen-step-prev').addEventListener('click', () => {
    sound.playKeyClick();
    ramenState.activeStep = (ramenState.activeStep - 1 + RAMEN_STEPS.length) % RAMEN_STEPS.length;
    renderAll();
  });

  document.getElementById('ramen-step-next').addEventListener('click', () => {
    sound.playKeyClick();
    ramenState.activeStep = (ramenState.activeStep + 1) % RAMEN_STEPS.length;
    renderAll();
  });

  document.getElementById('ramen-preset-btn').addEventListener('click', () => {
    RAMEN_STEPS.forEach((s) => {
      ramenState.picks[s.key] = s.items[0];
    });
    sound.playPour();
    showRamenToast('Tokyo Classic Ramen Bowl ladled hot!');
    renderAll();
  });

  document.getElementById('ramen-clear-btn').addEventListener('click', () => {
    ramenState.picks = { noodle: null, protein: null, greens: null, extra: null, broth: null };
    ramenState.activeStep = 0;
    sound.playRemove();
    renderAll();
  });

  const soundBtn = document.getElementById('ramen-sound-toggle');
  soundBtn.addEventListener('click', () => {
    sound.muted = !sound.muted;
    soundBtn.textContent = sound.muted ? '🔇' : '🔊';
    if (!sound.muted) sound.playKeyClick();
  });

  // Checkout Modal
  const modal = document.getElementById('ramen-checkout-modal');
  const formView = document.getElementById('ramen-modal-form');
  const confirmedView = document.getElementById('ramen-modal-confirmed');

  const closeModal = () => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
  };

  document.getElementById('ramen-order-btn').addEventListener('click', () => {
    sound.playPickup();
    formView.classList.remove('hidden');
    confirmedView.classList.add('hidden');
    confirmedView.classList.remove('flex');

    const filled = RAMEN_STEPS.map((s) => ramenState.picks[s.key]).filter(Boolean);
    document.getElementById('ramen-modal-summary').innerHTML = filled
      .map(
        (it) => `
        <div class="flex items-center justify-between">
          <span>${it.name}</span>
          <span class="font-bold">$${it.price}</span>
        </div>
      `
      )
      .join('');
    document.getElementById('ramen-modal-total').textContent = `$${getRamenTotal()}`;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
  });

  document.getElementById('ramen-close-modal').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.getElementById('ramen-confirm-btn').addEventListener('click', () => {
    sound.playChaChing();
    document.getElementById('ramen-order-num').textContent = String(Math.floor(5000 + Math.random() * 4999));
    formView.classList.add('hidden');
    confirmedView.classList.remove('hidden');
    confirmedView.classList.add('flex');
    ramenState.picks = { noodle: null, protein: null, greens: null, extra: null, broth: null };
    ramenState.activeStep = 0;
    renderAll();
  });

  document.getElementById('ramen-new-btn').addEventListener('click', () => {
    sound.playKeyClick();
    closeModal();
  });
});
