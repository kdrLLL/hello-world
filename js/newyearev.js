/* =====================================================
   HELLO WORLD — 2027 신년 이벤트 「신발을 감춰라」 (한국 날짜 1월 1일 ~ 1월 17일)
   ─ 이벤트 창: 출석 · 윷점 · 설날 상점 · 신년 보스 「야광귀」
   ─ 전용 재화 「엽전」(귀속 아이템 · 거래/선물/판매 불가) · 남은 「눈꽃 결정」 2개 → 엽전 1개
   ─ 윷점: 하루 한 번 · 그날 밤 12시(한국 시간)까지 능력치 상승 → game.js eqBonus()가 HW_NYEV.yut()을 읽음
   ─ 설빔(갓 · 족두리 · 색동저고리 · 꽃신): 가방 아이템으로 받고, 가지고 있으면 도트 꾸미기에서 열림 (dot.js LOCK)
   ─ 출석 · 윷점 · 구매 횟수는 계정별로 이 브라우저에 저장 (재화 · 아이템은 가방과 함께 서버에 저장)
   의존: game.js(HW_API) · hw-core.js(HW) · dicebattle.js(야광귀 전투) · dotchar.js(설빔 잠금) · css/newyear.css
===================================================== */
(function(){
'use strict';
if(window.HW_NYEV) return;
const API=window.HW_API, HW=window.HW;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');
const say=m=>{ try{ API.toast(m) }catch(e){} };
const SFX=n=>{ try{ window.SFX&&window.SFX(n) }catch(e){} };
const FROM='2027-01-01', UNTIL='2027-01-17', END='2027-01-18T00:00:00+09:00', CUR='엽전', FLAKE='눈꽃 결정', RATE=2;
const COIN='<svg class="ny-coin" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M12 1.5a10.5 10.5 0 1 0 0 21a10.5 10.5 0 1 0 0-21ZM8.5 8.5h7v7h-7Z" fill="currentColor"/></svg>';
const kday=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const active=()=>{ const d=kday(); return d>=FROM&&d<=UNTIL };
const uid=()=>(HW&&HW.user&&HW.user.id)||'local';
const cnt=n=>{ try{ return (API.getState().inv||{})[n]||0 }catch(e){ return 0 } };
const have=()=>cnt(CUR);
const save=()=>{ try{ HW.savePlayer&&HW.savePlayer() }catch(e){} };

/* ---------------- 이 계정의 이벤트 기록 ---------------- */
let R=null;
function rec(){ if(R&&R._u===uid()) return R; try{ R=JSON.parse(localStorage.getItem('hw-nyev27-'+uid())||'{}')||{} }catch(e){ R={} } R._u=uid(); ['ci','buy','boss','yut'].forEach(k=>{ if(!R[k]||typeof R[k]!=='object') R[k]={} }); return R }
function store(){ try{ const o={...rec()}; delete o._u; localStorage.setItem('hw-nyev27-'+uid(),JSON.stringify(o)) }catch(e){} }
function give(n,why){ API.addItems({[CUR]:n}); save(); if(why) say(`${why} — ${CUR} +${n}`) }

/* ---------------- 출석 ---------------- */
const ciAmt=d=>d===FROM?30:10, BONUS=[5,10,15];
function checkIn(){
  if(!active()) return say('이벤트 기간이 아니에요');
  const r=rec(), d=kday(); if(r.ci[d]) return say('오늘은 이미 출석했어요');
  r.ci[d]=1; store(); give(ciAmt(d),d===FROM?'새해 복 많이 받으세요! 출석 보상':'신년 출석');
  const n=Object.keys(r.ci).length; if(BONUS.includes(n)) give(20,`출석 ${n}일 달성 보너스`);
  SFX('coin'); render();
}

/* ---------------- 윷점: 윷가락 4개 · 배(평평한 면)가 나온 개수로 정함 ---------------- */
const YUT={
 1:{n:'도',a:'돼지',c:3,st:{vit:3},t:['느린 걸음이 멀리 가는 날이에요. 서두르지 않아도 괜찮아요.','한 칸도 분명한 한 칸이에요. 미뤄 둔 작은 일을 끝내 보세요.']},
 2:{n:'개',a:'개',c:4,st:{agi:3,luk:2},t:['반가운 사람과 마주칠 날이에요. 먼저 인사해 보세요.','발걸음이 가벼운 날이에요. 어디든 다녀오면 좋은 일이 있어요.']},
 3:{n:'걸',a:'양',c:5,st:{str:3,int:3},t:['힘과 꾀가 고르게 드는 날이에요. 어려운 상대에게 도전해 보세요.','조금 더 나아가도 되는 날이에요. 망설이던 일을 시작해 보세요.']},
 4:{n:'윷',a:'소',c:10,st:{str:3,int:3,vit:3,luk:3},t:['한 번 더 던져도 될 만큼 운이 따르는 날이에요.','묵묵히 쌓은 것이 빛을 보는 날이에요.']},
 0:{n:'모',a:'말',c:15,st:{str:4,agi:4,int:4,vit:4,luk:4},t:['거침없이 달려도 되는 날이에요. 오늘은 당신 차례예요.','온 판을 단숨에 도는 날이에요. 크게 걸어 보세요.']}};
const yutOf=d=>{ const y=rec().yut[d]; return y&&Array.isArray(y.s)&&y.s.length===4?{...YUT[y.s.filter(Boolean).length],s:y.s,i:y.i?1:0}:null };
const yutNow=()=>{ if(!active()) return null; const y=yutOf(kday()); return y?{n:y.n,st:y.st}:null };
let tossing=false;
function toss(){
  if(!active()) return say('이벤트 기간이 아니에요'); const d=kday(); if(tossing) return; if(yutOf(d)) return say('오늘 윷은 이미 던졌어요 — 내일 다시 던질 수 있어요');
  const s=[0,0,0,0].map(()=>Math.random()<.5?1:0); rec().yut[d]={s,i:Math.random()<.5?1:0}; store();       /* 던지는 순간 결과를 저장 — 새로고침으로 다시 던질 수 없음 */
  const y=yutOf(d); API.addItems({[CUR]:y.c}); save(); tossing=true; SFX('tap'); render();
  setTimeout(()=>{ tossing=false; SFX(y.c>=10?'win':'ok'); if(y.c>=10&&window.HW_ev) window.HW_ev('ny_mo',1); say(`${y.n}! ${CUR} +${y.c} · 오늘 밤 12시까지 ${API.buffTxt(y.st)}`); render() },1500);
}
const stick=(up,i)=>`<svg class="ny-stick ${tossing?'fly':''}" style="--i:${i}" viewBox="0 0 34 150" aria-hidden="true">${(tossing?i%2:up)?'<path d="M6 8L28 8L30 75L28 142L6 142L4 75Z" fill="#f0d9a8" stroke="#6b4526" stroke-width="3"/><path d="M11 14V136M23 14V136" stroke="#d9ba80" stroke-width="2"/>':'<path d="M6 8L28 8L30 75L28 142L6 142L4 75Z" fill="#9a5f33" stroke="#4a2c17" stroke-width="3"/>'+[34,62,90,118].map(y=>`<path d="M10 ${y-7}L24 ${y+7}M24 ${y-7}L10 ${y+7}" stroke="#3a2010" stroke-width="3.4"/>`).join('')}</svg>`;

/* ---------------- 설날 상점 (엽전으로만 살 수 있음) ---------------- */
const DOT=(k,v,o)=>({k:'dot',part:k,val:v,...o});
const SHOP=[
 DOT('hat','gat',{id:'gat',n:'설빔 · 갓',c:35,lim:1,d:'도트 캐릭터 · 머리 장식'}),
 DOT('hat','jok',{id:'jok',n:'설빔 · 족두리',c:35,lim:1,d:'도트 캐릭터 · 머리 장식'}),
 DOT('top','saek',{id:'saek',n:'설빔 · 색동저고리',c:45,lim:1,d:'도트 캐릭터 · 상의 (바지에도 치마에도 어울려요)'}),
 DOT('shoe','kkot',{id:'kkot',n:'설빔 · 꽃신',c:25,lim:1,d:'도트 캐릭터 · 신발'}),
 {id:'screen',n:'설날 병풍',k:'furn',v:'설날 병풍',c:45,lim:2,d:'하우징 벽 가구 (3×3) · 해와 산, 매화와 달'},
 {id:'lantern',n:'청사초롱',k:'furn',v:'청사초롱',c:20,lim:4,d:'하우징 벽 장식 (1×2)'},
 {id:'jori',n:'복조리',k:'furn',v:'복조리',c:15,lim:3,d:'하우징 벽 장식 (1×1)'},
 {id:'pouch',n:'복주머니',k:'item',v:{'복주머니':1},c:50,lim:1,d:'장신구 · 행운 +4 · 체력 +2'},
 {id:'tteok',n:'가래떡 ×2',k:'item',v:{'가래떡':2},c:12,lim:5,d:'떡국 재료 (버섯 1개와 함께 요리)'},
 {id:'sikhye',n:'식혜 ×3',k:'item',v:{'식혜':3},c:12,lim:10,d:'요리 · 스태미나 +45'},
 {id:'yakgwa',n:'약과 ×3',k:'item',v:{'약과':3},c:8,lim:10,d:'요리 · 스태미나 +30'},
 {id:'fire',n:'도깨비불씨',k:'item',v:{'도깨비불씨':1},c:30,lim:5,d:'도깨비불 노리개 재료'},
 {id:'potion',n:'고농축 수액 ×3',k:'item',v:{'고농축 수액':3},c:15,lim:5,d:'전투 아이템 · HP 70% · SP 30% 회복'},
 {id:'diamond',n:'금강석 원석',k:'item',v:{'금강석 원석':1},c:90,lim:2,d:'가장 단단한 원석'},
 {id:'skp',n:'스킬 포인트 +1',k:'skp',v:1,c:70,lim:2,d:'바로 스킬 포인트에 더해져요'},
 {id:'stp',n:'스탯 포인트 +1',k:'stp',v:1,c:70,lim:2,d:'바로 스탯 포인트에 더해져요'},
 {id:'gold',n:'글라디 꾸러미 · 3,000',k:'gold',v:3000,c:25,lim:10,d:'3,000 글라디'}
];
const usedOf=it=>it.k==='dot'?(cnt(it.n)>0?1:0):rec().buy[it.id]||0;
function buy(id){
  const it=SHOP.find(x=>x.id===id); if(!it) return;
  if(!active()) return say('이벤트 기간이 아니라 상점이 닫혔어요');
  if(usedOf(it)>=it.lim) return say(it.k==='dot'?'이미 가지고 있어요':'이 상품은 다 샀어요');
  if(have()<it.c) return say(`${CUR}이 부족해요 (${have()} / ${it.c})`);
  API.addItems({[CUR]:-it.c});
  if(it.k==='dot') API.addItems({[it.n]:1});
  else if(it.k==='item') API.addItems(it.v);
  else if(it.k==='furn'){ if(!(API.furnAdd&&API.furnAdd(it.v,1))){ API.addItems({[CUR]:it.c}); return say('가구를 받을 수 없어요') } }
  else if(it.k==='gold') API.addGold(it.v);
  else if(it.k==='skp') API.addSkp&&API.addSkp(it.v);
  else if(it.k==='stp') API.addStp&&API.addStp(it.v);
  rec().buy[id]=(rec().buy[id]||0)+1; store(); save(); SFX('coin');
  say(`${it.n} 구매 완료!${it.k==='furn'?' (하우징 › 꾸미기 보관함)':it.k==='dot'?' (캐릭터 꾸미기 › 도트 캐릭터에서 입어요)':''}`); render();
}
function exchange(){
  if(!active()) return; const f=cnt(FLAKE), n=Math.floor(f/RATE); if(n<1) return say(`${FLAKE}이 ${RATE}개 이상 있어야 바꿀 수 있어요`);
  API.addItems({[FLAKE]:-n*RATE}); give(n,`${FLAKE} ${n*RATE}개를 바꿨어요`); SFX('coin'); render();
}

/* ---------------- 신년 보스 ---------------- */
const bossIdx=()=>{ try{ return API.COOP.findIndex(c=>c.event==='newyear') }catch(e){ return -1 } };
function goBoss(){
  const i=bossIdx(); if(i<0) return; if(!active()) return say('이벤트 기간이 아니에요');
  close(); API.go('coop'); setTimeout(()=>{ const b=document.querySelector(`#coList [data-co="${i}"]`); if(b) b.click() },120);
}
if(window.HW_ev){ const prev=window.HW_ev; window.HW_ev=function(name){ try{ if(name==='ny_boss'&&active()){ const r=rec(), d=kday(); if(!r.boss[d]){ r.boss[d]=1; store(); setTimeout(()=>give(20,'오늘 첫 「야광귀」 처치 보너스'),1500) } } }catch(e){} return prev.apply(this,arguments) } }

/* 떡국: 요리 미니게임(cooking.js → tteokguk.js)을 바로 엶 */
function cookTk(){ if(!window.HW_COOKCRAFT) return; if(cnt('가래떡')<2||cnt('버섯')<1) return say('가래떡 2개와 버섯 1개가 필요해요'); close(); window.HW_COOKCRAFT.open({name:'떡국',req:{'가래떡':2,'버섯':1},tier:1}) }

/* ---------------- 창 ---------------- */
const TABS=[['home','출석'],['yut','윷점'],['shop','설날 상점'],['boss','야광귀']];
const V={open:false,tab:'home'};
function left(){ const ms=Math.max(0,new Date(END).getTime()-Date.now()), d=Math.floor(ms/864e5), h=Math.floor(ms%864e5/36e5), m=Math.floor(ms%36e5/6e4); return d?`${d}일 ${h}시간`:`${h}시간 ${m}분` }
function cal(){
  const r=rec(), d=kday(), out=[];
  for(let i=1;i<=17;i++){ const k=`2027-01-${String(i).padStart(2,'0')}`, done=!!r.ci[k];
    out.push(`<div class="xe-day ${done?'done':''} ${k===d?'today':''} ${k<d&&!done?'miss':''} ${i===1?'sp':''}"><b>${i}</b><small>${done?'✓':'+'+ciAmt(k)}</small></div>`) }
  return `<div class="xe-cal">${['일','월','화','수','목','금','토'].map(w=>`<i>${w}</i>`).join('')}${'<span></span>'.repeat(5)}${out.join('')}</div>`;   /* 2027-01-01은 금요일 */
}
function body(){
  const r=rec(), d=kday(), on=active();
  if(V.tab==='home') return `<div class="xe-home"><p class="ny-story">새해 첫날 아침, 아크 시드들의 신발이 한 짝씩 사라졌어요. 범인은 설날 밤마다 신발을 훔쳐 가는 귀신 「야광귀」. 체를 걸어 두면 구멍을 세느라 정신이 팔리고, 닭이 울면 달아난대요.</p>
      <div class="xe-ci">${cal()}<div class="xe-ci-side"><p>매일 출석하면 <b>${CUR} +10</b>, 1월 1일은 <b>+30</b>. 5 · 10 · 15일째 출석하면 보너스 <b>+20</b>.</p>
      <p class="xe-mut">출석 ${Object.keys(r.ci).length}일</p><button class="btn solid xe-big" data-ny="ci" ${r.ci[d]||!on?'disabled':''}>${r.ci[d]?'오늘 출석 완료':'오늘 출석하기'}</button></div></div>
      <div class="ny-ex ny-tk"><p><b>떡국 끓이기</b><span>가래떡 ${cnt('가래떡')}/2 · 버섯 ${cnt('버섯')}/1 — 떡을 썰고, 끓이고, 고명을 올려요</span></p><button class="btn solid sm" data-ny="cook" ${cnt('가래떡')<2||cnt('버섯')<1?'disabled':''}>끓이러 가기</button></div>
      <div class="xe-how"><b>${CUR} 모으는 법</b><ul><li>출석 · 매일</li><li>윷점 · 하루 한 번 3~15개</li><li>신년 보스 「야광귀」 처치 · 8~14개 (매일 첫 처치 +20)</li></ul></div></div>`;
  if(V.tab==='yut'){ const y=yutOf(d), s=y?y.s:[1,0,1,0];
    return `<div class="ny-yut"><div class="ny-mat" aria-live="polite">${s.map(stick).join('')}</div>
      <div class="ny-res">${tossing?'<h3>던지는 중…</h3>':y?`<small class="eyebrow">오늘의 윷점 · ${y.a}</small><h3>${y.n}</h3><p>${esc(y.t[y.i])}</p><p class="ny-buff"><b>${esc(API.buffTxt(y.st))}</b><span>오늘 밤 12시까지 · 요리 효과와 함께 받아요</span></p>`:'<h3>새해 운을 던져 보세요</h3><p>윷가락 네 개를 던져 나온 이름에 따라 오늘 하루 능력치가 올라요. 운세는 재미로만 봐 주세요.</p>'}
      <button class="btn solid xe-big" data-ny="toss" ${y||tossing||!on?'disabled':''}>${y&&!tossing?'내일 다시 던질 수 있어요':'윷 던지기'}</button></div>
      <table class="ny-tb"><tbody>${[1,2,3,4,0].map(k=>{ const q=YUT[k]; return `<tr class="${y&&!tossing&&y.n===q.n?'on':''}"><th>${q.n}</th><td>${esc(API.buffTxt(q.st))}</td><td>${COIN} ${q.c}</td></tr>` }).join('')}</tbody></table></div>`; }
  if(V.tab==='shop'){ const f=cnt(FLAKE);
    return `${f>0?`<div class="ny-ex"><p><b>남은 ${FLAKE} ${fmt(f)}개</b><span>${FLAKE} ${RATE}개를 ${CUR} 1개로 바꿀 수 있어요</span></p><button class="btn solid sm" data-ny="ex" ${f<RATE||!on?'disabled':''}>모두 바꾸기 (${CUR} +${Math.floor(f/RATE)})</button></div>`:''}<p class="xe-mut">엽전으로만 살 수 있어요 · 1월 17일까지 · 산 물건은 이벤트가 끝나도 남아요</p>
    <div class="xe-shop">${SHOP.map(it=>{ const u=usedOf(it), out=u>=it.lim, poor=have()<it.c;
      return `<div class="xe-it ${out?'out':''}">${it.k==='dot'?`<canvas class="ny-dot" data-p="${it.part}" data-v="${it.val}" width="64" height="64"></canvas>`:`<div class="ph"><span>${it.k==='furn'?'FURN:'+esc(it.v):'IT'}</span></div>`}<div class="xe-it-t"><b>${esc(it.n)}</b><small>${esc(it.d)}</small><small class="xe-lim">${it.k==='dot'?(out?'가지고 있어요':'한 벌만'):`${u} / ${it.lim}회`}</small></div>
        <button class="btn ${poor||out?'':'solid'} sm" data-nybuy="${it.id}" ${out||!on?'disabled':''}>${out?'완료':`${COIN} ${it.c}`}</button></div>` }).join('')}</div>`; }
  const i=bossIdx(), c=i>=0?API.COOP[i]:null, today=!!r.boss[d];
  return `<div class="xe-boss"><div class="xe-boss-fig" style='${window.HW_CREATURE&&i>=0?`background-image:${window.HW_CREATURE(i)}`:''}'></div>
      <div><small class="eyebrow">신년 보스 · 1~4인 · 권장 Lv.15</small><h3>${esc(c?c.n:'신년 보스')}</h3>
      <ul><li><b>신발 훔치기</b> 2턴 동안 회피 불가 · <b>도깨비불</b> 화상 3턴</li><li><b>탈춤 한마당</b> 파티 전체 3연타 · <b>액운</b> 다음 주사위 눈 -3</li><li><b>체 걸기</b> 전투마다 한 번, 야광귀가 구멍을 세느라 한 라운드 쉬어요</li><li><b>닭 울음</b> 12라운드 안에 못 잡으면 도망가고 보상이 절반이 돼요</li>
      <li>보상: ${CUR} 8~14 · 가래떡(80%) · 도깨비불씨(50%)</li><li>오늘 첫 처치 보너스 ${CUR} +20 ${today?'<b>· 오늘 받음</b>':''}</li></ul>
      <button class="btn solid xe-big" data-ny="boss" ${on?'':'disabled'}>협동 전투에서 도전하기 →</button></div></div>`;
}
/* 설빔 미리보기: 맨 캐릭터에 그 파츠만 입힌 모습 */
function dots(el){ const D=window.HW_DOT; if(!D) return; const t=document.createElement('canvas');
  el.querySelectorAll('.ny-dot').forEach(c=>{ const p=c.dataset.p, L={...D.BLANK,[p]:c.dataset.v,c1:p==='top'?'#c83a48':'#e6dccb',c2:p==='shoe'?'#ff9fb0':'#2d3f8f',c3:'#cfc3b0',c4:p==='shoe'?'#c83a48':'#b9ab96',hc:p==='hat'?'#c83a48':'#4faa62'};
    D.draw(t,L,{raw:1}); const [x,y,n]={hat:[8,4,48],top:[12,48,40],shoe:[18,72,28]}[p], g=c.getContext('2d'); c.width=c.height=n*4; g.imageSmoothingEnabled=false; g.drawImage(t,x,y,n,n,0,0,n*4,n*4) }) }
function render(){
  let el=$('#hwNyEv');
  if(!V.open){ if(el){ el.hidden=true; el.innerHTML='' } return }
  if(!el){ el=document.createElement('div'); el.id='hwNyEv'; el.className='xe ny'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','nyH'); document.body.appendChild(el) }
  const ob=el.querySelector('.xe-body'), y=ob&&el.dataset.tab===V.tab?ob.scrollTop:0; el.hidden=false; el.dataset.tab=V.tab;
  el.innerHTML=`<div class="xe-card"><div class="xe-hd"><i class="ny-moon"></i><div><small>${active()?`종료까지 ${left()}`:'이벤트 기간이 아니에요'}</small><h2 id="nyH">신발을 감춰라</h2><p>2027 신년 이벤트 — 1월 17일까지</p></div>
      <div class="xe-cur">${COIN}<b>${fmt(have())}</b><small>${CUR}</small></div><button class="xe-x" data-ny="close" aria-label="닫기">✕</button></div><div class="ny-band" aria-hidden="true"></div>
    <div class="xe-tabs" role="tablist">${TABS.map(([k,l])=>`<button role="tab" aria-selected="${k===V.tab}" data-nytab="${k}">${l}${active()&&((k==='home'&&!rec().ci[kday()])||(k==='yut'&&!yutOf(kday())))?' <i class="xe-dot"></i>':''}</button>`).join('')}</div>
    <div class="xe-body">${body()}</div></div>`;
  if(y) el.querySelector('.xe-body').scrollTop=y; if(V.tab==='shop') dots(el);
}
function open(tab){ V.open=true; if(tab) V.tab=tab; render() }
function close(){ V.open=false; render() }
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-ny],[data-nytab],[data-nybuy],[data-nyev]'); if(!t) return; const d=t.dataset;
  if('nyev' in d) return open();
  if(d.nytab){ V.tab=d.nytab; return render() }
  if(d.nybuy) return buy(d.nybuy);
  ({close,ci:checkIn,toss,ex:exchange,cook:cookTk,boss:goBoss}[d.ny]||(()=>{}))();
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&V.open) close() });

/* ---------------- 입구: 로비 카드 · ☰ 메뉴 ---------------- */
function mount(){
  if(!active()) return;
  const lb=$('#lobby .lb-right'); if(lb&&!lb.querySelector('.ny-lobby')) lb.insertAdjacentHTML('beforeend','<button class="xe-lobby ny-lobby" data-nyev><small>신년 이벤트 · 1월 17일까지</small><b>신발을 감춰라</b><span>출석 · 윷점 · 설날 상점 · 야광귀</span></button>');
  const dr=$('#drawer'); if(dr&&!dr.querySelector('[data-nyev]')&&dr.childElementCount) dr.insertAdjacentHTML('beforeend','<button data-nyev>신년 이벤트</button>');
}
{ const l=document.createElement('link'); l.rel='stylesheet'; l.href='css/newyear.css?v='+(document.querySelector('script[src*="newyearev.js"]')||{src:''}).src.split('v=').pop(); document.head.appendChild(l) }
let mq=false; new MutationObserver(()=>{ if(mq) return; mq=true; requestAnimationFrame(()=>{ mq=false; mount() }) }).observe(document.body,{childList:true,subtree:true});
mount();
/* 하루 첫 접속 때 한 번 창을 띄움 (로그인 화면 · 튜토리얼 · 공지 · 전투 · 다른 창이 떠 있으면 기다림) */
(function pop(n){ setTimeout(()=>{ try{ if(!active()||rec().ci[kday()]) return; const k='hw-nyev27-pop-'+kday(); if(localStorage.getItem(k)) return;
  const tut=window.HW_TUT&&!window.HW_TUT.get().done;
  const busy=tut||document.body.classList.contains('hw-tut-on')||document.body.dataset.screen!=='lobby'||document.querySelector('#hwNtPop:not([hidden]),#hwGate:not([hidden]),.hw-tut:not([hidden]),.hw-loot:not([hidden]),#hwInvPick:not([hidden]),.xe:not([hidden])')||(window.HW_INVPICK&&window.HW_INVPICK.open)||!(HW&&HW.user);
  if(busy){ if(n<600) pop(n+1); return }
  localStorage.setItem(k,'1'); open('home') }catch(e){} },n?3000:4000) })(0);

window.HW_NYEV={open,close,active,yut:yutNow,shop:SHOP,get currency(){ return have() }};
})();
