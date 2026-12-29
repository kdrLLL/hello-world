/* =====================================================
   HELLO WORLD — 요리 미니게임 (제작 › 요리 · 생활 › 제작 › 요리)
   1) 손질: 재료 위 점선의 ● 를 누른 채 ○ 까지 마우스(손가락)로 그어 직접 가름 — 재료마다 3번
   2) 불 조절: 바늘이 초록 구간일 때 「불 끄기」(Space) — 목재가 들어가는 요리는 장작 불
   3) 완성: 정확도에 따라 완벽 / 좋음 / 보통 / 실패
      완벽 — 요리 1개 + 30% 확률로 1개 더, 숙련도 +20 · 좋음 — 1개, +14 · 보통 — 1개, +8 · 실패(탄 요리) — 없음, +4
      여러 개를 한 번에 만들면 개수 × 75% 만큼 경험치
   · 재료는 시작할 때 가방에서 빠지고, 도중에 「그만두기」하면 돌려받음
   · 「빨리 완성」: 미니게임 없이 보통 품질로 바로 완성 · 마우스를 못 쓰면 Space로 한 번씩 (보통 정확도)
   · 떡국은 전용 미니게임(js/tteokguk.js · HW_TTEOK)으로 진행 — 재료 차감 · 등급 · 보상은 여기와 같음
   의존: js/game.js(HW_API: addItems · cookExp · cookDone · qExp · getState · toast)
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
  C={rec,chops,ci:0,cuts:[],res:[],phase:'qty',qty:1,max:mx,heat:null,wood:!!rec.req['목재']};
  let el=$('#hwCook'); if(!el){ el=document.createElement('div'); el.id='hwCook'; el.className='hwck'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
  el.hidden=false;
  if(mx===1) begin(); else render();
}
function begin(){
  if(!C||C.phase!=='qty') return; const q=Math.max(1,Math.min(C.max,C.qty));
  if(maxQty(C.rec)<q) return API.toast('재료가 부족해요');
  C.qty=q; const neg={}; Object.entries(C.rec.req).forEach(([k,v])=>neg[k]=-v*q); API.addItems(neg);   /* 재료는 먼저 빼 둠 */
  C.paid=true;
  if(C.rec.name==='떡국'&&window.HW_TTEOK){ C.phase='tteok'; C.tks=0; render(); const me=C;
    window.HW_TTEOK.start($('#ckTk'),{step:i=>{ if(C!==me) return; C.tks=i; document.querySelectorAll('#hwCook .hwck-steps li').forEach((l,j)=>l.className=j<i?'done':j===i?'on':'') },done:r=>{ if(C!==me) return; C.tk=r; finish(false) }}); return }
  C.phase=C.chops.length?'chop':'heat';
  if(C.phase==='chop') startChop(); else startHeat();
}
function close(refund){
  cancelAnimationFrame(raf); window.HW_TTEOK&&window.HW_TTEOK.stop();
  if(refund&&C&&!C.done&&C.paid){ const back={}; Object.entries(C.rec.req).forEach(([k,v])=>back[k]=v*(C.qty||1)); API.addItems(back) }
  C=null; const el=$('#hwCook'); if(el){ el.hidden=true; el.innerHTML='' }
}

/* ---- 손질: 점선의 시작 점을 누르고 끝 점까지 그어 가르기 (좌표는 400×170 그림 기준) ---- */
const VW=400, VH=170, Y0=26, Y1=130;
function startChop(){
  const gap=300/(CUTS+1), lean=()=>Math.random()*36-18;
  C.guides=Array.from({length:CUTS},(_,i)=>{ const x=50+(i+1)*gap; return {x0:x+lean(),x1:x+lean(),done:false} });
  C.cuts=[]; C.stroke=null; C.msg=''; render();
}
const ptOf=e=>{ const el=$('#ckBoard'); if(!el) return null; const r=el.getBoundingClientRect(); return {x:(e.clientX-r.left)/r.width*VW,y:(e.clientY-r.top)/r.height*VH} };
const lineX=(g,y)=>g.x0+(g.x1-g.x0)*Math.max(0,Math.min(1,(y-Y0)/(Y1-Y0)));
function strokeStart(e){
  if(!C||C.phase!=='chop'||C.between) return; const p=ptOf(e); if(!p) return;
  let best=null; C.guides.forEach(g=>{ if(g.done) return; [[g.x0,Y0,1],[g.x1,Y1,-1]].forEach(([x,y,dir])=>{ const d=Math.hypot(p.x-x,p.y-y); if(d<30&&(!best||d<best.d)) best={d,g,dir} }) });
  if(!best){ tip('점선 끝의 동그라미를 누르고 시작해요'); return }
  e.preventDefault(); C.stroke={g:best.g,dir:best.dir,pts:[p],id:e.pointerId}; try{ $('#ckBoard').setPointerCapture(e.pointerId) }catch(x){} draw();
}
function strokeMove(e){ const S=C&&C.stroke; if(!S||e.pointerId!==S.id) return; const p=ptOf(e), l=S.pts[S.pts.length-1]; if(!p||Math.hypot(p.x-l.x,p.y-l.y)<2) return; S.pts.push(p); draw() }
function strokeEnd(e){
  const S=C&&C.stroke; if(!S||(e&&e.pointerId!==S.id)) return; C.stroke=null;
  const ys=S.pts.map(p=>p.y), cover=(Math.min(Y1,Math.max(...ys))-Math.max(Y0,Math.min(...ys)))/(Y1-Y0);
  if(cover<.8){ tip('끝에 있는 동그라미까지 한 번에 그어요'); draw(); return }
  const inb=S.pts.filter(p=>p.y>=Y0-6&&p.y<=Y1+6), dev=inb.reduce((a,p)=>a+Math.abs(p.x-lineX(S.g,p.y)),0)/Math.max(1,inb.length);
  cut(S.g,dev<=6?1:dev<=13?.75:dev<=24?.45:.2);
}
function cut(g,q){
  if(!C||C.phase!=='chop'||!g||g.done) return; g.done=true; g.q=q; C.cuts.push({q});
  SFX(q>=1?'hookOk':q>=.7?'craft':'hookMiss'); tip(q>=1?'깔끔하게 갈랐어요!':q>=.7?'좋아요':q>=.4?'조금 비뚤어졌어요':'많이 비뚤어졌어요');
  if(C.cuts.length>=C.guides.length){
    C.res.push(C.cuts.reduce((a,c)=>a+c.q,0)/C.cuts.length); C.between=true; draw(); const me=C;
    setTimeout(()=>{ if(C!==me) return; C.between=false; C.ci++; if(C.ci<C.chops.length) startChop(); else startHeat() },650);
  } else draw();
}
function tip(t){ const el=$('#ckTip'); if(el) el.textContent=t }
/* 그림만 다시 그림 (누르고 있는 판은 그대로 둬야 긋는 도중에 끊기지 않음) */
function draw(){ const el=$('#ckBoard'); if(!el||!C) return; el.innerHTML=ingSVG(C.chops[Math.min(C.ci,C.chops.length-1)],C.guides,C.stroke); const n=$('#ckN'); if(n) n.textContent=`${C.cuts.length}/${CUTS}` }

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
  window.HW_TTEOK&&window.HW_TTEOK.stop();
  const score=quick?.6:C.tk?C.tk.score:(C.res.length?chopAvg*.55+C.heatQ*.45:C.heatQ);
  const g=quick?'ok':score>=.9?'perfect':score>=.7?'good':score>=.45?'ok':'fail';
  const name=C.rec.name, q=C.qty||1; let n=g==='fail'?Math.floor(q/2):q, bonus=0; if(g==='perfect') for(let i=0;i<q;i++) if(Math.random()<.3) bonus++; n+=bonus; C.bonus=bonus;
  if(n) API.addItems({[name]:n});
  API.cookExp(Math.round((g==='perfect'?20:g==='good'?14:g==='ok'?8:4)*API.qExp(q)));
  C.done=true; C.phase='done'; C.result={g,n,score:Math.round(score*100)};
  API.cookDone(name,q); SFX(g==='fail'?'hookMiss':'win');
  render();
}

/* ---- 그리기 (단색 면만 · 그라데이션/패턴 없음) ---- */
function ingSVG(name,guides,stroke){
  const col=COLOR[name]||'#bbbbbb', done=guides.filter(g=>g.done).sort((p,q)=>p.x0-q.x0), top=Y0+14, bot=Y1-14;
  /* 가른 자리마다 조각이 살짝 벌어짐 */
  const edges=[{x0:44,x1:44},...done,{x0:356,x1:356}], n=edges.length-1;
  const pieces=edges.slice(0,-1).map((L,i)=>{ const R=edges[i+1], sh=(i-(n-1)/2)*7, a=L.x0+sh, b=R.x0+sh, c=R.x1+sh, d=L.x1+sh, m=(top+bot)/2, hw=(top-bot)/2;
    const right=i===n-1?`C${b+4} ${top} ${b+16} ${m+hw/2} ${b+16} ${m} C${b+16} ${m-hw/2} ${b+4} ${bot} ${c-34} ${bot}`:`L${c} ${bot}`, left=i?'Z':`C${a-4} ${bot} ${a-16} ${m-hw/2} ${a-16} ${m} C${a-16} ${m+hw/2} ${a-4} ${top} ${a+34} ${top}Z`;
    return `<path d="M${i?a:a+34} ${top} L${i===n-1?b-34:b} ${top} ${right} L${i?d:d+34} ${bot} ${left}" fill="${col}" stroke="#151515" stroke-width="2.5" stroke-linejoin="round"/><path d="M${(i?a:a+34)+6} ${top+12} L${(i===n-1?b-34:b)-6} ${top+12}" stroke="#fff" stroke-opacity=".35" stroke-width="5" stroke-linecap="round"/>` }).join('');
  return `<svg class="hwck-ing" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none" aria-hidden="true"><rect x="6" y="14" width="388" height="142" rx="8" fill="#e9dcc3"/><rect x="6" y="146" width="388" height="10" rx="5" fill="#cdb68f"/>${pieces}
    ${guides.map(g=>g.done?'':`<line x1="${g.x0}" y1="${Y0}" x2="${g.x1}" y2="${Y1}" stroke="#151515" stroke-width="2.5" stroke-dasharray="6 6"/><circle cx="${g.x0}" cy="${Y0}" r="9" fill="#1d3ce0" stroke="#fff" stroke-width="2.5"/><circle cx="${g.x1}" cy="${Y1}" r="9" fill="#fff" stroke="#1d3ce0" stroke-width="3"/>`).join('')}
    ${stroke?`<polyline points="${stroke.pts.map(p=>p.x.toFixed(1)+','+p.y.toFixed(1)).join(' ')}" fill="none" stroke="#d0344f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`:''}
  </svg>`;
}
const POT=on=>`<svg class="hwck-pot" viewBox="0 0 200 130" aria-hidden="true"><rect x="18" y="30" width="164" height="72" rx="10" fill="#1d3ce0"/><rect x="10" y="22" width="180" height="14" rx="5" fill="#151515"/><rect x="0" y="40" width="22" height="9" rx="4" fill="#151515"/><rect x="178" y="40" width="22" height="9" rx="4" fill="#151515"/>${[40,70,100,130,160].map(x=>`<path class="${on?'fl':''}" d="M${x} 128 C${x-10} 118 ${x-3} 110 ${x} 102 C${x+3} 110 ${x+10} 118 ${x} 128Z" fill="${on?'#e0402c':'#b9b9b9'}"/>`).join('')}</svg>`;
function render(){
  const el=$('#hwCook'); if(!el||!C) return;
  const R=C.rec, steps=[...C.chops.map(k=>`${VERB[k]||'썰기'} · ${k}`),C.wood?'장작 불 조절':'불 조절'];
  if(C.phase==='tteok'||C.tk) steps.splice(0,steps.length,...window.HW_TTEOK.STEPS);
  const curStep=C.phase==='tteok'?C.tks:C.phase==='chop'?C.ci:C.phase==='heat'?C.chops.length:steps.length;
  let body='';
  if(C.phase==='qty'){
    body=`<div class="hwck-stage"><small class="eyebrow">몇 개 만들까요? · 최대 ${C.max}개</small><h3>${esc(R.name)} ×${C.qty}</h3>
      <p class="hwck-tip">필요한 재료: ${Object.entries(R.req).map(([k,v])=>`${esc(k)} ${v*C.qty}`).join(' · ')}</p>
      <div class="hwck-qty"><button class="btn" data-ckq="-1" ${C.qty<=1?'disabled':''}>−</button><b class="mono">${C.qty}</b><button class="btn" data-ckq="1" ${C.qty>=C.max?'disabled':''}>+</button><button class="btn ghost" data-ckq="max">최대</button></div>
      <p class="hwck-tip">요리는 한 번만 하고, 나온 품질이 모두에 적용돼요. 실패하면 절반만 나와요.</p>
      <button class="btn solid hwck-act" data-ckstart>요리 시작 (Space)</button></div>`;
  }else if(C.phase==='tteok'){
    body='<div id="ckTk"></div>';
  }else if(C.phase==='chop'){
    const k=C.chops[Math.min(C.ci,C.chops.length-1)];
    body=`<div class="hwck-stage"><small class="eyebrow">STEP ${Math.min(C.ci,C.chops.length-1)+1} · ${esc(VERB[k]||'썰기')}</small><h3>${esc(k)} <em class="mono" id="ckN">${C.cuts.length}/${CUTS}</em></h3>
      <div class="hwck-board" id="ckBoard" aria-label="${esc(k)} 도마">${ingSVG(k,C.guides,null)}</div>
      <p class="hwck-tip" id="ckTip">파란 점을 누른 채 점선을 따라 반대쪽 점까지 그어서 직접 갈라요</p></div>`;
  }else if(C.phase==='heat'){
    const h=C.heat;
    body=`<div class="hwck-stage"><small class="eyebrow">STEP ${C.chops.length+1} · ${C.wood?'장작 불':'불 조절'}</small><h3>${esc(R.name)} 익히기</h3>
      <div class="hwck-heatrow">${POT(true)}<div class="hwck-gaugebox"><div class="hwck-gauge"><div class="hwck-gz good" style="left:${h.good[0]}%;width:${h.good[1]-h.good[0]}%"></div><div class="hwck-gz perfect" style="left:${h.perfect[0]}%;width:${h.perfect[1]-h.perfect[0]}%"></div><div class="hwck-needlew" id="ckHeat"><i></i></div></div><div class="hwck-gl"><span>덜 익음</span><span>탐</span></div></div></div>
      <p class="hwck-tip">바늘이 <b>초록 구간</b>에 오면 불을 꺼요</p>
      <button class="btn solid hwck-act" data-ckfire>불 끄기 (Space)</button></div>`;
  }else{
    const r=C.result, [gt,gd]=GRADE[r.g];
    body=`<div class="hwck-stage hwck-done ${r.g}"><small class="eyebrow">RESULT · 정확도 ${r.score}%</small><h3>${esc(R.name)} — ${gt}</h3>
      ${C.tk?`${window.HW_TTEOK.bowl(C.tk.put,{label:'완성한 떡국'})}<ul class="tk-parts">${C.tk.parts.map(([n,v])=>`<li><span>${n}</span><b class="mono">${v}%</b></li>`).join('')}</ul>${r.g==='fail'?'':`<p class="tk-wish">「${esc(C.tk.wish)}」</p>`}`:''}<div class="${C.tk?'tk-got':'hwck-heatrow'}">${C.tk?'':POT(false)}<div><p>${r.n?`<b>${esc(R.name)} ×${r.n}</b>을(를) 가방에 넣었어요${C.bonus?` (보너스 +${C.bonus}!)`:''}${r.g==='fail'?' — 실패해서 절반만':''}`:esc(gd)}</p>${C.heatTxt?`<p class="hwck-tip">${esc(C.heatTxt)}</p>`:''}</div></div>
      <button class="btn solid hwck-act" data-ckclose>확인</button></div>`;
  }
  el.innerHTML=`<div class="hwck-card"><div class="hwck-h"><div><small class="mono">COOKING · ${'★'.repeat(R.tier)}</small><h2>${esc(R.name)}</h2></div>${C.phase==='done'?'':'<button class="icon-btn" data-ckquit aria-label="그만두기">✕</button>'}</div>
    ${C.phase==='qty'?'':`<ol class="hwck-steps">${steps.map((s,i)=>`<li class="${i<curStep?'done':i===curStep?'on':''}">${esc(s)}</li>`).join('')}</ol>`}
    ${body}
    ${C.phase==='done'||C.phase==='qty'?'':`<div class="hwck-foot"><button class="btn sm ghost" data-ckquick>빨리 완성 (보통 품질)</button><button class="btn sm ghost" data-ckquit>그만두기 (재료 돌려받기)</button></div>`}</div>`;
}

document.addEventListener('click',e=>{
  const t=e.target.closest('#hwCook [data-ckfire],#hwCook [data-ckclose],#hwCook [data-ckquit],#hwCook [data-ckquick],#hwCook [data-ckq],#hwCook [data-ckstart]'); if(!t||!C) return;
  const d=t.dataset;
  if(d.ckq){ C.qty=d.ckq==='max'?C.max:Math.max(1,Math.min(C.max,C.qty+(+d.ckq))); render(); return }
  if('ckstart' in d){ begin(); return }
  if('ckfire' in d) fire();
  else if('ckclose' in d) close(false);
  else if('ckquit' in d){ close(true); API.toast('요리를 그만두고 재료를 돌려받았어요') }
  else if('ckquick' in d){ cancelAnimationFrame(raf); finish(true) }
});
document.addEventListener('pointerdown',e=>{ if(C&&e.target.closest&&e.target.closest('#ckBoard')) strokeStart(e) });
document.addEventListener('pointermove',e=>{ if(C&&C.stroke) strokeMove(e) });
document.addEventListener('pointerup',e=>strokeEnd(e));
document.addEventListener('pointercancel',e=>strokeEnd(e));
document.addEventListener('keydown',e=>{
  if(!C) return;
  if(e.key===' '||e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); if(e.repeat) return;
    if(C.phase==='tteok'){ if(e.key===' ') window.HW_TTEOK.press(); return }
    if(C.phase==='qty') begin(); else if(C.phase==='chop'&&!C.between) cut(C.guides.find(g=>!g.done),.6); else if(C.phase==='heat') fire(); else if(C.phase==='done') close(false); return }
  if(C.phase==='tteok'&&/^[1-4]$/.test(e.key)&&!e.repeat){ e.preventDefault(); e.stopPropagation(); window.HW_TTEOK.digit(+e.key-1); return }
  if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); if(C.phase==='done'||C.phase==='qty') close(false); else { close(true); API.toast('요리를 그만두고 재료를 돌려받았어요') } }
},true);
document.addEventListener('keyup',e=>{ if(C&&e.key===' ') window.HW_TTEOK&&window.HW_TTEOK.release() },true);
window.HW_COOKCRAFT={open,get state(){return C}};
})();
