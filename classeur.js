/* OFPPT Hub — documents for the administration (English, Dec 2026 model): lesson plan (one per session and group) + trainer's pedagogical folder.
   Layout follows the official OFPPT models (fiche de préparation "cours théoriques", classeur pédagogique), written in English. */
function trainerSign() { const t = DATA.trainer || {}, sig = ASSET.signature || ls.get('hub.sig'); return `<div class="trainer"><b>The trainer</b>${sig ? `<img src="${sig}" alt="Signature">` : '<br><br>______________________'}<span>${esc(t.nom || '')}</span></div>`; }
function letterHead(title, sub) {
  const t = DATA.trainer || {}, e = (typeof curEtab === 'function' && curEtab()) || {};
  return `<div class="lh"><img src="icons/ofppt.png" alt=""><div class="lhn"><b>Office de la Formation Professionnelle<br>et de la Promotion du Travail</b><span>${esc(sub || [e.dr ? (/^direction/i.test(e.dr) ? e.dr : 'Direction Régionale ' + e.dr) : t.directionRegionale, e.name || t.etablissement].filter(Boolean).join(' · '))}</span></div><div class="lht">${esc(title)}</div></div>`;
}
const fmtD = d => { const m = String(d || '').match(/^(\d{4})-(\d\d)-(\d\d)/); return m ? `${m[3]}/${m[2]}/${m[1].slice(2)}` : ''; };
const OPEN = /^the trainees? will be able to\s*/i;
const objFull = s => { const o = String(s.objective || '').trim(); return !o ? '' : OPEN.test(o) ? o : 'The trainees will be able to ' + o.charAt(0).toLowerCase() + o.slice(1); };
const objShort = s => { const o = String(s.objective || '').trim().replace(OPEN, ''); return o.charAt(0).toUpperCase() + o.slice(1); };
const shortName = st => { const n = String(st.name || `${st.nom || ''} ${st.prenom || ''}`).trim().split(/\s+/); if (n.length < 2) return n[0] || ''; const up = n.filter(w => w === w.toUpperCase() && /[A-Z]/.test(w)), low = n.filter(w => !up.includes(w)); return (up.join(' ') || n[0]) + (low[0] ? ' ' + low[0][0] + '.' : ''); };
const absentNames = (g, s) => (s.absents || []).map(id => (g.students || []).find(x => x.id === id)).filter(Boolean).map(shortName).join(', ');
const lines = v => (Array.isArray(v) ? v : String(v || '').split(/\n+/)).map(x => String(x).replace(/^\s*[-•]\s*/, '').trim()).filter(Boolean);
const paras = v => lines(v).map(x => `<p>${esc(x)}</p>`).join('');

/* ---------- lesson plan (fiche de préparation) — one per session AND group ---------- */
function prepRows(p) {
  if (p.intro || p.parts) return p;
  // older sessions (French phases): map them to the new frame so old fiches still print
  const ph = p.phases || [], take = re => ph.filter(x => re.test(x.phase)).flatMap(x => x.steps);
  const mk = st => ({ label: STEP_EN[st.label] || st.label, minutes: st.minutes || 0, text: [st.content], strategies: st.strategy ? [{ m: st.strategy }] : [] });
  const steps = ph.filter(x => !/intro|mise|début|concl|clôture/i.test(x.phase)).flatMap(x => x.steps), CON = /exit|quiz|plén|plen|next session|homework|devoir|synth|bilan|évaluation/i;
  let concl = take(/concl|clôture/i).map(mk);
  if (!concl.length) { while (steps.length && CON.test((STEP_EN[steps[steps.length - 1].label] || steps[steps.length - 1].label) + ' ' + (steps[steps.length - 1].content || ''))) concl.unshift(mk(steps.pop())); }
  return { intro: take(/intro|mise|début/i).map(mk), parts: steps.map((st, i) => ({ title: `Part ${i + 1} – ${(STEP_EN[st.label] || st.label).replace(/^Part\s*\d+\s*[–-]\s*/i, '')}`, minutes: st.minutes || 0, text: [st.content], strategies: st.strategy ? [{ m: st.strategy }] : [] })), conclusion: concl };
}
function coveredFromPlan(s) { // no notes written: use the parts of the lesson plan (short)
  if (!s.prep) return [];
  return (prepRows(s.prep).parts || []).filter(x => !/speak up|game|quiz|homework|next session/i.test(x.title)).map(x => { const t = String(x.title).replace(/^Part\s*\d+\s*[–-]\s*/i, ''), d = (x.text || [])[0]; return d && !/[àâçéèêëîïôûù]/i.test(d) ? `${t}: ${d}` : t; }).slice(0, 6);
}
function ficheBody(g, s) {
  const p = s.prep; if (!p) return '<p class="muted">The lesson plan comes with the lesson.</p>';
  const P = prepRows(p), mins = arr => (arr || []).reduce((a, x) => a + (+x.minutes || 0), 0);
  const blk = (title, rows, labelCol) => !rows.length ? '' : `<table class="ft"><colgroup><col style="width:19%"><col><col style="width:9%"></colgroup>
    <tr><th>${labelCol || ''}</th><th>${title}</th><th>Time</th></tr>
    ${rows.map(r => `<tr><td class="lab">${r.lab}</td><td>${r.body}</td><td class="tm"><span${edpAttr(g, s, r.sec, r.i, 'minutes')}>${r.min || 0}</span> min</td></tr>`).join('')}</table>`;
  const strat = st => (st || []).map(x => `${esc(x.m || '')}${x.note ? ': ' + esc(x.note) : ''}`).join('\n');
  const total = mins(P.intro) + mins(P.parts) + mins(P.conclusion), E = (sec, i, f) => edpAttr(g, s, sec, i, f);
  const txt = (sec, i, v) => `<div${E(sec, i, 'text')} style="white-space:pre-line">${esc(lines(v).join('\n'))}</div>`;
  const mn = (sec, i, m) => `<span${E(sec, i, 'minutes')}>${m || 0}</span>`;
  return blk('Introduction', (P.intro || []).map((x, i) => ({ lab: `<b${E('intro', i, 'label')}>${esc(x.label)}</b>`, body: txt('intro', i, x.text), min: x.minutes, i, sec: 'intro' })))
    + blk('Development', (P.parts || []).map((x, i) => ({ lab: `<div${E('parts', i, 'strat')} style="white-space:pre-line;font-weight:700">${strat(x.strategies)}</div>`, body: `<p><b${E('parts', i, 'title')}>${esc(x.title)}</b></p>${txt('parts', i, x.text)}`, min: x.minutes, i, sec: 'parts' })), 'Teaching strategies')
    + blk('Conclusion', (P.conclusion || []).map((x, i) => ({ lab: `<b${E('conclusion', i, 'label')}>${esc(x.label)}</b>`, body: txt('conclusion', i, x.text), min: x.minutes, i, sec: 'conclusion' })))
    + (total ? `<p class="small muted" style="text-align:right">Total: ${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')}</p>` : '');
}
const fmtY = d => /^\d{4}$/.test(String(d || '').trim()) ? String(d).trim() : d ? fmtS(d) : '';
const fmtL = d => { if (!d) return ''; const x = parseD(d); return x.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }); };

/* trainer's pedagogical folder + lesson plan: see folder.js (design of 26/12/2026) */
const fmtS = d => d ? parseD(d).toLocaleDateString('en-GB') : '';
