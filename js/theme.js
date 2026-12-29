/* =====================================================
   HELLO WORLD — 테마(기본 · 다크 · 크리스마스 · 신년) · 눈 · 매화 꽃잎
   ─ 설정 › 테마 탭에서 테마(자동/기본/다크/크리스마스)와 눈(자동/끄기/조금/보통/펑펑)을 고름
   ─ 자동 테마: 크리스마스 기간이면 크리스마스, 아니면 기기가 다크 모드일 때 다크, 그 밖엔 기본
   ─ 설정은 이 브라우저(localStorage 'hw_theme_v1')에 저장
   ─ 자동 테마: 한국 시간 12월 한 달 동안 크리스마스 테마, 1월 1일 ~ 17일은 신년 테마 (css/theme-ny.css)
   ─ 신년 테마에서는 눈 대신 매화 꽃잎이 날림 · 눈은 캔버스 한 장으로 그림. 탭이 안 보이면 멈추고, '동작 줄이기' 설정이면 자동일 때 꺼짐
   의존: css/theme.css (html.th-xmas · html.th-dark · html.th-soft 일 때만 적용되는 규칙), js/hw-core.js가 먼저 테마 클래스를 붙임
===================================================== */
(function(){
'use strict';
if(window.HW_XMAS) return;
const KEY='hw_theme_v1';
const THEMES=[['auto','자동'],['base','기본'],['soft','차분한 회색'],['dark','다크'],['xmas','크리스마스'],['ny','신년']];   /* 차분한 회색: 파란색을 회색으로 바꾼 기본 테마 (낚시 화면은 원래 색) */
const SNOWS=[['auto','자동'],['off','끄기'],['low','조금'],['mid','보통'],['high','펑펑']];
const COUNT={low:55,mid:120,high:240};
const FONT_HREF='https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,400;1,700&family=Pinyon+Script&family=Mountains+of+Christmas:wght@700&display=swap';

let st={theme:'auto',snow:'auto'};
try{ const s=JSON.parse(localStorage.getItem(KEY)||'{}'); if(THEMES.some(t=>t[0]===s.theme)) st.theme=s.theme; if(SNOWS.some(t=>t[0]===s.snow)) st.snow=s.snow }catch(e){}
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(st)) }catch(e){} };

function season(){ const k=new Date(Date.now()+9*3600e3), m=k.getUTCMonth()+1, d=k.getUTCDate(); return m===12?'xmas':m===1&&d<=17?'ny':'' }
function osDark(){ try{ return matchMedia('(prefers-color-scheme: dark)').matches }catch(e){ return false } }
function cur(){ if(st.theme!=='auto') return st.theme; return season()||(osDark()?'dark':'base') }
function themeOn(){ return cur()==='xmas'||cur()==='ny' }
function reduced(){ try{ return matchMedia('(prefers-reduced-motion: reduce)').matches }catch(e){ return false } }
function snowLevel(){ if(st.snow==='auto') return themeOn()&&!reduced()?(cur()==='ny'?'low':'mid'):'off'; return st.snow }

function loadFonts(){
  if(document.getElementById('hwXmasFont')) return;
  const l=document.createElement('link'); l.id='hwXmasFont'; l.rel='stylesheet'; l.href=FONT_HREF; document.head.appendChild(l);
}

/* ---------------- 눈 ---------------- */
let cv=null, cx=null, flakes=[], raf=0, last=0, W=0, H=0, dpr=1, level='off', wind=0, tAll=0;
const spr={};
function sprite(kind){
  if(spr[kind]) return spr[kind];
  const c=document.createElement('canvas'), s=64; c.width=c.height=s; const g=c.getContext('2d');
  if(kind==='petal'){        /* 매화 꽃잎 한 장 */
    g.fillStyle='#e58aa0'; g.beginPath(); g.moveTo(32,56); g.bezierCurveTo(8,44,8,16,26,9); g.lineTo(32,16); g.lineTo(38,9); g.bezierCurveTo(56,16,56,44,32,56); g.fill();
    g.fillStyle='#f6bccb'; g.beginPath(); g.moveTo(32,50); g.bezierCurveTo(16,40,16,22,27,15); g.lineTo(32,21); g.bezierCurveTo(36,30,36,42,32,50); g.fill();
  }else if(kind==='bloom'){  /* 매화 한 송이 */
    g.translate(s/2,s/2); for(let i=0;i<5;i++){ g.save(); g.rotate(i*Math.PI*.4); g.fillStyle='#d9506c'; g.beginPath(); g.arc(0,-15,12.5,0,7); g.fill(); g.fillStyle='#f0899f'; g.beginPath(); g.arc(-1.5,-16,8,0,7); g.fill(); g.restore() }
    g.fillStyle='#f2c14e'; g.beginPath(); g.arc(0,0,5.5,0,7); g.fill();
  }else if(kind==='dot'){
    const gr=g.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2);
    gr.addColorStop(0,'rgba(255,252,244,1)'); gr.addColorStop(.45,'rgba(255,250,238,.85)'); gr.addColorStop(1,'rgba(255,248,232,0)');
    g.fillStyle=gr; g.fillRect(0,0,s,s);
    g.strokeStyle='rgba(90,60,40,.28)'; g.lineWidth=2; g.beginPath(); g.arc(s/2,s/2,s*.3,0,Math.PI*2); g.stroke();   /* 밝은 종이 위에서도 보이게 옅은 테두리 */
  }else{
    g.translate(s/2,s/2); g.lineCap='round'; g.shadowColor='rgba(80,50,30,.45)'; g.shadowBlur=3; g.strokeStyle='rgba(255,251,242,.95)'; g.lineWidth=3;
    for(let i=0;i<6;i++){ g.save(); g.rotate(i*Math.PI/3);
      g.beginPath(); g.moveTo(0,0); g.lineTo(0,-27); g.moveTo(0,-15); g.lineTo(-7,-22); g.moveTo(0,-15); g.lineTo(7,-22); g.moveTo(0,-7); g.lineTo(-5,-11); g.moveTo(0,-7); g.lineTo(5,-11); g.stroke(); g.restore() }
    g.fillStyle='rgba(255,251,242,.95)'; g.beginPath(); g.arc(0,0,3.5,0,Math.PI*2); g.fill();
  }
  return spr[kind]=c;
}
function mkFlake(top){
  const r=Math.random()<.12?2.6+Math.random()*2.2:.7+Math.random()*2;
  return {x:Math.random()*W, y:top?-10-Math.random()*40:Math.random()*H, r,
    vy:16+r*13+Math.random()*12, amp:6+Math.random()*22, ph:Math.random()*6.28, fq:.4+Math.random()*1.1,
    a:.45+Math.random()*.5, cr:r>3.4&&Math.random()<.55, rot:Math.random()*6.28, vr:(Math.random()-.5)*.8};
}
function resize(){
  if(!cv) return;
  dpr=Math.min(window.devicePixelRatio||1,1.5); W=innerWidth; H=innerHeight;
  cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); cx.setTransform(dpr,0,0,dpr,0,0);
  fill();
}
function target(){ const base=COUNT[level]||0, area=Math.max(.35,Math.min(2.2,(W*H)/(1360*860))); return Math.round(base*area) }
function fill(){ const n=target(); while(flakes.length<n) flakes.push(mkFlake(false)); if(flakes.length>n) flakes.length=n }
function frame(t){
  raf=0;
  if(level==='off'||!cv) return;
  if(document.hidden){ last=0; return }
  const dt=last?Math.min(.05,(t-last)/1000):.016; last=t; tAll+=dt;
  wind=Math.sin(tAll*.13)*14+Math.sin(tAll*.041)*8;
  cx.clearRect(0,0,W,H);
  const ny=cur()==='ny', dot=sprite(ny?'petal':'dot'), cry=sprite(ny?'bloom':'cry');
  for(const f of flakes){
    f.y+=f.vy*dt; f.ph+=f.fq*dt; f.x+=(wind*(.4+f.r*.25)+Math.cos(f.ph)*f.amp*.6)*dt; f.rot+=f.vr*dt;
    if(f.y>H+12||f.x<-30||f.x>W+30){ Object.assign(f,mkFlake(true)); if(f.x<0||f.x>W) f.x=Math.random()*W }
    cx.globalAlpha=f.a;
    if(ny&&!f.cr){ const s=f.r*3.4+5; cx.save(); cx.translate(f.x,f.y); cx.rotate(f.rot*2); cx.scale(1,.55+.45*Math.cos(f.ph)); cx.drawImage(dot,-s/2,-s/2,s,s); cx.restore() }
    else if(f.cr){ const s=f.r*4.2; cx.save(); cx.translate(f.x,f.y); cx.rotate(f.rot); cx.drawImage(cry,-s/2,-s/2,s,s); cx.restore() }
    else{ const s=f.r*3.2; cx.drawImage(dot,f.x-s/2,f.y-s/2,s,s) }
  }
  cx.globalAlpha=1;
  raf=requestAnimationFrame(frame);
}
function startSnow(){
  level=snowLevel();
  if(level==='off'){ if(raf) cancelAnimationFrame(raf); raf=0; if(cv){ cv.remove(); cv=null; cx=null } flakes=[]; return }
  if(!cv){
    cv=document.createElement('canvas'); cv.id='hwSnow'; cv.setAttribute('aria-hidden','true');
    cx=cv.getContext('2d'); if(!cx){ cv=null; return }
    document.body.appendChild(cv); flakes=[];
  }
  resize();
  if(!raf){ last=0; raf=requestAnimationFrame(frame) }
}
addEventListener('resize',()=>{ if(cv) resize() });
document.addEventListener('visibilitychange',()=>{ if(!document.hidden&&cv&&!raf){ last=0; raf=requestAnimationFrame(frame) } });

/* ---------------- 테마 적용 ---------------- */
function apply(){
  const c=cur(), on=c==='xmas';
  if(c==='ny'&&!document.querySelector('link[href*="theme-ny.css"]')){ const b=document.querySelector('link[href*="css/theme.css"]'), l=document.createElement('link'); l.rel='stylesheet'; l.href=b?b.getAttribute('href').replace('theme.css','theme-ny.css'):'css/theme-ny.css'; document.head.appendChild(l) }
  document.documentElement.classList.toggle('th-xmas',on);
  document.documentElement.classList.toggle('th-dark',c==='dark');
  document.documentElement.classList.toggle('th-soft',c==='soft');
  document.documentElement.classList.toggle('th-ny',c==='ny');
  if(on) loadFonts();
  startSnow();
}

/* ---------------- 설정 › 테마 탭 ---------------- */
function seg(name,list,cur,attr){
  return `<div class="seg" role="group" aria-label="${name}">${list.map(([k,l])=>`<button type="button" ${attr}="${k}" aria-pressed="${k===cur}">${l}</button>`).join('')}</div>`;
}
function settingsHTML(){
  const c=cur(), on=c==='xmas', lv=snowLevel(), NM={base:'기본',soft:'차분한 회색',dark:'다크',xmas:'크리스마스',ny:'신년'};
  const tNote=st.theme==='auto'?`자동: 12월엔 크리스마스, 1월 1일 ~ 17일엔 신년, 그 밖엔 기기 설정에 따라 기본/다크 (지금은 ${NM[c]})`:`${NM[c]} 테마를 쓰는 중`;
  const lvName={off:'꺼짐',low:'조금',mid:'보통',high:'펑펑'}[lv];
  const sNote=st.snow==='auto'?`자동: 크리스마스 테마엔 눈, 신년 테마엔 매화 꽃잎 (지금은 ${lvName})${reduced()?' · 기기의 동작 줄이기 설정 때문에 자동일 땐 꺼 둠':''}`:`지금은 ${lvName}`;
  return `<div class="xm-set">
    <div class="row"><label>테마</label>${seg('테마',THEMES,st.theme,'data-xmth')}<span></span></div>
    <p class="xm-note">${tNote}</p>
    <div class="row"><label>${c==='ny'?'매화 꽃잎':'눈 내리기'}</label>${seg('눈 내리기',SNOWS,st.snow,'data-xmsnow')}<span></span></div>
    <p class="xm-note">${sNote}</p>
    <div class="xm-prev ${on?'on':c==='dark'?'dk':c==='ny'?'ny':''}" aria-hidden="true"><i></i><b>${on?'Merry Christmas':c==='ny'?'새해 복 많이 받으세요':'Hello, World'}</b><small>${on?'따뜻한 창가 · 크림색 종이 · 크림슨':c==='dark'?'짙은 남색 · 밝은 글자 · 눈이 편한 밤 화면':c==='ny'?'한지 · 쪽빛 · 다홍 · 새해 아침 산수':c==='soft'?'종이 화이트 · 차분한 회색':'종이 화이트 · 울트라마린 블루'}</small></div>
    <p class="mono" style="font-size:11px;color:var(--mid);margin:6px 0 0">설정은 이 브라우저에 저장됩니다. 눈과 꽃잎은 화면 위를 지나가기만 하고 클릭을 막지 않아요.</p>
  </div>`;
}
function rerender(){ const b=document.querySelector('#setBody .xm-set'); if(b) b.outerHTML=settingsHTML() }
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-xmth],[data-xmsnow]'); if(!t) return;
  if(t.dataset.xmth) st.theme=t.dataset.xmth; else st.snow=t.dataset.xmsnow;
  save(); apply(); rerender();
});

try{ matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{ if(st.theme==='auto') apply() }) }catch(e){}
window.HW_XMAS={settingsHTML,apply,get state(){ return {...st,on:themeOn(),cur:cur(),snow:snowLevel()} }};
apply();
})();
