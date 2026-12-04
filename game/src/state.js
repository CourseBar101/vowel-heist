// The game itself: one round of eight words, a round clock, three hearts, three
// keys per word. The player types vowels into the blanks of a word's skeleton,
// presses CHECK, and the game locks the right ones green and flashes the wrong
// ones red. Fill every blank to restore the word — or a different real word
// that fits the same skeleton, which the Thief never sees coming.
import { GRADES, ROUND, SCORE, TAUNTS, WORD } from './config.js';
import { isVowel, lookup, WORDS } from './words.js';
import { shuffle } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

export const EVENT_NONE = 0;
export const EVENT_SOLVED = 1;
export const EVENT_FAILED = 2;
export const EVENT_OVER = 4;
export const EVENT_WRONG = 8;

/** A round climbs in length: two short words, three middling, three long. */
const LENGTH_BANDS = [3, 3, 4, 5, 5, 6, 7, 8];

/** Pick the round's eight words from `random`, one per length band. */
export function dealRound(random) {
  const byLength = new Map();
  for (const entry of WORDS) {
    const len = entry.w.length;
    if (!byLength.has(len)) byLength.set(len, []);
    byLength.get(len).push(entry);
  }
  const picked = [];
  for (const band of LENGTH_BANDS) {
    const pool = shuffle(byLength.get(band) ?? byLength.get(5), random);
    let choice = pool.find((entry) => !picked.includes(entry));
    if (choice === undefined) choice = pool[0];
    picked.push(choice);
  }
  return shuffle(picked, random);
}

/** A fresh word in progress: its skeleton, the vowels typed so far, the blanks. */
function newWordState(entry) {
  const letters = [...entry.w];
  const blanks = letters.map((letter, index) => ({ index, letter, filled: '', locked: false }));
  return {
    entry,
    letters,
    blanks: blanks.filter((blank) => isVowel(blank.letter)),
    filled: new Map(),
    locked: new Set(),
    selected: 0,
    keys: WORD.keys,
    wrongChecks: 0,
    started: false,
  };
}

export function createGame(random, wordList) {
  const game = {
    random,
    screen: SCREEN_TITLE,
    roundWords: wordList ?? dealRound(random),
    wordIndex: 0,
    word: null,
    score: 0,
    best: 0,
    streak: 0,
    bestStreak: 0,
    solved: 0,
    perfect: 0,
    sneaky: 0,
    hearts: ROUND.hearts,
    timeLeft: ROUND.seconds,
    wordTimeLeft: WORD.seconds,
    message: '',
    messageKind: '',
    tauntIndex: 0,
    won: false,
    grade: null,
    gradeLine: '',
    flash: null,
  };
  return game;
}

function currentTarget(game) {
  return game.roundWords[game.wordIndex];
}

export function startRound(game) {
  game.screen = SCREEN_PLAY;
  game.wordIndex = 0;
  game.score = 0;
  game.streak = 0;
  game.bestStreak = 0;
  game.solved = 0;
  game.perfect = 0;
  game.sneaky = 0;
  game.hearts = ROUND.hearts;
  game.timeLeft = ROUND.seconds;
  game.message = 'The Thief stole the vowels. Steal them back!';
  game.messageKind = '';
  game.won = false;
  game.grade = null;
  startWord(game);
}

function startWord(game) {
  game.word = newWordState(currentTarget(game));
  game.wordTimeLeft = WORD.seconds;
  game.flash = null;
}

function nextWordOrEnd(game) {
  game.wordIndex += 1;
  if (game.wordIndex >= game.roundWords.length) {
    endRound(game, true);
    return;
  }
  startWord(game);
}

function gradeFor(score) {
  for (const row of GRADES) {
    if (score >= row.min) return row;
  }
  return GRADES[GRADES.length - 1];
}

function endRound(game, won) {
  game.screen = SCREEN_OVER;
  game.won = won;
  const row = gradeFor(game.score);
  game.grade = row.grade;
  game.gradeLine = row.line;
  if (game.score > game.best) game.best = game.score;
}

/** The letters the player has typed, as one word, blanks as '_'. */
export function typedWord(game) {
  const word = game.word;
  return word.letters
    .map((letter, index) => {
      if (!isVowel(letter)) return letter;
      const filled = word.filled.get(index);
      return filled === undefined ? '_' : filled;
    })
    .join('');
}

/** The blank the cursor sits on, or null when every blank is filled. */
export function selectedBlank(game) {
  const word = game.word;
  const open = word.blanks.filter((blank) => !word.locked.has(blank.index));
  if (open.length === 0) return null;
  const at = open.find((blank) => blank.index === word.blanks[word.selected]?.index);
  return at ?? open[0];
}

function advanceSelection(game) {
  const word = game.word;
  const open = word.blanks.filter((blank) => !word.locked.has(blank.index));
  if (open.length === 0) return;
  const current = selectedBlank(game);
  const at = open.indexOf(current);
  word.selected = word.blanks.indexOf(open[(at + 1) % open.length]);
}

/** Type a vowel into the selected blank. Returns false when it cannot go in. */
export function typeVowel(game, vowel) {
  if (game.screen !== SCREEN_PLAY || game.word === null) return false;
  const blank = selectedBlank(game);
  if (blank === null) return false;
  game.word.filled.set(blank.index, vowel);
  game.word.started = true;
  game.flash = null;
  advanceSelection(game);
  return true;
}

/** Clear the last vowel typed (or the selected blank). */
export function erase(game) {
  if (game.screen !== SCREEN_PLAY || game.word === null) return false;
  const word = game.word;
  const filled = word.blanks.filter(
    (blank) => !word.locked.has(blank.index) && word.filled.has(blank.index),
  );
  if (filled.length === 0) return false;
  const last = filled[filled.length - 1];
  word.filled.delete(last.index);
  word.selected = word.blanks.indexOf(last);
  game.flash = null;
  return true;
}

/** Click a blank tile to move the cursor onto it. */
export function selectBlank(game, letterIndex) {
  if (game.screen !== SCREEN_PLAY || game.word === null) return false;
  const blank = game.word.blanks.find((item) => item.index === letterIndex);
  if (blank === undefined || game.word.locked.has(letterIndex)) return false;
  game.word.selected = game.word.blanks.indexOf(blank);
  return true;
}

function multiplierFor(streak) {
  return Math.min(1 + SCORE.streakStep * (streak - 1), SCORE.streakCap);
}

function solveWord(game, solvedWord, sneaky) {
  const word = game.word;
  const target = word.entry.w;
  for (const blank of word.blanks) word.locked.add(blank.index);
  const perfect = word.wrongChecks === 0;
  const base = SCORE.perLetter * target.length;
  const timeBonus = Math.round(game.wordTimeLeft) * SCORE.perSecondLeft;
  const streakBefore = game.streak;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.solved += 1;
  if (perfect) game.perfect += 1;
  if (sneaky) game.sneaky += 1;
  const points = Math.round(
    (base + timeBonus + (perfect ? SCORE.perfectBonus : 0) + (sneaky ? SCORE.sneakyBonus : 0)) *
      multiplierFor(game.streak),
  );
  game.score += points;
  const taunt = TAUNTS[game.tauntIndex % TAUNTS.length];
  game.tauntIndex += 1;
  if (sneaky) {
    game.message = `SNEAKY RESTORE! “${solvedWord}” fits the skeleton too — the Thief never saw it coming! +${points}`;
    game.messageKind = 'sneaky';
  } else {
    const bits = [`Restored “${target}”! +${points}`];
    if (perfect) bits.push('Perfect restore!');
    if (game.streak > 1) bits.push(`Streak x${multiplierFor(game.streak)}`);
    bits.push(taunt);
    game.message = bits.join(' ');
    game.messageKind = 'good';
  }
  game.flash = null;
  game.word = { ...word, done: true, solvedWord };
  return EVENT_SOLVED;
}

function failWord(game, reason) {
  game.hearts -= 1;
  game.streak = 0;
  const target = game.word.entry.w;
  game.message = `${reason} The word was “${target}”. A heart is lost.`;
  game.messageKind = 'bad';
  game.flash = null;
  if (game.hearts <= 0) {
    endRound(game, false);
    return EVENT_OVER;
  }
  return EVENT_FAILED;
}

/**
 * Check the vowels typed so far. First the whole word is tried: a typed word
 * that is a real word in the list restores the round — the target itself, or
 * a different word that fits the same skeleton, which scores a sneaky
 * restore the Thief never sees coming. Otherwise the blanks are checked one
 * by one against the target: the right ones lock green, the wrong ones flash
 * red, clear, and each costs a key.
 */
export function checkWord(game) {
  if (game.screen !== SCREEN_PLAY || game.word === null) return EVENT_NONE;
  const word = game.word;
  const filled = typedWord(game);
  if (filled.includes('_')) {
    game.message = 'Fill every blank before you check.';
    game.messageKind = '';
    return EVENT_NONE;
  }
  const target = word.entry.w;
  if (filled === target) return solveWord(game, target, false);
  if (lookup(filled) !== undefined) return solveWord(game, filled, true);
  const wrong = [];
  for (const blank of word.blanks) {
    if (word.filled.get(blank.index) === blank.letter) word.locked.add(blank.index);
    else wrong.push(blank);
  }
  if (wrong.length === 0) return solveWord(game, target, false);
  word.wrongChecks += 1;
  word.keys -= wrong.length;
  for (const blank of wrong) word.filled.delete(blank.index);
  game.flash = { kind: 'wrong', indexes: wrong.map((blank) => blank.index) };
  if (word.keys <= 0) {
    return failWord(game, 'Out of keys!');
  }
  game.message = `${wrong.length === 1 ? 'A vowel is wrong' : `${wrong.length} vowels are wrong`} — ${word.keys} ${word.keys === 1 ? 'key' : 'keys'} left.`;
  game.messageKind = 'bad';
  return EVENT_WRONG;
}

/** Move on after a solved or failed word; the renderer shows the word first. */
export function advance(game) {
  if (game.screen !== SCREEN_PLAY || game.word === null) return;
  nextWordOrEnd(game);
}

/**
 * Tick the clocks by `seconds`. Returns events: a word timing out fails it,
 * the round clock running out ends the round.
 */
export function tick(game, seconds) {
  if (game.screen !== SCREEN_PLAY) return EVENT_NONE;
  game.timeLeft = Math.max(0, game.timeLeft - seconds);
  game.wordTimeLeft = Math.max(0, game.wordTimeLeft - seconds);
  if (game.timeLeft <= 0) {
    endRound(game, false);
    game.message = 'Time is up — the Thief slips away with the vowels.';
    return EVENT_OVER;
  }
  if (game.wordTimeLeft <= 0) {
    return failWord(game, 'Out of time on this word!');
  }
  return EVENT_NONE;
}

/** How much of the round clock and the word clock is left, 0 to 1. */
export function clockFractions(game) {
  return {
    round: game.timeLeft / ROUND.seconds,
    word: game.wordTimeLeft / WORD.seconds,
  };
}

/** The words the round drew, for the end screen and the shots. */
export function roundList(game) {
  return game.roundWords.map((entry) => entry.w);
}
export { lookup };
