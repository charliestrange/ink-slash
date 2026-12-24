/**
 * INK SLASH — Persistent Player State (localStorage)
 * Tracks Koban coins, owned cosmetics, equipped loadout, scores, and settings.
 */

const STORAGE_KEY = 'ink_slash_save_v1';

const DEFAULT_STATE = {
  koban: 150,
  owned: ['washi', 'crimson', 'cobalt', 'ink', 'blossoms', 'dojo'],
  equipped: {
    scroll: 'washi',
    blade: 'crimson',
    seal: 'cobalt',
    vfx: 'ink',
    atmosphere: 'blossoms',
    audio: 'dojo'
  },
  scores: {
    x: 0,
    o: 0,
    draws: 0
  },
  stats: {
    wins: 0,
    losses: 0,
    streak: 0,
    bestStreak: 0,
    totalMatches: 0,
    masterWins: 0
  },
  settings: {
    mode: 'classic', // 'classic' | 'vanish'
    opponent: 'ai',  // 'ai' | 'local'
    difficulty: 'master', // 'apprentice' | 'master'
    muted: false
  },
  dailyClaimedDate: ''
};

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return {
      koban: typeof parsed.koban === 'number' ? Math.max(0, Math.floor(parsed.koban)) : DEFAULT_STATE.koban,
      owned: Array.isArray(parsed.owned)
        ? Array.from(new Set([...DEFAULT_STATE.owned, ...parsed.owned]))
        : [...DEFAULT_STATE.owned],
      equipped: { ...DEFAULT_STATE.equipped, ...(parsed.equipped || {}) },
      scores: { ...DEFAULT_STATE.scores, ...(parsed.scores || {}) },
      stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) },
      settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
      dailyClaimedDate: typeof parsed.dailyClaimedDate === 'string' ? parsed.dailyClaimedDate : ''
    };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode failures cleanly
  }
}

export function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
