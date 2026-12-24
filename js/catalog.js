/**
 * INK SLASH — Dojo Market Catalog
 * All buyable cosmetics are unlocked with in-game Koban earned by dueling.
 */

export const CATEGORIES = [
  { id: 'scrolls', label: 'Scroll Papers', equipKey: 'scroll' },
  { id: 'blades', label: 'X Blades', equipKey: 'blade' },
  { id: 'seals', label: 'O Seals', equipKey: 'seal' },
  { id: 'vfx', label: 'Slash VFX', equipKey: 'vfx' },
  { id: 'atmosphere', label: 'Atmosphere', equipKey: 'atmosphere' },
  { id: 'audio', label: 'Taiko Audio', equipKey: 'audio' }
];

export const CATALOG = {
  scrolls: [
    {
      id: 'washi',
      name: 'Washi Cream',
      desc: 'Classic warm handmade rice paper (#F4EFE6).',
      price: 0,
      rarity: 'starter',
      swatches: ['#f4efe6', '#1a1a1d', '#e63946', '#1d3557']
    },
    {
      id: 'bamboo',
      name: 'Aged Bamboo',
      desc: 'Antique sepia scroll steeped in warm tea ink.',
      price: 100,
      rarity: 'rare',
      swatches: ['#e7d5b4', '#24190e', '#e63946', '#1d3557']
    },
    {
      id: 'sakura',
      name: 'Sakura Dawn',
      desc: 'Blush-tinted parchment from a spring shrine.',
      price: 140,
      rarity: 'rare',
      swatches: ['#f9edf0', '#2b1820', '#d6336c', '#1d3557']
    },
    {
      id: 'imperial',
      name: 'Imperial Gold',
      desc: 'Gilded court scroll bordered in lacquered crimson.',
      price: 220,
      rarity: 'epic',
      swatches: ['#f5ebd1', '#261b08', '#b91c1c', '#9e7418']
    },
    {
      id: 'midnight',
      name: 'Midnight Sumi',
      desc: 'Obsidian ink rice paper with crisp bone-white lines.',
      price: 280,
      rarity: 'legendary',
      swatches: ['#181a20', '#f0ece1', '#e63946', '#60a5fa']
    }
  ],

  blades: [
    {
      id: 'crimson',
      name: 'Crimson Blade',
      desc: 'Two rapid vermilion katana slashes (#E63946).',
      price: 0,
      rarity: 'starter',
      shortLabel: 'CRIMSON',
      color: '#e63946',
      stroke: '#e63946',
      splash: '#e63946',
      accentWidth: 15
    },
    {
      id: 'obsidian',
      name: 'Obsidian Brush',
      desc: 'Razor-sharp matte charcoal calligraphy strokes.',
      price: 90,
      rarity: 'rare',
      shortLabel: 'OBSIDIAN',
      color: '#1a1a1d',
      stroke: '#2c2c34',
      splash: '#1a1a1d',
      accentWidth: 17
    },
    {
      id: 'jade',
      name: 'Jade Dragon',
      desc: 'Emerald-gradient claw slashes of the misty valley.',
      price: 160,
      rarity: 'rare',
      shortLabel: 'JADE',
      color: '#1f8a7c',
      stroke: 'url(#blade-jade-grad)',
      splash: '#2a9d8f',
      accentWidth: 15
    },
    {
      id: 'violet',
      name: 'Violet Thunder',
      desc: 'Jagged storm-forged dual strokes with crisp flicker.',
      price: 210,
      rarity: 'epic',
      shortLabel: 'THUNDER',
      color: '#6d28d9',
      stroke: 'url(#blade-violet-grad)',
      splash: '#7c3aed',
      accentWidth: 14,
      jagged: true
    },
    {
      id: 'gold',
      name: 'Shogun Gold',
      desc: 'Gleaming gilded twin katana strokes with ink edge.',
      price: 300,
      rarity: 'legendary',
      shortLabel: 'SHOGUN',
      color: '#c9921a',
      stroke: 'url(#blade-gold-grad)',
      splash: '#d49b27',
      accentWidth: 16,
      outlined: true
    }
  ],

  seals: [
    {
      id: 'cobalt',
      name: 'Cobalt Seal',
      desc: 'Deep indigo sumi-e brush ring (#1D3557).',
      price: 0,
      rarity: 'starter',
      shortLabel: 'INDIGO',
      color: '#1d3557',
      stroke: '#1d3557',
      splash: '#1d3557',
      glyph: ''
    },
    {
      id: 'scarlet',
      name: 'Scarlet Sun',
      desc: 'Vermilion rising-sun hanko stamp with wax glyph.',
      price: 90,
      rarity: 'rare',
      shortLabel: 'SOLAR',
      color: '#c92a35',
      stroke: '#c92a35',
      splash: '#e63946',
      glyph: '日'
    },
    {
      id: 'jade_seal',
      name: 'Jade Hanko',
      desc: 'Carved emerald seal ring stamped with ancient ink.',
      price: 160,
      rarity: 'rare',
      shortLabel: 'JADE SEAL',
      color: '#16695e',
      stroke: 'url(#blade-jade-grad)',
      splash: '#2a9d8f',
      glyph: '玉'
    },
    {
      id: 'amber',
      name: 'Amber Moon',
      desc: 'Molten gold celestial brush circle with inner halo.',
      price: 210,
      rarity: 'epic',
      shortLabel: 'AMBER',
      color: '#b45309',
      stroke: 'url(#blade-gold-grad)',
      splash: '#d97706',
      glyph: '月',
      doubleRing: true
    },
    {
      id: 'kiku',
      name: 'Royal Crest',
      desc: 'Imperial chrysanthemum wax stamp reserved for masters.',
      price: 300,
      rarity: 'legendary',
      shortLabel: 'IMPERIAL',
      color: '#9f1239',
      stroke: '#9f1239',
      splash: '#f59e0b',
      glyph: '覇',
      doubleRing: true,
      royalDots: true
    }
  ],

  vfx: [
    {
      id: 'ink',
      name: 'Ink Droplets',
      desc: 'Crisp hand-flicked droplets on every katana strike.',
      price: 0,
      rarity: 'starter',
      previewColor: '#1a1a1d',
      previewBg: '#f4efe6',
      slashCore: '#ffffff'
    },
    {
      id: 'petals',
      name: 'Blossom Storm',
      desc: 'Bursts of drifting pink sakura petals on impact.',
      price: 120,
      rarity: 'rare',
      previewColor: '#f472b6',
      previewBg: '#fdf2f8',
      slashCore: '#fbcfe8'
    },
    {
      id: 'goldleaf',
      name: 'Gold Leaf Burst',
      desc: 'Shimmering flakes of Edo gold leaf scatter on slash.',
      price: 180,
      rarity: 'epic',
      previewColor: '#d97706',
      previewBg: '#fefce8',
      slashCore: '#fef08a'
    },
    {
      id: 'embers',
      name: 'Ember Sparks',
      desc: 'Fiery forge sparks erupt outward from each cut.',
      price: 200,
      rarity: 'epic',
      previewColor: '#ea580c',
      previewBg: '#fff7ed',
      slashCore: '#fed7aa'
    },
    {
      id: 'lightning',
      name: 'Thunder Bolts',
      desc: 'Crackling manga lightning arcs slice across the board.',
      price: 260,
      rarity: 'legendary',
      previewColor: '#6366f1',
      previewBg: '#1e1b4b',
      slashCore: '#e0e7ff'
    }
  ],

  atmosphere: [
    {
      id: 'blossoms',
      name: 'Ink Blossoms',
      desc: 'Soft charcoal & blush petals drifting across the paper.',
      price: 0,
      rarity: 'starter',
      swatch: ['#1a1a1d', '#d97c8c']
    },
    {
      id: 'maple',
      name: 'Crimson Maple',
      desc: 'Autumn momiji leaves carried gently on a mountain wind.',
      price: 110,
      rarity: 'rare',
      swatch: ['#c92a35', '#d97706']
    },
    {
      id: 'snow',
      name: 'Snow over Edo',
      desc: 'Quiet ink-outlined snowflakes drifting diagonally.',
      price: 140,
      rarity: 'rare',
      swatch: ['#ffffff', '#94a3b8']
    },
    {
      id: 'fireflies',
      name: 'Golden Fireflies',
      desc: 'Warm lantern sparks ascending slowly through the scroll.',
      price: 160,
      rarity: 'epic',
      swatch: ['#f59e0b', '#fef08a']
    }
  ],

  audio: [
    {
      id: 'dojo',
      name: 'Classic Dojo',
      desc: 'Dry-brush whoosh, crisp taiko thud & airy vanish chime.',
      price: 0,
      rarity: 'starter',
      glyph: '鼓'
    },
    {
      id: 'thunder',
      name: 'Thunder Shrine',
      desc: 'Sub-bass temple taiko paired with sharp steel blade draw.',
      price: 150,
      rarity: 'epic',
      glyph: '雷'
    },
    {
      id: 'bamboo',
      name: 'Bamboo Flute',
      desc: 'Soft silk brush whisper with pentatonic wind-chime tones.',
      price: 190,
      rarity: 'legendary',
      glyph: '笛'
    }
  ]
};

export function findItem(categoryId, itemId) {
  const list = CATALOG[categoryId] || [];
  return list.find((i) => i.id === itemId) || list[0];
}
