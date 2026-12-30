const Battle=(()=>{
const R=typeof module==='undefined'?Regions:require('./regions.js')
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function stats(p){return [30+p.up[0]*4,Math.round((1.6+p.up[1]*.1)*10)/10,50+5*p.up[2]]}
function create(level,p,duel=false,boost=0){
 const map=R.board(level),random=R.random(level+67),[start,rate,cap]=stats(p)
 const first=level===18
 const teams=duel?2:map.starts.length
 if(duel){map.starts=[map.starts[0],map.zones.reduce((k,z,i,a)=>distance(z,a[map.starts[0]])>distance(a[k],a[map.starts[0]])?i:k,0)]}
 const diff=Math.min(1,level/200),zones=map.zones
 let g={...map,teams,duel,level,time:0,waiting:true,done:0,flights:[],fx:[],rate,cap,start,boost,random,ai:[],speed:0,drop:0,missile:null,elapsed:0,captured:0,kills:0,orders:0,last:0,color:p.color,unit:p.unit,base:p.base,general:p.general}
 for(let i=0;i<zones.length;i++){
 const a=zones[i],t=1+map.starts.slice(0,teams).indexOf(i)
 Object.assign(a,{i,team:t,n:!t?25:duel?45:t===1?start:first?60:Math.min(94,35+Math.floor(level*.23)+(level%3===0?10:0)),fraction:0,shock:0})
 }
 if(boost===1){const z=zones.filter(a=>!a.team).sort((a,b)=>distance(a,zones[g.starts[0]])-distance(b,zones[g.starts[0]]))[0];z.team=1;z.n=20}
 for(let i=2;i<=teams&&!duel;i++)g.ai.push({team:i,style:(i+level)%4,next:3.6+random()*3.2,delay:5.3-random()*.9-diff*1.7})
 return g
}
function hit(g,x,y){
 let nearest=null,d=Infinity
 for(const a of g.zones){let v=Math.hypot(a.x-x,a.y-y);if(v<d){nearest=a;d=v}}
 if(d<=24)return nearest
 for(const a of g.zones)if(a.paths.some(p=>R.inside(p,x,y)))return a
 return d<42?nearest:null
}
function send(g,from,to,team){
 if(!to||g.done)return false
 let amount=0
 for(const a of new Set(from)){
 if(!a||a.team!==team||a===to||!a.n)continue
 const n=a.n,d=distance(a,to),dx=(to.x-a.x)/d,dy=(to.y-a.y)/d
 const cols=Math.min(6,Math.ceil(Math.sqrt(n*.37)))
 for(let i=0;i<n;i++){
 let row=Math.floor(i/cols),col=i%cols,offset=(col-(Math.min(n-row*cols,cols)-1)*.5)*11
 g.flights.push({team,to,from:a,d,dx,dy,x:a.x,y:a.y,offset,t:-row*11-(col%2)*2})
 }
 amount+=n;a.n=0
 }
 if(amount&&team===1){g.orders++;g.last=g.time}
 if(amount)g.waiting=false
 return !!amount
}
function puff(g,x,y,team,capture=false){if(g.fx.length<130)g.fx.push({x,y,team,capture,age:0})}
function arrive(g,f){
 const a=f.to
 if(a.team===f.team){a.n++;return}
 if(a.n>0){
 a.n--;if(f.team===1&&a.team)g.kills++
 if(a.n%5===0)puff(g,a.x,a.y,f.team)
 }else{
 a.team=f.team;a.n=1;a.fraction=0;a.shock=.46
 if(f.team===1)g.captured++
 puff(g,a.x,a.y,f.team,true)
 }
}
function think(g,bot){
 const own=g.zones.filter(a=>a.team===bot.team&&a.n>=21)
 if(!own.length)return
 const inbound=new Map()
 for(const f of g.flights)if(f.team===bot.team)inbound.set(f.to,(inbound.get(f.to)||0)+1)
 let best=-Infinity,source,target,backup
 for(const a of own)for(const b of g.zones){
 if(a===b||b.team===bot.team||inbound.get(b)>b.n)continue
 let dist=distance(a,b),ally=own.find(z=>z!==a&&z.n>25&&distance(z,b)<290)
 let support=a.n<=b.n+3&&ally&&g.level>23&&g.random()<.48?ally:null
 let lead=a.n+(support?support.n:0)-b.n
 if(lead<3+dist*.013&&a.n<73)continue
 let score=Math.min(lead,38)-dist*(bot.style===0?.21:.145)+g.random()*18+(b.team===0?12:bot.style===1?12:0)
 if(b.team===1&&g.time<14)score-=35
 if(score>best){best=score;source=a;target=b;backup=support}
 }
 if(target)send(g,[source,backup],target,bot.team)
}
function power(g,kind){
 if(g.done||g.waiting||g.duel)return false
 if(kind==='speed'&&g.speed>=1){g.speed=-.31;return true}
 if(kind==='drop'&&g.drop>=1&&!g.missile){
 const own=g.zones.filter(z=>z.team===1).sort((a,b)=>a.n-b.n)
 if(!own.length)return false
 g.drop=0;g.missile={to:own[0],time:0};return true
 }
 return false
}
function tick(g,dt){
 if(g.waiting||g.done)return
 g.time+=dt
 g.speed=Math.min(1,g.speed+dt/29)
 g.drop=Math.min(1,g.drop+dt/28)
 for(const a of g.zones){
 a.shock=Math.max(0,a.shock-dt)
 if(!a.team)continue
 const player=a.team===1,cap=g.duel?80:player?g.cap:Math.min(135,76+g.level*.23+(a.team%3)*7)
 if(a.n>=cap)continue
 let rate=g.duel?2.45:player?g.rate*(g.boost===2?2:1):2+Math.min(g.level*.008,1.35)+(a.team%3)*.125
 a.fraction+=dt*rate
 if(a.fraction>=1){a.n++;a.fraction--}
 }
 if(g.missile){
 const m=g.missile;m.time+=dt
 if(m.time>=2.2){
 let target=m.to.team===1?m.to:g.zones.find(z=>z.team===1)
 if(target){target.n+=50;puff(g,target.x,target.y,1,true)}
 g.missile=null
 }
 }
 for(const bot of g.ai)if(g.time>=bot.next){think(g,bot);bot.next=g.time+bot.delay*(.65+g.random()*.6)}
 // Moving formations stay narrow at their endpoints and spread into lanes en route.
 const grid=new Map()
 for(const f of g.flights){
 f.t+=dt*164*(f.team===1&&!g.duel?(g.speed<0||g.boost===3?1.85:1):1)
 if(f.t<0)continue
 if(f.t>=f.d){arrive(g,f);f.dead=true;continue}
 const side=f.offset*Math.min(1,f.t/37,(f.d-f.t)/37)
 f.x=f.from.x+f.dx*f.t-f.dy*side;f.y=f.from.y+f.dy*f.t+f.dx*side
 if(f.t<13||f.d-f.t<13)continue
 const key=Math.floor(f.x/10)+Math.floor(f.y/10)*64
 const enemy=grid.get(key)
 if(enemy&&!enemy.dead&&enemy.team!==f.team){
 f.dead=enemy.dead=true;grid.delete(key)
 if(f.team===1||enemy.team===1)g.kills++
 puff(g,f.x,f.y,f.team)
 }else grid.set(key,f)
 }
 g.flights=g.flights.filter(a=>!a.dead)
 g.fx=g.fx.filter(f=>(f.age+=dt)<(f.capture?.55:.23))
 const alive=new Set()
 for(const a of g.zones)if(a.team)alive.add(a.team)
 for(const f of g.flights)alive.add(f.team)
 if(!alive.has(1))g.done=-1
 else if(alive.size===1)g.done=1
}
return {create,tick,send,hit,power,stats,distance}
})()
if(typeof module!=='undefined')module.exports=Battle
