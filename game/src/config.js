// Chainweave — every tuning number and colour in one place.
// The board is a 4x4 grid; the page is a fixed 1280x720 stage scaled by CSS.
export const GRID_SIZE = 4;
export const MIN_WORD = 3;
export const MAX_WORD = 8;
export const GAME_SECONDS = 90;
export const SHUFFLE_COST = 25;
export const HINT_COST = 15;
export const MAX_HINTS = 3;
export const CHAIN_MULT_CAP = 5;

export const LETTER_BAG =
  'eeeeeeeeaaaaaaiiiioooonnnnrrrrttttllllssssuuuuddddggggbbccmmpfffhhvvwwyykjxqz';

/** Length bonus added to a word's letter-value sum before the chain multiplier. */
export function lengthBonus(len) {
  if (len >= 8) return 15;
  if (len >= 7) return 10;
  if (len >= 6) return 5;
  return 0;
}

export const PALETTE = {
  bg: '#171224',
  bg2: '#221a35',
  panel: '#251d3a',
  panel2: '#2e2450',
  ink: '#f5efe2',
  muted: '#b7aed6',
  gold: '#f2c94c',
  goldDeep: '#d9a441',
  thread: '#7fe0c3',
  threadDim: '#3d8f78',
  rose: '#ff7a90',
  tile: '#3a2f5e',
  tileEdge: '#574a86',
  tileHot: '#f2c94c',
  tileHotInk: '#241a05',
  good: '#7fe0c3',
  bad: '#ff7a90',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const BEST_KEY = 'chainweave.best';
export const BEST_CHAIN_KEY = 'chainweave.bestChain';
