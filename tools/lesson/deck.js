(function(){
'use strict';
const S=[...document.querySelectorAll('.slide')], $=s=>document.querySelector(s);
let cur=0;
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
function show(i){
  cur=Math.max(0,Math.min(S.length-1,i));
  S.forEach((s,k)=>s.classList.toggle('on',k===cur));
  const p=S[cur].dataset.part, keys=Object.keys(DATA.parts);
  document.querySelectorAll('.ag').forEach(a=>{const k=keys.indexOf(a.dataset.go);a.classList.toggle('on',a.dataset.go===p);a.classList.toggle('done',k<keys.indexOf(p));});
  $('#slideNum').textContent=cur+1; $('#slideTotal').textContent=S.length; $('#slidePart').textContent=DATA.parts[p]||'';
  $('main').scrollTop=0; try{history.replaceState(null,'','#'+(cur+1));}catch(e){}
}
$('#prevBtn').onclick=()=>show(cur-1); $('#nextBtn').onclick=()=>show(cur+1);
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return; if(e.key==='ArrowRight'||e.key==='PageDown')show(cur+1); if(e.key==='ArrowLeft'||e.key==='PageUp')show(cur-1);});
document.querySelectorAll('.ag').forEach(a=>a.onclick=()=>show(S.findIndex(s=>s.dataset.part===a.dataset.go)));

/* MCQ + relay rounds */
document.addEventListener('click',e=>{
  const o=e.target.closest('.opt'); if(!o)return;
  const box=o.closest('.mcq,.round'), c=+box.dataset.c, i=+o.dataset.i, fb=box.querySelector('.fb');
  box.querySelectorAll('.opt').forEach(x=>x.classList.remove('ok','no'));
  o.classList.add(i===c?'ok':'no');
  if(i===c){fb.className='fb ok';fb.textContent='Correct!'+(box.dataset.why?' '+box.dataset.why:'');}
  else{fb.className='fb no';fb.textContent='Not quite — try again.';}
});
/* relay navigation */
document.querySelectorAll('.relay').forEach(r=>{const R=[...r.querySelectorAll('.round')];let k=0;const go=n=>{k=Math.max(0,Math.min(R.length-1,n));R.forEach((x,j)=>x.classList.toggle('on',j===k));};go(0);
  r.querySelectorAll('[data-relay]').forEach(b=>b.onclick=()=>go(k+ +b.dataset.relay));});
/* slip check */
document.addEventListener('click',e=>{
  const c=e.target.closest('[data-checkslip],[data-showslip]'); if(!c)return;
  const f=document.querySelector(`[data-form="${c.dataset.checkslip||c.dataset.showslip}"]`); let ok=0,n=0;
  f.querySelectorAll('input').forEach(inp=>{n++; if(c.dataset.showslip){inp.value=inp.dataset.ans;inp.className='ok';ok++;return;}
    const a=norm(inp.dataset.ans), v=norm(inp.value);
    const good = inp.dataset.key==='message' ? (/thursday/.test(v)&&(/late|delay/.test(v)||/paper|deliver/.test(v))) : inp.dataset.key==='urgent' ? /^(yes|y|oui)/.test(v) : (v===a || (v.length>4 && a.includes(v)));
    inp.className=good?'ok':'no'; if(good)ok++;});
  const fb=f.querySelector('.fb'); fb.className='fb '+(ok>=4?'ok':'no'); fb.textContent=`${ok} / ${n} details correct`+(ok>=4?' — objective reached!':' — listen again for the red lines.');
});
/* sorting */
document.addEventListener('click',e=>{
  const c=e.target.closest('[data-checksort]'); if(!c)return; const sl=c.closest('.slide'); let ok=0,n=0;
  sl.querySelectorAll('.srt').forEach(r=>{n++;const s=r.querySelector('select');const g=s.value!==''&&s.value===s.dataset.ans;r.classList.toggle('ok',g);r.classList.toggle('no',!g);if(g)ok++;});
  const fb=sl.querySelector('.fb');fb.className='fb '+(ok===n?'ok':'no');fb.textContent=`${ok} / ${n} correct`;
});
/* essence word count */
document.querySelectorAll('.ess').forEach(t=>t.addEventListener('input',()=>{const n=t.value.trim()?t.value.trim().split(/\s+/).length:0;const w=t.parentElement.querySelector('.wc');w.querySelector('b').textContent=n;w.classList.toggle('ok',n===12);}));

/* speech (sample only: in the app the audio comes from Gemini) */
const synth=window.speechSynthesis; let voices=[];
const loadV=()=>{voices=(synth&&synth.getVoices()||[]).filter(v=>/^en/i.test(v.lang));}; if(synth){loadV();synth.onvoiceschanged=loadV;}
function pick(name){if(!voices.length)return null;const fem=/sara|laila|imane|nadia/i.test(name);
  const f=voices.filter(v=>/female|zira|susan|hazel|libby|sonia|samantha|karen|serena|victoria|google uk english female/i.test(v.name));
  const m=voices.filter(v=>/male|david|george|ryan|daniel|thomas|google uk english male/i.test(v.name)&&!/female/i.test(v.name));
  return (fem?(f[0]||voices[0]):(m[0]||voices[1]||voices[0]));}
function play(key,rate){
  if(!synth){alert('Your browser has no speech voices. In the app, the audio comes from Gemini.');return;}
  synth.cancel(); const lines=DATA[key]; const lnEls=[...document.querySelectorAll('.slide.on .ln')];
  lines.forEach(([who,txt],i)=>{const u=new SpeechSynthesisUtterance(txt.replace(/\.\.\./g,',')); const v=pick(who); if(v)u.voice=v; u.lang='en-GB';
    u.rate=(rate||(key==='fast'?1.35:key==='slow'?0.78:0.95)); u.pitch=/sara|laila|imane/i.test(who)?1.1:0.9;
    u.onstart=()=>lnEls.forEach((l,k)=>l.classList.toggle('speak',k===i)); synth.speak(u);});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-play],[data-say]'); if(!b)return; play(b.dataset.play||b.dataset.say, b.dataset.rate?+b.dataset.rate:0);});

/* timer */
const T=$('#tmr'), TV=T.querySelector('.tv'); let left=0,iv=null,paused=false;
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
function beep(){try{const a=new (window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator();o.frequency.value=880;o.connect(a.destination);o.start();setTimeout(()=>{o.stop();a.close();},600);}catch(e){}}
function tick(){if(paused)return;left--;TV.textContent=fmt(Math.max(0,left));T.classList.toggle('last',left<=60);if(left<=0){clearInterval(iv);iv=null;beep();}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-timer]');if(!b)return;left=+b.dataset.timer;paused=false;T.hidden=false;TV.textContent=fmt(left);T.classList.remove('last');clearInterval(iv);iv=setInterval(tick,1000);});
T.addEventListener('click',e=>{const t=e.target.dataset.t;if(t==='pause'){paused=!paused;e.target.textContent=paused?'Go':'Pause';}if(t==='plus'){left+=60;TV.textContent=fmt(left);}if(t==='close'){clearInterval(iv);iv=null;T.hidden=true;}});

/* team scoreboard (kept in memory for the session) */
const SB=$('#sb'), SL=SB.querySelector('.sbl'); let teams=[['Team 1',0],['Team 2',0],['Team 3',0],['Team 4',0],['Team 5',0],['Team 6',0]];
function drawSB(){SL.innerHTML=teams.map((t,i)=>`<div class="sbr"><input value="${t[0]}" data-tn="${i}"><button data-sp="${i}|-1">−</button><b>${t[1]}</b><button data-sp="${i}|1">+1</button><button data-sp="${i}|2">+2</button></div>`).join('');}
document.addEventListener('click',e=>{if(e.target.closest('[data-sb]')){SB.hidden=!SB.hidden;drawSB();}
  if(e.target.closest('[data-sbx]'))SB.hidden=true;
  const p=e.target.closest('[data-sp]');if(p){const[i,d]=p.dataset.sp.split('|');teams[+i][1]=Math.max(0,teams[+i][1]+ +d);drawSB();}
  if(e.target.closest('[data-sbadd]')){teams.push(['Team '+(teams.length+1),0]);drawSB();}
  if(e.target.closest('[data-sbreset]')){teams.forEach(t=>t[1]=0);drawSB();}});
SL.addEventListener('input',e=>{const i=e.target.dataset.tn;if(i!=null)teams[+i][0]=e.target.value;});

const h=parseInt((location.hash||'').slice(1),10); show(h>0?h-1:0);
})();
