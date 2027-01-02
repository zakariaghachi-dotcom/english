/* OFPPT Hub — pop-up to fill and edit the trainer identification of the folder (details, skills assessment,
   further training, training this year, other activities). Saved with set ops + one userEdits entry. */
'use strict';
const TI_FIELDS = [['nom', 'Full name'], ['matricule', 'Staff number'], ['email', 'Professional email (@ofppt.ma)', 'email'], ['dateRecrutement', 'Recruitment date', 'date'], ['grade', 'Grade'], ['diplome', 'Diploma'], ['dateDiplome', 'Date obtained (year or date)'], ['specialiteOrigine', 'Original specialty'], ['specialiteAffectation', 'Assigned specialty'], ['maxWeeklyHours', 'Max teaching hours a week (timetable check)', 'number']];
const TI_LISTS = [
  ['competences', 'Skills assessment results', [['module', 'Module'], ['niveau', 'Level', 'sel', ['', 'Mastered', 'Initiated', 'Beginner', 'Not assessed']]]],
  ['perfectionnement', 'Further training in the last two years', [['date', 'Date', 'date'], ['lieu', 'Place'], ['theme', 'Theme'], ['modules', 'Modules concerned'], ['filieres', 'Fields']]],
  ['formationsAnnee', 'Training during the current year', [['theme', 'Theme'], ['lieu', 'Place'], ['du', 'From', 'date'], ['au', 'To', 'date'], ['jours', 'Days'], ['recup', 'Sessions to make up']]],
  ['activites', 'Other activities this year', [['activite', 'Activity (class council, internship follow-up…)'], ['lieu', 'Place'], ['date', 'Date and time'], ['duree', 'Duration'], ['obs', 'Notes']]]
];
let TI = null; // working copy while the pop-up is open
function tiInput(name, label, type, val, opts) {
  if (type === 'sel') return `<label><span>${esc(label)}</span><select name="${name}">${opts.map(o => `<option ${o === (val || '') ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  return `<label><span>${esc(label)}</span><input name="${name}" type="${type === 'date' ? 'date' : type === 'number' ? 'number' : type === 'email' ? 'email' : 'text'}" ${type === 'number' ? 'min="1" max="60" placeholder="36"' : ''} value="${esc(val || '')}"></label>`;
}
function tiHtml() {
  const t = TI.trainer;
  return `<div class="ti-back" data-ti="close"></div><div class="ti-box" role="dialog" aria-modal="true" aria-label="Trainer identification">
  <div class="ti-hd"><div><small>Trainer's pedagogical folder · section 01</small><h2>Trainer identification</h2></div><button class="ti-x" data-ti="close" aria-label="Close">✕</button></div>
  <form id="tiForm" class="ti-body">
    <div class="ti-grid">${TI_FIELDS.map(([k, l, ty]) => tiInput('t.' + k, l, ty, t[k])).join('')}</div>
    ${TI_LISTS.map(([key, title, cols]) => `<section class="ti-sec"><div class="ti-sh"><h3>${esc(title)}</h3><button type="button" data-ti="add" data-k="${key}">+ Add</button></div>
      ${(TI.lists[key] || []).map((row, i) => `<div class="ti-row">${cols.map(([c, l, ty, opts]) => tiInput(`${key}.${i}.${c}`, l, ty, row[c], opts)).join('')}<button type="button" class="ti-del" data-ti="del" data-k="${key}" data-i="${i}" aria-label="Remove this line">✕</button></div>`).join('') || '<p class="ti-empty">Nothing yet.</p>'}</section>`).join('')}
  </form>
  <div class="ti-ft"><button type="button" data-ti="close">Cancel</button><button type="button" class="primary" data-ti="save">Save</button></div></div>`;
}
function tiRead() { // copy what is typed back into the working copy
  const f = document.getElementById('tiForm'); if (!f) return;
  [...f.elements].forEach(el => { if (!el.name) return; const p = el.name.split('.'); if (p[0] === 't') TI.trainer[p[1]] = el.value.trim(); else { const r = (TI.lists[p[0]] || [])[+p[1]]; if (r) r[p[2]] = el.value.trim(); } });
}
function tiDraw() { let m = document.getElementById('tiModal'); if (!m) { m = document.createElement('div'); m.id = 'tiModal'; m.className = 'noprint'; document.body.appendChild(m); } m.innerHTML = tiHtml(); }
function openTrainerForm() {
  TI = { trainer: Object.assign({}, DATA.trainer || {}), lists: {} };
  TI_LISTS.forEach(([k]) => { TI.lists[k] = JSON.parse(JSON.stringify(DATA[k] || [])); });
  tiDraw(); document.body.classList.add('ti-open'); setTimeout(() => { const i = document.querySelector('#tiForm input'); if (i) i.focus(); }, 50);
}
function closeTrainerForm() { const m = document.getElementById('tiModal'); if (m) m.remove(); document.body.classList.remove('ti-open'); TI = null; }
function saveTrainerForm() {
  tiRead(); const y = scrollY, changed = [];
  const tv = {}; TI_FIELDS.forEach(([k]) => { if ((TI.trainer[k] || '') !== ((DATA.trainer || {})[k] || '')) { tv[k] = TI.trainer[k]; changed.push(k); } });
  if (Object.keys(tv).length) queue({ type: 'merge', path: ['trainer'], value: tv });
  TI_LISTS.forEach(([k, , cols]) => { const rows = TI.lists[k].filter(r => cols.some(([c]) => (r[c] || '').trim())); if (JSON.stringify(rows) !== JSON.stringify(DATA[k] || [])) { queue({ type: 'set', path: [k], value: rows }); changed.push(k); } });
  if (changed.length) { const id = 'e' + Date.now().toString(36); queue({ type: 'upsert', path: ['userEdits'], match: { id }, value: { id, at: new Date().toISOString(), where: 'Trainer identification (form)', path: JSON.stringify(changed), before: '', after: changed.join(', ') } }); }
  closeTrainerForm(); requestAnimationFrame(() => scrollTo(0, y)); toast(changed.length ? 'Trainer identification saved' : 'No change');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ti],[data-act="tiopen"]'); if (!b) return;
  if (b.dataset.act === 'tiopen') { e.preventDefault(); return openTrainerForm(); }
  const a = b.dataset.ti;
  if (a === 'close') return closeTrainerForm();
  if (a === 'save') return saveTrainerForm();
  if (a === 'add') { tiRead(); TI.lists[b.dataset.k].push({}); tiDraw(); const rows = document.querySelectorAll(`[name^="${b.dataset.k}."]`); if (rows.length) rows[rows.length - (TI_LISTS.find(x => x[0] === b.dataset.k)[2].length)].focus(); return; }
  if (a === 'del') { tiRead(); TI.lists[b.dataset.k].splice(+b.dataset.i, 1); tiDraw(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('tiModal')) closeTrainerForm(); });
