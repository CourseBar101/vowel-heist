// The screenshot scenes behind ?shot=start|play|sneaky|end. Each one plays the
// real rules forward from a fresh round for a fixed script of moves — typing
// vowels and pressing CHECK through the same functions the player uses — so
// the frame is what a short game really looks like, and the same seed always
// gives the same frame.
import { checkWord, createGame, advance, startRound, typeVowel } from './state.js';
import { isVowel, lookup } from './words.js';

/** The vowels of `word`, in letter order — the keys that restore it exactly. */
function trueVowels(word) {
  return [...word].filter((letter) => isVowel(letter));
}

/** Type the vowels of the current word, in order, and check. */
function solveCurrentWord(game) {
  const target = game.word.entry.w;
  for (const vowel of trueVowels(target)) typeVowel(game, vowel);
  return checkWord(game);
}

/** Freeze the clocks where a screenshot reads well. */
function freezeClocks(game, roundSeconds, wordSeconds) {
  game.timeLeft = roundSeconds;
  game.wordTimeLeft = wordSeconds;
}

/** Find the CAT entry: the target of the sneaky scene (COT fits too). */
function catEntry() {
  return lookup('CAT');
}

/**
 * Set `game` to the named scene (start, play, sneaky or end; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, game) {
  if (name === 'play') {
    startRound(game);
    // Solve the first word perfectly, so the score and streak are alive.
    solveCurrentWord(game);
    advance(game);
    // Stage the next word that has at least two blanks: one vowel right and
    // one wrong, checked, so one tile locks green and a key is lost; then a
    // fresh vowel typed into the open blank, unchecked, mid-thought.
    while (game.word.blanks.length < 2) {
      solveCurrentWord(game);
      advance(game);
    }
    const target = game.word.entry.w;
    const vowels = trueVowels(target);
    const wrong = ['A', 'E', 'I', 'O', 'U'].find((vowel) => vowel !== vowels[1]);
    typeVowel(game, vowels[0]);
    typeVowel(game, wrong);
    for (let index = 2; index < vowels.length; index += 1) typeVowel(game, vowels[index]);
    checkWord(game);
    typeVowel(game, vowels[1]);
    freezeClocks(game, 141, 21);
    return game.screen;
  }
  if (name === 'sneaky') {
    const cat = catEntry();
    const rest = game.roundWords.filter((entry) => entry.w !== 'CAT').slice(0, 7);
    game.roundWords = [cat, ...rest];
    startRound(game);
    // The clue says "small pet that purrs" — but COT fits the C_T skeleton
    // too, and any real word that fits counts. Type O, check, and the Thief
    // is fooled.
    typeVowel(game, 'O');
    checkWord(game);
    freezeClocks(game, 132, 30);
    return game.screen;
  }
  if (name === 'end') {
    startRound(game);
    for (let index = 0; index < 8; index += 1) {
      solveCurrentWord(game);
      if (game.screen === 'play') advance(game);
    }
    return game.screen;
  }
  // start (and anything else): the title screen, rules and all.
  return game.screen;
}

export { createGame };
