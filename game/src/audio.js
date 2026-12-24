// DAWNHAUL — procedural audio: cart bell, town bells, thaw chimes, wolf
// growls and a soft wind bed. No files, no network; starts on first input.

let ac = null, master = null, windGain = null;

export function initAudio() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 0.5; master.connect(ac.destination);
    // wind: filtered noise, gain follows sun heat (calm in spring, howling in frost)
    const len = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; d[i] = last * 3; }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ac.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    windGain = ac.createGain(); windGain.gain.value = 0.05;
    src.connect(filt).connect(windGain).connect(master); src.start();
  } catch { ac = null; }
}

export function setWind(heat) {
  if (windGain) windGain.gain.setTargetAtTime(0.015 + (1 - heat) * 0.07, ac.currentTime, 0.4);
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}

export const sfx = {
  bell() { tone(1244, 1.4, 'sine', 0.22); tone(1868, 0.9, 'sine', 0.1); tone(622, 1.8, 'sine', 0.12); },
  townBell() {
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 1.6, 'sine', 0.18, null, i * 0.16));
    tone(262, 2.6, 'sine', 0.14, null, 0.1);
  },
  shrine() { tone(880, 0.5, 'triangle', 0.14, 1320); },
  landmark() { tone(659, 0.7, 'triangle', 0.14); tone(988, 0.9, 'triangle', 0.12, null, 0.12); },
  coal() { tone(196, 0.18, 'square', 0.06, 147); tone(392, 0.25, 'triangle', 0.1, null, 0.05); },
  stoke() { tone(98, 0.7, 'sawtooth', 0.07, 196); tone(587, 0.5, 'triangle', 0.1, 880, 0.08); },
  bank() { tone(392, 0.6, 'triangle', 0.1, 262); },
  bite() { tone(160, 0.3, 'sawtooth', 0.16, 70); },
  growl() { tone(82, 0.8, 'sawtooth', 0.08, 65); },
  win() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 2.2, 'sine', 0.16, null, i * 0.22)); },
};
