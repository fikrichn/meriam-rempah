// Meriam & Rempah — procedural sound.
// One file, one job: every boom, splash and coin is synthesized in the
// browser with Web Audio. No audio files, no network.

export function makeSoundBank() {
  let ctx = null;
  let master = null;
  let windSrc = null;
  let enabled = true;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return ctx;
  }

  function noiseBuffer(seconds) {
    const c = ensure();
    if (!c) return null;
    const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function burst(dur, filterFreq, gain, type = 'lowpass') {
    const c = ensure();
    if (!c || !enabled) return;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer(dur);
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.value = filterFreq;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    src.connect(f).connect(g).connect(master);
    src.start();
    src.stop(c.currentTime + dur);
  }

  function tone(freq, dur, gain, slideTo) {
    const c = ensure();
    if (!c || !enabled) return;
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(master);
    o.start();
    o.stop(c.currentTime + dur);
  }

  return {
    unlock() { ensure(); },
    toggle() { enabled = !enabled; return enabled; },
    cannon() { burst(0.5, 320, 0.9); tone(70, 0.4, 0.7, 38); },
    splash() { burst(0.35, 900, 0.35, 'bandpass'); },
    hit() { burst(0.25, 500, 0.6); tone(180, 0.2, 0.4, 90); },
    coin() { tone(1320, 0.12, 0.25); setTimeout(() => tone(1760, 0.18, 0.22), 70); },
    creak() { tone(90, 0.5, 0.08, 60); },
    victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 0.3), i * 140)); },
    defeat() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.45, 0.28), i * 170)); },
    startWind() {
      const c = ensure();
      if (!c || windSrc) return;
      windSrc = c.createBufferSource();
      windSrc.buffer = noiseBuffer(2);
      windSrc.loop = true;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 420;
      const g = c.createGain();
      g.gain.value = 0.05;
      windSrc.connect(f).connect(g).connect(master);
      windSrc.start();
    },
  };
}
