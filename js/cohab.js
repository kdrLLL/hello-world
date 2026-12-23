/* =====================================================
   HELLO WORLD — 동거 (서버 연동 · SQL 23 필요)
   ─ 단짝 · 연인 · 가족 · 약혼 · 부부인 친구를 내 대표 집에 초대 → 상대가 수락하면 같이 사는 사이
   ─ 한 집에 집주인 포함 4명 · 한 사람은 한 집에만
   ─ 동거인은 집주인의 대표 집을 보고, 집주인이 「동거인 꾸미기 허용」을 켜 두면 같이 꾸밀 수 있음 (SQL 24 필요 · 집주인이 가진 가구로만)
   ─ 예전 화면의 가짜 동거(혼자 수락되던 것)를 대신함. SQL 23 전에는 안내만 나옴
   의존: game.js(HW_API · HW_HSVIEW · HW_HSPUB) · hw-core.js(HW) · friends.js(HW_FRIENDS)
===================================================== */
(function(){
'use strict';
if(window.HW_COHAB) return;
const API=window.HW_API, HW=window.HW;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{ try{ API.toast(m) }catch(e){} };
const SFX=n=>{ try{ window.SFX&&window.SFX(n) }catch(e){} };
const online=()=>!!(HW&&HW.online&&HW.sb&&HW.user);
const me=()=>HW.user&&HW.user.id;
async function rpc(n,a){ const {data,error}=await HW.sb.rpc(n,a||{}); if(error) throw error; return data }
const noSql=e=>/function|does not exist|schema cache|PGRST202/i.test(String(e&&(e.message||e.code)||e));
const OKREL=['단짝','연인','가족','약혼','부부'];
const MSG={rel:'단짝 · 연인 · 가족 · 약혼 · 부부인 친구만 초대할 수 있어요',guest:'다른 사람 집에 같이 사는 중이라 초대할 수 없어요',dup:'이미 초대했어요',busy:'상대가 이미 다른 집에서 같이 살고 있어요',
  full:'한 집에는 집주인 포함 4명까지만 살 수 있어요',gone:'초대가 취소됐거나 이미 처리됐어요',self:'나 자신은 초대할 수 없어요',login:'로그인해야 해요'};
const C={data:null,err:null,at:0,busy:false,seen:new Set(),pubKey:'',view:false};
const live=()=>online()&&!!C.data&&!C.err;
const myNick=()=>{ try{ return HW.nick() }catch(e){ return '나' } };
const friends=()=>{ try{ return window.HW_FRIENDS&&window.HW_FRIENDS.list?window.HW_FRIENDS.list():[] }catch(e){ return [] } };

async function load(force){
  if(!online()) return;
  if(!force&&Date.now()-C.at<8000) return;
  C.at=Date.now();
  try{ C.data=await rpc('hw_cohab_mine'); C.err=null; invitePop(); if(!C.data.home&&C.view){ C.view=false; window.HW_HSVIEW&&window.HW_HSVIEW(null) } }
  catch(e){ C.err=noSql(e)?'sql':'net' }
  repaint();
}
function repaint(){
  try{ if(document.getElementById('house').classList.contains('on')) paintHouse() }catch(e){}
  try{ const l=$('#chList'); if(l&&document.getElementById('cohab').classList.contains('on')) l.innerHTML=listHTML() }catch(e){}
}
async function act(fn,args,okMsg){
  if(C.busy) return; C.busy=true;
  try{ const r=await rpc(fn,args); if(r&&r.ok){ okMsg&&say(okMsg); SFX('ok') } else say(MSG[r&&r.reason]||'처리하지 못했어요'); return r }
  catch(e){ say(noSql(e)?'서버에 SQL 23번이 아직 적용되지 않았어요 (관리자: setup.sql 23번 실행)':'서버에 연결하지 못했어요') }
  finally{ C.busy=false; await load(true); publish(true) }
}

/* ---------- 집 화면: 함께 사는 사람 ---------- */
function paintHouse(){
  const cnt=$('#hsResCount'), box=$('#hsRes'); if(!cnt||!box) return;
  const D=C.data||{house:[],invites:[],mates:[]};
  const cd=$('#coDeco'); if(cd){ const row=cd.closest('.switch'); if(row) row.hidden=!!D.home||!(D.house||[]).some(x=>x.status==='ok') }
  { const b=document.querySelector('#house [data-open="cohab"]'); if(b) b.hidden=!!D.home }
  if(D.home){
    const list=[{nick:D.home.nick||'집주인',role:'집주인'},...(D.mates||[]).map(m=>({nick:m.nick,role:'동거인'})),{nick:myNick()+' (나)',role:'동거인'}];
    cnt.textContent=`${list.length} / 4`;
    box.innerHTML=list.map((r,i)=>`<div class="rs"><div class="ph"><span>${i+1}</span></div><div><b>${esc(r.nick||'시드')}</b><small>${r.role}</small></div></div>`).join('')+
      `<div class="hwch-acts"><button class="btn sm ${C.view?'':'solid'}" data-hwchview>${C.view?'내 집 보기':`${esc(D.home.nick||'집주인')}님 집 보기`}</button><button class="btn sm ghost" data-hwchleave="${esc(D.home.owner)}">동거 그만두기</button></div>
      <p class="hwch-note">${C.view?(C.can?'「꾸미기 모드」로 같이 꾸밀 수 있어요. 가구는 집주인이 가진 것을 써요. 「꾸미기 완료」를 누르면 저장돼요.':'집주인이 「동거인 꾸미기 허용」을 켜면 같이 꾸밀 수 있어요.'):'집을 보러 가면 같이 꾸밀 수도 있어요. 집주인이 꾸민 모습은 1분 안에 반영돼요.'}</p>`;
    return;
  }
  const H=D.house||[], ok=H.filter(x=>x.status==='ok'), wait=H.filter(x=>x.status!=='ok');
  cnt.textContent=`${1+ok.length} / 4`;
  box.innerHTML=`<div class="rs"><div class="ph"><span>1</span></div><div><b>${esc(myNick())} (나)</b><small>집주인</small></div></div>`+
    ok.map((r,i)=>`<div class="rs"><div class="ph"><span>${i+2}</span></div><div><b>${esc(r.nick||'시드')}</b><small>동거인</small></div><button class="btn sm ghost" data-hwchleave="${esc(r.uid)}" data-n="${esc(r.nick||'')}">해제</button></div>`).join('')+
    wait.map(r=>`<div class="rs pending"><div class="ph"><span>…</span></div><div><b>${esc(r.nick||'시드')}</b><small>초대 응답 대기…</small></div><button class="btn sm ghost" data-hwchleave="${esc(r.uid)}" data-cancel="1">취소</button></div>`).join('')+
    (C.err==='sql'?'<p class="hwch-note">서버에 SQL 23번이 적용되면 동거를 쓸 수 있어요.</p>':ok.length?'<p class="hwch-note">「동거인 꾸미기 허용」을 켜 두면 동거인도 내 대표 집을 꾸밀 수 있어요 (내가 가진 가구만).</p>':'');
}
/* ---------- 동거 초대 창 (집 화면 › 동거 초대) ---------- */
function listHTML(){
  if(C.err==='sql') return '<span class="mono">서버에 SQL 23번이 아직 적용되지 않았어요.</span>';
  const D=C.data||{house:[]};
  if(D.home) return `<span class="mono">지금 ${esc(D.home.nick||'다른 시드')}님 집에 같이 살고 있어서 초대할 수 없어요.</span>`;
  const st=uid=>{ const h=(D.house||[]).find(x=>x.uid===uid); return h?h.status:null };
  const L=friends().filter(v=>OKREL.includes(v.rel));
  return L.map(v=>{ const s=st(v.uid); return `<div class="rs"><div class="ph"><span>${esc((v.nick||'?').slice(0,1))}</span></div><div><b>${esc(v.nick)}</b><small>「${esc(v.rel)}」 · 친밀도 Lv.${v.lvl}${v.on?' · 접속 중':''}</small></div>
    <button class="btn sm ${s?'ghost':'solid'}" data-hwcohab="${esc(v.uid)}" ${s?'disabled':''}>${s==='ok'?'동거 중':s?'응답 대기':'초대'}</button></div>` }).join('')
    ||'<span class="mono">단짝 · 연인 · 가족 · 약혼 · 부부인 친구가 없어요. 친구와 친밀도를 올려 관계를 맺어 보세요.</span>';
}
/* 친구 관계 창(friends.js)에 붙는 버튼 */
function relBtn(v){
  if(!online()||!v||!OKREL.includes(v.rel)) return '';
  const D=C.data||{house:[]}, h=(D.house||[]).find(x=>x.uid===v.uid), mine=D.home&&D.home.owner===v.uid;
  if(mine) return `<button class="btn" disabled>함께 사는 중</button>`;
  return `<button class="btn" data-hwcohab="${esc(v.uid)}" ${h||D.home?'disabled':''}>${h&&h.status==='ok'?'동거 중':h?'동거 응답 대기':'동거 초대'}</button>`;
}

/* ---------- 받은 초대 알림 ---------- */
function invitePop(){
  const L=(C.data&&C.data.invites)||[], v=L.find(x=>!C.seen.has(x.owner)); if(!v) return;
  if(document.body.classList.contains('hw-tut-on')) return;
  let el=$('#hwCohabInv'); if(!el){ el=document.createElement('div'); el.id='hwCohabInv'; el.className='hwch-pop'; el.setAttribute('role','alertdialog'); document.body.appendChild(el) }
  el.innerHTML=`<small class="mono">HOUSE · 동거 초대</small><b>${esc(v.nick||'친구')}님이 같이 살자고 초대했어요</b><p>수락하면 ${esc(v.nick||'친구')}님의 대표 집에 함께 살게 돼요. 다른 집 초대는 자동으로 거절돼요.</p>
    <div class="hwch-acts"><button class="btn solid" data-hwchans="1" data-o="${esc(v.owner)}">수락</button><button class="btn ghost" data-hwchans="0" data-o="${esc(v.owner)}">거절</button><button class="btn ghost" data-hwchlater="${esc(v.owner)}">나중에</button></div>`;
  el.hidden=false; SFX('ok');
}

/* ---------- 집주인: 대표 집 모습을 동거인에게 공유 ---------- */
async function publish(force){
  if(!live()||C.data.home) return;
  const ok=(C.data.house||[]).some(x=>x.status==='ok'); if(!ok) return;
  let pub; try{ pub=window.HW_HSPUB&&window.HW_HSPUB() }catch(e){ return } if(!pub) return;
  const k=JSON.stringify(pub); if(!force&&k===C.pubKey) return;
  if(C.pub) return; C.pub=true;
  try{ let r; try{ r=await rpc('hw_house_put2',{p_data:pub,p_seen:seenN()}) }catch(e){ if(!noSql(e)) throw e; r=await rpc('hw_house_put',{p_data:pub}) }
    if(r&&r.ok) C.pubKey=k; else if(r&&r.reason==='stale'){ C.pub=false; await pull() } }catch(e){} finally{ C.pub=false }
}
/* 집주인: 동거인이 꾸민 내용을 받아 내 집에 반영 (몇 번째 수정까지 받았는지 기억) */
const SK=()=>'hw-house-seen-'+me();
const seenN=()=>{ try{ return +localStorage.getItem(SK())||0 }catch(e){ return 0 } };
async function pull(){
  if(!live()||C.data.home||!(C.data.house||[]).some(x=>x.status==='ok')) return;
  if(window.HW_HSBUSY&&window.HW_HSBUSY()) return;      /* 내가 꾸미는 중이면 끝난 뒤에 */
  try{ const r=await rpc('hw_house_get',{p_owner:me()}); const n=+(r&&r.edit_n)||0; if(!n||n<=seenN()) return;
    const ok=r.edited!==false&&window.HW_HSAPPLY&&window.HW_HSAPPLY(r.data); try{ localStorage.setItem(SK(),String(n)) }catch(e){}
    if(ok){ C.pubKey=''; say(`${r.edit_nick||'동거인'}님이 집을 새로 꾸몄어요`); SFX('ok') } }catch(e){}
}
/* 동거인: 꾸민 모습을 집주인 집에 저장 */
async function submit(){
  const D=C.data, dr=window.HW_HSDRAFT&&window.HW_HSDRAFT(); if(!D||!D.home||!dr) return;
  try{ const r=await rpc('hw_house_edit',{p_owner:D.home.owner,p_data:dr,p_at:C.homeAt||null});
    if(r&&r.ok){ C.homeAt=r.at; say(`${D.home.nick||'집주인'}님의 집에 저장했어요`); SFX('ok'); return }
    const why=r&&r.reason; if(why==='stale'){ say('그 사이 집이 바뀌었어요 — 최신 모습을 다시 불러왔어요. 한 번 더 꾸며 주세요'); await openHome() } else say(why==='off'?'집주인이 꾸미기 허용을 껐어요':'저장하지 못했어요') }
  catch(e){ say(noSql(e)?'서버에 SQL 24번이 아직 적용되지 않았어요 (관리자: setup.sql 24번 실행)':'서버에 연결하지 못해 저장하지 못했어요') }
}
async function openHome(){ const D=C.data; const r=await rpc('hw_house_get',{p_owner:D.home.owner}); if(!r||!r.data||!r.data.house) return false; C.homeAt=r.at; C.can=r.data.can===true; C.view=true; window.HW_HSVIEW&&window.HW_HSVIEW({...r.data,nick:D.home.nick}); paintHouse(); return true }
async function toggleView(){
  const D=C.data; if(!D||!D.home) return;
  if(C.view){ C.view=false; window.HW_HSVIEW&&window.HW_HSVIEW(null); paintHouse(); return }
  try{ if(!await openHome()) return say(`${D.home.nick||'집주인'}님이 아직 집 모습을 올리지 않았어요. 집주인이 접속하면 올라와요`) }
  catch(e){ say('집을 불러오지 못했어요') }
}

document.addEventListener('click',e=>{
  const t=e.target.closest('[data-hwcohab],[data-hwchleave],[data-hwchans],[data-hwchlater],[data-hwchview]'); if(!t) return;
  const d=t.dataset;
  if(d.hwcohab){ e.preventDefault(); e.stopPropagation(); act('hw_cohab_invite',{p_to:d.hwcohab},'동거 초대를 보냈어요 — 상대가 수락하면 같이 살게 돼요'); return }
  if(d.hwchleave){ const D=C.data||{}, guest=D.home&&D.home.owner===d.hwchleave;
    API.ask(guest?'동거를 그만둘까요? 다시 같이 살려면 집주인이 초대해야 해요.':d.cancel?'보낸 동거 초대를 취소할까요?':`${d.n||'동거인'}님과의 동거를 해제할까요?`,()=>{ act('hw_cohab_leave',{p_other:d.hwchleave},guest?'동거를 그만뒀어요':d.cancel?'초대를 취소했어요':'동거를 해제했어요'); if(guest&&C.view){ C.view=false; window.HW_HSVIEW&&window.HW_HSVIEW(null) } },'HOUSE'); return }
  if(d.hwchans!=null){ const o=d.o; C.seen.add(o); const el=$('#hwCohabInv'); if(el) el.hidden=true; act('hw_cohab_answer',{p_owner:o,p_ok:d.hwchans==='1'},d.hwchans==='1'?'이제 같이 살아요! 집 화면에서 함께 사는 집을 볼 수 있어요':'초대를 거절했어요'); return }
  if(d.hwchlater){ C.seen.add(d.hwchlater); const el=$('#hwCohabInv'); if(el) el.hidden=true; return }
  if('hwchview' in d){ toggleView(); return }
});

if(HW&&HW.on){
  HW.on('screen',id=>{ if(id==='house'){ load(true).then(pull).then(()=>publish(false)) } });
  HW.on('playerLoaded',()=>setTimeout(()=>load(true),5000));
}
setInterval(()=>{ if(!document.hidden) load(false) },45000);
setInterval(()=>{ if(!document.hidden) pull().then(()=>publish(false)) },60000);
window.HW_COHAB={submit,pull,live,load,paintHouse,listHTML,relBtn,publish,get data(){ return C.data }};
})();
