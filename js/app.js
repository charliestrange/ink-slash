/**
 * INK SLASH — Samurai Scroll Tic-Tac-Toe
 * Main application orchestrator:
 *   - 2.8-second scroll-unroll intro sequence (replayable + click-to-skip)
 *   - Classic & 3-Mark Vanish game modes
 *   - 2P Local & AI (Apprentice / Unbeatable Master)
 *   - Hand-inked SVG blades, hanko seals, hover ghost sketches & anime win slash
 *   - Dojo Market with Koban rewards, daily stipend, and live cosmetic equipping
 */

import { CATALOG, CATEGORIES, findItem } from './catalog.js';
import { loadState, saveState, getTodayKey } from './store.js';
import { InkAudio } from './audio.js';
import { ParticleEngine } from './particles.js';
import { checkWinner, getBestMove } from './ai.js';

const state = loadState();
const audio = new InkAudio();
audio.setMuted(state.settings.muted);
audio.setPack(state.equipped.audio);

// DOM References
const dom = {
  body: document.body,
  paperSurface: document.getElementById('paper-surface'),
  ambientCanvas: document.getElementById('ambient-canvas'),
  fxCanvas: document.getElementById('fx-canvas'),
  impactFlash: document.getElementById('impact-flash'),
  inkWipe: document.getElementById('ink-wipe'),
  boardFrame: document.getElementById('board-frame'),
  boardGrid: document.getElementById('board-grid'),
  cells: Array.from(document.querySelectorAll('.cell')),
  winSlashSvg: document.getElementById('win-slash-svg'),
  winSlashOuter: document.getElementById('win-slash-outer'),
  winSlashCore: document.getElementById('win-slash-core'),

  // Intro & Victory
  startDuelBtn: document.getElementById('start-duel-btn'),
  replayIntroBtn: document.getElementById('replay-intro-btn'),
  victoryBanner: document.getElementById('victory-banner'),
  victorySeal: document.getElementById('victory-seal'),
  victoryText: document.getElementById('victory-text'),
  rewardChip: document.getElementById('reward-chip'),
  victoryRematchBtn: document.getElementById('victory-rematch-btn'),
  victoryShopBtn: document.getElementById('victory-shop-btn'),

  // Top Controls
  modeClassicBtn: document.getElementById('mode-classic-btn'),
  modeVanishBtn: document.getElementById('mode-vanish-btn'),
  oppAiBtn: document.getElementById('opp-ai-btn'),
  oppLocalBtn: document.getElementById('opp-local-btn'),
  diffGroup: document.getElementById('diff-group'),
  diffApprenticeBtn: document.getElementById('diff-apprentice-btn'),
  diffMasterBtn: document.getElementById('diff-master-btn'),
  muteBtn: document.getElementById('mute-btn'),
  soundOnIcon: document.getElementById('sound-on-icon'),
  soundOffIcon: document.getElementById('sound-off-icon'),

  // Scores & Banners
  scoreX: document.getElementById('score-x'),
  scoreO: document.getElementById('score-o'),
  scorePillX: document.getElementById('score-pill-x'),
  scorePillO: document.getElementById('score-pill-o'),
  labelX: document.getElementById('label-x'),
  labelO: document.getElementById('label-o'),
  streakTag: document.getElementById('streak-tag'),
  streakCount: document.getElementById('streak-count'),
  bannerLeft: document.getElementById('banner-left'),
  bannerRight: document.getElementById('banner-right'),
  bannerXTitle: document.getElementById('banner-x-title'),
  bannerXSub: document.getElementById('banner-x-sub'),
  bannerOTitle: document.getElementById('banner-o-title'),
  bannerOSub: document.getElementById('banner-o-sub'),
  pipsX: document.getElementById('pips-x'),
  pipsO: document.getElementById('pips-o'),
  modeHint: document.getElementById('mode-hint'),

  // Bottom Bar
  turnBadge: document.getElementById('turn-badge'),
  turnText: document.getElementById('turn-text'),
  rematchBtn: document.getElementById('rematch-btn'),
  resetScoreBtn: document.getElementById('reset-score-btn'),

  // Shop
  kobanAmount: document.getElementById('koban-amount'),
  shopKobanAmount: document.getElementById('shop-koban-amount'),
  openShopBtn: document.getElementById('open-shop-btn'),
  closeShopBtn: document.getElementById('close-shop-btn'),
  shopModal: document.getElementById('shop-modal'),
  shopTabs: Array.from(document.querySelectorAll('.shop-tab')),
  shopGrid: document.getElementById('shop-grid'),
  dailyStipendBtn: document.getElementById('daily-stipend-btn'),
  toastRegion: document.getElementById('toast-region')
};

const particles = new ParticleEngine(dom.ambientCanvas, dom.fxCanvas);

// Match Runtime State
let phase = 'intro'; // 'intro' | 'ready' | 'playing'
let board = Array(9).fill(null);
let queueX = [];
let queueO = [];
let currentPlayer = 'X';
let gameOver = false;
let aiThinking = false;
let aiTimer = null;
let introTimers = [];
let activeShopCat = 'scrolls';

/* ==========================================================================
   SVG Mark Generators (Uses Equipped Blade & Seal Skins)
   ========================================================================== */

function getEquippedBlade() {
  return findItem('blades', state.equipped.blade);
}

function getEquippedSeal() {
  return findItem('seals', state.equipped.seal);
}

function getEquippedVfx() {
  return findItem('vfx', state.equipped.vfx);
}

function buildXSvg(blade, isGhost = false, animate = false) {
  const stroke = isGhost ? 'currentColor' : blade.stroke;
  const sw = blade.accentWidth || 15;
  const p1 = blade.jagged
    ? 'M18 16 L46 42 L38 48 L66 72 L58 79 L84 86'
    : 'M16 17 C36 39, 62 63, 84 85';
  const p2 = blade.jagged
    ? 'M83 16 L58 43 L65 49 L39 71 L45 78 L16 86'
    : 'M84 16 C64 38, 39 62, 16 84';

  const outline1 = blade.outlined && !isGhost
    ? `<path d="${p1}" stroke="#1a1a1d" stroke-width="${sw + 5}" stroke-linecap="round" fill="none" />`
    : '';
  const outline2 = blade.outlined && !isGhost
    ? `<path d="${p2}" stroke="#1a1a1d" stroke-width="${sw + 5}" stroke-linecap="round" fill="none" />`
    : '';

  const cls = `mark-svg mark-x ${animate ? 'is-drawing' : ''}`;
  const filterAttr = isGhost ? 'filter="url(#sketch-jitter)"' : 'filter="url(#ink-roughen)"';
  const dashAttr = isGhost ? 'stroke-dasharray="7 5" opacity="0.72"' : '';

  return `
    <svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">
      <g ${filterAttr} ${dashAttr}>
        ${outline1}
        ${outline2}
        <path class="x-stroke-1" d="${p1}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" fill="none" ${animate ? '' : 'style="stroke-dashoffset:0"'} />
        <path class="x-stroke-2" d="${p2}" stroke="${stroke}" stroke-width="${sw - 1}" stroke-linecap="round" fill="none" ${animate ? '' : 'style="stroke-dashoffset:0"'} />
      </g>
    </svg>
  `;
}

function buildOSvg(seal, isGhost = false, animate = false) {
  const stroke = isGhost ? 'currentColor' : seal.stroke;
  const cls = `mark-svg mark-o ${animate ? 'is-drawing' : ''}`;
  const filterAttr = isGhost ? 'filter="url(#sketch-jitter)"' : 'filter="url(#ink-roughen)"';
  const dashAttr = isGhost ? 'stroke-dasharray="8 5" opacity="0.72"' : '';

  const ringPath = 'M50 13 C72 13, 88 28, 87 51 C86 73, 71 88, 49 87 C26 86, 12 71, 13 49 C14 27, 29 14, 51 14';
  const innerRing = seal.doubleRing && !isGhost
    ? `<circle cx="50" cy="50" r="28" fill="none" stroke="${stroke}" stroke-width="2.5" opacity="0.65" />`
    : '';
  const royalDots = seal.royalDots && !isGhost
    ? Array.from({ length: 8 }, (_, idx) => {
        const a = (Math.PI * 2 * idx) / 8;
        const cx = 50 + Math.cos(a) * 43;
        const cy = 50 + Math.sin(a) * 43;
        return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.7" fill="${seal.splash}" />`;
      }).join('')
    : '';
  const glyph = seal.glyph && !isGhost
    ? `<text class="o-stamp-inner" x="50" y="59" text-anchor="middle" font-family="Noto Serif JP, serif" font-weight="900" font-size="28" fill="${seal.color}" ${animate ? '' : 'style="opacity:1"'}>${seal.glyph}</text>`
    : '';

  return `
    <svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">
      <g ${filterAttr} ${dashAttr}>
        <path class="o-stroke-ring" d="${ringPath}" stroke="${stroke}" stroke-width="13" stroke-linecap="round" fill="none" ${animate ? '' : 'style="stroke-dashoffset:0"'} />
        ${innerRing}
        ${royalDots}
        ${glyph}
      </g>
    </svg>
  `;
}

/* ==========================================================================
   Theme & Cosmetic Application
   ========================================================================== */

function applyCosmetics() {
  const blade = getEquippedBlade();
  const seal = getEquippedSeal();

  dom.body.dataset.scroll = state.equipped.scroll;
  document.documentElement.style.setProperty('--accent-x', blade.color);
  document.documentElement.style.setProperty('--accent-o', seal.color);

  particles.setAtmosphere(state.equipped.atmosphere);
  particles.setVfx(state.equipped.vfx);
  audio.setPack(state.equipped.audio);

  dom.labelX.textContent = blade.shortLabel || 'CRIMSON';
  dom.labelO.textContent = seal.shortLabel || 'INDIGO';
  dom.bannerXTitle.textContent = `${blade.shortLabel || 'CRIMSON'} X`;
  dom.bannerOTitle.textContent = `${seal.shortLabel || 'INDIGO'} O`;

  // Refresh marks on board without re-playing placement animation
  dom.cells.forEach((cell, idx) => {
    const val = board[idx];
    if (val === 'X') {
      cell.innerHTML = buildXSvg(blade, false, false);
    } else if (val === 'O') {
      cell.innerHTML = buildOSvg(seal, false, false);
    }
  });
  refreshGhostSketches();
}

function refreshGhostSketches() {
  const blade = getEquippedBlade();
  const seal = getEquippedSeal();
  dom.cells.forEach((cell, idx) => {
    if (board[idx]) return;
    const canInteract = !gameOver && !aiThinking && (state.settings.opponent === 'local' || currentPlayer === 'X');
    const ghostHtml = canInteract
      ? `<div class="ghost-mark" style="color:${currentPlayer === 'X' ? blade.color : seal.color}">${
          currentPlayer === 'X' ? buildXSvg(blade, true, false) : buildOSvg(seal, true, false)
        }</div>`
      : '';
    cell.innerHTML = ghostHtml;
  });
}

/* ==========================================================================
   2.8-Second Opening Intro Sequence
   ========================================================================== */

function clearIntroTimers() {
  introTimers.forEach((id) => clearTimeout(id));
  introTimers = [];
}

function runIntroSequence() {
  clearIntroTimers();
  phase = 'intro';
  dom.body.dataset.phase = 'intro';
  dom.body.classList.remove('intro-draw-grid', 'intro-stamp', 'intro-shrink-title', 'intro-show-banners', 'intro-show-cta', 'is-win-burst');
  dom.victoryBanner.hidden = true;
  clearWinSlash();

  // Force reflow so CSS animations replay cleanly
  void dom.paperSurface.offsetWidth;

  // 0.0s - 0.6s: The Unroll
  audio.playUnroll();

  // 0.6s - 1.4s: Brushstroke Grid (4 calligraphy slashes)
  introTimers.push(setTimeout(() => {
    dom.body.classList.add('intro-draw-grid');
    audio.playBrushStroke('X', false);
  }, 600));
  introTimers.push(setTimeout(() => audio.playBrushStroke('O', false), 770));
  introTimers.push(setTimeout(() => audio.playBrushStroke('X', true), 940));
  introTimers.push(setTimeout(() => audio.playBrushStroke('O', true), 1100));

  // 1.4s - 2.1s: Huge INK SLASH Title Stamp + dust puff + 2-frame shake + VS wax seal
  introTimers.push(setTimeout(() => {
    dom.body.classList.add('intro-stamp');
    audio.playTaikoImpact(1.0);
    triggerScreenShake();
    particles.burstStampDust();
  }, 1400));

  // 2.1s - 2.8s: Title shrinks cleanly to header, banners slide in, START DUEL fades in
  introTimers.push(setTimeout(() => {
    dom.body.classList.add('intro-shrink-title', 'intro-show-banners', 'intro-show-cta');
  }, 2100));

  introTimers.push(setTimeout(() => {
    finishIntro();
  }, 2800));
}

function finishIntro() {
  if (phase !== 'intro') return;
  clearIntroTimers();
  phase = 'ready';
  dom.body.dataset.phase = 'ready';
  dom.body.classList.remove('intro-draw-grid', 'intro-stamp', 'intro-shrink-title', 'intro-show-banners', 'intro-show-cta');
  refreshGhostSketches();
}

function startDuel() {
  audio.unlock();
  if (phase === 'intro') finishIntro();
  phase = 'playing';
  dom.body.dataset.phase = 'playing';
  audio.playTaikoImpact(0.6);
  updateUI();
  refreshGhostSketches();
}

function triggerScreenShake() {
  dom.paperSurface.classList.remove('is-shaking');
  void dom.paperSurface.offsetWidth;
  dom.paperSurface.classList.add('is-shaking');
  setTimeout(() => dom.paperSurface.classList.remove('is-shaking'), 260);
}

/* ==========================================================================
   Core Gameplay & 3-Mark Vanish Twist
   ========================================================================== */

function clearWinSlash() {
  dom.winSlashSvg.classList.remove('is-slashing');
  dom.winSlashOuter.setAttribute('d', '');
  dom.winSlashCore.setAttribute('d', '');
  dom.body.classList.remove('is-win-burst');
}

function getSlashPath(combo) {
  const pt = (idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    return { x: col * 120 + 60, y: row * 120 + 60 };
  };
  const a = pt(combo[0]);
  const b = pt(combo[2]);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ext = 36;
  const x1 = a.x - (dx / len) * ext;
  const y1 = a.y - (dy / len) * ext;
  const x2 = b.x + (dx / len) * ext;
  const y2 = b.y + (dy / len) * ext;
  return `M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function handleCellClick(index) {
  audio.unlock();
  if (phase === 'intro') {
    finishIntro();
    return;
  }
  if (phase === 'ready') {
    phase = 'playing';
    dom.body.dataset.phase = 'playing';
  }
  if (gameOver || aiThinking || board[index]) return;
  if (state.settings.opponent === 'ai' && currentPlayer === 'O') return;

  placeMark(index, currentPlayer);

  if (!gameOver && state.settings.opponent === 'ai' && currentPlayer === 'O') {
    scheduleAiMove();
  }
}

function placeMark(index, player) {
  const blade = getEquippedBlade();
  const seal = getEquippedSeal();
  const isVanish = state.settings.mode === 'vanish';

  // In 3-Mark Vanish mode, placing the 4th mark removes the oldest mark first!
  if (isVanish) {
    const queue = player === 'X' ? queueX : queueO;
    if (queue.length >= 3) {
      const oldestIdx = queue.shift();
      board[oldestIdx] = null;
      const oldestCell = dom.cells[oldestIdx];
      oldestCell.classList.remove('is-occupied', 'is-vanish-next');
      oldestCell.innerHTML = '';
      particles.burstVanish(oldestIdx, player === 'X' ? blade.color : seal.color);
      audio.playVanish();
    }
    queue.push(index);
  }

  board[index] = player;
  const cell = dom.cells[index];
  cell.classList.add('is-occupied');
  cell.classList.remove('is-vanish-next');
  cell.innerHTML = player === 'X' ? buildXSvg(blade, false, true) : buildOSvg(seal, false, true);

  // Tactile Audio + Ink Particles
  if (player === 'X') {
    audio.playBrushStroke('X', false);
    setTimeout(() => audio.playBrushStroke('X', true), 115);
    particles.burstPlacement(index, blade.splash, 'X');
  } else {
    audio.playBrushStroke('O', false);
    particles.burstPlacement(index, seal.splash, 'O');
  }

  // Check Win / Draw
  const winResult = checkWinner(board);
  if (winResult) {
    endRound(winResult);
    return;
  }

  if (!isVanish && board.every(Boolean)) {
    endRound(null);
    return;
  }

  currentPlayer = player === 'X' ? 'O' : 'X';
  updateUI();
  refreshGhostSketches();
}

function scheduleAiMove() {
  aiThinking = true;
  updateTurnIndicator();
  const delay = state.settings.difficulty === 'master' ? 420 : 340;
  aiTimer = setTimeout(() => {
    aiTimer = null;
    if (gameOver) {
      aiThinking = false;
      return;
    }
    const move = getBestMove({
      board: [...board],
      queueX: [...queueX],
      queueO: [...queueO],
      mode: state.settings.mode,
      difficulty: state.settings.difficulty,
      aiPlayer: 'O'
    });
    aiThinking = false;
    if (move >= 0 && !board[move]) {
      placeMark(move, 'O');
    }
  }, delay);
}

function endRound(winResult) {
  gameOver = true;
  aiThinking = false;
  if (aiTimer) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }

  dom.cells.forEach((c) => c.classList.remove('is-vanish-next'));

  const blade = getEquippedBlade();
  const seal = getEquippedSeal();
  const vfx = getEquippedVfx();
  const isVanish = state.settings.mode === 'vanish';
  const isAi = state.settings.opponent === 'ai';
  const isMaster = state.settings.difficulty === 'master';

  let reward = 25;
  let rewardLabel = '+25 KOBAN';

  state.stats.totalMatches += 1;

  if (winResult) {
    const { winner, combo } = winResult;
    const winnerColor = winner === 'X' ? blade.color : seal.color;
    combo.forEach((idx) => dom.cells[idx].classList.add('is-win-cell'));

    // Dramatic Anime Impact Slash
    const d = getSlashPath(combo);
    dom.winSlashOuter.setAttribute('d', d);
    dom.winSlashOuter.setAttribute('stroke', winnerColor);
    dom.winSlashCore.setAttribute('d', d);
    dom.winSlashCore.setAttribute('stroke', vfx.slashCore || '#ffffff');
    dom.winSlashSvg.classList.add('is-slashing');

    // Brief 0.15s monochrome / invert flash + screen shake + speedlines
    dom.impactFlash.classList.remove('is-flashing');
    void dom.impactFlash.offsetWidth;
    dom.impactFlash.classList.add('is-flashing');
    dom.body.classList.add('is-win-burst');
    triggerScreenShake();
    particles.burstVictory(combo, winnerColor);
    audio.playVictoryFanfare(winner === 'X' || !isAi);

    if (winner === 'X') {
      state.scores.x += 1;
      state.stats.wins += 1;
      state.stats.streak += 1;
      state.stats.bestStreak = Math.max(state.stats.bestStreak, state.stats.streak);
      reward = isAi && isMaster ? 100 : 50;
      if (isAi && isMaster) state.stats.masterWins += 1;
      if (isVanish) reward += 25;
      if (state.stats.streak >= 2) reward += 15;
      rewardLabel = `+${reward} KOBAN${isVanish ? ' (VANISH BONUS)' : ''}`;
    } else {
      state.scores.o += 1;
      if (isAi) {
        state.stats.losses += 1;
        state.stats.streak = 0;
        reward = 25;
        rewardLabel = `+${reward} KOBAN (DUEL EFFORT)`;
      } else {
        state.stats.wins += 1;
        reward = 50 + (isVanish ? 25 : 0);
        rewardLabel = `+${reward} KOBAN`;
      }
    }

    dom.victoryBanner.className = `victory-banner ${winner === 'X' ? 'is-x-win' : 'is-o-win'}`;
    dom.victorySeal.textContent = '勝';
    const winTitle = winner === 'X'
      ? `${blade.shortLabel || 'CRIMSON'} VICTORY`
      : `${seal.shortLabel || 'INDIGO'} VICTORY`;
    dom.victoryText.textContent = winTitle;
  } else {
    state.scores.draws += 1;
    state.stats.streak = 0;
    reward = 25;
    rewardLabel = '+25 KOBAN (DRAW)';
    audio.playVictoryFanfare(false);
    dom.victoryBanner.className = 'victory-banner is-draw';
    dom.victorySeal.textContent = '分';
    dom.victoryText.textContent = 'HONORABLE DRAW';
  }

  state.koban += reward;
  dom.rewardChip.textContent = rewardLabel;
  saveState(state);
  updateUI();

  setTimeout(() => {
    if (gameOver) {
      dom.victoryBanner.hidden = false;
      audio.playCoin();
    }
  }, 420);
}

function resetBoardWithWash(playSound = true) {
  if (aiTimer) {
    clearTimeout(aiTimer);
    aiTimer = null;
  }
  if (playSound) audio.playReset();

  dom.inkWipe.classList.remove('is-wiping');
  void dom.inkWipe.offsetWidth;
  dom.inkWipe.classList.add('is-wiping');

  setTimeout(() => {
    board = Array(9).fill(null);
    queueX = [];
    queueO = [];
    currentPlayer = 'X';
    gameOver = false;
    aiThinking = false;
    dom.victoryBanner.hidden = true;
    clearWinSlash();
    dom.cells.forEach((cell) => {
      cell.classList.remove('is-occupied', 'is-vanish-next', 'is-win-cell');
      cell.innerHTML = '';
    });
    updateUI();
    refreshGhostSketches();
  }, 240);
}

/* ==========================================================================
   UI Updates
   ========================================================================== */

function updateUI() {
  dom.scoreX.textContent = state.scores.x;
  dom.scoreO.textContent = state.scores.o;
  dom.kobanAmount.textContent = state.koban;
  dom.shopKobanAmount.textContent = state.koban;

  // Streak tag
  if (state.stats.streak >= 2) {
    dom.streakTag.hidden = false;
    dom.streakCount.textContent = state.stats.streak;
  } else {
    dom.streakTag.hidden = true;
  }

  // Controls state
  dom.modeClassicBtn.classList.toggle('is-active', state.settings.mode === 'classic');
  dom.modeVanishBtn.classList.toggle('is-active', state.settings.mode === 'vanish');
  dom.body.classList.toggle('mode-vanish', state.settings.mode === 'vanish');
  dom.modeHint.hidden = state.settings.mode !== 'vanish';

  const isAi = state.settings.opponent === 'ai';
  dom.oppAiBtn.classList.toggle('is-active', isAi);
  dom.oppLocalBtn.classList.toggle('is-active', !isAi);
  dom.diffGroup.hidden = !isAi;
  dom.diffApprenticeBtn.classList.toggle('is-active', state.settings.difficulty === 'apprentice');
  dom.diffMasterBtn.classList.toggle('is-active', state.settings.difficulty === 'master');

  dom.bannerXSub.textContent = isAi ? 'YOU' : 'PLAYER 1';
  dom.bannerOSub.textContent = isAi ? `${state.settings.difficulty.toUpperCase()} AI` : 'PLAYER 2';

  // Sound icons (SVGElement lacks .hidden property — toggle the attribute directly)
  dom.muteBtn.setAttribute('aria-pressed', String(state.settings.muted));
  dom.soundOnIcon.toggleAttribute('hidden', state.settings.muted);
  dom.soundOffIcon.toggleAttribute('hidden', !state.settings.muted);

  // Daily Stipend button
  const claimed = state.dailyClaimedDate === getTodayKey();
  dom.dailyStipendBtn.disabled = claimed;
  dom.dailyStipendBtn.textContent = claimed ? 'CLAIMED TODAY' : 'DAILY +100';

  // Active player indicators
  dom.bannerLeft.classList.toggle('is-active', !gameOver && currentPlayer === 'X');
  dom.bannerRight.classList.toggle('is-active', !gameOver && currentPlayer === 'O');
  dom.scorePillX.classList.toggle('is-turn', !gameOver && currentPlayer === 'X');
  dom.scorePillO.classList.toggle('is-turn', !gameOver && currentPlayer === 'O');

  // Vanish mark pips & trembling oldest mark cue
  updateVanishIndicators();
  updateTurnIndicator();
}

function updateVanishIndicators() {
  const isVanish = state.settings.mode === 'vanish';
  dom.cells.forEach((c) => c.classList.remove('is-vanish-next'));

  const updatePips = (el, queue, isPlayersTurn) => {
    const spans = Array.from(el.querySelectorAll('span'));
    spans.forEach((s, i) => {
      s.classList.toggle('is-filled', i < queue.length);
      s.classList.toggle('is-oldest', isVanish && queue.length >= 3 && i === 0 && isPlayersTurn && !gameOver);
    });
  };

  updatePips(dom.pipsX, queueX, currentPlayer === 'X');
  updatePips(dom.pipsO, queueO, currentPlayer === 'O');

  if (isVanish && !gameOver) {
    const activeQueue = currentPlayer === 'X' ? queueX : queueO;
    if (activeQueue.length >= 3) {
      const oldestIdx = activeQueue[0];
      dom.cells[oldestIdx]?.classList.add('is-vanish-next');
    }
  }
}

function updateTurnIndicator() {
  dom.turnBadge.classList.toggle('is-o', currentPlayer === 'O');
  if (gameOver) {
    dom.turnText.textContent = 'DUEL COMPLETE';
    return;
  }
  if (aiThinking) {
    dom.turnText.textContent = `${state.settings.difficulty.toUpperCase()} AI THINKING...`;
    return;
  }
  if (state.settings.opponent === 'local') {
    dom.turnText.textContent = `TURN — PLAYER ${currentPlayer === 'X' ? '1 (X)' : '2 (O)'}`;
  } else {
    dom.turnText.textContent = currentPlayer === 'X' ? 'YOUR TURN — X' : 'AI TURN — O';
  }
}

/* ==========================================================================
   Dojo Market (Buyable Cosmetics)
   ========================================================================== */

function openShop() {
  audio.unlock();
  dom.shopModal.hidden = false;
  renderShopGrid();
}

function closeShop() {
  dom.shopModal.hidden = true;
}

function showToast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  dom.toastRegion.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2200);
}

function renderItemPreview(catId, item) {
  if (catId === 'scrolls') {
    const [bg, ink, xCol, oCol] = item.swatches;
    return `
      <div style="width:100%;height:100%;background:${bg};display:grid;place-items:center;position:relative;">
        <svg viewBox="0 0 90 60" width="84" height="56">
          <line x1="30" y1="6" x2="30" y2="54" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
          <line x1="60" y1="6" x2="60" y2="54" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
          <line x1="6" y1="22" x2="84" y2="22" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
          <line x1="6" y1="39" x2="84" y2="39" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>
          <path d="M12 10 L24 20 M24 10 L12 20" stroke="${xCol}" stroke-width="3.2" stroke-linecap="round"/>
          <circle cx="45" cy="30.5" r="6" fill="none" stroke="${oCol}" stroke-width="3"/>
        </svg>
      </div>`;
  }
  if (catId === 'blades') {
    return `<div style="width:66px;height:66px;">${buildXSvg(item, false, false)}</div>`;
  }
  if (catId === 'seals') {
    return `<div style="width:66px;height:66px;">${buildOSvg(item, false, false)}</div>`;
  }
  if (catId === 'vfx') {
    return `
      <div style="width:100%;height:100%;background:${item.previewBg};display:grid;place-items:center;">
        <svg viewBox="0 0 120 68" width="110" height="62">
          <path d="M16 54 L104 14" stroke="${item.previewColor}" stroke-width="11" stroke-linecap="round" opacity="0.9"/>
          <path d="M16 54 L104 14" stroke="${item.slashCore}" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="38" cy="24" r="3.8" fill="${item.previewColor}"/>
          <circle cx="82" cy="48" r="4.5" fill="${item.previewColor}"/>
          <circle cx="62" cy="18" r="2.8" fill="${item.previewColor}"/>
          <circle cx="52" cy="52" r="2.6" fill="${item.previewColor}"/>
        </svg>
      </div>`;
  }
  if (catId === 'atmosphere') {
    const [c1, c2] = item.swatch;
    return `
      <div style="width:100%;height:100%;background:var(--paper-bg);display:grid;place-items:center;">
        <svg viewBox="0 0 110 64" width="104" height="60">
          <ellipse cx="26" cy="20" rx="8" ry="4.5" fill="${c1}" transform="rotate(-24 26 20)" opacity="0.82"/>
          <ellipse cx="56" cy="42" rx="9" ry="5" fill="${c2}" transform="rotate(28 56 42)" opacity="0.88"/>
          <ellipse cx="82" cy="18" rx="7" ry="4" fill="${c1}" transform="rotate(14 82 18)" opacity="0.72"/>
          <circle cx="38" cy="48" r="4" fill="${c2}" opacity="0.78"/>
          <circle cx="76" cy="46" r="3.2" fill="${c1}" opacity="0.62"/>
        </svg>
      </div>`;
  }
  // audio
  return `
    <div style="width:100%;height:100%;background:var(--paper-bg);display:grid;place-items:center;">
      <span style="font-family:var(--font-jp);font-size:2.4rem;font-weight:900;color:var(--wax-red);">${item.glyph}</span>
    </div>`;
}

function renderShopGrid() {
  const cat = CATEGORIES.find((c) => c.id === activeShopCat) || CATEGORIES[0];
  const items = CATALOG[cat.id];

  dom.shopTabs.forEach((tab) => {
    tab.classList.toggle('is-active', tab.dataset.cat === cat.id);
  });

  dom.shopGrid.innerHTML = items.map((item) => {
    const owned = state.owned.includes(item.id);
    const equipped = state.equipped[cat.equipKey] === item.id;
    const canAfford = state.koban >= item.price;

    let btnHtml = '';
    if (equipped) {
      btnHtml = `<button type="button" class="shop-card-btn btn-equipped" disabled>EQUIPPED ✓</button>`;
    } else if (owned) {
      btnHtml = `<button type="button" class="shop-card-btn btn-equip" data-action="equip" data-cat="${cat.id}" data-id="${item.id}">EQUIP</button>`;
    } else {
      btnHtml = `<button type="button" class="shop-card-btn btn-buy" data-action="buy" data-cat="${cat.id}" data-id="${item.id}" ${canAfford ? '' : 'disabled'}>BUY · ${item.price} 小</button>`;
    }

    const previewBtn = cat.id === 'audio'
      ? `<button type="button" class="shop-card-btn btn-preview-sound" data-action="preview-audio" data-id="${item.id}">▶ TEST SOUND</button>`
      : '';

    return `
      <article class="shop-card ${equipped ? 'is-equipped' : ''}">
        <div class="shop-preview">
          <span class="rarity-tag rarity-${item.rarity}">${item.rarity}</span>
          ${renderItemPreview(cat.id, item)}
        </div>
        <div class="shop-meta">
          <h3>${item.name}</h3>
          <p>${item.desc}</p>
        </div>
        ${previewBtn}
        ${btnHtml}
      </article>
    `;
  }).join('');
}

function handleShopClick(e) {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  audio.unlock();

  const action = btn.dataset.action;
  const itemId = btn.dataset.id;

  if (action === 'preview-audio') {
    const prevPack = audio.pack;
    audio.setPack(itemId);
    audio.playTaikoImpact(0.85);
    setTimeout(() => audio.playBrushStroke('X', false), 190);
    setTimeout(() => audio.setPack(prevPack), 500);
    return;
  }

  const cat = CATEGORIES.find((c) => c.id === btn.dataset.cat);
  if (!cat) return;
  const item = findItem(cat.id, itemId);

  if (action === 'buy') {
    if (state.owned.includes(item.id)) return;
    if (state.koban < item.price) {
      showToast('Not enough Koban! Win a duel or claim Daily +100.');
      return;
    }
    state.koban -= item.price;
    state.owned.push(item.id);
    state.equipped[cat.equipKey] = item.id;
    saveState(state);
    applyCosmetics();
    updateUI();
    renderShopGrid();
    audio.playCoin();
    setTimeout(() => audio.playEquipStamp(), 120);
    showToast(`Unlocked & equipped ${item.name}!`);
  } else if (action === 'equip') {
    if (!state.owned.includes(item.id)) return;
    state.equipped[cat.equipKey] = item.id;
    saveState(state);
    applyCosmetics();
    updateUI();
    renderShopGrid();
    audio.playEquipStamp();
    showToast(`Equipped ${item.name}`);
  }
}

/* ==========================================================================
   Event Wiring
   ========================================================================== */

function bindEvents() {
  // Board cell clicks
  dom.cells.forEach((cell) => {
    cell.addEventListener('click', () => handleCellClick(Number(cell.dataset.index)));
  });

  // Skip intro on click anywhere on scroll during intro phase
  dom.paperSurface.addEventListener('click', (e) => {
    if (phase === 'intro' && !e.target.closest('button')) {
      audio.unlock();
      finishIntro();
    }
  });

  dom.startDuelBtn.addEventListener('click', startDuel);
  dom.replayIntroBtn.addEventListener('click', () => {
    audio.unlock();
    runIntroSequence();
  });

  // Top bar mode / opponent / difficulty toggles
  dom.modeClassicBtn.addEventListener('click', () => {
    if (state.settings.mode === 'classic') return;
    audio.unlock();
    state.settings.mode = 'classic';
    saveState(state);
    resetBoardWithWash(true);
  });

  dom.modeVanishBtn.addEventListener('click', () => {
    if (state.settings.mode === 'vanish') return;
    audio.unlock();
    state.settings.mode = 'vanish';
    saveState(state);
    resetBoardWithWash(true);
  });

  dom.oppAiBtn.addEventListener('click', () => {
    if (state.settings.opponent === 'ai') return;
    audio.unlock();
    state.settings.opponent = 'ai';
    saveState(state);
    resetBoardWithWash(true);
  });

  dom.oppLocalBtn.addEventListener('click', () => {
    if (state.settings.opponent === 'local') return;
    audio.unlock();
    state.settings.opponent = 'local';
    saveState(state);
    resetBoardWithWash(true);
  });

  dom.diffApprenticeBtn.addEventListener('click', () => {
    if (state.settings.difficulty === 'apprentice') return;
    audio.unlock();
    state.settings.difficulty = 'apprentice';
    saveState(state);
    updateUI();
    showToast('Switched to Apprentice AI');
  });

  dom.diffMasterBtn.addEventListener('click', () => {
    if (state.settings.difficulty === 'master') return;
    audio.unlock();
    state.settings.difficulty = 'master';
    saveState(state);
    updateUI();
    showToast('Switched to Master AI (Unbeatable)');
  });

  dom.muteBtn.addEventListener('click', () => {
    state.settings.muted = !state.settings.muted;
    audio.setMuted(state.settings.muted);
    if (!state.settings.muted) {
      audio.unlock();
      audio.playEquipStamp();
    }
    saveState(state);
    updateUI();
  });

  // Rematch & Score Reset
  dom.rematchBtn.addEventListener('click', () => {
    audio.unlock();
    if (phase !== 'playing') startDuel();
    resetBoardWithWash(true);
  });

  dom.victoryRematchBtn.addEventListener('click', () => {
    audio.unlock();
    resetBoardWithWash(true);
  });

  dom.victoryShopBtn.addEventListener('click', openShop);

  dom.resetScoreBtn.addEventListener('click', () => {
    audio.unlock();
    state.scores = { x: 0, o: 0, draws: 0 };
    state.stats.streak = 0;
    saveState(state);
    updateUI();
    audio.playReset();
    showToast('Scores cleared');
  });

  // Shop events
  dom.openShopBtn.addEventListener('click', openShop);
  dom.closeShopBtn.addEventListener('click', closeShop);
  dom.shopModal.addEventListener('click', (e) => {
    if (e.target === dom.shopModal) closeShop();
  });
  dom.shopTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeShopCat = tab.dataset.cat;
      renderShopGrid();
    });
  });
  dom.shopGrid.addEventListener('click', handleShopClick);

  dom.dailyStipendBtn.addEventListener('click', () => {
    audio.unlock();
    const today = getTodayKey();
    if (state.dailyClaimedDate === today) return;
    state.dailyClaimedDate = today;
    state.koban += 100;
    saveState(state);
    updateUI();
    renderShopGrid();
    audio.playCoin();
    showToast('Daily Dojo Stipend claimed: +100 Koban!');
  });

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !dom.shopModal.hidden) {
      closeShop();
    } else if (e.key.toLowerCase() === 'r' && dom.shopModal.hidden && phase === 'playing') {
      resetBoardWithWash(true);
    } else if (e.key.toLowerCase() === 'm') {
      dom.muteBtn.click();
    }
  });
}

// Initialize
applyCosmetics();
updateUI();
bindEvents();
runIntroSequence();
