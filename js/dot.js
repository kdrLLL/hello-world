/* =====================================================
   HELLO WORLD — 도트 캐릭터 (파츠를 조합해 44×50 픽셀로 그림)
   · HW_DOT.norm(look)            : 아는 파츠 · #rrggbb 색만 남김 (남이 보낸 데이터도 안전)
   · HW_DOT.draw(canvas,look,opt) : opt = {pose:'stand|walk|sit|wave|sleep', f:프레임, flip:좌우}
   · HW_DOT.random()              : 무작위 조합
   · HW_DOT.url(look,{pose,flip,f})  : 정지 그림 data URL (결혼식용, 같은 모습은 한 번만 그림)
   · 파츠는 직업과 무관 — 누구나 같은 목록에서 골라 씀
===================================================== */
(function(){
'use strict';
const W=44,H=50,OX=6;
const PARTS={
  back:{n:'뒷머리',o:[['short','짧은 머리'],['bob','단발'],['long','긴 생머리'],['wave','웨이브'],['pony','포니테일'],['twin','양갈래'],['bun','똥머리'],['braid','땋은 머리'],['none','없음']]},
  side:{n:'옆머리',o:[['none','없음'],['short','짧게'],['long','길게'],['curl','꼬불']]},
  bang:{n:'앞머리',o:[['side','옆으로'],['mid','가운데'],['full','일자'],['part','가르마'],['spiky','삐죽'],['cover','한쪽 가림'],['up','올림'],['curl','곱슬'],['none','없음 (올백)']]},
  eye:{n:'눈',o:[['round','또렷'],['soft','순한'],['sharp','날카로운'],['sleepy','졸린'],['smile','웃는'],['big','큰 눈'],['cat','고양이 눈'],['closed','감은'],['dot','점 눈']]},
  brow:{n:'눈썹',o:[['none','없음'],['basic','기본'],['thick','두꺼운'],['angry','화난'],['sad','처진']]},
  mouth:{n:'입',o:[['small','작게'],['smile','미소'],['open','활짝'],['flat','무표정'],['cat','고양이 입'],['fang','송곳니'],['pout','삐죽']]},
  face:{n:'얼굴 꾸밈',o:[['none','없음'],['blush','홍조'],['freckle','주근깨'],['scar','흉터'],['tear','눈물점'],['band','반창고']]},
  top:{n:'옷',o:[['tee','티셔츠'],['hoodie','후드티'],['knit','니트'],['cardigan','가디건'],['overall','멜빵'],['padding','패딩'],['dress','원피스'],['sailor','세일러'],['uniform','셔츠와 타이'],['pajama','잠옷'],['hanbok','한복'],['apron','앞치마'],['coat','코트'],['robe','로브'],['armor','갑옷']]},
  legs:{n:'하의',o:[['pants','바지'],['shorts','반바지'],['skirt','치마'],['tights','스타킹']]},
  shoe:{n:'신발',o:[['basic','단화'],['boots','부츠'],['sneaker','운동화'],['slipper','털 슬리퍼']]},
  cape:{n:'망토 · 등',o:[['none','없음'],['cape','망토'],['short','짧은 망토'],['wing','작은 날개'],['bag','배낭'],['tail','꼬리']]},
  hat:{n:'머리 장식',o:[['none','없음'],['cap','볼캡'],['beanie','비니'],['phones','헤드폰'],['bunny','토끼 귀'],['sprout','새싹'],['band','머리띠'],['star','별 핀'],['ribbon','리본'],['cat','고양이 귀'],['elf','뾰족 귀'],['witch','마녀 모자'],['beret','베레모'],['crown','왕관'],['flower','꽃'],['santa','산타 모자'],['helm','뿔 투구'],['halo','고리']]},
  glass:{n:'안경',o:[['none','없음'],['round','동그란'],['square','네모난'],['patch','안대'],['goggle','고글']]},
  hand:{n:'손에 든 것',o:[['none','없음'],['cup','머그컵'],['book','책'],['flower','꽃다발'],['balloon','풍선'],['teddy','곰 인형'],['bread','빵'],['umbrella','우산'],['lantern','랜턴'],['rod','낚싯대'],['pick','곡괭이'],['harp','하프'],['bell','종'],['sword','검'],['staff','지팡이'],['shield','방패']]}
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
const DEF={back:'short',bang:'mid',eye:'round',mouth:'small',face:'blush',top:'tee',legs:'pants',cape:'none',hat:'none',glass:'none',hand:'none',side:'none',brow:'none',shoe:'basic',hairb:'',
  skin:'#ffe0c8',hair:'#6b4530',eyec:'#5a4038',c1:'#f4f1e6',c2:'#7ab8e0',c3:'#2d3f6a',c4:'#7a4a2c',cc:'#c83a48',hc:'#4faa62'};
/* 꾸미기를 처음 열었을 때의 맨 캐릭터 */
const BLANK={...DEF,back:'none',bang:'none',eye:'dot',face:'none',legs:'shorts',c2:'#9ff0ff',c3:'#8a97b0'};
const HEX=/^#[0-9a-f]{6}$/i;
function norm(l){ const o={}; l=l&&typeof l==='object'?l:{}; for(const k in PARTS) o[k]=PARTS[k].o.some(x=>x[0]===l[k])?l[k]:DEF[k]; for(const k in COLS) o[k]=HEX.test(l[k])?l[k].toLowerCase():DEF[k]; return o }
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
/* 밝기만 조절 (그림자 · 하이라이트를 단색 면으로) */
function sh(h,k){ const c=rgb(h); return '#'+c.map(v=>Math.max(0,Math.min(255,Math.round(k<1?v*k:v+(255-v)*(k-1)))).toString(16).padStart(2,'0')).join('') }
const OUT='#2a1f33', WH='#ffffff', STEEL='#e4ecf6', STEEL2='#9fb0cc', GOLD='#ffd84a', WOOD='#8a5a34', WOOD2='#5f3a20';

function raster(look,opt){
  const L=opt&&opt.raw?{...norm(look),...look}:norm(look), pose=(opt&&opt.pose)||'stand', f=((opt&&opt.f)|0)%8, B=new Array(W*H).fill(null);
  const P=(x,y,c)=>{ x+=OX; if(x>=0&&x<W&&y>=0&&y<H) B[y*W+x]=c };
  const R=(x,y,w,h,c)=>{ for(let j=y;j<y+h;j++) for(let i=x;i<x+w;i++) P(i,j,c) };
  const D=(a,c)=>a.forEach(([x,y])=>P(x,y,c));
  const walk=pose==='walk', sit=pose==='sit'||pose==='sleep', sleep=pose==='sleep', wave=pose==='wave';
  const st=walk?[0,1,1,0,0,-1,-1,0][f]:0, bob=walk?[0,-1,-1,0,0,-1,-1,0][f]:[0,0,0,1,1,1,1,0][f], blink=sleep||(!walk&&f===7);
  const y=11+bob+(sit?4:0), G=45;                     /* y: 머리 꼭대기 기준 · G: 발바닥 */
  const sk=L.skin, sk2=sh(sk,.84), h=L.hair, h2=sh(h,.76), hb=L.hairb||h, hb2=sh(hb,.76), bald=L.bang==='none'&&L.back==='none', h3=sh(h,1.32), a=L.c1, a2=sh(a,.74), a3=sh(a,1.25), t=L.c2, t2=sh(t,.78), l=L.c3, l2=sh(l,.76), b=L.c4, b2=sh(b,.7), c=L.cc, c2=sh(c,.72), o=L.hc, o2=sh(o,.74);
  const skirt=L.legs==='skirt'||L.top==='dress', robe=L.top==='robe';

  /* ---- 등 ---- */
  if(L.cape==='cape'){ R(9,y+17,14,11,c); R(8,y+20,16,8,c); R(8,y+28,16,1,c2); R(9,y+20,1,8,c2); R(22,y+20,1,8,c2) }
  if(L.cape==='short'){ R(8,y+17,16,6,c); R(7,y+20,18,3,c); R(7,y+23,18,1,c2) }
  if(L.cape==='wing'){ const w=f>3?1:0; [[-1,1],[1,-1]].forEach(([s])=>{ const X=s<0?8:23; R(X-(s<0?4:0),y+16-w,5,3,c); R(X-(s<0?6:-2),y+14-w,5,3,c); R(X-(s<0?3:0),y+19,4,2,c2) }) }
  if(L.cape==='bag'){ R(8,y+17,16,9,c); R(8,y+25,16,1,c2); R(7,y+19,1,6,c2); R(24,y+19,1,6,c2) }
  if(L.cape==='tail'){ const s=f>3?1:0; R(22,y+24,3,2,c); R(24,y+21-s,3,4,c); R(25,y+18-s,3,4,c); R(25,y+17-s,2,2,c2) }
  /* ---- 뒷머리 ---- */
  const sw=walk?st:0;
  if(L.back==='bob'){ R(7,y+6,18,12,hb2); R(8,y+17,16,1,hb2) }
  if(L.back==='long'){ R(7,y+6,18,18,hb2); R(8,y+24,4,2,hb2); R(20,y+24,4,2,hb2); R(7,y+12,1,11,hb); R(24,y+12,1,11,hb) }
  if(L.back==='wave'){ R(7,y+6,18,14,hb2); R(6,y+10,2,3,hb2); R(24,y+10,2,3,hb2); R(6,y+16,3,4,hb2); R(23,y+16,3,4,hb2); R(8,y+20,3,3,hb2); R(21,y+20,3,3,hb2) }
  if(L.back==='pony'){ R(22,y+5,5,5,hb2); R(25-sw,y+9,3,9,hb2); R(26-sw,y+17,2,4,hb2); R(23,y+5,2,2,t) }
  if(L.back==='twin'){ [[4,-1],[24,1]].forEach(([X])=>{ R(X,y+7,4,10,hb2); R(X+(X<10?-1:1),y+12,4,8,hb2); R(X+1,y+20,2,2,hb2); R(X+(X<10?2:0),y+7,2,2,t) }) }
  if(L.back==='bun'){ R(12,y-4,8,5,hb2); R(13,y-5,6,1,hb2); R(13,y-4,3,1,hb) }
  if(L.back==='braid'){ for(let i=0;i<5;i++) R(23+(i%2),y+12+i*3,3,3,i%2?hb:hb2); R(23,y+26,3,1,t) }

  /* ---- 다리 ---- */
  const shoe=(X,Y)=>{ R(X,Y,4,3,b); R(X,Y+2,4,1,b2); if(L.shoe==='boots'){ R(X,Y-4,4,4,b); R(X+3,Y-4,1,4,b2); R(X,Y-4,4,1,t) } if(L.shoe==='sneaker'){ R(X,Y+2,4,1,WH); P(X+1,Y+1,t); P(X+2,Y,t) } if(L.shoe==='slipper'){ R(X-1,Y,5,1,WH); R(X-1,Y+1,5,1,b) } };
  const skin=L.legs==='shorts'||(skirt&&L.legs!=='tights'), lg=L.legs==='tights'?l:skin?sk:l, lg2=L.legs==='tights'?l2:skin?sk2:l2;
  if(sit){ const ly=y+25; R(11,ly,5,3,L.legs==='shorts'?l:lg); R(17,ly,5,3,L.legs==='shorts'?l:lg); R(11,ly+3,5,2,lg); R(17,ly+3,5,2,lg); R(15,ly+3,1,2,lg2); R(21,ly+3,1,2,lg2); R(10,ly+5,6,3,b); R(17,ly+5,6,3,b); R(10,ly+7,6,1,b2); R(17,ly+7,6,1,b2) }
  else{ const ly=y+25, A=st>0?1:0, C=st<0?1:0; [[12,A],[17,C]].forEach(([X,u])=>{ const n=G-1-ly-u; R(X,ly,3,n,lg); R(X+2,ly,1,n,lg2); if(L.legs==='shorts'){ R(X,ly,3,4,l); R(X+2,ly,1,4,l2) } shoe(X-1,G-4-u) }) }
  /* ---- 몸 ---- */
  R(11,y+17,10,9,a); R(20,y+17,1,9,a2); R(11,y+18,1,7,a3);
  const sleeveC=L.top==='armor'?a:L.top==='apron'||L.top==='overall'?sh(t,1.1):a2, shortSl=L.top==='tee';
  if(L.top==='coat'){ R(15,y+17,2,8,t); R(11,y+24,10,1,b); R(15,y+24,2,1,t2); R(10,y+25,5,3,a); R(17,y+25,5,3,a); R(21,y+25,1,3,a2) }
  if(robe){ R(10,y+22,12,5,a); R(9,y+25,14,4,a); R(9,y+28,14,1,t); R(21,y+22,1,3,a2); R(22,y+25,1,3,a2); R(15,y+18,2,10,t) }
  if(L.top==='armor'){ R(12,y+18,8,5,STEEL); R(12,y+22,8,1,STEEL2); R(15,y+19,2,3,t); R(11,y+24,10,1,t) }
  if(L.top==='hoodie'){ R(11,y+16,10,2,a2); D([[14,y+18],[14,y+19],[17,y+18],[17,y+19]],t); R(13,y+22,6,3,a2); R(11,y+25,10,1,a2) }
  if(L.top==='dress'){ R(11,y+22,10,1,t); R(10,y+23,12,2,a); R(9,y+25,14,3,a); R(9,y+28,14,1,a2); R(14,y+17,4,1,WH); D([[12,y+26],[16,y+26],[20,y+26]],t) }
  if(L.top==='uniform'){ R(14,y+17,4,3,WH); R(15,y+18,2,4,t); D([[13,y+22],[18,y+22],[13,y+24],[18,y+24]],GOLD); R(11,y+25,10,1,a2) }
  if(L.top==='apron'){ R(13,y+18,6,8,t); R(12,y+22,8,6,t); R(12,y+27,8,1,t2); R(14,y+23,4,2,t2) }
  if(L.top==='tee'){ R(14,y+17,4,1,sk); R(13,y+20,6,2,t); R(11,y+25,10,1,a2) }
  if(L.top==='cardigan'){ R(14,y+17,4,8,WH); R(13,y+17,1,8,a2); R(18,y+17,1,8,a2); D([[13,y+20],[13,y+22],[13,y+24]],t); R(11,y+25,3,1,a2); R(18,y+25,3,1,a2) }
  if(L.top==='overall'){ R(11,y+17,10,4,t); R(12,y+17,2,4,a); R(18,y+17,2,4,a); R(12,y+20,8,6,a); R(14,y+22,4,2,a2); D([[12,y+20],[19,y+20]],GOLD) }
  if(L.top==='padding'){ R(10,y+17,12,9,a); [19,22,25].forEach(v=>R(10,y+v,12,1,a2)); R(15,y+16,2,10,t); R(12,y+16,8,1,a3) }
  if(L.top==='sailor'){ R(11,y+17,10,3,t); R(14,y+17,4,2,WH); R(14,y+20,4,1,WH); D([[14,y+21],[17,y+21],[13,y+22],[18,y+22],[15,y+20],[16,y+20]],'#d0344f'); R(11,y+25,10,1,t) }
  if(L.top==='pajama'){ R(15,y+17,2,2,sk); D([[13,y+19],[17,y+20],[12,y+22],[16,y+23],[19,y+22],[14,y+25]],t); R(11,y+25,10,1,a2) }
  if(L.top==='hanbok'){ R(13,y+17,2,1,WH); R(17,y+17,2,1,WH); D([[14,y+18],[17,y+18],[15,y+19],[16,y+19]],WH); R(16,y+20,1,6,t); R(14,y+20,2,1,t); if(skirt){ R(10,y+22,12,3,l); R(9,y+25,14,4,l); R(9,y+28,14,1,l2); [12,15,18,21].forEach(X=>R(X,y+24,1,4,l2)); R(16,y+20,1,6,t) } }
  if(L.top==='knit'){ for(let i=0;i<4;i++) R(12,y+18+i*2,8,1,i%2?t:a3); R(13,y+16,6,2,a3); R(11,y+25,10,1,a2) }
  if(L.legs==='skirt'&&L.top!=='dress'&&L.top!=='hanbok'&&!robe){ R(10,y+24,12,2,l); R(9,y+26,14,2,l); R(9,y+28,14,1,l2); D([[12,y+26],[15,y+26],[18,y+26],[21,y+26],[12,y+27],[15,y+27],[18,y+27],[21,y+27]],l2) }
  if(L.cape==='cape'||L.cape==='short'){ R(10,y+16,12,2,c); R(15,y+17,2,1,GOLD) }
  if(L.cape==='bag'){ R(12,y+17,1,7,c2); R(19,y+17,1,7,c2) }
  /* ---- 팔 ---- */
  const hold=L.hand!=='none', lift=wave?1:0;
  const arm=(X,dy)=>{ R(X,y+18+dy,2,6,shortSl?sk:sleeveC); if(shortSl) R(X,y+18+dy,2,3,a2); R(X,y+24+dy,2,2,sk) };
  if(sit){ R(9,y+18,2,5,sleeveC); R(10,y+23,3,2,sk); if(!hold){ R(21,y+18,2,5,sleeveC); R(19,y+23,3,2,sk) } else arm(21,0) }
  else{ if(lift){ R(8,y+17,2,3,sleeveC); R(6,y+14+(f>3?1:0),2,4,sleeveC); R(5+(f>3?1:0),y+11+(f>3?1:0),3,3,sk) } else arm(9,st); arm(21,-st) }
  if(L.top==='armor'){ R(8,y+16,4,4,STEEL); R(20,y+16,4,4,STEEL); R(8,y+19,4,1,STEEL2); R(20,y+19,4,1,STEEL2) }

  /* ---- 얼굴 ---- */
  R(9,y+4,14,12,sk); R(10,y+16,12,1,sk); R(13,y+16,6,1,sk2); R(9,y+14,1,2,sk2); R(22,y+14,1,2,sk2);
  if(bald) R(9,y+3,14,2,sk);
  if(L.hat==='elf'){ R(6,y+10,3,2,sk); R(5,y+9,2,2,sk); R(23,y+10,3,2,sk); R(25,y+9,2,2,sk); D([[7,y+11],[24,y+11]],sk2) } else { R(8,y+11,1,3,sk); R(23,y+11,1,3,sk) }
  const ec=L.eyec, ec3=sh(ec,1.45);
  [11,18].forEach((X,i)=>{
    if(L.eye==='none') return;
    if(L.eye==='closed'&&!sleep){ D([[X,y+12],[X+1,y+13],[X+2,y+12]],OUT); return }
    if(blink||L.eye==='smile'){ if(L.eye==='smile'&&!sleep) D([[X,y+12],[X+1,y+11],[X+2,y+12]],OUT); else R(X,y+12,3,1,OUT); return }
    if(L.eye==='round'){ R(X,y+10,3,1,OUT); R(X,y+11,3,3,ec); R(X+1,y+11,1,3,OUT); P(X,y+11,WH); R(X,y+13,3,1,ec3) }
    if(L.eye==='soft'){ R(X,y+11,3,3,ec); R(X+1,y+11,1,2,OUT); P(X,y+11,WH); P(i?X+3:X-1,y+11,OUT); R(X,y+10,3,1,h2) ; R(X,y+13,3,1,ec3) }
    if(L.eye==='sharp'){ R(X,y+11,3,1,OUT); P(i?X+3:X-1,y+10,OUT); R(X,y+12,3,2,ec); P(X+1,y+12,OUT); P(X,y+12,WH) }
    if(L.eye==='sleepy'){ R(X,y+12,3,1,OUT); R(X,y+13,3,1,ec); P(X+1,y+13,OUT) }
    if(L.eye==='dot'){ R(X+(i?0:1),y+11,2,3,OUT); P(X+(i?0:1),y+11,WH) }
    if(L.eye==='cat'){ R(X,y+10,3,1,OUT); P(i?X+3:X-1,y+9,OUT); R(X,y+11,3,3,ec); R(X+1,y+11,1,3,OUT); P(X+2,y+11,WH); P(i?X+3:X-1,y+11,WH) }
    if(L.eye==='big'){ R(X-(i?0:1),y+9,4,1,OUT); R(X-(i?0:1),y+10,4,4,ec); R(X+(i?1:0),y+10,2,3,OUT); R(X-(i?0:1),y+10,1,2,WH); R(X-(i?0:1),y+13,4,1,ec3) }
  });
  const ML='#b5605f';
  if(L.mouth==='none');
  else if(sleep||L.mouth==='small') R(15,y+15,2,1,ML);
  else if(L.mouth==='smile') D([[14,y+14],[15,y+15],[16,y+15],[17,y+14]],ML);
  else if(L.mouth==='open'){ R(14,y+14,4,1,ML); R(15,y+15,2,1,'#ff9d9d') }
  else if(L.mouth==='flat') R(14,y+15,4,1,ML);
  else if(L.mouth==='fang'){ D([[14,y+14],[15,y+15],[16,y+15],[17,y+14]],ML); P(17,y+15,WH) }
  else if(L.mouth==='pout') D([[14,y+15],[15,y+14],[16,y+14],[17,y+15]],ML);
  else D([[13,y+14],[14,y+15],[15,y+14],[16,y+14],[17,y+15],[18,y+14]],ML);
  if(L.face==='blush') D([[10,y+14],[11,y+14],[20,y+14],[21,y+14]],'#ff9d9d');
  if(L.face==='freckle') D([[10,y+14],[12,y+14],[19,y+14],[21,y+14]],sh(sk,.68));
  if(L.face==='scar') D([[20,y+13],[20,y+14],[20,y+15],[19,y+14],[21,y+14]],'#b5605f');
  if(L.face==='tear') P(20,y+14,OUT);
  if(L.face==='band'){ R(9,y+14,4,1,'#f4d8b0'); P(11,y+14,'#c99a68') }
  /* ---- 앞머리 ---- */
  const up=L.bang==='up'||L.bang==='none';
  if(bald){ R(10,y+1,12,3,sk); R(11,y,10,1,sk); R(9,y+2,14,2,sk); R(22,y+4,1,6,sk2) }
  else {
  R(8,y+2,16,5,h); R(10,y,12,2,h); R(9,y+1,14,1,h); R(23,y+3,1,4,h2);
  if(L.back!=='bun'||!up){ R(8,y+6,2,L.back==='short'?5:8,h); R(22,y+6,2,L.back==='short'?5:8,h); R(23,y+6,1,L.back==='short'?5:8,h2) }
  R(11,y+2,6,1,h3); R(10,y+3,3,1,h3);
  if(L.bang==='side'){ R(10,y+7,5,2,h); R(10,y+9,3,1,h); R(19,y+7,3,1,h); D([[15,y+7],[13,y+9]],h2) }
  if(L.bang==='mid'){ R(10,y+7,3,2,h); R(19,y+7,3,2,h); R(15,y+7,2,2,h); D([[13,y+7],[18,y+7]],h2) }
  if(L.bang==='full'){ R(10,y+7,12,2,h); D([[12,y+8],[16,y+8],[20,y+8]],h2) }
  if(L.bang==='part'){ R(10,y+7,4,1,h); R(10,y+8,2,2,h); R(18,y+7,4,1,h); R(20,y+8,2,2,h); R(15,y+4,2,3,sk); D([[14,y+6],[17,y+6]],h2) }
  if(L.bang==='spiky'){ D([[10,y+7],[11,y+7],[11,y+8],[14,y+7],[15,y+7],[15,y+8],[15,y+9],[18,y+7],[19,y+7],[19,y+8],[21,y+7]],h); D([[9,y-1],[13,y-1],[14,y-2],[18,y-1],[19,y-2],[22,y-1]],h) }
  if(L.bang==='cover'){ R(17,y+7,5,7,h); R(18,y+14,3,1,h); R(17,y+7,1,6,h2); R(10,y+7,3,1,h) }
  if(up){ R(10,y+5,12,2,sk); R(9,y+4,14,1,h2) }
  if(L.bang==='curl'){ [[9,7],[12,7],[15,7],[18,7],[21,7]].forEach(([X,v],i)=>{ R(X,y+v-(i%2),2,2,h); P(X+1,y+v+1-(i%2),h2) }); [[8,0],[12,-2],[17,-2],[22,0]].forEach(([X,v])=>R(X,y+v,3,2,h)) }
  }
  if(L.side==='short'){ R(8,y+7,2,6,h); R(22,y+7,2,6,h); R(23,y+7,1,6,h2) }
  if(L.side==='long'){ R(8,y+7,2,14,h); R(22,y+7,2,14,h); R(23,y+7,1,14,h2); P(8,y+20,h2) }
  if(L.side==='curl') for(let i=0;i<5;i++){ R(7+(i%2),y+7+i*3,2,3,i%2?h2:h); R(23-(i%2),y+7+i*3,2,3,i%2?h2:h) }
  /* ---- 눈썹 ---- */
  if(L.brow!=='none') [11,18].forEach((X,i)=>{ const c=h2, q=(n,v)=>P(i?X+2-n:X+n,y+v,c);      /* n: 바깥(0) → 안쪽(2) */
    if(L.brow==='basic') R(X,y+8,3,1,c); if(L.brow==='thick') R(X,y+7,3,2,c);
    if(L.brow==='angry'){ q(0,7); q(1,8); q(2,9) } if(L.brow==='sad'){ q(0,9); q(1,8); q(2,7) } });
  /* ---- 안경 ---- */
  if(L.glass==='round'||L.glass==='square'){ const g=L.glass==='round'?'#c08a22':OUT; [10,17].forEach(X=>{ R(X+(L.glass==='round'?1:0),y+9,L.glass==='round'?3:5,1,g); R(X+(L.glass==='round'?1:0),y+14,L.glass==='round'?3:5,1,g); R(X,y+10,1,4,g); R(X+4,y+10,1,4,g) }); R(15,y+11,2,1,g) }
  if(L.glass==='patch'){ R(17,y+10,5,4,OUT); R(9,y+8,3,1,OUT); R(12,y+9,5,1,OUT); P(22,y+10,OUT) }
  if(L.glass==='goggle'){ R(8,y+4,16,1,OUT); R(10,y+3,5,4,'#c08a22'); R(17,y+3,5,4,'#c08a22'); R(11,y+4,3,2,'#9ff0ff'); R(18,y+4,3,2,'#9ff0ff') }
  /* ---- 머리 장식 ---- */
  switch(L.hat){
    case 'cap': R(9,y-1,14,5,o); R(11,y-2,10,1,o); R(7,y+3,12,2,o2); R(15,y-3,2,1,o2); R(14,y,4,2,t); break;
    case 'beanie': R(9,y-1,14,5,o); R(11,y-3,10,2,o); R(8,y+3,16,2,o2); R(14,y-6,4,4,t); break;
    case 'phones': R(9,y-2,14,2,OUT); R(7,y,2,8,OUT); R(23,y,2,8,OUT); R(6,y+7,3,6,o); R(23,y+7,3,6,o); R(6,y+12,3,1,o2); R(23,y+12,3,1,o2); break;
    case 'bunny': [[10,0],[19,0]].forEach(([X])=>{ R(X,y-9,3,10,WH); R(X+1,y-7,1,7,'#ffb0b8') }); break;
    case 'sprout': R(15,y-3,1,3,o2); R(12,y-4,3,2,o); R(16,y-5,4,2,o); D([[12,y-3],[19,y-4]],o2); break;
    case 'band': R(8,y+5,16,1,o); R(23,y+5,2,3,o2); break;
    case 'star': D([[20,y+2],[19,y+3],[20,y+3],[21,y+3],[20,y+4],[19,y+5],[21,y+5]],o); break;
    case 'ribbon': R(18,y-2,3,4,o); R(23,y-2,3,4,o); R(21,y-1,2,2,o2); break;
    case 'cat': [[8,1],[20,-1]].forEach(([X])=>{ const hc2=bald?o:h; R(X,y-2,4,bald?5:3,hc2); R(X+1,y-4,2,2,hc2); R(X+1,y-2,2,2,'#ffb0b8') }); break;
    case 'witch': R(5,y+3,22,2,o); R(9,y-1,14,4,o); R(11,y-4,10,3,o); R(14,y-7,6,3,o); R(18,y-9,4,3,o); R(9,y+1,14,2,t); R(5,y+4,22,1,o2); break;
    case 'beret': R(8,y-1,15,4,o); R(6,y+1,14,3,o); R(12,y-2,8,1,o); R(14,y-3,1,1,o2); R(7,y+3,14,1,o2); break;
    case 'crown': R(11,y-1,10,2,GOLD); [11,15,20].forEach(X=>P(X,y-2,GOLD)); P(15,y-3,GOLD); P(16,y-2,GOLD); D([[13,y],[18,y]],o); R(11,y+1,10,1,'#c08a22'); break;
    case 'flower': D([[20,y+1],[22,y+1],[21,y],[21,y+2],[19,y+3],[23,y+3],[20,y+4],[22,y+4]],o); D([[21,y+1],[21,y+3],[20,y+3],[22,y+3],[20,y+2],[22,y+2]],o); D([[21,y+2]],GOLD); break;
    case 'santa': R(9,y-1,14,4,o); R(12,y-4,10,3,o); R(18,y-6,6,3,o); R(23,y-4,3,3,WH); R(8,y+2,16,2,WH); break;
    case 'helm': R(8,y,16,3,STEEL); R(10,y-1,12,1,STEEL); R(8,y+2,16,1,STEEL2); R(6,y-3,2,5,o); R(24,y-3,2,5,o); D([[5,y-4],[26,y-4]],o); R(15,y+1,2,2,t); break;
    case 'halo': R(11,y-6,10,1,o); R(11,y-3,10,1,o); R(9,y-5,2,2,o); R(21,y-5,2,2,o); break;
  }
  /* ---- 손에 든 것 ---- */
  const hy=y+24-(sit?0:st);
  switch(L.hand){
    case 'sword': R(24,hy-12,2,12,STEEL); R(25,hy-12,1,12,STEEL2); P(24,hy-13,STEEL); R(22,hy,6,1,GOLD); R(24,hy+1,2,3,WOOD2); break;
    case 'staff': R(24,hy-9,1,15,WOOD); R(25,hy-9,1,15,WOOD2); R(23,hy-13,4,4,'#9ff0ff'); R(24,hy-14,2,6,'#9ff0ff'); P(24,hy-12,WH); break;
    case 'shield': R(20,hy-6,9,10,STEEL); R(21,hy+4,7,2,STEEL); R(23,hy+6,3,1,STEEL); R(21,hy-5,7,8,a); R(22,hy+3,5,2,a); R(24,hy-4,1,9,t); R(22,hy-1,5,1,t); break;
    case 'bell': R(23,hy-1,1,3,WOOD); R(22,hy+2,4,1,GOLD); R(21,hy+3,6,3,GOLD); R(21,hy+6,6,1,'#c08a22'); break;
    case 'harp': R(22,hy-7,2,11,'#e0b030'); R(24,hy-7,4,2,'#e0b030'); R(28,hy-5,1,4,'#e0b030'); R(24,hy+2,4,2,'#c08a22'); R(27,hy-1,1,3,'#c08a22'); D([[25,hy-5],[25,hy-3],[25,hy-1],[25,hy+1],[26,hy-4],[26,hy-2],[26,hy]],WH); break;
    case 'rod': for(let i=0;i<15;i++) P(23+(i>>1),hy+2-i,i<4?WOOD2:WOOD); R(30,hy-12,1,9,WH); R(29,hy-3,2,2,'#d0344f'); break;
    case 'pick': R(24,hy-8,1,13,WOOD); R(20,hy-10,9,2,STEEL2); D([[19,hy-9],[29,hy-9],[19,hy-8],[29,hy-8]],STEEL2); R(23,hy-10,3,3,STEEL); break;
    case 'book': R(20,hy-3,8,8,o); R(21,hy-2,6,6,'#f4f1e6'); R(23,hy-3,1,8,o2); R(25,hy,2,1,'#b9b0a0'); break;
    case 'flower': R(23,hy-1,2,5,'#2f7a4d'); [[21,-5],[25,-5],[23,-7]].forEach(([X,v],i)=>{ R(X,hy+v,3,3,i===1?t:o); P(X+1,hy+v+1,GOLD) }); R(22,hy-2,4,1,'#4faa62'); R(22,hy+1,4,2,WH); break;
    case 'balloon': R(23,hy-12,1,13,'#cfd8e8'); R(20,hy-21,7,8,o); R(21,hy-22,5,10,o); R(22,hy-20,1,2,WH); R(23,hy-12,1,1,o2); break;
    case 'teddy': R(20,hy-5,7,6,'#b9824e'); R(19,hy-7,2,2,'#b9824e'); R(26,hy-7,2,2,'#b9824e'); R(21,hy+1,5,5,'#b9824e'); R(22,hy-2,3,2,'#e8c79a'); D([[21,hy-4],[25,hy-4],[23,hy-2]],OUT); R(22,hy+1,3,1,o); break;
    case 'bread': R(20,hy-1,8,4,'#d99a4e'); R(21,hy-2,6,1,'#e8b46a'); D([[22,hy],[24,hy],[26,hy]],'#a86a2c'); break;
    case 'umbrella': R(24,hy-14,1,18,WOOD2); R(18,hy-16,13,3,o); R(20,hy-18,9,2,o); R(23,hy-19,3,1,o); D([[18,hy-13],[22,hy-13],[26,hy-13],[30,hy-13]],o2); break;
    case 'lantern': R(23,hy,2,2,OUT); R(21,hy+2,6,1,WOOD2); R(22,hy+3,4,4,'#ffe27a'); R(23,hy+4,2,2,WH); R(21,hy+7,6,1,WOOD2); break;
    case 'cup': R(21,hy-2,5,5,WH); R(26,hy-1,1,3,WH); R(22,hy-2,3,1,WOOD2); D([[23,hy-4-(f>3?1:0)],[24,hy-5-(f>3?1:0)]],'#cfd8e8'); break;
  }
  if(hold) R(21,hy,2,2,sk);
  /* ---- 외곽선 ---- */
  const S=B.slice(), at=(x,yy)=>x>=0&&x<W&&yy>=0&&yy<H&&S[yy*W+x];
  for(let j=0;j<H;j++) for(let i=0;i<W;i++) if(!S[j*W+i]&&(at(i-1,j)||at(i+1,j)||at(i,j-1)||at(i,j+1))) B[j*W+i]=OUT;
  if(sleep){ const z=f>3?1:0; [[27,y-2-z],[31,y-7-z]].forEach(([X,Y],i)=>{ const n=i?4:3; R(X,Y,n,1,'#5a77ff'); R(X,Y+n-1,n,1,'#5a77ff'); for(let k=0;k<n;k++) P(X+n-1-k,Y+k,'#5a77ff') }) }
  return B;
}
function draw(cv,look,opt){ if(cv.width!==W) cv.width=W; if(cv.height!==H) cv.height=H; const x=cv.getContext('2d'), B=raster(look,opt), im=x.createImageData(W,H), flip=opt&&opt.flip;
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){ const c=B[j*W+(flip?W-1-i:i)]; if(!c) continue; const p=(j*W+i)*4, v=rgb(c); im.data[p]=v[0]; im.data[p+1]=v[1]; im.data[p+2]=v[2]; im.data[p+3]=255 } x.putImageData(im,0,0) }
const pick=a=>a[Math.floor(Math.random()*a.length)];
function random(){ const o={}; for(const k in PARTS) o[k]=pick(PARTS[k].o)[0]; for(const k in COLS) o[k]=pick(COLS[k].l); if(Math.random()<.5) o.cape='none'; if(Math.random()<.4) o.glass='none'; if(Math.random()<.8) o.hairb=''; if(Math.random()<.5) o.side='none'; if(o.back==='none') o.back='short'; if(o.bang==='none') o.bang='mid'; o.skin=pick(COLS.skin.l.slice(0,7)); return o }
const cache=new Map();
function url(look,opt){ const L=norm(look), o={pose:(opt&&opt.pose)||'stand',flip:!!(opt&&opt.flip),f:((opt&&opt.f)|0)%8}, k=JSON.stringify([L,o]); let u=cache.get(k); if(!u){ const c=document.createElement('canvas'); draw(c,L,o); u=c.toDataURL('image/png'); if(cache.size>200) cache.clear(); cache.set(k,u) } return u }
window.HW_DOT={W,H,PARTS,COLS,DEF,BLANK,norm,draw,random,url};
})();
