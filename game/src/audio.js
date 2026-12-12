// Tiny WebAudio sound effects: steps, pickups, spikes, wall break, exit fanfare and darkness.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) { try { ctx = new AudioContext(); } catch { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gainValue, slideTo) {
    const ac = ensure(); if (!ac) return;
    const osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = type || 'sine'; osc.frequency.value = freq;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(gainValue || 0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain); gain.connect(ac.destination);
    osc.start(); osc.stop(ac.currentTime + dur);
  }
  return {
    unlock() { ensure(); },
    step() { tone(180, 0.05, 'triangle', 0.02); },
    gem() { tone(880, 0.12, 'sine', 0.07, 1320); },
    key() { tone(660, 0.1, 'square', 0.05); setTimeout(() => tone(990, 0.16, 'square', 0.05), 90); },
    oil() { tone(440, 0.14, 'sine', 0.06, 660); },
    spike() { tone(160, 0.2, 'sawtooth', 0.09, 70); },
    bump() { tone(120, 0.07, 'triangle', 0.05); },
    breakWall() { tone(90, 0.25, 'sawtooth', 0.1, 50); },
    compass() { tone(523, 0.1, 'sine', 0.06); setTimeout(() => tone(784, 0.14, 'sine', 0.06), 80); },
    exit() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.08), i * 110)); },
    dark() { tone(300, 0.6, 'sine', 0.08, 60); },
  };
}
