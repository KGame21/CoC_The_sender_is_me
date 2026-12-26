// 画面。Game から呼ばれる io（文章・選択・ダイス・挿絵・書き物）の実装
(function () {
  const SK = (globalThis.SK = globalThis.SK || {});
  const $ = (s, r = document) => r.querySelector(s);
  const R = SK.ruby;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(SK.GAME.key + '.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(SK.GAME.key + '.' + k, JSON.stringify(v)); } catch { /* 保存できない環境でも遊べるようにする */ } },
    del(k) { try { localStorage.removeItem(SK.GAME.key + '.' + k); } catch { /* 同上 */ } },
  };
  const opt = Object.assign({ bgm: 0.5, se: 0.6, speak: true, vvol: 0.9, vrate: 1, voiceURI: '', fs: 23, font: 'go', flow: false, auto: false, fast: false, glitch: true, motion: true }, store.get('opt', {}));
  const applyOpt = () => {
    const d = document.documentElement; d.style.setProperty('--fs', opt.fs + 'px'); d.dataset.font = opt.font; d.dataset.motion = opt.motion ? 'on' : 'auto';
    SK.audio.volume(opt.bgm, opt.se); store.set('opt', opt);
  };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  Object.assign(SK, { $, el, store, opt, applyOpt, sleep });
  const r10 = (n) => Math.floor(Math.random() * n);

  // ---- 探索者シート ----
  const bar = (label, v, max, cls) => `<div class="bar ${cls}"><span>${R(label)}</span><i><em style="width:${Math.max(0, Math.min(100, (v / max) * 100))}%"></em></i><b>${Math.max(0, v)}<small>/${max}</small></b></div>`;
  SK.sheetHTML = (pc, s) => `
    <div class="idcard">${SK.avatar(pc.look, { san: pc.san / Math.max(1, pc.san0) })}<div><h2>${R(SK.nameRuby(pc))}</h2><p class="job">${R(SK.JOBS[pc.job].n)}</p></div></div>
    ${bar('耐久力《たいきゅうりょく》', pc.hp, pc.maxhp, 'hp')}${bar('正気度《しょうきど》', pc.san, pc.san0, 'san')}${s ? bar(SK.GAME.res, Math.min(10, s.res), 10, 'res') : ''}${bar('幸運《こううん》', pc.luck, 99, 'luck')}
    ${s && s.fore != null ? `<p class="fore">${R(`先触《さきぶ》れ：次《つぎ》の出目《でめ》は <b>${s.fore}</b>`).replace('&lt;b&gt;', '<b>').replace('&lt;/b&gt;', '</b>')}</p>` : ''}
    ${s && s.cond.length ? `<ul class="cond">${s.cond.map((c) => `<li><b>${R(c.n)}</b> ${R(c.d)}</li>`).join('')}</ul>` : ''}
    <dl class="stats">${Object.entries(SK.STATS).filter(([k]) => k !== 'luck').map(([k, v]) => `<div><dt>${R(v[0])}</dt><dd>${pc.stats[k]}</dd></div>`).join('')}</dl>
    <h3>${R('技能《ぎのう》')}</h3><dl class="skills">${Object.entries(SK.SKILLS).map(([k, v]) => `<div class="${SK.JOBS[pc.job].sk.includes(k) ? 'own' : ''}"><dt>${R(v[0])}</dt><dd>${pc.skills[k]}</dd></div>`).join('')}</dl>`;

  // ---- 卓 ----
  // 画面の下に「いま読む文章」だけを大きく出し、過去の文章はログで読み返す
  SK.table = (root, hist = []) => {
    root.className = 'table';
    root.innerHTML = `
      <nav id="rail" aria-label="もちものと かきもの"></nav>
      <section class="stage"><div id="art"></div><div id="time"></div><div id="mini"></div>
        <div class="tools"><button id="blog">${R('ログ')}</button><button id="bspk" aria-pressed="false"></button><button id="bflow" aria-pressed="false"></button><button id="bopt">${R('設定《せってい》')}</button><button id="bsheet">${R('探索者《たんさくしゃ》')}</button></div>
        <div id="panel"><section id="msg" tabindex="0" aria-live="polite" aria-label="ものがたり"></section><section id="act"></section></div></section>
      <aside id="side"><nav role="tablist"><button data-t="pc" class="on">${R('探索者《たんさくしゃ》')}</button><button data-t="note">${R('手帳《てちょう》')}<sup id="nn"></sup></button><button id="bclose">${R('閉《と》じる')}</button></nav><div id="pane"></div></aside>`;
    const msg = $('#msg', root), act = $('#act', root), side = $('#side', root), rail = $('#rail', root), stage = $('.stage', root);
    let page = 0, game = null, tab = 'pc', gate = false, stale = true, nextArt = null, curArt = null, nextMood = null, wake = null, readClues = 0;

    // ---- 左の持ち物欄 ----
    const seen = (id) => { const s = game.s; s.seen = s.seen || []; if (!s.seen.includes(id)) s.seen.push(id); };
    const itemCard = (icon, name, desc) => SK.dialog(`<div class="itemcard">${SK.icon(icon)}<div><h2>${R(name)}</h2><p>${R(desc)}</p></div></div>`);
    const showTab = (t) => { tab = t; side.classList.add('open'); side.scrollTop = 0; drawSide(); };
    const CAP = { ...SK.GAME.caps, gun: 'じゅう', rope: 'なわ', tools: 'こうぐ', charm: 'おまもり', knife: 'ナイフ', brandy: 'おさけ' };
    const drawRail = () => {
      const s = game.s, pc = s.pc, old = s.seen || [];
      rail.innerHTML = '';
      const add = (key, icon, name, fn, mark, cap) => {
        const b = el('button', 'ri' + (mark ? ' new' : ''), `${SK.icon(icon)}<small>${cap}</small><span class="tip">${R(name)}</span>`); b.dataset.d = key.replace(/^(doc|it):/, '');
        b.setAttribute('aria-label', SK.kana(name) + (mark ? '（あたらしい）' : '')); b.onclick = () => { seen(key); fn(); drawRail(); }; rail.append(b);
      };
      add('note', 'note', '手帳《てちょう》', () => showTab('note'), s.clues.length > readClues, 'てちょう');
      (s.docs || []).forEach((d) => { const [t, , kind] = SK.docHTML(d.id, d.v, s); add('doc:' + d.id, kind, t, () => SK.openDoc(d.id, d.v, s), !old.includes('doc:' + d.id), CAP[d.id]); });
      rail.append(el('hr'));
      pc.items.forEach((i) => add('it:' + i, i, SK.ITEMS[i][0], () => itemCard(i, SK.ITEMS[i][0], i === 'gun' ? `残《のこ》り${pc.ammo}発《ぱつ》。大《おお》きな音《おと》がする。` : SK.ITEMS[i][1]), !old.includes('it:' + i), CAP[i]));
      add('anchor', 'anchor', '心《こころ》のよりどころ', () => itemCard('anchor', '心《こころ》のよりどころ', pc.anchor + (s.anchorUsed ? '（もう思《おも》い返《かえ》した）' : '。正気度《しょうきど》が減《へ》ったとき、一度《いちど》だけ思《おも》い返《かえ》せる。')), false, 'こころ');
    };
    const drawSide = () => {
      if (!game) return;
      const s = game.s, pc = s.pc;
      side.querySelectorAll('[data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === tab));
      if (tab === 'note' && (side.classList.contains('open') || innerWidth > 900)) readClues = s.clues.length;
      $('#nn', side).textContent = s.clues.length > readClues ? '●' : '';
      $('#pane', side).innerHTML = tab === 'pc' ? SK.sheetHTML(pc, s)
        : s.clues.length ? s.clues.slice().reverse().map((c) => { const [h, b] = SK.CLUES[c](s); return `<article><h3>${R(h)}</h3><p>${R(b).replace(/\n/g, '<br>')}</p></article>`; }).join('') : `<p>${R('まだ、何《なに》も書《か》かれていない。')}</p>`;
      $('#mini', root).innerHTML = R(`耐久《たいきゅう》 ${Math.max(0, pc.hp)}　正気《しょうき》 ${pc.san}　${SK.GAME.res} ${Math.min(10, s.res)}`);
      root.style.setProperty('--dread', Math.min(1, (s.res / 10) * 0.6 + (1 - pc.san / Math.max(1, pc.san0)) * 0.5));
      drawRail();
    };
    side.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { tab = b.dataset.t; drawSide(); }));
    $('#bsheet', root).onclick = () => showTab('pc');
    $('#bclose', root).onclick = () => side.classList.remove('open');
    $('#bopt', root).onclick = () => SK.options(true);

    // ---- 文章 ----
    const speaker = (h) => (h.k === 'gm' ? 'gm_' + h.g : h.k === 'npc' ? h.w : h.k === 'you' ? 'me' : 'n');
    const paint = (h) => {
      const p = el('div', 'p ' + h.k + (h.odd ? ' odd' : '')), body = R(h.t).replace(/\n/g, '<br>');
      if (h.k === 'gm') p.innerHTML = `<span class="tag">GM ${R(h.n)}</span><p>${body}</p>`;
      else if (h.k === 'npc') p.innerHTML = `<div class="face">${SK.portrait(h.w)}</div><div><span class="tag">${R(SK.NPCS[h.w].n)}</span><p>「${body}」</p></div>`;
      else if (h.k === 'you') p.innerHTML = `<div class="face">${SK.avatar(game.pc.look, { san: game.pc.san / Math.max(1, game.pc.san0) })}</div><div><span class="tag">${R(SK.nameRuby(game.pc))}</span><p>${body}</p></div>`;
      else if (h.k === 'doc') p.innerHTML = `${SK.icon(h.w)}<div><span class="tag">${R(h.n)}</span><p>${body}</p></div>`;
      else p.innerHTML = `${h.k === 'sys' && h.w ? SK.icon(h.w) : ''}<p>${body}</p>`;
      return p;
    };
    const note = (h) => { hist.push(h); if (hist.length > 700) hist.splice(0, hist.length - 700); return h; };
    const openLog = () => {
      if ($('#dlg').open) return;
      const d = SK.dialog(`<h2>${R('これまでの物語《ものがたり》')}</h2><div class="loglist" tabindex="0"></div>`), list = $('.loglist', d);
      d.classList.add('logdlg');
      if (!hist.length) list.innerHTML = `<p>${R('まだ、何《なに》もありません。')}</p>`;
      hist.forEach((h) => {
        const p = paint(h);
        if (SK.speak.ok() && ['n', 'gm', 'npc', 'doc'].includes(h.k)) { const b = el('button', 'say', '♪'); b.setAttribute('aria-label', 'ここを よみあげる'); b.onclick = () => { SK.speak.stop(); SK.speak.say(h.t, speaker(h), true); }; p.append(b); }
        list.append(p);
      });
      list.scrollTop = list.scrollHeight; list.focus({ preventScroll: true });
    };
    $('#blog', root).onclick = openLog;
    const toggles = () => {
      if (!$('#bspk', root)) return;
      const set = (id, k, t) => { const b = $(id, root); b.innerHTML = R(t) + `<i>${R(opt[k] ? '入《いり》' : '切《きり》')}</i>`; b.classList.toggle('on', opt[k]); b.setAttribute('aria-pressed', opt[k]); };
      set('#bspk', 'speak', '読《よ》み上《あ》げ'); set('#bflow', 'flow', '自動《じどう》'); $('#bspk', root).hidden = !SK.speak.ok();
    };
    SK.reflow = () => wake && wake.auto && wake.auto();
    // 道具ボタンを押したあと、Space や Enter でまた押されないように「つづける」へ戻す
    const refocus = () => { const b = $('.next', root); if (b) b.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); };
    ['#bspk', '#bflow'].forEach((id) => $(id, root).addEventListener('click', refocus));
    ['#dlg', '#doc'].forEach((id) => { $(id).onclose = () => setTimeout(() => { if (root.contains(msg) && !document.querySelector('dialog[open],.cutin')) refocus(); }); });
    SK.toggles = toggles; toggles(); setTimeout(toggles, 1200); // 声の一覧は少し遅れて届く
    let last = null;
    $('#bspk', root).onclick = () => { opt.speak = !opt.speak; applyOpt(); toggles(); if (opt.speak && last) SK.speak.say(last.t, speaker(last)); else SK.speak.stop(); };
    $('#bflow', root).onclick = () => { opt.flow = !opt.flow; applyOpt(); toggles(); if (wake && wake.auto) wake.auto(); };

    const flushArt = () => {
      if (nextArt && nextArt !== curArt) { curArt = nextArt; const a = $('#art', root), n = el('div', 'pic', SK.scene(curArt)); a.append(n); setTimeout(() => { while (a.children.length > 1) a.firstChild.remove(); }, 1300); }
      if (nextMood) { SK.audio.music(nextMood); nextMood = null; }
    };
    // いちばん新しい段落が必ず見えるようにする
    const reveal = () => { const p = msg.lastElementChild; if (!p) return; const top = p.offsetTop - msg.offsetTop - 12, bottom = p.offsetTop - msg.offsetTop + p.offsetHeight + 12 - msg.clientHeight; msg.scrollTop = Math.min(top, Math.max(0, bottom)); };
    if (globalThis.ResizeObserver) new ResizeObserver(reveal).observe(msg);

    // つづける：ボタン・Enter・Space・画面のクリックのいずれか
    const cont = () => new Promise((res) => {
      act.innerHTML = '';
      const b = el('button', 'next', 'つづける'), born = performance.now(); let timer = null, over = false; act.append(b);
      const done = () => { if (over || performance.now() - born < 160) return; over = true; clearTimeout(timer); b.remove(); stage.removeEventListener('click', clk); wake = null; SK.audio.start(); res(); };
      const clk = (e) => { if (!e.target.closest('button,a,input') && !String(getSelection())) done(); };
      const reading = () => document.querySelector('dialog[open]') || (side.classList.contains('open') && innerWidth <= 900);
      const wait = () => { timer = setTimeout(() => (reading() ? wait() : auto()), 400); }; // 閉じたら、読む時間をもう一度とる
      const auto = async () => {
        clearTimeout(timer); if (!opt.flow || over) return;
        const len = Math.max(12, SK.speak.text([...msg.querySelectorAll('p')].map((p) => { const c = p.cloneNode(true); c.querySelectorAll('rt').forEach((x) => x.remove()); return c.textContent; }).join('')).length); await SK.speak.done();
        if (over || !opt.flow) return;
        clearTimeout(timer); if (reading()) return wait();
        const go = () => { if (over || !opt.flow) return; if (reading()) wait(); else done(); };
        timer = setTimeout(go, opt.speak && SK.speak.ok() && !SK.speak.silent() ? 900 : 1500 + len * 105);
      };
      b.onclick = done; stage.addEventListener('click', clk); wake = done; wake.auto = auto; b.focus({ preventScroll: true }); auto();
    });
    SK.wake = () => wake && wake();
    const settle = async () => { if (gate) await cont(); gate = false; };

    // 正気を失うほど、ふりがなが別のことを囁く（数秒で元に戻る。設定で切れる）
    const glitch = (p) => {
      if (!opt.glitch || !game) return;
      const s = game.s, x = s.res * 3 + (1 - s.pc.san / Math.max(1, s.pc.san0)) * 45;
      if (s.res < 4 && x < 22) return;
      if (Math.random() * 100 > x) return;
      const rts = [...p.querySelectorAll('rt')]; if (!rts.length) return;
      const t = rts[r10(rts.length)], keep = t.textContent;
      t.textContent = SK.pick(SK.GAME.whisper); t.classList.add('whisper');
      setTimeout(() => { t.textContent = keep; t.classList.remove('whisper'); }, 4500);
    };

    const io = {
      attach(g) { game = g; g.s.docs = g.s.docs || []; readClues = g.s.clues.length; drawSide(); },
      async para(kind, text, who) {
        const main = ['n', 'gm', 'npc', 'time'].includes(kind), len = SK.plain(text).length;
        // 短い地の文が続くときは一枚にまとめて、めくる回数を減らす（「――」で始まる間は残す）
        const join = kind === 'n' && gate && page > 0 && page + len <= 70 && !/^――/.test(text) && (!nextArt || nextArt === curArt);
        if (main && !join) page = kind === 'n' && !/^――/.test(text) ? len : 0; else if (join) page += len;
        if (!main) page = 0;
        if (main && gate && !join) { await cont(); stale = true; }
        if (main) { gate = true; flushArt(); }
        act.innerHTML = '';
        if (stale) { msg.innerHTML = ''; stale = false; SK.speak.stop(); }
        if (kind === 'time') $('#time', root).innerHTML = R(text);
        if (kind === 'sys' && who) SK.audio.item();
        const h = note({ k: kind, t: text, w: who, g: game.s.gm, n: kind === 'gm' ? (opt.glitch && game.s.f.gmname) || game.s.ghost || SK.GMS[game.s.gm].n : undefined }), p = paint(h);
        msg.append(p); reveal(); glitch(p);
        if (main || kind === 'you') { last = h; SK.speak.say(text, speaker(h)); }
      },
      choose(opts, { free, fore, anchor }) {
        gate = false; flushArt();
        return new Promise((res) => {
          act.innerHTML = '';
          const born = performance.now();
          const done = (v) => {
            if (performance.now() - born < 160) return;
            document.removeEventListener('keydown', key); act.innerHTML = ''; stale = true; SK.audio.start();
            if (typeof v === 'number') note({ k: 'pick', t: opts[v].t }); res(v);
          };
          const mod = (o) => Math.max(-2, Math.min(2, (o.bonus || 0) + game.mods(o.k)));
          const list = el('div', 'opts' + (opts.length > 5 ? ' many' : ''));
          opts.forEach((o, i) => {
            const b = el('button', 'opt', `<span class="no">${i + 1}</span><span class="tx">${R(o.t)}</span>` + (o.k ? `<span class="sk">${R(SK.label(o.k))} ${SK.odds(game.chance(o.k, o.diff || 1), mod(o))}<small>%</small>${mod(o) > 0 ? `<span class="fx-b">${R('有利《ゆうり》')}</span>` : mod(o) < 0 ? `<span class="fx-m">${R('不利《ふり》')}</span>` : ''}${o.k === 'psych' ? `<small class="hid">${R('GMが振《ふ》る')}</small>` : ''}</span>` : ''));
            b.onclick = () => done(i); list.append(b);
          });
          act.append(list);
          if (free || fore || anchor) {
            const row = el('form', 'free');
            if (free) {
              row.innerHTML = `<input maxlength="60" placeholder="じゆうに せんげんする（れい：あたりを しらべる）" aria-label="じゆうせんげん" autocomplete="off"><button>${R('宣言《せんげん》')}</button>`;
              row.onsubmit = (e) => { e.preventDefault(); const v = $('input', row).value.trim(); if (v) done({ text: v }); };
            }
            const ex = (h, v, tip) => { const b = el('button', 'ex', R(h)); b.type = 'button'; b.title = tip; b.onclick = () => done(v); row.append(b); };
            if (fore) ex('先触《さきぶ》れを聞《き》く', { fore: true }, 'つぎの ひゃくめんダイスの でめを しる（' + SK.kana(SK.GAME.res) + ' +1）');
            if (anchor) ex('よりどころを思《おも》う', { anchor: true }, 'しょうきどを かいふく（いちどだけ）');
            act.append(row);
          }
          const key = (e) => { if (e.target.tagName === 'INPUT' || document.querySelector('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; const n = +e.key; if (n >= 1 && n <= opts.length) { e.preventDefault(); done(n - 1); } };
          document.addEventListener('keydown', key); act.scrollTop = 0; requestAnimationFrame(reveal);
        });
      },
      async roll(r) {
        const keep = !gate && !stale; // まだ読まれていない結果の行は、次の結果と一緒に残す
        await settle(); flushArt(); act.innerHTML = ''; SK.speak.stop(); stale = !keep;
        await SK.cutin(r, { auto: opt.auto, fast: opt.fast, pc: game.pc });
      },
      async doc(id, v, keep) {
        const unread = !gate && !stale;
        await settle(); flushArt(); act.innerHTML = '';
        const [t, b, kind] = SK.docHTML(id, v, game.s);
        if (keep) { seen('doc:' + id); drawRail(); }
        note({ k: 'doc', t: b, n: t, w: kind }); await SK.openDoc(id, v, game.s); stale = !unread;
        if (keep) await io.para('sys', `【書《か》き物《もの》】「${t}」を持《も》ち物《もの》に加《くわ》えた。左《ひだり》のアイコンから、いつでも読《よ》み返《かえ》せる。`, kind);
      },
      art(id) { nextArt = id; nextMood = SK.TRACK_OF[id]; },
      mood(t) { nextMood = t; },
      secret() { SK.audio.far(); },
      bell() { SK.audio.bell(); },
      // 画面の異変。読み返すログの一部が、あとから書き換わる（設定で切れる。数字と頁の記録には決して手を付けない）
      haunt(kind, data) {
        if (!opt.glitch) return;
        if (kind === 'log') { const h = hist.find((x) => x.t === data.find); if (h) { h.t = data.to; h.odd = true; } }
        if (kind === 'picks') hist.filter((x) => x.k === 'pick').slice(-4).forEach((x) => { x.t = data; x.odd = true; });
      },
      update: drawSide,
      save(s) { store.set('save', s); store.set('log', hist); },
      finish: async () => { await settle(); SK.speak.stop(); },
    };
    SK.openLog = openLog;
    return io;
  };

  // ---- 設定・説明 ----
  const dlg = () => $('#dlg');
  SK.dialog = (html) => { const d = dlg(); d.className = ''; d.innerHTML = html + `<form method="dialog"><button class="main">${R('閉《と》じる')}</button></form>`; if (!d.open) d.showModal(); d.scrollTop = 0; return d; };
  SK.options = (inGame) => {
    const chk = (k, t) => `<label class="ck"><input type="checkbox" data-k="${k}" ${opt[k] ? 'checked' : ''}><span>${R(t)}</span></label>`;
    const rng = (k, t, a, b, c) => `<label class="rg"><span>${R(t)}</span><input type="range" min="${a}" max="${b}" step="${c}" data-k="${k}" value="${opt[k]}"></label>`;
    const vs = SK.speak.voices();
    const d = SK.dialog(`<h2>${R('設定《せってい》')}</h2>
      <h3>${R('文字《もじ》')}</h3>${rng('fs', '文字《もじ》の大《おお》きさ', 17, 34, 1)}
      <label class="rg"><span>${R('書体《しょたい》')}</span><select data-k="font"><option value="go" ${opt.font === 'go' ? 'selected' : ''}>ゴシック（くっきり）</option><option value="min" ${opt.font === 'min' ? 'selected' : ''}>みんちょう（ふんいき）</option></select></label>
      <p class="sample">${R(SK.GAME.sample[0])}</p>
      <h3>${R('音《おと》')}</h3>${rng('bgm', '音楽《おんがく》', 0, 1, 0.05)}${rng('se', '効果音《こうかおん》', 0, 1, 0.05)}
      <h3>${R('読《よ》み上《あ》げ')}</h3>${vs.length ? `${chk('speak', '文章《ぶんしょう》を声《こえ》で読《よ》み上《あ》げる')}${rng('vvol', '声《こえ》の大《おお》きさ', 0, 1, 0.05)}${rng('vrate', '読《よ》む速《はや》さ', 0.6, 1.8, 0.1)}
      <label class="rg"><span>${R('声《こえ》')}</span><select data-k="voiceURI"><option value="">じどう（たんまつの こえ）</option>${vs.map((v) => `<option value="${SK.esc(v.voiceURI)}" ${v.voiceURI === opt.voiceURI ? 'selected' : ''}>${SK.esc(v.name)}${v.localService ? '' : '（つうしん）'}</option>`).join('')}</select></label>
      <p class="note">${R('「つうしん」と付《つ》いた声《こえ》は、読《よ》む文章《ぶんしょう》がブラウザの会社《かいしゃ》へ送《おく》られます。')}</p><button type="button" id="try">${R('声《こえ》をためす')}</button><p class="note" id="nov" hidden>${R('この画面《がめん》では声《こえ》が出《だ》せないようです。Chrome や Edge などのブラウザで開《ひら》いてください。')}</p>` : `<p class="note">${R('この端末《たんまつ》には、日本語《にほんご》の読《よ》み上《あ》げの声《こえ》が見《み》つかりませんでした。')}</p>`}
      <h3>${R('進《すす》みかた')}</h3>${chk('flow', '文章《ぶんしょう》を自動《じどう》で進《すす》める')}${chk('auto', 'ダイスを自動《じどう》で振《ふ》る')}${chk('fast', 'ダイスの演出《えんしゅつ》を短《みじか》くする')}${chk('motion', 'ダイスや手紙《てがみ》を動《うご》かす（切《き》ると、端末《たんまつ》の設定《せってい》に合《あ》わせる）')}${chk('glitch', '画面《がめん》の怪異《かいい》（ふりがなや、ログの文章《ぶんしょう》が、いつのまにか変《か》わる）')}
      ${inGame ? `<p class="note">${R('進行《しんこう》は、場面《ばめん》の変《か》わり目《め》ごとに自動《じどう》で保存《ほぞん》されます。')}</p><button type="button" id="how">${R('遊《あそ》びかた')}</button> <button id="quit">${R('表紙《ひょうし》へ戻《もど》る')}</button>` : ''}`);
    d.querySelectorAll('[data-k]').forEach((i) => (i.oninput = () => { opt[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.type === 'range' ? +i.value : i.value; applyOpt(); if (!opt.speak) SK.speak.stop(); if (SK.toggles) SK.toggles(); if (i.dataset.k === 'flow' && SK.reflow) SK.reflow(); }));
    const t = $('#try', d); if (t) t.onclick = () => { SK.speak.stop(); SK.speak.say(SK.GAME.sample[0], 'n', true); SK.speak.say(SK.GAME.sample[1], Object.keys(SK.NPCS)[0], true); setTimeout(() => { if (SK.speak.silent()) $('#nov', d).hidden = false; }, 700); };
    const hw = $('#how', d); if (hw) hw.onclick = SK.help;
    const q = $('#quit', d); if (q) q.onclick = () => location.reload();
  };
  SK.help = () => SK.dialog(`<h2>${R('遊《あそ》びかた')}</h2><div class="help">
    <p>${R('ゲームマスター（GM）が語《かた》る物語《ものがたり》に、探索者《たんさくしゃ》として参加《さんか》します。')}</p>
    <h3>${R('判定《はんてい》')}</h3><p>${R('百面《ひゃくめん》ダイスを振《ふ》り、技能《ぎのう》の値《あたい》以下《いか》が出《で》れば成功《せいこう》。1は大成功《だいせいこう》、100（目標《もくひょう》が50より低《ひく》いと96以上《いじょう》）は致命的失敗《ちめいてきしっぱい》です。失敗《しっぱい》しても、幸運《こううん》を使《つか》うか、代償《だいしょう》を覚悟《かくご》で振《ふ》り直《なお》せることがあります。')}</p>
    <h3>${R('ボーナスとペナルティ')}</h3><p>${R('ボーナスダイスは、十《じゅう》の位《くらい》を余分《よぶん》に振《ふ》って良《よ》いほうを使《つか》います。ペナルティダイスは悪《わる》いほうです。選択肢《せんたくし》の％は、持《も》ち物《もの》などの分《ぶん》を含《ふく》めた成功率《せいこうりつ》です。「むずかしい」判定《はんてい》では、目標《もくひょう》が半分《はんぶん》になります。')}</p>
    <h3>${R('心理学《しんりがく》')}</h3><p>${R('心理学《しんりがく》だけは、GMがついたての陰《かげ》で振《ふ》ります。出目《でめ》も成否《せいひ》も知《し》らされず、GMの見立《みた》てだけが伝《つた》えられます。見立《みた》ては、間違《まちが》っていることもあります。')}</p>
    <h3>${R('時間《じかん》')}</h3><p>${R(SK.GAME.timeHelp)}</p>
    <h3>${R('正気度《しょうきど》と' + SK.GAME.res + '')}</h3><p>${R('恐《おそ》ろしいものを見《み》るたび、正気度《しょうきど》が減《へ》ります。一度《いちど》に大《おお》きく減《へ》ると、一時的狂気《いちじてききょうき》で一部《いちぶ》の技能《ぎのう》が振《ふ》りにくくなります。' + SK.GAME.res + 'は「向《む》こう」との近《ちか》さ。10に届《とど》くと、よくないことが起《お》こります。')}</p>
    <h3>${R('先触《さきぶ》れ')}</h3><p>${R(SK.GAME.foreHelp)}</p>
    <h3>${R('自由宣言《じゆうせんげん》')}</h3><p>${R('選択肢《せんたくし》のほかに、したいことを言葉《ことば》で書《か》き込《こ》めます。技能《ぎのう》の名前《なまえ》や「ヒント」にも、GMが応《こた》えてくれます。')}</p>
    <h3>${R('持《も》ち物《もの》と手紙《てがみ》')}</h3><p>${R('手《て》に入《い》れた道具《どうぐ》や手紙《てがみ》は、左《ひだり》のアイコンに並《なら》びます。押《お》せば、いつでも見直《みなお》せます。')}</p>
    <h3>${R('操作《そうさ》')}</h3><p>${R('クリック、またはスペース・Enterで進《すす》みます。数字《すうじ》キーで選択肢《せんたくし》を選《えら》べます。「ログ」ボタンかLキーで、これまでの文章《ぶんしょう》を読《よ》み返《かえ》せます。')}</p></div>`);
  document.addEventListener('keydown', (e) => {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName) || document.querySelector('dialog[open],.cutin') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if ((e.key === ' ' || e.key === 'Enter') && SK.wake && e.target.tagName !== 'BUTTON') { e.preventDefault(); SK.wake(); }
    if (e.key.toLowerCase() === 'l' && SK.openLog && document.querySelector('.table')) { e.preventDefault(); SK.openLog(); }
  });
})();
