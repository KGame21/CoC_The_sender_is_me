// 探索者の肖像。部品の組み合わせを SVG で描く。
(function () {
  const SK = (globalThis.SK = globalThis.SK || {});
  const INK = '#1b1f1e';
  // 髪型: [名前, 後ろ髪, 前髪]。頭の下地（SKULL）を必ず先に敷くので、前髪と頭の間に背景が見えることはない
  const SKULL = 'M63 102C57 60 75 41 100 41C125 41 143 60 137 102Z', BARE = 'M66 92C62 58 78 47 100 47C122 47 138 58 134 92Z';
  const CROWN = 'M64 98C58 56 76 40 100 40C124 40 142 56 136 98';
  const LONG = '<path d="M56 196C46 150 44 42 100 40C156 42 154 150 144 196C132 200 122 196 120 186H80C78 196 68 200 56 196Z"/>', FRINGE = '<path d="M64 92C64 62 78 52 100 52C122 52 136 62 136 92L130 88H70Z"/>';
  const HAIR = [
    ['七三分《しちさんわ》け', '', '<path d="M64 98C58 52 82 36 106 38C134 40 144 62 136 98C134 84 131 76 126 70C108 74 92 70 82 60C78 74 68 80 64 98Z"/>'],
    ['くせ毛《げ》', '<path d="M60 104C48 92 54 74 62 68C60 48 82 38 92 42C104 32 130 38 134 54C148 62 148 88 140 104Z"/>', '<path d="M66 92C62 76 70 62 78 60C84 48 116 46 122 58C132 62 138 76 134 92C130 82 126 80 122 74C116 82 108 74 104 72C98 82 90 74 86 72C82 82 72 80 66 92Z"/>'],
    ['短髪《たんぱつ》', '', '<path d="M65 92C62 54 80 42 100 42C122 42 138 56 135 92C132 80 130 74 126 68C112 62 88 62 74 68C70 74 68 80 65 92Z"/>'],
    ['おかっぱ', '<path d="M56 138C52 104 50 42 100 40C150 42 148 104 144 138C134 142 126 138 124 132H76C74 138 66 142 56 138Z"/>', '<path d="M64 92C64 62 78 52 100 52C122 52 136 62 136 92L130 88H70Z"/>'],
    ['長《なが》い髪《かみ》', '<path d="M56 196C46 150 44 42 100 40C156 42 154 150 144 196C132 200 122 196 120 186H80C78 196 68 200 56 196Z"/>', '<path d="M64 108C62 64 82 50 102 52C126 52 138 70 136 108C132 88 122 78 108 62C100 78 78 82 64 108Z"/>'],
    ['まとめ髪《がみ》', '<circle cx="100" cy="34" r="17"/><path d="M62 100C56 60 74 42 100 42C126 42 144 60 138 100Z"/>', '<path d="M65 100C62 66 78 52 100 52C122 52 138 66 135 100C130 80 122 72 100 62C78 72 70 80 65 100Z"/>'],
    ['三《み》つ編《あ》み', '<path d="M60 112C52 60 74 40 100 40C126 40 148 60 140 112Z"/><g><ellipse cx="58" cy="120" rx="10" ry="12"/><ellipse cx="54" cy="138" rx="10" ry="12"/><ellipse cx="52" cy="156" rx="9" ry="12"/><ellipse cx="52" cy="174" rx="7" ry="11"/><ellipse cx="142" cy="120" rx="10" ry="12"/><ellipse cx="146" cy="138" rx="10" ry="12"/><ellipse cx="148" cy="156" rx="9" ry="12"/><ellipse cx="148" cy="174" rx="7" ry="11"/></g>', '<path d="M65 98C62 66 78 50 100 50C122 50 138 66 135 98C130 82 116 74 102 60C88 74 70 82 65 98Z"/>'],
    ['耳《みみ》かくし', '<path d="M58 124C46 100 52 44 100 40C148 44 154 100 142 124C134 134 124 130 124 120H76C76 130 66 134 58 124Z"/>', '<path d="M60 118C54 72 74 48 104 50C130 50 144 74 140 118C130 116 132 96 130 86C116 88 100 78 94 64C86 80 72 84 70 90C70 100 70 114 60 118Z"/>'],
    ['後《うし》ろへなでつけ', '<path d="M63 104C56 62 76 40 100 40C124 40 144 62 137 104Z"/>', '<path d="M66 88C64 62 78 48 100 48C122 48 136 62 134 88C128 72 118 62 100 60C82 62 72 72 66 88Z"/>'],
    ['坊主《ぼうず》', '', '<path d="M66 92C62 58 78 47 100 47C122 47 138 58 134 92C130 72 116 65 100 65C84 65 70 72 66 92Z" opacity=".34"/>'],
    ['うしろで一《ひと》つ結《むす》び', '<path d="M112 128C146 128 154 166 140 202C130 196 126 164 108 146Z"/>', `<path d="${CROWN}C134 82 122 70 100 68C78 70 66 82 64 98Z"/>`],
    ['波打《なみう》つ長《なが》い髪《かみ》', '<path d="M60 90C44 104 56 116 46 130C38 146 52 156 44 172C40 188 52 200 64 198C74 196 78 188 80 178H120C122 188 126 196 136 198C148 200 160 188 156 172C148 156 162 146 154 130C144 116 156 104 140 90C144 40 56 40 60 90Z"/>', `<path d="${CROWN}C132 84 124 72 100 60C76 72 68 84 64 98Z"/>`],
    ['高《たか》い一《ひと》つ結《むす》び', '<path d="M108 46C134 14 172 38 164 82C160 108 170 126 156 150C146 134 150 110 138 96C140 70 128 58 108 46Z"/>', `<path d="${CROWN}C132 78 118 68 100 66C82 68 68 78 64 98Z"/>`],
    ['二《ふた》つ結《むす》び', '<path d="M68 104C44 110 38 146 48 182C62 178 68 152 76 128Z"/><path d="M132 104C156 110 162 146 152 182C138 178 132 152 124 128Z"/>', `<path d="${CROWN}C130 86 122 80 118 74L108 84L100 70L90 84L82 74C78 80 70 86 64 98Z"/>`],
    ['前髪《まえがみ》のある長《なが》い髪《かみ》', LONG, FRINGE],
    ['ざんばら髪《がみ》', '<path d="M58 112L50 94L58 88L48 72L62 66L58 48L76 52L84 34L98 46L112 32L120 48L138 44L138 62L152 68L142 82L150 96L140 112Z"/>', `<path d="${CROWN}L128 84L124 94L114 76L106 92L98 74L88 92L82 78L74 94L70 82Z"/>`],
    ['片目《かため》がくれ', '', `<path d="${CROWN}C134 84 126 74 112 64C112 92 100 116 74 122C66 116 64 108 64 98Z"/>`],
    ['ふくらませた結《ゆ》い髪《がみ》', '<circle cx="100" cy="28" r="14"/><path d="M58 98C40 62 64 34 100 34C136 34 160 62 142 98Z"/>', '<path d="M62 98C48 64 68 38 100 38C132 38 152 64 138 98C132 80 120 72 100 70C80 72 68 80 62 98Z"/>'],
    ['刈《か》り上《あ》げ', '', '<path d="M66 78C60 48 80 36 102 36C128 36 140 50 134 78C124 70 110 66 98 67C84 67 74 71 66 78Z"/>'],
    ['肩《かた》までの髪《かみ》', '<path d="M54 160C46 100 52 42 100 40C148 42 154 100 146 160C138 170 126 166 122 156H78C74 166 62 170 54 160Z"/>', `<path d="${CROWN}C136 84 128 74 88 60C86 78 72 84 64 98Z"/>`],
  ];
  const c2 = (d, m) => `<path d="${d}" fill="${m}"/>`;
  const BODY = 'M14 236C14 194 44 178 78 170L100 182L122 170C156 178 186 194 186 236Z';
  // 服: c は服の色。d は暗い色
  const CLOTH = [
    ['背広《せびろ》', (c, d) => c2(BODY, c) + '<path d="M80 170L100 206L120 170L112 164H88Z" fill="#e6e2d3"/><path d="M95 178H105L108 214L100 226L92 214Z" fill="#7a2f28"/>' + c2('M80 169L62 186L78 196L70 202L98 236L100 206Z', d) + c2('M120 169L138 186L122 196L130 202L102 236L100 206Z', d)],
    ['着物《きもの》', (c, d) => c2(BODY, c) + '<path d="M84 168L102 200L118 168Z" fill="#e6e2d3"/>' + c2('M76 170L88 164L122 236H100Z', d) + c2('M124 170L112 164L70 236H92Z', c) + `<path d="M124 170L112 164L70 236" fill="none" stroke="${d}" stroke-width="5"/>`],
    ['白衣《はくい》', (c, d) => c2(BODY, '#dfe2d8') + c2('M82 169L100 212L118 169L110 164H90Z', c) + '<path d="M80 169L60 190L80 200L98 236M120 169L140 190L120 200L102 236" fill="#cdd2c6" stroke="#a9b0a4" stroke-width="2"/><path d="M134 214h22v6h-22z" fill="#a9b0a4"/>'],
    ['外套《がいとう》', (c, d) => c2('M10 236C10 190 44 172 76 164L100 186L124 164C156 172 190 190 190 236Z', c) + c2('M76 160L52 178L86 206L100 190Z', d) + c2('M124 160L148 178L114 206L100 190Z', d) + '<circle cx="90" cy="218" r="4" fill="#c9a24d"/><circle cx="112" cy="218" r="4" fill="#c9a24d"/>'],
    ['洋装《ようそう》', (c, d) => c2(BODY, c) + '<path d="M70 172C78 204 122 204 130 172L120 166C114 184 86 184 80 166Z" fill="#ece7d8"/><path d="M100 194l-14-7v15zM100 194l14-7v15z" fill="' + d + '"/><circle cx="100" cy="194" r="4" fill="' + d + '"/>'],
    ['立襟《たてえり》の上着《うわぎ》', (c, d) => c2(BODY, c) + c2('M82 158Q100 168 118 158L121 178Q100 188 79 178Z', d) + `<path d="M100 183V236" stroke="${d}" stroke-width="3"/>` + [192, 208, 224].map((y) => `<circle cx="100" cy="${y}" r="4" fill="#c9a24d"/>`).join('')],
    ['書生服《しょせいふく》', (c, d) => c2(BODY, c) + '<path d="M80 162H120V180L100 192L80 180Z" fill="#e6e2d3"/>' + c2('M76 168L86 164L114 236H92Z', d) + c2('M124 168L114 164L86 236H108Z', c) + `<path d="M124 168L114 164L86 236" fill="none" stroke="${d}" stroke-width="5"/>`],
    ['セーラー服《ふく》', (c, d) => c2(BODY, c) + c2('M78 164L58 192L100 208L142 192L122 164L100 194Z', d) + '<path d="M64 190L100 203L136 190" fill="none" stroke="#e6e2d3" stroke-width="2.500"/><path d="M100 196L86 224L98 220L100 206L102 220L114 224Z" fill="#a33b32"/>'],
    ['チョッキ', (c, d) => c2(BODY, '#e2ddcc') + c2('M66 174L100 220L134 174L150 180V236H50V180Z', c) + `<path d="M84 170L100 184L116 170L110 162H90Z" fill="#f0ecdf"/>` + c2('M100 186l-15-8v16zM100 186l15-8v16z', d) + `<path d="M100 220V236" stroke="${d}" stroke-width="3"/>`],
    ['毛糸《けいと》の上着《うわぎ》', (c, d) => c2(BODY, c) + c2('M77 164Q100 188 123 164L128 174Q100 200 72 174Z', d) + `<path d="M30 206Q100 224 170 206M22 222Q100 240 178 222" fill="none" stroke="${d}" stroke-width="5"/>`],
    ['飛行服《ひこうふく》', (c, d) => c2(BODY, c) + `<path d="M100 188V236" stroke="${d}" stroke-width="5"/><path d="M76 162C56 170 58 192 80 198L100 188L120 198C142 192 144 170 124 162L112 178H88Z" fill="#d9caa9"/>` + c2('M126 212H156V218H126Z', d)],
    ['割烹着《かっぽうぎ》', (c, d) => c2(BODY, '#e6e4d9') + c2('M82 166L100 200L118 166L110 162H90Z', c) + '<path d="M76 170L100 206L124 170" fill="none" stroke="#b9bbae" stroke-width="3"/><path d="M70 212Q100 222 130 212" fill="none" stroke="#b9bbae" stroke-width="2.500"/>'],
    ['袈裟《けさ》', (c, d) => c2(BODY, d) + '<path d="M84 168L100 194L116 168Z" fill="#e6e2d3"/>' + c2('M46 182L74 170L158 236H96Z', c) + '<path d="M60 176L128 236M84 184L64 210M112 206L92 232" stroke="#c9a24d" stroke-width="2.500" fill="none"/>'],
  ];
  // 帽子: 3つめの値は 1=かぶる（上の髪を隠す） 2=髪ごと包む
  const HAT = [
    ['なし', ''],
    ['中折《なかお》れ帽《ぼう》', '<path d="M40 70C60 58 140 58 160 70C150 82 50 82 40 70Z" fill="#2e2a26"/><path d="M64 66C62 34 78 20 92 26C100 30 110 22 120 26C134 32 138 48 136 66Z" fill="#3b352f"/><path d="M64 66C80 58 120 58 136 66L136 56C118 50 82 50 64 56Z" fill="#7a2f28"/>', 1],
    ['鳥打帽《とりうちぼう》', '<path d="M58 68C52 40 84 26 108 30C140 34 148 52 140 68C118 60 82 60 58 68Z" fill="#6b5a44"/><path d="M56 70C80 58 116 60 132 70C112 80 76 82 50 78Z" fill="#4f4232"/>', 1],
    ['学帽《がくぼう》', '<path d="M50 48C70 26 130 26 150 48L136 58H64Z" fill="#20272b"/><path d="M64 56H136V70H64Z" fill="#161b1e"/><path d="M64 68H136L129 83C112 77 88 77 71 83Z" fill="#0b0f11"/><circle cx="100" cy="62" r="6" fill="#c9a24d"/>', 1],
    ['釣鐘帽《つりがねぼう》', '<path d="M56 84C50 40 74 26 100 26C126 26 150 40 144 84C120 70 80 70 56 84Z" fill="#7d5060"/><path d="M57 78C80 62 120 62 143 78L143 68C120 54 80 54 57 68Z" fill="#4e2f3b"/><circle cx="134" cy="66" r="9" fill="#d9b8a8"/>', 1],
    ['リボン', '<path d="M128 52L156 34V66ZM128 52L104 36V66Z" fill="#a33b32"/><circle cx="128" cy="51" r="6" fill="#7d2a23"/>'],
    ['かんかん帽《ぼう》', '<ellipse cx="100" cy="68" rx="60" ry="10" fill="#c4a96c"/><path d="M65 68V34Q100 24 135 34V68Q100 78 65 68Z" fill="#dcc48a"/><path d="M65 68V52Q100 44 135 52V68Q100 78 65 68Z" fill="#2f3a45"/>', 1],
    ['ベレー帽《ぼう》', '<path d="M60 72C34 54 58 26 98 27C142 24 164 48 140 70C118 60 82 60 60 72Z" fill="#6d3b3a"/><path d="M61 76C80 64 120 64 139 74L139 65C118 55 82 55 61 67Z" fill="#4a2626"/><path d="M98 28L102 18" stroke="#4a2626" stroke-width="4" stroke-linecap="round"/>', 1],
    ['山高帽《やまたかぼう》', '<path d="M65 66C60 30 78 18 100 18C122 18 140 30 135 66Z" fill="#26292b"/><path d="M65 66L64 54Q100 46 136 54L135 66Z" fill="#4b5052"/><path d="M42 62Q100 74 158 62Q156 76 100 79Q44 76 42 62Z" fill="#17191a"/>', 1],
    ['頭巾《ずきん》', '<path d="M54 150C42 60 62 30 100 30C138 30 158 60 146 150C154 176 138 190 122 182C136 146 138 104 131 86C122 70 78 70 69 86C62 104 64 146 78 182C62 190 46 176 54 150Z" fill="#574a68"/><path d="M69 86C62 104 64 146 78 182M131 86C138 104 136 146 122 182" stroke="#3b3148" stroke-width="3" fill="none"/>', 2],
    ['鉢巻《はちま》き', '<path d="M136 70L160 60L154 74L162 86L136 78Z" fill="#cfcabb"/><path d="M62 80C80 70 120 70 138 80L138 66C120 57 80 57 62 66Z" fill="#ece8db"/><circle cx="100" cy="66" r="5" fill="#a33b32"/>'],
    ['花《はな》かんざし', '<g transform="translate(72 56)"><path d="M0 6L-6 30M4 6L2 34" stroke="#c9a24d" stroke-width="2"/>' + [0, 72, 144, 216, 288].map((a) => `<ellipse cx="0" cy="-8" rx="6" ry="8" fill="#d98a9a" transform="rotate(${a})"/>`).join('') + '<circle r="4.500" fill="#e8cf86"/><circle cx="-6" cy="32" r="3" fill="#a33b32"/><circle cx="2" cy="36" r="3" fill="#a33b32"/></g>'],
    ['飾《かざ》り帯《おび》', '<path d="M62 78C78 66 122 66 138 78L138 66C120 54 80 54 62 66Z" fill="#2f6a66"/><path d="M126 62C136 44 130 34 142 22C150 36 146 52 134 66Z" fill="#8fc0b4"/><circle cx="130" cy="65" r="6" fill="#c9a24d"/>'],
  ];
  const EXTRA = [
    ['なし', ''],
    ['丸眼鏡《まるめがね》', `<g fill="#dfe9e4" fill-opacity=".16" stroke="${INK}" stroke-width="2.4"><circle cx="85" cy="102" r="12.5"/><circle cx="115" cy="102" r="12.5"/><path d="M97.500 101q2.500-2 5 0M72.500 100L66 97M127.500 100L134 97" fill="none"/></g>`],
    ['片眼鏡《かためがね》', '<g fill="#dfe9e4" fill-opacity=".18" stroke="#c9a24d" stroke-width="2.400"><circle cx="115" cy="102" r="12.500"/><path d="M127 106C132 126 130 150 124 172" fill="none" stroke-width="1.400"/></g>'],
    ['眼帯《がんたい》', `<path d="M66 82L134 96" stroke="${INK}" stroke-width="3"/><path d="M103 92H128C130 106 122 114 115 114C108 114 102 106 103 92Z" fill="${INK}"/>`],
    ['頬《ほお》の傷《きず》', '<path d="M74 110L84 128M73 121L82 116M77 127L85 122" stroke="#9a4c3c" stroke-width="2.200" stroke-linecap="round"/>'],
    ['そばかす', '<g fill="#9b6245" opacity=".7"><circle cx="80" cy="115" r="1.400"/><circle cx="85" cy="117" r="1.400"/><circle cx="76" cy="118" r="1.400"/><circle cx="120" cy="115" r="1.400"/><circle cx="115" cy="117" r="1.400"/><circle cx="124" cy="118" r="1.400"/></g>'],
    ['泣《な》きぼくろ', '<circle cx="124" cy="115" r="2" fill="#4a2f28"/>'],
    ['四角《しかく》い眼鏡《めがね》', `<g fill="#dfe9e4" fill-opacity=".16" stroke="#3a2c1e" stroke-width="2.800"><rect x="72" y="94" width="25" height="17" rx="3"/><rect x="103" y="94" width="25" height="17" rx="3"/><path d="M97 101h6M72 100L66 98M128 100L134 98" fill="none"/></g>`],
    ['色眼鏡《いろめがね》', `<g fill="#1c2424" fill-opacity=".88" stroke="#c9a24d" stroke-width="2"><circle cx="85" cy="102" r="12"/><circle cx="115" cy="102" r="12"/><path d="M97 101q3-2 6 0M73 100L66 97M127 100L134 97" fill="none"/></g><path d="M78 97l6-3M108 97l6-3" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round"/>`],
    ['ばんそうこう', '<g transform="rotate(-18 82 118)"><rect x="72" y="113" width="20" height="9" rx="4" fill="#e9d3ae" stroke="#b99a6c" stroke-width="1"/><path d="M79 113v9M85 113v9" stroke="#b99a6c" stroke-width="1"/></g>'],
    ['赤《あか》い頬《ほお》', '<g fill="#c8574a" opacity=".32"><ellipse cx="79" cy="117" rx="8" ry="5"/><ellipse cx="121" cy="117" rx="8" ry="5"/></g>'],
  ];
  const FULL = 'M67 108C72 121 80 123 88 120C94 117 106 117 112 120C120 123 128 121 133 108C135 136 118 156 100 156C82 156 65 136 67 108Z';
  const STACHE = '<path d="M100 120C94 116 84 119 80 126C88 127 96 127 100 123C104 127 112 127 120 126C116 119 106 116 100 120Z"/>';
  const BEARD = [
    ['なし', ''], ['口《くち》ひげ', STACHE],
    ['はね上《あ》げた口《くち》ひげ', '<path d="M100 120C93 117 84 121 78 120C75 119 75 115 77 113C72 115 72 124 79 126C88 128 96 127 100 123C104 127 112 128 121 126C128 124 128 115 123 113C125 115 125 119 122 120C116 121 107 117 100 120Z"/>'],
    ['あごひげ', '<path d="M91 137Q100 133 109 137L106 151Q100 157 94 151Z"/>'],
    ['口《くち》とあごのひげ', STACHE + '<path d="M91 137Q100 133 109 137L106 151Q100 157 94 151Z"/>'],
    ['豊《ゆた》かなひげ', `<path d="${FULL}"/>`], ['無精《ぶしょう》ひげ', `<path d="${FULL}" opacity=".2" clip-path="url(#FACE)"/>`],
  ];
  const NECK = [
    ['なし', ''],
    ['赤《あか》い襟巻《えりま》き', '<path d="M112 182L132 178L138 226L116 230Z" fill="#7d2a23"/><path d="M74 158Q100 182 126 158L134 178Q100 206 66 178Z" fill="#a33b32"/><path d="M72 170Q100 194 128 170" stroke="#7d2a23" stroke-width="2.500" fill="none"/>'],
    ['格子《こうし》の襟巻《えりま》き', '<path d="M68 184L88 188L84 230L62 226Z" fill="#6b5a44"/><path d="M74 158Q100 182 126 158L134 178Q100 206 66 178Z" fill="#8c7758"/><path d="M84 166L78 186M100 171V194M116 166L122 186M70 170Q100 194 130 170M67 206L86 210" stroke="#3f3327" stroke-width="2.500" fill="none"/>'],
    ['首飾《くびかざ》り', [0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.82, 0.94].map((t) => `<circle cx="${76 + 48 * t}" cy="${172 + 96 * t * (1 - t)}" r="3.400" fill="#ece7d8" stroke="#a9a48f"/>`).join('')],
    ['耳飾《みみかざ》り', '<g fill="#c9a24d"><circle cx="65" cy="118" r="3"/><circle cx="135" cy="118" r="3"/><path d="M65 120l-3.500 9h7zM135 120l-3.500 9h7z"/></g>'],
    ['写真機《しゃしんき》', '<path d="M72 174L86 208M128 174L114 208" stroke="#2a211a" stroke-width="4"/><rect x="76" y="206" width="48" height="28" rx="4" fill="#23282a"/><rect x="82" y="201" width="14" height="6" fill="#4b5052"/><circle cx="100" cy="220" r="10" fill="#8b8f88"/><circle cx="100" cy="220" r="6" fill="#16211f"/>'],
    ['肩掛《かたか》け鞄《かばん》', '<path d="M50 180L62 175L160 236H140Z" fill="#6a4327"/><path d="M54 181L150 236" stroke="#c9a24d" stroke-width="1.500" stroke-dasharray="4 4"/>'],
  ];
  const EYES = [
    ['すずしい', (x, f) => `<path d="M${x - 9} 103Q${x} ${95} ${x + 9} 102" stroke="${INK}" stroke-width="2.600" fill="none" stroke-linecap="round"/><ellipse cx="${x}" cy="103" rx="4" ry="4.600" fill="IRIS"/><circle cx="${x}" cy="103" r="2" fill="#0d1010"/><circle cx="${x + 1.500}" cy="101" r="1.200" fill="#fff"/>`],
    ['大《おお》きい', (x) => `<ellipse cx="${x}" cy="103" rx="8.500" ry="7.500" fill="#f4f1e6"/><path d="M${x - 10} 101Q${x} 91 ${x + 10} 101" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="103" r="5.600" fill="IRIS"/><circle cx="${x}" cy="103" r="3" fill="#0d1010"/><circle cx="${x + 2}" cy="100.500" r="1.800" fill="#fff"/>`],
    ['するどい', (x, f) => `<path d="M${x - 9} ${f > 0 ? 101 : 98}L${x + 9} ${f > 0 ? 98 : 101}Q${x} 109 ${x - 9} ${f > 0 ? 101 : 98}Z" fill="#f4f1e6"/><path d="M${x - 10} ${f > 0 ? 101 : 97}L${x + 10} ${f > 0 ? 97 : 101}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="${x}" cy="102" r="3.600" fill="IRIS"/><circle cx="${x}" cy="102" r="1.800" fill="#0d1010"/>`],
    ['たれ目《め》', (x, f) => `<path d="M${x - 9} ${f > 0 ? 99 : 104}Q${x} 94 ${x + 9} ${f > 0 ? 104 : 99}" stroke="${INK}" stroke-width="2.800" fill="none" stroke-linecap="round"/><ellipse cx="${x}" cy="103" rx="4.600" ry="5" fill="IRIS"/><circle cx="${x}" cy="103" r="2.200" fill="#0d1010"/><circle cx="${x + 1.600}" cy="101" r="1.300" fill="#fff"/>`],
    ['糸目《いとめ》', (x) => `<path d="M${x - 9} 102Q${x} 106 ${x + 9} 102" stroke="${INK}" stroke-width="2.800" fill="none" stroke-linecap="round"/>`],
    ['猫目《ねこめ》', (x, f) => `<path d="M${x - f * 9} 105Q${x - f * 2} 94 ${x + f * 11} 95Q${x + f * 6} 110 ${x - f * 9} 105Z" fill="#f4f1e6"/><path d="M${x - f * 9} 104Q${x - f * 2} 93 ${x + f * 12} 94" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="${x + f}" cy="101" rx="3.800" ry="5" fill="IRIS"/><ellipse cx="${x + f}" cy="101" rx="1.500" ry="4" fill="#0d1010"/><circle cx="${x + f + 1.500}" cy="99" r="1.200" fill="#fff"/>`],
    ['眠《ねむ》そう', (x) => `<path d="M${x - 9} 101H${x + 9}Q${x + 5} 109 ${x} 109Q${x - 5} 109 ${x - 9} 101Z" fill="#f4f1e6"/><path d="M${x - 4.500} 101H${x + 4.500}Q${x + 4} 107 ${x} 107Q${x - 4} 107 ${x - 4.500} 101Z" fill="IRIS"/><path d="M${x - 10} 101H${x + 10}" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M${x - 8} 96Q${x} 93 ${x + 8} 96" stroke="${INK}" stroke-opacity=".4" stroke-width="1.500" fill="none"/>`],
    ['長《なが》いまつげ', (x, f) => `<ellipse cx="${x}" cy="103" rx="8" ry="6.500" fill="#f4f1e6"/><path d="M${x - 9} 102Q${x} 92 ${x + 9} 102M${x + f * 9} 101L${x + f * 14} 97M${x + f * 6} 98L${x + f * 10} 93" stroke="${INK}" stroke-width="2.600" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="103" r="5" fill="IRIS"/><circle cx="${x}" cy="103" r="2.500" fill="#0d1010"/><circle cx="${x + 1.800}" cy="101" r="1.500" fill="#fff"/>`],
    ['三白眼《さんぱくがん》', (x) => `<ellipse cx="${x}" cy="103" rx="8.500" ry="6.500" fill="#f4f1e6"/><path d="M${x - 9.500} 101Q${x} 93 ${x + 9.500} 101" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="101" r="3.200" fill="IRIS"/><circle cx="${x}" cy="101" r="1.600" fill="#0d1010"/>`],
  ];
  const FACE = [['卵形《たまごがた》', 'M66 90C66 58 134 58 134 90C134 122 116 144 100 144S66 122 66 90Z'], ['丸顔《まるがお》', 'M65 92C64 58 136 58 135 92C136 124 118 141 100 141S64 124 65 92Z'], ['面長《おもなが》', 'M68 88C68 58 132 58 132 88C132 124 116 150 100 150S68 124 68 88Z'], ['角《かく》ばった顔《かお》', 'M65 88C66 58 134 58 135 88L131 122C124 138 112 145 100 145S76 138 69 122Z'], ['細《ほそ》いあご', 'M66 90C66 58 134 58 134 90C134 112 118 134 104 145Q100 148 96 145C82 134 66 112 66 90Z']];
  const SKIN = ['#f1dcc6', '#e6c6a6', '#d6aa82', '#b98660', '#8d5f43', '#f5e3d6'], HC = ['#1d1b1c', '#3d2a20', '#6a4327', '#8c8b86', '#d8d5cb', '#6e2c22', '#a8693a', '#b9964f', '#3c4a63'], IC = ['#4a3324', '#2f4a4a', '#5c6b3c', '#3d4b6b', '#7a5426', '#7d3a3a', '#8a9096'], CC = ['#2f3a45', '#4a3b34', '#35544b', '#6d3b3a', '#7b6a45', '#51476a', '#8b8f88', '#8c5a2e', '#2a2a30', '#6f845f', '#8a4b61', '#a89f88'], BG = ['#8c9a8f', '#a89a80', '#7f8fa3', '#9a8296', '#6c7a78', '#b0a9a0'];
  SK.LOOK = {
    face: ['顔《かお》の形《かたち》', FACE.map((x) => x[0])], skin: ['肌《はだ》の色《いろ》', SKIN, 1], hair: ['髪型《かみがた》', HAIR.map((x) => x[0])], hc: ['髪《かみ》の色《いろ》', HC, 1],
    eye: ['目《め》', EYES.map((x) => x[0])], ic: ['瞳《ひとみ》の色《いろ》', IC, 1], brow: ['眉《まゆ》', ['自然《しぜん》', '太《ふと》い', '困《こま》り眉《まゆ》', 'きりり', '短《みじか》い', '細《ほそ》い']], mouth: ['口元《くちもと》', ['静《しず》か', 'ほほえみ', 'への字《じ》', '不敵《ふてき》', '紅《べに》をさす', '八重歯《やえば》', '少《すこ》し開《ひら》く']], beard: ['ひげ', BEARD.map((x) => x[0])],
    cloth: ['服《ふく》', CLOTH.map((x) => x[0])], cc: ['服《ふく》の色《いろ》', CC, 1], hat: ['帽子《ぼうし》・飾《かざ》り', HAT.map((x) => x[0])], extra: ['眼鏡《めがね》・特徴《とくちょう》', EXTRA.map((x) => x[0])], neck: ['首《くび》もと・小物《こもの》', NECK.map((x) => x[0])], bg: ['背景《はいけい》の色《いろ》', BG, 1],
  };
  SK.randomLook = () => { const o = {}; for (const [k, v] of Object.entries(SK.LOOK)) o[k] = Math.floor(Math.random() * v[1].length); o.skin = Math.floor(Math.random() * 3); if (Math.random() < 0.55) o.hat = 0; if (Math.random() < 0.45) o.extra = 0; if (Math.random() < 0.75) o.beard = 0; if (Math.random() < 0.55) o.neck = 0; return o; };
  // 職業に似合う服から始める
  SK.jobLook = (job) => Object.assign(SK.randomLook(), { cloth: { reporter: 0, doctor: 2, scholar: 6, detective: 3, musician: 4, soldier: 5 }[job] || 0 });
  const dark = (h, k = 0.68) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(h.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
  let uid = 0;
  // mood: 判定の結果で表情が変わる。san: 正気度の割合。低いほど顔色と目の下に出る
  SK.avatar = (look, { mood = '', san = 1 } = {}) => {
    const L = Object.assign({ face: 0, skin: 0, hair: 0, hc: 0, eye: 0, ic: 0, brow: 0, mouth: 0, beard: 0, cloth: 0, cc: 0, hat: 0, extra: 0, neck: 0, bg: 0 }, look), at = (a, i) => a[i] || a[0];
    const skin = at(SKIN, L.skin), sh = dark(skin, 0.84), hc = at(HC, L.hc), cc = at(CC, L.cc), bg = at(BG, L.bg), [, hb, hf] = at(HAIR, L.hair), [, hat, worn = 0] = at(HAT, L.hat), id = 'av' + ++uid, bald = L.hair === 9;
    const bad = mood === 'ng' || mood === 'fumble', good = mood === 'crit' || mood === 'ok', by = { ng: -1, fumble: -4, crit: -3 }[mood] || 0;
    const brow = (x, f) => { const s = L.brow === 4 ? 5 : 9, inn = x - f * s, out = x + f * (s + 1), t = bad ? 2 : L.brow; const [a, b] = t === 2 ? [83, 90] : t === 3 ? [91, 84] : [87, 87]; return `<path d="M${inn} ${a + by}Q${x} ${Math.min(a, b) - 4 + by} ${out} ${b + by}" stroke="${hc === '#d8d5cb' ? '#a5a297' : hc}" stroke-width="${{ 1: 5.4, 4: 4.6, 5: 1.8 }[L.brow] || 3.2}" fill="none" stroke-linecap="round"/>`; };
    const eye = mood === 'fumble' ? (x) => `<ellipse cx="${x}" cy="103" rx="9" ry="9" fill="#f4f1e6" stroke="${INK}" stroke-width="2"/><circle cx="${x}" cy="103" r="2.6" fill="#0d1010"/>` : mood === 'crit' ? (x) => `<path d="M${x - 9} 104Q${x} 93 ${x + 9} 104" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/>` : (x, f) => at(EYES, L.eye)[1](x, f);
    const line = (d) => `<path d="${d}" stroke="${L.beard === 5 ? '#d08a7c' : '#8a4336'}" stroke-width="2.600" fill="none" stroke-linecap="round"/>`;
    const mouth = mood === 'fumble' ? '<ellipse cx="100" cy="130" rx="6" ry="7.500" fill="#4a1f1b"/>' : mood === 'crit' ? '<path d="M88 125Q100 141 112 125Z" fill="#6b2a24"/>' : good ? line('M89 127Q100 135 111 127') : bad ? line('M91 131Q100 125 109 131')
      : L.mouth === 4 ? '<path d="M90 129Q96 124 100 126.500Q104 124 110 129Q100 137 90 129Z" fill="#a8322f"/><path d="M91 129H109" stroke="#6b1f1d" stroke-width="1.400"/>' : L.mouth === 5 ? line('M89 126Q100 135 111 126') + '<path d="M106 129.500l3-1.500l-.500 5z" fill="#fff"/>' : L.mouth === 6 ? '<ellipse cx="100" cy="129" rx="6" ry="3.800" fill="#5a2420"/>'
        : line(['M92 129H108', 'M90 127Q100 134 110 127', 'M91 131Q100 126 109 131', 'M91 130Q102 131 111 125'][L.mouth] || 'M92 129H108');
    const tired = san < 0.75 ? `<path d="M77 113Q85 118 93 113M107 113Q115 118 123 113" stroke="#5b4a5c" stroke-width="${2 + (0.75 - san) * 5}" fill="none" opacity="${Math.min(0.75, 0.3 + (0.75 - san))}" stroke-linecap="round"/>` : '';
    const face = at(FACE, L.face)[1], cut = worn ? `clip-path="url(#${id}h)"` : '';
    // 重ねる順: 背景 → 後ろ髪 → 頭の下地 → 首 → 服 → 首もと → 耳・顔 → 目鼻 → ひげ・口 → 前髪 → 眼鏡 → 帽子
    return `<svg class="avatar" viewBox="0 0 200 236" aria-hidden="true"><defs><clipPath id="${id}"><path d="${face}"/>${bald ? `<path d="${BARE}"/>` : ''}</clipPath><clipPath id="${id}h"><path d="M0 240V108Q26 68 64 64H136Q174 68 200 108V240Z"/></clipPath></defs><rect width="200" height="236" fill="${bg}"/><path d="M0 236V96Q100 20 200 96V236Z" fill="${dark(bg, 0.88)}"/>
      ${bald ? '' : `<g fill="${dark(hc, 0.8)}" ${cut}>${worn === 2 ? '' : hb}<path d="${SKULL}"/></g>`}<path d="M86 130H114V170L100 184L86 170Z" fill="${sh}"/>${at(CLOTH, L.cloth)[1](cc, dark(cc))}${L.neck === 4 ? '' : at(NECK, L.neck)[1]}
      <ellipse cx="66" cy="104" rx="6" ry="10" fill="${sh}"/><ellipse cx="134" cy="104" rx="6" ry="10" fill="${sh}"/>${bald ? `<path d="${BARE}" fill="${skin}" ${cut}/>` : ''}<path d="${face}" fill="${skin}"/><path d="M118 40H150V150H104C124 136 130 100 118 40Z" fill="${sh}" opacity=".45" clip-path="url(#${id})"/>
      ${tired}<g>${eye(85, -1)}${eye(115, 1)}</g>`.replace(/IRIS/g, at(IC, L.ic)) + `${brow(85, -1)}${brow(115, 1)}<path d="M100 106L97 117H102" stroke="${dark(skin, 0.68)}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/><g fill="${dark(hc, 0.92)}">${at(BEARD, L.beard)[1].replace('#FACE', '#' + id)}</g>${mouth}<g fill="${hc}" ${cut}>${hf}</g>${L.neck === 4 ? NECK[4][1] : ''}${at(EXTRA, L.extra)[1]}${hat}${san < 0.6 || mood === 'fumble' ? `<rect class="chill" width="200" height="236" fill="#35505a" opacity="${mood === 'fumble' ? 0.24 : (0.6 - san) * 0.4}"/>` : ''}</svg>`;
  };
})();
