/* =====================================================
   HELLO WORLD — 탐사 성도(星圖) · 단체 원정 · 조난 구조 · 누적 데미지 · 대기 스크립트
   ─ HW_SCRIPT   : 기다리는 동안 뜨는 한마디 (친구 친밀도 · 관계에 따라 대사가 달라짐)
   ─ HW_DMGNET   : 보스를 잡을 때 내 피해를 서버 누적 데미지에 더함 (SQL 21 hw_dmg_add)
   ─ HW_EXUI     : 탐사 화면 위 성도 지도 · 단체 원정 · 친구 SOS 구조 / 협력 전투 화면의 누적 데미지 순위
   서버 기능은 SQL 21번(setup.sql)을 실행해야 동작 — 실행 전에는 안내 문구만 나옴
   의존: game.js(HW_API) · hw-core.js(HW) · friends.js(HW_FRIENDS) · progress.js(HW_PX, HW_JOBNAME)
===================================================== */
(function(){
'use strict';
if(window.HW_EXUI) return;
const API=window.HW_API, HW=window.HW;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');
const say=m=>{ try{ API.toast(m) }catch(e){} };
const SFX=n=>{ try{ window.SFX&&window.SFX(n) }catch(e){} };
const online=()=>!!(HW&&HW.online&&HW.sb&&HW.user);
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const mmss=ms=>{ ms=Math.max(0,ms); const s=Math.ceil(ms/1000), h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return h?`${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`:`${m}:${String(x).padStart(2,'0')}` };
const jobN=j=>j?(window.HW_JOBNAME?window.HW_JOBNAME(j):j):'무직';
async function rpc(n,a){ const {data,error}=await HW.sb.rpc(n,a||{}); if(error) throw error; return data }
const noSql=e=>/function|does not exist|schema cache|PGRST202/i.test(String(e&&(e.message||e.code)||e));
const SQL_MSG='서버에 SQL 21번이 아직 적용되지 않았어요 (관리자: setup.sql 21번 실행)';

/* =====================================================
   1) 대기 스크립트 — 친밀도 단계별 대사
   단계: 0 처음 보는 사이(친구 아님) · 1 서먹 (친밀도 Lv.1) · 2 친구 (Lv.2~3) · 3 단짝 (Lv.4~6) · 4 소울 (Lv.7+) · 5 연인/약혼/부부
===================================================== */
const TIER_N=['낯선 동료','서먹한 사이','친구','단짝','소울메이트','소중한 사람'];
function tierOf(uid){
  try{ const L=window.HW_FRIENDS&&window.HW_FRIENDS.list?window.HW_FRIENDS.list():[]; const v=L.find(x=>x.uid===uid); if(!v) return 0;
    if(v.rel&&/연인|약혼|부부|결혼/.test(v.rel)) return 5;
    return v.lvl>=7?4:v.lvl>=4?3:v.lvl>=2?2:1 }catch(e){ return 0 }
}
function bestFriend(){ try{ const L=(window.HW_FRIENDS&&window.HW_FRIENDS.list?window.HW_FRIENDS.list():[]).slice().sort((a,b)=>(b.aff||0)-(a.aff||0)); return L[0]||null }catch(e){ return null } }
const LINES={
  battle:[
    ['{p}: 차례 넘깁니다. 잘 부탁드려요.','{p}: 저 보스, 생각보다 단단하네요.','{p}: 체력 확인하면서 가요.','{p}: 제 차례 끝났어요.'],
    ['{p}: 음… 제가 먼저 갈게요.','{p}: 괜찮으세요? 회복 필요하면 말해요.','{p}: 패턴 보고 피해요!','{p}: 아직 손이 좀 어색하네요.'],
    ['{p}: 좋아, 내가 길 열게!','{p}: 다음 턴에 같이 몰아치자.','{p}: 너 방금 그거 멋있었다.','{p}: 버텨! 거의 다 왔어.'],
    ['{p}: 뒤는 나한테 맡겨.','{p}: 우리 이거 눈 감고도 깨겠다 ㅋㅋ','{p}: 또 너랑이라 든든하네.','{p}: 저번처럼만 하자, 응?'],
    ['{p}: 말 안 해도 알지? 간다.','{p}: 네가 쓰러지면 내가 일으킬게. 늘 그랬듯이.','{p}: 이 정도 보스쯤이야, 우리 둘이면.','{p}: 숨 맞춰. 하나, 둘—'],
    ['{p}: 다치지 마. 진짜로.','{p}: 끝나면 같이 집에 가자.','{p}: 네 앞은 내가 막을게.','{p}: …방금 나 걱정했지? 다 보여.']
  ],
  duo:[
    ['{p}: 이쪽으로 가 볼까요?','{p}: 지도가 맞는지 모르겠네요.'],
    ['{p}: 발밑 조심하세요.','{p}: 생각보다 넓네요, 여기.'],
    ['{p}: 와, 여기 경치 좋다!','{p}: 다음 갈림길은 네가 골라.'],
    ['{p}: 너랑 오니까 길 잃어도 안 무섭다.','{p}: 저기서 사진 찍자. 기념으로.'],
    ['{p}: 이 길 끝에 뭐가 있든, 같이 보면 돼.','{p}: 우리 탐사 일지 벌써 몇 권째야?'],
    ['{p}: 손 잡아. 여기 미끄러워.','{p}: 나중에 여기 둘이 다시 오자.']
  ],
  radio:[
    ['{p}: 신호 양호. 계속 진행해요.','{p}: 바람이 좀 세네요.'],
    ['{p}: 이상 없어요. 조금만 더 가 볼게요.','{p}: 근처에서 발자국을 봤어요.'],
    ['{p}: 여기 버섯 엄청 많아! 좀 챙겨 갈게.','{p}: 돌아가면 같이 밥 먹자.'],
    ['{p}: 너 주려고 예쁜 돌 하나 주웠어.','{p}: 여기 노을 진짜 예쁘다. 보여 주고 싶네.'],
    ['{p}: 무전 들려? 그냥 목소리 듣고 싶어서.','{p}: 네가 알려 준 길로 왔어. 역시 정확하네.'],
    ['{p}: 보고 싶어서 일찍 돌아갈래.','{p}: 별 떨어지는 거 봤어. 소원 빌었어, 네 거로.']
  ],
  npc:['오르: 탐사대 위치 확인. 이상 없음.','오르: 백화 농도가 조금 올라갔어요. 조심하세요.','하루: 다들 무사하지? 보급품 챙겼어?','오르: 무전 감도 양호. 계속 진행하세요.','탐사대: 길이 갈라져요. 표식을 남기고 갑니다.','탐사대: 쉬는 중. 물 한 모금 마시고 출발할게요.','오르: 이 근처는 기록이 거의 없어요. 새로 써 주세요.'],
  exped:[
    ['{p}: 대열 유지할게요.','{p}: 보급품 확인 완료.'],
    ['{p}: 제가 앞장설까요?','{p}: 다들 체력 괜찮아요?'],
    ['{p}: 이 원정 끝나면 다 같이 한잔하자!','{p}: 지도 내가 들고 있을게.'],
    ['{p}: 너 오른쪽 맡아, 난 왼쪽.','{p}: 너만 믿고 왔다 진짜.'],
    ['{p}: 이 팀이면 어디든 가겠다.','{p}: 우리 원정 기록 또 갱신하자.'],
    ['{p}: 춥지? 내 목도리 써.','{p}: 위험하면 내 뒤로 와.']
  ]
};
function line(kind,uid,name){ const t=tierOf(uid), pool=(LINES[kind]||[])[t]||[]; if(!pool.length) return ''; return pick(pool).replace(/\{p\}/g,name||'동료') }
const SCRIPT={
  tier:uid=>tierOf(uid), tierName:uid=>TIER_N[tierOf(uid)],
  battle:(uid,name)=>line('battle',uid,name),
  duo:(uid,name)=>line('duo',uid,name),
  exped:(uid,name)=>line('exped',uid,name),
  /* 혼자 보낸 탐사대의 무전: 가장 친한 친구가 같이 따라간 것처럼 (없으면 NPC) — 20초마다 바뀜 */
  explore(route,j){ const f=bestFriend(), slot=Math.floor(Date.now()/20000)+(j||0)*7;
    if(f&&slot%3!==0){ const pool=LINES.radio[tierOf(f.uid)]||LINES.radio[1]; return `[무전 · ${route}] `+pool[slot%pool.length].replace(/\{p\}/g,f.nick) }
    return `[무전 · ${route}] `+LINES.npc[slot%LINES.npc.length] }
};
window.HW_SCRIPT=SCRIPT;
setInterval(()=>{ document.querySelectorAll('[data-exradio]').forEach(el=>{ const j=+el.dataset.exradio; try{ const r=(API.exRuns()||[])[j]; if(r) el.textContent=SCRIPT.explore(r.n,j) }catch(e){} }) },20000);

/* =====================================================
   2) 누적 데미지 (개인별)
===================================================== */
const DM={top:null,mine:null,at:0,err:null};
const LG={busy:false,oldSql:false,
  key:k=>'hw-dmg-'+k+'-'+((HW.user&&HW.user.id)||'me'),
  read(k){ try{ const v=JSON.parse(localStorage.getItem(LG.key(k))||'[]'); return Array.isArray(v)?v:[] }catch(e){ return [] } },
  write(k,v){ try{ localStorage.setItem(LG.key(k),JSON.stringify(v)) }catch(e){} },
  async flush(){ if(LG.busy||!online()) return; LG.busy=true;
    try{ for(let i=0;i<60;i++){ const q=LG.read('q'); if(!q.length) break; const e=q[0]; let r;
      try{ r=await rpc('hw_dmg_rec',{p_d:e.d,p_boss:e.b,p_win:!!e.w}) }
      catch(x){ if(!noSql(x)) break; LG.oldSql=true; if(!e.w) { LG.write('q',[...q.slice(1),e]); if(q.every(y=>!y.w)) break; continue }   /* SQL 24 전: 이긴 전투만 예전 방식으로 보내고, 진 전투는 보관 */
        try{ r=await rpc('hw_dmg_add',{p_d:e.d,p_boss:e.b}) }catch(y){ break } if(r&&r.reason==='fast') break }
      if(r&&(r.ok||r.reason==='zero')){ LG.write('q',LG.read('q').filter(y=>!(y.at===e.at&&y.d===e.d))); DM.at=0 } else break }
    }finally{ LG.busy=false } } };
setInterval(()=>LG.flush(),25000);
window.HW_DMGNET={
  /* 먼저 이 브라우저에 적어 두고 서버로 보냄 → 연결이 끊기거나 너무 빨리 이어 싸워 거절돼도 나중에 다시 보냄 */
  add(d,boss,res,x){ if(!(d>0)) return; const e={d:Math.round(d),b:String(boss||'').slice(0,40),w:res!=='lose'&&res!=='quit',res:res||'win',n:(x&&x.n)||1,r:(x&&x.r)||0,at:Date.now()};
    LG.log=[e,...LG.read('log')].slice(0,30); LG.write('log',LG.log); if(online()){ LG.write('q',[...LG.read('q'),e].slice(-60)); LG.flush() } },
  log:()=>LG.read('log')
};
async function dmgLoad(force){
  if(!online()){ DM.err='login'; return }
  if(!force&&Date.now()-DM.at<30000&&DM.top) return;
  try{ const [t,m]=await Promise.all([rpc('hw_dmg_top'),rpc('hw_dmg_mine')]); DM.top=t||[]; DM.mine=m||null; DM.err=null; DM.at=Date.now() }
  catch(e){ DM.err=noSql(e)?'sql':'net' }
}
function dmgHTML(){
  if(DM.err==='login') return '<p class="dm-note">로그인하면 누적 데미지가 기록돼요.</p>';
  if(DM.err==='sql') return `<p class="dm-note">${SQL_MSG}</p>`;
  if(DM.err==='net') return '<p class="dm-note">순위를 불러오지 못했어요. 잠시 뒤 새로고침하세요.</p>';
  if(!DM.top) return '<p class="dm-note">불러오는 중…</p>';
  const m=DM.mine||{}, top=DM.top.slice(0,10), max=Math.max(1,...top.map(r=>+r.total||0));
  return `<div class="dm-me"><div><small>내 누적</small><b>${fmt(m.total)}</b></div><div><small>순위</small><b>${m.total?fmt(m.rank)+'위':'—'}</b></div><div><small>처치</small><b>${fmt(m.kills)}</b></div><div><small>한 전투 최고</small><b>${fmt(m.best)}</b></div></div>
    <ol class="dm-top">${top.length?top.map((r,i)=>`<li class="${r.me?'me':''}"><span class="mono">${i+1}</span><b>${esc(r.nick||'이름 없는 시드')}</b><i><em style="width:${Math.round((+r.total||0)/max*100)}%"></em></i><span class="mono">${fmt(r.total)}</span></li>`).join(''):'<li class="dm-empty">아직 기록이 없어요. 보스를 잡으면 첫 기록이 남아요.</li>'}</ol>`;
}
function coop(c){
  let box=document.getElementById('coDmg');
  if(!box){ const after=document.getElementById('coDrops')||document.querySelector('#coop .co-head'); if(!after) return;
    after.insertAdjacentHTML('afterend','<section class="co-dmg" id="coDmg" aria-label="누적 데미지 순위"></section>'); box=document.getElementById('coDmg') }
  const draw=()=>{ box.innerHTML=`<div class="dm-h"><small class="eyebrow">DAMAGE LEDGER · 누적 데미지</small><span><button class="btn sm ghost" data-dmg="reload">새로고침</button>${HW.isAdmin?'<button class="btn sm ghost dm-reset" data-dmg="reset">전체 초기화</button>':''}</span></div>
    <p class="dm-note">이기든 지든 전투가 끝나면 그 전투에서 내가 넣은 피해가 더해져요. 전투 중에는 오른쪽 「피해 기여」 창에서 파티원별 피해를 볼 수 있어요.</p>${dmgHTML()}${logHTML()}` };
  draw(); dmgLoad(false).then(draw);
}
/* 내 최근 전투 기록 (이 브라우저에 남는 기록 · 최근 30전투 중 10개) */
function logHTML(){ const L=LG.read('log').slice(0,10), wait=LG.read('q').length; if(!L.length) return '';
  const R={win:'승리',lose:'패배',quit:'중단'};
  return `<div class="dm-log"><small class="eyebrow">MY BATTLES · 내 최근 전투${wait?` · 서버로 보내는 중 ${wait}건`:''}</small><ol>${L.map(e=>{ const t=new Date(e.at); return `<li class="${e.res}"><span class="mono">${t.getMonth()+1}.${t.getDate()} ${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}</span><b>${esc(e.b)}</b><small>${R[e.res]||'승리'}${e.n>1?` · ${+e.n}인`:''}${e.r?` · ${+e.r}라운드`:''}</small><span class="mono">${fmt(e.d)}</span></li>` }).join('')}</ol></div>` }
async function dmgReset(){
  if(!HW.isAdmin) return;
  const b=document.querySelector('[data-dmg="reset"]'); if(b&&!b.dataset.arm){ b.dataset.arm='1'; b.textContent='한 번 더 누르면 모두 0으로 (되돌릴 수 없음)'; setTimeout(()=>{ if(b.isConnected){ delete b.dataset.arm; b.textContent='전체 초기화' } },4000); return }
  try{ const r=await rpc('hw_dmg_reset'); if(r&&r.ok){ say(`누적 데미지를 초기화했어요 (${fmt(r.n)}명)`); await dmgLoad(true); const b=document.getElementById('coDmg'); if(b) coop() } else say('관리자만 초기화할 수 있어요') }
  catch(e){ say(noSql(e)?SQL_MSG:'초기화하지 못했어요') }
}

/* =====================================================
   3) 조난 구조 (SOS)
===================================================== */
const SOS={list:[],at:0,seen:new Set(),err:null};
async function sosPost(j){
  if(!online()) return say('로그인해야 친구에게 구조 요청을 보낼 수 있어요');
  const r=(API.exRuns()||[])[j]; if(!r||!r.stuck) return;
  try{ const x=await rpc('hw_sos_post',{p_place:r.n}); if(x&&x.ok){ API.exSetSos(j,x.id); say('친구들에게 구조 요청을 보냈어요. 친구가 「탐사」 화면에서 구해 줄 수 있어요'); SFX('ok') } }
  catch(e){ say(noSql(e)?SQL_MSG:'구조 요청을 보내지 못했어요') }
}
async function sosCheckMine(){
  if(!online()) return; const runs=(API.exRuns&&API.exRuns())||[]; if(!runs.some(r=>r.stuck&&r.sos)) return;
  try{ const L=await rpc('hw_sos_mine'); (L||[]).forEach(x=>{ if(x.rescued_at&&API.exRescued(x.id,x.rescuer||'친구')){ say(`${x.rescuer||'친구'}님이 구조해 줬어요!`); SFX('win') } }) }catch(e){}
}
async function sosLoad(){
  if(!online()) return;
  try{ SOS.list=await rpc('hw_sos_list')||[]; SOS.err=null; SOS.at=Date.now();
    const fresh=SOS.list.filter(x=>!SOS.seen.has(x.id)); fresh.forEach(x=>SOS.seen.add(x.id));
    if(fresh.length&&SOS.boot) say(`친구 ${fresh[0].nick||''}님이 「${fresh[0].place||'탐사지'}」에서 조난됐어요 — 생활 › 탐사에서 구할 수 있어요`);
    SOS.boot=true }
  catch(e){ SOS.err=noSql(e)?'sql':'net' }
}
async function sosRescue(id){
  try{ const r=await rpc('hw_sos_rescue',{p_id:id});
    if(r&&r.ok){ if(r.reward){ API.addGold(200); API.addItems({'약초':2}) } say(`${r.nick||'친구'}님을 구조했어요!${r.reward?' 구조 보상 200 글라디 · 약초×2':' (오늘 구조 보상은 5번까지)'} · 친밀도 +15`); SFX('win'); window.HW_ev&&window.HW_ev('rescue',1); window.HW_FRIENDS&&window.HW_FRIENDS.reload&&window.HW_FRIENDS.reload() }
    else say(r&&r.reason==='gone'?'이미 다른 친구가 구조했어요':'친구만 구조할 수 있어요') }
  catch(e){ say(noSql(e)?SQL_MSG:'구조하지 못했어요') }
  await sosLoad(); refresh();
}

/* =====================================================
   4) 단체 원정 (2~4명)
===================================================== */
const ZONES=[
  {k:'ash',n:'잿빛 고원 횡단',m:30,lv:1,g:300,d:'바람이 모든 소리를 지우는 고원. 길을 잃지 않게 서로 줄을 묶고 건너요.',loot:[['철광석',2,4],['석탄',1,3],['지도 조각',1,2]]},
  {k:'obs',n:'가라앉은 관측소',m:45,lv:8,g:500,d:'물에 잠긴 옛 천문대. 망원경 아래에 별가루가 쌓여 있어요.',loot:[['은광석',2,3],['별가루',1,2],['고대 파편',1,2]]},
  {k:'root',n:'백화의 뿌리',m:60,lv:15,g:800,d:'백화가 처음 피어난 지하. 혼자서는 절대 돌아올 수 없다는 곳.',loot:[['백화 결정',1,2],['금광석',2,3],['비취 원석',0,1]]},
  {k:'tomb',n:'별의 무덤',m:90,lv:25,g:1200,d:'떨어진 별들이 식어 가는 분지. 성도의 가장 바깥 고리.',loot:[['별빛 수정',1,2],['미스릴광석',1,2],['월장석 원석',0,1],['고대 파편',2,2]]}
];
const zoneOf=n=>ZONES.find(z=>z.n===n)||ZONES[0];
const XP={list:null,err:null,at:0,busy:false,line:{}};
const myLv=()=>window.HW_PX?window.HW_PX.lv:1;
const myJob=()=>{ try{ return window.HW_PX.jobs().c||'' }catch(e){ return '' } };
const myCut=()=>{ try{ const c=+API.exCut(); return c>0?Math.max(.4,Math.min(1,Math.round(c*1000)/1000)):1 }catch(e){ return 1 } };
const cutTxt=c=>c<.999?`${Math.round((1-c)*100)}% 단축`:'단축 없음';
/* SQL 22(시간 단축)가 있으면 내 단축 배율도 같이 보내고, 없으면 예전 방식으로 */
async function rpcCut(fn,args){ try{ return await rpc(fn,{...args,p_cut:myCut()}) }catch(e){ if(noSql(e)) return await rpc(fn,args); throw e } }
async function xpLoad(){
  if(!online()){ XP.err='login'; return }
  try{ XP.list=await rpc('hw_exped_list')||[]; XP.err=null; XP.at=Date.now() }catch(e){ XP.err=noSql(e)?'sql':'net' }
}
async function xpDo(fn,args,okMsg){
  if(XP.busy) return; XP.busy=true;
  try{ const r=(fn==='hw_exped_create'||fn==='hw_exped_join')?await rpcCut(fn,args):await rpc(fn,args); if(r&&r.ok){ okMsg&&say(okMsg); SFX('ok') } else say(({busy:'이미 다른 원정에 참여 중이에요',full:'원정대가 가득 찼어요 (4명)',gone:'이미 출발했거나 해산된 원정이에요',few:'2명 이상 모여야 출발할 수 있어요',host:'대장만 출발할 수 있어요',running:'출발한 원정에서는 나갈 수 없어요',member:'원정대원만 구할 수 있어요',none:'구할 대원이 없어요',login:'로그인해야 해요'})[r&&r.reason]||'처리하지 못했어요'); return r }
  catch(e){ say(noSql(e)?SQL_MSG:'서버에 연결하지 못했어요') }
  finally{ XP.busy=false; await xpLoad(); refresh() }
}
async function xpClaim(id){
  if(XP.busy) return; XP.busy=true;
  try{ const r=await rpc('hw_exped_claim',{p_id:id});
    if(!r||!r.ok){ say(r&&r.reason==='wait'?'아직 원정이 끝나지 않았어요':'이미 보상을 받았어요'); return }
    const Z=zoneOf(r.zone), mul=1+.25*((+r.n||1)-1), half=!!r.trapped, got={};
    const roll=()=>Z.loot.forEach(([k,a,b])=>{ const v=rnd(a,b); if(v>0) got[k]=(got[k]||0)+v });
    roll(); if(r.rescued) roll();
    Object.keys(got).forEach(k=>{ got[k]=Math.max(half?0:1,Math.round(got[k]*mul*(half?.5:1))); if(!got[k]) delete got[k] });
    const g=Math.round(Z.g*mul*(half?.5:1)*(r.rescued?1.2:1));
    API.addGold(g); API.addItems(got);
    say(`「${Z.n}」 원정 귀환! ${fmt(g)} 글라디 · ${Object.entries(got).map(([k,v])=>`${k}×${v}`).join(', ')||'전리품 없음'}${half?' (조난된 채 귀환 — 절반)':r.rescued?' (구조 성공 보너스)':''}`);
    SFX('win'); window.HW_ev&&window.HW_ev('exped',1); try{ HW.savePlayer&&HW.savePlayer() }catch(e){}
  }catch(e){ say(noSql(e)?SQL_MSG:'보상을 받지 못했어요') }
  finally{ XP.busy=false; await xpLoad(); refresh() }
}
function xpMine(){ return (XP.list||[]).find(e=>e.mine) }
function xpLine(E){ const mem=(E.mem||[]).filter(m=>!m.me); if(!mem.length) return ''; const slot=Math.floor(Date.now()/15000);
  if(XP.line[E.id]&&XP.line[E.id].slot===slot) return XP.line[E.id].t;
  const m=mem[slot%mem.length], uid=(()=>{ try{ const f=(window.HW_FRIENDS.list()||[]).find(v=>v.nick===m.nick); return f&&f.uid }catch(e){ return null } })();
  const t=SCRIPT.exped(uid,m.nick); XP.line[E.id]={slot,t}; return t }
function xpCard(E){
  const Z=zoneOf(E.zone), now=Date.now(), end=E.ends_at?Date.parse(E.ends_at):0, trap=E.trap_at?Date.parse(E.trap_at):0, done=E.state==='run'&&now>=end;
  const trapped=E.state==='run'&&trap&&now>=trap&&!E.rescued_by&&E.trap_nick;
  const mem=(E.mem||[]).map(m=>`<span class="xp-mem ${m.me?'me':''} ${trapped&&m.nick===E.trap_nick?'sos':''}"><b>${esc(m.nick||'시드')}</b><small>${esc(jobN(m.job))}${m.cut&&m.cut<.999?` · ${cutTxt(+m.cut)}`:''}</small></span>`).join('')+Array.from({length:Math.max(0,4-(E.mem||[]).length)},()=>'<span class="xp-mem empty">빈 자리</span>').join('');
  let st='', acts='';
  if(E.state==='open'){ st=`대원 모집 중 · ${(E.mem||[]).length}/4 · 2명부터 출발`;
    acts=E.host?`<button class="btn solid sm" data-xp="start:${E.id}" ${(E.mem||[]).length<2?'disabled':''}>출발</button><button class="btn ghost sm" data-xp="leave:${E.id}">해산</button>`:`<button class="btn ghost sm" data-xp="leave:${E.id}">나가기</button>` }
  else if(done){ st='귀환 완료!'; acts=`<button class="btn solid sm" data-xp="claim:${E.id}">보상 받기</button>` }
  else { st=`원정 중 · 남은 시간 <span class="mono" data-xpleft="${E.id}">${mmss(end-now)}</span>`; }
  const sos=trapped?`<div class="xp-sos"><small class="eyebrow">SOS · 조난</small><p>${E.trapped_me?'크레바스에 빠졌어요! 원정대원이 구하러 와 줘야 해요. 아무도 오지 않으면 귀환 보상이 절반이 돼요.':`${esc(E.trap_nick)}님이 크레바스에 빠졌어요! 구하면 모두 보너스 전리품을 받아요.`}</p>${E.trapped_me?'':`<button class="btn solid sm" data-xp="rescue:${E.id}">구하러 가기</button>`}</div>`
    :E.rescued_by?`<p class="xp-ok">${esc(E.rescued_by)}님이 조난된 대원을 구해 냈어요 — 구조 보너스 확정</p>`:'';
  const cut=Math.min(1,+E.cut||1,...(E.mem||[]).map(m=>+m.cut||1)), eff=E.eff||Math.max(1,Math.ceil(Z.m*cut));
  return `<div class="xp-card ${trapped?'trap':''}"><div class="xp-h"><div><small class="eyebrow">EXPEDITION · ${eff<Z.m?`${Z.m}분 → ${eff}분 (가장 빠른 대원 기준 ${cutTxt(cut)})`:`${Z.m}분`}</small><b>${esc(Z.n)}</b></div><span>${st}</span></div>
    <div class="xp-mems">${mem}</div>${sos}
    ${E.state==='run'&&!done?`<p class="ex-radio mono">${esc(xpLine(E)||'[원정대 무전] 모두 무사히 전진 중')}</p><div class="meter"><i style="width:${Math.min(100,(now-(end-eff*60000))/(eff*60000)*100)}%"></i></div>`:''}
    <div class="ex-acts">${acts}</div></div>`;
}
function xpHTML(){
  if(XP.err==='login') return '<p class="lg-note">로그인하면 친구들과 단체 원정을 떠날 수 있어요.</p>';
  if(XP.err==='sql') return `<p class="lg-note">${SQL_MSG}</p>`;
  if(!XP.list) return '<p class="lg-note">원정 목록을 불러오는 중…</p>';
  const mine=xpMine(), open=XP.list.filter(e=>!e.mine&&e.state==='open');
  return `${mine?xpCard(mine):''}
    ${mine?'':`<div class="xp-zones">${ZONES.map(Z=>{ const lock=myLv()<Z.lv; return `<div class="ex-r xp-z" id="xpz-${Z.k}"><div class="ex-h"><b>${Z.n}</b><span class="mono">${Z.m}분${myCut()<.999?` → 나만 가도 ${Math.ceil(Z.m*myCut())}분`:''} · 2~4명</span></div><p>${Z.d}</p><div class="mats">${Z.loot.map(([n])=>`<span class="tag">${esc(n)}</span>`).join('')}<span class="tag inv">${fmt(Z.g)} 글라디~</span></div>
      <button class="btn sm ${lock?'':'solid'}" data-xp="create:${Z.k}" ${lock?'disabled':''}>${lock?`캐릭터 Lv.${Z.lv}부터`:'대원 모집하기'}</button></div>` }).join('')}</div>`}
    <div class="xp-open"><small class="eyebrow">모집 중인 원정</small>${open.length?open.map(E=>{ const Z=zoneOf(E.zone); return `<div class="xp-row"><div><b>${esc(Z.n)}</b><small>${(E.mem||[]).map(m=>esc(m.nick||'시드')).join(' · ')} · ${(E.mem||[]).length}/4</small></div><button class="btn sm solid" data-xp="join:${E.id}" ${mine||myLv()<Z.lv||(E.mem||[]).length>=4?'disabled':''}>${myLv()<Z.lv?`Lv.${Z.lv}부터`:'합류'}</button></div>` }).join(''):'<p class="lg-note">지금 모집 중인 원정이 없어요. 직접 대원을 모아 보세요.</p>'}</div>`;
}

/* =====================================================
   5) 탐사 성도 (星圖) — 동심원 = 걸리는 시간, 점 = 탐사지 · 원정지
===================================================== */
function chartSVG(){
  const R=(API.routes&&API.routes())||[], runs=(API.exRuns&&API.exRuns())||[], W=520, C=W/2;
  const RINGS=[10,20,30,45,60,90], rad=m=>{ const i=RINGS.findIndex(x=>m<=x); const k=i<0?RINGS.length:i+1; return 40+k*((C-30)/RINGS.length) };
  const pts=[];
  R.forEach((r,i)=>pts.push({t:'r',i,n:r.n,m:r.m,a:-90+i*(300/Math.max(1,R.length))+12,busy:API.exBusy(i),stuck:runs.some(x=>x.r===i&&x.stuck),rope:r.rope}));
  ZONES.forEach((z,i)=>pts.push({t:'z',k:z.k,n:z.n,m:z.m,a:-60+i*(300/ZONES.length)+34,lock:myLv()<z.lv}));
  pts.forEach(p=>{ if(p.t==='r'&&R[p.i]&&R[p.i].hid) p.lock=true });
  const ticks=Array.from({length:72},(_,i)=>{ const a=i*5*Math.PI/180, r1=C-14, r2=C-(i%6?8:2); return `<line x1="${C+Math.cos(a)*r1}" y1="${C+Math.sin(a)*r1}" x2="${C+Math.cos(a)*r2}" y2="${C+Math.sin(a)*r2}"/>` }).join('');
  const rings=RINGS.map((m,k)=>{ const r=40+(k+1)*((C-30)/RINGS.length); return `<circle cx="${C}" cy="${C}" r="${r}" class="sc-ring"/><text x="${C+4}" y="${C-r+11}" class="sc-rl">${m}분</text>` }).join('');
  const spokes=Array.from({length:12},(_,i)=>{ const a=i*30*Math.PI/180; return `<line x1="${C}" y1="${C}" x2="${C+Math.cos(a)*(C-16)}" y2="${C+Math.sin(a)*(C-16)}" class="sc-spoke"/>` }).join('');
  const nodes=pts.map(p=>{ const a=p.a*Math.PI/180, r=rad(p.m), x=C+Math.cos(a)*r, y=C+Math.sin(a)*r, side=x<75?1:x>W-60?-1:Math.cos(a)>=0?1:-1, lx=x+side*12, anc=side>0?'start':'end';
    const cls=`sc-n ${p.t} ${p.busy?'busy':''} ${p.stuck?'stuck':''} ${p.lock?'lock':''}`;
    const mark=p.t==='z'?`<path d="M${x} ${y-9} L${x+9} ${y} L${x} ${y+9} L${x-9} ${y}Z" class="sc-dia"/>`:`<circle cx="${x}" cy="${y}" r="${p.busy?7:5}" class="sc-dot"/>`;
    return `<g class="${cls}" tabindex="0" role="button" ${p.t==='r'?`data-scr="${p.i}"`:`data-scz="${p.k}"`} aria-label="${esc(p.n)} · ${p.m}분${p.t==='z'?' · 단체 원정':''}">
      <line x1="${C}" y1="${C}" x2="${x}" y2="${y}" class="sc-ray"/><circle cx="${x}" cy="${y}" r="20" class="sc-hit"/>${p.busy||p.stuck?`<circle cx="${x}" cy="${y}" r="14" class="sc-halo"/>`:''}${mark}
      <text x="${lx}" y="${y-2}" text-anchor="${anc}" class="sc-lb">${esc(p.n)}</text><text x="${lx}" y="${y+11}" text-anchor="${anc}" class="sc-sub">${p.stuck?'SOS · 조난':p.busy?'탐사 중':p.t==='z'?(p.lock?'잠김':'단체 원정'):p.lock?'탐사 지도로 열기':`${p.m}분${p.rope?' · 밧줄':''}`}</text></g>` }).join('');
  return `<svg class="sc-svg" viewBox="0 0 ${W} ${W}" role="img" aria-label="탐사 성도"><g class="sc-tick">${ticks}</g><circle cx="${C}" cy="${C}" r="${C-16}" class="sc-ring out"/>${spokes}${rings}
    <circle cx="${C}" cy="${C}" r="26" class="sc-core"/><text x="${C}" y="${C-2}" text-anchor="middle" class="sc-cl">HOME</text><text x="${C}" y="${C+11}" text-anchor="middle" class="sc-sub">마을</text>${nodes}</svg>`;
}
function chartHTML(){
  return `<section class="sc-wrap" aria-label="탐사 성도"><div class="sc-h"><small class="eyebrow">SURVEY STAR CHART · 탐사 성도</small><span class="mono">안쪽 고리일수록 가까워요 · ● 혼자 탐사 ◆ 단체 원정</span></div>${chartSVG()}
    <div class="sc-legend"><span><i class="d"></i>혼자 보내는 탐사대 (누르면 출발)</span><span><i class="z"></i>단체 원정 (누르면 모집 칸으로)</span><span><i class="s"></i>조난 · 구조 필요</span></div></section>`;
}

/* =====================================================
   6) 탐사 화면에 붙이기
===================================================== */
let ROOT=null;
function sosHTML(){
  if(!online()) return '';
  if(SOS.err==='sql') return '';
  return `<section class="xp-sec sos-sec"><div class="xp-sec-h"><small class="eyebrow">FRIEND SOS · 친구 구조 요청</small><button class="btn sm ghost" data-xp="sosreload">새로고침</button></div>
    ${SOS.list.length?SOS.list.map(x=>`<div class="xp-row sos"><div><b>${esc(x.nick||'친구')}</b><small>「${esc(x.place||'탐사지')}」에서 조난 · ${mmss(Date.now()-Date.parse(x.created_at))} 전</small></div><button class="btn sm solid" data-xp="sos:${x.id}">구조하러 가기</button></div>`).join(''):'<p class="lg-note">지금 구조를 기다리는 친구가 없어요.</p>'}</section>`;
}
function after(root){
  if(!root) return; ROOT=root;
  root.insertAdjacentHTML('afterbegin',chartHTML());
  root.insertAdjacentHTML('beforeend',`<section class="xp-sec" id="xpSec"><div class="xp-sec-h"><small class="eyebrow">GROUP EXPEDITION · 단체 원정</small><span class="mono">2~4명 · 대원이 많을수록 보상 ↑ · 시간은 단축이 가장 큰 대원 기준 · 도중에 한 명이 조난될 수 있어요</span></div><div id="xpBody">${xpHTML()}</div></section><div id="sosBox">${sosHTML()}</div>`);
  if(Date.now()-XP.at>8000) xpLoad().then(refresh);
  if(Date.now()-SOS.at>15000) sosLoad().then(refresh);
}
function refresh(){
  if(!ROOT||!document.contains(ROOT)) return;
  const b=$('#xpBody',ROOT); if(b) b.innerHTML=xpHTML();
  const s=$('#sosBox',ROOT); if(s) s.innerHTML=sosHTML();
}
/* 탐사 화면이 열려 있을 때만 원정 목록을 자주 갱신 · 남은 시간은 1초마다 */
setInterval(()=>{ if(ROOT&&document.contains(ROOT)&&!XP.busy) xpLoad().then(refresh) },12000);
setInterval(()=>{ (XP.list||[]).forEach(E=>{ const el=document.querySelector(`[data-xpleft="${E.id}"]`); if(!el) return; const left=Date.parse(E.ends_at)-Date.now(); if(left<=0||(E.trap_at&&Math.abs(Date.parse(E.trap_at)-Date.now())<1000)) refresh(); else el.textContent=mmss(left) }) },1000);
setInterval(()=>{ sosCheckMine(); sosLoad().then(refresh) },45000);
setTimeout(()=>{ sosLoad(); sosCheckMine() },6000);

document.addEventListener('click',e=>{
  const x=e.target.closest('[data-xp],[data-scr],[data-scz],[data-dmg]'); if(!x) return;
  const d=x.dataset;
  if(d.dmg==='reload'){ dmgLoad(true).then(()=>coop()); return }
  if(d.dmg==='reset'){ dmgReset(); return }
  if(d.scr!=null){ const i=+d.scr; if(API.exBusy(i)) return say('이미 탐사대가 가 있는 곳이에요'); API.exGo(i); if(x.closest('#map')) setTimeout(()=>{ const c=document.querySelector('#map .hwmap-chart'); if(c) c.innerHTML=chartSVG() },80); return }
  if(d.scz){ const show=()=>{ const el=document.getElementById('xpz-'+d.scz)||document.getElementById('xpSec'); if(!el) return false; el.scrollIntoView({behavior:'smooth',block:'center'}); el.classList.add('flash'); setTimeout(()=>el.classList.remove('flash'),1200); return true };
    if(!show()){ API.openLife('explore'); let n=0; const t=setInterval(()=>{ if(show()||++n>20) clearInterval(t) },150) } return }
  const [k,v]=String(d.xp||'').split(':');
  if(k==='create'){ const Z=ZONES.find(z=>z.k===v); if(Z) xpDo('hw_exped_create',{p_zone:Z.n,p_mins:Z.m,p_job:myJob()},`「${Z.n}」 원정대원을 모집해요 — 친구가 탐사 화면에서 합류할 수 있어요`) }
  else if(k==='join') xpDo('hw_exped_join',{p_id:+v,p_job:myJob()},'원정대에 합류했어요');
  else if(k==='leave') xpDo('hw_exped_leave',{p_id:+v},'원정대에서 나왔어요');
  else if(k==='start') xpDo('hw_exped_start',{p_id:+v},'원정 출발! 창을 닫아도 진행돼요');
  else if(k==='rescue') xpDo('hw_exped_rescue',{p_id:+v},'동료를 구해 냈어요! 귀환하면 모두 보너스 전리품');
  else if(k==='claim') xpClaim(+v);
  else if(k==='sos') sosRescue(+v);
  else if(k==='sosreload') sosLoad().then(refresh);
});
document.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('[data-scr],[data-scz]')){ e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click',{bubbles:true})) } });

window.HW_EXUI={chart:()=>chartSVG(),after,coop,sos:sosPost,refresh,ZONES,_dm:DM,_xp:XP,_sos:SOS};
})();
