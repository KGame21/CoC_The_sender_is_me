// 探索者の作成：能力値 → 名前と職業 → すがた → 技能 → 持ち物とよりどころ。ダイスはすべて自分で振る。
(function () {
  const SK = globalThis.SK, R = SK.ruby, { $, el } = SK;
  const STEPS = ['能力《のうりょく》', '名前《なまえ》と職業《しょくぎょう》', 'すがた', '技能《ぎのう》', '持《も》ち物《もの》'];
  const DESC = {
    str: '力仕事《ちからしごと》', con: '頑丈《がんじょう》さ。耐久力《たいきゅうりょく》のもと', siz: '身体《からだ》の大《おお》きさ。耐久力《たいきゅうりょく》のもと', dex: '素早《すばや》さ。回避《かいひ》のもと',
    app: '人《ひと》に好《す》かれるか', int: 'ひらめき。興味技能点《きょうみぎのうてん》のもと', pow: '意志《いし》の強《つよ》さ。正気度《しょうきど》のもと', edu: '学《まな》んだ量《りょう》。職業技能点《しょくぎょうぎのうてん》のもと', luck: 'いざというときに消費《しょうひ》できる',
  };

  const SKDESC = {
    spot: '隠《かく》されたものに気《き》づく', listen: '小《ちい》さな音《おと》を聞《き》き取《と》る', library: '本《ほん》や記録《きろく》から探《さが》し出《だ》す', persuade: '心《こころ》を動《うご》かして頼《たの》む', fasttalk: '口《くち》先《さき》で丸《まる》め込《こ》む', psych: '嘘《うそ》や本心《ほんしん》を見抜《みぬ》く。GMが隠《かく》れて振《ふ》る',
    stealth: '音《おと》を立《た》てずに動《うご》く', lock: '錠《じょう》を外《はず》す', aid: '傷《きず》を治《なお》す', occult: '怪《あや》しい記号《きごう》を読《よ》み解《と》く', history: '古《ふる》い日記《にっき》や家系《かけい》を調《しら》べる', music: '唄《うた》や拍子《ひょうし》。子《こ》どもと仲良《なかよ》くなるのに役立《やくだ》つ',
    fight: '殴《なぐ》る、斬《き》る', gun: '銃《じゅう》を撃《う》つ', dodge: '攻撃《こうげき》を避《さ》ける', climb: '棚《たな》や、流《なが》れの速《はや》い川《かわ》を越《こ》える', mech: '時計《とけい》などの機械《きかい》を直《なお》す',
  };

  SK.create = (root) => new Promise((resolve) => {
    const pc = { name: '', kana: '', job: null, stats: {}, skills: null, anchor: null, items: [] };
    let reroll = 3, busy = false;
    const frame = (i, title, lead) => {
      root.className = 'create';
      root.innerHTML = `<ol class="steps">${STEPS.map((s, j) => `<li class="${j === i ? 'on' : j < i ? 'done' : ''}">${R(s)}</li>`).join('')}</ol><h1>${R(title)}</h1><p class="lead">${R(lead)}</p><div id="body"></div><footer id="foot"></footer>`;
      scrollTo(0, 0);
      return [$('#body', root), $('#foot', root)];
    };
    const face = (n, v) => `<span class="die d${n}"><b>${v}</b></span>`;
    const back = (foot, fn) => { const b = el('button', 'back', R('戻《もど》る')); b.onclick = fn; foot.prepend(b); };
    const throwDice = (r, label, o) => SK.cutin({ kind: 'sum', label, sides: r.sides, dice: r.dice, plus: r.plus, total: r.total }, { pc: pc.look ? pc : null, ...o });
    const next = (foot, text, fn) => { const b = el('button', 'main', R(text)); b.onclick = fn; foot.append(b); return b; };

    const stats = () => {
      const [body, foot] = frame(0, 'ダイスを振《ふ》って、能力値《のうりょくち》を決《き》める', '出《で》た目《め》の合計《ごうけい》を五倍《ごばい》した数《かず》が、そのまま能力値《のうりょくち》になります。振《ふ》り直《なお》しは、全部《ぜんぶ》で三回《さんかい》まで。');
      const rows = {};
      body.className = 'rolls';
      const info = el('p', 'info'); const all = el('button', '', R('残《のこ》りをまとめて振《ふ》る')); const go = next(foot, '次《つぎ》へ進《すす》む', () => { pc.skills = null; who(); });
      foot.prepend(info, all);
      const sync = () => {
        const n = Object.keys(pc.stats).length, full = n === 9;
        info.innerHTML = R(`振《ふ》り直《なお》し：残《のこ》り${reroll}回《かい》`) + (full ? `　${R('合計《ごうけい》')} ${Object.values(pc.stats).reduce((a, b) => a + b, 0)}` : '');
        all.hidden = full; go.disabled = !full || busy;
        for (const k in rows) { const b = $('button', rows[k]), has = k in pc.stats; b.innerHTML = R(has ? '振《ふ》り直《なお》す' : '振《ふ》る'); b.disabled = busy || (has && reroll < 1); b.classList.toggle('main', !has); }
      };
      const roll = async (k, all) => {
        const r = SK.rollExpr(SK.STATS[k][1]), row = rows[k];
        $('output', row).textContent = '…';
        await throwDice(r, SK.STATS[k][0], { auto: true, fast: all || SK.opt.fast, note: `${r.dice.join(' ＋ ')}${r.plus ? ` ＋ ${r.plus}` : ''}　→　${SK.STATS[k][0]} ${r.total * 5}` });
        $('.dice', row).innerHTML = r.dice.map((v) => face(6, v)).join('');
        pc.stats[k] = r.total * 5; $('output', row).textContent = pc.stats[k];
      };
      for (const [k, v] of Object.entries(SK.STATS)) {
        const row = rows[k] = el('div', 'stat', `<div class="nm"><b>${R(v[0])}</b><small>${R(DESC[k])}</small></div><span class="ex">(${v[1]})×5</span><span class="dice">${face(6, '?').repeat(+v[1][0])}</span><output>${pc.stats[k] ?? '―'}</output><button></button>`);
        $('button', row).onclick = async () => { if (busy) return; busy = true; if (k in pc.stats) reroll--; sync(); await roll(k); busy = false; sync(); };
        body.append(row);
      }
      all.onclick = async () => { if (busy) return; busy = true; sync(); for (const k in rows) if (!(k in pc.stats)) await roll(k, true); busy = false; sync(); };
      sync();
    };

    const who = () => {
      const [body, foot] = frame(1, 'あなたは、何者《なにもの》ですか', '職業《しょくぎょう》によって、得意《とくい》な技能《ぎのう》と、物語《ものがたり》への入《い》り口《ぐち》が変《か》わります。');
      if (!pc.name) [pc.name, pc.kana] = SK.pick(SK.NAMES);
      body.innerHTML = `<div class="name"><label>${R('名前《なまえ》')}<input id="nm" maxlength="16" autocomplete="off"></label><label>ふりがな<input id="kn" maxlength="16" autocomplete="off"></label><button id="rnd">${R('別《べつ》の名前《なまえ》にする')}</button></div>
        <div class="jobs">${Object.entries(SK.JOBS).map(([k, j]) => `<button data-j="${k}" class="job-card"><b>${R(j.n)}</b><span>${R(j.d)}</span><small>${j.sk.map((x) => R(SK.SKILLS[x][0])).join('・')}</small></button>`).join('')}</div>`;
      const nm = $('#nm', body), kn = $('#kn', body), msg = el('p', 'info');
      const fill = () => { nm.value = pc.name; kn.value = pc.kana; };
      fill(); foot.append(msg); back(foot, () => { pc.name = SK.cleanInput(nm.value); pc.kana = SK.cleanInput(kn.value); stats(); });
      const go = next(foot, '次《つぎ》へ進《すす》む', () => {
        pc.name = SK.cleanInput(nm.value); pc.kana = SK.cleanInput(kn.value);
        if (!pc.name) { msg.innerHTML = R('名前《なまえ》を入力《にゅうりょく》してください。'); return nm.focus(); }
        if (SK.naked(pc.name).length && !pc.kana) { msg.innerHTML = R('漢字《かんじ》の名前《なまえ》には、ふりがなも入力《にゅうりょく》してください。'); return kn.focus(); }
        looks();
      });
      $('#rnd', body).onclick = () => { [pc.name, pc.kana] = SK.pick(SK.NAMES.filter((n) => n[0] !== nm.value)); fill(); };
      const sync = () => { body.querySelectorAll('[data-j]').forEach((b) => { b.classList.toggle('on', b.dataset.j === pc.job); b.setAttribute('aria-pressed', b.dataset.j === pc.job); }); go.disabled = !pc.job; };
      body.querySelectorAll('[data-j]').forEach((b) => (b.onclick = () => { if (pc.job !== b.dataset.j) { pc.job = b.dataset.j; pc.skills = null; pc.look = null; } sync(); }));
      sync();
    };

    // 肖像を作る。部品はいつでも選び直せて、判定の結果で表情が変わる
    const looks = () => {
      const [body, foot] = frame(2, 'あなたの、すがたを決《き》める', '選《えら》んだ姿《すがた》は、探索者《たんさくしゃ》シートと、ダイスを振《ふ》る場面《ばめん》に出《で》てきます。有利《ゆうり》・不利《ふり》はありません。');
      if (!pc.look) pc.look = SK.jobLook(pc.job);
      body.className = 'looks';
      body.innerHTML = `<div class="mirror"><div id="face"></div><div class="moods"></div><button id="rndl">${R('おまかせで作《つく》る')}</button></div><div class="parts"></div>`;
      const parts = $('.parts', body);
      const draw = () => {
        $('#face', body).innerHTML = SK.avatar(pc.look);
        $('.moods', body).innerHTML = [['crit', '大成功《だいせいこう》'], ['ng', '失敗《しっぱい》'], ['fumble', '致命的失敗《ちめいてきしっぱい》']].map(([m, t]) => `<figure>${SK.avatar(pc.look, { mood: m })}<figcaption>${R(t)}</figcaption></figure>`).join('');
        parts.querySelectorAll('[data-p]').forEach((b) => { const on = pc.look[b.dataset.p] === +b.dataset.i; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      };
      for (const [k, [name, list, color]] of Object.entries(SK.LOOK)) {
        parts.append(el('fieldset', '', `<legend>${R(name)}</legend>${list.map((x, i) => (color ? `<button class="sw" data-p="${k}" data-i="${i}" style="--c:${x}" aria-label="${SK.kana(name)} ${i + 1}"></button>` : `<button class="ch" data-p="${k}" data-i="${i}">${R(x)}</button>`)).join('')}`));
      }
      parts.onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) { pc.look[b.dataset.p] = +b.dataset.i; draw(); } };
      $('#rndl', body).onclick = () => { pc.look = SK.randomLook(); draw(); };
      back(foot, who); next(foot, '次《つぎ》へ進《すす》む', skills); draw();
    };

    const skills = () => {
      const [body, foot] = frame(3, '技能《ぎのう》に、点数《てんすう》を割《わ》り振《ふ》る', '職業技能《しょくぎょうぎのう》は八十《はちじゅう》、それ以外《いがい》は六十《ろくじゅう》まで伸《の》ばせます。迷《まよ》ったら「おまかせ」でどうぞ。');
      const base = SK.baseSkills(pc.stats), job = SK.JOBS[pc.job].sk, isJob = (k) => job.includes(k);
      const maxA = pc.stats.edu * 4, maxB = pc.stats.int * 2;
      pc.skills = pc.skills || { ...base };
      const spent = (j) => Object.keys(base).filter((k) => isJob(k) === j).reduce((a, k) => a + pc.skills[k] - base[k], 0);
      const info = el('p', 'info'), auto = el('button', '', 'おまかせ'), zero = el('button', '', R('最初《さいしょ》に戻《もど》す'));
      foot.append(info, auto, zero); back(foot, looks); next(foot, '次《つぎ》へ進《すす》む', () => {
        const a = maxA - spent(true), b = maxB - spent(false);
        if (a < 5 && b < 5) return gear();
        const d = SK.dialog(`<h2>${R('点数《てんすう》が残《のこ》っています')}</h2><p>${R(`職業点《しょくぎょうてん》 ${a}　興味点《きょうみてん》 ${b}`)}</p>`), form = $('form', d);
        const fill = el('button', 'main', R('残《のこ》りをおまかせで振《ふ》る')), go = el('button', '', R('このまま進《すす》む')); fill.type = go.type = 'button';
        fill.onclick = () => { d.close(); pc.skills = SK.autoSkills(pc, pc.skills); gear(); }; go.onclick = () => { d.close(); gear(); };
        $('button', form).className = ''; $('button', form).innerHTML = R('戻《もど》って決《き》める'); form.prepend(fill, ' ', go, ' ');
      });
      const draw = () => {
        const a = maxA - spent(true), b = maxB - spent(false);
        info.innerHTML = R(`職業点《しょくぎょうてん》 残《のこ》り${a}　興味点《きょうみてん》 残《のこ》り${b}`);
        const keys = [...job, ...Object.keys(base).filter((k) => !isJob(k) && k !== 'myth')];
        body.className = 'alloc'; body.innerHTML = '';
        for (const k of keys) {
          const left = isJob(k) ? a : b, cap = isJob(k) ? 80 : 60;
          const row = el('div', 'al' + (isJob(k) ? ' own' : ''), `<span>${R(SK.SKILLS[k][0])}<small>${R(SKDESC[k])}</small></span><button aria-label="へらす">−</button><output>${pc.skills[k]}</output><button aria-label="ふやす">＋</button><button aria-label="おおきく ふやす">＋20</button>`);
          const [m, p, q] = row.querySelectorAll('button');
          m.disabled = pc.skills[k] - 5 < base[k]; p.disabled = left < 5 || pc.skills[k] + 5 > cap;
          const set = (n, i) => { pc.skills[k] += n; draw(); const f = body.children[keys.indexOf(k)].querySelectorAll('button')[i]; if (!f.disabled) f.focus(); };
          m.onclick = () => set(-5, 0); p.onclick = () => set(5, 1); const big = Math.min(20, left, cap - pc.skills[k]); q.disabled = big < 5; q.onclick = () => set(big - (big % 5), 2); body.append(row);
        }
      };
      auto.onclick = () => { pc.skills = SK.autoSkills(pc); draw(); };
      zero.onclick = () => { pc.skills = { ...base }; draw(); };
      draw();
    };

    const gear = () => {
      const [body, foot] = frame(4, '鞄《かばん》の中身《なかみ》と、心《こころ》のよりどころ', '最後《さいご》に八面《はちめん》ダイスを二回《にかい》。何《なに》を持《も》ち、何《なに》を支《ささ》えに生《い》きてきた人《ひと》なのかが決《き》まります。');
      body.className = 'gear';
      const go = next(foot, 'この探索者《たんさくしゃ》で、席《せき》につく', () => { SK.finishPc(pc); resolve(pc); });
      if (!pc.anchor && !pc.items.length) back(foot, skills);
      const sheet = el('div', 'paper');
      const sync = () => { go.disabled = !pc.anchor || !pc.items.length; if (!go.disabled) { const p = SK.finishPc(JSON.parse(JSON.stringify(pc))); sheet.innerHTML = SK.sheetHTML(p) + `<h3>${R('持《も》ち物《もの》')}</h3><p>${p.items.map((i) => R(SK.ITEMS[i][0])).join('、')}</p><h3>${R('心《こころ》のよりどころ')}</h3><p>${R(p.anchor)}</p>`; body.append(sheet); } };
      const card = (title, fn) => {
        const c = el('div', 'gc', `<h3>${R(title)}</h3><span class="dice"><span class="die d8"><b>?</b></span></span><p></p>`), b = el('button', 'main', R('振《ふ》る')); c.append(b); body.append(c);
        b.onclick = async () => { b.remove(); const bk = $('.back', foot); if (bk) bk.remove(); const v = SK.d(8); await throwDice({ sides: 8, dice: [v], plus: 0, total: v }, title, { auto: true, fast: SK.opt.fast }); $('.dice', c).innerHTML = face(8, v); $('p', c).innerHTML = R(fn(v - 1)); sync(); };
      };
      card('鞄《かばん》に入《はい》っていたもの', (i) => { const it = SK.POSSESSIONS[i]; pc.items = [it]; return `${SK.ITEMS[it][0]} ― ${SK.ITEMS[it][1]}`; });
      card('心《こころ》のよりどころ', (i) => (pc.anchor = SK.ANCHORS[i]));
      sync();
    };
    stats();
  });
})();
