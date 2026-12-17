/* =====================================================
   HELLO WORLD — 세공 미니게임 (제작 › 세공)
   「세공」/「감정」을 누르면 바로 완성되지 않고 직접 만듦
   1) 원석 깎기: 바깥 고리를 도는 끌이 빛나는 칸에 올 때 「깎기」(Space) — 면을 3개(감정은 2개) 깎음
   2) 광내기(장신구만): 「광내기」를 누르고 있다가 게이지가 초록 구간에 왔을 때 손을 뗌 (Space를 눌렀다 떼도 됨)
   3) 결과: 완벽 / 좋음 / 보통 / 실패 — 완벽이면 30% 확률로 하나 더 · 실패면 원석이 깨져 없음
   · 재료는 시작할 때 빠지고, 「그만두기」하면 돌려받음 · 「빨리 완성」은 보통 품질
   의존: js/game.js(HW_API: addItems · profExp · getState · toast · itemInfo)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API; if(!API) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SFX=k=>window.SFX&&window.SFX(k);
const GEMC={'자수정':'#8a63d2','청옥':'#2f6bd8','홍옥':'#d8324a','비취':'#2fa36a','금':'#e6b33c','은':'#b9c2cf','구리':'#c87a3a','철':'#7a8090','별':'#ffd54a'};
const colorOf=n=>{ for(const k in GEMC) if(n.includes(k)) return GEMC[k]; return '#5a77ff' };
const GRADE={perfect:'완벽',good:'좋음',ok:'보통',fail:'실패'};
let J=null, raf=0;

function open(rec){
  if(J) return;
  const s=API.getState(); for(const [k,v] of Object.entries(rec.req)) if((s.inv[k]||0)<v) return API.toast(`${k}이(가) 부족해요`);
  /* 한 번에 여러 개: 재료가 되는 만큼 (최대 10개) — 미니게임 한 판의 결과가 전부에 적용 */
  const max=Math.max(1,Math.min(10,...Object.entries(rec.req).map(([k,v])=>Math.floor((s.inv[k]||0)/v))));
  J={rec,phase:max>1?'qty':'cut',qty:1,max,facets:rec.appraise?2:3,cuts:[],res:[],dial:{a:0,last:performance.now()},speed:80+rec.tier*16,col:colorOf(rec.name)};
  let el=$('#hwJewel'); if(!el){ el=document.createElement('div'); el.id='hwJewel'; el.className='hwck hwjw'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
  el.hidden=false; if(J.phase==='cut') begin(); else render();
}
function begin(){
  const neg={}; Object.entries(J.rec.req).forEach(([k,v])=>neg[k]=-v*J.qty); API.addItems(neg); J.paid=true;
  J.phase='cut'; J.dial.last=performance.now(); newTarget(); render(); cancelAnimationFrame(raf); raf=requestAnimationFrame(dialLoop);
}
function close(refund){ cancelAnimationFrame(raf); if(refund&&J&&!J.done&&J.paid){ const g={}; Object.entries(J.rec.req).forEach(([k,v])=>g[k]=v*J.qty); API.addItems(g) } J=null; const el=$('#hwJewel'); if(el){ el.hidden=true; el.innerHTML='' } }

/* ---- 1) 원석 깎기: 끌이 고리를 돌고, 빛나는 칸(각도)에 맞춰 깎기 ---- */
function newTarget(){ const w=Math.max(28,50-J.rec.tier*4)+(window.HW_PX&&window.HW_PX.ls?window.HW_PX.ls('dex'):0); J.target={c:Math.random()*360,w,perfect:w*.55}; J.dial.a=(J.target.c+180)%360 }
function dialLoop(t){
  if(!J||J.phase!=='cut') return;
  const d=J.dial, dt=Math.min(50,t-d.last)/1000; d.last=t; d.a=(d.a+J.speed*dt)%360;
  const el=$('#jwChisel'); if(el) el.setAttribute('transform',`rotate(${d.a.toFixed(1)} 100 100)`);
  raf=requestAnimationFrame(dialLoop);
}
const angDiff=(a,b)=>{ let x=Math.abs(a-b)%360; return x>180?360-x:x };
function cut(){
  if(!J||J.phase!=='cut'||J.wait) return;
  const d=angDiff(J.dial.a,J.target.c), q=d<=J.target.perfect/2?1:d<=J.target.w/2?.7:d<=J.target.w?.3:0;
  J.cuts.push(q); SFX(q>=1?'crit':q>=.7?'hit':'hookMiss');
  flash(q>=1?'완벽한 면!':q>=.7?'좋아요':q>0?'조금 어긋났어요':'빗나갔어요 — 흠집',q>=.7?'ok':'bad');
  if(J.cuts.length>=J.facets){
    J.res.push(J.cuts.reduce((a,b)=>a+b,0)/J.cuts.length); J.wait=true; render();
    setTimeout(()=>{ if(!J) return; J.wait=false; cancelAnimationFrame(raf); if(J.rec.appraise) finish(false); else startPolish() },500);
  } else { newTarget(); render() }
}
/* ---- 2) 광내기: 누르고 있으면 게이지가 차고, 떼는 순간 판정 ---- */
function startPolish(){ J.phase='polish'; const w=Math.max(14,24-J.rec.tier*2), c=55+Math.random()*25; J.pol={v:0,hold:false,good:[c-w,c+w],perfect:[c-w/2,c+w/2],last:performance.now()}; render(); raf=requestAnimationFrame(polLoop) }
function polLoop(t){
  if(!J||J.phase!=='polish') return;
  const p=J.pol, dt=Math.min(50,t-p.last)/1000; p.last=t;
  if(p.hold){ p.v=Math.min(100,p.v+(36+J.rec.tier*6)*dt); if(p.v>=100) return release() }
  const el=$('#jwPol'); if(el) el.style.transform=`scaleX(${(p.v/100).toFixed(3)})`;
  const sh=$('#jwShine'); if(sh) sh.setAttribute('opacity',(p.v/100*.9).toFixed(2));
  raf=requestAnimationFrame(polLoop);
}
function press(){ if(J&&J.phase==='polish'&&!J.pol.done){ J.pol.hold=true; SFX('craft') } }
function release(){
  if(!J||J.phase!=='polish'||!J.pol.hold) return; const p=J.pol; p.hold=false; p.done=true; cancelAnimationFrame(raf);
  const v=p.v; J.polQ=v>=p.perfect[0]&&v<=p.perfect[1]?1:v>=p.good[0]&&v<=p.good[1]?.7:v<p.good[0]?.35:.1;
  J.polTxt=J.polQ===1?'눈부시게 반짝여요':J.polQ>=.7?'잘 닦였어요':v<p.good[0]?'광이 덜 났어요':'너무 문질러 흠집이 났어요';
  finish(false);
}
/* ---- 결과 ---- */
function finish(quick){
  if(!J||!J.paid) return;
  const cutQ=J.res.length?J.res[0]:.6;
  const score=quick?.6:(J.rec.appraise?cutQ:cutQ*.6+(J.polQ||0)*.4);
  const g=quick?'ok':score>=.9?'perfect':score>=.7?'good':score>=.4?'ok':'fail';
  /* 장비(장신구)는 결과 등급이 곧 품질: 완벽 → 희귀(20% 전설) · 좋음 → 고급(10% 희귀) · 보통 → 일반(10% 고급)
     원석 감정은 예전처럼 완벽일 때 30% 확률로 하나 더 */
  const qAble=!J.rec.appraise&&API.qAble&&API.qAble(J.rec.name);
  /* 여러 개를 만들면 하나하나 따로 품질을 굴림 · 실패여도 절반은 건짐 */
  const Q=J.qty||1; let n=g==='fail'?Math.floor(Q/2):Q; if(!qAble&&g==='perfect') for(let i=0;i<Q;i++) if(Math.random()<.3) n++;
  const roll=()=>{ const r=Math.random(); return g==='perfect'?(r<.2?3:2):g==='good'?(r<.1?2:1):(r<.1?1:0) };
  const got={}; let qi=-1;
  for(let i=0;i<n;i++){ let q=0; if(qAble){ q=roll(); qi=Math.max(qi,q) } const it=J.rec.appraise?(J.rec.name==='상급 원석 감정'?(Math.random()<.5?'홍옥 원석':'비취 원석'):(Math.random()<.55?'자수정 원석':'청옥 원석')):(qAble?API.qName(J.rec.name,q):J.rec.name); got[it]=(got[it]||0)+1 }
  if(n) API.addItems(got);
  API.profExp('jewel',(g==='perfect'?22:g==='good'?16:g==='ok'?9:4)*Math.min(Q,5));
  window.HW_ev&&window.HW_ev('craft_jewel',1); SFX(g==='fail'?'hookMiss':'win');
  J.done=true; J.phase='done'; J.result={g,got,qi:qAble&&n?Math.max(0,qi):-1,score:Math.round(score*100)}; render();
}
let flT=0;
function flash(t,k){ const m=$('#jwMsg'); if(m){ m.textContent=t; m.className='hwck-tip jw-msg '+(k||'') } clearTimeout(flT); flT=setTimeout(()=>{ const m2=$('#jwMsg'); if(m2) m2.className='hwck-tip jw-msg' },900) }

/* ---- 그리기 (단색 면만) ---- */
function gemSVG(withDial){
  const c=J.col, n=J.cuts.length, T=J.target;
  const arc=(a0,a1,r)=>{ const p=a=>[100+r*Math.sin(a*Math.PI/180),100-r*Math.cos(a*Math.PI/180)]; const [x0,y0]=p(a0),[x1,y1]=p(a1); return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}` };
  const facets=['M100 46L134 100L100 154Z','M100 46L66 100L100 154Z','M66 100L134 100','M82 72L118 72','M82 128L118 128'];
  return `<svg class="jw-svg" viewBox="0 0 200 200" aria-hidden="true">
    ${withDial?`<circle cx="100" cy="100" r="86" fill="none" stroke="#d9d6cc" stroke-width="12"/>
      <path d="${arc(T.c-T.w,T.c+T.w,86)}" fill="none" stroke="#ffd54a" stroke-width="12"/>
      <path d="${arc(T.c-T.perfect/2,T.c+T.perfect/2,86)}" fill="none" stroke="#2fbf6a" stroke-width="12"/>
      <g id="jwChisel" transform="rotate(${J.dial.a.toFixed(1)} 100 100)"><path d="M100 4L108 24H92Z" fill="#151515"/><rect x="97" y="22" width="6" height="12" fill="#151515"/></g>`:''}
    <path d="M100 46L134 100L100 154L66 100Z" fill="${c}" stroke="#151515" stroke-width="3"/>
    ${facets.slice(0,Math.min(n+(J.phase!=='cut'?5:0),5)).map(d=>`<path d="${d}" fill="${d.includes('Z')?'#ffffff':'none'}" fill-opacity=".18" stroke="#151515" stroke-width="1.6"/>`).join('')}
    <path id="jwShine" d="M88 70L100 58L104 64L92 76Z" fill="#ffffff" opacity="${J.phase==='polish'?((J.pol.v/100)*.9).toFixed(2):J.phase==='done'?.9:0}"/>
  </svg>`;
}
function render(){
  const el=$('#hwJewel'); if(!el||!J) return; const R=J.rec;
  const steps=[R.appraise?'원석 쪼개기':'원석 깎기',...(R.appraise?[]:['광내기'])];
  const cur=J.phase==='cut'?0:J.phase==='polish'?1:steps.length;
  let body='';
  if(J.phase==='qty') body=`<div class="hwck-stage"><small class="eyebrow">몇 개 만들까요?</small><h3>한 번에 만들기</h3>
      <div class="jw-qty"><button class="btn" data-jwq="-1" ${J.qty<=1?'disabled':''}>−</button><b>${J.qty}</b><button class="btn" data-jwq="1" ${J.qty>=J.max?'disabled':''}>+</button><button class="btn sm ghost" data-jwq="max">최대 ${J.max}</button></div>
      <p class="hwck-tip">재료 ${Object.entries(R.req).map(([k,v])=>`${esc(k)} ×${v*J.qty}`).join(' · ')} · 미니게임 한 번으로 ${J.qty}개를 만들어요 (품질은 하나씩 따로)</p>
      <button class="btn solid hwck-act" data-jwstart>시작</button></div>`;
  else if(J.phase==='cut') body=`<div class="hwck-stage"><small class="eyebrow">STEP 1 · ${steps[0]}</small><h3>면 깎기 <em class="mono">${J.cuts.length}/${J.facets}</em></h3>
      <div class="jw-stage">${gemSVG(true)}</div><p class="hwck-tip jw-msg" id="jwMsg">끌이 <b>초록 칸</b>(노란 칸도 괜찮아요)에 왔을 때 깎아요</p>
      <button class="btn solid hwck-act" data-jwcut ${J.wait?'disabled':''}>깎기 (Space)</button></div>`;
  else if(J.phase==='polish'){ const p=J.pol; body=`<div class="hwck-stage"><small class="eyebrow">STEP 2 · 광내기</small><h3>${esc(R.name)} 광내기</h3>
      <div class="jw-stage">${gemSVG(false)}</div>
      <div class="jw-pol"><div class="hwck-gz good" style="left:${p.good[0]}%;width:${p.good[1]-p.good[0]}%"></div><div class="hwck-gz perfect" style="left:${p.perfect[0]}%;width:${p.perfect[1]-p.perfect[0]}%"></div><i id="jwPol"></i></div>
      <p class="hwck-tip jw-msg" id="jwMsg">버튼(또는 Space)을 <b>누르고 있다가</b> 게이지가 초록 구간에 오면 손을 떼요</p>
      <button class="btn solid hwck-act" data-jwpol>누르고 있기 (Space)</button></div>` }
  else { const r=J.result, got=Object.entries(r.got).map(([k,v])=>`<b>${esc(k)} ×${v}</b>`).join(', ');
    body=`<div class="hwck-stage hwck-done ${r.g}"><small class="eyebrow">RESULT · 정확도 ${r.score}%</small><h3>${esc(R.name)} — ${GRADE[r.g]}</h3>
      <div class="jw-stage">${gemSVG(false)}</div>${r.qi>=0?`<p class="jw-q"><span class="q-tag q${r.qi}">${['일반','고급','희귀','전설'][r.qi]} 품질</span>${r.qi?` 일반보다 능력치 약 ${[1,1.3,1.6,2][r.qi]}배`:' — 더 정확하게 하면 고급·희귀·전설이 나와요'}</p>`:''}<p>${got?`${got}을(를) 가방에 넣었어요${Object.values(r.got).reduce((a,b)=>a+b,0)>1?' (보너스!)':''}`:'원석이 깨져 버렸어요…'}</p>${J.polTxt?`<p class="hwck-tip">${esc(J.polTxt)}</p>`:''}
      <button class="btn solid hwck-act" data-jwclose>확인</button></div>` }
  el.innerHTML=`<div class="hwck-card"><div class="hwck-h"><div><small class="mono">JEWELCRAFT · ${'★'.repeat(R.tier)}</small><h2>${esc(R.name)}</h2></div>${J.phase==='done'?'':'<button class="icon-btn" data-jwquit aria-label="그만두기">✕</button>'}</div>
    <ol class="hwck-steps">${steps.map((s,i)=>`<li class="${i<cur?'done':i===cur?'on':''}">${s}</li>`).join('')}</ol>${body}
    ${J.phase==='done'||J.phase==='qty'?'':'<div class="hwck-foot"><button class="btn sm ghost" data-jwquick>빨리 완성 (보통 품질)</button><button class="btn sm ghost" data-jwquit>그만두기 (재료 돌려받기)</button></div>'}</div>`;
}

document.addEventListener('click',e=>{
  const t=e.target.closest('#hwJewel [data-jwcut],#hwJewel [data-jwclose],#hwJewel [data-jwquit],#hwJewel [data-jwquick],#hwJewel [data-jwq],#hwJewel [data-jwstart]'); if(!t||!J) return; const d=t.dataset;
  if(d.jwq){ J.qty=d.jwq==='max'?J.max:Math.max(1,Math.min(J.max,J.qty+(+d.jwq))); render(); return }
  if('jwstart' in d){ begin(); return }
  if('jwcut' in d) cut(); else if('jwclose' in d) close(false);
  else if('jwquit' in d){ close(true); API.toast('세공을 그만두고 재료를 돌려받았어요') }
  else if('jwquick' in d){ cancelAnimationFrame(raf); finish(true) }
});
document.addEventListener('pointerdown',e=>{ if(J&&e.target.closest('#hwJewel [data-jwpol]')){ e.preventDefault(); press() } });
document.addEventListener('pointerup',()=>{ if(J&&J.phase==='polish') release() });
document.addEventListener('keydown',e=>{
  if(!J) return;
  if(e.key===' '||e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); if(e.repeat) return; if(J.phase==='cut') cut(); else if(J.phase==='polish') press(); else if(J.phase==='done') close(false); return }
  if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); if(J.phase==='done') close(false); else { close(true); API.toast('세공을 그만두고 재료를 돌려받았어요') } }
},true);
document.addEventListener('keyup',e=>{ if(J&&J.phase==='polish'&&(e.key===' '||e.key==='Enter')){ e.preventDefault(); release() } },true);
window.HW_JEWELCRAFT={open,get state(){return J}};
})();
