'use strict'
const $=s=>document.querySelector(s)
const stage=$('#stage'),page=$('#page'),hud=$('#hud'),layer=$('#layer'),canvas=$('#field'),notice=$('#notice')
const sheet=new Image();sheet.src="atlas.png"
const KEY='tw-map-offline-3'
const def={level:18,max:18,finished:[],up:[0,8,5],coins:6400,gems:30,supply:953,cards:0,stars:0,color:0,base:0,unit:0,general:0,spins:0,logged:0,last:Date.now(),sound:true,acquired:[],missions:[0,0,0],claims:[],bonus:0,won:0,seen:false}
let saveData
try{saveData=JSON.parse(localStorage.getItem(KEY))}catch{}
const p={...def,...saveData}
const nowDay=()=>new Date().toLocaleDateString('sv-SE')
const idle=Math.min(8,Math.floor(Math.max(0,Date.now()-p.last)/3600000))
let idleHours=idle,screenId=2,game=null,lastTime=0,stopped=false,selection=null,sub=0,current=0,toastId,audioCtx,pick=null,finishedAt=0,showBuffs=false,buffUntil=0,auto=false
const touches=new Map()
function save(){
 p.last=Date.now()
 try{localStorage.setItem(KEY,JSON.stringify(p))}catch{}
}
function resize(){const zoom=Math.min(document.body.clientWidth/512,document.body.clientHeight/872);stage.style.setProperty('--zoom',zoom);stage.style.setProperty('--space',Math.min(114,Math.max(0,document.body.clientHeight/zoom/2-436))+'px')}
resize();addEventListener('resize',resize)
function art(name,s=1,style=''){
 const [x,y,w,h]=atlas[name]
 return `<i class="art" style="width:${w*s}px;height:${h*s}px;background-size:${1024*s}px auto;background-position:${-x*s}px ${-y*s}px;${style}"></i>`
}
const pos=(x,y,w,h)=>`left:${x}px;top:${y}px;${w?'width:'+w+'px;':''}${h?'height:'+h+'px;':''}`
const put=(x,y,content,cl='',w,h)=>`<div class="place ${cl}" style="${pos(x,y,w,h)}">${content}</div>`
const btn=(a,t,c='',style='',label='')=>`<button data-a="${a}" class="${c}" style="${style}" ${label?'aria-label="'+label+'"':''}>${t}</button>`
const at=(x,y,a,t,c='',w,h,label)=>btn(a,t,'place '+c,pos(x,y,w,h),label)
const cta=(a,t,c='')=>btn(a,t,'cta '+c)
const row=(s)=>`<div class="row">${s}</div>`
const card=(icon,num)=>`<div class="card">${art(icon,1.18)}<strong>${num}</strong></div>`
const fmt=n=>n.toLocaleString('ru-RU')
function toast(s){notice.innerHTML=s;notice.classList.add('show');clearTimeout(toastId);toastId=setTimeout(()=>notice.classList.remove('show'),1900)}
function tone(hz=560,duration=.08){
 if(!p.sound)return
 try{
 if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)()
 if(audioCtx.state==='suspended')audioCtx.resume()
 const a=audioCtx,gain=a.createGain(),o=a.createOscillator(),t=a.currentTime
 o.type='sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.63,t+duration)
 gain.gain.setValueAtTime(.043,t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(gain);gain.connect(a.destination);o.start();o.stop(t+duration+.01)
 }catch{}
}
function modal(title,body,close=true){
 layer.hidden=false
 layer.innerHTML=`<div class="dialog" role="dialog" aria-label="${title}"><h2 class="banner">${title}</h2>${body}${close?btn('close','×','close','','Закрыть'):''}</div>`
}
function hide(){layer.hidden=true;layer.innerHTML='';stopped=false;lastTime=performance.now()}
const titles=['МАГАЗИН','ОТРЯД','БОЙ','УЛУЧШЕНИЯ','АЛЬБОМ']
const actions=['shop','squad','swords','upgrades','album']
function bar(supply=false){
 let list=[['card',p.cards,'pass'],['gem',p.gems,'tab:0'],supply?['supply',p.supply,'tab:0']:['coin',p.coins,'tab:0']]
 return `<div class="counters">${btn('settings',art('gear'),'gear','','Настройки')}${list.map(([name,num,a])=>btn(a,`<i>${art(name,name==='card'?.72:.94)}</i><span>${fmt(num)}</span>`)).join('')}</div>`
}
function nav(){
 return `<div class="nav">${actions.map((k,i)=>{
 let sel=screenId===i,alert=!sel&&((i===0&&p.logged!==nowDay())||(i===3&&p.coins>=Math.min(...p.up.map((_,j)=>cost(j))))||(i===4&&p.cards>0))
 return btn('tab:'+i,art(k)+(sel?titles[i]:''),(sel?'selected ':'')+(i===3?'up ':k+' ')+(alert?'alert':''),'',titles[i])
 }).join('')}</div>`
}
function home(){
 let n=p.level,hard=n%3===0,route=Math.max(1,hard?n-3:n-(n-1)%3),last=Math.min(300,hard?n:route+2)
 const side=(x,y,name,a,label,gray=false)=>at(x,y,a,art(name)+'<span class="tiny '+(gray?'dark':'')+'">'+label+'</span>','',90)
 const progress=Math.min(60,p.stars)
 let html=bar()+at(173,117,'pass',art('ticket',1,pos(-24,-16))+'<div class="title">БОЕВОЙ ПРОПУСК</div>'+art('star',1,pos(5,23))+'<div class="track">'+progress+'/60</div>', 'pass '+(p.stars>=60?'alert':''))+
 at(98,185,'levels',n===18?art('europe',1.015):'<canvas id="preview" width="512" height="720" style="height:366px;width:263px"></canvas>','',316,354,'Выбор уровня')+
 side(20,227,'lady','tab:1','ГЕНЕРАЛ')+side(398,224,'car','rush','НАЧАТЬ')+
 side(398,109,'idle','idle','НАГРАДА')+side(398,332,'wheel','wheel','БЕСПЛАТНО',true)+
 at(0,371,'gift',art('drone'),'float',70,124,'Подарок')+
 side(23,560,'daily','missions','ЕЖЕДНЕВНЫЕ<br>ОПЕРАЦИИ',true)+
 at(401,563,'calendar',art('calendar'),'',86,82,'Календарь наград')+
 at(25,677,'league',art('league'),'',88,86,'Лига')+
 `<div class="route">${Array.from({length:last-route+1},(_,i)=>btn('levels',i+route,'white '+(n===i+route?'current':''))).join('')}</div>`+
 at(143,678,'play','ИГРАТЬ<span>УРОВЕНЬ '+n+'</span>','big '+(hard?'hard':''))+
 at(398,678,'pvp',art('swords',.9)+'PVP','cta blue',90,81)
 return html
}
function menu(n=screenId){
 stage.classList.remove('balkans');game=null;finishedAt=0;hide();screenId=n;touches.clear();selection=null;hud.innerHTML='';canvas.hidden=true;page.hidden=false
 document.body.style.setProperty('--surface',n===2?'#c7c7c7':'#c7cfe7')
 page.innerHTML=[storePage,squad,home,upgrades,album][n]()+nav()
 if($('#preview')){let m=Regions.board(p.level);m.zones.forEach((a,i)=>a.i=i);Draw.mini($('#preview'),m)}
}
function settings(){
 modal('НАСТРОЙКИ',row(cta('sound',p.sound?'ЗВУК ВКЛ':'ЗВУК ВЫКЛ','blue')+cta('colors','ЦВЕТ'))+row(cta('help','КАК ИГРАТЬ','blue')+cta('levels','УРОВНИ'))+`<p>Прогресс сохраняется на этом устройстве.</p><p id="offline">${location.protocol==='file:'?'Игра работает без интернета':navigator.serviceWorker?.controller?'Можно играть без интернета':'Игра загружена'}</p>`)
}
function levels(n=p.level){
 let first=Math.floor((n-1)/30)*30+1
 modal('ВЫБОР УРОВНЯ',`<div class="levels">${Array.from({length:30},(_,i)=>`<button class="level ${first+i===p.level?'current':''}" data-a="level:${first+i}" ${first+i>p.max?'disabled':''}>${first+i}</button>`).join('')}</div>`+
 row(btn('levels:'+Math.max(1,first-30),'◀','cta blue','min-width:76px')+`<b>${first} – ${first+29} / 300</b>`+btn('levels:'+Math.min(300,first+30),'▶','cta blue','min-width:76px')))
}
const upgradeNames=['ГАРНИЗОН','ПРОИЗВОДСТВО','ВМЕСТИМОСТЬ']
function cost(i){return Math.floor(80*1.21**(p.up[i]-def.up[i])/5)*5}
function demo(){return '<div class="demo"><div><b></b></div><div><b></b></div></div>'}
function upgrades(){
 const values=Battle.stats(p)
 return `<div class="sheet">${bar()}<div class="topscene">${demo()}${put(0,250,'<b style="color:#338b2c">ВАШИ УЛУЧШЕНИЯ</b>','',512)}
 <div class="stats">${upgradeNames.map((name,i)=>`<div><label>${name}</label><strong>${i===1?String(values[i]).replace('.',',')+'/СЕК':values[i]}</strong></div>`).join('')}</div></div>
 ${at(219,368,'pass',art('card',.85)+'×1','card',63,75)}${at(402,368,'pass',art('gems')+'×5','card',63,75)}
 <div class="loot"><div style="width:${(p.up.reduce((a,b)=>a+b,0)%10)*10}%"></div></div>
 ${put(210,486,art('xp'))}
 <div class="uprow row">${upgradeNames.map((name,i)=>`<div class="card"><b>УРОВЕНЬ ${p.up[i]}</b><span class="flex">${art('up'+(i+1))}</span><b style="color:#48bf43">${['+4','+0,1/СЕК','+5'][i]}</b><b style="color:#5085eb;font-size:13px">${name}</b>${cta('upgrade:'+i,p.up[i]>=def.up[i]+17?'МАКС.':art('coin',.88)+fmt(cost(i)))}</div>`).join('')}</div></div>`
}
const squadNames=[['Полковник<br>Орёл','Ярл Рагнар'],['Коготь','Стрела','Орбита','Крылья'],['Коготь','Прайд','Орбита','Бастион']]
const attributes=['general','unit','base']
function soldier(k,n){
 if(k===0)return art(n?'viking':'captain',n?1.26:.395)
 if(n===0)return art(k===1?'fleet':'base',k===1?.59:.6)
 return `<span style="font:900 62px Arial;color:${Draw.colors[p.color]}">${(k===1?['','➤','●','✦']:['','♛','●','♥'])[n]}</span>`
}
function squad(){
 let key=attributes[sub]
 const stand=(x,y,w,k,img)=>`<button data-a="sub:${k}" class="stand" style="${pos(x,y,w)};${k!==sub?'background:radial-gradient(#159c31 45%,#209b40a8 66%,transparent 73%)':''}">${img}<span>УР ${k===0?3:4}</span></button>`
 return `<div class="sheet">${bar(true)}<div class="topscene" style="height:446px">${demo()}${at(452,85,'colors',art('paint'),'card',60,55,'Цвет отряда')}
 ${stand(5,341,147,1,p.unit?soldier(1,p.unit):art('fleet',.91))}${stand(361,341,147,2,p.base?soldier(2,p.base):art('base'))}${stand(151,382,210,0,p.general?art('viking',2.55):art('captain',.98))}</div>
 <div class="squadtab">${['ГЕНЕРАЛ','ЮНИТ','БАЗА'].map((t,i)=>btn('sub:'+i,t,i===sub?'active':'')).join('')}</div>
 <div class="squadgrid">${squadNames[sub].map((t,i)=>btn('equip:'+i,soldier(sub,i)+t,p[key]===i?'active':'')).join('')}</div>
 ${put(0,735,cta('colors',art('paint',.81)+'ЦВЕТ ОТРЯДА','blue'),'',512)}</div>`
}
function storePage(){
 const pack=(icon,val,pay,i)=>`<div class="card">${art(icon,1.4)}<strong>${val}</strong>${cta('trade:'+i,pay,i%3?'blue':'')}</div>`
 return `<div class="sheet" style="padding-top:calc(72px + var(--space,0px))">${bar()}<h2 class="ribbon">ПОДАРКИ</h2><div class="shopgrid">${pack('chest','Сундук','ЗАБРАТЬ',0)}${pack('card','Карта',art('coin',.8)+'250',1)}${pack('gems','10',art('coin',.8)+'500',2)}</div>
 <h2 class="ribbon">МОНЕТЫ</h2><div class="shopgrid">${pack('coin','100','БЕСПЛАТНО',3)}${pack('coin','600',art('gem',.7)+'10',4)}${pack('coin','1 500',art('gem',.7)+'20',5)}</div>
 <h2 class="ribbon">СНАБЖЕНИЕ</h2><div class="shopgrid">${pack('supply','15','БЕСПЛАТНО',6)}${pack('supply','100',art('gem',.7)+'5',7)}${pack('supply','630',art('gem',.7)+'25',8)}</div></div>`
}
const sets=['Страны','Космос','Мир героев','Животные','Армия','Генералы']
function album(){
 const found=p.acquired.length
 return `<div class="sheet" style="background:#bbc6e5"><div style="background:#53628b;color:white;padding:36px 0 29px"><h1 class="white">АЛЬБОМ</h1><p style="margin:49px auto 15px;font-size:16px">Собери весь альбом и получи</p>${row(card('gems',300)+card('viking','Ярл Рагнар')+card('card',1))}
 <div style="border:2px solid white;margin:20px auto 0;border-radius:20px;overflow:hidden;width:385px;background:linear-gradient(to right,#4684f7 ${found/36*100}%,#8896ba 0);padding:4px">${found} / 36</div></div>
 <div class="shopgrid" style="row-gap:19px;margin:18px 10px">${sets.map((n,i)=>btn('set:'+i,(i<5?art('set'+i,.99):'<div class="flex" style="width:150px;height:150px;border-radius:50%;background:#738bc3;border:7px solid white">'+art('captain',.51)+'</div>')+`<b class="white" style="background:#6178a6;border:2px solid white;border-radius:7px;padding:5px;width:148px;margin-top:-30px;font-size:14px">${n.toUpperCase()}</b><span class="white" style="margin-top:7px">${p.acquired.filter(a=>Math.floor(a/6)===i).length}/6</span>`)).join('')}</div>${at(410,90,'openCard',art('chest'),'','',0,'Открыть карту')}</div>`
}
function buy(currency,price){
 if(p[currency]<price){toast('Недостаточно '+({coins:'монет',gems:'кристаллов',supply:'снабжения',cards:'карт'})[currency]);return false}
 p[currency]-=price
 return true
}
function daily(key,coins,gems=0,supply=0){
 if(p[key]===nowDay()){toast('Сегодня уже получено');return}
 p[key]=nowDay();reward(coins,gems,supply)
}
function reward(coins,gems=0,supply=0,cards=0){
 p.coins+=coins;p.gems+=gems;p.supply+=supply;p.cards+=cards;save();menu()
 modal('ВАША НАГРАДА',row([coins,gems,supply,cards].map((n,i)=>n?card(['coin','gem','supply','card'][i],fmt(n)):'').join(''))+row(cta('close','ЗАБРАТЬ')))
}
function trade(i){
 if(i===0)return daily('logged',200,3,15)
 if(i===3)return daily('money',100)
 if(i===6)return daily('goods',0,0,15)
 if(!buy(i<3?'coins':'gems',[0,250,500,0,10,20,0,5,25][i]))return
 reward(i===4?600:i===5?1500:0,i===2?10:0,i===7?100:i===8?630:0,i===1?1:0)
}
const prizes=[['coin',300],['gem',5],['supply',100],['card',1],['coin',150],['gem',10],['supply',50],['coin',540]]
function wheel(){
 modal('ЕЖЕДНЕВНАЯ РУЛЕТКА',`<div class="wheel">${prizes.map(([k,n],i)=>`<span style="transform:rotate(${22.5+i*45}deg)">${art(k)}${n}</span>`).join('')}</div><div style="position:absolute;top:66px;left:205px;color:#ed3934;font-size:42px;text-shadow:0 2px orange">▼</div>${cta('spin','КРУТИТЬ БЕСПЛАТНО')}`)
}
function spin(){
 if(p.spins===nowDay())return toast('Следующее вращение завтра')
 const n=Math.floor(Math.random()*8),[k,v]=prizes[n]
 p.spins=nowDay();p[({coin:'coins',gem:'gems',card:'cards',supply:'supply'})[k]]+=v;save()
 const w=$('.wheel');w.style.transform='rotate('+(1440-n*45-22.5)+'deg)'
 setTimeout(()=>{if(w.isConnected){menu();modal('ВАША НАГРАДА',row(card(k,v))+row(cta('close','ЗАБРАТЬ')))}},2850)
}
function start(duel=false,boost=0){
 hide();page.hidden=true;page.innerHTML='';hud.innerHTML='';canvas.hidden=false;touches.clear();selection=null;finishedAt=0
 document.body.style.setProperty('--surface','#dfdfdf')
 game=Battle.create(p.level,p,duel,boost);stage.classList.toggle('balkans',game.kind===0);Draw.mount(canvas,game,sheet)
 showBuffs=!duel&&!boost
 buffUntil=performance.now()+3600
 if(showBuffs)hud.innerHTML=`<div class="boost" style="pointer-events:none"><h3 class="white">ВЫБЕРИ УСИЛЕНИЕ</h3>${row(['ДОПОЛНИТЕЛЬНАЯ БАЗА','СКОРОСТЬ ПРОИЗВОДСТВА +100%','СКОРОСТЬ ПЕРЕМЕЩЕНИЯ +100%'].map((t,i)=>btn('buff:'+(i+1),t+art('up'+(i+1))+'<span>'+art('supply',.6)+' 15</span>','card','pointer-events:auto')).join(''))}</div>`
 lastTime=performance.now();Draw.render([],0)
}
function dropBuffs(){if(showBuffs){hud.innerHTML='';showBuffs=false}}
function pause(){
 if(!game||game.done)return
 stopped=true;selection=null;touches.clear();dropBuffs()
 modal('ПАУЗА',row(cta('close','ПРОДОЛЖИТЬ'))+row(cta('restart','ЗАНОВО','blue')+cta('tab:2','В МЕНЮ','blue')))
}
function result(){
 const win=game.done===1,duel=game.duel,n=game.level,fresh=!p.finished.includes(n)
 const money=win?n*10+Math.max(0,110-n*10):40
 if(!duel){
 p.coins+=money;p.missions[0]+=game.captured;p.missions[1]+=game.kills
 if(win){
 p.won++;p.missions[2]++;p.stars+=15
 if(fresh){p.finished.push(n);p.cards++}
 p.level=Math.min(300,n+1);p.max=Math.max(p.max,p.level)
 }
 save()
 }
 const title=duel?(win?'ИГРОК 1 ПОБЕДИЛ':'ИГРОК 2 ПОБЕДИЛ'):win?'РЕГИОН ЗАЧИЩЕН':'ПОРАЖЕНИЕ'
 stage.classList.remove('balkans');game=null;canvas.hidden=true;page.hidden=false;hud.innerHTML=''
 document.body.style.setProperty('--surface','#1e2231')
 page.innerHTML=`<div class="result">${win||duel?art('wins'):art('captain',.85)}<h1 class="white">${title}</h1>
 <article><h2 style="margin:10px auto 18px;font-size:25px">${duel?'PVP':'ВАША НАГРАДА'}</h2>
 ${duel?'':row(card('coin',money)+(fresh&&win?card('card',1):''))}</article>
 <div style="margin-top:42px">${cta(duel?'duel':win?'tab:2':'play',duel?'ЕЩЁ БОЙ':win?'ПРОДОЛЖИТЬ':'ПОВТОРИТЬ')}</div>
 ${win&&!duel?'':btn('tab:2','В МЕНЮ','white','margin-top:32px')}${duel?'':bar()}</div>`
 tone(win?900:190,.22)
}
function point(e){
 const r=canvas.getBoundingClientRect()
 return {x:(e.clientX-r.left)*512/r.width,y:(e.clientY-r.top)*872/r.height+83}
}
function down(e){
 if(!game||game.done||stopped||e.button>0)return
 e.preventDefault();dropBuffs()
 const {x,y}=point(e)
 if(x<101&&y<178){pause();return}
 let kind=x>421&&y<205?'speed':x>386&&y>787?'drop':null
 if(kind&&!game.duel){
 if(Battle.power(game,kind))tone(760,.19)
 else toast(game.waiting?'Сначала отправь отряд':game[kind]<0?'Ускорение действует':'Готово через '+Math.ceil((1-game[kind])*(kind==='speed'?29:28))+' сек.')
 return
 }
 const a=Battle.hit(game,x,y)
 if(!a){selection=null;return}
 const allowed=a.team===1||game.duel&&a.team===2
 if(!allowed&&!selection)return
 const d={x,y,team:selection?selection.team:a.team,from:selection?selection.from:[a],first:a,pressed:{x,y},moved:false,wasSelected:!!selection}
 selection=null
 touches.set(e.pointerId,d);canvas.setPointerCapture(e.pointerId)
}
function move(e){
 let d=touches.get(e.pointerId);if(!d||!game)return
 let pt=point(e),a=Battle.hit(game,pt.x,pt.y)
 if(!d.moved&&Battle.distance(pt,d.pressed)<7)return
 d.moved=true
 if(a&&a.team===d.team&&!d.from.includes(a)&&Battle.distance(pt,a)<45)d.from.push(a)
 d.x=pt.x;d.y=pt.y
}
function up(e){
 let d=touches.get(e.pointerId);if(!d||!game)return
 touches.delete(e.pointerId)
 let {x,y}=point(e),a=Battle.hit(game,x,y)
 if(!d.moved&&!d.wasSelected&&a===d.first){
 selection={...d,x:a.x,y:a.y};return
 }
 if(Battle.send(game,d.from,a,d.team))tone(345,.105)
}
canvas.addEventListener('pointerdown',down)
canvas.addEventListener('pointermove',move)
canvas.addEventListener('pointerup',up)
canvas.addEventListener('pointercancel',e=>touches.delete(e.pointerId))
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(game&&!game.waiting)pause()}})
window.addEventListener('pagehide',save)
window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!layer.hidden)hide();else if(game)pause();else menu(2)}})
function loop(time){
 requestAnimationFrame(loop)
 if(!game||stopped)return
 if(showBuffs&&time>buffUntil)dropBuffs()
 let dt=Math.min(.09,(time-lastTime)/1000);lastTime=time
 const kills=game.captured
 while(dt>0){const s=Math.min(dt,.02);Battle.tick(game,s);dt-=s}
 if(kills!==game.captured)tone(810,.13)
 if(selection&&selection.from.some(a=>a.team!==selection.team))selection=null
 Draw.render([...touches.values(),...(selection?[selection]:[])],time/1000)
 if(game.done){if(!finishedAt)finishedAt=time;if(time-finishedAt>650)result()}
}
function action(a,v){
 switch(a){
 case 'close':hide();break
 case 'tab':menu(v);break
 case 'settings':settings();break
 case 'sound':p.sound=!p.sound;save();settings();break
 case 'help':modal('КАК ИГРАТЬ','<p>Проведи пальцем от своей базы к любой другой. Можно также нажать на свою базу, затем на цель.</p><p>Чтобы атаковать вместе, проведи через несколько своих областей. Отправляется весь гарнизон.</p><p>У нейтральной базы 25 защитников. Нужен хотя бы 26-й боец, чтобы её занять. Захвати все базы соперников.</p><p>Бегун ускоряет войска. Парашют доставляет 50 бойцов на твою самую слабую базу.</p>'+cta('close','ПОНЯТНО'));break
 case 'levels':levels(v||p.level);break
 case 'level':if(v<=p.max){p.level=v;save();menu(2)}break
 case 'play':start();break
 case 'restart':start(game.duel,game.boost);break
 case 'pvp':modal('PVP','<p>Два игрока на одном экране. Игрок 1 управляет своим цветом, игрок 2 — розовым. У обоих по 45 бойцов.</p><p>Проводите каждый от своей базы к цели. На телефоне можно играть одновременно двумя пальцами.</p>'+cta('duel','НАЧАТЬ'));break
 case 'duel':start(true);break
 case 'rush':modal('БЫСТРЫЙ БОЙ',row(art('car',1.6))+'<p>Войска движутся почти вдвое быстрее. Ускорение действует до конца боя.</p>'+cta('quick','НАЧАТЬ'));break
 case 'quick':start(false,3);break
 case 'buff':if(game?.waiting&&buy('supply',15)){save();start(false,v)}break
 case 'upgrade':if(p.up[v]<def.up[v]+17&&buy('coins',cost(v))){p.up[v]++;if(p.up.reduce((a,b)=>a+b,0)%10===0){p.cards++;p.gems+=5;toast('Награда за улучшения • 1 карта и 5 кристаллов')}save();menu()}break
 case 'sub':sub=v;menu(1);break
 case 'equip':if(sub===0&&v===1&&p.acquired.length<36)return toast('Собери весь альбом');p[attributes[sub]]=v;save();menu(1);break
 case 'colors':modal('ЦВЕТ ОТРЯДА',row(Draw.colors.map((c,i)=>btn('color:'+i,i===p.color?'✓':'','swatch','background:'+c,'Цвет '+(i+1))).join('')));break
 case 'color':p.color=v;save();menu();break
 case 'trade':trade(v);break
 case 'wheel':wheel();break
 case 'spin':spin();break
 case 'gift':daily('logged',200,3,15);break
 case 'calendar':modal('ЕЖЕДНЕВНАЯ НАГРАДА',row(card('coin',300)+card('gem',5)+card('supply',30))+row(cta('claimDay','ЗАБРАТЬ')));break
 case 'claimDay':daily('checkIn',300,5,30);break
 case 'idle':modal('НАГРАДА В ПРОСТОЕ','<p>ВРЕМЯ ПРОСТОЯ '+idleHours+' Ч</p><p>За каждый полный час до 8 часов</p>'+row(card('coin',180*idleHours)+card('supply',25*idleHours))+row(cta('takeIdle','ЗАБРАТЬ')));break
 case 'takeIdle':if(idleHours){let n=idleHours;idleHours=0;reward(n*180,0,n*25)}else toast('Пока нет награды');break
 case 'missions':modal('ЕЖЕДНЕВНЫЕ ОПЕРАЦИИ',['Захвати 25 баз','Уничтожь 50 бойцов','Выиграй 3 боя'].map((s,i)=>row(`<div style="width:220px">${s}<br>${Math.min(p.missions[i],[25,50,3][i])} / ${[25,50,3][i]}</div>`+cta('mission:'+i,p.claims.includes(i)?'ГОТОВО':art('star')+' 30','blue'))).join(''));break
 case 'mission':if(!p.claims.includes(v)&&p.missions[v]>=[25,50,3][v]){p.stars+=30;p.claims.push(v);save();menu();toast('+30 звёзд')}else toast(p.claims.includes(v)?'Уже получено':'Задание ещё не выполнено');break
 case 'pass':modal('БОЕВОЙ ПРОПУСК','<p>Собирай звёзды в боях и ежедневных операциях</p>'+row(card('star',p.stars+' / 60')+card('card',p.cards))+row(cta('takePass','ЗАБРАТЬ')));break
 case 'takePass':if(p.stars<60)return toast('Нужно 60 звёзд');p.stars-=60;reward(300,5,0,1);break
 case 'league':modal('ЛИГА',row(art('league',1.45))+'<p>Побед — '+p.won+'<br>Открыто уровней — '+p.max+' / 300</p>'+cta('levels','КАРТА УРОВНЕЙ'));break
 case 'set':modal(sets[v].toUpperCase(),row(Array.from({length:6},(_,i)=>`<div class="card">${p.acquired.includes(v*6+i)?art('star',1.4):'?'}<small>№ ${i+1}</small></div>`).join(''))+row(cta('openCard','ОТКРЫТЬ КАРТУ')));break
 case 'openCard':{
 if(p.acquired.length===36)return toast('Альбом собран')
 if(!buy('cards',1))return
 const list=Array.from({length:36},(_,i)=>i).filter(i=>!p.acquired.includes(i)),id=list[Math.floor(Math.random()*list.length)]
 p.acquired.push(id);if(p.acquired.length===36)p.gems+=300
 save();menu(4);toast('Новая карта • '+sets[Math.floor(id/6)]+' № '+(1+id%6));break
 }
 }
}
stage.addEventListener('click',e=>{
 const target=e.target.closest('button[data-a]')
 if(!target){if(e.target===layer&&!game)hide();return}
 const [key,value]=target.dataset.a.split(':')
 tone();action(key,Number(value))
})
if(p.today!==nowDay()){p.missions=[0,0,0];p.claims=[];p.today=nowDay()}
menu(2)
requestAnimationFrame(loop)
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{})

