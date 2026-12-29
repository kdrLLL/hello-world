/* =====================================================
   HELLO WORLD — 업적 · 호칭
   ─ 게임 진행(글라디·스토리·생활·하우징…)과 행동 기록(전투 승리·구매·채팅…)을 보고 자동 달성
   ─ 달성하면 알림 + 메뉴 배지, 「업적」 화면에서 글라디 보상 받기
   ─ 업적으로 얻은 호칭을 장착하면 로비 파티·채팅에 이름 앞에 표시
   ─ 진행은 플레이어 저장 데이터(ach)에 함께 저장 (계정 / 브라우저)
   의존: js/game.js (window.HW_API), js/hw-core.js (window.HW)
===================================================== */
(function(){
'use strict';
const API=window.HW_API, HW=window.HW;
if(!API) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');

/* ---------------- 분류 ---------------- */
const CATS=[['all','전체'],['start','시작 · 출석'],['story','스토리'],['battle','전투'],['life','생활'],['econ','경제 · 수집'],['house','하우징'],['me','캐릭터'],['mini','미니게임']];
const ICON={
  start:'<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>',
  story:'<path d="M4 5h7v14H4zM13 5h7v14h-7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M6.5 9h2.5M6.5 12h2.5M15.5 9h2.5M15.5 12h2.5" stroke="currentColor" stroke-width="1.6"/>',
  battle:'<path d="M12 3l9 9-9 9-9-9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 8l4 4-4 4-4-4z" fill="currentColor"/>',
  life:'<path d="M12 3l8 15H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v6" stroke="currentColor" stroke-width="2"/>',
  econ:'<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/>',
  house:'<path d="M4 11l8-7 8 7v9H4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M10 20v-5h4v5" fill="none" stroke="currentColor" stroke-width="2"/>',
  me:'<path d="M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  mini:'<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="16.5" cy="16.5" r="1.8" fill="currentColor"/>'
};
const LOCK='<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>';

/* ---------------- 업적 목록 ----------------
   p(c): 현재 진행 값, g: 목표 값(숫자 또는 c=>숫자), pts: 업적 점수, gold: 보상 글라디, title: 함께 얻는 호칭, hidden: 달성 전엔 ??? */
const lifeLv=k=>c=>((c.s.acts||{})[k]||{}).lv||1;
const profLv=k=>c=>((c.s.prof||{})[k]||{}).lv||1;
const st=k=>c=>c.st[k]||0;
const storyDone=c=>(c.s.sp&&c.s.sp.done)||[];
const pub=c=>c.stories.filter(e=>!e.lock);
const ACH=[
  {id:'hello',cat:'start',name:'Hello, World',d:'처음으로 세계에 발을 들이기',g:1,p:c=>1,pts:5,gold:100,title:'새내기 시드'},
  {id:'day3',cat:'start',name:'다시 찾은 광장',d:'서로 다른 날 3일 접속하기',g:3,p:c=>c.days,pts:10,gold:300},
  {id:'day7',cat:'start',name:'일주일의 기록',d:'서로 다른 날 7일 접속하기',g:7,p:c=>c.days,pts:20,gold:800,title:'단골 여행자'},
  {id:'day30',cat:'start',name:'한 달의 문장',d:'서로 다른 날 30일 접속하기',g:30,p:c=>c.days,pts:50,gold:3000,title:'개근 시드'},

  {id:'st1',cat:'story',name:'첫 번째 문장',d:'스토리 에피소드 1개 클리어',g:1,p:c=>storyDone(c).length,pts:10,gold:200},
  {id:'stch',cat:'story',name:'한 장을 덮다',d:'스토리 챕터 하나를 모두 클리어',g:1,p:c=>{ const d=storyDone(c), by={}; pub(c).forEach(e=>{ (by[e.ch]=by[e.ch]||[]).push(e.id) }); return Object.values(by).filter(ids=>ids.length&&ids.every(id=>d.includes(id))).length },pts:20,gold:500,title:'장을 넘기는 자'},
  {id:'stboss',cat:'story',name:'공백을 가르다',d:'스토리 보스 에피소드 클리어',g:1,p:c=>c.stories.filter(e=>e.type==='boss'&&storyDone(c).includes(e.id)).length,pts:30,gold:1000,title:'첫 문장의 수호자'},
  {id:'stall',cat:'story',name:'지금까지의 이야기',d:'공개된 모든 스토리 에피소드 클리어',g:c=>Math.max(1,pub(c).length),p:c=>pub(c).filter(e=>storyDone(c).includes(e.id)).length,pts:50,gold:2000,title:'기록의 끝을 본 자'},

  {id:'bw1',cat:'battle',name:'첫 출격',d:'협동 전투 1회 승리',g:1,p:st('battle_win'),pts:10,gold:300,title:'신참 모험가'},
  {id:'bw10',cat:'battle',name:'단련된 손',d:'협동 전투 10회 승리',g:10,p:st('battle_win'),pts:20,gold:1000},
  {id:'bw50',cat:'battle',name:'전장의 시드',d:'협동 전투 50회 승리',g:50,p:st('battle_win'),pts:50,gold:4000,title:'백전의 시드'},
  {id:'raid',cat:'battle',name:'거인을 넘어서',d:'첫 번째 협동 전투(보스 레이드) 3회 승리',g:3,p:st('raid'),pts:30,gold:1500,title:'골렘 사냥꾼'},
  {id:'solo10',cat:'battle',name:'혼자서도 충분해',d:'혼자 출격해서 10회 승리',g:10,p:st('solo'),pts:30,gold:1500,title:'고독한 검'},
  {id:'lose1',cat:'battle',name:'넘어져도 괜찮아',d:'전투에서 처음으로 쓰러지기',g:1,p:st('battle_lose'),pts:5,gold:100,title:'다시 일어선 자',hidden:true},

  {id:'farm5',cat:'life',name:'초보 농부',d:'농사 숙련도 Lv.5 달성',g:5,p:lifeLv('farm'),pts:15,gold:500,title:'들판의 친구'},
  {id:'fish5',cat:'life',name:'강태공',d:'낚시 숙련도 Lv.5 달성',g:5,p:lifeLv('fish'),pts:15,gold:500,title:'강태공'},
  {id:'mine5',cat:'life',name:'광맥 탐지기',d:'채광 숙련도 Lv.5 달성',g:5,p:lifeLv('mine'),pts:15,gold:500,title:'광맥 탐지기'},
  {id:'expl5',cat:'life',name:'지도 밖으로',d:'탐사 숙련도 Lv.5 달성',g:5,p:lifeLv('explore'),pts:15,gold:500,title:'지도 없는 여행자'},
  {id:'craft5',cat:'life',name:'공방 견습생',d:'제작 숙련도 Lv.5 달성',g:5,p:lifeLv('craft'),pts:15,gold:500,title:'공방 견습생'},
  {id:'cook3',cat:'life',name:'오늘의 셰프',d:'요리 숙련도 Lv.3 달성',g:3,p:profLv('cook'),pts:15,gold:500,title:'아크의 요리사'},
  {id:'jewel3',cat:'life',name:'빛나는 손끝',d:'세공 숙련도 Lv.3 달성',g:3,p:profLv('jewel'),pts:15,gold:500,title:'보석 세공사'},
  {id:'life100',cat:'life',name:'쉼 없는 손',d:'농사·낚시·탐사·채광 활동 100회',g:100,p:c=>['farm','fish','explore','mine'].reduce((a,k)=>a+(c.st['life_'+k]||0),0),pts:30,gold:1500,title:'부지런한 개척자'},
  {id:'make30',cat:'life',name:'장인의 길',d:'제작·요리·세공 30회',g:30,p:c=>['craft','cook','jewel'].reduce((a,k)=>a+(c.st['craft_'+k]||0),0),pts:20,gold:800},

  {id:'gold10k',cat:'econ',name:'알부자',d:'글라디 10,000 모으기 (보유 기준)',g:10000,p:c=>c.s.gold||0,pts:20,gold:0,title:'알부자'},
  {id:'spend10k',cat:'econ',name:'큰손',d:'상점에서 누적 10,000글라디 사용',g:10000,p:st('spent'),pts:20,gold:1000,title:'큰손'},
  {id:'sell1k',cat:'econ',name:'장사의 시작',d:'판매로 누적 1,000글라디 벌기',g:1000,p:st('earn'),pts:10,gold:300},
  {id:'inv15',cat:'econ',name:'수집가',d:'가방에 서로 다른 아이템 15종 모으기',g:15,p:c=>Object.values(c.s.inv||{}).filter(v=>v>0).length,pts:20,gold:800,title:'수집가'},

  {id:'furn1',cat:'house',name:'첫 가구',d:'하우징에 가구 1개 배치',g:1,p:c=>c.placed,pts:5,gold:100},
  {id:'furn15',cat:'house',name:'아늑한 집',d:'하우징에 가구 15개 배치',g:15,p:c=>c.placed,pts:20,gold:1000,title:'인테리어 장인'},
  {id:'house2',cat:'house',name:'두 번째 열쇠',d:'집 2채 이상 보유',g:2,p:c=>(c.s.owned||[]).length,pts:30,gold:0,title:'건물주'},

  {id:'rename',cat:'me',name:'새 이름',d:'캐릭터 화면이나 설정 › 계정에서 닉네임 바꾸기',g:1,p:c=>(c.st.rename||0),pts:5,gold:100},
  {id:'emblem',cat:'me',name:'나만의 문양',d:'캐릭터 엠블럼을 꾸미거나 캐릭터 이미지 올리기',g:1,p:c=>{ const l=c.s.look; return c.s.charimg||(l&&(l.shape!==0||l.ring!==1||String(l.c1).toLowerCase()!=='#1d3ce0'||String(l.c2).toLowerCase()!=='#ffffff'))?1:0 },pts:5,gold:100,title:'개성파'},
  {id:'skill2',cat:'me',name:'새로운 기술',d:'스킬 트리에서 새 스킬 2개 배우기',g:2,p:c=>Math.max(0,Object.values(c.s.sklv||{}).filter(v=>v>0).length-c.baseSkills),pts:15,gold:500},
  {id:'stat',cat:'me',name:'단련 완료',d:'스탯 포인트를 모두 사용하기',g:1,p:c=>c.s.stp===0?1:0,pts:10,gold:300},
  {id:'chat10',cat:'me',name:'수다쟁이',d:'채팅 10번 보내기',g:10,p:st('chat'),pts:10,gold:200,title:'수다쟁이'},
  {id:'owl',cat:'me',name:'올빼미',d:'새벽 2시~5시 사이에 플레이하기',g:1,p:st('owl'),pts:5,gold:200,title:'올빼미',hidden:true},

  {id:'sudoku',cat:'mini',name:'숫자의 숲',d:'스도쿠 클리어',g:1,p:c=>Object.keys((c.s.mg||{}).sudoku||{}).length?1:0,pts:10,gold:300},
  {id:'mines',cat:'mini',name:'지뢰 제거반',d:'지뢰찾기 클리어',g:1,p:c=>Object.keys((c.s.mg||{}).mines||{}).length?1:0,pts:10,gold:300},
  {id:'yacht',cat:'mini',name:'요트 마스터',d:'요트 다이스 200점 이상',g:200,p:c=>+((c.s.mg||{}).yacht)||0,pts:20,gold:800,title:'요트 마스터'},
  {id:'hardpz',cat:'mini',name:'어려움도 문제없어',d:'스도쿠나 지뢰찾기를 「어려움」으로 클리어',g:1,p:c=>{ const m=c.s.mg||{}; return (m.sudoku&&m.sudoku.hard)||(m.mines&&m.mines.hard)?1:0 },pts:30,gold:1500,title:'퍼즐 장인'},

  {id:'xm_boss',cat:'battle',name:'눈보라를 가르다',d:'크리스마스 보스 「노엘」 처치 (2026 크리스마스 한정)',g:1,p:st('xmas_boss'),pts:20,gold:1000,title:'눈보라를 가른 자',hidden:true},
  {id:'xm_santa',cat:'me',name:'비밀 산타',d:'비밀 산타 편지 3통 보내기 (2026 크리스마스 한정)',g:3,p:st('xmas_santa'),pts:20,gold:800,title:'비밀 산타',hidden:true},
  {id:'ny_boss',cat:'battle',name:'신발은 못 준다',d:'신년 보스 「야광귀」 처치 (2027 신년 한정)',g:1,p:st('ny_boss'),pts:20,gold:1000,title:'신발 지킴이',hidden:true},
  {id:'ny_mo',cat:'me',name:'모 나왔다!',d:'윷점에서 윷이나 모 나오기 (2027 신년 한정)',g:1,p:st('ny_mo'),pts:20,gold:800,title:'윷판의 주인',hidden:true},
  {id:'ex_eden',cat:'battle',name:'원초를 넘어서',d:'극한 레이드 「원초의 백화 에덴」 처치',g:1,p:st('extreme_win'),pts:80,gold:8000,title:'원초를 넘어선 자',hidden:true},
  {id:'legend',cat:'start',name:'HELLO WORLD의 전설',d:'업적 30개 달성',g:30,p:c=>c.doneCount,pts:100,gold:10000,title:'HELLO WORLD의 전설',hidden:true}
];
const TOTAL_PTS=ACH.reduce((a,x)=>a+x.pts,0);
const goalOf=(a,c)=>typeof a.g==='function'?a.g(c):a.g;

/* ---------------- 상태 ---------------- */
const fresh=()=>({v:1,stats:{},done:{},claimed:{},title:null,days:[]});
let S=fresh(), ready=false, filter='all', BASE_SKILLS=null;
const today=()=>{ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` };
window.HW_ACH={
  get:()=>JSON.parse(JSON.stringify(S)),
  set(v){
    S=Object.assign(fresh(),v&&typeof v==='object'?JSON.parse(JSON.stringify(v)):{});
    ['stats','done','claimed'].forEach(k=>{ if(!S[k]||typeof S[k]!=='object') S[k]={} }); if(!Array.isArray(S.days)) S.days=[];
    const t=today(); if(!S.days.includes(t)){ S.days.push(t); if(S.days.length>400) S.days=S.days.slice(-400) }
    ready=true;
    setTimeout(()=>check(true),600);
  },
  render, check:()=>check(), list:ACH
};
window.HW_TITLE=()=>{ const a=S.title&&ACH.find(x=>x.id===S.title&&x.title); return a&&S.done[a.id]?a.title:'' };

/* 행동 기록 (game.js가 호출) */
window.HW_ev=(name,n=1,x={})=>{
  if(!ready) return;
  const s=S.stats; s[name]=(s[name]||0)+(+n||0);
  if(x.spent) s.spent=(s.spent||0)+x.spent;
  if(x.earn) s.earn=(s.earn||0)+x.earn;
  if(name==='battle_win'){ if(x.co===0) s.raid=(s.raid||0)+1; if(x.solo) s.solo=(s.solo||0)+1 }
  schedule();
};
let chkT=null; const schedule=()=>{ clearTimeout(chkT); chkT=setTimeout(()=>check(),400) };

function ctx(){
  const s=API.getState();
  if(BASE_SKILLS==null){ const f=API.freshState({}); BASE_SKILLS=Object.values(f.sklv||{}).filter(v=>v>0).length }
  let placed=0; Object.values(s.layouts||{}).forEach(h=>Object.values(h||{}).forEach(r=>{ if(Array.isArray(r)) placed+=r.length }));
  return {s,st:S.stats,stories:API.stories(),days:S.days.length,placed,baseSkills:BASE_SKILLS,doneCount:Object.keys(S.done).length};
}
function check(first){
  if(!ready||!window.HW_API) return;
  const h=new Date().getHours(); if(h>=2&&h<5&&!S.stats.owl) S.stats.owl=1;
  let c; try{ c=ctx() }catch(e){ return }
  const got=[];
  for(let pass=0;pass<2;pass++){   /* 「업적 30개」처럼 다른 업적 수에 따라 달라지는 것까지 한 번 더 */
    for(const a of ACH){ if(S.done[a.id]) continue; let v=0; try{ v=a.p(c) }catch(e){} if(v>=goalOf(a,c)){ S.done[a.id]=Date.now(); got.push(a) } }
    c.doneCount=Object.keys(S.done).length;
  }
  if(got.length){
    if(got.length===1){ API.toast(`업적 달성 · 「${got[0].name}」${got[0].title?` — 호칭 「${got[0].title}」 획득`:''}`) }
    else API.toast(`업적 ${got.length}개 달성! 「업적」 메뉴에서 보상을 받으세요`);
    window.SFX&&window.SFX('levelup');
    HW&&HW.savePlayer&&setTimeout(()=>HW.savePlayer(),300);
  }
  badge();
  if(document.body.dataset.screen==='ach'&&got.length) render();
}
function unclaimed(){ return ACH.filter(a=>S.done[a.id]&&!S.claimed[a.id]&&a.gold>0).length }
function badge(){
  const n=unclaimed();
  document.querySelectorAll('[data-go="ach"]').forEach(b=>{ if(n) b.dataset.badge=n>99?'99+':String(n); else delete b.dataset.badge });
}
setInterval(()=>{ if(ready&&!document.hidden) check() },6000);
if(HW&&HW.on){ HW.on('screen',id=>{ badge(); if(id==='ach') render() }); HW.on('applied',()=>{ badge(); if(document.body.dataset.screen==='ach') render() }) }

/* ---------------- 화면 ---------------- */
function claim(id){
  const a=ACH.find(x=>x.id===id); if(!a||!S.done[id]||S.claimed[id]) return 0;
  S.claimed[id]=Date.now(); if(a.gold) API.addGold(a.gold); return a.gold||0;
}
function ring(p){ const r=34, C=2*Math.PI*r; return `<svg class="ach-ring" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--grid,#dcdcd7)" stroke-width="8"/><circle cx="40" cy="40" r="${r}" fill="none" stroke="var(--blue,#1d3ce0)" stroke-width="8" stroke-dasharray="${(C*p).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 40 40)"/></svg>` }
function render(){
  const box=$('#achMain'); if(!box) return;
  let c; try{ c=ctx() }catch(e){ box.innerHTML='<p class="mono">불러오는 중…</p>'; return }
  const done=Object.keys(S.done).filter(id=>ACH.some(a=>a.id===id)).length, pts=ACH.filter(a=>S.done[a.id]).reduce((s,a)=>s+a.pts,0), unc=unclaimed();
  const curTitle=window.HW_TITLE();
  const rows=ACH.map(a=>{ const g=goalOf(a,c); let v=0; try{ v=a.p(c) }catch(e){} return {a,g,v:Math.min(v,g),isDone:!!S.done[a.id],claimed:!!S.claimed[a.id]} })
    .filter(r=>filter==='all'||r.a.cat===filter)
    .sort((x,y)=>{ const rank=r=>r.isDone&&!r.claimed&&r.a.gold?0:!r.isDone&&!r.a.hidden?1:r.isDone?2:3; return rank(x)-rank(y)||(y.v/y.g)-(x.v/x.g) });
  const cnt=k=>ACH.filter(a=>(k==='all'||a.cat===k)).length, dk=k=>ACH.filter(a=>(k==='all'||a.cat===k)&&S.done[a.id]).length;
  const titles=ACH.filter(a=>a.title);
  box.innerHTML=`<div class="ach-wrap">
    <header class="ach-head">
      <div class="ach-sum">${ring(done/ACH.length)}<div><small class="eyebrow">ACHIEVEMENTS</small><h1 class="serif">업적</h1>
        <p><b>${done}</b> / ${ACH.length} 달성 · 업적 점수 <b>${fmt(pts)}</b> / ${fmt(TOTAL_PTS)}</p></div></div>
      <div class="ach-head-r"><div class="ach-cur"><small class="mono">현재 호칭</small><b>${curTitle?esc(curTitle):'없음'}</b></div>
        <button class="btn solid" data-achall ${unc?'':'disabled'}>${unc?`보상 ${unc}개 모두 받기`:'받을 보상 없음'}</button></div>
    </header>
    <div class="ach-body">
      <nav class="ach-cats" role="tablist" aria-label="업적 분류">${CATS.map(([k,l])=>`<button role="tab" aria-selected="${k===filter}" data-achcat="${k}"><span>${l}</span><em>${dk(k)}/${cnt(k)}</em></button>`).join('')}</nav>
      <div class="ach-grid">${rows.map(({a,g,v,isDone,claimed})=>{ const hid=a.hidden&&!isDone, pct=Math.round(v/g*100);
        return `<article class="ach-card ${isDone?'done':''} ${isDone&&!claimed&&a.gold?'ready':''} ${hid?'hid':''}">
          <span class="ach-ic" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26">${hid?LOCK:ICON[a.cat]}</svg></span>
          <div class="ach-tx"><b>${hid?'???':esc(a.name)}</b><small>${hid?'숨겨진 업적 — 조건을 찾아보세요':esc(a.d)}</small>
            ${hid?'':`<div class="ach-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div><span class="mono ach-num">${isDone?'달성':`${fmt(v)} / ${fmt(g)}`}</span>`}
            <div class="ach-rw">${a.gold?`<span class="tag">${fmt(a.gold)} 글라디</span>`:''}${a.title&&!hid?`<span class="tag ${isDone?'inv':'dash'}">호칭 「${esc(a.title)}」</span>`:''}<span class="tag dash">${a.pts}점</span></div></div>
          <div class="ach-st">${isDone?(a.gold?(claimed?'<span class="mono">수령 완료</span>':`<button class="btn sm solid" data-achclaim="${a.id}">보상 받기</button>`):'<span class="mono">달성</span>'):''}</div>
        </article>` }).join('')||'<p class="mono">이 분류에는 업적이 없습니다.</p>'}</div>
      <aside class="ach-titles"><small class="eyebrow">TITLES</small><h2 class="serif">호칭</h2>
        <p class="ach-note">장착한 호칭은 로비 파티와 채팅에서 이름 앞에 표시됩니다.</p>
        <button class="ach-t ${!S.title?'on':''}" data-achtitle=""><b>호칭 없음</b><small>이름만 표시</small></button>
        ${titles.map(a=>{ const own=!!S.done[a.id], hid=a.hidden&&!own;
          return `<button class="ach-t ${S.title===a.id&&own?'on':''} ${own?'':'lk'}" data-achtitle="${a.id}" ${own?'':'disabled'}><b>${hid?'???':esc(a.title)}</b><small>${own?(S.title===a.id?'장착 중':'눌러서 장착'):hid?'숨겨진 업적으로 획득':`「${esc(a.name)}」 달성 시`}</small></button>` }).join('')}
      </aside>
    </div></div>`;
}
document.addEventListener('click',e=>{
  if(window.HW&&window.HW.editMode) return;
  const b=e.target.closest('[data-achcat],[data-achclaim],[data-achall],[data-achtitle]'); if(!b||!b.closest('#ach')) return;
  if(b.dataset.achcat){ filter=b.dataset.achcat; render(); return }
  if(b.dataset.achclaim){ const g=claim(b.dataset.achclaim); if(g){ API.toast(`보상 ${fmt(g)} 글라디를 받았습니다`); window.SFX&&window.SFX('coin') } render(); badge(); HW&&HW.savePlayer&&HW.savePlayer(); return }
  if('achall' in b.dataset){ let sum=0; ACH.forEach(a=>{ sum+=claim(a.id) }); if(sum){ API.toast(`보상 ${fmt(sum)} 글라디를 모두 받았습니다`); window.SFX&&window.SFX('coin') } render(); badge(); HW&&HW.savePlayer&&HW.savePlayer(); return }
  if(b.dataset.achtitle!=null){ const id=b.dataset.achtitle||null; if(id&&!S.done[id]) return; S.title=id; API.toast(id?`호칭 「${window.HW_TITLE()}」을(를) 장착했습니다`:'호칭을 해제했습니다'); render(); HW&&HW.savePlayer&&HW.savePlayer(); return }
});
})();
