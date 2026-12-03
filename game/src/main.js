// Chainweave — boot and the one loop: the timer ticks, the renderer repaints,
// input is wired up. ?seed=N fixes the board. ?shot=start|play|end (with
// &seed=N) stages that scene instead of playing, paints it and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, BEST_CHAIN_KEY } from './config.js';
import { SCREEN_OVER, createGame, playAgain, tick } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(seed);
const renderer = createRenderer(game);
createInput(game, renderer);

function readBest(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest() {
  try {
    if (game.score > readBest(BEST_KEY)) window.localStorage.setItem(BEST_KEY, String(game.score));
    if (game.bestChain > readBest(BEST_CHAIN_KEY)) {
      window.localStorage.setItem(BEST_CHAIN_KEY, String(game.bestChain));
    }
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let savedThisGame = false;

window.addEventListener('chainweave:again', () => {
  playAgain(game);
  savedThisGame = false;
  renderer.update();
});

if (shot !== null) {
  stageShot(shot, game);
  renderer.update();
  renderer.update();
  window.__shotReady = true;
} else {
  renderer.update();
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.25, (now - last) / 1000);
    last = now;
    const wasOver = game.screen === SCREEN_OVER;
    tick(game, dt);
    if (game.screen === SCREEN_OVER && !wasOver && !savedThisGame) {
      saveBest();
      savedThisGame = true;
    }
    renderer.update();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
