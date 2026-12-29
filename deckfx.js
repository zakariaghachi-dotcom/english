/* OFPPT Hub 3.8 — lesson animations, kept professional.
   One style of movement, nothing longer than half a second, no sound, no flying text.
   - step-by-step reveal: list steps (ol/ul.steps), children of [data-reveal] and any .rv element appear one per "next"
   - smooth slide change (fade and short slide, direction follows the navigation)
   - <mark> / b.hl: highlight sweeps in (grammar, key phrases)
   - dialogue: the line being read is highlighted, the others are dimmed, the line scrolls into view
   - timer: slim progress bar, orange in the last minute
   - answers: correct option pops, feedback slides in, sorted rows check one after the other
   Off when the device asks for reduced motion, when the app setting is off, or with the A key (standalone). Print stays static.
   Injected by the app into every lesson (old ones too) and built into new lessons by tools/lesson/build_deck.py. */
function deckFx(o) {
  'use strict';
  if (window.__deckfx) return; window.__deckfx = 1; o = o || {};
  const d = document, root = d.documentElement, slides = [...d.querySelectorAll('.slide')];
  if (!slides.length) return;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let anim = o.anim !== undefined ? !!o.anim : (() => { try { return localStorage.getItem('deck.anim') !== '0'; } catch (e) { return true; } })();
  if (reduce) anim = false;
  const css = `
.fx .slide.on{animation:fxIn .32s cubic-bezier(.2,.7,.2,1) both}
.fx[data-fxdir="-1"] .slide.on{animation-name:fxBack}
@keyframes fxIn{from{opacity:0;transform:translateX(18px)}}
@keyframes fxBack{from{opacity:0;transform:translateX(-18px)}}
@keyframes fxUp{from{opacity:0;transform:translateY(10px)}}
@keyframes fxPop{0%{transform:scale(1)}45%{transform:scale(1.045)}100%{transform:scale(1)}}
@keyframes fxSweep{to{background-size:100% 42%}}
.fx .slide.on .card,.fx .slide.on .mcq,.fx .slide.on .role,.fx .slide.on .pstep,.fx .slide.on .note{animation:fxUp .4s cubic-bezier(.2,.7,.2,1) both}
.fx .slide.on .grid2>:nth-child(2),.fx .slide.on .grid4>:nth-child(2),.fx .slide.on .path>:nth-child(2){animation-delay:.07s}
.fx .slide.on .grid2>:nth-child(3),.fx .slide.on .grid4>:nth-child(3),.fx .slide.on .path>:nth-child(3){animation-delay:.14s}
.fx .slide.on .grid2>:nth-child(n+4),.fx .slide.on .grid4>:nth-child(n+4),.fx .slide.on .path>:nth-child(n+4){animation-delay:.2s}
.fx .fx-h{opacity:0!important;transform:translateY(8px);pointer-events:none}
.fx-in{transition:opacity .35s ease,transform .35s cubic-bezier(.2,.7,.2,1)}
.fx .fx-next{position:relative}
.fx .fx-hint{position:fixed;left:50%;transform:translateX(-50%);bottom:64px;font:600 12px/1 Inter,system-ui,sans-serif;color:#fff;background:rgba(20,72,78,.82);border-radius:99px;padding:7px 12px;opacity:0;transition:opacity .3s;pointer-events:none;z-index:50}
.fx .fx-hint.on{opacity:1}
mark,b.hl{background:linear-gradient(transparent 58%,rgba(240,122,73,.35) 0);color:inherit;padding:0 .08em;border-radius:2px}
.fx .slide.on mark,.fx .slide.on b.hl{background:linear-gradient(rgba(240,122,73,.35),rgba(240,122,73,.35)) no-repeat 0 88%/0% 42%;animation:fxSweep .5s .35s ease-out forwards}
.fx .script .ln{transition:opacity .3s,background-color .3s,transform .3s}
.fx .script.fx-play .ln{opacity:.42}
.fx .script.fx-play .ln.speak{opacity:1;transform:translateX(4px);background-color:rgba(31,122,128,.12);border-radius:10px}
.tmr .fx-bar{position:absolute;left:10px;right:10px;bottom:5px;height:3px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden}
.tmr .fx-bar b{display:block;height:100%;width:100%;background:#7FD3C9;transition:width .9s linear,background-color .3s}
.tmr.last .fx-bar b{background:#F07A49}
.tmr{position:fixed}
.fx .opt.ok{animation:fxPop .35s ease}
.fx .fb.ok,.fx .fb.no{animation:fxUp .3s ease both}
.fx .srt.ok,.fx .srt.no{animation:fxPop .3s ease both}
.fx .srt:nth-child(2){animation-delay:.05s}.fx .srt:nth-child(3){animation-delay:.1s}.fx .srt:nth-child(4){animation-delay:.15s}.fx .srt:nth-child(5){animation-delay:.2s}.fx .srt:nth-child(6){animation-delay:.25s}.fx .srt:nth-child(n+7){animation-delay:.3s}
@media print{.fx .fx-h{opacity:1!important;transform:none!important}.fx .slide.on,.fx .slide.on *{animation:none!important}.fx-hint,.fx-bar{display:none!important}}
@media (prefers-reduced-motion:reduce){.fx *{animation:none!important;transition:none!important}}`;
  const st = d.createElement('style'); st.id = 'deckfx-css'; st.textContent = css; d.head.appendChild(st);
  const hint = d.createElement('div'); hint.className = 'fx-hint'; hint.textContent = 'Next point →'; d.body.appendChild(hint);
  const SEL = 'ol.steps>li,ul.steps>li,[data-reveal]>*,.rv';
  const items = s => [...s.querySelectorAll(SEL)].filter(x => !x.closest('.fb,.slip.form'));
  const curSlide = () => slides.find(x => x.classList.contains('on'));
  const hidden = () => { const s = curSlide(); return s ? items(s).filter(x => x.classList.contains('fx-h')) : []; };
  let hintT;
  const showHint = () => { clearTimeout(hintT); const n = hidden().length; hint.classList.toggle('on', anim && n > 0); if (n) hintT = setTimeout(() => hint.classList.remove('on'), 2200); };
  function enter(s, back) {
    const L = items(s);
    L.forEach(x => { x.classList.add('fx-in'); x.classList.toggle('fx-h', anim && !back); });
    if (anim && !back && L.length) L[0].classList.remove('fx-h');   // the first point is there at once
    s.querySelectorAll('mark,b.hl').forEach(m => { m.style.animation = 'none'; void m.offsetWidth; m.style.animation = ''; });
    showHint();
  }
  function setAnim(on) {
    anim = on && !reduce; root.classList.toggle('fx', anim);
    if (!anim) d.querySelectorAll('.fx-h').forEach(x => x.classList.remove('fx-h'));
    try { localStorage.setItem('deck.anim', anim ? '1' : '0'); } catch (e) { }
  }
  window.deckFxSet = setAnim;
  setAnim(anim);
  function revealOne() { const h = hidden(); if (!anim || !h.length) return false; h[0].classList.remove('fx-h'); showHint(); return true; }
  window.deckFxReveal = revealOne;
  d.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#nextBtn'); if (b && revealOne()) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  window.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if ((e.key === 'a' || e.key === 'A') && !e.ctrlKey && !e.metaKey && o.anim === undefined) { setAnim(!anim); return; }
    if ((e.key === 'ArrowRight' || e.key === 'PageDown') && revealOne()) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  let last = slides.findIndex(x => x.classList.contains('on'));
  const mo = new MutationObserver(() => {
    const i = slides.findIndex(x => x.classList.contains('on')); if (i < 0 || i === last) return;
    const back = last >= 0 && i < last; root.dataset.fxdir = back ? '-1' : '1'; last = i; enter(slides[i], back);
  });
  slides.forEach(s => mo.observe(s, { attributes: true, attributeFilter: ['class'] }));
  if (last >= 0) enter(slides[last], false);
  /* dialogue lines */
  const lo = new MutationObserver(recs => {
    for (const r of recs) { const ln = r.target, sc = ln.closest('.script'); if (!sc) continue;
      const any = sc.querySelector('.ln.speak'); sc.classList.toggle('fx-play', !!any);
      if (ln.classList.contains('speak') && anim) try { ln.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { } }
  });
  d.querySelectorAll('.script .ln').forEach(l => lo.observe(l, { attributes: true, attributeFilter: ['class'] }));
  if (window.speechSynthesis) setInterval(() => { if (!speechSynthesis.speaking) d.querySelectorAll('.script.fx-play').forEach(s => { s.classList.remove('fx-play'); s.querySelectorAll('.ln.speak').forEach(l => l.classList.remove('speak')); }); }, 1500);
  /* timer bar */
  const T = d.getElementById('tmr');
  if (T) {
    const bar = d.createElement('i'); bar.className = 'fx-bar'; bar.innerHTML = '<b></b>'; T.appendChild(bar); T.style.paddingBottom = '12px';
    let total = 0; const secs = t => { const m = /(\d+):(\d+)/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : 0; };
    d.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-timer]'); if (b) total = +b.dataset.timer; if (e.target.dataset && e.target.dataset.t === 'plus') total += 60; });
    setInterval(() => { if (T.hidden || !total) return; const left = secs(T.querySelector('.tv').textContent); bar.firstChild.style.width = Math.max(0, Math.min(100, left / total * 100)) + '%'; }, 500);
  }
}
if (typeof document !== 'undefined' && document.getElementById('nextBtn') && document.querySelector('.slide')) deckFx();
