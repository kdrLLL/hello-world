/* =====================================================
   HELLO WORLD — 친구 · 협동 전투 친구 목록 · 파티 초대 (서버 연결)
   · 친구 신청/수락/거절/삭제: Supabase hw_friends (실시간)
   · 협동 전투 화면 오른쪽 「FRIENDS」 목록 — 접속 중인 친구를 파티에 초대
   · 초대: hw_coop_inv (실시간) — 받은 사람이 수락하면 서로의 파티에 상대 캐릭터가 들어감
   ※ 전투 자체는 각자의 화면에서 진행되고, 파티에 들어온 친구 캐릭터는 동료(자동 전투)로 함께 싸웁니다.
     두 사람의 전투 화면이 실시간으로 동기화되지는 않습니다.
   의존: js/game.js(HW_API) · js/hw-core.js(HW) · js/community.js(HW_PEOPLE, HW_openProfile)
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
const ago=t=>{ if(!t) return ''; const s=(Date.now()-new Date(t))/1000; if(s<60) return '방금'; if(s<3600) return `${Math.floor(s/60)}분 전`; if(s<86400) return `${Math.floor(s/3600)}시간 전`; const d=new Date(t); return `${d.getMonth()+1}.${d.getDate()}` };
const MSG={self:'나에게는 신청할 수 없어요',nouser:'찾을 수 없는 시드예요',limit:'친구는 200명까지예요',login:'로그인한 계정에서만 쓸 수 있어요',notfriend:'친구에게만 초대할 수 있어요',slow:'조금 뒤에 다시 초대해 주세요',gone:'이미 지난 요청이에요'};

const F={rows:[],prof:{},ready:false,broken:false,tab:'friends',q:'',inviting:{},ch:null};

async function rpc(n,a){ const {data,error}=await HW.sb.rpc(n,a); if(error) throw error; return data }
const other=r=>r.a===me()?r.b:r.a;
function view(r){ const uid=other(r), p=F.prof[uid]||{}; return {uid,nick:p.nick||'이름 없는 시드',title:p.title||null,seen:p.updated_at,on:HW.isOnline(uid),status:r.status,mine:r.from_id===me()} }
const friends=()=>F.rows.filter(r=>r.status==='ok').map(view).sort((a,b)=>(b.on-a.on)||a.nick.localeCompare(b.nick,'ko'));
const incoming=()=>F.rows.filter(r=>r.status==='wait'&&r.from_id!==me()).map(view);
const outgoing=()=>F.rows.filter(r=>r.status==='wait'&&r.from_id===me()).map(view);
const relOf=uid=>{ const r=F.rows.find(x=>other(x)===uid); return r?(r.status==='ok'?'friend':r.from_id===me()?'sent':'got'):'none' };

async function load(){
  if(!online()) return;
  try{
    const {data,error}=await HW.sb.from('hw_friends').select('a,b,from_id,status,created_at').limit(400);   /* 보안 규칙(RLS)이 내 줄만 돌려줌 */
    if(error) throw error;
    F.rows=(data||[]).filter(r=>r.a===me()||r.b===me());
    const ids=[...new Set(F.rows.map(other))].filter(id=>!F.prof[id]);
    if(ids.length){ const p=await HW.sb.from('hw_profiles').select('user_id,nick,title,updated_at').in('user_id',ids); (p.data||[]).forEach(x=>F.prof[x.user_id]=x) }
    F.ready=true; F.broken=false;
  }catch(e){ F.broken=true; console.warn('[HW] 친구 서버 준비 안 됨 — setup.sql 최신 버전을 실행하세요',e) }
  refresh(); live();
}
function live(){
  if(F.ch||!online()||F.broken) return;
  try{
    F.ch=HW.sb.channel('hw-friends-'+me())
      .on('postgres_changes',{event:'*',schema:'public',table:'hw_friends'},p=>{
        const r=p.new&&p.new.a?p.new:p.old; if(!r||(r.a!==me()&&r.b!==me())) return;
        if(p.eventType==='INSERT'&&r.from_id!==me()) say('친구 신청이 왔어요 — 협동 전투 · 소셜의 친구 목록에서 확인하세요');
        if(p.eventType==='UPDATE'&&r.status==='ok'&&r.from_id===me()) setTimeout(()=>{ const v=F.prof[other(r)]; say(`${v&&v.nick||'상대'}님과 친구가 되었어요`) },300);
        load();
      })
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'hw_coop_inv',filter:`to_id=eq.${me()}`},p=>gotInvite(p.new))
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'hw_coop_inv',filter:`from_id=eq.${me()}`},p=>answered(p.new))
      .subscribe();
  }catch(e){}
}

/* ---------- 친구 동작 ---------- */
async function request(uid){
  if(!online()) return say(MSG.login);
  try{ const r=await rpc('hw_friend_req',{p_to:uid}); if(!r||!r.ok) return say(MSG[r&&r.reason]||'신청할 수 없어요');
    say(r.state==='friend'?'친구가 되었어요':'친구 신청을 보냈어요'); await load(); window.HW_ev&&window.HW_ev('friend_req',1) }
  catch(e){ say(F.broken?'친구 서버가 아직 준비되지 않았어요 (관리자: setup.sql 실행)':'실패: '+(e.message||e)) }
}
async function answer(uid,ok){ try{ const r=await rpc('hw_friend_ans',{p_from:uid,p_ok:ok}); if(!r||!r.ok) say(MSG[r&&r.reason]||'처리할 수 없어요'); else say(ok?'친구가 되었어요':'신청을 거절했어요') }catch(e){ say('실패: '+(e.message||e)) } load() }
async function remove(uid,label){ if(!confirm(`${label}`)) return; try{ await rpc('hw_friend_del',{p_other:uid}); API.partyRemove(uid) }catch(e){ say('실패: '+(e.message||e)) } load() }

/* ---------- 파티 초대 ---------- */
const myPM=()=>(API.party()||[])[0]||{};
async function invite(uid){
  const v=friends().find(x=>x.uid===uid); if(!v) return;
  if(!v.on) return say(`${v.nick}님은 지금 접속 중이 아니에요`);
  const CN=window.HW_COOPNET; if(CN&&CN.leader&&!CN.isLeader()) return say('파티장만 초대할 수 있어요');
  const P=API.party(); if(P.some(p=>p&&p.uid===uid)) return say('이미 파티에 있어요'); if(!P.includes(null)) return say('파티가 가득 찼어요');
  try{ const r=await rpc('hw_coop_invite',{p_to:uid,p_co:API.coSel,p_role:myPM().role||null,p_lv:myPM().lv||null});
    if(!r||!r.ok) return say(MSG[r&&r.reason]||'초대할 수 없어요');
    F.inviting[uid]=Date.now(); say(`${v.nick}님에게 협동 전투 초대를 보냈어요`); refresh();
    setTimeout(()=>{ if(F.inviting[uid]&&Date.now()-F.inviting[uid]>=119000){ delete F.inviting[uid]; refresh() } },120000);
  }catch(e){ say(F.broken?'친구 서버가 아직 준비되지 않았어요 (관리자: setup.sql 실행)':'실패: '+(e.message||e)) }
}
function answered(r){
  if(!r||r.from_id!==me()) return; delete F.inviting[r.to_id];
  if(r.status==='ok'){ const res=API.partyAdd({uid:r.to_id,name:r.to_nick||'친구',role:r.to_role,lv:r.to_lv}); say(res==='full'?`${r.to_nick}님이 수락했지만 파티가 가득 찼어요`:`${r.to_nick||'친구'}님이 파티에 들어왔어요`); if(res==='ok'&&window.HW_COOPNET) window.HW_COOPNET.hostAdded(); window.SFX&&window.SFX('ok') }
  else if(r.status==='no') say(`${r.to_nick||'친구'}님이 초대를 거절했어요`);
  refresh();
}
function gotInvite(r){
  if(!r||r.to_id!==me()||r.status!=='wait') return;
  const coName=(API.coopNames()||[])[r.co]||'협동 전투';
  let el=$('#hwCoInv'); if(!el){ el=document.createElement('div'); el.id='hwCoInv'; el.className='hw-coinv'; el.setAttribute('role','alertdialog'); document.body.appendChild(el) }
  el.dataset.id=r.id; el.hidden=false;
  el.innerHTML=`<small class="mono">CO-OP INVITE</small><b>${r.from_title?`<span class="hw-title">${esc(r.from_title)}</span>`:''}${esc(r.from_nick||'친구')}</b><p>님이 <b>${esc(coName)}</b> 파티에 초대했어요</p>
    <div class="hw-coinv-acts"><button class="btn solid" data-coinv="1">수락</button><button class="btn ghost" data-coinv="0">거절</button><span class="mono" data-coinvt>2:00</span></div>`;
  el._r=r; window.SFX&&window.SFX('bite');
  clearInterval(el._t); const end=Date.now()+115000;
  el._t=setInterval(()=>{ const s=Math.max(0,Math.ceil((end-Date.now())/1000)), t=el.querySelector('[data-coinvt]'); if(t) t.textContent=`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`; if(!s){ clearInterval(el._t); el.hidden=true } },1000);
}
async function replyInvite(ok){
  const el=$('#hwCoInv'); if(!el||!el._r) return; const r=el._r; clearInterval(el._t); el.hidden=true;
  try{ const x=await rpc('hw_coop_answer',{p_id:r.id,p_ok:ok,p_role:myPM().role||null,p_lv:myPM().lv||null});
    if(!x||!x.ok) return say(MSG[x&&x.reason]||'처리할 수 없어요');
    if(!ok) return say('초대를 거절했어요');
    if(API.party().some(p=>p&&!p.me)){ window.HW_COOPNET&&window.HW_COOPNET.leave(); API.partySet([]) }   /* 다른 파티에 있었다면 나옴 */
    API.setCo(r.co); API.partyAdd({uid:r.from_id,name:r.from_nick||'친구',title:r.from_title,role:r.from_role,lv:r.from_lv,lead:true}); window.HW_COOPNET&&window.HW_COOPNET.joinedAs(r.from_id);
    API.go('coop'); say(`${r.from_nick||'친구'}님의 파티에 합류했어요 — 파티장이 출발하면 함께 전투가 시작돼요`);
  }catch(e){ say('실패: '+(e.message||e)) }
}

/* ---------- 화면 ---------- */
function row(v,acts){ return `<div class="hwfr ${v.on?'':'off'}"><i class="dot ${v.on?'on':''}"></i><button class="hwfr-who" data-plprof="${esc(v.uid)}">${v.title?`<span class="hw-title">${esc(v.title)}</span>`:''}<b>${esc(v.nick)}</b><small>${v.on?'접속 중':'최근 활동 '+esc(ago(v.seen))}</small></button><div class="hwfr-acts">${acts}</div></div>` }
function searchHTML(){
  const PP=window.HW_PEOPLE; if(!F.q) return '';
  if(!PP) return '<p class="hwfr-note">검색을 쓸 수 없어요</p>';
  if(PP.loading()) return '<p class="hwfr-note">찾는 중…</p>';
  const res=PP.find(F.q).filter(p=>p.user_id!==me()).slice(0,8);
  return res.length?res.map(p=>{ const rel=relOf(p.user_id); return row({uid:p.user_id,nick:p.nick||'이름 없는 시드',title:p.title,on:p.on,seen:p.updated_at},
    rel==='friend'?'<span class="hwfr-tag">친구</span>':rel==='sent'?'<span class="hwfr-tag">신청함</span>':rel==='got'?`<button class="btn sm solid" data-hwfrok="${esc(p.user_id)}">수락</button>`:`<button class="btn sm solid" data-hwfradd="${esc(p.user_id)}">친구 신청</button>`) }).join(''):'<p class="hwfr-note">검색 결과가 없어요</p>';
}
function bodyHTML(where){
  if(!online()) return '<p class="hwfr-note">로그인하면 친구를 맺고 협동 전투에 초대할 수 있어요</p>';
  if(F.broken) return '<p class="hwfr-note">친구 서버가 아직 준비되지 않았어요.<br>관리자: Supabase SQL Editor에서 supabase/setup.sql을 다시 실행해 주세요.</p>';
  if(!F.ready) return '<p class="hwfr-note">불러오는 중…</p>';
  const fl=friends(), inc=incoming(), out=outgoing(), P=API.party()||[];
  const tabs=`<div class="hwfr-tabs" role="tablist">${[['friends',`친구 ${fl.filter(v=>v.on).length}/${fl.length}`],['reqs',`요청 ${inc.length}`]].map(([k,l])=>`<button role="tab" aria-selected="${F.tab===k}" data-hwfrtab="${k}">${l}${k==='reqs'&&inc.length?' <i class="hwfr-new"></i>':''}</button>`).join('')}</div>`;
  let h='';
  if(F.tab==='friends'){
    h=`<form class="hwfr-search" data-hwfrq><input name="q" value="${esc(F.q)}" placeholder="닉네임으로 시드 찾기" aria-label="친구 찾기"><button class="btn sm">검색</button></form>${searchHTML()}`;
    h+=fl.length?fl.map(v=>{ const inP=P.some(p=>p&&p.uid===v.uid), wait=!!F.inviting[v.uid];
      const main=where==='coop'
        ?(inP?`<button class="btn sm ghost" data-hwfrkick="${esc(v.uid)}">파티에서 빼기</button>`:`<button class="btn sm solid" data-hwfrinv="${esc(v.uid)}" ${!v.on||wait?'disabled':''}>${wait?'초대 중…':'초대'}</button>`)
        :'';
      return row(v,`${main}<button class="btn sm" data-hcdm="${esc(v.uid)}" data-n="${esc(v.nick)}" title="1:1 대화">1:1</button><button class="btn sm ghost" data-hwfrdel="${esc(v.uid)}" data-n="${esc(v.nick)}" aria-label="${esc(v.nick)} 친구 삭제">✕</button>`) }).join('')
      :'<p class="hwfr-note">아직 친구가 없어요. 위에서 닉네임을 검색하거나, 프로필에서 「친구 신청」을 눌러 보세요.</p>';
  }else{
    h=inc.length?inc.map(v=>row(v,`<button class="btn sm solid" data-hwfrok="${esc(v.uid)}">수락</button><button class="btn sm ghost" data-hwfrno="${esc(v.uid)}">거절</button>`)).join(''):'<p class="hwfr-note">받은 친구 신청이 없어요</p>';
    if(out.length) h+='<div class="hwfr-sec">보낸 신청</div>'+out.map(v=>row(v,`<button class="btn sm ghost" data-hwfrdel="${esc(v.uid)}" data-n="${esc(v.nick)}" data-cancel>취소</button>`)).join('');
  }
  return tabs+h+(where==='coop'?'<p class="hwfr-note">접속 중인 친구만 초대할 수 있어요. 수락하면 서로의 파티에 상대 캐릭터가 들어가고, 전투는 각자 화면에서 진행되며 친구 캐릭터가 동료로 함께 싸워요.</p>':'');
}
function coopPanel(){
  const aside=$('#coop .co-rooms'); if(!aside) return;
  let box=$('#coFriends'); if(!box){ box=document.createElement('div'); box.id='coFriends'; box.className='hwfr-box'; aside.appendChild(box) }
  box.innerHTML=`<div class="eyebrow">FRIENDS</div>`+bodyHTML('coop');
}
function social(){
  const tabs=$('#frTabs'), body=$('#frBody'); if(!tabs||!body) return;
  tabs.innerHTML=`<button role="tab" aria-selected="true">친구 · 신청</button>`;
  body.innerHTML=`<div class="hwfr-box">${bodyHTML('social')}</div>`;
}
function refresh(){
  if($('#coop')&&$('#coop').classList.contains('on')) coopPanel();
  if($('#social')&&$('#social').classList.contains('on')&&online()) social();
  const n=incoming().length; const b=$('#coFrBtn'); if(b){ if(n) b.dataset.badge=n; else delete b.dataset.badge }
  decorate(); relSearch();
}
/* 프로필 창에 친구 버튼 */
function decorate(){
  const el=$('#hwProf'); if(!el||el.hidden||!online()) return; const uid=el.dataset.uid; if(!uid||uid===me()) return;
  const acts=el.querySelector('.pl-acts'); if(!acts) return;
  let b=acts.querySelector('[data-hwfrp]'); if(!b){ b=document.createElement('button'); b.className='btn'; b.dataset.hwfrp=uid; acts.appendChild(b) }
  if(!acts.querySelector('[data-hcdm]')){ const d=document.createElement('button'); d.className='btn'; d.dataset.hcdm=uid; d.textContent='1:1 대화'; acts.appendChild(d) }
  const rel=relOf(uid); b.textContent=rel==='friend'?'친구 ✓':rel==='sent'?'친구 신청함':rel==='got'?'친구 수락':'친구 신청'; b.disabled=rel==='friend'||rel==='sent'||F.broken;
}
document.addEventListener('click',e=>{
  if(HW.editMode) return;
  const t=e.target.closest('[data-hwfrtab],[data-hwfrinv],[data-hwfrkick],[data-hwfrdel],[data-hwfrok],[data-hwfrno],[data-hwfradd],[data-hwfrp],[data-coinv],[data-cofr]'); if(!t) return;
  const d=t.dataset;
  if('cofr' in d){ if(!online()) return say('로그인하면 친구를 초대할 수 있어요'); coopPanel(); const box=$('#coFriends'); if(box){ box.scrollIntoView({behavior:'smooth',block:'nearest'}); box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash'); const i=box.querySelector('[data-hwfrinv]:not([disabled])')||box.querySelector('input'); i&&i.focus() } return }
  if(d.hwfrtab){ F.tab=d.hwfrtab; refresh(); return }
  if(d.hwfrinv){ invite(d.hwfrinv); return }
  if(d.hwfrkick){ API.partyRemove(d.hwfrkick); window.HW_COOPNET&&window.HW_COOPNET.hostAdded(); refresh(); return }
  if(d.hwfrdel){ remove(d.hwfrdel,'cancel' in d?`${d.n}님에게 보낸 친구 신청을 취소할까요?`:`${d.n}님을 친구 목록에서 삭제할까요?`); return }
  if(d.hwfrok){ answer(d.hwfrok,true); return }
  if(d.hwfrno){ answer(d.hwfrno,false); return }
  if(d.hwfradd){ request(d.hwfradd); return }
  if(d.hwfrp){ const rel=relOf(d.hwfrp); if(rel==='got') answer(d.hwfrp,true); else request(d.hwfrp); return }
  if(d.coinv!=null){ replyInvite(d.coinv==='1'); return }
});
/* 관계 화면 「+ 유저 검색」 */
let relQ='';
function relSearch(){
  const box=$('#relSearch'); if(!box||box.hidden) return;
  if(!online()){ box.innerHTML='<p class="hwfr-note">로그인하면 다른 시드를 찾을 수 있어요</p>'; return }
  const PP=window.HW_PEOPLE; if(!PP){ box.innerHTML='<p class="hwfr-note">검색을 쓸 수 없어요</p>'; return }
  const list=PP.find(relQ).filter(p=>p.user_id!==me()).sort((a,b)=>(b.on-a.on)).slice(0,20);
  const rows=PP.loading()?'<p class="hwfr-note">찾는 중…</p>':list.length?list.map(p=>{ const rel=relOf(p.user_id);
    return row({uid:p.user_id,nick:p.nick||'이름 없는 시드',title:p.title,on:p.on,seen:p.updated_at},
      `<button class="btn sm" data-hcdm="${esc(p.user_id)}" data-n="${esc(p.nick||'')}">1:1</button>`+(rel==='friend'?'<span class="hwfr-tag">친구</span>':rel==='sent'?'<span class="hwfr-tag">신청함</span>':rel==='got'?`<button class="btn sm solid" data-hwfrok="${esc(p.user_id)}">수락</button>`:`<button class="btn sm solid" data-hwfradd="${esc(p.user_id)}">친구 신청</button>`)) }).join(''):`<p class="hwfr-note">${relQ?'검색 결과가 없어요':'아직 다른 시드가 없어요'}</p>`;
  box.innerHTML=`<form class="hwfr-search" data-relq><input name="q" value="${esc(relQ)}" placeholder="닉네임·호칭으로 찾기" aria-label="유저 검색"><button class="btn sm">검색</button></form><small class="hwfr-sec">${relQ?'검색 결과':'접속 중인 시드부터'}</small>${rows}`;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-relsearch]'); if(!t) return;
  const box=$('#relSearch'); if(!box) return; box.hidden=!box.hidden; t.setAttribute('aria-expanded',!box.hidden);
  if(!box.hidden){ const PP=window.HW_PEOPLE; if(PP&&online()){ PP.find(''); setTimeout(relSearch,700) } relSearch(); const i=box.querySelector('input'); i&&i.focus() }
});
document.addEventListener('submit',e=>{
  const f=e.target.closest('[data-relq]'); if(!f) return; e.preventDefault();
  relQ=f.q.value.trim(); const PP=window.HW_PEOPLE; if(PP&&PP.reload) PP.reload(); relSearch(); setTimeout(relSearch,700);
});
document.addEventListener('submit',e=>{
  const f=e.target.closest('[data-hwfrq]'); if(!f) return; e.preventDefault();
  F.q=f.q.value.trim(); const PP=window.HW_PEOPLE; if(PP&&F.q&&PP.reload) PP.reload(); refresh(); setTimeout(refresh,700);
});
if(HW.on){
  HW.on('screen',id=>{ if(id==='coop'||id==='social') setTimeout(refresh,0) });
  HW.on('presence',()=>refresh());
  HW.on('playerLoaded',()=>load());
}
window.HW_FRIENDS={decorate,online:()=>online(),social,reload:load,list:friends,rel:relOf,get broken(){return F.broken}};
load();
setInterval(()=>{ if(online()&&!F.broken&&document.visibilityState==='visible'&&!F.ch) load() },60000);
})();
