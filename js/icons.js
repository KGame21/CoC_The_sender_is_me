// 持ち物と書き物のアイコン（SVG）と、手紙を開いて見せる画面
(function () {
  const SK = (globalThis.SK = globalThis.SK || {});
  const R = (t) => SK.ruby(t);
  const I = {
    gun: '<path d="M6 17H40V25H27L25 30H19L16 41H7L11 25H6Z" fill="#59656a"/><path d="M6 17H40V20H6Z" fill="#8b979b"/><path d="M11 26L7 41H16L19 30" fill="#6b4a30"/>',
    rope: '<g fill="none" stroke="#c39a5f" stroke-width="5"><ellipse cx="24" cy="24" rx="16" ry="13"/><ellipse cx="24" cy="24" rx="9" ry="7"/><path d="M36 33Q42 38 38 44"/></g><g stroke="#7d5c30" stroke-width="1.500"><path d="M10 18l4 3M18 10l3 5M31 10l-2 5M39 20l-5 2M37 31l-4-3M26 38v-5M14 34l3-4"/></g>',
    tools: '<path d="M7 20H41V41H7Z" fill="#7a4f2f"/><path d="M7 20H41V26H7Z" fill="#5b3820"/><path d="M14 20V8M12 8h4" stroke="#aeb8b6" stroke-width="3"/><path d="M24 20V11M20 6v5h8V6" stroke="#aeb8b6" stroke-width="3" fill="none"/><path d="M34 20V6" stroke="#c98d4a" stroke-width="5"/><rect x="21" y="24" width="6" height="6" fill="#d9b25e"/>',
    charm: '<path d="M15 14L24 9L33 14V41H15Z" fill="#a0463a"/><path d="M15 14L24 9L33 14V18H15Z" fill="#7a2f28"/><rect x="21" y="21" width="6" height="15" fill="#eadfbd"/><path d="M24 9C18 2 30 2 24 9" stroke="#eadfbd" stroke-width="2" fill="none"/><path d="M24 23v11" stroke="#7a2f28" stroke-width="1.600"/>',
    knife: '<path d="M22 28L38 6Q43 16 28 33Z" fill="#c4cfcd"/><path d="M22 28L38 6L26 31Z" fill="#8e9b99"/><path d="M18 26L30 36L27 39L15 29Z" fill="#b38b45"/><path d="M19 31L25 36L15 45L8 39Z" fill="#5a3a24"/>',
    brandy: '<path d="M19 5H29V13H19Z" fill="#8a5a34"/><path d="M19 13H29V18Q37 21 37 27V43H11V27Q11 21 19 18Z" fill="#5f3417"/><path d="M14 30H34V40H14Z" fill="#e6d6ab"/><path d="M18 34h12M18 37h8" stroke="#6b4a30" stroke-width="1.500"/><path d="M15 25q1-3 4-4" stroke="#b9824f" stroke-width="2" fill="none"/>',
    lantern: '<path d="M6 19H28V31H6Z" fill="#59656a"/><path d="M28 19L39 13V37L28 31Z" fill="#8b979b"/><path d="M39 13q5 12 0 24z" fill="#f3dca6"/><rect x="13" y="16" width="7" height="4" fill="#a0463a"/><path d="M6 23H28M6 27H28" stroke="#39443f" stroke-width="1.5"/>',
    lens: '<path d="M29 29L42 42" stroke="#5a3a24" stroke-width="7" stroke-linecap="round"/><circle cx="20" cy="20" r="13" fill="#dfe9e4" fill-opacity=".35" stroke="#c9a24d" stroke-width="4"/><path d="M12 18q2-6 8-7" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    plug: '<g fill="#1c2424" stroke="#c9a24d" stroke-width="2.4"><circle cx="14" cy="25" r="9"/><circle cx="34" cy="25" r="9"/><path d="M23 23q1-2 2 0M5 23L2 17M43 23L46 17" fill="none"/></g><path d="M9 22l5-4M29 22l5-4" stroke="#8b979b" stroke-width="2" stroke-linecap="round"/>',
    page: '<path d="M12 6H38V42L33 39L29 43L24 39L19 43L15 39L12 42Z" fill="#e4ddc3"/><path d="M12 6L15 12L11 18L15 24L11 30L14 36L12 42" stroke="#8a2f22" stroke-width="2" fill="none"/><path d="M33 12v18M28 12v14M23 12v20" stroke="#38332a" stroke-width="1.800"/>',
    fude: '<path d="M38 5L42 9L22 31L17 26Z" fill="#8a5a34"/><path d="M17 26L22 31L18 34L14 30Z" fill="#c9a24d"/><path d="M14 30L18 34Q14 42 6 43Q6 34 14 30Z" fill="#0d0d0f"/><circle cx="9" cy="45" r="1.800" fill="#0d0d0f"/>',
    key: '<g fill="none" stroke="#b79a5a" stroke-width="4.500"><circle cx="15" cy="15" r="8"/><path d="M21 21L40 40M33 33l5-5M38 38l5-5"/></g><circle cx="15" cy="15" r="3" fill="#b79a5a"/>',
    letter: '<path d="M5 12H43V38H5Z" fill="#dcd3b6"/><path d="M5 12L24 27L43 12" fill="#efe8d0" stroke="#8e825f" stroke-width="1.800"/><path d="M5 38L19 24M43 38L29 24" stroke="#8e825f" stroke-width="1.600"/><circle cx="24" cy="27" r="4.500" fill="#a0382b"/>',
    memo: '<path d="M10 5H36V43H10Z" fill="#e6dfc6"/><path d="M10 5H16V43H10Z" fill="#6a4a3a"/><g stroke="#77705a" stroke-width="1.700"><path d="M32 10V37M28 10V31M24 10V35M20 10V26"/></g>',
    book: '<path d="M10 5H38V43H10Z" fill="#2f3d4c"/><path d="M30 8H35V30H30Z" fill="#e6dfc6"/><path d="M10 5v38M10 11h5M10 19h5M10 28h5M10 37h5" stroke="#d8cfa9" stroke-width="1.700"/><path d="M32.500 11v14" stroke="#38332a" stroke-width="1.600"/>',
    slip: '<path d="M9 13L38 7L41 34L30 42L12 40Z" fill="#e4ddc3"/><path d="M30 42L29 34L41 34Z" fill="#b9af8c"/><path d="M15 20l20-4M16 26l20-3M16 32l10-1" stroke="#6a6350" stroke-width="1.800"/>',
    map: '<path d="M5 10L17 6L31 11L43 7V38L31 42L17 37L5 41Z" fill="#dccfa4"/><path d="M17 6V37M31 11V42" stroke="#a7976a" stroke-width="1.600"/><path d="M10 32q8-12 14-8t12-9" stroke="#6b7a52" stroke-width="2" fill="none" stroke-dasharray="3 2"/><path d="M33 12l6 6M39 12l-6 6" stroke="#a0382b" stroke-width="2.600"/>',
    slate: '<path d="M7 9H41V39H7Z" fill="#8a6540"/><path d="M11 13H37V35H11Z" fill="#26312f"/><path d="M15 19h16M15 24h12M15 29h15" stroke="#dfe6dd" stroke-width="1.800"/>',
    note: '<path d="M9 6H35Q39 6 39 10V38Q39 42 35 42H9Z" fill="#3f6a5e"/><path d="M9 6H14V42H9Z" fill="#274840"/><path d="M19 13H34V20H19Z" fill="#dfe6d3"/><path d="M36 26L42 20L45 23L39 29L35 30Z" fill="#d9b25e"/>',
    anchor: '<path d="M24 41C6 28 7 11 17 11C21 11 24 14 24 18C24 14 27 11 31 11C41 11 42 28 24 41Z" fill="#a95a4c"/><path d="M13 21c0-4 2-6 5-6" stroke="#e8b7a6" stroke-width="2.500" fill="none" stroke-linecap="round"/>',
  };
  SK.icon = (id) => `<svg class="icon" viewBox="0 0 48 48" aria-hidden="true">${I[id] || I.slip}</svg>`;

  // 手紙・書き物を開く。閉じたら resolve
  SK.openDoc = (id, v, s) => new Promise((done) => {
    const D = SK.DOCS[id](s, v), d = document.querySelector('#doc'), nar = matchMedia('(max-width:640px)').matches;
    d.className = 'doc k-' + D.kind + (nar || ['map', 'slate'].includes(D.kind) ? '' : ' tate');
    d.setAttribute('aria-label', SK.kana(D.t));
    d.innerHTML = `${D.kind === 'letter' ? '<svg class="envelope" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path d="M0 60L200 0L400 60V120H0Z" fill="#b8a878"/><path d="M0 60L200 8L400 60" fill="#d6c899"/><path d="M0 120V60L200 116L400 60V120Z" fill="#c7b888"/></svg>' : ''}
      <div class="sheet" tabindex="0"><h2>${R(D.t)}</h2>${D.b.map((p) => `<p>${R(p)}</p>`).join('')}${D.sign ? `<p class="sign">${R(D.sign)}</p>` : ''}</div>
      <div class="doc-act"><button type="button" class="read">${R('読《よ》み上《あ》げる')}</button><button type="button" class="main">${R(D.kind === 'letter' ? 'たたんで、しまう' : '閉《と》じる')}</button></div>`;
    const read = (force) => { SK.speak.stop(); D.b.forEach((p) => SK.speak.say(p, D.who || 'n', force)); };
    const rb = d.querySelector('.read'); rb.hidden = !SK.speak.ok(); rb.onclick = () => read(true);
    d.querySelector('.main').onclick = () => d.close();
    d.onclick = (e) => { if (e.target === d) d.close(); };
    d.addEventListener('close', () => { SK.speak.stop(); done(); }, { once: true });
    SK.audio.paper(); d.showModal(); const sh = d.querySelector('.sheet'); sh.scrollTop = 0; d.querySelector('.main').focus({ preventScroll: true }); read(false);
  });
  SK.docHTML = (id, v, s) => { const D = SK.DOCS[id](s, v); return [D.t, D.b.concat(D.sign || []).join('\n'), D.kind]; };
})();
