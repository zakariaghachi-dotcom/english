/* OFPPT Hub — Edit mode: Zakaria corrects any marked text in place (documents, lesson plans, session and group texts).
   Each change is saved into the real data field (so every document uses it) and logged in DATA.userEdits
   [{id, at, where, path, before, after}] so Claude sees what he changed and never overwrites it. */
'use strict';
let EDITING = false; try { EDITING = sessionStorage.getItem('hub.editmode') === '1'; } catch { }
// attribute builders used by the views
const edAttr = (path, o = {}) => ` data-ed='${esc(JSON.stringify(path))}'${o.lines ? ' data-lines' : ''}${o.obj ? ` data-obj="${o.obj}"` : ''}${o.num ? ' data-num' : ''} data-where="${esc(o.where || '')}"`;
const edpAttr = (g, s, sec, i, f) => ` data-edp='${esc(JSON.stringify({ g: g.id, n: s.n, sec, i, f }))}' data-where="${esc(g.code + ' S' + s.n + ' lesson plan')}"`;
function edLog(where, path, before, after) {
  const id = 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  queue({ type: 'upsert', path: ['userEdits'], match: { id }, value: { id, at: new Date().toISOString(), where, path: JSON.stringify(path), before: String(before).slice(0, 600), after: String(after).slice(0, 600) } });
}
const edText = el => el.innerText.replace(/\u00a0/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
function edSave(el) {
  const now = edText(el), was = el.dataset.orig ?? ''; if (now === was) return;
  const y = scrollY, where = el.dataset.where || '';
  if (el.dataset.edp) {
    const k = JSON.parse(el.dataset.edp), g = groupById(k.g), s = g && g.sessions.find(x => x.n === k.n); if (!s || !s.prep) return;
    const P = JSON.parse(JSON.stringify(prepRows(s.prep))), row = k.sec === 'project' ? null : (P[k.sec] || [])[k.i]; if (k.sec !== 'project' && !row) return;
    if (k.sec === 'project') P.project = now;
    else if (k.f === 'text') row.text = now.split(/\n+/).map(x => x.trim()).filter(Boolean);
    else if (k.f === 'minutes') row.minutes = parseInt(now, 10) || 0;
    else if (k.f === 'strat') row.strategies = now.split(/\n+/).map(x => x.trim()).filter(Boolean).map(x => { const [m, ...r] = x.split(':'); return { m: m.trim(), note: r.join(':').trim() }; });
    else row[k.f] = now;
    const path = ['groups', { id: g.id }, 'sessions', { n: s.n }, 'prep'];
    queue({ type: 'set', path, value: P }); edLog(where, path.concat([k.sec, k.i, k.f]), was, now);
  } else {
    const path = JSON.parse(el.dataset.ed); let v = now;
    if ('lines' in el.dataset) v = now.split(/\n+/).map(x => x.replace(/^\s*[-•]\s*/, '').trim()).filter(Boolean);
    if ('num' in el.dataset) v = parseFloat(now.replace(',', '.')) || 0;
    if (el.dataset.obj === 'short') v = now ? 'The trainees will be able to ' + now.charAt(0).toLowerCase() + now.slice(1) : '';
    queue({ type: 'set', path, value: v }); edLog(where, path, was, now);
  }
  requestAnimationFrame(() => scrollTo(0, y)); toast('Saved · Claude will keep your wording');
}
function edArm() {
  document.body.classList.toggle('editing', EDITING);
  document.querySelectorAll('[data-ed],[data-edp]').forEach(el => {
    if (EDITING) { if (el.getAttribute('contenteditable') !== 'true') { el.setAttribute('contenteditable', 'true'); el.setAttribute('spellcheck', 'true'); el.dataset.orig = edText(el); } }
    else if (el.hasAttribute('contenteditable')) el.removeAttribute('contenteditable');
  });
  let b = document.getElementById('editFab');
  if (!b) { b = document.createElement('button'); b.id = 'editFab'; b.className = 'noprint'; b.type = 'button'; document.body.appendChild(b); b.addEventListener('click', () => { EDITING = !EDITING; try { sessionStorage.setItem('hub.editmode', EDITING ? '1' : '0'); } catch { } edArm(); if (EDITING) toast('Edit mode: tap any text with a dotted line to change it'); }); }
  const n = document.querySelectorAll('[data-ed],[data-edp]').length;
  b.hidden = !n || location.hash.startsWith('#/projector'); b.textContent = EDITING ? '✓ Done editing' : '✏️ Edit text'; b.classList.toggle('on', EDITING);
}
document.addEventListener('focusout', e => { const el = e.target.closest && e.target.closest('[data-ed][contenteditable],[data-edp][contenteditable]'); if (el) edSave(el); });
document.addEventListener('keydown', e => { const el = e.target.closest && e.target.closest('[contenteditable][data-ed],[contenteditable][data-edp]'); if (!el) return; if (e.key === 'Escape') { el.innerText = el.dataset.orig || ''; el.blur(); } if (e.key === 'Enter' && !('lines' in el.dataset) && !(el.dataset.edp && /text|strat/.test(el.dataset.edp))) { e.preventDefault(); el.blur(); } });
document.addEventListener('paste', e => { const el = e.target.closest && e.target.closest('[contenteditable][data-ed],[contenteditable][data-edp]'); if (!el) return; e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain')); });
new MutationObserver(() => { clearTimeout(window.__edT); window.__edT = setTimeout(edArm, 60); }).observe(document.getElementById('app') || document.body, { childList: true, subtree: true });
window.addEventListener('hashchange', () => setTimeout(edArm, 80));
