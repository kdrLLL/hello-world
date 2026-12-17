/* =====================================================
   HELLO WORLD — 채팅 (서버 연결 · 실시간)
   채널: 월드(서버 전체 1개) · 파티 · 1:1(귓속말) · 그룹
   · 화면 아래 CHAT 창과 소셜 화면이 같은 대화방을 함께 씀
   · 월드: 접속한 모든 시드 / 파티: 지금 파티에 있는 친구들 / 1:1: 아무 시드 / 그룹: 친구끼리 만든 방
   · 서버가 준비되지 않았으면(setup.sql 이전) 예전처럼 내 화면에서만 동작 (game.js 기본 채팅)
   의존: js/game.js(HW_API) · js/hw-core.js(HW) · js/friends.js(HW_FRIENDS) · js/community.js(HW_openProfile)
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
const COLS='id,ch,user_id,nick,title,to_id,to_nick,to_ids,grp,body,created_at';
const MSG={slow:'조금만 천천히 보내 주세요',length:'1~200자로 보내 주세요',login:'채팅은 로그인한 계정에서 쓸 수 있어요',self:'나에게는 보낼 수 없어요',nouser:'찾을 수 없는 시드예요',
  noparty:'파티에 친구가 없어요 — 협동 전투에서 친구를 초대해 보세요',notfriend:'친구에게만 보낼 수 있어요',nogroup:'이 그룹의 멤버가 아니에요',name:'그룹 이름은 1~20자예요',empty:'친구를 한 명 이상 골라 주세요',many:'그룹은 20명까지예요',limit:'그룹은 30개까지 들어갈 수 있어요',bad:'보낼 수 없어요'};

const S={ready:false,broken:false,ch:null,rows:[],ids:new Set(),groups:[],members:{},names:{},dms:[],cur:'world',seen:{},lastSend:0};
/* cur: 'world' | 'party' | 'dm:<uid>' | 'g:<id>' */

/* ---------- 데이터 ---------- */
const myGroupIds=()=>new Set(S.groups.map(g=>+g.id));
function visible(r){ const u=me(); return r.ch==='world'||r.user_id===u||r.to_id===u||(r.to_ids||[]).includes(u)||(r.ch==='group'&&myGroupIds().has(+r.grp)) }
function threadOf(r){
  if(r.ch==='world') return 'world';
  if(r.ch==='party') return 'party';
  if(r.ch==='group') return 'g:'+r.grp;
  return 'dm:'+(r.user_id===me()?r.to_id:r.user_id);
}
function remember(r){
  if(r.user_id&&r.nick) S.names[r.user_id]=r.nick;
  if(r.to_id&&r.to_nick) S.names[r.to_id]=r.to_nick;
  if(r.ch==='whisper'){ const o=r.user_id===me()?r.to_id:r.user_id; if(o&&!S.dms.includes(o)) S.dms.unshift(o) }
}
function add(r,quiet){
  if(!r||S.ids.has(r.id)||!visible(r)) return false;
  S.ids.add(r.id); S.rows.push(r); remember(r);
  if(S.rows.length>1500){ const x=S.rows.shift(); S.ids.delete(x.id) }
  if(!quiet){
    const t=threadOf(r);
    if(r.ch==='whisper'){ const o=t.slice(3); S.dms=[o,...S.dms.filter(x=>x!==o)] }
    if(r.user_id!==me()) notify(r,t);
  }
  return true;
}
/* ---------------- 새 메시지 알림: 소리 + 한 번 뜨는 말풍선 (끌 수 있음) ---------------- */
const NF=(()=>{ try{ return {pop:true,snd:true,...JSON.parse(localStorage.getItem('hw-chat-notify')||'{}')} }catch(e){ return {pop:true,snd:true} } })();
const nfSave=()=>{ try{ localStorage.setItem('hw-chat-notify',JSON.stringify(NF)) }catch(e){} bell() };
let nfT=0, nfLast=0;
function notify(r,t){
  if(NF.snd&&Date.now()-nfLast>600){ nfLast=Date.now(); window.SFX&&window.SFX('msg') }
  if(!NF.pop) return;
  const dock=document.getElementById('chat'), open=dock&&!dock.classList.contains('min'), social=document.body.dataset.screen==='social';
  if((open||social)&&t===S.cur) return;
  const ch=r.ch==='whisper'?'1:1':r.ch==='party'?'파티':r.ch==='group'?'그룹':'월드';
  let el=document.getElementById('hwChatPop'); if(!el){ el=document.createElement('div'); el.id='hwChatPop'; el.className='hw-chatpop'; el.setAttribute('role','status'); document.body.appendChild(el) }
  el.innerHTML=`<button class="hcp-main" data-hcpgo="${esc(t)}"><small>${ch}</small><b>${esc(r.nick||'시드')}</b><span>${esc(String(r.body||'').slice(0,60))}</span></button><button class="hcp-off" data-hcpoff title="말풍선 알림 끄기">알림 끄기</button>`;
  el.hidden=false; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  clearTimeout(nfT); nfT=setTimeout(()=>{ el.hidden=true },4500);
}
function bell(){
  const h=document.querySelector('#chat .ch-h'); if(!h) return;
  let b=document.getElementById('chBell'); if(!b){ b=document.createElement('button'); b.id='chBell'; b.className='ch-tog'; b.type='button'; const tog=document.getElementById('chFull'); h.insertBefore(b,tog) }
  const st=NF.pop&&NF.snd?'on':NF.snd||NF.pop?'half':'off';
  b.innerHTML=`<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M6 17V11A6 6 0 0 1 18 11V17L20 19H4ZM10 21H14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>${st==='off'?'<path d="M4 4L20 20" stroke="currentColor" stroke-width="2"/>':st==='half'?'<circle cx="18" cy="6" r="3" fill="currentColor"/>':''}</svg>`; b.dataset.st=st;
  b.title=`알림: 말풍선 ${NF.pop?'켜짐':'꺼짐'} · 소리 ${NF.snd?'켜짐':'꺼짐'} (누르면 바뀜)`; b.setAttribute('aria-label',b.title);
}
document.addEventListener('click',e=>{
  if(e.target.closest('#chBell')){ e.stopPropagation(); /* 켜짐 → 소리만 → 모두 끔 → 켜짐 */ if(NF.pop&&NF.snd){ NF.pop=false } else if(!NF.pop&&NF.snd){ NF.snd=false } else { NF.pop=true; NF.snd=true } nfSave(); say(NF.pop&&NF.snd?'채팅 알림: 말풍선 + 소리':NF.snd?'채팅 알림: 소리만':'채팅 알림을 모두 껐어요'); return }
  if(e.target.closest('[data-hcpoff]')){ NF.pop=false; nfSave(); const el=document.getElementById('hwChatPop'); if(el) el.hidden=true; say('채팅 말풍선 알림을 껐어요 — 채팅창의 종 버튼으로 다시 켤 수 있어요'); return }
  const g=e.target.closest('[data-hcpgo]'); if(g){ const el=document.getElementById('hwChatPop'); if(el) el.hidden=true; const t=g.dataset.hcpgo; S.cur=t; try{ const tab=t.startsWith('dm:')?'whisper':t.startsWith('g:')?'group':t; API.chatTab&&API.chatTab(tab==='world'?'all':tab) }catch(x){} const c=document.getElementById('chat'); if(c&&c.classList.contains('min')) document.getElementById('chTog')&&document.getElementById('chTog').click(); render&&render(); }
},true);
setTimeout(bell,500);

const listOf=t=>S.rows.filter(r=>threadOf(r)===t);
const unreadOf=t=>{ const s=S.seen[t]||0; return S.rows.reduce((a,r)=>a+(threadOf(r)===t&&r.user_id!==me()&&r.id>s?1:0),0) };
const markSeen=t=>{ const l=listOf(t); if(l.length) S.seen[t]=Math.max(S.seen[t]||0,l[l.length-1].id) };
const totalUnread=()=>['party',...S.dms.map(u=>'dm:'+u),...S.groups.map(g=>'g:'+g.id)].reduce((a,t)=>a+unreadOf(t),0);
const nameOf=uid=>S.names[uid]||((window.HW_FRIENDS&&window.HW_FRIENDS.list().find(f=>f.uid===uid))||{}).nick||'시드';
const partyUids=()=>(API.party()||[]).filter(p=>p&&!p.me&&p.uid).map(p=>p.uid);
const grpOf=id=>S.groups.find(g=>+g.id===+id);

async function loadGroups(){
  const m=await HW.sb.from('hw_group_members').select('grp,user_id').limit(2000); if(m.error) throw m.error;
  const mine=(m.data||[]).filter(x=>x.user_id===me()).map(x=>+x.grp);
  const g=mine.length?await HW.sb.from('hw_groups').select('id,name,owner').in('id',mine):{data:[]}; if(g.error) throw g.error;
  S.groups=(g.data||[]).filter(x=>mine.includes(+x.id)).sort((a,b)=>a.id-b.id);
  S.members={}; (m.data||[]).filter(x=>mine.includes(+x.grp)).forEach(x=>(S.members[x.grp]=S.members[x.grp]||[]).push(x.user_id));
  const unknown=[...new Set(Object.values(S.members).flat())].filter(u=>!S.names[u]&&u!==me());
  if(unknown.length){ const p=await HW.sb.from('hw_profiles').select('user_id,nick').in('user_id',unknown); (p.data||[]).forEach(x=>S.names[x.user_id]=x.nick) }
}
async function load(){
  if(!online()) return;
  try{
    await loadGroups();
    const [w,p]=await Promise.all([
      HW.sb.from('hw_chat').select(COLS).eq('ch','world').order('id',{ascending:false}).limit(60),
      HW.sb.from('hw_chat').select(COLS).neq('ch','world').order('id',{ascending:false}).limit(300)]);
    if(w.error) throw w.error; if(p.error) throw p.error;
    S.rows=[]; S.ids=new Set();
    [...(w.data||[]),...(p.data||[])].sort((a,b)=>a.id-b.id).forEach(r=>add(r,true));
    if(!S.ready){ ['world','party',...S.dms.map(u=>'dm:'+u),...S.groups.map(g=>'g:'+g.id)].forEach(markSeen) }  /* 처음 불러온 옛 메시지는 읽은 것으로 */
    S.ready=true; S.broken=false;
  }catch(e){ S.broken=true; console.warn('[HW] 채팅 서버 준비 안 됨 — setup.sql 최신 버전을 실행하세요',e) }
  render(); live();
}
function live(){
  if(S.ch||!online()||S.broken) return;
  try{
    S.ch=HW.sb.channel('hw-chat-'+me())
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'hw_chat'},p=>{ if(add(p.new)) render() })
      .on('postgres_changes',{event:'DELETE',schema:'public',table:'hw_chat'},()=>load())
      .on('postgres_changes',{event:'*',schema:'public',table:'hw_group_members'},async p=>{ const r=p.new&&p.new.grp?p.new:p.old;
        if(!r) return; if(r.user_id===me()||myGroupIds().has(+r.grp)){ if(p.eventType==='INSERT'&&r.user_id===me()&&!myGroupIds().has(+r.grp)) setTimeout(()=>say('새 그룹에 초대되었어요 — 소셜 화면에서 확인하세요'),300); await loadGroups().catch(()=>{}); render() } })
      .subscribe();
  }catch(e){}
}

/* ---------- 보내기 ---------- */
async function send(text){
  const t=S.cur, body=String(text||'').trim(); if(!body) return;
  if(Date.now()-S.lastSend<1000) return say(MSG.slow); S.lastSend=Date.now();
  const args={p_ch:'world',p_body:body};
  if(t==='party'){ const tos=partyUids(); if(!tos.length) return say(MSG.noparty); Object.assign(args,{p_ch:'party',p_tos:tos}) }
  else if(t.startsWith('dm:')) Object.assign(args,{p_ch:'whisper',p_to:t.slice(3)});
  else if(t.startsWith('g:')) Object.assign(args,{p_ch:'group',p_grp:+t.slice(2)});
  try{
    const {data,error}=await HW.sb.rpc('hw_chat_send',args); if(error) throw error;
    if(!data||!data.ok) return say(MSG[data&&data.reason]||'보낼 수 없어요');
    const {data:row}=await HW.sb.from('hw_chat').select(COLS).eq('id',data.id).maybeSingle();
    if(row&&add(row)) render();
    window.HW_ev&&window.HW_ev(t==='world'?'chat_world':'chat_private',1);
  }catch(e){ say('보내기 실패: '+(e.message||e)) }
}

/* ---------- 화면 ---------- */
const TAB=t=>t==='world'?'all':t==='party'?'party':t.startsWith('dm:')?'whisper':'group';
function title(t){
  if(t==='world') return ['월드 채팅',`서버 전체 · 접속 ${(HW.onlineN?HW.onlineN():1).toLocaleString('ko-KR')}명`];
  if(t==='party'){ const P=(API.party()||[]).filter(Boolean); return ['파티 채팅',P.length>1?P.map(p=>p.me?'나':p.name).join(', '):'파티에 친구가 없어요 — 협동 전투에서 초대할 수 있어요'] }
  if(t.startsWith('dm:')){ const u=t.slice(3); return [nameOf(u),HW.isOnline(u)?'접속 중 · 1:1 대화':'1:1 대화'] }
  const g=grpOf(t.slice(2)); return g?['# '+g.name,(S.members[g.id]||[]).map(u=>u===me()?'나':nameOf(u)).join(', ')]:['그룹',''];
}
function li(r,tag){
  const mine=r.user_id===me();
  const k=tag?({party:'파티',whisper:mine?`→${r.to_nick||nameOf(r.to_id)}`:'1:1',group:(grpOf(r.grp)||{}).name||'그룹'}[r.ch]||''):'';
  return `<li class="${mine?'me':''}">${k?`<span class="k">${esc(k)}</span>`:''}<b ${mine?'':`data-plprof="${esc(r.user_id)}" class="hw-chat-who"`}>${r.title?`<span class="hw-title">${esc(r.title)}</span>`:''}${esc(r.nick||'시드')}</b>${esc(r.body)}</li>`;
}
function navBtn(attr,label,sub,cnt,on){ return `<button class="sc-nav ${on?'on':''}" ${attr}><b>${label}</b>${sub?`<small>${sub}</small>`:''}${cnt?`<em>${cnt}</em>`:''}</button>` }
const lastBody=t=>{ const l=listOf(t); return l.length?l[l.length-1].body:'' };
function renderSocial(){
  if(!$('#scNav')) return;
  if($('#social').classList.contains('on')) markSeen(S.cur);
  const cur=S.cur, P=(API.party()||[]).filter(Boolean).length;
  $('#scNav').innerHTML=`<div class="sc-sec">채널</div>${navBtn('data-hcth="world"','월드',`접속 <span data-onlinen>${(HW.onlineN?HW.onlineN():1).toLocaleString('ko-KR')}</span>명`,unreadOf('world'),cur==='world')}${navBtn('data-hcth="party"','파티',`${P} / 4`,unreadOf('party'),cur==='party')}
    <div class="sc-sec">1:1 대화 <button class="sc-plus" data-hcnewdm aria-label="새 1:1 대화">+</button></div>${S.dms.map(u=>navBtn(`data-hcth="dm:${esc(u)}"`,`<i class="dot ${HW.isOnline(u)?'on':''}"></i>${esc(nameOf(u))}`,esc(lastBody('dm:'+u).slice(0,18))||'새 대화',unreadOf('dm:'+u),cur==='dm:'+u)).join('')||'<p class="sc-note">친구 목록이나 프로필의 「1:1」을 눌러 대화를 시작하세요.</p>'}
    <div class="sc-sec">그룹 <button class="sc-plus" data-hcnewgrp aria-label="그룹 만들기">+</button></div>${S.groups.map(g=>navBtn(`data-hcth="g:${g.id}"`,`# ${esc(g.name)}`,`${(S.members[g.id]||[]).length}명${lastBody('g:'+g.id)?' · '+esc(lastBody('g:'+g.id).slice(0,12)):''}`,unreadOf('g:'+g.id),cur==='g:'+g.id)).join('')||'<p class="sc-note">「+」로 친구들과 그룹을 만들 수 있어요.</p>'}`;
  const [h,sub]=title(cur);
  const acts=cur.startsWith('dm:')?`<div class="sc-hacts"><button class="btn sm ghost" data-plprof="${esc(cur.slice(3))}">프로필</button></div>`
    :cur.startsWith('g:')?`<div class="sc-hacts"><button class="btn sm ghost" data-hcgrpinv>친구 초대</button><button class="btn sm ghost" data-hcgrpleave>나가기</button></div>`
    :cur==='party'?`<div class="sc-hacts"><button class="btn sm ghost" data-go="coop">협동 전투</button></div>`:'';
  $('#scHead').innerHTML=`<div><b>${esc(h)}</b><small>${esc(sub)}</small></div>${acts}`;
  $('#scLog').innerHTML=listOf(cur).slice(-120).map(r=>li(r,false)).join('')||`<li class="sys">— ${cur==='party'&&!partyUids().length?'파티에 친구가 들어오면 여기서 대화할 수 있어요.':'아직 메시지가 없습니다. 첫 인사를 건네 보세요.'}</li>`;
  $('#scLog').scrollTop=$('#scLog').scrollHeight;
  const inp=$('#scInput'); if(inp&&document.activeElement!==inp) inp.placeholder=`${h}에 메시지 보내기`;
}
function renderDock(){
  if(!$('#chTabs')) return;
  const open=!$('#chat').classList.contains('min'); if(open) markSeen(S.cur);
  const tab=TAB(S.cur), un=k=>k==='all'?unreadOf('world'):k==='party'?unreadOf('party'):k==='whisper'?S.dms.reduce((a,u)=>a+unreadOf('dm:'+u),0):S.groups.reduce((a,g)=>a+unreadOf('g:'+g.id),0);
  $('#chTabs').innerHTML=[['all','월드'],['party','파티'],['whisper','1:1'],['group','그룹']].map(([k,l])=>`<button role="tab" aria-selected="${k===tab}" data-hcdock="${k}">${l}${k!==tab&&un(k)?` <i class="hwc-dot"></i>`:''}</button>`).join('');
  const tg=$('#chTarget');
  if(tab==='whisper') tg.innerHTML=S.dms.length?`<select id="hcDm" aria-label="1:1 상대">${S.dms.map(u=>`<option value="${esc(u)}" ${S.cur==='dm:'+u?'selected':''}>${esc(nameOf(u))}</option>`).join('')}</select>`:'<span class="mono hwc-hint">친구 목록에서 「1:1」</span>';
  else if(tab==='group') tg.innerHTML=S.groups.length?`<select id="hcGrp" aria-label="그룹">${S.groups.map(g=>`<option value="${g.id}" ${S.cur==='g:'+g.id?'selected':''}>${esc(g.name)}</option>`).join('')}</select>`:'<span class="mono hwc-hint">소셜에서 그룹 만들기</span>';
  else tg.innerHTML='';
  tg.hidden=!(tab==='whisper'||tab==='group');
  const L=(S.cur.startsWith('dm:')||S.cur.startsWith('g:')||S.cur==='party'||S.cur==='world')?listOf(S.cur):[];
  $('#chLog').innerHTML=L.slice(-60).map(r=>li(r,false)).join('')||`<li class="sys">— ${tab==='whisper'&&!S.dms.length?'아직 1:1 대화가 없어요':tab==='group'&&!S.groups.length?'아직 그룹이 없어요':tab==='party'&&!partyUids().length?'파티에 친구가 없어요':'아직 메시지가 없습니다'}</li>`;
  const last=S.rows[S.rows.length-1]; $('#chPeek').textContent=last?`${last.ch==='world'?'':'['+({party:'파티',whisper:'1:1',group:'그룹'}[last.ch])+'] '}${last.nick||'시드'}: ${last.body}`:'';
  const n=open?totalUnread()-unreadOf(S.cur):totalUnread()+unreadOf('world');
  $('#chBadge').textContent=n||''; $('#chBadge').classList.toggle('on',n>0);
  const [h]=title(S.cur); $('#chInput').placeholder=S.cur==='world'?'월드 채팅 (Enter 전송)':`${h}에 메시지`;
  const log=$('#chLog'); log.scrollTop=log.scrollHeight;
}
function render(){ renderDock(); if($('#social')&&$('#social').classList.contains('on')) renderSocial() }
function setCur(t){ S.cur=t; markSeen(t); render() }

/* 1:1 시작 · 그룹 만들기 */
function openDM(uid,nick){
  if(!online()) return say(MSG.login); if(!uid||uid===me()) return;
  if(nick) S.names[uid]=nick; if(!S.dms.includes(uid)) S.dms.unshift(uid);
  if(!S.names[uid]) HW.sb.from('hw_profiles').select('nick').eq('user_id',uid).maybeSingle().then(({data})=>{ if(data&&data.nick){ S.names[uid]=data.nick; render() } });
  S.cur='dm:'+uid; const pr=$('#hwProf'); if(pr) pr.hidden=true;
  if($('#social').classList.contains('on')) render(); else API.go('social');
  setTimeout(()=>$('#scInput')&&$('#scInput').focus(),60);
}
function friendsList(){ return window.HW_FRIENDS?window.HW_FRIENDS.list():[] }
function grpForm(){
  const fl=friendsList();
  $('#grpPick').innerHTML=fl.length?fl.map(f=>`<label class="gp"><input type="checkbox" value="${esc(f.uid)}"> <i class="dot ${f.on?'on':''}"></i>${esc(f.nick)} <small>${f.on?'접속 중':'오프라인'}</small></label>`).join(''):'<p class="sc-note">친구가 있어야 그룹을 만들 수 있어요. 협동 전투 화면이나 소셜 화면에서 친구를 먼저 추가해 보세요.</p>';
  $('#grpName').value='';
}
async function makeGroup(){
  const name=$('#grpName').value.trim()||'새 그룹', mem=[...document.querySelectorAll('#grpPick input:checked')].map(x=>x.value);
  if(!mem.length) return say(MSG.empty);
  try{ const {data,error}=await HW.sb.rpc('hw_group_create',{p_name:name,p_members:mem}); if(error) throw error;
    if(!data||!data.ok) return say(MSG[data&&data.reason]||'만들 수 없어요');
    API.closeAll(); await loadGroups(); say(`「${name}」 그룹을 만들었어요`); setCur('g:'+data.id); if(!$('#social').classList.contains('on')) API.go('social');
  }catch(e){ say('실패: '+(e.message||e)) }
}
function grpInvitePicker(){
  const g=grpOf(S.cur.slice(2)); if(!g) return; const inG=new Set(S.members[g.id]||[]);
  const cand=friendsList().filter(f=>!inG.has(f.uid)); if(!cand.length) return say('초대할 수 있는 친구가 없어요');
  let el=$('#hwcInv'); if(!el){ el=document.createElement('div'); el.id='hwcInv'; el.className='hwc-pop'; $('#scHead').appendChild(el) } else $('#scHead').appendChild(el);
  el.innerHTML=`<small class="mono">「${esc(g.name)}」에 초대</small>${cand.map(f=>`<button class="btn sm" data-hcgrpadd="${esc(f.uid)}"><i class="dot ${f.on?'on':''}"></i>${esc(f.nick)}</button>`).join('')}<button class="btn sm ghost" data-hcpopx>닫기</button>`;
}

document.addEventListener('click',async e=>{
  if(HW.editMode||!on()) return;
  const t=e.target.closest('[data-hcth],[data-hcdock],[data-hcnewdm],[data-hcnewgrp],[data-hcgrpinv],[data-hcgrpleave],[data-hcgrpadd],[data-hcpopx],[data-hcdm]'); if(!t) return;
  const d=t.dataset;
  if(d.hcth){ setCur(d.hcth); return }
  if(d.hcdm){ openDM(d.hcdm,d.n||null); return }
  if(d.hcdock){ const k=d.hcdock;
    const next=k==='all'?'world':k==='party'?'party':k==='whisper'?(S.cur.startsWith('dm:')?S.cur:S.dms[0]?'dm:'+S.dms[0]:'dm:'):(S.cur.startsWith('g:')?S.cur:S.groups[0]?'g:'+S.groups[0].id:'g:');
    if(next==='dm:'||next==='g:'){ S.cur=next==='dm:'?'dm:':'g:'; renderDock(); S.cur=next; return }
    $('#chat').classList.remove('min'); $('#chTog').textContent='▼'; setCur(next); return }
  if('hcnewdm' in d){ say('친구 목록(오른쪽)이나 프로필에서 「1:1」을 누르면 대화가 시작돼요'); const q=$('#frBody input[name=q]'); q&&q.focus(); return }
  if('hcnewgrp' in d){ grpForm(); API.openLayer?API.openLayer('grpNew'):document.querySelector('[data-open="grpNew"]')?.click(); return }
  if('hcgrpinv' in d){ grpInvitePicker(); return }
  if('hcpopx' in d){ $('#hwcInv')?.remove(); return }
  if(d.hcgrpadd){ const g=grpOf(S.cur.slice(2)); if(!g) return;
    try{ const {data,error}=await HW.sb.rpc('hw_group_add',{p_grp:g.id,p_user:d.hcgrpadd}); if(error) throw error; if(!data||!data.ok) return say(MSG[data&&data.reason]||'초대할 수 없어요');
      $('#hwcInv')?.remove(); await loadGroups(); say(`${nameOf(d.hcgrpadd)}님을 그룹에 초대했어요`); render() }catch(x){ say('실패: '+(x.message||x)) } return }
  if('hcgrpleave' in d){ const g=grpOf(S.cur.slice(2)); if(!g||!confirm(`「${g.name}」 그룹에서 나갈까요?`)) return;
    try{ await HW.sb.rpc('hw_group_leave',{p_grp:g.id}); await loadGroups(); S.rows=S.rows.filter(r=>!(r.ch==='group'&&+r.grp===+g.id)); say('그룹에서 나왔어요'); setCur('world') }catch(x){ say('실패: '+(x.message||x)) } return }
});
document.addEventListener('change',e=>{
  if(!on()) return;
  if(e.target.id==='hcDm') setCur('dm:'+e.target.value);
  if(e.target.id==='hcGrp') setCur('g:'+e.target.value);
});
if(HW.on){
  HW.on('screen',id=>{ if(id==='social') setTimeout(()=>on()&&renderSocial(),0) });
  HW.on('presence',()=>{ if(on()&&$('#social').classList.contains('on')) renderSocial() });
}
const on=()=>online()&&S.ready&&!S.broken;
window.HW_CHATNET={on,send,renderDock,renderSocial,openDM,grpForm,makeGroup,reload:load,get cur(){return S.cur}};
load();
setInterval(()=>{ if(online()&&!S.broken&&document.visibilityState==='visible'&&!S.ch) load() },30000);
})();
