/* =====================================================
   HELLO WORLD — 스토리 대본 ↔ 데이터 변환 (관리자 전용)
   게임의 대사 데이터 {s,t,bg,img,bgm,f,c:[{l,k,r:[…]}]} 를
   사람이 쓰기 쉬운 대본 텍스트로 바꾸고, 다시 데이터로 읽는다.
===================================================== */
(function(){
'use strict';
const HELP=`화자: 대사             예) 엘리: 아, 깨어났네요.
: 내레이션              (화자 없이 쓰면 내레이션 — 앞에 ':'를 붙여도 됨)
{motive:memory} 하루: 대사   → 해당 선택을 했을 때만 나오는 대사
하루 / {이름}          → 주인공 자리. 화면에서는 항상 유저 닉네임으로 바뀜 (조사 이/가·은/는도 자동)

[배경 forest]          → 다음 대사부터 배경 바꾸기 (스토리 › 배경 탭의 키)
[이미지 i_xxxx]        → 화면 가운데 그림(CG) 띄우기 · [이미지 끄기]
[BGM a_xxxx]           → 이 대사부터 음악 바꾸기 · [BGM 끄기] · [BGM 원래대로]
  ※ 이미지/BGM은 위의 「+ 그림」 「+ BGM」 버튼으로 넣으면 ID가 자동 입력됩니다.

[선택]
* 선택지 문구 = 플래그:값
  하루: 고른 뒤 이어지는 대사 (들여쓰기)
* 다른 선택지 = 플래그:값2
  : 내레이션
[/선택]`;

const SPEAKER=/^([^\s:：\[\]{}*>]{1,12})\s*[:：]\s?(.*)$/;
function lineText(l){
  const cond=l.f?`{${l.f}} `:'';
  if(l.s) return `${cond}${l.s}: ${l.t||''}`;
  const t=l.t||'';
  return cond+(SPEAKER.test(t)||/^[\[{*:：]/.test(t)?': '+t:t);
}
function dirs(l,ind){
  const o=[];
  if(l.bg) o.push(`${ind}[배경 ${l.bg}]`);
  if(l.img) o.push(`${ind}[이미지 ${l.img==='off'?'끄기':l.img}]`);
  if(l.bgm) o.push(`${ind}[BGM ${l.bgm==='off'?'끄기':l.bgm==='reset'?'원래대로':l.bgm}]`);
  return o;
}
function toText(lines){
  const out=[];
  (lines||[]).forEach(l=>{
    if(l.c){ out.push('[선택]'); l.c.forEach(o=>{ out.push(`* ${o.l||''} = ${o.k||''}`); (o.r||[]).forEach(r=>{ out.push(...dirs(r,'  ')); out.push('  '+lineText(r)) }) }); out.push('[/선택]'); return }
    out.push(...dirs(l,''));
    out.push(lineText(l));
  });
  return out.join('\n');
}
function parse(text){
  const lines=[], errors=[];
  let pend={}, choice=null, opt=null;
  const rows=String(text||'').replace(/\r/g,'').split('\n');
  const mediaOk=id=>{ const m=window.HW&&window.HW.content&&window.HW.content.media; if(!m) return id; if(m[id]) return id; const f=Object.entries(m).find(([,v])=>v.name===id); return f?f[0]:id };
  rows.forEach((raw,n)=>{
    const ln=n+1, s=raw.trim();
    if(!s||s.startsWith('//')) return;
    let m;
    if(s==='[선택]'){ if(choice) errors.push(`${ln}행: [선택] 안에 [선택]을 넣을 수 없습니다`); choice={c:[]}; opt=null; return }
    if(s==='[/선택]'){ if(!choice){ errors.push(`${ln}행: 짝이 없는 [/선택]`); return } if(!choice.c.length) errors.push(`${ln}행: 선택지가 없습니다`); lines.push(choice); choice=null; opt=null; return }
    if(choice&&(m=s.match(/^\*\s*(.*?)\s*=\s*([^=]+:[^=]+)$/))){ opt={l:m[1],k:m[2].trim(),r:[]}; choice.c.push(opt); return }
    if(choice&&s.startsWith('*')){ errors.push(`${ln}행: 선택지는 「* 문구 = 플래그:값」 형식이어야 합니다`); return }
    if((m=s.match(/^\[배경\s+([^\]]+)\]$/))){ pend.bg=m[1].trim(); return }
    if((m=s.match(/^\[이미지\s+([^\]]+)\]$/))){ const v=m[1].trim(); pend.img=v==='끄기'?'off':mediaOk(v); return }
    if((m=s.match(/^\[BGM\s+([^\]]+)\]$/i))){ const v=m[1].trim(); pend.bgm=v==='끄기'?'off':v==='원래대로'?'reset':mediaOk(v); return }
    if(/^\[.*\]$/.test(s)){ errors.push(`${ln}행: 알 수 없는 명령 ${s}`); return }
    let body=s, f=null;
    if((m=body.match(/^\{([^}:]+:[^}]+)\}\s*(.*)$/))){ f=m[1].trim(); body=m[2] }
    const L={};
    if(body.startsWith(':')||body.startsWith('：')){ L.s=''; L.t=body.slice(1).trim() }
    else if((m=body.match(SPEAKER))){ L.s=m[1]; L.t=m[2].trim() }
    else { L.s=''; L.t=body }
    if(!L.t){ errors.push(`${ln}행: 대사가 비어 있습니다`); return }
    Object.assign(L,pend); pend={}; if(f) L.f=f;
    if(choice){ if(!opt){ errors.push(`${ln}행: 선택지(*) 아래에 대사를 써 주세요`); return } opt.r.push(L) }
    else lines.push(L);
  });
  if(choice) errors.push('[선택]이 [/선택]으로 닫히지 않았습니다');
  if(Object.keys(pend).length) errors.push('마지막 [배경]/[이미지]/[BGM] 뒤에 대사가 없습니다');
  return {lines,errors};
}
window.HW_SCRIPT={toText,parse,HELP};
})();
