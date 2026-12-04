// Boot and the one loop: input is read every frame, the clocks tick in real
// time, and the renderer paints what is there. The game moves between four
// screens: title, play, paused and game over. After a word is solved or
// failed the game rests a beat, so the player reads the feedback, then moves
// on. ?seed=N fixes the round. ?shot=start|play|sneaky|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createGame, startRound, tick, typeVowel, erase, checkWord, selectBlank, advance, EVENT_FAILED, EVENT_OVER, EVENT_SOLVED, EVENT_WRONG, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './state.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const status = document.getElementById('status');
const game = createGame(createRandom(seed));
const renderer = createRenderer();
const sound = createSound();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  stageShot(name, game);
  let painted = 0;
  function paint() {
    // A staged end screen is a real win, so its own score is its best.
    renderer.draw(game, Math.max(readBest(), game.best));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput({
    onVowel(vowel) {
      if (game.screen !== SCREEN_PLAY || settleUntil !== 0) return;
      sound.unlock();
      if (typeVowel(game, vowel)) sound.type();
    },
    onErase() {
      if (game.screen !== SCREEN_PLAY || settleUntil !== 0) return;
      if (erase(game)) sound.type();
    },
    onSelectBlank(index) {
      if (game.screen !== SCREEN_PLAY || settleUntil !== 0) return;
      selectBlank(game, index);
    },
  });
  let best = readBest();
  let settleUntil = 0;
  let lastScreen = SCREEN_TITLE;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    sound.unlock();
    startRound(game);
    settleUntil = 0;
    announce('Playing. 8 words, 3 minutes, 3 hearts.');
  }

  function onRoundOver() {
    if (game.score > best) {
      best = game.score;
      saveBest(best);
    }
    if (game.won) sound.win();
    else sound.lose();
    announce(game.won ? `Round won. Score ${game.score}. Best ${best}.` : `Round lost. Score ${game.score}. Best ${best}.`);
  }

  function checkNow() {
    const event = checkWord(game);
    if (event === EVENT_SOLVED) {
      if (game.messageKind === 'sneaky') sound.sneaky();
      else sound.solve();
      settleUntil = performance.now() + 1800;
    } else if (event === EVENT_FAILED) {
      sound.bad();
      settleUntil = performance.now() + 2400;
    } else if (event === EVENT_WRONG) {
      sound.bad();
    }
  }

  function handleActions(now) {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_PAUSE && game.screen === SCREEN_PLAY) {
      game.screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (game.screen === SCREEN_PAUSED) {
      if (actions & (ACTION_PAUSE | ACTION_CONFIRM)) {
        game.screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (actions & ACTION_CONFIRM) {
      if (game.screen === SCREEN_TITLE || game.screen === SCREEN_OVER) startGame();
      else if (game.screen === SCREEN_PLAY && settleUntil === 0) checkNow();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    handleActions(now);
    if (game.screen === SCREEN_PLAY) {
      if (settleUntil !== 0 && now >= settleUntil) {
        advance(game);
        settleUntil = 0;
      } else if (settleUntil === 0) {
        const event = tick(game, dt);
        if (event === EVENT_FAILED) {
          sound.bad();
          settleUntil = now + 2400;
        }
      }
    }
    if (game.screen === SCREEN_OVER && lastScreen !== SCREEN_OVER) onRoundOver();
    lastScreen = game.screen;
    renderer.draw(game, best);
  }

  let last = performance.now();

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === SCREEN_PLAY) {
      game.screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Vowel Heist. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
