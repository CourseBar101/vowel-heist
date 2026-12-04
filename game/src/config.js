// Every tuning number and colour in one place. The stage is a fixed 1280x800 logical
// area; the page scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 800 };

/** Words in one round, seconds on the round clock, hearts for the round. */
export const ROUND = {
  words: 8,
  seconds: 180,
  hearts: 3,
};

/** Seconds to restore one word, and keys (wrong checks) allowed on it. */
export const WORD = {
  seconds: 30,
  keys: 3,
};

/** The five vowels the player may type; every stolen letter is one of these. */
export const VOWELS = ['A', 'E', 'I', 'O', 'U'];

/**
 * Points: each solved word pays 10 per letter, plus 2 per second left on the
 * word clock, plus 25 for a perfect restore (no wrong check on that word),
 * plus 15 when the restore is sneaky (a different real word that fits the
 * skeleton). The streak multiplier grows with consecutive solves, to x3.
 */
export const SCORE = {
  perLetter: 10,
  perSecondLeft: 2,
  perfectBonus: 25,
  sneakyBonus: 15,
  streakStep: 0.5,
  streakCap: 3,
};

/** Grades shown on the end screen, by final score. */
export const GRADES = [
  { min: 1500, grade: 'S', line: 'Master of Vowels!' },
  { min: 1100, grade: 'A', line: 'Fine thievery!' },
  { min: 750, grade: 'B', line: 'A fair haul.' },
  { min: 0, grade: 'C', line: 'The Thief got away this time.' },
];

/** Vex the Vowel Thief taunts the player after each solved word. */
export const TAUNTS = [
  'Vex the Thief grumbles and drops a vowel.',
  'Vex stamps his little foot.',
  'Vex mutters: “Those were MY vowels!”',
  'Vex shakes his fist at the dictionary.',
  'Vex tries to hide — too slow!',
  'Vex drops his loot bag and runs.',
];

export const PALETTE = {
  backdrop: '#14131f',
  stage: '#1c1a2e',
  panel: '#262340',
  panelEdge: '#3a3560',
  tile: '#2e2a4d',
  tileEdge: '#4a4480',
  blank: '#17152a',
  ink: '#f5f1e6',
  muted: '#a49ec7',
  gold: '#f2c94c',
  goldDeep: '#c99a1e',
  vowel: '#7c6ff0',
  vowelEdge: '#9a8fff',
  good: '#4ade80',
  bad: '#f87171',
  thief: '#e58ae0',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'vowel-heist.best';
