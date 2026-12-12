/* Brezel sync: sign in with Google once per device, then progress is saved to and loaded from
   the cloud by itself. The furthest progress from any device always wins (see mergeProgress). */
import config from './firebase-config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';
const B = window.Brezel;
const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let fb = null, user = null, status = 'Connecting…', pushTimer = null, pulling = null, ready = false;

const Sync = {
  card() {
    const body = !config ? '<p class="muted">Sync is not set up yet.</p>'
      : user ? `<div class="field"><div class="lab">Signed in<small>${h(user.email || user.displayName || 'Google account')}. Your progress is saved online and shared with your other devices.</small></div><button class="btn small" data-sync="out">Sign out</button></div>
        <p class="muted" style="margin:8px 0 0">${h(status)}</p>`
      : `<div class="field"><div class="lab">Use on more than one device<small>Sign in with the same Google account on each phone, tablet or computer. The app then opens at your latest lesson everywhere.</small></div><button class="btn small primary" data-sync="in" ${fb ? '' : 'disabled'}>Sign in with Google</button></div>
        ${fb ? '' : `<p class="muted" style="margin:8px 0 0">${h(status)}</p>`}`;
    return `<section class="card"><h3>Sync across devices</h3>${body}</section>`;
  },
  /* Called by app.js after every local save. */
  saved() {
    if (!user || pulling) return;
    clearTimeout(pushTimer); pushTimer = setTimeout(push, 1500);
  }
};
window.BrezelSync = Sync;

function setStatus(t) { status = t; if (B.isSettings()) B.render(); }

async function push() {
  if (!user) return;
  try {
    await fb.setDoc(fb.doc(fb.db, 'progress', user.uid), { data: JSON.stringify(B.state()), savedAt: B.state().savedAt || Date.now() });
    setStatus(`Saved online at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`);
  } catch (e) { console.warn('Brezel sync: save failed', e); setStatus('Could not save online just now. It will try again.'); }
}

/* Fetch the cloud copy, combine it with this device, and position the app at the furthest lesson. */
async function pull() {
  if (!user || pulling) return pulling;
  pulling = (async () => {
    try {
      const snap = await fb.getDoc(fb.doc(fb.db, 'progress', user.uid));
      const local = B.state();
      if (snap.exists()) {
        const remote = JSON.parse(snap.data().data);
        const merged = B.merge(local, remote);
        if (JSON.stringify(merged) !== JSON.stringify(local)) B.adopt(merged);
        if (JSON.stringify(merged) !== JSON.stringify(remote)) await push(); else setStatus('Up to date.');
      } else await push();
    } catch (e) { console.warn('Brezel sync: load failed', e); setStatus('Offline. Your progress will sync when you are back online.'); }
  })();
  try { await pulling; } finally { pulling = null; }
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-sync]'); if (!b || !fb) return;
  if (b.dataset.sync === 'in') {
    try { await fb.signInWithPopup(fb.auth, new fb.GoogleAuthProvider()); }
    catch (err) {
      if (err && err.code === 'auth/popup-blocked') await fb.signInWithRedirect(fb.auth, new fb.GoogleAuthProvider());
      else if (!(err && /cancelled|closed-by-user/.test(err.code))) B.toast('Sign-in did not work. Please try again.');
    }
  } else { await fb.signOut(fb.auth); B.toast('Signed out. Progress stays on this device.'); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
window.addEventListener('online', () => pull());

async function start() {
  if (!config) return;
  try {
    const [{ initializeApp }, A, F] = await Promise.all([
      import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-firestore.js')]);
    const app = initializeApp(config);
    const auth = A.getAuth(app);
    await A.setPersistence(auth, A.browserLocalPersistence);
    fb = { auth, db: F.getFirestore(app), doc: F.doc, getDoc: F.getDoc, setDoc: F.setDoc,
      GoogleAuthProvider: A.GoogleAuthProvider, signInWithPopup: A.signInWithPopup, signInWithRedirect: A.signInWithRedirect, signOut: A.signOut };
    A.getRedirectResult(auth).catch(() => {});
    A.onAuthStateChanged(auth, u => {
      const first = !ready; ready = true; user = u;
      if (u) { setStatus('Checking for progress from your other devices…'); pull(); if (!first) B.toast('Signed in. Your progress will now sync.'); }
      else setStatus('');
      B.render();
    });
  } catch (e) { console.warn('Brezel sync unavailable', e); setStatus('Sync needs an internet connection.'); B.render(); }
}
start();
