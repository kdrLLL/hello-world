/* =====================================================
   HELLO WORLD — 떡국 미니게임 (요리 미니게임 cooking.js 안에서 「떡국」일 때만 실행)
   1) 떡 썰기: 가래떡이 칼 밑으로 흘러옴 — 점선이 칼날에 닿는 순간 「썰기」 · 7번 · 점점 빨라짐
   2) 떡 끓이기: 꾹 누르면 불이 세지고 떼면 식음 — 9초 동안 국물을 초록 구간에 · 넘치면 감점
   3) 고명 올리기: 본보기 그릇을 잠깐 보고 외워서 다섯 자리에 고명을 올림 · 한 번 다시 볼 수 있음(감점)
   점수 = 썰기 35% + 끓이기 35% + 고명 30% → 등급 · 숙련도 · 보상은 다른 요리와 같음
   쓰는 법: HW_TTEOK.start(칸, {step(i), done(결과)}) · press() · release() · digit(n) · stop()
===================================================== */
(()=>{
'use strict';
const SFX=k=>window.SFX&&window.SFX(k);
const rnd=(a,b)=>a+Math.random()*(b-a);
const STEPS=['떡 썰기','떡 끓이기','고명 올리기'];
const TOP=[['egg','지단','#ffd24a'],['gim','김','#2c3a33'],['pa','대파','#4f9f5c'],['mush','버섯','#a4744c']];
const WISH=['올해는 하는 일마다 모가 나올 거예요.','아픈 데 없이, 웃을 일 많은 한 해가 될 거예요.','잃어버린 신발도 복도 모두 제자리로 돌아올 거예요.','좋은 사람과 한 상에 둘러앉는 날이 많을 거예요.','미뤄 둔 꿈이 떡국처럼 뽀얗게 피어날 거예요.','가방에는 엽전이, 마음에는 여유가 가득할 거예요.'];
const CUTS=7, KX=168, BOIL=9;
let T=null, raf=0, box=null, tm=[];
const $=s=>box&&box.querySelector(s);
const later=(f,ms)=>{ const me=T; tm.push(setTimeout(()=>{ if(T&&T===me) f() },ms)) };
function tip(t,c){ const e=$('#tkTip'); if(e){ e.textContent=t; e.className='hwck-tip '+(c||'') } }
function stop(){ cancelAnimationFrame(raf); tm.forEach(clearTimeout); tm=[]; T=null; box=null }
function start(el,cb){ stop(); box=el; T={cb,s:[0,0,0],step:-1}; slice() }
const go=i=>{ T.step=i; T.cb.step&&T.cb.step(i) };
const loop=f=>{ cancelAnimationFrame(raf); let last=performance.now(); const me=T; const tick=t=>{ if(!T||T!==me) return; const dt=Math.min(.05,Math.max(0,(t-last)/1000)); last=t; if(f(dt)!==false) raf=requestAnimationFrame(tick) }; raf=requestAnimationFrame(tick) };

/* ---------------- 1. 떡 썰기 ---------------- */
function slice(){
  go(0); let x=KX+90; const m=[]; for(let i=0;i<CUTS;i++){ m.push(x); x+=rnd(44,64) }
  T.a={L:KX+40,m,n:0,q:[],drop:[],knife:0,wait:.7,end:x+30};
  box.innerHTML=`<div class="hwck-stage"><small class="eyebrow">STEP 1 · 어슷하게 썰기</small><h3>가래떡 썰기 <em class="mono" id="tkN">0/${CUTS}</em></h3>
    <svg class="tk-scene" id="tkSvg" style="background:#e7d3ae" viewBox="0 0 400 176" aria-hidden="true"></svg>
    <p class="hwck-tip" id="tkTip">점선이 칼날 밑에 오는 순간 썰어요 — 점점 빨라져요</p>
    <button type="button" class="btn solid hwck-act" data-tkpress>썰기 (Space)</button></div>`;
  loop(dt=>{ const a=T.a; if(a.wait>0){ a.wait-=dt; drawCut(); return }
    const v=62+a.n*12; a.L-=v*dt; a.end-=v*dt; a.m=a.m.map(p=>p-v*dt); a.knife=Math.max(0,a.knife-dt*6);
    a.drop.forEach(d=>d.t=Math.min(1,d.t+dt*3.2));
    if(a.n<CUTS&&a.m[a.n]<KX-26){ a.q.push(0); a.n++; tip('앗, 지나갔어요!','bad'); SFX('hookMiss'); endCut() }
    drawCut(); });
}
function cutNow(){
  const a=T.a; if(!a||a.wait>0||a.n>=CUTS) return; const d=Math.abs(a.m[a.n]-KX);
  if(a.m[a.n]-KX>34) return tip('조금만 더 기다려요');
  const q=d<=6?1:d<=12?.8:d<=20?.5:.25; a.q.push(q); a.knife=1; a.drop.push({t:0,x0:(Math.max(a.L,20)+KX)/2,w:Math.min(17,Math.max(8,(KX-a.L)/3.4)),i:a.drop.length,q}); a.L=KX; a.n++;
  tip(q===1?'딱! 고른 두께예요':q>=.8?'좋아요':q>=.5?'조금 두꺼워요':'삐뚤빼뚤해요',q>=.8?'ok':''); SFX(q>=.8?'craft':'hookMiss'); endCut();
}
function endCut(){ const a=T.a, n=$('#tkN'); if(n) n.textContent=`${a.n}/${CUTS}`; if(a.n>=CUTS){ T.s[0]=a.q.reduce((x,y)=>x+y,0)/CUTS; later(boil,900) } }
const RICE=(x,y,w,r=-24)=>`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r})"><ellipse rx="${w}" ry="${(w*.58).toFixed(1)}" fill="#fffdf6" stroke="#3a2f2a" stroke-width="2"/><ellipse cx="-1" cy="-1" rx="${(w*.6).toFixed(1)}" ry="${(w*.28).toFixed(1)}" fill="#efe6d4"/></g>`;
function drawCut(){
  const a=T.a, s=$('#tkSvg'); if(!s) return; const L=a.L, E=Math.min(430,a.end), ky=-34+a.knife*48;
  s.innerHTML=`<rect width="400" height="176" fill="#e7d3ae"/><rect x="8" y="104" width="384" height="58" rx="8" fill="#c99d63"/><rect x="8" y="152" width="384" height="10" rx="5" fill="#a87a45"/><path d="M30 122H150M210 136H340M60 142H110" stroke="#b58850" stroke-width="3" stroke-linecap="round"/>
    ${E>L+6?`<path d="M${L+7} 66H${E}V104H${L-7}Z" fill="#fffdf6" stroke="#3a2f2a" stroke-width="2.5" stroke-linejoin="round"/><path d="M${L+16} 74H${E}" stroke="#efe6d4" stroke-width="7"/>`:''}
    ${a.m.map((p,i)=>i>=a.n&&p<E-6?`<path d="M${p+6} 60L${p-6} 110" stroke="${i===a.n?'#d0344f':'#8a7a68'}" stroke-width="${i===a.n?3.4:2.4}" stroke-dasharray="6 5"/>`:'').join('')}
    ${a.drop.map(d=>{ const tx=28+(d.i%4)*30+(d.i>3?14:0), ty=132-(d.i>3?13:0), e=d.t*(2-d.t); return RICE(d.x0+(tx-d.x0)*e,86+(ty-86)*e-Math.sin(e*3.14)*34,d.w,-24+(1-e)*150) }).join('')}
    <g transform="translate(${KX} ${ky})"><path d="M8 34L-8 34L-14 98L2 98Z" fill="#dfe5ee" stroke="#3a2f2a" stroke-width="2.5" stroke-linejoin="round"/><path d="M-12 86L4 86" stroke="#9aa6b8" stroke-width="2"/><rect x="-7" y="-12" width="17" height="47" rx="5" fill="#7a3f2a" stroke="#3a2f2a" stroke-width="2.5"/><circle cx="1" cy="0" r="2" fill="#e6c27a"/><circle cx="1" cy="20" r="2" fill="#e6c27a"/></g>`;
}

/* ---------------- 2. 떡 끓이기 ---------------- */
function boil(){
  go(1); T.b={p:24,v:0,hold:false,t:-1.2,in:0,spill:0,c:55,ph:rnd(0,6),foam:0,msg:''};
  box.innerHTML=`<div class="hwck-stage"><small class="eyebrow">STEP 2 · 뽀얗게 끓이기</small><h3>떡 끓이기 <em class="mono" id="tkN">${BOIL}초</em></h3>
    <div class="tk-boil"><svg class="tk-scene" id="tkSvg" style="background:#26324d" viewBox="0 0 300 200" aria-hidden="true"></svg><div class="tk-g" aria-hidden="true"><i class="z" id="tkZ"></i><b id="tkP"></b><span class="tkhi">넘침</span><span class="tklo">식음</span></div></div>
    <p class="hwck-tip" id="tkTip">꾹 누르면 불이 세지고, 떼면 식어요. 국물을 초록 구간에 지켜요</p>
    <button type="button" class="btn solid hwck-act tk-hold" data-tkpress>꾹 눌러 불 때기 (Space)</button></div>`;
  loop(dt=>{ const b=T.b; b.t+=dt; b.ph+=dt;
    b.v+=((b.hold?92:-70)-b.v*1.7)*dt; b.p+=b.v*dt; if(b.p<4){ b.p=4; b.v=Math.max(0,b.v) }
    b.c=54+Math.sin(b.ph*.75)*13; b.foam=Math.max(0,b.foam-dt);
    if(b.p>=97){ b.spill++; b.p=68; b.v=-18; b.foam=.9; SFX('hookMiss'); tip('넘쳤어요! 불을 줄여요','bad') }
    const ok=Math.abs(b.p-b.c)<=14; if(b.t>0&&ok) b.in+=dt;
    if(b.t>0&&!b.foam){ const m=ok?'보글보글, 딱 좋아요':b.p<b.c?'불이 약해요 — 눌러요':'너무 세요 — 손을 떼요'; if(m!==b.msg){ b.msg=m; tip(m,ok?'ok':'') } }
    drawBoil(ok); const n=$('#tkN'); if(n) n.textContent=Math.max(0,Math.ceil(BOIL-Math.max(0,b.t)))+'초';
    if(b.t>=BOIL){ T.s[1]=Math.max(0,Math.min(1,b.in/BOIL*1.2)-b.spill*.1); b.hold=false; SFX('craft'); tip('떡이 동동 떠올랐어요!','ok'); later(garnish,900); return false } });
}
function drawBoil(ok){
  const b=T.b, s=$('#tkSvg'); if(!s) return; const k=Math.max(0,Math.min(1,b.t/BOIL)), h=b.p/100, W=y=>Math.sin(b.ph*5+y)*2*h;
  const z=$('#tkZ'), p=$('#tkP'); if(z){ z.style.bottom=(b.c-14)+'%'; z.classList.toggle('on',ok) } if(p) p.style.bottom=b.p+'%';
  const fl=b.hold?1:.5, F=(x,g,c)=>`<path d="M${x-g*9} 196C${x-g*13} ${196-g*16} ${x-g*3} ${196-g*20} ${x+W(x)} ${196-g*34}C${x+g*4} ${196-g*20} ${x+g*13} ${196-g*14} ${x+g*9} 196Z" fill="${c}"/>`;
  s.innerHTML=`<rect width="300" height="200" fill="#26324d"/>${[90,120,150,180,210].map(x=>F(x,fl*1.15,'#d8472f')+F(x,fl*.65,'#ffcf5a')).join('')}
    ${h>.35?[110,150,190].map((x,i)=>`<path d="M${x} ${44-h*14}q${-9+W(i)*2} -11 0 -20q${9-W(i)*2} -9 0 -18" fill="none" stroke="#c9d3e4" stroke-width="5" stroke-linecap="round"/>`).join(''):''}
    <path d="M62 66H238L228 150C224 162 76 162 72 150Z" fill="#3a3f4c" stroke="#151a28" stroke-width="3"/><path d="M50 78H64V92H52ZM236 78H250L248 92H236Z" fill="#5a6070" stroke="#151a28" stroke-width="3"/>
    <ellipse cx="150" cy="66" rx="90" ry="22" fill="#4c5263" stroke="#151a28" stroke-width="3"/><ellipse cx="150" cy="67" rx="80" ry="17" fill="#f4ead2"/>
    ${Array.from({length:7},(_,i)=>{ const A=i*.9+.3, x=150+Math.cos(A)*(24+i%3*20), y=67+Math.sin(A)*(5+i%2*4)+(1-k)*5+W(i); return `<g opacity="${(.35+.65*k).toFixed(2)}">${RICE(x,y,12,-18+i*9)}</g>` }).join('')}
    ${Array.from({length:Math.round(h*9)},(_,i)=>`<circle cx="${(82+(i*47+b.ph*22)%136).toFixed(1)}" cy="${(66+Math.sin(i*2.1)*9).toFixed(1)}" r="${(2+((b.ph*3+i)%1)*3.4).toFixed(1)}" fill="#fffdf6" stroke="#cdbf9e" stroke-width="1"/>`).join('')}
    ${b.foam>0?'<path d="M60 70C70 40 100 52 112 42C130 30 150 48 168 40C190 32 214 46 224 50C244 56 246 78 238 100C234 116 224 112 226 92L74 92C78 118 66 122 62 104C58 92 56 82 60 70Z" fill="#fffdf6" stroke="#cdbf9e" stroke-width="2"/>':''}`;
}

/* ---------------- 3. 고명 올리기 ---------------- */
const SLOT=[[150,96],[104,84],[196,84],[116,120],[184,120]];
const ART={
 egg:(x,y)=>`<g transform="translate(${x} ${y})"><path d="M-14 -4L0 -11L14 -4L0 4Z" fill="#ffd24a" stroke="#9a6b14" stroke-width="1.6"/><path d="M-12 4L2 -3L15 5L1 12Z" fill="#ffe28a" stroke="#9a6b14" stroke-width="1.6"/></g>`,
 gim:(x,y)=>`<g transform="translate(${x} ${y})" stroke="#2c3a33" stroke-width="4.4" stroke-linecap="round"><path d="M-13 -5L-3 7M-6 -9L4 6M2 -9L9 7M12 -7L13 6M-12 6L6 -4"/></g>`,
 pa:(x,y)=>`<g transform="translate(${x} ${y})" fill="#dff0c8" stroke="#3f8a4c" stroke-width="3.4"><circle cx="-8" cy="-4" r="5.5"/><circle cx="7" cy="-6" r="5"/><circle cx="1" cy="6" r="6"/><circle cx="13" cy="5" r="4"/></g>`,
 mush:(x,y)=>`<g transform="translate(${x} ${y})" stroke="#5a3822" stroke-width="1.8"><path d="M-15 0C-14 -12 4 -13 5 0C2 3 -12 3 -15 0Z" fill="#a4744c"/><path d="M-8 1H-1L-2 11H-7Z" fill="#ecd9bd"/><path d="M1 5C2 -5 15 -6 16 5C13 7 4 7 1 5Z" fill="#8a5c38"/><path d="M6 6H12L11 13H7Z" fill="#ecd9bd"/></g>`};
function bowl(put,opt={}){
  return `<svg class="tk-bowl" style="background:${opt.bg||'#f3e6cc'}" viewBox="0 0 300 196" role="img" aria-label="${opt.label||'떡국 그릇'}"><rect width="300" height="196" fill="${opt.bg||'#f3e6cc'}"/><path d="M36 176H264V188H36Z" fill="#8f3b2f"/><path d="M34 96C36 150 84 176 112 178H188C216 176 264 150 266 96Z" fill="#fffdf6" stroke="#26324d" stroke-width="3"/><path d="M50 128C96 150 204 150 250 128" fill="none" stroke="#3a62b8" stroke-width="5"/><path d="M58 140C100 158 200 158 242 140" fill="none" stroke="#3a62b8" stroke-width="2"/>
    <ellipse cx="150" cy="96" rx="116" ry="50" fill="#fffdf6" stroke="#26324d" stroke-width="3"/><ellipse cx="150" cy="98" rx="102" ry="41" fill="#f4ead2"/>${[[78,96],[92,112],[134,72],[168,70],[222,98],[208,114],[150,124],[128,100],[172,102],[90,78],[212,78],[150,84]].map(([x,y],i)=>RICE(x,y,15,-30+i*23%60)).join('')}
    ${SLOT.map(([x,y],i)=>put[i]?ART[put[i]](x,y):opt.next===i?`<circle cx="${x}" cy="${y}" r="17" class="tk-next" fill="#fffdf6" stroke="#d0344f" stroke-width="3.4" stroke-dasharray="7 5"/>`:opt.slots?`<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#b9a888" stroke-width="2" stroke-dasharray="4 4"/>`:'').join('')}</svg>`;
}
function garnish(){
  go(2); const w=[...TOP.map(t=>t[0]),TOP[Math.floor(Math.random()*4)][0]].sort(()=>Math.random()-.5); T.g={want:w,put:[],show:true,re:false}; showSample();
}
function showSample(){ const g=T.g; g.show=true; paintG(); SFX('tap'); later(()=>{ g.show=false; paintG() },g.re?1800:3000) }
function paintG(){
  const g=T.g, n=g.put.length;
  box.innerHTML=`<div class="hwck-stage"><small class="eyebrow">STEP 3 · 고명 올리기</small><h3>${g.show?'본보기를 잘 봐 두세요':'똑같이 올려 보세요'} <em class="mono">${n}/5</em></h3>
    ${bowl(g.show?g.want:g.put,{next:g.show?-1:n,slots:!g.show,bg:g.show?'#dfe8dc':'#f3e6cc',label:g.show?'본보기 떡국':'내 떡국'})}
    <p class="hwck-tip" id="tkTip">${g.show?'어느 자리에 무엇이 있는지 외워요':n<5?'빨간 동그라미 자리에 올릴 고명을 골라요':'한 그릇 완성!'}</p>
    <div class="tk-tops">${TOP.map(([k,l],i)=>`<button type="button" class="btn" data-tktop="${i}" ${g.show||n>=5?'disabled':''}><svg viewBox="-20 -18 40 36" aria-hidden="true">${ART[k](0,0)}</svg><span>${l}</span><kbd>${i+1}</kbd></button>`).join('')}</div>
    <button type="button" class="btn sm ghost" data-tkre ${g.show||g.re||n>=5?'disabled':''}>본보기 다시 보기 (한 번 · 조금 감점)</button></div>`;
}
function digit(i){
  const g=T&&T.step===2&&T.g; if(!g||g.show||g.put.length>=5||!TOP[i]) return; const k=TOP[i][0], ok=g.want[g.put.length]===k; g.put.push(k); SFX(ok?'hookOk':'hookMiss'); paintG(); tip(ok?'맞아요!':'본보기와 달라요',ok?'ok':'bad');
  if(g.put.length>=5){ T.s[2]=Math.max(0,g.put.filter((x,j)=>x===g.want[j]).length/5-(g.re?.1:0)); later(()=>{ const s=T.s, cb=T.cb, r={score:s[0]*.35+s[1]*.35+s[2]*.3,parts:s.map((v,j)=>[STEPS[j],Math.round(v*100)]),put:g.put,wish:WISH[Math.floor(Math.random()*WISH.length)]}; stop(); cb.done(r) },900) }
}
function press(){ if(!T) return; if(T.step===0) cutNow(); else if(T.step===1&&T.b.t<BOIL){ T.b.hold=true } }
function release(){ if(T&&T.b) T.b.hold=false }
document.addEventListener('pointerdown',e=>{ if(!T||!e.target.closest) return; if(e.target.closest('[data-tkpress]')){ e.preventDefault(); press() } });
['pointerup','pointercancel'].forEach(n=>document.addEventListener(n,release)); addEventListener('blur',release);
document.addEventListener('contextmenu',e=>{ if(T&&e.target.closest&&e.target.closest('[data-tkpress]')) e.preventDefault() });
document.addEventListener('click',e=>{ if(!T||!e.target.closest) return; const t=e.target.closest('[data-tktop],[data-tkre]'); if(!t||t.disabled) return; if(t.dataset.tktop) digit(+t.dataset.tktop); else if(!T.g.re&&!T.g.show){ T.g.re=true; showSample() } });
window.HW_TTEOK={STEPS,start,stop,press,release,digit,bowl,get state(){ return T }};
})();
