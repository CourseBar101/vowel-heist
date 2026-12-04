// The renderer: it paints the game state into the page's DOM. Tiles are rebuilt
// only when the word's shape changes, so the wrong-vowel shake and the clock
// bars keep animating instead of restarting.
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, clockFractions, typedWord } from './state.js';
import { VOWELS } from './config.js';
import { isVowel } from './words.js';

function formatClock(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function createRenderer() {
  const $ = (id) => document.getElementById(id);
  const els = {
    stage: $('stage'),
    hud: $('hud'),
    hudScore: $('hud-score'),
    hudBest: $('hud-best'),
    hudTime: $('hud-time'),
    clockFill: $('clock-fill'),
    hudHearts: $('hud-hearts'),
    hudWord: $('hud-word'),
    title: $('screen-title'),
    play: $('screen-play'),
    over: $('screen-over'),
    titleBest: $('title-best'),
    clueCategory: $('clue-category'),
    clueText: $('clue-text'),
    tiles: $('tiles'),
    wordClock: $('word-clock'),
    wordClockFill: $('word-clock-fill'),
    keys: $('keys'),
    streak: $('streak'),
    vowelRow: $('vowel-row'),
    message: $('message'),
    endKicker: $('end-kicker'),
    endTitle: $('end-title'),
    endGrade: $('end-grade'),
    endLine: $('end-line'),
    endScore: $('end-score'),
    statSolved: $('stat-solved'),
    statPerfect: $('stat-perfect'),
    statSneaky: $('stat-sneaky'),
    statStreak: $('stat-streak'),
    endBest: $('end-best'),
    pauseVeil: $('pause-veil'),
  };

  for (const vowel of VOWELS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'vowel-btn';
    button.textContent = vowel;
    button.dataset.vowel = vowel;
    els.vowelRow.appendChild(button);
  }

  let lastTiles = '';
  let lastMessage = '';
  let lastScreen = '';

  function tilesSignature(game) {
    const word = game.word;
    if (word === null) return 'none';
    const filled = typedWord(game);
    const locked = [...word.locked].sort().join(',');
    const flash = game.flash === null ? '' : `f${game.flash.indexes.join(',')}`;
    return `${game.wordIndex}:${filled}:${locked}:${word.selected}:${flash}:${word.keys}`;
  }

  function drawTiles(game) {
    const word = game.word;
    els.tiles.innerHTML = '';
    if (word === null) return;
    word.letters.forEach((letter, index) => {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.dataset.index = String(index);
      if (!isVowel(letter)) {
        tile.classList.add('consonant');
        tile.textContent = letter;
      } else {
        tile.classList.add('blank');
        const filled = word.filled.get(index);
        if (word.locked.has(index)) {
          tile.classList.add('locked');
          // Show what the player typed, not the target letter: a sneaky
          // restore spells a different word than the target.
          tile.textContent = filled ?? letter;
        } else if (filled !== undefined) {
          tile.classList.add('filled');
          tile.textContent = filled;
        } else {
          tile.textContent = '·';
        }
        const open = word.blanks.filter((blank) => !word.locked.has(blank.index));
        const selected = open.find((blank) => blank.index === word.blanks[word.selected]?.index) ?? open[0];
        if (selected !== undefined && selected.index === index) tile.classList.add('selected');
        if (game.flash !== null && game.flash.indexes.includes(index)) tile.classList.add('flash');
      }
      els.tiles.appendChild(tile);
    });
  }

  function draw(game, best) {
    const screen = game.screen;
    if (screen !== lastScreen) {
      els.title.hidden = screen !== SCREEN_TITLE;
      els.play.hidden = screen !== SCREEN_PLAY;
      els.over.hidden = screen !== SCREEN_OVER;
      els.hud.hidden = screen === SCREEN_TITLE || screen === SCREEN_OVER;
      els.pauseVeil.hidden = screen !== SCREEN_PAUSED;
      lastScreen = screen;
      lastTiles = '';
    }
    if (screen === SCREEN_TITLE) {
      els.titleBest.innerHTML = best > 0 ? `Best score: <b>${best}</b> — can you beat it?` : 'No score yet — the dictionary is counting on you.';
      return;
    }
    if (screen === SCREEN_OVER) {
      els.endKicker.textContent = game.won ? 'THE HEIST IS OVER' : 'THE THIEF GOT AWAY';
      els.endTitle.innerHTML = game.won ? 'WORD HOARD<br>RESTORED!' : 'VOWELS STILL<br>STOLEN';
      els.endTitle.classList.toggle('lost', !game.won);
      els.endGrade.textContent = game.grade ?? '—';
      els.endLine.textContent = game.gradeLine;
      els.endScore.textContent = String(game.score);
      els.statSolved.textContent = String(game.solved);
      els.statPerfect.textContent = String(game.perfect);
      els.statSneaky.textContent = String(game.sneaky);
      els.statStreak.textContent = String(game.bestStreak);
      els.endBest.innerHTML = `Best score: <b>${best}</b>`;
      return;
    }
    if (screen === SCREEN_PAUSED) return;

    els.hudScore.textContent = String(game.score);
    els.hudBest.textContent = String(best);
    els.hudTime.textContent = formatClock(game.timeLeft);
    const fractions = clockFractions(game);
    els.clockFill.style.width = `${Math.round(fractions.round * 100)}%`;
    els.clockFill.classList.toggle('low', fractions.round < 0.2);
    els.hudHearts.textContent = '♥'.repeat(game.hearts) + '♡'.repeat(Math.max(0, 3 - game.hearts));
    els.hudWord.textContent = `${Math.min(game.wordIndex + 1, 8)} / 8`;

    const word = game.word;
    if (word !== null) {
      els.clueCategory.textContent = word.entry.c;
      els.clueText.textContent = word.entry.h;
      els.wordClock.textContent = formatClock(game.wordTimeLeft);
      els.wordClockFill.style.width = `${Math.round(fractions.word * 100)}%`;
      els.wordClockFill.classList.toggle('low', fractions.word < 0.25);
      els.keys.textContent = `KEYS ${'●'.repeat(Math.max(0, word.keys))}${'○'.repeat(Math.max(0, 3 - word.keys))}`;
      els.streak.textContent = game.streak > 1 ? `STREAK x${game.streak}` : '';
      const signature = tilesSignature(game);
      if (signature !== lastTiles) {
        drawTiles(game);
        lastTiles = signature;
      }
    }
    if (game.message !== lastMessage) {
      els.message.textContent = game.message;
      els.message.className = `message ${game.messageKind}`;
      lastMessage = game.message;
    }
  }

  return { draw, els };
}
