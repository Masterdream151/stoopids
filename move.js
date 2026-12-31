/* ============================================================
   MOVING DAY: the game moved from masterdream151.github.io/stoopids
   to playstoopids.com. Saves belong to the address they were made on,
   so the first time somebody with no game shows up here, this sends
   them to the old address for a second to pick theirs up.
   Only used on your own website. It does nothing on any other address.
   ============================================================ */
(() => {
  const HOME = 'playstoopids.com', OLD = 'https://masterdream151.github.io/can-you-do-it/stoopids-move.html', FLAG = 'stoopidsmove';
  if (location.hostname !== HOME) return;
  let cover = null; const show = t => { if (!cover) { cover = document.createElement('div'); cover.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:#2a1a4a;color:#fff;font:800 18px/1.4 Rubik,system-ui,sans-serif;text-align:center;padding:24px'; cover.setAttribute('role', 'status'); document.documentElement.append(cover); } cover.textContent = t; }, hide = () => { cover?.remove(); cover = null; };
  const tell = () => { const e = document.createElement('div'); e.id = 'moved'; e.setAttribute('role', 'status'); e.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:99998;width:min(88%,360px);background:#fffaf0;color:#2a1836;border:4px solid #2a1836;border-radius:16px;box-shadow:0 5px 0 #2a1836;padding:10px 14px;font:800 16px/1.35 Rubik,system-ui,sans-serif;text-align:center'; e.textContent = 'Stoopids has a new address. Log in one more time to keep saving to your account.'; e.onclick = () => e.remove(); document.body.append(e); setTimeout(() => e.remove(), 12000); };
  /* the lock icon version is the only real one: a game started without it would be left behind */
  if (location.protocol === 'http:') {
    const go = () => fetch(`https://${HOME}/icon.png?${Date.now()}`, { mode: 'no-cors', cache: 'no-store' }).then(() => location.replace(`https://${HOME}/`), () => { show('Stoopids just moved to a new address. It is almost ready. This page will open the game by itself in a few minutes.'); setTimeout(go, 8000); });
    show('Opening Stoopids...'); return void go();
  }
  try {
    const L = localStorage, was = L.getItem(FLAG) || '', back = location.hash.match(/^#m=([a-z0-9]+)\.([\w-]+)$/);
    if (back) history.replaceState(null, '', location.pathname);
    if (back && was.split(':')[1] === back[1]) {
      if (!L.getItem('stoopids1') && back[2] !== '0') {
        const o = JSON.parse(decodeURIComponent(escape(atob(back[2].replace(/-/g, '+').replace(/_/g, '/'))))), s = JSON.parse(o.save);
        if (Array.isArray(s.party) && s.party.length) {
          L.setItem('stoopids1', o.save); for (const [k, v] of [['stoopidsalias', o.alias], ['stoopidssync', o.sync], ['stoopids18', o.age]]) if (typeof v === 'string') L.setItem(k, v);
          if (typeof o.guest === 'string' && !L.getItem('stoopidsguest')) L.setItem('stoopidsguest', o.guest);
          if (o.acct) addEventListener('load', () => setTimeout(tell, 900));
        }
      }
      return L.setItem(FLAG, 'done');
    }
    if (was === 'done') return; if (L.getItem('stoopids1')) return L.setItem(FLAG, 'done');
    const tries = +was.split(':')[0] || 0; if (tries > 1 || /bot|crawl|spider|preview|facebookexternalhit/i.test(navigator.userAgent)) return;
    show('Looking for your game...'); const c = new AbortController(), t = setTimeout(() => c.abort(), 4000);
    fetch(OLD, { signal: c.signal, cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(x => { clearTimeout(t); if (!x.includes('stoopids-move-ok')) return hide(); const n = [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join(''); L.setItem(FLAG, `${tries + 1}:${n}`); location.replace(OLD + '#' + n); }).catch(hide);
  } catch (e) { hide(); }
})();

/* ------------------------------------------------------------------
   OLD COPIES: phones hang on to a page for days. When somebody is on the
   title screen and a newer version is up, load it. Never during a game,
   never with a window open, and only once per version.
   ------------------------------------------------------------------ */
(() => {
  const mine = document.querySelector('meta[name="build"]')?.content, $ = id => document.getElementById(id); if (!mine || !/^https?:/.test(location.protocol)) return; let last = 0;
  const idle = () => { const t = $('title'), a = $('age'); return t && !t.hidden && (!a || a.hidden) && ['menu', 'sheet'].every(k => !$(k) || $(k).hidden); };
  const look = async () => {
    if (document.hidden || !idle() || Date.now() - last < 30000) return; last = Date.now();
    try {
      const r = await fetch('build.txt?' + last, { cache: 'no-store' }); if (!r.ok) return; const now = (await r.text()).trim();
      if (!/^[0-9a-f]{10}$/.test(now) || now === mine || !idle() || sessionStorage.getItem('stoopidsbuild') === now) return;
      sessionStorage.setItem('stoopidsbuild', now); location.reload();
    } catch (e) {}
  };
  addEventListener('load', () => setTimeout(look, 600)); addEventListener('pageshow', e => { if (e.persisted) look(); }); document.addEventListener('visibilitychange', look); setInterval(look, 60000);
})();
