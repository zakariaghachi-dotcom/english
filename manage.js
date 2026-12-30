/* OFPPT Hub 3.9 — do it yourself: edit or delete a group, import a class list, export the marks in the platform's format.
   Small zip/xlsx tools (no library): read an .xlsx (the platform's file) and write one. */
'use strict';

/* ---------- zip ---------- */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u => { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
const enc = s => new TextEncoder().encode(s), dec = u => new TextDecoder().decode(u);
async function unzip(buf) {
  const u = new Uint8Array(buf), dv = new DataView(u.buffer, u.byteOffset, u.byteLength); let e = u.length - 22;
  while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Not a zip / xlsx file');
  const n = dv.getUint16(e + 10, true); let p = dv.getUint32(e + 16, true); const out = {};
  for (let i = 0; i < n; i++) {
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = dec(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    const lnl = dv.getUint16(off + 26, true), lxl = dv.getUint16(off + 28, true), data = u.subarray(off + 30 + lnl + lxl, off + 30 + lnl + lxl + csize);
    if (method === 0) out[name] = data.slice();
    else if (method === 8) out[name] = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }
  return out;
}
function zipStore(files) {   // files: [[name, Uint8Array|string]] -> Uint8Array (stored, no compression: always opens)
  const parts = [], cen = []; let off = 0;
  for (const [name, d0] of files) {
    const d = typeof d0 === 'string' ? enc(d0) : d0, nm = enc(name), crc = crc32(d), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(h.buffer), nm, d);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + d.length;
  }
  const csz = cen.reduce((a, x) => a + x.length, 0), end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csz, true); end.setUint32(16, off, true);
  const all = parts.concat(cen, [new Uint8Array(end.buffer)]), out = new Uint8Array(all.reduce((a, x) => a + x.length, 0)); let q = 0; for (const x of all) { out.set(x, q); q += x.length; } return out;
}
function saveFile(name, mime, bytes) {
  const blob = new Blob([bytes], { type: mime });
  if (NATIVE && window.HubNative) { const r = new FileReader(); r.onload = () => window.HubNative.shareFile(name, mime, String(r.result).split(',')[1]); return r.readAsDataURL(blob); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const xmlEsc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const unXml = s => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

/* ---------- read the first sheet of an .xlsx -> rows of strings ---------- */
async function readXlsx(buf) {
  const F = await unzip(buf), ss = F['xl/sharedStrings.xml'] ? [...dec(F['xl/sharedStrings.xml']).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => unXml([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(t => t[1]).join(''))) : [];
  const sheet = Object.keys(F).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort()[0]; if (!sheet) throw new Error('No sheet in this file');
  const rows = []; for (const r of dec(F[sheet]).matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)) {
    const row = []; for (const c of r[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const col = c[1].split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1, t = (c[2].match(/t="(\w+)"/) || [])[1], v = ((c[3] || '').match(/<v>([\s\S]*?)<\/v>/) || [])[1], is = ((c[3] || '').match(/<t[^>]*>([\s\S]*?)<\/t>/) || [])[1];
      row[col] = t === 's' ? ss[+v] || '' : t === 'inlineStr' ? unXml(is || '') : v != null ? unXml(v) : '';
    } rows.push(row.map(x => x == null ? '' : String(x)));
  }
  return { rows, files: F, sheet, ss };
}

/* ---------- marks in the platform's format (CEF · Nom · Prénom · CC1 · CC2 · EFM) ---------- */
const markVal = (m, k) => m[k + 'Abs'] || m[k] == null || m[k] === '' || isNaN(+m[k]) ? null : Math.round(+m[k] * 100) / 100;
const PLAT_STYLES = '<?xml version="1.0" encoding="UTF-8"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="0"/><fonts count="1"><font><sz val="11.0"/><color indexed="8"/><name val="Calibri"/><family val="2"/><scheme val="minor"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="darkGray"/></fill><fill><patternFill patternType="none"><fgColor indexed="53"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor indexed="53"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color indexed="8"/></left><right style="thin"><color indexed="8"/></right><top style="thin"><color indexed="8"/></top><bottom style="thin"><color indexed="8"/></bottom></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="3" borderId="1" xfId="0" applyFill="true" applyBorder="true"><alignment horizontal="center"/><protection locked="true"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="true"><alignment horizontal="left"/><protection locked="true"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="true"><alignment horizontal="left"/><protection locked="false"/></xf></cellXfs></styleSheet>';
function platformName(g) { return `${g.code}-${g.moduleCode || 'MODULE'}`; }
function buildMarksXlsx(g) {
  const S = ['CEF', 'Nom ', 'Prénom', 'CC1', 'CC2', 'EFM', ''], si = s => { let i = S.indexOf(s); if (i < 0) { S.push(s); i = S.length - 1; } return i; }, blank = si('');
  const cellS = (ref, st, s) => `<c r="${ref}" s="${st}" t="s"><v>${si(s)}</v></c>`, cellN = (ref, v) => v == null ? `<c r="${ref}" s="3" t="s"><v>${blank}</v></c>` : `<c r="${ref}" s="3"><v>${v}</v></c>`;
  const L = roster(g).filter(s => !s.demo).slice().sort((a, b) => String(a.nom || a.name).localeCompare(String(b.nom || b.name), 'fr'));
  const rows = [`<row r="1">${['A', 'B', 'C', 'D', 'E', 'F'].map((c, i) => cellS(c + 1, 1, S[i])).join('')}</row>`].concat(L.map((s, i) => { const r = i + 2, m = (g.marks || {})[s.id] || {};
    return `<row r="${r}">${cellS('A' + r, 2, s.cef || '')}${cellS('B' + r, 2, (s.nom || '').toUpperCase())}${cellS('C' + r, 2, (s.prenom || '').toUpperCase())}${cellN('D' + r, markVal(m, 'cc1'))}${cellN('E' + r, markVal(m, 'cc2'))}${cellN('F' + r, markVal(m, 'efm'))}</row>`; }));
  const sheet = `<?xml version="1.0" encoding="UTF-8"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:F${L.length + 1}"/><sheetViews><sheetView workbookViewId="0" tabSelected="true"/></sheetViews><sheetFormatPr defaultRowHeight="15.0"/><cols><col min="1" max="1" width="20.0" customWidth="true"/><col min="2" max="2" width="20.0" customWidth="true"/><col min="3" max="3" width="20.0" customWidth="true"/></cols><sheetData>${rows.join('')}</sheetData><sheetProtection password="83AF" sheet="true" scenarios="true" objects="true"/><pageMargins bottom="0.75" footer="0.3" header="0.3" left="0.7" right="0.7" top="0.75"/></worksheet>`;
  const sst = `<?xml version="1.0" encoding="UTF-8"?>\n<sst count="${S.length}" uniqueCount="${S.length}" xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${S.map(s => `<si><t${/^\s|\s$/.test(s) ? ' xml:space="preserve"' : ''}>${xmlEsc(s)}</t></si>`).join('')}</sst>`;
  const ct = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default ContentType="application/vnd.openxmlformats-package.relationships+xml" Extension="rels"/><Default ContentType="application/xml" Extension="xml"/><Override ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml" PartName="/xl/sharedStrings.xml"/><Override ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml" PartName="/xl/styles.xml"/><Override ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml" PartName="/xl/workbook.xml"/><Override ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml" PartName="/xl/worksheets/sheet1.xml"/></Types>';
  const rels = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="xl/workbook.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument"/></Relationships>';
  const wb = `<?xml version="1.0" encoding="UTF-8"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><workbookPr date1904="false"/><bookViews><workbookView activeTab="0"/></bookViews><sheets><sheet name="${xmlEsc(platformName(g).slice(0, 31))}" r:id="rId3" sheetId="1"/></sheets></workbook>`;
  const wbr = '<?xml version="1.0" encoding="UTF-8" standalone="no"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="sharedStrings.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings"/><Relationship Id="rId2" Target="styles.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles"/><Relationship Id="rId3" Target="worksheets/sheet1.xml" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet"/></Relationships>';
  return zipStore([['[Content_Types].xml', ct], ['_rels/.rels', rels], ['xl/workbook.xml', wb], ['xl/_rels/workbook.xml.rels', wbr], ['xl/styles.xml', PLAT_STYLES], ['xl/sharedStrings.xml', sst], ['xl/worksheets/sheet1.xml', sheet]]);
}
/* fill the platform's own file (downloaded from the OFPPT platform): only the CC1/CC2/EFM cells change */
async function fillPlatformXlsx(g, buf) {
  const X = await readXlsx(buf), F = X.files, byCef = {}; roster(g).forEach(s => { if (s.cef) byCef[String(s.cef).trim()] = s; });
  let xml = dec(F[X.sheet]); const head = (X.rows[0] || []).map(h => h.trim().toUpperCase()), col = k => head.indexOf(k), cols = { cc1: col('CC1'), cc2: col('CC2'), efm: col('EFM') }, cefCol = Math.max(0, col('CEF'));
  const L = n => String.fromCharCode(65 + n); let filled = 0; const notFound = [], seen = new Set();
  xml = xml.replace(/<row r="(\d+)"([^>]*)>([\s\S]*?)<\/row>/g, (all, r, at, body) => {
    if (r === '1') return all; const cef = (X.rows[+r - 1] || [])[cefCol]; if (!cef) return all; const s = byCef[String(cef).trim()];
    if (!s) { notFound.push(cef); return all; } seen.add(s.id); const m = (g.marks || {})[s.id] || {};
    for (const [k, c] of Object.entries(cols)) { if (c < 0) continue; const v = markVal(m, k); if (v == null) continue; const ref = L(c) + r;
      const re = new RegExp(`<c r="${ref}"([^>]*?)(?:/>|>[\\s\\S]*?</c>)`); const st = ((body.match(re) || [])[1] || '').match(/s="(\d+)"/);
      const cell = `<c r="${ref}"${st ? ` s="${st[1]}"` : ''}><v>${v}</v></c>`; body = re.test(body) ? body.replace(re, cell) : body + cell; }
    filled++; return `<row r="${r}"${at}>${body}</row>`;
  });
  F[X.sheet] = enc(xml); const order = Object.keys(F); const ct = order.indexOf('[Content_Types].xml'); if (ct > 0) { order.splice(ct, 1); order.unshift('[Content_Types].xml'); }
  const missing = roster(g).filter(s => !s.demo && !seen.has(s.id)).map(s => s.name);
  return { bytes: zipStore(order.map(k => [k, F[k]])), filled, notFound, missing };
}

/* ---------- class list from a file (the platform's marks file, an Excel list or a CSV) ---------- */
async function readList(file) {
  let rows; if (/\.xlsx$/i.test(file.name)) rows = (await readXlsx(await file.arrayBuffer())).rows;
  else { const t = await file.text(); rows = t.split(/\r?\n/).filter(l => l.trim()).map(l => l.split(/[;\t,]/).map(x => x.replace(/^"|"$/g, '').trim())); }
  const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
  let hi = rows.findIndex(r => r.some(c => norm(c) === 'CEF') || r.some(c => /^NOM/.test(norm(c)))), H = hi >= 0 ? rows[hi].map(norm) : [];
  const ci = (...k) => H.findIndex(h => k.some(x => h === x || h.startsWith(x)));
  let cC = ci('CEF'), cN = ci('NOM'), cP = ci('PRENOM'), cF = ci('NOM & PRENOM', 'NOM ET PRENOM', 'NOM COMPLET', 'NAME');
  if (hi < 0) { hi = -1; cC = 0; cN = 1; cP = 2; }
  const out = []; for (const r of rows.slice(hi + 1)) {
    let cef = cC >= 0 ? String(r[cC] || '').replace(/\D/g, '') : '', nom = cN >= 0 && cN !== cF ? r[cN] : '', pre = cP >= 0 ? r[cP] : '';
    if (cF >= 0 && (!nom || !pre)) { const w = String(r[cF] || '').trim().split(/\s+/); nom = w.shift() || ''; pre = w.join(' '); }
    if (!nom && !pre) continue; out.push({ cef, nom: String(nom).trim().toUpperCase(), prenom: String(pre).trim().toLowerCase().replace(/(^|[\s-])\S/g, x => x.toUpperCase()) });
  }
  return out;
}
let LISTPREV = null;
function listPreview(g, L) {
  const S = roster(g).filter(s => !s.demo), key = s => s.cef ? 'c' + s.cef : 'n' + (s.nom + ' ' + s.prenom).toUpperCase().replace(/\s+/g, ' ').trim();
  const byKey = new Map(S.map(s => [key(s), s])), byName = new Map(S.map(s => [((s.nom || '') + ' ' + (s.prenom || '')).toUpperCase().replace(/\s+/g, ' ').trim(), s]));
  const rows = L.map(x => { const ex = byKey.get(key(x)) || byName.get((x.nom + ' ' + x.prenom).toUpperCase().replace(/\s+/g, ' ').trim()); return { ...x, ex }; });
  const kept = new Set(rows.filter(r => r.ex).map(r => r.ex.id)), gone = S.filter(s => !kept.has(s.id));
  LISTPREV = { g: g.id, rows, gone };
  return `<div class="card"><b>${rows.length} trainees in the file</b> · ${rows.filter(r => !r.ex).length} new · ${rows.filter(r => r.ex).length} already in the group${gone.length ? ` · <span class="warnt">${gone.length} in the group but not in the file</span>` : ''}
    <div class="tbl" style="max-height:320px;overflow:auto;margin-top:8px"><table class="ft"><tr><th>CEF</th><th>Nom</th><th>Prénom</th><th></th></tr>${rows.map(r => `<tr><td>${esc(r.cef || '—')}</td><td>${esc(r.nom)}</td><td>${esc(r.prenom)}</td><td>${r.ex ? '<span class="sub">kept</span>' : '<b class="warnt">new</b>'}</td></tr>`).join('')}</table></div>
    ${gone.length ? `<label class="ckl"><input type="checkbox" id="lpRemove"> Remove the ${gone.length} trainee(s) not in the file (${esc(gone.map(s => s.name).join(', '))}). They go to “Removed trainees” and can be restored.</label>` : ''}
    <div class="actions"><button class="primary" data-act="lpapply" data-g="${esc(g.id)}">${ic('check')} Apply the list</button><button data-act="lpcancel">Cancel</button></div></div>`;
}
function applyList(g) {
  if (!LISTPREV || LISTPREV.g !== g.id) return; const rm = !!($('#lpRemove') || {}).checked, now = new Date().toISOString();
  const keep = (g.students || []).filter(s => s.demo || !LISTPREV.gone.includes(s) || !rm), out = keep.map(s => ({ ...s }));
  for (const r of LISTPREV.rows) {
    if (r.ex) { const t = out.find(s => s.id === r.ex.id); Object.assign(t, { nom: r.nom, prenom: r.prenom, name: `${r.nom} ${r.prenom}`, cef: r.cef || t.cef || '' }); }
    else out.push({ id: r.cef || ('s' + Math.random().toString(36).slice(2, 9)), cef: r.cef, nom: r.nom, prenom: r.prenom, name: `${r.nom} ${r.prenom}` });
  }
  queue({ type: 'set', path: ['groups', { id: g.id }, 'students'], value: out });
  if (rm && LISTPREV.gone.length) queue({ type: 'set', path: ['groups', { id: g.id }, 'removed'], value: (g.removed || []).concat(LISTPREV.gone.map(s => ({ ...s, removedAt: now.slice(0, 10) }))) });
  toast(`List applied · ${out.filter(s => !s.demo).length} trainees`); LISTPREV = null; render();
}

/* ---------- edit or delete a group ---------- */
function vGroupEdit(g) {
  if (!g) return empty('This group no longer exists.');
  const nextS = g.sessions.find(s => !s.doneDate), from = nextS ? (nextS.plannedDate && nextS.plannedDate > today() ? nextS.plannedDate : today()) : today();
  return `${back('#/group/' + g.id, g.code)}${head('Everything about the group, changed by you', 'Edit the group')}
  ${card('Details', `<form id="geForm" data-g="${esc(g.id)}"><div class="sgrid">
    <div><label>Group code</label><input name="code" required value="${esc(g.code)}"></div>
    <div><label>Field (filière)</label><input name="filiere" value="${esc(g.filiere || '')}"></div>
    <div><label>Field code</label><input name="filiereCode" value="${esc(g.filiereCode || '')}" placeholder="AA"></div>
    <div><label>Level / year (e.g. T · 1st year)</label><input name="niveau" value="${esc(g.niveau || '')}"></div>
    <div><label>Training year</label><input name="annee" value="${esc(yearEN(g.annee || ''))}" placeholder="1st year"></div>
    <div><label>Module</label><input name="module" value="${esc(g.module || 'Technical English')}"></div>
    <div><label>Module code (platform)</label><input name="moduleCode" value="${esc(g.moduleCode || '')}" placeholder="EGT103"></div>
    <div><label>English level</label><select name="level">${LEVELS.map(l => `<option ${g.level === l ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
    <div><label>Establishment</label><select name="etab">${etabs().map(e => `<option value="${esc(e.id)}" ${etabOf(g).id === e.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></div>
    <div><label>Room</label><input name="room" value="${esc(g.room || '')}"></div>
    <div><label>Colour</label><input type="color" name="color" value="${esc(g.color || '#1F7A80')}"></div>
    <div><label>Weekly slots</label><input name="slots" value="${esc(slotsTxt(g.slots) || '')}" placeholder="Tue 08:30–11:00; Thu 13:30–16:00"></div>
    <div><label>Group WhatsApp link (optional)</label><input name="waGroup" value="${esc(g.waGroup || '')}" placeholder="https://chat.whatsapp.com/…"></div>
    </div>
    <label class="ckl"><input type="checkbox" name="replan"> Re-plan the sessions not taught yet (${g.sessions.filter(s => !s.doneDate).length}) from these weekly slots, starting on <input type="date" name="from" value="${esc(from)}" style="width:auto;display:inline-block"></label>
    <p class="sub">Tests move with their session. Holidays are skipped. Sessions already taught don't change.</p>
    <div class="actions"><button class="primary">${ic('check')} Save</button><a class="btn" href="#/group/${g.id}">Cancel</a></div></form>`)}
  ${card('Trainees', `<div class="actions"><a class="btn" href="#/group/${g.id}/students">${ic('users')} Add, edit or remove trainees</a></div><p class="sub">You can also import the official list (the platform's Excel file) on the Trainees page.</p>`)}
  ${card(`${ic('trash')} Delete the group`, `<p class="sub">For a group created by mistake. Everything goes: sessions, attendance, marks, trainee page. To keep a finished group, use <a href="#/close/${g.id}">Close the module</a> instead.</p><div class="actions"><button class="danger" data-act="gdel" data-g="${esc(g.id)}">${ic('trash')} Delete ${esc(g.code)}</button></div>`, '', 'dangercard')}`;
}
document.addEventListener('submit', e => {
  const f = e.target; if (f.id !== 'geForm') return; e.preventDefault();
  const g = groupById(f.dataset.g); if (!g) return; const F = new FormData(f), code = String(F.get('code') || '').trim().toUpperCase();
  if (!code) return toast('Write the group code'); if (DATA.groups.some(x => x.id !== g.id && x.code === code)) return toast('Another group already has this code');
  const slots = parseSlots(F.get('slots'), g.startDate || today());
  const v = { code, filiere: F.get('filiere') || '', filiereCode: F.get('filiereCode') || '', niveau: F.get('niveau') || '', annee: F.get('annee') || '', module: F.get('module') || 'Technical English', moduleCode: String(F.get('moduleCode') || '').trim().toUpperCase(),
    level: F.get('level'), etab: F.get('etab'), room: F.get('room') || '', color: F.get('color') || g.color, waGroup: F.get('waGroup') || '', slots, time: (slots[0] || {}).time || '', day: slots.map(x => WD[x.wd]).join(' + ') };
  queue({ type: 'merge', path: ['groups', { id: g.id }], value: v });
  if (F.get('replan')) {
    const todo = g.sessions.filter(s => !s.doneDate), plan = planSlots(F.get('from') || today(), todo.length, slots);
    const S = g.sessions.map(s => { const i = todo.indexOf(s); return i < 0 || !plan[i] ? s : { ...s, plannedDate: plan[i].date, plannedTime: plan[i].time || s.plannedTime }; });
    queue({ type: 'set', path: ['groups', { id: g.id }, 'sessions'], value: S });
    const A = g.assessments.map(a => { if (a.doneDate) return a; const s = S.find(x => x.n === a.afterSession); return s ? { ...a, plannedDate: s.plannedDate } : a; });
    queue({ type: 'set', path: ['groups', { id: g.id }, 'assessments'], value: A });
  }
  toast('Group saved'); location.hash = '#/group/' + g.id;
});
function deleteGroup(g) {
  const t = prompt(`Delete ${g.code} for good? Sessions, attendance and marks are deleted too.\nType ${g.code} to confirm:`); if (t == null) return;
  if (t.trim().toUpperCase() !== g.code.toUpperCase()) return toast('Not deleted: the code did not match');
  queue({ type: 'remove', path: ['groups'], match: { id: g.id } }); toast(`${g.code} deleted`); location.hash = '#/groups';
}

/* ---------- actions ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const act = b.dataset.act, g = b.dataset.g && groupById(b.dataset.g);
  if (act === 'gdel' && g) { e.stopImmediatePropagation(); deleteGroup(g); }
  else if (act === 'xplat' && g) { e.stopImmediatePropagation(); if (!g.moduleCode) toast('Tip: add the module code (Edit the group) so the sheet has the platform name'); saveFile(platformName(g) + '.xlsx', XLSX_MIME, buildMarksXlsx(g)); }
  else if (act === 'lpapply' && g) { e.stopImmediatePropagation(); applyList(g); }
  else if (act === 'lpcancel') { e.stopImmediatePropagation(); LISTPREV = null; const h = $('#lpBox'); if (h) h.innerHTML = ''; }
}, true);
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.classList.contains('platIn') && t.files[0]) { const g = groupById(t.dataset.g); try { const r = await fillPlatformXlsx(g, await t.files[0].arrayBuffer());
      saveFile(t.files[0].name.replace(/\.xlsx$/i, '') + ' - filled.xlsx', XLSX_MIME, r.bytes);
      toast(`${r.filled} trainees filled${r.notFound.length ? ` · ${r.notFound.length} CEF in the file not in the app` : ''}${r.missing.length ? ` · not in the file: ${r.missing.join(', ')}` : ''}`);
    } catch (x) { toast('This file could not be read: ' + x.message); } t.value = ''; }
  if (t.classList.contains('listIn') && t.files[0]) { const g = groupById(t.dataset.g); try { const L = await readList(t.files[0]); if (!L.length) throw new Error('no names found');
      const h = $('#lpBox'); if (h) h.innerHTML = listPreview(g, L); } catch (x) { toast('This file could not be read: ' + x.message); } t.value = ''; }
});
function platformCard(g) {
  return card(`${ic('table')} Marks for the OFPPT platform`, `<p class="sub">Same file as the platform's: one sheet “${esc(platformName(g))}”, columns CEF · Nom · Prénom · CC1 · CC2 · EFM (CC /20, EFM /40, empty when absent).</p>
    <div class="actions"><button class="primary" data-act="xplat" data-g="${esc(g.id)}">${ic('download')} Make the file</button><label class="btn">${ic('upload')} Fill the platform's file<input type="file" accept=".xlsx" class="platIn" data-g="${esc(g.id)}" hidden></label></div>
    <p class="sub">“Fill the platform's file”: choose the Excel you downloaded from the platform; the app writes the marks into it (matched by CEF) and gives it back, ready to upload. Module mark on the PV = (CC average + EFM /40) ÷ 3.</p>`);
}
function listImportCard(g) {
  return card(`${ic('upload')} Import the class list`, `<p class="sub">Choose the platform's Excel (CEF · Nom · Prénom), another Excel or a CSV. You see the changes before anything is saved; attendance and marks are kept.</p>
    <div class="actions"><label class="btn primary">${ic('upload')} Choose the file<input type="file" accept=".xlsx,.csv,.txt" class="listIn" data-g="${esc(g.id)}" hidden></label></div><div id="lpBox"></div>`);
}

/* ---------- PV · END OF MODULE (official model: CC average /20 (a), EFM /40 (b), module mark /20 = (a+b)/3) ---------- */
function vPvModule(g) {
  if (!g) return empty('Group not found.');
  const e = etabOf(g), S = roster(g).filter(s => !s.demo).slice().sort((a, b) => String(a.nom || a.name).localeCompare(String(b.nom || b.name), 'fr')), M = g.marks || {};
  const efmA = g.assessments.find(a => a.type === 'EFM') || {}, d = efmA.doneDate || efmA.plannedDate || today();
  const absent = S.filter(s => (M[s.id] || {}).efmAbs).length, f2 = v => v == null ? '' : (Math.round(v * 100) / 100).toFixed(2);
  return `<div class="noprint">${back(`#/group/${g.id}`, g.code)}${head(`${esc(g.code)} · official OFPPT model`, 'PV · End of module')}
    <div class="actions">${NATIVE ? '' : `<button class="primary" onclick="window.print()">${ic('printer')} Print / PDF</button>`}<button data-act="xplat" data-g="${esc(g.id)}">${ic('table')} Marks file for the platform</button></div>
    <p class="sub">Module mark = (CC average /20 + EFM /40) ÷ 3, like the PV of the platform. Absent at the EFM: written in Observations.</p></div>
  <div class="pvdoc pvm"><div class="pvtop"><img src="icons/ofppt.png" alt="OFPPT"><div class="pvorg">Office de la Formation Professionnelle<br>et de la Promotion du Travail<br>Direction Régionale ${esc(upper(drShort(e)))}</div></div>
    <div class="pvband">PV · END OF MODULE</div>
    <div class="pvinfo"><div><b>Establishment:</b> ${esc(upper(e.name))}<br><b>Field:</b> ${esc(g.filiere || '')}<br><b>Training group:</b> ${esc(g.code)} (${esc(yearEN(g.annee || '') || '')})<br><b>Module:</b> ${esc(g.module || 'Technical English')}${g.moduleCode ? ` (${esc(g.moduleCode)})` : ''}</div>
      <div class="r"><b>Training year:</b> ${acYear(d)}<br><b>Level:</b> ${esc(nivShort(g))}<br><b>Registered:</b> ${S.length} | <b>Present:</b> ${S.length - absent} | <b>Absent:</b> ${absent}</div></div>
    <table class="pvtab"><tr><th>CEF</th><th>Full name</th><th>CC average /20<br>(a)</th><th>EFM /40<br>(b)</th><th>Module mark /20<br>(a+b)/3</th><th>Observations</th></tr>
    ${S.map(s => { const m = M[s.id] || {}, a = ccMean20(g, s.id), b = m.efm != null && m.efm !== '' && !m.efmAbs ? +m.efm : null; return `<tr><td class="c">${esc(s.cef || '')}</td><td>${esc(upper(s.name))}</td><td class="c">${f2(a)}</td><td class="c">${m.efmAbs ? '' : f2(b)}</td><td class="c"><b>${a != null && b != null ? f2((a + b) / 3) : ''}</b></td><td>${m.efmAbs ? 'Absent at the EFM' : ''}</td></tr>`; }).join('')}</table>
    <table class="pvsig2"><tr><th>Trainer(s)</th><th>DP<br>EFP Director</th></tr><tr><td>${esc(DATA.trainer.nom || '')}</td><td></td></tr></table>
    <div class="pvplace">Done at ……………………………… on …… / …… / ……………</div></div>`;
}
