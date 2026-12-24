/* =====================================================
   HELLO WORLD — 광장 (트위터 웹게임식 커뮤니티 기능)
   출석 체크 · 일일/주간 퀘스트 · 주간 보스 · 라운지 · 랭킹 · 쿠폰
   + 다른 플레이어 프로필 구경 · 방명록 · 하트
   ─ 출석·퀘스트·보상 수령 기록은 플레이어 저장 데이터(comm)에 함께 저장
   ─ 라운지·랭킹·프로필·방명록·하트·쿠폰·주간 보스는 Supabase(로그인 계정)에서 동작
   의존: js/game.js(HW_API), js/hw-core.js(HW), js/achievements.js(HW_ev·HW_ACH·HW_TITLE)
===================================================== */
(function(){
'use strict';
const API=window.HW_API, HW=window.HW;
if(!API) return;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>dstr(new Date());
const yesterday=()=>{ const d=new Date(); d.setDate(d.getDate()-1); return dstr(d) };
function isoWeek(d=new Date()){ const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())); const day=t.getUTCDay()||7; t.setUTCDate(t.getUTCDate()+4-day); const y=t.getUTCFullYear(); const w=Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7); return `${y}-W${pad(w)}` }
const hash=s=>{ let h=2166136261; for(const c of String(s)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619) } return h>>>0 };
function seeded(list,seed,n){ const a=list.slice(); let h=hash(seed); for(let i=a.length-1;i>0;i--){ h=Math.imul(h^(h>>>15),2246822507)>>>0; const j=h%(i+1); [a[i],a[j]]=[a[j],a[i]] } return a.slice(0,n) }
const C=()=>HW.content||{};
const attendCfg=()=>Object.assign({daily:100,b7:700,b14:1500,b28:3000},C().attend||{});
const weeklyCfg=()=>Object.assign({hp:30000,tries:3,part:500,kill:2000},C().weekly||{});
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const ago=t=>{ const s=(Date.now()-new Date(t))/1000; if(s<60) return '방금'; if(s<3600) return `${Math.floor(s/60)}분 전`; if(s<86400) return `${Math.floor(s/3600)}시간 전`; const d=new Date(t); return `${d.getMonth()+1}.${d.getDate()}` };
async function rpc(name,args){ const {data,error}=await HW.sb.rpc(name,args); if(error) throw error; return data }
const say=m=>API.toast(m);
const save=()=>HW.savePlayer&&setTimeout(()=>HW.savePlayer(),200);

/* ---------------- 상태 (플레이어 저장에 포함) ---------------- */
const fresh=()=>({v:1,att:{days:[],streak:0,last:null},q:{day:null,d:{},dc:{},ids:null,sw:0,week:null,w:{},wc:{},wids:null},wb:{part:{},kill:{}}});
let S=fresh(), ready=false, tab='attend';
function rollover(){
  const t=today(), w=isoWeek();
  if(S.q.day!==t){ S.q.day=t; S.q.d={}; S.q.dc={}; S.q.ids=null; S.q.sw=0 }
  if(S.q.week!==w){ S.q.week=w; S.q.w={}; S.q.wc={}; S.q.wids=null }
  if(S.att.last&&S.att.last!==t&&S.att.last!==yesterday()) S.att.streak=0;   /* 하루라도 빠지면 연속 출석 초기화 */
}
window.HW_COMM={
  get:()=>JSON.parse(JSON.stringify(S)),
  set(v){ const f=fresh(); S=Object.assign(f,v&&typeof v==='object'?JSON.parse(JSON.stringify(v)):{});
    S.att=Object.assign(f.att,S.att||{}); S.q=Object.assign(f.q,S.q||{}); S.wb=Object.assign(f.wb,S.wb||{});
    ready=true; rollover(); badge(); setTimeout(publishProfile,1500); setTimeout(startGifts,1800) }
};

/* ---------------- 퀘스트 ---------------- */
/* 하루 5개: 전투 1 · 생활 2 · 제작/거래 1 · 교류/자유 1 (c = 칸)
   k 세는 행동 · g 목표 · gold/exp/it 보상 · on 로그인 필요 · ok 지금 할 수 있을 때만 나옴 */
const DAILY=[
  {id:'d_win',c:'bt',k:'battle_win',g:1,t:'협동 전투 1번 승리',gold:300,exp:60},
  {id:'d_win2',c:'bt',k:'battle_win',g:2,t:'협동 전투 2번 승리',gold:400,exp:100,it:{'응급 수액':1}},
  {id:'d_fight',c:'bt',k:'battle',g:2,t:'승패 상관없이 전투 2번 끝내기',gold:200,exp:60,it:{'응급 수액':1}},
  {id:'d_crit',c:'bt',k:'crit',g:8,t:'전투에서 치명타 8번',gold:250,exp:60,it:{'각성 수액':1}},
  {id:'d_ult',c:'bt',k:'ult_use',g:2,t:'궁극기 2번 쓰기',gold:250,exp:60},
  {id:'d_heal',c:'bt',k:'heal_use',g:3,t:'회복 스킬 3번 쓰기',gold:200,exp:60,it:{'응급 수액':1}},
  {id:'d_boss',c:'bt',k:'boss',g:1,t:'주간 보스에 1번 도전',gold:250,exp:60,on:true},
  {id:'d_fish',c:'lf',k:'life_fish',g:3,t:'낚시 3번 하기',gold:150,exp:30},
  {id:'d_fish2',c:'lf',k:'life_fish',g:6,t:'낚시 6번 하기',gold:250,exp:50},
  {id:'d_farm',c:'lf',k:'life_farm',g:2,t:'농사 활동 2번 하기',gold:150,exp:30},
  {id:'d_farm2',c:'lf',k:'life_farm',g:5,t:'농사 활동 5번 하기',gold:250,exp:50,it:{'비료':1}},
  {id:'d_mine',c:'lf',k:'life_mine',g:2,t:'채광 2번 하기',gold:150,exp:30},
  {id:'d_mine2',c:'lf',k:'life_mine',g:5,t:'채광 5번 하기',gold:250,exp:50,it:{'은광석':1}},
  {id:'d_expl',c:'lf',k:'life_explore',g:1,t:'탐사 1번 다녀오기',gold:150,exp:40,it:{'밧줄':1}},
  {id:'d_life',c:'lf',k:'life',g:6,t:'생활 활동 아무거나 6번',gold:200,exp:50},
  {id:'d_make',c:'mk',k:'make',g:2,t:'제작·요리·세공 2번',gold:200,exp:40},
  {id:'d_cook',c:'mk',k:'craft_cook',g:2,t:'요리 2번 만들기',gold:200,exp:40},
  {id:'d_jewel',c:'mk',k:'craft_jewel',g:1,t:'세공 1번 하기',gold:200,exp:40},
  {id:'d_buy',c:'mk',k:'buy',g:1,t:'상점에서 1번 구매',gold:100,exp:20},
  {id:'d_sell',c:'mk',k:'sell',g:1,t:'아이템 1개 판매',gold:100,exp:20},
  {id:'d_story',c:'fr',k:'story',g:1,t:'스토리 에피소드 1개 클리어',gold:300,exp:60,ok:()=>!!(window.HW_storyLeft&&window.HW_storyLeft())},
  {id:'d_pet',c:'fr',k:'pet_feed',g:1,t:'펫에게 간식 주기',gold:150,exp:30,ok:()=>!!((window.HW_LOOK&&window.HW_LOOK.get()||{}).pet)},
  {id:'d_dot',c:'fr',k:'dot_save',g:1,t:'도트 캐릭터 꾸미고 저장하기',gold:100,exp:20},
  {id:'d_chat',c:'fr',k:'chat',g:2,t:'채팅 2번 하기',gold:100,exp:20,on:true},
  {id:'d_lounge',c:'fr',k:'lounge',g:1,t:'라운지에 한마디 남기기',gold:100,exp:20,on:true},
  {id:'d_guest',c:'fr',k:'guest',g:1,t:'다른 캐릭터의 방명록에 글 남기기',gold:150,exp:30,on:true},
  {id:'d_heart',c:'fr',k:'heart',g:1,t:'다른 캐릭터에게 하트 보내기',gold:100,exp:20,on:true},
  {id:'d_gift',c:'fr',k:'gift',g:1,t:'다른 캐릭터에게 선물 보내기',gold:150,exp:30,on:true},
  {id:'d_sns',c:'fr',k:'sns_post',g:1,t:'피드에 글 1개 올리기',gold:150,exp:30,on:true},
  {id:'d_cmt',c:'fr',k:'sns_cmt',g:2,t:'피드에 댓글 2개 달기',gold:150,exp:30,on:true},
  {id:'d_like',c:'fr',k:'sns_like',g:3,t:'피드 글에 좋아요 3번 누르기',gold:100,exp:20,on:true},
  {id:'d_duo',c:'fr',k:'duo',g:1,t:'친구와 「같이 하기」 1번 끝내기',gold:300,exp:60,it:{'고농축 수액':1},on:true},
  {id:'d_exped',c:'fr',k:'exped',g:1,t:'단체 원정 1번 마치기',gold:300,exp:60,it:{'고농축 수액':1},on:true}
];
const DSLOT=['bt','lf','lf','mk','fr'];
const WEEKLY=[
  {id:'w_win',k:'battle_win',g:5,t:'협동 전투 5번 승리',gold:1500,exp:200,it:{'고농축 수액':2}},
  {id:'w_life',k:'life',g:20,t:'생활 활동 20번',gold:1200,exp:150},
  {id:'w_att',k:'att',g:5,t:'이번 주 5일 출석',gold:1000,exp:150},
  {id:'w_dq',k:'dq',g:10,t:'일일 퀘스트 10개 완료',gold:1500,exp:200,it:{'별빛 수정':1}},
  {id:'w_make',k:'make',g:10,t:'제작·요리·세공 10번',gold:1200,exp:150},
  {id:'w_story',k:'story',g:3,t:'스토리 에피소드 3개 클리어',gold:1500,exp:200,ok:()=>!!(window.HW_storyLeft&&window.HW_storyLeft())},
  {id:'w_boss',k:'boss',g:3,t:'주간 보스에 3번 도전',gold:1500,exp:200,it:{'고농축 수액':2},on:true}
];
const DALL={gold:500,exp:100,it:{'고농축 수액':1}};
const can=q=>{ if(q.on&&!online()) return false; try{ return !q.ok||q.ok() }catch(e){ return false } };
/* 그날 · 그 주에 뽑힌 목록은 저장해 두고 끝까지 그대로 씀 (도중에 조건이 바뀌어도 바뀌지 않게) */
function picked(key,L,make){ let ids=S.q[key]; if(!Array.isArray(ids)||!ids.length){ ids=make(); if(ready) S.q[key]=ids } return ids.map(id=>L.find(q=>q.id===id)).filter(Boolean) }
const order=()=>seeded(DAILY,'d'+today(),DAILY.length);
function todays(){ return picked('ids',DAILY,()=>{ const out=[], O=order(); DSLOT.forEach(c=>{ const q=O.find(x=>x.c===c&&can(x)&&!out.some(y=>y.k===x.k)); if(q) out.push(q) }); return out.map(q=>q.id) }) }
const weeks=()=>picked('wids',WEEKLY,()=>seeded(WEEKLY.filter(q=>!q.on||online()),'w'+isoWeek(),WEEKLY.length).filter(can).slice(0,3).map(q=>q.id));
/* 하루 한 번, 끝내지 않은 일일 퀘스트 하나를 같은 종류의 다른 것으로 */
const swapFor=id=>{ const ds=todays(), a=ds.find(q=>q.id===id); return a&&order().find(x=>x.c===a.c&&x.id!==id&&can(x)&&!ds.some(y=>y.k===x.k)) };
const canSwap=q=>!S.q.sw&&!S.q.dc[q.id]&&qv(q,1)<q.g&&!!swapFor(q.id);
function swapQuest(id){ rollover(); const q=todays().find(x=>x.id===id); if(!q||!canSwap(q)) return say(S.q.sw?'퀘스트 바꾸기는 하루에 한 번이에요':'지금은 바꿀 수 없어요');
  const n=swapFor(id); S.q.ids=S.q.ids.map(x=>x===id?n.id:x); S.q.sw=1; say(`퀘스트를 바꿨어요 — ${n.t}`); save(); render(); badge() }
/* 보상: 글라디 · 경험치 · 아이템 */
const rwTxt=r=>[r.gold?`${fmt(r.gold)} 글라디`:'',r.exp&&!(window.HW_PX&&window.HW_PX.lv>=30)?`경험치 ${r.exp}`:'',...Object.entries(r.it||{}).map(([k,v])=>`${k} ×${v}`)].filter(Boolean).join(' · ');
function reward(r,head){ const m=`${head} ${rwTxt(r)}`; if(r.gold) API.addGold(r.gold); if(r.it) API.addItems({...r.it}); say(m); window.SFX&&window.SFX('coin'); if(r.exp) try{ window.HW_PX&&window.HW_PX.gain(r.exp) }catch(e){} }
const qv=(q,daily)=>Math.min(q.g,(daily?S.q.d:S.q.w)[q.k]||0);
function claimableCount(){
  if(!ready) return 0; rollover();
  let n=0; todays().forEach(q=>{ if(qv(q,1)>=q.g&&!S.q.dc[q.id]) n++ }); weeks().forEach(q=>{ if(qv(q,0)>=q.g&&!S.q.wc[q.id]) n++ });
  const ds=todays(); if(ds.every(q=>S.q.dc[q.id])&&!S.q.dc.all) n++;
  if(S.att.last!==today()) n++;
  return n;
}
function badge(){ const n=claimableCount(); $$('[data-go="plaza"]').forEach(b=>{ if(n) b.dataset.badge=n; else delete b.dataset.badge }); lobbyQ() }

/* 행동 기록 연결 (achievements.js의 HW_ev 위에 덧붙임) */
const prevEv=window.HW_ev;
window.HW_ev=(n,c=1,x={})=>{
  try{ prevEv&&prevEv(n,c,x) }catch(e){}
  if(!ready) return;
  rollover();
  const ks=[n]; if(/^life_/.test(n)) ks.push('life'); if(/^craft_/.test(n)) ks.push('make'); if(n==='battle_win'||n==='battle_lose') ks.push('battle'); if(/^duo_/.test(n)) ks.push('duo');
  ks.forEach(k=>{ S.q.d[k]=(S.q.d[k]||0)+(+c||0); S.q.w[k]=(S.q.w[k]||0)+(+c||0) });
  bossEv(n,x);
  badge(); if(document.body.dataset.screen==='plaza'&&(tab==='quest'||tab==='attend')) render();
};

/* ---------------- 출석 ---------------- */
function attend(){
  rollover(); const t=today(); if(S.att.last===t) return say('오늘은 이미 출석했어요');
  S.att.streak=(S.att.last===yesterday()?S.att.streak:0)+1; S.att.last=t;
  S.att.days.push(t); if(S.att.days.length>400) S.att.days=S.att.days.slice(-400);
  const cfg=attendCfg(), cyc=((S.att.streak-1)%28)+1; let bonus=0;
  if(cyc===7) bonus=+cfg.b7||0; if(cyc===14) bonus=+cfg.b14||0; if(cyc===28) bonus=+cfg.b28||0;
  API.addGold((+cfg.daily||0)+bonus);
  window.HW_ev('att',1);
  say(`출석 완료! ${S.att.streak}일 연속 · ${fmt(+cfg.daily||0)} 글라디${bonus?` + 연속 보너스 ${fmt(bonus)} 글라디`:''}`);
  window.SFX&&window.SFX('coin'); save(); publishProfile(); render(); badge();
}
function attendHTML(){
  const cfg=attendCfg(), t=new Date(), y=t.getFullYear(), m=t.getMonth(), first=new Date(y,m,1).getDay(), dim=new Date(y,m+1,0).getDate();
  const set=new Set(S.att.days), done=S.att.last===today(), cyc=S.att.streak?((S.att.streak-1)%28)+1:0;
  const cells=[]; for(let i=0;i<first;i++) cells.push('<i></i>');
  for(let d=1;d<=dim;d++){ const k=`${y}-${pad(m+1)}-${pad(d)}`; cells.push(`<span class="pl-day ${set.has(k)?'on':''} ${d===t.getDate()?'today':''}"><b>${d}</b>${set.has(k)?'<svg viewBox="0 0 24 24" aria-label="출석"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M7.5 12.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>':''}</span>`) }
  const ms=[[7,cfg.b7],[14,cfg.b14],[28,cfg.b28]];
  return `<div class="pl-split"><div class="pl-card pl-att">
      <small class="eyebrow">DAILY CHECK-IN · ${y}.${pad(m+1)}</small>
      <div class="pl-cal-h">${['일','월','화','수','목','금','토'].map(x=>`<i>${x}</i>`).join('')}</div>
      <div class="pl-cal">${cells.join('')}</div></div>
    <div class="pl-card pl-att-side">
      <small class="eyebrow">STREAK</small><div class="pl-big"><b>${S.att.streak}</b>일 연속</div>
      <p class="pl-mut">매일 출석하면 <b>${fmt(cfg.daily)} 글라디</b>, 연속 출석 7·14·28일째엔 보너스를 받아요. 하루라도 빠지면 처음부터 다시 셉니다.</p>
      <div class="pl-ms">${ms.map(([d,g])=>`<div class="${cyc>=d?'on':''}"><span>${d}일</span><b>+${fmt(g)}</b></div>`).join('')}</div>
      <button class="btn solid pl-go" data-plattend ${done?'disabled':''}>${done?'오늘 출석 완료':'출석 체크하기'}</button>
      <small class="pl-mut">이번 달 출석 ${S.att.days.filter(d=>d.startsWith(`${y}-${pad(m+1)}`)).length}일</small></div></div>`;
}

/* ---------------- 퀘스트 화면 ---------------- */
function questRow(q,daily){ const v=qv(q,daily), ok=v>=q.g, got=(daily?S.q.dc:S.q.wc)[q.id];
  return `<div class="pl-q ${got?'got':ok?'ok':''}"><div><b>${esc(q.t)}</b><div class="pl-bar"><i style="width:${Math.round(v/q.g*100)}%"></i></div><small class="mono">${v} / ${q.g}</small>${daily&&canSwap(q)?` <button class="pl-swap" data-plswap="${q.id}">다른 퀘스트로 바꾸기</button>`:''}</div>
    <span class="tag">${esc(rwTxt(q))}</span>${got?'<span class="mono pl-mut">수령 완료</span>':`<button class="btn sm ${ok?'solid':''}" data-plq="${q.id}" data-d="${daily?1:0}" ${ok?'':'disabled'}>${ok?'받기':'진행 중'}</button>`}</div>` }
function questHTML(){
  rollover(); const ds=todays(), ws=weeks(), allDone=ds.every(q=>S.q.dc[q.id]);
  const left=(()=>{ const n=new Date(), e=new Date(n); e.setHours(24,0,0,0); const s=Math.floor((e-n)/1000); return `${Math.floor(s/3600)}시간 ${Math.floor(s%3600/60)}분` })();
  return `<div class="pl-split"><div class="pl-card"><div class="pl-h"><div><small class="eyebrow">DAILY QUEST</small><h3>오늘의 퀘스트</h3></div><small class="mono pl-mut">초기화까지 ${left}</small></div>
      ${ds.map(q=>questRow(q,1)).join('')}
      <div class="pl-q all ${S.q.dc.all?'got':allDone?'ok':''}"><div><b>오늘의 퀘스트 모두 완료</b><small class="pl-mut">위 퀘스트 보상을 모두 받으면 추가 보상</small></div><span class="tag inv">${esc(rwTxt(DALL))}</span>${S.q.dc.all?'<span class="mono pl-mut">수령 완료</span>':`<button class="btn sm ${allDone?'solid':''}" data-plqall ${allDone?'':'disabled'}>${allDone?'받기':'진행 중'}</button>`}</div></div>
    <div class="pl-card"><div class="pl-h"><div><small class="eyebrow">WEEKLY QUEST · ${esc(isoWeek())}</small><h3>주간 퀘스트</h3></div><small class="mono pl-mut">월요일 0시 초기화</small></div>
      ${ws.map(q=>questRow(q,0)).join('')}
      ${online()?'':'<p class="pl-mut">로그인하면 라운지·방명록·주간 보스 퀘스트도 나와요.</p>'}</div></div>`;
}
function claimQuest(id,daily){
  const q=(daily?DAILY:WEEKLY).find(x=>x.id===id); if(!q) return; const box=daily?S.q.dc:S.q.wc;
  if(box[id]||qv(q,daily)<q.g) return; box[id]=Date.now(); reward(q,'퀘스트 보상');
  if(daily) window.HW_ev('dq',1);
  save(); render(); badge();
}
const allReady=()=>!S.q.dc.all&&todays().every(q=>S.q.dc[q.id]);
function claimAll(){ rollover(); if(!allReady()) return; S.q.dc.all=Date.now(); reward(DALL,'일일 퀘스트 모두 완료!'); save(); render(); badge() }

/* ---------------- 로비의 오늘의 퀘스트 ---------------- */
const lbMini=matchMedia('(max-width:1240px)');
function lobbyQ(){
  const body=$('#lobby .lb-body'); if(!body) return; let el=$('#lbQuest');
  if(!ready){ if(el) el.hidden=true; return }
  if(!el){ el=document.createElement('section'); el.id='lbQuest'; el.setAttribute('aria-label','오늘의 퀘스트') }
  const host=lbMini.matches?$('#lobby .lb-right'):body; if(el.parentElement!==host) host.appendChild(el);
  const ds=todays(), done=ds.filter(q=>S.q.dc[q.id]).length;
  const h=`<button class="lq-h" data-lqopen><span>FIG.03</span><b>오늘의 퀘스트</b><span>${done} / ${ds.length}</span></button>
    ${ds.map(q=>{ const v=qv(q,1), got=S.q.dc[q.id], ok=v>=q.g; return `<div class="lq-r ${got?'got':ok?'ok':''}"><span>${esc(q.t)}</span>${got?'<small>완료</small>':ok?`<button data-plq="${q.id}" data-d="1">받기</button>`:`<small>${v} / ${q.g}</small>`}</div>` }).join('')}
    <div class="lq-r all ${S.q.dc.all?'got':''}"><span>모두 완료 보너스</span>${S.q.dc.all?'<small>받음</small>':allReady()?'<button data-plqall>받기</button>':`<small>${done} / ${ds.length}</small>`}</div>`;
  el.hidden=false; if(el._h!==h){ el._h=h; el.innerHTML=h }
}
try{ lbMini.addEventListener('change',lobbyQ) }catch(e){}

/* ---------------- 주간 보스 ---------------- */
let BOSS=null, bossLoading=false, RET=false;
async function loadBoss(){ if(!online()||bossLoading) return; bossLoading=true; try{ BOSS=await rpc('hw_boss_state') }catch(e){ BOSS={error:e.message||String(e)} } bossLoading=false; if(document.body.dataset.screen==='plaza'&&tab==='boss') render() }
const bossIdx=()=>{ const w=(BOSS&&BOSS.week)||isoWeek(); const n=+(w.split('W')[1]||0); const names=API.coopNames(); return names.length?n%names.length:0 };
function weekEndLeft(){ const n=new Date(), e=new Date(n); const day=n.getDay()||7; e.setDate(n.getDate()+(8-day)); e.setHours(0,0,0,0); const s=Math.max(0,Math.floor((e-n)/1000)); return `${Math.floor(s/86400)}일 ${Math.floor(s%86400/3600)}시간` }
function bossHTML(){
  if(!online()) return needLogin('주간 보스');
  if(!BOSS){ loadBoss(); return '<p class="mono pl-mut">불러오는 중…</p>' }
  if(BOSS.error) return `<p class="hw-err">불러오기 실패: ${esc(BOSS.error)} — setup.sql 최신 버전을 실행했는지 확인하세요.</p>`;
  const cfg=weeklyCfg(), hp=Math.max(1,+cfg.hp||1), left=Math.max(0,hp-BOSS.total), dead=left<=0, name=API.coopNames()[bossIdx()]||'주간 보스', wk=BOSS.week;
  const canPart=BOSS.my>0&&!S.wb.part[wk], canKill=dead&&BOSS.my>0&&!S.wb.kill[wk], rl=API.raidLock?API.raidLock(bossIdx()):'';
  return `<div class="pl-split boss"><div class="pl-card pl-boss">
      <small class="eyebrow">WEEKLY BOSS · ${esc(wk)}</small>
      <div class="pl-boss-top"><span class="pl-boss-ic" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="M24 3l18 10.5v21L24 45 6 34.5v-21z" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 14l9 5v10l-9 5-9-5V19z" fill="currentColor"/></svg></span>
        <div><h3>${esc(name)}</h3><small class="pl-mut">모두가 함께 체력을 깎는 이번 주 보스 · 남은 기간 ${weekEndLeft()}</small></div></div>
      <div class="pl-hp ${dead?'dead':''}"><i style="width:${(left/hp*100).toFixed(1)}%"></i><span>${dead?'토벌 완료!':`${fmt(left)} / ${fmt(hp)}`}</span></div>
      <div class="pl-kv"><span>참여 인원</span><b>${fmt(BOSS.players)}명</b><span>내 누적 피해</span><b>${fmt(BOSS.my)}</b><span>오늘 남은 도전</span><b>${BOSS.tries_left} / ${BOSS.tries}</b></div>
      <div class="pl-acts"><button class="btn solid pl-go" data-plboss ${BOSS.tries_left>0&&!dead&&!rl?'':'disabled'}>${dead?'이번 주 토벌 완료':rl?'입장 조건 미달성':BOSS.tries_left>0?'도전하기 →':'오늘 도전 끝 (내일 다시)'}</button></div>
      ${rl&&!dead?`<p class="hw-raid-lock">입장 조건 · ${esc(rl)}</p>`:''}
      <p class="pl-mut">보스와 협동 전투를 치르면 결과에 따라 피해가 기록돼요. 빨리 이길수록 큰 피해(최대 3,000), 져도 깎은 만큼 기록됩니다.</p>
      <div class="pl-rw"><div class="${canPart?'ok':''}"><span>참여 보상</span><b>${fmt(cfg.part)} 글라디</b>${S.wb.part[wk]?'<small class="mono">수령 완료</small>':`<button class="btn sm ${canPart?'solid':''}" data-plbr="part" ${canPart?'':'disabled'}>받기</button>`}</div>
        <div class="${canKill?'ok':''}"><span>토벌 보상</span><b>${fmt(cfg.kill)} 글라디</b>${S.wb.kill[wk]?'<small class="mono">수령 완료</small>':`<button class="btn sm ${canKill?'solid':''}" data-plbr="kill" ${canKill?'':'disabled'}>받기</button>`}</div></div></div>
    <div class="pl-card"><div class="pl-h"><div><small class="eyebrow">TOP DAMAGE</small><h3>이번 주 기여 순위</h3></div><button class="btn sm ghost" data-plreload>새로고침</button></div>
      ${(BOSS.top||[]).map((t,i)=>`<button class="pl-rank" data-plprof="${esc(t.user_id)}"><em>${i+1}</em><b>${esc(t.nick||'이름 없는 시드')}</b><span class="mono">${fmt(t.dmg)}</span></button>`).join('')||'<p class="pl-mut">아직 아무도 도전하지 않았어요. 첫 번째가 되어 보세요!</p>'}</div></div>`;
}
function startBoss(){ if(!BOSS||BOSS.tries_left<=0) return; const rl=API.raidLock?API.raidLock(bossIdx()):''; if(rl){ say(rl); return } window.HW_WEEKLY={co:bossIdx(),week:BOSS.week}; API.startBattle(bossIdx()) }
async function bossEv(n,x){
  const W=window.HW_WEEKLY; if(!W||(n!=='battle_win'&&n!=='battle_lose')) return;
  window.HW_WEEKLY=null; RET=true;
  const dmg=n==='battle_win'?Math.min(3000,1500+Math.max(0,Math.round((180-(x.t||180))*8))):Math.min(1400,Math.round((x.dealt||0)*12)+100);
  try{ const r=await rpc('hw_boss_hit',{p_dmg:dmg}); if(r&&r.ok){ say(`주간 보스에 ${fmt(r.dmg)} 피해! (오늘 남은 도전 ${r.tries_left})`); window.HW_ev('boss',1) } else say(r&&r.reason==='tries'?'오늘 도전 횟수를 모두 썼어요':'기록하지 못했어요') }
  catch(e){ say('주간 보스 기록 실패: '+(e.message||e)) }
  BOSS=null; loadBoss();
}
/* 전투가 끝나면 협동 전투 대신 광장으로 돌아오기 */
const sw=window.HW_storyWin, sl=window.HW_storyLose, sv=window.HW_storyLeave;
window.HW_storyWin=()=>{ if(RET){ RET=false; tab='boss'; API.go('plaza'); return true } return sw?sw():false };
window.HW_storyLose=()=>{ if(RET){ RET=false; tab='boss'; API.go('plaza'); return true } return sl?sl():false };
window.HW_storyLeave=()=>{ if(window.HW_WEEKLY&&document.body.dataset.screen!=='battle') window.HW_WEEKLY=null; sv&&sv() };
function claimBoss(k){ const cfg=weeklyCfg(), wk=BOSS&&BOSS.week; if(!wk) return; const g=k==='part'?+cfg.part:+cfg.kill;
  if(S.wb[k][wk]) return; if(k==='part'&&!(BOSS.my>0)) return; if(k==='kill'&&!(BOSS.total>=cfg.hp&&BOSS.my>0)) return;
  S.wb[k][wk]=Date.now(); API.addGold(g); say(`${k==='part'?'참여':'토벌'} 보상 ${fmt(g)} 글라디`); window.SFX&&window.SFX('coin'); save(); render() }

/* ---------------- 라운지 ---------------- */
let LOUNGE=null, lgCh=null, lgBusy=false;
async function loadLounge(){
  if(!online()) return;
  try{ const {data,error}=await HW.sb.from('hw_lounge').select('id,user_id,nick,title,body,created_at').order('created_at',{ascending:false}).limit(80); if(error) throw error; LOUNGE=data||[] }
  catch(e){ LOUNGE={error:e.message||String(e)} }
  if(!lgCh){ try{ lgCh=HW.sb.channel('hw-lounge').on('postgres_changes',{event:'*',schema:'public',table:'hw_lounge'},p=>{
      if(!Array.isArray(LOUNGE)) return;
      if(p.eventType==='INSERT'&&p.new&&!LOUNGE.some(x=>x.id===p.new.id)) LOUNGE.unshift(p.new);
      if(p.eventType==='DELETE'&&p.old) LOUNGE=LOUNGE.filter(x=>x.id!==p.old.id);
      if(document.body.dataset.screen==='plaza'&&tab==='lounge') renderList() }).subscribe() }catch(e){} }
  if(document.body.dataset.screen==='plaza'&&tab==='lounge') render();
}
const canDel=uid=>HW.isAdmin||(HW.user&&uid===HW.user.id);
const postHTML=p=>`<article class="pl-post"><div class="pl-post-h"><button class="pl-who" data-plprof="${esc(p.user_id||'')}">${p.title?`<span class="hw-title">${esc(p.title)}</span>`:''}<b>${esc(p.nick||'이름 없는 시드')}</b></button><small class="mono pl-mut">${ago(p.created_at)}</small>${canDel(p.user_id)?`<button class="pl-del" data-pldel="${p.id}" aria-label="삭제">✕</button>`:''}</div><p>${esc(p.body).replace(/\n/g,'<br>')}</p></article>`;
function renderList(){ const el=$('#plLounge'); if(el&&Array.isArray(LOUNGE)) el.innerHTML=LOUNGE.map(postHTML).join('')||'<p class="pl-mut">아직 글이 없어요. 첫 인사를 남겨 보세요!</p>' }
function loungeHTML(){
  if(!online()) return needLogin('라운지');
  if(!LOUNGE){ loadLounge(); return '<p class="mono pl-mut">불러오는 중…</p>' }
  if(LOUNGE.error) return `<p class="hw-err">불러오기 실패: ${esc(LOUNGE.error)}</p>`;
  return `<div class="pl-lounge"><form class="pl-card pl-write" data-plpost><small class="eyebrow">LOUNGE</small><textarea name="b" maxlength="300" rows="3" placeholder="모두에게 한마디 (Enter 등록 · Shift+Enter 줄바꿈)"></textarea>
      <div class="pl-acts"><small class="mono pl-mut" data-plcnt>0 / 300</small><button class="btn solid">남기기</button></div></form>
    <div class="pl-feed" id="plLounge">${LOUNGE.map(postHTML).join('')||'<p class="pl-mut">아직 글이 없어요. 첫 인사를 남겨 보세요!</p>'}</div></div>`;
}
async function postLounge(f){
  const b=f.b.value.trim(); if(!b||lgBusy) return; lgBusy=true;
  try{ const r=await rpc('hw_lounge_post',{p_body:b}); if(!r.ok){ say(r.reason==='slow'?'조금만 천천히 써 주세요 (5초)':r.reason==='length'?'1~300자로 써 주세요':'글을 남길 수 없어요'); return }
    f.b.value=''; window.HW_ev('lounge',1); const {data}=await HW.sb.from('hw_lounge').select('id,user_id,nick,title,body,created_at').eq('id',r.id).maybeSingle();
    if(data&&Array.isArray(LOUNGE)&&!LOUNGE.some(x=>x.id===data.id)) LOUNGE.unshift(data); renderList() }
  catch(e){ say('실패: '+(e.message||e)) } finally{ lgBusy=false }
}

/* ---------------- 랭킹 ---------------- */
const RANKS=[['ach_pts','업적 점수','점'],['gold','글라디','글라디'],['wins','전투 승리','승'],['story','스토리','화'],['hearts','하트','♥'],['streak','연속 출석','일'],['boss','주간 보스','']];
let rkTab='ach_pts', RK={};
async function loadRank(k){
  if(!online()) return;
  try{
    if(k==='boss'){ const s=await rpc('hw_boss_state'); RK[k]=(s.top||[]).map(t=>({user_id:t.user_id,nick:t.nick,v:t.dmg})) }
    else{ const {data,error}=await HW.sb.from('hw_profiles').select(`user_id,nick,title,${k}`).order(k,{ascending:false}).limit(50); if(error) throw error; RK[k]=(data||[]).map(r=>({user_id:r.user_id,nick:r.nick,title:r.title,v:r[k]})) }
  }catch(e){ RK[k]={error:e.message||String(e)} }
  if(document.body.dataset.screen==='plaza'&&tab==='rank') render();
}
function rankHTML(){
  if(!online()) return needLogin('랭킹');
  const L=RK[rkTab], unit=(RANKS.find(r=>r[0]===rkTab)||[])[2];
  if(!L) loadRank(rkTab);
  const me=HW.user&&HW.user.id, mine=Array.isArray(L)?L.findIndex(r=>r.user_id===me):-1;
  return `<div class="pl-card"><div class="pl-seg" role="tablist">${RANKS.map(([k,l])=>`<button role="tab" aria-selected="${k===rkTab}" data-plrk="${k}">${l}</button>`).join('')}</div>
    <p class="pl-mut">${mine>=0?`내 순위 <b>${mine+1}위</b>`:'내 순위: 50위 밖이거나 아직 기록이 없어요'} · 기록은 몇 분마다 갱신돼요</p>
    ${!L?'<p class="mono pl-mut">불러오는 중…</p>':L.error?`<p class="hw-err">${esc(L.error)}</p>`:L.map((r,i)=>`<button class="pl-rank ${r.user_id===me?'me':''} ${i<3?'top':''}" data-plprof="${esc(r.user_id)}"><em>${i+1}</em><span>${r.title?`<span class="hw-title">${esc(r.title)}</span>`:''}<b>${esc(r.nick||'이름 없는 시드')}</b></span><span class="mono">${fmt(r.v)} ${unit}</span></button>`).join('')||'<p class="pl-mut">아직 순위가 없어요.</p>'}</div>`;
}

/* ---------------- 쿠폰 ---------------- */
const CP_MSG={invalid:'없거나 사용이 끝난 쿠폰이에요',expired:'기간이 지난 쿠폰이에요',soldout:'선착순이 모두 끝났어요',used:'이미 사용한 쿠폰이에요',login:'로그인이 필요해요'};
function couponHTML(){
  if(!online()) return needLogin('쿠폰');
  return `<form class="pl-card pl-coupon" data-plcoupon><small class="eyebrow">COUPON</small><h3>쿠폰 코드 입력</h3>
    <p class="pl-mut">이벤트·공지·SNS에서 받은 쿠폰 코드를 입력하면 보상을 받아요. 쿠폰마다 계정당 한 번씩 쓸 수 있습니다.</p>
    <div class="pl-acts"><input name="c" maxlength="32" placeholder="예: HELLOWORLD" autocapitalize="characters" spellcheck="false"><button class="btn solid">받기</button></div></form>`;
}
async function useCoupon(f){
  const c=f.c.value.trim(); if(!c) return;
  try{ const r=await rpc('hw_redeem_coupon',{p_code:c}); if(!r.ok) return say(CP_MSG[r.reason]||'쿠폰을 쓸 수 없어요');
    const rw=r.reward||{}, items={}; (rw.items||[]).forEach(x=>{ if(x&&x.n) items[x.n]=(items[x.n]||0)+(+x.q||1) });
    if(rw.gold) API.addGold(+rw.gold); if(Object.keys(items).length) API.addItems(items);
    f.c.value=''; say(`쿠폰 보상: ${[rw.gold?`${fmt(rw.gold)} 글라디`:'',...Object.entries(items).map(([k,v])=>`${k} ×${v}`)].filter(Boolean).join(', ')||'받았어요'}`); window.SFX&&window.SFX('coin'); save() }
  catch(e){ say('실패: '+(e.message||e)) }
}

/* ---------------- 프로필 공개 (랭킹·구경용) ---------------- */
let lastPub='';
window.HW_publishProfile=()=>publishProfile();
let NOLV=false;
async function publishProfile(force){
  if(!online()||(!ready&&!force)||HW.gated) return;
  try{
    const s=API.getState(), A=window.HW_ACH, ach=A?A.get():{done:{},stats:{}}, list=A?A.list:[];
    const houses=API.houses(), hn=(houses.find(h=>h[0]===s.mainHouse)||[])[1]||null;
    const row={user_id:HW.user.id,nick:s.name||API.name,title:window.HW_TITLE?window.HW_TITLE()||null:null,look:s.look||null,
      ach_pts:list.filter(a=>ach.done[a.id]).reduce((t,a)=>t+a.pts,0),ach_n:Object.keys(ach.done||{}).length,gold:s.gold||0,
      wins:(ach.stats||{}).battle_win||0,story:((s.sp||{}).done||[]).length,streak:S.att.streak||0,house:hn,...(NOLV?{}:{lv:window.HW_PX?window.HW_PX.lv:1}),updated_at:new Date().toISOString()};
    const j=JSON.stringify({...row,updated_at:0}); if(j===lastPub&&!force) return;
    let {error}=await HW.sb.from('hw_profiles').upsert(row);
    if(error&&'lv' in row){ const r2={...row}; delete r2.lv; ({error}=await HW.sb.from('hw_profiles').upsert(r2)); if(!error) NOLV=true }   /* setup.sql 16(레벨 권한) 실행 전 */
    if(!error) lastPub=j;
  }catch(e){}
}
setInterval(publishProfile,90000);
document.addEventListener('visibilitychange',()=>{ if(document.hidden) publishProfile() });

/* ---------------- 프로필 구경 · 방명록 · 하트 ---------------- */
function emblem(l){ l=l||{}; const c1=esc(l.c1||'#1d3ce0'), c2=esc(l.c2||'#ffffff'), sh=+l.shape||0;
  const inner=sh===1?'<path d="M40 18l19 11v22L40 62 21 51V29z"/>':sh===2?'<path d="M40 16l24 24-24 24-24-24z"/>':sh===3?'<path d="M40 16l6 16 17 1-13 11 4 17-14-9-14 9 4-17-13-11 17-1z"/>':'<circle cx="40" cy="40" r="20"/>';
  return `<svg class="pl-emb" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="${c1}"/>${+l.ring?`<circle cx="40" cy="40" r="31" fill="none" stroke="${c2}" stroke-width="3"/>`:''}<g fill="${c2}">${inner}</g></svg>` }
async function openProfile(uid){
  if(!uid) return; if(!online()) return say('로그인하면 다른 캐릭터를 구경할 수 있어요');
  let el=$('#hwProf'); if(!el){ el=document.createElement('div'); el.id='hwProf'; el.className='hw-letter pl-prof'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
  el.hidden=false; el.innerHTML='<div class="hw-letter-card"><p class="mono">불러오는 중…</p></div>'; el.dataset.uid=uid;
  try{
    const [p,g]=await Promise.all([HW.sb.from('hw_profiles').select('*').eq('user_id',uid).maybeSingle(),HW.sb.from('hw_guestbook').select('id,from_id,nick,title,body,created_at').eq('to_id',uid).order('created_at',{ascending:false}).limit(40)]);
    if(p.error) throw p.error;
    const P=p.data, G=g.data||[], me=HW.user.id===uid;
    if(!P){ el.innerHTML=`<div class="hw-letter-card"><button class="icon-btn hw-letter-x" data-plx aria-label="닫기">✕</button><p>아직 프로필이 없는 캐릭터예요.</p></div>`; return }
    el.innerHTML=`<div class="hw-letter-card pl-prof-card"><button class="icon-btn hw-letter-x" data-plx aria-label="닫기">✕</button>
      <div class="pl-prof-top">${emblem(P.look)}<div><small class="mono">CHARACTER PROFILE${me?' · 나':''}</small><h2 class="serif">${P.title?`<span class="hw-title">${esc(P.title)}</span>`:''}${esc(P.nick||'이름 없는 시드')} <small class="pl-lv">Lv.${esc(me&&window.HW_PX?window.HW_PX.lv:(P.lv||1))}</small></h2>
        <small class="pl-mut">${P.house?`${esc(P.house)} · `:''}마지막 활동 ${ago(P.updated_at)}</small></div></div>
      ${P.img&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(P.img)?`<div class="pl-img"><img src="${P.img}" alt="${esc(P.nick||'')}의 캐릭터 이미지"></div>`:me?'<p class="pl-bio pl-mut">캐릭터 화면에서 넣은 캐릭터 이미지가 여기에 보여요.</p>':''}
      ${P.bio?`<p class="pl-bio">${esc(P.bio)}</p>`:me?'<p class="pl-bio pl-mut">캐릭터 화면에서 나를 소개하는 글을 쓸 수 있어요.</p>':''}
      <div class="pl-stats">${[['업적 점수',P.ach_pts],['업적',P.ach_n],['전투 승리',P.wins],['스토리',P.story],['연속 출석',P.streak],['하트',P.hearts]].map(([k,v])=>`<div><b>${fmt(v)}</b><span>${k}</span></div>`).join('')}</div>
      ${me?'':`<div class="pl-acts"><button class="btn solid" data-plheart="${esc(uid)}">♥ 하트 보내기</button><button class="btn" data-plgift="${esc(uid)}" data-n="${esc(P.nick||'')}">선물 보내기</button></div><div id="plGiftBox"></div>`}
      <div class="pl-h"><div><small class="eyebrow">GUESTBOOK</small><h3>방명록 <em class="mono">${G.length}</em></h3></div></div>
      ${me?'':`<form class="pl-acts" data-plguest><input name="b" maxlength="150" placeholder="${esc(P.nick||'')}에게 한마디 (150자)"><button class="btn">남기기</button></form>`}
      <div class="pl-gb">${G.map(x=>`<div class="pl-post"><div class="pl-post-h"><button class="pl-who" data-plprof="${esc(x.from_id||'')}">${x.title?`<span class="hw-title">${esc(x.title)}</span>`:''}<b>${esc(x.nick||'이름 없는 시드')}</b></button><small class="mono pl-mut">${ago(x.created_at)}</small>${HW.isAdmin||me||x.from_id===HW.user.id?`<button class="pl-del" data-plgdel="${x.id}" aria-label="삭제">✕</button>`:''}</div><p>${esc(x.body)}</p></div>`).join('')||'<p class="pl-mut">아직 방명록이 비어 있어요.</p>'}</div></div>`;
    window.HW_FRIENDS&&window.HW_FRIENDS.decorate&&window.HW_FRIENDS.decorate();
  }catch(e){ el.innerHTML=`<div class="hw-letter-card"><button class="icon-btn hw-letter-x" data-plx aria-label="닫기">✕</button><p class="hw-err">불러오기 실패: ${esc(e.message||e)}</p></div>` }
}
window.HW_openProfile=openProfile;

/* ---------------- 선물 (받는 사람 우편함으로) ---------------- */
const GIFT_MSG={self:'나에게는 보낼 수 없어요',nouser:'아직 광장에 온 적 없는 캐릭터예요',bad:'보낼 내용이 올바르지 않아요',limit:'오늘은 선물을 20번 모두 보냈어요',login:'로그인이 필요해요'};
/* 선물 창: 작은 인벤토리 창(js/invpick.js)에서 아이템을 눌러 담음 — 시간이 지나도 저절로 닫히지 않음 */
function giftForm(uid,nick){
  if(window.HW_INVPICK){ window.HW_INVPICK.compose({title:`${nick||'시드'}에게 선물`,sub:'GIFT · 받는 사람의 우편함으로',maxKinds:5,msgMax:80,okLabel:'선물 보내기',againLabel:'한 번 더 보내기',
      note:'하루 20번까지 · 친구에게 보내면 친밀도 +20~30',onSend:(items,g,m)=>giftCore(uid,items,g,m)}); return }
  const box=$('#plGiftBox'); if(!box) return; const s=API.getState(), own=Object.entries(s.inv||{}).filter(([k,v])=>v>0&&!(API.itemInfo&&API.itemInfo(k).bound)).sort((a,b)=>a[0].localeCompare(b[0],'ko'));
  const opt=`<option value="">아이템 선택</option>${own.map(([k,v])=>`<option value="${esc(k)}">${esc(k)} (보유 ${v})</option>`).join('')}`;
  box.innerHTML=`<form class="pl-gift" data-plgiftform data-uid="${esc(uid)}"><small class="eyebrow">GIFT → ${esc(nick)}</small>
    <div class="pl-gift-rows">${[0,1,2].map(i=>`<div class="pl-acts"><select name="i${i}" aria-label="아이템 ${i+1}">${opt}</select><input name="q${i}" type="number" min="1" value="1" aria-label="수량"></div>`).join('')}</div>
    <label class="pl-acts"><span class="pl-mut">글라디</span><input name="g" type="number" min="0" max="${Math.min(100000,s.gold||0)}" value="0"><span class="pl-mut">보유 ${fmt(s.gold||0)}</span></label>
    <input name="m" maxlength="80" placeholder="함께 보낼 한마디 (80자, 선택)">
    <div class="pl-acts"><small class="pl-mut">받는 사람의 우편함으로 바로 도착해요 · 하루 20번까지</small><button class="btn solid">보내기</button></div></form>`;
  box.querySelector('select').focus();
}
async function giftCore(uid,items,g,msg){
  const s=API.getState();
  for(const [k,q] of Object.entries(items)){ if(!(q>=1&&q<=999)) return {ok:false,msg:'수량은 1~999개로 정해 주세요'}; if((s.inv[k]||0)<q) return {ok:false,msg:`${k}이(가) 부족해요 (보유 ${s.inv[k]||0})`} }
  if(g<0||g>100000) return {ok:false,msg:'글라디는 0~100,000까지 보낼 수 있어요'}; if(g>(s.gold||0)) return {ok:false,msg:'글라디가 부족해요'};
  if(!g&&!Object.keys(items).length) return {ok:false,msg:'보낼 아이템이나 글라디를 골라 주세요'};
  const neg={}; Object.entries(items).forEach(([k,q])=>neg[k]=-q);
  API.addItems(neg); if(g) API.addGold(-g);                         /* 먼저 빼 두고, 실패하면 돌려줌 */
  try{ const r=await rpc('hw_gift_send',{p_to:uid,p_gold:g,p_items:items,p_msg:msg||null});
    if(!r||!r.ok){ API.addItems(items); if(g) API.addGold(g); return {ok:false,msg:GIFT_MSG[r&&r.reason]||'보낼 수 없어요'} }
    window.HW_ev('gift',1); setTimeout(()=>window.HW_FRIENDS&&window.HW_FRIENDS.reload&&window.HW_FRIENDS.reload(),800); save();
    return {ok:true,msg:window.HW_FRIENDS&&window.HW_FRIENDS.rel&&window.HW_FRIENDS.rel(uid)==='friend'?'선물을 보냈어요! 친밀도가 올랐어요 (+20~30 · 같은 친구에게 하루 3번까지)':'선물을 보냈어요! 상대의 우편함에 도착했어요.'} }
  catch(e){ API.addItems(items); if(g) API.addGold(g); return {ok:false,msg:'실패: '+(e.message||e)} }
}
window.HW_GIFT={send:giftCore,open:giftForm};
async function sendGift(f){
  const uid=f.dataset.uid, s=API.getState(), items={};
  for(let i=0;i<3;i++){ const k=f['i'+i].value, q=Math.floor(+f['q'+i].value||0); if(!k) continue; if(q<1||q>999) return say('수량은 1~999개로 정해 주세요'); items[k]=(items[k]||0)+q }
  for(const [k,q] of Object.entries(items)) if((s.inv[k]||0)<q) return say(`${k}이(가) 부족해요 (보유 ${s.inv[k]||0})`);
  const g=Math.floor(+f.g.value||0); if(g<0||g>100000) return say('글라디는 0~100,000까지 보낼 수 있어요'); if(g>(s.gold||0)) return say('글라디가 부족해요');
  if(!g&&!Object.keys(items).length) return say('보낼 아이템이나 글라디를 골라 주세요');
  const btn=f.querySelector('.btn.solid'); btn.disabled=true;
  const neg={}; Object.entries(items).forEach(([k,q])=>neg[k]=-q);
  API.addItems(neg); if(g) API.addGold(-g);                         /* 먼저 빼 두고, 실패하면 돌려줌 */
  try{ const r=await rpc('hw_gift_send',{p_to:uid,p_gold:g,p_items:items,p_msg:f.m.value.trim()||null});
    if(!r||!r.ok){ API.addItems(items); if(g) API.addGold(g); btn.disabled=false; return say(GIFT_MSG[r&&r.reason]||'보낼 수 없어요') }
    window.HW_ev('gift',1); say(window.HW_FRIENDS&&window.HW_FRIENDS.rel&&window.HW_FRIENDS.rel(uid)==='friend'?'선물을 보냈어요! 친밀도가 올랐어요 (+20~30 · 같은 친구에게 하루 3번까지)':'선물을 보냈어요!'); setTimeout(()=>window.HW_FRIENDS&&window.HW_FRIENDS.reload&&window.HW_FRIENDS.reload(),800); window.SFX&&window.SFX('ok'); save(); $('#plGiftBox').innerHTML='<p class="pl-mut">선물을 보냈어요. 상대의 우편함에 도착했습니다.</p>' }
  catch(e){ API.addItems(items); if(g) API.addGold(g); btn.disabled=false; say('실패: '+(e.message||e)) }
}
/* 받은 선물 → 게임 우편함 (받기를 누르면 서버에서 한 번만 지급) */
let giftCh=null;
async function loadGifts(){
  if(!online()) return 0;
  try{ const {data,error}=await HW.sb.from('hw_gifts').select('id,from_id,nick,gold,items,msg,created_at').eq('to_id',HW.user.id).is('claimed_at',null).order('created_at',{ascending:false}).limit(50); if(error) throw error;
    const M=API.mails; let added=0;
    (data||[]).forEach(x=>{ if(M.some(m=>m.gid===x.id)) return; const items={...(x.items||{})}; if(x.gold) items['글라디']=x.gold;
      const d=new Date(x.created_at); M.unshift({gid:x.id,from:x.nick||'이름 없는 시드',t:`${x.nick||'누군가'}의 선물`,body:x.msg||'선물이 도착했어요.',items,exp:`${d.getMonth()+1}.${d.getDate()}`,read:false,got:false}); added++ });
    if(added) API.refreshMail(); return added;
  }catch(e){ return 0 }
}
window.HW_giftClaim=async(m,quiet)=>{
  if(m._busy) return; m._busy=true;
  try{ const r=await rpc('hw_gift_claim',{p_id:m.gid});
    if(r&&r.ok){ if(r.gold) API.addGold(r.gold); if(r.items&&Object.keys(r.items).length) API.addItems(r.items); m.got=true; if(!quiet) say(`${m.t}을(를) 받았어요`); window.SFX&&window.SFX('coin'); save() }
    else { m.got=true; if(!quiet) say('이미 받은 선물이에요') } }
  catch(e){ say('받기 실패: '+(e.message||e)) } finally{ m._busy=false; API.refreshMail() }
};
function startGifts(){
  if(!online()||giftCh) return;
  loadGifts();
  try{ giftCh=HW.sb.channel('hw-gifts-'+HW.user.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'hw_gifts',filter:`to_id=eq.${HW.user.id}`},async()=>{ const n=await loadGifts(); if(n) say('선물이 도착했어요 — 우편함을 확인하세요') }).subscribe() }catch(e){}
  setInterval(loadGifts,120000);
}


/* ---------------- 시드 명단 · 유저 검색 ---------------- */
const PPL={list:null,at:0,loading:false,err:'',q:'',onlyOn:false};
async function loadPeople(force){
  if(!online()||PPL.loading) return;
  if(!force&&PPL.list&&Date.now()-PPL.at<60000) return;
  PPL.loading=true;
  try{ const cols='user_id,nick,title,look,ach_pts,ach_n,wins,story,hearts,streak,updated_at'; let {data,error}=await HW.sb.from('hw_profiles').select(cols+',lv').order('updated_at',{ascending:false}).limit(1000); if(error) ({data,error}=await HW.sb.from('hw_profiles').select(cols).order('updated_at',{ascending:false}).limit(1000)); if(error) throw error; PPL.list=data||[]; PPL.err='' }
  catch(e){ PPL.err=e.message||String(e); PPL.list=PPL.list||[] }
  finally{ PPL.loading=false; PPL.at=Date.now() }
  if(document.body.dataset.screen==='plaza'&&tab==='people') renderPeople();
  API.renderFriends&&API.renderFriends();
}
const isOn=uid=>HW.isOnline?HW.isOnline(uid):false;
function peopleFilter(q,onlyOn){
  const k=String(q||'').trim().toLowerCase();
  return (PPL.list||[]).map(p=>({...p,on:isOn(p.user_id)}))
    .filter(p=>(!k||String(p.nick||'').toLowerCase().includes(k)||String(p.title||'').toLowerCase().includes(k))&&(!onlyOn||p.on))
    .sort((a,b)=>(b.on-a.on)||(new Date(b.updated_at)-new Date(a.updated_at)));
}
window.HW_PEOPLE={
  find(q){ if(!online()) return []; if(!PPL.list) loadPeople(); return peopleFilter(q).slice(0,30) },
  loading:()=>online()&&!PPL.list&&PPL.loading,
  online, ago:t=>t?ago(t):'기록 없음', reload:()=>loadPeople(true)
};
const personCard=p=>`<button class="pl-person ${p.on?'on':''}" data-plprof="${esc(p.user_id)}">
    <span class="pl-person-em" aria-hidden="true">${emblem(p.look)}</span>
    <span class="pl-person-tx"><b>${p.title?`<span class="hw-title">${esc(p.title)}</span>`:''}${esc(p.nick||'이름 없는 시드')}${HW.user&&p.user_id===HW.user.id?' <span class="pl-mut" style="font-weight:400">(나)</span>':''}</b>
      <small><i class="pl-dot ${p.on?'on':''}"></i>Lv.${esc(HW.user&&p.user_id===HW.user.id&&window.HW_PX?window.HW_PX.lv:(p.lv||1))} · ${p.on?'접속 중':'최근 접속 '+ago(p.updated_at)}</small>
      <small class="mono pl-mut">업적 ${fmt(p.ach_n)} · 승리 ${fmt(p.wins)} · ♥ ${fmt(p.hearts)}</small></span></button>`;
function peopleListHTML(){
  if(PPL.err) return `<p class="hw-err">불러오기 실패: ${esc(PPL.err)}</p>`;
  if(!PPL.list) return '<p class="mono pl-mut">불러오는 중…</p>';
  const L=peopleFilter(PPL.q,PPL.onlyOn);
  return L.length?`<div class="pl-people">${L.slice(0,300).map(personCard).join('')}</div>${L.length>300?`<p class="pl-mut">${fmt(L.length)}명 중 300명만 보여요. 검색으로 좁혀 보세요.</p>`:''}`:`<p class="pl-mut">${PPL.q?`「${esc(PPL.q)}」에 맞는 시드가 없어요.`:PPL.onlyOn?'지금 접속 중인 시드가 없어요.':'아직 명단에 오른 시드가 없어요.'}</p>`;
}
function peopleSummary(){ const all=(PPL.list||[]).length, on=(PPL.list||[]).filter(p=>isOn(p.user_id)).length; return `전체 <b>${fmt(all)}</b>명 · 지금 접속 <b>${fmt(on)}</b>명` }
function renderPeople(){ const el=$('#plPeople'); if(el) el.innerHTML=peopleListHTML(); const sm=$('#plPeopleSum'); if(sm) sm.innerHTML=peopleSummary() }
function peopleHTML(){
  if(!online()) return needLogin('시드 명단');
  if(!PPL.list&&!PPL.loading) loadPeople();
  return `<div class="pl-card"><div class="pl-h"><div><small class="eyebrow">SEED REGISTRY</small><h3>시드 명단</h3><small class="pl-mut" id="plPeopleSum">${peopleSummary()}</small></div><button class="btn sm ghost" data-plpplreload>새로고침</button></div>
      <div class="pl-psearch"><input type="search" data-plpq value="${esc(PPL.q)}" placeholder="닉네임이나 호칭으로 검색" aria-label="시드 검색" autocomplete="off"><label class="pl-chk"><input type="checkbox" data-plpon ${PPL.onlyOn?'checked':''}> 접속 중만</label></div>
      <div id="plPeople">${peopleListHTML()}</div>
      <p class="pl-mut">이름을 누르면 프로필을 볼 수 있고, 하트·방명록·선물을 보낼 수 있어요. 명단은 한 번이라도 광장에 들른 시드가 올라가요.</p></div>`;
}
if(HW&&HW.on) HW.on('presence',()=>{ if(document.body.dataset.screen==='plaza'&&tab==='people') renderPeople() });

/* ---------------- 광장 화면 ---------------- */
const TABS=[['attend','출석 체크'],['quest','퀘스트'],['boss','주간 보스'],['lounge','라운지'],['people','시드 명단'],['rank','랭킹'],['coupon','쿠폰']];
function needLogin(what){ return `<div class="pl-card pl-need"><b>${esc(what)}은(는) 로그인한 계정에서 쓸 수 있어요</b><p class="pl-mut">${HW.sb?'로그인하거나 가입하면 다른 시드들과 함께할 수 있어요.':'서버(Supabase)를 연결하면 열리는 기능이에요. (관리자: README의 「Supabase 연결」)'}</p>${HW.sb&&!HW.user?'<button class="btn solid" data-acc="login">로그인 · 가입하기</button>':''}</div>` }
/* 피드 퀘스트는 서버 기록으로도 한 번 더 셈 — 다른 기기 · 다른 탭에서 올렸거나, 저장 전에 창을 닫아 기록이 빠진 경우에도 깨지게 */
let fqAt=0;
async function syncFeedQ(){
  if(!online()||!ready||Date.now()-fqAt<8000) return; fqAt=Date.now();
  try{ const since=new Date(); since.setHours(0,0,0,0); const iso=since.toISOString(), uid=HW.user.id;
    const [a,b]=await Promise.all([HW.sb.from('hw_posts').select('id',{count:'exact',head:true}).eq('user_id',uid).gte('created_at',iso),HW.sb.from('hw_comments').select('id',{count:'exact',head:true}).eq('user_id',uid).gte('created_at',iso)]);
    rollover(); let ch=false;
    [['sns_post',a&&a.count],['sns_cmt',b&&b.count]].forEach(([k,n])=>{ n=+n||0; if(n>(S.q.d[k]||0)){ S.q.w[k]=(S.q.w[k]||0)+(n-(S.q.d[k]||0)); S.q.d[k]=n; ch=true } });
    if(ch){ badge(); save(); if(document.body.dataset.screen==='plaza'&&tab==='quest') render() } }catch(e){}
}
if(HW.on){ HW.on('screen',id=>{ if(id==='plaza') syncFeedQ() }); HW.on('playerLoaded',()=>setTimeout(syncFeedQ,4000)) }
function render(){
  const box=$('#plMain'); if(!box) return; if(ready) rollover(); if(tab==='quest') syncFeedQ();
  const n=claimableCount(), ds=todays(), qd=ds.filter(q=>S.q.dc[q.id]).length;
  const body=tab==='attend'?attendHTML():tab==='quest'?questHTML():tab==='boss'?bossHTML():tab==='lounge'?loungeHTML():tab==='rank'?rankHTML():tab==='people'?peopleHTML():couponHTML();
  box.innerHTML=`<div class="pl-wrap"><header class="pl-head"><div><small class="eyebrow">PLAZA</small><h1 class="serif">광장</h1><p class="pl-mut">매일 들러 출석하고, 퀘스트와 주간 보스로 보상을 받고, 다른 시드들과 이야기 나누는 곳</p></div>
      <div class="pl-chips"><span><b>${S.att.streak}</b>일 연속 출석</span><span>오늘 퀘스트 <b>${qd}</b>/${ds.length}</span>${n?`<span class="hot">받을 보상 <b>${n}</b></span>`:''}</div></header>
    <nav class="pl-tabs" role="tablist">${TABS.map(([k,l])=>`<button role="tab" aria-selected="${k===tab}" data-pltab="${k}">${l}</button>`).join('')}</nav>
    <div class="pl-body">${body}</div></div>`;
}
window.HW_PLAZA={render,open:t=>{ if(t) tab=t; API.go('plaza') }};
if(HW&&HW.on){ HW.on('screen',id=>{ badge(); if(id==='plaza'){ if(tab==='boss') BOSS=null; render() } }); HW.on('applied',()=>{ badge(); if(document.body.dataset.screen==='plaza') render() }) }
setInterval(()=>{ if(!ready) return; const before=S.q.day; rollover(); if(before!==S.q.day){ badge(); if(document.body.dataset.screen==='plaza') render() } },60000);

document.addEventListener('click',async e=>{
  if(HW&&HW.editMode) return;
  const pr=e.target.closest('[data-plprof]'); if(pr&&pr.dataset.plprof){ openProfile(pr.dataset.plprof); return }
  if(e.target.closest('[data-plx]')||e.target.id==='hwProf'){ const el=$('#hwProf'); if(el) el.hidden=true; return }
  const ht=e.target.closest('[data-plheart]'); if(ht){ try{ const r=await rpc('hw_heart',{p_to:ht.dataset.plheart}); if(r.ok){ say('♥ 하트를 보냈어요'); window.HW_ev('heart',1); openProfile(ht.dataset.plheart) } else say(r.reason==='today'?'오늘은 이미 하트를 보냈어요':r.reason==='self'?'나에게는 보낼 수 없어요':'보낼 수 없어요') }catch(x){ say('실패: '+(x.message||x)) } return }
  const gf=e.target.closest('[data-plgift]'); if(gf){ giftForm(gf.dataset.plgift,gf.dataset.n); return }
  const gd=e.target.closest('[data-plgdel]'); if(gd){ const uid=$('#hwProf').dataset.uid; const {error}=await HW.sb.from('hw_guestbook').delete().eq('id',gd.dataset.plgdel); if(error) say('삭제 실패: '+error.message); openProfile(uid); return }
  const pr2=e.target.closest('[data-plpplreload]'); if(pr2){ loadPeople(true); return }
  const b=e.target.closest('[data-pltab],[data-plattend],[data-plq],[data-plqall],[data-plswap],[data-lqopen],[data-plboss],[data-plbr],[data-plreload],[data-pldel],[data-plrk]'); if(!b||!b.closest('#plaza,#lbQuest')) return;
  const d=b.dataset;
  if(d.pltab){ tab=d.pltab; if(tab==='boss') BOSS=null; if(tab==='people') loadPeople(); if(tab==='lounge'&&Array.isArray(LOUNGE)) loadLounge(); if(tab==='rank') RK={}; render(); return }
  if('plattend' in d){ attend(); return }
  if(d.plq){ claimQuest(d.plq,d.d==='1'); return }
  if('plqall' in d){ claimAll(); return }
  if(d.plswap){ swapQuest(d.plswap); return }
  if('lqopen' in d){ window.HW_PLAZA.open('quest'); return }
  if('plboss' in d){ startBoss(); return }
  if(d.plbr){ claimBoss(d.plbr); return }
  if('plreload' in d){ BOSS=null; render(); return }
  if(d.plrk){ rkTab=d.plrk; render(); return }
  if(d.pldel){ if(!confirm('이 글을 삭제할까요?')) return; const {error}=await HW.sb.from('hw_lounge').delete().eq('id',d.pldel); if(error) return say('삭제 실패: '+error.message); LOUNGE=Array.isArray(LOUNGE)?LOUNGE.filter(x=>String(x.id)!==String(d.pldel)):LOUNGE; renderList(); return }
});
document.addEventListener('change',e=>{ const c=e.target.closest&&e.target.closest('[data-plpon]'); if(c){ PPL.onlyOn=c.checked; renderPeople() } });
document.addEventListener('submit',e=>{
  const f=e.target;
  if(f.matches('[data-plpost]')){ e.preventDefault(); postLounge(f); return }
  if(f.matches('[data-plcoupon]')){ e.preventDefault(); useCoupon(f); return }
  if(f.matches('[data-plgiftform]')){ e.preventDefault(); sendGift(f); return }
  if(f.matches('[data-plguest]')){ e.preventDefault(); const uid=$('#hwProf').dataset.uid, b=f.b.value.trim(); if(!b) return;
    rpc('hw_guest_post',{p_to:uid,p_body:b}).then(r=>{ if(!r.ok) return say(r.reason==='slow'?'조금만 천천히 써 주세요 (5초)':'남길 수 없어요'); window.HW_ev('guest',1); openProfile(uid) }).catch(x=>say('실패: '+(x.message||x))); return }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){ const el=$('#hwProf'); if(el&&!el.hidden) el.hidden=true }
  const ta=e.target.closest&&e.target.closest('[data-plpost] textarea'); if(ta&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){ e.preventDefault(); ta.form.requestSubmit() }
});
document.addEventListener('input',e=>{ const pq=e.target.closest&&e.target.closest('[data-plpq]'); if(pq){ PPL.q=pq.value; renderPeople(); return } const ta=e.target.closest&&e.target.closest('[data-plpost] textarea'); if(ta){ const c=ta.form.querySelector('[data-plcnt]'); if(c) c.textContent=`${ta.value.length} / 300` } });

/* ---------------- 캐릭터 이미지 공유 (hw_profiles.img) ----------------
   캐릭터 화면에서 넣은 이미지를 작게(최대 320px JPEG) 줄여 서버에 올림 → 다른 사람이 프로필·전투 카드에서 봄 */
function shrink(src){ return new Promise(res=>{ if(!src) return res(null); const im=new Image(); im.onload=()=>{ const m=320,k=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement('canvas'); c.width=Math.max(1,Math.round(im.width*k)); c.height=Math.max(1,Math.round(im.height*k)); const x=c.getContext('2d'); x.fillStyle='#ffffff'; x.fillRect(0,0,c.width,c.height); x.drawImage(im,0,0,c.width,c.height); res(c.toDataURL('image/jpeg',.82)) }; im.onerror=()=>res(null); im.src=src }) }
const IMGST={st:'none',why:''};
async function uploadImg(src,quiet){
  if(!online()){ IMGST.st='off'; paintShare(); return false }
  IMGST.st='busy'; paintShare();
  try{
    if(src){ await publishProfile(true) }        /* 프로필 줄이 없으면 먼저 만듦 */
    const small=src?await shrink(src):null; if(src&&!small) throw new Error('이미지를 읽지 못했어요');
    let {data,error}=await HW.sb.rpc('hw_set_img',{p_img:small}); if(error) throw error;
    if(data&&data.ok===false&&data.reason==='noprofile'){ await publishProfile(true); ({data,error}=await HW.sb.rpc('hw_set_img',{p_img:small})); if(error) throw error }
    if(data&&data.ok===false) throw new Error({login:'로그인이 필요해요',bad:'이미지 형식이 맞지 않아요',noprofile:'프로필이 아직 없어요'}[data.reason]||data.reason||'실패');
    IMGST.st=src?'ok':'none'; IMGST.why=''; IMGC[HW.user.id]=small; paintShare();
    if(src&&!quiet) say('캐릭터 이미지를 공유했어요 — 다른 사람이 내 프로필·파티 카드에서 볼 수 있어요');
    return true;
  }catch(e){ console.warn('[HW] 캐릭터 이미지 공유 실패',e); IMGST.st='fail'; IMGST.why=e.message||String(e); paintShare(); if(src&&!quiet) say('캐릭터 이미지를 공유하지 못했어요: '+IMGST.why); return false }
}
/* 캐릭터 화면 이미지 칸 아래: 공유 상태 + 다시 공유 */
function paintShare(){
  const slot=$('#ciSlot'); if(!slot) return;
  let el=$('#ciShare'); if(!el){ el=document.createElement('div'); el.id='ciShare'; el.className='ci-share'; const acts=$('#ciDel')&&$('#ciDel').parentElement; (acts&&acts.parentElement===slot.parentElement?acts:slot).after(el) }
  const has=!!window.HW_CHARIMG;
  if(!online()){ el.innerHTML='<small>로그인하면 이미지가 다른 사람에게도 보여요</small>'; return }
  if(!has){ el.innerHTML='<small>이미지를 넣으면 다른 사람에게도 보여요</small>'; return }
  el.innerHTML=IMGST.st==='ok'?'<small class="ok">✓ 다른 사람에게 보이는 중</small><button class="btn sm ghost" data-ciresync>다시 올리기</button>'
    :IMGST.st==='busy'?'<small>공유하는 중…</small>'
    :IMGST.st==='fail'?`<small class="bad">공유 실패 — ${esc(IMGST.why)}</small><button class="btn sm solid" data-ciresync>다시 공유</button>`
    :'<small>아직 공유되지 않았어요</small><button class="btn sm solid" data-ciresync>다른 사람에게 보이게 공유</button>';
}
document.addEventListener('click',e=>{ if(e.target.closest('[data-ciresync]')) uploadImg(window.HW_CHARIMG||null) });
async function syncImg(){
  if(!online()) return;
  try{
    const {data,error}=await HW.sb.from('hw_profiles').select('img').eq('user_id',HW.user.id).maybeSingle(); if(error) throw error;
    const srv=data&&data.img||null, loc=window.HW_CHARIMG||null;
    if(!loc){ if(srv&&API.setCharImg){ API.setCharImg(srv) } IMGST.st=srv?'ok':'none'; paintShare(); return }   /* 다른 기기에서 올린 이미지를 이 브라우저로 */
    const small=await shrink(loc);
    if(srv&&srv===small){ IMGST.st='ok'; paintShare(); return }
    await uploadImg(loc,true);
  }catch(e){ IMGST.st='fail'; IMGST.why=e.message||String(e); paintShare() }
}
const IMGC={};
async function imgsOf(uids){
  const need=(uids||[]).filter(u=>u&&!(u in IMGC)); if(need.length&&online()){ try{ const {data}=await HW.sb.from('hw_profiles').select('user_id,img').in('user_id',need); need.forEach(u=>IMGC[u]=null); (data||[]).forEach(r=>IMGC[r.user_id]=r.img||null) }catch(e){} }
  const out={}; (uids||[]).forEach(u=>out[u]=IMGC[u]||null); return out;
}
/* 로그인했을 때: 이 브라우저에 이미지가 있는데 서버에 없으면 올림 */
if(HW.on){ HW.on('playerLoaded',()=>setTimeout(syncImg,3500)); HW.on('screen',id=>{ if(id==='char') setTimeout(paintShare,50) }) }
setInterval(()=>{ if(IMGST.st==='fail') syncImg() },120000);
/* 파티 편성 창: 파티원의 레벨 · 프로필 이미지 (1분 캐시) */
const PIC={}; let piBusy=false;
function partyInfo(party){
  try{ const me=(party||[]).find(p=>p&&p.me); if(me&&window.HW_PX&&window.HW_PX.jobs){ me.job=window.HW_PX.jobs().c||'' } }catch(e){}
  const mem=(party||[]).filter(p=>p&&!p.me&&p.uid), uids=mem.map(p=>p.uid);
  mem.forEach(p=>{ const c=PIC[p.uid]; if(c&&c.lv) p.lv=c.lv });
  const need=uids.filter(u=>!PIC[u]||Date.now()-PIC[u].t>60000);
  if(!need.length||piBusy||!online()) return;
  piBusy=true; need.forEach(u=>PIC[u]={...(PIC[u]||{}),t:Date.now()});
  (async()=>{ let rows=[];
    try{ let {data,error}=await HW.sb.from('hw_profiles').select('user_id,lv,img').in('user_id',need); if(error) ({data}=await HW.sb.from('hw_profiles').select('user_id,img').in('user_id',need)); rows=data||[] }catch(e){}
    rows.forEach(r=>{ PIC[r.user_id]={t:Date.now(),lv:r.lv||null}; IMGC[r.user_id]=r.img||null });
    piBusy=false; if(rows.length) try{ API.renderParty&&API.renderParty() }catch(e){} })();
}
window.HW_PARTYINFO=partyInfo;
window.HW_IMGNET={upload:uploadImg,imgsOf,sync:syncImg,cached:u=>IMGC[u]||null,get status(){return {...IMGST}}};
})();
