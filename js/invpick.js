/* =====================================================
   HELLO WORLD — 작은 인벤토리 창 (선물 보내기 · 비밀 산타 · 거래소 판매 등록)
   ─ 드롭다운 대신 가방처럼 아이템 카드를 눌러 고름 · 검색 · 분류 탭
   ─ 시간이 지나도 저절로 닫히지 않음 (✕ · 닫기 · Esc로만 닫힘). 다른 화면이 새로 그려져도 영향 없음
   ─ HW_INVPICK.compose({...})  여러 아이템 + 글라디 + 한마디 → onSend(items, gold, msg) → {ok, msg}
     HW_INVPICK.sell({...})     아이템 하나 + 수량 + 개당 가격 → onSell(name, qty, price) → {ok, msg}
     HW_INVPICK.pick({...})     아이템 하나 고르기 → onPick(name)
   의존: game.js(HW_API) · art.js(카드 그림: .ph > span "IT")
===================================================== */
(function(){
'use strict';
if(window.HW_INVPICK) return;
const API=window.HW_API;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');
const say=m=>{ try{ API.toast(m) }catch(e){} };
const SFX=n=>{ try{ window.SFX&&window.SFX(n) }catch(e){} };
const QL=n=>window.HW_QUAL?window.HW_QUAL.label(n):esc(n);
const CATS=['전체','장비','소모품','요리','재료','도구'];
const info=n=>{ try{ return API.itemInfo(n)||{} }catch(e){ return {} } };
const inv=()=>{ try{ return API.getState().inv||{} }catch(e){ return {} } };
const gold=()=>{ try{ return API.getState().gold||0 }catch(e){ return 0 } };
const catOf=n=>{ const c=info(n).cat||'재료'; return CATS.includes(c)?c:'재료' };

let P=null;   /* 지금 열린 창의 상태 */
function own(){ return Object.entries(inv()).filter(([n,v])=>v>0&&n!=='글라디'&&!info(n).bound&&(!P.filter||P.filter(n,v))).sort((a,b)=>a[0].localeCompare(b[0],'ko')) }
function box(){
  let el=$('#hwInvPick');
  if(!el){ el=document.createElement('div'); el.id='hwInvPick'; el.className='hw-ip'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); el.setAttribute('aria-labelledby','hwIpH'); el.hidden=true; document.body.appendChild(el) }
  return el;
}
function open(o){ P=Object.assign({q:'',cat:'전체',sel:{},pick:null,qty:1,price:null,gold:0,msg:'',busy:false,done:null},o); box().hidden=false; render(); setTimeout(()=>{ const q=$('#hwInvPick [data-ipq]'); q&&q.focus() },30) }
function close(){ const el=$('#hwInvPick'); if(el){ el.hidden=true; el.innerHTML='' } const f=P&&P.onClose; P=null; f&&f() }
const left=n=>(inv()[n]||0)-(P.sel[n]||0);

function grid(){
  const L=own(), cnt={}; L.forEach(([n])=>{ const c=catOf(n); cnt[c]=(cnt[c]||0)+1 });
  const q=P.q.trim(), list=L.filter(([n])=>(P.cat==='전체'||catOf(n)===P.cat)&&(!q||n.includes(q)));
  return `<div class="hw-ip-tools"><input type="search" data-ipq value="${esc(P.q)}" placeholder="아이템 이름으로 찾기" aria-label="아이템 검색">
      <div class="hw-ip-cats" role="tablist" aria-label="분류">${CATS.map(c=>`<button type="button" role="tab" aria-selected="${c===P.cat}" data-ipcat="${c}">${c}<small>${c==='전체'?L.length:cnt[c]||0}</small></button>`).join('')}</div></div>
    <div class="hw-ip-grid iv-grid">${list.length?list.map(([n,v])=>{ const on=P.mode==='compose'?!!P.sel[n]:P.pick===n, l=P.mode==='compose'?v-(P.sel[n]||0):v;
      return `<button type="button" class="iv ${on?'on':''}" data-ipit="${esc(n)}" aria-pressed="${on}" ${P.mode==='compose'&&l<=0?'disabled':''}><div class="ph"><span>IT</span></div><b>${QL(n)}</b><em>${l}</em></button>` }).join('')
      :`<p class="hw-ip-empty">${L.length?'찾는 아이템이 없어요':'보낼 수 있는 아이템이 없어요 (귀속 아이템은 보낼 수 없어요)'}</p>`}</div>`;
}
function foot(){
  if(P.done) return `<div class="hw-ip-done"><b>${esc(P.done)}</b><div class="hw-ip-acts"><button type="button" class="btn" data-ipagain>${esc(P.againLabel||'하나 더')}</button><button type="button" class="btn solid" data-ipx>닫기</button></div></div>`;
  if(P.mode==='compose'){
    const S=Object.entries(P.sel);
    return `<div class="hw-ip-foot"><div class="hw-ip-sel"><small class="eyebrow">보낼 아이템 · ${S.length} / ${P.maxKinds}종</small>
        ${S.length?S.map(([n,q])=>`<div class="hw-ip-row"><b>${QL(n)}</b><span class="hw-ip-step"><button type="button" data-ipdec="${esc(n)}" aria-label="하나 빼기">−</button><input type="number" min="1" max="${inv()[n]||1}" value="${q}" data-ipqty="${esc(n)}" aria-label="${esc(n)} 수량"><button type="button" data-ipinc="${esc(n)}" aria-label="하나 더">＋</button><button type="button" class="hw-ip-max" data-ipmax="${esc(n)}">전부</button></span><button type="button" class="hw-ip-rm" data-iprm="${esc(n)}" aria-label="${esc(n)} 빼기">✕</button></div>`).join('')
          :'<p class="hw-ip-hint">위에서 아이템을 누르면 여기에 담겨요 (한 번 더 누르면 하나 더)</p>'}</div>
      ${P.gold!==false?`<label class="hw-ip-gold"><span class="coin"></span><input type="number" min="0" max="${Math.min(100000,gold())}" value="${P.goldV||0}" data-ipgold aria-label="보낼 글라디"><span>글라디 · 보유 ${fmt(gold())}</span></label>`:''}
      ${P.msgMax?`<input class="hw-ip-msg" maxlength="${P.msgMax}" value="${esc(P.msg)}" data-ipmsg placeholder="${esc(P.msgPh||'함께 보낼 한마디 (선택)')}">`:''}
      <div class="hw-ip-acts"><small>${esc(P.note||'')}</small><button type="button" class="btn ghost" data-ipx>취소</button><button type="button" class="btn solid" data-ipsend ${P.busy?'disabled':''}>${P.busy?'보내는 중…':esc(P.okLabel||'보내기')}</button></div></div>`;
  }
  if(P.mode==='sell'){
    const n=P.pick, have=n?inv()[n]||0:0, fee=P.fee||0, q=Math.max(1,Math.min(have||1,P.qty||1)), pr=P.price!=null?P.price:(n?Math.max(1,Math.round((info(n).price||10)*1.2)):10);
    return `<div class="hw-ip-foot">${n?`<div class="hw-ip-row big"><div class="iv on"><div class="ph"><span>IT</span></div><b>${QL(n)}</b></div><div><b>${QL(n)}</b><small>${esc(catOf(n))} · 보유 ${have} · 상점 가격 ${fmt(info(n).price||0)}</small></div></div>
        <div class="hw-ip-f"><label>수량<span class="hw-ip-step"><button type="button" data-ipsq="-1" aria-label="하나 빼기">−</button><input type="number" min="1" max="${Math.min(999,have)}" value="${q}" data-ipsqty aria-label="수량"><button type="button" data-ipsq="1" aria-label="하나 더">＋</button><button type="button" class="hw-ip-max" data-ipsq="max">전부</button></span></label>
          <label>개당 가격<input type="number" min="1" max="100000" value="${pr}" data-ipprice aria-label="개당 가격"></label></div>
        <p class="hw-ip-calc">총 ${fmt(q*pr)} 글라디 · 판매되면 ${fmt(Math.floor(q*pr*(1-fee)))} 글라디 (수수료 ${Math.round(fee*100)}%)</p>`
      :'<p class="hw-ip-hint">위에서 판매할 아이템을 골라 주세요</p>'}
      <div class="hw-ip-acts"><small>${esc(P.note||'')}</small><button type="button" class="btn ghost" data-ipx>취소</button><button type="button" class="btn solid" data-ipsell ${!n||P.busy?'disabled':''}>${P.busy?'등록 중…':'판매 등록'}</button></div></div>`;
  }
  return `<div class="hw-ip-foot"><div class="hw-ip-acts"><small>${esc(P.note||'아이템을 누르면 바로 골라져요')}</small><button type="button" class="btn ghost" data-ipx>닫기</button></div></div>`;
}
function render(){
  if(!P) return; const el=box();
  const fq=document.activeElement&&document.activeElement.matches&&document.activeElement.matches('[data-ipq]'), pos=fq?document.activeElement.selectionStart:0;
  const scroll=(el.querySelector('.hw-ip-grid')||{}).scrollTop||0;
  el.innerHTML=`<div class="hw-ip-card"><div class="hw-ip-hd"><div><small class="eyebrow">${esc(P.sub||'INVENTORY')}</small><b id="hwIpH">${esc(P.title||'아이템 고르기')}</b></div><button type="button" class="duo-x" data-ipx aria-label="닫기">✕</button></div>
    ${P.done?'':grid()}${foot()}</div>`;
  const g=el.querySelector('.hw-ip-grid'); if(g) g.scrollTop=scroll;
  if(fq){ const q=el.querySelector('[data-ipq]'); if(q){ q.focus(); try{ q.setSelectionRange(pos,pos) }catch(e){} } }
}
function readFields(){
  const el=$('#hwInvPick'); if(!el||!P) return;
  el.querySelectorAll('[data-ipqty]').forEach(i=>{ const n=i.dataset.ipqty, v=Math.max(1,Math.min(inv()[n]||1,Math.floor(+i.value||1))); if(P.sel[n]) P.sel[n]=v });
  const g=el.querySelector('[data-ipgold]'); if(g) P.goldV=Math.max(0,Math.min(gold(),100000,Math.floor(+g.value||0)));
  const m=el.querySelector('[data-ipmsg]'); if(m) P.msg=m.value;
  const sq=el.querySelector('[data-ipsqty]'); if(sq) P.qty=Math.max(1,Math.floor(+sq.value||1));
  const pr=el.querySelector('[data-ipprice]'); if(pr) P.price=Math.max(1,Math.min(100000,Math.floor(+pr.value||1)));
}
async function doSend(){
  readFields(); const items={...P.sel}, g=P.gold!==false?(P.goldV||0):0;
  for(const [n,q] of Object.entries(items)) if((inv()[n]||0)<q) return say(`${n}이(가) 부족해요 (보유 ${inv()[n]||0})`);
  if(P.needItem&&!Object.keys(items).length&&!g&&!(P.msgOnly&&P.msg.trim())) return say(P.emptyMsg||'보낼 아이템이나 글라디를 골라 주세요');
  P.busy=true; render();
  let r; try{ r=await P.onSend(items,g,P.msg.trim()) }catch(e){ r={ok:false,msg:'실패: '+(e.message||e)} }
  if(!P) return;
  P.busy=false;
  if(r&&r.ok){ P.done=r.msg||'보냈어요!'; P.sel={}; P.goldV=0; P.msg=''; SFX('ok') } else say((r&&r.msg)||'보낼 수 없어요');
  render();
}
async function doSell(){
  readFields(); const n=P.pick, have=inv()[n]||0, q=Math.min(P.qty||1,have), pr=P.price!=null?P.price:Math.max(1,Math.round((info(n).price||10)*1.2));
  if(!n) return; if(!(q>=1&&q<=have)) return say('수량을 확인해 주세요'); if(q*pr>100000) return say('총액은 100,000 글라디까지예요');
  P.busy=true; render();
  let r; try{ r=await P.onSell(n,q,pr) }catch(e){ r={ok:false,msg:'실패: '+(e.message||e)} }
  if(!P) return;
  P.busy=false;
  if(r&&r.ok){ P.done=r.msg||'판매 등록 완료!'; P.pick=null; P.qty=1; P.price=null; SFX('ok') } else say((r&&r.msg)||'등록할 수 없어요');
  render();
}

document.addEventListener('click',e=>{
  const el=$('#hwInvPick'); if(!P||!el||el.hidden) return;
  if(e.target===el) return;          /* 바깥 어두운 곳을 눌러도 닫지 않음 (실수로 꺼지지 않게) */
  const t=e.target.closest('[data-ipx],[data-ipcat],[data-ipit],[data-ipdec],[data-ipinc],[data-ipmax],[data-iprm],[data-ipsend],[data-ipsell],[data-ipsq],[data-ipagain]'); if(!t||!el.contains(t)) return;
  const d=t.dataset; readFields();
  if('ipx' in d) return close();
  if('ipagain' in d){ P.done=null; return render() }
  if(d.ipcat){ P.cat=d.ipcat; return render() }
  if(d.ipit!=null){ const n=d.ipit;
    if(P.mode==='pick'){ const f=P.onPick; close(); f&&f(n); return }
    if(P.mode==='sell'){ if(P.pick!==n){ P.pick=n; P.qty=1; P.price=null } return render() }
    if(!P.sel[n]&&Object.keys(P.sel).length>=P.maxKinds) return say(`한 번에 ${P.maxKinds}종까지 보낼 수 있어요`);
    if(left(n)<=0) return; P.sel[n]=(P.sel[n]||0)+1; SFX('tap'); return render() }
  if(d.ipdec){ const n=d.ipdec; P.sel[n]=(P.sel[n]||1)-1; if(P.sel[n]<=0) delete P.sel[n]; return render() }
  if(d.ipinc){ const n=d.ipinc; if(left(n)>0) P.sel[n]++; return render() }
  if(d.ipmax){ const n=d.ipmax; P.sel[n]=Math.min(999,inv()[n]||1); return render() }
  if(d.iprm){ delete P.sel[d.iprm]; return render() }
  if(d.ipsq){ const have=inv()[P.pick]||1; P.qty=d.ipsq==='max'?Math.min(999,have):Math.max(1,Math.min(have,(P.qty||1)+(+d.ipsq))); return render() }
  if('ipsend' in d) return doSend();
  if('ipsell' in d) return doSell();
});
document.addEventListener('input',e=>{
  if(!P) return; const t=e.target;
  if(t.matches('#hwInvPick [data-ipq]')){ P.q=t.value; render() }
  else if(t.matches('#hwInvPick [data-ipsqty],#hwInvPick [data-ipprice]')){ readFields(); const c=$('#hwInvPick .hw-ip-calc'); if(c&&P.pick){ const fee=P.fee||0, q=P.qty||1, pr=P.price||1; c.textContent=`총 ${fmt(q*pr)} 글라디 · 판매되면 ${fmt(Math.floor(q*pr*(1-fee)))} 글라디 (수수료 ${Math.round(fee*100)}%)` } }
});
document.addEventListener('change',e=>{ if(P&&e.target.matches('#hwInvPick [data-ipqty]')){ readFields(); render() } });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&P&&!$('#hwInvPick').hidden){ e.preventDefault(); close() } });

window.HW_INVPICK={
  compose:o=>open({mode:'compose',maxKinds:3,needItem:true,...o}),
  sell:o=>open({mode:'sell',...o}),
  pick:o=>open({mode:'pick',...o}),
  close, get open(){ return !!P }
};
})();
