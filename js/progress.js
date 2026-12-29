/* =====================================================
   HELLO WORLD — 성장 · 도감 · 도움말
   · 캐릭터 레벨 (최대 30): 협동 전투 승리 · 스토리 · 생활 활동으로 경험치 → 레벨업마다 스킬 포인트 +1 · 스탯 포인트 +2
   · 물고기 도감: 직접 낚은 물고기만 아카이브 「물고기」에 정보가 열림
   · 씨앗 발견: 탐사에서 발견하거나 가진 적이 있는 씨앗만 농장·보급창에서 구매 가능 (감자는 처음부터)
   · 캐릭터 소개: 캐릭터 화면에서 쓰고, 프로필에 보임 (서버 hw_profiles.bio)
   · 도움말 창: 헤더의 「?」
   상태는 플레이어 진행 저장의 px 칸에 함께 저장됨
   의존: js/game.js(HW_API) · js/hw-core.js(HW) · js/achievements.js(HW_ev)
===================================================== */
(()=>{
'use strict';
const API=window.HW_API, HW=window.HW;
if(!API||!HW) return;
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>(+n||0).toLocaleString('ko-KR');
const online=()=>!!(HW.sb&&HW.user&&!HW.localAdmin);
const say=m=>API.toast(m);
const MAX=30;
const need=l=>80+(l-1)*40;                       /* Lv.l → l+1 에 필요한 경험치 */
const BATTLE_EXP=[150,100,70,120,200,250];       /* 협동 전투 종류별 (COOP 순서) · 마지막은 오늘의 보스 */
const fresh=()=>({clv:1,cexp:0,fish:{},fishAt:{},seeds:['감자'],wed:null,got:{},met:['하루'],zones:[],zpity:{},daily:null,role:'딜러',job:{c:null,l:null},jx:{},ls:{dex:0,sense:0},lsp:0});
let P=fresh();

/* ---------------- 저장 ---------------- */
function set(px){ P=Object.assign(fresh(),px&&typeof px==='object'?JSON.parse(JSON.stringify(px)):{}); if(!Array.isArray(P.seeds)) P.seeds=['감자']; if(!P.seeds.includes('감자')) P.seeds.unshift('감자'); P.clv=Math.max(1,Math.min(MAX,+P.clv||1)); (API.setMyRole&&API.setMyRole(P.role||'딜러')),API.setMyLv&&API.setMyLv(P.clv) }
const get=()=>JSON.parse(JSON.stringify(P));
const ROLES={'탱커':'최대 HP +15% · 받는 피해 -15% · 보스가 더 자주 노림','딜러':'주는 피해 +15%','서포터':'회복량 +25% · 턴마다 SP 회복 +5%'};
/* ---------------- 직업 (전투 1개 + 생활 1개) · 직업 레벨 · 생활 스탯 ----------------
   전투 직업을 고르면 포지션(탱커 · 딜러 · 서포터)이 자동으로 정해짐 */
const JOBS={
 '딜러':{type:'c',list:{'검사':'검술 주사위 +2 (직업 Lv.4마다 +1 추가)','마법사':'마법 주사위 +2 (직업 Lv.4마다 +1 추가)','사수':'치명타 확률 +10% (직업 Lv당 +1%)','암살자':'화상·중독 +1라운드 · 처형 조건 체력 40%'}},
 '서포터':{type:'c',list:{'치유사':'회복량 +20% (직업 Lv당 +2%)','음유시인':'수호·유틸·회복 스킬을 쓰면 파티 전체 SP +8%','점술사':'모든 주사위 최소 눈 +2'}},
 '탱커':{type:'c',list:{'수호기사':'받는 피해 -10% · 방화벽 피해 감소 70% → 80%','방패병':'읽기 전용 · 격리 구역 · 하한 보정 쿨타임 -1턴 · 전투 시작 시 보호막','성기사':'피격될 때마다 HP 4% 회복 · 회복량 +10%'}},
 '제작':{type:'l',list:{'대장장이':'장비 제작 품질 주사위 +1','세공사':'세공 숙련도 경험치 +30%','요리사':'요리 숙련도 경험치 +30%','연금술사':'수액을 만들 때 하나 더'}},
 '생활':{type:'l',list:{'낚시꾼':'낚시 초록 구간 +4','농부':'수확할 때 작물 +1','광부':'곡괭이 피해 +1','탐험가':'탐사 시간 -20%'}}
};
/* 세계관 이름 · 소개 (내부 이름은 그대로 두고 화면에만 이 이름을 씀 — 저장된 직업 · 스킬 연결이 깨지지 않게) */
const JOB_NAME={'검사':'절단검사','마법사':'공명술사','사수':'측량저격수','암살자':'그늘사냥꾼','치유사':'배양사','음유시인':'신호수','점술사':'난수술사',
 '수호기사':'방벽기사','방패병':'격벽병','성기사':'광합기사','대장장이':'단조공','세공사':'결정세공사','요리사':'보급조리사','연금술사':'수액조제사',
 '낚시꾼':'수원조사원','농부':'녹화사','광부':'지층채굴사','탐험가':'개척탐사대원'};
const JOB_LORE={
 '절단검사':'백화 덩굴을 끊어 내던 개척용 절단날을 검으로 벼려 든 시드. 앞장서서 길을 연다.',
 '공명술사':'아크의 신호 마스트에서 흘러나오는 출력을 몸으로 공명시켜 힘으로 바꾸는 시드.',
 '측량저격수':'지형을 재던 측량 레이저로 약점을 정확히 꿰뚫는다. 거리를 재는 눈이 곧 무기.',
 '그늘사냥꾼':'백화를 뿌리째 말려 죽이는 독과 불을 다루는 시드. 그늘 속에서 조용히 끝낸다.',
 '배양사':'배양실에서 잠든 시드를 깨우던 기술로 동료의 상처를 되살린다.',
 '신호수':'노래처럼 신호를 띄워 동료들의 호흡을 맞춘다. 신호가 닿는 곳마다 기운이 돈다.',
 '난수술사':'주사위의 눈, 곧 세계의 난수를 읽는 시드. 운이 나쁜 날도 바닥까지는 떨어지지 않는다.',
 '방벽기사':'아크의 마지막 방벽을 지키던 기사. 동료 앞에 서서 모든 것을 받아 낸다.',
 '격벽병':'아크 격벽 판을 그대로 떼어 방패로 든 시드. 단단함으로 시간을 번다.',
 '광합기사':'빛을 받아 상처를 메우는 초록 갑주의 기사. 맞을수록 자라난다.',
 '단조공':'폐광에서 캐낸 금속을 두드려 장비를 만든다. 망치질 한 번에 품질이 갈린다.',
 '결정세공사':'원석의 결을 읽어 장신구로 깎아 내는 시드. 결정 속의 빛을 놓치지 않는다.',
 '보급조리사':'탐사대가 굶지 않게 하는 보급의 달인. 재료를 아끼고 맛을 남긴다.',
 '수액조제사':'약초와 버섯으로 회복 수액을 달여 내는 시드. 한 번에 하나를 더 만든다.',
 '수원조사원':'호수와 강의 물길을 조사하며 생태를 되살리는 시드. 물고기의 움직임을 안다.',
 '녹화사':'행성을 다시 초록으로 덮는 테라포밍의 손. 흙을 일구면 한 포기가 더 자란다.',
 '지층채굴사':'지층의 결을 따라 곡괭이를 내리치는 시드. 한 번에 더 깊이 판다.',
 '개척탐사대원':'아무도 가지 않은 곳에 먼저 발자국을 남기는 시드. 지름길을 잘 안다.'};
const jName=j=>JOB_NAME[j]||j;
window.HW_JOBNAME=jName;
const JMAX=10, jneed=l=>60+l*40;
const famOf=j=>Object.keys(JOBS).find(f=>JOBS[f].list[j]);
const jobOn=j=>P.job&&(P.job.c===j||P.job.l===j);
const jlv=j=>(P.jx[j]&&P.jx[j].lv)||1;
function setJob(j){
  const f=famOf(j); if(!f) return; const T=JOBS[f].type;
  P.job=P.job||{c:null,l:null}; P.job[T]=j; P.jx[j]=P.jx[j]||{lv:1,exp:0};
  if(T==='c'){ P.role=f; API.setMyRole&&API.setMyRole(f); window.HW_COOPNET&&window.HW_COOPNET.role&&window.HW_COOPNET.role(f,j) }
  save(); API.rerenderChar(); try{ API.renderParty&&API.renderParty() }catch(e){}
  say(`직업을 「${jName(j)}」(으)로 정했어요 — ${JOBS[f].list[j]}${T==='c'?` · 포지션 ${f}`:''}`);
}
/* 생활 직업은 고르지 않았어도 그 활동을 하면 경험치가 쌓임 (직업 효과는 고른 직업만) */
function jobExp(j,n){
  const F=famOf(j); if(!F||(JOBS[F].type==='c'&&!jobOn(j))) return; if(!P.jx) P.jx={}; const x=P.jx[j]=P.jx[j]||{lv:1,exp:0}; if(x.lv>=JMAX) return;
  x.exp+=Math.round(n); let up=0; while(x.lv<JMAX&&x.exp>=jneed(x.lv)){ x.exp-=jneed(x.lv); x.lv++; up++ }
  if(up){ P.lsp+=up; say(`직업 「${jName(j)}」 Lv.${x.lv} 달성! 생활 스탯 포인트 +${up}`); window.SFX&&window.SFX('win') } save();
}
const LS={dex:['손재주','제작 품질 주사위 +1 (5마다) · 세공 도구가 조금씩 커짐'],sense:['감각','낚시 초록 구간 +1 (3마다) · 곡괭이 피해 +1 (8마다) · 탐사 시간 -1%씩 (최대 20%)']};
function lsAdd(k,d){ if(!LS[k]) return; P.ls=P.ls||{dex:0,sense:0}; if(d>0&&P.lsp>0&&P.ls[k]<25){ P.ls[k]++; P.lsp-- } else if(d<0&&P.ls[k]>0){ P.ls[k]--; P.lsp++ } save(); API.rerenderChar() }
function setRole(r){ if(!ROLES[r]) return; P.role=r; API.setMyRole&&API.setMyRole(r); window.HW_COOPNET&&window.HW_COOPNET.role&&window.HW_COOPNET.role(r); save(); API.rerenderChar(); say(`포지션을 「${r}」(으)로 정했어요 — ${ROLES[r]}`) }
const save=()=>HW.savePlayer&&setTimeout(()=>HW.savePlayer(),300);

/* ---------------- 캐릭터 레벨 ---------------- */
function gain(n){
  n=Math.round(+n||0); if(n<=0||P.clv>=MAX) return;
  P.cexp+=n; let up=0;
  while(P.clv<MAX&&P.cexp>=need(P.clv)){ P.cexp-=need(P.clv); P.clv++; up++ }
  if(P.clv>=MAX) P.cexp=0;
  if(up){ API.addSkp(up); API.addStp(up*2); API.setMyLv(P.clv); window.SFX&&window.SFX('win');
    say(`캐릭터 Lv.${P.clv} 달성!${P.clv>=MAX?' (최대 레벨)':''} — 스킬 포인트 +${up} · 스탯 포인트 +${up*2}`); levelFx() }
  API.rerenderChar(); save();
}
function levelFx(){ const el=document.createElement('div'); el.className='hwpx-lvfx'; el.setAttribute('aria-hidden','true'); el.innerHTML=`<b>LEVEL UP</b><span>Lv.${P.clv}</span>`; document.body.appendChild(el); setTimeout(()=>el.remove(),2200) }
const battleExp=co=>{ const c=API.COOP&&API.COOP[co]; if(c&&c.extreme) return 600; if(c&&c.event) return 180; if(c&&c.story) return /보스/.test(c.type)?160:60; return BATTLE_EXP[co]||100 };
/* game.js가 부르는 이벤트에 경험치를 얹음 */
const ev0=window.HW_ev;
window.HW_ev=(name,n=1,x={})=>{
  try{ if(name==='battle_win') gain(battleExp(x.co)); else if(name==='story') gain(60); else if(name==='mini_cook'||name==='yacht_multi') gain(20) }catch(e){}
  try{ if(name==='battle_win'&&P.job&&P.job.c) jobExp(P.job.c,40); const L={life_fish:'낚시꾼',life_farm:'농부',life_mine:'광부',life_explore:'탐험가',craft_jewel:'세공사',mini_cook:'요리사'}[name]; const nq=n>1?n*.75:1; if(L) jobExp(L,8*nq); if(name==='craft_cook') jobExp('요리사',12*nq); if(name==='life_craft'){ jobExp('대장장이',8); jobExp('연금술사',8) } if(name==='craft_craft'){ const it=(x&&x.item)||''; if(/수액$/.test(it)) jobExp('연금술사',12*nq); else jobExp('대장장이',(x&&x.gear?15:8)*nq) } }catch(e){}
  return ev0&&ev0(name,n,x);
};

function charHTML(){
  const pct=P.clv>=MAX?100:Math.round(P.cexp/need(P.clv)*100);
  const J=P.job||{}, jcard=(j,f)=>`<button class="hwpx-jb ${jobOn(j)?'on':''}" data-pxjob="${j}" title="${esc(JOB_LORE[jName(j)]||'')}"><b>${esc(jName(j))}${jobOn(j)||P.jx[j]?` <i>Lv.${jlv(j)}</i>`:''}</b><small class="hwpx-jlore">${esc(JOB_LORE[jName(j)]||'')}</small><small>${esc(JOBS[f].list[j])}</small></button>`;
  const jbar=j=>{ if(!j) return ''; const x=P.jx[j]||{lv:1,exp:0}; return `<div class="hwpx-jlv"><span>${esc(jName(j))} Lv.${x.lv}${x.lv>=JMAX?' (최대)':''}</span><div class="meter"><i style="width:${x.lv>=JMAX?100:Math.round(x.exp/jneed(x.lv)*100)}%"></i></div><small class="mono">${x.lv>=JMAX?'마스터':`다음 Lv까지 ${jneed(x.lv)-x.exp}`}</small></div>` };
  const jobHTML=`<div class="hwpx-jobs"><div class="hwpx-jh"><small class="eyebrow">직업 · 전투 직업을 고르면 포지션(${P.role||'딜러'})이 정해져요</small></div>
    ${['딜러','서포터','탱커'].map(f=>`<div class="hwpx-jf"><span class="hwpx-jfn">${f}</span><div>${Object.keys(JOBS[f].list).map(j=>jcard(j,f)).join('')}</div></div>`).join('')}
    <div class="hwpx-jh"><small class="eyebrow">생활 직업 · 고르지 않은 직업도 해당 활동을 하면 경험치가 쌓여요 (효과는 고른 직업만)</small></div>
    ${['제작','생활'].map(f=>`<div class="hwpx-jf"><span class="hwpx-jfn">${f}</span><div>${Object.keys(JOBS[f].list).map(j=>jcard(j,f)).join('')}</div></div>`).join('')}
    <div class="hwpx-jbars">${jbar(J.c)}${jbar(J.l)}${['제작','생활'].flatMap(f=>Object.keys(JOBS[f].list)).filter(j=>j!==J.l&&P.jx[j]).map(jbar).join('')}${!J.c&&!J.l?'<small class="mono">직업을 고르면 전투 승리·생활 활동으로 직업 레벨이 올라요 (최대 10)</small>':''}</div>
    <div class="hwpx-ls"><small class="eyebrow">생활 스탯 · 남은 포인트 ${P.lsp||0} (직업 레벨이 오를 때마다 +1)</small>${Object.entries(LS).map(([k,[n,d]])=>`<div class="hwpx-lsr"><b>${n}</b><small>${d}</small><span class="mono">${(P.ls||{})[k]||0}</span><button data-pxls="${k}" data-d="-1" ${((P.ls||{})[k]||0)<=0?'disabled':''}>−</button><button data-pxls="${k}" data-d="1" ${(P.lsp||0)<=0?'disabled':''}>+</button></div>`).join('')}</div></div>`;
  const roleHTML0=`<div class="hwpx-role"><small class="eyebrow">포지션 · 전투 역할</small><div>${Object.entries(ROLES).map(([r,d])=>`<button class="${P.role===r?'on':''}" data-pxrole="${r}" title="${d}"><b>${r}</b><small>${d}</small></button>`).join('')}</div></div>`;
  return `<div class="hwpx-char"><div class="hwpx-lv"><small class="eyebrow">CHARACTER LEVEL</small><h3>Lv.${P.clv}<small> / ${MAX}</small></h3></div>
    <div class="hwpx-exp"><div class="meter"><i style="width:${pct}%"></i></div><small class="mono">${P.clv>=MAX?'최대 레벨이에요':`다음 레벨까지 <b>${fmt(need(P.clv)-P.cexp)}</b> EXP · ${fmt(P.cexp)} / ${fmt(need(P.clv))}`}</small>
      <small class="hwpx-hint">레벨이 오를 때마다 스킬 포인트 +1 · 스탯 포인트 +2 · 경험치는 협동 전투 승리·스토리·생활 활동으로 얻어요 <button class="hwpx-q" data-hwhelp="lv">도움말</button></small></div>
    ${jobHTML}
    ${online()?`<form class="hwpx-bio" data-pxbio><label class="eyebrow" for="pxBio">캐릭터 소개 · 프로필에 보여요</label><textarea id="pxBio" name="b" maxlength="200" rows="2" placeholder="나를 한두 줄로 소개해 보세요 (200자)">${esc(BIO.v||'')}</textarea><div><small class="mono" data-pxbion>${(BIO.v||'').length} / 200</small><button class="btn sm solid">소개 저장</button></div></form>`:''}</div>`;
}
/* ---------------- 캐릭터 소개 ---------------- */
const BIO={v:null,loaded:false,broken:false};
async function loadBio(){ if(!online()||BIO.loaded) return; BIO.loaded=true;
  try{ const {data,error}=await HW.sb.from('hw_profiles').select('bio').eq('user_id',HW.user.id).maybeSingle(); if(error) throw error; BIO.v=data&&data.bio||''; API.rerenderChar() }catch(e){ BIO.broken=true } }
async function saveBio(f){
  const b=f.b.value.trim().slice(0,200); const btn=f.querySelector('button'); btn.disabled=true;
  try{ const {data,error}=await HW.sb.rpc('hw_set_bio',{p_bio:b}); if(error) throw error; if(!data||!data.ok) throw new Error('저장할 수 없어요'); BIO.v=b; say('캐릭터 소개를 저장했어요') }
  catch(e){ say(/hw_set_bio|function/.test(e.message||'')?'서버 준비가 필요해요 (관리자: setup.sql 실행)':'실패: '+(e.message||e)) }
  finally{ btn.disabled=false }
}

/* ---------------- 물고기 도감 ---------------- */
const FISH_INFO={
 '붕어':['저수 호수 얕은 곳','「아크가 처음 물을 채웠을 때부터 살던 붕어.」','지구에서 냉동 수정란으로 가져온 첫 물고기 중 하나. 어디서나 잘 자라 시드들의 첫 낚시 상대가 돼요.'],
 '송어':['저수 호수 유입구','「차가운 물살을 거슬러 오른다.」','엔진 냉각탑에서 내려오는 찬물을 좋아해요. 살이 단단해서 스테이크로 인기가 많아요.'],
 '유리피라미':['저수 호수 수면','「빛을 받으면 뼈까지 비친다.」','오르비스-7의 맑은 물에 적응하며 몸이 투명해진 작은 피라미. 떼로 다녀요.'],
 '이끼붕어':['호수 가장자리 수초','「등 위에 작은 정원이 자란다.」','느리게 헤엄치는 탓에 등에 이끼가 자라요. 이끼 덕분에 오히려 천적을 피해요.'],
 '은어':['맑은 물길','「수박 향이 난다는 소문이 있다.」','바위의 이끼를 갉아 먹고 살아요. 아크 생태 관리관 오르가 가장 아끼는 물고기.'],
 '백화송사리':['백화가 번진 물웅덩이','「하얗게 죽은 물에서도 살아 있었다.」','백화 현상 속에서도 살아남은 유일한 물고기. 관리관들은 이 송사리에서 백화의 비밀을 찾고 있어요.'],
 '안개빙어':['새벽 안개 낀 수면','「안개가 걷히면 사라진다.」','새벽 안개가 낄 때만 떼로 올라와요. 몸이 얼음처럼 차가워요.'],
 '메기':['호수 바닥 진흙','「수염으로 세상을 읽는다.」','어두운 바닥에서 수염으로 먹이를 찾아요. 비가 오기 전엔 유난히 활발해요.'],
 '녹청뱀장어':['녹슨 배관 틈','「아크의 배관이 집이다.」','오래된 배관 틈에서 자라 몸이 녹청빛으로 물들었어요. 미끌미끌해서 놓치기 쉬워요.'],
 '연어':['상류 물길','「태어난 곳으로 돌아간다.」','호수와 상류를 오가며 사는 연어. 기름진 살이 일품이에요.'],
 '노을쏘가리':['해 질 녘 바위 그늘','「노을을 등에 지고 다닌다.」','붉은 줄무늬가 노을을 닮은 사나운 쏘가리. 낚싯줄을 끊는 일이 잦아요.'],
 '수정게':['호수 동굴 입구','「등딱지 너머로 심장이 보인다.」','등딱지가 수정처럼 투명한 민물 게. 세공사들이 껍데기를 탐내요.'],
 '황금잉어':['저수 호수 한가운데','「수면이 금빛으로 일렁이면 그가 있다.」','아주 드물게 나타나는 금빛 잉어. 낚으면 그날은 운이 좋다고 해요.'],
 '냉각수 잉어':['엔진 냉각수 배출구','「아크의 온기로 자랐다.」','엔진에서 나오는 따뜻한 물 덕분에 겨울에도 살이 오른 잉어.'],
 '별비늘농어':['별이 지는 언덕 아래 호수','「밤마다 비늘이 별을 흉내 낸다.」','떨어진 별가루를 먹고 자라 비늘마다 작은 빛이 박혀 있어요.'],
 '심연아귀':['호수 가장 깊은 곳','「어둠 속의 등불은 미끼다.」','빛이 닿지 않는 깊이에서 등불을 흔들며 먹이를 기다려요. 「심연 아귀왕」의 작은 친척.'],
 '오르비스 철갑상어':['깊은 호수 바닥','「이 행성이 원래 품고 있던 생명.」','테라포밍 이전부터 오르비스-7에 살던 토착종. 몸이 갑옷처럼 단단하고 엄청나게 무거워요.'],
 '무지개 정령어':['비 갠 뒤의 호수','「물빛이 일곱 색으로 갈라진다.」','비가 갠 직후에만 모습을 보인다는 전설의 물고기. 본 시드는 손에 꼽아요.']
};
const RANK=l=>l>=22?'★★★★★':l>=15?'★★★★':l>=9?'★★★':l>=4?'★★':'★';
function fishCaught(n){ const first=!P.fish[n]; P.fish[n]=(P.fish[n]||0)+1; if(first){ const d=new Date(); P.fishAt[n]=`${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}`; say(`새 어종 「${n}」 — 아카이브 물고기 도감에 기록했어요`); API.renderArchive() } save() }
const seen=n=>!!P.fish[n];

/* ---------------- 획득 기록 · 만난 인물 (아카이브 연동) ---------------- */
const today=()=>{ const d=new Date(); return `${d.getFullYear()}.${d.getMonth()+1}.${d.getDate()}` };
function gotItems(o){ let ch=false; Object.entries(o||{}).forEach(([k,v])=>{ if((+v||0)>0&&!P.got[k]){ P.got[k]=today(); ch=true; if(MINERAL[k]||CROP[k]) setTimeout(()=>{ say(`새 ${MINERAL[k]?'광물':'작물'} 「${k}」 — 아카이브에 기록했어요`); API.renderArchive() },400) } }); if(ch) save() }
function meet(n){ if(!n||P.met.includes(n)) return; P.met.push(n); save(); setTimeout(()=>API.renderArchive&&API.renderArchive(),0) }
/* 처음 로드할 때 이미 가진 물건은 획득한 것으로 */
function scanInv(){ try{ const I=API.invAll?API.invAll():{}; let ch=false; Object.entries(I).forEach(([k,v])=>{ if(v>0&&!P.got[k]){ P.got[k]=today(); ch=true } }); if(ch) save() }catch(e){} }
const MINERAL={
 '철광석':['아크 갱도','「모든 도구의 시작.」','가장 흔한 광석. 곡괭이·검·갑옷의 기본 재료예요.'],
 '구리광석':['아크 갱도','「붉게 녹슨 빛.」','낚싯대와 장신구에 쓰는 무른 광석.'],
 '석탄':['아크 갱도','「불을 지피는 검은 돌.」','제련과 랜턴 연료로 써요.'],
 '은광석':['중간 광맥 · 수정 동굴','「달빛을 닮은 금속.」','가볍고 매끈해 장신구와 장검에 잘 맞아요.'],
 '금광석':['깊은 광맥 · 협곡 절벽','「무겁고 따뜻한 빛.」','고급 곡괭이와 장신구 재료.'],
 '별가루':['별이 지는 언덕 · 별똥 분화구','「밤하늘의 부스러기.」','별이 떨어진 자리에 쌓이는 반짝이는 가루.'],
 '고대 파편':['버려진 유적','「누군가 이 행성에 먼저 왔다.」','아크보다 오래된 구조물의 조각. 정체는 아직 몰라요.'],
 '자수정 원석':['얕은 광맥 · 수정 동굴','「보랏빛 생각.」','지능을 높이는 장신구에 써요.'],
 '청옥 원석':['얕은 광맥 · 수정 동굴','「깊은 물의 색.」','단단해서 방어 장신구에 좋아요.'],
 '홍옥 원석':['깊은 광맥 · 협곡 절벽','「타오르는 심장.」','근력을 끌어올리는 붉은 원석.'],
 '비취 원석':['호수 동굴 · 유적 심층','「맑은 숲의 색.」','체력과 민첩을 함께 올려 줘요.'],
 '흑요석':['유적 심층 광맥','「식어 버린 불.」','날카롭게 깨지는 검은 유리. 도끼와 중갑 재료.'],
 '미스릴광석':['협곡 절벽 · 별똥 분화구','「깃털처럼 가볍고 강철보다 단단하다.」','최상급 무기와 갑옷의 재료.'],
 '월장석 원석':['수정 동굴 · 별똥 분화구','「달이 두 개였던 밤.」','달빛처럼 일렁이는 원석.'],
 '금강석 원석':['협곡 절벽 · 별똥 분화구','「무엇에도 긁히지 않는다.」','오르비스-7에서 가장 단단한 원석.'],
 '별빛 수정':['수정 동굴 · 별똥 분화구','「별의 숨결이 굳었다.」','마력을 머금어 마법 무기에 쓰여요.'],
 '백화 결정':['유적 심층 광맥','「하얗게 바랜 생명.」','백화가 굳어 생긴 결정. 아크의 연구 대상이에요.'],
 '아르케 핵석':['보스 드랍 · 수호종 아르케','「아직 뛰고 있다.」','수호종의 등껍질 안쪽에서 자란 결정. 브로치와 수호갑 재료.'],
 '갑각 호박석':['보스 드랍 · 백화 갑각충 떼','「날개가 갇힌 노란 빛.」','갑각충 껍질이 굳은 결정. 팔찌 재료.'],
 '유충 형광석':['보스 드랍 · 백화 유충 떼','「어둠 속의 초록.」','유충이 지나간 자리의 형광 결정. 발찌 재료.'],
 '포식자 혈석':['보스 드랍 · 안개 협곡 포식자','「따뜻한 붉은 돌.」','포식자의 발톱에 박혀 있던 결정. 반지와 대도 재료.'],
 '심연 진주석':['보스 드랍 · 심연 아귀왕','「깊은 물의 소리.」','아귀왕의 미끼 속에서 굳은 진주빛 광석. 귀걸이와 작살창 재료.'],
 '쌍성 결정':['보스 드랍 · 쌍둥이 감시자','「혼자서는 빛나지 않는다.」','두 갈래로 자란 결정. 목걸이 재료.'],
 '원초의 꽃잎석':['보스 드랍 · 원초의 백화 「에덴」','「모든 백화의 시작.」','레이드에서만 나오는 가장 귀한 결정. 화관과 원초의 검 재료.'],
 '성야의 눈결정':['보스 드랍 · 눈보라 순록왕 「노엘」','「녹지 않는 눈.」','크리스마스 한정 광석. 펜던트 재료.']
};
const CROP={
 '감자':['농장 · 처음부터','「첫 수확.」','어디서든 잘 자라는 든든한 작물.'],
 '당근':['마을 뒷산 씨앗','「달큰한 주황.」','볶아 먹으면 맛있어요.'],
 '밀':['마을 뒷산 씨앗','「바람에 흔들리는 금빛.」','빵과 밧줄의 재료.'],
 '토마토':['북쪽 숲 씨앗','「새콤한 붉은 빛.」','수프와 샐러드에.'],
 '양배추':['북쪽 숲 씨앗','「겹겹의 초록.」','아삭한 샐러드 재료.'],
 '옥수수':['버려진 유적 씨앗','「불 맛이 잘 어울린다.」','구워 먹으면 최고.'],
 '호박':['호수 동굴 씨앗','「달고 부드럽다.」','호박죽 재료.'],
 '딸기':['안개 협곡 씨앗','「작고 붉은 보석.」','타르트와 화채에.'],
 '수박':['별이 지는 언덕 씨앗','「여름을 한 통에.」','시원한 화채 재료.'],
 '약초':['탐사 · 숲','「쌉싸름한 치유.」','응급 수액과 차의 재료.'],
 '버섯':['탐사 · 숲과 동굴','「그늘에서 자란다.」','리조또와 비료 재료.']
};
const PERSON={
 '하루':['아크 배양실','「Hello, world.」','테라포밍을 위해 만들어진 시드. 바로 당신이에요.'],
 '엘리':['아크 관측실','「반가워요. 깨어나는 데 열흘이나 걸렸어요.」','시드를 깨우고 돌보는 관리관. 함께 건너온 몇 안 되는 인간.'],
 '오르':['아크 온실','「초록은 거짓말을 하지 않아.」','생태 관리관. 백화의 확산을 막으려 애쓰고 있어요.'],
 '마그':['아크 갱도','「땅은 정직하지. 두드린 만큼 내준다.」','채굴 책임자인 구형 시드. 무뚝뚝하지만 다정해요.'],
 '에코':['???','「…들리나요?」','시드-0. 정체가 알려지지 않은 존재.'],
 '파수꾼':['엔진 홀','「엔진의 파수꾼.」','수호종 아르케. 아크 엔진을 지키는 거대한 생물.']
};
function tabSync(tab,DB,isGot,lockTxt,typeTxt){
  const old={}; (tab.items||[]).forEach(it=>{ if(it&&it.name&&DB[it.name]) old[it.name]=it });
  tab.items=Object.keys(DB).map(n=>{ const I=DB[n], o=old[n]||{};
    if(!isGot(n)) return {name:'???',locked:true,type:typeTxt,found:lockTxt(n),place:'—',quote:'「아직 본 적 없어요.」',desc:'직접 보거나 얻으면 정보가 기록돼요.'};
    return {name:n,locked:false,img:o.img,type:typeTxt,found:P.got[n]?`처음 얻은 날 ${P.got[n]}`:'만난 적 있음',place:o.place||I[0],quote:o.quote||I[1],desc:o.desc||I[2]} });
}
function archiveSync(AR){
  scanInv();
  const tM=AR.find(t=>t&&t.name==='광물'), tC=AR.find(t=>t&&t.name==='작물'), tP=AR.find(t=>t&&t.name==='인물');
  if(tM) tabSync(tM,MINERAL,n=>!!P.got[n],n=>`출처: ${MINERAL[n][0]}`,'광물');
  if(tC) tabSync(tC,CROP,n=>!!P.got[n],n=>`출처: ${CROP[n][0]}`,'작물');
  if(tP){ const cast=API.cast?API.cast():{}, DB={}; Object.keys(cast).forEach(n=>{ DB[n]=PERSON[n]||['—','',`${cast[n].role||''}`] }); Object.keys(PERSON).forEach(n=>{ if(!DB[n]) DB[n]=PERSON[n] }); delete DB['하루'];
    tabSync(tP,DB,n=>P.met.includes(n),()=>'스토리에서 만나면 기록돼요','인물');
    tP.items.forEach(it=>{ if(!it.locked&&cast[it.name]) it.type=`인물 · ${cast[it.name].role||''}` }) }
  const tab=AR.find(t=>t&&t.name==='물고기'); const F=window.HW_FISHES, LV=window.HW_FISH_LV||{}; if(!tab||!F) return;
  const old={}; (tab.items||[]).forEach(it=>{ if(it&&it.name&&FISH_INFO[it.name]) old[it.name]=it });
  tab.items=F.map(f=>{ const n=f[0], o=old[n]||{}, I=FISH_INFO[n]||['저수 호수','','']; const lv=LV[n]||1;
    if(!seen(n)) return {name:'???',locked:true,type:'물고기',found:`낚시 숙련도 Lv.${lv}부터`,place:'—',quote:'「아직 낚아 본 적 없는 물고기.」',desc:'직접 낚으면 도감에 정보가 기록돼요.'};
    return {name:n,locked:false,img:o.img,type:`물고기 · ${RANK(lv)}`,found:`처음 낚은 날 ${P.fishAt[n]||'—'} · 지금까지 ${P.fish[n]}마리`,place:I[0],quote:o.quote||I[1],desc:o.desc||`${I[2]}\n\n낚시 숙련도 Lv.${lv}부터 낚을 수 있어요. 손맛: ${f[5]}.`};
  });
}

/* ---------------- 씨앗 발견 ---------------- */
function seedKnown(c){ if(c==='감자'||P.seeds.includes(c)) return true; if((API.invCount(c+' 씨앗')||0)>0){ P.seeds.push(c); return true } return false }
function seedsFrom(got){ const out=[]; Object.keys(got||{}).forEach(k=>{ const m=k.match(/^(.+) 씨앗$/); if(m&&!P.seeds.includes(m[1])){ P.seeds.push(m[1]); out.push(m[1]+' 씨앗') } }); if(out.length) save(); return out }

/* ---------------- 도움말 ---------------- */
const HELP=[
 ['lv','캐릭터 레벨 · 경험치',`<p>캐릭터 레벨은 <b>최대 Lv.30</b>이에요. 경험치는 이렇게 얻어요.</p><ul><li>협동 전투 승리: 유충 떼 70 · 갑각충 떼 100 · 협곡 포식자 120 · 아르케 150 · 아귀왕 200</li><li>스토리 에피소드 클리어: 60</li><li>생활 활동(농사·낚시·탐사·채광): 숙련도 경험치의 절반</li><li>요트 「같이 하기」·요리: 20</li></ul><p>남은 경험치는 <b>캐릭터 › 스탯</b> 맨 위에서 볼 수 있어요.</p>`],
 ['skp','스킬 포인트 · 스탯 포인트',`<ul><li><b>스킬 포인트</b>: 캐릭터 레벨이 오를 때마다 <b>+1</b>. 헤더의 번개 아이콘(스킬창)에서 새 스킬을 배우거나 레벨을 올려요. 「포인트 초기화」로 돌려받을 수 있어요.</li><li><b>스탯 상한</b>: 근력·민첩·지능·체력·행운은 각각 <b>최대 25</b>까지 올릴 수 있어요 (장비 보너스는 따로 더해져요).</li><li><b>스탯 포인트</b>: 레벨이 오를 때마다 <b>+2</b>. 캐릭터 › 스탯에서 + 로 나눈 뒤 「확정」을 눌러요.</li><li>전투 스킬 바(1~4)는 스킬창 아래 LOADOUT에서 바꿔요.</li></ul>`],
 ['life','생활 숙련도',`<ul><li>농사·낚시·탐사·채광·제작·요리·세공은 각각 숙련도가 있어요. 경험치 100마다 1레벨, <b>최대 Lv.30</b>.</li><li>생활 화면에서 「다음 레벨까지」 남은 경험치를 볼 수 있어요.</li><li><b>낚시</b>: 레벨이 오를수록 새 어종이 나와요 (도감 18종).</li><li><b>탐사</b>: 5레벨마다 동시에 보낼 수 있는 탐사대가 1팀씩 늘어요 (최대 4팀).</li><li><b>농사</b>: Lv.6부터 수확량 +1.</li></ul>`],
 ['st','스태미나',`<ul><li>농사·낚시·탐사·채광을 할 때 스태미나를 써요. 최대 100.</li><li>가만히 있으면 <b>2.4초마다 1</b>씩 회복돼요 (다 차는 데 약 4분).</li><li>요리를 먹으면 바로 회복돼요 (가방 › 제작 › 요리, 또는 인벤토리에서 「먹기」).</li></ul>`],
 ['battle','턴제 다이스 전투',`<ul><li>내 턴에 내 캐릭터 둘레의 <b>스킬을 고르면</b> 주사위 범위가 보여요. <b>주사위 굴리기</b>(Space)로 결과가 정해져요. 숫자키 1~7로도 고를 수 있어요.</li><li><b>주사위 눈 = (1+스탯) ~ (6+스탯)</b>. 스킬 계열의 스탯(장비 · 음식 포함)만큼 최소·최대가 올라가요 — 검술: 근력 · 마법: 지능 · 수호: 체력 · 생명: 지능 · 유틸/회피: 민첩.</li><li>스탯이 <b>20을 넘으면 넘은 만큼은 ${window.HW_BAL?window.HW_BAL.rate:80}%만</b> 주사위에 더해져요. (예: 지능 30 → 28로 계산) 직업과 마력 순환 보너스는 그대로 더해져요.</li><li><b>주는 피해</b> = 주사위 × 스킬 위력 × 100 + 장비 공격력 × 25 (타격마다). 최대 눈이 나오거나 행운 확률(행운 1당 1%)에 걸리면 <b>치명타 ×1.5</b>.</li><li><b>받는 피해</b>는 보스 주사위가 클수록 커지고, 체력 스탯 × 0.4 + 장비 방어력 × 0.6 만큼 줄어요. 보스가 6을 굴리면 1.25배, 보스 체력이 25% 이하면 1.3배예요.</li><li><b>인원수</b>: 보스 체력은 2명 1.7배 · 3명 2.35배 · 4명 3배, 보스 피해는 한 명 늘 때마다 +10%. 권장 레벨이 높은 보스일수록 체력이 많아요.</li><li>보스는 다음 턴에 쓸 기술을 <b>미리 예고</b>해요. 회피(민첩 주사위 10 이상) · 방화벽 · 읽기 전용 · 보호막(격리 구역)으로 대비하거나, 인터럽트 · 정화 루틴 · 낙뢰 판결 · 정지 명령으로 <b>시전을 차단</b>하세요.</li><li><b>재충전</b>(기본 스킬) · 유휴 상태로 SP를 회복해요. 내 턴이 올 때마다 SP가 10%씩 차요.</li><li><b>아이템</b>: 응급 수액(HP 35%) · 고농축 수액(HP 70% · SP 30%) · 각성 수액(SP 60%)을 쓸 수 있어요 (턴 소모).</li><li>디버그 모드 · 오버클럭 · 시간 되감기 · 다시 던지기 · 눈금 올리기는 턴을 쓰지 않아요.</li><li><b>포지션</b>(캐릭터 › 스탯): 탱커 — HP +15% · 받는 피해 -15% · 보스가 더 자주 노림 / 딜러 — 피해 +15% / 서포터 — 회복 +25% · 턴 SP +5%.</li><li><b>대상 지정</b>: 협동 전투에서 수복 · 자가 복구 · 방화벽 · 읽기 전용 · 정화 루틴 · 아이템은 나 또는 파티원 한 명을 골라 쓸 수 있어요 (대상 버튼이나 캐릭터를 눌러 선택). 뿌리의 샘 · 격리 구역 · 재부팅 · 궁극기 회복은 파티 전체.</li><li><b>패시브</b>: 스킬창의 단련 · 행운의 시드 · 마력 순환 · 강인함 · 응급 패치 · 호흡 조절 · 선행 실행은 배워 두면 장착하지 않아도 항상 적용돼요.</li><li>SP 회복: 재충전 · 유휴 상태 · <b>각성 수액</b>(SP 60%, 제작: 약초 + 버섯).</li><li><b>장비 제작 품질</b>: 무기·방어구를 만들면 주사위 2개를 굴려요. 합 9~10 고급 · 11 희귀 · 12 이상 전설 (제작 숙련도 Lv.5마다 +1).</li><li><b>협동</b>: 파티장 → 파티원 순서로 각자 턴, 모두 끝나면 보스 턴. PC에서는 전투 중에도 파티 채팅을 쓸 수 있어요 (Enter). 휴대폰에서는 화면이 좁아 전투 중 채팅창을 숨겨요.</li><li><b>오늘의 보스</b>: 협동 전투 목록 맨 아래. 혼자 하루 3번 도전, 첫 처치 보상은 하루 1번 (글라디 · 보석 · 고농축 수액 · 경험치 250). 매일 다른 보스와 변이가 나와요.</li></ul>`],
 ['craft','제작 · 요리 · 세공',`<ul><li>제작 목록의 각 아이템 아래에 무엇에 쓰는지 설명이 있어요.</li><li><b>요리</b>: 재료 손질(마우스나 손가락으로 그어 썰기) → 불 조절. 결과가 좋을수록 숙련도가 많이 올라요.</li><li><b>세공</b>: 거친 돌을 문질러 겉돌만 깎기 → 문질러 닦기. 안쪽 보석을 깊이 긁으면 흠집이 나요. 장신구는 결과가 좋을수록 높은 품질(완벽이면 희귀 이상)로 나오고, 원석 감정은 완벽이면 하나 더 나올 수 있어요.</li><li>「빨리 완성」은 미니게임 없이 보통 품질로 만들어요.</li></ul>`],
 ['seed','씨앗 · 장소 발견 · 도감',`<ul><li><b>낚시터 · 광맥</b>: 탐사대가 돌아올 때 새 장소를 발견해요 (늦어도 세 번째 귀환에는 반드시). 북쪽 숲 → 이끼 호수 · 버려진 유적 → 냉각수 배출구/유적 심층 광맥 · 호수 동굴 → 동굴 지하수/수정 동굴 · 안개 협곡 → 협곡 개울/절벽 광맥 · 별이 지는 언덕 → 별빛 해안/별똥 분화구.</li><li>아카이브의 <b>인물</b>은 스토리에서 만나면, <b>광물 · 작물</b>은 직접 얻으면 정보가 열려요.</li><li>감자 씨앗 말고는 <b>탐사에서 처음 발견해야</b> 농장·보급창에서 살 수 있어요. 탐사지마다 나오는 씨앗이 달라요.</li><li>물고기는 <b>직접 낚아야</b> 아카이브 › 물고기에 이름과 정보가 기록돼요.</li></ul>`],
 ['social','친구 · 관계 · 결혼',`<ul><li>친구와 인사하기·함께 전투로 친밀도를 쌓아 단짝(Lv.3)·연인·가족(Lv.5) 관계를 맺어요.</li><li><b>청혼</b>: 연인 · 친밀도 Lv.7 · 「약혼 반지」(세공 Lv.3)가 있으면 관계 창에서 청혼할 수 있어요. 받아들이면 약혼.</li><li><b>결혼식</b>: 지도 › <b>별빛 예배당</b>에서 날짜를 정하고 청첩장을 보내요. 식에서 두 사람이 서약하고 반지를 교환하면 부부가 되고 전용 「결혼 반지」를 받아요. 하객은 꽃잎·폭죽·박수로 축하할 수 있어요. 예식은 약 15분이고, 부부는 결혼식을 다시 올릴 수도 있어요.</li><li><b>이혼</b>: 관계 창에서 신청해요. 상대가 동의하면 바로, 답이 없으면 3일 뒤에 확정할 수 있어요. 결혼 반지와 두 사람의 동거는 사라지고, 친밀도는 남아서 다시 결혼할 수 있어요.</li></ul>`],
 ['trade','거래 · 우편',`<ul><li>선물 보내기와 거래소 판매 등록은 <b>작은 가방 창</b>에서 아이템 카드를 눌러 골라요. 이 창은 직접 닫기 전까지 저절로 닫히지 않아요.</li><li>거래소에 올린 물건이 팔리면 판매 대금이 <b>우편함</b>으로 와요.</li><li>1:1 거래는 두 사람 모두 잠금 → 확정해야 교환돼요.</li><li>선물·청첩장도 우편함으로 와요.</li></ul>`],
 ['job','직업 · 직업 레벨 · 생활 스탯',`<ul><li>스탯·인벤 화면에서 <b>전투 직업 1개 + 생활 직업 1개</b>를 고를 수 있어요. 전투 직업을 고르면 포지션(탱커·딜러·서포터)이 정해져요.</li><li>딜러: 절단검사 · 공명술사 · 측량저격수 · 그늘사냥꾼 / 서포터: 배양사 · 신호수 · 난수술사 / 탱커: 방벽기사 · 격벽병 · 광합기사 / 제작: 단조공 · 결정세공사 · 보급조리사 · 수액조제사 / 생활: 수원조사원 · 녹화사 · 지층채굴사 · 개척탐사대원</li><li><b>직업 레벨</b>(최대 10): 전투 직업은 전투 승리, 생활 직업은 그 활동을 할 때 올라요.</li><li>직업 레벨이 오를 때마다 <b>생활 스탯 포인트 +1</b> → 손재주(제작 품질 · 세공 목표 칸) / 감각(낚시 구간 · 곡괭이 · 탐사 시간).</li></ul>`],
 ['jobsk','스킬 트리 · 직업 스킬',`<ul><li>스킬 창 위쪽은 공용 스킬 트리, 아래쪽은 <b>직업 전용 원형 트리</b>예요.</li><li>직업 스킬은 직업마다 루트 2개 × 3개. 루트 A는 직업 Lv 2 · 5 · 8, 루트 B는 Lv 3 · 6 · 10에서 열리고, 루트 마지막은 궁극기예요. 그 직업일 때만 쓸 수 있어요.</li><li>스킬을 누르면 오른쪽에 <b>현재 → 다음 레벨</b> 효과가 보여요.</li><li><b>레벨 다운 · 잊기</b>: 포인트를 하나씩 돌려받을 수 있어요. 시작 스킬은 Lv.1 아래로 못 내리고, 다른 스킬의 선행 스킬은 잊을 수 없어요. 한꺼번에 돌려받으려면 「트리 초기화」.</li></ul>`],
 ['dice','다이스 스킬 · 대상 지정',`<ul><li>다이스 스킬은 공격이 아니라 <b>주사위를 조작</b>해요: 다시 던지기(두 번 굴려 높은 쪽 · 턴 소모 없음) · 눈금 올리기(+3 · 턴 소모 없음) · 최댓값 고정(전부 최대 눈) · 하한 보정(2턴 동안 최소 눈 +3).</li><li>효과는 공격 · 회복 · 회피처럼 주사위를 실제로 굴릴 때 소모돼요.</li><li>회복 · 수호 · 유틸 스킬은 <b>나 / 파티원 1명 / 파티 전체</b>를 고를 수 있어요 (전체는 쿨타임 +2턴).</li><li><b>합동 기술</b>: 같은 라운드에 한 명은 공격, 다른 한 명은 지원 스킬을 쓰면 추가 일격.</li></ul>`],
 ['gear','장비 · 장신구 · 생활 장비',`<ul><li>장비 칸: 무기 · 머리 · 몸 · <b>장신구 3칸</b>. 장신구 칸이 다 차 있으면 바꿀 칸을 골라요.</li><li><b>생활 장비</b>: 낚싯대 · 낚시 찌 · 곡괭이 · 농기구 · 랜턴. 생활 도구는 이 칸에 장착해야 효과가 나요. 상점에서 사면 빈 칸에 자동 장착돼요.</li><li>장비에는 품질(일반 · 고급 · 희귀 · 전설)이 있고, 제작할 때 주사위 2개로 품질이 정해져요.</li></ul>`],
 ['duo','같이 하기 (2인 콘텐츠)',`<ul><li>친구 창 위쪽 「같이 하기」 또는 친구 상세의 「같이 하기 · 2인」에서 시작해요. 접속 중인 친구가 수락하면 바로 시작돼요.</li><li>실시간: 다이스 대결 · 요리 대결 · 낚시 대회 · 함께 낚시 · 세공 합작 · 함께 농사 · 2인 스토리. 보상은 하루 8번까지.</li><li>함께 쌓기: 단짝 퀘스트(주간) · 교환 일기(하루 첫 일기 친밀도 +15) · 공동의 방(연인 · 가족 · 약혼 · 부부).</li><li>듀오 던전 「쌍둥이 감시자」: 상대에게 스킬 · 수액을 쓰면 「유대」 — 그 사람이 받는 다음 피해 50% 감소.</li></ul>`],
 ['house','하우징',`<ul><li>꾸미기 모드를 켜고 보관함에서 가구를 고른 뒤 칸을 눌러 놓아요. 「회전 (4방향)」으로 방향을 바꿔요.</li><li>가구 종류: <b>바닥</b>(바닥끼리 겹칠 수 없음) · <b>벽</b>(위 두 줄에도 놓을 수 있고 다른 가구와 겹칠 수 있음) · <b>깔개</b>.</li><li>아래에 있는 가구일수록 앞에 보여요. 옷장 · 책장 같은 키 큰 벽 가구 앞에는 바닥 가구를 둘 수 있어요.</li></ul>`],
 ['newyear','신년 이벤트 「신발을 감춰라」 (1월 1일 ~ 17일)',`<ul><li>로비의 「신발을 감춰라」 카드나 ☰ 메뉴의 「신년 이벤트」에서 열어요.</li><li><b>엽전</b>: 신년 전용 재화. 출석(매일 +10 · 1월 1일 +30 · 5 · 10 · 15일째 +20), 윷점(+3 ~ +15), 신년 보스 「야광귀」(8~14개 · 매일 첫 처치 +20)로 모아요. 남은 눈꽃 결정은 2개를 엽전 1개로 바꿀 수 있어요.</li><li><b>윷점</b>: 하루 한 번 윷을 던져 도 · 개 · 걸 · 윷 · 모에 따라 그날 밤 12시까지 능력치가 올라요. 요리 효과와 함께 받아요.</li><li><b>야광귀</b>: 1~4인 · 권장 Lv.15. 전투마다 한 번 「체 걸기」로 한 라운드 쉬게 할 수 있고, 12라운드가 지나면 닭이 울어 도망가요 (글라디 · 아이템 절반). 신발을 도둑맞으면 2턴 동안 회피할 수 없어요. 신발 도난 · 화상 · 중독 · 액운은 「정화 루틴」으로 풀려요.</li><li><b>떡국</b>: 야광귀가 떨어뜨리는 가래떡 2개와 버섯 1개로 요리해요. 흘러오는 가래떡을 박자에 맞춰 썰고, 꾹 눌러 불을 지키며 끓이고, 본보기를 외워 고명을 올려요. 이벤트 창 출석 탭에서도 바로 끓일 수 있어요. 파티와 나눠 먹을 수 있어요.</li><li><b>설날 상점</b>: 병풍 · 청사초롱 · 복조리 가구와 도트 캐릭터용 갓 · 족두리 · 색동저고리 · 꽃신 등을 엽전으로 사요. 산 설빔은 이벤트가 끝나도 계속 입을 수 있어요.</li></ul>`],
 ['xmas','크리스마스 이벤트 (~12월 31일)',`<ul><li>로비의 「Merry Christmas」 카드나 ☰ 메뉴의 「크리스마스 이벤트」에서 열어요.</li><li><b>눈꽃 결정</b>: 크리스마스 전용 재화. 출석(매일 +10 · 24·25일 +30), 크리스마스 보스 「노엘」 처치(8~14개 · 매일 첫 처치 +20), 비밀 산타 편지(하루 첫 편지 +5)로 모아요. 거래 · 선물 · 판매는 안 돼요.</li><li><b>크리스마스 상점</b>: 눈꽃 결정으로 크리스마스 가구(트리 · 눈사람 · 선물 상자), 쿠키 · 코코아, 눈꽃 머리핀, 희귀 광석, 스킬 · 스탯 포인트, 글라디를 바꿔요. 상품마다 횟수 제한이 있어요.</li><li><b>비밀 산타</b>: 무작위 시드의 우편함으로 이름을 숨긴 편지(+선물 선택)를 보내요. 하루 3통.</li><li>12월 31일이 지나면 창과 보스가 사라지고, 남은 눈꽃 결정은 쓸 수 없어요.</li></ul>`],
 ['quest','일일 · 주간 퀘스트',`<ul><li>로비의 <b>오늘의 퀘스트</b> 카드나 지도 › 공용 돔(광장) › 퀘스트에서 봐요. 로비 카드에서 보상도 바로 받을 수 있어요.</li><li><b>일일 퀘스트</b>: 매일 0시에 5개가 새로 나와요 (전투 1 · 생활 2 · 제작·거래 1 · 교류·자유 1). 보상은 글라디 · 경험치 · 아이템이고, 5개 보상을 모두 받으면 보너스가 있어요.</li><li>하기 어려운 퀘스트는 <b>하루에 한 번</b> 같은 종류의 다른 퀘스트로 바꿀 수 있어요 (광장 › 퀘스트).</li><li><b>주간 퀘스트</b>: 월요일 0시에 3개가 바뀌어요. 받지 않은 보상은 초기화될 때 사라져요.</li></ul>`],
 ['boss','보스 드랍 · 극한 레이드',`<ul><li>보스를 쓰러뜨리면 <b>획득 보상</b> 창에 받은 글라디와 아이템이 모두 보여요. 「희귀」 표시는 확률로 나온 부산물이에요. 몬스터는 부산물만 떨어뜨리고, 광석 · 원석은 채광과 탐사에서 얻어요.</li><li>보스마다 <b>전용 희귀 광석</b>이 있어요: 아르케 핵석 · 갑각 호박석 · 유충 형광석 · 포식자 혈석 · 심연 진주석 · 쌍성 결정 · 원초의 꽃잎석 · 성야의 눈결정. 세공(장신구)과 제작(무기·갑옷)에 써요.</li><li><b>원초의 백화 「에덴」</b>(극한 레이드): 캐릭터 Lv.30부터. 보스 피해 ×1.7, 매 라운드 추가 행동, 전용 패턴 「종말의 개화」(전체 · 회피 불가)는 시전 차단이나 방어로 막아야 해요. 원초의 꽃잎석이 꼭 나와요.</li><li>단조공은 장비를 만들 때마다 직업 경험치 +15, 수액조제사는 수액을 만들 때 +12.</li></ul>`],
 ['story','스토리',`<ul><li>위쪽 메뉴의 「스토리」에서 챕터와 에피소드를 진행해요. 끝낸 에피소드는 「다시 보기」 · 「결말 다시 보기」로 언제든 다시 볼 수 있어요.</li><li>에피소드를 처음 끝내면 글라디(관리자가 정한 아이템 · 경험치 포함)를 받아요.</li><li>튜토리얼 마지막에 첫 이야기를 바로 볼 수 있어요.</li></ul>`]
];
function help(sec){
  let el=$('#hwHelp'); if(!el){ el=document.createElement('div'); el.id='hwHelp'; el.className='hw-letter hwpx-help'; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','true'); document.body.appendChild(el) }
  el.hidden=false;
  el.innerHTML=`<div class="hw-letter-card hwpx-help-card"><button class="icon-btn hw-letter-x" data-hwhelpx aria-label="닫기">✕</button><small class="mono">HELP</small><h2 class="serif">도움말</h2>
    <nav class="hwpx-help-nav">${HELP.map(([k,t])=>`<button data-hwhelpgo="${k}">${t}</button>`).join('')}</nav>
    <div class="hwpx-help-body">${HELP.map(([k,t,h])=>`<section id="hwh-${k}"><h3>${t}</h3>${h}</section>`).join('')}</div></div>`;
  if(sec){ const s=el.querySelector('#hwh-'+sec); if(s) setTimeout(()=>s.scrollIntoView({block:'start'}),20) }
}

document.addEventListener('click',e=>{
  const rb=e.target.closest('[data-pxrole]'); if(rb){ setRole(rb.dataset.pxrole); return }
  const jb=e.target.closest('[data-pxjob]'); if(jb){ setJob(jb.dataset.pxjob); return }
  const lb=e.target.closest('[data-pxls]'); if(lb){ lsAdd(lb.dataset.pxls,+lb.dataset.d); return }
  const h=e.target.closest('[data-hwhelp]'); if(h){ e.preventDefault(); help(h.dataset.hwhelp||''); return }
  if(e.target.closest('[data-hwhelpx]')||e.target.id==='hwHelp'){ $('#hwHelp').hidden=true; return }
  const go=e.target.closest('[data-hwhelpgo]'); if(go){ const s=document.querySelector('#hwh-'+go.dataset.hwhelpgo); s&&s.scrollIntoView({behavior:'smooth',block:'start'}) }
});
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ const el=$('#hwHelp'); if(el&&!el.hidden){ el.hidden=true; e.stopPropagation() } } },true);
document.addEventListener('submit',e=>{ const f=e.target.closest('[data-pxbio]'); if(!f) return; e.preventDefault(); saveBio(f) });
document.addEventListener('input',e=>{ if(e.target.id==='pxBio'){ BIO.v=e.target.value; const c=document.querySelector('[data-pxbion]'); if(c) c.textContent=`${e.target.value.length} / 200` } });
if(HW.on){ HW.on('screen',id=>{ if(id==='char') loadBio() }); HW.on('playerLoaded',()=>{ BIO.loaded=false }) }

/* ---------------- 장소 발견 (탐사) ---------------- */
const zone=k=>P.zones.includes(k);
function findZones(k,route){ if(!k||zone(k)) return false; P.zpity[k]=(P.zpity[k]||0)+1; if(P.zpity[k]>=3||Math.random()<.45){ P.zones.push(k); save(); return true } save(); return false }
/* ---------------- 오늘의 보스 ---------------- */
const dayKey=()=>window.HW_DAILY?window.HW_DAILY.day:Math.floor((Date.now()+9*3600e3)/864e5);
function daily(){ if(!P.daily||P.daily.d!==dayKey()) P.daily={d:dayKey(),tries:0,clr:false}; return {...P.daily} }
function dailyTry(){ daily(); P.daily.tries++; save() }
function dailyClear(){ daily(); if(P.daily.clr) return false; P.daily.clr=true; save(); return true }
if(HW.on) HW.on('playerLoaded',()=>setTimeout(scanInv,500));

window.HW_PX={get,set,gain,battleExp,charHTML,fish:fishCaught,seen,archiveSync,seedKnown,seedsFrom,help,get lv(){return P.clv},
  gotItems,meet,zone,findZones,daily,dailyTry,dailyClear,
  get wed(){return P.wed}, get role(){return P.role||'딜러'}, setRole, setJob, job:j=>jobOn(j), jlv:j=>jlv(j), jobs:()=>({c:(P.job||{}).c||null,l:(P.job||{}).l||null,clv:(P.job||{}).c?jlv(P.job.c):1,llv:(P.job||{}).l?jlv(P.job.l):1}), ls:k=>((P.ls||{})[k]||0), JOBS, jobName:jName, jobLore:j=>JOB_LORE[jName(j)]||'', setWed(w){ P.wed=w; save() }, levelFx};
if(window.HW_PX_PENDING) set(window.HW_PX_PENDING); else API.setMyLv&&API.setMyLv(P.clv);
})();
