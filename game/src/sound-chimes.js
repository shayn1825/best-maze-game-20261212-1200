// Tiny WebAudio chimes: step, sunseed sparkle, bramble sting, exit fanfare.
let audioCtx = null;

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const amp = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, audioCtx.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + start + dur);
  osc.connect(amp).connect(audioCtx.destination);
  osc.start(audioCtx.currentTime + start);
  osc.stop(audioCtx.currentTime + start + dur);
}

export function unlockSound() {
  if (!audioCtx) {
    try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
}

export const chimeStep = () => tone(520, 0, 0.07, 'triangle', 0.04);
export const chimeSeed = () => { tone(880, 0, 0.16); tone(1174, 0.09, 0.2); tone(1568, 0.18, 0.28); };
export const chimeBramble = () => tone(160, 0, 0.22, 'sawtooth', 0.07);
export const chimeHint = () => { tone(1046, 0, 0.14); tone(1318, 0.1, 0.2); };
export const chimeWin = () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, 0.34, 'triangle', 0.14));
