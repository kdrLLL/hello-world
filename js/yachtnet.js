/* =====================================================
   HELLO WORLD — 요트 다이스 「같이 하기」 (Supabase Realtime 채널 hw-yacht)
   · 방 만들기: 방장의 화면이 3초마다 방 정보를 알려 목록에 표시 (방장이 나가거나 접속이 끊기면 방이 사라짐)
   · 참가 · 준비 · 방 채팅 · 내보내기 · 비공개 방(친구만 입장)
   · 방장이 「게임 시작」 → 모두 같은 순서로 차례가 돌아감
   · 내 차례: 굴리기(최대 3번) · 주사위 고정 · 점수 칸 고르기 → 모든 참가자 화면에 똑같이 반영
   · 12라운드 후 순위대로 보상 (1위 300 · 2위 150 · 3위 80 · 4위 40, 인원 많으면 1위 보너스)
   · 차례인 사람의 접속이 끊기면 그 사람은 게임에서 빠지고 다음 사람으로 넘어감
   의존: js/game.js(HW_API.yt · addGold · mgBest) · js/hw-core.js(HW) · js/friends.js(HW_FRIENDS)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API, HW=window.HW;
if(!API||!HW||!API.yt) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');
const pad=n=>String(n).padStart(2,'0');
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const me=()=>HW.user&&HW.user.id;
const say=m=>API.toast(m);
const SFX=k=>window.SFX&&window.SFX(k);
const Y=API.yt;
const myNick=()=>{ const s=API.getState(); return s.name||API.name||'시드' };

const N={ch:null,joined:false,rooms:{},room:null,g:null,max:4,lock:false,annT:0};
/* room: {rid, n, max, lock, host, players:[{uid,nick,ready}], state:'wait'|'play'|'end', chat:[]} — 방장 화면이 기준 */
const isHost=()=>N.room&&N.room.host===me();
function send(ev,p){ if(!N.ch) return; try{ N.ch.send({type:'broadcast',event:ev,payload:{...p,from:me()}}) }catch(e){} }
function chan(){
  if(N.ch||!online()) return;
  N.ch=HW.sb.channel('hw-yacht',{config:{broadcast:{self:false}}});
  ['hello','room','close','join','leave','ready','roomstate','say','start','roll','hold','pick'].forEach(ev=>N.ch.on('broadcast',{event:ev},({payload:p})=>onMsg(ev,p||{})));
  N.ch.subscribe(st=>{ if(st==='SUBSCRIBED'){ N.joined=true; send('hello',{}); rerender() } });
  clearInterval(N.annT); N.annT=setInterval(()=>{ announce(); prune() },3000);
}
function publicRoom(r){ return {rid:r.rid,n:r.n,max:r.max,lock:r.lock,host:r.host,players:r.players.map(p=>({uid:p.uid,nick:p.nick,ready:!!p.ready})),state:r.state} }
function announce(){ if(isHost()) send('room',{room:publicRoom(N.room)}) }
function prune(){ const now=Date.now(); let ch=false; Object.values(N.rooms).forEach(r=>{ if(now-r.seen>9000){ delete N.rooms[r.rid]; ch=true } }); if(ch&&!N.room) rerender() }
function sync(){ if(!isHost()) return; send('roomstate',{rid:N.room.rid,room:publicRoom(N.room)}); announce(); rerender() }
function addChat(w,t){ if(!N.room) return; N.room.chat.push({w,t}); if(N.room.chat.length>50) N.room.chat.shift() }

function onMsg(ev,p){
  const R=N.room;
  if(ev==='hello'){ announce(); return }
  if(ev==='room'){ if(p.room&&p.room.host===p.from){ N.rooms[p.room.rid]={...p.room,seen:Date.now()}; if(!N.room) rerender() } return }
  if(ev==='close'){ delete N.rooms[p.rid]; if(R&&R.rid===p.rid&&!isHost()){ N.room=null; N.g=null; say('방장이 방을 닫았어요') } rerender(); return }
  if(!R||p.rid!==R.rid) return;
  /* --- 방장만 처리 --- */
  if(isHost()){
    if(ev==='join'){
      if(R.players.some(x=>x.uid===p.from)) return sync();
      const F=window.HW_FRIENDS; const friend=F&&F.rel&&F.rel(p.from)==='friend';
      if(R.state!=='wait'||R.players.length>=R.max||(R.lock&&!friend)){ send('roomstate',{rid:R.rid,room:publicRoom(R),deny:p.from}); return }
      R.players.push({uid:p.from,nick:p.nick||'시드',ready:false}); addChat('SYSTEM',`${p.nick||'시드'}님이 들어왔어요.`); return sync();
    }
    if(ev==='leave'){ dropPlayer(p.from,`${nickOf(p.from)}님이 나갔어요.`); return }
    if(ev==='ready'){ const x=R.players.find(q=>q.uid===p.from); if(x){ x.ready=!!p.v; sync() } return }
  }
  if(ev==='roomstate'&&p.from===R.host){
    if(p.deny===me()){ N.room=null; say(R.lock?'비공개 방이에요 — 방장의 친구만 들어갈 수 있어요':'들어갈 수 없는 방이에요 (꽉 찼거나 게임 중)'); return rerender() }
    if(!p.room.players.some(x=>x.uid===me())){ if(R.joined){ say('방에서 나왔어요') } N.room=null; N.g=null; return rerender() }
    const chat=R.chat; N.room={...p.room,chat,joined:true};
    if(p.room.state==='wait'&&N.g){ N.g=null; addChat('SYSTEM','대기실로 돌아왔어요.') }
    const G=N.g; if(G&&!G.over){ const ids=new Set(p.room.players.map(x=>x.uid)); [...G.players].forEach(x=>{ if(!ids.has(x.uid)){ const gi=G.players.indexOf(x), wasCur=gi===G.cur; G.players.splice(gi,1); if(gi<G.cur) G.cur--; if(G.cur>=G.players.length){ G.cur=0; G.round++ } if(G.players.length<2||G.round>12) endGame(); else if(wasCur) newTurn() } }) }
    return rerender();
  }
  if(ev==='say'){ addChat(nickOf(p.from),String(p.t||'').slice(0,80)); return rerender(true) }
  if(ev==='start'&&p.from===R.host){ startGame(p.order); return }
  const G=N.g; if(!G||G.over) return; const cur=G.players[G.cur]; if(!cur||cur.uid!==p.from) return;
  if(ev==='roll'){ G.dice=p.dice; G.rolls=p.rolls; G.hold=p.hold||G.hold; SFX('dice'); return rerender() }
  if(ev==='hold'){ G.hold=p.hold; return rerender() }
  if(ev==='pick'){ applyPick(p.k); return }
}
const nickOf=uid=>{ const R=N.room; const x=R&&R.players.find(p=>p.uid===uid); return x?x.nick:'시드' };
function dropPlayer(uid,msg){
  const R=N.room; if(!R) return; const i=R.players.findIndex(x=>x.uid===uid); if(i<0) return;
  R.players.splice(i,1); addChat('SYSTEM',msg);
  const G=N.g; if(G&&!G.over){ const gi=G.players.findIndex(x=>x.uid===uid); if(gi>=0){ const wasCur=gi===G.cur; G.players.splice(gi,1); if(gi<G.cur) G.cur--; if(G.cur>=G.players.length){ G.cur=0; G.round++ } if(G.players.length<2||G.round>12) endGame(); else if(wasCur) newTurn() } }
  sync();
}

/* ---- 방 만들기 · 참가 · 나가기 ---- */
function create(n,max,lock){
  if(!N.joined) return say('요트 서버에 연결하는 중이에요. 잠시 후 다시 시도해 주세요');
  N.room={rid:me().slice(0,8)+'-'+Date.now().toString(36),n:n||`${myNick()}의 요트 방`,max,lock,host:me(),players:[{uid:me(),nick:myNick(),ready:true}],state:'wait',chat:[{w:'SYSTEM',t:'방을 만들었어요. 다른 시드가 들어와 준비하면 시작할 수 있어요.'}],joined:true};
  N.g=null; sync();
}
function join(rid){
  const r=N.rooms[rid]; if(!r) return;
  N.room={...r,chat:[{w:'SYSTEM',t:`「${r.n}」 방에 들어가는 중…`}],joined:false};
  send('join',{rid,nick:myNick()}); rerender();
  setTimeout(()=>{ if(N.room&&N.room.rid===rid&&!N.room.joined){ N.room=null; say('방장이 응답하지 않아요'); rerender() } },6000);
}
function leave(){
  const R=N.room; if(!R) return;
  if(isHost()){ send('close',{rid:R.rid}) } else send('leave',{rid:R.rid});
  N.room=null; N.g=null; rerender();
}

/* ---- 게임 ---- */
function startGame(order){
  const R=N.room; R.state='play';
  const by=Object.fromEntries(R.players.map(p=>[p.uid,p]));
  N.g={players:order.filter(u=>by[u]).map(u=>({uid:u,nick:by[u].nick,sc:{}})),cur:0,round:1,dice:[1,1,1,1,1],hold:[0,0,0,0,0],rolls:0,rolling:false,last:null,over:false};
  addChat('SYSTEM',`게임 시작! 순서: ${N.g.players.map(p=>p.nick).join(' → ')}`); SFX('win'); rerender();
}
function hostStart(){
  const R=N.room; if(!isHost()||R.players.length<2||!R.players.every(p=>p.ready)) return;
  const order=R.players.map(p=>p.uid).sort(()=>Math.random()-.5);
  R.state='play'; sync(); send('start',{rid:R.rid,order}); startGame(order);
}
function newTurn(){ const G=N.g; G.rolls=0; G.hold=[0,0,0,0,0]; rerender() }
const myTurn=()=>{ const G=N.g; return G&&!G.over&&G.players[G.cur]&&G.players[G.cur].uid===me() };
function roll(){
  const G=N.g; if(!myTurn()||G.rolls>=3||G.rolling) return;
  G.rolling=true; G.rolls++; SFX('dice'); rerender();
  setTimeout(()=>{ if(!N.g) return; G.dice=G.dice.map((v,i)=>G.hold[i]?v:1+Math.floor(Math.random()*6)); G.rolling=false; send('roll',{rid:N.room.rid,dice:G.dice,rolls:G.rolls,hold:G.hold}); rerender() },450);
}
function hold(i){ const G=N.g; if(!myTurn()||!G.rolls||G.rolling) return; G.hold[i]^=1; send('hold',{rid:N.room.rid,hold:G.hold}); rerender() }
function pick(k){ const G=N.g; if(!myTurn()||!G.rolls||G.rolling||k in G.players[G.cur].sc) return; send('pick',{rid:N.room.rid,k}); applyPick(k) }
function applyPick(k){
  const G=N.g, p=G.players[G.cur]; if(k in p.sc) return;
  p.sc[k]=Y.score(k,G.dice); G.last={nick:p.nick,k,v:p.sc[k]}; SFX('pick');
  if(k==='yacht'&&p.sc[k]) addChat('SYSTEM',`${p.nick}님 요트!!!`);
  G.cur=(G.cur+1)%G.players.length; if(G.cur===0) G.round++;
  if(G.round>12) return endGame();
  newTurn();
}
function endGame(){
  const G=N.g; if(G.over) return; G.over=true; const R=N.room; if(R) R.state='end';
  G.rank=[...G.players].sort((a,b)=>Y.tot(b.sc)-Y.tot(a.sc));
  const my=G.rank.findIndex(p=>p.uid===me())+1, n=G.rank.length;
  const g=my?([0,300,150,80,40][my]||0)+(my===1?100*Math.max(0,n-2):0):0;
  G.reward=g; if(g) API.addGold(g); SFX(my===1?'win':'lose');
  const mine=G.players.find(p=>p.uid===me()); if(mine){ const B=API.mgBest(), sc=Y.tot(mine.sc); if(sc>(B.yacht||0)){ B.yacht=sc; API.mgSave() } }
  window.HW_ev&&window.HW_ev('yacht_multi',1,{rank:my});
  if(isHost()) sync(); rerender();
}
function rematch(){ const R=N.room; if(!isHost()) return; R.state='wait'; R.players.forEach(p=>p.ready=p.uid===me()); N.g=null; addChat('SYSTEM','대기실로 돌아왔어요.'); sync() }

/* ---- 그리기 ---- */
const pips=v=>[...Array(9).keys()].map(i=>`<i class="${Y.pips[v].includes(i)?'on':''}"></i>`).join('');
const chatHTML=()=>(N.room?N.room.chat:[]).map(m=>`<li class="${m.w===myNick()?'me':m.w==='SYSTEM'?'sys':''}">${m.w==='SYSTEM'?'':`<b>${esc(m.w)}</b>`}${esc(m.t)}</li>`).join('');
const chatBox=sm=>`<div class="yr-chatbox ${sm?'sm':''}">${sm?'':'<div class="eyebrow">방 채팅</div>'}<ul class="yr-chat" id="ynChat">${chatHTML()}</ul><form class="yr-say" data-ynsay autocomplete="off"><input name="t" maxlength="80" placeholder="메시지" aria-label="방 채팅"><button class="btn sm solid">전송</button></form></div>`;
function render(head){
  const box=$('#mgMain'); if(!box) return; N.head=head;
  if(!N.joined){ box.innerHTML=head+'<p class="mono" style="margin-top:14px">요트 서버에 연결하는 중…</p>'; return }
  const R=N.room;
  if(!R){
    const rooms=Object.values(N.rooms).sort((a,b)=>(a.state==='wait'?0:1)-(b.state==='wait'?0:1));
    box.innerHTML=head+`<div class="yr-lobby"><div class="yr-list"><div class="yr-lh"><span class="eyebrow">ROOMS · ${rooms.length}개 · 실시간</span><button class="btn sm ghost" data-ynrefresh>새로고침</button></div>
      ${rooms.length?rooms.map(r=>{ const full=r.players.length>=r.max, st=r.state!=='wait'?'게임 중':full?'꽉 참':r.lock?'친구만':'대기 중', can=r.state==='wait'&&!full;
        return `<div class="yr-room ${can?'':'off'}"><span class="yr-no mono">${esc(r.rid.slice(-3).toUpperCase())}</span><div><b>${r.lock?'<span class="tag dash">친구만</span> ':''}${esc(r.n)}</b><small>방장 ${esc(r.players[0]?r.players[0].nick:'시드')} · ${r.players.map(p=>esc(p.nick)).join(', ')}</small></div><span class="yr-cnt mono">${r.players.length}/${r.max}</span><span class="tag ${r.state!=='wait'?'':'dash'}">${st}</span>
          <button class="btn sm ${can?'solid':''}" data-ynjoin="${esc(r.rid)}" ${can?'':'disabled'}>참가</button></div>` }).join(''):'<span class="mono" style="color:var(--mid)">열린 방이 없어요. 방을 만들고 친구를 불러 보세요!</span>'}</div>
      <form class="yr-make" data-ynmake autocomplete="off"><div class="eyebrow">방 만들기</div>
        <label class="mono" for="ynName">방 제목</label><input id="ynName" maxlength="20" placeholder="${esc(myNick())}의 요트 방">
        <div class="mono">인원</div><div class="seg" role="radiogroup" aria-label="최대 인원">${[2,3,4].map(n=>`<button type="button" data-ynmax="${n}" aria-pressed="${N.max===n}">${n}명</button>`).join('')}</div>
        <label class="yr-chk"><input type="checkbox" id="ynLock" ${N.lock?'checked':''}> 비공개 방 (내 친구만 입장)</label>
        <button class="btn solid" type="submit">방 만들기</button>
        <p class="lg-note mono">접속 중인 다른 시드와 실시간으로 함께 해요.</p></form></div>`;
    return;
  }
  if(!N.g){
    const host=isHost(), mineP=R.players.find(p=>p.uid===me()), can=host&&R.players.length>=2&&R.players.every(p=>p.ready);
    box.innerHTML=head+`<div class="yr-wait"><div class="yr-wl"><div class="yr-lh"><div><span class="eyebrow">ROOM ${esc(R.rid.slice(-3).toUpperCase())}${R.lock?' · 친구만':''}</span><h3>${esc(R.n)}</h3></div><button class="btn sm ghost" data-ynleave>나가기</button></div>
      <div class="yr-seats">${Array.from({length:R.max},(_,i)=>{ const p=R.players[i]; return p?`<div class="yr-seat ${p.ready?'rd':''}"><div class="ph"><span>${p.uid===me()?'C1':'C2'}</span></div><strong>${esc(p.nick)}${p.uid===me()?' (나)':''}</strong>
          <small>${p.uid===R.host?'방장':p.ready?'준비 완료':'준비 중…'}</small>${host&&p.uid!==me()?`<button class="btn sm ghost" data-ynkick="${esc(p.uid)}">내보내기</button>`:''}</div>`:'<div class="yr-seat empty"><span class="mono">빈 자리</span></div>' }).join('')}</div>
      <div class="lg-acts">${!R.joined?'<span class="mono">방장의 응답을 기다리는 중…</span>':host?`<button class="btn solid" data-ynstart ${can?'':'disabled'}>${R.players.length<2?'다른 시드를 기다리는 중…':can?'게임 시작':'모두 준비하면 시작할 수 있어요'}</button>`
        :`<button class="btn ${mineP&&mineP.ready?'':'solid'}" data-ynready>${mineP&&mineP.ready?'준비 취소':'준비'}</button>`}</div></div>
      ${chatBox(false)}</div>`;
    scrollChat(); return;
  }
  const G=N.g, cur=G.players[G.cur], mt=myTurn(), can=mt&&G.rolls>0&&!G.rolling;
  box.innerHTML=head+`<div class="yt-wrap ym"><div class="yt-left">
      <div class="ym-turn ${mt?'me':''}"><span>${G.over?'게임 종료':`라운드 ${G.round}/12 · <b>${esc(cur.nick)}</b>${mt?' (나)의 차례':'의 차례'} · 굴림 ${G.rolls}/3`}</span><span class="mono">${G.last?`${esc(G.last.nick)} · ${(Y.cats.find(c=>c[0]===G.last.k)||[])[1]} ${G.last.v}점`:''}</span></div>
      <div class="yt-dice">${G.dice.map((v,i)=>`<button class="yt-d ${G.hold[i]?'hold':''} ${G.rolling&&!G.hold[i]?'spin':''}" data-ynhold="${i}" ${can?'':'disabled'} aria-pressed="${!!G.hold[i]}" aria-label="주사위 ${v}"><span class="pips">${pips(v)}</span>${G.hold[i]?'<em class="mono">HOLD</em>':''}</button>`).join('')}</div>
      ${G.over?`<div class="mg-win"><b>${(G.rank.findIndex(p=>p.uid===me())+1)||'-'}위</b><span>${G.rank.map((p,i)=>`${i+1}. ${esc(p.nick)} ${Y.tot(p.sc)}`).join(' · ')} — 보상 ${fmt(G.reward)} 글라디</span>${isHost()?'<button class="btn solid sm" data-ynre>다시 하기</button>':''}<button class="btn sm ghost" data-ynleave>방 나가기</button></div>`
       :`<div class="yt-acts"><button class="btn solid" data-ynroll ${mt&&G.rolls<3&&!G.rolling?'':'disabled'}>${!mt?`${esc(cur.nick)}님 차례`:G.rolls===0?'주사위 굴리기':`다시 굴리기 (${3-G.rolls}회 남음)`}</button><button class="btn sm ghost" data-ynquit>기권하고 나가기</button></div>`}
      ${chatBox(true)}</div>
    <table class="yt-sheet ym-sheet"><thead><tr><th></th>${G.players.map((p,i)=>`<th class="${i===G.cur&&!G.over?'cur':''}">${esc(p.nick)}${p.uid===me()?'<small> 나</small>':''}</th>`).join('')}</tr></thead><tbody>
      ${Y.cats.map(([k,n],ci)=>`${ci===6?`<tr class="yt-bonus"><th>보너스</th>${G.players.map(p=>`<td class="mono">${Y.up(p.sc)>=63?'+35':`${Y.up(p.sc)}/63`}</td>`).join('')}</tr>`:''}<tr><th><b>${n}</b></th>${G.players.map((p,i)=>{
        if(k in p.sc) return `<td class="mono ${G.last&&G.last.nick===p.nick&&G.last.k===k?'just':''}">${p.sc[k]}</td>`;
        if(p.uid===me()&&can){ const v=Y.score(k,G.dice); return `<td><button class="yt-pick ${v?'':'zero'}" data-ynpick="${k}">${v}</button></td>` }
        if(i===G.cur&&!G.over&&G.rolls) return `<td class="mono pv">${Y.score(k,G.dice)}</td>`;
        return '<td class="mono">—</td>' }).join('')}</tr>`).join('')}
      <tr class="yt-tot"><th>총점</th>${G.players.map(p=>`<td class="mono">${Y.tot(p.sc)}</td>`).join('')}</tr></tbody></table></div>`;
  scrollChat();
}
function scrollChat(){ const L=$('#ynChat'); if(L) L.scrollTop=L.scrollHeight }
function rerender(chatOnly){
  if(chatOnly){ const L=$('#ynChat'); if(L){ L.innerHTML=chatHTML(); scrollChat(); return } }
  if(API.ytMode==='multi') API.renderYacht();
}

document.addEventListener('click',e=>{
  if(!on()) return;
  const t=e.target.closest('#mini [data-ynrefresh],#mini [data-ynjoin],#mini [data-ynmax],#mini [data-ynleave],#mini [data-ynkick],#mini [data-ynstart],#mini [data-ynready],#mini [data-ynroll],#mini [data-ynhold],#mini [data-ynpick],#mini [data-ynre],#mini [data-ynquit]'); if(!t) return;
  const d=t.dataset;
  if('ynrefresh' in d){ send('hello',{}); say('방 목록을 새로고침했어요'); return }
  if(d.ynjoin) return join(d.ynjoin);
  if(d.ynmax){ N.max=+d.ynmax; document.querySelectorAll('[data-ynmax]').forEach(b=>b.setAttribute('aria-pressed',b===t)); return }
  if('ynleave' in d) return leave();
  if('ynquit' in d){ API.ask('게임을 기권하고 방에서 나갑니다. 보상을 받을 수 없어요.',()=>leave()); return }
  if(d.ynkick){ dropPlayer(d.ynkick,`${nickOf(d.ynkick)}님을 내보냈어요.`); return }
  if('ynstart' in d) return hostStart();
  if('ynready' in d){ const x=N.room&&N.room.players.find(p=>p.uid===me()); const v=!(x&&x.ready); if(x) x.ready=v; send('ready',{rid:N.room.rid,v}); rerender(); return }
  if('ynroll' in d) return roll();
  if(d.ynhold!=null) return hold(+d.ynhold);
  if(d.ynpick) return pick(d.ynpick);
  if('ynre' in d) return rematch();
});
document.addEventListener('change',e=>{ if(e.target.id==='ynLock') N.lock=e.target.checked });
document.addEventListener('submit',e=>{
  if(!on()) return;
  const f=e.target;
  if(f.matches('[data-ynmake]')){ e.preventDefault(); create($('#ynName').value.trim(),N.max,$('#ynLock').checked); return }
  if(f.matches('[data-ynsay]')){ e.preventDefault(); const t=f.t.value.trim(); if(!t||!N.room) return; f.t.value=''; send('say',{rid:N.room.rid,t}); addChat(myNick(),t); rerender(true) }
});
if(HW.on) HW.on('presence',()=>{
  const R=N.room; if(!R||!HW.presence) return;
  if(!isHost()){ if(!HW.isOnline(R.host)){ N.room=null; N.g=null; say('방장의 접속이 끊겨 방이 닫혔어요'); rerender() } return }
  R.players.filter(p=>p.uid!==me()&&!HW.isOnline(p.uid)).forEach(p=>dropPlayer(p.uid,`${p.nick}님의 접속이 끊겼어요.`));
});
addEventListener('pagehide',()=>{ if(N.room) leave() });
const on=()=>online()&&!!N.ch;
window.HW_YACHTNET={on,render,get room(){return N.room},get game(){return N.g},get rooms(){return N.rooms}};
if(online()) chan();
})();
