/* =====================================================
   HELLO WORLD — 거래 (서버 연결)
   ① 거래소: Supabase hw_market — 등록하면 물건은 가방에서 빠져 보관, 다른 시드가 사면 판매 대금(수수료 5% 제외)이
      판매자 우편함으로 도착 · 등록 취소하면 물건이 돌아옴 · 목록은 실시간
   ② 1:1 거래: Supabase Realtime 채널 hw-trade — 접속 중인 시드에게 신청 → 상대가 수락하면 거래 창
      양쪽 제안(아이템 8칸 + 글라디) → 양쪽 「잠금」 → 양쪽 「확정」하면 동시에 교환. 제안이 바뀌면 잠금이 풀림
   ※ 가방·글라디는 각자의 브라우저 저장이므로, 교환 반영도 각자의 화면에서 이루어짐
   의존: js/game.js(HW_API) · js/hw-core.js(HW) · js/community.js(HW_PEOPLE)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const me=()=>HW.user&&HW.user.id;
const say=m=>API.toast(m);
const inv=()=>API.getState().inv||{};
const gold=()=>API.getState().gold||0;
const FEE=API.trFee||.05;
const MSG={login:'로그인한 계정에서 쓸 수 있어요',bad:'거래할 수 없는 아이템이에요',price:'가격을 확인해 주세요 (총액 100,000 글라디까지)',limit:'판매 등록은 20건까지예요',slow:'조금 뒤에 다시 등록해 주세요',gone:'이미 팔렸거나 취소된 물품이에요',self:'내 물품은 살 수 없어요'};
const CATS=['전체','장비','소모품','요리','재료','도구'];
const QL=n=>window.HW_QUAL?window.HW_QUAL.label(n):esc(n);
const card=(n,q)=>`<div class="ph"><span>IT</span></div><b>${QL(n)}</b>${q>1?`<em>${q}</em>`:''}`;
async function rpc(n,a){ const {data,error}=await HW.sb.rpc(n,a); if(error) throw error; return data }

/* =============== ① 거래소 =============== */
const M={list:null,mine:[],ready:false,broken:false,cat:'전체',sell:null,busy:false,ch:null};
async function loadMarket(){
  if(!online()) return;
  try{
    const [a,b]=await Promise.all([
      HW.sb.from('hw_market').select('id,seller,seller_nick,item,qty,price,status,created_at').eq('status','open').order('id',{ascending:false}).limit(200),
      HW.sb.from('hw_market').select('id,seller,item,qty,price,status,buyer_nick,done_at').eq('seller',me()).order('id',{ascending:false}).limit(40)]);
    if(a.error) throw a.error; if(b.error) throw b.error;
    M.list=(a.data||[]).filter(r=>r.status==='open'); M.mine=b.data||[]; M.ready=true; M.broken=false;
    const n=API.marketLocalRefund(); if(n) say(`예전에 등록해 둔 판매 물품 ${n}건을 가방으로 돌려드렸어요`);
  }catch(e){ M.broken=true; console.warn('[HW] 거래소 서버 준비 안 됨 — setup.sql 최신 버전을 실행하세요',e) }
  liveMarket(); API.renderTrade();
}
function liveMarket(){
  if(M.ch||!online()||M.broken) return;
  try{ M.ch=HW.sb.channel('hw-market-'+me()).on('postgres_changes',{event:'*',schema:'public',table:'hw_market'},p=>{
      const r=p.new||{}; if(p.eventType==='UPDATE'&&r.seller===me()&&r.status==='sold'){ say(`거래소에 올린 ${r.item} ×${r.qty}이(가) 팔렸어요 — 판매 대금이 우편함에 도착했어요`); window.SFX&&window.SFX('coin'); API.trLog(`거래소 판매 · ${r.item} ×${r.qty} · ${fmt(Math.floor(r.price*r.qty*(1-FEE)))} 글라디 (우편함)`) }
      clearTimeout(M.t); M.t=setTimeout(loadMarket,250) }).subscribe() }catch(e){}
}
function renderMarket(){
  const pane=$('#trPane'); if(!pane) return;
  if(!M.ready){ pane.innerHTML='<p class="mono">거래소 불러오는 중…</p>'; if(!M.busy){ M.busy=true; loadMarket().finally(()=>M.busy=false) } return }
  const L=(M.list||[]).filter(m=>(M.cat==='전체'||API.itemInfo(m.item).cat===M.cat)&&(!M.q||m.item.includes(M.q)||String(m.seller_nick||'').includes(M.q)));
  const own=Object.entries(inv()).filter(([n,v])=>v>0&&n!=='글라디'&&!API.itemInfo(n).bound);
  if(!M.sell||!(inv()[M.sell]>0)) M.sell=own[0]?own[0][0]:null;
  const open=M.mine.filter(m=>m.status==='open'), done=M.mine.filter(m=>m.status==='sold').slice(0,5);
  const base=M.sell?Math.max(1,Math.round((API.itemInfo(M.sell).price||10)*1.2)):10;
  pane.innerHTML=`<div class="mk-wrap"><div>
    <div class="iv-tool"><div class="seg" role="group" aria-label="분류">${CATS.map(c=>`<button data-tncat="${c}" aria-pressed="${c===M.cat}">${c}</button>`).join('')}</div><input class="tn-q" type="search" data-tnq value="${esc(M.q||'')}" placeholder="아이템·판매자 검색" aria-label="거래소 검색"><span class="mono grow">${L.length}건 등록됨 · 실시간</span><button class="btn sm ghost" data-tnreload>새로고침</button></div>
    <div class="mk-list">${L.length?L.map(m=>{ const mine=m.seller===me(), tot=m.price*m.qty, poor=gold()<tot;
      return `<div class="mk-row"><div class="mk-it">${card(m.item,m.qty)}</div>
      <div><b>${QL(m.item)}${m.qty>1?` ×${m.qty}`:''}</b><small>${esc(API.itemInfo(m.item).cat||'재료')} · 판매자 <button class="hw-chat-who" data-plprof="${esc(m.seller)}">${esc(m.seller_nick||'시드')}</button>${mine?' (나)':''}</small></div>
      <div class="mk-p"><span class="coin"></span>${fmt(tot)}<small>${m.qty>1?`개당 ${fmt(m.price)}`:''}</small></div>
      ${mine?`<button class="btn sm ghost" data-tncancel="${m.id}">등록 취소</button>`:`<button class="btn sm solid" data-tnbuy="${m.id}" ${poor?'disabled':''}>${poor?'글라디 부족':'구매'}</button>`}</div>` }).join(''):'<span class="mono">해당 분류에 등록된 물품이 없어요. 첫 판매자가 되어 보세요!</span>'}</div></div>
    <aside class="mk-sell">
      <div class="eyebrow">판매 등록</div>
      ${own.length&&window.HW_INVPICK?`<button class="btn solid mk-pickbtn" data-tnsellwin>＋ 가방에서 골라 판매 등록</button><p class="mono" style="color:var(--mid);margin:6px 0 0">작은 가방 창이 열려요. 창은 직접 닫기 전까지 그대로 있어요.</p>`:own.length?`<label class="mono" for="tnItem">아이템</label><select id="tnItem">${own.map(([n,v])=>`<option value="${esc(n)}" ${n===M.sell?'selected':''}>${esc(n)} (보유 ${v})</option>`).join('')}</select>
      <div class="mk-f"><div><label class="mono" for="tnQty">수량</label><input id="tnQty" type="number" min="1" max="${Math.min(999,inv()[M.sell]||1)}" value="1"></div>
      <div><label class="mono" for="tnPrice">개당 가격</label><input id="tnPrice" type="number" min="1" max="100000" value="${base}"></div></div>
      <div class="mono" id="tnCalc"></div><button class="btn solid" data-tnreg>등록하기</button>`:'<span class="mono">판매할 아이템이 없어요</span>'}
      <p class="lg-note mono">등록한 물품은 거래소에 보관돼요. 다른 시드가 사면 판매 대금(수수료 ${Math.round(FEE*100)}% 제외)이 우편함으로 와요.</p>
      <div class="eyebrow" style="margin-top:10px">내 판매 목록 · ${open.length}</div>
      ${open.length?open.map(m=>`<div class="mk-mine"><b>${QL(m.item)} ×${m.qty}</b><small>${fmt(m.price*m.qty)} 글라디 · 판매 대기</small><button class="btn sm ghost" data-tncancel="${m.id}">취소</button></div>`).join(''):'<span class="mono" style="color:var(--mid)">등록한 물품이 없어요</span>'}
      ${done.length?`<div class="eyebrow" style="margin-top:10px">최근 판매됨</div>${done.map(m=>`<div class="mk-mine"><b>${QL(m.item)} ×${m.qty}</b><small>${fmt(Math.floor(m.price*m.qty*(1-FEE)))} 글라디 · ${esc(m.buyer_nick||'시드')}님이 구매</small></div>`).join('')}`:''}
    </aside></div>`;
  calc();
}
function calc(){ const q=+($('#tnQty')||{}).value||0, p=+($('#tnPrice')||{}).value||0, el=$('#tnCalc'); if(el) el.textContent=`판매되면: ${fmt(Math.floor(q*p*(1-FEE)))} 글라디 (수수료 ${fmt(Math.ceil(q*p*FEE))})` }
async function registerItem(n,q,p){
  if(!(q>=1&&q<=(inv()[n]||0))) return {ok:false,msg:'수량을 확인해 주세요'};
  if(!(p>=1)||p*q>100000) return {ok:false,msg:MSG.price};
  API.addItems({[n]:-q});                                     /* 먼저 보관 — 실패하면 돌려줌 */
  try{ const r=await rpc('hw_market_list',{p_item:n,p_qty:q,p_price:p});
    if(!r||!r.ok){ API.addItems({[n]:q}); return {ok:false,msg:MSG[r&&r.reason]||'등록할 수 없어요'} }
    API.trLog(`거래소 등록 · ${n} ×${q} · 개당 ${fmt(p)} 글라디`); HW.savePlayer&&HW.savePlayer(); loadMarket();
    return {ok:true,msg:`${n} ×${q} 판매 등록 완료 — 물건은 거래소에 보관돼요`} }
  catch(e){ API.addItems({[n]:q}); return {ok:false,msg:'실패: '+(e.message||e)} }
}
function sellWin(){ window.HW_INVPICK&&window.HW_INVPICK.sell({title:'거래소 판매 등록',sub:'MARKET · 내 가방',fee:FEE,againLabel:'하나 더 등록',note:'총액 100,000 글라디까지 · 20건까지',onSell:registerItem}) }
async function register(){
  const n=$('#tnItem').value, q=Math.floor(+$('#tnQty').value), p=Math.floor(+$('#tnPrice').value);
  if(!(q>=1&&q<=(inv()[n]||0))) return say('수량을 확인해 주세요');
  if(!(p>=1)||p*q>100000) return say(MSG.price);
  const btn=$('[data-tnreg]'); if(btn) btn.disabled=true;
  API.addItems({[n]:-q});                                     /* 먼저 보관 — 실패하면 돌려줌 */
  try{ const r=await rpc('hw_market_list',{p_item:n,p_qty:q,p_price:p});
    if(!r||!r.ok){ API.addItems({[n]:q}); say(MSG[r&&r.reason]||'등록할 수 없어요') }
    else { say('판매 등록 완료 — 물건은 거래소에 보관돼요'); API.trLog(`거래소 등록 · ${n} ×${q} · 개당 ${fmt(p)} 글라디`); HW.savePlayer&&HW.savePlayer() } }
  catch(e){ API.addItems({[n]:q}); say('실패: '+(e.message||e)) }
  await loadMarket();
}
async function cancel(id){
  try{ const r=await rpc('hw_market_cancel',{p_id:id}); if(!r||!r.ok) say(MSG[r&&r.reason]||'취소할 수 없어요');
    else { API.addItems({[r.item]:r.qty}); say('등록을 취소했어요 — 물건이 돌아왔어요'); API.trLog(`거래소 등록 취소 · ${r.item} ×${r.qty}`) } }
  catch(e){ say('실패: '+(e.message||e)) }
  loadMarket();
}
function buy(id){
  const m=(M.list||[]).find(x=>x.id===id); if(!m) return; const tot=m.price*m.qty;
  API.ask(`${m.seller_nick||'시드'}님의 「${m.item} ×${m.qty}」을(를) ${fmt(tot)} 글라디에 삽니다.`,async()=>{
    if(gold()<tot) return say('글라디가 부족해요');
    try{ const r=await rpc('hw_market_buy',{p_id:id});
      if(!r||!r.ok){ say(MSG[r&&r.reason]||'살 수 없어요'); return loadMarket() }
      API.addGold(-r.total); API.addItems({[r.item]:r.qty}); window.SFX&&window.SFX('coin');
      API.trLog(`거래소 구매 · ${r.item} ×${r.qty} · −${fmt(r.total)} 글라디 (${m.seller_nick||'시드'})`); say('구매 완료 — 가방에 넣었어요') }
    catch(e){ say('실패: '+(e.message||e)) }
    loadMarket();
  },'MARKET');
}

/* =============== ② 1:1 거래 =============== */
const T={ch:null,joined:false,s:null,pick:null};
/* s: {sid, with, nick, state:'pending'|'incoming'|'open', mine, myGold, theirs, theirGold, lockMe, lockThem, confMe, confThem} */
function chan(){
  if(T.ch||!online()) return;
  T.ch=HW.sb.channel('hw-trade',{config:{broadcast:{self:false}}});
  ['invite','accept','decline','offer','lock','confirm','cancel'].forEach(ev=>T.ch.on('broadcast',{event:ev},({payload:p})=>{ if(p&&p.to===me()) onMsg(ev,p) }));
  T.ch.subscribe(st=>{ if(st==='SUBSCRIBED') T.joined=true });
}
function send(ev,to,extra){ if(!T.ch) return; try{ T.ch.send({type:'broadcast',event:ev,payload:{...extra,to,from:me(),sid:T.s&&T.s.sid}}) }catch(e){} }
const myNick=()=>{ const s=API.getState(); return s.name||API.name||'시드' };
const fresh=(uid,nick,sid,state)=>({sid,with:uid,nick,state,mine:{},myGold:0,theirs:{},theirGold:0,lockMe:false,lockThem:false,confMe:false,confThem:false});
const sig=s=>{ const a={i:s.mine,g:s.myGold}, b={i:s.theirs,g:s.theirGold}; const [x,y]=me()<s.with?[a,b]:[b,a]; return JSON.stringify([x,y]) };

function request(uid,nick){
  if(!T.joined) return say('거래 서버에 연결하는 중이에요. 잠시 후 다시 시도해 주세요');
  if(T.s&&T.s.state==='open') return say('이미 거래 중이에요');
  if(!HW.isOnline(uid)) return say(`${nick}님은 지금 접속 중이 아니에요`);
  T.s=fresh(uid,nick,me()+'-'+Date.now(),'pending');
  send('invite',uid,{nick:myNick()}); say(`${nick}님에게 거래를 신청했어요`); render();
}
function onMsg(ev,p){
  const s=T.s;
  if(ev==='invite'){
    if(s&&(s.state==='open'||s.state==='pending')){ T.ch.send({type:'broadcast',event:'decline',payload:{to:p.from,from:me(),sid:p.sid,busy:true}}); return }
    T.s=fresh(p.from,p.nick||'시드',p.sid,'incoming'); popup(); return;
  }
  if(!s||p.sid!==s.sid||p.from!==s.with) return;
  if(ev==='accept'&&s.state==='pending'){ s.state='open'; say(`${s.nick}님이 거래를 수락했어요`); openWin(); return }
  if(ev==='decline'){ T.s=null; say(p.busy?`${s.nick}님은 다른 거래 중이에요`:`${s.nick}님이 거래를 거절했어요`); render(); return }
  if(ev==='cancel'){ T.s=null; hidePopup(); say(p.why==='fail'?`${s.nick}님 쪽에서 물건이 부족해 거래가 취소됐어요`:`${s.nick}님이 거래를 취소했어요`); render(); return }
  if(s.state!=='open') return;
  if(ev==='offer'){ s.theirs=p.items||{}; s.theirGold=Math.max(0,+p.gold||0); s.lockMe=s.lockThem=false; s.confMe=s.confThem=false; render(); return }
  if(ev==='lock'){ s.lockThem=!!p.v; if(!p.v){ s.confMe=s.confThem=false } render(); return }
  if(ev==='confirm'){ s.confThem=p.sig; if(s.confMe&&s.confThem===sig(s)) apply(); else render(); return }
}
function popup(){
  let el=$('#hwTrInv'); if(!el){ el=document.createElement('div'); el.id='hwTrInv'; el.className='hw-coinv'; el.setAttribute('role','alertdialog'); document.body.appendChild(el) }
  el.hidden=false; el.innerHTML=`<small class="mono">TRADE REQUEST</small><b>${esc(T.s.nick)}</b><p>님이 1:1 거래를 신청했어요</p><div class="hw-coinv-acts"><button class="btn solid" data-tnacc="1">수락</button><button class="btn ghost" data-tnacc="0">거절</button></div>`;
  window.SFX&&window.SFX('msg');
}
function hidePopup(){ const el=$('#hwTrInv'); if(el) el.hidden=true }
function answer(ok){
  const s=T.s; hidePopup(); if(!s||s.state!=='incoming') return;
  if(!ok){ send('decline',s.with,{}); T.s=null; return }
  if(HW.isOnline&&!HW.isOnline(s.with)){ T.s=null; say(`${s.nick}님이 접속을 끊어서 거래를 시작할 수 없어요`); return }
  s.state='open'; send('accept',s.with,{}); openWin();
}
function openWin(){ API.closeAll&&API.closeAll(); API.go('trade'); setTimeout(()=>{ const b=document.querySelector('[data-trtab="direct"]'); if(b) b.click(); else render() },30) }
function pushOffer(){ const s=T.s; s.lockMe=s.lockThem=false; s.confMe=s.confThem=false; send('offer',s.with,{items:s.mine,gold:s.myGold}); render() }
function lock(){ const s=T.s; if(!s||s.state!=='open') return; s.lockMe=!s.lockMe; if(!s.lockMe) s.confMe=s.confThem=false; send('lock',s.with,{v:s.lockMe}); render() }
function check(){ const s=T.s, I=inv(); for(const [n,q] of Object.entries(s.mine)) if((I[n]||0)<q) return `${n}이(가) 부족해요`; if(gold()<s.myGold) return '글라디가 부족해요'; return '' }
function confirmT(){
  const s=T.s; if(!s||!(s.lockMe&&s.lockThem)) return;
  const bad=check(); if(bad){ say(bad); send('cancel',s.with,{why:'fail'}); T.s=null; return render() }
  s.confMe=sig(s); send('confirm',s.with,{sig:s.confMe});
  if(s.confThem===s.confMe) apply(); else { say(`${s.nick}님의 확정을 기다리는 중…`); render() }
}
function apply(){
  const s=T.s; if(!s) return;
  const bad=check(); if(bad){ say(bad); send('cancel',s.with,{why:'fail'}); T.s=null; return render() }
  const d={}; Object.entries(s.mine).forEach(([n,q])=>d[n]=(d[n]||0)-q); Object.entries(s.theirs).forEach(([n,q])=>d[n]=(d[n]||0)+q);
  API.addItems(d); API.addGold(s.theirGold-s.myGold);
  const give=Object.entries(s.mine).map(([n,q])=>`${n} ×${q}`).concat(s.myGold?[`${fmt(s.myGold)} 글라디`]:[]).join(', ')||'없음';
  const get=Object.entries(s.theirs).map(([n,q])=>`${n} ×${q}`).concat(s.theirGold?[`${fmt(s.theirGold)} 글라디`]:[]).join(', ')||'없음';
  API.trLog(`1:1 거래 · ${s.nick} · 보냄: ${give} / 받음: ${get}`); window.SFX&&window.SFX('coin');
  say(`${s.nick}님과 거래 완료!`); T.s=null; HW.savePlayer&&HW.savePlayer();
  const b=document.querySelector('[data-trtab="log"]'); if(b) b.click(); else render();
}
function cancelT(){ const s=T.s; if(!s) return; send('cancel',s.with,{}); T.s=null; say('거래를 취소했어요'); render() }

function renderDirect(){
  const pane=$('#trPane'); if(!pane) return; const s=T.s;
  if(!s||s.state!=='open'){
    const PP=window.HW_PEOPLE; const list=PP?PP.find('').filter(p=>p.on&&p.user_id!==me()):[];
    const F=window.HW_FRIENDS?new Set(window.HW_FRIENDS.list().map(f=>f.uid)):new Set();
    list.sort((a,b)=>(F.has(b.user_id)-F.has(a.user_id)));
    if(T.pick&&!list.some(p=>p.user_id===T.pick)) T.pick=null;
    const pick=list.find(p=>p.user_id===T.pick);
    pane.innerHTML=`<div class="dt-pick"><div class="eyebrow">거래할 시드 선택 · 접속 중 ${list.length}명</div>
      <div class="dt-people">${list.length?list.map(p=>`<button class="pr" data-tnpick="${esc(p.user_id)}" aria-pressed="${p.user_id===T.pick}"><div class="ph"><span>${esc((p.nick||'시')[0])}</span></div><div><b>${p.title?`<span class="hw-title">${esc(p.title)}</span>`:''}${esc(p.nick||'시드')}</b><small>${F.has(p.user_id)?'친구 · ':''}접속 중</small></div></button>`).join(''):`<span class="mono">${PP&&PP.loading()?'불러오는 중…':'지금 접속 중인 다른 시드가 없어요'}</span>`}</div>
      <div class="rl-acts"><button class="btn solid" data-tnreq ${!pick||(s&&s.state==='pending')?'disabled':''}>${s&&s.state==='pending'?`${esc(s.nick)}님의 응답 기다리는 중…`:pick?`${esc(pick.nick||'시드')}님에게 거래 신청`:'시드를 고르세요'}</button>
      ${s&&s.state==='pending'?'<button class="btn ghost" data-tncx>신청 취소</button>':''}
      <span class="mono" style="color:var(--mid)">상대가 수락하면 거래 창이 열려요. 양쪽 모두 잠금한 뒤 확정해야 교환돼요.</span></div></div>`;
    if(PP&&PP.reload&&Date.now()-(T.lastReload||0)>15000){ T.lastReload=Date.now(); PP.reload(); setTimeout(()=>{ if(on()&&(!T.s||T.s.state!=='open')) render() },900) }
    return;
  }
  const I=inv(), own=Object.entries(I).filter(([n,v])=>v-(s.mine[n]||0)>0&&n!=='글라디'&&!API.itemInfo(n).bound);
  const offer=(o,mine)=>`${Object.entries(o).map(([n,q])=>`<button class="of" ${mine?`data-tnrm="${esc(n)}"`:'disabled'}>${card(n,q)}</button>`).join('')}${Array.from({length:Math.max(0,8-Object.keys(o).length)},()=>'<span class="of void"></span>').join('')}`;
  const both=s.lockMe&&s.lockThem;
  pane.innerHTML=`<div class="dt-win">
    <div class="dt-side ${s.lockMe?'locked':''}"><div class="dt-h"><b>${esc(myNick())} (나)</b><span class="tag ${s.lockMe?'inv':'dash'}">${s.confMe?'확정':s.lockMe?'잠금':'편집 중'}</span></div>
      <div class="dt-offer">${offer(s.mine,true)}</div>
      <label class="dt-gold"><span class="coin"></span><input id="tnGold" type="number" min="0" max="${Math.min(100000,gold())}" value="${s.myGold}" ${s.lockMe?'disabled':''} aria-label="제안할 글라디"> 글라디</label></div>
    <div class="dt-mid"><svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M4 8H18L14 4M20 16H6L10 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="mono">${s.confThem&&!s.confMe?'상대가 확정했어요':both?'양쪽 잠금 완료':'잠금 대기'}</span></div>
    <div class="dt-side them ${s.lockThem?'locked':''}"><div class="dt-h"><b>${esc(s.nick)}</b><span class="tag ${s.lockThem?'inv':'dash'}">${s.confThem?'확정':s.lockThem?'잠금':'편집 중'}</span></div>
      <div class="dt-offer">${offer(s.theirs,false)}</div>
      <div class="dt-gold"><span class="coin"></span><b>${fmt(s.theirGold)}</b> 글라디</div></div>
    <div class="dt-inv"><div class="eyebrow">내 가방 — 눌러서 제안에 올리기 (제안 칸을 누르면 내리기)</div>
      <div class="iv-grid">${own.map(([n,v])=>`<button class="iv" data-tnadd="${esc(n)}" ${s.lockMe?'disabled':''}>${card(n,v-(s.mine[n]||0))}</button>`).join('')||'<span class="mono">올릴 아이템이 없어요</span>'}</div></div>
    <div class="dt-acts"><button class="btn ghost" data-tncx>거래 취소</button><button class="btn" data-tnlock ${s.confMe?'disabled':''}>${s.lockMe?'잠금 해제':'잠금'}</button>
      <button class="btn solid" data-tnok ${both&&!s.confMe?'':'disabled'}>${s.confMe?'상대 확정 대기…':'거래 확정'}</button></div></div>`;
}
function render(){ if(!$('#trade')||!$('#trade').classList.contains('on')) return; const sel=document.querySelector('#trTabs [aria-selected="true"]'); const tab=sel&&sel.dataset.trtab; if(tab==='market') renderMarket(); else if(tab==='direct') renderDirect() }

document.addEventListener('click',e=>{
  if(HW.editMode||!on()) return;
  const t=e.target.closest('[data-tncat],[data-tnreload],[data-tnbuy],[data-tncancel],[data-tnreg],[data-tnsellwin],[data-tnpick],[data-tnreq],[data-tncx],[data-tnadd],[data-tnrm],[data-tnlock],[data-tnok],[data-tnacc]'); if(!t) return;
  const d=t.dataset;
  if(d.tnacc!=null) return answer(d.tnacc==='1');
  if(d.tncat){ M.cat=d.tncat; return renderMarket() }
  if('tnreload' in d) return loadMarket();
  if(d.tnbuy) return buy(+d.tnbuy);
  if(d.tncancel) return cancel(+d.tncancel);
  if('tnreg' in d) return register();
  if('tnsellwin' in d) return sellWin();
  if(d.tnpick){ T.pick=d.tnpick; return renderDirect() }
  if('tnreq' in d){ const p=window.HW_PEOPLE&&window.HW_PEOPLE.find('').find(x=>x.user_id===T.pick); if(p) request(p.user_id,p.nick||'시드'); return }
  if('tncx' in d){ if(T.s&&T.s.state==='pending'){ send('cancel',T.s.with,{}); T.s=null; render() } else cancelT(); return }
  const s=T.s; if(!s||s.state!=='open') return;
  if(d.tnadd){ const n=d.tnadd; if((inv()[n]||0)-(s.mine[n]||0)<=0) return; if(!s.mine[n]&&Object.keys(s.mine).length>=8) return say('제안 칸은 8칸까지예요'); s.mine[n]=(s.mine[n]||0)+1; return pushOffer() }
  if(d.tnrm){ if(s.lockMe) return; s.mine[d.tnrm]--; if(s.mine[d.tnrm]<=0) delete s.mine[d.tnrm]; return pushOffer() }
  if('tnlock' in d) return lock();
  if('tnok' in d) return confirmT();
});
document.addEventListener('change',e=>{
  if(!on()) return;
  if(e.target.id==='tnItem'){ M.sell=e.target.value; renderMarket() }
  if(e.target.id==='tnGold'&&T.s&&T.s.state==='open'){ T.s.myGold=Math.max(0,Math.min(gold(),100000,Math.floor(+e.target.value||0))); pushOffer() }
});
document.addEventListener('input',e=>{ if(e.target.id==='tnQty'||e.target.id==='tnPrice') calc(); if(e.target.matches&&e.target.matches('[data-tnq]')){ M.q=e.target.value.trim(); const pos=e.target.selectionStart; renderMarket(); const n=document.querySelector('[data-tnq]'); if(n){ n.focus(); try{n.setSelectionRange(pos,pos)}catch(_){} } } });
if(HW.on){
  HW.on('presence',()=>{ const s=T.s; if(s&&s.state!=='incoming'&&HW.presence&&!HW.isOnline(s.with)){ T.s=null; hidePopup(); say(`${s.nick}님의 접속이 끊겨 거래가 취소됐어요`); render() } else if($('#trade')&&$('#trade').classList.contains('on')&&!s) render() });
  HW.on('playerLoaded',()=>{ if(!online()) return; setTimeout(()=>{ const n=API.marketLocalRefund(); if(n){ say(`서버 연결 전에 등록해 둔 판매 물품 ${n}건을 가방으로 돌려드렸어요 — 거래소에서 다시 등록해 주세요`); HW.savePlayer&&HW.savePlayer() } },800) });
  HW.on('screen',id=>{ if(id==='trade'&&on()&&!M.busy){ M.busy=true; loadMarket().finally(()=>M.busy=false) } });
}
const on=()=>online()&&M.ready&&!M.broken;
window.HW_TRADENET={on,renderMarket,renderDirect,request,reload:loadMarket,get session(){return T.s}};
if(online()){ loadMarket(); chan() }
})();
