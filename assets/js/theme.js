(() => {
  const btn = document.querySelector('[data-theme-btn]');
  const hint = document.querySelector('[data-theme-hint]');
  const label = document.querySelector('[data-theme-label]');
  const portrait = document.querySelector('.portrait');
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!btn || !AC) { if (btn) btn.hidden = true; return; }

  const BPM = 112;
  const STEP = 60 / BPM / 4;
  const hz = n => 440 * 2 ** ((n - 69) / 12);
  const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const roots = [33, 29, 36, 31];
  const lead = [
    [76, 0, 0, 0, 81, 0, 0, 0, 84, 0, 83, 0, 81, 0, 0, 0],
    [77, 0, 0, 0, 81, 0, 0, 0, 84, 0, 0, 0, 86, 0, 84, 0],
    [79, 0, 0, 0, 76, 0, 79, 0, 84, 0, 0, 0, 83, 0, 79, 0],
    [74, 0, 76, 0, 79, 0, 0, 0, 83, 0, 86, 0, 0, 0, 0, 0],
  ];

  let ctx, master, bus, noiseBuf, timer, nextT, step, on = false;

  function build() {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    bus = ctx.createGain();
    bus.connect(master);

    const delay = ctx.createDelay(1);
    delay.delayTime.value = STEP * 3;
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    const wet = ctx.createGain();
    wet.gain.value = 0.28;
    delay.connect(fb).connect(delay);
    delay.connect(wet).connect(master);
    bus.send = delay;

    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  function tone(type, freq, t, dur, vol, cutoff, { attack = 0.005, send = 0, detune = 0 } = {}) {
    const o = ctx.createOscillator();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(f).connect(g).connect(bus);
    if (send) {
      const s = ctx.createGain();
      s.gain.value = send;
      g.connect(s).connect(bus.send);
    }
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function kick(t) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(160, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(0.9, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + 0.3);
  }

  function noise(t, dur, vol, hp, bp) {
    const s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = bp ? 'bandpass' : 'highpass';
    f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus);
    s.start(t);
    s.stop(t + dur + 0.02);
  }

  function pulse(t) {
    if (!portrait) return;
    setTimeout(() => {
      if (!on) return;
      portrait.classList.remove('is-beat');
      void portrait.offsetWidth;
      portrait.classList.add('is-beat');
    }, Math.max(0, (t - ctx.currentTime) * 1000));
  }

  function play(s, t) {
    const bar = (s >> 4) & 3;
    const i = s & 15;
    const chord = chords[bar];

    if (i % 4 === 0) { kick(t); pulse(t); }
    if (i === 4 || i === 12) { noise(t, 0.17, 0.32, 1800); tone('triangle', 190, t, 0.1, 0.25, 1200); }
    if (i % 4 === 2) noise(t, 0.05, 0.14, 7000);
    else if (i % 2 === 0) noise(t, 0.03, 0.05, 8000);

    if (i % 2 === 0) {
      const n = roots[bar] + (i % 8 === 6 ? 12 : 0);
      tone('sawtooth', hz(n), t, STEP * 1.9, 0.2, 420);
    }

    tone('square', hz(chord[[0, 1, 2, 1][i % 4]] + 12), t, STEP * 0.85, 0.035, 2400, { send: 0.5 });

    if (i === 0) {
      chord.forEach((n, k) => {
        tone('sawtooth', hz(n), t, STEP * 16, 0.028, 1100, { attack: 0.35, detune: -9 + k * 9 });
        tone('sawtooth', hz(n), t, STEP * 16, 0.028, 1100, { attack: 0.35, detune: 9 - k * 9 });
      });
    }

    const l = lead[bar][i];
    if (l) {
      tone('sawtooth', hz(l), t, STEP * 2.6, 0.075, 4200, { attack: 0.01, send: 0.7 });
      tone('square', hz(l), t, STEP * 2.6, 0.03, 3000, { attack: 0.01, detune: 7 });
    }
  }

  function tick() {
    while (nextT < ctx.currentTime + 0.14) {
      play(step & 63, nextT);
      nextT += STEP;
      step++;
    }
  }

  function intro(t) {
    const s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = noiseBuf;
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(300, t);
    f.frequency.exponentialRampToValueAtTime(7000, t + 1.1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.4, t + 1.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    s.connect(f).connect(g).connect(bus);
    s.start(t);
    s.stop(t + 1.3);
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(110, t);
    o.frequency.exponentialRampToValueAtTime(880, t + 1.1);
    og.gain.setValueAtTime(0.0001, t);
    og.gain.exponentialRampToValueAtTime(0.06, t + 1.1);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(og).connect(bus);
    o.start(t);
    o.stop(t + 1.3);
  }

  async function start() {
    if (!ctx) build();
    await ctx.resume();
    on = true;
    const t = ctx.currentTime + 0.05;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(0.0001, t);
    master.gain.exponentialRampToValueAtTime(0.38, t + 0.2);
    intro(t);
    step = 0;
    nextT = t + 1.2;
    timer = setInterval(tick, 25);
    document.body.classList.add('is-theme');
    ui();
  }

  function stop() {
    on = false;
    clearInterval(timer);
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), t);
    master.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    setTimeout(() => { if (!on) ctx.suspend(); }, 400);
    document.body.classList.remove('is-theme');
    ui();
  }

  function ui() {
    btn.setAttribute('aria-pressed', String(on));
    label.textContent = on ? 'playing' : 'theme';
    hideHint();
  }

  function hideHint() {
    if (!hint) return;
    hint.classList.remove('is-on');
    try { localStorage.setItem('sd-theme-hint', '1'); } catch (e) { /* storage unavailable */ }
  }

  btn.addEventListener('click', () => { if (on) stop(); else start(); });

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  let seen = false;
  try { seen = localStorage.getItem('sd-theme-hint') === '1'; } catch (e) { /* storage unavailable */ }
  if (hint && !seen) {
    setTimeout(() => hint.classList.add('is-on'), 3500);
    setTimeout(hideHint, 11000);
  }
})();
