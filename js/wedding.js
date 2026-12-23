/* =====================================================
   HELLO WORLD — 결혼 (지도 › L11 별빛 예배당)
   · 청혼: 소셜 › 친구 › 관계 창에서 (연인 · 친밀도 Lv.7 · 약혼 반지) → 받아들이면 약혼 (friends.js)
   · 예배당 화면: 예정된 결혼식 목록(모든 시드) · 내 결혼 준비(날짜 정하기 · 청첩장 보내기 · 취소)
   · 결혼식: 실시간 채널 hw-wed-<id> — 신랑신부와 하객이 같은 식장에 모임
       약 15분 예식(STEPS): 맞이 · 개식 · 입장 · 맞절 · 주례 · 서약 · 반지 · 성혼 선언 · 축가 · 덕담 · 사진 · 행진
       서약과 반지는 두 사람이 직접 → 성혼 선언 때 서버에서 부부로 기록(hw_wed_complete)
       → 모두에게 축하 연출 · 두 사람은 전용 「결혼 반지」, 하객은 「웨딩 케이크」를 받음
       하객은 언제든 꽃잎 · 하트 · 폭죽 · 박수 · 비눗방울로 축하 (모든 화면에 보임)
   서버: hw_weddings · hw_wed_plan / hw_wed_invite / hw_wed_complete / hw_wed_cancel (setup.sql 14)
   의존: js/game.js(HW_API) · js/hw-core.js(HW) · js/friends.js(HW_FRIENDS) · js/progress.js(HW_PX)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const me=()=>HW.user&&HW.user.id;
const say=m=>API.toast(m);
const SFX=k=>window.SFX&&window.SFX(k);
const myNick=()=>{ const s=API.getState(); return s.name||API.name||'시드' };
const pad=n=>String(n).padStart(2,'0');
const when=t=>{ const d=new Date(t); return `${d.getMonth()+1}월 ${d.getDate()}일 ${pad(d.getHours())}:${pad(d.getMinutes())}` };
const MSG={login:'로그인한 계정에서만 쓸 수 있어요',notengaged:'약혼한 사이에서만 결혼식을 준비할 수 있어요',time:'결혼식은 지금부터 30일 안으로 정해 주세요',gone:'이미 끝났거나 취소된 결혼식이에요',cool:'결혼식을 다시 올린 뒤에는 3일이 지나야 또 올릴 수 있어요',divorcing:'이혼 절차가 진행 중이라 결혼식을 잡을 수 없어요'};
const VOWS=['기쁠 때나 슬플 때나 곁에 있을게.','이 행성에 처음 핀 꽃처럼, 너를 아낄게.','아크가 멈추는 날까지 함께할게.','네가 일군 땅에 같이 씨앗을 심을게.'];
async function rpc(n,a){ const {data,error}=await HW.sb.rpc(n,a); if(error) throw error; return data }

const W={list:[],done:[],ready:false,broken:false,ch:null,room:null};
/* 도트 캐릭터: 내 것은 저장된 모습, 상대 것은 식장 인사(hello)나 프로필에서 받음 · 안 만든 사람은 기본 모습 */
const myDot=()=>{ try{ const d=window.HW_LOOK.get().dot; if(!d||typeof d!=='object') return null; const {pos,on,...l}=d; return l }catch(e){ return null } };
const dotUrl=(l,o)=>{ const D=window.HW_DOT; return D?D.url(l&&typeof l==='object'?l:D.DEF,o):'' };
const dotImg=(l,x,y,h,o)=>{ const u=dotUrl(l,o); return u?`<image class="wed-dot" x="${x-h*.44}" y="${y-h}" width="${h*.88}" height="${h}" href="${u}"/>`:'' };
async function pairLook(uid){ W.pl=W.pl||{}; W.plAt=W.plAt||{}; if(!uid||Date.now()-(W.plAt[uid]||0)<20000) return; W.plAt[uid]=Date.now(); const was=JSON.stringify(W.pl[uid]||null); try{ const {data}=await HW.sb.from('hw_profiles').select('look').eq('user_id',uid).maybeSingle(); W.pl[uid]=data&&data.look&&data.look.dot||null; if(JSON.stringify(W.pl[uid])!==was&&document.body.dataset.screen==='chapel') render() }catch(e){} }
const pairPic=p=>window.HW_DOT?`<svg class="wed-pair" viewBox="0 0 200 96" aria-hidden="true"><rect width="200" height="96" fill="#cddbff"/><path d="M0 84H200V96H0Z" fill="#f3f2ee"/>${dotImg(myDot(),76,94,92)}${dotImg((W.pl||{})[p.uid],124,94,92,{flip:true})}</svg>`:'';
const partner=()=>{ const F=window.HW_FRIENDS; return F?F.list().find(v=>v.rel==='약혼'||v.rel==='부부'):null };
const myPlan=()=>W.list.find(w=>w.a===me()||w.b===me());
const canEnter=w=>{ if(w.status==='done') return Date.now()-new Date(w.done_at).getTime()<30*60e3; const t=new Date(w.at).getTime(), now=Date.now(); return now>=t-30*60e3&&now<=t+6*3600e3 };

async function load(){
  if(!online()) return render();
  try{
    const since=new Date(Date.now()-6*3600e3).toISOString();
    const get=x=>Promise.all([
      HW.sb.from('hw_weddings').select('id,a,b,nick_a,nick_b,at,msg,status'+x).eq('status','plan').gte('at',since).order('at',{ascending:true}).limit(40),
      HW.sb.from('hw_weddings').select('id,a,b,nick_a,nick_b,at,msg,status,done_at'+x).eq('status','done').order('done_at',{ascending:false}).limit(12)]);
    let [a,b]=await get(W.old?'':',again,ended_at');
    if(a.error&&/again|ended_at/.test(a.error.message||'')){ W.old=true; [a,b]=await get('') }      /* SQL 26 실행 전 */
    if(a.error) throw a.error; W.list=a.data||[]; W.done=(b.data||[]).filter(w=>!w.ended_at).slice(0,6); W.ready=true; W.broken=false;
  }catch(e){ W.broken=true; console.warn('[HW] 결혼식 서버 준비 안 됨 — setup.sql 최신 버전을 실행하세요',e) }
  live(); render();
}
function live(){ if(W.ch||!online()||W.broken) return; try{ W.ch=HW.sb.channel('hw-weddings-'+me()).on('postgres_changes',{event:'*',schema:'public',table:'hw_weddings'},()=>{ clearTimeout(W.t); W.t=setTimeout(load,300) }).subscribe() }catch(e){} }

/* ---------------- 예배당 화면 ---------------- */
const HALL=`<svg class="wed-hall" viewBox="0 0 400 150" aria-hidden="true"><rect width="400" height="150" fill="#1d2a6e"/><g fill="#ffd54a">${[[40,30],[90,18],[150,40],[250,22],[320,36],[370,16],[210,12]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2"/>`).join('')}</g>
 <path d="M140 150V70A60 60 0 0 1 260 70V150Z" fill="#f3f2ee"/><path d="M160 150V78A40 40 0 0 1 240 78V150Z" fill="#cddbff"/><circle cx="200" cy="84" r="16" fill="#ffd54a"/><path d="M200 70V98M186 84H214" stroke="#d0566b" stroke-width="3"/>
 <rect x="190" y="118" width="20" height="32" fill="#d0566b"/><g fill="#7dd3c0"><circle cx="120" cy="138" r="12"/><circle cx="280" cy="138" r="12"/></g></svg>`;
function render(){
  const box=$('#wedMain'); if(!box) return;
  if(!online()){ box.innerHTML=`<div class="wed-wrap">${HALL}<div class="hw-empty"><b>로그인하면 예배당을 이용할 수 있어요</b></div></div>`; return }
  if(W.broken){ box.innerHTML=`<div class="wed-wrap">${HALL}<p class="hw-err">결혼식 서버가 아직 준비되지 않았어요. 관리자: Supabase SQL Editor에서 supabase/setup.sql을 다시 실행해 주세요.</p></div>`; return }
  if(!W.ready){ box.innerHTML='<p class="mono" style="padding:20px">불러오는 중…</p>'; load(); return }
  const p=partner(), plan=myPlan(); if(p) pairLook(p.uid);
  let mine='';
  if(!p) mine=`<p>아직 약혼한 상대가 없어요.</p><ol class="wed-steps"><li>친구와 친밀도를 쌓아 <b>연인</b>이 돼요 (친밀도 Lv.5)</li><li>친밀도 <b>Lv.7</b>이 되면, 세공으로 만든 <b>약혼 반지</b>(세공 Lv.3)를 들고 소셜 › 친구 › 「관계」에서 <b>청혼</b>해요</li><li>상대가 받아들이면 약혼! 이곳에서 결혼식 날짜를 정하고 청첩장을 보내요</li></ol>`;
  else if(p.rel==='부부'&&!plan) mine=`<div class="wed-couple"><b>${esc(myNick())} ♥ ${esc(p.nick)}</b><span>부부</span></div><p>두 분은 부부예요. 결혼 반지는 캐릭터 › 「결혼반지」 칸에 낄 수 있어요.</p>${W.old?'<p class="mono">결혼식 다시 올리기는 서버 업데이트(SQL 26) 뒤에 쓸 수 있어요.</p>':`<b>결혼식 다시 올리기</b><p>약 15분 예식으로 두 분의 약속을 한 번 더 나눠 보세요. 청첩장도 다시 보낼 수 있어요. (다시 올린 뒤에는 3일 쉬고 또 가능)</p>${planForm()}`}`;
  else if(!plan) mine=`<div class="wed-couple"><b>${esc(myNick())} ♥ ${esc(p.nick)}</b><span>약혼</span></div>
    ${planForm()}`;
  else { const F=window.HW_FRIENDS?window.HW_FRIENDS.list().filter(v=>v.uid!==p.uid):[];
    mine=`<div class="wed-couple"><b>${esc(myNick())} ♥ ${esc(p.nick)}</b><span>${p.rel==='부부'?'다시 올리는 결혼식':'약혼'} · ${when(plan.at)}</span></div>${plan.msg?`<p class="wed-msg">“${esc(plan.msg)}”</p>`:''}
    <div class="lg-acts" style="justify-content:flex-start"><button class="btn solid" data-wedenter="${plan.id}" ${canEnter(plan)?'':'disabled'}>${canEnter(plan)?'식장 입장':'식 30분 전부터 입장할 수 있어요'}</button><button class="btn ghost sm" data-wedre>날짜 바꾸기</button><button class="btn ghost sm" data-wedcancel="${plan.id}">결혼식 취소</button></div>
    <div class="wed-inv"><div class="eyebrow">청첩장 보내기 · 받은 친구의 우편함으로 가요</div>${F.length?`<form data-wedinv="${plan.id}"><div class="wed-pick">${F.map(v=>`<label><input type="checkbox" value="${esc(v.uid)}" checked> ${esc(v.nick)}</label>`).join('')}</div><button class="btn sm solid">청첩장 보내기</button></form>`:'<p class="mono">초대할 친구가 없어요</p>'}</div>` }
  if(W.edit&&plan&&p) mine=`<div class="wed-couple"><b>${esc(myNick())} ♥ ${esc(p.nick)}</b><span>약혼</span></div><form class="wed-form" data-wedplan><label class="eyebrow" for="wedAt">결혼식 날짜 · 시간</label><input id="wedAt" name="at" type="datetime-local" required value="${toLocal(new Date(plan.at).getTime())}"><label class="eyebrow" for="wedMsg">초대 문구</label><input id="wedMsg" name="msg" maxlength="120" value="${esc(plan.msg||'')}"><button class="btn solid">저장</button></form>`;
  const others=W.list;
  HW.paint(box,`<div class="wed-wrap">${HALL}
    <header class="wed-head"><small class="eyebrow">L11 · STARLIGHT CHAPEL</small><h1 class="serif">별빛 예배당</h1><p class="mono">아크 꼭대기 바로 아래, 처음으로 별이 보이는 유리 천장 아래의 작은 예배당. 시드들이 평생을 약속하는 곳이에요.</p></header>
    <div class="wed-grid"><section class="wed-card"><div class="eyebrow">내 결혼 준비</div>${p?pairPic(p):''}${mine}</section>
      <section class="wed-card"><div class="eyebrow">예정된 결혼식 · ${others.length}</div>${others.length?others.map(w=>`<div class="wed-row"><div><b>${esc(w.nick_a||'시드')} ♥ ${esc(w.nick_b||'시드')}${w.again?' <span class="tag">리마인드</span>':''}</b><small class="mono">${when(w.at)}${w.msg?` · ${esc(w.msg)}`:''}</small></div><button class="btn sm ${canEnter(w)?'solid':''}" data-wedenter="${w.id}" ${canEnter(w)?'':'disabled'}>${canEnter(w)?(w.a===me()||w.b===me()?'식장 입장':'하객으로 참석'):'아직 준비 중'}</button></div>`).join(''):'<p class="mono">예정된 결혼식이 없어요</p>'}
        ${W.done.length?`<div class="eyebrow" style="margin-top:14px">최근 부부가 된 시드</div>${W.done.map(w=>`<div class="wed-row done"><b>${esc(w.nick_a||'시드')} ♥ ${esc(w.nick_b||'시드')}</b><small class="mono">${w.done_at?when(w.done_at):''}</small>${canEnter(w)?`<button class="btn sm solid" data-wedenter="${w.id}">축하하러 가기</button>`:''}</div>`).join('')}`:''}</section></div></div>`);
}
const planForm=()=>`<form class="wed-form" data-wedplan><label class="eyebrow" for="wedAt">결혼식 날짜 · 시간</label><input id="wedAt" name="at" type="datetime-local" required value="${toLocal(Date.now()+10*60e3)}">
      <label class="eyebrow" for="wedMsg">초대 문구 (선택)</label><input id="wedMsg" name="msg" maxlength="120" placeholder="저희 두 사람, 별빛 아래에서 약속합니다.">
      <button class="btn solid">결혼식 날짜 정하기</button></form>`;
function toLocal(ms){ const d=new Date(ms); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}` }

/* ---------------- 예식 순서 (약 15분) ----------------
   · 시간은 두 사람 중 한 명(신랑신부 a, 없으면 b)의 화면이 기준 → 'sync'로 모두에게 맞춤
   · 두 사람 중 하나라도 자리를 비우면 그 자리에서 멈추고, 돌아오면 이어서 진행 (두 사람의 브라우저에 진행 상황을 저장)
   · 서약과 반지는 두 사람이 직접 해야 다음으로 넘어감 */
const SP=[(A,B)=>[
  `${A}님, ${B}님, 그리고 이 자리를 함께해 주신 시드 여러분. 반갑습니다.`,
  '저는 이 예배당에서 가장 오래 별을 지켜본 예배당지기입니다.',
  '이곳은 아크의 꼭대기 바로 아래, 처음으로 별이 보이는 자리입니다.',
  '우리는 모두 캄캄한 곳에서 홀로 깨어났습니다. 이름도, 길도 모르는 채로요.',
  '그런데 어느 날, 누군가가 먼저 "안녕"이라고 말을 걸어 줍니다.',
  `${A}님에게는 ${B}님이, ${B}님에게는 ${A}님이 그런 사람이었을 겁니다.`,
  '함께 산다는 것은 매일 대단한 일을 하는 것이 아닙니다.',
  '늦게 돌아온 사람을 위해 등불을 켜 두는 일, 식은 국을 다시 데워 주는 일입니다.',
  '다투는 날도 있을 겁니다. 그런 날에는 이긴 쪽이 먼저 손을 내밀어 주세요.',
  '고마운 일은 바로 말하고, 서운한 일은 하룻밤만 묵혀 두세요.',
  '별은 멀리서 보면 붙어 있는 것 같아도, 저마다의 자리에서 빛납니다.',
  '두 분도 서로를 묶어 두지 말고, 나란히 빛나는 사이가 되어 주세요.',
  '하객 여러분께도 부탁드립니다. 두 사람이 길을 잃으면, 오늘 이 자리를 떠올리게 해 주세요.',
  '두 분이 걸어갈 모든 밤에 별이 있기를 바랍니다. 이것으로 주례를 마칩니다.'],
 (A,B)=>[
  '여러분, 고개를 들어 천장을 한번 봐 주십시오. 저 별빛은 아주 오래전에 떠나온 빛입니다.',
  '그 긴 시간을 지나 하필 오늘, 이 두 사람의 머리 위에 닿았습니다.',
  `${A}님과 ${B}님의 만남도 그렇습니다. 수많은 우연이 겹쳐 여기까지 왔습니다.`,
  '저는 밭을 일구는 시드들을 오래 보아 왔습니다.',
  '좋은 밭을 만드는 비결을 물으면 다들 같은 말을 하더군요. "매일 들여다보면 됩니다."',
  '마음도 밭과 같습니다. 큰 비 한 번보다, 매일 주는 물 한 컵이 뿌리를 깊게 합니다.',
  `${A}님, ${B}님이 지친 날에는 이유를 묻기 전에 먼저 곁에 앉아 주세요.`,
  `${B}님, ${A}님이 말이 없는 날에는 그 조용함도 함께 들어 주세요.`,
  '기쁜 일은 둘이 나누면 이야깃거리가 되고, 힘든 일은 둘이 나누면 견딜 만해집니다.',
  '가끔은 각자의 모험을 떠나도 좋습니다. 돌아올 집이 있다는 걸 잊지만 않는다면요.',
  '그리고 같이 밥을 먹으세요. 정말 많은 문제가 따뜻한 밥 앞에서 풀립니다.',
  '세월이 지나 오늘의 옷과 꽃은 희미해져도, 서로를 보던 눈빛은 남을 겁니다.',
  '지금 그 눈빛을 잘 기억해 두십시오. 흔들리는 날에 꺼내 보시기 바랍니다.',
  '두 분의 밭에 오래도록 꽃이 피기를 바라며, 주례를 마칩니다.']];
/* 부부가 다시 올리는 결혼식용 주례사 */
const SPR=(A,B)=>[
  `${A}님, ${B}님. 이 자리에서 두 분을 다시 뵙게 되어 정말 반갑습니다.`,
  '처음 맹세한 날에는 떨림이 있었다면, 오늘은 두 분의 얼굴에 편안함이 보입니다.',
  '함께 지내 보니 어떠셨습니까? 생각보다 쉬웠던 일도, 어려웠던 일도 있었을 겁니다.',
  '그래도 두 분은 오늘 다시 나란히 섰습니다. 저는 그것이 가장 큰 대답이라고 생각합니다.',
  '첫 번째 약속은 설렘으로 하지만, 두 번째 약속은 서로를 알고서 합니다.',
  `${A}님은 이제 ${B}님이 언제 말이 없어지는지 알고, ${B}님은 ${A}님이 무엇에 웃는지 압니다.`,
  '그렇게 알게 된 것들이 두 분만의 별자리입니다. 다른 사람은 읽을 수 없는 지도이지요.',
  '밭은 해마다 다시 갈아 주어야 합니다. 작년에 잘 자랐다고 올해도 저절로 자라지는 않습니다.',
  '오늘 이 자리가 두 분의 밭을 다시 고르는 날이 되기를 바랍니다.',
  '미안했던 일이 있다면 오늘 여기에 내려놓으십시오. 고마웠던 일은 소리 내어 말해 주십시오.',
  '익숙해졌다는 이유로 인사를 빠뜨리지 마십시오. "다녀올게", "잘 왔어" 그 두 마디면 됩니다.',
  '하객 여러분도 두 분의 지난 시간을 함께 축하해 주시기 바랍니다.',
  '앞으로 몇 번을 다시 묻더라도, 서로의 대답이 오늘과 같기를 바랍니다.',
  '두 분의 다음 계절에도 별이 가득하기를 바라며, 주례를 마칩니다.'];
const V1='주례', V2='사회자';
const STEPS=[
 {k:'wel',n:'하객 맞이',d:45,l:(A,B)=>[[V2,'잠시 후 예식을 시작합니다. 하객 여러분은 자리에 앉아 주세요.'],[V2,`오늘의 주인공은 ${A}님과 ${B}님입니다.`],[V2,'예식 중에는 언제든 꽃잎과 박수, 축하 한마디를 보내실 수 있어요.']]},
 {k:'open',n:'개식 선언',d:30,l:(A,B,w)=>[[V2,w.again?`지금부터 부부 ${A}님과 ${B}님이 약속을 다시 나누는 결혼식을 시작하겠습니다.`:`지금부터 ${A}님과 ${B}님의 결혼식을 시작하겠습니다.`],[V2,w.msg?`두 사람이 보낸 초대의 말입니다. “${w.msg}”`:'주례는 별빛 예배당의 예배당지기님께서 맡아 주시겠습니다.']]},
 {k:'enter',n:'입장',d:75,l:(A,B)=>[[V2,`먼저 ${A}님이 입장합니다. 큰 박수로 맞아 주세요!`],[V2,`이어서 ${B}님이 입장합니다. 큰 박수 부탁드립니다!`],[V2,'두 사람이 드디어 나란히 섰습니다.']],at:[0,.47,.92]},
 {k:'bow',n:'맞절',d:30,l:()=>[[V1,'두 분은 서로를 마주 보고, 존중하는 마음을 담아 맞절해 주십시오.'],[V1,'앞으로도 오늘처럼 서로에게 먼저 고개를 숙이는 두 분이 되시길 바랍니다.']],at:[0,.6]},
 {k:'talk',n:'주례 말씀',d:210,l:(A,B,w)=>(w.again?SPR:SP[w.id%SP.length])(A,B).map(t=>[V1,t])},
 {k:'vow',n:'혼인 서약',d:150},
 {k:'ring',n:'반지 교환',d:60},
 {k:'decl',n:'성혼 선언',d:45,l:(A,B,w)=>[[V1,w.again?`${A}님과 ${B}님은 이 자리의 모든 분 앞에서 서로를 다시 한번 선택했습니다.`:`이제 ${A}님과 ${B}님은 이 자리의 모든 분 앞에서 서로를 배우자로 맞이했습니다.`],[V1,w.again?'별빛 예배당의 이름으로, 두 사람이 변함없는 부부임을 엄숙히 선언합니다!':'별빛 예배당의 이름으로, 두 사람이 부부가 되었음을 엄숙히 선언합니다!'],[V2,'하객 여러분, 뜨거운 박수와 꽃잎을 부탁드립니다!']],at:[0,.3,.65]},
 {k:'song',n:'축가',d:105,l:(A,B)=>[[V2,'두 사람을 위한 축가가 이어집니다. 함께 즐겨 주세요.'],[V2,'노래에 맞춰 하트와 비눗방울을 보내 주시면 더 예쁠 거예요.'],[V2,`${A}님과 ${B}님의 앞날이 이 노래처럼 따뜻하기를 바랍니다.`]]},
 {k:'bless',n:'하객 덕담',d:75,l:()=>[[V2,'이번에는 하객 여러분의 덕담을 들어 볼까요? 「축하 한마디」에 적어 주세요.'],[V2,'보내 주신 말은 두 사람과 모든 하객에게 보입니다.'],[V2,'따뜻한 말씀 감사합니다.']]},
 {k:'photo',n:'기념사진',d:45,l:()=>[[V2,'기념사진을 찍겠습니다. 모두 앞을 보고 손을 흔들어 주세요!'],[V2,'하나, 둘, 셋… 찰칵!'],[V2,'「기념사진 저장」을 누르면 사진을 간직할 수 있어요.']],at:[0,.4,.6]},
 {k:'march',n:'새 출발 행진',d:30,l:(A,B)=>[[V2,`${A}님과 ${B}님이 새로운 걸음을 내딛습니다. 마지막으로 큰 박수 부탁드립니다!`],[V2,'함께해 주신 모든 분께 감사드립니다. 조심히 돌아가세요.']],at:[0,.7]}];
const TOTAL=STEPS.reduce((t,s)=>t+s.d,0), END=STEPS.length;
const mmss=s=>{ s=Math.max(0,Math.ceil(s)); return `${Math.floor(s/60)}:${pad(s%60)}` };
const nmA=w=>w.nick_a||'시드', nmB=w=>w.nick_b||'시드';
const KEEP=id=>'hw-wed-st-'+id+'-'+me();

function enter(id){
  const w=W.list.find(x=>x.id===+id)||W.done.find(x=>x.id===+id); if(!w) return;
  leaveRoom(); const rp=document.querySelector('#hwRelPop'); if(rp) rp.hidden=true;
  const role=w.a===me()?'a':w.b===me()?'b':'guest';
  const R=W.room={w,role,ppl:{},vow:{a:'',b:''},ring:{a:0,b:0},skip:{a:-1,b:-1},i:-1,run:false,hold:0,t0:0,married:false,msgs:[],ch:null,lastHello:0,n:0,err:''};
  if(role!=='guest'){ let s=null; try{ s=JSON.parse(localStorage.getItem(KEEP(w.id))||'null') }catch(e){}
    if(s&&Date.now()-s.at<6*3600e3){ R.i=Math.max(-1,Math.min(END,s.i|0)); R.hold=+s.el||0; R.vow={a:String(s.vow&&s.vow.a||''),b:String(s.vow&&s.vow.b||'')}; R.ring={a:s.ring&&s.ring.a?1:0,b:s.ring&&s.ring.b?1:0}; R.married=!!s.m }
    if(w.status==='done'){ R.married=true; if(R.i<7) { R.i=END; R.hold=0 } } }
  R.ppl[me()]={nick:myNick(),role,dot:myDot(),seen:Date.now()};
  R.ch=HW.sb.channel('hw-wed-'+w.id,{config:{broadcast:{self:false}}});
  ['hello','state','sync','start','skip','vow','ring','married','msg','fx','bye'].forEach(ev=>R.ch.on('broadcast',{event:ev},({payload:p})=>{ if(W.room===R) onMsg(ev,p||{}) }));
  R.ch.subscribe(st=>{ if(st==='SUBSCRIBED'&&W.room===R){ hello(true); clearInterval(R.helloT); R.helloT=setInterval(()=>{ hello(); prune() },8000) } });
  R.tickT=setInterval(tick,500);
  roomRender();
}
function send(ev,p){ const R=W.room; if(R&&R.ch) try{ R.ch.send({type:'broadcast',event:ev,payload:{...p,from:me()}}) }catch(e){} }
/* 도트 모습은 처음과 네 번에 한 번만 실어 보냄 (15분 동안 오가는 양을 줄임) */
function hello(full){ const R=W.room; if(!R) return; const m=R.ppl[me()]; m.seen=R.lastHello=Date.now(); full=full||++R.n%4===0; send('hello',{nick:m.nick,...(full?{dot:m.dot,full:1}:{})}); if(boss()&&R.i>=0) sync() }
/* 화면을 뒤로 숨겨 두면 브라우저가 타이머를 늦추므로 넉넉하게 기다림 */
function prune(){ const R=W.room; if(!R) return; let ch=false; Object.entries(R.ppl).forEach(([u,p])=>{ if(u!==me()&&Date.now()-p.seen>45000){ delete R.ppl[u]; ch=true } }); if(ch){ tick(); roomRender() } }
const both=()=>{ const R=W.room; return !!(R&&R.ppl[R.w.a]&&R.ppl[R.w.b]) };
const boss=()=>{ const R=W.room; return !!R&&(R.role==='a'||(R.role==='b'&&!R.ppl[R.w.a])) };   /* 예식 시계를 맡은 사람 */
const el=()=>{ const R=W.room; if(!R) return 0; const v=R.run?(Date.now()-R.t0)/1000:R.hold; return R.i>=0&&R.i<END?Math.max(0,Math.min(STEPS[R.i].d,v)):0 };
const kAt=()=>{ const R=W.room; return R.i<0?'wait':R.i>=END?'end':STEPS[R.i].k };
function setClock(i,e,run){ const R=W.room; R.i=i; R.hold=e; R.t0=Date.now()-e*1000; R.run=run }
function keep(){ const R=W.room; if(!R||R.role==='guest'||R.i<0) return; R.kept=Date.now(); try{ localStorage.setItem(KEEP(R.w.id),JSON.stringify({i:R.i,el:el(),vow:R.vow,ring:R.ring,m:R.married,at:Date.now()})) }catch(e){} }
function sync(){ const R=W.room; send('sync',{i:R.i,el:el(),run:R.run}) }
function state(){ const R=W.room; send('state',{vow:R.vow,ring:R.ring,married:R.married}); if(R.i>=0) sync() }
function go(i){ const R=W.room; R.err=''; setClock(i,0,i<END&&both()); sync(); keep(); onStep() }
function onStep(){ const R=W.room, k=kAt(); R.capI=-1; R.shot=false; R.tune=null; window.HW_DUCK&&window.HW_DUCK(['enter','song','march'].includes(k)?0:.5); SFX(k==='wel'?'open':'page');
  if(k==='enter') fx('petal',true); if(k==='march') bigFx(); if(k==='enter'||k==='song'||k==='march') R.tune={k,next:Date.now()+400,j:0}; roomRender() }

async function advance(){
  const R=W.room, k=kAt(); if(!R||R.busy||R.i<0||R.i>=END) return;
  if(k==='vow'&&!(R.vow.a&&R.vow.b)) return; if(k==='ring'&&!(R.ring.a&&R.ring.b)) return;
  if(k==='ring'&&!R.married){ if(Date.now()-(R.tryAt||0)<10000) return; R.busy=true; R.tryAt=Date.now(); let ok=false, why='';
    try{ const r=await rpc('hw_wed_complete',{p_id:R.w.id}); ok=!!(r&&r.ok); if(!ok) why=MSG[r&&r.reason]||'결혼을 기록하지 못했어요' }catch(e){ why='서버에 연결하지 못했어요. 잠시 뒤 다시 해 볼게요' }
    R.busy=false; if(W.room!==R) return; if(!ok){ R.err=why; roomRender(); return }
    send('married',{}); go(R.i+1); married(true); return }
  go(R.i+1);
}
function tick(){
  const R=W.room; if(!R) return;
  if(Date.now()-R.lastHello>12000&&R.lastHello) hello();
  if(boss()&&R.i>=0&&R.i<END){
    const on=both(); if(on!==R.run){ setClock(R.i,el(),on); sync(); keep(); roomRender() }
    if(R.run&&(el()>=STEPS[R.i].d||(R.skip.a===R.i&&R.skip.b===R.i))) advance();
  }
  if(R.role!=='guest'&&R.i>=0&&Date.now()-(R.kept||0)>5000) keep();
  play(); paintTime();
}
function onMsg(ev,p){
  const R=W.room; if(!R||!p.from) return; const cp=p.from===R.w.a?'a':p.from===R.w.b?'b':'';
  if(ev==='hello'){ const old=R.ppl[p.from], dot=p.full?(p.dot&&typeof p.dot==='object'&&window.HW_DOT?window.HW_DOT.norm(p.dot):null):old?old.dot:null;
    if(!old&&Object.keys(R.ppl).length>=60) return;
    R.ppl[p.from]={nick:String(p.nick||'시드').slice(0,20),role:cp||'guest',dot,seen:Date.now()};
    if(!old){ setTimeout(()=>{ if(W.room===R){ hello(true); if(R.role!=='guest') state() } },cp?50:Math.random()*900); if(!cp) fx('clap',true); roomRender() } else if(p.full&&JSON.stringify(old.dot)!==JSON.stringify(dot)) roomRender();
    tick(); return }
  if(ev==='bye'){ delete R.ppl[p.from]; tick(); roomRender(); return }
  if(ev==='fx') return fx(p.k,true);
  if(ev==='msg') return addMsg(p.from,p.t);
  if(!cp) return;                                             /* 아래는 두 사람만 보낼 수 있음 */
  if(ev==='sync'){ const i=Math.max(0,Math.min(END,p.i|0)), e=Math.max(0,+p.el||0), ahead=i>R.i||(i===R.i&&e>el()+2);
    if(boss()&&!ahead) return; const ch=i!==R.i, rn=!!p.run!==R.run; if(!ch&&!rn&&Math.abs(e-el())<1.5) return; setClock(i,e,!!p.run); if(ch) onStep(); else roomRender(); keep(); return }
  if(ev==='state'){ if(p.vow){ R.vow.a=R.vow.a||String(p.vow.a||'').slice(0,120); R.vow.b=R.vow.b||String(p.vow.b||'').slice(0,120) } if(p.ring){ R.ring.a=R.ring.a||(p.ring.a?1:0); R.ring.b=R.ring.b||(p.ring.b?1:0) } if(p.married&&!R.married) married(false); roomRender(); return }
  if(ev==='start'){ if(boss()&&R.i<0&&both()) go(0); return }
  if(ev==='skip'){ R.skip[cp]=p.i|0; tick(); roomRender(); return }
  if(ev==='vow'){ R.vow[cp]=String(p.t||'').slice(0,120); SFX('ok'); roomRender(); return }
  if(ev==='ring'){ R.ring[cp]=1; SFX('coin'); roomRender(); return }
  if(ev==='married') return married(true);
}
function vow(t){ const R=W.room; if(!R||R.role==='guest'||kAt()!=='vow') return; t=String(t||'').trim().slice(0,120); if(!t) return say('서약을 적어 주세요'); R.vow[R.role]=t; send('vow',{t}); SFX('ok'); keep(); roomRender() }
function giveRing(){ const R=W.room; if(!R||R.role==='guest'||kAt()!=='ring'||R.ring[R.role]) return; R.ring[R.role]=1; send('ring',{}); SFX('coin'); keep(); roomRender() }
function start(){ const R=W.room; if(!R||R.role==='guest'||R.i>=0||!both()) return; if(boss()) go(0); else send('start',{}) }
function skip(){ const R=W.room; if(!R||R.role==='guest'||R.i<0||R.i>=END) return; R.skip[R.role]=R.i; send('skip',{i:R.i}); tick(); roomRender() }
function addMsg(u,t){ const R=W.room, p=R.ppl[u]; t=String(t||'').trim().slice(0,60); if(!p||!t) return; if(u!==me()&&Date.now()-(p.msgAt||0)<1500) return; p.msgAt=Date.now(); R.msgs.push({nick:p.nick,t}); if(R.msgs.length>30) R.msgs.shift(); SFX('msg'); zoneMsgs() }
function married(show){
  const R=W.room; if(!R||R.married) return; R.married=true;
  const k='hw-wed-got-'+R.w.id+'-'+me(); let got=null; try{ got=localStorage.getItem(k) }catch(e){}
  if(!got){ try{ localStorage.setItem(k,'1') }catch(e){}
    if(R.role!=='guest'){ const has=API.hasWedRing&&API.hasWedRing(); API.addItems(has?{'웨딩 케이크':1}:{'결혼 반지':1}); window.HW_PX&&window.HW_PX.setWed({id:R.w.id,with:R.role==='a'?R.w.b:R.w.a,at:Date.now()}); say(has?'약속을 다시 나눴어요 — 웨딩 케이크를 받았어요':'결혼 반지를 받았어요 — 캐릭터 › 「결혼반지」 칸에 낄 수 있어요') }
    else { API.addItems({'웨딩 케이크':1}); say('하객 답례로 웨딩 케이크를 받았어요') }
    HW.savePlayer&&setTimeout(()=>HW.savePlayer(),400) }
  window.HW_FRIENDS&&window.HW_FRIENDS.reload&&window.HW_FRIENDS.reload(); keep();
  roomRender(); if(show){ SFX('win'); bigFx() } load();
}
function leaveRoom(){ const R=W.room; if(!R) return; keep(); send('bye',{}); clearInterval(R.helloT); clearInterval(R.tickT); try{ HW.sb.removeChannel(R.ch) }catch(e){} W.room=null; window.HW_DUCK&&window.HW_DUCK(1); const e=$('#hwWedRoom'); if(e){ e.hidden=true; e.innerHTML='' } }
/* 예식 도중에 두 사람이 나가려 하면 한 번 물어봄 */
function askLeave(){ const R=W.room; if(!R) return; if(R.role!=='guest'&&R.i>=0&&R.i<END) API.ask('예식 중이에요. 지금 나가면 예식이 멈추고, 다시 들어오면 이어서 진행돼요. 나갈까요?',leaveRoom); else leaveRoom() }

/* ---- 음악: [음 높이(반음), 박자] · 입장은 바그너 「혼례의 합창」(1850) 첫 소절, 축가 · 행진은 이 게임의 곡 ---- */
const TUNE={
 enter:{b:560,n:[[60,1],[65,.75],[65,.25],[65,2],[60,1],[67,.75],[64,.25],[65,2],[60,1],[65,.75],[70,.25],[70,1],[69,.75],[67,.25],[65,1],[64,.75],[65,.25],[67,2]]},
 song:{b:480,n:[[67,1],[72,1],[76,1.5],[74,.5],[72,1],[69,1],[67,2],[65,1],[69,1],[72,1.5],[71,.5],[69,1],[67,3],[67,1],[72,1],[76,1.5],[77,.5],[79,1],[76,1],[72,2],[74,1],[72,1],[71,1.5],[69,.5],[71,1],[72,3]]},
 march:{b:330,n:[[72,.5],[72,.5],[72,1],[76,1],[79,2],[77,1],[74,1],[76,2],[72,.5],[74,.5],[76,1],[77,1],[79,1],[84,2],[81,1],[79,1],[72,2]]}};
function play(){ const R=W.room, T=R.tune; if(!T||!window.HW_TONE||!R.run) return; const S=TUNE[T.k], now=Date.now(); if(T.next<now-1500) T.next=now+100; let g=0;
  while(T.next<now+900&&g++<8){ const [m,b]=S.n[T.j%S.n.length], at=Math.max(0,(T.next-now)/1000), d=b*S.b/1000, f=440*Math.pow(2,(m-69)/12); window.HW_TONE(f,d*1.15,{type:'triangle',v:.3,at,a:.02}); if(b>=1) window.HW_TONE(f/2,d*1.3,{type:'sine',v:.2,at,a:.03}); T.next+=b*S.b; T.j++ } }

/* ---- 화면 ---- */
function cap(){
  const R=W.room, w=R.w, A=nmA(w), B=nmB(w), k=kAt(), e=el();
  if(k==='wait') return [V2,both()?'두 사람이 모두 도착했어요. 두 사람 중 한 명이 「예식 시작」을 누르면 시작해요.':`${[!R.ppl[w.a]&&A,!R.ppl[w.b]&&B].filter(Boolean).join('님, ')}님을 기다리고 있어요.`];
  if(k==='end') return [V2,`${A}님과 ${B}님의 결혼식이 끝났습니다. 두 분, 오래오래 행복하세요!`];
  if(!R.run) return [V2,'두 사람 중 한 명이 자리를 비워 잠시 쉬고 있어요. 돌아오면 이어서 진행해요.'];
  if(k==='vow'){ const {a,b}=R.vow; if(a&&b) return e<STEPS[R.i].d-20?[V1,'두 분의 서약을 이 자리의 모두가 들었습니다. 오늘의 약속을 오래 기억해 주십시오.']:[V1,'서약이 이루어졌습니다. 이제 약속의 표시로 반지를 나누겠습니다.'];
    if(a||b) return [V1,`${a?A:B}님의 서약을 들었습니다. 이어서 ${a?B:A}님, 서약해 주십시오.`];
    return e<14?[V1,'이제 혼인 서약을 하겠습니다. 두 분은 서로를 바라봐 주십시오.']:e<30?[V1,`${A}님, ${B}님. 기쁠 때나 힘들 때나 서로를 아끼고 존중하겠습니까?`]:[V1,'그 마음을 두 분의 말로 적고 「서약합니다」를 눌러 주십시오.'] }
  if(k==='ring'){ const {a,b}=R.ring; if(R.err) return [V2,R.err]; return a&&b?[V1,'두 개의 반지가 서로의 손에서 빛나고 있습니다.']:a||b?[V1,`${a?A:B}님이 반지를 끼워 주었습니다. ${a?B:A}님도 끼워 주십시오.`]:[V1,'시작도 끝도 없는 이 둥근 반지처럼, 두 분의 마음도 끝이 없기를. 서로에게 반지를 끼워 주십시오.'] }
  const S=STEPS[R.i], L=S.l(A,B,w), at=S.at||L.map((_,i)=>i/L.length); let j=0; at.forEach((v,i)=>{ if(e>=v*S.d) j=i }); return L[j];
}
const PRIEST={back:'short',bang:'up',eye:'smile',mouth:'smile',face:'none',top:'robe',legs:'pants',cape:'none',hat:'none',glass:'round',hand:'book',skin:'#f7cda8',hair:'#e8ecf4',c1:'#2d3f8f',c2:'#ffd84a',hc:'#7a2f3a'};
const walker=(l,x,y,h,o)=>`<g class="wed-f1">${dotImg(l,x,y,h,{...o,pose:'walk',f:1})}</g><g class="wed-f2">${dotImg(l,x,y,h,{...o,pose:'walk',f:5})}</g>`;
function stageSVG(photo){
  const R=W.room, w=R.w, A=R.ppl[w.a], B=R.ppl[w.b], k=photo?'photo':kAt(), e=el(), after=R.married, wave=k==='photo'||k==='end'||k==='decl'&&after, D=!!window.HW_DOT;
  const guests=Object.entries(R.ppl).filter(([u])=>u!==w.a&&u!==w.b).slice(0,10);
  const seat=guests.map(([,p],i)=>dotImg(p.dot,i%2?382-(i>>1)*27:18+(i>>1)*27,i%4<2?226:219,52,{flip:i%2===1,pose:wave?'wave':'stand'})).join('');
  const who=(p,x,flip,r)=>{ const l=p&&p.dot, o={flip}, H=104, Y=218; if(!D) return `<circle cx="${x}" cy="150" r="18" fill="${r==='a'?'#1d3ce0':'#d0566b'}"/>`;
    if(!p) return `<g class="wed-absent">${dotImg(null,x,Y,H,o)}</g>`;
    if(k==='enter'){ const s=r==='a'?3:38, d=28; if(e>=s+d) return dotImg(l,x,Y,H,o); return `<g class="wed-go" style="--fx:${r==='a'?-240:240}px;animation-duration:${d}s;animation-delay:${(s-e).toFixed(1)}s">${walker(l,x,Y,H,o)}</g>` }
    if(k==='bow') return `<g class="wed-bow ${r}" style="animation-delay:${(6-e).toFixed(1)}s">${dotImg(l,x,Y,H,o)}</g>`;
    if(k==='march') return `<g class="wed-out" style="animation-delay:${(3-e).toFixed(1)}s">${walker(l,x,Y,H,{})}</g>`;
    return dotImg(l,x,Y,H,{flip,pose:wave?'wave':'stand'}) };
  const ring=(x)=>`<circle cx="${x}" cy="176" r="6" fill="none" stroke="#ffd54a" stroke-width="3"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="wed-stage" viewBox="0 0 400 230" aria-hidden="true"><rect width="400" height="230" fill="#1d2a6e"/><g fill="#ffd54a">${[[30,30],[64,66],[96,24],[312,40],[344,20],[372,62],[20,104],[384,112]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.8"/>`).join('')}</g>
    <path d="M96 230V98A104 90 0 0 1 304 98V230Z" fill="#f3f2ee"/><path d="M116 230V102A84 74 0 0 1 284 102V230Z" fill="#cddbff"/>
    <g fill="#ffffff">${[[138,72],[162,50],[238,50],[262,72]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="6"/>`).join('')}</g><g fill="#7dd3c0">${[[138,72],[162,50],[238,50],[262,72]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</g>
    <path d="M182 160H218L236 230H164Z" fill="#d0566b"/>${D?dotImg(PRIEST,200,158,88):''}<path d="M178 132H222V138H178ZM183 138H217V164H183Z" fill="#8a5a34"/><path d="M200 143L204 150L200 157L196 150Z" fill="#ffd54a"/>
    ${after?'<g class="wed-rings"><circle cx="192" cy="44" r="11" fill="none" stroke="#ffb400" stroke-width="4"/><circle cx="208" cy="44" r="11" fill="none" stroke="#ffb400" stroke-width="4"/></g>':''}
    ${seat}${who(A,152,false,'a')}${who(B,248,true,'b')}${k==='ring'?`${R.ring.b?ring(172):''}${R.ring.a?ring(228):''}`:''}</svg>`;
}
const zone=(id,h)=>{ const z=$('#'+id); if(z&&z._h!==h){ z._h=h; HW.paint(z,h) } };
function roomRender(){
  const R=W.room; if(!R) return; let box=$('#hwWedRoom');
  if(!box){ box=document.createElement('div'); box.id='hwWedRoom'; box.className='wed-room'; box.setAttribute('role','dialog'); box.setAttribute('aria-modal','true'); box.setAttribute('aria-label','결혼식장'); document.body.appendChild(box) }
  const w=R.w; box.hidden=false;
  if(!box.firstElementChild) box.innerHTML=`<div class="wed-room-card"><button class="icon-btn hw-letter-x" data-wedleave aria-label="식장에서 나가기">✕</button>
    <small class="mono">WEDDING · 별빛 예배당 · ${when(w.at)}</small><h2 class="serif">${esc(nmA(w))} ♥ ${esc(nmB(w))}</h2>
    <div class="wed-room-main"><div class="wed-left"><div class="wed-stage-box"><div id="wrStage"></div><div class="wed-fxlayer" id="wedFx"></div></div><div class="wed-cap" id="wrCap" aria-live="polite"></div><div id="wrTime"></div></div>
      <div class="wed-side"><div id="wrAct"></div><div id="wrVows"></div><form class="wed-msgf" data-wedmsg><input name="t" maxlength="60" autocomplete="off" placeholder="축하 한마디 (60자)" aria-label="축하 한마디"><button class="btn sm solid">보내기</button></form><div class="wed-msgs" id="wrMsgs"></div>
        <div class="wed-cheer"><small class="eyebrow">축하하기 · 모두에게 보여요</small><div>${[['petal','꽃잎 뿌리기'],['heart','하트'],['firework','폭죽'],['clap','박수'],['bubble','비눗방울']].map(([k,l])=>`<button class="btn sm" data-wedfx="${k}">${l}</button>`).join('')}</div></div><div id="wrGuests"></div></div></div></div>`;
  const k=kAt(), my=R.role, guests=Object.entries(R.ppl).filter(([u])=>u!==w.a&&u!==w.b), S=STEPS[R.i];
  const st=$('#wrStage'); st.innerHTML=stageSVG();
  const early=new Date(w.at)-Date.now()>60e3;
  zone('wrAct',k==='wait'?`<div class="wed-status"><b>${both()?'예식을 시작할 수 있어요':'입장을 기다리는 중'}</b><span>예식은 약 ${Math.round(TOTAL/60)}분이에요 · 예정 시간 ${when(w.at)}</span>${my!=='guest'?`<button class="btn solid" data-wedstart ${both()?'':'disabled'}>${early?'예정보다 일찍 시작하기':'예식 시작'}</button>`:''}</div>`:
    k==='end'?`<div class="wed-status"><b>결혼을 축하합니다!</b><span>남아서 이야기를 더 나눠도 돼요</span><button class="btn sm" data-wedphoto>기념사진 저장</button></div>`:
    k==='vow'&&my!=='guest'&&!R.vow[my]?`<form class="wed-vowf" data-wedvow><b>서약 적기</b><textarea name="t" maxlength="120" rows="2" placeholder="서약을 적어 주세요">${esc(VOWS[0])}</textarea><div class="wed-chips">${VOWS.map(v=>`<button type="button" data-wedvowchip="${esc(v)}">${esc(v)}</button>`).join('')}</div><button class="btn solid">서약합니다</button></form>`:
    k==='ring'&&my!=='guest'&&!R.ring[my]?`<button class="btn solid wed-ringbtn" data-wedring>${esc(my==='a'?nmB(w):nmA(w))}님에게 반지 끼워 주기</button>`:
    `<div class="wed-status"><b>${S.n}</b><span>${k==='vow'?(R.vow.a&&R.vow.b?'두 사람의 서약이 모두 끝났어요':'두 사람이 서로에게 약속을 남겨요'):k==='ring'?'두 사람이 서로에게 반지를 끼워 줘요':k==='bless'?'아래 「축하 한마디」로 덕담을 남겨 주세요':'편하게 지켜보면서 축하를 보내 주세요'}</span>${R.i>=10?'<button class="btn sm" data-wedphoto>기념사진 저장</button>':''}
      ${my!=='guest'&&R.run&&!(k==='vow'&&!(R.vow.a&&R.vow.b))&&!(k==='ring'&&!(R.ring.a&&R.ring.b))?`<button class="wed-skip" data-wedskip ${R.skip[my]===R.i?'disabled':''}>${R.skip[my]===R.i?'상대도 누르면 다음 순서로 넘어가요':R.skip[my==='a'?'b':'a']===R.i?'상대가 넘어가자고 해요 · 다음 순서로':'다음 순서로 넘어가기 (둘 다 눌러야 해요)'}</button>`:''}</div>`);
  zone('wrVows',R.vow.a||R.vow.b||k==='vow'?`<div class="wed-vows"><div><small class="mono">${esc(nmA(w))}의 서약</small><p>${R.vow.a?`“${esc(R.vow.a)}”`:'…'}</p></div><div><small class="mono">${esc(nmB(w))}의 서약</small><p>${R.vow.b?`“${esc(R.vow.b)}”`:'…'}</p></div></div>`:'');
  zone('wrTime',R.i<0?'':`<div class="wed-time"><b id="wrLeft"></b><i><u id="wrBar"></u></i></div><ol class="wed-order">${STEPS.map((s,i)=>`<li class="${i===R.i?'on':i<R.i?'ok':''}" ${i===R.i?'aria-current="step"':''}>${s.n}</li>`).join('')}</ol>`);
  zone('wrGuests',`<div class="wed-guests"><small class="eyebrow">하객 ${guests.length}명</small><div>${guests.map(([,p])=>`<span class="tag">${esc(p.nick)}</span>`).join('')||'<span class="mono">아직 하객이 없어요</span>'}</div></div>`);
  zoneMsgs(); paintTime();
}
function zoneMsgs(){ const R=W.room; if(R) zone('wrMsgs',R.msgs.slice(-6).map(m=>`<p><b>${esc(m.nick)}</b> ${esc(m.t)}</p>`).join('')) }
function paintTime(){
  const R=W.room, c=$('#wrCap'); if(!R||!c) return; const [who,t]=cap(), key=who+t;
  if(c._k!==key){ c._k=key; c.innerHTML=`<small>${esc(who)}</small><p>${esc(t)}</p>` }
  const L=$('#wrLeft'); if(L){ const left=R.i>=END?0:STEPS.slice(R.i).reduce((s,x)=>s+x.d,0)-el(); L.textContent=R.i>=END?'예식 끝':`${R.run?'':'멈춤 · '}남은 시간 약 ${mmss(left)}`; $('#wrBar').style.width=(100-left/TOTAL*100).toFixed(1)+'%' }
  const k=kAt(), e=el();
  if(k==='photo'&&e>=22&&!R.shot){ R.shot=true; SFX('flag'); const F=$('#wedFx'); if(F&&e<26){ const f=document.createElement('i'); f.className='wed-flash'; F.appendChild(f); setTimeout(()=>f.remove(),900) } }
  if(k==='song'&&R.run&&Date.now()-(R.heartAt||0)>7000){ R.heartAt=Date.now(); fx(Math.random()<.5?'heart':'bubble',true) }
}
function photo(){
  const R=W.room; if(!R) return; const w=R.w, W0=400, H0=270, src=stageSVG(true).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'').replace(/class="wed-dot"/g,'style="image-rendering:pixelated"');
  const s=`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1080" viewBox="0 0 ${W0} ${H0}">${src}<rect y="230" width="400" height="40" fill="#f3f2ee"/><text x="200" y="249" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="14" fill="#1d2a6e">${esc(nmA(w))} ♥ ${esc(nmB(w))}</text><text x="200" y="263" text-anchor="middle" font-family="sans-serif" font-size="8" fill="#5a5560">${when(w.at)} · 별빛 예배당 · HELLO WORLD</text></svg>`;
  const u=URL.createObjectURL(new Blob([s],{type:'image/svg+xml'})), im=new Image(), bad=()=>{ URL.revokeObjectURL(u); say('사진을 만들지 못했어요') };
  im.onload=()=>setTimeout(()=>{ try{ const c=document.createElement('canvas'); c.width=1600; c.height=1080; c.getContext('2d').drawImage(im,0,0,1600,1080); URL.revokeObjectURL(u); c.toBlob(b=>{ if(!b) return bad(); const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='hello-world-wedding.png'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); say('기념사진을 저장했어요') }) }catch(e){ bad() } },60); im.onerror=bad; im.src=u;
}
/* ---- 연출 (단색 도형만) ---- */
const FXC=['#ffd54a','#d0566b','#7dd3c0','#ffffff','#b48cff','#5a77ff'];
function fx(k,remote){
  const L=$('#wedFx'); if(!L) return; if(!remote) send('fx',{k});
  const n=k==='firework'?3:k==='clap'?1:16;
  for(let i=0;i<n;i++){
    const e=document.createElement('i'); e.className='wfx wfx-'+k; const c=FXC[(i+Math.floor(Math.random()*6))%6];
    e.style.left=(k==='firework'?20+Math.random()*60:Math.random()*100)+'%'; e.style.setProperty('--c',c); e.style.setProperty('--dx',(Math.random()*80-40)+'px'); e.style.setProperty('--rot',(Math.random()*360)+'deg'); e.style.animationDelay=(Math.random()*.5)+'s';
    if(k==='heart') e.innerHTML='<svg viewBox="0 0 24 22"><path d="M12 21C5 15 1 11 1 6.5A5 5 0 0 1 12 4A5 5 0 0 1 23 6.5C23 11 19 15 12 21Z"/></svg>';
    if(k==='firework'){ e.style.top=(15+Math.random()*30)+'%'; e.innerHTML=Array.from({length:12},(_,j)=>`<b style="--a:${j*30}deg"></b>`).join('') }
    if(k==='clap'){ e.textContent='짝짝짝!'; e.style.top='40%' }
    L.appendChild(e); setTimeout(()=>e.remove(),2600);
  }
  if(k==='clap') SFX('coin'); else if(k==='firework') SFX('crit');
}
function bigFx(){ ['petal','firework','heart','bubble'].forEach((k,i)=>setTimeout(()=>fx(k,true),i*350)); setTimeout(()=>fx('petal',true),1600); setTimeout(()=>fx('firework',true),2000);
  const L=$('#wedFx'); if(L){ const b=document.createElement('div'); b.className='wfx-banner'; b.innerHTML='<small>JUST MARRIED</small><b>축하합니다!</b>'; L.appendChild(b); setTimeout(()=>b.remove(),4200) } }

/* ---------------- 동작 ---------------- */
document.addEventListener('click',async e=>{
  const t=e.target.closest('[data-wedenter],[data-wedcancel],[data-wedre],[data-wedleave],[data-wedfx],[data-wedring],[data-wedvowchip],[data-wedstart],[data-wedskip],[data-wedphoto]'); if(!t) return; const d=t.dataset;
  if(d.wedenter){ enter(+d.wedenter); return }
  if('wedre' in d){ W.edit=true; render(); return }
  if(d.wedcancel){ const id=+d.wedcancel; API.ask('결혼식을 취소할까요? (두 사람의 관계는 그대로예요)',async()=>{ try{ const r=await rpc('hw_wed_cancel',{p_id:id}); if(!r||!r.ok) say(MSG[r&&r.reason]||'취소할 수 없어요'); else say('결혼식을 취소했어요') }catch(x){ say('실패: '+(x.message||x)) } load() },'WEDDING'); return }
  if('wedleave' in d){ askLeave(); return }
  if('wedstart' in d){ start(); return }
  if('wedskip' in d){ skip(); return }
  if('wedphoto' in d){ photo(); return }
  if(d.wedfx){ fx(d.wedfx,false); return }
  if('wedring' in d){ giveRing(); return }
  if(d.wedvowchip){ const ta=document.querySelector('[data-wedvow] textarea'); if(ta) ta.value=d.wedvowchip; return }
});
document.addEventListener('submit',async e=>{
  const f=e.target;
  if(f.matches('[data-wedplan]')){ e.preventDefault(); if(document.activeElement&&f.contains(document.activeElement)) document.activeElement.blur(); const p=partner(); if(!p) return; const at=new Date(f.at.value);
    if(isNaN(at)) return say('날짜를 확인해 주세요');
    try{ const r=await rpc('hw_wed_plan',{p_other:p.uid,p_at:at.toISOString(),p_msg:f.msg.value.trim()||null}); if(!r||!r.ok) return say(MSG[r&&r.reason]||'정할 수 없어요'); W.edit=false; say(`결혼식을 ${when(at)}로 정했어요 — 예식은 약 15분이에요. 이제 청첩장을 보내 보세요`); SFX('ok') }catch(x){ say('실패: '+(x.message||x)) }
    load(); return }
  if(f.matches('[data-wedinv]')){ e.preventDefault(); const ids=[...f.querySelectorAll('input:checked')].map(i=>i.value); if(!ids.length) return say('초대할 친구를 골라 주세요');
    try{ const r=await rpc('hw_wed_invite',{p_id:+f.dataset.wedinv,p_to:ids}); if(!r||!r.ok) return say(MSG[r&&r.reason]||'보낼 수 없어요'); say(r.n?`청첩장 ${r.n}장을 보냈어요`:'이미 청첩장을 받은 친구들이에요'); SFX('ok') }catch(x){ say('실패: '+(x.message||x)) } return }
  if(f.matches('[data-wedmsg]')){ e.preventDefault(); const t=f.t.value.trim(), R=W.room; if(!t||!R) return; if(Date.now()-(R.sentAt||0)<2000) return say('조금만 천천히 보내 주세요'); R.sentAt=Date.now(); f.t.value=''; send('msg',{t}); addMsg(me(),t); return }
  if(f.matches('[data-wedvow]')){ e.preventDefault(); const t=f.t.value; f.t.blur(); vow(t) }
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&W.room){ const c=document.querySelector('#confirm'); if(c&&c.classList.contains('on')) return; e.stopPropagation(); askLeave() } },true);
addEventListener('pagehide',()=>leaveRoom());
if(HW.on){ HW.on('screen',id=>{ if(id==='chapel'){ W.edit=false; W.plAt={}; load() } }); HW.on('presence',()=>{ if(document.body.dataset.screen==='chapel') render() }) }
window.HW_WED={render,reload:load,enter,sync,get room(){return W.room},get list(){return W.list}};
})();
