/* =====================================================
   HELLO WORLD — 친구 보기 창 (상단 친구 버튼)
   · 친구 목록: 접속 상태 · 레벨 · 프로필 이미지 · 관계 · 친밀도
   · 바로 하기: 프로필 · 1:1 대화 · 인사(친밀도 +10) · 선물 · 거래 · 협동 초대 · 관계
   의존: js/friends.js(HW_FRIENDS) · js/community.js(HW_openProfile, HW_IMGNET) · js/chat.js(HW_CHATNET) · js/tradenet.js(HW_TRADENET)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const say=m=>API.toast(m);
const IMG_OK=v=>typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(v);
const W={open:false,sel:null,q:'',only:false,info:{},imgs:{},t:0};
const ago=t=>{ if(!t) return ''; const s=(Date.now()-new Date(t))/1000; if(s<60) return '방금'; if(s<3600) return `${Math.floor(s/60)}분 전`; if(s<86400) return `${Math.floor(s/3600)}시간 전`; const d=new Date(t); return `${d.getMonth()+1}.${d.getDate()}` };

function list(){ try{ return (window.HW_FRIENDS&&window.HW_FRIENDS.list())||[] }catch(e){ return [] } }
async function fetchInfo(uids){
  if(!online()||!uids.length||Date.now()-W.t<30000) return; W.t=Date.now();
  try{ let {data,error}=await HW.sb.from('hw_profiles').select('user_id,lv,wins,story').in('user_id',uids); if(error) ({data}=await HW.sb.from('hw_profiles').select('user_id,wins,story').in('user_id',uids)); (data||[]).forEach(r=>W.info[r.user_id]=r) }catch(e){}
  try{ if(window.HW_IMGNET){ const m=await window.HW_IMGNET.imgsOf(uids); Object.assign(W.imgs,m) } }catch(e){}
  if(W.open) render();
}
function el(){
  let e=$('#hwFWin'); if(e) return e;
  e=document.createElement('div'); e.id='hwFWin'; e.className='hwfw'; e.hidden=true;
  e.setAttribute('role','dialog'); e.setAttribute('aria-modal','true'); e.setAttribute('aria-label','친구');
  document.body.appendChild(e); return e;
}
function avatar(v){ const img=W.imgs[v.uid]; return IMG_OK(img)?`<img src="${img}" alt="">`:`<span>${esc((v.nick||'시')[0])}</span>` }
function render(){
  const e=el(); if(!W.open){ e.hidden=true; return } e.hidden=false;
  if(!online()){ e.innerHTML=shell('<p class="hwfw-note">로그인하면 친구 목록을 볼 수 있어요</p>'); return }
  const FR=window.HW_FRIENDS; if(!FR){ e.innerHTML=shell('<p class="hwfw-note">친구 기능을 불러오지 못했어요</p>'); return }
  if(FR.broken){ e.innerHTML=shell('<p class="hwfw-note">친구 서버가 아직 준비되지 않았어요</p>'); return }
  let fl=list(); const total=fl.length, on=fl.filter(v=>v.on).length;
  if(W.q) fl=fl.filter(v=>v.nick.toLowerCase().includes(W.q.toLowerCase()));
  if(W.only) fl=fl.filter(v=>v.on);
  if(!W.sel||!list().some(v=>v.uid===W.sel)) W.sel=fl[0]&&fl[0].uid||null;
  const rows=fl.length?fl.map(v=>{ const I=W.info[v.uid]||{};
    return `<button class="hwfw-row ${v.uid===W.sel?'on':''}" data-fwsel="${esc(v.uid)}"><div class="hwfw-av">${avatar(v)}<i class="dot ${v.on?'on':''}"></i></div><div class="hwfw-t"><b>${esc(v.nick)}</b><small>${I.lv?`Lv.${I.lv} · `:''}${esc(v.rel||'친구')} · ♡${v.lvl}</small></div><em>${v.on?'접속 중':esc(ago(v.seen))}</em></button>` }).join('')
    :`<p class="hwfw-note">${total?'조건에 맞는 친구가 없어요':'아직 친구가 없어요. 프로필에서 「친구 신청」을 누르거나 소셜 › 친구에서 닉네임을 검색해 보세요.'}</p>`;
  const v=list().find(x=>x.uid===W.sel);
  e.innerHTML=shell(`<div class="hwfw-tools"><input data-fwq value="${esc(W.q)}" placeholder="친구 이름 검색" aria-label="친구 검색"><label><input type="checkbox" data-fwonly ${W.only?'checked':''}> 접속 중만</label></div>
    <div class="hwfw-body"><div class="hwfw-list">${rows}</div><div class="hwfw-det">${v?detail(v):'<p class="hwfw-note">친구를 고르면 여기에서 바로 대화·선물·초대를 할 수 있어요</p>'}</div></div>`,`${on}/${total}`);
}
function shell(inner,cnt){
  return `<div class="hwfw-card"><div class="hwfw-hd"><small class="eyebrow">FRIENDS${cnt?` · 접속 ${cnt}`:''}</small><b>친구</b><button class="btn sm" data-hwduo="" title="2인 콘텐츠">같이 하기</button><button class="hwfw-x" data-fwx aria-label="닫기">✕</button></div>${inner}</div>`;
}
function detail(v){
  const I=W.info[v.uid]||{}, P=API.party()||[], inP=P.some(p=>p&&p.uid===v.uid), CN=window.HW_COOPNET, lead=!(CN&&CN.leader&&!CN.isLeader());
  const since=v.since?new Date(v.since):null;
  return `<div class="hwfw-prof"><div class="hwfw-big">${avatar(v)}</div><div><b>${esc(v.nick)}</b>${v.title?`<span class="tag">${esc(v.title)}</span>`:''}
      <small>${v.on?'<i class="dot on"></i> 접속 중':'최근 활동 '+esc(ago(v.seen))}</small></div></div>
    <div class="hwfw-stats"><div><small>레벨</small><b>${I.lv?'Lv.'+I.lv:'—'}</b></div><div><small>관계</small><b>${esc(v.rel||'친구')}</b></div><div><small>함께한 전투</small><b>${v.raids}</b></div><div><small>친구가 된 날</small><b>${since?`${since.getMonth()+1}.${since.getDate()}`:'—'}</b></div></div>
    <div class="hwfw-aff"><span>친밀도 ♡${v.lvl}</span><div class="meter"><i style="width:${v.pct}%"></i></div><small class="mono">${v.pct}/100</small></div>
    <div class="hwfw-acts">
      <button class="btn solid" data-fwgreet="${esc(v.uid)}" ${v.greeted?'disabled':''}>${v.greeted?'오늘 인사 완료':'인사하기 (♡+10)'}</button>
      <button class="btn" data-fwdm="${esc(v.uid)}" data-n="${esc(v.nick)}">1:1 대화</button>
      <button class="btn" data-fwgift="${esc(v.uid)}">선물 보내기</button>
      <button class="btn" data-fwtrade="${esc(v.uid)}" data-n="${esc(v.nick)}" ${v.on?'':'disabled title="접속 중인 친구와만 거래할 수 있어요"'}>거래 신청</button>
      <button class="btn" data-fwinv="${esc(v.uid)}" ${!v.on||inP||!lead?'disabled':''} title="${inP?'이미 파티에 있어요':!lead?'파티장만 초대할 수 있어요':v.on?'협동 전투 파티에 초대':'접속 중인 친구만 초대할 수 있어요'}">${inP?'파티에 있음':'협동 초대'}</button>
      <button class="btn" data-fwprof="${esc(v.uid)}">프로필 · 방명록</button>
      <button class="btn" data-fwrel="${esc(v.uid)}">관계${v.req&&!v.reqMine?' <i class="hwfr-new"></i>':''}</button>
      <button class="btn solid" data-hwduo="${esc(v.uid)}">같이 하기 · 2인</button>
    </div>${v.req&&!v.reqMine?`<p class="hwfw-note">「${esc(v.req)}」 관계 신청을 받았어요 — 관계 버튼에서 답할 수 있어요</p>`:''}`;
}
function open(){
  if(!online()){ say('로그인하면 친구 목록을 볼 수 있어요'); return }
  W.open=true; render();
  const fl=list(); fetchInfo(fl.map(v=>v.uid));
  if(window.HW_FRIENDS&&!fl.length&&window.HW_FRIENDS.reload) window.HW_FRIENDS.reload().then(()=>{ if(W.open){ render(); W.t=0; fetchInfo(list().map(v=>v.uid)) } }).catch(()=>{});
}
function close(){ W.open=false; render() }
function giftTo(uid){
  if(window.HW_GIFT&&window.HW_INVPICK){ const f=(window.HW_FRIENDS&&window.HW_FRIENDS.list()||[]).find(x=>x.uid===uid); window.HW_GIFT.open(uid,(f&&f.nick)||'친구'); return }   /* 친구 창은 그대로 두고 작은 선물 창만 띄움 */
  close(); if(!window.HW_openProfile) return say('선물 창을 열 수 없어요');
  window.HW_openProfile(uid);
  let n=0; const t=setInterval(()=>{ const b=document.querySelector(`#hwProf [data-plgift="${CSS.escape(uid)}"]`); if(b){ clearInterval(t); b.click(); const box=$('#plGiftBox'); box&&box.scrollIntoView({block:'nearest'}) } else if(++n>30) clearInterval(t) },100);
}
document.addEventListener('click',e=>{
  if(HW.editMode) return;
  if(e.target.closest('[data-hwfwin]')){ e.preventDefault(); W.open?close():open(); return }
  const w=$('#hwFWin'); if(!w||w.hidden) return;
  if(e.target===w||e.target.closest('[data-fwx]')){ close(); return }
  const t=e.target.closest('[data-fwsel],[data-fwgreet],[data-fwdm],[data-fwgift],[data-fwtrade],[data-fwinv],[data-fwprof],[data-fwrel]'); if(!t) return;
  const d=t.dataset, FR=window.HW_FRIENDS;
  if(d.fwsel){ W.sel=d.fwsel; render(); return }
  if(d.fwgreet){ t.disabled=true; Promise.resolve(FR&&FR.greet&&FR.greet(d.fwgreet)).finally(()=>setTimeout(render,400)); return }
  if(d.fwdm){ close(); if(window.HW_CHATNET&&window.HW_CHATNET.openDM) window.HW_CHATNET.openDM(d.fwdm,d.n); else say('채팅을 열 수 없어요'); return }
  if(d.fwgift){ giftTo(d.fwgift); return }
  if(d.fwtrade){ close(); if(window.HW_TRADENET) window.HW_TRADENET.request(d.fwtrade,d.n); else say('거래 기능을 불러오지 못했어요'); return }
  if(d.fwinv){ if(FR&&FR.invite) Promise.resolve(FR.invite(d.fwinv)).finally(()=>setTimeout(render,300)); return }
  if(d.fwprof){ close(); window.HW_openProfile&&window.HW_openProfile(d.fwprof); return }
  if(d.fwrel){ FR&&FR.relPop&&FR.relPop(d.fwrel); return }
});
document.addEventListener('input',e=>{ const q=e.target.closest('[data-fwq]'); if(!q) return; W.q=q.value; const pos=q.selectionStart; render(); const n=$('#hwFWin [data-fwq]'); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos) }catch(x){} } });
document.addEventListener('change',e=>{ const c=e.target.closest('[data-fwonly]'); if(!c) return; W.only=c.checked; render() });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&W.open&&!($('#hwRelPop')&&!$('#hwRelPop').hidden)){ close(); e.stopPropagation() } },true);
/* 접속 상태 · 친구 목록이 바뀌면 다시 그림 */
if(HW.on){ HW.on('presence',()=>{ if(W.open&&!(document.activeElement&&document.activeElement.matches&&document.activeElement.matches('[data-fwq]'))) render() }); HW.on('screen',()=>{ if(W.open) close() }) }
setInterval(()=>{ if(W.open&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#hwFWin'))) render() },15000);
window.HW_FRIENDWIN={open,close,render};
})();
