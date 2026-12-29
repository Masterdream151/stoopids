/* ============================================================
   YOUR GANG — a name and a style. Every style draws itself from the name, letter by letter,
   so letters can lean, bounce and climb over each other like real paint on a wall.
   gangArt(name, style)          the full picture, 900 by 420, with the wall behind it
   gangArt(name, style, 1)       just the paint, 300 by 200, for walls around the city
   ============================================================ */
{ /* everything in here stays in here. Only the names at the bottom are for the rest of the game */
const GANGMAX = 24;
const cutName = s => { s = String(s ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim(); return splitName(s).slice(0, GANGMAX).join('').trim(); };
/* one step per letter the way people count them, so an emoji is one */
const splitName = s => self.Intl?.Segmenter ? [...new Intl.Segmenter().segment(s)].map(x => x.segment) : [...s];
const safe = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let gangUid = 0;
const wob = (i, k = 1) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };

/* lays a name out as big as it fits. o: gap between letters, bounce, tilt, big (first letter of a word), up (all capitals), lead (line height), skew */
const layGang = (name, font, bw, bh, o = {}) => {
  const F0 = LETTERS[font], put = line => { let x = 0, i = 0; const out = []; let start = true;
      for (const c of splitName(line)) { if (c === ' ') { x += 230 + (o.gap || 0); start = true; continue; }
        const g = F0[c] || F0[c.toUpperCase()] || F0[c.normalize('NFD')[0]], s = o.big && start && g ? o.big : 1, w = (g ? g[0] : 760) * s;
        out.push({ c, d: g ? g[1] : '', drip: g ? g[2] : [], x, w, s, r: (o.tilt || 0) * wob(i, 2), y: (o.bounce || 0) * wob(i, 5) }); x += w + (o.gap || 0); i++; start = false; }
      return { L: out, w: Math.max(1, x - (o.gap || 0)) }; };
  const txt = o.up ? name.toLocaleUpperCase() : name, words = txt.split(' '), lead = o.lead || 860, tall = 760 * (o.big || 1);
  const fit = rows => { const w = Math.max(...rows.map(r => r.w)), h = tall + lead * (rows.length - 1); return Math.min(bw / w, bh / h, (o.max || 9)); };
  let best = [put(txt)], bs = fit(best);
  for (let i = 1; i < words.length; i++) { const t = [put(words.slice(0, i).join(' ')), put(words.slice(i).join(' '))], s = fit(t); if (s > bs * 1.12) { best = t; bs = s; } }
  if (best.length === 1 && words.length === 1 && best[0].L.length > 14) { const a = splitName(txt), m = Math.ceil(a.length / 2), t = [put(a.slice(0, m).join('')), put(a.slice(m).join(''))], s = fit(t); if (s > bs * 1.12) { best = t; bs = s; } }
  const H = tall + lead * (best.length - 1), all = []; best.forEach((r, n) => { for (const l of r.L) all.push({ ...l, x: l.x - r.w / 2, y: l.y + tall + lead * n - H / 2, row: n }); });
  return { all, s: bs, rows: best.length, w: Math.max(...best.map(r => r.w)), h: H };
};
/* the letters as reusable pieces, plus helpers that paint every one of them a certain way */
const piece = (name, font, bw, bh, o) => {
  const T = layGang(name, font, bw, bh, o), id = 'gg' + (++gangUid) + '_';
  const tf = l => `translate(${l.x.toFixed(0)} ${l.y.toFixed(0)}) rotate(${l.r.toFixed(1)} ${(l.w / 2).toFixed(0)} -350)${l.s !== 1 ? ` scale(${l.s})` : ''}${o.skew ? ` skewX(${o.skew})` : ''}`;
  const defs = T.all.map((l, i) => l.d ? `<path id="${id}${i}" d="${l.d}" transform="${tf(l)}"/>` : `<text id="${id}${i}" transform="${tf(l)}" x="380" y="-60" font-size="760" text-anchor="middle" font-family="Rubik,system-ui,sans-serif" font-weight="900">${safe(l.c)}</text>`).join('');
  const use = (i, a = '') => `<use href="#${id}${i}" ${a}/>`, every = (a = '') => `<g ${a}>${T.all.map((l, i) => use(i)).join('')}</g>`;
  const drips = (n, len, w, c, seed = 1) => { const P = T.all.flatMap((l, i) => l.row === T.rows - 1 ? l.drip.map(([x, y]) => [l.x + x * l.s, l.y + y * l.s, i]) : []); if (!P.length) return ''; const out = [], used = []; for (let k = 0; k < P.length * 2 && out.length < n; k++) { const j = Math.floor((wob(k, seed + 9) + 1) / 2 * P.length) % P.length; if (used.includes(j)) continue; used.push(j); const [x, y] = P[j], h = len * (.45 + (wob(k, seed + 4) + 1) * .4); out.push(`<path d="M${x.toFixed(0)} ${(y - 60).toFixed(0)}v${(h + 60).toFixed(0)}" stroke="${c}" stroke-width="${(w * (.7 + (wob(k, seed + 6) + 1) * .25)).toFixed(0)}" stroke-linecap="round" fill="none"/><circle cx="${x.toFixed(0)}" cy="${(y + h).toFixed(0)}" r="${(w * .62).toFixed(0)}" fill="${c}"/>`); } return out.join(''); };
  return { T, id, defs, use, every, drips, clip: T.all.map((l, i) => `<clipPath id="${id}c${i}">${use(i)}</clipPath>`).join('') };
};
const grad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
const fog = (id, c, a = 1) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".55" stop-color="${c}" stop-opacity="${a * .45}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
/* paint that missed: a cloud of dots, thick in the middle */
const spit = (cx, cy, r, n, c, seed) => { let p = ''; for (let i = 0; i < n; i++) { const a = wob(i, seed) * Math.PI, d = r * Math.pow(Math.abs(wob(i, seed + 3)), .7), s = 1 + Math.abs(wob(i, seed + 7)) ** 3 * 6; p += `M${(cx + Math.cos(a) * d * 1.35 - s).toFixed(1)} ${(cy + Math.sin(a) * d).toFixed(1)}a${s.toFixed(1)} ${s.toFixed(1)} 0 1 0 ${(s * 2).toFixed(1)} 0a${s.toFixed(1)} ${s.toFixed(1)} 0 1 0 ${(-s * 2).toFixed(1)} 0`; } return `<path d="${p}" fill="${c}"/>`; };
const heart = (x, y, s, a = '', r = 0) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 14C-22-2-20-20-8-20C-3-20 0-16 0-12C0-16 3-20 8-20C20-20 22-2 0 14Z" ${a}/>`;
const shine = (x, y, s, c = '#fff') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-20Q2-2 20 0Q2 2 0 20Q-2 2-20 0Q-2-2 0-20Z" fill="${c}"/>`;
const bricks = (a, b, line) => { let p = ''; const L0 = []; for (let y = 0; y < 14; y++) for (let x = -1; x < 12; x++) { const X = x * 84 + (y % 2) * 42, q = wob(x + y * 17, 3); if (q > .35) p += `<rect x="${X + 3}" y="${y * 32 + 3}" width="78" height="26" fill="${b}" opacity="${(q * .8).toFixed(2)}"/>`; L0.push(`M${X} ${y * 32}v32`); } for (let y = 0; y < 15; y++) L0.push(`M0 ${y * 32}H900`); return `<rect width="900" height="420" fill="${a}"/>${p}<path d="${L0.join('')}" stroke="${line}" stroke-width="4" fill="none"/>`; };
/* a rope chain along any curve */
const rope = (d, w, a, b, c) => `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="${c}" stroke-width="${w + 7}"/><path d="${d}" stroke="${b}" stroke-width="${w}"/><path d="${d}" stroke="${a}" stroke-width="${w * .8}" stroke-dasharray="${w * .1} ${w * .95}"/><path d="${d}" stroke="#fff6c8" stroke-width="${w * .26}" stroke-dasharray="${w * .02} ${w * 1.03}" stroke-dashoffset="${w * .16}"/></g>`;

/* who: g = gangsta, girl = gangsta girlie. c / d: the two colors your clothes take on */
const GANGSTYLES = [
  { id: 'pink', n: 'Hot Pink Bomb', who: 'girl', c: '#ff1f8f', d: '#17101f', say: 'Hot pink and black. Still dripping.', art(name, wall) {
    const [bw, bh] = wall ? [262, 128] : [760, 262], P = piece(name, 'bubble', bw, bh, { up: 1, gap: -46, bounce: 46, tilt: 7, lead: 800, max: wall ? .2 : .36 }), i = P.id, s = P.T.s;
    const word = `<g transform="translate(${wall ? '150 96' : '450 204'}) rotate(-3) scale(${s.toFixed(4)})">
      ${wall ? '' : P.every('fill="#ff1f8f" stroke="#ff1f8f" stroke-width="150" stroke-linejoin="round" opacity=".28"')}
      ${P.every(`fill="#fff" stroke="#fff" stroke-width="${wall ? 124 : 118}" stroke-linejoin="round"`)}
      
      ${P.every('fill="#17101f" stroke="#17101f" stroke-width="84" stroke-linejoin="round" transform="translate(16 20)"')}
      ${P.drips(wall ? 5 : 9, wall ? 240 : 300, 62, '#17101f', 2)}${P.drips(wall ? 5 : 9, wall ? 240 : 300, 34, '#ff1f8f', 2)}
      ${P.T.all.map((l, k) => `<g>${P.use(k, 'fill="#17101f" stroke="#17101f" stroke-width="62" stroke-linejoin="round"')}${P.use(k, `fill="#ffc2e2"`)}<g clip-path="url(#${i}c${k})">${P.use(k, `fill="url(#${i}f)" transform="translate(16 22)"`)}${P.use(k, `fill="none" stroke="#b3005c" stroke-width="58" stroke-opacity=".55" transform="translate(-20 -26)" `)}<g transform="translate(${l.x.toFixed(0)} ${l.y.toFixed(0)}) rotate(${l.r.toFixed(1)} ${(l.w / 2).toFixed(0)} -350)"><path d="M${(l.w * .24).toFixed(0)} -590q-34 40-36 104" stroke="#fff" stroke-width="38" stroke-linecap="round" fill="none"/><circle cx="${(l.w * .24 - 38).toFixed(0)}" cy="-412" r="22" fill="#fff"/></g></g></g>`).join('')}
    </g>`;
    const defs = `<defs>${P.defs}${P.clip}<linearGradient id="${i}f" gradientUnits="userSpaceOnUse" x1="0" y1="${-P.T.h / 2}" x2="0" y2="${P.T.h / 2}"><stop offset="0" stop-color="#ff7cc2"/><stop offset=".45" stop-color="#ff1f8f"/><stop offset="1" stop-color="#d4006e"/></linearGradient>${fog(i + 'a', '#ff1f8f', .75)}${fog(i + 'b', '#ff6fc0', .5)}</defs>`;
    if (wall) return defs + `<ellipse cx="150" cy="100" rx="146" ry="78" fill="url(#${i}a)" opacity=".5"/>` + word;
    return defs + bricks('#1b1322', '#2a1d35', '#0d0813') + `<ellipse cx="250" cy="180" rx="380" ry="210" fill="url(#${i}a)"/><ellipse cx="700" cy="270" rx="330" ry="190" fill="url(#${i}b)"/>` + spit(150, 110, 150, 90, '#ff4fa8', 1) + spit(770, 300, 160, 90, '#ff8fcb', 2)
      + `<g fill="none" stroke-linecap="round"><path d="M70 372C230 322 420 392 610 350S830 340 862 318" stroke="#17101f" stroke-width="26"/><path d="M70 372C230 322 420 392 610 350S830 340 862 318" stroke="#ff1f8f" stroke-width="13"/><path d="M822 296L866 316L834 352" stroke="#17101f" stroke-width="26" stroke-linejoin="round"/><path d="M822 296L866 316L834 352" stroke="#ff1f8f" stroke-width="13" stroke-linejoin="round"/></g>`
      + shine(178, 58, .9) + shine(742, 48, .8) + shine(60, 300, .8) + word + heart(70, 66, 1.9, 'fill="#ff1f8f" stroke="#17101f" stroke-width="4" stroke-linejoin="round"', -16) + heart(838, 66, 2.3, 'fill="#ffc2e2" stroke="#17101f" stroke-width="4" stroke-linejoin="round"', 14) + heart(786, 36, 1.1, 'fill="#ff1f8f" stroke="#17101f" stroke-width="5"', -10) + heart(112, 34, 1, 'fill="#fff"', 12);
  } },
  { id: 'gold', n: 'Heavy Gold', who: 'g', c: '#e8b32a', d: '#17131f', say: 'Old English, dipped in gold.', art(name, wall) {
    const [bw, bh] = wall ? [264, 132] : [780, 232], P = piece(name, 'gothic', bw, bh, { gap: 6, big: 1.18, lead: 800, max: wall ? .22 : .4 }), i = P.id, s = P.T.s;
    const word = `<g transform="translate(${wall ? '150 98' : '450 196'}) scale(${s.toFixed(4)})">
      ${P.every('fill="#0a0708" stroke="#0a0708" stroke-width="80" stroke-linejoin="round"')}
      ${wall ? P.drips(4, 190, 26, '#8a5a0c', 5) : ''}
      ${[34, 28, 22, 16, 10].map((q, k) => P.every(`fill="${['#4a2c05', '#5f3a08', '#74480b', '#8a5a0c', '#a06c10'][k]}" stroke="${['#4a2c05', '#5f3a08', '#74480b', '#8a5a0c', '#a06c10'][k]}" stroke-width="30" stroke-linejoin="round" transform="translate(${q} ${q})"`)).join('')}
      ${P.every('fill="#fff3b8" stroke="#fff3b8" stroke-width="30" stroke-linejoin="round"')}
      ${P.every(`fill="url(#${i}f)" stroke="url(#${i}f)" stroke-width="12" stroke-linejoin="round" transform="translate(5 7)"`)}
      ${P.T.all.map((l, k) => `<g clip-path="url(#${i}c${k})">${P.use(k, 'fill="none" stroke="#7a4a06" stroke-width="22" stroke-opacity=".6" transform="translate(-9 -10)"')}<path d="M${(l.x - 200).toFixed(0)} ${(l.y - 150).toFixed(0)}L${(l.x + l.w + 200).toFixed(0)} ${(l.y - 420).toFixed(0)}v70L${(l.x - 200).toFixed(0)} ${(l.y - 80).toFixed(0)}Z" fill="#fffbe0" opacity=".5"/></g>`).join('')}
    </g>`;
    const defs = `<defs>${P.defs}${P.clip}<linearGradient id="${i}f" gradientUnits="userSpaceOnUse" x1="0" y1="${-P.T.h / 2}" x2="0" y2="${P.T.h / 2}">${(P.T.rows > 1 ? [0, .5] : [0]).flatMap(o => { const k = 1 / P.T.rows; return [[0, '#fff0a6'], [.3, '#f2c338'], [.52, '#b57a12'], [.6, '#ffe27a'], [.98, '#9a6209']].map(([a, c]) => `<stop offset="${(o + a * k).toFixed(3)}" stop-color="${c}"/>`); }).join('')}</linearGradient>${fog(i + 'a', '#7a1420', .9)}${fog(i + 'b', '#ffce4a', .5)}</defs>`;
    if (wall) return defs + word;
    const dots = [...Array(26)].map((_, k) => `<path d="M${k * 40 - 40} 0l200 420M${k * 40 - 40} 420l200-420"/>`).join('');
    return defs + `<rect width="900" height="420" fill="#160a0e"/><ellipse cx="450" cy="210" rx="560" ry="300" fill="url(#${i}a)"/><g stroke="#2e0f16" stroke-width="3" opacity=".9">${dots}</g><ellipse cx="450" cy="210" rx="430" ry="150" fill="url(#${i}b)" opacity=".5"/>`
      + rope('M-10 6C200 62 700 62 910 6', 22, '#ffd95a', '#b07510', '#1a0c06') + rope('M-10 330C200 398 700 398 910 330', 22, '#ffd95a', '#b07510', '#1a0c06')
      + `<g transform="translate(450 376)"><circle r="42" fill="#1a0c06"/><circle r="37" fill="#b07510"/><circle r="37" fill="none" stroke="#ffe27a" stroke-width="5" stroke-dasharray="3 8.6" stroke-linecap="round"/><circle r="26" fill="#f2c338"/><path d="M0-17L15-3L0 18L-15-3Z" fill="#fff" stroke="#7a4a06" stroke-width="3" stroke-linejoin="round"/><path d="M-15-3H15M-6-3L0 18L6-3L0-17Z" fill="none" stroke="#7a4a06" stroke-width="2"/></g>`
      + shine(96, 104, 1.2, '#fff6c8') + shine(816, 296, 1.4, '#fff6c8') + shine(790, 92, .8, '#fff') + shine(140, 316, .8, '#fff') + word;
  } },
  { id: 'train', n: 'Night Train', who: 'g', c: '#17b8c8', d: '#ff8a1f', say: 'A whole car, done before sunrise.', art(name, wall) {
    const [bw, bh] = wall ? [258, 122] : [690, 224], P = piece(name, 'burner', bw, bh, { up: 1, gap: -34, bounce: 38, tilt: 6, lead: 830, big: 1.12, skew: -7, max: wall ? .2 : .36 }), i = P.id, s = P.T.s, deep = [...Array(9)].map((_, k) => 90 - k * 10);
    const word = `<g transform="translate(${wall ? '146 96' : '438 202'}) rotate(-2) scale(${s.toFixed(4)})">
      ${P.every(`fill="#fff" stroke="#fff" stroke-width="${wall ? 130 : 122}" stroke-linejoin="round" transform="translate(40 40)"`)}
      ${P.every('fill="#1a1030" stroke="#1a1030" stroke-width="86" stroke-linejoin="round" transform="translate(92 92)"')}${P.every('fill="#1a1030" stroke="#1a1030" stroke-width="86" stroke-linejoin="round" transform="translate(46 46)"')}
      ${deep.map((q, k) => P.every(`fill="${k < 8 ? '#0b7f96' : '#17b8c8'}" stroke="${k < 8 ? '#0b7f96' : '#17b8c8'}" stroke-width="26" transform="translate(${q} ${q})"`)).join('')}
      ${wall ? '' : arrow(P.T, 1) + arrow(P.T, -1)}
      ${P.T.all.map((l, k) => `<g>${P.use(k, 'fill="#1a1030" stroke="#1a1030" stroke-width="56" stroke-linejoin="round"')}${P.use(k, `fill="url(#${i}f)"`)}<g clip-path="url(#${i}c${k})"><g transform="translate(${l.x.toFixed(0)} ${l.y.toFixed(0)})"><path d="M-80 -120C${(l.w * .2).toFixed(0)} -250 ${(l.w * .45).toFixed(0)} -40 ${(l.w + 80).toFixed(0)} -190V80H-80Z" fill="#ff3d8a"/><path d="M-80 -120C${(l.w * .2).toFixed(0)} -250 ${(l.w * .45).toFixed(0)} -40 ${(l.w + 80).toFixed(0)} -190" stroke="#fff" stroke-width="16" fill="none"/><circle cx="${(l.w * .3).toFixed(0)}" cy="-330" r="42" fill="#fff6a8" opacity=".9"/><circle cx="${(l.w * .68).toFixed(0)}" cy="-250" r="26" fill="#fff6a8" opacity=".9"/><circle cx="${(l.w * .72).toFixed(0)}" cy="-60" r="30" fill="#ffb3d4" opacity=".9"/></g>${P.use(k, 'fill="none" stroke="#fff" stroke-width="24" transform="translate(13 15)" stroke-opacity=".9"')}${P.use(k, 'fill="none" stroke="#1a1030" stroke-width="20"')}</g></g>`).join('')}
    </g>`;
    const defs = `<defs>${P.defs}${P.clip}<linearGradient id="${i}f" gradientUnits="userSpaceOnUse" x1="0" y1="${-P.T.h / 2}" x2="0" y2="${P.T.h / 2}"><stop offset="0" stop-color="#ffe23a"/><stop offset=".6" stop-color="#ff8a1f"/><stop offset="1" stop-color="#ff5a1f"/></linearGradient>${grad(i + 's', [[0, '#c9d2dc'], [.5, '#aab6c4'], [1, '#8794a6']])}</defs>`;
    if (wall) return defs + word;
    let ribs = ''; for (let x = 0; x < 900; x += 18) ribs += `M${x} 74V352`;
    const cw = Math.max(230, P.T.w * s) / 2 + 2, ch = Math.max(120, P.T.h * s) / 2 - 12, puff = [], per = 4 * (cw + ch), n = Math.round(per / 66); /* puffs walk around the edge, evenly */
    for (let k = 0; k < n; k++) { let d = k / n * per; const go = [[2 * cw, 1, 0], [2 * ch, 0, 1], [2 * cw, -1, 0], [2 * ch, 0, -1]]; let x = 448 - cw, y = 208 - ch; for (const [len, a, b] of go) { const t = Math.min(d, len); x += a * t; y += b * t; d -= t; if (d <= 0) break; } puff.push([x, y, 49 + wob(k, 8) * 6]); }
    const cloud = (g, c) => puff.map(([x, y, r]) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(r + g).toFixed(0)}" fill="${c}"/>`).join('') + `<rect x="${(448 - cw).toFixed(0)}" y="${(208 - ch).toFixed(0)}" width="${(cw * 2).toFixed(0)}" height="${(ch * 2).toFixed(0)}" fill="${c}"/>`;
    return defs + `<rect width="900" height="420" fill="#14101f"/><rect y="40" width="900" height="330" fill="url(#${i}s)"/><path d="${ribs}" stroke="#7d8a9c" stroke-width="3" opacity=".55"/><path d="M0 40H900M0 370H900" stroke="#4c5566" stroke-width="9"/><path d="M0 62H900M0 356H900" stroke="#e8edf3" stroke-width="3" opacity=".7"/>${[...Array(23)].map((_, k) => `<circle cx="${20 + k * 40}" cy="51" r="3.5" fill="#5b6577"/><circle cx="${20 + k * 40}" cy="363" r="3.5" fill="#5b6577"/>`).join('')}<rect y="379" width="900" height="41" fill="#0c0914"/>${[120, 300, 600, 780].map(x => `<circle cx="${x}" cy="398" r="30" fill="#2c3242" stroke="#0a0810" stroke-width="6"/><circle cx="${x}" cy="398" r="10" fill="#7d8a9c"/>`).join('')}`
      + `<clipPath id="${i}cl">${cloud(0, '#000')}</clipPath>` + cloud(14, '#1a1030') + cloud(7, '#fff') + cloud(0, '#4a2ab8') + `<g clip-path="url(#${i}cl)">` + spit(448, 208, Math.max(150, cw * .8), 60, '#8a6af0', 4) + `</g>` + shine(448 - cw - 14, 208 - ch - 6, 1.1) + shine(448 + cw + 16, 208 + ch + 4, 1.2) + word;
  } }
];
/* the arrows burners shoot out of both ends */
const arrow = (T, dir) => {
  const l = dir > 0 ? T.all.filter(q => q.row === T.rows - 1).pop() : T.all[0]; if (!l) return ''; const x = dir > 0 ? l.x + l.w - 60 : l.x + 70, y = dir > 0 ? l.y - 130 : l.y - 560, d = `M${x.toFixed(0)} ${y.toFixed(0)}q${120 * dir} ${-60 * dir} ${190 * dir} ${20 * dir}`, tx = x + 190 * dir, ty = y + 20 * dir, h = `M${(tx - 40 * dir).toFixed(0)} ${(ty - 110).toFixed(0)}L${(tx + 130 * dir).toFixed(0)} ${(ty + 30 * dir).toFixed(0)}L${(tx - 70 * dir).toFixed(0)} ${(ty + 110).toFixed(0)}Z`;
  return `<g stroke-linejoin="round" stroke-linecap="round"><g fill="none" stroke="#1a1030" stroke-width="150"><path d="${d}"/></g><path d="${h}" fill="#1a1030" stroke="#1a1030" stroke-width="70"/><path d="${d}" fill="none" stroke="#ffe23a" stroke-width="88"/><path d="${h}" fill="#ffe23a" stroke="#ffe23a" stroke-width="8"/></g>`;
};
const gangStyle = id => GANGSTYLES.find(s => s.id === id) || GANGSTYLES[0];
const gangArt = (name, id, wall = 0) => { const st = gangStyle(id), [w, h] = wall ? [300, 200] : [900, 420]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${safe(name)}">${st.art(name, wall)}</svg>`; };

/* your colors on your own back: hoodie in the first one, hat in the second */
for (const s of GANGSTYLES) LOOKS['you_me_' + s.id] = { ...LOOKS.you, shirt: s.c, hatc: s.d };
/* open ground near where you start and on Main Block, for your name to go up as soon as you have one */
for (const [zid, near] of [['stoop', ZONES.stoop.start], ['block', ZONES.block.home]]) {
  const z = ZONES[zid], ox = z.gx * ZW, oy = z.gy * ZH; let best = null, bd = 1e9;
  for (let y = oy + 2; y < oy + ZH - 6; y++) for (let x = ox + 2; x < ox + ZW - 4; x++) {
    let ok = true; for (let b = 0; b < 2 && ok; b++) for (let a = 0; a < 3 && ok; a++) ok = at(x + a, y + b) === GROUND && !npcs.some(n => Math.abs(n.x - x - a) < 1 && Math.abs(n.y - y - b) < 1);
    /* a tall roof further down the street would cover it up */
    for (let b = 2; b < 6 && ok; b++) for (let a = 0; a < 3 && ok; a++) ok = ![WALL, SOLID, DOOR].includes(at(x + a, y + b)) && !objs.some(o => x + a >= o.x && x + a < o.x + (o.w || 1) && y + b === o.y);
    if (!ok) continue; const d = Math.abs(x + 1 - near[0]) + Math.abs(y - near[1]); if (d >= 2 && d < bd) { bd = d; best = [x, y]; }
  }
  if (best) TAGSPOTS.push({ x: best[0], y: best[1], gang: 'me' });
}
Object.assign(self, { GANGMAX, GANGSTYLES, gangStyle, gangArt, cutName, safe });
}
