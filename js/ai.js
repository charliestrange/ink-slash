/**
 * INK SLASH — Duel AI Engine
 * Supports:
 *   - Classic Mode: Unbeatable Minimax (Master) & natural relaxed AI (Apprentice)
 *   - 3-Mark Vanish Mode: Queue-aware Alpha-Beta search (Master) & playful Apprentice
 */

export const WIN_COMBOS = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6]
];

export function checkWinner(board) {
  for (const combo of WIN_COMBOS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], combo };
    }
  }
  return null;
}

export function getBestMove({ board, queueX = [], queueO = [], mode = 'classic', difficulty = 'master', aiPlayer = 'O' }) {
  const human = aiPlayer === 'O' ? 'X' : 'O';
  const empty = [];
  for (let i = 0; i < 9; i++) {
    if (!board[i]) empty.push(i);
  }
  if (empty.length === 0) return -1;

  if (mode === 'vanish') {
    return difficulty === 'master'
      ? bestVanishMove(board, queueX, queueO, aiPlayer, human, 7)
      : apprenticeVanishMove(board, queueX, queueO, aiPlayer, human);
  }

  return difficulty === 'master'
    ? bestClassicMove(board, aiPlayer, human)
    : apprenticeClassicMove(board, aiPlayer, human);
}

/* ----------------------------- Classic Mode ----------------------------- */

function apprenticeClassicMove(board, ai, human) {
  const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i !== -1);

  // Take immediate win 80% of the time
  if (Math.random() < 0.8) {
    for (const idx of empty) {
      board[idx] = ai;
      const win = checkWinner(board);
      board[idx] = null;
      if (win) return idx;
    }
  }

  // Block immediate loss 62% of the time
  if (Math.random() < 0.62) {
    for (const idx of empty) {
      board[idx] = human;
      const win = checkWinner(board);
      board[idx] = null;
      if (win) return idx;
    }
  }

  // Otherwise favor center/corners lightly or play randomly
  if (!board[4] && Math.random() < 0.45) return 4;
  return empty[Math.floor(Math.random() * empty.length)];
}

function bestClassicMove(board, ai, human) {
  const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i !== -1);

  // Quick opening diversity among equally strong moves
  if (empty.length === 9) {
    const picks = [0, 2, 4, 6, 8];
    return picks[Math.floor(Math.random() * picks.length)];
  }

  let bestScore = -Infinity;
  let candidates = [];

  for (const idx of empty) {
    board[idx] = ai;
    const score = minimaxClassic(board, 0, false, ai, human, -Infinity, Infinity);
    board[idx] = null;
    if (score > bestScore) {
      bestScore = score;
      candidates = [idx];
    } else if (score === bestScore) {
      candidates.push(idx);
    }
  }

  return candidates[Math.floor(Math.random() * candidates.length)];
}

function minimaxClassic(board, depth, isMax, ai, human, alpha, beta) {
  const res = checkWinner(board);
  if (res) return res.winner === ai ? 100 - depth : depth - 100;
  if (board.every(Boolean)) return 0;

  if (isMax) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i]) continue;
      board[i] = ai;
      const val = minimaxClassic(board, depth + 1, false, ai, human, alpha, beta);
      board[i] = null;
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i]) continue;
      board[i] = human;
      const val = minimaxClassic(board, depth + 1, true, ai, human, alpha, beta);
      board[i] = null;
      if (val < best) best = val;
      if (val < beta) beta = val;
      if (beta <= alpha) break;
    }
    return best;
  }
}

/* -------------------------- 3-Mark Vanish Mode -------------------------- */

function applyVanishMove(board, qX, qO, player, idx) {
  const nextBoard = [...board];
  const nextQX = [...qX];
  const nextQO = [...qO];
  const queue = player === 'X' ? nextQX : nextQO;

  // Placing the 4th mark removes the oldest mark first
  if (queue.length >= 3) {
    const removed = queue.shift();
    nextBoard[removed] = null;
  }
  nextBoard[idx] = player;
  queue.push(idx);

  return { board: nextBoard, qX: nextQX, qO: nextQO };
}

function evaluateVanishBoard(board, qX, qO, ai, human) {
  let score = 0;
  const aiOldest = (ai === 'X' ? qX : qO).length >= 3 ? (ai === 'X' ? qX : qO)[0] : -1;
  const huOldest = (human === 'X' ? qX : qO).length >= 3 ? (human === 'X' ? qX : qO)[0] : -1;

  for (const [a, b, c] of WIN_COMBOS) {
    const cells = [a, b, c];
    let aiCount = 0;
    let huCount = 0;
    let aiStable = 0;
    let huStable = 0;

    for (const id of cells) {
      if (board[id] === ai) {
        aiCount++;
        if (id !== aiOldest) aiStable++;
      } else if (board[id] === human) {
        huCount++;
        if (id !== huOldest) huStable++;
      }
    }

    if (aiCount === 2 && huCount === 0) score += aiStable === 2 ? 18 : 6;
    if (huCount === 2 && aiCount === 0) score -= huStable === 2 ? 20 : 7;
  }

  if (board[4] === ai && aiOldest !== 4) score += 6;
  if (board[4] === human && huOldest !== 4) score -= 6;
  return score;
}

function apprenticeVanishMove(board, qX, qO, ai, human) {
  const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i !== -1);

  // Check immediate win
  for (const idx of empty) {
    const next = applyVanishMove(board, qX, qO, ai, idx);
    if (checkWinner(next.board)?.winner === ai) return idx;
  }

  // Block immediate human win 68% of the time
  if (Math.random() < 0.68) {
    for (const idx of empty) {
      const next = applyVanishMove(board, qX, qO, human, idx);
      if (checkWinner(next.board)?.winner === human) return idx;
    }
  }

  if (!board[4] && Math.random() < 0.5) return 4;
  return empty[Math.floor(Math.random() * empty.length)];
}

function bestVanishMove(board, qX, qO, ai, human, maxDepth) {
  const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i !== -1);

  // Immediate winning shot
  for (const idx of empty) {
    const next = applyVanishMove(board, qX, qO, ai, idx);
    if (checkWinner(next.board)?.winner === ai) return idx;
  }

  let bestScore = -Infinity;
  let candidates = [];

  for (const idx of empty) {
    const next = applyVanishMove(board, qX, qO, ai, idx);
    const val = minimaxVanish(next.board, next.qX, next.qO, 1, maxDepth, false, ai, human, -Infinity, Infinity);
    if (val > bestScore) {
      bestScore = val;
      candidates = [idx];
    } else if (val === bestScore) {
      candidates.push(idx);
    }
  }

  return candidates[Math.floor(Math.random() * candidates.length)];
}

function minimaxVanish(board, qX, qO, depth, maxDepth, isMax, ai, human, alpha, beta) {
  const res = checkWinner(board);
  if (res) {
    return res.winner === ai ? 1000 - depth * 12 : depth * 12 - 1000;
  }
  if (depth >= maxDepth) {
    return evaluateVanishBoard(board, qX, qO, ai, human);
  }

  const player = isMax ? ai : human;
  let best = isMax ? -Infinity : Infinity;

  for (let i = 0; i < 9; i++) {
    if (board[i]) continue;
    const next = applyVanishMove(board, qX, qO, player, i);
    const val = minimaxVanish(next.board, next.qX, next.qO, depth + 1, maxDepth, !isMax, ai, human, alpha, beta);
    if (isMax) {
      if (val > best) best = val;
      if (val > alpha) alpha = val;
    } else {
      if (val < best) best = val;
      if (val < beta) beta = val;
    }
    if (beta <= alpha) break;
  }

  return best;
}
