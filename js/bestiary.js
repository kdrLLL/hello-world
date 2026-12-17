/* =====================================================
   HELLO WORLD — 몬스터 · 보스 그림 (벡터 실루엣)
   ─ 검은 잉크 실루엣 + 빛나는 눈 + 포인트 색(망토 · 백화 뼈 · 별빛) — 적마다 모두 다른 그림
   ─ 협동 목록 이름으로 그림을 고름 (오늘의 보스는 원래 보스 그림). 없는 이름은 기본 그림
   ─ window.HW_BESTIARY.img(co) → CSS background-image 값 · art.js의 HW_CREATURE가 이걸 먼저 씀
===================================================== */
(function(){
'use strict';
if(window.HW_BESTIARY) return;
const INK='#10121a', INK2='#1d2130', BONE='#eee7d6', CRIM='#d0344f', TEAL='#2c6178', TEAL2='#3f8aa6', GOLD='#f2c14e';
const DEFS=`<defs>
 <filter id='g' x='-50%' y='-50%' width='200%' height='200%'><feGaussianBlur stdDeviation='2.4' result='b'/><feMerge><feMergeNode in='b'/><feMergeNode in='SourceGraphic'/></feMerge></filter>
 <filter id='g2' x='-80%' y='-80%' width='260%' height='260%'><feGaussianBlur stdDeviation='6'/></filter>
 <radialGradient id='cos' cx='.45' cy='.4' r='.75'><stop offset='0' stop-color='#8c7bff'/><stop offset='.35' stop-color='#4a3aa8'/><stop offset='.75' stop-color='#1c1645'/><stop offset='1' stop-color='${INK}'/></radialGradient>
 <linearGradient id='cosv' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='${INK}'/><stop offset='.45' stop-color='#241b5c'/><stop offset='1' stop-color='#7f9cff'/></linearGradient>
 <linearGradient id='mist' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='${INK}' stop-opacity='0'/><stop offset='1' stop-color='${INK}'/></linearGradient>
 <linearGradient id='ice' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#e6f6ff'/><stop offset='1' stop-color='#7cc4e8'/></linearGradient>
 <radialGradient id='lure' cx='.5' cy='.5' r='.5'><stop offset='0' stop-color='#fffbe0'/><stop offset='.4' stop-color='#ffe27a'/><stop offset='1' stop-color='#ffb02e' stop-opacity='0'/></radialGradient>
</defs>`;
const svg=b=>`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'>${DEFS}<ellipse cx='100' cy='186' rx='54' ry='7' fill='#000' opacity='.22'/>${b}</svg>`;
const enc=s=>`url("data:image/svg+xml,${encodeURIComponent(s).replace(/'/g,'%27').replace(/"/g,'%22')}")`;
/* 눈 */
const dot=(x,y,r,c='#fff')=>`<circle cx='${x}' cy='${y}' r='${r}' fill='${c}' filter='url(#g)'/>`;
const oval=(x,y,rx,ry,rot=0,c='#fff')=>`<ellipse cx='${x}' cy='${y}' rx='${rx}' ry='${ry}' transform='rotate(${rot} ${x} ${y})' fill='${c}' filter='url(#g)'/>`;
/* 화난 눈: 위가 평평하게 깎인 반달 (방향 d=1 오른쪽 눈 · -1 왼쪽 눈) */
const angry=(x,y,w,h,d,c='#fff')=>`<path d='M${x-w/2*d} ${y-h*.35} L${x+w/2*d} ${y+h*.05} Q${x+w*.1*d} ${y+h*.95} ${x-w/2*d} ${y+h*.45} Z' fill='${c}' filter='url(#g)'/>`;
const stars=(pts,c='#fff')=>pts.map(([x,y,r])=>`<circle cx='${x}' cy='${y}' r='${r}' fill='${c}' opacity='${r>1.2?.95:.7}'/>`).join('');
const spark=(x,y,s,c='#fff')=>`<path d='M${x} ${y-s} Q${x+s*.15} ${y-s*.15} ${x+s} ${y} Q${x+s*.15} ${y+s*.15} ${x} ${y+s} Q${x-s*.15} ${y+s*.15} ${x-s} ${y} Q${x-s*.15} ${y-s*.15} ${x} ${y-s}Z' fill='${c}' filter='url(#g)'/>`;

/* ---------------- 그림들 ---------------- */
const ART={
/* 수호종 아르케 — 이끼 망토를 두른 돌등 짐승, 가슴에 별빛 핵 */
'수호종 아르케':svg(`
 <path d='M34 168 C26 128 34 92 58 72 L64 48 L76 66 C86 58 98 54 110 54 L118 32 L128 58 C152 66 170 92 170 126 C170 146 166 160 160 170 L140 170 L136 150 L118 170 L82 170 L66 150 L60 170 Z' fill='${INK}'/>
 <path d='M40 112 C60 96 90 92 118 96 C140 99 158 106 168 118 C160 136 150 150 132 156 C120 140 104 132 84 134 C66 136 52 144 42 156 C36 142 36 126 40 112Z' fill='${TEAL}'/>
 <path d='M44 120 C56 114 66 116 74 124 M150 116 C140 112 128 114 120 122' stroke='${TEAL2}' stroke-width='3' fill='none' stroke-linecap='round'/>
 <path d='M70 60 L60 34 L78 52 M120 56 L132 28 L136 60 M96 52 L98 38 L106 52' fill='${INK}'/>
 ${angry(84,84,22,14,-1)}${angry(126,84,22,14,1)}
 <circle cx='104' cy='146' r='12' fill='url(#cos)'/><circle cx='104' cy='146' r='18' fill='#8c7bff' opacity='.35' filter='url(#g2)'/>${spark(104,146,7)}
`),
/* 백화 갑각충 떼 — 하얀 등껍질의 딱정벌레 무리 */
'백화 갑각충 떼':svg(`
 ${[[56,122,.7,-14],[146,128,.75,16],[100,104,1.05,0]].map(([x,y,s,r])=>`<g transform='translate(${x} ${y}) rotate(${r}) scale(${s})'>
   <path d='M-34 28 L-46 40 M-30 10 L-48 14 M34 28 L46 40 M30 10 L48 14 M-24 34 L-30 50 M24 34 L30 50' stroke='${INK}' stroke-width='5' stroke-linecap='round'/>
   <path d='M0 -48 C26 -46 40 -18 38 10 C36 34 20 46 0 46 C-20 46 -36 34 -38 10 C-40 -18 -26 -46 0 -48Z' fill='${INK}'/>
   <path d='M0 -30 C20 -28 30 -6 28 14 C26 30 14 38 0 38 C-14 38 -26 30 -28 14 C-30 -6 -20 -28 0 -30Z' fill='${BONE}'/>
   <path d='M0 -30 L0 38' stroke='${INK}' stroke-width='3'/><path d='M-20 4 Q-10 0 -4 8 M20 4 Q10 0 4 8' stroke='${INK}' stroke-width='2' fill='none'/>
   <path d='M-16 -50 Q-24 -66 -34 -64 M16 -50 Q24 -66 34 -64' stroke='${INK}' stroke-width='3.5' fill='none' stroke-linecap='round'/>
   ${dot(-9,-38,3.6,CRIM)}${dot(9,-38,3.6,CRIM)}</g>`).join('')}
`),
/* 백화 유충 떼 — 머리에 연기 꼬리가 달린 작은 방울 유령들 */
'백화 유충 떼':svg(`
 ${[[56,128,.8,-8],[146,132,.75,10],[100,100,1,0]].map(([x,y,s,r],i)=>`<g transform='translate(${x} ${y}) rotate(${r}) scale(${s})'>
   <circle cx='${i===2?-12:12}' cy='-74' r='4.5' fill='${INK}'/>
   <path d='M0 -56 C-6 -66 4 -76 14 -70 C20 -66 16 -58 8 -58 C16 -48 32 -36 32 -10 C32 14 18 30 0 30 C-18 30 -32 14 -32 -10 C-32 -32 -14 -44 0 -56Z' fill='${INK}'/>
   <path d='M-26 8 C-34 26 -24 40 -12 40 C-14 30 -10 24 -4 22 M26 8 C34 26 24 40 12 40 C14 30 10 24 4 22' fill='${INK}'/>
   ${oval(-11,-8,7,9,-8)}${oval(11,-8,7,9,8)}</g>`).join('')}
`),
/* 안개 협곡 포식자 — 안개 꼬리를 끌고 앞으로 숙인 사냥꾼 */
'안개 협곡 포식자':svg(`
 <path d='M8 92 C30 70 56 84 70 92 C66 82 70 76 78 74' fill='none' stroke='url(#mist)' stroke-width='22' stroke-linecap='round' opacity='.9'/>
 <path d='M60 98 C70 76 96 66 122 70 L128 52 L138 70 L146 58 L150 76 C168 80 184 92 192 108 C180 112 168 112 158 108 L170 128 L150 124 L148 150 L156 172 L138 172 L132 146 L110 140 L100 166 L108 172 L86 172 L88 140 C74 132 62 118 60 98Z' fill='${INK}'/>
 <path d='M78 84 L84 68 L92 82 L100 64 L106 78 L114 62 L118 74' fill='${INK}'/>
 <path d='M160 108 L166 116 L172 110 L178 116 L184 108' stroke='${BONE}' stroke-width='2.5' fill='none'/>
 ${angry(148,90,16,10,1)}
`),
/* 심연 아귀왕 — 빛나는 미끼와 수염을 늘어뜨린 거대한 아귀 */
'심연 아귀왕':svg(`
 <path d='M100 54 C96 30 116 18 134 22' fill='none' stroke='${INK}' stroke-width='5' stroke-linecap='round'/>
 <circle cx='138' cy='24' r='22' fill='url(#lure)'/><circle cx='138' cy='24' r='6' fill='#fffbe0' filter='url(#g)'/>
 <path d='M22 112 C22 72 60 50 102 50 C142 50 172 76 176 108 L196 86 L192 122 L198 154 L174 134 C166 158 138 174 100 174 C56 174 22 150 22 112Z' fill='${INK}'/>
 <path d='M30 124 C50 116 80 116 106 128 C86 140 56 142 30 124Z' fill='${INK2}'/>
 <path d='M34 120 L42 132 L50 120 L58 134 L66 120 L74 134 L82 122 L90 134 L98 124' fill='none' stroke='${BONE}' stroke-width='4' stroke-linejoin='round'/>
 <path d='M40 132 C30 150 34 168 22 176 M54 136 C50 156 58 168 48 182' fill='none' stroke='${INK}' stroke-width='4' stroke-linecap='round'/>
 <path d='M96 70 C110 60 130 62 140 70' fill='none' stroke='${INK2}' stroke-width='6'/>
 ${dot(74,92,8)}<circle cx='74' cy='92' r='3' fill='${INK}'/>
 ${stars([[120,100,1.4],[140,120,1],[130,146,1.2],[154,104,.8],[110,150,.8]],'#7f9cff')}
`),
/* 쌍둥이 감시자 — 검은 시드와 하얀 시드가 서로를 감싸는 태극 모양 */
'쌍둥이 감시자':svg(`
 <path d='M100 20 C146 20 180 56 180 100 C180 122 162 140 140 140 C118 140 100 122 100 100 C100 78 82 60 60 60 C38 60 20 78 20 100 C20 56 54 20 100 20Z' fill='${INK}'/>
 <path d='M100 180 C54 180 20 144 20 100 C20 78 38 60 60 60 C82 60 100 78 100 100 C100 122 118 140 140 140 C162 140 180 122 180 100 C180 144 146 180 100 180Z' fill='${BONE}'/>
 <path d='M168 40 C176 30 186 32 188 40 M32 160 C24 170 14 168 12 160' stroke-width='5' stroke-linecap='round' fill='none' stroke='${INK}'/>
 ${angry(128,70,18,10,1)}${angry(152,70,18,10,-1)}
 ${angry(48,130,18,10,1,INK)}${angry(72,130,18,10,-1,INK)}
 <circle cx='60' cy='100' r='10' fill='${BONE}'/><circle cx='140' cy='100' r='10' fill='${INK}'/>
`),
/* ---------- 스토리 몹 ---------- */
'백화 포자충':svg(`
 ${stars([[52,60,2.4],[150,70,2],[140,40,1.6],[62,36,1.4]],BONE)}
 <path d='M100 40 C96 52 104 58 112 52 C110 64 118 66 126 60 C122 74 138 86 138 116 C138 146 122 168 100 168 C78 168 62 146 62 116 C62 84 80 66 92 60 C88 50 92 44 100 40Z' fill='${INK}'/>
 <path d='M66 140 C54 150 54 164 62 172 L74 160 M134 140 C146 150 146 164 138 172 L126 160' fill='${INK}'/>
 ${dot(86,116,8)}${dot(114,116,8)}
`),
'녹청 갑각 유충':svg(`
 ${[[40,138,18],[66,132,21],[94,124,24],[124,114,27]].map(([x,y,r])=>`<circle cx='${x}' cy='${y}' r='${r}' fill='${INK}'/><path d='M${x-r*.7} ${y-r*.55} Q${x} ${y-r*1.05} ${x+r*.7} ${y-r*.55}' stroke='${TEAL2}' stroke-width='4' fill='none'/>`).join('')}
 <path d='M30 152 l-4 14 M58 152 l-2 16 M88 148 l0 18 M118 140 l2 22' stroke='${INK}' stroke-width='5' stroke-linecap='round'/>
 <path d='M118 92 C120 70 138 58 158 62 C178 66 186 84 182 100 C178 118 160 126 144 124 C130 122 118 110 118 92Z' fill='${INK}'/>
 <path d='M150 62 C148 48 156 40 166 42 M164 66 C168 52 178 48 186 54' stroke='${INK}' stroke-width='4' fill='none' stroke-linecap='round'/>
 ${dot(146,92,6,'#b8ffe9')}${dot(166,90,6,'#b8ffe9')}
`),
'유리날개 나방 무리':svg(`
 ${[[64,92,.8,-16],[142,76,.7,14],[104,124,1,0]].map(([x,y,s,r])=>`<g transform='translate(${x} ${y}) rotate(${r}) scale(${s})'>
   <path d='M-4 -6 C-30 -46 -70 -40 -64 -8 C-60 12 -34 18 -6 6 C-30 20 -40 44 -22 50 C-8 54 -2 30 -2 14Z' fill='#bfe3ff' opacity='.42'/>
   <path d='M4 -6 C30 -46 70 -40 64 -8 C60 12 34 18 6 6 C30 20 40 44 22 50 C8 54 2 30 2 14Z' fill='#bfe3ff' opacity='.42'/>
   <path d='M-4 -6 C-30 -46 -70 -40 -64 -8 C-60 12 -34 18 -6 6 M4 -6 C30 -46 70 -40 64 -8 C60 12 34 18 6 6' fill='none' stroke='#e9f6ff' stroke-width='1.5' opacity='.8'/>
   <path d='M0 -22 C8 -22 10 -10 8 6 C7 24 4 40 0 46 C-4 40 -7 24 -8 6 C-10 -10 -8 -22 0 -22Z' fill='${INK}'/>
   <path d='M-3 -20 Q-12 -38 -20 -36 M3 -20 Q12 -38 20 -36' stroke='${INK}' stroke-width='2' fill='none'/>
   ${dot(-3.5,-14,2.6)}${dot(3.5,-14,2.6)}</g>`).join('')}
`),
'안개 늑대':svg(`
 <path d='M10 120 C40 108 54 116 66 122' fill='none' stroke='url(#mist)' stroke-width='18' stroke-linecap='round'/>
 <path d='M56 118 C58 98 74 88 96 88 L118 86 C124 70 132 56 140 46 L146 64 L156 50 L156 72 C170 78 180 90 184 102 L162 104 C158 112 150 118 140 120 L142 148 L150 172 L134 172 L126 140 L100 138 L94 172 L78 172 L80 140 C66 136 56 128 56 118Z' fill='${INK}'/>
 <path d='M160 104 L166 110 L172 104' stroke='${BONE}' stroke-width='2' fill='none'/>
 <path d='M70 98 C84 92 96 92 110 96' stroke='${INK2}' stroke-width='6' fill='none'/>
 ${oval(150,84,6,3.5,20,'#cfe9ff')}
`),
'폐광 골렘 파편':svg(`
 <path d='M58 40 L70 62 L130 62 L142 40 L148 70 L150 150 L136 150 L136 172 L114 172 L114 150 L86 150 L86 172 L64 172 L64 150 L50 150 L52 70Z' fill='${INK}'/>
 <path d='M66 110 L80 100 L76 120 L92 116 M134 92 L124 106 L136 112' stroke='#ff8a3d' stroke-width='3' fill='none' filter='url(#g)'/>
 <rect x='40' y='118' width='14' height='26' rx='3' fill='${INK}' transform='rotate(-12 47 131)'/><rect x='148' y='112' width='14' height='26' rx='3' fill='${INK}' transform='rotate(10 155 125)'/>
 ${dot(84,84,6)}${dot(116,84,6)}
`),
'심해 빛물고기 떼':svg(`
 ${[[70,70,.62,-14,1],[130,128,.78,10,-1],[60,140,.5,8,1]].map(([x,y,s,r,f])=>`<g transform='translate(${x} ${y}) rotate(${r}) scale(${s*f} ${s})'>
   <path d='M-70 0 C-60 -24 -20 -34 14 -28 L30 -44 L34 -24 C50 -18 60 -10 70 -26 L82 -30 L74 0 L82 30 L70 26 C60 10 50 18 34 22 L30 40 L14 26 C-20 34 -60 24 -70 0Z' fill='${INK}'/>
   <path d='M-62 10 C-70 26 -76 40 -66 54 M-54 14 C-56 30 -50 42 -56 52' stroke='${INK}' stroke-width='4' fill='none' stroke-linecap='round'/>
   ${dot(-46,-6,5,'#a8f0ff')}<path d='M-10 -18 L0 -6 M6 -20 L16 -8 M22 -18 L30 -8' stroke='#4fb7d6' stroke-width='2' opacity='.7'/></g>`).join('')}
`),
'서리 도마뱀':svg(`
 <path d='M12 140 C30 152 52 150 66 140' fill='none' stroke='${INK}' stroke-width='10' stroke-linecap='round'/>
 <path d='M60 140 C62 118 82 104 108 104 L140 104 C152 92 168 88 184 94 L188 106 L174 114 C168 122 156 126 146 126 L150 150 L166 166 L148 168 L134 146 L110 148 L100 170 L82 170 L90 146 C72 150 60 148 60 140Z' fill='${INK}'/>
 ${[[78,104,10],[94,98,14],[112,96,16],[130,96,13],[146,90,10]].map(([x,y,h])=>`<path d='M${x-6} ${y+4} L${x} ${y-h} L${x+6} ${y+4}Z' fill='url(#ice)'/>`).join('')}
 ${oval(168,100,4.5,3,10,'#bfefff')}
`),
'별똥 반딧불이':svg(`
 ${[[60,74,.7],[146,70,.62],[100,118,1],[52,140,.55],[150,138,.6]].map(([x,y,s])=>`<g transform='translate(${x} ${y}) scale(${s})'>
   <circle cx='0' cy='16' r='22' fill='${GOLD}' opacity='.45' filter='url(#g2)'/>
   <path d='M-8 -6 C-36 -30 -54 -12 -40 0 C-30 8 -16 4 -8 -2 M8 -6 C36 -30 54 -12 40 0 C30 8 16 4 8 -2' fill='#fff3c4' opacity='.5'/>
   <path d='M0 -22 C10 -22 12 -10 11 0 C10 10 6 14 0 14 C-6 14 -10 10 -11 0 C-12 -10 -10 -22 0 -22Z' fill='${INK}'/>
   <ellipse cx='0' cy='22' rx='9' ry='12' fill='${GOLD}' filter='url(#g)'/>
   <path d='M-3 -20 Q-8 -32 -14 -32 M3 -20 Q8 -32 14 -32' stroke='${INK}' stroke-width='2' fill='none'/>${dot(-4,-12,2.4)}${dot(4,-12,2.4)}</g>`).join('')}
`),
/* ---------- 스토리 보스 ---------- */
'녹슨 감시병 V-04':svg(`
 <path d='M100 16 L100 34' stroke='${INK}' stroke-width='4'/><circle cx='100' cy='14' r='5' fill='${CRIM}' filter='url(#g)'/>
 <path d='M64 34 L136 34 L144 74 L56 74Z' fill='${INK}'/>
 <path d='M70 52 L130 52' stroke='${INK2}' stroke-width='10'/>${dot(100,52,8,CRIM)}<circle cx='100' cy='52' r='3' fill='#ffd0d0'/>
 <path d='M50 80 L150 80 L160 132 L136 140 L64 140 L40 132Z' fill='${INK}'/>
 <path d='M30 84 L48 84 L44 140 L28 146 L22 120Z M170 84 L152 84 L156 140 L172 146 L178 120Z' fill='${INK}'/>
 <path d='M70 144 L94 144 L92 172 L70 172Z M106 144 L130 144 L130 172 L108 172Z' fill='${INK}'/>
 <path d='M70 96 L90 92 L86 112 M120 118 L134 104 M60 120 L74 126' stroke='#b5562b' stroke-width='3' fill='none' opacity='.9'/>
 <rect x='84' y='96' width='32' height='20' rx='3' fill='${INK2}'/><path d='M88 106 L112 106' stroke='${CRIM}' stroke-width='2' filter='url(#g)'/>
`),
'백화 여왕 「모르페」':svg(`
 <path d='M100 26 L88 6 L94 28 L80 12 L84 34 L116 34 L120 12 L106 28 L112 6Z' fill='${BONE}'/>
 <path d='M70 60 C70 40 84 30 100 30 C116 30 130 40 130 60 L150 110 L174 178 L26 178 L50 110Z' fill='${INK}'/>
 ${[[44,120,10,178],[62,116,9,182],[138,116,9,182],[156,120,10,178]].map(([x,y,w,b])=>`<path d='M${x} ${y} L${x+w} ${y} L${x+w-2} ${b} L${x+w/2} ${b-8} L${x+2} ${b}Z' fill='${CRIM}' opacity='.92'/>`).join('')}
 <path d='M82 46 C82 38 90 34 100 34 C110 34 118 38 118 46 L116 70 C112 78 106 82 100 82 C94 82 88 78 84 70Z' fill='${BONE}'/>
 ${angry(91,56,12,8,-1,CRIM)}${angry(109,56,12,8,1,CRIM)}
 <path d='M100 66 L100 76 M94 72 L106 72' stroke='${INK}' stroke-width='1.5'/>
 <path d='M60 96 C40 84 20 92 14 112 M140 96 C160 84 180 92 186 112' stroke='${INK}' stroke-width='7' fill='none' stroke-linecap='round'/>
`),
'안개 협곡의 주인':svg(`
 <path d='M96 40 C78 18 64 8 58 14 C54 20 66 42 86 58 M118 38 C132 16 148 6 154 12 C158 18 148 40 128 56' fill='${INK}'/>
 <path d='M60 98 C60 66 80 50 106 50 C134 50 152 70 152 98 C152 126 138 140 130 150 C140 160 156 158 170 150 C164 170 140 182 118 176 C96 172 84 158 76 146 C66 134 60 116 60 98Z' fill='url(#cosv)'/>
 <path d='M60 98 C60 66 80 50 106 50 C134 50 152 70 152 98 C152 116 146 128 138 138 C120 144 92 142 72 132 C64 122 60 110 60 98Z' fill='${INK}'/>
 ${stars([[120,160,1.4],[140,168,1],[100,164,1],[150,156,.8],[110,150,.8],[128,176,1.1]])}
 ${spark(106,96,16)}
`),
'심해의 노래꾼':svg(`
 ${[[62,1],[82,-1],[100,1],[118,-1],[138,1]].map(([x,d],i)=>`<path d='M${x} 108 C${x+12*d} 128 ${x-10*d} 146 ${x+6*d} ${162+(i%2)*10} C${x+14*d} 172 ${x+4*d} 182 ${x-4*d} 186' fill='none' stroke='url(#cosv)' stroke-width='${7-Math.abs(i-2)}' stroke-linecap='round'/>`).join('')}
 <path d='M40 106 C40 62 68 34 100 34 C132 34 160 62 160 106 C146 100 136 112 124 104 C114 114 100 106 90 112 C78 104 66 114 56 106 C50 112 44 110 40 106Z' fill='${INK}'/>
 <path d='M56 70 C66 52 82 44 100 44' stroke='#7f9cff' stroke-width='3' fill='none' opacity='.6'/>
 ${dot(100,62,4.5,'#d9c8ff')}${dot(100,76,4.5,'#d9c8ff')}${dot(100,90,4.5,'#d9c8ff')}
 ${stars([[70,90,1.2],[132,84,1],[120,60,.9],[78,64,.8]],'#9fb3ff')}
`),
'별을 삼킨 뱀 「우로보스」':svg(`
 <path d='M100 26 C146 26 176 58 176 100 C176 142 144 174 100 174 C58 174 24 142 24 100 C24 74 38 52 58 38' fill='none' stroke='${INK}' stroke-width='30' stroke-linecap='round'/>
 <path d='M100 26 C146 26 176 58 176 100 C176 142 144 174 100 174 C58 174 24 142 24 100 C24 74 38 52 58 38' fill='none' stroke='url(#cosv)' stroke-width='16' stroke-linecap='round' opacity='.85'/>
 <path d='M50 30 C60 14 84 12 94 24 C100 32 96 46 84 50 L70 52 C58 52 46 42 50 30Z' fill='${INK}'/>
 <path d='M60 50 L64 40 L70 50 L76 40 L80 50' fill='${BONE}'/>
 ${oval(72,30,6,3.5,-20,GOLD)}
 ${stars([[150,70,1.4],[160,110,1.2],[140,150,1],[90,168,1.2],[44,120,1],[40,80,.9],[120,40,1]])}
 ${spark(100,100,12,GOLD)}${stars([[86,92,1],[114,110,.9],[108,84,.8]],GOLD)}
`),
'잠든 거인 「아틀라스」':svg(`
 <path d='M30 176 C24 140 40 112 66 102 C60 90 60 76 66 66 C74 50 90 42 104 42 C122 42 138 52 144 70 C148 82 146 94 140 104 C164 114 178 140 172 176Z' fill='${INK}'/>
 <path d='M36 150 C50 130 74 120 100 120 C128 120 150 130 166 150 L170 176 L30 176Z' fill='${TEAL}'/>
 <path d='M50 150 C62 140 74 136 88 136 M150 150 C140 142 126 138 112 138' stroke='${TEAL2}' stroke-width='3' fill='none' stroke-linecap='round'/>
 <path d='M80 78 Q88 84 96 78 M108 78 Q116 84 124 78' stroke='#cfe9ff' stroke-width='3' fill='none' stroke-linecap='round' filter='url(#g)'/>
 <path d='M70 60 L82 52 L76 66 M128 54 L138 64 M92 100 L100 108 L108 100' stroke='${INK2}' stroke-width='3' fill='none'/>
 <path d='M62 48 C58 36 66 28 74 32 M142 50 C148 38 140 28 132 32' fill='none' stroke='#5fae7a' stroke-width='4' stroke-linecap='round'/>
 ${stars([[150,40,1.4],[40,60,1.2],[170,90,1]],'#cfe9ff')}
`),
'시드 원형 「제로」':svg(`
 <ellipse cx='100' cy='30' rx='28' ry='7' fill='none' stroke='${GOLD}' stroke-width='3' filter='url(#g)'/>
 <path d='M76 62 C76 46 86 38 100 38 C114 38 124 46 124 62 L122 80 C118 88 110 92 100 92 C90 92 82 88 78 80Z' fill='${BONE}'/>
 <path d='M84 64 L96 64 M104 64 L116 64' stroke='#5ad1ff' stroke-width='4' stroke-linecap='round' filter='url(#g)'/>
 <path d='M70 98 L130 98 L136 140 L120 142 L118 176 L104 176 L100 150 L96 176 L82 176 L80 142 L64 140Z' fill='${INK}'/>
 <path d='M70 100 L46 136 L54 142 L78 116 M130 100 L154 136 L146 142 L122 116' fill='${INK}'/>
 <path d='M92 108 L108 108 L104 128 L96 128Z' fill='${INK2}'/><circle cx='100' cy='116' r='4' fill='#5ad1ff' filter='url(#g)'/>
 ${[[24,70,30],[150,92,26],[30,150,22],[148,160,28]].map(([x,y,w])=>`<rect x='${x}' y='${y}' width='${w}' height='3' fill='#5ad1ff' opacity='.55'/>`).join('')}
`),
/* ---------- 극한 · 이벤트 ---------- */
'원초의 백화 「에덴」':svg(`
 <circle cx='100' cy='96' r='62' fill='${CRIM}' opacity='.25' filter='url(#g2)'/>
 ${Array.from({length:10},(_,i)=>{ const a=i*36; return `<path d='M100 96 C92 70 92 40 100 18 C108 40 108 70 100 96Z' fill='${BONE}' transform='rotate(${a} 100 96)'/><path d='M100 90 L100 30' stroke='${INK}' stroke-width='1.5' transform='rotate(${a} 100 96)'/>` }).join('')}
 <circle cx='100' cy='96' r='34' fill='${INK}'/>
 <path d='M100 128 C96 146 104 160 96 186 M100 128 C112 150 124 160 140 166 M100 128 C88 150 74 158 58 166' stroke='${INK}' stroke-width='6' fill='none' stroke-linecap='round'/>
 <circle cx='100' cy='96' r='13' fill='${CRIM}' filter='url(#g)'/><circle cx='100' cy='96' r='5' fill='#ffe0e6'/>
 ${dot(80,84,3,CRIM)}${dot(120,84,3,CRIM)}${dot(84,112,2.6,CRIM)}${dot(116,112,2.6,CRIM)}
 <ellipse cx='100' cy='96' rx='74' ry='74' fill='none' stroke='${BONE}' stroke-width='1.5' stroke-dasharray='3 7' opacity='.6'/>
`),
/* 하얀 바다의 군주 — 물결 위로 솟은 거대한 바다뱀, 등지느러미가 왕관처럼 */
'하얀 바다의 군주 「레비아탄」':svg(`
 <path d='M10 170 Q30 160 50 170 T90 170 T130 170 T170 170 T200 168' stroke='${TEAL2}' stroke-width='4' fill='none' opacity='.7'/>
 <path d='M0 182 Q24 172 48 182 T96 182 T144 182 T192 182' stroke='${TEAL}' stroke-width='3' fill='none' opacity='.6'/>
 <path d='M24 168 C20 140 40 126 58 136 C70 142 72 158 86 160 C100 162 104 140 100 118 C96 92 104 62 126 46 C142 34 166 38 176 54 C184 68 178 86 164 90 L150 92 C138 96 132 108 136 124 C140 142 132 164 112 170 Z' fill='${INK}'/>
 <path d='M104 112 L92 98 L108 100 L100 84 L114 88 L110 70 L124 76 L124 58' fill='none' stroke='${BONE}' stroke-width='3' stroke-linejoin='round'/>
 <path d='M128 46 L122 24 L136 40 L142 18 L148 40 L160 24 L158 44' fill='${BONE}'/>
 <path d='M164 90 L180 96 L170 100 L182 108 L166 104' fill='${BONE}'/>
 ${angry(152,62,18,11,1,CRIM)}
 <path d='M60 150 C62 142 70 140 76 146 M44 156 C46 150 52 148 56 152' stroke='${TEAL2}' stroke-width='2.5' fill='none'/>
 ${stars([[20,40,1.6],[60,20,1.2],[90,44,1],[186,140,1.4],[40,90,1]])}
 <circle cx='150' cy='62' r='22' fill='${CRIM}' opacity='.18' filter='url(#g2)'/>
`),
/* 거울 쌍두룡 — 좌우가 거울처럼 대칭인 두 머리 용, 가운데 거울 결정 */
'거울 쌍두룡 「디오스」':svg(`
 <path d='M100 176 L100 120' stroke='${INK}' stroke-width='22' stroke-linecap='round'/>
 ${[1,-1].map(d=>`<g transform='translate(100 0) scale(${d} 1) translate(-100 0)'>
   <path d='M100 128 C92 96 72 80 60 60 C52 46 56 30 70 26 C86 22 98 34 96 50 C94 62 84 66 80 58' fill='none' stroke='${INK}' stroke-width='18' stroke-linecap='round'/>
   <path d='M56 22 C48 18 40 22 36 30 C44 30 50 34 52 40 Z' fill='${INK}'/>
   <path d='M62 22 L56 6 L68 18 M74 22 L76 6 L82 22' fill='${INK}' stroke='${INK}' stroke-width='3'/>
   ${oval(62,34,4,5,0,d>0?'#7fe3ff':'#ffd37f')}
   <path d='M100 150 C80 150 60 160 44 176 L70 176 C80 166 90 162 100 162Z' fill='${INK2}'/></g>`).join('')}
 <path d='M100 92 L116 112 L100 132 L84 112Z' fill='url(#cos)'/><path d='M100 92 L100 132' stroke='#fff' stroke-width='1.5' opacity='.7'/>
 <circle cx='100' cy='112' r='24' fill='#8c7bff' opacity='.3' filter='url(#g2)'/>${spark(100,112,6)}
 <path d='M100 10 L100 190' stroke='${BONE}' stroke-width='1' stroke-dasharray='2 6' opacity='.45'/>
`),
'눈보라 순록왕 「노엘」':svg(`
 <path d='M78 48 C70 30 60 22 50 16 M70 36 L58 34 M74 42 C66 40 54 44 46 40 M122 48 C130 30 140 22 150 16 M130 36 L142 34 M126 42 C134 40 146 44 154 40' stroke='${INK}' stroke-width='6' fill='none' stroke-linecap='round'/>
 <path d='M50 16 L44 6 M50 16 L40 18 M150 16 L156 6 M150 16 L160 18' stroke='${INK}' stroke-width='5' stroke-linecap='round'/>
 <path d='M72 70 C70 52 82 42 100 42 C118 42 130 52 128 70 L124 96 C118 106 110 110 100 110 C90 110 82 106 76 96Z' fill='${INK}'/>
 <path d='M56 120 C58 102 76 96 100 96 C124 96 142 102 144 120 L150 176 L128 176 L122 150 L78 150 L72 176 L50 176Z' fill='${INK}'/>
 <path d='M70 100 C84 114 116 114 130 100 L134 112 C118 126 82 126 66 112Z' fill='${CRIM}'/>
 <path d='M118 112 L126 144 L114 140Z' fill='${CRIM}'/><circle cx='100' cy='124' r='6' fill='${GOLD}' filter='url(#g)'/>
 ${oval(88,72,5,6.5,0)}${oval(112,72,5,6.5,0)}
 ${stars([[40,90,1.6],[160,70,1.4],[30,140,1.2],[170,130,1.6],[60,60,1],[140,104,1]],'#ffffff')}
`)
};
const ALIAS={};
function keyOf(co){
  try{ const C=window.HW_API&&window.HW_API.COOP, c=C&&C[co]; if(!c) return null;
    if(c.daily&&C[c.base]) return C[c.base].n;
    return ART[c.n]?c.n:(ALIAS[c.n]||null) }catch(e){ return null }
}
const cache={};
function img(co){ const k=keyOf(co); if(!k) return ''; return cache[k]||(cache[k]=enc(ART[k])) }
window.HW_BESTIARY={img,has:co=>!!keyOf(co),names:()=>Object.keys(ART),svg:n=>ART[n]||'',url:n=>ART[n]?(cache[n]||(cache[n]=enc(ART[n]))):''};

/* 협동 전투 목록 · 드랍 표 옆에 그림 붙이기 */
function decorate(){
  document.querySelectorAll('#coList .co-item[data-co]').forEach(b=>{ const co=+b.dataset.co, u=img(co), ph=b.querySelector('.ph'); if(!ph||!u) return;
    let i=ph.querySelector('.co-cr'); if(!i){ i=document.createElement('i'); i.className='co-cr'; i.setAttribute('aria-hidden','true'); ph.appendChild(i) } if(i.dataset.u!==String(co)){ i.style.backgroundImage=u; i.dataset.u=String(co) } });
}
let q=false; new MutationObserver(()=>{ if(q) return; q=true; requestAnimationFrame(()=>{ q=false; decorate() }) }).observe(document.body,{childList:true,subtree:true});
decorate();
})();
