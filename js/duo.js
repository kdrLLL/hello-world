/* =====================================================
   HELLO WORLD — 2인 콘텐츠 「같이 하기」
   실시간 (Supabase Realtime broadcast · 표 필요 없음)
   · 다이스 대결 · 요리 대결 · 낚시 대회 · 함께 낚시 · 세공 합작 · 함께 농사 · 2인 스토리
     - 신청한 사람이 방장: 방장 화면이 상태를 정하고 두 화면에 똑같이 보냄
   서버 저장 (setup.sql 17)
   · 단짝 퀘스트(주간) · 교환 일기 · 공동의 방(연인 · 가족 · 약혼 · 부부)
   전투 쪽: 듀오 던전(쌍둥이 감시자) · 합동 기술은 dicebattle.js
   의존: js/game.js(HW_API) · js/hw-core.js(HW) · js/friends.js(HW_FRIENDS)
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
const SFX=k=>{ try{ window.SFX&&window.SFX(k) }catch(e){} };
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const myNick=()=>{ try{ const s=API.getState(); return s.name||API.name||'시드' }catch(e){ return '시드' } };
const kday=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
async function rpc(n,a){ const {data,error}=await HW.sb.rpc(n,a); if(error) throw error; return data }

/* ---------------- 콘텐츠 목록 ---------------- */
const KINDS={
  duel:{n:'다이스 대결',en:'Dice Duel',tag:'대결',d:'번갈아 주사위를 굴려 상대 HP 100을 먼저 0으로. 공격 · 강공 · 방어 · 다시 던지기.'},
  cook:{n:'요리 대결',en:'Cook-off',tag:'대결',d:'재료 손질 · 불 조절 · 플레이팅 3단계 타이밍. 점수가 높은 쪽이 승리.'},
  fishc:{n:'낚시 대회',en:'Fishing Derby',tag:'대결',d:'45초 동안 더 무겁게 낚는 쪽이 승리. 낚은 물고기는 가방으로.'},
  fishco:{n:'함께 낚시',en:'Tandem Cast',tag:'협력',d:'한 명은 미끼, 한 명은 릴. 둘의 타이밍이 맞을수록 귀한 물고기. 5번 던짐.'},
  jewel:{n:'세공 합작',en:'Joint Craft',tag:'협력',d:'신청한 사람이 연마, 상대가 마무리. 합친 점수로 장신구 품질이 정해지고 둘 다 받음.'},
  farm:{n:'함께 농사',en:'Shared Field',tag:'협력',d:'60초 동안 한 명은 심고 한 명은 물을 줘요. 다 자란 작물은 둘 다 받음.'},
  story:{n:'2인 스토리',en:'Two Seeds',tag:'이야기',d:'번갈아 선택지를 골라 결말이 갈리는 짧은 이야기.'},
  explo:{n:'함께 탐사',en:'Twin Survey',tag:'탐사',d:'둘이 번갈아 갈림길을 골라 5구역을 지나요. 한 명이 조난되면 다른 한 명이 구해야 다음으로 갈 수 있음. 찾은 건 둘 다 받음.'}
};
/* 함께 탐사 — 구역 · 선택지 (o: 결과 확률표 [확률, 종류, 값]) */
const EXZ=[
  {t:'무너진 측량탑',d:'기울어진 탑 꼭대기에서 신호가 깜빡여요.',ch:[['탑을 오른다','risk'],['아래 창고를 뒤진다','loot'],['신호만 기록하고 지나간다','safe']]},
  {t:'백화 습지',d:'하얀 꽃가루가 안개처럼 깔려 있어요.',ch:[['꽃가루를 헤치고 가로지른다','risk'],['가장자리를 따라 돈다','safe'],['꽃가루를 병에 모은다','loot']]},
  {t:'끊긴 송수관',d:'오래된 관에서 맑은 물이 새어 나와요.',ch:[['관을 따라 지하로 내려간다','risk'],['물을 떠서 정화한다','loot'],['물만 마시고 쉰다','rest']]},
  {t:'유리 사막',d:'발밑에서 유리 조각이 별처럼 반짝여요.',ch:[['반짝이는 곳을 판다','loot'],['한낮을 피해 그늘에서 기다린다','rest'],['지름길로 질러간다','risk']]},
  {t:'잠든 기계 정원',d:'멈춘 정원사 로봇이 화단 한가운데 서 있어요.',ch:[['로봇을 깨워 본다','risk'],['화단의 씨앗을 줍는다','loot'],['조용히 지나간다','safe']]},
  {t:'별을 재는 언덕',d:'밤하늘이 동심원처럼 돌아가는 언덕이에요.',ch:[['별자리를 따라 걷는다','loot'],['둘이 나란히 누워 쉰다','rest'],['언덕 너머 빛을 쫓는다','risk']]},
  {t:'얼어붙은 항구',d:'눈 덮인 배들이 줄지어 잠들어 있어요.',ch:[['배 안을 수색한다','loot'],['얼음 위를 건넌다','risk'],['부두에서 불을 피운다','rest']]}
];
const EX_LOOT=['약초','지도 조각','철광석','은광석','흑요석','백화 결정','별빛 수정','홍옥 원석','비취 원석','유리피라미'];
const DAILY_RW=8;   /* 하루에 보상을 받는 2인 콘텐츠 횟수 */

/* ---------------- 상태 ---------------- */
const D={g:null,ch:null,sess:null,inv:null,incoming:null,rw:false,hub:{open:false,tab:'play',peer:null,q:null,letters:[],room:null},tick:null};
/* sess: {sid,kind,host,peer:{uid,nick},st} */
const isHost=()=>D.sess&&D.sess.host===me();
const peerOf=()=>D.sess&&D.sess.peer;

function gsend(ev,p){ if(!D.g) return; try{ D.g.send({type:'broadcast',event:ev,payload:{...p,from:me()}}) }catch(e){} }
function ssend(ev,p){ if(!D.ch) return; try{ D.ch.send({type:'broadcast',event:ev,payload:{...p,from:me()}}) }catch(e){} }
function global(){
  if(D.g||!online()) return;
  D.g=HW.sb.channel('hw-duo',{config:{broadcast:{self:false}}});
  D.g.on('broadcast',{event:'inv'},({payload:p})=>{ if(p&&p.to===me()) gotInvite(p) })
     .on('broadcast',{event:'ans'},({payload:p})=>{ if(p&&p.to===me()) gotAnswer(p) })
     .on('broadcast',{event:'cancel'},({payload:p})=>{ if(p&&p.to===me()&&D.incoming&&D.incoming.sid===p.sid){ D.incoming=null; closeInvitePop(); say('상대가 신청을 취소했어요') } })
     .subscribe();
}

/* ---------------- 신청 · 수락 ---------------- */
function invite(uid,nick,kind){
  if(!online()) return say('로그인하면 같이 할 수 있어요');
  if(!KINDS[kind]) return;
  if(D.sess) return say('이미 같이 하는 중이에요');
  if(!HW.isOnline(uid)) return say(`${nick}님은 지금 접속 중이 아니에요`);
  global();
  const sid=Math.random().toString(36).slice(2,10)+Date.now().toString(36);
  D.inv={sid,to:uid,nick,kind,at:Date.now()};
  gsend('inv',{to:uid,sid,kind,nick:myNick()});
  waitPop(); clearTimeout(D.inv.t); D.inv.t=setTimeout(()=>{ if(D.inv&&D.inv.sid===sid){ D.inv=null; closeWait(); say(`${nick}님이 응답하지 않았어요`) } },30000);
}
function gotInvite(p){
  if(D.sess||D.incoming) { gsend('ans',{to:p.from,sid:p.sid,ok:false,busy:true}); return }
  D.incoming={sid:p.sid,from:p.from,nick:p.nick||'시드',kind:p.kind}; invitePop(); SFX('ok');
  setTimeout(()=>{ if(D.incoming&&D.incoming.sid===p.sid){ D.incoming=null; closeInvitePop() } },30000);
}
function answer(ok){
  const I=D.incoming; if(!I) return; D.incoming=null; closeInvitePop();
  gsend('ans',{to:I.from,sid:I.sid,ok});
  if(ok) openSession({sid:I.sid,kind:I.kind,host:I.from,peer:{uid:I.from,nick:I.nick}});
}
function gotAnswer(p){
  const I=D.inv; if(!I||I.sid!==p.sid) return; clearTimeout(I.t); D.inv=null; closeWait();
  if(!p.ok) return say(p.busy?`${I.nick}님은 다른 걸 하는 중이에요`:`${I.nick}님이 거절했어요`);
  openSession({sid:I.sid,kind:I.kind,host:me(),peer:{uid:I.to,nick:I.nick}});
}
function cancelInvite(){ const I=D.inv; if(!I) return; clearTimeout(I.t); gsend('cancel',{to:I.to,sid:I.sid}); D.inv=null; closeWait() }

/* ---------------- 세션 ---------------- */
function openSession(s){
  D.sess={...s,st:null}; D.rw=false;
  D.ch=HW.sb.channel('hw-duo-s-'+s.sid,{config:{broadcast:{self:false}}});
  /* 연동 안정화: 상태에 순번(seq)을 붙여 늦게 온 옛 상태는 버림 · 방장은 2초마다 현재 상태를 다시 보냄 ·
     게스트는 6초 넘게 상태를 못 받으면 다시 요청 · 같은 판정이 다시 와도 방장이 현재 상태로 답함 */
  D.ch.on('broadcast',{event:'st'},({payload:p})=>{ if(!D.sess||isHost()||p.from!==D.sess.host||!p.st) return; D.sess.seen=Date.now(); D.sess.gotAt=Date.now();
        if(D.sess.st&&p.st.gid===D.sess.st.gid&&(p.st.seq||0)<(D.sess.st.seq||0)) return;
        if(D.sess.st&&p.st.gid!==D.sess.st.gid){ D.rw=false; resetTiming() }     /* 「한 번 더」로 새 판 — 게스트도 보상을 다시 받을 수 있게 */
        const same=D.sess.st&&JSON.stringify(D.sess.st)===JSON.stringify(p.st); D.sess.st=p.st; if(!same) onState() })
      .on('broadcast',{event:'act'},({payload:p})=>{ if(!D.sess||!isHost()||p.from!==D.sess.peer.uid) return; D.sess.seen=Date.now(); const n0=D.sess.pushN||0; apply(p.from,p.a||{}); if((D.sess.pushN||0)===n0) beat() })
      .on('broadcast',{event:'hi'},({payload:p})=>{ if(!D.sess||!isHost()||p.from!==D.sess.peer.uid) return; D.sess.seen=Date.now(); D.sess.peerInfo=p.info||{}; if(!D.sess.st) init(); else beat() })
      .on('broadcast',{event:'ping'},({payload:p})=>{ if(D.sess&&p.from===D.sess.peer.uid) D.sess.seen=Date.now() })
      .on('broadcast',{event:'bye'},({payload:p})=>{ if(p.from===D.sess.peer.uid){ say(`${D.sess.peer.nick}님이 나갔어요`); endSession(true) } })
      .subscribe(st=>{ if(st==='SUBSCRIBED'&&!isHost()) ssend('hi',{info:myInfo()}) });
  D.sess.seen=Date.now(); D.sess.hb=0;
  clearInterval(D.tick); D.tick=setInterval(()=>{ if(!D.sess) return;
    /* 접속 확인: 접속 표시(presence)도 없고 20초 동안 상대 메시지도 없을 때만 끝냄 (잠깐 끊기는 것으로는 안 끝남) */
    const quiet=Date.now()-(D.sess.seen||0);
    if(!HW.isOnline(D.sess.peer.uid)&&quiet>20000){ say(`${D.sess.peer.nick}님의 접속이 끊겼어요`); endSession(true); return }
    if(isHost()&&D.sess.st){ const n0=D.sess.pushN||0; hostTick(); if(++D.sess.hb%2===0&&(D.sess.pushN||0)===n0) beat() }
    if(!isHost()){ if(!D.sess.st) ssend('hi',{info:myInfo()}); else if(!D.sess.st.over&&Date.now()-(D.sess.gotAt||0)>6000){ D.sess.gotAt=Date.now(); ssend('hi',{info:myInfo()}) } }
    if(!isHost()&&D.sess.st) ssend('ping',{}) },1000);
  render();
}
function endSession(remote){
  if(!D.sess) return; if(!remote) ssend('bye',{});
  try{ HW.sb.removeChannel(D.ch) }catch(e){} D.ch=null; D.sess=null; clearInterval(D.tick); stopTiming(); render();
}
function push(){ if(isHost()&&D.sess&&D.sess.st){ D.sess.st.seq=(D.sess.st.seq||0)+1; D.sess.pushN=(D.sess.pushN||0)+1; ssend('st',{st:D.sess.st}); onState() } }
function beat(){ if(isHost()&&D.sess&&D.sess.st) ssend('st',{st:D.sess.st}) }      /* 화면은 그대로 두고 상대에게 현재 상태만 다시 보냄 */
function act(a){ if(!D.sess) return; if(isHost()) apply(me(),a); else ssend('act',{a}) }
function myInfo(){ let bon=0; try{ const c=API.tbCtx(), v=k=>(c.stat[k]||0)+(c.eq[k]||0); bon=Math.min(5,Math.floor(Math.max(v('str'),v('int'),v('agi'))/5)) }catch(e){} return {bon,nick:myNick()} }
function onState(){ const st=D.sess&&D.sess.st; if(!st) return; if(st.over&&!D.rw){ D.rw=true; reward(st) } render() }

/* ---------------- 방장: 초기화 · 적용 ---------------- */
function init(){
  const S=D.sess, h=me(), g=S.peer.uid, both=[h,g];
  const base={gid:Date.now().toString(36)+Math.random().toString(36).slice(2,6),seq:0,k:S.kind,h,g,names:{[h]:myNick(),[g]:(S.peerInfo&&S.peerInfo.nick)||S.peer.nick},over:false,log:[]};
  const mk={
    duel:()=>({hp:{[h]:100,[g]:100},turn:Math.random()<.5?h:g,b:{[h]:{},[g]:{}},cd:{[h]:0,[g]:0},bon:{[h]:myInfo().bon,[g]:(S.peerInfo||{}).bon||0},last:null}),
    cook:()=>({sc:{[h]:[],[g]:[]}}),
    fishc:()=>({left:45,w:{[h]:0,[g]:0},n:{[h]:0,[g]:0},fish:{[h]:[],[g]:[]},started:false,cd:3}),
    fishco:()=>({cast:1,cur:{},res:[]}),
    jewel:()=>({phase:'polish',p:[],f:[],item:['은 반지','금 반지','홍옥 반지','자수정 귀걸이','비취 팔찌','청옥 브로치','금 목걸이'][rnd(0,6)]}),
    farm:()=>({left:60,plots:Array.from({length:6},()=>({s:0,c:null,t:0})),got:{}}),
    explo:()=>{ const z=[...EXZ].sort(()=>Math.random()-.5).slice(0,5); return {zones:z,i:0,chooser:h,stuck:null,found:{},trust:0,path:[]} },
    story:()=>{ const L=stories().filter(e=>e.nodes&&Object.keys(e.nodes).length), E=L[rnd(0,Math.max(0,L.length-1))]||toMap(BUILTIN[0]); return {E,node:E.start,chooser:h,path:[]} }
  };
  S.st={...base,...mk[S.kind]()};
  push();
}
function L(st,t){ st.log.push(t); if(st.log.length>8) st.log.shift() }
function apply(from,a){
  const S=D.sess, st=S&&S.st; if(!st||st.over) return;
  const other=from===st.h?st.g:st.h, nm=st.names[from];
  if(st.k==='duel'){
    if(a.a==='giveup'){ st.over=true; st.win=other; L(st,`${nm}님이 항복했어요`); return push() }
    if(st.turn!==from) return;
    const B=st.b[from], T=st.b[other], bon=st.bon[from]||0;
    const roll=(n,sd)=>{ const one=()=>Array.from({length:n},()=>rnd(1,sd)); let r=one(); if(B.adv){ const r2=one(); if(r2.reduce((x,y)=>x+y,0)>r.reduce((x,y)=>x+y,0)) r=r2; B.adv=0 } return r };
    if(a.a==='reroll'){ if(st.cd[from]>0) return; B.adv=1; st.cd[from]=3; L(st,`${nm} · 다시 던지기 준비`); st.last={who:from,a:'reroll'}; return push() }
    let txt='';
    if(a.a==='atk'){ const r=roll(2,6), v=(r[0]+r[1]+bon)*2; let d=v; if(T.guard){ d=Math.ceil(d/2); T.guard=0 } st.hp[other]=Math.max(0,st.hp[other]-d); txt=`${nm} · 공격 [${r.join('+')}${bon?`+${bon}`:''}] → ${d} 피해`; st.last={who:from,a:'atk',dice:r,d} }
    else if(a.a==='heavy'){ const r=roll(1,12), x=r[0]+bon; if(x<7){ txt=`${nm} · 강공 [${r[0]}${bon?`+${bon}`:''}] 빗나감`; st.last={who:from,a:'heavy',dice:r,d:0} } else { let d=x*3; if(T.guard){ d=Math.ceil(d/2); T.guard=0 } st.hp[other]=Math.max(0,st.hp[other]-d); txt=`${nm} · 강공 [${r[0]}${bon?`+${bon}`:''}] → ${d} 피해`; st.last={who:from,a:'heavy',dice:r,d} } }
    else if(a.a==='guard'){ const r=roll(1,6), hv=r[0]+2; B.guard=1; st.hp[from]=Math.min(100,st.hp[from]+hv); txt=`${nm} · 방어 태세 · HP +${hv}`; st.last={who:from,a:'guard',dice:r,d:-hv} }
    else return;
    L(st,txt);
    if(st.hp[other]<=0){ st.over=true; st.win=from; L(st,`${nm}님 승리!`) }
    else { st.turn=other; if(st.cd[other]>0) st.cd[other]-- }
    return push();
  }
  if(st.k==='cook'){ if(a.a!=='sc'||st.sc[from].length>=3||(a.i!=null&&a.i!==st.sc[from].length)) return; st.sc[from].push(Math.max(0,Math.min(100,Math.round(+a.v||0))));
    if(st.sc[st.h].length>=3&&st.sc[st.g].length>=3){ const t=u=>st.sc[u].reduce((x,y)=>x+y,0), th=t(st.h), tg=t(st.g); st.over=true; st.win=th===tg?null:(th>tg?st.h:st.g); L(st,`${st.names[st.h]} ${th}점 · ${st.names[st.g]} ${tg}점`) } return push() }
  if(st.k==='fishc'){ if(a.a!=='catch'||!st.started||st.left<=0||(a.i!=null&&a.i!==st.n[from])) return; const w=Math.max(0,Math.min(12,+a.w||0)); st.w[from]=Math.round((st.w[from]+w)*10)/10; st.n[from]++; if(st.fish[from].length<5&&a.f) st.fish[from].push(String(a.f).slice(0,10)); L(st,`${nm} · ${a.f} ${w}kg`); return push() }
  if(st.k==='fishco'){ if(a.a!=='q'||st.cur[from]!=null||(a.i!=null&&a.i!==st.cast)) return; st.cur[from]=Math.max(0,Math.min(1,+a.v||0));
    if(st.cur[st.h]!=null&&st.cur[st.g]!=null){ const q=(st.cur[st.h]+st.cur[st.g])/2, f=q>=.85?FISH_R[rnd(0,FISH_R.length-1)]:q>=.55?FISH_C[rnd(0,FISH_C.length-1)]:null; st.res.push({q:Math.round(q*100),f}); L(st,`${st.cast}번째 · ${f?`${f}${q>=.85?' (귀한 물고기!)':''}`:'놓쳤어요'} · 호흡 ${Math.round(q*100)}`); st.cur={}; st.cast++; if(st.cast>5) st.over=true }
    return push() }
  if(st.k==='jewel'){ if(a.a!=='q'||(a.i!=null&&a.i!==(st.phase==='finish'?st.f.length:st.p.length))) return; const v=Math.max(0,Math.min(1,+a.v||0));
    if(st.phase==='polish'&&from===st.h&&st.p.length<3){ st.p.push(v); if(st.p.length>=3){ st.phase='finish'; L(st,`${st.names[st.h]} 연마 완료 — ${st.names[st.g]}님 차례`) } }
    else if(st.phase==='finish'&&from===st.g&&st.f.length<3){ st.f.push(v); if(st.f.length>=3){ const avg=[...st.p,...st.f].reduce((x,y)=>x+y,0)/6; st.qi=avg>=.9?3:avg>=.75?2:avg>=.55?1:0; st.score=Math.round(avg*100); st.phase='done'; st.over=true; L(st,`합작 점수 ${st.score} → ${['일반','고급','희귀','전설'][st.qi]}`) } }
    return push() }
  if(st.k==='farm'){ const P=st.plots[+a.i]; if(!P||st.left<=0) return;
    if(a.a==='plant'&&from===st.h&&P.s===0){ P.s=1; P.c=FARM_C[rnd(0,FARM_C.length-1)] }
    else if(a.a==='water'&&from===st.g&&P.s===1){ P.s=2; P.t=6 }
    else if(a.a==='harvest'&&P.s===3){ st.got[P.c]=(st.got[P.c]||0)+1; L(st,`${nm} · ${P.c} 수확`); P.s=0; P.c=null }
    return push() }
  if(st.k==='explo'){
    if(a.a==='rescue'){ if(!st.stuck||from===st.stuck) return; L(st,`${nm}님이 ${st.names[st.stuck]}님을 구해 냈어요!`); st.stuck=null; st.trust++; if(st.i>=st.zones.length) st.over=true; return push() }
    if(a.a!=='pick'||from!==st.chooser||st.stuck) return; const Z=st.zones[st.i], c=Z&&Z.ch[+a.i]; if(!c) return;
    const kind=c[1], r=Math.random(), give=(n)=>{ for(let k=0;k<n;k++){ const it=EX_LOOT[rnd(0,EX_LOOT.length-1)]; st.found[it]=(st.found[it]||0)+1 } };
    let res='';
    if(kind==='risk'){ if(r<.45){ give(3); res='위험을 뚫고 귀한 것을 찾았어요 (+3)' } else if(r<.8){ st.stuck=rnd(0,1)?st.h:st.g; give(1); res=`${st.names[st.stuck]}님이 조난! 상대가 구조해야 해요` } else res='헛걸음이었어요' }
    else if(kind==='loot'){ give(r<.3?2:1); res=r<.3?'꽤 쓸 만한 걸 찾았어요 (+2)':'뭔가 하나 챙겼어요 (+1)'; if(r>.9){ st.stuck=from; res+=` — 그런데 ${nm}님이 무너진 틈에 끼었어요!` } }
    else if(kind==='rest'){ st.trust++; res='잠깐 쉬며 이야기를 나눴어요 (호흡 +1)' }
    else res='무사히 지나갔어요';
    st.path.push(`${Z.t} · ${nm}: ${c[0]} → ${res}`);
    if(window.HW_SCRIPT&&Math.random()<.6){ const l=window.HW_SCRIPT.duo(other,st.names[other]); if(l) L(st,l) }
    st.i++; st.chooser=other; if(st.i>=st.zones.length&&!st.stuck){ st.over=true; if(st.trust>=2) give(2) } return push() }
  if(st.k==='story'){ if(a.a!=='pick'||from!==st.chooser) return; const N=st.E.nodes[st.node], ch=N&&N.ch&&N.ch[+a.i]; if(!ch) return;
    st.path.push(`${nm}: ${ch[0]}`); st.node=ch[1]; st.chooser=other; const NN=st.E.nodes[st.node]; if(!NN){ st.over=true; st.ending='— 이야기가 여기서 끝났어요 (연결된 장면이 없음)' } else if(NN.end){ st.over=true; st.ending=NN.end } return push() }
}
function hostTick(){
  const st=D.sess.st; if(!st||st.over) return;
  if(st.k==='fishc'){ if(!st.started){ st.cd--; if(st.cd<=0) st.started=true; return push() } st.left--; if(st.left<=0){ st.left=0; st.over=true; st.win=st.w[st.h]===st.w[st.g]?null:(st.w[st.h]>st.w[st.g]?st.h:st.g); L(st,`${st.names[st.h]} ${st.w[st.h]}kg · ${st.names[st.g]} ${st.w[st.g]}kg`) } push() }
  if(st.k==='farm'){ st.left--; st.plots.forEach(P=>{ if(P.s===2){ P.t--; if(P.t<=0) P.s=3 } }); if(st.left<=0){ st.left=0; st.over=true; L(st,'농사 끝!') } push() }
}

/* ---------------- 보상 ---------------- */
function rwCount(inc){ const k='hw-duo-rw-'+kday(); let n=0; try{ n=+localStorage.getItem(k)||0; if(inc) localStorage.setItem(k,String(n+1)) }catch(e){} return n }
function reward(st){
  const u=me(), win=st.win===u, lose=st.win&&st.win!==u, can=rwCount(false)<DAILY_RW, out=[];
  let gold=0; const items={};
  if(st.k==='duel'){ gold=win?150:50 }
  if(st.k==='cook'){ gold=win?120:st.win?40:80 }
  if(st.k==='fishc'){ gold=win?150:st.win?50:100; (st.fish[u]||[]).forEach(f=>items[f]=(items[f]||0)+1) }
  if(st.k==='fishco'){ gold=60; st.res.forEach(r=>{ if(r.f) items[r.f]=(items[r.f]||0)+1 }) }
  if(st.k==='jewel'){ gold=40; const nm=window.HW_QUAL?window.HW_QUAL.name(st.item,st.qi||0):st.item; if(API.itemInfo(nm)&&API.itemInfo(nm).slot) items[nm]=1 }
  if(st.k==='farm'){ gold=50; Object.assign(items,st.got) }
  if(st.k==='story'){ gold=100 }
  if(st.k==='explo'){ gold=80+st.trust*20; Object.assign(items,st.found) }
  if(can){ rwCount(true); if(gold){ API.addGold(gold); out.push(`${fmt(gold)} 글라디`) } if(Object.keys(items).length){ API.addItems(items); out.push(Object.entries(items).map(([k,v])=>`${k}×${v}`).join(', ')) } }
  const res=st.k==='duel'||st.k==='cook'||st.k==='fishc'?(win?'승리!':lose?'패배':'무승부'):'완료!';
  say(`${KINDS[st.k].n} ${res}${out.length?' · '+out.join(' · '):can?'':' · 오늘 보상 횟수를 다 썼어요'}`);
  SFX(win||!st.win?'win':'ok');
  const other=st.h===u?st.g:st.h; quest(other,st.k==='duel'?'duel':null); quest(other,'play');
  window.HW_ev&&window.HW_ev('duo_'+st.k,1);
}
function quest(other,key,force){ if(!key||!online()||!other) return; if(!force&&!(me()<other)) return;   /* 두 사람 중 한쪽만 올려서 두 번 세지 않게 */ rpc('hw_duo_bump',{p_other:other,p_key:key}).catch(()=>{}) }

/* ---------------- 타이밍 바 (요리 · 낚시 · 세공) ---------------- */
/* 타이밍 바 — 판정 차례(key)마다 한 번만 만들고, 화면이 다시 그려져도 같은 막대를 옮겨 붙여 계속 움직이게 함
   (예전: 방장이 1초마다 상태를 보내면 막대가 처음부터 다시 시작해서 낚시 대회 등에서 누를 수가 없었음) */
const TM={raf:0,el:null,on:false,key:null,node:null,fired:false,act:null,retry:0};
function stopTiming(){ cancelAnimationFrame(TM.raf); TM.on=false; clearTimeout(TM.retry) }
function resetTiming(){ stopTiming(); TM.key=null; TM.node=null; TM.fired=false; TM.act=null }
function timing(host,{speed=1,width=16,label='누르기'},cb,key){
  resetTiming(); const el=host; if(!el) return;
  const c=15+Math.random()*70;
  el.innerHTML=`<div class="duo-tm"><div class="duo-tm-bar"><i class="z" style="left:${c-width/2}%;width:${width}%"></i><i class="p" style="left:${c-width/4}%;width:${width/2}%"></i><b class="n"></b></div><button class="btn solid duo-tm-go" data-duotm>${esc(label)} <kbd>Space</kbd></button><small class="duo-tm-wait" hidden>판정 중…</small></div>`;
  TM.node=el.firstElementChild; TM.key=key||null;
  const n=el.querySelector('.n'); let x=0,dir=1,last=performance.now(); TM.on=true;
  const step=t=>{ if(!TM.on) return; const dt=Math.min(50,t-last); last=t; x+=dir*dt*.06*speed; if(x>=100){x=100;dir=-1} if(x<=0){x=0;dir=1} n.style.left=x+'%'; TM.raf=requestAnimationFrame(step) };
  TM.raf=requestAnimationFrame(step);
  TM.fire=()=>{ if(!TM.on) return; stopTiming(); TM.fired=true; const dist=Math.abs(x-c), q=dist<=width/4?1-dist/(width/4)*.1:dist<=width/2?.9-(dist-width/4)/(width/4)*.4:Math.max(0,.45-(dist-width/2)/40); SFX(q>=.9?'crit':q>=.5?'ok':'miss');
    const go=TM.node&&TM.node.querySelector('.duo-tm-go'), w=TM.node&&TM.node.querySelector('.duo-tm-wait'); if(go) go.disabled=true; if(w){ w.hidden=false; w.textContent=`${Math.round(q*100)}점 · 판정 중…` }
    cb(Math.round(q*100)/100) };
}
/* 보낸 판정이 상대(방장)에게 닿지 않았을 때를 대비해 3초마다 같은 판정을 다시 보냄 — 방장은 차례 번호(i)로 중복을 걸러냄 */
function tmAct(a){ TM.act=a; act(a); clearTimeout(TM.retry); const k=TM.key; const again=()=>{ if(!D.sess||TM.key!==k||!TM.fired||isHost()) return; act(a); TM.retry=setTimeout(again,3000) }; TM.retry=setTimeout(again,3000) }
document.addEventListener('click',e=>{ if(e.target.closest('[data-duotm]')&&TM.fire) TM.fire() });
document.addEventListener('keydown',e=>{ if(e.code==='Space'&&TM.on&&$('#hwDuo')&&!$('#hwDuo').hidden&&!/INPUT|TEXTAREA/.test((document.activeElement||{}).tagName)){ e.preventDefault(); TM.fire&&TM.fire() } });

/* ---------------- 데이터 ---------------- */
const FISH_C=['붕어','송어','유리피라미','이끼붕어'], FISH_R=['은어','백화송사리'];
const FARM_C=['감자','당근','밀','토마토','양배추'];
/* 2인 스토리: 관리자 패널 「2인 스토리」 탭에서 수정한 내용(HW.content.duoStory)이 있으면 그걸 씀 · 없으면 아래 기본 2편
   편집용 형식: [{t, nodes:[{id, w, t, ch:[{t, to}], end}]}] — 첫 장면부터 시작 */
const BUILTIN_OLD=[
 {t:'두 개의 시드',nodes:{
   s:{w:'엘리',t:'관리 구역 경보. 백색 바다 가장자리에서 정체불명의 신호가 잡혔어요. 둘이서 확인해 줄 수 있나요?',ch:[['신호를 따라 바닷가로 간다','a'],['먼저 기록 보관소에서 신호를 조회한다','b']]},
   a:{w:'',t:'하얀 모래 위에 반쯤 지워진 문장이 떠 있다. 「…세계의 첫 출력은…」 다음 글자가 깜박인다.',ch:[['손을 뻗어 문장을 이어 쓴다','c'],['문장을 건드리지 않고 사진처럼 기록한다','d']]},
   b:{w:'에코',t:'…그 신호는 내 거야. 아니, 내 거였어. 너희 둘이라면 찾을 수 있을지도.',ch:[['에코를 따라간다','c'],['엘리에게 보고한다','d']]},
   c:{w:'',t:'두 사람의 손이 겹치자 문장이 완성된다. 「언제나 인사다.」 바다가 잠깐 색을 되찾는다.',ch:[['서로에게 인사한다','e1'],['그대로 바다를 바라본다','e2']]},
   d:{w:'엘리',t:'기록 고마워요. 지워진 문장을 복원할 단서가 됐어요. …그런데, 신호가 하나 더 있네요.',ch:[['같이 다음 신호를 쫓는다','e2'],['오늘은 여기까지 하기로 한다','e1']]},
   e1:{end:'「첫 인사」 — 두 시드는 서로의 이름을 처음으로 불렀다.'},
   e2:{end:'「이어지는 출력」 — 바다 너머에서 또 하나의 문장이 떠올랐다.'}}},
 {t:'백색 바다의 등대',nodes:{
   s:{w:'마그',t:'오래된 등대에 불이 꺼졌다. 엔진 코어를 둘이 같이 돌려야 켜질 거다.',ch:[['한 명은 코어, 한 명은 렌즈를 맡는다','a'],['둘이 같이 코어부터 돌린다','b']]},
   a:{w:'',t:'렌즈가 돌아가자 바다 위로 빛의 길이 생긴다. 그 끝에 작은 섬이 보인다.',ch:[['빛의 길을 건넌다','c'],['등대 꼭대기에서 섬을 관찰한다','d']]},
   b:{w:'',t:'코어가 과열되며 경고음이 울린다. 서로의 숨소리가 들릴 만큼 가까이 붙어 있다.',ch:[['손을 잡고 끝까지 버틴다','c'],['한 발 물러나 출력을 낮춘다','d']]},
   c:{w:'파수꾼',t:'…지나가도 좋다. 둘이 함께라면.',ch:[['파수꾼에게 고개를 숙인다','e1'],['파수꾼에게 이름을 묻는다','e2']]},
   d:{w:'마그',t:'잘했다. 불은 켜졌고, 아무도 다치지 않았다. 그거면 됐다.',ch:[['마그에게 커피를 건넨다','e1'],['다음 등대 위치를 묻는다','e2']]},
   e1:{end:'「꺼지지 않는 불」 — 등대는 오늘 밤 두 사람의 이름으로 빛났다.'},
   e2:{end:'「빛의 길 너머」 — 아직 아무도 가 보지 않은 섬이 기다린다.'}}}
];
const BUILTIN=BUILTIN_OLD.map(E=>({t:E.t,nodes:Object.entries(E.nodes).map(([id,n])=>({id,w:n.w||'',t:n.t||'',ch:(n.ch||[]).map(c=>({t:c[0],to:c[1]})),end:n.end||''}))}));
function toMap(E){ const nodes={}; (E.nodes||[]).forEach(n=>{ if(n&&n.id) nodes[n.id]={w:n.w||'',t:n.t||'',end:n.end||'',ch:(n.ch||[]).filter(c=>c&&c.t).map(c=>[c.t,c.to])} }); return {t:E.t||'이야기',start:(E.nodes&&E.nodes[0]&&E.nodes[0].id)||'s',nodes} }
function stories(){ const C=HW.content&&HW.content.duoStory; return (Array.isArray(C)&&C.length?C:BUILTIN).map(toMap) }


/* ---------------- 화면 ---------------- */
function box(){ let el=$('#hwDuo'); if(!el){ el=document.createElement('div'); el.id='hwDuo'; el.className='hwduo'; el.hidden=true; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) } return el }
function render(){
  const el=box();
  if(D.sess){ const keep=TM.node&&TM.key?TM.node:null; if(keep&&keep.parentNode) keep.parentNode.removeChild(keep); el.hidden=false; el.innerHTML=sessHTML(); afterRender(keep); return }
  resetTiming();
  if(D.hub.open){ el.hidden=false; el.innerHTML=hubHTML(); return }
  el.hidden=true; el.innerHTML='';
}
function head(t,sub,x){ return `<div class="duo-hd"><div><small class="eyebrow">${esc(sub)}</small><b>${esc(t)}</b></div><button class="duo-x" data-duo="${x||'close'}" aria-label="닫기">✕</button></div>` }
function sessHTML(){
  const S=D.sess, st=S.st, K=KINDS[S.kind];
  const top=head(K.n,`${K.en} · ${K.tag} · ${S.peer.nick}님과`,'leave');
  if(!st) return `<div class="duo-card">${top}<p class="duo-note">상대를 기다리는 중…</p></div>`;
  const u=me(), o=u===st.h?st.g:st.h, N=st.names;
  let body='';
  if(st.k==='duel'){
    const bar=x=>`<div class="duo-pl ${st.turn===x&&!st.over?'turn':''}"><b>${esc(N[x])}${x===u?' (나)':''}</b><div class="duo-hp"><i style="width:${st.hp[x]}%"></i><span>${st.hp[x]} / 100</span></div><small>${st.b[x].guard?'방어 태세 ':''}${st.b[x].adv?'다시 던지기 준비 ':''}${st.bon[x]?`주사위 보정 +${st.bon[x]}`:''}</small></div>`;
    const my=st.turn===u&&!st.over;
    body=`<div class="duo-vs">${bar(u)}<em>VS</em>${bar(o)}</div>
      ${st.last&&st.last.dice?`<div class="duo-dice">${st.last.dice.map(d=>`<span>${d}</span>`).join('')}</div>`:''}
      ${st.over?'':my?`<div class="duo-acts"><button class="btn solid" data-duoa="atk">공격 <small>2d6 ×2</small></button><button class="btn" data-duoa="heavy">강공 <small>1d12 ×3 · 7 미만 빗나감</small></button><button class="btn" data-duoa="guard">방어 <small>다음 피해 절반 · HP 회복</small></button><button class="btn" data-duoa="reroll" ${st.cd[u]>0?'disabled':''}>다시 던지기 <small>${st.cd[u]>0?`${st.cd[u]}턴 뒤`:'턴 소모 없음'}</small></button></div>`:`<p class="duo-note">${esc(N[o])}님의 차례…</p>`}`;
  }
  if(st.k==='cook'){ const STG=['재료 손질','불 조절','플레이팅'], mine=st.sc[u]||[], i=mine.length;
    body=`<div class="duo-sc">${[u,o].map(x=>`<div><b>${esc(N[x])}${x===u?' (나)':''}</b><span>${(st.sc[x]||[]).map(v=>`<i>${v}</i>`).join('')||'—'}</span><em>${(st.sc[x]||[]).reduce((a,b)=>a+b,0)}점</em></div>`).join('')}</div>
      ${st.over?'':i<3?`<p class="duo-note">${i+1}단계 · <b>${STG[i]}</b> — 바늘이 가운데(진한 칸)에 올 때 누르세요</p><div id="duoTm"></div>`:'<p class="duo-note">상대가 끝내길 기다리는 중…</p>'}`; }
  if(st.k==='fishc'){ body=`<div class="duo-sc">${[u,o].map(x=>`<div><b>${esc(N[x])}${x===u?' (나)':''}</b><span>${st.n[x]}마리</span><em>${st.w[x]}kg</em></div>`).join('')}</div>
      <p class="duo-big">${st.started?`${st.left}초`:`시작까지 ${st.cd}`}</p>${!st.over&&st.started?'<div id="duoTm"></div>':''}`; }
  if(st.k==='fishco'){ const role=u===st.h?'미끼':'릴', done=st.cur[u]!=null;
    body=`<p class="duo-note">${Math.min(5,st.cast)} / 5번째 · 내 역할 <b>${role}</b> — 둘의 타이밍 평균이 85 이상이면 귀한 물고기</p>
      <div class="duo-res">${st.res.map((r,i)=>`<span class="${r.f?'':'miss'}">${i+1}. ${r.f?esc(r.f):'놓침'} <small>${r.q}</small></span>`).join('')}</div>
      ${st.over?'':done?'<p class="duo-note">상대를 기다리는 중…</p>':'<div id="duoTm"></div>'}`; }
  if(st.k==='jewel'){ const mineTurn=(st.phase==='polish'&&u===st.h&&st.p.length<3)||(st.phase==='finish'&&u===st.g&&st.f.length<3);
    body=`<p class="duo-note">만들 장신구 · <b>${esc(st.item)}</b> — ${esc(N[st.h])} 연마 3번 → ${esc(N[st.g])} 마무리 3번</p>
      <div class="duo-sc"><div><b>연마 · ${esc(N[st.h])}</b><span>${st.p.map(v=>`<i>${Math.round(v*100)}</i>`).join('')||'—'}</span></div><div><b>마무리 · ${esc(N[st.g])}</b><span>${st.f.map(v=>`<i>${Math.round(v*100)}</i>`).join('')||'—'}</span></div></div>
      ${st.over?'':mineTurn?'<div id="duoTm"></div>':`<p class="duo-note">${st.phase==='polish'?esc(N[st.h]):esc(N[st.g])}님 차례…</p>`}`; }
  if(st.k==='farm'){ const role=u===st.h?'심기':'물 주기';
    body=`<p class="duo-note">내 역할 <b>${role}</b> · 다 자란 작물은 누구나 수확 · <b>${st.left}초</b></p>
      <div class="duo-farm">${st.plots.map((P,i)=>`<button class="duo-plot s${P.s}" data-duoplot="${i}" ${st.over?'disabled':''}><b>${P.s===0?'빈 밭':P.s===1?`${esc(P.c)} 씨앗`:P.s===2?`자라는 중 ${P.t}`:`${esc(P.c)} 수확!`}</b><small>${P.s===0?(u===st.h?'눌러서 심기':'상대가 심어요'):P.s===1?(u===st.g?'눌러서 물 주기':'상대가 물을 줘요'):P.s===3?'눌러서 수확':''}</small></button>`).join('')}</div>
      <p class="duo-note">수확 ${Object.entries(st.got).map(([k,v])=>`${esc(k)}×${v}`).join(' · ')||'없음'}</p>`; }
  if(st.k==='explo'){ const Z=st.zones[st.i];
    body=`<div class="duo-story duo-explo"><small class="eyebrow">TWIN SURVEY · 구역 ${Math.min(st.i+1,st.zones.length)} / ${st.zones.length} · 호흡 ${st.trust}</small>
      <div class="duo-exmap">${st.zones.map((z,i)=>`<i class="${i<st.i?'done':i===st.i?'on':''}" title="${esc(z.t)}"></i>`).join('<b></b>')}</div>
      ${st.path.length?`<ol>${st.path.map(p=>`<li>${esc(p)}</li>`).join('')}</ol>`:''}
      ${st.stuck?`<div class="duo-sos"><b>SOS · ${esc(N[st.stuck])}님 조난</b><p>${st.stuck===u?'움직일 수 없어요. 상대가 구하러 오길 기다려요.':'동료가 갇혔어요! 구해야 다음 구역으로 갈 수 있어요.'}</p>${st.stuck!==u?'<button class="btn solid" data-duoa="rescue">구하러 가기</button>':''}</div>`
       :st.over?`<p class="duo-end">탐사 완료 — 찾은 것: ${Object.entries(st.found).map(([k,v])=>`${esc(k)}×${v}`).join(', ')||'없음'}</p>`
       :`<p><b>${esc(Z.t)}</b> ${esc(Z.d)}</p>${st.chooser===u?`<div class="duo-acts">${Z.ch.map((c,i)=>`<button class="btn ${i?'':'solid'}" data-duopick="${i}">${esc(c[0])}</button>`).join('')}</div>`:`<p class="duo-note">${esc(N[st.chooser])}님이 길을 고르는 중…</p>`}`}</div>`; }
  if(st.k==='story'){ const E=st.E, Nd=E.nodes[st.node]||{t:'',ch:[]};
    body=`<div class="duo-story"><small class="eyebrow">EPISODE · ${esc(E.t)}</small>${st.path.length?`<ol>${st.path.map(p=>`<li>${esc(p)}</li>`).join('')}</ol>`:''}
      ${st.over?`<p class="duo-end">${esc(st.ending)}</p>`:`<p>${Nd.w?`<b>${esc(Nd.w)}</b> `:''}${esc(Nd.t)}</p>
      ${st.chooser===u?`<div class="duo-acts">${Nd.ch.map((c,i)=>`<button class="btn ${i?'':'solid'}" data-duopick="${i}">${esc(c[0])}</button>`).join('')}</div>`:`<p class="duo-note">${esc(N[st.chooser])}님이 고르는 중…</p>`}`}</div>`; }
  const res=st.over?`<div class="duo-over"><b>${st.k==='duel'||st.k==='cook'||st.k==='fishc'?(st.win===u?'승리!':st.win?'패배':'무승부'):'완료!'}</b><small>보상은 하루 ${DAILY_RW}번까지 (오늘 ${Math.min(DAILY_RW,rwCount(false))}번 받음)</small><div class="duo-acts">${isHost()?'<button class="btn solid" data-duo="again">한 번 더</button>':''}<button class="btn" data-duo="leave">나가기</button></div></div>`:'';
  const giveup=st.k==='duel'&&!st.over?'<button class="btn sm ghost" data-duoa="giveup">항복</button>':'';
  return `<div class="duo-card">${top}<div class="duo-body">${body}${res}<div class="duo-log">${st.log.slice(-5).map(t=>`<div>${esc(t)}</div>`).join('')}</div>${giveup}</div></div>`;
}
function tmKey(st,u){
  if(!st||st.over) return null;
  if(st.k==='cook'){ const i=(st.sc[u]||[]).length; return i<3?'cook:'+i:null }
  if(st.k==='fishc') return st.started&&st.left>0?'fishc:'+(st.n[u]||0):null;
  if(st.k==='fishco') return st.cur[u]==null?'fishco:'+st.cast:null;
  if(st.k==='jewel'){ if(st.phase==='polish'&&u===st.h&&st.p.length<3) return 'jewel:p:'+st.p.length; if(st.phase==='finish'&&u===st.g&&st.f.length<3) return 'jewel:f:'+st.f.length; return null }
  return null;
}
function afterRender(keep){
  const st=D.sess&&D.sess.st, host=$('#duoTm'), u=me(), key=tmKey(st,u);
  if(!st||!host||!key){ resetTiming(); return }
  if(keep&&TM.key===key){ host.innerHTML=''; host.appendChild(keep); return }        /* 같은 차례 — 움직이던 막대 그대로 */
  if(st.k==='cook'){ const i=(st.sc[u]||[]).length; timing(host,{speed:1+i*.4,width:18-i*3,label:['손질!','불 조절!','담기!'][i]},q=>tmAct({a:'sc',v:q*100,i}),key) }
  if(st.k==='fishc'){ const n=st.n[u]||0; timing(host,{speed:1.3+Math.random(),width:16,label:'낚아채기!'},q=>{ const f=FISH_C[rnd(0,FISH_C.length-1)], w=Math.round((.3+q*2.2)*rnd(1,4)*10)/10; if(q<.2) say('놓쳤어요'); tmAct({a:'catch',w:q<.2?0:w,f:q<.2?null:f,i:n}) },key) }
  if(st.k==='fishco'){ const c=st.cast; timing(host,{speed:1.4,width:16,label:u===st.h?'미끼 던지기!':'릴 감기!'},q=>tmAct({a:'q',v:q,i:c}),key) }
  if(st.k==='jewel'){ const i=st.phase==='finish'?st.f.length:st.p.length; timing(host,{speed:1.2+i*.3,width:16,label:st.phase==='polish'?'연마!':'마무리!'},q=>tmAct({a:'q',v:q,i}),key) }
}

/* ---------------- 허브 (같이 하기 창) ---------------- */
function friendsOn(){ try{ return (window.HW_FRIENDS&&window.HW_FRIENDS.list())||[] }catch(e){ return [] } }
const QUESTS=[['duel','다이스 대결 3번',3],['play','2인 콘텐츠 5번',5],['raid','함께 협동 전투 승리 3번',3],['letter','교환 일기 3번',3]];
function hubHTML(){
  const H=D.hub, fl=friendsOn(); if(!H.peer&&fl[0]) H.peer=fl[0].uid;
  const P=fl.find(v=>v.uid===H.peer);
  const tabs=[['play','같이 하기'],['quest','단짝 퀘스트'],['letter','교환 일기'],['room','공동의 방']];
  let body='';
  if(!online()) body='<p class="duo-note">로그인하면 친구와 같이 할 수 있어요</p>';
  else if(!fl.length) body='<p class="duo-note">아직 친구가 없어요. 프로필에서 친구 신청을 해 보세요.</p>';
  else if(H.tab==='play'){
    body=`<div class="duo-kinds">${Object.entries(KINDS).map(([k,K])=>`<div class="duo-kind"><div><em>${K.tag}</em><b>${K.n}</b><small>${K.en}</small></div><p>${K.d}</p><button class="btn sm solid" data-duoinv="${k}" ${P&&P.on?'':'disabled'}>${P&&P.on?`${esc(P.nick)}님에게 신청`:'접속 중인 친구만'}</button></div>`).join('')}
      <div class="duo-kind"><div><em>전투</em><b>듀오 던전</b><small>Twin Sentinels</small></div><p>2인 전용 보스 「쌍둥이 감시자」. 상대에게 스킬을 쓰면 「유대」로 그 사람이 받는 다음 피해 50% 감소. 같은 라운드에 공격+지원이면 「합동 기술」.</p><button class="btn sm solid" data-duo="dungeon">협동 전투로 가기</button></div></div>
      <p class="duo-note">보상은 하루 ${DAILY_RW}번까지 받을 수 있어요 (오늘 ${Math.min(DAILY_RW,rwCount(false))}번)</p>`;
  }
  else if(H.tab==='quest'){
    const q=H.q; body=!q?'<p class="duo-note">불러오는 중…</p>':q.err?`<p class="duo-note">${esc(q.err)}</p>`:`<p class="duo-note">이번 주 (${esc(q.week)}) · ${esc(P?P.nick:'')}님과 함께 · 보상은 각자 한 번씩</p>
      <div class="duo-qs">${QUESTS.map(([k,n,need])=>{ const v=Math.min(need,+(q.prog||{})[k]||0), got=!!(q.claimed||{})[`${k}:${me()}`]; return `<div class="duo-q ${v>=need?'ok':''}"><b>${n}</b><div class="meter"><i style="width:${v/need*100}%"></i></div><span class="mono">${v} / ${need}</span><button class="btn sm ${v>=need&&!got?'solid':''}" data-duoclaim="${k}" data-need="${need}" ${v>=need&&!got?'':'disabled'}>${got?'받음':'300 글라디'}</button></div>` }).join('')}
      <div class="duo-q all"><b>모두 완료 보너스</b><span class="mono">각성 수액 ×2 · 500 글라디</span><button class="btn sm" data-duoclaim="all" data-need="1" ${(q.claimed||{})[`all:${me()}`]?'disabled':''}>${(q.claimed||{})[`all:${me()}`]?'받음':'받기'}</button></div></div>`;
  }
  else if(H.tab==='letter'){
    body=`<form class="duo-lf" data-duoletter><textarea name="b" maxlength="300" rows="3" placeholder="${esc(P?P.nick:'')}님에게 오늘의 일기 (300자 · 하루 첫 일기는 친밀도 +15)"></textarea><button class="btn solid">보내기</button></form>
      <div class="duo-letters">${H.letters==null?'<p class="duo-note">불러오는 중…</p>':H.letters.err?`<p class="duo-note">${esc(H.letters.err)}</p>`:H.letters.length?H.letters.map(l=>`<div class="duo-lt ${l.from_id===me()?'me':''}"><small>${l.from_id===me()?'나':esc(P?P.nick:'')} · ${esc(new Date(l.created_at).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))}</small><p>${esc(l.body)}</p></div>`).join(''):'<p class="duo-note">아직 주고받은 일기가 없어요</p>'}</div>`;
  }
  else if(H.tab==='room') body=roomHTML(P);
  return `<div class="duo-card wide">${head('같이 하기','DUO · 2인 콘텐츠','close')}
    <div class="duo-tools"><label>친구 <select data-duopeer>${fl.map(v=>`<option value="${esc(v.uid)}" ${v.uid===H.peer?'selected':''}>${esc(v.nick)}${v.on?' · 접속 중':''}${v.rel?` · ${esc(v.rel)}`:''}</option>`).join('')}</select></label>
      <div class="duo-tabs">${tabs.map(([k,l])=>`<button class="${H.tab===k?'on':''}" data-duotab="${k}">${l}</button>`).join('')}</div></div>
    <div class="duo-body">${body}</div></div>`;
}
function openHub(uid,tab){ D.hub.open=true; if(uid) D.hub.peer=uid; if(tab) D.hub.tab=tab; global(); loadTab(); render() }
function loadTab(){ const H=D.hub; if(!online()||!H.peer) return;
  if(H.tab==='quest'||H.tab==='room'){ H.q=null; rpc('hw_duo_get',{p_other:H.peer}).then(r=>{ H.q=r&&r.ok?r:{err:r&&r.reason==='notfriend'?'친구가 아니에요':'불러오지 못했어요'}; if(H.q.room) H.room=normRoom(H.q.room); render() }).catch(e=>{ H.q={err:'서버 준비가 안 됐어요 (관리자: setup.sql 17 실행)'}; render() }) }
  if(H.tab==='letter'){ H.letters=null; const x=me()<H.peer?me():H.peer, y=me()<H.peer?H.peer:me();
    HW.sb.from('hw_duo_letters').select('from_id,body,created_at').eq('a',x).eq('b',y).order('created_at',{ascending:false}).limit(40).then(({data,error})=>{ H.letters=error?{err:'서버 준비가 안 됐어요 (관리자: setup.sql 17 실행)'}:(data||[]); render() }) }
}

/* ---- 공동의 방 ---- */
const RW=8, RH=6;
function normRoom(r){ r=r&&typeof r==='object'?r:{}; return {items:Array.isArray(r.items)?r.items.slice(0,40):[],ret:r.ret&&typeof r.ret==='object'?r.ret:{}} }
function roomHTML(P){
  const H=D.hub; if(!H.q) return '<p class="duo-note">불러오는 중…</p>'; if(H.q.err) return `<p class="duo-note">${esc(H.q.err)}</p>`;
  const ok=P&&['연인','가족','약혼','부부'].includes(P.rel), R=H.room||normRoom(null);
  const pal=(API.furnList?API.furnList():[]).map(k=>({k,i:API.furnInfo(k)})).filter(x=>x.i&&x.i.free>0&&x.i.kind!=='rug'||x.i&&x.i.kind==='rug'&&x.i.free>0);
  const cells=[]; for(let y=0;y<RH;y++) for(let x=0;x<RW;x++) cells.push(`<button class="duo-rc" data-duorc="${x},${y}" style="grid-column:${x+1};grid-row:${y+1}" aria-label="${x},${y}"></button>`);
  const items=R.items.map((o,i)=>{ const I=API.furnInfo(o.f)||{w:1,h:1}; return `<button class="duo-ri ${H.rsel===i?'sel':''}" data-duori="${i}" title="${esc(o.f)}${o.o===me()?' · 내 가구':' · 상대 가구'}" style="grid-column:${o.x+1}/span ${I.w};grid-row:${o.y+1}/span ${I.h}">${API.furnSprite(o.f)}</button>` }).join('');
  return `<p class="duo-note">${ok?`${esc(P.nick)}님과 같이 꾸미는 방이에요. 내 보관함의 가구를 놓으면 방으로 옮겨지고, 뺄 때는 원래 주인에게 돌아가요.`:'공동의 방은 연인 · 가족 · 약혼 · 부부 관계에서만 꾸밀 수 있어요 (보기는 가능).'}</p>
   <div class="duo-room"><div class="duo-rg">${cells.join('')}${items}</div>
   ${ok?`<aside class="duo-rp"><small class="eyebrow">내 가구</small>${pal.length?pal.map(x=>`<button class="duo-pal ${H.rpal===x.k?'on':''}" data-duopal="${esc(x.k)}">${API.furnSprite(x.k)}<span>${esc(x.k)} <i>${x.i.free}</i></span></button>`).join(''):'<p class="duo-note">놓을 수 있는 가구가 없어요</p>'}
     ${H.rsel!=null&&R.items[H.rsel]?`<button class="btn sm" data-duo="rdel">선택한 가구 빼기</button>`:''}<button class="btn sm ghost" data-duo="rload">새로고침</button></aside>`:''}</div>`;
}
async function roomSave(){ const H=D.hub; try{ const r=await rpc('hw_duo_room_set',{p_other:H.peer,p_room:H.room}); if(!r||!r.ok){ say(r&&r.reason==='rel'?'공동의 방은 연인 · 가족 · 약혼 · 부부만 꾸밀 수 있어요':'저장하지 못했어요'); return false } return true }catch(e){ say('저장하지 못했어요'); return false } }
async function roomPlace(x,y){ const H=D.hub, k=H.rpal, I=k&&API.furnInfo(k); if(!I||I.free<=0) return;
  if(x+I.w>RW||y+I.h>RH) return say('방 밖으로 나가요');
  const R=H.room; if(I.kind!=='wall'&&R.items.some(o=>{ const J=API.furnInfo(o.f)||{w:1,h:1,kind:'floor'}; return J.kind===I.kind&&x<o.x+J.w&&x+I.w>o.x&&y<o.y+J.h&&y+I.h>o.y })) return say('그 자리에는 이미 가구가 있어요');
  R.items.push({f:k,x,y,o:me()}); API.furnAdd(k,-1); if(!(await roomSave())){ R.items.pop(); API.furnAdd(k,1) } H.rpal=null; render() }
async function roomDel(){ const H=D.hub, R=H.room, o=R.items[H.rsel]; if(!o) return; R.items.splice(H.rsel,1);
  if(o.o===me()) API.furnAdd(o.f,1); else (R.ret[o.o]=R.ret[o.o]||[]).push(o.f);
  if(!(await roomSave())){ R.items.splice(H.rsel,0,o); if(o.o===me()) API.furnAdd(o.f,-1); else R.ret[o.o].pop() } H.rsel=null; render() }
async function roomClaimReturns(){ const H=D.hub, R=H.room; if(!R) return; const mine=R.ret[me()]; if(!mine||!mine.length) return; const list=mine.slice(); R.ret[me()]=[];
  if(await roomSave()){ list.forEach(f=>API.furnAdd(f,1)); say(`공동의 방에서 뺀 가구 ${list.length}개가 보관함으로 돌아왔어요`) } else R.ret[me()]=list }

/* ---------------- 신청 알림 ---------------- */
function invitePop(){ const I=D.incoming; if(!I) return; let el=$('#hwDuoInv'); if(!el){ el=document.createElement('div'); el.id='hwDuoInv'; el.className='hwduo-inv'; document.body.appendChild(el) }
  el.hidden=false; el.innerHTML=`<small class="eyebrow">DUO · 같이 하기</small><b>${esc(I.nick)}님이 「${esc((KINDS[I.kind]||{}).n||'')}」을(를) 같이 하재요</b><div class="duo-acts"><button class="btn solid" data-duoans="1">수락</button><button class="btn" data-duoans="0">거절</button></div>` }
function closeInvitePop(){ const el=$('#hwDuoInv'); if(el) el.hidden=true }
function waitPop(){ const I=D.inv; let el=$('#hwDuoInv'); if(!el){ el=document.createElement('div'); el.id='hwDuoInv'; el.className='hwduo-inv'; document.body.appendChild(el) }
  el.hidden=false; el.innerHTML=`<small class="eyebrow">DUO · 신청 중</small><b>${esc(I.nick)}님에게 「${esc(KINDS[I.kind].n)}」 신청을 보냈어요</b><div class="duo-acts"><button class="btn" data-duo="cancelinv">취소</button></div>` }
function closeWait(){ closeInvitePop() }

/* ---------------- 입력 ---------------- */
document.addEventListener('click',async e=>{
  if(HW.editMode) return;
  const t=e.target.closest('[data-duo],[data-duoa],[data-duoinv],[data-duotab],[data-duoans],[data-duopick],[data-duoplot],[data-duoclaim],[data-duopal],[data-duorc],[data-duori],[data-hwduo]'); if(!t) return;
  const d=t.dataset;
  if(d.hwduo!=null){ e.preventDefault(); window.HW_FRIENDWIN&&window.HW_FRIENDWIN.close&&window.HW_FRIENDWIN.close(); openHub(d.hwduo||null,d.tab||null); return }
  if(d.duoans!=null) return answer(d.duoans==='1');
  if(d.duo==='cancelinv') return cancelInvite();
  if(d.duo==='close'){ D.hub.open=false; render(); return }
  if(d.duo==='leave'){ endSession(false); return }
  if(d.duo==='again'){ if(isHost()){ D.rw=false; init() } return }
  if(d.duo==='dungeon'){ D.hub.open=false; render(); openDungeon(); return }
  if(d.duo==='rdel') return roomDel();
  if(d.duo==='rload'){ loadTab(); return }
  if(d.duoa){ act({a:d.duoa}); return }
  if(d.duoinv){ const P=friendsOn().find(v=>v.uid===D.hub.peer); if(P){ D.hub.open=false; render(); invite(P.uid,P.nick,d.duoinv) } return }
  if(d.duotab){ D.hub.tab=d.duotab; D.hub.rsel=null; D.hub.rpal=null; loadTab(); render(); if(d.duotab==='room') setTimeout(roomClaimReturns,800); return }
  if(d.duopick!=null){ act({a:'pick',i:+d.duopick}); return }
  if(d.duoplot!=null){ const st=D.sess&&D.sess.st, P=st&&st.plots[+d.duoplot]; if(!P) return; act({a:P.s===0?'plant':P.s===1?'water':'harvest',i:+d.duoplot}); return }
  if(d.duoclaim){ const H=D.hub; t.disabled=true; try{ const r=await rpc('hw_duo_claim',{p_other:H.peer,p_key:d.duoclaim,p_need:+d.need||1});
      if(r&&r.ok){ if(d.duoclaim==='all'){ API.addGold(500); API.addItems({'각성 수액':2}); say('모두 완료 보너스 — 500 글라디 · 각성 수액 ×2') } else { API.addGold(300); say('단짝 퀘스트 보상 300 글라디') } SFX('win') }
      else say(r&&r.reason==='need'?'아직 목표를 채우지 않았어요':r&&r.reason==='done'?'이미 받았어요':'받을 수 없어요') }catch(x){ say('받지 못했어요') } loadTab(); return }
  if(d.duopal){ D.hub.rpal=D.hub.rpal===d.duopal?null:d.duopal; D.hub.rsel=null; render(); return }
  if(d.duori!=null){ if(D.hub.rpal) return; D.hub.rsel=D.hub.rsel===+d.duori?null:+d.duori; render(); return }
  if(d.duorc){ if(!D.hub.rpal) return; const [x,y]=d.duorc.split(',').map(Number); roomPlace(x,y); return }
});
document.addEventListener('change',e=>{ const s=e.target.closest('[data-duopeer]'); if(!s) return; D.hub.peer=s.value; D.hub.rsel=null; D.hub.rpal=null; D.hub.room=null; loadTab(); render() });
document.addEventListener('submit',async e=>{ const f=e.target.closest('[data-duoletter]'); if(!f) return; e.preventDefault(); const b=f.b.value.trim(); if(!b) return;
  const btn=f.querySelector('button'); btn.disabled=true;
  try{ const r=await rpc('hw_duo_letter',{p_to:D.hub.peer,p_body:b}); if(r&&r.ok){ say(r.aff?'일기를 보냈어요 — 친밀도 +15':'일기를 보냈어요'); quest(D.hub.peer,'letter',true); f.b.value=''; window.HW_FRIENDS&&window.HW_FRIENDS.reload&&window.HW_FRIENDS.reload() } else say(r&&r.reason==='slow'?'오늘은 너무 많이 보냈어요':'보내지 못했어요') }catch(x){ say('보내지 못했어요 (관리자: setup.sql 17 실행)') }
  btn.disabled=false; loadTab() });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&D.hub.open&&!D.sess){ D.hub.open=false; render() } });
function openDungeon(){ const idx=(()=>{ try{ for(let i=0;i<20;i++){ API.setCo(i); const c=API.tbCtx().coop; if(c&&c.duo) return i } }catch(x){} return 0 })(); API.setCo(idx); API.go('coop'); setTimeout(()=>say('듀오 던전 「쌍둥이 감시자」 — 친구 한 명을 초대한 뒤 출발하세요'),300) }

/* 협동 전투 승리 → 같이 싸운 친구와 단짝 퀘스트 「함께 협동 전투 승리」 */
if(window.HW_ev){ const prev=window.HW_ev; window.HW_ev=function(name,n,x){ try{ if(name==='battle_win'&&online()){ (API.party()||[]).filter(p=>p&&!p.me&&p.uid).forEach(p=>quest(p.uid,'raid')) } }catch(e){} return prev.apply(this,arguments) } }
if(HW.on){ HW.on('playerLoaded',()=>setTimeout(global,1500)) }
setTimeout(global,4000);
window.HW_DUO={open:openHub,invite,get session(){return D.sess},kinds:KINDS,builtinStories:()=>JSON.parse(JSON.stringify(BUILTIN))};
})();
