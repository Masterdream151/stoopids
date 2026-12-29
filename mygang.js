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
  } },
  { id: 'air', n: 'Airbrush Baby', who: 'girl', c: '#b07af2', d: '#5fdcec', say: 'Straight off a T-shirt at the mall.', art(name, wall) {
    const [bw, bh] = wall ? [262, 118] : [770, 218], P = piece(name, 'script', bw, bh, { gap: -34, lead: 900, big: 1.08, max: wall ? .2 : .36 }), i = P.id, s = P.T.s, W = P.T.w / 2, H = P.T.h / 2;
    /* the tail under the name, in one stroke like a signature */
    const tail = `M${(-W * .86).toFixed(0)} ${(H + 120).toFixed(0)}C${(-W * .3).toFixed(0)} ${(H - 10).toFixed(0)} ${(W * .3).toFixed(0)} ${(H + 250).toFixed(0)} ${(W * .98).toFixed(0)} ${(H + 20).toFixed(0)}`, swoop = (c, w, a = '') => `<path d="${tail}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${a}/>`;
    const lay = (c, w, a = '') => `<g ${a}>${swoop(c, 40 + w)}${P.every(`fill="${c}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"`)}</g>`, FADE = [[0, '#2fe6f0'], [.3, '#5fb4ff'], [.58, '#b678ff'], [.8, '#ff6fd2'], [1, '#ff8fb0']].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
    const word = `<g transform="translate(${wall ? '150 88' : '450 190'}) rotate(-4) scale(${s.toFixed(4)})">
      ${wall ? '' : [330, 285, 240, 200, 165, 135].map(q => lay('#fff', q, 'opacity=".075"')).join('')}${lay('#2a0f63', 96, 'transform="translate(34 44)" opacity=".5"')}
      ${lay('#fff', wall ? 118 : 104)}${lay('#2a0f63', 70)}${swoop(`url(#${i}f)`, 40)}${P.T.all.map((l, k) => P.use(k, `fill="url(#${i}f${k})"`)).join('')}
      <g clip-path="url(#${i}all)">${P.every('fill="none" stroke="#3d1791" stroke-width="74" stroke-opacity=".2" transform="translate(-20 -24)"')}${P.every('fill="none" stroke="#3d1791" stroke-width="38" stroke-opacity=".22" transform="translate(-16 -20)"')}${P.every('fill="none" stroke="#fff" stroke-width="34" stroke-opacity=".4" transform="translate(20 26)"')}${P.every('fill="none" stroke="#fff" stroke-width="13" stroke-opacity=".95" transform="translate(20 26)"')}</g>
    </g>`;
    const defs = `<defs>${P.defs}<clipPath id="${i}all">${P.T.all.map((l, k) => P.use(k)).join('')}</clipPath><linearGradient id="${i}f" gradientUnits="userSpaceOnUse" x1="${(-W).toFixed(0)}" y1="0" x2="${W.toFixed(0)}" y2="0">${FADE}</linearGradient>${P.T.all.map((l, k) => { /* a letter counts from its own corner, so the fade is moved to match */ const q = P.T.all.filter(z => z.row === l.row), a = q[0].x, b = q[q.length - 1].x + q[q.length - 1].w; return `<linearGradient id="${i}f${k}" gradientUnits="userSpaceOnUse" x1="${((a - l.x) / l.s).toFixed(0)}" y1="-700" x2="${((b - l.x) / l.s).toFixed(0)}" y2="0">${FADE}</linearGradient>`; }).join('')}${grad(i + 's', [[0, '#2f1a86'], [.45, '#8a4fd8'], [.75, '#f08ad6'], [1, '#ffc6b8']])}${fog(i + 'a', '#7af0ff', .8)}${fog(i + 'b', '#ffe0f4', .85)}${fog(i + 'c', '#4a22b0', .8)}</defs>`;
    if (wall) return defs + `<ellipse cx="150" cy="96" rx="146" ry="80" fill="url(#${i}b)" opacity=".55"/>` + word;
    const mist = [[90, 330, 230, 90], [330, 392, 260, 80], [600, 380, 270, 90], [830, 320, 220, 100]].map(q => `<ellipse cx="${q[0]}" cy="${q[1]}" rx="${q[2]}" ry="${q[3]}" fill="url(#${i}b)"/>`).join('');
    const fly = (x, y, k, r, a, b) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})" stroke="#2a0f63" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${[1, -1].map(m => `<g transform="scale(${m} 1)"><path d="M3-4C10-44 52-54 56-30C60-10 34 2 4 4Z" fill="${a}"/><path d="M4 4C30 2 46 16 38 32C30 46 8 34 3 10Z" fill="${b}"/><path d="M12-14C22-32 40-38 46-28M12 12C22 14 30 20 30 28" fill="none" stroke="#fff" stroke-width="4.500" opacity=".9"/><circle cx="46" cy="-24" r="4" fill="#fff" stroke="none"/></g>`).join('')}<path d="M0-12V20" stroke-width="9"/><path d="M-1-14Q-6-28-14-30M1-14Q6-28 14-30" fill="none" stroke-width="3.500"/></g>`;
    return defs + `<rect width="900" height="420" fill="url(#${i}s)"/><ellipse cx="170" cy="70" rx="300" ry="150" fill="url(#${i}a)" opacity=".55"/><ellipse cx="740" cy="60" rx="280" ry="150" fill="url(#${i}c)"/>` + mist + `<g transform="scale(.45)" opacity=".85">` + spit(1000, 460, 760, 150, '#ffffff', 21) + `</g>` + word
      + fly(104, 74, 1.02, -18, '#5fe6f4', '#ff8ad8') + fly(812, 350, .86, 20, '#ff9ade', '#8affea') + fly(838, 78, .56, 26, '#d9a0ff', '#7af0ff') + shine(210, 52, 1.1) + shine(700, 52, 1.2) + shine(72, 318, 1) + shine(616, 384, .8);
  } },
  { id: 'chrome', n: 'Lowrider', who: 'g', c: '#f2641a', d: '#c3d0e0', say: 'Chrome letters on candy paint. Three wheels.', art(name, wall) {
    const [bw, bh] = wall ? [264, 126] : [780, 226], P = piece(name, 'badge', bw, bh, { gap: -4, big: 1.14, lead: 830, max: wall ? .21 : .38 }), i = P.id, s = P.T.s;
    const glint = l => `<g transform="translate(${(l.x + l.w * .3).toFixed(0)} ${(l.y - 640 * l.s).toFixed(0)}) scale(${(1 / s).toFixed(3)})">${shine(0, 0, wall ? .5 : 1.7)}</g>`, A = P.T.all;
    const word = `<g transform="translate(${wall ? '148 94' : '446 178'}) scale(${s.toFixed(4)})">
      ${wall ? P.every('fill="#fff" stroke="#fff" stroke-width="122" stroke-linejoin="round" transform="translate(20 24)"') : ''}${P.every('fill="#1a0a14" stroke="#1a0a14" stroke-width="88" stroke-linejoin="round" transform="translate(52 56)"')}${P.every('fill="#1a0a14" stroke="#1a0a14" stroke-width="88" stroke-linejoin="round"')}
      ${[54, 44, 34, 24, 14].map((q, k) => P.every(`fill="${['#39465e', '#4b5a76', '#62738f', '#7d8fac', '#a3b3cb'][k]}" stroke="${['#39465e', '#4b5a76', '#62738f', '#7d8fac', '#a3b3cb'][k]}" stroke-width="34" stroke-linejoin="round" transform="translate(${q} ${q})"`)).join('')}
      ${P.every('fill="#fff" stroke="#fff" stroke-width="40" stroke-linejoin="round"')}${P.every('fill="#8fa3c0" stroke="#8fa3c0" stroke-width="16" stroke-linejoin="round" transform="translate(6 8)"')}
      ${P.T.all.map((l, k) => `${P.use(k, `fill="url(#${i}m)"`)}<g clip-path="url(#${i}c${k})"><path d="M${(l.x - 60).toFixed(0)} ${(l.y - 330 * l.s).toFixed(0)}q${(l.w * .3).toFixed(0)} -46 ${(l.w * .56).toFixed(0)} -6t${(l.w * .7).toFixed(0)} -16v70h-${(l.w * 1.3).toFixed(0)}Z" fill="#141a2e"/>${P.use(k, 'fill="none" stroke="#fff" stroke-width="22" stroke-opacity=".85" transform="translate(9 11)"')}${P.use(k, 'fill="none" stroke="#2b3654" stroke-width="16" stroke-opacity=".7"')}</g>`).join('')}${glint(A[0])}${A.length > 2 ? glint(A.filter(l => !l.row).pop()) : ''}
    </g>`;
    const defs = `<defs>${P.defs}${P.clip}<linearGradient id="${i}m" gradientUnits="userSpaceOnUse" x1="0" y1="-720" x2="0" y2="10">${[[0, '#2f6fc4'], [.22, '#8fc4f2'], [.46, '#f4fbff'], [.54, '#141a2e'], [.62, '#6e4a34'], [.8, '#e6b98a'], [1, '#fffaf0']].map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>${fog(i + 'a', '#ffb347', .95)}${fog(i + 'b', '#ffe9b0', .7)}${grad(i + 't', [[0, '#f4f8ff'], [.35, '#9fb0c8'], [.5, '#3a465e'], [.62, '#c9d6e8'], [1, '#6d7e9a']])}</defs>`;
    if (wall) return defs + word;
    const wheel = (x, r) => `<g transform="translate(${x} 412)"><circle r="${r}" fill="#120a10"/><circle r="${r * .84}" fill="none" stroke="#fff6ea" stroke-width="${r * .07}"/><circle r="${r * .7}" fill="#2a2f40" stroke="url(#${i}t)" stroke-width="${r * .1}"/><g stroke="#dfe8f5" stroke-width="2.600">${[...Array(36)].map((_, k) => { const a = k * Math.PI / 18, q = a + (k % 2 ? .5 : -.5); return `<path d="M${(Math.cos(q) * r * .17).toFixed(1)} ${(Math.sin(q) * r * .17).toFixed(1)}L${(Math.cos(a) * r * .66).toFixed(1)} ${(Math.sin(a) * r * .66).toFixed(1)}"/>`; }).join('')}</g><circle r="${r * .2}" fill="url(#${i}t)" stroke="#120a10" stroke-width="3"/><circle r="${r * .08}" fill="#fff"/></g>`;
    const pin = `<g fill="none" stroke-linecap="round">${['', 'translate(900 0) scale(-1 1)'].map(t => `<g transform="${t}"><path d="M450 352C380 352 330 330 262 330C214 330 206 372 240 374C264 375 262 346 236 350M450 362C390 366 350 392 300 392M450 34C360 34 300 62 214 48C150 38 150 84 184 82C204 80 198 58 180 64" stroke="#ffe7b8" stroke-width="4"/><path d="M450 370C420 376 400 390 380 404M450 24C330 22 250 40 150 26C96 20 60 40 40 70" stroke="#8fe0ff" stroke-width="3"/><circle cx="262" cy="330" r="5" fill="#ffe7b8" stroke="none"/><circle cx="40" cy="70" r="5" fill="#8fe0ff" stroke="none"/></g>`).join('')}<path d="M450 336Q458 352 450 372Q442 352 450 336Z" fill="#ffe7b8" stroke="none"/></g>`;
    return defs + `<rect width="900" height="420" fill="#8a1c04"/><ellipse cx="450" cy="120" rx="620" ry="290" fill="url(#${i}a)"/><ellipse cx="300" cy="70" rx="360" ry="90" fill="url(#${i}b)"/>` + `<g transform="scale(.4)">` + spit(700, 330, 860, 420, '#ffd58a', 11) + spit(1600, 640, 860, 420, '#ffb05a', 12) + spit(1200, 420, 1000, 160, '#fff4d8', 13) + `</g>` + pin
      + `<rect y="-4" width="900" height="16" fill="url(#${i}t)" stroke="#1a0a14" stroke-width="3"/>` + wheel(104, 100) + wheel(796, 100) + word + shine(850, 214, .8) + shine(48, 250, .7);
  } },
  { id: 'money', n: 'Fresh Print', who: 'g', c: '#2f9a50', d: '#e8efcf', say: 'Still warm. Do not hold it up to the light.', art(name, wall) {
    const [bw, bh] = wall ? [262, 122] : [650, 226], P = piece(name, 'block', bw, bh, { up: 1, gap: 14, lead: 850, max: wall ? .2 : .34 }), i = P.id, s = P.T.s, G0 = '#0c3a20';
    let cut = ''; for (let y = -P.T.h / 2 - 60; y < P.T.h / 2 + 60; y += 34) cut += `M${(-P.T.w / 2 - 60).toFixed(0)} ${y.toFixed(0)}H${(P.T.w / 2 + 60).toFixed(0)}`;
    const word = `<g transform="translate(${wall ? '146 94' : '446 196'}) scale(${s.toFixed(4)})">
      ${wall ? P.every('fill="#f3f6e2" stroke="#f3f6e2" stroke-width="140" stroke-linejoin="round" transform="translate(36 40)"') : P.every('fill="#eef4dc" stroke="#eef4dc" stroke-width="170" stroke-linejoin="round" transform="translate(36 40)"')}
      ${[90, 78, 66, 54, 42, 30, 18].map((q, k) => P.every(`fill="${k % 2 ? '#7fbb84' : G0}" stroke="${k % 2 ? '#7fbb84' : G0}" stroke-width="30" stroke-linejoin="round" transform="translate(${q} ${q})"`)).join('')}
      ${P.every(`fill="${G0}" stroke="${G0}" stroke-width="58" stroke-linejoin="round"`)}${P.every('fill="#f3f6e2" stroke="#f3f6e2" stroke-width="22" stroke-linejoin="round"')}${P.every(`fill="url(#${i}f)"`)}
      <g clip-path="url(#${i}all)"><path d="${cut}" stroke="${G0}" stroke-width="13" opacity=".5"/>${P.every('fill="none" stroke="#c8ecb4" stroke-width="26" transform="translate(15 17)" stroke-opacity=".95"')}${P.every(`fill="none" stroke="${G0}" stroke-width="18"`)}</g>
    </g>`;
    const defs = `<defs>${P.defs}<clipPath id="${i}all">${P.T.all.map((l, k) => P.use(k)).join('')}</clipPath><linearGradient id="${i}f" gradientUnits="userSpaceOnUse" x1="0" y1="${-P.T.h / 2}" x2="0" y2="${P.T.h / 2}"><stop offset="0" stop-color="#6fd07a"/><stop offset=".55" stop-color="#2f9a50"/><stop offset="1" stop-color="#176a38"/></linearGradient>${fog(i + 'a', '#ffffff', .9)}</defs>`;
    if (wall) return defs + word;
    /* the curly line work: wheels inside wheels, drawn with one pen */
    const spiro = (cx, cy, R, r, n, c, w, o = 1) => { let d = ''; for (let k = 0; k <= 360; k++) { const a = k * Math.PI / 180, q = R + r * Math.sin(a * n); d += `${k ? 'L' : 'M'}${(cx + Math.cos(a) * q).toFixed(1)} ${(cy + Math.sin(a) * q).toFixed(1)}`; } return `<path d="${d}Z" fill="none" stroke="${c}" stroke-width="${w}" opacity="${o}"/>`; };
    let wave = ''; for (let k = 0; k < 22; k++) { const y = 26 + k * 17.5; wave += `M30 ${y}`; for (let x = 30; x < 870; x += 60) wave += `q15 ${k % 2 ? 16 : -16} 30 0t30 0`; }
    const ros = (x, y) => `<g>${`<circle cx="${x}" cy="${y}" r="53" fill="#eef4dc" stroke="${G0}" stroke-width="4"/>`}${spiro(x, y, 42, 7, 24, '#2f9a50', 1.6)}${spiro(x, y, 42, -7, 24, '#2f9a50', 1.6)}${spiro(x, y, 32, 5, 16, '#176a38', 1.6)}<circle cx="${x}" cy="${y}" r="26" fill="#176a38" stroke="#eef4dc" stroke-width="3"/><path transform="translate(${x - 1} ${y + 12.500}) scale(.036)" d="${LETTERS.block['$'][1]}" fill="#eef4dc" stroke="none"/></g>`.replace('translate(' + (x - 1), 'translate(' + (x - LETTERS.block['$'][0] * .018).toFixed(1));
    const small = (y, t) => `<g transform="translate(450 ${y})"><rect x="-172" y="-15" width="344" height="30" rx="4" fill="#eef4dc" stroke="${G0}" stroke-width="3"/><text y="6.500" text-anchor="middle" font-family="Rubik,system-ui,sans-serif" font-weight="900" font-size="18" letter-spacing="3" fill="${G0}">${t}</text></g>`;
    return defs + `<rect width="900" height="420" fill="#0c3a20"/><rect x="12" y="12" width="876" height="396" rx="10" fill="#d5e5bd"/><path d="${wave}" fill="none" stroke="#8fbf8a" stroke-width="2"/><ellipse cx="450" cy="205" rx="360" ry="170" fill="url(#${i}a)"/>` + [0, 1, 2].map(k => spiro(450, 205, 150 - k * 18, 26, 18 + k * 6, '#6fae74', 1.8, .6)).join('')
      + `<rect x="25" y="25" width="850" height="370" rx="6" fill="none" stroke="${G0}" stroke-width="5"/><rect x="34" y="34" width="832" height="352" rx="4" fill="none" stroke="#2f9a50" stroke-width="7" stroke-dasharray="3 5"/><rect x="43" y="43" width="814" height="334" rx="3" fill="none" stroke="${G0}" stroke-width="2.500"/>` + ros(76, 76) + ros(824, 76) + ros(76, 344) + ros(824, 344) + small(45, 'STOOPID CITY BANK') + small(376, 'GOOD FOR ONE SANDWICH') + word;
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
