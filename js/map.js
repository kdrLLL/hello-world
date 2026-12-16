/* =====================================================
   HELLO WORLD — 지도 (첫문장 마을)
   흩어져 있던 메뉴(광장·피드·상점·거래·아카이브·미니게임·업적·하우징·관계·꾸미기)를
   마을의 장소로 묶은 화면. 지도에서 점을 누르거나 오른쪽 목록에서 고른 뒤 「들어가기」.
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

/* 장소 — r: 중심(첫 문장)에서의 거리, a: 각도(도, 12시=0 시계방향), s: 점 크기 */
const PLACES=[
  {k:'plaza',  n:'인사의 광장', en:'GREETING SQUARE', no:'01', r:150, a:300, s:17, ic:'fountain',
   sub:'출석 · 퀘스트 · 주간 보스 · 라운지 · 랭킹 · 쿠폰',
   d:'마을 사람들이 처음 만나 인사를 나누는 둥근 광장. 매일 아침 출석부에 이름을 적고, 게시판에서 일일·주간 퀘스트를 받아 가요. 주말이 오기 전까지 모두 힘을 모아 주간 보스를 막고, 분수대 옆 라운지에서 이야기를 나눠요. 랭킹 비석과 쿠폰 교환 창구도 이곳에 있어요.'},
  {k:'sns',    n:'메아리 탑', en:'ECHO TOWER', no:'02', r:250, a:20, s:13, ic:'tower',
   sub:'피드 · 좋아요 · 댓글',
   d:'마을에서 가장 높은 종탑. 꼭대기 벽에 적은 한 줄은 메아리가 되어 모든 기록자에게 닿아요. 내 소식을 올리고, 다른 기록자의 글에 좋아요와 댓글을 남기는 곳이에요.'},
  {k:'shop',   n:'잉크 시장', en:'INK MARKET', no:'03', r:200, a:110, s:14, ic:'bottle',
   sub:'상점 · 오늘의 특가',
   d:'잉크병과 깃펜, 씨앗과 장비를 파는 노점이 줄지어 선 시장. 글라디로 물건을 사고, 매일 바뀌는 오늘의 특가를 노려 보세요.'},
  {k:'trade',  n:'저울 다리', en:'SCALE BRIDGE', no:'04', r:330, a:85, s:10, ic:'scale',
   sub:'거래 · 판매글',
   d:'마을 동쪽 강 위에 놓인 돌다리. 한가운데 큰 저울이 있어 물건을 맞바꾸고 판매글을 올려요. (다른 기록자와 실시간으로 주고받는 거래는 아직 준비 중이에요)'},
  {k:'archive',n:'필사 도서관', en:'SCRIPTORIUM', no:'05', r:290, a:165, s:12, ic:'book',
   sub:'아카이브 · 인물 · 기록 · 도감',
   d:'지워지지 않은 문장들을 옮겨 적어 보관하는 도서관. 지금까지 만난 인물과 발견한 기록, 도감을 열람할 수 있어요.'},
  {k:'mini',   n:'주사위 골목', en:'DICE ALLEY', no:'06', r:380, a:205, s:9, ic:'dice',
   sub:'미니게임 · 요트 다이스',
   d:'시장 뒤편 좁은 골목 끝의 놀이집. 요트 다이스와 작은 게임으로 쉬어 가며 보상을 받아요.'},
  {k:'ach',    n:'기념비 언덕', en:'MONUMENT HILL', no:'07', r:400, a:330, s:11, ic:'obelisk',
   sub:'업적 · 호칭',
   d:'기록자들의 발자취가 새겨진 비석이 늘어선 언덕. 달성한 업적의 보상을 받고, 얻은 호칭을 골라 이름 앞에 달아요.'},
  {k:'house',  n:'등불 주택가', en:'LANTERN ROW', no:'08', r:240, a:245, s:13, ic:'lantern',
   sub:'하우징 · 가구 배치',
   d:'창마다 등불이 켜진 조용한 주택가. 내 집을 꾸미고 가구를 들여놓는 곳이에요.'},
  {k:'rel',    n:'인연의 우물', en:'WELL OF BONDS', no:'09', r:125, a:45, s:9, ic:'well',
   sub:'관계 · 호감도',
   d:'동전 대신 이름을 던진다는 오래된 우물. 지금까지 만난 인물들과의 관계를 돌아봐요.'},
  {k:'custom', n:'거울 공방', en:'MIRROR ATELIER', no:'10', r:350, a:285, s:9, ic:'mirror',
   sub:'캐릭터 엠블럼 꾸미기',
   d:'커다란 거울이 걸린 작은 공방. 내 캐릭터 엠블럼의 모양과 색을 바꿔요.'},
];
window.HW_MAP_PLACES=PLACES.map(p=>p.k);
let sel=PLACES[0].k;

/* 선으로만 그린 작은 아이콘 (24×24) */
const ICON={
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

/* ---------- 지도 그리기 (SVG, 1000×1000) ---------- */
const C=500, rad=a=>(a-90)*Math.PI/180;
const pos=p=>({x:C+p.r*Math.cos(rad(p.a)), y:C+p.r*Math.sin(rad(p.a))});
function mapSVG(){
  const rings=[]; for(let r=40;r<=460;r+=20){ rings.push(`<circle cx="${C}" cy="${C}" r="${r}" class="${r%100===0?'rg-b':'rg'}"/>`) }
  const spokes=[]; for(let a=0;a<360;a+=30){ const x=C+470*Math.cos(rad(a)), y=C+470*Math.sin(rad(a)); spokes.push(`<line x1="${C}" y1="${C}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" class="sp"/>`) }
  const ticks=[]; for(let a=0;a<360;a+=5){ const r1=470, r2=a%30===0?486:478; ticks.push(`<line x1="${(C+r1*Math.cos(rad(a))).toFixed(1)}" y1="${(C+r1*Math.sin(rad(a))).toFixed(1)}" x2="${(C+r2*Math.cos(rad(a))).toFixed(1)}" y2="${(C+r2*Math.sin(rad(a))).toFixed(1)}" class="tk"/>`) }
  /* 구역(그림자 원) — 단색 반투명 원 */
  const zones=PLACES.map(p=>{ const {x,y}=pos(p); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(p.s*4.2+26).toFixed(0)}" class="zn"/>` }).join('');
  /* 장소 사이를 잇는 길 (광장에서 뻗어 나감) */
  const hub=pos(PLACES[0]);
  const roads=PLACES.slice(1).map(p=>{ const {x,y}=pos(p); return `<path d="M${hub.x.toFixed(1)} ${hub.y.toFixed(1)} Q ${C} ${C} ${x.toFixed(1)} ${y.toFixed(1)}" class="rd"/>` }).join('');
  /* 강 (동쪽, 저울 다리를 지남) */
  const river=`<path d="M 840 40 C 790 220, 880 330, 820 500 S 760 800, 860 980" class="rv"/><path d="M 862 40 C 812 220, 902 330, 842 500 S 782 800, 882 980" class="rv"/>`;
  const pts=PLACES.map(p=>{ const {x,y}=pos(p), right=x<C+140; const lx=right?x+p.s+10:x-p.s-10, an=right?'start':'end';
    return `<g class="pt${p.k===sel?' on':''}" data-mapsel="${p.k}" tabindex="0" role="button" aria-label="${esc(p.n)}">
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${p.s+9}" class="hl"/>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${p.s}" class="dt"/>
      <text x="${lx.toFixed(1)}" y="${(y-8).toFixed(1)}" text-anchor="${an}" class="t-no">${p.no} · ${esc(p.en)}</text>
      <text x="${lx.toFixed(1)}" y="${(y+12).toFixed(1)}" text-anchor="${an}" class="t-nm">${esc(p.n)}</text>
      <text x="${lx.toFixed(1)}" y="${(y+30).toFixed(1)}" text-anchor="${an}" class="t-sb">${esc(p.sub.split(' · ').slice(0,2).join(' · '))}</text>
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${Math.max(p.s+14,26)}" class="hit"/></g>` }).join('');
  const compass=`<g class="cp" transform="translate(905 95)"><circle r="36"/><circle r="26"/><path d="M0 -46 L7 0 L0 46 L-7 0 Z"/><path d="M-46 0 L0 -7 L46 0 L0 7 Z" class="cp2"/><text y="-52" text-anchor="middle">N</text></g>`;
  const title=`<g class="ttl" transform="translate(40 52)"><rect width="270" height="64"/><rect x="5" y="5" width="260" height="54" class="in"/><text x="135" y="30" text-anchor="middle" class="t1">첫 문 장 마 을</text><text x="135" y="47" text-anchor="middle" class="t2">FIRST LINE · TOWN OF RECORDERS</text></g>`;
  const scale=`<g class="sc" transform="translate(44 950)"><line x1="0" y1="0" x2="160" y2="0"/><line x1="0" y1="-5" x2="0" y2="5"/><line x1="80" y1="-4" x2="80" y2="4"/><line x1="160" y1="-5" x2="160" y2="5"/><text x="0" y="-10">0</text><text x="160" y="-10" text-anchor="end">한 문단</text></g>`;
  const center=`<g class="ct"><circle cx="${C}" cy="${C}" r="16"/><circle cx="${C}" cy="${C}" r="5" class="ctd"/><text x="${C}" y="${C+36}" text-anchor="middle" class="t-no">ORIGIN · 0</text><text x="${C}" y="${C+54}" text-anchor="middle" class="t-sb">첫 문장이 적힌 자리</text></g>`;
  return `<svg id="mapSvg" class="hwmap-svg" viewBox="0 0 1000 1000" role="img" aria-label="첫문장 마을 지도">
    <rect width="1000" height="1000" class="bg"/><rect x="14" y="14" width="972" height="972" class="fr"/><rect x="22" y="22" width="956" height="956" class="fr2"/>
    ${river}<g>${zones}</g><g>${rings.join('')}</g><g>${spokes.join('')}</g><g>${ticks.join('')}</g><g>${roads}</g>${center}${pts}${compass}${title}${scale}</svg>`;
}

/* ---------- 오른쪽: 시설 목록 + 설명 ---------- */
function status(p){
  try{
    const s=API.getState();
    if(p.k==='plaza'){ const c=window.HW_COMM&&window.HW_COMM.get(); const att=c&&c.att&&c.att.last===today(); return `오늘 출석 ${att?'완료':'아직 안 함'}${c&&c.att?` · ${c.att.streak||0}일 연속`:''}` }
    if(p.k==='shop') return `가진 글라디 ${fmt(s.gold)}`;
    if(p.k==='ach'){ const A=window.HW_ACH; if(!A) return ''; const done=Object.keys(A.get().done||{}).length, all=(A.list||[]).length; return `달성 ${done}${all?' / '+all:''}${window.HW_TITLE&&window.HW_TITLE()?` · 호칭 「${window.HW_TITLE()}」`:''}` }
    if(p.k==='sns'||p.k==='trade') return online()?'':'로그인한 계정에서 이용할 수 있어요';
    if(p.k==='house'){ const n=Object.values(s.furn||{}).reduce((a,v)=>a+(+v||0),0); return n?`가진 가구 ${n}개`:'' }
  }catch(e){}
  return '';
}
function detailHTML(){
  const p=PLACES.find(x=>x.k===sel)||PLACES[0], st=status(p);
  return `<div class="hwmap-det"><small class="mono hwmap-no">${p.no} · ${esc(p.en)}</small><h3 class="serif">${esc(p.n)}</h3>
    <p>${esc(p.d)}</p><p class="hwmap-sub"><b>할 수 있는 것</b> ${esc(p.sub)}</p>${st?`<p class="hwmap-st mono">${esc(st)}</p>`:''}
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
    <section class="hwmap-map"><header class="hwmap-h"><b class="serif">첫문장 마을</b><small>찾아갈 곳을 고르세요.</small></header><div class="hwmap-canvas">${mapSVG()}</div></section>
    <aside class="hwmap-side"><header class="hwmap-h"><b class="serif">마을 시설</b><small>${PLACES.length}곳</small></header>
      <div class="hwmap-list" role="group" aria-label="마을 시설">${listHTML()}</div><div id="mapDet">${detailHTML()}</div></aside></div>`;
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
  const g=e.target.closest('[data-mapgo]'); if(g&&g.closest('#map')){ API.go(g.dataset.mapgo); return }
  const s=e.target.closest('[data-mapsel]'); if(s&&s.closest('#map')){ if(s.dataset.mapsel===sel&&s.tagName!=='BUTTON'){ API.go(sel); return } select(s.dataset.mapsel) }
});
document.addEventListener('dblclick',e=>{ const s=e.target.closest('#map [data-mapsel]'); if(s) API.go(s.dataset.mapsel) });
document.addEventListener('keydown',e=>{ const s=e.target.closest&&e.target.closest('#map g[data-mapsel]'); if(s&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); if(s.dataset.mapsel===sel) API.go(sel); else select(s.dataset.mapsel) } });

if(HW.on){
  HW.on('screen',id=>{ if(id==='map'){ const d=$('#mapDet'); if(d) d.innerHTML=detailHTML(); } setTimeout(sumBadge,50) });
  HW.on('playerLoaded',()=>{ const d=$('#mapDet'); if(d) d.innerHTML=detailHTML() });
}
window.HW_MAP={render,select,open:k=>{ if(k) sel=k; API.go('map'); select(sel) }};
render(); watch();
setInterval(sumBadge,3000);
})();
