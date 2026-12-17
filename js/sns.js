/* =====================================================
   HELLO WORLD — 캐릭터 SNS (피드)
   게시글 올리기 · 좋아요 · 댓글 · 실시간 반영 · 캐릭터 프로필 연결
   서버: hw_posts / hw_comments / hw_post_likes (supabase/setup.sql)
===================================================== */
(()=>{
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');
const say=m=>API.toast(m);
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const me=()=>HW.user&&HW.user.id;
const ago=t=>{ const s=(Date.now()-new Date(t))/1000; if(s<60) return '방금'; if(s<3600) return `${Math.floor(s/60)}분 전`; if(s<86400) return `${Math.floor(s/3600)}시간 전`; if(s<604800) return `${Math.floor(s/86400)}일 전`; const d=new Date(t); return `${d.getMonth()+1}월 ${d.getDate()}일` };
async function rpc(name,args){ const {data,error}=await HW.sb.rpc(name,args); if(error) throw error; return data }
const MAX=280, CMAX=150, PAGE=20;
const COLS='id,user_id,nick,title,body,likes,comments,created_at';
const CCOLS0='id,post_id,user_id,nick,title,body,created_at';
let CCOLS=CCOLS0+',parent_id', NOREPLY=false;   /* 서버에 대댓글 칸이 없으면(setup.sql 이전) 답글 없이 동작 */
const REPLY={};   /* 글 id → 답글 대상 {id, nick} */
const MSG={slow:'조금만 천천히 올려 주세요',length:'글자 수를 확인해 주세요',login:'로그인한 계정에서 쓸 수 있어요',nopost:'지워진 글이에요'};

let FEED=null;          /* 게시글 배열 | {error} | null(안 불러옴) */
let MORE=true, busy=false, mode='all';
const LIKED=new Set();  /* 내가 좋아요한 글 id */
const OPEN={};          /* 펼친 댓글: id → 댓글 배열 | 'loading' */
let ch=null, unseen=0;

/* ---------- 불러오기 ---------- */
async function load(reset){
  if(!online()) return;
  if(reset){ FEED=null; MORE=true; unseen=0 }
  try{
    let q=HW.sb.from('hw_posts').select(COLS).order('id',{ascending:false}).limit(PAGE);
    if(mode==='mine') q=q.eq('user_id',me());
    if(!reset&&Array.isArray(FEED)&&FEED.length) q=q.lt('id',FEED[FEED.length-1].id);
    const {data,error}=await q; if(error) throw error;
    const rows=data||[];
    FEED=reset||!Array.isArray(FEED)?rows:FEED.concat(rows.filter(r=>!FEED.some(x=>x.id===r.id)));
    MORE=rows.length===PAGE;
    await loadLikes(rows.map(r=>r.id)); wantNames(rows.map(r=>r.user_id));
  }catch(e){ FEED={error:e.message||String(e)} }
  live(); render();
}
async function loadLikes(ids){
  if(!ids.length) return;
  try{ const {data}=await HW.sb.from('hw_post_likes').select('post_id').eq('user_id',me()).in('post_id',ids); (data||[]).forEach(r=>LIKED.add(r.post_id)) }catch(e){}
}
async function loadComments(id){
  OPEN[id]='loading'; renderPost(id);
  try{ let {data,error}=await HW.sb.from('hw_comments').select(CCOLS).eq('post_id',id).order('id',{ascending:true}).limit(300);
    if(error&&/parent_id/.test(error.message||'')){ NOREPLY=true; CCOLS=CCOLS0; ({data,error}=await HW.sb.from('hw_comments').select(CCOLS).eq('post_id',id).order('id',{ascending:true}).limit(300)) }
    if(error) throw error; OPEN[id]=data||[] }
  catch(e){ OPEN[id]=[]; say('댓글을 불러오지 못했어요: '+(e.message||e)) }
  renderPost(id);
}

/* ---------- 실시간 ---------- */
function live(){
  if(ch||!online()) return;
  try{
    ch=HW.sb.channel('hw-sns')
      .on('postgres_changes',{event:'*',schema:'public',table:'hw_posts'},p=>{
        if(!Array.isArray(FEED)) return;
        if(p.eventType==='INSERT'&&p.new){ if(FEED.some(x=>x.id===p.new.id)) return; if(mode==='mine'&&p.new.user_id!==me()) return;
          if(p.new.user_id===me()){ FEED.unshift(p.new); render() } else { unseen++; badge(); renderNew() } }
        else if(p.eventType==='UPDATE'&&p.new){ const x=FEED.find(r=>r.id===p.new.id); if(x){ x.likes=p.new.likes; x.comments=p.new.comments; renderCounts(x) } }
        else if(p.eventType==='DELETE'&&p.old){ FEED=FEED.filter(r=>r.id!==p.old.id); delete OPEN[p.old.id]; render() } })
      .on('postgres_changes',{event:'*',schema:'public',table:'hw_comments'},p=>{
        const row=p.eventType==='DELETE'?p.old:p.new; if(!row) return;
        const pid=row.post_id!=null?row.post_id:Object.keys(OPEN).find(k=>Array.isArray(OPEN[k])&&OPEN[k].some(c=>c.id===row.id));
        const list=OPEN[pid]; if(!Array.isArray(list)) return;
        if(p.eventType==='INSERT'&&!list.some(c=>c.id===row.id)) list.push(row);
        if(p.eventType==='DELETE') OPEN[pid]=list.filter(c=>c.id!==row.id);
        renderPost(+pid) })
      .subscribe();
  }catch(e){}
}
function badge(){ document.querySelectorAll('[data-go="sns"]').forEach(b=>{ if(unseen&&document.body.dataset.screen!=='sns') b.dataset.badge=unseen>9?'9+':unseen; else delete b.dataset.badge }) }

/* ---------- 그리기 ---------- */
const canDel=uid=>HW.isAdmin||(me()&&uid===me());
/* 지금 닉네임으로 보여 주기: 글을 쓴 뒤 이름을 바꿔도 피드에 새 이름이 보임 */
const NM={}; let nmT=0;
function wantNames(ids){ const need=[...new Set(ids)].filter(u=>u&&!(u in NM)); if(!need.length||!online()) return; need.forEach(u=>NM[u]=null);
  HW.sb.from('hw_profiles').select('user_id,nick,title').in('user_id',need).then(({data})=>{ (data||[]).forEach(r=>NM[r.user_id]={nick:r.nick,title:r.title}); clearTimeout(nmT); nmT=setTimeout(()=>render(),50) }) }
const who=(uid,nick,title)=>{ const n=NM[uid]; if(uid&&!(uid in NM)) wantNames([uid]); if(uid===me()&&API.name){ nick=API.name } else if(n){ nick=n.nick||nick; title=n.title||title }
  return `<button class="hwf-who" data-plprof="${esc(uid||'')}">${title?`<span class="hw-title">${esc(title)}</span>`:''}<b>${esc(nick||'이름 없는 시드')}</b></button>` };
const text=s=>esc(s).replace(/\n/g,'<br>');
function commentsHTML(p){
  const c=OPEN[p.id]; if(c===undefined) return '';
  if(c==='loading') return '<div class="hwf-cmts"><p class="mono hwf-mut">댓글 불러오는 중…</p></div>';
  const ids=new Set(c.map(x=>x.id)), tops=c.filter(x=>!x.parent_id||!ids.has(x.parent_id)), kids={};
  c.forEach(x=>{ if(x.parent_id&&ids.has(x.parent_id)) (kids[x.parent_id]=kids[x.parent_id]||[]).push(x) });
  const one=(x,top,isReply)=>`<div class="hwf-cmt${isReply?' hwf-reply':''}">${who(x.user_id,x.nick,x.title)}<small class="mono hwf-mut">${ago(x.created_at)}</small>${canDel(x.user_id)?`<button class="hwf-x" data-sncdel="${x.id}" data-post="${p.id}" aria-label="댓글 삭제">✕</button>`:''}<p>${text(x.body)}</p>${NOREPLY?'':`<button class="hwf-rep" data-snrep="${top.id}" data-post="${p.id}" data-n="${esc(x.nick||'시드')}" data-at="${isReply?1:''}">답글</button>`}</div>`;
  const R=REPLY[p.id];
  return `<div class="hwf-cmts">${tops.map(x=>{ const k=kids[x.id]||[]; return one(x,x,false)+(k.length?`<div class="hwf-replies">${k.map(r=>one(r,x,true)).join('')}</div>`:'') }).join('')||'<p class="hwf-mut">아직 댓글이 없어요.</p>'}
    ${R?`<div class="hwf-reptag">↳ <b>${esc(R.nick)}</b>님 댓글에 답글 다는 중 <button class="hwf-x" data-snrepx="${p.id}" aria-label="답글 취소">✕</button></div>`:''}
    <form class="hwf-cform" data-sncmt="${p.id}"><input name="b" maxlength="${CMAX}" placeholder="${R?`${esc(R.nick)}님에게 답글 (최대 ${CMAX}자)`:`댓글 달기 (최대 ${CMAX}자)`}" autocomplete="off"><button class="btn sm solid">등록</button></form></div>`;
}
function postHTML(p){
  const liked=LIKED.has(p.id), open=OPEN[p.id]!==undefined;
  return `<article class="hwf-post" data-snpost="${p.id}">
    <header class="hwf-ph">${who(p.user_id,p.nick,p.title)}<small class="mono hwf-mut">${ago(p.created_at)}</small>${canDel(p.user_id)?`<button class="hwf-x" data-sndel="${p.id}" aria-label="글 삭제">✕</button>`:''}</header>
    <p class="hwf-body">${text(p.body)}</p>
    <footer class="hwf-acts"><button class="hwf-act ${liked?'on':''}" data-snlike="${p.id}" aria-pressed="${liked}"><span aria-hidden="true">${liked?'♥':'♡'}</span> 좋아요 <b data-snl="${p.id}">${fmt(p.likes)}</b></button>
      <button class="hwf-act ${open?'on':''}" data-sncm="${p.id}" aria-expanded="${open}"><span aria-hidden="true">💬</span> 댓글 <b data-snc="${p.id}">${fmt(p.comments)}</b></button></footer>
    ${commentsHTML(p)}</article>`;
}
function needLogin(){ return `<div class="hwf-card hwf-need"><b>피드는 로그인한 계정에서 쓸 수 있어요</b><p class="hwf-mut">${HW.sb?'로그인하면 캐릭터 이름으로 글을 올리고, 다른 시드의 글에 좋아요와 댓글을 남길 수 있어요.':'서버(Supabase)를 연결하면 열리는 기능이에요.'}</p>${HW.sb&&!HW.user?'<button class="btn solid" data-acc="login">로그인 · 가입하기</button>':''}</div>` }
function render(){
  const box=$('#snMain'); if(!box) return;
  let list;
  if(!online()) list=needLogin();
  else if(FEED===null){ list='<p class="mono hwf-mut">불러오는 중…</p>'; if(!busy){ busy=true; load(true).finally(()=>busy=false) } }
  else if(FEED.error) list=`<p class="hw-err">불러오기 실패: ${esc(FEED.error)} — setup.sql 최신 버전을 실행했는지 확인하세요.</p>`;
  else list=`<div class="hwf-new" id="snNew"></div>${FEED.map(postHTML).join('')||`<p class="hwf-mut hwf-empty">${mode==='mine'?'아직 올린 글이 없어요.':'아직 글이 없어요. 첫 글을 올려 보세요!'}</p>`}${MORE&&FEED.length?'<button class="btn ghost hwf-more" data-snmore>더 보기</button>':''}`;
  const name=API.name||'시드', tit=window.HW_TITLE?window.HW_TITLE():'';
  box.innerHTML=`<div class="hwf-wrap"><header class="hwf-head"><div><small class="eyebrow">FEED</small><h1 class="serif">피드</h1><p class="hwf-mut">캐릭터 이름으로 소식을 올리고, 다른 시드들의 이야기에 좋아요와 댓글을 남겨요</p></div></header>
    ${online()?`<form class="hwf-card hwf-write" data-snwrite><div class="hwf-ph"><span class="hwf-who">${tit?`<span class="hw-title">${esc(tit)}</span>`:''}<b>${esc(name)}</b></span></div>
      <textarea name="b" maxlength="${MAX}" rows="3" placeholder="무슨 일이 있었나요? (Ctrl+Enter 올리기)"></textarea>
      <div class="hwf-wacts"><small class="mono hwf-mut" data-sncnt>0 / ${MAX}</small><button class="btn solid">올리기</button></div></form>
    <nav class="hwf-tabs" role="tablist"><button role="tab" aria-selected="${mode==='all'}" data-snmode="all">전체</button><button role="tab" aria-selected="${mode==='mine'}" data-snmode="mine">내 글</button></nav>`:''}
    <div class="hwf-feed" id="snFeed">${list}</div></div>`;
  renderNew();
}
function renderNew(){ const el=$('#snNew'); if(!el) return; el.innerHTML=unseen?`<button class="btn hwf-newbtn" data-snfresh>새 글 ${unseen}개 보기 ↑</button>`:'' }
function renderPost(id){ const el=document.querySelector(`[data-snpost="${id}"]`), p=Array.isArray(FEED)&&FEED.find(x=>x.id===+id); if(el&&p) el.outerHTML=postHTML(p) }
function renderCounts(p){ const l=document.querySelector(`[data-snl="${p.id}"]`), c=document.querySelector(`[data-snc="${p.id}"]`); if(l) l.textContent=fmt(p.likes); if(c) c.textContent=fmt(p.comments) }

/* ---------- 동작 ---------- */
let wBusy=false;
async function write(f){
  const b=f.b.value.trim(); if(!b||wBusy) return; wBusy=true; const btn=f.querySelector('button'); btn.disabled=true;
  try{ const r=await rpc('hw_post_create',{p_body:b}); if(!r||!r.ok){ say(MSG[r&&r.reason]||'올릴 수 없어요'); return }
    f.b.value=''; const c=f.querySelector('[data-sncnt]'); if(c) c.textContent=`0 / ${MAX}`;
    window.HW_ev&&window.HW_ev('sns_post',1); window.SFX&&window.SFX('ok');
    const {data}=await HW.sb.from('hw_posts').select(COLS).eq('id',r.id).maybeSingle();
    if(data&&Array.isArray(FEED)&&!FEED.some(x=>x.id===data.id)) FEED.unshift(data);
    render(); say('피드에 올렸어요') }
  catch(e){ say('실패: '+(e.message||e)) } finally{ wBusy=false; btn.disabled=false }
}
const likeBusy=new Set();
async function like(id){
  if(likeBusy.has(id)) return; likeBusy.add(id);
  const p=Array.isArray(FEED)&&FEED.find(x=>x.id===id); if(!p){ likeBusy.delete(id); return }
  const was=LIKED.has(id); was?LIKED.delete(id):LIKED.add(id); p.likes=Math.max(0,(+p.likes||0)+(was?-1:1)); renderPost(id);   /* 먼저 화면 반영 */
  try{ const r=await rpc('hw_post_like',{p_id:id}); if(!r||!r.ok) throw new Error(MSG[r&&r.reason]||'좋아요 실패');
    r.liked?LIKED.add(id):LIKED.delete(id); p.likes=r.likes; if(r.liked&&!was) window.HW_ev&&window.HW_ev('sns_like',1) }
  catch(e){ was?LIKED.add(id):LIKED.delete(id); p.likes=Math.max(0,(+p.likes||0)+(was?1:-1)); say(e.message||String(e)) }
  finally{ likeBusy.delete(id); renderPost(id) }
}
let cBusy=false;
async function comment(f){
  const id=+f.dataset.sncmt, b=f.b.value.trim(); if(!b||cBusy) return; cBusy=true;
  const R=REPLY[id], args={p_post:id,p_body:b}; if(R&&!NOREPLY) args.p_parent=R.id;
  try{ const r=await rpc('hw_comment_add',args); if(!r||!r.ok){ say(r&&r.reason==='noparent'?'원래 댓글이 지워졌어요':MSG[r&&r.reason]||'댓글을 달 수 없어요'); if(r&&r.reason==='noparent'){ delete REPLY[id]; renderPost(id) } return }
    delete REPLY[id];
    window.HW_ev&&window.HW_ev('sns_cmt',1);
    const {data}=await HW.sb.from('hw_comments').select(CCOLS).eq('id',r.id).maybeSingle();
    const list=OPEN[id]; if(data&&Array.isArray(list)&&!list.some(c=>c.id===data.id)) list.push(data);
    const p=Array.isArray(FEED)&&FEED.find(x=>x.id===id); if(p&&typeof r.comments==='number') p.comments=r.comments;
    renderPost(id); const inp=document.querySelector(`[data-sncmt="${id}"] input`); if(inp) inp.focus() }
  catch(e){ say('실패: '+(e.message||e)) } finally{ cBusy=false }
}
async function delPost(id){
  if(!confirm('이 글을 삭제할까요? 댓글도 함께 지워집니다.')) return;
  const {error}=await HW.sb.from('hw_posts').delete().eq('id',id); if(error) return say('삭제 실패: '+error.message);
  if(Array.isArray(FEED)) FEED=FEED.filter(x=>x.id!==id); delete OPEN[id]; render(); say('삭제했어요');
}
async function delComment(cid,pid){
  if(!confirm('이 댓글을 삭제할까요?')) return;
  const {error}=await HW.sb.from('hw_comments').delete().eq('id',cid); if(error) return say('삭제 실패: '+error.message);
  if(Array.isArray(OPEN[pid])) OPEN[pid]=OPEN[pid].filter(c=>c.id!==cid);
  const p=Array.isArray(FEED)&&FEED.find(x=>x.id===pid); if(p) p.comments=Math.max(0,(+p.comments||0)-1);
  renderPost(pid);
}

document.addEventListener('click',e=>{
  if(HW.editMode) return;
  const t=e.target.closest('[data-snlike],[data-sncm],[data-sndel],[data-sncdel],[data-snmore],[data-snmode],[data-snfresh],[data-snrep],[data-snrepx]'); if(!t||!t.closest('#sns')) return;
  const d=t.dataset;
  if(d.snrep){ const pid=+d.post; REPLY[pid]={id:+d.snrep,nick:d.n}; renderPost(pid); const inp=document.querySelector(`[data-sncmt="${pid}"] input`); if(inp){ if(d.at&&!inp.value) inp.value=`@${d.n} `; inp.focus() } return }
  if(d.snrepx){ delete REPLY[+d.snrepx]; renderPost(+d.snrepx); return }
  if(d.snlike){ like(+d.snlike); return }
  if(d.sncm){ const id=+d.sncm; if(OPEN[id]!==undefined){ delete OPEN[id]; renderPost(id) } else loadComments(id); return }
  if(d.sndel){ delPost(+d.sndel); return }
  if(d.sncdel){ delComment(+d.sncdel,+d.post); return }
  if('snmore' in d){ t.disabled=true; t.textContent='불러오는 중…'; load(false); return }
  if(d.snmode){ if(mode!==d.snmode){ mode=d.snmode; load(true) } return }
  if('snfresh' in d){ load(true); return }
});
document.addEventListener('submit',e=>{
  const f=e.target;
  if(f.matches('[data-snwrite]')){ e.preventDefault(); write(f); return }
  if(f.matches('[data-sncmt]')){ e.preventDefault(); comment(f) }
});
document.addEventListener('keydown',e=>{ const ta=e.target.closest&&e.target.closest('[data-snwrite] textarea'); if(ta&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){ e.preventDefault(); ta.form.requestSubmit() } });
document.addEventListener('input',e=>{ const ta=e.target.closest&&e.target.closest('[data-snwrite] textarea'); if(ta){ const c=ta.form.querySelector('[data-sncnt]'); if(c) c.textContent=`${ta.value.length} / ${MAX}` } });

if(HW.on){
  HW.on('screen',id=>{ if(id==='sns'){ unseen=0; badge(); if(Array.isArray(FEED)) load(true); else render() } else badge() });
  HW.on('playerLoaded',()=>{ if(online()) live() });
}
window.HW_SNS={render,reload:()=>load(true)};
if(document.body.dataset.screen==='sns') render();
})();
