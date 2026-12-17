/* HELLO WORLD — 새 공지 알림창
   관리자가 공지를 새로 올리면
   · 지금 접속 중인 사람: 관리자가 편집을 마친 뒤(입력이 멈추고 몇 초 후) 화면에 알림창이 뜸
   · 접속할 때마다: 로그인 직후 맨 위(최신) 공지가 항상 뜸
   접속 중에는 '확인'을 누른 공지가 다시 뜨지 않음 (다음 접속 때는 다시 보임) */
(function(){
'use strict';
const HW=window.HW, API=()=>window.HW_API;
if(!HW) return;
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DEBOUNCE=8000;      /* 관리자가 타이핑하는 동안 계속 뜨지 않도록 대기 */
let T=null, ready=false;

const who=()=>(HW.user&&HW.user.id)||'guest';
const KEY=()=>'hw-nt-seen-'+who();
const postKey=p=>p?(p.id?'id:'+p.id:'td:'+String(p.t||'')+'|'+String(p.d||'')):'';
/* 「오늘 하루 안 보기」 — 한국 날짜로 오늘 동안 접속할 때 공지 알림창을 띄우지 않음 (처음 보는 새 공지는 한 번 뜸) */
const kday=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
const SKIP=()=>'hw-nt-skip-'+who();
const skipToday=()=>{ try{ return localStorage.getItem(SKIP())===kday() }catch(e){ return false } };
function seenSet(){ try{ return new Set(JSON.parse(localStorage.getItem(KEY())||'[]')) }catch(e){ return new Set() } }
function markSeen(k){ try{ const s=[...seenSet()]; if(!s.includes(k)) s.push(k); localStorage.setItem(KEY(),JSON.stringify(s.slice(-60))) }catch(e){} }

function latest(){
  const c=HW.content||{}, N=(c.notices&&Array.isArray(c.notices.posts))?c.notices:(API()&&API().defaults&&API().defaults.notices);
  const p=N&&N.posts&&N.posts[0];
  if(!p) return null;
  /* 아직 작성 중인 빈 공지는 띄우지 않음 */
  if((!p.t||p.t==='새 공지')&&!String(p.body||'').trim()) return null;
  return p;
}

function show(p){
  const k=postKey(p);
  let el=$('#hwNtPop');
  if(!el){ el=document.createElement('div'); el.id='hwNtPop'; el.className='hw-letter hw-ntpop'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','hwNtPopT'); document.body.appendChild(el) }
  const img=p.img&&HW.mediaUrl?HW.mediaUrl(p.img):'';
  el.dataset.k=k; el.hidden=false;
  el.innerHTML=`<div class="hw-letter-card hw-ntpop-card">
    <button class="icon-btn hw-letter-x" data-ntpopok aria-label="닫기">✕</button>
    <small class="mono">NEW NOTICE · 새 공지</small>
    <div class="hw-ntpop-meta"><span class="tag inv">${esc(p.cat||'공지')}</span><span class="mono">${esc(p.d||'')}</span></div>
    <h2 class="serif" id="hwNtPopT">${esc(p.t||'공지')}</h2>
    ${img&&img!=='none'?`<img class="hw-ntpop-img" src="${esc(img)}" alt="">`:''}
    <div class="hw-ntpop-body">${esc(p.body||'')}</div>
    <div class="hw-ntpop-acts"><label class="hw-ntpop-skip"><input type="checkbox" data-ntskip ${skipToday()?'checked':''}> 오늘 하루 안 보기</label><button class="btn ghost" data-ntpopall>공지 전체 보기</button><button class="btn solid" data-ntpopok>확인</button></div>
  </div>`;
  window.SFX&&window.SFX('open');
  setTimeout(()=>{ const b=el.querySelector('.btn.solid'); b&&b.focus() },50);
}
function close(){ const el=$('#hwNtPop'); if(!el||el.hidden) return; markSeen(el.dataset.k); const cb=el.querySelector('[data-ntskip]'); try{ if(cb&&cb.checked) localStorage.setItem(SKIP(),kday()); else if(cb) localStorage.removeItem(SKIP()) }catch(e){} el.hidden=true }

function check(force){
  if(!ready||HW.isAdmin) return;
  const p=latest(); if(!p) return;
  const k=postKey(p);
  const el=$('#hwNtPop');
  if(el&&!el.hidden){ if(el.dataset.k===k) show(p); return }   /* 열려 있으면 내용만 갱신 */
  if(!force&&seenSet().has(k)) return;
  if(force&&skipToday()&&seenSet().has(k)) return;      /* 오늘 하루 안 보기: 이미 본 공지는 접속할 때 다시 띄우지 않음 */
  /* 튜토리얼(아직 안 끝낸 신규 유저 포함)·전투 중에는 끝날 때까지 미룸 */
  const scr=document.body.dataset.screen;
  if(scr==='battle'||document.body.classList.contains('hw-tut-on')||(window.HW_TUT&&!window.HW_TUT.get().done)||document.querySelector('.hw-tut:not([hidden]),#hwTut:not([hidden]),#hwXmEv:not([hidden])')){ clearTimeout(T); T=setTimeout(()=>check(force),5000); return }
  show(p);
}

HW.on('playerLoaded',()=>{ if(ready) return; ready=true; clearTimeout(T); T=setTimeout(()=>check(true),1500) });
HW.on('remote',()=>{ clearTimeout(T); T=setTimeout(check,DEBOUNCE) });

document.addEventListener('click',e=>{
  if(e.target.closest('[data-ntskip]')) return;
  if(e.target.closest('[data-ntpopok]')||e.target.id==='hwNtPop'){ close(); return }
  if(e.target.closest('[data-ntpopall]')){ close(); const A=API(); if(A&&A.open){ try{ A.open('notice') }catch(x){} } }
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ const el=$('#hwNtPop'); if(el&&!el.hidden){ close(); e.stopPropagation() } } },true);

window.HW_NOTICEPOP={check,show,latest,get ready(){return ready},_mark:markSeen};
/* 플레이어가 이미 로드된 뒤에 이 스크립트가 늦게 실행된 경우 */
if(HW.playerReady){ ready=true; T=setTimeout(()=>check(true),1500) }
})();
