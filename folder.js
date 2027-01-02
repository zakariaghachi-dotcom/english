/* OFPPT Hub — Trainer's Pedagogical Folder and lesson plans, design of 26/12/2026
   (cover, a separator page before each section, teal header band on every page, KPI tiles, session badges,
   lesson plan as a timeline). Print: A4 portrait, one page per <section class="tf-page">, backgrounds printed. */
'use strict';
const TF_SECTIONS = [
  ['Trainer identification', 'Who the trainer is: identification, skills assessment, further training and other activities of the year.'],
  ['Modules and timetable', 'The modules taught this year, the groups, the hours, the sources used and the weekly timetable.'],
  ['Planning and follow-up', 'For each group: the operational objective of every session, what was covered, the hours taught and the trainees who were absent.'],
  ['Hours taught', 'Hours taught each month for every group, against the hours of the module.'],
  ['Assessments and marks', 'CC and EFM planning, then the marks of every trainee with the module average.'],
  ['Attendance', 'Absences of every trainee, month by month.'],
  ['Lesson plans', 'One lesson plan per session and per group: the objective, the plan of the session in parts, the active methods used and the timing.']
];
const TF_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const tfNum = n => String(n).padStart(2, '0');
const tfHours = h => String(h).replace('.5', ' h 30').replace(/^(\d+)$/, '$1 h');
const tfYear = () => { const y = parseInt(DATA.year, 10) || new Date().getFullYear(); return `${y} – ${y + 1}`; };
function tfEtab() { const t = DATA.trainer || {}, e = (typeof curEtab === 'function' && curEtab()) || {}; return [e.dr ? (/^direction/i.test(e.dr) ? e.dr : 'Direction Régionale ' + e.dr) : t.directionRegionale, e.name || t.etablissement].filter(Boolean).join(' · '); }
function tfSign(dp = true) {
  const t = DATA.trainer || {}, sig = ASSET.signature || ls.get('hub.sig');
  return `<div class="tf-foot">${dp ? `<div class="tf-dp">Seen by the DP<span></span></div>` : '<div></div>'}<div class="tf-tr"><b>The trainer</b>${sig ? `<img src="${sig}" alt="Signature">` : '<i></i>'}<span>${esc(t.nom || '')}</span></div></div>`;
}
function tfPage(n, label, title, right, body, dp = true) {
  return `<section class="tf-page"><header class="tf-band"><b class="tf-n">${tfNum(n)}</b><div class="tf-ht"><small>${esc(label)}</small><h2>${title}</h2></div>${right ? `<div class="tf-hr">${right}</div>` : ''}</header><div class="tf-rule"></div>
  <div class="tf-body">${body}</div>${tfSign(dp)}</section>`;
}
function tfSep(n, rows) {
  const [title, desc] = TF_SECTIONS[n - 1];
  return `<section class="tf-page tf-sep"><div class="tf-ring"></div><div class="tf-dot"></div>
  <div class="tf-sephd"><span>Trainer's Pedagogical Folder · ${tfYear()}</span><span class="tf-dots">${TF_SECTIONS.map((_, i) => `<i class="${i === n - 1 ? 'on' : ''}"></i>`).join('')}</span></div>
  <div class="tf-sepmain"><div class="tf-big">${tfNum(n)}</div><div class="tf-kick">Section ${TF_WORDS[n - 1]}</div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div>
  ${rows && rows.length ? `<div class="tf-in"><div class="tf-inh">In this section</div>${rows.map(r => `<div class="tf-inr"><span><b>${esc(r[0])}</b>${r[1] ? ' · ' + esc(r[1]) : ''}</span><span>${esc(r[2] || '')}</span></div>`).join('')}</div>` : ''}</section>`;
}
function tfCover(G) {
  const t = DATA.trainer || {}, hours = G.reduce((a, g) => a + (+g.hours || 0), 0), trainees = G.reduce((a, g) => a + roster(g).length, 0);
  return `<section class="tf-page tf-cover"><div class="tf-ctop"><div class="tf-ring"></div><div class="tf-dot"></div>
    <div class="tf-chd"><span class="tf-logo"><img src="icons/ofppt.png" alt="OFPPT"></span><div><b>Office de la Formation Professionnelle et de la Promotion du Travail</b><span>${esc(tfEtab())}</span></div></div>
    <div class="tf-ctitle"><span class="tf-pill">Training year ${tfYear()}</span><h1>Trainer's<br>Pedagogical<br>Folder</h1><p>Planning, follow-up and assessment of the Technical English module, kept session by session.</p>
    <div class="tf-chips">${G.map(g => `<span>${esc(g.code)}${g.niveau ? ' · ' + esc(g.niveau) : ''}</span>`).join('')}</div></div></div>
    <div class="tf-cbot"><div><div class="tf-kick2">Trainer</div><div class="tf-name">${esc(t.nom || '')}</div><div class="tf-meta">Module: Technical English${t.matricule ? `<br>Staff number: ${esc(t.matricule)}` : ''}${t.email ? `<br>${esc(t.email)}` : ''}</div>
      <div class="tf-stats"><div><b>${G.length}</b><span>group${G.length === 1 ? '' : 's'}</span></div><div><b>${hours} h</b><span>planned</span></div><div><b>${trainees}</b><span>trainees</span></div></div></div>
      <div class="tf-toc"><div class="tf-kick2">Contents</div><ol>${TF_SECTIONS.map((x, i) => `<li><b>${tfNum(i + 1)}</b>${esc(x[0])}</li>`).join('')}</ol></div></div>
    <div class="tf-cfoot">Updated ${esc(fmtS(today()))}</div></section>`;
}
const tfTbl = (head, rows, cls = '') => `<table class="tf-t ${cls}"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('') || `<tr>${head.map(() => '<td>&nbsp;</td>').join('')}</tr>`}</tbody></table>`;
function tfObjReached(g) { let ok = 0, n = 0; Object.values(g.checkSubs || {}).forEach(m => Object.values(m || {}).forEach(z => { n++; if (z.pass) ok++; })); return n ? Math.round(ok / n * 100) : null; }
function tfPlanning(g) {
  const done = doneHours(g), att = attendanceRate(g), obj = tfObjReached(g), nextA = g.assessments.filter(a => a.type !== 'Diagnostic' && !a.doneDate).sort((a, b) => a.afterSession - b.afterSession)[0];
  const kpi = `<div class="tf-kpis"><div><small>Hours taught</small><b>${done} <i>/ ${g.hours} h</i></b><em><u style="width:${Math.min(100, Math.round(done / (g.hours || 1) * 100))}%"></u></em></div>
    <div><small>Attendance</small><b>${att != null ? att + ' %' : '—'}</b><i>${roster(g).length} trainees</i></div>
    <div><small>Objectives reached</small><b>${obj != null ? obj + ' %' : '—'}</b><i>objective checks</i></div>
    <div class="o"><small>Next assessment</small><b>${nextA ? esc(nextA.type) : '—'}</b><i>${nextA ? `${nextA.format === 'Oral' ? 'oral' : 'written'} · S${nextA.afterSession}` : 'all done'}</i></div></div>`;
  let cum = 0;
  const rows = g.sessions.map(s => { const h = s.doneDate ? (s.doneHours ?? s.hours) : 0; cum += h; const A = assessFor(g, s.n), test = A.length && A.some(a => a.type !== 'Diagnostic');
    const notes = lines(s.contentDone).length ? lines(s.contentDone) : s.doneDate ? coveredFromPlan(s) : [], nxt = s.nextPrep || (s.reflection || {}).next, SP = ['groups', { id: g.id }, 'sessions', { n: s.n }], W = `${g.code} S${s.n}`;
    const tags = A.map(a => `<span class="tf-tag ${a.type === 'Diagnostic' ? '' : 'o'}">${esc(a.type === 'Diagnostic' ? 'DIAGNOSTIC' : a.type + (a.format === 'Oral' ? ' · ORAL' : ' · WRITTEN'))}</span>`).join(' ');
    return `<tr class="${test ? 'test' : ''} ${s.doneDate ? '' : 'todo'}"><td><span class="tf-sn">${s.n}</span></td><td><span${edAttr(SP.concat('objective'), { obj: 'short', where: W + ' objective' })}>${esc(objShort(s))}</span> ${tags}${isTeams(s) ? ' <i>(online · Teams)</i>' : ''}</td>
      <td>${fmtD(s.doneDate || s.plannedDate)}</td><td>${s.doneDate ? `<div${edAttr(SP.concat('contentDone'), { lines: true, where: W + ' content covered' })} style="white-space:pre-line">${esc(notes.map(x => '- ' + x).join('\n'))}</div>` : '<i>planned</i>'}${nxt || s.doneDate ? `<div class="tf-nx">Next: <span${edAttr(SP.concat('nextPrep'), { where: W + ' next session' })}>${esc(nxt || '')}</span></div>` : ''}</td>
      <td class="c">${s.doneDate ? h + `<small>${cum} h</small>` : '—'}</td><td>${s.doneDate ? esc(absentNames(g, s)) || '—' : ''}</td></tr>`; });
  return tfPage(3, 'Planning and follow-up of the module', `${esc(g.code)} · ${esc(g.module || 'Technical English')}`, `${esc(g.filiere || '')}${g.niveau ? ' · ' + esc(g.niveau) : ''}<br>${g.hours} h · ${g.sessions.length} sessions of ${tfHours(g.sessionLength || 2.5)}`,
    `${kpi}<p class="tf-mobj"><b>Module objective:</b> <span${edAttr(['groups', { id: g.id }, 'objectif'], { where: g.code + ' module objective' })}>${esc(g.objectif || '')}</span></p>
    <table class="tf-t tf-pl"><colgroup><col style="width:34px"><col style="width:33%"><col style="width:58px"><col><col style="width:46px"><col style="width:13%"></colgroup>
    <thead><tr><th>S</th><th>Operational objective</th><th>Date</th><th>Content covered</th><th>Hours</th><th>Absent</th></tr></thead><tbody>${rows.join('')}</tbody></table>`);
}
function tfTimeline(g, s) {
  const P = s.prep ? prepRows(s.prep) : null; if (!P) return '<p class="muted">The lesson plan comes with the lesson.</p>';
  const strat = st => (st || []).map(x => x.m).filter(Boolean)[0] || '', steps = [];
  const intro = P.intro || [], conc = P.conclusion || [], mins = a => a.reduce((t, x) => t + (+x.minutes || 0), 0);
  if (intro.length) steps.push({ k: 'i', t: 'Introduction', m: mins(intro), body: intro.map(x => `<b>${esc(x.label)}:</b> ${(x.text || []).map(esc).join(' ')}`).join(' ') });
  (P.parts || []).forEach((x, i) => { const sp = /speak up/i.test(x.title); steps.push({ k: sp ? 's' : 'p' + (i % 3), t: String(x.title).replace(/^Part\s*(\d+)\s*[–-]\s*/i, 'Part $1 · '), m: +x.minutes || 0, tag: strat(x.strategies), body: (x.text || []).map(esc).join(' ') }); });
  if (conc.length) steps.push({ k: 'c', t: 'Conclusion', m: mins(conc), body: conc.map(x => `<b>${esc(x.label)}:</b> ${(x.text || []).map(esc).join(' ')}`).join(' ') });
  const total = steps.reduce((t, x) => t + x.m, 0) || 1; let at = 0;
  return `<div class="tf-bar">${steps.map(x => `<i class="k-${x.k}" style="width:${(x.m / total * 100).toFixed(1)}%"></i>`).join('')}</div>
  <div class="tf-barl"><span>0 min</span><span>${steps.length} steps</span><span>${total} min</span></div>
  <div class="tf-tl">${steps.map(x => { const from = at; at += x.m; return `<div class="tf-st"><div class="tf-stm ${x.k === 's' ? 'o' : ''}"><b>${x.m}'</b><span>${from}–${at}</span></div><div class="tf-stb k-${x.k}"><div class="tf-sth"><b>${esc(x.t)}</b>${x.tag ? `<span class="tf-tag ${x.k === 's' ? 'o' : ''}">${esc(x.tag)}</span>` : ''}</div><p>${x.body}</p></div></div>`; }).join('')}</div>`;
}
function ficheDoc(g, s) { // official OFPPT lesson plan model (layout kept), in the folder's colours and fonts
  const yr = String(g.niveau || g.annee || ''), y = /3/.test(yr) ? 3 : /2/.test(yr) ? 2 : 1, box = k => `<span class="tf-box ${y === k ? 'on' : ''}"></span>`;
  const proj = s.prep && s.prep.project, place = isTeams(s) ? ' · online (Microsoft Teams)' : '';
  return `<section class="tf-page tf-off"><div class="tf-lh"><img src="icons/ofppt.png" alt="OFPPT"><div><b>Office de la Formation Professionnelle<br>et de la Promotion du Travail</b><span>${esc(tfEtab())}</span></div><h2>LESSON PLAN</h2></div><div class="tf-rule"></div>
  <div class="tf-body">
  <table class="tf-ot"><tr><td><b>Session date:</b> ${esc(fmtL(s.doneDate || s.plannedDate))}</td><td class="r"><b>Session duration:</b> ${tfHours(s.hours)}${s.plannedTime ? ' (' + esc(s.plannedTime) + ')' : ''}${place}</td></tr></table>
  <table class="tf-ot"><tr><td><b>Field:</b> ${esc(g.filiere || '')}</td><td><b>Year:</b> ${box(1)} 1st ${box(2)} 2nd ${box(3)} 3rd</td><td class="r"><b>Group:</b> ${esc(g.code)}</td></tr>
  <tr><td colspan="3"><b>Module:</b> ${esc(g.module || 'Technical English')} – Session ${s.n} of ${g.sessions.length} – <span${edAttr(['groups', { id: g.id }, 'sessions', { n: s.n }, 'title'], { where: g.code + ' S' + s.n + ' title' })}>${esc(s.title || '')}</span></td></tr></table>
  <div class="tf-obj"><small>Session objective</small><p${edAttr(['groups', { id: g.id }, 'sessions', { n: s.n }, 'objective'], { where: g.code + ' S' + s.n + ' objective' })}>${esc(objFull(s))}</p>${s.prep ? `<div class="tf-proj"><b>Module project (Speak up):</b> <span${edpAttr(g, s, 'project', 0, 'project')}>${esc(proj || '')}</span></div>` : ''}</div>
  ${ficheBody(g, s)}</div>${tfSign(true)}</section>`;
}
function vClasseur() {
  const t = DATA.trainer || {}, G = docGroups(), cell = v => esc(v || '');
  const months = ['Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const y0 = parseInt(DATA.year, 10) || new Date().getFullYear();
  const mIdx = d => { const x = parseD(d), m = x.getMonth(); return m >= 8 ? m - 8 : m + 4; };
  const monthEnd = i => iso(new Date(i < 4 ? y0 : y0 + 1, (i < 4 ? 9 + i : i - 4 + 1), 0));
  const cumul = (g, end) => g.sessions.reduce((a, s) => a + (s.doneDate && s.doneDate <= end ? (s.doneHours ?? s.hours) : 0), 0);
  const grow = f => G.map(g => [g.code, [g.filiere, g.niveau].filter(Boolean).join(', '), f(g)]);
  const kv = rows => `<div class="tf-kv">${rows.map(([k, v, f]) => `<div><small>${k}</small><b${f ? edAttr(['trainer', f], { where: 'Trainer · ' + k }) : ''}>${v || ''}</b></div>`).join('')}</div>`;
  const plans = G.flatMap(g => g.sessions.filter(s => s.prep).map(s => ficheDoc(g, s)));
  return `<div class="noprint">${back('#/', 'Home')}${head('For the DP · always up to date', "Trainer's pedagogical folder")}<div class="actions">${NATIVE ? `<a class="btn primary" href="#/docs">${ic('file')} Folder PDF (Documents)</a>` : `<button class="primary" onclick="window.print()">${ic('printer')} Print / save as PDF</button>`}<button data-act="tiopen">${ic('pencil')} Trainer identification</button></div><p class="sub">In the print window choose A4, portrait, and tick “Background graphics”.</p></div>
  <div class="tf">
  ${tfCover(G)}
  ${tfSep(1)}
  ${tfPage(1, "Trainer's pedagogical folder", 'Trainer identification', '<button class="tf-edbtn noprint" data-act="tiopen">Fill in / edit</button>', `${kv([['Full name', cell(t.nom), 'nom'], ['Staff number', cell(t.matricule), 'matricule'], ['Professional email', cell(t.email), 'email'], ['Recruitment date', fmtY(t.dateRecrutement)], ['Grade', cell(t.grade), 'grade'], ['Diploma', cell(t.diplome), 'diplome'], ['Date obtained', fmtY(t.dateDiplome), 'dateDiplome'], ['Original specialty', cell(t.specialiteOrigine), 'specialiteOrigine'], ['Assigned specialty', cell(t.specialiteAffectation), 'specialiteAffectation']])}
    <h3>Skills assessment results</h3>${tfTbl(['Modules', 'Level (mastered / initiated / beginner / not assessed)'], (DATA.competences || []).map(c => `<tr><td>${cell(c.module)}</td><td>${cell(c.niveau)}</td></tr>`))}
    <h3>Further training in the last two years</h3>${tfTbl(['Date', 'Place', 'Theme', 'Modules concerned', 'Fields'], (DATA.perfectionnement || []).map(p => `<tr><td>${fmtS(p.date)}</td><td>${cell(p.lieu)}</td><td>${cell(p.theme)}</td><td>${cell(p.modules)}</td><td>${cell(p.filieres)}</td></tr>`))}
    <h3>Training during the current year</h3>${tfTbl(['Theme', 'Place', 'From', 'To', 'Days', 'Sessions to make up'], (DATA.formationsAnnee || []).map(p => `<tr><td>${cell(p.theme)}</td><td>${cell(p.lieu)}</td><td>${fmtS(p.du)}</td><td>${fmtS(p.au)}</td><td>${cell(p.jours)}</td><td>${cell(p.recup)}</td></tr>`))}
    <h3>Other activities this year</h3>${tfTbl(['Activity (class council, internship follow-up…)', 'Place', 'Date and time', 'Duration', 'Notes'], (DATA.activites || []).map(p => `<tr><td>${cell(p.activite)}</td><td>${cell(p.lieu)}</td><td>${cell(p.date)}</td><td>${cell(p.duree)}</td><td>${cell(p.obs)}</td></tr>`))}`, false)}
  ${tfSep(2, grow(g => g.hours + ' h'))}
  ${tfPage(2, "Trainer's pedagogical folder", 'Modules taught and timetable', '', `
    ${tfTbl(['N°', 'Module', 'Field', 'Group', 'Hours', 'Start', 'End'], G.map((g, i) => `<tr><td class="c"><span class="tf-sn">${i + 1}</span></td><td>${cell(g.module)}${g.moduleCode ? ' (' + cell(g.moduleCode) + ')' : ''}</td><td>${cell(g.filiere)}</td><td><b>${cell(g.code)}</b></td><td class="c">${g.hours} h</td><td>${fmtS(g.startDate || (g.sessions[0] || {}).plannedDate)}</td><td>${fmtS(g.endDate || (g.sessions[g.sessions.length - 1] || {}).plannedDate)}</td></tr>`).concat(G.length ? [`<tr class="tot"><td colspan="4">Total</td><td class="c">${G.reduce((a, g) => a + (+g.hours || 0), 0)} h</td><td colspan="2"></td></tr>`] : []))}
    <h3>Sources used</h3>${tfTbl(['Module / group', 'Official programme', 'Books', 'Websites', 'Own documents'], G.map(g => `<tr><td>${cell(g.code)}</td>${['drif', 'urd', 'internet', 'personnels'].map(k => `<td><span${edAttr(['groups', { id: g.id }, 'sources', k], { where: g.code + ' sources' })}>${cell(g.sources?.[k]) || (k === 'personnels' ? 'Lessons, slides and audio prepared by the trainer' : '')}</span></td>`).join('')}</tr>`))}
    <h3>Weekly timetable</h3>${tfTbl(['Group', 'Days and times', 'Room'], G.map(g => `<tr><td><b>${cell(g.code)}</b></td><td>${esc(typeof slotsTxt === 'function' && g.slots ? slotsTxt(g.slots) : [g.day, g.time].filter(Boolean).join(' '))}</td><td>${cell(g.room)}</td></tr>`))}
    <p class="tf-note">The timetable signed by the DP and the field schedules are attached on paper.</p>`)}
  ${tfSep(3, grow(g => `${g.sessions.filter(s => s.doneDate).length}/${g.sessions.length} sessions`))}
  ${G.map(tfPlanning).join('')}
  ${tfSep(4, grow(g => `${doneHours(g)} / ${g.hours} h`))}
  ${tfPage(4, "Trainer's pedagogical folder", 'Monthly summary of hours taught', 'Cumulated hours at the end of each month', tfTbl(['Group', 'Module', ...months], G.map(g => `<tr><td><b>${cell(g.code)}</b></td><td class="c">${g.hours} h</td>${months.map((_, i) => `<td class="c">${cumul(g, monthEnd(i)) || ''}</td>`).join('')}</tr>`), 'tf-sm'))}
  ${tfSep(5, grow(g => g.assessments.filter(a => a.type !== 'Diagnostic').map(a => a.type).join(' · ')))}
  ${tfPage(5, 'Assessments and marks', 'Planning and follow-up of the assessments', '', `<h3>CC</h3>${tfTbl(['Group', 'CC1 planned', 'CC1 done', 'CC2 planned', 'CC2 done', 'Marks returned'], G.map(g => { const a = k => g.assessments.find(x => x.type === k) || {}; return `<tr><td><b>${cell(g.code)}</b></td><td>${fmtS(a('CC1').plannedDate)}${a('CC1').format === 'Oral' ? ' (oral)' : ''}</td><td>${fmtS(a('CC1').doneDate)}</td><td>${fmtS(a('CC2').plannedDate)}${a('CC2').format === 'Oral' ? ' (oral)' : ''}</td><td>${fmtS(a('CC2').doneDate)}</td><td>${fmtS(a('CC2').gradesReturned || a('CC1').gradesReturned)}</td></tr>`; }))}
    <h3>EFM</h3>${tfTbl(['Group', 'Proposal validated (20 days before)', 'Planned date', 'Date done', 'Marks and papers returned', 'Signature of the DP'], G.map(g => { const e = g.assessments.find(x => x.type === 'EFM') || {}; return `<tr><td><b>${cell(g.code)}</b></td><td>${e.proposalSent ? fmtS(e.proposalSent) : e.plannedDate ? 'by ' + fmtS(addDays(e.plannedDate, -20)) : ''}</td><td>${fmtS(e.plannedDate)}</td><td>${fmtS(e.doneDate)}</td><td>${fmtS(e.gradesReturned)}</td><td></td></tr>`; }))}`)}
  ${G.map(g => { const st = roster(g), M = g.marks || {}; return tfPage(5, 'Assessments and marks', `Marks · ${cell(g.code)}`, `${cell(g.filiere)}<br>${doneHours(g)} / ${g.hours} h taught`,
    tfTbl(['N°', 'Trainee', 'CC1 /20', 'CC2 /20', 'CC avg', 'EFM /40', 'Module /20', 'Comment'], st.map((s, i) => { const k = M[s.id] || {}, cc = [k.cc1, k.cc2].filter(v => v != null && v !== ''), ca = cc.length ? cc.reduce((a, b) => a + +b, 0) / cc.length : null, ef = k.efm != null && k.efm !== '' ? +k.efm : null, mod = ca != null && ef != null ? (ca + ef / 2) / 2 : null;
      return `<tr><td class="c">${i + 1}</td><td>${cell(s.name)}</td><td class="c">${k.cc1 ?? ''}</td><td class="c">${k.cc2 ?? ''}</td><td class="c">${ca != null ? ca.toFixed(2) : ''}</td><td class="c">${ef ?? ''}</td><td class="c"><b>${mod != null ? mod.toFixed(2) : ''}</b></td><td class="small"><span${edAttr(['groups', { id: g.id }, 'appr', s.id], { where: g.code + ' comment · ' + s.name })}>${esc((g.appr || {})[s.id] || '')}</span></td></tr>`; }), 'tf-sm')); }).join('')}
  ${tfSep(6, grow(g => { const a = attendanceRate(g); return a != null ? a + ' % attendance' : ''; }))}
  ${G.map(g => { const st = roster(g); return tfPage(6, 'Attendance', `Absences by month · ${cell(g.code)}`, `${st.length} trainees`, tfTbl(['N°', 'Trainee', ...months, 'Total'], st.map((s, i) => { const by = months.map(() => 0); g.sessions.forEach(x => { if (x.doneDate && (x.absents || []).includes(s.id)) by[mIdx(x.doneDate)]++; }); const tot = by.reduce((a, b) => a + b, 0); return `<tr><td class="c">${i + 1}</td><td>${cell(s.name)}</td>${by.map(v => `<td class="c">${v || ''}</td>`).join('')}<td class="c"><b class="${tot >= 3 ? 'warn' : ''}">${tot}</b></td></tr>`; }), 'tf-sm')); }).join('')}
  ${tfSep(7, grow(g => `${g.sessions.filter(s => s.prep).length} plans`))}
  ${plans.join('')}
  </div>`;
}

/* 3.8 — every lesson plan of one week in one PDF (for the DP), Monday to Saturday, in timetable order */
let wkFicheOff = 1;
function vWeekFiches(w) {
  const ws = w ? parseD(w) : (() => { const d = weekStart(new Date()); d.setDate(d.getDate() + wkFicheOff * 7); return d; })(), a = iso(ws), b = addDays(a, 5);
  const L = [];
  for (const g of docGroups()) for (const s of g.sessions) { if (g.archived && !s.doneDate) continue; const d = s.doneDate || s.plannedDate; if (d && d >= a && d <= b) L.push({ g, s, d }); }
  L.sort((x, y) => (x.d + (x.s.plannedTime || '')).localeCompare(y.d + (y.s.plannedTime || '')));
  const ready = L.filter(x => x.s.prep), missing = L.filter(x => !x.s.prep);
  const lbl = `${fmt(a)} – ${fmt(b)}`;
  return `<div class="noprint">${back('#/planner', 'Planner')}${head('One PDF for the DP', 'Lesson plans of the week')}
    <div class="actions"><div class="seg"><a class="btn" href="#/fiches/week/${addDays(a, -7)}" aria-label="Previous week">${ic('chevron-left')}</a><span class="btn ghost">${esc(lbl)}</span><a class="btn" href="#/fiches/week/${addDays(a, 7)}" aria-label="Next week">${ic('chevron-right')}</a></div>
    ${ready.length ? `<button class="primary" onclick="window.print()">${ic('printer')} Print / save as PDF (${ready.length})</button>` : ''}</div>
    <p class="sub">${ready.length} lesson plan${ready.length === 1 ? '' : 's'} ready${missing.length ? ` · not built yet: ${missing.map(x => `${esc(x.g.code)} S${x.s.n} (${esc(fmt(x.d))})`).join(', ')}` : ''}.</p></div>
  ${ready.length ? `<div class="tf">${ready.map(x => ficheDoc(x.g, x.s)).join('')}</div>` : empty(L.length ? 'The lesson plans of this week are not built yet.' : 'No session this week.')}`;
}
