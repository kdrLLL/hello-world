/* =====================================================
   HELLO WORLD — 도트 캐릭터 (파츠를 조합해 64×92 픽셀로 그림 · 집과 결혼식에서 씀)
   · 둥근 얼굴 · 결이 있는 머리카락 · 반짝이는 눈 · 면마다 어울리는 색 테두리
   · HW_DOT.norm(look)              : 아는 파츠 · #rrggbb 색만 남김 (남이 보낸 데이터도 안전)
   · HW_DOT.draw(canvas,look,opt)   : opt = {pose:'stand|walk|sit|wave|sleep', f:프레임, flip:좌우, scale:배율}
   · HW_DOT.random() / url(look,{pose,flip,f}) : 무작위 조합 / 정지 그림 data URL
   · 파츠는 직업과 무관 — 누구나 같은 목록에서 골라 씀 · 파츠 이름은 예전 도트와 같아서 저장된 모습이 그대로 옮겨짐
===================================================== */
(function(){
'use strict';
const W=64,H=92,OY=12;
const PARTS={
  back:{n:'뒷머리',o:[['short','짧은 머리'],['bob','단발'],['long','긴 생머리'],['wave','웨이브'],['pony','포니테일'],['twin','양갈래'],['bun','똥머리'],['braid','땋은 머리'],['half','반묶음'],['low','낮은 양갈래'],['dbun','양 똥머리'],['hime','히메컷'],['wolf','울프컷'],['puff','뽀글머리'],['high','높은 포니테일'],['none','없음']]},
  side:{n:'옆머리',o:[['none','없음'],['short','짧게'],['long','길게'],['curl','꼬불'],['drill','돌돌 말린'],['wisp','잔머리']]},
  bang:{n:'앞머리',o:[['side','옆으로'],['mid','가운데'],['full','일자'],['part','가르마'],['spiky','삐죽'],['cover','한쪽 가림'],['up','올림'],['curl','곱슬'],['sidel','반대쪽 옆으로'],['coverl','반대쪽 가림'],['see','시스루'],['baby','짧은 앞머리'],['heart','하트 가르마'],['ant','더듬이'],['none','없음 (올백)']]},
  eye:{n:'눈',o:[['round','또렷'],['soft','순한'],['sharp','날카로운'],['sleepy','졸린'],['smile','웃는'],['big','큰 눈'],['cat','고양이 눈'],['closed','감은'],['dot','점 눈'],['droop','처진 눈'],['lash','속눈썹'],['star','별 눈'],['heart','하트 눈'],['wink','윙크'],['squint','꾹 감은'],['dull','무광 눈']]},
  brow:{n:'눈썹',o:[['none','없음'],['basic','기본'],['thick','두꺼운'],['angry','화난'],['sad','처진'],['short','동글'],['flat','일자'],['one','한쪽 올림']]},
  mouth:{n:'입',o:[['small','작게'],['smile','미소'],['open','활짝'],['flat','무표정'],['cat','고양이 입'],['fang','송곳니'],['pout','삐죽'],['grin','이 보이는 미소'],['tongue','메롱'],['oh','놀란 입'],['wavy','울먹'],['lip','입술']]},
  face:{n:'얼굴 꾸밈',o:[['none','없음'],['blush','홍조'],['freckle','주근깨'],['scar','흉터'],['tear','눈물점'],['band','반창고'],['heart','하트 스티커'],['star','별 스티커'],['mole','입가 점'],['tears','눈물'],['paint','얼굴 칠'],['whisker','고양이 수염'],['beard','수염'],['stache','콧수염']]},
  top:{n:'옷',o:[['tee','티셔츠'],['hoodie','후드티'],['knit','니트'],['cardigan','가디건'],['overall','멜빵'],['padding','패딩'],['dress','원피스'],['sailor','세일러'],['uniform','셔츠와 타이'],['pajama','잠옷'],['hanbok','한복'],['apron','앞치마'],['coat','코트'],['robe','로브'],['armor','갑옷'],['stripe','줄무늬 티'],['turtle','목폴라'],['tank','민소매'],['vest','조끼'],['jacket','가죽 재킷'],['track','트레이닝복'],['suit','턱시도'],['maid','메이드복'],['wed','웨딩드레스'],['yukata','유카타'],['poncho','판초'],['rain','우비'],['space','탐사복'],['saek','색동저고리']]},
  legs:{n:'하의',o:[['pants','바지'],['shorts','반바지'],['skirt','치마'],['tights','스타킹'],['wide','통바지'],['ripped','찢어진 청바지'],['knee','반바지와 긴 양말'],['puff','호박 바지'],['plaid','체크 치마'],['long','긴 치마']]},
  shoe:{n:'신발',o:[['basic','단화'],['boots','부츠'],['sneaker','운동화'],['slipper','털 슬리퍼'],['mary','메리제인'],['high','하이탑'],['rain','장화'],['sandal','샌들'],['kkot','꽃신']]},
  cape:{n:'망토 · 등',o:[['none','없음'],['cape','망토'],['short','짧은 망토'],['wing','작은 날개'],['bag','배낭'],['tail','꼬리'],['angel','큰 날개'],['bat','박쥐 날개'],['butter','나비 날개'],['fox','여우 꼬리'],['scarf','목도리'],['blade','등에 멘 검'],['tank','산소통']]},
  hat:{n:'머리 장식',o:[['none','없음'],['gat','갓'],['jok','족두리'],['cap','볼캡'],['beanie','비니'],['phones','헤드폰'],['bunny','토끼 귀'],['sprout','새싹'],['band','머리띠'],['star','별 핀'],['ribbon','리본'],['cat','고양이 귀'],['elf','뾰족 귀'],['witch','마녀 모자'],['beret','베레모'],['crown','왕관'],['flower','꽃'],['santa','산타 모자'],['helm','뿔 투구'],['halo','고리'],['fox','여우 귀'],['bear','곰 귀'],['dog','강아지 귀'],['devil','작은 뿔'],['deer','사슴뿔'],['bow','큰 리본'],['tiara','티아라'],['veil','면사포'],['laurel','월계관'],['straw','밀짚모자'],['chef','요리사 모자'],['top','실크해트'],['hard','안전모'],['mush','버섯 모자'],['frog','개구리 모자']]},
  glass:{n:'안경 · 마스크',o:[['none','없음'],['round','동그란'],['square','네모난'],['patch','안대'],['goggle','고글'],['sun','선글라스'],['half','반무테'],['mono','외알 안경'],['heart','하트 안경'],['mask','마스크']]},
  hand:{n:'손에 든 것',o:[['none','없음'],['cup','머그컵'],['book','책'],['flower','꽃다발'],['balloon','풍선'],['teddy','곰 인형'],['bread','빵'],['umbrella','우산'],['lantern','랜턴'],['rod','낚싯대'],['pick','곡괭이'],['harp','하프'],['bell','종'],['sword','검'],['staff','지팡이'],['shield','방패'],['candy','막대 사탕'],['ice','아이스크림'],['wand','요술봉'],['kitty','고양이'],['fish','물고기'],['gift','선물 상자'],['guitar','기타'],['broom','빗자루'],['flag','깃발']]}
};
const COLS={
  skin:{n:'피부',l:['#ffe9d8','#ffe0c8','#f7cda8','#e8b088','#c98c62','#a06a48','#7a4c34','#cfd8f0']},
  hair:{n:'머리 색',l:['#3b4a8c','#2a2a35','#6b4530','#a8552c','#e0a040','#f0dcae','#c9b6ee','#f0a0b8','#d0344f','#4f9f8a','#7ab8e0','#e8ecf4']},
  hairb:{n:'뒷머리 색',l:['#3b4a8c','#2a2a35','#6b4530','#a8552c','#e0a040','#f0dcae','#c9b6ee','#f0a0b8','#d0344f','#4f9f8a','#7ab8e0','#e8ecf4']},
  eyec:{n:'눈 색',l:['#3f7fe0','#8a4fd0','#3fa36a','#c8743a','#d0344f','#2a2a35','#e0b030','#4fc0c8','#5a4038']},
  c1:{n:'옷 색',l:['#2d3f8f','#5a3f9c','#2f6f8f','#2f7a4d','#c83a48','#e79a4c','#f4f1e6','#3a3a46','#f0a0b8','#8a5a3c']},
  c2:{n:'포인트 색',l:['#ffd84a','#9ff0ff','#ffffff','#4faa62','#d0344f','#f0a0b8','#2a2a35','#c9a2ff','#7ab8e0']},
  c3:{n:'하의 색',l:['#3a3550','#2d3f6a','#6a5a48','#8a97b0','#f4f1e6','#7a2f3a','#2f5a48','#1f2130']},
  c4:{n:'신발 색',l:['#7a4a2c','#2a2a35','#dfe6f2','#c83a48','#4a3a6a','#e0b030']},
  cc:{n:'망토 · 등 색',l:['#c83a48','#2d3f8f','#ffffff','#2f7a4d','#5a3f9c','#e0a040','#2a2a35']},
  hc:{n:'장식 색',l:['#4faa62','#d0344f','#ffd84a','#f0a0b8','#ffffff','#5a3f9c','#2a2a35','#7ab8e0']}
};
const DEF={back:'short',bang:'mid',eye:'round',mouth:'small',face:'blush',top:'tee',legs:'pants',cape:'none',hat:'none',glass:'none',hand:'none',side:'none',brow:'basic',shoe:'basic',hairb:'',
  skin:'#ffe0c8',hair:'#6b4530',eyec:'#5a4038',c1:'#f4f1e6',c2:'#7ab8e0',c3:'#2d3f6a',c4:'#7a4a2c',cc:'#c83a48',hc:'#4faa62'};
/* 꾸미기를 처음 열었을 때의 맨 캐릭터 */
const BLANK={...DEF,back:'none',bang:'none',eye:'dot',face:'none',legs:'shorts',c2:'#9ff0ff',c3:'#8a97b0'};
const HEX=/^#[0-9a-f]{6}$/i;
function norm(l){ const o={}; l=l&&typeof l==='object'?l:{}; for(const k in PARTS) o[k]=PARTS[k].o.some(x=>x[0]===l[k])?l[k]:DEF[k]; for(const k in COLS) o[k]=HEX.test(l[k])?l[k].toLowerCase():DEF[k]; return o }
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)), hex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,k)=>{ const x=rgb(a),y=rgb(b); return hex(x.map((v,i)=>v+(y[i]-v)*k)) }, dk=(c,k=.3)=>mix(c,'#2b1440',k), lt=(c,k=.3)=>mix(c,'#fff8e8',k);
const MH=114, MY=14, MASK=new Map(); let ctx=null;
function mask(d){ let m=MASK.get(d); if(m) return m; ctx=ctx||document.createElement('canvas').getContext('2d'); const p=new Path2D(d); let y0=-MY,y1=MH-MY-1,x0=0,x1=W-1;
  if(!/[a-z]/.test(d)){ const n=d.match(/-?[\d.]+/g).map(Number), X=n.filter((_,i)=>i%2===0), Y=n.filter((_,i)=>i%2); x0=Math.max(0,Math.floor(Math.min(...X))-1); x1=Math.min(W-1,Math.ceil(Math.max(...X))+1); y0=Math.max(-MY,Math.floor(Math.min(...Y))-1); y1=Math.min(MH-MY-1,Math.ceil(Math.max(...Y))+1) }
  m={b:new Uint8Array(W*MH),x0,x1,y0,y1}; for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) if(ctx.isPointInPath(p,x+.5,y+.5)) m.b[(y+MY)*W+x]=1; if(MASK.size>1500) MASK.clear(); MASK.set(d,m); return m }
const M=(m,x,y)=>x>=0&&x<W&&y>=-MY&&y<MH-MY&&m.b[(y+MY)*W+x]===1;
function raster(look,opt){
 const L=opt&&opt.raw?{...norm(look),...look}:norm(look), pose=(opt&&opt.pose)||'stand', f=((opt&&opt.f)|0)%8;
 const walk=pose==='walk', sleep=pose==='sleep', sit=pose==='sit'||sleep, wave=pose==='wave';
 const B=new Array(W*H).fill(null), step=walk?[0,2,2,0,0,-2,-2,0][f]:0, bob=walk?(step?-1:0):(f>2&&f<7?1:0), up0=OY+(sit?8:0), blink=sleep||(!walk&&f===7); let oy=up0+bob;
 const P=(x,y,c)=>{ x=Math.round(x); y=Math.round(y)+oy; if(x>=0&&x<W&&y>=0&&y<H) B[y*W+x]=c }, at=(x,y)=>{ y+=oy; return x>=0&&x<W&&y>=0&&y<H?B[y*W+x]:null };
 const R=(x,y,w,h,c)=>{ for(let j=0;j<h;j++) for(let i=0;i<w;i++) P(x+i,y+j,c) }, D=(l,c)=>l.forEach(q=>P(q[0],q[1],c));
 /* 면: 바탕 + 오른쪽 · 아래 그늘 + 1칸 색 테두리 */
 const S=(d,c,o={})=>{ const m=mask(d), ln=o.line||dk(c,.5), s1=o.sh||dk(c,.2); for(let y=m.y0;y<=m.y1;y++) for(let x=m.x0;x<=m.x1;x++) if(M(m,x,y)){ const e=!M(m,x-1,y)||!M(m,x+1,y)||!M(m,x,y-1)||!M(m,x,y+1); P(x,y,e?ln:o.shade!==0&&(!M(m,x+2,y)||!M(m,x+3,y)||!M(m,x,y+2))?s1:c) } return m };
 const T=(d,c,clip)=>{ const m=mask(d); for(let y=m.y0;y<=m.y1;y++) for(let x=m.x0;x<=m.x1;x++) if(M(m,x,y)&&(!clip||M(clip,x,y))) P(x,y,c) };
 const ln=(pts,c,clip)=>{ for(let i=1;i<pts.length;i++){ const [a,b]=pts[i-1],[u,v]=pts[i],n=Math.max(1,Math.abs(u-a),Math.abs(v-b)); for(let t=0;t<=n;t++){ const x=Math.round(a+(u-a)*t/n),y=Math.round(b+(v-b)*t/n); if(!clip||M(clip,x,y)) P(x,y,c) } } };
 const ball=(x,y,r,c,o)=>S(`M${x-r} ${y}a${r} ${r} 0 1 0 ${r*2} 0a${r} ${r} 0 1 0 ${-r*2} 0Z`,c,o);
 /* 좌우로 뒤집은 면 · 점 (절대 좌표만) */
 const V=d=>{ let i=0; return d.replace(/-?[\d.]+/g,n=>i++%2?n:String(64-n)) }, S2=(d,c,q)=>{ S(d,c,q); S(V(d),c,q) }, T2=(d,c)=>{ T(d,c); T(V(d),c) }, ln2=(p,c)=>{ ln(p,c); ln(p.map(q=>[63-q[0],q[1]]),c) };
 const heart=(x,y,c)=>{ [[0,0],[2,0]].forEach(q=>P(x+q[0]-1,y,c)); R(x-1,y+1,3,1,c); P(x,y+2,c) };

 const h=L.hair,k0=L.hairb||h,k1=dk(k0,.2),k2=dk(k0,.36),kl=lt(k0,.34),KO={line:dk(k0,.56),sh:k1},h1=dk(h,.2),h2=dk(h,.36),hl=lt(h,.34),hL=dk(h,.56),s=L.skin,s1=mix(s,'#d9586a',.22),sL=mix(dk(s,.38),'#a03a4a',.3),a=L.c1,b=L.c3,c2=L.c2,HO={line:hL,sh:h1}, bald=L.bang==='none'&&L.back==='none', OUT='#4a3038', POLE=['staff','umbrella','rod','pick','balloon','broom','flag'].includes(L.hand), it=L.hand, o=L.hc;

 /* ---- 등 ---- */
 if(L.cape==='cape')S('M24 45L41 45C47 55 50 66 50 72L45 70L40 73L33 71L26 73L20 70L15 72C15 64 18 54 24 45Z',L.cc);
 if(L.cape==='short')S('M23 44L42 44C46 50 48 55 48 60L41 58L33 60L24 58L17 60C17 54 19 49 23 44Z',L.cc);
 if(L.cape==='tail'){S('M40 60C48 64 54 60 52 53C51 49 54 46 57 47C60 48 60 53 58 57C55 66 46 69 39 65Z',L.cc);T('M54 46L60 46L60 51L55 51Z',lt(L.cc,.4),mask('M40 60C48 64 54 60 52 53C51 49 54 46 57 47C60 48 60 53 58 57C55 66 46 69 39 65Z'))}
 if(L.cape==='wing'){ const w=f>3?-1:0; [0,1].forEach(m=>{ const X=x=>m?64-x:x; S(`M${X(27)} ${50}L${X(18)} ${42+w}L${X(8)} ${39+w}L${X(3)} ${41+w}L${X(6)} ${46+w}L${X(4)} ${48+w}L${X(8)} ${52+w}L${X(8)} ${55+w}L${X(14)} ${57}L${X(26)} 57Z`,L.cc); ln([[X(8),46+w],[X(18),50]],dk(L.cc,.2)); ln([[X(10),51+w],[X(20),54]],dk(L.cc,.2)) }) }
 if(L.cape==='bag'){ S('M19 46C19 42 45 42 45 46L47 62L17 62Z',L.cc); S('M14 52L19 52L19 62L14 62Z',dk(L.cc,.1)); S('M50 52L45 52L45 62L50 62Z',dk(L.cc,.1)) }
 if(L.cape==='angel'){ const w=f>3?-1:0; S2(`M28 56L20 40L10 ${28+w}L4 ${27+w}L5 ${33+w}L1 ${34+w}L4 ${41+w}L1 ${43+w}L6 ${50+w}L4 ${53+w}L11 57L10 61L18 61L27 60Z`,L.cc); ln2([[7,33+w],[16,44]],dk(L.cc,.16)); ln2([[6,41+w],[17,50]],dk(L.cc,.16)); ln2([[8,50+w],[19,55]],dk(L.cc,.16)) }
 if(L.cape==='bat'){ const w=f>3?-1:0; S2(`M28 54L18 41L6 ${33+w}L7 ${40+w}L2 ${46+w}L6 ${48+w}L6 ${55+w}L12 53L15 59L20 55L26 59Z`,L.cc); ln2([[8,36+w],[19,46],[26,55]],lt(L.cc,.25)); ln2([[5,46+w],[18,47]],lt(L.cc,.25)) }
 if(L.cape==='butter'){ const w=f>3?1:0; S2(`M28 52L${20+w} 38C${14+w} 30 ${3+w} 28 ${3+w} 36C${3+w} 44 12 51 28 55Z`,L.cc); S2(`M28 53C16 53 ${7+w} 57 ${8+w} 64C${10+w} 71 21 68 28 58Z`,lt(L.cc,.25)); T2(`M${15+w} 42C${11+w} 36 ${7+w} 34 ${7+w} 38C${8+w} 42 12 45 18 47Z`,c2); T2(`M${12+w} 62C${14+w} 59 17 59 20 59C18 62 14 65 ${12+w} 62Z`,c2) }
 if(L.cape==='fox'){ const q='M38 62C46 66 50 60 48 52C46 42 54 36 61 40C64 48 62 60 55 66C49 71 41 70 37 66Z'; S(q,L.cc); T('M51 42C54 37 59 37 62 42C62 46 60 48 58 46L56 49L54 46L51 48Z','#fff8ee',mask(q)); ln([[51,62],[56,55]],dk(L.cc,.2)) }
 if(L.cape==='blade'){ S('M8 34L12 30L52 70L49 73Z','#e4ebf5',{line:'#7c88a4'}); S('M11 43L21 33L23 35L13 45Z','#ffd055'); S('M5 31L9 27L15 33L11 37Z','#7a4632'); ball(6.5,28.5,2.4,L.cc) }
 if(L.cape==='tank'){ S('M17 40C17 35 27 35 27 40L27 62L17 62Z',L.cc); S('M47 40C47 35 37 35 37 40L37 62L47 62Z',L.cc); S('M13 50L51 50L51 54L13 54Z','#8b97b0'); R(19,40,2,7,lt(L.cc,.5)); R(39,40,2,7,lt(L.cc,.5)) }
 if(L.hat==='veil') S('M12 14C2 30 4 56 6 66C16 71 48 71 58 66C60 56 62 30 52 14Z','#fffdf8',{line:'#cfc3d4',sh:'#ece4f0'});
 if(it==='broom'){ S('M8 22L11 22L11 66L8 66Z','#9a6442'); S('M6 64L13 64L18 79L2 79Z','#e8bc62'); R(6,65,8,2,o); ln([[7,68],[5,77]],'#c08a3a'); ln([[10,68],[10,77]],'#c08a3a'); ln([[12,68],[14,77]],'#c08a3a') }
 if(it==='flag'){ S('M4 -8L7 -8L10 78L7 78Z','#9a6442'); S('M7 -10C13 -13 18 -7 26 -10L24 3C18 6 13 0 7 3Z',o); T('M15 -8L17 -5L20 -5L18 -3L19 0L16 -2L13 -1L14 -4L12 -6L15 -6Z',c2); ball(5.5,-9,2,'#ffd055') }
 if(it==='umbrella'){ S('M0 6C1 -6 8 -12 15 -12C22 -12 29 -6 30 6L25 3L20 6L15 3L10 6L5 3Z',o); ln([[15,-11],[10,2]],dk(o,.25)); ln([[15,-11],[20,2]],dk(o,.25)); ln([[14,3],[9,52]],OUT) }
 if(it==='balloon'){ ln([[9,54],[7,34],[9,20]],'#cfc6d8'); S('M1 5C1 -4 5 -9 10 -9C15 -9 19 -4 19 5C18 12 14 17 10 18C6 17 2 12 1 5Z',o); R(5,-5,2,4,'#ffffff'); R(9,18,3,2,dk(o,.3)) }
 /* ---- 뒷머리 ---- */
 const BK={short:'M13 28C12 11 52 11 51 28C51 34 50 39 46 42L18 42C14 39 13 34 13 28Z',bob:'M12 28C10 8 54 8 52 28C54 36 55 42 53 46C49 49 45 48 42 46L22 46C19 48 15 49 11 46C9 42 10 36 12 28Z',
  long:'M12 28C10 8 54 8 52 28C54 42 56 54 55 64C52 66 50 64 49 61C48 65 45 66 42 64L22 64C19 66 16 65 15 61C14 64 12 66 9 64C8 54 10 42 12 28Z',
  wave:'M12 28C10 8 54 8 52 28C57 34 53 39 56 44C60 50 54 53 57 59C55 64 49 64 46 61L18 61C15 64 9 64 7 59C10 53 4 50 8 44C11 39 7 34 12 28Z'};
 BK.hime=BK.long; BK.wolf='M12 28C10 8 54 8 52 28C53 34 53 38 56 42L52 42L54 48L48 46L48 52L43 48L21 48L16 52L16 46L10 48L12 42L8 42C11 38 11 34 12 28Z'; BK.half='M12 28C10 8 54 8 52 28C54 38 55 48 53 56C50 58 47 57 45 55L19 55C17 57 14 58 11 56C9 48 10 38 12 28Z';
 if(L.back==='puff'){ [[14,14],[50,14],[9,24],[55,24],[10,35],[54,35],[22,6],[42,6],[32,3],[16,43],[48,43]].forEach(([x,y])=>ball(x,y,8,k1,{line:dk(k0,.56),sh:k2})); S('M14 12L50 12L54 38L46 46L18 46L10 38Z',k1,{line:k1,shade:0}) }
 else if(L.back!=='none')S(BK[L.back]||BK.short,k1,{line:dk(k0,.56),sh:k2});
 if(L.back==='long')[[17,44,16,60],[24,46,23,62],[40,46,41,62],[47,44,48,60]].forEach(q=>ln([[q[0],q[1]],[q[2],q[3]]],k2));
 if(L.back==='bun'){S('M23 8C20 0 26 -6 32 -6C39 -6 44 0 41 8Z',k0,KO);ln([[26,-2],[30,-4]],kl);ln([[27,-3],[31,-4]],kl);ln([[33,5],[37,0]],k1);ln([[28,5],[30,1]],k1);S('M23 5L41 5L41 8L23 8Z',L.hc,{shade:0})}
 if(L.back==='twin'){S('M14 20C5 17 2 28 5 37C6 43 3 48 1 51C8 52 13 45 13 37C13 31 14 28 17 26Z',k0,KO);S('M50 20C59 17 62 28 59 37C58 43 61 48 63 51C56 52 51 45 51 37C51 31 50 28 47 26Z',k0,KO);ln([[8,24],[7,33],[8,40]],k1);ln([[56,24],[57,33],[56,40]],k1)}
 if(L.back==='pony')S('M46 14C56 11 61 21 59 33C58 41 60 46 63 49C55 50 50 43 51 34C52 27 50 23 45 21Z',k0,KO);
 if(L.back==='hime')[[17,44,16,60],[24,46,23,62],[40,46,41,62],[47,44,48,60]].forEach(q=>ln([[q[0],q[1]],[q[2],q[3]]],k2));
 if(L.back==='half'){ [[17,42,16,52],[47,42,48,52]].forEach(q=>ln([[q[0],q[1]],[q[2],q[3]]],k2)); S('M32 6C24 -4 16 0 18 6C20 11 27 9 32 7C37 9 44 11 46 6C48 0 40 -4 32 6Z',L.hc); S('M29 3L35 3L35 9L29 9Z',lt(L.hc,.2)) }
 if(L.back==='low'){ S2('M17 38C10 38 7 46 9 53C10 58 8 62 6 65C13 66 18 60 18 53C18 48 19 44 21 42Z',k0,KO); ln2([[12,46],[13,56]],k1) }
 if(L.back==='dbun'){ [14,50].forEach(x=>{ ball(x,6,7.4,k0,KO); ln([[x-3,3],[x,1]],kl); ln([[x-2,9],[x+3,6]],k1); ln([[x,11],[x+4,8]],k1) }); S2('M15 10L22 6L24 10L17 14Z',L.hc,{shade:0}) }
 if(L.back==='high'){ S('M36 4C38 -9 56 -10 60 4C64 18 56 26 60 40C50 38 47 26 49 14C49 8 44 6 40 9Z',k0,KO); ln([[48,-3],[54,6],[54,20]],k1); ln([[44,-2],[49,-4]],kl); S('M35 1L42 3L40 10L33 8Z',L.hc,{shade:0}) }
 if(L.top==='hoodie')S('M20 47C19 41 45 41 44 47C44 51 20 51 20 47Z',dk(a,.18));

 /* ---- 다리 ---- */
 const SK=['skirt','plaid','long'].includes(L.legs), SH=['shorts','knee','puff'].includes(L.legs), DR=['dress','maid','wed','yukata'].includes(L.top), skirt=SK||DR,leg=SH||skirt&&L.legs!=='tights'?s:b;
 const legO={line:leg===s?sL:0,sh:leg===s?s1:0}, longTop=DR||['robe','hanbok'].includes(L.top)||SK;
 const shoe=(x,y)=>{ const c=L.c4; if(L.shoe==='boots'){ S(`M${x-1} ${y-7}L${x+7} ${y-7}L${x+7} ${y+5}L${x-2} ${y+5}C${x-3} ${y+2} ${x-2} ${y} ${x-1} ${y-1}Z`,c); R(x,y-6,6,2,c2); R(x,y+1,3,1,lt(c,.35)); return }
  if(L.shoe==='rain'){ S(`M${x-1} ${y-9}L${x+7} ${y-9}L${x+7} ${y+5}L${x-2} ${y+5}C${x-3} ${y+2} ${x-2} ${y} ${x-1} ${y-1}Z`,c); R(x,y-8,6,1,lt(c,.35)); R(x,y-5,1,5,lt(c,.6)); R(x-1,y+4,8,1,dk(c,.35)); return }
  if(L.shoe==='high'){ S(`M${x-1} ${y-5}L${x+7} ${y-5}L${x+7} ${y+5}L${x-2} ${y+5}C${x-3} ${y+2} ${x-2} ${y} ${x-1} ${y-1}Z`,c); R(x-1,y+3,8,2,'#fffaf0'); [y-3,y-1,y+1].forEach(j=>R(x+1,j,3,1,'#fffaf0')); P(x+5,y-2,c2); return }
  if(L.shoe==='kkot'){ R(x+1,y-3,4,4,'#fffaf0'); S(`M${x-2} ${y+1}L${x+6} ${y+1}L${x+8} ${y-1}L${x+7} ${y+5}L${x-2} ${y+5}C${x-4} ${y+3} ${x-4} ${y+2} ${x-2} ${y+1}Z`,c); R(x-1,y+4,8,1,'#fffaf0'); P(x+2,y+2,c2); P(x+1,y+3,c2); P(x+3,y+3,c2); P(x+2,y+3,'#ffd55e'); return }
  if(L.shoe==='sandal'){ S(`M${x-1} ${y-1}L${x+6} ${y-1}L${x+6} ${y+4}L${x-2} ${y+4}Z`,s,{line:sL,sh:s1}); R(x-2,y+3,9,2,c); R(x-1,y,8,1,c); R(x+2,y,2,3,c); return }
  S(`M${x-1} ${y}C${x-1} ${y-3} ${x+7} ${y-3} ${x+7} ${y+1}L${x+7} ${y+5}L${x-2} ${y+5}C${x-3} ${y+2} ${x-2} ${y} ${x-1} ${y}Z`,c); if(L.shoe==='sneaker'){ R(x-1,y+3,8,1,'#fffaf0'); ln([[x+1,y],[x+3,y+2]],c2); ln([[x+3,y],[x+5,y+2]],c2) } else if(L.shoe==='mary'){ R(x,y-3,6,2,'#fffaf0'); R(x,y-1,6,1,s); R(x-1,y,8,1,c); P(x+3,y,c2); R(x,y+2,2,1,lt(c,.5)) } else if(L.shoe==='slipper'){ [[x-1,y-1],[x+2,y-2],[x+5,y-1]].forEach(q=>R(q[0],q[1],3,2,'#fff6ea')); R(x-1,y,8,1,'#eadccf') } else R(x,y,3,1,lt(c,.35)) };
 const legs=()=>{ oy=OY; [[25,step],[33,-step]].forEach(([x,u])=>{ const k=u>0?u:0; S(`M${x} 57L${x+6} 57L${x+6} ${73-k}L${x} ${73-k}Z`,leg,legO); if(leg===s&&!['boots','sandal','rain'].includes(L.shoe)&&L.legs!=='knee') R(x+1,68-k,4,2,'#fffaf0');
   if(L.legs==='knee'){ S(`M${x} 64L${x+6} 64L${x+6} ${73-k}L${x} ${73-k}Z`,'#f6f0ea',{line:'#a898a8',sh:'#ded4de'}); R(x+1,65,4,1,b) }
   if(L.legs==='wide') S(`M${x-1} 57L${x+7} 57L${x+8} ${72-k}L${x-2} ${72-k}Z`,b); if(L.legs==='ripped'){ R(x+1,63,3,2,s); R(x+1,64,2,1,s1); R(x+2,67,3,1,lt(b,.45)); R(x+1,60,1,2,lt(b,.3)) }
   shoe(x,71-k); if(L.legs==='wide') R(x-1,71-k,8,1,dk(b,.2)) }); if(L.legs==='knee') S('M24 57L40 57L41 63L33 63L32 61L31 63L23 63Z',b); if(L.legs==='puff'){ S('M24 57L32 57L32 65C28 69 20 67 21 61Z',b); S('M40 57L32 57L32 65C36 69 44 67 43 61Z',b); [[24,59,24,65],[28,59,28,66],[36,59,36,66],[40,59,40,65]].forEach(q=>ln([[q[0],q[1]],[q[2],q[3]]],lt(b,.3))) } if(L.legs==='shorts') S('M24 57L40 57L41 65L33 65L32 62L31 65L23 65Z',b); oy=up0+bob };
 const sitLegs=()=>{ [[23,0],[33,1]].forEach(([x])=>{ if(!longTop) S(`M${x} 56L${x+8} 56L${x+8} 66L${x} 66Z`,SH?b:leg,SH?{}:legO); if(SH&&!longTop) R(x+1,63,6,2,s); shoe(x+1,64) }) };
 if(!sit) legs();

 /* ---- 몸 ---- */
 const wideS=['robe','hanbok','yukata','saek'].includes(L.top), shortS=['tee','apron','overall','stripe','tank','maid','wed'].includes(L.top);
 /* 색동: 어깨에서 소매 끝까지 색 띠 */
 const saek=(m,sx)=>{ const SQ=['#d8404a','#ffd24a','#3f9a5c','#fffaf0','#3a6fd0','#e88aa8']; for(let y=m.y0;y<=m.y1;y++) for(let x=m.x0;x<=m.x1;x++) if(M(m,x-1,y)&&M(m,x+1,y)&&M(m,x,y-1)&&M(m,x,y+1)){ const k=Math.hypot(x-sx,y-46); if(k>3) P(x,y,SQ[Math.floor((k-3)/2.6)%6]) } };
 const arm=(r,c)=>{ const X=x=>r?64-x:x, q=walk?(r?-step:step)/2:0, H=(x,y)=>S(`M${X(x)} ${y}L${X(x+5)} ${y}L${X(x+5)} ${y+5}L${X(x)} ${y+5}Z`,s,{line:sL,sh:s1});
  if(r&&wave){ const w=f%4>1?1:0; S(`M39 46L44 45L55 ${36-w}L57 ${41-w}L43 53Z`,shortS?s:c,shortS?{line:sL,sh:s1}:{}); if(L.top==='saek') saek(mask(`M39 46L44 45L55 ${36-w}L57 ${41-w}L43 53Z`),38); if(shortS) S('M39 45L46 44L48 49L41 53Z',c); S(`M54 ${33-w}L60 ${33-w}L60 ${39-w}L54 ${39-w}Z`,s,{line:sL,sh:s1}); return }
  if(!r&&POLE){ S('M25 45L20 47L9 53L12 58L25 53Z',shortS?s:c,shortS?{line:sL,sh:s1}:{}); if(L.top==='saek') saek(mask('M25 45L20 47L9 53L12 58L25 53Z'),26); if(shortS) S('M26 45L20 46L16 49L19 54L26 52Z',c); H(6,52); return }
  if(shortS){ S(`M${X(25)} 46L${X(21)} 48L${X(18)} ${56+q}L${X(22)} ${58+q}L${X(27)} 52Z`,s,{line:sL,sh:s1}); S(`M${X(26)} 45L${X(21)} 46L${X(18)} 51L${X(24)} 54L${X(27)} 51Z`,c) }
  else if(wideS) S(`M${X(26)} 45L${X(21)} 47L${X(13)} ${57+q}L${X(22)} ${62+q}L${X(27)} 53Z`,c); else S(`M${X(25)} 45L${X(21)} 48L${X(17)} ${56+q}L${X(22)} ${59+q}L${X(27)} 52Z`,c);
  if(L.top==='saek'){ const m=mask(`M${X(26)} 45L${X(21)} 47L${X(13)} ${57+q}L${X(22)} ${62+q}L${X(27)} 53Z`); saek(m,X(26)) }
  if(wideS) ln([[X(14),57+q],[X(21),61+q]],L.top==='saek'?'#fffaf0':c2); H(17,55+q) };
 const body=(d,c)=>S(d,c);
 const base='M25 44L39 44L42 47L41 60L23 60L22 47Z';
 S('M29 40L35 40L35 46L29 46Z',s1,{line:sL,shade:0});
 const sleeve={vest:'#fffaf0',space:'#e9eef6',tank:s}[L.top]||(L.top==='armor'?'#cfd8e6':L.top==='apron'?'#fff8ec':L.top==='overall'?c2:a);arm(0,sleeve);arm(1,sleeve);
 if(L.top==='track'&&!POLE&&!wave) ln2([[21,49],[18,56]],c2);
 /* 치마: 웃옷이 덮는 옷은 먼저, 넣어 입는 옷은 나중에 */
 const skirts=()=>{ if(!SK||DR||['robe','hanbok'].includes(L.top)) return;
  if(L.legs==='long'){ const q='M23 57L41 57L47 71C42 74 22 74 17 71Z'; S(q,b); [[28,60,24,71],[32,60,32,72],[36,60,40,71]].forEach(e=>ln([[e[0],e[1]],[e[2],e[3]]],dk(b,.25))); return }
  const q='M23 57L41 57L46 67L40 66L36 68L32 66L28 68L24 66L18 67Z', m=S(q,b); if(L.legs==='plaid'){ const e=lt(b,.4), g=dk(b,.3); ln([[17,61],[47,61]],e,m); ln([[17,64],[47,64]],g,m); [[27,58,23,67],[32,58,32,67],[36,58,40,67]].forEach(z=>ln([[z[0],z[1]],[z[2],z[3]]],e,m)) } else [27,32,37].forEach((x,i)=>ln([[28+i*4,60],[x,66]],dk(b,.25))) };
 const TUCK=['tee','knit','pajama','hoodie','uniform','sailor','stripe','turtle','tank','vest','track'].includes(L.top); if(!TUCK) skirts();
 if(L.top==='dress'){body('M26 44L38 44L41 47L40 54L48 68C40 71 24 71 16 68L24 54L23 47Z',a);ln([[27,57],[23,68]],dk(a,.25));ln([[37,57],[41,68]],dk(a,.25));ln([[32,58],[32,69]],dk(a,.25));R(24,53,16,2,c2);for(let x=18;x<47;x++)if(at(x,66))P(x,66,c2);S('M27 43L32 48L37 43L39 47L33 50L31 50L25 47Z','#fff8ec')}
 else if(L.top==='hanbok'){S('M23 53L41 53C46 58 48 64 48 70C40 73 24 73 16 70C16 64 18 58 23 53Z',b);[22,27,32,37,42].forEach((x,i)=>ln([[28+i*2,57],[x,70]],dk(b,.24)));body('M25 44L39 44L42 47L41 55L23 55L22 47Z',a);ln([[28,44],[33,50],[33,54]],'#ffffff');ln([[36,44],[31,50]],c2);ln([[36,45],[32,50]],c2);S('M32 50L35 50L36 63L33 63Z',c2,{shade:0});S('M29 50L32 50L30 60L28 59Z',c2,{shade:0})}
 else if(L.top==='saek'){ body('M25 44L39 44L42 47L41 58L23 58L22 47Z',a); S('M28 42L36 42L38 45L31 52L29 50L33 46L31 45L27 47Z','#fffaf0',{shade:0,line:'#cfc0b0'}); ln([[31,52],[28,60]],c2); ln([[32,52],[29,60]],c2); ln([[33,51],[35,64]],c2); ln([[34,51],[36,64]],dk(c2,.2)); S('M29 50L34 49L35 53L30 54Z',c2,{shade:0}); R(23,57,18,1,dk(a,.3)) }
 else if(L.top==='coat'){body('M25 44L39 44L42 47L41 56L45 68L35 68L32 62L29 68L19 68L23 56L22 47Z',a);S('M28 43L36 43L32 52Z',c2,{shade:0});S('M27 43L22 47L26 50L31 55Z',lt(a,.25),{shade:0});S('M37 43L42 47L38 50L33 55Z',lt(a,.25),{shade:0});R(23,56,18,2,dk(a,.65));R(31,55,3,4,c2);P(32,57,dk(a,.65));P(36,61,c2);P(37,64,c2)}
 else if(L.top==='padding'){body('M24 43L40 43L43 47L43 58L41 61L23 61L21 58L21 47Z',a);[49,54,58].forEach(y=>{for(let x=22;x<42;x++)if(at(x,y))P(x,y,dk(a,.3))});[46,51].forEach(y=>R(24,y,4,1,lt(a,.35)));R(32,44,1,16,c2);S('M26 41L38 41L40 45L24 45Z',lt(a,.2))}
 else if(L.top==='armor'){body(base,'#cfd8e6');ln([[32,46],[32,54]],'#8b97b0');R(26,46,3,1,'#ffffff');S('M28 55L36 55L38 66L32 69L26 66Z',a);S('M32 58L34 60L32 63L30 60Z',c2,{shade:0});S('M20 44L27 43L27 49L19 50Z','#e6ecf5');S('M44 44L37 43L37 49L45 50Z','#e6ecf5');R(23,54,18,2,dk(a,.6))}
 else if(L.top==='robe'){ body('M25 44L39 44L42 47L41 55L48 71C40 74 24 74 16 71L23 55L22 47Z',a); S('M29 44L35 44L37 73L27 73Z',lt(a,.22),{shade:0}); ln([[28,45],[26,72]],c2); ln([[36,45],[38,72]],c2); R(23,55,18,3,c2); for(let x=17;x<48;x++) if(at(x,69)) P(x,69,c2); S('M26 42L22 47L29 51L32 48L35 51L42 47L38 42L32 46Z',c2,{shade:0}) }
 else if(L.top==='apron'){ body(base,'#fff8ec'); S('M26 48L38 48L40 56L45 68C38 70 26 70 19 68L24 56Z',a); R(23,56,18,2,c2); S('M27 60L37 60L36 66L28 66Z',dk(a,.14)); ln([[27,48],[28,44]],a); ln([[37,48],[36,44]],a) }
 else if(L.top==='overall'){ body(base,c2); S('M26 49L38 49L42 61L22 61Z',a); ln([[27,49],[26,44]],a); ln([[28,49],[27,44]],a); ln([[37,49],[38,44]],a); ln([[36,49],[37,44]],a); R(29,52,6,4,dk(a,.16)); P(27,50,'#ffd55e'); P(37,50,'#ffd55e') }
 else if(L.top==='cardigan'){ body(base,'#fff8ec'); S('M27 43L22 47L23 61L30 61L29 50Z',a); S('M37 43L42 47L41 61L34 61L35 50Z',a); D([[35,53],[35,56],[35,59]],c2) }
 else if(L.top==='stripe'){ const m=body(base,a); S('M29 43L35 43L32 46Z',s1,{line:s1,shade:0}); [48,49,52,53,56,57].forEach(y=>{ for(let x=23;x<42;x++) if(M(m,x,y)&&M(m,x+1,y)&&M(m,x-1,y)) P(x,y,c2) }) }
 else if(L.top==='turtle'){ body(base,a); S('M27 39L37 39L38 45L26 45Z',lt(a,.18)); [29,32,35].forEach(x=>ln([[x,41],[x,43]],dk(a,.12))); [27,32,37].forEach(x=>ln([[x,48],[x,57]],dk(a,.14))); R(24,57,16,2,dk(a,.18)) }
 else if(L.top==='tank'){ S('M25 44L39 44L42 47L41 52L23 52L22 47Z',s,{line:sL,shade:0}); S('M25 43L29 43L30 47L34 47L35 43L39 43L41 60L23 60Z',a); R(24,54,16,2,c2) }
 else if(L.top==='vest'){ body(base,'#fffaf0'); S('M25 44L32 52L39 44L42 48L41 61L33 61L32 59L31 61L23 61L22 48Z',a); D([[32,54],[32,57]],c2); S('M28 43L32 45L36 43L36 48L32 46L28 48Z',c2,{shade:0}) }
 else if(L.top==='jacket'){ body(base,c2); S('M26 43L22 47L22 59L30 59L30 49Z',a); S('M38 43L42 47L42 59L34 59L34 49Z',a); S('M27 42L22 46L27 51L30 48Z',lt(a,.24),{shade:0}); S('M37 42L42 46L37 51L34 48Z',lt(a,.24),{shade:0}); ln([[30,51],[30,58]],'#dfe6f2'); D([[25,54],[26,54],[38,54],[39,54]],'#dfe6f2') }
 else if(L.top==='track'){ body(base,a); S('M27 40L37 40L39 45L25 45Z',lt(a,.18)); ln([[32,42],[32,59]],'#fffaf0'); ln2([[25,47],[24,59]],c2); R(23,58,18,2,dk(a,.25)) }
 else if(L.top==='suit'){ body('M25 44L39 44L42 47L41 58L44 65L36 64L32 58L28 64L20 65L23 58L22 47Z',a); S('M28 43L36 43L33 55L31 55Z','#ffffff',{shade:0}); S2('M27 43L24 47L31 56L30 49Z',dk(a,.25),{shade:0}); S('M28 43L32 45L36 43L36 48L32 46L28 48Z',c2,{shade:0}); P(32,52,OUT); P(32,57,c2); R(37,49,2,2,c2) }
 else if(L.top==='maid'){ body('M26 44L38 44L41 47L40 54L48 68C40 71 24 71 16 68L24 54L23 47Z',a); S('M27 47L37 47L38 54L43 66C37 69 27 69 21 66L26 54Z','#fffaf0',{line:'#b8a8b8',sh:'#e8dfe8'}); R(24,54,16,2,a); [22,26,30,34,38,41].forEach(x=>P(x,68,'#fffaf0')); S('M27 42L32 45L37 42L38 46L32 48L26 46Z','#fffaf0',{line:'#b8a8b8',shade:0}); S('M29 45L35 49L35 45L29 49Z',c2,{shade:0}) }
 else if(L.top==='wed'){ S('M25 44L39 44L42 47L41 50L23 50L22 47Z',s,{line:sL,shade:0}); const q='M24 47L28 46L32 48L36 46L40 47L39 55C47 58 52 66 54 73C44 77 20 77 10 73C12 66 17 58 25 55Z', m=S(q,a); [[27,59,19,73],[32,59,32,74],[37,59,45,73]].forEach(e=>ln([[e[0],e[1]],[e[2],e[3]]],dk(a,.13),m)); for(let x=12;x<53;x++) if(M(m,x,71)) P(x,70+(x%4>1?1:0),c2); R(25,55,14,2,c2); S('M32 56L27 53L27 59Z',c2,{shade:0}); S('M32 56L37 53L37 59Z',c2,{shade:0}); D([[28,50],[32,51],[36,50],[23,64],[29,66],[36,65],[41,67]],'#ffffff') }
 else if(L.top==='yukata'){ const m=body('M25 44L39 44L42 47L41 57L43 71L21 71L23 57L22 47Z',a); ln([[34,58],[31,70]],dk(a,.3)); ln([[28,43],[34,52]],'#ffffff'); ln([[37,43],[30,52]],c2); ln([[36,43],[29,52]],c2); S('M23 52L41 52L41 59L23 59Z',c2); R(24,55,16,1,dk(c2,.3)); [[25,63],[28,68],[38,62],[36,67],[26,48],[39,48]].forEach(z=>{ if(M(m,z[0],z[1])){ P(z[0],z[1],lt(a,.6)); P(z[0]+1,z[1],lt(a,.6)); P(z[0],z[1]+1,lt(a,.6)) } }) }
 else if(L.top==='poncho'){ body(base,dk(a,.3)); const m=S('M26 43L38 43L46 51L49 60L41 60L32 65L23 60L15 60L18 51Z',a); for(let x=15;x<50;x++){ const y=55+Math.abs(x-32)*-.12, z=Math.round(y+Math.abs(x%6-3)*.8); if(M(m,x,z)) P(x,z,c2); if(M(m,x,z+3)) P(x,z+3,lt(a,.4)) } S('M26 41L38 41L40 45L32 47L24 45Z',lt(a,.2)); [18,22,27,32,37,42,46].forEach(x=>{ for(let y=66;y>55;y--) if(M(m,x,y)){ P(x,y+1,c2); break } }) }
 else if(L.top==='rain'){ body('M25 44L39 44L42 47L42 56L45 67C38 69 26 69 19 67L22 56L22 47Z',a); S('M22 45C25 40 39 40 42 45L37 50L32 47L27 50Z',lt(a,.25)); ln([[32,49],[32,67]],dk(a,.25)); [52,57,62].forEach(y=>R(30,y,4,1,c2)); S('M23 59L29 59L29 64L22 64Z',dk(a,.12)); S('M41 59L35 59L35 64L42 64Z',dk(a,.12)) }
 else if(L.top==='space'){ body(base,'#e9eef6'); S('M25 41L39 41L41 46L23 46Z',a); S('M27 48L37 48L37 55L27 55Z','#5a6684'); R(29,50,3,2,c2); P(34,50,'#ff7a7a'); P(34,52,'#8fe39a'); R(29,53,6,1,'#cfd8e6'); R(23,57,18,2,a); R(31,57,2,2,c2) }
 else {body(base,a);if(L.top==='tee'){ S('M29 43L35 43L32 46Z',s1,{line:s1,shade:0}); for(let x=23;x<42;x++) for(let y=51;y<54;y++) if(at(x,y)===a||at(x,y)===dk(a,.2)) P(x,y,c2) }
  if(L.top==='knit'){ S('M26 40L38 40L40 45L24 45Z',lt(a,.2)); for(let x=23;x<42;x++){ const y=51+Math.abs((x%4)-2); if(at(x,y)) P(x,y,c2); if(at(x,y+3)) P(x,y+3,lt(a,.35)) } R(23,58,18,1,dk(a,.2)) }
  if(L.top==='pajama'){ S('M26 43L22 47L28 50L32 47L36 50L42 47L38 43L32 47Z',lt(a,.3),{shade:0}); ln([[32,49],[32,59]],dk(a,.25)); D([[25,53],[29,57],[27,49],[36,52],[39,56],[35,58]],c2); D([[33,51],[33,55]],'#ffffff') }
  if(L.top==='hoodie'){S('M23 45C26 41 31 44 32 48C33 44 38 41 41 45L36 50L32 48L28 50Z',lt(a,.18));ln([[30,50],[30,53]],c2);ln([[34,50],[34,53]],c2);S('M26 54L38 54L40 59L24 59Z',dk(a,.12))}
  if(L.top==='uniform'){S('M28 43L36 43L32 50Z','#ffffff',{shade:0});S('M31 47L34 47L35 56L32 58L30 56Z',c2,{shade:0});S('M27 43L23 47L28 49L31 47Z',lt(a,.2),{shade:0});S('M37 43L41 47L36 49L33 47Z',lt(a,.2),{shade:0})}
  if(L.top==='sailor'){S('M26 43L22 47L25 51L30 51L32 48L34 51L39 51L42 47L38 43L32 48Z',c2,{shade:0});S('M32 49L27 52L30 54L32 51L34 54L37 52Z','#e0485a',{shade:0})}
  if(TUCK) skirts() }
 if(sit) sitLegs();
 if(L.cape==='tank'){ ln2([[25,45],[25,56]],'#5a6684'); ln2([[26,45],[26,56]],'#8b97b0') } if(L.cape==='blade'){ ln([[24,46],[40,58]],dk(L.cc,.1)); ln([[24,47],[39,58]],dk(L.cc,.35)) }
 if(L.cape==='scarf'){ S('M36 46L43 45L46 62L39 63Z',L.cc); R(41,58,4,1,c2); R(41,55,3,1,c2); [40,42,44].forEach(x=>R(x,63,1,2,dk(L.cc,.2))); S('M22 41C28 46 36 46 42 41L44 46C38 52 26 52 20 46Z',L.cc); ln([[25,47],[30,49]],dk(L.cc,.2)) }
 if(L.cape==='bag'){ ln([[25,45],[25,56]],L.cc); ln([[26,45],[26,56]],dk(L.cc,.3)); ln([[39,45],[39,56]],L.cc); ln([[38,45],[38,56]],dk(L.cc,.3)) }
 if(L.cape==='cape'||L.cape==='short'){S('M25 42L39 42L44 48L36 50L32 48L28 50L20 48Z',L.cc);S('M32 46L34 48L32 51L30 48Z','#ffd55e',{shade:0})}

 /* ---- 얼굴 ---- */
 const F='M15 25C15 13 49 13 49 25C50 33 47 38 42 41C38 44 26 44 22 41C17 38 14 33 15 25Z';
 if(L.hat==='elf'){ S('M17 27L3 22L8 32L17 36Z',s,{line:sL,sh:s1}); S('M47 27L61 22L56 32L47 36Z',s,{line:sL,sh:s1}) } else { S('M13 28L17 28L17 35L14 34C12 32 12 30 13 28Z',s,{line:sL,sh:s1});S('M51 28L47 28L47 35L50 34C52 32 52 30 51 28Z',s,{line:sL,sh:s1}); }
 const fm=S(bald?'M14 25C13 3 51 3 50 25C51 33 47 38 42 41C38 44 26 44 22 41C17 38 13 33 14 25Z':F,s,{line:sL,shade:0}); if(bald) ln([[22,10],[28,7]],lt(s,.5));
 /* 볼 */
 const bl=mix(s,'#ff6f78',L.face==='blush'?.62:.4);[[17,36],[43,36]].forEach(([x,y])=>{R(x+1,y,3,1,bl);R(x,y+1,5,1,bl);R(x+1,y+2,3,1,mix(s,bl,.6))});
 if(L.face==='band'){ S('M39 35L47 33L48 37L40 39Z','#fbe3c4',{line:'#c79a78',shade:0}); D([[43,36],[44,36]],'#d9b08e') }
 if(L.face==='freckle')[[19,34],[22,35],[42,35],[45,34]].forEach(q=>P(q[0],q[1],mix(s,'#9a4a30',.55)));
 if(L.face==='heart'){ heart(20,36,'#ff4f6e'); heart(43,36,'#ff4f6e') } if(L.face==='star') [[21,37],[42,37]].forEach(([x,y])=>{ R(x-1,y,3,1,'#ffc93a'); R(x,y-1,1,3,'#ffc93a') });
 if(L.face==='paint'){ const c=mix(L.hc,s,.12); ln2([[18,36],[23,36]],c); ln2([[19,38],[23,38]],c) } if(L.face==='whisker'){ ln2([[14,34],[18,35]],'#6a4a50'); ln2([[14,38],[18,37]],'#6a4a50') }
 if(L.face==='beard') T('M16 35C20 38 26 36 32 36C38 36 44 38 48 35C47 41 41 45 32 45C23 45 17 41 16 35Z',h1,fm); if(L.face==='beard') T('M28 37L36 37L35 41L29 41Z',s,fm);
 /* 눈 */
 const I=L.eyec,mp={L:mix('#2a1830',h,.12),D:dk(I,.55),I:I,B:lt(I,.5),W:'#ffffff',S:s1,Y:'#ffe45a',H:'#ff5f7a'},EY={
  round:['.LLLLL.','LLLLLLL','LDWWDDL','.DWWDD.','.DDDDI.','.DIIWI.','..BBB..'],soft:['..LLLL.','.LLLLLL','LLWWDDL','L.WWDD.','..DDDI.','..IIWI.','..BBB..'],
  sharp:['L......','LLLL...','.LLLLLL','.DWWDDL','.DWWDD.','.DDIWI.','..BBB..'],sleepy:['.......','.......','LLLLLLL','.LLLLLL','.DWDDD.','.DIIWI.','..BBB..'],
  big:['.LLLLL.','LLLLLLL','LDWWWDL','.DWWWDD','.DWWDDD','.DDDDII','.DIIWWI','..BBBB.'],smile:['.......','.......','..LLL..','.LLLLL.','LL...LL','L.....L','.......'],
  cat:['L......','LLLLL..','LLLLLLL','LDWWDDL','.DWDDII','.IIDIWI','..BBBB.'],closed:['.......','.......','.......','L.....L','LL...LL','.LLLLL.','..LLL..'],dot:['.......','..LLL..','..WLL..','..LLL..','..LLL..','.......','.......'],
  droop:['...LLL.','.LLLLLL','LLWWDD.','LDWWDD.','LDDDDI.','.DIIWI.','..BBB..'],lash:['L.L....','LLLLLL.','.LLLLLL','LDWWDDL','.DWWDD.','.DIIWI.','..BBB..'],wink:['.LLLLL.','LLLLLLL','LDWWDDL','.DWWDD.','.DDDDI.','.DIIWI.','..BBB..'],
  star:['.LLLLL.','LLLLLLL','LDDYDDL','.YYYYY.','.DYYYD.','.DYDYD.','..BBB..'],heart:['.LLLLL.','LLLLLLL','.HH.HH.','.HHHHH.','.HHHHH.','..HHH..','...H...'],
  squint:['.......','LL.....','..LL...','....LL.','..LL...','LL.....','.......'],dull:['.LLLLL.','LLLLLLL','LDDDDDL','.DDDDD.','.DDDII.','.DIIII.','..III..']}[blink&&!['smile','closed','none','squint'].includes(L.eye)?'closed':L.eye]||[], shut=blink||['smile','closed','squint'].includes(L.eye), WK=L.eye==='wink'&&!shut?['.......','.......','..LLL..','.LLLLL.','LL...LL','L.....L','.......']:null;
 const ey=L.eye==='big'?27:28; EY.forEach((r,j)=>[...r].forEach((ch,i)=>{if(!mp[ch])return;P(19+i,ey+j,mp[ch]);const w=ch==='W'&&L.eye!=='dot',k=r.length-1-i;if(!w&&!WK)P(38+k,ey+j,mp[ch])})); if(WK) WK.forEach((r,j)=>[...r].forEach((ch,i)=>{ if(ch==='L') P(38+i,ey+j,mp.L) }));
 /* 오른눈의 반짝임도 왼쪽 위에 */
 if(!shut&&!WK&&L.eye!=='dot'&&EY.some(r=>r.includes('W'))){EY.forEach((r,j)=>[...r].forEach((ch,i)=>{const k=r.length-1-i;if(ch==='W')P(38+k,ey+j,j<5?mp.D:mp.I)}));const wj=EY.findIndex(r=>r.includes('W'));R(40,ey+wj,2,L.eye==='sleepy'?1:2,'#ffffff');P(43,ey+EY.length-2,'#ffffff')}
 if(shut||L.eye==='dot') D(L.eye==='dot'&&!shut?[[40,ey+2]]:[],'#ffffff');
 const bw=mix(h2,'#3a1a2a',.3),by=ey-3,bk=L.brow==='angry'||(L.brow==='basic'&&L.eye==='sharp')?2:L.brow==='sad'||(L.brow==='basic'&&L.eye==='soft')?-2:0;
 if(L.brow==='short'){ R(21,by,3,2,bw); R(40,by,3,2,bw) } else if(L.brow==='flat'){ R(20,by+1,6,1,bw); R(38,by+1,6,1,bw) } else if(L.brow==='one'){ ln([[20,by+1],[25,by+1]],bw); ln([[38,by],[40,by-2],[44,by-1]],bw) } else if(L.brow!=='none') for(let t=0;t<(L.brow==='thick'?2:1);t++){ const y0=by+t+(bk<0?1:0), y1=by+t+(bk>0?2:bk<0?-1:0); ln([[20,y0],[25,y1]],bw); ln([[44,y0],[39,y1]],bw) }
 /* 코 · 입 */
 if(L.eye!=='none'||L.mouth!=='none') P(32,36,s1);const mc='#a8434f';({smile:()=>{ln([[29,38],[30,39],[33,39],[34,38]],mc)},cat:()=>{[[28,38],[29,39],[30,39],[31,38],[32,38],[33,39],[34,39],[35,38]].forEach(q=>P(q[0],q[1],mc))},open:()=>{R(29,38,6,1,mc);R(30,39,4,2,'#e8717a')},flat:()=>R(30,39,4,1,mc),fang:()=>{ln([[29,38],[30,39],[33,39],[34,38]],mc);P(33,40,'#ffffff');P(34,39,'#ffffff')},pout:()=>{ln([[30,40],[31,39],[32,39],[33,40]],mc)},small:()=>R(31,39,2,1,mc),grin:()=>{ R(28,38,8,1,mc); R(29,39,6,1,'#ffffff'); R(29,40,6,1,mc); P(28,39,mc); P(35,39,mc) },tongue:()=>{ ln([[29,38],[30,39],[33,39],[34,38]],mc); R(31,40,2,1,'#ff7a86'); R(32,39,2,2,'#ff7a86') },oh:()=>{ R(31,38,2,1,mc); R(30,39,4,1,mc); R(31,39,2,1,'#e8717a'); R(31,40,2,1,mc) },wavy:()=>[[28,39],[29,38],[30,39],[31,40],[32,39],[33,38],[34,39],[35,40]].forEach(q=>P(q[0],q[1],mc)),lip:()=>{ P(30,38,'#d9566a'); P(31,38,'#d9566a'); P(33,38,'#d9566a'); P(32,38,'#c04458'); P(34,38,'#d9566a'); R(31,39,3,1,'#ee7f8e') }}[sleep&&L.mouth!=='none'?'small':L.mouth]||(()=>0))();
 if(L.face==='scar'){ln([[42,26],[40,37]],mix(s,'#b23a4a',.65))}if(L.face==='tear')P(45,36,'#3a1a2a'); if(L.face==='mole') P(36,40,'#3a1a2a'); if(L.face==='tears'){ [[20,36],[42,36]].forEach(q=>{ R(q[0],q[1],2,4,'#8fd0ff'); P(q[0],q[1],'#ffffff') }) } if(L.face==='stache'){ R(28,37,4,2,h2); R(33,37,3,2,h2); P(27,38,h2); P(36,38,h2) }

 /* ---- 앞머리 ---- */
 const top='M12 32C10 11 21 4 32 4C44 4 54 11 52 32',BG={
  side:'L50 38L47 33L46 25C39 26 30 23 25 17C25 23 21 28 17 29L16 35L13 38Z',mid:'L50 38L47 33L45 26L41 30L38 24L34 30L31 23L27 30L24 24L20 30L18 27L16 34L13 38Z',full:'L50 38L47 33L46 28L40 29L39 26L37 29L28 29L27 26L25 29L18 28L16 34L13 38Z',
  part:'L50 38L47 33L45 28C41 26 35 22 32 15C29 22 23 26 19 28L16 34L13 38Z',spiky:'L50 37L47 31L45 34L41 24L36 32L32 22L27 32L23 24L19 34L16 30L13 37Z',cover:'L50 38L47 33L46 25C40 26 34 22 30 16C31 26 29 35 22 41L15 40L13 37Z',curl:'L50 38L47 33C47 25 43 24 42 26C40 28 36 28 35 25C33 28 29 28 28 25C26 28 22 28 21 25C19 24 17 27 17 33L13 38Z',up:'L49 32C48 22 42 17 32 17C22 17 16 22 15 32Z',
  sidel:'L51 38L48 35L47 29C43 28 39 23 39 17C34 23 25 26 18 25L17 33L14 38Z',coverl:'L51 37L49 40L42 41C35 35 33 26 34 16C30 22 24 26 18 25L17 33L14 38Z',see:'L50 38L47 33L46 25L43 23L41 30L39 22L36 20L34 29L32 20L29 20L27 29L25 21L22 22L20 30L18 25L16 34L13 38Z',
  baby:'L50 38L47 33L46 22L42 24L40 21L36 23L33 21L30 23L27 21L23 24L21 21L18 23L16 34L13 38Z',heart:'L50 38L47 33C47 24 37 24 32 16C27 24 17 24 17 33L13 38Z',ant:'L49 32C48 22 42 17 36 17C37 22 38 25 41 28C36 27 33 23 32 18C30 22 27 25 23 26C26 23 27 20 27 17C20 18 16 23 15 32Z'};
 const bg=L.bang==='none'?'up':L.bang, bd=top+BG[bg], bm=mask(bd);
 if(!bald){
 /* 앞머리 그림자가 이마에 */
 for(let y=8;y<44;y++) for(let x=14;x<51;x++) if(!M(bm,x,y)&&M(fm,x,y)&&(M(bm,x,y-1)||M(bm,x,y-2))&&at(x,y)===s) P(x,y,s1);
 S(bd,h,HO);
 /* 머리카락 결 + 윤기 띠 */
 const tips={side:[[25,17,22,8],[46,25,40,9],[17,29,16,15]],mid:[[24,24,25,9],[31,23,31,8],[38,24,38,9],[18,27,17,16],[45,26,46,15]],full:[[27,26,28,12],[39,26,38,12],[18,28,18,16],[46,28,46,16]],part:[[32,15,32,6],[19,28,20,14],[45,28,44,14]],spiky:[[23,24,24,9],[32,22,32,8],[41,24,40,9],[16,30,16,18]],cover:[[30,16,28,7],[24,32,22,14],[46,25,42,10]],curl:[[28,29,27,16],[35,29,36,16],[21,29,19,17],[42,29,44,17]],up:[[32,16,32,6],[22,19,25,8],[42,19,39,8]],sidel:[[38,17,41,8],[17,25,23,9],[46,29,47,15]],coverl:[[33,16,35,7],[39,32,41,14],[17,25,21,10]],see:[[27,28,28,10],[34,28,34,9],[41,29,40,11],[20,28,20,15]],baby:[[24,23,25,9],[32,21,32,8],[40,22,39,9],[18,24,18,15],[46,24,46,15]],heart:[[32,16,32,6],[20,26,22,12],[44,26,42,12]],ant:[[32,16,32,6],[21,19,24,8],[43,19,40,8]]}[bg]||[];
 tips.forEach(q=>ln([[q[0],q[1]-1],[(q[0]+q[2])/2+(q[0]<32?-1:1),(q[1]+q[3])/2],[q[2],q[3]]],h1,bm));
 for(let x=16;x<49;x++){const y=Math.round(11+((x-32)/16)**2*7);if((x*7)%11<8){const i=q=>M(bm,x,q)&&at(x,q)===h;if(i(y))P(x,y,hl);if((x*5)%7<4&&i(y+1))P(x,y+1,hl)}}
 ln([[19,9],[24,6]],hl,bm); if(bg==='up') ln([[18,22],[32,17],[46,22]],h1,bm); }
 /* 옆머리 */
 if(['long','bob','wave'].includes(L.back)){const e=L.back==='bob'?45:L.back==='long'?56:52;S(`M12 28L17 30C17 38 18 44 18 ${e-3}L15 ${e}L11 ${e-4}C11 42 11 36 12 28Z`,k0,KO);S(`M52 28L47 30C47 38 46 44 46 ${e-3}L49 ${e}L53 ${e-4}C53 42 53 36 52 28Z`,k0,KO);ln([[14,34],[14,e-5]],kl);ln([[50,34],[50,e-5]],k1)}
 if(L.back==='braid'){for(let i=0;i<5;i++)S(`M${46+i%2} ${38+i*5}L${52+i%2} ${38+i*5}L${53-i%2} ${42+i*5}L${49} ${44+i*5}L${45+i%2} ${42+i*5}Z`,k0,KO);S('M46 62L53 62L53 65L46 65Z',L.hc);S('M47 65L52 65L53 70L50 68L47 70Z',k0,KO)}
 if(L.side==='short'){ S('M13 25L18 25C19 33 18 38 15 42L12 37Z',h,HO); S('M51 25L46 25C45 33 46 38 49 42L52 37Z',h,HO) }
 if(L.side==='long'){ S('M12 25L18 25C19 38 18 50 19 56L15 60L11 54C10 44 11 34 12 25Z',h,HO); S('M52 25L46 25C45 38 46 50 45 56L49 60L53 54C54 44 53 34 52 25Z',h,HO); ln([[14,32],[14,52]],hl); ln([[50,32],[50,52]],h1) }
 if(L.back==='hime'){ S2('M11 24L18 25L18 45L10 45Z',k0,KO); ln2([[13,29],[13,43]],kl) }
 if(L.side==='drill') [0,1,2,3,4].forEach(i=>{ const w=[5,5,4,3,2][i], y=30+i*6; S2(`M${15-w} ${y}L${15+w-1} ${y-2}L${15+w-1} ${y+4}L${15-w} ${y+6}Z`,h,HO); if(i<4) P(13,y+1,hl) });
 if(L.side==='wisp'){ ln2([[17,28],[15,36],[17,45]],hL); ln2([[16,28],[14,36],[16,45]],h); ln2([[18,28],[17,34],[19,40]],h1) }
 if(L.side==='curl') [0,1,2,3].forEach(i=>{ ball(14+(i%2?-1:1),30+i*6,3.4,h,HO); ball(50+(i%2?1:-1),30+i*6,3.4,h,HO); P(13+(i%2?-1:1),28+i*6,hl) });

 /* ---- 안경 ---- */
 if(L.glass==='round'){const c='#6b4436';[[22,1],[41,0]].forEach(([x,l])=>{if(l?L.bang==='cover':L.bang==='coverl')return;[[-2,-5],[-1,-5],[0,-5],[1,-5],[2,-5],[3,-4],[4,-3],[4,-2],[4,-1],[4,0],[4,1],[4,2],[3,3],[2,4],[1,4],[0,4],[-1,4],[-2,4],[-3,3],[-4,2],[-4,1],[-4,0],[-4,-1],[-4,-2],[-4,-3],[-3,-4]].forEach(q=>P(x+q[0],31+q[1],c))});R(27,30,10,1,c)}
 if(L.glass==='square'){ const c='#3a2b3a', box=(x,y)=>{ R(x,y,10,1,c); R(x,y+9,10,1,c); R(x,y,1,10,c); R(x+9,y,1,10,c) }; if(L.bang!=='cover') box(17,26); if(L.bang!=='coverl') box(37,26); R(27,30,10,1,c) }
 if(L.glass==='patch'){ ln([[16,24],[48,33]],'#3a2b3a'); S('M37 27L47 28L46 35L42 38L38 34Z','#4a3a50') }
 if(L.glass==='goggle'){ R(13,19,38,2,'#4a3a44'); [18,34].forEach(x=>{ S(`M${x} 15L${x+12} 15L${x+12} 24L${x} 24Z`,'#c08a3a'); R(x+2,17,8,5,c2); R(x+3,17,2,2,'#ffffff') }) }
 if(L.glass==='sun'){ const c='#2a2438'; R(16,27,32,2,c); [17,37].forEach(x=>{ S(`M${x} 27L${x+10} 27L${x+9} 35L${x+7} 37L${x+3} 37L${x} 34Z`,'#3a3450',{line:c}); ln([[x+2,33],[x+5,29]],'#8a80b0') }) }
 if(L.glass==='half'){ const c='#8a5a3a'; [17,37].forEach(x=>{ if(x===17&&L.bang==='cover'||x===37&&L.bang==='coverl') return; ln([[x,31],[x,34],[x+2,36],[x+7,36],[x+9,34],[x+9,31]],c) }); R(27,32,10,1,c) }
 if(L.glass==='mono'){ const c='#d9a030'; for(let i=0;i<28;i++){ const A=i*Math.PI/14; P(41.5+Math.cos(A)*5,31.5+Math.sin(A)*5,c) } ln([[47,33],[50,40],[47,48]],c); P(39,28,'#ffffff') }
 if(L.glass==='heart'){ const c=o; R(27,30,10,1,dk(c,.4)); [21.5,41.5].forEach(x=>{ S(`M${x} 38L${x-6} 31L${x-6} 28L${x-3} 26L${x} 28L${x+3} 26L${x+6} 28L${x+6} 31Z`,c); R(Math.round(x)-4,28,2,2,lt(c,.6)) }) }
 if(L.glass==='mask'){ const m=S('M19 35C26 33 38 33 45 35L43 41C38 45 26 45 21 41Z','#fbfaff',{line:'#a8a0c0',sh:'#e2deee'}); ln([[24,38],[40,38]],'#d4cee4',m); ln([[25,41],[39,41]],'#d4cee4',m); ln2([[15,32],[19,36]],'#c8c0da') }
 /* ---- 머리 장식 ---- */
const eh=bald?o:h, eo=bald?{}:HO; if(L.hat==='cat'){S('M12 18C11 10 13 2 16 -3C21 0 25 4 28 8Z',eh,eo);S('M52 18C53 10 51 2 48 -3C43 0 39 4 36 8Z',eh,eo);T('M15 12C15 7 16 4 17 2C20 4 22 6 23 8Z','#ff9fa0');T('M49 12C49 7 48 4 47 2C44 4 42 6 41 8Z','#ff9fa0')}
 if(L.hat==='beanie'){S('M26 0C26 -8 38 -8 38 0C38 6 26 6 26 0Z',c2);[[29,-3],[33,-1],[30,1],[35,-3]].forEach(q=>P(q[0],q[1],dk(c2,.12)));S('M12 20C10 5 22 2 32 2C43 2 54 5 52 20Z',o);[20,26,32,38,44].forEach((x,i)=>ln([[27+i*2.5,5],[x,16]],dk(o,.18)));S('M10 16C22 13 42 13 54 16L54 23C42 20 22 20 10 23Z',lt(o,.16));for(let x=13;x<53;x+=3)for(let y=16;y<22;y++)if(at(x,y)&&y>15)P(x,y,dk(o,.1))}
 if(L.hat==='gat'){ const K='#2a2733',G='#4a4658'; ln2([[14,20],[14,36],[20,44]],o); D([[14,24],[14,28],[14,32],[49,24],[49,28],[49,32]],c2); S('M1 17C10 10 54 10 63 17C54 23 42 20 32 20C22 20 10 23 1 17Z',K,{line:'#15131c'}); S('M20 14L22 -6C26 -9 38 -9 42 -6L44 14C37 17 27 17 20 14Z',K,{line:'#15131c'}); T('M20 10L44 10L44 14C37 17 27 17 20 14Z',o); ln([[25,-4],[24,8]],G); ln([[29,-5],[28,8]],G); ln([[8,16],[18,14]],G) }
 if(L.hat==='jok'){ S('M20 8C18 -5 46 -5 44 8C38 11 26 11 20 8Z','#2a2733',{line:'#15131c'}); S('M20 6C26 9 38 9 44 6L44 10C38 13 26 13 20 10Z',o); ball(32,-5,3,'#e0485a'); [[25,1],[32,2],[39,1]].forEach(([x,y],i)=>{ R(x-1,y,3,1,i===1?c2:'#ffd055'); R(x,y-1,1,3,i===1?c2:'#ffd055') }); ln2([[20,9],[18,16]],'#ffd055'); ln2([[18,16],[18,20]],'#e0485a') }
 if(L.hat==='witch'){S('M3 21C12 14 22 13 32 13C42 13 52 14 61 21C50 23 42 21 32 21C22 21 14 23 3 21Z',o);S('M17 16C20 8 26 3 35 0C40 -1 45 0 46 4C43 3 41 4 41 6C44 9 46 13 47 16C38 18 26 18 17 16Z',o);T('M18 13C26 16 38 16 46 13L47 16C38 19 26 19 17 16Z',c2);S('M29 13L35 13L35 18L29 18Z','#ffd55e',{shade:0})}
 if(L.hat==='flower'){const fx=45,fy=13;for(let i=0;i<5;i++){const A=i*1.257-.5;S(`M${fx+Math.cos(A)*5-3} ${fy+Math.sin(A)*5}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0Z`,o,{line:dk(o,.35),shade:0})}R(fx-1,fy-1,3,3,'#ffd55e');P(fx-1,fy-1,'#fff2b0')}
 if(L.hat==='ribbon'){S('M44 11L36 5L36 15Z',o);S('M46 11L55 5L55 15Z',o);S('M42 8L48 8L48 14L42 14Z',lt(o,.2))}
 if(L.hat==='beret'){S('M10 20C5 11 18 2 33 2C48 2 58 9 53 18C50 22 44 19 38 17C28 14 18 15 10 20Z',o);ln([[17,8],[25,5]],lt(o,.35));R(33,0,2,3,dk(o,.3))}

 if(L.hat==='cap'){ S('M12 19C10 4 22 1 32 1C43 1 54 4 52 19Z',o); ln([[32,2],[30,17]],dk(o,.2)); ln([[24,3],[19,17]],dk(o,.14)); S('M6 22C10 16 28 14 38 17L38 21C28 20 16 22 8 25Z',dk(o,.18)); R(28,7,6,5,c2); R(31,-1,3,2,dk(o,.25)) }
 if(L.hat==='phones'){ S('M11 28C7 -4 57 -4 53 28L49 26C51 2 13 2 15 26Z',OUT); S('M7 25L15 24L16 38L9 38C6 35 6 28 7 25Z',o); S('M57 25L49 24L48 38L55 38C58 35 58 28 57 25Z',o); R(9,28,2,6,lt(o,.4)) }
 if(L.hat==='bunny'){ S('M18 8C13 -2 14 -12 19 -12C25 -12 27 -2 27 7Z','#fffaf4',{line:'#b9a0a8'}); S('M46 8C51 -2 50 -12 45 -12C39 -12 37 -2 37 7Z','#fffaf4',{line:'#b9a0a8'}); T('M19 5C17 -2 18 -8 20 -8C23 -8 23 0 23 5Z','#ffb3bd'); T('M45 5C47 -2 46 -8 44 -8C41 -8 41 0 41 5Z','#ffb3bd') }
 if(L.hat==='sprout'){ ln([[32,5],[32,-2]],dk(o,.45)); ln([[33,5],[33,-2]],dk(o,.3)); S('M32 -1C26 1 19 -3 18 -9C25 -11 32 -7 32 -1Z',o); S('M33 -1C36 -8 42 -11 48 -9C47 -2 40 2 33 -1Z',lt(o,.2)) }
 if(L.hat==='band'){ S('M11 21C14 5 50 5 53 21L49 22C47 10 17 10 15 22Z',o); D([[20,13],[26,10],[32,9],[38,10],[44,13]],c2) }
 if(L.hat==='star') S('M44 8L46 13L52 13L47 17L49 23L44 19L39 23L41 17L36 13L42 13Z',o);
 if(L.hat==='crown'){ S('M18 11L15 -4L23 2L32 -8L41 2L49 -4L46 11C38 13 26 13 18 11Z','#ffd055'); S('M32 1L35 5L32 9L29 5Z',o,{shade:0}); D([[21,8],[43,8]],o) }
 if(L.hat==='santa'){ S('M12 18C14 2 28 -7 42 -4C52 -2 58 8 58 18L52 17C52 11 49 8 46 7L51 18Z','#e0404a'); S('M9 16C22 12 42 12 55 16L55 23C42 19 22 19 9 23Z','#fff8f0',{line:'#c0a8b0'}); ball(56,20,4.4,'#fff8f0',{line:'#c0a8b0'}) }
 if(L.hat==='helm'){ S('M16 12C5 9 1 0 3 -9C8 -2 13 2 21 3Z','#fbf0d8',{line:'#a88a68'}); S('M48 12C59 9 63 0 61 -9C56 -2 51 2 43 3Z','#fbf0d8',{line:'#a88a68'}); S('M11 22C9 4 21 0 32 0C43 0 55 4 53 22L47 19C40 17 24 17 17 19Z','#cfd8e6'); S('M29 0L35 0L36 17L28 17Z',o); R(17,6,3,5,'#ffffff') }
 if(L.hat==='halo'){ const c='#ffd055'; for(let t=0;t<72;t++){ const A=t*Math.PI/36; P(32+Math.cos(A)*13,-6+Math.sin(A)*3.4,c); P(32+Math.cos(A)*13,-5+Math.sin(A)*3.4,Math.sin(A)>0?'#e0a030':c) } }

 if(L.hat==='fox'){ S2('M12 19C8 8 7 -3 9 -10C17 -7 25 0 28 9Z',eh,eo); T2('M14 13C12 5 11 -1 12 -5C17 -2 21 3 23 9Z','#fff2e4'); T2('M8 -10L14 -8L11 -2L9 -3Z',dk(eh,.5)) }
 if(L.hat==='bear'){ [12,52].forEach(x=>{ ball(x,7,7.5,eh,eo); ball(x,8,3.6,'#ffc2a8',{line:'#e8a088',shade:0}) }) }
 if(L.hat==='dog'){ S2('M17 9C8 5 2 13 2 24C2 32 6 37 10 34C14 30 13 20 20 14Z',eh,eo); ln2([[7,15],[6,28]],bald?dk(o,.2):h1) }
 if(L.hat==='devil'){ S2('M17 12C11 6 11 -2 16 -8C17 -1 21 3 25 6Z',o); ln2([[15,0],[18,6]],lt(o,.35)) }
 if(L.hat==='deer'){ const c='#a86c40'; [[[22,6],[18,-3],[12,-11]],[[19,-1],[10,-3]],[[16,-6],[20,-12]]].forEach(q=>{ ln2(q,dk(c,.35)); ln2(q.map(z=>[z[0]+1,z[1]]),c); ln2(q.map(z=>[z[0]+1,z[1]-1]),c) }); S2('M13 12L4 9L7 17L14 18Z',eh,eo); D([[23,9],[40,9]],'#ffffff') }
 if(L.hat==='bow'){ S2('M31 3C24 -9 11 -10 12 -2C12 7 22 10 31 6Z',o); ln2([[27,1],[19,-3]],dk(o,.25)); S('M28 -1L36 -1L36 8L28 8Z',lt(o,.22)) }
 if(L.hat==='tiara'){ S('M17 14C24 6 40 6 47 14L46 10L41 6L39 1L35 5L32 -3L29 5L25 1L23 6L18 10Z','#fff0c0',{line:'#c89a30'}); D([[32,3],[31,4],[32,4],[33,4],[32,5]],o); D([[25,5],[39,5]],c2) }
 if(L.hat==='veil'){ const m=S('M10 20C10 3 22 -1 32 -1C42 -1 54 3 54 20C44 10 20 10 10 20Z','#fffdf8',{line:'#cfc3d4',sh:'#ece4f0'}); [[16,10],[23,6],[32,4],[41,6],[48,10]].forEach(([x,y])=>{ R(x-1,y,3,1,o); R(x,y-1,1,3,o); P(x,y,'#ffe45a') }) }
 if(L.hat==='laurel'){ [[12,19,8,13],[14,14,11,7],[18,10,17,3],[23,7,24,1]].forEach(q=>{ S2(`M${q[0]} ${q[1]}L${q[2]-2} ${q[3]+3}L${q[2]} ${q[3]}L${q[2]+4} ${q[3]+2}Z`,o) }); ln2([[11,21],[17,11],[27,6]],dk(o,.35)) }
 if(L.hat==='straw'){ S('M1 20C10 13 22 12 32 12C42 12 54 13 63 20C52 24 42 20 32 20C22 20 12 24 1 20Z','#eec878',{line:'#9a6a30'}); S('M16 15C16 3 22 -2 32 -2C42 -2 48 3 48 15C40 18 24 18 16 15Z','#eec878',{line:'#9a6a30'}); T('M16 11C24 14 40 14 48 11L48 15C40 18 24 18 16 15Z',o); [[22,3],[28,1],[35,2],[41,5],[25,7],[33,7],[39,9],[8,18],[14,17],[50,17],[56,18]].forEach(q=>R(q[0],q[1],2,1,'#c89a4a')) }
 if(L.hat==='chef'){ S('M17 8C8 6 8 -7 19 -7C22 -13 42 -13 45 -7C56 -7 56 6 47 8Z','#fffdf8',{line:'#b0a4b8',sh:'#e6dfea'}); S('M15 7C25 3 39 3 49 7L50 16C40 12 24 12 14 16Z','#fffdf8',{line:'#b0a4b8',sh:'#e6dfea'}); ln([[25,-1],[26,4]],'#d8cede'); ln([[38,-1],[37,4]],'#d8cede') }
 if(L.hat==='top'){ S('M18 12L15 -9C24 -12 40 -12 49 -9L46 12Z',o); S('M8 13C16 9 48 9 56 13C54 18 44 16 32 16C20 16 10 18 8 13Z',o); T('M18 5L46 5L46 10L18 10Z',c2); ln([[19,-6],[20,3]],lt(o,.35)) }
 if(L.hat==='hard'){ S('M12 18C10 4 22 -1 32 -1C42 -1 54 4 52 18Z',o); S('M7 17C16 13 48 13 57 17L57 21C46 18 18 18 7 21Z',lt(o,.15)); S('M29 -3L35 -3L36 14L28 14Z',lt(o,.25)); S('M27 6L37 6L37 13L27 13Z','#6a7694'); R(29,8,6,3,'#fff6c8') }
 if(L.hat==='mush'){ const m=S('M4 19C4 -4 20 -12 32 -12C44 -12 60 -4 60 19C48 13 16 13 4 19Z',o); [[17,1,4],[34,-5,5],[49,4,4],[29,8,3],[8,13,3],[42,11,2]].forEach(([x,y,r])=>T(`M${x-r} ${y}a${r} ${r} 0 1 0 ${r*2} 0a${r} ${r} 0 1 0 ${-r*2} 0Z`,'#fff8ee',m)) }
 if(L.hat==='frog'){ const g=o; [17,47].forEach(x=>{ ball(x,1,7,g); ball(x,0,4,'#ffffff',{line:dk(g,.4),shade:0}); R(x-1,-1,3,3,OUT) }); S('M11 20C10 5 22 1 32 1C42 1 54 5 53 20C42 13 22 13 11 20Z',g); ln([[26,8],[29,10],[35,10],[38,8]],dk(g,.45)); D([[21,9],[22,9],[42,9],[43,9]],'#ff9fa8') }

 /* ---- 손에 든 것 (왼손) ---- */
 const pH=()=>S('M6 52L12 52L12 57L6 57Z',s,{line:sL,sh:s1});
 if(it==='staff'){ S('M8 26L11 26L11 78L8 78Z','#9a6442'); S('M9 28C1 27 0 13 9 13C16 13 17 22 11 23L11 20C13 18 11 16 9 16C4 16 4 24 9 24Z','#9a6442'); ball(9.5,19.5,3,c2,{shade:0}); P(8,18,'#ffffff'); pH() }
 if(it==='pick'){ S('M8 30L11 30L11 78L8 78Z','#9a6442'); S('M0 36C2 28 8 25 13 26C19 27 23 32 24 38C19 33 14 31 9 31C5 31 2 33 0 36Z','#cfd8e6'); pH() }
 if(it==='rod'){ ln([[11,64],[2,14]],'#9a6442'); ln([[12,64],[3,14]],'#6a4030'); ln([[2,14],[1,40]],'#ffffff'); R(0,41,3,3,'#e8505b'); R(0,43,3,1,'#ffffff'); pH() }
 if(it==='broom'||it==='flag') pH();
 if(it==='umbrella'||it==='balloon') pH(); if(it==='umbrella'){ ln([[9,58],[9,66],[6,66]],OUT) }
 if(it==='teddy'){ const t='#c08a5a'; ball(12,47,3,t); ball(22,47,3,t); S('M10 58L24 58L26 69L8 69Z',t); ball(17,53,7,t); S('M14 54L20 54L19 58L15 58Z','#f6e2c4',{shade:0}); D([[14,52],[20,52],[17,55]],OUT); R(13,60,8,2,o) }
 if(it==='shield'){ S('M8 48L17 45L26 48L26 60C25 66 21 70 17 72C13 70 9 66 8 60Z','#cfd8e6'); S('M11 51L17 49L23 51L23 60C22 64 20 67 17 68C14 67 12 64 11 60Z',a); S('M17 53L20 58L17 63L14 58Z',c2,{shade:0}) }
 if(it==='bell'){ R(18,50,3,7,'#8a5a3a'); S('M14 58L25 58L28 67L11 67Z','#ffd055'); R(18,67,3,2,OUT); R(15,60,2,4,'#fff2b0') }
 if(it==='harp'){ S('M10 44C14 40 24 40 27 46C28 54 23 63 13 67L10 66Z','#ffd055'); T('M14 47C17 44 22 45 23 48C23 54 19 59 14 62Z','#fff6e2'); [16,18,20].forEach(x=>ln([[x,47],[x,60-(x-16)]],'#d9a040')) }
if(it==='lantern'){R(18,59,3,1,'#4a3038');S('M15 61L24 61L25 72L14 72Z','#ffd055',{line:'#4a3038',sh:'#ffb43c'});R(18,64,3,5,'#fff6c8');R(13,71,13,2,'#4a3038');R(15,60,9,2,'#4a3038')}
 if(it==='cup'){S('M13 52L22 52L21 60L14 60Z','#ffffff',{line:'#8a7a9a',sh:'#dcd6ea'});S('M10 54L14 54L14 58L10 58Z','#ffffff',{line:'#8a7a9a'});R(15,53,6,1,'#7a4a34');P(16,49,'#ffffff');P(17,48,'#ffffff');P(19,50,'#ffffff')}
 if(it==='bread'){S('M10 62L20 44C22 41 26 43 25 46L16 64C14 67 9 65 10 62Z','#e2a457',{line:'#8a5226',sh:'#c98540'});[[19,48],[16,53],[13,58]].forEach(q=>ln([[q[0],q[1]],[q[0]+3,q[1]+2]],'#fbe3b0'))}
 if(it==='sword'){S('M15 60L20 60L19 75L17 78L15 75Z','#eef3fa',{line:'#7c88a4',sh:'#bcc7da'});S('M10 58L25 58L25 61L10 61Z','#ffd055',{shade:0});S('M15 49L20 49L20 58L15 58Z','#7a4632');R(16,48,3,2,'#ffd055');S('M15 52L21 52L21 57L15 57Z',s,{line:sL,sh:s1})}
 if(it==='book'){S('M11 49L23 47L25 61L13 63Z',c2);R(15,51,5,4,lt(c2,.6));ln([[13,50],[15,62]],dk(c2,.3))}
 if(it==='flower'){S('M14 56L24 56L20 66L18 66Z','#fff4e2',{line:'#b89a8a'});[['#ff8fa0',13,51],['#ffd55e',19,48],['#ff8fa0',23,52],['#ffffff',17,54]].forEach(([c,x,y])=>{S(`M${x-3} ${y}a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0 -6.4 0Z`,c,{line:dk(c,.35),shade:0});P(x,y,'#d9803a')})}
 if(it==='candy'){ ln([[19,56],[17,68]],'#fff8f0'); ln([[20,56],[18,68]],'#cdbfc8'); ball(19,48,6,o); ln([[16,48],[19,45],[22,47],[21,51],[18,51]],'#ffffff') }
 if(it==='ice'){ S('M14 54L24 54L19 67Z','#e8b060',{line:'#9a6428'}); ln([[16,55],[20,62]],'#c08840'); ball(19,50,5,'#fff2dc'); ball(19,44,4.4,o); D([[17,43],[20,42],[21,45]],'#ffffff'); P(19,39,'#e0404a') }
 if(it==='wand'){ ln([[19,57],[14,70]],'#c08ae0'); ln([[20,57],[15,70]],'#8a5ab0'); S('M20 38L23 44L29 45L25 49L26 55L20 52L14 55L15 49L11 45L17 44Z','#ffe05a'); D([[20,46],[20,47],[19,47]],'#ffffff'); D([[9,41],[30,40],[8,52]],'#fff2a0') }
 if(it==='kitty'){ const t='#fff4e6'; S('M10 57C10 52 25 52 25 57L25 68L10 68Z',t); S('M10 50L9 42L15 46L20 46L26 42L25 50C25 56 10 56 10 50Z',t); T('M9 42L15 46L11 49Z',o); T('M19 53L25 55L25 62L20 60Z',o); D([[14,50],[21,50]],OUT); P(17,52,'#ff8f9a'); P(18,52,'#ff8f9a'); ln([[25,66],[28,62],[28,58]],dk(t,.25)) }
 if(it==='fish'){ S('M19 71C13 67 13 60 18 56L15 52L23 52L20 56C25 60 25 67 19 71Z',o); D([[17,66]],OUT); ln([[17,60],[21,61]],lt(o,.4)); ln([[17,63],[21,64]],lt(o,.4)) }
 if(it==='gift'){ S('M9 53L25 53L25 68L9 68Z',o); S('M8 51L26 51L26 56L8 56Z',lt(o,.15)); R(16,52,3,16,c2); S('M17 51L11 46L12 52Z',c2); S('M17 51L24 46L23 52Z',c2) }
 if(it==='guitar'){ S('M23 52L41 38L43 40L26 56Z','#7a4632'); S('M39 36L45 33L47 37L43 42Z','#5a3022'); S('M20 50C25 48 29 53 26 57C27 63 20 72 12 70C5 68 5 60 10 57C14 56 15 52 20 50Z',o); ball(18,60,3,'#4a3038',{shade:0}); R(11,64,4,2,'#fff2d0'); ln([[14,63],[40,38]],'#f4e6c8') }
 if(['cup','book','bread','flower','teddy','harp','bell','candy','ice','wand','kitty','fish','gift','guitar'].includes(it))S('M17 56L22 56L22 60L17 60Z',s,{line:sL,sh:s1});
 if(sleep){ oy=OY; const z=f>3?1:0; [[52,8-z,4],[57,0-z,5]].forEach(([x,y,n])=>{ R(x,y,n,1,'#6a78d8'); R(x,y+n-1,n,1,'#6a78d8'); for(let k=0;k<n;k++) P(x+n-1-k,y+k,'#6a78d8') }) }
 return B }
/* 같은 모습 · 같은 동작은 한 번만 그려 두고 다시 씀 */
const FR=new Map(), frameOf=(p,f)=>p==='walk'?[0,1,1,0,0,5,5,0][f]:f===7?7:p==='wave'?f:f>2?3:0;
function frame(look,opt){ const pose=(opt&&opt.pose)||'stand', f=frameOf(pose,((opt&&opt.f)|0)%8), L=opt&&opt.raw?look:norm(look), k=JSON.stringify([L,pose,f,!!(opt&&opt.raw)]); let c=FR.get(k); if(c){ FR.delete(k); FR.set(k,c); return c }
  const B=raster(L,{pose,f,raw:opt&&opt.raw}); c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), im=x.createImageData(W,H); B.forEach((q,i)=>{ if(q){ const v=rgb(q); im.data.set([v[0],v[1],v[2],255],i*4) } }); x.putImageData(im,0,0); if(FR.size>400) FR.delete(FR.keys().next().value); FR.set(k,c); return c }
function draw(cv,look,opt){ const n=(opt&&opt.scale)||1, w=W*n, h=H*n; if(cv.width!==w) cv.width=w; if(cv.height!==h) cv.height=h; const x=cv.getContext('2d'); x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,w,h); x.imageSmoothingEnabled=false; if(opt&&opt.flip) x.setTransform(-1,0,0,1,w,0); x.drawImage(frame(look,opt),0,0,w,h) }
const pick=a=>a[Math.floor(Math.random()*a.length)];
function random(){ const o={}; for(const k in PARTS) o[k]=pick(PARTS[k].o.filter(x=>!(LOCK[k]&&LOCK[k][x[0]])))[0]; for(const k in COLS) o[k]=pick(COLS[k].l); if(Math.random()<.5) o.cape='none'; if(Math.random()<.4) o.glass='none'; if(Math.random()<.8) o.hairb=''; if(Math.random()<.5) o.side='none'; if(o.back==='none') o.back='short'; if(o.bang==='none') o.bang='mid'; o.skin=pick(COLS.skin.l.slice(0,7)); return o }
const cache=new Map();
function url(look,opt){ const L=norm(look), o={pose:(opt&&opt.pose)||'stand',flip:!!(opt&&opt.flip),f:((opt&&opt.f)|0)%8,scale:4}, k=JSON.stringify([L,o]); let u=cache.get(k); if(!u){ const c=document.createElement('canvas'); draw(c,L,o); u=c.toDataURL('image/png'); if(cache.size>200) cache.clear(); cache.set(k,u) } return u }
/* 상점에서 사야 고를 수 있는 파츠: 부위 → 파츠 → 가방 아이템 이름 */
const LOCK={hat:{gat:'설빔 · 갓',jok:'설빔 · 족두리'},top:{saek:'설빔 · 색동저고리'},shoe:{kkot:'설빔 · 꽃신'}};
window.HW_DOT={W,H,LOCK,CELL:2.4,PARTS,COLS,DEF,BLANK,norm,draw,random,url};
})();
