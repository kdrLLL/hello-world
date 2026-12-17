/* =====================================================
   HELLO WORLD — 2026 크리스마스 이벤트 (한국 날짜 12월 1일 ~ 12월 31일)
   ─ 이벤트 창: 출석 · 크리스마스 상점 · 크리스마스 보스 · 비밀 산타
   ─ 전용 재화 「눈꽃 결정」(귀속 아이템 · 거래/선물/판매 불가) — 출석 · 보스 · 비밀 산타로 모으고 상점에서 씀
   ─ 출석 · 구매 횟수는 계정별로 이 브라우저에 저장 (재화는 가방과 함께 서버에 저장)
   ─ 비밀 산타: SQL 20번(hw_xmas_santa) 필요 — 무작위 시드 우편함에 「비밀 산타」 이름으로 도착
   의존: game.js(HW_API) · hw-core.js(HW) · invpick.js(HW_INVPICK) · achievements.js(HW_ev 칭호)
===================================================== */
(function(){
'use strict';
if(window.HW_XMEV) return;
const API=window.HW_API, HW=window.HW;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');
const say=m=>{ try{ API.toast(m) }catch(e){} };
const SFX=n=>{ try{ window.SFX&&window.SFX(n) }catch(e){} };
const FLAKE='<svg class="xe-flake" viewBox="0 0 24 24" aria-hidden="true"><g stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"><path d="M12 2V22M3.3 7L20.7 17M3.3 17L20.7 7"/><path d="M9 3.5L12 6 15 3.5M9 20.5L12 18 15 20.5M3 10.5L6.4 9.6 5.5 6.2M21 13.5L17.6 14.4 18.5 17.8M3 13.5L6.4 14.4 5.5 17.8M21 10.5L17.6 9.6 18.5 6.2"/></g></svg>';
const FROM='2026-12-01', UNTIL='2026-12-31', CUR='눈꽃 결정';
const kday=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const active=()=>{ const d=kday(); return d>=FROM&&d<=UNTIL };
const online=()=>!!(HW&&HW.online&&HW.sb&&HW.user);
const uid=()=>(HW&&HW.user&&HW.user.id)||'local';
const have=()=>{ try{ return (API.getState().inv||{})[CUR]||0 }catch(e){ return 0 } };
const save=()=>{ try{ HW.savePlayer&&HW.savePlayer() }catch(e){} };

/* ---------------- 이 계정의 이벤트 기록 ---------------- */
const KEY=()=>'hw-xmev26-'+uid();
let R=null;
function rec(){ if(R&&R._u===uid()) return R; try{ R=JSON.parse(localStorage.getItem(KEY())||'{}') }catch(e){ R={} } R._u=uid(); R.ci=R.ci||{}; R.buy=R.buy||{}; R.boss=R.boss||{}; R.santa=R.santa||{}; return R }
function store(){ try{ const o={...rec()}; delete o._u; localStorage.setItem(KEY(),JSON.stringify(o)) }catch(e){} }
function give(n,why){ API.addItems({[CUR]:n}); save(); if(why) say(`${why} — ${CUR} +${n}`) }

/* ---------------- 출석 ---------------- */
const ciAmt=d=>d==='2026-12-24'||d==='2026-12-25'?30:10;
function checkIn(){
  if(!active()) return say('이벤트 기간이 끝났어요');
  const r=rec(), d=kday(); if(r.ci[d]) return say('오늘은 이미 출석했어요');
  r.ci[d]=1; store(); give(ciAmt(d),d.endsWith('-25')?'메리 크리스마스! 출석 보상':d.endsWith('-24')?'크리스마스 이브 출석 보상':'크리스마스 출석');
  const n=Object.keys(r.ci).length; if(n===7||n===14||n===21){ give(20,`출석 ${n}일 달성 보너스`) }
  SFX('coin'); render();
}

/* ---------------- 크리스마스 상점 (눈꽃 결정으로만 살 수 있음) ---------------- */
const SHOP=[
 {id:'tree',n:'크리스마스 트리',k:'furn',v:'크리스마스 트리',c:40,lim:2,d:'하우징 가구 (2×2) · 반짝이는 장식과 별'},
 {id:'snowman',n:'눈사람',k:'furn',v:'눈사람',c:25,lim:3,d:'하우징 가구 (1×1) · 빨간 목도리'},
 {id:'gifts',n:'선물 상자 더미',k:'furn',v:'선물 상자 더미',c:20,lim:3,d:'하우징 가구 (1×1)'},
 {id:'pin',n:'눈꽃 머리핀',k:'item',v:{'눈꽃 머리핀':1},c:50,lim:1,d:'장신구 · 행운 +3 · 지능 +3'},
 {id:'cookie',n:'진저 쿠키 ×3',k:'item',v:{'진저 쿠키':3},c:8,lim:10,d:'요리 · 스태미나 +30'},
 {id:'cocoa',n:'따뜻한 코코아 ×3',k:'item',v:{'따뜻한 코코아':3},c:12,lim:10,d:'요리 · 스태미나 +45'},
 {id:'snowgem',n:'성야의 눈결정',k:'item',v:{'성야의 눈결정':1},c:30,lim:5,d:'희귀 광석 · 눈결정 펜던트 재료'},
 {id:'potion',n:'고농축 수액 ×3',k:'item',v:{'고농축 수액':3},c:15,lim:5,d:'전투 아이템 · HP 70% · SP 30 회복'},
 {id:'star',n:'별빛 수정',k:'item',v:{'별빛 수정':1},c:40,lim:3,d:'희귀 광석'},
 {id:'diamond',n:'금강석 원석',k:'item',v:{'금강석 원석':1},c:90,lim:2,d:'가장 단단한 원석'},
 {id:'skp',n:'스킬 포인트 +1',k:'skp',v:1,c:70,lim:3,d:'바로 스킬 포인트에 더해져요'},
 {id:'stp',n:'스탯 포인트 +1',k:'stp',v:1,c:70,lim:3,d:'바로 스탯 포인트에 더해져요'},
 {id:'gold',n:'3,000 글라디',k:'gold',v:3000,c:25,lim:10,d:'글라디 꾸러미'}
];
function buy(id){
  const it=SHOP.find(x=>x.id===id); if(!it) return;
  if(!active()) return say('이벤트 기간이 끝나 상점이 닫혔어요');
  const r=rec(), used=r.buy[id]||0;
  if(used>=it.lim) return say('이 상품은 다 샀어요');
  if(have()<it.c) return say(`${CUR}이(가) 부족해요 (${have()} / ${it.c})`);
  API.addItems({[CUR]:-it.c});
  if(it.k==='item') API.addItems(it.v);
  else if(it.k==='furn'){ if(!(API.furnAdd&&API.furnAdd(it.v,1))){ API.addItems({[CUR]:it.c}); return say('가구를 받을 수 없어요') } }
  else if(it.k==='gold') API.addGold(it.v);
  else if(it.k==='skp') API.addSkp&&API.addSkp(it.v);
  else if(it.k==='stp') API.addStp&&API.addStp(it.v);
  r.buy[id]=used+1; store(); save(); SFX('coin');
  say(`${it.n} 교환 완료!${it.k==='furn'?' (하우징 › 꾸미기 보관함)':''}`); render();
}

/* ---------------- 크리스마스 보스 ---------------- */
const bossIdx=()=>{ try{ return API.COOP.findIndex(c=>c.event==='xmas') }catch(e){ return -1 } };
function goBoss(){
  const i=bossIdx(); if(i<0) return; if(!active()) return say('이벤트 기간이 끝났어요');
  close(); API.go('coop'); setTimeout(()=>{ const b=document.querySelector(`#coList [data-co="${i}"]`); if(b) b.click() },120);
}
if(window.HW_ev){ const prev=window.HW_ev; window.HW_ev=function(name,n,x){ try{ if(name==='xmas_boss'&&active()){ const r=rec(), d=kday(); if(!r.boss[d]){ r.boss[d]=1; store(); setTimeout(()=>give(20,'오늘 첫 「노엘」 처치 보너스'),1500) } } }catch(e){} return prev.apply(this,arguments) } }

/* ---------------- 비밀 산타 ---------------- */
const SANTA_MSG={login:'로그인이 필요해요',over:'이벤트 기간이 끝났어요',msg:'편지 내용을 1~80자로 써 주세요',bad:'보낼 내용이 올바르지 않아요',limit:'오늘은 비밀 산타 편지를 3통 모두 보냈어요',nobody:'아직 편지를 받을 시드가 없어요'};
async function santaSend(items,g,msg){
  if(!online()) return {ok:false,msg:'로그인한 계정에서 보낼 수 있어요'};
  if(!msg) return {ok:false,msg:'편지 내용을 써 주세요 (선물은 선택)'};
  const s=API.getState();
  for(const [k,q] of Object.entries(items)) if((s.inv[k]||0)<q) return {ok:false,msg:`${k}이(가) 부족해요`};
  if(g>(s.gold||0)) return {ok:false,msg:'글라디가 부족해요'};
  const neg={}; Object.entries(items).forEach(([k,q])=>neg[k]=-q); API.addItems(neg); if(g) API.addGold(-g);
  try{ const {data:r,error}=await HW.sb.rpc('hw_xmas_santa',{p_msg:msg,p_gold:g,p_items:items}); if(error) throw error;
    if(!r||!r.ok){ API.addItems(items); if(g) API.addGold(g); return {ok:false,msg:SANTA_MSG[r&&r.reason]||'보낼 수 없어요'} }
    window.HW_ev&&window.HW_ev('xmas_santa',1);
    const R0=rec(), d=kday(); R0.santa[d]=(R0.santa[d]||0)+1; store(); if(R0.santa[d]===1) API.addItems({[CUR]:5});
    save(); santaLeft=r.left; setTimeout(render,50);
    return {ok:true,msg:`편지가 누군가의 우편함으로 날아갔어요!${R0.santa[d]===1?` (오늘 첫 편지 보상 ${CUR} +5)`:''} · 오늘 ${r.left}통 더 보낼 수 있어요`} }
  catch(e){ API.addItems(items); if(g) API.addGold(g); return {ok:false,msg:/function|does not exist|404/.test(String(e.message||e))?'서버 준비가 아직 안 됐어요 (관리자: setup.sql 20번 실행 필요)':'실패: '+(e.message||e)} }
}
let santaLeft=null;
async function santaCount(){ if(!online()) return; try{ const {data,error}=await HW.sb.rpc('hw_xmas_santa_count'); if(!error&&data!=null){ santaLeft=Math.max(0,3-data); render() } }catch(e){} }
function santaWin(){
  if(!online()) return say('로그인한 계정에서 보낼 수 있어요');
  if(!window.HW_INVPICK) return say('편지 창을 열 수 없어요');
  window.HW_INVPICK.compose({title:'비밀 산타 편지',sub:'SECRET SANTA · 무작위 시드에게',maxKinds:3,needItem:false,msgMax:80,msgPh:'편지 내용 (꼭 써 주세요 · 80자)',okLabel:'편지 날려 보내기',againLabel:'한 통 더 쓰기',
    note:'받는 사람은 무작위 · 내 이름은 보이지 않아요 · 선물은 넣어도 되고 안 넣어도 돼요 · 하루 3통',onSend:santaSend});
}

/* ---------------- 창 ---------------- */
const TABS=[['home','출석'],['shop','크리스마스 상점'],['boss','크리스마스 보스'],['santa','비밀 산타']];
const V={open:false,tab:'home'};
function left(){ const end=new Date('2027-01-01T00:00:00+09:00').getTime(), ms=Math.max(0,end-Date.now()), d=Math.floor(ms/864e5), h=Math.floor(ms%864e5/36e5), m=Math.floor(ms%36e5/6e4); return d?`${d}일 ${h}시간`:`${h}시간 ${m}분` }
function cal(){
  const r=rec(), d=kday(), out=[];
  for(let i=1;i<=31;i++){ const k=`2026-12-${String(i).padStart(2,'0')}`, done=!!r.ci[k], today=k===d, past=k<d, sp=i===24||i===25;
    out.push(`<div class="xe-day ${done?'done':''} ${today?'today':''} ${past&&!done?'miss':''} ${sp?'sp':''}"><b>${i}</b><small>${done?'✓':sp?'+30':'+10'}</small></div>`) }
  return `<div class="xe-cal">${['일','월','화','수','목','금','토'].map(w=>`<i>${w}</i>`).join('')}${'<span></span>'.repeat(2)}${out.join('')}</div>`;   /* 2026-12-01은 화요일 */
}
function body(){
  const r=rec(), d=kday();
  if(V.tab==='home'){ const n=Object.keys(r.ci).length;
    return `<div class="xe-home"><div class="xe-ci">${cal()}<div class="xe-ci-side"><p>매일 출석하면 <b>${CUR} +10</b>, 24일 · 25일은 <b>+30</b>. 7 · 14 · 21일째 출석하면 보너스 <b>+20</b>.</p>
      <p class="xe-mut">이번 달 출석 ${n}일</p><button class="btn solid xe-big" data-xe="ci" ${r.ci[d]||!active()?'disabled':''}>${r.ci[d]?'오늘 출석 완료':'오늘 출석하기'}</button></div></div>
      <div class="xe-how"><b>${CUR} 모으는 법</b><ul><li>출석 · 매일</li><li>크리스마스 보스 「노엘」 처치 · 8~14개 (매일 첫 처치 +20)</li><li>비밀 산타 편지 · 하루 첫 편지 +5</li></ul></div></div>`; }
  if(V.tab==='shop') return `<p class="xe-mut">눈꽃 결정으로만 살 수 있어요 · 12월 31일까지 · 상품마다 살 수 있는 횟수가 정해져 있어요</p>
    <div class="xe-shop">${SHOP.map(it=>{ const u=r.buy[it.id]||0, out=u>=it.lim, poor=have()<it.c;
      return `<div class="xe-it ${out?'out':''}"><div class="ph"><span>${it.k==='furn'?'FURN:'+esc(it.v):'IT'}</span></div><div class="xe-it-t"><b>${esc(it.n)}</b><small>${esc(it.d)}</small><small class="xe-lim">${u} / ${it.lim}회</small></div>
        <button class="btn ${poor||out?'':'solid'} sm" data-xebuy="${it.id}" ${out||!active()?'disabled':''}>${out?'완료':`${FLAKE} ${it.c}`}</button></div>` }).join('')}</div>`;
  if(V.tab==='boss'){ const i=bossIdx(), c=i>=0?API.COOP[i]:null, today=!!r.boss[d];
    return `<div class="xe-boss"><div class="xe-boss-fig" style="${window.HW_CREATURE&&i>=0?`background-image:${window.HW_CREATURE(i)};filter:hue-rotate(-15deg) saturate(.5)`:''}"></div>
      <div><small class="eyebrow">CHRISTMAS BOSS · ~12.31</small><h3>${esc(c?c.n:'크리스마스 보스')}</h3>
      <p>성야의 밤에만 나타나는 눈보라의 주인. 혼자서도, 친구와 함께(최대 4인)도 도전할 수 있어요.</p>
      <ul><li>전용 패턴: 「눈보라」(전체 · SP 감소) · 「뿔 돌진」(강력 · 회피/방어)</li><li>보상: ${CUR} 8~14 · 성야의 눈결정(50%) · 별가루</li><li>오늘 첫 처치 보너스 ${CUR} +20 ${today?'<b>· 오늘 받음</b>':''}</li><li>처치하면 숨은 칭호 「눈보라를 가른 자」</li></ul>
      <button class="btn solid xe-big" data-xe="boss" ${active()?'':'disabled'}>협동 전투에서 도전하기 →</button></div></div>`; }
  if(V.tab==='santa') return `<div class="xe-santa"><div class="xe-letter"><small class="eyebrow">SECRET SANTA</small><h3>누군가에게 보내는 크리스마스 편지</h3>
      <p>편지를 쓰면 <b>무작위 시드</b>의 우편함으로 날아가요. 받는 사람에게는 「비밀 산타」라고만 보이고 내 이름은 남지 않아요.</p>
      <p>아이템이나 글라디를 함께 넣을 수도 있어요 (선택). 하루 3통까지 · 하루 첫 편지는 ${CUR} +5 · 3통 보내면 숨은 칭호 「비밀 산타」.</p>
      <p class="xe-mut">${online()?(santaLeft!=null?`오늘 ${santaLeft}통 더 보낼 수 있어요`:'오늘 보낸 편지를 확인하는 중…'):'로그인하면 보낼 수 있어요'}</p>
      <button class="btn solid xe-big" data-xe="santa" ${active()&&online()&&santaLeft!==0?'':'disabled'}>편지 쓰기</button></div>
      <p class="xe-mut">다른 비밀 산타가 보낸 편지는 내 우편함에 「비밀 산타의 선물」로 도착해요.</p></div>`;
  return '';
}
function render(){
  let el=$('#hwXmEv');
  if(!V.open){ if(el){ el.hidden=true; el.innerHTML='' } return }
  if(!el){ el=document.createElement('div'); el.id='hwXmEv'; el.className='xe'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','xeH'); document.body.appendChild(el) }
  el.hidden=false;
  el.innerHTML=`<div class="xe-card"><div class="xe-hd"><div><small>2026 · HELLO WORLD · ${active()?`종료까지 ${left()}`:'이벤트 종료'}</small><h2 id="xeH">Merry Christmas</h2><p>성야의 오르비스-7 — 12월 31일까지</p></div>
      <div class="xe-cur">${FLAKE}<b>${fmt(have())}</b><small>${CUR}</small></div><button class="xe-x" data-xe="close" aria-label="닫기">✕</button></div>
    <div class="xe-tabs" role="tablist">${TABS.map(([k,l])=>`<button role="tab" aria-selected="${k===V.tab}" data-xetab="${k}">${l}${k==='home'&&!rec().ci[kday()]&&active()?' <i class="xe-dot"></i>':''}</button>`).join('')}</div>
    <div class="xe-body">${body()}</div></div>`;
}
function open(tab){ V.open=true; if(tab) V.tab=tab; render(); if(V.tab==='santa'||santaLeft==null) santaCount() }
function close(){ V.open=false; render() }
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-xe],[data-xetab],[data-xebuy],[data-xmev]'); if(!t) return;
  const d=t.dataset;
  if('xmev' in d){ open(); return }
  if(d.xetab){ V.tab=d.xetab; render(); if(V.tab==='santa') santaCount(); return }
  if(d.xebuy) return buy(d.xebuy);
  if(d.xe==='close') return close();
  if(d.xe==='ci') return checkIn();
  if(d.xe==='boss') return goBoss();
  if(d.xe==='santa') return santaWin();
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&V.open&&!(window.HW_INVPICK&&window.HW_INVPICK.open)) close() });

/* ---------------- 입구: 헤더 버튼 · 로비 카드 ---------------- */
const ICON='<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2L13.2 4.6 16 5 14 7 14.5 9.8 12 8.5 9.5 9.8 10 7 8 5 10.8 4.6Z" fill="currentColor"/><path d="M12 9L6.5 15H9L5 20H19L15 15H17.5Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 20V22.5H13V20" stroke="currentColor" stroke-width="1.6"/></svg>';
function mount(){
  if(!active()) return;
  document.querySelectorAll('.hdr').forEach(h=>{ if(h.querySelector('[data-xmev]')) return; const help=h.querySelector('[data-hwhelp]'); if(!help) return;
    help.insertAdjacentHTML('beforebegin',`<button class="icon-btn xe-hbtn" data-xmev aria-label="크리스마스 이벤트" title="크리스마스 이벤트">${ICON}${rec().ci[kday()]?'':'<span class="badge">!</span>'}</button>`) });
  const lb=$('#lobby .lb-right'); if(lb&&!lb.querySelector('.xe-lobby')) lb.insertAdjacentHTML('beforeend',`<button class="xe-lobby" data-xmev><small>CHRISTMAS EVENT · ~12.31</small><b>Merry Christmas</b><span>출석 · 크리스마스 상점 · 보스 · 비밀 산타</span></button>`);
  document.querySelectorAll('.xe-hbtn .badge').forEach(b=>{ if(rec().ci[kday()]) b.remove() });
  const dr=$('#drawer'); if(dr&&!dr.querySelector('[data-xmev]')&&dr.childElementCount) dr.insertAdjacentHTML('beforeend','<button data-xmev>크리스마스 이벤트</button>');
}
let mq=false; new MutationObserver(()=>{ if(mq) return; mq=true; requestAnimationFrame(()=>{ mq=false; mount() }) }).observe(document.body,{childList:true,subtree:true});
mount();
/* 이벤트 기간 첫 접속 때 하루 한 번 창을 띄워 출석을 알림 (로그인 화면 · 튜토리얼 중엔 띄우지 않음) */
(function pop(n){ setTimeout(()=>{ try{ if(!active()||rec().ci[kday()]) return; const k='hw-xmev26-pop-'+kday(); if(localStorage.getItem(k)) return;
  const busy=document.body.dataset.screen!=='lobby'||document.querySelector('#hwGate:not([hidden]),#hwTut:not([hidden]),.hw-loot:not([hidden]),#hwInvPick:not([hidden])')||(window.HW_INVPICK&&window.HW_INVPICK.open)||!(HW&&HW.user);
  if(busy){ if(n<40) pop(n+1); return }      /* 로비에 있을 때만 (전투 · 다른 창이 떠 있으면 기다림) */
  localStorage.setItem(k,'1'); open('home') }catch(e){} },n?3000:4000) })(0);

window.HW_XMEV={open,close,active,shop:SHOP,get currency(){ return have() }};
})();
