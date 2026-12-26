/* OFPPT Hub v3.2.1 — official OFPPT models sent by Zakaria (16/12): PV de présence (contrôle / EFM) and the EFM caneva.
   The app's own versions stay; these are added next to them. */
'use strict';
const acYear = d => { const x = parseD(d) || new Date(), y = x.getFullYear(); return x.getMonth() >= 8 ? `${y}-${y + 1}` : `${y - 1}-${y}`; };
const drShort = e => String(e.dr || 'Direction Régionale Souss Massa').replace(/^Direction Régionale\s*/i, '');
const upper = t => String(t || '').toUpperCase();
const nivShort = g => (String(g.niveau || '').match(/^(TS|TQ|T|Q|S)\b/i) || [, g.niveau || ''])[1].toUpperCase();
const pvNo = a => ({ CC1: 1, CC2: 2, CC3: 3 })[a.type];

/* PV DE PRESENCE EN CONTROLE N°x / EN EFM — same layout as the official Word/PDF model */
function vPV(g, a) {
  if (!a) return empty('Test not found.');
  const e = etabOf(g), studs = roster(g), k = markKey(a.type), M = g.marks || {}, d = a.doneDate || a.plannedDate;
  const done = studs.some(s => (M[s.id] || {})[k] != null), abs = s => !!(M[s.id] || {})[k + 'Abs'];
  const present = done ? studs.filter(s => !abs(s) && (M[s.id] || {})[k] != null).length : null;
  const rows = Math.max(24, studs.length), dd = parseD(d);
  const dateTxt = dd ? `${String(dd.getDate()).padStart(2, '0')} – ${String(dd.getMonth() + 1).padStart(2, '0')} - ${dd.getFullYear()}` : '…………………………';
  return `<div class="noprint">${back(`#/tests/${g.id}/${a.type}`, 'Tests')}${head(`${esc(g.code)} · official OFPPT model`, a.type === 'EFM' ? 'EFM attendance sheet' : `Attendance sheet · CC N°${pvNo(a) || ''}`)}
    <div class="actions">${NATIVE ? '' : `<button class="primary" onclick="window.print()">${ic('printer')} Print / PDF</button>`}<button data-act="ask" data-g="${esc(g.id)}" data-t="${esc(`${g.code} ${a.type}: make the PDF of the attendance sheet (official model, #/pv/${g.id}/${a.type})`)}">${ic('pdf')} PDF from Claude</button></div>
    <p class="sub">${done ? 'Filled from the marks: present count and absences.' : 'Print it before the test: trainees sign at the start and at the end.'}</p></div>
  <div class="pvdoc"><div class="pvtop"><img src="icons/ofppt.png" alt="OFPPT"><div class="pvorg">Office de la Formation Professionnelle<br>et de la Promotion du Travail<br>Direction Régionale ${esc(upper(drShort(e)))}</div></div>
    <div class="pvband">ATTENDANCE SHEET · ${a.type === 'EFM' ? 'END-OF-MODULE EXAM (EFM)' : 'CONTINUOUS ASSESSMENT N°' + (pvNo(a) || '')}</div>
    <div class="pvinfo"><div><b>ESTABLISHMENT: ${esc(upper(e.name))}</b><br><b>GROUP:</b> ${esc(g.code)}<br><b>LEVEL:</b> ${esc(nivShort(g))}<br><b>MODULE:</b> ${esc(upper(g.module))}<br><b>TRAINING YEAR: ${acYear(d)}</b></div>
      <div class="r"><b>Trainees registered:</b> ${studs.length}<br><b>Trainees present:</b> ${present == null ? '………' : present}<br><br><br><b>Date:</b> <span class="pvdate">${dateTxt}</span></div></div>
    <table class="pvtab"><tr><th>N°</th><th>Full name</th><th>Signature at the start</th><th>Signature at the end</th><th>Notes</th></tr>
    ${[...Array(rows)].map((_, i) => { const s = studs[i]; return `<tr><td class="c"><b>${i + 1}</b></td><td>${s ? esc(upper(s.name)) : ''}</td><td></td><td></td><td>${s && done && abs(s) ? 'Absent' : ''}</td></tr>`; }).join('')}</table>
    <div class="pvsign"><b>Trainer's signature:</b></div></div>`;
}

/* EFM (and CC) paper on the official caneva: header box + validation table */
function canevaHead(g, a, max) {
  const e = etabOf(g), d = a.plannedDate, efm = a.type === 'EFM';
  return `<div class="cvhead"><img src="icons/ofppt.png" alt="OFPPT" class="cvlogo"><div class="cvorg"><div class="ar" dir="rtl" lang="ar">مكتب التكوين المهني وإنعاش الشغل</div><i><b>Office de la Formation Professionnelle<br>et de la Promotion du Travail</b></i></div></div>
  <div class="cvdr"><b>Direction Régionale ${esc(drShort(e))}<br>${esc(upper(e.name))}</b></div>
  <div class="cvbox">${efm ? `End-of-Module Exam · Module « ${esc(g.moduleCode || '')} »` : `Continuous Assessment N°${pvNo(a) || ''} · Module « ${esc(g.moduleCode || '')} »`}<br>« ${esc(g.module || '')} »<br>Year: ${acYear(d).replace('-', '/')}</div>
  <table class="cvinfo"><tr><td><u>Group</u>: ${esc(g.code)}</td><td><u>Exam</u>: Theory</td></tr><tr><td><u>Level</u>: ${esc(nivShort(g))}</td><td><u>Marked out of</u>: /${fmtPts(max)}</td></tr><tr><td><u>Time</u>: ${efm ? '2 h' : '1 h'}</td><td><u>Date</u>: ${esc(fmtS(d) || '……………………')}</td></tr></table><hr class="cvhr">`;
}
function canevaValidation(a) {
  const t = DATA.trainer || {}, y = String(acYear(a.plannedDate)).slice(5);
  const sig = (ASSET && ASSET.signature) || ls.get('hub.sig');
  return `<table class="cvval"><tr><th>Trainer (author)</th><th>Head of establishment</th><th>EFM validation committee</th></tr><tr><td>Full name: ${esc(t.nom || '')}<br>Signature: ${sig ? `<img src="${sig}" alt="" class="cvsig">` : ''}</td><td class="c">Approved: YES - NO<br>Date: ……./………../${y}</td><td class="c">Approved: YES - NO<br>Date: ……./………../${y}</td></tr></table>`;
}
function vCaneva(g, a, v) {
  if (!a || !a.paper) return empty('Make the paper first (Tests).');
  const plan = a.paper.plan, max = OMR.maxOf(plan), teacher = v === 'key';
  const one = w => { let h = examHtml(g, a, w, teacher).replace(/^<div class="exam"><div class="exhead">[\s\S]*?<\/div><\/div>/, `<div class="exam caneva">${canevaHead(g, a, max)}<div class="cvver">Version ${w}${teacher ? ' · corrigé' : ''}</div>`).replace(/<table class="exinfo">[\s\S]*?<\/table>/, `<div class="cvname"><span>Nom et prénom : ………………………………………………</span><span>N° : ……</span></div><p class="extip">Answer on the answer sheet (fill the circle completely).</p>`);
    if (a.type === 'EFM') h = h.replace(/<div class="exfoot">/, canevaValidation(a) + '<div class="exfoot">'); return h; };
  return `<div class="noprint">${back(`#/tests/${g.id}/${a.type}`, 'Tests')}${head(`${esc(g.code)} · ${a.type} · official caneva`, teacher ? 'Keys (caneva)' : 'Version ' + v + ' (caneva)')}<div class="actions">${NATIVE ? '' : `<button class="primary" onclick="window.print()">${ic('printer')} Print / PDF</button>`}${['A', 'B', 'key'].map(w => `<a class="btn ${w === v ? 'on' : ''}" href="#/caneva/${g.id}/${a.type}/${w}">${w === 'key' ? 'Keys' : 'Version ' + w}</a>`).join('')}</div></div>
  ${teacher ? one('A') + one('B') : one(v)}`;
}
function officialCard(g, a) {
  return card(`${ic('file-text')} Official OFPPT models`, `<div class="actions"><a class="btn" href="#/pv/${g.id}/${a.type}">${ic('file-text')} Attendance sheet</a>${a.paper ? `<a class="btn" href="#/caneva/${g.id}/${a.type}/A">${ic('file-text')} Paper on the ${a.type === 'EFM' ? 'EFM' : 'official'} caneva</a>` : ''}</div><p class="sub">Same layout as the official OFPPT models, in English. The app's own versions are still there.</p>`);
}
