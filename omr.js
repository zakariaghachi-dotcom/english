/* OFPPT Hub v2.7 — answer sheets (print + scan). ONE geometry (millimetres on A4) is used to draw the sheet
   and to read it back, so every circle the scanner samples is exactly where it was printed. */
'use strict';
const OMR = (() => {
  const W = 210, H = 297, MK = 8, MARKS = [[10, 10], [200, 10], [10, 287], [200, 287]];
  const SKILL_NAME = { reading: 'Reading', vocab: 'Vocabulary', grammar: 'Grammar', functions: 'Functions' };
  const DEFAULT_PLAN = { CC: { sections: [['reading', 6], ['vocab', 14], ['grammar', 14], ['functions', 6]], pts: 0.5, writing: 0 },
    EFM: { sections: [['reading', 10], ['vocab', 20], ['grammar', 20], ['functions', 10]], pts: 0.5, writing: 10 } };
  const planOf = a => { const d = DEFAULT_PLAN[a.type === 'EFM' ? 'EFM' : 'CC'], p = a.plan || {}; return { sections: p.sections || d.sections, pts: p.pts || d.pts, writing: p.writing ?? d.writing }; };
  const nQ = plan => plan.sections.reduce((x, s) => x + s[1], 0);
  const maxOf = (plan) => nQ(plan) * plan.pts + (plan.writing || 0);

  /* ---------- geometry ---------- */
  function geom(plan, labels) {
    const n = nQ(plan), cols = n > 44 ? 3 : 2, x0 = 19, x1 = 191, gap = cols === 3 ? 3 : 8, colW = (x1 - x0 - gap * (cols - 1)) / cols;
    const y0 = 83, bottom = plan.writing ? 247 : 266, perCol = Math.ceil(n / cols);
    // assign questions to columns, with a section header at every section start and at each column top
    const seq = [], range = {}; let q = 1; for (const [k, c] of plan.sections) { range[k] = [q, q + c - 1]; for (let i = 0; i < c; i++) seq.push({ q: q++, k, first: i === 0 }); }
    const columns = []; for (let c = 0; c < cols; c++) columns.push(seq.slice(c * perCol, (c + 1) * perCol));
    const heads = Math.max(...columns.map(col => col.filter((it, i) => it.first || i === 0).length));
    const rh = Math.min(8.6, (bottom - y0 - heads * 7) / perCol), r = Math.min(3.3, rh * 0.41);
    const qs = [], secs = [];
    columns.forEach((col, c) => {
      const cx = x0 + c * (colW + gap); let y = y0;
      col.forEach((it, i) => {
        if (it.first || i === 0) { secs.push({ x: cx, y, w: colW, k: it.k, cont: !it.first, from: range[it.k][0], to: range[it.k][1] }); y += 7; }
        const lab = (labels && labels[it.q - 1]) || ['A', 'B', 'C'], bx = i => cx + 11 + (colW - 13) * (i + 0.5) / 3;
        qs.push({ q: it.q, k: it.k, x: cx, y, w: colW, h: rh, shade: Math.floor((it.q - 1) / 5) % 2 === 1, b: lab.map((l, j) => ({ x: bx(j), y: y + rh / 2, r, l })) });
        y += rh;
      });
    });
    const bits = Array.from({ length: 8 }, (_, i) => ({ x: 23.5 + i * 6.6, y: 72.5, s: 4.5 }));
    const tens = Array.from({ length: 4 }, (_, d) => ({ x: 33 + d * 5, y: 70.2, r: 2, l: String(d) }));
    const units = Array.from({ length: 10 }, (_, d) => ({ x: 33 + d * 5, y: 75.6, r: 2, l: String(d) }));
    const code = Array.from({ length: 8 }, (_, i) => ({ x: 70 + i * 7, y: 10, s: 4 }));   // test code (type + group), top margin
    const ver = [{ x: 168, y: 57.5, r: 2.9, l: 'A' }, { x: 176, y: 57.5, r: 2.9, l: 'B' }];
    let wr = null;
    if (plan.writing) { const m = plan.writing, step = Math.min(9, (191 - 80) / (m + 2.5)); wr = { y: 251, h: 14, b: Array.from({ length: m + 1 }, (_, d) => ({ x: 80 + d * step, y: 258, r: 3.2, l: String(d), v: d })).concat([{ x: 80 + (m + 1.6) * step, y: 258, r: 3.2, l: '½', v: 0.5, half: true }]) }; }
    return { n, cols, qs, secs, bits, tens, units, ver, wr, plan, code };
  }

  /* ---------- drawing (SVG in mm) ---------- */
  const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const T = '#1F7A80', G = '#5A6B7D', INK = '#14233A', LINE = '#B9C6D1';
  function txt(x, y, s, o = {}) { return `<text x="${x}" y="${y}" font-size="${o.s || 3}" font-weight="${o.w || 400}" fill="${o.c || INK}" text-anchor="${o.a || 'start'}" font-family="Arial, Helvetica, sans-serif"${o.ls ? ` letter-spacing="${o.ls}"` : ''}>${e(s)}</text>`; }
  function box(x, y, w, h, label, value, o = {}) { return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.8" fill="none" stroke="${LINE}" stroke-width=".3"/>${txt(x + 2.5, y + 3.6, label.toUpperCase(), { s: 2.1, w: 700, c: G, ls: .15 })}${value ? txt(x + 2.5, y + h - 2.6, value, { s: o.s || 3.6, w: o.w || 600 }) : ''}`; }
  function bubble(b, o = {}) {
    const fill = o.fill || 'none', stroke = o.stroke || '#1d2a3a', tc = o.tc || (b.l.length > 1 ? INK : '#6A7A8C');
    return `<circle cx="${b.x}" cy="${b.y}" r="${b.r}" fill="${fill}" stroke="${stroke}" stroke-width="${o.sw || .35}"/>${o.ring ? `<circle cx="${b.x}" cy="${b.y}" r="${b.r + .7}" fill="none" stroke="${o.ring}" stroke-width=".6"/>` : ''}<text x="${b.x}" y="${b.y + b.r * .36}" font-size="${b.r * (b.l.length > 1 ? .78 : 1.05)}" font-weight="${b.l.length > 1 ? 700 : 600}" fill="${tc}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif">${e(b.l)}</text>`;
  }
  /* info = {etab, dr, test, date, name, no, group, module, trainer, logo, spare, title}; res = scan result for a corrected sheet */
  function svg(g, info, res) {
    const p = [], plan = g.plan, max = maxOf(plan);
    p.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}mm" height="${H}mm" class="omrsheet">`);
    p.push(`<rect width="${W}" height="${H}" fill="#fff"/>`);
    for (const [x, y] of MARKS) p.push(`<rect x="${x - MK / 2}" y="${y - MK / 2}" width="${MK}" height="${MK}" fill="#000"/>`);
    if (info.code && g.code) { const cb = info.code.toString(2).padStart(8, '0'); g.code.forEach((b, i) => { if (cb[i] === '1') p.push(`<rect x="${b.x - b.s / 2}" y="${b.y - b.s / 2}" width="${b.s}" height="${b.s}" fill="#000"/>`); }); p.push(txt(129, 11.2, 'TEST CODE · DO NOT WRITE HERE', { s: 1.9, w: 700, c: '#9AA8B5', ls: .1 })); }
    // header
    if (info.logo) p.push(`<image href="${info.logo}" x="19" y="14" width="22" height="16" preserveAspectRatio="xMidYMid meet"/>`);
    p.push(txt(45, 17.5, 'Office de la Formation Professionnelle et de la Promotion du Travail', { s: 2.6, c: G }));
    p.push(txt(45, 21.5, `${info.dr || 'Direction Régionale Souss Massa'} · ${info.etab || 'ISTA Aït Melloul'}`, { s: 2.8, w: 700, c: G }));
    p.push(txt(45, 29, res ? 'Corrected answer sheet' : 'Answer sheet', { s: 6, w: 800 }) + txt(res ? 126 : 90, 29, res ? '· Feuille corrigée' : '· Feuille de réponses', { s: 4.2, c: G }));
    p.push(`<rect x="163" y="14" width="28" height="17" rx="3" fill="${T}"/>` + txt(177, 23.5, info.test, { s: 6, w: 800, c: '#fff', a: 'middle' }) + txt(177, 28.5, info.date || '', { s: 2.8, c: '#fff', a: 'middle' }));
    p.push(`<rect x="19" y="33" width="172" height=".8" fill="${T}"/>`);
    // info boxes
    p.push(info.spare ? box(19, 36, 102, 12, 'Name and surname', '') : box(19, 36, 102, 12, 'Trainee', info.name, { s: 4.6, w: 800 }));
    p.push(box(123, 36, 33, 12, 'N° in list', info.spare ? '' : String(info.no || ''), { s: 4.6, w: 800 }));
    p.push(box(158, 36, 33, 12, 'Group', info.group));
    p.push(box(19, 50, 102, 12, 'Module', info.module, { s: 3.4 }));
    p.push(box(123, 50, 33, 12, 'Trainer', info.trainer, { s: 3.4 }));
    p.push(box(158, 50, 33, 12, 'Version', ''));
    g.ver.forEach((b, i) => p.push(bubble(b, res && res.ver === i ? { fill: '#0A7A3A', stroke: '#0A7A3A', tc: '#fff' } : {})));
    // ID / number
    p.push(`<rect x="19" y="64" width="64" height="15" rx="1.8" fill="none" stroke="${LINE}" stroke-width=".3"/>`);
    if (!info.spare) {
      p.push(txt(21.5, 67.6, 'ID · DO NOT WRITE', { s: 2.1, w: 700, c: G, ls: .15 }));
      const bits = (info.no || 0).toString(2).padStart(8, '0');
      g.bits.forEach((b, i) => p.push(`<rect x="${b.x - b.s / 2}" y="${b.y - b.s / 2}" width="${b.s}" height="${b.s}" fill="${bits[i] === '1' ? '#000' : 'none'}" stroke="#000" stroke-width=".35"/>`));
    } else {
      p.push(txt(21.5, 67.2, 'FILL YOUR N° IN THE LIST', { s: 2.1, w: 700, c: G, ls: .15 }));
      p.push(txt(21.5, 71, 'Tens', { s: 2.2, c: G }) + txt(21.5, 76.4, 'Units', { s: 2.2, c: G }));
      g.tens.concat(g.units).forEach(b => p.push(bubble(b, { tc: INK })));
    }
    // how to answer
    p.push(`<rect x="85" y="64" width="106" height="15" rx="1.8" fill="#E6F2F2"/>` + txt(88, 67.6, 'HOW TO ANSWER', { s: 2.1, w: 700, c: G, ls: .15 }));
    p.push(`<circle cx="90" cy="71.6" r="2.3" fill="#000"/>` + txt(94, 72.6, 'Correct', { s: 2.9, w: 700, c: '#0A7A3A' }));
    p.push(bubble({ x: 110, y: 71.6, r: 2.3, l: '✓' }) + bubble({ x: 116.5, y: 71.6, r: 2.3, l: '✗' }) + `<circle cx="123" cy="71.6" r="2.3" fill="none" stroke="#1d2a3a" stroke-width=".35"/><path d="M123 69.3 a2.3 2.3 0 0 0 0 4.6z" fill="#000"/>` + txt(127, 72.6, 'Not read', { s: 2.9, w: 700, c: '#C0392B' }));
    const hasTF = g.qs.some(q => q.b[0].l === 'T');
    p.push(txt(88, 77, `Blue or black pen · one answer per question${hasTF ? ' · T = True, F = False, DS = Doesn’t say' : ' · to change, cross out and tell the trainer'}`, { s: 2.4, c: '#334' }));
    // sections and questions
    for (const s of g.secs) p.push(txt(s.x + 1, s.y + 4.6, SKILL_NAME[s.k].toUpperCase() + (s.cont ? ' ›' : ''), { s: 3.4, w: 800, c: T, ls: .2 }) + txt(s.x + 1 + (SKILL_NAME[s.k].length + (s.cont ? 1.2 : 0)) * 2.85 + 2.5, s.y + 4.6, `${s.from}–${s.to}`, { s: 2.6, w: 600, c: G }) + `<rect x="${s.x}" y="${s.y + 5.8}" width="${s.w}" height=".35" fill="${T}"/>`);
    for (const q of g.qs) {
      if (q.shade) p.push(`<rect x="${q.x}" y="${q.y + .3}" width="${q.w}" height="${q.h - .6}" rx="1" fill="#F2F5F8"/>`);
      p.push(txt(q.x + 8.5, q.y + q.h / 2 + 1.3, q.q, { s: Math.min(3.9, q.h * .5), w: 800, a: 'end' }));
      const st = res && res.qs[q.q - 1];
      q.b.forEach((b, j) => {
        if (!st) return p.push(bubble(b));
        const mine = st.a === j || (Array.isArray(st.a) && st.a.includes(j)), right = st.key === j;
        p.push(bubble(b, mine ? { fill: right ? '#0A7A3A' : '#C0392B', stroke: right ? '#0A7A3A' : '#C0392B', tc: '#fff' } : right ? { ring: '#0A7A3A', stroke: '#0A7A3A', tc: '#0A7A3A' } : {}));
      });
      if (st) p.push(txt(q.x + q.w - 1.2, q.y + q.h / 2 + 1.3, st.ok ? '✓' : '✗', { s: 3.4, w: 800, c: st.ok ? '#0A7A3A' : '#C0392B', a: 'end' }));
    }
    // writing
    if (g.wr) {
      p.push(`<rect x="19" y="${g.wr.y}" width="172" height="${g.wr.h}" rx="2.4" fill="none" stroke="${T}" stroke-width=".5"/>`);
      p.push(txt(23, g.wr.y + 5.6, 'WRITING · TRAINER ONLY', { s: 3.3, w: 800, c: T, ls: .2 }) + txt(23, g.wr.y + 10.6, `Fill one number, and ½ if needed (max ${plan.writing})`, { s: 2.4, c: G }));
      const wv = res ? res.w : null;
      g.wr.b.forEach(b => p.push(bubble(b, wv != null && ((b.half && wv % 1) || (!b.half && b.v === Math.floor(wv))) ? { fill: '#0A7A3A', stroke: '#0A7A3A', tc: '#fff' } : { tc: INK })));
    }
    // footer
    p.push(`<rect x="19" y="269" width="172" height=".3" fill="${LINE}"/>`);
    const sb = (x, w, label, val, big) => `${txt(x, 273, label, { s: 2.1, w: 700, c: G, ls: .15 })}<rect x="${x}" y="274.5" width="${w}" height="9" rx="1.8" fill="${big ? '#E6F2F2' : 'none'}" stroke="${T}" stroke-width=".4"/>${txt(x + w - 2.5, 281, val, { s: big ? 4.4 : 3.8, w: 800, c: T, a: 'end' })}`;
    const qmax = nQ(plan) * plan.pts, f = v => (Math.round(v * 100) / 100).toString().replace('.', ',');
    if (plan.writing) { p.push(sb(19, 26, 'QUESTIONS', `${res ? f(res.mcq) : ''} / ${f(qmax)}`) + sb(48, 26, 'WRITING', `${res && res.w != null ? f(res.w) : ''} / ${plan.writing}`) + sb(77, 32, 'TOTAL', `${res ? f(res.total) : ''} / ${f(max)}`, true)); }
    else p.push(sb(19, 32, 'TOTAL', `${res ? f(res.total) : ''} / ${f(max)}`, true));
    p.push(txt(191, 278, 'Trainer: ', { s: 3, a: 'end', c: INK }).replace('>Trainer: <', `>Trainer: <tspan font-weight="800">${e(info.trainer)}</tspan><`));
    p.push(txt(191, 282.4, `${nQ(plan)} questions × ${String(plan.pts).replace('.', ',')} pt${plan.writing ? ` + writing ${plan.writing} pts` : ''} · scanned with ELT ZAKARIA`, { s: 2.3, c: G, a: 'end' }));
    p.push('</svg>');
    return p.join('');
  }

  /* ---------- scanning ---------- */
  function solve(A, b) { // Gaussian elimination
    const n = b.length; A = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) { let m = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[m][c])) m = r; [A[c], A[m]] = [A[m], A[c]];
      for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k]; } }
    return A.map((r, i) => r[n] / r[i]);
  }
  function homography(src, dst) { // maps src (mm) -> dst (px)
    const A = [], b = [];
    for (let i = 0; i < 4; i++) { const [x, y] = src[i], [u, v] = dst[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
    const h = solve(A, b); return (x, y) => { const d = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d]; };
  }
  function grayFrom(src, maxDim = 1600) {
    const sw = src.videoWidth || src.naturalWidth || src.width, sh = src.videoHeight || src.naturalHeight || src.height, sc = Math.min(1, maxDim / Math.max(sw, sh));
    const w = Math.round(sw * sc), h = Math.round(sh * sc), c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(src, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2];
    return { g, w, h, c };
  }
  function findMarks(img, th) {
    const { g, w, h } = img, I = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let s = 0; for (let x = 0; x < w; x++) { s += g[y * w + x]; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + s; } }
    const R = Math.max(15, Math.round(Math.min(w, h) / 14)), mean = (x, y) => { const xa = Math.max(0, x - R), ya = Math.max(0, y - R), xb = Math.min(w, x + R + 1), yb = Math.min(h, y + R + 1); return (I[yb * (w + 1) + xb] - I[ya * (w + 1) + xb] - I[yb * (w + 1) + xa] + I[ya * (w + 1) + xa]) / ((xb - xa) * (yb - ya)); };
    const dark = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = g[y * w + x]; dark[y * w + x] = v < (th || 0.5) * mean(x, y) && v < (th ? 150 : 130) ? 1 : 0; }
    const seen = new Uint8Array(w * h), comps = [], st = [], minA = (Math.min(w, h) * 0.012) ** 2, maxA = (Math.min(w, h) * 0.09) ** 2;
    for (let i = 0; i < w * h; i++) {
      if (!dark[i] || seen[i]) continue; let n = 0, sx = 0, sy = 0, a = [1e9, 0], b = [-1e9, 0], c = [-1e9, 0], d = [1e9, 0]; st.length = 0; st.push(i); seen[i] = 1;
      let p1 = null, p2 = null, p3 = null, p4 = null;
      while (st.length) { const k = st.pop(), x = k % w, y = (k - x) / w; n++; sx += x; sy += y;
        if (x + y < a[0]) { a = [x + y, 0]; p1 = [x, y]; } if (x + y > b[0]) { b = [x + y, 0]; p2 = [x, y]; } if (x - y > c[0]) { c = [x - y, 0]; p3 = [x, y]; } if (x - y < d[0]) { d = [x - y, 0]; p4 = [x, y]; }
        if (n > maxA * 1.2) break;
        for (const k2 of [k - 1, k + 1, k - w, k + w]) if (k2 >= 0 && k2 < w * h && !seen[k2] && dark[k2] && Math.abs((k2 % w) - x) <= 1) { seen[k2] = 1; st.push(k2); } }
      if (n < minA || n > maxA) continue;
      const quad = [p1, p3, p2, p4], qa = Math.abs(quad.reduce((s, p, j) => { const q = quad[(j + 1) % 4]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
      const ratio = n / Math.max(1, qa), side1 = Math.hypot(p3[0] - p1[0], p3[1] - p1[1]), side2 = Math.hypot(p4[0] - p1[0], p4[1] - p1[1]);
      if (ratio > 0.82 && ratio < 1.4 && side1 / side2 > 0.55 && side1 / side2 < 1.8) comps.push({ x: sx / n, y: sy / n, n, sq: side1 / side2 > 0.72 && side1 / side2 < 1.39 });
    }
    if (comps.length < 3) return null;
    // the 4 corner squares are the biggest square blobs: drop the small ones (ID squares, letters, dots)
    const sqs = comps.filter(c => c.sq), big = sqs.length ? Math.max(...sqs.map(c => c.n)) : 0, cand = big ? sqs.filter(c => c.n >= big * 0.4) : comps;
    if (cand.length < 3) return null;
    const pick = f => cand.reduce((m, c) => f(c) > f(m) ? c : m);
    let tl = pick(c => -(c.x + c.y)), br = pick(c => c.x + c.y), tr = pick(c => c.x - c.y), bl = pick(c => c.y - c.x);
    // the four corners must make a near-rectangle; if one is wrong or hidden (finger, shadow, a filled circle near the edge), rebuild it from the other three
    const cosAt = (p, a, b) => { const ux = a.x - p.x, uy = a.y - p.y, vx = b.x - p.x, vy = b.y - p.y; return Math.abs(ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1); };
    const square4 = () => new Set([tl, tr, bl, br]).size === 4 && Math.max(cosAt(tl, tr, bl), cosAt(tr, tl, br), cosAt(br, tr, bl), cosAt(bl, tl, br)) < 0.22;
    if (!square4()) {
      const opts = [['tl', tr, bl, br, cosAt(br, tr, bl)], ['tr', tl, br, bl, cosAt(bl, tl, br)], ['bl', tl, br, tr, cosAt(tr, tl, br)], ['br', tr, bl, tl, cosAt(tl, tr, bl)]]
        .filter(o => new Set([o[1], o[2], o[3]]).size === 3).sort((a, b) => a[4] - b[4]);
      if (!opts.length || opts[0][4] > 0.2) return null;
      const [k, A, B, C] = opts[0], miss = { x: A.x + B.x - C.x, y: A.y + B.y - C.y, n: C.n };   // the missing corner = sum of its two neighbours - the opposite one
      if (miss.x < -w * 0.15 || miss.x > w * 1.15 || miss.y < -h * 0.15 || miss.y > h * 1.15) return null;
      if (k === 'tl') tl = miss; else if (k === 'tr') tr = miss; else if (k === 'bl') bl = miss; else br = miss;
    }
    // sanity: proportions of an A4 page
    const wTop = Math.hypot(tr.x - tl.x, tr.y - tl.y), hLeft = Math.hypot(bl.x - tl.x, bl.y - tl.y), ratio = hLeft / wTop;
    if (ratio < 1.2 || ratio > 2.0 || wTop < w * 0.25) return null;
    const sizes = [tl, tr, bl, br].map(c => c.n); if (Math.min(...sizes) < Math.max(...sizes) * 0.35) return null;
    return [tl, tr, bl, br].map(c => [c.x, c.y]);
  }
  function darkness(img, map, b, scale) { // inner disk vs ring just outside the circle
    const { g, w, h } = img, [cx, cy] = map(b.x, b.y), [ex] = map(b.x + b.r, b.y), rp = Math.max(2, Math.abs(ex - cx));
    let si = 0, ni = 0, so = 0, no = 0; const R2 = rp * 1.9;
    for (let y = Math.floor(cy - R2); y <= cy + R2; y++) for (let x = Math.floor(cx - R2); x <= cx + R2; x++) {
      if (x < 0 || y < 0 || x >= w || y >= h) continue; const d = Math.hypot(x - cx, y - cy), v = g[y * w + x];
      if (d <= rp * (scale || 0.72)) { si += v; ni++; } else if (d >= rp * 1.35 && d <= rp * 1.85) { so += v; no++; }
    }
    if (!ni || !no) return 0; const white = Math.max(60, so / no); return Math.max(0, Math.min(1, 1 - (si / ni) / white));
  }
  const FILL = 0.42, DOUBT = 0.24;
  /* thresholds measured on each sheet: light pens, half-filled circles and dark photos all work.
     base = an empty circle on THIS sheet (with its printed letter); full = a typical filled circle on THIS sheet. */
  function calibrate(all) {
    const v = all.flat().slice().sort((a, b) => a - b); if (!v.length) return { fill: FILL, doubt: DOUBT, base: 0 };
    const base = v[Math.floor(v.length * 0.35)], maxs = all.map(ds => Math.max(...ds)).filter(m => m > base + 0.12).sort((a, b) => a - b);
    const full = maxs.length ? maxs[Math.floor(maxs.length / 2)] : base + 0.5, span = Math.max(0.2, full - base);
    return { base, full, fill: Math.min(FILL, Math.max(base + 0.1, base + 0.42 * span)), doubt: Math.min(DOUBT, Math.max(base + 0.06, base + 0.22 * span)) };
  }
  // -> {a: index | -1 blank | [i,j] several marked, doubt, multi}. Several marked = wrong (rule of the test): no question asked.
  function choose(ds, T) {
    T = T || { fill: FILL, doubt: DOUBT };
    const idx = ds.map((d, i) => [d, i]).sort((a, b) => b[0] - a[0]), [d1, i1] = idx[0], d2 = idx[1] ? idx[1][0] : 0;
    if (d1 < T.doubt) return { a: -1, doubt: false };
    const marked = idx.filter(x => x[0] >= T.fill * 0.85 && x[0] >= d1 * 0.6);
    if (marked.length > 1) return { a: marked.map(x => x[1]).sort(), doubt: false, multi: true };
    if (d1 < T.fill) return { a: i1, doubt: true };
    return { a: i1, doubt: d2 >= T.doubt && d2 > d1 * 0.55 };
  }
  /* read one image (video frame, img or canvas) -> raw reading or null */
  function read(src, g, maxDim) {
    const img = grayFrom(src, maxDim || 1600); let m = findMarks(img); if (!m) m = findMarks(img, 0.62); if (!m) return null;
    const map = homography(MARKS, m);
    const raw = g.qs.map(q => q.b.map(b => darkness(img, map, b))), T = calibrate(raw);
    const qs = raw.map(ds => ({ ...choose(ds, T), ds }));
    // trainee number: 8 printed squares (black = 1); threshold halfway between the lightest and darkest square of this sheet
    const bitsD = g.bits.map(b => darkness(img, map, { x: b.x, y: b.y, r: b.s / 2 }, 0.55)), hi = Math.max(...bitsD), lo = Math.min(...bitsD), cut = hi - lo > 0.3 ? (hi + lo) / 2 : 0.5;
    const bitsOn = bitsD.filter(d => d > cut).length, no = parseInt(bitsD.map(d => d > cut ? 1 : 0).join(''), 2);
    let num = null, numDoubt = false;
    if (bitsOn && hi - lo > 0.3 && bitsD.every(d => Math.abs(d - cut) > (hi - lo) * 0.18)) num = no;
    else { const t = choose(g.tens.map(b => darkness(img, map, b)), T), u = choose(g.units.map(b => darkness(img, map, b)), T);
      if (typeof t.a === 'number' && t.a >= 0 && typeof u.a === 'number' && u.a >= 0) { num = t.a * 10 + u.a; numDoubt = t.doubt || u.doubt; } }
    const v = choose(g.ver.map(b => darkness(img, map, b)), T);
    let w = null, wDoubt = false;
    if (g.wr) { const whole = g.wr.b.filter(b => !b.half), c = choose(whole.map(b => darkness(img, map, b)), T), half = darkness(img, map, g.wr.b.find(b => b.half));
      if (typeof c.a === 'number' && c.a >= 0) { w = whole[c.a].v + (half >= T.fill ? 0.5 : 0); wDoubt = c.doubt || (half >= T.doubt && half < T.fill); } else if (Array.isArray(c.a)) wDoubt = true; }
    const blanks = qs.filter(q => q.a === -1).length, multis = qs.filter(q => q.multi).length;
    let code = null; if (g.code) { const cd = g.code.map(b => darkness(img, map, { x: b.x, y: b.y, r: b.s / 2 }, 0.55)), ch = Math.max(...cd), cl = Math.min(...cd);
      if (ch - cl > 0.3) code = parseInt(cd.map(d => d > (ch + cl) / 2 ? 1 : 0).join(''), 2); }
    return { marks: m, qs, num, numDoubt, ver: typeof v.a === 'number' && v.a >= 0 ? v.a : null, verDoubt: v.doubt || Array.isArray(v.a), verMissing: v.a === -1, verMulti: Array.isArray(v.a), w, wDoubt, size: [img.w, img.h], blanks, multis, code, T, view: { c: img.c, map } };
  }
  /* close-up of a part of the sheet (mm box) from the image that was read: doubtful answers, unreadable trainee */
  function crop(rd, x, y, w, h, outW) {
    if (!rd || !rd.view) return null; const { c, map } = rd.view, P = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => map(a, b));
    const X0 = Math.max(0, Math.min(...P.map(p => p[0]))), Y0 = Math.max(0, Math.min(...P.map(p => p[1]))), X1 = Math.min(c.width, Math.max(...P.map(p => p[0]))), Y1 = Math.min(c.height, Math.max(...P.map(p => p[1])));
    if (X1 - X0 < 4 || Y1 - Y0 < 4) return null; const o = document.createElement('canvas'), sc = (outW || 320) / (X1 - X0); o.width = Math.round((X1 - X0) * sc); o.height = Math.round((Y1 - Y0) * sc);
    o.getContext('2d').drawImage(c, X0, Y0, X1 - X0, Y1 - Y0, 0, 0, o.width, o.height); return o;
  }
  /* mark a reading against the keys: keys = {A: [idx...], B: [...]} */
  function score(rd, keys, plan, sections, override) {
    const v = override && override.ver != null ? override.ver : rd.ver == null ? 0 : rd.ver, key = keys[v === 1 ? 'B' : 'A'] || keys.A, qs = [];
    let right = 0;
    rd.qs.forEach((q, i) => { const a = override && override[i] !== undefined ? override[i] : q.a, ok = typeof a === 'number' && a >= 0 && a === key[i]; if (ok) right++; qs.push({ a, key: key[i], ok, multi: Array.isArray(a), blank: a === -1, doubt: q.doubt && !(override && override[i] !== undefined) && key[i] >= 0, nokey: key[i] < 0 }); });
    const mcq = right * plan.pts, w = override && override.w !== undefined ? override.w : rd.w, total = mcq + (plan.writing ? (w || 0) : 0);
    return { qs, right, mcq, w, total, ver: v };
  }
  return { geom, svg, read, crop, score, planOf, nQ, maxOf, DEFAULT_PLAN, SKILL_NAME, MARKS };
})();
