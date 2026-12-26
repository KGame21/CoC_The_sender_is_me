// ダイスのカットイン。多面体を実際に転がし、出目・目標・成否を大きく見せる。
// 出目は core.js が先に決めており、ここでは「その目で止まる」ように転がすだけ。
(function () {
  const SK = (globalThis.SK = globalThis.SK || {});
  const R = (t) => SK.ruby(t);

  // ---- 立体 ----
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a, b) => a.map((x, i) => x - b[i]);
  const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
  const mean = (vs) => vs.reduce((a, v) => a.map((x, i) => x + v[i] / vs.length), [0, 0, 0]);
  const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
  const app = (M, v) => M.map((r) => dot(r, v));
  const rot = (ax, t) => { const [x, y, z] = unit(ax), c = Math.cos(t), s = Math.sin(t), k = 1 - c; return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; };
  const pm = [1, -1], PHI = (1 + Math.sqrt(5)) / 2;
  // 法線の向きにいちばん遠い頂点を集めて面にする
  const solid = (V, normals) => {
    V = V.map((v) => v.map((x) => x / Math.max(...V.map((w) => Math.hypot(...w)))));
    return { V, F: normals.map((n0) => {
      const n = unit(n0), m = Math.max(...V.map((v) => dot(v, n))), f = V.filter((v) => dot(v, n) > m - 1e-3), c = mean(f), u = unit(sub(f[0], c)), r = cross(u, n);
      f.sort((a, b) => Math.atan2(dot(sub(a, c), r), dot(sub(a, c), u)) - Math.atan2(dot(sub(b, c), r), dot(sub(b, c), u)));
      return { f, c, n, u, size: Math.min(...f.map((v, i) => { const w = f[(i + 1) % f.length], e = unit(sub(w, v)), d = sub(c, v), p = dot(d, e); return Math.hypot(...sub(d, e.map((x) => x * p))); })) };
    }) };
  };
  const cube = pm.flatMap((x) => pm.flatMap((y) => pm.map((z) => [x, y, z])));
  const axes = [[0, 0, 1], [1, 0, 0], [0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, -1]];
  const tet = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
  const ico = pm.flatMap((a) => pm.flatMap((b) => [[0, b * PHI, a], [b * PHI, a, 0], [a, 0, b * PHI]]));
  const dod = cube.concat(pm.flatMap((a) => pm.flatMap((b) => [[0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [b * PHI, 0, a / PHI]])));
  const kite = () => {
    const h = (1 - Math.cos(Math.PI / 5)) / (1 + Math.cos(Math.PI / 5)), H = 1.08;
    const e = [...Array(10)].map((_, i) => [Math.cos((i * Math.PI) / 5), Math.sin((i * Math.PI) / 5), (i % 2 ? -1 : 1) * h * H]);
    const V = [...e, [0, 0, H], [0, 0, -H]], N = [];
    for (let i = 0; i < 10; i++) { const top = V[i % 2 ? 11 : 10], n = cross(sub(e[i], top), sub(e[(i + 1) % 10], top)); N.push(dot(n, e[(i + 1) % 10]) > 0 ? n : n.map((x) => -x)); }
    const s = solid(V, N);
    // 数字は、とがった頂点を上にして書く
    s.F.forEach((f) => { const tip = f.f.find((v) => Math.abs(v[0]) + Math.abs(v[1]) < 1e-6); f.u = unit(sub(tip, f.c)); f.c = f.c.map((x, i) => x + (f.c[i] - tip[i]) * 0.02); });
    return s;
  };
  const SHAPE = { 4: solid(tet, tet.map((v) => v.map((x) => -x))), 6: solid(cube, axes), 8: solid(axes, cube), 10: kite(), 12: solid(dod, ico) };
  // 立方体の目は、角ではなく辺をまっすぐ上に向ける
  SHAPE[6].F.forEach((f) => { f.u = unit(sub(mean([f.f[0], f.f[1]]), f.c)); });
  const shapeOf = (n) => (n <= 3 ? 6 : SHAPE[n] ? n : 10);
  SK.diceShapes = SHAPE;

  const TONE = { jade: [[121, 184, 164], '#07120f'], bone: [[222, 217, 196], '#241a12'], amber: [[214, 160, 82], '#1b1006'] };
  const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  // die: {sides, faces:[各面の文字], hit:止める面, tone, dim}
  const paint = (g, die, M, x, y, s, dpr) => {
    const [rgb, ink] = TONE[die.tone], light = unit([-0.45, 0.75, 0.9]);
    die.shape.F.map((f, i) => ({ f, i, n: app(M, f.n) })).filter((o) => o.n[2] > 0.01).sort((a, b) => a.n[2] - b.n[2]).forEach(({ f, i, n }) => {
      const k = 0.36 + 0.68 * Math.max(0, dot(n, light));
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.beginPath();
      f.f.forEach((v, j) => { const p = app(M, v); g[j ? 'lineTo' : 'moveTo'](x + p[0] * s, y - p[1] * s); });
      g.closePath(); g.fillStyle = `rgb(${rgb.map((c) => Math.min(255, Math.round(c * k))).join(',')})`; g.fill();
      g.strokeStyle = `rgba(${rgb.map((c) => Math.min(255, c + 34)).join(',')},.75)`; g.lineWidth = 1.4; g.lineJoin = 'round'; g.stroke();
      const c = app(M, f.c), u = app(M, f.u), r = app(M, cross(f.u, f.n)), z = s * f.size;
      g.setTransform(dpr * r[0] * z, -dpr * r[1] * z, -dpr * u[0] * z, dpr * u[1] * z, dpr * (x + c[0] * s), dpr * (y - c[1] * s));
      const t = die.faces[i]; g.fillStyle = ink;
      if (die.sides === 6) PIPS[t].forEach(([a, b]) => { g.beginPath(); g.arc(a * 0.48, b * 0.48, t === 1 ? 0.26 : 0.17, 0, 7); g.fillStyle = t === 1 ? '#a5301c' : ink; g.fill(); });
      else {
        g.font = `700 ${String(t).length > 1 ? 1.02 : 1.3}px Cambria,"Times New Roman",serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(t, 0, 0.06); if (t === 6 || t === 9 || t === '60' || t === '90') g.fillRect(-0.34, 0.6, 0.68, 0.09);
      }
    });
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const TILT = mul(rot([1, 0, 0], 0.3), rot([0, 1, 0], -0.26));
  const rest = (die) => { const f = die.shape.F[die.hit]; return mul(die.sides === 10 || die.sides === 4 ? rot([1, 0, 0], 0.16) : TILT, [cross(f.u, f.n), f.u, f.n]); };
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const quiet = () => !SK.opt.motion && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const makeDie = (sides, value, tone, tens) => {
    const kind = shapeOf(sides), shape = SHAPE[kind], n = shape.F.length;
    const faces = kind === 6 && sides < 6 ? [...Array(6)].map((_, i) => (i % sides) + 1) : tens ? [...Array(10)].map((_, i) => String(i * 10).padStart(2, '0')) : sides === 10 && value === 'ones' ? [] : [...Array(n)].map((_, i) => i + 1);
    return { sides: sides < 4 ? sides : kind, shape, faces, tone, hit: 0, value };
  };
  const setup = (r) => {
    if (r.kind !== 'd100') return r.dice.map((v, i) => { const d = makeDie(r.sides, v, i % 2 ? 'amber' : 'bone'); d.hit = d.faces.indexOf(v); return d; });
    const used = r.tens.findIndex((t) => (t * 10 + r.ones || 100) === r.v);
    const list = r.tens.map((t, i) => { const d = makeDie(10, t, 'jade', true); d.hit = t; d.dim = i !== used; return d; });
    const one = makeDie(10, r.ones, 'bone'); one.faces = [...Array(10)].map((_, i) => i); one.hit = r.ones;
    return [...list, one];
  };

  // 転がす。止まったら resolve。skip() で最後の姿まで飛ばす
  const tumble = (cv, dice, ms) => {
    const g = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    const gap = Math.min(172, (W - 12) / dice.length), s = Math.min(78, gap * 0.46, H * 0.33), ground = H * 0.62;
    const runs = dice.map((d, i) => ({ d, x1: W / 2 + (i - (dice.length - 1) / 2) * gap, x0: -s * 2 - i * 40, end: rest(d), ax: unit([Math.random() - 0.3, 1, Math.random() - 0.5]), turn: (11 + Math.random() * 5) * (Math.random() < 0.5 ? -1 : 1), delay: i * 0.07, hit: 0 }));
    let stop = null, now = 0;
    const draw = (time, settled) => {
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
      for (const o of runs) {
        const t = Math.max(0, Math.min(1, (time - o.delay) / (1 - 0.07 * (runs.length - 1)))), e = ease(t);
        const hop = Math.abs(Math.cos(3.5 * Math.PI * e)) * Math.pow(1 - t, 1.3) * H * 0.42, x = o.x0 + (o.x1 - o.x0) * e, y = ground - hop;
        const k = Math.floor(3.5 * e + 0.5); if (k > o.hit && t < 1) { o.hit = k; SK.audio.knock(1.1 - k * 0.22); }
        g.globalAlpha = settled && o.d.dim ? 0.28 : 1;
        g.fillStyle = `rgba(0,0,0,${0.42 - (hop / H) * 0.5})`; g.beginPath(); g.ellipse(x, ground + s * 0.96, s * (0.86 + (hop / H) * 0.5), s * 0.17, 0, 0, 7); g.fill();
        paint(g, o.d, mul(rot(o.ax, o.turn * (1 - e)), o.end), x, y, s, dpr);
      }
      g.globalAlpha = 1;
    };
    const p = new Promise((done) => {
      if (quiet() || !ms) { draw(1, true); return done(); }
      const t0 = performance.now(); let over = false;
      const fin = () => { if (over) return; over = true; clearTimeout(guard); draw(1, true); done(); };
      const guard = setTimeout(fin, ms + 700); stop = fin; // 画面が裏にあって描画が止まっても進む
      const step = (t) => { if (over) return; now = (t - t0) / ms; if (now >= 1) return fin(); draw(Math.max(0, now)); requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    return { p, skip: () => stop && stop() };
  };
  const still = (cv, dice) => { dice.forEach((d) => { d.keep = d.hit; d.dimKeep = d.dim; d.hit = (Math.random() * d.faces.length) | 0; d.dim = false; }); tumble(cv, dice, 0); dice.forEach((d) => { d.hit = d.keep; d.dim = d.dimKeep; }); };

  // ---- 成否の演出（点滅や画面の揺れは使わない） ----
  const effect = (cv, kind) => {
    const g = cv.getContext('2d'), W = (cv.width = cv.clientWidth), H = (cv.height = cv.clientHeight), cx = W / 2, cy = H * 0.46, rnd = Math.random, t0 = performance.now();
    const N = quiet() ? 0 : { crit: 70, ok: 26, ng: 46, fumble: 0 }[kind];
    const P = [...Array(N)].map(() => ({ x: rnd() * W, y: rnd() * H, v: 0.4 + rnd() * 0.8, s: 1.5 + rnd() * 3.5, a: rnd() * 6.28 }));
    const cracks = kind === 'fumble' ? [...Array(11)].map((_, i) => { let a = (i / 11) * 6.28 + rnd() * 0.4, x = cx, y = cy; const pts = [[x, y]]; for (let j = 0; j < 9; j++) { a += (rnd() - 0.5) * 0.9; const l = (0.05 + rnd() * 0.07) * Math.max(W, H); x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); } return pts; }) : [];
    let live = true;
    const step = () => {
      if (!live) return;
      const t = quiet() ? 3 : (performance.now() - t0) / 1000, k = Math.min(1, t / 0.9); g.clearRect(0, 0, W, H);
      if (kind === 'crit') {
        g.save(); g.translate(cx, cy); g.rotate(t * 0.05);
        for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); const L = Math.max(W, H) * 0.75 * ease(k), gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, `rgba(240,200,120,${0.24 * k})`); gr.addColorStop(1, 'rgba(240,200,120,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(L, -L * 0.075); g.lineTo(L, L * 0.075); g.fill(); }
        g.restore();
        for (const p of P) { const y = (p.y - t * 46 * p.v + H * 9) % H; g.fillStyle = `rgba(247,214,140,${0.75 * k})`; g.beginPath(); g.ellipse(p.x + Math.sin(t + p.a) * 12, y, p.s, p.s * 0.55, p.a + t * 0.6, 0, 7); g.fill(); }
      } else if (kind === 'ok') {
        for (let i = 0; i < 3; i++) { const q = Math.max(0, Math.min(1, (t - i * 0.28) / 1.7)); if (!q || q >= 1) continue; g.strokeStyle = `rgba(121,200,172,${0.5 * (1 - q)})`; g.lineWidth = 7 * (1 - q) + 1; g.beginPath(); g.ellipse(cx, cy, W * 0.52 * ease(q), W * 0.2 * ease(q), 0, 0, 7); g.stroke(); }
        for (const p of P) { g.fillStyle = `rgba(150,214,190,${0.42 * k})`; g.beginPath(); g.arc(p.x, (p.y - t * 22 * p.v + H * 9) % H, p.s * 0.6, 0, 7); g.fill(); }
      } else if (kind === 'ng') {
        g.fillStyle = `rgba(20,28,36,${0.4 * k})`; g.fillRect(0, 0, W, H);
        for (const p of P) { g.fillStyle = `rgba(150,160,168,${0.36 * k})`; g.fillRect(p.x + Math.sin(t * 0.7 + p.a) * 16, (p.y + t * 30 * p.v) % H, p.s, p.s * 0.7); }
      } else {
        const q = ease(Math.min(1, t / 1.6)), gr = g.createRadialGradient(cx, cy, Math.max(W, H) * (0.75 - 0.5 * q), cx, cy, Math.max(W, H) * 0.72);
        gr.addColorStop(0, 'rgba(70,8,6,0)'); gr.addColorStop(1, `rgba(84,10,8,${0.9 * q})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
        g.strokeStyle = 'rgba(226,116,94,.6)'; g.lineWidth = 1.6;
        for (const pts of cracks) { const n = q * (pts.length - 1); g.beginPath(); g.moveTo(...pts[0]); for (let j = 1; j <= n; j++) g.lineTo(...pts[j]); g.stroke(); }
      }
      if (!quiet()) requestAnimationFrame(step);
    };
    step(); return () => { live = false; };
  };

  const VERDICT = {
    4: ['crit', '大成功《だいせいこう》', ''], 3: ['ok', '成功《せいこう》', '並外《なみはず》れた成功《せいこう》'], 2: ['ok', '成功《せいこう》', '見事《みごと》な成功《せいこう》'], 1: ['ok', '成功《せいこう》', ''],
    0: ['ng', '失敗《しっぱい》', ''], '-1': ['fumble', '致命的失敗《ちめいてきしっぱい》', ''],
  };
  SK.VERDICT = VERDICT;
  const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; return e; };

  // r: Game が渡すダイスの情報。o: {auto: 自動で振る, fast: 短い演出, pc: 探索者, note: 合計のあとに添える文}
  SK.cutin = async (r, o = {}) => {
    const hundred = r.kind === 'd100', dice = setup(r), box = el('div', 'cutin' + (hundred ? ' hundred' : ''));
    const back = document.activeElement;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'ダイス');
    const die = hundred ? '百面《ひゃくめん》ダイス' : `${{ 2: '二面《にめん》', 3: '三面《さんめん》', 4: '四面《よんめん》', 6: '六面《ろくめん》', 8: '八面《はちめん》', 10: '十面《じゅうめん》', 12: '十二面《じゅうにめん》' }[r.sides] || ''}ダイス × ${r.dice.length}`;
    box.innerHTML = `<canvas class="fx"></canvas><div class="band"><div class="ci-who">${o.pc ? SK.avatar(o.pc.look, { san: o.pc.san / Math.max(1, o.pc.san0 || 1) }) : ''}</div>
      <div class="ci-main"><p class="ci-die">${R(die)}</p><h2>${R(r.label)}</h2>
      <p class="ci-goal">${hundred ? `<span><b>${r.target}</b> ${R((r.words && r.words[2]) || '以下《いか》で成功《せいこう》')}</span>` : ''}${r.bonus ? `<span class="${r.bonus > 0 ? 'plus' : 'minus'}">${r.bonus > 0 ? 'ボーナス' : 'ペナルティ'}ダイス ${Math.abs(r.bonus)}</span>` : ''}${r.fated ? `<span class="minus">${R('先触《さきぶ》れの出目《でめ》')}</span>` : ''}</p>
      <canvas class="dc"></canvas>
      ${hundred ? `<div class="gauge${r.words && r.words[2] ? ' inv' : ''}"><i style="width:${Math.min(100, r.target)}%"></i>${r.words ? '' : `<em style="width:${r.target < 50 ? 5 : 1}%"></em>`}<u></u></div>` : ''}
      <div class="ci-out" aria-live="assertive"></div></div></div>`;
    document.body.append(box);
    const cv = box.querySelector('.dc'), out = box.querySelector('.ci-out');
    let press = null, unfx = null;
    const click = () => press && press();
    const key = (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); click(); } else if (e.key === 'Tab') e.preventDefault(); };
    box.addEventListener('click', click); document.addEventListener('keydown', key, true);
    const hold = (ms) => new Promise((res) => { const t = setTimeout(() => { press = null; res(); }, ms); press = () => { clearTimeout(t); press = null; res(); }; });
    try {
      if (!o.auto) {
        still(cv, dice);
        const b = el('button', 'throw', R('ダイスを振《ふ》る')); out.append(b); b.focus({ preventScroll: true });
        await new Promise((res) => { press = () => { press = null; res(); }; });
        b.remove();
      }
      const run = tumble(cv, dice, o.fast ? 620 : 1450); press = run.skip; await run.p; press = null;
      if (hundred) {
        const [cls, name, sub] = VERDICT[r.lvl], word = r.words ? r.words[r.lvl > 0 ? 1 : 0] : name;
        box.classList.add('v-' + cls); box.querySelector('.gauge u').style.left = Math.min(100, r.v) + '%';
        out.append(el('strong', 'num', r.v), el('span', 'verdict', `<b>${R(word)}</b>${sub && !r.words ? `<small>${R(sub)}</small>` : ''}`));
        if (o.pc) box.querySelector('.ci-who').innerHTML = SK.avatar(o.pc.look, { mood: cls, san: o.pc.san / Math.max(1, o.pc.san0 || 1) });
        unfx = effect(box.querySelector('.fx'), cls); SK.audio[cls]();
        await hold((o.fast ? 0.55 : 1) * ({ crit: 3200, fumble: 3400 }[cls] || 2000));
      } else {
        out.append(el('strong', 'num', r.total), el('span', 'note', R(o.note || (r.plus ? `${r.dice.join(' ＋ ')} ＋ ${r.plus}` : r.dice.length > 1 ? r.dice.join(' ＋ ') : ''))));
        await hold(o.fast ? 650 : 1400);
      }
    } finally {
      if (unfx) unfx(); document.removeEventListener('keydown', key, true); box.remove();
      if (back && back.isConnected) back.focus({ preventScroll: true });
    }
  };
})();
