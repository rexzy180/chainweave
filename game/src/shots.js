// Chainweave — the screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a seeded game, steered by the
// solver (find a chain word, trace its path, weave it), so every frame is what
// a real game looks like and the same seed always gives the same frame.
import { findChainWord, findWords } from './grid.js';
import { SCREEN_OVER, requiredLetter, scoreWord, selectCell, startGame, submitWord } from './game.js';

function weaveWord(game, word, path) {
  for (const index of path) selectCell(game, index);
  submitWord(game);
}

/** Play `count` chain words from the solver, then leave the game mid-round. */
function autoplay(game, count) {
  startGame(game);
  for (let i = 0; i < count; i += 1) {
    const need = requiredLetter(game);
    const found = findChainWord(game.letters, need, (w) => scoreWord(w, game.chain + 1).points, game.foundSet);
    if (found === null) break;
    weaveWord(game, found.word, found.path);
  }
}

/**
 * Set the game to the named scene and return the best score to show.
 * start: the title / how-to-play screen. play: a round in progress, chain
 * alive, clock mid-game. end: time run out, final score on screen.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    autoplay(game, 4);
    game.timeLeft = 47;
    // Keep the real feedback from the last woven word: it is the game's voice.
    const last = game.found[game.found.length - 1];
    if (last) {
      game.message = `+${last.points} — “${last.word.toUpperCase()}” chained ×${last.mult}!${last.bonus ? ' + ✦ thread bonus ×2!' : ''}`;
      game.messageKind = 'good';
    }
    // Leave a whole word traced on the board — a player about to weave it —
    // so the play shot shows the golden thread and a green points preview,
    // never a half-word that reads "not a word". Prefer a word that runs
    // through the ✦ tile.
    const need = requiredLetter(game);
    const options = findWords(game.letters).filter(
      (f) => f.word[0] === need && !game.foundSet.has(f.word),
    );
    options.sort((a, b) => scoreWord(b.word, game.chain + 1).points - scoreWord(a.word, game.chain + 1).points);
    const throughBonus = options.find((f) => game.bonus !== null && f.path.includes(game.bonus));
    const next = throughBonus ?? options[0] ?? null;
    if (next !== null) {
      for (const index of next.path) selectCell(game, index);
    }
    return { best: 0 };
  }
  if (name === 'end') {
    autoplay(game, 7);
    game.timeLeft = 0;
    game.screen = SCREEN_OVER;
    return { best: game.score };
  }
  return { best: 0 };
}
