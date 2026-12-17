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
 g=games[mode]={deck:shoe(),index:0,hands:[],left:seconds}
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
 render()
}
function cards(c){
 return '<div class="cards" style="--count:'+c.length+'">'+c.map(x=>'<div class="card '+('♥♦'.includes(x.s)?'red':'')+'"><b>'+x.r+'<small>'+x.s+'</small></b><em>'+x.s+'</em><b>'+x.r+'<small>'+x.s+'</small></b></div>').join('')+'</div>'
}
const label=q=>sections[q.section]+' '+(q.section===2?q.key+'、'+q.key:q.n)
function tip(q){
 if(q.raw==='P'&&q.act==='H')return '這手無法再分牌，雙Ａ改為要牌。'
 if(q.raw!==q.act&&q.raw!=='E'||q.raw==='E'&&q.act==='S')return '這手不能'+(q.raw==='R'?'投降':'加倍')+'，改為'+names[q.act]+'。'
 if(q.section===2)return ({A:'雙Ａ必分，兩手各補一張。',8:'雙八必分，拆開弱勢的十六點。',9:'雙九遇七、十、Ａ停，其餘分。',10:'二十點夠強，雙十不拆。',5:'雙五當十，遇二至九加倍。',4:'雙四只遇五、六才分。',6:'雙六遇二至六分。'}[q.key]||'雙二、三、七，遇二至七分。')
 if(q.section===1)return q.n>=19?'軟十九以上，一律停牌。':q.n===18?'軟十八遇三至六加倍，九以上要牌，其餘停。':q.n<=14?'軟十三、十四，對五或六加倍，其餘要。':q.n<=16?'軟十五、十六，對四至六加倍，其餘要。':'軟十七，對三至六加倍，其餘要。'
 return q.act==='R'?'十五對十、十六對九或十，投降。':q.n<=8?'八點以下，放心要牌。':q.n<=11?'九對三至六、十對二至九、十一對二至十加倍。':q.n===12?'十二只對四至六停牌。':q.n>=17?'硬十七以上，一律停牌。':'十三至十六，不能投降時，對二至六停，其餘要。'
}
const short={H:'要',S:'停',D:'倍',E:'倍',P:'分',R:'降'}
// The compact view keeps the chosen row and two neighbouring rows.
function chart(s,q){
 const rows=Object.keys(tables[s])
 if(!s)rows.unshift(rows.splice(rows.indexOf('≤8'),1)[0])
 let list=rows
 if(q){let i=Math.min(rows.length-3,Math.max(0,rows.indexOf(q.key)-1));list=rows.slice(i,i+3)}
 return '<div class="chart"><div class="line"><b>'+sections[s]+'</b><span>莊家明牌 →</span></div><table><thead><tr><th>你的牌 ↓</th>'+[2,3,4,5,6,7,8,9,10,'A'].map((x,i)=>'<th class="'+(q?.col===i?'lit':'')+'">'+x+'</th>').join('')+'</tr></thead><tbody>'+list.map(k=>'<tr><th class="'+(q?.key===k?'lit':'')+'">'+(s===2?k+'·'+k:k)+'</th>'+[...tables[s][k]].map((a,i)=>{
 let current=q?.key===k&&q.col===i
 if(current)a=q.act
 return '<td class="'+a+(current?' active':'')+'">'+short[a]+'</td>'
 }).join('')+'</tr>').join('')+'</tbody></table></div>'
}
function guide(){
 return '<article><h2>基本策略表</h2><div class="legend">'+Object.entries(names).map(([a,n])=>'<b class="'+a+'">'+n+'</b>').join('')+'</div><p>先看對子，再看軟牌或硬牌。十、Ｊ、Ｑ、Ｋ 都算十點。不能加倍時改要牌，軟十八改停牌。不能投降時改要牌。</p>'+sections.map((_,i)=>chart(i)).join('')+'<h2>怎麼背</h2><p>先背兩端。硬八以下要，十七以上停。中間看莊家，十二對四至六停，十三到十六對二至六停。</p><p>再記例外。硬十五對十、硬十六對九或十可投降。雙八和雙Ａ永遠分，雙五和雙十不拆。</p><p>軟十八最特別。對三至六加倍，對二、七、八停，對九、十、Ａ要。</p></article>'
}
function rules(){
 return '<article><h2>軟牌與硬牌</h2><p>Ａ 可以算一點或十一點。有一張Ａ算十一點而不爆牌，就是軟牌。例如Ａ、六是軟十七，再拿一張十，Ａ改算一點，變成硬十七。</p><h2>澳門牌桌規則</h2><p>使用六至八副牌，本練習每局重洗六副。莊家軟十七停牌。起手兩張湊成二十一點為天生黑傑克，賠率 3：2。分牌後的二十一點按一般點數結算。</p><p>每局下注十枚。起手任意兩張可加倍，追加同額後只補一張。相同點數可分牌，最多四手，分後可加倍。分Ａ每手只補一張。</p><p>莊家不預發暗牌。莊家有黑傑克時只輸原注，雙方都是黑傑克則平手。明牌為Ａ不能投降，其餘可在首次決策時晚投降，通常輸半注，莊家黑傑克則輸原注。</p><h2>牌桌手勢</h2>'+['用手指輕敲桌面','手掌朝下左右揮動','在注碼旁加放籌碼並伸出一根手指','在注碼旁加放籌碼並比 V 字','說「投降」並在注碼後方畫一條線','永遠不要買保險'].map((t,i)=>'<div class="signal s'+i+'"><div><span>'+['👇','🫳','☝️','✌️','👆','🚫'][i]+'</span>'+(i>=2&&i<=4?'<i></i>':'')+'</div><section><b>'+[...Object.values(names),'保險'][i]+'</b><br>'+t+'</section></div>').join('')+'</article>'
}
function tableFooter(h,reveal){
 return (!mode?'<span><span class="coin"></span> 下注 '+h.bet+'</span><button data-tool="assist" aria-pressed="'+assist+'">輔助策略 <i class="switch"></i></button>':mode===1?'<span>第 '+question+' 題</span><button data-tool="hint" '+(g.done||g.hint?'disabled':'')+'>💡 提示</button>':'<span>教學模式</span><span>'+(reveal?'請選擇動作':g.done?'本局結束':g.left+' 秒')+'</span>')
}
function playingTable(h,v,reveal){
 return '<div class="felt"><div class="seat">莊家'+(g.dealer.length>1?' <b>'+score(g.dealer).n+'</b>':'')+'</div>'+cards(g.dealer)+'<div class="divider">◆</div><div class="seat">你的牌 '+(g.hands.length>1?'第 '+(g.index+1)+'／'+g.hands.length+' 手 ':'')+'<b>'+(v.soft?'軟 ':'')+v.n+(v.n>21?' 爆牌':' 點')+'</b></div>'+cards(h.cards)+'<div class="line foot">'+tableFooter(h,reveal)+'</div></div>'
}
function actionButtons(reveal){
 return (g.done?'<button class="next" data-tool="deal">'+(!mode&&bank<10?'重設籌碼':mode===1?'下一題':'下一局')+'　→</button>':'<div class="actions">'+Object.entries(names).map(([a,n],i)=>'<button class="'+a+'" data-a="'+a+'" '+(!allowed().includes(a)||mode===2&&!reveal?'disabled':'')+'>'+(a==='D'?'<strong>×2</strong>':icon(i+5))+n+'</button>').join('')+'</div>')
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
 // A live lesson only shows the current decision once its timer expires.
 const teaching=mode===2&&!g.done, reveal=teaching&&g.left===0
 const f=teaching?null:g.feedback
 let shown=(reveal||(!mode&&assist&&!g.done)||g.hint)?q:f?.q
 let s=stats[mode],info='',bar=''
 if(mode===2){
 bar='<div class="line setting">思考時間 '+[3,5,8].map(n=>'<button data-sec="'+n+'" class="'+(seconds===n?'on':'')+'">'+n+' 秒</button>').join('')+'</div>'
 if(teaching&&!reveal)timer=setTimeout(()=>{g.left--;render()},1000)
 }
 if(f)info='<div class="'+(f.ok?'yes':'no')+(mode===1?' quiz-result':'')+'">'+(f.ok?'✓ 正確':'✕ 選了'+names[f.a])+'　'+label(f.q)+' 對 '+(f.q.col===9?'A':f.q.col+2)+' 建議'+names[f.q.act]+(g.hint?'（不計分）':'')+'</div>'
 if(shown&&(!f||reveal||(!mode&&assist&&!g.done)))info+='<div>本手建議　<b>'+label(shown)+' · '+names[shown.act]+'</b></div>'
 if(reveal)info+='<small>口訣　'+tip(q)+'</small>'
 if(teaching&&!reveal)info+='<div>想一想，還有 '+g.left+' 秒揭曉</div>'
 if(g.done&&g.hands.length>1)info+='<small>各手點數　'+g.hands.map(h=>score(h.cards).n).join(' ／ ')+'</small>'
 if(g.result)info+='<div>'+g.result+'</div>'
 main.className=shown||mode===2||g.done?'play compact':'play'
 const feedback=info?'<div class="feedback" aria-live="polite">'+info+'</div>':''
 const miniChart=shown?chart(shown.section,shown):''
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
 render()
})
render()
