/* =====================================================
   HELLO WORLD — 요리 미니게임 (제작 › 요리 · 생활 › 제작 › 요리)
   「요리」 버튼을 누르면 바로 완성되지 않고 직접 만듦
   1) 손질: 재료마다 칼이 지나갈 때 점선에 맞춰 「썰기」(Space) 3번
   2) 불 조절: 바늘이 초록 구간일 때 「불 끄기」(Space) — 목재가 들어가는 요리는 장작 불
   3) 완성: 정확도에 따라 완벽 / 좋음 / 보통 / 실패
      완벽 — 요리 1개 + 30% 확률로 1개 더, 숙련도 +20 · 좋음 — 1개, +14 · 보통 — 1개, +8 · 실패(탄 요리) — 없음, +4
   · 재료는 시작할 때 가방에서 빠지고, 도중에 「그만두기」하면 돌려받음
   · 「빨리 완성」: 미니게임 없이 보통 품질로 바로 완성
   의존: js/game.js(HW_API: addItems · cookExp · cookDone · getState · toast)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API; if(!API) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SFX=k=>window.SFX&&window.SFX(k);
const CUTS=3;
const COLOR={'감자':'#c9a46a','당근':'#f08a2c','붕어':'#8aa0b4','밀':'#e3c36b','약초':'#5fae5a','토마토':'#e0402c','옥수수':'#f2c94c','송어':'#c98b8b','양배추':'#9fd18b','은어':'#9fb7c9','버섯':'#b08968','호박':'#e8913a','딸기':'#e04a5f','메기':'#6f7d8c','연어':'#f2876b','수박':'#3f9b4f','황금잉어':'#f2b632'};
const VERB={'밀':'반죽 나누기','약초':'다지기','붕어':'손질','송어':'손질','은어':'손질','메기':'손질','연어':'손질','황금잉어':'손질'};
const GRADE={perfect:['완벽','요리 1개 + 보너스 기회'],good:['좋음','요리 1개'],ok:['보통','요리 1개'],fail:['실패','타 버렸어요 — 요리 없음']};

let C=null, raf=0;

/* 한 번에 여러 개: 미니게임은 한 번, 결과 품질이 만든 개수 모두에 적용 (실패하면 절반) */
const QMAX=10;
const maxQty=rec=>{ const s=API.getState(); return Math.max(0,Math.min(QMAX,...Object.entries(rec.req).map(([k,v])=>Math.floor((s.inv[k]||0)/v)))) };
function open(rec){
  if(C) return;
  const mx=maxQty(rec); if(mx<1){ const s=API.getState(); const k=Object.keys(rec.req).find(k=>(s.inv[k]||0)<rec.req[k]); return API.toast(`${k}이(가) 부족해요`) }
  const chops=Object.keys(rec.req).filter(k=>k!=='목재');
  C={rec,chops,ci:0,cuts:[],res:[],phase:'qty',qty:1,max:mx,knife:{pos:0,last:0},heat:null,wood:!!rec.req['목재'],speed:38+rec.tier*9};
  let el=$('#hwCook'); if(!el){ el=document.createElement('div'); el.id='hwCook'; el.className='hwck'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
  el.hidden=false;
  if(mx===1) begin(); else render();
}
function begin(){
  if(!C||C.phase!=='qty') return; const q=Math.max(1,Math.min(C.max,C.qty));
  if(maxQty(C.rec)<q) return API.toast('재료가 부족해요');
  C.qty=q; const neg={}; Object.entries(C.rec.req).forEach(([k,v])=>neg[k]=-v*q); API.addItems(neg);   /* 재료는 먼저 빼 둠 */
  C.paid=true; C.phase=C.chops.length?'chop':'heat';
  if(C.phase==='chop') startChop(); else startHeat();
}
function close(refund){
  cancelAnimationFrame(raf);
  if(refund&&C&&!C.done&&C.paid){ const back={}; Object.entries(C.rec.req).forEach(([k,v])=>back[k]=v*(C.qty||1)); API.addItems(back) }
  C=null; const el=$('#hwCook'); if(el){ el.hidden=true; el.innerHTML='' }
}

/* ---- 손질 ---- */
function startChop(){
  const gap=100/(CUTS+1);
  C.guides=Array.from({length:CUTS},(_,i)=>(i+1)*gap+(Math.random()*6-3));
  C.cuts=[]; C.knife={pos:0,last:performance.now()};
  render(); cancelAnimationFrame(raf); raf=requestAnimationFrame(knifeLoop);
}
function knifeLoop(t){
  if(!C||C.phase!=='chop') return;
  const k=C.knife, dt=Math.min(50,t-k.last)/1000; k.last=t;
  k.pos+=C.speed*dt;
  const next=C.guides[C.cuts.length];
  if(next!=null&&k.pos>next+9){ cut(true) }               /* 너무 늦으면 빗나간 것으로 */
  if(k.pos>104) k.pos=-4;
  const el=$('#ckKnife'); if(el) el.style.transform=`translate3d(${k.pos.toFixed(2)}%,0,0)`;
  raf=requestAnimationFrame(knifeLoop);
}
function cut(late){
  if(!C||C.phase!=='chop') return;
  const idx=C.cuts.length, g=C.guides[idx]; if(g==null) return;
  const pos=late?g+9:C.knife.pos, d=Math.abs(pos-g);
  const q=late?0:d<=2.5?1:d<=6?.7:.25;
  C.cuts.push({pos:Math.max(2,Math.min(98,pos)),q}); SFX(q>=1?'hookOk':q>=.7?'craft':'hookMiss');
  if(C.cuts.length>=C.guides.length){
    C.res.push(C.cuts.reduce((a,c)=>a+c.q,0)/C.cuts.length);
    C.ci++; C.between=true; render();
    setTimeout(()=>{ if(!C) return; C.between=false; if(C.ci<C.chops.length) startChop(); else startHeat() },450);
  } else render();
}

/* ---- 불 조절 ---- */
function startHeat(){
  C.phase='heat'; const pw=Math.max(8,14-C.rec.tier*1.5), gw=pw+16, c=32+Math.random()*40;
  C.heat={pos:0,dir:1,speed:50+C.rec.tier*14,perfect:[c-pw/2,c+pw/2],good:[c-gw/2,c+gw/2],last:performance.now()};
  render(); cancelAnimationFrame(raf); raf=requestAnimationFrame(heatLoop);
}
function heatLoop(t){
  if(!C||C.phase!=='heat') return;
  const h=C.heat, dt=Math.min(50,t-h.last)/1000; h.last=t;
  h.pos+=h.dir*h.speed*dt; if(h.pos>=100){h.pos=100;h.dir=-1} if(h.pos<=0){h.pos=0;h.dir=1}
  const el=$('#ckHeat'); if(el) el.style.transform=`translate3d(${h.pos.toFixed(2)}%,0,0)`;
  raf=requestAnimationFrame(heatLoop);
}
function fire(){
  if(!C||C.phase!=='heat') return; cancelAnimationFrame(raf);
  const h=C.heat, p=h.pos;
  C.heatQ=p>=h.perfect[0]&&p<=h.perfect[1]?1:p>=h.good[0]&&p<=h.good[1]?.7:.1;
  C.heatTxt=C.heatQ===1?'딱 알맞게 익었어요':C.heatQ>=.7?'잘 익었어요':p<h.good[0]?'덜 익었어요':'너무 익었어요';
  finish(false);
}

/* ---- 완성 ---- */
function finish(quick){
  const chopAvg=C.res.length?C.res.reduce((a,b)=>a+b,0)/C.res.length:1;
  const score=quick?.6:(C.res.length?chopAvg*.55+C.heatQ*.45:C.heatQ);
  const g=quick?'ok':score>=.9?'perfect':score>=.7?'good':score>=.45?'ok':'fail';
  const name=C.rec.name, q=C.qty||1; let n=g==='fail'?Math.floor(q/2):q, bonus=0; if(g==='perfect') for(let i=0;i<q;i++) if(Math.random()<.3) bonus++; n+=bonus; C.bonus=bonus;
  if(n) API.addItems({[name]:n});
  API.cookExp(Math.round((g==='perfect'?20:g==='good'?14:g==='ok'?8:4)*(1+(q-1)*.6)));
  C.done=true; C.phase='done'; C.result={g,n,score:Math.round(score*100)};
  API.cookDone(name); SFX(g==='fail'?'hookMiss':'win');
  render();
}

/* ---- 그리기 (단색 면만 · 그라데이션/패턴 없음) ---- */
function ingSVG(name,cuts,guides){
  const col=COLOR[name]||'#bbbbbb';
  return `<svg class="hwck-ing" viewBox="0 0 400 110" preserveAspectRatio="none" aria-hidden="true">
    <rect x="6" y="64" width="388" height="40" rx="6" fill="#e9dcc3"/>
    <rect x="22" y="18" width="356" height="62" rx="26" fill="${col}"/>
    ${(guides||[]).map((gp,i)=>i<cuts.length?'':`<line x1="${22+gp*3.56}" y1="12" x2="${22+gp*3.56}" y2="86" stroke="#151515" stroke-width="2" stroke-dasharray="5 5"/>`).join('')}
    ${cuts.map(c=>`<rect x="${22+c.pos*3.56-3}" y="10" width="6" height="80" fill="#f6f5f1"/>`).join('')}
  </svg>`;
}
const POT=on=>`<svg class="hwck-pot" viewBox="0 0 200 130" aria-hidden="true"><rect x="18" y="30" width="164" height="72" rx="10" fill="#1d3ce0"/><rect x="10" y="22" width="180" height="14" rx="5" fill="#151515"/><rect x="0" y="40" width="22" height="9" rx="4" fill="#151515"/><rect x="178" y="40" width="22" height="9" rx="4" fill="#151515"/>${[40,70,100,130,160].map(x=>`<path class="${on?'fl':''}" d="M${x} 128 C${x-10} 118 ${x-3} 110 ${x} 102 C${x+3} 110 ${x+10} 118 ${x} 128Z" fill="${on?'#e0402c':'#b9b9b9'}"/>`).join('')}</svg>`;
function render(){
  const el=$('#hwCook'); if(!el||!C) return;
  const R=C.rec, steps=[...C.chops.map(k=>`${VERB[k]||'썰기'} · ${k}`),C.wood?'장작 불 조절':'불 조절'];
  const curStep=C.phase==='chop'?C.ci:C.phase==='heat'?C.chops.length:steps.length;
  let body='';
  if(C.phase==='qty'){
    body=`<div class="hwck-stage"><small class="eyebrow">몇 개 만들까요? · 최대 ${C.max}개</small><h3>${esc(R.name)} ×${C.qty}</h3>
      <p class="hwck-tip">필요한 재료: ${Object.entries(R.req).map(([k,v])=>`${esc(k)} ${v*C.qty}`).join(' · ')}</p>
      <div class="hwck-qty"><button class="btn" data-ckq="-1" ${C.qty<=1?'disabled':''}>−</button><b class="mono">${C.qty}</b><button class="btn" data-ckq="1" ${C.qty>=C.max?'disabled':''}>+</button><button class="btn ghost" data-ckq="max">최대</button></div>
      <p class="hwck-tip">요리는 한 번만 하고, 나온 품질이 모두에 적용돼요. 실패하면 절반만 나와요.</p>
      <button class="btn solid hwck-act" data-ckstart>요리 시작 (Space)</button></div>`;
  }else if(C.phase==='chop'){
    const k=C.chops[Math.min(C.ci,C.chops.length-1)];
    body=`<div class="hwck-stage"><small class="eyebrow">STEP ${Math.min(C.ci,C.chops.length-1)+1} · ${esc(VERB[k]||'썰기')}</small><h3>${esc(k)} <em class="mono">${C.cuts.length}/${CUTS}</em></h3>
      <div class="hwck-board">${ingSVG(k,C.cuts,C.guides)}<div class="hwck-knifew" id="ckKnife" style="transform:translate3d(${C.knife.pos}%,0,0)"><i></i></div></div>
      <p class="hwck-tip">칼이 <b>점선</b> 위를 지날 때 눌러요</p>
      <button class="btn solid hwck-act" data-ckcut ${C.between?'disabled':''}>썰기 (Space)</button></div>`;
  }else if(C.phase==='heat'){
    const h=C.heat;
    body=`<div class="hwck-stage"><small class="eyebrow">STEP ${C.chops.length+1} · ${C.wood?'장작 불':'불 조절'}</small><h3>${esc(R.name)} 익히기</h3>
      <div class="hwck-heatrow">${POT(true)}<div class="hwck-gaugebox"><div class="hwck-gauge"><div class="hwck-gz good" style="left:${h.good[0]}%;width:${h.good[1]-h.good[0]}%"></div><div class="hwck-gz perfect" style="left:${h.perfect[0]}%;width:${h.perfect[1]-h.perfect[0]}%"></div><div class="hwck-needlew" id="ckHeat"><i></i></div></div><div class="hwck-gl"><span>덜 익음</span><span>탐</span></div></div></div>
      <p class="hwck-tip">바늘이 <b>초록 구간</b>에 오면 불을 꺼요</p>
      <button class="btn solid hwck-act" data-ckfire>불 끄기 (Space)</button></div>`;
  }else{
    const r=C.result, [gt,gd]=GRADE[r.g];
    body=`<div class="hwck-stage hwck-done ${r.g}"><small class="eyebrow">RESULT · 정확도 ${r.score}%</small><h3>${esc(R.name)} — ${gt}</h3>
      <div class="hwck-heatrow">${POT(false)}<div><p>${r.n?`<b>${esc(R.name)} ×${r.n}</b>을(를) 가방에 넣었어요${C.bonus?` (보너스 +${C.bonus}!)`:''}${r.g==='fail'?' — 실패해서 절반만':''}`:esc(gd)}</p>${C.heatTxt?`<p class="hwck-tip">${esc(C.heatTxt)}</p>`:''}</div></div>
      <button class="btn solid hwck-act" data-ckclose>확인</button></div>`;
  }
  el.innerHTML=`<div class="hwck-card"><div class="hwck-h"><div><small class="mono">COOKING · ${'★'.repeat(R.tier)}</small><h2>${esc(R.name)}</h2></div>${C.phase==='done'?'':'<button class="icon-btn" data-ckquit aria-label="그만두기">✕</button>'}</div>
    ${C.phase==='qty'?'':`<ol class="hwck-steps">${steps.map((s,i)=>`<li class="${i<curStep?'done':i===curStep?'on':''}">${esc(s)}</li>`).join('')}</ol>`}
    ${body}
    ${C.phase==='done'||C.phase==='qty'?'':`<div class="hwck-foot"><button class="btn sm ghost" data-ckquick>빨리 완성 (보통 품질)</button><button class="btn sm ghost" data-ckquit>그만두기 (재료 돌려받기)</button></div>`}</div>`;
}

document.addEventListener('click',e=>{
  const t=e.target.closest('#hwCook [data-ckcut],#hwCook [data-ckfire],#hwCook [data-ckclose],#hwCook [data-ckquit],#hwCook [data-ckquick],#hwCook [data-ckq],#hwCook [data-ckstart]'); if(!t||!C) return;
  const d=t.dataset;
  if(d.ckq){ C.qty=d.ckq==='max'?C.max:Math.max(1,Math.min(C.max,C.qty+(+d.ckq))); render(); return }
  if('ckstart' in d){ begin(); return }
  if('ckcut' in d) cut(false);
  else if('ckfire' in d) fire();
  else if('ckclose' in d) close(false);
  else if('ckquit' in d){ close(true); API.toast('요리를 그만두고 재료를 돌려받았어요') }
  else if('ckquick' in d){ cancelAnimationFrame(raf); finish(true) }
});
document.addEventListener('keydown',e=>{
  if(!C) return;
  if(e.key===' '||e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); if(e.repeat) return;
    if(C.phase==='qty') begin(); else if(C.phase==='chop'&&!C.between) cut(false); else if(C.phase==='heat') fire(); else if(C.phase==='done') close(false); return }
  if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); if(C.phase==='done'||C.phase==='qty') close(false); else { close(true); API.toast('요리를 그만두고 재료를 돌려받았어요') } }
},true);
window.HW_COOKCRAFT={open,get state(){return C}};
})();
