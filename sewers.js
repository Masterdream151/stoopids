/* ============================================================
   THE SEWERS: bad tunnels, dug by somebody with no plan. Every
   area has one manhole. Once you have the flashlight, stepping
   on a manhole asks if you want to climb down.

   There are four separate digs, and each one joins four areas
   that are nowhere near each other, so you never pop up next door.
   Nothing down there tells you where a ladder comes out.

   To change who lives in one, edit `wild` ([id, weight], like the
   weeds in world.js). The tunnels are dug from `seed`, so they are
   the same for everybody. Loads after gangs.js, before roomart.js.
   ============================================================ */
const DIGS = [
  { id: 'sew0', seed: 41, out: ['market', 'courts', 'stoop', 'hoa'], lv: [36, 40], wild: [[40, 5], [37, 5], [4, 4], [12, 4], [31, 3], [22, 3]],
    loot: ['golden', 'feed', 'protein', 'revive', 'biohaz', 'bec'], hint: 'Somebody is banging on a pipe down here.', key: 'gus' },
  { id: 'sew1', seed: 77, out: ['towers', 'freezer', 'bingo', 'park'], lv: [37, 41], wild: [[47, 5], [24, 4], [16, 4], [54, 4], [11, 4], [13, 3]],
    loot: ['golden', 'phone', 'protein', 'feed', 'biohaz', 'bail'], hint: 'You can hear a toilet running. It has been running for years.', room: 'G', who: 78 },
  { id: 'sew2', seed: 123, out: ['warehouse', 'rows', 'spin', 'subway'], lv: [38, 43], wild: [[59, 5], [58, 4], [14, 4], [39, 4], [52, 4], [57, 3]],
    loot: ['golden', 'feed', 'protein', 'brass', 'biohaz', 'revive'], hint: 'It smells different in here. Worse. Somehow worse.', key: 'mask' },
  { id: 'sew3', seed: 208, out: ['junkyard', 'block', 'bodega', 'rooftops'], lv: [40, 45], wild: [[51, 5], [12, 4], [34, 4], [55, 4], [6, 4], [53, 3]],
    loot: ['golden', 'golden', 'protein', 'bec', 'biohaz', 'protein'], hint: 'There is a green light flickering somewhere.', room: 'V', who: 79 }
];
/* chains you need before an area is open. A lid will not lift under a barricade you have not earned */
const LID_NEED = { stoop: 0, block: 0, park: 0, rows: 0, market: 1, bodega: 1, courts: 2, freezer: 2, spin: 2, warehouse: 3, towers: 4, junkyard: 4, bingo: 4, rooftops: 6, subway: 7, hoa: 8 };
Object.assign(LOOKS, {
  plumb: { skin: '#e0ab84', hair: '#5e3b1e', shirt: '#3a6ab0', pants: '#28406a', hat: 'cap', hatc: '#ffcf33' },
  tourist: { skin: '#f0c49b', hair: '#c98a2a', shirt: '#ff8ac0', pants: '#d8c08a', hat: 'cap', hatc: '#fffaf0' },
  digger: { skin: '#8d5534', hair: '#2a1836', shirt: '#7a5a3a', pants: '#4a3a2a', hat: 'cap', hatc: '#ffcf33' },
  mush: { skin: '#b97a4d', hair: '#e8e4ee', shirt: '#6a8a3a', pants: '#3a3448', hat: 'hood' },
  wader: { skin: '#eabb90', hair: '#7a3b1e', shirt: '#2f8a6a', pants: '#1f5a48', hat: 'beanie', hatc: '#2a4a3a' }
});
/* who you meet, by dig */
const DWELLERS = [
  [{ id: 'gus', n: 'Unlicensed Plumber Gus', look: 'plumb', team: [[37, 39], [39, 40], [31, 41]], hi: ['Who sent you? The city? I am NOT with the city. I have a van.', 'You want this valve handle? It opens the big grate. I closed the big grate. You do NOT want what is behind the big grate. Fight me for it.'], bye: 'It is a fish. That is all I will say. It is a fish, and it is upset.' },
   { id: 'dale', n: 'Lost Tourist Dale', look: 'tourist', team: [[4, 38], [40, 39]], hi: ['Excuse me! Is this the museum? I paid forty dollars.'], bye: 'I am leaving this museum one star.' }],
  [{ id: 'spore', n: 'Mushroom Greg', look: 'mush', team: [[47, 40], [24, 40], [47, 41]], hi: ['I grow them down here. No sun, no rent, no witnesses.', 'You stepped on Brian.'], bye: 'Brian would have wanted this.' },
   { id: 'digA', n: 'The Guy Who Dug This', look: 'digger', team: [[17, 40], [51, 41]], hi: ['Do you like it? I did it with a spoon. I was going for left.'], bye: 'I have no idea where any of them come out either.' }],
  [{ id: 'wade', n: 'Knee Deep Denise', look: 'wader', team: [[59, 41], [58, 42], [39, 42]], hi: ['I dropped my ring down here in 2016. It is a whole lifestyle now.'], bye: 'If you find a ring, it is mine. If you find a finger, it is also mine.' },
   { id: 'cuz', n: 'Cousin Of The Guy Who Dug This', look: 'digger', team: [[34, 42], [57, 42]], hi: ['He told you he did this alone? With a SPOON? I was the FORK.'], bye: 'Tell him he owes me a fork.' }],
  [{ id: 'flash', n: 'Dead Battery Doug', look: 'hood', team: [[51, 43], [12, 44], [52, 44]], hi: ['Turn that light off. My eyes have adjusted. I have not seen a light since spring.'], bye: 'Okay. It is kind of nice, actually. Leave it on.' },
   { id: 'intern', n: 'Hazmat Intern Todd', look: 'plumb', team: [[53, 43], [55, 44], [12, 45]], hi: ['They told me to wait here for Matt. That was eleven years ago. I am still an intern.'], bye: 'If you see Matt, tell him I did the paperwork.' }]
];

/* ---------- the digging ---------- */
function digOut(d, n) {
  const W0 = 54, H0 = 48, G0 = [...Array(H0)].map(() => Array(W0).fill('#')); let s = d.seed * 7919; const rn = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  let keep = null; const at0 = (x, y) => G0[y]?.[x] ?? '#', inK = (x, y) => keep && x >= keep[0] && x <= keep[2] && y >= keep[1] && y <= keep[3], set = (x, y, c) => { if (!inK(x, y) && x > 1 && y > 2 && x < W0 - 2 && y < H0 - 2) G0[y][x] = c; }, blob = (x, y, r) => { for (let b = Math.floor(y - r); b <= y + r; b++) for (let a = Math.floor(x - r); a <= x + r; a++) if (Math.hypot(a - x, b - y) <= r + .15) set(a, b, '.'); };
  /* one drunk digger, more or less heading somewhere */
  const dig = (x, y, tx, ty, steps = 400, wob = 1.25) => { let a = Math.atan2(ty - y, tx - x), drift = 0; for (let i = 0; i < steps; i++) { const want = Math.atan2(ty - y, tx - x), far = Math.hypot(tx - x, ty - y); if (far < 1.2) break; drift = drift * .86 + (rn() - .5) * wob; a = want + (far > 5 ? drift * 1.5 : 0); x += Math.cos(a) * .7; y += Math.sin(a) * .7; x = Math.max(4, Math.min(W0 - 5, x)); y = Math.max(5, Math.min(H0 - 5, y)); blob(x, y, rn() < .06 ? 2.2 : 1.05); } return [x, y]; };
  /* ladders sit all over the place, and the tunnel visits them in an order that makes no sense above ground */
  const spots = [[8, 9], [45, 10], [9, 38], [44, 38]], order = [[0, 3, 1, 2], [2, 1, 0, 3], [1, 2, 3, 0], [3, 0, 2, 1]][n % 4], L0 = order.map(i => [spots[i][0] + Math.floor(rn() * 5) - 2, spots[i][1] + Math.floor(rn() * 4) - 1]);
  for (const [x, y] of L0) blob(x, y, 1.8); for (let i = 0; i < 3; i++) dig(...L0[i], ...L0[i + 1]);
  const floors = () => { const o = []; for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) if (at0(x, y) !== '#') o.push([x, y]); return o; };
  const triggers = [], npcs = [], items = []; let boss = null;
  /* the room at the back: one way in, and it is shut */
  if (d.room) { let best = null; for (let y = 4; y < H0 - 11; y++) for (let x = 3; x < W0 - 12; x++) { let ok = 1; for (let b = -1; b < 9 && ok; b++) for (let a = -1; a < 10; a++) if (at0(x + a, y + b) !== '#') { ok = 0; break; } if (!ok) continue; const cx = x + 4; let l = 0; while (l < 12 && at0(cx, y + 7 + l) === '#') l++; if (l > 11 || l < 3 || y + 7 + l > H0 - 3) continue; let clean = 1; for (let b = 0; b < l; b++) if (at0(cx - 1, y + 7 + b) !== '#' || at0(cx + 1, y + 7 + b) !== '#') { if (b < 3) clean = 0; } if (!clean) continue; const sc = rn() + Math.min(...L0.map(q => Math.hypot(q[0] - cx, q[1] - y))) / 12 - l * .05; if (!best || sc > best.sc) best = { x, y, cx, l, sc }; }
    if (!best) throw Error('no room in ' + d.id); const { x, y, cx, l } = best; for (let b = 0; b < 7; b++) for (let a = 0; a < 9; a++) if (!((a < 1 || a > 7) && (b < 1 || b > 5)) && b > 0) set(x + a, y + b, b > 1 && (a < 2 || a > 6) ? '~' : '.'); for (let b = 0; b < l; b++) set(cx, y + 7 + b, '.');
    G0[y + 8][cx] = d.room; triggers.push({ x: cx, y: y + 8, act: d.room === 'G' ? 'grate' : 'gas', label: 'Look' }); keep = [x - 1, y - 1, x + 9, y + 9]; boss = { id: 'tox', x: cx, y: y + 3, dir: 0, crit: d.who, act: 'toxic', n: DEX[d.who].name }; npcs.push(boss); }
  for (let i = 0; i < 5; i++) { const f = floors(), [x, y] = f[Math.floor(rn() * f.length)], a = rn() * 6.28, l = 8 + rn() * 7; dig(x, y, Math.max(5, Math.min(W0 - 6, x + Math.cos(a) * l)), Math.max(6, Math.min(H0 - 6, y + Math.sin(a) * l)), 26, 1.7); }
  /* a wall one tile thin would look like a mistake, even here */
  for (let k = 0; k < 2; k++) for (let y = 3; y < H0 - 3; y++) for (let x = 2; x < W0 - 2; x++) if (at0(x, y) === '#' && at0(x, y - 1) !== '#' && at0(x, y + 1) !== '#') set(x, y, '.');
  /* ladders: up the wall, right above a bit of floor */
  const lids = {}; L0.forEach(([x, y], i) => { let b = null; for (let Y = 3; Y < H0 - 3; Y++) for (let X = 3; X < W0 - 3; X++) if (at0(X, Y) === '#' && at0(X, Y + 1) === '.' && at0(X, Y - 1) === '#' && at0(X - 1, Y) === '#' && at0(X + 1, Y) === '#') { const q = Math.hypot(X - x, Y - y); if (!b || q < b[2]) b = [X, Y, q]; } G0[b[1]][b[0]] = 'd'; lids[d.out[i]] = [b[0], b[1]]; triggers.push({ x: b[0], y: b[1], act: 'ladder', label: 'Climb', z: d.out[i] }); });
  const LD = Object.values(lids), farL = (x, y) => Math.min(...LD.map(q => Math.abs(q[0] - x) + Math.abs(q[1] - y))), open = (x, y) => '.~'.includes(at0(x, y));
  /* sludge, in puddles that sometimes fill the whole tunnel */
  const f0 = floors().filter(([x, y]) => at0(x, y) === '.'), goal = f0.length * .34; let wet = 0; for (let t = 0; t < 200 && wet < goal; t++) { const c = f0[Math.floor(rn() * f0.length)]; if (farL(...c) < 5) continue; const q = [c], size = 9 + rn() * 16; let k = 0; while (q.length && k < size) { const [x, y] = q.splice(Math.floor(rn() * Math.min(3, q.length)), 1)[0]; if (at0(x, y) !== '.' || farL(x, y) < 4 || boss && Math.abs(x - boss.x) < 3 && y > boss.y - 3 && y < boss.y + 7) continue; G0[y][x] = '~'; k++; wet++; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([x + a, y + b]); } }
  /* things to find, and people, spread out as far as they will go */
  const taken = [...LD.map(q => [q[0], q[1] + 1]), ...(boss ? [[boss.x, boss.y + 2]] : [])], reach = skip => { const [sx, sy] = LD[0], seen = new Set([sx + ',' + (sy + 1)]), q = [[sx, sy + 1]]; while (q.length) { const [x, y] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + a) + ',' + (y + b); if (!seen.has(k) && (open(x + a, y + b)) && k !== skip) { seen.add(k); q.push([x + a, y + b]); } } } return seen; };
  const R1 = reach(''), room = ([x, y]) => boss && x > boss.x - 6 && x < boss.x + 6 && y > boss.y - 4 && y < boss.y + 6;
  const put = (stand) => { let b = null; for (const c of floors()) { const [x, y] = c, k = x + ',' + y; if (at0(x, y) !== '.' || !R1.has(k) || room(c)) continue; const m = Math.min(...taken.map(q => Math.abs(q[0] - x) + Math.abs(q[1] - y))); const w = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => !open(x + a, y + b)).length, sc = Math.min(m, 13) + w * 1.6 + rn() * 2.5; if (b && sc <= b.sc) continue; if (m < 3 || stand && reach(k).size !== R1.size - 1) continue; b = { x, y, sc }; } taken.push([b.x, b.y]); return b; };
  if (d.key === 'mask') { const p = put(); items.push({ ...p, item: 'gasmask', key: d.id + 'k' }); }
  for (const w of DWELLERS[n]) { const p = put(1), dir = [[0, 1], [0, -1], [-1, 0], [1, 0]].findIndex(([a, b]) => open(p.x + a, p.y + b)); npcs.push({ ...w, tid: w.id, id: 'sw' + w.id, x: p.x, y: p.y, dir, act: 'dweller' }); }
  d.loot.forEach((k, i) => { const p = put(); items.push({ x: p.x, y: p.y, item: k, key: d.id + 'i' + i }); });
  const bats = [...Array(5)].map(() => { const p = put(); return [p.x, p.y]; });
  return { id: d.id, name: 'The Sewers', sewer: 1, dig: d, n, interiorGrid: G0.map(r => r.join('')), props: [], npcs, triggers, lids, items, bats, spawnPos: [LD[0][0], LD[0][1] + 1], tune: 'sewer', hint: d.hint, encounterTable: { chance: .14, shiny: .025, wild: d.wild, lv: d.lv }, exteriorDoorPos: { zone: d.out[0] } };
}
const SEWERS = DIGS.map(digOut), SEWER_OF = {}; for (const l of SEWERS) for (const z in l.lids) SEWER_OF[z] = l;

/* ---------- up on the street ---------- */
/* one manhole for every area: out on the road, away from doors, people and barricades */
const MANHOLES = {};
{
  const busy = [...npcs.map(n => [n.x, n.y]), ...Object.keys(DOORS).map(k => k.split(',').map(Number)), ...Object.values(ZONES).flatMap(z => [z.home, z.start].filter(Boolean))], road = (x, y) => at(x, y) === PATH && self.REACH.has(y * W + x);
  for (const z of Object.values(ZONES)) { let b = null; for (let y = z.gy * ZH + 3; y < z.gy * ZH + ZH - 3; y++) for (let x = z.gx * ZW + 3; x < z.gx * ZW + ZW - 3; x++) { if (!road(x, y)) continue; const near = Math.min(...busy.map(q => Math.abs(q[0] - x) + Math.abs(q[1] - y))); if (near < 3) continue; const n = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].filter(([a, c]) => road(x + a, y + c)).length, sc = Math.min(near, 6) + n * .7 + hash(x, y, 88) * 2; if (!b || sc > b.sc) b = { x, y, sc }; } MANHOLES[z.id] = [b.x, b.y]; }
  /* the flashlight is lying in the Junkyard, as far off the road as it gets */
  const z = ZONES.junkyard; let b = null; for (const i of self.REACH) { const x = i % W, y = i / W | 0; if ((x / ZW | 0) !== z.gx || (y / ZH | 0) !== z.gy || y % ZH < 5 || ![GROUND, FLOWER].includes(at(x, y)) || z.lair && Math.hypot(z.lair[0] - x, z.lair[1] - y) < 6 || sacks.some(s => Math.abs(s.x - x) + Math.abs(s.y - y) < 4) || npcs.some(n => Math.abs(n.x - x) + Math.abs(n.y - y) < 4)) continue; let d = 8; for (let q = -7; q <= 7; q++) for (let p = -7; p <= 7; p++) if (at(x + p, y + q) === PATH) d = Math.min(d, Math.abs(p) + Math.abs(q)); const sc = d + hash(x, y, 91) * 2; if (!b || sc > b.sc) b = { x, y, sc }; }
  sacks.push({ x: b.x, y: b.y, item: 'flashlight', key: 'flashlight', pic: 'torch' });
}
const manholeAt = (x, y) => { const z = zoneAt(x, y), m = z && MANHOLES[z.id]; return m && m[0] === x && m[1] === y ? z.id : null; };

/* ---------- pictures. 100 units = 1 tile ---------- */
const SART = {
  manhole: [1, 1, () => `<ellipse cx="50" cy="54" rx="43" ry="36" fill="${K}" opacity=".35"/>` + B(el(50, 50, 41, 34), '#7c8296', '#4c5166', B(el(50, 49, 31, 25), '#686e82', '#4c5166', [30, 40, 50, 60, 70].map(x => L(`M${x} 32V66`, 3, '#4c5166')).join('') + L('M20 42H80M20 56H80', 3, '#4c5166'), 2.6) + hi(30, 30, 8, 3, -30), 4) + dots([[36, 49, 3.6], [64, 49, 3.6]], K)],
  torch: [1, 1, () => F('M58 50L112 14V100L58 72Z', '#fff3a0', .55) + R(B(bx(6, 48, 40, 22, 6), '#e0452f', '#96180f', L('M14 50V68M22 50V68', 3, '#96180f') + F(bx(8, 51, 36, 5, 2), '#fff', .35), 4) + B('M44 44L62 36V82L44 74Z', '#4a4458', '#2a2436', '', 4) + B(el(62, 59, 6, 21), '#fff6c0', '#ffd94a', '', 3.4) + B(bx(28, 42, 11, 8, 3), '#ffcf33', '#b07a08', '', 3), -8, 40, 60)],
  gasmask: [1, 1, () => `<ellipse cx="50" cy="90" rx="34" ry="7" fill="${K}" opacity=".3"/>` + B('M18 34C18 8 82 8 82 34C90 56 78 74 66 78H34C22 74 10 56 18 34Z', '#5a6a4a', '#36422a', '', 4) + B(el(34, 40, 13, 14), '#bfe8f0', '#6aa8b8', hi(30, 34, 4, 5, -20), 3.4) + B(el(66, 40, 13, 14), '#bfe8f0', '#6aa8b8', hi(62, 34, 4, 5, -20), 3.4) + B(el(50, 74, 15, 13), '#3a3448', '#1f1a2a', dots([[44, 72, 2], [50, 72, 2], [56, 72, 2], [47, 78, 2], [53, 78, 2]], '#8a84a0'), 3.6)],
  valve: [1, 1, () => `<ellipse cx="50" cy="94" rx="32" ry="6" fill="${K}" opacity=".3"/>` + `<circle cx="50" cy="48" r="36" fill="none" stroke="${K}" stroke-width="20"/><circle cx="50" cy="48" r="36" fill="none" stroke="#d8402c" stroke-width="12"/><path d="M22 30A36 36 0 0 1 44 13" stroke="#ff9a86" stroke-width="4" fill="none" stroke-linecap="round"/>` + [0, 60, 120].map(a => R(LL('M50 16V80', 7, '#c4301c'), a, 50, 48)).join('') + B(el(50, 48, 12), '#a8aec0', '#5e6478', B(bx(45, 43, 10, 10, 1), '#2a2436', '#15101c', '', 2), 3.6) + sloze(24, 76, 34, 16)],
  bat: [1, 1, () => `<ellipse cx="50" cy="82" rx="22" ry="6" fill="${K}" opacity=".3"/>` + R(B(bx(42, 22, 16, 9, 2), '#d9d3e0', '#8a84a0', '', 3.4) + B(bx(32, 30, 36, 50, 5), '#b8f031', '#5a8a10', F(bx(32, 30, 36, 14, 4), '#2a2436') + L('M52 48L43 62H54L47 74', 4.4), 3.8), 14, 50, 56)],
  stairs: [1, 1, () => F('M10 0H90V100H10Z', '#0c0912') + F('M22 0H78L90 100H10Z', '#fff3c0', .5) + LL('M30 -4V100M70 -4V100', 6, '#a8aec0') + LL('M30 14H70M30 36H70M30 58H70M30 80H70', 5, '#c8ccd8')],
  shut: [1, 1, () => F('M10 0H90V100H10Z', '#0c0912') + LL('M30 -4V100M70 -4V100', 6, '#6a6e80') + LL('M30 14H70M30 36H70M30 58H70M30 80H70', 5, '#7a7e90')],
  floor0: [1, 1, () => F('M0 0h100v100h-100Z', '#5c4632') + dots([[18, 24, 3], [64, 12, 2.4], [82, 58, 3.6], [36, 74, 2.6], [58, 88, 2]], '#463424') + dots([[44, 36, 2.6], [12, 62, 2], [74, 80, 2.4]], '#765c42')],
  floor1: [1, 1, () => F('M0 0h100v100h-100Z', '#5c4632') + B('M24 60q4-12 16-8q12 2 8 12q-10 8-24-4Z', '#7a6a5c', '#4c4036', '', 2.6) + dots([[74, 22, 3], [84, 80, 2.4], [14, 18, 2]], '#463424')],
  floor2: [1, 1, () => F('M0 0h100v100h-100Z', '#5c4632') + L('M14 34q14-8 26 2t28-4', 3, '#463424') + L('M42 78q12-6 24 0t22-2', 3, '#463424') + dots([[80, 40, 2.6]], '#765c42')],
  floor3: [1, 1, () => F('M0 0h100v100h-100Z', '#5c4632') + R(L('M26 50H74', 11) + L('M26 50H74', 6, '#eae2d0') + [[24, 45], [24, 55], [76, 45], [76, 55]].map(([x, y]) => B(el(x, y, 5.5), '#eae2d0', '#b8ae98', '', 2.4)).join(''), 24, 50, 50)],
  face0: [1, 1, () => F('M0 0h100v100h-100Z', '#3e2c20') + F('M0 0h100v16q-20 10-46 2t-54 4Z', '#291c14') + L('M8 46q14 6 26-2M52 62q16 4 32-4M20 80q10 4 22 0M66 32q10 3 20-2', 3.4, '#2c1f16') + dots([[44, 40, 5], [78, 80, 6], [14, 66, 4]], '#54402e')],
  face1: [1, 1, () => F('M0 0h100v100h-100Z', '#3e2c20') + F('M0 0h100v14q-30 12-56 4t-44 2Z', '#291c14') + [[6, 34], [40, 34], [22, 52], [56, 52], [6, 70], [40, 70]].map(([x, y]) => B(bx(x, y, 30, 15, 2), '#8a4a3a', '#5c2c20', '', 2.8)).join('')],
  face2: [1, 1, () => F('M0 0h100v100h-100Z', '#3e2c20') + F('M0 0h100v16q-24 8-50 2t-50 4Z', '#291c14') + B(el(50, 52, 27, 26), '#6a7080', '#40444f', B(el(50, 53, 18, 17), '#0d0a10', '#0d0a10', '', 2.6), 4) + B('M40 62q10 6 20 0l3 38h-24Z', '#8fd020', '#4f7a0c', '', 3)],
  face3: [1, 1, () => F('M0 0h100v100h-100Z', '#3e2c20') + F('M0 0h100v14q-30 8-54 2t-46 4Z', '#291c14') + LL('M20 4L24 100M80 2L74 100', 12, '#9a6a3a') + LL('M6 18L96 10', 13, '#a8743e') + dots([[22, 17, 2.6], [78, 12, 2.6]], K)],
  grate: [1, 1.4, () => B('M4 24Q50 -4 96 24V140H4Z', '#2a2436', '#15101c', '', 4) + [18, 34, 50, 66, 82].map(x => LL(`M${x} 26V138`, 6, '#a85a34')).join('') + LL('M6 62H94M6 108H94', 6, '#8a4626') + B(el(50, 86, 15), '#c4301c', '#7a140a', B(el(50, 86, 6), '#2a2436', '#15101c', '', 2.4), 3.4)]
};
const SEWER_SCENE = () => { const f = (k, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${SART[k][2]()}</g>`; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="560" fill="#1a120d"/><g opacity=".9">${[0, 1, 2, 3].map(i => f(['face0', 'face1', 'face3', 'face2'][i], i * 104 - 8, 150, 1.06)).join('')}${[0, 1, 2, 3].map(i => f(['face1', 'face0', 'face0', 'face1'][i], i * 104 - 8, 60, 1.06)).join('')}</g><path d="M0 0H400V96Q330 130 250 104T96 112T0 100Z" fill="#0d0908"/><path d="M0 250Q60 236 130 246T270 242T400 250V560H0Z" fill="#5c4632" stroke="${K}" stroke-width="5"/><path d="M-10 330Q70 300 150 322T330 312T420 334V420Q330 442 240 424T70 436T-10 420Z" fill="#6f9f16" stroke="${K}" stroke-width="5"/><path d="M20 340q30-12 60 0M210 336q26-10 60 2M120 398q30-10 70 2M300 392q24-8 50 0" stroke="#c4ec3a" stroke-width="5" fill="none" stroke-linecap="round"/>${[[90, 372, 9], [262, 366, 7], [180, 350, 5], [340, 372, 10]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#b8e84a" stroke="${K}" stroke-width="3"/>`).join('')}<radialGradient id="swL" cx=".5" cy=".52" r=".62"><stop offset=".35" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#050308" stop-opacity=".8"/></radialGradient><rect width="400" height="560" fill="url(#swL)"/></svg>`; };

/* ---------- everything that moves down there. rooms.js runs the walking and calls these ---------- */
function makeSewer(C, X) {
  const { g, say, toast, sfx, beep, sheet, ITEMS, wait, pick, calm } = C, S = () => C.S, R0 = X.R, h2 = (x, y, k = 1) => { const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return n - Math.floor(n); };
  let bat = 100, ang = Math.PI / 2, dk = null, warned = 0, from = '';
  /* a place you have already been stays open, even if it takes more chains now than it did then */
  const lifts = z => S().ribbons.length >= LID_NEED[z] || !!S().visited[z];
  const has = k => (S().bag[k] || 0) > 0, flag = k => !!S().beat[k], room = () => X.room, D4 = [[0, 1], [0, -1], [-1, 0], [1, 0]];
  const pics = () => Object.keys(SART).map(k => C.SPR['sw_' + k] ? 0 : C.raster('sw_' + k, C.wrap(SART[k][2](), SART[k][0], SART[k][1]), SART[k][0], SART[k][1]));
  /* a gate counts as wall until you have what opens it */
  const cell = c => c === 'G' ? flag('Svalve') ? '.' : 'd' : c === 'V' ? has('gasmask') ? '.' : 'd' : c;
  const gone = n => n.crit && (flag('X' + n.crit) || X.V.melted);
  const lvs = lv => { const up = Math.max(0, Math.min(10, C.topLv() - 4 - lv[1])); return [lv[0] + up, Math.min(C.MAXLV, lv[1] + up)]; };

  /* standing on a manhole */
  async function lid(z) {
    if (!has('flashlight')) { sfx.bump(); if (Date.now() - warned > 20000) { warned = Date.now(); await say('', ['A manhole cover. You lift it up. It is pitch black down there, and something breathed.', S().ribbons.length >= 4 ? 'You need a flashlight. Somebody must have thrown one out in the Junkyard.' : 'You are not going down there without a flashlight.']); } return; }
    if (await say('', [pick(['The manhole cover is loose. It smells like a dare.', 'You can hear dripping. And also chewing.', 'Warm air is coming up through the holes. You hate that.'])], ['Go down into the sewers', 'Keep walking']) !== 0) return;
    if (!C.alive().length) return say('', ['Your squad cannot even stand up. Do not bring them down there.']);
    const l = SEWER_OF[z], [x, y] = l.lids[z]; bat = 100; from = z; ang = Math.PI / 2; sfx.shake(); await X.enter(l.id, [x, y + 1, 0]);
    if (!flag('Sfirst')) { S().beat.Sfirst = 1; await say('', ['Somebody dug this by hand. Badly. It goes in every direction except a good one.', 'There are ladders down here. None of them say where they come out.', 'Stay out of the sludge unless you want company. And watch your battery.']); C.save(true); }
  }
  async function climb(t) {
    const z = t.z; if (!lifts(z)) { sfx.bump(); return say('', ['You climb up and push. The lid does not move. Something really heavy is parked on it.', 'Maybe with another chain, somebody up there would move it for you.']); }
    const wasNew = !S().visited[z], un = await C.flash('#fffbe6', calm ? 1 : 260); beep(150, .12, 'square', .04, 0, 210); X.shut(); C.go(...MANHOLES[z], 0); S().visited[z] = 1; C.zoneIn(z); C.input(); C.music('walk'); un(); C.goal(); C.save(true);
    toast(z === from ? pick(['You are right back where you started.', 'Same hole. You walked in a circle.']) : (wasNew ? 'New area: ' : '') + ZONES[z].n + pick(['. Of course it is.', '. Not where you wanted.', '! How is this ' + ZONES[z].n + '?', '. That makes no sense.']), 3200);
  }
  /* every step */
  function step() {
    const l = room(), x = R0.x, y = R0.y, B0 = bat; bat = Math.max(0, bat - .36); if (B0 > 20 && bat <= 20) toast('Your flashlight is dying.', 2200); if (B0 > 0 && !bat) { sfx.miss(); toast('The light went out. Keep walking. Do not look behind you.', 3200); }
    const b = l.bats.findIndex(q => q[0] === x && q[1] === y); if (b >= 0 && !X.V.bat?.[b]) { (X.V.bat ||= {})[b] = 1; bat = 100; sfx.item(); toast('Batteries! Your light is back to full.', 1900); }
    const it = l.items.find(q => q.x === x && q.y === y && !S().got[q.key]); if (it) { S().got[it.key] = 1; if (it.item === 'gasmask') return () => gotKey('gasmask', 'Gas mask', 'Somebody left a gas mask on a hook. The strap is still warm.', 'You can walk through the green gas now. There is something behind it, and it has been standing there a long time.'); sfx.item(); toast(`Found ${C.give(it.item)}! ${ITEMS[it.item].d}`, 3000); C.save(); }
    if (!bat && '.'.includes(l.interiorGrid[y][x]) && C.alive().length && Math.random() < .07) return async () => { sfx.start(); await C.battle({ foes: [C.make(X.roll(l.encounterTable.wild), C.rnd(...lvs(l.dig.lv)))], hi: 'Something grabbed your ankle in the dark!' }); };
    return null;
  }
  async function gotKey(k, title, a, b) { S().bag[k] = 1; sfx.catch(); C.save(true); C.goal(); await sheet(title, `<div style="width:130px;margin:4px auto 12px"><svg viewBox="-6 -6 122 112" width="130" aria-hidden="true">${(SART[k] || SART.torch)[2]()}</svg></div><p>${a}</p><p style="margin-top:8px">${b}</p>`, 0, 'Okay then'); }
  const ACTS = {
    ladder: t => climb(t),
    async grate() { if (has('valve')) { sfx.rumble(); await say('', ['The handle fits. You lean on it with everything you have.', 'The grate goes up. The toilet noise gets a lot louder.']); S().beat.Svalve = 1; C.save(true); C.goal(); return; } sfx.bump(); await say('', ['A big rusty grate. There is a valve next to it with no handle.', 'Behind it, a toilet flushes. Then it flushes again. Nobody is in there. Somebody is in there.']); },
    async gas() { sfx.bump(); await say('', ['Thick green gas. Your eyes are watering from here. Your eyebrows are gone.', 'You are not breathing that. Not without a mask.']); },
    async dweller(n) {
      const k = 'SW' + n.tid; if (flag(k)) return say(n.n, [n.bye]); if (!C.alive().length) return say(n.n, ['Your squad is laying down in a sewer. That is the lowest I have ever seen anybody.']);
      await say(n.n, n.hi); const d = room().dig.lv, r = await C.battle({ foes: n.team.map(([i, v]) => C.make(i, Math.min(C.MAXLV, v + lvs(d)[0] - d[0]))), trainer: { n: n.n } }); if (r !== 'win') return; S().beat[k] = 1; await say(n.n, [n.bye]);
      if (n.tid === 'gus') await gotKey('valve', 'Valve handle', 'Gus handed over the valve handle. He wiped it on his shirt first, and that made it worse.', 'It opens the big rusty grate. That grate is in a different tunnel, under a different part of the city. Good luck.'); C.save(true);
    },
    async toxic(n) {
      const id = n.crit, d = DEX[id]; if (gone(n)) return; sfx.rumble(); if (!C.alive().length) return say('', ['Your squad is in no shape for this.']); S().seen[id] = 1;
      await say(id === 78 ? 'Royal Flush' : 'Hazmatt', id === 78 ? ['YOU. I know that voice. "Bye bye, Goldie." You said that. TO ME.', 'You flushed a pet. The city raised a KING.'] : ['*wet breathing* ...Hey. Is it Monday?', 'I am supposed to clean this up. I think I AM this. Do you have a mop?']);
      if (await say('', [`${d.name} is level ${d.lv}. Your strongest is level ${C.topLv()}. There is only one of these. Start something?`], ['Start something', 'Back away slowly']) !== 0) return;
      const r = await C.battle({ foes: [C.make(id, d.lv)], toxic: 1, hi: id === 78 ? 'Royal Flush climbed up on the seat!' : 'Hazmatt stopped mopping!' });
      if (r === 'caught') { S().beat['X' + id] = 1; const cr = C.rep(350); toast(`${d.name} is yours. There is no other. +${C.big(cr)} street cred.`, 3600); }
      else if (r !== 'lose') { X.V.melted = 1; await say('', [r === 'win' ? `${d.name} melted into the floor. You can hear it putting itself back together.` : `${d.name} slid down a drain.`, 'It will be back here next time you come down.']); } C.save(true);
    }
  };

  /* ---------- drawing ---------- */
  const wob = (x, y, k) => (h2(x, y, k) - .5) * .16;
  function paint(now, ox, oy, T) {
    const G1 = room().interiorGrid, get = (x, y) => G1[y]?.[x] ?? '#', solid = c => c === '#', x0 = Math.floor(ox / T) - 1, x1 = Math.ceil((ox + C.vw) / T) + 1, y0 = Math.floor(oy / T) - 1, y1 = Math.ceil((oy + C.vh) / T) + 1, pic = (k, x, y) => { const a = C.SPR['sw_' + k]; if (a) g.drawImage(a.c, x * T - ox, y * T - oy, a.w * T + .6, a.h * T + .6); };
    g.fillStyle = '#1a120d'; g.fillRect(0, 0, C.vw, C.vh); const wet = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = get(x, y); if (c === '#') { if (!solid(get(x, y + 1))) { const v = h2(x, y, 3); pic('face' + (v < .62 ? 0 : v < .78 ? 1 : v < .88 ? 2 : 3), x, y); } continue; } if (c === 'd') { const t = X.trigAt(x, y); pic('face0', x, y); pic(t && lifts(t.z) ? 'stairs' : 'shut', x, y); continue; } const v = h2(x, y, 5); pic('floor' + (v < .6 ? 0 : v < .78 ? 1 : v < .985 ? 2 : 3), x, y); if (c === '~') wet.push([x, y]); }
    /* sludge: one lumpy puddle, with bubbles coming up */
    if (wet.length) { const on = (x, y) => get(x, y) === '~', sh = (gr, c) => { g.fillStyle = c; g.beginPath(); for (const [x, y] of wet) { const X1 = (x + .5) * T - ox, Y1 = (y + .5) * T - oy, r = T * (.66 + wob(x, y, 7) * .5) + gr; for (const [a, b] of [[1, 0], [0, 1]]) if (on(x + a, y + b)) g.rect(X1 - (a ? 0 : r * .86), Y1 - (b ? 0 : r * .8), a ? T : r * 1.72, b ? T : r * 1.6); if (on(x + 1, y) && on(x, y + 1) && on(x + 1, y + 1)) g.rect(X1, Y1, T, T); g.moveTo(X1 + r, Y1); g.ellipse(X1, Y1, r, r * .9, 0, 0, 7); } g.fill(); }; g.save(); g.beginPath(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (!solid(get(x, y)) && get(x, y) !== 'd') g.rect(x * T - ox, y * T - oy, T + .5, T + .5); g.clip(); sh(T * .06, K); sh(0, '#5f8d12'); sh(-T * .16, '#74a81a');
      for (const [x, y] of wet) { const p = h2(x, y, 9), t = calm ? .5 : (now / 2600 + p) % 1, X1 = (x + .25 + p * .5) * T - ox, Y1 = (y + .3 + h2(x, y, 11) * .4) * T - oy; g.strokeStyle = '#b8e84a'; g.lineWidth = T * .05; g.lineCap = 'round'; g.beginPath(); const q = calm ? 0 : Math.sin(now / 900 + x + y) * T * .05; g.moveTo(X1 - T * .16 + q, Y1); g.quadraticCurveTo(X1 + q, Y1 - T * .08, X1 + T * .16 + q, Y1); g.stroke(); if (p > .55 && t < .8) { const r = T * .11 * Math.min(1, t * 2.2); g.fillStyle = '#b8e84a'; g.strokeStyle = K; g.lineWidth = 2; g.beginPath(); g.arc(X1 + T * .12, Y1 + T * .18, r, 0, 7); g.fill(); g.stroke(); } } g.restore(); }
    /* the crooked edge where the digging stopped */
    g.strokeStyle = K; g.lineWidth = T * .11; g.lineCap = 'round'; g.beginPath(); const P = (x, y) => [(x + wob(x, y, 1)) * T - ox, (y + wob(x, y, 2)) * T - oy], edge = (a, b, c, d) => { const p = P(a, b), q = P(c, d), m = [(p[0] + q[0]) / 2 + wob(a + c, b + d, 4) * T * .8, (p[1] + q[1]) / 2 + wob(a + c, b + d, 6) * T * .8]; g.moveTo(...p); g.quadraticCurveTo(...m, ...q); };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (solid(get(x, y))) { if (!solid(get(x, y + 1))) { if (solid(get(x, y - 1))) edge(x, y, x + 1, y); if (solid(get(x - 1, y)) && solid(get(x - 1, y + 1))) edge(x, y, x, y + 1); if (solid(get(x + 1, y)) && solid(get(x + 1, y + 1))) edge(x + 1, y, x + 1, y + 1); } continue; } if (solid(get(x - 1, y))) edge(x, y, x, y + 1); if (solid(get(x + 1, y))) edge(x + 1, y, x + 1, y + 1); if (solid(get(x, y + 1))) edge(x, y + 1, x + 1, y + 1); } g.stroke();
  }
  function things(L1, now, ox, oy, T) {
    const l = room(), bob = x => calm ? 0 : Math.abs(Math.sin(now / 420 + x)) * T * .08, pic = (k, x, y, s = 1) => { const a = C.SPR[k]; if (a) g.drawImage(a.c, (x + .5 - a.w * s / 2) * T - ox, (y + 1 - a.h * s) * T - oy - bob(x), a.w * s * T, a.h * s * T); };
    for (const q of l.items) if (!S().got[q.key]) L1.push([q.y - .1, () => { pic(q.item === 'gasmask' ? 'sw_gasmask' : 'sack', q.x, q.y); }]);
    l.bats.forEach(([x, y], i) => { if (!X.V.bat?.[i]) L1.push([y - .1, () => pic('sw_bat', x, y, .8)]); });
    for (const t of l.triggers) { if (t.act === 'grate' && !flag('Svalve')) L1.push([t.y, () => { const a = C.SPR.sw_grate; if (a) g.drawImage(a.c, t.x * T - ox - T * .04, (t.y + 1 - 1.4) * T - oy, T * 1.08, T * 1.4); }]); if (t.act === 'gas') L1.push([t.y + 1.2, () => { const m = has('gasmask'); for (let i = 0; i < 11; i++) { const p = calm ? 0 : now / 1500; g.fillStyle = i % 2 ? '#7fd02a' : '#a8ec4a'; g.globalAlpha = m ? .16 : .5; g.beginPath(); g.arc((t.x + .5 + Math.sin(p + i * 1.9) * .55) * T - ox, (t.y - .5 + i * .16 + Math.cos(p * .8 + i * 2.4) * .2) * T - oy, T * (.34 + .1 * Math.sin(p * 1.4 + i)), 0, 7); g.fill(); } g.globalAlpha = 1; }]); }
  }
  function critter(n, now, ox, oy, T) {
    if (gone(n)) return; const s = C.SPR['tox' + n.crit]; if (!s) { if (!critter[n.crit]) { critter[n.crit] = 1; C.raster('tox' + n.crit, sprite(n.crit), 3, 3); } return; }
    const X1 = (n.x + .5) * T - ox, Y1 = (n.y + .9) * T - oy, b = calm ? 0 : Math.sin(now / 480) * .025; g.drawImage(s.c, X1 - T * 1.5 * (1 - b), Y1 - T * 2.75 * (1 + b), T * 3 * (1 - b), T * 2.86 * (1 + b));
  }
  /* the dark, with a hole cut in it by the flashlight. The beam stops at walls */
  function light(now, ox, oy, px, py, T) {
    const l = room(), G1 = l.interiorGrid, k = .5, w = Math.ceil(C.vw * k), h = Math.ceil(C.vh * k); dk ||= document.createElement('canvas'); if (dk.width !== w || dk.height !== h) { dk.width = w; dk.height = h; } const q = dk.getContext('2d');
    const want = [Math.PI / 2, -Math.PI / 2, Math.PI, 0][R0.dir]; let da = (want - ang) % (Math.PI * 2); if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2; ang += calm ? da : da * .16;
    q.setTransform(k, 0, 0, k, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, C.vw, C.vh); q.fillStyle = 'rgba(6,4,9,.955)'; q.fillRect(0, 0, C.vw, C.vh); q.globalCompositeOperation = 'destination-out';
    const X1 = (px + .5) * T - ox, Y1 = (py + .35) * T - oy, hole = (x, y, r, a) => { const e = q.createRadialGradient(x, y, 0, x, y, r); e.addColorStop(0, `rgba(0,0,0,${a})`); e.addColorStop(.45, `rgba(0,0,0,${a * .75})`); e.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = e; q.fillRect(x - r, y - r, r * 2, r * 2); };
    hole(X1, Y1, T * (bat ? 2.5 : 1.9), bat ? .92 : .7);
    if (bat) { const weak = bat < 20 && !calm ? .82 + .18 * Math.sin(now / 260) : 1, len = T * (bat < 20 ? 4.6 : 7), e = q.createRadialGradient(X1, Y1, T * .3, X1, Y1, len); e.addColorStop(0, `rgba(0,0,0,${.98 * weak})`); e.addColorStop(.6, `rgba(0,0,0,${.88 * weak})`); e.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = e; q.beginPath(); q.moveTo(X1, Y1); for (let i = -14; i <= 14; i++) { const a = ang + i * .038, c = Math.cos(a), s = Math.sin(a); let d = .3; while (d < 7.2) { const gx = Math.floor(px + .5 + c * d), gy = Math.floor(py + .55 + s * d); if ((G1[gy]?.[gx] ?? '#') === '#') { d += .85; break; } d += .16; } q.lineTo(X1 + c * d * T, Y1 + s * d * T); } q.closePath(); q.fill(); }
    /* daylight down the ladders that open, and whatever glows by itself */
    for (const t of l.triggers) if (t.act === 'ladder' && lifts(t.z)) hole((t.x + .5) * T - ox, (t.y + 1) * T - oy, T * 2, .85); for (const n of l.npcs) if (n.crit && !gone(n)) hole((n.x + .5) * T - ox, n.y * T - oy, T * 3.6, .95); for (const t of l.triggers) if (t.act === 'gas') hole((t.x + .5) * T - ox, t.y * T - oy, T * 2, .6); for (const b of l.items) if (!S().got[b.key] && b.item === 'gasmask') hole((b.x + .5) * T - ox, (b.y + .5) * T - oy, T * 1.3, .6);
    g.drawImage(dk, 0, 0, C.vw, C.vh);
    const x0 = Math.floor(ox / T), x1 = Math.ceil((ox + C.vw) / T), y0 = Math.floor(oy / T), y1 = Math.ceil((oy + C.vh) / T); g.globalCompositeOperation = 'lighter'; g.beginPath(); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (G1[y]?.[x] === '~') { g.moveTo((x + 1.18) * T - ox, (y + .5) * T - oy); g.arc((x + .5) * T - ox, (y + .5) * T - oy, T * .68, 0, 7); } g.fillStyle = 'rgba(120,190,20,.1)'; g.fill(); for (const n of l.npcs) if (n.crit && !gone(n)) { const cx = (n.x + .5) * T - ox, cy = (n.y - .3) * T - oy, r = T * (3.2 + (calm ? 0 : Math.sin(now / 520) * .2)), e = g.createRadialGradient(cx, cy, 0, cx, cy, r); e.addColorStop(0, DEX[n.crit].glow + '3a'); e.addColorStop(1, DEX[n.crit].glow + '00'); g.fillStyle = e; g.fillRect(cx - r, cy - r, r * 2, r * 2); } g.globalCompositeOperation = 'source-over';
    /* things looking at you */
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (G1[y]?.[x] !== '.' && G1[y]?.[x] !== '~' || h2(x, y, 21) > .05) continue; const dx = x - px, dy = y - py, d = Math.hypot(dx, dy); if (d < 3.2) continue; let a = Math.abs(((Math.atan2(dy, dx) - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI); if (bat && a < .75 && d < 7.4) continue; const t = (now / 1000 + h2(x, y, 22) * 9) % 9; if (t > 6.6 || t > 3 && t < 3.14) continue; g.fillStyle = h2(x, y, 23) > .5 ? '#ffe14a' : '#ff6a4a'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse((x + .5) * T - ox + s * T * .1, (y + .5) * T - oy, T * .055, T * .075, 0, 0, 7); g.fill(); } }
    /* battery */ const bx0 = 14, by0 = 62; g.fillStyle = K; g.beginPath(); g.roundRect(bx0, by0, 58, 24, 7); g.roundRect(bx0 + 58, by0 + 7, 6, 10, 3); g.fill(); g.fillStyle = '#4a4058'; g.beginPath(); g.roundRect(bx0 + 4, by0 + 4, 50, 16, 4); g.fill(); if (bat > 0) { g.fillStyle = bat < 20 ? '#ff5a3a' : bat < 50 ? '#ffcf33' : '#b8f031'; g.beginPath(); g.roundRect(bx0 + 4, by0 + 4, Math.max(5, bat / 2), 16, 4); g.fill(); }
  }
  const hint = () => { const l = room(), t = l.npcs.find(n => n.crit); return !bat ? 'Your light is dead. Find batteries, or find a ladder.' : t && !gone(t) && (l.dig.room === 'G' ? flag('Svalve') : has('gasmask')) ? 'Something is glowing in here.' : l.dig.room === 'G' && has('valve') && !flag('Svalve') ? 'You have the valve handle. Find the grate.' : l.dig.key === 'gus' && flag('SWgus') || l.dig.key === 'mask' && has('gasmask') || t && gone(t) ? 'Find a ladder. Any ladder.' : l.hint; };
  return { pics, cell, gone, lid, step, lvs, ACTS, paint, things, critter, light, hint, gotKey, get bat() { return bat; }, set bat(v) { bat = v; } };
}
