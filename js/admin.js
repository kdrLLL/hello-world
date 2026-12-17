/* =====================================================
   HELLO WORLD — 관리자 패널 (관리자 로그인 시에만 로드)
   ─ 편집 모드: 화면의 글자/그림을 클릭해 바로 수정
   ─ 패널 탭: 홈 · 텍스트 · 메뉴/페이지 · 상점 · 아카이브 · 공지 · 스토리 · 이미지 · 사운드 · 유저
   의존: js/hw-core.js (window.HW), js/game.js (window.HW_API), js/admin-story.js (스크립트 변환)
===================================================== */
(function(){
'use strict';
if(window.HW_ADMIN_LOADED) return; window.HW_ADMIN_LOADED=true;
const HW=window.HW, API=window.HW_API, {esc,uid,clone}=HW;
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const C=()=>HW.content;

const SCREEN_NAMES={map:'지도',sns:'피드',title:'타이틀',lobby:'로비',coop:'협동 전투',life:'생활',house:'하우징',rel:'관계',shop:'상점',archive:'아카이브',battle:'전투',custom:'캐릭터 꾸미기',skillwin:'스킬',char:'스탯·인벤',trade:'거래',social:'소셜',story:'스토리',mini:'미니게임',ach:'업적',plaza:'광장',cpage:'관리자 페이지'};
const SCENES=[['town','마을 (로비·생활 등 대부분)'],['story','스토리 · 타이틀'],['battle','전투'],['mini','미니게임']];
const TABS=[['home','홈'],['text','텍스트'],['menu','메뉴·페이지'],['shop','상점'],['archive','아카이브'],['notice','공지'],['story','스토리'],['duostory','2인 스토리'],['image','이미지'],['sound','사운드'],['users','유저'],['codes','접속코드'],['reports','건의·제보'],['start','시작값'],['plaza','광장']];
const A=window.HWA={tab:'home',open:new Set(),shopCat:'',arTab:0,page:null,stCh:null,stSub:'ep',q:''};

/* ---------------- 경로 유틸 (content.a.b.0.c) ---------------- */
const ROOT_PARTS={nav:['nav'],shop:['shop'],archive:['archive'],notices:['notices'],story:['story'],cast:['cast'],pages:['pages','nav'],media:['media'],builtin:['builtin'],elimg:['media'],bgs:['bgs'],bgm:['media'],texts:['texts']};
function ensureRoot(root){
  const c=C();
  if(c[root]==null&&['nav','shop','archive','notices','story','cast'].includes(root)) c[root]=API.snapshot(root);
  if(c[root]==null&&root==='duoStory') c[root]=window.HW_DUO&&window.HW_DUO.builtinStories?window.HW_DUO.builtinStories():[];
  return c[root];
}
function splitPath(p){ return p.split('.').map(k=>/^\d+$/.test(k)?+k:k) }
function getPath(p){ let o=C(); for(const k of splitPath(p)){ if(o==null) return undefined; o=o[k] } return o }
function setPath(p,v){
  const ks=splitPath(p); ensureRoot(ks[0]);
  let o=C(); for(let i=0;i<ks.length-1;i++){ if(o[ks[i]]==null) o[ks[i]]=typeof ks[i+1]==='number'?[]:{}; o=o[ks[i]] }
  const last=ks[ks.length-1];
  if(v===undefined||(v===''&&typeof last==='string'&&/^(img|bgm|src)$/.test(last))) delete o[last]; else o[last]=v;
}
function commitRoot(root){ HW.commit(ROOT_PARTS[root]||[root]) }
function commitPath(p){ commitRoot(splitPath(p)[0]) }

/* ---------------- 작은 대화상자 ---------------- */
function dialog(html,onMount){
  return new Promise(res=>{
    const el=document.createElement('div'); el.className='hwa hwa-dlg';
    el.innerHTML=`<div class="hwa-dlg-card" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(el);
    const done=v=>{ el.remove(); res(v) };
    el.addEventListener('click',e=>{ if(e.target===el) done(null); const b=e.target.closest('[data-dlg]'); if(b){ const k=b.dataset.dlg; done(k==='cancel'?null:k==='ok'?collect(el):k) } });
    el.addEventListener('keydown',e=>{ if(e.key==='Escape'){ e.stopPropagation(); done(null) } if(e.key==='Enter'&&e.target.tagName==='INPUT'){ e.preventDefault(); done(collect(el)) } });
    onMount&&onMount(el,done);
    setTimeout(()=>{ const f=el.querySelector('input,select,textarea,[data-dlg=ok]'); f&&f.focus() },20);
  });
}
function collect(el){ const o={}; el.querySelectorAll('[name]').forEach(i=>{ o[i.name]=i.type==='checkbox'?i.checked:i.value }); return o }
const aconfirm=(msg,ok='확인',danger)=>dialog(`<p class="hwa-dlg-msg">${esc(msg).replace(/\n/g,'<br>')}</p><div class="hwa-dlg-acts"><button class="hwa-btn" data-dlg="cancel">취소</button><button class="hwa-btn ${danger?'danger':'pri'}" data-dlg="yes">${esc(ok)}</button></div>`).then(v=>v==='yes');
const aprompt=(title,label,val='')=>dialog(`<h3>${esc(title)}</h3><label class="hwa-lab">${esc(label)}<input name="v" value="${esc(val)}"></label><div class="hwa-dlg-acts"><button class="hwa-btn" data-dlg="cancel">취소</button><button class="hwa-btn pri" data-dlg="ok">확인</button></div>`).then(v=>v?v.v.trim():null);
function toast(m){ API.toast(m) }

/* ---------------- 미디어 ---------------- */
function mediaList(kind){ return Object.entries(C().media).filter(([,m])=>!kind||m.type===kind).map(([id,m])=>({id,...m})) }
function thumb(id,cls=''){ const u=HW.mediaUrl(id); return u?`<span class="hwa-th ${cls}" style="background-image:url('${esc(u)}')"></span>`:`<span class="hwa-th none ${cls}">없음</span>` }
function mediaName(id){ if(id==='off') return '무음'; const m=id&&C().media[id]; return m?m.name:(id?'(삭제된 파일)':'없음') }
async function pickFiles(accept,multiple){
  return new Promise(res=>{ const i=document.createElement('input'); i.type='file'; i.accept=accept; i.multiple=!!multiple; i.onchange=()=>res([...i.files]); i.click() });
}
async function uploadFiles(files,kind){
  const ids=[];
  for(const f of files){
    if(kind==='audio'&&!/^audio\//.test(f.type)&&!/\.(mp3|m4a|ogg|wav)$/i.test(f.name)){ toast(`${f.name}: 오디오 파일이 아닙니다`); continue }
    if(kind==='image'&&!/^image\//.test(f.type)){ toast(`${f.name}: 이미지 파일이 아닙니다`); continue }
    try{ busy(true,`${f.name} 올리는 중…`); const m=await HW.upload(f,kind); C().media[m.id]={name:m.name,type:m.type,url:m.url,path:m.path,size:m.size}; ids.push(m.id) }
    catch(e){ toast('업로드 실패: '+(e.message||e)) } finally{ busy(false) }
  }
  if(ids.length){ HW.commit(['media']); }
  return ids;
}
async function replaceMedia(id){
  const m=C().media[id]; if(!m) return;
  const [f]=await pickFiles(m.type==='audio'?'audio/*,.mp3':'image/*'); if(!f) return;
  try{ busy(true,'교체하는 중…'); const n=await HW.upload(f,m.type); const old={...m};
    Object.assign(m,{url:n.url,path:n.path,size:n.size}); HW.commit(['media','builtin','bgs']); HW.removeFile(old);
    toast(`「${m.name}」 교체 완료 — 쓰는 곳 전부 자동 반영됩니다`); render() }
  catch(e){ toast('교체 실패: '+(e.message||e)) } finally{ busy(false) }
}
function countRefs(id){ let n=0; const walk=(o,skip)=>{ if(o&&typeof o==='object'){ for(const k in o){ if(skip&&k==='media') continue; const v=o[k]; if(v===id) n++; else if(v&&typeof v==='object') walk(v) } } }; walk(C(),true); return n }
function purgeRefs(id){ const walk=o=>{ if(Array.isArray(o)){ o.forEach((v,i)=>{ if(v===id) o[i]=''; else if(v&&typeof v==='object') walk(v) }) } else if(o&&typeof o==='object'){ for(const k of Object.keys(o)){ const v=o[k]; if(v===id) delete o[k]; else if(v&&typeof v==='object') walk(v) } } };
  const c=C(); for(const k of Object.keys(c)){ if(k==='media') continue; if(c[k]&&typeof c[k]==='object') walk(c[k]) } }
async function deleteMedia(id){
  const m=C().media[id]; if(!m) return; const n=countRefs(id);
  if(!await aconfirm(`「${m.name}」을(를) 삭제합니다.${n?`\n사용 중인 ${n}곳에서 빠지고 기본 모습으로 돌아갑니다.`:''}`,'삭제',true)) return;
  purgeRefs(id); delete C().media[id]; HW.commit(); HW.removeFile(m); render(); toast('삭제했습니다');
}
/* 파일 선택 창: Promise<'mediaId' | '' (없음) | 'off' | null(취소)> */
function pickMedia(kind,cur,opts={}){
  const list=()=>mediaList(kind).reverse();
  const html=()=>`<div class="hwa-pick-h"><h3>${kind==='audio'?'오디오(mp3) 선택':'이미지 선택'}</h3><button class="hwa-btn pri" data-up>+ 새 파일 올리기</button></div>
    <div class="hwa-pick-grid">${opts.none!==false?`<button class="hwa-pick-it ${!cur?'on':''}" data-dlg="__none"><span class="hwa-th none">${opts.noneLabel||'없음'}</span><b>${esc(opts.noneLabel||'없음 (기본값)')}</b></button>`:''}
    ${opts.off?`<button class="hwa-pick-it ${cur==='off'?'on':''}" data-dlg="off"><span class="hwa-th none">♪̸</span><b>무음</b></button>`:''}
    ${list().map(m=>`<button class="hwa-pick-it ${m.id===cur?'on':''}" data-dlg="${m.id}">${kind==='audio'?`<span class="hwa-th none">♪</span>`:thumb(m.id)}<b>${esc(m.name)}</b></button>`).join('')}</div>
    ${list().length?'':`<p class="hwa-mut">아직 올린 파일이 없습니다. 위 버튼으로 올려 주세요.</p>`}
    <div class="hwa-dlg-acts"><button class="hwa-btn" data-dlg="cancel">취소</button></div>`;
  return dialog(html(),(el)=>{
    el.querySelector('.hwa-dlg-card').classList.add('wide');
    el.addEventListener('click',async e=>{ if(!e.target.closest('[data-up]')) return;
      const files=await pickFiles(kind==='audio'?'audio/*,.mp3':'image/*',true); if(!files.length) return;
      const ids=await uploadFiles(files,kind); if(ids.length===1){ el.querySelector('.hwa-dlg-card').innerHTML=html(); el.querySelector(`[data-dlg="${ids[0]}"]`)?.click(); return }
      el.querySelector('.hwa-dlg-card').innerHTML=html() });
  }).then(v=>v==null?null:v==='__none'?'':v);
}

/* ---------------- 바쁨 표시 ---------------- */
function busy(on,msg){ const d=$('#hwaDock'); if(!d) return; d.classList.toggle('busy',on); if(on) $('#hwaStat').textContent=msg||'처리 중…'; else statusUI() }

/* =====================================================
   도크 · 패널 골격
===================================================== */
function mount(){
  const dock=document.createElement('div'); dock.id='hwaDock'; dock.className='hwa hwa-dock';
  dock.innerHTML=`<button class="hwa-dock-b main" data-dock="panel" title="관리자 패널"><b>ADMIN</b></button>
    <button class="hwa-dock-b" data-dock="edit" aria-pressed="false" title="편집 모드 (E)"><span class="ic">✎</span><span>편집 모드</span></button>
    <span class="hwa-stat"><i></i><span id="hwaStat">준비됨</span></span>`;
  document.body.appendChild(dock);
  const p=document.createElement('aside'); p.id='hwaPanel'; p.className='hwa hwa-panel'; p.hidden=true; p.setAttribute('aria-label','관리자 패널');
  p.innerHTML=`<header class="hwa-ph"><div><small>HELLO WORLD · ADMIN</small><b>관리자 패널</b></div><span class="hwa-mode ${HW.localAdmin||!HW.online?'local':''}">${HW.localAdmin||!HW.online?'로컬 모드':'SUPABASE'}</span><button class="hwa-x" data-a="closePanel" aria-label="패널 닫기">✕</button></header>
    <nav class="hwa-tabs" role="tablist">${TABS.map(([k,l])=>`<button role="tab" data-tab="${k}">${l}</button>`).join('')}</nav>
    <div class="hwa-body" id="hwaBody"></div>`;
  document.body.appendChild(p);
  const hi=document.createElement('div'); hi.id='hwaHi'; hi.className='hwa hwa-hi'; document.body.appendChild(hi);
  dock.addEventListener('click',e=>{ const b=e.target.closest('[data-dock]'); if(!b) return; if(b.dataset.dock==='panel') togglePanel(); else setEdit(!HW.editMode) });
  p.addEventListener('click',onPanelClick);
  p.addEventListener('change',onPanelChange);
  p.addEventListener('input',e=>{ if(e.target.matches('[data-search]')){ A.q=e.target.value; filterRows() } });
  HW.on('status',statusUI); HW.on('remote',()=>{ if(!p.hidden) render() }); HW.on('presence',()=>{ if(A.tab==='users'&&!p.hidden) renderUsersLive() });
  HW.on('openPanel',()=>togglePanel(true));
  statusUI();
}
function statusUI(){
  const s=HW.status, el=$('#hwaStat'), d=$('#hwaDock'); if(!el) return;
  d.dataset.state=s.state;
  el.textContent=s.state==='saving'||s.state==='pending'?'저장 중…':s.state==='saved'?`저장됨 ${s.at.toTimeString().slice(0,5)}${HW.localAdmin||!HW.online?' (이 브라우저)':''}`:s.state==='error'?'저장 실패 — 패널 확인':'준비됨';
  if(A.tab==='home'&&!$('#hwaPanel').hidden){ const h=$('#hwaHomeStat'); if(h) h.innerHTML=homeStat() }
}
function togglePanel(force){ const p=$('#hwaPanel'); const on=force!=null?force:p.hidden; p.hidden=!on; document.body.classList.toggle('hwa-panel-on',on); if(on) render() }
function setTab(t){ A.tab=t; A.q=''; render(); $('#hwaBody').scrollTop=0 }
function render(){
  const body=$('#hwaBody'); if(!body||$('#hwaPanel').hidden) return;
  $$('.hwa-tabs [data-tab]').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===A.tab));
  const st=body.scrollTop;
  try{ body.innerHTML=(R[A.tab]||R.home)() }catch(e){ console.error(e); body.innerHTML=`<p class="hwa-err">패널 오류: ${esc(e.message)}</p>` }
  body.scrollTop=st; filterRows();
  if(A.tab==='users') loadUsers();
  if(A.tab==='codes') loadCodes();
  if(A.tab==='reports') loadReports();
  if(A.tab==='plaza') loadPlazaAdmin();
}
HW.adminRender=render;
function filterRows(){ const q=A.q.trim().toLowerCase(); $$('#hwaBody [data-row]').forEach(r=>{ r.hidden=!!q&&!r.textContent.toLowerCase().includes(q)&&!$$('input,textarea',r).some(i=>i.value.toLowerCase().includes(q)) }) }

/* ---------------- 공통 UI 조각 ---------------- */
const fIn=(path,val,ph='',type='text')=>`<input class="hwa-in" type="${type}" data-f="${esc(path)}" ${type==='number'?'data-t="num"':''} value="${esc(val==null?'':val)}" placeholder="${esc(ph)}">`;
const fTa=(path,val,ph='',rows=4)=>`<textarea class="hwa-in" rows="${rows}" data-f="${esc(path)}" placeholder="${esc(ph)}">${esc(val==null?'':val)}</textarea>`;
const fSel=(path,val,opts)=>`<select class="hwa-in" data-f="${esc(path)}">${opts.map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(val==null?'':val)?'selected':''}>${esc(l)}</option>`).join('')}</select>`;
const fChk=(path,val,label)=>`<label class="hwa-chk"><input type="checkbox" data-f="${esc(path)}" data-t="bool" ${val?'checked':''}> ${esc(label)}</label>`;
const fMedia=(path,val,kind='image',opts={})=>`<div class="hwa-media">${kind==='image'?thumb(val):`<span class="hwa-th none">${val==='off'?'♪̸':'♪'}</span>`}<span class="hwa-mn">${esc(opts.emptyLabel&&!val?opts.emptyLabel:mediaName(val))}</span><button class="hwa-btn sm" data-a="pick" data-f="${esc(path)}" data-kind="${kind}" ${opts.off?'data-off="1"':''}>${val?'변경':'선택'}</button>${val?`<button class="hwa-btn sm ghost" data-a="clearMedia" data-f="${esc(path)}">빼기</button>`:''}</div>`;
const row=(label,ctrl,hint)=>`<div class="hwa-row"><span class="hwa-rl">${esc(label)}</span><div class="hwa-rc">${ctrl}${hint?`<small class="hwa-hint">${hint}</small>`:''}</div></div>`;
const moveBtns=(list,i,n)=>`<span class="hwa-mv"><button class="hwa-ib" data-a="move" data-list="${esc(list)}" data-i="${i}" data-d="-1" ${i===0?'disabled':''} aria-label="위로">↑</button><button class="hwa-ib" data-a="move" data-list="${esc(list)}" data-i="${i}" data-d="1" ${i===n-1?'disabled':''} aria-label="아래로">↓</button></span>`;
const delBtn=(list,i,what)=>`<button class="hwa-ib del" data-a="del" data-list="${esc(list)}" data-i="${i}" data-what="${esc(what||'항목')}" aria-label="삭제">✕</button>`;
const sec=(title,inner,extra='')=>`<section class="hwa-sec"><div class="hwa-sec-h"><h4>${title}</h4>${extra}</div>${inner}</section>`;
const det=(key,summary,inner)=>`<details class="hwa-det" data-row ${A.open.has(key)?'open':''} data-key="${esc(key)}"><summary>${summary}</summary><div class="hwa-det-b">${inner}</div></details>`;
const search=ph=>`<input class="hwa-in hwa-search" data-search placeholder="${esc(ph||'검색')}" value="${esc(A.q)}">`;
const goOpts=()=>[...Object.entries(SCREEN_NAMES).filter(([k])=>k!=='cpage').map(([k,l])=>[k,l]),...Object.entries(C().pages).map(([k,p])=>[k,'페이지 · '+(p.title||k)])];

/* =====================================================
   패널 이벤트
===================================================== */
function readVal(el){ const t=el.dataset.t; if(t==='bool') return el.checked; if(t==='num'){ const n=+el.value; return isFinite(n)?n:0 } if(t==='pct') return Math.min(95,Math.max(0,+el.value||0))/100; return el.value }
function onPanelChange(e){
  const el=e.target;
  if(el.dataset.f){ setPath(el.dataset.f,readVal(el)); if(/^story\.\d+\.eps\.\d+\.type$/.test(el.dataset.f)&&el.value!=='story'){ const ep=getPath(el.dataset.f.replace(/\.type$/,'')); if(ep.co==null) ep.co=0; ep.pre=ep.pre||[]; ep.post=ep.post||[] } else if(/\.type$/.test(el.dataset.f)&&/^story\./.test(el.dataset.f)){ const ep=getPath(el.dataset.f.replace(/\.type$/,'')); ep.lines=ep.lines||[] } commitPath(el.dataset.f); if(el.dataset.rerender!=null||el.tagName==='SELECT'||el.type==='checkbox') render(); return }
  if(el.dataset.tx!=null){ setText(el.dataset.tx,el.value); return }
  if(el.dataset.script){ saveScript(el); return }
  if(el.dataset.ren){ renameCat(el.dataset.ren,+el.dataset.i,el.value.trim()); return }
  if(el.dataset.json){ try{ const v=JSON.parse(el.value||'{}'); setPath(el.dataset.json,v); commitPath(el.dataset.json); el.classList.remove('bad') }catch(err){ el.classList.add('bad'); toast('JSON 형식이 올바르지 않습니다') } return }
  if(el.dataset.chg){ ACT[el.dataset.chg]&&ACT[el.dataset.chg](el) }
}
function onPanelClick(e){
  const tab=e.target.closest('[data-tab]'); if(tab){ setTab(tab.dataset.tab); return }
  const sm=e.target.closest('summary'); if(sm){ const d=sm.parentElement; setTimeout(()=>{ d.open?A.open.add(d.dataset.key):A.open.delete(d.dataset.key) },0) }
  const b=e.target.closest('[data-a]'); if(!b) return;
  const fn=ACT[b.dataset.a]; if(fn){ e.preventDefault(); fn(b) }
}
function listOf(path){ ensureRoot(splitPath(path)[0]); return getPath(path) }
const ACT={
  async dmgReset(){ if(HW.localAdmin||!HW.online||!HW.sb) return toast('Supabase를 연결해야 쓸 수 있어요'); const ok=await dialog(`<h3>누적 데미지 전체 초기화</h3><p class="hwa-p">모든 플레이어의 누적 데미지 · 처치 수 · 최고 기록을 지웁니다. 되돌릴 수 없어요.</p><div class="hwa-dlg-acts"><button class="hwa-btn" data-dlg="cancel">취소</button><button class="hwa-btn danger" data-dlg="ok">초기화</button></div>`); if(!ok) return; try{ const {data,error}=await HW.sb.rpc('hw_dmg_reset'); if(error) throw error; toast(data&&data.ok?`초기화했어요 (${data.n}명)`:'관리자만 초기화할 수 있어요') }catch(e){ toast(/function|PGRST202/.test(String(e.message||e.code))?'SQL 21번을 먼저 실행하세요':'초기화하지 못했어요') } },
  dsStart(){ ensureRoot('duoStory'); commitRoot('duoStory'); render() },
  dsSel(b){ A.dsE=+b.dataset.i; A.dsPrev=null; render() },
  dsAdd(){ const L=ensureRoot('duoStory'); L.push({t:'새 2인 이야기',nodes:[{id:'s',w:'',t:'첫 장면을 적어 주세요.',ch:[{t:'선택지 1',to:'e1'},{t:'선택지 2',to:'e2'}],end:''},{id:'e1',w:'',t:'',ch:[],end:'결말 1'},{id:'e2',w:'',t:'',ch:[],end:'결말 2'}]}); A.dsE=L.length-1; commitRoot('duoStory'); render() },
  dsNodeAdd(b){ const E=ensureRoot('duoStory')[+b.dataset.e]; if(!E) return; let n=E.nodes.length+1, id='n'+n; while(E.nodes.some(x=>x.id===id)) id='n'+(++n); E.nodes.push({id,w:'',t:'',ch:[],end:''}); A.open.add(`ds-${b.dataset.e}-${id}`); commitRoot('duoStory'); render() },
  dsChAdd(b){ const N=ensureRoot('duoStory')[+b.dataset.e].nodes[+b.dataset.n]; if(!N) return; (N.ch=N.ch||[]).push({t:'새 선택지',to:''}); commitRoot('duoStory'); render() },
  async dsReset(){ if(!await aconfirm('2인 스토리를 기본 2편으로 되돌릴까요? 지금 편집한 내용은 사라져요.','되돌리기',true)) return; C().duoStory=window.HW_DUO.builtinStories(); A.dsE=0; commitRoot('duoStory'); render() },
  dsPrev(b){ const E=ensureRoot('duoStory')[+b.dataset.e]; if(!E||!E.nodes.length) return; A.dsPrev={e:+b.dataset.e,id:E.nodes[0].id,path:[]}; render() },
  dsPrevGo(b){ const P=A.dsPrev; if(!P) return; P.path.push(b.dataset.label); P.id=b.dataset.to; render() },
  dsPrevX(){ A.dsPrev=null; render() },
  repFilter(b){ RP[b.dataset.k]=b.dataset.v; render() },
  repRefresh(){ loadReports(true) },
  async repStatus(b){ const id=+b.dataset.id, st=b.dataset.v; const {error}=await HW.sb.from('hw_reports').update({status:st}).eq('id',id); if(error) return toast('실패: '+error.message); const r=RP.rows.find(x=>x.id===id); if(r) r.status=st; render() },
  async repReply(b){ const id=+b.dataset.id, ta=document.getElementById('hwaRep'+id); if(!ta) return; const v=ta.value.trim().slice(0,1000);
    const r=RP.rows.find(x=>x.id===id), patch={reply:v||null,replied_at:v?new Date().toISOString():null}; if(v&&r&&r.status==='new') patch.status='check';
    const {error}=await HW.sb.from('hw_reports').update(patch).eq('id',id); if(error) return toast('실패: '+error.message); if(r) Object.assign(r,patch); toast(v?'답변을 저장했어요 — 유저의 「내 제보」에 보여요':'답변을 지웠어요'); render() },
  async repDel(b){ const id=+b.dataset.id; const ok=await dialog(`<h3>제보 삭제</h3><p class="hwa-p">이 제보를 지울까요? 되돌릴 수 없어요.</p><div class="hwa-dlg-acts"><button class="hwa-btn" data-dlg="cancel">취소</button><button class="hwa-btn danger" data-dlg="ok">삭제</button></div>`); if(!ok) return;
    const {error}=await HW.sb.from('hw_reports').delete().eq('id',id); if(error) return toast('실패: '+error.message); RP.rows=RP.rows.filter(x=>x.id!==id); render() },
  closePanel(){ togglePanel(false) },
  edit(){ setEdit(!HW.editMode) },
  async pick(b){ const v=await pickMedia(b.dataset.kind||'image',getPath(b.dataset.f),{off:!!b.dataset.off}); if(v==null) return; setPath(b.dataset.f,v); commitPath(b.dataset.f); render() },
  clearMedia(b){ setPath(b.dataset.f,''); commitPath(b.dataset.f); render() },
  move(b){ const L=listOf(b.dataset.list), i=+b.dataset.i, j=i+(+b.dataset.d); if(!L||j<0||j>=L.length) return; [L[i],L[j]]=[L[j],L[i]]; commitPath(b.dataset.list); render() },
  async del(b){ const L=listOf(b.dataset.list), i=+b.dataset.i; if(!L) return; if(!await aconfirm(`이 ${b.dataset.what}을(를) 삭제할까요?`,'삭제',true)) return; L.splice(i,1); commitPath(b.dataset.list); render() },
  go(b){ API.go(b.dataset.go) },
  /* 홈 */
  exportJson(){ const blob=new Blob([JSON.stringify({...C(),_rev:undefined},null,1)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='content.json'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000); toast('content.json을 내려받았습니다') },
  async importJson(){ const [f]=await pickFiles('.json,application/json'); if(!f) return; try{ const d=JSON.parse(await f.text()); if(!await aconfirm('가져온 파일로 현재 콘텐츠 전체를 바꿉니다. 계속할까요?','바꾸기',true)) return; HW.content=HW.normalize(d); HW.commit(); render(); toast('가져오기 완료') }catch(e){ toast('JSON을 읽지 못했습니다: '+e.message) } },
  async resetAll(){ if(!await aconfirm('텍스트·메뉴·상점·아카이브·공지·스토리·이미지 지정·BGM 지정을 모두 처음 상태로 되돌립니다.\n올린 파일 라이브러리는 남겨 둡니다.','모두 되돌리기',true)) return; const media=C().media; HW.content=HW.normalize({media}); HW.commit(); render(); toast('처음 상태로 되돌렸습니다') },
  async discardDraft(){ if(!await aconfirm('이 브라우저에 저장된 수정 내용을 지우고 배포된 content.json 상태로 다시 불러옵니다.','지우기',true)) return; await HW.idb.del('draft'); localStorage.removeItem('hw-local-draft'); location.reload() },
  logout(){ HW.logout() },
  saveNow(){ HW.saveNow() },
  /* 텍스트 */
  txReset(b){ setText(b.dataset.k,null); render() },
  txRescan(){ render() },
  /* 메뉴 */
  async addPage(){ const name=await aprompt('새 메뉴 만들기','메뉴 이름'); if(!name) return; const id=uid('p'); C().pages[id]={title:name,eyebrow:'NEW PAGE',lead:'',blocks:[{type:'text',text:'여기에 내용을 적어 주세요. 편집 모드에서 글자를 클릭해 바로 고칠 수도 있습니다.'}]}; ensureRoot('nav').push([id,name]); A.page=id; HW.commit(['pages','nav']); render(); toast(`「${name}」 메뉴를 추가했습니다`) },
  navAdd(b){ ensureRoot('nav').push([b.dataset.k,b.dataset.l]); C().navOff=(C().navOff||[]).filter(x=>x!==b.dataset.k); commitRoot('nav'); render() },
  async navDel(b){ const nav=ensureRoot('nav'), i=+b.dataset.i, [k,l]=nav[i];
    if(/^p_/.test(k)){ const r=await dialog(`<p class="hwa-dlg-msg">「${esc(l)}」 메뉴를 삭제합니다.</p><div class="hwa-dlg-acts"><button class="hwa-btn" data-dlg="cancel">취소</button><button class="hwa-btn" data-dlg="hide">메뉴에서만 빼기</button><button class="hwa-btn danger" data-dlg="all">페이지까지 삭제</button></div>`); if(!r) return; nav.splice(i,1); if(r==='all'){ delete C().pages[k]; if(A.page===k) A.page=null } HW.commit(['pages','nav']) }
    else { if(!await aconfirm(`「${l}」 메뉴를 숨깁니다. (화면은 그대로 있으며 아래에서 다시 추가할 수 있습니다)`,'숨기기')) return; nav.splice(i,1); C().navOff=[...new Set([...(C().navOff||[]),k])]; commitRoot('nav') }
    render() },
  pageSel(b){ A.page=b.dataset.p; render() },
  async pageDel(b){ const id=b.dataset.p; if(!await aconfirm('이 페이지를 삭제할까요? 메뉴에서도 빠집니다.','삭제',true)) return; delete C().pages[id]; const nav=ensureRoot('nav'); const i=nav.findIndex(x=>x[0]===id); if(i>=0) nav.splice(i,1); if(A.page===id) A.page=null; HW.commit(['pages','nav']); render() },
  blockAdd(b){ const p=C().pages[A.page]; if(!p) return; const t=b.dataset.type; const def={heading:{text:'소제목'},text:{text:'내용을 입력하세요.'},image:{img:'',cap:''},audio:{src:'',title:''},letter:{label:'편지 병 열어보기',from:'FROM. 이름 모를 여행자',title:'바다 건너 온 편지',body:'안녕, 이 편지를 줍게 될 누군가에게.\n\n이곳에 편지 내용을 적어 주세요.'},button:{label:'로비로 가기',go:'lobby'},divider:{}}[t]; (p.blocks=p.blocks||[]).push({type:t,...def}); A.open.add(`blk-${A.page}-${p.blocks.length-1}`); commitRoot('pages'); render() },
  pagePreview(){ if(A.page) API.go(A.page) },
  letterPreview(b){ if(document.body.dataset.screen!=='cpage'||HW.curPage!==A.page) API.go(A.page); setTimeout(()=>HW.openLetter(A.page,+b.dataset.i),60) },
  /* 상점 */
  async shopCatAdd(){ const n=await aprompt('상점 분류 추가','분류 이름'); if(!n) return; const s=ensureRoot('shop'); if(s.cats.includes(n)) return toast('이미 있는 분류입니다'); const at=s.cats.indexOf('판매'); at>=0?s.cats.splice(at,0,n):s.cats.push(n); A.shopCat=n; commitRoot('shop'); render() },
  async shopCatDel(b){ const s=ensureRoot('shop'), c=s.cats[+b.dataset.i], n=s.items.filter(p=>p.cat===c).length;
    if(!await aconfirm(`「${c}」 분류를 삭제합니다.${n?`\n이 분류의 상품 ${n}개도 함께 삭제됩니다. (남기려면 먼저 상품의 분류를 바꾸세요)`:''}`,'삭제',true)) return;
    s.cats.splice(+b.dataset.i,1); s.items=s.items.filter(p=>p.cat!==c); commitRoot('shop'); render() },
  shopItemAdd(){ const s=ensureRoot('shop'); const cat=A.shopCat&&!['추천','판매'].includes(A.shopCat)?A.shopCat:(s.cats.find(c=>!['추천','판매'].includes(c))||'재료'); if(!s.cats.includes(cat)) s.cats.push(cat); s.items.push({n:'새 상품',cat,item:'회복 물약',qty:1,cost:100,cur:'gold'}); A.open.add('shop-'+(s.items.length-1)); commitRoot('shop'); render() },
  shopDeal(b){ const s=ensureRoot('shop'), i=+b.dataset.i; s.items.forEach((p,j)=>{ if(j===i) p.deal=!p.deal; else delete p.deal }); commitRoot('shop'); render() },
  shopType(b){},
  /* 아카이브 */
  arSel(b){ A.arTab=+b.dataset.i; render() },
  async arTabAdd(){ const n=await aprompt('아카이브 분류 추가','분류 이름'); if(!n) return; const a=ensureRoot('archive'); a.push({name:n,items:[]}); A.arTab=a.length-1; commitRoot('archive'); render() },
  arItemAdd(){ const a=ensureRoot('archive'), t=a[A.arTab]; if(!t) return; t.items.push({name:'새 항목',type:'',found:'',place:'',desc:'',quote:''}); A.open.add(`ar-${A.arTab}-${t.items.length-1}`); commitRoot('archive'); render() },
  /* 공지 */
  async ntCatAdd(){ const n=await aprompt('공지 분류 추가','분류 이름'); if(!n) return; const N=ensureRoot('notices'); if(N.cats.includes(n)) return; N.cats.push(n); commitRoot('notices'); render() },
  async ntCatDel(b){ const N=ensureRoot('notices'), c=N.cats[+b.dataset.i], n=N.posts.filter(p=>p.cat===c).length; if(!await aconfirm(`「${c}」 분류를 삭제합니다.${n?`\n이 분류의 공지 ${n}개도 함께 삭제됩니다.`:''}`,'삭제',true)) return; N.cats.splice(+b.dataset.i,1); N.posts=N.posts.filter(p=>p.cat!==c); commitRoot('notices'); render() },
  ntAdd(){ const N=ensureRoot('notices'); const d=new Date(); N.posts.unshift({id:Date.now().toString(36),cat:N.cats[0]||'공지',t:'새 공지',d:`${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`,body:''}); A.open.add('nt-0'); commitRoot('notices'); render() },
  ntOpen(){ API.open('notice') },
  async ntPing(){ const N=ensureRoot('notices'); if(!N.posts.length) return; if(!await aconfirm(`「${N.posts[0].t}」 공지를 모든 사람 화면에 다시 띄울까요?`)) return; N.posts[0].id=Date.now().toString(36); commitRoot('notices'); toast('알림을 보냈어요 — 접속 중인 사람 화면에 곧 떠요'); render() },
  /* 스토리 */
  stSub(b){ A.stSub=b.dataset.s; render() },
  stChSel(b){ A.stCh=+b.dataset.id; render() },
  stChAdd(b){ const S=ensureRoot('story'); const id=S.reduce((m,c)=>Math.max(m,+c.id||0),0)+1, k=(b&&b.dataset.kind)||'main'; const td=new Date(Date.now()+9*3600e3), d0=td.toISOString().slice(0,10), d1=new Date(td.getTime()+14*864e5).toISOString().slice(0,10);
    S.push({id,t:k==='side'?'새 사이드 스토리':k==='event'?'새 이벤트 스토리':'새 챕터',q:'— 한 줄 인용구',syn:'줄거리를 적어 주세요.',eps:[],...(k==='main'?{}:{kind:k}),...(k==='event'?{from:d0,until:d1}:{})}); A.stCh=id; commitRoot('story'); render() },
  stEpAdd(b){ const S=ensureRoot('story'), c=S.find(x=>x.id===A.stCh); if(!c) return; const n=(c.eps||[]).reduce((m,e)=>Math.max(m,+(String(e.id).split('-')[1])||0),0)+1; const type=b.dataset.type||'story';
    const ep={id:`${c.id}-${n}`,type,t:'새 에피소드',sum:'에피소드 요약',bg:'plaza'}; if(type==='story') ep.lines=[{s:'',t:'이야기가 시작된다.'}]; else { ep.co=0; ep.pre=[{s:'',t:'전투 전 대사'}]; ep.post=[{s:'',t:'전투 후 대사'}] }
    (c.eps=c.eps||[]).push(ep); A.open.add('ep-'+ep.id); commitRoot('story'); render() },
  stPreview(b){ togglePanel(false); API.go('story'); setTimeout(()=>API.stPlay(b.dataset.id,b.dataset.mode||undefined,true),80) },
  async castAdd(){ const n=await aprompt('등장인물 추가','이름 (대사의 화자 이름과 같아야 합니다)'); if(!n) return; const c=ensureRoot('cast'); if(c[n]) return toast('이미 있는 이름입니다'); c[n]={role:''}; commitRoot('cast'); render() },
  async castDel(b){ if(!await aconfirm(`「${b.dataset.k}」을(를) 등장인물에서 삭제할까요? (대사는 남습니다)`,'삭제',true)) return; delete ensureRoot('cast')[b.dataset.k]; commitRoot('cast'); render() },
  async bgAdd(){ const k=await aprompt('새 배경 추가','배경 키 (영문/숫자, 예: beach)'); if(!k) return; if(!/^[a-z0-9_-]+$/i.test(k)) return toast('영문·숫자·_-만 쓸 수 있습니다'); const v=await pickMedia('image','',{none:false}); if(!v) return; C().bgs[k]=v; commitRoot('bgs'); render() },
  bgReset(b){ delete C().bgs[b.dataset.k]; commitRoot('bgs'); render() },
  async insertTok(b){ const ta=b.closest('.hwa-script').querySelector('textarea'); let tok='';
    if(b.dataset.tok==='img'){ const v=await pickMedia('image','',{off:true,noneLabel:'이미지 끄기'}); if(v==null) return; tok=`[이미지 ${v===''||v==='off'?'끄기':v}]` }
    else if(b.dataset.tok==='bgm'){ const v=await pickMedia('audio','',{off:true,noneLabel:'BGM 원래대로'}); if(v==null) return; tok=`[BGM ${v==='off'?'끄기':v===''?'원래대로':v}]` }
    else if(b.dataset.tok==='bg'){ tok='[배경 forest]' } else if(b.dataset.tok==='choice'){ tok='[선택]\n* 첫 번째 선택지 = flag:a\n  하루: 선택 후 대사\n* 두 번째 선택지 = flag:b\n  : 내레이션\n[/선택]' }
    const p=ta.selectionStart||ta.value.length; const pre=ta.value.slice(0,p), post=ta.value.slice(p); ta.value=pre+(pre&&!pre.endsWith('\n')?'\n':'')+tok+'\n'+post; ta.dispatchEvent(new Event('change',{bubbles:true})) },
  /* 이미지 */
  async imgUpload(){ const f=await pickFiles('image/*',true); if(f.length){ await uploadFiles(f,'image'); render() } },
  imgReplace(b){ replaceMedia(b.dataset.id) },
  imgDel(b){ deleteMedia(b.dataset.id) },
  async builtinSet(b){ const v=await pickMedia('image',C().builtin[b.dataset.k],{none:false}); if(!v) return; C().builtin[b.dataset.k]=v; commitRoot('builtin'); render() },
  builtinNone(b){ C().builtin[b.dataset.k]='none'; commitRoot('builtin'); render() },
  builtinReset(b){ delete C().builtin[b.dataset.k]; commitRoot('builtin'); render() },
  elimgDel(b){ delete C().elimg[b.dataset.k]; commitRoot('elimg'); render() },
  /* 사운드 */
  async sndUpload(){ const f=await pickFiles('audio/*,.mp3',true); if(f.length){ await uploadFiles(f,'audio'); render() } },
  sndPlay(b){ const u=HW.mediaUrl(b.dataset.id); if(!PV.el.paused&&PV.id===b.dataset.id){ PV.el.pause(); return } PV.id=b.dataset.id; PV.el.src=u; PV.el.volume=.8; PV.el.play().catch(()=>toast('재생할 수 없는 파일입니다')) },
  sndReplace(b){ replaceMedia(b.dataset.id) },
  sndDel(b){ if(PV.id===b.dataset.id) PV.el.pause(); deleteMedia(b.dataset.id) },
  /* 유저 */
  usersRefresh(){ loadUsers(true) },
  kick(b){ kickDialog(b.dataset.u,b.dataset.n) },
  async unban(b){ if(!await aconfirm(`「${b.dataset.n}」의 제한을 해제할까요?`,'해제')) return; const {error}=await HW.sb.from('hw_bans').delete().eq('user_id',b.dataset.u); if(error) toast('해제 실패: '+error.message); else { toast('제한을 해제했습니다'); loadUsers(true) } }
};
/* 미리듣기 플레이어 (사운드 탭) */
const PV={el:new Audio(),id:null};
['play','pause','ended'].forEach(ev=>PV.el.addEventListener(ev,()=>$$('[data-a="sndPlay"]').forEach(b=>{ const on=b.dataset.id===PV.id&&!PV.el.paused; b.textContent=on?'■':'▶'; b.classList.toggle('on',on) })));

/* ---------------- 텍스트 사전 ---------------- */
function setText(key,val){
  const t=C().texts; key=String(key).trim(); if(!key) return;
  if(val==null||val.trim()===key||val.trim()==='') delete t[key]; else t[key]=val;
  HW.commit(['texts']);
}
/* 분류 이름 바꾸기 (상품/공지가 그 분류를 따라가도록) */
function renameCat(kind,i,name){
  if(!name) return render();
  if(kind==='shop'){ const s=ensureRoot('shop'), old=s.cats[i]; if(old===name) return; if(['추천','판매'].includes(old)){ toast('「추천」·「판매」는 특수 분류라 이름을 바꿀 수 없습니다. (텍스트 편집으로 표시 이름만 바꿀 수 있어요)'); return render() } if(s.cats.includes(name)){ toast('이미 있는 이름입니다'); return render() } s.cats[i]=name; s.items.forEach(p=>{ if(p.cat===old) p.cat=name }); if(A.shopCat===old) A.shopCat=name; commitRoot('shop') }
  if(kind==='notice'){ const N=ensureRoot('notices'), old=N.cats[i]; if(N.cats.includes(name)){ toast('이미 있는 이름입니다'); return render() } N.cats[i]=name; N.posts.forEach(p=>{ if(p.cat===old) p.cat=name }); commitRoot('notices') }
  render();
}

/* =====================================================
   탭 렌더러
===================================================== */
const R={};
function homeStat(){
  const s=HW.status, local=HW.localAdmin||!HW.online;
  return `<div class="hwa-kv"><span>모드</span><b>${local?'로컬 모드 — 이 브라우저에 저장':'Supabase — 저장 즉시 모든 접속자에게 반영'}</b>
    <span>저장 상태</span><b class="st-${s.state}">${s.state==='saved'?'저장됨 · '+s.at.toLocaleTimeString('ko-KR'):s.state==='error'?'실패: '+esc(s.msg):s.state==='idle'?'변경 없음':'저장 중…'}</b>
    <span>콘텐츠 출처</span><b>${esc({supabase:'Supabase DB','supabase-empty':'Supabase (아직 저장 전)','fallback':'content.json (Supabase 연결 실패)','local-draft':'이 브라우저의 초안','content.json':'content.json',default:'기본값'}[HW.source]||HW.source||'-')}</b>
    ${HW.loadError?`<span>오류</span><b class="st-error">${esc(HW.loadError)}</b>`:''}</div>`;
}
R.home=()=>{
  const local=HW.localAdmin||!HW.online;
  return sec('상태',`<div id="hwaHomeStat">${homeStat()}</div>${HW.status.state==='error'?`<button class="hwa-btn pri" data-a="saveNow">다시 저장</button>`:''}`)
  +sec('점검 모드',`<p class="hwa-p">켜면 <b>관리자가 아닌 모든 접속자</b>의 화면이 바로 점검 안내로 덮이고, 끄면 자동으로 사라져요. 관리자는 계속 이용할 수 있어요.</p>
    ${fChk('maint.on',(C().maint||{}).on,'점검 모드 켜기')}${(C().maint||{}).on?'<p class="hwa-p" style="color:#c0392b"><b>지금 점검 중이에요.</b> 일반 유저는 게임을 이용할 수 없어요.</p>':''}
    ${row('안내 문구',fTa('maint.msg',(C().maint||{}).msg,'비우면: 더 나은 HELLO WORLD를 위해 점검하고 있어요. 잠시 후 다시 접속해 주세요.',3))}
    ${row('예상 종료',fIn('maint.until',(C().maint||{}).until,'예: 오늘 오후 6시'),'비우면 표시하지 않아요')}`)
  +sec('바로 수정하기',`<p class="hwa-p">화면 아래 왼쪽의 <b>✎ 편집 모드</b>를 켜고 화면에서 글자나 그림을 클릭하면 그 자리에서 바로 고칠 수 있어요. 창(모달)이나 편지 병 속 글은 편집 모드를 끈 채 먼저 열고 → 편집 모드를 켠 뒤 클릭하세요. 편집 모드가 꺼져 있어도 <kbd>Alt</kbd>+클릭으로 고칠 수 있습니다.</p>
    <button class="hwa-btn pri" data-a="edit">${HW.editMode?'편집 모드 끄기':'편집 모드 켜기'}</button>`)
  +sec(local?'배포 (로컬 모드)':'백업',`<p class="hwa-p">${local?'로컬 모드의 수정은 이 브라우저에만 저장됩니다. 모두에게 보이게 하려면 <b>content.json 내보내기</b> → GitHub 저장소의 같은 이름 파일을 교체해 올리세요.':'모든 콘텐츠를 파일로 내려받아 보관하거나, 다른 사이트로 옮길 때 쓰세요.'}</p>
    <div class="hwa-acts"><button class="hwa-btn pri" data-a="exportJson">content.json 내보내기</button><button class="hwa-btn" data-a="importJson">가져오기</button>${local?`<button class="hwa-btn ghost" data-a="discardDraft">이 브라우저 초안 지우기</button>`:''}</div>`)
  +sec('누적 데미지',`<p class="hwa-p">협력 전투 화면의 「누적 데미지」 순위를 모든 플레이어 0으로 되돌려요 (시즌 초기화). 되돌릴 수 없어요. SQL 21번이 필요해요.</p><div class="hwa-acts"><button class="hwa-btn danger" data-a="dmgReset">누적 데미지 전체 초기화</button></div>`)
  +sec('초기화',`<div class="hwa-acts"><button class="hwa-btn danger" data-a="resetAll">모든 수정 되돌리기</button><button class="hwa-btn ghost" data-a="logout">로그아웃</button></div>`);
};
/* 텍스트 */
function screenTexts(){
  const roots=[...$$('.screen.on'),...$$('.layer.on'),$('#chat.on'),$('#hwLetter:not([hidden])')].filter(Boolean);
  const seen=new Map();
  for(const r of roots){ const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT); let n;
    while((n=w.nextNode())){ const p=n.parentElement; if(!p||p.closest(HW.text.skipSel)||!p.getClientRects().length) continue;
      const k=HW.text.origOf(n).trim(); if(!k||k.length>400||/^[\d\s.,:/%×+\-—·()]+$/.test(k)) continue; if(!seen.has(k)) seen.set(k,1) } }
  return [...seen.keys()];
}
R.text=()=>{
  const t=C().texts, edited=Object.keys(t), cur=screenTexts().slice(0,400);
  return `<div class="hwa-sticky">${search('텍스트 검색')}</div>`
  +sec(`이 화면의 텍스트 <em>${cur.length}</em>`,`<p class="hwa-p">지금 보이는 화면(열린 창 포함)의 글자입니다. 고친 뒤 칸 밖을 누르면 저장돼요. 같은 문구는 사이트 전체에서 함께 바뀝니다. 스토리 대사·공지·상품·아카이브 글은 각 탭(또는 편집 모드 클릭)에서 고치세요.</p>
    <div class="hwa-txl">${cur.map(k=>`<div class="hwa-tx" data-row><small>${esc(k)}</small>${k.length>40?`<textarea class="hwa-in" rows="2" data-tx="${esc(k)}">${esc(t[k]??k)}</textarea>`:`<input class="hwa-in" data-tx="${esc(k)}" value="${esc(t[k]??k)}">`}</div>`).join('')||'<p class="hwa-mut">표시된 텍스트가 없습니다.</p>'}</div>`,`<button class="hwa-btn sm" data-a="txRescan">다시 읽기</button>`)
  +sec(`수정한 텍스트 <em>${edited.length}</em>`,edited.length?`<div class="hwa-txl">${edited.map(k=>`<div class="hwa-tx" data-row><small>원문: ${esc(k)}</small><div class="hwa-line"><input class="hwa-in" data-tx="${esc(k)}" value="${esc(t[k])}"><button class="hwa-btn sm ghost" data-a="txReset" data-k="${esc(k)}">원래대로</button></div></div>`).join('')}</div>`:'<p class="hwa-mut">아직 수정한 텍스트가 없습니다.</p>');
};
/* 메뉴 · 페이지 */
R.menu=()=>{
  const nav=C().nav||API.snapshot('nav'), keys=new Set(nav.map(x=>x[0]));
  const def=API.defaults.nav, addable=[...def.filter(([k])=>!keys.has(k)),...Object.keys(SCREEN_NAMES).filter(k=>!['title','cpage','battle'].includes(k)&&!keys.has(k)&&!def.some(d=>d[0]===k)).map(k=>[k,SCREEN_NAMES[k]]),...Object.entries(C().pages).filter(([k])=>!keys.has(k)).map(([k,p])=>[k,p.title||'페이지'])];
  const pages=Object.entries(C().pages);
  if(A.page&&!C().pages[A.page]) A.page=null;
  return sec('상단 메뉴 (카테고리)',`<p class="hwa-p">이름을 바꾸거나 순서를 옮기고, 필요 없는 메뉴는 숨길 수 있어요. 새 메뉴를 만들면 글·이미지·오디오·편지 병을 넣을 수 있는 페이지가 생깁니다.</p>
    <div class="hwa-list">${nav.map(([k,l],i)=>`<div class="hwa-li" data-row><span class="hwa-badge ${/^p_/.test(k)?'pg':''}">${k==='@notice'?'공지 창':/^p_/.test(k)?'페이지':esc(SCREEN_NAMES[k]||k)}</span>${fIn(`nav.${i}.1`,l)}${moveBtns('nav',i,nav.length)}<button class="hwa-ib del" data-a="navDel" data-i="${i}" aria-label="삭제">✕</button></div>`).join('')}</div>
    <div class="hwa-acts"><button class="hwa-btn pri" data-a="addPage">+ 새 메뉴(페이지) 만들기</button></div>
    ${addable.length?`<div class="hwa-sub">숨긴 메뉴 · 다른 화면 추가</div><div class="hwa-chips">${addable.map(([k,l])=>`<button class="hwa-chip" data-a="navAdd" data-k="${esc(k)}" data-l="${esc(l)}">+ ${esc(l)}</button>`).join('')}</div>`:''}`)
  +sec(`페이지 <em>${pages.length}</em>`,pages.length?`<div class="hwa-list">${pages.map(([k,p])=>`<div class="hwa-li ${A.page===k?'on':''}"><button class="hwa-lnk" data-a="pageSel" data-p="${k}">${esc(p.title||'(제목 없음)')}</button><span class="hwa-mut">${(p.blocks||[]).length}블록</span><button class="hwa-btn sm" data-a="go" data-go="${k}">보기</button><button class="hwa-ib del" data-a="pageDel" data-p="${k}" aria-label="삭제">✕</button></div>`).join('')}</div>`:'<p class="hwa-mut">아직 만든 페이지가 없습니다.</p>')
  +(A.page?pageEditor(A.page):'');
};
function pageEditor(id){
  const p=C().pages[id], P=`pages.${id}`, bl=p.blocks||[];
  const TYPE={heading:'소제목',text:'본문',image:'이미지',audio:'오디오(mp3)',letter:'편지 병',button:'이동 버튼',divider:'구분선'};
  return sec(`페이지 편집 · ${esc(p.title||'')}`,
    row('작은 머리글',fIn(`${P}.eyebrow`,p.eyebrow,'PAGE'))+row('제목',fIn(`${P}.title`,p.title))+row('소개 문장',fTa(`${P}.lead`,p.lead,'(선택)',2))
    +row('페이지 BGM',fMedia(`${P}.bgm`,p.bgm,'audio',{off:true,emptyLabel:'기본 BGM'}))
    +`<div class="hwa-sub">블록</div>`
    +bl.map((b,i)=>{ const B=`${P}.blocks.${i}`; let body='';
      if(b.type==='heading') body=row('글',fIn(`${B}.text`,b.text));
      if(b.type==='text') body=row('글',fTa(`${B}.text`,b.text,'',6),'빈 줄로 문단을 나눕니다');
      if(b.type==='image') body=row('이미지',fMedia(`${B}.img`,b.img))+row('설명',fIn(`${B}.cap`,b.cap,'(선택)'));
      if(b.type==='audio') body=row('파일',fMedia(`${B}.src`,b.src,'audio'))+row('제목',fIn(`${B}.title`,b.title,'(비우면 파일 이름)'));
      if(b.type==='letter') body=row('병 문구',fIn(`${B}.label`,b.label))+row('보낸 이',fIn(`${B}.from`,b.from))+row('편지 제목',fIn(`${B}.title`,b.title))+row('편지 내용',fTa(`${B}.body`,b.body,'',7))+row('편지 그림',fMedia(`${B}.img`,b.img))+`<button class="hwa-btn sm" data-a="letterPreview" data-i="${i}">편지 열어 보기</button>`;
      if(b.type==='button') body=row('버튼 글',fIn(`${B}.label`,b.label))+row('이동할 곳',fSel(`${B}.go`,b.go,goOpts()));
      if(b.type==='divider') body='<p class="hwa-mut">가로 구분선</p>';
      return `<div class="hwa-blk"><div class="hwa-blk-h"><b>${i+1}. ${TYPE[b.type]||b.type}</b><span class="hwa-mut">${esc((b.text||b.label||b.title||b.cap||'').slice(0,24))}</span>${moveBtns(`${P}.blocks`,i,bl.length)}${delBtn(`${P}.blocks`,i,'블록')}</div>${body}</div>` }).join('')
    +`<div class="hwa-sub">블록 추가</div><div class="hwa-chips">${Object.entries(TYPE).map(([k,l])=>`<button class="hwa-chip" data-a="blockAdd" data-type="${k}">+ ${l}</button>`).join('')}</div>
    <div class="hwa-acts"><button class="hwa-btn" data-a="pagePreview">페이지로 이동</button></div>`);
}
/* 상점 */
R.shop=()=>{
  const s=C().shop||API.snapshot('shop'), cats=s.cats, furn=API.furnKeys();
  const realCats=cats.filter(c=>!['추천','판매'].includes(c));
  if(A.shopCat&&!cats.includes(A.shopCat)) A.shopCat='';
  const items=s.items.map((p,i)=>[p,i]).filter(([p])=>!A.shopCat||(A.shopCat==='추천'?p.rec:p.cat===A.shopCat));
  const kind=p=>p.wall?'wall':p.floor?'floor':p.bundle?'bundle':p.furn?'furn':'item';
  return sec('상점 분류 (카테고리)',`<div class="hwa-list">${cats.map((c,i)=>`<div class="hwa-li" data-row>${['추천','판매'].includes(c)?`<span class="hwa-badge">특수</span><span class="hwa-fixed">${esc(c)}</span>`:`<input class="hwa-in" data-ren="shop" data-i="${i}" value="${esc(c)}">`}<span class="hwa-mut">${c==='추천'?s.items.filter(p=>p.rec).length:c==='판매'?'':s.items.filter(p=>p.cat===c).length}</span>${moveBtns('shop.cats',i,cats.length)}<button class="hwa-ib del" data-a="shopCatDel" data-i="${i}" aria-label="삭제">✕</button></div>`).join('')}</div>
    <div class="hwa-acts"><button class="hwa-btn" data-a="shopCatAdd">+ 분류 추가</button></div>
    ${row('특가 할인율',`<div class="hwa-line" style="margin:0"><input class="hwa-in sm" type="number" min="0" max="95" data-f="shop.dealOff" data-t="pct" value="${Math.round((s.dealOff??.3)*100)}"> %</div>`,'상품 상세에서 「오늘의 특가」로 지정한 상품 하나에 적용')}`)
  +sec(`상품 <em>${items.length}</em>`,`<div class="hwa-line">${search('상품 검색')}<select class="hwa-in sm" data-chg="shopFilter"><option value="">전체 분류</option>${cats.filter(c=>c!=='판매').map(c=>`<option ${c===A.shopCat?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
    ${items.map(([p,i])=>{ const P=`shop.items.${i}`, k=kind(p);
      return det(`shop-${i}`,`${p.img?thumb(p.img,'sm'):'<span class="hwa-th none sm">·</span>'}<b>${esc(p.n)}</b><span class="hwa-mut">${esc(p.cat)} · ${(p.cost||0).toLocaleString('ko-KR')} 글라디</span>${p.deal?'<span class="hwa-badge pg">특가</span>':''}${p.rec?'<span class="hwa-badge">추천</span>':''}`,
        row('이름',fIn(`${P}.n`,p.n))+row('분류',fSel(`${P}.cat`,p.cat,realCats.map(c=>[c,c])))+row('가격 (글라디)',fIn(`${P}.cost`,p.cost,'','number'))+row('구매 제한',fIn(`${P}.limit`,p.limit??'','없음','number'),'0 또는 비우면 무제한')
        +(k==='item'?row('지급 아이템',fIn(`${P}.item`,p.item,'인벤토리 아이템 이름'))+row('수량',fIn(`${P}.qty`,p.qty??1,'','number')):'')
        +(k==='furn'?row('가구',fSel(`${P}.furn`,p.furn,furn.map(f=>[f,f])),'하우징 보관함에 들어가는 가구'):'')
        +(k==='bundle'?row('패키지 구성',`<textarea class="hwa-in mono" rows="3" data-json="${P}.bundle">${esc(JSON.stringify(p.bundle))}</textarea>`,'{"furn":{"의자":2},"item":{"목재":10}} 형식'):'')
        +(k==='wall'||k==='floor'?row('종류',`<span class="hwa-mut">하우징 ${k==='wall'?'벽지':'바닥'} (${esc(p.wall||p.floor)})</span>`):'')
        +row('이미지',fMedia(`${P}.img`,p.img),'비우면 기본 그림')
        +`<div class="hwa-line">${fChk(`${P}.rec`,p.rec,'추천에 표시')}<button class="hwa-btn sm ${p.deal?'pri':''}" data-a="shopDeal" data-i="${i}">${p.deal?'특가 해제':'오늘의 특가로 지정'}</button></div>
        <div class="hwa-line end">${moveBtns('shop.items',i,s.items.length)}${delBtn('shop.items',i,'상품')}</div>`) }).join('')||'<p class="hwa-mut">상품이 없습니다.</p>'}
    <div class="hwa-acts"><button class="hwa-btn pri" data-a="shopItemAdd">+ 상품 추가</button><button class="hwa-btn" data-a="go" data-go="shop">상점 화면 보기</button></div>`);
};
ACT.shopFilter=el=>{ A.shopCat=el.value; render() };
/* 아카이브 */
R.archive=()=>{
  const a=C().archive||API.snapshot('archive'); if(A.arTab>=a.length) A.arTab=0; const t=a[A.arTab];
  return sec('아카이브 분류 (카테고리)',`<div class="hwa-list">${a.map((x,i)=>`<div class="hwa-li ${i===A.arTab?'on':''}" data-row><button class="hwa-ib" data-a="arSel" data-i="${i}" aria-label="선택">${i===A.arTab?'●':'○'}</button>${fIn(`archive.${i}.name`,x.name)}<span class="hwa-mut">${x.items.length}</span>${moveBtns('archive',i,a.length)}${delBtn('archive',i,'분류(항목 포함)')}</div>`).join('')}</div>
    <div class="hwa-acts"><button class="hwa-btn" data-a="arTabAdd">+ 분류 추가</button></div>`)
  +(t?sec(`「${esc(t.name)}」 항목 <em>${t.items.length}</em>`,search('항목 검색')+t.items.map((it,i)=>{ const P=`archive.${A.arTab}.items.${i}`;
      return det(`ar-${A.arTab}-${i}`,`${it.img?thumb(it.img,'sm'):'<span class="hwa-th none sm">·</span>'}<b>${esc(it.name)}</b>${it.locked?'<span class="hwa-badge">잠김</span>':''}`,
        row('이름',fIn(`${P}.name`,it.name))+row('분류 표시',fIn(`${P}.type`,it.type,t.name))+row('최초 발견',fIn(`${P}.found`,it.found,'챕터 0-0'))+row('장소',fIn(`${P}.place`,it.place,'지역명'))
        +row('설명',fTa(`${P}.desc`,it.desc,'',4))+row('대표 문장',fIn(`${P}.quote`,it.quote))+row('일러스트',fMedia(`${P}.img`,it.img))
        +`<div class="hwa-line">${fChk(`${P}.locked`,it.locked,'잠김(미해금)으로 표시')}</div><div class="hwa-line end">${moveBtns(`archive.${A.arTab}.items`,i,t.items.length)}${delBtn(`archive.${A.arTab}.items`,i,'항목')}</div>`) }).join('')
    +`<div class="hwa-acts"><button class="hwa-btn pri" data-a="arItemAdd">+ 항목 추가</button><button class="hwa-btn" data-a="go" data-go="archive">아카이브 보기</button></div>`):'');
};
/* 공지 */
R.notice=()=>{
  const N=C().notices||API.snapshot('notices');
  return sec('공지 분류 (카테고리)',`<div class="hwa-list">${N.cats.map((c,i)=>`<div class="hwa-li" data-row><input class="hwa-in" data-ren="notice" data-i="${i}" value="${esc(c)}"><span class="hwa-mut">${N.posts.filter(p=>p.cat===c).length}</span>${moveBtns('notices.cats',i,N.cats.length)}<button class="hwa-ib del" data-a="ntCatDel" data-i="${i}" aria-label="삭제">✕</button></div>`).join('')}</div>
    <div class="hwa-acts"><button class="hwa-btn" data-a="ntCatAdd">+ 분류 추가</button></div>`)
  +sec(`공지 글 <em>${N.posts.length}</em>`,search('공지 검색')+N.posts.map((p,i)=>{ const P=`notices.posts.${i}`;
      return det(`nt-${i}`,`<span class="hwa-badge">${esc(p.cat)}</span><b>${esc(p.t)}</b><span class="hwa-mut">${esc(p.d||'')}</span>`,
        row('분류',fSel(`${P}.cat`,p.cat,N.cats.map(c=>[c,c])))+row('제목',fIn(`${P}.t`,p.t))+row('날짜',fIn(`${P}.d`,p.d,'2026.12.15'))+row('본문',fTa(`${P}.body`,p.body,'비우면 회색 줄(자리표시)로 보입니다',7))+row('배너 이미지',fMedia(`${P}.img`,p.img,'image'),'비우면 기본 배너')
        +`<div class="hwa-line end">${moveBtns('notices.posts',i,N.posts.length)}${delBtn('notices.posts',i,'공지')}</div>`) }).join('')
    +`<div class="hwa-acts"><button class="hwa-btn pri" data-a="ntAdd">+ 공지 쓰기</button><button class="hwa-btn" data-a="ntOpen">공지 창 열기</button><button class="hwa-btn" data-a="ntPing" ${N.posts.length?'':'disabled'}>맨 위 공지 알림 다시 보내기</button></div>
    <p class="hwa-mut" style="margin-top:8px">맨 위 공지는 모든 사람이 접속할 때마다 알림창으로 봐요. 새 공지를 올리면 입력을 멈추고 몇 초 뒤 지금 접속 중인 사람 화면에도 바로 떠요. 이미 확인한 접속자에게 다시 띄우려면 「알림 다시 보내기」를 누르세요.</p>`);
};
/* 스토리 */
R.story=()=>{
  const sub=`<div class="hwa-seg">${[['ep','챕터 · 에피소드'],['cast','등장인물'],['bg','배경']].map(([k,l])=>`<button class="${A.stSub===k?'on':''}" data-a="stSub" data-s="${k}">${l}</button>`).join('')}</div>`;
  if(A.stSub==='cast'){ const cast=C().cast||API.snapshot('cast');
    return sub+sec('등장인물',`<p class="hwa-p">대사의 화자 이름이 여기 이름과 같으면 이름표·역할·초상이 표시됩니다.</p>`+Object.entries(cast).map(([k,v])=>`<div class="hwa-blk" data-row><div class="hwa-blk-h"><b>${esc(k)}</b>${v.boss?'<span class="hwa-badge pg">보스</span>':''}<button class="hwa-ib del" data-a="castDel" data-k="${esc(k)}" aria-label="삭제">✕</button></div>${row('역할',fIn(`cast.${k}.role`,v.role))}${row('초상',fMedia(`cast.${k}.img`,v.img),'비우면 기본 엠블럼')}${fChk(`cast.${k}.boss`,v.boss,'보스로 표시')}</div>`).join('')
      +`<div class="hwa-acts"><button class="hwa-btn pri" data-a="castAdd">+ 등장인물 추가</button></div>`) }
  if(A.stSub==='bg'){ const keys=[...new Set([...Object.keys(API.ST_BG),...Object.keys(C().bgs)])];
    return sub+sec('스토리 배경',`<p class="hwa-p">에피소드·대사의 <code>[배경 키]</code>에 쓰는 이름입니다. 이미지를 지정하면 기본 사진 대신 쓰입니다.</p>`+keys.map(k=>{ const has=!!C().bgs[k]; const u=window.HW_bgUrl(k,API.ST_BG).replace(/^url\("?|"?\)$/g,'');
      return `<div class="hwa-li" data-row><span class="hwa-th" style="background-image:url('${esc(u)}')"></span><b class="hwa-key">${esc(k)}</b><span class="hwa-mut">${has?esc(mediaName(C().bgs[k])):'기본'}</span><button class="hwa-btn sm" data-a="pick" data-f="bgs.${esc(k)}" data-kind="image">변경</button>${has?`<button class="hwa-btn sm ghost" data-a="bgReset" data-k="${esc(k)}">기본값</button>`:''}</div>` }).join('')
      +`<div class="hwa-acts"><button class="hwa-btn pri" data-a="bgAdd">+ 새 배경</button></div>`) }
  const S=C().story||API.snapshot('story');
  if(A.stCh==null||!S.some(c=>c.id===A.stCh)) A.stCh=S[0]?S[0].id:null;
  const ci=S.findIndex(c=>c.id===A.stCh), c=S[ci];
  const bgOpts=[...new Set([...Object.keys(API.ST_BG),...Object.keys(C().bgs)])].map(k=>[k,k]);
  const coOpts=API.COOP.map((x,i)=>[i,`${x.n} (${x.type})`]);
  return sub+sec('챕터',`<div class="hwa-list">${S.map((x,i)=>`<div class="hwa-li ${x.id===A.stCh?'on':''}" data-row><button class="hwa-ib" data-a="stChSel" data-id="${x.id}">${x.id===A.stCh?'●':'○'}</button>${x.kind==='side'?'<span class="hwa-badge pg">사이드</span>':x.kind==='event'?`<span class="hwa-badge pg">이벤트${x.until?` ~${esc(String(x.until).slice(5))}`:''}</span>`:`<span class="hwa-badge">CH ${String(x.id).padStart(2,'0')}</span>`}<button class="hwa-lnk" data-a="stChSel" data-id="${x.id}">${esc(x.t)}</button>${x.lock?'<span class="hwa-badge">잠김</span>':''}${moveBtns('story',i,S.length)}${delBtn('story',i,'챕터(에피소드 포함)')}</div>`).join('')}</div>
    <div class="hwa-acts"><button class="hwa-btn" data-a="stChAdd" data-kind="main">+ 메인 챕터</button><button class="hwa-btn" data-a="stChAdd" data-kind="side">+ 사이드 스토리</button><button class="hwa-btn" data-a="stChAdd" data-kind="event">+ 이벤트 스토리</button></div>
    <p class="hwa-p">메인은 순서대로 진행돼요. 사이드는 정한 메인 에피소드를 끝내면 열리고(비우면 처음부터), 이벤트는 정한 기간에만 보여요(한국 날짜 기준, 끝난 뒤에는 이미 읽은 사람에게만 보임). 사이드·이벤트는 메인 진행과 따로 진행돼요.</p>`)
  +(c?sec(`${c.kind==='side'?'사이드 스토리':c.kind==='event'?'이벤트 스토리':'챕터 '+String(c.id).padStart(2,'0')} 설정`,row('종류',fSel(`story.${ci}.kind`,c.kind||'main',[['main','메인 스토리'],['side','사이드 스토리'],['event','이벤트 스토리']]))
      +(c.kind==='side'?row('열리는 조건',fSel(`story.${ci}.req`,c.req||'',[['','처음부터 열림'],...S.filter(x=>!x.kind||x.kind==='main').flatMap(x=>(x.eps||[]).map(e=>[e.id,`메인 EP ${e.id} 「${e.t}」을(를) 끝내면`]))]),'메인 에피소드를 끝낸 사람에게만 열려요'):'')
      +(c.kind==='event'?row('기간',`${fIn(`story.${ci}.from`,c.from||'','','date')} ~ ${fIn(`story.${ci}.until`,c.until||'','','date')}`,'한국 날짜 기준 · 비우면 제한 없음 · 관리자에게는 기간 밖에서도 보여요'):'')
      +row('제목',fIn(`story.${ci}.t`,c.t))+row('인용구',fIn(`story.${ci}.q`,c.q))+row('줄거리',fTa(`story.${ci}.syn`,c.syn,'',3))
      +row('잠금',`<input class="hwa-in" data-f="story.${ci}.lock" value="${esc(c.lock||'')}" placeholder="비우면 공개 · 적으면 잠금(안내 문구)">`))
    +sec(`에피소드 <em>${(c.eps||[]).length}</em>`,(c.eps||[]).map((e,j)=>{ const P=`story.${ci}.eps.${j}`;
      return det(`ep-${e.id}`,`<span class="hwa-badge ${e.type!=='story'?'pg':''}">${e.id} · ${{story:'스토리',battle:'전투',boss:'보스'}[e.type]||e.type}</span><b>${esc(e.t)}</b>`,
        row('번호(ID)',fIn(`${P}.id`,e.id),'진행도 저장에 쓰이므로 공개 후에는 바꾸지 않는 걸 권장')+row('종류',`<select class="hwa-in" data-f="${P}.type" data-chg="">${[['story','스토리'],['battle','전투'],['boss','보스']].map(([v,l])=>`<option value="${v}" ${e.type===v?'selected':''}>${l}</option>`).join('')}</select>`)
        +row('제목',fIn(`${P}.t`,e.t))+row('요약',fTa(`${P}.sum`,e.sum,'',2))+row('배경',fSel(`${P}.bg`,e.bg,bgOpts))
        +(e.type!=='story'?row('전투',fSel(`${P}.co`,e.co??0,coOpts)):'')
        +`<div class="hwa-sub">클리어 보상 <span class="hwa-mut">처음 클리어할 때 한 번 지급</span></div>`
        +row('글라디',`<input class="hwa-in" inputmode="numeric" data-f="${P}.rwGold" value="${esc(e.rwGold??'')}" placeholder="비우면 기본 ${({story:300,battle:800,boss:2000})[e.type]||0}">`,'0을 적으면 글라디를 주지 않아요')
        +row('아이템',fIn(`${P}.rwItems`,e.rwItems,'예: 응급 수액 x2, 루비 원석, 각성 수액 x1'),'쉼표로 구분 · 「이름 x수량」 (수량을 빼면 1개) · 인벤토리 아이템 이름과 같아야 해요')
        +row('캐릭터 경험치',`<input class="hwa-in" inputmode="numeric" data-f="${P}.rwExp" value="${esc(e.rwExp??'')}" placeholder="비우면 추가 없음">`,'스토리 기본 경험치에 더해서 지급')
        +row('에피소드 BGM',fMedia(`${P}.bgm`,e.bgm,'audio',{off:true,emptyLabel:'기본 BGM'}))
        +(e.type==='story'?scriptBox(`${P}.lines`,e.lines,'대본'):scriptBox(`${P}.pre`,e.pre,'전투 전 대본 (브리핑)')+scriptBox(`${P}.post`,e.post,'전투 후 대본 (결말)'))
        +`<div class="hwa-line"><button class="hwa-btn sm" data-a="stPreview" data-id="${esc(e.id)}" ${e.type!=='story'?'data-mode="pre"':''}>미리보기</button>${e.type!=='story'?`<button class="hwa-btn sm" data-a="stPreview" data-id="${esc(e.id)}" data-mode="post">결말 미리보기</button>`:''}</div>
        <div class="hwa-line end">${moveBtns(`story.${ci}.eps`,j,c.eps.length)}${delBtn(`story.${ci}.eps`,j,'에피소드')}</div>`) }).join('')
      +`<div class="hwa-acts"><button class="hwa-btn pri" data-a="stEpAdd" data-type="story">+ 스토리 에피소드</button><button class="hwa-btn" data-a="stEpAdd" data-type="battle">+ 전투 에피소드</button><button class="hwa-btn" data-a="stEpAdd" data-type="boss">+ 보스 에피소드</button></div>`):'');
};
function scriptBox(path,lines,label){
  const S=window.HW_SCRIPT;
  return `<div class="hwa-script"><div class="hwa-sub">${esc(label)}</div><div class="hwa-chips">
    <button class="hwa-chip" data-a="insertTok" data-tok="choice">+ 선택지</button><button class="hwa-chip" data-a="insertTok" data-tok="img">+ 그림(CG)</button><button class="hwa-chip" data-a="insertTok" data-tok="bgm">+ BGM</button><button class="hwa-chip" data-a="insertTok" data-tok="bg">+ 배경 바꾸기</button></div>
    <textarea class="hwa-in mono" rows="${Math.min(18,Math.max(6,(lines||[]).length+3))}" data-script="${esc(path)}" spellcheck="false">${esc(S.toText(lines||[]))}</textarea>
    <details class="hwa-help"><summary>대본 쓰는 법</summary><pre>${esc(S.HELP)}</pre></details><p class="hwa-err" data-scripterr></p></div>`;
}
function saveScript(ta){
  const r=window.HW_SCRIPT.parse(ta.value), err=ta.parentElement.querySelector('[data-scripterr]');
  if(r.errors.length){ err.textContent=r.errors.join(' · '); ta.classList.add('bad'); return }
  err.textContent=''; ta.classList.remove('bad'); setPath(ta.dataset.script,r.lines); commitPath(ta.dataset.script);
  toast(`대본 저장 (${r.lines.length}줄)`);
}
/* 이미지 */
R.image=()=>{
  const imgs=mediaList('image').reverse(), el=Object.entries(C().elimg);
  return sec(`이미지 라이브러리 <em>${imgs.length}</em>`,`<p class="hwa-p"><b>교체</b>하면 그 이미지를 쓰는 모든 곳이 자동으로 바뀝니다. 편집 모드에서 화면의 그림을 클릭해 바로 넣거나 바꿀 수도 있어요.</p>
    <div class="hwa-acts"><button class="hwa-btn pri" data-a="imgUpload">+ 이미지 올리기</button></div>${search('이름 검색')}
    <div class="hwa-grid">${imgs.map(m=>`<div class="hwa-card" data-row>${thumb(m.id,'lg')}${fIn(`media.${m.id}.name`,m.name)}<small class="hwa-mut">사용 ${countRefs(m.id)}곳${m.size?` · ${(m.size/1024).toFixed(0)}KB`:''}</small><div class="hwa-line"><button class="hwa-btn sm" data-a="imgReplace" data-id="${m.id}">교체</button><button class="hwa-btn sm danger" data-a="imgDel" data-id="${m.id}">삭제</button></div></div>`).join('')||'<p class="hwa-mut">아직 올린 이미지가 없습니다.</p>'}</div>`)
  +sec('기본 이미지',`<p class="hwa-p">게임에 처음부터 들어 있는 사진입니다. 바꾸면 그 사진이 쓰이는 모든 화면에 적용됩니다.</p>`+Object.entries(HW.BUILTIN).map(([k,l])=>{ const v=C().builtin[k], u=window.HW_imgUrl(k).replace(/^url\("?|"?\)$/g,'');
      return `<div class="hwa-li" data-row>${v==='none'?'<span class="hwa-th none">삭제됨</span>':`<span class="hwa-th" style="background-image:url('${esc(u)}')"></span>`}<span><b>${esc(l)}</b><small class="hwa-mut"> ${v==='none'?'숨김':v?esc(mediaName(v)):'기본'}</small></span><span class="hwa-sp"></span><button class="hwa-btn sm" data-a="builtinSet" data-k="${k}">교체</button><button class="hwa-btn sm ghost" data-a="builtinNone" data-k="${k}" ${v==='none'?'disabled':''}>삭제</button>${v?`<button class="hwa-btn sm ghost" data-a="builtinReset" data-k="${k}">기본값</button>`:''}</div>` }).join(''))
  +sec(`화면 요소에 넣은 이미지 <em>${el.length}</em>`,el.length?el.map(([sel,id])=>`<div class="hwa-li" data-row>${id==='none'?'<span class="hwa-th none">삭제</span>':thumb(id)}<code class="hwa-sel" title="${esc(sel)}">${esc(sel)}</code><button class="hwa-btn sm ghost" data-a="elimgDel" data-k="${esc(sel)}">원래대로</button></div>`).join(''):'<p class="hwa-mut">편집 모드에서 화면의 그림을 클릭해 이미지를 넣으면 여기에 모입니다.</p>');
};
/* 사운드 */
R.sound=()=>{
  const tr=mediaList('audio').reverse(), opts=[['','기본 (합성 BGM)'],['off','무음'],...tr.map(m=>[m.id,m.name])];
  const b=C().bgm;
  return sec(`mp3 라이브러리 <em>${tr.length}</em>`,`<p class="hwa-p">올린 mp3는 화면 BGM, 스토리 에피소드/대사 BGM, 페이지의 오디오 블록에 쓸 수 있습니다. <b>교체</b>하면 쓰는 곳 전부 자동으로 바뀝니다. 볼륨은 게임의 사운드 설정(배경음)을 따릅니다.</p>
    <div class="hwa-acts"><button class="hwa-btn pri" data-a="sndUpload">+ mp3 올리기</button></div>
    ${tr.map(m=>`<div class="hwa-li" data-row><button class="hwa-ib play ${PV.id===m.id&&!PV.el.paused?'on':''}" data-a="sndPlay" data-id="${m.id}" aria-label="미리 듣기">${PV.id===m.id&&!PV.el.paused?'■':'▶'}</button>${fIn(`media.${m.id}.name`,m.name)}<small class="hwa-mut">${countRefs(m.id)}곳${m.size?` · ${(m.size/1048576).toFixed(1)}MB`:''}</small><button class="hwa-btn sm" data-a="sndReplace" data-id="${m.id}">교체</button><button class="hwa-btn sm danger" data-a="sndDel" data-id="${m.id}">삭제</button></div>`).join('')||'<p class="hwa-mut">아직 올린 mp3가 없습니다.</p>'}`)
  +sec('장면별 BGM',SCENES.map(([k,l])=>row(l,fSel(`bgm.scenes.${k}`,b.scenes[k],opts))).join('')+row('그 외 전체 기본',fSel('bgm.def',b.def,opts)))
  +sec('화면별 BGM (장면 설정보다 우선)',Object.entries(SCREEN_NAMES).filter(([k])=>k!=='cpage').map(([k,l])=>row(l,fSel(`bgm.screens.${k}`,b.screens[k],[['','장면 설정 따름'],...opts.slice(1)]))).join('')+`<p class="hwa-p">관리자 페이지의 BGM은 메뉴·페이지 탭, 스토리 BGM은 스토리 탭의 에피소드에서 정합니다.</p>`);
};
/* 유저 */
const U={players:[],bans:[],loaded:0,err:''};
/* ---------------- 건의 · 버그 제보 ---------------- */
const RP={rows:[],loaded:0,err:'',st:'open',kind:'all'};
const RP_KIND={bug:'버그',idea:'건의',etc:'기타'}, RP_ST={new:'접수',check:'확인 중',done:'해결',hold:'보류'};
async function loadReports(force){
  if(!HW.sb||HW.localAdmin) return; if(!force&&Date.now()-RP.loaded<15000) return; RP.loaded=Date.now();
  try{ const {data,error}=await HW.sb.from('hw_reports').select('*').order('created_at',{ascending:false}).limit(300); if(error) throw error; RP.rows=data||[]; RP.err='' }
  catch(e){ RP.err=/hw_reports/.test(e.message||'')?'제보 표가 아직 없어요 — Supabase SQL Editor에서 setup.sql(18번)을 실행해 주세요.':'불러오기 실패: '+(e.message||e) }
  if(A.tab==='reports'&&!$('#hwaPanel').hidden) render();
}
R.reports=()=>{
  if(HW.localAdmin||!HW.online||!HW.sb) return sec('건의 · 버그 제보','<p class="hwa-p">Supabase를 연결해야 쓸 수 있어요.</p>');
  const cnt=k=>RP.rows.filter(r=>r.status===k).length;
  const L=RP.rows.filter(r=>(RP.st==='all'||(RP.st==='open'?(r.status==='new'||r.status==='check'):r.status===RP.st))&&(RP.kind==='all'||r.kind===RP.kind));
  const chip=(k,v,l)=>`<button class="hwa-btn sm ${RP[k]===v?'pri':''}" data-a="repFilter" data-k="${k}" data-v="${v}">${l}</button>`;
  const fmt=t=>new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'});
  return sec(`건의 · 버그 제보 <em>새 제보 ${cnt('new')}</em>`,`<p class="hwa-p">유저가 도움말(?) 창이나 설정 › 계정의 「건의 · 버그 제보」로 보낸 내용이에요. 답변을 저장하면 유저의 「내 제보」에 보여요.</p>
    <div class="hwa-line">${chip('st','open','처리 전 '+(cnt('new')+cnt('check')))}${chip('st','new','접수 '+cnt('new'))}${chip('st','check','확인 중 '+cnt('check'))}${chip('st','done','해결 '+cnt('done'))}${chip('st','hold','보류 '+cnt('hold'))}${chip('st','all','전체 '+RP.rows.length)}</div>
    <div class="hwa-line">${chip('kind','all','모든 종류')}${chip('kind','bug','버그')}${chip('kind','idea','건의')}${chip('kind','etc','기타')}<button class="hwa-btn sm" data-a="repRefresh">새로고침</button></div>
    ${RP.err?`<p class="hwa-err">${esc(RP.err)}</p>`:''}
    <div class="hwa-reps">${L.length?L.map(r=>det('rep-'+r.id,`<span class="hwa-badge ${r.kind==='bug'?'pg':''}">${RP_KIND[r.kind]||r.kind}</span><b>${esc(r.title)}</b><span class="hwa-badge">${RP_ST[r.status]||r.status}</span><span class="hwa-mut">${esc(r.nick||'')} · ${fmt(r.created_at)}</span>`,
      `<p class="hwa-rep-body">${esc(r.body)}</p><p class="hwa-mut">화면 ${esc(r.page||'—')} · 버전 ${esc(r.ver||'—')} · ${esc((r.ua||'').slice(0,90))}</p>
      <div class="hwa-line">${Object.entries(RP_ST).map(([k,l])=>`<button class="hwa-btn sm ${r.status===k?'pri':''}" data-a="repStatus" data-id="${r.id}" data-v="${k}">${l}</button>`).join('')}</div>
      <textarea class="hwa-in" id="hwaRep${r.id}" rows="3" maxlength="1000" placeholder="유저에게 보일 답변 (비우고 저장하면 답변 삭제)">${esc(r.reply||'')}</textarea>
      <div class="hwa-line end"><button class="hwa-btn pri sm" data-a="repReply" data-id="${r.id}">답변 저장</button><button class="hwa-btn danger sm" data-a="repDel" data-id="${r.id}">삭제</button></div>`)).join(''):'<p class="hwa-p">해당하는 제보가 없어요.</p>'}</div>`);
};
/* ---------------- 2인 스토리 (같이 하기 › 2인 스토리) ---------------- */
R.duostory=()=>{
  const edited=Array.isArray(C().duoStory), L=edited?C().duoStory:(window.HW_DUO?window.HW_DUO.builtinStories():[]);
  if(A.dsE==null||A.dsE>=L.length) A.dsE=0; const ei=A.dsE, E=L[ei];
  const list=sec('2인 이야기 목록',`<p class="hwa-p">친구와 「같이 하기 › 2인 스토리」를 시작하면 이 목록에서 하나가 무작위로 골라져요. 두 사람이 번갈아 선택지를 고르고, 결말이 적힌 장면에 닿으면 끝나요.${edited?'':' 지금은 기본 2편이에요 — 「편집 시작」을 누르면 그때부터 저장돼요.'}</p>
    <div class="hwa-list">${L.map((x,i)=>`<div class="hwa-li ${i===ei?'on':''}" data-row><button class="hwa-ib" data-a="dsSel" data-i="${i}">${i===ei?'●':'○'}</button><button class="hwa-lnk" data-a="dsSel" data-i="${i}">${esc(x.t)}</button><span class="hwa-mut">장면 ${(x.nodes||[]).length}</span>${edited?moveBtns('duoStory',i,L.length)+delBtn('duoStory',i,'2인 이야기'):''}</div>`).join('')}</div>
    <div class="hwa-acts">${edited?'<button class="hwa-btn pri" data-a="dsAdd">+ 2인 이야기 추가</button><button class="hwa-btn" data-a="dsReset">기본 2편으로 되돌리기</button>':'<button class="hwa-btn pri" data-a="dsStart">편집 시작</button>'}</div>`);
  if(!E||!edited) return list;
  const P=`duoStory.${ei}`; E.nodes=E.nodes||[]; const ids=E.nodes.map(n=>n.id).filter(Boolean);
  const warn=[], seen=new Set(); const reach=id=>{ if(!id||seen.has(id)) return; seen.add(id); const n=E.nodes.find(x=>x.id===id); if(n&&!n.end) (n.ch||[]).forEach(c=>reach(c.to)) }; reach(E.nodes[0]&&E.nodes[0].id);
  E.nodes.forEach(n=>{ if(!n.end&&!(n.ch||[]).length) warn.push(`「${n.id}」: 결말도 선택지도 없어요`); if(!n.end) (n.ch||[]).forEach(c=>{ if(!ids.includes(c.to)) warn.push(`「${n.id}」의 「${c.t}」 → 없는 장면 「${c.to||'비어 있음'}」`) }); if(!seen.has(n.id)) warn.push(`「${n.id}」: 어떤 선택지로도 갈 수 없는 장면`) });
  if(new Set(ids).size!==ids.length) warn.push('같은 장면 이름(ID)이 두 번 이상 있어요');
  if(!E.nodes.some(n=>n.end)) warn.push('결말이 있는 장면이 하나도 없어요');
  const idOpts=[['','— 장면 고르기 —'],...ids.map(id=>{ const n=E.nodes.find(x=>x.id===id); return [id,`${id}${n.end?' (결말)':''} · ${(n.end||n.t||'').slice(0,18)}`] })];
  let pv=''; if(A.dsPrev&&A.dsPrev.e===ei){ const n=E.nodes.find(x=>x.id===A.dsPrev.id);
    pv=`<div class="hwa-dsprev"><div class="hwa-line"><b>미리보기</b><button class="hwa-ib" data-a="dsPrevX" aria-label="닫기">✕</button></div>${A.dsPrev.path.length?`<ol class="hwa-mut">${A.dsPrev.path.map(t=>`<li>${esc(t)}</li>`).join('')}</ol>`:''}${!n?`<p class="hwa-err">장면 「${esc(A.dsPrev.id)}」이(가) 없어요</p>`:`${n.t?`<p>${n.w?`<b>${esc(n.w)}</b> `:''}${esc(n.t)}</p>`:''}${n.end?`<p><b>결말 · ${esc(n.end)}</b></p>`:`<div class="hwa-line">${(n.ch||[]).map(c=>`<button class="hwa-btn sm" data-a="dsPrevGo" data-to="${esc(c.to||'')}" data-label="${esc(c.t)}">${esc(c.t)}</button>`).join('')}</div>`}`}</div>` }
  return list+sec(`「${esc(E.t)}」 편집`,row('제목',fIn(`${P}.t`,E.t))+`<div class="hwa-line"><button class="hwa-btn" data-a="dsPrev" data-e="${ei}">처음부터 미리보기</button></div>${pv}
    ${warn.length?`<div class="hwa-warn"><b>확인할 것 ${warn.length}</b><ul>${warn.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></div>`:'<p class="hwa-p">연결 확인 완료 — 모든 장면이 이어져 있어요.</p>'}`)
   +sec(`장면 <em>${E.nodes.length}</em>`,`<p class="hwa-p">맨 위 장면에서 시작해요. 「결말」을 적은 장면에 닿으면 이야기가 끝나고 둘 다 보상을 받아요. 선택지를 고르는 사람은 번갈아 바뀌어요.</p>`
    +E.nodes.map((n,j)=>{ const NP=`${P}.nodes.${j}`;
      return det(`ds-${ei}-${n.id}`,`<span class="hwa-badge ${j===0?'pg':''}">${j===0?'시작':esc(n.id)}</span><b>${esc(((n.end?'결말 · '+n.end:n.t)||'(비어 있음)').slice(0,40))}</b>`,
        row('장면 이름(ID)',fIn(`${NP}.id`,n.id),'선택지가 이 이름으로 이 장면을 가리켜요. 바꾸면 그 선택지도 다시 골라 주세요')
        +row('말하는 사람',fIn(`${NP}.w`,n.w,'비우면 지문'))
        +row('내용',fTa(`${NP}.t`,n.t,'',3))
        +row('결말',fIn(`${NP}.end`,n.end,'적으면 여기서 이야기가 끝나요'))
        +(n.end?'':`<div class="hwa-sub">선택지</div>${(n.ch||[]).map((c,k)=>`<div class="hwa-li" data-row>${fIn(`${NP}.ch.${k}.t`,c.t,'선택지 글')}<span class="hwa-mut">→</span>${fSel(`${NP}.ch.${k}.to`,c.to,idOpts)}${delBtn(`${NP}.ch`,k,'선택지')}</div>`).join('')}<button class="hwa-btn sm" data-a="dsChAdd" data-e="${ei}" data-n="${j}">+ 선택지</button>`)
        +`<div class="hwa-line end">${moveBtns(`${P}.nodes`,j,E.nodes.length)}${delBtn(`${P}.nodes`,j,'장면')}</div>`) }).join('')
    +`<div class="hwa-acts"><button class="hwa-btn pri" data-a="dsNodeAdd" data-e="${ei}">+ 장면 추가</button></div>`);
};
R.users=()=>{
  if(HW.localAdmin||!HW.online||!HW.sb) return sec('유저 관리',`<p class="hwa-p">유저 목록·추방은 Supabase를 연결해야 쓸 수 있어요. README의 「Supabase 연결」을 따라 config.js에 주소와 키를 넣은 뒤, Supabase 관리자 계정으로 로그인하세요.</p>`);
  return `<div id="hwaUsersLive">${usersLive()}</div>`
  +sec('전체 플레이어',`<div class="hwa-line">${search('닉네임 검색')}<button class="hwa-btn sm" data-a="usersRefresh">새로고침</button></div><div id="hwaPlayers">${playersHTML()}</div>`)
  +sec('추방·차단 목록',`<div id="hwaBans">${bansHTML()}</div>`);
};
function onlineList(){ return Object.entries(HW.presence||{}).map(([id,arr])=>({id,...(arr&&arr[0]||{})})) }
function usersLive(){
  const on=onlineList();
  return sec(`지금 접속 중 <em>${on.length}</em>`,on.map(u=>`<div class="hwa-li" data-row><span class="hwa-dot on"></span><b>${esc(u.nick||'?')}</b>${u.admin?'<span class="hwa-badge pg">관리자</span>':''}${u.guest?'<span class="hwa-badge">손님</span>':''}<span class="hwa-mut">${esc(SCREEN_NAMES[u.screen]||u.screen||'')}</span><span class="hwa-sp"></span>${u.admin||u.guest||u.id===(HW.user&&HW.user.id)?'':`<button class="hwa-btn sm danger" data-a="kick" data-u="${esc(u.id)}" data-n="${esc(u.nick||'')}">추방</button>`}</div>`).join('')||'<p class="hwa-mut">접속자가 없습니다.</p>');
}
function renderUsersLive(){ const el=$('#hwaUsersLive'); if(el) el.innerHTML=usersLive(); const p=$('#hwaPlayers'); if(p) p.innerHTML=playersHTML() }
function playersHTML(){
  if(U.err) return `<p class="hwa-err">${esc(U.err)}</p>`;
  const on=HW.presence||{}, banned=new Set(U.bans.map(b=>b.user_id));
  return U.players.map(p=>`<div class="hwa-li" data-row><span class="hwa-dot ${on[p.user_id]?'on':''}"></span><b>${esc(p.nick||'(이름 없음)')}</b><span class="hwa-mut">${esc(p.email||'')}</span>${U.codeOf&&U.codeOf[p.user_id]?`<span class="hwa-badge" title="접속코드">${esc(U.codeOf[p.user_id])}</span>`:''}${banned.has(p.user_id)?'<span class="hwa-badge pg">제한 중</span>':''}<span class="hwa-mut">${p.last_seen?new Date(p.last_seen).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):''}</span><span class="hwa-sp"></span><button class="hwa-btn sm ghost" data-a="resetSave" data-u="${esc(p.user_id)}" data-n="${esc(p.nick||'')}" title="글라디·가방·진행도를 지우고 처음부터 시작하게 함">진행 초기화</button><button class="hwa-btn sm danger" data-a="kick" data-u="${esc(p.user_id)}" data-n="${esc(p.nick||'')}">추방·차단</button></div>`).join('')||`<p class="hwa-mut">${U.loaded?'플레이어가 없습니다.':'불러오는 중…'}</p>`;
}
function bansHTML(){
  const nick=id=>(U.players.find(p=>p.user_id===id)||{}).nick||id.slice(0,8);
  return U.bans.map(b=>{ const exp=b.until&&new Date(b.until)<new Date(); return `<div class="hwa-li" data-row><b>${esc(nick(b.user_id))}</b><span class="hwa-mut">${b.until?(exp?'만료됨':'~ '+new Date(b.until).toLocaleString('ko-KR')):'영구 차단'}${b.reason?' · '+esc(b.reason):''}</span><span class="hwa-sp"></span><button class="hwa-btn sm" data-a="unban" data-u="${esc(b.user_id)}" data-n="${esc(nick(b.user_id))}">해제</button></div>` }).join('')||'<p class="hwa-mut">제한된 유저가 없습니다.</p>';
}
async function loadUsers(force){
  if(!HW.sb||HW.localAdmin) return;
  if(!force&&Date.now()-U.loaded<15000) return;
  U.loaded=Date.now();
  try{
    const [p,b]=await Promise.all([HW.sb.from('hw_players').select('user_id,nick,email,last_seen').order('last_seen',{ascending:false}).limit(500),HW.sb.from('hw_bans').select('user_id,reason,until,created_at').order('created_at',{ascending:false})]);
    if(p.error) throw p.error; if(b.error) throw b.error;
    U.players=p.data||[]; U.bans=b.data||[]; U.err='';
    try{ const [m,c]=await Promise.all([HW.sb.from('hw_members').select('user_id,code'),HW.sb.from('hw_codes').select('code,label')]); const lab={}; (c.data||[]).forEach(x=>lab[x.code]=x.label||HW.fmtCode(x.code)); U.codeOf={}; (m.data||[]).forEach(x=>U.codeOf[x.user_id]=lab[x.code]||HW.fmtCode(x.code)) }catch(e){}
  }catch(e){ U.err='불러오기 실패: '+(e.message||e) }
  const pl=$('#hwaPlayers'); if(pl) pl.innerHTML=playersHTML(); const bl=$('#hwaBans'); if(bl) bl.innerHTML=bansHTML(); filterRows();
}
async function kickDialog(id,nick){
  const m=HW.cfg.kickMinutes||10;
  const r=await dialog(`<h3>「${esc(nick||id.slice(0,8))}」 접속 제한</h3>
    <label class="hwa-lab">기간<select name="dur" class="hwa-in"><option value="${m}">${m}분 추방</option><option value="60">1시간</option><option value="1440">1일</option><option value="10080">7일</option><option value="0">영구 차단</option></select></label>
    <label class="hwa-lab">사유 (유저에게 보임)<input name="reason" class="hwa-in" placeholder="예: 채팅 도배"></label>
    <p class="hwa-p">접속 중이면 즉시 화면이 막히고, 기간 동안 다시 들어올 수 없습니다.</p>
    <div class="hwa-dlg-acts"><button class="hwa-btn" data-dlg="cancel">취소</button><button class="hwa-btn danger" data-dlg="ok">제한하기</button></div>`);
  if(!r) return;
  const dur=+r.dur, until=dur?new Date(Date.now()+dur*60000).toISOString():null;
  const {error}=await HW.sb.from('hw_bans').upsert({user_id:id,reason:r.reason||null,until,created_by:HW.user&&HW.user.id,created_at:new Date().toISOString()});
  if(error) toast('실패: '+error.message); else { toast(`${nick||'유저'}의 접속을 제한했습니다`); loadUsers(true) }
}

/* ---------------- 접속코드 ---------------- */
const CD={rows:[],members:[],gate:null,loaded:0,err:'',last:[],filter:''};
const CODE_ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   /* 헷갈리는 0/O, 1/I 제외 */
function newCode(){ const a=new Uint32Array(8); crypto.getRandomValues(a); return [...a].map(x=>CODE_ABC[x%CODE_ABC.length]).join('') }
const fc=c=>HW.fmtCode(c);
const codeMembers=c=>CD.members.filter(x=>x.code===c);
const capOf=r=>r.max_uses===undefined?1:r.max_uses;   /* 서버에 정원 칸이 아직 없으면(setup.sql 이전) 1명 */
const capTxt=r=>capOf(r)==null?'무제한':`${capOf(r)}명`;
function codeState(r){
  const n=codeMembers(r.code).length, cap=capOf(r)==null?'∞':capOf(r);
  if(r.revoked) return ['revoked','사용 중지'];
  if(r.expires_at&&new Date(r.expires_at)<=new Date()) return ['expired','기간 만료'];
  if(n) return ['used',capOf(r)===1?'사용 중':`사용 중 ${n}/${cap}`];
  return r.uses?['free','연결 해제됨']:['new','미사용'];
}
function nickOf(uid){ const p=(U.players||[]).find(p=>p.user_id===uid)||{}; return p.nick?`${p.nick}${p.email?' ('+p.email+')':''}`:p.email }
R.codes=()=>{
  if(HW.localAdmin||!HW.online||!HW.sb) return sec('접속코드',`<p class="hwa-p">접속코드 입장 제한은 서버에서 코드를 확인해야 해서 Supabase를 연결해야 쓸 수 있어요. README의 「Supabase 연결」을 따라 설정한 뒤 Supabase 관리자 계정으로 로그인하세요.</p>`);
  const on=HW.presence||{}, F=CD.filter;
  const rows=CD.rows.filter(r=>!F||codeState(r)[0]===F);
  const cnt=k=>CD.rows.filter(r=>codeState(r)[0]===k).length;
  return sec('입장 제한',`<label class="hwa-chk big"><input type="checkbox" data-chg="gateToggle" ${CD.gate?'checked':''} ${CD.gate==null?'disabled':''}> 접속코드로 가입한 계정만 입장</label>
      <p class="hwa-p">${CD.gate?'지금은 <b>접속코드로 가입한 계정만</b> 게임과 콘텐츠를 볼 수 있어요. 관리자는 코드 없이 로그인합니다.':'지금은 <b>누구나</b>(로그인하지 않은 손님 포함) 들어올 수 있어요.'}</p>${CD.err?`<p class="hwa-err">${esc(CD.err)}</p>`:''}`)
  +sec('코드 만들기',`<p class="hwa-p">코드를 만들어 나눠 주세요. 받은 사람은 <b>코드로 이메일 가입</b>을 하고, 이후엔 이메일로 로그인합니다. 코드마다 <b>몇 명까지</b> 쓸 수 있는지(정원) 정할 수 있어요 — 한 사람에 하나씩 줄 땐 1명, 한 반·한 모임에 하나를 같이 쓰게 하려면 인원수만큼.</p>
      ${row('개수',`<input class="hwa-in sm" id="cdN" type="number" min="1" max="200" value="1">`)}
      ${row('코드 하나당 정원',`<input class="hwa-in sm" id="cdM" type="number" min="0" max="100000" value="1" style="width:120px"> 명`,'0 또는 비우면 무제한 · 정원이 차면 그 코드로는 더 가입할 수 없어요')}
      ${row('받는 사람/메모',`<input class="hwa-in" id="cdL" placeholder="예: 민수 · 2기 테스터 (여러 개면 뒤에 번호가 붙어요)">`)}
      ${row('사용 기간',`<select class="hwa-in" id="cdE"><option value="">무기한</option><option value="1">1일</option><option value="7">7일</option><option value="30">30일</option><option value="90">90일</option></select>`)}
      <div class="hwa-acts"><button class="hwa-btn pri" data-a="codeGen">코드 만들기</button></div>`)
  +(CD.last.length?sec(`방금 만든 코드 <em>${CD.last.length}</em>`,`<div class="hwa-codes-new">${CD.last.map(r=>`<div class="hwa-li"><code class="hwa-code">${fc(r.code)}</code><span class="hwa-mut">${esc(r.label||'')}</span><span class="hwa-sp"></span><button class="hwa-btn sm" data-a="codeCopy" data-c="${r.code}">복사</button></div>`).join('')}</div>
      <div class="hwa-acts"><button class="hwa-btn pri" data-a="codeCopyAll">전부 복사 (메모 포함)</button><button class="hwa-btn ghost" data-a="codeLastClear">닫기</button></div>`):'')
  +sec(`코드 목록 <em>${CD.rows.length}</em>`,`<div class="hwa-line">${search('코드·메모·닉네임 검색')}<button class="hwa-btn sm" data-a="codesRefresh">새로고침</button></div>
      <div class="hwa-chips" style="margin-bottom:8px">${[['','전체',CD.rows.length],['used','사용 중',cnt('used')],['new','미사용',cnt('new')],['free','해제됨',cnt('free')],['expired','만료',cnt('expired')],['revoked','중지',cnt('revoked')]].map(([k,l,n])=>`<button class="hwa-chip ${F===k?'on':''}" data-a="codeFilter" data-k="${k}">${l} ${n}</button>`).join('')}</div>
      ${rows.map(r=>{ const [st,stl]=codeState(r), ms=codeMembers(r.code), m=ms[0], nick=ms.length===1?(nickOf(m.user_id)||'이름 없음'):'', live=ms.some(x=>on[x.user_id]);
        return det(`cd-${r.code}`,`<code class="hwa-code">${fc(r.code)}</code><b>${esc(r.label||'')}</b>${capOf(r)!==1?`<span class="hwa-badge">정원 ${capTxt(r)}</span>`:''}<span class="hwa-st st-${st}">${live?'<i class="hwa-dot on"></i>':''}${stl}${nick?' · '+esc(nick):''}</span>`,
          row('메모',`<input class="hwa-in" data-chg="codeLabel" data-c="${r.code}" value="${esc(r.label||'')}">`)
          +row('정원',`<input class="hwa-in sm" type="number" min="0" data-chg="codeMax" data-c="${r.code}" value="${capOf(r)==null?0:capOf(r)}" style="width:110px"> 명`,`0이면 무제한 · 지금 ${ms.length}명 사용 중 · 줄여도 이미 들어온 사람은 그대로예요`)
          +row('사용 기간',`<input class="hwa-in" type="date" data-chg="codeExp" data-c="${r.code}" value="${r.expires_at?new Date(r.expires_at).toISOString().slice(0,10):''}">`,'비우면 무기한 · 그날 자정까지 사용 가능')
          +row('사용 기록',`<span class="hwa-mut">입력 ${r.uses}회${r.last_used_at?' · 마지막 '+new Date(r.last_used_at).toLocaleString('ko-KR'):''} · 만든 날 ${new Date(r.created_at).toLocaleDateString('ko-KR')}</span>`)
          +(ms.length?row(`사용자 ${ms.length}명`,`<div style="display:flex;flex-direction:column;gap:4px;width:100%">${ms.map(x=>`<span class="hwa-line" style="gap:6px"><b>${esc(nickOf(x.user_id)||'이름 없음')}</b>${on[x.user_id]?'<span class="hwa-badge pg">접속 중</span>':''}<small class="hwa-mut">${new Date(x.joined_at).toLocaleString('ko-KR')} 입장</small><span class="hwa-sp"></span><button class="hwa-btn sm" data-a="codeRelease" data-c="${r.code}" data-u="${x.user_id}" title="이 계정에서 코드를 떼어 냄 — 그 계정은 입장할 수 없게 되고, 자리가 하나 비어요">연결 해제</button></span>`).join('')}</div>`):'')
          +`<div class="hwa-line"><button class="hwa-btn sm" data-a="codeCopy" data-c="${r.code}">복사</button>
            ${r.revoked?`<button class="hwa-btn sm" data-a="codeRevoke" data-c="${r.code}" data-v="0">다시 사용 가능</button>`:`<button class="hwa-btn sm danger" data-a="codeRevoke" data-c="${r.code}" data-v="1">사용 중지</button>`}
            <button class="hwa-btn sm danger ghost" data-a="codeDel" data-c="${r.code}">삭제</button></div>`) }).join('')||`<p class="hwa-mut">${CD.loaded?'코드가 없습니다.':'불러오는 중…'}</p>`}`);
};
async function loadCodes(force){
  if(!HW.sb||HW.localAdmin) return;
  if(!force&&Date.now()-CD.loaded<10000) return;
  CD.loaded=Date.now();
  try{
    const [c,m,g]=await Promise.all([HW.sb.from('hw_codes').select('*').order('created_at',{ascending:false}),HW.sb.from('hw_members').select('user_id,code,joined_at'),HW.sb.from('hw_settings').select('require_code').eq('id',1).maybeSingle()]);
    if(c.error) throw c.error; if(m.error) throw m.error;
    CD.rows=c.data||[]; CD.members=m.data||[]; CD.gate=g.data?!!g.data.require_code:false; CD.err='';
    if(!U.players.length){ const p=await HW.sb.from('hw_players').select('user_id,nick,email,last_seen').limit(1000); U.players=p.data||[] }
  }catch(e){ CD.err='불러오기 실패: '+(e.message||e)+' — setup.sql 최신 버전을 실행했는지 확인하세요' }
  if(A.tab==='codes') render();
}
/* 기기에서 즉시 내보내기 (짧은 추방 → 이후엔 입장 화면) */
async function bootDevice(uid,reason){ if(!uid) return; await HW.sb.from('hw_bans').upsert({user_id:uid,reason,until:new Date(Date.now()+30000).toISOString(),created_by:HW.user&&HW.user.id,created_at:new Date().toISOString()}) }
async function copyText(t){ try{ await navigator.clipboard.writeText(t); toast('복사했습니다') }catch(e){ await dialog(`<h3>복사하기</h3><textarea class="hwa-in mono" rows="8" readonly>${esc(t)}</textarea><div class="hwa-dlg-acts"><button class="hwa-btn pri" data-dlg="cancel">닫기</button></div>`,el=>{ const ta=el.querySelector('textarea'); ta.select() }) } }
Object.assign(ACT,{
  async gateToggle(el){ const v=el.checked;
    if(!v&&!await aconfirm('입장 제한을 끄면 가입·접속코드 없이 누구나 들어올 수 있어요. 끌까요?','끄기',true)){ el.checked=true; return }
    const {error}=await HW.sb.from('hw_settings').upsert({id:1,require_code:v}); if(error){ toast('실패: '+error.message); el.checked=!v; return }
    CD.gate=v; toast(v?'이제 접속코드가 있어야 들어올 수 있어요':'누구나 들어올 수 있어요'); render() },
  async codeGen(){
    const n=Math.min(200,Math.max(1,+($('#cdN').value)||1)), L=$('#cdL').value.trim(), d=+$('#cdE').value;
    const exp=d?new Date(Date.now()+d*864e5).toISOString():null;
    const mx=$('#cdM')?Math.max(0,Math.floor(+$('#cdM').value||0)):1;
    const rows=Array.from({length:n},(_,i)=>({code:newCode(),label:L?(n>1?`${L} #${i+1}`:L):null,expires_at:exp,max_uses:mx||null,created_by:HW.user&&HW.user.id}));
    busy(true,'코드 만드는 중…');
    let {error}=await HW.sb.from('hw_codes').insert(rows);
    if(error&&/max_uses/.test(error.message||'')){   /* 서버에 정원 기능이 아직 없음 → 1명 코드로 만들고 안내 */
      rows.forEach(r=>delete r.max_uses); ({error}=await HW.sb.from('hw_codes').insert(rows));
      if(!error) setTimeout(()=>toast('정원 기능을 쓰려면 supabase/setup.sql을 다시 실행하세요 (이번 코드는 1명용으로 만들었어요)'),1200) }
    busy(false);
    if(error){ toast('만들기 실패: '+error.message); return }
    CD.last=rows; toast(`코드 ${n}개를 만들었습니다`); loadCodes(true) },
  codeCopy(b){ copyText(fc(b.dataset.c)) },
  codeCopyAll(){ copyText(CD.last.map(r=>`${fc(r.code)}${r.label?'\t'+r.label:''}${capOf(r)!==1?'\t정원 '+capTxt(r):''}`).join('\n')) },
  codeLastClear(){ CD.last=[]; render() },
  codeFilter(b){ CD.filter=b.dataset.k; render() },
  codesRefresh(){ loadCodes(true) },
  async codeLabel(el){ const {error}=await HW.sb.from('hw_codes').update({label:el.value.trim()||null}).eq('code',el.dataset.c); if(error) toast('실패: '+error.message); else { const r=CD.rows.find(x=>x.code===el.dataset.c); if(r) r.label=el.value.trim()||null; toast('저장했습니다') } },
  async codeExp(el){ const v=el.value?new Date(el.value+'T23:59:59').toISOString():null; const {error}=await HW.sb.from('hw_codes').update({expires_at:v}).eq('code',el.dataset.c); if(error) toast('실패: '+error.message); else { toast(v?'사용 기간을 바꿨습니다':'무기한으로 바꿨습니다'); loadCodes(true) } },
  async codeMax(el){ const v=Math.max(0,Math.floor(+el.value||0)); const {error}=await HW.sb.from('hw_codes').update({max_uses:v||null}).eq('code',el.dataset.c); if(error) toast(/max_uses/.test(error.message||'')?'정원 기능을 쓰려면 supabase/setup.sql을 다시 실행하세요':'실패: '+error.message); else { toast(v?`정원을 ${v}명으로 바꿨습니다`:'정원을 무제한으로 바꿨습니다'); loadCodes(true) } },
  async codeRelease(b){ const c=b.dataset.c, m=CD.members.find(x=>x.code===c&&(!b.dataset.u||x.user_id===b.dataset.u)); if(!m) return;
    if(!await aconfirm(`${fc(c)} 코드를 「${nickOf(m.user_id)||'이 계정'}」에서 떼어 낼까요?\n그 계정은 접속 중이면 바로 나가게 되고, 새 코드를 등록해야 들어올 수 있습니다. 이 코드에는 자리가 하나 생깁니다.`,'해제')) return;
    await bootDevice(m.user_id,'운영자가 이 계정의 접속코드 연결을 해제했습니다.');
    const {error}=await HW.sb.from('hw_members').delete().eq('user_id',m.user_id); if(error) toast('실패: '+error.message); else toast('계정 연결을 해제했습니다'); loadCodes(true) },
  async codeRevoke(b){ const c=b.dataset.c, stop=b.dataset.v==='1', ms=codeMembers(c);
    if(stop&&!await aconfirm(`${fc(c)} 코드를 사용 중지할까요?\n${ms.length?`지금 이 코드를 쓰는 ${ms.length}명은 바로 나가게 되고, `:''}다시 입력해도 들어올 수 없습니다.`,'사용 중지',true)) return;
    const {error}=await HW.sb.from('hw_codes').update({revoked:stop}).eq('code',c); if(error){ toast('실패: '+error.message); return }
    if(stop) for(const m of ms){ await bootDevice(m.user_id,'접속코드 사용이 중지되었습니다.'); await HW.sb.from('hw_members').delete().eq('user_id',m.user_id) }
    toast(stop?'사용을 중지했습니다':'다시 사용할 수 있습니다'); loadCodes(true) },
  async codeDel(b){ const c=b.dataset.c, ms=codeMembers(c);
    if(!await aconfirm(`${fc(c)} 코드를 삭제할까요?${ms.length?`\n이 코드를 쓰는 ${ms.length}명은 바로 나가게 됩니다.`:''}`,'삭제',true)) return;
    for(const m of ms) await bootDevice(m.user_id,'접속코드가 삭제되었습니다.');
    const {error}=await HW.sb.from('hw_codes').delete().eq('code',c); if(error) toast('실패: '+error.message); else toast('삭제했습니다'); loadCodes(true) }
});

/* ---------------- 새 플레이어 시작값 ---------------- */
R.start=()=>{
  const st=C().start||{}, items=st.items||[], furn=st.furn||[], names=API.itemNames(), fk=API.furnKeys();
  return sec('새 플레이어 시작값',`<p class="hwa-p">처음 들어온 사람은 진행도·가방·장비가 모두 비어 있는 상태로 시작하고, 여기서 정한 것만 받고 시작합니다. 이미 시작한 플레이어에게는 적용되지 않아요. (유저 탭의 <b>진행 초기화</b>로 다시 시작시킬 수 있습니다)</p>
      ${row('시작 글라디',fIn('start.gold',st.gold??0,'0','number'))}
      ${row('시작 집',fSel('start.house',st.house||'town',API.houses()),'하우징에서 처음 갖고 있는 집 (가구는 비어 있음)')}`)
  +sec(`시작 아이템 <em>${items.length}</em>`,`<datalist id="hwaItemList">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist>
      ${items.map((r,i)=>`<div class="hwa-li" data-row><input class="hwa-in" list="hwaItemList" data-f="start.items.${i}.n" value="${esc(r.n||'')}" placeholder="아이템 이름"><input class="hwa-in sm" type="number" min="0" data-t="num" data-f="start.items.${i}.q" value="${esc(r.q??1)}" style="width:80px">${delBtn('start.items',i,'아이템')}</div>`).join('')||'<p class="hwa-mut">없음 — 빈 가방으로 시작합니다.</p>'}
      <div class="hwa-acts"><button class="hwa-btn" data-a="startAdd" data-k="items">+ 아이템 추가</button></div>`)
  +sec(`시작 가구 <em>${furn.length}</em>`,`${furn.map((r,i)=>`<div class="hwa-li" data-row>${fSel(`start.furn.${i}.n`,r.n,fk.map(k=>[k,k]))}<input class="hwa-in sm" type="number" min="0" data-t="num" data-f="start.furn.${i}.q" value="${esc(r.q??1)}" style="width:80px">${delBtn('start.furn',i,'가구')}</div>`).join('')||'<p class="hwa-mut">없음 — 하우징 보관함이 비어 있는 상태로 시작합니다.</p>'}
      <div class="hwa-acts"><button class="hwa-btn" data-a="startAdd" data-k="furn">+ 가구 추가</button></div>`);
};
Object.assign(ACT,{
  startAdd(b){ const st=C().start=C().start||{}; const k=b.dataset.k; (st[k]=st[k]||[]).push(k==='items'?{n:'회복 물약',q:1}:{n:API.furnKeys()[0],q:1}); commitRoot('start'); render() },
  async resetSave(b){ const id=b.dataset.u, n=b.dataset.n||'이 플레이어';
    if(!await aconfirm(`「${n}」의 진행 상황(글라디·가방·장비·스토리·생활·하우징)을 지우고 처음부터 시작하게 할까요?\n접속 중이면 잠깐 화면이 막힌 뒤 다시 들어오면 새로 시작합니다. 되돌릴 수 없습니다.`,'초기화',true)) return;
    busy(true,'초기화 중…');
    try{ await bootDevice(id,'운영자가 진행 상황을 초기화했습니다. 30초 뒤 다시 접속하면 처음부터 시작합니다.'); await new Promise(r=>setTimeout(r,1500));
      const {error}=await HW.sb.from('hw_saves').delete().eq('user_id',id); if(error) throw error; toast(`${n}의 진행 상황을 초기화했습니다`) }
    catch(e){ toast('실패: '+(e.message||e)) } finally{ busy(false) } }
});

/* ---------------- 광장 (출석 보상 · 주간 보스 · 쿠폰) ---------------- */
const PZ={coupons:null,boss:null,err:'',loaded:0};
const ATT_DEF={daily:100,b7:700,b14:1500,b28:3000}, WB_DEF={hp:30000,tries:3,part:500,kill:2000};
const itemsTxt=it=>(it||[]).map(x=>`${x.n}×${x.q}`).join(', ');
function parseItems(t){ return String(t||'').split(/[,\n]/).map(x=>x.trim()).filter(Boolean).map(x=>{ const m=x.match(/^(.+?)\s*[×xX*]\s*(\d+)$/); return m?{n:m[1].trim(),q:+m[2]}:{n:x,q:1} }) }
async function loadPlazaAdmin(force){
  if(!HW.sb||HW.localAdmin) return; if(!force&&Date.now()-PZ.loaded<8000) return; PZ.loaded=Date.now();
  try{ const [c,b]=await Promise.all([HW.sb.from('hw_coupons').select('*').order('created_at',{ascending:false}),HW.sb.rpc('hw_boss_state')]); if(c.error) throw c.error; PZ.coupons=c.data||[]; PZ.boss=b.data||null; PZ.err='' }
  catch(e){ PZ.err='불러오기 실패: '+(e.message||e)+' — setup.sql 최신 버전을 실행했는지 확인하세요' }
  if(A.tab==='plaza') render();
}
R.plaza=()=>{
  const at=Object.assign({},ATT_DEF,C().attend||{}), wb=Object.assign({},WB_DEF,C().weekly||{}), local=HW.localAdmin||!HW.online||!HW.sb;
  const num=(path,v)=>`<input class="hwa-in sm" type="number" min="0" data-t="num" data-f="${path}" value="${esc(v)}" style="width:120px">`;
  let h=sec('출석 체크 보상',`<p class="hwa-p">매일 출석하면 기본 보상, 연속 출석 7·14·28일째에 보너스(28일 주기로 반복).</p>
      ${row('매일',num('attend.daily',at.daily)+' 글라디')}${row('7일째 보너스',num('attend.b7',at.b7)+' 글라디')}${row('14일째 보너스',num('attend.b14',at.b14)+' 글라디')}${row('28일째 보너스',num('attend.b28',at.b28)+' 글라디')}`)
  +sec('주간 보스',`<p class="hwa-p">매주 월요일 0시(한국 시간)에 새 보스로 바뀌며, 협동 전투 보스들이 돌아가며 나옵니다. 모든 플레이어의 피해를 합쳐 체력을 깎아요.</p>
      ${row('보스 체력',num('weekly.hp',wb.hp),'참여 인원에 맞춰 조절하세요 (1회 도전 피해 100~3,000)')}${row('하루 도전 횟수',num('weekly.tries',wb.tries),'저장 후 서버에도 바로 적용')}${row('참여 보상',num('weekly.part',wb.part)+' 글라디')}${row('토벌 보상',num('weekly.kill',wb.kill)+' 글라디')}
      ${local?'':PZ.boss?`<div class="hwa-kv" style="margin-top:10px"><span>이번 주</span><b>${esc(PZ.boss.week)}</b><span>누적 피해</span><b>${(PZ.boss.total||0).toLocaleString('ko-KR')} / ${(+wb.hp).toLocaleString('ko-KR')}</b><span>참여</span><b>${PZ.boss.players}명</b></div>
        <div class="hwa-acts"><button class="hwa-btn sm danger" data-a="bossReset">이번 주 기록 초기화</button><button class="hwa-btn sm" data-a="pzReload">새로고침</button></div>`:'<p class="hwa-mut">불러오는 중…</p>'}`);
  { const need=API.raidNeed?API.raidNeed():'3-3', eps=API.stories().filter(e=>!e.lock);
    h+=sec('레이드 입장 조건',`<p class="hwa-p">보스 레이드(${esc(API.coopNames()[0]||'보스 레이드')})와, 그 보스가 나오는 주에는 주간 보스까지 아래 스토리 에피소드를 <b>클리어한 사람만</b> 들어갈 수 있어요. 스토리 속 보스전(3-4 등)은 막지 않아요.</p>
      ${row('클리어해야 할 에피소드',fSel('raid.need',need,[['','조건 없음 (누구나 입장)'],...eps.map(e=>[e.id,`EP ${e.id} · ${e.t||''}`])]),'협동 전투 화면에 「잠김」과 조건 문구가 표시돼요')}`) }
  if(local) return h+sec('쿠폰',`<p class="hwa-p">쿠폰·라운지·랭킹·주간 보스는 Supabase를 연결해야 쓸 수 있어요.</p>`);
  h+=sec('쿠폰 만들기',`${row('코드',`<input class="hwa-in" id="cpCode" placeholder="비우면 자동 생성 (예: HELLOWORLD)" maxlength="32" style="text-transform:uppercase">`)}
      ${row('글라디',`<input class="hwa-in sm" id="cpGold" type="number" min="0" value="500" style="width:120px">`)}
      ${row('아이템',`<input class="hwa-in" id="cpItems" list="hwaItemList2" placeholder="예: 회복 물약×3, 목재×10">`,'쉼표로 여러 개')}
      <datalist id="hwaItemList2">${API.itemNames().map(n=>`<option value="${esc(n)}×1">`).join('')}</datalist>
      ${row('선착순',`<input class="hwa-in sm" id="cpMax" type="number" min="0" placeholder="무제한" style="width:120px">`,'비우면 무제한 · 계정당 1번')}
      ${row('사용 기간',`<select class="hwa-in" id="cpExp"><option value="">무기한</option><option value="1">1일</option><option value="3">3일</option><option value="7">7일</option><option value="30">30일</option></select>`)}
      ${row('메모',`<input class="hwa-in" id="cpMemo" placeholder="예: 오픈 기념">`)}
      <div class="hwa-acts"><button class="hwa-btn pri" data-a="cpAdd">쿠폰 만들기</button></div>`)
  +sec(`쿠폰 목록 <em>${(PZ.coupons||[]).length}</em>`,PZ.err?`<p class="hwa-err">${esc(PZ.err)}</p>`:!PZ.coupons?'<p class="hwa-mut">불러오는 중…</p>':PZ.coupons.map(c=>{ const exp=c.expires_at&&new Date(c.expires_at)<=new Date(), r=c.reward||{};
      return `<div class="hwa-li" data-row><code class="hwa-code">${esc(c.code)}</code><span style="flex:1;min-width:0"><b style="font-size:12px">${[r.gold?`${r.gold.toLocaleString('ko-KR')} 글라디`:'',itemsTxt(r.items)].filter(Boolean).join(' · ')||'보상 없음'}</b><br><small class="hwa-mut">${c.uses}${c.max_uses?` / ${c.max_uses}`:''}명 사용 · ${c.expires_at?(exp?'만료됨':'~'+new Date(c.expires_at).toLocaleDateString('ko-KR')):'무기한'}${c.memo?' · '+esc(c.memo):''}</small></span>
        <label class="hwa-chk"><input type="checkbox" data-chg="cpToggle" data-c="${esc(c.code)}" ${c.active?'checked':''}> 사용</label><button class="hwa-btn sm" data-a="codeCopyRaw" data-c="${esc(c.code)}">복사</button><button class="hwa-ib del" data-a="cpDel" data-c="${esc(c.code)}" aria-label="삭제">✕</button></div>` }).join('')||'<p class="hwa-mut">아직 쿠폰이 없어요.</p>')
  +sec('라운지 · 방명록 관리',`<p class="hwa-p">관리자로 로그인한 상태에서는 광장 › 라운지의 모든 글과, 플레이어 프로필의 모든 방명록에 삭제(✕) 버튼이 보입니다. 문제 있는 유저는 유저 탭에서 추방하면 글도 쓸 수 없어요.</p><div class="hwa-acts"><button class="hwa-btn" data-a="go" data-go="plaza">광장 보기</button></div>`);
  return h;
};
Object.assign(ACT,{
  pzReload(){ loadPlazaAdmin(true) },
  async bossReset(){ if(!PZ.boss) return; if(!await aconfirm(`${PZ.boss.week} 주간 보스 기록(모든 플레이어의 피해·도전 횟수)을 지울까요?`,'초기화',true)) return;
    const {error}=await HW.sb.from('hw_boss_hits').delete().eq('week',PZ.boss.week); if(error) toast('실패: '+error.message); else toast('이번 주 기록을 초기화했습니다'); loadPlazaAdmin(true) },
  async cpAdd(){ let code=($('#cpCode').value||'').trim().toUpperCase().replace(/\s+/g,''); if(!code){ const a=new Uint32Array(8); crypto.getRandomValues(a); code=[...a].map(x=>CODE_ABC[x%CODE_ABC.length]).join('') }
    const gold=Math.max(0,+$('#cpGold').value||0), items=parseItems($('#cpItems').value), max=+$('#cpMax').value||null, d=+$('#cpExp').value;
    if(!gold&&!items.length) return toast('글라디나 아이템 중 하나는 넣어 주세요');
    const {error}=await HW.sb.from('hw_coupons').insert({code,reward:{gold,items},max_uses:max,expires_at:d?new Date(Date.now()+d*864e5).toISOString():null,memo:$('#cpMemo').value.trim()||null});
    if(error) return toast(error.message.includes('duplicate')?'이미 있는 코드입니다':'실패: '+error.message);
    toast(`쿠폰 ${code}을(를) 만들었습니다`); copyText(code); loadPlazaAdmin(true) },
  codeCopyRaw(b){ copyText(b.dataset.c) },
  async cpToggle(el){ const {error}=await HW.sb.from('hw_coupons').update({active:el.checked}).eq('code',el.dataset.c); if(error) toast('실패: '+error.message); else toast(el.checked?'쿠폰을 켰습니다':'쿠폰을 껐습니다') },
  async cpDel(b){ if(!await aconfirm(`쿠폰 ${b.dataset.c}을(를) 삭제할까요? 사용 기록도 지워집니다.`,'삭제',true)) return; const {error}=await HW.sb.from('hw_coupons').delete().eq('code',b.dataset.c); if(error) toast('실패: '+error.message); loadPlazaAdmin(true) }
});

/* =====================================================
   편집 모드 — 화면을 클릭해 바로 수정
===================================================== */
function setEdit(on){
  HW.editMode=!!on; document.body.classList.toggle('hwa-editing',HW.editMode);
  const b=$('[data-dock="edit"]'); if(b) b.setAttribute('aria-pressed',HW.editMode);
  if(!HW.editMode){ closePop(); $('#hwaHi').style.display='none' }
  else toast('편집 모드: 바꿀 글자나 그림을 클릭하세요 (Esc로 종료)');
  if(A.tab==='home') render();
}
const isUi=el=>!!(el&&el.closest&&el.closest('.hwa,.hw-modal'));
function hiBox(el){ const h=$('#hwaHi'); if(!el){ h.style.display='none'; return } const r=el.getBoundingClientRect(); Object.assign(h.style,{display:'block',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'}) }
['pointerdown','mousedown','touchstart','dblclick','contextmenu','pointerup','mouseup'].forEach(ev=>document.addEventListener(ev,e=>{ if(HW.editMode&&!isUi(e.target)){ e.stopImmediatePropagation(); if(ev==='dblclick'||ev==='contextmenu') e.preventDefault() } },true));
document.addEventListener('pointerover',e=>{ if(!HW.editMode||isUi(e.target)||$('#hwaPop')) return; hiBox(e.target) },true);
document.addEventListener('click',e=>{
  if(isUi(e.target)) return;
  if(!HW.editMode&&!e.altKey) return;
  e.preventDefault(); e.stopImmediatePropagation();
  openPop(e);
},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){ if($('#hwaPop')){ closePop(); return } if(HW.editMode){ setEdit(false); return } }
  if((e.key==='e'||e.key==='E')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input,textarea,select,[contenteditable]')&&HW.isAdmin&&e.shiftKey){ setEdit(!HW.editMode) }
},true);
function textNodeAt(x,y,t){
  let n=null;
  if(document.caretRangeFromPoint){ const r=document.caretRangeFromPoint(x,y); n=r&&r.startContainer }
  else if(document.caretPositionFromPoint){ const p=document.caretPositionFromPoint(x,y); n=p&&p.offsetNode }
  const ok=n=>n&&n.nodeType===3&&n.nodeValue.trim()&&n.parentElement&&!n.parentElement.closest(HW.text.skipSel);
  if(ok(n)){ const rg=document.createRange(); rg.selectNodeContents(n); if([...rg.getClientRects()].some(r=>x>=r.left-3&&x<=r.right+3&&y>=r.top-3&&y<=r.bottom+3)) return n }
  /* 대안: 클릭한 요소 안의 글자 */
  const w=document.createTreeWalker(t,NodeFilter.SHOW_TEXT); let m; while((m=w.nextNode())) if(ok(m)) return m;
  return null;
}
function elSel(el){
  if(!el||el===document.body) return null;
  const parts=[]; let cur=el;
  while(cur&&cur!==document.body&&cur.nodeType===1){
    if(cur.id&&!/^hw/.test(cur.id)&&document.querySelectorAll('#'+CSS.escape(cur.id)).length===1){ parts.unshift('#'+CSS.escape(cur.id)); break }
    const p=cur.parentElement; if(!p) break; const i=[...p.children].indexOf(cur)+1; parts.unshift(`${cur.tagName.toLowerCase()}:nth-child(${i})`); cur=p;
    if(cur===document.body) parts.unshift('body');
  }
  const s=parts.join('>'); try{ return document.querySelector(s)===el?s:null }catch(e){ return null }
}
function imgTargetOf(t){
  const bind=t.closest('[data-hwimgbind]'); if(bind) return {el:bind,bind:bind.dataset.hwimgbind};
  let el=t.closest('.ph,img,.hwp-noimg,.hw-cg');
  if(!el){ let c=t; for(let i=0;i<5&&c&&c!==document.body;i++,c=c.parentElement){ const bg=getComputedStyle(c).backgroundImage; if(bg&&bg!=='none'&&!/gradient/.test(bg)&&!/^url\("data:image\/svg/.test(bg)){ el=c; break } } }
  if(!el){ let c=t; for(let i=0;i<5&&c&&c!==document.body;i++,c=c.parentElement){ const bg=getComputedStyle(c).backgroundImage; if(bg&&bg!=='none'){ el=c; break } } }
  return el?{el}:{el:t,plain:true};
}
let POP=null;
function closePop(){ const p=$('#hwaPop'); if(p) p.remove(); POP=null; hiBox(null) }
function openPop(e){
  closePop();
  const t=e.target.nodeType===1?e.target:e.target.parentElement; if(!t) return;
  const st={t,x:e.clientX,y:e.clientY};
  st.bind=t.closest('[data-hwbind]');
  if(!st.bind) st.node=textNodeAt(e.clientX,e.clientY,t);
  st.reader=t.closest('#rdText,#rdName,#rdChoice,#rdLog,#rdBox');
  if(t.matches('input[placeholder],textarea[placeholder]')) st.ph=t;
  st.img=imgTargetOf(st.node?st.node.parentElement:t);
  POP=st; drawPop();
}
function drawPop(){
  const st=POP; if(!st) return;
  let p=$('#hwaPop'); if(!p){ p=document.createElement('div'); p.id='hwaPop'; p.className='hwa hwa-pop'; document.body.appendChild(p) }
  let h='';
  if(st.bind){ const path=st.bind.dataset.hwbind, v=getPath(path); const val=v!=null?v:st.bind.textContent.trim(); const ml=st.bind.dataset.hwml||String(val).length>60||/\.(body|desc|text|syn|sum|lead)$/.test(path);
    h+=`<div class="hwa-pop-sec"><small>글 수정 · 데이터</small>${ml?`<textarea class="hwa-in" rows="6" id="hwaPopV">${esc(val)}</textarea>`:`<input class="hwa-in" id="hwaPopV" value="${esc(val)}">`}<div class="hwa-line end"><button class="hwa-btn sm pri" data-pop="saveBind">저장</button></div></div>` }
  else if(st.node){ const key=HW.text.origOf(st.node).trim(), cur=C().texts[key];
    const n=[...(function*(){ const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let x; while((x=w.nextNode())) if(HW.text.origOf(x).trim()===key) yield x })()].length;
    h+=`<div class="hwa-pop-sec"><small>텍스트 수정${n>1?` · 같은 문구 ${n}곳 함께 변경`:''}</small>${key.length>50?`<textarea class="hwa-in" rows="4" id="hwaPopV">${esc(cur??key)}</textarea>`:`<input class="hwa-in" id="hwaPopV" value="${esc(cur??key)}">`}
      ${cur!=null?`<small class="hwa-mut">원문: ${esc(key)}</small>`:''}<div class="hwa-line end">${cur!=null?`<button class="hwa-btn sm ghost" data-pop="txReset">원래대로</button>`:''}<button class="hwa-btn sm pri" data-pop="saveTx">저장</button></div></div>` }
  if(st.ph){ const key=HW.text.origAttr(st.ph,'placeholder').trim();
    h+=`<div class="hwa-pop-sec"><small>입력칸 안내 문구</small><input class="hwa-in" id="hwaPopP" value="${esc(C().texts[key]??key)}"><div class="hwa-line end"><button class="hwa-btn sm pri" data-pop="savePh">저장</button></div></div>` }
  if(st.reader){ const code=($('#rdCode')||{}).textContent||''; const m=code.match(/EP\s+(\S+)/);
    h+=`<div class="hwa-pop-sec"><small>스토리 대사</small><p class="hwa-p">대사·선택지는 스토리 편집기에서 고칩니다.</p><button class="hwa-btn sm pri" data-pop="openStory" data-id="${esc(m?m[1]:'')}">스토리 편집기 열기</button></div>` }
  /* 이미지 */
  const im=st.img, el=im.el;
  if(el&&el!==document.body&&!(st.node&&im.plain&&!im.force&&h&&false)){
    if(im.bind){ const v=getPath(im.bind);
      h+=`<div class="hwa-pop-sec"><small>이미지 · 데이터</small><div class="hwa-media">${thumb(v)}<span class="hwa-mn">${esc(v?mediaName(v):'기본 그림')}</span></div><div class="hwa-line"><button class="hwa-btn sm pri" data-pop="imgBindSet">${v?'교체':'이미지 넣기'}</button>${v?`<button class="hwa-btn sm ghost" data-pop="imgBindDel">빼기</button>`:''}</div></div>` }
    else if(im.plain&&!im.force&&!C().elimg[elSel(el)]){ h+=`<div class="hwa-pop-sec"><button class="hwa-btn sm ghost" data-pop="forceImg">이 요소에 배경 이미지 넣기…</button></div>` }
    else { const sel=elSel(el), v=sel&&C().elimg[sel];
      h+=`<div class="hwa-pop-sec"><small>이미지 · ${esc(descEl(el))}</small>${sel?`<div class="hwa-media">${v==='none'?'<span class="hwa-th none">삭제됨</span>':v?thumb(v):'<span class="hwa-th none">기본</span>'}<span class="hwa-mn">${v==='none'?'이미지 삭제됨':v?esc(mediaName(v)):'원래 모습'}</span></div>
        <div class="hwa-line"><button class="hwa-btn sm pri" data-pop="imgSet">${v&&v!=='none'?'교체':'이미지 넣기'}</button><button class="hwa-btn sm ghost" data-pop="imgNone" ${v==='none'?'disabled':''}>삭제</button>${v?`<button class="hwa-btn sm ghost" data-pop="imgReset">원래대로</button>`:''}<button class="hwa-btn sm ghost" data-pop="up" title="바깥 요소 선택">↖ 상위 요소</button></div>
        <small class="hwa-mut">목록처럼 다시 그려지는 곳은 같은 위치에 적용됩니다.</small>`:'<p class="hwa-mut">이 요소는 위치를 특정할 수 없어 이미지를 넣을 수 없습니다.</p>'}</div>` }
  }
  if(!h) h='<p class="hwa-mut">이곳에는 수정할 글자가 없습니다.</p>';
  p.innerHTML=`<div class="hwa-pop-h"><b>편집</b><button class="hwa-x" data-pop="close" aria-label="닫기">✕</button></div>${h}`;
  hiBox(el&&el!==document.body?el:st.t);
  const W=Math.min(340,innerWidth-16); p.style.width=W+'px';
  const r=p.getBoundingClientRect(); let x=st.x+14, y=st.y+14; if(x+W>innerWidth-8) x=Math.max(8,st.x-W-14); if(y+r.height>innerHeight-8) y=Math.max(8,innerHeight-r.height-8);
  p.style.left=x+'px'; p.style.top=y+'px';
  p.onclick=popClick; p.onkeydown=ev=>{ if(ev.key==='Enter'&&ev.target.tagName==='INPUT'){ ev.preventDefault(); const b=p.querySelector('.hwa-pop-sec [data-pop^="save"]'); b&&b.click() } };
  setTimeout(()=>{ const f=p.querySelector('#hwaPopV,#hwaPopP'); if(f){ f.focus(); f.select&&f.select() } },20);
}
function descEl(el){ if(el.matches('.ph')) return '그림 자리'; if(el.tagName==='IMG') return '그림'; return el.tagName.toLowerCase()+(el.className&&typeof el.className==='string'?'.'+el.className.trim().split(/\s+/)[0]:'') }
function reopenLetterIfOpen(){ const l=$('#hwLetter'); if(l&&!l.hidden){ const b=l.querySelector('[data-hwbind]'); const m=b&&b.dataset.hwbind.match(/^pages\.([^.]+)\.blocks\.(\d+)/); if(m) HW.openLetter(m[1],+m[2]) } }
async function popClick(e){
  const b=e.target.closest('[data-pop]'); if(!b) return; const st=POP; const k=b.dataset.pop;
  if(k==='close') return closePop();
  if(k==='saveBind'){ const path=st.bind.dataset.hwbind; setPath(path,$('#hwaPopV').value); commitPath(path); reopenLetterIfOpen(); closePop(); toast('저장했습니다'); render(); return }
  if(k==='saveTx'){ setText(HW.text.origOf(st.node),$('#hwaPopV').value); closePop(); toast('저장했습니다'); render(); return }
  if(k==='txReset'){ setText(HW.text.origOf(st.node),null); closePop(); render(); return }
  if(k==='savePh'){ setText(HW.text.origAttr(st.ph,'placeholder'),$('#hwaPopP').value); closePop(); return }
  if(k==='openStory'){ closePop(); setEdit(false); const id=b.dataset.id; A.tab='story'; A.stSub='ep'; const S=C().story||API.snapshot('story'); const ch=S.find(c=>(c.eps||[]).some(x=>x.id===id)); if(ch){ A.stCh=ch.id; A.open.add('ep-'+id) } togglePanel(true); return }
  if(k==='imgBindSet'){ const v=await pickMedia('image',getPath(st.img.bind),{none:false}); if(!v) return; setPath(st.img.bind,v); commitPath(st.img.bind); reopenLetterIfOpen(); closePop(); render(); return }
  if(k==='imgBindDel'){ setPath(st.img.bind,''); commitPath(st.img.bind); closePop(); render(); return }
  const sel=elSel(st.img.el);
  if(k==='imgSet'){ const v=await pickMedia('image',C().elimg[sel],{none:false}); if(!v) return; C().elimg[sel]=v; commitRoot('elimg'); drawPop(); render(); return }
  if(k==='imgNone'){ C().elimg[sel]='none'; commitRoot('elimg'); drawPop(); render(); return }
  if(k==='imgReset'){ delete C().elimg[sel]; commitRoot('elimg'); drawPop(); render(); return }
  if(k==='forceImg'){ st.img.force=true; drawPop(); return }
  if(k==='up'){ const p=st.img.el.parentElement; if(p&&p!==document.body){ st.img={el:p}; drawPop() } return }
}
window.addEventListener('resize',()=>{ if(POP) closePop() });
window.addEventListener('scroll',e=>{ if(POP&&!isUi(e.target)) closePop() },true);

/* ---------------- 시작 ---------------- */
function start(){ mount(); toast('관리자로 로그인했습니다 — 왼쪽 아래 ADMIN 버튼'); }
const s=document.createElement('script'); s.src='js/admin-story.js'; s.onload=start; s.onerror=()=>{ console.error('admin-story.js 로드 실패'); start() }; document.body.appendChild(s);
})();
