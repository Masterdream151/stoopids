/* ============================================================
   TITLE: the front page. Everybody is extremely high, and every
   time you poke one of them the whole screen gets a bit higher.
   Edit CROWD to change who is there and what they say.
   ============================================================ */
/* x, y and w are % of the crowd's square. lid = eyelid colour, more = extra drawing, wide = only on wide screens */
const CROWD = [
  { id: 43, x: 2, y: -9, w: 96, say: ['The end is near. What time is it?', 'I will destroy you. Tomorrow.', 'Who put on this music?'] },
  { id: 30, x: -62, y: 26, w: 52, lid: '#4a4256', wide: 1, say: ['Greg?', 'Wait. Whose hands are these?', 'I came in here for something.'] },
  { id: 31, x: 114, y: 26, w: 54, lid: '#86a04e', wide: 1, say: ['Did I tell you this one already?', 'Back in my day this was all a puddle.', 'Who took my other shoe? I do not wear shoes.'] },
  { id: 21, x: -4, y: 18, w: 46, lid: '#d85a36', say: ['I live here now.', 'Get up? In this economy?', 'I have been "about to leave" since March.'] },
  { id: 10, x: 57, y: 15, w: 45, lid: '#e6eaf4', say: ['OKAY SO HEAR ME OUT', 'I have not blinked since 1987.', 'It is a restaurant. But for RESTAURANTS.'] },
  { id: 24, x: -3, y: 58, w: 41, lid: '#4ac88a', say: ['You licked me, did you not?', 'The sign was RIGHT there.', 'Now we wait.'] },
  { id: 23, x: 62, y: 58, w: 41, lid: '#ff9a3c', say: ['The lamp says hi.', 'I am the cat AND the rug.', 'Shh. The lamp is talking.'] },
  { id: 3, x: 15, y: 66, w: 36, lid: '#c47a3c', more: () => drool(62, 70), say: ['Got any chips? I ate the chips.', 'My tongue is a carpet.', 'What if food is just... chewing?'] },
  { id: 2, x: 49, y: 67, w: 36, lid: '#c9321f', say: ['I can taste the sidewalk.', 'Which one of us is the left one?', 'My soul hurts. Get it? SOLE.'] },
  { id: 1, x: 25, y: 41, w: 51, lid: '#5fa840', more: () => cig(42, 82, 40, 16, 1) + puff(-6, 62, .7) + puff(-14, 46, .55) + puff(-4, 32, .4), say: ['Wait. What was I saying?', 'I have been standing here since Tuesday.', 'Is my face on?', 'You are so tall right now.'] }
];
const TAGS = [`${ROSTER.length} monsters. Zero good decisions.`, 'Poke somebody.', 'Do not lick the toad.', 'Your ride is 5 minutes away.', 'The lamp is winning.', 'What day is it?', 'Drink some water.', 'Your mom called. You answered.'];
const HIGH = ['Sober', 'Is this even working?', 'Okay, a little something', 'Oh. There it is.', 'Everything is funny', 'So hungry right now', 'What were you saying?', 'You can hear colors', 'The floor is breathing', 'You forgot your own name', 'Greened out'];

/* draw a monster with ruined eyes, then put the normal eyes back */
const drool = (x, y, k = 1) => `<g class="hd"><path d="M${x - 3 * k} ${y}C${x - 4 * k} ${y + 9 * k} ${x - 5 * k} ${y + 15 * k} ${x} ${y + 17 * k}C${x + 5 * k} ${y + 15 * k} ${x + 3 * k} ${y + 8 * k} ${x + 3 * k} ${y}Z" fill="#9be8ff" stroke="${K}" stroke-width="2"/></g>`;
function highSprite(id, o = {}) {
  const was = [eye, wye, lid, wired, spir, smile], LC = o.lid || '#888';
  const veins = (x, y, r, n = 9) => [...Array(n)].map((_, i) => { const a = i / n * 6.28 + .3, c = Math.cos(a), s = Math.sin(a), X = x + c * r * .72 + s * r * .1, Y = y + s * r * .72 - c * r * .1; return `<path d="M${x + c * r} ${y + s * r}L${X} ${Y}L${x + c * r * .5} ${y + s * r * .5}M${X} ${Y}L${x + c * r * .56 - s * r * .16} ${y + s * r * .56 + c * r * .16}" stroke="#e01838" stroke-width="${Math.max(1, r * .11)}" fill="none" stroke-linecap="round"/>`; }).join('');
  const baked = (x, y, r, c, t, look) => { const k = 'c' + (uid++); return `<ellipse cx="${x}" cy="${y + r * .55}" rx="${r * 1.16}" ry="${r * .86}" fill="#8a2a6a" opacity=".42"/><clipPath id="${k}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><circle cx="${x}" cy="${y}" r="${r}" fill="#ff5a6c"/><g clip-path="url(#${k})"><circle cx="${x}" cy="${y}" r="${r * .66}" fill="#ffc0c4"/>${veins(x, y, r)}<circle cx="${x + look}" cy="${y + r * .4}" r="${r * .44}" fill="#ffcf33"/><circle cx="${x + look}" cy="${y + r * .4}" r="${r * .33}" fill="${K}"/><circle cx="${x + look - r * .14}" cy="${y + r * .28}" r="${r * .12}" fill="#fff"/><g class="hl"><rect x="${x - r}" y="${y - r * 2}" width="${r * 2}" height="${r * (2 + t)}" fill="${c}"/><path d="M${x - r} ${y + r * t}h${r * 2}" stroke="${K}" stroke-width="${r * .2 + 1}"/></g><path d="M${x - r} ${y + r * .93}Q${x} ${y + r * .6} ${x + r} ${y + r * .93}V${y + r * 2}H${x - r}Z" fill="${c}"/></g><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${K}" stroke-width="2.8"/>`; };
  lid = (x, y, r, c, t = .1, look = -1) => baked(x, y, r * 1.62, c, Math.min(.1, t), look * .6);
  eye = (x, y, r = 5) => baked(x, y, r * 2.15, LC, .02, -.6);
  wye = (x, y, r = 7, look = -2) => baked(x, y, r * 1.55, LC, .02, look * .4);
  wired = (x, y, r, dx = 0, dy = 0) => `<circle cx="${x}" cy="${y}" r="${r * 1.12}" fill="#ffb4ba" stroke="${K}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="${r * .78}" fill="#fff"/><g class="hs">${veins(x, y, r * 1.1, 13)}</g><circle cx="${x + dx}" cy="${y + dy}" r="${r * .2}" fill="${K}"/>`;
  spir = (...a) => `<g class="hs">${was[4](...a)}</g>`;
  smile = (x, y, w = 5) => `<path d="M${x - w * 1.3} ${y - 1}Q${x} ${y + w * .5} ${x + w * 1.3} ${y - 3}Q${x + w} ${y + w * 1.3} ${x} ${y + w * 1.3}Q${x - w} ${y + w * 1.2} ${x - w * 1.3} ${y - 1}Z" fill="#6a1836" stroke="${K}" stroke-width="2.4" stroke-linejoin="round"/><path d="M${x - w * .6} ${y + w}Q${x} ${y + w * .4} ${x + w * .6} ${y + w}Z" fill="#ff8a8f"/>` + drool(x + w * .7, y + w * .7, .8);
  let art; try { art = DEX[id].art() + (o.more ? o.more() : ''); } finally { [eye, wye, lid, wired, spir, smile] = was; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -20 150 150" aria-hidden="true">${art}</svg>`;
}

/* the swirl: one flat picture, spun by the browser */
const swirl = () => { let o = '<circle r="700" fill="#5a1f9a"/>'; const N = 18; for (let i = 0; i < N; i++) { let a = '', b = ''; for (let s = 0; s <= 24; s++) { const r = s * 30, t = i / N * 6.283 + s * .085, q = t + Math.PI / N; a += (s ? 'L' : 'M') + (Math.cos(t) * r).toFixed(1) + ' ' + (Math.sin(t) * r).toFixed(1); b = `L${(Math.cos(q) * r).toFixed(1)} ${(Math.sin(q) * r).toFixed(1)}` + b; } o += `<path d="${a}${b}Z" fill="${['#e2499f', '#f08a2e', '#7f3bd6'][i % 3]}"/>`; } return 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-700 -700 1400 1400" width="1400" height="1400">${o}</svg>`); };
const HAZE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-24 -18 46 32" width="460" height="320"><path d="M-14 6C-22 4 -20 -6 -12 -6C-12 -14 0 -16 4 -9C12 -13 20 -6 15 0C20 6 12 10 6 7C2 12 -8 12 -14 6Z" fill="#f4eefb"/></svg>');

function makeTitle(root, snd, calm) {
  const q = s => root.querySelector(s), cast = q('#cast'), sub = q('.sub'), r = (a, b) => a + Math.random() * (b - a), name = [...'Stoopids'];
  /* logo: outline layer and colour layer move together, so letters never cover each other */
  const word = c => `<span class="${c}" aria-hidden="true">${name.map((l, i) => `<i style="animation-delay:${-i * .37}s">${l}${[0, 5, 7].includes(i) ? `<u style="left:${{ 0: 30, 5: 36, 7: 34 }[i]}%;animation-delay:${-i * 1.1}s;animation-duration:${4.5 + i * .4}s"></u>` : ''}</i>`).join('')}</span>`;
  q('h1').setAttribute('aria-label', 'Stoopids'); q('h1').innerHTML = word('lg1') + word('lg2') + word('ln') + word('fl');
  const bg = q('#tbg'), junk = ['pizza', 'pill', 'leaf', 'spiral', 'coin', 'bottle', 'chip', 'heart', 'coffee', 'bone', 'toaster', 'disco'];
  bg.innerHTML = `<img class="sw" src="${swirl()}" alt="">${[0, 1, 2].map(i => `<b class="tun" style="animation-delay:${-i * 2.4}s"></b>`).join('')}<div class="tint"></div>` + junk.map((k, i) => `<img class="junk" src="${prop(k)}" alt="" style="left:${(i * 37 + 6) % 100}%;width:${34 + i * 13 % 30}px;animation-duration:${15 + i * 7 % 13}s;animation-delay:${-i * 2.9}s">`).join('');
  cast.innerHTML = CROWD.map((c, i) => `<div class="cr1${c.wide ? ' wide' : ''}" data-i="${i}" style="left:${c.x}%;top:${c.y}%;width:${c.w}%"><div class="mv${i % 3}" style="animation-duration:${(3 + i * 1.7 % 2.6).toFixed(2)}s;animation-delay:${-i * .8}s"><div class="in">${DEX[c.id].legend ? `<img src="legends/${c.id}.webp" alt="" draggable="false">` : highSprite(c.id, c)}</div></div></div>`).join('') + [[-20, 82, 52], [22, 90, 46], [58, 88, 50], [88, 80, 44]].map(([x, y, w], i) => `<img class="hz" src="${HAZE}" alt="" style="left:${x}%;top:${y}%;width:${w}%;animation-delay:${-i * 2.1}s">`).join('');
  const spin = calm ? null : bg.querySelector('.sw').animate([{ transform: 'translate(-50%,-50%) scale(2) rotate(0deg)' }, { transform: 'translate(-50%,-50%) scale(2) rotate(-360deg)' }], { duration: 90000, iterations: Infinity });
  let high = 0, tag = 0, busy = false, lastPoke = 0; const said = {};
  const set = h => { high = h; root.style.setProperty('--h', h / 10); root.classList.toggle('h4', h >= 4); root.classList.toggle('h6', h >= 6); root.classList.toggle('h8', h >= 8); if (spin) spin.playbackRate = 1 + h * 1.5; bar.style.width = h * 10 + '%'; bar.parentNode.hidden = !h; if (h) txt.textContent = HIGH[h]; };
  sub.innerHTML = '<span></span><em hidden><b></b></em>'; const txt = sub.firstChild, bar = sub.querySelector('b'); set(0); txt.textContent = TAGS[0];
  setInterval(() => { if (root.hidden || busy) return; if (high && Date.now() - lastPoke > 6000) { set(high - 1); if (!high) txt.textContent = 'You came down. Rude.'; return; } if (!high) txt.textContent = TAGS[tag = (tag + 1) % TAGS.length]; }, 3400);
  const bubble = (e, t) => { root.querySelectorAll('.bub').forEach(x => x.remove()); const a = root.getBoundingClientRect(), p = e.getBoundingClientRect(), d = document.createElement('div'); d.className = 'bub'; d.textContent = t; root.append(d); const w = d.offsetWidth, cx = p.left - a.left + p.width / 2; d.style.left = Math.max(8, Math.min(a.width - w - 8, cx - w / 2)) + 'px'; d.style.top = Math.max(8, p.top - a.top + p.height * .12 - d.offsetHeight) + 'px'; if (!calm) d.animate([{ transform: 'scale(.4) rotate(-6deg)', opacity: 0 }, { transform: 'scale(1.08) rotate(2deg)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], 260); setTimeout(() => d.remove(), 2300); };
  const cough = e => { if (calm) return; const a = root.getBoundingClientRect(), p = e.getBoundingClientRect(); for (let i = 0; i < 4; i++) { const m = new Image(), w = p.width * r(.2, .34); m.src = prop('smoke'); m.alt = ''; m.className = 'pf'; m.style.cssText = `left:${p.left - a.left + p.width / 2 - w / 2}px;top:${p.top - a.top + p.height * .45}px;width:${w}px`; root.append(m); m.animate([{ transform: 'scale(.3)', opacity: .95 }, { transform: `translate(${r(-70, 70)}px,${r(-130, -60)}px) scale(1.4) rotate(${r(-50, 50)}deg)`, opacity: 0 }], { duration: r(700, 1200), delay: i * 60, fill: 'both', easing: 'ease-out' }).finished.then(() => m.remove(), () => m.remove()); } };
  const greenOut = async () => { busy = true; const g = q('#gout'); g.hidden = false; snd.fall(); if (!calm) g.animate([{ opacity: 0 }, { opacity: 1 }], 700); await Promise.race([new Promise(k => setTimeout(k, 4200)), new Promise(k => setTimeout(() => { g.onclick = k; }, 700))]); g.onclick = null; set(0); txt.textContent = 'Again?'; if (!calm) await g.animate([{ opacity: 1 }, { opacity: 0 }], 500).finished.catch(() => {}); g.hidden = true; busy = false; };
  cast.addEventListener('click', ev => {
    const e = ev.target.closest('.cr1'); if (!e || busy) return; const c = CROWD[e.dataset.i], n = said[c.id] = (said[c.id] ?? -1) + 1, inn = e.querySelector('.in'); snd.wake(); lastPoke = Date.now();
    snd.poke(high); bubble(e, c.say[n % c.say.length]); cough(e); if (!calm) inn.animate([{ transform: 'none' }, { transform: 'scale(1.18,.78)' }, { transform: `scale(.88,1.16) rotate(${r(-14, 14)}deg)` }, { transform: 'scale(1.06,.95)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
    set(high + 1); if (high >= 10) setTimeout(greenOut, 900);
  });
  return { set, get high() { return high; } };
}
