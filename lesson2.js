/* OFPPT Hub — lesson model (Dec 2026): flipped prep pack, objective check, video, model dialogue and reading audio.
   Data on the session: prepPack {title, words[{w,fr,ex}], sheet{title,rule,examples[]}, video?, items[]} (done before the session = homework),
   check {pass:{min,of}, items[], open} (checks the ONE session objective), video {url,start,end,title,qs[{q,a}]},
   dialogue / reading {title, speakers, direction, lines | text, audioFileId} (audio made by the sync script). */
'use strict';
const subsOf = (g, key, n) => ((g[key] || {})[n]) || {};
function prepCard(g, s) {
  const P = s.prepPack; if (!P) return '';
  const subs = subsOf(g, 'prepSubs', s.n), st = roster(g), done = st.filter(x => subs[x.id]), avgp = done.length ? Math.round(done.reduce((a, x) => a + (subs[x.id].max ? subs[x.id].score / subs[x.id].max : 0), 0) / done.length * 100) : null;
  return card(`${ic('book')} Prep pack (flipped class)`, `<p class="sub">Opens on the trainee page after the previous session; trainees do it before S${s.n}. It replaces the homework of the previous session.</p>
    <div class="row2"><span>${(P.words || []).length} words${P.sheet ? ' · sheet: ' + esc(P.sheet.title || '') : ''}${P.video ? ' · video' : ''} · ${(P.items || []).length} questions</span><b>${done.length}/${st.length} done${avgp != null ? ' · ' + avgp + '%' : ''}</b></div>
    ${st.length && done.length < st.length ? `<p class="sub">Not done yet: ${st.filter(x => !subs[x.id]).map(x => esc(shortName(x))).join(', ')}</p>` : ''}
    ${done.length ? `<p class="sub">Weakest questions: ${weakItems(P, done.map(x => subs[x.id])).map(w => `Q${w.i + 1} (${w.p}%)`).join(', ') || '—'} — start the Recall with them.</p>` : ''}`);
}
function weakItems(H, subs) {
  return (H.items || []).map((it, i) => { const ok = subs.map(z => z.marks && z.marks[i]).map(m => Array.isArray(m) ? (m.length ? m.reduce((a, b) => a + b, 0) / m.length : null) : m).filter(v => v != null); return { i, p: ok.length ? Math.round(ok.reduce((a, b) => a + b, 0) / ok.length * 100) : null }; }).filter(x => x.p != null && x.p < 60).sort((a, b) => a.p - b.p).slice(0, 3);
}
function checkStats(g, s) {
  const subs = subsOf(g, 'checkSubs', s.n), present = roster(g).filter(x => !(s.absents || []).includes(x.id)), done = present.filter(x => subs[x.id]), ok = done.filter(x => subs[x.id].pass);
  return { subs, present, done, ok, pct: done.length ? Math.round(ok.length / done.length * 100) : null };
}
function checkCard(g, s) {
  const C = s.check;
  if (!C) return card(`${ic('zoom-check')} Objective check`, `<p class="sub">Checks the session objective at the end of the session, on the trainees' phones (one short task + a few questions, with a success level). Claude writes it with the lesson.</p>`);
  const S = checkStats(g, s), dayOk = s.plannedDate === today() || s.doneDate === today();
  return card(`${ic('zoom-check')} Objective check`, `<p><b>${esc(objFull(s))}</b></p><p class="sub">Reached with at least ${C.pass ? C.pass.min + ' / ' + C.pass.of : '80 %'} · ${(C.items || []).length} task(s) on the phones. ${C.open === true ? '<span class="pill done">open now</span>' : dayOk ? '<span class="pill warn">open today on the trainee page</span>' : ''}</p>
    <div class="row2"><span>Sent</span><b>${S.done.length}/${S.present.length}</b></div><div class="row2"><span>Objective reached</span><b>${S.ok.length}/${S.done.length}${S.pct != null ? ' · ' + S.pct + '%' : ''}</b></div>
    ${S.done.length > S.ok.length ? `<p class="sub">Not yet: ${S.done.filter(x => !S.subs[x.id].pass).map(x => esc(shortName(x))).join(', ')} — they get a short catch-up with the next prep pack.</p>` : ''}
    <div class="actions"><button class="${C.open === true ? '' : 'primary'}" data-act="chkopen" data-g="${esc(g.id)}" data-n="${s.n}" data-v="${C.open === true ? 0 : 1}">${C.open === true ? 'Close it' : ic('player-play') + ' Open it on the phones now'}</button>${S.done.length ? `<button data-act="copytxt" data-v="${esc(`Objective check: ${S.ok.length}/${S.done.length} reached the objective`)}">${ic('copy')} Line for the report</button>` : ''}</div>`);
}
function videoCard(g, s) {
  const V = s.video; if (!V || !V.url) return '';
  const id = (String(V.url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/) || [])[1];
  return card(`${ic('player-play')} Video`, `${id ? `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0${V.start ? '&start=' + V.start : ''}${V.end ? '&end=' + V.end : ''}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>` : `<a class="btn" href="${esc(V.url)}" target="_blank" rel="noopener">${ic('player-play')} Open the video</a>`}
    <p class="sub">${esc(V.title || '')}${V.start || V.end ? ` · ${Math.floor((V.start || 0) / 60)}:${String((V.start || 0) % 60).padStart(2, '0')}–${V.end ? Math.floor(V.end / 60) + ':' + String(V.end % 60).padStart(2, '0') : 'end'}` : ''}</p>
    ${(V.qs || []).length ? `<ol class="small">${V.qs.map(q => `<li>${esc(q.q)} <span class="muted">— ${esc(q.a || '')}</span></li>`).join('')}</ol>` : ''}`);
}
function audioState(A) { return !A ? '' : A.audioFileId ? `<span class="pill done">audio ready${A.secs ? ' · ' + Math.floor(A.secs / 60) + ':' + String(A.secs % 60).padStart(2, '0') : ''}</span>` : A.audioError ? `<span class="pill late">${esc(A.audioError)}</span>` : A.voice === 'browser' ? '<span class="pill">computer voice</span>' : '<span class="pill warn">audio coming</span>'; }
function mediaCard(g, s) {
  const D = s.dialogue, R = s.reading; if (!D && !R) return '';
  return card(`${ic('headphones')} Model dialogue and reading`, `${D ? `<div class="row2"><span><b>Dialogue:</b> ${esc(D.title || '')} · ${(D.lines || []).length} lines</span>${audioState(D)}</div>${D.audioFileId ? `<audio controls preload="none" src="${audioUrl(D.audioFileId)}" style="width:100%" id="dau${s.n}"></audio><div class="seg small"><button data-act="arate" data-id="dau${s.n}" data-v="0.75">Slower</button><button data-act="arate" data-id="dau${s.n}" data-v="1" class="on">Normal</button></div>` : ''}<div class="actions"><button data-act="dlgplay" data-g="${esc(g.id)}" data-n="${s.n}" data-v="repeat">🔁 Repeat after each line</button>${[...new Set((D.lines || []).map(l => l[0]))].map(r => `<button data-act="dlgplay" data-g="${esc(g.id)}" data-n="${s.n}" data-v="${esc(r)}">🎭 Class is ${esc(r)}</button>`).join('')}</div>` : ''}
    ${R ? `<div class="row2" style="margin-top:8px"><span><b>Reading:</b> ${esc(R.title || '')}</span>${audioState(R)}</div>${R.audioFileId ? `<audio controls preload="none" src="${audioUrl(R.audioFileId)}" style="width:100%" id="rau${s.n}"></audio><div class="seg small"><button data-act="arate" data-id="rau${s.n}" data-v="0.75">Slower</button><button data-act="arate" data-id="rau${s.n}" data-v="1" class="on">Normal</button></div>` : ''}` : ''}
    <div class="actions">${D && !D.audioFileId ? `<button data-act="ttsnow" data-g="${esc(g.id)}" data-n="${s.n}" data-kind="dialogue">Make the dialogue audio now</button>` : ''}${R && !R.audioFileId ? `<button data-act="ttsnow" data-g="${esc(g.id)}" data-n="${s.n}" data-kind="reading">Make the reading audio now</button>` : ''}</div>
    <p class="sub">Line-by-line practice uses the computer's voice; the full audio is made by Gemini (listening first, then dialogues, then readings — about 4 a day).</p>`);
}
let DLG2 = null;
function sayP2(text, rate) { return new Promise(ok => { try { const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = rate || 0.9; u.onend = ok; u.onerror = ok; speechSynthesis.speak(u); } catch { ok(); } }); }
async function dialoguePlay(s, mode) { const L = (s.dialogue || {}).lines || [], id = DLG2 = Date.now(); speechSynthesis.cancel();
  for (let i = 0; i < L.length && DLG2 === id; i++) { const [who, txt] = L[i], gap = 900 + txt.split(' ').length * 420; toast(`${who}: ${txt}`); if (mode === 'repeat') { await sayP2(txt); await new Promise(r => setTimeout(r, gap)); } else if (who === mode) await new Promise(r => setTimeout(r, gap + 600)); else await sayP2(txt); } }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act; if (!['chkopen', 'dlgplay'].includes(act)) return;
  const g = groupById(b.dataset.g), s = g && g.sessions.find(x => x.n === +b.dataset.n); if (!s) return;
  if (act === 'chkopen') { queue({ type: 'merge', path: ['groups', { id: g.id }, 'sessions', { n: s.n }, 'check'], value: { open: b.dataset.v === '1' ? true : null } }); return toast(b.dataset.v === '1' ? 'Open on the trainee page (they tap “Refresh”)' : 'Closed'); }
  if (act === 'dlgplay') return dialoguePlay(s, b.dataset.v);
});
