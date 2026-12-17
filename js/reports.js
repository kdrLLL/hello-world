/* =====================================================
   HELLO WORLD — 건의 · 버그 제보
   · 유저: 도움말(?) 창 · 설정 › 계정의 「건의 · 버그 제보」 → 종류 · 제목 · 내용을 보냄 (하루 10건)
           「내 제보」에서 처리 상태와 관리자 답변 확인
   · 관리자: 관리자 패널 「건의·제보」 탭에서 모아 보고 상태 변경 · 답변 (admin.js)
   서버: setup.sql 18 (hw_reports · hw_report)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const say=m=>API.toast(m);
const KIND={bug:'버그',idea:'건의',etc:'기타'};
const STATUS={new:'접수',check:'확인 중',done:'해결',hold:'보류'};
const R={open:false,tab:'write',kind:'bug',mine:null,err:''};
const dt=t=>new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
const screenName=()=>document.body.dataset.screen||'';
const ver=()=>{ const m=/hw-core\.js\?v=(\d+)/.exec(document.documentElement.innerHTML); return m?m[1]:'' };

function box(){ let el=$('#hwReport'); if(!el){ el=document.createElement('div'); el.id='hwReport'; el.className='hwrep'; el.hidden=true; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-label','건의 · 버그 제보'); document.body.appendChild(el) } return el }
function render(){
  const el=box(); if(!R.open){ el.hidden=true; return } el.hidden=false;
  let body='';
  if(!online()) body='<p class="rep-note">로그인한 계정에서만 보낼 수 있어요.</p>';
  else if(R.tab==='write') body=`<form class="rep-form" data-repform>
      <div class="rep-kinds" role="group" aria-label="종류">${Object.entries(KIND).map(([k,n])=>`<button type="button" class="${R.kind===k?'on':''}" data-repkind="${k}">${n}</button>`).join('')}</div>
      <label>제목<input name="t" maxlength="60" required placeholder="${R.kind==='bug'?'예: 낚시 바가 멈춰요':R.kind==='idea'?'예: 요리도 여러 개 만들고 싶어요':'한 줄로 적어 주세요'}"></label>
      <label>내용<textarea name="b" maxlength="2000" rows="7" required placeholder="${R.kind==='bug'?'언제 · 어디서 · 무엇을 했을 때 · 어떻게 됐는지 적어 주면 고치기 쉬워요.\n예) 생활 › 낚시에서 「던지기」를 누르면 바가 움직이지 않아요.':'자유롭게 적어 주세요.'}"></textarea></label>
      <p class="rep-meta">함께 보내는 정보: 지금 화면 「${esc(screenName()||'—')}」 · 버전 ${esc(ver()||'—')} · 브라우저 정보</p>
      <div class="rep-acts"><button class="btn solid">보내기</button></div></form>`;
  else body=R.mine==null?'<p class="rep-note">불러오는 중…</p>':R.err?`<p class="rep-note">${esc(R.err)}</p>`:R.mine.length?`<div class="rep-list">${R.mine.map(r=>`<div class="rep-it st-${r.status}"><div class="rep-ih"><span class="rep-k">${KIND[r.kind]||r.kind}</span><b>${esc(r.title)}</b><em class="rep-s">${STATUS[r.status]||r.status}</em></div><small>${dt(r.created_at)}</small><p>${esc(r.body)}</p>${r.reply?`<div class="rep-reply"><small>관리자 답변${r.replied_at?` · ${dt(r.replied_at)}`:''}</small><p>${esc(r.reply)}</p></div>`:''}</div>`).join('')}</div>`:'<p class="rep-note">아직 보낸 제보가 없어요.</p>';
  el.innerHTML=`<div class="rep-card"><div class="rep-hd"><div><small class="eyebrow">FEEDBACK</small><b>건의 · 버그 제보</b></div><button class="rep-x" data-repx aria-label="닫기">✕</button></div>
    ${online()?`<div class="rep-tabs"><button class="${R.tab==='write'?'on':''}" data-reptab="write">보내기</button><button class="${R.tab==='mine'?'on':''}" data-reptab="mine">내 제보</button></div>`:''}
    <div class="rep-body">${body}</div></div>`;
}
async function loadMine(){
  R.mine=null; R.err=''; render();
  try{ const {data,error}=await HW.sb.from('hw_reports').select('id,kind,title,body,status,reply,replied_at,created_at').eq('user_id',HW.user.id).order('created_at',{ascending:false}).limit(50); if(error) throw error; R.mine=data||[] }
  catch(e){ R.mine=[]; R.err='제보 서버가 아직 준비되지 않았어요 (관리자: setup.sql 18 실행)' }
  render();
}
function open(tab){ R.open=true; if(tab) R.tab=tab; render(); if(R.tab==='mine'&&online()) loadMine(); setTimeout(()=>{ const i=$('#hwReport input[name=t]'); i&&i.focus() },50) }
function close(){ R.open=false; render() }

document.addEventListener('click',e=>{
  const o=e.target.closest('[data-hwreport]'); if(o){ e.preventDefault(); const h=$('#hwHelp'); if(h) h.hidden=true; open(o.dataset.hwreport||null); return }
  const el=$('#hwReport'); if(!el||el.hidden) return;
  if(e.target===el||e.target.closest('[data-repx]')) return close();
  const k=e.target.closest('[data-repkind]'); if(k){ R.kind=k.dataset.repkind; const f=$('#hwReport [data-repform]'), t=f&&f.t.value, b=f&&f.b.value; render(); const f2=$('#hwReport [data-repform]'); if(f2){ f2.t.value=t||''; f2.b.value=b||'' } return }
  const tb=e.target.closest('[data-reptab]'); if(tb){ R.tab=tb.dataset.reptab; render(); if(R.tab==='mine') loadMine(); return }
});
document.addEventListener('submit',async e=>{
  const f=e.target.closest('#hwReport [data-repform]'); if(!f) return; e.preventDefault();
  const t=f.t.value.trim(), b=f.b.value.trim(); if(!t||!b) return say('제목과 내용을 적어 주세요');
  const btn=f.querySelector('button.solid'); btn.disabled=true; btn.textContent='보내는 중…';
  try{ const {data,error}=await HW.sb.rpc('hw_report',{p_kind:R.kind,p_title:t,p_body:b,p_page:screenName(),p_ua:navigator.userAgent.slice(0,200),p_ver:ver()}); if(error) throw error;
    if(data&&data.ok){ say('보냈어요. 고마워요! 처리 상태는 「내 제보」에서 볼 수 있어요'); R.tab='mine'; loadMine() }
    else { say(data&&data.reason==='slow'?'하루에 10건까지 보낼 수 있어요':'보내지 못했어요'); btn.disabled=false; btn.textContent='보내기' } }
  catch(x){ say('보내지 못했어요 (관리자: setup.sql 18 실행)'); btn.disabled=false; btn.textContent='보내기' }
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&R.open){ close(); e.stopPropagation() } },true);

/* 도움말 창 · 계정 창에 버튼 끼워 넣기 */
let moT=0;
const mo=new MutationObserver(()=>{ if(moT) return; moT=requestAnimationFrame(()=>{ moT=0; inject() }) });
function inject(){
  const h=$('#hwHelp .hwpx-help-card'); if(h&&!h.querySelector('[data-hwreport]')){ const b=document.createElement('button'); b.className='btn sm solid rep-hbtn'; b.dataset.hwreport=''; b.textContent='건의 · 버그 제보'; const nav=h.querySelector('.hwpx-help-nav'); nav?nav.before(b):h.appendChild(b) }
  const a=$('.hw-acc-acts'); if(a&&!a.querySelector('[data-hwreport]')&&!HW.isAdmin){ const b=document.createElement('button'); b.className='btn ghost'; b.dataset.hwreport=''; b.textContent='건의 · 버그 제보'; a.prepend(b) }
}
mo.observe(document.body,{childList:true,subtree:true});
window.HW_REPORT={open,close};
})();
