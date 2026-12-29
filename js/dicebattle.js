/* =====================================================
   HELLO WORLD — 턴제 다이스 전투
   · 스킬을 고르고 → 주사위를 굴려 결과가 정해짐
   · 주사위 눈 = (1 + 스탯) ~ (6 + 스탯)  ← 스킬 계열의 스탯(장비 포함)만큼 최소·최대가 올라감
       검술: 근력 · 마법: 지능 · 수호: 체력 · 생명: 지능 · 유틸: 민첩 · 회피: 민첩
   · 최대 눈이 나오거나 행운 확률에 걸리면 치명타 ×1.5
   · 내 턴 → (협동이면 파티원이 차례로 각자 턴) → 보스 턴 → 다음 라운드
   · 보스는 다음 턴에 쓸 패턴을 미리 예고 → 회피 · 방어 · 시전 차단으로 대응
   · 전투 중 아이템(응급 수액 · 고농축 수액) 사용 = 턴 소모
   · 협동: 파티장이 턴 순서와 보스 행동을 정하고(Supabase Realtime broadcast), 각자 자기 턴에 행동
   의존: game.js(HW_API) · art.js(HW_AVATAR · HW_CREATURE · HW_BATTLEBG) · coopnet.js(HW_COOPNET) · progress.js(HW_PX)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API, HW=window.HW||{};
if(!API) return;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const SFX=k=>{ try{ window.SFX&&window.SFX(k) }catch(e){} };
const NET=()=>window.HW_COOPNET;
const meId=()=>(HW.user&&HW.user.id)||'me';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

const BR_STAT=['str','int','vit','int','agi'];
const KO={str:'근력',int:'지능',vit:'체력',agi:'민첩',luk:'행운'};
const POTIONS={'응급 수액':{hp:.35,sp:0,d:'HP를 최대치의 35% 회복'},'고농축 수액':{hp:.7,sp:.3,d:'HP 70% · SP 30% 회복'},'각성 수액':{hp:0,sp:.6,d:'SP를 최대치의 60% 회복'}};
const ROLE={'탱커':{n:'탱커',d:'최대 HP +15% · 받는 피해 -15% · 보스가 더 자주 노림'},'딜러':{n:'딜러',d:'주는 피해 +15%'},'서포터':{n:'서포터',d:'회복량 +25% · 턴마다 SP 회복 +5%'}};
const plv=k=>(CTX&&CTX.sklv&&CTX.sklv[k])||0;   /* 패시브 레벨 */
const FREE=new Set(['focus','haste','timewarp','d_reroll','d_gamble','j_fo1','j_fo2']);          /* 턴을 쓰지 않는 스킬 */
const PARTY_HEAL=new Set(['fount','revive','ult2','ult4']);                 /* 파티 전체 */
const TGT_ALLY=new Set(['heal','regen','guard','iron','purify','item','focus','d_fix','d_reroll','d_gamble','d_storm']);      /* 나 또는 파티원 한 명을 골라서 */
const TGT_ALL=new Set(['guard','regen','purify','focus','d_fix','d_reroll','d_gamble','d_storm']);   /* '전체'도 고를 수 있음 (쿨타임 +2턴) */
const BUFF_N={guard:'방화벽',iron:'읽기 전용',regen:'자가 복구',purify:'정화',focus:'디버그 모드',d_fix:'하한 보정',d_reroll:'다시 던지기',d_gamble:'눈금 +3',d_storm:'최댓값 고정',
  might:'공격 강화',dodge:'회피 준비',counter:'반사 준비',shield:'보호막',adv:'다시 던지기',inc:'눈금 +3',max:'최댓값 고정',floor:'하한 보정',absorb:'피해 흡수'};
const SUPPORT=new Set(['heal','regen','guard','iron','purify','focus','d_fix','d_reroll','fount','bulwark','revive','medit']);
/* 전투 직업 (진행 모듈의 직업 레벨과 연동) */
const JOB=()=>(S&&S.job)||{c:null,clv:1};
const isJob=n=>JOB().c===n;
const sk0=k=>(CTX&&k&&k!=='item'&&k!=='dodge'&&CTX.db.find(s=>s.k===k))||{};
const isAlly=k=>TGT_ALLY.has(k)||sk0(k).tgt==='ally';
const isParty=k=>PARTY_HEAL.has(k)||sk0(k).tgt==='party';
const isAllOk=k=>TGT_ALL.has(k)||!!sk0(k).all;
const CANCEL=new Set(['pierce','ult3','purify','ult5']);     /* 보스 예고 패턴 차단 */
const PAT={
  slam:{n:'내려찍기',d:[18,28],h:'단일 · 회피 가능'},
  sweep:{n:'꼬리 휩쓸기',d:[10,14],hits:2,h:'단일 2연타 · 회피 가능'},
  roar:{n:'포효',d:[5,8],sp:25,all:1,nod:1,h:'전체 · 회피 불가 · SP 감소'},
  charge:{n:'돌진',d:[34,44],h:'강력! 회피 · 방어 · 시전 차단'},
  spore:{n:'백화 포자',d:[4,6],pois:3,h:'단일 · 중독 3턴 (정화로 해제)'},
  quake:{n:'대지 진동',d:[14,20],all:1,nod:1,p2:1,h:'전체 · 회피 불가 — 방화벽 · 읽기 전용 · 보호막'},
  regen:{n:'재생',heal:.03,p2:1,h:'보스 체력 3% 회복 — 시전 차단!'},
  /* 극한 레이드 전용 (ex) · 크리스마스 보스 전용 (xm) */
  bloom:{n:'백화 만개',d:[10,14],all:1,pois:3,ex:1,h:'전체 · 중독 3턴 (정화로 해제)'},
  thorn:{n:'가시 덩굴',d:[16,22],hits:3,ex:1,h:'단일 3연타 · 회피 가능'},
  doom:{n:'종말의 개화',d:[50,64],all:1,nod:1,p2:1,ex:1,h:'전체 · 회피 불가 · 치명적! — 시전 차단하거나 방어'},
  blizzard:{n:'눈보라',d:[8,12],all:1,sp:15,xm:1,h:'전체 · SP 감소'},
  antler:{n:'뿔 돌진',d:[30,40],xm:1,h:'강력! 회피 · 방어 · 시전 차단'},
  /* 신년 보스 「야광귀」 전용 — coop.pats 로만 나옴 */
  nysteal:{n:'신발 훔치기',d:[12,18],shoe:2,ny:1,h:'단일 · 맞으면 2턴 동안 회피 불가 (정화로 해제)'},
  nymask:{n:'탈춤 한마당',d:[7,10],hits:3,all:1,nod:1,ny:1,h:'전체 3연타 · 회피 불가 — 회복을 준비하세요'},
  nyfire:{n:'도깨비불',d:[16,24],brn:3,ny:1,h:'단일 · 화상 3턴 · 회피 가능 (정화로 해제)'},
  nyomen:{n:'액운',d:[8,12],omen:1,ny:1,h:'단일 · 맞으면 다음 주사위 눈 -3 (눈금 올리기로 상쇄)'},
  /* 폭주 패턴 (rescue 보스 · 2명 이상일 때) — 감금 · 행동 불능은 동료가 회복 · 버프를 걸어 줘야 풀림 */
  jail:{n:'백화 감옥',d:[6,10],jail:1,rx:1,h:'단일 · 감금 — 동료의 회복 · 버프로만 풀려요'},
  stun:{n:'폭주 충격파',d:[12,18],stun:2,rx:1,h:'단일 · 행동 불능 2턴 — 동료가 회복하면 바로 풀려요'},
  rampage:{n:'폭주',d:[18,26],all:1,nod:1,rx:1,p2:1,h:'전체 · 회피 불가 — 폭주 중에는 감금이 잦아져요'}
};
/* 이 보스가 쓰는 패턴: pats가 있으면 그것만 · 극한 보스는 전용 패턴 추가 · 크리스마스 보스는 전용 패턴 추가 */
const patOk=(k,c)=>{ const p=PAT[k]; c=c||{}; if(p.rx) return !!c.rescue&&!!S&&(S.n||1)>1; if(Array.isArray(c.pats)&&c.pats.length) return c.pats.includes(k); if(p.ny) return false; if(p.ex) return !!c.extreme; if(p.xm) return c.event==='xmas'; return true };
/* 신년 보스: 전투마다 한 번 「체 걸기」로 한 라운드 쉬게 함 · 12라운드가 지나면 닭이 울어 도망감 (보상 절반) */
const NY=()=>!!(CTX&&CTX.coop&&CTX.coop.event==='newyear'), NY_R=12;
const DEBUF=B=>[B.shoe>0&&`신발 도난 ${B.shoe}턴`,B.brn>0&&`화상 ${B.brn}턴`,B.pois>0&&`중독 ${B.pois}턴`,B.omen&&'액운 · 다음 눈 -3'].filter(Boolean);
const cleanse=B=>{ const had=DEBUF(B).length>0; B.pois=0; B.brn=0; B.shoe=0; B.omen=0; return had };
const MODS={rage:{n:'광폭',d:'보스 피해 +20%'},regen:{n:'재생',d:'보스가 매 라운드 체력 1% 회복'},shell:{n:'강철 껍질',d:'보스가 받는 피해 -15%'},spore:{n:'포자 폭풍',d:'백화 포자를 자주 쓰고 중독이 4턴'}};

let S=null, CTX=null;

/* ---------------- 계산 ---------------- */
const stat=k=>(CTX.stat[k]||0)+(CTX.eq[k]||0);
/* 균형 수치 — 전투 · 스킬 창 · 능력치 화면 · 도움말이 모두 여기 값을 씀 (숫자는 여기만 고치면 됨)
   v30: 능력치 20 초과분 반영 60% → 80%, 주는 피해 ×0.9 · 받는 피해 ×1.12 보정 없앰 */
const SOFT=.8, soft=v=>v>20?20+(v-20)*SOFT:v;
const BAL=window.HW_BAL={rate:Math.round(SOFT*100),soft,
  /* 주사위 범위: tot 능력치 합 · br 계열 · jsk 직업 스킬이면 그 직업 · job 내 직업 · clv 직업 레벨 · arc 마력 순환 레벨 */
  dice({tot,br,jsk,job,clv,arc,dodge}){ const v=Math.max(0,Math.round(soft(tot))); let b=!dodge&&br===1?arc||0:0;
    if(!dodge&&((job==='검사'&&(jsk?jsk===job:br===0))||(job==='마법사'&&(jsk?jsk===job:br===1)))) b+=2+Math.floor((clv||1)/4);
    const hi=6+v+b; return {v,b,hi,lo:Math.min(hi,1+v+b+(job==='점술사'?2:0))} },
  hp:(vit,role)=>Math.round((80+vit*10)*(role==='탱커'?1.15:1)), sp:int=>Math.round(60+int*6),
  crit:(luk,lv,job,clv)=>luk*.01+(lv||0)*.03+(job==='사수'?.1+(clv||1)*.01:0),
  flat:(vit,def)=>vit*.4+(def||0)*.6,
  out:(role,might)=>(1+(might||0)*.05)*(role==='딜러'?1.15:1),
  take:(role,iron,grd,job)=>(1-Math.min(.4,(iron||0)*.04))*(role==='탱커'?.85:1)*(1-Math.min(25,grd||0)/100)*(job==='수호기사'?.9:1),
  heal:(role,lv,eq,job,clv)=>(1+(eq||0)/100)*(1+(lv||0)*.08)*(role==='서포터'?1.25:1)*(job==='치유사'?1.2+(clv||1)*.02:1)*(job==='성기사'?1.1:1)};
/* 보스 체력: 권장 레벨이 높을수록 크게 늘어남 */
const hpMul=c=>c.daily?3:c.extreme?3.2:1.4+(c.lv||1)*.08;
const skDef=k=>k==='dodge'?CTX.dodge:k==='item'?{k:'item',n:'아이템',cat:'아이템',sp:0,cd:0}:CTX.db.find(s=>s.k===k);
const branch=k=>k==='dodge'?4:(CTX.tree[k]?CTX.tree[k].b:0);
const statOf=k=>k==='dodge'?'agi':sk0(k).st||BR_STAT[branch(k)]||'str';
const range=k=>{ const st=statOf(k), dodge=k==='dodge'; return {st,...BAL.dice({tot:stat(st),br:branch(k),jsk:dodge?null:sk0(k).job,job:JOB().c,clv:JOB().clv||1,arc:plv('p_arcane'),dodge})} };
const lvMul=k=>1+((CTX.sklv[k]||1)-1)*.12;
const cdTurns=s=>s.ult?0:Math.max(0,Math.ceil((s.cd||0)/4)-(isJob('방패병')&&['iron','bulwark','d_fix'].includes(s.k)?1:0));
const mean=a=>(a[0]+a[1])/2;
function tbDesc(s){
  const k=s.k, r=range(k), dice=`주사위 ${r.lo}~${r.hi} (${KO[r.st]} ${r.v})`;
  if(k==='dodge') return `${dice} · 10 이상이면 보스의 다음 공격을 피함 (회피 불가 패턴 제외) · 턴 소모`;
  if(k==='item') return '응급 수액 · 고농축 수액 · 각성 수액을 사용해요 · 턴 소모';
  const parts=[];
  if(s.dmg) parts.push(`${s.hits>1?`주사위 ${s.hits}번 굴림`:'주사위 1번'} × 위력 ${(mean(s.dmg)/4*lvMul(k)).toFixed(1)} → 보스 피해`);
  if(s.heal) parts.push(`주사위 × ${(s.heal/10*lvMul(k)).toFixed(1)}% 회복${isParty(k)?' (파티 전체)':isAlly(k)?' (대상 1명)':''}`);
  if(isAlly(k)&&!s.heal) parts.push(isAllOk(k)?'나 · 파티원 1명 · 파티 전체(쿨타임 +2턴)':'나 또는 파티원 1명에게');
  const X={guard:'보스의 다음 공격 피해 70% 감소',counter:'보스의 다음 회피 가능 공격을 무효화하고 반격',regen:'3턴 동안 내 턴마다 회복',haste:'턴을 쓰지 않고 이번 턴에 한 번 더 행동',iron:'보스의 다음 공격을 완전히 막음',fount:'3턴 동안 파티 지속 회복',focus:'턴을 쓰지 않음 · 다음 공격 피해 2배',medit:'SP +40',breath:'주사위 × 3만큼 SP 회복',taunt:'2라운드 동안 보스가 나를 노리고 받는 피해 50% 감소',bulwark:'파티 전체 보호막 — 다음 공격 무효',revive:'쓰러진 파티원을 일으킴',purify:'중독 해제 · 보스 예고 패턴 차단',timewarp:'턴을 쓰지 않음 · 다른 스킬 쿨타임 초기화',pierce:'보스 예고 패턴 차단 · 차단하면 피해 2배',ult3:'보스 예고 패턴 차단',ult5:'보스 예고 패턴 차단 · 쿨타임 초기화 · SP 가득',ult2:'파티 보호막',ult4:'3턴 파티 지속 회복',execute:`보스 체력 ${isJob('암살자')?40:30}% 이하면 피해 3배`,fire:`화상 ${isJob('암살자')?4:3}라운드`,poison:`중독 ${isJob('암살자')?5:4}라운드`,ice:'보스의 다음 주사위 -2',d_reroll:'턴을 쓰지 않음 · 대상의 다음 주사위를 두 번 굴려 높은 쪽 사용',d_gamble:'턴을 쓰지 않음 · 대상의 다음 주사위 눈 +3',d_storm:'대상의 다음 주사위가 모두 최대 눈',d_fix:'대상의 최소 눈 +3 (2턴)'};
  if(X[k]) parts.push(X[k]); else if(s.job&&s.d) parts.push(s.d); else if(s.cat==='다이스'&&s.d) parts.push(s.d);
  return `${dice} · ${parts.join(' · ')}${s.ult?' · 궁극기 게이지 100% 필요':''}`;
}

/* ---------------- 시작 · 종료 ---------------- */
function start(co){
  LOG=[];   /* 새 전투마다 기록을 비움 (지난 전투 기록이 남아 있던 문제) */
  stop(true);
  try{ CTX=API.tbCtx() }catch(e){ console.error('[TB] ctx',e); return }
  const N=NET(), coop=!!(N&&N.live&&N.live()&&N.fighting&&co!==5), lead=!coop||N.isLeader();
  const me=meId();
  CTX.loadout=(CTX.loadout||[]).filter(k=>{ const s=CTX.db.find(x=>x.k===k); if(!s||!s.job) return true; const J=window.HW_PX&&window.HW_PX.jobs?window.HW_PX.jobs():{}; return J.c===s.job&&(J.clv||1)>=s.jlv });
  const role=CTX.role||'딜러', job=(window.HW_PX&&window.HW_PX.jobs)?window.HW_PX.jobs():{c:null,clv:1};
  const mhp=BAL.hp(stat('vit'),role), msp=BAL.sp(stat('int'));
  const others=coop?(CTX.party||[]).filter(p=>p&&p.uid):[];
  const order=coop?[N.leader,...[me,...others.map(p=>p.uid)].filter(u=>u!==N.leader)].filter((u,i,a)=>a.indexOf(u)===i):[me];
  S={active:true,co,coop,lead,order,idx:0,round:1,cur:null,dmgBy:{},
     me:{hp:mhp,mhp,sp:msp,msp,ult:Math.min(100,plv('p_start')*10),cd:{},buff:{},down:false,role},
     ally:Object.fromEntries(others.map(p=>[p.uid,{name:p.name,lv:p.lv,role:p.role||'딜러',look:p.look,hp:100,mhp:100,sp:100,msp:100,down:false}])),
     bossMax:Math.round((CTX.coop.hp||100)*100*hpMul(CTX.coop)),boss:0,tele:null,cancel:false,slow:0,taunt:null,hit:0,total:0,
     job,sel:null,busy:false,extra:false,dots:{burn:0,poison:0},t0:Date.now(),lastNet:Date.now(),timer:null,mod:co===5&&window.HW_DAILY?window.HW_DAILY.mod:null};
  /* 인원수 보정: 체력 1인 ×1 · 2인 ×1.7 · 3인 ×2.35 · 4인 ×3 / 보스 피해 +10%·인 / 3인 이상이면 보스가 추가 행동 */
  S.n=Math.max(1,S.order.length); const HPM=[1,1,1.7,2.35,3][S.n]||3;
  S.bossMax=Math.round(S.bossMax*HPM); S.dmgMul=1+.1*(S.n-1);
  S.boss=S.bossMax;
  if(isJob('방패병')) S.me.buff.shield=1;
  if(co===5&&window.HW_PX&&window.HW_PX.dailyTry) window.HW_PX.dailyTry();
  build(); render();
  log(`${CTX.coop.n} 전투 시작${coop?' — 협동: 각자 차례대로 턴을 진행해요':''}`,'sys');
  if(job.c) log(`직업 · ${window.HW_JOBNAME?window.HW_JOBNAME(job.c):job.c} Lv.${job.clv}`,'sys');
  if(CTX.coop.duo) log('듀오 던전 — 상대에게 스킬·수액을 쓰면 「유대」: 그 사람이 받는 다음 피해 50% 감소','sys');
  if(coop) log('같은 라운드에 한 명은 공격, 다른 한 명은 지원 스킬을 쓰면 「합동 기술」 발동','sys');
  if(S.mod) log(`오늘의 변이 · ${MODS[S.mod].n}: ${MODS[S.mod].d}`,'sys');
  if(CTX.coop.extreme) log(`${CTX.coop.type} — 보스 피해 ×${CTX.coop.atk||1} · 매 라운드 추가 행동 · 「종말의 개화」는 반드시 막으세요`,'sys');
  if(CTX.food) log(`음식 효과 · ${CTX.food.n}: ${API.buffTxt(CTX.food.st)}`,'sys');
  if(CTX.eq.grd||CTX.eq.heal) log(`무기 효과 · ${[CTX.eq.grd?`받는 피해 -${Math.min(25,CTX.eq.grd)}%`:'',CTX.eq.heal?`회복량 +${CTX.eq.heal}%`:''].filter(Boolean).join(' · ')}`,'sys');
  if(NY()) log(`신년 보스 — 「체 걸기」는 전투마다 한 번 · ${NY_R}라운드가 지나면 닭이 울어 도망가요 (보상 절반)`,'sys');
  if(CTX.yut) log(`오늘의 윷점 · ${CTX.yut.n}: ${API.buffTxt(CTX.yut.st)}`,'sys');
  if(CTX.coop.event==='xmas') log('크리스마스 보스 — 처치하면 눈꽃 결정을 얻어요','sys');
  if(S.n>1) log(`파티 ${S.n}인 보정 — 보스 체력 ×${([1,1,1.7,2.35,3][S.n]||3)} · 보스 피해 +${(S.n-1)*10}%${S.n>=4?' · 매 라운드 추가 행동':S.n===3?' · 짝수 라운드 추가 행동':''}`,'sys');
  if(coop){ sendHp(); if(window.HW_API.chatTab) window.HW_API.chatTab('party'); log('파티 채팅: Enter를 눌러 대화해요','sys');
    window.HW_IMGNET&&window.HW_IMGNET.imgsOf(Object.keys(S.ally)).then(m=>{ if(!S) return; Object.entries(m).forEach(([u,v])=>{ if(S.ally[u]) S.ally[u].img=v }); render() }) }
  if(coop){ clearInterval(S.hbT); const me0=S; S.hbT=setInterval(()=>{ if(S!==me0||!S.active){ clearInterval(me0.hbT); return } if(S.coop) net({t:'hb',dt:Math.round(S.dmgBy[meId()]||0),bhp:S.lead?S.boss:null}) },6000) }   /* 심장박동: 상대가 오래 고민해도 끊김으로 오해하지 않게 · 빠진 피해 맞추기 */
  if(S.lead){ S.tele=pickPat(); setTele(S.tele); setTimeout(()=>{ if(S&&S.active) beginRound() },900) }
  else { setTele(null); banner('WAITING','파티장의 진행을 기다리는 중'); watchdog() }
}
/* 전투가 어떻게 끝나든(승리 · 패배 · 포기 · 창 닫기) 넣은 피해를 딱 한 번 기록 */
function record(res){ if(!S||S.rec) return; S.rec=true; const d=Math.round(S.dmgBy[meId()]||0); if(d>0) window.HW_DMGNET&&window.HW_DMGNET.add(d,CTX.coop.n,res,{n:S.n,r:S.round}) }
addEventListener('pagehide',()=>{ if(S&&S.active) record('quit') });
function stop(silent){ if(!S) return; if(S.active) record('quit'); S.active=false; clearTimeout(S.timer); clearTimeout(S.wd); clearInterval(S.hbT); clearTimeout(S.dqt); if(!silent){} }
function close(){ stop(true); const el=$('#hwTB'); if(el) el.remove(); document.body.classList.remove('hw-tb-on'); S=null }
if(HW.on) HW.on('screen',id=>{ if(id!=='battle') close() });

/* ---------------- 라운드 · 턴 ---------------- */
const alive=u=>u===meId()?!S.me.down:(S.ally[u]&&!S.ally[u].down&&inParty(u));
const inParty=u=>!S.coop||u===meId()||(API.party()||[]).some(p=>p&&p.uid===u);
function beginRound(){
  if(!S||!S.active) return;
  S.idx=-1; S.rc={}; nextTurn();
}
function nextTurn(){            /* 파티장(또는 솔로)만 호출 */
  if(!S||!S.active) return;
  clearTimeout(S.timer);
  if(S.order.every(u=>!alive(u))) return lose(true);
  do{ S.idx++ }while(S.idx<S.order.length&&!alive(S.order[S.idx]));
  if(S.idx>=S.order.length) return bossTurn();
  const who=S.order[S.idx];
  net({t:'turn',who,round:S.round,tele:S.tele&&S.tele.k,cancel:S.cancel,sv:S.sieve?1:0,sk:S.skip?1:0});
  onTurn(who);
  if(who!==meId()) S.timer=setTimeout(()=>{ if(S&&S.active&&S.cur===who){ log(`${nameOf(who)}님의 응답이 없어 턴을 넘겨요`,'sys'); nextTurn() } },40000);
}
function onTurn(who){
  S.cur=who; S.sel=null; S.extra=false;
  if(S.coop&&who!==meId()&&who!=='boss'&&window.HW_SCRIPT&&Math.random()<.35){ const l=window.HW_SCRIPT.battle(who,nameOf(who)); if(l) log(l,'talk') }
  if(who===meId()) myTurnStart();
  render();
}
function myTurnStart(){
  const M=S.me, b=M.buff;
  if(b.jail||b.stun>0){                                   /* 감금 · 행동 불능: 이번 턴은 버티기 */
    const j=!!b.jail; if(!j) b.stun--; else if(Math.random()<.15){ b.jail=0; float('me','탈출!','gold'); log('스스로 감옥을 부쉈어요!','sys') }
    if(j?b.jail:true){ S.locked=true; banner(j?'JAILED':'STUNNED',j?'감금 — 동료를 기다려요':'행동 불능 — 이번 턴은 움직일 수 없어요'); sendHp(); render(); setTimeout(()=>{ S.locked=false; endMyTurn() },1500); return }
  }
  for(const k in M.cd) M.cd[k]=Math.max(0,M.cd[k]-1);
  M.sp=Math.min(M.msp,M.sp+Math.round(M.msp*(.1+plv('p_breath')*.03+(M.role==='서포터'?.05:0))));
  if(b.regen>0){ const v=Math.round(M.mhp*.06*(b.regenMul||1)); heal(v,'재생'); b.regen-- }
  if(b.floor>0) b.floor--;
  if(b.pois>0){ const v=Math.round(M.mhp*.04); M.hp=Math.max(1,M.hp-v); float('me',`-${v} 중독`,'bad'); b.pois-- }
  if(b.brn>0){ const v=Math.round(M.mhp*.05); M.hp=Math.max(1,M.hp-v); float('me',`-${v} 화상`,'bad'); b.brn-- }
  sendHp();
  banner('YOUR TURN',`ROUND ${S.round} · 내 턴 — 스킬을 고르세요`);
  SFX('ok');
}
function endMyTurn(){
  if(!S||!S.active) return;
  if(S.extra){ S.extra=false; S.busy=false; banner('HASTE','가속 — 한 번 더 행동해요'); render(); return }
  if(S.me.buff.shoe>0&&--S.me.buff.shoe===0) log('신발을 되찾았어요 — 다시 회피할 수 있어요','sys');
  S.cur=null; S.busy=false; render(); flushDmg(); if(S.coop) sendHp();
  if(!S.coop||S.lead) setTimeout(nextTurn,500); else net({t:'done'});
}

/* ---------------- 보스 ---------------- */
function pickPat(){
  const p2=S.boss<=S.bossMax*.5;
  const pool=Object.entries(PAT).filter(([k,p])=>(p2||!p.p2)&&patOk(k,CTX&&CTX.coop)); if(!pool.length) pool.push(['slam',PAT.slam]);
  const w=pool.map(([k,p])=>(k==='spore'&&S.mod==='spore'?4:k==='regen'?.6:k==='charge'?.9:1)*(p.all?1+.3*((S.n||1)-1):1));
  w.forEach((x,i)=>{ if(pool[i][0]==='doom') w[i]=1.4; if(PAT[pool[i][0]].rx) w[i]=S.boss<=S.bossMax*.4?2.2:.7 });   /* 체력 40% 아래 = 폭주: 감금 · 행동 불능이 잦아짐 */ let r=Math.random()*w.reduce((a,b)=>a+b,0); for(let i=0;i<pool.length;i++){ if((r-=w[i])<0) return {k:pool[i][0],...pool[i][1]} }
  return {k:'slam',...PAT.slam};
}
async function bossTurn(){       /* 파티장(또는 솔로)만 */
  if(!S||!S.active) return;
  await comboCheck(); if(!S||!S.active||S.boss<=0) return;
  S.cur='boss'; render();
  if(S.skip){ const m={t:'boss',skip:1,pat:(S.tele||{}).k||'slam',tgt:'',face:1,round:S.round}; net(m); await applyBoss(m); if(!S||!S.active) return; return endRound() }
  const P=S.tele||pickPat();
  const ups=S.order.filter(alive);
  let tgt='all';
  if(!P.all&&!P.heal){ if(S.taunt&&S.taunt.turns>0&&alive(S.taunt.uid)) tgt=S.taunt.uid; else { const w=ups.map(u=>(u===meId()?S.me.role:(S.ally[u]||{}).role)==='탱커'?2.5:1); let r=Math.random()*w.reduce((a,b)=>a+b,0); tgt=ups[ups.length-1]; for(let i=0;i<ups.length;i++){ if((r-=w[i])<0){ tgt=ups[i]; break } } } }
  const face=Math.max(1,rnd(1,6)-(S.slow||0));
  const msg={t:'boss',pat:P.k,tgt,face,cancel:S.cancel,round:S.round};
  net(msg); await applyBoss(msg);
  if(!S||!S.active) return;
  if(S.n>=4||(S.n===3&&S.round%2===0)||(CTX.coop&&CTX.coop.extreme)){   /* 인원이 많으면 추가 행동 (피해 70%) · 극한 보스는 매 라운드 */
    await sleep(500); const P2=pickPat(); if(!P2.heal){ const ups2=S.order.filter(alive); if(ups2.length){
      const t2=P2.all?'all':ups2[Math.floor(Math.random()*ups2.length)], m2={t:'boss',pat:P2.k,tgt:t2,face:rnd(1,6),cancel:false,round:S.round,weak:1};
      net(m2); await applyBoss(m2); if(!S||!S.active) return } } }
  return endRound();
}
async function endRound(){     /* 라운드 마무리 (파티장 · 솔로) */
  if(S.taunt) S.taunt.turns--;
  if(S.mod==='regen'&&S.boss>0){ bossHeal(Math.round(S.bossMax*.01)); net({t:'bhp',v:S.boss}) }
  if(NY()&&S.round>=NY_R){ net({t:'end',win:2}); return flee() }
  S.round++; if(NY()&&S.round===NY_R-1) log('멀리서 닭이 목을 가다듬어요 — 이번 라운드와 다음 라운드가 마지막이에요','bad');
  S.cancel=false; S.slow=0; S.tele=pickPat();
  net({t:'bhp',v:S.boss});
  setTele(S.tele);
  await sleep(900);
  if(S&&S.active) beginRound();
}
async function applyBoss(m){
  const P=PAT[m.pat]||PAT.slam, fig=$('#tbBossFig');
  setTele(null); S.cur='boss'; render();
  if(m.skip){ S.skip=false; banner('COUNTING','하나, 둘, 셋… 야광귀가 체 구멍을 세느라 쉬어요'); float('boss','하나, 둘, 셋…','gold'); await sleep(1500); if(!S) return; return afterBoss(m) }
  showDice([m.face],1,6,'BOSS');
  if(m.cancel){ banner('INTERRUPTED',`${P.n} 시전 차단! 보스가 흐트러졌어요`); float('boss','흐트러짐!','gold'); await sleep(1100); if(!S) return; return afterBoss(m) }
  banner(m.weak?'BOSS · 추가 행동':'BOSS',`${P.n}${m.face===6?' — 강타!':''}`);
  fig&&fig.classList.remove('lunge'); void (fig&&fig.offsetWidth); fig&&fig.classList.add('lunge'); SFX('hit');
  await sleep(500); if(!S) return;
  if(P.heal){ const v=Math.round(S.bossMax*P.heal); bossHeal(v); float('boss',`+${fmt(v)}`,'heal'); await sleep(700); if(!S) return; return afterBoss(m) }
  const mine=m.tgt==='all'||m.tgt===meId();
  if(m.tgt==='all') banner('BOSS',`${P.n} — 파티 전체 공격`); else { float(m.tgt,m.tgt===meId()?'나를 노린다!':'보스의 표적','tgt'); const f=$(`.tb-fig[data-u="${CSS.escape(m.tgt)}"]`); if(f){ f.classList.add('aimed'); setTimeout(()=>f.classList.remove('aimed'),1400) } }
  if(mine&&!S.me.down){
    const hits=P.hits||1;
    landed=false; weakHit=!!m.weak; for(let h=0;h<hits;h++){ hurtMe(P,m.face); await sleep(320); if(!S) return } weakHit=false;
    if(P.sp){ S.me.sp=Math.max(0,S.me.sp-P.sp); float('me',`SP -${P.sp}`,'bad') }
    if(P.pois&&!S.me.down){ S.me.buff.pois=S.mod==='spore'?4:P.pois; float('me','중독!','bad') }
    if(landed&&!S.me.down){      /* 신년 보스: 피하거나 막으면 걸리지 않음 */
      if(P.shoe){ S.me.buff.shoe=P.shoe; S.me.buff.dodge=0; float('me','신발 도난!','bad'); log(`신발을 빼앗겼어요 — ${P.shoe}턴 동안 회피할 수 없어요 (정화로 해제)`,'bad') }
      if(P.brn){ S.me.buff.brn=P.brn; float('me','화상!','bad') }
      if(P.omen){ S.me.buff.omen=1; float('me','액운!','bad'); log('액운 — 다음에 굴리는 주사위 눈이 3 줄어요','bad') } }
    if(P.jail&&!S.me.down&&S.n>1){ S.me.buff.jail=1; float('me','감금!','bad'); log('백화 감옥에 갇혔어요 — 동료가 회복 · 버프를 걸어 줘야 풀려요','bad') }
    if(P.stun&&!S.me.down&&S.n>1){ S.me.buff.stun=P.stun; float('me','행동 불능!','bad'); log(`행동 불능 ${P.stun}턴 — 동료가 회복해 주면 바로 풀려요`,'bad') }
    sendHp();
  }
  await sleep(500); if(!S) return;
  return afterBoss(m);
}
/* 합동 기술: 같은 라운드에 한 명은 공격, 다른 한 명은 지원(방어 · 회복 · 버프)을 쓰면 추가 일격 */
async function comboCheck(){
  if(!S.coop||!S.rc) return; const v=Object.values(S.rc); S.rc={};
  if(v.length<2||!v.includes('atk')||!v.includes('sup')) return;
  const nm=S.n===2?'합동 기술 · Duet':'연계 기술 · Ensemble', d=Math.round(1500+S.bossMax*.04);
  banner('COMBO',nm); net({t:'fx',k:'combo',nm}); log(`${nm} — 공격과 지원이 맞물려 추가 피해`,'sys'); await sleep(600);
  dealBoss(d,'합동'); await sleep(500);
}
function afterBoss(m){
  if(!S) return;
  if(m&&m.weak){ render(); return }
  if(S.mark>0) S.mark--; if(S.bweak>0) S.bweak--;
  /* 내가 건 화상·중독이 보스에게 들어감 */
  if(S.dots.burn>0){ dealBoss(Math.round(S.dots.burnV),'화상',true); S.dots.burn-- }
  if(S.dots.poison>0){ dealBoss(Math.round(S.dots.poisV),'중독',true); S.dots.poison-- }
  render();
}
let weakHit=false, landed=false;
function hurtMe(P,face){
  const M=S.me, b=M.buff;
  let d=(P.d[0]+(P.d[1]-P.d[0])*(face-1)/5)*.7*M.mhp/100;
  if(face===6) d*=1.25;
  if(S.boss<=S.bossMax*.25) d*=1.3;
  if(S.mod==='rage') d*=1.2;
  d*=(CTX.coop&&CTX.coop.atk)||1;
  d*=(S.dmgMul||1)*(weakHit?.7:1)*(S.bweak>0?.7:1);
  if(!P.nod&&b.dodge){ b.dodge=0; float('me','회피!','gold'); SFX('ok'); return }
  if(b.iron){ b.iron=0; float('me','읽기 전용!','gold'); return }
  if(b.bond){ b.bond=0; d*=.5; float('me','유대!','gold') }
  if(b.shield){ b.shield=0; float('me','보호막!','gold'); return }
  if(!P.nod&&b.counter){ b.counter=0; float('me','반격!','gold'); const r=range('counter'); dealBoss(Math.round(rnd(r.lo,r.hi)*2.5*lvMul('counter')*100),'반격'); return }
  if(b.guard){ b.guard=0; d*=isJob('수호기사')?.2:.3; float('me','방화벽','gold') }
  if(S.taunt&&S.taunt.uid===meId()&&S.taunt.turns>0) d*=.5;
  d*=BAL.take(M.role,plv('p_iron'),CTX.eq.grd,JOB().c);
  d=Math.max(1,Math.round(d-BAL.flat(stat('vit'),CTX.eq.def)));
  if(b.absorb>0){ const a=Math.min(b.absorb,d); b.absorb-=a; d-=a; float('me',`흡수 ${a}`,'gold'); if(d<=0){ render(); return } }
  landed=true; M.hp=Math.max(0,M.hp-d); M.ult=Math.min(100,M.ult+8);
  float('me',`-${d}`,'bad'); shake('me'); hitFx('me','hurt');
  if(M.hp>0&&isJob('성기사')){ const h=Math.round(M.mhp*.04); M.hp=Math.min(M.mhp,M.hp+h); setTimeout(()=>float('me',`+${h} 성기사`,'heal'),300) }
  if(M.hp<=0) meDown();
  render();
}
function meDown(){
  S.me.down=true; float('me','전투 불능','bad'); sendHp();
  if(!S.coop){ setTimeout(()=>lose(),900); return }
  log('쓰러졌어요 — 동료가 이기면 함께 승리해요','sys');
  if(S.lead&&S.order.every(u=>!alive(u))) setTimeout(()=>lose(true),900);
}
function bossHeal(v){ S.boss=Math.min(S.bossMax,S.boss+v); render() }

/* ---------------- 내 행동 ---------------- */
function canUse(k){
  if(!S||!S.active||S.cur!==meId()||S.busy||S.me.down) return '내 턴이 아니에요';
  const s=skDef(k); if(!s) return '?';
  if(k==='item') return Object.keys(POTIONS).some(n=>API.invCount(n)>0)?'':'전투에서 쓸 수액이 없어요';
  if(k==='dodge'&&S.me.buff.shoe>0) return `신발을 도둑맞아 회피할 수 없어요 (${S.me.buff.shoe}턴)`;
  if(s.ult) return S.me.ult>=100?'':'궁극기 게이지가 부족해요';
  if((S.me.cd[k]||0)>0) return `쿨타임 ${S.me.cd[k]}턴`;
  if(S.me.sp<(s.sp||0)) return 'SP가 부족해요';
  return '';
}
function select(k){
  const why=canUse(k); if(why&&k!=='item'){ toast(why); return }
  if(k==='item'&&why){ toast(why); return }
  S.sel=S.sel===k&&k!=='item'?null:k; S.itemOpen=k==='item'; if(!S.target||!alive(S.target)) S.target=meId(); SFX('tap'); render();
}
async function act(k,itemName){
  if(S&&S.locked) return;
  const why=canUse(k); if(why){ toast(why); return }
  const s=skDef(k), M=S.me; S.busy=true; S.sel=null; S.itemOpen=false;
  const toAll=isAllOk(k)&&S.coop&&S.target==='*';
  const to=toAll?'*':isAlly(k)&&S.coop&&S.target&&S.target!==meId()&&S.target!=='*'&&alive(S.target)?S.target:null;
  if(k==='item'){
    const P=POTIONS[itemName]; if(!P||API.invCount(itemName)<=0){ S.busy=false; return }
    API.addItems({[itemName]:-1}); banner('ITEM',itemName);
    if(to){ net({t:'fx',k:'potion',to,hp:P.hp*healMul(),sp:P.sp*(1+plv('p_heal')*.08)}); float(to,itemName,'heal'); log(`${itemName} → ${nameOf(to)}`) }
    else { if(P.hp) heal(Math.round(M.mhp*P.hp*healMul()),itemName); if(P.sp){ const v=Math.round(M.msp*P.sp*(1+plv('p_heal')*.08)); M.sp=Math.min(M.msp,M.sp+v); float('me',`SP +${v}`,'heal') } }
    net({t:'act',who:meId(),n:itemName}); sendHp(); render(); await sleep(800); if(!S) return; return endMyTurn();
  }
  if(s.ult){ M.ult=0; render(); net({t:'ult',k}); await ultFx(s,true); if(!S) return } else { M.sp-=s.sp||0; M.cd[k]=cdTurns(s)+(toAll?2:0) }
  if(!s.ult) M.ult=Math.min(100,M.ult+(s.dmg?15:10));
  const r=range(k), n=s.dmg?(s.hits||1):1;
  const B=M.buff, usesDice=!!(s.dmg||s.heal||k==='dodge'||k==='breath'), lo=B.floor>0&&usesDice?Math.min(r.hi,r.lo+3):r.lo;
  let faces=Array.from({length:n},()=>rnd(lo,r.hi));
  if(usesDice&&B.adv){ const f0=faces; faces=faces.map(f=>Math.max(f,rnd(lo,r.hi))); B.adv=0; if(faces.some((f,i)=>f!==f0[i])) log(`다시 던지기 — ${f0.join(', ')} → ${faces.join(', ')}`,'sys') }
  if(usesDice&&B.max){ faces=faces.map(()=>r.hi); B.max=0; log('최댓값 고정 — 모든 눈이 최대','sys') }
  if(usesDice&&B.inc){ faces=faces.map(f=>f+3); B.inc=0; log('눈금 올리기 — 모든 눈 +3','sys') }
  if(usesDice&&B.omen){ const f1=faces; faces=faces.map(f=>Math.max(1,f-3)); B.omen=0; log(`액운 — ${f1.join(', ')} → ${faces.join(', ')}`,'bad') }
  banner(s.ult?'ULTIMATE':'SKILL',s.n);
  render();
  await rollAnim(faces,r.lo,r.hi,`${KO[r.st]} ${r.v}`);
  if(!S||!S.active) return;
  const crit=faces.map(f=>f>=r.hi||(s.fx&&s.fx.crit)||Math.random()<BAL.crit(stat('luk'),plv('p_luck'),JOB().c,JOB().clv));
  if(window.HW_ev){ const cn=s.dmg?crit.filter(Boolean).length:0; if(cn) window.HW_ev('crit',cn); if(s.ult) window.HW_ev('ult_use',1); if(s.heal) window.HW_ev('heal_use',1) }   /* 일일 퀘스트용 */
  const same={}; faces.forEach(f=>same[f]=(same[f]||0)+1);
  const fig=$('.tb-fig.me'); fig&&fig.classList.remove('lunge'); void (fig&&fig.offsetWidth); fig&&fig.classList.add('lunge');
  let dealt=0;
  if(s.dmg){
    let mul=lvMul(k)*(M.buff.focus?2:1)*(M.buff.might?1.5:1)*BAL.out(M.role,plv('p_might')); M.buff.focus=0; M.buff.might=0;
    const FX=s.fx||{}; if(FX.exec&&S.boss<S.bossMax*(FX.exec[0]+(isJob('암살자')?.1:0))) mul*=FX.exec[1]; if(FX.poisonX&&S.dots.poison>0) mul*=FX.poisonX;
    if(k==='execute'&&S.boss<S.bossMax*(isJob('암살자')?.4:.3)) mul*=3;
    const cancelHit=CANCEL.has(k)&&S.tele&&!S.cancel;
    if(k==='pierce'&&cancelHit) mul*=2;
    for(let i=0;i<faces.length;i++){
      let d=faces[i]*mean(s.dmg)/4*mul*100+(CTX.eq.atk||0)*25;
      if(crit[i]) d*=1.5;
      if(S.mark>0) d*=1.25;
      if(S.mod==='shell') d*=.85;
      d=Math.round(d); dealt+=d;
      dealBoss(d,crit[i]?'치명타!':'');
      await sleep(180); if(!S) return;
    }
    if(k==='fire'){ S.dots.burn=isJob('암살자')?4:3; S.dots.burnV=dealt*.3; float('boss','화상','bad') }
    if(k==='poison'){ S.dots.poison=isJob('암살자')?5:4; S.dots.poisV=Math.max(dealt*.6,300); float('boss','중독','bad') }
    if(k==='ice'){ setSlow(2); float('boss','둔화','bad') }
  }
  const face=faces[0];
  if(s.heal){ const pct=s.heal/10*lvMul(k)*face/100*healMul()*(k==='ult4'?3:1);
    if(to){ net({t:'fx',k:'heal',to,pct}); float(to,`+${Math.round(pct*100)}%`,'heal'); log(`${s.n} → ${nameOf(to)}`) }
    else { heal(Math.round(M.mhp*pct),s.n); if(isParty(k)) net({t:'fx',k:'heal',pct}) } }
  if(CANCEL.has(k)) doCancel();
  if(to&&BUFF_N[k]){ net({t:'fx',k:'buff',to,b:k,mul:lvMul(k),v:face}); if(to==='*'){ selfBuff(k,face); log(`${s.n} → 파티 전체`) } else { float(to,BUFF_N[k],'gold'); log(`${s.n} → ${nameOf(to)}`) } }
  else if(['focus','d_fix','d_reroll','d_gamble','d_storm'].includes(k)) selfBuff(k,face);
  if(s.fx) jobFx(s,face,to);
  else switch(k){
    case 'guard': M.buff.guard=1; float('me','방화벽','gold'); break;
    case 'counter': M.buff.counter=1; float('me','반격 태세','gold'); break;
    case 'regen': M.buff.regen=3; M.buff.regenMul=lvMul(k); float('me','재생','heal'); break;
    case 'haste': S.extra=true; float('me','오버클럭!','gold'); break;
    case 'iron': M.buff.iron=1; float('me','읽기 전용','gold'); break;
    case 'fount': M.buff.regen=3; net({t:'fx',k:'regen'}); break;
    case 'medit': M.sp=Math.min(M.msp,M.sp+40); float('me','SP +40','heal'); break;
    case 'breath': { const v=face*3; M.sp=Math.min(M.msp,M.sp+v); float('me',`SP +${v}`,'heal'); break }
    case 'taunt': setTaunt(); float('me','표적 고정!','gold'); break;
    case 'bulwark': case 'ult2': M.buff.shield=1; net({t:'fx',k:'shield'}); float('me','보호막','gold'); break;
    case 'revive': net({t:'fx',k:'revive'}); break;
    case 'purify': if(cleanse(M.buff)) float('me','정화!','heal'); break;
    case 'timewarp': for(const x in M.cd) if(x!=='timewarp') M.cd[x]=0; float('me','시간 되감기!','gold'); break;
    case 'ult4': M.buff.regen=3; net({t:'fx',k:'regen'}); break;
    case 'ult5': for(const x in M.cd) M.cd[x]=0; M.sp=M.msp; float('me','정지 명령!','gold'); break;
    case 'dodge': { const ok=face>=10; M.buff.dodge=ok?1:0; float('me',ok?'회피 준비 성공':'회피 준비 실패',ok?'gold':'bad'); break }
  }
  if(isJob('음유시인')&&(SUPPORT.has(k)||(s.job&&!s.dmg))){ partySp(.08); log('음유시인 — 파티 SP +8%','sys') }
  const cat=s.dmg?'atk':'sup'; if(S.lead) (S.rc=S.rc||{})[meId()]=cat;
  net({t:'act',who:meId(),n:s.n,faces,dealt,cat});
  sendHp(); render();
  if(S.boss<=0) return;
  await sleep(700); if(!S) return;
  if(FREE.has(k)){ S.busy=false; render(); return }
  endMyTurn();
}
function healMul(){ return BAL.heal(S.me.role,plv('p_heal'),CTX.eq.heal,JOB().c,JOB().clv) }
function selfBuff(b,v,mul){ const M=S.me, B=M.buff; if(M.down) return;
  if(b==='guard') B.guard=1; if(b==='iron') B.iron=1; if(b==='regen'){ B.regen=3; B.regenMul=mul||lvMul('regen') } if(b==='purify') cleanse(B);
  if(b==='focus') B.focus=1; if(b==='d_reroll'||b==='adv') B.adv=1; if(b==='d_gamble'||b==='inc') B.inc=1; if(b==='d_storm'||b==='max') B.max=1; if(b==='d_fix'||b==='floor') B.floor=3;
  if(b==='might') B.might=1; if(b==='dodge') B.dodge=1; if(b==='counter') B.counter=1; if(b==='shield') B.shield=1;
  if(b==='absorb') B.absorb=Math.min(Math.round(M.mhp*.6),(B.absorb||0)+Math.round(M.mhp*Math.max(6,v||1)*.03));
  float('me',b==='absorb'?`흡수 ${B.absorb}`:BUFF_N[b]||'버프','gold'); render() }
/* 직업 스킬 효과 (데이터 s.fx 로 정의) */
function jobFx(s,face,to){
  const F=s.fx, M=S.me;
  (F.buff||[]).forEach(b=>{ if(to==='*'){ net({t:'fx',k:'buff',to:'*',b,v:face}); selfBuff(b,face) } else if(to){ net({t:'fx',k:'buff',to,b,v:face}); float(to,BUFF_N[b]||'버프','gold') } else selfBuff(b,face) });
  (F.pbuff||[]).forEach(b=>{ if(S.coop) net({t:'fx',k:'buff',to:'*',b,v:face}); selfBuff(b,face) });
  if(F.burn){ S.dots.burn=F.burn+(isJob('암살자')?1:0); S.dots.burnV=Math.max(300,face*120); float('boss','화상','bad') }
  if(F.poison){ S.dots.poison=F.poison+(isJob('암살자')?1:0); S.dots.poisV=Math.max(300,face*90); float('boss','중독','bad') }
  if(F.slow){ setSlow(2); float('boss','둔화','bad') }
  if(F.cancel) doCancel();
  if(F.taunt){ setTaunt(); float('me','표적 고정','gold') }
  if(F.revive&&S.coop) net({t:'fx',k:'revive'});
  if(F.extra){ S.extra=true; float('me','한 번 더!','gold') }
  if(F.cdr) for(const x in M.cd) if(x!==s.k) M.cd[x]=Math.max(0,M.cd[x]-F.cdr);
  if(F.ult) M.ult=Math.min(100,M.ult+F.ult);
  if(F.sp) partySp(F.sp);
  if(F.selfHeal) heal(Math.round(M.mhp*F.selfHeal),s.n);
  if(F.mark||F.weak){ bdeb(F.mark||0,F.weak||0); if(S.coop) net({t:'fx',k:'bdeb',mark:F.mark||0,weak:F.weak||0}) }
}
function bond(){ if(CTX&&CTX.coop&&CTX.coop.duo&&S&&!S.me.down){ S.me.buff.bond=1; float('me','유대','heal') } }
function bdeb(mark,weak){ if(mark){ S.mark=Math.max(S.mark||0,mark); float('boss',`약점 노출 ${mark}R`,'bad') } if(weak){ S.bweak=Math.max(S.bweak||0,weak); float('boss',`약화 ${weak}R`,'bad') } render() }
function partySp(pct){ const M=S.me; if(!M.down){ const v=Math.round(M.msp*pct); M.sp=Math.min(M.msp,M.sp+v); float('me',`SP +${v}`,'heal') } if(S.coop) net({t:'fx',k:'sp',pct}) }
function heal(v,label){ const M=S.me; if(M.down) return; M.hp=Math.min(M.mhp,M.hp+v); float('me',`+${v}`,'heal'); render() }
function doCancel(){ if(!S.tele||S.cancel) return; S.cancel=true; float('boss','시전 차단!','gold'); if(S.coop&&!S.lead) net({t:'fx',k:'cancel'}); setTele(S.tele) }
function setSlow(v){ S.slow=v; if(S.coop&&!S.lead) net({t:'fx',k:'slow',v}) }
function setTaunt(){ S.taunt={uid:meId(),turns:2}; if(S.coop) net({t:'fx',k:'taunt'}) }
function dealBoss(d,tag,silentHit){
  if(!S||!S.active||S.boss<=0) return;
  S.boss=Math.max(0,S.boss-d); S.total+=d; if(!silentHit) S.hit++; S.dmgBy[meId()]=(S.dmgBy[meId()]||0)+d;
  float('boss',`-${fmt(d)}${tag?' '+tag:''}`,tag==='치명타!'?'crit':'');
  shake('boss'); hitFx('boss',tag==='치명타!'?'crit':'slash'); SFX(tag==='치명타!'?'crit':'hit');
  if(S.coop){ S.dq=(S.dq||0)+d; S.dqh=(S.dqh||0)+(silentHit?0:1); clearTimeout(S.dqt); S.dqt=setTimeout(flushDmg,140) }
  render();
  if(S.boss<=0){ flushDmg(); bossDead() }
}
function flushDmg(){ if(!S||!S.dq) return; clearTimeout(S.dqt); net({t:'dmg',d:S.dq,hit:S.dqh||0,dt:Math.round(S.dmgBy[meId()]||0)}); S.dq=0; S.dqh=0 }
/* 받은 누적 피해(dt)가 내가 아는 것보다 크면, 중간에 빠진 피해 메시지만큼 보스 체력에 반영 */
function reconcile(from,dt){ if(!S||!(dt>0)) return; const had=S.dmgBy[from]||0; if(dt<=had+1) return; const miss=dt-had; S.dmgBy[from]=dt; if(S.active&&S.boss>0){ S.boss=Math.max(0,S.boss-miss); S.total+=miss; render(); if(S.boss<=0) bossDead() } }
function bossDead(){
  if(!S.coop) return setTimeout(()=>win(),700);
  if(S.lead){ net({t:'end',win:1}); setTimeout(()=>win(),700) }
  else setTimeout(()=>{ if(S&&S.active) win() },4000);
}

/* ---------------- 승패 ---------------- */
function win(){
  if(!S||!S.active) return; S.active=false; render();
  banner('VICTORY',`${CTX.coop.n} 처치! · TOTAL ${fmt(S.total)}`);
  { const ids=S.coop?S.order:[meId()]; window.HW_TBDMG={co:S.co,list:ids.map(u=>({n:nameOf(u),d:Math.round(S.dmgBy[u]||0),me:u===meId()})).sort((a,b)=>b.d-a.d)};
    record('win') }
  if(S.co===5) dailyReward();
  setTimeout(()=>{ try{ API.tbWin() }catch(e){ console.error(e) } },600);
}
/* 닭 울음: 야광귀가 도망감 — 싸운 만큼 보상 절반 */
function flee(){
  if(!S||!S.active) return; S.active=false; render(); clearTimeout(S.timer);
  banner('DAYBREAK','꼬끼오! 닭이 울자 야광귀가 도망갔어요');
  const ids=S.coop?S.order:[meId()]; window.HW_TBDMG={co:S.co,list:ids.map(u=>({n:nameOf(u),d:Math.round(S.dmgBy[u]||0),me:u===meId()})).sort((a,b)=>b.d-a.d)};
  record('lose'); const f=$('#tbBossFig'); f&&f.classList.add('tb-flee');
  setTimeout(()=>{ try{ window.HW_FLED=true; API.tbWin() }catch(e){ console.error(e) } window.HW_FLED=false },1600);
}
/* 체 걸기: 전투마다 한 번(파티 공동) · 내 턴에 · 턴을 쓰지 않음 */
function sieve(){
  if(!S||!S.active||!NY()) return;
  if(S.sieve) return toast('체는 전투마다 한 번만 걸 수 있어요');
  if(S.cur!==meId()||S.busy||S.locked||S.me.down) return toast('내 턴에 걸 수 있어요');
  S.sieve=true; S.skip=true; net({t:'fx',k:'sieve'}); banner('체 걸기','문 앞에 체를 걸었어요 — 야광귀가 이번 라운드를 쉬어요'); SFX('ok'); setTele(S.tele); render();
}
function lose(all){
  if(!S||!S.active) return;
  if(S.coop&&S.lead&&all) net({t:'end',win:0});
  record('lose'); S.active=false; NET()&&NET().over&&NET().over(); banner('DEFEAT','전투 불능'); setTimeout(()=>{ try{ API.tbLose() }catch(e){} },700);
}
function dailyReward(){
  const X=window.HW_PX; if(!X||!X.dailyClear) return;
  if(!X.dailyClear()) { toast('오늘의 보스 보상은 이미 받았어요 (내일 다시!)'); return }
  const gems=['금강석 원석','월장석 원석','별빛 수정','흑요석','백화 결정'], g={}; for(let i=0;i<2;i++){ const n=gems[Math.floor(Math.random()*gems.length)]; g[n]=(g[n]||0)+1 }
  g['고농축 수액']=1; API.addGold(1500); API.addItems(g); X.gain&&X.gain(250);
  setTimeout(()=>toast(`오늘의 보스 첫 처치 보상: 1,500 글라디 · ${Object.entries(g).map(([k,v])=>`${k} ×${v}`).join(', ')} · 경험치 +250`),1200);
}

/* ---------------- 네트워크 (협동) ---------------- */
function net(p){ if(S&&S.coop&&NET()&&NET().tbSend) NET().tbSend(p) }
function sendHp(){ if(!S) return; const M=S.me; net({t:'hp',hp:M.hp,mhp:M.mhp,sp:M.sp,msp:M.msp,down:M.down,look:CTX.look,lv:CTX.lv,jail:M.buff.jail?1:0,stun:M.buff.stun||0,dt:Math.round(S.dmgBy[meId()]||0)}) }
function nameOf(u){ return u===meId()?CTX.name:(S.ally[u]&&S.ally[u].name)||'파티원' }
function onNet(p){
  if(!S||!S.coop) return;
  const from=p.from; S.lastNet=Date.now();
  if(from===meId()) return;
  if(!S.ally[from]&&from) S.ally[from]={name:'파티원',hp:100,mhp:100,sp:100,msp:100};
  const A=S.ally[from];
  switch(p.t){
    case 'turn': if(from!==S.order[0]&&!S.lead) break; S.round=p.round; S.cancel=!!p.cancel; if(p.sv) S.sieve=true; S.skip=!!p.sk; S.tele=p.tele?{k:p.tele,...PAT[p.tele]}:null; setTele(S.tele); onTurn(p.who); break;
    case 'done': if(S.lead&&from===S.cur){ clearTimeout(S.timer); nextTurn() } break;
    case 'act': if(S.lead&&p.cat) (S.rc=S.rc||{})[from]=p.cat; banner(p.n&&p.faces?'ALLY':'ALLY ITEM',`${nameOf(from)} · ${p.n}`); if(p.faces) showDice(p.faces,null,null,nameOf(from)); { const f=$(`.tb-fig[data-u="${CSS.escape(from)}"]`); f&&f.classList.remove('lunge'); void (f&&f.offsetWidth); f&&f.classList.add('lunge') } break;
    case 'dmg': if(p.dt>0&&(S.dmgBy[from]||0)+p.d>p.dt+1){ reconcile(from,p.dt); break } if(S.active&&S.boss>0){ S.boss=Math.max(0,S.boss-p.d); S.total+=p.d; S.dmgBy[from]=(S.dmgBy[from]||0)+p.d; if(p.hit) S.hit++; float('boss',`-${fmt(p.d)}`,''); shake('boss'); hitFx('boss','ally'); render(); if(S.boss<=0) bossDead() } break;
    case 'bhp': if(from===S.order[0]&&!S.lead){ S.boss=p.v; render() } break;
    case 'hb': if(p.dt) reconcile(from,p.dt); if(p.bhp!=null&&from===S.order[0]&&!S.lead&&S.active&&p.bhp<S.boss){ S.boss=p.bhp; render(); if(S.boss<=0) bossDead() } break;
    case 'hp': if(p.dt) reconcile(from,p.dt); { const was=!!(A.jail||A.stun); Object.assign(A,{hp:p.hp,mhp:p.mhp,sp:p.sp,msp:p.msp,down:!!p.down,jail:!!p.jail,stun:+p.stun||0}); if(!was&&(A.jail||A.stun)) log(`${nameOf(from)}님이 ${A.jail?'감금':'행동 불능'}! 회복 · 버프 스킬을 ${nameOf(from)}님에게 써서 구해 주세요`,'bad') } if(p.look) A.look=p.look; if(p.lv) A.clv=p.lv; render(); if(S.lead&&S.order.every(u=>!alive(u))) setTimeout(()=>lose(true),900); break;
    case 'fx':
      if(p.to==='*'&&p.k==='buff'){ if(!S.me.down){ bond(); selfBuff(p.b,p.v,p.mul); toast(`${nameOf(from)}님이 파티 전체에 ${BUFF_N[p.b]||'버프'}`) } sendHp(); render(); break }
      if(p.to&&p.to!==meId()){ break }
      if((p.to===meId()||p.to==='*'||(!p.to&&(p.k==='heal'||p.k==='regen')))&&!S.me.down&&(S.me.buff.jail||S.me.buff.stun)){ S.me.buff.jail=0; S.me.buff.stun=0; S.locked=false; float('me','구출!','heal'); log(`${nameOf(from)}님이 구해 줬어요!`,'sys'); window.HW_ev&&window.HW_ev('rescued',1) }
      if(p.to===meId()&&!S.me.down){ bond();
        if(p.k==='heal') heal(Math.round(S.me.mhp*p.pct),'회복');
        if(p.k==='potion'){ if(p.hp) heal(Math.round(S.me.mhp*p.hp),'수액'); if(p.sp){ const v=Math.round(S.me.msp*p.sp); S.me.sp=Math.min(S.me.msp,S.me.sp+v); float('me',`SP +${v}`,'heal') } }
        if(p.k==='buff') selfBuff(p.b,p.v,p.mul);
        toast(`${nameOf(from)}님이 도와줬어요`); sendHp(); render(); break }
      if(p.k==='heal'&&!S.me.down) heal(Math.round(S.me.mhp*p.pct),'회복');
      if(p.k==='regen'&&!S.me.down){ S.me.buff.regen=3; float('me','지속 회복','heal') }
      if(p.k==='shield'&&!S.me.down){ S.me.buff.shield=1; float('me','보호막','gold') }
      if(p.k==='revive'&&S.me.down){ S.me.down=false; S.me.hp=Math.round(S.me.mhp*.3); float('me','부활!','heal') }
      if(p.k==='cancel'){ S.cancel=true; setTele(S.tele) }
      if(p.k==='sieve'){ S.sieve=true; S.skip=true; banner('체 걸기',`${nameOf(from)}님이 체를 걸었어요 — 야광귀가 이번 라운드를 쉬어요`); setTele(S.tele) }
      if(p.k==='slow') S.slow=p.v||2;
      if(p.k==='bdeb') bdeb(p.mark||0,p.weak||0);
      if(p.k==='combo'){ banner('COMBO',p.nm||'합동 기술'); log(`${p.nm||'합동 기술'} — 추가 피해`,'sys') }
      if(p.k==='sp'&&!S.me.down){ const v=Math.round(S.me.msp*(p.pct||0)); S.me.sp=Math.min(S.me.msp,S.me.sp+v); float('me',`SP +${v}`,'heal') }
      if(p.k==='taunt') S.taunt={uid:from,turns:2};
      sendHp(); render(); break;
    case 'boss': if(!S.lead) applyBoss(p).then(()=>{ S.round=(p.round||S.round)+1 }); break;
    case 'end': if(p.win===2) flee(); else if(p.win) win(); else lose(false); break;
    case 'ult': { const sk=skDef(p.k); if(sk) ultFx(sk,false,nameOf(from)) } break;
  }
}
function watchdog(){
  clearTimeout(S.wd); 
  S.wd=setTimeout(function chk(){
    if(!S||!S.active) return;
    const N=NET(); const gone=!(N&&N.live&&N.live());
    if(!S.lead&&(gone||Date.now()-S.lastNet>60000)){
      S.coop=false; S.lead=true; S.order=[meId()]; S.idx=-1; log('파티장과 연결이 끊겨 혼자 이어서 싸워요','sys');
      if(!S.tele) S.tele=pickPat(); setTele(S.tele); beginRound(); return
    }
    S.wd=setTimeout(chk,5000);
  },5000);
}

/* ---------------- 궁극기 연출: 컷인 → 충격 ---------------- */
const ULT={ult1:{c:'#ffd54a',c2:'#fff4c2',en:'STARFALL',fx:'star',tgt:'boss'},ult3:{c:'#fff06a',c2:'#9fdcff',en:'JUDGMENT',fx:'bolt',tgt:'boss'},
  ult2:{c:'#7dd3c0',c2:'#e6fffa',en:'AEGIS',fx:'hex',tgt:'party'},ult4:{c:'#4fcf7a',c2:'#d9ffe6',en:'TREE OF LIFE',fx:'leaf',tgt:'party'},ult5:{c:'#b48cff',c2:'#efe6ff',en:'TIME STOP',fx:'clock',tgt:'boss'}};
function ultFx(s,mine,who){
  const host=$('#hwTB'); if(!host) return Promise.resolve();
  const U=ULT[s.k]||{c:'#ffffff',c2:'#ffffff',en:'ULTIMATE',fx:'star',tgt:'boss'};
  const img=mine&&IMG_OK(window.HW_CHARIMG)?`<img src="${window.HW_CHARIMG}" alt="">`:avatar(mine?CTX.look:null,mine?'me':who);
  const el=document.createElement('div'); el.className='tbu fx-'+U.fx; el.style.setProperty('--u1',U.c); el.style.setProperty('--u2',U.c2); el.setAttribute('aria-hidden','true');
  el.innerHTML=`<div class="tbu-dim"></div><div class="tbu-band"><i class="tbu-lines"></i><i class="tbu-lines l2"></i></div><div class="tbu-por">${img}</div>
    <div class="tbu-name"><small>${esc(mine?CTX.name:who||'')} · ULTIMATE</small><b>${esc(s.n)}</b><em>${U.en}</em></div><div class="tbu-flash"></div>`;
  host.appendChild(el); SFX('crit');
  return new Promise(res=>{
    setTimeout(()=>{ el.classList.add('out'); impact(U); },1150);
    setTimeout(()=>{ el.remove(); res() },1500);
  });
}
function impact(U){
  const host=$('#hwTB'); if(!host) return;
  const R=host.getBoundingClientRect(), cv=document.createElement('canvas'); cv.className='tbu-cv'; cv.width=R.width; cv.height=R.height; host.appendChild(cv);
  const x=cv.getContext('2d');
  const tg=U.tgt==='party'?$(mobi()?'#tbPad':'#tbParty'):$('#tbBossFig'); const T=tg?tg.getBoundingClientRect():R;
  const cx=T.left-R.left+T.width/2, cy=T.top-R.top+T.height/2;
  host.classList.remove('tb-shake'); void host.offsetWidth; host.classList.add('tb-shake');
  const P=[]; const N=U.fx==='leaf'?90:140;
  for(let i=0;i<N;i++){ const a=Math.random()*Math.PI*2, v=2+Math.random()*9; P.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(U.fx==='leaf'?2:0),r:1.5+Math.random()*3.5,life:1,col:Math.random()<.5?U.c:U.c2,spin:Math.random()*6}) }
  const stars=U.fx==='star'?Array.from({length:7},(_,i)=>({sx:cx-420+i*60,sy:-80-i*70,t:-(i*.09)})):[];
  const bolt=U.fx==='bolt'?(()=>{ const pts=[[cx+(Math.random()*80-40),0]]; let y=0; while(y<cy){ y+=30+Math.random()*40; pts.push([cx+(Math.random()*70-35),Math.min(y,cy)]) } return pts })():null;
  let t0=performance.now();
  (function frame(t){
    const e=(t-t0)/1000; x.clearRect(0,0,cv.width,cv.height);
    if(e<.18){ x.fillStyle=`rgba(255,255,255,${(.18-e)/.18*.85})`; x.fillRect(0,0,cv.width,cv.height) }
    for(let k=0;k<3;k++){ const rr=(e-k*.12)*900; if(rr>0&&rr<1100){ x.strokeStyle=U.c; x.globalAlpha=Math.max(0,1-rr/1100); x.lineWidth=10-k*3; x.beginPath(); if(U.fx==='hex'){ for(let j=0;j<7;j++){ const a=Math.PI/3*j+Math.PI/6; const px=cx+Math.cos(a)*rr*.6, py=cy+Math.sin(a)*rr*.6; j?x.lineTo(px,py):x.moveTo(px,py) } } else x.arc(cx,cy,rr*.6,0,Math.PI*2); x.stroke(); x.globalAlpha=1 } }
    stars.forEach(S2=>{ const p=Math.min(1,Math.max(0,(e-S2.t)/.35)); if(p<=0||p>=1) return; const px=S2.sx+(cx-S2.sx)*p, py=S2.sy+(cy-S2.sy)*p; x.strokeStyle=U.c2; x.lineWidth=6; x.beginPath(); x.moveTo(px-(cx-S2.sx)*.25,py-(cy-S2.sy)*.25); x.lineTo(px,py); x.stroke(); x.fillStyle=U.c; x.beginPath(); x.arc(px,py,9,0,Math.PI*2); x.fill() });
    if(bolt&&e<.7&&Math.floor(e*20)%2===0){ x.strokeStyle=U.c2; x.lineWidth=14; x.globalAlpha=.35; x.beginPath(); bolt.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b)); x.stroke(); x.globalAlpha=1; x.strokeStyle='#ffffff'; x.lineWidth=4; x.beginPath(); bolt.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b)); x.stroke() }
    if(U.fx==='clock'&&e<1.2){ x.save(); x.translate(cx,cy); x.globalAlpha=Math.max(0,1-e/1.2); x.strokeStyle=U.c2; x.lineWidth=5; x.beginPath(); x.arc(0,0,150,0,Math.PI*2); x.stroke(); for(let j=0;j<12;j++){ x.rotate(Math.PI/6); x.beginPath(); x.moveTo(0,-150); x.lineTo(0,-130); x.stroke() } x.rotate(-e*4); x.lineWidth=7; x.beginPath(); x.moveTo(0,0); x.lineTo(0,-110); x.stroke(); x.restore(); x.globalAlpha=1 }
    P.forEach(p=>{ if(p.life<=0) return; p.x+=p.vx; p.y+=p.vy; p.vy+=U.fx==='leaf'?-.04:.16; p.vx*=.985; p.life-=.016; x.globalAlpha=Math.max(0,p.life); x.fillStyle=p.col;
      if(U.fx==='leaf'){ x.save(); x.translate(p.x,p.y); x.rotate(p.spin+e*3); x.beginPath(); x.ellipse(0,0,p.r*2.2,p.r,0,0,Math.PI*2); x.fill(); x.restore() }
      else if(U.fx==='star'){ x.save(); x.translate(p.x,p.y); x.rotate(p.spin); x.beginPath(); for(let j=0;j<4;j++){ x.lineTo(0,-p.r*2.4); x.lineTo(p.r*.6,-p.r*.6); x.rotate(Math.PI/2) } x.fill(); x.restore() }
      else { x.beginPath(); x.arc(p.x,p.y,p.r,0,Math.PI*2); x.fill() } });
    x.globalAlpha=1;
    if(e<1.4) requestAnimationFrame(frame); else cv.remove();
  })(t0);
}

/* ---------------- 화면 ---------------- */
function toast(m){ try{ API.toast(m) }catch(e){} }
/* 전투 기록 창: 접기 상태는 이 브라우저에 기억 · 위치는 보스 정보 아래 ~ 파티 카드 위 빈 곳에 맞춤 (스킬 창 · 카드와 안 겹치게) */
const logMin=()=>{ try{ return localStorage.getItem('hw-tblog-min')==='1' }catch(e){ return false } };
function toggleLog(){ const m=!logMin(); try{ localStorage.setItem('hw-tblog-min',m?'1':'0') }catch(e){} const sd=$('#tbSide'); if(!sd) return; sd.classList.toggle('min',m); const b=sd.querySelector('[data-tblog]'); b.setAttribute('aria-expanded',String(!m)); b.querySelector('span').textContent=m?'펼치기 ▴':'접기 ▾'; placeSide(); const L=$('#tbLog'); if(L) L.scrollTop=L.scrollHeight }
const POSK='hw-tblog-pos';
const savedPos=()=>{ try{ const v=JSON.parse(localStorage.getItem(POSK)||'null'); return v&&isFinite(v.x)&&isFinite(v.y)?v:null }catch(e){ return null } };
/* ---------------- 휴대폰 전투 화면 (v32) ----------------
   위: 보스 정보 · 다음 공격 / 가운데: 보스 그림 · 주사위 / 아래: 파티 · 내 HP·SP · 스킬 버튼판 · 굴리기 버튼
   전투 기록은 「기록」을 눌러야 열리고, 채팅창은 전투 중에 숨김 (PC 화면은 그대로) */
const mq=matchMedia('(max-width:820px),(max-height:500px) and (pointer:coarse)');
const mobi=()=>mq.matches;
function setMobi(){ const el=$('#hwTB'); if(!el) return; const m=mobi(); el.classList.toggle('tbm',m); if(!m) el.classList.remove('log-on'); if(S) render() }
try{ mq.addEventListener('change',setMobi) }catch(e){}
const why2=(k,s)=>{ if(k==='item') return Object.keys(POTIONS).some(n=>API.invCount(n)>0)?'':'없음'; if(k==='dodge'&&S.me.buff.shoe>0) return '신발 없음'; if(s.ult) return S.me.ult>=100?'':`${Math.floor(S.me.ult)}%`; if((S.me.cd[k]||0)>0) return `${S.me.cd[k]}턴 뒤`; return S.me.sp<(s.sp||0)?`SP ${s.sp} 부족`:'' };
const POTI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3H15M10 3V7L6 9V20H18V9L14 7V3M9 14H15M12 11V17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>';
function mCard(u,me){ const A=me?{name:CTX.name,look:CTX.look,hp:S.me.hp,mhp:S.me.mhp,down:S.me.down,img:window.HW_CHARIMG}:S.ally[u]||{}, p=Math.max(0,Math.min(100,A.hp/A.mhp*100))||0;
  const tg=(isAlly(S.sel)||S.itemOpen)&&((S.target||meId())===u||(S.target==='*'&&isAllOk(S.sel)&&alive(u)));
  return `<button type="button" class="tb-fig tbm-p ${me?'me':''} ${S.cur===u?'turn':''} ${A.down?'down':''} ${tg?'tgt':''}" data-u="${esc(u)}" aria-label="${esc(A.name||'')} HP ${fmt(A.hp)}"><i class="tbm-av">${IMG_OK(A.img)?`<img src="${A.img}" alt="">`:avatar(A.look,u)}</i><span><b>${esc(A.name||'')}</b><small>${A.down?'전투 불능':fmt(A.hp)}</small><em class="${p<35?'low':''}"><u style="width:${p}%"></u></em></span></button>` }
function mPad(){
  const me=meId(), ids=S.coop?S.order:[me], my=S.cur===me&&!S.busy&&!S.me.down&&S.active, M=S.me;
  const pc=(a,b)=>Math.max(0,Math.min(100,a/b*100))||0, bar=(n,a,b,c)=>`<div class="tbm-bar ${c}"><b>${n}</b><i><u style="width:${pc(a,b)}%"></u></i><span>${fmt(a)}${c==='ult'?'%':` / ${fmt(b)}`}</span></div>`;
  let main='', info='', go='';
  if(my&&S.itemOpen){
    main=`<div class="tbm-items">${Object.entries(POTIONS).map(([n,P])=>{ const c=API.invCount(n); return `<button type="button" data-tbitem="${esc(n)}" ${c>0?'':'disabled'}><b>${esc(n)}</b><span>${esc(P.d)}</span><em>×${c}</em></button>` }).join('')}</div>`;
    info=S.coop?tgtChips():'쓸 수액을 누르면 바로 써요 · 턴 소모'; go='<button type="button" class="tbm-go back" data-tbcancel>스킬로 돌아가기</button>';
  } else {
    main=`<div class="tbm-grid">${[...CTX.loadout,'dodge','item'].map(k=>{ const s=skDef(k); if(!s) return ''; const w=why2(k,s), cnt=k==='item'?Object.keys(POTIONS).reduce((a,n)=>a+(API.invCount(n)||0),0):0;
      return `<button type="button" class="tbm-s ${S.sel===k?'on':''} ${w?'dis':''} ${s.ult?'ult':''} ${my?'':'wait'}" data-tbsk="${k}" aria-pressed="${S.sel===k}">${k==='item'?POTI:(API.skIcon?API.skIcon(k):'')}<b>${esc(s.n)}</b><small>${w||(k==='item'?`${cnt}개`:s.ult?'준비 완료':s.sp?`SP ${s.sp}`:'SP 0')}</small></button>` }).join('')}</div>`;
    const s=my&&S.sel?skDef(S.sel):null;
    if(s){ const q=range(S.sel), dice=!!(s.dmg||s.heal||s.k==='dodge'||s.k==='breath'); info=isAlly(s.k)&&S.coop?tgtChips():esc(tbDesc(s).split(' · ').slice(1).join(' · '));
      go=`<button type="button" class="tbm-go" data-tbroll>${dice?`주사위 굴리기 <em>${q.lo}~${q.hi}${s.hits>1?` ×${s.hits}`:''}</em>`:'사용하기'}</button>` }
    else { const w=S.cur==='boss'?'보스의 턴':S.cur&&S.cur!==me?`${nameOf(S.cur)}님의 턴`:M.down?'전투 불능 — 동료를 응원해 주세요':'';
      info=my?'스킬을 고르면 설명이 여기에 나와요':''; go=`<button type="button" class="tbm-go" disabled>${esc(my?'스킬을 골라 주세요':w||'진행 중…')}</button>` } }
  return `${S.coop?`<div class="tbm-team">${ids.map(u=>mCard(u,u===me)).join('')}</div>`:''}<div class="tbm-me">${S.coop?'':mCard(me,true)}<div>${bar('HP',M.hp,M.mhp,'hp')}${bar('SP',M.sp,M.msp,'sp')}${bar('궁극기',Math.floor(M.ult),100,'ult')}</div></div>${main}<div class="tbm-info" aria-live="polite">${DEBUF(M.buff).length?`<b class="tb-dbf">${DEBUF(M.buff).join(' · ')}</b> `:''}${info}</div>${go}`;
}
function placeSide(){
  const host=$('#hwTB'), sd=$('#tbSide'); if(!host||!sd) return;
  if(mobi()){ sd.style.cssText=''; sd.classList.remove('moved','compact'); const t=$('#tbTele'), h=host.querySelector('.tb-bhead'), e=$('#tbSieve')||(t&&!t.hidden?t:h); if(e) host.style.setProperty('--tbt',Math.round(e.getBoundingClientRect().bottom-host.getBoundingClientRect().top+8)+'px'); return }
  const P=savedPos();
  if(P){ const H=host.getBoundingClientRect(), w=Math.min(innerWidth<=820?H.width-16:420,H.width-16), x=Math.max(8,Math.min(H.width-w-8,P.x*H.width)), y=Math.max(8,Math.min(H.height-60,P.y*H.height));
    sd.style.cssText=`left:${Math.round(x)}px;right:auto;top:${Math.round(y)}px;bottom:auto;transform:none;width:${Math.round(w)}px;max-height:${Math.round(Math.max(120,Math.min(H.height*.5,H.height-y-8)))}px`; sd.classList.add('moved'); return }
  sd.classList.remove('moved');
  const H=host.getBoundingClientRect(), cards=$('#tbCards'), C=cards&&cards.getBoundingClientRect(), bottomLimit=(C&&C.height?C.top:H.bottom-70)-H.top-10;
  if(innerWidth<=820){ sd.style.cssText=`left:8px;right:8px;top:auto;bottom:${Math.max(8,H.bottom-(C&&C.height?C.top:H.bottom-190)+8)}px;transform:none;width:auto`;
    /* 휴대폰: 스킬 고르는 창이 열려 있으면 그동안만 기록 창을 숨김 (좁아서 겹침) */
    const sel=$('#tbSel'), sr=sel&&sel.firstElementChild&&sel.firstElementChild.getBoundingClientRect(), dr=sd.getBoundingClientRect();
    if(sr&&sr.height&&!(sr.bottom<=dr.top||dr.bottom<=sr.top)){
      const te=$('#tbTele'), hd=host.querySelector('.tb-bhead'); let up=H.top+60; [hd,te].forEach(e=>{ if(e&&!e.hidden&&e.offsetParent) up=Math.max(up,e.getBoundingClientRect().bottom+6) });
      const room=sr.top-6-up; if(room<70) sd.style.visibility='hidden'; else { sd.style.bottom=Math.round(H.bottom-sr.top+6)+'px'; sd.style.maxHeight=Math.round(Math.min(150,room))+'px' } }
    return }
  /* 넓은 화면: 가운데 칸(주사위 아래 ~ 파티 카드 위)에 둠 — 보스 그림 · 보스 정보 · 내 캐릭터를 가리지 않게. 스킬 창은 항상 이 창보다 위에 그려짐 */
  const mid=host.querySelector('.tb-mid'), M=mid&&mid.getBoundingClientRect(), dice=$('#tbDice'), Dr=dice&&dice.getBoundingClientRect();
  const cx=M&&M.width?M.left+M.width/2-H.left:H.width/2, w=Math.min(600,Math.max(380,M&&M.width?M.width+120:H.width*.44),H.width*.46);
  const floor=bottomLimit, diceB=Dr&&Dr.height?Dr.bottom-H.top+10:H.height*.55;
  /* 스킬 창(주사위 아래 약 210px) 자리는 절대 덮지 않음 — 공간이 좁으면 턴 순서 · 피해 기여를 숨기고 기록만 작게 */
  const top=sd.classList.contains('min')?floor-34:Math.max(diceB+215,floor-280,floor-Math.max(64,floor-diceB-215)), h=Math.max(34,floor-top);
  sd.classList.toggle('compact',!sd.classList.contains('min')&&h<150);   /* 주사위 아래 스킬 창(약 210px) 자리는 비워 둠 · 공간이 모자라면 스킬 창 밑으로 살짝 들어감 */
  /* 채팅창 · 보스 그림 · 보스 정보 · 파티 캐릭터와 세로로 겹치는 곳이면 그만큼 좌우를 깎아 피함 */
  let L=cx-w/2, R=cx+w/2; const T=top+H.top, B=top+h+H.top;
  [document.querySelector('.chat'),$('#tbBossFig'),host.querySelector('.tb-bhead'),$('#tbTele'),$('#tbParty')].forEach(o=>{ if(!o||o.hidden||!o.offsetParent) return; const r=o.getBoundingClientRect(); if(!r.width||r.bottom<=T||r.top>=B) return;
    const ol=r.left-H.left, or=r.right-H.left; if(or<=L||ol>=R) return; if(ol+(or-ol)/2>cx) R=Math.min(R,ol-8); else L=Math.max(L,or+8) });
  if(R-L<300){ L=cx-150; R=cx+150 }
  sd.style.cssText=`left:${Math.round(L)}px;right:auto;top:${Math.round(top)}px;bottom:auto;transform:none;width:${Math.round(R-L)}px;max-height:${Math.round(h)}px`;
}
addEventListener('resize',()=>{ if(S) placeSide() });
/* 「전투 기록」 막대를 끌어서 원하는 곳에 둠 (위치는 화면 비율로 기억) · 막대를 두 번 누르면 자동 위치로 */
let drag=null;
document.addEventListener('pointerdown',e=>{ const h=e.target.closest('.tb-side-tg'); if(!h||e.target.closest('[data-tblog] span')) return; const sd=$('#tbSide'), host=$('#hwTB'); if(!sd||!host) return;
  const r=sd.getBoundingClientRect(); drag={dx:e.clientX-r.left,dy:e.clientY-r.top,moved:false,id:e.pointerId}; try{ h.setPointerCapture(e.pointerId) }catch(x){} });
document.addEventListener('pointermove',e=>{ if(!drag) return; const sd=$('#tbSide'), host=$('#hwTB'); if(!sd||!host) return; const H=host.getBoundingClientRect();
  const x=e.clientX-H.left-drag.dx, y=e.clientY-H.top-drag.dy; if(!drag.moved&&Math.abs(e.movementX)+Math.abs(e.movementY)<2) return; drag.moved=true;
  sd.style.left=Math.round(Math.max(0,Math.min(H.width-sd.offsetWidth,x)))+'px'; sd.style.top=Math.round(Math.max(0,Math.min(H.height-40,y)))+'px'; sd.style.right='auto'; sd.style.bottom='auto'; sd.classList.add('moved') });
document.addEventListener('pointerup',()=>{ if(!drag) return; const d=drag; drag=null; if(!d.moved) return; const sd=$('#tbSide'), host=$('#hwTB'); if(!sd||!host) return; const H=host.getBoundingClientRect(), r=sd.getBoundingClientRect();
  try{ localStorage.setItem(POSK,JSON.stringify({x:(r.left-H.left)/H.width,y:(r.top-H.top)/H.height})) }catch(x){} placeSide(); window.__tbDragged=Date.now() });
document.addEventListener('dblclick',e=>{ if(!e.target.closest('.tb-side-tg')) return; try{ localStorage.removeItem(POSK) }catch(x){} placeSide(); toast&&toast('전투 기록 창을 원래 자리로 돌렸어요') });
document.addEventListener('click',e=>{ const t=e.target.closest('[data-tblog]'); if(!t) return; if(window.__tbDragged&&Date.now()-window.__tbDragged<300) return; toggleLog() });
function build(){
  let el=$('#hwTB'); if(el) el.remove();
  el=document.createElement('div'); el.id='hwTB'; el.className='tb'+(mobi()?' tbm':''); el.setAttribute('role','region'); el.setAttribute('aria-label','턴제 다이스 전투');
  const bg=window.HW_BATTLEBG?window.HW_BATTLEBG(S.co):'';
  const cr=window.HW_CREATURE?window.HW_CREATURE(S.co):'';
  el.innerHTML=`<div class="tb-bg"></div><div class="tb-shade"></div>
    <div class="tb-hit"><div><small>HIT</small><b id="tbHit">0</b></div><div><small>TOTAL</small><b id="tbTotal">0</b></div></div>
    <div class="tb-banner" id="tbBanner"><small>BATTLE</small><b>${esc(CTX.coop.n)}</b></div>
    <div class="tb-tr"><span class="tb-round" id="tbRound">ROUND 1</span><button class="tb-btn" data-tbpause aria-label="일시정지">II</button><button type="button" class="tb-btn tbm-lb" data-tbmlog>기록</button></div>
    <div class="tb-field">
      <div class="tb-party" id="tbParty"></div>
      <div class="tb-mid"><div class="tb-dice" id="tbDice" aria-live="polite"></div><div class="tb-sel" id="tbSel"></div></div>
      <div class="tb-boss"><div class="tb-bhead"><small id="tbPhase">PHASE 1</small><b>${esc(CTX.coop.n)}</b><div class="tb-bbar"><i id="tbBossBar"></i></div><span class="mono" id="tbBossTxt"></span></div>
        <div class="tb-tele" id="tbTele" hidden></div>${NY()?'<button type="button" class="tb-sieve" id="tbSieve" data-tbsieve><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 4V20M12 3V21M16 4V20M4 8H20M3 12H21M4 16H20"/></svg><b>체 걸기</b><small></small></button>':''}
        <div class="tb-bossfig" id="tbBossFig" data-u="boss"><span class="tb-target" aria-hidden="true"></span></div></div>
    </div>
    <div class="tbm-pad" id="tbPad"></div><div class="tb-side ${logMin()?'min':''}" id="tbSide"><div class="tbm-lh"><b>전투 기록</b><button type="button" data-tbmlog>닫기</button></div><button type="button" class="tb-side-tg" data-tblog aria-expanded="${!logMin()}"><b>전투 기록</b><span>${logMin()?'펼치기 ▴':'접기 ▾'}</span></button><div class="tb-order" id="tbOrder"></div><div class="tb-dmg" id="tbDmg"></div><div class="tb-log" id="tbLog" aria-live="polite"></div></div><div class="tb-bottom"><div class="tb-cards" id="tbCards"></div></div>`;
  ($('#battle')||document.body).appendChild(el); document.body.classList.add('hw-tb-on');
  const C9=CTX.coop||{}; el.querySelector('.tb-bg').classList.add('c'+(S.co===5&&window.HW_DAILY?window.HW_DAILY.base:(C9.base!=null?C9.base:C9.art!=null?C9.art:S.co)));
  if(C9.extreme) el.querySelector('.tb-bg').classList.add('cx'); if(C9.event==='xmas') el.querySelector('.tb-bg').classList.add('cxm'); if(C9.event==='newyear') el.querySelector('.tb-bg').classList.add('cny');
  const bf=el.querySelector('#tbBossFig'); bf.style.backgroundImage=cr; const own=window.HW_BESTIARY&&window.HW_BESTIARY.has(S.co); if(own) bf.style.filter=C9.extreme?'drop-shadow(0 0 28px rgba(255,90,140,.55))':'drop-shadow(0 10px 24px rgba(0,0,0,.45))'; else if(C9.tint||C9.sat!=null) bf.style.filter=`hue-rotate(${C9.tint||0}deg) saturate(${C9.sat!=null?C9.sat:1})${C9.extreme?' drop-shadow(0 0 28px rgba(255,90,140,.55))':''}`;
}
let LOG=[];
function log(t,c){ LOG.push({t,c}); LOG=LOG.slice(-14); const l=$('#tbLog'); if(l) l.innerHTML=LOG.map(x=>`<div class="${x.c||''}">${esc(x.t)}</div>`).join('') }
function banner(k,t){ const b=$('#tbBanner'); if(!b) return; b.innerHTML=`<small>${esc(k)}</small><b>${esc(t)}</b>`; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); if(k!=='YOUR TURN'&&k!=='WAITING') log(t) }
function setTele(P){
  const el=$('#tbTele'); if(!el) return;
  if(!P){ el.hidden=true; return }
  el.hidden=false; el.classList.toggle('cut',!!S.cancel&&!S.skip);
  if(S.skip){ el.innerHTML='<small>다음 보스 행동</small><b>체 구멍 세는 중</b><span>이번 라운드는 공격하지 않아요</span>'; return }
  el.innerHTML=S.cancel?`<small>다음 보스 행동</small><b>${esc(P.n)} — 차단됨</b>`:`<small>다음 보스 행동 · 예고</small><b>${esc(P.n)}</b><span>${esc(P.h)}</span>`;
}
function float(who,t,cls){
  const host=who==='boss'?$('#tbBossFig'):who==='me'?$('.tb-fig.me'):$(`.tb-fig[data-u="${CSS.escape(who)}"]`); if(!host) return;
  const f=document.createElement('span'); f.className='tb-float '+(cls||''); f.textContent=t; f.style.left=(35+Math.random()*30)+'%';
  host.appendChild(f); setTimeout(()=>f.remove(),1100);
}
/* 타격 이펙트: 보스를 때리면 베기 + 불꽃 · 치명타는 금색 폭발 + 화면 번쩍 · 내가 맞으면 붉은 할퀴기 자국 */
function hitFx(who,kind){
  const host=who==='boss'?$('#tbBossFig'):who==='me'?$('.tb-fig.me'):$(`.tb-fig[data-u="${CSS.escape(who)}"]`); if(!host) return;
  const rot=Math.round(Math.random()*360), x=(38+Math.random()*24).toFixed(1), y=(who==='boss'?36+Math.random()*26:40+Math.random()*16).toFixed(1);
  const C={slash:['#ffffff','#9fdcff'],ally:['#e9ecf7','#7dd3c0'],crit:['#fff4c2','#ffd54a'],hurt:['#ffd0d6','#ff5a6e']}[kind]||['#fff','#9fdcff'];
  const n=kind==='crit'?14:kind==='hurt'?0:8;
  const rays=Array.from({length:n},(_,i)=>{ const a=i/n*Math.PI*2+Math.random()*.3, r1=kind==='crit'?16:12, r2=(kind==='crit'?54:36)+Math.random()*14; return `<line x1="${(50+Math.cos(a)*r1).toFixed(1)}" y1="${(50+Math.sin(a)*r1).toFixed(1)}" x2="${(50+Math.cos(a)*r2).toFixed(1)}" y2="${(50+Math.sin(a)*r2).toFixed(1)}"/>` }).join('');
  const body=kind==='hurt'
    ?`<g class="cl">${[-12,0,12].map(o=>`<path d="M${30+o} 20 Q${46+o} 50 ${36+o} 82"/>`).join('')}</g>`
    :`<circle cx="50" cy="50" r="${kind==='crit'?20:13}" class="rg"/><g class="ry">${rays}</g><path d="M8 62 L92 38" class="sl"/>${kind==='crit'?'<path d="M14 30 L86 70" class="sl s2"/>':''}`;
  const el=document.createElement('span'); el.className='tb-hfx k-'+kind; el.style.cssText=`left:${x}%;top:${y}%;--r:${rot}deg;--c1:${C[0]};--c2:${C[1]}`;
  el.innerHTML=`<svg viewBox="0 0 100 100" aria-hidden="true">${body}</svg>`; host.appendChild(el); setTimeout(()=>el.remove(),620);
  if(kind==='crit'){ const tb=$('#hwTB'); if(tb){ tb.classList.remove('tb-critflash'); void tb.offsetWidth; tb.classList.add('tb-critflash'); setTimeout(()=>tb.classList.remove('tb-critflash'),260) } }
}
function shake(who){ const h=who==='boss'?$('#tbBossFig'):$('.tb-fig.me'); if(!h) return; h.classList.remove('hurt'); void h.offsetWidth; h.classList.add('hurt') }
function showDice(faces,lo,hi,label){
  const el=$('#tbDice'); if(!el) return;
  el.innerHTML=`<small>${esc(label||'')}</small><div>${faces.map(f=>`<span class="tb-die ${hi!=null&&f===hi?'max':''}">${f}</span>`).join('')}</div>${lo!=null?`<em>${lo} ~ ${hi}</em>`:''}`;
}
async function rollAnim(faces,lo,hi,label){
  const el=$('#tbDice'); if(!el) return;
  SFX('tap');
  const t0=performance.now();
  await new Promise(res=>{ (function f(){ const t=performance.now()-t0;
    el.innerHTML=`<small>${esc(label)}</small><div>${faces.map(()=>`<span class="tb-die roll">${rnd(lo,hi)}</span>`).join('')}</div><em>${lo} ~ ${hi}</em>`;
    if(t<650) setTimeout(f,60); else res() })() });
  showDice(faces,lo,hi,label); SFX('ok');
}
function fig(u,me){
  const A=me?{name:CTX.name,look:CTX.look,down:S.me.down}:S.ally[u]||{};
  const av=avatar(A.look,u);
  const tg=S.coop&&(isAlly(S.sel)||S.itemOpen)&&((S.target||meId())===u||(S.target==='*'&&isAllOk(S.sel)&&alive(u)));
  return `<div class="tb-fig ${me?'me':''} ${S.cur===u?'turn':''} ${A.down?'down':''} ${tg?'tgt':''}" data-u="${esc(u)}"><div class="tb-av">${av}</div><span class="tb-ring"></span>${A.look&&A.look.pet&&window.HW_PET?`<span class="tb-pet" aria-hidden="true">${window.HW_PET.svg(A.look.pet,{shadow:false})}</span>`:''}<b>${esc(A.name||'')}</b>${me?radial():''}</div>`;
}
function radial(){
  if(S.cur!==meId()||S.busy||S.me.down||!S.active) return '';
  const keys=[...CTX.loadout,'dodge','item'], n=keys.length, a0=-75, a1=75;
  return `<div class="tb-radial">${keys.map((k,i)=>{ const s=skDef(k); if(!s) return ''; const a=a0+(a1-a0)*i/(n-1), why=canUse(k), cd=S.me.cd[k]||0;
    return `<button class="tb-rb ${S.sel===k?'on':''} ${why?'dis':''} ${s.ult?'ult':''}" style="--a:${a}deg" data-tbsk="${k}" title="${esc(s.n)}${why?' — '+why:''}"><kbd>${i+1}</kbd>${k==='item'?'<svg viewBox="0 0 24 24"><path d="M9 3H15M10 3V7L6 9V20H18V9L14 7V3M9 14H15M12 11V17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>':(API.skIcon?API.skIcon(k):'')}<small>${esc(s.n)}</small>${cd?`<i class="tb-cd">${cd}</i>`:''}${s.ult?`<i class="tb-ug" style="--u:${S.me.ult}%"></i>`:''}</button>` }).join('')}</div>`;
}
function tgtChips(){
  if(!S.coop) return '';
  const ids=S.order.filter(alive);
  const all=S.sel&&isAllOk(S.sel)&&ids.length>1;
  if(S.target==='*'&&!all) S.target=meId();
  return `<div class="tb-tgt"><small>대상</small>${ids.map(u=>`<button class="${(S.target||meId())===u?'on':''}" data-tbtgt="${esc(u)}">${u===meId()?'나':esc(nameOf(u))}</button>`).join('')}${all?`<button class="all ${S.target==='*'?'on':''}" data-tbtgt="*" title="쿨타임 +2턴">파티 전체</button>`:''}</div>`;
}
function selPanel(){
  if(S.cur!==meId()||S.me.down||!S.active){
    if(!S.active) return '';
    const w=S.cur==='boss'?'보스의 턴':S.cur?`${esc(nameOf(S.cur))}님의 턴`:'';
    return w?`<div class="tb-wait">${w}…</div>`:'';
  }
  if(S.itemOpen){
    return `<div class="tb-card"><small>ITEM · 턴 소모</small><b>전투 아이템</b>${tgtChips()}${Object.entries(POTIONS).map(([n,P])=>{ const c=API.invCount(n); return `<button class="tb-item" data-tbitem="${esc(n)}" ${c>0?'':'disabled'}><b>${esc(n)}</b><span>${esc(P.d)}</span><em>×${c}</em></button>` }).join('')}<button class="tb-x" data-tbcancel>닫기</button></div>`;
  }
  if(!S.sel) return S.busy?'':`<div class="tb-hint">스킬을 고르면 주사위 범위가 보여요 · 숫자키 1~7</div>`;
  const s=skDef(S.sel), r=range(S.sel), why=canUse(S.sel);
  return `<div class="tb-card"><small>${esc(s.cat||'')}${s.sp?` · SP ${s.sp}`:''}${cdTurns(s)?` · 쿨타임 ${cdTurns(s)}턴`:''}${FREE.has(s.k)?' · 턴 소모 없음':''}</small><b>${esc(s.n)}</b>
    <div class="tb-range"><span>${KO[r.st]} ${r.v}</span><em class="tb-dico"><svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="8.5" cy="8.5" r="1.5"/><circle cx="15.5" cy="15.5" r="1.5"/><circle cx="12" cy="12" r="1.5"/></svg></em><strong>${r.lo} ~ ${r.hi}</strong>${s.hits>1?`<span>× ${s.hits}번</span>`:''}</div>
    <p>${esc(tbDesc(s))}</p>${isAlly(s.k)?tgtChips():isParty(s.k)&&S.coop?'<div class="tb-tgt"><small>대상</small><button class="on" disabled>파티 전체</button></div>':''}
    <div class="tb-acts"><button class="tb-go" data-tbroll ${why?'disabled':''}>주사위 굴리기 <kbd>Space</kbd></button><button class="tb-x" data-tbcancel>취소</button></div></div>`;
}
const PAL=['#1d3ce0','#d0566b','#3f8f6a','#8a63d2','#e6b33c','#2b8a8a'];
function lookOf(look,u){ if(look&&typeof look==='object'&&look.c1) return look; const b=(window.HW_AVATAR&&window.HW_AVATAR.look)||{}; let h=0; String(u||'').split('').forEach(c=>h=(h*31+c.charCodeAt(0))>>>0); return {...b,c1:PAL[h%PAL.length],c2:'#ffffff',shape:h%4,ring:h%3} }
function avatar(look,u){ try{ return window.HW_AVATAR&&window.HW_AVATAR.avatarSVG?window.HW_AVATAR.avatarSVG(lookOf(look,u)):'' }catch(e){ return '' } }
const IMG_OK=v=>typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(v);
function card(u,me){
  const A=me?{name:CTX.name,lv:CTX.lv,hp:S.me.hp,mhp:S.me.mhp,sp:S.me.sp,msp:S.me.msp,down:S.me.down,look:CTX.look,img:window.HW_CHARIMG}:S.ally[u]||{};
  const av=IMG_OK(A.img)?`<img src="${A.img}" alt="">`:avatar(A.look,u);
  const hpP=Math.max(0,Math.min(100,A.hp/A.mhp*100)), spP=Math.max(0,Math.min(100,A.sp/A.msp*100));
  return `<div class="tb-pc ${S.cur===u?'turn':''} ${A.down?'down':''} ${me?'me':''}"><div class="tb-pav">${av}</div><div class="tb-pinfo"><div class="tb-pn"><small>LV.${esc(A.clv||A.lv||1)}</small><b>${esc(A.name||'')}</b></div>
    <div class="tb-pbar hp"><i style="width:${hpP}%"></i><span>${fmt(A.hp)}</span></div><div class="tb-pbar sp"><i style="width:${spP}%"></i><span>${fmt(A.sp)}</span></div>
    ${me?`<div class="tb-pult" title="궁극기 게이지"><i style="width:${S.me.ult}%"></i></div>${DEBUF(S.me.buff).length?`<b class="tb-dbf">${DEBUF(S.me.buff).join(' · ')}</b>`:''}`:''}</div>${A.down?'<em class="tb-ko">전투 불능</em>':''}</div>`;
}
function render(){
  if(!S) return; const el=$('#hwTB'); if(!el) return;
  const me=meId();
  $('#tbHit').textContent=fmt(S.hit); $('#tbTotal').textContent=fmt(S.total);
  { const b=$('#tbSieve'); if(b){ const ok=!S.sieve&&S.active&&S.cur===me&&!S.busy&&!S.me.down; b.disabled=!ok; b.querySelector('small').textContent=S.sieve?'사용함':'전투마다 한 번 · 보스가 한 라운드 쉬어요' } }
  $('#tbRound').textContent=`ROUND ${S.round}${NY()?` / ${NY_R}`:''}${S.co===5&&S.mod?` · ${MODS[S.mod].n}`:''}`;
  const pct=S.boss/S.bossMax*100;
  $('#tbBossBar').style.width=pct+'%'; $('#tbBossTxt').textContent=`HP ${fmt(S.boss)} / ${fmt(S.bossMax)} · ${Math.ceil(pct)}%`;
  const mb=mobi(); $('#tbPhase').textContent=(pct>50?'PHASE 1':pct>25?'PHASE 2 · 분노':'PHASE 3 · 격노')+(mb?` · ${S.round}${NY()?`/${NY_R}`:''}라운드${S.co===5&&S.mod?` · ${MODS[S.mod].n}`:''}`:'');
  const ids=S.coop?S.order:[me];
  $('#tbParty').innerHTML=mb?'':ids.map((u,i)=>`<div class="tb-slot s${i}">${fig(u,u===me)}</div>`).join('');
  $('#tbCards').innerHTML=mb?'':ids.map(u=>card(u,u===me)).join('');
  $('#tbSel').innerHTML=mb?'':selPanel();
  $('#tbPad').innerHTML=mb?mPad():''; el.classList.toggle('picking',!!(S.sel||S.itemOpen));
  $('#tbOrder').innerHTML=`<small>TURN ORDER</small>${ids.map(u=>`<span class="${S.cur===u?'on':''} ${alive(u)?'':'ko'}">${esc(nameOf(u))}</span>`).join('')}<span class="boss ${S.cur==='boss'?'on':''}">보스</span>`;
  $('#tbBossFig').classList.toggle('turn',S.cur==='boss');
  { const D=$('#tbDmg'); if(D){ const rows=ids.map(u=>({u,n:nameOf(u),d:S.dmgBy[u]||0})).sort((a,b)=>b.d-a.d), tot=rows.reduce((x,y)=>x+y.d,0)||1;
    D.innerHTML=`<small>DAMAGE · 피해 기여</small>${rows.map(r=>`<div class="${r.u===me?'me':''}"><b>${esc(r.n)}</b><i><em style="width:${Math.round(r.d/tot*100)}%"></em></i><span>${fmt(r.d)}</span></div>`).join('')}` } }
  placeSide();
  ids.forEach(u=>{ const f=document.querySelector(`.tb-fig[data-u="${CSS.escape(u)}"]`); if(!f) return; const A=u===me?S.me.buff:(S.ally[u]||{}); f.classList.toggle('jailed',!!A.jail); f.classList.toggle('stunned',!A.jail&&(A.stun||0)>0) });
  const tg=$('#tbBossFig .tb-target'); if(tg) tg.hidden=!(S.sel&&skDef(S.sel)&&skDef(S.sel).dmg);
}

/* ---------------- 입력 ---------------- */
document.addEventListener('click',e=>{
  if(!S||!$('#hwTB')) return;
  const sk=e.target.closest('[data-tbsk]'); if(sk){ select(sk.dataset.tbsk); return }
  const tg=e.target.closest('[data-tbtgt]'); if(tg){ S.target=tg.dataset.tbtgt; render(); return }
  const fg=e.target.closest('.tb-fig[data-u]'); if(fg&&S.coop&&(isAlly(S.sel)||S.itemOpen)&&alive(fg.dataset.u)){ S.target=fg.dataset.u; render(); return }
  if(e.target.closest('[data-tbmlog]')){ const h=$('#hwTB'); h.classList.toggle('log-on'); const L=$('#tbLog'); if(L) L.scrollTop=L.scrollHeight; return }
  if(e.target.closest('[data-tbsieve]')) return sieve();
  if(e.target.closest('[data-tbroll]')){ if(S.sel) act(S.sel); return }
  const it=e.target.closest('[data-tbitem]'); if(it){ act('item',it.dataset.tbitem); return }
  if(e.target.closest('[data-tbcancel]')){ S.sel=null; S.itemOpen=false; render(); return }
  if(e.target.closest('[data-tbpause]')){ try{ API.open('pause') }catch(x){} return }
});
window.addEventListener('keydown',e=>{
  if(!S||!S.active||!$('#hwTB')||document.body.dataset.screen!=='battle') return;
  const t=e.target; if(t&&t.matches&&t.matches('input,textarea,select')) return;
  if(document.querySelector('.layer.on')) return;
  const keys=[...CTX.loadout,'dodge','item'];
  if(/^[1-7]$/.test(e.key)){ const k=keys[+e.key-1]; if(k){ e.preventDefault(); e.stopImmediatePropagation(); if(S.cur===meId()) select(k) } return }
  if(e.key===' '){ e.preventDefault(); e.stopImmediatePropagation(); if(S.sel&&S.cur===meId()) act(S.sel); return }
  if(e.key==='Escape'&&(S.sel||S.itemOpen)){ e.preventDefault(); e.stopImmediatePropagation(); S.sel=null; S.itemOpen=false; render() }
},true);

/* 기존 저장에 새 스킬(호흡)이 없으면 배운 것으로 */
if(HW.on) HW.on('playerLoaded',()=>{ try{ API.ensureSkill&&API.ensureSkill('breath') }catch(e){} });

/* 캐릭터 창에서 새로고침하면 이 파일보다 창이 먼저 그려져 전투 수치가 비므로 다시 그림 */
if(document.body.dataset.screen==='char') try{ API.go('char') }catch(e){}
window.HW_TB={start,stop,close,onNet,get active(){return !!(S&&S.active)},get state(){return S},_act:act,_select:select,range:k=>CTX?range(k):null};
})();
