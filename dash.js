/* OFPPT Hub 3.8 — desktop dashboard (screens 1100 px and wider). Phones keep the stacked dashboard of views.js.
   Week strip · Today · Groups · Needs you column · quick actions · one clear card while there is no timetable. */
'use strict';
const WIDE_MQ = window.matchMedia('(min-width:1100px)');
const isWide = () => WIDE_MQ.matches;
WIDE_MQ.addEventListener('change', () => { if ((location.hash || '#/') === '#/' && typeof render === 'function') render(); });
let dashWeek = 0;

function dwWeekDays() {
  const now = new Date(), ws = weekStart(now); if (now.getDay() === 0) ws.setDate(ws.getDate() + 7);
  ws.setDate(ws.getDate() + dashWeek * 7);
  return [...Array(6)].map((_, i) => { const d = new Date(ws); d.setDate(d.getDate() + i); return d; });
}
function dwWeekStrip() {
  const days = dwWeekDays(), CS = clashSet(), t = today();
  let hours = 0; const cols = days.map(d => {
    const di = iso(d), ev = eventsOn(di).sort((a, b) => (a.time || a.s && a.s.plannedTime || '99').localeCompare(b.time || b.s && b.s.plannedTime || '99'));
    const hol = ev.find(e => e.kind === 'holiday');
    const blocks = ev.filter(e => e.kind !== 'holiday').map(e => {
      if (e.kind === 'session') {
        hours += +e.s.hours || 0; const tests = assessFor(e.g, e.s.n).map(a => a.type);
        const a = toMin(e.s.plannedTime), end = a == null ? '' : '–' + hhmm(a + Math.round((+e.s.hours || 2.5) * 60));
        return `<a class="dws ${e.s.doneDate ? 'done' : ''} ${CS.has(e.g.id + '/' + e.s.n) ? 'clash' : ''}" href="#/group/${e.g.id}/s/${e.s.n}" style="--c:${esc(e.g.color || '#1F7A80')}">
          <span class="dwt">${esc(e.s.plannedTime || '')}${esc(end)}</span><b>${esc(e.g.code)} · S${e.s.n}</b><span class="dwp">${isTeams(e.s) ? 'Teams' : esc(e.s.room || e.g.room || '')}${e.s.doneDate ? ' · done' : ''}</span>
          ${tests.length ? `<em class="dwx">${esc(tests.join(' + '))}</em>` : ''}${e.s.prep && e.s.draft && !e.s.doneDate ? '<em class="dwd">Draft</em>' : ''}</a>`;
      }
      if (e.kind === 'exam') return `<a class="dwe exam" href="#/tests/${e.g.id}">${esc(e.t)}</a>`;
      if (e.kind === 'deadline') return `<a class="dwe dl" href="#/admin">${ic('flag')} ${esc(e.t)}</a>`;
      return `<a class="dwe mine" href="#/edit/${e.kind}/${encodeURIComponent(e.id || '')}">${e.time ? esc(e.time) + ' · ' : ''}${esc(e.t)}</a>`;
    }).join('');
    return `<div class="dwc ${di === t ? 'now' : ''} ${di < t ? 'past' : ''}"><div class="dwh"><span>${d.toLocaleDateString('en-GB', { weekday: 'short' })}</span><b>${d.getDate()}</b>${hol ? `<i class="hol">${esc(hol.t)}</i>` : ''}</div>${blocks || `<a class="dwfree" href="#/add/event/${di}" aria-label="Add">+</a>`}</div>`;
  }).join('');
  const lbl = `${days[0].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} – ${days[5].toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`;
  return card(`${ic('calendar-week')} ${dashWeek === 0 ? 'This week' : dashWeek === 1 ? 'Next week' : 'Week'} <span class="dwl">${esc(lbl)} · ${Math.round(hours * 10) / 10} h of ${weekMax()} h</span>`,
    `<div class="dwk">${cols}</div>`,
    `<div class="seg dwnav"><button data-act="dwk" data-v="-1" aria-label="Previous week">${ic('chevron-left')}</button><button data-act="dwk" data-v="0">Today</button><button data-act="dwk" data-v="1" aria-label="Next week">${ic('chevron-right')}</button></div>`, 'dweek');
}
function dwReady(g, s) {
  const P = s.prep || {}, plan = (P.parts || []).length || (P.intro || []).length, st = roster(g).length;
  const pd = s.prepPack ? Object.keys(((g.prepSubs || {})[s.n]) || {}).length : null;
  const audio = ['listening', 'dialogue', 'reading'].filter(k => s[k]), aud = audio.length ? audio.every(k => s[k].audioFileId || s[k].voice === 'browser') : null;
  const chips = [[plan, 'Lesson plan'], [s.lessonUrl || s.lessonFileId, 'Slides'], [s.check, 'Objective check']];
  if (aud !== null) chips.push([aud, 'Audio']);
  if (s.picture || s.picPending) chips.push([!s.picPending, 'Picture']);
  return `${plan && !s.doneDate ? `<i class="${s.draft ? 'draft' : 'ok'}">${s.draft ? '✎ Draft' : '✓ Final'}</i>` : ''}${chips.map(([ok, l]) => `<i class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'} ${l}</i>`).join('')}${pd !== null ? `<i class="${pd >= st * 0.7 ? 'ok' : 'mid'}">Prep pack ${pd}/${st}</i>` : ''}`;
}
function dwToday(ctx) {
  const { t, focus } = ctx;
  const title = focus.length && focus[0].s.plannedDate === t ? 'Today' : focus.length ? `Next class · ${fmt(focus[0].s.plannedDate)}` : 'Next class';
  return card(`${ic('school')} ${title}`, focus.length ? focus.map(({ g, s }) => `<div class="dtd" style="--c:${esc(g.color || '#1F7A80')}">
      <div class="dtt"><b>${esc(s.plannedTime || '—')}</b><span>${esc(s.hours || 2.5)} h</span></div>
      <div class="dtm"><a href="#/group/${g.id}/s/${s.n}"><b>${esc(g.code)} · S${s.n} · ${esc(s.title)}</b></a>
        <span class="sub">${esc(placeOf(g, s)).replace(/^room/, 'Room')}${assessFor(g, s.n).length ? ' · ' + assessFor(g, s.n).map(a => a.type).join(' + ') : ''} · ${esc(s.plannedDate === t ? 'today' : rel(s.plannedDate))}</span>
        ${s.objective ? `<p class="dto">${esc(objShort ? objShort(s) : s.objective)}</p>` : ''}
        <span class="tready">${dwReady(g, s)}</span></div>
      <div class="dta">${lessonBtn(g, s, 'btn', 'Lesson')}<a class="btn primary" href="#/class/${g.id}/${s.n}">${ic('player-play')} Start</a></div></div>`).join('')
    : empty('No session planned yet.'), `<a class="link" href="#/planner">Planner ${ic('chevron-right')}</a>`, 'dtoday');
}
function dwGroups() {
  const G = visibleGroups(); if (!G.length) return '';
  return `<div class="dgr">${G.map(g => {
    const ar = attendanceRate(g), nt = g.assessments.filter(a => a.type !== 'Diagnostic' && !a.doneDate && a.plannedDate).sort((a, b) => a.plannedDate.localeCompare(b.plannedDate))[0];
    const ns = g.sessions.find(s => !s.doneDate && s.plannedDate), risk = atRisk(g).length;
    const lp = g.sessions.filter(s => s.doneDate && s.prepPack).slice(-1)[0], lpn = lp ? Object.keys(((g.prepSubs || {})[lp.n]) || {}).length : null;
    return `<a class="card dgc" href="#/group/${g.id}" style="--c:${esc(g.color || '#1F7A80')}"><div class="dgh"><b>${esc(g.code)}</b><span>${pct(g)}%</span></div><div class="sub">${esc((g.filiere || '').split(' (')[0])}</div>${progBar(pct(g))}
      <div class="dgs"><span>Attendance<b>${ar !== null ? ar + '%' : '—'}</b></span><span>Next<b>${ns ? esc(fmt(ns.plannedDate)) : '—'}</b></span><span>${nt ? esc(nt.type) : 'Test'}<b>${nt ? esc(fmt(nt.plannedDate)) : '—'}</b></span></div>
      <div class="dgf">${lpn !== null ? `<span>Prep pack S${lp.n}: ${lpn}/${roster(g).length}</span>` : ''}${risk ? `<span class="warn">${risk} trainee${risk > 1 ? 's' : ''} to watch</span>` : ''}</div></a>`;
  }).join('')}</div>`;
}
function dwActions(ctx) {
  const f = ctx.focus[0], mon = iso(dwWeekDays()[0]);
  const A = [
    f ? [`#/class/${f.g.id}/${f.s.n}`, 'player-play', 'Start class', 'primary'] : ['#/class', 'school', 'Live class', ''],
    [`#/fiches/week/${mon}`, 'printer', 'Lesson plans of the week', ''],
    ['#/messages', 'message', 'Messages', ''],
    ['#/classeur', 'folder', "Trainer's folder", ''],
    ['#/claude', 'sparkles', 'Ask Claude', '']];
  return `<div class="dqa">${A.map(([h, i, l, c]) => `<a class="btn ${c}" href="${h}" title="${esc(l)}" aria-label="${esc(l)}">${ic(i)} <span class="dql">${l}</span></a>`).join('')}<button class="headbtn" data-act="search" aria-label="Search (Ctrl+K)">${ic('search')}</button>${themeBtn()}</div>`;
}
function dwFolderStatus() {
  const T = DATA.trainer || {}, need = TI_FIELDS.filter(([k]) => k !== 'maxWeeklyHours'), filled = need.filter(([k]) => T[k]).length;
  const tr = (DATA.formationsAnnee || []).length + (DATA.perfectionnement || []).length;
  return card(`${ic('folder')} Trainer's pedagogical folder`, `<div class="row"><span class="pill ${filled === need.length ? 'done' : 'warn'}">${filled === need.length ? '✓' : '!'}</span><span class="t">Trainer identification: ${filled}/${need.length} fields</span><button data-act="tiopen">${ic('pencil')} Edit</button></div>
    <div class="row"><span class="pill ${tr ? 'done' : 'warn'}">${tr ? '✓' : '!'}</span><span class="t">Trainings recorded: ${tr}</span></div>
    <div class="actions"><a class="btn" href="#/classeur">${ic('eye')} Open the folder</a></div>`);
}
function vHomeWide(ctx) {
  const { name, alerts, focus, lh, att, bd, newBox } = ctx, G = visibleGroups();
  const hello = `<div class="dhead"><div class="hellobox">${ASSET.photo ? `<img class="me-photo" src="${ASSET.photo}" alt="">` : `<span class="me-photo ini">${esc((DATA.trainer.nom || 'Z G').split(' ').map(w => w[0]).slice(0, 2).join(''))}</span>`}<div><h1 class="hello">Welcome back, ${esc(name)}</h1><div class="sub">${esc(fmtLong(new Date()))}${etabs().length ? ' · ' + esc(curEtab().name || '') : ''}</div></div></div>${dwActions(ctx)}</div>`;
  if (!G.length) {
    return `${newBox}${hello}${etabBar()}<div class="dw"><div class="dwmain">
      ${card('', `<div class="dempty">${ic('calendar-week')}<div><h2>Waiting for the new timetable</h2><p>When the Guelmim timetable arrives, send it (a photo is fine) with the class lists. Claude creates the groups, plans every session, checks for clashes, prepares the Week 1 pack (S1 lessons, diagnostic tests, welcome messages) and fills your calendar.</p>
        <div class="actions"><button class="primary" data-act="ask" data-t="${esc('New timetable attached (photo or file): create the groups of the new establishment, plan the sessions and prepare week 1.')}">${ic('upload')} Send the timetable</button><a class="btn" href="#/week1">${ic('player-play')} Week 1 · all groups</a><a class="btn" href="#/library">${ic('book')} Course library (${(DATA.library || []).length})</a></div></div></div>`, '', 'dhero')}
      ${dwWeekStrip()}</div>
      <div class="dwside">${needsCard(alerts)}${dwFolderStatus()}</div></div>`;
  }
  return `${newBox}${hello}${etabBar()}${dwWeekStrip()}<div class="dw"><div class="dwmain">
    ${dwToday(ctx)}${dwGroups()}</div>
    <div class="dwside">${needsCard(alerts)}
    ${focus[0] ? card('Morning brief', `<div class="brief">${materials(focus[0].g, focus[0].s).map(m => { const k = `${focus[0].g.id}-${focus[0].s.n}-${m.k}`; return `<button class="chk ${bd[k] ? 'on' : ''}" data-act="brief" data-k="${esc(k)}"><span class="box">${ic('check')}</span>${esc(m.t)}</button>`; }).join('')}</div>`, tag(focus[0].g)) : ''}
    ${att !== null ? card('Last session', `<div class="dlast">${gauge(att, att + '%', 'attendance')}<div class="gstats"><span>${tag(lh.g)} S${lh.s.n}</span><span>Present <b>${roster(lh.g).length - (lh.s.absents || []).length}</b></span><span>Absent <b>${(lh.s.absents || []).length}</b></span><span>Late <b>${latesOf(lh.s).length}</b></span></div></div>`) : ''}
    </div></div>`;
}
