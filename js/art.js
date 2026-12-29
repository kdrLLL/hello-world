/* HELLO WORLD — 하이파이 아트 · 캐릭터 꾸미기 */
/* =====================================================
   HI-FI ART — 플레이스홀더(.ph)를 라벨/문맥에 맞는 SVG 아트로 교체
===================================================== */
{
const B='#1d3ce0',B2='#0b1f8f',B3='#0a1350',L='#cddbff';
const HWU=n=>window.HW_imgUrl?window.HW_imgUrl(n):`url(img/${n}.jpg)`;
const enc=s=>`url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const svg=(w,h,body,par='xMidYMid slice')=>enc(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' preserveAspectRatio='${par}'>${body}</svg>`);
const dots=(id,c,r=1.2,g=6)=>`<pattern id='${id}' width='${g}' height='${g}' patternUnits='userSpaceOnUse'><circle cx='${g/2}' cy='${g/2}' r='${r}' fill='${c}'/></pattern>`;
const cloud=(x,y,s,o=1)=>`<g fill='#fff' opacity='${o}'>${[[0,0,1],[.95,-.4,.85],[1.8,0,.95],[-.9,.15,.7],[.7,.35,1],[2.5,.25,.6]].map(([dx,dy,r])=>`<circle cx='${x+dx*s}' cy='${y+dy*s}' r='${r*s}'/>`).join('')}</g>`;
const sky=(top,bot,clouds,extra='')=>svg(400,300,`<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${top}'/><stop offset='1' stop-color='${bot}'/></linearGradient><filter id='b'><feGaussianBlur stdDeviation='2'/></filter></defs>
  <rect width='400' height='300' fill='url(#g)'/>${extra}<g filter='url(#b)'>${clouds}</g>`);
const ICON={
 ycoin:'M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM9 9H15V15H9Z',gat:'M2 17C7 14.5 17 14.5 22 17C17 19.5 7 19.5 2 17ZM8 15.5V6H16V15.5',kkot:'M3 11C5 13 8 12 11 12C15 12 18 11 21 8V13C20 17 16 18 11 18C6 18 3 16 3 11ZM9 15H12',jeog:'M9 5L3 9V13L7 14V19H17V14L21 13V9L15 5L10 12M12 10L14 18',tteok:'M4 16L15 5A3 3 0 0 1 19 9L8 20A3 3 0 0 1 4 16ZM13 7L17 11',flame:'M12 3C13 8 18 9 18 15A6 6 0 0 1 6 15C6 12 8 11 9 8C10 10 11 10 12 3Z',
 mace:'M14 4L20 10L15 14L10 9ZM11 13L4 20',bell:'M6 17H18L16 14V9A4 4 0 0 0 8 9V14ZM10 20H14M12 3V5',harp:'M6 4V20H17C17 12 14 6 6 4ZM9 7V20M12 10V20M15 14V20',
 buckler:'M12 3L20 6V12C20 17 16 20 12 21C8 20 4 17 4 12V6ZM12 7V17M8 12H16',tooth:'M8 4C10 5 14 5 16 4C18 12 14 17 11 21C10 15 6 11 8 4Z',
 sprout:'M12 21V11M12 11C12 7 9 5 5 5C5 9 8 11 12 11ZM12 13C12 9 15 7 19 7C19 11 16 13 12 13Z',
 fish:'M3 12C6 7 13 6 17 12C13 18 6 17 3 12ZM17 12L21 8V16ZM7.5 11.2V11.3',
 compass:'M12 3A9 9 0 1 0 12.01 3ZM15.5 8.5L13.5 13.5L8.5 15.5L10.5 10.5Z',
 crystal:'M12 3L18 9L12 21L6 9ZM6 9H18M9.5 9L12 21L14.5 9',
 pick:'M4 9C8 4 16 4 20 9M12 6.5V21',
 hammer:'M14 4L20 10L17 13L11 7ZM12.5 8.5L4 17L7 20L15.5 11.5',
 sofa:'M4 11V9A2 2 0 0 1 6 7H18A2 2 0 0 1 20 9V11M3 11H21V17H3ZM5 17V19M19 17V19',
 bed:'M3 19V7M3 14H21V19M21 14V12A2 2 0 0 0 19 10H10V14M6 11.5A1.5 1.5 0 1 0 6.01 11.5',
 lamp:'M8 3H16L19 10H5ZM12 10V19M8 21H16',
 plant:'M8 14H16L15 21H9ZM12 14V9M12 9C12 6 10 4 7 4C7 7 9 9 12 9ZM12 11C12 8 14 6 17 6C17 9 15 11 12 11Z',
 rug:'M4 6H20V18H4ZM7 9H17V15H7ZM4 4V6M8 4V6M12 4V6M16 4V6M20 4V6',
 shelf:'M5 3H19V21H5ZM5 9H19M5 15H19M8 5V9M10 5V9M14 11V15',
 chair:'M7 3V13H17V3M7 13L6 21M17 13L18 21M7 9H17',
 seed:'M12 4C16 8 16 16 12 20C8 16 8 8 12 4ZM12 7V17',
 wood:'M4 8H17A3 4 0 0 1 17 16H4ZM17 8A3 4 0 0 0 17 16',
 potion:'M10 3H14M10 3V8L5 18A2 2 0 0 0 7 21H17A2 2 0 0 0 19 18L14 8V3M7 14H17',
 veg:'M6 18L16 8L18 10L8 20ZM16 8L17 4M17 9L21 8',
 box:'M4 8H20V12H4ZM6 12V21H18V12M12 8V21M12 8C10 4 7 5 8 8M12 8C14 4 17 5 16 8',
 map:'M3 6L9 4L15 6L21 4V18L15 20L9 18L3 20ZM9 4V18M15 6V20',
 hook:'M12 3V13A4 4 0 1 1 4 13M12 3L14 5',
 rod:'M4 20L18 4M18 4V12A2 2 0 1 1 16 14',
 scroll:'M5 4H16A3 3 0 0 1 19 7V20H8A3 3 0 0 1 5 17ZM9 8H15M9 12H15',
 lock:'M7 11V8A5 5 0 0 1 17 8V11M5 11H19V21H5Z',
 shield:'M12 3L20 6V12C20 17 16 20 12 21C8 20 4 17 4 12V6Z',
 star:'M12 2L14 10L22 12L14 14L12 22L10 14L2 12L10 10Z',
 sword:'M14 4H20V10L9 21L3 15ZM6 18L3 21M11 13L13 15',
 helmet:'M4 15A8 8 0 0 1 20 15V18H4ZM12 7V18M8 18V21M16 18V21',
 armor:'M8 3L12 5L16 3L21 6L19 10V21H5V10L3 6ZM9 10H15',
 cape:'M8 3H16L20 21H4ZM8 3C8 6 16 6 16 3',
 necklace:'M5 3C5 9 8 12 12 12C16 12 19 9 19 3M12 12L9 16L12 21L15 16Z',
 bowl:'M3 11H21A9 8 0 0 1 3 11ZM8 20H16M9 8C9 6 10 6 10 4M14 8C14 6 15 6 15 4',
 ring:'M12 8A6.5 6.5 0 1 0 12.01 8ZM9 8L10.5 4H13.5L15 8',
 gem:'M7 4H17L21 9L12 21L3 9ZM3 9H21M9 4L12 9L15 4M12 9V21',
 ore:'M4 16L8 8L14 6L20 11L18 18L9 20ZM8 8L11 13L14 6M11 13L18 18M11 13L9 20',
 coal:'M5 15L8 9L13 7L18 10L19 16L13 19L7 18ZM10 12L12 14M14 11L15 13',
 dust:'M8 4L9 7L12 8L9 9L8 12L7 9L4 8L7 7ZM16 12L17 15L20 16L17 17L16 20L15 17L12 16L15 15Z',
 shard:'M6 4L16 3L19 10L12 21L5 14ZM6 4L12 11L19 10M12 11V21',
 mush:'M4 12A8 7 0 0 1 20 12ZM10 12V19A2 2 0 0 0 14 19V12M8 9.5V9.6M13 8V8.1M16 10V10.1',
 herb:'M12 21V8M12 14C9 14 6 12 6 8C9 8 12 10 12 14ZM12 11C15 11 18 9 18 5C15 5 12 7 12 11Z',
 bracelet:'M4 12A8 5 0 0 1 20 12A8 5 0 0 1 4 12ZM7 12A5 2.5 0 0 1 17 12A5 2.5 0 0 1 7 12Z',
 rope:'M12 4A8 8 0 1 0 20 12M12 8A4 4 0 1 0 16 12M20 12V20',
 bait:'M5 18C5 14 9 14 9 10S13 6 13 10S17 14 17 10M17 10V6',
 letter:'M3 6H21V18H3ZM3 6L12 13L21 6M10 15.5C10 14 12 14 12 15.2C12 14 14 14 14 15.5C14 17 12 18 12 18S10 17 10 15.5Z',
 cake:'M4 21H20V14H4ZM6 14V10H18V14M12 10V6M12 3.5V3.6M4 17C7 18 9 16 12 17S17 18 20 17',
 bell:'M6 17V11A6 6 0 0 1 18 11V17L20 19H4ZM10 21H14M12 3V5',
 shell:'M4 14A8 6 0 0 1 20 14ZM6 14L4 18M10 14L9 19M14 14L15 19M18 14L20 18M7 9L5 5M17 9L19 5',
 lure:'M3 14C6 9 12 8 16 13C12 18 6 18 3 14ZM16 13L21 10V16M8 10C8 6 11 4 14 4M14 3V3.1M6 13V13.1',
 claw:'M5 20C5 12 9 6 16 4C13 8 12 12 13 16M9 20C10 14 13 11 19 9C16 12 15 15 16 19',
 bug:'M8 7A4 4 0 0 1 16 7ZM6 9H18V15A6 6 0 0 1 6 15ZM12 9V21M6 12H3M18 12H21M6 16L3 18M18 16L21 18M9 4L8 2M15 4L16 2',
 worm:'M3 15C5 11 8 11 10 15S15 19 17 15S20 11 21 13M20 11V11.1',
 can:'M7 5H17V20H7ZM7 8H17M7 17H17',
 bag:'M5 8H19L18 21H6ZM9 8V6A3 3 0 0 1 15 6V8'
};
const KW=[[/씨앗/,'seed'],[/엽전|글라디 꾸러미/,'ycoin'],[/설빔 · (갓|족두리)/,'gat'],[/꽃신/,'kkot'],[/저고리/,'jeog'],[/떡국|식혜|약과/,'bowl'],[/가래떡/,'tteok'],[/도깨비불씨/,'flame'],[/노리개|복주머니/,'necklace'],[/방패|방벽|수호창/,'buckler'],[/철퇴/,'mace'],[/손종|조율종/,'bell'],[/하프/,'harp'],[/기록서/,'scroll'],[/섬유/,'herb'],[/점액/,'dust'],[/갑각$|비늘/,'shell'],[/송곳니/,'tooth'],[/그라탱|덮밥|만찬|파이/,'bowl'],[/곡괭이/,'pick'],[/낚싯대|찌/,'rod'],[/약혼 반지|결혼 반지/,'ring'],[/청첩장|편지|초대/,'letter'],[/케이크/,'cake'],[/빵|차$|샐러드|리조또|죽$|타르트|매운탕|화채|정식|튀김|스테이크|구이|수프|볶음|스튜/,'bowl'],[/팔찌/,'bracelet'],[/귀걸이|티아라|반지|브로치/,'ring'],[/랜턴/,'lamp'],[/물뿌리개|비료/,'sprout'],[/밧줄/,'rope'],[/미끼/,'bait'],[/석탄/,'coal'],[/별가루/,'dust'],[/파편/,'shard'],[/약초/,'herb'],[/버섯/,'mush'],[/원석|감정/,'gem'],[/광석|광물/,'ore'],[/수정게/,'shell'],[/붕어|송어|피라미|은어|송사리|빙어|메기|뱀장어|연어|쏘가리|잉어|농어|아귀|철갑상어|정령어|물고기/,'fish'],[/밀$|토마토|양배추|옥수수|호박|딸기|수박|감자|당근|작물/,'veg'],[/빵|차$|샐러드|리조또|죽$|타르트|매운탕|화채|정식|튀김|스테이크|구이|수프|볶음|스튜/,'bowl'],[/귀걸이|티아라/,'ring'],[/석탄|파편|별가루/,'crystal'],[/약초|버섯/,'plant'],[/밀$|토마토|양배추|옥수수|호박|딸기|수박/,'veg'],[/은어|메기|연어|잉어/,'fish'],[/수프|볶음|구이|스테이크|스튜/,'bowl'],[/반지|팔찌|브로치/,'ring'],[/원석|감정/,'gem'],[/검$/,'sword'],[/투구/,'helmet'],[/갑옷/,'armor'],[/망토/,'cape'],[/목걸이/,'necklace'],[/소파/,'sofa'],[/침대/,'bed'],[/조명/,'lamp'],[/화분|정원/,'plant'],[/러그/,'rug'],[/책장/,'shelf'],[/의자/,'chair'],[/씨앗/,'seed'],[/목재/,'wood'],[/광석|광물/,'crystal'],[/물약/,'potion'],[/미끼/,'hook'],[/낚싯대/,'rod'],[/곡괭이/,'pick'],[/지도/,'map'],[/붕어|송어|물고기/,'fish'],[/감자|당근|작물/,'veg'],[/패키지/,'box'],[/사건|기록/,'scroll']];
const iconFor=t=>{t=String(t||'').replace(/\s*\(?(일반|고급|희귀|전설)\)?\s*$/,'');for(const [r,k] of KW) if(r.test(t)) return k; return 'box'};
/* 아이콘 타일: 밝은 블루 그라데이션 + 하프톤 + 라인 아이콘 */
const tile=(k,dark)=>svg(100,100,`<rect width='100' height='100' fill='${dark?B:'#e4eaff'}'/>
  <g transform='translate(26 26) scale(2)' fill='none' stroke='${dark?'#fff':B}' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'><path d='${ICON[k]}'/></g>`,'xMidYMid meet');
/* 캐릭터 실루엣 (인물/초상) */
/* ---------- 기하학 아바타 (형태 + 색, 무늬 없음) ---------- */
const OPT={ shape:['원','다이아','육각','별'], ring:['없음','단일 링','이중 링'] };
const PALETTE=['#1d3ce0','#0b1f8f','#2b2f45','#5a77ff','#e6b33c','#d0566b','#3f8f6a','#8a63d2','#ffffff','#cddbff','#ffd54a','#7dd3c0'];
const SHAPE=[
 r=>`<circle cx='50' cy='50' r='${r}'/>`,
 r=>`<polygon points='50,${50-r} ${50+r},50 50,${50+r} ${50-r},50'/>`,
 r=>`<polygon points='${[0,1,2,3,4,5].map(i=>{const a=Math.PI/3*i-Math.PI/2;return (50+r*Math.cos(a)).toFixed(1)+','+(50+r*Math.sin(a)).toFixed(1)}).join(' ')}'/>`,
 r=>`<polygon points='${Array.from({length:16},(_,i)=>{const a=Math.PI/8*i-Math.PI/2,R=i%2?r*.62:r;return (50+R*Math.cos(a)).toFixed(1)+','+(50+R*Math.sin(a)).toFixed(1)}).join(' ')}'/>`
];
function avatarBody(L,spin){
  const c1=L.c1,c2=L.c2,sh=SHAPE[L.shape],r=40;
  const rot=spin?`<animateTransform attributeName='transform' type='rotate' from='0 50 50' to='360 50 50' dur='16s' repeatCount='indefinite'/>`:'';
  const rings=L.ring?`<g fill='none' stroke='${c2}'>${sh(r+5).replace('/>',` stroke-width='2'/>`)}${L.ring===2?sh(r+10).replace('/>',` stroke-width='1'/>`):''}${rot}</g>`:'';
  return `${rings}${sh(r).replace('/>',` fill='${c1}'/>`)}
    ${sh(r*.55).replace('/>',` fill='none' stroke='${c2}' stroke-width='2' opacity='.9'/>`)}<circle cx='50' cy='50' r='7' fill='${c2}'/>`;
}
const avatarSVG=(L,spin)=>`<svg xmlns='http://www.w3.org/2000/svg' viewBox='-6 -6 112 112'>${avatarBody(L,spin)}</svg>`;
const hashS=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const lookFrom=s=>{const h=hashS(s);const a=h%8;let b=8+((h>>>5)%4);return {shape:(h>>>3)%4,ring:(h>>>8)%3,c1:PALETTE[a],c2:PALETTE[b]}};
const DEFAULT_LOOK={shape:0,ring:1,c1:'#1d3ce0',c2:'#ffffff'};
let myLook=(()=>{try{const v=JSON.parse(localStorage.getItem('hw-look3'));return v&&v.c1?v:{...DEFAULT_LOOK}}catch(e){return {...DEFAULT_LOOK}}})();
let LOOKV=0;
const portrait=(L,dark)=>enc(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 130' preserveAspectRatio='xMidYMid slice'><rect width='100' height='130' fill='${dark?B:'#e4eaff'}'/><circle cx='50' cy='65' r='46' fill='none' stroke='${dark?'#fff':B}' stroke-width='.5' opacity='.35'/><ellipse cx='50' cy='118' rx='26' ry='4' fill='#0a1350' opacity='.15'/>
  <g transform='translate(12 27) scale(.76)'>${avatarBody(L)}</g></svg>`);
const meMarker=L=>enc(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='48' fill='none' stroke='#9fb2ff' stroke-width='1' stroke-dasharray='4 4'><animateTransform attributeName='transform' type='rotate' from='0 50 50' to='-360 50 50' dur='12s' repeatCount='indefinite'/></circle><g transform='translate(14 14) scale(.72)'>${avatarBody(L,true)}</g></svg>`);
/* 보스: 기하학 코어 */
const golem=svg(200,200,`<defs><radialGradient id='c' cx='.5' cy='.5' r='.5'><stop offset='0' stop-color='#ffffff'/><stop offset='.35' stop-color='#9fdcff'/><stop offset='1' stop-color='${B}'/></radialGradient><radialGradient id='bd' cx='.4' cy='.35' r='.75'><stop offset='0' stop-color='#3d5cff'/><stop offset='1' stop-color='#050a3a'/></radialGradient><linearGradient id='hx' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='#5a77ff'/><stop offset='1' stop-color='${B2}'/></linearGradient></defs>
  <g fill='none' stroke='#9fb2ff'>
   <circle cx='100' cy='100' r='96' stroke-width='.8'/>
   <g><polygon points='100,14 174,57 174,143 100,186 26,143 26,57' stroke-width='2'/><polygon points='100,30 160,65 160,135 100,170 40,135 40,65' stroke-width='.8'/>
    <animateTransform attributeName='transform' type='rotate' from='0 100 100' to='-360 100 100' dur='30s' repeatCount='indefinite'/></g>
   <g stroke-width='1.2'>${Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return `<line x1='${100+60*Math.cos(a)}' y1='${100+60*Math.sin(a)}' x2='${100+70*Math.cos(a)}' y2='${100+70*Math.sin(a)}'/>`}).join('')}
    <animateTransform attributeName='transform' type='rotate' from='0 100 100' to='360 100 100' dur='12s' repeatCount='indefinite'/></g>
  </g>
  <circle cx='100' cy='100' r='56' fill='url(#bd)' stroke='#cddbff' stroke-width='2'/>
  <polygon points='100,62 133,81 133,119 100,138 67,119 67,81' fill='url(#hx)' stroke='#fff' stroke-width='1.5'/>
  <circle cx='100' cy='100' r='22' fill='url(#c)'><animate attributeName='r' values='20;25;20' dur='2.4s' repeatCount='indefinite'/></circle>`,'xMidYMid meet');
/* 전투 적 — 오르비스-7의 토착 생물 (백화에 물든 크리처) · 전투마다 다른 그림 */
const CR_DEFS=`<defs><radialGradient id='cc' cx='.5' cy='.5' r='.5'><stop offset='0' stop-color='#ffffff'/><stop offset='.4' stop-color='#9fdcff'/><stop offset='1' stop-color='${B}'/></radialGradient><radialGradient id='cs' cx='.45' cy='.3' r='.8'><stop offset='0' stop-color='#3d5cff'/><stop offset='.7' stop-color='${B2}'/><stop offset='1' stop-color='${B3}'/></radialGradient></defs>`;
const crLeg=(x,y,dx,dy,k)=>`<path d='M${x} ${y} q ${dx*.5} ${-dy*.6} ${dx} ${dy*.1} l ${dx*.35} ${dy}' fill='none' stroke='#9fb2ff' stroke-width='${k}' stroke-linecap='round' stroke-linejoin='round'/>`;
/* 0 · 수호종 아르케 — 엔진 코어를 등에 품은 거대 갑각 생물 */
const crArke=svg(200,200,`${CR_DEFS}
 <g fill='none' stroke='#9fb2ff'><circle cx='100' cy='104' r='96' stroke-width='.8'/>
  <g stroke-width='1.1'>${Array.from({length:24},(_,i)=>{const a=i*Math.PI/12;return `<line x1='${(100+84*Math.cos(a)).toFixed(1)}' y1='${(104+84*Math.sin(a)).toFixed(1)}' x2='${(100+90*Math.cos(a)).toFixed(1)}' y2='${(104+90*Math.sin(a)).toFixed(1)}'/>`}).join('')}
   <animateTransform attributeName='transform' type='rotate' from='0 100 104' to='360 100 104' dur='16s' repeatCount='indefinite'/></g></g>
 ${[[-1,0],[1,0]].map(([s])=>[0,1,2].map(i=>crLeg(100+s*44,92+i*22,s*(34-i*3),18+i*4,3.2-i*.4)).join('')).join('')}
 <path d='M78 52 q -14 -22 -34 -26 M122 52 q 14 -22 34 -26' fill='none' stroke='#cddbff' stroke-width='2' stroke-linecap='round'/>
 <path d='M86 50 l -8 -12 M114 50 l 8 -12' stroke='#fff' stroke-width='3' stroke-linecap='round'/>
 <ellipse cx='100' cy='112' rx='52' ry='60' fill='url(#cs)' stroke='#cddbff' stroke-width='2'/>
 ${[78,96,114,132,150].map((y,i)=>`<path d='M${100-48+Math.abs(i-2)*4} ${y} Q 100 ${y+10} ${100+48-Math.abs(i-2)*4} ${y}' fill='none' stroke='#9fb2ff' stroke-width='1.2' opacity='.8'/>`).join('')}
 <path d='M100 54 V 170' stroke='#9fb2ff' stroke-width='1' opacity='.6'/>
 <ellipse cx='100' cy='58' rx='26' ry='14' fill='${B2}' stroke='#cddbff' stroke-width='1.6'/>
 ${[-14,-5,5,14].map((x,i)=>`<circle cx='${100+x}' cy='${56+(i%3?0:2)}' r='${i%3?3:2.2}' fill='#fff'/>`).join('')}
 <polygon points='100,96 122,108 122,132 100,144 78,132 78,108' fill='none' stroke='#fff' stroke-width='1.5'/>
 <circle cx='100' cy='120' r='16' fill='url(#cc)'><animate attributeName='r' values='14;19;14' dur='2.4s' repeatCount='indefinite'/></circle>`,'xMidYMid meet');
/* 1 · 백화 갑각충 떼 — 갱도 벽을 타고 몰려오는 쥐며느리 닮은 벌레들 */
const crBug=(x,y,s,r)=>`<g transform='translate(${x} ${y}) rotate(${r}) scale(${s})'>
  ${[-1,1].map(k=>[0,1,2,3].map(i=>`<line x1='${k*15}' y1='${-12+i*8}' x2='${k*25}' y2='${-8+i*9}' stroke='#9fb2ff' stroke-width='1.6' stroke-linecap='round'/>`).join('')).join('')}
  <path d='M-8 -26 q -6 -10 -14 -12 M8 -26 q 6 -10 14 -12' fill='none' stroke='#cddbff' stroke-width='1.4' stroke-linecap='round'/>
  <ellipse cx='0' cy='0' rx='17' ry='28' fill='url(#cs)' stroke='#cddbff' stroke-width='1.4'/>
  ${[-16,-8,0,8,16].map(yy=>`<path d='M-15 ${yy} Q 0 ${yy+5} 15 ${yy}' fill='none' stroke='#9fb2ff' stroke-width='.9'/>`).join('')}
  <circle cx='-5' cy='-21' r='2.2' fill='#fff'/><circle cx='5' cy='-21' r='2.2' fill='#fff'/></g>`;
const crSwarm=svg(200,200,`${CR_DEFS}<circle cx='100' cy='100' r='96' fill='none' stroke='#9fb2ff' stroke-width='.8'/>
 ${crBug(58,70,.8,-25)}${crBug(146,78,.7,30)}${crBug(66,140,.65,-140)}${crBug(140,146,.75,160)}
 <g>${crBug(100,104,1.25,0)}<animateTransform attributeName='transform' type='translate' values='0 0;0 -4;0 0' dur='1.6s' repeatCount='indefinite'/></g>`,'xMidYMid meet');
/* 2 · 백화 유충 떼 — 온실 흙을 갉아먹는 마디 많은 애벌레들 */
const crWorm=(pts,s)=>pts.map(([x,y],i)=>`<circle cx='${x}' cy='${y}' r='${(s*(1-i*.11)).toFixed(1)}' fill='${i?'url(#cs)':B2}' stroke='#cddbff' stroke-width='1.3'/>`).reverse().join('')+(()=>{const [x,y]=pts[0];return `<circle cx='${x-s*.35}' cy='${y-s*.2}' r='${s*.18}' fill='#fff'/><circle cx='${x+s*.35}' cy='${y-s*.2}' r='${s*.18}' fill='#fff'/><path d='M${x-s*.5} ${y-s*.8} l -6 -8 M${x+s*.5} ${y-s*.8} l 6 -8' stroke='#cddbff' stroke-width='1.4' stroke-linecap='round'/>`})();
const crLarva=svg(200,200,`${CR_DEFS}<circle cx='100' cy='100' r='96' fill='none' stroke='#9fb2ff' stroke-width='.8'/>
 <path d='M20 158 Q 100 140 180 158' fill='none' stroke='#9fb2ff' stroke-width='1' opacity='.7'/>
 ${crWorm([[52,86],[44,104],[46,122],[56,138],[70,150],[86,156]],12)}
 ${crWorm([[150,92],[160,108],[158,126],[148,140],[134,150]],11)}
 <g>${crWorm([[100,70],[100,92],[96,114],[100,136],[108,154],[120,166],[134,172]],17)}<animateTransform attributeName='transform' type='translate' values='0 0;0 -5;0 0' dur='2s' repeatCount='indefinite'/></g>
 ${[[40,52],[160,48],[132,40],[70,38],[178,120]].map(([x,y],i)=>`<circle cx='${x}' cy='${y}' r='${i%2?2.4:1.8}' fill='#fff' opacity='.85'><animate attributeName='cy' values='${y};${y-10};${y}' dur='${3+i*.4}s' repeatCount='indefinite'/></circle>`).join('')}`,'xMidYMid meet');
/* 3 · 안개 협곡 포식자 — 안개 속을 뛰어다니는 낫발톱 사냥꾼 */
const crRaptor=svg(200,200,`${CR_DEFS}<circle cx='100' cy='100' r='96' fill='none' stroke='#9fb2ff' stroke-width='.8'/>
 ${[[30,150,140],[50,168,110],[120,172,70]].map(([x,y,w],i)=>`<rect x='${x}' y='${y}' width='${w}' height='6' rx='3' fill='#cddbff' opacity='${.35-i*.08}'><animate attributeName='x' values='${x};${x+12};${x}' dur='${5+i}s' repeatCount='indefinite'/></rect>`).join('')}
 <g><animateTransform attributeName='transform' type='translate' values='0 0;0 -5;0 0' dur='1.4s' repeatCount='indefinite'/>
  <path d='M70 112 L 26 96 L 34 108 L 18 110 L 66 126 Z' fill='url(#cs)' stroke='#cddbff' stroke-width='1.4' stroke-linejoin='round'/>
  <ellipse cx='96' cy='112' rx='36' ry='24' fill='url(#cs)' stroke='#cddbff' stroke-width='1.6'/>
  ${[0,1,2,3].map(i=>`<path d='M${80+i*10} 92 l 5 -10 l 5 10' fill='#9fb2ff'/>`).join('')}
  <path d='M120 100 Q 134 78 150 70 L 176 74 L 170 86 L 150 88 Q 140 96 132 116 Z' fill='url(#cs)' stroke='#cddbff' stroke-width='1.6' stroke-linejoin='round'/>
  <path d='M152 86 l 4 6 l 4 -5 l 4 5 l 4 -6' fill='none' stroke='#fff' stroke-width='1.6' stroke-linejoin='round'/>
  <circle cx='158' cy='77' r='3.2' fill='url(#cc)'><animate attributeName='r' values='2.6;4;2.6' dur='1.6s' repeatCount='indefinite'/></circle>
  <path d='M86 132 l -8 22 l -10 4 M86 154 l 6 4 M110 130 l 6 22 l 12 2 M116 152 l -4 6' fill='none' stroke='#9fb2ff' stroke-width='3.2' stroke-linecap='round' stroke-linejoin='round'/>
  <path d='M116 118 q 10 6 12 18 q -6 -6 -12 -6 M126 124 q 14 2 18 12' fill='none' stroke='#fff' stroke-width='2.4' stroke-linecap='round'/>
 </g>`,'xMidYMid meet');
/* 4 · 심연 아귀왕 — 냉각수 심연에서 빛 미끼로 사냥하는 거대 아귀 */
const crAngler=svg(200,200,`${CR_DEFS}<defs><radialGradient id='ag' cx='.5' cy='.5' r='.5'><stop offset='0' stop-color='#ffe9a8'/><stop offset='.5' stop-color='#ffd54a'/><stop offset='1' stop-color='#ffd54a' stop-opacity='0'/></radialGradient></defs>
 <circle cx='100' cy='100' r='96' fill='none' stroke='#9fb2ff' stroke-width='.8'/>
 ${[[34,60],[168,52],[150,170],[44,160],[176,120]].map(([x,y],i)=>`<circle cx='${x}' cy='${y}' r='${2+i%2}' fill='none' stroke='#cddbff' stroke-width='1'><animate attributeName='cy' values='${y};${y-14};${y}' dur='${3+i*.5}s' repeatCount='indefinite'/></circle>`).join('')}
 <g><animateTransform attributeName='transform' type='translate' values='0 0;3 -4;0 0' dur='2.6s' repeatCount='indefinite'/>
  <path d='M150 112 L 184 88 L 178 112 L 186 136 Z' fill='url(#cs)' stroke='#cddbff' stroke-width='1.6' stroke-linejoin='round'/>
  <path d='M30 110 Q 40 58 104 60 Q 158 64 156 112 Q 152 156 100 158 Q 44 158 30 110 Z' fill='url(#cs)' stroke='#cddbff' stroke-width='1.8'/>
  <path d='M30 110 Q 60 126 96 118' fill='none' stroke='#cddbff' stroke-width='2'/>
  <path d='M34 110 l 6 10 l 6 -9 l 6 10 l 6 -9 l 6 10 l 6 -9 l 6 9 l 6 -8' fill='none' stroke='#fff' stroke-width='1.8' stroke-linejoin='round'/>
  <circle cx='72' cy='88' r='9' fill='#fff'/><circle cx='74' cy='88' r='4' fill='${B3}'/>
  <path d='M84 62 Q 78 30 50 26 Q 36 26 34 38' fill='none' stroke='#9fb2ff' stroke-width='2.4' stroke-linecap='round'/>
  <circle cx='34' cy='44' r='16' fill='url(#ag)'><animate attributeName='r' values='12;18;12' dur='1.8s' repeatCount='indefinite'/></circle>
  <circle cx='34' cy='44' r='5' fill='#fff'/>
  ${[0,1,2].map(i=>`<path d='M${104+i*14} 78 q 6 ${10+i*2} 0 ${22+i*3}' fill='none' stroke='#9fb2ff' stroke-width='1.2'/>`).join('')}
 </g>`,'xMidYMid meet');
const CREATURE=[crArke,crSwarm,crLarva,crRaptor,crAngler];

window.HW_AVATAR={avatarSVG,OPT,get look(){return myLook}};

const flower=svg(200,200,`<rect width='200' height='200' fill='${B}'/>${Array.from({length:18},(_,i)=>`<ellipse cx='100' cy='46' rx='11' ry='38' fill='#fff' stroke='${L}' transform='rotate(${i*20} 100 100)'/>`).join('')}<circle cx='100' cy='100' r='34' fill='${B2}'/>${dots('d','#fff',1.3,6)}<circle cx='100' cy='100' r='34' fill='url(#d)' opacity='.4'/>`.replace(dots('d','#fff',1.3,6),`<defs>${dots('d','#fff',1.3,6)}</defs>`));
const popsicle=svg(100,300,`<rect width='100' height='300' fill='${B}'/><path d='M22 20C30 14 34 60 26 120C20 170 30 240 24 280' stroke='#fff' stroke-width='6' fill='none' opacity='.35' stroke-linecap='round'/>`);
const planet=svg(300,300,`<defs><radialGradient id='p' cx='.35' cy='.35' r='.8'><stop offset='0' stop-color='#2a46e8'/><stop offset='.6' stop-color='${B3}'/><stop offset='1' stop-color='#03061c'/></radialGradient>${dots('d','#7f97ff',1,7)}</defs><rect width='300' height='300' fill='url(#p)'/><rect width='300' height='300' fill='url(#d)' opacity='.35'/>${Array.from({length:22},(_,i)=>`<circle cx='${(i*97)%300}' cy='${(i*61)%300}' r='${i%5?1:2}' fill='#fff' opacity='.8'/>`).join('')}<path d='M40 200C90 150 160 230 260 160' stroke='#5c78ff' stroke-width='14' fill='none' opacity='.35'/>`);
const C1=cloud(60,220,44)+cloud(210,170,60)+cloud(320,240,40,.9)+cloud(120,120,26,.85);
const ART={
 key:sky('#1d3ce0','#8fa8ff',C1,`<circle cx='320' cy='70' r='34' fill='#fff' opacity='.9'/>`),
 sub:sky('#2847ea','#b9c9ff',cloud(30,200,50)+cloud(160,240,46),''),
 lobby:sky('#9fb4ff','#f3f2ee',cloud(40,140,40,.95)+cloud(230,110,62)+cloud(380,160,44,.9)+cloud(150,220,30,.8),''),
 arena:svg(400,300,`<defs><radialGradient id='r' cx='.5' cy='.4' r='.7'><stop offset='0' stop-color='#2a46e8' stop-opacity='.55'/><stop offset='1' stop-color='#050a2c' stop-opacity='0'/></radialGradient>${dots('d','#6f88ff',.9,8)}</defs><rect width='400' height='300' fill='url(#r)'/><rect width='400' height='300' fill='url(#d)' opacity='.25'/><ellipse cx='200' cy='270' rx='190' ry='26' fill='none' stroke='#5c78ff' stroke-width='1' opacity='.6'/><ellipse cx='200' cy='270' rx='120' ry='14' fill='none' stroke='#9fb2ff' stroke-width='.8' opacity='.5'/>`),
 banner:sky('#0b1f8f','#1d3ce0',cloud(300,230,50,.9),`${Array.from({length:14},(_,i)=>`<circle cx='${(i*71)%400}' cy='${(i*37)%160}' r='1.6' fill='#fff'/>`).join('')}`),
 save:sky('#5a77ff','#dfe7ff',cloud(80,220,40)+cloud(280,200,50),'')
};
const AR_ICON={'인물':'fig','사건 기록':'scroll','물고기':'fish','광물':'ore','작물':'veg'};
const COOP_ICON=['shield','bug','worm','claw','lure','star'];
const coArt=co=>{ if(co===5&&window.HW_DAILY) return window.HW_DAILY.base; const c=window.HW_API&&window.HW_API.COOP&&window.HW_API.COOP[co]; return c&&c.art!=null?c.art:c&&c.base!=null?c.base:co };
window.HW_CREATURE=co=>{ const b=window.HW_BESTIARY&&window.HW_BESTIARY.img(co); return b||CREATURE[coArt(co)]||golem };
window.HW_BATTLEBG=co=>HWU(['arena','mine','farm','explore','mine'][coArt(co)]||'arena');
function artFor(ph){
  const t=(ph.querySelector('span')?.textContent||'').trim(), cl=ph.classList, P=ph.parentElement||ph;
  const ctx=t+'|'+(P.textContent||'').slice(0,40)+'|'+LOOKV+(t==='BOSS'||t==='BATTLE ARENA'?'|co'+(window.HW_API&&window.HW_API.coSel):'');
  if(ph.dataset.art===ctx) return;
  ph.dataset.art=ctx; cl.remove('keep','empty-art'); ph.style.backgroundImage='';
  let bg;
  if(t.startsWith('FURN:')&&typeof spriteFor==='function'){ const k=t.slice(5),f=window.HW_FURN[k]; bg=enc(spriteFor({f:k,w:f.w,h:f.h})); ph.style.backgroundColor='#6e4426'; ph.style.backgroundSize='contain'; ph.style.backgroundOrigin='content-box'; ph.style.padding='10%'; }
  else if((t.startsWith('WALL:')||t.startsWith('FLOOR:'))&&typeof wallSVG==='function'){ const [kd,id]=t.split(':'); bg=enc(kd==='WALL'?wallSVG('거실',id):floorSVG('거실',id)); ph.style.backgroundSize='cover'; }
  else if(t==='BG 텍스처') bg=HWU('moon');
  else if(t.startsWith('KEY VISUAL')) bg=HWU('key');
  else if(t.startsWith('SUB')) bg=HWU('sub');
  else if(t==='EMBLEM') bg=HWU('emblem');
  else if(t==='OBJECT') bg=popsicle;
  else if(t.startsWith('BACKGROUND SCENE')) bg="linear-gradient(rgba(243,242,238,.3),rgba(243,242,238,.3)),"+HWU('lobby');
  else if(t==='BATTLE ARENA'){ const co=+(window.HW_API&&window.HW_API.coSel)||0; bg="linear-gradient(rgba(5,10,44,.6),rgba(5,10,44,.6)),"+HWU(['arena','mine','farm','explore','mine'][coArt(co)]||'arena') }
  else if(t==='BOSS'){ const co=ph.closest('#reader')?0:(+(window.HW_API&&window.HW_API.coSel)||0); bg=window.HW_CREATURE(co) }
  else if(t==='ME'&&ph.id==='bMe') bg=meMarker(myLook);
  else if(t==='공지 배너') bg=HWU('banner');
  else if(t==='AUTO'||t==='SCREEN') bg=t==='AUTO'?HWU('save1'):HWU('save2');
  else if(/^(빈 슬롯|탐색 중…|\+|빈 자리)$/.test(t)){ cl.add('keep','empty-art'); return }
  else if(t==='LOCKED') bg=tile('lock',true);
  else if(/^(FARMING|FISHING|EXPLORATION|MINING|CRAFTING)$/.test(t)) bg=tile({FARMING:'sprout',FISHING:'fish',EXPLORATION:'compass',MINING:'crystal',CRAFTING:'hammer'}[t],true);
  else if(t==='IMG'||t.startsWith('일러스트')){ const tab=(document.querySelector('#arCount')?.textContent||'').split(' — ')[0].trim(); const k=AR_ICON[tab]||'fig'; bg=k==='fig'?portrait(lookFrom('arch'+(P.textContent.match(/\d+/)||[0])[0])):tile(k) }
  else if(t==='IT'){ const name=(P.querySelector('b')?.textContent||P.textContent||''); bg=tile(iconFor(name)) }
  else if(/^\d×\d$/.test(t)) bg=tile(iconFor(P.textContent));
  else if(/^(가구|재료|소모품|패키지)$/.test(t)){ const name=P.querySelector('b')?.textContent||document.querySelector('#byH')?.textContent||t; bg=tile(iconFor(name+t),t==='패키지') }
  else if(/^\d$/.test(t)&&P.classList.contains('co-item')) bg=tile(COOP_ICON[+t-1]||'star',true);
  else if(/^(ME|CHARACTER|C\d|\d)$/.test(t)||t.startsWith('CHARACTER')||t.length===1){ const isMe=t==='ME'||(t==='C1'&&P.textContent.includes(window.HW_ME||'하루'))||(t==='1'&&P.classList.contains('rs')); const nm=(P.querySelector('b')?.textContent||P.textContent||'').replace(/Character \d+ — /,'').trim(); bg=isMe&&window.HW_CHARIMG?`url("${window.HW_CHARIMG}")`:portrait(isMe?myLook:lookFrom(nm),t==='ME') }
  else bg=tile('star');
  ph.style.backgroundImage=bg;
}
const run=()=>document.querySelectorAll('.ph').forEach(artFor);
window.HW_refreshArt=()=>{LOOKV++;document.querySelectorAll('.ph').forEach(p=>delete p.dataset.art);run()};
let q=false;
new MutationObserver(()=>{ if(q) return; q=true; requestAnimationFrame(()=>{q=false;run()}) }).observe(document.body,{childList:true,subtree:true,characterData:true});
run();
/* ---------- 캐릭터(엠블럼) 커스터마이징 · 색상환 ---------- */
let draft={...myLook},spin=true,target='c1',val=1;
const hsv2hex=(h,s,v)=>{const f=n=>{const k=(n+h/60)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1))};return toHex2([f(5),f(3),f(1)].map(x=>x*255))};
const toHex2=a=>'#'+a.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
const hex2hsv=hex=>{const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;let h=0;if(d){h=M===r?((g-b)/d)%6:M===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}return [h,M?d/M:0,M]};
function drawWheel(){
  const c=document.querySelector('#czWheel'); if(!c) return; const x=c.getContext('2d'),S=c.width,R=S/2,img=x.createImageData(S,S);
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const dx=i-R+.5,dy=j-R+.5,d=Math.hypot(dx,dy),o=(j*S+i)*4;if(d>R){img.data[o+3]=0;continue}
    const h=(Math.atan2(dy,dx)*180/Math.PI+360)%360,s=d/R,hx=hsv2hex(h,s,val);img.data[o]=parseInt(hx.slice(1,3),16);img.data[o+1]=parseInt(hx.slice(3,5),16);img.data[o+2]=parseInt(hx.slice(5,7),16);img.data[o+3]=d>R-1?Math.round((R-d)*255):255}
  x.putImageData(img,0,0); placeKnob();
}
function placeKnob(){
  const c=document.querySelector('#czWheel'),k=document.querySelector('#czKnob'); if(!c||!k) return;
  const [h,s]=hex2hsv(draft[target]),R=c.clientWidth/2,a=h*Math.PI/180;
  k.style.left=(R+Math.cos(a)*s*R)+'px'; k.style.top=(R+Math.sin(a)*s*R)+'px'; k.style.background=draft[target];
  const hx=document.querySelector('#czHex'); if(hx) hx.value=draft[target];
}
function pickAt(e){
  const c=document.querySelector('#czWheel'),r=c.getBoundingClientRect(),R=r.width/2,dx=e.clientX-r.left-R,dy=e.clientY-r.top-R;
  const s=Math.min(1,Math.hypot(dx,dy)/R),h=(Math.atan2(dy,dx)*180/Math.PI+360)%360;
  draft[target]=hsv2hex(h,s,val); placeKnob(); drawPreview(); markSw();
}
const markSw=()=>document.querySelectorAll('[data-czc]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.czc.toLowerCase()===draft[target].toLowerCase()));
window.renderCustom=()=>{
  const box=document.querySelector('#czOpts'); if(!box) return;
  val=hex2hsv(draft[target])[2]||1;
  box.innerHTML=`${[['shape','형태'],['ring','링']].map(([k,l])=>`<div class="cz-g"><div class="cz-gh"><span class="eyebrow">${l}</span><span class="mono">${OPT[k][draft[k]]}</span></div>
     <div class="cz-row">${OPT[k].map((v,i)=>`<button class="cz-st" data-cz="${k}" data-v="${i}" aria-pressed="${draft[k]===i}">${avatarSVG({...draft,dot:null,[k]:i})}<span>${v}</span></button>`).join('')}</div></div>`).join('')}
    <div class="cz-g"><div class="cz-gh"><span class="eyebrow">색상</span><span class="mono">색상환을 누르거나 끌어서 선택</span></div>
      <div class="cz-tabs" role="tablist"><button role="tab" data-czt="c1" aria-selected="${target==='c1'}"><i style="background:${draft.c1}"></i>메인 색</button><button role="tab" data-czt="c2" aria-selected="${target==='c2'}"><i style="background:${draft.c2}"></i>보조 색</button></div>
      <div class="cz-color">
        <div class="cz-wheel"><canvas id="czWheel" width="220" height="220" aria-label="색상환"></canvas><span id="czKnob"></span></div>
        <div class="cz-cside">
          <label class="mono" for="czVal">밝기</label><input type="range" id="czVal" min="5" max="100" value="${Math.round(val*100)}">
          <label class="mono" for="czHex">HEX</label><input id="czHex" maxlength="7" value="${draft[target]}" spellcheck="false">
          <span class="mono">추천 색</span><div class="cz-recent">${PALETTE.map(c=>`<button data-czc="${c}" style="--c:${c}" aria-label="${c}"></button>`).join('')}</div>
        </div>
      </div></div>`;
  drawWheel(); markSw(); drawPreview();
  const w=document.querySelector('#czWheel'); let drag=false;
  w.addEventListener('pointerdown',e=>{drag=true;w.setPointerCapture(e.pointerId);pickAt(e)});
  w.addEventListener('pointermove',e=>{if(drag)pickAt(e)});
  w.addEventListener('pointerup',()=>{drag=false;refreshTabs()});
  document.querySelector('#czVal').addEventListener('input',e=>{val=e.target.value/100;const [h,s]=hex2hsv(draft[target]);draft[target]=hsv2hex(h,s,val);drawWheel();drawPreview();refreshTabs()});
  document.querySelector('#czHex').addEventListener('change',e=>{let v=e.target.value.trim();if(!v.startsWith('#'))v='#'+v;if(/^#[0-9a-fA-F]{6}$/.test(v)){draft[target]=v.toLowerCase();val=hex2hsv(v)[2]||.05;window.renderCustom()}else e.target.value=draft[target]});
};
const refreshTabs=()=>document.querySelectorAll('[data-czt]').forEach(b=>b.querySelector('i').style.background=draft[b.dataset.czt]);
function drawPreview(){
  const big=document.querySelector('#czBig'),dirs=document.querySelector('#czDirs'); if(!big) return;
  big.innerHTML=avatarSVG({...draft,dot:null},spin);
  dirs.innerHTML=[['프로필',''],['어두운 배경','dk'],['채팅 아이콘','sm'],['전투 마커','bt']].map(([l,c])=>`<figure class="${c}">${avatarSVG({...draft,dot:null},c==='bt'&&spin)}<figcaption>${l}</figcaption></figure>`).join('');
  document.querySelectorAll('.cz-st').forEach(b=>{const k=b.dataset.cz,i=+b.dataset.v;b.querySelector('svg').outerHTML=avatarSVG({...draft,dot:null,[k]:i})});
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.cz){ draft[b.dataset.cz]=+b.dataset.v; window.renderCustom(); return }
  if(b.dataset.czt){ target=b.dataset.czt; window.renderCustom(); return }
  if(b.dataset.czc){ draft[target]=b.dataset.czc; window.renderCustom(); return }
  if(b.id==='czWalk'){ spin=!spin; b.setAttribute('aria-pressed',spin); b.textContent=spin?'회전 멈춤':'회전 보기'; drawPreview(); return }
  if(b.id==='czRand'){ draft={...draft,shape:Math.floor(Math.random()*4),ring:Math.floor(Math.random()*3),c1:hsv2hex(Math.random()*360,.5+Math.random()*.5,.55+Math.random()*.4),c2:hsv2hex(Math.random()*360,Math.random()*.3,1)}; window.renderCustom(); return }
  if(b.id==='czReset'){ draft={...myLook}; window.renderCustom(); return }
  if(b.id==='czSave'){ myLook={...draft}; try{localStorage.setItem('hw-look3',JSON.stringify(myLook))}catch(err){} LOOKV++; document.querySelectorAll('.ph').forEach(p=>delete p.dataset.art); run();
    const t=document.querySelector('#toast'); if(t){t.textContent='캐릭터 엠블럼을 저장했습니다 — 파티·하우징·전투에 반영';t.classList.add('on');setTimeout(()=>t.classList.remove('on'),1900)} return }
});
if(document.querySelector('#custom.on')) window.renderCustom();
/* 캐릭터 엠블럼: 계정 저장용 */
window.HW_LOOK={get:()=>({...myLook}),set:v=>{ myLook={...DEFAULT_LOOK,...(v&&typeof v==='object'?v:{})}; draft={...myLook}; LOOKV++; document.querySelectorAll('.ph').forEach(p=>delete p.dataset.art); run() }};
}
