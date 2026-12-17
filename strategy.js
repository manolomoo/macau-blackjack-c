// Dealer columns 2 through 10, Ace. D defaults to hit, E to stand.
const tables = [
 {'≤8':'HHHHHHHHHH',9:'HDDDDHHHHH',10:'DDDDDDDDHH',11:'DDDDDDDDDH',12:'HHSSSHHHHH',13:'SSSSSHHHHH',14:'SSSSSHHHHH',15:'SSSSSHHHRH',16:'SSSSSHHRRH','17+':'SSSSSSSSSS'},
 {13:'HHHDDHHHHH',14:'HHHDDHHHHH',15:'HHDDDHHHHH',16:'HHDDDHHHHH',17:'HDDDDHHHHH',18:'SEEEESSHHH','19+':'SSSSSSSSSS'},
 {2:'PPPPPPHHHH',3:'PPPPPPHHHH',4:'HHHPPHHHHH',5:'DDDDDDDDHH',6:'PPPPPHHHHH',7:'PPPPPPHHHH',8:'PPPPPPPPPP',9:'PPPPPSPPSS',10:'SSSSSSSSSS',A:'PPPPPPPPPP'}
]
function score(cards){
 let n=cards.reduce((a,c)=>a+c.v,0), soft=n<=11&&cards.some(c=>c.v===1)
 return {n:n+(soft?10:0),soft}
}
function advice(cards,up,allowed){
 let {n,soft}=score(cards),pair=allowed.includes('P')&&cards[0].v===cards[1].v
 // Two aces still use the pair row when funds or the hand limit prevent a split.
 if(n===12&&soft)pair=true
 let section=pair?2:soft?1:0,key=pair?cards[0].v===1?'A':cards[0].v:soft&&n>=19?'19+':!soft&&n>=17?'17+':n<=8?'≤8':n
 let col=up===1?9:up-2,raw=tables[section][key][col]
 let act=raw==='E'?allowed.includes('D')?'D':'S':allowed.includes(raw)?raw:'H'
 return {section,key:String(key),col,act,raw,n}
}
if(typeof module!=='undefined')module.exports={tables,advice}
