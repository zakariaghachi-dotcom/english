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
    ${rows.map(r => `<tr><td class="lab">${r.lab}</td><td>${r.body}</td><td class="tm">${r.min ? r.min + ' min' : ''}</td></tr>`).join('')}</table>`;
  const strat = st => (st || []).map(x => `<p><b>${esc(x.m || '')}</b>${x.note ? ': ' + esc(x.note) : ''}</p>`).join('');
  const total = mins(P.intro) + mins(P.parts) + mins(P.conclusion);
  return blk('Introduction', (P.intro || []).map(x => ({ lab: `<b>${esc(x.label)}</b>`, body: paras(x.text), min: x.minutes })))
    + blk('Development', (P.parts || []).map(x => ({ lab: strat(x.strategies), body: `<p><b>${esc(x.title)}</b></p>${paras(x.text)}`, min: x.minutes })), 'Teaching strategies')
    + blk('Conclusion', (P.conclusion || []).map(x => ({ lab: `<b>${esc(x.label)}</b>`, body: paras(x.text), min: x.minutes })))
    + (total ? `<p class="small muted" style="text-align:right">Total: ${Math.floor(total / 60)} h ${String(total % 60).padStart(2, '0')}</p>` : '');
}
function ficheDoc(g, s) {
  const yr = String(g.niveau || g.annee || ''), y = /3/.test(yr) ? 3 : /2/.test(yr) ? 2 : 1, box = k => (y === k ? '☒' : '☐');
  const proj = s.prep && s.prep.project, place = isTeams(s) ? ' · online (Microsoft Teams)' : '';
  return `<section class="page fiche">${letterHead('LESSON PLAN')}
  <table class="ft hd"><tr><td><b>Session date:</b> ${esc(fmtL(s.doneDate || s.plannedDate))}</td><td><b>Session duration:</b> ${String(s.hours).replace('.5', ' h 30').replace(/^(\d+)$/, '$1 h')}${s.plannedTime ? ' (' + esc(s.plannedTime) + ')' : ''}${place}</td></tr></table>
  <table class="ft hd"><tr><td><b>Field:</b> ${esc(g.filiere || '')}</td><td><b>Year:</b> ${box(1)} 1st &nbsp; ${box(2)} 2nd &nbsp; ${box(3)} 3rd</td><td><b>Group:</b> ${esc(g.code)}</td></tr>
  <tr><td colspan="3"><b>Module:</b> ${esc(g.module || 'Technical English')} – Session ${s.n} of ${g.sessions.length}${s.title ? ' – ' + esc(s.title) : ''}</td></tr></table>
  <div class="objbox"><div class="ok">Session objective</div><p class="ob">${esc(objFull(s)) || '—'}</p>${proj ? `<p><b>Module project (Speak up):</b> ${esc(proj)}</p>` : ''}</div>
  ${ficheBody(g, s)}
  <div class="fsign"><div class="sign"></div>${trainerSign()}</div></section>`;
}
const fmtY = d => /^\d{4}$/.test(String(d || '').trim()) ? String(d).trim() : d ? fmtS(d) : '';
const fmtL = d => { if (!d) return ''; const x = parseD(d); return x.toLocaleDateString('en-GB', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }); };

/* ---------- trainer's pedagogical folder (classeur pédagogique) ---------- */
function vClasseur() {
  const t = DATA.trainer, G = DATA.groups.filter(g => !g.archivedStub), cell = v => esc(v || '');
  const months = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const y0 = parseInt(DATA.year, 10) || new Date().getFullYear();
  const mIdx = d => { const x = parseD(d), m = x.getMonth(); return m >= 8 ? m - 8 : m + 4; };
  const monthEnd = i => iso(new Date(i < 4 ? y0 : y0 + 1, (i < 4 ? 9 + i : i - 4 + 1), 0));
  const cumul = (g, end) => g.sessions.reduce((a, s) => a + (s.doneDate && s.doneDate <= end ? (s.doneHours ?? s.hours) : 0), 0);
  const dp = `<div class="fsign"><div class="sign">Signature of the Head of Training (DP): ______________________</div>${trainerSign()}</div>`;
  const page = (title, body, hd = true) => `<section class="page">${hd ? letterHead("TRAINER'S PEDAGOGICAL FOLDER") : ''}<h2>${title}</h2>${body}</section>`;
  const tbl = (head, rows) => `<table class="ft"><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr>${rows.join('')}</table>`;
  const empty = n => Array.from({ length: n }, () => '<tr>' + '<td>&nbsp;</td>'.repeat(5) + '</tr>');
  return `<div class="noprint">${back('#/', 'Home')}${head("For the administration · always up to date", "Trainer's pedagogical folder")}<div class="actions">${NATIVE ? `<a class="btn primary" href="#/docs">${ic('file')} Folder PDF (Documents)</a>` : `<button class="primary" onclick="window.print()">${ic('printer')} Print / save as PDF</button>`}</div></div>
  <div class="doc folder">
  <section class="page cover">${letterHead("TRAINER'S PEDAGOGICAL FOLDER")}<div class="covt"><div class="title">Trainer's Pedagogical Folder</div><div>Training year ${esc(DATA.year || '')}</div>
    <table class="ft hd" style="max-width:640px;margin:24px auto 0"><tr><td><b>Trainer</b></td><td>${cell(t.nom)}</td></tr><tr><td><b>Staff number</b></td><td>${cell(t.matricule) || '—'}</td></tr><tr><td><b>Subject</b></td><td>Technical English</td></tr><tr><td><b>Groups</b></td><td>${esc(G.map(g => g.code).join(', '))}</td></tr></table></div></section>
  ${page('Trainer identification', `
    ${tbl(['', '', '', ''], [`<tr><td><b>Full name</b></td><td>${cell(t.nom)}</td><td><b>Staff number</b></td><td>${cell(t.matricule)}</td></tr>`, `<tr><td><b>Recruitment date</b></td><td>${fmtY(t.dateRecrutement)}</td><td><b>Grade</b></td><td>${cell(t.grade)}</td></tr>`, `<tr><td><b>Diploma</b></td><td>${cell(t.diplome)}</td><td><b>Date obtained</b></td><td>${fmtY(t.dateDiplome)}</td></tr>`, `<tr><td><b>Original specialty</b></td><td>${cell(t.specialiteOrigine)}</td><td><b>Assigned specialty</b></td><td>${cell(t.specialiteAffectation)}</td></tr>`])}
    <h3>Skills assessment results</h3>${tbl(['Modules', 'Level (mastered / initiated / beginner / not assessed)'], (DATA.competences || []).length ? DATA.competences.map(c => `<tr><td>${cell(c.module)}</td><td>${cell(c.niveau)}</td></tr>`) : ['<tr><td>&nbsp;</td><td></td></tr>'])}
    <h3>Further training in the last two years</h3>${tbl(['Date', 'Place', 'Theme', 'Modules concerned', 'Fields'], (DATA.perfectionnement || []).length ? DATA.perfectionnement.map(p => `<tr><td>${fmtL(p.date)}</td><td>${cell(p.lieu)}</td><td>${cell(p.theme)}</td><td>${cell(p.modules)}</td><td>${cell(p.filieres)}</td></tr>`) : empty(1))}
    <h3>Training during the current year</h3>${tbl(['Theme', 'Place', 'From', 'To', 'Days', 'Sessions to make up'], (DATA.formationsAnnee || []).length ? DATA.formationsAnnee.map(p => `<tr><td>${cell(p.theme)}</td><td>${cell(p.lieu)}</td><td>${fmtL(p.du)}</td><td>${fmtL(p.au)}</td><td>${cell(p.jours)}</td><td>${cell(p.recup)}</td></tr>`) : ['<tr><td>&nbsp;</td><td></td><td></td><td></td><td></td><td></td></tr>'])}
    <h3>Other activities this year</h3>${tbl(['Activity (class council, internship follow-up…)', 'Place', 'Date and time', 'Duration', 'Notes'], (DATA.activites || []).length ? DATA.activites.map(p => `<tr><td>${cell(p.activite)}</td><td>${cell(p.lieu)}</td><td>${cell(p.date)}</td><td>${cell(p.duree)}</td><td>${cell(p.obs)}</td></tr>`) : empty(2))}`)}
  ${page('Modules taught and timetable', `
    ${tbl(['N°', 'Module', 'Field', 'Group', 'Hours', 'Start', 'End'], G.map((g, i) => `<tr><td>${i + 1}</td><td>${cell(g.module)}${g.moduleCode ? ' (' + cell(g.moduleCode) + ')' : ''}</td><td>${cell(g.filiere)}</td><td>${cell(g.code)}</td><td>${g.hours} h</td><td>${fmtL(g.startDate || (g.sessions[0] || {}).plannedDate)}</td><td>${fmtL(g.endDate || (g.sessions[g.sessions.length - 1] || {}).plannedDate)}</td></tr>`).concat([`<tr><td colspan="4" style="text-align:right"><b>Total</b></td><td><b>${G.reduce((a, g) => a + (+g.hours || 0), 0)} h</b></td><td colspan="2"></td></tr>`]))}
    <h3>Sources used</h3>${tbl(['Module / group', 'Official programme', 'Books', 'Websites', 'Own documents'], G.map(g => `<tr><td>${cell(g.module)} · ${cell(g.code)}</td><td>${cell(g.sources?.drif)}</td><td>${cell(g.sources?.urd)}</td><td>${cell(g.sources?.internet)}</td><td>${cell(g.sources?.personnels) || 'Lessons, slides and audio prepared by the trainer'}</td></tr>`))}
    <h3>Weekly timetable</h3>${tbl(['Group', 'Days and times', 'Room'], G.map(g => `<tr><td>${cell(g.code)}</td><td>${esc(typeof slotsTxt === 'function' && g.slots ? slotsTxt(g.slots) : [g.day, g.time].filter(Boolean).join(' '))}</td><td>${cell(g.room)}</td></tr>`))}
    <p class="small muted">The timetable signed by the Head of Training and the field schedules are attached on paper.</p>${dp}`)}
  ${G.map(g => { let cum = 0; return page(`Planning and follow-up of the module · ${cell(g.code)}`, `
    <table class="ft hd"><tr><td><b>Field:</b> ${cell(g.filiere)}</td><td><b>Module:</b> ${cell(g.module)}</td><td><b>Group:</b> ${cell(g.code)} · ${cell(g.niveau)} · ${roster(g).length || g.effectif || '—'} trainees</td></tr>
    <tr><td><b>Module hours:</b> ${g.hours} h</td><td><b>Number of sessions:</b> ${g.sessions.length} × ${String(g.sessionLength || 2.5).replace('.5', ' h 30').replace(/^(\d+)$/, '$1 h')}</td><td><b>Assessments:</b> ${esc(g.assessments.filter(a => a.type !== 'Diagnostic').map(a => `${a.type}${a.format === 'Oral' ? ' oral' : ''} (S${a.afterSession})`).join(' · '))}</td></tr>
    ${g.objectif ? `<tr><td colspan="3"><b>Module objective:</b> ${cell(g.objectif)}</td></tr>` : ''}</table>
    <table class="ft pl"><colgroup><col style="width:3%"><col style="width:8%"><col style="width:27%"><col style="width:5%"><col style="width:8%"><col><col style="width:5%"><col style="width:5%"><col style="width:10%"></colgroup>
    <tr><th colspan="4">Planned</th><th colspan="5">Carried out</th></tr>
    <tr><th>N°</th><th>Date</th><th>Operational objective of the session</th><th>Hours</th><th>Date</th><th>Content covered</th><th>Hours</th><th>Total</th><th>Absent trainees</th></tr>
    ${g.sessions.map(s => { const h = s.doneDate ? (s.doneHours ?? s.hours) : 0; cum += h; const tests = assessFor(g, s.n).map(a => a.type + (a.format === 'Oral' ? ' oral' : '')).join(' + ');
      const notes = lines(s.contentDone).length ? lines(s.contentDone) : s.doneDate ? coveredFromPlan(s) : [], nxt = s.nextPrep || (s.reflection || {}).next;
      return `<tr><td class="c"><b>${s.n}</b></td><td>${fmtD(s.plannedDate)}</td><td>${esc(objShort(s))}${tests ? ` <b>(${esc(tests)})</b>` : ''}${isTeams(s) ? ' <i>(online – Teams)</i>' : ''}</td><td class="c">${s.hours}</td>
      <td>${s.doneDate ? fmtD(s.doneDate) : ''}</td><td>${notes.map(x => `<div>- ${esc(x)}</div>`).join('') || (s.doneDate ? '—' : '')}${nxt ? `<div class="nx"><b>To prepare for next session:</b> ${esc(nxt)}</div>` : ''}</td>
      <td class="c">${s.doneDate ? h : ''}</td><td class="c">${s.doneDate ? cum : ''}</td><td class="small">${s.doneDate ? esc(absentNames(g, s)) || '—' : ''}</td></tr>`; }).join('')}</table>${dp}`); }).join('')}
  ${page('Monthly summary of hours taught', tbl(['Group', 'Module hours', ...months], G.map(g => `<tr><td>${cell(g.code)}</td><td class="c">${g.hours}</td>${months.map((_, i) => `<td class="c">${cumul(g, monthEnd(i)) || ''}</td>`).join('')}</tr>`)) + dp)}
  ${page('Planning and follow-up of the assessments', `<h3>Continuous assessments (CC)</h3>${tbl(['Group', 'CC1 planned', 'CC1 done', 'CC2 planned', 'CC2 done', 'Marks returned'], G.map(g => { const a = k => g.assessments.find(x => x.type === k) || {}; return `<tr><td>${cell(g.code)}</td><td>${fmtS(a('CC1').plannedDate)}${a('CC1').format === 'Oral' ? ' (oral)' : ''}</td><td>${fmtS(a('CC1').doneDate)}</td><td>${fmtS(a('CC2').plannedDate)}${a('CC2').format === 'Oral' ? ' (oral)' : ''}</td><td>${fmtS(a('CC2').doneDate)}</td><td>${fmtS(a('CC2').gradesReturned || a('CC1').gradesReturned)}</td></tr>`; }))}
    <h3>End-of-module exams (EFM)</h3>${tbl(['Group', 'Proposal validated (20 days before)', 'Planned date', 'Date done', 'Marks and papers returned', 'Signature of the DP'], G.map(g => { const e = g.assessments.find(x => x.type === 'EFM') || {}; return `<tr><td>${cell(g.code)}</td><td>${e.proposalSent ? fmtS(e.proposalSent) : e.plannedDate ? 'by ' + fmtS(addDays(e.plannedDate, -20)) : ''}</td><td>${fmtS(e.plannedDate)}</td><td>${fmtS(e.doneDate)}</td><td>${fmtS(e.gradesReturned)}</td><td></td></tr>`; }))}${dp}`)}
  ${G.map(g => { const st = roster(g), M = g.marks || {}; return page(`Marks · ${cell(g.code)}`, `<table class="ft hd"><tr><td><b>Field:</b> ${cell(g.filiere)}</td><td><b>Module:</b> ${cell(g.module)}</td><td><b>Hours planned / taught:</b> ${g.hours} h / ${g.sessions.reduce((a, s) => a + (s.doneDate ? (s.doneHours ?? s.hours) : 0), 0)} h</td></tr></table>
    ${tbl(['N°', 'Trainee', 'CC1 /20', 'CC2 /20', 'CC average', 'EFM /40', 'Module average /20', 'Comment'], st.map((s, i) => { const k = M[s.id] || {}, cc = [k.cc1, k.cc2].filter(v => v != null && v !== ''), ca = cc.length ? cc.reduce((a, b) => a + +b, 0) / cc.length : null, ef = k.efm != null && k.efm !== '' ? +k.efm : null, mod = ca != null && ef != null ? (ca + ef / 2) / 2 : null;
      return `<tr><td class="c">${i + 1}</td><td>${cell(s.name)}</td><td class="c">${k.cc1 ?? ''}</td><td class="c">${k.cc2 ?? ''}</td><td class="c">${ca != null ? ca.toFixed(2) : ''}</td><td class="c">${ef ?? ''}</td><td class="c">${mod != null ? mod.toFixed(2) : ''}</td><td class="small">${esc((g.appr || {})[s.id] || '')}</td></tr>`; }))}
    <h3>Absences by month</h3>${tbl(['N°', 'Trainee', ...months, 'Total'], st.map((s, i) => { const by = months.map(() => 0); g.sessions.forEach(x => { if (x.doneDate && (x.absents || []).includes(s.id)) by[mIdx(x.doneDate)]++; }); const tot = by.reduce((a, b) => a + b, 0); return `<tr><td class="c">${i + 1}</td><td>${cell(s.name)}</td>${by.map(v => `<td class="c">${v || ''}</td>`).join('')}<td class="c"><b>${tot}</b></td></tr>`; }))}${dp}`); }).join('')}
  </div>
  <div class="doc">${G.map(g => g.sessions.filter(s => s.prep).map(s => ficheDoc(g, s)).join('')).join('')}</div>`;
}
const fmtS = d => d ? parseD(d).toLocaleDateString('en-GB') : '';
