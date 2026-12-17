/* =====================================================
   HELLO WORLD — 튜토리얼 (처음 온 캐릭터에게 화면을 하나씩 안내)
   · 새 캐릭터가 처음 들어오면 자동으로 시작 · 언제든 건너뛰기
   · 설정 → 계정(캐릭터) 탭의 「튜토리얼 다시 보기」로 재시작
   · 문구는 관리자 패널 「텍스트」 탭에서 수정 가능 (일반 텍스트와 같은 방식)
===================================================== */
(()=>{
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const REWARD=300;   /* 끝까지 본 캐릭터에게 한 번만 주는 글라디 */

/* go: 이동할 화면 · at: 강조할 요소(앞에서부터 보이는 것 하나) · 없으면 화면 가운데 카드 */
const STEPS=[
  {go:null,  at:[], h:'HELLO WORLD에 온 걸 환영해요', b:'지구가 사라진 뒤, 행성 오르비스-7을 사람이 살 수 있는 곳으로 바꾸기 위해 만들어진 인조인간 「시드」. 그게 당신이에요.\n테라포밍 탑 「아크」에서 땅을 일구고, 함께 싸우고, 다른 시드들과 이야기를 나누게 됩니다. 주요 화면을 하나씩 짧게 안내할게요.'},
  {go:'lobby',at:['.lb-menu'], h:'로비 · 메인 메뉴', b:'모든 여정은 로비에서 시작해요. 이어하기·협동 전투·생활 활동·아카이브로 바로 갈 수 있어요.'},
  {go:'lobby',at:['.fig.f2'], h:'농장 알림', b:'심어 둔 작물이 다 자라면 여기에 실시간으로 표시돼요. 누르면 바로 농장으로 이동합니다.'},
  {go:'life', at:['#lfCards'], h:'생활 활동', b:'농사·낚시·탐사·채광·제작으로 재료와 글라디를 모아요. 활동할수록 숙련도가 오르고, 얻은 재료는 제작과 판매에 쓰여요.'},
  {go:'coop', at:['#coList','.co-list'], h:'협동 전투', b:'혼자서도 출격할 수 있어요. 콘텐츠를 고르고 출격하면 보스와 싸워 보상을 받아요.'},
  {go:'map',  at:['#mapSvg','.hwmap-map'], h:'지도 · 테라포밍 탑 아크', b:'광장·피드·상점·거래·아카이브·미니게임·업적·하우징 같은 시설은 모두 아크의 각 층에 있어요. 점이나 오른쪽 목록을 눌러 설명을 보고, 「들어가기」로 이동해요.'},
  {go:'plaza',at:['.pl-tabs','#plMain'], h:'광장', b:'매일 출석 체크, 일일·주간 퀘스트, 모두가 함께 잡는 주간 보스, 라운지 채팅, 랭킹, 쿠폰이 모여 있어요.'},
  {go:'sns',  at:['.sn-write','#snMain'], h:'피드', b:'캐릭터 이름으로 소식을 올리고, 다른 시드의 글에 좋아요와 댓글을 남길 수 있어요. 이름을 누르면 프로필을 구경하고 하트·방명록·선물을 보낼 수 있어요.'},
  {go:'ach',  at:['#achMain'], h:'업적 · 호칭', b:'플레이하면서 업적을 달성하면 글라디와 호칭을 받아요. 얻은 호칭은 이름 앞에 달 수 있어요.'},
  {go:'char', at:['.hwpx-jobs','#char .ch-main'], h:'캐릭터 · 직업', b:'스탯을 올리고 직업을 골라요. 전투 직업 하나와 생활 직업 하나를 고를 수 있고, 전투 직업을 고르면 포지션이 정해져요.\n왼쪽에는 장비(장신구 3칸)와 생활 장비 칸이 있어요. 생활 도구는 생활 장비 칸에 장착해야 효과가 나요.'},
  {go:'skillwin',at:['#skList','.sky'], h:'스킬 트리', b:'캐릭터 레벨이 오를 때마다 스킬 포인트 +1. 별자리 모양 트리에서 스킬을 배우고 레벨을 올려요.\n스킬을 누르면 다음 레벨에 무엇이 바뀌는지 보이고, 「레벨 다운」으로 포인트를 하나씩 돌려받을 수도 있어요. 아래쪽에는 직업 전용 원형 트리가 있어요.'},
  {go:'lobby',at:['[data-hwfwin]'], h:'친구 · 같이 하기', b:'친구 아이콘을 누르면 친구 목록이 열려요. 인사 · 1:1 대화 · 선물 · 거래 · 협동 초대, 그리고 둘이서 하는 「같이 하기」(대결 · 요리 · 낚시 · 세공 · 농사 · 스토리)를 할 수 있어요.'},
  {go:'lobby',at:['.hdr [data-hwhelp]','.hdr [aria-label*="도움말"]'], h:'도움말', b:'위쪽 ? 버튼을 누르면 레벨 · 전투 · 직업 · 스킬 · 장비 · 같이 하기 · 하우징 같은 규칙을 언제든 다시 볼 수 있어요.'},
  {go:'lobby',at:['.hdr .nav','.hdr .burger'], h:'메뉴 이동', b:'위쪽 메뉴(로비·지도·스토리·협동 전투·생활·공지)로 언제든 이동해요. (좁은 화면에서는 ☰ 버튼)'},
  {go:'lobby',at:['.hdr [data-open="settings"]','.hdr .burger'], h:'설정 · 닉네임', b:'닉네임은 캐릭터 화면이나 설정의 계정 탭에서 언제든 바꿀 수 있어요. 스토리 주인공 자리에도 이 닉네임이 나와요. 설정에서는 이 튜토리얼을 다시 볼 수도 있고, 우편함에는 선물과 보상이 도착해요.'},
  {go:'lobby',at:[], h:'준비 완료!', b:`이제 자유롭게 둘러보세요.\n첫걸음을 응원하는 의미로 ${REWARD} 글라디를 드려요. 원하면 지금 첫 이야기(스토리 1-1)를 바로 볼 수 있어요.`, end:true},
];

let S={done:false,got:false};      /* 계정 저장에 함께 들어감 */
let i=-1, el=null, ring=null, raf=0;

window.HW_TUT={ get:()=>({...S}), set:s=>{ S={done:!!(s&&s.done),got:!!(s&&s.got)} }, start, stop:()=>close(false) };

function curScreen(){ return document.querySelector('.screen.on') }
function pick(list){
  const scr=curScreen();
  for(const sel of list){ for(const n of (scr||document).querySelectorAll(sel)){ const r=n.getBoundingClientRect(); if(r.width>4&&r.height>4&&getComputedStyle(n).visibility!=='hidden') return n } }
  return null;
}
function build(){
  if(el) return;
  el=document.createElement('div'); el.className='hw-tut'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','hwTutH');
  el.innerHTML='<div class="hw-tut-shade" data-tutshade></div><div class="hw-tut-ring" aria-hidden="true"></div><div class="hw-tut-card"></div>';
  document.body.appendChild(el); ring=el.querySelector('.hw-tut-ring');
}
function start(){
  if(document.body.classList.contains('hw-banned')) return;
  build(); el.hidden=false; document.body.classList.add('hw-tut-on'); show(0);
}
function show(n){
  i=Math.max(0,Math.min(STEPS.length-1,n)); const s=STEPS[i];
  if(s.go&&document.body.dataset.screen!==s.go){ try{ API.go(s.go) }catch(e){} }
  const card=el.querySelector('.hw-tut-card');
  card.innerHTML=`<small class="mono hw-tut-n">TUTORIAL · ${i+1} / ${STEPS.length}</small>
    <h3 id="hwTutH" class="serif">${esc(s.h)}</h3><p>${esc(s.b).replace(/\n/g,'<br>')}</p>
    <div class="hw-tut-acts">${s.end?'':'<button class="btn ghost sm" data-tut="skip">건너뛰기</button>'}<span></span>
      ${i>0?'<button class="btn sm" data-tut="prev">이전</button>':''}${s.end?'<button class="btn sm" data-tut="done">바로 시작하기</button>':''}<button class="btn solid sm" data-tut="${s.end?'story':'next'}">${s.end?(S.got?'첫 이야기 보기':`${REWARD} 글라디 받고 첫 이야기 보기`):'다음'}</button></div>`;
  /* 화면이 바뀐 뒤 그려지므로 잠깐 기다렸다가 위치 잡기 */
  cancelAnimationFrame(raf); let tries=0;
  const place=()=>{ const t=pick(s.at); position(t); if(!t&&s.at.length&&tries++<30){ raf=requestAnimationFrame(place) } else if(t){ t.scrollIntoView({block:'nearest',inline:'nearest'}); requestAnimationFrame(()=>position(t)) } };
  place();
  setTimeout(()=>{ const b=card.querySelector('[data-tut="next"],[data-tut="done"]'); b&&b.focus() },50);
}
function position(t){
  const card=el.querySelector('.hw-tut-card'), W=innerWidth, H=innerHeight, pad=8;
  if(!t){ ring.hidden=true; el.classList.add('center'); card.style.left=card.style.top=''; return }
  el.classList.remove('center'); ring.hidden=false;
  const r=t.getBoundingClientRect(), x=Math.max(4,r.left-pad), y=Math.max(4,r.top-pad), w=Math.min(W-8,r.width+pad*2), h=Math.min(H-8,r.height+pad*2);
  Object.assign(ring.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  const cw=card.offsetWidth, ch=card.offsetHeight;
  let top=y+h+12; if(top+ch>H-8) top=y-ch-12; if(top<8) top=Math.max(8,Math.min(H-ch-8,y+12));
  const left=Math.max(8,Math.min(W-cw-8,x));
  card.style.left=left+'px'; card.style.top=top+'px';
}
/* 튜토리얼 끝 → 첫 스토리 에피소드를 바로 한 번 보여 줌 */
function playFirst(){ try{ const S0=(HW.content&&Array.isArray(HW.content.story)&&HW.content.story.length?HW.content.story:API.snapshot('story'))||[], ep=S0[0]&&(S0[0].eps||[])[0]; if(!ep) return API.go('story');
  API.go('story'); setTimeout(()=>{ try{ API.stPlay(ep.id) }catch(e){} },250) }catch(e){ try{ API.go('story') }catch(x){} } }
function close(finished){
  if(!el) return; el.hidden=true; document.body.classList.remove('hw-tut-on'); cancelAnimationFrame(raf);
  S.done=true;
  if(finished&&!S.got){ S.got=true; API.addGold(REWARD); API.toast(`튜토리얼 완료 보상 ${REWARD} 글라디`); window.SFX&&window.SFX('coin') }
  window.HW_ev&&window.HW_ev('tutorial',1);
  HW.savePlayer&&setTimeout(()=>HW.savePlayer(),200);
}

document.addEventListener('click',e=>{
  const re=e.target.closest('[data-hwtut]'); if(re){ e.preventDefault(); try{ API.closeAll&&API.closeAll() }catch(x){} setTimeout(start,150); return }
  if(!el||el.hidden) return;
  const b=e.target.closest('[data-tut]');
  if(b){ const a=b.dataset.tut; if(a==='next') show(i+1); else if(a==='prev') show(i-1); else if(a==='skip') close(false); else if(a==='done') close(true); else if(a==='story'){ close(true); playFirst() } return }
},true);
document.addEventListener('keydown',e=>{
  if(!el||el.hidden) return;
  if(e.key==='Escape'){ e.preventDefault(); close(false) }
  else if(e.key==='ArrowRight'&&!STEPS[i].end) show(i+1);
  else if(e.key==='ArrowLeft'&&i>0) show(i-1);
});
addEventListener('resize',()=>{ if(el&&!el.hidden) position(pick(STEPS[i].at)) });

/* 처음 온 캐릭터 → 자동 시작 (관리자 편집 중·차단·접속코드 화면에서는 시작하지 않음) */
if(HW.on) HW.on('playerLoaded',fresh=>{
  if(S.done||HW.gated||HW.editMode) return;
  if(fresh||!S.done) setTimeout(()=>{ if(!S.done&&!HW.gated&&!document.querySelector('.hw-gate:not([hidden])')&&!(el&&!el.hidden)) start() },1200);
});
})();
