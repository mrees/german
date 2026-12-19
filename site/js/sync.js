/* Brezel sync: sign in with Google once per device, then progress is saved to and loaded from
   the Firebase project "Duo German" (Realtime Database, one private record per Google account).
   Progress always stays on the device too, so the app works offline and without signing in.
   The furthest progress from any device always wins (see mergeProgress in app.js).
   Replaces here.now Site Data, which here.now is discontinuing (v1.10). */
import config from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1/';
const OLD_API = './.herenow/data/progress';   /* old here.now copy, read once to carry progress over */
const IMPORTED_KEY = 'brezel.herenowImported';
const B = window.Brezel;
const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let fb = null, user = null, ready = false, status = 'Connecting…', ok = false, pushTimer = null, pulling = null, lastPull = 0;

/* Progress is gzipped and base64-encoded so a full year of history stays small. */
async function pack(obj) {
  const json = JSON.stringify(obj);
  if (!('CompressionStream' in window)) return 'j:' + json;
  const buf = await new Response(new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  let bin = ''; new Uint8Array(buf).forEach(b => { bin += String.fromCharCode(b); });
  return 'z:' + btoa(bin);
}
async function unpack(s) {
  if (s.startsWith('j:')) return JSON.parse(s.slice(2));
  const bytes = Uint8Array.from(atob(s.slice(2)), c => c.charCodeAt(0));
  return JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}

function setStatus(t, good = ok) { status = t; ok = good; if (B.isSettings()) B.render(); }

const Sync = {
  card() {
    const body = user
      ? `<p class="muted" style="margin:4px 0 0">Signed in as ${h(user.email || user.displayName || 'your Google account')}. Your progress is saved online and shared with every device where you sign in with this account.</p>
        <p class="muted" style="margin:8px 0 0">${h(status)}</p>
        <div class="field"><div class="lab">Finished for now?<small>Saves your progress online straight away, ready for your other devices.</small></div><button class="btn small primary" data-sync="finish">Save and finish</button></div>
        <div class="field"><div class="lab">Just switched device?<small>Fetches your latest progress from your other devices.</small></div><button class="btn small" data-sync="pull">Get latest</button></div>
        <div class="field"><div class="lab">Sign out<small>Your progress stays on this device.</small></div><button class="btn small" data-sync="out">Sign out</button></div>`
      : `<div class="field"><div class="lab">Use on more than one device<small>Sign in with the same Google account on each phone, tablet or computer. The app then opens at your latest lesson everywhere. Until then, progress is kept on this device only.</small></div><button class="btn small primary" data-sync="in" ${fb ? '' : 'disabled'}>Sign in with Google</button></div>
        ${fb ? '' : `<p class="muted" style="margin:8px 0 0">${h(status)}</p>`}`;
    return `<section class="card"><h3>Sync across devices</h3>${body}</section>`;
  },
  /* Called by app.js after every local save. */
  saved() { if (!user || pulling) return; clearTimeout(pushTimer); pushTimer = setTimeout(push, 1500); }
};
window.BrezelSync = Sync;

const ref = () => fb.ref(fb.db, 'progress/' + user.uid);
/* Never wait forever: if the database does not answer in 20 seconds, report it and try again later. */
const timed = (p, ms = 20000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

async function push() {
  clearTimeout(pushTimer); pushTimer = null;
  if (!user) return;
  try {
    await timed(fb.set(ref(), { state: await pack(B.state()), savedAt: B.state().savedAt || Date.now() }));
    setStatus(`Saved online at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`, true);
  } catch (e) { console.warn('Brezel sync: save failed', e); setStatus('Could not save online just now. It will try again.', false); }
}

/* One time per device: bring in progress saved by the old here.now storage, while it still answers. */
async function oldCopies() {
  if (localStorage.getItem(IMPORTED_KEY)) return [];
  const found = [];
  try {
    let cursor = '';
    do {
      const r = await timed(fetch(`${OLD_API}?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, { cache: 'no-store', credentials: 'same-origin' }), 10000);
      if (!r.ok) break;
      const page = await r.json();
      for (const rec of page.records || []) { try { found.push(await unpack(rec.data.state)); } catch (e) { /* skip a bad copy */ } }
      cursor = page.nextCursor || '';
    } while (cursor);
  } catch (e) { return []; }   /* offline: try again next time */
  return found;
}

/* Fetch the online copy, combine it with this device (and any old here.now copy), and open at the furthest lesson. */
async function pull() {
  if (!user) return;
  if (pulling) return pulling;
  pulling = (async () => {
    try {
      lastPull = Date.now();
      const snap = await timed(fb.get(ref()));
      const remote = snap.exists() && snap.val().state ? await unpack(snap.val().state).catch(() => null) : null;
      const old = await oldCopies();
      const local = B.state();
      let merged = local;
      for (const o of old) merged = B.merge(merged, o);
      if (remote) merged = B.merge(merged, remote);
      if (JSON.stringify(merged) !== JSON.stringify(local)) B.adopt(merged);
      if (!remote || JSON.stringify(merged) !== JSON.stringify(remote)) await push(); else setStatus('Up to date.', true);
      if (ok) localStorage.setItem(IMPORTED_KEY, '1');
    } catch (e) { console.warn('Brezel sync: load failed', e); setStatus('Offline. Your progress will sync when you are back online.', false); }
  })();
  try { await pulling; } finally { pulling = null; }
}

/* Save straight away when the app is put away; fetch again whenever it comes back or gets focus. */
const freshen = () => { if (Date.now() - lastPull > 5000) pull(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (pushTimer) push(); } else freshen(); });
window.addEventListener('pagehide', () => { if (pushTimer) push(); });
window.addEventListener('focus', freshen);
window.addEventListener('online', () => pull());
setInterval(() => { if (!document.hidden && !pushTimer) pull(); }, 60000);

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-sync]'); if (!b) return;
  const what = b.dataset.sync;
  if (what === 'in' && fb) {
    try { await fb.signInWithPopup(fb.auth, new fb.GoogleAuthProvider()); }
    catch (err) {
      if (err && /popup-blocked|operation-not-supported/.test(err.code)) await fb.signInWithRedirect(fb.auth, new fb.GoogleAuthProvider());
      else if (!(err && /cancelled|closed-by-user/.test(err.code))) B.toast('Sign-in did not work. Please try again.');
    }
  } else if (what === 'out' && fb) {
    if (pushTimer) await push();
    await fb.signOut(fb.auth); B.toast('Signed out. Your progress stays on this device.');
  } else if (what === 'finish') {
    setStatus('Saving…'); await push();
    B.toast(ok ? 'Progress saved. You can close the app now.' : 'Could not save just now. Check your internet and try again.');
  } else if (what === 'pull') {
    if (pushTimer) await push();
    setStatus('Checking…'); await pull(); B.toast(ok ? 'You have your latest progress.' : 'Could not reach the internet just now.');
  }
});

async function start() {
  try {
    const [{ initializeApp }, A, F] = await Promise.all([
      import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-database.js')]);
    const app = initializeApp(config);
    const auth = A.getAuth(app);
    await A.setPersistence(auth, A.browserLocalPersistence);
    fb = { auth, db: F.getDatabase(app), ref: F.ref, get: F.get, set: F.set,
      GoogleAuthProvider: A.GoogleAuthProvider, signInWithPopup: A.signInWithPopup, signInWithRedirect: A.signInWithRedirect, signOut: A.signOut };
    A.getRedirectResult(auth).catch(() => {});
    A.onAuthStateChanged(auth, u => {
      const first = !ready; ready = true; user = u;
      if (u) { setStatus('Checking for progress from your other devices…', false); pull(); if (!first) B.toast('Signed in. Your progress will now sync.'); }
      else { clearTimeout(pushTimer); pushTimer = null; setStatus('', false); }
      B.render();
    });
  } catch (e) { console.warn('Brezel sync unavailable', e); setStatus('Sync needs an internet connection. Your progress is safe on this device.', false); B.render(); }
}
start();
