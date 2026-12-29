/* =====================================================
   HELLO WORLD — 콘텐츠 · 백엔드 코어 (모든 방문자에게 로드됨)
   ─ 콘텐츠 불러오기: Supabase(설정 시) → content.json → 기본값
   ─ 게임 스크립트(game.js · art.js) 실행 전에 콘텐츠를 window.HW_CONTENT로 주입
   ─ 텍스트 치환 엔진 · 이미지 교체 엔진 · mp3 BGM · 관리자 페이지(새 메뉴) 렌더링
   ─ 접속자(Presence) · 추방/차단 감시 · 관리자 로그인
   의존: js/config.js (window.HW_CONFIG)
===================================================== */
(function(){
'use strict';

/* ---------------- 기본 설정 ---------------- */
const CFG=Object.assign({supabaseUrl:'',supabaseAnonKey:'',localAdminPassword:'admin1234',mediaBucket:'hw-media',contentFile:'content.json',kickMinutes:10},window.HW_CONFIG||{});
const ONLINE=!!(CFG.supabaseUrl&&CFG.supabaseAnonKey);
const SUPABASE_ESM='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=(p='m')=>p+'_'+Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const clone=o=>JSON.parse(JSON.stringify(o));
const timeout=(p,ms,msg)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error(msg||'timeout')),ms))]);

const HW=window.HW={cfg:CFG,online:ONLINE,content:null,sb:null,user:null,isAdmin:false,presence:{},esc,uid,clone,$,$$,
  status:{state:'idle',at:null,msg:''},_listeners:{}};
HW.on=(ev,fn)=>{(HW._listeners[ev]=HW._listeners[ev]||[]).push(fn)};
HW.emit=(ev,...a)=>(HW._listeners[ev]||[]).forEach(fn=>{try{fn(...a)}catch(e){console.error(e)}});

/* ---------------- 콘텐츠 모델 ---------------- */
/* texts   {원문: 수정문}               — 화면의 모든 고정 텍스트 치환
   media   {id:{name,type,url,path}}     — 업로드한 이미지/mp3 라이브러리 (교체하면 쓰는 곳 전부 자동 반영)
   builtin {key:'mediaId'|'none'}        — 기본 이미지(img/*.jpg) 교체/삭제
   elimg   {'CSS 선택자':'mediaId'|'none'} — 화면 요소별 이미지 넣기/교체/삭제
   bgs     {배경키:mediaId}              — 스토리 배경
   bgm     {scenes:{town,story,battle,mini}, screens:{화면id:mediaId}, def:mediaId}
   pages   {p_xxx:{title,eyebrow,lead,bgm,blocks:[…]}} — 관리자가 추가한 메뉴의 페이지
   nav/shop/archive/notices/story/cast  — null이면 게임 기본값 사용 */
const EMPTY={v:1,texts:{},media:{},builtin:{},elimg:{},bgs:{},bgm:{scenes:{},screens:{},def:''},pages:{},nav:null,shop:null,archive:null,notices:null,story:null,cast:null};
function normalize(c){
  c=(c&&typeof c==='object')?c:{};
  const o=Object.assign(clone(EMPTY),c);
  ['texts','media','builtin','elimg','bgs','pages'].forEach(k=>{ if(!o[k]||typeof o[k]!=='object'||Array.isArray(o[k])) o[k]={} });
  o.bgm=Object.assign({scenes:{},screens:{},def:''},o.bgm||{});
  return o;
}
HW.normalize=normalize;
const C=()=>HW.content;
const mediaUrl=id=>{ const m=id&&C()&&C().media[id]; return m?m.url:'' };
HW.mediaUrl=mediaUrl;

/* ---------------- IndexedDB (로컬 모드 저장소) ---------------- */
const idb={
  db:null,
  open(){ if(this.db) return Promise.resolve(this.db); return new Promise((res,rej)=>{ if(!window.indexedDB) return rej(new Error('IndexedDB 미지원'));
    const r=indexedDB.open('hello-world-admin',1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>{this.db=r.result;res(this.db)}; r.onerror=()=>rej(r.error) }) },
  async get(k){ const db=await this.open(); return new Promise((res,rej)=>{ const q=db.transaction('kv').objectStore('kv').get(k); q.onsuccess=()=>res(q.result); q.onerror=()=>rej(q.error) }) },
  async set(k,v){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction('kv','readwrite'); t.objectStore('kv').put(v,k); t.oncomplete=()=>res(); t.onerror=()=>rej(t.error) }) },
  async del(k){ const db=await this.open(); return new Promise((res,rej)=>{ const t=db.transaction('kv','readwrite'); t.objectStore('kv').delete(k); t.oncomplete=()=>res(); t.onerror=()=>rej(t.error) }) }
};
HW.idb=idb;

/* ---------------- Supabase ---------------- */
async function initSupabase(){
  if(!ONLINE) return null;
  try{
    const mod=await timeout(import(SUPABASE_ESM),10000,'Supabase 라이브러리를 불러오지 못했습니다');
    HW.recovery=/type=recovery/.test(location.hash+location.search);
    HW.sb=mod.createClient(CFG.supabaseUrl,CFG.supabaseAnonKey,{auth:{persistSession:true,autoRefreshToken:true,storageKey:'hw-auth'}});
    HW.sb.auth.onAuthStateChange(ev=>{ if(ev==='PASSWORD_RECOVERY') HW.recovery=true });
    return HW.sb;
  }catch(e){ console.error('[HW] Supabase 초기화 실패',e); HW.sbError=e.message; return null }
}

/* ---------------- 콘텐츠 불러오기 / 저장 ---------------- */
async function fetchContentFile(){
  try{ const r=await timeout(fetch(CFG.contentFile+'?v='+Date.now(),{cache:'no-store'}),6000); if(!r.ok) return null; return await r.json() }
  catch(e){ return null }   /* file:// 로 열었거나 파일이 없으면 기본값 사용 */
}
async function loadContent(){
  if(HW.sb){
    try{
      const {data,error}=await timeout(HW.sb.from('hw_content').select('data,updated_at').eq('id','main').maybeSingle(),8000,'콘텐츠 응답 지연');
      if(error) throw error;
      if(data&&data.data){ HW.source='supabase'; return normalize(data.data) }
      HW.source='supabase-empty';
    }catch(e){ console.warn('[HW] Supabase 콘텐츠 로드 실패 → content.json 사용',e); HW.source='fallback'; HW.loadError=e.message||String(e) }
  }else{
    try{ if(localStorage.getItem('hw-local-draft')==='1'){ const d=await idb.get('draft'); if(d){ HW.source='local-draft'; return normalize(d) } } }catch(e){}
  }
  const f=await fetchContentFile();
  if(f){ HW.source=HW.source||'content.json'; return normalize(f) }
  HW.source=HW.source||'default';
  return normalize({});
}
let saveT=null, saveChain=Promise.resolve();
function setStatus(state,msg=''){ HW.status={state,at:new Date(),msg}; HW.emit('status',HW.status) }
HW.saveNow=function(){
  clearTimeout(saveT);
  const snap=clone(HW.content); snap._rev=uid('r'); HW.lastRev=snap._rev; HW.content._rev=snap._rev;
  setStatus('saving');
  saveChain=saveChain.then(async()=>{
    try{
      if(HW.sb&&HW.isAdmin&&!HW.localAdmin){
        const {error}=await HW.sb.from('hw_content').upsert({id:'main',data:snap,updated_at:new Date().toISOString()});
        if(error) throw error;
      }else{
        await idb.set('draft',snap); localStorage.setItem('hw-local-draft','1');
      }
      setStatus('saved');
    }catch(e){ console.error('[HW] 저장 실패',e); setStatus('error',e.message||String(e)) }
  });
  return saveChain;
};
HW.save=function(delay=700){ clearTimeout(saveT); setStatus('pending'); saveT=setTimeout(HW.saveNow,delay) };

/* ---------------- 미디어 업로드 ---------------- */
HW.upload=async function(file,type){
  type=type||(/^audio\//.test(file.type)||/\.mp3$/i.test(file.name)?'audio':'image');
  const id=uid(type==='audio'?'a':'i'), name=file.name.replace(/\.[^.]+$/,'');
  if(HW.sb&&!HW.localAdmin){
    const ext=(file.name.match(/\.([a-z0-9]+)$/i)||[,type==='audio'?'mp3':'png'])[1].toLowerCase();
    const path=`${type}/${id}.${ext}`;
    const {error}=await HW.sb.storage.from(CFG.mediaBucket).upload(path,file,{cacheControl:'31536000',upsert:false,contentType:file.type||undefined});
    if(error) throw error;
    const url=HW.sb.storage.from(CFG.mediaBucket).getPublicUrl(path).data.publicUrl;
    return {id,name,type,url,path,size:file.size};
  }
  if(file.size>15*1024*1024) throw new Error('로컬 모드에서는 15MB 이하 파일만 올릴 수 있습니다');
  const url=await new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=()=>rej(r.error); r.readAsDataURL(file) });
  return {id,name,type,url,size:file.size};
};
HW.removeFile=async function(entry){
  if(entry&&entry.path&&HW.sb&&!HW.localAdmin){ try{ await HW.sb.storage.from(CFG.mediaBucket).remove([entry.path]) }catch(e){ console.warn(e) } }
};

/* =====================================================
   텍스트 치환 엔진 — 원문 → 수정문 (화면 어디서 다시 그려져도 자동 적용)
===================================================== */
const TX={map:new Map(),orig:new WeakMap(),attr:new WeakMap()};
const TX_SKIP='script,style,textarea,noscript,.ph,#rdText,#rdName,#rdChoice,#rdLog,[data-hwbind],[data-hwnotext],.hwa,.hw-boot';
const TX_ATTRS=['placeholder','title'];
function txNode(n){
  const p=n.parentElement; if(!p) return;
  if(p.closest(TX_SKIP)) return;
  const raw=n.nodeValue; let o=TX.orig.get(n);
  if(o&&raw!==o.out){ TX.orig.delete(n); o=null }          /* 게임이 글자를 바꿨으면 새 원문으로 취급 */
  const src=o?o.src:raw, key=src.trim(); if(!key){ return }
  const rep=TX.map.get(key);
  if(rep==null){ if(o){ n.nodeValue=o.src; TX.orig.delete(n) } return }
  const i=src.indexOf(key), out=src.slice(0,i)+rep+src.slice(i+key.length);
  TX.orig.set(n,{src,out}); if(raw!==out) n.nodeValue=out;
}
function txAttrs(el){
  if(el.closest&&el.closest('.hwa')) return;
  for(const a of TX_ATTRS){ if(!el.hasAttribute(a)) continue;
    let rec=TX.attr.get(el); if(!rec){ rec={}; TX.attr.set(el,rec) }
    const raw=el.getAttribute(a); let o=rec[a]; if(o&&raw!==o.out){ o=null; delete rec[a] }
    const src=o?o.src:raw, key=src.trim(), rep=TX.map.get(key);
    if(rep==null){ if(o){ el.setAttribute(a,o.src); delete rec[a] } continue }
    rec[a]={src,out:rep}; if(raw!==rep) el.setAttribute(a,rep);
  }
}
function txWalk(root){
  if(!root) return;
  if(root.nodeType===3){ txNode(root); return }
  if(root.nodeType!==1&&root.nodeType!==9&&root.nodeType!==11) return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())) txNode(n);
  if(root.querySelectorAll){ if(root.nodeType===1&&root.matches('[placeholder],[title]')) txAttrs(root); root.querySelectorAll('[placeholder],[title]').forEach(txAttrs) }
}
let txActive=false;
function txRefreshAll(){ txActive=TX.map.size>0||txActive; txWalk(document.body); const t=TX.orig.get(document)||{src:document.title}; const rep=TX.map.get(t.src.trim()); document.title=rep!=null?rep:t.src; TX.orig.set(document,t) }
HW.text={
  get map(){ return TX.map },
  setAll(dict){ TX.map=new Map(Object.entries(dict||{}).filter(([k,v])=>k&&typeof v==='string')); txRefreshAll() },
  origOf(n){ const o=TX.orig.get(n); return o?o.src:n.nodeValue },
  origAttr(el,a){ const r=TX.attr.get(el); return r&&r[a]?r[a].src:el.getAttribute(a) },
  refresh:txRefreshAll, skipSel:TX_SKIP
};

/* =====================================================
   이미지 엔진 — data-hwimg="미디어ID" 가 붙은 요소에 이미지를 덮어씀
   (기본 아트보다 우선, 미디어 파일을 교체하면 쓰는 곳 전부 자동 갱신)
===================================================== */
function applyImgs(){
  const c=C(); if(!c) return;
  const want={};
  for(const [sel,id] of Object.entries(c.elimg||{})){ let el=null; try{ el=document.querySelector(sel) }catch(e){} if(el){ want[sel]=1; if(el.dataset.hwimg!==id) el.dataset.hwimg=id; el.dataset.hwimgsel=sel } }
  $$('[data-hwimgsel]').forEach(el=>{ if(!want[el.dataset.hwimgsel]||!c.elimg[el.dataset.hwimgsel]){ delete el.dataset.hwimgsel; delete el.dataset.hwimg } });
  $$('.hw-img-on:not([data-hwimg])').forEach(el=>{ el.classList.remove('hw-img-on'); el.style.removeProperty('--hwimg') });
  $$('img.hw-img-src:not([data-hwimg])').forEach(el=>{ el.classList.remove('hw-img-src'); if(el.dataset.hworigsrc!=null){ el.src=el.dataset.hworigsrc; delete el.dataset.hworigsrc } el.style.visibility='' });
  $$('[data-hwimg]').forEach(el=>{
    const id=el.dataset.hwimg, u=id==='none'?'none':mediaUrl(id);
    if(el.tagName==='IMG'){ if(el.dataset.hworigsrc==null) el.dataset.hworigsrc=el.getAttribute('src')||''; el.classList.add('hw-img-src');
      if(u==='none'){ el.style.visibility='hidden' } else if(u){ el.style.visibility=''; if(el.src!==u) el.src=u } return }
    if(!u){ el.classList.remove('hw-img-on'); el.style.removeProperty('--hwimg'); return }
    const v=u==='none'?'none':`url("${u}")`;
    if(el.style.getPropertyValue('--hwimg')!==v) el.style.setProperty('--hwimg',v);
    el.classList.add('hw-img-on'); el.classList.toggle('hw-img-none',u==='none');
  });
}
let imgT=null;
const scheduleImgs=()=>{ if(imgT) return; imgT=setTimeout(()=>{ imgT=null; applyImgs() },90) };
window.HW_applyImgs=()=>applyImgs();
HW.applyImgs=applyImgs;

/* 기본 이미지(img/*.jpg) — 관리자가 교체/삭제 가능. 원본이 없는 스토리 배경은 비슷한 사진으로 대체 */
HW.BUILTIN={key:'타이틀 키 비주얼 · 붉은 사막',sub:'서브 비주얼',emblem:'엠블럼',moon:'밤하늘 텍스처',lobby:'로비 배경',arena:'전투 아레나 · 엔진 홀',banner:'공지 배너',save1:'저장 슬롯 1',save2:'저장 슬롯 2',
  house:'스토리 배경 · 공용 돔',explore:'스토리 배경 · 조림지',mine:'스토리 배경 · 지하 갱도',farm:'스토리 배경 · 온실 구역',fish:'스토리 배경 · 호수'};
HW.BUILTIN_FALLBACK={fish:'banner'};   /* 사진이 없는 배경만 비슷한 사진으로 대체 */
window.HW_imgUrl=n=>{
  const c=C(), id=c&&c.builtin[n];
  if(id==='none') return 'none';
  const u=id&&mediaUrl(id); if(u) return `url("${u}")`;
  return `url("${new URL(`img/${HW.BUILTIN_FALLBACK[n]||n}.jpg`,document.baseURI).href}")`; /* 절대 주소: CSS 변수로 넘겨도 경로가 안 깨지게 */
};
window.HW_bgUrl=(k,ST_BG)=>{
  const c=C();
  if(c&&k&&c.bgs[k]){ const u=mediaUrl(c.bgs[k]); if(u) return `url("${u}")` }
  if(c&&k&&c.media[k]) return `url("${mediaUrl(k)}")`;
  return window.HW_imgUrl((ST_BG&&ST_BG[k])||'moon');
};

/* =====================================================
   BGM — 관리자가 올린 mp3를 화면/장면/스토리별로 재생
   (지정된 mp3가 없으면 게임의 기존 합성 BGM이 그대로 나옴)
===================================================== */
const BG={el:new Audio(),src:'',ep:null,line:null,unlocked:false,duck:false};
BG.el.loop=true; BG.el.preload='auto';
const sceneOf=id=>id==='battle'?'battle':(id==='story'||id==='title')?'story':id==='mini'?'mini':'town';
function readerOn(){ const r=$('#reader'); return !!(r&&r.classList.contains('on')) }
function pickBgm(){
  const c=C(); if(!c) return '';
  const scr=document.body.dataset.screen||'title';
  if(readerOn()){ const v=BG.line||BG.ep; if(v==='off') return 'off'; if(v) return mediaUrl(v)||'' }
  if(scr==='cpage'){ const p=c.pages[HW.curPage]; if(p&&p.bgm) return p.bgm==='off'?'off':mediaUrl(p.bgm) }
  const id=c.bgm.screens[scr]||c.bgm.scenes[sceneOf(scr)]||c.bgm.def;
  return id==='off'?'off':(id?mediaUrl(id):'');
}
function updateBgm(){
  const API=window.HW_API, AU=API&&API.AU; if(!AU) return;
  const want=pickBgm(), url=want==='off'?'':want;
  BG.cur=want;
  if(!url||!AU.bgm||BG.duck||document.hidden){ if(!BG.el.paused) BG.el.pause(); if(!url){ BG.src='' } return }
  if(BG.src!==url){ BG.src=url; BG.el.src=url; try{BG.el.currentTime=0}catch(e){} }
  BG.el.volume=Math.max(0,Math.min(1,(AU.master/100)*(AU.bv/100)));
  if(BG.el.paused&&BG.unlocked) BG.el.play().catch(()=>{});
}
HW.updateBgm=updateBgm;
window.HW_bgmBusy=()=>!!BG.cur;          /* mp3(또는 '무음')이 지정돼 있으면 합성 BGM 정지 */
window.HW_onAudio=()=>setTimeout(updateBgm,0);
['pointerdown','keydown','touchstart'].forEach(ev=>document.addEventListener(ev,()=>{ if(!BG.unlocked){ BG.unlocked=true; updateBgm() } },{capture:true,passive:true}));
document.addEventListener('visibilitychange',updateBgm);
let lastReader=false;
setInterval(()=>{ const r=readerOn(); if(r!==lastReader){ lastReader=r; if(!r){ BG.ep=null; BG.line=null; hideCg() } updateBgm() } },500);

/* =====================================================
   스토리 리더 연동 — 에피소드 BGM · 대사별 이미지(CG)/BGM · 인물 초상
===================================================== */
function cgEl(){ let el=$('#hwCg'); if(!el){ const st=$('#reader'); if(!st) return null; el=document.createElement('div'); el.id='hwCg'; el.className='hw-cg'; el.setAttribute('aria-hidden','true'); st.appendChild(el) } return el }
function hideCg(){ const el=$('#hwCg'); if(el){ el.classList.remove('on'); el.style.backgroundImage='' } }
window.HW_onEpisode=(e)=>{ BG.ep=e&&e.bgm||null; BG.line=null; hideCg(); setTimeout(updateBgm,0) };
window.HW_onLine=(l)=>{
  if(!l) return;
  if(l.bgm){ BG.line=l.bgm==='reset'?null:l.bgm; updateBgm() }
  if(l.img){ const el=cgEl(); if(el){ if(l.img==='off'){ hideCg() } else { const u=mediaUrl(l.img); if(u){ el.style.backgroundImage=`url("${u}")`; el.classList.add('on') } } } }
  const API=window.HW_API, cast=API&&API.ST_CAST[l.s], ph=$('#rdPor .ph');
  if(ph&&cast&&cast.img){ ph.dataset.hwimg=cast.img; applyImgs() }
};

/* =====================================================
   관리자가 추가한 메뉴 → 페이지 렌더링 (텍스트·이미지·오디오·편지 병·버튼)
===================================================== */
window.HW_hasPage=id=>!!(C()&&C().pages[id]);
HW.curPage=null;
const PA={el:new Audio(),btn:null};
PA.el.preload='metadata';
const fmtT=s=>{ s=Math.max(0,Math.floor(s||0)); return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}` };
function paSync(){ $$('.hwp-audio').forEach(a=>{ const on=a.dataset.src===PA.cur&&!PA.el.paused; a.classList.toggle('playing',on);
  const b=a.querySelector('.hwp-play'); if(b){ b.setAttribute('aria-label',on?'일시정지':'재생'); b.innerHTML=on?'<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>':'<svg viewBox="0 0 24 24" width="18" height="18"><path d="M7 4l13 8-13 8z" fill="currentColor"/></svg>' }
  const t=a.querySelector('.hwp-time'), bar=a.querySelector('.hwp-bar i');
  if(a.dataset.src===PA.cur){ if(t) t.textContent=`${fmtT(PA.el.currentTime)} / ${fmtT(PA.el.duration)}`; if(bar) bar.style.width=(PA.el.duration?PA.el.currentTime/PA.el.duration*100:0)+'%' }
  else{ if(bar) bar.style.width='0%' } }) }
['play','pause','ended','timeupdate','loadedmetadata'].forEach(ev=>PA.el.addEventListener(ev,()=>{ paSync(); if(ev==='play'){ BG.duck=true; updateBgm() } if(ev==='pause'||ev==='ended'){ BG.duck=false; updateBgm() } }));
HW.stopPageAudio=()=>{ if(!PA.el.paused) PA.el.pause() };
function paras(t){ return String(t||'').split(/\n{2,}/).map(p=>`<p>${esc(p).replace(/\n/g,'<br>')}</p>`).join('') }
const BOTTLE=`<svg class="hwp-bottle-ic" viewBox="0 0 64 96" aria-hidden="true"><rect x="24" y="4" width="16" height="10" fill="none" stroke="currentColor" stroke-width="3"/><path d="M26 14v12c-9 5-14 12-14 22v36c0 4 3 8 8 8h24c5 0 8-4 8-8V48c0-10-5-17-14-22V14" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/><rect x="22" y="42" width="20" height="34" rx="3" fill="currentColor" opacity=".18"/><path d="M24 50h16M24 58h16M24 66h10" stroke="currentColor" stroke-width="2.5"/></svg>`;
function blockHTML(b,i,pid){
  const P=`pages.${pid}.blocks.${i}`;
  switch(b.type){
    case 'heading': return `<h2 class="hwp-h serif" data-hwbind="${P}.text">${esc(b.text||'')}</h2>`;
    case 'text': return `<div class="hwp-text" data-hwbind="${P}.text" data-hwml="1">${paras(b.text)}</div>`;
    case 'image': { const u=mediaUrl(b.img); return `<figure class="hwp-fig">${u?`<img src="${esc(u)}" alt="${esc(b.cap||'')}" loading="lazy" data-hwimgbind="${P}.img">`:`<div class="hwp-noimg" data-hwimgbind="${P}.img"><span class="mono">이미지 없음</span></div>`}${b.cap?`<figcaption data-hwbind="${P}.cap">${esc(b.cap)}</figcaption>`:''}</figure>` }
    case 'audio': { const u=mediaUrl(b.src), m=C().media[b.src]; return `<div class="hwp-audio" data-src="${esc(u)}"><button class="hwp-play" data-hwplay aria-label="재생" ${u?'':'disabled'}></button><div class="hwp-ai"><b data-hwbind="${P}.title">${esc(b.title||(m&&m.name)||'오디오')}</b><div class="hwp-bar" data-hwseek><i></i></div><small class="mono hwp-time">${u?'0:00':'파일 없음'}</small></div></div>` }
    case 'letter': return `<button class="hwp-bottle" data-hwletter="${i}">${BOTTLE}<span><small class="mono">MESSAGE IN A BOTTLE</small><b data-hwbind="${P}.label">${esc(b.label||'편지 병 열어보기')}</b></span></button>`;
    case 'button': return `<div><button class="btn solid" data-hwgo="${esc(b.go||'lobby')}"><span data-hwbind="${P}.label">${esc(b.label||'이동')}</span> →</button></div>`;
    case 'divider': return `<hr class="hwp-hr">`;
    default: return '';
  }
}
function renderPage(pid){
  const box=$('#hwPage'); if(!box) return;
  const p=C().pages[pid];
  HW.curPage=pid;
  if(!p){ box.innerHTML='<div class="hwp-wrap"><p class="mono">페이지를 찾을 수 없습니다.</p></div>'; return }
  const blocks=p.blocks||[];
  box.innerHTML=`<div class="hwp-wrap"><header class="hwp-head"><small class="eyebrow" data-hwbind="pages.${pid}.eyebrow">${esc(p.eyebrow||'PAGE')}</small><h1 class="serif" data-hwbind="pages.${pid}.title">${esc(p.title||'새 페이지')}</h1>${p.lead?`<p class="hwp-lead" data-hwbind="pages.${pid}.lead">${esc(p.lead)}</p>`:''}</header>
    <div class="hwp-blocks">${blocks.map((b,i)=>blockHTML(b,i,pid)).join('')||'<p class="mono">아직 내용이 없습니다.</p>'}</div></div>`;
  paSync(); applyImgs();
}
HW.renderPage=renderPage;
function openLetter(pid,i){
  const b=C().pages[pid]&&C().pages[pid].blocks[i]; if(!b) return;
  let el=$('#hwLetter');
  if(!el){ el=document.createElement('div'); el.id='hwLetter'; el.className='hw-letter'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
  const P=`pages.${pid}.blocks.${i}`, u=mediaUrl(b.img);
  el.innerHTML=`<div class="hw-letter-card"><button class="icon-btn hw-letter-x" data-hwletterx aria-label="닫기">✕</button>
    <small class="mono" data-hwbind="${P}.from">${esc(b.from||'FROM —')}</small><h2 class="serif" data-hwbind="${P}.title">${esc(b.title||'')}</h2>
    ${u?`<img src="${esc(u)}" alt="">`:''}<div class="hw-letter-body" data-hwbind="${P}.body" data-hwml="1">${paras(b.body)}</div></div>`;
  el.hidden=false; requestAnimationFrame(()=>el.classList.add('on'));
  window.SFX&&window.SFX('open'); el.querySelector('[data-hwletterx]').focus({preventScroll:true});
}
function closeLetter(){ const el=$('#hwLetter'); if(el&&!el.hidden){ el.classList.remove('on'); el.hidden=true; window.SFX&&window.SFX('close') } }
HW.openLetter=openLetter;
document.addEventListener('click',e=>{
  if(HW.editMode) return;      /* 편집 모드에서는 관리자 패널이 클릭을 처리 */
  const pl=e.target.closest('[data-hwplay]');
  if(pl){ const a=pl.closest('.hwp-audio'), src=a.dataset.src; if(!src) return;
    if(PA.cur===src&&!PA.el.paused){ PA.el.pause() } else { if(PA.cur!==src){ PA.cur=src; PA.el.src=src } PA.el.play().catch(err=>window.HW_API&&window.HW_API.toast('오디오를 재생할 수 없습니다')) } return }
  const sk=e.target.closest('[data-hwseek]');
  if(sk){ const a=sk.closest('.hwp-audio'); if(a.dataset.src===PA.cur&&PA.el.duration){ const r=sk.getBoundingClientRect(); PA.el.currentTime=(e.clientX-r.left)/r.width*PA.el.duration } return }
  const lt=e.target.closest('[data-hwletter]'); if(lt){ openLetter(HW.curPage,+lt.dataset.hwletter); return }
  if(e.target.closest('[data-hwletterx]')||e.target.id==='hwLetter'){ closeLetter(); return }
  const g=e.target.closest('[data-hwgo]'); if(g&&window.HW_API){ window.HW_API.go(g.dataset.hwgo); return }
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape') closeLetter() });

/* 화면 전환 훅 (game.js의 go()가 호출) */
window.HW_onScreen=(id,page)=>{
  if(id==='cpage') renderPage(page); else if(!PA.el.paused) PA.el.pause();
  closeLetter(); updateBgm(); presenceTrack(); HW.emit('screen',id,page);
};

/* =====================================================
   콘텐츠 적용 (최초 로드 + 실시간/관리자 수정)
===================================================== */
HW.apply=function(parts){
  const c=C(), API=window.HW_API; if(!c||!API) return;
  const all=!parts, has=k=>all||parts.includes(k);
  try{
    if(has('nav')) API.setNav(c.nav||API.defaults.nav);
    if(has('shop')) API.setShop(c.shop||API.defaults.shop);
    if(has('archive')) API.setArchive(c.archive||API.defaults.archive);
    if(has('notices')) API.setNotices(c.notices||API.defaults.notices);
    if(has('story')||has('cast')) API.setStory(c.story||API.defaults.story,c.cast||API.defaults.cast);
    API.refresh();
    if(has('pages')&&document.body.dataset.screen==='cpage'){ if(c.pages[HW.curPage]) renderPage(HW.curPage); else API.go('lobby') }
    if(has('media')||has('builtin')||has('bgs')){ window.HW_refreshArt&&window.HW_refreshArt(); if(readerOn()){} }
    if(has('texts')) HW.text.setAll(c.texts);
    applyImgs(); updateBgm();
  }catch(e){ console.error('[HW] 콘텐츠 적용 오류',e) }
  HW.emit('applied',parts);
};
/* 관리자 패널이 수정할 때 호출: 적용 + 자동 저장 */
HW.commit=function(parts){ HW.apply(parts); HW.save(); if(!parts||parts.includes('maint')) maintCheck() };
/* ---------------- 점검 모드 ----------------
   관리자가 관리자 패널 › 홈에서 켜면 관리자가 아닌 접속자 화면 전체가 점검 안내로 덮임 (실시간 반영) */
function maintCheck(){
  const m=(HW.content&&HW.content.maint)||{}, on=!!m.on;
  document.body.classList.toggle('hw-maint-on',on&&!HW.isAdmin);
  let el=document.getElementById('hwMaint');
  if(on&&!HW.isAdmin){
    if(!el){ el=document.createElement('div'); el.id='hwMaint'; el.className='hw-maint'; el.setAttribute('role','alertdialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
    el.innerHTML=`<div class="hw-maint-card"><small class="mono">MAINTENANCE · 점검 중</small><h2 class="serif">지금은 점검 중이에요</h2>
      <p>${esc(m.msg||'더 나은 HELLO WORLD를 위해 점검하고 있어요. 잠시 후 다시 접속해 주세요.').replace(/\n/g,'<br>')}</p>${m.until?`<p class="hw-maint-until">예상 종료 · <b>${esc(m.until)}</b></p>`:''}
      <div class="hw-maint-acts"><button class="btn solid" data-maint="reload">새로고침</button>${HW.user?'<button class="btn ghost" data-maint="out">로그아웃</button>':''}</div>
      <small class="hw-maint-note">점검이 끝나면 이 화면이 자동으로 사라져요</small></div>`;
    try{ if(window.HW_TB&&window.HW_TB.active) window.HW_TB.close() }catch(e){}
  } else if(el) el.remove();
  let bd=document.getElementById('hwMaintBadge');
  if(on&&HW.isAdmin){ if(!bd){ bd=document.createElement('button'); bd.id='hwMaintBadge'; bd.className='hw-maint-badge'; bd.type='button'; bd.dataset.maint='panel'; document.body.appendChild(bd) } bd.textContent='점검 모드 켜짐 — 일반 유저는 이용할 수 없어요'; }
  else if(bd) bd.remove();
}
HW.maintCheck=maintCheck;
document.addEventListener('click',e=>{ const b=e.target.closest('[data-maint]'); if(!b) return; const k=b.dataset.maint;
  if(k==='reload') location.reload();
  if(k==='out'&&HW.sb) HW.sb.auth.signOut().finally(()=>location.reload());
  if(k==='panel') HW.emit('openPanel') });

/* =====================================================
   게임 스크립트 로드
===================================================== */
const HW_VER='12290921';   /* 새 버전을 올리면 이 값이 바뀌어 브라우저가 예전 파일을 쓰지 않음 */
function loadScript(src){ return new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=src+(src.includes('?')?'&':'?')+'v='+HW_VER; s.onload=res; s.onerror=()=>rej(new Error(src+' 로드 실패')); document.body.appendChild(s) }) }
function loadCss(href){ if($(`link[href="${href}"]`)) return; const l=document.createElement('link'); l.rel='stylesheet'; l.href=href; document.head.appendChild(l) }
/* 새 버전 알림 — 3분마다(그리고 탭으로 돌아올 때) index.html을 다시 받아 hw-core.js?v= 버전이 바뀌었으면 새로고침 안내를 띄움 */
function updWatch(){
  if(window.__hwUpd) return; window.__hwUpd=true;
  let busy=false, later=0, shownV=null;
  const show=v=>{
    let el=document.getElementById('hwUpd');
    if(!el){ el=document.createElement('div'); el.id='hwUpd'; el.className='hw-upd'; el.setAttribute('role','alertdialog'); el.setAttribute('aria-labelledby','hwUpdT'); document.body.appendChild(el) }
    const fight=document.body.dataset.screen==='battle';
    el.innerHTML=`<div class="hw-upd-card"><small class="mono">UPDATE</small><b id="hwUpdT">새 버전이 나왔어요</b><p>새로고침하면 최신 내용이 적용돼요.${fight?' 전투 중이라면 끝난 뒤에 눌러 주세요.':''} 진행 상황은 저장돼요.</p>
      <div class="hw-upd-acts"><button class="btn ghost" data-updlater>나중에</button><button class="btn solid" data-updgo>지금 새로고침</button></div></div>`;
    el.hidden=false; shownV=v; try{ window.SFX&&window.SFX('msg') }catch(e){}
  };
  const chk=async()=>{
    if(busy||document.hidden||Date.now()<later) return; busy=true;
    try{ const r=await fetch('index.html?_='+Date.now(),{cache:'no-store'}); if(r.ok){ const m=(await r.text()).match(/hw-core\.js\?v=(\w+)/); if(m&&m[1]!==HW_VER&&m[1]!==shownV) show(m[1]) } }catch(e){}
    busy=false;
  };
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-updlater]')){ const el=document.getElementById('hwUpd'); if(el) el.hidden=true; later=Date.now()+10*60000; shownV=null; return }
    if(e.target.closest('[data-updgo]')){ try{ HW.savePlayer&&HW.savePlayer() }catch(x){} const v=shownV||Date.now(); setTimeout(()=>{ location.replace(location.pathname+'?r='+v+location.hash) },500) }
  });
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) chk() });
  setInterval(chk,180000); setTimeout(chk,60000);
  window.HW_UPD={check:chk,show};
}
/* 테마(기본 · 다크 · 크리스마스) — 화면이 그려지기 전에 바로 적용 (설정은 이 브라우저에 저장, 세부 동작은 js/theme.js) */
(function(){
  let c='base';
  try{ const st=JSON.parse(localStorage.getItem('hw_theme_v1')||'{}'), t=st.theme||'auto';
    const k=new Date(Date.now()+9*3600e3), m=k.getUTCMonth()+1, d=k.getUTCDate();
    c=t!=='auto'?t:m===12?'xmas':(m===1&&d<=17)?'ny':(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'base') }catch(e){}
  document.documentElement.classList.toggle('th-xmas',c==='xmas');
  document.documentElement.classList.toggle('th-dark',c==='dark');
  document.documentElement.classList.toggle('th-soft',c==='soft');
  document.documentElement.classList.toggle('th-ny',c==='ny');
  loadCss('css/theme.css?v='+HW_VER);
  if(c==='ny') loadCss('css/theme-ny.css?v='+HW_VER);     /* 신년 테마는 쓸 때만 불러옴 */
  loadScript('js/theme.js').catch(e=>console.warn('[HW] 테마 스크립트 로드 실패',e));
})();

/* =====================================================
   계정 — Supabase 모드: 이메일 가입 + 개인 접속코드
   (로그인 · 가입 · 메일 인증 · 비밀번호 찾기/재설정 · 코드 등록 · 계정 설정)
===================================================== */
const ERR={'Invalid login credentials':'이메일 또는 비밀번호가 올바르지 않습니다.','Email not confirmed':'메일 인증이 아직 안 됐어요. 메일함에서 인증 링크를 눌러 주세요.','User already registered':'이미 가입된 이메일입니다. 로그인해 주세요.'};
function krErr(e){
  const m=(e&&(e.message||e.error_description))||String(e);
  if(ERR[m]) return ERR[m];
  if(/rate limit|security purposes|too many/i.test(m)) return '요청이 너무 잦아요. 잠시 후 다시 시도해 주세요. (메일 발송 한도에 걸렸을 수 있어요)';
  if(/email.*(invalid|format)|invalid.*email/i.test(m)) return '이메일 형식이 올바르지 않습니다.';
  if(/password/i.test(m)) return '비밀번호 조건이 맞지 않습니다. 8자 이상으로, 문자와 숫자를 섞어 주세요.';
  if(/signups? not allowed|signup.*disabled/i.test(m)) return '지금은 가입을 받지 않습니다. (관리자: Supabase에서 Email 가입을 켜 주세요)';
  return m;
}
const CODE_MSG={invalid:'접속코드가 올바르지 않습니다. 다시 확인해 주세요.',revoked:'사용이 중지된 접속코드입니다. 운영자에게 문의해 주세요.',expired:'사용 기간이 지난 접속코드입니다. 운영자에게 문의해 주세요.',used:'이미 다른 계정에 등록된 접속코드입니다.',full:'이 접속코드는 정원이 모두 찼어요. 운영자에게 문의해 주세요.',login:'로그인이 필요합니다.'};
const fmtCode=v=>{ const c=String(v||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12); return c.length>4?c.slice(0,4)+'-'+c.slice(4):c };
HW.fmtCode=fmtCode;
const siteUrl=()=>location.origin+location.pathname;
async function rpc(name,args){ const {data,error}=await timeout(HW.sb.rpc(name,args),10000,'서버 응답이 늦어요. 다시 시도해 주세요.'); if(error) throw error; return data }
async function access(){
  if(!HW.sb) return null;
  try{ return await rpc('hw_access') }
  catch(e){ console.warn('[HW] 입장 상태 확인 실패 (setup.sql 최신 버전을 실행했는지 확인)',e); HW.accessError=e.message||String(e); return null }
}
HW.nick=()=>{ const m=HW.user&&HW.user.user_metadata; if(m&&m.nick) return m.nick; if(window.HW_API&&window.HW_API.name&&window.HW_API.name!=='하루') return window.HW_API.name;
  let g=''; try{ g=sessionStorage.getItem('hw-guest-nick')||'' }catch(e){} if(!g){ g='손님#'+String(Math.floor(1000+Math.random()*9000)); try{ sessionStorage.setItem('hw-guest-nick',g) }catch(e){} } return g };
const touch=nick=>{ if(HW.sb&&HW.user&&!HW.isAdmin) return rpc('hw_touch',{p_nick:nick||null}).catch(()=>{}) };
function hwConfirm(msg,ok='확인'){ return new Promise(res=>{ const el=document.createElement('div'); el.className='hw-modal'; el.innerHTML=`<div class="hw-modal-card" role="alertdialog"><p class="hw-note" style="font-size:14px;color:var(--ink)">${esc(msg).replace(/\n/g,'<br>')}</p><div class="hw-modal-acts"><button class="btn ghost" data-v="0">취소</button><button class="btn solid" data-v="1">${esc(ok)}</button></div></div>`; document.body.appendChild(el); el.onclick=e=>{ const b=e.target.closest('[data-v]'); if(b||e.target===el){ el.remove(); res(!!(b&&b.dataset.v==='1')) } } }) }

/* ---------- 입장 화면 (로그인 · 가입 · 코드 등록 …) ---------- */
function showAuth(mode='login',opt={}){
  const dismiss=!!opt.dismiss;
  if(!dismiss){ HW.gated=true; try{ BG.el.pause(); PA.el.pause() }catch(e){} }
  let el=$('#hwGate'); if(!el){ el=document.createElement('div'); el.id='hwGate'; el.className='hw-gate'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','hwGateH'); document.body.appendChild(el) }
  el.classList.toggle('dismiss',dismiss);
  const u=HW.user, m=u&&u.user_metadata||{};
  const tabs=(mode==='login'||mode==='signup')?`<div class="hw-gate-tabs" role="tablist"><button type="button" role="tab" aria-selected="${mode==='login'}" data-auth="login">로그인</button><button type="button" role="tab" aria-selected="${mode==='signup'}" data-auth="signup">가입하기</button></div>`:'';
  const note=opt.note?`<p class="hw-gate-note" role="status">${esc(opt.note)}</p>`:'';
  const codeIn=(lab='접속코드')=>`<label class="hw-f">${lab}<input name="code" class="hw-code-in" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX" maxlength="14" required></label>`;
  let body='';
  if(mode==='login') body=`<small class="mono">SIGN IN</small><h1 class="serif" id="hwGateH">다시 오신 걸 환영해요</h1>${note}
    <label class="hw-f">이메일<input name="email" type="email" autocomplete="username" required></label>
    <label class="hw-f">비밀번호<input name="pw" type="password" autocomplete="current-password" required></label>
    <p class="hw-err" role="alert"></p><button class="btn solid hw-gate-go">로그인 →</button>
    <div class="hw-gate-links"><button type="button" data-auth="reset">비밀번호를 잊었어요</button><button type="button" data-auth="signup">접속코드가 있어요 · 가입하기</button></div>`;
  if(mode==='signup') body=`<small class="mono">SIGN UP</small><h1 class="serif" id="hwGateH">접속코드로 가입하기</h1>${note}
    <p class="hw-note">운영자에게 받은 접속코드가 있어야 가입할 수 있어요. 코드는 가입한 계정에 연결되며, 다른 기기에서는 로그인만 하면 됩니다.</p>
    ${codeIn()}
    <label class="hw-f">닉네임<input name="nick" maxlength="16" required autocomplete="nickname" placeholder="2~16자"></label>
    <label class="hw-f">이메일<input name="email" type="email" autocomplete="email" required></label>
    <div class="hw-f2"><label class="hw-f">비밀번호<input name="pw" type="password" autocomplete="new-password" minlength="8" required placeholder="8자 이상"></label>
    <label class="hw-f">비밀번호 확인<input name="pw2" type="password" autocomplete="new-password" required></label></div>
    <p class="hw-err" role="alert"></p><button class="btn solid hw-gate-go">가입하기 →</button>`;
  if(mode==='sent') body=`<small class="mono">CHECK YOUR MAIL</small><h1 class="serif" id="hwGateH">메일함을 확인해 주세요</h1>
    <p class="hw-note"><b>${esc(opt.email||'')}</b> 으로 인증 메일을 보냈어요. 메일의 링크를 누르면 가입이 끝나고 바로 입장합니다. 메일이 안 보이면 스팸함도 확인해 주세요.</p>
    <p class="hw-err" role="alert"></p><button type="button" class="btn hw-gate-go" data-resend="${esc(opt.email||'')}">인증 메일 다시 보내기</button>
    <div class="hw-gate-links"><button type="button" data-auth="login">로그인 화면으로</button></div>`;
  if(mode==='reset') body=`<small class="mono">RESET PASSWORD</small><h1 class="serif" id="hwGateH">비밀번호 찾기</h1>${note}
    <p class="hw-note">가입한 이메일을 입력하면 비밀번호를 다시 정할 수 있는 링크를 보내 드려요.</p>
    <label class="hw-f">이메일<input name="email" type="email" autocomplete="email" required></label>
    <p class="hw-err" role="alert"></p><button class="btn solid hw-gate-go">재설정 메일 보내기</button>
    <div class="hw-gate-links"><button type="button" data-auth="login">로그인 화면으로</button></div>`;
  if(mode==='recovery') body=`<small class="mono">NEW PASSWORD</small><h1 class="serif" id="hwGateH">새 비밀번호 정하기</h1>
    <div class="hw-f2"><label class="hw-f">새 비밀번호<input name="pw" type="password" autocomplete="new-password" minlength="8" required placeholder="8자 이상"></label>
    <label class="hw-f">비밀번호 확인<input name="pw2" type="password" autocomplete="new-password" required></label></div>
    <p class="hw-err" role="alert"></p><button class="btn solid hw-gate-go">비밀번호 바꾸기</button>`;
  if(mode==='code') body=`<small class="mono">ACCESS CODE</small><h1 class="serif" id="hwGateH">${esc(m.nick||'')}${m.nick?'님, ':''}접속코드를 입력해 주세요</h1>${note}
    <p class="hw-note">이 계정(${esc(u&&u.email||'')})에 아직 사용할 수 있는 접속코드가 없어요. 운영자에게 받은 코드를 등록하면 입장할 수 있습니다.</p>
    ${codeIn('접속코드')}<p class="hw-err" role="alert"></p><button class="btn solid hw-gate-go">등록하고 입장하기 →</button>
    <div class="hw-gate-links"><button type="button" data-logout>다른 계정으로 로그인</button></div>`;
  el.innerHTML=`<div class="hw-gate-card">${dismiss?'<button type="button" class="icon-btn hw-gate-x" data-gatex aria-label="닫기">✕</button>':''}
    <div class="hw-gate-art" aria-hidden="true"><small class="mono">HELLO WORLD · ONLINE</small><b>Hello,<br>World</b></div>
    <form class="hw-gate-form" autocomplete="on" novalidate>${tabs}${body}</form></div>`;
  el.hidden=false; if(!dismiss) document.body.classList.add('hw-gated');
  const f=el.querySelector('form'), err=el.querySelector('.hw-err'), go=f.querySelector('.hw-gate-go');
  const ci=f.querySelector('.hw-code-in'); if(ci){ if(opt.code) ci.value=fmtCode(opt.code); ci.addEventListener('input',()=>{ const end=ci.selectionStart===ci.value.length; ci.value=fmtCode(ci.value); if(end) ci.selectionStart=ci.selectionEnd=ci.value.length }) }
  el.onclick=async e=>{
    const a=e.target.closest('[data-auth]'); if(a){ showAuth(a.dataset.auth,{dismiss}); return }
    if(e.target.closest('[data-gatex]')){ el.hidden=true; return }
    if(e.target.closest('[data-logout]')){ HW.logout(); return }
    const rs=e.target.closest('[data-resend]'); if(rs){ rs.disabled=true; try{ const {error}=await HW.sb.auth.resend({type:'signup',email:rs.dataset.resend,options:{emailRedirectTo:siteUrl()}}); if(error) throw error; err.style.color='var(--blue)'; err.textContent='다시 보냈어요.' }catch(x){ err.style.color=''; err.textContent=krErr(x) } finally{ setTimeout(()=>rs.disabled=false,4000) } }
  };
  const busyBtn=(on,txt)=>{ if(!go) return; go.disabled=on; if(txt) go.textContent=txt };
  f.onsubmit=async ev=>{ ev.preventDefault(); err.textContent=''; const label=go.textContent;
    const v=k=>(f[k]&&f[k].value||'').trim();
    try{
      busyBtn(true,'확인 중…');
      if(mode==='login'){
        if(!v('email')||!f.pw.value) throw new Error('이메일과 비밀번호를 입력해 주세요.');
        const {error}=await HW.sb.auth.signInWithPassword({email:v('email'),password:f.pw.value}); if(error) throw error;
        busyBtn(true,'입장합니다…'); location.reload(); return;
      }
      if(mode==='signup'){
        const code=v('code').replace(/[^A-Z0-9]/gi,''), nick=v('nick');
        if(code.length<4) throw new Error('접속코드를 입력해 주세요.');
        if(nick.length<2) throw new Error('닉네임은 2자 이상이어야 합니다.');
        if(!/^\S+@\S+\.\S+$/.test(v('email'))) throw new Error('이메일 형식이 올바르지 않습니다.');
        if(f.pw.value.length<8) throw new Error('비밀번호는 8자 이상이어야 합니다.');
        if(f.pw.value!==f.pw2.value) throw new Error('비밀번호 확인이 일치하지 않습니다.');
        const chk=await rpc('hw_check_code',{p_code:code}); if(!chk||!chk.ok) throw new Error(CODE_MSG[chk&&chk.reason]||'접속코드를 확인할 수 없습니다.');
        const {data,error}=await HW.sb.auth.signUp({email:v('email'),password:f.pw.value,options:{emailRedirectTo:siteUrl(),data:{nick,pending_code:code}}});
        if(error) throw error;
        if(data.session){ HW.user=data.user; const r=await rpc('hw_redeem',{p_code:code});
          if(!r||!r.ok){ showAuth('code',{note:CODE_MSG[r&&r.reason]}); return }
          await HW.sb.auth.updateUser({data:{pending_code:null}}).catch(()=>{}); await touch(nick); busyBtn(true,'입장합니다…'); location.reload(); return }
        if(data.user&&Array.isArray(data.user.identities)&&!data.user.identities.length) throw new Error('이미 가입된 이메일입니다. 로그인해 주세요.');
        showAuth('sent',{email:v('email'),dismiss}); return;
      }
      if(mode==='reset'){
        if(!v('email')) throw new Error('이메일을 입력해 주세요.');
        const {error}=await HW.sb.auth.resetPasswordForEmail(v('email'),{redirectTo:siteUrl()}); if(error) throw error;
        showAuth('login',{note:'비밀번호 재설정 메일을 보냈어요. 메일의 링크를 눌러 새 비밀번호를 정해 주세요.',dismiss}); return;
      }
      if(mode==='recovery'){
        if(f.pw.value.length<8) throw new Error('비밀번호는 8자 이상이어야 합니다.');
        if(f.pw.value!==f.pw2.value) throw new Error('비밀번호 확인이 일치하지 않습니다.');
        const {error}=await HW.sb.auth.updateUser({password:f.pw.value}); if(error) throw error;
        HW.recovery=false; history.replaceState(null,'',siteUrl()); busyBtn(true,'바꿨어요 · 입장합니다…'); setTimeout(()=>location.reload(),500); return;
      }
      if(mode==='code'){
        const code=v('code').replace(/[^A-Z0-9]/gi,''); if(code.length<4) throw new Error('접속코드를 입력해 주세요.');
        const r=await rpc('hw_redeem',{p_code:code}); if(!r||!r.ok) throw new Error(CODE_MSG[r&&r.reason]||'등록할 수 없습니다.');
        await HW.sb.auth.updateUser({data:{pending_code:null}}).catch(()=>{}); await touch(); busyBtn(true,'입장합니다…'); el.classList.add('ok'); location.reload(); return;
      }
    }catch(x){ err.style.color=''; err.textContent=krErr(x); busyBtn(false,label) }
  };
  setTimeout(()=>{ const i=f.querySelector('input'); i&&i.focus() },50);
}
HW.showAuth=showAuth;

/* ---------- 게임 설정 › 계정 탭 ---------- */
window.HW_accountHTML=()=>{
  const API=window.HW_API, u=HW.user, m=u&&u.user_metadata||{};
  const nameRow=`<div class="row"><label for="accName">닉네임</label><div class="hw-acc-line"><input id="accName" maxlength="12" value="${esc(API?API.name:'')}" placeholder="1~12자"><button class="btn sm" data-acc="name">변경</button></div><span></span></div>
    <p class="hw-note" style="margin:0">스토리 주인공 자리, 피드·광장·파티·채팅 등 모든 곳에 이 닉네임이 쓰입니다. 캐릭터 화면에서도 바꿀 수 있어요.</p>
    <div class="row"><label>튜토리얼</label><div class="hw-acc-line"><button class="btn sm" data-hwtut>튜토리얼 다시 보기</button></div><span></span></div>`;
  const err=`<p class="hw-err" id="accErr" role="alert"></p>`;
  if(!HW.sb) return `<div class="hw-acc">${nameRow}${err}</div>`;
  if(!u) return `<div class="hw-acc">${nameRow}${err}<p class="hw-note">로그인하지 않은 상태(손님)입니다. 진행 상황은 이 브라우저에만 저장돼요.</p><div class="hw-acc-acts"><button class="btn solid" data-acc="login">로그인 · 가입하기</button></div></div>`;
  return `<div class="hw-acc">${nameRow}
    <div class="row"><label>이메일</label><b class="hw-acc-v">${esc(u.email||'')}</b><span></span></div>
    <div class="row"><label>계정 종류</label><b class="hw-acc-v">${HW.isAdmin?'관리자':HW.member?'접속코드 등록됨':'일반'}</b><span></span></div>
    <div class="row"><label for="accPw">새 비밀번호</label><div class="hw-acc-line"><input id="accPw" type="password" minlength="8" autocomplete="new-password" placeholder="8자 이상"><button class="btn sm" data-acc="pw">변경</button></div><span></span></div>
    ${err}
    <div class="hw-acc-acts"><button class="btn solid" data-acc="logout">로그아웃</button>${HW.isAdmin?'':`<button class="btn ghost" data-acc="delete">회원 탈퇴</button>`}</div></div>`;
};
/* 닉네임 바꾸기 — 설정(계정 탭)과 캐릭터 화면이 함께 사용. 게임 속 주인공 이름·계정 닉네임·피드/광장 프로필이 모두 이 값 */
async function renameTo(raw){
  const v=String(raw||'').replace(/\s+/g,' ').trim();
  if(!v) throw new Error('닉네임을 입력해 주세요.');
  if(v.length>12) throw new Error('닉네임은 12자까지 쓸 수 있어요.');
  window.HW_API.setName(v); window.HW_ev&&window.HW_ev('rename',1); savePlayer();
  if(HW.sb&&HW.user){ const {data,error}=await HW.sb.auth.updateUser({data:{nick:v}}); if(error) throw error; HW.user=data.user; await touch(v); presenceTrack(true) }
  window.HW_publishProfile&&window.HW_publishProfile();
  const ci=$('#chNickIn'); if(ci) ci.value=v;
  return v;
}
HW.renameTo=renameTo;
document.addEventListener('submit',async e=>{
  const f=e.target; if(!f.matches||!f.matches('[data-hwnick]')) return; e.preventDefault();
  const msg=$('#chNickMsg'), btn=f.querySelector('button'); btn.disabled=true;
  try{ const v=await renameTo(f.querySelector('input').value); if(msg){ msg.className='hw-nick-msg ok'; msg.textContent=`닉네임을 「${v}」(으)로 바꿨어요.` } }
  catch(x){ if(msg){ msg.className='hw-nick-msg err'; msg.textContent=krErr(x) } }
  finally{ btn.disabled=false }
});
if(HW.on) HW.on('screen',id=>{ if(id==='char'){ const ci=$('#chNickIn'); if(ci&&window.HW_API) ci.value=window.HW_API.name||''; const m=$('#chNickMsg'); if(m) m.textContent='' } });
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-acc]'); if(!b) return;
  const k=b.dataset.acc, err=$('#accErr'), say=(t,ok)=>{ if(err){ err.style.color=ok?'var(--blue)':''; err.textContent=t } };
  try{
    if(k==='login'){ showAuth('login',{dismiss:true}); return }
    if(k==='logout'){ HW.logout(); return }
    if(k==='name'){ const v=await renameTo($('#accName').value); if(window.HW_API) window.HW_API.open('settings'); setTimeout(()=>{ const e2=$('#accErr'); if(e2){ e2.style.color='var(--blue)'; e2.textContent=`닉네임을 「${v}」(으)로 바꿨어요.` } },30); return }
    if(k==='pw'){ const v=$('#accPw').value; if(v.length<8) return say('비밀번호는 8자 이상이어야 합니다.');
      const {error}=await HW.sb.auth.updateUser({password:v}); if(error) throw error; $('#accPw').value=''; say('비밀번호를 바꿨어요.',true); return }
    if(k==='delete'){ if(!await hwConfirm('정말 탈퇴할까요?\n계정과 등록된 접속코드 연결이 삭제되며 되돌릴 수 없습니다.','탈퇴하기')) return;
      await rpc('hw_delete_me'); await HW.sb.auth.signOut().catch(()=>{}); location.reload(); return }
  }catch(x){ say(krErr(x)) }
});

/* ---------- 관리자 로그인 ---------- */
function loginDialog(){
  if(HW.isAdmin){ HW.emit('openPanel'); return }
  if(ONLINE){ if(HW.sb) showAuth('login',{dismiss:!HW.gated,note:'관리자도 같은 로그인 화면을 씁니다. hw_admins에 등록된 계정이면 관리자로 들어갑니다.'}); return }
  /* 로컬 모드: config.js의 비밀번호 */
  let el=$('#hwLogin');
  if(!el){ el=document.createElement('div'); el.id='hwLogin'; el.className='hw-modal'; document.body.appendChild(el) }
  el.innerHTML=`<form class="hw-modal-card" autocomplete="on"><small class="mono">ADMIN · LOCAL MODE</small><h2 class="serif">관리자 로그인</h2>
    <p class="hw-note">로컬 모드입니다. config.js의 <b>localAdminPassword</b>로 들어갑니다. 수정 내용은 이 브라우저에만 저장되며, content.json으로 내보내 GitHub에 올리면 모두에게 반영됩니다.</p>
    <label>비밀번호<input name="pw" type="password" required autocomplete="current-password"></label>
    <p class="hw-err" role="alert"></p>
    <div class="hw-modal-acts"><button type="button" class="btn ghost" data-x>취소</button><button class="btn solid">로그인</button></div></form>`;
  el.hidden=false;
  const f=el.querySelector('form'), err=el.querySelector('.hw-err');
  el.querySelector('[data-x]').onclick=()=>{ el.hidden=true };
  f.onsubmit=async ev=>{ ev.preventDefault(); err.textContent='';
    if(f.pw.value!==CFG.localAdminPassword){ err.textContent='비밀번호가 올바르지 않습니다'; return }
    sessionStorage.setItem('hw-local-admin','1'); HW.localAdmin=true; el.hidden=true;
    if(!window.HW_API){ location.reload(); return } await becomeAdmin() };
  setTimeout(()=>f.querySelector('input').focus(),30);
}
HW.loginDialog=loginDialog;
async function checkAdmin(){
  if(!HW.sb||!HW.user) return false;
  try{ const {data,error}=await HW.sb.from('hw_admins').select('user_id').eq('user_id',HW.user.id).maybeSingle(); if(error) throw error; return !!data }
  catch(e){ console.warn('[HW] 관리자 확인 실패',e); return false }
}
async function becomeAdmin(){
  HW.isAdmin=true; document.body.classList.add('hw-admin');
  maintCheck();   /* 점검 중이어도 관리자는 들어올 수 있게 */
  if(ONLINE&&HW.sb&&!HW.localAdmin){ /* 관리자로 로그인하면 최신 콘텐츠를 다시 받아 덮어쓰기 충돌 방지 */
    try{ const {data}=await HW.sb.from('hw_content').select('data').eq('id','main').maybeSingle(); if(data&&data.data){ HW.content=normalize(data.data); HW.apply(); maintCheck() } }catch(e){}
    presenceTrack(true);
  }
  loadCss('css/admin.css');
  if(!window.HW_ADMIN_LOADED) await loadScript('js/admin.js');
  HW.emit('admin');
}
HW.logout=async function(){
  sessionStorage.removeItem('hw-local-admin');
  if(HW.sb&&!HW.localAdmin){ try{ await HW.sb.auth.signOut() }catch(e){} }
  history.replaceState(null,'',location.pathname+(location.hash&&!/access_token|type=/.test(location.hash)?location.hash:''));
  location.reload();
};
/* 로그인 창 열기: 주소 끝에 ?admin  ·  Ctrl+Shift+A  ·  좌상단 HW 로고 5번 연속 클릭 */
document.addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='A'||e.key==='a'||e.code==='KeyA')){ e.preventDefault(); loginDialog() } });
let logoTaps=[];
document.addEventListener('click',e=>{ if(!e.target.closest('.hdr .mark')) return; const t=Date.now(); logoTaps=logoTaps.filter(x=>t-x<2500); logoTaps.push(t); if(logoTaps.length>=5){ logoTaps=[]; loginDialog() } },true);

/* =====================================================
   온라인: 접속자(Presence) · 추방/차단 · 입장 자격 감시
===================================================== */
async function checkBan(){
  if(!HW.sb||!HW.user||HW.isAdmin) return false;
  try{
    const {data}=await HW.sb.from('hw_bans').select('reason,until').eq('user_id',HW.user.id).maybeSingle();
    if(data&&(!data.until||new Date(data.until)>new Date())){ showBan(data); return true }
  }catch(e){}
  return false;
}
function showBan(b){
  let el=$('#hwBan'); if(!el){ el=document.createElement('div'); el.id='hwBan'; el.className='hw-ban'; document.body.appendChild(el) }
  const until=b.until?new Date(b.until):null;
  el.innerHTML=`<div class="hw-ban-card"><small class="mono">ACCESS RESTRICTED</small><h2 class="serif">${until?'일시 추방되었습니다':'접속이 차단되었습니다'}</h2>
    <p>${b.reason?esc(b.reason):'운영 정책에 따라 접속이 제한되었습니다.'}</p>${until?`<p class="mono" id="hwBanLeft"></p><button class="btn solid" id="hwBanRetry" disabled>다시 접속</button>`:''}<button class="btn ghost hw-ban-out" data-banout>로그아웃</button></div>`;
  el.hidden=false; document.body.classList.add('hw-banned');
  el.querySelector('[data-banout]').onclick=()=>HW.logout();
  try{ BG.el.pause(); PA.el.pause(); window.HW_API&&window.HW_API.go('title') }catch(e){}
  if(HW.presCh){ try{ HW.presCh.untrack() }catch(e){} }
  if(until){ const tick=()=>{ const left=until-new Date(), L=$('#hwBanLeft'), B=$('#hwBanRetry'); if(!L) return; if(left<=0){ L.textContent='제한 시간이 끝났습니다.'; B.disabled=false; clearInterval(t) } else L.textContent=`남은 시간 ${Math.floor(left/60000)}분 ${Math.floor(left/1000)%60}초` };
    const t=setInterval(tick,1000); tick(); el.querySelector('#hwBanRetry').onclick=()=>location.reload() }
}
/* 접속 표시(Presence) 갱신: Supabase가 짧은 시간에 너무 자주 바꾸면 연결을 막아서(ClientPresenceRateLimitReached) 실시간 기능 전체가 끊김
   → 최소 12초 간격으로만 보내고, 내용이 같으면 보내지 않음 */
/* 입력칸이 있는 화면을 다시 그릴 때: 글을 쓰는 중이면(한글 조합 포함) 손을 뗄 때까지 미루고, 그 밖엔 적던 내용을 옮겨 담음 */
HW.paint=(el,html)=>{
  if(!el) return;
  const typing=()=>{ const a=document.activeElement; return !!a&&el.contains(a)&&!el.hidden&&a.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=button])') };
  if(typing()){
    const first=!el._paint; el._paint=html;
    if(first){ const later=()=>setTimeout(()=>{ if(typing()) return; el.removeEventListener('focusout',later); const h=el._paint; el._paint=null; if(h&&el.isConnected) HW.paint(el,h) },350); el.addEventListener('focusout',later) }
    return;
  }
  el._paint=null;
  const key=i=>{ const f=i.form; return (f?JSON.stringify({...f.dataset}):'')+'|'+(i.name||i.id)+'|'+(i.type==='checkbox'?i.value:'') };
  const keep={}; el.querySelectorAll('input,textarea').forEach(i=>{ if(!(i.name||i.id||i.type==='checkbox')) return; if(i.type==='checkbox'){ if(i.checked!==i.defaultChecked) keep[key(i)]=i.checked } else if(i.value!==i.defaultValue) keep[key(i)]=i.value });
  el.innerHTML=typeof html==='function'?html():html;
  if(Object.keys(keep).length) el.querySelectorAll('input,textarea').forEach(i=>{ const k=key(i); if(k in keep){ if(i.type==='checkbox') i.checked=keep[k]; else i.value=keep[k] } });
};
let presT=null, presAt=0, presLast='';
function presenceTrack(now){
  if(!HW.presCh) return;
  clearTimeout(presT);
  const fire=()=>{ const st={nick:HW.isAdmin?'관리자':HW.nick(),screen:document.body.dataset.screen||'',admin:!!HW.isAdmin,guest:!HW.user}; const k=JSON.stringify(st);
    if(k===presLast&&!now) return; presLast=k; presAt=Date.now(); HW.presCh.track({...st,at:new Date().toISOString()}).catch(()=>{}) };
  const wait=Math.max(now?0:1500,12000-(Date.now()-presAt));
  presT=setTimeout(fire,wait);
}
/* 실제 접속자 수 (Supabase Presence) · 로컬 모드는 나 혼자 */
HW.onlineN=()=>HW.sb&&HW.presence?Math.max(1,Object.keys(HW.presence).length):1;
HW.isOnline=uid=>!!(uid&&HW.presence&&HW.presence[uid]);
function onlineCount(){
  const n=HW.onlineN().toLocaleString('ko-KR');
  $$('.hdr .online').forEach(el=>{ el.textContent=`접속 ${n}` });
  $$('[data-onlinen]').forEach(el=>{ el.textContent=n });
}
HW.onlineCount=onlineCount;
HW.on('screen',()=>setTimeout(onlineCount,0));
function guestKey(){ let k=''; try{ k=sessionStorage.getItem('hw-guest-key')||'' }catch(e){} if(!k){ k='guest-'+uid('g'); try{ sessionStorage.setItem('hw-guest-key',k) }catch(e){} } return k }
async function startOnline(){
  if(!HW.sb) return;
  const u=HW.user;
  /* 실시간: 콘텐츠 변경 → 모든 접속자 화면 자동 갱신 · 내 계정 차단 → 즉시 추방 */
  try{
    let ch=HW.sb.channel('hw-db').on('postgres_changes',{event:'*',schema:'public',table:'hw_content',filter:'id=eq.main'},p=>{
      const d=p.new&&p.new.data; if(!d) return;
      if(HW.isAdmin&&d._rev&&d._rev===HW.lastRev) return;   /* 내가 저장한 변경 */
      HW.content=normalize(d); HW.apply(); HW.emit('remote'); maintCheck();
    });
    if(u&&!HW.isAdmin) ch=ch.on('postgres_changes',{event:'*',schema:'public',table:'hw_bans',filter:`user_id=eq.${u.id}`},()=>checkBan());
    ch.subscribe();
  }catch(e){ console.warn('[HW] 실시간 구독 실패',e) }
  /* 접속자 */
  try{
    const pc=HW.sb.channel('hw-presence',{config:{presence:{key:u?u.id:guestKey()}}});
    HW.presCh=pc;
    pc.on('presence',{event:'sync'},()=>{ HW.presence=pc.presenceState(); onlineCount(); HW.emit('presence',HW.presence) })
      .subscribe(s=>{ if(s==='SUBSCRIBED') presenceTrack(true) });
  }catch(e){ console.warn('[HW] Presence 실패',e) }
  if(u) setInterval(()=>touch(),5*60*1000);
}
/* 입장 후에도 주기적으로 확인 — 코드 회수·만료 시 입장 화면으로 */
function watchAccess(){
  if(!HW.gateOn||HW.isAdmin) return;
  const check=async()=>{ if(HW.isAdmin||HW.gated) return; const a=await access(); if(a&&a.gate&&!a.member&&!a.admin){
    if(HW.presCh){ try{ HW.presCh.untrack() }catch(e){} }
    try{ window.HW_API&&window.HW_API.go('title') }catch(e){}
    if(HW.user) showAuth('code',{note:'접속코드가 해제되었거나 만료되었습니다. 새 코드를 등록해 주세요.'}); else showAuth('login',{note:'이제 로그인해야 입장할 수 있어요.'}) } };
  setInterval(()=>{ if(!document.hidden) check() },300000);
  document.addEventListener('visibilitychange',()=>{ if(!document.hidden) check() });
}

/* =====================================================
   플레이어 진행 저장 — 로그인한 계정은 Supabase(hw_saves), 손님·로컬 모드는 이 브라우저
   처음 오는 사람은 관리자가 정한 시작값(글라디·아이템·가구·집)으로 빈 상태에서 시작
===================================================== */
const SAVE={ready:false,last:'',busy:false,disabled:false};
const localSaveKey=()=>HW.sb?'hw-save-guest':'hw-save-local';
async function loadPlayer(){
  const API=window.HW_API; if(!API||!API.setState) return;
  let data=null;
  if(HW.sb&&HW.user){
    try{ const {data:r,error}=await timeout(HW.sb.from('hw_saves').select('data').eq('user_id',HW.user.id).maybeSingle(),8000,'저장 데이터 응답 지연'); if(error) throw error; data=r&&r.data }
    catch(e){ console.warn('[HW] 진행 불러오기 실패 — 덮어쓰지 않도록 이번 접속은 저장을 멈춥니다',e); SAVE.disabled=true; HW.saveError=e.message||String(e);
      setTimeout(()=>window.HW_API&&window.HW_API.toast('진행 상황을 불러오지 못했어요. 새로고침해 주세요 (이번 접속은 저장되지 않습니다)'),800) }
  }else{ try{ data=JSON.parse(localStorage.getItem(localSaveKey())||'null') }catch(e){} }
  const fresh=!data;
  if(fresh){ data=API.freshState(C().start||{}); const n=HW.user&&HW.user.user_metadata&&HW.user.user_metadata.nick; if(n) data.name=n }
  else if(!data.name||data.name==='하루'){ const n=HW.user&&HW.user.user_metadata&&HW.user.user_metadata.nick; if(n) data.name=n }
  API.setState(data);
  SAVE.ready=true; SAVE.last='';
  if(fresh&&!SAVE.disabled) savePlayer();
  HW.emit('playerLoaded',fresh);
}
async function savePlayer(){
  const API=window.HW_API;
  if(!SAVE.ready||SAVE.disabled||SAVE.busy||!API||HW.gated||document.body.classList.contains('hw-banned')) return;
  let st; try{ st=API.getState() }catch(e){ return }
  const j=JSON.stringify(st); if(j===SAVE.last) return;
  if(HW.sb&&HW.user){
    SAVE.busy=true;
    try{ const {error}=await HW.sb.from('hw_saves').upsert({user_id:HW.user.id,data:st,updated_at:new Date().toISOString()}); if(error) throw error; SAVE.last=j }
    catch(e){ console.warn('[HW] 진행 저장 실패',e) } finally{ SAVE.busy=false }
  }else{ try{ localStorage.setItem(localSaveKey(),j); SAVE.last=j }catch(e){} }
}
HW.savePlayer=savePlayer;
/* 자동 저장: 45초마다 (바뀐 게 있을 때만) · 창을 내리거나 닫을 때 · 중요한 행동 직후는 각 기능에서 바로 저장 */
setInterval(()=>{ if(!document.hidden) savePlayer() },45000);
document.addEventListener('visibilitychange',()=>{ if(document.hidden) savePlayer() });
addEventListener('pagehide',()=>savePlayer());

/* =====================================================
   BOOT
===================================================== */
const observer=new MutationObserver(muts=>{
  if(TX.map.size||txActive){ for(const m of muts){
    if(m.type==='characterData') txNode(m.target);
    else if(m.type==='childList') m.addedNodes.forEach(txWalk);
    else if(m.type==='attributes') txAttrs(m.target);
  } }
  scheduleImgs();
});
async function boot(){
  const bootEl=$('#hwBoot');
  const dropBoot=()=>{ if(bootEl){ bootEl.classList.add('done'); setTimeout(()=>bootEl.remove(),400) } };
  try{
    await initSupabase();
    let wantAdmin=false;
    if(HW.sb){
      const {data:{session}}=await HW.sb.auth.getSession();          /* 메일 인증·비밀번호 재설정 링크도 여기서 처리됨 */
      if(session&&session.user&&session.user.is_anonymous){ await HW.sb.auth.signOut().catch(()=>{}) }  /* 예전 익명 세션 정리 */
      else if(session) HW.user=session.user;
      if(HW.recovery&&HW.user){ showAuth('recovery'); dropBoot(); return }
      wantAdmin=await checkAdmin();
    }else if(ONLINE){
      /* Supabase를 쓰도록 설정했는데 연결이 안 되면 입장 확인을 할 수 없으므로 막아 둠 */
      if(bootEl) bootEl.innerHTML=`<b>HELLO WORLD</b><span class="mono">서버에 연결할 수 없습니다. 잠시 후 새로고침해 주세요.</span>`;
      return;
    }else if(sessionStorage.getItem('hw-local-admin')==='1'){ HW.localAdmin=true; wantAdmin=true }
    /* 추방 확인 → 가입·접속코드 확인 (관리자는 통과) */
    if(HW.sb&&!wantAdmin){
      if(HW.user&&await checkBan()){ bootEl&&bootEl.remove(); return }
      const acc=await access();
      HW.gateOn=!!(acc&&acc.gate); HW.member=!!(acc&&acc.member);
      if(acc&&acc.gate&&!acc.member&&!acc.admin){
        if(HW.user){
          const pc=HW.user.user_metadata&&HW.user.user_metadata.pending_code;     /* 메일 인증 후 첫 로그인: 가입 때 적은 코드 자동 등록 */
          if(pc){ try{ const r=await rpc('hw_redeem',{p_code:pc}); if(r&&r.ok){ await HW.sb.auth.updateUser({data:{pending_code:null}}).catch(()=>{}); await touch(); location.reload(); return }
              showAuth('code',{note:CODE_MSG[r&&r.reason],code:pc}) }catch(e){ showAuth('code',{note:krErr(e)}) } }
          else showAuth('code');
        }else showAuth('login');
        dropBoot(); return;
      }
    }
    HW.content=await loadContent();
    maintCheck();
    window.HW_CONTENT=clone(HW.content);
    await loadScript('js/game.js');
    await loadScript('js/dot.js').catch(e=>console.warn('[HW] 도트 그림 로드 실패',e));
    await loadScript('js/art.js');
    await loadScript('js/bestiary.js').catch(e=>console.warn('[HW] 몬스터 그림 로드 실패',e));
    await loadScript('js/map.js').catch(e=>console.warn('[HW] 지도 스크립트 로드 실패',e));
    await loadScript('js/achievements.js').catch(e=>console.warn('[HW] 업적 스크립트 로드 실패',e));
    await loadScript('js/community.js').catch(e=>console.warn('[HW] 광장 스크립트 로드 실패',e));
    await loadScript('js/sns.js').catch(e=>console.warn('[HW] 피드 스크립트 로드 실패',e));
    await loadScript('js/chat.js').catch(e=>console.warn('[HW] 채팅 스크립트 로드 실패',e));
    await loadScript('js/friends.js').catch(e=>console.warn('[HW] 친구 스크립트 로드 실패',e));
    await loadScript('js/coopnet.js').catch(e=>console.warn('[HW] 협동 전투 연결 스크립트 로드 실패',e));
    await loadScript('js/cooking.js').catch(e=>console.warn('[HW] 요리 미니게임 로드 실패',e));
    await loadScript('js/tteokguk.js').catch(e=>console.warn('[HW] 떡국 미니게임 로드 실패',e));
    await loadScript('js/tradenet.js').catch(e=>console.warn('[HW] 거래 스크립트 로드 실패',e));
    await loadScript('js/yachtnet.js').catch(e=>console.warn('[HW] 요트 스크립트 로드 실패',e));
    await loadScript('js/jewelcraft.js').catch(e=>console.warn('[HW] 세공 미니게임 로드 실패',e));
    await loadScript('js/progress.js').catch(e=>console.warn('[HW] 성장 스크립트 로드 실패',e));
    await loadScript('js/wedding.js').catch(e=>console.warn('[HW] 결혼 스크립트 로드 실패',e));
    await loadScript('js/friendwin.js').catch(e=>console.warn('[HW] 친구 창 스크립트 로드 실패',e));
    await loadScript('js/duo.js').catch(e=>console.warn('[HW] 2인 콘텐츠 스크립트 로드 실패',e));
    await loadScript('js/reports.js').catch(e=>console.warn('[HW] 제보 스크립트 로드 실패',e));
    await loadScript('js/dicebattle.js').catch(e=>console.warn('[HW] 다이스 전투 로드 실패',e));
    await loadScript('js/noticepop.js').catch(e=>console.warn('[HW] 공지 알림 스크립트 로드 실패',e));
    await loadScript('js/invpick.js').catch(e=>console.warn('[HW] 작은 인벤토리 창 로드 실패',e));
    await loadScript('js/xmasev.js').catch(e=>console.warn('[HW] 크리스마스 이벤트 로드 실패',e));
    await loadScript('js/newyearev.js').catch(e=>console.warn('[HW] 신년 이벤트 로드 실패',e));
    await loadScript('js/expedition.js').catch(e=>console.warn('[HW] 원정 · 구조 · 누적 데미지 로드 실패',e));
    await loadScript('js/pet.js').catch(e=>console.warn('[HW] 펫 스크립트 로드 실패',e));
    await loadScript('js/cohab.js').catch(e=>console.warn('[HW] 동거 스크립트 로드 실패',e));
    await loadScript('js/dotchar.js').catch(e=>console.warn('[HW] 도트 캐릭터 로드 실패',e));
    updWatch();
    await loadScript('js/tutorial.js').catch(e=>console.warn('[HW] 튜토리얼 스크립트 로드 실패',e));
    HW.text.setAll(HW.content.texts);
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','title']});
    if(document.body.dataset.screen==='cpage') renderPage(HW.curPage);
    applyImgs(); updateBgm();
    await loadPlayer();
    if(HW.user&&!wantAdmin) touch();
    if(wantAdmin) await becomeAdmin();
    if(HW.sb){ startOnline(); watchAccess() }
    if(/(^|[?&])admin\b/.test(location.search)&&!HW.isAdmin) setTimeout(loginDialog,300);
  }catch(e){
    console.error('[HW] 부팅 실패',e);
    if(bootEl){ bootEl.innerHTML=`<b>HELLO WORLD</b><span class="mono">불러오기 실패: ${esc(e.message||e)}</span>`; return }
  }
  dropBoot();
  HW.ready=true; HW.emit('ready');
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
