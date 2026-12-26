// ルビ・乱数・判定・正気度など、画面に依存しない中核。Node でもそのまま動く。
(function () {
  const SK = (globalThis.SK = globalThis.SK || {});
  SK.random = Math.random;

  // ---- ルビ ----
  // 「漢字《かんじ》」で直前の漢字の連なりに、「｜山田 花子《やまだ はなこ》」で範囲を指定してルビを振る。
  const KANJI = '々〆ヶ一-龯㐀-䶿';
  const RUBY = new RegExp('｜([^《｜]+)《([^》]+)》|([' + KANJI + ']+)《([^》]+)》', 'g');
  SK.KANJI = KANJI;
  SK.esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  SK.ruby = (t) => SK.esc(t).replace(RUBY, (_, a, b, c, d) => `<ruby>${a || c}<rt>${b || d}</rt></ruby>`);
  SK.plain = (t) => String(t).replace(RUBY, (_, a, b, c) => a || c);
  SK.kana = (t) => String(t).replace(new RegExp('｜([^《｜]+)《([^》]+)》|([' + KANJI + ']+)《([^》]+)》', 'g'), (_, a, b, c, d) => b || d);
  SK.naked = (t) => (String(t).replace(RUBY, '').match(new RegExp('[' + KANJI + ']+', 'g')) || []);
  SK.cleanInput = (t, n = 16) => String(t || '').replace(/[《》｜<>&"]/g, '').trim().slice(0, n);

  // ---- 乱数 ----
  const d = (n) => 1 + Math.floor(SK.random() * n);
  const pick = (a) => a[Math.floor(SK.random() * a.length)];
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = d(i + 1) - 1; [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const rollExpr = (e) => {
    const m = /^(?:(\d+)d(\d+))?(?:\+?(\d+))?$/.exec(String(e));
    const dice = [];
    for (let i = 0; i < (+m[1] || 0); i++) dice.push(d(+m[2]));
    return { dice, sides: +m[2] || 0, plus: +m[3] || 0, total: dice.reduce((a, b) => a + b, 0) + (+m[3] || 0) };
  };
  Object.assign(SK, { d, pick, shuffle, rollExpr });

  // ---- 探索者 ----
  SK.STATS = {
    str: ['筋力《きんりょく》', '3d6'], con: ['体力《たいりょく》', '3d6'], siz: ['体格《たいかく》', '2d6+6'],
    dex: ['敏捷《びんしょう》', '3d6'], app: ['容姿《ようし》', '3d6'], int: ['知性《ちせい》', '2d6+6'],
    pow: ['精神《せいしん》', '3d6'], edu: ['教養《きょうよう》', '2d6+6'], luck: ['幸運《こううん》', '3d6'],
  };
  SK.SKILLS = {
    spot: ['目星《めぼし》', 25], listen: ['聞《き》き耳《みみ》', 20], library: ['図書館《としょかん》', 20],
    persuade: ['説得《せっとく》', 10], fasttalk: ['言《い》いくるめ', 5], psych: ['心理学《しんりがく》', 10],
    stealth: ['隠密《おんみつ》', 20], lock: ['鍵開《かぎあ》け', 1], aid: ['応急手当《おうきゅうてあて》', 30],
    occult: ['オカルト', 5], history: ['歴史《れきし》', 5], music: ['音楽《おんがく》', 5],
    fight: ['格闘《かくとう》', 25], gun: ['射撃《しゃげき》', 20], dodge: ['回避《かいひ》', 0],
    climb: ['登攀《とうはん》', 20], mech: ['機械修理《きかいしゅうり》', 10], myth: ['神話知識《しんわちしき》', 0],
  };
  SK.JOBS = {
    reporter: { n: '新聞記者《しんぶんきしゃ》', sk: ['spot', 'library', 'persuade', 'fasttalk', 'psych', 'stealth'], d: '口《くち》のうまさと足《あし》で真相《しんそう》を追《お》う。聞《き》き込《こ》みに強《つよ》い。' },
    doctor: { n: '医師《いし》', sk: ['aid', 'psych', 'persuade', 'library', 'spot', 'listen'], d: '傷《きず》を治《なお》し、人《ひと》の嘘《うそ》を見抜《みぬ》く。長《なが》く生《い》き残《のこ》りやすい。' },
    scholar: { n: '民俗学者《みんぞくがくしゃ》', sk: ['library', 'history', 'occult', 'persuade', 'listen', 'spot'], d: '古文書《こもんじょ》と言《い》い伝《つた》えを読《よ》み解《と》く。真相《しんそう》にいちばん近《ちか》く、いちばん危《あぶ》ない。' },
    detective: { n: '私立探偵《しりつたんてい》', sk: ['spot', 'lock', 'stealth', 'psych', 'fight', 'gun'], d: '忍《しの》び込《こ》み、錠《じょう》を外《はず》し、いざとなれば撃《う》つ。拳銃《けんじゅう》を持《も》つ。', it: ['gun'] },
    musician: { n: '音楽家《おんがくか》', sk: ['music', 'listen', 'mech', 'persuade', 'psych', 'dodge'], d: 'するどい耳《みみ》と、手先《てさき》の器用《きよう》さを持《も》つ。' },
    soldier: { n: '退役軍人《たいえきぐんじん》', sk: ['fight', 'gun', 'climb', 'dodge', 'aid', 'mech'], d: '荒事《あらごと》に慣《な》れている。だが銃《じゅう》の効《き》かない相手《あいて》もいる。拳銃《けんじゅう》を持《も》つ。', it: ['gun'] },
  };
  SK.ITEMS = {
    gun: ['拳銃《けんじゅう》', '弾《たま》は六発《ろっぱつ》。大《おお》きな音《おと》がする。'],
    lantern: ['龕灯《がんどう》', '前《まえ》だけを照《て》らす灯《あか》り。目星《めぼし》にボーナス。'],
    rope: ['麻縄《あさなわ》', '丈夫《じょうぶ》な縄《なわ》。登攀《とうはん》にボーナス。'],
    tools: ['工具袋《こうぐぶくろ》', '機械修理《きかいしゅうり》にボーナス。'],
    flute: ['古《ふる》い篠笛《しのぶえ》', '音楽《おんがく》にボーナス。'],
    plug: ['蜜蝋《みつろう》の耳栓《みみせん》', '大《おお》きく正気《しょうき》を失《うしな》うとき、一度《いちど》だけ半分《はんぶん》にする。'],
    charm: ['色《いろ》あせたお守《まも》り', '致命傷《ちめいしょう》を一度《いちど》だけ防《ふせ》ぐ。'],
    knife: ['登山《とざん》ナイフ', '格闘《かくとう》のダメージが増《ふ》える。'],
    brandy: ['気《き》つけのブランデー', '一度《いちど》だけ正気度《しょうきど》を少《すこ》し取《と》り戻《もど》す。'],
  };
  SK.ITEM_BONUS = { lantern: 'spot', rope: 'climb', tools: 'mech', flute: 'music' };
  SK.POSSESSIONS = ['lantern', 'rope', 'tools', 'flute', 'plug', 'charm', 'knife', 'brandy'];
  SK.ANCHORS = [
    '亡《な》き母《はは》の子守唄《こもりうた》', '妹《いもうと》と撮《と》った写真《しゃしん》', '恩師《おんし》の最後《さいご》の手紙《てがみ》',
    '飼《か》い猫《ねこ》の鈴《すず》', '書《か》きかけの原稿《げんこう》', '故郷《こきょう》の海《うみ》の匂《にお》い',
    '渡《わた》せなかった指輪《ゆびわ》', '友《とも》と交《か》わした約束《やくそく》',
  ];
  SK.NAMES = [['三枝 朔', 'さえぐさ さく'], ['鷺沼 透', 'さぎぬま とおる'], ['葛城 澪', 'かつらぎ みお'], ['久世 灯', 'くぜ あかり'], ['日下部 凪', 'くさかべ なぎ'], ['御影 千早', 'みかげ ちはや'], ['有馬 環', 'ありま たまき'], ['笹目 渉', 'ささめ わたる']];

  SK.nameRuby = (pc) => (pc.kana ? `｜${pc.name}《${pc.kana}》` : pc.name);
  // 下の一桁と、十の位のダイスを振りなおす数(bonus)から、目標以下が出る確率(%)を求める
  SK.odds = (target, bonus) => {
    const n = Math.abs(bonus); let hit = 0, all = 0;
    const go = (left, ones, best) => { if (!left) { all++; if (best <= target) hit++; return; } for (let t = 0; t < 10; t++) { const v = t * 10 + ones || 100; go(left - 1, ones, best == null ? v : bonus > 0 ? Math.min(best, v) : Math.max(best, v)); } };
    for (let o = 0; o < 10; o++) go(n + 1, o, null);
    return Math.round((hit / all) * 100);
  };
  SK.label = (k) => (k === 'san' ? '正気度《しょうきど》' : (SK.STATS[k] || SK.SKILLS[k])[0]);
  SK.finishPc = (pc) => {
    const t = pc.stats;
    pc.maxhp = pc.hp = Math.floor((t.con + t.siz) / 10);
    pc.san = pc.san0 = t.pow; pc.luck = t.luck;
    pc.items = [...new Set([...(SK.JOBS[pc.job].it || []), ...(pc.items || [])])];
    pc.ammo = 6;
    return pc;
  };
  SK.baseSkills = (stats) => Object.fromEntries(Object.entries(SK.SKILLS).map(([k, v]) => [k, k === 'dodge' ? Math.floor(stats.dex / 2) : v[1]]));
  // 「おまかせ」配分。職業点は職業技能へ、興味点はそれ以外へ。
  SK.autoSkills = (pc, from) => {
    const base = SK.baseSkills(pc.stats), sk = { ...(from || base) }, job = SK.JOBS[pc.job].sk;
    const used = (j) => Object.keys(sk).filter((k) => job.includes(k) === j).reduce((a, k) => a + sk[k] - base[k], 0), usedA = used(true), usedB = used(false);
    const spend = (pts, keys, cap) => {
      let guard = 999;
      while (pts >= 5 && guard--) { const k = pick(keys); if (sk[k] + 5 <= cap) { sk[k] += 5; pts -= 5; } }
    };
    spend(pc.stats.edu * 4 - usedA, job, 80);
    spend(pc.stats.int * 2 - usedB, Object.keys(sk).filter((k) => !job.includes(k) && k !== 'myth'), 60);
    return sk;
  };

  // ---- 進行 ----
  class EndSignal extends Error { constructor(id) { super('end:' + id); this.end = id; } }
  SK.EndSignal = EndSignal;

  SK.MADNESS = [
    { n: '幻聴《げんちょう》', d: '誰《だれ》もいないのに、名前《なまえ》を呼《よ》ばれる。', sk: ['listen', 'music'] },
    { n: '手《て》の震《ふる》え', d: '指《ゆび》が、自分《じぶん》のものではないように震《ふる》える。', sk: ['lock', 'mech', 'gun', 'aid'] },
    { n: '失語《しつご》', d: '言葉《ことば》が喉《のど》でほどけて、声《こえ》にならない。', sk: ['persuade', 'fasttalk'] },
    { n: '視線恐怖《しせんきょうふ》', d: '壁《かべ》の木目《もくめ》が、すべて目《め》のかたちに見《み》える。', sk: ['spot', 'library'] },
    { n: '足《あし》のすくみ', d: '次《つぎ》の一歩《いっぽ》を、床板《ゆかいた》が待《ま》ちかまえている気《き》がして、動《うご》けない。', sk: ['dodge', 'climb', 'stealth', 'fight'] },
    { n: '魅了《みりょう》', d: 'あれを、もう一度《いちど》見《み》たい。そう思《おも》ってしまった。', sk: ['psych', 'occult'], res: 2 },
  ];

  SK.newState = (pc, meta) => {
    const lost = (meta && meta.lost) || [];
    const ghost = lost.length && d(100) <= 70 ? lost[lost.length - 1] : null;
    const gm = ghost ? Object.keys(SK.GMS)[0] : pick(Object.keys(SK.GMS));
    return {
      v: 1, pc, gm, ghost,
      phase: 'prologue', slot: 0, res: 0, fore: null, canFore: false, anchorUsed: false,
      ...(SK.GAME.init ? SK.GAME.init() : {}), // 遊ぶたびに変わる真相（犯人など）は config.js の init で決める
      f: {}, clues: [], docs: [], visited: {}, cond: [], deck: shuffle(Object.keys(SK.EVENTS)),
      st: { rolls: 0, crit: 0, fumble: 0, fore: 0, luck: 0 },
    };
  };

  // 技能名が書かれていない自由宣言を、動作のことばから読み取る
  const VERBS = [[/しらべ|さがす|さぐ|みまわ|のぞ|調べ|探|見回|覗|観察/, 'spot'], [/きく|きこ|みみ|聞|耳/, 'listen'], [/かくれ|しのび|隠れ|忍/, 'stealth'], [/よむ|よんで|読/, 'library'], [/うた|ふえ|歌|唄|笛/, 'music'], [/なお|直す|修理/, 'mech'], [/のぼ|登/, 'climb'], [/はなし|たのむ|話し|頼/, 'persuade']]; // noruby

  class Game {
    constructor(io, state) { this.io = io; this.s = state; }
    get pc() { return this.s.pc; }
    get f() { return this.s.f; }
    has(i) { return this.pc.items.includes(i); }
    async n(...t) { for (const x of t) await this.io.para('n', x); }
    async gm(...t) { for (const x of t) await this.io.para('gm', SK.voice(this.s.gm, x)); }
    async sys(...t) { for (const x of t) await this.io.para('sys', x); }
    // 手紙や書き物を開いて見せる。keep なら持ち物に残り、いつでも読み返せる
    async doc(id, v = null, keep = true) {
      const ds = (this.s.docs = this.s.docs || []);
      const isNew = keep && !ds.some((x) => x.id === id);
      if (isNew) { ds.push({ id, v }); this.io.update(); }
      await this.io.doc(id, v, isNew);
    }
    mood(track) { this.io.mood(track); }
    async npc(who, ...t) { for (const x of t) await this.io.para('npc', x, who); }
    art(id) { this.io.art(id); }
    // GM の口調ごとの一言。台詞が無い種類なら黙る。
    async talk(kind, p = 100) { const a = SK.GMS[this.s.gm][kind]; if (a && d(100) <= p) await this.gm(pick(a)); }
    async secret() { this.io.secret(); await this.sys('（ついたての向《む》こうで、ダイスの転《ころ》がる音《おと》がした）'); return d(100); }

    val(k) {
      const p = this.pc;
      if (k === 'san' || k === 'luck') return p[k];
      return k in p.stats ? p.stats[k] : p.skills[k];
    }
    chance(k, diff = 1) { return Math.floor(this.val(k) / diff); }

    // 持ち物と一時的狂気による、ダイスの増減
    mods(k) { return (this.pc.items.some((i) => SK.ITEM_BONUS[i] === k) ? 1 : 0) - (this.s.cond.some((c) => c.sk.includes(k)) ? 1 : 0); }
    // その場所であと何回行動できるか
    async left(n) { await this.sys(`（ここでできることは、あと${['', '一《ひと》つ', '二《ふた》つ', '三《みっ》つ', '四《よっ》つ'][n] || n}）`); }

    async give(i) { if (!this.has(i)) { this.pc.items.push(i); this.io.update(); await this.io.para('sys', `【持《も》ち物《もの》】${SK.ITEMS[i][0]}を手《て》に入《い》れた。`, i); } }
    lose(i) { this.pc.items = this.pc.items.filter((x) => x !== i); this.io.update(); }
    async clue(id) {
      if (this.s.clues.includes(id)) return;
      this.s.clues.push(id); this.io.update();
      await this.sys(`【手帳《てちょう》】「${SK.CLUES[id](this.s)[0]}」を書《か》きとめた。`);
    }
    knows(id) { return this.s.clues.includes(id); }

    // lvl(v): 出目から成否の段階を返す関数。words: 画面に出す言葉を [失敗, 成功] で差し替える
    async d100(label, target, bonus, lvl = (v) => (v <= target ? 1 : 0), words = null) {
      let v, tens = [], ones = null, fated = false;
      if (this.s.fore != null) { v = this.s.fore; this.s.fore = null; fated = true; ones = v % 10; tens = [Math.floor((v % 100) / 10)]; }
      else {
        ones = d(10) - 1;
        for (let i = 0; i <= Math.abs(bonus); i++) tens.push(d(10) - 1);
        const vals = tens.map((t) => t * 10 + ones || 100);
        v = bonus >= 0 ? Math.min(...vals) : Math.max(...vals);
      }
      this.s.st.rolls++;
      await this.io.roll({ kind: 'd100', label, target, v, bonus: fated ? 0 : bonus, fated, tens, ones, lvl: lvl(v), words });
      this.io.update();
      return v;
    }
    judge(v, base, target) {
      if (v === 1) return 4;
      if (v === 100 || (target < 50 && v >= 96)) return -1;
      if (v > target) return 0;
      return v <= base / 5 ? 3 : v <= base / 2 ? 2 : 1;
    }

    // 技能判定。失敗しても「幸運を使う」「無理をする」を選べる。戻り値 {ok,lvl,pushed}
    async check(k, { diff = 1, bonus = 0, push = true, luck = true, whim = true } = {}) {
      if (k === 'psych') return this.hidden(k, diff, bonus);
      const s = this.s, base = this.val(k), target = Math.floor(base / diff);
      bonus += this.mods(k);
      if (whim && d(100) <= SK.GMS[s.gm].whim) {
        const good = d(100) <= SK.GMS[s.gm].kind;
        bonus += good ? 1 : -1;
        await this.talk(good ? 'boon' : 'bane');
      }
      bonus = Math.max(-2, Math.min(2, bonus));
      const label = SK.label(k) + (diff === 2 ? '（むずかしい）' : diff === 5 ? '（きわめて難《むずか》しい）' : '');
      const rate = (x) => this.judge(x, base, target);
      let v = await this.d100(label, target, bonus, rate), lvl = this.judge(v, base, target);
      await this.report(v, target, lvl);
      if (lvl !== 0) return { ok: lvl > 0, lvl, v };
      const cost = v - target, canLuck = luck && k !== 'luck' && cost <= 40 && this.pc.luck > cost;
      if (!push && !canLuck) return { ok: false, lvl, v };
      const c = await this.choose([
        { id: 'ok', t: '失敗《しっぱい》を受《う》け入《い》れる' },
        canLuck && { id: 'luck', t: `幸運《こううん》を${cost}点《てん》けずって成功《せいこう》にする（残《のこ》り${this.pc.luck - cost}）` },
        push && { id: 'push', t: '無理《むり》をして、もう一度《いちど》振《ふ》る（失敗《しっぱい》すれば代償《だいしょう》）' },
      ], { free: false });
      if (c === 'luck') {
        this.pc.luck -= cost; s.st.luck += cost; this.io.update();
        await this.gm('運《うん》も実力《じつりょく》のうち。では、成功《せいこう》として扱《あつか》います。');
        return { ok: true, lvl: 1, v };
      }
      if (c === 'push') {
        await this.talk('push');
        v = await this.d100(label, target, bonus, rate); lvl = this.judge(v, base, target);
        await this.report(v, target, lvl);
        if (lvl > 0) return { ok: true, lvl, v };
        await this.pushPenalty();
        return { ok: false, lvl, v, pushed: true };
      }
      return { ok: false, lvl, v };
    }
    // GM が隠れて振る判定（心理学）。出目も成否も画面や記録に出さず、振り直しもできない。
    // 結果は、呼んだ場面が GM の見立てとして文章だけで伝える。間違った見立てのこともある
    async hidden(k, diff = 1, bonus = 0) {
      const base = this.val(k), target = Math.floor(base / diff), b = Math.max(-2, Math.min(2, bonus + this.mods(k))), ones = d(10) - 1;
      const vals = Array.from({ length: Math.abs(b) + 1 }, () => (d(10) - 1) * 10 + ones || 100), v = b >= 0 ? Math.min(...vals) : Math.max(...vals), lvl = this.judge(v, base, target);
      this.s.st.rolls++; this.io.secret();
      await this.sys(`【${SK.label(k)}】GMが、ついたての陰《かげ》でダイスを振《ふ》った。`);
      return { ok: lvl > 0, lvl };
    }
    async report(v, target, lvl) {
      if (lvl === 4) this.s.st.crit++;
      if (lvl === -1) this.s.st.fumble++;
      const name = { '-1': '致命的失敗《ちめいてきしっぱい》', 0: '失敗《しっぱい》', 1: '成功《せいこう》', 2: '見事《みごと》な成功《せいこう》', 3: '並外《なみはず》れた成功《せいこう》', 4: '大成功《だいせいこう》' }[lvl];
      await this.io.para(lvl > 0 ? 'good' : 'bad', `出目《でめ》 ${v} ／ 目標《もくひょう》 ${target} … ${name}`);
      await this.talk(lvl === 4 ? 'crit' : lvl === -1 ? 'fumble' : lvl > 0 ? 'success' : 'fail', Math.abs(lvl) === 4 || lvl === -1 ? 100 : 28);
    }
    async pushPenalty() {
      const x = d(3);
      if (x === 1) { await this.n('焦《あせ》った拍子《ひょうし》に、したたかに身体《からだ》を打《う》ちつけた。'); await this.hurt('1d3'); }
      else if (x === 2) { await this.n(SK.FLAVOR.penaltySan); await this.sanLoss(1); await this.resonate(1); }
      else { await this.n(SK.FLAVOR.penaltyNoise); await this.resonate(2); }
    }

    async rollDice(expr, label) {
      const r = rollExpr(expr);
      if (r.sides) await this.io.roll({ kind: 'sum', label, expr, ...r });
      return r.total;
    }
    async hurt(expr, label = 'ダメージ') {
      const n = await this.rollDice(expr, label);
      this.pc.hp -= n; this.io.update();
      await this.io.para('bad', `耐久力《たいきゅうりょく》が ${n} 減《へ》った。（残《のこ》り ${Math.max(0, this.pc.hp)}）`);
      if (this.pc.hp > 0) return;
      if (this.has('charm')) {
        this.lose('charm'); this.pc.hp = 1; this.io.update();
        await this.n('胸元《むなもと》で、お守《まも》りの紐《ひも》がぷつりと切《き》れた。あなたの代《か》わりに、何《なに》かがそこで終《お》わった。');
        return;
      }
      if (!this.f.neardeath) {
        this.f.neardeath = true;
        await this.gm('耐久力《たいきゅうりょく》がゼロです。……まだ終《お》わりではありません。体力《たいりょく》で判定《はんてい》を。');
        const r = await this.check('con', { push: false, whim: false });
        if (r.ok) { this.pc.hp = 1; this.io.update(); await this.n('冷《つめ》たい畳《たたみ》の上《うえ》で、あなたはかろうじて息《いき》を吹《ふ》き返《かえ》した。'); return; }
      }
      throw new EndSignal('shi');
    }
    async heal(expr) {
      const n = Math.min(await this.rollDice(expr, '回復《かいふく》'), this.pc.maxhp - this.pc.hp);
      this.pc.hp += n; this.io.update();
      await this.io.para('good', `耐久力《たいきゅうりょく》が ${n} 回復《かいふく》した。`);
    }
    async sanGain(expr) {
      const cap = 99 - this.pc.skills.myth, n = Math.max(0, Math.min(await this.rollDice(expr, '正気度《しょうきど》の回復《かいふく》'), Math.min(cap, this.pc.san0) - this.pc.san));
      this.pc.san += n; this.io.update();
      await this.io.para('good', `正気度《しょうきど》が ${n} 戻《もど》った。`);
    }
    async sanLoss(n) {
      if (n >= 4 && this.has('plug')) { this.lose('plug'); n = Math.ceil(n / 2); await this.n('とっさに色眼鏡《いろめがね》をかける。それの姿《すがた》はぼやけたが、硝子《がらす》は内側《うちがわ》から黒《くろ》く染《そ》まって、割《わ》れた。'); }
      if (n <= 0) return;
      this.pc.san = Math.max(0, this.pc.san - n); this.io.update();
      await this.io.para('bad', `正気度《しょうきど》が ${n} 減《へ》った。（残《のこ》り ${this.pc.san}）`);
      if (this.pc.san <= 0) throw new EndSignal('katarite');
      if (n >= 5) {
        await this.gm('一度《いちど》に五点《ごてん》以上《いじょう》ですね。知性《ちせい》で振《ふ》ってください。……ここは、失敗《しっぱい》したほうが幸《しあわ》せです。');
        const v = await this.d100('知性《ちせい》', this.pc.stats.int, 0, (x) => (x > this.pc.stats.int ? 1 : 0), ['理解《りかい》してしまった', '理解《りかい》を拒《こば》んだ', '以下《いか》で理解《りかい》してしまう']);
        if (v > this.pc.stats.int) { await this.n('あなたの頭《あたま》は、いま見《み》たものを理解《りかい》することを拒《こば》んだ。それが救《すく》いになった。'); return; }
        const m = pick(SK.MADNESS);
        await this.n('理解《りかい》してしまった。頭《あたま》の奥《おく》で、細《ほそ》い糸《いと》が切《き》れる音《おと》がする。');
        this.s.cond = this.s.cond.filter((c) => c.n !== m.n).concat({ n: m.n, d: m.d, sk: m.sk, left: 2 });
        this.io.update();
        await this.io.para('bad', `【一時的狂気《いちじてききょうき》】${m.n} ― ${m.d}`);
        if (m.res) await this.resonate(m.res);
      }
    }
    async san(ok, ng) {
      await this.gm('正気度《しょうきど》の判定《はんてい》をどうぞ。');
      const v = await this.d100('正気度《しょうきど》', this.pc.san, 0, undefined, ['心《こころ》が揺《ゆ》らぐ', 'こらえた']), win = v <= this.pc.san;
      await this.io.para(win ? 'good' : 'bad', `出目《でめ》 ${v} ／ 目標《もくひょう》 ${this.pc.san} … ${win ? 'こらえた' : '心《こころ》が揺《ゆ》らぐ'}`);
      await this.talk(win ? 'sanok' : 'sanng', 35);
      const e = String(win ? ok : ng);
      await this.sanLoss(await this.rollDice(e, '正気度《しょうきど》の減少《げんしょう》'));
      return win;
    }
    async learnMyth(n) { this.pc.skills.myth += n; this.io.update(); await this.sys(`【神話知識《しんわちしき》】が ${n} 増《ふ》えた。知《し》るほどに、心《こころ》の器《うつわ》は小《ちい》さくなる。`); }
    async resonate(n) {
      this.s.res = Math.max(0, this.s.res + n); this.io.update();
      await this.io.para(n > 0 ? 'bad' : 'good', `${SK.GAME.res}が ${Math.abs(n)} ${n > 0 ? '高《たか》まった' : 'おさまった'}。（${Math.min(10, this.s.res)}／10）`);
      if (this.s.res >= 10) {
        this.s.res = 6; this.io.update();
        await this.n(...SK.FLAVOR.overflow);
        await this.san('1d3', '1d8');
      }
    }

    // 選択。自由入力・先触れ・大切なものもここで受ける。
    async choose(opts, { free = true, fore = true } = {}) {
      opts = opts.filter(Boolean);
      let tried = false;
      for (;;) {
        const r = await this.io.choose(opts, { free, fore: fore && this.s.canFore && this.s.fore == null, anchor: free && !this.s.anchorUsed && this.pc.san < this.pc.san0 });
        if (typeof r === 'number') return opts[r].id;
        if (r.fore) await this.foretell();
        else if (r.anchor) {
          this.s.anchorUsed = true;
          await this.n(`あなたは目《め》を閉《と》じ、心《こころ》のよりどころを思《おも》った。――${this.pc.anchor}。`, 'まだ、帰《かえ》る場所《ばしょ》がある。');
          await this.sanGain('1d6+1');
        } else if (r.text) {
          const id = await this.declare(r.text, opts, tried);
          if (id != null) return id;
          tried = true;
        }
      }
    }
    async foretell() {
      this.s.fore = d(100); this.s.st.fore++; this.io.update();
      await this.n(SK.FLAVOR.foretell);
      await this.sys(`【先触《さきぶ》れ】次《つぎ》にあなたが振《ふ》る百面《ひゃくめん》ダイスの出目《でめ》は「${this.s.fore}」。何《なに》に使《つか》うかは、あなた次第《しだい》。`);
      await this.resonate(1);
    }
    // 自由宣言：選択肢や技能名とのゆるい照合。読めなければ GM がアドリブで受ける。
    async declare(text, opts, tried) {
      await this.io.para('you', `「${SK.cleanInput(text, 60) || '……'}」`);
      const t = text.replace(/\s/g, '');
      const hira = (x) => x.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96)), th = hira(t); // noruby
      let best = null, top = 1;
      opts.forEach((o) => {
        const l = SK.plain(o.t) + (o.k ? SK.plain(SK.label(o.k)) : '');
        const lk = hira(SK.kana(o.t) + (o.k ? SK.kana(SK.label(o.k)) : '')).replace(/\s/g, '');
        let sc = 0, sk2 = 0;
        // ひらがなだけで書かれた宣言は、読みがな同士で比べる
        for (let i = 0; i < th.length - 1; i++) if (lk.includes(th.slice(i, i + 2)) && !/^(する|ます|した|って|てい|いる|から|まで|を.|.を)$/.test(th.slice(i, i + 2))) sk2 += 0.8;
        for (let i = 0; i < t.length - 1; i++) {
          const b = t.slice(i, i + 2);
          if (l.includes(b)) sc += /^[ぁ-ん、。]+$/.test(b) ? 0.4 : 2;
        }
        sc = Math.max(sc, sk2);
        if (sc > top) { top = sc; best = o; }
      });
      if (best) { await this.talk('accept'); return best.id; }
      if (/ヒント|助け|たすけ|わから|どうすれば/.test(t)) { await this.gm(SK.hint(this.s)); return null; }
      if (/祈|いの(る|り)|神/.test(t)) { await this.gm(SK.FLAVOR.pray); return null; }
      const sk = Object.keys(SK.SKILLS).find((k) => k !== 'myth' && (t.includes(SK.plain(SK.SKILLS[k][0])) || th.includes(hira(SK.kana(SK.SKILLS[k][0])))))
        || (VERBS.find(([re]) => re.test(th)) || [])[1];
      if (sk && !tried) {
        await this.gm('なるほど、予定《よてい》にはありませんが……振《ふ》ってみましょう。');
        const r = await this.check(sk, { push: false, luck: false });
        if (sk === 'psych') await this.gm(r.ok ? SK.hint(this.s) : '相手《あいて》は、落《お》ち着《つ》いているように見《み》えます。');
        else if (r.ok) await this.gm(d(2) === 1 ? SK.hint(this.s) : pick(SK.ADLIB.good));
        else await this.gm(pick(SK.ADLIB.bad));
        return null;
      }
      await this.gm(pick(SK.ADLIB.none));
      return null;
    }

    // 戦闘。戻り値 win / hide / flee / over
    async fight({ name, hp, atk, dmg, rounds = 5, f = {} }) {
      const F = { ...SK.FLAVOR.fight, ...f }; // 敵ごとの描写は f で差し替える
      const s = this.s; let foe = hp;
      await this.sys(`【戦闘《せんとう》】${name}が現《あらわ》れた。`);
      for (let i = 0; i < rounds; i++) {
        const st = foe >= hp ? '傷《きず》ひとつない' : foe > hp / 2 ? '傷《きず》ついている' : '弱《よわ》っている';
        await this.sys(`【相手《あいて》】${st}　／　【あと${rounds - i}回《かい》】しのげば、去《さ》っていく`);
        const c = await this.choose([
          { id: 'fight', t: this.has('knife') ? 'ナイフで斬《き》りつける' : '手近《てぢか》な棒《ぼう》で殴《なぐ》りつける', k: 'fight' },
          this.has('gun') && this.pc.ammo > 0 && { id: 'gun', t: `拳銃《けんじゅう》を撃《う》つ（残《のこ》り${this.pc.ammo}発《ぱつ》）`, k: 'gun' },
          { id: 'hide', t: '息《いき》を殺《ころ》し、音《おと》を消《け》してやり過《す》ごす（成功《せいこう》で戦《たたか》いが終《お》わる）', k: 'stealth' },
          { id: 'lure', t: '近《ちか》くの物《もの》を投《な》げ、音《おと》でおびき寄《よ》せる（襲《おそ》われにくく、避《さ》けやすくなる）', k: 'int' },
          { id: 'run', t: '全力《ぜんりょく》で逃《に》げる（この場所《ばしょ》の調《しら》べはあきらめる）', k: 'dex' },
        ]);
        let bonus = 0;
        if (c === 'fight' || c === 'gun') {
          if (c === 'gun') { this.pc.ammo--; this.io.update(); }
          const r = await this.check(c, { push: false });
          if (r.ok) {
            const e = c === 'gun' ? '1d10' : this.has('knife') ? '1d6+1' : '1d6';
            let n = await this.rollDice(e, 'あなたの攻撃《こうげき》');
            if (r.lvl >= 3) n *= 2;
            foe -= n;
            await this.n(foe <= 0 ? F.kill : pick(F.hit));
          } else await this.n(F.miss);
          if (c === 'gun') await this.resonate(1);
          if (foe <= 0) return 'win';
        } else if (c === 'hide') {
          if ((await this.check('stealth', { push: false })).ok) { await this.n(F.hideOk); return 'hide'; }
          await this.n(F.hideNg);
        } else if (c === 'lure') {
          if ((await this.check('int', { push: false })).ok) { await this.n(F.lureOk); bonus = 1; foe -= 2; atk = Math.max(15, atk - 20); if (foe <= 0) return 'hide'; }
          else await this.n(F.lureNg);
        } else if ((await this.check('dex', { push: false })).ok) { await this.n(F.flee); return 'flee'; }
        else await this.n('足《あし》がもつれる。それは滑《すべ》るように回《まわ》り込《こ》んできた。');
        // 敵の番
        this.io.secret();
        if (d(100) <= atk) {
          await this.n(F.attack);
          if (!(await this.check('dodge', { push: false, bonus })).ok) { await this.n(F.hurt); await this.hurt(dmg); }
          else await this.n('間一髪《かんいっぱつ》、身《み》をよじってかわした。');
        } else await this.n(F.idle);
      }
      await this.n(F.over);
      return 'over';
    }
  }
  SK.Game = Game;
})();
