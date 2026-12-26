/* ============================================================
   ACCOUNTS: log in with an email, and your game follows you.
   Only used on your own website, and only once firebase-config.js is
   filled in. The version inside Claude never loads this file.
   Talks to Firebase directly, so there is no extra library to load.
   Passwords go straight to Google and are never kept here.
   ============================================================ */
{
  const F = self.FIREBASE || {}, KEY = 'stoopidsacct';
  if (F.apiKey && F.projectId) {
    const ID = (F.authHost || 'https://identitytoolkit.googleapis.com') + '/v1/accounts:', TK = (F.tokenHost || 'https://securetoken.googleapis.com') + '/v1/token', FS = (F.dataHost || 'https://firestore.googleapis.com') + `/v1/projects/${F.projectId}/databases/(default)/documents`;
    let me = null, tok = '', till = 0, stamp = null; try { me = JSON.parse(localStorage.getItem(KEY)); if (!me?.uid || !me.rt) me = null; } catch (e) {}
    const keep = () => { try { me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY); } catch (e) {} };
    const SAY = { EMAIL_EXISTS: 'That email already has an account. Try Log in.', INVALID_LOGIN_CREDENTIALS: 'That email and password do not match.', EMAIL_NOT_FOUND: 'That email and password do not match.', INVALID_PASSWORD: 'That email and password do not match.', INVALID_EMAIL: 'That email does not look right.', MISSING_EMAIL: 'Type your email first.', MISSING_PASSWORD: 'Type a password.', WEAK_PASSWORD: 'Use a longer password, at least 6 characters.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'Use a stronger password.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many tries. Wait a few minutes.', USER_DISABLED: 'This account was turned off.', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Log out and back in first, then try again.', OPERATION_NOT_ALLOWED: 'Accounts are not turned on for this site yet.', CONFIGURATION_NOT_FOUND: 'Accounts are not turned on for this site yet.' };
    const oops = (code, extra) => Object.assign(new Error(SAY[code] || 'That did not work. Try again in a minute.'), { code }, extra);
    const call = async (url, o) => { let r; try { r = await fetch(url, o); } catch (e) { throw Object.assign(new Error('Cannot reach the internet right now.'), { code: 'OFFLINE' }); } const j = await r.json().catch(() => ({})); if (!r.ok) throw oops(String(j.error?.message || j.error?.status || '').split(/[ :]/)[0] || 'HTTP', { http: r.status, status: j.error?.status }); return j; };
    const auth = (what, body) => call(`${ID}${what}?key=${F.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const took = (j, email) => { me = { uid: j.localId, email: j.email || email, rt: j.refreshToken }; tok = j.idToken; till = Date.now() + (+j.expiresIn - 120) * 1000; stamp = null; keep(); };
    const token = async () => {
      if (!me) throw oops('LOGGED_OUT'); if (tok && Date.now() < till) return tok;
      try { const j = await call(`${TK}?key=${F.apiKey}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(me.rt) }); tok = j.id_token; till = Date.now() + (+j.expires_in - 120) * 1000; me.rt = j.refresh_token || me.rt; keep(); return tok; }
      catch (e) { if (['TOKEN_EXPIRED', 'INVALID_REFRESH_TOKEN', 'USER_NOT_FOUND', 'USER_DISABLED'].includes(e.code)) { me = null; tok = ''; keep(); e.out = true; } throw e; }
    };
    const doc = () => `${FS}/saves/${me.uid}`, head = async () => ({ Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' });
    self.ACCOUNT = {
      get in() { return !!me; }, get email() { return me?.email || ''; },
      join: async (email, password) => took(await auth('signUp', { email, password, returnSecureToken: true }), email),
      login: async (email, password) => took(await auth('signInWithPassword', { email, password, returnSecureToken: true }), email),
      forgot: email => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email }),
      logout() { me = null; tok = ''; stamp = null; keep(); },
      /* erases the saved game, then the login itself */
      async remove() { const t = await token(); await call(doc(), { method: 'DELETE', headers: await head() }); await auth('delete', { idToken: t }); this.logout(); },
      /* null when there is no saved game yet */
      async read() { try { const j = await call(doc(), { headers: await head() }); stamp = j.updateTime; return { json: j.fields?.json?.stringValue || '', at: +(j.fields?.at?.integerValue || 0) }; } catch (e) { if (e.http === 404) { stamp = ''; return null; } throw e; } },
      /* refuses to write over a save another device made since we last looked: throws with e.clash */
      async write({ json, at }) {
        if (stamp === null) await this.read(); const body = JSON.stringify({ fields: { json: { stringValue: json }, at: { integerValue: String(Math.floor(at)) } } }), guard = stamp ? 'currentDocument.updateTime=' + encodeURIComponent(stamp) : 'currentDocument.exists=false';
        try { const j = await call(`${doc()}?${guard}`, { method: 'PATCH', headers: await head(), body, keepalive: body.length < 60000 }); stamp = j.updateTime; } catch (e) { if (e.status === 'FAILED_PRECONDITION' || e.status === 'ALREADY_EXISTS' || e.status === 'NOT_FOUND' || e.http === 409) e.clash = true; throw e; }
      }
    };
  }
}
