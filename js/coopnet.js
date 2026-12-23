/* =====================================================
   HELLO WORLD — 협동 전투 동시 진행 (Supabase Realtime broadcast)
   · 파티장(초대한 사람)의 채널 hw-party-<파티장 id> 하나에 파티원 모두가 접속
   · 파티 명단·준비 상태를 맞추고, 파티장이 「출발」하면 모두 같은 전투가 동시에 시작
   · 각자 넣은 피해가 모두의 보스 HP에 반영됨 (파티장 HP가 기준 · 1초마다 맞춤)
   · 누가 보스를 쓰러뜨리면 모두 함께 승리 → 결과 창 → 협동 전투 화면으로 돌아감
   · 파티원 HP 막대는 실제 그 사람의 HP
   · 「파티 나가기」/창 닫기(접속 끊김)는 다른 파티원 화면에도 바로 반영
   전투 화면의 배치·구성은 그대로이고, game.js의 hitBoss·전투 루프·출발/준비/나가기에 연결 지점만 있음
   의존: js/game.js(HW_API) · js/hw-core.js(HW)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const me=()=>HW.user&&HW.user.id;
const say=m=>API.toast(m);
const N={heard:{},lOff:0,leader:null,ch:null,joined:false,pend:0,lastBoss:null,lastSync:0,inFight:false,joinedAt:0,off:{},seen:{}};
const mine=()=>{ const p=(API.party()||[])[0]||{}; return {uid:me(),name:(p.name||'').replace(/ \(나\)$/,'')||API.name||'시드',role:p.role,lv:window.HW_PX?window.HW_PX.lv:p.lv,job:window.HW_PX&&window.HW_PX.jobs?window.HW_PX.jobs().c:null,ready:!!p.ready,look:window.HW_LOOK&&window.HW_LOOK.get?window.HW_LOOK.get():null} };
const members=()=>(API.party()||[]).filter(p=>p&&!p.me&&p.uid);
const isLeader=()=>N.leader===me();
const live=()=>!!(N.ch&&N.joined&&members().length);

const hear=p=>{ if(p&&p.from) N.heard[p.from]=Date.now() };
const quiet=(uid,ms)=>!N.heard[uid]||Date.now()-N.heard[uid]>ms;
function send(event,payload){ if(!N.ch) return; try{ N.ch.send({type:'broadcast',event,payload:{...payload,from:me()}}) }catch(e){} }
function join(leader){
  if(!online()) return;
  if(N.leader===leader&&N.ch) return;
  part(true);
  N.leader=leader; N.joinedAt=Date.now(); N.off={};
  N.ch=HW.sb.channel('hw-party-'+leader,{config:{broadcast:{self:false}}});
  N.ch.on('broadcast',{event:'roster'},({payload:p})=>{ hear(p); onRoster(p) })
      .on('broadcast',{event:'hello'},({payload:p})=>{ hear(p); if(isLeader()) roster() })
      .on('broadcast',{event:'ready'},({payload:p})=>API.partyReady(p.from,p.ready))
      .on('broadcast',{event:'role'},({payload:p})=>{ const m=(API.party()||[]).find(x=>x&&x.uid===p.from); if(m&&['탱커','딜러','서포터'].includes(p.role)){ m.role=p.role; if(p.job) m.job=String(p.job).slice(0,8); API.setMyRole&&API.setMyRole((API.party()[0]||{}).role); if(isLeader()) roster() } })
      .on('broadcast',{event:'start'},({payload:p})=>onStart(p))
      .on('broadcast',{event:'dmg'},({payload:p})=>onDmg(p))
      .on('broadcast',{event:'state'},({payload:p})=>{ hear(p); onState(p) })
      .on('broadcast',{event:'end'},({payload:p})=>onEnd(p))
      .on('broadcast',{event:'tb'},({payload:p})=>{ hear(p); if(N.inFight&&window.HW_TB) window.HW_TB.onNet(p) })
      .on('broadcast',{event:'meal'},({payload:p})=>{ hear(p); API.partyMeal&&API.partyMeal(String(p.food||''),nameOf(p.from)) })
      .on('broadcast',{event:'ping'},({payload:p})=>hear(p))
      .on('broadcast',{event:'look'},({payload:p})=>{ const m=(API.party()||[]).find(x=>x&&x.uid===p.from); if(m) m.look=p.look })
      .on('broadcast',{event:'down'},({payload:p})=>{ API.allyHp(p.from,0); say(`${nameOf(p.from)}님이 쓰러졌어요`) })
      .on('broadcast',{event:'leave'},({payload:p})=>onLeave(p))
      .on('broadcast',{event:'disband'},({payload:p})=>{ if(p.from===N.leader&&!isLeader()){ say('파티장이 파티를 해산했어요'); API.partySet([]); part(true) } })
      .subscribe(st=>{ if(st==='SUBSCRIBED'){ N.joined=true; if(isLeader()) roster(); else send('hello',{}) } });
}
function part(quiet){ if(N.ch){ try{ HW.sb.removeChannel(N.ch) }catch(e){ try{ N.ch.unsubscribe() }catch(x){} } } N.ch=null; N.joined=false; N.leader=null }
const nameOf=uid=>((API.party()||[]).find(p=>p&&p.uid===uid)||{}).name||'파티원';

/* ---- 명단 (파티장이 기준) ---- */
function roster(){
  if(!isLeader()) return;
  const list=[{...mine(),lead:true},...members().map(p=>({uid:p.uid,name:p.name,title:p.title,role:p.role,job:p.job||null,lv:p.lv,ready:p.ready,look:p.look||null}))];
  members().forEach(p=>{ if(!N.seen[p.uid]) N.seen[p.uid]=Date.now() });
  send('roster',{list,co:API.coSel});
}
function onRoster(p){
  if(p.from!==N.leader||isLeader()) return;
  const list=(p.list||[]);
  if(!list.some(x=>x.uid===me())){
    /* 막 들어온 직후에는 파티장이 아직 나를 명단에 넣기 전일 수 있음 (3번째 이후 파티원) → 잠시 뒤 다시 인사 */
    if(Date.now()-N.joinedAt<15000){ clearTimeout(N.retry); N.retry=setTimeout(()=>send('hello',{}),1500); return }
    say('파티에서 빠졌어요'); API.partySet([]); part(true); return }   /* 파티장이 나를 뺌 */
  API.partySet(list.filter(x=>x.uid!==me()));
  if(p.co!=null&&p.co!==API.coSel) API.setCo(p.co);
}

/* ---- 출발 · 전투 ---- */
function blockDepart(){
  if(!live()) return '';
  if(!isLeader()) return '파티장이 「출발」을 누르면 모두 함께 전투가 시작돼요';
  return '';
}
function start(co,ep){
  if(!live()||!isLeader()) return;
  N.inFight=true; N.lastBoss=null;
  send('start',ep?{co,ep}:{co});
}
function onStart(p){
  if(p.from!==N.leader) return;
  N.inFight=true; N.lastBoss=null;
  API.closeAll&&API.closeAll();
  say('파티장이 출발했어요 — 전투 시작!');
  API.startBattle(p.co,typeof p.ep==='string'?p.ep:null);
}
function dmg(d){ if(live()&&N.inFight&&d>0) send('dmg',{d:Math.round(d*100)/100}) }
function onDmg(p){ const B=API.battle(); if(!B.inBattle) return; API.bossSync(B.boss-(+p.d||0)) }
function tick(hp,boss){
  if(!live()||!N.inFight) return;
  send('state',{hp:Math.round(hp),boss:isLeader()?Math.round(boss*100)/100:null});
}
function onState(p){
  if(p.hp!=null) API.allyHp(p.from,p.hp);
  if(p.from===N.leader&&p.boss!=null&&!isLeader()) API.bossSync(p.boss);
}
function won(remote){ if(window.HW_TB&&window.HW_TB.state){ if(live()&&N.inFight&&isLeader()){ try{ HW.sb.rpc('hw_rel_raid',{p_others:members().map(p=>p.uid)}).then(()=>window.HW_FRIENDS&&window.HW_FRIENDS.reload()) }catch(e){} } N.inFight=false; return }
  if(live()&&N.inFight){ send('end',{win:true}); try{ HW.sb.rpc('hw_rel_raid',{p_others:members().map(p=>p.uid)}).then(()=>window.HW_FRIENDS&&window.HW_FRIENDS.reload()) }catch(e){} } N.inFight=false }
function onEnd(p){ const B=API.battle(); N.inFight=false; if(p.win&&B.inBattle) API.bossSync(0) }
function down(){ if(window.HW_TB&&window.HW_TB.state) return; if(live()&&N.inFight) send('down',{}) }
function role(r,j){ if(live()) send('role',{role:r,job:j||(window.HW_PX&&window.HW_PX.jobs?window.HW_PX.jobs().c:null)}) }
function tbSend(p){ if(live()&&N.inFight) send('tb',p) }

/* ---- 준비 · 나가기 ---- */
function ready(r){ if(live()) send('ready',{ready:!!r}) }
function leave(){
  if(!N.ch) return;
  if(isLeader()) send('disband',{}); else send('leave',{});
  setTimeout(()=>part(true),300);
}
function onLeave(p){
  if(isLeader()){ API.partyRemove(p.from); say(`${nameOf(p.from)}님이 파티에서 나갔어요`); setTimeout(roster,50) }
}

/* friends.js가 부름: 내가 초대한 친구가 수락 → 내가 파티장 / 내가 초대를 수락 → 상대가 파티장 */
function hostAdded(){ if(!online()) return; if(N.leader!==me()) join(me()); else roster() }
function joinedAs(leader){ join(leader) }

/* 파티원이 접속을 끊으면 파티장이 명단에서 뺌 · 파티장이 끊기면 파티원 쪽 파티 정리 */
if(HW.on){
  HW.on('presence',()=>{
    if(!N.ch||!HW.presence) return;
    if(isLeader()) dropOffline();
    else if(N.leader){ if(HW.isOnline(N.leader)){ N.lOff=0; return } N.lOff=N.lOff||Date.now(); }
  });
}
/* 접속 상태가 늦게 맞춰지는 경우가 있어서, 10초 이상 계속 오프라인이고 들어온 지 20초가 지난 파티원만 뺌 */
function leaderGone(){
  if(!N.ch||isLeader()||!N.leader||!N.lOff) return;
  if(HW.isOnline(N.leader)){ N.lOff=0; return }
  if(Date.now()-N.lOff>20000&&quiet(N.leader,25000)){ N.lOff=0; say('파티장의 접속이 끊겨 파티가 해산됐어요'); API.partySet([]); part(true) }
}
setInterval(leaderGone,4000);
/* 파티 채널 심장박동 (전투 밖에서도) — 접속 표시가 흔들려도 서로 살아 있는 걸 알 수 있게 */
setInterval(()=>{ if(N.ch&&N.joined) send('ping',{}) },10000);
function dropOffline(){
  if(!N.ch||!isLeader()||!HW.presence) return; let ch=false; const now=Date.now();
  members().forEach(p=>{ if(HW.isOnline(p.uid)||!quiet(p.uid,25000)){ delete N.off[p.uid]; return } if(!N.seen[p.uid]) N.seen[p.uid]=now; N.off[p.uid]=N.off[p.uid]||now;
    if(now-N.off[p.uid]>20000&&now-N.seen[p.uid]>20000){ API.partyRemove(p.uid); delete N.off[p.uid]; delete N.seen[p.uid]; ch=true; say(`${p.name}님의 접속이 끊겨 파티에서 빠졌어요`) } });
  if(ch) roster();
}
setInterval(dropOffline,4000);
function note(){
  if(!live()) return; const ms=document.getElementById('matchState'), db=document.getElementById('departBtn'); if(!ms||!db) return;
  if(isLeader()){ ms.textContent+=' · 출발하면 파티원도 함께 시작' }
  else { db.disabled=true; db.title='파티장이 출발하면 함께 시작돼요'; ms.textContent=`파티장 ${nameOf(N.leader)}님의 출발을 기다리는 중`}
}
/* 협동 전투 창 「파티 나가기 / 파티 해산」 */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-coleave]'); if(!b) return;
  if(!(API.party()||[]).some(p=>p&&!p.me)) return;
  const lead=!N.leader||isLeader();
  API.ask(lead?'파티를 해산할까요? 파티원 모두 파티에서 나가게 돼요.':'파티에서 나갈까요?',()=>{
    try{ leave() }catch(x){} API.partySet([]); say(lead?'파티를 해산했어요':'파티에서 나왔어요');
    try{ if(document.body.dataset.screen==='coop') API.go('coop') }catch(x){}
  },'PARTY');
});
window.HW_COOPNET={meal:n=>{ if(live()) send('meal',{food:n}) },over:()=>{ N.inFight=false },get fighting(){return N.inFight},role,tbSend,note,live,blockDepart,start,dmg,tick,won,down,ready,leave,hostAdded,joinedAs,get leader(){return N.leader},isLeader};
})();
