/* =====================================================
   HELLO WORLD — 지도 (테라포밍 탑 「아크」 단면도)
   흩어져 있던 메뉴(광장·피드·상점·거래·아카이브·미니게임·업적·하우징·관계·꾸미기)를
   아크의 각 층 시설로 묶은 화면. 지도에서 점을 누르거나 오른쪽 목록에서 고른 뒤 「들어가기」.
   그림은 선과 단색 원만 사용 (도트·패턴·그라데이션 없음)
===================================================== */
(()=>{
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');
const today=()=>{ const d=new Date(), p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}` };
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);

/* 시설 — y: 탑 단면도에서의 높이(0 꼭대기 ~ 1000 바닥), side: 탑의 왼쪽(L)/오른쪽(R), s: 점 크기, lv: 층 표기 */
const PLACES=[
  {k:'sns',    n:'신호 마스트', en:'SIGNAL MAST', no:'01', lv:'L12', y:118, side:'R', s:11, ic:'tower',
   sub:'피드 · 좋아요 · 댓글',
   d:'아크 꼭대기에 솟은 통신 마스트. 여기서 보낸 한 줄은 신호가 되어 행성 곳곳의 모든 시드에게 닿아요. 소식을 올리고, 다른 시드의 글에 좋아요와 댓글을 남기는 곳이에요.'},
  {k:'chapel', n:'별빛 예배당', en:'STARLIGHT CHAPEL', no:'11', lv:'L11', y:190, side:'L', s:11, ic:'bell',
   sub:'청혼 · 결혼식 · 청첩장',
   d:'아크 꼭대기 바로 아래, 처음으로 별이 보이는 유리 천장 아래의 작은 예배당. 약혼한 두 시드가 날짜를 정하고 청첩장을 보내, 친구들 앞에서 서약하고 반지를 나누는 곳이에요. 예정된 결혼식에는 누구나 하객으로 참석할 수 있어요.'},
  {k:'plaza',  n:'공용 돔', en:'COMMONS DOME', no:'02', lv:'L10', y:262, side:'L', s:16, ic:'fountain',
   sub:'출석 · 작업 지시 · 주간 보스 · 라운지 · 시드 명단 · 랭킹 · 보급 코드',
   d:'유리 돔 아래 처음으로 풀이 자란 아크의 심장부. 근무를 시작할 때 출석을 찍고, 게시판에서 일일·주간 작업 지시(퀘스트)를 받아요. 매주 행성 밖에서 다가오는 거대 위협(주간 보스)을 모두 함께 막고, 돔 가장자리 라운지에서 이야기를 나눠요. 아크의 모든 시드를 찾아볼 수 있는 시드 명단, 성과 순위판, 보급 코드(쿠폰) 단말도 이곳에 있어요.'},
  {k:'ach',    n:'기록 회랑', en:'MILESTONE GALLERY', no:'03', lv:'L09', y:332, side:'R', s:11, ic:'obelisk',
   sub:'업적 · 호칭',
   d:'테라포밍의 이정표가 새겨진 긴 회랑. 첫 싹, 첫 비, 첫 숲… 시드들이 이룬 성과가 벽을 따라 기록돼요. 달성한 업적의 보상을 받고, 얻은 호칭을 골라 이름 앞에 달아요.'},
  {k:'rel',    n:'관리관 사무실', en:"WARDENS' OFFICE", no:'04', lv:'L08', y:402, side:'L', s:10, ic:'well',
   sub:'관계 · 호감도',
   d:'지구에서 함께 건너온 몇 안 되는 인간 관리관들이 머무는 곳. 시드를 돌보고 기록하는 그들과, 지금까지 만난 이들과의 관계를 돌아봐요.'},
  {k:'house',  n:'거주 구획', en:'HAB QUARTERS', no:'05', lv:'L07', y:470, side:'R', s:13, ic:'lantern',
   sub:'하우징 · 가구 배치',
   d:'시드 한 명마다 한 칸씩 배정된 개인 거주 구획. 창밖으로 붉은 사막과 초록 띠가 보여요. 내 방을 꾸미고 가구를 들여놓는 곳이에요.'},
  {k:'mini',   n:'시뮬레이션 룸', en:'SIM ROOM', no:'06', lv:'L06', y:540, side:'L', s:10, ic:'dice',
   sub:'미니게임 · 요트 다이스',
   d:'훈련용 가상 공간이지만, 일과가 끝나면 시드들의 놀이터가 돼요. 요트 다이스와 작은 게임으로 쉬어 가며 보상을 받아요.'},
  {k:'custom', n:'정비 베이', en:'MAINTENANCE BAY', no:'07', lv:'L05', y:606, side:'R', s:10, ic:'mirror',
   sub:'식별 엠블럼 꾸미기',
   d:'시드의 몸을 점검하고 외장을 손보는 곳. 어깨에 새기는 식별 엠블럼의 모양과 색을 여기서 바꿔요.'},
  {k:'shop',   n:'보급창', en:'SUPPLY DEPOT', no:'08', lv:'L04', y:672, side:'L', s:14, ic:'bottle',
   sub:'상점 · 오늘의 특가',
   d:'씨앗, 장비, 공구와 보급품이 쌓인 창고. 글라디로 필요한 것을 사고, 매일 바뀌는 오늘의 특가를 노려 보세요.'},
  {k:'trade',  n:'물자 교환대', en:'EXCHANGE DOCK', no:'09', lv:'L03', y:740, side:'R', s:11, ic:'scale',
   sub:'거래 · 판매글',
   d:'화물 엘리베이터가 닿는 하역장 옆의 교환대. 시드끼리 물자를 맞바꾸고 판매글을 올려요. 거래소에 올린 물건이 팔리면 대금이 우편함으로 와요.'},
  {k:'pet',    n:'펫 보육실', en:'PET NURSERY', no:'13', lv:'L06', y:538, side:'R', s:10, ic:'paw',
   sub:'펫 맞이하기 · 꾸미기 · 간식 · 유대감',
   d:'거주 구획 아래층, 행성에서 처음 태어난 작은 생명들을 돌보는 보육실. 나만의 펫을 맞이해 종 · 색 · 무늬 · 눈 · 장신구를 마음대로 꾸미고, 간식을 주며 유대감을 쌓아요. 유대가 깊어질수록 탐사가 빨라져요.'},
  {k:'survey', n:'지표 관측소', en:'SURVEY DECK', no:'12', lv:'SURF', y:858, side:'R', s:12, ic:'compass',
   sub:'탐사 성도 · 탐사대 보내기 · 단체 원정 · 친구 구조',
   d:'아크 발치, 지표로 나가는 에어록 옆의 관측소. 벽 한 면을 차지한 원형 성도에 탐사지와 원정지가 고리처럼 그려져 있어요. 안쪽 고리일수록 가까운 곳. 여기서 탐사대를 보내고, 친구들과 단체 원정을 꾸리고, 조난된 친구의 구조 요청을 받아요.'},
  {k:'archive',n:'기억 저장고', en:'MEMORY VAULT', no:'10', lv:'B02', y:930, side:'L', s:12, ic:'book',
   sub:'아카이브 · 인물 · 기록 · 도감',
   d:'아크 지하 깊은 곳, 멸망한 지구의 기록과 이 행성에서 새로 발견한 것들을 보관하는 저장고. 인물과 기록, 도감을 열람할 수 있어요.'},
];
const lvOf=y=>'L'+String(Math.round((800-y)/57)+1).padStart(2,'0');
PLACES.forEach(p=>{ if(p.k==='sns') p.lv='MAST'; else if(p.y<800) p.lv=lvOf(p.y) });
/* 화면이 따로 없는 시설은 여기서 여는 법을 정함 (지표 관측소 → 생활 › 탐사 창) */
const goPlace=k=>{ if(k==='pet'){ window.HW_PET&&window.HW_PET.open(); return } if(k==='survey'){ API.openLife?API.openLife('explore'):API.go('life'); return } API.go(k) };
window.HW_MAP_PLACES=PLACES.map(p=>p.k);
let sel=PLACES[0].k;

/* 선으로만 그린 작은 아이콘 (24×24) */
const ICON={
  paw:'<circle cx="12" cy="15" r="4"/><circle cx="6.5" cy="10" r="2"/><circle cx="10" cy="6.5" r="2"/><circle cx="14" cy="6.5" r="2"/><circle cx="17.5" cy="10" r="2"/>',
  compass:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M10 10l5-1-1 5-5 1z"/>',
  bell:'<path d="M12 3v2M7 17V11a5 5 0 0 1 10 0v6M5 17h14M10 20h4M9 8h6"/>',
  fountain:'<path d="M4 18h16M6 18v-3h12v3M9 15c0-4 3-5 3-9M15 15c0-4-3-5-3-9M12 6c-2 0-3 1-3 2M12 6c2 0 3 1 3 2"/>',
  tower:'<path d="M9 21V9l3-5 3 5v12M7 21h10M10 13h4M12 4V2M5 8c-1 1-1 3 0 4M19 8c1 1 1 3 0 4"/>',
  bottle:'<path d="M9 3h6M10 3v4l-3 4v8a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-8l-3-4V3M7 14h10"/>',
  scale:'<path d="M12 3v18M7 21h10M5 7h14M5 7l-3 6h6zM19 7l-3 6h6z"/>',
  book:'<path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14"/>',
  dice:'<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>',
  obelisk:'<path d="M10 20l1-14 1-3 1 3 1 14M7 20h10M5 23h14"/>',
  lantern:'<path d="M12 2v3M9 5h6M8 8h8l-1 10H9zM8 8l1-3M16 8l-1-3M10 21h4M12 11v4"/>',
  well:'<path d="M5 11h14v9H5zM5 11l2-5h10l2 5M12 6V3M9 15h6"/>',
  mirror:'<ellipse cx="12" cy="10" rx="6" ry="7"/><path d="M12 17v4M8 21h8M9 7l3-2"/>',
};
const icon=k=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]||''}</svg>`;

/* ---------- 지도 그리기 (SVG, 1000×1000) — 테라포밍 탑 「아크」 단면도 ---------- */
const CX=500, GROUND=800, TOP=190, CORE={x:500,y:905};
const halfW=y=>y>=GROUND?120:y<=TOP?42:42+(y-TOP)*(120-42)/(GROUND-TOP);
const pos=p=>{ const w=p.y>GROUND?70:halfW(p.y), x=p.k==='sns'?CX+10:CX+(p.side==='L'?-w:w); return {x,y:p.y} };
function mapSVG(){
  const f=n=>n.toFixed(1);
  /* 테라포밍 파장 — 지하 엔진 코어에서 퍼져 나가는 동심원 (지면 위만) */
  const rings=[]; for(let r=60;r<=900;r+=24){ rings.push(`<circle cx="${CORE.x}" cy="${CORE.y}" r="${r}" class="${r%120===60?'rg-b':'rg'}"/>`) }
  /* 행성 지표 (거대한 원의 일부) + 지하 */
  const ground=`<path d="M -20 ${GROUND+40} Q 500 ${GROUND-40} 1020 ${GROUND+40} L 1020 1020 L -20 1020 Z" class="gd"/><path d="M -20 ${GROUND+40} Q 500 ${GROUND-40} 1020 ${GROUND+40}" class="gl"/>`;
  const strata=[60,110,160].map((d,i)=>`<path d="M -20 ${GROUND+40+d} Q 500 ${GROUND-40+d} 1020 ${GROUND+40+d}" class="st${i}"/>`).join('');
  /* 탑 몸체 */
  const L=y=>CX-halfW(y), R=y=>CX+halfW(y);
  const body=`<path d="M ${f(L(GROUND))} ${GROUND} L ${f(L(TOP))} ${TOP} L ${f(R(TOP))} ${TOP} L ${f(R(GROUND))} ${GROUND} Z" class="tw"/>`;
  const floors=[]; for(let y=TOP+35;y<GROUND;y+=35){ floors.push(`<line x1="${f(L(y)+3)}" y1="${y}" x2="${f(R(y)-3)}" y2="${y}" class="fl${(y-TOP)%140===0?' flb':''}"/>`) }
  const core=`<line x1="${CX}" y1="${TOP}" x2="${CX}" y2="${CORE.y}" class="sh"/>`;
  /* 지붕 돔 · 마스트 · 날개 */
  const dome=`<path d="M ${f(L(TOP))} ${TOP} A ${f(halfW(TOP))} ${f(halfW(TOP)*.9)} 0 0 1 ${f(R(TOP))} ${TOP}" class="dm"/>`;
  const mast=`<line x1="${CX}" y1="${TOP-38}" x2="${CX}" y2="58" class="ms"/>${[80,100,120,140].map((y,i)=>`<line x1="${CX-14+i*2}" y1="${y}" x2="${CX+14-i*2}" y2="${y}" class="ms"/>`).join('')}<circle cx="${CX}" cy="54" r="4" class="ctd"/><path d="M ${CX-26} 64 A 30 30 0 0 1 ${CX+26} 64" class="sg"/><path d="M ${CX-40} 56 A 46 46 0 0 1 ${CX+40} 56" class="sg"/>`;
  const wingsY=[296,503,705], wings=wingsY.map(y=>`<line x1="${f(L(y))}" y1="${y}" x2="${f(L(y)-46)}" y2="${y+14}" class="wg"/><line x1="${f(R(y))}" y1="${y}" x2="${f(R(y)+46)}" y2="${y+14}" class="wg"/>`).join('');
  /* 기초 · 지하 구획 · 엔진 코어 */
  const base=`<path d="M ${CX-150} ${GROUND} L ${CX-90} ${GROUND+150} L ${CX+90} ${GROUND+150} L ${CX+150} ${GROUND} " class="fd"/><line x1="${CX-112}" y1="${GROUND+60}" x2="${CX+112}" y2="${GROUND+60}" class="fl"/>`;
  const coreG=`<g class="ct"><circle cx="${CORE.x}" cy="${CORE.y}" r="30"/><circle cx="${CORE.x}" cy="${CORE.y}" r="18"/><circle cx="${CORE.x}" cy="${CORE.y}" r="6" class="ctd"/>
    <text x="${CORE.x+44}" y="${CORE.y-4}" class="t-no">B03 · TERRAFORMING ENGINE</text><text x="${CORE.x+44}" y="${CORE.y+14}" class="t-sb">테라포밍 엔진 코어 · 출입 제한</text></g>`;
  /* 지표의 온실·조림지 (멀리) */
  const gyAt=x=>{ const t=(x+20)/1040; return GROUND+40-160*t*(1-t) };
  const domes=[[150,0.9],[250,0.6],[760,0.75],[860,1]].map(([x,k])=>{ const gy=gyAt(x); return `<path d="M ${x-26*k} ${f(gy)} A ${26*k} ${22*k} 0 0 1 ${x+26*k} ${f(gy)}" class="gh"/>` }).join('');
  const trees=[[120,0],[198,0],[300,0],[690,0],[820,0],[905,0]].map(([x])=>{ const gy=gyAt(x); return `<line x1="${x}" y1="${f(gy)}" x2="${x}" y2="${f(gy-18)}" class="tr"/><path d="M ${x-7} ${f(gy-8)} L ${x} ${f(gy-24)} L ${x+7} ${f(gy-8)}" class="tr"/>` }).join('');
  /* 하늘의 별 (아주 작은 원) */
  const stars=[[80,90],[160,200],[260,60],[330,150],[640,80],[720,170],[880,250],[950,120],[60,380],[930,420],[110,560],[900,600],[400,40],[600,30]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i%3?1.2:2}" class="sr"/>`).join('');
  /* 시설 점 · 이름표 (지시선) */
  const pts=PLACES.map(p=>{ const {x,y}=pos(p), left=p.side==='L', lx=left?x-110:x+110, tx=left?lx-8:lx+8, an=left?'end':'start';
    const lead=p.k==='sns'?`<line x1="${f(x+p.s)}" y1="${y}" x2="${f(x+110)}" y2="${y}" class="ld"/>`:`<line x1="${f(x)}" y1="${y}" x2="${f(lx)}" y2="${y}" class="ld"/>`;
    const lx2=p.k==='sns'?x+118:tx;
    return `<g class="pt${p.k===sel?' on':''}" data-mapsel="${p.k}" tabindex="0" role="button" aria-label="${esc(p.n)}">${lead}
      <circle cx="${f(x)}" cy="${y}" r="${p.s+8}" class="hl"/><circle cx="${f(x)}" cy="${y}" r="${p.s}" class="dt"/>
      <text x="${f(lx2)}" y="${y-10}" text-anchor="${p.k==='sns'?'start':an}" class="t-no">${p.lv} · ${esc(p.en)}</text>
      <text x="${f(lx2)}" y="${y+10}" text-anchor="${p.k==='sns'?'start':an}" class="t-nm">${esc(p.n)}</text>
      <text x="${f(lx2)}" y="${y+27}" text-anchor="${p.k==='sns'?'start':an}" class="t-sb">${esc(p.sub.split(' · ').slice(0,2).join(' · '))}</text>
      <circle cx="${f(x)}" cy="${y}" r="${Math.max(p.s+14,24)}" class="hit"/></g>` }).join('');
  const levels=[]; for(let y=TOP+35;y<GROUND;y+=70){ const n=Math.round((GROUND-y)/57)+1; levels.push(`<text x="${f(CX)}" y="${y-6}" text-anchor="middle" class="t-lv">L${String(n).padStart(2,'0')}</text>`) }
  const compass=`<g class="cp" transform="translate(915 82)"><circle r="30"/><circle r="21"/><path d="M0 -40 L6 0 L0 40 L-6 0 Z"/><path d="M-40 0 L0 -6 L40 0 L0 6 Z" class="cp2"/><text y="-46" text-anchor="middle">N</text></g>`;
  const title=`<g class="ttl" transform="translate(40 44)"><rect width="300" height="68"/><rect x="5" y="5" width="290" height="58" class="in"/><text x="150" y="31" text-anchor="middle" class="t1">테 라 포 밍 탑 · 아 크</text><text x="150" y="50" text-anchor="middle" class="t2">ARK · ORBIS-7 TERRAFORMING SPIRE</text></g>`;
  const scale=`<g class="sc" transform="translate(44 975)"><line x1="0" y1="0" x2="160" y2="0"/><line x1="0" y1="-5" x2="0" y2="5"/><line x1="80" y1="-4" x2="80" y2="4"/><line x1="160" y1="-5" x2="160" y2="5"/><text x="0" y="-10">0</text><text x="160" y="-10" text-anchor="end">100 m</text></g>`;
  const atm=`<text x="44" y="146" class="t-no">ATMOSPHERE · 대기 조성 구역</text><text x="44" y="${GROUND+75}" class="t-no">SURFACE · 오르비스-7 지표</text>`;
  return `<svg id="mapSvg" class="hwmap-svg" viewBox="0 0 1000 1000" role="img" aria-label="테라포밍 탑 아크 단면도">
    <defs><clipPath id="mapSky"><path d="M 0 0 H 1000 V ${GROUND+40} Q 500 ${GROUND-40} 0 ${GROUND+40} Z"/></clipPath></defs>
    <rect width="1000" height="1000" class="bg"/>${stars}<g clip-path="url(#mapSky)">${rings.join('')}</g>
    ${ground}${strata}${domes}${trees}${base}${body}${floors.join('')}${core}${dome}${mast}${wings}${coreG}${pts}${compass}${title}${scale}${atm}
    <rect x="14" y="14" width="972" height="972" class="fr"/><rect x="22" y="22" width="956" height="956" class="fr2"/></svg>`;
}

/* ---------- 오른쪽: 시설 목록 + 설명 ---------- */
function status(p){
  try{
    const s=API.getState();
    if(p.k==='plaza'){ const c=window.HW_COMM&&window.HW_COMM.get(); const att=c&&c.att&&c.att.last===today(); return `오늘 출석 ${att?'완료':'아직 안 함'}${c&&c.att?` · ${c.att.streak||0}일 연속`:''}` }
    if(p.k==='shop') return `가진 글라디 ${fmt(s.gold)}`;
    if(p.k==='pet'){ const P=window.HW_PET&&window.HW_PET.get(); return P?`${P.nm||'이름 없는 펫'} · 유대 Lv.${window.HW_PET.lv()} · 탐사 ${window.HW_PET.lv()}% 단축`:'아직 맞이한 펫이 없어요' }
    if(p.k==='survey'){ const R=(API.exRuns&&API.exRuns())||[], st=R.filter(r=>r.stuck).length; return R.length?`나가 있는 탐사대 ${R.length}팀${st?` · 조난 ${st}팀 — 구조가 필요해요`:''}`:'나가 있는 탐사대 없음' }
    if(p.k==='ach'){ const A=window.HW_ACH; if(!A) return ''; const done=Object.keys(A.get().done||{}).length, all=(A.list||[]).length; return `달성 ${done}${all?' / '+all:''}${window.HW_TITLE&&window.HW_TITLE()?` · 호칭 「${window.HW_TITLE()}」`:''}` }
    if(p.k==='sns'||p.k==='trade') return online()?'':'로그인한 계정에서 이용할 수 있어요';
    if(p.k==='house'){ const n=Object.values(s.furn||{}).reduce((a,v)=>a+(+v||0),0); return n?`가진 가구 ${n}개`:'' }
  }catch(e){}
  return '';
}
function detailHTML(){
  const p=PLACES.find(x=>x.k===sel)||PLACES[0], st=status(p);
  return `<div class="hwmap-det"><small class="mono hwmap-no">${p.no} · ${esc(p.en)}</small><h3 class="serif">${esc(p.n)}</h3>
    <p>${esc(p.d)}</p>${p.k==='pet'&&window.HW_PET&&window.HW_PET.get()?`<div class="hwmap-pet">${window.HW_PET.svg(window.HW_PET.get())}</div>`:''}${p.k==='survey'&&window.HW_EXUI&&window.HW_EXUI.chart?`<div class="hwmap-chart">${window.HW_EXUI.chart()}</div>`:''}<p class="hwmap-sub"><b>할 수 있는 것</b> ${esc(p.sub)}</p>${st?`<p class="hwmap-st mono">${esc(st)}</p>`:''}
    <button class="btn solid hwmap-go" data-mapgo="${p.k}">${esc(p.n)} 들어가기 →</button></div>`;
}
function listHTML(){
  return PLACES.map(p=>`<button class="hwmap-fac${p.k===sel?' on':''}" data-mapsel="${p.k}" aria-pressed="${p.k===sel}">
      <span class="hwmap-ic">${icon(p.ic)}</span><span class="hwmap-tx"><b>${esc(p.n)}</b><small>${esc(p.sub.split(' · ').slice(0,2).join(' · '))}</small></span>
      <i class="hwmap-bdg" data-go="${p.k}" aria-hidden="true"></i></button>`).join('');
}
function render(){
  const box=$('#mapMain'); if(!box) return;
  const keep={}; box.querySelectorAll('.hwmap-bdg').forEach(b=>{ if(b.dataset.badge) keep[b.dataset.go]=b.dataset.badge });
  box.innerHTML=`<div class="hwmap-wrap">
    <section class="hwmap-map"><header class="hwmap-h"><b class="serif">아크 단면도</b><small>갈 곳을 고르세요.</small></header><div class="hwmap-canvas">${mapSVG()}</div></section>
    <aside class="hwmap-side"><header class="hwmap-h"><b class="serif">아크 시설</b><small>${PLACES.length}곳</small></header>
      <div class="hwmap-list" role="group" aria-label="아크 시설">${listHTML()}</div><div id="mapDet">${detailHTML()}</div></aside></div>`;
  box.querySelectorAll('.hwmap-bdg').forEach(b=>{ if(keep[b.dataset.go]) b.dataset.badge=keep[b.dataset.go] });
  refreshBadges(); sumBadge();
}
function select(k){
  if(!PLACES.some(p=>p.k===k)) return; sel=k;
  document.querySelectorAll('#mapMain [data-mapsel]').forEach(e=>{ const on=e.dataset.mapsel===k; e.classList.toggle('on',on); if(e.tagName==='BUTTON') e.setAttribute('aria-pressed',on) });
  const d=$('#mapDet'); if(d){ d.innerHTML=detailHTML(); if(matchMedia('(max-width:1000px)').matches&&d.getBoundingClientRect().top>innerHeight-80) d.scrollIntoView({behavior:'smooth',block:'nearest'}) }
}

/* 업적·광장·피드 알림 숫자를 지도 목록과 상단 「지도」 메뉴에 모아 보여 줌 */
function refreshBadges(){
  try{ window.HW_ACH&&window.HW_ACH.badge&&window.HW_ACH.badge() }catch(e){}
}
function sumBadge(){
  let n=0; document.querySelectorAll('#mapMain .hwmap-bdg[data-badge]').forEach(b=>{ const v=parseInt(b.dataset.badge,10); n+=isNaN(v)?1:v });
  document.querySelectorAll('.hdr [data-go="map"],#drawer [data-go="map"]').forEach(b=>{ if(n) b.dataset.badge=n>99?'99+':n; else delete b.dataset.badge });
}
const mo=new MutationObserver(()=>sumBadge());
function watch(){ const m=$('#mapMain'); if(m) mo.observe(m,{subtree:true,attributes:true,attributeFilter:['data-badge']}) }

document.addEventListener('click',e=>{
  if(HW.editMode) return;
  const g=e.target.closest('[data-mapgo]'); if(g&&g.closest('#map')){ goPlace(g.dataset.mapgo); return }
  const s=e.target.closest('[data-mapsel]'); if(s&&s.closest('#map')){ if(s.dataset.mapsel===sel&&s.tagName!=='BUTTON'){ goPlace(sel); return } select(s.dataset.mapsel) }
});
document.addEventListener('dblclick',e=>{ const s=e.target.closest('#map [data-mapsel]'); if(s) goPlace(s.dataset.mapsel) });
document.addEventListener('keydown',e=>{ const s=e.target.closest&&e.target.closest('#map g[data-mapsel]'); if(s&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); if(s.dataset.mapsel===sel) goPlace(sel); else select(s.dataset.mapsel) } });

if(HW.on){
  HW.on('screen',id=>{ if(id==='map'){ const d=$('#mapDet'); if(d) d.innerHTML=detailHTML(); } setTimeout(sumBadge,50) });
  HW.on('playerLoaded',()=>{ const d=$('#mapDet'); if(d) d.innerHTML=detailHTML() });
}
window.HW_MAP={render,select,open:k=>{ if(k) sel=k; API.go('map'); select(sel) }};
render(); watch();
setInterval(sumBadge,3000);
})();
