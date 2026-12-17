const $=s=>document.querySelector(s),main=$('main')
const modes=['實戰','快速測驗','教學模式','策略表','講解'],names={H:'要牌',S:'停牌',D:'加倍',P:'分牌',R:'投降'},sections=['硬牌','軟牌','對子']
const icons=[
'M3 6h12v16H3z M9 4l9-2 4 15-4 1 M9 11v6m-3-3h6',
'M14 2L4 14h7l-1 8 10-13h-7z',
'M2 9l10-5 10 5-10 5z M6 12v5q6 5 12 0v-5m4-3v8',
'M3 3h18v18H3z M3 9h18M3 15h18M9 3v18m6-18v18',
'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
'M12 4v16M4 12h16','M5 12h14','M4 6h4l12 12m0-6v6h-6M4 18h4L20 6m-6 0h6v6','M12 21V11L5 4m0 6V4h6m1 7 7-7m-6 0h6v6','M5 22V3q4-2 8 0t8 0v10q-4 2-8 0t-8 0']
const icon=i=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'
let mode=0,bank=1000,assist=false,seconds=5,timer,first=true,question=0
const stats=[ [0,0,0],[0,0,0] ],games=[]
let g
function shoe(){
 let a=Array.from({length:312},(_,i)=>({v:Math.min(i%13+1,10),r:'A 2 3 4 5 6 7 8 9 10 J Q K'.split(' ')[i%13],s:'♠♥♦♣'[Math.floor(i/13)%4]}))
 for(let i=a.length-1;i;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const hand=()=>g.hands[g.index],draw=()=>g.deck.pop(),make=cards=>({cards,bet:10})
function deal(){
 if(mode===1)question++
 if(!mode&&bank<10) bank=1000
 do{
 g=games[mode]={deck:shoe(),index:0,hands:[],left:seconds,review:false,tip:false,explain:false}
 if(first&&!mode){
 const take=(r,s)=>g.deck.splice(g.deck.findIndex(c=>c.r===r&&c.s===s),1)[0]
 g.dealer=[take('6','♦')];g.hands=[make([take('10','♠'),take('6','♥')])];first=false
 }else{g.dealer=[draw()];g.hands=[make([draw(),draw()])]}
 }while(mode&&score(hand().cards).n===21)
 if(score(hand().cards).n===21)finish()
 render()
}
function allowed(){
 let c=hand().cards,free=mode||bank>=10+g.hands.reduce((t,h)=>t+h.bet,0)
 return 'HS'+(c.length===2?(free?'D'+(c[0].v===c[1].v&&g.hands.length<4?'P':''):'')+(g.hands.length===1&&g.dealer[0].v!==1?'R':''):'')
}
function decision(){return advice(hand().cards,g.dealer[0].v,allowed())}
function finish(){
 let d=g.dealer
 d.push(draw())
 let bj=score(d).n===21,natural=g.hands.length===1&&hand().cards.length===2&&score(hand().cards).n===21&&hand().bet===10
 if(!natural&&g.hands.some(h=>!h.fold&&score(h.cards).n<=21))while(score(d).n<17)d.push(draw())
 let dn=score(d).n
 let net=bj?natural?0:-10:natural?15:g.hands.reduce((t,h)=>{
 let n=score(h.cards).n
 return t+(h.fold?-5:n>21?-h.bet:dn>21||n>dn?h.bet:n===dn?0:-h.bet)
 },0)
 // Settle all hands together so a dealer natural can override extra wagers.
 if(!mode)bank+=net
 g.result=(bj?'莊家天生黑傑克':natural?'天生黑傑克':hand().fold?'已投降':'莊家 '+dn+' 點')+' · '+(net===0?'平手':(net>0?'+':'')+net+' 籌碼')
 g.done=true
}
function choose(a){
 if(g.done||!allowed().includes(a))return
 let q=decision(),ok=q.act===a,h=hand()
 g.feedback={q,a,ok}
 if(mode===2)g.snap={cards:h.cards.slice(),dealer:g.dealer.slice(),index:g.index,count:g.hands.length}
 if(mode!==2&&!g.hint){let s=stats[mode];s[0]++;if(ok)s[1]++;s[2]=ok?s[2]+1:0}
 if(mode===1){g.done=true;render();return}
 if(a==='P'){
 let other=make([h.cards.pop()]);g.hands.splice(g.index+1,0,other);h.cards.push(draw());other.cards.push(draw())
 if(h.cards[0].v===1){h.lock=other.lock=true}
 }
 if(a==='D')h.bet*=2
 if('HD'.includes(a))h.cards.push(draw())
 if(a==='R')h.fold=true
 let stop='SDR'.includes(a)
 while(stop||hand().lock||score(hand().cards).n>=21){
 if(g.index===g.hands.length-1){finish();break}
 g.index++;stop=false
 }
 g.left=seconds
 if(mode===2){g.review=true;g.tip=false;g.explain=false}
 render()
}
// 下一步 after a teaching review: continue with the next decision's countdown.
function advance(){
 g.review=false;g.feedback=null;g.snap=null;g.left=seconds
 render()
}
function cards(c){
 return '<div class="cards" style="--count:'+c.length+'">'+c.map(x=>'<div class="card '+('♥♦'.includes(x.s)?'red':'')+'"><b>'+x.r+'<small>'+x.s+'</small></b><em>'+x.s+'</em><b>'+x.r+'<small>'+x.s+'</small></b></div>').join('')+'</div>'
}
const label=q=>sections[q.section]+' '+(q.section===2?q.key+'、'+q.key:q.n)
function tip(q){
 if(q.raw==='P'&&q.act==='H')return '這手無法再分牌，雙Ａ改為要牌。'
 if(q.raw==='R'&&q.act!=='R')return '這手不能投降，改為'+names[q.act]+'。'
 if(q.raw!==q.act&&q.raw!=='E'||q.raw==='E'&&q.act==='S')return '這手不能'+(q.raw==='R'?'投降':'加倍')+'，改為'+names[q.act]+'。'
 if(q.section===2)return ({A:'雙Ａ必分，兩手各補一張。',8:'雙八必分，拆開弱勢的十六點。',9:'雙九：七、十、Ａ停，其餘分。',10:'雙十不拆：二十點夠強。',5:'雙五不分，當硬十打：對二至九加倍。',4:'雙四只遇五、六才分。',6:'雙六遇二至六分，其餘要。'}[q.key]||'雙二、三、七：遇二至七分，其餘要。')
 if(q.section===1)return q.n>=19?'軟十九以上，一律停牌。':q.n===18?'軟十八：對二、七、八停；對三至六加倍；對九、十、Ａ要。':q.n<=14?'軟十三、十四：只對五、六加倍，其餘要。':q.n<=16?'軟十五、十六：只對四至六加倍，其餘要。':'軟十七：只對三至六加倍，其餘要。'
 return q.act==='R'?'投降只記兩條：十五對十、十六對九或十。':q.n<=8?'硬八以下，放心要牌。':q.n<=11?'加倍記法：九對三至六、十對二至九、十一對二至十。':q.n===12?'硬十二只對四至六停，對二、三要。':q.n>=17?'硬十七以上，一律停牌。':'硬十三至十六：對二至六停，對七以上要。'
}
// 為什麼：one short reason for this hand.
function why(q){
 const up=q.col===9?11:q.col+2,weak=up>=2&&up<=6
 if(q.raw!==q.act)return '規則限制了選擇，所以改用次佳動作。'
 if(q.section===2){
  if(q.key==='A'||q.key==='8')return '拆開後每一手都比重疊的弱牌更有機會。'
  if(q.key==='10')return '二十點已經很強，拆開會變成兩手弱牌。'
  if(q.key==='5')return '雙五等於硬十，加倍比拆成兩手五點好。'
  return q.act==='P'?'莊家明牌小，容易爆，拆成兩手去贏。':'莊家明牌大，拆開只會讓兩手都吃虧。'
 }
 if(q.section===1){
  if(q.act==='D')return '軟牌不會一張就爆，加倍多贏一倍。'
  if(q.act==='S')return '點數已夠高，停牌等莊家自己爆。'
  return '軟牌補牌不會爆，點數不夠就繼續要。'
 }
 if(q.act==='R')return '這手很難贏，投降只輸一半注。'
 if(q.n<=11&&q.act==='D')return '補一張不會爆，而且容易變大牌，加倍。'
 if(q.n<=11)return '補牌不會爆，先把點數加大。'
 if(q.n>=17)return '再補容易爆，停牌。'
 if(q.act==='S')return '莊家 '+(q.col===9?'A':up)+' 容易爆，停牌讓莊家冒險。'
 return weak?'莊家明牌小，容易爆牌。':'莊家明牌大，你不停容易輸，補牌拚一下。'
}
// 💡 提示 before answering: points to the rule without saying the action.
function hintText(q){
 if(q.section===2)return '對子先看對子表：雙Ａ、雙八必分；雙十、雙五不分；其他看莊家明牌大小。'
 if(q.section===1)return '軟牌先想：軟十八最特別，軟十九以上停，軟十七以下多半要或加倍。'
 if(q.n<=8)return '硬八以下，想想補牌會不會爆。'
 if(q.n<=11)return '硬九至十一，想想加倍的條件，再看莊家是不是Ａ。'
 if(q.n<=16)return '硬十二至十六，關鍵是莊家明牌是二至六，還是七以上；也想想能不能投降。'
 return '硬十七以上，想想再補牌的風險。'
}
const kindInfo=[
 ['硬牌','沒有Ａ，或Ａ只能當1點。例：10+3=硬13；Ａ+6+10=硬17。'],
 ['軟牌','有Ａ而且Ａ當11也不會爆。例：Ａ+6=軟17（也可算7）。'],
 ['對子','前兩張點數相同，可以分牌。例：8+8、Ａ+Ａ、Ｋ+Ｑ（都算10）。']
]
function explainBox(section){
 return '<div class="explain"><b>硬牌・軟牌・對子</b>'+kindInfo.map(([k,t],i)=>'<div class="'+(i===section?'cur':'')+'"><em>'+k+'</em>'+t+'</div>').join('')+'</div>'
}
const short={H:'要',S:'停',D:'倍',E:'倍',P:'分',R:'降'}
const oneRow=typeof matchMedia==='function'&&matchMedia('(max-height:600px)').matches
// The compact view keeps the chosen row and two neighbouring rows.
function chart(s,q){
 const rows=Object.keys(tables[s])
 if(!s)rows.unshift(rows.splice(rows.indexOf('≤8'),1)[0])
 let list=rows
 if(q){let i=Math.min(rows.length-3,Math.max(0,rows.indexOf(q.key)-1));list=rows.slice(i,i+3)}
 if(q&&oneRow)list=[q.key]
 return '<div class="chart"><div class="line"><b>'+sections[s]+'</b><span>莊家明牌 →</span></div><table><thead><tr><th>你的牌 ↓</th>'+[2,3,4,5,6,7,8,9,10,'A'].map((x,i)=>'<th class="'+(q?.col===i?'lit':'')+'">'+x+'</th>').join('')+'</tr></thead><tbody>'+list.map(k=>'<tr><th class="'+(q?.key===k?'lit':'')+'">'+(s===2?k+'·'+k:k)+'</th>'+[...tables[s][k]].map((a,i)=>{
 let current=q?.key===k&&q.col===i
 if(current)a=q.act
 return '<td class="'+a+(current?' active':'')+'">'+short[a]+'</td>'
 }).join('')+'</tr>').join('')+'</tbody></table></div>'
}
function guide(){
 const mem=[
  ['硬牌',['八以下要，十七以上停。','十二至十六對二至六停（十二對二、三要）。','九至十一考慮加倍：九對三至六、十對二至九、十一對二至十；十一對Ａ要。']],
  ['軟牌',['軟十九以上停。','軟十八對二、七、八停；對三至六加倍；對九、十、Ａ要。','軟十七以下：加倍只在莊家小牌（十三、十四對五六；十五、十六對四六；十七對三六），其餘要。']],
  ['對子',['ＡＡ、88必分。','十十、55不分（55當硬十加倍）。','99遇七、十、Ａ停，其餘分；223377對二至七分；66對二至六分；44只對五六分。']],
  ['投降',['只記兩條：硬十五對十、硬十六對九或十。','莊家明牌Ａ不能投降；不能投降時改要牌。']]
 ]
 return '<article><h2>基本策略表</h2><div class="legend">'+Object.entries(names).map(([a,n])=>'<b class="'+a+'">'+n+'</b>').join('')+'</div>'+
 sections.map((_,i)=>chart(i)).join('')+
 '<details class="tip" open><summary>🔰 新手先懂：硬牌・軟牌・對子</summary>'+kindInfo.map(([k,t])=>'<p><em>'+k+'</em>'+t+'</p>').join('')+'<p class="note">先看是不是對子，再看軟牌或硬牌。十、Ｊ、Ｑ、Ｋ都算十點。</p></details>'+
 '<details class="tip" open><summary>🧠 記憶口訣：記住這幾條就夠</summary>'+mem.map(([k,ls])=>'<div class="mem"><b>'+k+'</b><ul>'+ls.map(x=>'<li>'+x+'</li>').join('')+'</ul></div>').join('')+'<p class="note">不能加倍時改要牌；軟十八加倍不能時改停牌。</p></details>'+'<h2>怎麼背</h2><p>先背兩端。硬八以下要，十七以上停。中間看莊家，十二對四至六停，十三到十六對二至六停。</p><p>再記例外。硬十五對十、硬十六對九或十可投降。雙八和雙Ａ永遠分，雙五和雙十不拆。</p><p>軟十八最特別。對三至六加倍，對二、七、八停，對九、十、Ａ要。</p></article>'
}

// 牌桌手勢：玩家視角的 SVG 插圖
function chipStack(x,y,color,n,cls){
 let s='<g class="'+(cls||'')+'">'
 for(let k=0;k<n;k++){
  const yy=y-k*5
  s+='<ellipse cx="'+x+'" cy="'+(yy+3)+'" rx="15" ry="5.5" fill="'+color[1]+'"/>'
  s+='<rect x="'+(x-15)+'" y="'+yy+'" width="30" height="3.5" fill="'+color[1]+'"/>'
  s+='<ellipse cx="'+x+'" cy="'+yy+'" rx="15" ry="5.5" fill="'+color[0]+'" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 3.5"/>'
 }
 return s+'</g>'
}
function miniCard(x,y,r,suit,cls){
 const red='♥♦'.includes(suit)
 return '<g transform="translate('+x+' '+y+')"><g class="'+(cls||'')+'"><rect width="46" height="64" rx="5" fill="#fbfaff" stroke="#cfc9dd"/><text x="5" y="15" font-size="13" font-weight="700" font-family="Arial" fill="'+(red?'#d92d4f':'#1b1930')+'">'+r+'</text><text x="23" y="44" font-size="24" text-anchor="middle" font-family="Georgia" fill="'+(red?'#d92d4f':'#1b1930')+'">'+suit+'</text></g></g>'
}
const SKIN='#eebf9a',SKIN2='#d99c74',LINE='#b97d5a'
const finger=(x,top,w)=>'<rect x="'+x+'" y="'+top+'" width="'+w+'" height="'+(126-top)+'" rx="'+(w/2)+'" fill="'+SKIN+'" stroke="'+LINE+'" stroke-width="1.3"/>'
const sleeve='<path d="M146 214 L148 160 Q148 150 158 150 L206 150 Q216 150 216 160 L218 214Z" fill="#3b4d86"/><path d="M146 214 L147 186 L217 186 L218 214Z" fill="#33447a"/><rect x="143" y="143" width="78" height="13" rx="5" fill="#eef0f9" stroke="#c9cde0"/>'
const nails=(xs,top)=>xs.map(x=>'<path d="M'+(x+3)+' '+(top+7)+' q4 -4 8 0" stroke="#f8e3d3" stroke-width="1.6" fill="none"/>').join('')
// flat open hand, back of hand toward player, fingers together, pointing away
function handFlat(cls){
 return '<g class="hand '+cls+'">'+sleeve
 +'<path d="M150 146 Q146 128 150 112 L214 112 Q218 128 214 146Z" fill="'+SKIN+'"/>'
 +finger(151,80,15)+finger(166.5,70,15.5)+finger(182.5,74,15)+finger(198,84,14.5)
 +'<path d="M150 118 Q134 112 133 100 Q134 92 141 94 L153 104Z" fill="'+SKIN+'" stroke="'+LINE+'" stroke-width="1.3"/>'
 +'<path d="M150 146 Q146 128 150 112 L214 112 Q218 128 214 146Z" fill="'+SKIN+'" stroke="'+LINE+'" stroke-width="1.3"/>'
 +nails([151,166.5,182.5,198],80).replace('q4 -4','q4 -4')
 +'<path d="M160 124 q10 5 22 3 M186 128 q8 2 16 -1" stroke="'+SKIN2+'" stroke-width="1.1" fill="none" opacity=".7"/>'
 +'</g>'
}
// fist with only the index finger extended
function handPoint(cls){
 return '<g class="hand '+cls+'">'+sleeve
 +finger(165,58,15)
 +'<path d="M150 146 Q146 124 151 110 Q153 100 163 99 L181 99 Q184 92 192 93 Q200 94 200 102 Q209 102 210 111 Q211 118 204 120 Q212 122 210 130 Q208 136 201 136 L205 144 Q200 148 190 148 L156 148Z" fill="'+SKIN+'" stroke="'+LINE+'" stroke-width="1.3" stroke-linejoin="round"/>'
 +'<path d="M183 104 Q192 101 199 105 M183 114 Q194 111 207 115 M184 124 Q194 122 207 126" stroke="'+LINE+'" stroke-width="1.1" fill="none" opacity=".8"/>'
 +'<path d="M168 65 q4 -4 8 0" stroke="#f8e3d3" stroke-width="1.6" fill="none"/>'
 +'<path d="M151 118 Q140 116 141 108 Q143 102 150 106 L156 112Z" fill="'+SKIN+'" stroke="'+LINE+'" stroke-width="1.2"/>'
 +'</g>'
}
// V sign: index and middle finger spread
function handV(cls){
 return '<g class="hand '+cls+'">'+sleeve
 +'<g transform="rotate(-11 166 104)">'+finger(158,58,15)+'</g>'
 +'<g transform="rotate(11 186 104)">'+finger(179,56,15)+'</g>'
 +'<path d="M150 146 Q146 124 151 110 Q153 101 163 100 L196 100 Q208 102 210 112 Q211 118 204 120 Q212 122 210 130 Q208 136 201 136 L205 144 Q200 148 190 148 L156 148Z" fill="'+SKIN+'" stroke="'+LINE+'" stroke-width="1.3" stroke-linejoin="round"/>'
 +'<path d="M184 124 Q194 122 207 126" stroke="'+LINE+'" stroke-width="1.1" fill="none" opacity=".8"/>'
 +'<path d="M150 118 Q140 116 141 108 Q143 102 150 106 L156 112Z" fill="'+SKIN+'" stroke="'+LINE+'" stroke-width="1.2"/>'
 +'</g>'
}
function signalArt(i){
 const uid='sg'+i
 let defs='<defs><radialGradient id="felt'+i+'" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#2f9a63"/><stop offset="1" stop-color="#17603c"/></radialGradient><linearGradient id="rail'+i+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4226"/><stop offset="1" stop-color="#4a2c18"/></linearGradient></defs>'
 let bg='<rect width="360" height="210" rx="16" fill="url(#rail'+i+')"/><rect x="8" y="8" width="344" height="194" rx="12" fill="url(#felt'+i+')"/><path d="M8 150 Q180 118 352 150" stroke="#ffffff22" stroke-width="2" fill="none"/>'
 let cards=miniCard(132,26,'K','♠','pc pcL')+miniCard(184,26,'6','♥','pc pcR')
 if(i===3)cards=miniCard(132,26,'8','♠','pc pcL')+miniCard(184,26,'8','♥','pc pcR')
 let bet='<ellipse cx="180" cy="124" rx="30" ry="14" fill="none" stroke="#f4e3a1" stroke-width="2" stroke-dasharray="5 4" opacity=".85"/>'+chipStack(180,118,['#c9303e','#8e1d29'],3)
 let art=''
 if(i===0)art=cards+'<g transform="translate(-58 0)">'+bet+'</g><g transform="translate(4 6)">'+handPoint('tap')+'</g><g class="tapmark"><circle cx="183" cy="68" r="8" fill="none" stroke="#fff" stroke-width="2"/></g>'
 if(i===1)art='<g transform="translate(-96 0)">'+bet+'</g>'+cards+'<g transform="translate(0 -34)">'+handFlat('wave')+'</g>'
 if(i===2)art=cards+'<g transform="translate(-24 0)">'+bet+'</g>'+chipStack(208,118,['#2f6fd1','#1d4a96'],3,'chip2')+'<g transform="translate(100 22)">'+handPoint('rise')+'</g>'
 if(i===3)art=cards+'<g transform="translate(-24 0)">'+bet+'</g>'+chipStack(208,118,['#2f6fd1','#1d4a96'],3,'chip2')+'<g transform="translate(100 22)">'+handV('rise')+'</g>'
 if(i===4)art=cards+bet+'<g transform="translate(-78 22)">'+handPoint('draw')+'</g><path class="sline" d="M150 166 L212 166" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/><g class="say"><rect x="262" y="146" width="70" height="30" rx="14" fill="#fff"/><path d="M276 176 L270 186 L286 176Z" fill="#fff"/><text x="297" y="167" text-anchor="middle" font-size="17" font-weight="800" fill="#3b2a6b">投降</text></g>'
 if(i===5){
  art='<rect x="92" y="52" width="176" height="96" rx="12" fill="#fbfaff" stroke="#cfc9dd" stroke-width="2"/><text x="180" y="92" text-anchor="middle" font-size="26" font-weight="800" fill="#3b2a6b">保險</text><text x="180" y="124" text-anchor="middle" font-size="17" fill="#5a5275">Insurance</text><g class="nox"><circle cx="180" cy="100" r="62" fill="none" stroke="#e23b4f" stroke-width="7"/><path d="M136 144 L224 56" stroke="#e23b4f" stroke-width="7" stroke-linecap="round"/></g>'
 }
 return '<svg class="sigart" viewBox="0 0 360 210" role="img" aria-hidden="true">'+defs+bg+art+'</svg>'
}
function rules(){
 return '<article><h2>軟牌與硬牌</h2><p>Ａ 可以算一點或十一點。有一張Ａ算十一點而不爆牌，就是軟牌。例如Ａ、六是軟十七，再拿一張十，Ａ改算一點，變成硬十七。</p><h2>澳門牌桌規則</h2><p>使用六至八副牌，本練習每局重洗六副。莊家軟十七停牌。起手兩張湊成二十一點為天生黑傑克，賠率 3：2。分牌後的二十一點按一般點數結算。</p><p>每局下注十枚。起手任意兩張可加倍，追加同額後只補一張。相同點數可分牌，最多四手，分後可加倍。分Ａ每手只補一張。</p><p>莊家不預發暗牌。莊家有黑傑克時只輸原注，雙方都是黑傑克則平手。明牌為Ａ不能投降，其餘可在首次決策時晚投降，通常輸半注，莊家黑傑克則輸原注。</p><h2>牌桌手勢</h2><p class="signote">以下是牌靴（shoe）玩法的手勢，從玩家自己的視角看。</p><div class="signals">'+['用食指在牌的後方輕敲桌面','手掌朝下、手指併攏，在牌的上方左右揮動','在原本的注碼旁加放一疊同額籌碼，再伸出一根手指','在原本的注碼旁加放一疊同額籌碼，再比出 V 字','說「投降」，並用食指在注碼後方畫一條橫線','永遠不要買保險'].map((t,i)=>'<figure class="signal s'+i+'">'+signalArt(i)+'<figcaption><b>'+[...Object.values(names),'保險'][i]+'</b><span>'+t+'</span></figcaption></figure>').join('')+'</div></article>'
}
function tableFooter(h,reveal){
 return (!mode?'<span><span class="coin"></span> 下注 '+h.bet+'</span><button data-tool="assist" aria-pressed="'+assist+'">輔助策略 <i class="switch"></i></button>':mode===1?'<span>第 '+question+' 題</span><button data-tool="hint" '+(g.done||g.hint?'disabled':'')+'>💡 提示</button>':'<span>教學模式</span>'+(reveal&&!g.done&&!g.review?'':'<span>'+(g.done?'本局結束':g.review?'看完建議再繼續':g.left+' 秒')+'</span>')+(reveal&&!g.done&&!g.review?'<span>請選擇動作</span>':'')+(mode===2&&!g.done&&!reveal?'<button data-tool="tip" aria-pressed="'+!!g.tip+'">💡 提示</button>':''))
}
const kindOf=h=>mode===2&&g.review&&g.feedback?g.feedback.q.section:advice(h.cards,g.dealer[0].v,allowed()).section
function playingTable(h,v,reveal){
 return '<div class="felt"><div class="seat">莊家'+(g.dealer.length>1?' <b>'+score(g.dealer).n+'</b>':'')+'</div>'+cards(g.dealer)+'<div class="divider">◆</div><div class="seat">你的牌 '+(mode===2?'<button class="kind k'+decision().section+'" data-tool="explain" aria-expanded="'+!!g.explain+'">'+sections[kindOf(h)]+' ⓘ</button>':'')+(g.hands.length>1?'第 '+(g.index+1)+'／'+g.hands.length+' 手 ':'')+'<b>'+(v.soft?'軟 ':'')+v.n+(v.n>21?' 爆牌':' 點')+'</b></div>'+cards(h.cards)+'<div class="line foot">'+tableFooter(h,reveal)+'</div></div>'
}
function actionButtons(reveal){
 if(mode===2&&g.review&&!g.done)return '<button class="next" data-tool="advance">下一步　→</button>'
 return (g.done?'<button class="next" data-tool="deal">'+(!mode&&bank<10?'重設籌碼':mode===1?'下一題':'下一局')+'　→</button>':'<div class="actions">'+Object.entries(names).map(([a,n],i)=>'<button class="'+a+'" data-a="'+a+'" '+(!allowed().includes(a)||mode===2&&g.review?'disabled':'')+'>'+(a==='D'?'<strong>×2</strong>':icon(i+5))+n+'</button>').join('')+'</div>')
}
function statistics(s){
 return (s?'<div class="stats">'+['正確率','答對題數','連續答對'].map((n,i)=>'<div>'+n+'<strong>'+[s[0]?Math.round(s[1]/s[0]*100)+'%':'—',s[1]+' / '+s[0],s[2]][i]+'</strong></div>').join('')+'</div>':'')
}
function render(){
 clearTimeout(timer)
 $('nav').innerHTML=modes.map((n,i)=>'<button data-m="'+i+'" class="'+(i===mode?'on':'')+'">'+icon(i)+n+'</button>').join('')
 $('#money').innerHTML='<span class="coin"></span>'+bank.toLocaleString('zh-TW')
 if(mode>=3){main.className='';main.innerHTML=mode===3?guide():rules();return}
 if(!g){deal();return}
 let h=hand(),v=score(h.cards),q=decision()
 // While reviewing an answer that continues the hand, keep showing the cards as they were.
 if(mode===2&&g.review&&!g.done&&g.snap){h={cards:g.snap.cards};v=score(h.cards)}
 // Teaching: advice stays hidden while thinking; it shows after the timer ends or after an answer.
 const teaching=mode===2&&!g.done, review=mode===2&&!!g.review
 const reveal=teaching&&(g.left===0||review)
 const f=teaching&&!review?null:(review&&!g.done?g.feedback:g.feedback)
 let shown=(reveal||review||(!mode&&assist&&!g.done)||g.hint)?(review&&g.feedback?g.feedback.q:q):f?.q
 if(g.done&&mode===2&&g.feedback)shown=g.feedback.q
 let s=stats[mode],info='',bar=''
 if(mode===2){
 bar='<div class="line setting">思考時間 '+[3,5,8].map(n=>'<button data-sec="'+n+'" class="'+(seconds===n?'on':'')+'">'+n+' 秒</button>').join('')+'</div>'
 if(teaching&&!reveal)timer=setTimeout(()=>{g.left--;render()},1000)
 }
 if(g.explain&&mode===2)info+=explainBox(decision().section)
 else{
 if(f&&(mode!==2||review||g.done))info+='<div class="'+(f.ok?'yes':'no')+(mode===1?' quiz-result':'')+'">'+(f.ok?'✓ 正確':'✕ 選了'+names[f.a])+'　'+label(f.q)+' 對 '+(f.q.col===9?'A':f.q.col+2)+' 建議'+names[f.q.act]+(g.hint?'（不計分）':'')+'</div>'
 if(shown&&(!f||reveal||review||(!mode&&assist&&!g.done)))info+='<div>本手建議　<b>'+label(shown)+' · '+names[shown.act]+'</b></div>'
 if(mode===2&&shown&&(reveal||review||g.done))info+='<div class="memo"><small><b>🧠 口訣</b>　'+tip(shown)+'</small><small><b>為什麼</b>　'+why(shown)+'</small></div>'
 if(teaching&&!reveal)info+=g.tip?'<div class="hintline">💡 '+hintText(q)+'</div>':'<div>想一想，還有 '+g.left+' 秒揭曉・可直接按答案</div>'
 if(g.done&&g.hands.length>1)info+='<small>各手點數　'+g.hands.map(h=>score(h.cards).n).join(' ／ ')+'</small>'
 if(g.result)info+='<div>'+g.result+'</div>'
 }
 main.className=shown||mode===2||g.done?'play compact':'play'
 const feedback=info?'<div class="feedback" aria-live="polite">'+info+'</div>':''
 const miniChart=shown&&!(g.explain&&mode===2)?chart(shown.section,shown):''
 main.innerHTML=bar+playingTable(h,v,reveal)+actionButtons(reveal)+feedback+miniChart+statistics(s)
}
document.addEventListener('click',e=>{
 let b=e.target.closest('button')
 if(!b||b.disabled)return
 let {m,a,tool,sec}=b.dataset
 if(m!=null){mode=+m;g=games[mode];window.scrollTo(0,0)}
 if(a)return choose(a)
 if(sec)g.left=seconds=+sec
 if(tool==='deal')return deal()
 if(tool==='hint')g.hint=true
 if(tool==='assist')assist=!assist
 if(tool==='advance')return advance()
 if(tool==='tip'){g.tip=!g.tip;g.explain=false}
 if(tool==='explain')g.explain=!g.explain
 render()
})
render()
