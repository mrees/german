/**
 * SpeakGerman — Shared Engine (v2, Claude artifact edition)
 * Handles: progress tracking (synced to the learner's Claude account),
 *          speech output (Claude voice, browser voice as fallback),
 *          speech input (Claude dictation, browser recognition as fallback),
 *          exercise scoring, conversation practice.
 */

function sgEsc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ── PROGRESS STORAGE ──────────────────────────────────────────────────────────
const SG = {
  version: '2.0',
  _p: (() => { try { return JSON.parse(localStorage.getItem('sg_progress') || '{}') || {}; } catch { return {}; } })(),
  _doc: null,        // db document for this learner (set when the account sync is ready)
  _synced: false,    // true once the saved copy has been read from the account

  /** Full progress object (lesson number → record) */
  loadProgress() { return JSON.parse(JSON.stringify(this._p)); },

  /** Save full progress object: this browser + the learner's Claude account */
  saveProgress(p) {
    this._p = p;
    try { localStorage.setItem('sg_progress', JSON.stringify(p)); } catch {}
    if (this._doc && this._synced) {
      this._doc.set({ lessons: p, updated: Date.now() }).catch(() => {});
    }
    window.dispatchEvent(new Event('sg:progress'));
  },

  getLesson(num) {
    const p = this.loadProgress();
    return p[num] || { completed: false, score: 0, attempts: 0, lastDate: null };
  },

  completeLesson(num, score) {
    const p = this.loadProgress();
    if (!p[num]) p[num] = {};
    p[num].completed = true;
    p[num].score = Math.max(p[num].score || 0, score);
    p[num].attempts = (p[num].attempts || 0) + 1;
    const d = new Date();
    p[num].lastDate = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    this.saveProgress(p);
    this.updateXPDisplay();
  },

  resetAll() {
    this.saveProgress({});
    this.updateXPDisplay();
  },

  totalXP() { return Object.values(this._p).reduce((s, l) => s + (l.score || 0), 0); },
  completedCount() { return Object.values(this._p).filter(l => l.completed).length; },

  /** Suggest lessons to repeat: completed with a score under 80, oldest first,
   *  then the next lessons not yet done. */
  suggestRepeat() {
    const weak = [], todo = [];
    for (let i = 1; i <= 30; i++) {
      const l = this._p[i];
      if (!l || !l.completed) todo.push(i);
      else if ((l.score || 0) < 80) weak.push(i);
    }
    weak.sort((a, b) => String(this._p[a].lastDate || '').localeCompare(String(this._p[b].lastDate || '')));
    return weak.concat(todo).slice(0, 5);
  },

  updateXPDisplay() {
    const el = document.getElementById('sg-xp');
    if (el) el.textContent = '⭐ ' + this.totalXP() + ' XP';
  }
};

/** Merge two progress records, keeping the best of each lesson */
function sgMerge(a, b) {
  const out = JSON.parse(JSON.stringify(a || {}));
  for (const [k, r] of Object.entries(b || {})) {
    const o = out[k] || {};
    out[k] = {
      completed: !!(o.completed || r.completed),
      score: Math.max(o.score || 0, r.score || 0),
      attempts: Math.max(o.attempts || 0, r.attempts || 0),
      lastDate: [o.lastDate, r.lastDate].filter(Boolean).sort().pop() || null
    };
  }
  return out;
}

// ── CLAUDE CAPABILITIES (account sync, voice, dictation) ─────────────────────
let sgTTS = null, sgDict = null;

(async () => {
  if (!window.claude || typeof window.claude.use !== 'function') return;
  claude.use('tts').then(t => { sgTTS = t; }).catch(() => {});
  claude.use('dictation').then(d => { sgDict = d; sgWireDictation(d); }).catch(() => {});
  try {
    const [user, db] = await Promise.all([claude.use('user'), claude.use('db')]);
    if (!user || !db) return;
    const id = await user.id();
    if (!id) return;
    SG._doc = db.doc('data/users/' + id + '/progress');
    SG._doc.onSnapshot(snap => {
      if (snap.metadata && snap.metadata.fromCache) return;   // wait for the real saved copy
      const remote = snap.exists ? ((snap.data() || {}).lessons || {}) : {};
      const merged = sgMerge(remote, SG._p);
      const first = !SG._synced;
      SG._synced = true;
      const changedLocal = JSON.stringify(merged) !== JSON.stringify(SG._p);
      const changedRemote = JSON.stringify(merged) !== JSON.stringify(remote);
      if (changedLocal) {
        SG._p = merged;
        try { localStorage.setItem('sg_progress', JSON.stringify(merged)); } catch {}
        window.dispatchEvent(new Event('sg:progress'));
        SG.updateXPDisplay();
      }
      if (first && changedRemote) SG._doc.set({ lessons: merged, updated: Date.now() }).catch(() => {});
    }, () => {});
  } catch {}
})();

// ── SPEECH OUTPUT ─────────────────────────────────────────────────────────────
function sgBrowserSpeak(text, lang, rate) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang; u.rate = rate;
  const german = window.speechSynthesis.getVoices().find(v => v.lang.startsWith('de'));
  if (german) u.voice = german;
  window.speechSynthesis.speak(u);
}

function sgSpeak(text, lang = 'de-DE', rate = 0.85) {
  if (sgTTS) {
    sgTTS.speak(text, { language: lang.slice(0, 2), rate: Math.max(0.7, rate) })
      .catch(e => { if (!e || (e.code !== 'viewer_stopped' && e.code !== 'busy')) sgBrowserSpeak(text, lang, rate); });
    return;
  }
  sgBrowserSpeak(text, lang, rate);
}

if (window.speechSynthesis) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => window.speechSynthesis.getVoices();
}

// ── SPEECH INPUT ──────────────────────────────────────────────────────────────
// One listening session at a time. Claude dictation is used when available.
let sgSession = null;

function sgWireDictation(d) {
  d.onPartial(({ text }) => { if (sgSession) { sgSession.partial = text; sgSession.bump(); } });
  d.onFinal(({ text }) => { if (sgSession) { sgSession.finals.push(text); sgSession.partial = ''; sgSession.bump(1200); } });
  d.onState(({ state, reason }) => {
    if (state === 'idle' && sgSession) sgSession.finish(reason);
  });
}

function sgListen(onResult, onError) {
  if (sgDict) {
    if (sgSession) { sgDict.stop().catch(() => {}); return null; }
    let timer = null;
    const s = sgSession = {
      finals: [], partial: '',
      bump(ms = 2500) { clearTimeout(timer); timer = setTimeout(() => sgDict.stop().catch(() => {}), ms); },
      finish(reason) {
        clearTimeout(timer);
        if (sgSession !== s) return;
        sgSession = null;
        const heard = (s.finals.join(' ') + ' ' + s.partial).toLowerCase().trim();
        if (heard) onResult([heard]);
        else if (onError) onError(reason === 'viewer_stopped' || reason === 'stopped'
          ? 'I did not hear anything. Please press the button and speak clearly.'
          : 'Listening stopped. Please try again.');
      }
    };
    s.bump(8000);   // give the learner up to 8 seconds to begin
    sgDict.start().catch(e => {
      clearTimeout(timer);
      sgSession = null;
      if (onError) onError(e && e.code === 'not_granted'
        ? 'Microphone access was declined. You can type your answer instead.'
        : 'The microphone could not start. Please try again.');
    });
    return s;
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    if (onError) onError('Speaking practice needs the Claude desktop app or Chrome. You can type your answer instead.');
    return null;
  }
  try {
    const rec = new SR();
    rec.lang = 'de-DE'; rec.interimResults = false; rec.maxAlternatives = 3;
    rec.onresult = e => onResult(Array.from(e.results[0]).map(r => r.transcript.toLowerCase().trim()));
    rec.onerror = e => { if (onError) onError(e.error); };
    rec.start();
    return rec;
  } catch {
    if (onError) onError('The microphone is not available here. You can type your answer instead.');
    return null;
  }
}

/** Compare spoken result to expected text (fuzzy; ignores accents and ß/ss) */
function sgCheckPronunciation(heard, expected) {
  const norm = s => String(s).toLowerCase()
    .replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[.,!?¿¡;:"'„“”-]/g, ' ').replace(/\s+/g, ' ').trim();
  const e = norm(expected);
  if (heard.some(h => norm(h) === e)) return { pass: true, score: 100 };
  const words = e.split(' ');
  const best = heard.reduce((b, h) => {
    const hw = norm(h).split(' ');
    const m = words.filter(w => hw.includes(w)).length;
    return Math.max(b, Math.round(m / words.length * 100));
  }, 0);
  return { pass: best >= 60, score: best };
}

// ── EXERCISE ENGINE ───────────────────────────────────────────────────────────
function sgMultiChoice(container, cfg) {
  const fb = container.querySelector('.sg-feedback');
  const choices = container.querySelectorAll('.sg-choice');
  choices.forEach(btn => {
    btn.onclick = () => {
      choices.forEach(b => { b.disabled = true; });
      const ok = btn.dataset.correct === 'true';
      btn.classList.add(ok ? 'correct' : 'wrong');
      if (!ok) choices.forEach(b => { if (b.dataset.correct === 'true') b.classList.add('correct'); });
      if (fb) {
        fb.className = 'sg-feedback show ' + (ok ? 'correct' : 'wrong');
        fb.textContent = ok ? '✅ Correct! Well done.' : '❌ Not quite. The correct answer is highlighted.';
      }
      if (cfg.onDone) cfg.onDone(ok);
    };
  });
}

function sgFillBlank(input, btn, feedbackEl, cfg) {
  const clean = s => s.toLowerCase().trim().replace(/[.,!?]/g, '');
  const check = () => {
    const val = clean(input.value);
    const answers = (Array.isArray(cfg.answer) ? cfg.answer : [cfg.answer]).map(clean);
    const ok = answers.includes(val);
    input.disabled = true;
    if (btn) btn.disabled = true;
    input.classList.add(ok ? 'correct' : 'wrong');
    if (feedbackEl) {
      feedbackEl.className = 'sg-feedback show ' + (ok ? 'correct' : 'wrong');
      feedbackEl.textContent = ok ? '✅ Correct!' : `❌ Correct answer: "${answers[0]}"`;
    }
    if (cfg.onDone) cfg.onDone(ok);
  };
  if (btn) btn.onclick = check;
  input.onkeydown = e => { if (e.key === 'Enter') check(); };
}

// ── LESSON CONTROLLER ─────────────────────────────────────────────────────────
class LessonController {
  constructor(lessonNum, totalExercises) {
    this.num = lessonNum; this.total = totalExercises;
    this.correct = 0; this.done = 0;
    this._updateBar();
    SG.updateXPDisplay();
  }
  record(ok) {
    this.done++;
    if (ok) this.correct++;
    this._updateBar();
    if (this.done >= this.total) setTimeout(() => this._showComplete(), 600);
  }
  _updateBar() {
    const bar = document.getElementById('sg-progress-fill');
    if (bar) bar.style.width = (this.total > 0 ? this.done / this.total * 100 : 0) + '%';
  }
  _showComplete() {
    const score = Math.round(this.correct / this.total * 100);
    SG.completeLesson(this.num, score);
    const panel = document.getElementById('sg-complete');
    if (!panel) return;
    document.getElementById('sg-score-stars').textContent = score >= 90 ? '⭐⭐⭐' : score >= 70 ? '⭐⭐' : '⭐';
    document.getElementById('sg-score-pct').textContent = score + '%';
    document.getElementById('sg-score-xp').textContent = score + ' XP earned';
    panel.style.display = 'block';
    panel.scrollIntoView({ behavior: 'smooth' });
  }
}

// ── CONVERSATION ENGINE ───────────────────────────────────────────────────────
class ConversationPractice {
  constructor(containerId, script) {
    this.container = document.getElementById(containerId);
    this.script = script;
    this.idx = 0;
    this.log = this.container.querySelector('.sg-convo-log');
    this.input = this.container.querySelector('.sg-convo-input input');
    this.sendBtn = this.container.querySelector('.sg-convo-input button');
    this.micBtn = this.container.querySelector('.sg-mic-convo');
    this._bind();
    this._next();
  }
  _bind() {
    if (this.sendBtn) this.sendBtn.onclick = () => this._submit();
    if (this.input) this.input.onkeydown = e => { if (e.key === 'Enter') this._submit(); };
    if (this.micBtn) this.micBtn.onclick = () => this._listen();
  }
  _next() {
    if (this.idx >= this.script.length) return;
    const line = this.script[this.idx];
    if (line.role === 'tutor') {
      this._addBubble('tutor', line.text + (line.translation ? `<br><small style="opacity:.65">${line.translation}</small>` : ''));
      setTimeout(() => sgSpeak(line.text), 400);
      this.idx++;
      if (this.idx < this.script.length && this.script[this.idx].role === 'tutor') setTimeout(() => this._next(), 2200);
    }
  }
  _submit() {
    const val = this.input?.value.trim();
    if (!val) return;
    this._addBubble('student', sgEsc(val));
    this.input.value = '';
    this.idx++;
    setTimeout(() => this._next(), 800);
  }
  _listen() {
    if (this.micBtn) this.micBtn.textContent = '🎙️ Listening…';
    sgListen(
      results => {
        if (this.micBtn) this.micBtn.textContent = '🎤 Speak';
        this._addBubble('student', sgEsc(results[0]));
        this.idx++;
        setTimeout(() => this._next(), 800);
      },
      err => {
        if (this.micBtn) this.micBtn.textContent = '🎤 Speak';
        this._addBubble('tutor', sgEsc('(' + err + ')'));
      }
    );
  }
  _addBubble(role, html) {
    const div = document.createElement('div');
    div.className = 'sg-bubble ' + role;
    div.innerHTML = html;
    this.log.appendChild(div);
    this.log.scrollTop = this.log.scrollHeight;
  }
}

// ── NAV HELPERS ───────────────────────────────────────────────────────────────
function sgNavLesson(num) {
  const prev = num > 1 ? `<a href="lesson${String(num - 1).padStart(2, '0')}.html">← Lesson ${num - 1}</a>` : '';
  const next = num < 30 ? `<a href="lesson${String(num + 1).padStart(2, '0')}.html">Lesson ${num + 1} →</a>` : '';
  const el = document.getElementById('sg-lesson-nav');
  if (el) el.innerHTML = prev + next;
}

window.addEventListener('sg:progress', () => SG.updateXPDisplay());
