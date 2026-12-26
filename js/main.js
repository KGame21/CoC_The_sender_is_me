// 表紙・結果画面・全体の流れ
(function () {
  const SK = globalThis.SK, R = SK.ruby, { $, el, store } = SK;
  const root = $('#app');
  const meta = () => Object.assign({ endings: [], lost: [], plays: 0 }, store.get('meta', {}));

  const gallery = () => {
    const m = meta();
    SK.dialog(`<h2>${R('結末《けつまつ》の記録《きろく》')} ${m.endings.length}/${Object.keys(SK.ENDINGS).length}</h2><ul class="ends">${Object.entries(SK.ENDINGS).map(([k, e]) => (m.endings.includes(k) ? `<li><b>${R(e.n)}</b><small>${R(e.kind)}</small></li>` : `<li class="un"><b>？？？</b><small>${R('まだ聞《き》こえない')}</small></li>`)).join('')}</ul>${SK.loreOpen(m) ? '' : `<p class="note">${R('真《しん》の結末《けつまつ》にたどり着《つ》くと、物語《ものがたり》の裏側《うらがわ》を記《しる》した「設定資料《せっていしりょう》」が開《ひら》きます。')}</p>`}${m.lost.length ? `<h3>${R('声《こえ》を預《あず》けた探索者《たんさくしゃ》')}</h3><p>${m.lost.map(R).join('、')}</p>` : ''}`);
  };

  const title = () => {
    const save = store.get('save', null), ok = save && save.v === 1 && save.pc;
    root.className = 'title cover'; SK.audio.music('theme'); SK.speak.stop();
    root.innerHTML = `<div class="pic">${SK.scene('title')}</div><div class="card"><h1>${R(SK.GAME.title)}</h1><p>${R(meta().endings.includes('utsushi') ? SK.GAME.tagline2 : SK.GAME.tagline)}</p><nav></nav>
      <p class="warn">${R(SK.GAME.warn)}</p></div>`;
    // 表紙の絵に触れると、鳴る。続けて押しても音が重なりすぎないように、少し間をあける
    const bell = $('#touch', root); let last = 0;
    const toll = () => {
      const now = Date.now(); if (now - last < 700) return; last = now;
      SK.audio.start(); SK.audio[SK.GAME.touch || 'bell']();
      bell.classList.remove('toll'); bell.getBoundingClientRect(); bell.classList.add('toll');
    };
    if (bell) { bell.closest('svg').removeAttribute('aria-hidden'); bell.onclick = toll; bell.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toll(); } }; }
    const nav = $('nav', root), add = (t, fn, c) => { const b = el('button', c, R(t)); b.onclick = () => { SK.audio.start(); fn(); }; nav.append(b); };
    if (ok) { add('つづきから', () => play(save, store.get('log', [])), 'main'); if (save.pc.look) nav.lastChild.prepend(el('span', 'thumb', SK.avatar(save.pc.look))); }
    add('新《あたら》しい探索者《たんさくしゃ》を作《つく》る', async () => {
      if (ok) {
        const d = SK.dialog(`<h2>${R('途中《とちゅう》の物語《ものがたり》があります')}</h2><p>${R('新《あたら》しく始《はじ》めると、導入《どうにゅう》が始《はじ》まった時点《じてん》で、前《まえ》の記録《きろく》は上書《うわが》きされます。')}</p>`);
        const b = el('button', '', R('それでも新《あたら》しく始《はじ》める')); b.onclick = () => { d.close(); fresh(); }; $('form', d).before(b); return;
      }
      fresh();
    }, ok ? '' : 'main');
    add('遊《あそ》びかた', SK.help); add('結末《けつまつ》の記録《きろく》', gallery); if (SK.loreOpen(meta())) add('設定資料《せっていしりょう》', SK.lore); add('設定《せってい》', () => SK.options(false));
    if (SK.speak.ok()) { const t = () => `読《よ》み上《あ》げ：${SK.opt.speak ? '入《いり》' : '切《きり》'}`; add(t(), () => { SK.opt.speak = !SK.opt.speak; SK.applyOpt(); nav.lastChild.innerHTML = R(t()); if (SK.opt.speak) SK.speak.say(SK.GAME.title); else SK.speak.stop(); }); }
  };
  const fresh = async () => { SK.audio.music('desk'); play(SK.newState(await SK.create(root), meta())); };

  const play = async (state, log = []) => {
    if (!state.pc.look) state.pc.look = SK.jobLook(state.pc.job); // 旧版の記録には肖像がない
    const io = SK.table(root, log), g = new SK.Game(io, state);
    io.attach(g); SK.game = g;
    let end;
    try { end = await SK.run(g); } catch (e) {
      console.error(e);
      SK.dialog(`<h2>${R('進行《しんこう》が止《と》まりました')}</h2><p>${R('申《もう》し訳《わけ》ありません。表紙《ひょうし》の「つづきから」で、直前《ちょくぜん》の場面《ばめん》へ戻《もど》れます。')}</p>`).addEventListener('close', title, { once: true });
      return;
    }
    const m = meta(), E = SK.ENDINGS[end], isNew = !m.endings.includes(end);
    if (isNew) m.endings.push(end);
    if (E.lost) m.lost = m.lost.filter((x) => x !== SK.nameRuby(g.pc)).concat(SK.nameRuby(g.pc)).slice(-8);
    m.plays++; store.set('meta', m); store.del('save'); store.del('log');
    await io.finish();
    result(g.s, E, isNew, end);
  };

  const result = (s, E, isNew, end) => {
    const t = s.st;
    root.className = 'title result';
    root.innerHTML = `<div class="pic">${SK.scene(E.art)}</div><div class="card"><p class="kind">${R(E.kind)}${isNew ? `　${R('新《あたら》しい結末《けつまつ》')}` : ''}</p><div class="rh">${SK.avatar(s.pc.look, { san: s.pc.san / Math.max(1, s.pc.san0) })}<h1>${R(E.n)}</h1></div>
      <dl class="res"><div><dt>${R('探索者《たんさくしゃ》')}</dt><dd>${R(SK.nameRuby(s.pc))}</dd></div><div><dt>${R('残《のこ》った正気度《しょうきど》')}</dt><dd>${s.pc.san}/${s.pc.san0}</dd></div><div><dt>${R('手《て》がかり')}</dt><dd>${s.clues.length}/${Object.keys(SK.CLUES).length}</dd></div><div><dt>${R('振《ふ》ったダイス')}</dt><dd>${t.rolls}</dd></div><div><dt>${R('大成功《だいせいこう》')}・${R('致命的失敗《ちめいてきしっぱい》')}</dt><dd>${t.crit}・${t.fumble}</dd></div><div><dt>${R('先触《さきぶ》れを聞《き》いた回数《かいすう》')}</dt><dd>${t.fore}</dd></div>${(SK.GAME.result ? SK.GAME.result(s) : []).map(([a, b]) => `<div><dt>${R(a)}</dt><dd>${R(b)}</dd></div>`).join('')}</dl><nav></nav></div>`;
    const nav = $('nav', root), b = el('button', 'main', R('表紙《ひょうし》へ戻《もど》る')); b.onclick = title; nav.append(b);
    const c = el('button', '', R('結末《けつまつ》の記録《きろく》')); c.onclick = gallery; nav.append(c);
    if (SK.loreOpen(meta())) {
      const l = el('button', '', R('設定資料《せっていしりょう》を読《よ》む')); l.onclick = SK.lore; nav.append(l);
      if (isNew && end === SK.GAME.trueEnd) nav.before(el('p', 'unlock', R('「設定資料《せっていしりょう》」が開《ひら》きました。表紙《ひょうし》からも、いつでも読《よ》めます。')));
    }
    scrollTo(0, 0);
  };

  SK.applyOpt(); title();
  // 端末の声の一覧は遅れて届くことがあるので、表紙のボタンを出し直す
  setTimeout(() => { if (root.classList.contains('cover') && SK.speak.ok() && !document.querySelector('dialog[open]')) title(); }, 900);
})();
