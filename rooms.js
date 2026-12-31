/* ============================================================
   ROOMS: walking into buildings, everything that happens in them,
   and the street events. The buildings themselves are data in
   locations.js; `act` there is the name of a scene in ACT below.
   Loads before game.js, which hands over what it needs as C.
   Your spot on the street never changes while you are inside, so
   leaving, saving, loading or losing can never strand you.
   ============================================================ */
function makeRooms(C) {
  const { $, g, say, sheet, toast, sfx, beep, ITEMS, MAXLV, DEX, rnd, pick, clamp, wait, calm } = C, S = () => C.S, D4 = [[0, 1], [0, -1], [-1, 0], [1, 0]], ease = (a, b, t) => a + (b - a) * t;
  const byId = {}; for (const l of [...LOCATIONS, ...SEWERS]) { byId[l.id] = l; l.w = l.interiorGrid[0].length; l.h = l.interiorGrid.length; }
  let L0 = null; const R0 = { x: 0, y: 0, dir: 1, t: 1, fx: 0, fy: 0, step: 0, tail: null }, N = {}; let path = [], bumpT = 0, V = {}, sparkle = 0, jolt = {}, trainT = 0;
  const has = k => (S().bag[k] || 0) > 0, flag = k => !!S().beat[k], setFlag = k => { S().beat[k] = 1; }, lines = (n, ...a) => say(n.n || '', a), near = (d = 0, lo = 3) => clamp(C.topLv() + d, lo, MAXLV);
  const roll = l => { let r = Math.random() * l.reduce((a, w) => a + w[1], 0); for (const [i, w] of l) if ((r -= w) < 0) return i; return l[0][0]; };
  const lvOf = e => Array.isArray(e.lv) ? rnd(...e.lv) : near(e.lv + rnd(-1, 0));
  const shinyOdds = b => b * C.shinyMul(), wildOne = (id, lv, odds = .02) => C.make(id, lv, Math.random() < shinyOdds(odds) ? { gold: 1 } : {});
  const pay = n => { S().coins += n; sfx.item(); C.save(); }, afford = n => S().coins >= n, spend = n => { S().coins -= n; };
  const ready = async who => { if (C.alive().length) return true; await say(who || '', [S().party.length ? 'Your whole squad is laying down. Get a Fresh Fade first.' : 'You need a Stoopid for that. Go see Granny Smoke.']); return false; };

  /* ---------- the engine ---------- */
  const cell = (x, y) => { const c = L0.interiorGrid[y]?.[x] ?? '#'; return L0.sewer ? SW.cell(c) : c; }, npcAt = (x, y) => L0.npcs.map(n => N[n.id]).find(n => n && n.x === x && n.y === y && !(L0.sewer && SW.gone(n)));
  const trigAt = (x, y) => L0.triggers.find(t => x >= t.x && x < t.x + (t.w || 1) && y >= t.y && y < t.y + (t.h || 1));
  const canGo = (x, y) => '.~D'.includes(cell(x, y)) && !npcAt(x, y) && !(L0.solids || []).some(([a, b]) => a === x && b === y);
  const place = (x, y, d) => { Object.assign(R0, { x, y, fx: x, fy: y, t: 1, dir: d, tail: { x, y, fx: x, fy: y } }); path = []; };
  const art = l => l.sewer ? Promise.all(SW.pics()) : Promise.all([C.SPR['room_' + l.id] ? 0 : C.raster('room_' + l.id, C.wrap(roomArt(l), l.w, l.h), l.w, l.h, 96), ...[...l.props.map(p => p[0]), ...({ bodega: ['cat', 'chipsBare'], pawn: ['crate'], station: ['train'] }[l.id] || []), ...(l.fit ? ['mir_' + l.fit, ...FLOORS[l.no].fits.map(q => 'dm_' + q[0])] : [])].map(k => C.SPR['rp_' + k] ? 0 : C.raster('rp_' + k, C.wrap(RART[k][2](), RART[k][0], RART[k][1]), RART[k][0], RART[k][1]))]);
  const fade = async () => C.flash('#000', calm ? 1 : 200);
  const sign = l => { const e = $('sign'); e.innerHTML = '<small>Now entering</small><b></b>'; e.lastChild.textContent = l.name; e.classList.remove('on'); e.offsetWidth; e.classList.add('on'); clearTimeout(sign.t); sign.t = setTimeout(() => e.classList.remove('on'), 2600); };
  const creak = () => { beep(150, .12, 'square', .04, 0, 210); setTimeout(() => beep(880, .16, 'triangle', .05), 130); };
  async function enter(id, at) {
    const l = byId[id]; creak(); /* one room picture at a time, to go easy on phone memory */ for (const k in C.SPR) if (k.startsWith('room_') && k !== 'room_' + id && k !== 'room_' + L0?.id || /^rp_(dm|mir|fp)_/.test(k) && !l.fit) delete C.SPR[k]; const [un] = await Promise.all([fade(), art(l)]); L0 = l; V = { won: {}, dryer: l.id === 'laundry' ? rnd(2, 5) : 0, from: V.from };
    for (const n of l.npcs) N[n.id] = { ...n, fx: n.x, fy: n.y, hx: n.x, hy: n.y, t: 1, next: 0 }; if (at) place(at[0], at[1], at[2]); else place(...l.spawnPos, 1);
    if (l.home) S().home = l.exteriorDoorPos.zone; C.input(); C.music(l.tune || 'walk'); C.goal(); un(); sign(l); trainT = performance.now() + 6000; if (l.id === 'bodega' && C.healAll()) { sfx.heal(); /* after the Now entering sign gets out of the way */ setTimeout(() => L0 === l && toast('Your whole squad is healed.', 2200), 2700); } C.save();
    /* Manny asks as you walk in: the first time, and any time you have what he wants */
    if (id === 'bodega' && !at && dealOn() && (!flag('Bdeal') || swimmers().length)) { await wait(650); await deal(); }
  }
  /* back to the exact doorstep, facing the street. The door only opens when you walk up into it, so it cannot pull you back in */
  async function leave() {
    const l = L0; if (!l) return; creak(); if (l.inside) { const e = l.exteriorDoorPos; return enter(l.inside, [e.x, e.y + 1, 0]); }
    const un = await fade(); L0 = null; C.go(...l.out, 0); C.input(); C.music('walk'); C.goal(); un(); $('sign').classList.remove('on'); C.save(true);
  }
  const out = () => { if (L0) { L0 = null; $('sign').classList.remove('on'); C.music('walk'); } };
  function tryMove(d) {
    R0.dir = d; const x = R0.x + D4[d][0], y = R0.y + D4[d][1];
    if (cell(x, y) === 'd') { C.input(); path = []; return act(); }
    if (!canGo(x, y)) { path = []; if (performance.now() - bumpT > 420) { bumpT = performance.now(); sfx.bump(); } return; }
    const t = R0.tail; t.fx = t.x; t.fy = t.y; t.x = R0.x; t.y = R0.y; if (t.x !== t.fx) t.f = t.x > t.fx; R0.fx = R0.x; R0.fy = R0.y; R0.x = x; R0.y = y; R0.t = 0; R0.step ^= 1;
  }
  function arrive() {
    if (cell(R0.x, R0.y) === 'D') return C.guard(leave);
    const h = step() || L0.sewer && SW.step(); if (h) return C.guard(h);
    const e = L0.encounterTable; if (cell(R0.x, R0.y) === '~' && C.alive().length && Math.random() < (e.chance || .13)) return C.guard(async () => { const id = roll(e.wild); await C.battle({ foes: [wildOne(id, L0.sewer ? rnd(...SW.lvs(e.lv)) : lvOf(e), e.shiny || .02)], hi: L0.sewer ? 'Something came up out of the sludge!' : '' }); });
  }
  const dumAt = (x, y) => { if (!L0.fit) return null; const i = L0.dummies.findIndex(q => q[0] === x && q[1] === y); return i < 0 ? null : { id: FLOORS[L0.no].fits[i][0], act: 'dummy', label: 'Try on' }; };
  const facing = () => { const x = R0.x + D4[R0.dir][0], y = R0.y + D4[R0.dir][1]; return npcAt(x, y) || dumAt(x, y) || trigAt(x, y); };
  const act = () => { const n = facing(); if (n && ACT[n.act]) C.guard(async () => { sfx.tap(); if (n.look && !n.still) n.dir = [1, 0, 3, 2][R0.dir]; await ACT[n.act](n); }); };
  /* in the sewers a tap goes around the sludge when it can */
  function tap(px, py) { if (L0.sewer && cell(R0.x, R0.y) !== '~') { tapOn(px, py, 1); if (path.length) return; } tapOn(px, py); }
  function tapOn(px, py, dry) {
    const x = Math.floor((px + cam.x) / C.T), y = Math.floor((py + cam.y) / C.T); let tx = x, ty = y; if (!npcAt(x, y) && npcAt(x, y + 1) && !trigAt(x, y)) ty++; else if (!trigAt(x, y) && !dumAt(x, y) && (dumAt(x, y + 1) || !canGo(x, y) && trigAt(x, y + 1))) ty++; const solid = !canGo(tx, ty), k = (a, b) => b * 99 + a, from = new Map([[k(R0.x, R0.y), null]]), q = [[R0.x, R0.y]]; let hit = null; path = [];
    while (q.length) { const [a, b] = q.shift(); if (a === tx && b === ty || solid && Math.abs(a - tx) + Math.abs(b - ty) === 1) { hit = [a, b]; break; } for (let d = 0; d < 4; d++) { const X = a + D4[d][0], Y = b + D4[d][1]; if (!from.has(k(X, Y)) && canGo(X, Y) && !(dry && cell(X, Y) === '~') && (cell(X, Y) !== 'D' || X === tx && Y === ty)) { from.set(k(X, Y), [a, b, d]); q.push([X, Y]); } } }
    if (!hit) return; let c = from.get(k(...hit)); while (c) { path.unshift(c[2]); c = from.get(k(c[0], c[1])); } if (solid && (npcAt(tx, ty) || dumAt(tx, ty) || trigAt(tx, ty))) path.push({ face: D4.findIndex(([a, b]) => hit[0] + a === tx && hit[1] + b === ty) });
  }
  /* tough ones in the station wander, and start something if you get close */
  function roam(now, dt) {
    for (const q of L0.npcs) { const n = N[q.id]; if (!n.roam) continue; if (n.t < 1) { n.t = Math.min(1, n.t + dt / 420); continue; } if (C.mode !== 'walk' || C.busy) continue; const d = Math.abs(n.x - R0.x) + Math.abs(n.y - R0.y), w = V.won[n.id];
      if (!w && d === 1 && R0.t >= 1 && C.alive().length && now > (n.rest || 0)) { const dx = R0.x - n.x; n.dir = dx ? dx < 0 ? 2 : 3 : R0.y < n.y ? 1 : 0; R0.dir = [1, 0, 3, 2][n.dir]; n.alert = now; sfx.start(); C.guard(async () => { await wait(420); n.alert = 0; await ACT.roamer(n); n.rest = performance.now() + 9000; }); return; }
      if (now < n.next) continue; n.next = now + 600 + Math.random() * 1500; const k = !w && d < 5 && now > (n.rest || 0) ? (Math.abs(R0.x - n.x) > Math.abs(R0.y - n.y) ? R0.x < n.x ? 2 : 3 : R0.y < n.y ? 1 : 0) : rnd(0, 3), x = n.x + D4[k][0], y = n.y + D4[k][1]; n.dir = k; if (!canGo(x, y) || cell(x, y) === 'D' || x === R0.x && y === R0.y || R0.t < 1 && x === R0.fx && y === R0.fy) continue; n.fx = n.x; n.fy = n.y; n.x = x; n.y = y; n.t = 0; n.step ^= 1; }
  }
  const cam = { x: 0, y: 0 };
  function frame(now, dt) {
    const T = C.T, vw = C.vw, vh = C.vh, G1 = L0.interiorGrid, W1 = L0.w * T, H1 = L0.h * T;
    if (R0.t < 1) { R0.t = Math.min(1, R0.t + dt / (S().bag.kicks ? 125 : 150)); if (R0.t === 1) arrive(); if (!L0) return; }
    if (R0.t >= 1 && C.mode === 'walk' && !C.busy) { const d = C.want(); if (d >= 0) { path = []; tryMove(d); } else if (path.length) { const s = path.shift(); if (s.face !== undefined) { R0.dir = s.face; act(); } else tryMove(s); } }
    roam(now, dt); const px = ease(R0.fx, R0.x, R0.t), py = ease(R0.fy, R0.y, R0.t), top = L0.fit ? 112 : 92;
    cam.x = W1 <= vw ? (W1 - vw) / 2 : clamp((px + .5) * T - vw / 2, 0, W1 - vw); cam.y = H1 <= vh - top ? -top - (vh - top - H1) / 2 : clamp((py + .5) * T - vh / 2, -top, H1 - vh); const ox = Math.round(cam.x * C.dpr) / C.dpr, oy = Math.round(cam.y * C.dpr) / C.dpr, look = L0.sewer ? { far: '#1a120d' } : ROOMS_LOOK[L0.id];
    g.setTransform(C.dpr, 0, 0, C.dpr, 0, 0); g.globalAlpha = 1; g.fillStyle = look.far; g.fillRect(0, 0, vw, vh); const bg = C.SPR['room_' + L0.id]; if (L0.sewer) SW.paint(now, ox, oy, T); else if (bg) g.drawImage(bg.c, -ox, -oy, W1, H1);
    const L1 = [], shake = (k, a = .05) => { const j = jolt[k] && now - jolt[k] < 600; return calm ? 0 : j ? Math.sin(now / 20) * T * .07 : a ? Math.sin(now / 24) * T * a * (Math.sin(now / 420) > .1 ? 1 : .15) : 0; };
    const put = (k, x, y, dx = 0, s = 1, dz = 0) => { const a = C.SPR['rp_' + k]; if (a) L1.push([y + dz, () => { const w = a.w * T, h = a.h * T * s; g.drawImage(a.c, x * T - ox + dx, (y + 1) * T - oy - h, w, h); }]); };
    if (L0.sewer) SW.things(L1, now, ox, oy, T);
    for (const [k, x, y] of L0.props) {
      const quest = L0.id === 'bodega' && k === 'chips', dz = ['bench', 'glass', 'bars'].includes(k) ? -.05 : 0; let dx = 0, s = 1, kk = k;
      if (quest) { kk = flag('Bcat') ? 'chips' : 'chipsBare'; dx = shake('chips', flag('Bcat') ? 0 : .035); } if (k === 'broken') dx = shake('broken', .05); if (k === 'dryer') dx = shake('d' + x, V.dryer === x ? .06 : 0); if (k === 'washer') dx = calm ? 0 : Math.sin(now / 38 + x) * .7; if (k === 'speaker' || k === 'radio') s = calm ? 1 : 1 + Math.max(0, Math.sin(now / 174)) * .035; if (k.startsWith('bleach')) s = calm ? 1 : 1 + Math.sin(now / 210 + x) * .004;
      put(kk, x, y, dx, s, dz);
    }
    if (L0.id === 'bodega') { const a = C.SPR.rp_cat; if (a) L1.push([3.2, () => { const b = calm ? 0 : Math.sin(now / 900) * .035, h = a.h * T * (1 + b), y = 3.32 * T - oy; g.drawImage(a.c, 7.02 * T - ox, y - h, T * .95, h); if (V.pet && now - V.pet < 1500) { g.fillStyle = '#ff3d6a'; g.font = `900 ${T * .34}px Rubik,sans-serif`; g.textAlign = 'center'; g.fillText('♥', 7.5 * T - ox, y - h - (now - V.pet) / 60); } else for (let i = 0; i < 2; i++) { const t = calm ? .4 + i * .3 : (now / 2600 + i * .5) % 1; g.globalAlpha = 1 - t; g.fillStyle = '#fffaf0'; g.strokeStyle = K; g.lineWidth = 3; g.font = `400 ${T * (.2 + t * .14)}px Knewave,Rubik,sans-serif`; const X = (7.3 - t * .25) * T - ox, Y = y - h * .8 - t * T * .7; g.strokeText('Z', X, Y); g.fillText('Z', X, Y); g.globalAlpha = 1; } }]); }
    if (L0.fit) { put('mir_' + L0.fit, 1.9, 2.02); L1.push([2.03, () => reflect(now, ox, oy, px, py, T)]); const f = FLOORS[L0.no]; L0.dummies.forEach(([x, y], i) => { const id = f.fits[i][0]; put('dm_' + id, x - .1, y); if (S().fits[id]) L1.push([y + .01, () => check((x + .92) * T - ox, (y - .62) * T - oy, T * .2)]); }); }
    if (L0.id === 'pawn' && !S().crate) put('crate', 6, 4, calm ? 0 : Math.sin(now / 700) > .8 ? Math.sin(now / 25) * 1.5 : 0);
    const man = (spr, x, y, b) => { if (spr) g.drawImage(spr.c, x * T - ox - T * .06, (y + .94) * T - oy - T * 1.56 - b, T * 1.12, T * 1.12 * 1.55 * .9); };
    for (const q of L0.npcs) { const n = N[q.id], x = ease(n.fx, n.x, n.t), y = ease(n.fy, n.y, n.t), mv = n.t < 1; L1.push([y + (n.sit ? .02 : 0), () => { if (n.crit) return SW.critter(n, now, ox, oy, T); man(C.man(n.look, n.dir, mv && n.step ? 1 : 0), x, y - (n.sit ? .12 : 0), mv ? Math.abs(Math.sin(n.t * Math.PI)) * T * .06 : Math.sin(now / 500 + n.hx * 2) * 1); const m = MARK[n.id]?.(); if (m || n.alert) mark(x, y, now, n.alert ? '#ff3d6a' : m, n.alert ? 1.5 : 1, oy, ox); }]); }
    const lead = C.alive()[0], tl = R0.tail, mv = R0.t < 1; if (lead && tl && (tl.x !== R0.x || tl.y !== R0.y)) { const s = C.crit(lead), x = ease(tl.fx, tl.x, R0.t), y = ease(tl.fy, tl.y, R0.t), b = mv ? Math.abs(Math.sin(R0.t * Math.PI)) * T * .12 : Math.sin(now / 400) * 1.2; if (s) L1.push([y - .01, () => { g.fillStyle = '#2a183638'; g.beginPath(); g.ellipse((x + .5) * T - ox, (y + .92) * T - oy, T * .32, T * .1, 0, 0, 7); g.fill(); g.save(); g.translate((x + .5) * T - ox, (y + .98) * T - oy - b); if (tl.f) g.scale(-1, 1); const k = DEX[lead.id].legend ? 1.6 : DEX[lead.id].pic ? 1.7 : 1; g.drawImage(s.c, -T * .52 * k, -T * k, T * 1.04 * k, T * 1.04 * k); g.restore(); }]); }
    L1.push([py, () => man(C.man(C.me(), R0.dir, mv && R0.t < .6 ? 1 : 0, S().crown), px, py, mv ? Math.abs(Math.sin(R0.t * Math.PI)) * T * .06 : 0)]);
    if (L0.id === 'station') { const a = C.SPR.rp_train, t = now - trainT; if (t > 3200) trainT = now + 11000 + Math.random() * 9000; else if (a && t > 0 && !calm) { const w = a.w * T; g.drawImage(a.c, W1 - ox - t / 3200 * (W1 + w), 3.95 * T - oy - a.h * T, w, a.h * T); if (t < 60 && !V.rum) { V.rum = 1; sfx.rumble(); } } else V.rum = 0; }
    L1.sort((a, b) => a[0] - b[0]); for (const [, f] of L1) f(); light(now, ox, oy, px, py, T);
    if (now - sparkle < 1500) { const k = (now - sparkle) / 1500; g.globalAlpha = 1 - k; for (let i = 0; i < 9; i++) { const a = i * .7 + (calm ? 0 : k * 2.4), r = T * (.4 + k * .9); C.glint((px + .5) * T - ox + Math.cos(a) * r, (py + .2) * T - oy + Math.sin(a) * r * .8, T * (.13 + (i % 3) * .05)); } g.globalAlpha = 1; }
    if (L0) { const n = C.mode === 'walk' && facing(); C.label(n ? n.crit ? 'Uh oh' : n.look ? n.act === 'bodega' ? 'Shop' : 'Talk' : n.label : 'A', !!n); }
  }
  /* the mirror: you, turned around, smaller the further back you stand. Whoever is following you shows up too */
  function reflect(now, ox, oy, px, py, T) {
    const X = 2.1 * T - ox, Y = 1.05 * T - oy, w = 1.8 * T, h = 1.76 * T; g.save(); g.beginPath(); g.roundRect(X + 2, Y + 2, w - 4, h - 4, T * .1); g.clip();
    const ghost = (x, y, f) => { const d = y - 2; if (d < .4 || d > 5.5) return; const k = 1 / (1 + (d - 1) * .13), fy = (2.86 - (d - 1) * .2) * T - oy, fx = (3 + (x + .5 - 3) * (1 - (d - 1) * .05)) * T - ox; g.save(); g.translate(fx, fy); g.scale(k, k); f(); g.restore(); };
    const lead = C.alive()[0], tl = R0.tail, s = lead && C.crit(lead); if (s && tl && (tl.x !== R0.x || tl.y !== R0.y)) ghost(ease(tl.fx, tl.x, R0.t), ease(tl.fy, tl.y, R0.t) + .15, () => { const q = DEX[lead.id].legend ? 1.6 : DEX[lead.id].pic ? 1.7 : 1; if (tl.f) g.scale(-1, 1); g.drawImage(s.c, -T * .52 * q, -T * q, T * 1.04 * q, T * 1.04 * q); });
    const a = C.man(C.me(), [1, 0, 2, 3][R0.dir], R0.t < .6 ? 1 : 0, S().crown); if (a) ghost(px, py, () => g.drawImage(a.c, -T * .56, -T * 1.52, T * 1.12, T * 1.12 * 1.55 * .9));
    g.globalAlpha = .28; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(X + w * .1, Y + h); g.lineTo(X + w * .42, Y); g.lineTo(X + w * .58, Y); g.lineTo(X + w * .26, Y + h); g.closePath(); g.moveTo(X + w * .36, Y + h); g.lineTo(X + w * .68, Y); g.lineTo(X + w * .73, Y); g.lineTo(X + w * .41, Y + h); g.fill(); g.restore(); g.globalAlpha = 1;
  }
  const check = (x, y, r) => { g.fillStyle = K; g.beginPath(); g.arc(x, y, r + 2.5, 0, 7); g.fill(); g.fillStyle = '#b8f031'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = K; g.lineWidth = r * .32; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - r * .45, y); g.lineTo(x - r * .1, y + r * .38); g.lineTo(x + r * .48, y - r * .4); g.stroke(); };
  const mark = (x, y, now, c, k, oy, ox) => { const T = C.T, bx = (x + .5) * T - ox, by = (y - .78) * T - oy - (calm ? 0 : Math.abs(Math.sin(now / 260)) * 5); g.fillStyle = K; g.beginPath(); g.arc(bx, by, 11.5 * k, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(bx, by, 9 * k, 0, 7); g.fill(); g.fillStyle = c === '#ffcf33' ? K : '#fff'; g.beginPath(); g.roundRect(bx - 1.7 * k, by - 5.5 * k, 3.4 * k, 6.5 * k, 1.5); g.roundRect(bx - 1.7 * k, by + 2.4 * k, 3.4 * k, 3.4 * k, 1.5); g.fill(); };
  const glow = (x, y, r, c) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.slice(0, 7) + '00'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  function light(now, ox, oy, px, py, T) {
    if (L0.sewer) return SW.light(now, ox, oy, px, py, T);
    if (L0.id === 'bodega') { glow(2.5 * T - ox, 2 * T - oy, T * 2.2, '#8fe8ff3a'); /* one tired tube: it dips softly now and then, and never strobes */ const t = now % 5200; if (!calm && t < 900) { g.fillStyle = `rgba(16,24,30,${.17 * Math.sin(t / 900 * Math.PI) * (.75 + .25 * Math.sin(now / 90))})`; g.fillRect(0, 0, C.vw, C.vh); } }
    if (L0.id === 'pawn') glow(3.1 * T - ox, 1 * T - oy, T * (2.8 + (calm ? 0 : Math.sin(now / 600) * .2)), '#ff3dc044');
    if (L0.id === 'barber' || L0.id === 'rec') { const [x, y] = L0.id === 'rec' ? [1.5, 8.6] : [7.5, 4.8]; if (!calm) for (let i = 0; i < 2; i++) { const t = (now / 1700 + i * .5) % 1; g.globalAlpha = 1 - t; g.font = `900 ${T * .32}px Rubik,sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = K; g.fillStyle = ['#ffcf33', '#ff6fae'][i]; const X = (x + Math.sin(t * 6 + i) * .25) * T - ox, Y = (y - t * 1.1) * T - oy; g.strokeText('♪', X, Y); g.fillText('♪', X, Y); g.globalAlpha = 1; } }
    if (L0.dark || ROOMS_LOOK[L0.id].dark) { const X = (px + .5) * T - ox, Y = (py + .3) * T - oy, q = g.createRadialGradient(X, Y, T * 1.6, X, Y, T * 5.6); q.addColorStop(0, 'rgba(6,5,14,0)'); q.addColorStop(1, `rgba(6,5,14,${L0.dark ? .66 : L0.fit ? .26 : .42})`); g.fillStyle = q; g.fillRect(0, 0, C.vw, C.vh); if (L0.dark) for (const [a, b] of [[3, 4.4], [9, 4.4], [6, 8], [3, 12], [9, 12]]) glow(a * T - ox, b * T - oy, T * 1.7, '#ffd9643c'); }
  }

  const CLOSET = makeCloset(C, (id, at) => enter(id, at));
  /* ---------- small helpers for scenes ---------- */
  const LOOSE = ['food', 'basket', 'tea', 'mint', 'weird', 'loosey', 'bootleg', 'vape', 'blunt', 'picnic'], GOOD = ['golden', 'feed', 'revive', 'phone', 'bail', 'bec', 'brass', 'taser', 'energy'];
  const found = k => `${C.give(k)}! ${ITEMS[k].d}`;
  const shopSheet = (title, note, list, cost, done) => C.storeSheet(title, note, list.filter(k => (ITEMS[k].need || 0) <= S().ribbons.length), cost, done || 'Done');
  const pickCard = (title, note, list, ok = () => 1) => sheet(title, `<p class="note" style="margin-bottom:10px">${note}</p><div class="cards">${list.map((m, i) => C.card(m, i)).join('')}</div>`, (b, c) => b.querySelectorAll('.card').forEach((x, i) => { if (!ok(list[i])) x.disabled = true; x.onclick = () => { sfx.tap(); c(list[i]); }; }));
  const addMon = m => { S().seen[m.id] = S().caught[m.id] = 1; C.markForm(m); (S().party.length < 6 ? S().party : S().box).push(m); };
  const team = (ids, d) => ids.map((i, k) => C.make(i, near(d + k, 5)));

  /* what a yellow or red ! over somebody means: they have something going on */
  const MARK = {
    manny: () => (!flag('Bcat') || dealOn() && swimmers().length > 0) && '#ffcf33', leon: () => !flag('Bload') && '#ffcf33', unc1: () => S().party[0] && !S().party[0].conf && '#ffcf33', trader: () => !S().crate && '#ffcf33',
    w0: () => !V.won.w0 && '#ff3d6a', w1: () => !V.won.w1 && '#ff3d6a', w2: () => !V.won.w2 && '#ff3d6a', cap: () => warm() === 3 && '#ffcf33', ...Object.fromEntries(DWELLERS.flat().map(w => ['sw' + w.id, () => !flag('SW' + w.id) && '#ff3d6a'])), s0: () => !V.won.s0 && '#ff3d6a', s1: () => !V.won.s1 && '#ff3d6a', s2: () => !V.won.s2 && '#ff3d6a'
  };
  const warm = () => ['w0', 'w1', 'w2'].filter(k => V.won[k]).length;
  const DEBATES = [
    ['Is a hot dog a sandwich? Think before you speak.', 'It is a taco with low self esteem.', ['Yes.', 'I had one for breakfast.']],
    ['Who pays on the first date?', 'Whoever talked the most.', ['We split it by weight.', 'I have never been on one.']],
    ['Best player of all time. Go.', 'My cousin, before his knee.', ['Statistically speaking...', 'Whoever is on the poster.']],
    ['Is it ever too cold for shorts?', 'My knees do not pay rent. They get no vote.', ['Below fifty, yes.', 'I am wearing two pairs.']],
    ['What is wrong with kids today?', 'You raised them.', ['It is the phones.', 'I am kids today.']],
    ['He says cereal is soup. Tell him.', 'Then your bathtub is a stew.', ['Only if it is hot.', 'I drink the milk first.']],
    ['Could I have gone pro?', 'You go pro every day. At sitting.', ['Sure, uncle.', 'What sport?']],
    ['Do I look forty to you?', 'Forty what? Years on this bench?', ['Forty five, tops.', 'You look tired.']]
  ];
  const WEIRD = [
    ['Oh, this? This is a remote. For a TV. In Belgium.', k => pay(30), '30 bread'], ['That is a tooth. That is a GOLD tooth. Do not tell me where you got it.', k => pay(160), '160 bread'], ['It is a sock. It has a very powerful energy. I am scared of it. Take 20.', () => pay(20), '20 bread'],
    ['This is a designer bag, folded wrong.', () => C.give('golden'), 'a designer bag'], ['You found somebody\'s bail money. In a mitten.', () => C.give('bail'), 'bail money'], ['That is a sandwich. It is still good. I checked. With my mouth.', () => C.give('bec'), 'a bacon egg and cheese'],
    ['Nothing. It is nothing. It is a rock. You brought me a rock.', () => pay(2), '2 bread, out of pity'], ['This belonged to a king! Or a guy named King. Either way.', () => pay(90), '90 bread']
  ];
  const dbl = () => { const c = {}; for (const m of [...S().party, ...S().box]) if (!DEX[m.id].legend) (c[m.id] ||= []).push(m); return Object.values(c).filter(l => l.length > 1).map(l => { const o = l.filter(m => !m.v && !(S().party.length < 2 && S().party.includes(m))).sort((a, b) => a.lv - b.lv)[0]; return o; }).filter(Boolean); };

  /* ---------- Manny's trade: four chains, one shiny water Stoopid, one little bottle. See poppers.js ---------- */
  const MANNY = 'Manny Behind the Glass', swimmers = () => [...S().party, ...S().box].filter(m => m.gold && DEX[m.id].water), spare = m => !S().party.includes(m) || S().party.some(q => q !== m && q.hp > 0);
  const dealOn = () => S().ribbons.length >= 4 && !flag('Bpop');
  async function deal() {
    const l = swimmers(), first = !flag('Bdeal'); setFlag('Bdeal');
    const c = await say(MANNY, [first ? 'Boss. BOSS. Come here. Closer. Not that close.' : 'Boss. You thought about it?', 'You got a shiny water Stoopid you would trade me? I just got some brand new product in from my Cuzin Abdul.'], l.length ? ['Yeah, I got one', 'Not today'] : ['I do not have one', 'Not today']);
    if (c === 0 && !l.length) return say(MANNY, ['Then go swimming! It has to be from the water, and it has to be shiny.', 'Bring it here and the new product is yours. I am not selling it. I am only trading it.']); if (c !== 0) return say(MANNY, ['Okay. Okay. It is right here behind the glass when you are ready.']);
    const m = await pickCard('Trade which one?', `Manny wants one shiny water Stoopid. You do not get it back.${l.every(spare) ? '' : ' One of these is the only one on your squad still standing, so it stays with you.'}`, l, spare); if (!m) return say(MANNY, ['Changed your mind. I respect it. I am sad, but I respect it.']);
    if (await say('', [`Trade ${C.nm(m)}, level ${m.lv}, to Manny for good?`], ['Trade it', 'Keep it']) !== 0) return say(MANNY, ['Changed your mind. I respect it. I am sad, but I respect it.']);
    const a = S().party.includes(m) ? S().party : S().box; a.splice(a.indexOf(m), 1); S().gave = m.id; setFlag('Bpop'); S().bag.poppers = 1; S().pop = POPSTEPS; C.save(true); sfx.catch(); sparkle = performance.now();
    await say(MANNY, ['Look at this one SPARKLE. Get in the mop bucket, beautiful.', 'Here. Do not let the cat see it.']);
    await sheet('You made the trade', `<div style="width:min(78%,270px);margin:4px auto 12px">${popArt()}</div><div class="credup"><small>You got a</small><b>${ITEMS.poppers.n}</b><small>${ITEMS.poppers.d}</small></div>`, 0, 'What is this?');
    await say(MANNY, ['It is poppers!', 'It is a real hit at his Fire Island location!', 'Do not open it. Just keep it on you and walk around. It opens when it feels like it.']); C.save(true);
  }
  /* five minutes of walking later the cap comes off by itself. Everything is saved before anybody talks, so closing the game halfway costs nothing */
  async function popOut() {
    const s = S(), m = C.make(80, clamp(C.topLv(), DEX[80].lv, MAXLV)); s.pop = 0; s.bag.poppers = 0; addMon(m); C.save(true);
    sfx.rumble(); await say('', ["That smell from that bottle's getting really strong... I feel funny."]); const un = await C.flash('#ffb48a', calm ? 1 : 260); sfx.catch(); sparkle = performance.now(); un(); const n = DEX[80].name;
    await sheet('Something came out', `<div style="width:min(100%,400px);margin:0 auto">${sprite(80)}</div><div class="credup"><small>Out of the bottle came</small><b>${n}</b><small>Level ${m.lv}</small></div><p class="note" style="margin-top:12px">${s.party.includes(m) ? 'He joined your squad.' : 'Your squad is full, so he is on your couch.'} There is only one of him.</p>`, 0, 'Hello?');
    /* he stays up on the screen for as long as he is talking */
    const him = document.createElement('div'); him.innerHTML = sprite(80); him.style.cssText = 'position:absolute;left:50%;top:9%;width:min(58vh,96vw);transform:translateX(-50%);pointer-events:none;filter:drop-shadow(0 6px 0 #2a183640)'; $('dlg').prepend(him);
    await say(n, ['I am the great Gapeboy Boo, and I am here to usually grant wishes.', 'But it seems someone before you has already used up all the wishes, for them and the next person.', "Ehh, I guess I'll just hang out a while.....", 'wait..... you have acid tabs?']);
    /* takes one if you have one. If you have none it says so anyway, and you get to wonder */
    if (s.bag.acid > 0) s.bag.acid--; C.save(true); sfx.item(); await say('', [`${n} used one of your acid tabs.`]); him.remove(); const cr = C.rep(700); toast(`${n} is yours. There is no other. +${C.big(cr)} street cred.`, 3600); C.goal(); C.save(true);
  }

  /* ---------- every scene, by name ---------- */
  const ACT = {
    /* THE CORNER BODEGA */
    async bodega(n) {
      const m = { n: 'Manny Behind the Glass' }, q = flag('Bcat'), D = dealOn();
      /* this is The Block's corner store, so it heals like all the others */ if (C.healAll()) { sfx.heal(); toast('Your whole squad is healed.', 2200); C.save(); }
      if (!q && !V.told) { V.told = 1; if (!flag('Bheard')) { setFlag('Bheard'); await lines(m, 'Something keeps robbing my chip rack. The cat saw everything. The cat did nothing.', 'Get it out of here and I will show you the back shelf.'); } }
      const c = await say(m.n, [q ? pick(['What do you need, boss?', 'My favorite customer. Do not tell the others.', 'You break it, you name it.']) : 'What do you need? And watch the chip rack.'], (q ? ['Shop', 'The back shelf'] : ['Shop']).concat(D ? ['About that trade'] : [], 'Nothing')); if (D && c === (q ? 2 : 1)) return deal();
      if (c === 0) return shopSheet('The Corner Bodega', 'Your squad is all healed up. Pass the bread through the little hole.', ['basket', 'picnic', 'bootleg', 'food', 'mint', 'tea', 'slice', 'bec', 'revive', 'loosey'], C.price);
      if (q && c === 1) return shopSheet('The back shelf', 'You did not see this shelf. A quarter off.', ['blue', 'golden', 'duffel', 'revive', 'feed', 'bec', 'rice', 'salts', 'energy', 'gummy', 'brass', 'bail', 'phone', 'taser', 'rocket'], k => Math.min(C.price(k), Math.round(ITEMS[k].cost * .75 / 5) * 5));
    },
    async chipRack(n) {
      if (flag('Bcat')) return lines({}, pick(['Every bag is full. It is beautiful.', 'Spicy. Extra spicy. Legally a weapon.']));
      jolt.chips = performance.now(); sfx.shake(); await say('', ['Crunch. Crunch. Something is IN the chip rack.']); if (!await ready()) return;
      const r = await C.battle({ foes: [C.make(3, near(1, 4))], hi: 'Chipmunch fell out of the rack covered in red dust!' }); if (r !== 'win' && r !== 'caught') return r === 'lose' ? 0 : lines({}, 'It climbed back in. You can hear it judging you.');
      setFlag('Bcat'); const cr = C.rep(60 + C.topLv() * 5); sfx.catch(); C.goal(); await say('Manny Behind the Glass', [r === 'caught' ? 'You put him in a BAG? He was stealing bags. That is poetry.' : 'You got him! The cat is taking credit already.', 'Ask me about the back shelf. Quietly.']); toast(`Back shelf unlocked. +${cr} street cred.`, 2800); C.save(true);
    },
    async cat() { V.pet = performance.now(); beep(70, .7, 'sawtooth', .03, 0, 84); V.pets = (V.pets || 0) + 1; if (V.pets === 5 && !flag('Bpet')) { setFlag('Bpet'); await lines({ n: 'Store Cat' }, 'He opened one eye. He pushed something across the counter at you.', found('golden')); return C.save(); } await say('Store Cat', [pick(['Purrrr. He does not wake up.', 'He is on the clock right now.', 'He has never paid for anything in his life.', 'He smells like ham.', 'One ear moved. That is a yes.'])]); },
    cooler: () => lines({}, pick(['Forty kinds of iced tea. All of them are 99 cents. None of them are tea.', 'It buzzes at you. You buzz back. It wins.'])), shelf: () => lines({}, pick(['The date on this one is a famous war.', 'Beans. Beans. Beans. One of these is not beans.', 'Dinner. It says dinner. It is cereal.', 'Five cents each. You have been standing here for twenty minutes.'])),
    aisle: n => lines(n, pick(['Oh, my bad. You trying to get by? I am also trying to get by. In life.', 'I am not in the way. The aisle is around me.', 'I come here to think. There is no room to think anywhere else.'])),

    /* THE BARBERSHOP */
    async fade(n) {
      const m = { n: 'Sharp Eddie' }; if (!S().party.length) return lines(m, 'No appointment, no Stoopids, no problem. Come back with some.');
      const u = await C.flash('#fffaf0', 160); for (let i = 0; i < 5; i++) beep(112 + i % 2 * 9, .2, 'sawtooth', .05, 0, 106); setTimeout(() => beep(118, .5, 'sawtooth', .05, 0, 96), 240); S().party.forEach(C.heal); u(); sparkle = performance.now(); await wait(700); sfx.shine(); await lines(m, pick(['Fresh Fade. The whole squad. Even the ones with no hair.', 'Look at that line. You could cut BREAD on that line.', 'Everybody is brand new. On the house.'])); toast('Your whole squad is healed.', 2000); C.save(true);
    },
    async cuts(n) {
      const m = { n: 'Shaky Ray' }, c = await say(m.n, ['Sit down. Do not worry about the hands. What are we doing?'], ['New look for me', 'Nickname a Stoopid', 'Nothing']);
      if (c === 0) { const k = await sheet('Pick a look', `<p class="note">${S().coins} bread. Gang colors go on your hoodie, and your haircut goes with them.</p><div class="hair">${HAIRS.map((h, i) => `<button data-h="${i}" class="${(S().hair || 0) === i ? 'on' : ''}"><svg viewBox="4 -24 92 100">${person(C.look(i), 0)}</svg><b>${h.n}</b><small>${h.d}</small><small>${(S().hair || 0) === i ? 'On your head' : i ? `${h.cost || 200} bread` : 'Free'}</small></button>`).join('')}</div>`, (b, done) => b.querySelectorAll('[data-h]').forEach(x => { const i = +x.dataset.h; if (i && !afford(HAIRS[i].cost || 200) || (S().hair || 0) === i) x.disabled = true; x.onclick = () => done(i); })); if (!(k >= 0)) return; if (k) spend(HAIRS[k].cost || 200); S().hair = k; if (S().look) Object.assign(S().look, { hair: 'cut', hat: '' }); C.warm(); for (let i = 0; i < 3; i++) setTimeout(() => sfx.cut(), i * 130); sparkle = performance.now(); await wait(500); await lines(m, k === 9 ? 'Okay. Do not look in the mirror. Do NOT look in the mirror.' : pick(['That is the best thing these hands have ever done.', 'Wow. I did that? With THESE?'])); return C.save(true); }
      if (c === 1) { if (!S().party.length) return lines(m, 'You got nobody to name.'); const w = await pickCard('Name which one?', 'Tap the one that needs a better name.', S().party); if (!w) return; const v = await sheet('What do we call it?', `<div style="width:150px;margin:0 auto 10px">${sprite(w.id, { stage: C.stageOf(w), gold: w.gold, v: w.v })}</div><input id="nick" class="nick" maxlength="14" autocomplete="off" autocapitalize="words" spellcheck="false" aria-label="Nickname" value=""><p class="note" style="margin:8px auto">Up to 14 letters. Leave it empty to go back to ${C.formName(w)}.</p><div class="btns"><button id="nickY" class="sun">That is the one</button></div>`, (b, done) => { const i = b.querySelector('#nick'); i.value = w.nick || ''; b.querySelector('#nickY').onclick = () => { i.blur(); done(i.value); }; }); if (typeof v !== 'string') return; const t = C.cleanNick(v); if (t) w.nick = t; else delete w.nick; sfx.catch(); C.save(true); return lines(m, t ? `${t}. That is a name with a warrant.` : 'Back to the government name. Respect.'); }
    },
    async debate(n) {
      const lead = S().party[0]; if (!lead) return say('Uncle Leroy', ['Grown folks are talking.']); if (lead.conf) return say(pick(['Uncle Leroy', 'Uncle Sal']), [`Let it go. ${C.nm(lead)} already won this one. ${lead.conf} more fight${lead.conf > 1 ? 's' : ''} of bragging left.`]);
      let i; do i = rnd(0, DEBATES.length - 1); while (i === ACT.debate.last); ACT.debate.last = i; const [q, good, bad] = DEBATES[i], o = [good, ...bad].sort(() => Math.random() - .5);
      const a = await say(pick(['Uncle Leroy', 'Uncle Sal']), [q], o); if (o[a] === good) { lead.conf = 3; sfx.up(); sparkle = performance.now(); await say('Uncle Sal', ['OHHHHH! He got you! He GOT you! Go sit in the car!']); toast(`${C.nm(lead)} is CONFIDENT. Attack up for 3 fights.`, 3000); } else { sfx.miss(); await say('Uncle Leroy', [pick(['Boooo. Get out of here with that.', 'Son. No. Try again when you are older.', 'The radio had a better answer and it is playing an ad.'])]); } C.save();
    },
    sleeper: () => lines({}, pick(['He has been in this chair since Tuesday.', 'He is asleep. His hairline is not.'])), radio: () => { V.st = ((V.st || 0) + 1) % 3; C.music(['radio', 'store', 'fight'][V.st]); return lines({}, ['You changed the station. An uncle gasped.', 'Smooth hits for standing in line.', 'This one is just a guy yelling over drums.'][V.st]); },

    /* THE LAUNDROMAT */
    async dryer(t) {
      if (V.dryer !== t.x) return lines({}, pick(['It is just clothes. Warm, though.', 'Empty. Smells like a mountain, or somebody\'s idea of one.', 'One sock. Alone. It looks at you.'])); if (!await ready()) return;
      jolt['d' + t.x] = performance.now(); sfx.shake(); await wait(450); V.dryer = 0; const e = L0.encounterTable, rare = Math.random() < .22, r = await C.battle({ foes: [wildOne(roll(rare ? e.rare : e.wild), lvOf(e), .04)], hi: 'Something came flying out of the dryer!' }), v = V;
      setTimeout(() => { if (v === V && L0?.id === 'laundry') { let d; do d = rnd(2, 5); while (d === t.x); V.dryer = d; } }, 7000); if ((r === 'win' || r === 'caught') && Math.random() < .3) { const k = pick(LOOSE); await lines({}, `Left in the drum: ${found(k)}`); C.save(); }
    },
    async broken(t) {
      if (V.broke) return lines({}, 'It is finally quiet. You do not trust it.'); jolt.broken = performance.now(); sfx.rumble(); if (await say('', ['The sign says OUT OF ORDER. The machine says HELP. Probably.'], ['Open it', 'Do not open it']) !== 0 || !await ready()) return;
      V.broke = 1; const e = L0.encounterTable, r = await C.battle({ foes: [wildOne(roll(e.rare), near(2, 6), .1)], hi: 'It was never broken. It was OCCUPIED!' }); if (r === 'win' || r === 'caught') { const b = rnd(25, 55) + Math.round(C.topLv() * 1.5); pay(b); await lines({}, `${b} bread in wet quarters was jammed in the door.`); }
    },
    washer: () => lines({}, pick(['Round and round. You just lost ten minutes.', 'Somebody is washing one shoe.', 'That is a lot of suds. That is TOO many suds.'])), change: () => lines({}, 'It ate a five. It is thinking about it.'),
    async socks() { if (V.sock) return lines({}, 'You already dug through it. You have regrets.'); V.sock = 1; const k = pick(LOOSE); sfx.item(); await lines({}, `You found ${found(k)}`); C.save(); }, folder: n => lines(n, pick(['Nobody can fold a fitted sheet. I have been lying since 2009.', 'I just ball it up and run.'])),
    async quarters(n) {
      const cost = 40; if (flag('Bload')) return lines(n, pick(['The back room is open. I did not open it. YOU did not open it.', 'Load two is in the wash. I am wearing load one. Do not ask.']));
      const c = await say(n.n, ['Yo. You got quarters? I have two loads and zero pants.', 'Hook me up and I show you the back room.'], [`Give him ${cost} bread`, 'Fight him for it', 'No quarters']);
      if (c === 2) return lines(n, 'That is cold. And I would know. No pants.'); if (c === 0) { if (!afford(cost)) return lines(n, `That is not ${cost} bread. That is a button.`); spend(cost); sfx.item(); } else { if (!await ready()) return; await lines(n, 'Over laundry? Okay. OKAY. Hold my detergent.'); if (await C.battle({ foes: team(C.topLv() > 8 ? [37, 39] : [39], -1), trainer: { n: n.n } }) !== 'win') return; }
      setFlag('Bload'); C.rep(40); sfx.catch(); C.goal(); await lines(n, c ? 'Fine. FINE. The door says STAFF ONLY. You are staff now.' : 'My hero. The door says STAFF ONLY. You are staff now.'); C.save(true);
    },
    async backdoor() { if (!flag('Bload')) return lines({}, 'STAFF ONLY. It is locked. The guy with no pants looks nervous.'); await enter('laundryback'); },
    async lostbox() { if (flag('Bsock')) return lines({}, 'The box is empty. The socks look at you like you are the problem.'); setFlag('Bsock'); C.give('sock'); C.give('golden', 2); sfx.catch(); C.save(true); await lines({}, 'You found the LUCKY SOCK. It is warm. It should not be warm.', 'Shiny Stoopids show up twice as often now. Also, 2 designer bags.'); },

    /* CASH NOW PAWN SHOP */
    async pawn() {
      const m = { n: 'Honest Gary' }, c = await say(m.n, [pick(['Welcome to Cash Now. Cash later is next door.', 'Everything here has a story. Do not ask for the story.'])], ['Sell stuff', 'Swap a double', ...(has('weird') ? ['What is this thing?'] : []), 'Buy a wrench', 'Just looking']);
      if (c === 0) { const list = Object.keys(ITEMS).filter(k => has(k) && !ITEMS[k].one); if (!list.length) return lines(m, 'You have nothing. I respect the honesty.'); const val = k => k === 'weird' ? 5 : Math.max(5, Math.floor(ITEMS[k].cost * .125 / 5) * 5);
        return sheet('Sell your stuff', `<p class="note">Gary pays about an eighth. Gary is honest about it.</p><p class="sec" id="coin"></p>` + list.map(k => `<div class="row it"><span class="ic">${itemPic(k)}</span><div>${ITEMS[k].n}<small data-n="${k}"></small></div><button data-k="${k}" class="sun">${val(k)}</button></div>`).join(''), b => { const up = () => { $('coin').textContent = `${S().coins} bread`; for (const k of list) { b.querySelector(`[data-n="${k}"]`).textContent = `You have ${S().bag[k] || 0}.`; b.querySelector(`[data-k="${k}"]`).disabled = !has(k); } }; up(); b.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { const k = x.dataset.k; if (!has(k)) return; S().bag[k]--; S().coins += val(k); sfx.item(); up(); C.save(); }); }, 'Done'); }
      if (c === 1) { const l = dbl(); if (!l.length) return lines(m, 'Bring me a double. Two of the same Stoopid. I keep one, you get a weird one.'); const w = await pickCard('Swap which double?', '250 bread. He takes it in the back and comes out with the same thing, but wrong.', l, () => afford(250)); if (!w) return; spend(250); const v = rnd(1, 4), L2 = S().party.includes(w) ? S().party : S().box, o = C.make(w.id, Math.min(MAXLV, w.lv + 2), { v, ...(w.gold ? { gold: w.gold } : {}), ...(w.up ? { up: w.up } : {}) }); C.heal(o); L2[L2.indexOf(w)] = o; C.markForm(o); const u = await C.flash(); u(); sfx.catch(); C.save(true); await sheet('Wrong, but yours', `<div style="width:min(70%,240px);margin:0 auto">${sprite(o.id, { stage: C.stageOf(o), gold: o.gold, v })}</div><div class="credup"><small>${VARIANTS[v].d}</small><b>${VARIANTS[v].n} ${C.formName(o)}</b><small>Level ${o.lv}. ${VARIANTS[v].s}</small></div>`, 0, 'I love it'); return; }
      if (c === 2 && has('weird')) { S().bag.weird--; const [t, f, r] = pick(WEIRD); beep(500, .1, 'triangle', .05); await lines(m, 'Hmm. Hmmmm. Let me lick it.', t); f(); sfx.item(); toast(`You got ${r}.`, 2400); return C.save(); }
      if (c === (has('weird') ? 3 : 2)) { if (has('wrench')) return lines(m, 'You have a wrench. How many wrenches do you NEED?'); if (await say(m.n, ['Big wrench. City property. 400 bread and you never met me.'], ['Buy it', 'Too hot']) !== 0) return; if (!afford(400)) return lines(m, 'That is not 400. That is hopes and dreams.'); spend(400); C.give('wrench'); sfx.catch(); C.save(true); return lines(m, 'There is a hydrant going off up the block. I am just saying words.'); }
    },
    async crate(n) {
      if (S().crate) return lines(n, `No refunds. Give it ${S().crate} more steps. If it hums, hum back.`); const c = await say(n.n, ['Psst. Mystery crate. There is a Stoopid in it. Could be a champion. Could be a mistake.', '600 bread. Walk 100 steps and it wakes up.'], ['Buy it', 'What is in it?', 'Nope']);
      if (c === 1) return lines(n, 'If I knew, it would be a regular crate.'); if (c !== 0) return; if (!afford(600)) return lines(n, 'You are short. I am also short. That is not the point.'); spend(600); S().crate = 100; sfx.catch(); C.save(true); return lines(n, 'Pleasure. We never met. Also, do not feed it.');
    },
    cases: () => lines({}, pick(['Eleven watches. All of them say noon.', 'A trophy for second place in something called Dave.', 'A ring. It says "sorry" on the inside.', 'Shiny badges. One says SHERIFF. One says STAFF. One says HELLO MY NAME IS.'])), junk: () => lines({}, 'A TV, a saxophone and a shoe. You could start a band.'),

    /* THE REC CENTER */
    async warmup(n) {
      if (V.won[n.id]) return lines(n, { w0: 'That one was going in. It was the wind.', w1: 'I did not travel. I MOVED.', w2: 'I was standing still. You ran into me. With your whole team.' }[n.id]); if (!await ready(n.n)) return;
      if (await say(n.n, [{ w0: 'I have never missed. Officially. Nobody writes it down.', w1: 'I get five steps. Everybody knows I get five steps.', w2: 'I am not fouling you. I am just HERE.' }[n.id]], ['Run it', 'Not yet']) !== 0) return; const ids = { w0: [2, 27], w1: [55, 3], w2: [4, 53] }[n.id];
      if (await C.battle({ foes: team(C.topLv() < 8 ? ids.slice(0, 1) : ids, -2), trainer: { n: n.n } }) !== 'win') { if (L0?.id === 'rec') { V.won = {}; await lines(n, 'And that is the streak gone. Start over, champ.'); } return; }
      V.won[n.id] = 1; const k = warm(); C.goal(); await lines(n, { w0: 'Lucky. The rim was moving.', w1: 'Fine. SIX steps. I need six.', w2: 'You went right through me. Rude.' }[n.id]); toast(k === 3 ? 'That is three in a row! Coach is waiting.' : `${k} of 3. Leaving the building resets it.`, 2600); C.save();
    },
    async captain(n) {
      const k = warm(), won = flag('Bbadge'); if (!won && flag('Bwon')) { await lines(n, 'You already beat me and you left without your badge. Nineteen years, nobody ever did that. Come here.'); return ACT.badge(n, false); } if (k < 3) return lines(n, k ? `${k} down. ${3 - k} to go. Do not leave the gym or I forget your face.` : 'You want me? Beat my three warm-ups first. In a row. No going home in the middle.'); if (!await ready(n.n)) return;
      /* house rules: he picks something you were counting on */
      const types = {}; for (const m of C.alive()) for (const id of m.moves) if (MOVES[id].p && MOVES[id].t !== 'Plain') types[MOVES[id].t] = (types[MOVES[id].t] || 0) + 1; const mine = Object.entries(types).sort((a, b) => b[1] - a[1]).slice(0, 2), safe = mine.filter(([t]) => C.alive().every(m => m.moves.some(id => MOVES[id].t !== t)));
      const o = [{ cat: 'snack', t: 'No food on the court. Snacks stay in your pocket.' }, { cat: 'smoke', t: 'No smoke and no drinks. My asthma is real.' }, { flex: 1, t: 'No flexing. This is a PLACE OF LEARNING.' }]; for (const [t] of safe) o.push({ type: t, t: `No ${t} moves in my gym.` }, { type: t, t: `No ${t} moves in my gym.` }); const ban = V.ban ||= pick(o);
      if (await say(n.n, [won ? 'Back for more? Same whistle. New rule.' : 'Three in a row. Cute. This is MY floor, so we play my rules.', `Pickup game rules: ${ban.t}`], ['Bring it', 'Not yet']) !== 0) return; V.ban = 0;
      if (await C.battle({ foes: team([27, 2, 53, 55], won ? 1 : 0), trainer: { n: n.n }, judge: 1, ban, mark: won ? '' : 'Bwon' }) !== 'win') { if (L0?.id === 'rec') { V.won = {}; await lines(n, 'Hit the showers. The showers do not work. Hit them anyway.'); } return; }
      await ACT.badge(n, won);
    },
    async badge(n, won) {
      V.won = {}; const cash = (won ? 75 : 250) + C.topLv() * 5; S().coins += cash; const cr = C.rep(won ? 150 : 500); if (!won) { setFlag('Bbadge'); sfx.catch(); C.save(true); await lines(n, 'I have been captain nineteen years. Take the Street Badge. I am going to go sit in my car.'); await sheet('Street Badge', `<div style="width:170px;margin:6px auto 14px"><svg viewBox="0 0 120 120">${B('M60 6L74 38L110 40L82 62L92 98L60 78L28 98L38 62L10 40L46 38Z', '#ffcf33', '#c98a12', hi(50, 40, 8, 5), 5)}${B(el(60, 56, 17), '#f08a1e', '#a8540c', L('M43 56H77M60 39V73', 3), 4)}</svg></div><div class="credup"><small>${C.big(cash)} bread and</small><b>${cr} street cred</b><small>Everybody on the block saw it</small></div><h3 class="sec">What it gets you</h3><p>10% more bread from every fight, forever. Come back any time for a rematch with a new rule.</p>`, 0, 'Ball is life'); } else { sfx.item(); await lines(n, 'Again? In front of my MOTHER?'); toast(`${cash} bread and ${cr} street cred.`, 2600); } C.goal(); C.save(true);
    },
    crowd: () => say('The Bleachers', [pick(['"I got ten on whoever that is!"', '"My nephew plays better and my nephew is four!"', '"DEFENSE! Or OFFENSE! I do not know this sport!"', '"Pass it! There is nobody to pass it to! PASS IT!"'])]), bass: () => { sfx.boom(); return lines({}, 'Your ribs heard that.'); },

    /* THE ABANDONED SUBWAY STATION */
    async roamer(n) {
      if (V.won[n.id]) return lines(n, { s0: 'I touched the rail once. ONCE. Now radios follow me.', s1: 'Swipe again. Swipe again. Swipe again.', s2: 'I have been waiting for this train since I was nine.' }[n.id]); if (!await ready(n.n)) return; await lines(n, { s0: 'You hear humming? That is me. I hum now.', s1: 'That will be $2.90. No? Then we fight about it.', s2: 'The next train arrives in... we have time to fight.' }[n.id]);
      const t = { s0: [54, 14, 12], s1: [40, 37, 55], s2: [30, 51, 31] }[n.id], lv = Math.max(46, Math.min(MAXLV, C.topLv())); if (await C.battle({ foes: t.map((i, k) => C.make(i, Math.min(MAXLV, lv - 1 + k))), trainer: { n: n.n } }) !== 'win') return; V.won[n.id] = 1; const c = rnd(125, 225); S().coins += c; await lines(n, { s0: 'You grounded me. That is an electricity joke. I am proud of it.', s1: 'Insufficient fare. Story of my life.', s2: 'Delayed again.' }[n.id]); toast(`+${c} bread. They come back when you do.`, 2600); C.save(true);
    },
    async vending() {
      const s = S(); if (await say('Vending Machine', [`120 bread. It says MAYBE where the brand should be. You have ${s.coins}.`], ['Put it in', 'Walk away']) !== 0) return; if (!afford(120)) return lines({}, 'It laughed. Machines do not laugh. It laughed.'); spend(120); sfx.shake(); await wait(500); const r = Math.random();
      if (r < .42) { sfx.miss(); if (await say('', [pick(['It ate your money. It hummed a little.', 'The spiral turned. Then it stopped. Then it turned BACK.'])], ['Kick it', 'Accept it']) !== 0) return C.save(); sfx.big(); if (Math.random() < .35) { const k = pick(LOOSE); await lines({}, `It coughed up ${found(k)}`); } else await lines({}, pick(['Your foot hurts now. Great.', 'It kicked back. HOW did it kick back?'])); return C.save(); }
      const k = pick(r < .8 ? LOOSE : GOOD), n = r > .96 ? 3 : 1; sfx.item(); await lines({}, n > 1 ? `JACKPOT. ${C.give(k, n)}!` : `Clunk. ${found(k)}`); C.save();
    },
    seat: () => lines({}, 'A newspaper from 1987. The horoscope is about you. It is not good.'), pillar: () => lines({}, pick(['"NOPE." Good advice.', 'Scratched in: "If you can read this, turn around."', 'Somebody wrote a phone number. It is your phone number.'])), tracks: () => lines({}, pick(['Do not go down there. Something down there just said "do not go up there."', 'The tunnel breathes in. The tunnel does not breathe out.']))
  };

  /* ============================================================  THE STREET  ============================================================ */
  const EV = {}; for (const e of EVENTS) EV[e.id] = e; const HEAVY = [6, 17, 21, 25, 26, 31, 39, 51, 53];
  const inside = e => { const [x, y, w, h] = e.safe; return S().x >= x && S().y >= y && S().x < x + w && S().y < y + h; };
  /* an event is over until its timer runs out, and never closes on top of you */
  const done = e => (S().ev[e.id] || 0) > Date.now() - e.mins * 60000 || !!e.safe && inside(e), over = e => { S().ev[e.id] = Date.now(); };
  for (const n of npcs) if (n.kind === 'street' && (n.ev.kind === 'hydrant' || n.ev.kind === 'car')) n.off = () => done(n.ev);
  const label = n => ({ hydrant: 'Fix it', car: 'Honk', mattress: 'Poke', dumpster: 'Look', flip: 'Play' }[n.ev.kind] || 'Talk');
  const jump = async (e, hi) => { e.quiet = Date.now() + 40000; over(e); sfx.start(); const z = C.zone(), r = await C.battle({ foes: [wildOne(roll(z.wild.filter(w => w[1] >= 1).concat([[e.kind === 'dumpster' ? 52 : 37, 3]])), rnd(...z.lv))], hi }); if ((r === 'win' || r === 'caught') && Math.random() < .4) { C.give('weird'); toast('You found a weird thing. The pawn shop might know.', 2800); C.save(); } };
  async function street(n) {
    const e = n.ev;
    if (e.kind === 'hydrant') {
      const h = C.alive().find(m => HEAVY.includes(m.id)), o = [...(has('wrench') ? ['Use the wrench'] : []), ...(h ? [`Send ${C.nm(h)}`] : []), 'Leave it']; if (o.length === 1) return say('', ['The hydrant is blasting water across the whole sidewalk.', 'You need a big wrench, or a really heavy Stoopid to sit on it.']); const c = await say('', ['The hydrant is blasting water across the whole sidewalk.'], o); if (o[c] === 'Leave it') return;
      const w = o[c] === 'Use the wrench'; sfx.big(); await say('', [w ? 'Righty tighty. The water stopped. You are basically the mayor.' : `${C.nm(h)} sat on it. The water stopped. Nobody clapped, but they should have.`]); over(e); C.rep(30); C.goal(); if (!C.alive().length) return C.save(); const id = roll(e.wild); await C.battle({ foes: [wildOne(id, near(rnd(-1, 1)), .06)], hi: `${DEX[id].name} was hiding behind the water!` }); return C.save();
    }
    if (e.kind === 'car') {
      const c = await say('', ['A car is double-parked across the alley. Hazards on. Nobody in it.'], ['HOOOONK', 'Leave it']); if (c !== 0) return; beep(330, .5, 'sawtooth', .07); beep(415, .5, 'sawtooth', .06); await wait(500);
      const w = { n: 'Five Minute Frank' }; if (Math.random() < .3) { await lines(w, 'OKAY! OKAY! I said five minutes! It has been... oh. It has been a day.'); } else { if (!C.alive().length) return lines(w, 'Honk again when you can back it up.'); await lines(w, pick(['I am RIGHT HERE. I was RIGHT HERE the whole time.', 'You honked at a man eating a sandwich. Think about that.'])); if (await C.battle({ foes: team(C.topLv() > 8 ? [7, 6] : [6], -1), trainer: w }) !== 'win') return; await lines(w, 'I am moving it. I am moving it to a WORSE spot.'); }
      over(e); e.loot = 1; C.rep(25); sfx.whoosh(); toast('The alley is clear.', 1800); return C.save();
    }
    if (e.kind === 'mattress' || e.kind === 'dumpster') { if (done(e)) return say('', [e.kind === 'dumpster' ? 'Quiet in there now. Too quiet. Fine, regular quiet.' : 'FREE. It is still not worth it.']); if (!C.alive().length) return say('', ['It moved. You should not touch it with nobody to protect you.']); return jump(e, e.kind === 'dumpster' ? 'The lid flew open!' : 'The mattress was not empty!'); }
    if (e.kind === 'flip') return flip();
    if (e.kind === 'nosey') return done(e) ? say('Miss Peaches', [pick(['I am watching. I am always watching. I also have snacks.', 'Go on. Walk nice.'])]) : nosey(n);
  }
  async function nosey(n) {
    const i = rnd(0, 3); n.alert = performance.now(); sfx.start(); await wait(520); n.alert = 0; await say('Miss Peaches', ['STOOP WATCH! Do not move!', ['I know your walk. I do not LIKE your walk.', 'You were on this block yesterday. And the day before. SUSPICIOUS.', 'Those shoes are not from around here.', 'I have your whole life written down in this notebook.'][i]]);
    const r = await C.battle({ foes: team(C.topLv() > 7 ? [49, 37] : [13], -1), trainer: { n: 'Miss Peaches' } }); if (r === 'lose') return; if (r === 'win') { over(n.ev); await say('Miss Peaches', [['Hm. The walk is growing on me.', 'I will allow it. I am writing it down, but I will allow it.', 'Nice shoes. Tell your mother I said hello.', 'I am going to need a second notebook.'][i]]); C.rep(35); C.save(true); } else n.cool = 1;
  }
  async function flip() {
    const w = 'Heads or Tails Hal'; let c = await say(w, ['Double or nothing. It is a regular coin. Do not look at the coin.'], [10, 50, 200].map(b => `${b} bread`).concat('Walk away')); if (c > 2) return; let bet = [10, 50, 200][c]; if (!afford(bet)) return say(w, ['You cannot bet hopes. I tried that.']);
    spend(bet); C.save(); let pot = bet, k = 0;
    for (;;) {
      const h = await say(w, [pot === bet ? 'Call it.' : `${pot * 2} on the line. Call it.`], ['Heads', 'Tails']), up = Math.random() < .5 ? 0 : 1; await coin(up); if (up !== h) { sfx.miss(); await say(w, [pick([`${['Heads', 'Tails'][up]}. The coin has spoken. I love this coin.`, 'Oof. The sidewalk giveth.'])]); return C.save(); }
      pot *= 2; k++; sfx.catch(); if (k > 3) { await say(w, ['Okay, that is enough. My kids have to eat. I do not have kids. I might.']); break; } if (await say(w, [`${pot} bread. That is yours. OR...`], ['Take the money', 'Let it ride']) === 0) break;
    }
    S().coins += pot; sfx.item(); toast(`${pot} bread. Walk away. Walk away now.`, 2400); C.save(true);
  }
  const coin = up => new Promise(r => { const e = $('coinflip'), face = i => i ? `<circle cx="50" cy="50" r="44" fill="#ffcf33" stroke="${K}" stroke-width="6"/>${L('M34 64Q50 34 66 64M50 38V28', 6)}` : `<circle cx="50" cy="50" r="44" fill="#ffcf33" stroke="${K}" stroke-width="6"/>${eye(38, 44, 6) + eye(62, 44, 6)}${L('M34 64Q50 76 66 64', 5)}`; e.innerHTML = `<svg viewBox="0 0 100 100">${face(up)}</svg>`; e.hidden = false; sfx.item(); const a = calm || self.FAST ? Promise.resolve() : e.firstChild.animate([{ transform: 'translateY(0) scaleX(1)' }, ...[...Array(9)].map((_, i) => ({ transform: `translateY(${-150 * Math.sin((i + 1) / 10 * Math.PI)}px) scaleX(${i % 2 ? 1 : .08})` })), { transform: 'none' }], { duration: 900, easing: 'linear' }).finished; a.then(() => setTimeout(() => { e.hidden = true; r(); }, self.FAST ? 0 : 650)); });

  /* every step, inside or out: the crate gets closer to waking up */
  function step() { const s = S(); if (s.crate > 0 && !--s.crate) return hatch; if (s.pop > 0 && s.bag.poppers) { if (!--s.pop) return popOut; if (POPTALK[s.pop]) toast(POPTALK[s.pop], 2800); } return null; }
  async function hatch() {
    const r = Math.random(), s = S(); let m, t; sfx.rumble(); await say('', ['The mystery crate is shaking. The mystery crate is SCREAMING.']);
    if (r < .42) { m = C.make(roll([[34, 2], [18, 2], [50, 2], [12, 3], [26, 2], [48, 3], [55, 3], [10, 2], [21, 2], [1, 1], [2, 1], [3, 1]]), near(4, 8), Math.random() < .2 ? { gold: 1 } : {}); t = 'Oh. OH. This one is a PROBLEM. In a good way.'; }
    else if (r < .74) { m = C.make(roll([[36, 3], [40, 3], [27, 3], [33, 3], [28, 3], [47, 2]]), near(0)); t = 'It is... fine. It is a regular one. It looks relieved.'; } else { m = C.make(pick([14, 40, 13, 4]), 1, { nick: pick(['Refund', 'Oops', 'Wet Cardboard', 'Nobody', 'As Is']) }); t = 'It is level one. It is holding a receipt. The receipt says NO.'; }
    addMon(m); C.goal(); sfx.catch(); C.save(true); await sheet('The crate opened', `<div style="width:min(66%,230px);margin:0 auto">${sprite(m.id, { stage: C.stageOf(m), gold: m.gold, v: m.v })}</div><div class="credup"><small>${m.gold ? 'A shiny one!' : 'Say hello to'}</small><b>${C.nm(m)}</b><small>Level ${m.lv}</small></div><p style="margin-top:12px">${t}</p><p class="note" style="margin-top:8px">${s.party.includes(m) ? 'It joined your squad.' : 'Your squad is full, so it is on your couch.'}</p>`, 0, 'Okay then');
  }
  /* called on every step outside. Returns something to run, or nothing */
  function walked() {
    const s = S(), h = step(); if (h) return h; for (const e of EVENTS) if (e.prize && e.loot && s.x === e.prize[0] && s.y === e.prize[1]) { e.loot = 0; const k = Math.random() < .35 ? pick(GOOD) : 'weird'; sfx.item(); toast(`Hidden in the alley: ${C.give(k)}.`, 2400); C.save(); } if (s.low || !C.alive().length) return null;
    for (const e of EVENTS) { if ((e.kind === 'mattress' || e.kind === 'dumpster') && Math.abs(e.x - s.x) + Math.abs(e.y - s.y) === 1 && !done(e) && Date.now() > (e.quiet || 0) && Math.random() < .3) return () => jump(e, e.kind === 'dumpster' ? 'The dumpster lid flew open. AMBUSH!' : 'Something was under the mattress. AMBUSH!'); }
    const n = NOSEY; if (n) { const d = Math.abs(n.x - s.x) + Math.abs(n.y - s.y); if (n.cool && d > 6) n.cool = 0; if (!n.cool && s.x === n.x && s.y > n.y && s.y - n.y < 4 && !done(n.ev)) return () => { s.dir = 1; return nosey(n); }; } return null;
  }
  const NOSEY = npcs.find(n => n.kind === 'street' && n.ev.kind === 'nosey');
  /* street props, drawn with everybody else so you can walk behind them */
  function drawStreet(L1, now, ox, oy, T) {
    for (const e of EVENTS) {
      if (Math.abs(e.x - S().x) > 12 || Math.abs(e.y - S().y) > 14) continue; const off = done(e), a = C.SPR[e.kind]; const pic = (x, y, dx = 0) => a && g.drawImage(a.c, x * T - ox + dx, (y + 1) * T - oy - a.h * T, a.w * T, a.h * T);
      if (e.kind === 'hydrant') L1.push([e.y + .02, () => { if (off && !(S().x === e.x && S().y === e.y)) { g.fillStyle = '#5ab8f066'; g.beginPath(); g.ellipse((e.x + .5) * T - ox, (e.y + .8) * T - oy, T * .44, T * .16, 0, 0, 7); g.fill(); } if (off) return pic(e.x + 1, e.y); pic(e.x, e.y); for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, t = calm ? (i * .37) % 1 : (now / 620 + i * .137) % 1, X = (e.x + .5) * T - ox + s * t * T * (.6 + (i % 5) * .16), Y = (e.y + .45) * T - oy - Math.sin(t * Math.PI) * T * (.55 + (i % 4) * .2) + t * T * .5; g.fillStyle = i % 3 ? '#7fd4f4' : '#fffaf0'; g.beginPath(); g.arc(X, Y, T * (.06 + (i % 3) * .025), 0, 7); g.fill(); } }]);
      else if (e.kind === 'car') { if (!off) L1.push([e.y, () => { pic(e.x, e.y); if (calm || Math.sin(now / 260) > 0) for (const x of [.16, 1.84]) glow((e.x + x) * T - ox, (e.y + .56) * T - oy, T * .42, '#ff9a2acc'); }]); if (e.loot && e.prize) L1.push([e.prize[1] - .1, () => C.SPR.sack && g.drawImage(C.SPR.sack.c, e.prize[0] * T - ox, e.prize[1] * T - oy - (calm ? 0 : Math.abs(Math.sin(now / 420)) * 3), T, T)]); }
      else if (a && a.w && e.kind !== 'nosey' && e.kind !== 'flip') L1.push([e.y, () => { const j = !off && !calm && Math.sin(now / 1100 + e.x) > .82 ? Math.sin(now / 24) * T * .04 : 0; pic(e.x - (a.w - 1) / 2, e.y, j); }]);
    }
  }
  /* battle backdrop when the fight starts indoors */
  function scene() {
    if (L0.sewer) return SEWER_SCENE();
    const k = ROOMS_LOOK[L0.id], p = L0.props.map(q => q[0]).filter((q, i, a) => a.indexOf(q) === i && RART[q][1] < 3).slice(0, 3);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="300" fill="${k.wall}"/><g transform="translate(-20 96) scale(.9)">${k.wl(L0.w)}</g><rect y="0" width="400" height="60" fill="${k.far}" opacity=".45"/><rect y="272" width="400" height="16" fill="${k.trim}"/>${p.map((q, i) => `<g transform="translate(${10 + i * 140} ${292 - RART[q][1] * 52}) scale(.52)">${RART[q][2]()}</g>`).join('')}<rect y="288" width="400" height="272" fill="${k.floor}"/><rect y="288" width="400" height="14" fill="${K}" opacity=".22"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path d="M${200 + (i - 3.5) * 40} 288L${200 + (i - 3.5) * 170} 640" stroke="${K}" opacity=".13" stroke-width="5"/>`).join('')}${[312, 346, 396, 466, 550].map(y => `<path d="M0 ${y}H400" stroke="${K}" opacity=".13" stroke-width="${3 + (y - 300) / 40}"/>`).join('')}${L0.dark ? '<rect width="400" height="560" fill="#07060a" opacity=".38"/>' : ''}</svg>`;
  }
  const hint = () => L0.sewer ? SW.hint() : L0.id === 'bodega' && !flag('Bcat') ? 'Something is eating the chip rack. Go look.' : L0.id === 'laundry' && !flag('Bload') ? 'Open the dryer that shakes. Leon wants quarters.' : L0.id === 'rec' ? warm() === 3 ? 'Three in a row! Go see Coach Sweatpants.' : `Warm-ups beaten: ${warm()} of 3. Leaving resets it.` : L0.hint;
  const SW = makeSewer(C, { R: R0, enter, trigAt, roll, get room() { return L0; }, get V() { return V; }, shut: () => { L0 = null; $('sign').classList.remove('on'); } }); Object.assign(ACT, SW.ACTS);
  Object.assign(ACT, {
    lift: () => CLOSET.lift(L0), mirror: () => CLOSET.mirror(FLOORS[L0.no]), dummy: n => CLOSET.fit(n.id), fitclerk: () => CLOSET.clerk(L0), fitprop: () => say('', [CLOSET.next('p' + L0.fit, TOWER[L0.no].prop)]),
    fitcust: async n => { const f = L0.fit; if (f === 'dock' && S().ribbons.length < 8 && Math.random() < .25) return lines(n, 'The top floor is for people with all eight chains. I am not allowed to look at the button.'); return lines(n, CLOSET.next('c' + f, TOWER[L0.no].say)); }
  });
  return { SW, CLOSET, dealOn, get on() { return !!L0; }, get id() { return L0?.id; }, enter, leave, out, frame, act, tap, street, walked, drawStreet, scene, label, done, byId, ACT, EV, R: R0, N, get V() { return V; }, place, hatch, canGo, goal: () => [L0.name, hint()], get tune() { return L0 ? L0.tune || 'walk' : 'walk'; } };
}
