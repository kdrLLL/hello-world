/* =====================================================
   HELLO WORLD — 펫 (커스텀 동반자)
   ─ 종 5가지 · 크기 · 몸 색 · 보조 색 · 무늬(색) · 눈 모양 · 눈 색 · 볼 · 장신구 2개 · 이름을 (색은 직접 고르기 가능) 마음대로 골라 꾸밈
   ─ 하루 3번 간식을 주면 유대감이 오르고, 유대 레벨(최대 10)만큼 탐사 시간이 줄어듦 (레벨당 1%)
   ─ 펫 정보는 캐릭터 꾸미기(HW_LOOK)에 같이 저장 → 진행 저장 · 프로필 · 파티 전투에서 다른 사람에게도 보임
   ─ 그림은 선 + 단색 면만 사용 (그라데이션 · 망점 무늬 없음)
   열기: 지도 › 펫 보육실, 또는 window.HW_PET.open()
   의존: game.js(HW_API) · art.js(HW_LOOK) · hw-core.js(HW)
===================================================== */
(function(){
'use strict';
if(window.HW_PET) return;
const API=window.HW_API, HW=window.HW;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=m=>{ try{ API.toast(m) }catch(e){} };
const SFX=n=>{ try{ window.SFX&&window.SFX(n) }catch(e){} };
const kday=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);

/* ---------------- 선택지 ---------------- */
const SPECIES=[
  ['owl','눈솜 부엉이','둥글고 폭신한 부엉이. 날개 끝에 깃털 무늬가 있어요.'],
  ['sheep','별구름 양','구름처럼 부푼 털 속에 작은 별이 숨어 있는 양.'],
  ['lion','별갈기 사자','불꽃처럼 일렁이는 갈기를 가진 아기 사자.'],
  ['cat','그림자 고양이','큰 머리에 작은 몸. 어둠 속에서도 눈만은 반짝여요.'],
  ['fluff','솜털 고양이','볼이 몽실몽실한 하얀 고양이. 낮잠을 제일 좋아해요.']
];
const BODY=['#f5efe2','#e9ecf2','#cfc6e8','#b9a3d9','#8fa6c9','#3a3f5c','#1f2130','#e8b7a0','#d9c38a','#a7c7a2','#f6c9d4','#e58a9b','#c8503f','#e79a4c','#f2d16b','#8cc7b5','#4f8f8a','#7ab8e0','#4d6fb8','#8a5a3c','#9a9aa2'];
/* 색은 #rrggbb 형식이면 무엇이든 가능 (직접 고르기) */
const HEX=/^#[0-9a-f]{6}$/i, col=(v,d)=>typeof v==='string'&&HEX.test(v)?v.toLowerCase():d;
const EYEC=['#f2b23a','#ffd54a','#7fd3ff','#d0344f','#7dd3c0','#2a2a35','#c9a2ff','#f58fb0','#5fae5a','#ffffff'];
const PATTERN=[['none','없음'],['star','별 무늬'],['patch','반점'],['stripe','줄무늬'],['feather','깃털 끝'],['dots','물방울'],['heart','하트'],['belly','배 색'],['moon','초승달'],['sock','양말']];
const EYES=[['round','동그란 눈'],['sleepy','졸린 눈'],['star','별 눈'],['mono','외눈'],['dot','점 눈'],['happy','웃는 눈'],['heart','하트 눈'],['odd','오드아이'],['sharp','새침한 눈']];
const ACC=[['none','없음'],['crown','작은 왕관'],['bell','방울 리본'],['scarf','목도리'],['brooch','별 브로치'],['flower','꽃'],['umbrella','우산'],['glasses','안경'],['cape','망토'],['hat','마녀 모자'],['santa','산타 모자'],['halo','천사 고리'],['sprout','새싹'],['pearl','진주 목걸이'],['bag','탐사 가방']];
const CHEEK=[['none','없음'],['blush','발그레'],['swirl','동글 볼'],['freckle','주근깨']];
const SIZE=[['s','작게'],['m','보통'],['l','크게']], SIZE_K={s:.82,m:1,l:1.1};
const ACC_C=['#d0344f','#f2b23a','#3f8aa6','#7dd3c0','#ffffff','#1d3ce0','#6a4fb3','#2f7a4d','#f58fb0','#2a2a35'];
const DEF={sp:'owl',c:'#f5efe2',pt:'feather',ey:'round',ec:'#f2b23a',acc:'none',ac:'#d0344f',acc2:'none',ac2:'#f2b23a',c2:'',pc:'',ec2:'#7fd3ff',ck:'none',ckc:'#f2a7a7',sz:'m',nm:'',bond:0,fed:null};
const FOOD=['당근','감자','토마토','옥수수','딸기','양배추','유리피라미','이끼붕어','백화송사리','버섯','약초'];
const FEED_MAX=3;

/* ---------------- 상태 (HW_LOOK.pet) ---------------- */
const look=()=>{ try{ return window.HW_LOOK?window.HW_LOOK.get():{} }catch(e){ return {} } };
const pick=(v,list,d)=>list.some(x=>(Array.isArray(x)?x[0]:x)===v)?v:d;
function norm(p){ if(!p||typeof p!=='object') return null; return {
  sp:pick(p.sp,SPECIES,DEF.sp), c:col(p.c,DEF.c), c2:col(p.c2,''), pc:col(p.pc,''), ec2:col(p.ec2,DEF.ec2), ck:pick(p.ck,CHEEK,'none'), ckc:col(p.ckc,DEF.ckc), sz:pick(p.sz,SIZE,'m'), acc2:pick(p.acc2,ACC,'none'), ac2:col(p.ac2,DEF.ac2), pt:pick(p.pt,PATTERN,DEF.pt), ey:pick(p.ey,EYES,DEF.ey), ec:col(p.ec,DEF.ec),
  acc:pick(p.acc,ACC,DEF.acc), ac:col(p.ac,DEF.ac), nm:String(p.nm||'').slice(0,10), bond:Math.max(0,Math.min(999,+p.bond||0)),
  fed:p.fed&&typeof p.fed==='object'?{d:String(p.fed.d||''),n:+p.fed.n||0}:null } }
const pet=()=>norm(look().pet);
function save(p){ try{ const L=look(); window.HW_LOOK.set({...L,pet:p?norm(p):null}); window.HW_refreshArt&&window.HW_refreshArt(); HW.savePlayer&&setTimeout(()=>HW.savePlayer(),300) }catch(e){ console.warn('[HW] 펫 저장 실패',e) } }
const lvOf=p=>p?Math.min(10,Math.floor((p.bond||0)/100)+1):0;
const fedToday=p=>p&&p.fed&&p.fed.d===kday()?p.fed.n:0;

/* ---------------- 그림 ---------------- */
const INK='#1b1b22';
const dark=c=>{ const n=parseInt(c.slice(1),16), r=n>>16, g=n>>8&255, b=n&255; return (r*299+g*587+b*114)/1000<110 };
const shade=(c,k)=>{ const n=parseInt(c.slice(1),16); let r=n>>16, g=n>>8&255, b=n&255; r=Math.round(r*k); g=Math.round(g*k); b=Math.round(b*k); return '#'+[r,g,b].map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('') };
const star=(x,y,r,f)=>{ let d=''; for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, rr=i%2?r*.45:r; d+=(i?'L':'M')+(x+Math.cos(a)*rr).toFixed(1)+' '+(y+Math.sin(a)*rr).toFixed(1) } return `<path d="${d}Z" fill="${f}"/>` };
/* 종마다: 몸 그림 · 눈 위치 · 장신구 위치 */
const SP={
  owl:{
    body:(c,s)=>`<path d="M100 32 C142 32 160 64 160 104 C160 150 136 176 100 176 C64 176 40 150 40 104 C40 64 58 32 100 32Z" fill="${c}" stroke="${INK}" stroke-width="5"/>
      <path d="M46 98 C30 120 34 150 52 166 C58 144 60 122 56 100Z" fill="${s}" stroke="${INK}" stroke-width="4"/><path d="M154 98 C170 120 166 150 148 166 C142 144 140 122 144 100Z" fill="${s}" stroke="${INK}" stroke-width="4"/>
      <path d="M94 92 L100 102 L106 92Z" fill="${INK}"/><path d="M78 174 L76 186 M90 176 L90 188 M110 176 L110 188 M122 174 L124 186" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
    eyes:[[78,80],[122,80]], er:12, mono:[100,80], head:[100,34], neck:[100,118], chest:[100,136], side:[146,48],
    feather:`<g fill="${INK}"><path d="M46 140 l8 -4 l-2 8z"/><path d="M50 154 l8 -4 l-2 8z"/><path d="M154 140 l-8 -4 l2 8z"/><path d="M150 154 l-8 -4 l2 8z"/><path d="M84 52 q4 -3 8 0"/><path d="M108 52 q4 -3 8 0"/></g>`
  },
  sheep:{
    body:(c,s)=>`<g fill="${c}" stroke="${INK}" stroke-width="5">${[[64,92,30],[100,76,34],[136,92,30],[60,128,30],[140,128,30],[80,152,28],[120,152,28],[100,120,40]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
      <g fill="${c}">${[[64,92,26],[100,76,30],[136,92,26],[60,128,26],[140,128,26],[80,152,24],[120,152,24],[100,120,38]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
      <path d="M58 82 C40 86 36 104 46 112 C54 104 60 96 64 90Z M142 82 C160 86 164 104 154 112 C146 104 140 96 136 90Z" fill="${s}" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="100" cy="104" rx="30" ry="24" fill="${shade(c,1.12)}" stroke="${INK}" stroke-width="4"/>
      <path d="M94 116 q6 5 12 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M86 178 v8 M114 178 v8" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
    eyes:[[88,102],[112,102]], er:7, mono:[100,100], head:[100,44], neck:[100,132], chest:[100,150], side:[150,56]
  },
  lion:{
    body:(c,s)=>{ const m=Array.from({length:14},(_,i)=>{ const a=-Math.PI/2+i*Math.PI*2/14, r1=44, r2=58+(i%2?0:6); return `${i?'L':'M'}${(96+Math.cos(a-.12)*r1).toFixed(1)} ${(88+Math.sin(a-.12)*r1).toFixed(1)} Q${(96+Math.cos(a)*r2).toFixed(1)} ${(88+Math.sin(a)*r2).toFixed(1)} ${(96+Math.cos(a+.12)*r1).toFixed(1)} ${(88+Math.sin(a+.12)*r1).toFixed(1)}` }).join(' ');
      return `<path d="M150 150 C176 150 180 120 168 108" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><path d="M166 100 C176 96 184 106 176 114 C170 118 162 112 166 100Z" fill="${s}" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="116" cy="146" rx="48" ry="30" fill="${c}" stroke="${INK}" stroke-width="5"/><path d="M84 168 v14 M104 172 v12 M132 172 v12 M150 166 v14" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M84 168 v14 M104 172 v12 M132 172 v12 M150 166 v14" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
      <path d="${m}Z" fill="${s}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="96" cy="92" r="36" fill="${c}" stroke="${INK}" stroke-width="5"/><path d="M66 64 l-6 -14 l16 8z M126 64 l6 -14 l-16 8z" fill="${c}" stroke="${INK}" stroke-width="4"/>
      <path d="M90 104 l6 6 l6 -6z" fill="${INK}"/>` },
    eyes:[[82,92],[110,92]], er:9, mono:[96,90], head:[96,42], neck:[96,126], chest:[118,146], side:[150,52]
  },
  cat:{
    body:(c,s)=>`<path d="M118 164 C150 168 160 150 156 128" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M72 120 C68 150 72 176 100 176 C128 176 132 150 128 120Z" fill="${s}" stroke="${INK}" stroke-width="5"/>
      <path d="M86 176 v10 M114 176 v10" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
      <path d="M48 60 L54 18 L82 44 C94 40 106 40 118 44 L146 18 L152 60 C164 80 160 112 140 124 C116 138 84 138 60 124 C40 112 36 80 48 60Z" fill="${c}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M60 30 L64 48 L74 42Z M140 30 L136 48 L126 42Z" fill="${shade(c,dark(c)?1.6:.82)}"/>
      <path d="M40 92 h-16 M40 100 h-14 M160 92 h16 M160 100 h14" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/>`,
    eyes:[[80,88],[120,88]], er:10, mono:[100,86], head:[100,22], neck:[100,128], chest:[100,150], side:[152,36]
  },
  fluff:{
    body:(c,s)=>`<path d="M136 156 C166 160 176 130 160 116 C156 130 150 140 136 142" fill="${c}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M58 128 C52 160 70 178 100 178 C130 178 148 160 142 128Z" fill="${c}" stroke="${INK}" stroke-width="5"/>
      <path d="M56 64 L60 28 L86 50 C96 48 104 48 114 50 L140 28 L144 64 C156 76 158 92 150 104 C156 110 150 120 142 120 C130 132 70 132 58 120 C50 120 44 110 50 104 C42 92 44 76 56 64Z" fill="${c}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
      <path d="M64 38 L68 54 L78 48Z M136 38 L132 54 L122 48Z" fill="${s}"/>
      <ellipse cx="72" cy="104" rx="9" ry="5" fill="#f2a7a7" opacity=".7"/><ellipse cx="128" cy="104" rx="9" ry="5" fill="#f2a7a7" opacity=".7"/>
      <path d="M96 100 q4 4 8 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M84 178 v8 M116 178 v8" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
    eyes:[[80,88],[120,88]], er:9, mono:[100,86], head:[100,30], neck:[100,124], chest:[100,150], side:[150,44]
  }
};
const heartP=(x,y,r,f)=>`<path d="M${x} ${y+r} C${x-r*1.6} ${y-r*.1} ${x-r*.9} ${y-r*1.1} ${x} ${y-r*.3} C${x+r*.9} ${y-r*1.1} ${x+r*1.6} ${y-r*.1} ${x} ${y+r}Z" fill="${f}"/>`;
function patternSVG(p,D){
  const ink=p.pc||(dark(p.c)?shade(p.c,2.2):INK), light=p.pc||(dark(p.c)?'#fff4c2':shade(p.c,.7)), [X,Y]=D.chest;
  if(p.pt==='dots') return `<g fill="${light}">${[[-26,-6,6],[24,-4,5],[-8,10,5],[14,16,6],[-24,18,4]].map(([a,b,r])=>`<circle cx="${X+a}" cy="${Y+b}" r="${r}"/>`).join('')}</g>`;
  if(p.pt==='heart') return heartP(X-20,Y+2,9,light)+heartP(X+22,Y+12,7,light)+heartP(X+4,Y-6,5,light);
  if(p.pt==='belly') return `<ellipse cx="${X}" cy="${Y+6}" rx="26" ry="20" fill="${light}"/>`;
  if(p.pt==='moon') return `<path d="M${X+6} ${Y-14} A16 16 0 1 0 ${X+6} ${Y+18} A12 12 0 1 1 ${X+6} ${Y-14}Z" fill="${light}"/>`;
  if(p.pt==='sock') return `<g fill="${light}" stroke="${INK}" stroke-width="3"><rect x="${X-24}" y="168" width="14" height="16" rx="5"/><rect x="${X+10}" y="168" width="14" height="16" rx="5"/></g>`;
  if(p.pt==='star') return star(D.chest[0]-24,D.chest[1]-2,7,light)+star(D.chest[0]+26,D.chest[1]+10,5,light)+star(D.chest[0]+4,D.chest[1]+20,4,light);
  if(p.pt==='patch') return `<g fill="${p.pc||shade(p.c,dark(p.c)?1.5:.78)}"><ellipse cx="${D.chest[0]-22}" cy="${D.chest[1]}" rx="14" ry="10"/><ellipse cx="${D.chest[0]+24}" cy="${D.chest[1]+12}" rx="10" ry="8"/></g>`;
  if(p.pt==='stripe') return `<g stroke="${p.pc||shade(p.c,dark(p.c)?1.6:.72)}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M${D.chest[0]-30} ${D.chest[1]-6} q10 -6 20 0"/><path d="M${D.chest[0]+10} ${D.chest[1]-6} q10 -6 20 0"/><path d="M${D.chest[0]-14} ${D.chest[1]+12} q14 -6 28 0"/></g>`;
  if(p.pt==='feather') return D.feather?D.feather.replace(/fill="#1b1b22"/,`fill="${ink}"`):`<g fill="${ink}"><path d="M${D.chest[0]-26} ${D.chest[1]} l8 -4 l-2 8z"/><path d="M${D.chest[0]+26} ${D.chest[1]} l-8 -4 l2 8z"/></g>`;
  return '';
}
function eyesSVG(p,D){
  const r=D.er, ec=p.ec, lid=dark(p.c)?'#fff':INK;
  if(p.ey==='mono'){ const [x,y]=D.mono; return `<circle cx="${x}" cy="${y}" r="${r*1.9}" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="${x}" cy="${y}" r="${r*1.2}" fill="${ec}"/><circle cx="${x}" cy="${y}" r="${r*.5}" fill="${INK}"/><circle cx="${x-r*.5}" cy="${y-r*.6}" r="${r*.3}" fill="#fff"/>` }
  return D.eyes.map(([x,y],i)=>{ const ec=p.ey==='odd'&&i?p.ec2:p.ec;
    if(p.ey==='happy') return `<path d="M${x-r} ${y+r*.4} q${r} ${-r*1.3} ${r*2} 0" fill="none" stroke="${lid}" stroke-width="4" stroke-linecap="round"/>`;
    if(p.ey==='heart') return heartP(x,y,r*.95,ec);
    if(p.ey==='sharp') return `<path d="M${x-r} ${y-r*.3} L${x+r} ${y-r*.3} Q${x+r} ${y+r} ${x} ${y+r} Q${x-r} ${y+r} ${x-r} ${y-r*.3}Z" fill="${ec}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="${x}" cy="${y+r*.3}" rx="${r*.28}" ry="${r*.5}" fill="${INK}"/>`;
    if(p.ey==='sleepy') return `<path d="M${x-r} ${y} q${r} ${r*.9} ${r*2} 0" fill="none" stroke="${lid}" stroke-width="4" stroke-linecap="round"/>`;
    if(p.ey==='star') return star(x,y,r*1.05,ec);
    if(p.ey==='dot') return `<circle cx="${x}" cy="${y}" r="${r*.45}" fill="${lid}"/>`;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${ec}" stroke="${INK}" stroke-width="3"/><ellipse cx="${x}" cy="${y}" rx="${r*.35}" ry="${r*.7}" fill="${INK}"/><circle cx="${x-r*.35}" cy="${y-r*.4}" r="${r*.25}" fill="#fff"/>`;
  }).join('');
}
function accSVG(p,D){
  const a=p.ac;
  if(p.acc==='glasses'){ const E=D.eyes, r=D.er*1.5; return `<g fill="none" stroke="${a}" stroke-width="4">${E.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}<path d="M${E[0][0]+r} ${E[0][1]} L${E[1][0]-r} ${E[1][1]}"/></g>` }
  if(p.acc==='hat'){ const [x,y]=D.head; return `<g fill="${a}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M${x-18} ${y+2} L${x+4} ${y-34} L${x+18} ${y+2}Z"/><ellipse cx="${x}" cy="${y+4}" rx="32" ry="7"/></g><path d="M${x-15} ${y-3} L${x+16} ${y-3}" stroke="#f2c14e" stroke-width="5"/>` }
  if(p.acc==='santa'){ const [x,y]=D.head; return `<path d="M${x-22} ${y+4} Q${x-10} ${y-34} ${x+26} ${y-14} L${x+20} ${y+4}Z" fill="${a}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="${x-26}" y="${y}" width="52" height="11" rx="5" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${x+27}" cy="${y-13}" r="7" fill="#fff" stroke="${INK}" stroke-width="3"/>` }
  if(p.acc==='halo'){ const [x,y]=D.head; return `<ellipse cx="${x}" cy="${y-16}" rx="24" ry="7" fill="none" stroke="${INK}" stroke-width="8"/><ellipse cx="${x}" cy="${y-16}" rx="24" ry="7" fill="none" stroke="${a}" stroke-width="4"/>` }
  if(p.acc==='sprout'){ const [x,y]=D.head; return `<path d="M${x} ${y+4} V${y-14}" stroke="${INK}" stroke-width="4"/><path d="M${x} ${y-12} C${x-4} ${y-26} ${x-20} ${y-26} ${x-22} ${y-22} C${x-20} ${y-10} ${x-8} ${y-8} ${x} ${y-12}Z M${x} ${y-12} C${x+4} ${y-26} ${x+20} ${y-26} ${x+22} ${y-22} C${x+20} ${y-10} ${x+8} ${y-8} ${x} ${y-12}Z" fill="${a}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` }
  if(p.acc==='pearl'){ const [x,y]=D.neck; return `<g fill="${a}" stroke="${INK}" stroke-width="2">${[-28,-19,-10,0,10,19,28].map(k=>`<circle cx="${x+k}" cy="${(y+10-Math.abs(k)*.35).toFixed(1)}" r="5"/>`).join('')}</g>` }
  if(p.acc==='bag'){ const [x,y]=D.chest; return `<path d="M${x-34} ${y-28} L${x+22} ${y+14}" stroke="${INK}" stroke-width="5"/><rect x="${x+8}" y="${y+4}" width="32" height="24" rx="5" fill="${a}" stroke="${INK}" stroke-width="3"/><path d="M${x+8} ${y+13} h32" stroke="${INK}" stroke-width="3"/><circle cx="${x+24}" cy="${y+16}" r="3" fill="#f2c14e"/>` }
  if(p.acc==='crown'){ const [x,y]=D.head; return `<path d="M${x-16} ${y+6} L${x-16} ${y-10} L${x-8} ${y-2} L${x} ${y-14} L${x+8} ${y-2} L${x+16} ${y-10} L${x+16} ${y+6}Z" fill="#f2c14e" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="${x}" cy="${y-1}" r="3" fill="${a}"/>` }
  if(p.acc==='bell'){ const [x,y]=D.neck; return `<path d="M${x-22} ${y-6} L${x-4} ${y} L${x-22} ${y+8}Z M${x+22} ${y-6} L${x+4} ${y} L${x+22} ${y+8}Z" fill="${a}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="${x}" cy="${y+8}" r="8" fill="#f2c14e" stroke="${INK}" stroke-width="3"/><path d="M${x-4} ${y+10} h8" stroke="${INK}" stroke-width="2"/>` }
  if(p.acc==='scarf'){ const [x,y]=D.neck; return `<path d="M${x-34} ${y-6} Q${x} ${y+10} ${x+34} ${y-6} L${x+34} ${y+4} Q${x} ${y+20} ${x-34} ${y+4}Z" fill="${a}" stroke="${INK}" stroke-width="3"/><path d="M${x+18} ${y+6} l6 22 l10 -4 l-6 -20" fill="${a}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M${x-26} ${y+2} h6 M${x-12} ${y+6} h6 M${x+2} ${y+7} h6" stroke="#fff" stroke-width="3" opacity=".8"/>` }
  if(p.acc==='brooch'){ const [x,y]=D.neck; return `<circle cx="${x}" cy="${y+6}" r="11" fill="${a}" stroke="${INK}" stroke-width="3"/>`+star(x,y+6,7,'#fff4c2') }
  if(p.acc==='flower'){ const [x,y]=D.side; return `<g stroke="${INK}" stroke-width="3">${[0,72,144,216,288].map(d=>{ const r=d*Math.PI/180; return `<circle cx="${(x+Math.cos(r)*8).toFixed(1)}" cy="${(y+Math.sin(r)*8).toFixed(1)}" r="7" fill="${a}"/>` }).join('')}<circle cx="${x}" cy="${y}" r="5" fill="#f2c14e"/></g>` }
  if(p.acc==='umbrella'){ const x=44, y=38; return `<path d="M${x+2} ${y} L${x+10} ${y+46} q2 6 8 2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M${x-26} ${y+8} Q${x} ${y-30} ${x+30} ${y-4} Q${x+18} ${y-4} ${x+12} ${y+2} Q${x+2} ${y-4} ${x-8} ${y+4} Q${x-18} ${y-2} ${x-26} ${y+8}Z" fill="${a}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` }
  return '';
}
/* 망토는 몸 뒤에 */
function capeSVG(p,D){ const c=p.acc==='cape'?p.ac:p.acc2==='cape'?p.ac2:''; if(!c) return ''; const [x,y]=D.neck; return `<path d="M${x-30} ${y-10} C${x-70} ${y+20} ${x-76} ${y+50} ${x-66} ${y+66} L${x+66} ${y+66} C${x+76} ${y+50} ${x+70} ${y+20} ${x+30} ${y-10}Z" fill="${c}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>` }
function cheekSVG(p,D){ if(p.ck==='none') return ''; const r=D.er, E=D.eyes;
  return E.map(([x,y],i)=>{ const X=x+(i?1:-1)*r*.9, Y=y+r*1.9; if(p.ck==='blush') return `<ellipse cx="${X}" cy="${Y}" rx="${r}" ry="${r*.55}" fill="${p.ckc}"/>`; if(p.ck==='swirl') return `<circle cx="${X}" cy="${Y}" r="${r*.7}" fill="none" stroke="${p.ckc}" stroke-width="3"/><circle cx="${X}" cy="${Y}" r="${r*.25}" fill="${p.ckc}"/>`;
    return `<g fill="${p.ckc}"><circle cx="${X-4}" cy="${Y-2}" r="2"/><circle cx="${X+3}" cy="${Y-3}" r="2"/><circle cx="${X}" cy="${Y+3}" r="2"/></g>` }).join('') }
function svg(p0,opt){
  const p=norm(p0)||DEF, D=SP[p.sp]||SP.owl, sec=p.c2||shade(p.c,dark(p.c)?1.45:.82);
  let body=D.body(p.c,sec); if(dark(p.c)) body=body.replace(/"#1b1b22"/g,'"#8d92b4"');   /* 어두운 몸이면 선을 밝게 — 부리 · 입 · 다리가 묻히지 않게 */
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 212 212" class="hwpet-svg" role="img" aria-label="${esc(p.nm||'펫')}">${opt&&opt.shadow===false?'':'<ellipse cx="100" cy="190" rx="56" ry="7" fill="#000" opacity=".16"/>'}<g transform="translate(100 188) scale(${SIZE_K[p.sz]}) translate(-100 -188)">${capeSVG(p,D)}${body}${patternSVG(p,D)}${cheekSVG(p,D)}${eyesSVG(p,D)}${accSVG(p,D)}${p.acc2!=='none'&&p.acc2!==p.acc?accSVG({...p,acc:p.acc2,ac:p.ac2},D):''}</g></svg>`;
}

/* ---------------- 대사 ---------------- */
const LINES={
  0:['…(경계하며 바라본다)','(조심스럽게 냄새를 맡는다)'],
  3:['(손에 머리를 부빈다)','(꼬리 · 날개를 흔든다)','(작게 울며 따라온다)'],
  6:['(무릎 위로 올라와 눕는다)','(오늘 있었던 일을 들어 주는 것 같다)','(신이 나서 빙글빙글 돈다)'],
  9:['(당신이 돌아오자 제일 먼저 달려온다)','(곁에서 잠들어 있다. 숨소리가 고르다)','(당신 이름을 부르는 것처럼 운다)']
};
const lineOf=p=>{ const lv=lvOf(p), k=lv>=9?9:lv>=6?6:lv>=3?3:0; const L=LINES[k]; return L[Math.floor(Math.random()*L.length)] };

/* ---------------- 창 ---------------- */
const W={open:false,draft:null,tab:'look'};
function el(){ let e=$('#hwPet'); if(!e){ e=document.createElement('div'); e.id='hwPet'; e.className='hwpet'; e.setAttribute('role','dialog'); e.setAttribute('aria-modal','true'); e.setAttribute('aria-label','펫'); e.hidden=true; document.body.appendChild(e) } return e }
function open(){ W.open=true; W.draft=pet()||{...DEF}; W.isNew=!pet(); render(); el().hidden=false; document.body.classList.add('hw-lockdlg') }
function close(){ W.open=false; el().hidden=true; document.body.classList.remove('hw-lockdlg') }
const chips=(key,list,cur)=>`<div class="hwpet-chips" role="group">${list.map(([v,l])=>`<button type="button" class="${v===cur?'on':''}" aria-pressed="${v===cur}" data-petset="${key}:${v}">${esc(l)}</button>`).join('')}</div>`;
const sw=(key,list,cur)=>`<div class="hwpet-sw" role="group">${list.map(c=>`<button type="button" class="${c===cur?'on':''}" aria-pressed="${c===cur}" aria-label="${c}" style="--c:${c}" data-petset="${key}:${c}"></button>`).join('')}<label class="hwpet-pick ${cur&&!list.includes(cur)?'on':''}" title="색 직접 고르기"><input type="color" data-petcol="${key}" value="${cur||'#ffffff'}" aria-label="색 직접 고르기"><span>직접</span></label></div>`;
const auto=(key,cur)=>`<button type="button" class="hwpet-auto ${cur?'':'on'}" aria-pressed="${!cur}" data-petset="${key}:">자동</button>`;
function foods(){ let inv={}; try{ inv=API.getState().inv||{} }catch(e){} return FOOD.filter(f=>(inv[f]||0)>0).map(f=>[f,inv[f]]) }
function render(){
  const e=el(), d=W.draft, cur=pet(), lv=lvOf(cur), fed=fedToday(cur), sp=SPECIES.find(x=>x[0]===d.sp);
  const fd=foods();
  e.innerHTML=`<div class="hwpet-card">
    <header class="hwpet-h"><div><small class="eyebrow">PET NURSERY · 펫 보육실</small><b>${cur?esc(cur.nm||'이름 없는 펫'):'새 펫 맞이하기'}</b></div><button type="button" class="hwpet-x" data-petx aria-label="닫기">✕</button></header>
    <div class="hwpet-body">
      <section class="hwpet-stage"><div class="hwpet-fig" data-petpat>${svg(d)}</div><p class="hwpet-say" id="hwPetSay">${cur?esc(lineOf(cur)):'어떤 친구를 맞이할까요?'}</p>
        ${cur?`<div class="hwpet-bond"><span>유대 Lv.${lv}</span><i><em style="width:${lv>=10?100:(cur.bond%100)}%"></em></i><small>${lv>=10?'최대':`${cur.bond%100} / 100`}</small></div>
        <p class="hwpet-buff">효과 · 탐사 시간 ${lv}% 단축 (단체 원정에도 적용)</p>
        <div class="hwpet-feed"><small>간식 주기 · 오늘 ${fed}/${FEED_MAX}</small><div>${fd.length?fd.map(([f,n])=>`<button type="button" class="btn sm" data-petfeed="${esc(f)}" ${fed>=FEED_MAX?'disabled':''}>${esc(f)} <span class="mono">×${n}</span></button>`).join(''):'<span class="hwpet-mut">작물 · 물고기 · 버섯 · 약초를 간식으로 줄 수 있어요</span>'}</div></div>`:''}
      </section>
      <section class="hwpet-opts">
        <div class="hwpet-row"><label>종</label>${chips('sp',SPECIES.map(x=>[x[0],x[1]]),d.sp)}<p class="hwpet-mut">${esc(sp?sp[2]:'')}</p></div>
        <div class="hwpet-row"><label>크기</label>${chips('sz',SIZE,d.sz)}</div>
        <div class="hwpet-row"><label>몸 색</label>${sw('c',BODY,d.c)}</div>
        <div class="hwpet-row"><label>보조 색 · 날개 · 갈기 · 귀 ${auto('c2',d.c2)}</label>${sw('c2',BODY,d.c2)}</div>
        <div class="hwpet-row"><label>무늬</label>${chips('pt',PATTERN,d.pt)}${d.pt!=='none'?`<span class="hwpet-mut">무늬 색 ${auto('pc',d.pc)}</span>${sw('pc',BODY,d.pc)}`:''}</div>
        <div class="hwpet-row"><label>눈</label>${chips('ey',EYES,d.ey)}${sw('ec',EYEC,d.ec)}${d.ey==='odd'?`<span class="hwpet-mut">오른쪽 눈 색</span>${sw('ec2',EYEC,d.ec2)}`:''}</div>
        <div class="hwpet-row"><label>볼</label>${chips('ck',CHEEK,d.ck)}${d.ck!=='none'?sw('ckc',['#f2a7a7','#f58fb0','#e79a4c','#c9a2ff','#8a5a3c'],d.ckc):''}</div>
        <div class="hwpet-row"><label>장신구</label>${chips('acc',ACC,d.acc)}${d.acc!=='none'?sw('ac',ACC_C,d.ac):''}</div>
        <div class="hwpet-row"><label>장신구 하나 더</label>${chips('acc2',ACC.map(([v,l])=>[v,l]).filter(([v])=>v==='none'||v!==d.acc),d.acc2)}${d.acc2!=='none'?sw('ac2',ACC_C,d.ac2):''}</div>
        <div class="hwpet-row"><label for="hwPetNm">이름</label><input id="hwPetNm" maxlength="10" value="${esc(d.nm)}" placeholder="최대 10자" autocomplete="off"></div>
        <div class="hwpet-acts"><button type="button" class="btn ghost" data-petrnd>무작위</button>${cur?'<button type="button" class="btn ghost" data-petreset>되돌리기</button>':''}<button type="button" class="btn solid" data-petsave>${cur?'꾸민 모습 저장':'이 친구로 맞이하기'}</button></div>
        ${cur?'<p class="hwpet-mut">꾸민 모습은 파티 전투에서 다른 사람에게도 보여요. 유대감은 그대로 유지돼요.</p>':'<p class="hwpet-mut">처음 맞이하는 건 무료예요. 맞이한 뒤에도 언제든 모습을 바꿀 수 있어요.</p>'}
      </section>
    </div></div>`;
}
function setDraft(k,v){ W.draft={...W.draft,[k]:v}; const f=el().querySelector('.hwpet-fig'); render(); }
function feed(food){
  const p=pet(); if(!p) return; const n=fedToday(p); if(n>=FEED_MAX) return say('오늘은 배가 불러요. 내일 또 주세요');
  let inv={}; try{ inv=API.getState().inv||{} }catch(e){} if(!(inv[food]>0)) return say(`${food}이(가) 없어요`);
  try{ API.addItems({[food]:-1}) }catch(e){ return }
  const lv0=lvOf(p), gain=15+Math.floor(Math.random()*16); p.bond=Math.min(999,(p.bond||0)+gain); p.fed={d:kday(),n:n+1}; save(p); W.draft={...W.draft,bond:p.bond,fed:p.fed};
  const lv1=lvOf(p); SFX(lv1>lv0?'levelup':'ok'); say(`${p.nm||'펫'}이(가) ${food}을(를) 맛있게 먹었어요 · 유대 +${gain}${lv1>lv0?` · 유대 Lv.${lv1}!`:''}`);
  render(); heart(); window.HW_ev&&window.HW_ev('pet_feed',1);
}
function heart(){ const f=el().querySelector('.hwpet-fig'); if(!f) return; const h=document.createElement('span'); h.className='hwpet-heart'; h.textContent='♥'; h.style.left=(35+Math.random()*30)+'%'; f.appendChild(h); setTimeout(()=>h.remove(),900) }

document.addEventListener('click',e=>{
  if(!W.open){ const o=e.target.closest('[data-petopen]'); if(o){ e.preventDefault(); open() } return }
  const t=e.target.closest('[data-petx],[data-petset],[data-petsave],[data-petrnd],[data-petreset],[data-petfeed],[data-petpat]');
  if(!t){ if(e.target===el()) close(); return }
  const d=t.dataset;
  if('petx' in d) return close();
  if(d.petset){ const i=d.petset.indexOf(':'); setDraft(d.petset.slice(0,i),d.petset.slice(i+1)); return }
  if('petrnd' in d){ const r=a=>a[Math.floor(Math.random()*a.length)]; W.draft={...W.draft,sp:r(SPECIES)[0],c:r(BODY),pt:r(PATTERN)[0],ey:r(EYES)[0],ec:r(EYEC),ec2:r(EYEC),acc:r(ACC)[0],ac:r(ACC_C),acc2:Math.random()<.4?r(ACC)[0]:'none',ac2:r(ACC_C),c2:Math.random()<.5?r(BODY):'',pc:Math.random()<.4?r(BODY):'',ck:r(CHEEK)[0]}; render(); return }
  if('petreset' in d){ W.draft=pet()||{...DEF}; render(); return }
  if('petsave' in d){ const nm=($('#hwPetNm')||{}).value||''; const cur=pet(); const p={...W.draft,nm:nm.trim().slice(0,10),bond:cur?cur.bond:0,fed:cur?cur.fed:null}; const first=!cur; save(p); W.draft=pet();
    SFX('win'); say(first?`${p.nm||'새 펫'}을(를) 맞이했어요!`:'펫 모습을 저장했어요'); window.HW_ev&&window.HW_ev(first?'pet_adopt':'pet_style',1); render(); return }
  if(d.petfeed){ feed(d.petfeed); return }
  if('petpat' in d){ const p=pet(); if(!p) return; heart(); const s=$('#hwPetSay'); if(s) s.textContent=lineOf(p) }
});
/* 색 직접 고르기: 고르는 동안에는 그림만 바꾸고(색 창이 닫히지 않게), 다 고르면 창을 다시 그림 */
document.addEventListener('input',e=>{ const t=e.target; if(!W.open||!t||!t.dataset||!t.dataset.petcol) return; W.draft={...W.draft,[t.dataset.petcol]:t.value}; const f=document.querySelector('#hwPet .hwpet-fig'); if(f) f.innerHTML=svg(W.draft) });
document.addEventListener('change',e=>{ const t=e.target; if(W.open&&t&&t.dataset&&t.dataset.petcol) setDraft(t.dataset.petcol,t.value) });
document.addEventListener('input',e=>{ if(W.open&&e.target&&e.target.id==='hwPetNm') W.draft={...W.draft,nm:e.target.value.slice(0,10)} });
document.addEventListener('keydown',e=>{ if(W.open&&e.key==='Escape') close() });

window.HW_PET={open,close,svg,get:pet,lv:()=>lvOf(pet()),
  /* 탐사 시간 배율 (유대 레벨당 1%) — game.js exMs가 곱함 */
  cut:()=>{ const p=pet(); return p?1-lvOf(p)*.01:1 },
  SPECIES,BODY,EYES,ACC};
})();
