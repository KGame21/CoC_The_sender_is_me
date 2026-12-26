// 真の結末を見た人だけが開ける設定資料。物語の核心をすべて明かす
(function () {
  const SK = (globalThis.SK = globalThis.SK || {});
  // 1項目 = [見出し, 本文の段落..., { 絵や人物の指定 }]
  // 物語ごとの中身（SK.LORE, SK.ALBUM）は loredata.js に書く

  SK.loreOpen = (m) => m.endings.includes(SK.GAME.trueEnd);
  SK.lore = () => {
    const { $, el } = SK, R = SK.ruby, d = SK.dialog(`<h2>${R('設定資料《せっていしりょう》')}</h2><div class="tabs"></div><div class="lorebody" tabindex="0"></div>`);
    d.className = 'lore';
    const tabs = $('.tabs', d), body = $('.lorebody', d);
    const show = (L) => {
      SK.speak.stop(); body.innerHTML = '';
      [...tabs.children].forEach((b) => { const on = b.dataset.id === L.id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      if (L.album) {
        body.append(el('p', 'note', R('絵《え》を押《お》すと、その場面《ばめん》の曲《きょく》が流《なが》れます。')));
        const g = el('div', 'album');
        for (const [art, n, tr] of SK.ALBUM) {
          const b = el('button', '', `${SK.scene(art)}<span>${R(n)}</span>`); b.type = 'button';
          b.onclick = () => { SK.audio.start(); SK.audio.music(tr); [...g.children].forEach((x) => x.classList.toggle('on', x === b)); };
          g.append(b);
        }
        body.append(g);
      } else if (L.papers) {
        body.append(el('p', 'note', R('旅《たび》の途中《とちゅう》で見《み》つかる書《か》き物《もの》です。遊《あそ》び方《かた》によっては、見《み》ないまま終《お》わるものもあります。')));
        const g = el('div', 'papers');
        for (const id of L.papers) { const b = el('button', '', `${SK.icon(SK.DOCS[id]({}).kind)}<span>${R(SK.DOCS[id]({}).t)}</span>`); b.type = 'button'; b.onclick = () => SK.openDoc(id, null, {}); g.append(b); }
        body.append(g);
      } else {
        for (const [h, ...ps] of L.items) {
          const x = typeof ps[ps.length - 1] === 'object' ? ps.pop() : {}, s = el('section', x.who ? 'who' : '');
          s.innerHTML = `${x.art ? `<div class="lart">${SK.scene(x.art)}</div>` : ''}${x.who ? `<div class="lwho">${SK.portrait(x.who)}</div>` : ''}<div><h3>${R(h)}</h3>${ps.map((p) => `<p>${R(p)}</p>`).join('')}</div>`;
          if (SK.speak.ok()) { const b = el('button', 'read', R('読《よ》み上《あ》げる')); b.type = 'button'; b.onclick = () => { SK.speak.stop(); [h, ...ps].forEach((p) => SK.speak.say(p, 'n', true)); }; s.lastChild.append(b); }
          body.append(s);
        }
      }
      body.scrollTop = 0;
    };
    SK.LORE.forEach((L) => { const b = el('button', '', R(L.n)); b.type = 'button'; b.dataset.id = L.id; b.onclick = () => show(L); tabs.append(b); });
    d.addEventListener('close', () => { SK.speak.stop(); SK.audio.music('theme'); }, { once: true });
    show(SK.LORE[0]);
  };
})();
