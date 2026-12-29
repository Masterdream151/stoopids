/* ============================================================
   CLOSET: buying outfits, the mirror, and the elevator in the
   Fit Happens tower. Loads before rooms.js, which hands it C.
   S.fits  { id: 1 } every outfit you own
   S.look  what you have on, one entry per part. See LOOK0 in fits.js
   ============================================================ */
function makeCloset(C, enter) {
  const { $, say, sheet, toast, sfx, beep, pick, wait, calm } = C, S = () => C.S;
  const has = id => !!S().fits[id], mine = () => S().look || LOOK0(), owned = f => f.fits.filter(q => has(q[0])).length, count = () => Object.keys(S().fits).length, cost = id => C.fitPrice(FITS[id].cost), bread = n => n.toLocaleString('en-US');
  const body = (l, d = 0, box = '0 -21 100 155') => `<svg viewBox="${box}" aria-hidden="true">${wear(C.dressMe(l), d, 0, !!S().crown)}</svg>`;
  /* have the whole outfit on, not just one shoe */
  const wearing = id => { const l = mine(), p = FITS[id].p; return PARTS.every(k => p[k] ? l[k] === id : k === 'bot' || l[k] === 'no'); };
  const setLook = async l => { S().look = l; await C.warm(); C.save(true); };
  const putOn = id => { const b = mine(), l = modeled(id, b); return l; };
  const KIND = { hat: 'hat', eyes: 'glasses', top: 'top', bot: 'bottoms', shoe: 'shoes', ext: 'extra' };
  const comes = id => { const p = FITS[id].p, t = TOPK_FULL(p.top) ? 'one piece' : 'top', l = [p.hat && 'hat', p.eyes && (p.eyes.k === 'patch' ? 'eye patch' : p.eyes.k === 'bubble' ? 'helmet' : 'glasses'), p.top && t, p.bot && 'bottoms', p.shoe && (p.shoe.k === 'foot' ? 'bare feet' : 'shoes'), p.ext && EXTN[p.ext.k]].filter(Boolean); return l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0]; };
  const EXTN = { chain: 'chain', chains: 'way too many chains', pearls: 'necklace', beads: 'beads', choker: 'choker', hoops: 'hoops', scarf: 'scarf', boa: 'boa', lei: 'flowers', cape: 'cape', blanket: 'blanket', angel: 'wings', bat: 'wings', bfly: 'wings', bee: 'wings', pack: 'backpack', purse: 'purse', tote: 'bag', fanny: 'fanny pack', cross: 'bag', belt: 'belt', studs: 'belt', whistle: 'whistle', medal: 'medal', sash: 'sash', camera: 'camera', poms: 'pom poms', gloves: 'gloves', floatie: 'floatie', cane: 'cane', brief: 'briefcase', bouq: 'flowers', mat: 'yoga mat', dtail: 'tail', fin: 'fin', bowt: 'bow tie', towel: 'sweater on your shoulders' };

  /* a big picture of you that turns around. Gives back a way to redraw it */
  const TURN = [0, 2, 1, 3];
  function spin(box, get, frame = '') {
    let i = 0, t = 0; const pic = box.querySelector('.fitP'), draw = () => { pic.innerHTML = body(get(), TURN[i]); }, step = n => { i = (i + n + 4) % 4; draw(); }; draw();
    box.querySelectorAll('[data-turn]').forEach(b => b.onclick = () => { sfx.tap(); clearInterval(t); step(+b.dataset.turn); }); if (!calm && frame === 'auto') t = setInterval(() => { if (!pic.isConnected) return clearInterval(t); step(1); }, 1100); return () => draw();
  }
  const stage = (c, extra = '') => `<div class="fitS" style="--f:${c}"><button data-turn="-1" aria-label="Turn left"><svg viewBox="0 0 20 20"><path d="M12.500 4L6.500 10l6 6"/></svg></button><div class="fitP"></div><button data-turn="1" aria-label="Turn right"><svg viewBox="0 0 20 20"><path d="M7.500 4l6 6l-6 6"/></svg></button>${extra}</div>`;

  /* one outfit, on you. Gives back 1 if you changed clothes */
  async function fit(id, back = 'Back') {
    const f = FITS[id], l = putOn(id), p = cost(id), got = has(id), on = got && wearing(id);
    const r = await sheet(f.n, stage(f.floor.c) + `<p class="fitD">${f.d}</p><p class="note" style="text-align:center">Comes with: ${comes(id)}.</p><div class="btns" style="margin-top:12px;justify-content:center">${on ? '<button id="fY" disabled>You have it on</button>' : got ? '<button id="fY" class="sun">Put it on</button>' : `<button id="fY" class="sun" ${S().coins < p ? 'disabled' : ''}>${S().coins < p ? `${bread(p)} bread. You are ${bread(p - S().coins)} short` : `Buy it for ${bread(p)} bread`}</button>`}</div><p class="note" style="text-align:center;margin-top:10px">${got ? 'It is yours. Mix the pieces in any mirror.' : `You have ${bread(S().coins)} bread. You keep every piece, and you can mix them in any mirror.`}</p>`, (b, c) => { spin(b, () => l, 'auto'); b.querySelector('#fY').onclick = () => c('yes'); }, back);
    if (r !== 'yes') return 0; if (!got) { S().coins -= p; S().fits[id] = 1; sfx.catch(); } else sfx.item(); await setLook(l);
    toast(got ? pick(['Looking expensive.', 'Okay! OKAY!', 'Somebody is going to say something.']) : `${f.n} is yours. ${count()} of ${Object.keys(FITS).length} outfits.`, 2400); return 1;
  }
  /* everything on one floor */
  async function shop(f) {
    for (;;) {
      const cards = side => f.fits.filter(q => q[1] === side).map(q => `<button data-fit="${q[0]}" class="fitC${wearing(q[0]) && has(q[0]) ? ' on' : ''}" style="--f:${f.c}">${body(putOn(q[0]))}<b>${q[2]}</b><small>${has(q[0]) ? wearing(q[0]) ? 'You have it on' : 'Yours' : `${bread(cost(q[0]))} bread`}</small></button>`).join('');
      const id = await sheet(f.n, `<p class="note">${f.k}. You have ${bread(S().coins)} bread and ${owned(f)} of the ${f.fits.length} outfits up here. This is how they look on you.</p><h3 class="sec">Girl stuff</h3><div class="fitG">${cards('g')}</div><h3 class="sec">Boy stuff</h3><div class="fitG">${cards('b')}</div><p class="note" style="margin-top:14px">Anybody can wear anything. Nobody is checking.</p>`, (b, c) => b.querySelectorAll('[data-fit]').forEach(x => x.onclick = () => { sfx.tap(); c(x.dataset.fit); }), 'Done');
      if (typeof id !== 'string') return; await fit(id);
    }
  }

  /* ---------- the mirror: every piece you own, plus your hair, face and skin ---------- */
  const TABS = [['fits', 'Outfits'], ['hat', 'Hats'], ['eyes', 'Glasses'], ['top', 'Tops'], ['bot', 'Bottoms'], ['shoe', 'Shoes'], ['ext', 'Extras'], ['hair', 'Hair'], ['face', 'Face'], ['skin', 'Skin']];
  const CROP = { hat: '4 -22 92 80', eyes: '16 24 68 50', top: '12 60 76 58', bot: '12 86 76 46', shoe: '20 98 60 34', ext: '0 30 100 100', hair: '0 -22 100 112', face: '18 24 64 54', skin: '14 14 72 66', fits: '0 -21 100 155' }, WIDE = { shoe: 1, bot: 1, eyes: 1 };
  const OWNN = { hat: () => S().hair ? HAIRS[S().hair].hat && HAIRS[S().hair].hat !== 'none' ? HAIRS[S().hair].n : 'Just your hair' : 'Your red cap', top: () => 'Your hoodie', bot: () => 'Your jeans', shoe: () => 'Your sneakers' };
  async function mirror(f = FLOORS[0]) {
    const l = { ...mine() }, start = JSON.stringify(l); let tab = count() ? 'fits' : 'hair', redraw;
    await sheet('The mirror', stage(f.c, '<i class="fitM"></i>') + `<div class="fitB"><button id="mR">Surprise me</button><button id="mX">Your old clothes</button></div><div class="fitT" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-tab="${k}">${n}</button>`).join('')}</div><div id="mG"></div>`, b => {
      redraw = spin(b, () => l); const G = b.querySelector('#mG');
      const show = () => {
        b.querySelectorAll('[data-tab]').forEach(x => { const on = x.dataset.tab === tab; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
        let opts = [], note = ''; const ids = Object.keys(FITS).filter(has), full = l.top && l.top !== 'no' && TOPK_FULL(FITS[l.top].p.top);
        if (tab === 'fits') { opts = ids.map(id => [id, FITS[id].n, modeled(id, l), PARTS.every(k => FITS[id].p[k] ? l[k] === id : k === 'bot' || l[k] === 'no')]); note = ids.length ? 'Puts on the whole thing. Then swap any piece with the other tabs.' : 'You do not own any outfits yet. Buy one on any floor and it hangs here forever.'; }
        else if (tab === 'hair') { opts = [['cut', S().hair ? HAIRS[S().hair].n : 'The usual', { ...l, hair: 'cut', hat: 'no' }], ...Object.entries(HAIR2).filter(([k]) => k !== 'short').map(([k, h]) => [k, h.n, { ...l, hair: k, hat: 'no' }])].map(q => [...q, l.hair === q[0]]); note = 'Hair is free. Pick a color, then a style.' + (l.hat !== 'no' ? ' Take your hat off to see all of it.' : ''); }
        else if (tab === 'face') { opts = Object.entries(FACE).map(([k, h]) => [k, h.n, { ...l, face: k, hat: 'no', eyes: 'no' }, l.face === k]); note = l.eyes && l.eyes !== 'no' ? 'Your glasses are covering some of this.' : 'Free. It washes off. Most of it.'; }
        else if (tab === 'skin') { opts = SKINC.map((c, i) => [i, `Skin ${i + 1}`, { ...l, skin: i, hat: 'no', eyes: 'no' }, l.skin === i]); note = 'Free. The last three are for people who have been in the sewers.'; }
        else { const can = ids.filter(id => FITS[id].p[tab]); opts = [...(OWN[tab] ? [['', OWNN[tab](), { ...l, [tab]: '' }]] : []), ...(tab === 'hat' || tab === 'eyes' || tab === 'ext' ? [['no', tab === 'hat' ? 'No hat' : 'Nothing', { ...l, [tab]: 'no' }]] : []), ...can.map(id => [id, FITS[id].n, { ...l, [tab]: id }])].map(q => [...q, (l[tab] || (OWN[tab] ? '' : 'no')) === q[0]]); note = tab === 'bot' && full ? 'You have a one piece on, so your bottoms are covered up. Change your top first.' : can.length ? '' : 'Every outfit you buy adds its pieces here.'; }
        G.innerHTML = (tab === 'hair' ? `<div class="fitH">${HAIRC.map((c, i) => `<button data-hc="${i}" class="${l.hc === i ? 'on' : ''}" style="background:${c}" aria-label="Hair color ${i + 1}"></button>`).join('')}</div>` : '') + (note ? `<p class="note fitN">${note}</p>` : '') + `<div class="fitO${WIDE[tab] ? ' w' : ''}">${opts.map(([k, n, q, on]) => `<button data-o="${k}" class="${on ? 'on' : ''}" aria-pressed="${!!on}">${body(q, 0, CROP[tab])}<span>${n}</span></button>`).join('')}</div>`;
        G.querySelectorAll('[data-hc]').forEach(x => x.onclick = () => { sfx.tap(); l.hc = +x.dataset.hc; if (l.hair === 'cut' && S().hair && HAIRS[S().hair].x) l.hair = 'short'; redraw(); show(); });
        G.querySelectorAll('[data-o]').forEach(x => x.onclick = () => { sfx.tap(); const k = x.dataset.o; if (tab === 'fits') Object.assign(l, modeled(k, l)); else l[tab] = tab === 'skin' ? +k : k; redraw(); show(); });
      };
      b.querySelectorAll('[data-tab]').forEach(x => x.onclick = () => { sfx.tap(); tab = x.dataset.tab; show(); x.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calm ? 'auto' : 'smooth' }); });
      b.querySelector('#mX').onclick = () => { sfx.tap(); Object.assign(l, { hat: '', eyes: '', top: '', bot: '', shoe: '', ext: '' }); redraw(); show(); };
      b.querySelector('#mR').onclick = () => { sfx.item(); const ids = Object.keys(FITS).filter(has), any = k => { const o = ids.filter(id => FITS[id].p[k]); if (OWN[k]) o.push(''); if (['hat', 'eyes', 'ext'].includes(k)) o.push('no'); return pick(o); }; for (const k of PARTS) l[k] = any(k); l.hair = pick(Object.keys(HAIR2)); l.hc = Math.floor(Math.random() * HAIRC.length); l.face = pick(Object.keys(FACE)); redraw(); show(); };
      show();
    }, 'Done');
    if (JSON.stringify(l) !== start) { await setLook(l); toast(pick(['You winked at yourself. It was weird.', 'The mirror said nothing. The mirror is scared.', 'You look like somebody with a lawyer.', 'Okay. That is a choice. That is YOUR choice.', 'If you saw you, you would cross the street.']), 2600); }
  }

  /* ---------- the elevator ---------- */
  async function lift(l) {
    const here = l.no, n = S().ribbons.length;
    const k = await sheet('The elevator', `<p class="note">It smells like perfume and one other thing. You own ${count()} of ${Object.keys(FITS).length} outfits.</p><div class="lift">${FLOORS.map((f, i) => { const shut = n < (f.need || 0); return `<button data-f="${i}" ${i === here || shut ? 'disabled' : ''} class="${i === here ? 'here' : ''}" style="--f:${f.c}"><i>${i + 1}</i><span><b>${f.n}</b><small>${shut ? `Needs all ${f.need} chains. You have ${n}` : f.k}</small></span><em>${i === here ? 'You are here' : shut ? 'Locked' : `${owned(f)} of ${f.fits.length}`}</em></button>`; }).reverse().join('')}</div>`, (b, c) => { b.querySelectorAll('[data-f]').forEach(x => x.onclick = () => c(+x.dataset.f)); b.querySelector('.here')?.scrollIntoView({ block: 'center' }); }, 'Stay here');
    if (!(k >= 0)) return; beep(660, .12, 'triangle', .06); setTimeout(() => beep(880, .22, 'triangle', .06), 150); await enter('fit_' + FLOORS[k].id, [5, 2, 0]);
  }
  const seen = {}, next = (k, list) => { const i = seen[k] = k in seen ? (seen[k] + 1) % list.length : 0; return list[i]; };
  async function clerk(l) {
    const f = FLOORS[l.no], t = TOWER[l.no], all = f.fits.find(q => has(q[0]) && wearing(q[0]));
    const c = await say(t.clerk, [!S().beat.Bfit ? t.hi[0] : all ? `Is that ${all[2]}? From MY floor? You are doing free advertising.` : next(f.id, t.hi)], ['Show me everything', 'Just looking']); S().beat.Bfit = 1; if (c === 0) await shop(f);
  }
  return { fit, shop, mirror, lift, clerk, next, count, dress: l => C.dressMe(l) };
}
