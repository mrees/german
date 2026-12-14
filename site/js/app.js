/* Brezel — German learning app. No build step, no dependencies; progress lives in localStorage. */
(() => {
'use strict';

/* ================= utilities ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/* Line icon from the sprite in index.html (michaelrees brand: no emoji). */
const ic = name => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const dayStr = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => dayStr(new Date());
const addDays = (n, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() + n); return d; };
const dayDiff = (a, b) => { const p = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((p(b) - p(a)) / 864e5); };

/* ================= course index ================= */
const COURSE = window.COURSE;
const FLAT = [], ALLW = [], ALLS = [];
COURSE.forEach(u => u.lessons.forEach(l => {
  l.unit = u; FLAT.push(l);
  if (l.voice) return;
  l.words.forEach(w => ALLW.push({ de: w[0], en: w[1], les: l.id }));
  l.sents.forEach(s => ALLS.push({ de: s[0], en: s[1], alts: s[2] || [], les: l.id }));
}));

/* ================= state ================= */
const KEY = 'brezel.v1';
const MAX_HEARTS = 5, REGEN_MS = 20 * 60 * 1000, REFILL_COST = 30, FREEZE_COST = 60, MAX_FREEZES = 2;
const DEFAULTS = {
  xp: 0, gems: 50, hearts: MAX_HEARTS, heartsAt: Date.now(),
  streak: 0, best: 0, lastDay: null, freezes: 1,
  goal: 20, goalPaid: null, history: {}, done: {}, items: {}, ach: {},
  lessons: 0, perfect: 0, spoken: 0, voiceDone: 0, onboarded: false,
  settings: { remind: false, time: '19:00', notified: null, sfx: true, unlockAll: false, voice: '' }
};
let S = load();
function load(from) {
  let saved = from || {};
  if (!from) try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* first run or storage blocked */ }
  return { ...structuredClone(DEFAULTS), ...saved, settings: { ...DEFAULTS.settings, ...(saved.settings || {}) } };
}
function save() {
  S.savedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage blocked: session-only progress */ }
  if (window.BrezelSync) window.BrezelSync.saved();
}
/* Combine progress from two devices so nothing is lost: finished lessons, stars, XP and word
   history keep the best of both; gems, hearts, streak and settings come from the newer copy. */
function mergeProgress(a, b) {
  const [older, newer] = (a.savedAt || 0) >= (b.savedAt || 0) ? [b, a] : [a, b];
  if ((newer.resetAt || 0) > (older.savedAt || 0)) return newer; /* a reset after the other copy was saved wins */
  /* A brand-new device with no progress yet must not overwrite gems, hearts or streak from a used one. */
  const used = x => (x.xp || 0) > 0 || Object.keys(x.done || {}).length > 0;
  if (!used(newer) && used(older)) return mergeProgress({ ...newer, savedAt: 0 }, older);
  const m = { ...older, ...newer, settings: { ...older.settings, ...newer.settings } };
  ['xp', 'lessons', 'perfect', 'spoken', 'voiceDone', 'best'].forEach(k => { m[k] = Math.max(a[k] || 0, b[k] || 0); });
  m.onboarded = !!(a.onboarded || b.onboarded);
  /* The streak comes from whichever device practised most recently. */
  const st = (a.lastDay || '') > (b.lastDay || '') ? a : (b.lastDay || '') > (a.lastDay || '') ? b : (a.streak || 0) >= (b.streak || 0) ? a : b;
  m.streak = st.streak || 0; m.lastDay = st.lastDay || null;
  m.history = { ...a.history }; Object.entries(b.history || {}).forEach(([d, v]) => { m.history[d] = Math.max(m.history[d] || 0, v); });
  m.ach = { ...b.ach, ...a.ach };
  m.done = { ...a.done }; Object.entries(b.done || {}).forEach(([id, d]) => { const x = m.done[id]; m.done[id] = !x || (d.stars || 0) > (x.stars || 0) ? d : x; });
  m.items = { ...a.items }; Object.entries(b.items || {}).forEach(([k, it]) => { const x = m.items[k] || { r: 0, w: 0 }; m.items[k] = { ...x, ...it, r: Math.max(x.r || 0, it.r || 0), w: Math.max(x.w || 0, it.w || 0) }; });
  return m;
}
/* Show the next lesson to do, so the Learn page opens where you left off. */
function showNextLesson() {
  if (tab !== 'learn') return;
  const el = $('.lrow.next'); if (el) el.scrollIntoView({ block: 'center' });
}

function tickHearts() {
  const now = Date.now();
  if (S.hearts >= MAX_HEARTS) { S.heartsAt = now; return; }
  while (S.hearts < MAX_HEARTS && now - S.heartsAt >= REGEN_MS) { S.hearts++; S.heartsAt += REGEN_MS; }
  if (S.hearts >= MAX_HEARTS) S.heartsAt = now;
}
/* Called whenever the date may have moved on: spends freezes or resets a missed streak. */
function rollover() {
  if (!S.lastDay || !S.streak) return;
  const missed = dayDiff(S.lastDay, today()) - 1;
  if (missed <= 0) return;
  if (S.freezes >= missed) {
    S.freezes -= missed; S.lastDay = dayStr(addDays(-1));
    toast(`Streak freeze used — your ${S.streak}-day streak is safe`);
  } else { S.streak = 0; }
  save();
}
const xpToday = () => S.history[today()] || 0;
const stars = l => (S.done[l.id] || {}).stars || 0;
const unlocked = l => { const i = FLAT.indexOf(l); return S.settings.unlockAll || i === 0 || !!S.done[FLAT[i - 1].id]; };
const nextLesson = () => FLAT.find(l => !S.done[l.id]);
const level = () => Math.floor(S.xp / 100) + 1;

/* ================= speech ================= */
const Speech = {
  voices: [], voice: null, broken: false, rec: null,
  SR: window.SpeechRecognition || window.webkitSpeechRecognition,
  init() {
    if (!('speechSynthesis' in window)) return;
    const loadVoices = () => {
      this.voices = speechSynthesis.getVoices().filter(v => /^de/i.test(v.lang));
      /* Prefer voices stored on the device: online voices add a noticeable pause before speaking. */
      const local = this.voices.filter(v => v.localService), nice = v => /Anna|Petra|Markus|Google Deutsch|Katja|Hedda/i.test(v.name);
      this.voice = this.voices.find(v => v.name === S.settings.voice)
        || local.find(nice) || local[0]
        || this.voices.find(nice) || this.voices[0] || null;
    };
    loadVoices();
    speechSynthesis.addEventListener('voiceschanged', loadVoices);
  },
  /* Plays the recorded clip when there is one (instant), otherwise the device's speech voice. */
  say(text, { slow = false, onend, tts = false } = {}) {
    let fired = false;
    const end = () => { if (!fired) { fired = true; onend && onend(); } };
    this.hush(true);
    if (!tts && Clips.play(text, slow, end)) return;
    this.tts(text, slow, end);
  },
  /* Stops any clip or speech that is playing. */
  hush(keepTts) {
    Clips.cancel();
    if (!keepTts && 'speechSynthesis' in window) speechSynthesis.cancel();
  },
  tts(text, slow, end) {
    if (!('speechSynthesis' in window)) return end();
    /* Cancelling when nothing is playing makes some phones pause before the next line, so only cancel if needed. */
    if ((speechSynthesis.speaking || speechSynthesis.pending) && !this.warming) speechSynthesis.cancel();
    if (speechSynthesis.paused) speechSynthesis.resume();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'de-DE'; if (this.voice) u.voice = this.voice;
    u.rate = slow ? 0.6 : 0.92;
    u.onend = u.onerror = end;
    speechSynthesis.speak(u);
  },
  /* Wake the speech engine silently on the first tap, so the first real word plays without a start-up pause. */
  warm() {
    if (this.warmed || !('speechSynthesis' in window)) return;
    this.warmed = true;
    const u = new SpeechSynthesisUtterance(' ');
    u.lang = 'de-DE'; if (this.voice) u.voice = this.voice; u.volume = 0;
    this.warming = true; u.onend = u.onerror = () => { this.warming = false; };
    setTimeout(() => { this.warming = false; }, 1500);
    speechSynthesis.speak(u);
  },
  canListen() { return !!this.SR && !this.broken; },
  listen({ onInterim, onFinal, onError }) {
    const r = new this.SR();
    r.lang = 'de-DE'; r.interimResults = true; r.maxAlternatives = 4; r.continuous = false;
    let final = null, ended = false;
    r.onresult = e => {
      const res = e.results[e.results.length - 1];
      const alts = [...res].map(a => a.transcript);
      if (res.isFinal) final = alts; else onInterim && onInterim(alts[0]);
    };
    r.onerror = e => {
      if (ended) return; ended = true;
      if (['network', 'service-not-allowed', 'language-not-supported', 'audio-capture'].includes(e.error)) this.broken = true;
      onError(e.error);
    };
    r.onend = () => { if (ended) return; ended = true; final ? onFinal(final) : onError('no-speech'); };
    try { r.start(); } catch { ended = true; onError('start-failed'); }
    this.rec = r;
  },
  stop() { try { this.rec && this.rec.stop(); } catch { /* already stopped */ } }
};

/* ================= answer matching ================= */
const NUMS = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
// NFC first: some phone keyboards send ü as u + a separate dot mark.
const norm = s => s.normalize('NFC').toLowerCase()
  .replace(/(\d+)[:.]00/g, '$1')
  .replace(/\d+/g, n => NUMS[+n] || n)
  .replace(/['’‘`´]/g, '')
  .replace(/[.,!?;:"„“”…()\-–—]/g, ' ')
  .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
  .replace(/\s+/g, ' ').trim();
const fold = s => norm(s).replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u');
function lev(a, b) {
  if (a === b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
/* Typed answers: exact, then missing umlauts, then a one-letter slip — each with a gentler note. */
function checkTyped(input, answers, soft = []) {
  const n = norm(input);
  if (!n) return { ok: false };
  if (answers.some(a => norm(a) === n)) return { ok: true };
  if (soft.some(a => norm(a) === n)) return { ok: true, note: `Remember the article: ${answers[0]}` };
  if (answers.some(a => fold(a) === fold(input))) return { ok: true, note: `Watch the umlauts: ${answers[0]}` };
  if (answers.some(a => { const t = norm(a); return t.length >= 5 && lev(t, n) <= (t.length >= 14 ? 2 : 1); })) return { ok: true, note: `Small typo — it’s: ${answers[0]}` };
  return { ok: false };
}
const wordLike = (a, b) => a === b || (b.length >= 4 && lev(a, b) <= (b.length >= 8 ? 2 : 1));
/* Spoken answers: share of expected words found, in order, in the best recognition alternative. */
function speechScore(alts, expected) {
  const want = norm(expected).split(' ');
  let best = { score: -1, flags: want.map(() => false), heard: alts[0] || '' };
  for (const alt of alts) {
    const got = norm(alt).split(' '); let p = 0;
    const flags = want.map(w => { for (let i = p; i < got.length; i++) if (wordLike(got[i], w)) { p = i + 1; return true; } return false; });
    const score = flags.filter(Boolean).length / want.length;
    if (score > best.score) best = { score, flags, heard: alt };
  }
  best.ok = best.score >= 0.65;
  return best;
}

/* ================= recorded clips ================= */
/* German phrases recorded with tools/record-audio.sh live in audio/. Playing a decoded clip through
   Web Audio starts at once, unlike device speech. Keep clipKey in step with tools/make-phrases.js. */
const clipKey = t => t.toLowerCase().replace(/[.,!?;:“”„"…]/g, '').replace(/\s+/g, ' ').trim();
const Clips = {
  index: null, bufs: new Map(), src: null, seq: 0,
  init() {
    if (!(window.AudioContext || window.webkitAudioContext) || !window.fetch) return;
    fetch('audio/index.json').then(r => (r.ok ? r.json() : null)).then(j => { this.index = j; if (L) this.preload(L.queue); }).catch(() => {});
  },
  url(text, slow) { const n = this.index && typeof text === 'string' && this.index[clipKey(text)]; return n ? `audio/${n}${slow ? '-s' : ''}.m4a` : null; },
  load(url) {
    if (!this.bufs.has(url)) {
      const p = fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
        .then(b => new Promise((res, rej) => audioCtx().decodeAudioData(b, res, rej)));
      p.catch(() => this.bufs.delete(url));
      this.bufs.set(url, p);
    }
    return this.bufs.get(url);
  },
  /* Fetch and decode, ahead of time, every phrase found in the given exercises or strings. */
  preload(items) {
    if (!this.index) return;
    const walk = v => { if (typeof v === 'string') { const u = this.url(v); if (u) this.load(u).catch(() => {}); } else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
    walk(items);
  },
  cancel() { this.seq++; try { this.src && this.src.stop(); } catch { /* already stopped */ } this.src = null; },
  play(text, slow, end) {
    const url = this.url(text, slow); if (!url) return false;
    let ctx; try { ctx = audioCtx(); } catch { return false; }
    if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending) && !Speech.warming) speechSynthesis.cancel();
    const my = this.seq;
    this.load(url).then(buf => {
      if (my !== this.seq) return;
      const s = ctx.createBufferSource(); s.buffer = buf; s.connect(ctx.destination);
      s.onended = () => { if (this.src === s) this.src = null; end(); };
      this.src = s; s.start();
    }, () => { if (my === this.seq) Speech.tts(text, slow, end); });
    return true;
  }
};

/* ================= sound effects ================= */
let actx;
/* One shared audio context, created and woken on the first tap so effects play at once. */
function audioCtx() {
  actx = actx || new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(freqs, dur = 0.11, type = 'sine') {
  if (!S.settings.sfx) return;
  try {
    audioCtx();
    freqs.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * dur;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.14, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.03);
    });
  } catch { /* audio unavailable */ }
}
const sfx = { ok: () => tone([660, 880]), bad: () => tone([220, 180], 0.14, 'triangle'), win: () => tone([523, 659, 784, 1047], 0.13) };

/* ================= toast + modal ================= */
let toastTimer;
function toast(msg) {
  const t = $('#toast'); if (!t) return;
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}
function modal(html) { const m = $('#modal'); m.innerHTML = `<div class="card" role="dialog" aria-modal="true">${html}</div>`; m.hidden = false; return m; }
function closeModal() { $('#modal').hidden = true; $('#modal').innerHTML = ''; }

/* ================= exercise builders ================= */
const toks = s => s.replace(/[.,!?;:“”„"]/g, '').split(/\s+/).filter(Boolean);
const enToks = s => toks(s).map((t, i) => (i === 0 && t !== 'I' ? t.toLowerCase() : t));
const lessonWords = id => ALLW.filter(w => w.les === id);
function others(pool, value, field, n) {
  const seen = new Set([value.toLowerCase()]), out = [];
  for (const c of shuffle(pool)) {
    const v = c[field]; if (seen.has(v.toLowerCase())) continue;
    seen.add(v.toLowerCase()); out.push(v); if (out.length === n) break;
  }
  return out;
}
function bankFor(answer, s, de) {
  const have = new Set(answer.map(t => t.toLowerCase())), extra = [];
  const near = ALLS.filter(x => x.les.slice(0, 2) === s.les.slice(0, 2) && x !== s);
  for (const x of shuffle(near).concat(shuffle(ALLS))) {
    for (const t of shuffle(de ? toks(x.de) : enToks(x.en))) {
      if (!have.has(t.toLowerCase())) { have.add(t.toLowerCase()); extra.push(t); break; }
    }
    if (extra.length >= (answer.length <= 3 ? 4 : 3)) break;
  }
  return shuffle(answer.concat(extra));
}
const noArticle = de => de.replace(/^(der|die|das) /, '');
const MK = {
  mcqDeEn: w => ({ type: 'mcq', key: w.de, kind: 'Reading', title: 'What does this mean?', prompt: w.de, speak: w.de, answer: w.en,
    options: shuffle([w.en, ...others(lessonWords(w.les), w.en, 'en', 3)]) }),
  mcqEnDe: w => ({ type: 'mcq', key: w.de, kind: 'Vocabulary', title: 'How do you say this in German?', prompt: w.en, answer: w.de, optsDe: true, sayAfter: w.de,
    options: shuffle([w.de, ...others(lessonWords(w.les), w.de, 'de', 3)]) }),
  mcqListen: w => ({ type: 'mcq', key: w.de, kind: 'Listening', title: 'What do you hear?', listen: w.de, answer: w.en, reveal: w.de,
    options: shuffle([w.en, ...others(lessonWords(w.les), w.en, 'en', 3)]) }),
  match: ws => ({ type: 'match', key: null, pairs: shuffle(ws).slice(0, 5) }),
  typeWord: w => ({ type: 'type', key: w.de, kind: 'Writing', title: 'Write this in German', prompt: w.en, answers: [w.de], soft: [noArticle(w.de)], sayAfter: w.de }),
  buildEn: s => ({ type: 'build', key: s.de, kind: 'Reading', title: 'Translate into English', prompt: s.de, speak: s.de, answers: [s.en], target: enToks(s.en), bank: bankFor(enToks(s.en), s, false) }),
  buildDe: s => ({ type: 'build', key: s.de, kind: 'Writing', title: 'Build this sentence in German', prompt: s.en, answers: [s.de, ...s.alts], target: toks(s.de), bank: bankFor(toks(s.de), s, true), de: true, sayAfter: s.de }),
  listenBuild: s => ({ type: 'build', key: s.de, kind: 'Listening', title: 'Tap what you hear', listen: s.de, answers: [s.de], target: toks(s.de), bank: bankFor(toks(s.de), s, true), de: true, reveal: s.en }),
  typeDe: s => ({ type: 'type', key: s.de, kind: 'Writing', title: 'Write this in German', prompt: s.en, answers: [s.de, ...s.alts], sayAfter: s.de }),
  listenType: s => ({ type: 'type', key: s.de, kind: 'Listening', title: 'Type what you hear', listen: s.de, answers: [s.de], reveal: s.en }),
  speak: s => ({ type: 'speak', key: s.de, de: s.de, en: s.en })
};
function genLesson(les, lvl) {
  const W = lessonWords(les.id), SX = ALLS.filter(s => s.les === les.id), ws = shuffle(W), ex = [];
  if (lvl === 0) {
    ws.slice(0, 4).forEach((w, i) => ex.push(i % 2 ? MK.mcqEnDe(w) : MK.mcqDeEn(w)));
    ex.push(MK.match(W), MK.mcqListen(ws[4]), MK.mcqEnDe(ws[5]));
  } else {
    ex.push(MK.match(W));
    ws.slice(0, 2).forEach(w => ex.push(MK.mcqListen(w)));
    ws.slice(2, lvl >= 2 ? 6 : 4).forEach(w => ex.push(MK.typeWord(w)));
  }
  const cycle = lvl === 0 ? ['buildEn', 'buildDe', 'speak', 'listenBuild', 'typeDe', 'speak']
    : lvl === 1 ? ['typeDe', 'speak', 'listenType', 'buildDe', 'speak', 'typeDe']
    : ['typeDe', 'speak', 'listenType', 'typeDe', 'speak', 'listenType'];
  const ss = shuffle(SX);
  ss.forEach((s, i) => ex.push(MK[cycle[i % cycle.length]](s)));
  ex.push(MK.speak(ss[0]));
  return ex;
}
function genVoice(les) { return les.turns.map(t => ({ type: 'turn', key: t.say, ...t })); }
function genPractice(mode) {
  let ids = FLAT.filter(l => !l.voice && S.done[l.id]).map(l => l.id);
  if (!ids.length) ids = [FLAT[0].id];
  const weak = pool => shuffle(pool.filter(x => ids.includes(x.les)))
    .sort((a, b) => { const sc = x => { const it = S.items[x.de] || {}; return (it.r || 0) - 2 * (it.w || 0); }; return sc(a) - sc(b); });
  const W = weak(ALLW), SX = weak(ALLS);
  if (mode === 'speak') return SX.slice(0, 8).map(MK.speak);
  if (mode === 'listen') return [...W.slice(0, 4).map(MK.mcqListen), ...SX.slice(0, 5).map((s, i) => (i % 2 ? MK.listenBuild(s) : MK.listenType(s)))];
  const cycle = ['typeDe', 'speak', 'listenType', 'buildDe', 'buildEn', 'speak'];
  return [...W.slice(0, 4).map((w, i) => (i % 2 ? MK.typeWord(w) : MK.mcqEnDe(w))), ...SX.slice(0, 6).map((s, i) => MK[cycle[i]](s))];
}

/* ================= lesson engine ================= */
let L = null;
const lbody = () => $('#lbody'), lfoot = () => $('#lfoot');
const PRAISE = ['Richtig!', 'Sehr gut!', 'Genau!', 'Super!', 'Prima!', 'Toll!'];

function openLesson(kind, lesson, queue, title) {
  L = { kind, lesson, queue, total: queue.length, doneCount: 0, mistakes: 0, log: [], noSpeak: false, title };
  Clips.preload(queue);
  $('#lesson').hidden = false; document.body.style.overflow = 'hidden';
  updateTop(); showIntro();
}
function closeLesson() {
  Speech.stop(); Speech.hush();
  L = null; $('#lesson').hidden = true; document.body.style.overflow = '';
  render();
}
function startLesson(les) {
  tickHearts();
  if (S.hearts <= 0) return noHearts(false);
  if (les.voice) openLesson('voice', les, genVoice(les));
  else openLesson('lesson', les, genLesson(les, Math.min(stars(les), 2)));
}
function startPractice(mode) {
  const titles = { mixed: ['Mixed review', 'target'], speak: ['Speaking drill', 'mic'], listen: ['Listening drill', 'headphones'] };
  openLesson('practice', null, genPractice(mode), titles[mode]);
}
function updateTop() {
  $('#lbar').style.width = `${L ? Math.round(100 * L.doneCount / L.total) : 0}%`;
  $('#lhearts').innerHTML = L && L.kind === 'lesson' ? `${ic('heart')} ${S.hearts}` : '';
}
function foot(html, cls = '') { const f = lfoot(); f.hidden = false; f.className = 'l-foot ' + cls; f.innerHTML = `<div>${html}</div>`; }
/* Hide AND empty the footer: an old Start/Continue button left there shares the id "lgo" and,
   with the footer above the lesson body (v1.08), was found first, so typed answers could never be checked. */
function hideFoot() { const f = lfoot(); f.hidden = true; f.innerHTML = ''; }
function footCheck(onCheck) { foot('<span class="grow"></span><button class="btn primary" id="lgo" disabled>Check</button>'); $('#lgo').onclick = onCheck; }
const ready = on => { const b = $('#lgo'); if (b) b.disabled = !on; };
const speakable = () => 'speechSynthesis' in window;
const spkBtn = (text, cls = '') => `<button class="spk ${cls}" data-say="${h(text)}" aria-label="Listen">${ic('volume')}</button>`;
const head = ex => `<div><div class="q-kind">${h(ex.kind)}</div><h2 class="q-title">${h(ex.title)}</h2></div>`;
const listenRow = text => `<div class="listen-row">${spkBtn(text, 'big')}<button class="spk slow" data-say="${h(text)}" data-slow="1" aria-label="Listen slowly">${ic('volume-low')}Slow</button></div>`
  + (speakable() ? '' : '<p class="note">This browser has no speech output, so listening exercises can’t play.</p>');

function showIntro() {
  const b = lbody(); b.classList.remove('locked'); b.scrollTop = 0;
  if (L.kind === 'practice') {
    b.innerHTML = `<div class="center"><div class="hero-icon">${ic(L.title[1])}</div><h1>${h(L.title[0])}</h1>
      <p class="muted">${L.total} exercises drawn from what you have already learned, weakest first. No hearts at risk.</p></div>`;
  } else if (L.kind === 'voice') {
    const can = Speech.canListen();
    b.innerHTML = `<div class="center"><div class="hero-icon">${ic('mic')}</div><div class="eyebrow">Voice lesson</div><h1>${h(L.lesson.title)}</h1>
      <p>${h(L.lesson.scene)}</p>
      <div class="tip"><b>How it works.</b> You’ll hear each line in German. Read the cue, tap the microphone and answer aloud in German. Stuck? Reveal the German and read it out — that still counts.</div>
      ${can ? '' : '<p class="note">Speech recognition isn’t available in this browser, so you’ll confirm each line yourself after saying it. Open the app in Chrome, Edge or Safari for automatic checking.</p>'}</div>`;
  } else {
    const les = L.lesson, lvl = Math.min(stars(les), 2);
    b.innerHTML = `<div class="center"><div class="hero-icon">${ic(les.icon)}</div>
      <div class="eyebrow">${h(les.unit.title)} · ${lvl ? `Level ${lvl + 1} of 3 — more writing and listening` : 'New lesson'}</div>
      <h1>${h(les.title)}</h1><p class="muted">${h(les.en)}</p>
      <div class="tip"><b>Tip.</b> ${h(les.tip)}</div>
      <div class="wordlist">${les.words.map(w => `<button data-say="${h(w[0])}">${ic('volume')}<b>${h(w[0])}</b><span>${h(w[1])}</span></button>`).join('')}</div>
      <p class="muted">Tap a word to hear it.</p></div>`;
  }
  foot('<span class="grow"></span><button class="btn primary" id="lgo">Start</button>');
  $('#lgo').onclick = showExercise;
}

function showExercise() {
  if (!L) return;
  const ex = L.queue[0];
  if (!ex) return finish();
  if (ex.type === 'speak' && L.noSpeak) { L.queue.shift(); L.doneCount++; return showExercise(); }
  const b = lbody(); b.classList.remove('locked'); b.scrollTop = 0;
  updateTop();
  RENDER[ex.type](ex, b);
  const auto = ex.listen || ex.speak;
  if (auto) Speech.say(auto);
}
function track(key, ok) {
  if (!key) return;
  const it = S.items[key] || (S.items[key] = { r: 0, w: 0 });
  ok ? it.r++ : it.w++;
}
/* Settles the current exercise: scoring, hearts, requeueing a miss once, then the feedback bar. */
function resolve(ex, ok, { title, detail = '', penalise = true, requeue = true } = {}) {
  lbody().classList.add('locked');
  track(ex.key, ok);
  L.queue.shift();
  if (ok) { L.doneCount++; sfx.ok(); }
  else {
    L.mistakes++; sfx.bad();
    if (requeue && !ex.retry) L.queue.push({ ...ex, retry: true }); else L.doneCount++;
    if (penalise && L.kind === 'lesson') { tickHearts(); S.hearts = Math.max(0, S.hearts - 1); if (S.hearts === MAX_HEARTS - 1) S.heartsAt = Date.now(); }
  }
  save(); updateTop();
  if (ok && ex.sayAfter) Speech.say(ex.sayAfter);
  foot(`<div class="fb"><b>${h(title || (ok ? pick(PRAISE) : 'Not quite'))}</b><span>${detail}</span></div><button class="btn primary" id="lgo">Continue</button>`, ok ? 'ok' : 'bad');
  $('#lgo').onclick = () => (L.kind === 'lesson' && S.hearts <= 0 && L.queue.length ? noHearts(true) : showExercise());
  $('#lgo').focus();
}

const RENDER = {
  mcq(ex, b) {
    b.innerHTML = head(ex)
      + (ex.listen ? listenRow(ex.listen) : `<div class="prompt">${ex.speak ? spkBtn(ex.speak) : ''}<span>${h(ex.prompt)}</span></div>`)
      + `<div class="opts">${ex.options.map((o, i) => `<button class="opt" data-v="${h(o)}" aria-pressed="false"><kbd>${i + 1}</kbd>${h(o)}</button>`).join('')}</div>`;
    let sel = null;
    $$('.opt', b).forEach(o => o.onclick = () => {
      sel = o.dataset.v; $$('.opt', b).forEach(x => x.setAttribute('aria-pressed', x === o));
      if (ex.optsDe) Speech.say(sel);
      ready(true);
    });
    footCheck(() => {
      const ok = sel === ex.answer;
      $$('.opt', b).forEach(o => { if (o.dataset.v === ex.answer) o.classList.add('right'); else if (o.dataset.v === sel) o.classList.add('wrong'); });
      resolve(ex, ok, { detail: ex.reveal ? `${h(ex.reveal)} = ${h(ex.answer)}` : ok ? '' : `Correct answer: <b style="display:inline;font-size:inherit">${h(ex.answer)}</b>` });
    });
  },
  match(ex, b) {
    const col = (list, side) => `<div>${list.map(p => `<button class="mcard" data-side="${side}" data-k="${h(p.de)}" aria-pressed="false">${h(side === 'de' ? p.de : p.en)}</button>`).join('')}</div>`;
    b.innerHTML = `<div><div class="q-kind">Vocabulary</div><h2 class="q-title">Match the pairs</h2></div><div class="match">${col(ex.pairs, 'de')}${col(shuffle(ex.pairs), 'en')}</div>`;
    hideFoot();
    let cur = null, left = ex.pairs.length;
    $$('.mcard', b).forEach(c => c.onclick = () => {
      if (c.dataset.side === 'de') Speech.say(c.dataset.k);
      if (!cur || cur.dataset.side === c.dataset.side) { if (cur) cur.setAttribute('aria-pressed', false); cur = c; c.setAttribute('aria-pressed', true); return; }
      const a = cur; cur = null; a.setAttribute('aria-pressed', false);
      if (a.dataset.k === c.dataset.k) {
        [a, c].forEach(x => x.classList.add('done')); track(c.dataset.k, true);
        if (--left === 0) resolve(ex, true);
      } else {
        [a, c].forEach(x => { x.classList.add('miss'); setTimeout(() => x.classList.remove('miss'), 350); });
        track(a.dataset.side === 'de' ? a.dataset.k : c.dataset.k, false);
      }
    });
  },
  build(ex, b) {
    b.innerHTML = head(ex)
      + (ex.listen ? listenRow(ex.listen) : `<div class="prompt">${ex.speak ? spkBtn(ex.speak) : ''}<span>${h(ex.prompt)}</span></div>`)
      + '<div class="answer-line" id="aline" aria-label="Your answer"></div><div class="bank" id="bank"></div>';
    const chosen = [];
    const draw = () => {
      $('#aline').innerHTML = chosen.map((i, n) => `<button class="tok" data-n="${n}">${h(ex.bank[i])}</button>`).join('');
      $('#bank').innerHTML = ex.bank.map((t, i) => `<button class="tok ${chosen.includes(i) ? 'used' : ''}" data-i="${i}" ${chosen.includes(i) ? 'tabindex="-1" aria-hidden="true"' : ''}>${h(t)}</button>`).join('');
      ready(chosen.length > 0);
    };
    b.onclick = e => {
      const t = e.target.closest('.tok'); if (!t || b.classList.contains('locked')) return;
      if (t.dataset.i !== undefined) { chosen.push(+t.dataset.i); if (ex.de && !ex.listen) Speech.say(ex.bank[+t.dataset.i]); }
      else chosen.splice(+t.dataset.n, 1);
      draw();
    };
    footCheck(() => {
      const got = norm(chosen.map(i => ex.bank[i]).join(' '));
      const ok = ex.answers.some(a => norm(a) === got);
      b.onclick = null;
      resolve(ex, ok, { detail: (ok ? '' : `Correct answer: <b style="display:inline;font-size:inherit">${h(ex.answers[0])}</b>`) + (ex.reveal ? `${ok ? '' : '<br>'}Meaning: ${h(ex.reveal)}` : '') });
    });
    draw();
  },
  type(ex, b) {
    hideFoot();
    // Check sits top right here, because the phone keyboard covers the bottom of the screen.
    b.innerHTML = `<div class="q-head">${head(ex)}<button class="btn primary" id="lgo" disabled>Check</button></div>`
      + (ex.listen ? listenRow(ex.listen) : `<div class="prompt"><span>${h(ex.prompt)}</span></div>`)
      + `<textarea class="typed" id="typed" lang="de" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Type in German" aria-label="Your answer in German"></textarea>
         <div class="keys" aria-label="Special letters">${['ä', 'ö', 'ü', 'ß'].map(k => `<button data-key="${k}" aria-label="Insert ${k}">${k}</button>`).join('')}</div>`;
    const ta = $('#typed', b), go = $('#lgo', b);
    ta.oninput = () => { go.disabled = !ta.value.trim(); };
    // Android keyboards: Enter (or Go) checks the answer instead of adding a new line.
    ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); if (!go.disabled) go.click(); } };
    $$('[data-key]', b).forEach(k => k.onclick = () => {
      const s = ta.selectionStart, e = ta.selectionEnd;
      ta.value = ta.value.slice(0, s) + k.dataset.key + ta.value.slice(e);
      ta.focus(); ta.selectionStart = ta.selectionEnd = s + 1; ta.oninput();
    });
    hideFoot();
    go.onclick = () => {
      if (go.disabled || ta.readOnly) return;
      const r = checkTyped(ta.value, ex.answers, ex.soft);
      ta.readOnly = true; ta.blur(); go.remove();
      const bits = [];
      if (!r.ok) bits.push(`Correct answer: <b style="display:inline;font-size:inherit">${h(ex.answers[0])}</b>`);
      if (r.note) bits.push(h(r.note));
      if (ex.reveal) bits.push(`Meaning: ${h(ex.reveal)}`);
      resolve(ex, r.ok, { detail: bits.join('<br>') });
    };
    ta.focus();
  },
  speak(ex, b) {
    const words = ex.de.split(' ');
    b.innerHTML = `<div><div class="q-kind">Speaking</div><h2 class="q-title">Say this aloud</h2></div>
      <div class="prompt">${spkBtn(ex.de)}<span><span class="say" id="sayline">${words.map(w => `<span>${h(w)}</span>`).join(' ')}</span><span class="sub">${h(ex.en)}</span></span></div>
      <div id="mic"></div>`;
    hideFoot();
    Speech.say(ex.de);
    mountMic($('#mic'), ex.de, {
      flags: f => $$('#sayline span').forEach((s, i) => { s.className = f[i] ? 'hit' : 'miss'; }),
      done: r => {
        if (r.skipped) { L.queue.shift(); L.doneCount++; return showExercise(); }
        if (r.ok) { S.spoken++; return resolve(ex, true, { detail: r.self ? '' : `I heard: “${h(r.heard)}”` }); }
        resolve(ex, false, { penalise: false, requeue: false, title: 'Let’s move on', detail: `I heard: “${h(r.heard)}”. Listen once more — recognition can be fussy, so no heart lost.` });
      }
    });
  },
  turn(ex, b) {
    const bubble = (t, sub) => `<div class="bubble them">${spkBtn(t)}<span>${h(t)}<small>${h(sub)}</small></span></div>`;
    b.innerHTML = `<div class="chat">${L.log.map(x => bubble(x.t, x.te) + `<div class="bubble me">${h(x.say)}</div>`).join('')}${bubble(ex.t, ex.te)}</div>
      <div class="cue"><div class="eyebrow">Your turn</div><b>${h(ex.cue)}</b>
        <div class="say" id="sayline" hidden>${ex.say.split(' ').map(w => `<span>${h(w)}</span>`).join(' ')}</div>
        <div><button class="linkish" id="hint">Show the German</button> <button class="linkish" data-say="${h(ex.say)}" id="model" hidden>Hear it</button></div>
      </div><div id="mic"></div>`;
    hideFoot();
    $('#hint').onclick = () => { $('#sayline').hidden = false; $('#model').hidden = false; $('#hint').hidden = true; };
    b.scrollTop = b.scrollHeight;
    Speech.say(ex.t);
    mountMic($('#mic'), ex.say, {
      noSkip: true,
      flags: f => { $('#hint').onclick(); $$('#sayline span').forEach((s, i) => { s.className = f[i] ? 'hit' : 'miss'; }); },
      done: r => {
        L.log.push(ex);
        if (r.ok) { S.spoken++; return resolve(ex, true, { detail: `${h(ex.say)}` }); }
        resolve(ex, false, { penalise: false, requeue: false, title: 'Good try', detail: `The line was: <b style="display:inline;font-size:inherit">${h(ex.say)}</b>` });
      }
    });
  }
};

/* Microphone control shared by speaking exercises and voice lessons. Falls back to self-confirmation. */
function mountMic(el, expected, { flags, done, noSkip }) {
  let tries = 0, on = false;
  const selfMode = why => {
    el.innerHTML = `<div class="mic-wrap"><p class="heard">${h(why)}</p>
      <button class="btn plum" id="selfok">${ic('check')} I said it aloud</button></div>`;
    $('#selfok', el).onclick = () => done({ ok: true, self: true });
  };
  if (L.noSpeak) return selfMode('Say the line aloud, then confirm.');
  if (!Speech.canListen()) return selfMode('Speech recognition isn’t available in this browser. Say the line aloud, then confirm.');
  el.innerHTML = `<div class="mic-wrap"><button class="mic" id="micbtn" aria-label="Start speaking">${ic('mic')}</button>
    <div class="heard" id="heard" aria-live="polite">Tap the microphone, then speak</div>
    ${noSkip ? '' : '<button class="linkish" id="skipspeak">Can’t speak right now</button>'}</div>`;
  const btn = $('#micbtn', el), heard = $('#heard', el);
  const setOn = v => { on = v; btn.classList.toggle('on', v); btn.innerHTML = ic(v ? 'stop' : 'mic'); btn.setAttribute('aria-label', v ? 'Stop listening' : 'Start speaking'); };
  if (!noSkip) $('#skipspeak', el).onclick = () => { Speech.stop(); L.noSpeak = true; toast('Speaking exercises are off for this lesson'); done({ ok: true, skipped: true }); };
  btn.onclick = () => {
    if (on) return Speech.stop();
    Speech.hush();
    setOn(true); heard.textContent = 'Listening…';
    Speech.listen({
      onInterim: t => { heard.textContent = t; },
      onFinal: alts => {
        setOn(false);
        const r = speechScore(alts, expected);
        flags(r.flags);
        if (r.ok) return done({ ok: true, heard: r.heard });
        if (++tries >= 3) return done({ ok: false, heard: r.heard });
        heard.textContent = `I heard “${r.heard}”. Try again — ${3 - tries} ${3 - tries === 1 ? 'try' : 'tries'} left.`;
      },
      onError: err => {
        setOn(false);
        if (!L) return;
        if (err === 'no-speech' || err === 'aborted') { heard.textContent = 'I didn’t catch anything — tap and try again.'; return; }
        if (err === 'not-allowed') { Speech.broken = true; return selfMode('The microphone is blocked. Allow it in your browser’s site settings and reload — or say the line aloud and confirm.'); }
        selfMode('Speech recognition isn’t working here (it needs Chrome, Edge or Safari and an internet connection). Say the line aloud, then confirm.');
      }
    });
  };
}

function noHearts(inLesson) {
  tickHearts();
  const mins = Math.max(1, Math.ceil((REGEN_MS - (Date.now() - S.heartsAt)) / 60000));
  const m = modal(`<div class="center"><div class="hero-icon warm">${ic('heart-off')}</div><h2>Out of hearts</h2>
    <p class="muted">Your next heart arrives in about ${mins} min. Practice sessions never cost hearts and earn one back.</p></div>
    <button class="btn primary block" id="mrefill" ${S.gems < REFILL_COST ? 'disabled' : ''}>Refill hearts · ${ic('gem')} ${REFILL_COST}</button>
    <button class="btn block" id="mpractice">Practise to earn a heart</button>
    <button class="btn ghost block" id="mend">${inLesson ? 'End lesson' : 'Not now'}</button>`);
  $('#mrefill', m).onclick = () => { S.gems -= REFILL_COST; S.hearts = MAX_HEARTS; save(); closeModal(); inLesson ? showExercise() : render(); };
  $('#mpractice', m).onclick = () => { closeModal(); if (inLesson) closeLesson(); startPractice('mixed'); };
  $('#mend', m).onclick = () => { closeModal(); if (inLesson) closeLesson(); };
}

/* ================= rewards ================= */
const ACH = [
  { id: 'first', e: 'sprout', t: 'Erster Schritt', d: 'Finish your first lesson', ok: () => S.lessons >= 1 },
  { id: 'perfect', e: 'check-circle', t: 'Fehlerfrei', d: 'Finish a lesson with no mistakes', ok: () => S.perfect >= 1 },
  { id: 'voice', e: 'mic', t: 'Plaudertasche', d: 'Complete a voice lesson', ok: () => S.voiceDone >= 1 },
  { id: 'speak25', e: 'speech', t: 'Laut und klar', d: 'Say 25 sentences aloud', ok: () => S.spoken >= 25 },
  { id: 's3', e: 'flame', t: 'Drei am Stück', d: 'Reach a 3-day streak', ok: () => S.streak >= 3 },
  { id: 's7', e: 'calendar', t: 'Eine Woche', d: 'Reach a 7-day streak', ok: () => S.streak >= 7 },
  { id: 's30', e: 'mountain', t: 'Ein Monat', d: 'Reach a 30-day streak', ok: () => S.streak >= 30 },
  { id: 'x100', e: 'star', t: 'Hundert', d: 'Earn 100 XP', ok: () => S.xp >= 100 },
  { id: 'x500', e: 'sparkles', t: 'Fünfhundert', d: 'Earn 500 XP', ok: () => S.xp >= 500 },
  { id: 'w50', e: 'book', t: 'Wortschatz', d: 'Get 50 words or sentences right', ok: () => Object.values(S.items).filter(i => i.r > 0).length >= 50 },
  { id: 'unit', e: 'award', t: 'Kapitel geschafft', d: 'Complete a whole unit', ok: () => COURSE.some(u => u.lessons.every(l => S.done[l.id])) },
  { id: 'course', e: 'trophy', t: 'Meisterbrezel', d: 'Complete every lesson', ok: () => FLAT.every(l => S.done[l.id]) }
];
function finish() {
  rollover();
  const kind = L.kind, perfect = L.mistakes === 0, t = today();
  const xp = (kind === 'voice' ? 15 : kind === 'practice' ? 8 : 10) + (perfect ? 5 : 0);
  let gems = kind === 'practice' ? 2 : 5;
  const notes = [];
  S.xp += xp; S.history[t] = (S.history[t] || 0) + xp;
  if (kind === 'practice') { tickHearts(); if (S.hearts < MAX_HEARTS) { S.hearts++; notes.push(['heart', '+1 heart for practising']); } }
  else {
    const d = S.done[L.lesson.id] || (S.done[L.lesson.id] = { stars: 0 });
    d.stars = Math.min(3, d.stars + 1);
    S.lessons++; if (kind === 'voice') S.voiceDone++;
  }
  if (perfect) S.perfect++;
  if (S.lastDay !== t) {
    S.streak = S.lastDay && dayDiff(S.lastDay, t) === 1 ? S.streak + 1 : 1;
    S.lastDay = t; S.best = Math.max(S.best, S.streak);
    notes.push(['flame', `${S.streak}-day streak${S.streak > 1 ? ' — keep it going' : ' started'}`]);
  }
  if (S.history[t] >= S.goal && S.goalPaid !== t) { S.goalPaid = t; gems += 10; notes.push(['target', 'Daily goal reached · +10 gems']); }
  ACH.forEach(a => { if (!S.ach[a.id] && a.ok()) { S.ach[a.id] = t; gems += 20; notes.push([a.e, `Achievement: ${a.t} · +20 gems`]); } });
  S.gems += gems; save(); sfx.win();
  const acc = Math.round(100 * L.total / (L.total + L.mistakes));
  $('#lbar').style.width = '100%';
  lbody().classList.remove('locked');
  lbody().innerHTML = `<div class="center"><div class="hero-icon warm pop">${ic(perfect ? 'trophy' : 'sparkles')}</div>
    <h1>${kind === 'practice' ? 'Übung macht den Meister!' : 'Lektion geschafft!'}</h1>
    <p class="muted">${kind === 'practice' ? 'Practice makes perfect.' : 'Lesson complete.'}${perfect ? ' Not a single mistake.' : ''}</p>
    <div class="results"><div><b>+${xp}</b><span>XP</span></div><div><b>${acc}%</b><span>Accuracy</span></div><div><b>+${gems}</b><span>Gems</span></div></div>
    ${notes.length ? `<div class="stack" style="width:100%">${notes.map(([i, n]) => `<div class="note pop">${ic(i)}<span>${h(n)}</span></div>`).join('')}</div>` : ''}</div>`;
  foot('<span class="grow"></span><button class="btn primary" id="lgo">Continue</button>');
  $('#lgo').onclick = closeLesson; $('#lgo').focus();
}

/* ================= views ================= */
let tab = 'learn';
function renderChips() {
  tickHearts();
  $('#chips').innerHTML = `<span class="chip" title="Day streak">${ic('flame')} ${S.streak}</span><span class="chip gems" title="Gems">${ic('gem')} ${S.gems}</span><span class="chip hearts" title="Hearts">${ic('heart')} ${S.hearts}</span>`;
}
const VIEWS = {
  learn() {
    const nx = nextLesson(), got = xpToday(), pct = Math.min(100, Math.round(100 * got / S.goal)), doneToday = S.lastDay === today();
    const msg = got >= S.goal ? 'Daily goal reached — wunderbar!'
      : doneToday ? `${S.goal - got} XP to go for today’s goal`
      : S.streak ? `Practise today to keep your ${S.streak}-day streak` : 'Do one lesson to start a streak';
    return `<section class="card goal">
        <div class="ring" style="--p:${pct}"><div>${got >= S.goal ? ic('check') : got}</div></div>
        <div class="grow stack" style="gap:6px"><div class="eyebrow">Today · ${got} / ${S.goal} XP</div><h2>${h(msg)}</h2>
        <div>${nx ? `<button class="btn primary small" data-act="start" data-id="${nx.id}">${S.lessons ? 'Continue' : 'Start'}: ${h(nx.title)}</button>` : '<button class="btn primary small" data-act="practice" data-mode="mixed">Review everything</button>'}</div></div>
      </section>`
      + COURSE.map((u, ui) => {
        const n = u.lessons.filter(l => S.done[l.id]).length;
        return `<section class="card"><div class="unit-head"><div class="unit-icon">${ic(u.icon)}</div>
          <div class="grow"><div class="eyebrow">Unit ${ui + 1} · ${h(u.en)}</div><h2>${h(u.title)}</h2></div><span class="unit-count">${n} / ${u.lessons.length}</span></div>
          ${u.lessons.map(l => {
            const open = unlocked(l), st = stars(l), isNext = l === nx;
            return `<button class="lrow ${isNext ? 'next' : ''} ${l.voice ? 'voice' : ''}" data-act="start" data-id="${l.id}" ${open ? '' : 'disabled'}>
              <span class="ico">${ic(open ? l.icon : 'lock')}</span><span class="grow"><b>${h(l.title)}</b><small>${h(l.en)}</small></span>
              ${isNext ? '<span class="pill">Start</span>' : st ? `<span class="stars" aria-label="${st} of 3 stars">${'★'.repeat(st)}<i>${'★'.repeat(3 - st)}</i></span>` : ''}</button>`;
          }).join('')}</section>`;
      }).join('');
  },
  practice() {
    const mins = Math.max(1, Math.ceil((REGEN_MS - (Date.now() - S.heartsAt)) / 60000));
    const tile = (mode, ico, t, d) => `<section class="card tile"><div class="ico">${ic(ico)}</div><div class="grow"><h3>${t}</h3><p>${d}</p></div><button class="btn small" data-act="practice" data-mode="${mode}">Go</button></section>`;
    return `<div><div class="eyebrow">Practice</div><h1>Keep it fresh</h1><p class="muted">Sessions use the lessons you’ve finished and start with what you get wrong most. They never cost hearts.</p></div>`
      + tile('mixed', 'target', 'Mixed review', 'Reading, writing, listening and speaking · +8 XP and one heart back')
      + tile('speak', 'mic', 'Speaking drill', 'Eight sentences to say aloud · +8 XP')
      + tile('listen', 'headphones', 'Listening drill', 'Hear it, then choose or type it · +8 XP')
      + `<p class="note">${ic('heart')}<span>${S.hearts} of ${MAX_HEARTS} hearts.${S.hearts < MAX_HEARTS ? ` Next one in about ${mins} min.` : ''} You lose a heart for each mistake in a new lesson.</span></p>`;
  },
  progress() {
    const days = [...Array(7)].map((_, i) => addDays(i - 6)), max = Math.max(S.goal, ...days.map(d => S.history[dayStr(d)] || 0));
    const learned = Object.values(S.items).filter(i => i.r > 0).length;
    const cal = [...Array(28)].map((_, i) => addDays(i - 27));
    return `<div><div class="eyebrow">Progress</div><h1>Level ${level()}</h1><p class="muted">${100 - S.xp % 100} XP to level ${level() + 1}</p></div>
      <div class="stats">
        <div class="stat"><b>${ic('flame')} ${S.streak}</b><span>Day streak</span></div><div class="stat"><b>${S.best}</b><span>Best streak</span></div>
        <div class="stat"><b>${S.xp}</b><span>Total XP</span></div><div class="stat"><b>${learned}</b><span>Words and sentences known</span></div>
        <div class="stat"><b>${FLAT.filter(l => S.done[l.id]).length} / ${FLAT.length}</b><span>Lessons done</span></div><div class="stat"><b>${S.spoken}</b><span>Sentences spoken</span></div>
      </div>
      <section class="card"><h3>This week</h3><div class="week">${days.map((d, i) => { const v = S.history[dayStr(d)] || 0; return `<div class="col ${i === 6 ? 'today' : ''}"><span>${v || ''}</span><div class="b ${v ? '' : 'zero'}" style="height:${Math.round(80 * v / max)}%"></div><span>${d.toLocaleDateString('en', { weekday: 'short' })}</span></div>`; }).join('')}</div></section>
      <section class="card"><h3>Last four weeks</h3><div class="cal">${cal.map((d, i) => `<div class="${S.history[dayStr(d)] ? 'on' : ''} ${i === 27 ? 'now' : ''}" title="${dayStr(d)}: ${S.history[dayStr(d)] || 0} XP">${d.getDate()}</div>`).join('')}</div></section>
      <section class="card"><h3>Achievements · ${Object.keys(S.ach).length} / ${ACH.length}</h3><div class="achs">${ACH.map(a => `<div class="ach ${S.ach[a.id] ? 'got' : ''}"><div class="e">${ic(a.e)}</div><b>${a.t}</b><small>${a.d}</small></div>`).join('')}</div></section>`;
  },
  shop() {
    const item = (ico, t, d, act, cost, off, why) => `<section class="card tile"><div class="ico">${ic(ico)}</div><div class="grow"><h3>${t}</h3><p>${d}</p></div><button class="btn small" data-act="${act}" ${off ? 'disabled' : ''}>${off && why ? why : `${ic('gem')} ${cost}`}</button></section>`;
    return `<div><div class="eyebrow">Shop</div><h1>${S.gems} gems</h1><p class="muted">Earn gems by finishing lessons, hitting your daily goal and unlocking achievements.</p></div>`
      + item('heart', 'Heart refill', `Back to ${MAX_HEARTS} hearts straight away.`, 'buy-hearts', REFILL_COST, S.hearts >= MAX_HEARTS || S.gems < REFILL_COST, S.hearts >= MAX_HEARTS ? 'Full' : '')
      + item('snowflake', 'Streak freeze', `Protects your streak for one missed day. You hold ${S.freezes} of ${MAX_FREEZES}.`, 'buy-freeze', FREEZE_COST, S.freezes >= MAX_FREEZES || S.gems < FREEZE_COST, S.freezes >= MAX_FREEZES ? 'Full' : '');
  },
  settings() {
    const st = S.settings, perm = 'Notification' in window ? Notification.permission : 'unsupported';
    return `<div><div class="eyebrow">Settings</div><h1>Make it yours</h1></div>
      <section class="card"><h3>Daily goal</h3><p class="muted" style="margin:4px 0 10px">One lesson is 10–15 XP.</p>
        <div class="seg">${[[10, 'Casual'], [20, 'Regular'], [30, 'Serious'], [50, 'Intense']].map(([v, n]) => `<button data-act="goal" data-v="${v}" aria-pressed="${S.goal === v}">${n} · ${v} XP</button>`).join('')}</div></section>
      <section class="card"><h3>Daily reminder</h3>
        <div class="field"><label for="rem">Browser notification<small>${perm === 'unsupported' ? 'Not supported in this browser.' : perm === 'denied' ? 'Blocked — allow notifications for this site in browser settings.' : 'Shown at your reminder time if today’s goal isn’t met. The app must be open in a tab or installed.'}</small></label>
          <input type="checkbox" class="switch" id="rem" data-set="remind" ${st.remind ? 'checked' : ''} ${perm === 'unsupported' ? 'disabled' : ''}></div>
        <div class="field"><label for="rtime">Reminder time</label><input type="time" id="rtime" data-set="time" value="${st.time}"></div>
        <div class="field"><div class="lab">Calendar reminder<small>A repeating daily event with an alert — works even when the app is closed.</small></div><button class="btn small" data-act="ics">Add to calendar</button></div></section>
      <section class="card"><h3>Sound and voice</h3>
        <div class="field"><label for="voice">German voice<small>${Speech.voices.length ? 'Used for any German that has no recording.' : 'No German voice found on this device — install one in your system’s speech settings.'}</small></label>
          <select id="voice" data-set="voice" ${Speech.voices.length ? '' : 'disabled'}>${Speech.voices.map(v => `<option ${Speech.voice === v ? 'selected' : ''}>${h(v.name)}</option>`).join('')}</select></div>
        <div class="field"><div class="lab">Test the voice</div><button class="btn small" data-tts="1" data-say="Hallo! Schön, dass du Deutsch lernst.">${ic('volume')} Play</button></div>
        <div class="field"><div class="lab">Speech recognition<small>${Speech.SR ? 'Available. Your browser may send audio to its speech service to transcribe it.' : 'Not available in this browser — speaking tasks use self-confirmation. Use Chrome, Edge or Safari.'}</small></div><span>${Speech.SR ? ic('check') : '—'}</span></div>
        <div class="field"><label for="sfx">Sound effects</label><input type="checkbox" class="switch" id="sfx" data-set="sfx" ${st.sfx ? 'checked' : ''}></div></section>
      ${window.BrezelSync ? window.BrezelSync.card() : ''}
      <section class="card"><h3>Course</h3>
        <div class="field"><label for="unl">Unlock all lessons<small>Skip ahead without finishing earlier lessons.</small></label><input type="checkbox" class="switch" id="unl" data-set="unlockAll" ${st.unlockAll ? 'checked' : ''}></div>
        <div class="field"><div class="lab">Reset progress<small>Clears XP, streak and lesson history on this device.</small></div><button class="btn small" data-act="reset">Reset</button></div></section>
      <aside class="mr-tile" aria-label="About the maker">
        <img src="brand/michaelrees-dolphin-mark.jpeg" alt="Colourful dolphin logo for michaelrees" width="72" height="72">
        <div><div class="mr-name">michaelrees</div><p class="mr-tag">Linking the crowd to the SI cloud.</p><p class="mr-by">Brezel is made by Michael Rees.</p></div>
      </aside>`;
  }
};
function render() {
  rollover(); renderChips();
  $('#view').innerHTML = VIEWS[tab]();
  $$('#tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}

const ACTIONS = {
  start: el => startLesson(FLAT.find(l => l.id === el.dataset.id)),
  practice: el => startPractice(el.dataset.mode),
  goal: el => { S.goal = +el.dataset.v; save(); render(); },
  'buy-hearts': () => { S.gems -= REFILL_COST; S.hearts = MAX_HEARTS; save(); render(); toast('Hearts refilled'); },
  'buy-freeze': () => { S.gems -= FREEZE_COST; S.freezes++; save(); render(); toast('Streak freeze added'); },
  ics: downloadIcs,
  reset: () => {
    const m = modal(`<h2>Reset all progress?</h2><p class="muted">This clears your XP, streak, gems and lesson history on this device. It can’t be undone.</p>
      <button class="btn block" id="mno">Keep my progress</button><button class="btn ghost block" id="myes" style="color:var(--bad)">Reset everything</button>`);
    $('#mno', m).onclick = closeModal;
    $('#myes', m).onclick = () => { S = structuredClone(DEFAULTS); S.onboarded = true; S.resetAt = Date.now(); save(); closeModal(); tab = 'learn'; render(); };
  }
};

/* ================= reminders ================= */
async function notify(title, body) {
  const opts = { body, icon: 'brand/favicon/favicon-192.png', tag: 'brezel-daily' };
  try {
    const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) return reg.showNotification(title, opts);
    new Notification(title, opts);
  } catch { /* notifications unavailable */ }
}
function reminderTick() {
  const st = S.settings, t = today();
  if (!st.remind || !('Notification' in window) || Notification.permission !== 'granted') return;
  if (st.notified === t || xpToday() >= S.goal) return;
  const [hh, mm] = st.time.split(':').map(Number), now = new Date();
  if (now.getHours() * 60 + now.getMinutes() < hh * 60 + mm) return;
  st.notified = t; save();
  notify(S.streak ? `Keep your ${S.streak}-day streak` : 'Zeit für Deutsch', `${S.goal - xpToday()} XP to go today — one short lesson will do it.`);
}
function downloadIcs() {
  const [hh, mm] = S.settings.time.split(':'), d = new Date(), p = n => String(n).padStart(2, '0');
  const ymd = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
  const url = /^https?:/.test(location.href) ? location.href.split('#')[0] : '';
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Brezel//German practice//EN', 'BEGIN:VEVENT',
    `UID:brezel-daily-${Date.now()}@brezel`, `DTSTAMP:${d.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${ymd}T${hh}${mm}00`, 'DURATION:PT10M', 'RRULE:FREQ=DAILY',
    'SUMMARY:German practice (Brezel)', `DESCRIPTION:One short lesson keeps the streak alive.${url ? ' ' + url : ''}`, ...(url ? [`URL:${url}`] : []),
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Zeit für Deutsch!', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'brezel-daily-reminder.ics';
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Open the downloaded file to add the daily reminder to your calendar');
}

/* ================= onboarding ================= */
function onboard() {
  const m = modal(`<div class="center"><img class="hero-logo" src="brand/michaelrees-dolphin-mark.jpeg" alt="Colourful dolphin logo for michaelrees" width="104" height="104"><div class="eyebrow">michaelrees</div><h2>Willkommen bei Brezel</h2>
    <p class="muted">Short daily lessons that get you reading, writing, hearing and speaking German from the first minute.</p></div>
    <div><div class="eyebrow" style="margin-bottom:8px">Pick a daily goal</div>
    <div class="seg">${[[10, 'Casual'], [20, 'Regular'], [30, 'Serious']].map(([v, n]) => `<button data-v="${v}" aria-pressed="${S.goal === v}">${n} · ${v} XP</button>`).join('')}</div></div>
    <p class="note">${ic('volume')}<span>Turn your sound on. For speaking exercises your browser will ask to use the microphone.</span></p>
    <button class="btn primary block" id="mgo">Los geht’s!</button>`);
  $$('.seg button', m).forEach(b => b.onclick = () => { S.goal = +b.dataset.v; $$('.seg button', m).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  $('#mgo', m).onclick = () => { S.onboarded = true; save(); closeModal(); render(); };
}

/* ================= wiring ================= */
/* Get sound ready on the first tap anywhere, so later sounds play without a start-up pause. */
const warmAudio = () => {
  Speech.warm();
  if (S.settings.sfx) { try { audioCtx(); } catch { /* audio unavailable */ } }
};
['pointerup', 'keydown'].forEach(t => document.addEventListener(t, warmAudio, { capture: true, passive: true }));
document.addEventListener('click', e => {
  const say = e.target.closest('[data-say]');
  if (say) { Speech.say(say.dataset.say, { slow: !!say.dataset.slow, tts: !!say.dataset.tts }); if (!say.dataset.act) return; }
  const tb = e.target.closest('[data-tab]');
  if (tb) { tab = tb.dataset.tab; render(); window.scrollTo(0, 0); return; }
  const act = e.target.closest('[data-act]');
  if (act && !act.disabled && ACTIONS[act.dataset.act]) ACTIONS[act.dataset.act](act);
});
document.addEventListener('change', async e => {
  const el = e.target.closest('[data-set]'); if (!el) return;
  const k = el.dataset.set, st = S.settings;
  if (k === 'remind') {
    if (el.checked && Notification.permission !== 'granted') {
      const res = await Notification.requestPermission();
      if (res !== 'granted') { el.checked = false; toast('Notifications are blocked for this site'); }
    }
    st.remind = el.checked; st.notified = null;
    if (st.remind) toast(`Reminder set for ${st.time} each day`);
  } else if (k === 'time') { st.time = el.value || '19:00'; st.notified = null; }
  else if (k === 'voice') { st.voice = el.value; Speech.voice = Speech.voices.find(v => v.name === el.value) || Speech.voice; Speech.say('Guten Tag!', { tts: true }); }
  else st[k] = el.checked;
  save(); render();
});
$('#lquit').onclick = () => {
  if (!L || !L.doneCount || !L.queue.length) return closeLesson();
  const m = modal(`<h2>Leave this lesson?</h2><p class="muted">Your progress in this lesson won’t be saved.</p>
    <button class="btn primary block" id="mstay">Keep learning</button><button class="btn ghost block" id="mleave">Leave</button>`);
  $('#mstay', m).onclick = closeModal;
  $('#mleave', m).onclick = () => { closeModal(); closeLesson(); };
};
document.addEventListener('keydown', e => {
  if (!L || !$('#modal').hidden) return;
  if (e.key === 'Enter' && !e.shiftKey && e.target.tagName !== 'BUTTON') {
    const go = $('#lgo'); if (go && !go.disabled && !lfoot().hidden) { e.preventDefault(); go.click(); }
  } else if (/^[1-4]$/.test(e.key) && e.target.tagName !== 'TEXTAREA' && !lbody().classList.contains('locked')) {
    const o = $$('.opt')[+e.key - 1]; if (o) o.click();
  }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (!L) render(); reminderTick(); } });

Speech.init();
Clips.init();
if ('speechSynthesis' in window) speechSynthesis.addEventListener('voiceschanged', () => { if (!L && tab === 'settings') render(); });
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
tickHearts(); render(); showNextLesson();
if (!S.onboarded) onboard();
/* Bridge for js/sync.js, which keeps progress in step across devices. */
window.Brezel = {
  state: () => S,
  merge: mergeProgress,
  /* Take in progress from another device, then reopen the Learn page at the next lesson. */
  adopt(next, { reposition = true } = {}) {
    S = load(next); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* storage blocked */ }
    if ($('#mgo') && S.onboarded) closeModal(); /* welcome screen no longer needed */
    if (L) return; render(); if (reposition) showNextLesson();
  },
  render: () => { if (!L) render(); },
  toast: t => toast(t),
  isSettings: () => tab === 'settings'
};
window.dispatchEvent(new Event('brezel-ready'));
setInterval(() => { reminderTick(); if (!L) renderChips(); }, 30000);
reminderTick();
})();
