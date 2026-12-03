// Chainweave — the letter board: generation, paths and the solver.
// A board is 16 letters (row-major). A word is a path of adjacent cells,
// diagonals included, never reusing a cell within one word.
import { GRID_SIZE, LETTER_BAG, MAX_WORD, MIN_WORD } from './config.js';
import { PREFIX_SET, WORDS, WORD_SET } from './words.js';

const SIZE = GRID_SIZE;
const CELLS = SIZE * SIZE;

export function neighbours(index) {
  const r = Math.floor(index / SIZE);
  const c = index % SIZE;
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) out.push(nr * SIZE + nc);
    }
  }
  return out;
}

function randomLetter(rng) {
  return LETTER_BAG[rng.int(LETTER_BAG.length)];
}

/** Try to lay `word` on `board` as a walk, keeping letters already there. */
function placeWord(board, word, rng) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const start = rng.int(CELLS);
    if (board[start] !== '' && board[start] !== word[0]) continue;
    const path = [start];
    const used = new Set([start]);
    let ok = true;
    for (let i = 1; i < word.length; i += 1) {
      const options = neighbours(path[path.length - 1]).filter(
        (n) => !used.has(n) && (board[n] === '' || board[n] === word[i]),
      );
      if (options.length === 0) {
        ok = false;
        break;
      }
      const next = options[rng.int(options.length)];
      path.push(next);
      used.add(next);
    }
    if (!ok) continue;
    for (let i = 0; i < word.length; i += 1) board[path[i]] = word[i];
    return true;
  }
  return false;
}

function pickChainWords(rng, requiredStart) {
  // A chain of 3-4 dictionary words, each starting with the last letter of the one before.
  const chain = [];
  let need = requiredStart;
  for (let i = 0; i < 4; i += 1) {
    const pool = WORDS.filter(
      (w) =>
        w.length >= 3 &&
        w.length <= 6 &&
        (need === null || w[0] === need) &&
        !chain.includes(w),
    );
    if (pool.length === 0) break;
    const word = pool[rng.int(pool.length)];
    chain.push(word);
    need = word[word.length - 1];
  }
  return chain;
}

/**
 * Make a fresh board. It always contains a playable chain of dictionary words,
 * and — when `requiredStart` is given — a word starting with that letter, so a
 * shuffle never strands the chain. Returns { letters, seeded }.
 */
export function generateBoard(rng, requiredStart = null) {
  for (let round = 0; round < 40; round += 1) {
    const board = Array(CELLS).fill('');
    const seeded = pickChainWords(rng, requiredStart);
    let placed = 0;
    for (const w of seeded) {
      if (placeWord(board, w, rng)) placed += 1;
    }
    if (requiredStart !== null && placed === 0) continue;
    for (let i = 0; i < CELLS; i += 1) {
      if (board[i] === '') board[i] = randomLetter(rng);
    }
    const found = findWords(board.join(''));
    const chainable = requiredStart === null || found.some((f) => f.word[0] === requiredStart);
    if (found.length >= 12 && chainable) return { letters: board.join(''), seeded };
  }
  // Fallback (practically unreachable): a plain random board.
  const board = Array.from({ length: CELLS }, () => randomLetter(rng));
  return { letters: board.join(''), seeded: [] };
}

/**
 * Every dictionary word on the board, each with one path. Prefix-pruned DFS,
 * so it stays fast even on a letter-rich board.
 */
export function findWords(letters) {
  const found = [];
  const seen = new Set();
  const board = letters.split('');
  const dfs = (index, used, word, path) => {
    if (word.length >= MIN_WORD && WORD_SET.has(word) && !seen.has(word)) {
      seen.add(word);
      found.push({ word, path: [...path] });
    }
    if (word.length >= MAX_WORD) return;
    for (const n of neighbours(index)) {
      if (used.has(n)) continue;
      const next = word + board[n];
      if (!PREFIX_SET.has(next) && !WORD_SET.has(next)) continue;
      used.add(n);
      path.push(n);
      dfs(n, used, next, path);
      path.pop();
      used.delete(n);
    }
  };
  for (let i = 0; i < CELLS; i += 1) {
    dfs(i, new Set([i]), board[i], [i]);
  }
  return found;
}

/** The best-scoring word on the board that starts with `letter` (or any word),
 * skipping words already in `exclude`. */
export function findChainWord(letters, letter, scoreWord, exclude = null) {
  const options = findWords(letters).filter(
    (f) => (letter === null || f.word[0] === letter) && (exclude === null || !exclude.has(f.word)),
  );
  if (options.length === 0) return null;
  options.sort((a, b) => scoreWord(b.word) - scoreWord(a.word));
  return options[0];
}
