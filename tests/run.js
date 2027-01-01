/* Automatic checks for OFPPT Hub. Run: node tests/run.js  (needs: npm i playwright; npx playwright install chromium)
   Uses tests/fixture.json (made-up trainees, no personal data). Never talks to the real Google script.
   1. every screen of the app, on a computer and on a phone: no JavaScript error, no empty page
   2. official module mark (a + b) / 3 and CC average
   3. marks file for the platform (.xlsx): made, read back, right sheet name and columns
   4. scanner: 4 simulated photos (flat, tilted with shadow, far and skewed, one corner hidden)
   5. trainee page and the error reporter
   Exit code 1 if anything fails (GitHub shows the version in red). */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = 8799, fails = [], okl = [];
const ok = (cond, label, info) => { (cond ? okl : fails).push(label + (info ? ' · ' + info : '')); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };

function serve() {
  return http.createServer((q, r) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html';
    const p = path.join(ROOT, f); if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  }).listen(PORT);
}

/* the made-up data, with group 1 "in progress": its dates moved so that session 4 is today */
function data() {
  const d = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixture.json'), 'utf8'));
  const g = d.groups[0]; delete g.archived; delete g.archiveUntil;
  const s4 = (g.sessions.find(s => s.n === 4) || g.sessions[0]).plannedDate;
  const off = Math.round((Date.now() - new Date(s4 + 'T12:00:00Z')) / 864e5);
  const shift = x => { const t = new Date(x + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + off); return t.toISOString().slice(0, 10); };
  const txt = JSON.stringify(g).replace(/\b(20\d\d-\d\d-\d\d)(?=[T"])/g, m => shift(m));
  const ng = JSON.parse(txt);
  for (const s of ng.sessions) if (s.n >= 4) { s.doneDate = null; s.doneHours = null; s.absents = []; }
  for (const a of ng.assessments || []) if (a.plannedDate && a.plannedDate >= shift(s4)) a.doneDate = null;
  d.groups[0] = ng; d.trainer.etab = ng.etab || d.trainer.etab;
  return { d, gid: ng.id, old: d.groups[1] ? d.groups[1].id : ng.id };
}

async function appContext(b, vw, json) {
  const ctx = await b.newContext({ viewport: { width: vw[0], height: vw[1] }, acceptDownloads: true });
  await ctx.route(/script\.google(usercontent)?\.com/, r => r.abort());
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|dictionaryapi\.dev|cdn/, r => r.abort());
  await ctx.addInitScript(h => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.clear(); localStorage.setItem('hub.api', '"x"'); localStorage.setItem('hub.key', '"x"'); localStorage.setItem('hub.data', h); localStorage.setItem('hub.seenVersion', '"99"'); } }, json);
  return ctx;
}

(async () => {
  const srv = serve(), { d, gid, old } = data(), json = JSON.stringify(d);
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
  try {
    /* 1. every screen */
    for (const vw of [[1500, 900], [390, 844]]) {
      const ctx = await appContext(b, vw, json), p = await ctx.newPage(); let cur = '';
      const errs = []; p.on('pageerror', e => errs.push(`${vw[0]}px ${cur}: ${e.message}`)); p.on('dialog', x => x.dismiss());
      await p.goto(`http://localhost:${PORT}/index.html#/`); await p.waitForTimeout(1500);
      const hrefs = await p.evaluate(([g, o]) => [...new Set((typeof APPS !== 'undefined' ? APPS.map(a => a[1]) : []).concat(['#/', '#/more', '#/groups', `#/group/${g}`, `#/group/${g}/s/1`, `#/group/${g}/s/4`, `#/group/${g}/s/4/fiche`, `#/group/${g}/edit`, `#/group/${g}/students`, `#/tests/${g}`, `#/grading/${g}`, `#/pvmodule/${g}`, `#/group/${o}`, `#/grading/${o}`, '#/analysis', '#/homework', '#/speak', '#/seats', '#/cards', '#/appr', '#/review', '#/week1', '#/fiches/week', '#/classeur', '#/exports', '#/settings', '#/planner', '#/todos']))].filter(h => /^#\//.test(h)), [gid, old]);
      for (const h of hrefs) {
        cur = h; await p.evaluate(x => location.hash = x, h); await p.waitForTimeout(350);
        const n = await p.evaluate(() => (document.getElementById('app') || document.body).innerText.trim().length);
        if (n < 30) fails.push(`${vw[0]}px ${h}: empty page`);
      }
      ok(!errs.length, `Screens at ${vw[0]}px (${hrefs.length} pages)`, errs.slice(0, 8).join(' || '));
      await ctx.close();
    }

    /* 2–4. calculations, platform file, scanner */
    const ctx = await appContext(b, [1280, 900], json), p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto(`http://localhost:${PORT}/index.html#/`); await p.waitForTimeout(1500);
    const r = await p.evaluate(async gid => {
      const out = {}, g = groupById(gid), st = roster(g), id = st[0].id;
      /* 2. official formula with known marks */
      g.marks = g.marks || {}; g.marks[id] = Object.assign({}, g.marks[id], { cc1: 16, cc2: 17.5, efm: 34 });
      out.cc = ccMean20(g, id); out.mod = modAvg(g, id);
      /* 3. platform file */
      g.moduleCode = g.moduleCode || 'EGT103';
      const bytes = buildMarksXlsx(g), L = await readList(new File([bytes], 'x.xlsx'));
      const files = await unzip(bytes.buffer ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) : bytes);
      const dec = x => typeof x === 'string' ? x : new TextDecoder().decode(x);
      out.xl = { rows: L.length, roster: st.length, wb: dec(files['xl/workbook.xml'] || ''), sst: dec(files['xl/sharedStrings.xml'] || ''), sheet: dec(files['xl/worksheets/sheet1.xml'] || ''), code: g.code + '-' + g.moduleCode };
      /* 4. scanner */
      const a = g.assessments.find(x => x.paper && x.type !== 'Diagnostic') || g.assessments.find(x => x.type === 'CC1' || x.type === 'CC2' || x.type === 'EFM');
      out.scan = [];
      if (a && typeof OMR !== 'undefined') {
        const geo = sheetGeom(a), who = st[Math.min(6, st.length - 1)], svg = OMR.svg(geo, sheetInfo(g, a, who)), im = new Image();
        im.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); await im.decode();
        const S = 6; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        for (const o of [{ rot: 0, scale: 1, shadow: 0, noise: 10, name: 'flat' }, { rot: 6, scale: 0.95, shadow: 0.45, noise: 25, name: 'tilted + shadow' }, { rot: -3, scale: 0.8, shadow: 0.3, noise: 30, skew: 0.04, name: 'far + skewed' }, { rot: 2, scale: 0.95, shadow: 0.2, noise: 20, name: 'corner hidden', hide: { x: -0.47 * 1260 * 0.95, y: 0.47 * 1782 * 0.95 } }]) {
          const c = document.createElement('canvas'); c.width = 210 * S; c.height = 297 * S; const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height); const want = [];
          geo.qs.forEach((q, i) => {
            let kind = 'full', ans = i % 3; if (i === 2) kind = 'blank'; else if (i === 5) kind = 'multi'; else if (i % 7 === 1) kind = 'light'; else if (i % 7 === 4) kind = 'half';
            want.push(kind === 'blank' ? -1 : kind === 'multi' ? 'M' : ans);
            const paint = (j, al, half) => { const bb = q.b[j]; x.fillStyle = `rgba(20,30,90,${al})`; x.beginPath(); if (half) x.arc(bb.x * S, bb.y * S, bb.r * S * 0.9, Math.PI * 0.6, Math.PI * 1.9); else x.arc(bb.x * S, bb.y * S, bb.r * S * 0.95, 0, 7); x.fill(); };
            if (kind === 'full') paint(ans, 0.9); else if (kind === 'light') paint(ans, 0.38); else if (kind === 'half') paint(ans, 0.85, true); else if (kind === 'multi') { paint(0, 0.9); paint(2, 0.9); }
          });
          const cv = document.createElement('canvas'); cv.width = 1500; cv.height = 2000; const y = cv.getContext('2d'); y.fillStyle = '#6b6b60'; y.fillRect(0, 0, cv.width, cv.height);
          y.save(); y.translate(cv.width / 2, cv.height / 2); y.rotate(o.rot * Math.PI / 180); y.transform(1, o.skew || 0, 0, 1, 0, 0); y.drawImage(c, -c.width * o.scale / 2, -c.height * o.scale / 2, c.width * o.scale, c.height * o.scale); y.restore();
          const gr = y.createLinearGradient(0, 0, cv.width, cv.height); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${o.shadow})`); y.fillStyle = gr; y.fillRect(0, 0, cv.width, cv.height);
          if (o.hide) { y.fillStyle = '#c9b89a'; y.beginPath(); y.arc(cv.width / 2 + o.hide.x, cv.height / 2 + o.hide.y, 70, 0, 7); y.fill(); }
          const px = y.getImageData(0, 0, cv.width, cv.height); for (let i = 0; i < px.data.length; i += 4) { const n = (rnd() - 0.5) * o.noise; px.data[i] += n; px.data[i + 1] += n; px.data[i + 2] += n; } y.putImageData(px, 0, 0);
          const rd = OMR.read(cv, geo, 2200);
          if (!rd) { out.scan.push({ name: o.name, read: false }); continue; }
          const got = rd.qs.map(q => q.multi ? 'M' : q.a); let right = 0; got.forEach((v, i) => { if (String(v) === String(want[i])) right++; });
          out.scan.push({ name: o.name, read: true, right, total: want.length, num: rd.num, wantNum: st.indexOf(who) + 1 });
        }
      }
      return out;
    }, gid);
    ok(Math.abs(r.mod - (r.cc + 34) / 3) < 0.011, 'Module mark = (CC average /20 + EFM /40) ÷ 3', `CC ${r.cc} · module ${r.mod}`);
    ok(Math.abs(r.cc - 16.75) < 0.011, 'CC average of 16 and 17.5 = 16.75', String(r.cc));
    ok(r.xl.rows === r.xl.roster, 'Platform file: one row per trainee', `${r.xl.rows} rows / ${r.xl.roster} trainees`);
    ok(r.xl.wb.includes(`name="${r.xl.code}"`), 'Platform file: sheet named GROUP-MODULECODE', r.xl.code);
    ok(/>CEF</.test(r.xl.sst) && />Nom </.test(r.xl.sst) && />Prénom</.test(r.xl.sst) && />EFM</.test(r.xl.sst), 'Platform file: columns CEF · Nom · Prénom · CC1 · CC2 · EFM');
    ok(/sheetProtection/.test(r.xl.sheet), 'Platform file: sheet protected like the platform');
    if (!r.scan.length) fails.push('Scanner: no test paper found in the data');
    for (const s of r.scan) ok(s.read && s.right === s.total && s.num === s.wantNum, `Scanner: ${s.name}`, s.read ? `${s.right}/${s.total} answers, trainee n° ${s.num}/${s.wantNum}` : 'sheet not read');
    ok(!errs.length, 'No error during the checks', errs.slice(0, 5).join(' || '));
    await ctx.close();

    /* 5. trainee page + error reporter */
    const tc = await b.newContext({ viewport: { width: 390, height: 844 } }); const sent = [];
    await tc.route(/script\.google(usercontent)?\.com/, async r => {
      const q = r.request(); if (q.method() === 'POST') { try { sent.push(JSON.parse(q.postData() || '{}')); } catch (e) { } }
      const u = new URL(q.url()); const act = u.searchParams.get('action');
      const body = act === 'tgroups' ? { ok: true, groups: d.groups.filter(g => !g.archived).map(g => ({ id: g.id, code: g.code, filiere: g.filiere })), teacherWa: '' } : act === 'tnames' ? { ok: true, names: [] } : { ok: true };
      await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await tc.route(/fonts\.(googleapis|gstatic)\.com|dictionaryapi\.dev/, r => r.abort());
    await tc.addInitScript(() => { localStorage.setItem('st.api', JSON.stringify('https://script.google.com/macros/s/DEMO/exec')); });
    const tp = await tc.newPage(); const terrs = []; tp.on('pageerror', e => terrs.push(e.message));
    await tp.goto(`http://localhost:${PORT}/student.html`); await tp.waitForTimeout(1500);
    const tt = await tp.evaluate(() => document.body.innerText);
    ok(/date of birth/i.test(tt) && !terrs.length, 'Trainee page: sign-in screen', terrs.join(' || '));
    await tp.evaluate(() => window.hubReportError && window.hubReportError('Test error 0612345678 test@mail.com', 'https://x.github.io/ofppt-hub/student.html', 12, 3, ''));
    await tp.waitForTimeout(500);
    const rep = sent.find(x => x.action === 'errlog');
    ok(!!rep && rep.e.p === 'trainee' && !/0612345678|test@mail/.test(JSON.stringify(rep)), 'Error reporter: sends a report with no phone number or email', rep ? JSON.stringify(rep.e).slice(0, 120) : 'nothing sent');
    await tc.close();
  } finally { await b.close(); srv.close(); }

  console.log(okl.map(x => '✓ ' + x).join('\n'));
  if (fails.length) { console.log('\n' + fails.map(x => '✗ ' + x).join('\n')); console.log(`\n${fails.length} problem(s)`); process.exit(1); }
  console.log(`\nAll ${okl.length} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
