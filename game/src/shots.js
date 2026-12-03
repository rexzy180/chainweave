// Chainweave — the screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a seeded game, steered by the
// solver (find a chain word, trace its path, weave it), so every frame is what
// a real game looks like and the same seed always gives the same frame.
import { findChainWord } from './grid.js';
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
    game.message = 'Nice chain — keep it alive!';
    game.messageKind = 'good';
    // Leave a half-traced word on the board so the play shot shows tracing.
    const need = requiredLetter(game);
    const next = findChainWord(game.letters, need, (w) => scoreWord(w, game.chain + 1).points, game.foundSet);
    if (next !== null) {
      const partial = next.path.slice(0, Math.max(2, next.path.length - 2));
      for (const index of partial) selectCell(game, index);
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
