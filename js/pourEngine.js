import { MAX_DRIZZLES_PER_ITEM } from './catalog.js';
import { getLiveCatalog, getLiveSauces } from './storeConfig.js';
import { sound } from './sound.js';
import { state, MAX_SLOTS, saveState } from './state.js';
import {
  showToast,
  renderBoxSlots,
  spawnFloatingPrice,
  spawnSparkles,
  addPastryToBox
} from './ui.js';

let activePourFrameId = null;
let activePourCleanupTimer = null;

// Graceful anatomical human hand in a soft white cotton/satin baker's glove gripping the handle
const GLOVED_HAND_SVG = `
  <svg viewBox="0 0 110 100" class="absolute inset-0 w-full h-full overflow-visible pointer-events-none z-20" aria-hidden="true">
    <defs>
      <linearGradient id="humanGloveMain" x1="15%" y1="10%" x2="90%" y2="95%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="52%" stop-color="#faf5f7"/>
        <stop offset="84%" stop-color="#eadfe4"/>
        <stop offset="100%" stop-color="#d7c6ce"/>
      </linearGradient>
      <linearGradient id="humanGloveShadow" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#f7f0f3"/>
        <stop offset="100%" stop-color="#cfc0c7"/>
      </linearGradient>
      <linearGradient id="humanGloveFinger" x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="68%" stop-color="#f3eaee"/>
        <stop offset="100%" stop-color="#d8c8d0"/>
      </linearGradient>
    </defs>

    <!-- Tapered Forearm & Draped Glove Wrist entering gracefully from upper-right -->
    <path
      d="M 103,26 C 118,17 134,8 152,-2 C 156,5 162,15 165,24 C 146,35 129,45 113,54 Z"
      fill="url(#humanGloveMain)"
    />
    <!-- Subtle fabric cuff crease -->
    <path d="M 122,15 C 127,23 131,31 134,40" fill="none" stroke="#dfd1d8" stroke-width="1.3" stroke-linecap="round" opacity="0.8"/>
    <path d="M 125,13 C 130,21 134,29 137,38" fill="none" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>

    <!-- Back of Hand & Soft Metacarpal Arch -->
    <path
      d="M 86,25 C 97,20 112,23 118,34 C 123,44 119,59 107,66 C 98,71 89,70 84,65 C 89,58 93,48 90,37 C 88,31 84,27 86,25 Z"
      fill="url(#humanGloveMain)"
    />

    <!-- Natural Curved Thumb resting over the top curve of the pitcher handle -->
    <path
      d="M 73,27 C 79,22 92,22 99,28 C 102,31 101,36 96,37 C 89,37 81,36 74,34 C 70,33 70,29 73,27 Z"
      fill="url(#humanGloveFinger)"
    />
    <path d="M 76,27 C 83,24 91,25 96,29" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.9"/>

    <!-- Softly Curled Overlapping Human Fingers wrapping the handle -->
    <!-- Index finger -->
    <path
      d="M 85,35 C 94,33 103,35 104,40 C 105,44 97,46 88,45 C 83,44 82,36 85,35 Z"
      fill="url(#humanGloveFinger)"
    />
    <!-- Middle finger -->
    <path
      d="M 86,44 C 96,42 105,45 105,50 C 105,54 96,56 87,54 C 83,53 82,45 86,44 Z"
      fill="url(#humanGloveFinger)"
    />
    <!-- Ring finger -->
    <path
      d="M 85,53 C 94,52 102,54 102,59 C 102,63 94,64 86,62 C 82,61 81,54 85,53 Z"
      fill="url(#humanGloveShadow)"
    />
    <!-- Pinky finger -->
    <path
      d="M 82,61 C 90,61 96,63 96,67 C 96,70 89,71 83,69 C 80,68 79,62 82,61 Z"
      fill="url(#humanGloveShadow)"
    />

    <!-- Delicate organic knuckle & finger separation shading (no harsh outlines) -->
    <path d="M 87,44 C 94,43 99,44 102,46" fill="none" stroke="#d4c3cb" stroke-width="0.9" stroke-linecap="round"/>
    <path d="M 87,53 C 93,52 98,54 100,56" fill="none" stroke="#cdb9c2" stroke-width="0.9" stroke-linecap="round"/>
    <path d="M 84,61 C 89,61 93,62 95,64" fill="none" stroke="#c9b4be" stroke-width="0.9" stroke-linecap="round"/>
    <!-- Silk highlight along hand ridge -->
    <path d="M 102,29 C 110,33 114,41 113,49" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.72"/>
  </svg>
`;

export function cancelActivePour() {
  if (activePourFrameId !== null) {
    cancelAnimationFrame(activePourFrameId);
    activePourFrameId = null;
  }
  if (activePourCleanupTimer !== null) {
    clearTimeout(activePourCleanupTimer);
    activePourCleanupTimer = null;
  }
  const pourStageEl = document.getElementById('pour-stage');
  if (pourStageEl) pourStageEl.innerHTML = '';
  state.isPouring = false;
}

export function findTargetSlotForPour(preferredSlot = -1) {
  if (preferredSlot >= 0 && preferredSlot < MAX_SLOTS && state.boxSlots[preferredSlot]) {
    return preferredSlot;
  }
  for (let i = 0; i < MAX_SLOTS; i++) {
    if (
      state.boxSlots[i] &&
      (!state.boxSlots[i].drizzles || state.boxSlots[i].drizzles.length === 0)
    ) {
      return i;
    }
  }
  for (let i = 0; i < MAX_SLOTS; i++) {
    if (
      state.boxSlots[i] &&
      (state.boxSlots[i].drizzles || []).length < MAX_DRIZZLES_PER_ITEM
    ) {
      return i;
    }
  }
  return state.boxSlots.findIndex((item) => item !== null);
}

export function triggerPourAnimation(sauceId, preferredSlot = -1, startOrigin = null) {
  if (state.isPouring) return;
  const sauce = getLiveSauces().find((s) => s.id === sauceId);
  if (!sauce) return;
  if (sauce.inStock === false) {
    showToast(`${sauce.shortName} is currently sold out!`, '🍯');
    return;
  }

  const targetIndex = findTargetSlotForPour(preferredSlot);
  if (targetIndex === -1) {
    showToast('Add a pastry to your box first, then pour sauce on top!', '🥐');
    return;
  }

  const boxSlotsGridEl = document.getElementById('box-slots-grid');
  const pourStageEl = document.getElementById('pour-stage');
  const targetPastry = state.boxSlots[targetIndex];
  const slotEl = boxSlotsGridEl.children[targetIndex];
  if (!slotEl || !targetPastry) return;

  if ((targetPastry.drizzles || []).length >= MAX_DRIZZLES_PER_ITEM) {
    showToast(
      `${targetPastry.name} already has ${MAX_DRIZZLES_PER_ITEM} glazes — pick another treat!`,
      '🍯'
    );
    return;
  }

  state.isPouring = true;
  sound.playPour();

  const slotRect = slotEl.getBoundingClientRect();
  const targetCenterX = slotRect.left + slotRect.width * 0.5;
  const targetCenterY = slotRect.top + slotRect.height * 0.5;

  // Pitcher is 110x100 (1:1 with SVG viewBox), with spout lip at local (14, 24).
  const SPOUT_LOCAL_X = 14;
  const SPOUT_LOCAL_Y = 24;
  const baseSpoutX = targetCenterX + 6;
  const baseSpoutY = targetCenterY - 72;
  const basePitcherX = baseSpoutX - SPOUT_LOCAL_X;
  const basePitcherY = baseSpoutY - SPOUT_LOCAL_Y;

  const pitcherEl = document.createElement('div');
  pitcherEl.style.cssText = `
    position: fixed;
    width: 110px;
    height: 100px;
    left: ${startOrigin ? startOrigin.x - 55 : basePitcherX + 40}px;
    top: ${startOrigin ? startOrigin.y - 50 : basePitcherY - 28}px;
    transform: rotate(0deg) scale(1.02);
    transform-origin: ${SPOUT_LOCAL_X}px ${SPOUT_LOCAL_Y}px;
    transition: left 0.32s cubic-bezier(0.22, 1, 0.36, 1), top 0.32s cubic-bezier(0.22, 1, 0.36, 1), transform 0.36s cubic-bezier(0.34, 1.4, 0.64, 1), opacity 0.28s ease;
    filter: drop-shadow(0 16px 22px rgba(67, 36, 43, 0.3));
    z-index: 9997;
    overflow: visible;
  `;
  pitcherEl.innerHTML = `${sauce.svg}${GLOVED_HAND_SVG}`;
  pourStageEl.appendChild(pitcherEl);

  requestAnimationFrame(() => {
    pitcherEl.style.left = `${basePitcherX}px`;
    pitcherEl.style.top = `${basePitcherY}px`;
    pitcherEl.style.transform = 'rotate(-48deg) scale(1.08)';
  });

  const streamCanvas = document.createElement('canvas');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  streamCanvas.width = window.innerWidth * dpr;
  streamCanvas.height = window.innerHeight * dpr;
  streamCanvas.style.cssText =
    'position: fixed; inset: 0; width: 100vw; height: 100vh; pointer-events: none; z-index: 9996;';
  pourStageEl.appendChild(streamCanvas);
  const ctx = streamCanvas.getContext('2d');
  ctx.scale(dpr, dpr);

  let drizzleCommitted = false;
  const pourStartTime = performance.now() + 280;
  const pourDuration = 1150;

  function animatePourStream(now) {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    if (now < pourStartTime) {
      activePourFrameId = requestAnimationFrame(animatePourStream);
      return;
    }

    const elapsed = now - pourStartTime;
    const progress = Math.min(elapsed / pourDuration, 1);

    // Gentle baker's wrist sway while drizzling
    const swayAmt = Math.sin(progress * Math.PI); // 0 at start & end, 1 in middle
    const handSwayX = Math.sin(progress * Math.PI * 3.5) * 14 * swayAmt;
    const handSwayY = Math.cos(progress * Math.PI * 2.5) * 4 * swayAmt;
    const tiltAngle = -48 - Math.sin(progress * Math.PI) * 7;

    // Disable CSS transition once pouring starts so hand & stream track 1:1 every frame
    pitcherEl.style.transition = 'none';
    pitcherEl.style.left = `${basePitcherX + handSwayX}px`;
    pitcherEl.style.top = `${basePitcherY + handSwayY}px`;
    pitcherEl.style.transform = `rotate(${tiltAngle.toFixed(1)}deg) scale(1.08)`;

    // Exact spout coordinates in viewport space (tucked neatly inside the pouring beak)
    const spoutX = baseSpoutX + handSwayX + 3;
    const spoutY = baseSpoutY + handSwayY - 1;

    const endX = targetCenterX + handSwayX * 0.9 + Math.sin(progress * Math.PI * 5) * 8;
    const endY = targetCenterY + Math.cos(progress * Math.PI * 4) * 5;

    // Continuous stream: tip falls smoothly (0 -> 0.18), pours continuously (0.18 -> 0.82), then tail detaches (0.82 -> 1.0)
    let tipRatio = 1;
    let tailRatio = 0;
    if (progress < 0.18) {
      const p = progress / 0.18;
      tipRatio = p * p; // gravity acceleration
    } else if (progress > 0.82) {
      const p = (progress - 0.82) / 0.18;
      tailRatio = p * p;
    }

    if (progress >= 0.28 && !drizzleCommitted) {
      drizzleCommitted = true;
      if (state.boxSlots[targetIndex] === targetPastry) {
        if (!targetPastry.drizzles) targetPastry.drizzles = [];
        targetPastry.drizzles.push({
          id: sauce.id,
          name: sauce.name,
          shortName: sauce.shortName,
          price: sauce.price,
          drizzleColor: sauce.drizzleColor,
          drizzleStroke: sauce.drizzleStroke,
          dotColor: sauce.dotColor
        });
        saveState();
        renderBoxSlots(-1, targetIndex);
        spawnFloatingPrice(targetCenterX, targetCenterY - 24, sauce.price);
        spawnSparkles(targetCenterX, targetCenterY);
      }
    }

    // Draw tapered, glossy continuous liquid ribbon from spout lip to pastry
    const steps = 32;
    const startStep = Math.floor(tailRatio * steps);
    const endStep = Math.ceil(tipRatio * steps);

    if (endStep > startStep) {
      const pts = [];
      for (let i = startStep; i <= endStep; i++) {
        const t = i / steps;
        const ctrlX = spoutX - 6 + (endX - spoutX) * 0.25;
        const ctrlY = spoutY + (endY - spoutY) * 0.42;
        const bx = (1 - t) * (1 - t) * spoutX + 2 * (1 - t) * t * ctrlX + t * t * endX;
        const by = (1 - t) * (1 - t) * spoutY + 2 * (1 - t) * t * ctrlY + t * t * endY;
        pts.push({ x: bx, y: by, t });
      }

      // Draw tapered segments (wider at spout, gracefully narrowing in mid-air)
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const width = 10.5 - p0.t * 4.2;

        // Soft shadow
        ctx.beginPath();
        ctx.moveTo(p0.x + 2, p0.y + 1);
        ctx.lineTo(p1.x + 2, p1.y + 1);
        ctx.strokeStyle = sauce.streamShadow;
        ctx.lineWidth = width + 2;
        ctx.globalAlpha = 0.24;
        ctx.stroke();

        // Main glossy liquid body
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = sauce.streamColor;
        ctx.lineWidth = width;
        ctx.globalAlpha = 0.97;
        ctx.stroke();

        // Specular sheen highlight
        ctx.beginPath();
        ctx.moveTo(p0.x - width * 0.22, p0.y);
        ctx.lineTo(p1.x - width * 0.22, p1.y);
        ctx.strokeStyle = sauce.streamHighlight;
        ctx.lineWidth = Math.max(1.4, width * 0.26);
        ctx.globalAlpha = 0.82;
        ctx.stroke();
      }

      // Glossy pooling sheen where stream lands on pastry
      if (tipRatio > 0.92 && tailRatio < 0.22) {
        ctx.beginPath();
        ctx.ellipse(endX, endY + 1, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.fillStyle = sauce.streamColor;
        ctx.globalAlpha = 0.88;
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(endX - 3, endY - 0.5, 4.5, 2, -0.2, 0, Math.PI * 2);
        ctx.fillStyle = sauce.streamHighlight;
        ctx.globalAlpha = 0.78;
        ctx.fill();
      }
    }

    if (progress < 1) {
      activePourFrameId = requestAnimationFrame(animatePourStream);
    } else {
      activePourFrameId = null;
      streamCanvas.remove();
      pitcherEl.style.transition =
        'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.26s ease';
      pitcherEl.style.transform = 'rotate(-10deg) scale(0.92) translate(16px, -14px)';
      pitcherEl.style.opacity = '0';
      activePourCleanupTimer = setTimeout(() => {
        activePourCleanupTimer = null;
        pitcherEl.remove();
        state.isPouring = false;
        if (state.boxSlots[targetIndex] === targetPastry) {
          showToast(`Drizzled ${sauce.shortName} on ${targetPastry.name}!`, '🍯');
        }
      }, 280);
    }
  }

  activePourFrameId = requestAnimationFrame(animatePourStream);
}

export function flyItemToBox(sourceEl, type, id) {
  if (type === 'sauce') {
    const rect = sourceEl.getBoundingClientRect();
    triggerPourAnimation(id, -1, {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2
    });
    return;
  }

  const itemObj = getLiveCatalog().find((p) => p.id === id);
  if (!itemObj) return;
  if (itemObj.inStock === false) {
    showToast(`${itemObj.name} is sold out right now!`, '🎀');
    return;
  }

  const emptyIdx = state.boxSlots.findIndex(
    (slot, idx) => slot === null && !state.pendingSlots.has(idx)
  );
  if (emptyIdx === -1) {
    showToast('Your 6-pastry box is full!', '🎀');
    return;
  }

  state.pendingSlots.add(emptyIdx);
  sound.playPickup();

  const bakeryBoxEl = document.getElementById('bakery-box');
  const boxSlotsGridEl = document.getElementById('box-slots-grid');
  const srcRect = sourceEl.getBoundingClientRect();
  const targetSlot = boxSlotsGridEl.children[emptyIdx];
  const dstRect = targetSlot
    ? targetSlot.getBoundingClientRect()
    : bakeryBoxEl.getBoundingClientRect();

  const flyer = document.createElement('div');
  flyer.innerHTML = itemObj.svg;
  flyer.style.cssText = `
    position: fixed;
    left: ${srcRect.left}px;
    top: ${srcRect.top}px;
    width: ${srcRect.width}px;
    height: ${srcRect.height}px;
    pointer-events: none;
    z-index: 9999;
    transition: all 0.42s cubic-bezier(0.22, 1, 0.36, 1);
    filter: drop-shadow(0 14px 18px rgba(67, 36, 43, 0.3));
  `;
  document.body.appendChild(flyer);

  requestAnimationFrame(() => {
    flyer.style.left = `${dstRect.left + dstRect.width * 0.12}px`;
    flyer.style.top = `${dstRect.top + dstRect.height * 0.12}px`;
    flyer.style.width = `${dstRect.width * 0.76}px`;
    flyer.style.height = `${dstRect.height * 0.76}px`;
    flyer.style.transform = 'rotate(8deg)';
  });

  setTimeout(() => {
    flyer.remove();
    state.pendingSlots.delete(emptyIdx);
    addPastryToBox(
      id,
      {
        x: dstRect.left + dstRect.width / 2,
        y: dstRect.top + dstRect.height / 2
      },
      emptyIdx
    );
  }, 400);
}
