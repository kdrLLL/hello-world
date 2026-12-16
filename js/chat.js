/* =====================================================
   HELLO WORLD — 월드 채팅 (서버 연결)
   화면 아래 CHAT 창 · 소셜 화면의 「월드」 채널을 Supabase hw_chat 테이블과 실시간으로 연결
   · 들어오면 최근 60개를 불러오고, 새 메시지는 실시간으로 받음
   · 서버가 준비되지 않았으면(setup.sql 이전) 예전처럼 내 화면에만 표시
===================================================== */
(()=>{
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const me=()=>HW.user&&HW.user.id;
const COLS='id,user_id,nick,title,body,created_at';
const MSG={slow:'조금만 천천히 보내 주세요',length:'1~200자로 보내 주세요',login:'채팅은 로그인한 계정에서 쓸 수 있어요'};
let ready=false, broken=false, ch=null, lastSend=0;

const toMsg=r=>({id:'c'+r.id, ch:'all', uid:r.user_id, w:r.user_id&&r.user_id===me()?'하루':(r.nick||'이름 없는 시드'), title:r.title||null, t:r.body});

async function load(){
  if(!online()) return;
  try{
    const {data,error}=await HW.sb.from('hw_chat').select(COLS).eq('ch','world').order('id',{ascending:false}).limit(60);
    if(error) throw error;
    API.chatLoad((data||[]).reverse().map(toMsg));
    ready=true; broken=false;
  }catch(e){ broken=true; console.warn('[HW] 채팅 서버 준비 안 됨 — setup.sql 최신 버전을 실행하세요',e) }
  live();
}
function live(){
  if(ch||!online()||broken) return;
  try{
    ch=HW.sb.channel('hw-chat-world').on('postgres_changes',{event:'INSERT',schema:'public',table:'hw_chat',filter:'ch=eq.world'},p=>{ if(p.new) API.chatIn(toMsg(p.new)) })
      .on('postgres_changes',{event:'DELETE',schema:'public',table:'hw_chat'},()=>{ load() })
      .subscribe();
  }catch(e){}
}

window.HW_CHATNET={
  /* true를 돌려주면 서버가 처리(실시간으로 돌아와 표시), false면 예전처럼 내 화면에만 */
  send(text){
    if(!online()){ if(HW.sb&&!HW.user){ API.toast(MSG.login); return true } return false }
    if(broken) return false;
    const now=Date.now(); if(now-lastSend<1000){ API.toast(MSG.slow); return true } lastSend=now;
    HW.sb.rpc('hw_chat_send',{p_ch:'world',p_body:text,p_to:null}).then(({data,error})=>{
      if(error){ if(/hw_chat_send|does not exist|schema cache/i.test(error.message||'')){ broken=true; API.toast('채팅 서버가 아직 준비되지 않았어요 (관리자: setup.sql 실행)'); API.chatIn({ch:'all',w:'하루',t:text}) } else API.toast('보내지 못했어요: '+error.message); return }
      if(!data||!data.ok){ API.toast(MSG[data&&data.reason]||'보내지 못했어요'); return }
      /* 실시간이 늦거나 끊긴 경우를 대비해 바로 내 메시지를 가져와 표시 */
      HW.sb.from('hw_chat').select(COLS).eq('id',data.id).maybeSingle().then(({data:r})=>{ if(r) API.chatIn(toMsg(r)) });
    }).catch(e=>API.toast('보내지 못했어요: '+(e.message||e)));
    return true;
  },
  reload:load,
  get ready(){ return ready }
};

if(HW.on){ HW.on('playerLoaded',()=>{ if(online()&&!ready) load() }) }
if(online()) load();
setInterval(()=>{ if(online()&&!broken&&document.visibilityState==='visible'&&!ch) load() },30000);
})();
