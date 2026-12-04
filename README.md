[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rexzy180/chainweave/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/rexzy180/chainweave/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Chainweave — weave a chain of words

An entry for [make.fun's **Build a Word Game People Want to Play**](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
($100, blind rounds, deadline 2026-12-06 20:00 UTC). No entry fee.

## The game

Trace words on a 4×4 letter loom — but every word must **chain**: each new
word has to start with the last letter of the word before it. Keep the chain
alive and your points multiply (×2, ×3, up to ×5). 90 seconds on the clock.

- **Trace** a word through touching tiles (diagonals count), 3–8 letters,
  from the built-in word list of ~2,600 everyday English words. A golden
  thread draws itself through the tiles as you trace.
- **Chain it:** the banner always shows the letter your next word must start
  with. Tiles that can start it glow gold, and the chain trail under the
  banner shows every word woven so far.
- **Score:** Scrabble-ish letter values (printed on every tile) + a length
  bonus, × your chain multiplier. Rare letters (Q, Z, J, X) are worth the
  most. Weave through the **✦ golden tile** to double a whole word.
- **Stuck?** Shuffle for fresh letters (−25 points, the chain stays
  playable) or take a hint (−15, three per game) that lights up a word.
- Best score is saved in the browser. Works offline, no sign-up, no network.

## Controls

Click or drag tiles · `Enter` weave the word · `Backspace` undo a tile ·
`Esc` clear · `H` hint · `S` shuffle.

## Play it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Or open `game/index.html` through any static server. `?seed=N` fixes the
board; `?shot=start|play|end&seed=N` stages a deterministic scene (used for
the screenshots in `screenshots/`).

## Layout

- `game/` — the game itself, static files only, no build step, no network:
  `index.html`, `styles.css`, and `src/` split by job (`config`, `words`,
  `random`, `grid`, `game`, `render`, `input`, `shots`, `main`).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` and
  writes `dossier.json` with the vendored `vendor/makefun-game.ts`.
- `screenshots/` — 1-start (how to play), 2-play (a round in progress),
  3-end (final score).
- `LICENSE` — MIT.

## Tests

Logic tests (board generation, solver, chain rule, scoring, timer, golden
✦ tile) and a real Playwright play-through (trace a word, thread line,
chain trail, chain-break rejection, hint, shuffle, timer, console/network
checks, screenshots) live beside the repo in `../tests2/`.
