# Vowel Heist — steal the vowels back

[![make.fun competition](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/)
[![make.fun rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/CourseBar101/vowel-heist/rank.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/)
[![make.fun reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/CourseBar101/vowel-heist/reward.svg)](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/)

Vex the Thief stole every vowel from the dictionary. Each word arrives with
only its consonants left: read the clue, type the missing vowels back in, and
press CHECK to restore it.

## The twist

Any real word that fits the skeleton counts. If the skeleton spells `C_T`,
then CAT, COT and CUT all score — fool the Thief with a **sneaky restore**
for a bonus.

## How a round plays

- 8 words, 3 minutes on the round clock, 3 hearts.
- Each word gives you 3 keys and 30 seconds. Every wrong check breaks a key;
  run out of keys or time on a word and you lose a heart.
- Points: 10 per letter, plus 2 per second left on the word clock, plus 25
  for a perfect restore, plus 15 for a sneaky one. Consecutive solves build a
  streak multiplier up to x3.
- Lose all 3 hearts or run out of time and the round is lost; restore all 8
  words to win.

## Controls

- Type **A E I O U** to fill the selected blank (or click a vowel button).
- **ENTER** checks the word, **BACKSPACE** erases, click a blank to pick it.
- **P** pauses, **M** mutes, **SPACE** starts / restarts.

## Play it

Serve `game/` with any static server and open `index.html` — no install, no
network. Locally: `node serve.ts`, then open http://localhost:8080.

## Layout

- `game/` — the game: `index.html`, `style.css`, `src/` (one job per file:
  `config.js` tuning, `words.js` word list, `state.js` rules, `render.js`
  painting, `input.js` keyboard and mouse, `sound.js` blips, `shots.js`
  screenshot scenes, `main.js` boot and loop).
- `screenshots/` — 4 screenshots of the real game: title, mid-round, sneaky
  restore, round end. Staged with `?shot=start|play|sneaky|end&seed=1`
  (see `shots.json`).
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored library
  (`vendor/makefun-game.ts`, unchanged from the kit).
- `serve.ts` — tiny static server for local play.

## Entry

Built for the make.fun bounty "Build a Word Game People Want to Play"
(`u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01`).
