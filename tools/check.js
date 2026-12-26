// 検査: node tools/check.js … ルビの付け忘れ検査と、自動プレイによる完走テスト
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
for (const f of ['core', 'config', 'gm', 'docs', 'scenario', 'finale', 'loredata']) require(path.join(root, 'js', f + '.js'));
require(path.join(root, 'js/dice.js')); require(path.join(root, 'js/lore.js'));
const SK = globalThis.SK;
let bad = 0;

// 1. ルビ: コメントを除いた全ソースに、裸の漢字が残っていないか
for (const f of ['js/core.js', 'js/gm.js', 'js/scenario.js', 'js/finale.js', 'js/config.js', 'js/loredata.js', 'js/ui.js', 'js/create.js', 'js/main.js', 'js/docs.js', 'js/dice.js', 'js/avatar.js', 'js/icons.js', 'js/speak.js', 'js/audio.js', 'js/lore.js', 'index.html']) {
  const p = path.join(root, f);
  if (!fs.existsSync(p)) continue;
  fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
    if (/noruby/.test(l) || /SK\.NAMES = /.test(l)) return;
    const t = l.replace(/^    \['[^']+', /, '').replace(/^\s*\/\/.*$/, '').replace(/\s\/\/ .*$/, '').replace(/<!--.*?-->/g, '').replace(/\/\*.*?\*\//g, '');
    if (/KANJI = |一-龯|\.test\(t\)/.test(t)) return;
    const x = SK.naked(t);
    if (x.length) { bad++; console.log(`ルビなし ${f}:${i + 1} ${x.join(' ')}`); }
  });
}
if (process.argv.includes('--dict')) {
  const m = {};
  for (const f of ['core', 'gm', 'config', 'docs', 'scenario', 'finale', 'loredata', 'lore', 'ui', 'create', 'main', 'dice', 'avatar', 'icons']) {
    const p = path.join(root, 'js', f + '.js'); if (!fs.existsSync(p)) continue;
    for (const x of fs.readFileSync(p, 'utf8').matchAll(new RegExp('([' + SK.KANJI + ']+)《([^》]+)》', 'g'))) (m[x[1]] = m[x[1]] || new Set()).add(x[2]);
  }
  console.log(Object.entries(m).map(([k, v]) => k + ':' + [...v].join('/')).join(' '));
}

// ダイスの立体: どの面にも頂点が三つ以上あるか
for (const [n, s] of Object.entries(SK.diceShapes)) if (s.F.length !== +n || s.F.some((f) => f.f.length < 3 || !(f.size > 0))) { bad++; console.log('ダイスの形が壊れています', n); }

// 心理学は、出目も成否も画面に出さない
const hiddenTest = async () => {
  const pc = { name: 'テスト', kana: '', job: 'doctor', stats: Object.fromEntries(Object.keys(SK.STATS).map((k) => [k, 50])), anchor: SK.ANCHORS[0], items: [] };
  pc.skills = SK.autoSkills(pc); SK.finishPc(pc);
  const n = { ok: 0, ng: 0 }, out = new Set(), leak = () => { throw new Error('心理学の判定が見えている'); };
  const g = new SK.Game({ para: async (k, t) => out.add(SK.plain(t)), roll: leak, choose: leak, secret() {}, update() {} }, SK.newState(pc, { lost: [] }));
  for (let i = 0; i < 400; i++) n[(await g.check('psych')).ok ? 'ok' : 'ng']++;
  if (out.size !== 1 || /\d|成功|失敗/.test([...out][0]) || !n.ok || !n.ng) throw new Error('心理学の判定の表示がおかしい ' + [...out]);
};

// 2. 自動プレイ
const N = +(process.argv.find((a) => /^\d+$/.test(a)) || 2000);
const tally = {}, info = { paras: 0, rolls: 0 }, seen = new Set(), docs = new Set();
async function play(smart) {
  const stats = {};
  for (const [k, v] of Object.entries(SK.STATS)) stats[k] = SK.rollExpr(v[1]).total * 5;
  const pc = { name: 'テスト', kana: '', job: SK.pick(Object.keys(SK.JOBS)), stats, anchor: SK.ANCHORS[0], items: [SK.pick(SK.POSSESSIONS)] };
  pc.skills = SK.autoSkills(pc); SK.finishPc(pc);
  let steps = 0, saved;
  const io = {
    para: async (k, t) => { info.paras++;  if (k === 'gm' && g.s.gm === 'kuro' && /(です|ます|ました|ません|でしょう|ください)([。、？！よね]|$)/.test(SK.plain(t))) throw new Error('九郎が敬語: ' + t); if (/undefined|null|NaN|\[object/.test(t)) throw new Error('文面が壊れています: ' + t); if (k !== 'you' && SK.naked(t).length) throw new Error('ルビなし: ' + t); },
    choose: async (o, ex) => {
      if (++steps > 600) throw new Error('終わらない');
      if (!o.length) throw new Error('選択肢が空');
      o.forEach((x) => seen.add(SK.plain(x.t).replace(/\d+/g, '#')));
      if (ex.free && SK.d(100) <= 4) return { text: SK.pick(['目星', '踊る', 'ヒント', '祈る', '聞き耳をたてる', '逃げる']) };
      if (ex.fore && SK.d(100) <= 8) return { fore: true };
      if (ex.anchor && SK.d(100) <= 20) return { anchor: true };
      const s = g.s, has = (id) => o.findIndex((x) => x.id === id);
      if (smart) {
        // 真の結末への道を知っている人の選び方。scenario.js の SK.guide が、選びたい id を優先順で返す
        for (const w of SK.guide ? SK.guide(g, o) : []) if (has(w) >= 0) return has(w);
        if (has('luck') >= 0) return has('luck');
        const best = o.map((x, i) => [x.k ? g.val(x.k) / (x.diff || 1) : ['end', 'leave'].includes(x.id) ? -1 : 30, i]).sort((a, b) => b[0] - a[0]);
        return best[0][1];
      }
      return SK.d(o.length) - 1;
    },
    roll: async (r) => { info.rolls++; if (r.kind === 'd100' && !(r.v >= 1 && r.v <= 100)) throw new Error('出目異常 ' + r.v); if (r.kind === 'd100' && !r.tens.some((t) => (t * 10 + r.ones || 100) === r.v)) throw new Error('ダイスの目と出目が合わない'); },
    doc: async (id, v, keep) => { const x = SK.DOCS[id](g.s, v); if (keep) docs.add(id); if (/undefined|null/.test(x.t + x.b) || SK.naked(x.t + x.b + (x.sign || '')).length) throw new Error('書き物 ' + id); },
    art(id) { if (!SK.TRACK_OF[id]) throw new Error('曲がない絵 ' + id); }, mood() {}, secret() {}, bell() {}, update() {}, save: (s) => { saved = JSON.stringify(s); },
  };
  const g = new SK.Game(io, SK.newState(pc, { lost: SK.d(2) === 1 ? ['｜前の人《まえのひと》'] : [] }));
  if (SK.d(4) === 1) { // 保存データを経由しても続けられるか
    const o = io.save; let n = 0;
    io.save = (s) => { o(s); if (++n === 3) g.s = s; };
  }
  const e = await SK.run(g);
  JSON.parse(saved);
  Object.keys(g.s.clues.reduce((a, c) => { const [h, b] = SK.CLUES[c](g.s); if (SK.naked(h + b).length) throw new Error('手がかり ' + c); return a; }, {}));
  return e;
}
(async () => {
  await hiddenTest();
  for (const smart of [false, true, 'blind']) {
    SK.guideBlind = smart === 'blind';
    const t = {};
    for (let i = 0; i < N; i++) { const e = await play(smart); t[e] = (t[e] || 0) + 1; tally[e] = 1; }
    console.log(smart === 'blind' ? '推理して遊ぶ' : smart ? '目的を持って遊ぶ' : 'でたらめに遊ぶ', Object.entries(t).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / N * 100).toFixed(1)}%`).join(' / '));
  }
  const miss = Object.keys(SK.ENDINGS).filter((k) => !tally[k]);
  if (miss.length) { bad++; console.log('一度も到達しない結末:', miss); }
  console.log(`段落 ${(info.paras / N / 3).toFixed(0)}/回, ダイス ${(info.rolls / N / 3).toFixed(0)}/回, 出現した選択肢 ${seen.size} 種, 書き物 ${docs.size} 種`);
  console.log(bad ? `NG ${bad} 件` : 'すべてOK');
  process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });
