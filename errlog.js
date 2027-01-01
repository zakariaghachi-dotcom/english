/* Error reports (3.9.1): when something breaks in the app or on the trainee page, a short report goes to the
   sync script, which keeps it in Drive › OFPPT Hub › error-reports.json. Only the error message, the file and
   line, the screen (no ids of trainees), the version and the phone type: no names, no marks, no data.
   At most 5 reports per page load; the same error is sent once. Offline → kept (max 5) and sent later. */
(function () {
  var sent = 0, seen = {}, QK = 'err.q';
  var IGNORE = /ResizeObserver loop|^Script error\.?$|Failed to fetch|NetworkError|Load failed|AbortError|The operation was aborted|network error|QuotaExceeded.*cache/i;
  function api() {
    var ks = ['hub.api', 'st.api'];
    for (var i = 0; i < ks.length; i++) {
      try { var v = JSON.parse(localStorage.getItem(ks[i]) || 'null'); if (typeof v === 'string' && /^https:\/\/script\.google(usercontent)?\.com\//.test(v)) return v; } catch (e) { }
    }
    return null;
  }
  function clean(s, l) { return String(s == null ? '' : s).replace(/https?:\/\/[^\s)'"]*\/([^\/\s)'"?#]+)(\?[^\s)'"]*)?/g, '$1').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[email]').replace(/\d{7,}/g, '[n]').slice(0, l); }
  function ua() {
    var u = navigator.userAgent || '', os = /iPhone|iPad/.test(u) ? 'iOS' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Other';
    var br = /Edg\//.test(u) ? 'Edge' : /CriOS|Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : /Firefox/.test(u) ? 'Firefox' : 'Other';
    var app = window.Capacitor || /wv\)/.test(u) ? ' app' : (window.matchMedia && matchMedia('(display-mode: standalone)').matches ? ' installed' : '');
    return os + ' · ' + br + app;
  }
  function route() { var h = location.hash || ''; return /^#\//.test(h) ? h.split(/[?&]/)[0].slice(0, 60) : ''; }
  function queue(b) { try { var q = JSON.parse(localStorage.getItem(QK) || '[]'); if (q.length < 5) q.push(b); localStorage.setItem(QK, JSON.stringify(q)); } catch (e) { } }
  function post(b) {
    var a = api(); if (!a || !navigator.onLine) return queue(b);
    try { fetch(a, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(b), keepalive: true }).catch(function () { queue(b); }); } catch (e) { queue(b); }
  }
  function flush() {
    var a = api(); if (!a || !navigator.onLine) return;
    try { var q = JSON.parse(localStorage.getItem(QK) || '[]'); localStorage.removeItem(QK); q.forEach(post); } catch (e) { }
  }
  function report(msg, file, line, col, stack) {
    msg = String(msg || ''); if (!msg || IGNORE.test(msg) || sent >= 5) return;
    var s = clean(file, 60) + (line ? ':' + line + ':' + (col || 0) : ''), k = msg + '|' + s; if (seen[k]) return; seen[k] = 1; sent++;
    var st = String(stack || '').split('\n').slice(0, 5).join(' | ');
    post({ action: 'errlog', e: { m: clean(msg, 300), s: s, st: clean(st, 400), r: route(), p: /student/.test(location.pathname) ? 'trainee' : 'app', v: typeof APP_VERSION !== 'undefined' ? APP_VERSION : (window.ST_VERSION || ''), ua: ua() } });
  }
  window.addEventListener('error', function (e) {
    if (e && e.target && e.target !== window) return; /* a picture or file that did not load: not a bug */
    report(e.message, e.filename, e.lineno, e.colno, e.error && e.error.stack);
  });
  window.addEventListener('unhandledrejection', function (e) {
    var r = e.reason, m = r && r.message ? r.message : String(r);
    if (r && r.name === 'AbortError') return;
    report('Promise: ' + m, '', 0, 0, r && r.stack);
  });
  window.addEventListener('online', flush);
  setTimeout(flush, 4000);
  window.hubReportError = report; /* for tests */
})();
