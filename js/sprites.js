/**
 * Procedural 3D heightmap-shaded bakery sprite generator and SVG drizzle overlay.
 */

function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function valueNoise2D(x, y, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const hash = (ix, iy) => {
    let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
    n = (n ^ (n >> 13)) * 1274126177;
    return ((n ^ (n >> 16)) >>> 0) / 4294967296;
  };
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

function fbm2D(x, y, seed) {
  return (
    0.55 * valueNoise2D(x, y, seed) +
    0.30 * valueNoise2D(x * 2.15, y * 2.15, seed + 17) +
    0.15 * valueNoise2D(x * 4.4, y * 4.4, seed + 43)
  );
}

const PALETTES = {
  'cinnamon-roll': {
    hi: [248, 198, 132], mid: [198, 118, 52], rim: [122, 54, 16], crack: [64, 22, 6]
  },
  'classic-og': {
    hi: [248, 208, 140], mid: [204, 134, 62], rim: [132, 68, 20], crack: [72, 32, 8]
  },
  'butter-croissant': {
    hi: [252, 206, 126], mid: [214, 134, 46], rim: [142, 68, 14], crack: [82, 34, 6]
  },
  'cardamom-knot': {
    hi: [244, 194, 124], mid: [194, 118, 48], rim: [120, 56, 16], crack: [66, 26, 6]
  },
  'strawberry-danish': {
    hi: [250, 204, 132], mid: [212, 136, 52], rim: [140, 68, 18], crack: [78, 32, 6]
  },
  'chocolate-babka': {
    hi: [236, 178, 112], mid: [176, 102, 42], rim: [96, 42, 14], crack: [36, 12, 5]
  },
  'blackout-cookie': {
    hi: [126, 78, 58], mid: [66, 34, 22], rim: [36, 15, 9], crack: [16, 5, 2]
  },
  'red-velvet-cookie': {
    hi: [224, 64, 86], mid: [152, 22, 38], rim: [96, 10, 22], crack: [52, 4, 10]
  },
  'bday-bomb': {
    hi: [254, 224, 158], mid: [226, 164, 78], rim: [168, 104, 34], crack: [110, 62, 16]
  },
  'biscoff-crunch': {
    hi: [242, 188, 116], mid: [196, 126, 54], rim: [138, 76, 24], crack: [84, 42, 10]
  },
  'carapretz-cookie': {
    hi: [248, 198, 124], mid: [206, 134, 54], rim: [144, 80, 22], crack: [88, 44, 10]
  },
  'uji-matcha': {
    hi: [168, 198, 104], mid: [108, 142, 54], rim: [66, 94, 28], crack: [38, 58, 14]
  }
};

/**
 * Renders a single 3D heightmap-shaded bakery piece.
 * @param {string} type - Catalog item ID
 * @param {number} seed - Deterministic PRNG seed
 * @param {boolean} isFlatBottom - True for display plates, false for top-down box slots
 */
export function renderBakedItemCanvas(type, seed, isFlatBottom = false) {
  const size = 220;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = isFlatBottom ? size * 0.56 : size / 2;
  const rx = isFlatBottom ? 82 : 84;
  const ry = isFlatBottom ? 66 : 80;
  const rand = createSeededRandom(seed);
  const pal = PALETTES[type] || PALETTES['classic-og'];

  const img = ctx.createImageData(size, size);
  const data = img.data;
  const heightMap = new Float32Array(size * size);
  const alphaMap = new Float32Array(size * size);

  const lx = -0.52;
  const ly = -0.68;
  const lz = 0.52;
  const flatBottomY = cy + ry * 0.68;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = y * size + x;
      const dx = x - cx;
      const dy = y - cy;
      const angle = Math.atan2(dy, dx);

      let nx = dx / rx;
      let ny = dy / ry;
      if (type === 'butter-croissant') {
        nx = dx / (rx * 1.14);
        ny = (dy + (0.16 * (dx * dx)) / rx) / (ry * 0.72);
      }

      const edgeNoise =
        0.025 * Math.sin(angle * 4 + seed) +
        0.018 * Math.cos(angle * 7 - seed * 1.4) +
        0.038 * (fbm2D(x * 0.045, y * 0.045, seed) - 0.5);

      let dist = Math.sqrt(nx * nx + ny * ny) + edgeNoise;

      if (isFlatBottom && y > flatBottomY - 10) {
        const bottomFactor = (y - (flatBottomY - 10)) / 12;
        dist = Math.max(dist, 0.85 + bottomFactor * 0.22);
      }

      if (dist > 1.02) {
        alphaMap[idx] = 0;
        continue;
      }

      alphaMap[idx] = dist > 0.96 ? Math.max(0, 1 - (dist - 0.96) / 0.06) : 1;

      const dome = Math.sqrt(Math.max(0, 1 - Math.min(1, dist * dist)));
      const crag = fbm2D(x * 0.075, y * 0.075, seed + 5);
      const fineCrumb = valueNoise2D(x * 0.36, y * 0.36, seed + 91);

      let ridgeVal = 0;
      if (type === 'cinnamon-roll') {
        const r = Math.sqrt(nx * nx + ny * ny) * 18;
        ridgeVal = 0.22 * Math.sin(r - angle * 1.0);
      } else if (type === 'butter-croissant') {
        ridgeVal = 0.24 * Math.sin(nx * 14 + ny * 2.5);
      } else if (type === 'cardamom-knot' || type === 'chocolate-babka') {
        ridgeVal = 0.24 * Math.sin((nx + ny) * 11 + Math.sin(nx * 5) * 2);
      } else {
        const fissureNoise = Math.abs(fbm2D(x * 0.06, y * 0.06, seed + 29) - 0.49);
        ridgeVal = fissureNoise < 0.045 ? -0.26 * (1 - fissureNoise / 0.045) : 0;
      }

      heightMap[idx] = dome * 0.68 + crag * 0.24 + fineCrumb * 0.07 + ridgeVal;
    }
  }

  for (let y = 1; y < size - 1; y++) {
    for (let x = 1; x < size - 1; x++) {
      const idx = y * size + x;
      const a = alphaMap[idx];
      if (a <= 0) continue;

      const h = heightMap[idx];
      const hx = (heightMap[idx + 1] - heightMap[idx - 1]) * 18.0;
      const hy = (heightMap[idx + size] - heightMap[idx - size]) * 18.0;
      const invLen = 1 / Math.sqrt(hx * hx + hy * hy + 1);
      const nx = -hx * invLen;
      const ny = -hy * invLen;
      const nz = invLen;

      const diff = Math.max(0.12, nx * lx + ny * ly + nz * lz);
      const spec = Math.pow(Math.max(0, nz * 0.86 - ny * 0.35 - nx * 0.25), 14) * 0.24;

      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const radial = Math.min(1, Math.sqrt(dx * dx + dy * dy));
      const isBottomCrust = isFlatBottom && y > flatBottomY - 6;
      const crackFactor = h < 0.30 ? Math.min(1, (0.30 - h) * 4.0) : 0;

      let r, g, b;
      if (isBottomCrust) {
        r = pal.rim[0] * 0.88;
        g = pal.rim[1] * 0.84;
        b = pal.rim[2] * 0.80;
      } else if (radial > 0.72) {
        const t = (radial - 0.72) / 0.28;
        r = pal.mid[0] * (1 - t) + pal.rim[0] * t;
        g = pal.mid[1] * (1 - t) + pal.rim[1] * t;
        b = pal.mid[2] * (1 - t) + pal.rim[2] * t;
      } else {
        const t = Math.min(1, Math.max(0, (h - 0.34) / 0.56));
        r = pal.mid[0] * (1 - t) + pal.hi[0] * t;
        g = pal.mid[1] * (1 - t) + pal.hi[1] * t;
        b = pal.mid[2] * (1 - t) + pal.hi[2] * t;
      }

      if (type === 'chocolate-babka') {
        const swirl = Math.sin((dx + dy) * 11 + Math.sin(dx * 5) * 2);
        if (swirl < -0.15) {
          r = 46;
          g = 20;
          b = 12;
        }
      }

      r = r * (1 - crackFactor) + pal.crack[0] * crackFactor;
      g = g * (1 - crackFactor) + pal.crack[1] * crackFactor;
      b = b * (1 - crackFactor) + pal.crack[2] * crackFactor;

      const shade = 0.52 + diff * 0.68;
      const p = idx * 4;
      data[p] = Math.min(255, Math.max(0, r * shade + spec * 255));
      data[p + 1] = Math.min(255, Math.max(0, g * shade + spec * 235));
      data[p + 2] = Math.min(255, Math.max(0, b * shade + spec * 210));
      data[p + 3] = Math.round(a * 255);
    }
  }

  ctx.putImageData(img, 0, 0);

  // Specialty toppings & glazes
  if (
    type === 'classic-og' ||
    type === 'blackout-cookie' ||
    type === 'red-velvet-cookie' ||
    type === 'uji-matcha'
  ) {
    const isWhite = type === 'red-velvet-cookie' || type === 'uji-matcha';
    const drawChunk = (x, y, cw, ch, rot, isNut = false) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(22, 6, 1, 0.45)';
      ctx.beginPath();
      ctx.ellipse(2, 3, cw * 0.58, ch * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();

      const g = ctx.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
      if (isNut) {
        g.addColorStop(0, '#e3b278');
        g.addColorStop(0.6, '#b0743c');
        g.addColorStop(1, '#683a12');
      } else if (isWhite) {
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.6, '#f6ebd4');
        g.addColorStop(1, '#d8c39c');
      } else {
        g.addColorStop(0, '#5a2c1b');
        g.addColorStop(0.5, '#291008');
        g.addColorStop(1, '#0e0301');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 5);
      ctx.fill();

      ctx.strokeStyle = isWhite ? 'rgba(255,255,255,0.95)' : 'rgba(235,185,158,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-cw * 0.3, -ch * 0.25);
      ctx.lineTo(cw * 0.25, -ch * 0.3);
      ctx.stroke();
      ctx.restore();
    };

    if (type === 'classic-og') {
      drawChunk(cx - 34, cy - 18, 22, 16, 0.3, true);
      drawChunk(cx + 36, cy - 12, 22, 16, -0.35, true);
    }
    drawChunk(cx - 10, cy - 26, 26, 19, -0.2);
    drawChunk(cx - 28, cy + 8, 28, 20, 0.22);
    drawChunk(cx + 16, cy + 6, 26, 20, -0.15);
    drawChunk(cx + 12, cy + 30, 26, 18, -0.25);
  } else if (type === 'bday-bomb') {
    const colors = ['#ff4d79', '#38bdf8', '#facc15', '#4ade80', '#c084fc'];
    for (let i = 0; i < 24; i++) {
      const sx = cx + (rand() - 0.5) * 105;
      const sy = cy + (rand() - 0.5) * 78;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rand() * Math.PI);
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.roundRect(-5, -2, 10, 4, 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (type === 'biscoff-crunch') {
    ctx.save();
    ctx.translate(cx, cy - 2);
    ctx.rotate(-0.18);
    ctx.fillStyle = 'rgba(42, 16, 4, 0.45)';
    ctx.beginPath();
    ctx.roundRect(-24, -15, 52, 34, 5);
    ctx.fill();
    const bg = ctx.createLinearGradient(-26, -17, 26, 17);
    bg.addColorStop(0, '#dd883c');
    bg.addColorStop(1, '#944810');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(-26, -17, 52, 34, 5);
    ctx.fill();
    ctx.strokeStyle = '#f6be7a';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-22, -13, 44, 26);
    ctx.restore();
  } else if (type === 'carapretz-cookie') {
    [
      [-22, -10, -0.2],
      [20, -6, 0.25],
      [-2, 16, 0.1]
    ].forEach(([px, py, rot]) => {
      ctx.save();
      ctx.translate(cx + px, cy + py);
      ctx.rotate(rot);
      ctx.strokeStyle = '#7c3910';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(-5, 0, 8, 6, 0, 0, Math.PI * 2);
      ctx.ellipse(5, 0, 8, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#c87228';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();
    });
  } else if (type === 'strawberry-danish') {
    ctx.save();
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 4, 44, 28, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawBerry = (bx, by, rot) => {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(rot);
      const sg = ctx.createRadialGradient(-4, -6, 2, 0, 0, 24);
      sg.addColorStop(0, '#ff6b81');
      sg.addColorStop(0.55, '#d91636');
      sg.addColorStop(1, '#7a0619');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.bezierCurveTo(18, -16, 20, 12, 0, 20);
      ctx.bezierCurveTo(-20, 12, -18, -16, 0, -18);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-4, -5, 6, Math.PI * 1.1, Math.PI * 1.6);
      ctx.stroke();
      ctx.restore();
    };
    drawBerry(cx - 12, cy - 4, -0.2);
    drawBerry(cx + 13, cy - 3, 0.25);
    ctx.restore();
  } else if (type === 'cinnamon-roll') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 250, 242, 0.88)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 38, cy - 18);
    ctx.bezierCurveTo(cx - 10, cy - 36, cx + 14, cy + 8, cx + 38, cy - 12);
    ctx.moveTo(cx - 32, cy + 8);
    ctx.bezierCurveTo(cx - 4, cy - 12, cx + 18, cy + 28, cx + 34, cy + 12);
    ctx.stroke();
    ctx.restore();
  } else if (type === 'cardamom-knot') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    for (let i = 0; i < 18; i++) {
      ctx.fillRect(cx + (rand() - 0.5) * 90, cy + (rand() - 0.5) * 65, 3.2, 3.2);
    }
  }

  return canvas.toDataURL('image/png');
}

const lazyFallbackCache = new Map();

/**
 * Lazily renders a procedural bakery sprite only when a studio PNG fails to load.
 */
export function resolveLazyBakeryFallback(imgEl, type, seed) {
  if (!imgEl) return;
  imgEl.onerror = null;
  const key = `${type}|${seed}`;
  let dataUrl = lazyFallbackCache.get(key);
  if (!dataUrl) {
    dataUrl = renderBakedItemCanvas(type, Number(seed) || 137, false);
    lazyFallbackCache.set(key, dataUrl);
  }
  imgEl.src = dataUrl;
}

if (typeof window !== 'undefined') {
  window.__butterdaysFallback = resolveLazyBakeryFallback;
}

/**
 * Generates shelf display markup and top-down box slot markup for a catalog item.
 * Uses photorealistic studio PNGs in ./assets/items/<id>.png with lazy procedural fallback.
 */
export function buildBakerySprites(type, name, seed) {
  const imageSrc = `./assets/items/${type}.png`;
  const safeName = String(name || '').replace(/"/g, '&quot;');
  const safeType = String(type || 'classic-og').replace(/[^a-z0-9-]/gi, '');
  const safeSeed = Number(seed) || 137;

  const shelfSvg = `
    <div class="relative w-full h-full flex items-end justify-center pointer-events-none">
      <div class="w-[78%] h-3.5 rounded-full bg-[#3a160c]/32 blur-[3px] absolute bottom-0.5"></div>
      <img
        src="${imageSrc}"
        alt="${safeName}"
        draggable="false"
        decoding="async"
        onerror="window.__butterdaysFallback && window.__butterdaysFallback(this, '${safeType}', ${safeSeed})"
        class="w-[92%] h-[96%] object-contain drop-shadow-[0_8px_9px_rgba(58,22,12,0.38)] relative z-10"
      />
    </div>
  `;

  const boxSvg = `
    <img
      src="${imageSrc}"
      alt="${safeName}"
      draggable="false"
      decoding="async"
      onerror="window.__butterdaysFallback && window.__butterdaysFallback(this, '${safeType}', ${safeSeed})"
      class="w-full h-full object-contain drop-shadow-[0_7px_9px_rgba(58,22,12,0.36)] pointer-events-none select-none"
    />
  `;

  return { shelfSvg, boxSvg };
}

/**
 * Renders organic, glossy hand-drizzled frosting/ganache/pistachio ribbons over a pastry.
 */
export function renderDrizzleOverlaySVG(drizzles, animateLatest = false) {
  if (!drizzles || drizzles.length === 0) return '';

  // Organic bakery swirl & ribbon drizzle paths (not rigid zig-zags)
  const ribbons = [
    {
      main: 'M 36,44 C 52,28 84,26 100,40 C 110,50 96,60 72,56 C 48,52 30,62 36,74 C 42,86 78,86 102,76 C 110,72 104,88 86,96 C 68,104 46,98 40,92',
      highlight: 'M 40,42 C 55,30 82,28 96,40 M 40,72 C 48,82 76,82 96,74',
      dots: [
        [52, 42, 2.2], [86, 46, 1.9], [64, 62, 2.4], [92, 76, 2.1], [54, 88, 1.8]
      ]
    },
    {
      main: 'M 46,32 C 66,36 44,54 68,62 C 92,70 52,84 82,96 C 98,102 106,86 96,74 C 86,62 106,46 92,36',
      highlight: 'M 50,35 C 64,40 50,54 68,60 M 64,84 C 74,90 88,92 94,84',
      dots: [
        [62, 46, 2.0], [78, 66, 2.3], [70, 90, 1.9], [94, 52, 1.8]
      ]
    },
    {
      main: 'M 32,58 C 48,42 74,46 66,64 C 58,82 88,88 106,68 C 114,58 96,42 82,46',
      highlight: 'M 38,54 C 50,44 68,46 65,60 M 72,78 C 86,82 98,74 104,66',
      dots: [
        [46, 54, 2.1], [74, 72, 2.2], [98, 60, 1.9]
      ]
    }
  ];

  const layers = drizzles
    .map((d, idx) => {
      const ribbon = ribbons[idx % ribbons.length];
      const isLatest = animateLatest && idx === drizzles.length - 1;
      const animStyle = isLatest
        ? 'stroke-dasharray: 420; stroke-dashoffset: 420; animation: revealDrizzle 0.82s cubic-bezier(0.22, 1, 0.36, 1) forwards;'
        : '';

      const flecks = ribbon.dots
        .map(
          ([cx, cy, r]) =>
            `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${d.dotColor}" opacity="0.82"/>`
        )
        .join('');

      return `
        <g filter="url(#glazeSoftShadow)">
          <path d="${ribbon.main}" fill="none" stroke="${d.drizzleStroke}" stroke-width="8.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.38" style="${animStyle}"/>
          <path d="${ribbon.main}" fill="none" stroke="${d.drizzleColor}" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.96" style="${animStyle}"/>
          <path d="${ribbon.highlight}" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" opacity="0.72" style="${animStyle}"/>
          ${flecks}
        </g>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 140 130" class="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible" aria-hidden="true">
      ${layers}
    </svg>
  `;
}
