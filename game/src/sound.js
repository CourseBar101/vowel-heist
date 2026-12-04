// Sound: tiny synthesized blips from the Web Audio API — no audio files, no
// network. The context is created on the first user gesture, so it never
// complains about autoplay.
export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = AudioContext === undefined ? null : new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(frequency, seconds, delay, type, volume) {
    const audio = ensure();
    if (audio === null || muted) return;
    try {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0, audio.currentTime + delay);
      gain.gain.linearRampToValueAtTime(volume, audio.currentTime + delay + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + delay + seconds);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(audio.currentTime + delay);
      oscillator.stop(audio.currentTime + delay + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here never breaks the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    type() {
      tone(660, 0.06, 0, 'sine', 0.08);
    },
    good() {
      tone(880, 0.09, 0, 'sine', 0.1);
      tone(1174, 0.12, 0.07, 'sine', 0.1);
    },
    bad() {
      tone(160, 0.18, 0, 'sawtooth', 0.07);
    },
    solve() {
      [523, 659, 784, 1046].forEach((frequency, index) => tone(frequency, 0.14, index * 0.07, 'triangle', 0.1));
    },
    sneaky() {
      [784, 988, 1174, 1568].forEach((frequency, index) => tone(frequency, 0.12, index * 0.06, 'triangle', 0.1));
    },
    win() {
      [523, 659, 784, 1046, 1318].forEach((frequency, index) => tone(frequency, 0.2, index * 0.1, 'triangle', 0.11));
    },
    lose() {
      [392, 330, 262, 196].forEach((frequency, index) => tone(frequency, 0.22, index * 0.11, 'sine', 0.09));
    },
  };
}
