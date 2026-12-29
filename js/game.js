/* HELLO WORLD — 게임 본체 (하이파이 원본 + 관리자 연동 훅) */
{
const HWC=window.HW_CONTENT||{}; /* 관리자 콘텐츠 (js/hw-core.js가 주입) */
const HW_DEF=window.HW_DEF={}, hwc0=o=>JSON.parse(JSON.stringify(o)); /* 기본값(원래대로 되돌리기용) */
let CURPAGE=null;
let ME='시드'; window.HW_ME=ME;
const hwTitleTag=()=>{ const t=window.HW_TITLE&&window.HW_TITLE(); return t?`<span class="hw-title">${esc(t)}</span>`:'' };   /* 플레이어 캐릭터 이름 — 스토리 주인공 '하루' 자리에 표시 */
const hwJong=s=>{ const c=String(s).charCodeAt(String(s).length-1); return c>=0xAC00&&c<=0xD7A3?(c-0xAC00)%28:0 };
const HW_PART={'가':['이','가'],'는':['은','는'],'를':['을','를'],'와':['과','와'],'야':['아','야'],'여':['이여','여'],'로':['으로','로'],'랑':['이랑','랑']};
/* 문장 속 '하루'(와 {이름})를 캐릭터 이름으로 바꾸고 조사(이/가·은/는…)도 맞춤 */
const hwName=s=>{ s=String(s==null?'':s); 
  return s.replace(/(하루|\{이름\})(가|는|를|와|야|여|로|랑)?/g,(m,_,p)=>{ if(!p) return ME; const j=hwJong(ME); if(p==='로') return ME+(j&&j!==8?'으로':'로'); return ME+(j?HW_PART[p][0]:HW_PART[p][1]) }) };
/* ======================= DATA ======================= */
const NAV=[['lobby','로비'],['story','스토리'],['coop','협동 전투'],['life','생활'],['house','하우징'],['rel','관계'],['shop','상점'],['trade','거래'],['archive','아카이브'],['mini','미니게임']];
NAV.splice(0,NAV.length,['lobby','로비'],['map','지도'],['story','스토리'],['coop','협동 전투'],['life','생활'],['@notice','공지']); /* 공지도 메뉴 항목으로 관리 */
HW_DEF.nav=hwc0(NAV);
if(Array.isArray(HWC.nav)) NAV.splice(0,NAV.length,...HWC.nav.map(x=>[x[0],x[1]]));
/* 새로 생긴 메뉴(광장·업적)는 관리자가 메뉴를 바꿔 둔 사이트에도 자동으로 추가 (관리자가 숨기면 그대로) */
function hwNavAuto(){ const off=(window.HW&&window.HW.content&&window.HW.content.navOff)||HWC.navOff||[]; [['map','지도']].forEach(([k,l])=>{ if(!NAV.some(x=>x[0]===k)&&!off.includes(k)){ const i=NAV.findIndex(x=>x[0]==='lobby'); NAV.splice(i<0?0:i+1,0,[k,l]) } }) }
hwNavAuto();
const ACTS={
  farm:   {n:'농사',en:'FARMING',tool:'괭이',verb:'농장 열기',lv:5,exp:40,cost:3,costTxt:'씨앗 1개 심을 때 3',desc:'밭 구역마다 씨앗을 심고 기다립니다. 작물마다 10분에서 2시간이 걸리며, 다 자라면 수확합니다. 창을 닫아도 실제 시간으로 자랍니다.',drops:['감자','당근','밀','토마토','양배추','옥수수','호박','딸기','수박'],place:'마을 동쪽 농장'},
  fish:   {n:'낚시',en:'FISHING',tool:'낚싯대',verb:'낚시 시작',lv:3,exp:72,cost:6,costTxt:'찌 던질 때 6',desc:'찌를 던지고 입질이 오면, 움직이는 바늘이 초록 구간에 들어올 때 낚아챕니다. 귀한 물고기일수록 빠르고 구간이 좁습니다.',drops:['붕어','송어','은어','메기','연어','황금잉어'],place:'호숫가 · 강 하류'},
  explore:{n:'탐사',en:'EXPLORATION',tool:'망원경',verb:'탐사 보내기',lv:7,exp:15,cost:10,costTxt:'출발할 때 10',desc:'목적지를 골라 탐사를 보내고 10분~1시간 기다립니다. 먼 곳일수록 귀한 전리품이 나옵니다. 창을 닫아도 실제 시간으로 진행됩니다.',drops:['목재','약초','버섯','지도 조각','고대 파편','별가루'],place:'북쪽 숲 · 유적'},
  mine:   {n:'채광',en:'MINING',tool:'곡괭이',verb:'광맥 캐기',lv:4,exp:58,cost:12,costTxt:'광맥 하나에 12',desc:'제한 시간 안에 바위를 마우스로 두드려 깹니다. 빛나는 균열을 맞히면 3배 피해. 좋은 곡괭이일수록 한 번에 많이 깎입니다.',drops:['철광석','구리광석','석탄','은광석','금광석','자수정 원석','청옥 원석','홍옥 원석','비취 원석'],place:'서쪽 폐광'},
  craft:  {n:'제작',en:'CRAFTING',tool:'제작대',verb:'제작대 열기',lv:2,exp:30,cost:0,desc:'모은 재료로 도구와 소모품을 만듭니다. 숙련도가 오르면 새 레시피가 열립니다.',drops:[],place:'마을 공방'}
};
const ACT_KEYS=Object.keys(ACTS);
const HW_SN={atk:'공격',def:'방어',str:'근력',agi:'민첩',int:'지능',vit:'체력',luk:'행운',heal:'회복량%',grd:'피해 경감%'};
const INV={'응급 수액':0,'감자 씨앗':10,'감자':3,'당근':0,'붕어':1,'송어':0,'철광석':4,'구리광석':2,'목재':6,'지도 조각':1,'철 곡괭이':0,'구리 낚싯대':0,'미끼 묶음':0,'탐사 지도':0};
const RECIPES=[['철 곡괭이',{'철광석':3,'목재':2}],['구리 낚싯대',{'구리광석':2,'목재':1}],['미끼 묶음',{'감자':1}],['탐사 지도',{'지도 조각':3}],
  ['은 곡괭이',{'은광석':3,'목재':2}],['금 곡괭이',{'금광석':3,'석탄':2,'목재':2}],['고급 낚싯대',{'은광석':2,'목재':3}],['낚시 찌 세트',{'구리광석':1,'목재':1}],
  ['물뿌리개',{'구리광석':2,'철광석':1}],['비료',{'감자':1,'버섯':1}],['탐사용 랜턴',{'철광석':2,'석탄':1}],['밧줄',{'밀':3}],
  ['응급 수액',{'약초':2}],['고농축 수액',{'약초':2,'별가루':1}]];
/* 요리 · 세공: 제작 안의 탭. 각자 숙련도(PROF)를 가지며 레벨이 오르면 상위 레시피가 열림 */
const PROF={cook:{n:'요리',en:'COOKING',lv:1,exp:40},jewel:{n:'세공',en:'JEWELCRAFT',lv:1,exp:20}};
const COOK=[['감자 수프',{'감자':2},1],['당근 볶음',{'당근':1,'감자':1},1],['붕어 구이',{'붕어':1,'목재':1},1],['밀빵',{'밀':2},1],['약초 차',{'약초':2},1],['토마토 수프',{'토마토':2},1],['옥수수 구이',{'옥수수':1,'목재':1},1],
  ['송어 스테이크',{'송어':1,'당근':1},2],['양배추 샐러드',{'양배추':1,'토마토':1},2],['은어 튀김',{'은어':1,'밀':1},2],['버섯 리조또',{'버섯':2,'밀':1},2],['호박죽',{'호박':1,'밀':1},2],
  ['어부의 스튜',{'붕어':1,'송어':1,'감자':1,'당근':1},3],['딸기 타르트',{'딸기':2,'밀':1},3],['메기 매운탕',{'메기':1,'토마토':1,'양배추':1},3],['연어 스테이크',{'연어':1,'감자':1},3],
  ['수박 화채',{'수박':1,'딸기':1},4],['황금잉어 정식',{'황금잉어':1,'밀':1,'당근':1},4]];
const JEWEL=[['원석 감정',{'철광석':2,'구리광석':2},1],['구리 반지',{'구리광석':2},1],['철 팔찌',{'철광석':2,'구리광석':1},1],['은 반지',{'은광석':2},1],['은 귀걸이',{'은광석':1,'구리광석':1},1],
  ['상급 원석 감정',{'은광석':1,'금광석':1},2],['자수정 반지',{'자수정 원석':1,'구리광석':1},2],['청옥 목걸이',{'청옥 원석':1,'철광석':2},2],['금 반지',{'금광석':2},2],['금 목걸이',{'금광석':2,'은광석':1},2],
  ['기록자의 브로치',{'자수정 원석':1,'청옥 원석':1,'지도 조각':1},3],['홍옥 반지',{'홍옥 원석':1,'금광석':1},3],['비취 팔찌',{'비취 원석':1,'은광석':1},3],['자수정 귀걸이',{'자수정 원석':1,'은광석':1},3],['청옥 브로치',{'청옥 원석':1,'금광석':1},3],
  ['홍옥 목걸이',{'홍옥 원석':2,'금광석':1},4],['별의 티아라',{'별가루':2,'자수정 원석':1,'청옥 원석':1,'홍옥 원석':1,'비취 원석':1,'금광석':2},5],['약혼 반지',{'금광석':2,'홍옥 원석':1,'별가루':1},3]];
Object.assign(INV,{'당근':2,'송어':1,'밀':3,'토마토':2,'은어':1,'석탄':2,'은광석':2,'금광석':1,'약초':2,'버섯':1,'자수정 원석':1,'청옥 원석':0,'당근 씨앗':3,'밀 씨앗':3,'비료':1});
const COOP=[
  {n:'수호종 아르케',type:'보스 레이드',lv:20,size:'1~4인',min:1,diff:'★★★',hp:260},
  {n:'백화 갑각충 떼',type:'협동 던전',lv:12,size:'1~4인',min:1,diff:'★★☆',hp:170},
  {n:'백화 유충 떼',type:'방어전',lv:8,size:'1~4인',min:1,diff:'★☆☆',hp:120},
  {n:'안개 협곡 포식자',type:'협동 던전',lv:16,size:'1~4인',min:1,diff:'★★★',hp:220},
  {n:'심연 아귀왕',type:'보스 레이드',lv:26,size:'1~4인',min:1,diff:'★★★★',hp:340}
];
/* 오늘의 보스 (개인 · 하루 3회 도전 · 첫 처치 보상 하루 1번) — 한국 시간 자정마다 바뀜 */
(()=>{ const day=Math.floor((Date.now()+9*3600e3)/864e5), b=day%5, M=['rage','regen','shell','spore'], m=M[Math.floor(day/5)%M.length];
  COOP.push({n:`오늘의 보스 · ${COOP[b].n}`,type:'일일 보스',lv:1,size:'1인',min:1,diff:'★★★★',hp:Math.round(COOP[b].hp*1.6),daily:true,base:b,mod:m});
  window.HW_DAILY={base:b,mod:m,day}; })();
COOP.push({n:'쌍둥이 감시자',type:'듀오 던전',lv:10,size:'2인 전용',min:2,max:2,diff:'★★★',hp:190,duo:true,base:0});
/* v19 — 스토리 전용 적 (story:true): 관리자 패널 › 스토리 › 에피소드 「전투」에서만 고를 수 있어요. 협동 전투 목록에는 관리자에게만 보여요.
   art: 그림 번호(0 아르케 · 1 갑각충 · 2 유충 · 3 포식자 · 4 아귀왕) · tint: 색 돌리기(도) · atk: 보스 피해 배율 · pats: 쓰는 패턴 */
COOP.push(
 {n:'백화 포자충',type:'스토리 몹',lv:2,size:'1~4인',min:1,diff:'★☆☆',hp:55,story:true,art:2,tint:0,atk:.75,pats:['slam','sweep','spore']},
 {n:'녹청 갑각 유충',type:'스토리 몹',lv:4,size:'1~4인',min:1,diff:'★☆☆',hp:70,story:true,art:2,tint:110,atk:.8,pats:['slam','sweep','spore']},
 {n:'유리날개 나방 무리',type:'스토리 몹',lv:6,size:'1~4인',min:1,diff:'★☆☆',hp:75,story:true,art:1,tint:160,atk:.8,pats:['sweep','roar','spore']},
 {n:'안개 늑대',type:'스토리 몹',lv:8,size:'1~4인',min:1,diff:'★★☆',hp:90,story:true,art:3,tint:30,atk:.9,pats:['slam','sweep','charge']},
 {n:'폐광 골렘 파편',type:'스토리 몹',lv:10,size:'1~4인',min:1,diff:'★★☆',hp:110,story:true,art:0,tint:-40,sat:.6,atk:.9,pats:['slam','quake','charge']},
 {n:'심해 빛물고기 떼',type:'스토리 몹',lv:12,size:'1~4인',min:1,diff:'★★☆',hp:95,story:true,art:4,tint:120,atk:.9,pats:['sweep','roar','spore']},
 {n:'서리 도마뱀',type:'스토리 몹',lv:14,size:'1~4인',min:1,diff:'★★☆',hp:105,story:true,art:3,tint:180,atk:.95,pats:['slam','sweep','roar','charge']},
 {n:'별똥 반딧불이',type:'스토리 몹',lv:16,size:'1~4인',min:1,diff:'★★☆',hp:90,story:true,art:1,tint:230,sat:1.3,atk:.95,pats:['sweep','roar','regen']},
 {n:'녹슨 감시병 V-04',type:'스토리 보스',lv:10,size:'1~4인',min:1,diff:'★★★',hp:240,story:true,art:0,tint:200,atk:1,pats:['slam','charge','quake','regen']},
 {n:'백화 여왕 「모르페」',type:'스토리 보스',lv:14,size:'1~4인',min:1,diff:'★★★',hp:280,story:true,art:1,tint:300,atk:1.05},
 {n:'안개 협곡의 주인',type:'스토리 보스',lv:18,size:'1~4인',min:1,diff:'★★★',hp:300,story:true,art:3,tint:260,atk:1.1},
 {n:'심해의 노래꾼',type:'스토리 보스',lv:22,size:'1~4인',min:1,diff:'★★★',hp:320,story:true,art:4,tint:60,atk:1.1,pats:['roar','sweep','spore','quake','regen']},
 {n:'별을 삼킨 뱀 「우로보스」',type:'스토리 보스',lv:26,size:'1~4인',min:1,diff:'★★★★',hp:360,story:true,art:2,tint:40,sat:1.4,atk:1.15},
 {n:'잠든 거인 「아틀라스」',type:'스토리 보스',lv:30,size:'1~4인',min:1,diff:'★★★★',hp:400,story:true,art:0,tint:120,atk:1.2},
 {n:'시드 원형 「제로」',type:'스토리 보스',lv:35,size:'1~4인',min:1,diff:'★★★★★',hp:440,story:true,art:0,tint:0,sat:.2,atk:1.25}
);
/* 극한 레이드 — 아주아주 강한 보스 (캐릭터 Lv.30부터 · 보스 피해 ×1.7 · 매 라운드 추가 행동 · 전용 패턴) */
COOP.push({n:'원초의 백화 「에덴」',type:'극한 레이드',lv:40,size:'1~4인',min:1,diff:'★★★★★★',hp:700,art:1,tint:290,sat:1.5,atk:1.7,extreme:true,minLv:30});
/* 군단 레이드 — 4명이 모여야만 출발 (보스 피해 ×1.9 · 매 라운드 추가 행동 · 폭주하면 감금 · 행동 불능: 동료가 구해야 함) */
COOP.push({n:'하얀 바다의 군주 「레비아탄」',type:'군단 레이드',lv:30,size:'4인 전용',min:4,max:4,diff:'★★★★★★★',hp:900,atk:1.9,extreme:true,rescue:true,minLv:20});
/* 2인 전투 — 둘이서만 (폭주하면 감금 · 행동 불능: 서로 구해야 함) */
COOP.push({n:'거울 쌍두룡 「디오스」',type:'듀오 레이드',lv:16,size:'2인 전용',min:2,max:2,diff:'★★★★',hp:300,atk:1.2,duo:true,rescue:true});
/* 크리스마스 보스 — 이벤트 기간(한국 날짜)에만 목록에 보여요 */
COOP.push({n:'눈보라 순록왕 「노엘」',type:'크리스마스 보스',lv:12,size:'1~4인',min:1,diff:'★★★',hp:300,art:3,tint:-15,sat:.5,atk:1,event:'xmas',from:'2026-12-01',until:'2026-12-31'});
/* 레비아탄 1인 전투 — 혼자서만 (감금 · 행동 불능 없음 · 목록 순서가 저장과 연결돼 있어 맨 뒤에 추가) */
COOP.push({n:'레비아탄의 그림자 · 단독전',type:'단독 레이드',lv:30,size:'1인 전용',min:1,max:1,diff:'★★★★★★',hp:560,atk:1.35,extreme:true,solo:true,minLv:20});
/* 신년 보스 — 항상 COOP 맨 뒤에 추가 (번호로 저장되는 곳이 있어 순서를 바꾸지 않음) */
COOP.push({n:'신발 도둑 「야광귀」',type:'신년 보스',lv:15,size:'1~4인',min:1,diff:'★★★☆',hp:330,art:3,atk:1.2,event:'newyear',from:'2027-01-01',until:'2027-01-17',pats:['nysteal','nymask','nyfire','nyomen','slam','charge']});
const hwKday=()=>{ const k=new Date(Date.now()+9*3600e3); return k.toISOString().slice(0,10) };
const hwEvOn=c=>!c||!c.event||((!c.from||hwKday()>=c.from)&&(!c.until||hwKday()<=c.until));
const hwCoHidden=i=>{ const c=COOP[i]; if(!c) return true; if(c.story) return !(window.HW&&window.HW.isAdmin); return !hwEvOn(c) };
const ROLES=['탱커','딜러','서포터'];
const AR_TABS=[['인물',12],['사건 기록',18],['물고기',20],['광물',14],['작물',16]];
const AR=AR_TABS.map(([l,n])=>({name:l,items:Array.from({length:n},(_,i)=>({name:`${l} 항목 ${i+1}`,locked:i>=Math.ceil(n*.6)}))}));
HW_DEF.archive=hwc0(AR);
if(Array.isArray(HWC.archive)) AR.splice(0,AR.length,...JSON.parse(JSON.stringify(HWC.archive)));
const SETTINGS={
  '사운드':[['range','마스터 볼륨',80],['range','배경음',60],['range','효과음',70]]
};
SETTINGS['테마']=[];
SETTINGS[window.HW&&window.HW.online?'계정':'캐릭터']=[]; /* 캐릭터 이름 · (온라인) 이메일 계정 관리 */
const CH_TABS=[['all','전체'],['party','파티'],['whisper','귓속말']];
const CHAT=[
  {ch:'sys',w:'SYSTEM',t:'HELLO WORLD에 접속했습니다.'}
];
const REPLIES=['좋아요!','저도 갈게요','ㅋㅋ 반가워요','잠시만요, 곧 갑니다','오 좋네요'];
let saves=[{ch:'CH.03-2',t:'챕터 3 · 마을 광장',play:'12:40:08',date:'2026.12.15 14:02',auto:true},{ch:'CH.02-5',t:'챕터 2 · 서쪽 폐광',play:'08:12:51',date:'2026.12.10 22:47'},null,null];

/* ======================= HELPERS ======================= */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const pick=a=>a[Math.floor(Math.random()*a.length)];
let toastT;
/* ======================= AUDIO: 배경음(BGM) · 효과음(SFX) — Web Audio로 직접 합성 (외부 파일 없음) ======================= */
const AU=(()=>{const d={bgm:true,sfx:true,master:80,bv:55,sv:70};try{return {...d,...JSON.parse(localStorage.getItem('hw-audio')||'{}')}}catch(e){return d}})();
const auSave=()=>{try{localStorage.setItem('hw-audio',JSON.stringify(AU))}catch(e){}};
let AC=null,G={},bgmScene='town',bgmT=null,bgmNext=0,bgmStep=0,lastSfx={};
function acInit(){
  if(AC) return AC.state==='suspended'&&AC.resume();
  const C=window.AudioContext||window.webkitAudioContext; if(!C) return;
  AC=new C(); G.m=AC.createGain(); G.b=AC.createGain(); G.s=AC.createGain();
  G.b.connect(G.m); G.s.connect(G.m); G.m.connect(AC.destination); auApply();
  const n=AC.sampleRate, buf=AC.createBuffer(1,n,n), ch=buf.getChannelData(0); for(let i=0;i<n;i++) ch[i]=Math.random()*2-1; G.noise=buf;
  if(AU.bgm) bgmStart();
}
function auApply(){ window.HW_onAudio&&window.HW_onAudio(AU); if(!AC) return; const t=AC.currentTime;
  G.m.gain.setTargetAtTime(AU.master/100,t,.05); G.b.gain.setTargetAtTime(AU.bgm?AU.bv/100*.32:0,t,.3); G.s.gain.setTargetAtTime(AU.sfx?AU.sv/100*.55:0,t,.05) }
function auSet(k,v){ AU[k]=v; auSave(); acInit(); auApply(); if(k==='bgm'){ v?bgmStart():bgmStop() } renderSndUI() }
/* 합성 도구 */
function tone(f,d=.12,o={}){ if(!AC||!AU.sfx) return; const t=AC.currentTime+(o.at||0), os=AC.createOscillator(), g=AC.createGain();
  os.type=o.type||'sine'; os.frequency.setValueAtTime(f,t); if(o.to) os.frequency.exponentialRampToValueAtTime(o.to,t+d);
  const v=o.v??.5; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+(o.a||.005)); g.gain.exponentialRampToValueAtTime(.0001,t+d);
  os.connect(g); g.connect(o.dest||G.s); os.start(t); os.stop(t+d+.02) }
function noise(d=.1,o={}){ if(!AC||!AU.sfx||!G.noise) return; const t=AC.currentTime+(o.at||0), s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain();
  s.buffer=G.noise; f.type=o.ft||'lowpass'; f.frequency.value=o.f||1200; f.Q.value=o.q||.7; const v=o.v??.5;
  g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.0001,t+d); s.connect(f); f.connect(g); g.connect(G.s); s.start(t,Math.random()*.5); s.stop(t+d+.02) }
const arp=(fs,step=.07,o={})=>fs.forEach((f,i)=>tone(f,o.d||.18,{...o,at:i*step}));
const SFXLIB={
  click:()=>tone(1500,.035,{type:'square',v:.07}),
  tab:()=>tone(980,.05,{type:'triangle',v:.15}),
  open:()=>{tone(620,.08,{type:'triangle',v:.18});tone(930,.1,{type:'triangle',v:.16,at:.05})},
  close:()=>{tone(930,.07,{type:'triangle',v:.14});tone(620,.09,{type:'triangle',v:.12,at:.04})},
  coin:()=>{tone(1319,.09,{type:'square',v:.12});tone(1760,.22,{type:'square',v:.12,at:.07})},
  spend:()=>{tone(880,.08,{type:'triangle',v:.2});tone(587,.14,{type:'triangle',v:.2,at:.06})},
  ok:()=>arp([523,659,784],.06,{type:'triangle',v:.22}),
  craft:()=>{noise(.05,{f:3000,ft:'highpass',v:.25});noise(.05,{f:3000,ft:'highpass',v:.25,at:.1});arp([659,784,1047],.07,{type:'triangle',v:.2,at:.18})},
  levelup:()=>arp([523,659,784,1047,1319],.08,{type:'square',v:.12,d:.3}),
  error:()=>tone(196,.18,{type:'sawtooth',v:.12,to:140}),
  plant:()=>{noise(.12,{f:400,v:.35});tone(330,.1,{v:.18,at:.02})},
  harvest:()=>{noise(.08,{f:900,v:.3});arp([587,784,988],.06,{type:'triangle',v:.2,at:.05})},
  eat:()=>{for(let i=0;i<3;i++) noise(.05,{f:1800,ft:'bandpass',q:2,v:.35,at:i*.09})},
  splash:()=>{noise(.35,{f:700,v:.45});tone(500,.2,{v:.1,to:200})},
  bite:()=>{tone(1100,.05,{type:'square',v:.12});tone(1100,.05,{type:'square',v:.12,at:.09})},
  hookOk:()=>tone(880,.09,{type:'triangle',v:.28,to:1320}),
  hookMiss:()=>tone(220,.12,{type:'square',v:.12,to:150}),
  catch:()=>{noise(.25,{f:900,v:.3});arp([784,988,1175,1568],.07,{type:'triangle',v:.22})},
  escape:()=>{noise(.3,{f:600,v:.3});tone(440,.3,{v:.15,to:220})},
  hit:()=>{noise(.07,{f:2200,ft:'bandpass',q:1.5,v:.55});tone(140,.08,{v:.35,to:80})},
  crit:()=>{noise(.08,{f:3000,ft:'bandpass',q:1.5,v:.6});tone(1600,.15,{type:'triangle',v:.2,to:2400});tone(110,.1,{v:.4,to:60})},
  rockbreak:()=>{noise(.45,{f:900,v:.6});tone(90,.3,{v:.45,to:40});arp([659,880],.08,{type:'triangle',v:.18,at:.2})},
  whoosh:()=>noise(.4,{f:1400,ft:'bandpass',q:.8,v:.35}),
  dice:()=>{for(let i=0;i<5;i++) noise(.03,{f:2500+Math.random()*1500,ft:'bandpass',q:3,v:.4,at:i*.05+Math.random()*.02})},
  pick:()=>tone(740,.1,{type:'triangle',v:.25}),
  tick:()=>tone(1200,.03,{type:'sine',v:.15}),
  reveal:()=>tone(1400+Math.random()*300,.03,{type:'sine',v:.12}),
  flag:()=>tone(660,.06,{type:'square',v:.1}),
  boom:()=>{noise(.8,{f:500,v:.8});tone(70,.6,{v:.5,to:30})},
  win:()=>{arp([523,659,784],.1,{type:'square',v:.12,d:.2});arp([1047,1319],.12,{type:'square',v:.12,d:.4,at:.35})},
  lose:()=>arp([392,330,262],.14,{type:'triangle',v:.2,d:.3}),
  page:()=>noise(.06,{f:5000,ft:'highpass',v:.12}),
  msg:()=>{tone(880,.09,{type:'triangle',v:.24});tone(1318,.16,{type:'triangle',v:.22,at:.09})}
};
function SFX(n){ if(!AU.sfx) return; acInit(); if(!AC) return; const now=performance.now(); if(now-(lastSfx[n]||0)<25) return; lastSfx[n]=now; try{SFXLIB[n]&&SFXLIB[n]()}catch(e){} }
window.SFX=SFX;
window.HW_TONE=(f,d,o)=>{ if(!AU.sfx) return; acInit(); tone(f,d,o) };
window.HW_DUCK=k=>{ if(AC) G.b.gain.setTargetAtTime(AU.bgm?AU.bv/100*.32*k:0,AC.currentTime,.4) };
/* BGM: 장면별 생성형 루프 (패드 · 베이스 · 아르페지오) */
const N=s=>440*Math.pow(2,(s-69)/12);
const BGM={
  town:{bpm:84,chords:[[48,64,67,71],[45,60,64,67],[41,57,60,64],[43,59,62,65]],arp:8,lead:.5},
  story:{bpm:68,chords:[[50,65,69,72],[46,62,65,69],[43,58,62,65],[45,61,64,67]],arp:4,lead:.35},
  battle:{bpm:132,chords:[[45,60,64,69],[41,57,60,65],[43,59,62,67],[40,56,59,64]],arp:16,lead:.6,drive:true},
  mini:{bpm:100,chords:[[53,65,69,72],[50,62,65,69],[46,62,65,70],[48,60,64,67]],arp:8,lead:.45}
};
function bgmNote(f,t,d,type,v,dest){ const o=AC.createOscillator(),g=AC.createGain(),lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=type==='sawtooth'?900:2600;
  o.type=type; o.frequency.value=f; g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(v,t+Math.min(.08,d*.3)); g.gain.setValueAtTime(v,t+d*.6); g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(lp); lp.connect(g); g.connect(dest||G.b); o.start(t); o.stop(t+d+.05) }
function bgmSched(){
  if(!AC||!AU.bgm) return; if(window.HW_bgmBusy&&window.HW_bgmBusy(bgmScene)){ bgmNext=AC.currentTime+.1; return } const S=BGM[bgmScene]||BGM.town, sixteenth=60/S.bpm/4;
  while(bgmNext<AC.currentTime+.15){
    const t=bgmNext, s=bgmStep%64, bar=Math.floor(s/16)%4, ch=S.chords[bar], beat16=s%16;
    if(beat16===0) ch.slice(1).forEach(m=>bgmNote(N(m),t,sixteenth*16,'triangle',.07));
    if(S.drive){ if(beat16%2===0) bgmNote(N(ch[0]-12+(beat16%8===6?7:0)),t,sixteenth*1.6,'sawtooth',.16); if(beat16%4===0){ const g=AC.createGain(),s2=AC.createBufferSource(),f=AC.createBiquadFilter(); s2.buffer=G.noise; f.type='lowpass'; f.frequency.value=beat16%8===0?180:3000; g.gain.setValueAtTime(beat16%8===0?.5:.12,t); g.gain.exponentialRampToValueAtTime(.0001,t+.12); s2.connect(f);f.connect(g);g.connect(G.b);s2.start(t);s2.stop(t+.15) } }
    else if(beat16===0||beat16===8) bgmNote(N(ch[0]-12),t,sixteenth*7,'sine',.22);
    const every=16/S.arp; if(beat16%every===0&&Math.random()<S.lead+.3){ const m=ch[1+Math.floor(Math.random()*3)]+12+(Math.random()<.25?12:0); bgmNote(N(m),t,sixteenth*every*1.4,'sine',S.drive?.06:.09) }
    bgmNext+=sixteenth; bgmStep++;
  }
}
function bgmStart(){ if(!AC||bgmT) return; bgmNext=AC.currentTime+.1; bgmStep=0; bgmT=setInterval(bgmSched,40) }
function bgmStop(){ clearInterval(bgmT); bgmT=null }
function bgmSceneFor(id){ const s=id==='battle'?'battle':(id==='story'||id==='title')?'story':id==='mini'?'mini':'town'; if(s!==bgmScene){ bgmScene=s; bgmStep=0 } }
document.addEventListener('visibilitychange',()=>{ if(!AC) return; document.hidden?AC.suspend():AC.resume() });
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>acInit(),{capture:true}));
/* 버튼 클릭음 (자체 효과음이 있는 요소는 제외) */
document.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b||b.disabled) return;
  if(b.closest('#mnRock,[data-ms],[data-sd],[data-sdn],.yt-d,[data-ymh],#fsCast,[data-snd],#rdStage')) return;
  SFX(b.getAttribute('role')==='tab'||b.closest('.seg,.cf-tabs')?'tab':'click') },true);
/* 사운드 빠른 설정 (헤더 스피커 버튼) */
function sndIcon(){ const on=AU.bgm||AU.sfx; return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9H8L13 5V19L8 15H4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>${on?'<path d="M16 9C17.5 10.5 17.5 13.5 16 15M18.5 6.5C21.5 9.5 21.5 14.5 18.5 17.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>':'<path d="M16 9L22 15M22 9L16 15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>'}</svg>` }
function renderSndUI(){
  document.querySelectorAll('.icon-btn[data-sndbtn]').forEach(b=>{ b.innerHTML=sndIcon(); b.setAttribute('aria-label',`사운드 설정 (배경음 ${AU.bgm?'켜짐':'꺼짐'}, 효과음 ${AU.sfx?'켜짐':'꺼짐'})`) });
  const p=$('#sndPop'); if(p&&!p.hidden) p.innerHTML=sndPopHTML();
  if($('#settings')?.classList.contains('on')&&setTab==='사운드') renderSettings();
}
const swHTML=(k,l,v)=>`<button class="sw ${v?'on':''}" role="switch" aria-checked="${v}" data-snd="${k}"><span>${l}</span><i aria-hidden="true"></i><b>${v?'켜짐':'꺼짐'}</b></button>`;
const sndPopHTML=()=>`<div class="eyebrow">SOUND</div>${swHTML('bgm','배경음 (BGM)',AU.bgm)}<label class="snd-r">배경음 <input type="range" min="0" max="100" value="${AU.bv}" data-sndv="bv"></label>
  ${swHTML('sfx','효과음',AU.sfx)}<label class="snd-r">효과음 <input type="range" min="0" max="100" value="${AU.sv}" data-sndv="sv"></label><button class="btn sm ghost" data-snd="more">설정에서 더 보기</button>`;
document.addEventListener('click',e=>{
  const sb=e.target.closest('[data-sndbtn]'), pop=$('#sndPop');
  if(sb){ const r=sb.getBoundingClientRect(); pop.hidden=!pop.hidden; if(!pop.hidden){ pop.innerHTML=sndPopHTML(); pop.style.top=(r.bottom+8)+'px'; pop.style.right=Math.max(8,innerWidth-r.right)+'px' } return }
  const s=e.target.closest('[data-snd]');
  if(s){ const k=s.dataset.snd; if(k==='more'){ pop.hidden=true; setTab='사운드'; open('settings'); return } auSet(k,!AU[k]); if(k==='sfx'&&AU.sfx) SFX('ok'); return }
  if(pop&&!pop.hidden&&!e.target.closest('#sndPop')) pop.hidden=true;
});
document.addEventListener('input',e=>{ const k=e.target.dataset.sndv; if(!k) return; AU[k]=+e.target.value; auSave(); acInit(); auApply(); const o=e.target.nextElementSibling; if(o&&o.tagName==='OUTPUT') o.textContent=e.target.value });
document.addEventListener('change',e=>{ if(e.target.dataset.sndv==='sv') SFX('coin') });

function toast(m){const t=$('#toast');t.textContent=m; if(/달성/.test(m)) SFX('levelup'); else if(/부족|필요합니다|없습니다|이미 가득/.test(m)) SFX('error');t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),1900)}
function stamp(){const d=new Date();return `${d.getFullYear()}.${pad(d.getMonth()+1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`}

/* ======================= HEADER (공통) ======================= */
const HW_MAPKIDS=['plaza','sns','shop','trade','archive','mini','ach','house','rel','custom'];
function navBtns(cur){ const c0=cur==='cpage'?CURPAGE:cur, c=HW_MAPKIDS.includes(c0)&&!NAV.some(x=>x[0]===c0)?'map':c0; return NAV.map(([k,l],i)=>k==='@notice'?`<button data-open="notice" data-hwbind="nav.${i}.1">${esc(l)}</button>`:`<button data-go="${esc(k)}" aria-current="${k===c}" data-hwbind="nav.${i}.1">${esc(l)}</button>`).join('') }
function rebuildNav(){ $$('.hdr').forEach(h=>{ const n=h.querySelector('.nav'); if(n) n.innerHTML=navBtns(h.dataset.cur) }); renderHeaders() }
function renderHeaders(){
  $$('[data-header]').forEach(h=>{
    const cur=h.dataset.header;
    h.outerHTML=`<header class="hdr" data-cur="${cur}" data-anno="공통 헤더: 브랜드 / 주요 메뉴 / 접속자·재화. 모바일은 햄버거 드로어">
      <div class="brand"><button class="icon-btn hw-back" data-hwback aria-label="뒤로가기" title="뒤로가기 (이전 화면)">←</button><button class="burger icon-btn" data-open="drawer" aria-label="메뉴">≡</button>
        <button class="mark" data-go="title" aria-label="타이틀로"><b>HW</b></button>
        <small>Hello<br>World<br>Online</small></div>
      <nav class="nav" aria-label="주요 메뉴">${navBtns(cur)}</nav>
      <div class="res"><span class="online">접속 ${((window.HW&&window.HW.onlineN)?window.HW.onlineN():1).toLocaleString('ko-KR')}</span><button class="chip" data-go="shop" aria-label="글라디 · 상점으로"><i></i><span data-gold>12,480</span></button>
        <button class="icon-btn" data-go="custom" aria-label="캐릭터 꾸미기"><svg width="18" height="20" viewBox="0 0 9 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="M2 0h5v1h1v4H7v1H2V5H1V1h1zM3 3h1v1H3zM5 3h1v1H5zM1 7h7v3H1z" fill-rule="evenodd"/></svg></button><button class="icon-btn" data-hwfwin aria-label="친구 목록" title="친구"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.2"/><path d="M3 20C3 16.4 5.7 14 9 14S15 16.4 15 20"/><circle cx="16.6" cy="9" r="2.6"/><path d="M15.8 14.1C18.8 14.3 21 16.6 21 20"/></g></svg></button><button class="icon-btn" data-go="social" aria-label="채팅·친구"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5H20V16H10L5 20V16H4Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 10H16M8 13H13" stroke="currentColor" stroke-width="1.6"/></svg></button><button class="icon-btn" data-go="skillwin" aria-label="스킬창"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 3L5 13H11L10 21L19 10H13Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></button><button class="icon-btn" data-open="mail" aria-label="우편" data-anno="우편함(공지와 분리). 받지 않은 보상 수 배지"><svg width="20" height="16" viewBox="0 0 20 16" aria-hidden="true"><rect x=".75" y=".75" width="18.5" height="14.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M1 1.5l9 7 9-7" fill="none" stroke="currentColor" stroke-width="1.5"/></svg><span class="badge" data-mailbadge></span></button><button class="icon-btn" data-go="char" data-chtab="inv" aria-label="인벤토리">가방</button><button class="icon-btn" data-sndbtn aria-label="사운드 설정">${sndIcon()}</button><button class="icon-btn" data-hwhelp aria-label="도움말" title="도움말">?</button><button class="icon-btn" data-open="settings" aria-label="설정"><span class="gear">⚙</span></button></div>
    </header>`;
  });
  $('#drawer').innerHTML='<small class="mono">MENU</small>'+navBtns('')+'<button data-go="char" data-chtab="inv">가방 · 캐릭터</button><button data-hwfwin>친구</button><button data-go="social">채팅</button><button data-go="skillwin">스킬</button><button data-open="mail">우편</button><button data-sndbtn>사운드</button><button data-hwhelp>도움말</button><button data-open="settings">설정</button><button data-go="title">타이틀로</button>';
}

/* ======================= ROUTER ======================= */
const SCREENS=['chapel','map','sns','plaza','ach','cpage','title','lobby','coop','life','house','rel','shop','archive','battle','custom','skillwin','char','trade','social','story','mini'];
const HWNAV={n:0,ready:false};
addEventListener('pointerdown',()=>{HWNAV.ready=true},{once:true,capture:true}); addEventListener('keydown',()=>{HWNAV.ready=true},{once:true,capture:true});
function hwBack(){ if(stack.length){ if(stack[stack.length-1]==='confirm'&&cfLock) return; close(); return } if(document.body.dataset.screen==='battle'&&inBattle){ open('pause'); return } if(HWNAV.n>0) history.back(); else if(document.body.dataset.screen!=='lobby') go('lobby') }
function go(id,opts={}){
  if(typeof id==='string'&&/^p_/.test(id)){ if(window.HW_hasPage&&window.HW_hasPage(id)){ CURPAGE=id; id='cpage' } else id='title' }
  if(id==='cpage'&&!CURPAGE) id='title';
  if(!SCREENS.includes(id)) id='title';
  closeAll();
  $$('.screen').forEach(s=>s.classList.toggle('on',s.id===id));
  $$('.wf [data-go]').forEach(b=>b.setAttribute('aria-current',b.dataset.go===id));
  document.body.dataset.screen=id; bgmSceneFor(id);
  $('#chat').classList.toggle('on',id!=='title');
  const hid=id==='cpage'?CURPAGE:id; if(location.hash!=='#'+hid){ if(opts.fromPop||!HWNAV.ready) history.replaceState(null,'','#'+hid); else { history.pushState(null,'','#'+hid); HWNAV.n++ } }
  $$('[data-hwback]').forEach(b=>b.disabled=!HWNAV.n&&id==='lobby');
  if(id==='archive') renderArchive();
  if(id==='lobby') renderLobbyParty();
  if(id==='coop') renderCoop();
  if(id==='life') renderLife();
  if(id==='house'){ deco=false;palSel=null;fuSel=null;renderHouse() }
  if(id==='rel') renderRel();
  if(id==='shop') renderShop();
  if(id==='custom') window.renderCustom&&window.renderCustom();
  if(id==='skillwin') renderSkillWin();
  if(id==='char') renderChar();
  if(id==='trade') renderTrade();
  if(id==='social'){ renderSocial() }
  if(id==='story') renderStory();
  if(id==='mini') renderMini();
  if(id!=='battle'&&window.HW_storyLeave) window.HW_storyLeave();
  if(id==='battle') enterBattle();
  else stopBattle();
  window.scrollTo(0,0);
  renderChat();
  refreshAnno();
  if(id==='cpage') rebuildNav();
  window.HW_onScreen&&window.HW_onScreen(id,CURPAGE);
}

/* ======================= LAYERS ======================= */
const stack=[];
function open(id,opts={}){
  const el=$('#'+id); if(!el) return;
  if(id==='save') renderSlots(opts.mode||'load');
  if(id==='settings') renderSettings();
  if(id==='notice') renderNotice(0);
  if(id==='mail') renderMail();
  if(id==='estate') renderEstate();
  if(id==='grpNew') renderGrpNew();
  if(id==='lfGame') renderLg();
  if(id==='interior') renderInterior();
  if(id==='cohab') renderCohab();
  if(id==='gift') renderGift();
  if(id==='buy') renderBuy();
  if(id==='bag') renderBag(opts.tab||'bag');
  if(id==='partyView') renderPartyView();
  if(!stack.includes(id)&&id!=='confirm') SFX('open'); el.classList.add('on'); if(!stack.includes(id)) stack.push(id);
  $('#scrim').classList.toggle('on',stack.some(s=>s!=='pause'));
  const f=el.querySelector('button,select,input'); f&&f.focus({preventScroll:true});
}
function close(){
  const id=stack.pop(); if(!id) return false; SFX('close');
  if(id==='confirm'){ document.body.classList.remove('hw-lockdlg'); if(cfLock&&pending){ const fn=pending; pending=null; cfLock=false; setTimeout(fn,0) } cfLock=false }
  $('#'+id).classList.remove('on');
  $('#scrim').classList.toggle('on',stack.some(s=>s!=='pause'));
  return true;
}
function closeAll(){while(close());$('#arDet').classList.remove('on')}
let pending=null, cfLock=false;
function ask(msg,fn,k='CONFIRM',okOnly=false){cfLock=!!okOnly;document.body.classList.toggle('hw-lockdlg',cfLock);$('#cfK').textContent=k;$('#cfMsg').textContent=msg;$('#cfH').textContent=okOnly?'결과':'정말 진행할까요?';$('#cfCancel').hidden=okOnly;pending=fn;open('confirm')}

/* ======================= SAVE ======================= */
let saveMode='load';
function renderSlots(mode){
  saveMode=mode;
  $('#saveMode').textContent={load:'LOAD / 기록 불러오기',save:'SAVE / 기록 저장',new:'NEW / 새 기록을 쓸 슬롯 선택'}[mode];
  $('#slots').innerHTML=saves.map((s,i)=>s?`
    <div class="sv"><span class="no">${pad(i+1)}</span><div class="ph"><span>${s.auto?'AUTO':'SCREEN'}</span></div>
      <div><h4>${esc(s.t)} ${s.auto?'<span class="tag inv">AUTO</span>':''}</h4><p>${esc(s.ch)} · PLAY ${esc(s.play)}</p><p>${esc(s.date)}</p>
        <div class="acts">${mode==='load'?`<button class="btn solid sm" data-slot="load" data-i="${i}">불러오기</button>`:`<button class="btn solid sm" data-slot="write" data-i="${i}">덮어쓰기</button>`}
        ${s.auto?'':`<button class="btn ghost sm" data-slot="del" data-i="${i}">삭제</button>`}</div></div></div>`
    :`<button class="sv empty" ${mode==='load'?'disabled':`data-slot="write" data-i="${i}"`}><span class="mono">SLOT ${pad(i+1)} — 비어 있음${mode==='load'?'':' · 클릭하여 기록'}</span></button>`).join('');
}
function slotAction(kind,i){
  if(kind==='load') return ask(`슬롯 ${i+1}의 기록을 불러옵니다. 현재 진행은 저장되지 않습니다.`,()=>{toast('기록을 불러왔습니다');go('lobby')});
  if(kind==='del') return ask(`슬롯 ${i+1}을 삭제합니다. 되돌릴 수 없습니다.`,()=>{saves[i]=null;renderSlots(saveMode);toast('삭제되었습니다')});
  const write=()=>{
    saves[i]=saveMode==='new'?{ch:'CH.00-1',t:'프롤로그 · 첫 인사',play:'00:00:00',date:stamp()}:{ch:'CH.03-2',t:'챕터 3 · 현재 위치',play:'12:40:08',date:stamp()};
    if(saveMode==='new'){toast('새 기록을 시작합니다');go('lobby')}else{renderSlots(saveMode);toast('저장되었습니다')}
  };
  saves[i]?ask(`슬롯 ${i+1}에 덮어씁니다. 기존 기록은 사라집니다.`,write):write();
}

/* ======================= SETTINGS ======================= */
let setTab=Object.keys(SETTINGS)[0];
function renderSettings(){
  $('#setTabs').innerHTML=Object.keys(SETTINGS).map(k=>`<button role="tab" aria-selected="${k===setTab}" data-settab="${k}">${k}</button>`).join('');
  if(setTab==='계정'||setTab==='캐릭터'){ $('#setBody').innerHTML=window.HW_accountHTML?window.HW_accountHTML():''; return }
  if(setTab==='테마'){ $('#setBody').innerHTML=window.HW_XMAS?window.HW_XMAS.settingsHTML():'<p class="mono" style="font-size:12px;color:var(--mid)">테마 설정을 불러오는 중이에요. 잠시 뒤 다시 열어 주세요.</p>'; return }
  if(setTab==='사운드'){ const rg=(k,l)=>`<div class="row"><label for="snd-${k}">${l}</label><input type="range" id="snd-${k}" min="0" max="100" value="${AU[k]}" data-sndv="${k}"><output>${AU[k]}</output></div>`;
    $('#setBody').innerHTML=`<div class="row"><label>배경음 (BGM)</label>${swHTML('bgm','',AU.bgm)}<span></span></div><div class="row"><label>효과음</label>${swHTML('sfx','',AU.sfx)}<span></span></div>${rg('master','마스터 볼륨')}${rg('bv','배경음 볼륨')}${rg('sv','효과음 볼륨')}
      <p class="mono" style="font-size:11px;color:var(--mid);margin:4px 0 0">배경음은 화면에 따라 바뀝니다 (마을 · 스토리 · 전투 · 미니게임). 설정은 이 브라우저에 저장됩니다.</p>`; return }
  $('#setBody').innerHTML=SETTINGS[setTab].map((r,i)=>{
    const id=`set-${i}`;
    if(r[0]==='range') return `<div class="row"><label for="${id}">${r[1]}</label><input type="range" id="${id}" min="0" max="100" value="${r[2]}" data-out><output>${r[2]}</output></div>`;
    if(r[0]==='seg') return `<div class="row"><label>${r[1]}</label><div class="seg" role="group" aria-label="${r[1]}">${r[2].map((o,j)=>`<button aria-pressed="${j===r[3]}">${o}</button>`).join('')}</div><span></span></div>`;
    return `<div class="row"><label for="${id}">${r[1]}</label><select id="${id}">${r[2].map(o=>`<option>${o}</option>`).join('')}</select><span></span></div>`;
  }).join('');
}

/* ======================= NOTICE / OVERVIEW ======================= */
const NT={cats:['이벤트','업데이트','점검'],posts:[]};   /* 기본 공지(예시)는 없앰 — 관리자가 올린 공지만 보임 */
HW_DEF.notices=hwc0(NT);
if(HWC.notices&&Array.isArray(HWC.notices.posts)) Object.assign(NT,JSON.parse(JSON.stringify(HWC.notices)));
let ntCat='전체', ntSel=0;
function renderNotice(k){
  if(k!=null) ntSel=k;
  if(ntCat!=='전체'&&!NT.cats.includes(ntCat)) ntCat='전체';
  const list=NT.posts.map((p,i)=>[p,i]).filter(([p])=>ntCat==='전체'||p.cat===ntCat);
  if(!list.some(([,i])=>i===ntSel)) ntSel=list.length?list[0][1]:-1;
  $('#ntList').innerHTML=`<div class="hw-ntcats" role="tablist" aria-label="공지 분류">${['전체',...NT.cats].map(c=>`<button class="tag ${c===ntCat?'inv':''}" role="tab" aria-selected="${c===ntCat}" data-ntcat="${esc(c)}">${esc(c)}</button>`).join('')}</div>`
    +(list.map(([p,i])=>`<button class="btn ${i===ntSel?'solid':''}" style="justify-content:flex-start;font-size:13px" data-notice="${i}">[${esc(p.cat)}] ${esc(p.t)}</button>`).join('')||'<span class="mono">공지가 없습니다</span>');
  const p=NT.posts[ntSel], img=$('#ntImg'), body=$('#ntBody');
  $('#ntTitle').textContent=p?p.t:'공지가 없습니다';
  if(p) $('#ntTitle').setAttribute('data-hwbind',`notices.posts.${ntSel}.t`); else $('#ntTitle').removeAttribute('data-hwbind');
  $('#ntMeta').textContent=p?`${p.cat}${p.d?' · '+p.d:''}`:'';
  if(p&&p.img){ img.dataset.hwimg=p.img } else delete img.dataset.hwimg;
  if(p) img.dataset.hwimgbind=`notices.posts.${ntSel}.img`; else delete img.dataset.hwimgbind;
  const has=!!(p&&p.body&&p.body.trim());
  $('#ntLines').hidden=has; body.hidden=!has;
  body.innerHTML=has?p.body.split(/\n{2,}/).map(par=>`<p>${esc(par).replace(/\n/g,'<br>')}</p>`).join(''):'';
  if(p) body.setAttribute('data-hwbind',`notices.posts.${ntSel}.body`); else body.removeAttribute('data-hwbind');
  window.HW_applyImgs&&window.HW_applyImgs();
}
document.addEventListener('click',e=>{ const b=e.target.closest('[data-ntcat]'); if(!b||!b.closest('#notice')) return; ntCat=b.dataset.ntcat; renderNotice() });
/* 우편 (공지와 분리) */
const MAILS=[].map(m=>({...m,read:false,got:false}));
let mlSel=0;
const hasItems=m=>Object.keys(m.items).length>0;
function mailCount(){return MAILS.filter(m=>hasItems(m)&&!m.got).length}
function renderMailBadge(){const n=mailCount();$$('[data-mailbadge]').forEach(b=>b.textContent=n||'')}
function renderMail(){
  if(mlSel>=MAILS.length||mlSel<0) mlSel=0;
  const m=MAILS[mlSel];
  if(!m){ $('#mlSub').textContent='MAIL / 받지 않은 보상 0'; $('#mlList').innerHTML='<span class="mono" style="color:var(--mid);padding:12px;display:block">우편함이 비어 있어요</span>'; $('#mlDet').innerHTML='<div class="hw-empty"><b>받은 우편이 없어요</b><span>다른 시드가 보낸 선물이 이곳에 도착합니다. 받기를 누르면 가방에 들어가요.</span></div>'; $('#mlAll').disabled=true; renderMailBadge(); return }
  m.read=true;
  $('#mlSub').textContent=`MAIL / 받지 않은 보상 ${mailCount()}`;
  $('#mlList').innerHTML=MAILS.map((x,i)=>`<button class="ml ${x.read?'read':''} ${x.got||!hasItems(x)?'got':''}" aria-pressed="${i===mlSel}" data-mail="${i}">
    <span class="dot"></span><div><b>${esc(x.t)}</b><small>${esc(x.from)} · ${x.exp}${hasItems(x)?` · ${Object.entries(x.items).slice(0,2).map(([k,v])=>`${esc(k)} ×${v}`).join(', ')}${Object.keys(x.items).length>2?' 외':''}`:''}</small></div>${hasItems(x)?`<span class="tag ${x.got?'dash':'inv'}">${x.got?'수령함':'보상'}</span>`:''}</button>`).join('');
  $('#mlDet').innerHTML=`<div class="eyebrow">FROM ${esc(m.from)} · 보관 ${m.exp}</div><h3>${esc(m.t)}</h3><p>${esc(m.body)}</p>
    ${hasItems(m)?`<div class="eyebrow" style="margin-bottom:6px">첨부 아이템 · ${Object.keys(m.items).length}종 ${Object.values(m.items).reduce((a,b)=>a+b,0)}개</div><div class="ml-items">${Object.entries(m.items).map(([k,v])=>{ const it=itemOf(k); return `<div class="ml-it ${hwQCls(k)}"><div class="ph"><span>IT</span><b hidden>${esc(k)}</b></div><div class="ml-it-t"><b>${hwQLabel(k)}</b><small>${esc(it.cat||'재료')}${it.slot?' · '+EQ_SLOT[it.slot]:''}</small></div><em>×${v}</em></div>` }).join('')}</div>
    <button class="btn solid" style="margin-top:14px" data-claim="${mlSel}" ${m.got?'disabled':''}>${m.got?'수령 완료':'받기'}</button>`:'<span class="mono">첨부 아이템 없음</span>'}`;
  $('#mlAll').disabled=!mailCount();
  renderMailBadge();
}
function claim(i){
  const m=MAILS[i]; if(!m||m.got||!hasItems(m)) return;
  if(m.gid&&window.HW_giftClaim){ window.HW_giftClaim(m); return }
  Object.entries(m.items).forEach(([k,v])=>INV[k]=(INV[k]||0)+v); m.got=true;
  toast(`${m.t} — 보상을 받았습니다`); refreshInvViews();
}
let ovPage=0;
function hwOvPages(){
  const P=(NT.posts||[]).filter(p=>p&&(p.t||p.body)).slice(0,6).map(p=>{ const L=String(p.body||'').split(/\n+/).map(s=>s.trim()).filter(Boolean).slice(0,2).map(s=>s.length>38?s.slice(0,38)+'…':s); return [`${p.cat||'공지'} · ${p.t||''}`,...(L.length?L:[p.d||''])] });
  if(!P.length) return [{a:['공지','아직 올라온 공지가 없어요.'],b:['HELLO WORLD','오늘도 좋은 하루 보내세요.']}];
  const out=[]; for(let i=0;i<P.length;i+=2) out.push({a:P[i],b:P[i+1]||['공지 전체 보기','위쪽 메뉴의 「공지」에서 볼 수 있어요.']}); return out;
}
function renderOverview(){
  const OVP=hwOvPages(); if(ovPage>=OVP.length) ovPage=0;
  const n=OVP[ovPage],col=a=>`<b>${esc(a[0])}</b>${a.slice(1).map(esc).join('<br>')}`;
  $('#ovA').innerHTML=col(n.a);$('#ovB').innerHTML=col(n.b);
  $('.pager').innerHTML=OVP.map((_,i)=>`<button role="tab" aria-label="공지 ${i+1}" aria-current="${i===ovPage}" data-ov="${i}"></button>`).join('');
}

/* ======================= INVENTORY / CRAFT ======================= */
let bagTab='bag';
function canCraft(req){return Object.entries(req).every(([k,v])=>(INV[k]||0)>=v)}
let cfTab='craft', cfCat='전체', cfQty=1;
/* 여러 개를 한 번에 만들면 개수 × 75% 경험치 */
const hwQExp=q=>q>1?q*.75:1;
const CF_CATS=['전체','무기','지팡이','방패·둔기','종·하프','갑옷','투구','도구','소모품','가구'];
function cfCatOf(r){ const [name]=r; if(r[2]&&typeof r[2]==='string'&&FURN[r[2]]) return '가구'; const it=ITEM[name]||{}; if(it.wt) return it.wt==='tank'?'방패·둔기':'종·하프'; if(it.slot==='weapon') return /지팡이/.test(name)?'지팡이':'무기'; if(it.slot==='body') return '갑옷'; if(it.slot==='head') return '투구'; if(it.cat==='소모품') return '소모품'; if(it.cat==='도구') return '도구'; return '도구' }
const CF_TABS=[['craft','제작'],['cook','요리'],['jewel','세공']];
const CF_LIST=k=>k==='cook'?COOK:k==='jewel'?JEWEL:RECIPES;
const reqHTML=req=>Object.entries(req).map(([k,v])=>{const h=INV[k]||0;return h>=v?`${k} ${h}/${v}`:`<s>${k} ${h}/${v}</s>`}).join(' · ');
function hwRcDesc(kind,name,r){
  if(kind==='craft'&&r[2]&&typeof r[2]==='string'&&FURN[r[2]]) return '하우징 가구 — 거주 구획에 배치할 수 있어요.';
  if(name==='원석 감정') return '감정하면 자수정·청옥 원석 중 하나가 나와요.';
  if(name==='상급 원석 감정') return '감정하면 홍옥·비취 원석 중 하나가 나와요.';
  const it=ITEM[name]; if(!it) return '';
  const SN=HW_SN;
  const st=it.st?' '+Object.entries(it.st).map(([k,v])=>`${SN[k]} +${v}`).join(' · '):'';
  return (it.slot?`${EQ_SLOT[it.slot]} 장비${st} — `:it.use?`${it.use} — `:'')+it.d+(kind==='craft'&&it.slot?' · 만들 때 주사위 2개를 굴려 품질이 정해져요 (합 9+ 고급 · 11 희귀 · 12+ 전설, 제작 숙련도 5레벨마다 +1)':'')+(kind==='jewel'&&it.slot&&!it.bound?' · 미니게임 결과에 따라 고급·희귀·전설 품질이 나와요 (전설은 능력치 약 2배)':'');
}
function recipesHTML(kind=cfTab){
  const L=CF_LIST(kind), P=PROF[kind];
  const catBar=kind==='craft'?`<div class="cf-cats" role="group" aria-label="제작 분류">${CF_CATS.map(c=>{ const n=c==='전체'?L.length:L.filter(r=>cfCatOf(r)===c).length; return n?`<button class="${c===cfCat?'on':''}" data-cfcat="${c}">${c}<small>${n}</small></button>`:'' }).join('')}</div>`:'';
  const qBar=kind==='craft'?`<div class="cf-qty" role="group" aria-label="한 번에 만들 개수"><span class="mono">한 번에</span>${[1,5,10].map(n=>`<button data-cfqty="${n}" class="${n===cfQty?'on':''}" aria-pressed="${n===cfQty}">${n}개</button>`).join('')}<small>재료가 모자라면 되는 만큼만 · 여러 개면 경험치는 개수의 75%</small></div>`:'';
  return `${kind==='cook'?hwFoodHTML():''}${catBar}${qBar}<div class="recipes">${L.map((r,i)=>{ if(kind==='craft'&&cfCat!=='전체'&&cfCatOf(r)!==cfCat) return ''; const [name,req]=r, need=P?r[2]:0, lk=P&&P.lv<need, ok=!lk&&canCraft(req);
    const it=ITEM[name], have=kind==='craft'&&r[2]&&FURN[r[2]]?FURN[r[2]].n:(INV[name]||0);
    const info=kind==='cook'&&it?` <span class="tag">${it.use}</span>`:kind==='jewel'&&it?.st?` <span class="tag">${Object.entries(it.st).map(([k,v])=>`${HW_SN[k]} +${v}`).join(' ')}</span>`:kind==='jewel'&&!it?` <span class="tag">${name==='상급 원석 감정'?'홍옥·비취':'자수정·청옥'} 원석 1개 (무작위)</span>`:(kind==='craft'&&r[2]?' <span class="tag">가구</span>':'');
    return `<div class="rc ${lk?'lk':''} ${kind==='craft'&&r[2]&&FURN[r[2]]?'rc-furn':''}"><div class="ph"><span>${kind==='craft'&&r[2]&&FURN[r[2]]?'FURN:'+r[2]:'IT'}</span></div>
    <div><b>${name}${info}</b><small>${lk?`숙련도 Lv.${need} 필요`:reqHTML(req)}${P&&have?` · 보유 ${have}`:''}</small><small class="rc-desc">${esc(hwRcDesc(kind,name,r))}</small></div>
    <div class="rc-acts">${kind==='cook'&&have?`<button class="btn sm ghost" data-eat="${esc(name)}">먹기</button>${hwPartyOn()?`<button class="btn sm ghost" data-eatparty="${esc(name)}">나눠 먹기</button>`:''}`:''}<button class="btn sm ${ok?'solid':''}" data-craft="${kind}:${i}" ${ok?'':'disabled'}>${lk?'잠김':kind==='cook'?'요리':kind==='jewel'?(it?'세공':'감정'):'제작'}</button></div></div>`}).join('')}</div>`;
}
function craftBlock(){
  const P=PROF[cfTab]||{...ACTS.craft};
  return `<div class="cf-tabs" role="tablist" aria-label="제작 종류">${CF_TABS.map(([k,l])=>`<button role="tab" aria-selected="${k===cfTab}" data-cftab="${k}">${l}</button>`).join('')}</div>
    ${P?`<div class="cf-prof"><span class="eyebrow">${P.en} — 숙련도 Lv.${P.lv}</span><span class="mono">${P.lv>=LV_CAP?'최대 레벨':`다음 레벨까지 ${Math.ceil(100-P.exp)} · Lv.${P.lv}/${LV_CAP}`}</span><div class="meter"><i style="width:${P.exp}%"></i></div></div>`:''}
    <p class="cf-desc">${cfTab==='cook'?'농사·낚시로 얻은 재료로 요리합니다. 요리를 먹으면 스태미나가 회복되고, 특별한 요리는 잠시 능력치가 올라요. 파티 중이면 나눠 먹을 수 있어요.':cfTab==='jewel'?'광석을 감정해 원석을 얻고, 원석으로 장신구를 세공합니다. 장신구는 캐릭터 정보에서 장착합니다.':'모은 재료로 도구와 소모품을 만듭니다.'}</p>
    ${recipesHTML(cfTab)}`;
}
const hwDiceBonus=()=>Math.floor(ACTS.craft.lv/5)+(window.HW_PX&&window.HW_PX.job&&window.HW_PX.job('대장장이')?1:0)+Math.floor((window.HW_PX&&window.HW_PX.ls?window.HW_PX.ls('dex'):0)/5);
function hwRollQ(){ const b=hwDiceBonus(), s=2+Math.floor(Math.random()*6)+Math.floor(Math.random()*6)+b; return s>=12?3:s>=11?2:s>=9?1:0 }
/* 장비를 여러 개 만들면 하나씩 따로 굴린 결과를 모아 보여 줌 */
function hwCraftMany(name,q){ const got={}; for(let i=0;i<q;i++){ const n=hwQName(name,hwRollQ()); got[n]=(got[n]||0)+1 } addItems(got); SFX('win'); refreshInvViews();
  ask(`${name} ×${q} 제작 완료!\n${itemsTxt(got)}\n품질은 하나씩 따로 굴렸어요.`,()=>{},'CRAFT',true) }
function hwCraftDice(name){
  const bonus=hwDiceBonus(), d=[1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6)], sum=d[0]+d[1]+bonus;
  const qi=sum>=12?3:sum>=11?2:sum>=9?1:0, made=hwQName(name,qi);
  INV[made]=(INV[made]||0)+1; window.HW_PX&&window.HW_PX.gotItems&&window.HW_PX.gotItems({[made]:1}); refreshInvViews&&refreshInvViews();
  let el=document.getElementById('hwCraftDice'); if(!el){ el=document.createElement('div'); el.id='hwCraftDice'; el.className='hw-letter hw-cdice'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
  el.hidden=false;
  const face=(v,roll)=>`<span class="cd-die ${roll?'roll':''} ${!roll&&v===6?'max':''}">${v}</span>`;
  const paint=(a,b,done)=>{ el.innerHTML=`<div class="hw-letter-card cd-card"><small class="mono">CRAFT · 품질 주사위</small><h2 class="serif">${esc(name)}</h2>
    <div class="cd-dice">${face(a,!done)}${face(b,!done)}${bonus?`<span class="cd-plus">+${bonus}</span>`:''}</div>
    <p class="cd-sum">${done?`합계 <b>${sum}</b>`:'주사위를 굴리는 중…'}</p>
    ${done?`<p class="cd-res"><span class="q-tag q${qi}">${QUAL[qi].n} 품질</span> ${esc(name)} 제작 완료!</p>`:''}
    <p class="cd-tab mono">합 2~8 일반 · 9~10 고급 · 11 희귀 · 12 이상 전설${bonus?` · 제작 숙련도 보너스 +${bonus}`:' · 제작 숙련도 Lv.5마다 +1'}</p>
    ${done?'<button class="btn solid" data-cdok>확인</button>':''}</div>` };
  let n=0; SFX('tap'); const t=setInterval(()=>{ n++; paint(1+Math.floor(Math.random()*6),1+Math.floor(Math.random()*6),false); if(n>=9){ clearInterval(t); paint(d[0],d[1],true); SFX(qi>=2?'win':'ok') } },70);
  toast(`${made} 제작 완료 (+1)`);
}
document.addEventListener('click',e=>{ if(e.target.closest('[data-cdok]')||e.target.id==='hwCraftDice'){ const el=document.getElementById('hwCraftDice'); if(el) el.hidden=true; try{ refreshInvViews() }catch(x){} } });
function craft(kind,i){
  if(i===undefined){i=kind;kind='craft'}
  if(kind==='jewel'&&window.HW_JEWELCRAFT){ const r=JEWEL[i]; if(!r||PROF.jewel.lv<r[2]||!canCraft(r[1])) return; window.HW_JEWELCRAFT.open({name:r[0],req:r[1],tier:r[2],appraise:!ITEM[r[0]]}); return }
  if(kind==='cook'&&window.HW_COOKCRAFT){ const r=COOK[i]; if(!r||PROF.cook.lv<r[2]||!canCraft(r[1])) return; window.HW_COOKCRAFT.open({name:r[0],req:r[1],tier:r[2]}); return }
  const r=CF_LIST(kind)[i]; if(!r) return; const [name,req]=r; const P=PROF[kind];
  if(P||!canCraft(req)) return;
  const q=Math.max(1,Math.min(cfQty,...Object.entries(req).map(([k,v])=>Math.floor((INV[k]||0)/v)))), furn=r[2]&&FURN[r[2]], gear=!furn&&hwQable(name);
  Object.entries(req).forEach(([k,v])=>INV[k]-=v*q);
  hwCraftExp(12*hwQExp(q)); window.HW_ev&&window.HW_ev('craft_craft',q,{item:name,gear:gear?1:0});
  if(furn){ FURN[r[2]].n+=q; toast(`${name} ×${q} 제작 완료 — 하우징 › 꾸미기 보관함 (보유 ${FURN[r[2]].n})`) }
  else if(gear){ if(q>1) hwCraftMany(name,q); else hwCraftDice(name); return }
  else{ const ex=/수액$/.test(name)&&window.HW_PX&&window.HW_PX.job&&window.HW_PX.job('연금술사')?q:0; addItems({[name]:q+ex}); toast(`${name} 제작 완료 (+${q+ex})${ex?' — 연금술사 보너스':''}`) }
  SFX('craft'); refreshInvViews();
}
/* 제작 숙련도: 제작 · 요리 · 세공 어느 쪽으로 만들어도 오름 (요리 · 세공은 절반) */
function hwCraftExp(v){ ACTS.craft.exp+=v; levelCheck('craft'); window.HW_PX&&window.HW_PX.gain(Math.max(1,Math.ceil(v/2)),'life'); hwSaveSoon() }
/* 요리 효과: 먹으면 일정 시간 능력치가 오름 (한 번에 한 가지 · 새로 먹으면 바뀜) — LGS.food에 저장돼 새로고침해도 유지 */
function hwFood(){ const f=LGS.food, it=f&&ITEM[f.n]; return it&&it.buff&&f.until>Date.now()?{n:f.n,st:it.buff.st,until:f.until}:null }
const hwBuffTxt=st=>Object.entries(st).map(([k,v])=>`${HW_SN[k]} +${v}`).join(' · ');
function hwFoodHTML(){ const F=hwFood(), Y=hwYut(); return (F?`<p class="hw-food"><b>${esc(F.n)}</b> 효과 중 — ${hwBuffTxt(F.st)} <span class="mono">${Math.max(1,Math.ceil((F.until-Date.now())/60000))}분 남음</span></p>`:'')+(Y?`<p class="hw-food"><b>윷점 「${esc(Y.n)}」</b> — ${hwBuffTxt(Y.st)} <span class="mono">오늘 밤 12시까지</span></p>`:'') }
function hwTaste(n,who){
  const it=ITEM[n]; if(!it||!it.eat) return; const b0=st; st=Math.min(100,st+it.eat);
  if(it.buff){ LGS.food={n,until:Date.now()+it.buff.m*60000}; lgSave() }
  SFX('eat'); toast(`${who?who+'님이 나눠 준 ':''}${n} — 스태미나 +${Math.round(st-b0)}${it.buff?` · ${it.buff.m}분 동안 ${hwBuffTxt(it.buff.st)}`:''}`);
  refreshInvViews(); if($('#char').classList.contains('on')) renderChar(); hwSaveSoon();
}
function eatFood(n){ const it=ITEM[n]; if(!it?.eat||!(INV[n]>0)) return; if(st>=100&&!it.buff) return toast('스태미나가 이미 가득 찼습니다'); INV[n]--; hwTaste(n) }
const hwPartyOn=()=>!!(window.HW_COOPNET&&window.HW_COOPNET.live&&window.HW_COOPNET.live());
function eatParty(n){ const it=ITEM[n]; if(!it?.eat||!(INV[n]>0)) return; if(!hwPartyOn()) return toast('파티원이 있을 때 나눠 먹을 수 있어요 — 친구를 파티에 초대해 보세요');
  INV[n]--; window.HW_COOPNET.meal(n); hwTaste(n); addChat({ch:'party',w:'하루',t:`${n}을(를) 파티와 나눠 먹었어요`}) }
let hwSvT=0; function hwSaveSoon(){ clearTimeout(hwSvT); hwSvT=setTimeout(()=>{ try{ window.HW&&window.HW.savePlayer&&window.HW.savePlayer() }catch(e){} },4000) }
function renderBag(tab){
  bagTab=tab;
  $('#bagTabs').innerHTML=[['bag','재료 · 도구'],['craft','제작']].map(([k,l])=>`<button role="tab" aria-selected="${k===tab}" data-bagtab="${k}">${l}</button>`).join('');
  $('#bagBody').innerHTML=tab==='bag'
    ?`${hwIvSearch(Object.entries(INV).filter(([n,v])=>v>0&&hwItemHit({n,...itemOf(n)},ivQ)).length)}${sortBar()}<div class="inv">${sortItems(Object.entries(INV).map(([n,v])=>({n,v,...itemOf(n)})).filter(x=>!ivQ||hwItemHit(x,ivQ))).sort((a,b)=>(b.v>0)-(a.v>0)).map(x=>`<div class="it ${x.v?'':'zero'}"><div class="ph"><span>IT</span></div><em>${x.v}</em>${hwQLabel(x.n)}</div>`).join('')}</div>`
    :craftBlock();
}
/* 다시 그려도 보던 자리 그대로: 제작 목록 · 판매 목록 등 안쪽 스크롤을 기억했다가 되돌림 */
function hwKeep(fn){ const SEL=['#bagBody','#bagBody .recipes','#bagBody .inv','#lfDet','#lfDet .recipes','#bag .modal','#life','#chPane .iv-grid','#shGrid'], y=SEL.map(s=>{ const e=document.querySelector(s); return e?e.scrollTop:0 }), Y=window.scrollY;
  fn(); SEL.forEach((s,i)=>{ const e=document.querySelector(s); if(e&&y[i]&&e.scrollTop!==y[i]) e.scrollTop=y[i] }); if(window.scrollY!==Y) window.scrollTo(0,Y) }
function refreshInvViews(){ hwKeep(()=>{ if($('#bag').classList.contains('on')) renderBag(bagTab); if($('#life').classList.contains('on')) renderLife() }) }
const LV_CAP=30;
function levelCheck(k){const a=ACTS[k]; while(a.exp>=100&&a.lv<LV_CAP){a.exp-=100;a.lv++;toast(`${a.n} 숙련도 Lv.${a.lv} 달성!${a.lv>=LV_CAP?' (최대 레벨)':''}`)} if(a.lv>=LV_CAP){a.lv=LV_CAP;a.exp=0}}

/* ======================= LIFE ======================= */
let lifeSel='farm';
function renderLife(){
  $('#lfCards').innerHTML=ACT_KEYS.map((k,i)=>{const a=ACTS[k];return `<button class="act" data-act="${k}" aria-pressed="${k===lifeSel}">
    <span class="n">${pad(i+1)}</span><div class="ph"><span>${a.en}</span></div><b>${a.n}</b><small><span>Lv.${a.lv}</span><span>${Math.floor(a.exp)}%</span></small><div class="meter"><i style="width:${a.exp}%"></i></div></button>`}).join('');
  renderLifeDetail();
}
function renderLifeDetail(){
  const a=ACTS[lifeSel];
  $('#lfDet').innerHTML=`<div class="eyebrow">${a.en} — 숙련도 Lv.${a.lv}</div><h3>${a.n}</h3>
    <div class="meter"><i style="width:${a.exp}%"></i></div><small class="mono hw-expnote">${a.lv>=LV_CAP?`최대 레벨 · Lv.${LV_CAP}`:`다음 레벨까지 ${Math.ceil(100-a.exp)} · Lv.${a.lv} / ${LV_CAP}`}</small>
    <p style="margin:0;font-size:14px;color:var(--ink2)">${a.desc}</p>
    <div><div class="eyebrow" style="margin-bottom:4px">스태미나 ${Math.round(st)} / 100</div><div class="meter"><i id="lfSt" style="width:${st}%"></i></div></div>
    <dl class="kv"><dt>도구</dt><dd>${a.tool}</dd><dt>장소</dt><dd>${a.place}</dd><dt>스태미나</dt><dd>${a.cost?(a.costTxt?`${a.costTxt} 소모`:`회당 ${a.cost} 소모`):'소모 없음'}</dd></dl>
    ${a.drops.length?`<div><div class="eyebrow" style="margin-bottom:6px">획득 재료 · 보유</div><div class="mats">${a.drops.map(d=>`<span class="tag">${d} ×${INV[d]||0}</span>`).join('')}</div></div>`:''}
    ${lifeSel==='craft'?craftBlock():''}
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:auto">
      ${lifeSel==='craft'?'':`<button class="btn solid" id="lfDo" ${busy?'disabled':''}>${a.verb}</button>`}
      </div>`;
}

let st=100,busy=false;
/* 생활 활동 실행: 활동마다 전용 창(농장 · 낚시 · 탐사 · 채광)을 엽니다 */
let lgMode='farm';
const LGS=(()=>{try{return JSON.parse(localStorage.getItem('hw-life1'))||{}}catch(e){return {}}})();
LGS.plots=LGS.plots||Array.from({length:9},(_,i)=>i<6?{c:null}:{c:null,lock:true});
LGS.exp=LGS.exp||null; LGS.toff=LGS.toff||0;
const lgSave=()=>{try{localStorage.setItem('hw-life1',JSON.stringify(LGS))}catch(e){}};
const NOW=()=>Date.now()+LGS.toff*60000;
const mmss=ms=>{ms=Math.max(0,ms);const t=Math.ceil(ms/1000),h=Math.floor(t/3600),m=Math.floor(t%3600/60),x=t%60;return h?`${h}:${pad(m)}:${pad(x)}`:`${pad(m)}:${pad(x)}`};
/* 생활 도구는 「생활 장비」 칸에 장착해야 효과가 나요 (인벤토리에 있기만 하면 효과 없음) */
const LSLOT={'구리 낚싯대':'rod','고급 낚싯대':'rod','낚시 찌 세트':'float','철 곡괭이':'pick','은 곡괭이':'pick','금 곡괭이':'pick','물뿌리개':'farm','탐사용 랜턴':'lamp'};
const EQL_N={rod:'낚싯대',float:'낚시 찌',pick:'곡괭이',farm:'농기구',lamp:'랜턴'};
const EQL={rod:null,float:null,pick:null,farm:null,lamp:null};
const has=n=>LSLOT[n]?Object.values(EQL).includes(n):(INV[n]||0)>0;
const LS_RANK=['금 곡괭이','은 곡괭이','철 곡괭이','고급 낚싯대','구리 낚싯대','낚시 찌 세트','물뿌리개','탐사용 랜턴'];
function eqlAuto(){ LS_RANK.forEach(n=>{ const sl=LSLOT[n]; if(!EQL[sl]&&(INV[n]||0)>0){ EQL[sl]=n; INV[n]-- } }) }
const useSt=c=>{ if(st<c){ toast(`스태미나가 부족합니다 (필요 ${c}) — 요리를 먹거나 잠시 기다리세요`); return false } st-=c; return true };
const gainExp=(k,v)=>{ ACTS[k].exp+=v; levelCheck(k); hwSaveSoon(); window.HW_PX&&window.HW_PX.gain(Math.max(1,Math.ceil(v/2)),'life'); window.HW_ev&&window.HW_ev('life_'+k,1) };
const addItems=o=>{ Object.entries(o).forEach(([k,v])=>INV[k]=(INV[k]||0)+v); window.HW_PX&&window.HW_PX.gotItems&&window.HW_PX.gotItems(o) };
const itemsTxt=o=>Object.entries(o).map(([k,v])=>`${k} ×${v}`).join(', ');
function lifeAct(){ if(lifeSel==='craft') return; lgMode=lifeSel; open('lfGame') }
function renderLg(){
  const a=ACTS[lgMode];
  $('#lgK').textContent=`${a.en} · 숙련도 Lv.${a.lv} · 스태미나 ${Math.round(st)}/100`;
  $('#lgH').textContent={farm:'농장 — 마을 동쪽',fish:'낚시 — 호숫가',explore:'탐사 — 원정 보내기',mine:'채광 — 서쪽 폐광'}[lgMode];
  $('#lfGame').dataset.mode=lgMode;
  ({farm:renderFarm,fish:renderFish,explore:renderExplore,mine:renderMine})[lgMode]();
}
const lgOpen=()=>$('#lfGame').classList.contains('on');
function hwFarmFig(){
  const b=document.getElementById('figFarm'), sub=document.getElementById('figFarmSub'); if(!b||!sub) return;
  const plots=(LGS.plots||[]).filter(p=>!p.lock), now=NOW();
  const ready=plots.filter(p=>p.c&&now>=p.at+p.dur), grow=plots.filter(p=>p.c&&now<p.at+p.dur).sort((a,c)=>(a.at+a.dur)-(c.at+c.dur)), empty=plots.filter(p=>!p.c).length;
  b.textContent='수확 가능한 작물 '+ready.length;
  let t;
  if(ready.length){ const by={}; ready.forEach(p=>by[p.c]=(by[p.c]||0)+1); t=Object.entries(by).map(([k,v])=>k+' '+v).join(' · ')+' — 지금 수확하세요' }
  else if(grow.length){ const s=Math.max(0,Math.ceil((grow[0].at+grow[0].dur-now)/1000)), h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60;
    t=grow[0].c+' 다 자라기까지 '+(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(x).padStart(2,'0')+(grow.length>1?' · 자라는 중 '+grow.length+'칸':'') }
  else t=empty?'빈 밭 '+empty+'칸 · 씨앗을 심어 보세요':'밭이 없습니다';
  sub.textContent=t;
  const f=b.closest('.fig'); if(f) f.classList.toggle('hw-ready',ready.length>0);
}
setInterval(()=>{ const l=document.getElementById('lobby'); if(l&&l.classList.contains('on')) hwFarmFig() },1000);
function lgRefreshOuter(){ hwFarmFig(); if($('#life').classList.contains('on')) renderLife(); if($('#bag').classList.contains('on')) renderBag(bagTab) }

/* ---------- 농사 ---------- */
const CROPS=[['감자',10,20,'#c9a46a'],['당근',15,25,'#f07b2c'],['밀',20,30,'#e3c454'],['토마토',30,40,'#e0402c'],['양배추',40,45,'#7cc46a'],['옥수수',45,50,'#f2cf3a'],['호박',60,70,'#f09a2c'],['딸기',90,90,'#e23c5a'],['수박',120,140,'#3fa34d']];
const cropOf=n=>CROPS.find(c=>c[0]===n);
const PLOT_COST=[800,1500,2500];
let fmSeed='감자',fmFert=false;
const growMs=(c,fert)=>cropOf(c)[1]*60000*(has('물뿌리개')?.85:1)*(fert?.5:1);
function plotSVG(p){
  if(p.lock) return `<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><path d="M13 18V14A7 7 0 0 1 27 14V18M11 18H29V31H11Z" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`;
  if(!p.c) return '';
  const col=cropOf(p.c)[3], pr=Math.min(1,(NOW()-p.at)/p.dur);
  if(pr<.25) return `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><ellipse cx="20" cy="27" rx="5" ry="3.4" fill="#5a3a1e"/></svg>`;
  if(pr<.6) return `<svg viewBox="0 0 40 40" width="44" height="44" aria-hidden="true"><path d="M20 30V20" stroke="#3a9a4a" stroke-width="2.6"/><path d="M20 22C20 16 16 14 11 14C11 19 15 22 20 22ZM20 20C20 14 24 12 29 12C29 17 25 20 20 20Z" fill="#5cc46a"/></svg>`;
  if(pr<1) return `<svg viewBox="0 0 40 40" width="50" height="50" aria-hidden="true"><path d="M20 33V14" stroke="#2f8a3e" stroke-width="3"/><path d="M20 24C20 17 15 14 8 14C8 21 14 24 20 24ZM20 19C20 12 25 9 32 9C32 16 26 19 20 19ZM20 30C20 25 25 23 30 23C30 28 25 30 20 30Z" fill="#4ab25a"/></svg>`;
  return `<svg viewBox="0 0 40 40" width="54" height="54" aria-hidden="true"><path d="M20 12C20 7 16 5 12 5C12 9 15 12 20 12ZM20 12C20 7 24 5 28 5C28 9 25 12 20 12Z" fill="#4ab25a"/><circle cx="20" cy="24" r="11" fill="${col}" stroke="#151515" stroke-width="1.6"/><circle cx="16" cy="20" r="3" fill="#fff" opacity=".55"/></svg>`;
}
function renderFarm(){
  const sp=has('물뿌리개')?' · 물뿌리개 -15%':'';
  $('#lgBody').innerHTML=`<div class="fm-seeds" role="radiogroup" aria-label="심을 씨앗">${CROPS.map(([n,m,pr,col])=>`<button class="fm-seed ${n===fmSeed?'on':''}" role="radio" aria-checked="${n===fmSeed}" data-fmseed="${n}">
      <i style="background:${col}"></i><b>${n}${window.HW_PX&&!window.HW_PX.seedKnown(n)?' <span class="fm-lock">미발견</span>':''}</b><small>${m>=60?`${m/60}시간`:`${m}분`} · 씨앗 ${INV[n+' 씨앗']||0}</small></button>`).join('')}</div>
    <div class="fm-bar"><span class="mono">선택: <b>${fmSeed} 씨앗</b> · 보유 ${INV[fmSeed+' 씨앗']||0}${sp}</span>
      ${window.HW_PX&&!window.HW_PX.seedKnown(fmSeed)?'<button class="btn sm" disabled>탐사에서 이 씨앗을 발견하면 살 수 있어요</button>':`<button class="btn sm" data-fmbuy="5">씨앗 5개 구매 · ${fmt(cropOf(fmSeed)[2]*5)} 글라디</button>`}
      <label class="fm-fert"><input type="checkbox" id="fmFert" ${fmFert?'checked':''} ${has('비료')?'':'disabled'}> 비료 사용 (시간 절반 · 보유 ${INV['비료']||0})</label>
      <button class="btn sm solid" data-fmall>다 자란 작물 모두 수확</button></div>
    <div class="fm-grid" id="fmGrid">${LGS.plots.map((p,i)=>plotHTML(p,i)).join('')}</div>
    <p class="lg-note mono">빈 칸을 누르면 선택한 씨앗을 심습니다(스태미나 3). 다 자라면 칸을 눌러 수확하세요. 창을 닫거나 새로고침해도 시간은 흐릅니다.</p>`;
}
function plotHTML(p,i){
  if(p.lock){ const k=LGS.plots.filter(x=>x.lock).indexOf(p); const first=LGS.plots.findIndex(x=>x.lock)===i;
    return `<button class="fm-plot lock" data-fmplot="${i}" ${first?'':'disabled'}>${plotSVG(p)}<b>${first?`밭 확장 · ${fmt(PLOT_COST[k]||2500)} 글라디`:'잠김'}</b></button>` }
  if(!p.c) return `<button class="fm-plot empty" data-fmplot="${i}"><span class="fm-no mono">${pad(i+1)}</span><b>+ ${fmSeed} 심기</b></button>`;
  const left=p.at+p.dur-NOW(), done=left<=0;
  return `<button class="fm-plot ${done?'ready':'grow'}" data-fmplot="${i}"><span class="fm-no mono">${pad(i+1)}${p.fert?' · 비료':''}</span>${plotSVG(p)}<b>${p.c}</b>
    <small class="mono" data-fmleft="${i}">${done?'수확하기':mmss(left)}</small>${done?'':`<span class="meter"><i data-fmpr="${i}" style="width:${Math.min(100,(NOW()-p.at)/p.dur*100)}%"></i></span>`}</button>`;
}
function plotClick(i){
  const p=LGS.plots[i];
  if(p.lock){ const k=LGS.plots.filter(x=>x.lock).indexOf(p), cost=PLOT_COST[k]||2500;
    if(WALLET.gold<cost) return toast('글라디가 부족합니다');
    return ask(`밭 한 칸을 ${fmt(cost)} 글라디에 확장합니다.`,()=>{WALLET.gold-=cost;renderWallet();delete p.lock;lgSave();toast('밭이 넓어졌습니다');open('lfGame')}) }
  if(!p.c){ const sd=fmSeed+' 씨앗'; if(!has(sd)) return toast(`${sd}이 없습니다 — 위에서 구매하세요`); if(!useSt(3)) return;
    const fert=fmFert&&has('비료'); INV[sd]--; if(fert) INV['비료']--;
    Object.assign(p,{c:fmSeed,at:NOW(),dur:growMs(fmSeed,fert),fert}); SFX('plant'); if(!has('비료')) fmFert=false; lgSave(); gainExp('farm',2); renderLg(); lgRefreshOuter(); return }
  if(NOW()<p.at+p.dur) return toast(`${p.c} — ${mmss(p.at+p.dur-NOW())} 남았습니다`);
  harvest([i]);
}
function harvest(idx){
  const got={}; let seeds=0;
  idx.forEach(i=>{const p=LGS.plots[i]; const n=2+Math.floor(Math.random()*2)+(ACTS.farm.lv>=6?1:0); got[p.c]=(got[p.c]||0)+n; if(Math.random()<.35){seeds++;INV[p.c+' 씨앗']=(INV[p.c+' 씨앗']||0)+1} gainExp('farm',4+Math.round(cropOf(p.c)[1]/10)); LGS.plots[i]={c:null}});
  if(window.HW_PX&&window.HW_PX.job&&window.HW_PX.job('농부')) Object.keys(got).forEach(k=>{ if(!/씨앗/.test(k)) got[k]+=1 });
  addItems(got); lgSave(); SFX('harvest'); toast(`수확: ${itemsTxt(got)}${seeds?` · 씨앗 +${seeds}`:''}`); renderLg(); lgRefreshOuter();
}

/* ---------- 낚시 (타이밍 미니게임) ---------- */
const FISHES=[['붕어',34,55,22,3,'가볍다'],['송어',24,70,19,3,'가볍다'],['유리피라미',26,60,21,3,'가볍게 톡톡 건드린다'],['이끼붕어',18,65,20,3,'가볍다'],['은어',16,85,17,3,'제법 묵직하다'],['백화송사리',12,80,18,3,'으스스하게 가볍다'],['안개빙어',10,90,17,3,'차갑고 미끄럽다'],
  ['메기',12,100,15,4,'묵직하다'],['녹청뱀장어',8,110,15,4,'꿈틀꿈틀 몸을 비튼다'],['연어',10,120,13,4,'아주 묵직하다'],['노을쏘가리',7,115,14,4,'힘이 세다'],['수정게',6,95,13,4,'딱딱한 것이 걸렸다'],['황금잉어',4,150,10,5,'수면이 금빛으로 일렁인다!'],
  ['냉각수 잉어',5,125,13,4,'따뜻한 물결이 인다'],['별비늘농어',4,135,12,5,'반짝이며 몸부림친다'],['심연아귀',3,140,11,5,'바닥으로 끌어당긴다'],['오르비스 철갑상어',2,150,10,5,'엄청나게 무겁다'],['무지개 정령어',1,170,9,5,'물빛이 일곱 색으로 갈라진다!']];
const FISH_LV={'붕어':1,'송어':1,'유리피라미':1,'이끼붕어':2,'은어':3,'백화송사리':4,'안개빙어':5,'메기':6,'녹청뱀장어':7,'연어':8,'노을쏘가리':9,'수정게':10,'황금잉어':12,'냉각수 잉어':12,'별비늘농어':15,'심연아귀':18,'오르비스 철갑상어':22,'무지개 정령어':26};
window.HW_FISHES=FISHES; window.HW_FISH_LV=FISH_LV;
/* 낚시터: 아크 저수조는 처음부터, 나머지는 탐사(from = 탐사지 번호)에서 발견 */
const FISH_SPOTS=[
 {k:'res',n:'아크 저수조',d:'아크 아래 인공 저수조. 흔한 물고기가 많아요.',fish:['붕어','송어','유리피라미','이끼붕어','은어','메기','황금잉어']},
 {k:'moss',n:'이끼 호수',from:1,d:'북쪽 숲 안쪽, 이끼가 수면을 덮은 호수.',fish:['이끼붕어','은어','백화송사리','연어','노을쏘가리','황금잉어']},
 {k:'cool',n:'냉각수 배출구',from:2,d:'유적 아래로 아크의 따뜻한 냉각수가 흘러나오는 곳.',fish:['냉각수 잉어','메기','녹청뱀장어','심연아귀']},
 {k:'cave',n:'동굴 지하수',from:3,d:'호수 동굴 깊은 곳의 어둡고 차가운 물.',fish:['유리피라미','녹청뱀장어','수정게','심연아귀']},
 {k:'fog',n:'안개 협곡 개울',from:4,d:'안개 낀 협곡 바닥을 흐르는 빠른 개울.',fish:['안개빙어','연어','노을쏘가리','오르비스 철갑상어']},
 {k:'star',n:'별빛 해안',from:5,d:'별이 지는 언덕 아래, 별 조각이 반짝이는 물가.',fish:['별비늘농어','무지개 정령어','수정게','오르비스 철갑상어','황금잉어']}
];
const zoneOn=k=>k==='res'||!!(window.HW_PX&&window.HW_PX.zone&&window.HW_PX.zone(k));
let FS={phase:'idle',log:{},spot:'res'},fsKeyT=0;
document.addEventListener('click',e=>{ const b=e.target.closest('[data-fsspot]'); if(!b||FS.phase!=='idle'||!zoneOn(b.dataset.fsspot)) return; FS.spot=b.dataset.fsspot; SFX('tap'); renderFish() });
function rollFish(){ const bait=has('미끼 묶음'), SP=(FISH_SPOTS.find(s=>s.k===FS.spot)||FISH_SPOTS[0]).fish; const w=FISHES.map((f,i)=>ACTS.fish.lv<(FISH_LV[f[0]]||1)||!SP.includes(f[0])?0:f[1]*(bait&&i>=2?1.8:1)); if(!w.some(x=>x>0)) return FISHES.find(f=>SP.includes(f[0]))||FISHES[0]; let r=Math.random()*w.reduce((a,b)=>a+b,0); for(let i=0;i<w.length;i++){ if((r-=w[i])<0) return FISHES[i] } return FISHES[0] }
function renderFish(){
  const bonus=[has('고급 낚싯대')?'고급 낚싯대 구간 +6':has('구리 낚싯대')?'구리 낚싯대 구간 +3':'', has('낚시 찌 세트')?'찌 세트 속도 -15%':'', has('미끼 묶음')?`미끼 사용 (보유 ${INV['미끼 묶음']})`:''].filter(Boolean).join(' · ')||'장비 효과 없음';
  if(!zoneOn(FS.spot)) FS.spot='res'; const SPOT=FISH_SPOTS.find(s=>s.k===FS.spot)||FISH_SPOTS[0];
  $('#lgBody').innerHTML=`<div class="fs-spots" role="tablist" aria-label="낚시터">${FISH_SPOTS.map(s=>{const on=zoneOn(s.k);return `<button role="tab" class="fs-spot ${s.k===FS.spot?'on':''}" data-fsspot="${s.k}" ${on&&FS.phase==='idle'?'':'disabled'} aria-selected="${s.k===FS.spot}"><b>${on?s.n:'???'}</b><small>${on?`어종 ${s.fish.length}`:`탐사: ${ROUTES[s.from].n}`}</small></button>`}).join('')}</div><p class="fs-spotd mono">${SPOT.d}</p><div class="fs-wrap"><div class="fs-lake sp-${SPOT.k}" id="fsLake">
      <svg class="fs-water" viewBox="0 0 400 220" preserveAspectRatio="none" aria-hidden="true"><path d="M0 70H400" stroke="#9fdcff" stroke-width="2"/><path d="M30 120H120M210 150H330M80 185H170M260 100H370" stroke="#5c90ff" stroke-width="2" stroke-linecap="round" opacity=".6"/></svg>
      <div class="fs-bob ${FS.phase}" id="fsBob" aria-hidden="true"><i></i></div>
      <div class="fs-msg" id="fsMsg" aria-live="assertive"></div>
      <div class="fs-game" id="fsGame" hidden>
        <div class="fs-meta"><span id="fsHint"></span><span class="mono" id="fsCount"></span></div>
        <div class="fs-track" id="fsTrack"><div class="fs-zone" id="fsZone"></div><div class="fs-curw" id="fsCur"><div class="fs-cur"></div></div></div>
        <div class="fs-pips" id="fsPips"></div>
      </div></div>
    <aside class="fs-side"><div class="eyebrow">이번 낚시 기록</div><div class="mats">${Object.keys(FS.log).length?Object.entries(FS.log).map(([k,v])=>`<span class="tag">${k} ×${v}</span>`).join(''):'<span class="mono">아직 없음</span>'}</div>
      <div class="eyebrow" style="margin-top:12px">${SPOT.n} 어종 (희귀할수록 빠름)</div><ol class="fs-list">${FISHES.filter(f=>SPOT.fish.includes(f[0])).map(f=>{const lk=ACTS.fish.lv<(FISH_LV[f[0]]||1), seen=!window.HW_PX||window.HW_PX.seen(f[0]); return `<li class="${lk?'lk':''}"><b>${seen?f[0]:'???'}</b><small>${lk?`낚시 Lv.${FISH_LV[f[0]]}`:`${f[4]}번 성공`}</small></li>`}).join('')}</ol>
      <p class="mono lg-note">${bonus}</p></aside></div>
    <div class="lg-acts"><button class="btn solid" id="fsCast">${FS.phase==='idle'?'찌 던지기 (ST 6)':FS.phase==='wait'?'기다리는 중…':'낚아채기 (Space)'}</button></div>`;
  $('#fsMsg').textContent=FS.phase==='idle'?'찌를 던져 입질을 기다리세요.':'';
}
function fishCast(){
  if(FS.phase==='game') return fishHook();
  if(FS.phase!=='idle') return;
  { const SP=(FISH_SPOTS.find(s=>s.k===FS.spot)||FISH_SPOTS[0]).fish, mn=Math.min(...SP.map(n=>FISH_LV[n]||1)); if(ACTS.fish.lv<mn) return toast(`이 낚시터는 낚시 숙련도 Lv.${mn}부터 낚을 수 있어요`) }
  if(!useSt(6)) return;
  if(has('미끼 묶음')) INV['미끼 묶음']--;
  FS.phase='wait'; SFX('splash'); FS.fish=rollFish(); renderFish(); $('#fsMsg').textContent='찌가 물 위에 떠 있다…';
  clearTimeout(FS.t); FS.t=setTimeout(()=>{ if(!lgOpen()||lgMode!=='fish'){FS.phase='idle';return}
    $('#fsMsg').textContent='입질! 바늘이 초록 구간에 들어올 때 낚아채세요';
    $('#fsBob').classList.add('bite'); SFX('bite'); setTimeout(fishStart,500) },1200+Math.random()*2600);
}
function fishStart(){
  if(!lgOpen()||lgMode!=='fish') return;
  const f=FS.fish, rod=(has('고급 낚싯대')?6:has('구리 낚싯대')?3:0)+(window.HW_PX&&window.HW_PX.job&&window.HW_PX.job('낚시꾼')?4:0)+Math.floor((window.HW_PX&&window.HW_PX.ls?window.HW_PX.ls('sense'):0)/3);
  Object.assign(FS,{phase:'game',pos:0,dir:1,hit:0,miss:0,need:f[4],speed:f[2]*(has('낚시 찌 세트')?.85:1),zw:f[3]+rod,last:performance.now()});
  FS.cur=null; $('#fsBob')?.classList.remove('bite'); document.body.classList.add('hw-fishing'); $('#fsCast').textContent='낚아채기 (Space)'; $('#fsGame').hidden=false; $('#fsHint').textContent=`손맛: ${f[5]}`;
  fishZone(); fishPips(); requestAnimationFrame(fishLoop);
}
function fishZone(){ FS.zx=8+Math.random()*(84-FS.zw); const z=$('#fsZone'); if(z){ z.style.left=FS.zx+'%'; z.style.width=FS.zw+'%' } }
function fishPips(){ const p=$('#fsPips'); if(!p) return; p.innerHTML=`<span>성공 ${'●'.repeat(FS.hit)}${'○'.repeat(FS.need-FS.hit)}</span><span>놓침 ${'×'.repeat(FS.miss)}${'·'.repeat(3-FS.miss)}</span>`; $('#fsCount').textContent=`${FS.hit}/${FS.need}` }
function fishLoop(t){
  if(FS.phase!=='game') return;
  if(!lgOpen()||lgMode!=='fish'){ FS.phase='idle'; document.body.classList.remove('hw-fishing'); return }
  const dt=Math.min(50,t-FS.last)/1000; FS.last=t;
  FS.pos+=FS.dir*FS.speed*dt; if(FS.pos>=100){FS.pos=100;FS.dir=-1} if(FS.pos<=0){FS.pos=0;FS.dir=1}
  let c=FS.cur; if(!c||!c.isConnected) c=FS.cur=$('#fsCur'); if(c) c.style.transform='translate3d('+FS.pos.toFixed(2)+'%,0,0)';
  requestAnimationFrame(fishLoop);
}
function fishHook(){
  if(FS.phase!=='game') return;
  const ok=FS.pos>=FS.zx-1&&FS.pos<=FS.zx+FS.zw+1, tr=$('#fsTrack');
  tr.classList.remove('ok','no'); void tr.offsetWidth; tr.classList.add(ok?'ok':'no');
  SFX(ok?'hookOk':'hookMiss');
  if(ok){ FS.hit++; FS.speed*=1.08; if(FS.hit>=FS.need) return fishEnd(true); fishZone() } else { FS.miss++; if(FS.miss>=3) return fishEnd(false) }
  fishPips();
}
function fishEnd(win){
  const f=FS.fish; FS.phase='idle'; document.body.classList.remove('hw-fishing');
  SFX(win?'catch':'escape');
  if(win){ INV[f[0]]=(INV[f[0]]||0)+1; FS.log[f[0]]=(FS.log[f[0]]||0)+1; window.HW_PX&&window.HW_PX.fish(f[0]); gainExp('fish',6+FISHES.indexOf(f)*4) }
  renderFish(); lgRefreshOuter(); $('#lgK').textContent=`FISHING · 숙련도 Lv.${ACTS.fish.lv} · 스태미나 ${Math.round(st)}/100`;
  $('#fsMsg').innerHTML=win?`<b>${f[0]}</b>을(를) 낚았다! (+1)`:`${f[0]==='황금잉어'?'금빛 그림자가':'물고기가'} 바늘을 털고 도망쳤다…`;
}

/* ---------- 탐사 (실시간 대기) ---------- */
const ROUTES=[
  {n:'마을 뒷산',m:10,loot:[['목재',2,4],['약초',1,2],['당근 씨앗',0,1],['밀 씨앗',0,1]],d:'가볍게 다녀오는 산책 코스.'},
  {n:'북쪽 숲',m:20,loot:[['목재',2,3],['버섯',1,3],['약초',1,2],['토마토 씨앗',0,1],['양배추 씨앗',0,1]],d:'이름을 되찾은 숲. 버섯이 많다.'},
  {n:'버려진 유적',m:30,loot:[['지도 조각',1,2],['고대 파편',0,1],['석탄',1,2],['옥수수 씨앗',0,1]],d:'무너진 돌기둥 사이의 옛 기록.'},
  {n:'호수 동굴',m:40,loot:[['은광석',1,2],['버섯',1,2],['비취 원석',0,1],['호박 씨앗',0,1]],d:'물이 스며드는 서늘한 동굴.'},
  {n:'안개 협곡',m:50,rope:1,loot:[['금광석',1,2],['고대 파편',1,2],['지도 조각',1,2],['딸기 씨앗',0,1]],d:'밧줄 없이는 내려갈 수 없는 협곡.'},
  {n:'별이 지는 언덕',m:60,rope:1,loot:[['별가루',1,2],['홍옥 원석',0,1],['고대 파편',1,1],['수박 씨앗',0,1]],d:'밤마다 별 조각이 떨어지는 언덕.'},
  /* 비공개 탐사지 (hid: 처음 한 번 열 때 드는 「탐사 지도」 수) — 목록 순서는 저장 데이터와 연결돼 있으니 뒤에만 추가 */
  {n:'잊힌 관측 초소',m:45,hid:1,loot:[['지도 조각',2,3],['고대 파편',1,2],['심해 빛비늘',0,1],['별가루',0,1]],d:'지도에서 지워진 초소. 마지막 근무자의 기록이 아직 켜져 있다.'},
  {n:'백화의 정원',m:70,hid:2,rope:1,loot:[['백화 섬유',3,5],['백화 결정',1,2],['약초',2,4],['별빛 수정',0,1]],d:'백화가 사람 손길처럼 가지런히 핀 곳. 누가 가꾸는지는 알 수 없다.'},
  {n:'가라앉은 아크 선미',m:90,hid:3,rope:1,loot:[['골렘 코어 파편',2,3],['미스릴광석',1,3],['금강석 원석',0,1],['월장석 원석',0,1],['고대 파편',2,3]],d:'착륙하던 날 떨어져 나간 아크의 뒷부분. 문이 안쪽에서 잠겨 있다.'}
];
const exOpen=i=>!ROUTES[i].hid||(LGS.unl||[]).includes(i);
function hwExUnlock(i){ const r=ROUTES[i]; if(!r||exOpen(i)) return; if((INV['탐사 지도']||0)<r.hid) return toast(`탐사 지도 ${r.hid}장이 필요해요 (지금 ${INV['탐사 지도']||0}장) — 제작에서 지도 조각 3개로 만들어요`);
  INV['탐사 지도']-=r.hid; LGS.unl=[...(LGS.unl||[]),i]; lgSave(); SFX('win'); hwSaveSoon(); toast(`비공개 탐사지 「${r.n}」을(를) 발견했어요!`); if(lgOpen()&&lgMode==='explore') renderLg(); lgRefreshOuter() }
const exMs=r=>r.m*60000*(has('탐사용 랜턴')?.8:1)*(window.HW_PX&&window.HW_PX.job&&window.HW_PX.job('탐험가')?.8:1)*(1-Math.min(20,(window.HW_PX&&window.HW_PX.ls?window.HW_PX.ls('sense'):0))/100)*(window.HW_PET&&window.HW_PET.cut?window.HW_PET.cut():1);
const exSlots=()=>Math.min(4,1+Math.floor(ACTS.explore.lv/5));
function exList(){ if(LGS.ex){ LGS.exs=(LGS.exs||[]).concat([LGS.ex]); LGS.ex=null } if(!Array.isArray(LGS.exs)) LGS.exs=[]; return LGS.exs }
/* v20 탐사 중 무전 선택지 — 탐사가 30% 진행되면 한 번 나옴. risk: 조난 확률 (조난되면 친구 구조를 기다리거나 30분 뒤 혼자 탈출 · 전리품 절반) */
const EX_EV=[
 {id:'door',t:'무너진 문 너머에서 희미한 신호가 깜박여요. 탐사대가 어떻게 할지 물어요.',c:[['문을 비집고 들어간다',{loot:1,risk:.25,msg:'안쪽에서 쓸 만한 것들을 찾았어요!'}],['신호만 기록하고 지나간다',{item:{'지도 조각':1},msg:'신호 좌표를 지도 조각에 옮겨 적었어요.'}]]},
 {id:'storm',t:'모래 폭풍이 다가와요. 무전 너머로 바람 소리가 거세요.',c:[['바위 뒤에서 기다린다',{time:.2,msg:'폭풍이 지나갈 때까지 기다렸어요. 조금 늦어져요.'}],['폭풍을 뚫고 전진한다',{time:-.25,risk:.3,msg:'폭풍을 뚫고 지름길로 빠져나왔어요!'}]]},
 {id:'sprout',t:'백화에 물들지 않은 작은 싹을 발견했어요.',c:[['조심스럽게 캐어 온다',{item:{'약초':2},msg:'싹을 화분에 옮겨 담았어요.'}],['표식만 남기고 둔다',{gold:150,msg:'오르가 무전으로 고맙다고 해요. 연구 수당을 보내 준대요.'}]]},
 {id:'shadow',t:'안개 속에서 무언가가 탐사대를 따라와요.',c:[['먹이를 두고 간다',{cost:{'당근':1},loot:1,msg:'그림자가 먹이를 물고 사라지더니, 반짝이는 걸 두고 갔어요.'}],['조용히 피해 간다',{time:.1,msg:'멀리 돌아서 피했어요.'}],['쫓아낸다',{risk:.35,item:{'고대 파편':1},msg:'그림자가 떨어뜨린 고대 파편을 주웠어요.'}]]},
 {id:'cache',t:'옛 탐사대가 남긴 보급 상자가 보여요.',c:[['연다',{gold:300,msg:'여비가 두둑이 들어 있었어요.'}],['다음 탐사대를 위해 남겨 둔다',{item:{'응급 수액':1},msg:'엘리: 착하네요. 대신 수액 하나 챙겨 가요.'}]]},
 {id:'cliff',t:'좁은 절벽길이에요. 밧줄을 쓰면 안전해요.',c:[['밧줄을 쓴다',{cost:{'밧줄':1},loot:1,msg:'안전하게 건너 절벽 아래 광맥까지 들렀어요.'}],['그냥 건넌다',{risk:.4,loot:1,msg:'아슬아슬했지만 건넜어요!'}]]},
 {id:'star',t:'하늘에서 별똥이 떨어졌어요!',c:[['떨어진 곳으로 간다',{time:.15,item:{'별가루':1},msg:'뜨거운 별가루를 담아 왔어요.'}],['소원을 빈다',{gold:50,msg:'…아무 일도 없었지만 기분이 좋아요.'}]]},
 {id:'echo',t:'「에코」라고 자신을 소개하는 목소리가 무전에 섞여 들어와요.',c:[['대답한다',{item:{'지도 조각':1},risk:.15,msg:'에코가 길 하나를 알려 주고 사라졌어요.'}],['무전을 끈다',{msg:'조용해졌어요.'}]]}
];
const exSeed=E=>Math.abs(Math.floor(E.at/1000)+E.r)%EX_EV.length;
const exDone=E=>!!E&&!E.stuck&&NOW()>=E.at+E.dur;
function hwExTick(E){ const now=NOW();
  if(E.stuck&&E.selfAt&&now>=E.selfAt){ E.stuck=false; E.half=true; E.res='혼자 힘으로 빠져나왔어요 (이번 탐사 전리품 절반)'; E.dur=Math.max(E.dur,now-E.at); lgSave() }
  if(!E.ev&&!E.stuck&&now>=E.at+E.dur*.3&&now<E.at+E.dur){ E.ev=EX_EV[exSeed(E)].id; lgSave() } }
function hwExChoose(j,c){ const E=exList()[j]; if(!E||E.ch!=null||E.stuck) return; const ev=EX_EV.find(x=>x.id===E.ev), o=ev&&ev.c[c]; if(!o) return; const f=o[1];
  if(f.cost){ for(const [k,v] of Object.entries(f.cost)) if((INV[k]||0)<v) return toast(`${k}이(가) 부족해요`); Object.entries(f.cost).forEach(([k,v])=>INV[k]-=v) }
  E.ch=c; E.mod={loot:f.loot||0,item:f.item||null,gold:f.gold||0};
  if(f.time) E.dur=Math.max(60000,Math.round(E.dur*(1+f.time)));
  if(f.risk&&Math.random()<f.risk){ E.stuck=true; E.stuckAt=NOW(); E.selfAt=NOW()+30*60000; E.res='조난! 탐사대가 길을 잃었어요. 친구에게 구조를 요청하거나, 30분 뒤 혼자 빠져나올 수 있어요.'; SFX('hookMiss') }
  else { E.res=f.msg||'계속 나아가요.'; SFX('ok') }
  lgSave(); renderExplore(); window.HW_ev&&window.HW_ev('ex_choice',1) }
function hwExRescued(sid,nick){ const E=exList().find(x=>x.sos===sid); if(!E||!E.stuck) return false; E.stuck=false; E.rescuedBy=nick||'친구'; E.res=`${E.rescuedBy}님이 구조하러 와 줬어요! 덕분에 무사히 탐사를 이어가요 (구조 보너스 +1회 전리품)`; E.mod=E.mod||{loot:0}; E.mod.loot=(E.mod.loot||0)+1; E.dur=Math.max(E.dur,NOW()-E.at); lgSave(); try{ if(lgOpen()&&lgMode==='explore') renderExplore() }catch(e){} return true }
const exTag=n=>{ const s=/ 씨앗$/.test(n), known=!s||!window.HW_PX||window.HW_PX.seedKnown(n.replace(/ 씨앗$/,'')); return `<span class="tag ${s?'dash':''}">${known?n:'??? 씨앗'}</span>` };
function renderExplore(){
  exList().forEach(hwExTick);
  const L=exList(), slots=exSlots(), now=NOW(), ready=L.filter(exDone).length;
  const runs=L.length?`<div class="ex-runs">${L.map((E,j)=>{ const r=ROUTES[E.r], left=E.at+E.dur-now, done=exDone(E), ev=E.ev&&E.ch==null&&!E.stuck?EX_EV.find(x=>x.id===E.ev):null;
    return `<div class="ex-now ${done?'done':''} ${E.stuck?'stuck':''}"><div><small class="eyebrow">탐사대 ${j+1}</small><b>${r.n}</b><span class="mono" data-exleft="${j}">${E.stuck?'조난 중':done?'귀환 완료!':`남은 시간 ${mmss(left)}`}</span></div>
      ${E.stuck?`<div class="ex-ev stuck"><small class="eyebrow">SOS · 조난</small><p>${esc(E.res||'')}</p><div class="ex-acts"><button class="btn solid sm" data-exsos="${j}" ${E.sos?'disabled':''}>${E.sos?'구조 요청 보냄 · 친구를 기다리는 중':'친구에게 구조 요청'}</button><span class="mono" data-exself="${j}">혼자 탈출까지 ${mmss(E.selfAt-now)}</span></div></div>`
        :ev?`<div class="ex-ev"><small class="eyebrow">무전 · 선택</small><p>${esc(ev.t)}</p><div class="ex-acts">${ev.c.map((o,c)=>`<button class="btn sm ${c?'':'solid'}" data-exch="${j}:${c}">${esc(o[0])}${o[1].cost?` <small>(${Object.entries(o[1].cost).map(([k,v])=>esc(k)+' '+v).join(', ')})</small>`:''}${o[1].risk?' <small class="ex-risk">위험</small>':''}</button>`).join('')}</div></div>`
        :E.res?`<p class="ex-res">${esc(E.res)}</p>`:''}
      ${!done?`<p class="ex-radio mono" data-exradio="${j}">${esc(window.HW_SCRIPT?window.HW_SCRIPT.explore(r.n,j):'')}</p>`:''}
      <div class="meter"><i data-expr="${j}" style="width:${Math.min(100,(now-E.at)/E.dur*100)}%"></i></div>
      <div class="ex-acts">${done?`<button class="btn solid sm" data-exclaim="${j}">보상 받기</button>`:`<button class="btn ghost sm" data-excancel="${j}">취소</button>`}</div></div>` }).join('')}
    ${ready>1?`<button class="btn solid" data-exclaimall>귀환한 탐사대 모두 보상 받기 (${ready})</button>`:''}</div>`:'';
  const on=new Set(L.map(E=>E.r)), full=L.length>=slots;
  $('#lgBody').innerHTML=`<div class="ex-slots"><span class="mono">탐사대 <b>${L.length} / ${slots}</b> 출발 중</span><small class="mono">${slots<4?`탐사 숙련도 Lv.${slots*5}이 되면 ${slots+1}팀까지 보낼 수 있어요`:'최대 4팀까지 보낼 수 있어요'}</small></div>${runs}
    <div class="ex-list">${ROUTES.map((r,i)=>{ if(!exOpen(i)){ const hv=INV['탐사 지도']||0; return `<div class="ex-r hid"><div class="ex-h"><b>비공개 탐사지</b><span class="mono">??:??</span></div><p>지도에 없는 곳이에요. 「탐사 지도」를 쓰면 위치를 알아낼 수 있어요. 한 번 열면 계속 갈 수 있어요.</p><div class="mats"><span class="tag ${hv>=r.hid?'':'dash'}">탐사 지도 ${hv}/${r.hid}</span></div><button class="btn sm ${hv>=r.hid?'solid':''}" data-exunlock="${i}" ${hv>=r.hid?'':'disabled'}>${hv>=r.hid?`탐사 지도 ${r.hid}장 쓰고 열기`:'탐사 지도 부족'}</button></div>` } const need=r.rope&&!has('밧줄'), busy=on.has(i), dis=busy||full||need;
      return `<div class="ex-r"><div class="ex-h"><b>${r.n}</b><span class="mono">${mmss(exMs(r))}</span></div><p>${r.d}</p>
      <div class="mats">${r.loot.map(([n])=>exTag(n)).join('')}${r.rope?'<span class="tag dash">밧줄 1 소모</span>':''}${[...FISH_SPOTS.filter(s=>s.from===i).map(s=>s.k),...VEINS.filter(v=>v.from===i).map(v=>v.zone)].some(k=>!zoneOn(k))?'<span class="tag dash">??? 장소</span>':''}</div>
      <button class="btn sm ${dis?'':'solid'}" data-exgo="${i}" ${dis?'disabled':''}>${busy?'탐사 중':full?'탐사대가 모두 나가 있어요':need?'밧줄 필요':'탐사 보내기 · ST 10'}</button></div>` }).join('')}</div>
    <p class="lg-note mono">같은 곳에는 한 팀만 보낼 수 있어요. 탐사에서 처음 발견한 씨앗은 그때부터 농장·보급창에서 살 수 있어요.${has('탐사용 랜턴')?' 탐사용 랜턴으로 시간 20% 단축 중.':''}${has('탐사 지도')?' 탐사 지도 덕분에 전리품 한 번 더 굴림.':''} 창을 닫아도 진행돼요.</p>`;
  try{ window.HW_EXUI&&window.HW_EXUI.after($('#lgBody')) }catch(e){ console.warn(e) }
}
function exGo(i){ const r=ROUTES[i], L=exList(); if(!exOpen(i)) return toast('아직 위치를 모르는 곳이에요 — 탐사 화면에서 탐사 지도로 열 수 있어요'); if(L.length>=exSlots()||L.some(E=>E.r===i)) return; if(r.rope&&!has('밧줄')) return; if(!useSt(10)) return; if(r.rope) INV['밧줄']--;
  L.push({r:i,at:NOW(),dur:exMs(r)}); lgSave(); SFX('whoosh'); toast(`${r.n}(으)로 탐사대를 보냈습니다`); renderLg(); lgRefreshOuter() }
function exClaim(idx){
  const L=exList(), now=NOW(); L.forEach(hwExTick); const pickI=(idx||L.map((_,j)=>j)).filter(j=>exDone(L[j])); if(!pickI.length) return;
  const got={}; let g=0, names=[];
  const newZones=[];
  pickI.forEach(j=>{ const r=ROUTES[L[j].r]; names.push(r.n); if(window.HW_PX&&window.HW_PX.findZones){ [...FISH_SPOTS.filter(s=>s.from===L[j].r).map(s=>({k:s.k,n:'낚시터 「'+s.n+'」'})),...VEINS.filter(v=>v.from===L[j].r).map(v=>({k:v.zone,n:'광맥 「'+v.n+'」'}))].forEach(z=>{ if(window.HW_PX.findZones(z.k,L[j].r)) newZones.push(z.n) }) } const E=L[j], gE={}, roll=()=>r.loot.forEach(([n,a,b])=>{const q=a+Math.floor(Math.random()*(b-a+1)); if(q) gE[n]=(gE[n]||0)+q}); roll(); if(has('탐사 지도')) roll(); const M=E.mod||{}; for(let x=0;x<(M.loot||0);x++) roll(); if(M.item) Object.entries(M.item).forEach(([k,v])=>gE[k]=(gE[k]||0)+v);
    Object.entries(gE).forEach(([k,v])=>{ const q=E.half?Math.floor(v/2):v; if(q>0) got[k]=(got[k]||0)+q }); g+=Math.round((r.m*8+(M.gold||0))*(E.half?.5:1)); gainExp('explore',r.m) });
  pickI.sort((a,b)=>b-a).forEach(j=>L.splice(j,1));
  WALLET.gold+=g; renderWallet(); addItems(got); SFX('ok'); lgSave();
  const found=window.HW_PX?window.HW_PX.seedsFrom(got):[];
  renderLg(); lgRefreshOuter();
  ask(`${names.join(' · ')} 탐사 귀환!\n획득: ${itemsTxt(got)||'없음'}\n여비 정산 +${fmt(g)} 글라디${newZones.length?`\n\n새 장소 발견: ${newZones.join(', ')} — 생활 › 낚시·채광에서 갈 수 있어요!`:''}${found.length?`\n\n새 씨앗 발견: ${found.join(', ')} — 이제 농장·보급창에서 살 수 있어요!`:''}`,()=>{},'EXPEDITION',true)
}

/* ---------- 채광 (두드리기 미니게임) ---------- */
const VEINS=[{n:'얕은 광맥',hp:12,ores:['철광석','구리광석','석탄'],gem:.08,gems:['자수정 원석','청옥 원석']},
  {n:'중간 광맥',hp:22,ores:['철광석','은광석','석탄'],gem:.12,gems:['자수정 원석','청옥 원석'],req:'철 곡괭이'},
  {n:'깊은 광맥',hp:34,ores:['은광석','금광석'],gem:.2,gems:['홍옥 원석','비취 원석','청옥 원석'],req:'은 곡괭이'}];
VEINS.push({n:'수정 동굴',hp:26,ores:['은광석','석탄','철광석'],gem:.3,gems:['자수정 원석','청옥 원석','월장석 원석','별빛 수정'],req:'철 곡괭이',zone:'m_cave',from:3},
  {n:'유적 심층 광맥',hp:30,ores:['흑요석','철광석','고대 파편'],gem:.18,gems:['비취 원석','흑요석','백화 결정'],req:'철 곡괭이',zone:'m_ruin',from:2},
  {n:'협곡 절벽 광맥',hp:40,ores:['미스릴광석','금광석','은광석'],gem:.22,gems:['홍옥 원석','금강석 원석'],req:'은 곡괭이',zone:'m_fog',from:4},
  {n:'별똥 분화구',hp:48,ores:['미스릴광석','별가루','금광석'],gem:.3,gems:['별빛 수정','금강석 원석','월장석 원석'],req:'금 곡괭이',zone:'m_star',from:5});
const PICKS=[['금 곡괭이',4],['은 곡괭이',3],['철 곡괭이',2]];
const pickPow=()=>{const p=PICKS.find(([n])=>has(n));return (p?p[1]:1)+1+(window.HW_PX&&window.HW_PX.job&&window.HW_PX.job('광부')?1:0)+Math.floor((window.HW_PX&&window.HW_PX.ls?window.HW_PX.ls('sense'):0)/8)};
const pickOk=req=>!req||PICKS.slice(0,PICKS.findIndex(p=>p[0]===req)+1).some(([n])=>has(n));
let MN={on:false};
function renderMine(){
  $('#lgBody').innerHTML=`<div class="mn-wrap"><div class="mn-veins">${VEINS.map((v,i)=>{const zl=v.zone&&!zoneOn(v.zone), ok=pickOk(v.req)&&!zl;return `<button class="mn-v ${MN.vi===i?'on':''} ${zl?'zl':''}" data-mnv="${i}" ${ok&&!MN.on?'':'disabled'}>
      <b>${zl?'??? 광맥':v.n}</b><small>${zl?`탐사 「${ROUTES[v.from].n}」에서 발견`:v.ores.join(' · ')}</small><small class="mono">${zl?'미발견':ok?`단단함 ${v.hp} · 원석 ${Math.round(v.gem*100)}%`:`${v.req} 이상 필요`}</small></button>`}).join('')}
      <p class="lg-note mono">곡괭이 피해 ${pickPow()}${PICKS.find(([n])=>has(n))?` (${PICKS.find(([n])=>has(n))[0]})`:' (맨손에 가까운 낡은 곡괭이)'} · 균열 명중 시 ×3</p></div>
    <div class="mn-stage" id="mnStage">
      <div class="mn-hud"><span class="mono" id="mnTime">10.0s</span><div class="meter mn-hp"><i id="mnHp" style="width:100%"></i></div></div>
      <button class="mn-rock" id="mnRock" aria-label="바위 두드리기" ${MN.on?'':'disabled'}>
        <svg viewBox="0 0 200 170" aria-hidden="true"><polygon points="40,40 110,12 170,46 186,118 128,160 46,150 14,96" fill="#5a5f73" stroke="#151515" stroke-width="3"/>
        <polygon points="40,40 110,12 104,64 52,78" fill="#70768c"/><polygon points="104,64 170,46 186,118 128,104" fill="#4a4f62"/>
        <g id="mnOres">${[[70,100],[130,80],[96,124],[150,128]].map(([x,y])=>`<polygon points="${x},${y-9} ${x+9},${y} ${x},${y+9} ${x-9},${y}" fill="#9fdcff" stroke="#151515" stroke-width="1.5"/>`).join('')}</g>
        <path id="mnCrack" d="M100 20L92 60L108 84L96 120" fill="none" stroke="#151515" stroke-width="3" opacity="0"/></svg>
        <span class="mn-weak" id="mnWeak" hidden></span></button>
      <div class="mn-msg" id="mnMsg" aria-live="polite">${MN.on?'':'광맥을 고르고 시작하세요. 10초 안에 바위를 깨면 광석을 얻습니다.'}</div>
      <div class="lg-acts"><button class="btn solid" id="mnStart" ${MN.on?'disabled':''}>캐기 시작 (ST 12)</button></div></div></div>`;
}
function mineStart(){
  if(MN.on) return; const vi=MN.vi??0, v=VEINS[vi]; if(v.zone&&!zoneOn(v.zone)) return toast('아직 발견하지 못한 광맥이에요 — 탐사에서 찾아 보세요'); if(!pickOk(v.req)) return toast(`${v.req} 이상이 필요합니다`);
  if(!useSt(12)) return;
  MN={on:true,vi,hp:v.hp,max:v.hp,end:performance.now()+10000}; renderMine(); $('#mnMsg').textContent='두드려라! 빛나는 균열을 노리면 3배';
  mineWeak(); requestAnimationFrame(mineLoop); $('#mnRock').focus({preventScroll:true});
}
function mineWeak(){ const w=$('#mnWeak'); if(!w||!MN.on) return; w.hidden=false; w.style.left=(22+Math.random()*56)+'%'; w.style.top=(22+Math.random()*52)+'%'; clearTimeout(MN.wt); MN.wt=setTimeout(mineWeak,900+Math.random()*500) }
function mineLoop(t){
  if(!MN.on) return; if(!lgOpen()||lgMode!=='mine'){ MN.on=false; clearTimeout(MN.wt); return }
  const left=MN.end-t, el=$('#mnTime'); if(el) el.textContent=(Math.max(0,left)/1000).toFixed(1)+'s';
  if(left<=0) return mineEnd(false);
  requestAnimationFrame(mineLoop);
}
function mineHit(e){
  if(!MN.on) return; const weak=e&&e.target.closest('#mnWeak');
  const d=pickPow()*(weak?3:1); MN.hp=Math.max(0,MN.hp-d); SFX(weak?'crit':'hit');
  const r=$('#mnRock'); r.classList.remove('hit'); void r.offsetWidth; r.classList.add('hit');
  $('#mnHp').style.width=(MN.hp/MN.max*100)+'%'; $('#mnCrack').setAttribute('opacity',(1-MN.hp/MN.max).toFixed(2));
  const st0=$('#mnStage'), b=st0.getBoundingClientRect(), x=(e?.clientX??b.left+b.width/2)-b.left, y=(e?.clientY??b.top+b.height/2)-b.top;
  const f=document.createElement('span'); f.className='mn-pop'+(weak?' crit':''); f.textContent=weak?`-${d} 균열!`:`-${d}`; f.style.left=x+'px'; f.style.top=y+'px'; st0.appendChild(f); setTimeout(()=>f.remove(),650);
  if(weak) mineWeak();
  if(MN.hp<=0) mineEnd(true);
}
function mineEnd(win){
  const v=VEINS[MN.vi]; const ratio=1-MN.hp/MN.max; MN.on=false; clearTimeout(MN.wt); SFX(win?'rockbreak':'lose');
  const got={}; const ore=()=>{const o=pick(v.ores);got[o]=(got[o]||0)+1};
  if(win){ for(let i=0;i<2+Math.floor(Math.random()*2);i++) ore(); if(Math.random()<v.gem){const g=pick(v.gems);got[g]=(got[g]||0)+1} gainExp('mine',8+MN.vi*5) }
  else if(ratio>=.5){ ore(); gainExp('mine',3) }
  addItems(got); renderMine(); lgRefreshOuter(); $('#lgK').textContent=`MINING · 숙련도 Lv.${ACTS.mine.lv} · 스태미나 ${Math.round(st)}/100`;
  $('#mnMsg').innerHTML=win?`바위를 깼다! <b>${itemsTxt(got)}</b>`:Object.keys(got).length?`시간 초과 — 부스러기에서 ${itemsTxt(got)}을(를) 건졌다`:'시간 초과 — 바위가 너무 단단했다';
}

/* 실시간 타이머 갱신 (농장 · 탐사) */
setInterval(()=>{
  if(!lgOpen()) return;
  if(lgMode==='farm'){ let re=false; LGS.plots.forEach((p,i)=>{ if(!p.c) return; const left=p.at+p.dur-NOW(), el=document.querySelector(`[data-fmleft="${i}"]`);
      if(left<=0&&el&&el.textContent!=='수확하기') re=true; else if(el&&left>0){ el.textContent=mmss(left); const pr=document.querySelector(`[data-fmpr="${i}"]`); if(pr) pr.style.width=Math.min(100,(NOW()-p.at)/p.dur*100)+'%' } });
    if(re) renderFarm() }
  if(lgMode==='explore'){ let re=false; exList().forEach((E,j)=>{ const was=E.stuck||!!E.ev; hwExTick(E); if((E.stuck||!!E.ev)!==was) re=true; const left=E.at+E.dur-NOW(), el=document.querySelector(`[data-exleft="${j}"]`); if(!el) return; if(E.stuck){ const s=document.querySelector(`[data-exself="${j}"]`); if(s) s.textContent=`혼자 탈출까지 ${mmss(E.selfAt-NOW())}`; return } if(exDone(E)){ if(!el.textContent.includes('완료')) re=true } else { el.textContent=`남은 시간 ${mmss(left)}`; const p=document.querySelector(`[data-expr="${j}"]`); if(p) p.style.width=Math.min(100,(NOW()-E.at)/E.dur*100)+'%' } }); if(re) renderExplore() }
},1000);
document.addEventListener('click',e=>{
  if(FS.phase==='game'&&e.target.closest('#fsLake')){ fishHook(); return }
  const t=e.target.closest('button'); if(!t||!t.closest('#lfGame')) return; const d=t.dataset;
  if(d.fmseed){ fmSeed=d.fmseed; renderFarm() }
  else if(d.fmbuy){ if(window.HW_PX&&!window.HW_PX.seedKnown(fmSeed)) return toast('탐사에서 이 씨앗을 발견하면 살 수 있어요'); const c=cropOf(fmSeed)[2]*5; if(WALLET.gold<c) return toast('글라디가 부족합니다'); WALLET.gold-=c; renderWallet(); INV[fmSeed+' 씨앗']=(INV[fmSeed+' 씨앗']||0)+5; toast(`${fmSeed} 씨앗 5개 구매 (-${fmt(c)} 글라디)`); renderFarm() }
  else if(d.fmplot!=null){ plotClick(+d.fmplot) }
  else if('fmall' in d){ const r=LGS.plots.map((p,i)=>p.c&&NOW()>=p.at+p.dur?i:-1).filter(i=>i>=0); r.length?harvest(r):toast('아직 다 자란 작물이 없습니다') }
  else if(t.id==='fsCast'){ if(e.detail===0&&performance.now()-fsKeyT<500) return; fishCast() }
  else if(d.exgo!=null){ exGo(+d.exgo) }
  else if(d.exch){ const [j,c]=d.exch.split(':').map(Number); hwExChoose(j,c) }
  else if(d.exsos!=null){ window.HW_EXUI&&window.HW_EXUI.sos(+d.exsos) }
  else if(d.exclaim!=null){ exClaim([+d.exclaim]) }
  else if('exclaimall' in d){ exClaim(null) }
  else if(d.excancel!=null){ const j=+d.excancel; ask('탐사를 취소합니다. 사용한 스태미나와 밧줄은 돌아오지 않습니다.',()=>{exList().splice(j,1);lgSave();open('lfGame')}) }
  else if(d.mnv!=null){ MN.vi=+d.mnv; renderMine() }
  else if(t.id==='mnStart'){ mineStart() }
  else if(t.id==='mnRock'){ mineHit(e) }
});
document.addEventListener('change',e=>{ if(e.target.id==='fmFert') fmFert=e.target.checked });
document.addEventListener('keydown',e=>{
  if(!lgOpen()||stack[stack.length-1]!=='lfGame') return;
  if(lgMode==='fish'&&e.key===' '&&!(e.target.matches?e.target:document.body).matches('input')){ e.preventDefault(); fsKeyT=performance.now(); if(!e.repeat) fishCast() }
});

/* ======================= CO-OP ======================= */
let coSel=0,party=[{name:'하루 (나)',me:true,role:'딜러',lv:1,ready:false},null,null,null],matchT=null;
const hwRaidNeed=()=>{ const r=(window.HW&&window.HW.content&&window.HW.content.raid)||HWC.raid||{}; return r.need==null?'3-3':String(r.need) };
function hwRaidLock(co){
  const c=COOP[co]; if(c&&c.minLv&&(window.HW_PX?window.HW_PX.lv:1)<c.minLv) return `캐릭터 Lv.${c.minLv}부터 도전할 수 있어요`;
  if(c&&c.event&&!hwEvOn(c)) return '이벤트 기간이 끝났어요';
  if(!c||!/레이드/.test(c.type)||c.extreme) return '';
  const need=hwRaidNeed(); if(!need) return '';
  const ep=ST_ALL.find(e=>e.id===need); if(!ep||SP.done.includes(need)) return '';
  return `스토리 EP ${need} 「${ep.t}」을(를) 클리어하면 입장할 수 있어요`;
}
function renderCoop(){
  if(hwCoHidden(coSel)&&!(()=>{ try{ return STORY_FIGHT }catch(e){ return null } })()) coSel=0;
  let coN=0; $('#coList').innerHTML=COOP.map((c,i)=>hwCoHidden(i)?'':`<button class="co-item ${c.story?'is-story':''} ${c.extreme?'is-ex':''} ${c.event?'is-ev':''}" aria-pressed="${i===coSel}" data-co="${i}"><div class="ph"><span>${++coN}</span></div><div><b>${c.n}${hwRaidLock(i)?' <span class="hw-raid-tag">잠김</span>':''}${c.story?' <span class="hw-raid-tag st">스토리 전용</span>':''}${c.min>=4?' <span class="hw-raid-tag ex">4인</span>':c.duo?' <span class="hw-raid-tag duo">2인</span>':c.solo?' <span class="hw-raid-tag duo">1인</span>':''}${c.event?' <span class="hw-raid-tag ev">~'+c.until.slice(5).replace('-','.')+'</span>':''}</b><small>${c.type} · Lv.${c.lv}+ · ${c.size} · ${c.diff}</small></div></button>`).join('');
  const c=COOP[coSel];
  $('#coName').textContent=c.n;
  const rl=hwRaidLock(coSel);
  $('#coInfo').innerHTML=`${c.type}<br>권장 Lv.${c.lv}+ · ${c.size}<br>난이도 ${c.diff}`+(rl?`<br><b class="hw-raid-lock">입장 조건 · ${esc(rl)}</b>`:'');
  hwDropsUI(coSel); try{ window.HW_EXUI&&window.HW_EXUI.coop(COOP[coSel]) }catch(e){ console.warn(e) }
  renderParty(); renderRooms();
}
function hwDropsUI(co){
  let box=document.getElementById('coDrops');
  if(!box){ const h=document.querySelector('#coop .co-head'); if(!h) return; h.insertAdjacentHTML('afterend','<section class="co-drops" id="coDrops" aria-label="드랍 아이템"></section>'); box=document.getElementById('coDrops') }
  const c=COOP[co]||{}, T=hwLootTable(co)||HW_LOOT_MOB, pct=p=>p>=1?'확정':p>=.1?Math.round(p*100)+'%':(Math.round(p*1000)/10)+'%', q=(a,b)=>a===b?'×'+a:'×'+a+'~'+b;
  const row=(n,qt,ch,rare)=>{ const it=ITEM[n]||{}; return `<li class="${rare?'rare':''}"><div class="ph"><span>IT</span></div><div><b>${esc(n)}</b><small>${esc(it.d||'')}</small></div><span class="co-dq">${qt}</span><span class="co-dp ${ch==='확정'?'sure':''}">${ch}</span></li>` };
  box.innerHTML=`<div class="co-drops-h"><span class="eyebrow">DROPS · 드랍 아이템</span><span class="mono">${c.daily?'오늘의 보스는 원래 보스와 같은 표 · 첫 처치 보상은 따로':c.story?'스토리 전투 공통 표':'처치할 때마다 굴림 · 파티원마다 따로'}</span></div>
    <ul class="co-drop-list">
      <li class="gold"><span class="coin"></span><div><b>글라디</b><small>처치 보상</small></div><span class="co-dq">${fmt(T.g[0])}~${fmt(T.g[1])}</span><span class="co-dp sure">확정</span></li>
      ${(T.ore||[]).map(([n,a,b])=>row(n,q(a,b),'확정',false)).join('')}
      ${(T.rare||[]).map(([n,p,a,b])=>row(n,q(a,b),pct(p),p<1)).join('')}
    </ul>
    <p class="co-drops-note">경험치 +${window.HW_PX?window.HW_PX.battleExp(co):0} · 희귀 표시는 확률로 나오는 아이템이에요${(T.rare||[]).some(r=>/핵석|호박석|형광석|혈석|진주석|쌍성|꽃잎석|눈결정/.test(r[0]))?' · 보스 전용 부산물은 세공(장신구) · 제작(무기 · 갑옷) 재료예요':''}</p>`;
}
const hwPImg=p=>{ const v=p.me?window.HW_CHARIMG:(window.HW_IMGNET&&window.HW_IMGNET.cached?window.HW_IMGNET.cached(p.uid):null); return typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(v)?v:'' };
function renderParty(){
  window.HW_PARTYINFO&&window.HW_PARTYINFO(party);
  $('#party').innerHTML=party.map((p,i)=>p?`<div class="pm" data-puid="${esc(p.uid||'')}"><span class="no">${pad(i+1)}</span><div class="ph ${hwPImg(p)?'pimg':''}">${hwPImg(p)?`<img src="${hwPImg(p)}" alt="">`:`<span>${p.me?'ME':'CHARACTER'}</span>`}</div>
      <b>${esc(p.name)}</b><small>Lv.${p.me&&window.HW_PX?window.HW_PX.lv:(p.lv||1)} · ${p.job?esc(window.HW_JOBNAME?window.HW_JOBNAME(p.job):p.job):''}${p.job?' · ':''}${p.role}${p.me?` <button type="button" class="pm-job" data-go="char">직업 변경</button>`:''}</small><span class="tag ${p.ready?'inv':'dash'}">${p.ready?'준비 완료':'대기'}</span></div>`
    :`<div class="pm empty ${matchT?'searching':''}"><span class="no">${pad(i+1)}</span><div class="ph"><span>${matchT?'탐색 중…':'빈 슬롯'}</span></div><b>—</b><small>${matchT?'매칭 대기':'초대 가능'}</small><span class="tag dash">EMPTY</span></div>`).join('');
  { const lb=$('#coLeave'); if(lb){ const others=party.some(p=>p&&!p.me), lead=!window.HW_COOPNET||!window.HW_COOPNET.leader||window.HW_COOPNET.isLeader(); lb.hidden=!others; lb.textContent=lead?'파티 해산':'파티 나가기' } }
  renderLobbyParty();
  const n=party.filter(Boolean).length, allReady=party.filter(Boolean).every(p=>p.ready);
  $('#departBtn').disabled=!(n>=COOP[coSel].min&&allReady);
  { const mn=COOP[coSel].min||1, db=$('#departBtn'); db.textContent=n<mn?`출발 → (${mn}명 필요 · 지금 ${n}명)`:'출발 →'; db.title=n<mn?`${COOP[coSel].n}은(는) ${mn}명이 모여야 출발할 수 있어요`:'' }
  $('#matchBtn').style.display='none'; /* 다른 플레이어 매칭은 서버 미연동 — 자동 동료 대신 혼자 출격 */
  $('#matchState').textContent=matchT?`매칭 중 · ${n}/4`:`파티 ${n}/4 · ${allReady?'전원 준비':'준비 대기'}`;
  $('#readyBtn').setAttribute('aria-pressed',party[0].ready);
  $('#readyBtn').textContent=party[0].ready?'준비 취소':'준비';
  window.HW_COOPNET&&window.HW_COOPNET.note&&window.HW_COOPNET.note();
}
function renderRooms(){
  $('#rooms').innerHTML='<span class="mono" style="color:var(--mid)">열린 공개 방이 없습니다 · 준비를 누르면 혼자서도 출격할 수 있어요</span>';
}
/* 로비 파티 확인창 + 파티 상세 모달 */
function renderLobbyParty(){
  const n=party.filter(Boolean).length;
  $('#lpCount').textContent=`${n} / 4`;
  $('#lobbyParty').innerHTML=party.map((p,i)=>p
    ?`<button class="slot" data-open="partyView"><div class="ph"><span>C${i+1}</span></div><div><b>Character ${pad(i+1)}</b><small>${p.me?hwTitleTag():''}${esc(p.name)} · ${p.role}${p.me?' · 나':''}</small></div></button>`
    :`<button class="slot empty" data-go="coop"><div class="ph"><span>+</span></div><div><b>Character ${pad(i+1)}</b><small>빈 자리 · 파티원 찾기</small></div></button>`).join('');
}
function renderPartyView(){
  const n=party.filter(Boolean).length;
  $('#pvSub').textContent=`PARTY / ${n} · 4 — ${COOP[coSel].n}`;
  $('#pvBody').innerHTML=party.map((p,i)=>p
    ?`<div class="pv-row"><div class="ph ${hwPImg(p)?'pimg':''}">${hwPImg(p)?`<img src="${hwPImg(p)}" alt="">`:`<span>C${i+1}</span>`}</div><div><b>Character ${pad(i+1)} — ${p.me?hwTitleTag():''}${esc(p.name)}</b><small>Lv.${p.me&&window.HW_PX?window.HW_PX.lv:p.lv} · ${p.job?esc(p.job)+' · ':''}${p.role}${p.me?' · 파티장':''}</small></div>
      <div class="r"><span class="tag ${p.ready?'inv':'dash'}">${p.ready?'준비 완료':'대기'}</span>${p.me?'<button class="btn sm" data-go="custom">꾸미기</button>':`<button class="btn sm ghost" data-whisper="${esc(p.name)}">귓속말</button>`}</div></div>`
    :`<div class="pv-row"><div class="ph" style="border-style:dashed"><span>+</span></div><div><b style="color:var(--mid)">Character ${pad(i+1)} — 빈 자리</b><small>협동 전투에서 매칭 또는 공개 방 참가</small></div><div class="r"></div></div>`).join('');
  $('#pvLeave').disabled=n<2;
}
function toggleMatch(){ toast('다른 플레이어와의 매칭은 준비 중이에요. 준비를 누르면 혼자 출격할 수 있습니다.') }

/* ---- 스킬 데이터 (스킬창 · 전투 공용) ---- */
const SKICON={
 atk:'M5 19L17 7M14 4H20V10M7 15L9 17M4 20L6 18',
 smash:'M14 3L20 9L16 13L10 7ZM12 9L4 17L7 20L15 12M3 21H11',
 combo:'M4 18L18 4M8 20L20 8M3 11L11 3',
 pierce:'M3 12H19M15 7L20 12L15 17M3 9V15',
 fire:'M12 3C14 7 18 9 18 14A6 6 0 0 1 6 14C6 11 8 9 9 7C10 10 11 11 12 11C12 8 11 6 12 3Z',
 guard:'M12 3L20 6V12C20 17 16 20 12 21C8 20 4 17 4 12V6Z',
 counter:'M12 3L20 6V12C20 17 16 20 12 21C8 20 4 17 4 12V6ZM9 12H15M12.5 9.5L15 12L12.5 14.5',
 heal:'M12 20C7 16 3 13 3 9A4.5 4.5 0 0 1 12 6.5A4.5 4.5 0 0 1 21 9C21 13 17 16 12 20ZM12 9V15M9 12H15',
 regen:'M12 21V11M12 11C12 7 9 5 5 5C5 9 8 11 12 11ZM12 13C12 9 15 7 19 7C19 11 16 13 12 13ZM18 17L19 15L20 17L22 18L20 19L19 21L18 19L16 18Z',
 haste:'M13 3L5 13H11L10 21L19 10H13Z',
 dodge:'M4 16C8 16 10 13 12 10C14 7 16 6 20 6M4 20C10 20 14 16 16 12M15 4L20 6L18 11',
 ult1:'M12 2L14 9L21 9L15.5 13.5L17.5 21L12 16.5L6.5 21L8.5 13.5L3 9L10 9Z',
 ult2:'M3 19A9 9 0 0 1 21 19ZM12 10V6M7 12L4.5 9.5M17 12L19.5 9.5M2 19H22',
 whirl:'M12 4A8 8 0 1 1 4.5 9M4 4V9H9M12 9A3 3 0 1 1 9.2 13',
 ice:'M12 2V22M4 6.5L20 17.5M20 6.5L4 17.5M9 3.5L12 6L15 3.5M9 20.5L12 18L15 20.5',
 chain:'M7 3L4 11H9L6 21M14 3L11 11H16L13 21M19 7L17 12H21L19 17',
 poison:'M12 3C15 8 18 11 18 15A6 6 0 0 1 6 15C6 11 9 8 12 3ZM9.5 14.5H9.6M13.5 16.5H13.6M12 12H12.1',
 iron:'M4 21V8L8 6V3H16V6L20 8V21ZM4 12H20M9 21V16H15V21M8 3V6M16 3V6M12 3V6',
 fount:'M5 21H19M7 21V17H17V21M12 17V9M12 9C10 6 7 6 6 8M12 9C14 6 17 6 18 8M12 5V3',
 focus:'M12 3V7M12 17V21M3 12H7M17 12H21M12 9A3 3 0 1 0 12.01 9M12 5A7 7 0 1 0 12.01 5',
 medit:'M12 4A2 2 0 1 0 12.01 4M5 20C8 18 16 18 19 20M7 14C9 15 15 15 17 14M12 8V14M9 11H15',
 ult3:'M6 11A5 5 0 0 1 16 8A4 4 0 0 1 18 15H6A3 3 0 0 1 6 11ZM11 15L9 19H12L10 23',
 ult4:'M12 21V13M12 13C8 13 5 10 5 7C5 4 8 2 12 2C16 2 19 4 19 7C19 10 16 13 12 13ZM9 21H15M8 8L10 10M16 7L14 9M12 5V8',
 ult5:'M12 3A9 9 0 1 0 12.01 3ZM12 7V12L15 14M5 3L8 6M19 3L16 6',
 execute:'M14 3L21 10L18 13L11 6ZM13 8L3 18L6 21L16 11M9 9L5 5',
 blades:'M4 8C8 4 16 4 20 8M6 12C9 9 15 9 18 12M8 16C10 14 14 14 16 16M10 20H14',
 arcane:'M12 2V5M12 19V22M2 12H5M19 12H22M12 7L13.5 10.5L17 12L13.5 13.5L12 17L10.5 13.5L7 12L10.5 10.5Z',
 meteor:'M14 14A4 4 0 1 0 14.01 14M11 11L3 3M14 9L8 3M9 14L3 8',
 taunt:'M3 10V14H7L13 19V5L7 10ZM17 8C18.5 9.5 18.5 14.5 17 16M20 5C23 8 23 16 20 19',
 bulwark:'M3 21V11L7 9V5H11V8H13V5H17V9L21 11V21ZM10 21V16H14V21',
 revive:'M12 3V21M7 8H17M9 21H15M12 3C10 5 10 7 12 8C14 7 14 5 12 3',
 purify:'M12 3C15 8 18 11 18 15A6 6 0 0 1 6 15C6 11 9 8 12 3ZM9 15L11 17L15 13',
 timewarp:'M7 3H17M7 21H17M8 3C8 9 16 9 16 12C16 15 8 15 8 21M16 3C16 9 8 9 8 12',
 breath:'M4 12C7 8 9 16 12 12S17 8 20 12M4 17C7 13 9 21 12 17S17 13 20 17M12 3V8M9 6L12 8L15 6',
 d_reroll:'M4 4H12V12H4ZM12 12H20V20H12ZM7 7V7.1M17 17V17.1M14 6A4 4 0 0 1 18 10M18 10L16 9M10 18A4 4 0 0 1 6 14M6 14L8 15',d_gamble:'M4 4H20V20H4ZM8 8V8.1M16 8V8.1M12 12V12.1M8 16V16.1M16 16V16.1',d_storm:'M3 9H9V15H3ZM15 3H21V9H15ZM14 15H20V21H14ZM6 12V12.1M18 6V6.1M17 18V18.1M9 4L13 8M10 20L13 17',d_fix:'M12 3L20 6V12C20 17 16 20 12 21C8 20 4 17 4 12V6ZM9 10H15V16H9ZM12 13V13.1',
 p_might:'M6 20L18 8M14 4L20 10M4 14L10 20M12 12L16 16',p_luck:'M12 3L14.5 9H21L15.8 12.7L17.8 19L12 15.2L6.2 19L8.2 12.7L3 9H9.5Z',p_arcane:'M12 3A9 9 0 1 0 12.01 3ZM12 7A5 5 0 1 1 11.99 7ZM12 10V14M10 12H14',
 p_iron:'M12 3L20 6V12C20 17 16 20 12 21C8 20 4 17 4 12V6ZM8 12H16M12 8V16',p_heal:'M10 4H14V10H20V14H14V20H10V14H4V10H10Z',p_breath:'M3 9C6 6 9 12 12 9S18 6 21 9M3 15C6 12 9 18 12 15S18 12 21 15',p_start:'M13 2L4 14H11L10 22L20 9H13Z'
};
const SKILL_DB=[
 {k:'atk',   n:'기본 공격', cat:'공격', cd:.6, sp:0,  dmg:[3,5],   d:'빠르게 베어 피해를 줍니다. 궁극기 게이지를 조금 채웁니다.'},
 {k:'smash', n:'강타',     cat:'공격', cd:4,  sp:20, dmg:[8,12],  d:'무겁게 내리쳐 큰 피해를 줍니다. 궁극기 게이지를 많이 채웁니다.'},
 {k:'combo', n:'연속 베기', cat:'공격', cd:5,  sp:25, dmg:[4,6], hits:3, d:'세 번 연속으로 베어 피해를 줍니다.'},
 {k:'pierce',n:'관통 사격', cat:'공격', cd:6,  sp:20, dmg:[10,14], d:'보스의 시전을 끊습니다. 시전 중에 맞히면 피해 2배.'},
 {k:'fire',  n:'화염구',   cat:'공격', cd:7,  sp:30, dmg:[6,8], dot:3, d:'불덩이를 던져 피해를 주고 3초간 화상 피해를 입힙니다.'},
 {k:'guard', n:'방패 올리기',cat:'방어', cd:8,  sp:15, d:'4초 동안 받는 피해가 70% 줄어듭니다.'},
 {k:'counter',n:'반격 태세',cat:'방어', cd:10, sp:20, d:'3초 안에 공격받으면 피해를 무효화하고 보스에게 반격합니다.'},
 {k:'heal',  n:'치유',     cat:'회복', cd:8,  sp:30, heal:25, d:'자신과 파티원의 체력을 회복합니다.'},
 {k:'regen', n:'재생',     cat:'회복', cd:12, sp:25, d:'6초 동안 매초 체력을 4씩 회복합니다.'},
 {k:'haste', n:'가속',     cat:'유틸', cd:14, sp:20, d:'5초 동안 모든 쿨타임이 두 배 빠르게 돌아갑니다.'},
 {k:'ult1',  n:'별빛 낙하', cat:'궁극기',cd:0, sp:0, dmg:[18,24], ult:true, d:'게이지가 가득 찼을 때 하늘에서 별을 떨어뜨려 큰 피해를 줍니다.'},
 {k:'whirl', n:'회전 베기', cat:'공격', cd:6,  sp:25, dmg:[5,7], hits:2, d:'회전하며 두 번 벱니다. 파티원 주변의 적까지 휩씁니다.'},
 {k:'ice',   n:'얼음 창',  cat:'공격', cd:9,  sp:25, dmg:[7,9], slow:6, d:'얼음 창을 던져 피해를 주고 6초간 보스의 다음 시전을 늦춥니다.'},
 {k:'chain', n:'연쇄 번개', cat:'공격', cd:8,  sp:30, dmg:[4,5], hits:4, d:'번개가 네 번 튀며 피해를 줍니다.'},
 {k:'poison',n:'독침',     cat:'공격', cd:7,  sp:15, dmg:[2,3], dot:6, d:'독을 묻혀 6초간 지속 피해를 입힙니다.'},
 {k:'iron',  n:'철벽',     cat:'방어', cd:16, sp:30, d:'2.5초 동안 모든 피해를 막습니다.'},
 {k:'fount', n:'생명의 샘', cat:'회복', cd:18, sp:40, heal:15, d:'즉시 15 회복하고 8초 동안 지속 회복합니다. 파티원도 함께 회복됩니다.'},
 {k:'focus', n:'집중',     cat:'유틸', cd:12, sp:15, d:'다음 공격 스킬의 피해가 2배가 됩니다.'},
 {k:'medit', n:'명상',     cat:'유틸', cd:20, sp:0,  d:'SP를 40 회복합니다.'},
 {k:'ult3',  n:'천둥의 심판',cat:'궁극기',cd:0, sp:0, dmg:[14,18], ult:true, d:'게이지가 가득 찼을 때 벼락을 내려 큰 피해를 주고 보스 시전을 끊습니다.'},
 {k:'execute',n:'처형', cat:'공격', cd:14, sp:35, dmg:[10,14], d:'보스 체력이 30% 이하이면 피해가 3배가 됩니다.'},
 {k:'blades', n:'검풍', cat:'공격', cd:10, sp:30, dmg:[3,4], hits:5, d:'검기를 다섯 번 날려 피해를 줍니다.'},
 {k:'arcane', n:'비전 폭발', cat:'공격', cd:11, sp:40, dmg:[12,16], d:'응축한 마력을 터뜨려 큰 피해를 줍니다.'},
 {k:'meteor', n:'운석 낙하', cat:'공격', cd:20, sp:50, dmg:[20,26], d:'하늘에서 운석을 떨어뜨려 매우 큰 피해를 줍니다.'},
 {k:'taunt', n:'도발', cat:'방어', cd:12, sp:15, d:'5초 동안 보스의 공격을 끌어당겨 받는 피해가 50% 줄어듭니다.'},
 {k:'bulwark',n:'성역', cat:'방어', cd:20, sp:35, d:'4초 동안 파티 전체에 보호막을 칩니다.'},
 {k:'revive', n:'부활의 기도', cat:'회복', cd:30, sp:50, heal:60, d:'체력을 크게 회복하고 파티원도 회복시킵니다.'},
 {k:'purify', n:'정화', cat:'회복', cd:12, sp:20, heal:10, d:'보스의 시전을 끊고 체력을 조금 회복합니다.'},
 {k:'timewarp',n:'시간 왜곡',cat:'유틸', cd:40, sp:30, d:'다른 모든 스킬의 쿨타임을 즉시 초기화합니다.'},
 {k:'ult4', n:'생명의 나무',cat:'궁극기',cd:0, sp:0, heal:100, ult:true, d:'게이지가 가득 찼을 때 체력을 모두 회복하고 10초 동안 파티 전체가 지속 회복됩니다.'},
 {k:'ult5', n:'시간 정지',cat:'궁극기',cd:0, sp:0, ult:true, d:'게이지가 가득 찼을 때 8초 동안 보스의 시전을 멈추고, 모든 쿨타임을 초기화하며 SP를 가득 채웁니다.'},
 {k:'ult2',  n:'수호의 결계',cat:'궁극기',cd:0, sp:0, heal:40, ult:true, d:'게이지가 가득 찼을 때 파티 전체를 회복하고 6초간 보호막을 칩니다.'}
];
SKILL_DB.push(
 {k:'p_might',n:'단련',cat:'패시브',passive:true,cd:0,sp:0,d:'패시브 · 모든 공격 피해 +5% (레벨당).'},
 {k:'p_luck',n:'행운아',cat:'패시브',passive:true,cd:0,sp:0,d:'패시브 · 치명타 확률 +3% (레벨당).'},
 {k:'p_arcane',n:'마력 순환',cat:'패시브',passive:true,cd:0,sp:0,d:'패시브 · 마법 계열 주사위 최소·최대 +1 (레벨당).'},
 {k:'p_iron',n:'강인함',cat:'패시브',passive:true,cd:0,sp:0,d:'패시브 · 받는 피해 -4% (레벨당).'},
 {k:'p_heal',n:'응급 처치',cat:'패시브',passive:true,cd:0,sp:0,d:'패시브 · 회복 스킬과 수액 효과 +8% (레벨당).'},
 {k:'p_breath',n:'호흡 조절',cat:'패시브',passive:true,cd:0,sp:0,d:'패시브 · 내 턴이 올 때 SP 회복 +3% (레벨당).'},
 {k:'p_start',n:'선제',cat:'패시브',passive:true,cd:0,sp:0,d:'패시브 · 전투 시작 시 궁극기 게이지 +10% (레벨당).'});
SKILL_DB.push({k:'breath',n:'호흡',cat:'회복',cd:8,sp:0,d:'숨을 골라 SP를 회복합니다. (주사위 × 3)'});
SKILL_DB.push(
 {k:'d_reroll',n:'재굴림',cat:'유틸',cd:8,sp:10,d:''},
 {k:'d_gamble',n:'운명의 한 수',cat:'공격',cd:8,sp:20,dmg:[8,12],d:''},
 {k:'d_storm',n:'주사위 폭풍',cat:'공격',cd:16,sp:40,dmg:[3,4],hits:6,d:''},
 {k:'d_fix',n:'고정 주사위',cat:'방어',cd:12,sp:20,d:''});
const TB_DESC={atk:'주사위 1개 × 위력으로 피해. SP를 쓰지 않아요.',smash:'묵직한 한 방 — 주사위 1개 × 높은 위력.',combo:'주사위를 3번 굴려 세 번 벱니다.',pierce:'보스의 예고 기술을 차단해요. 차단에 성공하면 피해 2배.',
 fire:'피해를 주고 3라운드 동안 화상 (보스 턴마다 추가 피해).',guard:'대상(나 · 파티원 · 파티 전체)의 다음 피격 피해를 70% 줄여요.',counter:'나의 다음 회피 가능 피격을 무효화하고 반격해요.',
 heal:'대상 1명을 회복해요 (주사위 × 회복률).',regen:'대상(또는 파티 전체)이 3턴 동안 자기 턴마다 회복해요.',haste:'턴을 쓰지 않고, 이번 턴에 한 번 더 행동해요.',
 ult1:'궁극기 — 별을 떨어뜨려 큰 피해. 게이지 100%가 필요해요.',whirl:'주사위를 2번 굴려 두 번 벱니다.',ice:'피해를 주고 보스의 다음 주사위 눈을 2 낮춰요.',chain:'주사위를 4번 굴려 번개가 네 번 튑니다.',
 poison:'피해를 주고 4라운드 동안 중독 (보스 턴마다 추가 피해).',iron:'대상의 다음 피격을 완전히 막아요.',fount:'파티 전체를 회복하고 3턴 동안 지속 회복해요.',focus:'턴을 쓰지 않아요. 대상(또는 파티 전체)의 다음 공격 피해 2배.',
 medit:'SP를 40 회복해요.',ult3:'궁극기 — 벼락으로 큰 피해 + 보스 예고 기술 차단.',execute:'보스 체력이 30% 이하면 피해 3배.',blades:'주사위를 5번 굴려 검기를 다섯 번 날려요.',arcane:'응축한 마력을 터뜨려요 — 높은 위력.',
 meteor:'운석을 떨어뜨려요 — 매우 높은 위력.',taunt:'2라운드 동안 보스가 나를 노리고, 받는 피해가 50% 줄어요.',bulwark:'파티 전체 보호막 — 다음 피격을 무효로 해요.',revive:'파티 전체를 크게 회복하고 쓰러진 파티원을 일으켜요.',
 purify:'대상(또는 파티 전체)의 중독을 풀고, 보스 예고 기술을 차단하고, 조금 회복해요.',timewarp:'턴을 쓰지 않아요. 다른 스킬 쿨타임을 모두 초기화해요.',ult4:'궁극기 — 파티 전체를 크게 회복하고 3턴 동안 지속 회복해요.',
 ult5:'궁극기 — 보스 예고 기술 차단 · 쿨타임 초기화 · SP 가득.',ult2:'궁극기 — 파티 전체 회복 + 보호막.',breath:'숨을 골라 SP를 주사위 × 3 만큼 회복해요.',
 d_reroll:'턴을 쓰지 않아요. 대상(나 · 파티원 · 전체)의 다음 주사위를 두 번 굴려 더 높은 쪽을 써요.',d_gamble:'주사위 1개 — 최대 눈이면 피해 ×4, 낮은 절반이 나오면 빗나가요.',d_storm:'주사위 6개를 한꺼번에 굴려요. 같은 눈이 2개 이상 나오면 그 눈들의 피해 +50%.',d_fix:'나 · 파티원 · 파티 전체에게 주사위 × 3% (최대 HP 기준, 최대 60%) 만큼 피해를 흡수하는 보호막을 씌워요.'};
SKILL_DB.forEach(s=>{ if(TB_DESC[s.k]) s.d=TB_DESC[s.k] });
/* 다이스 스킬 — 공격이 아니라 주사위를 조작하는 스킬 */
Object.assign(SKILL_DB.find(s=>s.k==='d_reroll'),{cat:'다이스',d:'턴을 쓰지 않아요. 대상(나 · 파티원 · 전체)의 다음 주사위를 두 번 굴려 높은 쪽을 써요.'});
Object.assign(SKILL_DB.find(s=>s.k==='d_gamble'),{cat:'다이스',dmg:undefined,cd:8,sp:15,d:'턴을 쓰지 않아요. 대상의 다음 주사위 눈이 모두 +3 (최대 눈을 넘을 수 있음).'});
Object.assign(SKILL_DB.find(s=>s.k==='d_storm'),{cat:'다이스',dmg:undefined,hits:undefined,cd:16,sp:35,d:'대상의 다음 주사위가 모두 최대 눈으로 나와요. 턴 소모.'});
Object.assign(SKILL_DB.find(s=>s.k==='d_fix'),{cat:'다이스',cd:10,sp:20,d:'대상의 주사위 최소 눈이 2턴 동안 +3 (최대 눈은 넘지 않음). 턴 소모.'});
/* 세계관에 맞춘 이름 (내부 키는 그대로) */
const SK_RN={atk:['입력','Input'],smash:['강제 종료','Force Quit'],combo:['삼중 루프','Triple Loop'],pierce:['인터럽트','Interrupt'],fire:['점화 명령','Ignite'],guard:['방화벽','Firewall'],counter:['반사 구문','Reflect'],heal:['수복','Restore'],regen:['자가 복구','Self-Repair'],haste:['오버클럭','Overclock'],
 ult1:['첫 출력','Hello, World'],whirl:['순회 참격','Iterate'],ice:['동결 창','Freeze'],chain:['연쇄 호출','Chain Call'],poison:['백화 독침','Blight Sting'],iron:['읽기 전용','Read-Only'],fount:['뿌리의 샘','Rootspring'],focus:['디버그 모드','Debug'],medit:['유휴 상태','Idle'],
 ult3:['낙뢰 판결','Thunder Verdict'],execute:['강제 삭제','rm -rf'],blades:['잔향의 칼바람','Echo Gale'],arcane:['비전 과부하','Overload'],meteor:['붉은 별의 추락','Red Fall'],taunt:['표적 고정','Lock-On'],bulwark:['격리 구역','Sandbox'],revive:['재부팅','Reboot'],purify:['정화 루틴','Sanitize'],
 timewarp:['시간 되감기','Rollback'],ult4:['세계수 개화','World Tree'],ult5:['정지 명령','Halt'],ult2:['수호종의 결계','Arche Ward'],p_might:['단련','Tempered'],p_luck:['행운의 시드','Lucky Seed'],p_arcane:['마력 순환','Mana Loop'],p_iron:['강인함','Hardened'],p_heal:['응급 패치','Hotfix'],p_breath:['호흡 조절','Throttle'],p_start:['선행 실행','Preload'],
 breath:['재충전','Recharge'],d_reroll:['다시 던지기','Re-Roll'],d_gamble:['눈금 올리기','Increment'],d_storm:['최댓값 고정','MAX_VALUE'],d_fix:['하한 보정','Floor']};
Object.entries(SK_RN).forEach(([k,[n,en]])=>{ const s=SKILL_DB.find(x=>x.k===k); if(s){ s.n=n; s.en=en } });
/* 직업 전용 스킬: 직업 레벨로 해금 · 그 직업일 때만 장착 · 루트 A(Lv 2·5·8) / 루트 B(Lv 3·6·10), 각 루트 마지막은 궁극기 */
const JOB_RT={}, JOB_SK=[];
function JS(job,st,R){ R.forEach(([route,rn,list])=>{ (JOB_RT[job]=JOB_RT[job]||[]).push({id:route,n:rn}); list.forEach(([lv,k,n,en,cat,o,d,icon])=>JOB_SK.push({k,n,en,cat,job,jlv:lv,route,st,icon,d,...o,ult:!!o.ult,cd:o.ult?0:(o.cd||8),sp:o.ult?0:(o.sp||15)})) }) }
JS('검사','str',[['A','잔향검',[[2,'j_sw1','잔향 베기','Echo Slash','공격',{dmg:[4,6],hits:2,sp:15,cd:8},'칼날의 잔향까지 두 번 벱니다.','combo'],[5,'j_sw2','반복 참격','for-loop','공격',{dmg:[3,4],hits:4,sp:25,cd:12},'같은 궤적을 네 번 되풀이해 벱니다.','whirl'],[8,'j_sw3','천 갈래 잔향','Thousand Echoes','궁극기',{dmg:[3,4],hits:8,ult:1,fx:{mark:2}},'여덟 번의 잔향이 보스를 갈라 2라운드 동안 받는 피해 +25%.','blades']]],
  ['B','종결자',[[3,'j_sw4','결의의 칼끝','Resolve','유틸',{sp:15,cd:12,fx:{buff:['might','guard']}},'다음 공격 피해 1.5배 · 다음 피격 피해 70% 감소.','focus'],[6,'j_sw5','역류 자세','Riposte','방어',{sp:20,cd:12,fx:{buff:['counter','guard']}},'다음 회피 가능 공격을 받아치고, 피해도 줄여요.','counter'],[10,'j_sw6','종결 선언','return 0','궁극기',{dmg:[24,30],ult:1,fx:{exec:[.3,2],cancel:1}},'단 한 번의 베기 — 보스 체력 30% 이하면 피해 2배 · 예고 차단.','execute']]]]);
JS('마법사','int',[['A','점화 계열',[[2,'j_mg1','발화식','Ignition','공격',{dmg:[6,8],sp:20,cd:8,fx:{burn:3}},'불씨를 새겨 화상 3라운드.','fire'],[5,'j_mg2','화염 순환','Fire Loop','공격',{dmg:[4,5],hits:3,sp:30,cd:12,fx:{burn:3}},'불길을 세 번 돌려 화상 3라운드.','fire'],[8,'j_mg3','적색 거성','Red Giant','궁극기',{dmg:[5,6],hits:5,ult:1,fx:{burn:4}},'붉은 별 다섯 개를 떨어뜨리고 화상 4라운드.','meteor']]],
  ['B','비전 컴파일',[[3,'j_mg4','마력 재배치','Reallocate','유틸',{sp:10,cd:12,fx:{sp:.15,ult:15}},'파티 전체 SP +15% · 내 궁극기 게이지 +15.','medit'],[6,'j_mg5','비전 사슬','Arcane Chain','공격',{dmg:[3,4],hits:4,sp:30,cd:12,fx:{slow:1,cancel:1}},'사슬로 묶어 둔화 · 예고 차단.','chain'],[10,'j_mg6','세계 재컴파일','Recompile','궁극기',{dmg:[8,10],hits:2,ult:1,fx:{cdr:99,extra:1}},'피해를 주고 내 쿨타임을 모두 초기화, 이번 턴에 한 번 더 행동.','arcane']]]]);
JS('사수','agi',[['A','연사',[[2,'j_ar1','점사','Burst Fire','공격',{dmg:[2,3],hits:4,sp:15,cd:8},'네 발을 연달아 쏩니다.','pierce'],[5,'j_ar2','관통 탄도','Penetrate','공격',{dmg:[8,10],sp:25,cd:12,fx:{cancel:1}},'방어를 꿰뚫어 예고 차단.','pierce'],[8,'j_ar3','유성우 탄막','Meteor Barrage','궁극기',{dmg:[2,3],hits:10,ult:1},'화살 열 발이 비처럼 쏟아집니다.','meteor']]],
  ['B','저격',[[3,'j_ar4','약점 표식','Mark Target','유틸',{sp:15,cd:12,fx:{mark:3}},'보스가 3라운드 동안 받는 피해 +25% (파티 전체 적용).','focus'],[6,'j_ar5','정밀 조준','Headshot','공격',{dmg:[14,18],sp:30,cd:16,fx:{crit:1}},'반드시 치명타.','pierce'],[10,'j_ar6','단 한 발','One Shot','궁극기',{dmg:[26,32],ult:1,fx:{crit:1,exec:[.4,1.5]}},'반드시 치명타 · 보스 체력 40% 이하면 피해 1.5배.','pierce']]]]);
JS('암살자','agi',[['A','백화독',[[2,'j_as1','백화 독날','Blight Edge','공격',{dmg:[4,5],sp:15,cd:8,fx:{poison:4}},'하얀 독을 묻혀 중독 4라운드.','poison'],[5,'j_as2','독소 폭주','Overdose','공격',{dmg:[5,6],hits:2,sp:25,cd:12,fx:{poisonX:2}},'보스가 중독 상태면 피해 2배.','poison'],[8,'j_as3','하얀 장송','White Requiem','궁극기',{dmg:[4,5],hits:4,ult:1,fx:{poison:5,weak:2}},'중독 5라운드 · 보스가 2라운드 동안 주는 피해 -30%.','poison']]],
  ['B','그림자',[[3,'j_as4','그림자 잠복','Stealth','유틸',{sp:15,cd:12,fx:{buff:['dodge','might']}},'다음 회피 가능 공격을 피하고 다음 공격 피해 1.5배.','haste'],[6,'j_as5','급소 찌르기','Vital Point','공격',{dmg:[10,12],sp:25,cd:12,fx:{crit:1,exec:[.4,2]}},'반드시 치명타 · 보스 체력 40% 이하면 피해 2배.','execute'],[10,'j_as6','소거 처리','Delete','궁극기',{dmg:[12,16],hits:2,ult:1,fx:{exec:[.4,3]}},'보스 체력 40% 이하면 피해 3배.','execute']]]]);
JS('치유사','int',[['A','수복의 빛',[[2,'j_hl1','수복의 손길','Mend','회복',{heal:40,sp:25,cd:8,tgt:'ally'},'나 또는 파티원 1명을 크게 회복.','heal'],[5,'j_hl2','축복의 비','Blessing Rain','회복',{heal:25,sp:35,cd:12,tgt:'party',fx:{pbuff:['purify']}},'파티 전체 회복 · 중독 해제.','fount'],[8,'j_hl3','원본 복원','Restore Point','궁극기',{heal:60,ult:1,tgt:'party',fx:{revive:1}},'쓰러진 파티원을 일으키고 파티 전체를 크게 회복.','revive']]],
  ['B','정화',[[3,'j_hl4','정화의 기도','Sanitize','유틸',{sp:20,cd:12,fx:{pbuff:['purify'],cancel:1}},'파티 전체 중독 해제 · 예고 차단.','purify'],[6,'j_hl5','뿌리의 은총','Root Grace','회복',{sp:30,cd:16,fx:{pbuff:['regen']}},'파티 전체 3턴 지속 회복.','fount'],[10,'j_hl6','불가침 성역','Safe Mode','궁극기',{ult:1,fx:{pbuff:['shield','regen','absorb']}},'파티 전체 보호막 · 지속 회복 · 피해 흡수.','bulwark']]]]);
JS('음유시인','int',[['A','행진곡',[[2,'j_bd1','용기의 서곡','Overture','유틸',{sp:20,cd:12,fx:{pbuff:['might']}},'파티 전체 다음 공격 피해 1.5배.','focus'],[5,'j_bd2','질주의 론도','Rondo','다이스',{sp:25,cd:12,fx:{sp:.2,pbuff:['inc']}},'파티 전체 SP +20% · 다음 주사위 눈 +3.','haste'],[8,'j_bd3','시드의 서사시','Epic of Seeds','궁극기',{ult:1,fx:{pbuff:['might','max'],sp:.3}},'파티 전체 다음 주사위 최대 눈 · 다음 공격 1.5배 · SP +30%.','ult4']]],
  ['B','불협화음',[[3,'j_bd4','불협화음','Dissonance','공격',{dmg:[3,4],hits:3,sp:20,cd:8,fx:{weak:2}},'보스가 2라운드 동안 주는 피해 -30%.','chain'],[6,'j_bd5','잠의 자장가','Lullaby','유틸',{sp:25,cd:12,fx:{slow:1,cancel:1}},'보스를 재워 둔화 · 예고 차단.','ice'],[10,'j_bd6','침묵의 레퀴엠','Mute','궁극기',{dmg:[6,8],hits:3,ult:1,fx:{cancel:1,weak:3,mark:3}},'예고 차단 · 3라운드 동안 보스 피해 -30% · 받는 피해 +25%.','ult3']]]]);
JS('점술사','luk',[['A','운명',[[2,'j_fo1','길조','Good Omen','다이스',{sp:10,cd:8,tgt:'ally',all:1,fx:{buff:['inc']}},'턴을 쓰지 않아요. 대상의 다음 주사위 눈 +3.','d_gamble'],[5,'j_fo2','운명 재배열','Shuffle','다이스',{sp:20,cd:12,fx:{pbuff:['adv']}},'턴을 쓰지 않아요. 파티 전체 다음 주사위를 두 번 굴려 높은 쪽.','d_reroll'],[8,'j_fo3','운명의 수레바퀴','Wheel of Fate','궁극기',{dmg:[5,6],hits:4,ult:1,fx:{crit:1,pbuff:['max']}},'모두 치명타 · 파티 전체 다음 주사위 최대 눈.','d_storm']]],
  ['B','예지',[[3,'j_fo4','예지몽','Precognition','유틸',{sp:20,cd:12,fx:{pbuff:['dodge']}},'파티 전체 다음 회피 가능 공격 회피.','dodge'],[6,'j_fo5','별의 경고','Star Warning','방어',{sp:25,cd:12,fx:{cancel:1,pbuff:['guard']}},'예고 차단 · 파티 전체 방화벽.','guard'],[10,'j_fo6','별자리 강림','Constellation','궁극기',{ult:1,fx:{pbuff:['floor','absorb'],mark:3}},'파티 전체 최소 눈 +3 (2턴) · 피해 흡수 · 보스 받는 피해 +25%.','d_fix']]]]);
JS('수호기사','vit',[['A','수호',[[2,'j_gk1','수호의 맹세','Oath','방어',{sp:15,cd:8,tgt:'ally',fx:{buff:['guard','absorb']}},'나 또는 파티원 1명 — 방화벽 + 피해 흡수.','guard'],[5,'j_gk2','도발의 함성','Provoke','방어',{sp:20,cd:12,fx:{taunt:1,buff:['iron']}},'보스를 끌어당기고 다음 공격을 완전히 막아요.','taunt'],[8,'j_gk3','불굴의 성채','Bastion','궁극기',{ult:1,fx:{pbuff:['shield','guard'],taunt:1}},'파티 전체 보호막 + 방화벽 · 표적 고정.','ult2']]],
  ['B','응징',[[3,'j_gk4','방패 강타','Shield Bash','공격',{dmg:[6,8],sp:15,cd:8,fx:{slow:1}},'방패로 내리쳐 둔화.','smash'],[6,'j_gk5','응징 태세','Retribution','방어',{sp:20,cd:12,fx:{buff:['counter','guard']}},'받아칠 준비 · 피해 감소.','counter'],[10,'j_gk6','심판의 방패','Aegis Verdict','궁극기',{dmg:[10,12],hits:2,ult:1,fx:{cancel:1,weak:3}},'예고 차단 · 보스가 3라운드 동안 주는 피해 -30%.','ult2']]]]);
JS('방패병','vit',[['A','철벽',[[2,'j_sh1','방패 대열','Shield Wall','방어',{sp:20,cd:12,fx:{pbuff:['guard']}},'파티 전체 방화벽.','guard'],[5,'j_sh2','강철 의지','Iron Will','방어',{sp:20,cd:12,fx:{buff:['iron','absorb']}},'다음 공격을 막고 피해 흡수 보호막.','iron'],[8,'j_sh3','난공불락','Impregnable','궁극기',{ult:1,fx:{pbuff:['shield','absorb']}},'파티 전체 보호막 + 피해 흡수.','bulwark']]],
  ['B','돌격',[[3,'j_sh4','방패 돌진','Charge','공격',{dmg:[5,7],sp:15,cd:8,fx:{cancel:1}},'몸으로 부딪쳐 예고 차단.','smash'],[6,'j_sh5','지각 붕괴','Quake','공격',{dmg:[4,6],hits:3,sp:25,cd:12,fx:{slow:1}},'땅을 세 번 내려찍어 둔화.','whirl'],[10,'j_sh6','거인의 일격','Titan Fall','궁극기',{dmg:[26,32],ult:1,fx:{weak:3}},'보스가 3라운드 동안 주는 피해 -30%.','smash']]]]);
JS('성기사','str',[['A','신성',[[2,'j_pl1','성흔 일격','Holy Strike','공격',{dmg:[6,8],sp:15,cd:8,fx:{selfHeal:.1}},'피해를 주고 내 HP 10% 회복.','smash'],[5,'j_pl2','가호','Benediction','회복',{heal:30,sp:25,cd:12,tgt:'ally',fx:{buff:['guard']}},'대상 회복 + 방화벽.','heal'],[8,'j_pl3','천상의 심판','Judgement','궁극기',{dmg:[5,6],hits:4,heal:30,tgt:'party',ult:1},'네 번 내리치고 파티 전체 회복.','ult3']]],
  ['B','헌신',[[3,'j_pl4','헌신의 방패','Devotion','방어',{sp:15,cd:8,tgt:'ally',fx:{buff:['absorb'],taunt:1}},'대상에게 피해 흡수 · 보스는 나를 노림.','guard'],[6,'j_pl5','빛의 방벽','Light Barrier','방어',{sp:30,cd:16,fx:{pbuff:['absorb']}},'파티 전체 피해 흡수 보호막.','bulwark'],[10,'j_pl6','기적의 부활','Miracle','궁극기',{heal:50,ult:1,tgt:'party',fx:{revive:1,pbuff:['shield']}},'쓰러진 파티원 부활 · 파티 전체 회복 · 보호막.','revive']]]]);
SKILL_DB.push(...JOB_SK);
window.HW_JOBSK={list:JOB_SK,routes:JOB_RT};
const DODGE={k:'dodge',n:'회피 연산',en:'Evade',cat:'유틸',cd:2,sp:10,d:'민첩 주사위 눈이 10 이상이면 보스의 다음 회피 가능 공격을 피해요. 턴을 써요. ',dOld:'Space. 짧게 몸을 피해 보스의 시전 공격을 피합니다. 항상 장착됩니다.'};
let LOADOUT=['atk','smash','heal','ult1'];
const SKLV=Object.fromEntries(SKILL_DB.map(s=>[s.k,1])); let SKP=8;
const skIcon=(k,cls='')=>`<svg class="ski ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${SKICON[k]||SKICON[(SKILL_DB.find(x=>x.k===k)||{}).icon]||SKICON.atk}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const skDef=k=>k==='dodge'?DODGE:SKILL_DB.find(s=>s.k===k);
const lvMul=k=>1+(SKLV[k]-1)*.12, cdMul=k=>1-(SKLV[k]-1)*.06;

/* ======================= BATTLE ======================= */
let SKILLS=[];
let hp=100,sp=100,boss=100,ult=0,bTime=0,cds={},battleT=null,castT=null,casting=false,dodging=false,inBattle=false,buff={};
function buildSkills(){ SKILLS=[...LOADOUT.map((k,i)=>({...skDef(k),key:String(i+1)})),{...DODGE,key:'␣'}] }
function enterBattle(){
  stopBattle(); const c=COOP[coSel]; buildSkills();
  hp=100;sp=100;boss=100;ult=0;bTime=0;cds={};casting=false;dodging=false;inBattle=true;buff={};
  $('#bossName').textContent=c.n;
  $('#bObj').innerHTML=`<small>CO-OP · ${c.type} · ${c.diff}</small>${c.n} 처치`;
  $('#myRole').textContent=`${party[0].role} · Lv.${party[0].lv}`;
  const allies=party.filter(p=>p&&!p.me);
  $('#bParty').innerHTML=(allies.length?allies:[]).map((p,i)=>`<div>${esc(p.name)} · ${p.role}<div class="meter"><i data-ally="${i}" style="width:100%"></i></div></div>`).join('')||'<div>파티원 없음 · 솔로</div>';
  $('#bCast').classList.remove('on');
  renderSkills(); updateBars();
  addChat({ch:'sys',w:'SYSTEM',t:`${c.n} 전투를 시작합니다.`});
  if(window.HW_TB){ window.HW_TB.start(coSel); return }
  let tick=0;
  battleT=setInterval(()=>{ // 0.25초 루프: 쿨타임·SP·버프·파티원 공격·보스 패턴 (서버 없는 시뮬레이션)
    if(!inBattle) return;
    tick++; bTime+=.25;
    const step=bTime<(buff.haste||0)?.5:.25;
    for(const k in cds) cds[k]=Math.max(0,cds[k]-step);
    sp=Math.min(100,sp+.6);
    if(tick%4===0){
      if(bTime<(buff.regen||0)){ hp=Math.min(100,hp+4*lvMul('regen')); floatText('+4',true,'me') }
      if(bTime<(buff.burn||0)) hitBoss(1.2*lvMul('fire'));
      if(bTime<(buff.poison||0)) hitBoss(1.5*lvMul('poison'));
      if(bTime<(buff.fount||0)){ hp=Math.min(100,hp+3*lvMul('fount')); $$('#bParty [data-ally]').forEach(x=>x.style.width='100%') }
    }
    if(tick%4===0&&window.HW_COOPNET) window.HW_COOPNET.tick(hp,boss);
    if(tick%6===0&&allies.length&&!(window.HW_COOPNET&&window.HW_COOPNET.live())){ $$('#bParty [data-ally]').forEach(m=>m.style.width=(50+Math.random()*50)+'%'); hitBoss(allies.length*(1+Math.random()*1.5),true) }
    if(tick%(boss<=50?20:28)===0&&!casting&&bTime>=(buff.slow||0)) startCast();
    if(tick%4===0&&bTime<(buff.pois||0)) hurt(3);
    $('#bTimer').firstChild.textContent=`${pad(Math.floor(bTime/60))}:${pad(Math.floor(bTime%60))}`;
    renderSkills(); updateBars();
  },250);
}
function stopBattle(){clearInterval(battleT);clearTimeout(castT);battleT=null;inBattle=false;casting=false;$('#bCast')?.classList.remove('on')}
const BOSS_PAT=[
 {k:'slam',n:'내려찍기',t:1.8,h:'[Space] 회피',d:[18,28]},
 {k:'sweep',n:'꼬리 휩쓸기',t:1.3,h:'[Space] 회피 · 2연타',d:[10,14],hits:2},
 {k:'roar',n:'포효',t:1.5,h:'회피 불가 · SP 감소 — 시전 차단 가능',d:[5,8],sp:35,nod:1},
 {k:'charge',n:'돌진',t:2.6,h:'강력! [Space] 회피 또는 시전 차단',d:[34,44]},
 {k:'spore',n:'백화 포자',t:1.6,h:'[Space] 회피 — 맞으면 중독 (정화로 해제)',d:[4,6],pois:6},
 {k:'quake',n:'대지 진동',t:2.0,h:'회피 불가 — 방어·철벽·보호막으로 버티기',d:[14,20],nod:1,p2:1},
 {k:'regen',n:'재생',t:2.4,h:'보스 체력 회복 — 시전 차단!',heal:6,nod:1,p2:1}
];
let castPat=null;
function startCast(){
  const p2=boss<=50, pool=BOSS_PAT.filter(p=>p2||!p.p2);
  castPat=pool[Math.floor(Math.random()*pool.length)];
  casting=true; const c=$('#bCast'); c.setAttribute('data-hwnotext','');
  let tn=[...c.childNodes].find(n=>n.nodeType===3); if(!tn){ tn=document.createTextNode(''); c.insertBefore(tn,c.firstChild) }
  tn.textContent=`⚠ ${castPat.n} 시전 중 — ${castPat.h}`; c.dataset.pat=castPat.k; c.classList.add('on');
  const T=castPat.t*(boss<=25?.85:1), bar=$('#castBar'); bar.style.transition='none'; bar.style.width='0';
  requestAnimationFrame(()=>{bar.style.transition=`width ${T}s linear`;bar.style.width='100%'});
  const P=castPat; castT=setTimeout(()=>castHit(P,0),T*1000);
}
function castHit(P,i){
  if(i===0){ $('#bCast').classList.remove('on'); casting=false }
  if(!inBattle) return;
  const mul=boss<=25?1.3:1;   /* 체력 25% 아래: 격노 */
  if(P.heal){ boss=Math.min(100,boss+P.heal); updateBars(); floatText(`재생 +${P.heal}%`,true); return }
  if(P.sp){ sp=Math.max(0,sp-P.sp); floatText(`SP -${P.sp}`,false,'me') }
  if(dodging&&!P.nod){ floatText('회피!') }
  else if(bTime<(buff.iron||0)){ floatText('철벽!',true,'me') }
  else if(!P.nod&&bTime<(buff.counter||0)){ buff.counter=0; floatText('반격!'); hitBoss(10*lvMul('counter')) }
  else if(bTime<(buff.shield||0)){ floatText('보호막!',true,'me') }
  else { let d=(P.d[0]+Math.random()*(P.d[1]-P.d[0]))*mul; if(bTime<(buff.guard||0)) d*=.3; if(bTime<(buff.taunt||0)) d*=.5; hurt(d); if(P.pois&&inBattle){ buff.pois=bTime+P.pois; floatText('중독!',false,'me') } }
  if(P.hits&&i<P.hits-1) setTimeout(()=>castHit(P,i+1),320);
}
function interruptCast(){ clearTimeout(castT); casting=false; $('#bCast').classList.remove('on'); floatText('시전 차단!') }
function hurt(d){
  hp=Math.max(0,hp-d); floatText(`-${Math.round(d)}`,false,'me'); updateBars();
  if(hp<=0){ stopBattle(); window.HW_COOPNET&&window.HW_COOPNET.down(); window.HW_ev&&window.HW_ev('battle_lose',1,{dealt:100-boss}); ask('전투 불능 상태가 되었습니다. 협동 전투 화면으로 돌아갑니다.',()=>window.HW_storyLose&&window.HW_storyLose()||go('coop'),'DEFEAT',true) }
}
function updateBars(){
  $('#hpBar').style.width=hp+'%';$('#hpTxt').textContent=Math.round(hp);
  $('#spBar').style.width=sp+'%';$('#spTxt').textContent=Math.round(sp);
  $('#bossBar').style.width=boss+'%';$('#bossTxt').textContent=`HP ${Math.ceil(boss*((COOP[coSel]||{}).hp||100)).toLocaleString('ko-KR')} · ${Math.ceil(boss)}%`;
  $('#bossPhase').textContent=boss>50?'PHASE 1':'PHASE 2 · 분노';
}
function renderSkills(){
  $('#skills').innerHTML=SKILLS.map(s=>{
    const maxcd=s.cd*cdMul(s.k), cd=cds[s.k]||0, lack=sp<s.sp, ready=s.ult&&ult>=100;
    const dis=s.ult?!ready:(cd>0||lack);
    return `<button class="sk ${s.ult?'ult':''} ${ready?'ready':''}" data-skill="${s.k}" ${dis?'aria-disabled="true"':''} title="${s.n}${s.sp?` · SP ${s.sp}`:''}">
      <kbd>${s.key}</kbd>${skIcon(s.k)}${s.n}${s.ult?`<span class="ult-g"><i style="width:${ult}%"></i></span>`:s.sp?`<small class="mono" style="font-size:9px">SP ${s.sp}</small>`:''}
      ${cd>0?`<span class="cd" style="height:${cd/maxcd*100}%"></span><span class="cdn">${cd.toFixed(1)}</span>`:''}</button>`}).join('');
}
window.HW_ultFx=s=>hwUltFx(s);
function hwUltFx(s){
  const B=$('#battle'); if(!B) return;
  const C={ult1:['#ffd54a','star'],ult2:['#7dd3c0','hex'],ult3:['#fff06a','bolt'],ult4:['#4fcf7a','leaf'],ult5:['#b48cff','clock']}[s.k]||['#ffffff','star'];
  const el=document.createElement('div'); el.className='hw-ultfx fx-'+C[1]; el.style.setProperty('--fx',C[0]); el.setAttribute('aria-hidden','true');
  const parts=Array.from({length:22},(_,i)=>`<i style="--i:${i};--x:${(i*37)%100}%;--r:${(i*53)%360}deg;--d:${(i%7)*70}ms"></i>`).join('');
  el.innerHTML=`<div class="uf-flash"></div><div class="uf-ring"></div><div class="uf-ring r2"></div><div class="uf-rays">${Array.from({length:12},(_,i)=>`<b style="--a:${i*30}deg"></b>`).join('')}</div><div class="uf-parts">${parts}</div>`
    +(C[1]==='bolt'?'<svg class="uf-bolt" viewBox="0 0 60 200"><path d="M34 0L10 96H30L18 200L52 80H32Z"/></svg>':'')
    +(C[1]==='clock'?'<svg class="uf-clock" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><path d="M50 50V16M50 50L74 62"/></svg>':'')
    +(C[1]==='hex'?'<svg class="uf-hex" viewBox="0 0 100 100"><path d="M50 4L90 27V73L50 96L10 73V27Z"/></svg>':'')
    +`<div class="uf-name"><small>ULTIMATE</small><b>${esc(s.n)}</b></div>`;
  B.appendChild(el); setTimeout(()=>el.remove(),1900); SFX('crit');
}
function useSkill(k){
  if(!inBattle) return;
  const s=SKILLS.find(x=>x.k===k); if(!s) return;
  if(s.ult){ if(ult<100) return toast('궁극기 게이지가 부족합니다'); ult=0; hwUltFx(s) }
  else{ if((cds[k]||0)>0) return; if(sp<s.sp) return toast('SP가 부족합니다'); sp-=s.sp; cds[k]=s.cd*cdMul(k) }
  const m=lvMul(k);
  if(s.dmg){
    const hits=s.hits||1;
    const fx=buff.focus?2:1; buff.focus=0; if((k==='ult3'||k==='pierce')&&casting) interruptCast();
    for(let h=0;h<hits;h++){ let d=(s.dmg[0]+Math.random()*(s.dmg[1]-s.dmg[0]))*m*fx*(k==='execute'&&boss<30?3:1); if(k==='pierce'&&h===0&&casting) d*=2; setTimeout(()=>{floatText(`-${d.toFixed(1)}`);hitBoss(d)},h*160) }
    if(!s.ult) ult=Math.min(100,ult+(k==='smash'?14:k==='combo'?12:6));
    if(s.dot) buff[k==='poison'?'poison':'burn']=bTime+s.dot;
    if(s.slow){ buff.slow=bTime+s.slow; floatText('둔화!') }
  }
  if(s.heal){ const v=Math.round(s.heal*m); hp=Math.min(100,hp+v); floatText(`+${v}`,true,'me'); $$('#bParty [data-ally]').forEach(x=>x.style.width='100%') }
  if(k==='guard') { buff.guard=bTime+4; floatText('방어!',true,'me') }
  if(k==='counter'){ buff.counter=bTime+3; floatText('반격 태세',true,'me') }
  if(k==='regen') { buff.regen=bTime+6 }
  if(k==='haste') { buff.haste=bTime+5; floatText('가속!',true,'me') }
  if(k==='ult2')  { buff.shield=bTime+6 }
  if(k==='iron')  { buff.iron=bTime+2.5; floatText('철벽!',true,'me') }
  if(k==='fount') { buff.fount=bTime+8 }
  if(k==='focus') { buff.focus=1; floatText('집중!',true,'me') }
  if(k==='medit') { sp=Math.min(100,sp+40); floatText('SP +40',true,'me') }
  if(k==='ult4') { buff.fount=bTime+10; floatText('생명의 나무!',true,'me') }
  if(k==='ult5') { buff.slow=bTime+8; if(casting) interruptCast(); for(const x in cds) cds[x]=0; sp=100; floatText('시간 정지!',true,'me') }
  if(k==='taunt') { buff.taunt=bTime+5; floatText('도발!',true,'me') }
  if(k==='bulwark'){ buff.shield=bTime+4; floatText('성역!',true,'me') }
  if(k==='purify'){ if(casting) interruptCast(); if(bTime<(buff.pois||0)){ buff.pois=0; floatText('해독!',true,'me') } }
  if(k==='timewarp'){ for(const x in cds) if(x!=='timewarp') cds[x]=0; floatText('시간 왜곡!',true,'me') }
  if(k==='dodge'){ dodging=true; $('#bMe').classList.add('dodge'); setTimeout(()=>{dodging=false;$('#bMe').classList.remove('dodge')},600) }
  renderSkills(); updateBars();
}

/* ======================= SKILL WINDOW (스킬트리) ======================= */
const BRANCH=[['검술','#1d3ce0'],['마법','#8a63d2'],['수호','#2b8a8a'],['생명','#3f8f6a'],['유틸','#c98a2e']];
const TREE={ // c:열(1~9) r:단계(1~6) req:선행 스킬 b:가지
 atk:{c:1,r:1,b:0},smash:{c:1,r:2,req:'atk',b:0},ult1:{c:2,r:2,req:'smash',b:0},combo:{c:1,r:3,req:'smash',b:0},pierce:{c:2,r:3,req:'smash',b:0},whirl:{c:1,r:4,req:'combo',b:0},blades:{c:2,r:4,req:'pierce',b:0},execute:{c:1,r:5,req:'whirl',b:0},
 fire:{c:3,r:1,b:1},ice:{c:3,r:2,req:'fire',b:1},poison:{c:4,r:2,req:'fire',b:1},chain:{c:3,r:3,req:'ice',b:1},arcane:{c:4,r:3,req:'poison',b:1},meteor:{c:4,r:4,req:'arcane',b:1},ult3:{c:3,r:6,req:'chain',b:1},
 guard:{c:5,r:1,b:2},counter:{c:5,r:2,req:'guard',b:2},taunt:{c:6,r:2,req:'guard',b:2},iron:{c:5,r:3,req:'counter',b:2},bulwark:{c:5,r:4,req:'iron',b:2},ult2:{c:5,r:6,req:'bulwark',b:2},
 heal:{c:7,r:1,b:3},regen:{c:7,r:2,req:'heal',b:3},purify:{c:8,r:2,req:'heal',b:3},fount:{c:7,r:3,req:'regen',b:3},revive:{c:7,r:4,req:'fount',b:3},ult4:{c:7,r:6,req:'revive',b:3},
 haste:{c:9,r:1,b:4},focus:{c:9,r:2,req:'haste',b:4},medit:{c:9,r:3,req:'focus',b:4},timewarp:{c:9,r:4,req:'medit',b:4},ult5:{c:9,r:6,req:'timewarp',b:4},
 breath:{c:8,r:1,b:3},
 p_might:{c:2,r:5,req:'blades',b:0},p_luck:{c:1,r:6,req:'execute',b:0},p_arcane:{c:4,r:5,req:'meteor',b:1},p_iron:{c:6,r:3,req:'taunt',b:2},p_heal:{c:8,r:3,req:'purify',b:3},p_breath:{c:8,r:4,req:'p_heal',b:3},p_start:{c:9,r:5,req:'timewarp',b:4},
 d_reroll:{c:10,r:2,req:'focus',b:4},d_gamble:{c:2,r:6,req:'p_might',b:0},d_storm:{c:3,r:4,req:'chain',b:1},d_fix:{c:6,r:4,req:'p_iron',b:2}
};
/* 요구 포인트: 단계가 깊을수록, 레벨이 높을수록 조금씩 증가 */
const learnCost=k=>1+Math.floor((TREE[k].r-1)/2);
const upCost=k=>learnCost(k)+Math.floor(SKLV[k]/2);
const SPENT={};
const STARTER=['atk','smash','fire','guard','heal','haste','ult1','breath'];
SKILL_DB.forEach(s=>SKLV[s.k]=STARTER.includes(s.k)?1:0);
let skSel='smash';
const learned=k=>SKLV[k]>0;
const canLearn=k=>!learned(k)&&(!TREE[k].req||learned(TREE[k].req));
SKP=15;
function branchPts(b){return Object.entries(TREE).filter(([,t])=>t.b===b).reduce((a,[k])=>a+SKLV[k],0)}
/* ---- 성도(星圖) 스킬트리: 반원형 방사 배치 ---- */
const SKY={W:1000,H:660,cx:500,cy:628};
const BR_ANG=[164,128,92,56,20];
const BR_EN=['SWORD','ARCANE','GUARD','LIFE','UTILITY'];
const skR=r=>150+(r-1)*66;
function skAng(k){const t=TREE[k],cols=[...new Set(Object.values(TREE).filter(x=>x.b===t.b).map(x=>x.c))].sort((a,b)=>a-b),i=cols.indexOf(t.c);return BR_ANG[t.b]-i*14}
const skPos=(r,a)=>[SKY.cx+r*Math.cos(a*Math.PI/180),SKY.cy-r*Math.sin(a*Math.PI/180)];
function skyHTML(){
  const {W,H,cx,cy}=SKY; let g='';
  // 궤도(단계) 원호 + 방사 가이드 + 별
  for(let r=1;r<=6;r++){const R0=skR(r),[x1,y1]=skPos(R0,180),[x2,y2]=skPos(R0,0);g+=`<path d="M${x1} ${y1}A${R0} ${R0} 0 0 1 ${x2} ${y2}" class="orb"/>`;
    const [lx,ly]=skPos(R0,179.4);g+=`<text x="${lx+4}" y="${ly-4}" class="orbt">${['I','II','III','IV','V','VI'][r-1]}</text>`}
  for(let a=0;a<=180;a+=18){const [x,y]=skPos(skR(6)+30,a);g+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" class="ray"/>`}
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<46;i++){const x=rnd()*W,y=rnd()*(H-40);g+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(rnd()*1.1+.3).toFixed(2)}" class="star"/>`}
  [[300,60,9],[900,110,7],[760,40,5],[60,300,6]].forEach(([x,y,s])=>g+=`<path d="M${x} ${y-s}L${x+s*.18} ${y-s*.18}L${x+s} ${y}L${x+s*.18} ${y+s*.18}L${x} ${y+s}L${x-s*.18} ${y+s*.18}L${x-s} ${y}L${x-s*.18} ${y-s*.18}Z" class="spark"/>`);
  // 별자리 장식선
  g+=`<polyline points="60,180 110,150 150,170 200,120 230,135" class="const"/><polyline points="780,260 830,230 880,250 920,200" class="const"/>`;
  // 연결선: 같은 각도면 직선, 다르면 부모 궤도를 따라 원호 후 바깥으로
  Object.entries(TREE).forEach(([k,t])=>{
    const ac=skAng(k),rc=skR(t.r),on=learned(k),av=canLearn(k);
    let d;
    if(!t.req){const [x,y]=skPos(rc,ac);d=`M${cx} ${cy}L${x} ${y}`}
    else{const ap=skAng(t.req),rp=skR(TREE[t.req].r),[px,py]=skPos(rp,ap),[ax,ay]=skPos(rp,ac),[x,y]=skPos(rc,ac);
      d=Math.abs(ap-ac)<.01?`M${px} ${py}L${x} ${y}`:`M${px} ${py}A${rp} ${rp} 0 0 ${ac>ap?0:1} ${ax} ${ay}L${x} ${y}`}
    g+=`<path d="${d}" class="lnk ${on?'on':av?'av':''}"/>`;
  });
  // 가지 이름
  const LBL=[[70,420],[165,172],[610,112],[880,150],[945,360]];
  BRANCH.forEach(([n],i)=>{const [x,y]=LBL[i];
    g+=`<text x="${x}" y="${y}" class="brt">${n.split('').join(' ')}</text><text x="${x}" y="${y+15}" class="brs">${BR_EN[i]} · ${branchPts(i)} PT</text>`});
  // 중심 나침반
  const cs=[];for(let i=0;i<16;i++){const a=i*22.5,l=i%4===0?26:i%2===0?16:10,[x,y]=[cx+l*Math.cos(a*Math.PI/180),cy-l*Math.sin(a*Math.PI/180)];cs.push(`${cx},${cy} ${x.toFixed(1)},${y.toFixed(1)}`)}
  g+=`<circle cx="${cx}" cy="${cy}" r="34" class="orb"/><circle cx="${cx}" cy="${cy}" r="44" class="orb dash"/>${cs.map(p=>`<polyline points="${p}" class="rose"/>`).join('')}<circle cx="${cx}" cy="${cy}" r="3.5" fill="#fff"/>`;
  const nodes=Object.entries(TREE).map(([k,t])=>{const s=skDef(k),[x,y]=skPos(skR(t.r),skAng(k)),st=learned(k)?'on':canLearn(k)?'av':'lock',eq=LOADOUT.indexOf(k);
    return `<button class="sn ${st} ${s.ult?'u':''}" style="left:${x/W*100}%;top:${y/H*100}%" data-sksel="${k}" aria-pressed="${k===skSel}" aria-label="${s.n} ${st==='on'?'Lv.'+SKLV[k]:st==='av'?'배울 수 있음':'잠김'}">
      <span class="sn-c">${skIcon(k)}</span>${eq>=0?`<em class="sn-eq">${eq+1}</em>`:''}<span class="sn-l">${s.n}${st==='on'?` <i>${SKLV[k]}</i>`:''}</span></button>`}).join('');
  return `<svg class="sky-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true">${g}</svg>${nodes}`;
}
let jskSel=null;
/* 직업 스킬: 지금 스킬 트리와 같은 별자리 디자인의 원형 트리 — 가운데 직업, 왼쪽 루트 A · 오른쪽 루트 B, 바깥 고리로 갈수록 높은 직업 레벨 */
function jobSkPanel(){
  const host=document.getElementById('skList'); if(!host) return; let el=document.getElementById('jskPanel');
  if(!el){ host.insertAdjacentHTML('afterend','<div id="jskPanel" class="jsk"></div>'); el=document.getElementById('jskPanel') }
  const J=window.HW_PX&&window.HW_PX.jobs?window.HW_PX.jobs():{c:null,clv:1};
  if(!J.c){ el.innerHTML='<div class="jsk-h"><small class="eyebrow">JOB SKILLS · 직업 스킬</small><b>직업을 고르면 직업 전용 스킬 트리가 열려요</b><button class="btn sm" data-go="char">직업 고르기</button></div>'; return }
  const L=JOB_SK.filter(s=>s.job===J.c), rts=JOB_RT[J.c]||[];
  if(!jskSel||!L.some(s=>s.k===jskSel)) jskSel=L[0].k;
  const W=1000,H=600,cx=500,cy=300, RR=[0,150,218,282];
  const pos=s=>{ const i=L.filter(x=>x.route===s.route).indexOf(s), side=s.route==='A'?-1:1, a=(side<0?180:0)+side*(-30+i*30)*-1;   /* 루트마다 부채꼴로 바깥으로 */
    const r=RR[i+1], rad=a*Math.PI/180; return [cx+r*Math.cos(rad), cy-r*Math.sin(rad)] };
  let g='';
  for(let r=1;r<=3;r++) g+=`<circle cx="${cx}" cy="${cy}" r="${RR[r]}" class="orb ${r===3?'':'dash'}"/>`;
  for(let a=0;a<360;a+=30){ const x=cx+300*Math.cos(a*Math.PI/180), y=cy-300*Math.sin(a*Math.PI/180); g+=`<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="ray"/>` }
  let seed=11; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647; for(let i=0;i<40;i++) g+=`<circle cx="${(rnd()*W).toFixed(1)}" cy="${(rnd()*H).toFixed(1)}" r="${(rnd()*1.1+.3).toFixed(2)}" class="star"/>`;
  ['A','B'].forEach(R=>{ let [px,py]=[cx,cy]; L.filter(s=>s.route===R).forEach(s=>{ const [x,y]=pos(s), on=J.clv>=s.jlv; g+=`<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="lnk ${on?'on':''}"/>`; [px,py]=[x,y] }) });
  const nodes=L.map(s=>{ const [x,y]=pos(s), on=J.clv>=s.jlv, eq=LOADOUT.indexOf(s.k);
    return `<button class="sn ${on?'on':'lock'} ${s.ult?'u':''} ${jskSel===s.k?'sel':''}" data-jsksel="${s.k}" style="left:${(x/W*100).toFixed(2)}%;top:${(y/H*100).toFixed(2)}%" aria-pressed="${jskSel===s.k}"><span class="sn-c">${skIcon(s.k)}</span>${eq>=0?`<em class="sn-eq">${eq===3?'궁':eq+1}</em>`:''}<span class="sn-l">${s.n}${on?'':` <i>Lv.${s.jlv}</i>`}</span></button>` }).join('');
  const lab=rts.map(R=>{ const x=R.id==='A'?cx-330:cx+330; return `<div class="jsk-rl ${R.id}" style="left:${(x/W*100).toFixed(1)}%"><em>ROUTE ${R.id}</em><b>${R.n}</b></div>` }).join('');
  const s=L.find(x=>x.k===jskSel), ok=J.clv>=s.jlv, eq=LOADOUT.indexOf(s.k);
  const rows=[['주사위',hwDice(s.k,s.st,null,s.job||J.c)],s.dmg?['위력',`주사위 × ${((s.dmg[0]+s.dmg[1])/2/4).toFixed(1)}${s.hits>1?` · ${s.hits}번`:''}`]:null,s.heal?['회복',`주사위 × ${(s.heal/10).toFixed(1)}%${s.tgt==='party'?' · 파티 전체':s.tgt==='ally'?' · 대상 1명':''}`]:null,
    ['쿨타임',s.ult?'궁극기 게이지 100%':`${Math.ceil(s.cd/4)}턴`],['SP 소모',s.ult?'—':s.sp],['해금',`${window.HW_JOBNAME?window.HW_JOBNAME(J.c):J.c} Lv.${s.jlv}${ok?' ✓':''}`]].filter(Boolean);
  el.innerHTML=`<div class="jsk-h"><small class="eyebrow">JOB SKILLS · ${esc(window.HW_JOBNAME?window.HW_JOBNAME(J.c):J.c)} Lv.${J.clv}</small><b>직업 전용 스킬</b><span class="mono">직업 레벨이 오르면 바깥 고리가 열려요 · ${window.HW_JOBNAME?window.HW_JOBNAME(J.c):J.c}일 때만 쓸 수 있어요</span></div>
   <div class="jsk-body"><div class="sky jsky"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${g}</svg>${lab}
     <div class="jsk-core" style="left:50%;top:50%"><small>JOB</small><b>${esc(window.HW_JOBNAME?window.HW_JOBNAME(J.c):J.c)}</b><i>Lv.${J.clv}</i></div>${nodes}</div>
   <aside class="jsk-det"><small class="eyebrow">ROUTE ${s.route} · ${(rts.find(R=>R.id===s.route)||{}).n||''}</small><h3>${s.n}</h3><em class="jsk-en">${s.en} · ${s.cat}</em><p>${s.d}</p>
     <dl>${rows.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
     ${ok?(s.ult?`<button class="btn ${eq===3?'solid':''}" data-jskeq="${s.k}" data-ult="1">${eq===3?'궁극기 칸에 장착됨':'궁극기 칸에 장착'}</button>`:`<div class="jsk-eq"><span class="mono">슬롯 →</span>${[0,1,2].map(i=>`<button class="btn sm ${LOADOUT[i]===s.k?'solid':''}" data-jskeq="${s.k}" data-sl="${i}">${i+1}</button>`).join('')}</div>`):`<p class="jsk-lock">${window.HW_JOBNAME?window.HW_JOBNAME(J.c):J.c} 직업 레벨 ${s.jlv}에서 열려요</p>`}</aside></div>`;
}
/* 스킬 창의 주사위 줄: 전투와 같은 식 (능력치 20 초과분 · 직업 · 마력 순환 포함) */
function hwDice(k,st,br,jsk){ const J=window.HW_PX&&window.HW_PX.jobs?window.HW_PX.jobs():{}, tot=(STAT[st]||0)+(eqBonus()[st]||0), r=window.HW_BAL.dice({tot,br,jsk,job:J.c,clv:J.clv,arc:SKLV.p_arcane||0});
  return `${STAT_N[st][0]} ${tot} → <b>${r.lo} ~ ${r.hi}</b>${tot>20?` <small>(20 초과분 ${(window.HW_BAL||{rate:80}).rate}% 반영)</small>`:''}${r.b?` <small>(직업 · 패시브 +${r.b})</small>`:''}` }
const PV_NX={p_might:L=>`주는 피해 +${L*5}%`,p_luck:L=>`치명타 확률 +${L*3}%`,p_arcane:L=>`마법 주사위 +${L}`,p_iron:L=>`받는 피해 -${Math.min(40,L*4)}%`,p_heal:L=>`회복량 · 수액 +${L*8}%`,p_breath:L=>`턴마다 SP 회복 +${L*3}%p`,p_start:L=>`전투 시작 궁극기 게이지 ${L*10}%`};
function renderSkillWin(){ setTimeout(jobSkPanel,0);
  $('#skCats').innerHTML='';
  $('#skPts').textContent=SKP;
  $('#skList').innerHTML=skyHTML()+`<div class="sky-pts"><b>${SKP}</b><span>SKILL POINTS AVAILABLE · 스킬 포인트 — 캐릭터 레벨이 오를 때마다 +1</span><i style="width:${Math.min(100,SKP/15*100)}%"></i></div>
    <button class="sky-reset" id="skReset">트리 초기화</button><div class="sky-legend"><span><i class="lg on"></i>습득</span><span><i class="lg av"></i>배울 수 있음</span><span><i class="lg"></i>잠김</span><span>깊은 단계일수록 요구 포인트 증가</span></div>`;
  const s=skDef(skSel), lv=SKLV[s.k]||0, t=TREE[s.k], L=Math.max(1,lv);
  const DST=s.st||['str','int','vit','int','agi'][t.b];
  const stat=[s.passive?null:['주사위',hwDice(s.k,DST,t.b)],s.dmg?['위력',`주사위 × ${((s.dmg[0]+s.dmg[1])/2/4*(1+(L-1)*.12)).toFixed(1)}${lv>=1&&lv<5?` <b class="sk-nx">→ ${((s.dmg[0]+s.dmg[1])/2/4*(1+L*.12)).toFixed(1)}</b>`:''}${s.hits?` · ${s.hits}번`:''}`]:null,s.heal?['회복',`주사위 × ${(s.heal/10*(1+(L-1)*.12)).toFixed(1)}%${lv>=1&&lv<5?` <b class="sk-nx">→ ${(s.heal/10*(1+L*.12)).toFixed(1)}%</b>`:''}`]:null,
    ...(PV_NX[s.k]?[['효과',`${PV_NX[s.k](L)}${lv>=1&&lv<5?` <b class="sk-nx">→ ${PV_NX[s.k](L+1)}</b>`:''}`]]:[]),
    ...(lv>=1&&lv<5&&!s.passive&&(s.dmg||s.heal)?[['다음 레벨',`Lv.${lv+1} — 위력·회복 +12% (포인트 ${upCost(s.k)})`]]:lv>=1&&lv<5&&s.passive?[['다음 레벨',`Lv.${lv+1} (포인트 ${upCost(s.k)})`]]:lv===0?[['배우면',`Lv.1 효과가 바로 적용돼요`]]:[]),
    ...(s.passive?[['종류','패시브 · 항상 적용']]:[['쿨타임',s.ult?'게이지 100%':`${Math.ceil(s.cd/4)}턴`],['SP 소모',s.sp||'—']]),['선행 스킬',t.req?`${skDef(t.req).n}${learned(t.req)?' ✓':' (미습득)'}`:'없음']].filter(Boolean);
  const act=!lv?`<button class="btn solid" data-sklearn="${s.k}" ${canLearn(s.k)&&SKP>=learnCost(s.k)?'':'disabled'}>${canLearn(s.k)?(SKP>=learnCost(s.k)?`배우기 (포인트 ${learnCost(s.k)})`:`포인트 부족 (${learnCost(s.k)} 필요)`):'선행 스킬 필요'}</button>`
    :`<button class="btn solid" data-skup="${s.k}" ${lv>=5||SKP<upCost(s.k)?'disabled':''}>${lv>=5?'최대 레벨':`레벨 업 (포인트 ${upCost(s.k)})`}</button><button class="btn ghost" data-skdown="${s.k}" ${skDownWhy(s.k)?`disabled title="${skDownWhy(s.k)}"`:''}>${lv===1?'잊기':'레벨 다운'} (+${skDownCost(s.k)}P)</button>
      ${s.passive?'<span class="mono">패시브 — 배워 두면 전투에서 항상 적용돼요 (장착 필요 없음)</span>':s.ult?`<button class="btn" data-skeq="${s.k}" data-ult="1" ${LOADOUT[3]===s.k?'disabled':''}>${LOADOUT[3]===s.k?'장착 중':'궁극기 슬롯에 장착'}</button>`
        :`<span class="mono">슬롯 →</span>${[0,1,2].map(i=>`<button class="btn sm ${LOADOUT[i]===s.k?'solid':''}" data-skeq="${s.k}" data-sl="${i}">${i+1}</button>`).join('')}`}`;
  $('#skDet').innerHTML=`<div class="sk-hero ${s.ult?'u':''} ${lv?'':'off'}" style="--bc:${BRANCH[t.b][1]}">${skIcon(s.k)}</div>
    <div class="eyebrow">${BRANCH[t.b][0]} · ${t.r}단계 · ${lv?`Lv.${lv} / 5`:'미습득'}</div><h3>${s.n}</h3><p>${s.d}</p>
    <dl class="kv">${stat.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>
    <div class="lvdots">${[1,2,3,4,5].map(i=>`<i class="${i<=lv?'on':''}"></i>`).join('')}</div>
    <div class="rl-acts">${act}</div>`;
  $('#skLoad').innerHTML=[...LOADOUT.map((k,i)=>[k,String(i+1)]),['dodge','␣']].map(([k,key],i)=>{const d=skDef(k);return `<button class="lo ${d.ult?'u':''} ${k==='dodge'?'fixed':''}" data-sksel="${k==='dodge'?'':k}" ${k==='dodge'?'disabled':''}>
    <kbd>${key}</kbd><span class="ico">${skIcon(k)}</span><b>${d.n}</b><small>${i===3?'궁극기':k==='dodge'?'고정':'일반'}</small></button>`}).join('');
  requestAnimationFrame(drawTreeLines);
}
function drawTreeLines(){ return;
  const g=$('#skList'),svg=g&&g.querySelector('.tr-lines'); if(!svg||!g.offsetWidth) return;
  const gr=g.getBoundingClientRect(),W=g.scrollWidth,Hh=g.scrollHeight; svg.setAttribute('viewBox',`0 0 ${W} ${Hh}`); svg.style.width=W+'px'; svg.style.height=Hh+'px';
  const c=k=>{const r=g.querySelector(`[data-sksel="${k}"] .tn-ico`).getBoundingClientRect();return [r.left-gr.left+g.scrollLeft+r.width/2,r.top-gr.top+r.height/2]};
  svg.innerHTML=Object.entries(TREE).filter(([,t])=>t.req).map(([k,t])=>{const [x1,y1]=c(t.req),[x2,y2]=c(k),on=learned(k),av=canLearn(k);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${on?BRANCH[t.b][1]:av?'#9fb2ff':'#c9d0e8'}" stroke-width="${on?3:2}" ${on?'':'stroke-dasharray="5 4"'}/>`}).join('');
}
addEventListener('resize',()=>{ if($('#skillwin').classList.contains('on')) drawTreeLines() });
/* 레벨 하나 내리기: 마지막으로 쓴 포인트만큼 돌려받음 · 시작 스킬은 Lv.1 아래로 못 내림 · 이 스킬이 선행인 스킬을 배웠으면 못 잊음 */
function skDownCost(k){ const lv=SKLV[k]||0; if(lv<=0) return 0; if(lv===1) return STARTER.includes(k)?0:learnCost(k); return learnCost(k)+Math.floor((lv-1)/2) }
function skDownWhy(k){ const lv=SKLV[k]||0; if(lv<=0) return '배우지 않은 스킬'; if(lv===1&&STARTER.includes(k)) return '시작 스킬은 Lv.1 아래로 내릴 수 없어요';
  if(lv===1){ const dep=Object.entries(TREE).find(([x,t])=>t.req===k&&(SKLV[x]||0)>0); if(dep) return `「${skDef(dep[0]).n}」의 선행 스킬이라 잊을 수 없어요` } return '' }
function skDown(k){ const why=skDownWhy(k); if(why) return toast(why); const c=Math.min(skDownCost(k),SPENT[k]||0);
  SKLV[k]--; SPENT[k]=Math.max(0,(SPENT[k]||0)-c); SKP+=c;
  if(SKLV[k]===0){ const i=LOADOUT.indexOf(k); if(i>=0) LOADOUT[i]=i===3?'ult1':(['atk','smash','heal'].find(x=>!LOADOUT.includes(x))||'atk') }
  toast(SKLV[k]?`${skDef(k).n} Lv.${SKLV[k]} (+${c}P 돌려받음)`:`${skDef(k).n} 잊음 (+${c}P 돌려받음)`); renderSkillWin() }
function resetTree(){
  ask('스킬트리를 초기화합니다. 시작 스킬(Lv.1)을 뺀 모든 포인트가 돌아옵니다.',()=>{
    let back=0; SKILL_DB.forEach(s=>{back+=SPENT[s.k]||0; SPENT[s.k]=0; SKLV[s.k]=STARTER.includes(s.k)?1:0});
    SKP+=back; LOADOUT=['atk','smash','heal','ult1']; toast(`포인트 ${back}점을 돌려받았습니다`); renderSkillWin();
  });
}
function floatText(t,heal,who){
  const el=document.createElement('div'); el.className='dmg'+(heal?' heal':''); el.textContent=t;
  if(who==='me'){el.style.top='auto';el.style.bottom='30%'} else el.style.left=(44+Math.random()*12)+'%';
  $('#bMid').appendChild(el); setTimeout(()=>el.remove(),800);
}
function hitBoss(d,ally,remote){
  if(!inBattle) return;
  if(!remote) d=d*100/Math.max(100,(COOP[coSel]||{}).hp||100);   /* 보스 체력이 클수록 한 번에 깎이는 비율이 줄어듦 */
  if(!remote&&window.HW_COOPNET) window.HW_COOPNET.dmg(d);
  boss=Math.max(0,boss-d); updateBars();
  if(boss<=0){ stopBattle(); window.HW_COOPNET&&window.HW_COOPNET.won(remote); const L19=hwRollLoot(coSel), FLED=!!window.HW_FLED; if(FLED){ L19.fled=true; L19.gold=Math.round(L19.gold/2); Object.keys(L19.items).forEach(k=>{ L19.items[k]=Math.floor(L19.items[k]/2); if(!L19.items[k]) delete L19.items[k] }) } window.HW_API.addItems(L19.items); window.HW_API.addGold(L19.gold); if(!FLED) window.HW_ev&&window.HW_ev('battle_win',1,{co:coSel,solo:!party.some(p=>p&&!p.me),t:bTime}); if(!FLED&&COOP[coSel]&&COOP[coSel].event) window.HW_ev&&window.HW_ev(COOP[coSel].event==='newyear'?'ny_boss':'xmas_boss',1); if(COOP[coSel]&&COOP[coSel].extreme) window.HW_ev&&window.HW_ev('extreme_win',1);
    addChat({ch:'party',w:(party.find(p=>p&&!p.me)?.name||'SYSTEM'),t:'수고하셨습니다!'});
    hwShowLoot(coSel,L19,FLED?0:window.HW_PX?window.HW_PX.battleExp(coSel):0,$('#bTimer').firstChild.textContent,()=>window.HW_storyWin&&window.HW_storyWin()||go('coop')) }
}

/* ======================= CHARACTER INFO: 스탯 · 인벤토리 · 캐릭터 이미지 ======================= */
const ITEM={
 '견습 검':{cat:'장비',slot:'weapon',st:{atk:5},d:'처음 받은 가벼운 검.',price:80},
 '강철 검':{cat:'장비',slot:'weapon',st:{atk:12,agi:-1},d:'묵직하고 날카로운 강철 검.',price:300},
 '철 투구':{cat:'장비',slot:'head',st:{def:4},d:'단단한 철 투구.',price:150},
 '가죽 갑옷':{cat:'장비',slot:'body',st:{def:6},d:'움직이기 편한 가죽 갑옷.',price:160},
 '푸른 망토':{cat:'장비',slot:'body',st:{def:3,agi:2},d:'바람을 가르는 푸른 망토.',price:220},
 '별 목걸이':{cat:'장비',slot:'acc',st:{luk:3,int:2},d:'밤하늘 조각이 박힌 목걸이.',price:260},
 '응급 수액':{cat:'소모품',d:'아크 의료실의 응급 수액. 전투 중 「아이템」으로 사용 — HP를 최대치의 35% 회복 (턴 소모).',price:100},
 '미끼 묶음':{cat:'소모품',use:'낚시 숙련도 경험치 +15',d:'낚시 숙련도를 올려주는 미끼.',price:40},
 '감자 수프':{cat:'요리',eat:20,use:'스태미나 +20',d:'포슬포슬한 감자를 푹 끓인 수프.',price:90},
 '당근 볶음':{cat:'요리',eat:25,use:'스태미나 +25',d:'달큰한 당근을 기름에 볶았다.',price:90},
 '붕어 구이':{cat:'요리',eat:35,use:'스태미나 +35',d:'모닥불에 노릇하게 구운 붕어.',price:130},
 '송어 스테이크':{cat:'요리',eat:50,use:'스태미나 +50',d:'두툼하게 썬 송어를 구운 요리.',price:200},
 '어부의 스튜':{cat:'요리',eat:100,use:'스태미나 전부 회복',d:'호숫가 어부들이 즐겨 먹는 든든한 스튜.',price:360},
 '구리 반지':{cat:'장비',slot:'acc',st:{luk:1},d:'구리를 두들겨 만든 소박한 반지.',price:150},
 '철 팔찌':{cat:'장비',slot:'acc',st:{def:2,vit:1},d:'단단한 철 고리를 엮은 팔찌.',price:220},
 '자수정 반지':{cat:'장비',slot:'acc',st:{int:3},d:'보랏빛 자수정이 박힌 반지.',price:380},
 '청옥 목걸이':{cat:'장비',slot:'acc',st:{vit:2,def:3},d:'푸른 청옥을 세공한 목걸이.',price:420},
 '기록자의 브로치':{cat:'장비',slot:'acc',st:{int:3,luk:3,agi:2},d:'펜 모양으로 깎은 두 원석의 브로치.',price:900},
 '밀빵':{cat:'요리',eat:25,use:'스태미나 +25',d:'겉은 바삭, 속은 촉촉한 빵.',price:80},
 '약초 차':{cat:'요리',eat:20,use:'스태미나 +20',d:'쌉싸름한 향의 따뜻한 차.',price:70},
 '토마토 수프':{cat:'요리',eat:30,use:'스태미나 +30',d:'새콤한 토마토를 갈아 끓였다.',price:110},
 '옥수수 구이':{cat:'요리',eat:30,use:'스태미나 +30',d:'불 맛이 밴 옥수수.',price:110},
 '양배추 샐러드':{cat:'요리',eat:35,use:'스태미나 +35',d:'아삭한 양배추와 토마토.',price:130},
 '은어 튀김':{cat:'요리',eat:40,use:'스태미나 +40',d:'통째로 튀긴 은어.',price:170},
 '버섯 리조또':{cat:'요리',eat:45,use:'스태미나 +45',d:'숲 버섯을 넣은 크림 리조또.',price:190},
 '호박죽':{cat:'요리',eat:45,use:'스태미나 +45',d:'달고 부드러운 호박죽.',price:190},
 '딸기 타르트':{cat:'요리',eat:55,use:'스태미나 +55',d:'딸기를 가득 올린 타르트.',price:260},
 '메기 매운탕':{cat:'요리',eat:60,use:'스태미나 +60',d:'얼큰한 국물의 메기 매운탕.',price:280},
 '연어 스테이크':{cat:'요리',eat:60,use:'스태미나 +60',d:'기름진 연어를 두껍게 구웠다.',price:300},
 '수박 화채':{cat:'요리',eat:70,use:'스태미나 +70',d:'수박과 딸기를 띄운 시원한 화채.',price:360},
 '황금잉어 정식':{cat:'요리',eat:100,use:'스태미나 전부 회복',d:'전설의 물고기로 차린 한 상.',price:800},
 '은 반지':{cat:'장비',slot:'acc',st:{agi:2},d:'가볍고 매끈한 은반지.',price:240},
 '은 귀걸이':{cat:'장비',slot:'acc',st:{luk:2},d:'작은 은 고리 귀걸이.',price:220},
 '금 반지':{cat:'장비',slot:'acc',st:{str:2,luk:1},d:'묵직한 금반지.',price:420},
 '금 목걸이':{cat:'장비',slot:'acc',st:{vit:3},d:'굵은 금줄 목걸이.',price:460},
 '홍옥 반지':{cat:'장비',slot:'acc',st:{str:4},d:'붉게 타오르는 홍옥 반지.',price:620},
 '비취 팔찌':{cat:'장비',slot:'acc',st:{vit:2,agi:2},d:'맑은 초록빛 비취 팔찌.',price:600},
 '자수정 귀걸이':{cat:'장비',slot:'acc',st:{int:4},d:'보랏빛이 흔들리는 귀걸이.',price:600},
 '청옥 브로치':{cat:'장비',slot:'acc',st:{def:5},d:'푸른 청옥을 박은 브로치.',price:620},
 '홍옥 목걸이':{cat:'장비',slot:'acc',st:{str:3,vit:3},d:'홍옥 두 알을 엮은 목걸이.',price:900},
 '별의 티아라':{cat:'장비',slot:'acc',st:{str:2,agi:2,int:2,vit:2,luk:2},d:'네 가지 원석과 별가루로 만든 티아라.',price:2400},
 '홍옥 원석':{cat:'재료',d:'깊은 광맥이나 「상급 원석 감정」으로 얻는 붉은 원석.',price:260},'비취 원석':{cat:'재료',d:'호수 동굴이나 「상급 원석 감정」으로 얻는 초록 원석.',price:260},
 '은 곡괭이':{cat:'도구',d:'채광: 한 번 두드릴 때 피해 3.',price:380},'금 곡괭이':{cat:'도구',d:'채광: 한 번 두드릴 때 피해 4.',price:700},
 '고급 낚싯대':{cat:'도구',d:'낚시: 초록 구간이 넓어집니다.',price:420},'낚시 찌 세트':{cat:'도구',d:'낚시: 바늘이 15% 느리게 움직입니다.',price:120},
 '물뿌리개':{cat:'도구',d:'농사: 모든 작물의 성장 시간 15% 단축.',price:200},'탐사용 랜턴':{cat:'도구',d:'탐사: 걸리는 시간 20% 단축.',price:240},
 '비료':{cat:'소모품',d:'농사: 심을 때 사용하면 그 칸의 성장 시간이 절반이 됩니다.',price:60},'밧줄':{cat:'소모품',d:'탐사: 안개 협곡·별이 지는 언덕에 갈 때 1개 소모.',price:60},
 '고농축 수액':{cat:'소모품',d:'약효를 진하게 졸인 고농축 수액. 전투 중 「아이템」으로 사용 — HP 70% · SP 30% 회복 (턴 소모).',price:300},
 '자수정 원석':{cat:'재료',d:'세공의 「원석 감정」으로 얻는 보랏빛 원석.',price:180},'청옥 원석':{cat:'재료',d:'세공의 「원석 감정」으로 얻는 푸른 원석.',price:200},
 '철 곡괭이':{cat:'도구',d:'채광: 한 번 두드릴 때 피해 2.',price:200},'구리 낚싯대':{cat:'도구',d:'낚시: 초록 구간이 조금 넓어집니다.',price:180},'탐사 지도':{cat:'도구',d:'가지고 있으면 탐사 전리품을 한 번 더 굴려요. 탐사 화면에서 써서 비공개 탐사지를 열 수도 있어요.',price:220}
};
Object.assign(ITEM,{
 '유리피라미':{cat:'재료',d:'몸이 유리처럼 비치는 작은 물고기. 저수 호수 어디서나 보여요.',price:40},
 '이끼붕어':{cat:'재료',d:'등에 이끼가 자라는 붕어. 호수 가장자리 수초 사이에 살아요.',price:55},
 '백화송사리':{cat:'재료',d:'백화 현상이 번진 물에서만 보이는 하얀 송사리.',price:90},
 '안개빙어':{cat:'재료',d:'새벽 안개가 낄 때 떼로 올라오는 차가운 빙어.',price:110},
 '녹청뱀장어':{cat:'재료',d:'녹슨 배관 틈에서 자란 푸르스름한 뱀장어.',price:170},
 '노을쏘가리':{cat:'재료',d:'해 질 녘처럼 붉은 줄무늬가 있는 사나운 쏘가리.',price:200},
 '수정게':{cat:'재료',d:'등딱지가 수정처럼 투명한 민물 게.',price:230},
 '냉각수 잉어':{cat:'재료',d:'아크 엔진의 따뜻한 냉각수가 흘러드는 곳에서 자란 잉어.',price:320},
 '별비늘농어':{cat:'재료',d:'비늘마다 작은 별빛이 박혀 있는 농어.',price:420},
 '심연아귀':{cat:'재료',d:'호수 가장 깊은 곳에서 등불을 흔드는 아귀.',price:560},
 '오르비스 철갑상어':{cat:'재료',d:'오르비스-7에 원래 살던 거대한 철갑상어. 몸이 갑옷 같아요.',price:800},
 '무지개 정령어':{cat:'재료',d:'빛에 따라 일곱 색으로 보이는 전설의 물고기.',price:1600},
 '약혼 반지':{cat:'도구',d:'연인에게 청혼할 때 필요한 반지. 청혼이 받아들여지면 상대에게 건네져요. (세공 Lv.3)',price:1500},
 '결혼 반지':{cat:'장비',slot:'ring',st:{str:2,agi:2,int:2,vit:2,luk:2},d:'결혼식에서 배우자와 나눈 전용 반지. 거래·판매·선물할 수 없어요.',price:0,bound:true},
 '청첩장':{cat:'소모품',d:'결혼식 초대장. 지도 › 별빛 예배당에서 예정된 결혼식을 보고 참석할 수 있어요.',price:0,bound:true},
 '웨딩 케이크':{cat:'요리',eat:60,use:'스태미나 +60',d:'결혼식에서 하객에게 나눠 주는 축하 케이크.',price:0}
});
['철 곡괭이','은 곡괭이','금 곡괭이'].forEach((n,i)=>{ if(ITEM[n]) ITEM[n].d=`채광: 한 번 두드릴 때 피해 ${i+3}.` });
const itemOf=n=>ITEM[n]||{cat:'재료',d:'생활 활동으로 얻는 재료입니다.',price:SELL[n]||20};
['견습 검','강철 검','철 투구','푸른 망토','별 목걸이'].forEach(n=>INV[n]=(INV[n]||0)+1); INV['응급 수액']+=3; INV['미끼 묶음']+=2;
const EQ={weapon:null,head:null,body:'가죽 갑옷',acc:null,acc2:null,acc3:null,ring:null};
const ACC_SL=['acc','acc2','acc3'];
const EQ_GRID={weapon:'무기',head:'머리',body:'몸',acc:'장신구 1',acc2:'장신구 2',acc3:'장신구 3',ring:'결혼반지'};
const EQ_SLOT={weapon:'무기',head:'머리',body:'몸',acc:'장신구',ring:'결혼반지'};
const STAT={str:8,agi:6,int:5,vit:7,luk:4}; let STP=6; const STAT0={...STAT}; const STAT_CAP=25;
const STAT_N={str:['근력','검술 주사위'],agi:['민첩','유틸 · 회피 주사위'],int:['지능','마법 · 생명 주사위 · 최대 SP'],vit:['체력','수호 주사위 · 최대 HP · 피해 감소'],luk:['행운','치명타 확률 (1당 1%)']};
const CAP=40;
let ciTab='stat',ivCat='전체',ivSel=null,ivSort='기본',ivDir=1;
/* 오늘의 윷점 (js/newyearev.js) — 요리 효과와 따로 더해짐 */
const hwYut=()=>{ try{ return window.HW_NYEV?window.HW_NYEV.yut():null }catch(e){ return null } };
function eqBonus(){const b={atk:0,def:0,str:0,agi:0,int:0,vit:0,luk:0,heal:0,grd:0};Object.values(EQ).forEach(n=>{if(n&&ITEM[n])Object.entries(ITEM[n].st||{}).forEach(([k,v])=>b[k]=(b[k]||0)+v)});const F=hwFood();if(F)Object.entries(F.st).forEach(([k,v])=>b[k]=(b[k]||0)+v);const Y=hwYut();if(Y)Object.entries(Y.st).forEach(([k,v])=>b[k]=(b[k]||0)+v);return b}
/* 전투에 실제로 쓰이는 값만 보여 줌 */
function derived(){ const B=window.HW_BAL; if(!B) return []; const b=eqBonus(), s=k=>STAT[k]+(b[k]||0), J=window.HW_PX&&window.HW_PX.jobs?window.HW_PX.jobs():{}, r=party[0].role||'딜러', L=k=>SKLV[k]||0, p=v=>`${v>=0?'+':''}${Math.round(v*100)}%`;
  const d=B.dice({tot:s('agi'),br:4,job:J.c,clv:J.clv,dodge:true}), dg=Math.max(0,Math.min(1,(d.hi-Math.max(10,d.lo)+1)/(d.hi-d.lo+1)));
  return [['최대 HP',B.hp(s('vit'),r)],['최대 SP',B.sp(s('int'))],['주는 피해',p(B.out(r,L('p_might'))-1)],['타격마다 추가 피해','+'+((b.atk||0)*25).toLocaleString()],
   ['치명타 확률',Math.round(Math.min(1,B.crit(s('luk'),L('p_luck'),J.c,J.clv))*100)+'%'],['회피 성공률',Math.round(dg*100)+'%'],['받는 피해',p(B.take(r,L('p_iron'),b.grd,J.c)-1)],['맞을 때마다 감소','-'+Math.round(B.flat(s('vit'),b.def))],['회복량',p(B.heal(r,L('p_heal'),b.heal,J.c,J.clv)-1)],['턴마다 SP 회복',Math.round((.1+(r==='서포터'?.05:0)+L('p_breath')*.03)*100)+'%']] }
function hwChLv(){ const c=document.getElementById('chLv'); if(c&&c.lastChild&&c.lastChild.nodeType===3) c.lastChild.textContent=` · Lv.${party[0].lv||1} · ${party[0].role||'딜러'}` }
function renderChar(){
  hwChLv();
  $('#ciTabs').innerHTML=[['stat','스탯'],['inv','인벤토리']].map(([k,l])=>`<button role="tab" aria-selected="${k===ciTab}" data-chtab="${k}">${l}</button>`).join('');
  $('#eqGrid').innerHTML=Object.entries(EQ_GRID).map(([k,l])=>`<button class="eq ${EQ[k]?'':'empty'}" data-uneq="${k}" ${EQ[k]?'':'disabled'}><div class="ph"><span>${EQ[k]?'IT':'+'}</span></div><div><small class="mono">${l}</small><b>${EQ[k]?hwQLabel(EQ[k]):'비어 있음'}</b></div></button>`).join('');
  { let lg=document.getElementById('eqlGrid'); const eg=document.getElementById('eqGrid');
    if(!lg&&eg){ eg.insertAdjacentHTML('afterend','<div class="lp-head" style="margin:10px 0 0"><span class="eyebrow">LIFE GEAR · 생활 장비</span><span class="mono">클릭하면 해제</span></div><div class="eq-grid eql-grid" id="eqlGrid"></div>'); lg=document.getElementById('eqlGrid') }
    if(lg) lg.innerHTML=Object.entries(EQL_N).map(([k,l])=>`<button class="eq ${EQL[k]?'':'empty'}" data-unleq="${k}" ${EQL[k]?'':'disabled'} title="${EQL[k]?esc(itemOf(EQL[k]).d||''):'인벤토리에서 생활 도구를 골라 장착'}"><div class="ph"><span>${EQL[k]?'IT':'+'}</span></div><div><small class="mono">${l}</small><b>${EQL[k]?esc(EQL[k]):'비어 있음'}</b></div></button>`).join('') }
  renderCiSlot();
  ciTab==='stat'?renderStat():renderInv();
}
function renderStat(){
  const b=eqBonus();
  $('#chPane').innerHTML=`${window.HW_PX?window.HW_PX.charHTML():''}${hwFoodHTML()}<div class="st-wrap">
    <div><div class="lp-head" style="margin:0 0 6px"><span class="eyebrow">BASE STATS</span><span class="mono">남은 포인트 <b>${STP}</b></span></div>
      ${Object.entries(STAT_N).map(([k,[n,h]])=>`<div class="st-row"><div><b>${n}</b><small>${h}</small></div>
        <div class="st-bar"><i style="width:${Math.min(100,(STAT[k]+(b[k]||0))*4)}%"></i></div>
        <span class="st-v" title="기본 스탯 최대 ${STAT_CAP} (장비 보너스는 별도)">${STAT[k]}${STAT[k]>=STAT_CAP?'<small class="st-max">MAX</small>':''}${b[k]?`<em>${b[k]>0?'+':''}${b[k]}</em>`:''}</span>
        <div class="qty"><button data-st="${k}" data-d="-1" aria-label="${n} 내리기" ${STAT[k]<=STAT0[k]?'disabled':''}>−</button><button data-st="${k}" data-d="1" aria-label="${n} 올리기" ${STP<=0||STAT[k]>=STAT_CAP?'disabled':''} title="최대 ${STAT_CAP}">+</button></div></div>`).join('')}
      <div class="rl-acts" style="margin-top:12px"><button class="btn ghost sm" id="stReset">분배 초기화</button><button class="btn solid sm" id="stSave">확정</button></div></div>
    <div><div class="lp-head" style="margin:0 0 6px"><span class="eyebrow">DERIVED</span><span class="mono">장비 포함</span></div>
      <div class="dv">${derived().map(([a,v])=>`<div><small>${a}</small><b>${v}</b></div>`).join('')}</div>
      <p class="mono" style="color:var(--mid);margin-top:10px">※ 스탯은 다이스 전투의 주사위 범위(1+스탯 ~ 6+스탯)에 반영돼요. 장비를 더해 20을 넘으면 넘은 만큼은 ${(window.HW_BAL||{rate:80}).rate}%만 반영돼요. 기본 스탯은 각각 최대 25.</p></div></div>`;
}
/* 인벤토리 정렬: 기본(획득 순) · 종류 · 이름 · 수량 · 가격, 오름/내림 전환 */
const IV_SORTS=['기본','종류','이름','수량','가격'];
const CAT_ORDER=['장비','도구','소모품','요리','재료'];
function sortItems(L){
  const byName=(a,b)=>a.n.localeCompare(b.n,'ko');
  const f={기본:()=>0,종류:(a,b)=>CAT_ORDER.indexOf(a.cat)-CAT_ORDER.indexOf(b.cat)||byName(a,b),이름:byName,수량:(a,b)=>b.v-a.v||byName(a,b),가격:(a,b)=>b.price-a.price||byName(a,b)}[ivSort];
  const out=ivSort==='기본'?L.slice():L.slice().sort(f); return ivDir<0?out.reverse():out;
}
function sortBar(){ return `<div class="iv-sort"><span class="mono">정렬</span><div class="seg" role="group" aria-label="정렬 기준">${IV_SORTS.map(c=>`<button data-ivsort="${c}" aria-pressed="${c===ivSort}">${c}</button>`).join('')}</div>
  <button class="btn sm ghost iv-dir" data-ivdir aria-label="정렬 방향 바꾸기">${ivDir>0?(ivSort==='수량'||ivSort==='가격'?'많은/비싼 순 ↓':ivSort==='기본'?'획득 순 ↓':'가나다 순 ↓'):(ivSort==='수량'||ivSort==='가격'?'적은/싼 순 ↑':ivSort==='기본'?'최근 순 ↑':'역순 ↑')}</button></div>` }
let ivQ='';
const hwItemHit=(x,q)=>{ q=String(q||'').toLowerCase(); return x.n.toLowerCase().includes(q)||String(x.d||'').toLowerCase().includes(q)||String(x.cat||'').includes(q)||String(x.use||'').includes(q) };
const hwIvSearch=n=>`<div class="iv-search"><input type="search" data-ivq value="${esc(ivQ)}" placeholder="아이템 이름·설명 검색" aria-label="아이템 검색" autocomplete="off">${ivQ?`<span class="mono">${n}개 찾음</span>`:''}</div>`;
function invList(){
  let L=Object.entries(INV).filter(([,v])=>v>0).map(([n,v])=>({n,v,...itemOf(n)}));
  if(ivCat!=='전체') L=L.filter(x=>x.cat===ivCat);
  if(ivQ) L=L.filter(x=>hwItemHit(x,ivQ));
  return sortItems(L);
}
function renderInv(){
  const all=Object.values(INV).filter(v=>v>0).length, L=invList();
  if(ivSel&&!(INV[ivSel]>0)) ivSel=null; if(!ivSel&&L[0]) ivSel=L[0].n;
  const it=ivSel?itemOf(ivSel):null;
  $('#chPane').innerHTML=`<div class="iv-wrap"><div>
    <div class="iv-tool"><div class="seg" role="group" aria-label="분류">${['전체','장비','소모품','요리','재료','도구'].map(c=>`<button data-ivcat="${c}" aria-pressed="${c===ivCat}">${c}</button>`).join('')}</div>
      <span class="mono grow">${all} / ${CAP} 칸</span></div>${hwIvSearch(L.length)}${sortBar()}
    <div class="iv-grid">${L.map(x=>`<button class="iv ${hwQCls(x.n)}" data-iv="${esc(x.n)}" aria-pressed="${x.n===ivSel}"><div class="ph"><span>IT</span></div><b>${hwQLabel(x.n)}</b><em>${x.v}</em></button>`).join('')}
      ${Array.from({length:Math.max(0,(ivCat==='전체'?CAP:Math.ceil(L.length/8)*8||8)-L.length)},()=>'<span class="iv void"></span>').join('')}</div></div>
    <aside class="iv-det">${it?`<div class="ph iv-big"><span>IT</span></div><b class="nm" hidden>${esc(ivSel)}</b><div class="eyebrow">${it.cat}${it.slot?' · '+EQ_SLOT[it.slot]:''}</div><h3>${hwQLabel(ivSel)}</h3><p>${it.d}</p>${hwQable(ivSel)?`<p class="q-note q${hwQ(ivSel).qi}">품질 <b>${QUAL[hwQ(ivSel).qi].n}</b> · ${hwQ(ivSel).qi?`일반 품질보다 능력치 약 ${QUAL[hwQ(ivSel).qi].m}배`:'세공 미니게임을 잘하면 더 높은 품질이 나와요'}${hwQ(ivSel).qi&&ITEM[hwQ(ivSel).base]?` <small>(일반: ${Object.entries(ITEM[hwQ(ivSel).base].st||{}).map(([k,v])=>`${HW_SN[k]} ${v>0?'+':''}${v}`).join(' · ')})</small>`:''}</p>`:''}
      ${it.st?`<div class="mats">${Object.entries(it.st).map(([k,v])=>`<span class="tag">${HW_SN[k]} ${v>0?'+':''}${v}</span>`).join('')}</div>`:''}
      <dl class="kv"><dt>보유</dt><dd>${INV[ivSel]}개</dd><dt>판매가</dt><dd>${it.price} 글라디</dd></dl>
      <div class="rl-acts">${LSLOT[ivSel]?`<button class="btn solid sm" data-lequip="${esc(ivSel)}">생활 장비로 장착${EQL[LSLOT[ivSel]]?` (${esc(EQL[LSLOT[ivSel]])} 교체)`:''}</button>`:''}${it.slot==='acc'?(ACC_SL.some(k=>!EQ[k])?`<button class="btn solid sm" data-equip="${esc(ivSel)}">장착 (장신구 ${ACC_SL.findIndex(k=>!EQ[k])+1}번 칸)</button>`:ACC_SL.map((k,i)=>`<button class="btn solid sm" data-equip="${esc(ivSel)}" data-eqslot="${k}" title="${esc(EQ[k])} 해제">${i+1}번 교체</button>`).join('')):it.slot?`<button class="btn solid sm" data-equip="${esc(ivSel)}">장착${EQ[it.slot]?` (${esc(EQ[it.slot])} 교체)`:''}</button>`:''}
        ${it.use?`<button class="btn solid sm" data-useitem="${esc(ivSel)}">${it.eat?'먹기':'사용'}</button>`:''}${it.eat?`<button class="btn sm" data-eatparty="${esc(ivSel)}" ${hwPartyOn()?'':'disabled title="파티원이 있을 때 쓸 수 있어요"'}>파티와 나눠 먹기</button>`:''}${it.cat==='소모품'&&!it.use?`<button class="btn sm" disabled title="전투 중에만 사용">전투 전용</button>`:''}
        <span class="sell-q"><input type="number" min="1" max="${INV[ivSel]}" value="1" inputmode="numeric" aria-label="판매 개수" data-sellq="${it.price}"><button class="btn sm" data-sellitem="${esc(ivSel)}">판매</button><button class="btn sm ghost" data-sellmax>최대</button></span><button class="btn ghost sm" data-dropitem="${esc(ivSel)}">버리기</button></div>`
      :'<span class="mono">아이템을 선택하세요</span>'}</aside></div>`;
}
/* 캐릭터 이미지 칸 */
let CHARIMG=null; try{CHARIMG=localStorage.getItem('hw-charimg')}catch(e){}
window.HW_CHARIMG=CHARIMG;
function renderCiSlot(){
  const s=$('#ciSlot'); if(!s) return;
  s.classList.toggle('has',!!CHARIMG);
  s.innerHTML=CHARIMG?`<img src="${CHARIMG}" alt="캐릭터 이미지">`:`<div class="ci-empty"><svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d="M4 16L9 11L13 15L16 12L20 16M4 4H20V20H4ZM15 8.5A1.5 1.5 0 1 0 15.01 8.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg><b>캐릭터 이미지 넣기</b><small>클릭하거나 이미지를 끌어다 놓으세요<br>PNG · JPG · WEBP · 세로 3:4 권장</small></div>`;
  $('#ciDel').disabled=!CHARIMG;
}
/* 캐릭터 이미지는 저장 데이터에 통째로 들어가서 서버에 자주 올라감 → 긴 변 480px · WebP(투명 유지)로 줄임. WebP를 못 만드는 브라우저는 PNG, 그래도 크면 JPEG */
function hwShrinkImg(src,max){ max=max||480; return new Promise(res=>{ const img=new Image(); img.onload=()=>{ try{
  const enc=(m,q)=>{ const k=Math.min(1,m/Math.max(img.width,img.height)), c=document.createElement('canvas'); c.width=Math.max(1,Math.round(img.width*k)); c.height=Math.max(1,Math.round(img.height*k)); c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    let u=c.toDataURL('image/webp',q); if(!/^data:image\/webp/.test(u)){ u=c.toDataURL('image/png'); if(u.length>100000) u=c.toDataURL('image/jpeg',q) } return u };
  let u=src; for(const [m,q] of [[max,.86],[400,.78],[340,.7],[280,.62]]){ u=enc(m,q); if(u.length<=100000) break }   /* 100KB 안으로 들어올 때까지 조금씩 줄임 */
  res(u.length<String(src).length?u:src) }catch(e){ res(src) } }; img.onerror=()=>res(src); img.src=src }) }
window.HW_shrinkImg=hwShrinkImg;
function loadCharImg(file){
  if(!file||!/^image\//.test(file.type)) return toast('이미지 파일만 넣을 수 있습니다');
  const url=URL.createObjectURL(file), img=new Image();
  img.onload=()=>{ const m=480,k=Math.min(1,m/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height); URL.revokeObjectURL(url);
    CHARIMG=(()=>{ let u=c.toDataURL('image/webp',.86); if(!/^data:image\/webp/.test(u)){ u=c.toDataURL('image/png'); if(u.length>100000) u=c.toDataURL('image/jpeg',.85) } return u })(); if(CHARIMG.length>100000){ const big=CHARIMG; hwShrinkImg(big,480).then(u=>{ if(CHARIMG!==big) return; CHARIMG=u; window.HW_CHARIMG=u; try{ localStorage.setItem('hw-charimg',u) }catch(e){} try{ renderCiSlot() }catch(e){} window.HW_refreshArt&&window.HW_refreshArt() }) } window.HW_CHARIMG=CHARIMG;
    try{localStorage.setItem('hw-charimg',CHARIMG)}catch(e){toast('이미지가 커서 이 브라우저에 저장하지 못했습니다 — 새로고침 전까지만 유지')}
    window.HW_IMGNET&&window.HW_IMGNET.upload(CHARIMG);
    renderCiSlot(); window.HW_refreshArt&&window.HW_refreshArt(); toast('캐릭터 이미지를 넣었습니다 — 로비·파티·하우징에 반영'); };
  img.onerror=()=>{URL.revokeObjectURL(url);toast('이미지를 읽지 못했습니다')}; img.src=url;
}
$('#ciFile').addEventListener('change',e=>{loadCharImg(e.target.files[0]);e.target.value=''});
$('#ciSlot').addEventListener('click',()=>$('#ciFile').click());
$('#ciSlot').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('#ciFile').click()}});
['dragenter','dragover'].forEach(t=>$('#ciSlot').addEventListener(t,e=>{e.preventDefault();$('#ciSlot').classList.add('drag')}));
['dragleave','drop'].forEach(t=>$('#ciSlot').addEventListener(t,e=>{e.preventDefault();$('#ciSlot').classList.remove('drag')}));
$('#ciSlot').addEventListener('drop',e=>loadCharImg(e.dataTransfer.files[0]));
function charClick(t,d){
  if(d.chtab){ ciTab=d.chtab; renderChar(); return true }
  if(t.id==='ciPick'){ $('#ciFile').click(); return true }
  if(t.id==='ciDel'){ ask('캐릭터 이미지를 삭제합니다. 엠블럼이 다시 표시됩니다.',()=>{CHARIMG=null;window.HW_CHARIMG=null;try{localStorage.removeItem('hw-charimg')}catch(e){}window.HW_IMGNET&&window.HW_IMGNET.upload(null);renderCiSlot();window.HW_refreshArt&&window.HW_refreshArt()}); return true }
  if(d.st){ const k=d.st,v=+d.d; if(v>0&&STP>0&&STAT[k]>=STAT_CAP) toast(`${STAT_N[k][0]}은(는) 최대 ${STAT_CAP}까지 올릴 수 있어요`); if(v>0&&STP>0&&STAT[k]<STAT_CAP){STAT[k]++;STP--} if(v<0&&STAT[k]>STAT0[k]){STAT[k]--;STP++} renderStat(); return true }
  if(t.id==='stReset'){ Object.keys(STAT).forEach(k=>{STP+=STAT[k]-STAT0[k];STAT[k]=STAT0[k]}); renderStat(); return true }
  if(t.id==='stSave'){ Object.assign(STAT0,STAT); toast('스탯 분배를 확정했습니다'); renderStat(); return true }
  if(d.ivcat){ ivCat=d.ivcat; ivSel=null; renderInv(); return true }
  if(d.ivsort||'ivdir' in d){ if(d.ivsort){ ivSort=d.ivsort; ivDir=1 } else ivDir*=-1; renderInv(); if($('#bag').classList.contains('on')) renderBag(bagTab); return true }
  if(d.iv){ ivSel=d.iv; renderInv(); return true }
  if(d.equip){ const n=d.equip,sl0=ITEM[n].slot,sl=sl0==='acc'?(ACC_SL.includes(d.eqslot)?d.eqslot:ACC_SL.find(k=>!EQ[k])||'acc'):sl0; if(EQ[sl]) INV[EQ[sl]]=(INV[EQ[sl]]||0)+1; EQ[sl]=n; INV[n]--; SFX('ok'); toast(`${n} 장착`); renderChar(); return true }
  if(d.lequip){ const n=d.lequip, sl=LSLOT[n]; if(!sl||!(INV[n]>0)) return true; if(EQL[sl]) INV[EQL[sl]]=(INV[EQL[sl]]||0)+1; EQL[sl]=n; INV[n]--; SFX('ok'); toast(`${n} — 생활 장비 장착`); renderChar(); return true }
  if(d.unleq){ const n=EQL[d.unleq]; if(n){ INV[n]=(INV[n]||0)+1; EQL[d.unleq]=null; toast(`${n} 해제 — 장착해야 효과가 나요`); renderChar() } return true }
  if(d.uneq){ const n=EQ[d.uneq]; if(n){ INV[n]=(INV[n]||0)+1; EQ[d.uneq]=null; toast(`${n} 해제`); renderChar() } return true }
  if(d.useitem&&ITEM[d.useitem]?.eat){ eatFood(d.useitem); renderInv(); return true }
  if(d.eatparty){ eatParty(d.eatparty); return true }
  if(d.useitem){ const n=d.useitem; INV[n]--; ACTS.fish.exp+=15; levelCheck('fish'); toast(`${n} 사용 — ${ITEM[n].use}`); renderInv(); return true }
  if('sellmax' in d){ const i=t.parentElement.querySelector('[data-sellq]'); i.value=i.max; return true }
  if(d.sellitem){ const n=d.sellitem,p=itemOf(n).price,q=Math.floor(+t.parentElement.querySelector('[data-sellq]').value||0); if(itemOf(n).bound) return toast('이 아이템은 판매할 수 없어요'),true; if(!(q>=1)) return toast('판매할 개수를 적어 주세요'),true; if(q>INV[n]) return toast(`${INV[n]}개까지만 팔 수 있어요`),true;
    INV[n]-=q; WALLET.gold+=p*q; renderWallet(); window.HW_ev&&window.HW_ev('sell',q,{earn:p*q}); toast(`${n} ×${q} 판매 +${fmt(p*q)} 글라디`); hwKeep(renderInv); hwSaveSoon(); return true }
  if(d.dropitem){ const n=d.dropitem; ask(`${n} ${INV[n]}개를 모두 버립니다. 되돌릴 수 없습니다.`,()=>{INV[n]=0;renderInv()}); return true }
  return false;
}
document.addEventListener('click',e=>{ const t=e.target.closest('button'); if(!t||!t.closest('#char')) return; charClick(t,t.dataset) });

/* ======================= TRADE: 거래소 · 1:1 거래 · 기록 ======================= */
const TR_FEE=.05;
let trTab='market',trCat='전체',trWith=null,trState='idle',trMine={},trMyGold=0,trTheirs={},trTheirGold=0,trLockMe=false,trLockThem=false,trSellItem=null;
let MARKET=[];
let MYLIST=[],TR_LOG=[],trSeq=100;
const PARTNER_OFFER={};
const trItemCard=(n,q,extra='')=>`<div class="ph"><span>IT</span></div><b>${esc(n)}</b>${q>1?`<em>${q}</em>`:''}${extra}`;
const tradable=()=>Object.entries(INV).filter(([,v])=>v>0);
const logTr=(t)=>{TR_LOG.unshift({t,at:stamp()});};
function renderTrade(){
  $('#trTabs').innerHTML=[['market','거래소'],['direct','1:1 거래'],['log','거래 기록']].map(([k,l])=>`<button role="tab" aria-selected="${k===trTab}" data-trtab="${k}">${l}${k==='log'&&TR_LOG.length?` <span class="mono">${TR_LOG.length}</span>`:''}</button>`).join('');
  renderWallet();
  if(trTab==='market') renderMarket(); else if(trTab==='direct') renderDirect(); else renderTrLog();
}
/* ---- 거래소 ---- */
function renderMarket(){
  if(window.HW_TRADENET&&window.HW_TRADENET.on()) return window.HW_TRADENET.renderMarket();
  const cats=['전체','장비','소모품','요리','재료','도구'];
  const L=MARKET.filter(m=>trCat==='전체'||itemOf(m.item).cat===trCat);
  const own=tradable();
  if(!trSellItem||!(INV[trSellItem]>0)) trSellItem=own[0]?.[0]||null;
  $('#trPane').innerHTML=`<div class="mk-wrap"><div>
    <div class="iv-tool"><div class="seg" role="group" aria-label="분류">${cats.map(c=>`<button data-trcat="${c}" aria-pressed="${c===trCat}">${c}</button>`).join('')}</div><span class="mono grow">${L.length}건 등록됨</span></div>
    <div class="mk-list">${L.length?L.map(m=>`<div class="mk-row"><div class="mk-it">${trItemCard(m.item,m.qty)}</div>
      <div><b>${esc(m.item)}${m.qty>1?` ×${m.qty}`:''}</b><small>${itemOf(m.item).cat} · 판매자 ${esc(m.seller)}</small></div>
      <div class="mk-p"><span class="coin"></span>${fmt(m.price*m.qty)}<small>${m.qty>1?`개당 ${fmt(m.price)}`:''}</small></div>
      <button class="btn sm solid" data-mkbuy="${m.id}" ${WALLET.gold<m.price*m.qty?'disabled':''}>${WALLET.gold<m.price*m.qty?'글라디 부족':'구매'}</button></div>`).join(''):'<span class="mono">해당 분류에 등록된 물품이 없습니다</span>'}</div></div>
    <aside class="mk-sell" data-anno="판매 등록: 아이템은 등록 시 보관(에스크로)되고, 취소하면 돌아옵니다">
      <div class="eyebrow">판매 등록</div>
      ${own.length?`<label class="mono" for="mkItem">아이템</label><select id="mkItem">${own.map(([n,v])=>`<option value="${esc(n)}" ${n===trSellItem?'selected':''}>${esc(n)} (보유 ${v})</option>`).join('')}</select>
      <div class="mk-f"><div><label class="mono" for="mkQty">수량</label><input id="mkQty" type="number" min="1" max="${INV[trSellItem]||1}" value="1"></div>
      <div><label class="mono" for="mkPrice">개당 가격</label><input id="mkPrice" type="number" min="1" value="${Math.round(itemOf(trSellItem).price*1.2)}"></div></div>
      <div class="mono" id="mkCalc"></div><button class="btn solid" id="mkReg">등록하기</button>`:'<span class="mono">판매할 아이템이 없습니다</span>'}
      <div class="eyebrow" style="margin-top:10px">내 판매 목록 · ${MYLIST.length}</div>
      <p class="lg-note mono">다른 시드가 실제로 사 가는 실시간 거래소는 준비 중이에요. 지금은 등록해도 팔리지 않으니, 필요하면 취소해서 돌려받으세요.</p>
      ${MYLIST.length?MYLIST.map(m=>`<div class="mk-mine"><b>${esc(m.item)} ×${m.qty}</b><small>${fmt(m.price*m.qty)} 글라디 · 판매 대기</small><button class="btn sm ghost" data-mkcancel="${m.id}">취소</button></div>`).join(''):'<span class="mono" style="color:var(--mid)">등록한 물품이 없습니다</span>'}
    </aside></div>`;
  calcSell();
}
function calcSell(){ const q=+($('#mkQty')?.value||0),p=+($('#mkPrice')?.value||0),el=$('#mkCalc'); if(!el) return; el.textContent=`판매 시 수령: ${fmt(Math.floor(q*p*(1-TR_FEE)))} 글라디 (수수료 ${fmt(Math.ceil(q*p*TR_FEE))})` }
function marketBuy(id){
  const m=MARKET.find(x=>x.id===id); if(!m) return; const tot=m.price*m.qty;
  ask(`${m.seller}의 「${m.item} ×${m.qty}」을(를) ${fmt(tot)} 글라디에 구매합니다.`,()=>{
    if(WALLET.gold<tot) return toast('글라디가 부족합니다');
    WALLET.gold-=tot; INV[m.item]=(INV[m.item]||0)+m.qty; MARKET=MARKET.filter(x=>x!==m);
    logTr(`거래소 구매 · ${m.item} ×${m.qty} · −${fmt(tot)} 글라디 (${m.seller})`); toast('구매 완료 — 인벤토리에 추가'); renderTrade(); renderWallet();
  },'MARKET');
}
function marketRegister(){
  const n=$('#mkItem').value,q=Math.floor(+$('#mkQty').value),p=Math.floor(+$('#mkPrice').value);
  if(!(q>=1&&q<=(INV[n]||0))) return toast('수량을 확인하세요');
  if(!(p>=1)) return toast('가격을 확인하세요');
  INV[n]-=q; const m={id:++trSeq,item:n,qty:q,price:p}; MYLIST.push(m);
  toast('판매 등록 완료 — 아이템은 거래소에 보관되고, 취소하면 돌아와요'); renderTrade();
}
/* ---- 1:1 거래 ---- */
const offerHTML=(o,g,mine)=>`${Object.entries(o).map(([n,q])=>`<button class="of" ${mine?`data-trrm="${esc(n)}"`:'disabled'}>${trItemCard(n,q)}</button>`).join('')}
  ${Array.from({length:Math.max(0,8-Object.keys(o).length)},()=>'<span class="of void"></span>').join('')}`;
function trUnlock(){ if(trLockMe||trLockThem){trLockMe=false;trLockThem=false;toast('제안이 바뀌어 잠금이 풀렸습니다')} }
function renderDirect(){
  if(window.HW_TRADENET&&window.HW_TRADENET.on()) return window.HW_TRADENET.renderDirect();
  if(trState==='idle'||trState==='pending'){
    const on=PEOPLE.filter(p=>p.online);
    $('#trPane').innerHTML=`<div class="dt-pick"><div class="eyebrow">거래할 캐릭터 선택 · 접속 중 ${on.length}명</div>
      <div class="dt-people">${on.map(p=>`<button class="pr" data-trpick="${esc(p.name)}" aria-pressed="${p.name===trWith}"><div class="ph"><span>${esc(p.name.slice(0,1))}</span></div><div><b>${esc(p.name)}</b><small>${esc(p.ch)} · Lv.${p.lv}</small></div></button>`).join('')}</div>
      <div class="rl-acts"><button class="btn solid" id="trReq" ${!trWith||trState==='pending'?'disabled':''}>${trState==='pending'?`${esc(trWith)}의 응답 대기 중…`:trWith?`${esc(trWith)}에게 거래 신청`:'캐릭터를 선택하세요'}</button>
      <span class="mono" style="color:var(--mid)">다른 시드와 실시간으로 주고받는 1:1 거래는 준비 중이에요. 지금은 프로필의 「선물 보내기」를 이용해 주세요.</span></div></div>`;
    return;
  }
  const own=tradable().filter(([n,v])=>v-(trMine[n]||0)>0);
  $('#trPane').innerHTML=`<div class="dt-win">
    <div class="dt-side ${trLockMe?'locked':''}"><div class="dt-h"><b>${esc(ME)} (나)</b><span class="tag ${trLockMe?'inv':'dash'}">${trLockMe?'잠금':'편집 중'}</span></div>
      <div class="dt-offer">${offerHTML(trMine,trMyGold,true)}</div>
      <label class="dt-gold"><span class="coin"></span><input id="trGold" type="number" min="0" max="${WALLET.gold}" value="${trMyGold}" ${trLockMe?'disabled':''} aria-label="제안할 글라디"> 글라디</label></div>
    <div class="dt-mid"><svg viewBox="0 0 24 24" width="36" height="36" aria-hidden="true"><path d="M4 8H18L14 4M20 16H6L10 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="mono">${trLockMe&&trLockThem?'양쪽 잠금 완료':'잠금 대기'}</span></div>
    <div class="dt-side them ${trLockThem?'locked':''}"><div class="dt-h"><b>${esc(trWith)}</b><span class="tag ${trLockThem?'inv':'dash'}">${trLockThem?'잠금':'편집 중'}</span></div>
      <div class="dt-offer">${offerHTML(trTheirs,trTheirGold,false)}</div>
      <div class="dt-gold"><span class="coin"></span><b>${fmt(trTheirGold)}</b> 글라디</div></div>
    <div class="dt-inv"><div class="eyebrow">내 인벤토리 — 눌러서 제안에 올리기 (제안 칸을 누르면 내리기)</div>
      <div class="iv-grid">${own.map(([n,v])=>`<button class="iv" data-tradd="${esc(n)}" ${trLockMe?'disabled':''}>${trItemCard(n,v-(trMine[n]||0))}</button>`).join('')}</div></div>
    <div class="dt-acts"><button class="btn ghost" id="trCancel">거래 취소</button><button class="btn" id="trLock">${trLockMe?'잠금 해제':'잠금'}</button>
      <button class="btn solid" id="trDone" ${trLockMe&&trLockThem?'':'disabled'}>거래 확정</button></div></div>`;
  const g=$('#trGold'); if(g) g.addEventListener('change',()=>{let v=Math.max(0,Math.min(WALLET.gold,Math.floor(+g.value||0)));trMyGold=v;trUnlock();renderDirect()});
}
function trRequest(){ toast('1:1 거래는 아직 다른 시드와 연결되지 않았어요 — 지금은 프로필의 「선물 보내기」로 아이템·글라디를 보낼 수 있어요') }
function trToggleLock(){
  trLockMe=!trLockMe;
  if(trLockMe) setTimeout(()=>{ if(trState==='open'&&trLockMe){ trLockThem=true; if($('#trade').classList.contains('on')) renderDirect() } },900);
  else trLockThem=false;
  renderDirect();
}
function trComplete(){
  const give=Object.entries(trMine).map(([n,q])=>`${n} ×${q}`).concat(trMyGold?[`${fmt(trMyGold)} 글라디`]:[]).join(', ')||'없음';
  const get=Object.entries(trTheirs).map(([n,q])=>`${n} ×${q}`).concat(trTheirGold?[`${fmt(trTheirGold)} 글라디`]:[]).join(', ')||'없음';
  ask(`보내는 것: ${give}\n받는 것: ${get}\n확정하면 되돌릴 수 없습니다.`,()=>{
    for(const [n,q] of Object.entries(trMine)) if((INV[n]||0)<q) return toast('보유 수량이 바뀌어 거래할 수 없습니다');
    if(WALLET.gold<trMyGold) return toast('글라디가 부족합니다');
    Object.entries(trMine).forEach(([n,q])=>INV[n]-=q); Object.entries(trTheirs).forEach(([n,q])=>INV[n]=(INV[n]||0)+q);
    WALLET.gold+=trTheirGold-trMyGold; renderWallet();
    logTr(`1:1 거래 · ${trWith} · 보냄: ${give} / 받음: ${get}`);
    addChat({ch:'sys',w:'SYSTEM',t:`${trWith}와(과)의 거래가 완료되었습니다.`});
    const p=PEOPLE.find(x=>x.name===trWith); if(p) addAff(p,5);
    trState='idle'; trTab='log'; toast('거래 완료'); renderTrade();
  },'TRADE');
}
function renderTrLog(){
  $('#trPane').innerHTML=`<div class="tl">${TR_LOG.length?TR_LOG.map(l=>`<div class="tl-row"><span class="mono">${l.at}</span><span>${esc(l.t)}</span></div>`).join(''):'<span class="mono">아직 거래 기록이 없습니다</span>'}</div>`;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t||!t.closest('#trade')) return; const d=t.dataset;
  if(d.trtab){ trTab=d.trtab; renderTrade() }
  else if(d.trcat){ trCat=d.trcat; renderMarket() }
  else if(d.mkbuy) marketBuy(+d.mkbuy);
  else if(d.mkcancel){ const m=MYLIST.find(x=>x.id===+d.mkcancel); if(m){ MYLIST=MYLIST.filter(x=>x!==m); INV[m.item]=(INV[m.item]||0)+m.qty; toast('등록 취소 — 아이템이 돌아왔습니다'); renderMarket() } }
  else if(t.id==='mkReg') marketRegister();
  else if(d.trpick){ if(trState==='idle'){ trWith=d.trpick; renderDirect() } }
  else if(t.id==='trReq') trRequest();
  else if(d.tradd){ const n=d.tradd; if((INV[n]||0)-(trMine[n]||0)>0){ if(!trMine[n]&&Object.keys(trMine).length>=8) return toast('제안 칸은 8칸까지입니다'); trMine[n]=(trMine[n]||0)+1; trUnlock(); renderDirect() } }
  else if(d.trrm){ const n=d.trrm; if(trLockMe) return; trMine[n]--; if(trMine[n]<=0) delete trMine[n]; trUnlock(); renderDirect() }
  else if(t.id==='trLock') trToggleLock();
  else if(t.id==='trDone') trComplete();
  else if(t.id==='trCancel') ask('거래를 취소합니다. 올린 아이템은 그대로 내 인벤토리에 남습니다.',()=>{ trState='idle'; addChat({ch:'sys',w:'SYSTEM',t:`${trWith}와(과)의 거래가 취소되었습니다.`}); renderDirect() });
});
document.addEventListener('change',e=>{ if(e.target.id==='mkItem'){ trSellItem=e.target.value; renderMarket() } });
document.addEventListener('input',e=>{ if(e.target.id==='mkQty'||e.target.id==='mkPrice') calcSell() });

/* ======================= CHAT · SOCIAL (월드 · 파티 · 1:1 · 그룹 · 친구 · 활동) ======================= */
let chTab='all',unread=0,dmSel='세라',grpSel='g1';
const SEEN={};
const GROUPS=[];
let FRIENDS=new Set();
let FREQS=[];
const SENT_REQ=new Set();
const USER_POOL=[];
const ACTS_POOL=[['협동 전투 중','수호종 아르케'],['협동 전투 중','백화 갑각충 떼'],['낚시 중','호숫가'],['농사 중','동쪽 농장'],['채광 중','서쪽 폐광'],['하우징 꾸미는 중',''],['거래소 이용 중',''],['광장에서 대기 중',''],['탐사 중','북쪽 숲']];
const STATUS={};
const FEED=[];
const pushFeed=t=>{FEED.unshift({t,at:new Date()});FEED.length=Math.min(FEED.length,30)};
const threadOf=m=>m.ch==='whisper'?(m.w==='하루'?m.to:m.w):m.ch==='group'?m.g:m.ch==='sys'?'all':m.ch;
const keyOf=(tab,sub)=>tab==='whisper'?sub:tab==='group'?sub:tab;
const unreadOf=k=>CHAT.reduce((a,m,i)=>a+(threadOf(m)===k&&m.w!=='하루'&&i>(SEEN[k]??-1)?1:0),0);
const markSeen=k=>{SEEN[k]=CHAT.length-1};
const dmThreads=()=>{const s=[];for(let i=CHAT.length-1;i>=0;i--){const m=CHAT[i];if(m.ch==='whisper'){const k=threadOf(m);if(!s.includes(k))s.push(k)}}if(dmSel&&!s.includes(dmSel))s.unshift(dmSel);return s};
const lastOf=k=>{for(let i=CHAT.length-1;i>=0;i--) if(threadOf(CHAT[i])===k) return CHAT[i];return null};
const stTxt=n=>{const s=STATUS[n];if(!s) return '알 수 없음';return s.on?`${s.a[0]}${s.a[1]?' · '+s.a[1]:''}`:`오프라인 · ${s.ago}시간 전`};
function addChat(m){CHAT.push(m); if(m.w!=='하루'&&m.ch!=='sys') SFX('msg'); const open=$('#social').classList.contains('on'); if(($('#chat').classList.contains('min')||open)&&m.w!=='하루'&&!open){unread++} renderChat(); if(open) renderSocial(true)}
function msgLi(m,showTag){
  if(m.ch==='sys') return `<li class="sys">— ${esc(m.t)}</li>`;
  const tag=showTag?({party:'파티',whisper:m.w==='하루'?`→${m.to}`:'1:1',group:(GROUPS.find(g=>g.id===m.g)||{}).n}[m.ch]):'';
  return `<li class="${m.w==='하루'?'me':''}">${tag?`<span class="k">${esc(tag)}</span>`:''}<b ${m.uid&&m.w!=='하루'?`data-plprof="${esc(m.uid)}" class="hw-chat-who"`:''}>${m.w==='하루'?hwTitleTag():(m.title?`<span class="hw-title">${esc(m.title)}</span>`:'')}${esc(m.w==='하루'?ME:m.w)}</b>${esc(m.t)}</li>`;
}
function listFor(tab){ if(tab==='all') return CHAT.filter(m=>m.ch==='all'||m.ch==='sys'); if(tab==='party') return CHAT.filter(m=>m.ch==='party');
  if(tab==='whisper') return CHAT.filter(m=>m.ch==='whisper'&&threadOf(m)===dmSel); return CHAT.filter(m=>m.ch==='group'&&m.g===grpSel) }
function renderChat(){
  if(window.HW_CHATNET&&window.HW_CHATNET.on()) return window.HW_CHATNET.renderDock();
  const CT=[['all','월드'],['party','파티'],['whisper','1:1'],['group','그룹']];
  $('#chTabs').innerHTML=CT.map(([k,l])=>`<button role="tab" aria-selected="${k===chTab}" data-ch="${k}">${l}</button>`).join('');
  $('#chTarget').innerHTML=chTab==='whisper'?`<select id="chDm" aria-label="1:1 상대">${dmThreads().map(n=>`<option ${n===dmSel?'selected':''}>${esc(n)}</option>`).join('')}</select>`
    :chTab==='group'?`<select id="chGrp" aria-label="그룹">${GROUPS.map(g=>`<option value="${g.id}" ${g.id===grpSel?'selected':''}>${esc(g.n)}</option>`).join('')}</select>`:'';
  $('#chTarget').hidden=!(chTab==='whisper'||chTab==='group');
  $('#chLog').innerHTML=listFor(chTab).slice(-60).map(m=>msgLi(m,false)).join('');
  const last=CHAT[CHAT.length-1]; $('#chPeek').textContent=last?`${last.w}: ${last.t}`:'';
  $('#chBadge').textContent=unread; $('#chBadge').classList.toggle('on',unread>0);
  $('#chInput').placeholder=chTab==='whisper'?`${dmSel}에게 1:1 메시지`:chTab==='group'?`${(GROUPS.find(g=>g.id===grpSel)||{}).n}에 메시지`:chTab==='party'?'파티에 메시지':'월드 채팅 (Enter 전송)';
  const log=$('#chLog'); log.scrollTop=log.scrollHeight;
}
function setChat(openIt){
  const c=$('#chat'); c.classList.toggle('min',!openIt);
  $('#chTog').textContent=openIt?'▼':'▲'; $('#chTog').setAttribute('aria-label',openIt?'채팅 접기':'채팅 펼치기');
  if(openIt){unread=0;$('#chInput').focus({preventScroll:true})}
  renderChat();
}
function sendMsg(tab,text){
  window.HW_ev&&window.HW_ev('chat',1);
  if(window.HW_CHATNET&&window.HW_CHATNET.on()){ window.HW_CHATNET.send(text); return }   /* 서버로 보내면 실시간으로 돌아와 표시됨 */
  const m={ch:tab,w:'하루',t:text}; if(tab==='whisper') m.to=dmSel; if(tab==='group') m.g=grpSel;
  addChat(m); markSeen(keyOf(tab,tab==='whisper'?dmSel:grpSel));
}
$('#chForm').addEventListener('submit',e=>{ e.preventDefault(); const v=$('#chInput').value.trim(); if(!v) return; sendMsg(chTab,v); $('#chInput').value=''; });
$('#chat').addEventListener('click',e=>{
  if(e.target.closest('#chFull')){ scTab=chTab; go('social'); return }
  const tb=e.target.closest('[data-ch]'); if(tb){ chTab=tb.dataset.ch; if(chTab==='all'||chTab==='party'){} setChat(true); return }
  if(e.target.closest('#chTarget')) return;
  if(e.target.closest('#chTog')){ setChat($('#chat').classList.contains('min')); return }
  if($('#chat').classList.contains('min')) setChat(true);
});
$('#chat').addEventListener('change',e=>{ if(e.target.id==='chDm'){dmSel=e.target.value;renderChat()} if(e.target.id==='chGrp'){grpSel=e.target.value;renderChat()} });

/* ---- 소셜 화면 ---- */
let scTab='all',frTab='friends',frQuery='';
function openDM(n){ dmSel=n; scTab='whisper'; chTab='whisper'; if($('#social').classList.contains('on')) renderSocial(); else go('social') }
function renderSocial(keepInput){
  if(window.HW_CHATNET&&window.HW_CHATNET.on()){ window.HW_CHATNET.renderSocial(); renderFriends(); return }
  const k=keyOf(scTab,scTab==='whisper'?dmSel:grpSel); markSeen(k);
  const nav=(id,l,sub,cnt,on)=>`<button class="sc-nav ${on?'on':''}" ${id}><b>${l}</b>${sub?`<small>${sub}</small>`:''}${cnt?`<em>${cnt}</em>`:''}</button>`;
  $('#scNav').innerHTML=`<div class="sc-sec">채널</div>${nav('data-sctab="all"','월드',`접속 <span data-onlinen>${fmt((window.HW&&window.HW.onlineN)?window.HW.onlineN():1)}</span>명`,unreadOf('all'),scTab==='all')}${nav('data-sctab="party"','파티',`${party.filter(Boolean).length} / 4`,unreadOf('party'),scTab==='party')}<div class="sc-sec">1:1 대화 <button class="sc-plus" data-scnewdm aria-label="새 1:1 대화">+</button></div>${dmThreads().filter(Boolean).map(n=>{const l=lastOf(n);return nav(`data-scdm="${esc(n)}"`,esc(n),l?esc(l.t.slice(0,18)):'새 대화',unreadOf(n),scTab==='whisper'&&dmSel===n)}).join('')}<div class="sc-sec">그룹 <button class="sc-plus" data-open="grpNew" aria-label="그룹 만들기">+</button></div>${GROUPS.map(g=>{const l=lastOf(g.id);return nav(`data-scgrp="${g.id}"`,`# ${esc(g.n)}`,`${g.members.length+1}명`,unreadOf(g.id),scTab==='group'&&grpSel===g.id)}).join('')}`;
  const g=GROUPS.find(x=>x.id===grpSel);
  const title=scTab==='all'?['월드 채팅','서버 KR-01 전체']:scTab==='party'?['파티 채팅',party.filter(Boolean).map(p=>p.name).join(', ')]:scTab==='whisper'?[dmSel,stTxt(dmSel)]:[g?'# '+g.n:'그룹',g?['하루 (나)',...g.members].join(', '):''];
  $('#scHead').innerHTML=`<div><b>${esc(title[0])}</b><small>${esc(title[1])}</small></div>${scTab==='whisper'?`<div class="sc-hacts">${FRIENDS.has(dmSel)?'':`<button class="btn sm" data-fradd="${esc(dmSel)}">친구 추가</button>`}<button class="btn sm ghost" data-go="trade" data-trwith="${esc(dmSel)}">거래 신청</button></div>`:scTab==='group'?`<div class="sc-hacts"><button class="btn sm ghost" data-scgrpinv>친구 초대</button><button class="btn sm ghost" data-scgrpleave>나가기</button></div>`:''}`;
  $('#scLog').innerHTML=listFor(scTab).slice(-120).map(m=>msgLi(m,false)).join('')||'<li class="sys">— 아직 메시지가 없습니다. 첫 인사를 건네 보세요.</li>';
  $('#scLog').scrollTop=$('#scLog').scrollHeight;
  if(!keepInput) $('#scInput').placeholder=`${title[0]}에 메시지 보내기`;
  renderFriends();
}
function renderFriends(){
  if(window.HW_FRIENDS&&window.HW_FRIENDS.online()) return window.HW_FRIENDS.social();
  const fl=[...FRIENDS].sort((a,b)=>(STATUS[b]?.on?1:0)-(STATUS[a]?.on?1:0));
  const onN=fl.filter(n=>STATUS[n]?.on).length;
  $('#frTabs').innerHTML=[['friends',`친구 ${onN}/${fl.length}`],['reqs',`요청 ${FREQS.length}`],['feed','활동']].map(([k,l])=>`<button role="tab" aria-selected="${k===frTab}" data-frtab="${k}">${l}</button>`).join('');
  let h='';
  if(frTab==='friends'){
    const PP=window.HW_PEOPLE, found=frQuery?(PP?PP.find(frQuery):USER_POOL.filter(n=>n.includes(frQuery)&&!FRIENDS.has(n))):[];
    h=`<form class="fr-search" id="frForm"><input id="frQ" value="${esc(frQuery)}" placeholder="닉네임으로 시드 찾기" aria-label="시드 검색"><button class="btn sm">검색</button></form>
      ${frQuery?`<div class="fr-res">${PP?(PP.loading()?'<span class="mono">찾는 중…</span>':found.length?found.map(p=>`<div class="fr"><i class="dot ${p.on?'on':''}"></i><div><b>${p.title?`<span class="hw-title">${esc(p.title)}</span>`:''}${esc(p.nick||'이름 없는 시드')}</b><small>${p.on?'접속 중':'최근 접속 '+esc(PP.ago(p.updated_at))}</small></div><button class="btn sm solid" data-plprof="${esc(p.user_id)}">프로필</button></div>`).join(''):`<span class="mono">${PP.online()?'검색 결과가 없습니다':'로그인하면 다른 시드를 찾을 수 있어요'}</span>`):(found.length?found.map(n=>`<div class="fr"><i class="dot ${STATUS[n]?.on?'on':''}"></i><div><b>${esc(n)}</b><small>${stTxt(n)}</small></div><button class="btn sm solid" data-fradd="${esc(n)}" ${SENT_REQ.has(n)?'disabled':''}>${SENT_REQ.has(n)?'신청됨':'친구 신청'}</button></div>`).join(''):'<span class="mono">검색 결과가 없습니다</span>')}</div>`:''}
      ${fl.map(n=>`<div class="fr ${STATUS[n]?.on?'':'off'}"><i class="dot ${STATUS[n]?.on?'on':''}"></i><div><b>${esc(n)}</b><small>${stTxt(n)}</small></div>
        <div class="fr-acts"><button class="btn sm" data-scdm="${esc(n)}" title="1:1 대화">1:1</button><button class="btn sm ghost" data-frmore="${esc(n)}" aria-label="${esc(n)} 더보기">⋯</button></div></div>`).join('')}`;
  }else if(frTab==='reqs'){
    h=FREQS.length?FREQS.map(n=>`<div class="fr"><i class="dot ${STATUS[n]?.on?'on':''}"></i><div><b>${esc(n)}</b><small>친구 신청 · ${stTxt(n)}</small></div><div class="fr-acts"><button class="btn sm solid" data-frok="${esc(n)}">수락</button><button class="btn sm ghost" data-frno="${esc(n)}">거절</button></div></div>`).join(''):'<span class="mono">받은 친구 신청이 없습니다</span>';
    if(SENT_REQ.size) h+=`<div class="sc-sec">보낸 신청</div>`+[...SENT_REQ].map(n=>`<div class="fr"><i class="dot"></i><div><b>${esc(n)}</b><small>응답 대기 중</small></div></div>`).join('');
  }else{
    h=`<div class="feed">${FEED.map(f=>`<div class="fd"><span class="mono">${pad(f.at.getHours())}:${pad(f.at.getMinutes())}</span><span>${esc(f.t)}</span></div>`).join('')}</div>`;
  }
  $('#frBody').innerHTML=h;
}
function addFriendReq(n){
  if(FRIENDS.has(n)||SENT_REQ.has(n)) return; SENT_REQ.add(n); toast(`${n}에게 친구 신청을 보냈습니다`); renderSocial(true);
  setTimeout(()=>{ SENT_REQ.delete(n); FRIENDS.add(n); addChat({ch:'sys',w:'SYSTEM',t:`${n}님과 친구가 되었습니다.`}); pushFeed(`${n}님과 친구가 되었습니다`); toast(`${n}이(가) 친구 신청을 수락했습니다`); if($('#social').classList.contains('on')) renderSocial(true) },1800);
}
/* 활동 현황 시뮬레이션: 20초마다 몇 명의 상태가 바뀜 */
setInterval(()=>{
  if(!USER_POOL.length) return; const n=pick(USER_POOL), s=STATUS[n]; if(!s) return;
  if(s.on&&Math.random()<.2){ STATUS[n]={on:false,ago:0}; pushFeed(`${n}님이 접속을 종료했습니다`) }
  else{ const a=pick(ACTS_POOL); STATUS[n]={on:true,a}; pushFeed(`${n}님이 ${a[0].replace(' 중','')}을(를) 시작했습니다${a[1]?' · '+a[1]:''}`) }
  if($('#social').classList.contains('on')) renderFriends();
},20000);
document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t||!t.closest('#social,#grpNew')) return; const d=t.dataset;
  if(d.sctab){ scTab=d.sctab; renderSocial() }
  else if(d.scdm!==undefined&&d.scdm){ openDM(d.scdm) }
  else if(d.scgrp){ scTab='group'; grpSel=d.scgrp; renderSocial() }
  else if('scnewdm' in d){ frTab='friends'; toast('친구 목록에서 1:1 버튼을 누르거나 이름을 검색하세요'); $('#frQ')?.focus() }
  else if(d.frtab){ frTab=d.frtab; renderFriends() }
  else if(d.fradd){ addFriendReq(d.fradd) }
  else if(d.frok){ FREQS=FREQS.filter(x=>x!==d.frok); FRIENDS.add(d.frok); pushFeed(`${d.frok}님과 친구가 되었습니다`); toast(`${d.frok}님과 친구가 되었습니다`); renderSocial(true) }
  else if(d.frno){ FREQS=FREQS.filter(x=>x!==d.frno); toast('친구 신청을 거절했습니다'); renderFriends() }
  else if(d.frmore){ const n=d.frmore; ask(`${n}님을 친구 목록에서 삭제합니다.`,()=>{FRIENDS.delete(n);toast('친구를 삭제했습니다');renderSocial(true)},'FRIEND') }
  else if('scgrpleave' in d){ const g=GROUPS.find(x=>x.id===grpSel); if(g) ask(`「${g.n}」 그룹에서 나갑니다.`,()=>{GROUPS.splice(GROUPS.indexOf(g),1);grpSel=GROUPS[0]?.id||'';scTab=GROUPS.length?'group':'all';renderSocial()}) }
  else if('scgrpinv' in d){ const g=GROUPS.find(x=>x.id===grpSel); const cand=[...FRIENDS].filter(n=>!g.members.includes(n)); if(!cand.length) return toast('초대할 친구가 없습니다'); const n=cand[0]; g.members.push(n); addChat({ch:'group',g:g.id,w:n,t:'초대 고마워요! 반가워요~'}); toast(`${n}을(를) 그룹에 초대했습니다`); renderSocial() }
  else if(t.id==='grpMake'&&window.HW_CHATNET&&window.HW_CHATNET.on()){ window.HW_CHATNET.makeGroup() }
  else if(t.id==='grpMake'){ const nm=$('#grpName').value.trim()||'새 그룹', mem=[...document.querySelectorAll('#grpPick input:checked')].map(x=>x.value); if(!mem.length) return toast('친구를 한 명 이상 선택하세요');
    const g={id:'g'+Date.now(),n:nm,members:mem}; GROUPS.push(g); grpSel=g.id; scTab='group'; close(); addChat({ch:'group',g:g.id,w:mem[0],t:`「${nm}」 그룹 좋아요!`}); toast(`「${nm}」 그룹을 만들었습니다`); renderSocial() }
});
document.addEventListener('submit',e=>{
  if(e.target.id==='scForm'){ e.preventDefault(); const v=$('#scInput').value.trim(); if(!v) return; sendMsg(scTab,v); $('#scInput').value=''; renderSocial(true) }
  if(e.target.id==='frForm'){ e.preventDefault(); frQuery=$('#frQ').value.trim(); renderFriends() }
});
function renderGrpNew(){ if(window.HW_CHATNET&&window.HW_CHATNET.on()) return window.HW_CHATNET.grpForm(); $('#grpPick').innerHTML=[...FRIENDS].map(n=>`<label class="gp"><input type="checkbox" value="${esc(n)}"> <i class="dot ${STATUS[n]?.on?'on':''}"></i>${esc(n)} <small>${stTxt(n)}</small></label>`).join(''); $('#grpName').value='' }

/* ======================= SHOP ======================= */
const WALLET={gold:12480};
const CUR={gold:['글라디','']};
const SHOP=[
  {n:'원목 소파',cat:'가구',furn:'소파',cost:1200,cur:'gold'},
  {n:'싱글 침대',cat:'가구',furn:'침대',cost:1500,cur:'gold'},
  {n:'스탠드 조명',cat:'가구',furn:'조명',cost:450,cur:'gold'},
  {n:'작은 화분',cat:'가구',furn:'화분',cost:300,cur:'gold'},
  {n:'패턴 러그',cat:'가구',furn:'러그',cost:800,cur:'gold'},
  {n:'원목 책장',cat:'가구',furn:'책장',cost:900,cur:'gold'},
  {n:'원목 식탁',cat:'가구',furn:'식탁',cost:1100,cur:'gold'},
  {n:'벽돌 벽난로',cat:'가구',furn:'벽난로',cost:2200,cur:'gold'},
  {n:'원목 옷장',cat:'가구',furn:'옷장',cost:950,cur:'gold'},
  {n:'업라이트 피아노',cat:'가구',furn:'피아노',cost:3200,cur:'gold'},
  {n:'브라운관 TV',cat:'가구',furn:'TV',cost:1800,cur:'gold'},
  {n:'금붕어 어항',cat:'가구',furn:'어항',cost:700,cur:'gold'},
  {n:'괘종시계',cat:'가구',furn:'괘종시계',cost:1300,cur:'gold'},
  {n:'고양이 침대',cat:'가구',furn:'고양이 침대',cost:600,cur:'gold'},
  {n:'정원 벤치',cat:'가구',furn:'벤치',cost:650,cur:'gold'},
  {n:'꽃 화단',cat:'가구',furn:'화단',cost:500,cur:'gold'},
  {n:'돌 우물',cat:'가구',furn:'우물',cost:2600,cur:'gold'},
  {n:'사과나무',cat:'가구',furn:'나무',cost:1500,cur:'gold'},
  {n:'감자 씨앗 ×5',cat:'재료',item:'감자 씨앗',qty:5,cost:100,cur:'gold'},
  {n:'목재 ×3',cat:'재료',item:'목재',qty:3,cost:240,cur:'gold'},
  {n:'철광석 ×2',cat:'재료',item:'철광석',qty:2,cost:400,cur:'gold',limit:5},
  {n:'미끼 묶음',cat:'소모품',item:'미끼 묶음',qty:1,cost:150,cur:'gold'},
  {n:'응급 수액',cat:'소모품',item:'응급 수액',qty:1,cost:200,cur:'gold',limit:10},
  {n:'하우징 스타터 패키지',cat:'패키지',bundle:{furn:{'의자':2,'조명':1,'화분':2},item:{'목재':10}},cost:2400,cur:'gold',limit:1},
  {n:'협동 전투 지원 패키지',cat:'패키지',bundle:{item:{'응급 수액':5,'철광석':6}},cost:1600,cur:'gold',limit:1}
].map(p=>({...p,bought:0}));
const SELL={'감자':30,'당근':35,'붕어':60,'송어':90,'철광석':80,'구리광석':60,'목재':20,'지도 조각':150,'미끼 묶음':40,
  '밀':35,'토마토':50,'양배추':60,'옥수수':65,'호박':90,'딸기':120,'수박':200,'은어':110,'메기':150,'연어':200,'황금잉어':900,'석탄':40,'은광석':140,'금광석':240,'약초':45,'버섯':55,'고대 파편':220,'별가루':300,
  '감자 씨앗':20,'당근 씨앗':25,'밀 씨앗':30,'토마토 씨앗':40,'양배추 씨앗':45,'옥수수 씨앗':50,'호박 씨앗':70,'딸기 씨앗':90,'수박 씨앗':140};
Object.assign(SELL,{'유리피라미':20,'이끼붕어':28,'백화송사리':45,'안개빙어':55,'녹청뱀장어':85,'노을쏘가리':100,'수정게':115,'냉각수 잉어':160,'별비늘농어':210,'심연아귀':280,'오르비스 철갑상어':400,'무지개 정령어':800,'약혼 반지':500});
const SH_CATS=['추천','가구','인테리어','재료','소모품','패키지','판매'];
let DEAL_I=4, DEAL_OFF=.3; // 오늘의 특가: 패턴 러그 30% 할인
let shCat='추천',buyI=0,buyQ=1;
const priceOf=i=>Math.round(SHOP[i].cost*(i===DEAL_I?1-DEAL_OFF:1));
const fmt=n=>n.toLocaleString('ko-KR');
let goldPrev=null;
function renderWallet(){ if(goldPrev!=null&&WALLET.gold!==goldPrev) SFX(WALLET.gold>goldPrev?'coin':'spend'); goldPrev=WALLET.gold; $$('[data-gold]').forEach(e=>e.textContent=fmt(WALLET.gold))}
function left(p){return p.limit?p.limit-p.bought:Infinity}
function renderShop(){
  if(!SH_CATS.includes(shCat)) shCat=SH_CATS[0]||'';
  $('#shCats').innerHTML=SH_CATS.map(c=>{const n=c==='추천'?SHOP.filter(p=>p.rec).length:c==='판매'?Object.keys(SELL).filter(k=>INV[k]>0).length:SHOP.filter(p=>p.cat===c).length;
    return `<button role="tab" aria-selected="${c===shCat}" data-shcat="${c}">${c}<span>${pad(n)}</span></button>`}).join('');
  const d=SHOP[DEAL_I]; $('#deal').style.display=d?'':'none'; if(d){ const ms=new Date(); ms.setHours(24,0,0,0); const r=Math.max(0,ms-Date.now());
  $('#deal').innerHTML=`<div><div class="eyebrow">TODAY'S DEAL · −${DEAL_OFF*100}%</div><h3 data-hwbind="shop.items.${DEAL_I}.n">${esc(d.n)}</h3><span class="coin ${CUR[d.cur][1]}"></span><b class="mono">${fmt(priceOf(DEAL_I))}</b> <s>${fmt(d.cost)}</s></div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px;z-index:1"><div class="tm" id="dealTm">${pad(Math.floor(r/36e5))}:${pad(Math.floor(r/6e4)%60)}:${pad(Math.floor(r/1e3)%60)}<small>남은 시간</small></div><button class="btn sm solid" data-buy="${DEAL_I}">바로 구매</button></div>`; }
  $('#shTitle').textContent=shCat==='판매'?'판매 — 재료를 글라디로 바꿉니다':shCat;
  if(shCat==='판매'){
    const rows=Object.entries(SELL).filter(([k])=>INV[k]>0);
    $('#shCount').textContent=`${rows.length}종`;
    $('#shGrid').className='';
    $('#shGrid').innerHTML=rows.length?rows.map(([k,v])=>`<div class="sell"><div class="ph"><span>IT</span></div><div>${k}<small>보유 ${INV[k]} · 개당 ${v} 글라디</small></div>
      <div class="sell-q"><input type="number" min="1" max="${INV[k]}" value="1" inputmode="numeric" aria-label="${k} 판매 개수" data-sellq="${v}"><button class="btn sm" data-sell="${k}" data-all="0">판매</button></div><button class="btn sm ghost" data-sell="${k}" data-all="1">전부 (${fmt(INV[k]*v)})</button></div>`).join(''):'<span class="mono">판매할 재료가 없습니다</span>';
    return;
  }
  const list=SHOP.map((p,i)=>[p,i]).filter(([p,i])=>shCat==='추천'?p.rec:p.cat===shCat);
  $('#shCount').textContent=`${list.length}개 상품`;
  $('#shGrid').className='sh-grid';
  $('#shGrid').innerHTML=list.map(([p,i])=>{const L=left(p);return `<button class="pd ${L<=0?'soldout':''}" data-buy="${i}" ${L<=0?'disabled':''}>
    ${i===DEAL_I?'<span class="tag inv badge2">특가</span>':p.cat==='패키지'?'<span class="tag badge2">패키지</span>':''}
    <div class="ph" data-hwimgbind="shop.items.${i}.img"${p.img?` data-hwimg="${esc(p.img)}"`:''}><span>${p.furn?'FURN:'+p.furn:p.wall?'WALL:'+p.wall:p.floor?'FLOOR:'+p.floor:esc(p.cat.toUpperCase())}</span></div><b data-hwbind="shop.items.${i}.n">${esc(p.n)}</b>
    <div class="price"><span><span class="coin ${CUR[p.cur][1]}"></span>${fmt(priceOf(i))}</span><small>${p.limit?`한정 ${p.bought}/${p.limit}`:p.furn?'가구':''}</small></div></button>`}).join('');
}
function renderBuy(){
  const p=SHOP[buyI], price=priceOf(buyI), tot=price*buyQ, bal=WALLET[p.cur]-tot, L=left(p);
  $('#byH').textContent=p.n; $('#bySub').textContent=`SHOP / ${p.cat}`;
  const gets=p.bundle?[...Object.entries(p.bundle.furn||{}).map(([k,v])=>`가구 ${k} ×${v}`),...Object.entries(p.bundle.item||{}).map(([k,v])=>`${k} ×${v}`)]:[p.furn?`가구 ${p.furn} ×1 → 하우징 보관함`:p.wall||p.floor?`${p.wall?'벽지':'바닥'} 1종 → 하우징 인테리어에서 적용`:`${p.item} ×${p.qty} → 가방`];
  $('#byBody').innerHTML=`<div class="ph" style="height:120px"${p.img?` data-hwimg="${esc(p.img)}"`:''}><span>${p.furn?'FURN:'+p.furn:p.wall?'WALL:'+p.wall:p.floor?'FLOOR:'+p.floor:p.cat.toUpperCase()}</span></div>
    <div class="eyebrow" style="margin:12px 0 6px">구성</div><div class="mats">${gets.map(g=>`<span class="tag">${g}</span>`).join('')}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><span>수량</span>
      <div class="qty"><button data-q="-1" aria-label="수량 감소">−</button><output>${buyQ}</output><button data-q="1" aria-label="수량 증가">+</button></div></div>
    <dl class="sum"><dt>단가</dt><dd>${fmt(price)} ${CUR[p.cur][0]}</dd><dt>합계</dt><dd>${fmt(tot)} ${CUR[p.cur][0]}</dd>
      <dt>구매 후 잔액</dt><dd class="${bal<0?'neg':''}">${fmt(bal)} ${CUR[p.cur][0]}</dd>${p.limit?`<dt>남은 구매 횟수</dt><dd>${L}</dd>`:''}</dl>`;
  $('#byOk').disabled=bal<0||buyQ>L;
  $('#byOk').textContent=bal<0?`${CUR[p.cur][0]} 부족`:'구매';
}
function doBuy(){
  const p=SHOP[buyI], tot=priceOf(buyI)*buyQ; if(WALLET[p.cur]<tot||buyQ>left(p)) return;
  if(p.item&&/ 씨앗$/.test(p.item)&&window.HW_PX&&!window.HW_PX.seedKnown(p.item.replace(/ 씨앗$/,''))) return toast('탐사에서 이 씨앗을 발견하면 살 수 있어요');
  WALLET[p.cur]-=tot; p.bought+=buyQ; window.HW_ev&&window.HW_ev('buy',buyQ,{spent:tot});
  for(let k=0;k<buyQ;k++){
    if(p.furn&&FURN[p.furn]) FURN[p.furn].n++;
    if(p.wall) OWN_WALL.add(p.wall); if(p.floor) OWN_FLOOR.add(p.floor);
    if(p.item){ INV[p.item]=(INV[p.item]||0)+p.qty; const sl=LSLOT[p.item]; if(sl&&!EQL[sl]){ EQL[sl]=p.item; INV[p.item]--; setTimeout(()=>toast(`${p.item} — 생활 장비 칸에 자동 장착했어요`),600) } }
    if(p.bundle){ Object.entries(p.bundle.furn||{}).forEach(([f,v])=>FURN[f].n+=v); Object.entries(p.bundle.item||{}).forEach(([f,v])=>INV[f]=(INV[f]||0)+v) }
  }
  close(); toast(`${p.n} ×${buyQ} 구매 완료${p.furn||p.bundle?.furn?' — 하우징 보관함에 추가됨':''}`);
  renderWallet(); renderShop(); refreshInvViews();
}
setInterval(()=>{const el=$('#dealTm'); if(!el||!$('#shop').classList.contains('on')) return; const ms=new Date(); ms.setHours(24,0,0,0); const r=Math.max(0,ms-Date.now());
  el.firstChild.textContent=`${pad(Math.floor(r/36e5))}:${pad(Math.floor(r/6e4)%60)}:${pad(Math.floor(r/1e3)%60)}`},1000);

/* ======================= RELATIONSHIP ======================= */
const REL_TYPES=[['친구',1],['단짝',3],['연인',5],['가족',5]]; // [관계, 필요 친밀도 Lv]
const COHAB_OK=['단짝','연인','가족'];
const PEOPLE=[];
let REQS=[];
let relSel=0;
function renderRel(){
  if(window.HW_FRIENDS&&window.HW_FRIENDS.renderRel&&window.HW_FRIENDS.renderRel()) return;
  $('#rqCount').textContent=REQS.length;
  $('#rqList').innerHTML=REQS.length?REQS.map((r,i)=>`<div class="rq"><div><b>${esc(r.name)}</b><br><span class="mono">${esc(r.ch)} · 「${r.type}」 신청</span></div>
    <div class="acts"><button class="btn sm solid" data-rq="ok" data-i="${i}">수락</button><button class="btn sm ghost" data-rq="no" data-i="${i}">거절</button></div></div>`).join('')
    :'<span class="mono" style="color:var(--mid)">받은 신청이 없습니다</span>';
  $('#prCount').textContent=PEOPLE.length;
  $('#prList').innerHTML=PEOPLE.map((p,i)=>`<button class="pr" aria-pressed="${i===relSel}" data-person="${i}"><div class="ph"><span>${esc(p.name.slice(0,1))}</span></div>
    <div><b><span class="on ${p.online?'':'off'}"></span>${esc(p.name)} <span class="tag ${p.type?'inv':'dash'}">${p.type||'관계 없음'} · ♡${p.alv}</span></b><small>${esc(p.ch)} · Lv.${p.lv}${residents.some(r=>r.name===p.name&&!r.pending)?' · 동거 중':''}</small></div></button>`).join('');
  if(!PEOPLE[relSel]) relSel=0; const p=PEOPLE[relSel];
  if(!p){ $('#prList').innerHTML='<span class="mono" style="color:var(--mid)">아직 관계를 맺은 캐릭터가 없습니다</span>'; $('#rlDet').innerHTML='<div class="hw-empty"><b>아직 함께하는 캐릭터가 없어요</b><span>소셜에서 친구를 추가하고 함께 플레이하면 이곳에 관계가 표시됩니다.</span></div>'; return }
  const living=residents.some(r=>r.name===p.name), pend=p.pending;
  $('#rlDet').innerHTML=`<div><div class="portrait ph"><span>CHARACTER<br>${esc(p.name)}</span></div></div>
    <div style="display:flex;flex-direction:column;gap:16px">
      <div><div class="eyebrow">${p.online?'● ONLINE':'○ OFFLINE'} · ${esc(p.ch)}</div><h2>${esc(p.name)}</h2></div>
      <div><div class="room-cap"><span>친밀도 Lv.${p.alv} · 현재 관계 「${p.type||'없음'}」${living?' · 동거 중':''}</span><span>${p.aff} / 100</span></div><div class="meter"><i style="width:${p.aff}%"></i></div></div>
      <div class="stats"><div><b>${p.raids}</b>함께한 협동 전투</div><div><b>${p.gifts}</b>주고받은 선물</div><div><b>${p.alv}</b>친밀도 레벨</div></div>
      <div data-anno="관계 신청: 친밀도 레벨 조건 충족 시 선택 가능. 상대가 수락해야 성립(연인은 1명만)">
        <div class="eyebrow" style="margin-bottom:6px">관계 신청 · 변경 ${pend?`— 「${pend}」 응답 대기 중…`:''}</div>
        <div class="rl-types">${REL_TYPES.map(([t,need])=>`<button data-reltype="${t}" aria-pressed="${p.type===t}" ${p.alv<need||pend?'disabled':''}>${t}${p.alv<need?` · ♡${need}`:''}</button>`).join('')}</div>
      </div>
      <div class="rl-acts">
        <button class="btn solid" data-open="gift">선물하기</button>
        <button class="btn" data-whisper="${esc(p.name)}">귓속말</button>
        <button class="btn" id="relCohab" ${COHAB_OK.includes(p.type)&&!living?'':'disabled'}>${living?'동거 중':'동거 초대'}</button>
        <button class="btn" data-go="trade" data-trwith="${esc(p.name)}" ${p.online?'':'disabled title="오프라인"'}>거래 신청</button>
        <button class="btn ghost" id="relCut" ${p.type?'':'disabled'}>관계 해제</button>
      </div>
      <span class="mono" style="color:var(--mid)">상대의 응답은 서버 없이 화면 안에서 시뮬레이션됩니다.</span>
    </div>`;
}
function requestRel(t){
  const p=PEOPLE[relSel]; if(p.type===t||p.pending) return;
  if(t==='연인'&&PEOPLE.some(x=>x.type==='연인'&&x!==p)) return toast('연인 관계는 한 명과만 맺을 수 있습니다');
  p.pending=t; addChat({ch:'sys',w:'SYSTEM',t:`${p.name}에게 「${t}」 관계를 신청했습니다.`}); renderRel();
  setTimeout(()=>{ p.pending=null; p.type=t; addChat({ch:'whisper',w:p.name,t:`「${t}」 신청 수락했어요!`}); toast(`${p.name}와(과) 「${t}」 관계가 되었습니다`); if($('#rel').classList.contains('on')) renderRel() },1600);
}
function addAff(p,n){ p.aff+=n; while(p.aff>=100){p.aff-=100;p.alv++;toast(`${p.name} 친밀도 Lv.${p.alv}!`)} }
function renderGift(){
  const p=PEOPLE[relSel]; $('#gfSub').textContent=`GIFT → ${p.name}`;
  const items=Object.entries(INV).filter(([,v])=>v>0);
  $('#gfList').innerHTML=items.length?items.map(([k,v])=>`<button class="it" data-gift="${esc(k)}"><div class="ph"><span>IT</span></div><em>${v}</em>${esc(k)}</button>`).join(''):'<span class="mono">선물할 아이템이 없습니다</span>';
}

/* ======================= HOUSING (도트 스타일 · 다중 주택) ======================= */
const HOUSES=[
 {id:'cabin',n:'숲속 오두막',area:'북쪽 숲 3번지',price:3000,w:8,h:6,rooms:['거실','침실'],look:{wall:'#a8703f',roof:'#3f6e3a',w:40},d:'숲 가장자리의 아담한 통나무 오두막.'},
 {id:'town',n:'마을 주택',area:'마을 언덕 12번지',price:8000,w:10,h:7,rooms:['거실','침실','작업실','마당'],look:{wall:'#f2e3c2',roof:'#2f55c8',w:48},d:'광장과 가까운 2층 벽돌 주택.'},
 {id:'lake',n:'호숫가 별장',area:'호숫가 1번지',price:15000,w:12,h:7,rooms:['거실','침실','테라스'],look:{wall:'#ffffff',roof:'#2b8a8a',w:52,water:true},d:'호수가 내려다보이는 하얀 별장.'},
 {id:'manor',n:'언덕 저택',area:'서쪽 언덕 7번지',price:30000,w:12,h:8,rooms:['홀','침실','서재','작업실','정원'],look:{wall:'#e8d6b8',roof:'#a8352f',w:60,tower:true},d:'넓은 정원과 서재가 딸린 저택.'}
];
const OWNED=new Set(['town']); let curHouse='town',mainHouse='town';
const FURN={'식탁':{w:2,h:2,n:1},'벽난로':{w:2,h:1,n:0},'옷장':{w:2,h:1,n:1},'피아노':{w:2,h:1,n:0},'TV':{w:2,h:1,n:0},'어항':{w:1,h:1,n:0},'괘종시계':{w:1,h:1,n:1},'고양이 침대':{w:1,h:1,n:1},'벤치':{w:2,h:1,n:1},'화단':{w:2,h:1,n:1},'우물':{w:2,h:2,n:0},'나무':{w:2,h:2,n:1},'소파':{w:3,h:1,n:1},'침대':{w:2,h:3,n:1},'책상':{w:2,h:1,n:1},'의자':{w:1,h:1,n:2},'책장':{w:2,h:1,n:1},'러그':{w:3,h:2,n:1,floor:true},'조명':{w:1,h:1,n:2},'화분':{w:1,h:1,n:3}};
const LAYOUTS={town:{'거실':[{f:'러그',x:3,y:2,w:3,h:2},{f:'소파',x:3,y:0,w:3,h:1},{f:'화분',x:9,y:0,w:1,h:1},{f:'조명',x:2,y:0,w:1,h:1}],'침실':[{f:'침대',x:0,y:0,w:2,h:3},{f:'조명',x:2,y:0,w:1,h:1}],'작업실':[{f:'책상',x:4,y:0,w:2,h:1}],'마당':[{f:'화분',x:1,y:1,w:1,h:1}]}};
Object.assign(FURN,{
 '액자':{w:1,h:1,n:0,kind:'wall'},'벽시계':{w:1,h:1,n:0,kind:'wall'},'벽 선반':{w:2,h:1,n:0,kind:'wall'},'커튼 창':{w:2,h:2,n:0,kind:'wall'},
 '거울':{w:1,h:2,n:0,kind:'wall'},'벽걸이 화분':{w:1,h:1,n:0,kind:'wall'},'깃발 장식':{w:2,h:1,n:0,kind:'wall'},
 '협탁':{w:1,h:1,n:0},'장식장':{w:2,h:1,n:0},'방석':{w:1,h:1,n:0},'원형 러그':{w:2,h:2,n:0,floor:true}});
['옷장','책장','괘종시계'].forEach(k=>Object.assign(FURN[k],{h:3,kind:'wall',stand:true})); Object.assign(FURN['장식장'],{h:2,kind:'wall',stand:true});
window.HW_FURN=FURN;
HOUSES.forEach(h=>{ if(!LAYOUTS[h.id]) LAYOUTS[h.id]=Object.fromEntries(h.rooms.map(r=>[r,[]])) });
let HSV=null;   /* 동거 중인 집주인의 집을 보는 중이면 {house,layout,deco,nick} — 이때는 꾸미기 불가 */
const H=()=>HOUSES.find(h=>h.id===(HSV?HSV.house:curHouse))||HOUSES.find(h=>h.id===curHouse);
/* 서버에서 받은 집 데이터는 아는 가구 · 숫자만 남겨서 씀 */
function hwCleanHouse(v){ const hs=v&&HOUSES.find(h=>h.id===v.house); if(!hs) return null; const L={}, D={}, int=(x,a,b)=>Math.max(a,Math.min(b,Math.round(+x)||0));
  hs.rooms.forEach(r=>{ const A=v.layout&&Array.isArray(v.layout[r])?v.layout[r]:[]; L[r]=A.slice(0,300).filter(o=>o&&typeof o.f==='string'&&Object.prototype.hasOwnProperty.call(FURN,o.f)).map(o=>{ const F=FURN[o.f], n={f:o.f,x:int(o.x,0,hs.w-1),y:int(o.y,-WR,hs.h-1),w:int(o.w||F.w,1,8),h:int(o.h||F.h,1,8)}; if(o.r!=null) n.r=int(o.r,0,3); if(FSTYLES.includes(o.st)) n.st=o.st; return n });
    const d=v.deco&&v.deco[hs.id+'|'+r]; if(d&&typeof d==='object') D[hs.id+'|'+r]={wall:WALLS.some(w=>w.id===d.wall)?d.wall:'timber',floor:FLOORS.some(w=>w.id===d.floor)?d.floor:'wood',style:FSTYLES.includes(d.style)?d.style:'기본'} });
  const furn={}; Object.entries(v.furn||{}).forEach(([k,n])=>{ if(Object.prototype.hasOwnProperty.call(FURN,k)) furn[k]=int(n,0,9999) });
  const ids=(a,T)=>(Array.isArray(a)?a:[]).filter(x=>T.some(w=>w.id===x));
  return {house:hs.id,layout:L,deco:D,furn,walls:ids(v.walls,WALLS),floors:ids(v.floors,FLOORS),can:v.can===true} }
const hsCount=(L,f)=>Object.values(L||{}).reduce((b,arr)=>b+arr.filter(o=>o.f===f).length,0);
/* 동거인이 꾸민 모습을 집주인 집에 반영: 가진 가구 수를 넘는 것은 빼고 적용 */
window.HW_HSAPPLY=v=>{ const c=hwCleanHouse(v); if(!c||c.house!==mainHouse) return false; const used={}; Object.values(c.layout).forEach(A=>{ for(let i=A.length-1;i>=0;i--){ const f=A[i].f, other=placedCount(f)-hsCount(LAYOUTS[mainHouse],f); used[f]=(used[f]||0)+1; if(used[f]+other>FURN[f].n){ used[f]--; A.splice(i,1) } } });
  LAYOUTS[mainHouse]=c.layout; Object.entries(c.deco).forEach(([k,d])=>{ const o=ROOMDECO[k]||{}; ROOMDECO[k]={wall:OWN_WALL.has(d.wall)?d.wall:o.wall||'timber',floor:OWN_FLOOR.has(d.floor)?d.floor:o.floor||'wood',style:d.style} });
  if(!HSV&&curHouse===mainHouse){ layout=LAYOUTS[mainHouse]; fuSel=null } hwSaveSoon(); try{ if($('#house').classList.contains('on')) renderHouse() }catch(e){} return true };
window.HW_HSDRAFT=()=>HSV&&{house:HSV.house,layout:hwClone(HSV.layout),deco:hwClone(HSV.deco)};
window.HW_HSBUSY=()=>deco;
window.HW_HSVIEW=v=>{ const nick=v&&v.nick, c=v&&hwCleanHouse(v); HSV=c?{...c,nick:String(nick||'').slice(0,20)}:null; deco=false; palSel=null; fuSel=null; if(HSV&&!H().rooms.includes(room)) room=H().rooms[0]; try{ if(document.getElementById('house').classList.contains('on')) renderHouse() }catch(e){} };
window.HW_HSPUB=()=>({house:mainHouse,can:!!coDeco,furn:Object.fromEntries(Object.keys(FURN).map(k=>[k,FURN[k].n-placedCount(k)+hsCount(LAYOUTS[mainHouse],k)]).filter(([,n])=>n>0)),walls:[...OWN_WALL],floors:[...OWN_FLOOR],layout:hwClone(LAYOUTS[mainHouse]||{}),deco:Object.fromEntries(Object.entries(ROOMDECO).filter(([k])=>k.startsWith(mainHouse+'|')))});
let ROOMS=H().rooms, layout=LAYOUTS[curHouse];
let room='거실',deco=false,palSel=null,fuSel=null,coDeco=true;
let residents=[{name:'하루 (나)',role:'집주인',lv:12}];
const placedCount=f=>Object.values(LAYOUTS).reduce((a,L)=>a+Object.values(L).reduce((b,arr)=>b+arr.filter(o=>o.f===f).length,0),0);
const free=f=>HSV?(HSV.furn[f]||0)-hsCount(HSV.layout,f):FURN[f].n-placedCount(f);
/* 가구 종류: 바닥(서 있는 가구, 바닥끼리 못 겹침) · 벽(벽 칸 또는 바닥 위 어디든, 무엇과도 겹칠 수 있음) · 깔개(러그, 깔개끼리만 못 겹침)
   레이어: 아래(앞)에 있을수록 앞에 그려짐 */
const WR=2;
const fKind=k=>{ const F=FURN[k]||{}; return F.kind||(F.floor?'rug':'floor') };
const KIND_N={floor:'바닥',wall:'벽',rug:'깔개'};
function fits(o,x,y,w,h,skip){
  const hs=H(), k=(o&&o.f)||palSel, kind=fKind(k), minY=kind==='wall'?-WR:0;
  if(x<0||y<minY||x+w>hs.w||y+h>hs.h) return false;
  if(kind==='wall') return true;
  return !layout[room].some(p=>p!==skip&&fKind(p.f)===kind&&x<p.x+p.w&&x+w>p.x&&y<p.y+p.h&&y+h>p.y);
}
const fuZ=o=>{ const k=fKind(o.f), st=(FURN[o.f]||{}).stand; return k==='rug'?2:10+(o.y+o.h)*3+(k==='wall'?(st?-1:1):0) };
function comfort(r){const L=layout[r];return Math.min(100,new Set(L.map(o=>o.f)).size*12+L.length*5)}
/* ---- 도트 그리기 도구 (스타듀밸리풍 팔레트) ---- */
const PX={o:'#24140c',w1:'#5a3620',w2:'#7a4a2a',w3:'#9c6638',b1:'#33466e',b2:'#4a5f8c',b3:'#7489b4',cr:'#e6d3b0',rd:'#8a3a2e',rd2:'#5a2420',gd:'#d4a246',g1:'#2c4628',g2:'#43643a',g3:'#6c8c4a',sh:'#f4c76a',pt:'#8a4a2e',pt2:'#ad6a42',sky:'#3a5a7c'};
/* 도트 렌더러: 1칸=16도트, 면마다 0.5도트 하이라이트·그림자를 넣어 더 세밀한 입체감 */
const pxShade=(c,k)=>{ if(!/^#[0-9a-f]{6}$/i.test(c)) return null; const n=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)); if((n[0]*.3+n[1]*.59+n[2]*.11)/255<.22) return null;
  return '#'+n.map(v=>Math.max(0,Math.min(255,Math.round(k>0?v+(255-v)*k:v*(1+k)))).toString(16).padStart(2,'0')).join('') };
const R=(x,y,w,h,c)=>{ let o=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  if(w>=2&&h>=2&&w<=48&&h<=48){ const hi=pxShade(c,.24),lo=pxShade(c,-.22);
    if(hi) o+=`<rect x="${x}" y="${y}" width="${w}" height=".5" fill="${hi}"/><rect x="${x}" y="${y}" width=".5" height="${h}" fill="${hi}"/><rect x="${x}" y="${y+h-.5}" width="${w}" height=".5" fill="${lo}"/><rect x="${x+w-.5}" y="${y+.5}" width=".5" height="${h-.5}" fill="${lo}"/>`;
    if(hi&&w>=6&&h>=4) o+=`<rect x="${x+1}" y="${y+1}" width="1" height=".5" fill="#ffffff" opacity=".55"/>`; }
  return o };
/* ---- 가구 도트 (선술집 레퍼런스 스타일: 3/4 시점, 윗면+앞면, 짙은 외곽선, 따뜻한 명암) ---- */
const Q=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const E=(cx,cy,rx,ry,c)=>{let o='';for(let y=Math.floor(cy-ry);y<Math.ceil(cy+ry);y++){const t=(y+.5-cy)/ry;if(Math.abs(t)>1)continue;const hw=rx*Math.sqrt(1-t*t),a=Math.round(cx-hw),b=Math.round(cx+hw);if(b>a)o+=Q(a,y,b-a,1,c)}return o};
let T={o:'#24140c',dk:'#1a0e08',w0:'#3e2414',w1:'#54321e',w2:'#6e4428',w3:'#8a5a34',w4:'#a6743f',w5:'#c08c50',cr:'#e4d0a8',cr2:'#f4e6c6',crS:'#bfa982',
 rd1:'#4a1c18',rd2:'#6a2a24',rd3:'#86382c',rd4:'#a44c38',gn0:'#1c2e20',gn1:'#283f2c',gn2:'#36563a',gn3:'#4e7448',gn4:'#6e9258',gd:'#c08c3c',gd2:'#e6bc66',
 st0:'#36302a',st1:'#524a42',st2:'#6e665a',st3:'#8e8474',st4:'#aea290',gl:'#ffd27a',gl2:'#fff0b8',fi1:'#b8361a',fi2:'#e06a26',fi3:'#f6ac3c',wt:'#2e4c66',wt2:'#5a86a6'};
/* ---- 가구 스타일 팔레트: 기본(빈티지)·모던·판타지·고딕·SF ---- */
const BASE_T={...T};
const FSTYLES=['기본','모던','판타지','고딕','SF','다크','화이트'];
const PALS={
 '기본':BASE_T,
 '모던':{...BASE_T,o:'#2a2c30',dk:'#1e2024',w0:'#7a6c5c',w1:'#968470',w2:'#b29c84',w3:'#cab49a',w4:'#ddcab0',w5:'#efe2cc',cr:'#eceae4',cr2:'#fafaf6',crS:'#c8c6c0',
   rd1:'#3a3e46',rd2:'#50555e',rd3:'#686e78',rd4:'#868c96',gn0:'#2a3430',gn1:'#3c4a44',gn2:'#56685e',gn3:'#74887a',gn4:'#98aa9a',gd:'#9aa0a8',gd2:'#cfd3d8',st0:'#5a5a5a',st1:'#7a7a7a',st2:'#9a9a98',st3:'#bcbcb8',st4:'#dcdcd6'},
 '판타지':{...BASE_T,o:'#1e1028',dk:'#140a1c',w0:'#3a2440',w1:'#4e3054',w2:'#6a4468',w3:'#86587e',w4:'#a07296',w5:'#c094b2',
   rd1:'#2e1848',rd2:'#4a2470',rd3:'#663494',rd4:'#8a52b8',gn0:'#0e2a2c',gn1:'#16403e',gn2:'#205a54',gn3:'#2e7a6e',gn4:'#48a08e',gd:'#e0b040',gd2:'#ffe08a',
   cr:'#e8dcf4',cr2:'#f6f0ff',crS:'#c4b4d8',fi1:'#5a2aa8',fi2:'#8a52e8',fi3:'#c0a0ff',gl:'#a8f4ff',gl2:'#eafcff',wt:'#2a4a8a',wt2:'#6aa0e8'},
 '고딕':{...BASE_T,o:'#0c080c',dk:'#060406',w0:'#140e14',w1:'#1e161e',w2:'#2a202a',w3:'#382c38',w4:'#4a3c4a',w5:'#5e4e5e',cr:'#d4ccbc',cr2:'#e8e2d4',crS:'#a8a090',
   rd1:'#2a060a',rd2:'#4a0c14',rd3:'#6a1420',rd4:'#8a2230',gn0:'#100a14',gn1:'#1c1224',gn2:'#2a1c36',gn3:'#3c2a4c',gn4:'#523c66',gd:'#8a8a96',gd2:'#bcbcc8',
   st0:'#18161a',st1:'#2a272c',st2:'#3c383e',st3:'#524c54',st4:'#6a636c'},
 '다크':{...BASE_T,o:'#08080a',dk:'#050506',w0:'#16161a',w1:'#1e1e22',w2:'#28282e',w3:'#34343a',w4:'#424248',w5:'#56565e',cr:'#b8b8be',cr2:'#d0d0d6',crS:'#8a8a92',
   rd1:'#121216',rd2:'#1c1c22',rd3:'#2a2a32',rd4:'#3a3a44',gn0:'#0e1010',gn1:'#161a18',gn2:'#202622',gn3:'#2e3630',gn4:'#3e4a42',gd:'#b08a4a',gd2:'#d8b070',
   st0:'#141416',st1:'#202024',st2:'#2e2e34',st3:'#3e3e46',st4:'#52525a'},
 '화이트':{...BASE_T,o:'#8a8478',dk:'#6a6458',w0:'#c8c2b4',w1:'#d6d0c2',w2:'#e2ddd0',w3:'#ece8dc',w4:'#f4f1e8',w5:'#fcfaf4',cr:'#f8f6f0',cr2:'#ffffff',crS:'#dcd8cc',
   rd1:'#c4beb2',rd2:'#d4cec2',rd3:'#e4dfd4',rd4:'#f2eee6',gn0:'#9aa89a',gn1:'#aebcac',gn2:'#c2cec0',gn3:'#d6e0d2',gn4:'#e8f0e4',gd:'#c8a860',gd2:'#e8d090',
   st0:'#a8a49c',st1:'#bcb8b0',st2:'#d0ccc4',st3:'#e2ded6',st4:'#f2efe8'},
 'SF':{...BASE_T,o:'#0a1018',dk:'#060a10',w0:'#1a2230',w1:'#243042',w2:'#324258',w3:'#44586e',w4:'#5c7288',w5:'#7a92a8',cr:'#dce6f0',cr2:'#f2f8ff',crS:'#a8b8c8',
   rd1:'#0c2234',rd2:'#123450',rd3:'#1a4a70',rd4:'#26669a',gn0:'#08201a',gn1:'#0e3a2a',gn2:'#145a40',gn3:'#1e8a5e',gn4:'#3ac88a',gd:'#2ed0e0',gd2:'#a0f6ff',
   st0:'#1a2028',st1:'#2a323c',st2:'#3c4652',st3:'#56626e',st4:'#74808c',fi1:'#1a6ab0',fi2:'#2aa0e0',fi3:'#7ee6ff',gl:'#7ef0ff',gl2:'#e8ffff'}
};
const STYLE_FX={
 '모던':(W,H)=>'',
 '판타지':(W,H)=>Q(2,1,1,1,'#9af0ff')+Q(W-4,1,1,1,'#fff6c0')+Q(W-3,2,1,1,'#fff6c0')+Q(W-5,2,1,1,'#fff6c0')+Q(W-4,3,1,1,'#fff6c0'),
 '고딕':(W,H)=>Q(W/2-1,1,2,2,'#0c080c')+Q(W/2-.5,1.5,1,1,'#c02030'),
 'SF':(W,H)=>`<rect x="1" y=".5" width="${W-2}" height=".5" fill="#5ae8ff" opacity=".9"/><rect x="1" y="${H-1.5}" width="${W-2}" height=".5" fill="#5ae8ff" opacity=".5"/>`,
 '다크':(W,H)=>Q(1,.5,W-2,.5,'#d8b070'),
 '화이트':(W,H)=>'',
 '기본':()=>''
};
const SPR_V6={
 '액자':()=>Q(1,2,14,12,T.o)+Q(2,3,12,10,T.gd)+Q(3,4,10,8,T.o)+Q(4,5,8,6,'#9fcbe6')+Q(4,9,8,2,T.gn3)+Q(6,8,3,1,T.gn2)+Q(9,6,2,2,'#fff0b8')+Q(2,3,12,1,T.gd2),
 '벽시계':()=>E(8,8,7,7,T.o)+E(8,8,6,6,T.cr2)+E(8,8,5,5,T.cr)+Q(8,4,1,4,T.o)+Q(8,8,3,1,T.o)+Q(7,7,3,3,T.rd3)+Q(8,2,1,1,T.o)+Q(8,13,1,1,T.o)+Q(3,8,1,1,T.o)+Q(13,8,1,1,T.o),
 '벽 선반':()=>Q(0,9,32,3,T.o)+Q(1,9,30,2,T.w4)+Q(1,9,30,1,T.w5)+Q(3,12,2,3,T.o)+Q(27,12,2,3,T.o)+Q(4,3,5,6,T.o)+Q(5,4,3,5,'#7dd3c0')+Q(5,4,3,1,'#c8fff4')
   +Q(12,5,4,4,T.o)+Q(13,6,2,3,T.rd3)+Q(19,2,3,7,T.o)+Q(20,3,1,6,T.gd)+Q(23,4,6,5,T.o)+Q(24,5,4,4,T.cr2)+Q(24,7,4,1,T.crS),
 '커튼 창':()=>Q(2,1,28,26,T.o)+Q(4,3,24,22,'#9fcbe6')+Q(4,3,24,6,'#cfe8f6')+Q(15,3,2,22,T.o)+Q(4,13,24,2,T.o)+Q(0,0,32,3,T.w2)+Q(0,0,32,1,T.w4)
   +Q(1,3,7,25,T.rd2)+Q(1,3,2,25,T.rd3)+Q(6,3,2,25,T.rd1)+Q(24,3,7,25,T.rd2)+Q(24,3,2,25,T.rd3)+Q(29,3,2,25,T.rd1)+Q(2,16,6,2,T.gd)+Q(24,16,6,2,T.gd),
 '거울':()=>Q(2,1,12,29,T.o)+Q(3,2,10,27,T.gd)+Q(4,3,8,25,T.o)+Q(5,4,6,23,'#cfe2ee')+Q(5,4,2,12,'#ffffff')+Q(8,6,1,6,'#ffffff')+Q(3,2,10,1,T.gd2),
 '벽걸이 화분':()=>Q(7,0,2,4,T.o)+Q(3,4,10,2,T.o)+Q(4,6,8,7,T.o)+Q(5,6,6,6,T.w3)+Q(5,6,6,1,T.w4)+Q(2,2,5,5,T.gn2)+Q(9,1,5,5,T.gn3)+Q(1,7,4,6,T.gn1)+Q(11,7,4,7,T.gn2)+Q(5,2,2,2,T.gn4),
 '깃발 장식':()=>Q(0,1,32,1,T.o)+[0,1,2,3,4,5,6].map(i=>{ const x=1+i*4.5, c=[T.rd3,T.gd2,T.gn3,'#5a86a6',T.rd3,T.gd2,T.gn3][i]; return Q(x,2,4,2,T.o)+Q(x+.5,2,3,2,c)+Q(x+1,4,2,2,T.o)+Q(x+1.5,4,1,1.5,c) }).join(''),
 '협탁':()=>Q(1,2,14,13,T.o)+Q(2,3,12,4,T.w4)+Q(2,3,12,1,T.w5)+Q(2,7,12,7,T.w2)+Q(2,10,12,1,T.o)+Q(7,8,2,1,T.gd)+Q(7,12,2,1,T.gd)+Q(5,0,6,3,T.o)+Q(6,1,4,2,T.gl),
 '장식장':()=>Q(1,0,30,16,T.o)+Q(2,1,28,14,T.w2)+Q(2,1,28,1,T.w4)+Q(4,3,11,10,T.o)+Q(17,3,11,10,T.o)+Q(5,4,9,8,'#9fcbe6')+Q(18,4,9,8,'#9fcbe6')+Q(5,7,9,1,T.o)+Q(18,7,9,1,T.o)+Q(7,5,2,2,T.gd2)+Q(21,8,3,3,T.rd3)+Q(11,9,2,2,T.gn3)+Q(23,5,2,2,'#7dd3c0'),
 '방석':()=>E(8,9,7,5,T.o)+E(8,9,6,4,T.rd3)+E(8,8,5,3,T.rd4)+Q(7,8,2,2,T.gd)+Q(1,9,1,1,T.gd)+Q(14,9,1,1,T.gd),
 '원형 러그':()=>E(16,16,15,15,T.o)+E(16,16,14,14,'#3d5a80')+E(16,16,11,11,T.cr)+E(16,16,9,9,'#3d5a80')+E(16,16,5,5,T.gd)+E(16,16,3,3,T.cr2)
};
const SPR={
 '소파':()=>Q(0,0,48,15,T.o)+Q(1,1,46,6,T.rd2)+Q(1,1,46,1,T.rd4)+Q(1,2,46,1,T.rd3)+[8,16,24,32,40].map(x=>Q(x,4,1,1,T.rd1)+Q(x,3,1,1,T.rd4)).join('')+Q(1,7,46,1,T.rd1)
   +Q(5,8,38,4,T.rd3)+Q(5,8,38,1,T.rd4)+Q(17,8,1,4,T.rd1)+Q(30,8,1,4,T.rd1)+Q(5,12,38,2,T.rd1)
   +Q(1,4,4,10,T.rd2)+Q(1,4,4,1,T.rd4)+Q(4,5,1,8,T.rd1)+Q(1,13,4,1,T.rd1)+Q(43,4,4,10,T.rd2)+Q(43,4,4,1,T.rd4)+Q(43,5,1,8,T.rd1)+Q(43,13,4,1,T.rd1)
   +Q(1,14,46,1,T.gd)+Q(2,15,2,1,T.o)+Q(44,15,2,1,T.o),
 '침대':()=>Q(0,0,32,12,T.o)+Q(1,1,30,10,T.w2)+Q(1,1,30,2,T.w4)+Q(1,1,30,1,T.w5)+Q(4,4,24,6,T.w1)+Q(5,5,22,4,T.w3)+Q(5,5,22,1,T.w4)+Q(1,1,2,10,T.w3)+Q(29,1,2,10,T.w3)
   +Q(1,11,30,30,T.o)+Q(2,12,28,28,T.cr)+Q(2,12,28,1,T.cr2)+Q(5,13,22,7,T.o)+Q(6,14,20,5,T.cr2)+Q(6,18,20,1,T.crS)+Q(15,14,2,4,T.crS)
   +Q(2,22,28,18,T.gn2)+Q(2,22,28,1,T.gn4)+Q(2,23,28,1,T.gn3)+Q(2,25,28,1,T.gn1)+[6,12,18,24].map(x=>[28,33].map(y=>Q(x,y,2,1,T.gd)+Q(x+1,y+1,1,1,T.gn1)).join('')).join('')+Q(29,22,1,18,T.gn1)
   +Q(0,40,32,8,T.o)+Q(1,41,30,2,T.w4)+Q(1,41,30,1,T.w5)+Q(1,43,30,4,T.w2)+Q(1,46,30,1,T.w1)+Q(3,44,26,1,T.w3),
 '책상':()=>Q(0,0,32,14,T.o)+Q(1,1,30,7,T.w4)+Q(1,1,30,1,T.w5)+Q(3,3,8,1,T.w3)+Q(16,5,10,1,T.w3)+Q(22,2,5,1,T.w3)
   +Q(1,8,30,5,T.w2)+Q(1,8,30,1,T.w0)+Q(4,9,10,3,T.w1)+Q(5,10,8,1,T.w3)+Q(8,10,2,1,T.gd2)+Q(18,9,10,3,T.w1)+Q(19,10,8,1,T.w3)+Q(22,10,2,1,T.gd2)
   +Q(1,13,3,3,T.o)+Q(2,13,1,2,T.w2)+Q(28,13,3,3,T.o)+Q(29,13,1,2,T.w2)
   +Q(3,2,8,4,T.o)+Q(4,2,6,3,T.rd3)+Q(4,2,6,1,T.rd4)+Q(4,4,6,1,T.cr)+Q(13,3,7,4,T.o)+Q(14,3,5,3,T.cr2)+Q(15,4,3,1,T.crS)+Q(24,2,4,4,T.o)+Q(25,3,2,2,T.cr)+Q(25,1,2,2,T.gl)+Q(25.5,0,1,1,T.gl2),
 '의자':()=>Q(3,0,10,8,T.o)+Q(4,1,8,6,T.w3)+Q(4,1,8,1,T.w5)+Q(6,2,1,5,T.w1)+Q(9,2,1,5,T.w1)+Q(4,6,8,1,T.w2)
   +Q(2,7,12,5,T.o)+Q(3,8,10,2,T.w4)+Q(3,8,10,1,T.w5)+Q(3,10,10,1,T.w2)
   +Q(3,12,2,4,T.o)+Q(4,12,1,3,T.w2)+Q(11,12,2,4,T.o)+Q(12,12,1,3,T.w2),
 '책장':()=>{let s=Q(0,0,32,16,T.o)+Q(1,1,30,2,T.w4)+Q(1,1,30,1,T.w5)+Q(1,3,30,12,T.dk)+Q(1,3,1,12,T.w2)+Q(30,3,1,12,T.w2)+Q(1,8,30,1,T.w3)+Q(1,9,30,1,T.w0)+Q(1,15,30,1,T.w1);
   const cs=[T.rd3,T.wt2,T.gn3,T.gd,T.cr,T.rd2,'#5a6e8e',T.gn2,T.w4];
   [[3,8],[10,15]].forEach(([top,bot],r)=>{let x=2,i=r*4;while(x<29){const w=2+(i%3===0?1:0),h=(bot-top)-(i%4===1?1:0),c=cs[i%cs.length];
     if(i%7===5&&x<27){s+=Q(x,bot-2,4,2,T.o)+Q(x,bot-2,4,1,c);x+=5}else{s+=Q(x,bot-h,w,h,c)+Q(x,bot-h,w,1,pxShade(c,.3)||c)+Q(x+w-1,bot-h+1,1,h-1,pxShade(c,-.3)||c)+Q(x,bot-h+2,w,1,T.gd);x+=w}i++}});
   return s},
 '러그':()=>{let s=Q(0,0,48,32,T.gn0)+Q(1,1,46,30,T.gd)+Q(2,2,44,28,T.gn1)+Q(3,3,42,26,T.gd)+Q(4,4,40,24,T.gn2)+Q(8,8,32,16,T.gn1)+Q(9,9,30,14,T.gn2);
   for(let i=0;i<6;i++){const w=4+i*4;s+=Q(24-w/2,10+i,w,1,i%2?T.gd:T.gd2)+Q(24-w/2,21-i,w,1,i%2?T.gd:T.gd2)}
   s+=Q(22,15,4,2,T.rd3)+[[6,6],[40,6],[6,24],[40,24]].map(([x,y])=>Q(x,y,2,2,T.gd2)).join('');
   for(let y=2;y<30;y+=3) s+=Q(0,y,1,1,T.cr)+Q(47,y,1,1,T.cr);
   return s},
 '조명':()=>Q(3,0,10,6,T.o)+Q(4,1,8,4,'#e0a04a')+Q(4,1,8,1,T.gl2)+Q(4,2,8,1,T.gl)+Q(4,4,8,1,'#b0702c')+Q(6,5,4,1,T.gl)
   +Q(7,6,2,8,T.o)+Q(7,6,1,8,T.gd)+Q(4,13,8,3,T.o)+Q(5,13,6,1,T.gd2)+Q(5,14,6,1,T.gd),
 '화분':()=>Q(5,0,6,2,T.o)+Q(2,2,12,6,T.o)+Q(1,4,14,3,T.o)+Q(6,1,4,1,T.gn3)+Q(3,3,10,4,T.gn2)+Q(2,5,12,1,T.gn2)+Q(5,2,3,2,T.gn4)+Q(9,4,3,1,T.gn4)+Q(4,6,8,1,T.gn1)+Q(11,3,1,2,T.gn1)
   +Q(3,8,10,8,T.o)+Q(4,8,8,1,'#c06a42')+Q(5,9,6,1,T.dk)+Q(4,10,8,5,'#8a3e26')+Q(5,10,1,4,'#b05a38')+Q(11,10,1,4,'#5e2a18'),
 '식탁':()=>E(16,14,15.5,11.5,T.o)+E(16,14,14.5,10,T.w1)+E(16,12.5,14.5,9.5,T.w4)+E(13,10,8,4.5,T.w5)+E(16,12.5,13,8,T.w4)+Q(7,11,8,1,T.w3)+Q(18,15,9,1,T.w3)+Q(10,8,6,1,T.w3)
   +E(10,12,3.6,2.3,T.o)+E(10,12,2.8,1.6,T.cr2)+Q(9,12,2,1,'#c88a44')+Q(18,8,6,3,T.o)+Q(19,8,4,2,'#c88a44')+Q(19,8,4,1,'#e0aa60')
   +Q(21,14,4,5,T.o)+Q(22,15,2,3,T.cr)+Q(22,14,2,1,T.cr2)+Q(25,15,1,2,T.o)+Q(15,6,2,5,T.o)+Q(15.5,7,1,4,T.cr)+Q(15.5,5,1,1.5,T.gl)
   +Q(14,24,4,6,T.o)+Q(15,24,2,5,T.w2)+Q(10,29,12,3,T.o)+Q(11,29,10,2,T.w2)+Q(11,29,10,1,T.w3),
 '벽난로':()=>{let s=Q(0,1,32,15,T.o)+Q(1,3,30,13,T.st2);for(let y=3;y<16;y+=3){s+=Q(1,y+2,30,1,T.st1);for(let x=((y/3)%2)*4+1;x<31;x+=8)s+=Q(x,y,1,2,T.st1)+Q(x+1,y,5,1,T.st3)}
   return s+Q(0,0,32,3,T.o)+Q(1,0,30,2,T.w3)+Q(1,0,30,1,T.w5)+Q(9,5,14,11,T.o)+Q(10,6,12,10,T.dk)+Q(11,5,10,1,T.o)
   +Q(11,13,10,2,T.w1)+Q(12,12,8,1,T.w2)+Q(12,9,8,4,T.fi1)+Q(13,8,6,4,T.fi2)+Q(14,7,4,4,T.fi3)+Q(15,9,2,3,T.gl2)+Q(11,14,10,1,'#e06a26')
   +Q(7,15,18,1,T.st4)+Q(4,0,3,1,T.cr)+Q(24,0,4,1,T.gd)},
 '옷장':()=>Q(0,0,32,16,T.o)+Q(1,1,30,2,T.w4)+Q(1,1,30,1,T.w5)+Q(1,3,30,12,T.w2)+Q(3,4,11,10,T.w1)+Q(4,5,9,8,T.w3)+Q(4,5,9,1,T.w4)+Q(18,4,11,10,T.w1)+Q(19,5,9,8,T.w3)+Q(19,5,9,1,T.w4)
   +Q(15,3,2,12,T.o)+Q(13,8,1,2,T.gd2)+Q(18,8,1,2,T.gd2)+Q(1,14,30,1,T.w0)+Q(2,15,3,1,T.o)+Q(27,15,3,1,T.o),
 '피아노':()=>Q(0,0,32,16,T.o)+Q(1,1,30,3,'#3a282c')+Q(1,1,30,1,'#5e4a50')+Q(1,4,30,5,'#2a1c20')+Q(11,1,10,5,T.o)+Q(12,2,8,3,T.cr2)+Q(13,3,6,1,T.crS)+Q(3,0,2,1,T.gl)+Q(3,1,2,2,T.cr)
   +Q(1,9,30,1,'#4a383e')+Q(1,10,30,3,'#f2ead8')+[3,5,9,11,13,17,19,23,25,27].map(x=>Q(x,10,1,2,T.dk)).join('')+Q(1,13,30,2,'#2a1c20')+Q(2,15,2,1,T.o)+Q(28,15,2,1,T.o),
 'TV':()=>Q(2,0,28,15,T.o)+Q(3,1,26,13,T.w3)+Q(3,1,26,1,T.w5)+Q(3,13,26,1,T.w1)+Q(5,2,17,10,T.o)+Q(6,3,15,8,'#24404e')+Q(7,4,5,1,'#8ab8c8')+Q(7,5,2,1,'#8ab8c8')+Q(15,8,5,2,'#3a6070')
   +Q(23,3,4,9,T.w2)+Q(24,4,2,2,T.gd2)+Q(24,8,2,2,T.st3)+Q(4,15,2,1,T.o)+Q(26,15,2,1,T.o),
 '어항':()=>Q(1,11,14,5,T.o)+Q(2,12,12,2,T.w4)+Q(2,12,12,1,T.w5)+Q(2,14,12,1,T.w2)+Q(1,1,14,11,T.o)+Q(2,2,12,9,T.wt)+Q(2,2,12,2,T.wt2)+Q(3,3,1,6,'#b8e0f0')+Q(2,9,12,2,'#b89a62')
   +Q(6,5,4,2,'#e8802a')+Q(5,6,1,1,'#e8802a')+Q(9,5,1,1,T.dk)+Q(11,5,1,4,T.gn3)+Q(12,6,1,3,T.gn2)+Q(8,3,1,1,'#b8e0f0'),
 '괘종시계':()=>Q(4,0,8,16,T.o)+Q(5,1,6,2,T.w4)+Q(5,1,6,1,T.w5)+Q(5,3,6,11,T.w2)+Q(5,3,1,11,T.w3)+Q(5,3,6,5,T.o)+Q(6,4,4,3,T.cr2)+Q(8,4,1,2,T.o)+Q(8,5,1,1,T.o)
   +Q(6,9,4,5,T.dk)+Q(7,10,2,3,T.gd2)+Q(7.5,9,1,1,T.gd)+Q(5,14,6,1,T.w1)+Q(4,15,8,1,T.o),
 '고양이 침대':()=>Q(1,7,14,9,T.o)+Q(2,8,12,7,'#a8743e')+Q(2,8,12,1,'#c89058')+Q(2,10,12,1,'#7a4c2c')+Q(2,13,12,1,'#7a4c2c')+Q(3,8,10,3,T.rd3)
   +Q(4,5,9,6,T.o)+Q(5,6,7,4,'#e89a50')+Q(7,6,1,3,'#b8682e')+Q(9,6,1,3,'#b8682e')+Q(3,3,6,6,T.o)+Q(4,4,4,4,'#e89a50')+Q(4,4,4,1,'#f4b870')
   +Q(3,2,2,2,T.o)+Q(7,2,2,2,T.o)+Q(4,6,1,1,T.o)+Q(6,6,1,1,T.o)+Q(5,7,1,1,'#e07a6a')+Q(12,8,3,2,T.o)+Q(12,8,2,1,'#e89a50'),
 '벤치':()=>Q(0,0,32,5,T.o)+Q(1,1,30,3,T.w3)+Q(1,1,30,1,T.w5)+Q(1,2,30,1,T.w4)+Q(0,6,32,5,T.o)+Q(1,7,30,2,T.w4)+Q(1,7,30,1,T.w5)+Q(1,9,30,1,T.w2)
   +Q(2,4,2,3,T.o)+Q(28,4,2,3,T.o)+Q(2,11,3,5,T.o)+Q(3,11,1,4,T.w2)+Q(27,11,3,5,T.o)+Q(28,11,1,4,T.w2),
 '화단':()=>Q(0,6,32,10,T.o)+Q(1,7,30,2,T.dk)+Q(1,9,30,1,T.w4)+Q(1,10,30,5,T.w2)+Q(1,10,30,1,T.w3)+Q(1,12,30,1,T.w1)+Q(15,10,1,5,T.w1)
   +[[4,T.rd3],[9,T.gd2],[14,'#e88aa0'],[19,'#9a7ad0'],[24,T.rd4],[28,'#f0ead8']].map(([x,c])=>Q(x,3,1,5,T.gn2)+Q(x-1,5,1,1,T.gn3)+Q(x+1,6,1,1,T.gn3)+Q(x-1,0,3,3,T.o)+Q(x-1,1,3,1,c)+Q(x,0,1,3,c)+Q(x,1,1,1,T.gd2)).join(''),
 '우물':()=>Q(4,4,2,17,T.o)+Q(4,4,1,16,T.w3)+Q(26,4,2,17,T.o)+Q(27,4,1,16,T.w3)+Q(1,0,30,6,T.o)+Q(2,1,28,4,T.rd2)+Q(2,1,28,1,T.rd4)+Q(2,3,28,1,T.rd1)+[6,12,18,24].map(x=>Q(x,1,1,2,T.rd1)).join('')
   +Q(5,8,22,1,T.o)+Q(15,9,1,5,'#c8a870')+Q(13,13,5,4,T.o)+Q(14,13,3,3,T.w3)
   +Q(2,22,28,8,T.o)+Q(3,22,26,7,T.st1)+Q(3,25,26,1,T.st0)+Q(9,22,1,3,T.st0)+Q(19,25,1,4,T.st0)+Q(4,26,4,1,T.st2)+Q(14,23,4,1,T.st2)
   +E(16,22,14,8,T.o)+E(16,22,13,7,T.st3)+E(16,21,13,5.5,T.st2)+E(16,21,9,4,T.o)+E(16,21,8,3,T.wt)+Q(12,20,4,1,T.wt2),
 '나무':()=>E(16,30,10,2.5,'rgba(20,10,4,.35)')+Q(13,19,6,11,T.o)+Q(14,19,4,10,T.w2)+Q(14,19,1,10,T.w3)+Q(12,28,8,2,T.o)
   +E(16,11,15.5,11.5,T.o)+E(16,11,14.5,10.5,T.gn1)+E(15,10,12,8.5,T.gn2)+E(13,8,8,5.5,T.gn3)+E(11,6,4,2.5,T.gn4)+E(22,14,5,3,T.gn2)
   +Q(9,12,2,2,T.rd3)+Q(9,12,1,1,T.rd4)+Q(20,8,2,2,T.rd3)+Q(20,8,1,1,T.rd4)+Q(22,15,2,2,T.rd3)+Q(6,16,2,1,T.gn1)+Q(24,5,2,1,T.gn3)
};
const SPR_V8={
 '옷장':()=>Q(0,0,32,48,T.o)+Q(1,1,30,3,T.w4)+Q(1,1,30,1,T.w5)+Q(1,4,30,40,T.w2)
   +Q(3,6,12,36,T.w1)+Q(4,7,10,34,T.w3)+Q(4,7,10,1,T.w4)+Q(5,9,8,13,T.w2)+Q(5,25,8,14,T.w2)
   +Q(17,6,12,36,T.w1)+Q(18,7,10,34,T.w3)+Q(18,7,10,1,T.w4)+Q(19,9,8,13,T.w2)+Q(19,25,8,14,T.w2)
   +Q(13,21,1,5,T.gd)+Q(18,21,1,5,T.gd)+Q(1,43,30,3,T.w1)+Q(2,46,4,2,T.w0)+Q(26,46,4,2,T.w0),
 '책장':()=>{ const C=[T.rd3,'#5a86a6',T.gn3,T.gd2,T.rd2,T.cr2,'#7a5aa6',T.w4], W=[2,3,2,2,3,1,2,3,2,2,3,2];
   let s=Q(0,0,32,48,T.o)+Q(1,1,30,2,T.w4)+Q(1,1,30,1,T.w5)+Q(1,3,30,43,T.dk)+Q(1,3,2,43,T.w2)+Q(29,3,2,43,T.w2);
   [[3,11],[16,9],[27,9],[38,8]].forEach(([y0,hh],row)=>{ let x=3,i=row*3; while(x<29){ const w=Math.min(W[i%W.length],29-x), h=hh-(i*7%3); if(i%5!==4) s+=Q(x,y0+hh-h,w,h,C[(i+row)%C.length])+Q(x,y0+hh-h,w,1,'rgba(255,255,255,.25)'); x+=w; i++ } });
   [14,25,36].forEach(y=>s+=Q(1,y,30,2,T.w3)+Q(1,y,30,1,T.w4)); return s+Q(1,46,30,2,T.w1) },
 '장식장':()=>Q(1,0,30,32,T.o)+Q(2,1,28,30,T.w2)+Q(2,1,28,2,T.w4)+Q(4,4,11,22,T.o)+Q(17,4,11,22,T.o)+Q(5,5,9,20,'#9fcbe6')+Q(18,5,9,20,'#9fcbe6')
   +Q(5,12,9,1,T.o)+Q(18,12,9,1,T.o)+Q(5,19,9,1,T.o)+Q(18,19,9,1,T.o)+Q(7,8,3,4,T.gd2)+Q(21,9,3,3,T.rd3)+Q(10,15,3,4,T.gn3)+Q(22,16,2,3,'#7dd3c0')+Q(6,21,6,4,T.cr2)+Q(19,21,6,4,T.w4)
   +Q(5,5,2,20,'rgba(255,255,255,.35)')+Q(18,5,2,20,'rgba(255,255,255,.35)')+Q(14,14,1,3,T.gd)+Q(17,14,1,3,T.gd)+Q(2,27,28,4,T.w1),
 '괘종시계':()=>Q(3,2,10,46,T.o)+Q(4,3,8,44,T.w2)+Q(2,0,12,4,T.o)+Q(3,1,10,2,T.w4)+E(8,10,5,5,T.o)+E(8,10,4,4,T.gd)+E(8,10,3,3,T.cr)
   +Q(8,7,1,3,T.o)+Q(8,10,2,1,T.o)+Q(5,17,6,21,T.o)+Q(6,18,4,19,T.dk)+Q(7.5,18,1,13,T.gd)+E(8,31,2,2,T.gd2)+Q(3,40,10,8,T.w1)+Q(3,40,10,1,T.o)+Q(4,46,8,2,T.w0)
};
Object.assign(SPR,SPR_V6,SPR_V8);
function spriteFor(o,style){
  const st=style||o.st||'기본', b=FURN[o.f], R=o.r!=null?(+o.r%4):(o.w!==b.w?1:0), W=o.w*16, Hh=o.h*16;
  const prev=T; T=PALS[st]||BASE_T; let inner; try{ inner=SPR[o.f]()+(STYLE_FX[st]||STYLE_FX['기본'])(b.w*16,b.h*16) } finally { T=prev }
  const g=R===1?`<g transform="translate(${W} 0) rotate(90)">${inner}</g>`:R===2?`<g transform="translate(${W} ${Hh}) rotate(180)">${inner}</g>`:R===3?`<g transform="translate(0 ${Hh}) rotate(270)">${inner}</g>`:inner;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${g}</svg>`;
}
const floorKind=r=>/마당|정원/.test(r)?'grass':/작업실|서재/.test(r)?'stone':/테라스/.test(r)?'deck':/침실/.test(r)?'wood2':'wood';
/* ---- 인테리어: 벽지 · 바닥 (구매 후 방마다 적용) ---- */
const WALLS=[
 {id:'timber',n:'반목조 회벽',price:0,tag:'기본'},{id:'stone',n:'석조 벽',price:0,tag:'기본'},
 {id:'stripe',n:'줄무늬 벽지',price:600,tag:'빈티지'},{id:'floral',n:'꽃무늬 벽지',price:800,tag:'빈티지'},{id:'plank',n:'원목 판자벽',price:700,tag:'빈티지'},
 {id:'modern',n:'화이트 미니멀',price:1000,tag:'모던'},{id:'crystal',n:'별빛 마법벽',price:1500,tag:'판타지'},{id:'damask',n:'붉은 다마스크',price:1200,tag:'고딕'},{id:'metal',n:'메탈 패널',price:1500,tag:'SF'},{id:'darkpanel',n:'다크 우드 패널',price:1000,tag:'다크'},{id:'whitepanel',n:'화이트 웨인스코팅',price:1000,tag:'화이트'}];
const FLOORS=[
 {id:'wood',n:'원목 마루',price:0,tag:'기본'},{id:'wood2',n:'짙은 원목',price:0,tag:'기본'},{id:'stone',n:'돌 타일',price:0,tag:'기본'},
 {id:'basket',n:'바스켓 마루',price:900,tag:'빈티지'},{id:'carpet',n:'자수 카펫',price:600,tag:'빈티지'},{id:'marble',n:'대리석',price:1500,tag:'모던'},
 {id:'moss',n:'이끼 석판',price:1100,tag:'판타지'},{id:'checker',n:'흑백 체크',price:700,tag:'고딕'},{id:'grate',n:'메탈 그레이팅',price:1400,tag:'SF'},{id:'ebony',n:'블랙 오크',price:1000,tag:'다크'},{id:'whiteoak',n:'화이트 오크',price:1000,tag:'화이트'}];
const OWN_WALL=new Set(['timber','stone']), OWN_FLOOR=new Set(['wood','wood2','stone']);
const ROOMDECO={};
const isOutdoor=r=>/grass|deck/.test(floorKind(r));
const decoOf=(r,h=HSV?HSV.house:curHouse,T=HSV?HSV.deco:ROOMDECO)=>T[h+'|'+r]||(T[h+'|'+r]={wall:floorKind(r)==='stone'?'stone':'timber',floor:floorKind(r),style:'기본'});
let newStyle='기본';
function floorPattern(k){
  const plank=(cs,seam,hl,knot)=>[0,1,2,3].map(row=>{const y=row*4,base=cs[row],j=[11,37,23,51][row];return R(0,y,64,4,base)+R(0,y,64,.5,hl)+R(0,y+3.5,64,.5,seam)+R(j,y,1,4,seam)+R((j+29)%64,y+.5,.5,3,seam)+R((j+7)%64,y+1.5,3,.5,pxShade(base,-.08))+(row%2?R((j+44)%64,y+2,1.5,.5,knot):'')}).join('');
  return ({
   wood:{w:64,h:16,s:plank(['#7a4c2c','#724628','#7e502e','#6e4426'],'#3e2416','#8e5c36','#4a2c1a')},
   ebony:{w:64,h:16,s:plank(['#26221e','#221e1a','#2a2622','#1e1a18'],'#0c0a08','#3a3430','#141210')},
   whiteoak:{w:64,h:16,s:plank(['#e6dcc8','#e0d6c2','#eae2d0','#dcd2bc'],'#b8ac94','#f6f0e4','#c8bca4')},
   wood2:{w:64,h:16,s:plank(['#5e3a24','#583620','#623e26','#54321e'],'#2e1a10','#6e4630','#3a2214')},
   deck:{w:16,h:16,s:R(0,0,16,16,'#9a7448')+R(3.5,0,.5,16,'#6a4a2a')+R(7.5,0,.5,16,'#6a4a2a')+R(11.5,0,.5,16,'#6a4a2a')+R(15.5,0,.5,16,'#6a4a2a')+R(1,5,1,1,'#5a3a20')+R(9,11,1,1,'#5a3a20')},
   stone:{w:16,h:16,s:R(0,0,16,16,'#6e665c')+R(0,0,8,8,'#746b60')+R(8,8,8,8,'#6a6258')+R(0,7.5,16,.5,'#3e3830')+R(0,15.5,16,.5,'#3e3830')+R(7.5,0,.5,8,'#3e3830')+R(15.5,8,.5,8,'#3e3830')+R(3,3,1,.5,'#5a534a')+R(11,12,1.5,.5,'#5a534a')},
   grass:{w:16,h:16,s:R(0,0,16,16,'#4f7a3a')+R(2,3,.5,2,'#3e6630')+R(2.5,2,.5,2,'#6c9a4a')+R(10,9,.5,2,'#3e6630')+R(10.5,8,.5,2,'#6c9a4a')+R(6,13,.5,1,'#6c9a4a')+R(13,2,1,1,'#d8c890')},
   basket:{w:16,h:16,s:R(0,0,8,4,'#8a5a34')+R(0,4,8,4,'#7e5230')+R(8,0,4,8,'#764c2c')+R(12,0,4,8,'#8a5a34')+R(0,8,4,8,'#7e5230')+R(4,8,4,8,'#8a5a34')+R(8,8,8,4,'#764c2c')+R(8,12,8,4,'#8a5a34')},
   carpet:{w:16,h:16,s:R(0,0,16,16,'#5e1e24')+R(.5,.5,15,15,'#6e2630')+R(7,3,2,1,'#c8963c')+R(6,4,4,1,'#c8963c')+R(5,5,6,1,'#d8a84c')+R(6,6,4,1,'#c8963c')+R(7,7,2,1,'#c8963c')+R(0,12,16,.5,'#4e1820')+R(2,12.5,1,1,'#8a3a40')+R(12,13,1,1,'#8a3a40')},
   marble:{w:32,h:32,s:R(0,0,32,32,'#e6e0d6')+R(16,0,16,16,'#dcd6cc')+R(0,16,16,16,'#dcd6cc')+R(0,15.5,32,.5,'#a8a296')+R(15.5,0,.5,32,'#a8a296')+R(3,4,4,.5,'#b8b2a8')+R(6,4.5,3,.5,'#b8b2a8')+R(8,5,.5,3,'#b8b2a8')+R(20,22,6,.5,'#c0bab0')+R(25,22.5,.5,4,'#c0bab0')+R(22,8,1,1,'#f4f0ea')},
   moss:{w:16,h:16,s:R(0,0,16,16,'#4a5248')+R(0,0,7.5,7.5,'#545c50')+R(8,8,7.5,7.5,'#50584c')+R(0,7.5,16,.5,'#2a3028')+R(7.5,0,.5,16,'#2a3028')+R(1,1,3,2,'#4e7a46')+R(2,2,2,1,'#6a9a58')+R(10,10,4,2,'#4e7a46')+R(11,10,2,1,'#6a9a58')+R(12,3,1,1,'#9af0ff')},
   checker:{w:16,h:16,s:R(0,0,8,8,'#d8d0c0')+R(8,0,8,8,'#1e1a1e')+R(0,8,8,8,'#1e1a1e')+R(8,8,8,8,'#d8d0c0')},
   grate:{w:16,h:16,s:R(0,0,16,16,'#243040')+R(.5,.5,15,15,'#2e3c50')+[2,5,8,11].map(y=>R(2,y,12,1.5,'#141c28')+R(2,y+1.5,12,.5,'#4a5c74')).join('')+R(0,15.5,16,.5,'#5ae8ff')}
  })[k];
}
function floorSVG(r,preview){
  const hs=H(),out=isOutdoor(r),k=preview||(out?floorKind(r):decoOf(r).floor),pat=floorPattern(k);
  const W=preview?32:hs.w*16,Hh=preview?32:hs.h*16;
  let light='',vig='';
  if(!preview&&!out){ (layout[r]||[]).filter(o=>/조명|벽난로|TV|어항/.test(o.f)).forEach(o=>{const cx=(o.x+o.w/2)*16,cy=(o.y+o.h/2)*16,big=o.f==='벽난로'?1.5:1,col=(o.st==='SF'||o.st==='판타지')?'#7ef0ff':'#ffb45a';
      [[46,.05],[34,.06],[22,.07]].forEach(([rad,a])=>light+=`<circle cx="${cx}" cy="${cy}" r="${rad*big}" fill="${col}" opacity="${a}"/>`)});
    const n=Math.max(1,Math.floor(hs.w/4)); for(let i=0;i<n;i++){const x=Math.round((i+.5)*W/n); light+=`<polygon points="${x-10},0 ${x+10},0 ${x+18},26 ${x-18},26" fill="#ffe2b0" opacity=".06"/>`}
    vig=R(0,0,W,4,'rgba(20,10,4,.35)')+R(0,4,W,3,'rgba(20,10,4,.15)')+`<rect x="0" y="0" width="${W}" height="${Hh}" fill="none" stroke="#140a04" stroke-opacity=".35" stroke-width="10"/><rect x="0" y="0" width="${W}" height="${Hh}" fill="none" stroke="#140a04" stroke-opacity=".18" stroke-width="22"/>`; }
  return `<svg ${preview?'xmlns="http://www.w3.org/2000/svg"':'class="hfloor"'} viewBox="0 0 ${W} ${Hh}" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true"><defs><pattern id="fp${k}" width="${pat.w}" height="${pat.h}" patternUnits="userSpaceOnUse">${pat.s}</pattern></defs><rect width="${W}" height="${Hh}" fill="url(#fp${k})"/>${light}${vig}</svg>`;
}
function wallBase(id,W){
  const T0='#3e2616',TL='#5e3a22';
  const lower=(c1,c2,c3)=>{let s=R(0,19,W,9,c1);for(let x=0;x<W;x+=4) s+=R(x,19,.5,9,c2)+R(x+.5,19,.5,9,c3);return s};
  const base=(c)=>R(0,27,W,1,c)+R(0,28,W,4,'#24140c')+R(0,28,W,.5,'#4a2c1a');
  let s='';
  if(id==='timber'){ s=R(0,0,W,32,'#e4d4b6'); for(let x=1;x<W;x+=5) s+=R(x,4+(x*7%12),.5,.5,'#d6c4a2')+R(x+2,6+(x*3%10),1,.5,'#d6c4a2');
    s+=R(0,0,W,3,T0)+R(0,3,W,.5,TL)+R(0,17,W,2,T0)+R(0,17,W,.5,TL); for(let x=0;x<W;x+=32){ s+=R(x,3,2.5,14,T0)+R(x+2,3,.5,14,TL); if((x/32)%2===1) for(let k=0;k<7;k++) s+=R(x+3+k*2,15-k*2,2,2,T0) }
    return s+lower('#5a3620','#3e2414','#6e4428')+base(T0) }
  if(id==='stone'){ s=R(0,0,W,19,'#6e665c'); for(let y=0;y<19;y+=4){ s+=R(0,y,W,.5,'#3e3830'); for(let x=((y/4)%2)*6;x<W;x+=12) s+=R(x,y,.5,4,'#3e3830')+R(x+.5,y+.5,4,.5,'#8a8174') }
    return s+R(0,0,W,3,T0)+R(0,17,W,2,T0)+lower('#4a3a30','#2e2420','#5a4a3e')+base(T0) }
  if(id==='stripe'){ s=R(0,0,W,19,'#d8c49a'); for(let x=0;x<W;x+=8) s+=R(x+2,3,3,14,'#b48e5c')+R(x+2,3,.5,14,'#c8a470');
    return s+R(0,0,W,3,T0)+R(0,17,W,2,T0)+R(0,17,W,.5,TL)+lower('#5a3620','#3e2414','#6e4428')+base(T0) }
  if(id==='floral'){ s=R(0,0,W,19,'#b8c4a8'); for(let y=4;y<17;y+=6) for(let x=((y/6|0)%2)*6+2;x<W;x+=12) s+=R(x,y,2,1,'#c85a5a')+R(x+.5,y-1,1,3,'#c85a5a')+R(x+.5,y,1,1,'#f0d070')+R(x+2,y+1,1,1,'#5a7a4a');
    return s+R(0,0,W,3,T0)+R(0,17,W,2,T0)+lower('#6e4428','#4a2c1a','#8a5a34')+base(T0) }
  if(id==='plank'){ s=R(0,0,W,28,'#7a4c2c'); for(let x=0;x<W;x+=5) s+=R(x,0,.5,28,'#4a2c1a')+R(x+.5,0,.5,28,'#8e5c36')+R(x+2,(x*7)%20+3,1,.5,'#5a3620');
    return s+R(0,0,W,3,T0)+R(0,17,W,1,T0)+base(T0) }
  if(id==='modern'){ s=R(0,0,W,22,'#eceeec')+R(0,0,W,1,'#c8cac8')+R(0,21,W,1,'#c8cac8')+R(0,22,W,6,'#d4d6d4'); for(let x=0;x<W;x+=24) s+=R(x,22,.5,6,'#b8bab8');
    return s+R(0,28,W,4,'#3a3c40')+R(0,28,W,.5,'#6a6c70') }
  if(id==='crystal'){ s=R(0,0,W,28,'#241a44'); for(let i=0;i<W*.6;i++){const x=(i*37)%W,y=(i*13)%24+2; s+=R(x,y,.5,.5,i%3?'#8a7ad8':'#fff6c0')}
    for(let x=10;x<W;x+=40) s+=R(x,8,1,3,'#9af0ff')+R(x-1,9,3,1,'#9af0ff')+R(x,9,1,1,'#ffffff');
    return s+R(0,0,W,3,'#3a2660')+R(0,3,W,.5,'#e0b040')+R(0,17,W,2,'#3a2660')+R(0,17,W,.5,'#e0b040')+R(0,28,W,4,'#140c24')+R(0,28,W,.5,'#e0b040') }
  if(id==='damask'){ s=R(0,0,W,19,'#4a1018'); for(let y=4;y<17;y+=7) for(let x=((y/7|0)%2)*8+4;x<W;x+=16) s+=R(x,y,1,1,'#8a6a3a')+R(x-1,y+1,3,1,'#8a6a3a')+R(x-2,y+2,5,1,'#a07a42')+R(x-1,y+3,3,1,'#8a6a3a')+R(x,y+4,1,1,'#8a6a3a');
    return s+R(0,0,W,3,'#140c10')+R(0,17,W,2,'#140c10')+lower('#1e161e','#0c080c','#2a202a')+R(0,27,W,1,'#0c080c')+R(0,28,W,4,'#060406') }
  if(id==='metal'){ s=R(0,0,W,28,'#2a3442'); for(let x=0;x<W;x+=16) s+=R(x,0,.5,28,'#141c28')+R(x+.5,0,.5,28,'#3e4c60')+R(x+2,2,1,1,'#56667e')+R(x+13,2,1,1,'#56667e')+R(x+2,24,1,1,'#56667e')+R(x+13,24,1,1,'#56667e');
    return s+R(0,0,W,3,'#141c28')+R(0,17,W,1.5,'#141c28')+R(0,18.5,W,.5,'#5ae8ff')+R(0,28,W,4,'#0a1018')+R(0,28,W,.5,'#5ae8ff') }
  if(id==='darkpanel'){ s=R(0,0,W,28,'#1e1c1e'); for(let x=0;x<W;x+=16) s+=R(x+1,4,14,12,'#141214')+R(x+1.5,4.5,13,.5,'#2e2a2e')+R(x+1,19,14,7,'#141214')+R(x+1.5,19.5,13,.5,'#2e2a2e');
    return s+R(0,0,W,3,'#0c0a0c')+R(0,3,W,.5,'#b08a4a')+R(0,17,W,2,'#0c0a0c')+R(0,17,W,.5,'#b08a4a')+R(0,28,W,4,'#060506')+R(0,28,W,.5,'#b08a4a') }
  if(id==='whitepanel'){ s=R(0,0,W,19,'#f2efe8')+R(0,0,W,3,'#dcd6ca')+R(0,3,W,.5,'#ffffff'); for(let x=1;x<W;x+=7) s+=R(x,6+(x*5%9),.5,.5,'#e6e2d8');
    s+=R(0,17,W,2,'#d6d0c4')+R(0,17,W,.5,'#ffffff')+R(0,19,W,9,'#ebe7de'); for(let x=0;x<W;x+=16) s+=R(x+2,20,12,6,'#e0dbd0')+R(x+2,20,12,.5,'#ffffff')+R(x+2,25.5,12,.5,'#c8c2b4');
    return s+R(0,28,W,4,'#cfc8ba')+R(0,28,W,.5,'#ffffff') }
  return R(0,0,W,32,'#e4d4b6');
}
function wallSVG(r,preview){
  const hs=H(),W=preview?48:hs.w*16,kind=floorKind(r);
  if(!preview&&isOutdoor(r)){
    let s=R(0,0,W,32,'#7fb0d0')+R(6,5,18,2.5,'#d8e8f0')+R(W*.6|0,7,24,2.5,'#d8e8f0')+R(0,20,W,12,'#4f7a3a');
    if(kind==='deck') s=R(0,0,W,20,'#7fb0d0')+R(0,14,W,8,'#3e7aa8')+R(0,16,W,.5,'#a8d0e8')+R(30,18,14,.5,'#a8d0e8')+R(0,20,W,12,'#9a7448')+[...Array(Math.ceil(W/16))].map((_,i)=>R(i*16+6,18,3,14,PX.o)+R(i*16+7,19,1,12,PX.w3)).join('')+R(0,18,W,2,PX.o)+R(0,19,W,1,PX.w3);
    else{ for(let x=0;x<W;x+=48) s+=R(x+5,7,16,15,PX.o)+R(x+6,8,14,14,PX.g1)+R(x+8,6,10,6,PX.g1)+R(x+8,7,10,6,PX.g2)+R(x+10,8,4,2,PX.g3)+R(x+15,12,2,2,PX.rd);
      for(let x=0;x<W;x+=16) s+=R(x+6,12,4,20,PX.o)+R(x+7,13,2,18,PX.w3); s+=R(0,16,W,3,PX.o)+R(0,17,W,1,PX.w3)+R(0,24,W,3,PX.o)+R(0,25,W,1,PX.w3); }
    return `<svg class="hwall" viewBox="0 0 ${W} 32" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
  }
  const id=preview||decoOf(r).wall, fx=/metal|modern|crystal/.test(id);
  let s=wallBase(id,W);
  if(!preview){ const T0=id==='metal'?'#141c28':id==='modern'?'#9a9c9e':id==='crystal'?'#3a2660':id==='whitepanel'?'#b8ae9c':id==='darkpanel'?'#0c0a0c':'#3e2616',TL=id==='metal'?'#5ae8ff':id==='crystal'?'#e0b040':'#5e3a22';
    const n=Math.max(1,Math.floor(hs.w/4));
    for(let i=0;i<n;i++){const x=Math.round((i+.5)*W/n)-9;
      s+=R(x,5,18,11,T0)+R(x+1,6,16,9,'#2c4058')+R(x+1,6,7.5,4,'#3a5674')+R(x+9.5,6,7.5,4,'#3a5674')+R(x+8.5,6,1,9,T0)+R(x+1,10.5,16,1,T0)+R(x+2,7,2,.5,'#a8c8e0')+R(x+11,7,2,.5,'#a8c8e0')+R(x-1,15,20,1.5,TL);
      if(i<n-1){const lx=Math.round((i+1)*W/n),gc=fx?'#7ef0ff':'#ffb45a'; s+=`<circle cx="${lx}" cy="10" r="9" fill="${gc}" opacity=".12"/><circle cx="${lx}" cy="10" r="5" fill="${gc}" opacity=".18"/>`+R(lx-1.5,11,3,4,T0)+R(lx-1,8,2,3,fx?'#dff8ff':'#f4e4c0')+R(lx-.5,6.5,1,1.5,fx?'#7ef0ff':'#ffb43a')}
    } }
  return `<svg ${preview?'xmlns="http://www.w3.org/2000/svg"':'class="hwall"'} viewBox="0 0 ${W} 32" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
}
WALLS.filter(w=>w.price).forEach(w=>SHOP.push({n:'벽지 · '+w.n,cat:'인테리어',wall:w.id,cost:w.price,cur:'gold',limit:1,bought:0}));
FLOORS.filter(f=>f.price).forEach(f=>SHOP.push({n:'바닥 · '+f.n,cat:'인테리어',floor:f.id,cost:f.price,cur:'gold',limit:1,bought:0}));
/* HW: 관리자 콘텐츠로 상점 카테고리·상품 덮어쓰기 */
function hwSetShop(s){ const prev={}; SHOP.forEach(p=>prev[p.n]=p.bought||0);
  if(s&&Array.isArray(s.items)){ SHOP.splice(0,SHOP.length,...JSON.parse(JSON.stringify(s.items)).map(p=>({...p,bought:prev[p.n]||0}))); if(Array.isArray(s.cats)) SH_CATS.splice(0,SH_CATS.length,...s.cats); if(s.dealOff!=null) DEAL_OFF=Math.min(.95,Math.max(0,+s.dealOff||0)) }
  { const A={['회복'+' 물약']:'응급 수액',['상급 회복'+' 물약']:'고농축 수액'}; SHOP.forEach(p=>{ if(A[p.item]) p.item=A[p.item]; if(A[p.n]) p.n=A[p.n]; const b=p.bundle&&p.bundle.item; if(b) for(const o in A) if(b[o]){ b[A[o]]=(b[A[o]]||0)+b[o]; delete b[o] } }) }
  [['액자',380],['벽시계',520],['벽 선반',640],['커튼 창',900],['거울',700],['벽걸이 화분',420],['깃발 장식',350],['협탁',480],['장식장',1100],['방석',260],['원형 러그',800]].forEach(([k,c])=>{ if(!SHOP.some(p=>p.furn===k)) SHOP.push({n:k,cat:'가구',furn:k,cost:c,cur:'gold'}) });
  DEAL_I=SHOP.findIndex(p=>p.deal) }
[['액자',380],['벽시계',520],['벽 선반',640],['커튼 창',900],['거울',700],['벽걸이 화분',420],['깃발 장식',350],['협탁',480],['장식장',1100],['방석',260],['원형 러그',800]].forEach(([k,c])=>{ if(!SHOP.some(p=>p.furn===k)) SHOP.push({n:k,cat:'가구',furn:k,cost:c,cur:'gold'}) });
[0,4,8,11].forEach(i=>SHOP[i]&&(SHOP[i].rec=true)); if(SHOP[4]) SHOP[4].deal=true;
HW_DEF.shop={cats:[...SH_CATS],items:SHOP.map(({bought,...p})=>hwc0(p)),dealOff:DEAL_OFF};
hwSetShop(HWC.shop);
/* ---- 인테리어 창 ---- */
let inTab='wall';
function renderInterior(){
  const out=isOutdoor(room), d=decoOf(room);
  $('#inSub').textContent=`INTERIOR · ${H().n} · ${room} · 보유 ${fmt(WALLET.gold)} 글라디`;
  $('#inTabs').innerHTML=[['wall','벽지'],['floor','바닥'],['style','가구 스타일']].map(([k,l])=>`<button role="tab" aria-selected="${k===inTab}" data-intab="${k}">${l}</button>`).join('');
  if(inTab!=='style'&&out){ $('#inBody').innerHTML='<p class="mono">야외 공간(마당·정원·테라스)은 벽지와 바닥을 바꿀 수 없습니다. 실내 방을 선택하세요.</p>'; return }
  if(inTab==='style'){
    const sample=[{f:'소파',w:3,h:1},{f:'의자',w:1,h:1},{f:'조명',w:1,h:1}];
    $('#inBody').innerHTML=`<p class="mono" style="margin:0 0 10px">방 전체 가구에 스타일을 입히거나, 새로 놓을 가구의 기본 스타일을 고릅니다. 꾸미기 모드에서 가구를 선택해 하나씩 바꿀 수도 있습니다.</p>
      <div class="in-grid">${FSTYLES.map(st=>`<div class="in-card st ${d.style===st?'on':''}"><div class="in-prev st-prev">${sample.map(o=>`<span style="flex:${o.w}">${spriteFor(o,st)}</span>`).join('')}</div>
        <b>${st}${st==='기본'?' (빈티지)':''}</b><small>${newStyle===st?'새 가구 기본값':''}</small>
        <div class="in-acts"><button class="btn sm solid" data-instyle="${st}">이 방 전체 적용</button><button class="btn sm" data-innew="${st}" ${newStyle===st?'disabled':''}>새 가구 기본</button></div></div>`).join('')}</div>`;
    return;
  }
  const list=inTab==='wall'?WALLS:FLOORS, own=HSV?new Set(inTab==='wall'?HSV.walls:HSV.floors):inTab==='wall'?OWN_WALL:OWN_FLOOR, cur=inTab==='wall'?d.wall:d.floor;
  $('#inBody').innerHTML=`<div class="in-grid">${list.map(it=>`<div class="in-card ${cur===it.id?'on':''}"><div class="in-prev">${inTab==='wall'?wallSVG(room,it.id):floorSVG(room,it.id)}</div>
    <b>${it.n}</b><small><span class="tag ${it.tag==='기본'?'dash':''}">${it.tag}</span> ${own.has(it.id)?'보유':`<span class="coin"></span>${fmt(it.price)}`}</small>
    <div class="in-acts">${own.has(it.id)?`<button class="btn sm ${cur===it.id?'':'solid'}" data-inapply="${it.id}" ${cur===it.id?'disabled':''}>${cur===it.id?'적용 중':'적용'}</button>`
      :`<button class="btn sm solid" data-inbuy="${it.id}" ${WALLET.gold<it.price?'disabled':''}>${WALLET.gold<it.price?'글라디 부족':'구매'}</button>`}</div></div>`).join('')}</div>`;
}
function buyInterior(kind,id,after){
  const it=(kind==='wall'?WALLS:FLOORS).find(x=>x.id===id), own=kind==='wall'?OWN_WALL:OWN_FLOOR; if(HSV) return toast('벽지 · 바닥은 집주인이 산 것만 쓸 수 있어요'); if(!it||own.has(id)) return;
  ask(`${kind==='wall'?'벽지':'바닥'} 「${it.n}」을(를) ${fmt(it.price)} 글라디에 구매합니다.`,()=>{
    if(WALLET.gold<it.price) return toast('글라디가 부족합니다');
    WALLET.gold-=it.price; own.add(id); renderWallet(); const sp=SHOP.find(p=>p[kind]===id); if(sp) sp.bought=1;
    toast(`${it.n} 구매 완료`); after&&after();
  },'INTERIOR');
}
function houseExterior(h){
  const L=h.look,W=L.w,x0=(64-W)/2;let s=R(0,0,64,48,'#cfeaff')+R(0,40,64,8,'#6fae48')+R(0,40,64,1,'#8cc65a');
  if(L.water) s+=R(0,44,64,4,'#5aa0d8')+R(4,45,10,1,'#cfeaff')+R(40,46,12,1,'#cfeaff');
  if(L.tower) s+=R(x0+W-14,8,12,32,PX.o)+R(x0+W-13,9,10,31,L.wall)+R(x0+W-16,4,16,6,PX.o)+R(x0+W-15,5,14,4,L.roof)+R(x0+W-10,14,4,5,PX.sky);
  s+=R(x0,20,W,21,PX.o)+R(x0+1,21,W-2,19,L.wall);
  for(let i=0;i<9;i++) s+=R(x0-3+i*2,20-i*1.4|0,W+6-i*4,2,i%2?PX.o:L.roof);
  s+=R(x0+W-14,6,5,10,PX.o)+R(x0+W-13,7,3,9,'#8a5530');
  const dx=x0+W/2-4; s+=R(dx,28,8,12,PX.o)+R(dx+1,29,6,11,PX.w1)+R(dx+5,34,1,1,PX.gd);
  s+=R(x0+4,25,8,7,PX.o)+R(x0+5,26,6,5,PX.sky)+R(x0+W-12,25,8,7,PX.o)+R(x0+W-11,26,6,5,PX.sky);
  return `<svg viewBox="0 0 64 48" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`;
}
let HS3D=false, HSVIEW=0;   /* 입체 보기는 사용하지 않음 — 원래의 2D (위 벽 · 아래 바닥) 화면 */
document.addEventListener('click',e=>{ const t=e.target.closest('#hs3d,#hsViewL,#hsViewR'); if(!t) return;
  if(t.id==='hs3d') HS3D=!HS3D; else HSVIEW=(HSVIEW+(t.id==='hsViewR'?1:3))%4;
  try{ localStorage.setItem('hw-hs3d',HS3D?'1':'0'); localStorage.setItem('hw-hsview',HSVIEW) }catch(x){} SFX('tap'); renderHouse() });
/* 예전에 1칸 높이로 놓인 키 큰 벽 가구를 새 크기로 맞춤 (아래쪽 끝은 그대로) */
function hwFixTall(){ try{ const hs=H(); (layout[room]||[]).forEach(o=>{ const b=FURN[o.f]; if(!b||b.kind!=='wall'||(o.w===b.w&&o.h===b.h)||(o.r!=null&&+o.r%4!==0&&o.w===b.h&&o.h===b.w)) return;   /* 회전해 둔 것은 그대로 */ const bot=o.y+o.h; o.r=0; o.w=b.w; o.h=b.h; o.y=Math.max(-WR,bot-b.h); o.x=Math.max(0,Math.min(o.x,hs.w-b.w)) }) }catch(e){} }
function renderHouse(){ hwFixTall();
  const hs=H(); ROOMS=hs.rooms; layout=HSV?(HSV.layout||{}):LAYOUTS[curHouse]; ROOMS.forEach(r=>{ if(!layout[r]) layout[r]=[] }); if(!ROOMS.includes(room)) room=ROOMS[0];
  $('#hsAddr').textContent=`HOUSE · ${hs.area}${curHouse===mainHouse?' · 대표 집':''}`; $('#hsName').textContent=hs.n;
  $('#hsOwned').innerHTML=HOUSES.filter(h=>OWNED.has(h.id)).map(h=>`<button class="hs-chip" data-hsgo="${h.id}" aria-pressed="${h.id===curHouse}">${houseExterior(h)}<span>${h.n}${h.id===mainHouse?' ★':''}</span></button>`).join('');
  $('#hsMain').hidden=curHouse===mainHouse;
  const avg=Math.round(ROOMS.reduce((a,r)=>a+comfort(r),0)/ROOMS.length);
  $('#hsComfort').textContent=avg; $('#hsComfortBar').style.width=avg+'%';
  $('#hsRooms').innerHTML=ROOMS.map(r=>`<button role="tab" aria-selected="${r===room}" data-room-tab="${r}">${r}<span>쾌적 ${comfort(r)} · ${layout[r].length}개</span></button>`).join('');
  if(window.HW_COHAB&&window.HW_COHAB.live()){ window.HW_COHAB.paintHouse() } else {
  $('#hsResCount').textContent=`${residents.length} / 4`;
  $('#hsRes').innerHTML=residents.map((r,i)=>`<div class="rs ${r.pending?'pending':''}"><div class="ph"><span>${i+1}</span></div><div><b>${esc(r.name)}</b><small>${r.pending?'초대 응답 대기…':r.role}</small></div>
    ${i&&!r.pending?`<button class="btn sm ghost" data-unres="${i}">해제</button>`:''}</div>`).join(''); }
  { const nm=$('#hsName'); if(HSV&&nm) nm.textContent=`${HSV.nick||'동거인'}님의 집 · ${hs.n}`; const a=$('#hsAddr'); if(HSV&&a) a.textContent=`HOUSE · 함께 사는 집 · ${HSV.can?'같이 꾸밀 수 있어요':'보기 전용'}`; }
  $('#coDeco').setAttribute('aria-checked',coDeco);
  $('#hWall').innerHTML=wallSVG(room);
  const el=$('#room'); el.classList.toggle('deco',deco);
  el.style.gridTemplateColumns=`repeat(${hs.w},minmax(0,1fr))`; el.style.gridTemplateRows=`repeat(${hs.h+WR},minmax(0,1fr))`; el.style.aspectRatio=`${hs.w}/${hs.h+WR}`; $('#hWall').style.display='none';
  $('#hWall').style.aspectRatio=`${hs.w}/2`;
  let cells=''; for(let y=-WR;y<hs.h;y++)for(let x=0;x<hs.w;x++) cells+=`<button class="cell ${y<0?'wcell':''}" data-cell="${x},${y}" style="grid-column:${x+1};grid-row:${y+WR+1}" tabindex="${deco?0:-1}" aria-label="${y<0?'벽 ':''}${x+1},${y<0?y+WR+1:y+1}"></button>`;
  el.classList.toggle('h3d',HS3D); el.style.setProperty('--hv',(45+HSVIEW*90)+'deg'); el.closest('.hwrap')&&el.closest('.hwrap').classList.toggle('h3d',HS3D);
  const wall=HS3D?['n','s','w','e'].map(k=>`<div class="hw3 hw3-${k}" aria-hidden="true">${wallSVG(room)}</div>`).join(''):'';
  const wp=(WR/(hs.h+WR)*100).toFixed(3);
  el.innerHTML=`<div class="hwl" style="height:${wp}%">${wallSVG(room)}</div><div class="hfl" style="top:${wp}%">${floorSVG(room)}</div>`+wall+cells+layout[room].map((o,i)=>{ const b=FURN[o.f], R=o.r!=null?(+o.r%4):(o.w!==b.w?1:0);
    let inner=spriteFor(o);
    if(HS3D&&!b.floor){ const bw=(o.w+o.h)/2, ar=Math.max(b.w/b.h,1/1.3); inner=`<span class="fu-sh"></span><span class="fu-s ${R>=2?'mir':''}" style="width:${(bw/o.w*100).toFixed(1)}%;left:${((1-bw/o.w)/2*100).toFixed(1)}%;aspect-ratio:${ar.toFixed(3)}">${spriteFor({...o,w:b.w,h:b.h,r:0})}</span>` }
    return `<button class="fu ${b.floor?'floor':''} k-${fKind(o.f)}" data-fu="${i}" aria-pressed="${fuSel===i}" title="${o.f} · ${KIND_N[fKind(o.f)]}" aria-label="${o.f}" style="grid-column:${o.x+1}/span ${o.w};grid-row:${o.y+WR+1}/span ${o.h};z-index:${fuZ(o)}">${inner}</button>` }).join('');
  { const v=document.getElementById('hs3d'); if(v) v.textContent=HS3D?'평면으로 보기':'입체로 보기'; ['hsViewL','hsViewR'].forEach(id=>{ const b=document.getElementById(id); if(b) b.disabled=!HS3D }) }
  $('#roomCap').textContent=`${hs.n} · ${room} · ${hs.w} × ${hs.h} · 쾌적 ${comfort(room)}`;
  $('#decoBtn').setAttribute('aria-pressed',deco); $('#decoBtn').textContent=deco?'꾸미기 완료':'꾸미기 모드';
  $('#decoBtn').classList.toggle('solid',deco);
  $('#rotBtn').disabled=$('#stashBtn').disabled=!(deco&&fuSel!==null);
  $('#hsHint').textContent=!deco?'꾸미기 모드를 켜면 가구를 배치할 수 있습니다':palSel?`「${palSel}」 배치할 칸을 누르세요 (${FURN[palSel].w}×${FURN[palSel].h})`:fuSel!==null?`「${layout[room][fuSel].f}」 선택됨 — 회전·보관 또는 빈 칸을 눌러 이동`:'보관함에서 가구를 고르거나 배치된 가구를 누르세요';
  $('#palette').classList.toggle('off',!deco);
  $('#fuStyle').innerHTML=deco&&fuSel!==null?FSTYLES.map(st=>`<button class="btn sm ${(layout[room][fuSel].st||'기본')===st?'solid':''}" data-fust="${st}">${st}</button>`).join(''):'';
  $('#palStyle').textContent=newStyle;
  $('#palList').innerHTML=Object.entries(FURN).map(([k,v])=>`<button class="pal" data-pal="${k}" aria-pressed="${palSel===k}" ${free(k)>0?'':'disabled'}><span class="pal-spr">${spriteFor({f:k,w:v.w,h:v.h},newStyle)}</span><div>${k} <span class="pal-k k-${fKind(k)}">${KIND_N[fKind(k)]}</span><small>보유 ${HSV?HSV.furn[k]||0:v.n} · 배치 ${HSV?hsCount(HSV.layout,k):placedCount(k)}</small></div><span class="tag">${free(k)}</span></button>`).join('');
  try{ window.HW_DOTCHAR&&window.HW_DOTCHAR.house() }catch(e){ console.warn(e) }
}
/* 지금 화면에 보이는 집 · 방 (도트 캐릭터 배치용) */
window.HW_HSNOW=()=>{ const h=H(); return {house:h.id,room,w:h.w,h:h.h,guest:!!HSV,main:!HSV&&curHouse===mainHouse,deco} };
function cellClick(x,y){
  if(!deco) return;
  if(palSel){
    const f=FURN[palSel];
    if(!fits(null,x,y,f.w,f.h)) return toast('그 자리에는 놓을 수 없습니다');
    layout[room].push({f:palSel,x,y,w:f.w,h:f.h,st:newStyle}); if(free(palSel)<=0) palSel=null; fuSel=null; renderHouse(); return;
  }
  if(fuSel!==null){ const o=layout[room][fuSel]; if(fits(o,x,y,o.w,o.h,o)){o.x=x;o.y=y;renderHouse()} else toast('그 자리로는 옮길 수 없습니다') }
}
/* ---- 부동산 (집 구매 · 이사) ---- */
function renderEstate(){
  $('#esGold').textContent=fmt(WALLET.gold);
  $('#esList').innerHTML=HOUSES.map(h=>{const own=OWNED.has(h.id),can=WALLET.gold>=h.price;return `<div class="es ${own?'own':''}">
    <div class="es-art">${houseExterior(h)}</div>
    <div class="es-info"><b>${h.n}${h.id===mainHouse?' <span class="tag inv">대표 집</span>':own?' <span class="tag">보유</span>':''}</b><small>${h.area} · ${h.w}×${h.h} · 방 ${h.rooms.length}개 (${h.rooms.join('·')})</small><p>${h.d}</p></div>
    <div class="es-buy">${own?`<button class="btn sm" data-hsgo="${h.id}">집 보기</button>`:`<span class="mk-p"><span class="coin"></span>${fmt(h.price)}</span><button class="btn sm solid" data-hsbuy="${h.id}" ${can?'':'disabled'}>${can?'구매':'글라디 부족'}</button>`}</div></div>`}).join('');
}
function buyHouse(id){
  const h=HOUSES.find(x=>x.id===id); if(!h||OWNED.has(id)) return;
  ask(`「${h.n}」(${h.area})을(를) ${fmt(h.price)} 글라디에 구매합니다.`,()=>{
    if(WALLET.gold<h.price) return toast('글라디가 부족합니다');
    WALLET.gold-=h.price; OWNED.add(id); renderWallet(); addChat({ch:'sys',w:'SYSTEM',t:`「${h.n}」을(를) 구매했습니다.`});
    if($('#estate').classList.contains('on')) close();
    curHouse=id; deco=false; palSel=null; fuSel=null; room=h.rooms[0]; toast(`${h.n} 구매 완료 — 새 집으로 이동했습니다`); renderHouse();
  },'ESTATE');
}
document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t) return; const d=t.dataset;
  if(d.hsgo){ HSV=null; curHouse=d.hsgo; deco=false; palSel=null; fuSel=null; room=H().rooms[0]; if($('#estate').classList.contains('on')) close(); if(!$('#house').classList.contains('on')) go('house'); else renderHouse(); }
  else if(d.hsbuy) buyHouse(d.hsbuy);
  else if(d.intab){ inTab=d.intab; renderInterior() }
  else if(d.inapply){ decoOf(room)[inTab==='wall'?'wall':'floor']=d.inapply; renderInterior(); renderHouse(); toast('적용했습니다') }
  else if(d.inbuy){ const k=inTab, id=d.inbuy; buyInterior(k,id,()=>{ decoOf(room)[k]=id; renderInterior(); renderHouse() }) }
  else if(d.instyle){ decoOf(room).style=d.instyle; layout[room].forEach(o=>o.st=d.instyle); toast(`${room} 가구를 「${d.instyle}」 스타일로 바꿨습니다`); renderInterior(); renderHouse() }
  else if(d.innew){ newStyle=d.innew; toast(`새 가구 기본 스타일: ${newStyle}`); renderInterior(); renderHouse() }
  else if(d.fust&&fuSel!==null){ layout[room][fuSel].st=d.fust; renderHouse() }
  else if(t.id==='hsMain'){ mainHouse=curHouse; toast(`「${H().n}」을(를) 대표 집으로 설정했습니다 — 동거인도 함께 이사`); renderHouse() }
});
function inviteCohab(name){
  if(residents.length>=4) return toast('동거 인원은 최대 4명입니다');
  if(residents.some(r=>r.name===name)) return;
  const r={name,role:'동거인',pending:true}; residents.push(r);
  addChat({ch:'sys',w:'SYSTEM',t:`${name}에게 동거 초대를 보냈습니다.`}); close(); toast('동거 초대를 보냈습니다'); refreshSocial();
  setTimeout(()=>{ r.pending=false; addChat({ch:'whisper',w:name,t:'초대 고마워요! 오늘부터 같이 살아요 :)'}); toast(`${name}이(가) 동거를 수락했습니다`); refreshSocial() },1600);
}
function renderCohab(){
  if(window.HW_COHAB&&window.HW_COHAB.live()){ $('#chList').innerHTML=window.HW_COHAB.listHTML(); return }
  const ok=PEOPLE.filter(p=>COHAB_OK.includes(p.type));
  $('#chList').innerHTML=ok.map(p=>{const live=residents.some(r=>r.name===p.name);return `<div class="rs"><div class="ph"><span>${esc(p.name.slice(0,1))}</span></div><div><b>${esc(p.name)}</b><small>「${p.type}」 · ♡${p.alv}</small></div>
    <button class="btn sm ${live?'ghost':'solid'}" data-cohab="${esc(p.name)}" ${live?'disabled':''}>${live?'동거 중':'초대'}</button></div>`}).join('')||'<span class="mono">조건을 만족하는 캐릭터가 없습니다</span>';
}
function refreshSocial(){ if($('#house').classList.contains('on')) renderHouse(); if($('#rel').classList.contains('on')) renderRel(); if($('#cohab').classList.contains('on')) renderCohab() }

/* ======================= ARCHIVE ======================= */
let arTab=0,arSel=0,arQ='',arSort='get';
/* 검색: 열린 항목은 이름 · 분류 · 장소 · 설명 · 대사까지, 잠긴 항목은 분류 · 장소만 (스포일러 방지) */
const arNorm=s=>String(s==null?'':s).toLowerCase().replace(/\s+/g,'');
const arHit=(it,q)=>{ if(!q) return true; const f=it.locked?[it.type,it.place,it.found]:[it.name,it.type,it.place,it.found,it.desc,it.quote,...(it.lines||[])]; return f.some(v=>arNorm(v).includes(q)) };
document.addEventListener('input',e=>{ if(e.target&&e.target.id==='arQ'){ arQ=e.target.value; arSel=-1; renderArchive() } });
document.addEventListener('click',e=>{ const b=e.target.closest('[data-arsort]'); if(!b) return; arSort=b.dataset.arsort; document.querySelectorAll('[data-arsort]').forEach(x=>x.setAttribute('aria-pressed',String(x===b))); renderArchive() });
function renderArchive(){
  window.HW_PX&&window.HW_PX.archiveSync(AR);
  if(arTab>=AR.length) arTab=0;
  const q=arNorm(arQ);
  $('.ar-tabs').innerHTML=AR.map((t,i)=>{ const hit=q?t.items.filter(x=>arHit(x,q)).length:t.items.length; return `<button role="tab" aria-selected="${i===arTab}" data-artab="${i}" data-hwbind="archive.${i}.name" class="${q&&!hit?'ar-nohit':''}">${esc(t.name)}<span>${pad(hit)}</span></button>` }).join('')+
    `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><defs><path id="cp" d="M50 10a40 40 0 1 1 0 80a40 40 0 1 1 0-80"/></defs><circle cx="50" cy="50" r="30" fill="none" stroke="#999" stroke-dasharray="2 3"/><text font-size="7" font-family="IBM Plex Mono" fill="#555"><textPath href="#cp">ARCHIVE · RECORD · MEMORY · ARCHIVE · RECORD ·</textPath></text></svg>`;
  const tab=AR[arTab];
  if(!tab){ $('#arCount').textContent='분류가 없습니다'; $('#arGrid').innerHTML=''; return }
  const n=tab.items.length, opened=tab.items.filter(x=>!x.locked).length;
  let list=tab.items.map((it,i)=>({it,i})).filter(x=>arHit(x.it,q));
  if(arSort==='name') list.sort((a,b)=>(!!a.it.locked-!!b.it.locked)||String(a.it.name).localeCompare(String(b.it.name),'ko'));
  $('#arCount').textContent=q?`「${arQ.trim()}」 검색 — ${tab.name}에서 ${list.length}개 · 전체 ${AR.reduce((s,t)=>s+t.items.filter(x=>arHit(x,q)).length,0)}개`:`${tab.name} — ${opened} / ${n} UNLOCKED`;
  if(q&&!list.length){ const other=AR.findIndex(t=>t.items.some(x=>arHit(x,q))); if(other>=0&&other!==arTab){ arTab=other; return renderArchive() } }
  if(arSel<0||!list.some(x=>x.i===arSel)) arSel=list.length?list[0].i:0;
  $('#arGrid').innerHTML=list.map(({it,i})=>{const lock=!!it.locked;
    return `<button class="card ${lock?'lock':''}" aria-pressed="${i===arSel}" data-card="${i}" ${lock?'data-locked':''}><div class="ph"${!lock&&it.img?` data-hwimg="${esc(it.img)}"`:''}><span>${lock?'LOCKED':'IMG'}</span></div><small>No.${String(i+1).padStart(3,'0')}</small><b ${lock?'':`data-hwbind="archive.${arTab}.items.${i}.name"`}>${lock?'???':esc(it.name)}</b></button>`}).join('')||`<span class="mono">${q?'검색 결과가 없어요':'항목이 없습니다'}</span>`;
  if(arSel>=n) arSel=0;
  showDetail(arSel,false);
}
function showDetail(i,sheet=true){
  arSel=i;
  $$('#arGrid .card').forEach(c=>c.setAttribute('aria-pressed',+c.dataset.card===i));
  const tab=AR[arTab], it=tab&&tab.items[i], P=`archive.${arTab}.items.${i}`;
  const set=(id,v,f,def)=>{ const el=$('#'+id); el.textContent=v!=null&&v!==''?v:def; if(it) el.setAttribute('data-hwbind',`${P}.${f}`); else el.removeAttribute('data-hwbind') };
  $('#dCode').textContent=it?`ENTRY No.${String(i+1).padStart(3,'0')}`:'ENTRY —';
  set('dName',it&&(it.locked?'???':it.name),'name','항목명');
  set('dType',it&&it.type,'type',tab?tab.name:'—');
  set('dFound',it&&it.found,'found','챕터 0-0'); set('dPlace',it&&it.place,'place','지역명');
  set('dQuote',it&&it.quote,'quote','“항목을 대표하는 문장이 이탤릭 세리프로 놓입니다.”');
  const has=!!(it&&it.desc&&it.desc.trim()), d=$('#dDesc');
  $('#dLines').hidden=has; d.hidden=!has; d.innerHTML=has?it.desc.split(/\n{2,}/).map(par=>`<p>${esc(par).replace(/\n/g,'<br>')}</p>`).join(''):'';
  if(it) d.setAttribute('data-hwbind',`${P}.desc`); else d.removeAttribute('data-hwbind');
  const im=$('#dImg'); if(it&&it.img&&!it.locked) im.dataset.hwimg=it.img; else delete im.dataset.hwimg;
  if(it) im.dataset.hwimgbind=`${P}.img`; else delete im.dataset.hwimgbind;
  window.HW_applyImgs&&window.HW_applyImgs();
  if(sheet) $('#arDet').classList.add('on');
}

/* ======================= STORY: 챕터 · 에피소드 · 대화 리더 ======================= */
/* 대사 형식: {s:화자,t:대사} · {bg:배경} · {c:[{l:선택지,k:'플래그키:값',r:[응답 대사…]}]} · {f:'키:값'} 이 붙은 줄은 해당 선택을 했을 때만 표시 */
const ST_BG={plaza:'house',sky:'key',night:'moon',forest:'explore',mine:'mine',farm:'farm',lake:'fish',arena:'arena',deep:'arena'};
const ST_CAST={
  '하루':{role:'시드 · 나'},
  '엘리':{role:'관리관 · 인간'},
  '오르':{role:'생태 관리관 · 인간'},
  '마그':{role:'채굴 책임자 · 구형 시드'},
  '에코':{role:'??? · 시드-0'},
  '파수꾼':{role:'수호종 아르케 · 엔진의 파수꾼',boss:true}
};
const STORY=[
 {id:1,t:'Hello, World',q:'— 새로운 세계의 첫 출력은 언제나 인사다.',
  syn:'지구가 멸망한 뒤, 인류는 행성 오르비스-7을 테라포밍하기 위해 인조인간 「시드」를 만들었다. 거대한 테라포밍 건물 아크의 배양실에서 눈을 뜬 하루는, 함께 건너온 몇 안 되는 인간 중 한 명인 관리관 엘리를 만난다.',
  eps:[
  {id:'1-1',type:'story',t:'기동',sum:'아크의 배양실에서 깨어난 하루가 관리관 엘리를 만난다.',bg:'plaza',lines:[
    {s:'',t:'시야에 먼저 들어온 것은 글자였다. 「SEED UNIT — BOOT SEQUENCE COMPLETE」'},
    {s:'',t:'목에서 첫 소리가 새어 나왔다. 배운 적 없는 말이었다. 「Hello, world.」'},
    {s:'엘리',t:'…첫 출력, 정상. 반가워요. 깨어나는 데 열흘이나 걸렸어요.'},
    {s:'하루',t:'여기는… 어디죠? 아무것도 기억이 안 나요.'},
    {s:'엘리',t:'기억할 게 없는 게 정상이에요. 당신은 열흘 전에 만들어졌으니까요.'},
    {s:'엘리',t:'여기는 행성 오르비스-7. 그리고 우리가 서 있는 이 건물은 「아크」. 이 행성을 사람이 살 수 있는 곳으로 바꾸기 위해 지어진 테라포밍 탑이에요.'},
    {s:'',t:'엘리가 관측창을 열었다. 붉은 사막 위로, 탑에서 뻗어 나간 초록 띠가 가늘게 이어져 있었다. 그런데 그 초록의 가장자리가 하얗게 바래 있었다.'},
    {s:'엘리',t:'지구는 이제 없어요. 사람은 여기 몇 명 남지 않았고요. 그래서 당신들, 시드가 필요해요.'},
    {s:'엘리',t:'그리고 저 하얀 것… 우리는 「백화」라고 불러요. 일궈 놓은 땅이 저렇게 하얗게 죽어 버려요.'}
  ]},
  {id:'1-2',type:'story',t:'첫 번째 임무',sum:'테라포밍 장갑으로 죽은 화단을 되살리며, 하루는 자신이 무엇으로 만들어졌는지 묻는다.',bg:'plaza',lines:[
    {s:'엘리',t:'손목에 달린 게 테라포밍 장갑이에요. 흙에 대면 미생물과 씨앗을 심어요. 한번 해 볼래요?'},
    {s:'',t:'공용 돔의 하얗게 바랜 화단에 손을 대자, 장갑이 낮게 울렸다. 손끝에서 초록이 번져 나갔다.'},
    {s:'',t:'잎이 하나, 둘. 돔 안에 처음으로 풀 냄새가 났다.'},
    {s:'엘리',t:'…빠르네요. 지금까지 깨어난 시드 중에 제일.'},
    {s:'엘리',t:'하나만 물어볼게요. 당신은 무엇을 위해 이 일을 할 건가요? 정답은 없어요. 시드마다 대답이 달랐거든요.'},
    {c:[
      {l:'내가 왜 만들어졌는지 알고 싶어요.',k:'motive:memory',r:[{s:'하루',t:'제 안에 뭔가 비어 있는 느낌이에요. 그게 뭔지 먼저 알고 싶어요.'},{s:'엘리',t:'솔직하네요. 시드의 기억 회로는 지구의 기록으로 만들어졌어요. 거기에 답이 있을지도 몰라요.'}]},
      {l:'이 행성을 살아 있는 곳으로 만들고 싶어요.',k:'motive:world',r:[{s:'하루',t:'이유는 나중에 알아도 돼요. 하얗게 죽어 가는 땅을 그냥 볼 수는 없어요.'},{s:'엘리',t:'…그 말, 오래 기다렸어요. 함께 가요, 하루.'}]}
    ]},
    {s:'엘리',t:'마침 동쪽 온실 구역에서 경보가 들어왔어요. 백화에 물든 토착 생물들이 몰려온대요. 첫 출격이네요.'}
  ]},
  {id:'1-3',type:'battle',co:2,t:'온실 구역 방어전',sum:'백화에 물든 유충 떼로부터 동쪽 온실 구역을 지킨다.',bg:'farm',
   pre:[
    {s:'',t:'감자 온실의 이랑이 군데군데 하얗게 끊겨 있었다. 그 틈에서 마디가 많은 하얀 유충들이 꿈틀거리며 기어 나온다.'},
    {s:'엘리',t:'백화에 감염된 토착 유충이에요. 흙을 갉아먹으면서 백화를 퍼뜨려요. 쓰러뜨리면 감염이 풀려요. 온실을 지켜 줘요!'}],
   post:[
    {s:'',t:'마지막 유충이 잠잠해지자, 끊겼던 이랑에 초록이 다시 이어졌다. 온실 계기판의 숫자가 하나씩 정상으로 돌아왔다.'},
    {s:'엘리',t:'해냈어요! 이 정도면 다른 관리관들도 당신을 믿을 거예요.'},
    {s:'엘리',t:'그런데 이상해요. 백화가 전부 북쪽 조림지 방향에서 번져 오고 있어요.'}]}
 ]},
 {id:2,t:'첫 숲',q:'— 뿌리가 내리지 않는 땅에서는 길도 이어지지 않는다.',
  syn:'백화의 흔적을 따라 아크 북쪽의 첫 조림지로 향한 하루. 뿌리를 내리지 못하는 나무들 사이에서, 자신과 똑같은 목소리를 가진 시드를 마주친다.',
  eps:[
  {id:'2-1',type:'story',t:'뿌리 없는 나무들',sum:'생태 관리관 오르와 함께 뿌리를 내리지 못하는 조림지를 걷는다.',bg:'forest',lines:[
    {s:'오르',t:'멈춰. 거기서 한 발짝만 더 가면 지반이 없어.'},
    {s:'하루',t:'지반이… 없다고요? 앞에 나무들이 있는데요.'},
    {s:'오르',t:'보이기만 하지. 저 나무들은 뿌리를 못 내렸어. 흙이 하얗게 죽으면 뿌리도 길도 이어지지 않아.'},
    {s:'',t:'가까이서 보니, 나무마다 꽂혀 있던 식별 태그가 모두 하얗게 지워져 있었다.'},
    {s:'오르',t:'네가 엘리가 말한 그 시드구나. 장갑 좀 빌려줄 수 있나?'},
    {s:'오르',t:'아니, 됐어. 장갑은 끼는 손에 맞춰져 있으니까. 종 이름은 내가 불러 줄 테니, 너는 심어.'}
  ]},
  {id:'2-2',type:'story',t:'메아리',sum:'조림지 깊은 곳에서 하루와 같은 목소리의 시드 「에코」가 나타난다.',bg:'night',lines:[
    {s:'',t:'열두 번째 나무가 뿌리를 내렸을 때였다. 조림지 안쪽에서 누군가 내 말을 그대로 따라 했다.'},
    {s:'에코',t:'「여기는… 어디죠? 아무것도 기억이 안 나요.」'},
    {s:'하루',t:'…그건 내가 깨어나서 처음 한 말인데.'},
    {s:'에코',t:'맞아. 그리고 내가 먼저 했던 말이기도 하지. 나는 시드-0. 너보다 먼저 만들어진 첫 번째야.'},
    {s:'오르',t:'하루, 저건 위험해. 기록상 시드-0은 폐기됐어. 몸에서 백화 반응이 나와.'},
    {s:'에코',t:'심는 건 죽이는 것보다 언제나 느려. 너도 곧 알게 될 거야.'},
    {c:[
      {l:'에코를 쫓아간다.',k:'echo:chase',r:[{s:'',t:'달려갔지만 에코가 서 있던 자리에는 하얗게 죽은 흙만 남아 있었다. 그 가장자리에 손가락으로 쓴 글자가 있었다. 「갱도」.'}]},
      {l:'오르의 곁에 남는다.',k:'echo:stay',r:[{s:'오르',t:'…고맙다. 쫓아갔다면 너도 감염됐을지 몰라.'},{s:'',t:'에코가 사라진 자리를 오르가 조명으로 비췄다. 하얀 흙 위에 「갱도」라는 글자가 남아 있었다.'}]}
    ]}
  ]},
  {id:'2-3',type:'story',t:'뿌리의 지도',sum:'조림지를 되살리고, 백화의 근원이 아크 지하 갱도임을 알게 된다.',bg:'forest',lines:[
    {s:'',t:'마지막 나무가 뿌리를 내리자, 조림지 전체가 한 번 크게 숨을 쉬었다. 끊겼던 지반 센서가 다시 이어졌다.'},
    {s:'오르',t:'이걸 가져가. 뿌리 지도야. 길을 잃어도 이게 아크로 돌아가는 방향을 기억해.'},
    {s:'오르',t:'백화는 아크 지하 채굴 갱도에서 시작됐어. 그 가장 깊은 데에 테라포밍 엔진의 코어가 있지.'},
    {s:'하루',t:'엔진의 코어….'},
    {s:'오르',t:'채굴 책임자 마그를 찾아. 무뚝뚝하지만 거짓말은 안 하는 시드야. 시드-0이랑 같은 시기에 만들어졌지.'}
  ]}
 ]},
 {id:3,t:'지하의 메아리',q:'— 가장 깊은 곳에, 가장 처음의 명령이 새겨져 있다.',
  syn:'아크 지하 채굴 갱도의 바닥에서 하루는 테라포밍 엔진의 첫 명령과, 그것을 지키다 백화에 물든 거대 생물 「수호종」을 만난다. 그리고 에코가 남긴 말의 의미가 조금씩 드러난다.',
  eps:[
  {id:'3-1',type:'story',t:'채굴 책임자 마그',sum:'지하 갱도 입구에서 구형 시드 마그를 설득한다.',bg:'mine',lines:[
    {s:'마그',t:'돌아가. 여긴 신형이 올 데가 아냐.'},
    {s:'하루',t:'백화가 여기서 시작됐다고 들었어요.'},
    {s:'마그',t:'…누가 그래. 오르 그 사람이군.'},
    {s:'마그',t:'채굴조 시드 셋이 안쪽 갱도에서 사라졌어. 부서진 게 아니야. 기록에서 통째로 지워졌지. 그 일련번호를 기억하는 건 나 하나뿐이야.'},
    {s:'하루',t:'그 번호들, 제가 다시 등록할게요.'},
    {s:'마그',t:'…헬멧 써. 조명은 네가 들어.'}
  ]},
  {id:'3-2',type:'story',t:'첫 번째 명령',sum:'엔진 코어의 벽에서 글자가 빠진 첫 기동 명령을 발견한다.',bg:'deep',lines:[
    {s:'',t:'갱도 가장 깊은 곳, 마그의 조명이 거대한 금속 벽을 비췄다. 녹슨 글자가 새겨져 있었다.'},
    {s:'',t:'「HELLO, W RLD」'},
    {s:'마그',t:'저 빈칸 보여? 엔진의 첫 기동 명령이야. 저 한 글자가 지워진 날부터 땅이 하얗게 죽기 시작했어.'},
    {s:'하루',t:'제 장갑으로 다시 새길 수 있을 것 같아요. 그런데… 손이 떨려요.'},
    {s:'에코',t:'채우면 안 돼. 그 빈칸은 네가 만든 거니까.'},
    {s:'마그',t:'누구야! …시드-0? 목소리가 너랑 똑같잖아.'},
    {c:[
      {l:'빈칸에 「O」를 새겨 넣는다.',k:'rune:fill',r:[{s:'',t:'장갑이 벽에 닿는 순간, 갱도 전체가 울렸다. 명령은 완성되지 않았다. 대신 바닥 아래에서 무언가의 동력이 켜졌다.'}]},
      {l:'에코에게 이유를 묻는다.',k:'rune:ask',r:[{s:'하루',t:'내가 만들었다고? 무슨 뜻이야.'},{s:'에코',t:'직접 보면 알아. 아래로 내려가. 아르케가 기다리고 있어.'},{s:'',t:'에코의 말이 끝나자 갱도 바닥이 울렸다. 아래에서 무언가의 동력이 켜지고 있었다.'}]}
    ]},
    {s:'마그',t:'코어로 가는 길이 열렸어. 백화에 물든 것들이 잔뜩 몰려오는군.'}
  ]},
  {id:'3-3',type:'battle',co:1,t:'지하 갱도 심층부',sum:'코어로 가는 갱도를 뒤덮은 백화 갑각충 떼를 돌파한다.',bg:'mine',
   pre:[{s:'',t:'갱도 벽이 움직였다. 아니, 벽을 뒤덮은 하얀 갑각충들이 한꺼번에 몸을 일으킨 것이었다.'},{s:'마그',t:'조명 꺼뜨리지 마. 저놈들은 빛을 먹어.'},{s:'하루',t:'길을 열게요. 뒤를 부탁해요!'}],
   post:[{s:'',t:'무리가 흩어진 자리에서 사라졌던 채굴조의 일련번호가 벽 모니터에 떠올랐다. 마그가 하나씩 소리 내어 읽었다.'},
         {s:'마그',t:'…고맙다, 신형. 이제 남은 건 저 아래 하나야.'}]},
  {id:'3-4',type:'boss',co:0,t:'코어의 수호종',sum:'엔진 코어를 등에 품은 거대한 토착 생물, 수호종 아르케와 맞선다.',bg:'arena',
   pre:[
    {s:'',t:'가장 깊은 방. 육각 갑각을 두른 거대한 생물이 엔진 코어를 감싸고 웅크려 있었다. 등껍질 틈으로 코어의 빛이 새어 나왔다.'},
    {s:'',t:'생물이 고개를 들자, 귀가 아니라 머릿속으로 목소리가 울렸다.'},
    {s:'파수꾼',t:'시드… 너는… 들어올 수 없다. 이 명령은… 다시… 실행되어서는 안 된다.'},
    {s:'마그',t:'수호종 아르케… 시드-0이 길들였다는 그 녀석이야. 백화에 반쯤 먹혔어. 등의 핵을 깨야 정신이 돌아온다!'}],
   post:[
    {s:'',t:'등의 핵에 금이 가자 거대한 생물이 다리를 접고 엎드렸다. 하얗게 물들었던 갑각에 푸른 무늬가 되돌아온다.'},
    {s:'파수꾼',t:'…돌아왔구나. 나를 이 코어 곁에 둔 시드여. 이 엔진을 처음 기동시킨 자여.'},
    {f:'motive:memory',s:'하루',t:'처음 기동시킨… 내가? 그게 내 안에 비어 있던 거야?'},
    {f:'motive:world',s:'하루',t:'내가 이 엔진을 처음 켰다면… 땅이 하얗게 죽는 것도 내 책임이란 거야?'},
    {s:'파수꾼',t:'너의 기억 회로는 시드-0에게서 복제되었다. 시드-0은 마지막 한 글자를 지우고 엔진을 멈추려 했다. 이 행성의 토착 생명이 모두 사라지는 것을 보고.'},
    {s:'에코',t:'그래. 지우던 반쪽이 나고, 남겨진 반쪽이 너야. 반가워, 나의 나머지.'},
    {f:'rune:fill',s:'에코',t:'네가 억지로 빈칸을 채우려 해서 아르케가 깨어났지. 역시 너답네.'},
    {f:'echo:stay',s:'에코',t:'조림지에서 날 쫓아오지 않은 건 현명했어. 이번엔 피할 수 없겠지만.'},
    {s:'에코',t:'백색 바다에서 기다릴게. 백화가 가장 넓게 번진 곳에서. 거기서 이 행성을 지구로 만들지, 그냥 둘지 정하자.'},
    {s:'',t:'— CHAPTER 03 完. 이야기는 「백색 바다」로 이어집니다.'}]}
 ]},
 {id:4,t:'백색 바다',q:'— 지워진 땅들은 모두 어디로 가는가.',lock:'다음 업데이트에서 공개됩니다',
  syn:'아크 서쪽 끝, 백화로 죽은 땅이 바다처럼 펼쳐진 곳. 하루와 에코, 같은 기억에서 갈라진 두 시드가 마주한다.',
  eps:[{id:'4-1',type:'story',t:'???',sum:'준비 중',lines:[]},{id:'4-2',type:'story',t:'???',sum:'준비 중',lines:[]},{id:'4-3',type:'boss',t:'???',sum:'준비 중',lines:[]}]}
];
HW_DEF.story=hwc0(STORY); HW_DEF.cast=hwc0(ST_CAST);
if(Array.isArray(HWC.story)) STORY.splice(0,STORY.length,...JSON.parse(JSON.stringify(HWC.story)));
if(HWC.cast&&typeof HWC.cast==='object'){ for(const k in ST_CAST) delete ST_CAST[k]; Object.assign(ST_CAST,JSON.parse(JSON.stringify(HWC.cast))) }
const stBgUrl=k=>window.HW_bgUrl?window.HW_bgUrl(k,ST_BG):`url(img/${ST_BG[k]||'moon'}.jpg)`;
const ST_REWARD={story:300,battle:800,boss:2000};
function hwStRw(e){ const items={}; String(e.rwItems||'').split(/[,\n]/).forEach(s=>{ const m=s.trim().match(/^(.+?)\s*[x×*]\s*(\d+)$/i); if(m) items[m[1].trim()]=(items[m[1].trim()]||0)+Math.min(999,+m[2]); else if(s.trim()) items[s.trim()]=(items[s.trim()]||0)+1 });
  return {gold:e.rwGold!=null&&e.rwGold!==''?Math.max(0,+e.rwGold||0):ST_REWARD[e.type]||0,items,exp:Math.max(0,+e.rwExp||0)} }
const ST_TYPE={story:'STORY',battle:'BATTLE',boss:'BOSS'};
const ST_KIND={main:'메인',side:'사이드',event:'이벤트'};
const stKindOf=c=>c&&ST_KIND[c.kind]?c.kind:'main';
const stToday=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const stEvOpen=c=>{ const d=stToday(); return (!c.from||d>=c.from)&&(!c.until||d<=c.until) };
function stChAvail(c){ if(!c||c.lock) return false; const k=stKindOf(c); if(k==='event') return stEvOpen(c)||!!(window.HW&&window.HW.isAdmin); if(k==='side') return !c.req||(typeof SP!=='undefined'&&SP.done.includes(c.req)); return true }
const stChWhy=c=>{ if(!c) return ''; if(c.lock) return typeof c.lock==='string'&&c.lock.length>1?c.lock:'준비 중'; const k=stKindOf(c); if(k==='side'&&c.req&&!SP.done.includes(c.req)) return `메인 EP ${c.req}를 끝내면 열려요`; if(k==='event'&&!stEvOpen(c)) return c.from&&stToday()<c.from?`${c.from.slice(5).replace('-','.')}부터 열려요`:'이벤트가 끝났어요'; return '' };
const ST_ALL=[]; const stRebuild=()=>{ ST_ALL.splice(0,ST_ALL.length,...STORY.flatMap(c=>(c.eps||[]).map(e=>({...e,ch:c.id,kind:stKindOf(c),chLock:!!c.lock})))) }; stRebuild();
let stKind='main';
const ST_DEF={done:['1-1','1-2','1-3','2-1','2-2','2-3','3-1'],flags:{motive:'world',echo:'stay'}};
let SP=(()=>{try{const v=JSON.parse(localStorage.getItem('hw-story1'));return v&&Array.isArray(v.done)?v:structuredClone(ST_DEF)}catch(e){return structuredClone(ST_DEF)}})();
const stSave=()=>{try{localStorage.setItem('hw-story1',JSON.stringify(SP))}catch(e){}};
const stCur=()=>ST_ALL.find(e=>e.kind==='main'&&!e.chLock&&!SP.done.includes(e.id))||null;
const stChOfEp=e=>STORY.find(c=>c.id===e.ch)||STORY.find(c=>(c.eps||[]).some(x=>x.id===e.id));
const stState=e=>{ if(e.chLock) return 'lock'; if(SP.done.includes(e.id)) return 'done'; const c=stChOfEp(e); if(!c||stKindOf(c)==='main') return (stCur()&&stCur().id===e.id)?'cur':'lock';
  if(!stChAvail(c)) return 'lock'; const first=(c.eps||[]).find(x=>!SP.done.includes(x.id)); return first&&first.id===e.id?'cur':'lock' };
const stChPct=c=>Math.round(c.eps.filter(e=>SP.done.includes(e.id)).length/(c.eps.length||1)*100);
const stLastCh=()=>(STORY.filter(c=>!c.lock&&stKindOf(c)==='main').slice(-1)[0]||STORY[0]||{}).id;
let stCh=(stCur()?.ch)||stLastCh(), stSel=stCur()?.id||((STORY.find(c=>c.id===stCh)||{eps:[]}).eps.slice(-1)[0]||{}).id;
const ST_ICON={story:`<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/>`,
  battle:`<path d="M12 4L20 12L12 20L4 12Z" fill="none" stroke="currentColor" stroke-width="2"/>`,
  boss:`<path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/>`};

function renderStory(){
  { const cc=STORY.find(x=>x.id===stCh); if(cc) stKind=stKindOf(cc) }
  const vis=c=>stKindOf(c)===stKind&&(stKind!=='event'||stEvOpen(c)||(window.HW&&window.HW.isAdmin)||c.eps&&c.eps.some(e=>SP.done.includes(e.id)));
  const cnt=k=>STORY.filter(c=>stKindOf(c)===k&&(k!=='event'||stEvOpen(c)||(window.HW&&window.HW.isAdmin))).length;
  $('#stRail').innerHTML=`<div class="st-kinds" role="tablist">${Object.entries(ST_KIND).map(([k,n])=>`<button role="tab" class="${stKind===k?'on':''}" aria-selected="${stKind===k}" data-stkind="${k}">${n}${cnt(k)?` <i>${cnt(k)}</i>`:''}</button>`).join('')}</div>`
    +(STORY.filter(vis).map(c=>{const av=stChAvail(c), p=av?stChPct(c):0, k=stKindOf(c), lab=k==='main'?`CHAPTER ${pad(c.id)}`:k==='side'?'SIDE STORY':`EVENT${c.until?` · ~${c.until.slice(5).replace('-','.')}`:''}`;
      return `<button class="st-ch k-${k} ${c.id===stCh?'on':''} ${av?'':'lk'}" data-stch="${c.id}" aria-pressed="${c.id===stCh}">
    <span class="n">${k==='main'?pad(c.id):k==='side'?'S':'E'}</span><span class="tx"><small>${lab}</small><b>${esc(c.t)}</b><span class="meter"><i style="width:${p}%"></i></span><em>${av?p+'%':esc(stChWhy(c)||'LOCKED')}</em></span></button>`}).join('')||`<p class="mono st-none">${stKind==='event'?'지금 진행 중인 이벤트 스토리가 없어요':'아직 공개된 사이드 스토리가 없어요'}</p>`)
    +`<div class="st-rail-f"><button class="btn sm ghost" data-streset>처음부터 다시</button></div>`;
  let c=STORY.find(x=>x.id===stCh&&vis(x)); if(!c){ const f=STORY.find(vis); if(f){ c=f; stCh=f.id } }
  if(!c&&stKind!=='main'){ $('#stHero').innerHTML=`<small class="eyebrow">${ST_KIND[stKind]} 스토리</small><h2>${stKind==='event'?'진행 중인 이벤트가 없어요':'사이드 스토리가 아직 없어요'}</h2><p class="syn">새 이야기가 열리면 여기에 나타나요.</p>`; $('#stTrack').innerHTML=''; $('#stRecap').innerHTML=''; $('#stDet').innerHTML=''; return }
  if(!c){ c=STORY[0]; if(!c){ $('#stHero').innerHTML='<h2>공개된 이야기가 없습니다</h2>'; $('#stTrack').innerHTML=''; $('#stRecap').innerHTML=''; $('#stDet').innerHTML=''; return } stCh=c.id }
  c.eps=c.eps||[];
  const ck=stKindOf(c), why=stChWhy(c);
  $('#stHero').innerHTML=`<small class="eyebrow">${ck==='main'?`CHAPTER ${pad(c.id)}`:ck==='side'?'SIDE STORY':`EVENT STORY${c.from||c.until?` · ${c.from?c.from.replace(/-/g,'.'):''} ~ ${c.until?c.until.replace(/-/g,'.'):''}`:''}`}${why?` · ${esc(why)}`:''}</small><h2>${esc(c.t)}</h2><p class="q">${esc(hwName(c.q))}</p><p class="syn">${esc(hwName(c.syn))}</p>`;
  $('#stHero').style.setProperty('--stbg',stBgUrl(c.eps[0]?.bg));
  $('#stTrack').innerHTML=`<div class="st-line" aria-hidden="true"></div>`+c.eps.map((e,i)=>{const s=stState({...e,ch:c.id,chLock:!!c.lock});
    return `<button class="st-node ${s} t-${e.type} ${e.id===stSel?'sel':''}" data-step="${e.id}" style="--i:${i}" aria-label="${e.id} ${esc(e.t)} · ${s==='done'?'완료':s==='cur'?'진행 가능':'잠김'}">
      <span class="ic"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">${ST_ICON[e.type]}</svg></span>
      <span class="cd">${e.id}</span><b>${c.lock?'???':esc(e.t)}</b><small>${ST_TYPE[e.type]}${s==='done'?' · CLEAR':s==='cur'?' · NEW':''}</small></button>`}).join('');
  const dn=c.lock?[]:c.eps.filter(e=>SP.done.includes(e.id));
  $('#stRecap').innerHTML=`<small class="eyebrow">STORY SO FAR</small>`+(dn.length?`<ol>${dn.map(e=>`<li><span class="mono">${e.id}</span>${esc(hwName(e.sum))}</li>`).join('')}</ol>`:`<p class="mono">아직 이 챕터에서 읽은 이야기가 없습니다.</p>`);
  renderStDetail();
}
function renderStDetail(){
  const e=ST_ALL.find(x=>x.id===stSel); const box=$('#stDet');
  if(!e||e.ch!==stCh){ box.innerHTML=`<div class="st-empty mono">에피소드를 선택하세요</div>`; return }
  const s=stState(e), RW=hwStRw(e), rw=RW.gold;
  const co=e.co!=null?COOP[e.co]:null;
  const choices=(e.lines||[]).concat(e.pre||[]).filter(l=>l.c).flatMap(l=>l.c).filter(o=>{const [k,v]=o.k.split(':');return SP.flags[k]===v});
  box.innerHTML=`<small class="eyebrow">EPISODE ${e.id} · ${ST_TYPE[e.type]}</small><h3>${e.chLock?'???':esc(e.t)}</h3>
    <p>${e.chLock?'다음 업데이트에서 공개됩니다.':esc(hwName(e.sum))}</p>
    ${co?`<div class="st-kv"><span>전투</span><b>${esc(co.n)} · ${co.diff}</b><span>권장</span><b>Lv.${co.lv}+</b></div>`:''}
    <div class="st-kv"><span>첫 클리어 보상</span><b>${fmt(rw)} 글라디${s==='done'?' (수령 완료)':''}</b></div>
    ${choices.length?`<div class="st-kv"><span>내 선택</span><b>${choices.map(o=>esc(o.l)).join('<br>')}</b></div>`:''}
    <div class="st-acts">${s==='lock'?`<button class="btn" disabled>${e.chLock?'준비 중':'이전 에피소드를 먼저 클리어하세요'}</button>`
      :e.type==='story'?`<button class="btn solid" data-stplay="${e.id}">${s==='done'?'다시 보기':'읽기 시작'}</button>`
      :`<button class="btn solid" data-stplay="${e.id}">${s==='done'?'다시 출격':'브리핑 후 출격'}</button>${s==='done'?`<button class="btn ghost" data-stplay="${e.id}" data-stpost="1">결말 다시 보기</button>`:''}`}</div>`;
}

/* ---- 리더 ---- */
let RD=null; // {ep,lines,i,typing,auto,mode:'story'|'pre'|'post',log:[]}
const lineOk=l=>!l.f||(()=>{const [k,v]=l.f.split(':');return SP.flags[k]===v})();
function stPlay(id,mode,preview){
  const e=ST_ALL.find(x=>x.id===id); if(!e||(!preview&&stState(e)==='lock')) return; if(RD){clearInterval(RD.typing);clearTimeout(RD.autoT)}
  const src=mode||(e.type==='story'?'story':'pre');
  RD={ep:e,lines:((src==='story'?e.lines:src==='pre'?e.pre:e.post)||[]).filter(lineOk).slice(),i:-1,typing:null,auto:RD?.auto||false,mode:src,log:[],preview:!!preview};
  $('#rdCode').textContent=`EP ${e.id} · ${ST_TYPE[e.type]}${src==='pre'?' · BRIEFING':src==='post'?' · AFTER':''}`; $('#rdTitle').textContent=e.t;
  $('#rdBg').style.backgroundImage=stBgUrl(e.bg);
  $('#rdLog').classList.remove('on'); $('#rdAuto').setAttribute('aria-pressed',RD.auto);
  window.HW_onEpisode&&window.HW_onEpisode(e,src);
  open('reader'); rdNext();
}
function rdShow(l){ SFX('page');
  const box=$('#rdText'), nm=$('#rdName'), por=$('#rdPor');
  if(l.bg) $('#rdBg').style.backgroundImage=stBgUrl(l.bg);
  const who=l.s||''; $('#rdBox').classList.toggle('narr',!who); if(who&&window.HW_PX&&window.HW_PX.meet) window.HW_PX.meet(who);
  nm.innerHTML=who?`<b>${esc(who==='하루'?ME:who)}</b><small>${esc(ST_CAST[who]?.role||'')}</small>`:'';
  por.classList.toggle('on',!!who); por.classList.toggle('boss',!!ST_CAST[who]?.boss); por.classList.toggle('me',who==='하루');
  if(who){ por.innerHTML=`<div class="ph"><span>${ST_CAST[who]?.boss?'BOSS':who==='하루'?'C1':'C2'}</span></div><b hidden>${esc(who==='하루'?ME+' (나)':who)}</b>`; window.HW_refreshArt&&window.HW_refreshArt() }
  window.HW_onLine&&window.HW_onLine(l);
  RD.log.push(l); clearInterval(RD.typing);
  let n=0; const txt=hwName(l.t); box.textContent=''; $('#rdBox').classList.remove('done');
  RD.typing=setInterval(()=>{ n+=2; box.textContent=txt.slice(0,n); if(n>=txt.length){ rdFinishType() } },28);
}
function rdFinishType(){ clearInterval(RD.typing); RD.typing=null; const l=RD.lines[RD.i]; if(l&&l.t) $('#rdText').textContent=hwName(l.t); $('#rdBox').classList.add('done');
  clearTimeout(RD.autoT); if(RD.auto) RD.autoT=setTimeout(()=>{ if(RD&&RD.auto&&!RD.typing&&!$('#rdChoice').classList.contains('on')) rdNext() },1700) }
function rdNext(){
  if(!RD) return;
  if(RD.typing){ rdFinishType(); return }
  if($('#rdChoice').classList.contains('on')) return;
  RD.i++;
  const l=RD.lines[RD.i];
  if(!l){ rdEnd(); return }
  if(l.c){ $('#rdChoice').innerHTML=l.c.map((o,j)=>`<button class="rd-opt" data-rdopt="${j}"><span class="mono">${String.fromCharCode(65+j)}</span>${esc(hwName(o.l))}</button>`).join(''); $('#rdChoice').classList.add('on'); $('#rdChoice button')?.focus({preventScroll:true}); return }
  rdShow(l);
}
function rdPick(j){ SFX('pick');
  const l=RD.lines[RD.i], o=l.c[j]; const [k,v]=o.k.split(':'); SP.flags[k]=v; stSave();
  RD.log.push({s:'▶ 선택',t:o.l});
  $('#rdChoice').classList.remove('on');
  RD.lines.splice(RD.i+1,0,...o.r.filter(lineOk));
  rdNext();
}
function rdSkip(){ if(!RD) return; clearInterval(RD.typing); RD.typing=null;
  for(;;){ const l=RD.lines[RD.i+1]; if(!l||l.c) break; RD.i++; RD.log.push(l) }
  if(RD.lines[RD.i+1]?.c){ const l=RD.lines[RD.i]; if(l&&l.t) rdShow(l); rdFinishType(); rdNext() } else rdEnd();
}
function stClear(e){
  if(SP.done.includes(e.id)) return 0;
  SP.done.push(e.id); stSave(); window.HW_ev&&window.HW_ev('story',1,{type:e.type}); SFX('win'); const R=hwStRw(e), g=R.gold; WALLET.gold+=g; renderWallet();
  if(Object.keys(R.items).length) addItems(R.items); if(R.exp&&window.HW_PX) window.HW_PX.gain(R.exp);
  addChat({ch:'sys',w:'SYSTEM',t:`스토리 ${e.id} 「${e.t}」 클리어 · ${fmt(g)} 글라디${Object.keys(R.items).length?' · '+itemsTxt(R.items):''}${R.exp?` · 경험치 +${R.exp}`:''} 획득`}); if(Object.keys(R.items).length||R.exp) toast(`스토리 보상: ${fmt(g)} 글라디${Object.keys(R.items).length?' · '+itemsTxt(R.items):''}${R.exp?` · 경험치 +${R.exp}`:''}`); return g;
}
let STORY_FIGHT=null, stPrevCo=null;
function rdEnd(){
  const {ep,mode,preview}=RD; clearInterval(RD.typing); clearTimeout(RD.autoT); RD=null; close();
  if(preview){ toast('미리보기를 마쳤습니다 (진행도·보상 변화 없음)'); return }
  if(mode==='pre'){ stPrevCo=coSel; coSel=ep.co; STORY_FIGHT=ep.id; const N=window.HW_COOPNET, on=hwPartyOn(), lead=on&&N.isLeader(), mx=COOP[ep.co].max||4, fit=party.filter(Boolean).length<=mx; if(lead&&fit) N.start(ep.co,ep.id); go('battle'); toast(`EP ${ep.id} · ${COOP[ep.co].n} 전투 개시${lead&&fit?' — 파티원과 함께 싸워요':on?(lead?` — ${mx}명까지만 들어갈 수 있어 혼자 싸워요`:' — 함께 싸우려면 파티장이 시작해야 해요 (지금은 혼자)'):''}`); return }
  const g=stClear(ep); const nx=stCur();
  if(nx&&g){ stSel=nx.id; stCh=nx.ch }
  renderStory(); renderStLobby();
  if(g) ask(`EP ${ep.id} 「${ep.t}」 클리어!\n보상: ${fmt(g)} 글라디${nx?`\n다음 에피소드 ${nx.id} 「${nx.t}」이(가) 열렸습니다.`:'\n현재 공개된 모든 이야기를 읽었습니다.'}`,()=>{},'STORY CLEAR',true);
}
/* 전투 결과 연동: 스토리에서 출격한 전투일 때만 스토리 화면으로 돌아옴 (협동 전투에서 들어간 경우는 기존 그대로 협동 전투 화면) */
window.HW_storyWin=()=>{ if(!STORY_FIGHT) return false; const id=STORY_FIGHT; go('story'); setTimeout(()=>stPlay(id,'post'),60); return true };
window.HW_storyLose=()=>{ if(!STORY_FIGHT) return false; go('story'); toast('패배했습니다. 준비를 마치고 다시 출격하세요.'); return true };
window.HW_storyLeave=()=>{ if(STORY_FIGHT){ STORY_FIGHT=null; if(stPrevCo!=null){coSel=stPrevCo;stPrevCo=null} } };
window.HW_storyLeft=()=>{ try{ return !!stCur() }catch(e){ return false } };
function renderStLobby(){
  const c=stCur(), ch=STORY.find(x=>x.id===(c?.ch||stLastCh()))||STORY[0]; if(!ch) return;
  const t=$('.lb-title'); if(t) t.innerHTML=`<small>CHAPTER ${pad(ch.id)}</small>${(s=>{const i=s.indexOf(' '); return i<0?`<span class="lb-t1">${s}</span>`:`<span class="lb-t1">${s.slice(0,i)}</span><br>${s.slice(i+1)}`})(esc(ch.t))}`;
  const q=$('.lb-quote'); if(q) q.textContent=ch.q;
  const sb=$('.lb-sub'); if(sb) sb.innerHTML=c?`— 다음 이야기 · EP ${c.id}<br>「${esc(c.t)}」`:'— 공개된 이야기를 모두 읽었습니다.<br>다음 장을 기다려 주세요.';
  const r=$('.lb-right'); if(r&&!$('#lbStory')) r.insertAdjacentHTML('beforeend',`<button class="lb-story" id="lbStory" data-go="story"><span class="mono">STORY</span><b>이야기 이어 보기</b><i aria-hidden="true">→</i></button>`);
  const m1=$('.mi.m1 .t'); if(m1) m1.innerHTML=c?`<b>이어하기</b>EP ${esc(String(c.id))} 「${esc(c.t)}」`:'<b>이어하기</b>스토리 다시 보기';
  const bn=$('.bignum'); if(bn&&bn.firstChild&&bn.firstChild.nodeType===3) bn.firstChild.textContent=pad(ch.id);
  const ld=$('.ladder span:last-child'); if(ld) ld.textContent=STORY.some(x=>x.id===ch.id+1)?`CH.${pad(ch.id+1)}`:'NEXT';
}
document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t||!t.closest('#story,#reader')) { if(e.target.closest('#rdStage')&&RD&&!e.target.closest('#rdLog')) rdNext(); return }
  const d=t.dataset;
  if(d.stkind){ stKind=d.stkind; const f=STORY.find(c=>stKindOf(c)===stKind&&(stKind!=='event'||stEvOpen(c)||(window.HW&&window.HW.isAdmin))); if(f){ stCh=f.id; stSel=((f.eps||[]).find(x=>stState({...x,ch:f.id})==='cur')||(f.eps||[]).slice(-1)[0]||{}).id } else stCh=-1; renderStory(); return }
  if(d.stch){ stCh=+d.stch; const c=STORY.find(x=>x.id===stCh); stSel=((c.eps||[]).find(x=>stState({...x,ch:c.id,chLock:!!c.lock})==='cur')||(c.eps||[])[c.eps.length-1]||{}).id; renderStory() }
  else if(d.step){ stSel=d.step; renderStory() }
  else if(d.stplay){ stPlay(d.stplay,d.stpost?'post':undefined) }
  else if('streset' in d){ ask('스토리 진행도와 선택 기록을 초기화하고 1-1부터 다시 시작합니다. (이미 받은 글라디는 유지)',()=>{SP={done:[],flags:{}};stSave();stCh=1;stSel='1-1';renderStory();renderStLobby()}) }
  else if(d.rdopt!=null){ rdPick(+d.rdopt) }
  else if(t.id==='rdAuto'){ RD.auto=!RD.auto; t.setAttribute('aria-pressed',RD.auto); if(RD.auto&&!RD.typing) rdFinishType() }
  else if(t.id==='rdSkip'){ rdSkip() }
  else if(t.id==='rdLogBtn'){ const L=$('#rdLog'); L.innerHTML=`<div class="rd-log-h"><b>LOG</b><button class="icon-btn" id="rdLogX" aria-label="로그 닫기">✕</button></div>`+RD.log.map(l=>`<p>${l.s?`<b>${esc(l.s==='하루'?ME:l.s)}</b>`:''}${esc(hwName(l.t))}</p>`).join(''); L.classList.add('on'); L.scrollTop=L.scrollHeight }
  else if(t.id==='rdLogX'){ $('#rdLog').classList.remove('on') }
  else if(t.id==='rdExit'){ ask('읽던 에피소드를 닫습니다. 클리어 처리되지 않습니다.',()=>{ clearInterval(RD?.typing); RD=null; close() }) }
});
document.addEventListener('keydown',e=>{
  if(!RD||stack[stack.length-1]!=='reader'||(e.target.matches?e.target:document.body).matches('input,textarea,select')) return;
  if($('#rdLog').classList.contains('on')) return;
  if(e.key===' '||e.key==='Enter'){ if(e.target.closest('.rd-opt,.rd-top button')) return; e.preventDefault(); rdNext() }
});
renderStLobby();

/* ======================= MINI GAMES: 스도쿠 · 지뢰찾기 · 요트 다이스 ======================= */
let mgGame='sudoku';
const MGBEST=(()=>{try{return JSON.parse(localStorage.getItem('hw-mini1'))||{}}catch(e){return {}}})();
const mgSave=()=>{try{localStorage.setItem('hw-mini1',JSON.stringify(MGBEST))}catch(e){}};
const MG_LIST=[['sudoku','스도쿠','SUDOKU','9×9 숫자 퍼즐'],['mines','지뢰찾기','MINESWEEPER','지뢰를 피해 칸 열기'],['yacht','요트 다이스','YACHT DICE','주사위 5개 · 12라운드']];
const mgTime=s=>`${pad(Math.floor(s/60))}:${pad(s%60)}`;
function mgReward(g,why){ SFX('win'); WALLET.gold+=g; renderWallet(); addChat({ch:'sys',w:'SYSTEM',t:`미니게임 ${why} · ${fmt(g)} 글라디 획득`}) }
function renderMini(){
  $('#mgList').innerHTML=MG_LIST.map(([k,n,en,d])=>{const b=MGBEST[k];
    const bt=k==='yacht'?(b?`최고 ${b}점`:'기록 없음'):(b&&Object.keys(b).length?'최고 '+Object.entries(b).map(([dk,v])=>`${{easy:'쉬움',normal:'보통',hard:'어려움'}[dk]} ${mgTime(v)}`).join(' · '):'기록 없음');
    return `<button class="mg-it ${k===mgGame?'on':''}" data-mg="${k}" aria-pressed="${k===mgGame}"><small class="mono">${en}</small><b>${n}</b><span>${d}</span><em class="mono">${bt}</em></button>`}).join('');
  ({sudoku:renderSudoku,mines:renderMines,yacht:renderYacht})[mgGame]();
}
setInterval(()=>{ if(!$('#mini').classList.contains('on')) return;
  if(mgGame==='sudoku'&&SD.run){ SD.sec++; const e=$('#sdTime'); if(e) e.textContent=mgTime(SD.sec) }
  if(mgGame==='mines'&&MS.run){ MS.sec++; const e=$('#msTime'); if(e) e.textContent=mgTime(MS.sec) } },1000);

/* ---- 스도쿠 ---- */
const SD_DIFF={easy:[40,'쉬움',150],normal:[32,'보통',300],hard:[26,'어려움',600]};
let SD={diff:'easy'};
function sdSolve(g,count){ // 해의 개수(최대 count)
  const i=g.indexOf(0); if(i<0) return 1; const r=Math.floor(i/9),c=i%9; let n=0;
  for(const v of shuffle9()){ if(sdOk(g,r,c,v)){ g[i]=v; n+=sdSolve(g,count-n); g[i]=0; if(n>=count) break } }
  return n;
}
function sdFill(g){ const i=g.indexOf(0); if(i<0) return true; const r=Math.floor(i/9),c=i%9;
  for(const v of shuffle9()){ if(sdOk(g,r,c,v)){ g[i]=v; if(sdFill(g)) return true; g[i]=0 } } return false }
function shuffle9(){ const a=[1,2,3,4,5,6,7,8,9]; for(let i=8;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]} return a }
function sdOk(g,r,c,v){ for(let k=0;k<9;k++){ if(g[r*9+k]===v||g[k*9+c]===v) return false } const br=r-r%3,bc=c-c%3; for(let y=0;y<3;y++)for(let x=0;x<3;x++) if(g[(br+y)*9+bc+x]===v) return false; return true }
function sdNew(diff){
  const sol=Array(81).fill(0); sdFill(sol); const g=sol.slice(); const order=[...Array(81).keys()].sort(()=>Math.random()-.5);
  let givens=81; for(const i of order){ if(givens<=SD_DIFF[diff][0]) break; const b=g[i]; g[i]=0; if(sdSolve(g.slice(),2)!==1) g[i]=b; else givens-- }
  SD={diff,sol,given:g.map(v=>v>0),cur:g.slice(),memo:Array.from({length:81},()=>new Set()),sel:-1,memoOn:false,miss:0,sec:0,run:true,done:false};
}
function renderSudoku(){
  if(!SD.sol) sdNew(SD.diff);
  const s=SD.sel, sr=s>=0?Math.floor(s/9):-1, sc=s>=0?s%9:-1, sv=s>=0?SD.cur[s]:0;
  const cnt=n=>SD.cur.filter(v=>v===n).length;
  $('#mgMain').innerHTML=`<div class="mg-head"><div><small class="eyebrow">SUDOKU</small><h2>스도쿠</h2></div>
    <div class="seg" role="group" aria-label="난이도">${Object.entries(SD_DIFF).map(([k,[,l]])=>`<button data-sdnew="${k}" aria-pressed="${k===SD.diff}">${l}</button>`).join('')}</div>
    <div class="mg-stat"><span>시간 <b class="mono" id="sdTime">${mgTime(SD.sec)}</b></span><span>실수 <b class="mono">${SD.miss}</b></span><span>보상 <b class="mono">${fmt(SD_DIFF[SD.diff][2])} 글라디</b></span></div></div>
    <div class="sd-wrap"><div class="sd-grid" role="grid" aria-label="스도쿠 판">${SD.cur.map((v,i)=>{const r=Math.floor(i/9),c=i%9;
      const rel=s>=0&&(r===sr||c===sc||(Math.floor(r/3)===Math.floor(sr/3)&&Math.floor(c/3)===Math.floor(sc/3)));
      const wrong=v&&!SD.given[i]&&v!==SD.sol[i];
      return `<button class="sd-c ${SD.given[i]?'g':''} ${i===s?'sel':''} ${rel?'rel':''} ${v&&v===sv&&i!==s?'same':''} ${wrong?'bad':''} ${c%3===2&&c<8?'br':''} ${r%3===2&&r<8?'bb':''}" data-sd="${i}" aria-label="${r+1}행 ${c+1}열 ${v||'빈칸'}">${v?v:SD.memo[i].size?`<span class="sd-m">${[1,2,3,4,5,6,7,8,9].map(n=>`<i>${SD.memo[i].has(n)?n:''}</i>`).join('')}</span>`:''}</button>`}).join('')}</div>
    <div class="sd-pad"><div class="sd-nums">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-sdn="${n}" ${cnt(n)>=9?'disabled':''}><b>${n}</b><small>${9-cnt(n)}</small></button>`).join('')}</div>
      <div class="sd-tools"><button class="btn sm ${SD.memoOn?'solid':''}" data-sdmemo aria-pressed="${SD.memoOn}">메모 ${SD.memoOn?'ON':'OFF'}</button><button class="btn sm" data-sdn="0">지우기</button><button class="btn sm ghost" data-sdhint>힌트</button></div>
      <p class="lg-note mono">숫자키 1~9 입력 · 0/Backspace 지우기 · 방향키 이동 · M 메모</p>
      ${SD.done?`<div class="mg-win"><b>완성!</b><span>${mgTime(SD.sec)} · 실수 ${SD.miss}</span><button class="btn solid sm" data-sdnew="${SD.diff}">새 퍼즐</button></div>`:''}</div></div>`;
}
function sdInput(n){
  const i=SD.sel; if(i<0||SD.given[i]||SD.done) return;
  if(SD.memoOn&&n){ const m=SD.memo[i]; m.has(n)?m.delete(n):m.add(n); SD.cur[i]=0; return renderSudoku() }
  SD.cur[i]=n; SD.memo[i].clear();
  if(n&&n!==SD.sol[i]){ SD.miss++; SFX('error') } else SFX('tick');
  if(n===SD.sol[i]){ const r=Math.floor(i/9),c=i%9; for(let k=0;k<81;k++){ const r2=Math.floor(k/9),c2=k%9; if(r2===r||c2===c||(Math.floor(r2/3)===Math.floor(r/3)&&Math.floor(c2/3)===Math.floor(c/3))) SD.memo[k].delete(n) } }
  if(SD.cur.every((v,k)=>v===SD.sol[k])){ SD.done=true; SD.run=false; const b=MGBEST.sudoku=MGBEST.sudoku||{}; const rec=!b[SD.diff]||SD.sec<b[SD.diff]; if(rec) b[SD.diff]=SD.sec; mgSave();
    mgReward(SD_DIFF[SD.diff][2],`스도쿠 ${SD_DIFF[SD.diff][1]} 완성`); toast(`스도쿠 완성! +${fmt(SD_DIFF[SD.diff][2])} 글라디${rec?' · 최고 기록':''}`); renderMini(); return }
  renderSudoku();
}
/* ---- 지뢰찾기 ---- */
const MS_DIFF={easy:[9,9,10,'초급',100],normal:[16,16,40,'중급',300],hard:[16,30,99,'고급',800]};
let MS={diff:'easy'};
function msNew(diff){ const [R,C,N]=MS_DIFF[diff]; MS={diff,R,C,N,mine:null,open:new Set(),flag:new Set(),dead:-1,win:false,run:false,sec:0,flagMode:false} }
function msNb(i){ const r=Math.floor(i/MS.C),c=i%MS.C,o=[]; for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){ if(!x&&!y) continue; const rr=r+y,cc=c+x; if(rr>=0&&rr<MS.R&&cc>=0&&cc<MS.C) o.push(rr*MS.C+cc) } return o }
function msPlace(safe){ const ban=new Set([safe,...msNb(safe)]); const cells=[...Array(MS.R*MS.C).keys()].filter(i=>!ban.has(i)).sort(()=>Math.random()-.5); MS.mine=new Set(cells.slice(0,MS.N)) }
const msCnt=i=>msNb(i).filter(j=>MS.mine.has(j)).length;
function msOpen(i){
  if(MS.dead>=0||MS.win||MS.flag.has(i)) return;
  if(!MS.mine){ msPlace(i); MS.run=true }
  if(MS.open.has(i)){ // 숫자 칸: 깃발 수가 맞으면 주변 열기
    const nb=msNb(i); if(nb.filter(j=>MS.flag.has(j)).length===msCnt(i)) nb.forEach(j=>{ if(!MS.open.has(j)&&!MS.flag.has(j)) msReveal(j) });
  } else msReveal(i);
  if(MS.dead<0&&MS.open.size===MS.R*MS.C-MS.N){ MS.win=true; MS.run=false; MS.mine.forEach(j=>MS.flag.add(j));
    const b=MGBEST.mines=MGBEST.mines||{}; const rec=!b[MS.diff]||MS.sec<b[MS.diff]; if(rec) b[MS.diff]=MS.sec; mgSave();
    mgReward(MS_DIFF[MS.diff][4],`지뢰찾기 ${MS_DIFF[MS.diff][3]} 클리어`); toast(`지뢰찾기 클리어! +${fmt(MS_DIFF[MS.diff][4])} 글라디${rec?' · 최고 기록':''}`); return renderMini() }
  renderMines();
}
function msReveal(i){
  if(MS.open.has(i)||MS.flag.has(i)) return;
  if(MS.mine.has(i)){ MS.dead=i; MS.run=false; SFX('boom'); return }
  SFX('reveal');
  const q=[i]; while(q.length){ const k=q.pop(); if(MS.open.has(k)) continue; MS.open.add(k); MS.flag.delete(k); if(msCnt(k)===0) msNb(k).forEach(j=>{ if(!MS.open.has(j)&&!MS.mine.has(j)) q.push(j) }) }
}
function msFlag(i){ if(MS.dead>=0||MS.win||MS.open.has(i)) return; SFX('flag'); MS.flag.has(i)?MS.flag.delete(i):MS.flag.add(i); renderMines() }
function renderMines(){
  if(!MS.R) msNew(MS.diff);
  const over=MS.dead>=0;
  $('#mgMain').innerHTML=`<div class="mg-head"><div><small class="eyebrow">MINESWEEPER</small><h2>지뢰찾기</h2></div>
    <div class="seg" role="group" aria-label="난이도">${Object.entries(MS_DIFF).map(([k,v])=>`<button data-msnew="${k}" aria-pressed="${k===MS.diff}">${v[3]}</button>`).join('')}</div>
    <div class="mg-stat"><span>남은 지뢰 <b class="mono">${MS.N-MS.flag.size}</b></span><span>시간 <b class="mono" id="msTime">${mgTime(MS.sec)}</b></span><span>보상 <b class="mono">${fmt(MS_DIFF[MS.diff][4])} 글라디</b></span></div></div>
    <div class="ms-bar"><button class="btn sm ${MS.flagMode?'solid':''}" data-msflagmode aria-pressed="${MS.flagMode}">깃발 모드 ${MS.flagMode?'ON':'OFF'}</button><span class="mono">왼쪽 클릭 열기 · 오른쪽 클릭 깃발 · 숫자 칸 클릭 시 주변 열기</span>
      <button class="btn sm" data-msnew="${MS.diff}">새 게임</button></div>
    ${over?`<div class="mg-win lose"><b>펑!</b><span>지뢰를 밟았습니다.</span><button class="btn solid sm" data-msnew="${MS.diff}">다시 하기</button></div>`:MS.win?`<div class="mg-win"><b>클리어!</b><span>${mgTime(MS.sec)}</span><button class="btn solid sm" data-msnew="${MS.diff}">새 게임</button></div>`:''}
    <div class="ms-scroll"><div class="ms-grid" style="--ms:${{easy:'44px',normal:'32px',hard:'28px'}[MS.diff]};grid-template-columns:repeat(${MS.C},var(--ms))" role="grid" aria-label="지뢰찾기 판">${Array.from({length:MS.R*MS.C},(_,i)=>{
      const o=MS.open.has(i), f=MS.flag.has(i), m=MS.mine&&MS.mine.has(i), n=o?msCnt(i):0;
      const show=over&&m; const cls=o?'o':'';
      return `<button class="ms-c ${cls} ${f?'f':''} ${show?'m':''} ${i===MS.dead?'boom':''} n${n}" data-ms="${i}" aria-label="${o?(n||'빈칸'):f?'깃발':'닫힘'}">${o&&n?n:f&&!(over&&!m)?'<svg viewBox="0 0 12 12" width="12" height="12"><path d="M3 11V1L10 4L3 7" fill="#e0402c" stroke="#151515" stroke-width="1"/></svg>':show?'<i class="ms-bomb"></i>':''}</button>`}).join('')}</div></div>`;
}
/* ---- 요트 다이스 ---- */
const YT_CAT=[['ones','에이스','1의 합'],['twos','듀스','2의 합'],['threes','트레이','3의 합'],['fours','포','4의 합'],['fives','파이브','5의 합'],['sixes','식스','6의 합'],
  ['choice','초이스','모든 눈의 합'],['four','포 카인드','같은 눈 4개 이상 → 모든 눈의 합'],['full','풀 하우스','3개+2개 → 모든 눈의 합'],['ss','스몰 스트레이트','연속 4개 → 15'],['ls','라지 스트레이트','연속 5개 → 30'],['yacht','요트','5개 모두 같음 → 50']];
let YT=null;
function ytNew(){ YT={dice:[1,1,1,1,1],hold:[0,0,0,0,0],rolls:0,round:1,sc:{},done:false,rolling:false} }
function ytScore(k,d){ const c=[0,0,0,0,0,0,0]; d.forEach(v=>c[v]++); const sum=d.reduce((a,b)=>a+b,0); const has=n=>c.some(x=>x>=n);
  const seq=n=>{for(let s=1;s<=7-n;s++){let ok=true;for(let j=0;j<n;j++) if(!c[s+j]) ok=false; if(ok) return true} return false};
  switch(k){ case 'ones':return c[1];case 'twos':return c[2]*2;case 'threes':return c[3]*3;case 'fours':return c[4]*4;case 'fives':return c[5]*5;case 'sixes':return c[6]*6;
    case 'choice':return sum; case 'four':return has(4)?sum:0; case 'full':return (c.includes(3)&&c.includes(2))||has(5)?sum:0; case 'ss':return seq(4)?15:0; case 'ls':return seq(5)?30:0; case 'yacht':return has(5)?50:0 } }
const ytUpper=()=>['ones','twos','threes','fours','fives','sixes'].reduce((a,k)=>a+(YT.sc[k]||0),0);
const ytTotal=()=>Object.values(YT.sc).reduce((a,b)=>a+b,0)+(ytUpper()>=63?35:0);
const PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function renderYacht(){
  if(ytMode==='multi') return renderYM();
  if(!YT) ytNew();
  const can=YT.rolls>0&&!YT.done&&!YT.rolling;
  $('#mgMain').innerHTML=`<div class="mg-head"><div><small class="eyebrow">YACHT DICE</small><h2>요트 다이스</h2></div>${ytTabs()}
    <div class="mg-stat"><span>라운드 <b class="mono">${Math.min(YT.round,12)}/12</b></span><span>합계 <b class="mono">${ytTotal()}</b></span><span>최고 <b class="mono">${MGBEST.yacht||0}</b></span><span>보상 <b class="mono">점수 = 글라디</b></span></div></div>
    <div class="yt-wrap"><div class="yt-left">
      <div class="yt-dice" id="ytDice">${YT.dice.map((v,i)=>`<button class="yt-d ${YT.hold[i]?'hold':''} ${YT.rolling&&!YT.hold[i]?'spin':''}" data-yth="${i}" ${YT.rolls&&!YT.done?'':'disabled'} aria-pressed="${!!YT.hold[i]}" aria-label="주사위 ${v}${YT.hold[i]?' 고정':''}">
        <span class="pips">${[...Array(9).keys()].map(p=>`<i class="${PIPS[v].includes(p)?'on':''}"></i>`).join('')}</span>${YT.hold[i]?'<em class="mono">HOLD</em>':''}</button>`).join('')}</div>
      <div class="yt-acts"><button class="btn solid" data-ytroll ${YT.rolls>=3||YT.done||YT.rolling?'disabled':''}>${YT.rolls===0?'주사위 굴리기':`다시 굴리기 (${3-YT.rolls}회 남음)`}</button>
        <span class="mono">주사위를 눌러 고정 · 오른쪽 표에서 점수 칸을 골라 기록</span></div>
      ${YT.done?`<div class="mg-win"><b>${ytTotal()}점</b><span>${ytTotal()>=MGBEST.yacht?'최고 기록!':''} 보상 ${fmt(ytTotal())} 글라디</span><button class="btn solid sm" data-ytnew>새 게임</button></div>`:''}
      <p class="lg-note mono">위쪽 6칸 합이 63점 이상이면 보너스 +35 (현재 ${ytUpper()}/63)</p></div>
    <table class="yt-sheet"><tbody>${YT_CAT.map(([k,n,h],i)=>{const done=k in YT.sc, pv=can&&!done?ytScore(k,YT.dice):null;
      return `${i===6?`<tr class="yt-bonus"><th>보너스</th><td class="mono">${ytUpper()>=63?'+35':`${ytUpper()}/63`}</td></tr>`:''}<tr class="${done?'done':''}"><th><b>${n}</b><small>${h}</small></th>
        <td>${done?`<span class="mono">${YT.sc[k]}</span>`:can?`<button class="yt-pick ${pv?'':'zero'}" data-ytpick="${k}">${pv}</button>`:'<span class="mono">—</span>'}</td></tr>`}).join('')}
      <tr class="yt-tot"><th>총점</th><td class="mono">${ytTotal()}</td></tr></tbody></table></div>`;
}
function ytRoll(){ if(YT.rolls>=3||YT.done||YT.rolling) return; SFX('dice'); YT.rolling=true; YT.rolls++; renderYacht();
  let n=0; const t=setInterval(()=>{ YT.dice=YT.dice.map((v,i)=>YT.hold[i]?v:1+Math.floor(Math.random()*6)); n++;
    if(n>=7){ clearInterval(t); YT.rolling=false } if($('#mini').classList.contains('on')&&mgGame==='yacht') renderYacht() },70) }
function ytPick(k){ if(k in YT.sc||!YT.rolls||YT.rolling) return; SFX('pick'); YT.sc[k]=ytScore(k,YT.dice); YT.round++; YT.rolls=0; YT.hold=[0,0,0,0,0];
  if(Object.keys(YT.sc).length===12){ YT.done=true; const t=ytTotal(); if(t>(MGBEST.yacht||0)){MGBEST.yacht=t;mgSave()} if(t) mgReward(t,`요트 다이스 ${t}점`); return renderMini() }
  renderYacht() }

document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t||!t.closest('#mini')) return; const d=t.dataset;
  if(d.mg){ mgGame=d.mg; renderMini() }
  else if(d.sdnew){ sdNew(d.sdnew); renderMini() }
  else if(d.sd){ SD.sel=+d.sd; if(SD.memoOn===false&&false){} renderSudoku() }
  else if(d.sdn!=null){ sdInput(+d.sdn) }
  else if('sdmemo' in d){ SD.memoOn=!SD.memoOn; renderSudoku() }
  else if('sdhint' in d){ let i=SD.sel; if(i<0||SD.given[i]||SD.cur[i]===SD.sol[i]) i=SD.cur.findIndex((v,k)=>v!==SD.sol[k]); if(i<0) return; SD.sel=i; const m=SD.memoOn; SD.memoOn=false; SD.sec+=30; sdInput(SD.sol[i]); SD.memoOn=m; toast('힌트 사용 — 시간 +30초') }
  else if(d.msnew){ msNew(d.msnew); renderMini() }
  else if('msflagmode' in d){ MS.flagMode=!MS.flagMode; renderMines() }
  else if(d.ms!=null){ MS.flagMode&&!MS.open.has(+d.ms)?msFlag(+d.ms):msOpen(+d.ms) }
  else if(d.yth!=null){ if(!YT.rolling){ YT.hold[+d.yth]^=1; renderYacht() } }
  else if('ytroll' in d){ ytRoll() }
  else if(d.ytpick){ ytPick(d.ytpick) }
  else if('ytnew' in d){ ytNew(); renderYacht() }
});
/* ---- 요트 다이스 · 같이 하기 (방 만들기 / 참가 / 대전) ---- */
let ytMode='solo', YRM=null, YG=null, yrRoomSeq=10;
const ytTabs=()=>`<div class="seg" role="group" aria-label="플레이 방식"><button data-ytmode="solo" aria-pressed="${ytMode==='solo'}">혼자 하기</button><button data-ytmode="multi" aria-pressed="${ytMode==='multi'}">같이 하기</button></div>`;
const scUp=sc=>['ones','twos','threes','fours','fives','sixes'].reduce((a,k)=>a+(sc[k]||0),0);
const scTot=sc=>Object.values(sc).reduce((a,b)=>a+b,0)+(scUp(sc)>=63?35:0);
const YR_ROOMS=[];
const YR_TALK=['잘 부탁해요!','요트 나와라~','오늘 운 좋은 날','ㅋㅋ 아깝다','풀하우스 가즈아','한 판 더 해요','좋은 게임!'];
const yrAlive=id=>YRM&&YRM.id===id;
function yrSay(w,t){ if(!YRM) return; YRM.chat.push({w,t}); if(YRM.chat.length>40) YRM.chat.shift(); const L=$('#yrChat'); if(L&&mgGame==='yacht'&&ytMode==='multi'){ L.innerHTML=yrChatHTML(); L.scrollTop=L.scrollHeight } }
const yrChatHTML=()=>YRM.chat.map(m=>`<li class="${m.w==='하루'?'me':m.w==='SYSTEM'?'sys':''}">${m.w==='SYSTEM'?'':`<b>${esc(m.w==='하루'?ME:m.w)}</b>`}${esc(m.t)}</li>`).join('');
function yrRerender(){ if($('#mini').classList.contains('on')&&mgGame==='yacht'&&ytMode==='multi') renderYacht() }
function yrPool(){ const used=new Set(YR_ROOMS.flatMap(r=>r.players).concat(YRM?YRM.players.map(p=>p.name):[])); return USER_POOL.filter(n=>!used.has(n)&&STATUS[n]?.on!==false) }

function yrCreate(n,max,lock){
  const id=++yrRoomSeq;
  YRM={id,n:n||ME+'의 요트 방',max,lock,host:'하루',state:'wait',players:[{name:'하루',me:true,ready:true}],chat:[{w:'SYSTEM',t:'방을 만들었습니다. 다른 유저가 들어오면 시작할 수 있어요.'}]};
  YR_ROOMS.unshift({id,n:YRM.n,max,lock,state:'wait',players:['하루'],mine:true});
  if(!lock) yrSimJoin(id,1800);
  renderYacht();
}
function yrSimJoin(id,delay){ setTimeout(()=>{ if(!yrAlive(id)||YRM.state!=='wait'||YRM.players.length>=YRM.max) return;
  const cand=yrPool(); if(!cand.length) return; const n=pick(cand); yrAdd(n);
  if(YRM.players.length<YRM.max&&Math.random()<.7) yrSimJoin(id,2500+Math.random()*3000) },delay) }
function yrAdd(n){
  const id=YRM.id; YRM.players.push({name:n,ready:false}); yrSay('SYSTEM',`${n}님이 들어왔습니다.`); yrSync(); yrRerender();
  setTimeout(()=>{ if(!yrAlive(id)) return; const p=YRM.players.find(x=>x.name===n); if(!p) return; p.ready=true; yrSay(n,pick(YR_TALK)); yrRerender();
    if(YRM.host!=='하루') yrHostMaybeStart() },1000+Math.random()*1500);
}
function yrSync(){ const r=YR_ROOMS.find(x=>x.id===YRM?.id); if(r){ r.players=YRM.players.map(p=>p.name); r.state=YRM.state } }
function yrJoin(id){
  const r=YR_ROOMS.find(x=>x.id===id); if(!r||r.state!=='wait'||r.lock||r.players.length>=r.max) return;
  YRM={id,n:r.n,max:r.max,lock:r.lock,host:r.players[0],state:'wait',players:[...r.players.map(n=>({name:n,ready:true})),{name:'하루',me:true,ready:false}],chat:[{w:'SYSTEM',t:`「${r.n}」 방에 들어왔습니다. 준비를 누르면 방장이 게임을 시작합니다.`}]};
  r.players.push('하루'); setTimeout(()=>{ if(yrAlive(id)) yrSay(YRM.host,'어서 오세요~ 준비되면 시작할게요') },700);
  if(YRM.players.length<YRM.max) yrSimJoin(id,3500);
  renderYacht();
}
function yrHostMaybeStart(){ const id=YRM.id; if(YRM.players.length>=2&&YRM.players.every(p=>p.ready)) setTimeout(()=>{ if(yrAlive(id)&&YRM.state==='wait'&&YRM.players.every(p=>p.ready)){ yrSay(YRM.host,'시작합니다!'); yrStart() } },1500) }
function yrLeave(){ const r=YR_ROOMS.find(x=>x.id===YRM?.id);
  if(r){ if(r.mine) YR_ROOMS.splice(YR_ROOMS.indexOf(r),1); else { r.players=r.players.filter(n=>n!=='하루'); if(r.state==='end') r.state='wait' } }
  clearTimeout(YG?.t); YRM=null; YG=null; renderYacht() }
function yrStart(){
  YRM.state='play'; yrSync();
  const ps=[...YRM.players].sort(()=>Math.random()-.5);
  YG={players:ps.map(p=>({name:p.name,me:!!p.me,sc:{}})),cur:0,round:1,dice:[1,1,1,1,1],hold:[0,0,0,0,0],rolls:0,rolling:false,last:null};
  yrSay('SYSTEM',`게임 시작! 순서: ${YG.players.map(p=>p.name).join(' → ')}`); renderYacht(); yrTurn();
}
const yrCurP=()=>YG.players[YG.cur];
function yrTurn(){ if(!YG) return; YG.rolls=0; YG.hold=[0,0,0,0,0]; renderYacht(); if(!yrCurP().me){ const id=YRM.id; YG.t=setTimeout(()=>yrAi(id),900) } }
function yrRoll(cb){ SFX('dice'); YG.rolling=true; YG.rolls++; renderYacht(); let n=0; const id=YRM.id;
  const t=setInterval(()=>{ if(!yrAlive(id)||!YG){clearInterval(t);return} YG.dice=YG.dice.map((v,i)=>YG.hold[i]?v:1+Math.floor(Math.random()*6)); n++;
    if(n>=7){ clearInterval(t); YG.rolling=false; renderYacht(); cb&&cb() } else yrDiceOnly() },70) }
function yrDiceOnly(){ document.querySelectorAll('#ymDice .yt-d').forEach((b,i)=>{ b.querySelector('.pips').innerHTML=[...Array(9).keys()].map(p=>`<i class="${PIPS[YG.dice[i]].includes(p)?'on':''}"></i>`).join('') }) }
/* AI: 가장 많은 눈을 고정하거나 스트레이트를 노리고, 열려 있는 칸 중 가장 이득인 칸을 고름 */
const YR_SAC=['ones','yacht','twos','four','ls','threes','ss','full','fours','fives','sixes','choice'];
function yrBest(sc,d){ const open=YT_CAT.map(c=>c[0]).filter(k=>!(k in sc));
  let best=null,bv=-1; open.forEach(k=>{ let v=ytScore(k,d); const up=['ones','twos','threes','fours','fives','sixes'].indexOf(k); if(up>=0) v=v+(v>=(up+1)*3?6:0); if(k==='choice') v-=8; if(v>bv){bv=v;best=k} });
  if(bv<=0) best=YR_SAC.find(k=>open.includes(k)); return best }
function yrAiHold(d){ const c=[0,0,0,0,0,0,0]; d.forEach(v=>c[v]++);
  const uniq=[...new Set(d)].sort(); const run=(a)=>{let b=[a[0]],cur=[a[0]];for(let i=1;i<a.length;i++){ if(a[i]===a[i-1]+1){cur.push(a[i]); if(cur.length>b.length) b=[...cur]} else cur=[a[i]] } return b};
  const r=run(uniq); if(r.length>=4&&Math.max(...c)<3){ const used=new Set(); return d.map(v=>r.includes(v)&&!used.has(v)?(used.add(v),1):0) }
  let tv=1; for(let v=1;v<=6;v++) if(c[v]>c[tv]||(c[v]===c[tv]&&v>tv)) tv=v; return d.map(v=>v===tv?1:0) }
function yrAi(id){
  if(!yrAlive(id)||!YG) return; const p=yrCurP();
  const step=()=>{ if(!yrAlive(id)||!YG) return;
    const pick=yrBest(p.sc,YG.dice), v=ytScore(pick,YG.dice);
    const good=['yacht','ls','full'].includes(pick)&&v>0||(pick==='four'&&v>=20)||(pick==='ss'&&v&&YG.rolls>=2);
    if(YG.rolls>=3||good){ YG.t=setTimeout(()=>yrScore(id,pick),900); return }
    YG.hold=yrAiHold(YG.dice); renderYacht(); YG.t=setTimeout(()=>yrRoll(step),700) };
  yrRoll(step);
}
function yrScore(id,k){
  if(!yrAlive(id)||!YG||YG.rolling) return; const p=yrCurP(); if(k in p.sc||!YG.rolls) return;
  p.sc[k]=ytScore(k,YG.dice); YG.last={name:p.name,k,v:p.sc[k]}; SFX('pick');
  const nm=YT_CAT.find(c=>c[0]===k)[1];
  if(!p.me&&(k==='yacht'&&p.sc[k])) yrSay(p.name,'요트!!!');
  else if(!p.me&&Math.random()<.18) yrSay(p.name,pick(YR_TALK));
  YG.cur=(YG.cur+1)%YG.players.length; if(YG.cur===0) YG.round++;
  if(YG.round>12) return yrEnd();
  yrTurn();
  const el=$('#ymLast'); if(el) el.textContent=`${YG.last.name} · ${nm} ${YG.last.v}점`;
}
function yrEnd(){
  const rank=[...YG.players].sort((a,b)=>scTot(b.sc)-scTot(a.sc)); YG.rank=rank; YRM.state='end'; yrSync();
  const myRank=rank.findIndex(p=>p.me)+1, n=rank.length; const g=[0,300,150,80,40][myRank]*(n>2?1:1)+ (myRank===1?100*(n-2):0);
  YG.reward=g; SFX(myRank===1?'win':'lose'); if(g){ WALLET.gold+=g; renderWallet() }
  const mine=scTot(rank[myRank-1].sc); if(mine>(MGBEST.yacht||0)){MGBEST.yacht=mine;mgSave()}
  yrSay('SYSTEM',`게임 종료 · 1위 ${rank[0].name} (${scTot(rank[0].sc)}점)`);
  addChat({ch:'sys',w:'SYSTEM',t:`요트 다이스 대전 ${myRank}위 · ${fmt(g)} 글라디 획득`});
  renderYacht();
}
function yrRematch(){ YRM.state='wait'; YRM.players.forEach(p=>p.ready=!!p.me&&YRM.host==='하루'||!p.me); if(YRM.host!=='하루'){ YRM.players.find(p=>p.me).ready=false } YG=null; yrSync(); yrSay('SYSTEM','대기실로 돌아왔습니다.'); renderYacht(); if(YRM.host!=='하루') yrHostMaybeStart() }

function renderYM(){
  const head=`<div class="mg-head"><div><small class="eyebrow">YACHT DICE · ONLINE</small><h2>요트 다이스</h2></div>${ytTabs()}
    <div class="mg-stat"><span>최고 <b class="mono">${MGBEST.yacht||0}</b></span><span>보상 <b class="mono">1위 300 글라디~</b></span></div></div>`;
  if(window.HW_YACHTNET&&window.HW_YACHTNET.on()) return window.HW_YACHTNET.render(head);
  if(!YRM){ // 로비
    $('#mgMain').innerHTML=head+`<div class="hw-empty yr-soon"><b>같이 하는 요트 다이스는 준비 중이에요</b><span>다른 시드와 실제로 연결되는 방이 생기면 이곳에 열려요. 지금은 「혼자 하기」로 즐겨 주세요.</span><button class="btn solid" data-ytmode="solo">혼자 하기</button></div>`; return;
    $('#mgMain').innerHTML=head+`<div class="yr-lobby"><div class="yr-list"><div class="yr-lh"><span class="eyebrow">ROOMS · ${YR_ROOMS.length}개</span><button class="btn sm ghost" data-yrrefresh>새로고침</button></div>
      ${YR_ROOMS.map(r=>{const full=r.players.length>=r.max, st=r.state!=='wait'?'게임 중':full?'꽉 참':r.lock?'비공개':'대기 중';
        return `<div class="yr-room ${r.state!=='wait'||full||r.lock?'off':''}"><span class="yr-no mono">${pad(r.id)}</span><div><b>${r.lock?'<svg viewBox="0 0 24 24" width="12" height="12" aria-label="비공개"><path d="M7 11V8A5 5 0 0 1 17 8V11M5 11H19V21H5Z" fill="none" stroke="currentColor" stroke-width="2.4"/></svg> ':''}${esc(r.n)}</b>
          <small>방장 ${esc(r.players[0])} · ${r.players.map(esc).join(', ')}</small></div><span class="yr-cnt mono">${r.players.length}/${r.max}</span><span class="tag ${r.state!=='wait'?'':'dash'}">${st}</span>
          <button class="btn sm ${r.state==='wait'&&!full&&!r.lock?'solid':''}" data-yrjoin="${r.id}" ${r.state==='wait'&&!full&&!r.lock?'':'disabled'}>${r.lock?'초대 필요':'참가'}</button></div>`}).join('')}</div>
      <form class="yr-make" id="yrMake" autocomplete="off"><div class="eyebrow">방 만들기</div>
        <label class="mono" for="yrName">방 제목</label><input id="yrName" maxlength="20" placeholder="하루의 요트 방">
        <div class="mono">인원</div><div class="seg" role="radiogroup" aria-label="최대 인원">${[2,3,4].map(n=>`<button type="button" data-yrmax="${n}" aria-pressed="${(window.yrMax||4)===n}">${n}명</button>`).join('')}</div>
        <label class="yr-chk"><input type="checkbox" id="yrLock"> 비공개 방 (친구 초대로만 입장)</label>
        <button class="btn solid" type="submit">방 만들기</button>
        <p class="lg-note mono">다른 유저 입장·준비·플레이는 시뮬레이션입니다 (서버 미연동).</p></form></div>`;
    return;
  }
  if(YRM.state==='wait'){ // 대기실
    const host=YRM.host==='하루', me=YRM.players.find(p=>p.me), canStart=host&&YRM.players.length>=2&&YRM.players.every(p=>p.ready);
    const inv=[...FRIENDS].filter(n=>STATUS[n]?.on&&!YRM.players.some(p=>p.name===n));
    $('#mgMain').innerHTML=head+`<div class="yr-wait"><div class="yr-wl"><div class="yr-lh"><div><span class="eyebrow">ROOM ${pad(YRM.id)}${YRM.lock?' · 비공개':''}</span><h3>${esc(YRM.n)}</h3></div><button class="btn sm ghost" data-yrleave>나가기</button></div>
      <div class="yr-seats">${Array.from({length:YRM.max},(_,i)=>{const p=YRM.players[i]; return p?`<div class="yr-seat ${p.ready?'rd':''}"><div class="ph"><span>${p.me?'C1':'C2'}</span></div><b hidden>${p.me?esc(ME)+' (나)':esc(p.name)}</b><strong>${esc(p.me?ME:p.name)}${p.me?' (나)':''}</strong>
          <small>${p.name===YRM.host?'방장':p.ready?'준비 완료':'준비 중…'}</small>${host&&!p.me?`<button class="btn sm ghost" data-yrkick="${esc(p.name)}">내보내기</button>`:''}</div>`
        :`<div class="yr-seat empty"><span class="mono">빈 자리</span>${inv.length?`<button class="btn sm" data-yrinv>친구 초대</button>`:''}</div>`}).join('')}</div>
      <div class="lg-acts">${host?`<button class="btn solid" data-yrstart ${canStart?'':'disabled'}>${YRM.players.length<2?'다른 유저를 기다리는 중…':canStart?'게임 시작':'모두 준비하면 시작할 수 있어요'}</button>`
        :`<button class="btn ${me.ready?'':'solid'}" data-yrready>${me.ready?'준비 취소':'준비'}</button>`}</div></div>
      <div class="yr-chatbox"><div class="eyebrow">방 채팅</div><ul class="yr-chat" id="yrChat">${yrChatHTML()}</ul><form id="yrSay" class="yr-say" autocomplete="off"><input id="yrSayIn" maxlength="80" placeholder="메시지" aria-label="방 채팅"><button class="btn sm solid">전송</button></form></div></div>`;
    const L=$('#yrChat'); L.scrollTop=L.scrollHeight; return;
  }
  // 대전
  const myTurn=yrCurP()?.me&&YRM.state==='play', can=myTurn&&YG.rolls>0&&!YG.rolling;
  const cp=yrCurP();
  $('#mgMain').innerHTML=head+`<div class="yt-wrap ym"><div class="yt-left">
      <div class="ym-turn ${myTurn?'me':''}"><span>${YRM.state==='end'?'게임 종료':`라운드 ${YG.round}/12 · <b>${esc(cp.name)}</b>${myTurn?' (나)의 차례':'의 차례'} · 굴림 ${YG.rolls}/3`}</span><span class="mono" id="ymLast">${YG.last?`${esc(YG.last.name)} · ${YT_CAT.find(c=>c[0]===YG.last.k)[1]} ${YG.last.v}점`:''}</span></div>
      <div class="yt-dice" id="ymDice">${YG.dice.map((v,i)=>`<button class="yt-d ${YG.hold[i]?'hold':''} ${YG.rolling&&!YG.hold[i]?'spin':''}" data-ymh="${i}" ${can?'':'disabled'} aria-pressed="${!!YG.hold[i]}" aria-label="주사위 ${v}">
        <span class="pips">${[...Array(9).keys()].map(p=>`<i class="${PIPS[v].includes(p)?'on':''}"></i>`).join('')}</span>${YG.hold[i]?'<em class="mono">HOLD</em>':''}</button>`).join('')}</div>
      ${YRM.state==='end'?`<div class="mg-win"><b>${YG.rank.findIndex(p=>p.me)+1}위</b><span>${YG.rank.map((p,i)=>`${i+1}. ${esc(p.name)} ${scTot(p.sc)}`).join(' · ')} — 보상 ${fmt(YG.reward)} 글라디</span><button class="btn solid sm" data-yrre>다시 하기</button><button class="btn sm ghost" data-yrleave>방 나가기</button></div>`
       :`<div class="yt-acts"><button class="btn solid" data-ymroll ${myTurn&&YG.rolls<3&&!YG.rolling?'':'disabled'}>${!myTurn?'상대 차례':YG.rolls===0?'주사위 굴리기':`다시 굴리기 (${3-YG.rolls}회 남음)`}</button><button class="btn sm ghost" data-yrquit>기권하고 나가기</button></div>`}
      <div class="yr-chatbox sm"><ul class="yr-chat" id="yrChat">${yrChatHTML()}</ul><form id="yrSay" class="yr-say" autocomplete="off"><input id="yrSayIn" maxlength="80" placeholder="메시지" aria-label="방 채팅"><button class="btn sm solid">전송</button></form></div></div>
    <table class="yt-sheet ym-sheet"><thead><tr><th></th>${YG.players.map((p,i)=>`<th class="${i===YG.cur&&YRM.state==='play'?'cur':''}">${esc(p.name)}${p.me?'<small> 나</small>':''}</th>`).join('')}</tr></thead><tbody>
      ${YT_CAT.map(([k,n],ci)=>`${ci===6?`<tr class="yt-bonus"><th>보너스</th>${YG.players.map(p=>`<td class="mono">${scUp(p.sc)>=63?'+35':`${scUp(p.sc)}/63`}</td>`).join('')}</tr>`:''}<tr><th><b>${n}</b></th>${YG.players.map((p,i)=>{
        if(k in p.sc) return `<td class="mono ${YG.last&&YG.last.name===p.name&&YG.last.k===k?'just':''}">${p.sc[k]}</td>`;
        if(p.me&&can){ const v=ytScore(k,YG.dice); return `<td><button class="yt-pick ${v?'':'zero'}" data-ympick="${k}">${v}</button></td>` }
        if(i===YG.cur&&!p.me&&YG.rolls&&YRM.state==='play') return `<td class="mono pv">${ytScore(k,YG.dice)}</td>`;
        return '<td class="mono">—</td>'}).join('')}</tr>`).join('')}
      <tr class="yt-tot"><th>총점</th>${YG.players.map(p=>`<td class="mono">${scTot(p.sc)}</td>`).join('')}</tr></tbody></table></div>`;
  const L=$('#yrChat'); if(L) L.scrollTop=L.scrollHeight;
}
document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t||!t.closest('#mini')) return; const d=t.dataset;
  if(d.ytmode){ ytMode=d.ytmode; renderYacht() }
  else if(d.yrmax){ window.yrMax=+d.yrmax; document.querySelectorAll('[data-yrmax]').forEach(b=>b.setAttribute('aria-pressed',b===t)) }
  else if('yrrefresh' in d){ YR_ROOMS.forEach(r=>{ if(!r.mine&&r.state==='play'&&Math.random()<.4) r.state='wait'; else if(!r.mine&&r.state==='wait'&&r.players.length<r.max&&Math.random()<.4){ const c=yrPool(); if(c.length) r.players.push(pick(c)) } }); renderYacht(); toast('방 목록을 새로고침했습니다') }
  else if(d.yrjoin){ yrJoin(+d.yrjoin) }
  else if('yrleave' in d){ YRM.state==='end'||YRM.state==='wait'?yrLeave():0 }
  else if('yrquit' in d){ ask('게임을 기권하고 방에서 나갑니다. 보상을 받을 수 없습니다.',()=>{ yrLeave() }) }
  else if('yrready' in d){ const me=YRM.players.find(p=>p.me); me.ready=!me.ready; renderYacht(); if(me.ready) yrHostMaybeStart() }
  else if('yrstart' in d){ yrStart() }
  else if(d.yrkick){ YRM.players=YRM.players.filter(p=>p.name!==d.yrkick); yrSay('SYSTEM',`${d.yrkick}님을 내보냈습니다.`); yrSync(); renderYacht(); if(!YRM.lock) yrSimJoin(YRM.id,4000) }
  else if('yrinv' in d){ const inv=[...FRIENDS].filter(n=>STATUS[n]?.on&&!YRM.players.some(p=>p.name===n)); if(!inv.length) return; const n=inv[0]; yrSay('SYSTEM',`${n}님에게 초대를 보냈습니다.`); const id=YRM.id; setTimeout(()=>{ if(yrAlive(id)&&YRM.state==='wait'&&YRM.players.length<YRM.max) yrAdd(n) },1500) }
  else if('ymroll' in d){ if(yrCurP().me&&YG.rolls<3&&!YG.rolling) yrRoll() }
  else if(d.ymh!=null){ if(!YG.rolling){ YG.hold[+d.ymh]^=1; renderYacht() } }
  else if(d.ympick){ yrScore(YRM.id,d.ympick) }
  else if('yrre' in d){ yrRematch() }
});
document.addEventListener('submit',e=>{
  if(e.target.id==='yrMake'){ e.preventDefault(); yrCreate($('#yrName').value.trim(),window.yrMax||4,$('#yrLock').checked) }
  if(e.target.id==='yrSay'){ e.preventDefault(); const v=$('#yrSayIn').value.trim(); if(!v||!YRM) return; yrSay('하루',v); $('#yrSayIn').value=''; const id=YRM.id;
    const others=YRM.players.filter(p=>!p.me); if(others.length&&Math.random()<.6) setTimeout(()=>{ if(yrAlive(id)) yrSay(pick(others).name,pick(REPLIES)) },1200) }
});

document.addEventListener('contextmenu',e=>{ const c=e.target.closest('[data-ms]'); if(!c) return; e.preventDefault(); msFlag(+c.dataset.ms) });
document.addEventListener('keydown',e=>{
  if(!$('#mini').classList.contains('on')||stack.length||mgGame!=='sudoku'||(e.target.matches?e.target:document.body).matches('input,textarea,select')) return;
  if(/^[1-9]$/.test(e.key)){ sdInput(+e.key); e.preventDefault() }
  else if(e.key==='0'||e.key==='Backspace'||e.key==='Delete'){ sdInput(0); e.preventDefault() }
  else if(e.key==='m'||e.key==='M'){ SD.memoOn=!SD.memoOn; renderSudoku() }
  else if(/^Arrow/.test(e.key)){ e.preventDefault(); let i=SD.sel<0?0:SD.sel; const r=Math.floor(i/9),c=i%9;
    i=e.key==='ArrowUp'?((r+8)%9)*9+c:e.key==='ArrowDown'?((r+1)%9)*9+c:e.key==='ArrowLeft'?r*9+(c+8)%9:r*9+(c+1)%9; SD.sel=i; renderSudoku(); document.querySelector(`[data-sd="${i}"]`)?.focus({preventScroll:true}) }
});

/* ======================= ANNOTATION ======================= */
let annoOn=false;
function refreshAnno(){
  $$('.anno-dot').forEach(d=>d.remove());
  document.body.classList.toggle('annot',annoOn);
  $('#annoList').classList.toggle('on',annoOn);
  if(!annoOn) return;
  const scr=$('.screen.on');
  const items=[...$$('[data-anno]',scr),...($('#chat').classList.contains('on')?[$('#chat')]:[])].filter(e=>e.getClientRects().length);
  $('#annoH').textContent=`ANNOTATIONS — ${scr.getAttribute('aria-label')}`;
  $('#annoOl').innerHTML=items.map(e=>`<li>${esc(e.dataset.anno)}</li>`).join('');
  items.forEach((e,i)=>{const r=e.getBoundingClientRect(),d=document.createElement('div');
    d.className='anno-dot';d.textContent=i+1;
    if(getComputedStyle(e).position==='fixed'){d.style.position='fixed';d.style.left=Math.max(4,r.left-8)+'px';d.style.top=Math.max(4,r.top-8)+'px'}
    else{d.style.left=Math.max(4,r.left+scrollX-8)+'px';d.style.top=Math.max(4,r.top+scrollY-8)+'px'}
    document.body.appendChild(d)});
}

/* ======================= EVENTS ======================= */
document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t||t.closest('#chat')) return;
  const d=t.dataset;
  if(d.go){ if(d.chtab) ciTab=d.chtab; if(d.trwith&&trState==='idle'){trWith=d.trwith;trTab='direct'} if(d.tab) arTab=+d.tab; if(d.act) lifeSel=d.act; if(d.shcat) shCat=d.shcat; go(d.go); return }
  if(d.open){ if(d.open!=='drawer'&&stack.includes('drawer')) close(); open(d.open,{mode:d.mode}); return }
  if('close' in d){ if(d.close==='det') $('#arDet').classList.remove('on'); else close(); return }
  if(d.toast){ toast(d.toast); return }
  if(d.slot){ slotAction(d.slot,+d.i); return }
  if(d.settab){ setTab=d.settab; renderSettings(); return }
  if(d.bagtab){ renderBag(d.bagtab); return }
  if(d.craft){ const [k,i]=d.craft.split(':'); craft(k,+i); return }
  if(d.cftab){ cfTab=d.cftab; refreshInvViews(); return }
  if(d.cfcat){ cfCat=d.cfcat; refreshInvViews(); return }
  if(d.eat){ eatFood(d.eat); return }
  if(d.eatparty){ eatParty(d.eatparty); return }
  if(d.cfqty){ cfQty=+d.cfqty; refreshInvViews(); return }
  if(d.exunlock!=null){ hwExUnlock(+d.exunlock); return }
  if(d.notice){ renderNotice(+d.notice); return }
  if(d.mail){ mlSel=+d.mail; renderMail(); return }
  if(d.claim){ claim(+d.claim); renderMail(); return }
  if(d.ov){ ovPage=+d.ov; renderOverview(); return }
  if(d.artab){ arTab=+d.artab; arSel=0; renderArchive(); return }
  if(d.card){ if('locked' in d) toast('해금 조건: 해당 활동으로 처음 획득 시'); else showDetail(+d.card); return }
  if(d.act){ lifeSel=d.act; renderLife(); return }
  if(d.co){ coSel=+d.co; if(hwCoHidden(coSel)) coSel=0; renderCoop(); return }
  if(d.shcat){ shCat=d.shcat; renderShop(); return }
  if(d.buy){ buyI=+d.buy; buyQ=1; open('buy'); return }
  if(d.q){ const L=Math.min(left(SHOP[buyI]),99); buyQ=Math.max(1,Math.min(L,buyQ+(+d.q))); renderBuy(); return }
  if(d.sell&&ITEM[d.sell]&&ITEM[d.sell].bound) return toast('이 아이템은 판매할 수 없어요');
  if(d.sell){ const k=d.sell, inp=t.parentElement.querySelector('[data-sellq]'), n=d.all==='1'?INV[k]:Math.floor(+(inp&&inp.value)||0); if(!(n>=1)) return toast('판매할 개수를 적어 주세요'); if(n>INV[k]) return toast(`${INV[k]}개까지만 팔 수 있어요`); INV[k]-=n; WALLET.gold+=n*SELL[k]; window.HW_ev&&window.HW_ev('sell',n,{earn:n*SELL[k]}); toast(`${k} ×${n} 판매 — ${fmt(n*SELL[k])} 글라디`); renderWallet(); hwKeep(renderShop); hwSaveSoon(); return }
  if(d.person){ relSel=+d.person; renderRel(); return }
  if(d.reltype){ requestRel(d.reltype); return }
  if(d.rq){ const r=REQS.splice(+d.i,1)[0]; if(d.rq==='ok'){ PEOPLE.push({name:r.name,ch:r.ch,lv:10,type:r.type,aff:0,alv:1,online:true,raids:0,gifts:0}); toast(`${r.name}와(과) 「${r.type}」 관계가 되었습니다`) } else toast('신청을 거절했습니다'); renderRel(); return }
  if(d.gift){ const p=PEOPLE[relSel]; INV[d.gift]--; p.gifts++; addAff(p,15); toast(`${p.name}에게 ${d.gift}을(를) 선물했습니다 (♡+15)`); renderGift(); renderRel(); return }
  if(d.cohab){ inviteCohab(d.cohab); return }
  if(d.unres){ const r=residents[+d.unres]; ask(`${r.name}와(과)의 동거를 해제합니다. 함께 꾸민 가구는 집주인 보관함에 남습니다.`,()=>{ residents.splice(+d.unres,1); addChat({ch:'sys',w:'SYSTEM',t:`${r.name}와(과)의 동거가 해제되었습니다.`}); refreshSocial() }); return }
  if(d.roomTab){ room=d.roomTab; fuSel=null; renderHouse(); return }
  if(d.pal){ palSel=palSel===d.pal?null:d.pal; fuSel=null; renderHouse(); return }
  if(d.fu){ if(!deco) return toast(`${layout[room][+d.fu].f} — 꾸미기 모드에서 편집할 수 있습니다`); fuSel=fuSel===+d.fu?null:+d.fu; palSel=null; renderHouse(); return }
  if(d.cell){ const [x,y]=d.cell.split(',').map(Number); cellClick(x,y); return }
  if(d.whisper){ close(); openDM(d.whisper); return }
  if(d.skill){ useSkill(d.skill); return }
  if(d.sklearn){ const k=d.sklearn; const c=learnCost(k); if(canLearn(k)&&SKP>=c){SKP-=c;SPENT[k]=(SPENT[k]||0)+c;SKLV[k]=1;toast(`${skDef(k).n} 습득! (−${c}P)`)} renderSkillWin(); return }
  if(t.id==='skReset'){ resetTree(); return }
  if(d.sksel){ skSel=d.sksel; renderSkillWin(); return }
  if(d.skdown){ skDown(d.skdown); return }
  if(d.skup){ const c=upCost(d.skup); if(SKP>=c&&SKLV[d.skup]<5){SKP-=c;SPENT[d.skup]=(SPENT[d.skup]||0)+c;SKLV[d.skup]++;toast(`${skDef(d.skup).n} Lv.${SKLV[d.skup]} (−${c}P)`)} renderSkillWin(); return }
  if(d.jsksel){ jskSel=d.jsksel; jobSkPanel(); return }
  if(d.jskeq){ const s=skDef(d.jskeq), J=window.HW_PX&&window.HW_PX.jobs?window.HW_PX.jobs():{}; if(!s||J.c!==s.job||(J.clv||1)<s.jlv) return toast('직업과 직업 레벨이 맞아야 해요'); if(d.ult) LOADOUT[3]=s.k; else { const i=+d.sl, prev=LOADOUT.indexOf(s.k); if(prev>=0&&prev!==i) LOADOUT[prev]=LOADOUT[i]; LOADOUT[i]=s.k } toast(`${s.n} 장착 — 다음 전투부터 적용`); renderSkillWin(); return }
  if(d.skeq){ if(!learned(d.skeq)) return toast('먼저 스킬을 배워야 합니다'); if(skDef(d.skeq).passive) return toast('패시브는 장착하지 않아도 항상 적용돼요'); if(d.ult) LOADOUT[3]=d.skeq; else { const i=+d.sl, prev=LOADOUT.indexOf(d.skeq); if(prev>=0&&prev!==i) LOADOUT[prev]=LOADOUT[i]; LOADOUT[i]=d.skeq } toast(`${skDef(d.skeq).n} 장착 — 다음 전투부터 적용`); renderSkillWin(); return }
  if(d.confirm){ ask(d.confirm==='title'?'타이틀로 돌아갑니다. 진행 중인 전투는 포기 처리됩니다.':'전투를 포기하고 협동 전투 화면으로 돌아갑니다. 보상은 받을 수 없습니다.',()=>go(d.confirm)); return }
  if(t.id==='cfOk'){ const fn=pending; pending=null; close(); fn&&fn(); return }
  if(t.id==='byOk'){ doBuy(); return }
  if(t.id==='decoBtn'&&HSV){ if(!HSV.can){ toast('집주인이 「동거인 꾸미기 허용」을 켜야 꾸밀 수 있어요'); return } deco=!deco; palSel=null; fuSel=null; renderHouse(); if(!deco) window.HW_COHAB&&window.HW_COHAB.submit(); return }
  if(t.id==='decoBtn'){ deco=!deco; palSel=null; fuSel=null; if(!deco) toast('배치를 저장했습니다 (동거인에게도 반영)'); renderHouse(); if(!deco){ hwSaveSoon(); window.HW_COHAB&&window.HW_COHAB.publish(true) } return }
  if(t.id==='rotBtn'){ const o=layout[room][fuSel], b=FURN[o.f], r0=o.r!=null?(+o.r%4):(o.w!==b.w?1:0), r=(r0+1)%4, nw=r%2?b.h:b.w, nh=r%2?b.w:b.h; if(fits(o,o.x,o.y,nw,nh,o)){ o.r=r; o.w=nw; o.h=nh; renderHouse(); toast(`${o.f} — ${['정면','오른쪽','뒤','왼쪽'][r]} 방향`) } else toast('공간이 부족해 회전할 수 없습니다'); return }
  if(t.id==='stashBtn'){ layout[room].splice(fuSel,1); fuSel=null; renderHouse(); return }
  if(t.id==='coDeco'){ coDeco=!coDeco; renderHouse(); hwSaveSoon(); window.HW_COHAB&&window.HW_COHAB.publish(true); toast(coDeco?'동거인도 방을 꾸밀 수 있습니다':'집주인만 방을 꾸밀 수 있습니다'); return }
  if(t.id==='relCohab'){ inviteCohab(PEOPLE[relSel].name); return }
  if(t.id==='relCut'){ const p=PEOPLE[relSel]; ask(`${p.name}와(과)의 「${p.type}」 관계를 해제합니다. 동거 중이라면 동거도 함께 해제됩니다.`,()=>{ p.type=null; const k=residents.findIndex(r=>r.name===p.name); if(k>0) residents.splice(k,1); refreshSocial() }); return }
  if(t.id==='mlAll'){ const n=mailCount(); MAILS.forEach((m,i)=>{ if(m.gid&&!m.got&&window.HW_giftClaim){ window.HW_giftClaim(m,true); return } if(hasItems(m)&&!m.got){Object.entries(m.items).forEach(([k,v])=>INV[k]=(INV[k]||0)+v);m.got=true} }); toast(`우편 ${n}통의 보상을 모두 받았습니다`); refreshInvViews(); renderMail(); return }
  if(t.id==='setApply'){ close(); toast('설정이 적용되었습니다'); return }
  if(t.id==='setReset'){ renderSettings(); toast('기본값으로 되돌렸습니다'); return }
  if(t.id==='matchBtn'){ toggleMatch(); return }
  if(t.id==='readyBtn'){ party[0].ready=!party[0].ready; renderParty(); window.HW_COOPNET&&window.HW_COOPNET.ready(party[0].ready); return }
  if(t.id==='departBtn'){ if(COOP[coSel]&&COOP[coSel].daily){ if(party.some(p=>p&&!p.me)){ toast('오늘의 보스는 혼자 도전해요 — 파티를 비우고 출발하세요'); return } const dl=window.HW_PX&&window.HW_PX.daily&&window.HW_PX.daily(); if(dl&&dl.tries>=3){ toast('오늘의 보스 도전은 하루 3번까지예요 — 내일 다시 도전하세요'); return } } const nb=window.HW_COOPNET&&window.HW_COOPNET.blockDepart(); if(nb){ toast(nb); return } const rl=hwRaidLock(coSel); if(rl){ toast(rl); return } { const cc=COOP[coSel]||{}, pn=party.filter(Boolean).length; if(cc.min>1&&pn<cc.min){ toast(`${cc.n}: ${cc.min}명이 모여야 출발할 수 있어요 (지금 ${pn}명) — 친구를 파티에 초대하세요`); return } if(cc.max&&pn>cc.max){ toast(`${cc.n}: ${cc.max}명까지만 들어갈 수 있어요`); return } } window.HW_COOPNET&&window.HW_COOPNET.start(coSel); if(matchT){clearInterval(matchT);matchT=null} party[0].ready=false; go('battle'); return }
  if(t.id==='pvLeave'){ ask('파티에서 나갑니다. 다른 파티원과의 연결이 끊어집니다.',()=>{ if(matchT){clearInterval(matchT);matchT=null} window.HW_COOPNET&&window.HW_COOPNET.leave(); party=[{...party[0],ready:false},null,null,null]; addChat({ch:'sys',w:'SYSTEM',t:'파티에서 나갔습니다.'}); renderLobbyParty(); renderPartyView(); toast('파티에서 나갔습니다') }); return }
  if(t.id==='roomsRefresh'){ renderRooms(); toast('방 목록을 새로고침했습니다'); return }
  if(t.id==='lfDo'){ lifeAct(); return }
  if(t.id==='endTalk'){ endDialogue(); return }
  if(t.id==='annoBtn'){ annoOn=!annoOn; t.setAttribute('aria-pressed',annoOn); refreshAnno(); return }
  if(t.closest('.seg')){ $$('button',t.closest('.seg')).forEach(b=>b.setAttribute('aria-pressed',b===t)) }
});
$('#scrim').addEventListener('click',()=>{ if(stack[stack.length-1]==='confirm'&&cfLock) return; close() });
document.addEventListener('input',e=>{ if((e.target.matches?e.target:document.body).matches('[data-out]')) e.target.nextElementSibling.textContent=e.target.value });
document.addEventListener('keydown',e=>{
  const scr=$('.screen.on')?.id, inChat=e.target.id==='chInput';
  if(inChat){ if(e.key==='Escape'){ e.target.blur(); setChat(false) } return }
  if(e.key==='Escape'){
    if($('#arDet').classList.contains('on')&&!stack.length){$('#arDet').classList.remove('on');return}
    if(stack[stack.length-1]==='confirm'&&cfLock) return;
    if(close()) return;
    if(scr==='battle') open('pause')
    return;
  }
  if(stack.length||(e.target.matches?e.target:document.body).matches('input,select,textarea')) return;
  if(scr==='title'&&e.key==='Enter'&&!e.target.closest('button')) return go('lobby');
  if(scr!=='battle') return;
  if(e.key==='Enter'){ e.preventDefault(); setChat(true); return }
  if(e.key===' '){ e.preventDefault(); useSkill('dodge'); return }
  const sk=SKILLS.find(x=>x.key===e.key); if(sk) useSkill(sk.k);
});
window.addEventListener('hashchange',()=>{ const id=location.hash.slice(1); HWNAV.n=Math.max(0,HWNAV.n-1);
  if(document.body.dataset.screen==='battle'&&inBattle&&id!=='battle'){ history.pushState(null,'','#battle'); HWNAV.n++; if(!stack.includes('pause')) open('pause'); return }   /* 전투 중 뒤로가기 → 일시정지 메뉴 */
  if(stack.length&&!(stack[stack.length-1]==='confirm'&&cfLock)) closeAll();
  if(/^p_/.test(id)){ if(id!==CURPAGE||!$('#cpage').classList.contains('on')) go(id,{fromPop:true}); return } if(SCREENS.includes(id)&&!$('#'+id).classList.contains('on')) go(id,{fromPop:true}) });
document.addEventListener('click',e=>{ if(e.target.closest('[data-hwback]')){ e.preventDefault(); hwBack() } });
setInterval(()=>{ if(st<100&&!busy){st=Math.min(100,st+1);const m=$('#lfSt');if(m){m.style.width=st+'%';m.parentElement.previousElementSibling.textContent=`스태미나 ${Math.round(st)} / 100`}} },2400);
const ro=new ResizeObserver(()=>annoOn&&refreshAnno()); ro.observe(document.body);

/* ======================= HW API (관리자 패널 · 콘텐츠 코어 연동) ======================= */
const hwClone=o=>JSON.parse(JSON.stringify(o));
/* ---- 시연용 가짜 사람 데이터 제거 (친구·관계·채팅 기록·그룹·거래소 글·우편) ---- */
(function hwNoFake(){
  PEOPLE.splice(0); YR_ROOMS.splice(0); REQS=[]; FRIENDS=new Set(); FREQS=[]; GROUPS.splice(0); FEED.length=0; USER_POOL.splice(0);
  Object.keys(STATUS).forEach(k=>delete STATUS[k]); Object.keys(PARTNER_OFFER).forEach(k=>delete PARTNER_OFFER[k]);
  CHAT.splice(1); MARKET=[]; MAILS.splice(0); dmSel=null; grpSel=null; relSel=0;
})();
/* ---- 플레이어 상태: 저장 · 불러오기 · 새로 시작 (hw-core.js가 계정/브라우저에 저장) ---- */
const HW_BASE={stat:{...STAT0},stp:STP,sklv:{...SKLV},skp:SKP,loadout:[...LOADOUT],ownWall:[...OWN_WALL],ownFloor:[...OWN_FLOOR]};
const hwPlots=()=>Array.from({length:9},(_,i)=>i<6?{c:null}:{c:null,lock:true});
function hwGetState(){
  return {v:1,gold:WALLET.gold,inv:{...INV},eq:{...EQ},eql:{...EQL},stat:{...STAT},stp:STP,
    acts:Object.fromEntries(ACT_KEYS.map(k=>[k,{lv:ACTS[k].lv,exp:ACTS[k].exp}])),
    prof:Object.fromEntries(Object.keys(PROF).map(k=>[k,{lv:PROF[k].lv,exp:PROF[k].exp}])),
    sklv:{...SKLV},skp:SKP,spent:{...SPENT},loadout:[...LOADOUT],
    lgs:hwClone(LGS),sp:hwClone(SP),mg:hwClone(MGBEST),
    furn:Object.fromEntries(Object.entries(FURN).filter(([,f])=>f.n).map(([k,f])=>[k,f.n])),
    coDeco,owned:[...OWNED],curHouse,mainHouse,layouts:hwClone(LAYOUTS),roomdeco:hwClone(ROOMDECO),ownWall:[...OWN_WALL],ownFloor:[...OWN_FLOOR],
    bought:Object.fromEntries(SHOP.filter(p=>p.bought).map(p=>[p.n,p.bought])),
    mylist:hwClone(MYLIST),trlog:hwClone(TR_LOG.slice(0,60)),saves:hwClone(saves),
    ach:window.HW_ACH?window.HW_ACH.get():null,comm:window.HW_COMM?window.HW_COMM.get():null,tut:window.HW_TUT?window.HW_TUT.get():null,name:ME,charimg:CHARIMG&&CHARIMG.length<600000?CHARIMG:null,look:window.HW_LOOK?window.HW_LOOK.get():null,px:window.HW_PX?window.HW_PX.get():(window.HW_PX_PENDING||null)};
}
function hwFreshState(start){
  start=start||{}; const inv={}; Object.keys(INV).forEach(k=>inv[k]=0);
  (start.items||[]).forEach(r=>{ if(r&&r.n) inv[r.n]=(inv[r.n]||0)+Math.max(0,+r.q||0) });
  const furn={}; (start.furn||[]).forEach(r=>{ if(r&&r.n&&FURN[r.n]) furn[r.n]=(furn[r.n]||0)+Math.max(0,+r.q||0) });
  const h=HOUSES.some(x=>x.id===start.house)?start.house:'town';
  return {v:1,fresh:true,gold:Math.max(0,+start.gold||0),inv,eq:{},stat:{...HW_BASE.stat},stp:HW_BASE.stp,acts:{},prof:{},sklv:{...HW_BASE.sklv},skp:HW_BASE.skp,spent:{},loadout:[...HW_BASE.loadout],
    lgs:{},sp:{done:[],flags:{}},mg:{},furn,owned:[h],curHouse:h,mainHouse:h,layouts:{},roomdeco:{},ownWall:[...HW_BASE.ownWall],ownFloor:[...HW_BASE.ownFloor],
    bought:{},mylist:[],trlog:[],saves:[null,null,null,null],charimg:null,look:null};
}
const hwDefName=()=>{ const u=window.HW&&window.HW.user; return (u&&u.user_metadata&&u.user_metadata.nick)||'시드' };
function hwSetName(n,quiet){
  n=String(n||'').replace(/\s+/g,' ').trim().slice(0,12)||hwDefName(); ME=n; window.HW_ME=n;
  document.querySelectorAll('[data-hwme]').forEach(e=>e.textContent=n);
  if(party[0]&&party[0].me) party[0].name=`${n} (나)`; const own=residents.find(r=>r.role==='집주인'); if(own) own.name=`${n} (나)`;
  if(quiet) return n;
  try{ renderLobbyParty(); renderStLobby(); window.HW_refreshArt&&window.HW_refreshArt() }catch(e){}
  const scr=document.body.dataset.screen; if(scr&&scr!=='title'&&scr!=='battle') go(scr==='cpage'?CURPAGE:scr);
  return n;
}
function hwSetState(s){
  if(!s||typeof s!=='object') return;
  if(s.inv){ const A={['회복'+' 물약']:'응급 수액',['상급 회복'+' 물약']:'고농축 수액'}; for(const o in A) if(s.inv[o]){ s.inv[A[o]]=(s.inv[A[o]]||0)+s.inv[o]; delete s.inv[o] } }
  window.HW_PX_PENDING=s.px||null; window.HW_PX&&window.HW_PX.set(s.px||null);
  WALLET.gold=Math.max(0,+s.gold||0); goldPrev=null;
  for(const k in INV) INV[k]=0; Object.entries(s.inv||{}).forEach(([k,v])=>INV[k]=Math.max(0,+v||0));
  Object.assign(EQ,{weapon:null,head:null,body:null,acc:null,acc2:null,acc3:null,ring:null},s.eq||{});
  ACC_SL.forEach(k=>{ if(EQ[k]==='결혼 반지'){ EQ[k]=null; if(!EQ.ring) EQ.ring='결혼 반지'; else INV['결혼 반지']=(INV['결혼 반지']||0)+1 } });   /* 예전에 장신구 칸에 끼운 반지는 전용 칸으로 옮김 */
  Object.keys(EQ).forEach(k=>{ if(EQ[k]&&!ITEM[EQ[k]]) EQ[k]=null });
  Object.assign(EQL,{rod:null,float:null,pick:null,farm:null,lamp:null},s.eql||{}); if(!s.eql) eqlAuto();   /* 예전 저장: 가진 도구 중 가장 좋은 것을 자동 장착 */
  Object.assign(STAT,HW_BASE.stat,s.stat||{}); STP=s.stp!=null?+s.stp:HW_BASE.stp;
  Object.keys(STAT).forEach(k=>{ if(STAT[k]>STAT_CAP){ STP+=STAT[k]-STAT_CAP; STAT[k]=STAT_CAP } });
  ACT_KEYS.forEach(k=>{ const a=(s.acts||{})[k]||{}; ACTS[k].lv=a.lv||1; ACTS[k].exp=a.exp||0 });
  Object.keys(PROF).forEach(k=>{ const a=(s.prof||{})[k]||{}; PROF[k].lv=a.lv||1; PROF[k].exp=a.exp||0 });
  Object.assign(SKLV,HW_BASE.sklv,s.sklv||{}); SKP=s.skp!=null?+s.skp:HW_BASE.skp;
  for(const k in SPENT) delete SPENT[k]; Object.assign(SPENT,s.spent||{});
  LOADOUT=Array.isArray(s.loadout)&&s.loadout.length?s.loadout.slice():HW_BASE.loadout.slice();
  for(const k in LGS) delete LGS[k]; Object.assign(LGS,hwClone(s.lgs||{})); if(!Array.isArray(LGS.plots)) LGS.plots=hwPlots(); LGS.toff=LGS.toff||0; LGS.exp=LGS.exp||null; lgSave();
  SP=s.sp&&Array.isArray(s.sp.done)?hwClone(s.sp):{done:[],flags:{}}; if(!SP.flags) SP.flags={}; stSave();
  for(const k in MGBEST) delete MGBEST[k]; Object.assign(MGBEST,s.mg||{}); mgSave();
  Object.entries(FURN).forEach(([k,f])=>f.n=Math.max(0,+(s.furn||{})[k]||0));
  OWNED.clear(); (Array.isArray(s.owned)&&s.owned.length?s.owned:['town']).filter(id=>HOUSES.some(h=>h.id===id)).forEach(id=>OWNED.add(id)); if(!OWNED.size) OWNED.add('town');
  coDeco=s.coDeco!==false; HSV=null;
  curHouse=OWNED.has(s.curHouse)?s.curHouse:[...OWNED][0]; mainHouse=OWNED.has(s.mainHouse)?s.mainHouse:curHouse;
  HOUSES.forEach(h=>{ const L=s.layouts&&s.layouts[h.id]; LAYOUTS[h.id]=L?hwClone(L):Object.fromEntries(h.rooms.map(r=>[r,[]])) });
  for(const k in ROOMDECO) delete ROOMDECO[k]; Object.assign(ROOMDECO,hwClone(s.roomdeco||{}));
  OWN_WALL.clear(); (s.ownWall||HW_BASE.ownWall).forEach(x=>OWN_WALL.add(x)); OWN_FLOOR.clear(); (s.ownFloor||HW_BASE.ownFloor).forEach(x=>OWN_FLOOR.add(x));
  ROOMS=H().rooms; layout=LAYOUTS[curHouse]; room=ROOMS[0]; deco=false; palSel=null; fuSel=null;
  SHOP.forEach(p=>p.bought=Math.max(0,+(s.bought||{})[p.n]||0));
  MYLIST=Array.isArray(s.mylist)?hwClone(s.mylist):[]; TR_LOG=Array.isArray(s.trlog)?hwClone(s.trlog):[];
  saves=Array.isArray(s.saves)?hwClone(s.saves):[null,null,null,null];
  CHARIMG=s.charimg||null; window.HW_CHARIMG=CHARIMG;
  if(CHARIMG&&CHARIMG.length>100000){ const big=CHARIMG; hwShrinkImg(big,480).then(u=>{ if(CHARIMG===big&&u!==big){ CHARIMG=u; window.HW_CHARIMG=u; try{ localStorage.setItem('hw-charimg',u) }catch(e){} try{ renderCiSlot() }catch(e){} window.HW_refreshArt&&window.HW_refreshArt() } }) }   /* 예전에 올린 큰 이미지는 불러올 때 한 번 줄여 둠 → 다음 저장부터 가벼워짐 */
  hwSetName(s.name&&s.name!=='하루'?s.name:'',true);
  window.HW_ACH&&window.HW_ACH.set(s.ach||null);
  window.HW_COMM&&window.HW_COMM.set(s.comm||null);
  window.HW_TUT&&window.HW_TUT.set(s.tut||null);
  if(window.HW_LOOK) window.HW_LOOK.set(s.look);
  stCh=(stCur()?.ch)||stLastCh(); stSel=stCur()?.id||((STORY.find(c=>c.id===stCh)||{eps:[]}).eps.slice(-1)[0]||{}).id;
  try{ renderWallet(); renderMailBadge(); renderStLobby(); refreshInvViews() }catch(e){}
  const scr=document.body.dataset.screen; if(scr&&scr!=='title') go(scr==='cpage'?CURPAGE:scr);
}
window.HW_API={
  AU, auApply, COOP, NAV, SHOP, SH_CATS, AR, NT, STORY, ST_CAST, ST_BG, SP:()=>SP, SCREENS,
  get dealOff(){ return DEAL_OFF },
  go, open, close, toast, esc, rebuildNav, renderShop, renderArchive, renderNotice, renderStory, renderStLobby, stPlay,
  furnKeys:()=>Object.keys(FURN), defaults:HW_DEF,
  addItems(o){ Object.entries(o||{}).forEach(([k,v])=>INV[k]=(INV[k]||0)+(+v||0)); window.HW_PX&&window.HW_PX.gotItems&&window.HW_PX.gotItems(o); try{ refreshInvViews() }catch(e){} },
  cast:()=>ST_CAST, invAll:()=>({...INV}), startBattle(co,ep){ const prev=coSel; coSel=Math.max(0,Math.min(COOP.length-1,+co||0)); const c=ep&&stCur(); if(c&&c.id===ep&&c.co===coSel){ stPrevCo=prev; STORY_FIGHT=ep; toast('파티장과 같은 이야기를 진행 중이라 내 스토리도 함께 진행돼요') } go('battle') },
  mails:MAILS, refreshMail(){ renderMailBadge(); if($('#mail').classList.contains('on')) renderMail() },
  addGold(n){ WALLET.gold=Math.max(0,WALLET.gold+(+n||0)); renderWallet() }, stories:()=>ST_ALL.map(e=>({id:e.id,type:e.type,ch:e.ch,lock:e.chLock,t:e.t})), coopNames:()=>COOP.map(c=>c.n), exRuns:()=>exList().map(E=>({r:E.r,n:(ROUTES[E.r]||{}).n,at:E.at,dur:E.dur,stuck:!!E.stuck,sos:E.sos||null})), exSetSos(j,id){ const E=exList()[j]; if(E){ E.sos=id; lgSave(); try{ if(lgOpen()&&lgMode==='explore') renderExplore() }catch(e){} } }, exRescued:(id,n)=>hwExRescued(id,n), routes:()=>ROUTES.map((r,i)=>({i,hid:!exOpen(i),n:exOpen(i)?r.n:'??? 비공개 탐사지',m:r.m,d:r.d,rope:!!r.rope,loot:r.loot.map(x=>x[0])})), exGo:i=>exGo(i), exMs:i=>exMs(ROUTES[i]), exCut:()=>exMs({m:1})/60000, exSlots:()=>exSlots(), exBusy:i=>exList().some(E=>E.r===i), openLife:k=>{ try{ go('life'); setTimeout(()=>{ const b=document.querySelector(`[data-act="${k}"]`); b&&b.click(); if(b&&k!=='craft') setTimeout(()=>{ const d=document.getElementById('lfDo'); d&&d.click() },60) },60) }catch(e){} }, coHidden:i=>hwCoHidden(i), evOn:c=>hwEvOn(c), loot:co=>hwLootTable(co),
  farmFig:()=>hwFarmFig(), closeAll:()=>closeAll(), get coSel(){ return coSel }, qName:(b,q)=>hwQName(b,q),
  renderParty:()=>{ try{ renderParty() }catch(e){} try{ renderPartyView() }catch(e){} },
  setCharImg:u=>{ CHARIMG=u||null; window.HW_CHARIMG=CHARIMG; try{ if(u) localStorage.setItem('hw-charimg',u) }catch(e){} try{ renderCiSlot() }catch(e){} window.HW_refreshArt&&window.HW_refreshArt() },
  setMyRole:r=>{ if(!['탱커','딜러','서포터'].includes(r)) return; party[0].role=r; hwChLv(); try{ renderLobbyParty() }catch(e){} try{ if(document.getElementById('coop').classList.contains('on')) renderCoop() }catch(e){} },
  tbCtx:()=>({co:coSel,coop:COOP[coSel],loadout:[...LOADOUT],db:SKILL_DB,dodge:DODGE,sklv:{...SKLV},tree:TREE,stat:{...STAT},eq:eqBonus(),food:hwFood(),yut:hwYut(),name:(party[0].name||'').replace(/ \(나\)$/,''),role:party[0].role,lv:window.HW_PX?window.HW_PX.lv:party[0].lv,look:window.HW_LOOK&&window.HW_LOOK.get?window.HW_LOOK.get():null,party:party.slice(1).filter(Boolean)}),
  tbWin:()=>{ inBattle=true; boss=.5; hitBoss(1,false,true) },
  tbLose:()=>{ inBattle=true; hp=1; hurt(5) },
  skIcon:k=>skIcon(k),
  ensureSkill:k=>{ if(SKLV[k]==null||SKLV[k]===0&&!SPENT[k]&&STARTER.includes(k)) SKLV[k]=1 },
  chatTab:t=>{ chTab=t; try{ renderChat() }catch(e){} }, qAble:n=>hwQable(n), addSkp(n){ SKP+=+n||0; if($('#skillwin').classList.contains('on')) renderSkillWin() }, addStp(n){ STP+=+n||0; if($('#char').classList.contains('on')) renderChar() }, setMyLv(l){ if(party[0]) party[0].lv=l; hwChLv(); try{ renderLobbyParty() }catch(e){} }, get skp(){ return SKP }, get stp(){ return STP }, invCount:n=>INV[n]||0, hasWedRing:()=>(INV['결혼 반지']||0)>0||Object.values(EQ).includes('결혼 반지'), dropWedRing(){ let n=INV['결혼 반지']||0; delete INV['결혼 반지']; Object.keys(EQ).forEach(k=>{ if(EQ[k]==='결혼 반지'){ EQ[k]=null; n++ } }); if(n&&$('#char').classList.contains('on')) renderChar(); return n }, furnSprite:(k,w,h,r)=>{ try{ return FURN[k]?spriteFor({f:k,w:w||FURN[k].w,h:h||FURN[k].h,r:r||0}):'' }catch(e){ return '' } }, furnInfo:k=>FURN[k]?{w:FURN[k].w,h:FURN[k].h,kind:fKind(k),n:FURN[k].n,free:free(k)}:null, furnList:()=>Object.keys(FURN), furnAdd(k,n){ if(FURN[k]){ FURN[k].n=Math.max(0,FURN[k].n+(+n||0)); return true } return false }, rerenderChar(){ if($('#char').classList.contains('on')) renderChar() }, renderArchive(){ if($('#archive').classList.contains('on')) renderArchive() }, itemInfo:n=>itemOf(n), trLog(t){ logTr(t) }, ask:(m,fn,k)=>ask(m,fn,k||'CONFIRM'), trFee:TR_FEE, renderTrade(){ if($('#trade').classList.contains('on')) renderTrade() }, marketLocalRefund(){ if(!MYLIST.length) return 0; const n=MYLIST.length; MYLIST.forEach(m=>INV[m.item]=(INV[m.item]||0)+m.qty); MYLIST=[]; refreshInvViews(); return n }, yt:{score:(k,d)=>ytScore(k,d),cats:YT_CAT,pips:PIPS,tot:sc=>scTot(sc),up:sc=>scUp(sc)}, renderYacht(){ if($('#mini').classList.contains('on')&&mgGame==='yacht') renderYacht() }, get ytMode(){ return ytMode }, qExp:q=>hwQExp(q), partyMeal(n,who){ if(ITEM[n]&&ITEM[n].eat) hwTaste(n,who) }, food:()=>hwFood(), buffTxt:s=>hwBuffTxt(s), cookDone(name,q){ SFX('craft'); refreshInvViews(); window.HW_ev&&window.HW_ev('craft_cook',q||1) }, get mgGame(){ return mgGame }, mgBest:()=>MGBEST, mgSave:()=>mgSave(), mgList:()=>renderMini(), cookList:()=>COOK.map(r=>({name:r[0],req:r[1],tier:r[2],item:ITEM[r[0]]||null})), cookProf:()=>({...PROF.cook}), cookExp(n){ this.profExp('cook',n) }, profExp(k,n){ const P=PROF[k]; if(!P) return; if(window.HW_PX&&window.HW_PX.job&&((k==='jewel'&&window.HW_PX.job('세공사'))||(k==='cook'&&window.HW_PX.job('요리사')))) n=Math.round(n*1.3); hwCraftExp(n/2); P.exp+=P.lv>=LV_CAP?0:n; let up=false; while(P.exp>=100&&P.lv<LV_CAP){ P.exp-=100; P.lv++; up=true } if(P.lv>=LV_CAP){P.lv=LV_CAP;P.exp=0} if(up) toast(`${P.n} 숙련도 Lv.${P.lv} 달성! 새 레시피가 열렸습니다`); refreshInvViews() }, battle:()=>({inBattle,hp,boss,co:coSel}), bossSync(v){ if(!inBattle) return; v=Math.max(0,+v||0); if(v<boss){ if(v<=0) return hitBoss(boss+1,true,true); boss=v; updateBars() } }, allyHp(uid,v){ const al=party.filter(p=>p&&!p.me), i=al.findIndex(p=>p.uid===uid); const el=document.querySelector(`#bParty [data-ally="${i}"]`); if(el) el.style.width=Math.max(0,Math.min(100,+v||0))+'%' }, partySet(list){ const me0=party[0]; party=[me0,null,null,null]; (list||[]).slice(0,3).forEach((m,i)=>party[i+1]={name:m.name||'시드',uid:m.uid,title:m.title||null,role:m.role||'딜러',lv:+m.lv||1,ready:!!m.ready,friend:true,lead:!!m.lead,look:m.look||null,job:m.job||null}); try{ renderParty() }catch(e){} try{ renderLobbyParty() }catch(e){} }, partyReady(uid,r){ const p=party.find(x=>x&&x.uid===uid); if(p){ p.ready=!!r; try{ renderParty() }catch(e){} } }, setCo(i){ coSel=Math.max(0,Math.min(COOP.length-1,+i||0)); if($('#coop').classList.contains('on')) renderCoop() }, party:()=>party, partyAdd(m){ if(!m||party.some(p=>p&&m.uid&&p.uid===m.uid)) return 'dup'; const i=party.indexOf(null); if(i<0) return 'full'; party[i]={name:m.name||'시드',uid:m.uid,title:m.title||null,role:m.role||'딜러',lv:+m.lv||1,ready:true,friend:true}; renderParty(); renderLobbyParty(); return 'ok' }, partyRemove(uid){ const i=party.findIndex(p=>p&&!p.me&&p.uid===uid); if(i>0){ party[i]=null; renderParty(); renderLobbyParty() } }, raidLock:co=>hwRaidLock(+co||0), openLayer:(id)=>open(id), chatIn(m,quiet){ if(m.id&&CHAT.some(x=>x.id===m.id)) return; if(quiet){ CHAT.push(m); return } addChat(m) },
  chatLoad(list){ for(let i=CHAT.length-1;i>=0;i--) if(CHAT[i].ch==='all') CHAT.splice(i,1); list.forEach(m=>CHAT.push(m)); markSeen('all'); renderChat(); if($('#social').classList.contains('on')) renderSocial(true) }, renderFriends:()=>{ try{ if($('#social').classList.contains('on')) renderFriends() }catch(e){} }, raidNeed:()=>hwRaidNeed(),
  getState:hwGetState, setState:hwSetState, freshState:hwFreshState, setName:hwSetName, get name(){ return ME }, hwName:s=>hwName(s),
  itemNames:()=>[...new Set([...Object.keys(INV),...Object.keys(ITEM)])].sort(), houses:()=>HOUSES.map(h=>[h.id,h.n]),
  snapshot(k){ return k==='nav'?hwClone(NAV):k==='shop'?{cats:[...SH_CATS],items:SHOP.map(({bought,...p})=>hwClone(p)),dealOff:DEAL_OFF}
    :k==='archive'?hwClone(AR):k==='notices'?hwClone(NT):k==='story'?hwClone(STORY):k==='cast'?hwClone(ST_CAST):null },
  setNav(n){ if(Array.isArray(n)) NAV.splice(0,NAV.length,...n.map(x=>[x[0],x[1]])); hwNavAuto(); rebuildNav() },
  setShop(s){ if(s) hwSetShop(s) },
  setArchive(a){ if(Array.isArray(a)) AR.splice(0,AR.length,...hwClone(a)) },
  setNotices(n){ if(n&&Array.isArray(n.posts)){ NT.cats=hwClone(n.cats||[]); NT.posts=hwClone(n.posts) } },
  setStory(st,cast){ if(Array.isArray(st)) STORY.splice(0,STORY.length,...hwClone(st)); if(cast&&typeof cast==='object'){ for(const k in ST_CAST) delete ST_CAST[k]; Object.assign(ST_CAST,hwClone(cast)) } stRebuild();
    if(!STORY.some(c=>c.id===stCh)) stCh=stLastCh(); if(!ST_ALL.some(e=>e.id===stSel)) stSel=(stCur()||ST_ALL[ST_ALL.length-1]||{}).id },
  refresh(){ const s=document.body.dataset.screen;
    if(s==='shop') renderShop(); if(s==='archive') renderArchive(); if(s==='story') renderStory();
    try{ renderStLobby() }catch(e){}
    if($('#notice').classList.contains('on')) renderNotice(); }
};


document.addEventListener('input',e=>{ const q=e.target.closest&&e.target.closest('[data-ivq]'); if(!q) return; ivQ=q.value.trim(); const pos=q.selectionStart;
  if($('#bag').classList.contains('on')) renderBag(bagTab); else if($('#char').classList.contains('on')) renderChar();
  const n=document.querySelector('[data-ivq]'); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos) }catch(_){} } });
/* ---------- v3 새 재료 · 장비 ---------- */
Object.assign(ITEM,{
 '흑요석':{cat:'재료',d:'유적 깊은 곳의 검은 화산 유리. 무기·갑주 재료.',price:180},
 '미스릴광석':{cat:'재료',d:'협곡 절벽과 별똥 분화구에서 나는 가볍고 단단한 은청색 광석.',price:320},
 '월장석 원석':{cat:'재료',d:'달빛처럼 푸르게 일렁이는 원석. 수정 동굴·별똥 분화구에서 나와요.',price:420},
 '금강석 원석':{cat:'재료',d:'오르비스-7에서 가장 단단한 원석. 협곡·분화구의 아주 깊은 곳에서만.',price:900},
 '별빛 수정':{cat:'재료',d:'떨어진 별 조각이 굳은 수정. 마력을 머금고 있어요.',price:520},
 '백화 결정':{cat:'재료',d:'백화가 굳어 생긴 하얀 결정. 만지면 차갑게 저려요.',price:460},
 '철 단검':{cat:'장비',slot:'weapon',st:{atk:7,agi:2},d:'가볍게 휘두르는 짧은 단검.',price:260},
 '은빛 장검':{cat:'장비',slot:'weapon',st:{atk:15},d:'은으로 날을 세운 균형 잡힌 장검.',price:520},
 '견습 지팡이':{cat:'장비',slot:'weapon',st:{atk:3,int:3},d:'마른 가지를 다듬은 연습용 지팡이. 공명을 처음 배우는 시드에게.',price:90},
 '이끼 덩굴 지팡이':{cat:'장비',slot:'weapon',st:{atk:5,int:5,vit:1},d:'살아 있는 이끼가 감긴 지팡이. 쥐고 있으면 숨이 편해져요.',price:300},
 '은방울 지팡이':{cat:'장비',slot:'weapon',st:{atk:8,int:7},d:'끝에 매단 은방울이 주사위가 구를 때마다 맑게 울려요.',price:620},
 '흑요석 공명 지팡이':{cat:'장비',slot:'weapon',st:{atk:12,int:9,agi:-1},d:'검은 유리 속에서 소리가 몇 번이고 되울리는 무거운 지팡이.',price:1250},
 '월장석 지팡이':{cat:'장비',slot:'weapon',st:{atk:14,int:12},d:'달빛을 머금은 월장석이 밤마다 희미하게 빛나요.',price:1900},
 '백화 결정 지팡이':{cat:'장비',slot:'weapon',st:{atk:16,int:14,luk:2},d:'백화를 굳혀 만든 지팡이. 차갑지만 이상하게 손에 익어요.',price:2600},
 '쌍성 지팡이':{cat:'장비',slot:'weapon',st:{atk:20,int:18,agi:2},d:'두 개의 별이 서로를 도는 지팡이. 듀오 레이드의 증표.',price:4200},
 '군주의 산호 지팡이':{cat:'장비',slot:'weapon',st:{atk:26,int:24,vit:3},d:'하얀 바다 깊은 곳의 산호와 군주의 비늘로 엮은 지팡이. 가장 강한 공명.',price:9200},
 '별빛 지팡이':{cat:'장비',slot:'weapon',st:{atk:9,int:6},d:'별빛 수정을 박은 지팡이. 마법 주사위가 커져요.',price:980},
 '흑요석 도끼':{cat:'장비',slot:'weapon',st:{atk:20,str:2,agi:-2},d:'묵직한 흑요석 날의 전투 도끼.',price:1100},
 '미스릴 세검':{cat:'장비',slot:'weapon',st:{atk:22,agi:3},d:'가볍고 날카로운 미스릴 세검.',price:1600},
 '금강석 대검':{cat:'장비',slot:'weapon',st:{atk:30,str:3,agi:-2},d:'금강석을 박아 넣은 거대한 대검.',price:3200},
 '은 투구':{cat:'장비',slot:'head',st:{def:7},d:'은으로 두드린 가벼운 투구.',price:420},
 '미스릴 투구':{cat:'장비',slot:'head',st:{def:10,vit:2},d:'미스릴로 만든 투구.',price:1300},
 '사슬 갑옷':{cat:'장비',slot:'body',st:{def:10,agi:-1},d:'쇠고리를 엮은 사슬 갑옷.',price:480},
 '백화 로브':{cat:'장비',slot:'body',st:{def:6,int:5},d:'백화 결정을 엮은 하얀 로브. 마법사용.',price:1150},
 '흑요석 갑주':{cat:'장비',slot:'body',st:{def:15,vit:2,agi:-2},d:'흑요석 판을 덧댄 중갑.',price:1400},
 '미스릴 흉갑':{cat:'장비',slot:'body',st:{def:18,vit:3},d:'가볍고 튼튼한 미스릴 흉갑.',price:2200},
 '월장석 반지':{cat:'장비',slot:'acc',st:{int:5,luk:2},d:'달빛이 맴도는 월장석 반지.',price:900},
 '흑요석 팔찌':{cat:'장비',slot:'acc',st:{def:4,str:3},d:'검은 흑요석 구슬을 꿴 팔찌.',price:860},
 '별빛 수정 귀걸이':{cat:'장비',slot:'acc',st:{int:4,agi:3},d:'움직일 때마다 별빛이 흩어지는 귀걸이.',price:1100},
 '백화 결정 브로치':{cat:'장비',slot:'acc',st:{luk:5,vit:3},d:'하얀 결정을 꽃 모양으로 깎은 브로치.',price:1200},
 '금강석 목걸이':{cat:'장비',slot:'acc',st:{str:4,vit:4,def:4},d:'금강석 한 알이 박힌 목걸이.',price:2600}
});
ITEM['각성 수액']={cat:'소모품',d:'정신을 맑게 깨우는 푸른 수액. 전투 중 「아이템」으로 사용 — SP를 최대치의 60% 회복 (턴 소모).',price:160};
RECIPES.push(['각성 수액',{'약초':1,'버섯':1}]);
RECIPES.push(['견습 지팡이',{'목재':2}],['이끼 덩굴 지팡이',{'목재':3,'약초':2}],['은방울 지팡이',{'은광석':3,'목재':2}],['흑요석 공명 지팡이',{'흑요석':3,'목재':2,'석탄':1}],
  ['월장석 지팡이',{'월장석 원석':2,'은광석':2,'목재':2}],['백화 결정 지팡이',{'백화 결정':2,'별가루':2,'목재':2}],['쌍성 지팡이',{'쌍성 결정':2,'미스릴광석':2}],['군주의 산호 지팡이',{'군주의 비늘':2,'금강석 원석':1,'별빛 수정':2}]);
Object.assign(SELL,{'견습 지팡이':40,'이끼 덩굴 지팡이':130,'은방울 지팡이':280,'흑요석 공명 지팡이':560,'월장석 지팡이':850,'백화 결정 지팡이':1150,'쌍성 지팡이':1900,'군주의 산호 지팡이':4100});
Object.assign(SELL,{'각성 수액':80,'흑요석':90,'미스릴광석':160,'월장석 원석':210,'금강석 원석':450,'별빛 수정':260,'백화 결정':230});
RECIPES.push(['철 단검',{'철광석':3,'목재':1}],['은빛 장검',{'은광석':4,'목재':2,'석탄':1}],['은 투구',{'은광석':4}],['사슬 갑옷',{'철광석':6,'석탄':2}],
  ['흑요석 도끼',{'흑요석':3,'철광석':3,'목재':2}],['흑요석 갑주',{'흑요석':4,'철광석':4}],['별빛 지팡이',{'별빛 수정':2,'목재':3,'별가루':1}],['백화 로브',{'백화 결정':2,'약초':3,'밧줄':1}],
  ['미스릴 세검',{'미스릴광석':4,'은광석':2}],['미스릴 투구',{'미스릴광석':3,'은광석':1}],['미스릴 흉갑',{'미스릴광석':6,'금광석':2}],['금강석 대검',{'금강석 원석':1,'미스릴광석':4,'금광석':2}]);
JEWEL.push(['월장석 반지',{'월장석 원석':1,'은광석':2},3],['흑요석 팔찌',{'흑요석':2,'철광석':2},3],['별빛 수정 귀걸이',{'별빛 수정':1,'은광석':1},4],['백화 결정 브로치',{'백화 결정':2,'금광석':1},4],['금강석 목걸이',{'금강석 원석':1,'금광석':2,'별가루':1},5]);

/* ---------- v19 크리스마스 한정 (이벤트 창 › 크리스마스 상점에서 눈꽃 결정으로 교환) ---------- */
Object.assign(FURN,{'크리스마스 트리':{w:2,h:2,n:0},'눈사람':{w:1,h:1,n:0},'선물 상자 더미':{w:1,h:1,n:0}});
Object.assign(SPR,{
 '크리스마스 트리':()=>{ const G1='#1f5a34',G2='#2c7a47',G3='#3f9a5c',R='#d23a3a',Y='#ffd54a',W='#f4f6fb';
   return Q(11,26,10,6,'#6e3a1c')+Q(11,26,10,1,'#9b5a2e')+Q(12,28,8,1,'#c9a24e')+Q(15,23,2,3,'#4a2a12')
   +Q(5,17,22,6,G1)+Q(6,17,20,5,G2)+Q(8,12,16,6,G1)+Q(9,12,14,5,G2)+Q(11,8,10,5,G1)+Q(12,8,8,4,G2)+Q(13,4,6,5,G1)+Q(14,4,4,4,G2)
   +Q(7,18,8,1,G3)+Q(10,13,6,1,G3)+Q(12,9,4,1,G3)+Q(14,5,2,1,G3)
   +Q(15,0,2,4,Y)+Q(14,1,4,2,Y)+Q(15,1,2,1,'#fff6c2')
   +[[8,20,R],[20,19,Y],[13,15,R],[18,14,W],[11,21,Y],[23,21,R],[15,11,Y],[17,6,R],[10,16,W],[16,19,W]].map(([x,y,c])=>Q(x,y,2,2,c)).join('')
   +Q(6,22,20,1,'#c9a24e')+Q(9,16,14,1,'#c9a24e') },
 '눈사람':()=>{ const W='#f4f6fb',S='#c9d3e6'; return Q(3,9,10,6,W)+Q(2,10,12,4,W)+Q(4,15,8,1,S)+Q(2,13,12,1,S)+Q(5,3,6,6,W)+Q(4,4,8,4,W)+Q(5,8,6,1,S)
   +Q(4,2,8,1,'#2a2a33')+Q(5,0,6,2,'#2a2a33')+Q(5,1,6,1,'#c0392b')+Q(6,5,1,1,'#2a2a33')+Q(9,5,1,1,'#2a2a33')+Q(8,6,3,1,'#f08a24')
   +Q(4,8,8,1,'#c0392b')+Q(10,9,2,3,'#c0392b')+Q(7,11,1,1,'#2a2a33')+Q(7,13,1,1,'#2a2a33') },
 '선물 상자 더미':()=>Q(1,7,8,8,'#c0392b')+Q(1,7,8,1,'#e05a4a')+Q(4,7,2,8,'#ffd54a')+Q(1,10,8,1,'#ffd54a')+Q(3,5,2,2,'#ffd54a')+Q(5,5,2,2,'#ffd54a')
   +Q(8,9,7,6,'#2c7a47')+Q(8,9,7,1,'#3f9a5c')+Q(11,9,1,6,'#c0392b')+Q(8,11,7,1,'#c0392b')+Q(10,7,2,2,'#c0392b')+Q(12,7,2,2,'#c0392b')
   +Q(4,1,6,6,'#f4f6fb')+Q(4,1,6,1,'#ffffff')+Q(6,1,2,6,'#4a7bd0')+Q(4,3,6,1,'#4a7bd0')+Q(0,15,16,1,'rgba(0,0,0,.25)')
});
Object.assign(FURN,{'설날 병풍':{w:3,h:3,n:0,kind:'wall',stand:true},'청사초롱':{w:1,h:2,n:0,kind:'wall'},'복조리':{w:1,h:1,n:0,kind:'wall'}});
Object.assign(SPR,{
 /* 네 폭 병풍: 해 · 산 · 매화 · 달 */
 '설날 병풍':()=>{ const O='#3a1f1a',F='#8f2f2a',P='#f3e6c4',I='#2f4a5a',I2='#4a6a7a',G='#4a7a5a',R='#d8404a',Y='#e6b33c'; let s='';
   for(let i=0;i<4;i++){ const x=i*12, y=8+(i%2?1:0); s+=Q(x,y,12,39-(i%2),O)+Q(x+1,y+1,10,37-(i%2),F)+Q(x+2,y+3,8,26,P)+Q(x+2,y+31,8,5,I)+Q(x+3,y+33,6,1,Y)+Q(x+1,y+1,1,36,'#b8483e') }
   return s+Q(5,13,3,3,R)+Q(4,14,5,1,R)+Q(3,26,4,2,I2)+Q(5,24,3,4,I2)+Q(2,28,8,5,G)+Q(2,31,8,2,I2)+Q(3,20,3,1,'#c9b890')
   +Q(16,20,4,3,I)+Q(17,17,2,3,I)+Q(17,16,2,1,'#ffffff')+Q(15,23,6,4,I)+Q(14,27,8,3,I2)+Q(14,31,8,2,G)+Q(15,29,5,1,'#ffffff')+Q(19,13,2,1,O)+Q(16,14,2,1,O)
   +Q(28,14,1,19,O)+Q(29,20,3,1,O)+Q(31,17,1,3,O)+Q(26,24,2,1,O)+Q(26,21,1,3,O)+Q(27,12,3,3,R)+Q(28,13,1,1,Y)+Q(31,15,2,2,R)+Q(26,19,2,2,R)+Q(30,22,3,3,R)+Q(31,23,1,1,Y)+Q(27,28,2,2,R)
   +Q(41,13,4,4,Y)+Q(40,14,6,2,Y)+Q(40,20,1,13,O)+Q(38,19,5,2,G)+Q(41,23,5,2,G)+Q(38,26,3,2,G)+Q(43,28,2,1,'#ffffff')+Q(43,29,1,3,R)+Q(42,28,1,2,'#ffffff')+Q(38,32,8,1,G)+Q(0,47,48,1,'rgba(0,0,0,.25)') },
 '청사초롱':()=>{ const O='#2a1d1a',R='#d8404a',B='#3a62b8',Y='#ffd24a'; return Q(7,0,2,4,O)+Q(4,3,8,1,O)+Q(3,4,10,2,Y)+Q(3,4,10,1,'#fff0b8')
   +Q(2,6,12,7,R)+Q(3,6,2,7,'#ee6a6a')+Q(2,13,12,7,B)+Q(3,13,2,7,'#6a8fe0')+Q(6,9,4,7,'#ffe9a0')+Q(7,10,2,5,'#ffffff')+Q(3,20,10,2,Y)+Q(3,21,10,1,'#b8862c')
   +Q(7,22,2,2,O)+Q(6,24,4,2,R)+Q(6,26,1,4,R)+Q(8,26,1,5,'#ee6a6a')+Q(9,26,1,4,R) },
 '복조리':()=>{ const D='#a87a3c',L='#e8c98a',M='#c9a05a',R='#d8404a',B='#3a62b8'; return Q(7,0,2,6,D)+Q(7,0,1,6,L)+Q(5,5,6,1,D)+Q(4,6,8,2,M)+Q(3,8,10,3,M)+Q(4,11,8,2,M)+Q(6,13,4,1,D)
   +[4,6,8,10].map(x=>Q(x,6,1,7,L)).join('')+[7,9,11].map(y=>Q(4,y,8,1,D)).join('')+Q(5,3,6,2,R)+Q(3,4,2,3,R)+Q(11,4,2,3,B)+Q(4,6,1,3,R)+Q(11,6,1,4,B)+Q(7,3,2,2,'#ffd24a') }
});
Object.assign(ITEM,{
 '엽전':{cat:'재료',d:'신년 이벤트 전용 재화. 신년 이벤트 창 › 설날 상점에서 써요. 거래·판매·선물할 수 없어요.',price:0,bound:true},
 '가래떡':{cat:'재료',d:'야광귀가 신발 자루에 숨겨 둔 말랑한 떡. 버섯과 함께 끓이면 떡국이 돼요.',price:120},
 '도깨비불씨':{cat:'재료',d:'병 속에서도 꺼지지 않는 파란 불씨. 신년 한정.',price:900},
 '도깨비불 노리개':{cat:'장비',slot:'acc',st:{luk:4,int:4},d:'도깨비불씨를 담아 매듭을 드리운 노리개. 신년 한정 재료.',price:1800},
 '복주머니':{cat:'장비',slot:'acc',st:{luk:4,vit:2},d:'복을 담아 허리에 차는 비단 주머니. 신년 한정.',price:1200},
 '식혜':{cat:'요리',eat:45,use:'스태미나 +45',d:'밥알이 동동 뜬 달콤한 식혜. 신년 한정.',price:90},
 '약과':{cat:'요리',eat:30,use:'스태미나 +30',d:'꿀에 재운 쫀득한 약과. 신년 한정.',price:60},
 '설빔 · 갓':{cat:'도구',d:'도트 캐릭터 꾸미기 › 머리 장식에서 고를 수 있어요. 가지고 있는 동안 계속 입을 수 있어요.',price:0,bound:true},
 '설빔 · 족두리':{cat:'도구',d:'도트 캐릭터 꾸미기 › 머리 장식에서 고를 수 있어요. 가지고 있는 동안 계속 입을 수 있어요.',price:0,bound:true},
 '설빔 · 색동저고리':{cat:'도구',d:'도트 캐릭터 꾸미기 › 상의에서 고를 수 있어요. 가지고 있는 동안 계속 입을 수 있어요.',price:0,bound:true},
 '설빔 · 꽃신':{cat:'도구',d:'도트 캐릭터 꾸미기 › 신발에서 고를 수 있어요. 가지고 있는 동안 계속 입을 수 있어요.',price:0,bound:true}
});
Object.assign(ITEM,{
 '진저 쿠키':{cat:'요리',eat:30,use:'스태미나 +30',d:'사람 모양으로 구운 생강 쿠키. 크리스마스 한정.',price:60},
 '따뜻한 코코아':{cat:'요리',eat:45,use:'스태미나 +45',d:'마시멜로를 띄운 진한 코코아. 크리스마스 한정.',price:90},
 '눈꽃 머리핀':{cat:'장비',slot:'acc',st:{luk:3,int:3},d:'녹지 않는 눈꽃 모양 머리핀. 크리스마스 한정.',price:1200}
});
/* ---------- v19 가구 제작: [이름, 재료, 가구 키] — 제작 › 「가구」 분류에 나오고, 만들면 하우징 보관함에 1개 추가 ---------- */
RECIPES.push(
 ['의자',{'목재':2},'의자'],['방석',{'밀':3,'밧줄':1},'방석'],['협탁',{'목재':3},'협탁'],['고양이 침대',{'목재':2,'밀':2},'고양이 침대'],
 ['화분',{'목재':1,'약초':1},'화분'],['조명',{'구리광석':2,'석탄':1},'조명'],['식탁',{'목재':6,'철광석':1},'식탁'],['책상',{'목재':5,'철광석':1},'책상'],
 ['벤치',{'목재':4,'철광석':2},'벤치'],['화단',{'목재':3,'약초':2},'화단'],['책장',{'목재':6},'책장'],['옷장',{'목재':7,'철광석':1},'옷장'],
 ['장식장',{'목재':6,'은광석':1},'장식장'],['침대',{'목재':6,'밀':4,'밧줄':1},'침대'],['소파',{'목재':5,'밀':5,'밧줄':2},'소파'],
 ['러그',{'밀':6,'밧줄':2},'러그'],['원형 러그',{'밀':5,'밧줄':2},'원형 러그'],['액자',{'목재':2,'구리광석':1},'액자'],['벽시계',{'목재':2,'구리광석':2,'철광석':1},'벽시계'],
 ['벽 선반',{'목재':3,'철광석':1},'벽 선반'],['커튼 창',{'목재':3,'밀':4},'커튼 창'],['거울',{'은광석':2,'목재':2},'거울'],['벽걸이 화분',{'목재':1,'약초':1,'밧줄':1},'벽걸이 화분'],
 ['깃발 장식',{'밀':3,'밧줄':1},'깃발 장식'],['괘종시계',{'목재':5,'금광석':1,'구리광석':2},'괘종시계'],['어항',{'은광석':2,'구리광석':2},'어항'],
 ['나무',{'목재':3,'비료':2},'나무'],['우물',{'철광석':4,'목재':4,'밧줄':2},'우물'],['벽난로',{'철광석':6,'석탄':4},'벽난로'],
 ['TV',{'철광석':4,'구리광석':4,'석탄':2},'TV'],['피아노',{'목재':10,'금광석':2,'은광석':2},'피아노']
);
/* ---------- v19 보스 희귀 광석 · 보스 재료 장비 ---------- */
Object.assign(ITEM,{
 '아르케 핵석':{cat:'재료',d:'수호종 아르케의 등껍질 안쪽에서 자란 결정. 아직 천천히 맥박이 뛰어요.',price:780},
 '갑각 호박석':{cat:'재료',d:'백화 갑각충의 껍질이 굳어 생긴 노란 결정. 안에 작은 날개가 갇혀 있어요.',price:520},
 '유충 형광석':{cat:'재료',d:'백화 유충 떼가 지나간 자리에서 나는, 어둠 속에서 초록빛으로 빛나는 결정.',price:380},
 '포식자 혈석':{cat:'재료',d:'안개 협곡 포식자의 발톱에 박혀 있던 붉은 결정. 만지면 따뜻해요.',price:720},
 '심연 진주석':{cat:'재료',d:'심연 아귀왕의 미끼 속에서 굳은 진주빛 결정. 깊은 물의 소리가 들려요.',price:880},
 '쌍성 결정':{cat:'재료',d:'쌍둥이 감시자가 남긴 두 갈래 결정. 혼자서는 빛나지 않아요.',price:640},
 '군주의 비늘':{cat:'재료',d:'하얀 바다의 군주가 남긴 거대한 비늘. 네 명이 힘을 합쳐야만 얻을 수 있어요.',price:2600},
 '거울 비늘':{cat:'재료',d:'쌍두룡의 비늘. 들여다보면 함께 싸운 사람의 얼굴이 비쳐요.',price:820},
 '군주의 비늘 갑주':{cat:'장비',slot:'body',st:{def:26,vit:5,str:2},d:'군주의 비늘을 겹겹이 이은 갑주. 군단 레이드의 증표.',price:9800},
 '거울 비늘 팔찌':{cat:'장비',slot:'acc',st:{agi:5,luk:4},d:'두 장의 거울 비늘이 서로를 비추는 팔찌.',price:2100},
 '원초의 꽃잎석':{cat:'재료',d:'백화의 근원 「에덴」에게서만 나오는 꽃잎 모양 결정. 오르비스-7에서 가장 귀해요.',price:4200},
 '눈꽃 결정':{cat:'재료',d:'크리스마스 이벤트 전용 재화. 이벤트 창 › 교환소에서 써요. 거래·판매·선물할 수 없어요.',price:0,bound:true},
 '성야의 눈결정':{cat:'재료',d:'눈보라 순록왕의 뿔에서 떨어진 녹지 않는 눈결정. 크리스마스 한정.',price:900},
 '심연의 진주 귀걸이':{cat:'장비',slot:'acc',st:{int:5,luk:3},d:'심연 진주석을 깎아 만든 귀걸이. 귀를 대면 물소리가 나요.',price:1900},
 '아르케 핵 브로치':{cat:'장비',slot:'acc',st:{vit:5,def:4},d:'아르케 핵석이 천천히 맥박치는 브로치.',price:1800},
 '혈석 반지':{cat:'장비',slot:'acc',st:{str:6,agi:1},d:'포식자 혈석을 박은 붉은 반지.',price:1700},
 '호박 갑각 팔찌':{cat:'장비',slot:'acc',st:{def:5,vit:2},d:'갑각 호박석 구슬을 꿴 팔찌.',price:1300},
 '형광 발찌':{cat:'장비',slot:'acc',st:{agi:4,luk:2},d:'유충 형광석이 은은하게 빛나는 발찌.',price:1000},
 '쌍성 목걸이':{cat:'장비',slot:'acc',st:{agi:4,luk:4},d:'두 개의 결정이 서로를 비추는 목걸이.',price:1600},
 '눈결정 펜던트':{cat:'장비',slot:'acc',st:{int:4,vit:4},d:'녹지 않는 눈결정을 담은 펜던트. 크리스마스 한정 재료.',price:1800},
 '원초의 화관':{cat:'장비',slot:'acc',st:{str:4,int:4,vit:4,agi:3,luk:3},d:'원초의 꽃잎석으로 엮은 화관. 극한 레이드의 증표.',price:8000},
 '혈석 대도':{cat:'장비',slot:'weapon',st:{atk:27,str:3,agi:-1},d:'포식자 혈석을 녹여 벼린 붉은 대도.',price:2600},
 '아르케 수호갑':{cat:'장비',slot:'body',st:{def:21,vit:4},d:'아르케 핵석을 심장 자리에 박은 갑옷.',price:2900},
 '심연 작살창':{cat:'장비',slot:'weapon',st:{atk:24,int:4},d:'심연 진주석을 촉에 단 작살창. 마력이 흘러요.',price:2700},
 '원초의 검':{cat:'장비',slot:'weapon',st:{atk:38,str:3,int:2,agi:2},d:'원초의 꽃잎석으로 만든 검. 휘두르면 하얀 꽃잎이 흩날려요.',price:9500}
});
Object.assign(SELL,{'아르케 핵석':390,'갑각 호박석':260,'유충 형광석':190,'포식자 혈석':360,'심연 진주석':440,'쌍성 결정':320,'원초의 꽃잎석':2100,'성야의 눈결정':450});
RECIPES.push(['군주의 비늘 갑주',{'군주의 비늘':3,'미스릴광석':4,'금강석 원석':1}]);
JEWEL.push(['거울 비늘 팔찌',{'거울 비늘':2,'은광석':2},4]);
JEWEL.push(['도깨비불 노리개',{'도깨비불씨':2,'은광석':1},4]);
Object.assign(SELL,{'도깨비불씨':450,'가래떡':50});
Object.assign(SELL,{'군주의 비늘':1300,'거울 비늘':410});
RECIPES.push(['혈석 대도',{'포식자 혈석':3,'미스릴광석':2,'석탄':2}],['아르케 수호갑',{'아르케 핵석':3,'미스릴광석':3}],['심연 작살창',{'심연 진주석':3,'은광석':3,'목재':2}],['원초의 검',{'원초의 꽃잎석':2,'금강석 원석':1,'미스릴광석':4}]);
JEWEL.push(['형광 발찌',{'유충 형광석':2,'은광석':1},3],['호박 갑각 팔찌',{'갑각 호박석':2,'철광석':2},3],['혈석 반지',{'포식자 혈석':2,'금광석':1},4],['아르케 핵 브로치',{'아르케 핵석':2,'금광석':1},4],
  ['심연의 진주 귀걸이',{'심연 진주석':2,'은광석':2},4],['쌍성 목걸이',{'쌍성 결정':2,'별가루':1},4],['눈결정 펜던트',{'성야의 눈결정':2,'은광석':1},4],['원초의 화관',{'원초의 꽃잎석':1,'금강석 원석':1,'별빛 수정':1},5]);

/* ---------- 전투 드랍 — 몬스터와 보스는 부산물만 떨어뜨려요. 광석 · 원석은 채광 · 탐사 · 감정에서만 나옴 ----------
   g: 글라디 [최소,최대] · ore: 꼭 나오는 부산물 [이름,최소,최대] · rare: 확률로 나오는 부산물 [이름,확률,최소,최대] */
const HW_LOOT={
 '수호종 아르케':{g:[600,900],ore:[['골렘 코어 파편',1,2],['백화 섬유',2,3]],rare:[['아르케 핵석',.5,1,1],['단단한 갑각',.4,1,2]]},
 '백화 갑각충 떼':{g:[350,550],ore:[['단단한 갑각',2,3]],rare:[['갑각 호박석',.45,1,2],['포자 점액',.4,1,2]]},
 '백화 유충 떼':{g:[250,400],ore:[['포자 점액',2,3]],rare:[['유충 형광석',.5,1,2],['백화 섬유',.4,1,2]]},
 '안개 협곡 포식자':{g:[500,750],ore:[['짐승 송곳니',2,3]],rare:[['포식자 혈석',.5,1,1],['백화 섬유',.3,1,2]]},
 '심연 아귀왕':{g:[800,1200],ore:[['심해 빛비늘',2,3]],rare:[['심연 진주석',.5,1,2],['짐승 송곳니',.4,1,2]]},
 '쌍둥이 감시자':{g:[450,650],ore:[['골렘 코어 파편',1,2]],rare:[['쌍성 결정',.55,1,1],['단단한 갑각',.4,1,2]]},
 '원초의 백화 「에덴」':{g:[3000,4500],ore:[['백화 섬유',4,6],['포자 점액',3,5]],rare:[['원초의 꽃잎석',1,1,2],['골렘 코어 파편',.6,2,3]]},
 '하얀 바다의 군주 「레비아탄」':{g:[5000,7000],ore:[['심해 빛비늘',4,6],['군주의 비늘',1,2]],rare:[['심연 진주석',.7,1,3],['원초의 꽃잎석',.25,1,1],['짐승 송곳니',.6,2,4]]},
 '레비아탄의 그림자 · 단독전':{g:[1800,2600],ore:[['심해 빛비늘',2,4]],rare:[['군주의 비늘',.35,1,1],['심연 진주석',.4,1,1],['짐승 송곳니',.5,1,2]]},
 '거울 쌍두룡 「디오스」':{g:[700,1000],ore:[['짐승 송곳니',2,3]],rare:[['쌍성 결정',.8,1,2],['거울 비늘',.5,1,1]]},
 '신발 도둑 「야광귀」':{g:[450,700],ore:[['짐승 송곳니',1,2]],rare:[['엽전',1,8,14],['가래떡',.8,1,2],['도깨비불씨',.5,1,1]]},
 '눈보라 순록왕 「노엘」':{g:[400,600],ore:[['짐승 송곳니',1,2]],rare:[['눈꽃 결정',1,8,14],['성야의 눈결정',.5,1,1]]}
};
const HW_LOOT_MOB={g:[80,160],ore:[['포자 점액',1,2]],rare:[['백화 섬유',.45,1,2],['단단한 갑각',.25,1,1]]};
const HW_LOOT_SBOSS={g:[300,500],ore:[['골렘 코어 파편',1,2],['짐승 송곳니',1,2]],rare:[['심해 빛비늘',.35,1,1],['백화 섬유',.5,1,3]]};
const hwRnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function hwLootTable(co){ const c=COOP[co]||{}; if(c.daily&&COOP[c.base]) return HW_LOOT[COOP[c.base].n]; return HW_LOOT[c.n]||(c.story?(/보스/.test(c.type)?HW_LOOT_SBOSS:HW_LOOT_MOB):HW_LOOT_MOB) }
function hwRollLoot(co){
  const T=hwLootTable(co)||HW_LOOT_MOB, items={}, rare={}; const add=(n,q)=>{ if(q>0) items[n]=(items[n]||0)+q };
  (T.ore||[]).forEach(([n,a,b])=>add(n,hwRnd(a,b)));
  (T.rare||[]).forEach(([n,p,a,b])=>{ if(Math.random()<p){ add(n,hwRnd(a,b)); if(p<1) rare[n]=p } });
  return {gold:hwRnd(T.g[0],T.g[1]),items,rare};
}
function hwShowLoot(co,L,exp,time,done){
  const c=COOP[co]||{n:'보스'}; let el=document.getElementById('hwLoot');
  if(!el){ el=document.createElement('div'); el.id='hwLoot'; el.className='hw-loot'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','hwLootH'); document.body.appendChild(el) }
  const it=Object.entries(L.items);
  el.innerHTML=`<div class="hw-loot-card"><small class="mono">${c.story?'STORY BATTLE':c.extreme?'EXTREME RAID':'CO-OP'} RESULT${time?' · '+esc(time):''}</small><h2 id="hwLootH" class="serif">${esc(c.n)} ${L.fled?'도망!':'처치!'}</h2>${L.fled?'<p class="hw-loot-fled">닭이 울기 전에 잡지 못해 보상을 절반만 받아요</p>':''}
    <div class="hw-loot-sub">획득 보상</div>
    <div class="hw-loot-grid">${it.map(([n,q],i)=>`<div class="hw-loot-it ${L.rare[n]!=null?'rare':''}" style="animation-delay:${i*90}ms"><div class="ph"><span>IT</span></div><b>${esc(n)}</b><em>×${q}</em>${L.rare[n]!=null?`<i>${L.rare[n]<=.15?'아주 희귀':'희귀'} · ${Math.round(L.rare[n]*100)}%</i>`:''}</div>`).join('')}</div>
    <div class="hw-loot-sum"><span><span class="coin"></span> ${fmt(L.gold)} 글라디</span>${exp?`<span>캐릭터 경험치 +${exp}</span>`:''}</div>
    ${(()=>{ const D=window.HW_TBDMG; if(!D||!D.list||!D.list.length) return ''; const tot=D.list.reduce((s,x)=>s+x.d,0)||1;
      return `<div class="hw-loot-sub">피해 기여 · 이번 전투</div><div class="hw-dmg">${D.list.map((x,i)=>`<div class="hw-dmg-r ${x.me?'me':''}"><span class="mono">${i+1}</span><b>${esc(x.n)}</b><i><em style="width:${Math.round(x.d/tot*100)}%"></em></i><span class="mono">${fmt(x.d)} · ${Math.round(x.d/tot*100)}%</span></div>`).join('')}</div>` })()}
    <button class="btn solid" data-lootok>확인</button></div>`;
  el.hidden=false; document.body.classList.add('hw-lockdlg'); SFX('win');
  el._done=done; setTimeout(()=>{ const b=el.querySelector('[data-lootok]'); b&&b.focus() },50);
}
document.addEventListener('click',e=>{ if(!e.target.closest('[data-lootok]')) return; const el=document.getElementById('hwLoot'); if(!el) return; el.hidden=true; document.body.classList.remove('hw-lockdlg'); const f=el._done; el._done=null; f&&f() });

/* ---------- v21 부산물 · 탱커/서포터 무기 · 능력치 요리 ---------- */
Object.assign(ITEM,{
 '백화 섬유':{cat:'재료',d:'백화에 물든 생물에게서 뽑은 질긴 섬유. 전투 부산물.',price:120},
 '포자 점액':{cat:'재료',d:'유충이 흘린 끈적한 점액. 접착제로 써요. 전투 부산물.',price:90},
 '단단한 갑각':{cat:'재료',d:'벌레의 등에서 떨어진 단단한 껍질. 전투 부산물.',price:140},
 '짐승 송곳니':{cat:'재료',d:'포식자가 남긴 날카로운 송곳니. 전투 부산물.',price:160},
 '골렘 코어 파편':{cat:'재료',d:'멈춘 감시 기계의 심장 조각. 아직 미지근해요. 전투 부산물.',price:210},
 '심해 빛비늘':{cat:'재료',d:'어두운 물속에서 스스로 빛나던 비늘. 전투 부산물.',price:190},
 '격벽 방패':{cat:'장비',slot:'weapon',wt:'tank',st:{atk:4,def:6,vit:2,grd:3},d:'탱커용. 아크 격벽을 잘라 만든 방패. 방패로 밀쳐 싸워요.',price:320},
 '은빛 철퇴':{cat:'장비',slot:'weapon',wt:'tank',st:{atk:9,def:8,vit:3,grd:4},d:'탱커용. 갑각을 덧댄 묵직한 철퇴.',price:760},
 '흑요석 대방패':{cat:'장비',slot:'weapon',wt:'tank',st:{atk:12,def:13,vit:4,grd:6},d:'탱커용. 몸을 다 가리는 검은 방패.',price:1500},
 '미스릴 수호창':{cat:'장비',slot:'weapon',wt:'tank',st:{atk:17,def:14,vit:5,grd:7},d:'탱커용. 방패를 붙인 긴 창. 앞줄을 지켜요.',price:2500},
 '아르케의 방벽':{cat:'장비',slot:'weapon',wt:'tank',st:{atk:22,def:20,vit:7,grd:9},d:'탱커용. 수호종의 핵이 박힌 방벽. 맞을 때마다 낮게 울려요.',price:5200},
 '들풀 손종':{cat:'장비',slot:'weapon',wt:'sup',st:{atk:3,int:2,heal:5},d:'서포터용. 흔들면 풀 냄새가 나는 작은 종.',price:300},
 '은빛 하프':{cat:'장비',slot:'weapon',wt:'sup',st:{atk:6,int:3,heal:9},d:'서포터용. 백화 섬유로 줄을 맨 손하프.',price:760},
 '심해 조율종':{cat:'장비',slot:'weapon',wt:'sup',st:{atk:9,int:4,heal:13},d:'서포터용. 물속처럼 먹먹한 소리가 상처를 달래요.',price:1500},
 '백화 기록서':{cat:'장비',slot:'weapon',wt:'sup',st:{atk:12,int:5,vit:2,heal:17},d:'서포터용. 배양사들이 남긴 치료 기록.',price:2500},
 '별무리 하프':{cat:'장비',slot:'weapon',wt:'sup',st:{atk:15,int:6,vit:3,heal:22},d:'서포터용. 줄을 튕기면 별빛이 동료에게 내려앉아요.',price:5200}
});
RECIPES.push(['격벽 방패',{'철광석':4,'목재':2}],['은빛 철퇴',{'은광석':4,'단단한 갑각':2}],['흑요석 대방패',{'흑요석':4,'골렘 코어 파편':2}],['미스릴 수호창',{'미스릴광석':5,'짐승 송곳니':3}],['아르케의 방벽',{'아르케 핵석':3,'미스릴광석':4,'골렘 코어 파편':3}],
  ['들풀 손종',{'구리광석':3,'약초':2}],['은빛 하프',{'은광석':3,'백화 섬유':3}],['심해 조율종',{'심해 빛비늘':3,'은광석':2}],['백화 기록서',{'백화 결정':2,'백화 섬유':4,'목재':2}],['별무리 하프',{'별빛 수정':2,'심연 진주석':2,'백화 섬유':4}]);
Object.assign(SELL,{'백화 섬유':60,'포자 점액':45,'단단한 갑각':70,'짐승 송곳니':80,'골렘 코어 파편':105,'심해 빛비늘':95,'격벽 방패':140,'은빛 철퇴':340,'흑요석 대방패':670,'미스릴 수호창':1120,'아르케의 방벽':2300,'들풀 손종':130,'은빛 하프':340,'심해 조율종':670,'백화 기록서':1120,'별무리 하프':2300});
/* buff: 먹으면 m분 동안 st만큼 능력치 상승 */
[['불꽃 토마토 스튜',{'토마토':2,'버섯':1,'감자':1},2,40,{str:3,atk:3},30,'속이 화끈해지는 붉은 스튜.',240],['바람 은어 덮밥',{'은어':1,'밀':2},2,40,{agi:4},30,'몸이 가벼워지는 산뜻한 덮밥.',240],['든든한 통감자 그라탱',{'감자':3,'밀':1,'양배추':1},2,45,{vit:3,def:4},30,'한 접시면 하루가 든든해요.',250],
 ['별빛 버섯 수프',{'버섯':2,'별가루':1},3,45,{int:3,heal:6},30,'수프 위에 별가루가 천천히 돌아요.',420],['행운의 딸기 파이',{'딸기':2,'밀':2},3,55,{luk:5},30,'한 조각에 딸기가 네 개면 운이 좋대요.',360],['개척단 만찬',{'연어':1,'호박':1,'토마토':1,'옥수수':1},4,80,{str:3,agi:3,int:3,vit:3,luk:3},40,'탐사대가 돌아온 날 함께 먹는 한 상.',620],
 ['떡국',{'가래떡':2,'버섯':1},1,50,{str:2,int:2,vit:4},40,'한 그릇 비우면 한 살 더 먹는 새해 첫 끼. 신년 한정 재료.',300]]
 .forEach(([n,req,lv,eat,bst,m,d,price])=>{ COOK.push([n,req,lv]); ITEM[n]={cat:'요리',eat,buff:{st:bst,m},use:`스태미나 +${eat} · ${m}분 동안 ${hwBuffTxt(bst)}`,d,price} });

/* ---------- 장비 품질: 같은 장비라도 품질에 따라 능력치·가격이 다름 ----------
   아이템 이름 뒤에 (고급)/(희귀)/(전설)이 붙은 별도 아이템으로 관리 → 가방·거래·선물에서 그대로 오감 */
const QUAL=[{n:'일반',m:1,pm:1},{n:'고급',m:1.3,pm:1.6},{n:'희귀',m:1.6,pm:2.4},{n:'전설',m:2,pm:4}];
const Q_RE=/ \((고급|희귀|전설)\)$/;
const hwQ=n=>{ const m=Q_RE.exec(String(n||'')); return m?{base:String(n).slice(0,m.index),qi:QUAL.findIndex(q=>q.n===m[1])}:{base:String(n||''),qi:0} };
const hwQName=(base,qi)=>qi>0?`${base} (${QUAL[qi].n})`:base;
const hwQable=n=>{ const it=ITEM[n]; return !!(it&&it.slot&&!it.bound) };
const hwQLabel=n=>{ if(!hwQable(n)) return esc(n); const q=hwQ(n); return `${esc(q.base)} <span class="q-tag q${q.qi}">${QUAL[q.qi].n}</span>` };
const hwQCls=n=>hwQable(n)?'q'+hwQ(n).qi:'';
Object.keys(ITEM).forEach(n=>{ const it=ITEM[n]; if(!it.slot||it.bound||Q_RE.test(n)) return; it.q=0; it.base=n;
  for(let qi=1;qi<QUAL.length;qi++){ const Q=QUAL[qi], st={};
    Object.entries(it.st||{}).forEach(([k,v])=>st[k]=v>0?Math.max(v+qi,Math.round(v*Q.m)):v);
    const nm=hwQName(n,qi); ITEM[nm]={...it,st,q:qi,base:n,price:Math.round((it.price||0)*Q.pm)};
    if(SELL[n]!=null) SELL[nm]=Math.round(SELL[n]*Q.pm) } });
window.HW_QUAL={list:QUAL,parse:hwQ,name:hwQName,label:hwQLabel,able:hwQable};

/* ======================= INIT ======================= */
renderHeaders(); renderOverview(); renderMailBadge(); renderWallet();
const start=location.hash.slice(1); go(SCREENS.includes(start)||/^p_/.test(start)?start:'title');
}
