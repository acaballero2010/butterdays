import { getLiveCatalog, getLiveSauces } from './storeConfig.js';
import { sound } from './sound.js';
import { addPastryToBox, showToast } from './ui.js';
import { findTargetSlotForPour, triggerPourAnimation, flyItemToBox } from './pourEngine.js';

function clearSauceSlotHighlights() {
  const boxSlotsGridEl = document.getElementById('box-slots-grid');
  boxSlotsGridEl.querySelectorAll('.box-slot').forEach((slot) => {
    slot.classList.remove('sauce-target-glow');
  });
}

function getHoveredBoxSlotIndex(clientX, clientY) {
  const boxSlotsGridEl = document.getElementById('box-slots-grid');
  const slots = Array.from(boxSlotsGridEl.children);
  for (let i = 0; i < slots.length; i++) {
    const r = slots[i].getBoundingClientRect();
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      return i;
    }
  }
  return -1;
}

export function setupPointerInteractions() {
  const bakeryBoxEl = document.getElementById('bakery-box');
  const boxSlotsGridEl = document.getElementById('box-slots-grid');
  const dragGhostEl = document.getElementById('drag-ghost');
  let activeDrag = null;

  document.addEventListener('pointerdown', (e) => {
    if (activeDrag) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const target = e.target.closest('.pastry-draggable, .sauce-draggable');
    if (!target) return;

    e.preventDefault();
    sound.playPickup();

    const type = target.dataset.type;
    const id = target.dataset.id;
    const itemObj =
      type === 'pastry'
        ? getLiveCatalog().find((p) => p.id === id)
        : getLiveSauces().find((s) => s.id === id);

    if (!itemObj || itemObj.inStock === false) {
      if (itemObj) showToast(`${itemObj.name} is currently sold out!`, '🎀');
      return;
    }

    activeDrag = {
      pointerId: e.pointerId,
      sourceEl: target,
      type,
      id,
      itemObj,
      startX: e.clientX,
      startY: e.clientY,
      hasMoved: false
    };

    try {
      target.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer cannot be captured
    }
  });

  document.addEventListener('pointermove', (e) => {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    const dx = e.clientX - activeDrag.startX;
    const dy = e.clientY - activeDrag.startY;

    if (!activeDrag.hasMoved && Math.hypot(dx, dy) > 8) {
      activeDrag.hasMoved = true;
      document.body.classList.add('is-grabbing');
      dragGhostEl.innerHTML = activeDrag.itemObj.svg;
      dragGhostEl.style.width = activeDrag.type === 'pastry' ? '108px' : '92px';
      dragGhostEl.style.height = activeDrag.type === 'pastry' ? '98px' : '84px';
      dragGhostEl.style.display = 'block';
      activeDrag.sourceEl.style.opacity = '0.45';
    }

    if (activeDrag.hasMoved) {
      dragGhostEl.style.left = `${e.clientX}px`;
      dragGhostEl.style.top = `${e.clientY}px`;

      const boxRect = bakeryBoxEl.getBoundingClientRect();
      const isOverBox =
        e.clientX >= boxRect.left - 24 &&
        e.clientX <= boxRect.right + 24 &&
        e.clientY >= boxRect.top - 24 &&
        e.clientY <= boxRect.bottom + 24;

      bakeryBoxEl.classList.toggle('drag-over', isOverBox);

      if (activeDrag.type === 'sauce') {
        clearSauceSlotHighlights();
        if (isOverBox) {
          const hoveredSlot = getHoveredBoxSlotIndex(e.clientX, e.clientY);
          const targetSlotIdx = findTargetSlotForPour(hoveredSlot);
          if (targetSlotIdx >= 0 && boxSlotsGridEl.children[targetSlotIdx]) {
            boxSlotsGridEl.children[targetSlotIdx].classList.add('sauce-target-glow');
          }
        }
      }
    }
  });

  const endDrag = (e) => {
    if (!activeDrag || e.pointerId !== activeDrag.pointerId) return;
    const drag = activeDrag;
    activeDrag = null;

    document.body.classList.remove('is-grabbing');
    drag.sourceEl.style.opacity = '1';
    dragGhostEl.style.display = 'none';
    bakeryBoxEl.classList.remove('drag-over');
    clearSauceSlotHighlights();

    if (!drag.hasMoved) {
      flyItemToBox(drag.sourceEl, drag.type, drag.id);
      return;
    }

    const boxRect = bakeryBoxEl.getBoundingClientRect();
    const isInsideBox =
      e.clientX >= boxRect.left - 24 &&
      e.clientX <= boxRect.right + 24 &&
      e.clientY >= boxRect.top - 24 &&
      e.clientY <= boxRect.bottom + 24;

    if (isInsideBox) {
      const hoveredSlot = getHoveredBoxSlotIndex(e.clientX, e.clientY);
      if (drag.type === 'sauce') {
        triggerPourAnimation(drag.id, hoveredSlot, { x: e.clientX, y: e.clientY });
      } else {
        addPastryToBox(drag.id, { x: e.clientX, y: e.clientY }, hoveredSlot);
      }
    }
  };

  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);

  // Keyboard activation for pastries and sauces
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const target = e.target.closest('.pastry-draggable, .sauce-draggable');
    if (!target) return;
    e.preventDefault();
    flyItemToBox(target, target.dataset.type, target.dataset.id);
  });
}
