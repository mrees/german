/* Lists every German phrase the app can speak, for recording with tools/record-audio.sh.
   Writes site/audio/phrases.tsv (number TAB text) and site/audio/index.json ({ key: number }).
   Run from the duogerman folder:  node tools/make-phrases.js
   Keep clipKey() identical to the one in site/js/app.js. */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'site');
global.window = {};
eval(fs.readFileSync(path.join(root, 'js', 'data.js'), 'utf8'));
const clipKey = t => t.toLowerCase().replace(/[.,!?;:“”„"…]/g, '').replace(/\s+/g, ' ').trim();
const toks = s => s.replace(/[.,!?;:“”„"]/g, '').split(/\s+/).filter(Boolean);
const sents = [], words = [], tokens = [];
const extras = ['Hallo! Schön, dass du Deutsch lernst.', 'Guten Tag!'];
window.COURSE.forEach(u => u.lessons.forEach(l => {
  (l.sents || []).forEach(s => { sents.push(s[0]); tokens.push(...toks(s[0])); });
  (l.turns || []).forEach(t => { sents.push(t.t, t.say); });
  (l.words || []).forEach(w => words.push(w[0]));
}));
const index = {}, rows = [];
let n = 0;
/* Whole sentences first, so a phrase keeps its spoken question or statement tone. */
for (const text of [...extras, ...sents, ...words, ...tokens]) {
  const k = clipKey(text);
  if (!k || k in index) continue;
  index[k] = ++n; rows.push(`${n}\t${text.replace(/\s+/g, ' ').trim()}`);
}
fs.mkdirSync(path.join(root, 'audio'), { recursive: true });
fs.writeFileSync(path.join(root, 'audio', 'phrases.tsv'), rows.join('\n') + '\n');
fs.writeFileSync(path.join(root, 'audio', 'index.json'), JSON.stringify(index));
console.log(`${n} phrases`);
