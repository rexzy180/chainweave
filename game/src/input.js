// Chainweave — mouse (click / drag across tiles) and keyboard controls.
// Calls back into the game, then asks the renderer to repaint.
import {
  clearPath,
  selectCell,
  shuffleBoard,
  startGame,
  submitWord,
  undoCell,
  useHint,
} from './game.js';

export function createInput(game, renderer) {
  const grid = document.getElementById('grid');
  let dragging = false;

  function repaint() {
    renderer.update();
  }

  function tileFromEvent(event) {
    const tile = event.target.closest('.tile');
    if (tile === null) return null;
    return Number.parseInt(tile.dataset.index, 10);
  }

  grid.addEventListener('pointerdown', (event) => {
    const index = tileFromEvent(event);
    if (index === null) return;
    dragging = true;
    grid.setPointerCapture(event.pointerId);
    selectCell(game, index);
    repaint();
  });
  grid.addEventListener('pointerover', (event) => {
    if (!dragging) return;
    const index = tileFromEvent(event);
    if (index === null) return;
    selectCell(game, index);
    repaint();
  });
  grid.addEventListener('pointerup', () => {
    dragging = false;
  });
  grid.addEventListener('pointercancel', () => {
    dragging = false;
  });

  document.getElementById('btn-submit').addEventListener('click', () => {
    submitWord(game);
    repaint();
  });
  document.getElementById('btn-clear').addEventListener('click', () => {
    clearPath(game);
    repaint();
  });
  document.getElementById('btn-shuffle').addEventListener('click', () => {
    shuffleBoard(game);
    repaint();
  });
  document.getElementById('btn-hint').addEventListener('click', () => {
    useHint(game);
    repaint();
  });
  document.getElementById('btn-start').addEventListener('click', () => {
    startGame(game);
    repaint();
  });
  document.getElementById('btn-again').addEventListener('click', () => {
    // playAgain rebuilds the game in place; main.js re-renders via its loop.
    window.dispatchEvent(new CustomEvent('chainweave:again'));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      submitWord(game);
      repaint();
    } else if (event.key === 'Backspace') {
      undoCell(game);
      repaint();
    } else if (event.key === 'Escape') {
      clearPath(game);
      repaint();
    } else if (event.key === 'h' || event.key === 'H') {
      useHint(game);
      repaint();
    } else if (event.key === 's' || event.key === 'S') {
      shuffleBoard(game);
      repaint();
    }
  });
}
