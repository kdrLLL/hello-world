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
const FCOLS0='a,b,from_id,status,created_at';
const kday=()=>{ const d=new Date(Date.now()+9*3600e3); return d.toISOString().slice(0,10) };   /* 한국 날짜 */
const REL_NEED={'단짝':3,'연인':5,'가족':5,'약혼':7};
function view(r){ const uid=other(r), p=F.prof[uid]||{}, aff=+r.aff||0; return {uid,nick:p.nick||'이름 없는 시드',title:p.title||null,seen:p.updated_at,on:HW.isOnline(uid),status:r.status,mine:r.from_id===me(),
  rel:r.rel||null,req:r.rel_req||null,reqMsg:r.rel_msg||'',reqAt:r.rel_at||null,reqMine:r.rel_from===me(),aff,lvl:Math.floor(aff/100)+1,pct:aff%100,raids:+r.raids||0,since:r.created_at,greeted:!!(F.greeted&&F.greeted.has(uid))} }
const friends=()=>F.rows.filter(r=>r.status==='ok').map(view).sort((a,b)=>(b.on-a.on)||a.nick.localeCompare(b.nick,'ko'));
const incoming=()=>F.rows.filter(r=>r.status==='wait'&&r.from_id!==me()).map(view);
const outgoing=()=>F.rows.filter(r=>r.status==='wait'&&r.from_id===me()).map(view);
const relOf=uid=>{ const r=F.rows.find(x=>other(x)===uid); return r?(r.status==='ok'?'friend':r.from_id===me()?'sent':'got'):'none' };

async function load(){
  if(!online()) return;
  try{
    let {data,error}=await HW.sb.from('hw_friends').select(F.norel?FCOLS0:FCOLS0+',rel,rel_req,rel_from,aff,raids'+(F.nomsg?'':',rel_msg')+(F.nodiv?'':',rel_at')).limit(400);   /* 보안 규칙(RLS)이 내 줄만 돌려줌 */
    if(error&&/rel_at/.test(error.message||'')){ F.nodiv=true; ({data,error}=await HW.sb.from('hw_friends').select(FCOLS0+',rel,rel_req,rel_from,aff,raids'+(F.nomsg?'':',rel_msg')).limit(400)) }   /* SQL 26 실행 전 */
    if(error&&/rel_msg/.test(error.message||'')){ F.nomsg=true; ({data,error}=await HW.sb.from('hw_friends').select(FCOLS0+',rel,rel_req,rel_from,aff,raids').limit(400)) }
    if(error&&/rel|aff|raids/.test(error.message||'')){ F.norel=true; ({data,error}=await HW.sb.from('hw_friends').select(FCOLS0).limit(400)) }
    if(!F.norel){ try{ const g=await HW.sb.from('hw_rel_greets').select('a,b,day').eq('user_id',me()).eq('day',kday()); F.greeted=new Set((g.data||[]).map(r=>r.a===me()?r.b:r.a)) }catch(e){} }
    if(error) throw error;
    F.rows=(data||[]).filter(r=>r.a===me()||r.b===me());
    const ids=[...new Set(F.rows.map(other))].filter(id=>!F.prof[id]);
    if(ids.length){ const p=await HW.sb.from('hw_profiles').select('user_id,nick,title,updated_at').in('user_id',ids); (p.data||[]).forEach(x=>F.prof[x.user_id]=x) }
    F.ready=true; F.broken=false; ringCheck(); divNotice();
  }catch(e){ F.broken=true; console.warn('[HW] 친구 서버 준비 안 됨 — setup.sql 최신 버전을 실행하세요',e) }
  refresh(); live(); reqPop();
}
/* ---------------- 친구 신청 알림창 (수락 · 거절 · 나중에) — 저절로 닫히지 않음 ---------------- */
const POP={seen:new Set(),cur:null};
function reqPop(){
  if(!F.ready||!online()) return;
  const el=$('#hwFrReq');
  if(el&&!el.hidden){ if(POP.cur&&!incoming().some(v=>v.uid===POP.cur)){ el.hidden=true; POP.cur=null } else return }
  if(document.body.classList.contains('hw-tut-on')||document.querySelector('#hwGate:not([hidden])')){ clearTimeout(POP.t); POP.t=setTimeout(reqPop,5000); return }
  const list=incoming(), v=list.find(x=>!POP.seen.has(x.uid)); if(!v) return;
  POP.cur=v.uid;
  let box=$('#hwFrReq'); if(!box){ box=document.createElement('div'); box.id='hwFrReq'; box.className='hw-frreq'; box.setAttribute('role','alertdialog'); box.setAttribute('aria-labelledby','hwFrReqT'); document.body.appendChild(box) }
  const more=list.filter(x=>x.uid!==v.uid&&!POP.seen.has(x.uid)).length;
  box.innerHTML=`<div class="hw-frreq-card"><small class="mono">FRIEND REQUEST · 친구 신청</small>
    <div class="hw-frreq-who"><span class="hw-frreq-av" aria-hidden="true">${esc((v.nick||'시')[0])}</span><div><b id="hwFrReqT">${v.title?`<span class="hw-title">${esc(v.title)}</span>`:''}${esc(v.nick)}</b><small>님이 친구 신청을 보냈어요${v.on?' · 접속 중':''}</small></div></div>
    <div class="hw-frreq-acts"><button class="btn ghost sm" data-plprof="${esc(v.uid)}">프로필</button><span class="grow"></span><button class="btn ghost" data-frreq="later">나중에</button><button class="btn" data-frreq="no">거절</button><button class="btn solid" data-frreq="ok">수락</button></div>
    ${more?`<p class="hw-frreq-more mono">다른 친구 신청 ${more}개가 더 있어요</p>`:''}</div>`;
  box.hidden=false; window.SFX&&window.SFX('msg');
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-frreq]'); if(!b) return;
  const el=$('#hwFrReq'), uid=POP.cur; if(!uid) return;
  POP.seen.add(uid); POP.cur=null; if(el) el.hidden=true;
  if(b.dataset.frreq==='later'){ say('친구 신청은 협동 전투 · 소셜의 친구 목록에서 언제든 받을 수 있어요'); setTimeout(reqPop,300); return }
  await answer(uid,b.dataset.frreq==='ok'); setTimeout(reqPop,400);
});
function live(){
  if(F.ch||!online()||F.broken) return;
  try{
    F.ch=HW.sb.channel('hw-friends-'+me())
      .on('postgres_changes',{event:'*',schema:'public',table:'hw_friends'},p=>{
        const r=p.new&&p.new.a?p.new:p.old; if(!r||(r.a!==me()&&r.b!==me())) return;
        if(p.eventType==='INSERT'&&r.from_id!==me()) window.SFX&&window.SFX('msg');   /* 알림창은 load() 뒤 reqPop()이 띄움 */
        if(p.eventType==='UPDATE'&&r.status==='ok'&&r.from_id===me()&&!(p.old&&p.old.status==='ok')) setTimeout(()=>{ const v=F.prof[other(r)]; say(`${v&&v.nick||'상대'}님과 친구가 되었어요`) },300);
        if(p.eventType==='UPDATE'&&p.old&&p.old.rel==='부부'&&r.rel!=='부부')setTimeout(()=>divorced(other(r)),200);
        if(p.eventType==='UPDATE'&&r.rel_req&&r.rel_req!=='이혼'&&r.rel_from&&r.rel_from!==me()&&!(p.old&&p.old.rel_req===r.rel_req)) setTimeout(()=>{ const v=F.prof[other(r)]; say(`${v&&v.nick||'친구'}님이 「${r.rel_req}」 관계를 신청했어요 — 소셜 › 친구 › 관계에서 확인하세요`) },300);
        if(p.eventType==='UPDATE'&&r.rel==='약혼'&&p.old&&p.old.rel_req==='약혼'&&p.old.rel_from===me()){ ringMove(-1); propFx(); setTimeout(()=>say(`${(F.prof[other(r)]||{}).nick||'상대'}님이 청혼을 받아들였어요! 약혼 반지를 건넸어요 — 지도 › 별빛 예배당에서 결혼식을 준비해요`),300) }
        if(p.eventType==='UPDATE'&&r.rel_req==='약혼'&&r.rel_from!==me()&&!(p.old&&p.old.rel_req==='약혼')) setTimeout(()=>{ relPop(other(r)); propFx() },600);
        if(p.eventType==='UPDATE'&&r.rel&&!(p.old&&p.old.rel===r.rel)&&r.rel_req==null&&r.rel!=='약혼') setTimeout(()=>{ const v=F.prof[other(r)]; say(`${v&&v.nick||'친구'}님과 「${r.rel}」 관계가 되었어요!`) },300);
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
const DAY3=3*864e5;
/* 이혼하면 결혼 반지는 사라짐 (끼고 있어도) */
function dropRing(){ const n=API.dropWedRing?API.dropWedRing():0; window.HW_PX&&window.HW_PX.wed&&window.HW_PX.setWed(null); if(n&&HW.savePlayer) setTimeout(()=>HW.savePlayer(),300); return n }
function divorced(uid){ if(Date.now()-(F.dvAt||0)<8000) return; F.dvAt=Date.now(); const v=F.prof[uid]; dropRing(); say(`${v&&v.nick||'상대'}님과의 결혼 생활이 끝났어요. 이제 친구 사이예요`); try{ window.HW_COHAB&&window.HW_COHAB.load(true) }catch(e){} try{ window.HW_WED&&window.HW_WED.reload() }catch(e){} }
/* 접속하지 않은 사이에 이혼이 끝난 경우 */
function ringCheck(){ const w=window.HW_PX&&window.HW_PX.wed; if(!w||!w.with||F.norel||Date.now()-(w.at||0)<60e3) return; const r=F.rows.find(x=>other(x)===w.with); if(r&&r.status==='ok'&&r.rel!=='부부'&&!F.rows.some(x=>x.rel==='부부')) divorced(w.with) }
function divNotice(){ const v=F.rows.filter(r=>r.status==='ok'&&r.rel_req==='이혼'&&r.rel_from!==me()).map(view)[0]; if(!v||F.divSeen===v.uid+v.reqAt) return; F.divSeen=v.uid+v.reqAt; setTimeout(()=>say(`${v.nick}님이 이혼을 신청했어요 — 소셜 › 친구 › 「관계」에서 확인해 주세요`),600) }
async function divorce(uid,act,msg){
  try{ const r=await rpc('hw_divorce',{p_other:uid,p_act:act,p_msg:msg||null}); if(!r||!r.ok) say(RMSG[r&&r.reason]||'처리할 수 없어요'); else if(r.state==='sent') say('이혼을 신청했어요. 상대가 동의하거나 3일이 지나면 이혼할 수 있어요'); else if(r.state==='cancel') say('이혼 신청을 취소했어요'); else if(r.state==='done') divorced(uid) }
  catch(e){ say(/function|schema cache|PGRST202/i.test(String(e&&(e.message||e.code)))?'이혼 기능은 서버 업데이트(SQL 26) 뒤에 쓸 수 있어요':'실패: '+(e.message||e)) }
  await load(); relPop(uid,true) }
async function answer(uid,ok){ try{ const r=await rpc('hw_friend_ans',{p_from:uid,p_ok:ok}); if(!r||!r.ok) say(MSG[r&&r.reason]||'처리할 수 없어요'); else say(ok?'친구가 되었어요':'신청을 거절했어요') }catch(e){ say('실패: '+(e.message||e)) } load() }
function remove(uid,label){ const x=relOfV(uid); if(x&&x.rel==='부부') return say(RMSG.divorce); API.ask(`${label}`,async()=>{ try{ const r=await rpc('hw_friend_del',{p_other:uid}); if(r&&r.ok===false) say(RMSG[r.reason]||'삭제할 수 없어요'); else API.partyRemove(uid) }catch(e){ say('실패: '+(e.message||e)) } load() },'FRIEND') }

/* ---------- 파티 초대 ---------- */
const myPM=()=>(API.party()||[])[0]||{};
async function invite(uid){
  const v=friends().find(x=>x.uid===uid); if(!v) return;
  if(!v.on) return say(`${v.nick}님은 지금 접속 중이 아니에요`);
  const CN=window.HW_COOPNET; if(CN&&CN.leader&&!CN.isLeader()) return say('파티장만 초대할 수 있어요');
  const P=API.party(); if(P.some(p=>p&&p.uid===uid)) return say('이미 파티에 있어요');
  try{ const C=API.tbCtx&&API.tbCtx().coop; if(C&&C.max&&P.filter(Boolean).length>=C.max) return say(`「${C.n}」은(는) ${C.max}인 전용이에요`) }catch(e){} if(!P.includes(null)) return say('파티가 가득 찼어요');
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
function row(v,acts){ return `<div class="hwfr ${v.on?'':'off'}"><i class="dot ${v.on?'on':''}"></i><button class="hwfr-who" data-plprof="${esc(v.uid)}">${v.title?`<span class="hw-title">${esc(v.title)}</span>`:''}<b>${esc(v.nick)}</b><small>${v.status==='ok'&&!F.norel?`<span class="hwrel-tag ${v.rel?'on':''}">${esc(v.rel||'친구')} · ♡${v.lvl}</span> `:''}${v.on?'접속 중':'최근 활동 '+esc(ago(v.seen))}</small></button><div class="hwfr-acts">${acts}</div></div>` }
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
      return row(v,`${main}${F.norel?'':`<button class="btn sm" data-hwrelpop="${esc(v.uid)}" title="관계 · 친밀도">관계${v.req&&!v.reqMine?' <i class="hwfr-new"></i>':''}</button>`}<button class="btn sm" data-hcdm="${esc(v.uid)}" data-n="${esc(v.nick)}" title="1:1 대화">1:1</button><button class="btn sm ghost" data-hwfrdel="${esc(v.uid)}" data-n="${esc(v.nick)}" aria-label="${esc(v.nick)} 친구 삭제">✕</button>`) }).join('')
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
  decorate(); relSearch(); renderRel(); relPop($('#hwRelPop')&&$('#hwRelPop').dataset.u,true);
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
/* ---------------- 관계 (단짝 · 연인 · 가족 · 약혼 · 부부) · 친밀도 ---------------- */
function ringMove(n){ if(n<0&&API.invCount('약혼 반지')<=0) return; API.addItems({'약혼 반지':n}); HW.savePlayer&&setTimeout(()=>HW.savePlayer(),300) }
function propFx(){ const el=document.createElement('div'); el.className='hwrel-propfx'; el.setAttribute('aria-hidden','true'); el.innerHTML='<svg viewBox="0 0 120 80"><circle cx="46" cy="46" r="22" fill="none" stroke="#ffd54a" stroke-width="7"/><circle cx="74" cy="46" r="22" fill="none" stroke="#ffd54a" stroke-width="7"/><path d="M60 8L66 18H54Z" fill="#7dd3c0"/></svg>'+Array.from({length:14},(_,i)=>`<i style="--i:${i};--x:${(i*41)%100}%"></i>`).join(''); document.body.appendChild(el); setTimeout(()=>el.remove(),2600); window.SFX&&window.SFX('win') }
const RMSG={divorce:'부부 사이는 「이혼 신청」으로만 정리할 수 있어요',notmarried:'지금은 부부 사이가 아니에요',wait:'신청하고 3일이 지나야 혼자 확정할 수 있어요',married:'약혼·부부 사이는 관계를 바꿀 수 없어요 (해제만 가능)',notlover:'연인 사이에서만 청혼할 수 있어요',level:'친밀도 레벨이 부족해요',lover:'연인 관계는 한 명과만 맺을 수 있어요',same:'이미 그 관계예요',notfriend:'친구와만 관계를 맺을 수 있어요',gone:'이미 지난 신청이에요',done:'오늘은 이미 인사했어요',login:'로그인한 계정에서만 쓸 수 있어요'};
const relOfV=uid=>{ const r=F.rows.find(x=>other(x)===uid&&x.status==='ok'); return r?view(r):null };
const relIncoming=()=>F.rows.filter(r=>r.status==='ok'&&r.rel_req&&r.rel_from&&r.rel_from!==me()).map(view);
async function relRequest(uid,type,msg){
  try{ const r=await rpc('hw_rel_request',msg!=null?{p_other:uid,p_type:type,p_msg:msg}:{p_other:uid,p_type:type}); const v=relOfV(uid);
    if(r&&r.ok&&type==='약혼'&&r.state==='set') ringMove(-1);
    if(!r||!r.ok) say(RMSG[r&&r.reason]||'신청할 수 없어요');
    else say(type==='친구'?`${v?v.nick:'친구'}님과 친구 사이로 돌아갔어요`:r.state==='set'?`${v?v.nick:'친구'}님과 「${type}」이 되었어요!`:`${v?v.nick:'친구'}님에게 「${type}」 관계를 신청했어요`) }
  catch(e){ say('실패: '+(e.message||e)) } await load(); relPop(uid,true);
}
async function relAnswer(uid,ok){ try{ const r=await rpc('hw_rel_answer',{p_other:uid,p_ok:ok}); if(!r||!r.ok) say(RMSG[r&&r.reason]||'처리할 수 없어요'); else if(ok&&r.rel==='약혼'){ ringMove(1); say('청혼을 받아들였어요! 약혼 반지를 받았어요 — 지도 › 별빛 예배당에서 결혼식을 준비해요'); propFx() } else say(ok?`「${r.rel}」 관계가 되었어요!`:'신청을 거절했어요') }catch(e){ say('실패: '+(e.message||e)) } await load(); relPop(uid,true) }
async function relGreet(uid){ try{ const r=await rpc('hw_rel_greet',{p_other:uid}); if(!r||!r.ok) say(RMSG[r&&r.reason]||'인사할 수 없어요'); else { (F.greeted=F.greeted||new Set()).add(uid); say('인사했어요 — 친밀도 +10'); window.SFX&&window.SFX('ok') } }catch(e){ say('실패: '+(e.message||e)) } await load(); relPop(uid,true) }
function relBody(v,inPop){
  const types=['단짝','연인','가족'];
  return `<div class="hwrel-top"><div><small class="mono">${v.on?'● 접속 중':'○ 오프라인'}</small><h3>${v.title?`<span class="hw-title">${esc(v.title)}</span>`:''}${esc(v.nick)}</h3><span class="hwrel-tag ${v.rel?'on':''}">지금 관계 · ${esc(v.rel||'친구')}</span></div></div>
    <div><div class="room-cap"><span>친밀도 Lv.${v.lvl}</span><span>${v.pct} / 100</span></div><div class="meter"><i style="width:${v.pct}%"></i></div></div>
    <div class="stats"><div><b>${v.lvl}</b>친밀도 레벨</div><div><b>${v.raids}</b>함께한 협동 전투</div><div><b>${Math.max(1,Math.ceil((Date.now()-new Date(v.since))/864e5))}</b>친구가 된 지 (일)</div></div>
    ${v.req==='약혼'&&!v.reqMine?`<div class="hwrel-ask hwrel-prop"><div><small class="mono">PROPOSAL</small><b>${esc(v.nick)}님이 청혼했어요</b>${v.reqMsg?`<p>“${esc(v.reqMsg)}”</p>`:''}</div><div class="hwfr-acts"><button class="btn sm solid" data-hwrelans="1" data-u="${esc(v.uid)}">받아들이기</button><button class="btn sm ghost" data-hwrelans="0" data-u="${esc(v.uid)}">거절</button></div></div>`:v.req&&v.req!=='이혼'?(v.reqMine?`<p class="hwrel-note">「${esc(v.req==='약혼'?'청혼':v.req)}」 신청을 보냈어요 — 상대의 응답을 기다리는 중</p>`:`<div class="hwrel-ask"><b>${esc(v.nick)}님이 「${esc(v.req)}」 관계를 신청했어요</b><div class="hwfr-acts"><button class="btn sm solid" data-hwrelans="1" data-u="${esc(v.uid)}">수락</button><button class="btn sm ghost" data-hwrelans="0" data-u="${esc(v.uid)}">거절</button></div></div>`):''}
    <div><div class="eyebrow" style="margin-bottom:6px">관계 신청 · 변경</div>
      <div class="rl-types">${types.map(t=>`<button data-hwreltype="${t}" data-u="${esc(v.uid)}" aria-pressed="${v.rel===t}" ${v.lvl<REL_NEED[t]||v.rel===t||(v.req&&v.reqMine)||v.rel==='약혼'||v.rel==='부부'?'disabled':''}>${t}${v.lvl<REL_NEED[t]?` · ♡${REL_NEED[t]}`:''}</button>`).join('')}</div>
      <p class="hwrel-note">친밀도는 하루 한 번 인사하기(+10), 함께 협동 전투에서 이기기(+15)로 올라요. 단짝 Lv.3 · 연인·가족 Lv.5부터 · 연인은 한 명만.</p></div>
    ${v.rel==='연인'?`<div class="hwrel-wed"><div><b>청혼</b><small>친밀도 Lv.7 · 「약혼 반지」 필요 (세공 Lv.3에서 제작) · 지금 Lv.${v.lvl} · 반지 ${API.invCount('약혼 반지')}개</small></div>
      ${!(v.req==='약혼'&&v.reqMine)&&v.lvl>=7&&API.invCount('약혼 반지')>0?`${v.req&&v.reqMine?`<p class="hwrel-note">보낸 「${esc(v.req)}」 신청은 청혼하면 청혼으로 바뀌어요.</p>`:''}<form class="hwrel-propf" data-hwprop="${esc(v.uid)}"><input name="m" maxlength="120" placeholder="청혼의 말 (예: 평생 함께해 줄래?)"><button class="btn solid sm">청혼하기</button></form>`:`<button class="btn sm" disabled>${v.req==='약혼'&&v.reqMine?'답을 기다리는 중':v.lvl<7?'친밀도 Lv.7 필요':'약혼 반지 필요'}</button>`}</div>`:''}
    ${v.rel==='약혼'?`<div class="hwrel-wed"><div><b>약혼 중</b><small>별빛 예배당에서 결혼식 날짜를 정하고 청첩장을 보내요</small></div><button class="btn solid sm" data-go="chapel">결혼식 준비하기</button></div>`:''}
    ${v.rel==='부부'?`<div class="hwrel-wed"><div><b>부부</b><small>별빛 예배당에서 결혼식을 다시 올릴 수 있어요</small></div><button class="btn sm" data-go="chapel">결혼식 다시 올리기</button></div>${divBody(v)}`:''}
    <div class="rl-acts"><button class="btn solid" data-hwrelgreet="${esc(v.uid)}" ${v.greeted?'disabled':''}>${v.greeted?'오늘 인사 완료':'인사하기 (+10)'}</button>
      <button class="btn" data-hcdm="${esc(v.uid)}" data-n="${esc(v.nick)}">1:1 대화</button>${window.HW_COHAB?window.HW_COHAB.relBtn(v):''}<button class="btn" data-plprof="${esc(v.uid)}">프로필 · 선물</button>
      ${v.on&&window.HW_TRADENET?`<button class="btn" data-hwreltrade="${esc(v.uid)}" data-n="${esc(v.nick)}">거래 신청</button>`:''}
      ${v.rel&&v.rel!=='부부'?`<button class="btn ghost" data-hwreltype="친구" data-u="${esc(v.uid)}">관계 해제</button>`:''}${inPop?`<button class="btn ghost" data-go="rel" data-hwrelsel="${esc(v.uid)}">관계 화면</button>`:''}</div>`;
}
/* 이혼: 신청 → 상대 동의 또는 3일 뒤 확정 */
function divBody(v){
  if(F.nodiv) return '';
  const u=esc(v.uid), left=v.reqAt?new Date(v.reqAt).getTime()+DAY3-Date.now():DAY3, d=left>864e5?`${Math.ceil(left/864e5)}일`:`${Math.max(1,Math.ceil(left/36e5))}시간`;
  if(v.req==='이혼'&&v.reqMine) return `<div class="hwrel-div"><b>이혼을 신청했어요</b><small>${left>0?`${esc(v.nick)}님이 동의하면 바로 이혼해요. 답이 없으면 ${d} 뒤에 혼자 확정할 수 있어요.`:'3일이 지나서 이제 이혼을 확정할 수 있어요.'}</small><div class="hwfr-acts"><button class="btn sm" data-hwdiv="cancel" data-u="${u}">신청 취소</button>${left>0?'':`<button class="btn sm ghost" data-hwdiv="final" data-u="${u}">이혼 확정</button>`}</div></div>`;
  if(v.req==='이혼') return `<div class="hwrel-div on"><b>${esc(v.nick)}님이 이혼을 신청했어요</b>${v.reqMsg?`<p>“${esc(v.reqMsg)}”</p>`:''}<small>먼저 1:1 대화로 이야기해 보세요. 동의하면 바로 이혼하고, 동의하지 않아도 ${left>0?`${d} 뒤에는`:'이제'} 상대가 확정할 수 있어요.</small><div class="hwfr-acts"><button class="btn sm" data-hcdm="${u}" data-n="${esc(v.nick)}">1:1 대화</button><button class="btn sm ghost" data-hwdiv="ok" data-u="${u}">이혼에 동의</button></div></div>`;
  return `<details class="hwrel-div"><summary>이혼 신청</summary><small>신청하면 상대에게 알려요. 상대가 동의하면 바로, 답이 없으면 3일 뒤에 확정할 수 있어요. 이혼하면 친구 사이로 돌아가고 결혼 반지와 두 사람의 동거가 사라져요. 친밀도는 그대로라 나중에 다시 결혼할 수 있어요.</small><form class="hwrel-propf" data-hwdivf="${u}"><input name="m" maxlength="120" placeholder="남길 말 (선택)" aria-label="남길 말"><button class="btn sm ghost">이혼 신청하기</button></form></details>`;
}
let RSEL=null;
function relPop(uid,refreshOnly){
  let el=$('#hwRelPop');
  if(refreshOnly){ if(el&&!el.hidden&&el.dataset.u===uid){ const v=relOfV(uid); if(v) HW.paint(el.querySelector('.hwrel-card-b'),()=>relBody(relOfV(uid)||v,true)) } renderRel(); return }
  const v=relOfV(uid); if(!v) return;
  if(!el){ el=document.createElement('div'); el.id='hwRelPop'; el.className='hw-letter hwrel-pop'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
  el.dataset.u=uid; el.hidden=false; el.innerHTML=`<div class="hw-letter-card hwrel-card"><button class="icon-btn hw-letter-x" data-hwrelx aria-label="닫기">✕</button><small class="mono">RELATIONSHIP</small><div class="hwrel-card-b">${relBody(v,true)}</div></div>`;
}
function renderRel(){
  if(!online()||F.norel||!F.ready||!$('#rel')||!$('#rel').classList.contains('on')) return false;
  const inc=relIncoming(), fl=friends().sort((a,b)=>b.aff-a.aff);
  $('#rqCount').textContent=inc.length;
  $('#rqList').innerHTML=inc.length?inc.map(v=>`<div class="rq"><div><b>${esc(v.nick)}</b><br><span class="mono">${v.req==='약혼'?'청혼':`「${esc(v.req)}」 신청`}</span></div><div class="acts">${v.req==='이혼'?`<button class="btn sm" data-hwrelpop="${esc(v.uid)}">확인하기</button></div></div>`:`<button class="btn sm solid" data-hwrelans="1" data-u="${esc(v.uid)}">수락</button><button class="btn sm ghost" data-hwrelans="0" data-u="${esc(v.uid)}">거절</button></div></div>`}`).join(''):'<span class="mono" style="color:var(--mid)">받은 관계 신청이 없어요</span>';
  $('#prCount').textContent=fl.length;
  if(!fl.some(v=>v.uid===RSEL)) RSEL=fl[0]?fl[0].uid:null;
  $('#prList').innerHTML=fl.length?fl.map(v=>`<button class="pr" aria-pressed="${v.uid===RSEL}" data-hwrelsel="${esc(v.uid)}"><div class="ph"><span>${esc((v.nick||'시')[0])}</span></div><div><b><span class="on ${v.on?'':'off'}"></span>${esc(v.nick)} <span class="tag ${v.rel?'inv':'dash'}">${esc(v.rel||'친구')} · ♡${v.lvl}</span></b><small>${v.on?'접속 중':'최근 활동 '+esc(ago(v.seen))}${v.req&&!v.reqMine?' · 신청 받음':''}</small></div></button>`).join(''):'<span class="mono" style="color:var(--mid)">아직 친구가 없어요 — 아래 「+ 유저 검색」이나 소셜 화면에서 친구를 추가해 보세요</span>';
  const v=fl.find(x=>x.uid===RSEL);
  HW.paint($('#rlDet'),v?`<div><div class="portrait ph"><span>CHARACTER<br>${esc(v.nick)}</span></div></div><div style="display:flex;flex-direction:column;gap:16px">${relBody(v,false)}</div>`:'<div class="hw-empty"><b>아직 함께하는 시드가 없어요</b><span>친구를 맺고 인사하거나 함께 협동 전투를 하면 친밀도가 올라 단짝·연인·가족 관계를 맺을 수 있어요.</span></div>');
  return true;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-hwdiv],[data-hwrelpop],[data-hwreltype],[data-hwrelans],[data-hwrelgreet],[data-hwrelx],[data-hwrelsel],[data-hwreltrade],[data-go]'); if(!t) return;
  const d=t.dataset;
  if(d.hwdiv){ const v=relOfV(d.u), nk=v?v.nick:'상대', a=d.hwdiv; if(a==='cancel') return divorce(d.u,a);
    return API.ask(`${nk}님과 정말 이혼할까요? 친구 사이로 돌아가고 결혼 반지와 두 사람의 동거가 사라져요. 되돌릴 수 없지만, 나중에 다시 결혼할 수는 있어요.`,()=>divorce(d.u,a),'DIVORCE') }
  if(d.hwrelpop) return relPop(d.hwrelpop);
  if('go' in d){ const el=$('#hwRelPop'); if(el) el.hidden=true }
  if('hwrelx' in d){ const el=$('#hwRelPop'); if(el) el.hidden=true; return }
  if(d.hwrelsel){ RSEL=d.hwrelsel; const el=$('#hwRelPop'); if(el) el.hidden=true; setTimeout(renderRel,0); return }
  if(d.hwreltype){ const v=relOfV(d.u), t=d.hwreltype, nk=v?v.nick:'상대';
    if(t==='친구') return API.ask(`${nk}님과의 「${v&&v.rel}」 관계를 해제하고 친구로 돌아갈까요?`,()=>relRequest(d.u,t),'RELATION');
    if(v&&v.rel&&v.rel!==t) return API.ask(`지금 「${v.rel}」 사이예요. 「${t}」을(를) 신청해서 상대가 받아들이면 「${v.rel}」 관계는 「${t}」(으)로 바뀌어요.${v.rel==='연인'?' 청혼하려면 연인 관계를 유지해야 해요.':''} 신청할까요?`,()=>relRequest(d.u,t),'RELATION');
    return relRequest(d.u,t) }
  if(d.hwrelans!=null) return relAnswer(d.u,d.hwrelans==='1');
  if(d.hwrelgreet) return relGreet(d.hwrelgreet);
  if(d.hwreltrade){ const el=$('#hwRelPop'); if(el) el.hidden=true; window.HW_TRADENET.request(d.hwreltrade,d.n); return }
});
document.addEventListener('submit',e=>{ const f=e.target.closest('[data-hwdivf]'); if(!f) return; e.preventDefault(); const m=f.m.value.trim(), u=f.dataset.hwdivf, v=relOfV(u); f.m.blur(); API.ask(`${v?v.nick:'상대'}님에게 이혼을 신청할까요? 동의하기 전까지는 언제든 취소할 수 있어요.`,()=>divorce(u,'ask',m),'DIVORCE') });
document.addEventListener('submit',e=>{ const f=e.target.closest('[data-hwprop]'); if(!f) return; e.preventDefault(); const m=f.m.value.trim(), u=f.dataset.hwprop; f.m.blur(); API.ask('정말 청혼할까요? 상대가 받아들이면 약혼 반지를 건네요.',()=>relRequest(u,'약혼',m||'평생 함께해 줄래?'),'PROPOSAL') });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ const el=$('#hwRelPop'); if(el&&!el.hidden){ el.hidden=true; e.stopPropagation() } } },true);
if(HW.on) HW.on('screen',id=>{ if(id==='rel') setTimeout(renderRel,0) });
window.HW_FRIENDS={invite:uid=>invite(uid),greet:uid=>relGreet(uid),renderRel,relPop,decorate,online:()=>online(),social,reload:load,list:friends,rel:relOf,get broken(){return F.broken}};
load();
setInterval(()=>{ if(online()&&!F.broken&&document.visibilityState==='visible'&&!F.ch) load() },60000);
})();
