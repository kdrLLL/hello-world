/* =====================================================
   HELLO WORLD — 세공 미니게임 (제작 › 세공)
   1) 깎기: 거친 돌 위를 마우스(손가락)로 문질러 겉돌만 깎아 냄 — 안쪽 보석을 깊이 긁으면 흠집
   2) 닦기(장신구만): 뿌연 보석을 마우스로 문질러 구석까지 닦음
   3) 결과: 완벽 / 좋음 / 보통 / 실패 — 제한 시간 안에 다 하면 자동으로 다음 단계
   · 재료는 시작할 때 빠지고, 「그만두기」하면 돌려받음 · 「빨리 완성」은 보통 품질
   · 여러 개를 한 번에 만들면 개수 × 75% 만큼 경험치
   의존: js/game.js(HW_API: addItems · profExp · qExp · getState · toast · itemInfo)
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
  J={rec,phase:'qty',qty:1,max,res:[],col:colorOf(rec.name)};
  let el=$('#hwJewel'); if(!el){ el=document.createElement('div'); el.id='hwJewel'; el.className='hwck hwjw'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
  el.hidden=false; if(max<=1) begin(); else render();
}
function begin(){
  const neg={}; Object.entries(J.rec.req).forEach(([k,v])=>neg[k]=-v*J.qty); API.addItems(neg); J.paid=true;
  startStage('cut');
}
function close(refund){ cancelAnimationFrame(raf); if(refund&&J&&!J.done&&J.paid){ const g={}; Object.entries(J.rec.req).forEach(([k,v])=>g[k]=v*J.qty); API.addItems(g) } J=null; const el=$('#hwJewel'); if(el){ el.hidden=true; el.innerHTML='' } }

/* ---- 문지르기 공통: 280×280 판을 5px 칸으로 나눠, 지나간 칸을 기록 ---- */
const SZ=280, CE=5, NC=SZ/CE, CX=SZ/2, CY=SZ/2;
const GEM=[[0,-78],[56,-40],[56,34],[0,84],[-56,34],[-56,-40]].map(([x,y])=>[CX+x,CY+y]);
const inPoly=(x,y,P)=>{ let c=false; for(let i=0,j=P.length-1;i<P.length;j=i++){ const [a,b]=P[i],[d,e]=P[j]; if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a) c=!c } return c };
const distEdge=(x,y,P)=>{ let m=1e9; for(let i=0,j=P.length-1;i<P.length;j=i++){ const [a,b]=P[j],[c,d]=P[i], t=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2))); m=Math.min(m,Math.hypot(x-a-(c-a)*t,y-b-(d-b)*t)) } return m };
const brush=()=>(J.phase==='cut'?12:19)+Math.min(6,(window.HW_PX&&window.HW_PX.ls?window.HW_PX.ls('dex'):0)*.25);
function startStage(ph){
  J.phase=ph; J.over=false;
  if(ph==='cut'){ /* 거친 돌: 울퉁불퉁한 바깥 테두리 */
    J.rock=Array.from({length:16},(_,i)=>{ const a=i*Math.PI/8, r=112+Math.random()*20-8; return [CX+Math.sin(a)*r,CY-Math.cos(a)*r] }) }
  const cells=new Map(); J.need=0;
  for(let i=0;i<NC;i++) for(let j=0;j<NC;j++){ const x=i*CE+CE/2, y=j*CE+CE/2, g=inPoly(x,y,GEM), de=distEdge(x,y,GEM);
    if(ph==='cut'){ if(!g&&de>5&&inPoly(x,y,J.rock)){ cells.set(i+','+j,1); J.need++ } else if(g&&de>13) cells.set(i+','+j,2) }
    else if(g){ cells.set(i+','+j,1); J.need++ } }
  J.cells=cells; J.gone=0; J.hurt=0; J.last=null; J.time=(ph==='cut'?(J.rec.appraise?16:22):13)-J.rec.tier; J.end=performance.now()+J.time*1000;
  render(); layer(); cancelAnimationFrame(raf); raf=requestAnimationFrame(tick);
}
const pathOn=(x,P)=>{ x.beginPath(); P.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b)); x.closePath() };
/* 위에 덮인 층(돌 또는 뿌연 막)을 그림. 문지른 곳은 지워짐 */
function layer(){
  const cv=$('#jwCv'); if(!cv) return; const x=cv.getContext('2d'); x.clearRect(0,0,SZ,SZ);
  if(J.phase==='cut'){ pathOn(x,J.rock); x.fillStyle='#8b8a86'; x.fill(); x.lineWidth=3; x.strokeStyle='#151515'; x.stroke();
    x.fillStyle='#a3a29d'; [[70,80,16],[196,74,20],[214,176,15],[84,206,18],[142,40,12],[60,140,11]].forEach(([a,b,r])=>{ x.beginPath(); x.moveTo(a-r,b); x.lineTo(a,b-r*.7); x.lineTo(a+r,b+r*.2); x.lineTo(a,b+r*.8); x.closePath(); x.fill() });
    /* 안쪽 보석 자리는 비워서 어디까지 깎을지 보이게 */
    x.save(); x.globalCompositeOperation='destination-out'; pathOn(x,GEM); x.fill(); x.restore(); }
  else { pathOn(x,GEM); x.fillStyle='#b9b6ad'; x.fill(); x.fillStyle='#a5a299'; [[116,110,14],[168,150,18],[130,190,12],[160,96,10]].forEach(([a,b,r])=>{ x.beginPath(); x.arc(a,b,r,0,7); x.fill() }); }
}
function rubAt(x,y){
  const cv=$('#jwCv'); if(!cv||!J||J.over) return; const c=cv.getContext('2d'), R=brush(), L=J.last||{x,y}, n=Math.max(1,Math.ceil(Math.hypot(x-L.x,y-L.y)/4)); let bad=0;
  c.save(); c.globalCompositeOperation='destination-out'; c.lineCap='round'; c.lineWidth=R*2; c.beginPath(); c.moveTo(L.x,L.y); c.lineTo(x+.01,y); c.stroke(); c.restore();
  for(let k=0;k<=n;k++){ const px=L.x+(x-L.x)*k/n, py=L.y+(y-L.y)*k/n, r=Math.ceil(R/CE), ci=Math.floor(px/CE), cj=Math.floor(py/CE);
    for(let i=ci-r;i<=ci+r;i++) for(let j=cj-r;j<=cj+r;j++){ const key=i+','+j, v=J.cells.get(key); if(!v||Math.hypot(i*CE+CE/2-px,j*CE+CE/2-py)>R) continue; J.cells.delete(key); if(v===1) J.gone++; else { J.hurt++; bad++ } } }
  if(bad){ const g=$('#jwScr'); if(g&&g.childNodes.length<120) g.insertAdjacentHTML('beforeend',`<path d="M${(L.x).toFixed(1)} ${L.y.toFixed(1)}L${(x+.5).toFixed(1)} ${(y+.5).toFixed(1)}" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>`); if(Date.now()-(J.badAt||0)>500){ J.badAt=Date.now(); SFX('hookMiss'); flash('보석 안쪽이 긁혔어요! 바깥 돌만 깎아요','bad') } }
  J.last={x,y}; gauge(); if(J.gone/J.need>=(J.phase==='cut'?.94:.97)) endStage();
}
const pct=()=>Math.min(1,J.gone/Math.max(1,J.need)/(J.phase==='cut'?.94:.97));
function gauge(){ const el=$('#jwBar'); if(el) el.style.width=Math.round(pct()*100)+'%'; const t=$('#jwPct'); if(t) t.textContent=Math.round(pct()*100)+'%' }
function tick(t){ if(!J||(J.phase!=='cut'&&J.phase!=='polish')||J.over) return; const left=(J.end-t)/1000, el=$('#jwTime'); if(el) el.textContent=Math.max(0,left).toFixed(1)+'초'; if(left<=0) return endStage(); raf=requestAnimationFrame(tick) }
function endStage(){
  if(!J||J.over) return; J.over=true; J.rub=false; cancelAnimationFrame(raf); const p=pct(), me=J;
  if(J.phase==='cut'){ const q=Math.max(0,p-Math.min(.6,J.hurt*.004)); J.res=[q]; SFX(q>=.9?'crit':'hit'); flash(q>=.9?'보석이 깨끗하게 드러났어요!':q>=.7?'잘 깎았어요':J.hurt>40?'흠집이 많이 났어요':'겉돌이 남았어요',q>=.7?'ok':'bad'); setTimeout(()=>{ if(J!==me) return; if(J.rec.appraise) finish(false); else startStage('polish') },800) }
  else { J.polQ=p; J.polTxt=p>=.97?'눈부시게 반짝여요':p>=.75?'잘 닦였어요':'아직 뿌연 곳이 남았어요'; flash(J.polTxt,p>=.75?'ok':'bad'); setTimeout(()=>{ if(J===me) finish(false) },700) }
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
  API.profExp('jewel',(g==='perfect'?22:g==='good'?16:g==='ok'?9:4)*API.qExp(Q));
  window.HW_ev&&window.HW_ev('craft_jewel',Q); SFX(g==='fail'?'hookMiss':'win');
  J.done=true; J.phase='done'; J.result={g,got,qi:qAble&&n?Math.max(0,qi):-1,score:Math.round(score*100)}; render();
}
let flT=0;
function flash(t,k){ const m=$('#jwMsg'); if(m){ m.textContent=t; m.className='hwck-tip jw-msg '+(k||'') } clearTimeout(flT); flT=setTimeout(()=>{ const m2=$('#jwMsg'); if(m2) m2.className='hwck-tip jw-msg' },900) }

/* ---- 그리기 (단색 면만) ---- */
function gemSVG(shine){
  const c=J.col, P=GEM.map(p=>p.join(',')).join(' '), q=(a,b)=>`${CX+a},${CY+b}`;
  return `<svg class="jw-gem" viewBox="0 0 ${SZ} ${SZ}" aria-hidden="true"><polygon points="${P}" fill="${c}" stroke="#151515" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="${q(0,-78)} ${q(-56,-40)} ${q(-24,-22)}" fill="#fff" fill-opacity=".38"/><polygon points="${q(0,-78)} ${q(24,-22)} ${q(-24,-22)}" fill="#fff" fill-opacity=".2"/><polygon points="${q(-56,-40)} ${q(-24,-22)} ${q(-24,26)} ${q(-56,34)}" fill="#fff" fill-opacity=".12"/><polygon points="${q(24,-22)} ${q(56,-40)} ${q(56,34)} ${q(24,26)}" fill="#000" fill-opacity=".12"/><polygon points="${q(-24,26)} ${q(24,26)} ${q(0,84)}" fill="#000" fill-opacity=".2"/>
    <g fill="none" stroke="#151515" stroke-width="1.6"><polygon points="${q(-24,-22)} ${q(24,-22)} ${q(24,26)} ${q(-24,26)}"/><path d="M${q(0,-78)}L${q(-24,-22)}M${q(0,-78)}L${q(24,-22)}M${q(-56,-40)}L${q(-24,-22)}M${q(56,-40)}L${q(24,-22)}M${q(-56,34)}L${q(-24,26)}M${q(56,34)}L${q(24,26)}M${q(0,84)}L${q(-24,26)}M${q(0,84)}L${q(24,26)}"/></g><g id="jwScr"></g>
    ${shine?`<g fill="#fff"><path d="M${CX+48} ${CY-84}l5 13 13 5-13 5-5 13-5-13-13-5 13-5z"/><path d="M${CX-62} ${CY+46}l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></g>`:''}</svg>`;
}
function render(){
  const el=$('#hwJewel'); if(!el||!J) return; const R=J.rec;
  const steps=['깎기',...(R.appraise?[]:['닦기'])];
  const cur=J.phase==='cut'?0:J.phase==='polish'?1:steps.length;
  let body='';
  if(J.phase==='qty') body=`<div class="hwck-stage"><small class="eyebrow">몇 개 만들까요?</small><h3>한 번에 만들기</h3>
      <div class="jw-qty"><button class="btn" data-jwq="-1" ${J.qty<=1?'disabled':''}>−</button><b>${J.qty}</b><button class="btn" data-jwq="1" ${J.qty>=J.max?'disabled':''}>+</button><button class="btn sm ghost" data-jwq="max">최대 ${J.max}</button></div>
      <p class="hwck-tip">재료 ${Object.entries(R.req).map(([k,v])=>`${esc(k)} ×${v*J.qty}`).join(' · ')} · 미니게임 한 번으로 ${J.qty}개를 만들어요 (품질은 하나씩 따로)</p>
      <button class="btn solid hwck-act" data-jwstart>시작</button></div>`;
  else if(J.phase==='cut'||J.phase==='polish'){ const c=J.phase==='cut'; body=`<div class="hwck-stage"><small class="eyebrow">STEP ${c?1:2} · ${steps[c?0:1]}</small><h3>${c?'겉돌 깎기':`${esc(R.name)} 닦기`} <em class="mono" id="jwTime">${J.time}초</em></h3>
      <div class="jw-stage"><div class="jw-rub ${c?'':'cloth'}" id="jwRub">${gemSVG(false)}<canvas id="jwCv" width="${SZ}" height="${SZ}"></canvas></div></div>
      <div class="jw-prog"><i><em id="jwBar"></em></i><span class="mono" id="jwPct">0%</span></div>
      <p class="hwck-tip jw-msg" id="jwMsg">${c?'마우스를 누른 채 <b>회색 돌</b>만 문질러 깎아요 · 색이 있는 보석 안쪽은 긁지 않게':'마우스를 누른 채 뿌연 곳을 <b>구석까지</b> 문질러 닦아요'}</p>
      <button class="btn hwck-act" data-jwdone>${c?'다 깎았어요':'다 닦았어요'}</button></div>` }
  else { const r=J.result, got=Object.entries(r.got).map(([k,v])=>`<b>${esc(k)} ×${v}</b>`).join(', ');
    body=`<div class="hwck-stage hwck-done ${r.g}"><small class="eyebrow">RESULT · 정확도 ${r.score}%</small><h3>${esc(R.name)} — ${GRADE[r.g]}</h3>
      <div class="jw-stage"><div class="jw-rub sm">${gemSVG(r.g==='perfect'||r.g==='good')}</div></div>${r.qi>=0?`<p class="jw-q"><span class="q-tag q${r.qi}">${['일반','고급','희귀','전설'][r.qi]} 품질</span>${r.qi?` 일반보다 능력치 약 ${[1,1.3,1.6,2][r.qi]}배`:' — 더 정확하게 하면 고급·희귀·전설이 나와요'}</p>`:''}<p>${got?`${got}을(를) 가방에 넣었어요${Object.values(r.got).reduce((a,b)=>a+b,0)>1?' (보너스!)':''}`:'원석이 깨져 버렸어요…'}</p>${J.polTxt?`<p class="hwck-tip">${esc(J.polTxt)}</p>`:''}
      <button class="btn solid hwck-act" data-jwclose>확인</button></div>` }
  el.innerHTML=`<div class="hwck-card"><div class="hwck-h"><div><small class="mono">JEWELCRAFT · ${'★'.repeat(R.tier)}</small><h2>${esc(R.name)}</h2></div>${J.phase==='done'?'':'<button class="icon-btn" data-jwquit aria-label="그만두기">✕</button>'}</div>
    <ol class="hwck-steps">${steps.map((s,i)=>`<li class="${i<cur?'done':i===cur?'on':''}">${s}</li>`).join('')}</ol>${body}
    ${J.phase==='done'||J.phase==='qty'?'':'<div class="hwck-foot"><button class="btn sm ghost" data-jwquick>빨리 완성 (보통 품질)</button><button class="btn sm ghost" data-jwquit>그만두기 (재료 돌려받기)</button></div>'}</div>`;
}

document.addEventListener('click',e=>{
  const t=e.target.closest('#hwJewel [data-jwdone],#hwJewel [data-jwclose],#hwJewel [data-jwquit],#hwJewel [data-jwquick],#hwJewel [data-jwq],#hwJewel [data-jwstart]'); if(!t||!J) return; const d=t.dataset;
  if(d.jwq){ J.qty=d.jwq==='max'?J.max:Math.max(1,Math.min(J.max,J.qty+(+d.jwq))); render(); return }
  if('jwstart' in d){ begin(); return }
  if('jwdone' in d) endStage(); else if('jwclose' in d) close(false);
  else if('jwquit' in d){ close(true); API.toast('세공을 그만두고 재료를 돌려받았어요') }
  else if('jwquick' in d){ cancelAnimationFrame(raf); finish(true) }
});
const jpt=e=>{ const r=$('#jwRub').getBoundingClientRect(); return [(e.clientX-r.left)/r.width*SZ,(e.clientY-r.top)/r.height*SZ] };
document.addEventListener('pointerdown',e=>{ if(!J||J.over||(J.phase!=='cut'&&J.phase!=='polish')||!e.target.closest('#jwRub')) return; e.preventDefault(); J.rub=true; J.last=null; rubAt(...jpt(e)) });
document.addEventListener('pointermove',e=>{ if(!J||!J.rub||J.over||!$('#jwRub')) return; const L=e.getCoalescedEvents?e.getCoalescedEvents():[]; (L.length?L:[e]).forEach(v=>{ if(J&&!J.over) rubAt(...jpt(v)) }) });
['pointerup','pointercancel'].forEach(t=>document.addEventListener(t,()=>{ if(J){ J.rub=false; J.last=null } }));
document.addEventListener('keydown',e=>{
  if(!J) return;
  if(e.key===' '||e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); if(e.repeat) return; if(J.phase==='qty') begin(); else if(J.phase==='done') close(false); return }
  if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); if(J.phase==='done') close(false); else { close(true); API.toast('세공을 그만두고 재료를 돌려받았어요') } }
},true);
window.HW_JEWELCRAFT={open,get state(){return J}};
})();
