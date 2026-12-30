/* OFPPT Hub — groups last up to 16 weeks: week 1 pack (start) and "Close the module" + archive (end). */
'use strict';
const addMonths = (d, n) => { const x = parseD(d); x.setMonth(x.getMonth() + n); return iso(x); };

/* ---------- week 1 pack ---------- */
function welcomeMsg(g) {
  return `Hello ${g.code} 👋 Welcome to the English module!\n\n📘 Your English page (lessons, summaries, homework, marks):\n${CLASS_LINK}\n\n1️⃣ Sign in with your full name and your date of birth.\n2️⃣ Tap “Install” to put it on your phone.\n3️⃣ In “Me”, add your WhatsApp number.\n\n📅 Class: ${g.day || ''} ${g.time || ''}${g.room ? ' · room ' + g.room : ''}${g.waLink ? `\n\n💬 Class WhatsApp group: ${g.waLink}` : ''}\nSee you in class!\n${DATA.trainer.nom || ''}${waHandle() ? ' · WhatsApp ' + waHandle() : ''}`;
}
function week1Checks(g) {
  const studs = roster(g), s1 = g.sessions[0] || {}, dob = studs.filter(s => dobOf(s)).length;
  return [
    [studs.length > 0, `Class list: ${studs.length} trainees`, studs.length ? '' : `<button data-act="ask" data-g="${esc(g.id)}" data-t="${esc(g.code + ': class list attached (photo or file): create the trainees with their CEF')}">${ic('upload')} Send the class list</button>`],
    [studs.length && dob === studs.length, `Sign-in ready (date of birth from the CEF): ${dob}/${studs.length}`, ''],
    [!!s1.lessonFileId, `S1 lesson ready${s1.title ? ': ' + esc(s1.title) : ''}`, s1.lessonFileId ? '' : `<a class="btn" href="#/group/${g.id}/s/1">Open S1</a>`],
    [!!(s1.hw || s1.prep), 'S1 homework / prep pack ready', ''],
    [!!(g.rules && g.rules.length), `Class rules agreed together in S1${g.rules && g.rules.length ? ' (' + g.rules.length + ')' : ''}`, '<a class="btn" href="#rulesCard">Write them</a>'],
    [!!g.waLink, 'Class WhatsApp group link saved (step 3)', ''],
    ...(g.assessments.some(x => x.speakGrid) ? [(() => { const a = g.assessments.find(x => x.speakGrid), k = markKey(a.type), n = roster(g).filter(s => ((g.marks || {})[s.id] || {})[k + 'Topic']).length; return [roster(g).length && n === roster(g).length, `Presentation topics drawn (${a.type} oral): ${n}/${roster(g).length}`, `<a class="btn" href="#/tests/${g.id}/${a.type}">Topics and draw</a>`]; })()] : []),
    [!!g.sessions.length && g.sessions.every(s => s.plannedDate), `${g.sessions.length} sessions planned`, ''],
    [g.assessments.some(a => a.type === 'Diagnostic' && (a.doneDate || roster(g).some(s => ((g.marks || {})[s.id] || {}).diag != null))), 'Diagnostic test done (S1)', ''],
  ];
}
function vWeek1(g) {
  const qr = DATA.studentQr;
  return `${back('#/group/' + g.id, g.code)}${head(`${esc(g.code)} · everything for the first session`, 'Week 1 pack')}
  ${card('Ready?', week1Checks(g).map(([ok, t, act]) => `<div class="row"><span class="pill ${ok ? 'done' : 'warn'}">${ok ? '✓' : '!'}</span><span class="t">${t}</span>${act}</div>`).join(''))}
  <div class="cards2">
  ${card('1 · Show it on the projector', `<p class="sub">Trainees scan with their phone camera, or type the short link.</p>${qr ? `<div class="qrmini" style="width:200px;height:200px">${qr.svg}</div>` : ''}<p><b>${esc(CLASS_LINK.replace('https://', ''))}</b></p><div class="actions"><a class="btn primary" href="#/qr">${ic('printer')} QR poster</a></div>`)}
  ${card('2 · In class (5 minutes)', `<ol class="acts"><li>Everyone opens the page and signs in (full name + date of birth).</li><li>“Install” to put it on the phone.</li><li>Me › add the WhatsApp number.</li><li>Message your WhatsApp ${esc(waHandle() || 'username')} once (so they have it).</li><li>Join the class WhatsApp group (your invite link or QR).</li></ol><p class="sub">The Trainee page card shows who signed in and who added a number.</p>`)}
  </div>
  ${waLinkCard(g)}
  ${rulesCard(g)}
  ${card('3 · Welcome message (WhatsApp)', `<textarea id="w1msg" rows="11">${esc(welcomeMsg(g))}</textarea><div class="actions"><button class="primary" data-act="copy" data-id="w1msg">${ic('copy')} Copy</button><button data-act="wa" data-id="w1msg">${ic('brand-whatsapp')} WhatsApp</button></div>`)}
  ${card('4 · Group picture', `<canvas id="gpic" width="640" height="640" style="width:180px;height:180px;border-radius:50%"></canvas><div class="actions"><button data-act="gpicdl" data-g="${esc(g.id)}">${ic('download')} Download</button><label class="inl"><input type="checkbox" id="gpicCode" checked> With ${esc(g.code)}</label></div>`)}`;
}
function drawGroupPic(g) {
  const c = $('#gpic'); if (!c) return; const x = c.getContext('2d'), withCode = ($('#gpicCode') || {}).checked !== false, col = g.color || '#1F7A80';
  const gr = x.createRadialGradient(190, 160, 40, 320, 320, 520); gr.addColorStop(0, col); gr.addColorStop(1, '#0b2b33'); x.fillStyle = gr; x.fillRect(0, 0, 640, 640);
  const draw = img => {
    x.fillStyle = '#fff'; const w = 190, h = 92; x.beginPath(); x.roundRect(320 - w / 2, 92, w, h, 20); x.fill(); if (img) x.drawImage(img, 320 - 76, 100, 152, 76);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `900 ${withCode ? (g.code.length > 6 ? 96 : 116) : 108}px Inter, system-ui, sans-serif`; x.fillText(withCode ? g.code : 'English', 320, withCode ? 330 : 320);
    x.fillStyle = '#F08A3E'; x.beginPath(); x.roundRect(170, withCode ? 362 : 352, 300, 66, 33); x.fill(); x.fillStyle = '#fff'; x.font = '800 38px Inter, system-ui, sans-serif'; x.fillText(withCode ? 'English' : 'Class', 320, withCode ? 408 : 398);
    const sur = (DATA.trainer.nom || '').split(' ')[0] || ''; x.font = '600 24px Inter, system-ui, sans-serif'; x.globalAlpha = .9; x.fillText(`${(g.filiere || '').split(' (')[0].split(' option ')[0].slice(0, 34)}${sur ? ' · Mr ' + sur.charAt(0) + sur.slice(1).toLowerCase() : ''}`, 320, withCode ? 468 : 458); x.globalAlpha = 1;
  };
  const img = new Image(); img.onload = () => draw(img); img.onerror = () => draw(null); img.src = 'icons/ofppt.png';
}

/* ---------- close the module ---------- */
function closeChecks(g) {
  const studs = roster(g), M = g.marks || {}, done = g.sessions.filter(s => s.doneDate).length, out = [];
  out.push([done === g.sessions.length, `Sessions done: ${done}/${g.sessions.length}`, done === g.sessions.length ? '' : `<a class="btn" href="#/group/${g.id}">Open the group</a>`]);
  for (const a of g.assessments.filter(a => a.type !== 'Diagnostic')) {
    const k = markKey(a.type), miss = studs.filter(s => (M[s.id] || {})[k] == null && !(M[s.id] || {})[k + 'Abs']).length;
    out.push([!miss, `${a.type}: ${studs.length - miss}/${studs.length} marks`, miss ? `<a class="btn" href="#/grading/${g.id}/${a.type}">Grade</a>` : '']);
    out.push([!!a.published || !studs.some(s => (M[s.id] || {})[k] != null), `${a.type}: marks ${a.published ? 'published' : 'not published'} on the trainee page`, a.published ? '' : `<button data-act="tpub" data-g="${esc(g.id)}" data-t="${a.type}">Publish</button>`]);
  }
  const open = g.sessions.filter(s => s.hw && s.hw.open !== false).length;
  out.push([!open, `Homework still open: ${open}`, open ? `<button data-act="hwcloseall" data-g="${esc(g.id)}">Close all</button>` : '']);
  const q = (g.questions || []).filter(x => !x.answer).length; out.push([!q, `Trainee questions without answer: ${q}`, q ? '<a class="btn" href="#/questions">Answer</a>' : '']);
  return out;
}
function goodbyeMsg(g) { return `Hello ${g.code} 👋\n\nOur English module is finished. Thank you for your work and your energy! 🎓\nYour marks are on your English page: ${CLASS_LINK}\nYou can still open your lesson summaries for revision for 30 days.\n\nGood luck for the rest of your training!\n${DATA.trainer.nom || ''}${waHandle() ? ' · WhatsApp ' + waHandle() : ''}`; }
function vClose(g) {
  const ch = closeChecks(g), ok = ch.every(c => c[0]), efm = g.assessments.find(a => a.type === 'EFM');
  if (g.archived) return `${back('#/groups', 'Groups')}${head(esc(g.code), 'Module closed')}${card('Archived', `<p>Closed on ${esc(fmt(g.archived))}. Trainees can open their page (read only) until ${esc(fmt(g.archiveUntil))}.</p><div class="actions"><button data-act="unarchive" data-g="${esc(g.id)}">${ic('refresh')} Bring it back</button></div>`)}`;
  return `${back('#/group/' + g.id, g.code)}${head(`${esc(g.code)} · end of the module`, 'Close the module')}
  ${card('1 · Check', ch.map(([o, t, a]) => `<div class="row"><span class="pill ${o ? 'done' : 'warn'}">${o ? '✓' : '!'}</span><span class="t">${t}</span>${a}</div>`).join(''))}
  ${card('2 · Documents (signed)', `<div class="actions"><a class="btn primary" href="#/report/module/${g.id}">${ic('file-text')} End-of-module report</a>${efm ? `<a class="btn" href="#/report/analysis/${g.id}/EFM">${ic('chart-line')} EFM analysis</a>` : ''}<a class="btn" href="#/cards/${g.id}">${ic('file-text')} Report cards</a><a class="btn" href="#/appr/${g.id}">${ic('pencil')} Trainer comments</a><a class="btn" href="#/cert/${g.id}">${ic('certificate')} Certificate</a><a class="btn" href="#/exports">${ic('table')} Excel</a></div>
    <div class="actions"><button data-act="ask" data-g="${esc(g.id)}" data-t="${esc(`${g.code}: end of module — make the PDFs of the end-of-module report, the EFM analysis and the report cards from the app`)}">${ic('pdf')} All the PDFs from Claude</button></div>`)}
  ${card('3 · Goodbye message', `<textarea id="byemsg" rows="9">${esc(goodbyeMsg(g))}</textarea><div class="actions"><button class="primary" data-act="copy" data-id="byemsg">${ic('copy')} Copy</button><button data-act="wa" data-id="byemsg">${ic('brand-whatsapp')} WhatsApp</button></div><p class="sub">After sending it, delete the WhatsApp group or broadcast list of ${esc(g.code)} when you like.</p>`)}
  ${card('4 · Improve the course for the next group', `<p class="sub">See what worked (trainee feedback, homework, tests), write your notes; the course is saved to the library when you archive.</p><div class="actions"><a class="btn" href="#/review/${g.id}">${ic('chart-line')} Module review</a></div>`)}
  ${card('5 · Archive', `<p>The group leaves the dashboard, planner, alerts and reminders. Everything is kept (search, inspection pack, exports, Copy the course). Trainees keep their page in read only for 30 days.</p>${ok ? '' : '<p class="sub">Some checks are not green: you can still archive.</p>'}<div class="actions"><button class="primary" data-act="archive" data-g="${esc(g.id)}">${ic('archive')} Close the module and archive ${esc(g.code)}</button></div>`)}`;
}
function archivedCard() {
  const A = DATA.groups.filter(g => g.archived), Z = DATA.archives || []; if (!A.length && !Z.length) return '';
  return card(`Archived groups (${A.length + Z.length})`, Z.map(z => `<div class="row arow"><span class="tag" style="--c:${esc(z.color || '#1F7A80')}">${esc(z.code)}</span><span class="t"><b>${esc(z.filiere || '')}</b><span class="muted">${esc(fmt(z.from))} – ${esc(fmt(z.to))} · ${z.students || 0} trainees · in Drive</span></span><a class="btn" href="https://drive.google.com/file/d/${esc(z.fileId)}/view" target="_blank" rel="noopener">${ic('link')} File</a><button data-act="ask" data-t="${esc(`Bring back the archived group ${z.code} from Drive (file ${z.fileId}) into the app`)}">${ic('refresh')} Bring it back</button></div>`).join('') + A.map(g => `<div class="row arow"><span class="tag" style="--c:${esc(g.color)}">${esc(g.code)}</span><span class="t"><b>${esc(g.filiere || '')}</b><span class="muted">closed ${esc(fmt(g.archived))} · ${roster(g).length} trainees</span></span><a class="btn" href="#/group/${g.id}">Open</a><a class="btn" href="#/copycourse/${g.id}">${ic('copy-plus')} Copy the course</a></div>`).join(''));
}
function moduleCard(g) {
  if (g.archived) return card(`${ic('archive')} Module closed`, `<p class="sub">Closed on ${esc(fmt(g.archived))} · trainee page read only until ${esc(fmt(g.archiveUntil))}.</p><div class="actions"><a class="btn" href="#/close/${g.id}">Details</a><a class="btn" href="#/review/${g.id}">${ic('chart-line')} Module review</a></div>`);
  const done = g.sessions.filter(s => s.doneDate).length, start = done <= 1, end = done >= g.sessions.length - 1;
  return card(start ? `${ic('flag')} Start of the module` : end ? `${ic('flag')} End of the module` : 'Module', `<div class="actions"><a class="btn ${start ? 'primary' : ''}" href="#/week1/${g.id}">${ic('qrcode')} Week 1 pack</a><a class="btn ${end ? 'primary' : ''}" href="#/close/${g.id}">${ic('archive')} Close the module</a>${done >= 4 ? `<a class="btn" href="#/review/${g.id}">${ic('chart-line')} Module review</a>` : ''}</div>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act, g = b.dataset.g && groupById(b.dataset.g); if (!g) return;
  if (act === 'hwcloseall') { g.sessions.filter(s => s.hw && s.hw.open !== false).forEach(s => queue({ type: 'merge', path: ['groups', { id: g.id }, 'sessions', { n: s.n }, 'hw'], value: { open: false } })); return toast('Homework closed'); }
  if (act === 'archive') { if (!confirm(`Close the module and archive ${g.code}?`)) return; saveToLibrary(g); saveAlumni(g); queue({ type: 'merge', path: ['groups', { id: g.id }], value: { archived: today(), archiveUntil: addDays(today(), 30) } }); toast(`${g.code} archived · course saved to the library`); location.hash = '#/groups'; return; }
  if (act === 'unarchive') { queue({ type: 'merge', path: ['groups', { id: g.id }], value: { archived: null, archiveUntil: null } }); toast(`${g.code} is back`); return; }
  if (act === 'gpicdl') { const c = $('#gpic'); c.toBlob(bl => { const n = `${g.code} WhatsApp group.png`; if (NATIVE && window.HubNative) { const r = new FileReader(); r.onload = () => window.HubNative.shareFile(n, 'image/png', String(r.result).split(',')[1]); r.readAsDataURL(bl); return; } const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = n; document.body.appendChild(a); a.click(); a.remove(); }, 'image/png'); }
});
document.addEventListener('change', e => { if (e.target.id === 'gpicCode') { const m = location.hash.match(/^#\/week1\/([^/]+)/); if (m) drawGroupPic(groupById(m[1])); } });

/* class rules agreed with the trainees in S1 + team roles (cooperative learning) */
const TEAM_ROLES = [['Leader', 'keeps the team working and makes sure everyone speaks'], ['Secretary', 'writes the team’s answers'], ['Timekeeper', 'watches the timer, warns at 1 minute'], ['Spokesperson', 'gives the team’s answers to the class']];
function rulesCard(g) {
  return `<div id="rulesCard">${card(`${ic('list-check')} Class rules and team roles`, `<p class="sub">In S1 the trainees suggest the rules and the class agrees on 5–7 of them. Type them here (one per line): they appear on the trainee page and in the Live class.</p>
    <textarea id="rulesTxt" rows="6" placeholder="We arrive on time.\nWe speak English in team work.\nPhones only for class activities.">${esc((g.rules || []).join('\n'))}</textarea>
    <div class="actions"><button class="primary" data-act="rulessave" data-g="${esc(g.id)}">${ic('check')} Save the rules</button></div>
    <p class="sub"><b>Team roles</b> (teams of 4, roles change every session): ${TEAM_ROLES.map(([r, d]) => `<b>${r}</b> – ${d}`).join(' · ')}.</p>`)}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="rulessave"]'); if (!b) return;
  const rules = ($('#rulesTxt').value || '').split('\n').map(x => x.trim()).filter(Boolean).slice(0, 12);
  queue({ type: 'merge', path: ['groups', { id: b.dataset.g }], value: { rules } }); toast('Class rules saved');
});

/* Alumni index: when a module closes, each trainee's record is kept by CEF, so a returning trainee (year 2 or 3) is recognised in a new group. */
function alumniRec(g, s) { const k = (g.marks || {})[s.id] || {}, cc = [k.cc1, k.cc2].filter(v => v != null && v !== ''), ca = cc.length ? cc.reduce((a, b) => a + +b, 0) / cc.length : null, ef = k.efm != null && k.efm !== '' ? +k.efm : null;
  return { group: g.code, filiere: g.filiere || '', niveau: g.niveau || '', module: g.module || '', year: g.annee || '', end: today(), level: k.level || '', avg: ca != null && ef != null ? Math.round((ca + ef / 2) / 2 * 100) / 100 : null, absences: absCount(g, s.id), comment: ((g.comments || {})[s.id]) || '' }; }
function saveAlumni(g) {
  for (const s of roster(g).filter(x => x.cef && !x.demo)) queue({ type: 'upsert', path: ['alumni'], match: { cef: s.cef }, value: { cef: s.cef, name: s.name, records: ((DATA.alumni || []).find(a => a.cef === s.cef) || { records: [] }).records.filter(r => r.group !== g.code).concat([alumniRec(g, s)]) } });
}
function alumniCard(g, s) {
  const a = s.cef && (DATA.alumni || []).find(x => x.cef === s.cef), past = a ? a.records.filter(r => r.group !== g.code) : [];
  const live = s.cef ? (DATA.groups || []).filter(x => x.id !== g.id && (x.students || []).some(y => y.cef === s.cef)).map(x => ({ group: x.code, module: x.module, year: x.annee || '', open: !x.archived })) : [];
  if (!past.length && !live.length) return '';
  return card(`${ic('school')} Earlier modules with me`, `${past.map(r => `<div class="kvrow"><span>${esc(r.group)} · ${esc(r.module)}${r.year ? ' · ' + esc(r.year) : ''}</span><b>${r.avg != null ? r.avg + '/20' : '—'}${r.level ? ' · ' + esc(r.level) : ''} · ${r.absences} abs.</b></div>${r.comment ? `<div class="sub">${esc(r.comment)}</div>` : ''}`).join('')}${live.filter(x => !past.some(r => r.group === x.group)).map(x => `<div class="kvrow"><span>${esc(x.group)} · ${esc(x.module)}</span><b>${x.open ? 'this year' : 'archived'}</b></div>`).join('')}<p class="sub">Same CEF. Build on what they already did.</p>`);
}

/* 3.8 — week 1 for every new group at once (many groups start together in Guelmim) */
const W1_COLS = ['Class list', 'Sign-in', 'S1 lesson', 'S1 prep', 'Rules', 'WhatsApp', 'Topics', 'Planned', 'Diagnostic'];
const newGroups = () => liveGroups().filter(g => !g.sessions.some(s => s.doneDate) || g.sessions.filter(s => s.doneDate).length <= 1 && daysTo(g.sessions.find(s => s.doneDate).doneDate) > -10);
function vWeek1All() {
  const G = newGroups();
  if (!G.length) return `${back('#/groups', 'Groups')}${head('Everything for the first sessions', 'Week 1 · all groups')}${empty('No new group yet. When the timetable arrives, send it with the class lists: Claude creates the groups, the S1 lessons and the diagnostic tests, and they appear here.')}`;
  const rows = G.map(g => { const C = week1Checks(g); const idx = [0, 1, 2, 3, 4, 5, C.length === 9 ? 6 : -1, C.length - 2, C.length - 1]; return { g, C, idx, n: C.filter(c => c[0]).length }; });
  const total = rows.reduce((a, r) => a + r.C.length, 0), ok = rows.reduce((a, r) => a + r.n, 0);
  const s1 = g => g.sessions[0] || {};
  return `${back('#/groups', 'Groups')}${head(`${G.length} new group${G.length > 1 ? 's' : ''} · ${ok}/${total} ready`, 'Week 1 · all groups')}
  ${card('Ready?', `<div class="w1tbl"><table><thead><tr><th>Group</th><th>S1</th>${W1_COLS.map(c => `<th>${c}</th>`).join('')}<th></th></tr></thead><tbody>${rows.map(r => `<tr><td>${tag(r.g)}</td><td class="sub">${esc(fmt(s1(r.g).plannedDate))}${s1(r.g).plannedTime ? ' · ' + esc(s1(r.g).plannedTime) : ''}</td>${r.idx.map(i => i < 0 || !r.C[i] ? '<td class="na">—</td>' : `<td title="${esc(r.C[i][1].replace(/<[^>]+>/g, ''))}"><span class="pill ${r.C[i][0] ? 'done' : 'warn'}">${r.C[i][0] ? '✓' : '!'}</span></td>`).join('')}<td><a class="btn" href="#/week1/${r.g.id}">Open</a></td></tr>`).join('')}</tbody></table></div>
    <p class="sub">Hover a mark for details. “Open” shows the full Week 1 pack of that group (QR, steps, group picture).</p>`)}
  <div class="cards2">
  ${card('1 · One QR code for every group', `<p class="sub">The same trainee page and link for all groups: each trainee signs in with name and date of birth and lands in their own group.</p><p><b>${esc(CLASS_LINK.replace('https://', ''))}</b></p><div class="actions"><a class="btn primary" href="#/qr">${ic('printer')} Print the QR poster</a></div>`)}
  ${card('2 · Missing pieces', (() => { const miss = rows.flatMap(r => r.C.filter(c => !c[0]).map(c => ({ g: r.g, t: c[1].replace(/<[^>]+>/g, '') }))); return miss.length ? miss.slice(0, 14).map(m => `<div class="row"><span>${tag(m.g)}</span><span class="t">${esc(m.t)}</span></div>`).join('') + (miss.length > 14 ? `<p class="sub">+ ${miss.length - 14} more</p>` : '') + `<div class="actions"><button data-act="ask" data-t="${esc('Week 1: prepare what is missing for the new groups (' + G.map(g => g.code).join(', ') + '): class lists, S1 lessons and prep packs, diagnostic tests, planning.')}">${ic('sparkles')} Ask Claude to prepare the missing pieces</button></div>` : empty('Everything is ready. 👌'); })())}
  </div>
  ${card('3 · Welcome messages (one per group)', G.map(g => `<details class="w1msg"><summary>${tag(g)} welcome message</summary><textarea id="w1m-${esc(g.id)}" rows="9">${esc(welcomeMsg(g))}</textarea><div class="actions"><button data-act="copy" data-id="w1m-${esc(g.id)}">${ic('copy')} Copy</button><button data-act="wa" data-id="w1m-${esc(g.id)}">${ic('brand-whatsapp')} WhatsApp</button></div></details>`).join(''))}`;
}
