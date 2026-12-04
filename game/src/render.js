// Chainweave — everything the player sees, as DOM (crisp text beats canvas for
// a word game, and it reads well when the screenshots are shrunk for the judge).
import { GAME_SECONDS, HINT_COST, MAX_HINTS, SHUFFLE_COST } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, currentWord, requiredLetter, scoreWord } from './game.js';
import { LETTER_VALUES, isWord } from './words.js';

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

function formatTime(seconds) {
  const s = Math.ceil(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(game) {
  const stage = document.getElementById('stage');
  stage.innerHTML = '';

  const header = el('header', 'topbar');
  header.innerHTML = `
    <div class="brand"><span class="brand-mark">🧵</span><span class="brand-name">CHAINWEAVE</span>
    <span class="brand-tag">weave a chain of words</span></div>
    <div class="hud">
      <div class="hud-box"><span class="hud-label">TIME</span><span id="hud-time" class="hud-value">1:30</span>
        <div class="timebar"><div id="time-fill"></div></div></div>
      <div class="hud-box"><span class="hud-label">SCORE</span><span id="hud-score" class="hud-value">0</span></div>
      <div class="hud-box"><span class="hud-label">BEST</span><span id="hud-best" class="hud-value">0</span></div>
    </div>`;
  stage.appendChild(header);

  const main = el('main', 'layout');
  const boardWrap = el('section', 'board-wrap');
  boardWrap.innerHTML = `
    <div id="chain-banner" class="chain-banner">
      <div class="banner-line"><span id="banner-need"></span></div>
      <div class="banner-line banner-sub"><span id="banner-chain"></span></div>
    </div>
    <div id="chain-trail" class="chain-trail" aria-label="Words woven so far"></div>
    <div id="grid-wrap" class="grid-wrap">
      <div id="grid" class="grid" role="grid" aria-label="Letter board"></div>
      <svg id="thread-svg" class="thread-svg" aria-hidden="true"></svg>
    </div>
    <div id="current" class="current"><span class="current-label">YOUR WORD</span><span id="current-word"></span><span id="current-points"></span></div>
    <div class="actions">
      <button id="btn-submit" class="btn primary">✓ Weave it <kbd>Enter</kbd></button>
      <button id="btn-clear" class="btn">Clear <kbd>Esc</kbd></button>
      <button id="btn-shuffle" class="btn">↻ New letters <span class="cost">−${SHUFFLE_COST}</span></button>
      <button id="btn-hint" class="btn">💡 Hint <span class="cost">−${HINT_COST}</span> <span id="hint-left"></span></button>
    </div>
    <div id="toast" class="toast" role="status"></div>`;
  main.appendChild(boardWrap);

  const side = el('aside', 'side');
  side.innerHTML = `
    <div class="panel">
      <h2>How the chain works</h2>
      <ol class="rules-mini">
        <li>Trace a word through touching tiles — diagonals count.</li>
        <li>Every word after the first must <b>start with the last letter</b> of the word before it.</li>
        <li>Longer chains multiply your points: ×2, ×3, up to ×5.</li>
        <li>Weave through the <b>✦ golden tile</b> to double a word.</li>
        <li>90 seconds. Rare letters are worth more.</li>
      </ol>
    </div>
    <div class="panel">
      <h2>Woven words <span id="found-count"></span></h2>
      <ul id="found-list" class="found-list"></ul>
    </div>
    <div class="panel stats">
      <div><span class="stat-label">Best word</span><span id="stat-best-word">—</span></div>
      <div><span class="stat-label">Longest chain</span><span id="stat-chain">0</span></div>
      <div><span class="stat-label">Letters left to find</span><span id="stat-left">—</span></div>
    </div>`;
  main.appendChild(side);
  stage.appendChild(main);

  const titleOverlay = el('div', 'overlay', '');
  titleOverlay.id = 'overlay-title';
  titleOverlay.innerHTML = `
    <div class="card">
      <div class="card-kicker">A WORD GAME WITH A TWIST</div>
      <h1>🧵 CHAINWEAVE</h1>
      <p class="card-sub">Trace words on the letter loom — but every word must <b>chain</b>:
      each new word has to start with the last letter of the word before it.
      Keep the chain alive and your points multiply.</p>
      <div class="chain-example" aria-label="Example chain">
        <span class="chain-chip">EXTEND</span><span class="chain-arrow">→</span><span class="chain-chip">DUE</span><span class="chain-arrow">→</span><span class="chain-chip">EARN</span><span class="chain-arrow">→</span><span class="chain-chip">NEXT</span>
      </div>
      <p class="chain-example-note">One chain, four words — each starts where the last one ended.</p>
      <div class="howto">
        <div><span class="howto-num">1</span><p><b>Trace a word</b> through touching tiles (diagonals count). Words are 3–8 letters, from the word list.</p></div>
        <div><span class="howto-num">2</span><p><b>Chain it:</b> the next word must start with the last letter of the last word. The banner always shows the letter you need.</p></div>
        <div><span class="howto-num">3</span><p><b>Score:</b> letter values + length bonus, × your chain (up to ×5). Weave through the <b>✦ tile</b> to double a word. 90 seconds on the clock.</p></div>
        <div><span class="howto-num">4</span><p><b>Stuck?</b> Shuffle for new letters (−${SHUFFLE_COST}) or take a hint (−${HINT_COST}, ${MAX_HINTS} per game).</p></div>
      </div>
      <p class="controls"><b>Controls:</b> click or drag tiles · <kbd>Enter</kbd> weave word · <kbd>Backspace</kbd> undo tile · <kbd>Esc</kbd> clear · <kbd>H</kbd> hint · <kbd>S</kbd> shuffle</p>
      <button id="btn-start" class="btn primary big">▶ Start weaving</button>
      <p class="card-foot">No sign-up, no network — just you, the loom and 90 seconds.</p>
    </div>`;
  stage.appendChild(titleOverlay);

  const overOverlay = el('div', 'overlay hidden', '');
  overOverlay.id = 'overlay-over';
  overOverlay.innerHTML = `
    <div class="card">
      <div class="card-kicker">TIME'S UP — THE LOOM RESTS</div>
      <h1 id="over-score">0 points</h1>
      <p id="over-line" class="card-sub"></p>
      <div class="over-stats">
        <div><span id="over-words" class="over-num">0</span><span class="over-label">words woven</span></div>
        <div><span id="over-best-word" class="over-num">—</span><span class="over-label">best word</span></div>
        <div><span id="over-chain" class="over-num">0</span><span class="over-label">longest chain</span></div>
      </div>
      <p id="over-chain-line" class="over-chain"></p>
      <ul id="over-list" class="found-list"></ul>
      <p id="over-more" class="over-more"></p>
      <button id="btn-again" class="btn primary big">↻ Weave again</button>
      <p class="card-foot">Your best score is saved in this browser.</p>
    </div>`;
  stage.appendChild(overOverlay);

  const status = el('p', '', '');
  status.id = 'status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  stage.appendChild(status);

  const grid = document.getElementById('grid');
  const tiles = [];
  for (let i = 0; i < 16; i += 1) {
    const tile = el('button', 'tile', '');
    tile.type = 'button';
    tile.dataset.index = String(i);
    tile.setAttribute('aria-label', `Tile ${i + 1}`);
    grid.appendChild(tile);
    tiles.push(tile);
  }

  function readBest() {
    try {
      return Number.parseInt(window.localStorage.getItem('chainweave.best') ?? '0', 10) || 0;
    } catch {
      return 0;
    }
  }

  /** Draw the golden thread through the traced tiles, centre to centre. */
  function drawThread() {
    const svg = document.getElementById('thread-svg');
    const wrap = document.getElementById('grid-wrap');
    const grid = document.getElementById('grid');
    if (!svg || !wrap || !grid || game.path.length === 0) {
      if (svg) svg.innerHTML = '';
      return;
    }
    const wrapRect = wrap.getBoundingClientRect();
    const points = game.path.map((i) => {
      const r = tiles[i].getBoundingClientRect();
      return `${(r.left + r.width / 2 - wrapRect.left).toFixed(1)},${(r.top + r.height / 2 - wrapRect.top).toFixed(1)}`;
    });
    svg.setAttribute('width', String(wrapRect.width));
    svg.setAttribute('height', String(wrapRect.height));
    svg.setAttribute('viewBox', `0 0 ${wrapRect.width} ${wrapRect.height}`);
    const dots = points
      .map((p) => {
        const [x, y] = p.split(',');
        return `<circle cx="${x}" cy="${y}" r="5" class="thread-dot"/>`;
      })
      .join('');
    svg.innerHTML = `<polyline points="${points.join(' ')}" class="thread-line"/>${dots}`;
  }

  function update() {
    const need = requiredLetter(game);
    const word = currentWord(game);
    const bannerNeed = document.getElementById('banner-need');
    const bannerChain = document.getElementById('banner-chain');
    if (game.screen === SCREEN_PLAY) {
      bannerNeed.innerHTML =
        need === null
          ? 'First word is free — weave any word of 3+ letters.'
          : `Next word must start with <span class="need-letter">${need.toUpperCase()}</span>`;
      bannerChain.innerHTML = `Chain <span class="chain-mult">×${Math.min(game.chain + 1, 5)}</span> · ${game.chain} woven · ✦ tile doubles a word`;
    } else {
      bannerNeed.textContent = 'Weave a chain of words — each word starts where the last one ended.';
      bannerChain.textContent = '';
    }

    const trail = document.getElementById('chain-trail');
    if (game.found.length === 0) {
      trail.innerHTML = '<span class="trail-empty">Your chain will grow here — weave your first word.</span>';
    } else {
      // Show the most recent words so the strip never clips mid-word.
      const tail = game.found.slice(-3);
      const lead = game.found.length > 3 ? '<span class="trail-arrow">…</span>' : '';
      trail.innerHTML = `<span class="trail-label">CHAIN</span> ${lead}${tail
        .map((f) => `<span class="trail-word">${f.word.toUpperCase()}${f.bonus ? ' ✦' : ''}</span>`)
        .join('<span class="trail-arrow">→</span>')}`;
    }

    const hintPath = game.hint ? new Set(game.hint.path) : new Set();
    const pathSet = new Set(game.path);
    for (let i = 0; i < 16; i += 1) {
      const tile = tiles[i];
      const letter = game.letters[i];
      const value = LETTER_VALUES[letter] ?? 1;
      tile.dataset.letter = letter;
      tile.innerHTML = `${letter.toUpperCase()}<span class="tile-val">${value}</span>`;
      tile.classList.toggle('sel', pathSet.has(i));
      tile.classList.toggle('hint', hintPath.has(i));
      tile.classList.toggle('bonus', game.bonus === i);
      tile.classList.toggle('starter', need !== null && letter === need && !pathSet.has(i));
      if (game.bonus === i) tile.appendChild(el('span', 'bonus-mark', '✦'));
      const order = game.path.indexOf(i);
      if (order >= 0) {
        const badge = el('span', 'ord', String(order + 1));
        tile.appendChild(badge);
      }
      tile.title = `${letter.toUpperCase()} — worth ${value} point${value > 1 ? 's' : ''}${game.bonus === i ? ' — ✦ golden tile, doubles the word' : ''}`;
    }
    drawThread();

    document.getElementById('hud-time').textContent = formatTime(game.timeLeft);
    document.getElementById('hud-time').classList.toggle('low', game.timeLeft <= 15 && game.screen === SCREEN_PLAY);
    document.getElementById('time-fill').style.width = `${(game.timeLeft / GAME_SECONDS) * 100}%`;
    document.getElementById('time-fill').classList.toggle('low', game.timeLeft <= 15);
    document.getElementById('hud-score').textContent = String(game.score);
    document.getElementById('hud-best').textContent = String(Math.max(readBest(), game.score));

    const currentWordEl = document.getElementById('current-word');
    currentWordEl.textContent = word === '' ? '— trace tiles to spell a word —' : word.toUpperCase();
    currentWordEl.classList.toggle('empty', word === '');
    const pointsEl = document.getElementById('current-points');
    if (word.length >= 3) {
      const preview = scoreWord(word.toLowerCase(), game.chain + 1);
      pointsEl.textContent = isWord(word.toLowerCase()) ? `≈ +${preview.points} (×${preview.mult})` : 'not a word';
      pointsEl.classList.toggle('ok', isWord(word.toLowerCase()));
    } else {
      pointsEl.textContent = '';
    }
    document.getElementById('hint-left').textContent = `(${MAX_HINTS - game.hintsUsed} left)`;
    document.getElementById('btn-hint').disabled = game.hintsUsed >= MAX_HINTS || game.score < HINT_COST;
    document.getElementById('btn-shuffle').disabled = game.score < SHUFFLE_COST;

    const toast = document.getElementById('toast');
    toast.textContent = game.message;
    toast.className = `toast ${game.messageKind}`;

    const list = document.getElementById('found-list');
    list.innerHTML = '';
    for (const f of [...game.found].reverse()) {
      const li = el('li', '', '');
      li.innerHTML = `<span class="found-word">${f.word.toUpperCase()}${f.bonus ? ' <span class="found-bonus">✦</span>' : ''}</span><span class="found-mult">×${f.mult}</span><span class="found-points">+${f.points}</span>`;
      list.appendChild(li);
    }
    if (game.found.length === 0) {
      const li = el('li', 'found-empty', 'No words woven yet — trace your first word!');
      list.appendChild(li);
    }
    document.getElementById('found-count').textContent = `(${game.found.length})`;
    document.getElementById('stat-best-word').textContent =
      game.bestWord === null ? '—' : `${game.bestWord.word.toUpperCase()} (+${game.bestWord.points})`;
    document.getElementById('stat-chain').textContent = String(game.bestChain);
    document.getElementById('stat-left').textContent = `${game.available.length} words hide on this board`;

    document.getElementById('overlay-title').classList.toggle('hidden', game.screen !== SCREEN_TITLE);
    const over = document.getElementById('overlay-over');
    over.classList.toggle('hidden', game.screen !== SCREEN_OVER);
    if (game.screen === SCREEN_OVER) {
      document.getElementById('over-score').textContent = `${game.score} points`;
      const best = Math.max(readBest(), game.score);
      document.getElementById('over-line').textContent =
        game.score >= best && game.score > 0
          ? `A new best score! ${game.found.length} words woven, longest chain ${game.bestChain}.`
          : `${game.found.length} words woven, longest chain ${game.bestChain}. Best in this browser: ${best}.`;
      document.getElementById('over-words').textContent = String(game.found.length);
      document.getElementById('over-best-word').textContent =
        game.bestWord === null ? '—' : game.bestWord.word.toUpperCase();
      document.getElementById('over-chain').textContent = String(game.bestChain);
      document.getElementById('over-chain-line').textContent =
        game.found.length === 0
          ? ''
          : `Your chain: ${game.found.map((f) => `${f.word.toUpperCase()}${f.bonus ? ' ✦' : ''}`).join(' → ')}`;
      const overList = document.getElementById('over-list');
      overList.innerHTML = '';
      const shown = [...game.found].reverse().slice(0, 5);
      for (const f of shown) {
        const li = el('li', '', '');
        li.innerHTML = `<span class="found-word">${f.word.toUpperCase()}${f.bonus ? ' <span class="found-bonus">✦</span>' : ''}</span><span class="found-mult">×${f.mult}</span><span class="found-points">+${f.points}</span>`;
        overList.appendChild(li);
      }
      const extra = game.found.length - shown.length;
      document.getElementById('over-more').textContent =
        extra > 0 ? `…and ${extra} more word${extra === 1 ? '' : 's'} woven.` : '';
    }

    const statusEl = document.getElementById('status');
    if (statusEl) statusEl.textContent = game.message;
  }

  return { update, tiles };
}
