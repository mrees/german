/* Brezel sync: keeps progress in step across devices using here.now Site Data.
   The site is locked to Michael's email by here.now, so one shared progress record is private.
   The furthest progress from any device always wins (see mergeProgress in app.js). */
const B = window.Brezel;
const API = './.herenow/data/progress';
const ID_KEY = 'brezel.syncId';
const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let status = 'Connecting…', who = '', ok = false, pushTimer = null, pulling = null;

/* Progress is gzipped and base64-encoded so a full year of history fits in one record. */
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

async function call(method, url, body) {
  const r = await fetch(url, {
    method, cache: 'no-store', credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json', ...(method === 'POST' ? { 'Idempotency-Key': crypto.randomUUID() } : {}) } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  if (!r.ok) throw new Error(`${method} ${r.status}`);
  return r.status === 204 ? null : r.json();
}

function setStatus(t, good = ok) { status = t; ok = good; if (B.isSettings()) B.render(); }

const Sync = {
  card() {
    return `<section class="card"><h3>Sync across devices</h3>
      <p class="muted" style="margin:4px 0 0">Your progress is saved online and shared with every phone, tablet or computer where you open this app${who ? ` as ${h(who)}` : ''}. The app opens at your latest lesson everywhere.</p>
      <p class="muted" style="margin:8px 0 0">${h(status)}</p></section>`;
  },
  /* Called by app.js after every local save. */
  saved() { if (pulling) return; clearTimeout(pushTimer); pushTimer = setTimeout(push, 1500); }
};
window.BrezelSync = Sync;

async function push() {
  try {
    const body = { state: await pack(B.state()), saved_at: B.state().savedAt || Date.now() };
    const id = localStorage.getItem(ID_KEY);
    if (id) await call('PATCH', `${API}/${encodeURIComponent(id)}`, body);
    else { const { record } = await call('POST', API, body); localStorage.setItem(ID_KEY, record.id); }
    setStatus(`Saved online at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`, true);
  } catch (e) { console.warn('Brezel sync: save failed', e); setStatus('Could not save online just now. It will try again.', false); }
}

/* Fetch every saved copy, combine them with this device, and open at the furthest lesson. */
async function pull() {
  if (pulling) return pulling;
  pulling = (async () => {
    try {
      const records = [];
      let cursor = '';
      do {
        const page = await call('GET', `${API}?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
        records.push(...(page.records || [])); cursor = page.nextCursor || '';
      } while (cursor);
      records.sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
      const local = B.state();
      let merged = local;
      for (const r of records) { try { merged = B.merge(merged, await unpack(r.data.state)); } catch (e) { console.warn('Brezel sync: skipped a bad copy', e); } }
      /* Everyone writes to the oldest record, so all devices share one copy. */
      if (records.length) localStorage.setItem(ID_KEY, records[0].id); else localStorage.removeItem(ID_KEY);
      if (JSON.stringify(merged) !== JSON.stringify(local)) B.adopt(merged);
      const remote = records.length ? await unpack(records[0].data.state).catch(() => null) : null;
      if (!remote || JSON.stringify(merged) !== JSON.stringify(remote)) await push();
      else setStatus('Up to date.', true);
    } catch (e) { console.warn('Brezel sync: load failed', e); setStatus('Offline. Your progress will sync when you are back online.', false); }
  })();
  try { await pulling; } finally { pulling = null; }
}

document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
window.addEventListener('online', () => pull());
fetch('./.herenow/me', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => { if (j && j.email) { who = j.email; B.render(); } }).catch(() => {});
pull();
