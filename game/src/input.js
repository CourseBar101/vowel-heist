// Input: keyboard and mouse, both feeding the same actions. Vowel keys type
// into the selected blank; Enter checks; Backspace erases; a click on a blank
// moves the cursor; the vowel buttons do the same as their keys.
import { VOWELS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(handlers) {
  const queue = [];
  const pressed = new Set();

  function push(action) {
    queue.push(action);
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const key = event.key.toUpperCase();
    if (VOWELS.includes(key)) {
      handlers.onVowel(key);
      event.preventDefault();
      return;
    }
    if (event.key === 'Enter') {
      push(ACTION_CONFIRM);
      event.preventDefault();
    } else if (event.key === 'Backspace') {
      handlers.onErase();
      event.preventDefault();
    } else if (key === 'P') {
      push(ACTION_PAUSE);
    } else if (key === 'M') {
      push(ACTION_MUTE);
    } else if (event.key === ' ') {
      push(ACTION_CONFIRM);
      event.preventDefault();
    }
  }

  function onTilesClick(event) {
    const tile = event.target.closest('.tile.blank');
    if (tile === null) return;
    handlers.onSelectBlank(Number(tile.dataset.index));
  }

  function onVowelsClick(event) {
    const button = event.target.closest('.vowel-btn');
    if (button === null) return;
    handlers.onVowel(button.dataset.vowel);
  }

  window.addEventListener('keydown', onKeyDown);
  document.getElementById('tiles').addEventListener('click', onTilesClick);
  document.getElementById('vowel-row').addEventListener('click', onVowelsClick);
  document.getElementById('start-btn').addEventListener('click', () => push(ACTION_CONFIRM));
  document.getElementById('again-btn').addEventListener('click', () => push(ACTION_CONFIRM));
  document.getElementById('check-btn').addEventListener('click', () => push(ACTION_CONFIRM));
  document.getElementById('erase-btn').addEventListener('click', () => handlers.onErase());

  return {
    takeActions() {
      let actions = 0;
      while (queue.length > 0) actions |= queue.shift();
      return actions;
    },
    pressed,
  };
}
