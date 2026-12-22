/* =====================================================
   HELLO WORLD — 결혼 (지도 › L11 별빛 예배당)
   · 청혼: 소셜 › 친구 › 관계 창에서 (연인 · 친밀도 Lv.7 · 약혼 반지) → 받아들이면 약혼 (friends.js)
   · 예배당 화면: 예정된 결혼식 목록(모든 시드) · 내 결혼 준비(날짜 정하기 · 청첩장 보내기 · 취소)
   · 결혼식: 실시간 채널 hw-wed-<id> — 신랑신부와 하객이 같은 식장에 모임
       두 사람이 서약을 쓰고 「서약합니다」 → 「반지 교환」 → 서버에서 부부로 기록(hw_wed_complete)
       → 모두에게 축하 연출 · 두 사람은 전용 「결혼 반지」, 하객은 「웨딩 케이크」를 받음
       하객은 언제든 꽃잎 · 하트 · 폭죽 · 박수 · 비눗방울로 축하 (모든 화면에 보임)
   서버: hw_weddings · hw_wed_plan / hw_wed_invite / hw_wed_complete / hw_wed_cancel (setup.sql 14)
   의존: js/game.js(HW_API) · js/hw-core.js(HW) · js/friends.js(HW_FRIENDS) · js/progress.js(HW_PX)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const me=()=>HW.user&&HW.user.id;
const say=m=>API.toast(m);
const SFX=k=>window.SFX&&window.SFX(k);
const myNick=()=>{ const s=API.getState(); return s.name||API.name||'시드' };
const pad=n=>String(n).padStart(2,'0');
const when=t=>{ const d=new Date(t); return `${d.getMonth()+1}월 ${d.getDate()}일 ${pad(d.getHours())}:${pad(d.getMinutes())}` };
const MSG={login:'로그인한 계정에서만 쓸 수 있어요',notengaged:'약혼한 사이에서만 결혼식을 준비할 수 있어요',time:'결혼식은 지금부터 30일 안으로 정해 주세요',gone:'이미 끝났거나 취소된 결혼식이에요'};
const VOWS=['기쁠 때나 슬플 때나 곁에 있을게.','이 행성에 처음 핀 꽃처럼, 너를 아낄게.','아크가 멈추는 날까지 함께할게.','네가 일군 땅에 같이 씨앗을 심을게.'];
async function rpc(n,a){ const {data,error}=await HW.sb.rpc(n,a); if(error) throw error; return data }

const W={list:[],done:[],ready:false,broken:false,ch:null,room:null};
const partner=()=>{ const F=window.HW_FRIENDS; return F?F.list().find(v=>v.rel==='약혼'||v.rel==='부부'):null };
const myPlan=()=>W.list.find(w=>w.a===me()||w.b===me());
const canEnter=w=>{ const t=new Date(w.at).getTime(), now=Date.now(); return now>=t-30*60e3&&now<=t+6*3600e3 };

async function load(){
  if(!online()) return render();
  try{
    const since=new Date(Date.now()-6*3600e3).toISOString();
    const [a,b]=await Promise.all([
      HW.sb.from('hw_weddings').select('id,a,b,nick_a,nick_b,at,msg,status').eq('status','plan').gte('at',since).order('at',{ascending:true}).limit(40),
      HW.sb.from('hw_weddings').select('id,a,b,nick_a,nick_b,at,status,done_at').eq('status','done').order('done_at',{ascending:false}).limit(6)]);
    if(a.error) throw a.error; W.list=a.data||[]; W.done=b.data||[]; W.ready=true; W.broken=false;
  }catch(e){ W.broken=true; console.warn('[HW] 결혼식 서버 준비 안 됨 — setup.sql 최신 버전을 실행하세요',e) }
  live(); render();
}
function live(){ if(W.ch||!online()||W.broken) return; try{ W.ch=HW.sb.channel('hw-weddings-'+me()).on('postgres_changes',{event:'*',schema:'public',table:'hw_weddings'},()=>{ clearTimeout(W.t); W.t=setTimeout(load,300) }).subscribe() }catch(e){} }

/* ---------------- 예배당 화면 ---------------- */
const HALL=`<svg class="wed-hall" viewBox="0 0 400 150" aria-hidden="true"><rect width="400" height="150" fill="#1d2a6e"/><g fill="#ffd54a">${[[40,30],[90,18],[150,40],[250,22],[320,36],[370,16],[210,12]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g>
 <path d="M140 150V70A60 60 0 0 1 260 70V150Z" fill="#f3f2ee"/><path d="M160 150V78A40 40 0 0 1 240 78V150Z" fill="#cddbff"/><circle cx="200" cy="84" r="16" fill="#ffd54a"/><path d="M200 70V98M186 84H214" stroke="#d0566b" stroke-width="3"/>
 <rect x="190" y="118" width="20" height="32" fill="#d0566b"/><g fill="#7dd3c0"><circle cx="120" cy="138" r="12"/><circle cx="280" cy="138" r="12"/></g></svg>`;
function render(){
  const box=$('#wedMain'); if(!box) return;
  if(!online()){ box.innerHTML=`<div class="wed-wrap">${HALL}<div class="hw-empty"><b>로그인하면 예배당을 이용할 수 있어요</b></div></div>`; return }
  if(W.broken){ box.innerHTML=`<div class="wed-wrap">${HALL}<p class="hw-err">결혼식 서버가 아직 준비되지 않았어요. 관리자: Supabase SQL Editor에서 supabase/setup.sql을 다시 실행해 주세요.</p></div>`; return }
  if(!W.ready){ box.innerHTML='<p class="mono" style="padding:20px">불러오는 중…</p>'; load(); return }
  const p=partner(), plan=myPlan();
  let mine='';
  if(!p) mine=`<p>아직 약혼한 상대가 없어요.</p><ol class="wed-steps"><li>친구와 친밀도를 쌓아 <b>연인</b>이 돼요 (친밀도 Lv.5)</li><li>친밀도 <b>Lv.7</b>이 되면, 세공으로 만든 <b>약혼 반지</b>(세공 Lv.3)를 들고 소셜 › 친구 › 「관계」에서 <b>청혼</b>해요</li><li>상대가 받아들이면 약혼! 이곳에서 결혼식 날짜를 정하고 청첩장을 보내요</li></ol>`;
  else if(p.rel==='부부') mine=`<div class="wed-couple"><b>${esc(myNick())} ♥ ${esc(p.nick)}</b><span>부부</span></div><p>두 분의 결혼을 축하해요! 결혼 반지는 캐릭터 › 장신구에 낄 수 있어요.</p>`;
  else if(!plan) mine=`<div class="wed-couple"><b>${esc(myNick())} ♥ ${esc(p.nick)}</b><span>약혼</span></div>
    <form class="wed-form" data-wedplan><label class="eyebrow" for="wedAt">결혼식 날짜 · 시간</label><input id="wedAt" name="at" type="datetime-local" required value="${toLocal(Date.now()+10*60e3)}">
      <label class="eyebrow" for="wedMsg">초대 문구 (선택)</label><input id="wedMsg" name="msg" maxlength="120" placeholder="저희 두 사람, 별빛 아래에서 약속합니다.">
      <button class="btn solid">결혼식 날짜 정하기</button></form>`;
  else { const F=window.HW_FRIENDS?window.HW_FRIENDS.list().filter(v=>v.uid!==p.uid):[];
    mine=`<div class="wed-couple"><b>${esc(myNick())} ♥ ${esc(p.nick)}</b><span>약혼 · ${when(plan.at)}</span></div>${plan.msg?`<p class="wed-msg">“${esc(plan.msg)}”</p>`:''}
    <div class="lg-acts" style="justify-content:flex-start"><button class="btn solid" data-wedenter="${plan.id}" ${canEnter(plan)?'':'disabled'}>${canEnter(plan)?'식장 입장':'식 30분 전부터 입장할 수 있어요'}</button><button class="btn ghost sm" data-wedre>날짜 바꾸기</button><button class="btn ghost sm" data-wedcancel="${plan.id}">결혼식 취소</button></div>
    <div class="wed-inv"><div class="eyebrow">청첩장 보내기 · 받은 친구의 우편함으로 가요</div>${F.length?`<form data-wedinv="${plan.id}"><div class="wed-pick">${F.map(v=>`<label><input type="checkbox" value="${esc(v.uid)}" checked> ${esc(v.nick)}</label>`).join('')}</div><button class="btn sm solid">청첩장 보내기</button></form>`:'<p class="mono">초대할 친구가 없어요</p>'}</div>` }
  if(W.edit&&plan&&p&&p.rel==='약혼') mine=`<div class="wed-couple"><b>${esc(myNick())} ♥ ${esc(p.nick)}</b><span>약혼</span></div><form class="wed-form" data-wedplan><label class="eyebrow" for="wedAt">결혼식 날짜 · 시간</label><input id="wedAt" name="at" type="datetime-local" required value="${toLocal(new Date(plan.at).getTime())}"><label class="eyebrow" for="wedMsg">초대 문구</label><input id="wedMsg" name="msg" maxlength="120" value="${esc(plan.msg||'')}"><button class="btn solid">저장</button></form>`;
  const others=W.list;
  HW.paint(box,`<div class="wed-wrap">${HALL}
    <header class="wed-head"><small class="eyebrow">L11 · STARLIGHT CHAPEL</small><h1 class="serif">별빛 예배당</h1><p class="mono">아크 꼭대기 바로 아래, 처음으로 별이 보이는 유리 천장 아래의 작은 예배당. 시드들이 평생을 약속하는 곳이에요.</p></header>
    <div class="wed-grid"><section class="wed-card"><div class="eyebrow">내 결혼 준비</div>${mine}</section>
      <section class="wed-card"><div class="eyebrow">예정된 결혼식 · ${others.length}</div>${others.length?others.map(w=>`<div class="wed-row"><div><b>${esc(w.nick_a||'시드')} ♥ ${esc(w.nick_b||'시드')}</b><small class="mono">${when(w.at)}${w.msg?` · ${esc(w.msg)}`:''}</small></div><button class="btn sm ${canEnter(w)?'solid':''}" data-wedenter="${w.id}" ${canEnter(w)?'':'disabled'}>${canEnter(w)?(w.a===me()||w.b===me()?'식장 입장':'하객으로 참석'):'아직 준비 중'}</button></div>`).join(''):'<p class="mono">예정된 결혼식이 없어요</p>'}
        ${W.done.length?`<div class="eyebrow" style="margin-top:14px">최근 부부가 된 시드</div>${W.done.map(w=>`<div class="wed-row done"><b>${esc(w.nick_a||'시드')} ♥ ${esc(w.nick_b||'시드')}</b><small class="mono">${w.done_at?when(w.done_at):''}</small></div>`).join('')}`:''}</section></div></div>`);
}
function toLocal(ms){ const d=new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` }

/* ---------------- 결혼식장 (실시간) ---------------- */
function enter(id){
  const w=W.list.find(x=>x.id===+id); if(!w) return;
  leaveRoom(); const rp=document.querySelector('#hwRelPop'); if(rp) rp.hidden=true;
  const role=w.a===me()?'a':w.b===me()?'b':'guest';
  const R=W.room={w,role,ppl:{},vow:{a:'',b:''},stage:'wait',married:false,ch:null};
  R.ppl[me()]={nick:myNick(),role,seen:Date.now()};
  R.ch=HW.sb.channel('hw-wed-'+w.id,{config:{broadcast:{self:false}}});
  ['hello','state','vow','married','fx','bye'].forEach(ev=>R.ch.on('broadcast',{event:ev},({payload:p})=>onMsg(ev,p||{})));
  R.ch.subscribe(st=>{ if(st==='SUBSCRIBED'){ hello(); R.helloT=setInterval(()=>{ hello(); prune() },4000) } });
  roomRender();
}
function send(ev,p){ const R=W.room; if(R&&R.ch) try{ R.ch.send({type:'broadcast',event:ev,payload:{...p,from:me()}}) }catch(e){} }
function hello(){ const R=W.room; if(!R) return; R.ppl[me()].seen=Date.now(); send('hello',{nick:myNick(),role:R.role}) }
function prune(){ const R=W.room; if(!R) return; let ch=false; Object.entries(R.ppl).forEach(([u,p])=>{ if(u!==me()&&Date.now()-p.seen>13000){ delete R.ppl[u]; ch=true } }); if(ch) roomRender() }
const both=()=>{ const R=W.room; return R&&R.ppl[R.w.a]&&R.ppl[R.w.b] };
function onMsg(ev,p){
  const R=W.room; if(!R) return;
  if(ev==='hello'){ const isNew=!R.ppl[p.from]; R.ppl[p.from]={nick:p.nick||'시드',role:p.role,seen:Date.now()}; if(isNew){ if(R.role!=='guest') send('state',{vow:R.vow,married:R.married}); if(p.role==='guest') fx('clap',true); roomRender() } return }
  if(ev==='state'){ if(p.vow){ R.vow.a=R.vow.a||p.vow.a||''; R.vow.b=R.vow.b||p.vow.b||'' } if(p.married&&!R.married) married(false); roomRender(); return }
  if(ev==='vow'&&(p.from===R.w.a||p.from===R.w.b)){ R.vow[p.from===R.w.a?'a':'b']=String(p.t||'').slice(0,120); SFX('ok'); roomRender(); return }
  if(ev==='married') return married(false);
  if(ev==='fx') return fx(p.k,true);
  if(ev==='bye'){ delete R.ppl[p.from]; roomRender() }
}
function vow(t){ const R=W.room; if(!R||R.role==='guest') return; t=String(t||'').trim().slice(0,120); if(!t) return say('서약을 적어 주세요'); R.vow[R.role]=t; send('vow',{t}); SFX('ok'); roomRender() }
async function rings(){
  const R=W.room; if(!R||R.role==='guest'||!R.vow.a||!R.vow.b) return;
  try{ const r=await rpc('hw_wed_complete',{p_id:R.w.id}); if(!r||!r.ok) return say(MSG[r&&r.reason]||'반지를 교환할 수 없어요'); send('married',{}); married(true) }
  catch(e){ say('실패: '+(e.message||e)) }
}
function married(){
  const R=W.room; if(!R||R.married) return; R.married=true; R.stage='done';
  const k='hw-wed-got-'+R.w.id+'-'+me(); let got=null; try{ got=localStorage.getItem(k) }catch(e){}
  if(!got){ try{ localStorage.setItem(k,'1') }catch(e){}
    if(R.role!=='guest'){ API.addItems({'결혼 반지':1}); window.HW_PX&&window.HW_PX.setWed({id:R.w.id,with:R.role==='a'?R.w.b:R.w.a,at:Date.now()}); say('결혼 반지를 받았어요 — 캐릭터 › 장신구에 낄 수 있어요') }
    else { API.addItems({'웨딩 케이크':1}); say('하객 답례로 웨딩 케이크를 받았어요') }
    HW.savePlayer&&setTimeout(()=>HW.savePlayer(),400) }
  window.SFX&&window.SFX('win'); window.HW_FRIENDS&&window.HW_FRIENDS.reload&&window.HW_FRIENDS.reload();
  roomRender(); bigFx(); load();
}
function leaveRoom(){ const R=W.room; if(!R) return; send('bye',{}); clearInterval(R.helloT); try{ HW.sb.removeChannel(R.ch) }catch(e){} W.room=null; const el=$('#hwWedRoom'); if(el){ el.hidden=true; el.innerHTML='' } }

function roomRender(){
  const R=W.room; if(!R) return; let el=$('#hwWedRoom');
  if(!el){ el=document.createElement('div'); el.id='hwWedRoom'; el.className='wed-room'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
  el.hidden=false;
  const w=R.w, A=R.ppl[w.a], B=R.ppl[w.b], guests=Object.entries(R.ppl).filter(([u])=>u!==w.a&&u!==w.b);
  const stage=R.married?'done':!both()?'wait':R.vow.a&&R.vow.b?'ring':'vow';
  const mineVow=R.role!=='guest'?R.vow[R.role]:'';
  const coupleSVG=`<svg class="wed-stage" viewBox="0 0 400 210" aria-hidden="true"><rect width="400" height="210" fill="#1d2a6e"/>
    <path d="M110 210V92A90 90 0 0 1 290 92V210Z" fill="#f3f2ee"/><path d="M132 210V98A68 68 0 0 1 268 98V210Z" fill="#cddbff"/>
    <g fill="#ffffff">${[[150,70],[200,52],[250,70],[175,58],[225,58]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6"/>`).join('')}</g><g fill="#7dd3c0">${[[150,70],[200,52],[250,70]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</g>
    <rect x="186" y="150" width="28" height="60" fill="#d0566b"/>
    <g class="${A?'':'wed-absent'}"><circle cx="166" cy="150" r="17" fill="#1d3ce0"/><rect x="152" y="166" width="28" height="34" rx="8" fill="#1d3ce0"/></g>
    <g class="${B?'':'wed-absent'}"><circle cx="234" cy="150" r="17" fill="#d0566b"/><path d="M220 200L226 168H242L248 200Z" fill="#ffffff" stroke="#d0566b" stroke-width="3"/></g>
    ${stage==='done'?'<g class="wed-rings"><circle cx="190" cy="112" r="14" fill="none" stroke="#ffd54a" stroke-width="5"/><circle cx="210" cy="112" r="14" fill="none" stroke="#ffd54a" stroke-width="5"/></g>':''}</svg>`;
  HW.paint(el,`<div class="wed-room-card"><button class="icon-btn hw-letter-x" data-wedleave aria-label="식장에서 나가기">✕</button>
    <small class="mono">WEDDING · 별빛 예배당 · ${when(w.at)}</small><h2 class="serif">${esc(w.nick_a||'시드')} ♥ ${esc(w.nick_b||'시드')}</h2>
    <div class="wed-room-main"><div class="wed-stage-box">${coupleSVG}<div class="wed-fxlayer" id="wedFx"></div></div>
      <div class="wed-side">
        <div class="wed-status">${stage==='wait'?`<b>입장을 기다리는 중</b><span>${!A?esc(w.nick_a||'신랑신부')+'님 ':''}${!B?esc(w.nick_b||'신랑신부')+'님':''}이 아직 식장에 오지 않았어요</span>`:stage==='vow'?'<b>서약</b><span>두 사람이 서로에게 약속을 남겨요</span>':stage==='ring'?'<b>반지 교환</b><span>두 사람의 서약이 끝났어요. 반지를 교환하면 부부가 돼요</span>':`<b>축하합니다!</b><span>${esc(w.nick_a)} ♥ ${esc(w.nick_b)} — 부부가 되었어요</span>`}</div>
        <div class="wed-vows"><div><small class="mono">${esc(w.nick_a||'')}의 서약</small><p>${R.vow.a?`“${esc(R.vow.a)}”`:'…'}</p></div><div><small class="mono">${esc(w.nick_b||'')}의 서약</small><p>${R.vow.b?`“${esc(R.vow.b)}”`:'…'}</p></div></div>
        ${R.role!=='guest'&&stage==='vow'&&!mineVow?`<form class="wed-vowf" data-wedvow><textarea name="t" maxlength="120" rows="2" placeholder="서약을 적어 주세요">${esc(VOWS[0])}</textarea><div class="wed-chips">${VOWS.map(v=>`<button type="button" data-wedvowchip="${esc(v)}">${esc(v)}</button>`).join('')}</div><button class="btn solid">서약합니다</button></form>`:''}
        ${R.role!=='guest'&&stage==='vow'&&mineVow?'<p class="mono">상대의 서약을 기다리는 중…</p>':''}
        ${R.role!=='guest'&&stage==='ring'?'<button class="btn solid wed-ringbtn" data-wedring>반지 교환</button>':''}
        <div class="wed-cheer"><small class="eyebrow">축하하기 · 모두에게 보여요</small><div>${[['petal','꽃잎 뿌리기'],['heart','하트'],['firework','폭죽'],['clap','박수'],['bubble','비눗방울']].map(([k,l])=>`<button class="btn sm" data-wedfx="${k}">${l}</button>`).join('')}</div></div>
        <div class="wed-guests"><small class="eyebrow">하객 ${guests.length}명</small><div>${guests.map(([,p])=>`<span class="tag">${esc(p.nick)}</span>`).join('')||'<span class="mono">아직 하객이 없어요</span>'}</div></div>
      </div></div></div>`);
}
/* ---- 연출 (단색 도형만) ---- */
const FXC=['#ffd54a','#d0566b','#7dd3c0','#ffffff','#b48cff','#5a77ff'];
function fx(k,remote){
  const L=$('#wedFx'); if(!L) return; if(!remote) send('fx',{k});
  const n=k==='firework'?3:k==='clap'?1:16;
  for(let i=0;i<n;i++){
    const e=document.createElement('i'); e.className='wfx wfx-'+k; const c=FXC[(i+Math.floor(Math.random()*6))%6];
    e.style.left=(k==='firework'?20+Math.random()*60:Math.random()*100)+'%'; e.style.setProperty('--c',c); e.style.setProperty('--dx',(Math.random()*80-40)+'px'); e.style.setProperty('--rot',(Math.random()*360)+'deg'); e.style.animationDelay=(Math.random()*.5)+'s';
    if(k==='heart') e.innerHTML='<svg viewBox="0 0 24 22"><path d="M12 21C5 15 1 11 1 6.5A5 5 0 0 1 12 4A5 5 0 0 1 23 6.5C23 11 19 15 12 21Z"/></svg>';
    if(k==='firework'){ e.style.top=(15+Math.random()*30)+'%'; e.innerHTML=Array.from({length:12},(_,j)=>`<b style="--a:${j*30}deg"></b>`).join('') }
    if(k==='clap'){ e.textContent='짝짝짝!'; e.style.top='40%' }
    L.appendChild(e); setTimeout(()=>e.remove(),2600);
  }
  if(k==='clap') SFX('coin'); else if(k==='firework') SFX('crit');
}
function bigFx(){ ['petal','firework','heart','bubble'].forEach((k,i)=>setTimeout(()=>fx(k,true),i*350)); setTimeout(()=>fx('petal',true),1600); setTimeout(()=>fx('firework',true),2000);
  const L=$('#wedFx'); if(L){ const b=document.createElement('div'); b.className='wfx-banner'; b.innerHTML='<small>JUST MARRIED</small><b>축하합니다!</b>'; L.appendChild(b); setTimeout(()=>b.remove(),4200) } }

/* ---------------- 동작 ---------------- */
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-wedenter],[data-wedcancel],[data-wedre],[data-wedleave],[data-wedfx],[data-wedring],[data-wedvowchip]'); if(!t) return; const d=t.dataset;
  if(d.wedenter){ enter(+d.wedenter); return }
  if('wedre' in d){ W.edit=true; render(); return }
  if(d.wedcancel){ const id=+d.wedcancel; API.ask('결혼식을 취소할까요? (약혼은 그대로예요)',async()=>{ try{ const r=await rpc('hw_wed_cancel',{p_id:id}); if(!r||!r.ok) say(MSG[r&&r.reason]||'취소할 수 없어요'); else say('결혼식을 취소했어요') }catch(x){ say('실패: '+(x.message||x)) } load() },'WEDDING'); return }
  if('wedleave' in d){ leaveRoom(); return }
  if(d.wedfx){ fx(d.wedfx,false); return }
  if('wedring' in d){ t.disabled=true; rings(); return }
  if(d.wedvowchip){ const ta=document.querySelector('[data-wedvow] textarea'); if(ta) ta.value=d.wedvowchip; return }
});
document.addEventListener('submit',async e=>{
  const f=e.target;
  if(f.matches('[data-wedplan]')){ e.preventDefault(); if(document.activeElement&&f.contains(document.activeElement)) document.activeElement.blur(); const p=partner(); if(!p) return; const at=new Date(f.at.value);
    if(isNaN(at)) return say('날짜를 확인해 주세요');
    try{ const r=await rpc('hw_wed_plan',{p_other:p.uid,p_at:at.toISOString(),p_msg:f.msg.value.trim()||null}); if(!r||!r.ok) return say(MSG[r&&r.reason]||'정할 수 없어요'); W.edit=false; say(`결혼식을 ${when(at)}로 정했어요 — 이제 청첩장을 보내 보세요`); SFX('ok') }catch(x){ say('실패: '+(x.message||x)) }
    load(); return }
  if(f.matches('[data-wedinv]')){ e.preventDefault(); const ids=[...f.querySelectorAll('input:checked')].map(i=>i.value); if(!ids.length) return say('초대할 친구를 골라 주세요');
    try{ const r=await rpc('hw_wed_invite',{p_id:+f.dataset.wedinv,p_to:ids}); if(!r||!r.ok) return say(MSG[r&&r.reason]||'보낼 수 없어요'); say(r.n?`청첩장 ${r.n}장을 보냈어요`:'이미 청첩장을 받은 친구들이에요'); SFX('ok') }catch(x){ say('실패: '+(x.message||x)) } return }
  if(f.matches('[data-wedvow]')){ e.preventDefault(); const t=f.t.value; f.t.blur(); vow(t) }
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&W.room){ e.stopPropagation(); leaveRoom() } },true);
addEventListener('pagehide',()=>leaveRoom());
if(HW.on){ HW.on('screen',id=>{ if(id==='chapel'){ W.edit=false; load() } }); HW.on('presence',()=>{ if(document.body.dataset.screen==='chapel') render() }) }
window.HW_WED={render,reload:load,enter,get room(){return W.room},get list(){return W.list}};
})();
