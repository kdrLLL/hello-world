/* =====================================================
   HELLO WORLD — 도트 캐릭터 꾸미기 · 집에 배치
   ─ 꾸미기 화면(캐릭터 꾸미기) 위쪽 탭 「도트 캐릭터 / 엠블럼」 — 파츠는 직업과 상관없이 모두 공통
   ─ 「도트로 보이기」를 켜면 엠블럼이 나오던 곳(프로필 · 파티 · 전투)에 도트가 나옴 · 올린 캐릭터 이미지가 있으면 이미지가 먼저
   ─ 저장: HW_LOOK.dot = {on, 파츠…, pos} → 진행 저장 · 프로필에 함께 저장
   ─ 집: 내 캐릭터를 방에 세우고 끌어서 옮김 · 자세 5가지 · 같이 사는 사람의 캐릭터도 함께 보임 (SQL 25 필요)
   의존: dot.js(HW_DOT) · art.js(HW_LOOK) · game.js(HW_API · HW_HSNOW) · cohab.js(HW_COHAB) · hw-core.js(HW)
===================================================== */
(function(){
'use strict';
if(window.HW_DOTCHAR||!window.HW_DOT) return;
const D=window.HW_DOT, API=window.HW_API, HW=window.HW;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{ try{ API.toast(m) }catch(e){} };
const online=()=>!!(HW&&HW.online&&HW.sb&&HW.user);
const POSE=[['stand','서기'],['walk','걷기'],['sit','앉기'],['wave','인사'],['sleep','졸기']];
/* 부위 칸: [부위, 이름, 색들, 그림에서 보여 줄 범위(x,y,한 변)] */
const CATS=[['skin','피부',['skin'],[8,14,48]],['bang','앞머리',['hair'],[8,12,48]],['side','옆머리',['hair'],[6,16,52]],['back','뒷머리',['hairb'],[0,4,72]],['brow','눈썹',['hair'],[14,32,36]],['eye','눈',['eyec'],[14,34,36]],['mouth','입',[],[20,40,24]],['face','볼 · 점',[],[14,34,36]],['glass','안경',[],[10,24,44]],['hat','모자 · 장식',['hc','c2'],[0,0,64]],
  ['top','상의',['c1','c2'],[8,50,48]],['legs','하의',['c3'],[12,62,40]],['shoe','신발',['c4','c2'],[16,70,32]],['cape','망토 · 등',['cc'],[0,32,64]],['hand','소품',['hc','c2'],[0,0,92]]];
/* 설빔처럼 상점에서 사는 파츠: 가지고 있거나 이벤트 중일 때만 목록에 보임 (안 샀으면 잠금) */
const lockOf=(k,v)=>{ const n=D.LOCK&&D.LOCK[k]&&D.LOCK[k][v]; return n&&!(API.invCount&&API.invCount(n)>0)?n:'' };
const optsOf=k=>D.PARTS[k].o.filter(([v])=>!lockOf(k,v)||(window.HW_NYEV&&window.HW_NYEV.active())||(E.L&&E.L[k]===v));
const catOf=k=>CATS.find(c=>c[0]===k)||CATS[0];
/* 고르는 파츠만 보이게 — 나머지는 맨 캐릭터 */
function iso(k,v){ const L=E.L, plain='#e6dccb', b={...D.BLANK,skin:L.skin,hair:L.hair,hairb:L.hairb,eyec:L.eyec,hc:L.hc,cc:L.cc,c1:plain,c2:plain,c3:'#cfc3b0',c4:'#b9ab96',eye:'none',mouth:'none',brow:'none'};
  if(k==='skin'||k==='glass'||k==='brow') b.eye='dot'; if(k==='skin') b.mouth='small'; if(k==='skin'||k==='glass'||k==='eye') b.brow='basic';
  catOf(k)[2].forEach(c=>b[c]=L[c]); if(k==='side'||k==='back') b.hairb=L.hairb; if(k==='hand') b.c1=L.c1; b[k]=v; return b }
const tmp=document.createElement('canvas');
function crop(cv,k,v){ const [x,y,n]=catOf(k)[3]; D.draw(tmp,iso(k,v),{raw:1}); const N=n*3; cv.width=N; cv.height=N; const g=cv.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(tmp,x,y,n,n,0,0,N,N) }
const look=()=>window.HW_LOOK.get();
const mine=()=>{ const d=look().dot; return d&&typeof d==='object'?d:null };
function store(dot){ window.HW_LOOK.set({...look(),dot}); try{ localStorage.setItem('hw-look3',JSON.stringify(look())) }catch(e){} HW.savePlayer&&setTimeout(()=>HW.savePlayer(),500); setTimeout(()=>window.HW_publishProfile&&window.HW_publishProfile(),900) }

/* ---------------- 꾸미기 화면 ---------------- */
const E={tab:'dot',part:'bang',L:null,U:[],R:[],pose:'stand',f:0,dirty:false};
function ensure(){
  const scr=$('#custom'), body=$('#custom .cz-body'); if(!scr||!body) return null;
  if(!$('#dcTabs')){
    body.insertAdjacentHTML('beforebegin','<div class="dc-tabs" id="dcTabs" role="tablist" aria-label="꾸미기 종류"><button role="tab" data-dctab="dot">도트 캐릭터</button><button role="tab" data-dctab="emb">엠블럼</button></div><div class="dc" id="dcBox"></div>');
    $('#dcBox').innerHTML=`<section class="dc-stage"><canvas id="dcBig" width="${D.W}" height="${D.H}" aria-label="도트 캐릭터 미리보기"></canvas>
      <div class="dc-row" id="dcPose"></div><div class="dc-row"><button class="btn sm ghost" data-dc="undo">되돌리기</button><button class="btn sm ghost" data-dc="redo">다시</button><button class="btn sm ghost" data-dc="rnd1">이 칸만 무작위</button><button class="btn sm ghost" data-dc="rnd">전체 무작위</button><button class="btn sm ghost" data-dc="base">처음부터</button><button class="btn sm ghost" data-dc="png">이미지로 받기</button></div>
      <p class="dc-note">도트 캐릭터는 집과 결혼식에 나와요. 전투 · 프로필 · 파티에는 엠블럼이 나와요.</p>
      <div class="dc-row"><button class="btn solid" data-dc="save">저장</button><button class="btn" data-dc="house">집에 배치하러 가기</button></div></section>
      <section class="dc-panel"><div class="dc-ptabs" id="dcPt" aria-label="고를 부위"></div><div id="dcOpts"></div></section>` }
  return scr;
}
function load(){ const m=mine(); E.L=D.norm(m||D.BLANK); E.dirty=false; E.U=[]; E.R=[] }
function change(o){ E.U.push(E.L); if(E.U.length>100) E.U.shift(); E.R=[]; E.L=D.norm(o); E.dirty=true; paint() }
function open(){ if(!ensure()) return; if(!E.L||!E.dirty) load(); paint() }
function paint(){
  if(!ensure()) return; const dot=E.tab==='dot';
  document.querySelectorAll('[data-dctab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.dctab===E.tab)));
  $('#dcBox').hidden=!dot; $('#custom .cz-body').hidden=dot; if(!dot) return;
  $('#dcPose').innerHTML=POSE.map(([k,n])=>`<button class="btn sm ${E.pose===k?'solid':'ghost'}" data-dcpose="${k}">${n}</button>`).join('');
  const C=catOf(E.part), pt=$('#dcPt'), px=pt.scrollLeft, old=$('#dcOpts .dc-os'), keep=old&&old.dataset.k===E.part?old.scrollTop:0;
  pt.innerHTML=CATS.map(([k,n])=>`<button class="${k===E.part?'on':''}" aria-pressed="${k===E.part}" data-dcpt="${k}"><canvas data-k="${k}" data-val="${E.L[k]}"></canvas>${n}</button>`).join(''); pt.scrollLeft=px;
  const cols=C[2].map(k=>`<h3>${D.COLS[k].n}</h3><div class="dc-sw">${k==='hairb'?`<button class="dc-same ${E.L.hairb?'':'on'}" aria-pressed="${!E.L.hairb}" data-dccol="hairb" data-v="">앞머리와 같게</button>`:''}${D.COLS[k].l.map(c=>`<button style="--c:${c}" class="${E.L[k]===c?'on':''}" aria-pressed="${E.L[k]===c}" data-dccol="${k}" data-v="${c}" aria-label="${D.COLS[k].n} ${c}"></button>`).join('')}<label class="${!E.L[k]||D.COLS[k].l.includes(E.L[k])?'':'on'}">직접 고르기<input type="color" data-dcpick="${k}" value="${E.L[k]||E.L.hair}"></label></div>`).join('');
  $('#dcOpts').innerHTML=cols+(C[0]==='skin'?'':`<h3>${C[1]}</h3><div class="dc-os" data-k="${C[0]}">${optsOf(C[0]).map(([v,n])=>`<button class="dc-o ${lockOf(C[0],v)?'lk':''} ${E.L[C[0]]===v?'on':''}" aria-pressed="${E.L[C[0]]===v}" data-dcpart="${C[0]}" data-v="${v}"><canvas data-k="${C[0]}" data-val="${v}"></canvas><span>${lockOf(C[0],v)?'설날 상점':n}</span></button>`).join('')}</div>`);
  const os=$('#dcOpts .dc-os'); if(os) os.scrollTop=keep;
  $('[data-dc=undo]').disabled=!E.U.length; $('[data-dc=redo]').disabled=!E.R.length;
  thumbs(); big();
}
const thumbs=()=>document.querySelectorAll('#dcBox canvas[data-k]').forEach(c=>crop(c,c.dataset.k,c.dataset.val));
const any=(l,x)=>{ const q=l.filter(v=>v!==x); return q[Math.floor(Math.random()*q.length)] };
function rndPart(){ const C=catOf(E.part), o={...E.L}; if(D.PARTS[C[0]]) o[C[0]]=any(D.PARTS[C[0]].o.map(x=>x[0]).filter(v=>!lockOf(C[0],v)),o[C[0]]); C[2].forEach(k=>o[k]=any(D.COLS[k].l,o[k])); change(o) }
function png(){ const c=document.createElement('canvas'), n=12; D.draw(tmp,E.L,{pose:E.pose}); c.width=D.W*n; c.height=D.H*n; const g=c.getContext('2d'); g.imageSmoothingEnabled=false; g.drawImage(tmp,0,0,c.width,c.height);
  c.toBlob(b=>{ if(!b) return say('이미지를 만들지 못했어요'); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='hello-world-character.png'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); say('캐릭터 이미지를 받았어요 (배경 투명)') }) }
const big=()=>{ const c=$('#dcBig'); c&&E.L&&D.draw(c,E.L,{pose:E.pose,f:E.f,scale:5}) };
function save(){ const m=mine(); store({...E.L,pos:m&&m.pos||null}); E.dirty=false; say('도트 캐릭터를 저장했어요 — 집과 결혼식에 나와요'); window.HW_ev&&window.HW_ev('dot_save',1); window.SFX&&window.SFX('ok'); push(true) }

/* ---------------- 집에 배치 ----------------
   pos = {o:집주인 id('me'=내 집), h:집, r:방, x,y:발 위치(칸), p:자세, f:좌우} */
const H={list:[],err:null,at:0,key:'',sel:false,drag:null,fr:0,busy:false};
const num=(v,a,b)=>Math.max(a,Math.min(b,+v||0));
function cleanPos(p,n){ if(!p||typeof p!=='object') return null; return {o:String(p.o||''),h:String(p.h||''),r:String(p.r||''),x:num(p.x,0,n?n.w:20),y:num(p.y,.6,n?n.h:20),p:POSE.some(q=>q[0]===p.p)?p.p:'stand',f:p.f?1:0} }
const now=()=>{ try{ return window.HW_HSNOW() }catch(e){ return null } };        /* 지금 보는 집: {house,room,w,h,guest,deco,main} */
const homeOwner=()=>{ const C=window.HW_COHAB&&window.HW_COHAB.data; return C&&C.home?C.home.owner:null };
const viewKey=n=>n.guest?homeOwner()||'?':'me';
const hereMine=n=>{ const m=mine(), p=m&&cleanPos(m.pos,n); return p&&p.o===viewKey(n)&&p.h===n.house&&p.r===n.room?p:null };
function people(){
  const n=now(); if(!n) return []; const out=[], p=hereMine(n);
  if(p) out.push({me:1,nick:nick(),L:mine(),p});
  if(n.guest||n.main) H.list.forEach(v=>{ const q=cleanPos(v.data&&v.data.pos,n); if(q&&q.h===n.house&&q.r===n.room) out.push({uid:v.uid,nick:v.nick||'동거인',L:v.data.look,p:q}) });
  return out;
}
const nick=()=>{ try{ return API.name||HW.nick() }catch(e){ return '나' } };
let SHOWN=[];
function css(el,p,n){ el.style.left=(p.x/n.w*100)+'%'; el.style.top=((p.y+2)/(n.h+2)*100)+'%'; el.style.width=(D.CELL/n.w*100)+'%'; el.style.zIndex=String(10+Math.round((p.y+(p.p==='sit'||p.p==='sleep'?.7:0))*3)+1) }
function house(){                       /* game.js renderHouse 끝에서 부름 */
  const n=now(), room=$('#room'); if(!n||!room) return;
  room.querySelectorAll('.dh').forEach(e=>e.remove()); SHOWN=people();
  SHOWN.forEach((v,i)=>{ const e=document.createElement('div'); e.className='dh'+(v.me?' me':'')+(v.me&&H.sel?' sel':''); e.dataset.dh=i; e.innerHTML=`<canvas width="${D.W}" height="${D.H}"></canvas><span>${esc(v.nick)}</span>`; css(e,v.p,n); room.appendChild(e); v.el=e; D.draw(e.firstChild,v.L,{pose:v.p.p,f:H.fr,flip:v.p.f,scale:3}) });
  room.classList.toggle('hasdeco',!!n.deco); bar(n);
}
function bar(n){
  const wrap=$('#house .hwrap'); if(!wrap) return; let b=$('#dhBar'); if(!b){ wrap.insertAdjacentHTML('afterend','<div class="dh-bar" id="dhBar"></div>'); b=$('#dhBar') }
  const m=mine(), p=hereMine(n), lonely=H.err==='sql'&&(n.guest||(C()&&C().house||[]).some(x=>x.status==='ok'));
  b.innerHTML=!m?'<b>내 도트 캐릭터</b><span>아직 없어요. 만들면 이 방에 세워 둘 수 있어요.</span><button class="btn sm solid" data-dhgo>도트 캐릭터 만들기</button>'
    :!p?`<b>내 도트 캐릭터</b><span>${m.pos?`지금은 다른 방(${esc(m.pos.r||'')})에 있어요.`:'아직 집에 없어요.'}</span><button class="btn sm solid" data-dhcall>이 방에 세우기</button>`
    :`<b>내 도트 캐릭터</b>${POSE.map(([k,t])=>`<button class="btn sm ${p.p===k?'solid':'ghost'}" data-dhpose="${k}">${t}</button>`).join('')}<button class="btn sm ghost" data-dhflip>좌우 바꾸기</button><button class="btn sm ghost" data-dhout>방에서 빼기</button><button class="btn sm ghost" data-dhgo>꾸미기</button><span>${n.deco?'꾸미기 모드에서는 가구만 옮길 수 있어요.':'캐릭터를 끌어서 옮겨요.'}</span>`;
  if(lonely) b.innerHTML+='<span class="dh-sql">서버에 SQL 25번이 적용되면 같이 사는 사람의 캐릭터도 보여요.</span>';
}
const C=()=>window.HW_COHAB&&window.HW_COHAB.data;
function setPos(p){ const m=mine(); if(!m) return; store({...m,pos:p}); house(); clearTimeout(H.t); H.t=setTimeout(()=>push(true),700) }

/* ---- 서버: 내 캐릭터 올리기 · 같이 사는 사람 캐릭터 받기 ---- */
const noSql=e=>/function|does not exist|schema cache|PGRST202/i.test(String(e&&(e.message||e.code)||e));
async function rpc(n,a){ const {data,error}=await HW.sb.rpc(n,a||{}); if(error) throw error; return data }
const shared=()=>{ const c=C(); return !!c&&(!!c.home||(c.house||[]).some(x=>x.status==='ok')) };
async function push(force){
  if(!online()||!shared()) return; const m=mine(); let owner=null, data=null;
  if(m&&m.pos){ const {pos,on,...L}=m; owner=pos.o==='me'?HW.user.id:pos.o; data={look:D.norm(L),pos:cleanPos(pos)} }
  const k=JSON.stringify([owner,data]); if(!force&&k===H.key) return;
  try{ const r=await rpc('hw_house_char_put',{p_owner:owner,p_data:data}); if(r&&r.ok){ H.key=k; H.err=null } else if(r&&r.reason==='gone'&&m&&m.pos&&m.pos.o!=='me'){ store({...m,pos:null}); house() } }catch(e){ H.err=noSql(e)?'sql':'net' }
}
async function pull(){
  if(!online()||!shared()||H.busy) { if(!shared()&&H.list.length){ H.list=[]; house() } return } H.busy=true;
  try{ const L=await rpc('hw_house_chars',{p_owner:homeOwner()||HW.user.id}); H.err=null; const v=(Array.isArray(L)?L:[]).filter(x=>x&&x.uid!==HW.user.id), k=JSON.stringify(v); if(k!==H.lk){ H.lk=k; H.list=v; if(!H.drag) house() } }
  catch(e){ const w=noSql(e)?'sql':'net'; if(H.err!==w){ H.err=w; if(!H.drag) house() } } finally{ H.busy=false }
}
const onHouse=()=>document.body.dataset.screen==='house'&&!document.hidden;
setInterval(()=>{ if(onHouse()) push(false).then(pull) },8000);
HW.on&&HW.on('screen',id=>{ if(id==='custom') setTimeout(open,0); if(id==='house') setTimeout(()=>{ house(); push(false).then(pull) },900) });

/* ---- 움직임: 보이는 화면에서만 ---- */
setInterval(()=>{ if(document.hidden) return; const s=document.body.dataset.screen;
  if(s==='custom'&&E.tab==='dot'){ E.f=(E.f+1)%8; big() }
  else if(s==='house'){ H.fr=(H.fr+1)%8; SHOWN.forEach((v,i)=>{ if(v.el&&v.el.isConnected) D.draw(v.el.firstChild,v.L,{pose:v.p.p,f:(H.fr+i*3)%8,flip:v.p.f,scale:3}) }) } },170);

/* ---- 끌어서 옮기기 (내 캐릭터만 · 가구 꾸미기 중이 아닐 때) ---- */
document.addEventListener('pointerdown',e=>{ const t=e.target.closest&&e.target.closest('.dh.me'); if(!t) return; const n=now(); if(!n||n.deco) return; e.preventDefault();
  const r=$('#room').getBoundingClientRect(), v=SHOWN[+t.dataset.dh]; if(!v) return; H.sel=true; t.classList.add('sel','drag');
  H.drag={v,t,n,id:e.pointerId,dx:v.p.x-(e.clientX-r.left)/r.width*n.w,dy:v.p.y+2-(e.clientY-r.top)/r.height*(n.h+2),moved:false}; try{ t.setPointerCapture(e.pointerId) }catch(x){} });
document.addEventListener('pointermove',e=>{ const g=H.drag; if(!g||e.pointerId!==g.id) return; const r=$('#room').getBoundingClientRect();
  g.v.p.x=num((e.clientX-r.left)/r.width*g.n.w+g.dx,.6,g.n.w-.6); g.v.p.y=num((e.clientY-r.top)/r.height*(g.n.h+2)+g.dy-2,.8,g.n.h); g.moved=true; css(g.t,g.v.p,g.n) });
['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,e=>{ const g=H.drag; if(!g||e.pointerId!==g.id) return; H.drag=null; g.t.classList.remove('drag'); if(g.moved) setPos({...g.v.p,x:Math.round(g.v.p.x*16)/16,y:Math.round(g.v.p.y*16)/16}) }));

document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t) return; const d=t.dataset;
  if(d.dctab){ E.tab=d.dctab; paint(); if(E.tab==='emb'&&window.renderCustom) window.renderCustom(); return }
  if(d.dcpose){ E.pose=d.dcpose; paint(); return }
  if(d.dcpt){ E.part=d.dcpt; paint(); const q=$(`[data-dcpt="${E.part}"]`), w=$('#dcPt'); w.scrollLeft=q.offsetLeft-w.offsetLeft-(w.clientWidth-q.offsetWidth)/2; return }
  if(d.dcpart&&lockOf(d.dcpart,d.v)) return say(`「${lockOf(d.dcpart,d.v)}」 — 신년 이벤트의 설날 상점에서 엽전으로 살 수 있어요`);
  if(d.dcpart||d.dccol){ const y=$('#custom')&&$('#custom').scrollTop, Y=scrollY; change({...E.L,[d.dcpart||d.dccol]:d.v}); $('#custom').scrollTop=y; if(scrollY!==Y) scrollTo(0,Y); return }
  if(d.dc==='rnd'){ change(D.random()); return }
  if(d.dc==='rnd1'){ rndPart(); return }
  if(d.dc==='undo'){ if(E.U.length){ E.R.push(E.L); E.L=E.U.pop(); E.dirty=true; paint() } return }
  if(d.dc==='redo'){ if(E.R.length){ E.U.push(E.L); E.L=E.R.pop(); E.dirty=true; paint() } return }
  if(d.dc==='base'){ change(D.BLANK); return }
  if(d.dc==='png'){ png(); return }
  if(d.dc==='save'){ save(); return }
  if(d.dc==='house'){ if(E.dirty||!mine()) save(); API.go('house'); return }
  if('dhgo' in d){ E.tab='dot'; API.go('custom'); return }
  const n=now(); if(!n) return;
  if('dhcall' in d){ setPos({o:viewKey(n),h:n.house,r:n.room,x:n.w/2,y:Math.min(n.h,n.h*.75),p:'stand',f:0}); say('캐릭터를 방에 세웠어요 — 끌어서 옮길 수 있어요'); return }
  const p=hereMine(n); if(!p) return;
  if(d.dhpose) setPos({...p,p:d.dhpose}); else if('dhflip' in d) setPos({...p,f:p.f?0:1}); else if('dhout' in d) setPos(null);
});
document.addEventListener('input',e=>{ const k=e.target.dataset&&e.target.dataset.dcpick; if(k){ if(!E.pre) E.pre=E.L; E.L={...E.L,[k]:e.target.value}; E.dirty=true; thumbs(); big() } });
document.addEventListener('change',e=>{ if(e.target.dataset&&e.target.dataset.dcpick){ if(E.pre){ E.U.push(E.pre); E.R=[]; E.pre=null } paint() } });

window.HW_DOTCHAR={house,open,push,pull,people,get draft(){ return E.L }};
if(document.body.dataset.screen==='custom') open(); if(document.body.dataset.screen==='house') house();
})();
