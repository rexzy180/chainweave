// Chainweave — the game itself: state, the chain rule, scoring, timer, hints.
// Screens: 'title' -> 'play' -> 'over'. The board never changes mid-word.
import {
  CHAIN_MULT_CAP,
  GAME_SECONDS,
  HINT_COST,
  MAX_HINTS,
  MAX_WORD,
  MIN_WORD,
  SHUFFLE_COST,
  lengthBonus,
} from './config.js';
import { createRandom } from './random.js';
import { findChainWord, findWords, generateBoard } from './grid.js';
import { LETTER_VALUES, isWord } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function scoreWord(word, chainLength, threadBonus = false) {
  let sum = 0;
  for (const ch of word) sum += LETTER_VALUES[ch] ?? 1;
  sum += lengthBonus(word.length);
  const mult = Math.min(chainLength, CHAIN_MULT_CAP);
  const points = threadBonus ? sum * mult * 2 : sum * mult;
  return { points, base: sum, mult, bonus: threadBonus };
}

/**
 * Pick the golden thread tile: a cell that lies on some word on this board,
 * so the bonus is always reachable. Prefers cells of longer words.
 */
export function pickBonusCell(rng, available) {
  if (available.length === 0) return null;
  const byLength = [...available].sort((a, b) => b.word.length - a.word.length);
  const top = byLength.slice(0, Math.min(12, byLength.length));
  const pick = top[rng.int(top.length)];
  return pick.path[rng.int(pick.path.length)];
}

export function createGame(seed) {
  const rng = createRandom(seed);
  const first = generateBoard(rng, null);
  const available = findWords(first.letters);
  return {
    seed,
    rng,
    screen: SCREEN_TITLE,
    letters: first.letters,
    available,
    bonus: pickBonusCell(rng, available), // the ✦ tile: weave through it to double a word
    path: [], // cell indexes of the word being traced, in order
    found: [], // { word, points, mult }
    foundSet: new Set(),
    score: 0,
    chain: 0, // words in the current chain
    bestChain: 0,
    bestWord: null,
    timeLeft: GAME_SECONDS,
    hintsUsed: 0,
    hint: null, // { word, path } currently revealed, or null
    shuffles: 0,
    message: '',
    messageKind: '',
    startedAt: null,
  };
}

/** The letter the next word must start with, or null for the first word. */
export function requiredLetter(game) {
  if (game.found.length === 0) return null;
  return game.found[game.found.length - 1].word.slice(-1);
}

export function currentWord(game) {
  return game.path.map((i) => game.letters[i]).join('');
}

function setMessage(game, text, kind = '') {
  game.message = text;
  game.messageKind = kind;
}

export function startGame(game) {
  game.screen = SCREEN_PLAY;
  game.startedAt = Date.now();
}

export function selectCell(game, index) {
  if (game.screen !== SCREEN_PLAY) return;
  const last = game.path[game.path.length - 1];
  if (last === index) {
    game.path.pop(); // tap the last tile again to undo it
    game.hint = null;
    return;
  }
  if (game.path.includes(index)) return; // no reusing a cell in one word
  if (game.path.length > 0) {
    const r0 = Math.floor(last / 4);
    const c0 = last % 4;
    const r1 = Math.floor(index / 4);
    const c1 = index % 4;
    if (Math.abs(r0 - r1) > 1 || Math.abs(c0 - c1) > 1) {
      setMessage(game, 'Tiles must touch — pick a neighbour of the last tile.', 'bad');
      return;
    }
  }
  if (game.path.length >= MAX_WORD) {
    setMessage(game, `Words are at most ${MAX_WORD} letters.`, 'bad');
    return;
  }
  game.path.push(index);
  game.hint = null;
  game.message = '';
}

export function clearPath(game) {
  game.path = [];
  game.message = '';
}

export function undoCell(game) {
  game.path.pop();
}

export function submitWord(game) {
  if (game.screen !== SCREEN_PLAY) return false;
  const word = currentWord(game);
  if (word.length < MIN_WORD) {
    setMessage(game, `Too short — words need at least ${MIN_WORD} letters.`, 'bad');
    return false;
  }
  if (!isWord(word)) {
    setMessage(game, `"${word.toUpperCase()}" is not in the word list.`, 'bad');
    game.path = [];
    return false;
  }
  if (game.foundSet.has(word)) {
    setMessage(game, `"${word.toUpperCase()}" is already woven in.`, 'bad');
    game.path = [];
    return false;
  }
  const need = requiredLetter(game);
  if (need !== null && word[0] !== need) {
    setMessage(game, `The chain needs a word starting with “${need.toUpperCase()}”.`, 'bad');
    game.path = [];
    return false;
  }
  const chainLength = game.chain + 1;
  const throughBonus = game.bonus !== null && game.path.includes(game.bonus);
  const { points, base, mult } = scoreWord(word, chainLength, throughBonus);
  game.found.push({ word, points, mult, bonus: throughBonus });
  game.foundSet.add(word);
  game.score += points;
  game.chain = chainLength;
  game.bestChain = Math.max(game.bestChain, game.chain);
  if (game.bestWord === null || points > game.bestWord.points) {
    game.bestWord = { word, points };
  }
  const next = requiredLetter(game);
  const bonusBit = throughBonus ? ' + ✦ thread bonus ×2!' : '';
  setMessage(
    game,
    mult > 1
      ? `+${points} — “${word.toUpperCase()}” chained ×${mult}!${bonusBit} Next: “${next.toUpperCase()}…”`
      : `+${points} — “${word.toUpperCase()}” woven in!${bonusBit} Next word must start with “${next.toUpperCase()}”.`,
    'good',
  );
  game.path = [];
  return true;
}

export function shuffleBoard(game) {
  if (game.screen !== SCREEN_PLAY) return false;
  if (game.score < SHUFFLE_COST) {
    setMessage(game, `Shuffle costs ${SHUFFLE_COST} points — not enough yet.`, 'bad');
    return false;
  }
  game.score -= SHUFFLE_COST;
  game.shuffles += 1;
  const need = requiredLetter(game);
  const next = generateBoard(game.rng, need);
  game.letters = next.letters;
  game.available = findWords(next.letters);
  game.bonus = pickBonusCell(game.rng, game.available);
  game.path = [];
  game.hint = null;
  setMessage(game, `New letters woven (−${SHUFFLE_COST}). The chain still needs “${(need ?? '–').toUpperCase()}”.`, '');
  return true;
}

export function useHint(game) {
  if (game.screen !== SCREEN_PLAY) return null;
  if (game.hintsUsed >= MAX_HINTS) {
    setMessage(game, 'No hints left — three per game.', 'bad');
    return null;
  }
  if (game.score < HINT_COST) {
    setMessage(game, `A hint costs ${HINT_COST} points — not enough yet.`, 'bad');
    return null;
  }
  const need = requiredLetter(game);
  const found = findChainWord(game.letters, need, (w) => scoreWord(w, game.chain + 1).points, game.foundSet);
  if (found === null) {
    setMessage(game, 'No word fits the chain on this board — shuffle!', 'bad');
    return null;
  }
  game.score -= HINT_COST;
  game.hintsUsed += 1;
  game.hint = found;
  setMessage(game, `Hint (−${HINT_COST}): try “${found.word.toUpperCase()}” — trace the glowing tiles.`, '');
  return found;
}

export function tick(game, dtSeconds) {
  if (game.screen !== SCREEN_PLAY) return;
  game.timeLeft = Math.max(0, game.timeLeft - dtSeconds);
  if (game.timeLeft <= 0) {
    game.screen = SCREEN_OVER;
    game.path = [];
  }
}

export function playAgain(game) {
  const fresh = createGame(Math.floor(Math.random() * 4294967296));
  Object.assign(game, fresh, { screen: SCREEN_PLAY, startedAt: Date.now() });
}
