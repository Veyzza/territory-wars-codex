const Draw=(()=>{
const palette=['#979797','#f32d10','#cf45ad','#fca524','#ac9b1d','#47ca56','#4a85ee','#8942cb','#0bbabc']
const dark=['#fff','#72110c','#542261','#7a4806','#253100','#145c20','#1b3484','#341161','#004f58']
const colors=['#f32d10','#477fff','#00bb74','#fb9724','#ce4bd1','#a09a12','#683af6','#008e9c']
let ctx,icons,scale,game,paths,offset=83,cache,boardCtx
const two=Math.PI*2
const symbol=[
'M-19 -16 Q-12 -7 -4 -6 L-2 -13 L5 -12 L4 -10 L9 -11 L5 -6 Q13 -8 19 -16 L14 5 L11 8 L12 1 L9 3 L8 11 L5 13 L5 5 L3 6 L3 15 L0 18 L-3 15 L-3 6 L-5 5 L-5 13 L-8 11 L-9 3 L-12 1 L-11 8 L-14 5Z',
'M-19 -12 L-12 -18 L-5 -14 L0 -18 L6 -15 L13 -18 L19 -11 L15 -13 L18 -5 L14 5 L9 3 L11 9 L5 15 L0 18 L-6 14 L-11 8 L-9 3 L-14 6 L-18 -6 L-14 -12Z M-11 -7 L-3 -3 L-6 0 L-10 -2Z M11 -7 L3 -3 L6 0 L10 -2Z M-4 4 L0 8 L4 4Z',
'M0 -18 A18 18 0 0 1 .01 -18 Z',
'M-21 -5 L-14 -16 L-7 -10 Q0 -17 7 -10 L14 -16 L21 -5 L0 15Z M0 -7 A5 5 0 1 0 .1 -7Z',
'M-17 12 L-15 -13 L-6 -9 L0 -17 L6 -9 L15 -13 L17 12 L8 6 L0 16 L-8 6 Z M0 -7 L-5 1 L5 1 Z',
'M0 -19 L17 -10 L14 8 L0 18 L-14 8 L-17 -10Z M0 -9 L-7 5 L7 5Z',
'M-16 -10 L-9 -16 L0 -9 L9 -16 L16 -10 L12 3 L15 10 L7 10 L0 17 L-7 10 L-15 10 L-12 3Z M-9 -4 L-3 1 L-8 2Z M9 -4 L3 1 L8 2Z'
].map(p=>new Path2D(p))
const wing=new Path2D('M-6 4 Q-6 -6 0 -6 Q4 -6 5 -2 Q0 -4 -1 0 Q0 4 5 3 Q0 9 -6 4')
const arrowhead=new Path2D('M-5 5 L0 -6 L5 5 L0 3Z')
const plane=new Path2D('M0 -53 Q7 -51 7 -38 L8 -17 L44 10 L44 17 L7 8 L6 32 L20 45 L19 50 L0 46 L-19 50 L-20 45 L-6 32 L-7 8 L-44 17 L-44 10 L-8 -17 L-7 -38Q-7 -51 0 -53')
function path(p){
 const out=new Path2D(),n=p.length
 out.moveTo((p[0]+p[n-2])/2,(p[1]+p[n-1])/2)
 for(let i=0;i<n;i+=2){
 let u=p[i],v=p[i+1],x=p[(i+2)%n],y=p[(i+3)%n],a=Math.min(.48,2/(Math.hypot(u-x,v-y)||1))
 out.quadraticCurveTo(u,v,u+(x-u)*a,v+(y-v)*a)
 out.lineTo((u+x)/2,(v+y)/2)
 }
 out.closePath();return out
}
function color(t){return t===1?colors[game.color]:palette[t]}
function ink(t){return t===1&&game.color?['','#193777','#005134','#874000','#611170','#504610','#290569','#004248'][game.color]:dark[t]}
function disc(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,two);ctx.fillStyle=fill;ctx.fill()}
function text(s,x,y,size,fill='#161313',border='',width=3){
 ctx.lineJoin='round';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.font='700 '+size+'px Game,Arial,sans-serif'
 if(border){ctx.lineWidth=width;ctx.strokeStyle=border;ctx.strokeText(s,x,y)}
 ctx.lineWidth=.65;ctx.strokeStyle=ctx.fillStyle=fill;ctx.strokeText(s,x,y);ctx.fillText(s,x,y)
}
function sprite(key,x,y,w,h=w){ctx.drawImage(icons,...atlas[key],x-w/2,y-h/2,w,h)}
function emblem(x,y,t,k,unit=false){
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);ctx.fillStyle=ink(t)
 if(unit){
 let type=t===1?game.unit:t===4?0:t===5?2:t===2?2:1
 if(type===0)ctx.fill(wing)
 else if(type===1)ctx.fill(arrowhead)
 else if(type===2)disc(0,0,5,ink(t))
 else {ctx.scale(.32,.32);ctx.fill(symbol[type-3],'evenodd')}
 }else{
 let id=t===1?game.base:([0,0,1,2,3,0,5,6,4][t])
 if(id===2)disc(0,0,18,ink(t))
 else ctx.fill(symbol[id],'evenodd')
 if(t===1||t===5)text('II',13,14,9,'white','#3e2e26',2.3)
 }
 ctx.restore()
}
function mount(canvas,g,sheet){
 icons=sheet;game=g;scale=Math.min(3,Math.max(1.5,devicePixelRatio*canvas.getBoundingClientRect().width/512))
 canvas.width=Math.round(512*scale);canvas.height=Math.round(872*scale)
 boardCtx=canvas.getContext('2d');ctx=boardCtx
 ctx.setTransform(scale,0,0,scale,0,-offset*scale)
 paths=game.zones.map(a=>a.paths.map(path))
 cache=document.createElement('canvas');cache.width=canvas.width;cache.height=canvas.height
 ctx=cache.getContext('2d');ctx.setTransform(scale,0,0,scale,0,-offset*scale)
 ctx.fillStyle='#dfdfdf';ctx.fillRect(0,offset,512,872)
 ctx.fillStyle='#e5c7c7';for(const p of game.context)ctx.fill(path(p))
 ctx=boardCtx
}
function troopBar(){
 let count=Array(9).fill(0)
 for(let z of game.zones)count[z.team]++
 let x=126
 ctx.save();ctx.beginPath();ctx.roundRect(123,126,266,23,12);ctx.fillStyle='white';ctx.fill()
 ctx.beginPath();ctx.roundRect(126,128.5,260,18,9);ctx.clip()
 for(let n=1;n<=9;n++){
 let t=n%9;if(!count[t])continue
 let w=260*count[t]/game.zones.length
 ctx.fillStyle=color(t);ctx.fillRect(x,128,w,20);x+=w
 if(x<385){ctx.fillStyle='white';ctx.fillRect(x-1,128,2,20)}
 }
 ctx.restore()
}
function arrow(a,b,team){
 const d=Battle.distance(a,b)
 if(d<22)return
 ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x))
 ctx.beginPath();ctx.moveTo(5,-9);ctx.lineTo(d-29,-9);ctx.lineTo(d-29,-20);ctx.lineTo(d,0);ctx.lineTo(d-29,20);ctx.lineTo(d-29,9);ctx.lineTo(5,9);ctx.closePath()
 ctx.fillStyle=team===1?'#4522c276':'#bc167c80';ctx.fill();ctx.restore()
}
function ability(x,y,r,ratio,drop,now){
 const ready=ratio>=1,hot=ratio<0,f=hot?1+ratio/.31:ratio
 ctx.save()
 if(drop&&ready){
 let a=now%1.6/1.6;ctx.strokeStyle='rgba(255,176,32,'+(.55*(1-a))+')';ctx.lineWidth=3
 ctx.beginPath();ctx.arc(x,y,50+a*64,0,two);ctx.stroke()
 for(let j=0;j<12;j++){let v=j*2.39,l=50+27*Math.sin(now*1.6+v)**2;disc(x+Math.cos(v)*l,y+Math.sin(v)*l,j%2?2.3:3,j%3?'#ffc341':'#fff1c8')}
 text('GO!',x,y-r-15+Math.sin(now*5)*3,27,'#ff912a','#5a2a19',4)
 }
 ctx.fillStyle=drop?'#fff':'#d861b7';ctx.fillRect(x,y-r,512-x,r*2)
 disc(x,y,r+1,'#68696b')
 ctx.beginPath();ctx.arc(x,y,r-4,-Math.PI/2,-Math.PI/2+two*f)
 ctx.strokeStyle=hot?'#60e97e':'#ffb321';ctx.lineWidth=r*.16;ctx.stroke()
 disc(x,y,r*.817,'#24365f');disc(x,y,r*.785,ready||hot?(drop?'#fc284a':'#2854d4'):'#465785')
 disc(x,y,r*.676,ready&&drop?'#a50f33':'#27385c');disc(x,y,r*.648,ready||hot?(drop?'#eb2a46':'#315ed2'):'#485783')
 if(drop)sprite(ready?'go':'para',x,y,ready?64:46,ready?64:50)
 else {ctx.save();if(ready||hot)ctx.filter='brightness(1.8)';sprite('runner',x,y,30);ctx.restore()}
 ctx.restore()
}
function render(drags,now){
 ctx=boardCtx
 ctx.drawImage(cache,0,offset,512,872)
 ctx.lineJoin='round'
 for(let a of game.zones){
 for(let p of paths[a.i]){
 ctx.fillStyle=color(a.team);ctx.fill(p)
 if(a.team){ctx.fillStyle='rgba(255,255,255,'+Math.max(0,.52*(1-a.n/(a.team===1?game.cap:83)))+')';ctx.fill(p)}
 if(game.kind!==0&&game.kind!==2){ctx.strokeStyle='#dfdfdf';ctx.lineWidth=3;ctx.stroke(p)}
 if(a.shock){ctx.strokeStyle='rgba(255,255,255,'+Math.min(1,a.shock*3)+')';ctx.lineWidth=6*a.shock;ctx.stroke(p)}
 }
 }
 const size=game.kind===2?.76:game.zones.length>18?.84:1
 for(let a of game.zones){
 let k=size*(1+a.shock*.6)
 if(!a.team)disc(a.x,a.y,19*k,'#fcfcfc')
 else emblem(a.x,a.y,a.team,k)
 text(a.n,a.x,a.y+29*size,16*size,'#0e0a09','#ffffff30',1.2)
 }
 for(let f of game.flights)if(f.t>=0){
 ctx.save();ctx.translate(f.x,f.y);ctx.rotate(Math.atan2(f.dy,f.dx)+Math.PI/2)
 emblem(0,0,f.team,.95*size,true);ctx.restore()
 }
 for(let f of game.fx){
 const a=1-f.age/(f.capture?.55:.23);ctx.globalAlpha=a
 if(f.capture){ctx.beginPath();ctx.arc(f.x,f.y,20+55*(1-a),0,two);ctx.strokeStyle='white';ctx.lineWidth=4*a;ctx.stroke()}
 for(let j=0;j<(f.capture?16:4);j++){let l=(1-a)*(f.capture?68:22);disc(f.x+Math.cos(j*2.39)*l,f.y+Math.sin(j*2.39)*l,3*a,j%2?'white':color(f.team))}
 ctx.globalAlpha=1
 }
 for(let d of drags){
 for(let a of d.from)disc(a.x,a.y,31,'#7744d353')
 for(let a of d.from)arrow(a,d,d.team)
 }
 troopBar()
 ctx.strokeStyle='#626263';ctx.lineWidth=8;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(66,124);ctx.lineTo(50,137);ctx.lineTo(66,150);ctx.stroke();ctx.lineCap='butt'
 if(!game.duel){ability(467,158,31,game.speed,false,now);ability(451,853,48,game.drop,true,now)}
 if(game.waiting){
 const a=game.zones[game.starts[0]],b=game.zones.filter(z=>!z.team).sort((u,v)=>Battle.distance(u,a)-Battle.distance(v,a))[0]
 const t=now%2.1/2.1,u=Math.min(1,t*1.5)
 ctx.globalAlpha=Math.min(1,(1-t)*5,t*10)
 let x=a.x+(b.x-a.x)*u,y=a.y+(b.y-a.y)*u
 disc(a.x,a.y,32,'#7c48e058');arrow(a,{x,y},1)
 ctx.save();ctx.translate(x-3,y-3);ctx.rotate(-.53)
 let hand=new Path2D('M0 25V5Q1 -4 9 2L10 17 Q14 11 19 17 Q26 14 29 20 Q38 19 38 29L36 45 Q34 55 18 55 Q3 54 1 43 L-11 30 Q-12 22 -6 23Z')
 ctx.fillStyle='white';ctx.fill(hand);ctx.strokeStyle='#2e2929';ctx.lineWidth=2;ctx.stroke(hand);ctx.restore();ctx.globalAlpha=1
 }
 if(game.missile){
 const {to,time}=game.missile
 if(time<1.6){
 ctx.save();ctx.translate(to.x+(time-.8)*390,to.y-(time-.8)*270);ctx.rotate(.95)
 ctx.fillStyle=color(1);ctx.fill(plane);ctx.lineWidth=2;ctx.strokeStyle=ink(1);ctx.stroke(plane);ctx.restore()
 }
 if(time>.8)sprite('go',to.x,to.y-(2.2-time)*84,45)
 sprite('captain',456,850,98,117)
 ctx.fillStyle='white';ctx.strokeStyle='#58688b';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(208,776,191,40,9);ctx.fill();ctx.stroke();text('Подкрепление!',304,796,18,'#52608b')
 }
}
function mini(canvas,board){
 ctx=canvas.getContext('2d');ctx.setTransform(.96,0,0,.96,10,-174)
 for(let z of board.zones){
 let idx=board.starts.indexOf(z.i)
 for(let p of z.paths){let line=path(p);ctx.fillStyle=idx<0?'#858585':palette[idx+1];ctx.fill(line);ctx.strokeStyle='#c7c7c7';ctx.lineWidth=2;ctx.stroke(line)}
 if(idx>=0)disc(z.x,z.y,10,dark[idx+1])
 }
 ctx=boardCtx
}
return {mount,render,colors,mini}
})()
