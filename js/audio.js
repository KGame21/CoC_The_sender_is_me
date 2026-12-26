// 音楽と効果音。すべてその場で合成する。
// 耳に刺さらないよう、ノイズ音源・高い音・歪みは使わず、音量の変化は必ずなめらかにする。
(function () {
  const SK = (globalThis.SK = globalThis.SK || {});
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const NOTE = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
  // 和音名 → [低音, 和音の構成音]。構成音は中低域（52〜64）に収める
  const chord = (n) => {
    const m = /^([A-G]b?)(m|5|sus)?$/.exec(n), r = NOTE[m[1]];
    const iv = { undefined: [0, 4, 7], m: [0, 3, 7], 5: [0, 7, 12], sus: [0, 5, 7] }[m[2]];
    return { bass: r + (r < 5 ? 36 : 24), tones: iv.map((i) => { let x = r + i + 48; while (x < 52) x += 12; while (x > 64) x -= 12; return x; }).sort((a, b) => a - b) };
  };
  // 旋律の書き方: 小節ごとに「音の高さ.拍数」。- は休み
  const T = {
    // 表紙：わらべ唄のような節が、一つだけ違う音へ落ちる
    theme: { bpm: 54, beats: 4, lead: 'box', arp: 'slow', pad: 1, a: ['Am Am Dm Am F Dm E5 Am', '64.1 65.1 64.2|60.2 59.2|62.1 65.1 64.1 62.1|60.4|57.2 60.2|62.1 60.1 59.2|59.3 58.1|57.4'], b: ['F Am Dm Eb F Dm E5 Am', '65.2 69.2|68.1 69.1 64.2|65.2 62.2|63.4|-.4|62.1 65.1 64.2|59.2 63.2|57.4'] },
    desk: { bpm: 66, beats: 3, lead: 'pluck', arp: 'waltz', pad: 0.7, a: ['Cm Ab Fm G Cm Eb Ab G', '60.2 63.1|67.3|65.2 63.1|62.3|60.1 62.1 63.1|67.2 65.1|63.3|62.3'], b: ['Fm Cm Db Cm Fm Ab G Cm', '68.2 67.1|63.3|65.2 61.1|60.3|-.3|60.1 63.1 65.1|62.2 59.1|60.3'] },
    rain: { bpm: 58, beats: 4, lead: 'low', arp: 'walk', pad: 0.8, a: ['Dm Dm Bb Bb Gm Dm Am Am', '-.4|65.2 64.2|62.4|-.4|58.2 62.2|65.3 64.1|60.4|-.4'], b: ['Gm Gm Dm Dm Eb Eb A5 Dm', '67.2 65.2|62.4|-.4|57.2 62.2|63.3 62.1|58.4|57.2 61.2|62.4'] },
    butsuma: { bpm: 46, beats: 4, lead: 'flute', arp: 'none', pad: 1.2, gong: 8, a: ['Em E5 Em F Em Am B5 Em', '64.4|-.4|67.2 65.2|64.4|-.4|60.2 64.2|59.3 60.1|59.4'], b: ['Am Em F Em Am F B5 Em', '69.3 67.1|64.4|65.2 60.2|59.4|-.4|65.3 64.1|59.2 66.2|64.4'] },
    shosai: { bpm: 62, beats: 4, lead: 'pluck', arp: 'rock', pad: 0.75, a: ['Gm Eb Cm D Gm Bb Eb D', '62.1 63.1 62.2|67.3 65.1|63.2 60.2|62.4|58.2 62.2|65.2 62.2|63.1 62.1 60.2|57.4'], b: ['Eb Bb Cm Gm Eb Cm D D', '67.2 70.2|65.4|63.1 62.1 60.2|62.4|-.4|60.1 63.1 67.2|66.2 62.2|57.4'] },
    warabe: { bpm: 72, beats: 4, lead: 'box', arp: 'slow', pad: 0.7, a: ['Dm Dm Gm Dm Bb Gm A5 Dm', '69.1 69.1 67.2|65.1 67.1 69.2|70.1 69.1 67.2|65.4|62.1 62.1 65.2|67.1 65.1 62.2|61.2 64.2|62.4'], b: ['Bb Dm Gm Eb Bb Gm A5 Dm', '70.2 69.2|65.4|67.1 67.1 65.1 62.1|63.4|-.4|62.1 65.1 67.2|64.2 61.2|62.4'] },
    // 夜：長い休みのあいだに、足音のような低い拍だけが残る
    depth: { bpm: 42, beats: 4, lead: 'low', arp: 'none', pad: 1.25, pulse: 1, a: ['Bm Bm C Bm Gm Gm C B5', '-.4|59.3 60.1|-.4|54.4|-.4|58.2 55.2|60.4|-.4'], b: ['Bm Dm C Bm Bm Gm C Bm', '-.4|62.2 60.2|59.4|-.4|54.2 55.2|-.4|60.3 58.1|59.4'] },
    grave: { bpm: 50, beats: 4, lead: 'flute', arp: 'slow', pad: 1, a: ['Fm Db Ab C Fm Bbm Db C', '60.4|-.2 61.2|63.3 60.1|64.4|-.4|65.2 61.2|60.2 56.2|55.4'], b: ['Db Ab Bbm Fm Db Bbm C Fm', '68.3 65.1|63.4|61.2 65.2|60.4|-.4|58.2 61.2|60.2 64.2|65.4'] },
    chase: { bpm: 94, beats: 4, lead: 'low', arp: 'drive', pad: 0.8, pulse: 2, a: ['Cm Cm Db Db Cm Ab G5 G5', '-.4|60.1 61.1 60.2|65.2 61.2|60.4|-.4|63.1 60.1 56.2|55.2 59.2|60.4'], b: ['Ab Ab Fm Fm Db Db G5 G5', '68.2 63.2|60.4|65.1 63.1 60.2|56.4|61.2 65.2|68.2 65.2|67.2 62.2|59.4'] },
    // 七日目の夜：表紙の節が、追いかけてくる
    climax: { bpm: 76, beats: 4, lead: 'flute', arp: 'drive', pad: 1.1, pulse: 1, gong: 8, a: ['Am Am Dm Am F Dm E5 Eb', '64.1 65.1 64.2|60.2 59.2|62.1 65.1 64.1 62.1|60.2 64.2|69.2 65.2|62.1 65.1 68.2|64.2 59.2|63.4'], b: ['F Bb Dm Am Bb Gm E5 Am', '72.2 69.2|70.3 65.1|69.2 65.2|64.4|-.2 65.2|67.2 70.2|68.2 64.2|57.4'] },
    dawn: { bpm: 60, beats: 4, lead: 'flute', arp: 'rock', pad: 1, a: ['F C Dm Am Bb F Gm C', '69.2 67.2|64.4|65.1 67.1 69.2|60.4|62.2 65.2|69.3 67.1|65.2 62.2|64.4'], b: ['Bb F Gm Dm Bb C F F', '70.2 69.2|65.4|67.2 62.2|65.4|62.1 65.1 70.2|67.2 64.2|65.4|-.4'] },
  };
  SK.TRACKS = Object.keys(T);
  SK.trackErrors = () => SK.TRACKS.flatMap((id) => ['a', 'b'].flatMap((k) => { const [c, m] = T[id][k], bars = m.split('|'); return [c.split(' ').length !== 8 && `${id}.${k} chords`, bars.length !== 8 && `${id}.${k} bars`, ...bars.map((b, i) => b.split(' ').reduce((a, x) => a + +x.split('.')[1], 0) !== T[id].beats && `${id}.${k} bar ${i + 1}`)].filter(Boolean); }));
  const ARP = { none: [], slow: [[0, 0], [1, 1], [2, 2], [3, 1]], rock: [[0, 0], [1, 1], [1.5, 2], [2, 1], [3, 2]], waltz: [[1, 1], [2, 2]], walk: [[0, 0], [1, 2], [2, 1], [3, 2], [3.5, 1]], drive: [[0, 0], [0.5, 1], [1, 2], [1.5, 1], [2, 0], [2.5, 1], [3, 2], [3.5, 1]] };

  // 一つの AudioContext に対する楽器一式。実演奏と検査用の書き出しで共用する
  const engine = (ctx, out) => {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900; lp.Q.value = 0.3;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.4;
    const wet = ctx.createGain(); wet.gain.value = 0.3;
    lp.connect(comp).connect(out);
    // 残響は、遅らせた音をやわらかく折り返すだけ（ざらつきが出ない）
    [[0.127, 0.45], [0.211, 0.42], [0.337, 0.36]].forEach(([t, fb]) => {
      const dl = ctx.createDelay(1), g = ctx.createGain(), f = ctx.createBiquadFilter();
      dl.delayTime.value = t; g.gain.value = fb; f.type = 'lowpass'; f.frequency.value = 900;
      wet.connect(dl).connect(f).connect(g).connect(dl); f.connect(lp);
    });
    const env = (t, a, peak, len, rel) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, len)); g.gain.linearRampToValueAtTime(0, t + Math.max(a, len) + rel); return g; };
    const decay = (t, a, peak, len) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, len / 4); g.gain.linearRampToValueAtTime(0, t + len * 1.5); return g; };
    const osc = (type, f, t, end, g) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(g); o.start(t); o.stop(end); return o; };
    const send = (g, dest, w = 1) => { g.connect(dest); if (w) { const s = ctx.createGain(); s.gain.value = w; g.connect(s).connect(dest.wet || wet); } };
    const I = {
      pad(m, t, len, v, dest) { const g = env(t, Math.min(1.4, len * 0.4), v * 0.05, len - 0.3, 1.6); osc('triangle', hz(m), t, t + len + 1.8, g); osc('sine', hz(m) * 1.002, t, t + len + 1.8, g); send(g, dest, 0.5); },
      pluck(m, t, len, v, dest) { const L = Math.max(1.6, len * 0.9), g = decay(t, 0.008, v * 0.15, L); osc('triangle', hz(m), t, t + L * 1.6, g); const g2 = decay(t, 0.006, v * 0.035, L * 0.35); osc('sine', hz(m) * 2, t, t + L, g2); send(g, dest, 0.8); send(g2, dest, 0); },
      box(m, t, len, v, dest) { const L = 1.9, g = decay(t, 0.012, v * 0.13, L); osc('sine', hz(m), t, t + L * 1.6, g); const g2 = decay(t, 0.008, v * 0.02, 0.6); osc('sine', hz(m) * 3, t, t + 1, g2); send(g, dest, 1); send(g2, dest, 0); },
      flute(m, t, len, v, dest) {
        const g = env(t, 0.16, v * 0.11, len * 0.86, 0.45), end = t + len + 0.6, o = osc('sine', hz(m), t, end, g), g2 = env(t, 0.2, v * 0.022, len * 0.8, 0.4); osc('sine', hz(m) * 2, t, end, g2);
        const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 4.3; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(hz(m) * 0.005, t + 0.9); l.connect(lg).connect(o.frequency); l.start(t); l.stop(end); send(g, dest, 0.9); send(g2, dest, 0);
      },
      low(m, t, len, v, dest) { const g = env(t, 0.35, v * 0.12, len * 0.8, 0.9); osc('triangle', hz(m - 12), t, t + len + 1.1, g); send(g, dest, 0.8); },
      bass(m, t, len, v, dest) { const g = decay(t, 0.04, v * 0.17, len * 1.1); osc('sine', hz(m), t, t + len * 1.7, g); osc('triangle', hz(m) * 2, t, t + len * 1.7, (() => { const x = decay(t, 0.03, v * 0.03, len); x.connect(dest); return x; })()); send(g, dest, 0); },
      drum(t, v, dest) { const g = decay(t, 0.012, v * 0.32, 0.36), o = osc('sine', 88, t, t + 0.6, g); o.frequency.setTargetAtTime(46, t, 0.05); send(g, dest, 0.25); },
      gong(t, v, dest) { [[62, 6, 0.17], [124, 5, 0.12], [149, 4, 0.06], [187, 3.4, 0.045], [249, 2.4, 0.03]].forEach(([f, l, a]) => { const g = decay(t, 0.03, v * a, l); osc('sine', f, t, t + l * 1.55, g); send(g, dest, 0.5); }); },
    };
    const parse = (sec) => { const c = sec[0].split(' ').map(chord), m = sec[1].split('|').map((b) => b.split(' ').map((x) => { const [n, l] = x.split('.'); return [n === '-' ? null : +n, +l]; })); return { c, m }; };
    const cache = {};
    const song = (id) => cache[id] || (cache[id] = { ...T[id], A: parse(T[id].a), B: parse(T[id].b) });
    // 何番目の小節かで構成が決まる。旋律を休む節・一オクターブ下げる節をはさみ、単調にしない
    const FORM = ['Ai', 'A', 'B', 'Ai2', 'Al', 'B', 'Bi', 'A'];
    const bar = (id, n, t, dest) => {
      const s = song(id), beat = 60 / s.bpm, len = beat * s.beats, form = FORM[Math.floor(n / 8) % FORM.length], sec = s[form[0]], i = n % 8, c = sec.c[i];
      const hush = form.includes('i') && !(form === 'Ai2' && i >= 4), r = () => 0.86 + Math.random() * 0.28;
      if (s.pad) c.tones.forEach((x) => I.pad(x, t, len, s.pad * (hush ? 1.1 : 0.9), dest));
      if (s.arp !== 'drive' || i % 2 === 0) I.bass(c.bass, t, len, 0.9, dest);
      const pat = ARP[s.arp], soft = s.arp === 'drive' ? 0.42 : 0.5;
      pat.forEach(([b, k], j) => { if (b >= s.beats || (j && Math.random() < 0.12)) return; I.pluck(c.tones[k] + (hush && k === 2 && Math.random() < 0.4 ? 12 : 0), t + b * beat + Math.random() * 0.012, beat, soft * r(), dest); });
      if (!hush) { let b = 0; for (const [m, l] of sec.m[i]) { if (m != null) I[s.lead](m - (form.includes('l') ? 12 : 0) + (form.includes('l') && s.lead === 'low' ? 12 : 0), t + b * beat, l * beat, r(), dest); b += l; } }
      if (s.pulse) for (let b = 0; b < s.beats; b += s.pulse === 2 ? 1 : 4) { I.drum(t + b * beat, s.pulse === 2 && b % 2 ? 0.45 : 0.8, dest); if (s.pulse === 1) I.drum(t + (b + 0.42) * beat, 0.45, dest); }
      if (s.gong && n % s.gong === 0) I.gong(t, 0.6, dest);
      return len;
    };
    return { bar, I, input: lp, wet, song };
  };

  let ctx, E, mus, musWet, sfx, cur = null, want = 'theme', timer = null, duck = 1;
  const vol = { bgm: 0.5, se: 0.6 };
  const glide = (p, v, t = 0.25) => p.setTargetAtTime(v, ctx.currentTime, t);
  const bgm = () => [mus, musWet].forEach((x) => glide(x.gain, vol.bgm * 1.1 * duck, 0.35));
  const tick = () => {
    if (!cur || ctx.state !== 'running') return;
    if (cur.next < ctx.currentTime) cur.next = ctx.currentTime + 0.1; // 裏に回って遅れたぶんは飛ばす
    while (cur.next < ctx.currentTime + 1.6) cur.next += E.bar(cur.id, cur.n++, cur.next, cur.g);
  };
  const swap = () => {
    if (!ctx || (cur && cur.id === want)) return;
    if (cur) { const old = cur.g; [old.gain, old.wet.gain].forEach((p) => { const v = p.value; p.cancelScheduledValues(ctx.currentTime); p.setValueAtTime(v, ctx.currentTime); glide(p, 0, 0.7); }); setTimeout(() => { old.disconnect(); old.wet.disconnect(); }, 6000); }
    const g = ctx.createGain(); g.gain.value = 0; g.connect(mus);
    g.wet = ctx.createGain(); g.wet.gain.value = 0; g.wet.connect(musWet);
    g.wet.gain.setTargetAtTime(1, ctx.currentTime + 0.3, 0.9);
    cur = { id: want, g, n: 0, next: ctx.currentTime + 0.5 }; g.gain.setTargetAtTime(1, ctx.currentTime + 0.3, 0.9); tick();
  };
  const start = () => {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC(); const master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    E = engine(ctx, master);
    mus = ctx.createGain(); mus.gain.value = vol.bgm * 1.1; mus.connect(E.input);
    musWet = ctx.createGain(); musWet.gain.value = vol.bgm * 1.1; musWet.connect(E.wet);
    sfx = ctx.createGain(); sfx.gain.value = vol.se; sfx.connect(E.input); sfx.wet = ctx.createGain(); sfx.wet.gain.value = vol.se; sfx.wet.connect(E.wet);
    swap(); timer = setInterval(tick, 300);
    document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
    return true;
  };
  const se = (fn) => (...a) => { if (vol.se && start()) fn(ctx.currentTime + 0.02, ...a); };
  const wood = (t, f, v) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, 0.028); g.connect(sfx); const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.setTargetAtTime(f * 0.7, t, 0.03); o.connect(g); o.start(t); o.stop(t + 0.25); };
  SK.audio = {
    start,
    volume(b, s) { vol.bgm = b; vol.se = s; if (ctx) { bgm(); glide(sfx.gain, s); glide(sfx.wet.gain, s); } },
    music(id) { if (id && T[id]) { want = id; swap(); } },
    now: () => cur && cur.id,
    duck(on) { duck = on ? 0.45 : 1; if (ctx) bgm(); },
    bell: se((t) => E.I.gong(t, 1.5, sfx)),
    knock: se((t, v = 1) => { wood(t, 230 + Math.random() * 90, 0.4 * v); wood(t + 0.018, 330 + Math.random() * 90, 0.16 * v); }),
    far: se((t) => { for (let i = 0; i < 4; i++) wood(t + i * 0.13 + Math.random() * 0.04, 200 + Math.random() * 60, 0.13 / (1 + i * 0.4)); }),
    item: se((t) => [62, 69].forEach((m, i) => E.I.pluck(m, t + i * 0.14, 1, 1.1, sfx))),
    paper: se((t) => [57, 60, 64].forEach((m, i) => E.I.pluck(m, t + i * 0.09, 0.8, 0.6, sfx))),
    crit: se((t) => [50, 57, 62, 66, 69, 74].forEach((m, i) => E.I.pluck(m, t + i * 0.11, 2.4, 1.25, sfx))),
    ok: se((t) => [57, 62, 66].forEach((m, i) => E.I.pluck(m, t + i * 0.1, 1.4, 1.1, sfx))),
    ng: se((t) => [57, 53].forEach((m, i) => E.I.low(m + 12, t + i * 0.32, 0.5, 1, sfx))),
    fumble: se((t) => { E.I.gong(t, 1.3, sfx); E.I.drum(t, 1.1, sfx); [50, 51, 44].forEach((m) => E.I.low(m + 12, t + 0.1, 1.8, 0.8, sfx)); }),
    // 検査用: 曲を書き出して波形を返す
    async render(id, sec = 60) { const o = new OfflineAudioContext(1, sec * 24000, 24000), m = o.createGain(); m.gain.value = 0.9; m.connect(o.destination); const e = engine(o, m), g = o.createGain(); g.gain.value = 0.55; g.connect(e.input); g.wet = o.createGain(); g.wet.gain.value = 0.55; g.wet.connect(e.wet); let t = 0.2, n = 8; while (t < sec) t += e.bar(id, n++, t, g); return (await o.startRendering()).getChannelData(0); },
  };
})();
