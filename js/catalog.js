import { buildBakerySprites } from './sprites.js';

export const MAX_DRIZZLES_PER_ITEM = 3;

export const ITEM_SPECS = [
  // Tray 1: Signature Artisanal Pastries & Classic Cookie
  {
    id: 'cinnamon-roll',
    name: 'Cinnamon Roll',
    price: 5.00,
    category: 'pastry',
    tastingNote: 'Pillow-soft brioche spiraled with Ceylon cinnamon brown butter and a warm vanilla bean glaze.',
    allergens: ['Wheat', 'Dairy', 'Eggs']
  },
  {
    id: 'classic-og',
    name: 'Classic OG Cookie',
    price: 4.50,
    category: 'cookie',
    tastingNote: 'Thick NY-style brown-butter cookie packed with 70% dark chocolate chunks and toasted walnuts.',
    allergens: ['Wheat', 'Dairy', 'Eggs', 'Tree Nuts']
  },
  {
    id: 'butter-croissant',
    name: 'Butter Croissant',
    price: 4.50,
    category: 'pastry',
    tastingNote: '27-layer laminated French cultured-butter pastry with a shattering golden crust and honeycomb crumb.',
    allergens: ['Wheat', 'Dairy', 'Eggs']
  },
  {
    id: 'cardamom-knot',
    name: 'Cardamom Knot',
    price: 4.75,
    category: 'pastry',
    tastingNote: 'Hand-braided Swedish sweet dough infused with freshly mortar-ground cardamom and sparkling pearl sugar.',
    allergens: ['Wheat', 'Dairy', 'Eggs']
  },
  {
    id: 'strawberry-danish',
    name: 'Strawberry Danish',
    price: 5.50,
    category: 'pastry',
    tastingNote: 'Crisp laminated pastry cradling silky Madagascar vanilla pastry cream and glazed fresh strawberries.',
    allergens: ['Wheat', 'Dairy', 'Eggs']
  },
  {
    id: 'chocolate-babka',
    name: 'Chocolate Babka',
    price: 5.25,
    category: 'pastry',
    tastingNote: 'Rich twisted brioche ribboned with dark Valrhona fudge and brushed with warm sugar syrup.',
    allergens: ['Wheat', 'Dairy', 'Eggs', 'Soy']
  },
  // Tray 2: Chunky New York Gourmet Cookies
  {
    id: 'blackout-cookie',
    name: 'Blackout Fudge',
    price: 5.25,
    category: 'cookie',
    tastingNote: 'Double Dutch-process dark cocoa dough with molten bittersweet chocolate pools in every bite.',
    allergens: ['Wheat', 'Dairy', 'Eggs', 'Soy']
  },
  {
    id: 'red-velvet-cookie',
    name: 'Red Velvet Cream',
    price: 5.25,
    category: 'cookie',
    tastingNote: 'Velvety crimson cocoa dough studded with caramelized creamy white chocolate chunks.',
    allergens: ['Wheat', 'Dairy', 'Eggs', 'Soy']
  },
  {
    id: 'bday-bomb',
    name: 'Bday Sprinkle Bomb',
    price: 5.00,
    category: 'cookie',
    tastingNote: 'Nostalgic vanilla cake-batter cookie loaded with rainbow jimmies and sweet white chocolate.',
    allergens: ['Wheat', 'Dairy', 'Eggs', 'Soy']
  },
  {
    id: 'biscoff-crunch',
    name: 'Biscoff Lotus Crunch',
    price: 5.50,
    category: 'cookie',
    tastingNote: 'Spiced caramelized speculoos cookie stuffed with cookie butter and crowned with a Lotus biscuit.',
    allergens: ['Wheat', 'Dairy', 'Eggs', 'Soy']
  },
  {
    id: 'carapretz-cookie',
    name: 'Carapretz Salted',
    price: 5.50,
    category: 'cookie',
    tastingNote: 'Sweet-and-salty brown butter dough with gooey amber caramel, crisp mini pretzels, and flaky sea salt.',
    allergens: ['Wheat', 'Dairy', 'Eggs']
  },
  {
    id: 'uji-matcha',
    name: 'Uji Matcha White Choc',
    price: 5.50,
    category: 'cookie',
    tastingNote: 'Vibrant Kyoto ceremonial Uji matcha dough balanced with creamy melted white chocolate chunks.',
    allergens: ['Wheat', 'Dairy', 'Eggs', 'Soy']
  }
];

export const PRESET_BOXES = [
  {
    id: 'parisian-morning',
    name: 'Parisian Morning',
    tagline: 'Flaky viennoiserie & spiced knots',
    emoji: '🥐',
    itemIds: [
      'cinnamon-roll',
      'butter-croissant',
      'cardamom-knot',
      'strawberry-danish',
      'chocolate-babka',
      'classic-og'
    ]
  },
  {
    id: 'choco-lovers',
    name: "Chocolate Lover's",
    tagline: 'Rich fudge, babka & dark chunks',
    emoji: '🍫',
    itemIds: [
      'blackout-cookie',
      'blackout-cookie',
      'chocolate-babka',
      'chocolate-babka',
      'classic-og',
      'red-velvet-cookie'
    ]
  },
  {
    id: 'bestsellers',
    name: 'Best-Sellers Sampler',
    tagline: 'Our 6 most-loved counter icons',
    emoji: '🎀',
    itemIds: [
      'cinnamon-roll',
      'classic-og',
      'butter-croissant',
      'red-velvet-cookie',
      'bday-bomb',
      'uji-matcha'
    ]
  }
];

export const PASTRIES = ITEM_SPECS.map((spec, idx) => {
  const sprites = buildBakerySprites(spec.id, spec.name, (idx + 1) * 137);
  return {
    ...spec,
    shelfSvg: sprites.shelfSvg,
    svg: sprites.boxSvg
  };
});

function buildPitcherSvg(topPathMarkup) {
  return `
    <svg viewBox="0 0 110 100" class="w-full h-full overflow-visible" aria-hidden="true">
      <!-- Grounded Countertop Contact Shadow -->
      <ellipse cx="53" cy="89" rx="28" ry="6" fill="rgba(78, 28, 44, 0.24)"/>
      <g filter="url(#pitcherShadowFilter)">
        <!-- Curved 3D Porcelain Handle -->
        <path d="M76,33 C98,28 103,65 75,69" fill="none" stroke="#c77692" stroke-width="8.5" stroke-linecap="round"/>
        <path d="M76,33 C96,29 101,63 75,69" fill="none" stroke="#fae0e9" stroke-width="3.2" stroke-linecap="round"/>
        <!-- Glossy Ceramic Pitcher Body + Pouring Spout -->
        <path d="M13,23 C17,24 22,27 24,31 C19,48 21,76 35,86 L71,86 C85,76 87,47 78,28 L24,28 Z" fill="url(#pitcherPinkGrad)"/>
        <!-- Curved Vertical Ceramic Specular Highlight -->
        <path d="M29,36 C25,52 27,70 36,80" fill="none" stroke="rgba(255, 255, 255, 0.62)" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M36,38 C34,50 35,64 40,74" fill="none" stroke="rgba(255, 255, 255, 0.28)" stroke-width="2" stroke-linecap="round"/>
        <!-- Rim & Lip -->
        <ellipse cx="51" cy="27" rx="29" ry="10.5" fill="#f7cad9" stroke="#fff6f9" stroke-width="1.4"/>
        <ellipse cx="51" cy="28" rx="25" ry="7.8" fill="#d98aa4" opacity="0.55"/>
        ${topPathMarkup}
      </g>
    </svg>
  `;
}

export const SAUCES = [
  {
    id: 'cream-cheese',
    name: 'Cream cheese frosting',
    shortName: 'Cream cheese',
    price: 1.00,
    streamColor: '#fffdf9',
    streamHighlight: '#ffffff',
    streamShadow: '#e6d8cc',
    drizzleColor: '#fffdf8',
    drizzleStroke: '#e2d2c3',
    dotColor: '#f5e6d3',
    svg: buildPitcherSvg(`
      <path d="M27,27 C30,12 44,8 54,14 C62,8 75,14 77,27 C66,34 38,34 27,27 Z" fill="#ffffff"/>
      <path d="M36,22 C44,16 56,16 66,23" fill="none" stroke="#e8dfd5" stroke-width="2" stroke-linecap="round"/>
    `)
  },
  {
    id: 'choc-ganache',
    name: 'Chocolate crunch',
    shortName: 'Choc ganache',
    price: 1.50,
    streamColor: '#3b180c',
    streamHighlight: '#7c3f26',
    streamShadow: '#1f0903',
    drizzleColor: '#3d190d',
    drizzleStroke: '#220b04',
    dotColor: '#c48d46',
    svg: buildPitcherSvg(`
      <path d="M27,27 C32,14 48,12 56,16 C64,12 75,16 77,27 C66,34 38,34 27,27 Z" fill="#3d190d"/>
      <path d="M38,21 C45,17 55,17 62,21" fill="none" stroke="#854832" stroke-width="2" stroke-linecap="round"/>
    `)
  },
  {
    id: 'pistachio-cream',
    name: 'Pistachio cream',
    shortName: 'Pistachio cream',
    price: 1.50,
    streamColor: '#98b465',
    streamHighlight: '#cfe4a4',
    streamShadow: '#5e7832',
    drizzleColor: '#9ab668',
    drizzleStroke: '#6b853e',
    dotColor: '#4e6927',
    svg: buildPitcherSvg(`
      <path d="M27,27 C32,14 48,12 56,16 C64,12 75,16 77,27 C66,34 38,34 27,27 Z" fill="#9ab668"/>
      <path d="M38,21 C45,17 55,17 62,21" fill="none" stroke="#cfe3a8" stroke-width="2" stroke-linecap="round"/>
    `)
  }
];

/**
 * Generates up to 6 upcoming 30-minute pickup slots respecting store hours and slot capacity.
 */
export function getPickupTimes(options = {}) {
  const now = options.now instanceof Date ? options.now : new Date();
  const openHour = Math.max(0, Math.min(22, Number(options.openHour ?? 9)));
  const closeHour = Math.max(openHour + 1, Math.min(23, Number(options.closeHour ?? 19)));
  const maxBoxesPerSlot = Math.max(1, Number(options.maxBoxesPerSlot ?? 6));
  const existingOrders = Array.isArray(options.existingOrders) ? options.existingOrders : [];

  const countsByLabel = existingOrders.reduce((map, ord) => {
    if (ord && ord.pickupLabel) {
      map[ord.pickupLabel] = (map[ord.pickupLabel] || 0) + 1;
    }
    return map;
  }, {});

  const slots = [];
  const openMinutes = openHour * 60;
  const closeMinutes = closeHour * 60;

  let dayLabel = 'Today';
  let startMinutes = now.getHours() * 60 + now.getMinutes() + 20;
  startMinutes = Math.ceil(startMinutes / 30) * 30;

  if (startMinutes < openMinutes) {
    startMinutes = openMinutes;
  } else if (startMinutes > closeMinutes - 30) {
    dayLabel = 'Tomorrow';
    startMinutes = openMinutes;
  }

  let offsetSteps = 0;
  while (slots.length < 6 && offsetSteps < 24) {
    let mins = startMinutes + offsetSteps * 30;
    let slotDay = dayLabel;
    if (mins > closeMinutes) {
      slotDay = 'Tomorrow';
      mins = openMinutes + (mins - closeMinutes - 30);
    }
    offsetSteps += 1;

    const h24 = Math.floor(mins / 60) % 24;
    const m = mins % 60;
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    const time = `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    const displayTime = `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
    const label = `${slotDay} · ${displayTime}`;
    const booked = countsByLabel[label] || 0;
    const remaining = Math.max(0, maxBoxesPerSlot - booked);

    if (remaining > 0) {
      slots.push({ time, ampm, label, remaining });
    }
  }

  return slots;
}

export const ORDER_STAGES = [
  'Order Placed',
  'Glazing & Packing',
  'Tying Satin Bow',
  'Ready at Counter'
];
