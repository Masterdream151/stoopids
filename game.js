/* ============================================================
   GAME — rules, battle, overworld, menus and saving.
   ============================================================ */
{
const $ = id => document.getElementById(id), rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const MAXLV = 60, MAPV = 2;
/* cat: which shelf it sits on. fight: only makes sense mid fight. */
/* ---------- state ---------- */
const fresh = () => ({ v: 1, mv: MAPV, lair: {}, x: ZONES.stoop.start[0], y: ZONES.stoop.start[1], dir: 1, party: [], box: [], bag: { basket: 0, food: 0 }, coins: 120, ribbons: [], beat: {}, got: {}, seen: {}, caught: {}, forms: {}, visited: { stoop: 1 }, fits: {}, look: null, home: 'stoop', mute: false, music: true, cred: 0, rk: 0, step: 0, low: 0, ride: 0, dry: 0, dug: {}, cut: {}, wear: '', mugs: [], gang: null, pop: 0, gave: 0, glit: 0, chef: 0, daily: { d: '', n: 0 }, busts: 0, crate: 0, hair: 0, ev: {}, at: 0 });
const REFILL = 5 * 60 * 1000;
/* Street cred. Whatever your fighter earns levels it up, and the same number goes on your own name.
   Your total sets your rank, and every rank keeps the perks below it. */
/* step: how often you get a little something on the way to the next one, so there is always something close */
const RANKS = [
  { n: 'Nobody', at: 0, step: 600, perk: 'You can Flex in a fight, if you hit hard enough to back it up.' },
  { n: 'Somebody\'s Cousin', at: 600, step: 600, perk: '10% off at every corner store.', off: .1, gifts: ['food', 'mint', 'basket'] },
  { n: 'Known Around Here', at: 3000, step: 1000, perk: 'Nobody tries to stop you. Run always works.', gifts: ['food', 'picnic', 'mint', 'slice'] },
  { n: 'Block Famous', at: 10000, step: 2000, perk: '25% more bread from every fight.', gifts: ['blunt', 'picnic', 'revive', 'doggy'] },
  { n: 'Respected', at: 30000, step: 4500, perk: '20% off, and most stash owners let it slide.', off: .2, gifts: ['blunt', 'blue', 'revive', 'brass', 'feed'] },
  { n: 'Untouchable', at: 75000, step: 7500, perk: 'Your first Flex in a fight also drops their attack and defense, if it works.', gifts: ['golden', 'bec', 'energy', 'bail', 'gummy'] },
  { n: 'Neighborhood Myth', at: 150000, step: 20000, perk: '30% off, and wild ones ask to join you way more.', off: .3, gifts: ['golden', 'rice', 'phone', 'protein', 'bec'] },
  { n: 'Painted On The Wall', at: 350000, step: 27500, perk: 'Your bench learns by watching. The ones who did not fight get 20% instead of 10%.', gifts: ['duffel', 'protein', 'rice', 'biohaz', 'glitter'] },
  { n: 'Citywide Problem', at: 900000, step: 27500, perk: 'Every bag you throw works 15% better.', gifts: ['biohaz', 'protein', 'plate', 'duffel', 'uncle'] },
  { n: 'The Reason There Are Rules', at: 2000000, step: 50000, perk: 'Shiny ones show up half again as often.', gifts: ['body', 'eggs', 'bar', 'bubble', 'sneaks'] }
];
/* ranks used to take less. Whatever you got to back then is yours for good */
const OLD_AT = [0, 400, 1800, 5000, 11000, 22000, 45000], oldRank = c => OLD_AT.reduce((r, a, i) => c >= a ? i : r, 0), oldNeed = lv => Math.floor(8 * Math.pow(lv, 1.2));
const rankOf = c => RANKS.reduce((r, q, i) => c >= q.at ? i : r, 0), rank = () => Math.max(rankOf(S.cred), S.rk || 0), big = n => n.toLocaleString('en-US');
/* every step you ever passed, counted from the very start, and how far the next one is */
const stepsIn = i => Math.ceil((RANKS[i + 1].at - RANKS[i].at) / RANKS[i].step);
const stepOf = c => { const r = rankOf(c); let n = Math.floor((c - RANKS[r].at) / RANKS[r].step); for (let i = 0; i < r; i++) n += stepsIn(i); return n; };
const nextStep = c => { const r = rankOf(c), q = RANKS[r], from = q.at + Math.floor((c - q.at) / q.step) * q.step, to = Math.min(from + q.step, RANKS[r + 1]?.at ?? Infinity); return { from, to, left: to - c, pct: (c - from) / (to - from) * 100 }; };
const nameOff = () => { let off = 0; for (let i = 0; i <= rank(); i++) off = RANKS[i].off || off; return off; }, price = k => Math.max(5, Math.round(ITEMS[k].cost * (1 - nameOff()) / 5) * 5), fitPrice = n => Math.round(n * (1 - nameOff()) / 10) * 10;
const topLv = () => Math.max(1, ...S.party.map(m => m.lv));
const rep = n => { n = Math.round(n); S.cred += n; S.rk = Math.max(S.rk || 0, rankOf(S.cred)); return n; };
/* losing face costs cred, but never a rank you already earned */
const lose = n => { const a = Math.max(0, Math.min(Math.round(n), S.cred - RANKS[rankOf(S.cred)].at)); S.cred -= a; return a; };
let S = fresh(), mode = 'title';

/* ---------- monster maths ---------- */
/* monsters with an entry in evolutions.js change form; the rest level up at 16 and 32 */
const stageOf = m => DEX[m.id].legend || DEX[m.id].toxic ? 0 : DEX[m.id].evo ? DEX[m.id].evo.filter(e => m.lv >= e.lv).length : m.lv >= 32 ? 2 : m.lv >= 16 ? 1 : 0;
const form = m => formOf(m.id, stageOf(m));
const grown = m => { const e = DEX[m.id].evo; return e ? e.length === 1 ? [1, 1.18][stageOf(m)] : [1, 1.18, 1.3][stageOf(m)] : [1, 1.08, 1.16][stageOf(m)]; };
const stat = (m, i) => { const b = DEX[m.id].base[i], k = grown(m) * (VARIANTS[m.v]?.k[i] || 1) * (1 + GYMUP * (m.up?.[i] || 0)); return Math.floor((2 * b * m.lv / 100 + (i ? 5 : m.lv + 10)) * k); };
const maxhp = m => stat(m, 0), /* about 2 fights your own size to level up early, 3 in the twenties, 4 at forty */
  need = lv => Math.floor(15 * Math.pow(lv, 1.2) * (1 + .25 * Math.pow(lv / 50, 3)));
const known = m => [...new Set(learnset(m.id).filter(([l]) => l <= m.lv).map(x => x[1]))];
const pow = v => v.p * (v.hits || 1) * (v.fx === 'low' ? 1.5 : v.fx === 'backfire' ? .7 : v.fx === 'delay' ? .65 : 1) * Math.min(v.a, 100) / 100;
function bestMoves(id, lv) {
  const k = [...new Set(learnset(id).filter(([l]) => l <= lv).map(x => x[1]))], hit = k.filter(x => MOVES[x].p).sort((a, b) => pow(MOVES[b]) - pow(MOVES[a])), out = [];
  if (DEX[id].odd) out.push('odd' + id);
  for (const x of hit) if (out.length < 3 && !out.includes(x) && out.filter(o => MOVES[o].t === MOVES[x].t).length < 2) out.push(x);
  const s = k.filter(x => !MOVES[x].p && x !== 'trash')[0] || k.find(x => !MOVES[x].p); if (s) out.push(s); for (const x of hit) if (out.length < 4 && !out.includes(x)) out.push(x); return out.slice(0, 4);
}
const make = (id, lv, o = {}) => { const m = { id, lv, xp: 0, moves: bestMoves(id, lv), st: null, ...o }; m.hp = maxhp(m); m.f = stageOf(m); return m; };
const eff = (t, d) => TYPES[t].beats.includes(d) ? 1.6 : TYPES[d].beats.includes(t) ? .6 : 1;
const heal = m => { m.hp = maxhp(m); m.st = null; };
/* corner stores and Granny fix everybody, the ones in the stash too */
const hurtOne = m => m.hp < maxhp(m) || !!m.st, healAll = () => { const was = S.party.some(hurtOne); [...S.party, ...S.box].forEach(heal); return was; };
const alive = () => S.party.filter(m => m.hp > 0);
const formName = m => form(m).name, nm = m => m.nick || (VARIANTS[m.v] ? VARIANTS[m.v].n + ' ' : '') + form(m).name, cleanNick = t => String(t || '').replace(/[^\p{L}\p{N} .!?'-]/gu, '').trim().slice(0, 14), tcol = t => TYPES[t].c;
const tag = t => `<span class="tag" style="background:${TYPES[t].d}">${t}</span>`;
const foundIn = id => DEX[id].where ? DEX[id].where : DEX[id].toxic ? 'Standing around in the sewers, somewhere behind something locked. There is only one' : DEX[id].water ? 'Only in the water. ' + Object.keys(WATERS).filter(z => WATERS[z].wild.some(w => w[0] === id)).map(z => ZONES[z].n).join(', ') : DEX[id].stash ? 'Nowhere. He finds you, right after you take a stash out of a garbage can' : DEX[id].legend ? 'One hidden spot somewhere in the city. It moves if you let it get away' : Object.values(ZONES).filter(z => z.wild.some(w => w[0] === id)).map(z => z.n).join(', ');
/* legends: which spot each one is in right now */
const legendIn = zid => { for (const id in S.lair) if (S.lair[id] === zid && !S.beat['L' + id]) return +id; return 0; };
function roost(id) { const used = Object.keys(S.lair).filter(k => +k !== id && !S.beat['L' + k]).map(k => S.lair[k]), free = Object.values(ZONES).filter(z => z.lair && z.id !== S.lair[id] && !used.includes(z.id)); S.lair[id] = pick(free).id; }
const seatLegends = () => { for (const d of LEGENDS) if (!S.lair[d.id]) roost(d.id); };
const rumour = () => { const l = LEGENDS.filter(d => !S.beat['L' + d.id]); if (!l.length) return 'All five legends roll with you now. Somebody should write a song.'; const d = pick(l), z = ZONES[S.lair[d.id]].n; return pick([`Something big is living in ${z}. The rent just went up.`, `People in ${z} say the ground shook last night. Look off the road, behind everything.`, `My cousin saw ${d.name} in ${z}. My cousin also lies. But still.`]); };
const markForm = m => { if (DEX[m.id].evo && stageOf(m)) S.forms[m.id + '.' + stageOf(m)] = 1; };
const nForms = () => Object.keys(S.forms).length, evoNext = m => DEX[m.id].evo?.find(e => e.lv > m.lv);
const nCaught = () => Object.keys(S.caught).length;

/* ---------- saving: this device at once, then your private copy online ---------- */
let cloud = null, cloudReady = false, cloudOk = false, fails = 0, writing = false, dirty = false, newer = null, lastCloud = 0, again = false, synced = 0; try { synced = +localStorage.getItem('stoopidssync') || 0; } catch (e) {}
const KEY = 'stoopids1';
/* the time only moves when something in the game really changed, so opening and closing an old game never makes it look new */
let lastBody = ''; const body = () => { const { at, alias, ...g } = S; return JSON.stringify(g); };
const pack = () => { const b = body(); if (b !== lastBody || !S.at) { lastBody = b; S.at = Date.now(); } return JSON.stringify(S); };
/* which save this device and the account last agreed on */
const agree = at => { synced = at; try { localStorage.setItem('stoopidssync', at); } catch (e) {} };
function save(now) {
  if (!S.party.length) return; const j = pack(); try { localStorage.setItem(KEY, j); } catch (e) {} self.onSave?.(j); dirty = true; if (now || Date.now() - lastCloud > (self.ACCOUNT ? 60000 : 20000)) push();
}
async function push() {
  if (writing) { again = true; return; } if (!cloudReady || !dirty || newer) return; writing = true; again = dirty = false; lastCloud = Date.now(); const sent = S.at;
  try { await cloud.set({ json: JSON.stringify(S), at: S.at }); cloudOk = true; fails = 0; if (self.ACCOUNT) agree(sent); if (again) queueMicrotask(push); } catch (e) { dirty = true; if (self.ACCOUNT) await acctTrouble(e); else if (++fails > 3 && !cloudOk) cloudReady = false; } writing = false;
}
const readLocal = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.party && s.party.length ? s : null; } catch (e) { return null; } };
const adopt = s => { const old = s.mv !== MAPV; S = Object.assign(fresh(), s, cleanFits(s));
  /* a game from before ranks took more: keep the rank, and keep every Stoopid just as close to its next level */
  if (s.rk === undefined) { S.rk = Math.max(oldRank(S.cred), rankOf(S.cred)); S.step = stepOf(S.cred); for (const m of [...S.party, ...S.box]) if (DEX[m.id]) m.xp = Math.min(Math.floor((m.xp || 0) * need(m.lv) / oldNeed(m.lv)), need(m.lv) - 1); }
  if (old) { S.mv = MAPV; [S.x, S.y] = (ZONES[S.home] || ZONES.stoop).home; S.dir = 0; } else if (at(S.x, S.y) === SOLID) { [S.x, S.y] = zoneAt(S.x, S.y).home; S.dir = 0; } S.lair = { ...S.lair }; S.party = S.party.filter(m => DEX[m.id]); S.box = S.box.filter(m => DEX[m.id]); for (const m of [...S.party, ...S.box]) m.hp = clamp(m.hp, 0, maxhp(m)); for (const m of S.box) { m.f = stageOf(m); markForm(m); } if (S.alias) setAlias(S.alias); };
/* ---------- street names and RANKINGS, on your own website only: see BOARD in account.js ---------- */
const NAMEMAX = 16, tidyName = n => String(n ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} .,'!?$&*_+-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAMEMAX).trim();
/* cursing is fine, slurs are not */
const badName = n => { const a = n.toLowerCase().replace(/[@4]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[$5]/g, 's').replace(/7/g, 't'), b = a.replace(/[^a-z]/g, ''); return /n+i+g+g+(e|a|u|i|l)|n+i+g+(er|a)+s?$|f+a+g+(g|ot|s?$)|\bk+i+k+e+s?\b|chink|gook|wetback|beaner|tr+a+n{2,}(y|ie)|towelhead|porchmon|hitler|nazi|kkk/.test(b) || /\b(coons?|spics?|rape[drs]?|dykes?|retard(s|ed)?|rapists?|ped(o|os|ophiles?)|heil)\b/.test(a); };
const alias = () => { if (S.alias) return S.alias; try { return tidyName(localStorage.getItem('stoopidsalias')); } catch (e) { return ''; } };
function setAlias(n) { if (n) S.alias = n; else delete S.alias; try { n ? localStorage.setItem('stoopidsalias', n) : localStorage.removeItem('stoopidsalias'); } catch (e) {} }
let nameSaid = 0, posted = '', postAt = 0, posting = false;
/* every kind counts once, so doubles add nothing. The only one that ever leaves your squad or couch is the shiny one Manny gets (S.gave), and that still counts as bagged */
const nBagged = () => ROSTER.filter(c => S.caught[c.id]).length, nShiny = () => new Set([...S.party, ...S.box].filter(m => m.gold).map(m => m.id).concat(S.gave || [])).size;
/* puts your line on the RANKINGS. Quiet unless it is told to be loud; true once it is up there */
async function rankMe(now, loud) {
  if (!self.BOARD || !alias() || posting || self.ACCOUNT?.in && (!cloudReady || newer)) return false; const name = alias(), cred = clamp(Math.round(S.cred) || 0, 0, 99999999), bagged = nBagged(), shiny = nShiny(), rk = rank(), k = () => [BOARD.id, name, cred, bagged, shiny, rk].join('|');
  if (BOARD.held) { if (loud) throw Object.assign(new Error('Log in first.'), { code: 'LOGIN' }); return false; } if (posted === k()) return true; if (!now && Date.now() - postAt < 60000) return false; posting = true; postAt = Date.now(); let err = null;
  try { await BOARD.post({ name, cred, bagged, shiny, rank: rk }); posted = k(); } catch (e) { err = e; } posting = false; if (err && loud) throw err; return !err;
}
const boardSay = e => e.code === 'OFFLINE' ? e.message : 'RANKINGS are not open yet. They are coming soon.';
/* asks for a street name; true once there is one */
const askAlias = () => sheet('Street Name/Alias', `<p>What do they call you out here? This goes on the RANKINGS next to your street cred.</p><form id="nF" novalidate style="margin-top:14px"><input id="nI" class="nick" type="text" aria-label="Street name or alias" maxlength="${NAMEMAX}" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Your alias"><p id="nN" role="status" style="margin-top:10px;min-height:1.4em"></p><div class="btns"><button id="nG" class="sun" type="submit">That is me</button></div></form><p class="note" style="margin-top:14px">Everybody who plays can see it, so do not use your real name. You can change it any time.</p>`, (b, done) => {
  const i = b.querySelector('#nI'), n = b.querySelector('#nN'), g = b.querySelector('#nG'); i.value = alias();
  b.querySelector('#nF').onsubmit = async e => {
    e.preventDefault(); const v = tidyName(i.value); if ([...v].length < 2) { n.textContent = 'Use at least 2 letters or numbers.'; sfx.miss(); return; } if (badName(v)) { n.textContent = 'Not that one. Pick another.'; sfx.miss(); return; }
    g.disabled = true; n.textContent = 'Putting you on the board...'; setAlias(v); if (S.party.length) save(true); i.blur(); let msg = `You are on the RANKINGS, ${v}.`;
    for (let t = 0; posting && t < 40; t++) await new Promise(r => setTimeout(r, 100));
    try { if (!await Promise.race([rankMe(true, true), new Promise(r => setTimeout(r, 6000, false))])) msg = `Got it, ${v}. You will be on the RANKINGS in a minute.`; } catch (x) { msg = x.code === 'LOGIN' ? `Got it, ${v}. Log in and the RANKINGS will show it.` : x.code === 'OFFLINE' ? `Got it, ${v}. You go on the RANKINGS when the internet is back.` : `Got it, ${v}. RANKINGS are not open yet, so you go on there once they are.`; }
    sfx.catch(); done(true); toast(msg, 3400); nameSaid = Date.now();
  };
});
/* the three boards take turns, five seconds each. Touch the list and it waits for you */
const BOARDS = [
  { k: 'cred', t: 'Street cred', u: 'street cred', mine: () => Math.round(S.cred) },
  { k: 'bagged', t: 'Bagged', u: 'Stoopids bagged', of: 1, mine: () => nBagged() },
  { k: 'shiny', t: 'Shiny', u: 'shiny ones bagged', of: 1, mine: () => nShiny() }
];
/* the same street name, spelled the same, with the same score is one player on two devices: show one line. Yours wins, then the better rank */
function oneEach(rows) {
  const seen = new Map(), best = (a, b) => a.id === BOARD.id ? a : b.id === BOARD.id ? b : (b.rank || 0) - (a.rank || 0) > 0 ? b : a;
  for (const r of rows) { const k = r.n + '|' + tidyName(r.name), o = seen.get(k); seen.set(k, o ? best(o, r) : r); } return [...seen.values()];
}
const TURN = 5000, HOLD = 12000; let boardAt = 0;
async function rankings() {
  let live = true, timer = 0;
  const go = await sheet('RANKINGS', `<div id="rkY"></div><div id="rkT" class="lbt" role="group" aria-label="Pick a list">${BOARDS.map((q, i) => `<button data-b="${i}">${q.t}<i></i></button>`).join('')}</div><h3 id="rkH" class="lbh"></h3><div id="rkL"><p>Asking around...</p></div><p class="note" style="margin-top:14px">Top 50 everywhere. Yours updates by itself while you play. The list changes every 5 seconds. Touch it and it waits for you. Each Stoopid counts once, so doubles do not add up. The same name with the same score only shows once.</p>`, async (b, done) => {
    const L = b.querySelector('#rkL'), H = b.querySelector('#rkH'), tabs = [...b.querySelectorAll('[data-b]')], el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; }, name = alias(), got = {};
    const y = b.querySelector('#rkY'), me = el('div', 'rkme'), who = el('div'), mineL = el('small'); who.append(el('small', '', 'Your street name'), el('b', '', name || 'Nobody knows you yet'), mineL); const ch = el('button', '', name ? 'Change' : 'Pick one'); ch.onclick = () => { sfx.tap(); done('name'); }; me.append(who, ch); y.append(me); if (BOARD.held) { const w = el('p', 'note', 'Your spot is on your account. Log in to keep it moving.'); w.style.margin = '-4px 2px 14px'; y.append(w); }
    const list = q => {
      const T = got[q.k]; L.textContent = ''; if (!T) { L.append(el('p', '', 'Asking around...')); return; } if (T.code) { L.append(el('p', '', boardSay(T))); return; }
      const rows = q.k === 'cred' ? T : T.filter(r => r.n > 0), at = rows.findIndex(r => r.id === BOARD.id);
      if (!rows.length) { L.append(el('p', '', q.k === 'shiny' ? 'Nobody has bagged a shiny one yet. Be the first.' : 'Nobody is on here yet. Be the first.')); return; }
      const ol = el('ol', 'lb'); let place = 0, last = -1;
      rows.forEach((r, i) => { const c = Number.isFinite(r.n) ? Math.max(0, r.n) : 0; if (c !== last) { place = i + 1; last = c; } const li = el('li', (place < 4 ? 'lb' + place : '') + (i === at ? ' lbu' : '')), t = tidyName(r.name), m = el('div'); m.append(el('b', '', !t || badName(t) ? 'Somebody' : t), el('small', '', (i === at ? 'You, ' : '') + RANKS[r.rank ? Math.max(clamp(r.rank, 0, RANKS.length - 1), rankOf(r.cred)) : (r.cred || 0) < RANKS[1].at ? 0 : Math.max(oldRank(r.cred), rankOf(r.cred))].n)); li.append(el('span', 'lbn', place), m, el('span', 'lbc', (q.k === 'shiny' ? '\u2605 ' : '') + (q.of ? `${Math.min(c, ROSTER.length)}/${ROSTER.length}` : big(c)))); ol.append(li); }); L.append(ol);
      if (at < 0 && name && T.full) L.append(el('p', 'note', `You need more than ${big(rows[rows.length - 1].n)} ${q.u} to get on here.`));
    };
    const turn = (ms = TURN) => { clearTimeout(timer); if (!live) return; const bar = tabs[boardAt].querySelector('i'); bar.getAnimations?.().forEach(a => a.cancel()); if (ms === TURN) bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: ms, fill: 'forwards' }); timer = setTimeout(() => { if (document.hidden) return turn(); show((boardAt + 1) % BOARDS.length); }, ms); };
    const show = (i, ms) => { if (!live) return; tabs[boardAt].querySelector('i').getAnimations?.().forEach(a => a.cancel()); boardAt = i; const q = BOARDS[i]; tabs.forEach((t, n) => { t.className = n === i ? 'on' : ''; t.setAttribute('aria-pressed', n === i); }); H.textContent = q.k === 'cred' ? 'Most street cred' : q.k === 'bagged' ? 'Most different Stoopids bagged' : 'Most different shiny ones'; mineL.textContent = q.of ? `${q.mine()} of ${ROSTER.length} ${q.u}` : `${big(q.mine())} ${q.u}`; list(q); b.scrollTop = 0; turn(ms); };
    tabs.forEach((t, i) => t.onclick = () => { sfx.tap(); show(i, HOLD); }); for (const ev of ['pointerdown', 'touchmove', 'wheel']) L.addEventListener(ev, () => turn(HOLD), { passive: true }); b.onscroll = () => { if (b.scrollTop > 4) turn(HOLD); };
    show(0, 60000); clearTimeout(timer); try { await Promise.race([rankMe(true), new Promise(r => setTimeout(r, 5000))]); } catch (e) {}
    try {
      const all = await BOARD.top('cred'), more = all.length < 50 ? [] : (await Promise.all(['bagged', 'shiny'].map(k => BOARD.top(k).catch(() => [])))).flat(), every = [...new Map([...all, ...more].map(r => [r.id, r])).values()];
      for (const q of BOARDS) got[q.k] = (q.k === 'cred' ? all : every).map(r => ({ ...r, n: r[q.k] })).sort((x, z) => z.n - x.n || z.cred - x.cred).slice(0, 50);
      for (const q of BOARDS) { const full = got[q.k].filter(r => r.n > 0).length >= 50; got[q.k] = Object.assign(oneEach(got[q.k]), { full }); }
    } catch (e) { for (const q of BOARDS) got[q.k] = Object.assign(e, { code: e.code || 'X' }); } if (live) { list(BOARDS[boardAt]); turn(); }
  });
  live = false; clearTimeout(timer); $('sb').onscroll = null; boardAt = 0;
  if (go === 'name') { await askAlias(); titleButtons(); return rankings(); }
}
/* ---------- accounts, on your own website only: see account.js ---------- */
const parseSave = d => { try { const s = d && cleanSave(JSON.parse(d.json)); if (!s) return null; s.at = d.at; return s; } catch (e) { return null; } };
const acctOff = () => { cloud = null; cloudReady = cloudOk = false; newer = null; };
const acctOn = () => { cloud = { set: d => ACCOUNT.write(d) }; cloudReady = cloudOk = true; fails = 0; };
async function acctTrouble(e) {
  cloudOk = false;
  if (e.out) { acctOff(); toast('You got logged out. Your game is still on this device.', 4000); return; }
  if (e.clash) { const s = parseSave(await ACCOUNT.read().catch(() => null)); if (s && s.at > lastSeen && s.at !== synced) { newer = s; toast('You played on another device since. Menu, then More, to pick which game to keep.', 5500); } }
}
let lastSeen = 0;
async function openAccount() {
  if (!ACCOUNT.in) return;
  try { const s = parseSave(await ACCOUNT.read()); acctOn(); if (s?.alias && !alias()) setAlias(s.alias); if (!s) { if (S.party.length) { dirty = true; push(); } return; } lastSeen = s.at;
    if (S.party.length) { if (s.at === S.at) return agree(s.at); if (s.at === synced) { dirty = true; push(); return; } if (S.at !== synced) { newer = s; if (mode === 'title') setTimeout(() => settle(s).then(titleButtons), 300); else toast('You played on two devices. Menu, then More, to pick which game to keep.', 5500); return; } } if (mode === 'title') { adopt(s); agree(s.at); lastBody = body(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} } else { newer = s; if (S.party.length) toast('A newer saved game is on your account. Menu, then More, to load it.', 5000); else lateSave(); }
  } catch (e) { if (e.out) acctOff(); else { acctOn(); cloudOk = false; } }
}
const gameLine = s => { const m = s.party.slice().sort((a, b) => b.lv - a.lv)[0], d = new Date(s.at || Date.now()); return `<b>${nm(m)}, level ${m.lv}</b><small>${Object.keys(s.caught).length} found, ${s.ribbons.length} chain${s.ribbons.length === 1 ? '' : 's'}, ${s.coins} bread<br>Played ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</small>`; };
/* two different games: never pick for the player. Resolves 'here', 'account' or undefined */
const whichGame = s => sheet('Which game?', `<p>There is a game on this device and a different one on your account. Pick the one to keep. The other one gets replaced.</p><div class="which"><button data-w="here"><i>On this device</i>${gameLine(S)}</button><button data-w="account"><i>On your account</i>${gameLine(s)}</button></div>`, (b, done) => b.querySelectorAll('[data-w]').forEach(x => x.onclick = () => { sfx.tap(); done(x.dataset.w); }), 'Decide later');
const putBack = s => { adopt(s); newer = null; agree(s.at); lastBody = body(); dirty = false; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} if (mode !== 'title') { closeMenu(); paintGang(); go(S.x, S.y, S.dir); P.zone = null; goal(); } };
async function settle(s) {
  let w; do { w = await whichGame(s); } while (w && !await askBox({ h: `Keep the game ${w === 'here' ? 'on this device' : 'on your account'}?`, p: 'The other one gets erased and you will not be able to retrieve it.', x: 'Erases: ' + brief(w === 'here' ? s : S), yes: 'Yes, keep that one', no: 'No, go back' })); if (w === 'account') { lastSeen = s.at; putBack(s); acctOn(); toast('Loaded the game from your account.'); } else if (w === 'here') { lastSeen = s.at; newer = null; acctOn(); save(true); toast('This device\'s game is now on your account.'); } else newer = s; }
/* back on a phone that was left open: if nothing changed here since it last saved, quietly catch up with the other one */
document.addEventListener('visibilitychange', async () => {
  if (document.hidden || !self.ACCOUNT?.in || !cloudReady || newer || dirty || writing || S.at !== synced) return; const was = S.at;
  try { const s = parseSave(await ACCOUNT.read()); if (!s || s.at <= was) return; const put = () => { if (newer || S.at !== was) return; if (mode === 'title' || mode === 'walk' && !busy && $('sheet').hidden) { lastSeen = s.at; putBack(s); if (mode === 'title') titleButtons(); toast('Caught up with your other device.', 3000); } else setTimeout(put, 500); }; put(); } catch (e) {}
});
async function afterLogin() {
  let s; try { s = parseSave(await ACCOUNT.read()); if (s?.alias && !alias()) setAlias(s.alias); } catch (e) { acctOn(); cloudOk = false; return toast(e.code === 'PERMISSION_DENIED' ? 'Logged in. ' + e.message : 'Logged in. Your game will save to your account once the internet is back.', 5000); }
  if (!s) { acctOn(); if (S.party.length) save(true); return toast(S.party.length ? 'Logged in. This game is now on your account.' : 'Logged in. Your game will save by itself.', 3000); }
  if (!S.party.length) { lastSeen = s.at; acctOn(); putBack(s); return toast('Welcome back! Your game is loaded.', 3000); }
  lastSeen = s.at; if (s.at === S.at) { agree(s.at); acctOn(); return toast('Logged in.'); } acctOn(); newer = s; await settle(s);
}
/* only your own website has logins: account.js turns this on */
const logins = () => !!(self.ACCOUNT || self.ACCOUNT_SOON);
/* log in, make an account, or manage the one you have */
async function account() {
  if (!self.ACCOUNT) { await sheet('Log in', '<p>Accounts are not open yet. They are coming soon.</p><p class="note" style="margin-top:8px">You can play as a guest right now. Your game saves on this device, and Save game gives you a copy you can move anywhere.</p>', 0, 'Got it'); return; }
  if (ACCOUNT.in) return sheet('Your account', `<p>Logged in as <b id="aE"></b></p><p class="note" style="margin-top:6px">Your game saves to this account by itself. Log in with the same email on another phone or computer to keep playing there.${ACCOUNT.shared ? ` It works in ${ACCOUNT.shared} too.` : ''}</p><div class="btns"><button id="aO">Log out</button></div><h3 class="sec">Delete account</h3><p>This erases your login, the game saved on it and your spot on the RANKINGS. The game on this device stays here.${ACCOUNT.shared ? ` This is the same login you use for ${ACCOUNT.shared}, so it deletes that account and its save too.` : ''}</p><div class="btns"><button id="aD">Delete my account</button></div><p id="aN" role="status" style="margin-top:10px"></p>`, (b, done) => {
    b.querySelector('#aE').textContent = ACCOUNT.email; const n = b.querySelector('#aN');
    b.querySelector('#aO').onclick = async e => { const x = e.currentTarget; x.disabled = true; n.textContent = 'Saving your game first...'; let ok = !S.party.length; if (!ok && cloudReady && !newer) try { pack(); await ACCOUNT.write({ json: JSON.stringify(S), at: S.at }); ok = true; } catch (e) {}
      /* only clear this device when the account really has the game */
      ACCOUNT.logout(); acctOff(); agree(0); if (ok) { setAlias(''); S = Object.assign(fresh(), { mute: S.mute, music: S.music, buzz: S.buzz }); dirty = false; try { localStorage.removeItem(KEY); } catch (e) {} } done(ok ? 'out' : 'kept'); toast(ok ? 'Logged out. Your game is safe on your account.' : 'Logged out. Your last few minutes are only on this device, so it is still here.', 4500); };
    b.querySelector('#aD').onclick = async e => { const x = e.currentTarget; if (!await askBox({ h: 'Are you sure you want to delete your account?', p: 'It erases your login, the game saved on it and your spot on the RANKINGS.', yes: 'Yes, delete it', no: 'No, keep my account' }) || !await askBox({ h: 'Are you absolutely sure you want to delete your account?', p: 'This is permanent and you will not be able to retrieve your account or the game saved on it.', yes: 'Yes, delete it', no: 'No, keep my account', last: true })) return; x.disabled = true; try { await ACCOUNT.remove(); setAlias(''); acctOff(); agree(0); done('gone'); toast('Your account is deleted.', 3000); } catch (e) { x.disabled = false; n.textContent = e.message; } };
  });
  let join = false; const r = await sheet('Save with an account', `<p id="aT"></p><form id="aF" novalidate><label for="aM">Email</label><input id="aM" class="nick acct" type="email" name="email" autocomplete="username" inputmode="email" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="200"><label for="aP">Password</label><input id="aP" class="nick acct" type="password" name="password" maxlength="200"><p id="aN" role="status"></p><div class="btns"><button id="aG" class="sun" type="submit"></button></div></form><div class="btns"><button id="aS" type="button"></button><button id="aR" type="button">Forgot password</button></div><p class="note" style="margin-top:14px">Your email is only used to log in and to reset your password. You can also keep using Save game and Load game with no account.</p>`, (b, done) => {
    const q = i => b.querySelector(i), n = q('#aN'), draw = () => { q('#aT').textContent = join ? 'Make a free account and your game follows you to any phone or computer.' : 'Log in and pick up right where you left off.'; q('#aG').textContent = join ? 'Make my account' : 'Log in'; q('#aS').textContent = join ? 'I have an account' : 'Make an account'; q('#aP').autocomplete = join ? 'new-password' : 'current-password'; q('#aR').hidden = join; n.textContent = ''; }; draw();
    q('#aS').onclick = () => { sfx.tap(); join = !join; draw(); };
    q('#aR').onclick = async () => { const m = q('#aM').value.trim(); if (!m) { n.textContent = 'Type your email first, then tap Forgot password.'; q('#aM').focus(); return; } n.textContent = 'Sending...'; try { await ACCOUNT.forgot(m); } catch (e) { if (e.code !== 'EMAIL_NOT_FOUND') { n.textContent = e.message; return; } } n.textContent = 'If that email has an account, a reset link is on the way. Check your spam too.'; };
    q('#aF').onsubmit = async e => { e.preventDefault(); const m = q('#aM').value.trim(), p = q('#aP').value; if (!/^\S+@\S+\.\S+$/.test(m)) { n.textContent = 'That email does not look right.'; sfx.miss(); return; } if (join && p.length < 6) { n.textContent = 'Use a password with at least 6 characters.'; sfx.miss(); return; } if (!p) { n.textContent = 'Type your password.'; return; } q('#aG').disabled = true; n.textContent = 'One second...'; try { await ACCOUNT[join ? 'join' : 'login'](m, p); q('#aP').value = ''; document.activeElement?.blur(); sfx.catch(); done('in'); } catch (x) { sfx.miss(); n.textContent = x.message; q('#aG').disabled = false; } };
  });
  if (r === 'in') { await afterLogin(); rankMe(true); } return r;
}
async function openCloud(go = 0) {
  if (self.ACCOUNT) return openAccount();
  if (!self.claude?.use) return;
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return; cloud = db.doc('data/users/' + id + '/save'); const snap = await cloud.get();
    if (snap.metadata?.fromCache && !snap.exists) return; cloudReady = true;
    if (!snap.exists) { if (S.party.length) { dirty = true; push(); } return; }
    cloudOk = true; const s = JSON.parse(snap.data().json); if (!s?.party?.length || s.at <= (S.at || 0)) return;
    if (mode === 'title') adopt(s); else { newer = s; if (S.party.length) toast('A newer saved game is on your account. Menu, then More, to load it.', 5000); else lateSave(); }
  } catch (e) { if (go < 2) { await new Promise(r => setTimeout(r, 2500)); return openCloud(go + 1); } }
}
/* the save arrived after the player pressed Start: put them back in it as soon as they are free to move */
function lateSave() { if (!newer || S.party.length) return; if (mode !== 'walk' || busy) return void setTimeout(lateSave, 400); adopt(newer); newer = null; go(S.x, S.y, S.dir); P.zone = null; goal(); toast('Welcome back! Your saved game is loaded.', 3000); }

/* ---------- save codes: a whole game as text, for players whose browser or account keeps nothing ---------- */
const atRisk = () => (!cloudOk || !!(self.ACCOUNT && newer)) && !self.APP;
const pipe = (bytes, t) => new Response(new Blob([bytes]).stream().pipeThrough(t));
async function saveCode() {
  pack(); let b = new TextEncoder().encode(JSON.stringify(S)), v = 0; if (self.CompressionStream) { b = new Uint8Array(await pipe(b, new CompressionStream('deflate')).arrayBuffer()); v = 1; }
  let t = ''; for (const x of b) t += String.fromCharCode(x); return `STOOPIDS${v}=${btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')}=`;
}
async function readCode(text) {
  const m = /STOOPIDS([01])=([\w-]+)=/i.exec(String(text).replace(/\s/g, '')); if (!m || m[2].length > 200000) return null;
  try { const b = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); return cleanSave(JSON.parse(m[1] === '1' ? await pipe(b, new DecompressionStream('deflate')).text() : new TextDecoder().decode(b))); } catch (e) { return null; }
}
/* a code can come from anyone, so rebuild it from known parts instead of trusting it */
/* only outfits that exist, only parts you own */
function cleanFits(o) {
  const own = (t, k) => Object.prototype.hasOwnProperty.call(t, k), num = (v, b, d) => Number.isFinite(+v) && v !== null ? clamp(Math.floor(+v), 0, b) : d, fits = {}, q = o.look; for (const id in o.fits || {}) if (own(FITS, id) && o.fits[id]) fits[id] = 1; if (!q || typeof q !== 'object') return { fits, look: null };
  const l = LOOK0(); l.skin = num(q.skin, SKINC.length - 1, 4); l.hc = num(q.hc, HAIRC.length - 1, 0); if (own(FACE, q.face)) l.face = q.face; if (own(HAIR2, q.hair)) l.hair = q.hair;
  for (const p of PARTS) l[p] = q[p] === 'no' ? 'no' : typeof q[p] === 'string' && own(fits, q[p]) && FITS[q[p]].p[p] ? q[p] : ''; return { fits, look: l };
}
function cleanSave(o) {
  if (!o || !Array.isArray(o.party)) return null; const num = (v, a, b, d = a) => Number.isFinite(+v) && v !== null ? clamp(Math.floor(+v), a, b) : d, f = fresh(), own = (t, k) => Object.prototype.hasOwnProperty.call(t, k);
  const flags = v => Object.fromEntries(Object.keys(v || {}).filter(k => /^[\w.:,-]{1,40}$/.test(k) && k !== '__proto__' && v[k]).slice(0, 600).map(k => [k, 1]));
  const mon = m => { if (!m || !own(DEX, m.id)) return null; const lv = num(m.lv, 1, MAXLV), r = { id: +m.id, lv, xp: Math.min(Math.floor(num(m.xp, 0, 1e6) * (o.rk === undefined ? need(lv) / oldNeed(lv) : 1)), need(lv) - 1), moves: [], st: null }; const ok = known(r); r.moves = [...new Set(Array.isArray(m.moves) ? m.moves : [])].filter(x => ok.includes(x)).slice(0, 4); if (!r.moves.length) r.moves = bestMoves(r.id, lv); if (m.gold) r.gold = m.gold === 1 ? 1 : true; if (!DEX[r.id].legend && num(m.v, 0, 4, 0)) r.v = num(m.v, 0, 4); if (cleanNick(m.nick)) r.nick = cleanNick(m.nick); if (num(m.conf, 0, 3, 0)) r.conf = num(m.conf, 0, 3); if (Array.isArray(m.up)) { const u = [0, 1, 2, 3].map(i => num(m.up[i], 0, GYMMAX, 0)); if (u.some(Boolean)) r.up = u; } r.hp = num(m.hp, 0, maxhp(r), maxhp(r)); r.f = num(m.f, 0, 2); if (m.st && own(STN, m.st.k)) r.st = { k: m.st.k, t: num(m.st.t, 0, 3) }; return r; };
  f.party = o.party.slice(0, 6).map(mon).filter(Boolean); if (!f.party.length) return null; f.box = (Array.isArray(o.box) ? o.box : []).slice(0, 2000).map(mon).filter(Boolean);
  for (const k in ITEMS) if (own(o.bag || {}, k)) f.bag[k] = num(o.bag[k], 0, ITEMS[k].one ? 1 : 999); f.coins = num(o.coins, 0, 999999); f.ribbons = RIBBON_ORDER.filter(r => Array.isArray(o.ribbons) && o.ribbons.includes(r));
  for (const k of ['beat', 'got', 'seen', 'caught', 'forms', 'visited']) f[k] = { ...f[k], ...flags(o[k]) }; for (const m of f.party.concat(f.box)) f.caught[m.id] = f.seen[m.id] = 1; for (const d of LEGENDS) if (own(ZONES, o.lair?.[d.id])) f.lair[d.id] = o.lair[d.id];
  { /* games from before street cred start with what they already earned */ let c = f.ribbons.length * 500; const t = Math.max(...f.party.concat(f.box).map(m => m.lv)); for (let l = 5; l < t; l++) c += Math.floor(15 * Math.pow(l, 1.2)); f.cred = num(o.cred, 0, 99999999, c); f.rk = o.rk === undefined ? Math.max(oldRank(f.cred), rankOf(f.cred)) : num(o.rk, 0, RANKS.length - 1); f.step = num(o.step, 0, 1e6, stepOf(f.cred)); }
  for (const g in GANGS) if (f.beat['T' + g]) { f.cut[g] = num(o.cut?.[g], 0, Date.now(), 0); if (o.wear === g) f.wear = g; }
  if (o.gang && typeof o.gang.n === 'string' && cutName(o.gang.n)) { f.gang = { n: cutName(o.gang.n), s: gangStyle(String(o.gang.s)).id }; if (o.wear === 'me') f.wear = 'me'; }
  f.mugs = (Array.isArray(o.mugs) ? o.mugs : []).slice(-24).map(cleanMug).filter(Boolean); f.busts = Math.max(num(o.busts, 0, 99999, 0), f.mugs.length);
  if (f.bag.poppers) { f.bag.poppers = 1; f.pop = num(o.pop, 1, POPSTEPS, POPSTEPS); } if (own(DEX, o.gave) && DEX[o.gave].water) f.gave = +o.gave;
  if (o.daily && /^20\d\d-\d\d-\d\d$/.test(o.daily.d)) f.daily = { d: o.daily.d > dayKey(1) ? dayKey() : o.daily.d, n: num(o.daily.n, 0, 7, 0) };
  f.crate = num(o.crate, 0, 100, 0); f.hair = num(o.hair, 0, HAIRS.length - 1, 0); for (const e of EVENTS) if (o.ev && own(o.ev, e.id)) f.ev[e.id] = num(o.ev[e.id], 0, Date.now(), 0);
  f.low = num(o.low, 0, 500, 0); f.glit = num(o.glit, 0, 150, 0); f.chef = num(o.chef, 0, Date.now(), 0); f.ride = +o.ride === 2 && f.bag.dirt ? 2 : o.ride && f.bag.scooter ? 1 : 0; f.dry = num(o.dry, 0, 99, 0); { const now = Date.now(); for (const k in o.dug || {}) if (CANS.has(k) && o.dug[k] > now - REFILL && o.dug[k] <= now) f.dug[k] = Math.floor(o.dug[k]); }
  Object.assign(f, cleanFits(o));
  f.mv = num(o.mv, 0, 99); f.x = num(o.x, 0, W - 1, f.x); f.y = num(o.y, 0, H - 1, f.y); f.dir = num(o.dir, 0, 3); if (own(ZONES, o.home)) f.home = o.home; f.mute = !!o.mute; f.music = o.music !== false; if (o.buzz === false) f.buzz = false; if (o.crown) f.crown = 1; { const n = tidyName(o.alias); if (n && !badName(n)) f.alias = n; } f.at = Date.now(); return f;
}
/* waits for the save on its way to the account: true once it is really there */
const landed = async () => { for (let i = 0; i < 100; i++) { if (!writing && !again) return cloudOk && !dirty && !newer; await new Promise(r => setTimeout(r, 100)); } return false; };
async function copyCode() {
  if (S.party.length) save(true); const online = !!(S.party.length && (self.ACCOUNT ? ACCOUNT.in : cloudReady)), sent = online && landed(), made = saveCode(); let ok = false;
  /* Safari only allows copying inside the tap itself, so hand it the promise straight away */
  try { await Promise.race([navigator.clipboard.write([new ClipboardItem({ 'text/plain': made.then(c => new Blob([c], { type: 'text/plain' })) })]), new Promise((_, no) => setTimeout(no, 1500))]); ok = true; } catch (e) { try { await navigator.clipboard.writeText(await made); ok = true; } catch (e) {} }
  const code = await made; if (ok) sfx.item();
  await sheet('Save game', `${online ? '<p id="cA" class="acl" role="status">Saving to your account...</p>' : ''}<h3 id="cH" style="font-size:20px"></h3><p id="cN" style="margin-top:6px" role="status"></p><textarea id="cd" class="code" readonly aria-label="Your saved game"></textarea><div class="btns"><button id="cC" class="sun"></button></div><p class="note" style="margin-top:10px">${online ? 'You only need this copy to move your game somewhere you are not logged in.' : 'Next time, press Load game on the title screen and paste it in. Save again each time you stop playing.'}</p>`, b => {
    sent && sent.then(y => { const a = b.querySelector('#cA'); if (!a) return; a.classList.add(y ? 'yes' : 'no'); a.textContent = y ? 'Saved to your account' : newer ? 'Not on your account yet. Pick which game to keep in Menu, then More.' : 'Saved on this device. It goes to your account as soon as it can.'; });
    const t = b.querySelector('#cd'), c = b.querySelector('#cC'); t.value = code; t.onclick = () => t.select();
    const show = () => { b.querySelector('#cH').textContent = online ? ok ? 'Backup code copied' : 'Your backup code' : ok ? 'Copied! One more step' : 'Two quick steps'; b.querySelector('#cN').textContent = online ? 'This is an extra copy of your game. Paste it into your notes if you want one.' : ok ? 'Now paste it into your notes, or a message to yourself. That is your saved game.' : 'Copy your saved game, then paste it into your notes or a message to yourself.'; c.textContent = ok ? 'Copy again' : 'Copy saved game'; }; show();
    c.onclick = async () => { try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { t.focus(); t.select(); t.setSelectionRange(0, code.length); try { ok = document.execCommand('copy'); } catch (e) { ok = false; } } show(); if (ok) { sfx.item(); c.textContent = 'Copied'; } else c.textContent = 'Hold the text, then tap Copy'; };
  });
}
/* resolves true when a game was loaded */
const loadCode = () => sheet('Load game', `<p>Paste the saved game you copied when you last played.</p><textarea id="cd" class="code" aria-label="Paste your saved game" placeholder="STOOPIDS1=" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><div class="btns"><button id="cL" class="sun">Load game</button></div><p id="cN" style="margin-top:10px" role="status">${S.party.length ? 'This replaces the game you have here now.' : ''}</p>`, (b, close) => {
  const t = b.querySelector('#cd'), n = b.querySelector('#cN'); b.querySelector('#cL').onclick = async () => { const s = await readCode(t.value); if (!s) { n.textContent = t.value.trim() ? 'That saved game is not complete. Copy all of it, from STOOPIDS to the last = sign.' : 'Paste your saved game in the box first.'; sfx.miss(); return; } if (S.party.length && !await askBox({ h: 'Replace the game you have now?', p: 'Your game here gets erased and you will not be able to retrieve it.', x: brief(S), yes: 'Yes, load the other one' })) return; newer = null; adopt(s); sfx.catch(); save(true); close(true); };
});
setInterval(() => { if (dirty) push(); if (S.party.length) rankMe(); }, 15000);
document.addEventListener('visibilitychange', () => { if (document.hidden && S.party.length && mode !== 'title') { save(true); rankMe(true); } });

/* ---------- sound ---------- */
let ac = null, mTimer = 0, tune = null, mStep = 0, mNext = 0;
/* Phones cut the sound for calls, Siri, other apps and a locked screen, and iPhones report that as 'interrupted', not 'suspended'.
   So: every touch checks the sound is really running and wakes it, and if waking does not work, or its clock is stuck, it starts over with a new one. */
let mBus = null, wokeAt = 0, badSince = 0, clockAt = 0, clockT = -1;
const bus = () => { mBus = ac.createGain(); mBus.connect(ac.destination); };
const newAudio = () => { const old = ac; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } nz = null; mNext = 0; badSince = 0; clockT = -1; bus(); try { if (old && old.state !== 'closed') old.close().catch(() => {}); } catch (e) {} };
const audioOK = () => ac?.state === 'running' && !(clockT === ac.currentTime && performance.now() - clockAt > 1500);
const wakeAudio = e => {
  const lift = e && e.type !== 'pointerdown', now = performance.now(); if (!ac || ac.state === 'closed') { newAudio(); wokeAt = now; }
  if (!ac || audioOK()) { badSince = 0; return; } wokeAt = now;
  /* only rebuild from a finished tap: that is the moment iPhones allow new sound */
  if (lift) { if (!badSince) badSince = now; else if (now - badSince > 1200) newAudio(); }
  try { ac.resume()?.catch(() => {}); } catch (x) {}
};
function beep(f, d = .09, type = 'square', v = .05, when = 0, to = 0, dest = null) { if (!ac || S.mute || ac.state !== 'running' && performance.now() - wokeAt > 400) return; const t = Math.max(ac.currentTime, when || 0), o = ac.createOscillator(), g = ac.createGain(), bend = tripBend(); f *= bend; to *= bend; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(dest || ac.destination); o.start(t); o.stop(t + d + .02); }
const seq = (a, gap = .09, type) => a.forEach((f, i) => f && ac && beep(f, gap * 1.6, type, .05, ac.currentTime + i * gap));
const sfx = { tap: () => beep(520, .05), splash: () => { beep(760, .16, 'sine', .06, 0, 190); beep(430, .22, 'sine', .05, .06, 120); }, hit: () => beep(200, .14, 'sawtooth', .07, 0, 60), big: () => { beep(260, .2, 'sawtooth', .08, 0, 50); beep(90, .22, 'square', .06); }, heal: () => seq([523, 659, 784, 1047], .08, 'triangle'), up: () => seq([523, 659, 784, 1047, 1319], .07), catch: () => seq([392, 523, 659, 784, 659, 1047], .1), shake: () => beep(300, .06, 'triangle', .09), miss: () => beep(180, .12, 'triangle', .07, 0, 120), faint: () => beep(420, .4, 'triangle', .08, 0, 80), start: () => seq([196, 294, 392, 587, 392, 587], .06), item: () => seq([659, 880], .08), bump: () => beep(110, .06, 'square', .035), roar: () => { beep(150, .9, 'sawtooth', .12, 0, 38); beep(97, 1.1, 'square', .08, 0, 30); beep(223, .7, 'sawtooth', .05, 0, 60); }, whoosh: () => beep(240, .22, 'triangle', .07, 0, 900), zap: () => { beep(1400, .3, 'sawtooth', .035, 0, 220); beep(900, .34, 'square', .025, .08, 160); }, fall: () => beep(1300, .4, 'triangle', .07, 0, 240), boom: () => { beep(120, .36, 'sine', .2, 0, 32); beep(70, .3, 'square', .06, 0, 30); }, spin: () => seq([330, 440, 554, 440, 554, 659], .09, 'triangle'), cut: () => beep(760, .07, 'sawtooth', .045, 0, 260), charge: () => beep(140, .46, 'sawtooth', .045, 0, 760), shine: () => seq([784, 988, 1175, 1568], .07, 'triangle'), itch: () => ac && [1900, 1500, 2100, 1400, 1800, 1300, 2000, 1500].forEach((f, i) => beep(f, .045, 'triangle', .03, ac.currentTime + i * .06, f * .7)), rumble: () => { beep(52, .8, 'triangle', .14, 0, 34); beep(41, 1, 'sawtooth', .03, 0, 30); } };
/* the iPhone app sets self.buzz to turn sounds into taps you can feel */
for (const k in sfx) { const f = sfx[k]; sfx[k] = () => { if (S.buzz !== false) self.buzz?.(k); f(); }; }
/* original beats: m melody in eighth notes, b bass in quarters, k s h kick, snare and hat patterns */
const TUNES = {
  sewer: { bpm: 64, m: [45, 0, 0, 0, 0, 0, 48, 0, 0, 0, 51, 0, 0, 0, 0, 0, 44, 0, 0, 0, 0, 0, 0, 0, 50, 0, 0, 0, 45, 0, 0, 0], b: [33, 0, 0, 0, 0, 0, 0, 0, 32, 0, 0, 0, 0, 0, 30, 0], k: 'x...............', s: '................', h: '..........x..x..' },
  store: { bpm: 92, m: [72, 0, 76, 0, 79, 0, 76, 0, 74, 0, 77, 0, 0, 0, 74, 0, 71, 0, 74, 0, 77, 0, 74, 0, 72, 0, 0, 0, 67, 0, 0, 0], b: [48, 0, 55, 0, 50, 0, 57, 0, 43, 0, 50, 0, 48, 0, 43, 0], k: 'x.......x.......', s: '........x.......', h: 'x...x...x...x...' },
  radio: { bpm: 96, m: [60, 0, 63, 0, 65, 66, 65, 0, 63, 0, 60, 0, 0, 58, 60, 0, 67, 0, 65, 0, 63, 0, 65, 63, 60, 0, 0, 0, 0, 0, 58, 0], b: [36, 0, 36, 39, 0, 36, 34, 0, 32, 0, 32, 36, 0, 32, 34, 0], k: 'x..x..x...x..x..', s: '....x.......x.x.', h: 'xxxxxxxxxxxxxxxx' },
  station: { bpm: 70, m: [57, 0, 0, 0, 0, 0, 60, 0, 0, 0, 0, 0, 56, 0, 0, 0, 57, 0, 0, 0, 0, 0, 63, 0, 0, 0, 62, 0, 0, 0, 0, 0], b: [33, 0, 0, 0, 32, 0, 0, 0, 33, 0, 0, 0, 29, 0, 28, 0], k: 'x...............', s: '............x...', h: '....x.......x...' },
  dragon: { bpm: 142, m: [57, 0, 57, 58, 0, 57, 0, 63, 57, 0, 57, 58, 0, 65, 64, 0, 57, 0, 57, 58, 0, 57, 0, 68, 69, 0, 68, 0, 65, 64, 58, 0], b: [33, 33, 0, 33, 34, 0, 34, 0, 33, 33, 0, 40, 39, 0, 34, 0], k: 'x..x..x.x..x..x.', s: '....x.......x..x', h: 'xxxxxxxxxxxxxxxx' },
  walk: { bpm: 86, m: [69, 0, 0, 72, 0, 76, 0, 74, 0, 0, 72, 0, 69, 0, 67, 0, 65, 0, 0, 69, 0, 72, 0, 71, 0, 0, 67, 0, 64, 0, 0, 0], b: [45, 0, 45, 52, 43, 0, 43, 50, 41, 0, 41, 48, 40, 0, 40, 44], k: 'x..x..x.x.....x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xx' },
  fight: { bpm: 104, m: [64, 0, 64, 67, 0, 64, 0, 71, 70, 0, 67, 0, 64, 62, 0, 0, 60, 0, 60, 64, 0, 60, 0, 67, 66, 0, 63, 0, 59, 0, 63, 66], b: [40, 0, 40, 40, 43, 0, 38, 0, 36, 0, 36, 36, 35, 0, 35, 47], k: 'x..x..x...x.x...', s: '....x.......x..x', h: 'xxx.xxx.xxx.xxxx' }
};
let nz = null; function drum(t, k) { if (k === 'k') return beep(130, .16, 'sine', .16, t, 38, mBus); if (!nz) { nz = ac.createBuffer(1, ac.sampleRate * .2, ac.sampleRate); const d = nz.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), l = k === 's' ? .13 : .035; s.buffer = nz; f.type = 'highpass'; f.frequency.value = k === 's' ? 1500 : 7500; g.gain.setValueAtTime(k === 's' ? .06 : .018, t); g.gain.exponentialRampToValueAtTime(.0001, t + l); s.connect(f).connect(g).connect(mBus); s.start(t); s.stop(t + l + .02); }
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
/* notes are lined up well ahead so a busy moment cannot leave a hole in the song. Dropping the old bus silences whatever was already lined up */
const hush = () => { if (!mBus || !ac) return; const b = mBus, t = ac.currentTime; try { b.gain.setValueAtTime(1, t); b.gain.linearRampToValueAtTime(0, t + .06); } catch (e) {} setTimeout(() => b.disconnect(), 120); bus(); mNext = 0; };
const AHEAD = 1.6;
function music(k) { if (tune === k) return; tune = k; mStep = 0; hush(); mNext = 0; }
setInterval(() => { if (ac && ac.currentTime !== clockT) { clockT = ac.currentTime; clockAt = performance.now(); } if (!ac || ac.state !== 'running') return; if (S.mute || !S.music || !tune || document.hidden) { if (mNext) hush(); return; } const T = TUNES[tune], d = 30 / T.bpm; if (mNext < ac.currentTime) mNext = ac.currentTime + .05; while (mNext < ac.currentTime + AHEAD) { const n = T.m[mStep % 32]; if (n) beep(hz(n), d * 1.5, 'triangle', .035, mNext, 0, mBus); const bn = T.b[(mStep >> 1) % 16]; if (mStep % 2 === 0 && bn) beep(hz(bn), d * 1.8, 'triangle', .06, mNext, 0, mBus); for (const c of 'ksh') if (T[c][mStep % 16] === 'x') drum(mNext, c); mNext += d; mStep++; } }, 90);
for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, wakeAudio, { capture: true, passive: true });
/* coming back to the game: pick the song back up without waiting for a tap, where the phone allows it */
const backOn = () => { if (!ac || document.hidden || ac.state === 'closed') return; clockAt = performance.now(); clockT = -1; if (ac.state !== 'running') try { ac.resume()?.catch(() => {}); } catch (e) {} };
document.addEventListener('visibilitychange', backOn); addEventListener('pageshow', backOn); addEventListener('focus', backOn);

/* ---------- little UI helpers ---------- */
/* little messages. With a menu open they move on top of it, or nobody would see them */
let tT; const TH = $('toast').parentElement, TN = $('toast').nextSibling; const toast = (t, ms = 1900) => { const e = $('toast'), up = !$('menu').hidden || !$('sheet').hidden, home = up ? $('menu').parentElement : TH; if (e.parentElement !== home) { home.insertBefore(e, up ? null : TN); e.style.zIndex = up ? 12 : ''; void e.offsetWidth; } e.textContent = t; e.classList.add('on'); clearTimeout(tT); tT = setTimeout(() => e.classList.remove('on'), ms); };
let dlgNext = null;
function say(who, lines, opts) {
  return new Promise(done => {
    let i = 0; const prev = mode; mode = 'talk'; $('dlg').hidden = false; $('dwho').textContent = who || ''; $('dwho').hidden = !who;
    const show = () => {
      $('dtext').textContent = lines[i]; const last = i === lines.length - 1, ask = last && opts; $('dopt').innerHTML = ''; $('dbox').lastElementChild.hidden = !!ask;
      if (ask) opts.forEach((o, k) => { const b = document.createElement('button'); b.textContent = o; if (!k) b.className = 'sun'; b.onclick = e => { e.stopPropagation(); sfx.tap(); end(k); }; $('dopt').append(b); });
    };
    const end = v => { $('dlg').hidden = true; dlgNext = null; mode = prev; done(v); };
    dlgNext = () => { if (i < lines.length - 1) { i++; sfx.tap(); show(); } else if (!opts) end(); }; show();
  });
}
$('dlg').onclick = () => dlgNext && dlgNext();
const flash = async (c = '#2a1836', ms = 260) => { const f = $('flash'); f.style.background = c; await f.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, fill: 'forwards' }).finished; return () => { const a = f.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms }); f.getAnimations().forEach(x => x !== a && x.cancel()); }; };

/* sub-screen that slides over everything; resolves when it closes */
let sheetDone = null;
/* the pop-up that asks before anything gets erased. It sits on top of everything, and anything but a clear yes means no:
   Back, Escape and tapping outside the box all keep the game. The last one swaps the buttons around and makes you wait,
   so tapping twice by accident can never get through both */
let asking = false;
function askBox({ h, p = '', x = '', yes, no = 'No, keep my game', last = false }) {
  if (asking) return Promise.resolve(false); asking = true;
  return new Promise(res => {
    const B = $('ask'), Y = $('askY'), N = $('askN'), was = document.activeElement; let left = last ? 3 : 0, t = 0;
    $('askH').textContent = h; $('askP').textContent = p; $('askP').hidden = !p; $('askX').textContent = x; $('askX').hidden = !x; N.textContent = no; B.classList.toggle('last', last);
    const show = () => { Y.textContent = left ? `${yes} (${left})` : yes; Y.disabled = left > 0; }, end = v => { if (!asking) return; asking = false; clearInterval(t); removeEventListener('keydown', key, true); B.hidden = true; try { was?.focus?.({ preventScroll: true }); } catch (e) {} res(v); };
    const key = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); end(false); } else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === N && !Y.disabled ? Y : N).focus(); } else if (![' ', 'Enter'].includes(e.key)) e.preventDefault(); };
    show(); if (left) t = setInterval(() => { left--; show(); if (!left) clearInterval(t); }, 1000);
    Y.onclick = () => { sfx.tap(); end(true); }; N.onclick = () => { sfx.tap(); end(false); }; B.onclick = e => { if (e.target === B) end(false); };
    addEventListener('keydown', key, true); B.hidden = false; N.focus({ preventScroll: true }); sfx.miss();
  });
}
/* one line about a game, so people see what they are about to lose */
const brief = g => { const m = g.party.slice().sort((a, b) => b.lv - a.lv)[0], c = g.ribbons.length; return `${nm(m)} level ${m.lv}, ${Object.keys(g.caught).length} bagged, ${c} chain${c === 1 ? '' : 's'}, ${big(Math.round(g.cred || 0))} street cred`; };
const sureErase = async () => await askBox({ h: 'Are you sure you want to delete your game?', x: S.party.length ? brief(S) : '', yes: 'Yes, delete it' }) && await askBox({ h: 'Are you absolutely sure you want to erase your game?', p: 'This is permanent and you will not be able to retrieve your data.', yes: 'Yes, erase it', last: true });
function sheet(title, html, bind, back = 'Back') { return new Promise(r => { if (sheetDone) sheetDone(); const close = v => { if (sheetDone !== close) return; sheetDone = null; $('sheet').hidden = true; r(v); }; sheetDone = close; $('sh').textContent = title; $('sx').textContent = back || ''; $('sx').hidden = !back; $('sb').innerHTML = html; $('sheet').hidden = false; $('sb').scrollTop = 0; bind && bind($('sb'), close); }); }
$('sx').onclick = () => { sfx.tap(); sheetDone && sheetDone(); };

const hpbar = m => { const p = m.hp / maxhp(m) * 100; return `<div class="bar ${p < 22 ? 'low' : p < 50 ? 'mid' : ''}"><i style="width:${p}%"></i></div>`; };
const STN = { burn: ['Burned', '#9c1f1a'], sick: ['Sick', '#5a6a1c'], green: ['Greened Out', '#2a7a4a'], para: ['Paranoid', '#5a3a9a'], tweak: ['Tweakin', '#10688a'], sleep: ['Asleep', '#4c66ad'] };
const BUGS = .45; /* how often a paranoid one panics about bugs instead of doing its move */
const stTag = m => m.st ? `<span class="tag" style="background:${STN[m.st.k][1]}">${STN[m.st.k][0]}</span>` : '';
const card = (m, i, x = '') => `<button class="card ${m.hp <= 0 ? 'out' : ''} ${x}" data-i="${i}"><div class="pic">${sprite(m.id, { stage: stageOf(m), gold: m.gold, v: m.v })}</div><b>${nm(m)}</b>Level ${m.lv} ${tag(DEX[m.id].type)}${hpbar(m)}${m.hp <= 0 ? 'Out cold' : m.hp + ' of ' + maxhp(m) + ' health'} ${stTag(m)}<span class="bar xp" aria-hidden="true"><i style="width:${m.lv >= MAXLV ? 100 : m.xp / need(m.lv) * 100}%"></i></span></button>`;

/* ============================================================  BATTLE  ============================================================ */
let skip = null; const wait = ms => self.FAST ? Promise.resolve() : new Promise(r => { const f = () => { clearTimeout(t); skip = null; r(); }, t = setTimeout(f, self.FAST ? 0 : ms); skip = f; });
$('arena').onclick = $('bmsg').onclick = () => skip && skip();
const bmsg = async (t, ms = 950) => { $('bmsg').textContent = t; await wait(ms); };
const anim = (e, k, d, o = {}) => calm || self.FAST ? Promise.resolve() : e.animate(k, { duration: d, easing: 'ease-out', ...o }).finished.catch(() => {});

/* only burns and bad stomachs last after a fight */
const tidy = m => { for (const k of ['b', 'last', 'g', 'dg', 'nap', 'rg', 'zap']) delete m[k]; if (m.st && !['burn', 'sick'].includes(m.st.k)) m.st = null; };
async function battle(o) {
  mode = 'battle'; $('bRun').textContent = o.trainer ? 'Leave' : 'Run'; const zone = zoneAt(S.x, S.y).id, foes = o.foes; let fi = 0, foe = foes[0], me = alive()[0], over = null; const fought = new Set([me]);
  const B1 = $('foe').querySelector('.bod'), B2 = $('me').querySelector('.bod'); const dr = o.legend && DEX[foe.id]; if (dr) { music('dragon'); await unveil(dr); } else { sfx.start(); music(o.toxic ? 'dragon' : 'fight'); }
  if (!calm && !self.FAST && !dr) for (let i = 0; i < 2; i++) { const f = await flash('#fffdf6', 90); f(); await wait(90); }
  const un = await flash(); $('battle').hidden = false; $('arena').querySelector('.bg').innerHTML = ROOMS.on && !dr ? ROOMS.scene() : scene(zone, dr, o.swim); $('bacts').style.visibility = $('bmoves').style.visibility = 'hidden';
  const boost = m => { m.b = { atk: 0, def: 0, spd: 0 }; m.last = null; m.g = 0; m.dg = 0; m.rg = m.zap = 0; };
  /* who did how much to each one on the other side. The street cred is split by this */
  const tab = new Map(), blame = new Map(), did = (a, x) => { if (!(x > 0) || !S.party.includes(a)) return; const t = tab.get(foe) || new Map(); t.set(a, (t.get(a) || 0) + x); tab.set(foe, t); };
  const hyped = new Set(); let bombs = [], robbed = 0, flexed = 0; /* moves still on their way, and how many pockets were run */
  /* a little bag by the name of anything you have ever had, no matter who sent it out */
  const BAG = '<svg class="gotbag" viewBox="0 0 24 24" role="img" aria-label="You have had one of these"><path d="M4.2 8.5h15.6l1.6 12.3a1.6 1.6 0 0 1-1.6 1.7H4.2a1.6 1.6 0 0 1-1.6-1.7Z" fill="#b8f031" stroke="#1c1030" stroke-width="2.6" stroke-linejoin="round"/><path d="M7.7 12.5V6.2a4.3 4.3 0 0 1 8.6 0v6.3" fill="none" stroke="#1c1030" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const plate = (el, m, mine) => { el.innerHTML = `<div class="r"><b${nm(m).length > (mine ? 12 : 14) ? ` style="font-size:${mine ? nm(m).length > 15 ? .7 : .82 : .88}em"` : ''}>${m.gold ? '★ ' : ''}${nm(m)}</b>${!mine && S.caught[m.id] ? BAG : ''}<span style="white-space:nowrap">Lv ${m.lv}</span></div>${hpbar(m)}<div class="r"><span>${mine ? m.hp + ' / ' + maxhp(m) : tag(DEX[m.id].type)} ${stTag(m)}</span></div>${mine ? `<div class="bar xp"><i style="width:${m.lv >= MAXLV ? 100 : m.xp / need(m.lv) * 100}%"></i></div>` : ''}`; const b = el.querySelector('b'), w = b.clientWidth; if (w && b.scrollWidth > w) b.style.fontSize = Math.max(10, Math.floor(parseFloat(getComputedStyle(b).fontSize) * w / b.scrollWidth * 10) / 10 - .2) + 'px'; };
  const upd = (el, m, mine) => { const i = el.querySelector('.bar i'), w = i?.style.width; plate(el, m, mine); const n = el.querySelector('.bar i'), to = n.style.width; if (w && w !== to) { n.style.width = w; n.offsetWidth; n.style.width = to; } };
  const draw = (el, m) => { el.querySelector('.idle').innerHTML = sprite(m.id, { stage: stageOf(m), gold: m.gold, v: m.v }); const k = DEX[m.id].legend ? 1.36 : DEX[m.id].pic ? 1.5 : DEX[m.id].toxic ? 1.3 : DEX[m.id].evo ? stageOf(m) === DEX[m.id].evo.length ? 1.26 : stageOf(m) ? 1.14 : .9 : [.92, .98, 1.04][stageOf(m)]; el.querySelector('.idle').style.zoom = 1; el.querySelector('.idle').style.width = k * 100 + '%'; el.querySelector('.idle').style.margin = `${(1 - k) * 100}% ${(1 - k) * 50}% 0`; };
  const enter = async (el, m, plateEl, mine) => { boost(m); draw(el, m); plate(plateEl, m, mine); plateEl.style.visibility = 'visible'; el.style.visibility = 'visible'; await anim(el, [{ transform: `translateX(${mine ? -60 : 60}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 380); if (mine && m.conf > 0 && !hyped.has(m)) { hyped.add(m); m.conf--; m.b.atk = 1; await bmsg(`${nm(m)} won an argument today. Attack up!`, 900); } };
  $('pf').style.visibility = $('pm').style.visibility = $('foe').style.visibility = $('me').style.visibility = 'hidden'; un();
  S.seen[foe.id] = 1;
  if (o.trainer) await bmsg(`${o.trainer.n} wants smoke!`, 1100);
  await enter($('foe'), foe, $('pf'), false); await bmsg(o.hi ? o.hi : o.trainer ? `${o.trainer.n} sent out ${nm(foe)}!` : o.legend ? `${nm(foe)}, ${dr.title}, is standing right there!` : `A wild ${foe.gold ? 'shiny ' : ''}${nm(foe)} pulled up!`);
  if (o.ban) await bmsg(`House rule! ${o.ban.t}`, 1500);
  await enter($('me'), me, $('pm'), true); await bmsg(`Go, ${nm(me)}!`, 700);

  const sp = m => stat(m, 3) * mod(m.b.spd);
  const mod = s => s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
  const power = (a, mv) => mv.fx === 'low' ? 50 + Math.round(90 * (1 - a.hp / maxhp(a))) : mv.fx === 'cash' ? 60 + Math.round(Math.min(50, a === foe ? a.lv * 1.2 : S.coins / 40)) : mv.p;
  /* one hit of a move, before luck */
  const calc = (a, d, mv) => { const c = DEX[a.id].type === mv.t ? 1.25 : 1; return ((2 * a.lv / 5 + 2) * power(a, mv) * (stat(a, 1) * mod(a.b.atk)) / (stat(d, 2) * mod(d.b.def)) / 50 + 2) * c * eff(mv.t, DEX[d.id].type) * (a.st?.k === 'tweak' ? 1.3 : a.st?.k === 'para' ? .7 : 1) * (d.g > 0 ? .5 : 1) * (mv.hits && !calc.one ? mv.hits : 1); };
  const pending = m => bombs.some(b => b.mine === (m === me));
  /* why a move cannot be used right now, or nothing */
  const blocked = (m, id) => { const v = MOVES[id], d = m === me ? foe : me; return m === me && o.ban?.type === v.t ? 'Against the rules' : v.cd && m.last === id ? 'Resting this turn' : v.fx === 'delay' && pending(m) ? 'Already on the way' : v.p ? '' : v.fx === 'sleep' && d.nap ? 'Already slept' : v.fx === 'guard' && m.g > 0 ? 'Already iced out' : v.fx === 'tweak' && m.st?.k === 'tweak' ? 'Already tweakin' : ''; };
  const el = m => m === me ? $('me') : $('foe'), pl = m => upd(m === me ? $('pm') : $('pf'), m, m === me);
  const popup = (m, t, c = '#fff') => { if (self.FAST) return; const p = document.createElement('div'), r = el(m).getBoundingClientRect(), a = $('arena').getBoundingClientRect(); p.className = 'pop'; p.textContent = t; p.style.cssText = `left:${r.left - a.left + r.width * .35}px;top:${r.top - a.top + r.height * .2}px;color:${c}`; $('arena').append(p); setTimeout(() => p.remove(), 900); anim(p, [{ transform: 'scale(.5)' }, { transform: 'translateY(-26px) scale(1.1)' }, { transform: 'translateY(-34px)', opacity: 0 }], 900); };
  /* every move keeps its own animation: see ANIM in moves.js */
  const fxs = battle.fx ||= makeFx($('arena'), sfx), quiet = () => calm || self.FAST;
  const show = async (a, d, id, miss, late) => { if (!quiet()) await fxs.play(el(a), el(d), MOVES[id].t, late ? LATE : ANIM[id] || { a: MOVES[id].p ? 'barrage' : 'pulse' }, miss); };
  const LOWER = { atk: 'attack', def: 'defense', spd: 'speed' };
  const GOT = { burn: 'got burned', sick: 'feels real sick', green: 'is greened out', para: 'got paranoid', sleep: 'went night night' };
  async function effect(fx, a, d) {
    if (GOT[fx]) { if (d.hp <= 0 || d.st || fx === 'sleep' && d.nap) return false; if (fx === 'sleep') d.nap = 1; d.st = { k: fx, t: fx === 'sleep' ? 1 : 0 }; blame.set(d, a); pl(d); await bmsg(`${nm(d)} ${GOT[fx]}!`); return true; }
    if (fx === 'tweak') { if (a.hp <= 0 || a.st?.k === 'tweak') return false; a.st = { k: 'tweak', t: 0 }; pl(a); await bmsg(`${nm(a)} is TWEAKIN!`); return true; }
    if (/[+-]$/.test(fx)) { const up = fx[3] === '+', m = up ? a : d, k = fx.slice(0, 3); if (m.hp <= 0) return false; const n = clamp(m.b[k] + (up ? 1 : -1), -3, 3); if (n === m.b[k]) return false; m.b[k] = n; popup(m, up ? '▲' : '▼', up ? '#b8f031' : '#ffb46b'); await bmsg(`${nm(m)}'s ${LOWER[k]} ${up ? 'went up' : 'dropped'}!`); return true; }
    if (fx === 'heal' || fx === 'store') { const cure = fx === 'store' && a.st, h = Math.min(maxhp(a) - a.hp, Math.ceil(maxhp(a) * (fx === 'store' ? .25 : d ? .34 : .2))); if (h <= 0 && !cure) return false; a.hp += h; if (cure) a.st = null; sfx.heal(); if (h) popup(a, '+' + h, '#b8f031'); pl(a); await bmsg(fx === 'store' ? `${nm(a)} came back with snacks.` : `${nm(a)} is feeling much better.`); return true; }
    if (fx === 'guard') { a.g = 2; popup(a, 'ICE', '#8fe8ff'); await bmsg(`${nm(a)} is iced out! Damage is cut in half.`); return true; }
    if (fx === 'dodge') { if (a.dg >= 2) return false; a.dg++; await bmsg(`${nm(a)} is getting hard to hit.`, 800); return true; }
  }
  const hurt = async (d, dmg, c = '#fff', loud) => { d.hp -= dmg; loud ? sfx.big() : sfx.hit(); popup(d, '-' + dmg, c); pl(d); await anim(el(d), [{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)', filter: 'brightness(1.8)' }, { transform: 'translateX(9px)' }, { transform: 'translateX(-5px)', filter: 'brightness(1.6)' }, { transform: 'none' }], 300); };
  /* one hit, with luck. returns [damage, critical] */
  const roll = (a, d, mv, k = 1) => { calc.one = 1; const crit = Math.random() < (mv.fx === 'crit' ? .4 : .06), v = calc(a, d, mv); calc.one = 0; return [Math.min(d.hp, Math.max(1, Math.round(v * k * (a === foe && !o.trainer && !o.legend ? .72 : 1) * (S.party.includes(a) ? S.bag.grill ? 1.08 : 1 : S.bag.coat ? .92 : 1) * (crit ? 1.5 : 1) * (.88 + Math.random() * .12)))), crit]; };
  /* Paranoid: some turns it is sure there are bugs under its skin, so it goes after those instead of you. Takes 10 to 15% of its full health.
     A wild one stops at 1 health, so it cannot knock itself out while you are trying to bag it */
  async function itchy(a) {
    a.last = null; $('bmsg').textContent = `${nm(a)} thinks it has bugs crawling under its skin!`; if (!quiet()) await fxs.play(el(a), el(a), 'Trippin', { a: 'bugs' }, false); await wait(quiet() ? 1200 : 250);
    const h = Math.min(Math.ceil(maxhp(a) * (.1 + Math.random() * .05)), a === foe && !o.trainer ? a.hp - 1 : a.hp); if (h > 0) { if (a === foe) did(blame.get(a), h); await hurt(a, h, '#ffb46b', 1); }
    await bmsg(h > 0 ? pick([`${nm(a)} hurt itself trying to get them out!`, `${nm(a)} slapped itself. A lot. It hurt itself!`, `There are no bugs. ${nm(a)} hurt itself!`]) : `${nm(a)} will not stop scratching.`, 1100);
  }
  async function act(a, d, id, lucky) {
    const mv = MOVES[id], bod = el(a).querySelector('.bod');
    if (!lucky && a.st?.k === 'sleep') { if (a.st.t-- > 0) { await bmsg(`${nm(a)} is out cold and drooling.`); return; } a.st = null; pl(a); await bmsg(`${nm(a)} woke up!`, 700); }
    if (!lucky && a.st?.k === 'para' && Math.random() < BUGS) return itchy(a);
    if (!lucky) a.last = id; $('bmsg').textContent = lucky ? `It turned out to be ${mv.n}!` : `${nm(a)} used ${mv.n}!`; const s = a === me ? 1 : -1, base = a === me ? 'scaleX(-1) ' : '';
    /* luck is decided first, so a miss flies past instead of landing */
    const miss = mv.fx !== 'random' && Math.random() * 100 >= mv.a * (a.st?.k === 'green' && mv.a < 900 ? .72 : 1), slip = !miss && mv.p && !['first', 'delay'].includes(mv.fx) && d.st?.k !== 'sleep' && Math.random() < clamp((sp(d) / sp(a) - 1) * .12, 0, .12) + d.dg * .14;
    if (slip && !quiet()) setTimeout(() => anim(el(d), [{ transform: 'none' }, { transform: `translateX(${s * 40}px) rotate(${s * 8}deg)`, offset: .3 }, { transform: `translateX(${s * 40}px) rotate(${s * 8}deg)`, offset: .7 }, { transform: 'none' }], 700), 240);
    await show(a, d, id, miss || slip, mv.fx === 'delay'); await wait(120);
    if (mv.fx === 'random') { const all = Object.keys(MOVES).filter(k => !['random', 'delay'].includes(MOVES[k].fx) && k !== 'trash'); await bmsg('Nobody knows what happens next...', 800); return act(a, d, pick(all), 1); }
    if (miss) { sfx.miss(); await bmsg(a.st?.k === 'green' ? `${nm(a)} had to go lie down. It missed!` : 'It missed!'); return; }
    if (slip) { sfx.miss(); await bmsg(`${nm(d)} dodged it!`); return; }
    if (mv.fx === 'delay') { bombs.push({ mine: a === me, n: 2, mv, id, by: a }); await bmsg(mv.t === 'Street' ? `${nm(a)} says "5 minutes away." Sure.` : `Nothing happened... yet.`, 1200); return; }
    if (!mv.p) { if (!await effect(mv.fx, a, d)) await bmsg('But nothing happened.'); return; }
    if (mv.fx === 'backfire' && Math.random() < .3) { const [x] = roll(a, a, mv, .5); await bmsg('Oh no. That was a bad batch.', 700); await hurt(a, x, '#ffb46b', 1); await bmsg(`${nm(a)} hurt itself!`, 800); return; }
    const e = eff(mv.t, DEX[d.id].type); let dealt = 0, crit = false, n = 0;
    for (let i = 0; i < (mv.hits || 1) && d.hp > 0; i++) { const [x, c] = roll(a, d, mv); dealt += x; crit = crit || c; n++; if (!quiet()) fxs.hit(el(a), el(d), mv.t); await hurt(d, x, e > 1 ? '#ffcf33' : '#fff', e > 1 || c); }
    if (d === foe) did(a, dealt); if (n > 1) await bmsg(`Hit ${n} times!`, 550); if (crit) await bmsg('Critical! That is going online.', 700); if (e > 1) await bmsg('It hits different!', 700); else if (e < 1) await bmsg('It barely noticed.', 700); else await wait(260);
    if (mv.fx === 'drain') { const h = Math.min(maxhp(a) - a.hp, Math.ceil(dealt / 2)); if (h > 0) { a.hp += h; popup(a, '+' + h, '#b8f031'); pl(a); await wait(350); } }
    else if (mv.fx === 'recoil') { const h = Math.min(a.hp, Math.ceil(dealt * .25)); if (h) { await hurt(a, h, '#ffb46b'); await bmsg(`${nm(a)} crashed out and hurt itself!`, 700); } }
    else if (mv.fx === 'rob') { if (a === me) { robbed++; await bmsg('Pockets: run. Extra bread if you win!', 700); } else await bmsg('It went through your pockets. Just lint.', 700); }
    else if (mv.fx === 'swap') await pass(a, d);
    else if (mv.fx === 'heal') await effect('heal', a, null);
    else if (mv.fx && !['crit', 'first', 'low', 'cash', 'backfire'].includes(mv.fx) && Math.random() * 100 < mv.ch) await effect(mv.fx, a, d);
  }
  /* Puff Puff Pass: hand the turn to a friend */
  async function pass(a, d) {
    if (a.hp <= 0 || d.hp <= 0) return;
    if (a === me) { if (self.AUTO || alive().length < 2) return; const m = await chooseMon('Pass to who? Back to stay in', m => m.hp > 0 && m !== me); if (m) await swap(m); }
    else if (o.trainer && fi < foes.length - 1) { [foes[fi], foes[fi + 1]] = [foes[fi + 1], foes[fi]]; foe = foes[fi]; S.seen[foe.id] = 1; fought.add(me); await enter($('foe'), foe, $('pf'), false); await bmsg(`It passed to ${nm(foe)}!`); }
  }
  /* whatever was on the way shows up */
  async function arriveLate(mine) { for (const b of bombs.filter(b => b.mine === mine)) { if (--b.n > 0) continue; const d = mine ? foe : me; if (d.hp <= 0) { b.n = 1; continue; } bombs = bombs.filter(x => x !== b); const e = eff(b.mv.t, DEX[d.id].type); await bmsg(`${b.mv.n} finally hits!`, 800); await show(mine ? me : foe, d, b.id); const [x] = roll(b.by, d, b.mv); if (mine) did(b.by, x); await hurt(d, x, e > 1 ? '#ffcf33' : '#fff', 1); if (e > 1) await bmsg('It hits different!', 700); else await wait(300); } }
  const wilt = async m => { sfx.faint(); const e = el(m); await anim(e, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(50%) scaleY(.4)', opacity: 0 }], 420); e.style.visibility = 'hidden'; await bmsg(`${nm(m)} is out cold!`); };
  const tick = async m => { if (m.rg > 0 && m.hp > 0) { m.rg--; const h = Math.min(maxhp(m) - m.hp, Math.ceil(maxhp(m) * .1)); if (h > 0) { m.hp += h; popup(m, '+' + h, '#b8f031'); pl(m); await bmsg(`The gummies are working. ${nm(m)} got ${h} health back.`, 700); } } const k = m.st?.k, r = { burn: 14, sick: 14, tweak: 16 }[k]; if (m.hp > 0 && r) { const h = Math.min(m.hp, Math.ceil(maxhp(m) / r)); m.hp -= h; if (m === foe && k !== 'tweak') did(blame.get(m), h); popup(m, '-' + h, '#ffb46b'); pl(m); await bmsg(`${nm(m)} ${{ burn: 'is hurt by the burn', sick: 'is not keeping that down', tweak: 'is grinding its teeth' }[k]}.`, 700); } };
  /* Everything you knock out is worth one pot of street cred. Whoever hurt it splits that pot by how much damage each one did,
     and it all goes on your name. Less if you picked on something small, more if it was bigger than you.
     Everybody who did nothing gets a tenth of what the fighters got, and none of that goes on your name */
  /* a third of your level still pays enough to level up in a dozen or so fights. Bigger than you pays up to two and a half times */
  const fair = r => r < 1 ? r ** .4 : Math.min(2.5, r * r);
  async function reward(f, k = 1) {
    const pot = DEX[f.id].base.reduce((a, b) => a + b, 0) / 15 * Math.pow(f.lv, .85) * (o.trainer ? 1.4 : 1) * k * (S.bag.hoops ? 1.1 : 1), t = tab.get(f) || new Map([[me, 1]]), all = [...t.values()].reduce((a, b) => a + b, 0);
    const pay = new Map([...t].map(([m, x]) => [m, Math.max(1, Math.round(pot * x / all * fair(f.lv / m.lv)))])), total = [...pay.values()].reduce((a, b) => a + b, 0), rest = Math.max(1, Math.round(total * (rank() >= 7 ? .2 : .1) * (S.bag.boom ? 1.5 : 1))); for (const [m, g] of pay) if (g < rest) pay.set(m, rest);
    const top = [...pay].sort((a, b) => b[1] - a[1]), others = S.party.filter(m => !pay.has(m) && m.lv < MAXLV);
    rep(total); popup(me, `+${total} CRED`, '#ffe14a');
    const bench = others.length ? ` ${others.length > 1 ? 'Everybody else' : nm(others[0])} got ${rest}.` : '';
    for (const [n, [m, g]] of top.entries()) { const end = n === top.length - 1 ? bench : ''; await bmsg((top.length > 1 ? `${nm(m)} did ${Math.max(1, Math.round(t.get(m) / all * 100))}% of the damage and got ${g} street cred.` : `${nm(m)} got ${g} street cred.`) + end, (top.length > 1 ? 950 : 800) + (end ? 300 : 0)); }
    for (const m of S.party) { if (m.lv >= MAXLV) continue;
      m.xp += pay.has(m) ? pay.get(m) : rest;
      while (m.lv < MAXLV && m.xp >= need(m.lv)) { m.xp -= need(m.lv); const was = [0, 1, 2, 3].map(i => stat(m, i)), st = stageOf(m); m.lv++; const up = was.map((v, i) => stat(m, i) - v); if (m.hp > 0) m.hp += up[0]; sfx.up(); if (m === me) upd($('pm'), m, true); await bmsg(`${formOf(m.id, st).name} grew to level ${m.lv}! ${cap(['health', 'attack', 'defense', 'speed'].map((n, i) => up[i] ? `${n} +${up[i]}` : '').filter(Boolean).join(', '))}.`, 1250); if (stageOf(m) > st) await ripen(m, st); for (const [l, id] of learnset(m.id)) if (l === m.lv && !m.moves.includes(id)) await learn(m, id); }
      if (m.lv >= MAXLV) m.xp = 0; if (m === me) upd($('pm'), m, true); }
  }
  async function ripen(m, from) { if (DEX[m.id].evo) { await evolve(m, from); if (m === me) { draw($('me'), m); upd($('pm'), m, true); } return bmsg(`${nm(m)}'s stats all went up!`, 900); } if (m === me) { for (let i = 0; i < 3; i++) await anim(el(m), [{ filter: 'brightness(1)' }, { filter: 'brightness(6)', transform: 'scale(1.1)' }, { filter: 'brightness(1)' }], 320); draw($('me'), m); } sfx.catch(); await bmsg(stageOf(m) === 1 ? `${nm(m)} is certified! All its stats went up.` : `${nm(m)} is a full OG now! All its stats went up.`, 1700); }
  async function learn(m, id) {
    if (m.moves.length < 4) { m.moves.push(id); return bmsg(`${nm(m)} learned ${MOVES[id].n}!`, 1100); }
    if (m !== me) return bmsg(`${nm(m)} can now learn ${MOVES[id].n}. See Squad.`, 1000);
    const k = await sheet(`${nm(m)} can learn ${MOVES[id].n}`, `<p>${moveText(id)}</p><p class="sec">Which move should it replace?</p><div class="g2">${m.moves.map((x, i) => moveBtn(x, i)).join('')}</div>`, (b, c) => b.querySelectorAll('[data-i]').forEach(x => x.onclick = () => { sfx.tap(); c(+x.dataset.i); }), 'Keep old moves');
    if (k >= 0) { m.moves[k] = id; await bmsg(`${nm(m)} learned ${MOVES[id].n}!`); }
  }
  async function basket(kind) {
    S.bag[kind]--; const c = DEX[foe.id], p = clamp(c.rate * (kind === 'bootleg' ? pick([.3, .8, 1.6, 3]) : bagPow(kind, foe)) * (1 - .74 * foe.hp / maxhp(foe)) * (foe.st && foe.st.k !== 'tweak' ? foe.st.k === 'sleep' ? 1.6 : 1.3 : 1) * (rank() >= 8 ? 1.15 : 1) * (S.bag.rope ? 1.1 : 1), .02, .97); await bmsg(`You throw a ${ITEMS[kind].n.toLowerCase()}...`, 350);
    const b = document.createElement('div'), r = $('foe').getBoundingClientRect(), a = $('arena').getBoundingClientRect(), w = Math.min(r.width * .62, 130); b.innerHTML = basketArt(kind); b.style.cssText = `position:absolute;width:${w}px;left:${r.left - a.left + (r.width - w) / 2}px;top:${r.bottom - a.top - w * .92}px;z-index:2;transform-origin:50% 90%`; $('arena').append(b);
    await anim(b, [{ transform: `translate(${-a.width * .5}px,${a.height * .4}px) rotate(-260deg)` }, { transform: `translate(${-a.width * .2}px,${-a.height * .3}px) rotate(-90deg)`, offset: .5 }, { transform: 'none' }], 560);
    await anim($('foe').querySelector('.bod'), [{ transform: 'scale(1)' }, { transform: 'translateY(30%) scale(.1)' }], 220, { fill: 'forwards' }); B1.style.visibility = 'hidden'; const q = Math.cbrt(p); let n = 0;
    while (n < 3 && Math.random() < q) { n++; await wait(260); sfx.shake(); await anim(b, [{ transform: 'rotate(0)' }, { transform: 'rotate(-13deg)' }, { transform: 'rotate(13deg)' }, { transform: 'rotate(0)' }], 380); await wait(200); }
    B1.getAnimations().forEach(x => x.cancel());
    if (n < 3) { b.remove(); B1.style.visibility = ''; sfx.miss(); await anim(B1, [{ transform: 'scale(.2)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 240); await bmsg([kind === 'bootleg' ? 'It was just tape. It was all tape!' : 'It ripped right through the bag!', 'So close! It climbed out the handles.', 'Argh! It was IN the bag!'][Math.min(n, 2)]); return false; }
    sfx.catch(); await bmsg(`Bagged! ${nm(foe)} is with you now!`, 1500); b.remove(); B1.style.visibility = ''; $('foe').style.visibility = 'hidden'; return keep();
  }
  async function keep() {
    await reward(foe, .6);
    const isNew = !S.caught[foe.id]; S.caught[foe.id] = 1; const m = foe; markForm(m); tidy(m); m.xp = 0; (S.party.length < 6 ? S.party : S.box).push(m); const full = S.box.includes(m);
    if (isNew) await sheet('New on the Rap Sheet', guideCard(m.id, m) + `<p class="note" style="margin-top:12px">${full ? 'Your squad is full, so it is crashing on your couch. Swap it in from the Squad menu.' : 'It joined your squad.'}</p><p class="note">${nCaught()} of ${ROSTER.length} found.</p>`, 0, 'Great'); else await bmsg(full ? 'Your squad is full. It is on your couch now.' : 'It joined your squad.', 1100);
    return true;
  }
  const choose = () => new Promise(res => {
    const f = DEX[foe.id].type; $('bmsg').textContent = `Your turn! What will ${nm(me)} do?`; $('bFlex').disabled = !!o.ban?.flex; $('bFlex').innerHTML = o.ban?.flex ? 'Not here' : `Flex<small>${flexWorks() ? 'Works' : 'Flops'}</small>`; $('bmoves').style.visibility = $('bacts').style.visibility = 'visible';
    const usable = me.moves.filter(id => !blocked(me, id));
    $('bmoves').innerHTML = me.moves.map((id, i) => { const v = MOVES[id], e = v.p ? eff(v.t, f) : 1; return `<button class="mv" style="background:${TYPES[v.t].d}" data-i="${i}" ${usable.includes(id) || !usable.length ? '' : 'disabled'}><b>${v.n}</b><small>${!usable.includes(id) && usable.length ? blocked(me, id) : v.p ? ptxt(v, me) + (e > 1 ? ', strong here' : e < 1 ? ', weak here' : '') : cap(fxText(v).replace('may ', ''))}</small></button>`; }).join('');
    const done = v => { $('bmoves').style.visibility = $('bacts').style.visibility = 'hidden'; pickAct = null; res(v); };
    $('bmoves').querySelectorAll('button').forEach(b => b.onclick = () => { sfx.tap(); done({ mv: me.moves[+b.dataset.i] }); });
    pickAct = async a => { sfx.tap();
      if (a === 'run') { if (o.trainer) { if (await say('', ['Walk away from this one? You can come back any time.'], ['Walk away', 'Keep going']) === 0) done({ run: 1 }); return; } return done({ run: 1 }); }
      if (a === 'basket') { if (o.trainer) return void ($('bmsg').textContent = 'You cannot bag that one. It is with somebody.'); const have = Object.keys(ITEMS).filter(k => ITEMS[k].ball && S.bag[k] > 0); if (!have.length) return void ($('bmsg').textContent = 'No bags left! Any corner store sells them.'); if (have.length === 1) return done({ basket: have[0] }); const k = await sheet('Throw which bag?', itemRows(have), bindItems); if (k) done({ basket: k }); return; }
      if (a === 'bag') { const have = Object.keys(ITEMS).filter(k => { const i = ITEMS[k]; return (i.fight || i.acid || i.heal || i.pct || i.cure || i.revive || i.squad) && !i.auto && S.bag[k] > 0 && i.cat !== o.ban?.cat; }); if (!have.length && o.ban?.cat) return void ($('bmsg').textContent = o.ban.t); if (!have.length) return void ($('bmsg').textContent = 'Nothing useful in your pockets.'); const k = await sheet('Use an item', itemRows(have), bindItems); if (!k) return; if (ITEMS[k].acid) { if (TRIP.on()) return void ($('bmsg').textContent = 'You are already on one. That is plenty.'); S.bag[k]--; trip(); return void ($('bmsg').textContent = `You took it. In the middle of a fight. ${nm(me)} is staring at you.`); }
        if (ITEMS[k].fight) { const no = noUse(k); if (no) return void ($('bmsg').textContent = no); return done({ street: k }); }
        if (ITEMS[k].squad) { if (!canUse(k)) return void ($('bmsg').textContent = 'Everybody is full already.'); useItem(k); upd($('pm'), me, true); return done({ used: k }); }
        const m = await chooseMon('Use ' + ITEMS[k].n + ' on', m => canUse(k, m)); if (!m) return; useItem(k, m); if (m === me) upd($('pm'), me, true); return done({ used: k, on: m }); }
      if (a === 'flex') return done({ flex: 1 });
      if (a === 'crew') { const m = await chooseMon('Swap in', m => m.hp > 0 && m !== me); if (m) done({ swap: m }); } };
  });
  /* Flex: as many times as you want, and each one takes your turn. No luck in it: your attack has to beat their attack AND their defense.
     Then it takes 10 to 20% of their full health. Boosts from the fight count, so brass knuckles help */
  const now3 = (m, i, k) => Math.round(stat(m, i) * mod(m.b[k])), flexWorks = () => { const a = now3(me, 1, 'atk'); return a > now3(foe, 1, 'atk') && a > now3(foe, 2, 'def'); };
  async function flex() {
    const F = nm(foe), r = rank(), a = now3(me, 1, 'atk'), ok = flexWorks(), blocked2 = a > now3(foe, 1, 'atk'), c = DEX[foe.id], first = !flexed++, maxed = foe.b.atk >= 3; sfx.up();
    await bmsg(pick(['"Do you know who I AM?"', 'You cracked your knuckles at it for way too long.', 'You told it your name. Slowly.', '"Ask about me."']), 900); if (!quiet()) await fxs.play(el(me), el(foe), 'Drip', { a: 'rings', small: ['coin', 'star'] }, !ok);
    if (!ok) { shift(foe, 'atk', 1); sfx.miss(); await bmsg(maxed ? `${F} is not even listening anymore.` : blocked2 ? pick([`${F} has too much defense to care. Its attack went up!`, `It bounced right off ${F}. Its attack went up!`]) : pick([`${F} hits harder than ${nm(me)} and knows it. Its attack went up!`, `${F} laughed so hard it got stronger. Attack up!`, `${F} said "who?" Its attack went up!`]), 1300); return false; }
    /* only the first Flex of a fight can talk it into joining. After that it just hurts */
    if (first && !o.trainer && !o.legend && Math.random() < (r > 5 ? .55 : .14 + r * .05) * Math.min(1, c.rate * 1.6)) { sfx.catch(); await bmsg(`${F} heard about you. It wants to roll with you!`, 1500); $('foe').style.visibility = 'hidden'; return keep(); }
    const pct = 10 + Math.random() * 10, d = Math.min(foe.hp, Math.max(1, Math.round(maxhp(foe) * pct / 100))); did(me, d); await hurt(foe, d, '#ffe14a', 1); await bmsg(`${F} felt that in its soul. The Flex took ${Math.round(pct)}% of its health!`, 1200);
    if (first && r > 4 && foe.hp > 0) { shift(foe, 'atk', -1); shift(foe, 'def', -1); await bmsg(`${F} is SHOOK, too. Attack and defense dropped!`, 1000); } return false;
  }
  /* what you pull out of your pockets mid fight. Each one takes your turn. */
  const noUse = k => { const b = me.b; return k === 'vape' && me.dg >= 2 ? `${nm(me)} is already hard to see.` : k === 'pill' && me.st?.k === 'tweak' ? `${nm(me)} is already tweakin.` : k === 'lean' && b.def >= 3 ? `${nm(me)} cannot get any slower than this.` : k === 'brass' && b.atk >= 3 ? `${nm(me)} is out of knuckles.` : k === 'paint' && foe.b.atk <= -3 && foe.b.def <= -3 ? `${nm(foe)} is out of face.` : k === 'loosey' && b.spd >= 3 ? `${nm(me)} is already vibrating.` : k === 'ski' && robbed ? 'You are already robbing this one.' : k === 'energy' && b.atk >= 3 && b.spd >= 3 ? `${nm(me)} can already hear colors.` : k === 'jug' && b.atk >= 3 ? `${nm(me)} is already seeing two of them.` : k === 'gummy' && me.rg > 0 ? 'The first ones have not even kicked in yet.' : k === 'taser' && foe.zap ? `${nm(foe)} is still twitching.` : ''; };
  const shift = (m, k, n) => { const v = clamp(m.b[k] + n, -3, 3), d = v - m.b[k]; m.b[k] = v; if (d) popup(m, d > 0 ? '▲' : '▼', d > 0 ? '#b8f031' : '#ffb46b'); };
  async function street(k) {
    S.bag[k]--; const M = nm(me), F = nm(foe), film = (a, d, t, an) => quiet() ? 0 : fxs.play(el(a), el(d), t, an, false);
    if (k === 'vape') { await bmsg(`${M} hits the strawberry Chuppa Chupp vape.`, 700); me.dg++; popup(me, 'POOF', '#ffb0d4'); return bmsg(`You cannot even see ${M} in there. Harder to hit!`); }
    if (k === 'pill') { await bmsg(`${M} ate the pill with the tiger on it.`, 800); shift(me, 'spd', 2); me.st = { k: 'tweak', t: 0 }; sfx.zap(); pl(me); return bmsg(`${M} is way faster and TWEAKIN!`); }
    if (k === 'loosey') { await bmsg(`${M} bummed a loosey.`, 700); shift(me, 'spd', 1); me.last = null; const sober = me.st && ['green', 'para', 'tweak'].includes(me.st.k); if (sober) me.st = null; pl(me); return bmsg(`${M} has its energy back!${sober ? ' It is thinking straight, too.' : ' Every move is ready.'}`); }
    if (k === 'lean') { await bmsg(`${M} sips from two cups at once.`, 800); shift(me, 'def', 2); shift(me, 'spd', -1); return bmsg(`${M} cannot feel a thing. Defense way up, speed down!`); }
    if (k === 'brass') { await bmsg(`${M} slides on the brass knuckles.`, 700); shift(me, 'atk', 2); sfx.big(); return bmsg(`${M}'s attack went way up!`); }
    if (k === 'ski') { await bmsg(`${M} put on a ski mask. It is on backwards.`, 900); robbed++; return bmsg('This is a robbery now. Extra bread if you win!'); }
    if (k === 'paint') { await bmsg(`${M} shakes the can...`, 600); await film(me, foe, 'Drip', { a: 'wave', small: ['slime'], tint: '#ff3dc0' }); shift(foe, 'atk', -1); shift(foe, 'def', -1); return bmsg(`${F} got tagged in the face! Attack and defense dropped!`); }
    if (k === 'phone') { sfx.item(); await bmsg(pick(['"Yo cuz. Yeah. Right now."', '"Cuz, you up? Bring the car."', '"It is me. I need you to be an idiot for a second."']), 1100); await film(me, foe, 'Street', ANIM.st1); const h = Math.min(foe.hp, Math.ceil(maxhp(foe) * ((o.legend || o.judge ? .16 : .28) + turfs() * .03))); did(me, h); await hurt(foe, h, '#ffcf33', 1); const pal = pick(Object.keys(GANGS).filter(owns)); return bmsg(pal ? `${GANGS[pal].n} pulled up with your cousin and jumped ${F}!` : `Your cousin hit ${F} with a folding chair and left!`, 1200); }
    if (k === 'energy') { await bmsg(`${M} drank all four of them. At once.`, 900); shift(me, 'atk', 1); shift(me, 'spd', 1); sfx.zap(); return bmsg(`${M} can feel its own teeth. Attack and speed went up!`); }
    if (k === 'gummy') { await bmsg(`${M} ate the whole bag. It said ONE.`, 900); me.rg = 6; sfx.heal(); return bmsg(`${M} will heal a little every turn!`); }
    if (k === 'jug') { await bmsg(`${M} took a swig. The label just says NO.`, 900); shift(me, 'atk', 3); shift(me, 'def', -1); sfx.big(); return bmsg(`${M} wants to fight the building. Attack through the roof, defense down!`); }
    if (k === 'taser') { await bmsg('Bzzt. Bzzzzzt.', 500); await film(me, foe, 'Geeked', { a: 'strike', small: ['bolt'] }); sfx.zap(); const h = Math.min(foe.hp, Math.ceil(maxhp(foe) * .05)); foe.zap = 1; did(me, h); await hurt(foe, h, '#ffe14a'); return bmsg(foe.hp > 0 ? `${F} is flopping around. It misses its next turn!` : `${F} smells like toast.`); }
    if (k === 'rocket') { await bmsg(`${M} lit the fuse and ran.`, 800); await film(me, foe, 'Trippin', { a: 'blast', small: ['star', 'bolt'] }); const h = Math.min(foe.hp, Math.ceil(maxhp(foe) * (o.legend || o.judge ? .13 : .22))); did(me, h); await hurt(foe, h, '#ff9a2a', 1); if (foe.hp > 0 && !foe.st) { foe.st = { k: 'burn', t: 0 }; blame.set(foe, me); pl(foe); return bmsg(`Every car alarm on the block went off. ${F} is on fire!`, 1200); } return bmsg('Every car alarm on the block went off.', 900); }
    if (k === 'uncle') { sfx.item(); await bmsg(pick(['"Who is bothering you? Stay there."', '"I was asleep. Now I am UP."', '"Hold my plate."']), 1100); await film(me, foe, 'Munchies', { a: 'drop', big: 'couch' }); const h = Math.min(foe.hp, Math.ceil(maxhp(foe) * (o.legend || o.judge ? .25 : .45))); did(me, h); await hurt(foe, h, '#ffcf33', 1); return bmsg(`Your uncle sat on ${F}. He is not getting up. His knees.`, 1300); }
    await bmsg(`${M} ate the whole bag of shrooms...`, 1000); const r = rnd(0, 5);
    if (r === 0) { me.hp = maxhp(me); me.st = null; sfx.heal(); pl(me); return bmsg(`${M} forgave everybody. Full health!`); }
    if (r === 1) { for (const s of ['atk', 'def', 'spd']) shift(me, s, 1); sfx.up(); return bmsg(`${M} understands math now. Everything went up!`); }
    if (r === 2) { for (const s of ['atk', 'def', 'spd']) shift(foe, s, -1); return bmsg(`${M} explained the universe to ${F}. ${F} is exhausted. Everything dropped!`, 1400); }
    if (r === 3) { me.dg = Math.min(2, me.dg + 1); const h = Math.min(maxhp(me) - me.hp, Math.ceil(maxhp(me) / 3)); me.hp += h; if (h) popup(me, '+' + h, '#b8f031'); pl(me); return bmsg(`${M} is one with the pavement. Healed a bit and harder to hit!`); }
    if (r === 4 && !me.nap) { me.nap = 1; me.st = { k: 'sleep', t: 1 }; pl(me); return bmsg(`${M} is staring at its own hand. It may be a while.`); }
    me.st = { k: 'para', t: 0 }; pl(me); return bmsg(`${M} is sure ${F} is a cop. Paranoid!`);
  }
  const foeMove = () => { let ms = foe.moves.filter(id => !blocked(foe, id)); if (!ms.length) ms = foe.moves; const worth = { heal: foe.hp < maxhp(foe) * .55, store: foe.hp < maxhp(foe) * .6 || foe.st, green: !me.st, para: !me.st, sleep: !me.st, tweak: !foe.st && foe.hp > maxhp(foe) * .5, guard: 1, random: 1, 'def-': me.b.def > -1 }, hits = ms.filter(x => MOVES[x].p), st = ms.filter(x => !MOVES[x].p && worth[MOVES[x].fx]), val = x => { const v = MOVES[x]; return calc(foe, me, v) * Math.min(v.a, 100) * ({ delay: .7, backfire: .75, recoil: .9 }[v.fx] || 1); }; if (st.length && Math.random() < .2) return pick(st); if (!hits.length) return pick(ms); if (Math.random() < (o.judge ? .9 : o.trainer ? .7 : .35)) return hits.sort((a, b) => val(b) - val(a))[0]; return pick(hits); };
  const swap = async m => { fought.add(m); if (me.hp > 0) { await bmsg(`${nm(me)}, come back!`, 600); } $('me').style.visibility = 'hidden'; me = m; await enter($('me'), me, $('pm'), true); await bmsg(`Go, ${nm(me)}!`, 650); };

  /* Turns: speed picks who opens the battle, then sides strictly alternate.
     A miss, a nap, an item, a swap or a failed bag still uses up that side's turn. */
  const sa = sp(me), sb = sp(foe); let mineTurn = sa === sb ? Math.random() < .5 : sa > sb;
  await bmsg(sa === sb ? `Evenly matched! ${nm(mineTurn ? me : foe)} goes first.` : `${nm(mineTurn ? me : foe)} is faster and goes first!`, 900);
  while (!over) {
    $('pm').classList.toggle('turn', mineTurn); $('pf').classList.toggle('turn', !mineTurn); if (self.ONTURN) self.ONTURN(mineTurn ? 'me' : 'foe');
    if (mineTurn) {
      const c = await (self.AUTO ? self.AUTO({ me, foe, o, calc, S, MOVES, blocked }) : choose());
      if (c.run) { if (o.trainer) { const l = lose(20 + topLv() * 4); await bmsg(l ? `You walked away. People saw that. You lost ${l} street cred.` : 'You walked away. People saw that.', 1200); over = 'run'; break; } if (rank() >= 2 || sp(me) >= sp(foe) || Math.random() < .75) { sfx.miss(); await bmsg('You got out of there.', 800); over = 'run'; break; } await bmsg('It cut you off!'); }
      else if (c.flex) { if (await flex()) { over = 'caught'; break; } }
      else if (c.basket) { if (await basket(c.basket)) { over = 'caught'; break; } }
      else if (c.street) await street(c.street);
      else if (c.used) { sfx.heal(); await bmsg(c.on ? `${nm(c.on)} feels better.` : 'Everybody got a plate. The whole squad feels better!', c.on ? 800 : 1100); if (ITEMS[c.used].green) await bmsg(`Then it kicked in. ${nm(c.on)} is greened out!`); }
      else if (c.swap) await swap(c.swap);
      else await act(me, foe, c.mv);
      await tick(me); await arriveLate(true); if (foe.g > 0) foe.g--;
    } else { await wait(250); if (foe.zap) { foe.zap = 0; await bmsg(`${nm(foe)} is still twitching. It missed its turn!`, 1100); } else await act(foe, me, foeMove()); await tick(foe); await arriveLate(false); if (me.g > 0) me.g--; }
    mineTurn = !mineTurn;
    /* the last one just dropped: write the win down and save it right now, before level ups and new moves,
       so closing the game on any of those screens can never eat a chain, a turf or the badge */
    const drew = foe.hp <= 0 && fi + 1 >= foes.length && o.judge && !alive().length; if (drew) me.hp = 1;
    if (foe.hp <= 0 && fi + 1 >= foes.length && o.mark) { S.beat[o.mark] = 1; save(true); }
    if (foe.hp <= 0) { await wilt(foe); if (drew) { upd($('pm'), me, true); await bmsg(`${nm(me)} is still standing. Barely.`, 1100); } if (me.hp > 0 || S.party.some(m => m.hp > 0)) await reward(foe); fi++; if (fi >= foes.length) { if (alive().length) over = 'win'; } else { foe = foes[fi]; S.seen[foe.id] = 1; fought.clear(); fought.add(me); await enter($('foe'), foe, $('pf'), false); await bmsg(`${o.trainer.n} sent out ${nm(foe)}!`); } }
    if (me.hp <= 0) { if (!over) await wilt(me); if (!alive().length) { over = 'lose'; break; } if (!over) { let m = null; while (!m) m = self.AUTO ? alive()[0] : await chooseMon('Who is next?', m => m.hp > 0, true); await swap(m); } }
  }
  $('pm').classList.remove('turn'); $('pf').classList.remove('turn');
  S.party.forEach(tidy);
  if (over === 'win') { const g = o.trainer ? Math.round(foes[foes.length - 1].lv * (o.judge ? 40 : 18)) : rnd(4, 8) + foe.lv * 2; const got = Math.round(g / 2 * (robbed ? 1.5 : 1) * (rank() >= 3 ? 1.25 : 1) * (S.beat.Bbadge ? 1.1 : 1) * (S.bag.tooth ? 1.15 : 1)); S.coins += got; sfx.item(); await bmsg(o.trainer ? `You beat ${o.trainer.n} and got ${got} bread!` : `You found ${got} bread.`, 1000); }
  if (over === 'lose') await bmsg('Your whole squad is out cold...', 1500);
  const u2 = await flash(); $('battle').hidden = true; mode = 'walk'; music(ROOMS.tune);
  let face = 0, mug = null; const bailed = over === 'lose' && S.bag.bail > 0; if (over === 'lose') mug = book(me, foe, [o.gang, foe.id === 56 && 'needles', o.judge && 'judge', o.legend && 'legend', TRIP.on() && 'trip', robbed && 'mask', o.trainer ? 'trainer' : 'wild'].filter(Boolean), o.trainer?.n || nm(foe), bailed); if (bailed) { S.bag.bail--; healAll(); } else if (over === 'lose') { face = lose(Math.min(S.cred * .1, 100 + topLv() * 25)); /* a tenth, but never your whole savings */ S.coins -= Math.min(Math.ceil(S.coins * .1), topLv() * 25); healAll(); go(...ZONES[S.home].home); } u2(); goal(); save(true);
  if (mug) await busted(mug);
  if (bailed) await say('', ['Your bail money covered it. Everybody is out, everybody is healed, and nobody is talking about it.']); else if (over === 'lose') await say('Corner store', ['You dragged your squad back here. The guy at the counter did not even look up. Everyone is healed.', ...(face ? [`Everybody heard about it, too. You lost ${big(face)} street cred.`] : [])]);
  return over;
}
/* the evolution scene: old and new silhouettes trade places, faster and faster */
let evoDone = null; $('evo').onclick = () => evoDone && evoDone();
async function evolve(m, from) {
  m.f = stageOf(m); markForm(m); if (self.FAST) return; const o = { gold: m.gold, v: m.v }, was = formOf(m.id, from).name;
  $('evo').hidden = false; $('evoA').innerHTML = sprite(m.id, { ...o, stage: from }); $('evoB').innerHTML = sprite(m.id, { ...o, stage: m.f }); $('evoA').className = 'on'; $('evoB').className = ''; $('evoT').textContent = `${was} is evolving!`; $('evoN').textContent = ''; $('evo').classList.remove('done'); sfx.start();
  const nap = ms => new Promise(r => setTimeout(r, ms)); await nap(1100);
  if (!calm) { $('evoA').classList.add('sil'); $('evoB').classList.add('sil'); for (let t = 420; t > 60; t *= .84) { $('evoA').classList.toggle('on'); $('evoB').classList.toggle('on'); beep(260 + (420 - t) * 1.6, .06, 'triangle', .07); await nap(t); } }
  $('evoA').className = ''; $('evoB').className = 'on'; $('evo').classList.add('done'); sfx.catch(); anim($('evoB'), [{ transform: 'scale(.7)', filter: 'brightness(4)' }, { transform: 'scale(1.14)', filter: 'brightness(1.4)' }, { transform: 'scale(1)', filter: 'none' }], 620);
  $('evoT').textContent = `${was} became ${formName(m)}!`; $('evoN').textContent = form(m).dex; await nap(500); await new Promise(r => { evoDone = r; }); evoDone = null; $('evo').hidden = true;
}
/* a legend's entrance */
async function unveil(d) { if (self.FAST) return; const e = $('drg'); $('drgI').innerHTML = sprite(d.id); $('drgN').textContent = d.name; $('drgT').textContent = d.title; $('drgN').style.color = d.name2; e.style.background = `radial-gradient(circle at 50% 42%, ${d.sky[1]}, ${d.sky[0]} 72%)`; const im = $('drgI').firstChild; await Promise.race([im.decode?.().catch(() => {}), new Promise(r => setTimeout(r, 2500))]); e.hidden = false; sfx.roar();
  anim($('drgI'), [{ transform: 'scale(2.4)', opacity: 0, filter: 'brightness(0)' }, { transform: 'scale(.96)', opacity: 1, filter: 'brightness(0)', offset: .35 }, { transform: 'scale(1.03)', filter: 'brightness(2.2)', offset: .5 }, { transform: 'scale(1)', filter: 'none' }], 1300); anim(e, [0, -9, 8, -7, 6, -4, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), 700, { delay: 420 }); setTimeout(sfx.roar, 650);
  await new Promise(r => { const t = setTimeout(r, 4200); setTimeout(() => { e.onclick = () => { clearTimeout(t); r(); }; }, 900); }); e.onclick = null; e.hidden = true; }
let pickAct = null; $('bacts').onclick = e => { const a = e.target.dataset.a; if (a && pickAct) pickAct(a); };
const cap = s => s[0].toUpperCase() + s.slice(1);
/* some bags are only good for one kind of thing */
const bagPow = (k, f) => { const i = ITEMS[k]; return i.sick && f.st && f.st.k !== 'tweak' ? i.sick : i.water && DEX[f.id].water ? i.water : i.ball; };
const ptxt = (v, m) => 'Power ' + (v.fx === 'low' && m ? 50 + Math.round(90 * (1 - m.hp / maxhp(m))) : v.fx === 'cash' ? 60 + Math.round(Math.min(50, S.coins / 40)) : v.p) + (v.hits ? ' x' + v.hits : '');
const moveText = id => { const v = MOVES[id], x = fxText(v); return `${v.t === 'Plain' ? '' : tag(v.t) + ' '}${v.p ? ptxt(v) : 'No damage'}${v.a < 100 ? `, hits ${v.a}% of the time` : ''}${x ? ', ' + (v.p && v.ch < 100 && !FXTEXT[v.fx].startsWith('may') ? v.ch + '% chance ' : '') + x : ''}${v.cd ? '. Cannot be used twice in a row' : ''}.`; };
const moveBtn = (id, i) => { const v = MOVES[id]; return `<button class="mv" style="background:${TYPES[v.t].d}" data-i="${i}"><b>${v.n}</b><small>${v.p ? ptxt(v) : cap(fxText(v).replace('may ', ''))}</small></button>`; };
const canUse = (k, m) => { const i = ITEMS[k]; return i.squad ? S.party.some(q => q.hp > 0 ? q.hp < maxhp(q) : i.wake) : i.up !== undefined ? (m.up?.[i.up] || 0) < GYMMAX : i.level ? m.lv < MAXLV && m.hp > 0 : i.heal || i.pct ? m.hp > 0 && (m.hp < maxhp(m) || !!i.cure && !!m.st) : i.cure ? !!m.st && m.hp > 0 : i.revive ? m.hp <= 0 : false; };
const useItem = (k, m) => {
  const i = ITEMS[k]; S.bag[k]--;
  if (i.squad) { for (const q of S.party) if (q.hp > 0 || i.wake) { q.hp = Math.min(maxhp(q), Math.max(0, q.hp) + i.squad); if (i.wake) q.st = null; } return; }
  if (i.up !== undefined) { const h = maxhp(m); m.up = [0, 1, 2, 3].map(n => (m.up?.[n] || 0) + (n === i.up)); if (m.hp > 0) m.hp += maxhp(m) - h; }
  if (i.level) { const h = maxhp(m); m.lv++; m.xp = 0; m.hp += maxhp(m) - h; } if (i.heal || i.pct) m.hp = Math.min(maxhp(m), m.hp + (i.heal || Math.ceil(maxhp(m) * i.pct))); if (i.green) m.st = { k: 'green', t: 0 }; if (i.cure) m.st = null; if (i.revive) { m.hp = i.full ? maxhp(m) : Math.ceil(maxhp(m) / 2); m.st = null; }
};
/* one line for one item, the same everywhere: the picture, the name, what it does, and a button */
const itemRow = (k, btn = '', o = {}) => `<div class="row it${o.dim ? ' dim' : ''}"><span class="ic">${itemPic(k)}</span><div>${ITEMS[k].n}${o.n || ''}<small>${ITEMS[k].d}${o.more || ''}</small></div>${btn}</div>`;
const itemRows = ks => ks.map(k => itemRow(k, `<button data-k="${k}" class="sun">Use</button>`, { n: `, ${S.bag[k]} left` })).join('');
const bindItems = (b, c) => b.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { sfx.tap(); c(x.dataset.k); });
const chooseMon = (t, ok, must) => sheet(t, `<div class="cards">${S.party.map((m, i) => card(m, i)).join('')}</div>`, (b, c) => b.querySelectorAll('.card').forEach(x => { const m = S.party[+x.dataset.i]; if (!ok(m)) x.disabled = true; x.onclick = () => { sfx.tap(); c(m); }; }), must ? '' : 'Back');

/* The acid tab: two minutes where nothing on the screen behaves. Colour is one filter on
   the whole page, everything else is moved by the browser, so a phone can keep up. */
const TRIP = { end: 0, on: () => TRIP.end > 0, len: 120000, t: 0, k: 0 };
const TRIPTALK = ['The sidewalk is breathing.', 'Your hands have hands.', 'The pigeons know.', 'You can hear purple.', 'Is the hydrant looking at you?', 'Time is a pizza. Think about it.', 'Your shoes are being weird about it.', 'That tree just said your name.', 'You have been standing here for nine years.', 'Everything is so shiny.', 'The garbage is beautiful tonight.', 'Do not look in a mirror.', 'Who keeps laughing? Oh. You.', 'The buildings are leaning in to listen.', 'You solved it. You forgot it.', 'The moon owes you money.'];
function trip() {
  const app = $('app'), box = $('trip'); TRIP.end = Date.now() + TRIP.len; TRIP.k = 0; TRIP.say = 0; TRIP.shiny = hideShiny();
  const face = i => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sprite(i));
  const faces = Object.values(DEX).filter(d => !d.legend && !d.pic).map(d => d.id).sort(() => Math.random() - .5).slice(0, 3), bits = ['spiral', 'heart', 'star', 'disco', 'leaf', 'pizza', 'hand', 'smoke'];
  box.innerHTML = `<img class="tsw" src="${swirl()}" alt=""><img class="tsw b" src="${swirl()}" alt="">` + faces.map((f, i) => `<img class="tface" src="${face(f)}" alt="" style="left:${[4, 46, 20][i]}%;top:${[8, 34, 60][i]}%;animation-delay:${-i * 4.5}s">`).join('') + bits.map((k, i) => `<img class="tbit" src="${prop(k)}" alt="" style="left:${(i * 29 + 7) % 88}%;width:${36 + i * 17 % 34}px;animation-duration:${9 + i * 1.7 % 6}s;animation-delay:${-i * 2.3}s">`).join('');
  app.classList.add('trip'); app.classList.remove('peak'); box.hidden = $('tripbar').hidden = false; $('tripM').textContent = 'Nothing is happening. You got ripped off.'; clearInterval(TRIP.t); TRIP.t = setInterval(tripTick, 250); tripTick();
}
function tripTick() {
  const left = TRIP.end - Date.now(), gone = TRIP.len - left; if (left <= 0) return soberUp(true);
  const s = Math.ceil(left / 1000), t = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; if ($('tripT').textContent !== t) $('tripT').textContent = t;
  if (gone < 3500) return; TRIP.k = Math.min(1, (gone - 3500) / 6000, left / 8000);
  if (!$('app').classList.contains('peak')) { $('app').classList.add('peak'); $('tripM').textContent = 'Oh no. There it is.'; TRIP.say = gone; if (!S.mute) { beep(180, 1.6, 'sawtooth', .05, 0, 1400); beep(700, 1.8, 'triangle', .05, 0, 90); } }
  $('trip').style.opacity = TRIP.k; if (calm) $('app').style.filter = `saturate(1.5) hue-rotate(${Math.round(gone / 90)}deg)`;
  if (gone - TRIP.say > 6500) { TRIP.say = gone; let m; do m = pick(TRIPTALK); while (m === $('tripM').textContent); $('tripM').textContent = left < 12000 ? 'The walls are calming down.' : m; }
}
function soberUp(natural) {
  clearInterval(TRIP.t); TRIP.end = TRIP.k = 0; TRIP.shiny = null; $('app').classList.remove('trip', 'peak'); $('app').style.filter = ''; $('trip').hidden = $('tripbar').hidden = true; $('trip').innerHTML = '';
  if (mode === 'walk') toast(natural ? 'You are back. The sidewalk has stopped.' : 'You drank some water. Everything is normal again.', 3200);
}
/* sound bends while it lasts */
const tripBend = () => TRIP.k ? 1 + Math.sin(performance.now() / 700) * .07 * TRIP.k : 1;


/* ============================================================
   MUGSHOTS. Get knocked out and you get booked.
   A saved mugshot only keeps numbers, so ADD NEW LINES AT THE END of
   these two lists or old mugshots will change their charges.
   First word says when a charge can come up. any = whenever.
   ============================================================ */
const CHARGES = [
  ['any', 'Loitering with intent to nap'], ['any', 'Assault with a deadly breath'], ['any', 'Impersonating a mailbox'], ['any', 'Aggravated mumbling'], ['any', 'Grand theft sandwich'], ['any', 'Operating a raccoon without a license'],
  ['any', 'Fleeing the scene at a walking pace'], ['any', 'Disturbing the peace, the quiet and one pigeon'], ['any', 'Picking a fight with someone clearly stronger'], ['any', 'Being weird at a bus stop'], ['any', 'Selling the same sock twice'], ['any', 'Failure to dodge'],
  ['any', 'Trespassing in own apartment'], ['any', 'Attempted karate'], ['any', 'Unlicensed screaming'], ['any', 'Breaking and entering and forgetting why'], ['any', 'Smuggling chips into a chip store'], ['any', 'Conspiracy to commit brunch'],
  ['any', 'Getting folded in broad daylight'], ['any', 'Reckless snacking'], ['any', 'Tax evasion (has never had a job)'], ['any', 'Licking the evidence'], ['any', 'Losing an argument to a parking meter'], ['any', 'Third degree bad vibes'],
  ['any', 'Saying "you too" while being arrested'], ['any', 'Possession of a shopping cart, while inside it'], ['any', 'Public napping, second offense'], ['any', 'Falling down in a no falling zone'], ['any', 'Petting a dog that said no'], ['any', 'Felony shoelaces'],
  ['needles', 'Burglary of a shoebox somebody lives in'], ['needles', 'Home invasion (the home was a size 9)'], ['needles', 'Getting beat up by a hermit crab'],
  ['crumb', 'Carbohydrate related violence'], ['crumb', 'Disrespecting a loaf'], ['sock', 'Dry socks in a wet sock zone'], ['sock', 'Getting washed. And folded'], ['bingo', 'Getting beat up by a grandmother'], ['bingo', 'Sitting in Doris\'s seat'], ['hoa', 'Standing on the grass'], ['hoa', 'Unapproved face, section four'],
  ['judge', 'Talking big in front of the whole block'], ['judge', 'Contempt of boss'], ['legend', 'Trying to put a god in a plastic bag'], ['legend', 'Making eye contact with a legend'],
  ['trip', 'Public intoxication with the moon'], ['trip', 'Fist fighting a building that was breathing'], ['mask', 'Robbery with the mask on backwards'], ['trainer', 'Losing to a guy with a job'], ['trainer', 'Fighting a stranger over nothing, badly'], ['wild', 'Harassing wildlife. The wildlife won'], ['wild', 'Getting jumped by something from the weeds']
];
const EXCUSES = ['I was holding it for a pigeon.', 'That is not my face.', 'I would like to speak to a different cop.', 'I was asleep for most of it.', 'Can I keep the picture?', 'You should see the other guy. He is fine.', 'I thought this was the bathroom.', 'My lawyer is a dog.', 'I plead hungry.', 'I tripped. For eleven minutes.', 'Define "stealing".', 'Is this going on the internet?', 'I am actually the victim of everything.', 'I have never seen me before in my life.', 'No further naps.', 'It was like that when I got there.', 'Tell my mom I am at the library.', 'I blinked. Take it again.', 'I do not even go here.', 'He started it. He is a tree, but he started it.', 'I want my one phone call and also a sandwich.', 'Technically I was winning.', 'My good side is at home.', 'I regret nothing. I remember nothing.'];
const HEIGHTS = ['TOO TALL', 'TALL', '6 FT', 'REGULAR', '5 FT', 'SHORT', 'VERY SHORT', 'IS IT SITTING?'];
let DL = { async save({ filename, data }) { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } };
const own = (t, k) => Object.prototype.hasOwnProperty.call(t, k), num = (v, a, b, d = a) => Number.isFinite(+v) && v !== null ? clamp(Math.floor(+v), a, b) : d;
const cleanMug = m => m && own(DEX, m.i) ? { i: +m.i, f: num(m.f, 0, 2), g: m.g ? 1 : 0, c: num(m.c, 0, CHARGES.length - 1), q: num(m.q, 0, EXCUSES.length - 1), w: String(m.w || '').replace(/[^\w .,'&-]/g, '').slice(0, 40), n: num(m.n, 1, 99999, 1), d: num(m.d, 0, Date.now(), 0), b: m.b ? 1 : 0, y: own(GANGS, m.y) || GANGSTYLES.some(s => 'me_' + s.id === m.y) ? m.y : '' } : null;
function book(m, foe, tags, who, bailed) {
  S.busts++; const last = S.mugs.slice(-8).map(x => x.c), all = CHARGES.map((c, i) => i).filter(i => !last.includes(i)), mine = all.filter(i => tags.includes(CHARGES[i][0])), any = all.filter(i => CHARGES[i][0] === 'any');
  const mug = { i: m.id, f: stageOf(m), g: m.gold ? 1 : 0, c: pick(mine.length && Math.random() < .5 ? mine : any), q: rnd(0, EXCUSES.length - 1), w: who, n: S.busts, d: Date.now(), b: bailed ? 1 : 0, y: myWear() }; S.mugs.push(mug); S.mugs = S.mugs.slice(-24); return mug;
}
const picOf = url => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = url; }), svgPic = (svg, w, h) => picOf('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace(/^<svg([^>]*)>/, (a, x) => `<svg${x.replace(/\s(width|height)="[^"]*"/g, '')} width="${w}" height="${h}">`)));
/* draws the whole picture on a canvas, 900 by 1125 */
async function mugPic(m) {
  const W0 = 900, H0 = 1125, c = document.createElement('canvas'), q = c.getContext('2d'); c.width = W0; c.height = H0; const d = DEX[m.i], n = d.evo && m.f ? d.evo[m.f - 1].name : d.name;
  try { await Promise.all([document.fonts.load('400 40px Knewave'), document.fonts.load('800 30px Rubik')]); } catch (e) {}
  const big_ = 640, [you, mon, patch] = await Promise.all([svgPic(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 -14 92 150">${person(lookKey(S.hair, m.y), 0)}</svg>`, 460, 750), d.pic ? picOf(d.pic) : d.legend ? picOf(`legends/${m.i}.webp`) : svgPic(sprite(m.i, { gold: m.g, stage: d.evo ? m.f : 0 }), big_, big_), svgPic(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${R(B(bx(14, 40, 72, 20, 10), '#ffd6a8', '#d6a06a', dots([[44, 46, 2], [56, 46, 2], [44, 54, 2], [56, 54, 2]], '#c98f5c'), 3), 40, 50, 50) + R(B(bx(14, 40, 72, 20, 10), '#ffd6a8', '#d6a06a', dots([[44, 46, 2], [56, 46, 2], [44, 54, 2], [56, 54, 2]], '#c98f5c'), 3), -40, 50, 50)}</svg>`, 200, 200)]);
  const txt = (t, x, y, f, col, al = 'left', max) => { q.font = f; q.fillStyle = col; q.textAlign = al; q.fillText(t, x, y, max); }, wrapT = (t, f, w) => { q.font = f; const out = []; let l = ''; for (const s of t.split(' ')) { if (l && q.measureText(l + ' ' + s).width > w) { out.push(l); l = s; } else l = l ? l + ' ' + s : s; } return [...out, l]; };
  q.fillStyle = '#d6cfbd'; q.fillRect(0, 0, W0, H0); const gr = q.createRadialGradient(450, 380, 80, 450, 420, 760); gr.addColorStop(0, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(60,40,70,.5)'); q.fillStyle = gr; q.fillRect(0, 0, W0, H0);
  for (let i = 0; i < 8; i++) { const y = 74 + i * 88; q.fillStyle = 'rgba(42,24,54,.62)'; q.fillRect(0, y, W0, i % 2 ? 3 : 6); txt(HEIGHTS[i], 20, y - 12, '800 22px Rubik,sans-serif', '#4a3a58'); txt(HEIGHTS[i], W0 - 20, y - 12, '800 22px Rubik,sans-serif', '#4a3a58', 'right'); for (let k = 1; k < 4; k++) { q.fillStyle = 'rgba(42,24,54,.3)'; q.fillRect(0, y + k * 22, 26, 2.5); q.fillRect(W0 - 26, y + k * 22, 26, 2.5); } }
  /* hard flash shadows, then you and whoever got knocked out last */
  const put = (im, x, y, w, h, a = 0) => { if (!im) return; q.save(); q.translate(x + w / 2, y + h / 2); q.rotate(a); q.save(); q.shadowColor = 'rgba(30,14,44,.4)'; q.shadowOffsetX = 26; q.shadowOffsetY = 12; q.shadowBlur = 2; q.drawImage(im, -w / 2, -h / 2, w, h); q.restore(); q.restore(); };
  put(you, 26, 236, 350, 571, -.03); put(mon, d.legend ? 272 : 290, d.legend ? 108 : 130, d.legend ? 625 : 610, d.legend ? 625 : 610, .035); put(patch, 520, d.legend ? 210 : 270, 96, 96); put(patch, 118, 372, 62, 62, .5);
  /* a black eye and no smile. The other guy kept those */
  q.save(); q.translate(201, 470); q.rotate(-.03); q.fillStyle = LOOKS.you.skin; q.beginPath(); q.ellipse(0, 46, 34, 20, 0, 0, 7); q.fill(); q.lineCap = 'round'; q.lineJoin = 'round'; q.strokeStyle = K; q.lineWidth = 7; q.beginPath(); q.moveTo(-22, 54); q.quadraticCurveTo(-11, 38, 0, 48); q.quadraticCurveTo(11, 58, 22, 44); q.stroke();
  q.globalAlpha = .62; q.fillStyle = '#6a2a8a'; q.beginPath(); q.ellipse(41, 6, 31, 27, .2, 0, 7); q.fill(); q.globalAlpha = 1; q.lineWidth = 8; q.beginPath(); q.moveTo(22, 4); q.quadraticCurveTo(41, 14, 60, 0); q.stroke(); q.lineWidth = 7; q.beginPath(); q.moveTo(-56, -24); q.lineTo(-24, -34); q.moveTo(24, -36); q.lineTo(58, -22); q.stroke(); q.restore();
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + m.n, x = 600 + Math.cos(a) * 210, y = 150 + Math.sin(a) * 40; q.save(); q.translate(x, y); q.rotate(a); q.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 10 : 22, b = k * Math.PI / 5; q.lineTo(Math.sin(b) * r, -Math.cos(b) * r); } q.closePath(); q.lineWidth = 7; q.lineJoin = 'round'; q.strokeStyle = K; q.stroke(); q.fillStyle = '#ffcf33'; q.fill(); q.restore(); }
  /* the board */
  q.save(); q.translate(450, 905); q.rotate(-.012); const bw = 844, bh = 372; q.fillStyle = K; q.beginPath(); q.roundRect(-bw / 2 - 7, -bh / 2 - 7, bw + 14, bh + 14, 26); q.fill(); q.fillStyle = '#241b30'; q.beginPath(); q.roundRect(-bw / 2, -bh / 2, bw, bh, 20); q.fill(); q.strokeStyle = 'rgba(255,255,255,.2)'; q.lineWidth = 3; q.beginPath(); q.roundRect(-bw / 2 + 12, -bh / 2 + 12, bw - 24, bh - 24, 14); q.stroke();
  const L0 = -bw / 2 + 36, R0 = bw / 2 - 36, top = -bh / 2; txt('STOOPID CITY LOCKUP', L0, top + 54, '900 25px Rubik,sans-serif', '#b9a8cc'); txt('No. ' + String(m.n).padStart(4, '0'), R0, top + 54, '900 25px Rubik,sans-serif', '#b9a8cc', 'right');
  q.font = '400 58px Knewave,Rubik,sans-serif'; const nw = q.measureText(n).width; txt(n, L0, top + 118, `400 ${Math.min(58, Math.floor(58 * (bw - 72) / nw))}px Knewave,Rubik,sans-serif`, '#fffaf0');
  let cf = 46, lines = wrapT(CHARGES[m.c][1], `400 ${cf}px Knewave,Rubik,sans-serif`, bw - 76); if (lines.length > 1) { cf = 41; lines = wrapT(CHARGES[m.c][1], `400 ${cf}px Knewave,Rubik,sans-serif`, bw - 76); } if (lines.length > 2) { cf = 36; lines = wrapT(CHARGES[m.c][1], `400 ${cf}px Knewave,Rubik,sans-serif`, bw - 76); }
  txt('CHARGE', L0, top + 162, '900 21px Rubik,sans-serif', '#b8f031'); lines.forEach((l, i) => txt(l, L0, top + 208 + i * (cf + 6), `400 ${cf}px Knewave,Rubik,sans-serif`, '#ffcf33')); const y1 = top + 208 + lines.length * (cf + 6);
  txt(`"${EXCUSES[m.q]}"`, L0, y1 - 4, '700 25px Rubik,sans-serif', '#fffaf0', 'left', bw - 72); txt(`Knocked out by ${m.w || 'the street'}`, L0, bh / 2 - 27, '700 21px Rubik,sans-serif', '#b9a8cc', 'left', 520); if (m.d) txt(new Date(m.d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), R0, bh / 2 - 27, '700 21px Rubik,sans-serif', '#b9a8cc', 'right'); q.restore();
  /* fingers holding the board */
  const hand = LOOKS.you.skin; for (const x of [96, 118, 140, 762, 784, 806]) { q.fillStyle = K; q.beginPath(); q.roundRect(x - 13, 688, 26, 52, 13); q.fill(); q.fillStyle = hand; q.beginPath(); q.roundRect(x - 8, 693, 16, 42, 8); q.fill(); }
  /* stamp */
  q.save(); q.translate(m.b ? 676 : 704, 640); q.rotate(m.b ? -.13 : -.2); const st = m.b ? 'BAILED OUT' : 'BUSTED', sc = m.b ? '#2f9a4a' : '#e0302a'; q.font = '400 64px Knewave,Rubik,sans-serif'; const sw = q.measureText(st).width + 48; q.fillStyle = 'rgba(255,250,240,.86)'; q.strokeStyle = sc; q.lineWidth = 8; q.beginPath(); q.roundRect(-sw / 2, -50, sw, 92, 14); q.fill(); q.stroke(); txt(st, 0, 20, '400 64px Knewave,Rubik,sans-serif', sc, 'center'); q.restore();
  q.save(); q.font = '400 62px Knewave,Rubik,sans-serif'; q.textAlign = 'center'; q.lineJoin = 'round'; q.lineWidth = 16; q.strokeStyle = K; q.strokeText('STOOPIDS', 450, 72); q.fillStyle = '#b8f031'; q.fillText('STOOPIDS', 450, 72); q.restore(); return c;
}
async function showMug(m, title = 'Busted', back = 'Walk it off') {
  let c = null, src = ''; try { c = await mugPic(m); src = c.toDataURL('image/jpeg', .92); } catch (e) {} if (!c) return;
  const name = `stoopids-mugshot-${m.n}.jpg`, blob = src && new Blob([Uint8Array.from(atob(src.split(',')[1]), x => x.charCodeAt(0))], { type: 'image/jpeg' }); let file = null, can = false; try { file = new File([blob], name, { type: 'image/jpeg' }); can = !!navigator.canShare?.({ files: [file] }); } catch (e) {}
  return sheet(title, `<div id="mug"></div><div class="mugb">${DL && blob ? '<button id="mugS" class="sun">Save picture</button>' : ''}${can ? '<button id="mugH">Send it</button>' : ''}</div><p class="note" id="mugN">${src ? 'Press and hold the picture to save it or send it to somebody.' : 'Take a screenshot to send it to somebody.'}</p>`, b => {
    const el0 = src ? Object.assign(new Image(), { src, alt: `Mugshot. Charge: ${CHARGES[m.c][1]}` }) : c; $('mug').append(el0); const say2 = t => $('mugN') && ($('mugN').textContent = t);
    if ($('mugS')) $('mugS').onclick = async () => { sfx.tap(); try { await DL.save({ filename: name, data: blob }); say2('Saved. Your family will be so proud.'); } catch (e) { say2('That did not save. Press and hold the picture instead.'); } };
    if ($('mugH')) $('mugH').onclick = async () => { sfx.tap(); try { await navigator.share({ files: [file], text: `I got knocked out in Stoopids. Charge: ${CHARGES[m.c][1]}.` }); } catch (e) { if (e.name !== 'AbortError') say2('Sending is blocked here. Press and hold the picture instead.'); } };
  }, back);
}
/* two camera flashes, or one soft one for anybody who asked for less motion */
async function busted(m) {
  if (self.FAST) return; const f = $('flash'); for (let i = 0; i < 2; i++) { beep(2400, .05, 'square', .05); beep(900, .12, 'triangle', .05, .06, 200); await f.animate([{ opacity: 0, background: '#fff' }, { opacity: calm ? .35 : .9, background: '#fff', offset: .2 }, { opacity: 0, background: '#fff' }], { duration: 520 }).finished; if (calm) break; await wait(260); }
  await showMug(m);
}
async function mugWall() {
  for (;;) { let go2 = null; await sheet('Your mugshots', S.mugs.length ? `<p class="note">Arrested ${S.busts} time${S.busts === 1 ? '' : 's'}. ${S.busts > S.mugs.length ? `These are the last ${S.mugs.length}.` : 'Tap one to see it up close.'}</p><div class="mugs"></div>` : '<p>Clean record. For now.</p><p class="note" style="margin-top:8px">Get your whole squad knocked out and you get booked.</p>', async (b, close) => { const box = b.querySelector('.mugs'); if (!box) return; const list = S.mugs.slice().reverse(), bs = list.map(m => { const x = document.createElement('button'); x.textContent = CHARGES[m.c][1]; x.onclick = () => { sfx.tap(); go2 = m; close(); }; box.append(x); return x; }); for (let i = 0; i < list.length; i++) { if (!box.isConnected) return; try { const c = await mugPic(list[i]), t = document.createElement('canvas'); t.width = 360; t.height = 450; const q = t.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, 360, 450); bs[i].prepend(t); c.width = c.height = 0; } catch (e) {} } });
    if (!go2) return; await showMug(go2, 'Mugshot', 'Back'); }
}

/* ============================================================  OVERWORLD  ============================================================ */
const cv = $('world'), g = cv.getContext('2d'); let T = 48, dpr = 1, vw = 0, vh = 0; const SPR = {}, chunks = new Map(), RES = 112, CW = 8, CH = 8;
const raster = (key, svg, w, h, res = RES) => new Promise(r => { const im = new Image(), cw = Math.round(w * res), ch = Math.round(h * res); im.onload = () => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; c.getContext('2d').drawImage(im, 0, 0, cw, ch); SPR[key] = { c, w, h }; r(); }; im.onerror = r; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
const wrap = (s, w, h, x = 0, y = 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w * 100} ${h * 100}" width="${w * RES}" height="${h * RES}">${s}</svg>`;
const pend = {}; const rasterFile = (key, url, w, h) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = w * RES; c.height = h * RES; const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(im, 0, 0, c.width, c.height); SPR[key] = { c, w, h }; }; im.onerror = () => { pend[key] = 0; }; im.src = url; };
const lazy = (key, f) => { if (SPR[key]) return SPR[key]; if (!pend[key]) { pend[key] = 1; f(key); } return null; };
const critSpr = m => DEX[m.id].pic ? lazy('pic' + m.id, k => rasterFile(k, DEX[m.id].pic, 3, 3)) : DEX[m.id].legend ? lazy('dr' + m.id, k => rasterFile(k, `legends/${m.id}.webp`, 4, 4)) : lazy(`cr${m.id}${DEX[m.id].evo ? stageOf(m) : 0}${m.gold ? 'g' : ''}${m.v || ''}`, k => raster(k, sprite(m.id, { gold: m.gold, v: m.v, stage: DEX[m.id].evo ? stageOf(m) : 0 }), 1.15, 1.15));
/* what you look like: gang colors on the hoodie, haircut on top */
/* the clothes from the tower. Once you change anything in a mirror, S.look is what you have on and all of it is drawn by wear() */
const dressMe = (l, h = S.hair, w = myWear()) => dressed(l, h, LOOKS['you_' + w] || LOOKS.you);
function lookKey(h, wear, l = S.look) { if (l) { const k = 'you_fit' + PARTS.concat('skin', 'face', 'hair', 'hc').map(q => l[q]).join('.') + '_' + (h || 0) + (wear || ''); LOOKS[k] ||= { fit: dressMe(l, h, wear) }; return k; } const b = wear && LOOKS['you_' + wear] ? 'you_' + wear : 'you'; if (!h || !HAIRS[h]) return b; const k = b + '_h' + h; if (!LOOKS[k]) { const q = HAIRS[h]; LOOKS[k] = { ...LOOKS[b], hat: q.hat, hatc: q.hatc || LOOKS[b].hatc, x: q.x }; } return k; }
/* whose colors you have on: your own gang's, one you took over, or nobody's */
const myWear = () => S.wear === 'me' ? S.gang ? 'me_' + gangStyle(S.gang.s).id : '' : S.wear && owns(S.wear) ? S.wear : '';
const meKey = () => lookKey(S.hair, myWear()), warmMe = async () => { const k = meKey(), c = S.crown ? 'c' : ''; /* draw every side first so you never blink out, then forget the last outfit */ await Promise.all([0, 1, 2, 3].flatMap(d => [0, 1].map(f => { const q = `p${k}${d}${f}${c}`; if (SPR[q]) return 0; pend[q] = 1; return raster(q, wrap(person(k, d, f, S.crown), 1, 1.55, 0, -21), 1, 1.55); }))); for (const q in SPR) if (q.startsWith('pyou_fit') && !q.startsWith('p' + k)) { delete SPR[q]; delete pend[q]; } for (const q in LOOKS) if (q.startsWith('you_fit') && q !== k) delete LOOKS[q]; };
const manSpr = (lk, d, f, cr) => lazy(`p${lk}${d}${f}${cr ? 'c' : ''}`, k => raster(k, wrap(person(lk, d, f, cr), 1, 1.55, 0, -21), 1, 1.55));
/* sprays your gang's name on the ground: on your own block, and on every turf you take */
async function paintGang() {
  if (!S.gang) { delete SPR.tag_mine; chunks.clear(); return; }
  await raster('tag_mine', gangArt(S.gang.n, S.gang.s, 1).replace('<svg ', '<svg width="300" height="200" '), 3, 2); chunks.clear();
}
async function loadArt() {
  const jobs = []; for (const k in ART) { const [w, h, f] = ART[k]; if (k === 'tent') for (const j in JUDGES) jobs.push(raster('tent' + JUDGES[j].c, wrap(f(JUDGES[j].c), w, h), w, h)); else if (k === 'house') for (const c of ['#b0563c', '#8a6a9c', '#5a8a8a']) jobs.push(raster('house' + c, wrap(f(c), w, h), w, h)); else jobs.push(raster(k, wrap(f(), w, h), w, h)); }
  for (let d = 0; d < 4; d++) for (const f of [0, 1]) jobs.push(raster(`pyou${d}${f}`, wrap(person('you', d, f), 1, 1.55, 0, -21), 1, 1.55)); await Promise.all(jobs);
}
function size() { const r = $('view').getBoundingClientRect(); vw = r.width; vh = r.height; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = vw * dpr; cv.height = vh * dpr; const t = clamp(Math.round(Math.min(vw / 8.6, vh / 8)), 40, 76); if (t !== T || !chunks.size) { T = t; chunks.clear(); } }
new ResizeObserver(size).observe($('view'));
/* ground is painted once per 8x8 block and reused */
function chunk(cx, cy) {
  const key = cx + ',' + cy; let c = chunks.get(key); if (c) { chunks.delete(key); chunks.set(key, c); return c; }
  const s = T * dpr; c = document.createElement('canvas'); c.width = c.height = CW * s; const q = c.getContext('2d'); q.translate(-cx * CW * s, -cy * CH * s); const X0 = cx * CW - 1, Y0 = cy * CH - 1, X1 = X0 + CW + 2, Y1 = Y0 + CH + 2;
  const each = f => { for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if (x >= 0 && y >= 0 && x < W && y < H) f(x, y, at(x, y), zoneAt(x, y).pal); };
  const cell = (x, y, is, gx, gy) => { const n = is(x, y - 1), e = is(x + 1, y), b = is(x, y + 1), w = is(x - 1, y), r = s * .42, i = gx, L0 = x * s + (w ? 0 : i), R0 = (x + 1) * s - (e ? 0 : i), T0 = y * s + (n ? 0 : i), B0 = (y + 1) * s - (b ? 0 : i) + (b ? 0 : gy); q.beginPath(); q.roundRect(L0 - .5, T0 - .5, R0 - L0 + 1, B0 - T0 + 1, [!n && !w ? r : 0, !n && !e ? r : 0, !b && !e ? r : 0, !b && !w ? r : 0]); q.fill(); };
  each((x, y, t, p) => { q.fillStyle = p.g; q.fillRect(x * s, y * s, s + 1, s + 1); });
  each((x, y, t, p) => { if (noise(x / 2.2, y / 2.2, 60) > .52) { q.fillStyle = p.g2; q.beginPath(); q.arc((x + .5) * s, (y + .5) * s, s * .78, 0, 7); q.fill(); } });
  each((x, y, t, p) => { if ((t === GROUND || t === FLOWER) && !zoneAt(x, y).pave) for (let i = 0; i < 2; i++) if (hash(x, y, 20 + i) < .45) { const a = (x + .15 + hash(x, y, 30 + i) * .7) * s, b = (y + .25 + hash(x, y, 40 + i) * .6) * s, u = s * .07; q.strokeStyle = mix(p.g2, '#2a1836', .22); q.lineWidth = s * .035; q.lineCap = 'round'; q.beginPath(); q.moveTo(a - u, b - u); q.lineTo(a, b); q.lineTo(a, b - u * 1.7); q.moveTo(a, b); q.lineTo(a + u, b - u); q.stroke(); } });
  const isP = (x, y) => { const t = at(x, y); return t === PATH || t === GATE; }, isW = (x, y) => at(x, y) === WATER;
  each((x, y, t, p) => { if (isP(x, y)) { q.fillStyle = p.pe; cell(x, y, isP, 0, s * .06); } });
  each((x, y, t, p) => { if (isP(x, y)) { q.fillStyle = p.p; cell(x, y, isP, s * .05, 0); if (hash(x, y, 50) < .3) { q.fillStyle = p.pe; q.globalAlpha = .55; q.beginPath(); q.ellipse((x + .3 + hash(x, y, 51) * .4) * s, (y + .3 + hash(x, y, 52) * .4) * s, s * .07, s * .045, 0, 0, 7); q.fill(); q.globalAlpha = 1; } } });
  /* sidewalk seams, and a dashed line down the middle of wide roads */
  each((x, y, t, p) => { if ((t === GROUND || t === FLOWER) && zoneAt(x, y).pave) { q.strokeStyle = mix(p.g2, '#2a1836', .16); q.lineWidth = s * .03; q.beginPath(); q.moveTo(x * s, y * s); q.lineTo((x + 1) * s, y * s); q.moveTo(x * s, y * s); q.lineTo(x * s, (y + 1) * s); q.stroke(); } if (isP(x, y) && zoneAt(x, y).pave) { q.fillStyle = '#ffe9a0'; if (isP(x, y - 1) && !isP(x, y - 2) && !isP(x, y + 1) && isP(x + 1, y) && isP(x - 1, y)) q.fillRect((x + .25) * s, (y - .035) * s, s * .5, s * .07); else if (isP(x - 1, y) && !isP(x - 2, y) && !isP(x + 1, y) && isP(x, y + 1) && isP(x, y - 1)) q.fillRect((x - .035) * s, (y + .25) * s, s * .07, s * .5); } });
  /* round off corners that poke into the road */
  each((x, y, t, p) => { if (isP(x, y) || t === WATER) return; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (isP(x + a, y) && isP(x, y + b)) { const X = (x + (a > 0)) * s, Y = (y + (b > 0)) * s, r = s * .42; const w = (r, c, d) => { q.fillStyle = c; q.beginPath(); q.moveTo(X + a * d, Y + b * d); q.lineTo(X - a * r, Y + b * d); q.lineTo(X - a * r, Y); q.quadraticCurveTo(X, Y, X, Y - b * r); q.lineTo(X + a * d, Y - b * r); q.fill(); }; w(r + s * .06, p.pe, 1); w(r, p.p, s * .08); } });
  each((x, y, t, p) => { if (t === WATER) { q.fillStyle = mix(p.g2, '#2a1836', .45); cell(x, y, isW, -s * .05, 0); } });
  each((x, y, t, p) => { if (t === WATER) { q.fillStyle = p.w; cell(x, y, (a, b) => isW(a, b), s * .03, 0); if (isW(x, y - 1) || hash(x, y, 54) < .5) { q.strokeStyle = '#ffffff99'; q.lineWidth = s * .045; q.lineCap = 'round'; const a = (x + .2 + hash(x, y, 53) * .3) * s, b = (y + .5) * s; if (hash(x, y, 55) < .6) { q.beginPath(); q.moveTo(a, b); q.quadraticCurveTo(a + s * .12, b - s * .1, a + s * .24, b); q.quadraticCurveTo(a + s * .34, b + s * .08, a + s * .42, b); q.stroke(); } } } });
  /* spray paint. Turf you took over gets your tag instead */
  for (const t of TAGSPOTS) if (t.x < X1 && t.x + 3 > X0 && t.y < Y1 && t.y + 2 > Y0) { const mine = S.gang && SPR.tag_mine, a = t.gang === 'me' ? mine : owns(t.gang) ? mine || SPR.tag_you : SPR['tag_' + t.gang]; if (a) q.drawImage(a.c, t.x * s, t.y * s, 3 * s, 2 * s); }
  each((x, y, t) => { const k = t === CROP ? 'crop_' + zoneAt(x, y).id : t === FLOWER ? 'flower' : 0; if (k && SPR[k]) { const f = t === FLOWER && hash(x, y, 8) < .5; q.save(); q.translate(x * s + (f ? s : 0), y * s); if (f) q.scale(-1, 1); q.drawImage(SPR[k].c, 0, 0, s, s); q.restore(); } });
  chunks.set(key, c); if (chunks.size > 24) chunks.delete(chunks.keys().next().value); return c;
}
const rows = [...Array(H)].map(() => []); for (const o of objs) rows[o.y].push(o);
const D4 = [[0, 1], [0, -1], [-1, 0], [1, 0]], P = { t: 1, fx: 0, fy: 0, tail: null, tf: null, step: 0 };
let held = -1, path = [], last = 0, bumpT = 0, busy = false;
const npcAt = (x, y) => npcs.find(n => (n.kind === 'legend' ? Math.abs(n.x - x) < 2 && (y === n.y || y === n.y - 1) && legendIn(n.zone) : n.x === x && n.y === y) && !(n.kind === 'gate' && isOpen(n.to)) && !(n.off && n.off()));
const doorAt = (x, y) => { const b = DOORS[x + ',' + y]; return b ? { kind: 'door', x, y, b } : null; };
/* tapping anywhere on a building means its door */
/* the counter is three tiles wide, and all of it is the store */
const standAt = (x, y, up = 0) => npcs.find(n => n.kind === 'stand' && Math.abs(n.x - x) < 2 && y <= n.y && y >= n.y - up);
const shopAt = (x, y) => { const s = standAt(x, y, 2); if (s && at(x, y) !== PATH) return s; for (const k in DOORS) { const b = DOORS[k], [dx, dy] = k.split(',').map(Number), l = dx - b.exteriorDoorPos.x + b.facade[0]; if (x >= l && x < l + b.facade[1] && y <= dy && y > dy - 4 && at(x, y) !== PATH) return { x: dx, y: dy }; } return null; };
/* with Granny Smoke's flippers on, water is just a slower street */
const swims = () => S.bag.flippers > 0, wet = (x, y) => at(x, y) === WATER;
const canGo = (x, y) => { const t = at(x, y); return t !== WALL && (t !== WATER || swims()) && t !== SOLID && t !== DOOR && !npcAt(x, y); };
function go(x, y, d = 0) { ROOMS.out(); S.x = P.fx = x; S.y = P.fy = y; S.dir = d; P.t = 1; path = []; P.tail = { x, y, fx: x, fy: y, f: false }; }
function tryMove(d) { S.dir = d; const x = S.x + D4[d][0], y = S.y + D4[d][1]; if (doorAt(x, y)) { held = -1; path = []; return interact(); } if (!canGo(x, y)) { path = []; if (performance.now() - bumpT > 420) { bumpT = performance.now(); sfx.bump(); if (wet(x, y) && S.party.length && performance.now() - (P.wetT || -1e9) > 20000) { P.wetT = performance.now(); toast(S.ribbons.length >= 3 ? 'You cannot swim in those shoes. Granny Smoke might have something.' : 'Something moved in there. You cannot swim in those shoes.', 3200); } const n = npcAt(x, y); if (n && (n.kind === 'gate' || n.kind === 'stand')) { held = -1; interact(); } } return; } const tl = P.tail; tl.fx = tl.x; tl.fy = tl.y; tl.x = S.x; tl.y = S.y; if (tl.x !== tl.fx) tl.f = tl.x > tl.fx; P.fx = S.x; P.fy = S.y; S.x = x; S.y = y; P.t = 0; P.step ^= 1; }
async function arrive() {
  const z = zoneAt(S.x, S.y); if (P.zone !== z.id) { P.zone = z.id; if (!S.visited[z.id]) { S.visited[z.id] = 1; toast('New area: ' + z.n, 2400); } if (z.gang && S.party.length) toast(owns(z.gang) ? `${z.n}. Your turf.` : `${z.n}. This is ${GANGS[z.gang].n.replace('The', 'the')}' turf. Watch your back.`.replace("H.O.A.' turf", 'H.O.A. turf').replace("Mob' turf", 'Mob turf'), 3000); goal(); if (S.party.length && legendIn(z.id)) setTimeout(() => { sfx.rumble(); toast('The ground is shaking. Something big lives here.', 3200); }, S.visited[z.id] ? 700 : 2600); }
  const s = sacks.find(s => s.x === S.x && s.y === S.y && !S.got[s.key]); if (s?.item === 'flashlight') { S.got.flashlight = 1; return guard(() => ROOMS.SW.gotKey('flashlight', 'Flashlight', 'Somebody threw out a perfectly good flashlight. It turns on. It was already on.', 'Now step on a manhole cover. Every part of the city has one. You can climb down into the sewers and see where you come out.')); }
  if (s) { S.got[s.key] = 1; const n = ITEMS[s.item].ball ? 3 : 1; S.bag[s.item] = (S.bag[s.item] || 0) + n; sfx.item(); toast(`Found ${n > 1 ? n + ' ' + ITEMS[s.item].n.toLowerCase() + 's' : ITEMS[s.item].n.toLowerCase()}!`); }
  if (!S.party.length) return;
  if (!S.beat.Bfitsee && Math.hypot(TOWER_XY[0] + 2 - S.x, TOWER_XY[1] + 1 - S.y) < 5) return guard(lookUp);
  for (const n of npcs) if (n.cool && Math.abs(n.x - S.x) + Math.abs(n.y - S.y) > 5) n.cool = 0;
  if (TRIP.k && TRIP.shiny && alive().length) { const q = TRIP.shiny.find(q => q.x === S.x && q.y === S.y); if (q) return guard(() => shinyFight(q)); }
  if (!S.low) for (const n of npcs) if (n.kind === 'trainer' && !n.cool && !S.beat[n.key]) for (let i = 1; i < 4; i++) { const x = n.x + D4[n.dir][0] * i, y = n.y + D4[n.dir][1] * i; if (x === S.x && y === S.y) { if (alive().length) return guard(() => fightTrainer(n, true)); } if (!canGo(x, y)) break; }
  { const w = ROOMS.walked(); if (w) return guard(w); }
  { const z = manholeAt(S.x, S.y); if (z) { const run = () => guard(() => ROOMS.SW.lid(z)); if (S.bag.flashlight || performance.now() - (P.lidT || -1e9) > 20000) { P.lidT = performance.now(); return run(); } } }
  const pt = PATCH[S.y * W + S.x]; if (pt && pt !== P.patch) { P.patch = pt; const l = PATCHES[pt].map(w => S.seen[w[0]] ? DEX[w[0]].name : '???'); if ($('toast').textContent.indexOf('shaking') < 0 || !$('toast').classList.contains('on')) toast('Tracks: ' + l.join(', '), 2200); }
  if (S.low > 0 && !--S.low) toast('That wore off. People recognize you again.', 2800);
  if (S.glit > 0 && !--S.glit) toast('The glitter finally came off. Most of it. It never all comes off.', 2800);
  P.quiet = (P.quiet || 0) + 1; if (z.gang && !owns(z.gang) && !S.low && P.quiet > 45 && at(S.x, S.y) !== CROP && !wet(S.x, S.y) && Math.random() < .035 && alive().length) return guard(() => jumped(z));
  if (wet(S.x, S.y)) {
    if (!wet(P.fx, P.fy)) { splash(S.x, S.y); if (!P.swam) { P.swam = 1; toast(S.ride ? S.ride === 2 ? 'You pushed the dirt bike in. It is never going to be the same. Something down there is looking at you.' : 'You carried the scooter in. Something down there is looking at you.' : 'You are swimming. Something down there is looking at you.', 3000); } }
    if (!S.low && WATERS[z.id] && Math.random() < .12 && alive().length) return guard(swimFight);
  }
  if (!S.low && at(S.x, S.y) === CROP && Math.random() < .13 && alive().length) return guard(wildFight);
  if (Math.random() < .04) save();
}
async function guard(f) { if (busy) return; busy = true; held = nudge = -1; path = []; const r = rank(); try { await f(); if (rank() > r) await rankUp(r); gifts(); } finally { busy = false; if (S.party.length) goal(); } }
/* passed a step: somebody leaves you something small. Losing cred and winning it back never pays twice */
function gifts() {
  const n = stepOf(S.cred); if (!(n > S.step)) return; const got = {}, L = RANKS[rankOf(S.cred)].gifts || RANKS[1].gifts;
  for (let i = S.step + 1; i <= n && i <= S.step + 4; i++) { const k = L[i % L.length]; give(k); got[k] = (got[k] || 0) + 1; }
  S.step = n; save(); sfx.item(); const what = Object.entries(got).map(([k, q]) => `${q} ${ITEMS[k].n}`).join(', ');
  toast(`${big(S.cred)} street cred. ${pick(['Somebody left this on your stoop', 'A kid ran up and handed you this', 'The corner store guy slipped you this', 'Somebody\'s aunt wanted you to have this'])}: ${what}.`, 3400);
}
async function rankUp(from) {
  sfx.catch(); goal(); save(true); const r = rank();
  await sheet('You moved up', `<div class="credup"><small>Your name on the street</small><b>${RANKS[r].n}</b><small>${big(S.cred)} street cred</small></div><h3 class="sec">What that gets you</h3>` + RANKS.slice(from + 1, r + 1).map(q => `<p>${q.perk}</p>`).join('') + (r < 7 ? '<p class="note" style="margin-top:12px">Wild ones are more likely to join you after a Flex now, too.</p>' : '') + (RANKS[r + 1] ? `<p class="note">Next up: ${RANKS[r + 1].n}, at ${big(RANKS[r + 1].at)}.</p>` : ''), 0, 'Nice');
}
/* people size you up before they fight you */
const SIZEUP = [['Who are you supposed to be?', 'Never seen you before. That is not a compliment.'], ['Wait, are you somebody\'s cousin?', 'I think I know your cousin.'], ['Oh, it is you. I heard a little something.', 'You are the one going through the garbage.'], ['Yo. It is really you. Okay. Be cool.', 'My little brother has a drawing of you.'], ['I do not want problems. I mean, I do. But respectfully.', 'It is an honor to do this to you.'], ['My mother told me never to fight you. Here we are.', 'Everybody is watching, right? Okay. Okay.'], ['I thought you were made up.', 'They tell kids about you.'], ['You look taller on the wall.', 'I walk past your face every morning. It is a LOT.'], ['They mentioned you on the news. Not by name. I knew.', 'My landlord uses you as a reason.'], ['There is a sign in the park about you. I read it. You did ALL of that?', 'I am going to lose. I just want to say I was here.']];
/* Shiny ones. On acid some patches of weeds hide one for sure, and if you are close
   its tracks light up in rainbow. When the trip ends they are gone. */
const wildIn = (x, y) => { const wl = PATCHES[PATCH[y * W + x]] || zoneAt(x, y).wild; let r = Math.random() * wl.reduce((a, w) => a + w[1], 0); for (const [i, w] of wl) if ((r -= w) < 0) return i; return wl[0][0]; };
function hideShiny() {
  const spots = {}; for (let i = 0; i < PATCH.length; i++) if (PATCH[i] && self.REACH.has(i) && at(i % W, i / W | 0) === CROP) (spots[PATCH[i]] ||= []).push(i);
  return Object.values(spots).filter(l => l.length > 1 && Math.random() < SHINY.patch).map(l => { const i = pick(l), x = i % W, y = i / W | 0; return { x, y, id: wildIn(x, y), trail: tracksTo(x, y) }; }).filter(q => q.trail.length > 3);
}
const shinyRate = () => SHINY.normal * (rank() >= 9 ? 1.5 : 1), shinyMul = () => (S.bag.sock ? 2 : 1) * (S.glit > 0 ? 3 : 1);
const SHINY = { patch: .15, trip: .08, normal: .02, near: 9 };
/* walk outward from its hiding spot to the street, then turn the walk around so the prints lead in */
function tracksTo(x, y) {
  const key = (a, b) => b * W + a, from = new Map([[key(x, y), null]]), q = [[x, y, 0]]; let end = null;
  while (q.length) { const [a, b, n] = q.shift(); end = [a, b]; if (n >= 11 || n >= 6 && at(a, b) === PATH) break; for (const [dx, dy] of D4.slice().sort(() => Math.random() - .5)) { const X = a + dx, Y = b + dy; if (!from.has(key(X, Y)) && canGo(X, Y) && !wet(X, Y)) { from.set(key(X, Y), [a, b]); q.push([X, Y, n + 1]); } } }
  const out = []; let c = end; while (c) { const nx = from.get(key(...c)); out.push({ x: c[0], y: c[1], a: nx ? Math.atan2(nx[1] - c[1], nx[0] - c[0]) : out.length ? out[out.length - 1].a : 0 }); c = nx; } return out;
}
const paw = (x, y, a, r, fat = 0) => { g.save(); g.translate(x, y); g.rotate(a); for (const [px, py, k] of [[-.3, 0, .6], [.4, -.78, .26], [.86, -.3, .29], [.86, .3, .29], [.4, .78, .26]]) { g.beginPath(); g.arc(px * r, py * r, k * r + fat, 0, 7); g.fill(); } g.restore(); };
function drawTracks(now, ox, oy, px, py) {
  if (!TRIP.k || !TRIP.shiny) return; const t = calm ? 0 : now;
  for (const q of TRIP.shiny) {
    const d = Math.min(...q.trail.map(p => Math.hypot(p.x - px, p.y - py))), show = clamp((SHINY.near - d) / 3, 0, 1) * Math.min(1, TRIP.k * 2); if (!show) continue;
    if (!q.told && mode === 'walk') { q.told = 1; TRIP.say = TRIP.len - (TRIP.end - Date.now()); $('tripM').textContent = 'Something SHINY is close. Follow the rainbow tracks!'; sfx.catch(); }
    q.trail.forEach((p, i) => { if (i === q.trail.length - 1) return; const side = i % 2 ? 1 : -1, X = (p.x + .5) * T - ox - Math.sin(p.a) * side * T * .13, Y = (p.y + .62) * T - oy + Math.cos(p.a) * side * T * .13, h = (i * 32 + 360 - t / 9 % 360) % 360, beat = .7 + .3 * Math.sin(t / 170 - i * .9), R0 = T * (.62 + .18 * beat), gr = g.createRadialGradient(X, Y, 0, X, Y, R0);
      gr.addColorStop(0, `hsla(${h},100%,62%,${.85 * beat * show})`); gr.addColorStop(1, `hsla(${h},100%,60%,0)`); g.fillStyle = gr; g.fillRect(X - R0, Y - R0, R0 * 2, R0 * 2); g.globalAlpha = show; g.fillStyle = K; paw(X, Y, p.a, T * .27, T * .055); g.fillStyle = `hsl(${h},100%,${70 + 14 * beat}%)`; paw(X, Y, p.a, T * .27); g.globalAlpha = 1; });
    /* the hiding spot itself */
    const X = (q.x + .5) * T - ox, Y = (q.y + .5) * T - oy, R0 = T * (1.05 + .12 * Math.sin(t / 240)), gr = g.createRadialGradient(X, Y, 0, X, Y, R0); [0, .35, .6, .8].forEach((s, i) => gr.addColorStop(s, `hsla(${(i * 80 + t / 7) % 360},100%,65%,${(.95 - i * .22) * show})`)); gr.addColorStop(1, 'hsla(0,100%,60%,0)'); g.fillStyle = gr; g.fillRect(X - R0, Y - R0, R0 * 2, R0 * 2);
    g.globalAlpha = show; for (let i = 0; i < 4; i++) { const a = t / 600 + i * 1.571; glint(X + Math.cos(a) * T * .42, Y + Math.sin(a) * T * .34, T * (.13 + .06 * Math.sin(t / 150 + i * 2))); } g.globalAlpha = 1;
  }
}
async function shinyFight(q) { TRIP.shiny.splice(TRIP.shiny.indexOf(q), 1); sfx.catch(); toast('You found it!'); await wait(500); await battle({ foes: [make(q.id, rnd(...zoneAt(q.x, q.y).lv), { gold: 1 })] }); }
/* ---------- gangs ---------- */
const owns = g => !!S.beat['T' + g], tamed = n => !!S.beat[n.key] || owns(n.gang), turfs = () => Object.keys(GANGS).filter(owns).length, crewLeft = g => CREW.filter(n => n.gang === g && n.turf && !S.beat[n.key]).length;
const goHome = n => { n.x = n.fx = n.hx; n.y = n.fy = n.hy; n.t = 1; n.chase = 0; };
const chill = ms => { const t = performance.now() + ms; for (const n of CREW) { n.rest = t; if (n.chase) goHome(n); } };
/* first step of the shortest way from a gang member to a tile, or -1 */
function toward(n, tx, ty) {
  const k = (x, y) => y * W + x, from = new Map([[k(n.x, n.y), null]]), q = [[n.x, n.y]]; while (q.length && from.size < 170) { const [x, y] = q.shift(); if (Math.abs(x - tx) + Math.abs(y - ty) === 1 || x === tx && y === ty) { let c = [x, y], d = -1; while (from.get(k(...c))) { const f = from.get(k(...c)); d = f[2]; c = [f[0], f[1]]; } return d; } for (let d = 0; d < 4; d++) { const X = x + D4[d][0], Y = y + D4[d][1]; if (!from.has(k(X, Y)) && gangCan(n, X, Y)) { from.set(k(X, Y), [x, y, d]); q.push([X, Y]); } } } return -1;
}
const gangCan = (n, x, y) => [GROUND, PATH, CROP, FLOWER].includes(at(x, y)) && zoneAt(x, y).id === n.zone && !(x === S.x && y === S.y) && !(P.t < 1 && x === P.fx && y === P.fy) && !npcAt(x, y);
const gangGo = (n, d) => { n.dir = d; const x = n.x + D4[d][0], y = n.y + D4[d][1]; if (!gangCan(n, x, y)) return false; n.fx = n.x; n.fy = n.y; n.x = x; n.y = y; n.t = 0; n.step ^= 1; return true; };
/* they wander near their spot until they notice you, then they run up on you */
function gangStep(now, dt) {
  for (const n of CREW) {
    const far = Math.abs(n.x - S.x) + Math.abs(n.y - S.y); if (far > 24) { if (n.chase || n.x !== n.hx || n.y !== n.hy) goHome(n); continue; }
    if (n.t < 1) { n.t = Math.min(1, n.t + dt / (n.chase ? 205 : 430)); if (n.t < 1) continue; }
    if (mode !== 'walk' || busy || tamed(n)) continue;
    const want = S.party.length && !S.low && now > (n.rest || 0) && zoneAt(S.x, S.y).id === n.zone && alive().length;
    if (!n.chase) {
      if (want && far <= 5 && (far < 2 || toward(n, S.x, S.y) >= 0)) { n.chase = now; n.shout = pick(GANGS[n.gang].shout); const dx = S.x - n.x, dy = S.y - n.y; n.dir = Math.abs(dx) > Math.abs(dy) ? dx < 0 ? 2 : 3 : dy < 0 ? 1 : 0; sfx.start(); continue; }
      if (now > (n.next || 0)) { n.next = now + 700 + Math.random() * 1900; const away = Math.abs(n.x - n.hx) + Math.abs(n.y - n.hy) > 3, d = away ? toward(n, n.hx, n.hy) : rnd(0, 3); if (d >= 0) { const x = n.x + D4[d][0], y = n.y + D4[d][1]; if (away || Math.abs(x - n.hx) + Math.abs(y - n.hy) <= 3) gangGo(n, d); else n.dir = d; } }
      continue;
    }
    if (!want || far > 9) { n.chase = 0; n.rest = now + 5000; continue; }
    if (now - n.chase < 620) continue;
    if (far === 1) { if (P.t < 1) continue; const dx = S.x - n.x; n.dir = dx ? dx < 0 ? 2 : 3 : S.y < n.y ? 1 : 0; S.dir = [1, 0, 3, 2][n.dir]; guard(() => fightGang(n)); return; }
    const d = toward(n, S.x, S.y); if (d < 0) { n.chase = 0; n.rest = now + 5000; } else gangGo(n, d);
  }
}
function drawGang(n, now, ox, oy, L1, man, crop) {
  const x = ease(n.fx, n.x, n.t), y = ease(n.fy, n.y, n.t), mv = n.t < 1, spr = manSpr(n.look, n.dir, mv && n.step && n.t < .7 ? 1 : 0), c = GANGS[n.gang].c;
  L1.push([y, () => {
    man(spr, x, y, mv ? Math.abs(Math.sin(n.t * Math.PI)) * T * .06 : Math.sin(now / 500 + n.hx) * 1); crop(n.x, n.y); if (mv) crop(n.fx, n.fy); if (tamed(n)) return; const X = (x + .5) * T - ox, Y = (y - .8) * T - oy;
    if (n.chase && now - n.chase < 1500) { g.font = `400 ${Math.round(T * .36)}px Knewave,Rubik,sans-serif`; g.textAlign = 'center'; const w = g.measureText(n.shout).width + T * .36, h = T * .56; g.fillStyle = K; g.beginPath(); g.roundRect(X - w / 2 - 3, Y - h - 3, w + 6, h + 6, 12); g.fill(); g.fillStyle = c; g.beginPath(); g.roundRect(X - w / 2, Y - h, w, h, 9); g.fill(); g.fillStyle = K; g.fillText(n.shout, X, Y - h * .27); return; }
    const by = Y - Math.abs(Math.sin(now / 260 + n.hx)) * 4; g.fillStyle = K; g.beginPath(); g.moveTo(X - 12, by - 14); g.lineTo(X + 12, by - 14); g.lineTo(X, by + 8); g.closePath(); g.fill(); g.fillStyle = c; g.beginPath(); g.moveTo(X - 7, by - 11); g.lineTo(X + 7, by - 11); g.lineTo(X, by + 2); g.closePath(); g.fill();
  }]);
}
async function fightGang(n) {
  const G0 = GANGS[n.gang], w = n.who; n.chase = 0; await say(w.n, [pick(G0.open), w.hi]);
  const r = await battle({ foes: w.team.map(([i, l]) => make(i, l)), trainer: w, gang: n.gang }); goHome(n); chill(7000); P.quiet = 0; if (r !== 'win') return;
  S.beat[n.key] = 1; const cr = rep(40 + topLv() * 5); await say(w.n, [w.bye]); save(true); goal();
  if (!n.turf) return toast(`You put ${w.n} in their place. +${cr} street cred.`, 2800); const l = crewLeft(n.gang); toast(l ? `+${cr} street cred. ${l} more of ${G0.n.replace('The', 'the')} left on this turf.` : `Their whole crew is down. Go see ${G0.boss.n} at the hideout.`, 3600);
}
/* on their turf they also just roll up on you out of nowhere */
async function jumped(z) {
  const G0 = GANGS[z.gang], id = () => { const l = z.wild; let r = Math.random() * l.reduce((s, q) => s + q[1], 0); for (const [i, q] of l) if ((r -= q) < 0) return i; return l[0][0]; }; P.quiet = 0; sfx.start();
  await say('', [`You got JUMPED! Two of ${G0.n.replace('The', 'the')} came out from behind a dumpster.`]);
  const r = await battle({ foes: [make(id(), rnd(...z.lv)), make(id(), rnd(...z.lv))], trainer: { n: 'Two ' + G0.one + 's' }, gang: z.gang }); chill(7000); if (r === 'win') { const cr = rep(30 + topLv() * 4); toast(`They took off running. +${cr} street cred.`, 2600); save(true); }
}
async function caller(n) {
  const k = n.gang, G0 = GANGS[k], b = G0.boss;
  if (owns(k)) {
    const mins = Math.min(60, Math.floor((Date.now() - (S.cut[k] || 0)) / 60000)), cut = Math.floor(mins * G0.pay), c = await say(b.n, [cut > 0 ? `Boss. We been working. Your cut is ${cut} bread.` : 'Boss. We just paid you. Give the people a minute.'], [cut > 0 ? 'Collect it' : 'Fair enough', S.wear === k ? 'Take off the colors' : 'Wear the colors', 'Later']);
    if (c === 0 && cut > 0) { S.coins += cut; S.cut[k] = Date.now(); sfx.item(); save(true); toast(`${cut} bread. Being in charge is great.`, 2400); }
    if (c === 1) { S.wear = S.wear === k ? '' : k; if (S.wear && S.look) S.look.top = S.look.hat = ''; sfx.catch(); save(true); toast(S.wear ? `You are wearing ${G0.n.replace('The', 'the')} colors now.` : 'Back to your regular hoodie.', 2400); }
    return;
  }
  if (S.beat['G' + k]) { await say(b.n, ['You beat me already. Everybody saw it. You just never took what is yours.', 'Go ahead. Take it.']); return takeTurf(k); }
  const l = crewLeft(k); if (l) return say(b.n, [`You do not just walk up to ${b.n}. Get through my people first. ${l === 1 ? 'One is' : l + ' are'} still out there.`, 'Walk around the block. They will find YOU.']);
  /* she is the last fight in the game, so she wants to see every chain first */
  if (k === 'hoa' && S.ribbons.length < RIBBON_ORDER.length) return say(b.n, [`Bylaw 8. Nobody challenges the President without all eight chains. You have ${S.ribbons.length}. I counted twice. I LOVE counting.`, `Go bother ${nextBoss().n} in ${inZ(nextBoss().id)}. The meeting is adjourned.`]);
  if (!alive().length) return say(b.n, ['Your squad is laying on the ground. Come back when they are not.']);
  if (await say(b.n, [b.hi], ['Take the turf', 'Not yet']) !== 0) return;
  if (await battle({ foes: b.team.map(([i, v]) => make(i, v)), trainer: b, judge: 1, gang: k, mark: 'G' + k }) !== 'win') return;
  await takeTurf(k);
}
async function takeTurf(k) {
  const G0 = GANGS[k], b = G0.boss; if (owns(k)) return;
  S.beat['T' + k] = S.beat['G' + k] = 1; S.cut[k] = Date.now(); const cr = rep(800 + turfs() * 400), gift = { crumb: ['blunt', 'brass'], sock: ['ski', 'edible'], bingo: ['phone', 'golden'], hoa: ['bail', 'golden'] }[k]; gift.forEach(i => give(i, 2)); for (const c of CREW) if (c.gang === k) goHome(c); chunks.clear(); P.quiet = 0; sfx.catch(); goal(); save(true); await say(b.n, [b.bye]);
  await sheet('You took the turf', `${S.gang ? `<div class="gangp">${gangArt(S.gang.n, S.gang.s)}</div>` : ''}<div class="credup" style="background:${G0.c}"><small>${ZONES[G0.turf].n} belongs to</small><b>${S.gang ? safe(S.gang.n) : 'YOU'}</b><small>+${big(cr)} street cred</small></div><div style="width:150px;margin:14px auto"><svg viewBox="-4 -4 108 122" width="150">${ICON[k](1)}</svg></div><h3 class="sec">What that gets you</h3><p>${G0.n} work for you now. Nobody in their colors will start with you anywhere in the city, and your tag is all over the block.</p><p style="margin-top:8px">Come back to ${b.n} to collect your cut. It builds up for an hour, up to ${G0.pay * 60} bread.</p><p style="margin-top:8px">You can wear their colors, and they show up when you use a burner phone.</p><p class="note" style="margin-top:10px">Also in your pockets: ${gift.map(i => '2 ' + ITEMS[i].n.toLowerCase().replace(/([^sy])$/, '$1s')).join(' and ')}.</p>`, 0, 'Run it');
  if (k === 'hoa' && S.ribbons.length === RIBBON_ORDER.length) await king();
}
async function wildFight() { const z = zoneAt(S.x, S.y), wl = PATCHES[PATCH[S.y * W + S.x]] || z.wild, tot = wl.reduce((a, w) => a + w[1], 0); let r = Math.random() * tot, id = wl[0][0]; for (const [i, w] of wl) { if ((r -= w) < 0) { id = i; break; } } await battle({ foes: [make(id, rnd(...z.lv), Math.random() < (TRIP.on() ? SHINY.trip : shinyRate()) * shinyMul() ? { gold: 1 } : {})] }); }
/* the water keeps up with you a little, so nothing in there gets flattened before you can bag it */
const swimLv = w => { const up = clamp(topLv() - 4 - w.lv[1], 0, 18); return [w.lv[0] + up, w.lv[1] + up]; };
async function swimFight() { const w = WATERS[zoneAt(S.x, S.y).id]; let r = Math.random() * w.wild.reduce((a, q) => a + q[1], 0), id = w.wild[0][0]; for (const [i, q] of w.wild) if ((r -= q) < 0) { id = i; break; } const m = make(id, rnd(...swimLv(w)), Math.random() < (TRIP.on() ? SHINY.trip : shinyRate()) * shinyMul() ? { gold: 1 } : {}); splash(S.x, S.y); await battle({ foes: [m], swim: 1, hi: `A ${m.gold ? 'shiny ' : ''}${nm(m)} came up out of the water!` }); }
async function fightTrainer(n, saw) {
  const t = n.t; n.alert = performance.now(); if (saw) { sfx.start(); await new Promise(r => setTimeout(r, 520)); } n.alert = 0; await say(t.n, [...(Math.random() < .5 ? [pick(SIZEUP[rank()])] : []), t.hi]);
  if (await battle({ foes: t.team.map(([i, l]) => make(i, l)), trainer: t }) === 'win') { S.beat[n.key] = 1; await say(t.n, [t.bye]); save(true); } else n.cool = 1;
}
async function fightJudge(n) {
  const j = JUDGES[n.key], done = S.ribbons.includes(n.key), mark = 'J' + n.key;
  /* beat them but the chain never made it to you: no rematch, just take it */
  if (!done && S.beat[mark]) { await say(j.n, ['Hold up. You beat me already and you walked off without your chain.', 'I am a lot of things, but I pay up. Here.']); return giveChain(n); }
  if (done) { if (await say(j.n, [n.key === 'towers' ? 'Here to renew the lease? It went up.' : 'You want to run it back? I have been practicing.'], ['Rematch', 'Not now']) !== 0) return; }
  /* the last three come after the first five, in any order you can get to them */
  else if (LATE_BOSS[n.key] && S.ribbons.length < 5) return say(j.n, [`I do not get out of bed for less than five chains. You have ${S.ribbons.length}.`, `Go see ${nextBoss().n} in ${inZ(nextBoss().id)}, then come find me.`]);
  else if (await say(j.n, [j.hi], ['I am ready', 'Not yet']) !== 0) return;
  if (!alive().length) return say(j.n, ['Your squad is a mess. Hit the corner store first.']);
  if (await battle({ foes: j.team.map(([i, l]) => make(i, l)), trainer: j, judge: 1, mark: done ? '' : mark }) !== 'win' || done) return;
  await giveChain(n);
}
const squadCards = () => `<div class="cards">${S.party.map((m, i) => card(m, i)).join('')}</div>`;
/* the end of the main story: all eight chains, and President Linda beaten */
const king = () => sheet('King of the City', `${squadCards()}<p class="sec">The squad that beat ${GANGS.hoa.boss.n}</p><p class="note">All eight chains are yours, and so is Cul-de-Sac Heights. ${turfs() < 4 ? `${4 - turfs()} gang${turfs() === 3 ? ' still has' : 's still have'} turf you could take. ` : 'Every gang in the city works for you. '}${LEGENDS.some(d => !S.beat['L' + d.id]) ? 'There are still legends out there, each hiding way off the road. ' : ''}${nCaught()} of ${ROSTER.length} found so far.</p>`, 0, 'Keep playing');
async function giveChain(n) {
  const j = JUDGES[n.key]; if (S.ribbons.includes(n.key)) return;
  S.beat['J' + n.key] = 1; S.ribbons.push(n.key); const cr = rep(500); sfx.catch(); goal(); save(true); await say(j.n, [j.bye]); await say('', [`The whole block saw that. You got ${cr} street cred.`]); if (S.ribbons.length === 3 && !swims()) await say('Granny Smoke', ['*your phone buzzes* Baby it is me. Your Granny. I found something in the closet for you.', 'Come by the stoop. Bring a towel.']); toast(atRisk() ? `${j.ribbon} won! Press Back, then Save game, to keep it.` : `${j.ribbon} won!`, atRisk() ? 5000 : 2600);
  { const l = newAt(S.ribbons.length); if (l.length && !self.FAST) await sheet('New at the corner store', `<p class="note">Word got around. He started ordering better stuff.</p>${l.map(k => itemRow(k, `<small class="only">${big(price(k))}</small>`)).join('')}`, 0, 'Nice'); }
  if (n.key === 'towers') await sheet('Five chains down', `${squadCards()}<p class="sec">The squad that beat The Landlord</p><p class="note">Three chains to go, and they get harder. The Midnight Rooftops take 6 chains, the Old Subway takes 7, and Cul-de-Sac Heights takes all 8. Next up is ${JUDGES.junkyard.n} in ${inZ('junkyard')}. ${nCaught()} of ${ROSTER.length} found so far.</p>`, 0, 'Keep playing');
  if (S.ribbons.length === RIBBON_ORDER.length && owns('hoa')) await king();
}
async function starter() {
  let k = 0; const ids = [1, 2, 3], el = $('starter'); el.hidden = false; mode = 'pick';
  await new Promise(r => { const draw = () => { const c = DEX[ids[k]]; el.innerHTML = `<button class="back" id="noS">Back</button><h2 style="font-size:26px">Pick your first Stoopid</h2><div class="three">${ids.map((i, j) => `<button data-j="${j}" class="${j === k ? 'on' : ''}">${sprite(i)}<b>${DEX[i].name}</b>${DEX[i].fruit}<br>${tag(DEX[i].type)}</button>`).join('')}</div><p style="max-width:460px;min-height:66px">${c.dex}</p><button class="sun" id="okS" style="min-width:230px;min-height:54px">Choose ${c.name}</button>`; el.querySelectorAll('[data-j]').forEach(b => b.onclick = () => { k = +b.dataset.j; sfx.tap(); draw(); }); $('okS').onclick = r; $('noS').onclick = () => { sfx.tap(); k = -1; r(); }; }; draw(); });
  if (k < 0) { el.hidden = true; mode = 'walk'; return 0; }
  const id = ids[k]; S.party.push(make(id, 5)); S.caught[id] = S.seen[id] = 1; S.bag.basket += 8; S.bag.food += 3; el.hidden = true; mode = 'walk'; sfx.catch(); goal(); save(true); return id;
}
function facing() { const x = S.x + D4[S.dir][0], y = S.y + D4[S.dir][1]; return npcAt(x, y) || canAt(x, y) || doorAt(x, y) || standAt(x, y); }
function interact() { if (ROOMS.on) return ROOMS.act(); const n = facing(); if (n && !busy) guard(() => talk(n)); }
/* ---------- garbage cans. Every one fills back up after a while ---------- */
const canAt = (x, y) => CANS.has(x + ',' + y) ? { kind: 'can', x, y, key: x + ',' + y } : null, dug = k => S.dug[k] > Date.now() - REFILL;
const give = (k, n = 1) => { S.bag[k] = (S.bag[k] || 0) + n; return n > 1 ? `${n} ${ITEMS[k].n.toLowerCase()}s` : ITEMS[k].n; };
/* better things turn up the more chains you have, same as at the store */
const FINDS = [['food', 9], ['basket', 9], ['mint', 5], ['blunt', 6], ['shrooms', 5], ['acid', 7], ['ski', 4], ['slice', 5], ['picnic', 4], ['vape', 5], ['edible', 5], ['brass', 3], ['fakeid', 3], ['bail', 1], ['revive', 2], ['doggy', 3], ['pill', 4], ['lean', 4], ['paint', 3], ['phone', 1.5], ['blue', 2], ['trap', 2], ['energy', 2], ['taser', 2], ['golden', 1.2], ['rice', 1], ['gummy', 1.5], ['jug', 1], ['rocket', 1], ['salts', 1], ['stache', .6], ['duffel', .5], ['glitter', .3]];
const loot = not => { const l = FINDS.filter(f => f[0] !== not && (ITEMS[f[0]].need || 0) <= S.ribbons.length); let r = Math.random() * l.reduce((a, f) => a + f[1], 0); for (const [k, w] of l) if ((r -= w) < 0) return k; return 'food'; };
const JUNK = ['A single wet sock. You put it back.', 'Half a sandwich. You looked at it for way too long.', 'Someone\'s mixtape. There is a reason it is in here.', 'A parking ticket with your name on it. You do not own a car.', 'A mirror. You did not enjoy that.', 'Eleven empty lighters and one lonely chicken wing.', 'A phone. It is just a photo of a phone.', 'Diapers. Next can.', 'A raccoon made eye contact and slowly shook its head.', 'A love letter to a vending machine. It is actually really good.', 'Nothing. But your hand is wet now.', 'A trophy for second place. Second place in what? It does not say.'];
const OWNERS = [['Lil Receipts', 'Whoa whoa whoa. That is MY can. I got receipts.', 'Fine. Keep it. I was quitting anyway.'], ['Two Phones Tony', 'Yeah let me call you back. Somebody is IN the can.', 'Hold on, other phone. Yeah. I just got robbed.'], ['Cousin Reggie', 'I leave it alone for FIVE minutes.', 'Do not tell my mother about this.'], ['Dusty', 'That stash been there since 2009. Hands off.', 'It was mostly oregano. Mostly.'], ['Big Yawn', 'I was asleep behind there, man.', 'Alright. Going back to sleep.']];
async function dig(n) {
  if (!S.party.length) return say('', ['It smells like a decision in there. Go see Granny Smoke first.']);
  if (dug(n.key)) { sfx.bump(); return toast('You already went through this one. Give it a few minutes.', 2200); }
  const now = Date.now(); for (const k in S.dug) if (!dug(k)) delete S.dug[k]; S.dug[n.key] = now; shakeCan = { key: n.key, t: performance.now() }; sfx.shake(); await wait(170); sfx.shake(); await wait(170); sfx.shake(); await wait(200);
  const z = zoneAt(n.x, n.y), r = Math.random(), odds = .07 + S.dry * .015;
  if (r < odds) { S.dry = 0; return stash(z, n); } S.dry++;
  const q = Math.random();
  if (q < .1 && alive().length) { const id = pick([4, 37, 40]); await say('', [`Something in here is already eating. ${DEX[id].name} jumps out!`]); return battle({ foes: [make(id, rnd(...z.lv))] }); }
  if (q < .4) { sfx.miss(); await say('', [pick(JUNK)]); return save(); }
  if (q < .62) { const b = (rnd(6, 17) + Math.min(5, S.ribbons.length) * 6) * (S.bag.fanny ? 2 : 1); S.coins += b; sfx.item(); await say('', [pick([`${b} bread, folded up in a napkin.`, `A pair of jeans with ${b} bread in the pocket.`, `${b} bread. Sticky, but it spends.`])]); return save(); }
  const k = loot(); sfx.item(); await say('', [`You found ${ITEMS[k].ball || ['food', 'slice'].includes(k) ? 'a ' : ''}${give(k)}! ${ITEMS[k].d}`]); save();
}
/* Needles lives in the box. Taking the stash means taking his house. Returns true if the stash is yours */
let popUp = null;
async function needles(n) {
  const met = S.seen[56], had = S.caught[56]; popUp = { x: n.x, y: n.y, t: performance.now() }; sfx.start(); await wait(650);
  await say('Needles McNodface', had ? ['Ayo homie. AYO. That is my stash!', 'No, I am a DIFFERENT guy. Same box. Same name. Same problem. We about to fight for it!'] : met ? [pick(['AYO HOMIE! Again?! That is my stash!', 'Ayo homie! I JUST moved in there!', 'Ayo. Homie. Every time I nod off, somebody takes my house.']), 'You know how this goes. We about to fight for it!'] : ['AYO HOMIE! That is my STASH!', 'I LIVE in that box! That is my stash AND my house! You are holding my HOUSE!', 'We about to FIGHT for it! Hold on. I gotta itch. Okay. NOW we about to fight for it!']);
  popUp = null; const r = await battle({ foes: [make(56, clamp(topLv() + (topLv() > 20 ? 3 : 1), 5, MAXLV))], hi: 'Needles McNodface climbed out of the shoebox! Is that a needle in his head?' });
  if (r === 'caught') { await say('', ['You bagged Needles McNodface. He brought the whole box with him.']); return true; }
  if (r === 'win') { await say('Needles McNodface', [pick(['Aight. Aight. Keep it. I got another stash. I forgot where. That is kind of the whole problem.', 'You got me. You got five dollars, though? No? Aight.', 'Fine. I am gonna go lay down in a different box.'])]); return true; }
  if (r !== 'lose') await say('', ['Needles grabbed the shoebox, climbed back in and walked off sideways. The stash went with him.']); return false;
}
async function stash(z, n) {
  sfx.catch(); const a = loot(), b = loot(a), c = loot(b), bread = (rnd(30, 60) + Math.min(5, S.ribbons.length) * 20) * (S.bag.fanny ? 2 : 1), all = [a, b, c, 'acid'], names = [...new Set(all)].map(k => { const n = all.filter(x => x === k).length; return ITEMS[k].n + (n > 1 ? ' x' + n : ''); });
  if (await say('', ['There is a shoebox taped to the bottom of the can. This is somebody\'s STASH.', `Inside: ${names.join(', ')} and ${bread} bread.`], ['Take all of it', 'Put it back']) !== 0) { S.party.forEach(heal); sfx.heal(); const cr = rep(120 + topLv() * 12); await say('', ['You taped it back up. A voice from an upstairs window says "Respect."', `Somebody sent down plates. Your whole squad is healed, and you got ${cr} street cred.`]); return save(true); }
  if (alive().length && (!S.seen[56] || Math.random() < .5)) { if (!await needles(n || { x: S.x + D4[S.dir][0], y: S.y + D4[S.dir][1] })) return save(true); }
  else if (rank() >= 4 && Math.random() < .25) await say(pick(OWNERS)[0], ['Hey! That is my... oh. It is you. My bad. Take it. Take the box too.']);
  else if (Math.random() < (rank() >= 4 ? .1 : .4) && alive().length) {
    const w = pick(OWNERS), top = Math.max(...S.party.map(m => m.lv)), lv = clamp(top - 2, 3, MAXLV), id = () => { const l = z.wild, t = l.reduce((s, q) => s + q[1], 0); let r = Math.random() * t; for (const [i, q] of l) if ((r -= q) < 0) return i; return l[0][0]; };
    sfx.start(); await say(w[0], [w[1]]); const out = await battle({ foes: [make(id(), lv), ...(top > 9 ? [make(id(), lv)] : [])], trainer: { n: w[0] } });
    if (out !== 'win') { if (out !== 'lose') await say(w[0], ['Yeah, that is what I thought. I am moving it to a different can.']); return save(true); } await say(w[0], [w[2]]);
  }
  all.forEach(k => give(k)); S.coins += bread; const cr = rep(40 + topLv() * 4); sfx.item(); save(true); toast(`The stash is yours. ${bread} bread, ${all.length} items and ${cr} street cred.`, 3200);
}
async function talk(n) {
  if (n.kind === 'can') return dig(n); if (n.kind === 'door') return ROOMS.enter(n.b.id); if (n.kind === 'street') { sfx.tap(); return ROOMS.street(n); }
  sfx.tap(); if (n.dir !== undefined && n.kind !== 'judge') n.dir = [1, 0, 3, 2][S.dir];
  if (n.kind === 'nana') {
    if (!S.party.length) { await say(n.n, ['There you are, baby. The whole city lost its mind. The furniture is walking. A pigeon asked me for rent.', 'We call them Stoopids. You cannot reason with them. You can, however, put them in a bag.', 'I found three on my stoop this morning. Take one. I have a prescription to pick up.']); const id = await starter(); if (!id) return say(n.n, ['Take your time. I am not going anywhere. My hip.']); await say(n.n, [`${DEX[id].name}! That one ate my remote.`, 'Here are 8 black bags and some chips. Walk through the tall weeds to find wild ones.', `Win chains from the eight Block Bosses, and fill your Rap Sheet with all ${ROSTER.length}. Big Stoop is on Brownstone Row, northwest of here.`, 'One more thing. Five legends live in this city. If the ground shakes, run. Or do not. You look like you do not listen.']); if (atRisk()) toast('Before you stop playing, press Back, then Save game.', 5000); return; }
    if (S.ribbons.length >= 3 && !swims()) return flippers(n);
    if (nCaught() >= ROSTER.length && !S.crown) { S.crown = 1; save(true); sfx.catch(); return say(n.n, ['All ' + ROSTER.length + '? Every single one of those idiots? I need to sit down. I am sitting down. I need to sit down MORE.', 'This crown was mine back in the day. Do not ask what I was queen of. It is yours now.']); }
    healAll(); sfx.heal(); save(true); return say(n.n, [`You found ${nCaught()} of ${ROSTER.length}. Come here, you all look terrible. There. Good as new.`, ROOMS.dealOn() && Math.random() < .5 ? 'Manny at the Corner Bodega keeps asking about you. He is whispering. That man does not whisper.' : Math.random() < .6 ? rumour() : pick(['Street beats Drip. Drip beats Trippin. The move buttons tell you what is strong, so read them.', 'Stuck on a boss? Bring the class that beats theirs, and a few bags of chips.', 'The Crumb Boys took over the Bodega Blocks, south of the park. Grown men in orange, fighting over bread. Somebody should take that turf from them.', 'Street cred is everything out here. If they know your name, half the fight is over. Try that Flex button.', 'Check the garbage cans, baby. People in this neighborhood hide everything in the garbage. I would know.', 'Did you use the map yet? You can hop to any place you have been. I wish my knees worked like that.'])]);
  }
  if (n.kind === 'talk') return say(n.n, n.lore ? ['Five legends: the train, the rooster, the couch god, the speaker and the chain. One of each.', 'They never hide in the weeds. Each one has a spot way off the road, and if you fight it and do not bag it, it moves.', rumour()] : n.lines);
  if (n.kind === 'gate') return barricade(n);
  if (!S.party.length) return say('', ['Granny Smoke wants to see you first. She is right by the crossroads.']);
  if (n.kind === 'stand') { S.home = n.zone; healAll(); sfx.heal(); save(true); return shop(); }
  if (n.kind === 'gang') { if (tamed(n)) return say(n.who.n, [Math.random() < .5 ? n.who.bye : pick(GANGS[n.gang].beat)]); if (!alive().length) return; return fightGang(n); }
  if (n.kind === 'caller') return caller(n);
  if (n.kind === 'judge') return fightJudge(n);
  if (n.kind === 'trainer') { if (S.beat[n.key]) return say(n.t.n, [n.t.bye]); if (!alive().length) return; return fightTrainer(n); }
  if (n.kind === 'legend') { const id = legendIn(n.zone), d = DEX[id]; if (!id) return; sfx.rumble(); if (!alive().length) return say('', ['Your squad is in no shape for this.']); S.seen[id] = 1; if (await say('', [`Something enormous is asleep here. ${d.name} opens one eye.`, `It is level ${d.lv}. Your strongest is level ${Math.max(...S.party.map(m => m.lv))}. Start something?`], ['Start something', 'Back away slowly']) !== 0) return;
    const r = await battle({ foes: [make(id, d.lv)], legend: 1 }); if (r === 'caught') { S.beat['L' + id] = 1; const cr = rep(1000); toast(`${d.name} is yours. There is no other. +${big(cr)} street cred.`, 3600); } else { roost(id); await say('', [`${d.name} got bored and left.`, 'It is hiding somewhere new now. Ask around.']); } save(true); }
}
async function flippers(n) {
  await say(n.n, ['Three chains! Look at you. Sit down, I have to tell you about my closet.', 'I am in there looking for my good lighter. I move the bowling ball. I move your grandfather. And there they are.', 'My old scuba flippers! From 1974. I used to bring things in off the boats. Nice things. Seafood. Do NOT ask me about the seafood.', 'Everything we threw off that boat is still in the water, baby. And now it has eyes. I saw a vial swim past the stoop this morning. With a NEEDLE in it.', 'Take them. My knees are done with the ocean. Walk right into any water and kick.']);
  S.bag.flippers = 1; sfx.catch(); save(true); goal();
  await sheet('Scuba flippers', `<div style="text-align:center;margin:6px 0 12px">${flippersArt()}</div><p>You can swim now. Walk into any pond, puddle or flooded street and keep going.</p><p style="margin-top:8px">${WATERCREW.length} Stoopids live in the water and nowhere else. ${Object.keys(TIDES).length} of them evolve.</p><p class="note" style="margin-top:10px">They start around level 25, so bring a squad that can hang. There is a pond right next to Granny Smoke, and one in almost every part of the city. Gangs will not follow you in.</p>`, 0, 'Get in');
  await say(n.n, ['And if you find a little tin box down there, you did NOT find a little tin box down there.']); S.party.forEach(heal); save(true);
}
/* one store for everybody who sells things. list: what they have. soon: also show what comes in after your next chains */
let shelfOn = 'bag';
function storeSheet(title, note, list, cost, back = 'Done', soon = 0) {
  const own1 = k => ITEMS[k].one && S.bag[k] > 0, later = c => { const l = soon ? Object.keys(ITEMS).filter(k => !ITEMS[k].only && ITEMS[k].cat === c && (ITEMS[k].need || 0) > S.ribbons.length) : [], n = Math.min(...l.map(k => ITEMS[k].need)); return l.filter(k => ITEMS[k].need === n); };
  const cats = Object.keys(SHELF1).filter(c => list.some(k => ITEMS[k].cat === c) || later(c).length), tabs = cats.length > 4;
  return sheet(title, `<div class="till"><p class="sec" id="coin"></p>${tabs ? `<div class="shelf" role="tablist">${cats.map(c => `<button data-c="${c}" role="tab">${SHELF1[c]}</button>`).join('')}</div>` : ''}</div>${note ? `<p class="note" id="stN">${note}</p>` : ''}<div id="stL"></div>`, b => {
    const L = b.querySelector('#stL'); if (!cats.includes(shelfOn)) shelfOn = cats[0];
    const up = () => { b.querySelector('#coin').textContent = `${big(S.coins)} bread to spend`; L.querySelectorAll('[data-k]').forEach(x => { const k = x.dataset.k, own = own1(k); x.closest('.it').querySelector('.hv').textContent = ITEMS[k].one || !S.bag[k] ? '' : ` You have ${S.bag[k]}.`; x.disabled = own || S.coins < cost(k); x.textContent = own ? 'Got it' : big(cost(k)); }); };
    const draw = () => {
      L.innerHTML = (tabs ? [shelfOn] : cats).map(c => { const l = later(c), n = l.length && ITEMS[l[0]].need; return `<h3 class="sec">${SHELF[c]}</h3>${c === 'gym' ? '<p class="note">These never wear off. Pick who gets them carefully.</p>' : c === 'drip' ? '<p class="note">Buy it once and it works by itself, forever.</p>' : ''}` + list.filter(k => ITEMS[k].cat === c).map(k => itemRow(k, `<button class="sun" data-k="${k}"></button>`, { more: '<span class="hv"></span>' })).join('') + (l.length ? `<h3 class="sec">Comes in after ${n} chain${n > 1 ? 's' : ''}</h3>` + l.map(k => itemRow(k, `<small class="only">${big(cost(k))}</small>`, { dim: 1 })).join('') : ''); }).join('');
      b.querySelectorAll('[data-c]').forEach(x => { x.className = x.dataset.c === shelfOn ? 'on' : ''; x.setAttribute('aria-selected', x.dataset.c === shelfOn); });
      L.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { const k = x.dataset.k; if (S.coins < cost(k) || own1(k)) return; S.coins -= cost(k); give(k); if (ITEMS[k].ride) S.ride = ITEMS[k].ride; ITEMS[k].cat === 'drip' ? sfx.catch() : sfx.item(); if (ITEMS[k].cat === 'drip') toast(`${ITEMS[k].n}. That is yours forever.`, 2600); up(); save(ITEMS[k].cat === 'drip'); }); up();
    };
    b.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { sfx.tap(); shelfOn = x.dataset.c; draw(); b.scrollTop = 0; }); draw();
  }, back);
}
function shop() {
  const list = Object.keys(ITEMS).filter(k => !ITEMS[k].only && (ITEMS[k].need || 0) <= S.ribbons.length), off = Math.round((1 - price('golden') / ITEMS.golden.cost) * 10) * 10;
  return storeSheet('Corner store', `Your squad is all healed up.${off ? ` ${RANKS[rank()].n} prices: ${off}% off.` : ''}`, list, price, 'Done', 1);
}
/* how you get into each area the first time: from where, which way, and how many chains it takes. Must match GATES in world.js */
const WAYS = { block: ['stoop', 'north', 0], park: ['stoop', 'west', 0], rows: ['block', 'west', 0], market: ['block', 'east', 1], bodega: ['park', 'south', 1], courts: ['rows', 'north', 2], freezer: ['market', 'east', 2], spin: ['bodega', 'east', 2], warehouse: ['market', 'north', 3], towers: ['block', 'north', 4], junkyard: ['warehouse', 'east', 4], bingo: ['spin', 'east', 4], rooftops: ['stoop', 'east', 6], subway: ['rooftops', 'east', 7], hoa: ['bingo', 'east', 8] };
const inZ = id => { const n = ZONES[id].n; return /^The /.test(n) ? 'the ' + n.slice(4) : /(Market|Blocks|Strip)$/.test(n) ? 'the ' + n : n; };
const wayTo = id => `Go ${WAYS[id][1]} from ${inZ(WAYS[id][0])}.`, chains = n => `${n} chain${n === 1 ? '' : 's'}`;
/* a road you already got through stays open, so nobody loses a place they had when it took fewer chains */
const isOpen = id => !WAYS[id] || S.ribbons.length >= WAYS[id][2] || !!S.visited[id];
const owedChain = id => !!S.beat['J' + id] && !S.ribbons.includes(id);
const nextBoss = () => { const id = RIBBON_ORDER.find(owedChain) || RIBBON_ORDER.find(r => !S.ribbons.includes(r)); return id && { id, owed: owedChain(id), n: JUDGES[id].n, at: `${inZ(id)}, ${WAYS[id][1]} of ${inZ(WAYS[id][0])}` }; };
/* a closed road says what is behind it, what you really have, and who to go beat */
function barricade(n) {
  const A = zoneAt(n.x, n.y).id, B = zoneAt(n.v ? n.x - 1 : n.x, n.v ? n.y : n.y + 1).id, id = WAYS[A]?.[0] === B ? A : B, q = nextBoss(), have = RIBBON_ORDER.filter(r => S.ribbons.includes(r)).map(r => 'the ' + JUDGES[r].ribbon), list = have.length > 1 ? have.slice(0, -1).join(', ') + ' and ' + have[have.length - 1] : have[0];
  return say('Barricade', [`Road closed. You need ${chains(n.need)} to get into ${inZ(id)}. ${have.length ? `You have ${have.length}: ${list}.` : 'You do not have any yet.'}${S.beat.Bbadge && have.length ? ' The Street Badge is not one.' : ''}`, ...q ? [q.owed ? `${q.n} still owes you a chain. Go talk to them in ${q.at}.` : `Next one is ${q.n} in ${q.at}.`] : []]);
}
function goalText() {
  if (ROOMS.on) return ROOMS.goal();
  if (!S.party.length) return ['The Stoop', 'Talk to Granny Smoke. She is just ahead of you.']; const n = S.ribbons.length, top = Math.max(...S.party.map(m => m.lv)), z = zoneAt(S.x, S.y).n;
  if (n === 0 && top < 9) return [z, 'Level up on Main Block (north) or in Blaze Park (west).'];
  const zg = zoneAt(S.x, S.y).gang; if (zg && !owns(zg)) { const l = crewLeft(zg); const q = nextBoss(), nx = q ? ` Next chain: ${inZ(q.id)}.` : ''; return [z, (S.beat['G' + zg] ? `${GANGS[zg].boss.n} owes you this turf. Go talk to them at the hideout.` : l ? `Beat the crew here, ${l} left. Then take on ${GANGS[zg].boss.n}.` : `The crew is done. Take on ${GANGS[zg].boss.n} at the hideout.`) + nx]; }
  const q = nextBoss(), gift = n >= 3 && !swims();
  if (q) return [z, `${q.owed ? `${q.n} owes you a chain. Go get it in` : `Beat ${q.n} in`} ${q.at}.${gift ? ' Granny Smoke has something for you, too.' : ''}`];
  if (gift) return [z, 'Granny Smoke found something for you. She is by the crossroads at the Stoop.'];
  if (!owns('hoa')) return [z, `All 8 chains. One fight left: ${GANGS.hoa.boss.n} in Cul-de-Sac Heights, east of the Bingo Strip.`];
  return [z, nCaught() < ROSTER.length ? `Fill the Rap Sheet: ${nCaught()} of ${ROSTER.length} found. ${LEGENDS.filter(d => !S.beat['L' + d.id]).length} legends still loose.` : S.crown ? 'You found them all!' : 'You found them all! Tell Granny Smoke.'];
}
const goal = () => { const [a, b] = goalText(); $('goal').hidden = false; const zg = zoneAt(S.x, S.y).gang; $('goal').innerHTML = `<b>${a}</b>${b}${zg && S.party.length ? `<br><span id="gturf" style="background:${owns(zg) ? '#b8f031' : GANGS[zg].c}">${owns(zg) ? 'Your turf' : GANGS[zg].n}</span>` : ''}${S.party.length ? `<span id="gcred">${big(S.cred)} ${zg ? '' : 'street '}cred</span><i id="gbar"><i style="width:${clamp(nextStep(S.cred).pct, 2, 100)}%"></i></i>` : ''}`; };

/* walk where you tap */
/* tap to walk stays dry when it can, and swims when it has to */
function route(tx, ty) { if (swims() && !wet(tx, ty) && !wet(S.x, S.y)) { const d = routeOn(tx, ty, true); if (d.length) return d; } return routeOn(tx, ty); }
function routeOn(tx, ty, dry) { const k = (x, y) => y * W + x, from = new Map([[k(S.x, S.y), null]]), q = [[S.x, S.y]]; let hit = null; const solid = !canGo(tx, ty); while (q.length && from.size < 2600) { const [x, y] = q.shift(); if (x === tx && y === ty || solid && Math.abs(x - tx) + Math.abs(y - ty) === 1) { hit = [x, y]; break; } for (let d = 0; d < 4; d++) { const X = x + D4[d][0], Y = y + D4[d][1]; if (!from.has(k(X, Y)) && canGo(X, Y) && !(dry && wet(X, Y))) { from.set(k(X, Y), [x, y, d]); q.push([X, Y]); } } } if (!hit) return []; const out = []; let c = from.get(k(...hit)); while (c) { out.unshift(c[2]); c = from.get(k(c[0], c[1])); } if (solid && (npcAt(tx, ty) || canAt(tx, ty) || doorAt(tx, ty))) out.push({ face: D4.findIndex(([a, b]) => hit[0] + a === tx && hit[1] + b === ty) }); return out; }
let tapId = null; cv.addEventListener('pointerdown', e => { tapId = e.pointerId; });
cv.addEventListener('pointerup', e => { if (e.pointerId !== tapId) return; tapId = null; if (padId !== null || mode !== 'walk' || busy) return; if (ROOMS.on) return ROOMS.tap(e.offsetX, e.offsetY); /* offsetX still points at the right tile while the street is wobbling */ const x = Math.floor((e.offsetX + cam.x) / T), y = Math.floor((e.offsetY + cam.y) / T); let n = npcAt(x, y) || npcAt(x, y + 1) && at(x, y) !== PATH && npcAt(x, y + 1) || canAt(x, y) || shopAt(x, y) || at(x, y) !== PATH && canAt(x, y + 1); path = route(n ? n.x : x, n ? n.y : y); });
const cam = { x: 0, y: 0 }; let shakeCan = {};
const glint = (x, y, r) => { const p = k => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = (i % 2 ? .34 : 1) * r * k; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); } g.closePath(); g.fill(); }; g.fillStyle = K; p(1.5); g.fillStyle = '#ffe14a'; p(1); };
const ease = (a, b, t) => a + (b - a) * t;
/* rings on the water. splash() starts a set of them where somebody goes in */
const drops = []; function splash(x, y) { drops.push({ x, y, t: performance.now() }); if (drops.length > 6) drops.shift(); sfx.splash(); }
const ripple = (X, Y, w, a = 1) => { g.save(); g.globalAlpha *= a; g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.5, T * .045); g.beginPath(); g.ellipse(X, Y, w, w * .34, 0, 0, 7); g.stroke(); g.restore(); };
/* anybody in the water is drawn from the waist up. f draws them, already moved down */
function afloat(x, y, now, ox, oy, f, w = .42) {
  const X = (x + .5) * T - ox, Y = (y + .66) * T - oy, k = calm ? 0 : Math.sin(now / 420 + x) * .03;
  g.save(); g.beginPath(); g.rect(X - T * 1.6, Y - T * 4, T * 3.2, T * 4 + T * .06); g.clip(); f(); g.restore();
  g.fillStyle = '#ffffff55'; g.beginPath(); g.ellipse(X, Y + T * .05, T * (w + k), T * (w + k) * .32, 0, 0, 7); g.fill(); ripple(X, Y + T * .05, T * (w + .06 + k)); ripple(X, Y + T * .07, T * (w + .22 + k * 2), .5);
}
/* green flipper tips kicking behind you */
const kick = (X, Y, now, on) => { for (const s of [-1, 1]) { const up = on ? Math.max(0, Math.sin(now / 95 + s * 1.57)) : .25 + .1 * Math.sin(now / 500 + s); g.save(); g.translate(X + s * T * .17, Y); g.fillStyle = K; g.beginPath(); g.moveTo(-T * .13, 0); g.lineTo(-T * .16, -T * .26 * up - 3); g.lineTo(T * .16, -T * .26 * up - 3); g.lineTo(T * .13, 0); g.fill(); g.fillStyle = '#4aa63c'; g.beginPath(); g.moveTo(-T * .08, 0); g.lineTo(-T * .11, -T * .26 * up); g.lineTo(T * .11, -T * .26 * up); g.lineTo(T * .08, 0); g.fill(); g.restore(); } };
/* a mask and snorkel, over whatever hair you have */
const snorkel = (X, Y, dir) => { const f = dir === 3 ? 1 : -1, u = T * .1; g.save(); g.translate(X, Y); g.lineJoin = g.lineCap = 'round'; const tube = s => { g.beginPath(); g.moveTo(s * u * 2.6, u * 1.2); g.lineTo(s * u * 3.3, -u * .6); g.lineTo(s * u * 3.3, -u * 4.4); for (const [w, c] of [[u * 1.5, K], [u * .75, '#ff8a2a']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(); } }; if (dir === 1) { tube(1); g.restore(); return; } tube(dir === 0 ? 1 : -f); const a = dir === 0 ? -u * 2.5 : f > 0 ? -u * .2 : -u * 2.5, w = dir === 0 ? u * 5 : u * 2.7; g.beginPath(); g.roundRect(a, -u * 1.5, w, u * 2.5, u * .9); g.fillStyle = '#8fe0ffcc'; g.fill(); g.lineWidth = u * .75; g.strokeStyle = K; g.stroke(); g.fillStyle = '#ffffffcc'; g.fillRect(a + u * .6, -u * .9, u * .9, u * .7); g.restore(); };
/* ---------- the clothes tower. It goes up past the top of the map, so the camera tilts up when you walk over to it ---------- */
const TOWER_XY = [ZONES[TOWER_AT.zone].gx * ZW + TOWER_AT.x, ZONES[TOWER_AT.zone].gy * ZH + TOWER_AT.y];
function tilt(px, py, now) {
  const d = Math.hypot(TOWER_XY[0] + 2 - px, TOWER_XY[1] + 1 - py), low = (py + 2.1) * T - vh, k = clamp((8.5 - d) / 5.5, 0, 1), k2 = k * k * (3 - 2 * k); if (d < 9 && low < cam.y) cam.y += (low - cam.y) * k2;
  if (P.pan) { const t = (now - P.pan) / 5200; if (t >= 1) P.pan = 0; else { const e = t < .45 ? t / .45 : t < .62 ? 1 : 1 - (t - .62) / .38, s = e * e * (3 - 2 * e); cam.y += ((TOWER_XY[1] + 1 - TOWER_H - 1) * T - cam.y) * s; } }
}
/* sky, clouds and far away buildings over the top edge of the map */
function skyline(ox, oy, now) {
  const p = zoneAt(clamp(Math.floor((ox + vw / 2) / T), 0, W - 1), 0).pal, h = -oy + T * .5, q = g.createLinearGradient(0, h - T * 26, 0, h); q.addColorStop(0, mix(p.sky, '#2a4ad0', .35)); q.addColorStop(.6, p.sky); q.addColorStop(1, p.sky2); g.fillStyle = q; g.fillRect(0, 0, vw, h);
  const drift = calm ? 0 : now / 260; g.fillStyle = '#ffffffcc'; for (let i = 0; i < 16; i++) { const w = T * (1.4 + hash(i, 3, 301) * 1.8), x = ((hash(i, 1, 302) * 40 * T + drift * (.4 + hash(i, 2, 303)) - ox * .3) % (vw + w * 2) + vw + w * 2) % (vw + w * 2) - w, y = h - T * (4 + i * 1.5); if (y > -T && y < h) { g.beginPath(); g.ellipse(x, y, w * .5, w * .13, 0, 0, 7); g.ellipse(x - w * .16, y - w * .08, w * .2, w * .15, 0, 0, 7); g.ellipse(x + w * .13, y - w * .11, w * .24, w * .19, 0, 0, 7); g.fill(); } }
  for (const [k, c, hi0] of [[.55, p.far, 3.4], [.75, p.mid, 2.3]]) { g.fillStyle = c; const w = T * 1.5, s = ox * k, a = Math.floor(s / w); for (let i = a; i * w < s + vw + w; i++) { const b = T * (.9 + hash(i, 7, k * 100) * hi0); g.fillRect(i * w - s, h - b, w + 1, b); } }
}
/* the first time you get close: look all the way up */
async function lookUp() { S.beat.Bfitsee = 1; if (!calm) { P.pan = performance.now(); sfx.catch(); toast('That is a lot of floors.', 2600); await wait(5300); } await say('', ['FIT HAPPENS. Twelve floors of clothes, and every one of them has a different problem.', 'Walk in the front door. Everything has a mirror on it.']); save(true); }
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(60, now - last); last = now; if (!$('battle').hidden || !$('menu').hidden || !$('title').hidden || !vw) return; if (ROOMS.on) return ROOMS.frame(now, dt);
  if (P.t < 1) { P.t = Math.min(1, P.t + dt / (wet(S.x, S.y) ? 165 : S.ride === 2 ? 66 : S.ride ? 88 : S.bag.kicks ? 125 : 150)); if (P.t === 1) arrive(); }
  if (P.t >= 1 && mode === 'walk' && !busy) { const d = nudge >= 0 ? nudge : held; nudge = -1; if (d >= 0) { path = []; tryMove(d); } else if (path.length) { const s = path.shift(); if (s.face !== undefined) { S.dir = s.face; interact(); } else tryMove(s); } }
  gangStep(now, dt);
  const px = ease(P.fx, S.x, P.t), py = ease(P.fy, S.y, P.t); cam.x = clamp((px + .5) * T - vw / 2, 0, W * T - vw); cam.y = clamp((py + .5) * T - vh / 2, 0, H * T - vh);
  { const z = zoneAt(S.x, S.y); if (z.lair && legendIn(z.id)) { const d = Math.hypot(z.lair[0] - px, z.lair[1] - py); cam.y = clamp(cam.y - T * 2.1 * clamp((7 - d) / 4, 0, 1), 0, H * T - vh); if (!calm && d < 9 && Math.sin(now / 900) > .2) { const a = (9 - d) * .32; cam.x = clamp(cam.x + Math.sin(now / 23) * a, 0, W * T - vw); cam.y = clamp(cam.y + Math.cos(now / 19) * a, 0, H * T - vh); } } }
  /* look up a little when you are in front of a building, so its sign is not behind the goal box */
  for (const b of LOCATIONS) if (b.out && Math.abs(b.out[0] - px) < 5) { const d = Math.hypot(b.out[0] - px, b.out[1] - py); if (d < 5 && py >= b.out[1] - .5) cam.y = clamp(cam.y - T * 1.5 * clamp((5 - d) / 3, 0, 1), 0, H * T - vh); }
  tilt(px, py, now); g.setTransform(dpr, 0, 0, dpr, 0, 0); const cs = CW * T; const ox = Math.round(cam.x * dpr) / dpr, oy = Math.round(cam.y * dpr) / dpr;
  g.globalAlpha = calm ? 1 : 1 - TRIP.k * .7; /* on acid the last few frames stay behind as trails */
  if (oy < 0) skyline(ox, oy, now);
  for (let cy = Math.max(0, Math.floor(oy / cs)); cy * cs < oy + vh; cy++) for (let cx = Math.floor(ox / cs); cx * cs < ox + vw; cx++) g.drawImage(chunk(cx, cy), cx * cs - ox, cy * cs - oy, cs + .5, cs + .5); g.globalAlpha = 1; drawTracks(now, ox, oy, px, py);
  for (const n of npcs) if (n.kind === 'legend' && Math.abs(n.x - S.x) < 14 && Math.abs(n.y - S.y) < 14 && SPR.nest) g.drawImage(SPR.nest.c, (n.x - 2) * T - ox, (n.y - 1.75) * T - oy, T * 5, T * 3.4);
  const L1 = [], tk = calm ? 0 : TRIP.k, puff = (x, y) => tk ? 1 + Math.sin(now / 330 + x * 1.7 + y) * .13 * tk : 1; const y0 = Math.floor(oy / T) - 1, y1 = Math.ceil((oy + vh) / T) + 2, x0 = Math.floor(ox / T) - 3, x1 = Math.ceil((ox + vw) / T) + 1;
  for (let y = Math.max(0, y0); y < Math.min(H, y1); y++) for (const o of rows[y]) if (o.x >= x0 && o.x <= x1) { const full = o.can && !dug(o.x + ',' + o.y), s = SPR[o.can && !full ? 'wall_canx' : o.k + (o.c || '')]; if (s) { const bw = s.w, sway = o.k.startsWith('wall') ? 1.12 + (o.j - .5) * .14 : 1; L1.push([o.y, () => { const w = bw * T * sway + (o.k.startsWith('edge') ? 1 : 0), h = s.h * T * sway * puff(o.x, o.y), jig = o.can && shakeCan.key === o.x + ',' + o.y && now - shakeCan.t < 560 ? Math.sin(now / 22) * T * .07 : 0; g.drawImage(s.c, (o.x + bw / 2) * T - ox - w / 2 + jig, (o.y + 1) * T - oy - h, w, h); if (full && S.party.length) glint((o.x + .7) * T - ox, (o.y + 1) * T - oy - h * .72, T * .2 * (.62 + .38 * Math.sin(now / 340 + o.x * 2 + o.y))); }]); } }
  for (const k in MANHOLES) { const [mx, my] = MANHOLES[k]; if (mx < x0 || mx > x1 || my < y0 || my > y1) continue; const a = lazy('sw_manhole', q => raster(q, wrap(SART.manhole[2](), 1, 1), 1, 1)); if (a) g.drawImage(a.c, mx * T - ox, my * T - oy, T, T); }
  { const [tx, ty] = TOWER_XY, near = Math.abs(tx + 2 - px) < 14 && py < ty + 14, a = near && lazy('tower', k => raster(k, wrap(towerSvg(), 5, TOWER_H), 5, TOWER_H, 92)); if (a) L1.push([ty, () => g.drawImage(a.c, tx * T - ox, (ty + 1 - TOWER_H) * T - oy, 5 * T, TOWER_H * T)]); }
  ROOMS.drawStreet(L1, now, ox, oy, T);
  const crop = (x, y) => { if (at(x, y) === CROP) { const s = SPR['crop_' + zoneAt(x, y).id]; if (s) g.drawImage(s.c, 0, RES * .5, RES, RES * .5, x * T - ox, (y + .5) * T - oy, T, T * .5); } };
  const man = (spr, x, y, bob) => { if (spr) g.drawImage(spr.c, x * T - ox - T * .06, (y + .94) * T - oy - T * 1.56 * puff(x, y) - bob, T * 1.12, T * 1.12 * 1.55 * .9 * puff(x, y)); };
  for (const s of sacks) if (!S.got[s.key] && s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) L1.push([s.y - .1, () => { const a = s.pic ? lazy('sw_' + s.pic, q => raster(q, wrap(SART[s.pic][2](), 1, 1), 1, 1)) : SPR.sack; if (a) g.drawImage(a.c, s.x * T - ox, s.y * T - oy - Math.abs(Math.sin(now / 420 + s.x)) * 3, T, T); if (s.pic) glint((s.x + .8) * T - ox, (s.y + .2) * T - oy, T * .26 * (.62 + .38 * Math.sin(now / 340))); }]);
  for (const n of npcs) { if (n.x < x0 - 1 || n.x > x1 + 2 || n.y < y0 - 1 || n.y > y1 + 3) continue;
    if (n.kind === 'gate') { if (n.first && !isOpen(n.to)) { const s = SPR[n.v ? 'gatev' : 'gate']; L1.push([n.y + (n.v ? 2.1 : 0), () => n.v ? g.drawImage(s.c, (n.x - .1) * T - ox, (n.y - .55) * T - oy, T * 1.2, T * 2.9) : g.drawImage(s.c, n.x * T - ox, (n.y - .25) * T - oy, T * 2, T * 1.3)]); } continue; }
    if (n.kind === 'legend') { const id = legendIn(n.zone); if (id) { const s = critSpr({ id, lv: 1 }), d = DEX[id]; L1.push([n.y, () => { const b = Math.sin(now / 620) * T * .07, X = (n.x + .5) * T - ox, Y = (n.y + 1) * T - oy, R0 = T * (2.5 + Math.sin(now / 500) * .15), gr = g.createRadialGradient(X, Y - T * 1.6, 0, X, Y - T * 1.6, R0); gr.addColorStop(0, d.glow + 'aa'); gr.addColorStop(1, d.glow + '00'); g.fillStyle = gr; g.fillRect(X - R0, Y - T * 1.6 - R0, R0 * 2, R0 * 2); if (s) g.drawImage(s.c, X - T * 2.1, Y - T * 3.95 - b, T * 4.2, T * 4.2); }]); } continue; }
    if (n.kind === 'gang') { drawGang(n, now, ox, oy, L1, man, crop); continue; }
    if (n.hidden) continue; const spr = manSpr(n.look, n.dir, 0); L1.push([n.y, () => { man(spr, n.x, n.y, Math.sin(now / 500 + n.x) * 1); crop(n.x, n.y); if (n.alert || n.kind === 'trainer' && !S.beat[n.key] || n.kind === 'judge' && !S.ribbons.includes(n.key) || n.kind === 'caller' && !owns(n.gang) || n.kind === 'nana' && (!S.party.length || S.ribbons.length >= 3 && !swims()) || n.kind === 'street' && n.ev.kind === 'nosey' && !ROOMS.done(n.ev)) { const bx = (n.x + .5) * T - ox, by = (n.y - .78) * T - oy - Math.abs(Math.sin(now / 260)) * 5, k = n.alert ? 1.5 : 1; g.fillStyle = K; g.beginPath(); g.arc(bx, by, 11.5 * k, 0, 7); g.fill(); g.fillStyle = n.kind === 'judge' || n.kind === 'nana' ? '#ffcf33' : n.kind === 'caller' ? GANGS[n.gang].c : '#ff3d6a'; g.beginPath(); g.arc(bx, by, 9 * k, 0, 7); g.fill(); g.fillStyle = n.kind === 'judge' || n.kind === 'nana' ? K : '#fff'; g.beginPath(); g.roundRect(bx - 1.7 * k, by - 5.5 * k, 3.4 * k, 6.5 * k, 1.5); g.roundRect(bx - 1.7 * k, by + 2.4 * k, 3.4 * k, 3.4 * k, 1.5); g.fill(); } }]); }
  const lead = S.party.find(m => m.hp > 0), tl = P.tail, moving = P.t < 1;
  if (lead && tl && (tl.x !== S.x || tl.y !== S.y)) { const s = critSpr(lead), x = ease(tl.fx, tl.x, P.t), y = ease(tl.fy, tl.y, P.t), b = moving ? Math.abs(Math.sin(P.t * Math.PI)) * T * .12 : Math.sin(now / 400) * 1.2; if (s && wet(Math.round(x), Math.round(y))) L1.push([y - .01, () => { const X = (x + .5) * T - ox, k = DEX[lead.id].legend ? 1.9 : DEX[lead.id].pic ? 1.7 : 1; afloat(x, y, now, ox, oy, () => { g.save(); g.translate(X, (y + 1) * T - oy - (calm ? 0 : Math.sin(now / 420) * T * .03)); if (tl.f) g.scale(-1, 1); g.drawImage(s.c, -T * .52 * k, -T * 1.04 * k, T * 1.04 * k, T * 1.04 * k); g.restore(); }, .36 * k); }]); else if (s) L1.push([y - .01, () => { g.fillStyle = '#2a183638'; g.beginPath(); g.ellipse((x + .5) * T - ox, (y + .92) * T - oy, T * .32, T * .1, 0, 0, 7); g.fill(); g.save(); g.translate((x + .5) * T - ox, (y + .98) * T - oy - b); if (tl.f) g.scale(-1, 1); { const k = DEX[lead.id].legend ? 1.9 : DEX[lead.id].pic ? 1.7 : 1; g.drawImage(s.c, -T * .52 * k, -T * 1.0 * k, T * 1.04 * k, T * 1.04 * k); } g.restore(); crop(Math.round(x), Math.round(y)); }]); }
  for (const d of drops) { const k = (now - d.t) / 700; if (k >= 1) continue; for (let i = 0; i < 2; i++) ripple((d.x + .5) * T - ox, (d.y + .7) * T - oy, T * (.3 + k * (.7 + i * .5)), 1 - k); }
  const swim = wet(Math.round(px), Math.round(py));
  if (swim) L1.push([py, () => { const X = (px + .5) * T - ox, Y = (py + .66) * T - oy, spr = manSpr(meKey(), S.dir, 0, S.crown), bob = calm ? 0 : Math.sin(now / 420) * T * .035; if (S.dir !== 1) kick(X + (S.dir === 2 ? T * .42 : S.dir === 3 ? -T * .42 : 0), Y - (S.dir ? 0 : T * .1), now, moving); afloat(px, py, now, ox, oy, () => { man(spr, px, py + .22, bob); snorkel(X, Y - T * .76 - bob, S.dir); }); if (S.dir === 1) kick(X, Y + T * .3, now, moving); }]);
  else L1.push([py, () => { const sc = S.ride && SPR[(S.ride === 2 ? 'dirt' : 'scoot') + (S.dir > 1 ? 'S' : 'F')], ride = () => { g.save(); g.translate((px + .5) * T - ox, (py + .98) * T - oy); if (S.dir === 3) g.scale(-1, 1); g.drawImage(sc.c, -T * .55, -T * 1.1, T * 1.1, T * 1.1); g.restore(); }; if (sc && S.dir === 1) ride(); man(manSpr(meKey(), S.dir, !S.ride && moving && P.t < .6 ? 1 : 0, S.crown), px, py, S.ride ? T * .1 + (moving ? Math.sin(now / 40) * 1 : 0) : moving ? Math.abs(Math.sin(P.t * Math.PI)) * T * .06 : 0); if (sc && S.dir !== 1) ride(); crop(S.x, S.y); if (moving) crop(P.fx, P.fy); }]);
  if (popUp) { const s = critSpr({ id: 56, lv: 1 }), a = Math.min(1, (now - popUp.t) / 420), k = calm ? 1 : a < 1 ? 1 + Math.sin(a * Math.PI) * .35 : 1 + Math.sin(now / 90) * .025; if (s) L1.push([popUp.y + .5, () => { const w = T * 1.9 * k * Math.min(1, a * 1.6 + .2), X = (popUp.x + .5) * T - ox + (calm ? 0 : Math.sin(now / 45) * 1.5), Y = (popUp.y + .5) * T - oy - T * .55 * a; g.drawImage(s.c, X - w / 2, Y - w * .86, w, w); }]); }
  L1.sort((a, b) => a[0] - b[0]); for (const [, f] of L1) f();
  const n = mode === 'walk' && facing(), lab = n ? n.kind === 'street' ? ROOMS.label(n) : { stand: 'Shop', door: 'Enter', gate: 'Look', legend: 'Face it', can: dug(n.key) ? 'Empty' : 'Dig' }[n.kind] || 'Talk' : 'Go'; if (lab !== $('bA').dataset.l) { $('bA').dataset.l = lab; $('bA').textContent = n ? lab : 'A'; $('bA').classList.toggle('hot', !!n); }
}

/* ---------- controls ---------- */
/* One finger owns the pad. The middle is neutral, and once a direction is chosen the
   thumb must clearly move onto another arm to change it, so small slips do nothing. */
const pad = $('pad'); let padId = null, padD = -1, nudge = -1;
const paint = () => { for (let i = 0; i < 4; i++) $('a' + i).setAttribute('fill', i === padD ? '#b8f031' : 'none'); };
const padDir = (e, first) => {
  const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, ax = Math.abs(x), ay = Math.abs(y);
  if (Math.max(ax, ay) < .3) return; const d = ax > ay ? x < 0 ? 2 : 3 : y < 0 ? 1 : 0; if (d === padD) return;
  if (padD >= 0) { const now = padD > 1 ? ax : ay, next = padD > 1 ? ay : ax, flip = (d > 1) === (padD > 1); if (!flip && next < now * 1.5 + .08) return; }
  else if (Math.max(ax, ay) < Math.min(ax, ay) * 1.15) return;
  padD = held = d; path = []; if (mode === 'walk' && !busy) nudge = d; paint();
};
const padUp = () => { padId = null; padD = held = -1; paint(); };
pad.addEventListener('pointerdown', e => { e.preventDefault(); if (padId !== null) return; padId = e.pointerId; try { pad.setPointerCapture(e.pointerId); } catch (x) {} path = []; padDir(e); });
pad.addEventListener('pointermove', e => { if (e.pointerId === padId) padDir(e); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(t, e => { if (e.pointerId === padId) padUp(); });
pad.addEventListener('touchstart', e => e.preventDefault(), { passive: false }); addEventListener('contextmenu', e => { if (e.target.tagName !== 'TEXTAREA' && !e.target.closest?.('#mug')) e.preventDefault(); }); addEventListener('blur', () => { padUp(); down.length = 0; });
const pressA = () => { if (evoDone) evoDone(); else if (!$('dlg').hidden) { if (dlgNext) dlgNext(); } else if (mode === 'walk' && !busy) interact(); };
$('wB').onclick = async () => { if (mode !== 'walk' || busy) return; sfx.tap(); if (ROOMS.on) return guard(ROOMS.leave); held = -1; path = []; if (S.party.length) save(true); let a; if (S.party.length && atRisk() && self.ACCOUNT) { a = await say('', ['Stopping for now? Log in to save online, or copy your save the old way.'], ['Log in', 'Copy my save', 'Go back', 'Keep playing']); if (a === 0) { if (await account() !== 'in') return; } else if (a === 1) { await copyCode(); a = 0; } else a -= 2; } else if (S.party.length && atRisk()) { a = await say('', ['Stopping for now? Save your game first, so you can carry on next time.'], ['Save game', 'Go back', 'Keep playing']); if (a === 0) await copyCode(); else a--; } else a = await say('', [S.party.length ? 'Go back to the title screen? Your game is saved.' : 'Go back to the title screen?'], ['Go back', 'Keep playing']); if (a === 0) toTitle(); };
function toTitle() { mode = 'title'; music(null); $('title').hidden = false; titleButtons(); }
$('tripX').onclick = () => { sfx.tap(); soberUp(); }; $('bA').onclick = pressA; $('bM').onclick = () => { if (mode === 'walk' && !busy) { sfx.tap(); openMenu('crew'); } };
const KEYS = { ArrowDown: 0, s: 0, ArrowUp: 1, w: 1, ArrowLeft: 2, a: 2, ArrowRight: 3, d: 3 };
const down = [];
addEventListener('keydown', e => { if (['TEXTAREA', 'INPUT'].includes(e.target.tagName)) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k in KEYS && mode === 'walk') { if (!e.repeat) { down.push(KEYS[k]); if (!busy) nudge = KEYS[k]; } held = KEYS[k] === down[down.length - 1] ? KEYS[k] : held; e.preventDefault(); } else if ([' ', 'Enter', 'z'].includes(k) && !(document.activeElement?.tagName === 'BUTTON' && document.activeElement.offsetParent)) { e.preventDefault(); if (!e.repeat) { skip && mode === 'battle' ? skip() : pressA(); } } else if (['m', 'Escape', 'x'].includes(k)) { if (sheetDone && !$('sx').hidden) sheetDone(); else if (!$('menu').hidden) closeMenu(); else if (mode === 'walk' && !busy) openMenu('crew'); } else if (mode === 'battle' && '1234'.includes(k)) $('bmoves').children[+k - 1]?.click(); });
addEventListener('keyup', e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k in KEYS) { for (let i = down.length; i--;) if (down[i] === KEYS[k]) down.splice(i, 1); held = down.length ? down[down.length - 1] : -1; } });

/* ============================================================  MENUS  ============================================================ */
const WHY = { Street: 'Takes your lunch, then your chain.', Geeked: 'Nobody can catch them, and nobody can put them to sleep.', Stoned: 'Too chill to fight, and calms everyone down.', Trippin: 'Way too much for them, and thinks the roach is beautiful.', Faded: 'Ends the trip, and too numb to care.', Munchies: 'Always wins, and sobers them up.', Drip: 'Hypnotizes them with the shine.', Grimy: 'Got in the food, then on the outfit.' };
const TABS = { crew: 'Squad', bag: 'Pockets', guide: 'Rap Sheet', map: 'Map', more: 'More' }; let tab = 'crew';
$('tabs').innerHTML = Object.entries(TABS).map(([k, n]) => `<button data-t="${k}">${n}</button>`).join(''); $('tabs').onclick = e => { const t = e.target.dataset.t; if (t) { sfx.tap(); openMenu(t); } };
$('mx').onclick = () => { sfx.tap(); closeMenu(); };
function closeMenu() { $('menu').hidden = true; mode = 'walk'; goal(); if (S.party.length) save(); }
const credCard = () => { const r = rank(), q = RANKS[r + 1], a = S.cred >= RANKS[r].at ? RANKS[r].at : 0, g = nextStep(S.cred); return `<button id="credB"><span class="r"><b>${RANKS[r].n}</b><span>${big(S.cred)} cred</span></span><span class="bar xp"><i style="width:${q ? clamp((S.cred - a) / (q.at - a) * 100, 1, 100) : 100}%"></i></span><small>${q ? `${big(q.at - S.cred)} more to ${q.n}` : 'There is nothing above you. Go home'}.</small><span class="bar gb"><i style="width:${clamp(g.pct, 1, 100)}%"></i></span><small>Next gift in ${big(g.left)}. Tap for perks.</small></button>`; };
const credSheet = () => sheet('Street cred', `<p>Win fights to earn it. The Stoopids that fought split it by how much damage each one did, and that goes on your name too. The rest of the squad gets about ${rank() >= 7 ? 20 : 10}%.</p><p class="note" style="margin-top:8px">Small ones pay less, but they always pay something. Beating something bigger than you pays more.</p><p class="note" style="margin-top:8px">On the way to every rank, people leave you little gifts. They never stop, even at the top.</p><p class="note" style="margin-top:8px">Chains, legends and stashes pay extra. Losing a fight or walking away from a trainer costs you some, but you never drop a rank.</p><h3 class="sec">Your name on the street</h3>` + RANKS.map((q, i) => `<div class="row ${i > rank() ? 'cno' : ''}"><div>${q.n}<small>${q.perk}</small></div><span class="ctag ${i === rank() ? 'now' : ''}">${i === rank() ? 'You' : i < rank() ? 'Got it' : big(q.at)}</span></div>`).join('') + '<h3 class="sec">Flex</h3><p>You can Flex on them as many times as you want in a fight. Each one uses your turn and takes 10 to 20% of their full health.</p><p style="margin-top:8px">It only works if your attack is higher than their attack and higher than their defense. The button tells you before you press it. Your <b>first</b> Flex on a wild one has a chance to make it join you instead. After that, a Flex just hurts. If it flops, they laugh and hit harder.</p>');
function openMenu(t) {
  tab = t; mode = 'menu'; held = -1; path = []; $('menu').hidden = false; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t)); const b = $('mb'), H1 = { crew: 'Your squad', bag: 'Pockets', guide: 'Rap Sheet', map: 'Map', more: 'More' }; $('mh').textContent = H1[t]; b.scrollTop = 0;
  if (t === 'crew') { b.innerHTML = S.party.length ? gangCard() + credCard() + (self.BOARD ? '<button id="rkB" class="sun">RANKINGS</button>' : '') + `<p class="note" style="margin-bottom:10px">The first one walks with you and battles first. Tap one to see its moves and put them in order.</p><div class="cards">${S.party.map((m, i) => card(m, 'p' + i, i ? '' : 'lead')).join('')}</div><h3 class="sec">On your couch</h3>${S.box.length ? `<div class="cards">${S.box.map((m, i) => card(m, 'b' + i)).join('')}</div>` : '<p class="note">Anything you bag past six crashes here.</p>'}` : '<p class="note">Nobody yet. Talk to Granny Smoke by the crossroads.</p>'; if ($('rkB')) $('rkB').onclick = async () => { sfx.tap(); await rankings(); }; if ($('credB')) $('credB').onclick = async () => { sfx.tap(); await credSheet(); }; if ($('gangB')) $('gangB').onclick = async () => { sfx.tap(); if (await gangSheet()) openMenu('crew'); }; b.querySelectorAll('.card').forEach(c => c.onclick = async () => { sfx.tap(); const k = c.dataset.i, L0 = k[0] === 'p' ? S.party : S.box; await monSheet(L0[+k.slice(1)], L0); openMenu('crew'); }); }
  if (t === 'bag') {
    const have = Object.keys(ITEMS).filter(k => S.bag[k] > 0), full = Math.max(0, Math.ceil((600000 - (Date.now() - S.chef)) / 60000)), row = k => { const i = ITEMS[k], more = i.low && S.low ? ` ${S.low} steps left on the last one.` : i.glit && S.glit ? ` ${S.glit} steps of glitter left.` : '', on = i.ride && S.ride === i.ride;
      return itemRow(k, i.ball || i.auto ? '' : i.fight ? '<small class="only">In a fight</small>' : `<button data-k="${k}" class="sun"${i.chef && full ? ' disabled' : ''}>${i.acid ? 'Take it' : i.ride ? on ? 'Park it' : 'Ride' : i.glit || i.low ? 'Put it on' : i.chef ? full ? `${full} min` : 'Eat' : 'Use'}</button>`, { n: i.one ? '' : `, ${S.bag[k]} left`, more }); };
    b.innerHTML = `<h3 style="font-size:18px">${big(S.coins)} bread</h3>` + (have.length ? Object.keys(SHELF).map(c => { const l = have.filter(k => ITEMS[k].cat === c); return l.length ? `<h3 class="sec">${SHELF[c]}</h3>` + l.map(row).join('') : ''; }).join('') : '<p class="note">Empty. Corner stores sell all kinds of things, and people hide stuff in the garbage cans.</p>') + (S.crate ? `<h3 class="sec">Under your arm</h3><div class="row"><div>Mystery crate<small>${S.crate} more step${S.crate === 1 ? '' : 's'} until it wakes up. It is breathing.</small></div></div>` : '') + `<h3 class="sec">Chains, ${S.ribbons.length} of ${RIBBON_ORDER.length}</h3><div class="rib">${RIBBON_ORDER.map(r => `<span class="${S.ribbons.includes(r) ? '' : 'no'}" style="background:${mix(JUDGES[r].c, '#2a1836', .3)}">${JUDGES[r].ribbon}</span>`).join('')}</div>${nextBoss() ? `<p class="note" style="margin-top:8px">${nextBoss().owed ? `${nextBoss().n} still owes you one. Go talk to them in` : `Next one: ${nextBoss().n} in`} ${nextBoss().at}.</p>` : ''}<h3 class="sec">Badge</h3><div class="rib"><span class="${S.beat.Bbadge ? '' : 'no'}" style="background:#a8540c">Street Badge</span></div><p class="note" style="margin-top:8px">From the Rec Center. It is not a chain, so it does not open roads.</p>`;
    b.querySelectorAll('[data-k]').forEach(x => x.onclick = async () => { sfx.tap(); const k = x.dataset.k, i = ITEMS[k];
      if (i.acid) { if (TRIP.on()) { x.textContent = 'Already on one'; return; } S.bag[k]--; closeMenu(); return trip(); }
      if (i.ride) { S.ride = S.ride === i.ride ? 0 : i.ride; closeMenu(); return toast(S.ride === 2 ? 'BRAP BRAP BRAP. Everybody on the block is looking out the window.' : S.ride ? 'You are on the scooter. Act natural.' : 'You parked it. It will not be there long.', 2400); }
      if (i.low) { if (S.low > i.low / 2) { x.textContent = 'Still good'; return; } S.bag[k]--; S.low = i.low; closeMenu(); return toast(k === 'stache' ? 'You are Steve now. Steve has no enemies. 500 steps.' : 'You are Gary from Ohio for 120 steps. Nobody will bother you.', 3000); }
      if (i.glit) { if (S.glit > i.glit / 2) { x.textContent = 'Still sparkly'; return; } S.bag[k]--; S.glit = i.glit; sfx.shine(); closeMenu(); return toast(`You are covered in it. You will be finding it for years. ${i.glit} steps.`, 3000); }
      if (i.chef) { if (Date.now() - S.chef < 600000) return; S.chef = Date.now(); S.party.forEach(heal); sfx.heal(); save(true); toast('He cooked. Your whole squad is healed.', 2400); return openMenu('bag'); }
      if (i.squad) { if (!canUse(k)) { x.textContent = 'All full'; return; } useItem(k); sfx.heal(); save(true); toast('Everybody got a plate.', 2000); return openMenu('bag'); }
      const m = await chooseMon('Use ' + i.n + ' on', m => canUse(k, m)); if (m) { const f = stageOf(m); useItem(k, m); sfx.heal(); if (i.up !== undefined) { sfx.up(); save(true); toast(`${nm(m)} got 3% more ${['health', 'attack', 'defense', 'speed'][i.up]}. That is ${m.up[i.up]} of ${GYMMAX}.`, 2600); } if (i.level) { save(true); toast(`${nm(m)} is level ${m.lv} now. It is sweating.`, 2400); if (stageOf(m) > f) { closeMenu(); return guard(catchUp); } } } openMenu('bag'); }); }
  if (t === 'guide') { setTimeout(() => $('mugW') && ($('mugW').onclick = () => { sfx.tap(); mugWall(); }), 0); b.innerHTML = `<p class="note" style="margin-bottom:10px">${nCaught()} of ${ROSTER.length} bagged, ${Object.keys(S.seen).length} seen. ${nForms()} of ${EVO_COUNT} evolved forms.</p><button id="mugW" class="sun">Your mugshots${S.busts ? `, ${S.busts}` : ''}</button><div class="gd">${ROSTER.map(c => `<button data-g="${c.id}" class="${S.caught[c.id] ? 'has' : S.seen[c.id] ? '' : 'un'}">${sprite(c.id)}${S.seen[c.id] ? c.name : '#' + c.id}</button>`).join('')}</div><h3 class="sec">What beats what</h3>${Object.entries(TYPES).filter(([k]) => k !== 'Plain').map(([k, v]) => `<div class="row"><div>${tag(k)} beats ${v.beats.map(tag).join(' ')}<small>${WHY[k]}</small></div></div>`).join('')}`; b.querySelectorAll('[data-g]').forEach(x => x.onclick = () => { sfx.tap(); const id = +x.dataset.g; sheet(S.seen[id] ? DEX[id].name : 'Number ' + id, S.seen[id] ? guideCard(id) : `<p>Never seen it.</p><p class="note">Word is: ${foundIn(id)}.</p>`); }); }
  if (t === 'map') { const here = zoneAt(S.x, S.y).id; b.innerHTML = `<div id="mapW"><canvas id="mini"></canvas><div id="mapO"></div></div><button id="bossB"></button><p id="mapN" class="note" role="status" style="margin:12px auto 10px"></p><div class="mapg">${[...Array(GY).keys()].flatMap(y => [0, 1, 2, 3].map(x => { const z = Object.values(ZONES).find(z => z.gx === x && z.gy === y), v = S.visited[z.id], j = JUDGES[z.id]; return `<button data-z="${z.id}" class="${here === z.id ? 'here' : ''}" style="background:${v ? mix(z.pal.g, '#ffffff', .35) : '#d8cfe0'}" ${S.party.length ? '' : 'disabled'}${v ? '' : ` data-un="${isOpen(z.id) ? 'open' : 'shut'}"`}><b>${v ? z.n : 'Unknown'}</b><span>${z.id === 'stoop' ? 'Home' : `Lv ${z.lv[0]}-${z.lv[1]}`}</span><span>${here === z.id ? 'Here' : !v ? isOpen(z.id) ? '<i class="mg" style="background:#b8f031">Open now</i>' : `Needs ${chains(WAYS[z.id][2])}` : z.gang && v ? owns(z.gang) ? 'Your turf' : `<i class="mg" style="background:${GANGS[z.gang].c}">Gang turf</i>` : j ? S.ribbons.includes(z.id) ? 'Chain won' : 'Boss' : '&nbsp;'}</span></button>`; })).join('')}</div>`; mini(); bossMap(b); b.querySelectorAll('[data-z]').forEach(x => x.onclick = async () => { sfx.tap(); if (x.dataset.un) return toast(isOpen(x.dataset.z) ? `That road is open. ${wayTo(x.dataset.z)}` : `Still closed. It opens with ${chains(WAYS[x.dataset.z][2])} and you have ${S.ribbons.length}.`, 3200); closeMenu(); const u = await flash(); go(...ZONES[x.dataset.z].home); P.zone = null; arrive(); u(); }); }
  if (t === 'more') {
    const where = self.ACCOUNT && newer ? 'On hold until you pick which game to keep, below.' : self.ACCOUNT?.in && !cloudOk ? 'Only on this device right now. It goes to your account as soon as it can.' : cloudOk ? 'Saves to your account by itself while you play.' : self.APP ? 'Saved on this iPhone, and included in your iPhone backups.' : 'Only kept in this browser, which may forget it when you close the game. Press Save game before you stop.' + (self.ACCOUNT ? ' Or log in, and it saves by itself.' : '');
    b.innerHTML = `<div class="row"><div>Sound<small>Effects and music</small></div><button id="oS">${S.mute ? 'Off' : 'On'}</button></div><div class="row"><div>Music</div><button id="oM">${S.music ? 'On' : 'Off'}</button></div>${self.buzz ? `<div class="row"><div>Vibration</div><button id="oB">${S.buzz === false ? 'Off' : 'On'}</button></div>` : ''}<div class="row"><div>Saving<small>${where}</small></div><button id="oV" class="sun">Save game</button></div>${logins() ? `<div class="row"><div>Account<small id="oAe"></small></div><button id="oA" class="sun">${self.ACCOUNT?.in ? 'Manage' : 'Log in'}</button></div>` : ''}${S.party.length ? `<div class="row"><div>The Daily Drop<small>${dailyReady() ? 'Today\'s box is waiting for you' : `You got today's. ${7 - S.daily.n ? `${7 - S.daily.n} more until the big one` : 'New week tomorrow'}`}</small></div><button id="oD" class="${dailyReady() ? 'sun' : ''}">${dailyReady() ? 'Open it' : 'Look'}</button></div><div class="row"><div>Your gang<small>${S.gang ? safe(S.gang.n) : 'Pick a name and a style'}</small></div><button id="oG" class="sun">${S.gang ? 'Change it' : 'Start one'}</button></div>${S.look || S.beat.Bfit ? `<div class="row"><div>Your clothes<small>${ROOMS.CLOSET.count()} of ${Object.keys(FITS).length} outfits, from Fit Happens in Landlord Towers</small></div><button id="oW" class="sun">Change</button></div>` : ''}` : ''}<div class="row"><div>Have a saved game?<small>Paste it to carry on from there</small></div><button id="oL">Load game</button></div>${newer ? '<div class="row"><div>Newer save found<small>From another device. Loading it replaces this one.</small></div><button id="oN" class="tom">Load it</button></div>' : ''}<h3 class="sec">How to play</h3><p>Hold the arrows to walk, or tap a spot to go there. Walk in the tall weeds to meet wild Stoopids. Rough them up first, then press Bag it.</p><p style="margin-top:8px">Four gangs run the bottom of the city, starting south of Blaze Park once you have a chain. Look for their colors and spray paint. If they see you they run up on you, so fight, outrun them or use a fake ID. Beat a whole crew and then their boss, and the turf is yours: they pay you, back you up and let you wear their colors.</p><p style="margin-top:8px">Walk up to a door to go inside. Main Block has the Corner Bodega, the Barbershop (free healing), the Laundromat and a pawn shop. The Rec Center is in Blaze Park, and there is a station under the Old Subway if you live that long. Back or the exit mat takes you out.</p><p style="margin-top:8px">Main Block also has a loose hydrant, a double-parked car, a very nosy neighbor and a guy with a coin. Dumpsters and mattresses around the city might jump you.</p><p style="margin-top:8px">Every area has a manhole. Find the flashlight somebody threw out in the Junkyard, and stepping on one lets you climb down into the sewers. The tunnels come out nowhere near where you went in. Sludge down there works like the weeds, and there are things in there you cannot get anywhere else.</p><p style="margin-top:8px">When your whole squad gets knocked out you get booked, and the mugshot goes on your Rap Sheet page. Save it and send it to people.</p><p style="margin-top:8px">Garbage cans with a sparkle have something in them. Walk up and press Dig, or tap the can. Mostly junk, sometimes bread or an item, and every so often somebody\'s whole stash. Take it and the owner might show up. Cans fill back up in about five minutes.</p><p style="margin-top:8px">Every now and then a wild Stoopid is shiny, with a star by its name. On an acid tab you run into them about four times as often, and some are hiding in the weeds. Get close and their tracks glow rainbow. Follow them before the trip wears off.</p><p style="margin-top:8px">In a fight, the faster one goes first, then you take turns, one each. Using an item, swapping or throwing a bag counts as your turn. Fast ones also dodge now and then.</p><p style="margin-top:8px">Winning earns street cred. Whoever did the damage gets most of it, split by how much each one did, and the rest of your squad gets about 10%. Bring in the ones you want to level up. It builds your own name, too. A bigger name means cheaper stores, more bread and a better Flex. Tap your rank at the top of the Squad page to see it all.</p><p style="margin-top:8px">Every patch of weeds has its own few kinds, so wander off the road. The five legends are different: each hides in one spot and you have to walk up and start something.</p><p style="margin-top:8px">The three starters evolve twice, and Jay and Woofer evolve once. The rest get certified at level 16 and go full OG at 32, which makes them stronger. Corner stores heal your squad for free. If everyone gets knocked out you wake up at the last store you used.</p><h3 class="sec">Bad effects</h3>${[['burn', 'Loses health every turn, even after the fight.'], ['sick', 'Same, but grosser.'], ['green', 'Misses a lot more.'], ['para', 'Hits a lot weaker.'], ['tweak', 'Hits harder, but loses a little health every turn.'], ['sleep', 'Misses one turn. Only works once per fight.']].map(([k, t]) => `<div class="row"><div>${stTag({ st: { k } })}<small style="margin-top:3px">${t}</small></div></div>`).join('')}${self.APP ? '' : '<p style="margin-top:8px">On a keyboard, use the arrow keys, Space to talk, 1 to 4 for moves and M for the menu.</p>'}<div class="btns">${self.APP ? '<button id="oP">Privacy policy</button><button id="oC">Credits</button>' : ''}<button id="oR">Erase and start over</button></div>`;
    if ($('oA')) { $('oAe').textContent = self.ACCOUNT?.in ? ACCOUNT.email : 'Save online and play anywhere'; $('oA').onclick = async () => { sfx.tap(); const r = await account(); if (['out'].includes(r)) { closeMenu(); toTitle(); } else if (!$('menu').hidden) openMenu('more'); }; }
    $('oS').onclick = () => { S.mute = !S.mute; sfx.tap(); openMenu('more'); }; $('oM').onclick = () => { S.music = !S.music; sfx.tap(); openMenu('more'); }; $('oV').onclick = async () => { if (!S.party.length) { $('oV').textContent = 'Pick a Stoopid first'; return; } await copyCode(); openMenu('more'); };
    $('oL').onclick = async () => { sfx.tap(); if (await loadCode() === true) { closeMenu(); paintGang(); go(S.x, S.y, S.dir); P.zone = null; goal(); toast('Your game is loaded.'); } };
    if ($('oN')) $('oN').onclick = () => { if (self.ACCOUNT) { sfx.tap(); return settle(newer).then(() => { if (!$('menu').hidden) openMenu('more'); }); } adopt(newer); newer = null; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} closeMenu(); go(S.x, S.y, S.dir); P.zone = null; };
    if ($('oD')) $('oD').onclick = async () => { sfx.tap(); await daily(); openMenu('more'); };
    if ($('oW')) $('oW').onclick = async () => { sfx.tap(); await ROOMS.CLOSET.mirror(); openMenu('more'); };
    if ($('oG')) $('oG').onclick = async () => { sfx.tap(); await gangSheet(); openMenu('more'); };
    if ($('oB')) $('oB').onclick = () => { S.buzz = S.buzz === false; sfx.tap(); openMenu('more'); };
    if ($('oP')) { $('oP').onclick = () => { sfx.tap(); sheet('Privacy policy', self.APP.privacy); }; $('oC').onclick = () => { sfx.tap(); sheet('Credits', self.APP.credits); }; }
    $('oR').onclick = async () => { sfx.tap(); if (!await sureErase()) return; newer = null; const keep = { mute: S.mute, music: S.music, buzz: S.buzz }; { const a = alias(); S = Object.assign(fresh(), keep); if (a) S.alias = a; } try { localStorage.removeItem(KEY); } catch (e) {} self.onSave?.(''); if (self.ACCOUNT?.in) ACCOUNT.write({ json: '', at: Date.now() }).catch(() => {}); closeMenu(); paintGang(); go(S.x, S.y, 1); P.zone = null; goal(); };
  }
}
/* everybody who runs a block: the Block Bosses and the gang leaders, where they stand and if you beat them */
const bigShots = () => npcs.filter(n => n.kind === 'judge' || n.kind === 'caller').map(n => { const g = n.kind === 'caller' && GANGS[n.gang], d = g ? g.boss : JUDGES[n.key], z = zoneAt(n.x, n.y); return { n, z, g, name: d.n, c: g ? g.c : d.c, lv: Math.max(...d.team.map(t => t[1])), won: g ? owns(n.gang) : S.ribbons.includes(n.key), owed: g ? !!S.beat['G' + n.gang] && !owns(n.gang) : owedChain(n.key) }; });
let bossOn = false;
/* the Show bosses button on the map. The faces go in their own layer on top of the whole map, dark areas too.
   They blink once a second. Solid: still has to be beaten. See-through with a check: done */
function bossMap(b) {
  const O = b.querySelector('#mapO'), B = b.querySelector('#bossB'), N = b.querySelector('#mapN'), all = bigShots(), left = all.filter(q => !q.won).length;
  const draw = () => {
    B.textContent = bossOn ? 'Hide bosses' : 'Show bosses'; B.className = bossOn ? '' : 'sun'; B.setAttribute('aria-pressed', bossOn);
    N.textContent = !bossOn ? 'Red is you, white dots are corner stores, blue dots are buildings you can walk into and yellow dots are Block Bosses. Dots in other colors are gang hideouts. Tap a place you have been to hop there.' : left ? `${left} left to beat. The solid ones still run their block. The see-through ones are done. Tap a face to see who it is.` : 'You beat every single one of them. The whole city is yours.';
    O.innerHTML = bossOn ? all.map((q, i) => `<button class="bk${q.won ? ' won' : ''}" data-i="${i}" aria-label="${q.name}, ${q.won ? 'beaten' : 'not beaten yet'}" style="left:clamp(18px,${(q.n.x + .5) / W * 100}%,100% - 18px);top:clamp(18px,${(q.n.y + .5) / H * 100}%,100% - 18px)"><span style="background:${q.c}"><svg viewBox="10 -16 80 80" aria-hidden="true">${person(q.n.look, 0, 0)}</svg>${q.won ? '<i><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5l4.2 4.2L16 6" fill="none" stroke="#1c1030" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg></i>' : ''}</span></button>`).join('') : '';
  };
  B.onclick = () => { sfx.tap(); bossOn = !bossOn; draw(); };
  O.onclick = e => { const x = e.target.closest('.bk'); if (!x) return; sfx.tap(); const q = all[+x.dataset.i], at = (/(Market|Blocks|Strip)$/.test(q.z.n) && !/^The /.test(q.z.n) ? 'the ' : '') + q.z.n; O.querySelectorAll('.bk').forEach(y => y.classList.toggle('pick', y === x)); N.innerHTML = `<b>${q.name}</b>. ${q.g ? `Runs ${q.g.n.replace('The', 'the')} in ${at}`.replace(/\.$/, '') : `Block Boss of ${at}, ${JUDGES[q.n.key].type}`}. ${q.won ? 'Beaten already.' : q.owed ? `You beat them, but you never got your ${q.g ? 'turf' : 'chain'}. Go talk to them.` : `Goes up to level ${q.lv}. Not beaten yet.${S.visited[q.z.id] ? '' : isOpen(q.z.id) ? ` ${wayTo(q.z.id)}` : ` That road opens with ${chains(WAYS[q.z.id][2])}.`}`}`; };
  draw();
}
function mini() { const c = $('mini'), q = c.getContext('2d'), s = 6; c.width = W * s; c.height = H * s; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const z = zoneAt(x, y), secret = z.lair && Math.abs(x - z.lair[0]) < 4 && Math.abs(y - z.lair[1]) < 4, t = secret ? [GROUND, CROP, GROUND, WALL][Math.floor(hash(x >> 1, y >> 1, 3) * 4)] : at(x, y), p = z.pal; q.fillStyle = !S.visited[z.id] ? '#4a3d58' : t === PATH || t === GATE ? p.p : t === WATER ? p.w : t === WALL ? mix(p.mid, '#2a1836', .25) : t === CROP ? mix(p.g2, '#2a1836', .28) : t === SOLID || t === DOOR ? '#ff3d6a' : p.g; q.fillRect(x * s, y * s, s, s); } const dot = (x, y, r, f) => { q.beginPath(); q.arc((x + .5) * s, (y + .5) * s, r, 0, 7); q.fillStyle = f; q.fill(); q.lineWidth = 3; q.strokeStyle = '#2a1836'; q.stroke(); }; for (const n of npcs) if (S.visited[zoneAt(n.x, n.y).id]) { if (n.kind === 'stand') dot(n.x, n.y, 9, '#fff'); if (n.kind === 'judge') dot(n.x, n.y, 10, '#ffcf33'); if (n.kind === 'caller') dot(n.x, n.y, 10, GANGS[n.gang].c); } for (const k in DOORS) { const [x, y] = k.split(',').map(Number); if (S.visited[zoneAt(x, y).id]) dot(x, y, 10, '#38c8ff'); } dot(S.x, S.y, 13, '#ff3d6a'); }
const bars = (id, m) => ['Health', 'Attack', 'Defense', 'Speed'].map((n, i) => `<div class="st"><span>${n}</span><div class="bar"><i style="width:${m ? Math.min(100, Math.sqrt(stat(m, i) / (i ? 175 : 240)) * 100) : DEX[id].base[i] / 1.36}%;background:${tcol(DEX[id].type)}"></i></div><span>${m ? stat(m, i) : DEX[id].base[i]}</span></div>`).join('');
const evoRow = id => DEX[id].evo ? `<h3 class="sec">Evolution</h3><div class="evo">${[DEX[id], ...DEX[id].evo].map((e, f) => { const k = f ? S.forms[id + '.' + f] : 1; return `<div class="${k ? '' : 'un'}">${sprite(id, { stage: f })}<b>${k ? e.name : 'Unknown'}</b><small>${f ? 'Level ' + e.lv : 'Start'}</small></div>`; }).join('')}</div>` : '';
const guideCard = (id, m) => { const c = DEX[id], w = m ? form(m) : c, weak = Object.keys(TYPES).filter(t => TYPES[t].beats.includes(c.type)); return `<div class="hero${c.legend || c.pic ? ' big' : ''}"><div>${sprite(id, m ? { stage: stageOf(m), gold: m.gold } : {})}</div><div><h3 style="font-size:20px;overflow-wrap:anywhere">${w.name}</h3><p>${c.legend ? c.title + '. ' : `Number ${id}. `}${c.fruit}. ${tag(c.type)}</p></div></div><p style="margin-top:10px">${w.dex}</p>${evoRow(id)}<h3 class="sec">Strengths</h3>${bars(id, m)}<p style="margin-top:12px">Signature move: ${c.sig.n}. ${moveText('sig' + id)}</p>${c.odd ? `<p style="margin-top:8px">It also knows a move it should not: ${c.odd.n}. ${moveText('odd' + id)}</p>` : ''}<p style="margin-top:8px">Watch out for ${weak.map(tag).join(' ') || 'nothing much'}. Strong against ${TYPES[c.type].beats.map(tag).join(' ')}.</p><p class="note" style="margin-top:8px">Found: ${foundIn(id) || 'Granny Smoke\'s stoop'}.</p>`; };
/* the moves it brings to a fight, laid out just like the fight screen. Hold one and slide it onto another and they trade places */
function moveGrid(b, m) {
  const G = b.querySelector('#mvG'), N = b.querySelector('#mvT'), at = () => [...G.children]; let d = null, dropped = 0;
  const tip = () => { N.textContent = m.moves.length > 1 ? 'Hold a move and slide it to where you want it. Tap one to see what it does.' : 'This is what you get in a fight. Tap it to see what it does.'; };
  const draw = () => { d = null; G.innerHTML = m.moves.map((id, i) => moveBtn(id, i)).join(''); tip(); };
  const trade = (i, j) => { [m.moves[i], m.moves[j]] = [m.moves[j], m.moves[i]]; sfx.item(); draw(); N.textContent = `${MOVES[m.moves[j]].n} is ${m.moves.length > 2 ? ['top left', 'top right', 'bottom left', 'bottom right'][j] : ['on the left', 'on the right'][j]} now.`; save(true); };
  const lift = () => { if (!d || d.on || d.off || m.moves.length < 2) return; clearTimeout(d.t); d.on = 1; d.r = at().map(x => x.getBoundingClientRect()); d.el.classList.add('lift'); sfx.tap(); };
  const aim = j => { if (j === d.j) return; d.j = j; at().forEach((x, k) => { if (k !== d.i) x.style.transform = k === j ? `translate(${d.r[d.i].left - d.r[k].left}px,${d.r[d.i].top - d.r[k].top}px)` : ''; }); };
  G.onpointerdown = e => { const el = e.target.closest('.mv'); if (!el || d || e.button) return; const i = +el.dataset.i; d = { p: e.pointerId, el, i, j: i, x: e.clientX, y: e.clientY, t: setTimeout(lift, 220) }; try { el.setPointerCapture(e.pointerId); } catch (x) {} };
  G.onpointermove = e => { if (!d || e.pointerId !== d.p || d.off) return; const x = e.clientX - d.x, y = e.clientY - d.y;
    /* a quick swipe up or down is somebody scrolling the page, so let them. Sideways, or after a hold, it is a move being dragged */
    if (!d.on) { if (Math.hypot(x, y) < 8) return; if (e.pointerType !== 'mouse' && Math.abs(y) > Math.abs(x)) { clearTimeout(d.t); d.off = 1; return; } lift(); if (!d.on) return; }
    d.el.style.transform = `translate(${x}px,${y}px) scale(1.05)`; const j = d.r.findIndex(r => e.clientX > r.left - 5 && e.clientX < r.right + 5 && e.clientY > r.top - 5 && e.clientY < r.bottom + 5); aim(j < 0 ? d.i : j); };
  const drop = ok => { if (!d) return; clearTimeout(d.t); const { on, i, j, el } = d; d = null; if (!on) return; dropped = Date.now(); if (ok && i !== j) return trade(i, j); el.classList.remove('lift'); at().forEach(x => { x.style.transform = ''; }); };
  G.onpointerup = e => { if (d && e.pointerId === d.p) drop(1); }; G.onpointercancel = e => { if (d && e.pointerId === d.p) drop(0); };
  G.addEventListener('touchmove', e => { if (d && d.on && e.cancelable) e.preventDefault(); }, { passive: false }); G.oncontextmenu = e => e.preventDefault();
  G.onclick = e => { const el = e.target.closest('.mv'); if (!el || Date.now() - dropped < 350) return; sfx.tap(); const id = m.moves[+el.dataset.i]; N.innerHTML = `<b>${MOVES[id].n}.</b> ${moveText(id)}`; };
  /* with a keyboard: the arrows slide the one you are on */
  G.onkeydown = e => { const el = e.target.closest('.mv'), i = el ? +el.dataset.i : -1, j = { ArrowLeft: i % 2 ? i - 1 : -1, ArrowRight: i % 2 ? -1 : i + 1, ArrowUp: i - 2, ArrowDown: i + 2 }[e.key]; if (!el || j === undefined) return; e.preventDefault(); if (j < 0 || j >= m.moves.length) return; trade(i, j); at()[j].focus(); };
  draw(); return draw;
}
/* ---------- the daily drop ----------
   One box a day, seven boxes, then it starts over. Miss a day and you keep your spot.
   Everything in them grows with your chains. DROP7 is about two hours of bread at that point in the game,
   and the big one on day seven is worth that much whichever way you take it */
const dayKey = (add = 0) => { const d = new Date(Date.now() + add * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const DROP7 = [1000, 2000, 2800, 3800, 5500, 7000, 8500, 10000, 12000];
const DROPS = {
  2: [['basket', 5], ['picnic', 3], ['doggy', 3], ['blue', 2], ['blue', 3], ['golden', 2], ['golden', 3], ['duffel', 2], ['duffel', 2]],
  3: [['food', 4], ['slice', 3], ['bec', 1], ['feed', 2], ['rice', 1], ['rice', 2], ['salts', 2], ['plate', 1], ['plate', 1]],
  5: [['ski', 2], ['brass', 2], ['phone', 1], ['taser', 2], ['gummy', 2], ['rocket', 1], ['rocket', 2], ['uncle', 1], ['uncle', 1]],
  6: [['acid', 2], ['acid', 2], ['acid', 3], ['acid', 3], ['glitter', 1], ['glitter', 1], ['protein', 1], ['glitter', 1], ['eggs', 1]]
};
const DUFFEL = [
  [['basket', 8], ['food', 6], ['blunt', 2]], [['picnic', 5], ['slice', 4], ['brass', 2]], [['doggy', 5], ['bec', 2], ['phone', 1]], [['blue', 4], ['feed', 2], ['taser', 2], ['acid', 2]], [['golden', 3], ['rice', 2], ['gummy', 2]],
  [['golden', 4], ['salts', 2], ['rocket', 2]], [['duffel', 3], ['rocket', 2], ['protein', 1]], [['duffel', 3], ['plate', 1], ['uncle', 1], ['protein', 1]], [['body', 2], ['plate', 1], ['eggs', 1], ['uncle', 1]]];
const BREAD = `<svg viewBox="-8 -8 116 116" aria-hidden="true">${B('M12 40C2 14 30 6 50 10C70 6 98 14 88 40V84Q88 92 80 92H20Q12 92 12 84Z', '#e8b060', '#a8701c', F('M20 42C12 22 34 16 50 20C66 16 88 22 80 42V84H20Z', '#ffe2a8') + TX(50, 74, 46, '$', '#a8701c'))}</svg>`;
const dailyReady = () => S.party.length > 0 && dayKey() > S.daily.d, tier = () => Math.min(8, S.ribbons.length);
/* what is in the box on that day */
const dropFor = n => { const c = tier(); if (n === 1 || n === 4) { const b = Math.round(DROP7[c] / (n === 1 ? 8 : 4) / 25) * 25; return { pic: BREAD, t: `${big(b)} bread`, take: () => { S.coins += b; } }; } if (n === 7) return { pic: '<svg viewBox="-8 -8 116 116" aria-hidden="true">' + B('M10 40H90V92H10Z', '#b06af0', '#6a3ab0', F('M42 36h16v60h-16Z', '#ffe14a')) + B(bx(4, 26, 92, 20, 4), '#c48aff', '#6a3ab0', F('M42 20h16v30h-16Z', '#ffe14a')) + B('M50 26C30 26 20 4 34 4C44 4 50 16 50 26C50 16 56 4 66 4C80 4 70 26 50 26Z', '#ffe14a', '#c98a12', '') + '</svg>', t: 'The big one' }; const [k, q] = DROPS[n][c]; return { pic: itemPic(k), t: `${q > 1 ? q + ' x ' : ''}${ITEMS[k].n}`, take: () => give(k, q) }; };
async function daily() {
  const ready = dailyReady(), now = ready ? S.daily.n % 7 + 1 : 0, had = ready ? now - 1 : S.daily.n;
  const took = await sheet('The Daily Drop', `<p class="note">Somebody leaves a box on your stoop every day. Nobody knows who. Open all seven and the last one is a big one. Miss a day and you keep your spot.</p><div class="drops">${[1, 2, 3, 4, 5, 6, 7].map(n => { const q = dropFor(n); return `<div class="drop${n === 7 ? ' last' : ''}${n <= had ? ' got' : n === now ? ' now' : ''}"><small>${n === now ? 'Today' : 'Day ' + n}</small><span class="ic">${q.pic}</span><b>${q.t}</b>${n === 7 ? '<i>Pick a shiny Stoopid, a pile of bread or a stuffed duffel</i>' : ''}${n <= had ? '<em aria-label="Opened">&#10003;</em>' : ''}</div>`; }).join('')}</div>${ready ? `<div class="gdone"><button id="ddB" class="sun">${now === 7 ? 'Open the big one' : 'Open today\'s box'}</button></div>` : `<p class="sec" style="text-align:center">You got today's. Come back tomorrow for ${had === 7 ? 'a whole new week' : 'day ' + (had + 1)}.</p>`}`, (b, done) => { const x = b.querySelector('#ddB'); if (x) x.onclick = () => { sfx.item(); done(1); }; }, ready ? 'Later' : 'Back');
  if (!took || !dailyReady()) return;
  if (now === 7) return bigDrop(); const q = dropFor(now); S.daily = { d: dayKey(), n: now }; q.take(); save(true); sfx.catch(); await sheet(`Day ${now}`, `<div style="width:150px;margin:10px auto">${q.pic}</div><div class="credup"><small>In the box</small><b>${q.t}</b></div><p class="note" style="margin-top:12px;text-align:center">${now === 6 ? 'Tomorrow is the big one.' : `${7 - now} more until the big one.`}</p>`, 0, 'Nice');
}
/* anything that lives somewhere you have already been, and one you do not have a shiny of if there is any left */
function dropShiny() {
  const ids = new Set(); for (const z in ZONES) if (S.visited[z]) { ZONES[z].wild.forEach(w => ids.add(w[0])); if (swims() && WATERS[z]) WATERS[z].wild.forEach(w => ids.add(w[0])); }
  const all = [...ids].filter(i => DEX[i] && !DEX[i].legend && !DEX[i].toxic), mine = new Set([...S.party, ...S.box].filter(m => m.gold).map(m => m.id)), fresh1 = all.filter(i => !mine.has(i)); return make(pick(fresh1.length ? fresh1 : all.length ? all : [1]), clamp(topLv(), 5, MAXLV), { gold: 1 });
}
async function bigDrop() {
  const c = tier(), l = DUFFEL[c], pay = DROP7[c], opt = (i, pic, t, d) => `<button class="big1" data-i="${i}"><span class="ic">${pic}</span><span><b>${t}</b><small>${d}</small></span></button>`;
  const k = await sheet('The big one', `<p class="note">Seven days. You showed up seven times. Pick one.</p>` + opt(0, `<svg viewBox="-8 -8 116 116" aria-hidden="true">${B(starD(50, 52, 46), '#ffcf33', '#c98a12') + TX(50, 68, 44, '?', K)}</svg>`, 'A shiny Stoopid', 'A mystery one, already at your level. One you do not have a shiny of yet.') + opt(1, BREAD, `${big(pay)} bread`, 'About two hours of work, without the work.') + opt(2, itemPic('duffel'), 'A stuffed duffel', l.map(([k, q]) => `${q} x ${ITEMS[k].n}`).join(', ') + '.'), (b, done) => b.querySelectorAll('[data-i]').forEach(x => x.onclick = () => { sfx.tap(); done(+x.dataset.i + 1); }), 'Let me think');
  if (!k || !dailyReady()) return; S.daily = { d: dayKey(), n: 7 };
  if (k === 1) { const m = dropShiny(); S.seen[m.id] = S.caught[m.id] = 1; markForm(m); (S.party.length < 6 ? S.party : S.box).push(m); save(true); const u = await flash('#ffe14a', 240); u(); sfx.catch(); await sheet('It was in the box', `<div style="width:min(66%,230px);margin:0 auto">${sprite(m.id, { stage: stageOf(m), gold: 1 })}</div><div class="credup"><small>A shiny one!</small><b>${nm(m)}</b><small>Level ${m.lv}</small></div><p class="note" style="margin-top:12px;text-align:center">${S.party.includes(m) ? 'It joined your squad.' : 'Your squad is full, so it is on your couch.'}</p>`, 0, 'Gorgeous'); }
  else { if (k === 2) S.coins += pay; else l.forEach(([k, q]) => give(k, q)); save(true); sfx.catch(); await sheet('The big one', k === 2 ? `<div style="width:170px;margin:10px auto">${BREAD}</div><div class="credup"><small>All yours</small><b>${big(pay)} bread</b></div>` : l.map(([k, q]) => itemRow(k, '', { n: ` x ${q}` })).join(''), 0, 'Nice'); }
  goal(); toast('A new week starts tomorrow.', 2600);
}

/* ---------- your gang ---------- */
const gangCard = () => S.gang ? `<button id="gangB" class="gangp">${gangArt(S.gang.n, S.gang.s)}<span>Your gang. Tap to change it.</span></button>` : `<button id="gangB" class="gangn"><b>Start your own gang</b><small>Pick any name, then pick how it gets sprayed.</small></button>`;
/* true once it is saved */
const gangSheet = () => sheet(S.gang ? 'Your gang' : 'Start your gang', `<label for="gN" class="gl">Gang name</label><input id="gN" class="nick" type="text" maxlength="80" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Anything you want"><p class="note" style="margin-top:8px">Up to ${GANGMAX} letters, numbers or emojis. Only you see it.</p><div id="gP" class="gangp"></div><div id="gL" role="radiogroup" aria-label="Style"></div><div class="row" style="margin-top:14px"><div>Wear your gang's colors<small>Your hoodie and hat match the style</small></div><button id="gW"></button></div><div class="gdone"><button id="gS" class="sun">That's us</button></div>`, (b, done) => {
  const I = b.querySelector('#gN'), L = b.querySelector('#gL'), P0 = b.querySelector('#gP'), W0 = b.querySelector('#gW'), go1 = b.querySelector('#gS'); let st = gangStyle(S.gang?.s).id, wear = !S.gang || S.wear === 'me', t = 0; I.value = S.gang ? S.gang.n : '';
  const name = () => cutName(I.value), wears = () => { W0.textContent = wear ? 'On' : 'Off'; W0.className = wear ? 'sun' : ''; W0.setAttribute('aria-pressed', wear); };
  const draw = () => { const n = name() || 'Your Gang'; L.querySelectorAll('[data-s]').forEach(x => { x.querySelector('.ga').innerHTML = gangArt(n, x.dataset.s); }); front(n); };
  const front = n => { const q = gangStyle(st); P0.innerHTML = `${gangArt(n, st)}<span><b>${q.n}</b><small>${q.say}</small></span>`; };
  const mark = () => L.querySelectorAll('[data-s]').forEach(x => { const on = x.dataset.s === st; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); });
  L.innerHTML = [['girl', 'Gangsta girlie'], ['g', 'Gangsta']].map(([w, t]) => `<h3 class="sec">${t}</h3><div class="gg">${GANGSTYLES.filter(q => q.who === w).map(q => `<button type="button" class="gangp" role="radio" data-s="${q.id}"><span class="ga"></span><span><b>${q.n}</b></span></button>`).join('')}</div>`).join('');
  L.querySelectorAll('[data-s]').forEach(x => x.onclick = () => { sfx.tap(); st = x.dataset.s; mark(); front(name() || 'Your Gang'); }); W0.onclick = () => { sfx.tap(); wear = !wear; wears(); };
  /* the big one keeps up with your thumbs, the ten small ones wait until you stop */ let t2 = 0; I.oninput = () => { clearTimeout(t); clearTimeout(t2); t2 = setTimeout(() => front(name() || 'Your Gang'), 60); t = setTimeout(draw, 420); }; I.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); I.blur(); } };
  go1.onclick = () => { const n = name(); if (!n) { sfx.miss(); toast('Your gang needs a name first.'); I.focus(); return; } clearTimeout(t); clearTimeout(t2); S.gang = { n, s: st }; if (wear) { S.wear = 'me'; if (S.look) S.look.top = S.look.hat = ''; } else if (S.wear === 'me') S.wear = ''; S.got.gang = 1; warmMe(); paintGang(); save(true); sfx.catch(); done(true); toast(`${n} is official. It is sprayed on your block, go look.`, 3200); };
  draw(); mark(); wears();
});
async function monSheet(m, list) {
  const inP = list === S.party; let redo = true;
  while (redo) { redo = false; const i = list.indexOf(m);
    await sheet(nm(m), `<div class="hero"><div>${sprite(m.id, { stage: stageOf(m), gold: m.gold, v: m.v })}</div><div><p>Level ${m.lv} ${tag(DEX[m.id].type)} ${stTag(m)}</p><p class="note">${DEX[m.id].legend ? DEX[m.id].title + '.' : DEX[m.id].toxic ? DEX[m.id].title + '. One of a kind, and it never evolves.' : DEX[m.id].evo ? evoNext(m) ? `Evolves at level ${evoNext(m).lv}.` : 'Fully evolved.' : ['Nobody yet. Certified at level 16.', 'Certified. Full OG at level 32.', 'Full OG.'][stageOf(m)]}${m.gold ? ' Shiny!' : ''}${m.nick ? ` Really a ${formName(m)}.` : ''}${VARIANTS[m.v] ? ` ${VARIANTS[m.v].s}` : ''}${m.conf ? ` Confident for ${m.conf} more fight${m.conf > 1 ? 's' : ''}.` : ''}${m.up?.some(Boolean) ? ` From the gym: ${m.up.map((u, n) => u ? `${['health', 'attack', 'defense', 'speed'][n]} +${u * 3}%` : '').filter(Boolean).join(', ')}.` : ''}</p>${hpbar(m)}<p class="note">${m.hp} of ${maxhp(m)} health</p><div class="bar xp"><i style="width:${m.lv >= MAXLV ? 100 : m.xp / need(m.lv) * 100}%"></i></div><p class="note">${m.lv >= MAXLV ? 'Top level' : need(m.lv) - m.xp + ' street cred to next level'}</p></div></div><div class="btns">${inP && i ? '<button data-x="lead" class="sun">Make it first</button>' : ''}${inP && S.party.length > 1 ? '<button data-x="box">Send to couch</button>' : ''}${inP ? '' : `<button data-x="join" class="sun">${S.party.length < 6 ? 'Join the squad' : 'Swap into squad'}</button>`}</div><h3 class="sec">Its moves</h3><div id="mvG" class="g2"></div><p id="mvT" class="note" role="status" style="margin-top:10px;min-height:2.8em"></p><h3 class="sec">Everything it knows</h3><p class="note">Pick up to four to bring to a fight.</p>${known(m).reverse().map(id => `<div class="row"><div>${MOVES[id].n}<small>${moveText(id)}</small></div><button data-m="${id}" class="${m.moves.includes(id) ? 'sun' : ''}">${m.moves.includes(id) ? 'In use' : 'Use'}</button></div>`).join('')}<h3 class="sec">Strengths</h3>${bars(m.id, m)}<p class="note" style="margin-top:8px">Attack makes your hits land harder. Defense makes theirs hurt less. Speed picks who goes first and helps you dodge.</p>${evoRow(m.id)}<p class="note" style="margin-top:10px">${form(m).dex}</p>`, (b, c) => {
const grid = moveGrid(b, m);
      b.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { const id = x.dataset.m, k = m.moves.indexOf(id); if (k >= 0) { if (m.moves.length < 2) return toast('It needs at least one move.'); m.moves.splice(k, 1); } else { if (m.moves.length >= 4) { x.textContent = 'Drop one first'; return; } m.moves.push(id); } sfx.tap(); const on = m.moves.includes(id); x.textContent = on ? 'In use' : 'Use'; x.className = on ? 'sun' : ''; grid(); save(true); });
      b.querySelectorAll('[data-x]').forEach(x => x.onclick = async () => { sfx.tap(); const a = x.dataset.x;
        if (a === 'lead') { S.party.splice(i, 1); S.party.unshift(m); } if (a === 'box') { if (S.party.filter(q => q !== m && q.hp > 0).length === 0) { x.textContent = 'Your squad needs it'; return; } S.party.splice(i, 1); S.box.push(m); }
        if (a === 'join') { if (S.party.length < 6) { S.box.splice(i, 1); S.party.push(m); } else { c(); const o = await chooseMon('Swap out', q => 1); if (o) { S.party[S.party.indexOf(o)] = m; S.box[S.box.indexOf(m)] = o; } if (mode === 'menu') openMenu('crew'); return; } } c(); }); });
  }
}

/* the buildings and street events live in rooms.js. This is everything they are allowed to touch */
const ROOMS = makeRooms({ $, g, say, sheet, toast, sfx, beep, ITEMS, MAXLV, DEX, rnd, pick, clamp, wait, calm, make, battle, heal, healAll, alive, topLv, rep, nm, formName, stageOf, markForm, card, price, big, give, storeSheet, itemRow, shinyMul, save, goal: () => goal(), guard, flash, raster, wrap, SPR, glint, go, music, cleanNick, zoneIn: z => { P.zone = z; },
  man: manSpr, crit: critSpr, me: meKey, warm: warmMe, dressMe, fitPrice, look: i => lookKey(i, myWear(), S.look && { ...S.look, hair: 'cut', hat: '' }), zone: () => zoneAt(S.x, S.y),
  get S() { return S; }, get T() { return T; }, get vw() { return vw; }, get vh() { return vh; }, get dpr() { return dpr; }, get mode() { return mode; }, get busy() { return busy; },
  want: () => { const d = nudge >= 0 ? nudge : held; nudge = -1; return d; }, input: () => { path = []; nudge = -1; held = padD >= 0 ? padD : down.length ? down[down.length - 1] : -1; },
  label: (t, on) => { const b = $('bA'); if (b.dataset.l !== t) { b.dataset.l = t; b.textContent = t; } b.classList.toggle('hot', on); } });

/* ============================================================  START  ============================================================ */
/* the title: everybody out on the steps, higher than they should be (see title.js) */
self.TITLE = makeTitle($('title'), { wake: wakeAudio, fall: () => beep(520, 1.4, 'triangle', .1, 0, 60), poke: h => { const f = 330 - h * 16; beep(f, .3, 'triangle', .1, 0, f * 1.5); beep(f * 1.5, .5, 'sine', .07, .12, f * .6); } }, calm);
let artReady = false;
function titleButtons() { if (!artReady) return; const has = S.party.length > 0; $('tGo').disabled = false; const guest = logins() && !self.ACCOUNT?.in; $('tGo').textContent = guest ? has ? 'Continue as guest' : 'Start as guest' : has ? 'Continue' : 'Start playing'; $('tNew').hidden = !has; $('tLoad').hidden = false; $('tLog').hidden = !guest; $('tAcct').hidden = !self.ACCOUNT?.in; $('tnote').hidden = !has; $('trank').hidden = !self.BOARD; if (self.BOARD) { const n = alias(); $('tAliN').textContent = n || 'Pick yours'; $('tAli').className = n ? '' : 'ask'; } $('cast').style.bottom = (has ? 158 : 130) + (guest ? 66 : 0) + (self.BOARD ? 66 : 0) + 'px'; if (has) $('tnote').textContent = `${nCaught()} of ${ROSTER.length} found, ${S.ribbons.length} chain${S.ribbons.length === 1 ? '' : 's'}`; }
async function catchUp() { for (const m of S.party) { const f = m.f ?? 0; if (DEX[m.id].evo && stageOf(m) > f) { await evolve(m, f); } else { m.f = stageOf(m); markForm(m); } } save(true); }
function enterWorld() { seatLegends(); paintGang(); $('title').hidden = true; mode = 'walk'; go(S.x, S.y, S.dir); if (!canGo(S.x, S.y)) go(...ZONES.stoop.home); P.zone = zoneAt(S.x, S.y).id; size(); goal(); music('walk'); warmMe(); if (!S.party.length) setTimeout(() => { if (mode === 'walk' && !busy) toast('Hold the arrows to walk, or tap a spot.', 3600); }, Date.now() - nameSaid < 2000 ? 3500 : 0); else guard(async () => { await catchUp(); if (dailyReady() && !newer && (!self.DEV || self.DAILY)) await daily(); if (!S.gang && !S.got.gang) { S.got.gang = 1; toast('New: start your own gang. Open the menu, it is on your Squad page.', 4200); } }); }
/* adults only: asked once per browser, and again if the browser forgets */
{ let ok = 0; try { ok = localStorage.getItem('stoopids18'); } catch (e) {} if (ok || self.DEV) $('age').hidden = true; $('ageY').onclick = () => { wakeAudio(); sfx.up(); $('age').hidden = true; try { localStorage.setItem('stoopids18', '1'); } catch (e) {} }; $('ageN').onclick = () => { $('ageT').textContent = 'Good call. Come back later.'; $('ageP').textContent = 'You can close this page now.'; $('ageB').hidden = true; }; }
/* everybody needs a street name before they play */
const named = async () => !self.BOARD || !!alias() || await askAlias() === true;
$('tGo').onclick = async () => { wakeAudio(); sfx.up(); if (await named()) { if (!$('title').hidden) enterWorld(); } else titleButtons(); };
$('tAli').onclick = async () => { wakeAudio(); sfx.tap(); await askAlias(); titleButtons(); }; $('tRk').onclick = () => { wakeAudio(); sfx.tap(); rankings(); };
$('tLoad').onclick = async () => { wakeAudio(); sfx.tap(); if (await loadCode() === true) titleButtons(); };
$('tLog').onclick = $('tAcct').onclick = async () => { wakeAudio(); sfx.tap(); await account(); titleButtons(); };
$('tNew').onclick = async () => { wakeAudio(); sfx.tap(); if (!await sureErase()) return; if (!await named()) return titleButtons(); const a = alias(); S = fresh(); if (a) S.alias = a; if (self.ACCOUNT && !ACCOUNT.in) agree(0); enterWorld(); };
async function start(d) {
  const s = d && d.S || readLocal(); if (s) { adopt(s); lastBody = body(); } const looked = openCloud().then(() => { if (mode === 'title') titleButtons(); }); await loadArt(); if (!s && (self.claude?.use || self.ACCOUNT?.in)) { $('tGo').textContent = 'Finding your save'; await Promise.race([looked, new Promise(r => setTimeout(r, 6000))]); } artReady = true; titleButtons(); requestAnimationFrame(frame); if (d && d.S && d.on) enterWorld();
}
const hot = window.claude?.hot; hot?.snapshot(() => ({ S, on: mode !== 'title' })); hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
if (self.DEV) self.ITEMS = ITEMS;
if (self.DEV) self.GG = { meKey, dressMe, fitPrice, tilt, cam, P, SPR, daily, dailyReady, dropFor, dropShiny, DROP7, DROPS, DUFFEL, dayKey, shinyMul, nShiny, storeSheet, giveChain, FINDS, loot, bagPow, topLv, takeTurf, gangSheet, paintGang, myWear, cutName, RANKS, rank, need, stepOf, stepsIn, nextStep, gifts, rankMe, rankings, alias, tidyName, badName, save, push, account, get newer() { return newer; }, get cloud() { return { cloudReady, cloudOk, dirty }; }, get snd() { return { ac, mNext, tune, mStep, ahead: mNext - (ac?.currentTime || 0) }; }, music, ROOMS, lookKey, cleanSave, readCode, saveCode, CHARGES, EXCUSES, book, mugPic, showMug, mugWall, busted, owns, CREW, TAGSPOTS, crewLeft, fightGang, caller, jumped, gangStep, SHINY, hideShiny, WAYS, RANKS, rank, price, credSheet, stashTest: z => guard(() => stash(z)), guard, rep, TRIP, trip, soberUp, shop, dig, stash, useItem, evolve, legendIn, roost, unveil, stageOf, nm, get S() { return S; }, set S(v) { S = v; }, make, battle, go, canGo, npcAt, route, openMenu, get mode() { return mode; }, P, goal, stat, maxhp, heal, bestMoves, known, wildFight, arrive, canUse, sfx, starter, interact, talk };
}
