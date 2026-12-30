/* Each outline uses board coordinates. Subdivisions are deterministic for each level. */
const Regions=(()=>{
const ref=typeof module==='undefined'?shapes:require('./maps.js')
const outlines=[
[130,321,156,308,172,323,193,294,215,298,228,278,247,287,267,274,277,309,298,318,303,354,278,343,249,351,258,397,290,417,301,454,344,487,368,488,355,504,419,547,412,570,375,546,360,560,381,584,373,608,354,616,345,646,330,639,343,598,320,571,310,546,281,540,273,520,235,490,215,445,175,411,143,432,156,399,123,382,135,360,117,344],
[86,310,132,312,130,281,174,291,190,303,222,260,273,238,299,265,321,295,390,316,473,331,429,400,448,452,420,469,430,503,396,515,422,554,376,599,323,573,297,610,232,593,170,568,120,532,152,480,166,418,126,370,63,350,28,315],
[80,300,120,257,192,298,232,303,277,321,321,295,356,312,373,339,421,363,488,370,480,417,395,478,416,516,364,577,356,619,313,624,286,651,237,650,210,696,162,658,132,617,85,623,92,554,44,539,32,475,58,420,44,368,85,356],
[208,230,256,257,304,230,315,285,354,297,357,344,407,356,393,387,438,431,417,486,445,526,405,551,415,632,346,655,307,633,295,694,243,690,193,666,183,616,119,630,85,566,103,519,69,485,84,438,70,396,112,355,138,353,153,307,198,312],
[70,617,81,518,49,503,98,472,130,410,97,389,155,360,144,332,184,329,197,269,253,278,313,232,375,213,343,282,360,294,417,235,403,347,332,403,298,444,342,488,296,582,175,596,113,655],
[279,211,378,243,331,302,306,317,388,322,345,358,329,404,379,446,341,468,386,501,384,558,432,574,425,606,364,638,393,669,326,687,262,677,217,702,174,682,220,637,278,611,203,604,229,547,193,509,239,502,273,466,234,414,198,429,207,376,172,341,221,332,198,269,272,259],
[120,238,278,238,302,251,313,282,360,295,389,364,410,419,382,470,420,509,341,577,304,641,269,654,223,609,154,592,114,502,70,477,99,406,54,375,99,349,77,319,105,297,74,249],
[76,320,181,300,214,318,303,285,346,273,341,325,460,348,483,393,458,413,398,431,402,515,435,551,400,590,326,536,302,581,243,629,206,580,172,577,132,540,69,546,38,478,63,397],
[116,217,187,269,209,309,292,338,334,390,408,417,391,475,428,555,408,605,401,656,367,649,371,698,331,718,280,682,296,643,260,603,183,591,165,533,110,501,96,431,136,380,100,331,59,319,86,287,62,256]]
const islands=[[[269,639,304,642,333,630,330,675,342,699,275,670,246,649],[130,498,159,485,171,514,157,575,130,570,116,537]],[],[],[],[[362,404,422,353,439,436,471,475,427,501,367,509,338,465]],[[74,450,102,418,152,420,172,462,151,519,76,551,53,525,89,502,46,486]],[],[],[]]
function random(seed){return ()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}}
function inside(p,x,y){let b=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])b=!b;return b}
function simplify(p,t){
 let [x,y]=p[0], dx=p[p.length-1][0]-x,dy=p[p.length-1][1]-y
 let far=-1, d=t*t
 for (let i=1;i<p.length-1;i++){
 let u=p[i][0]-x,v=p[i][1]-y,a=Math.max(0,Math.min(1,(u*dx+v*dy)/(dx*dx+dy*dy||1))),ds=(u-a*dx)**2+(v-a*dy)**2
 if(ds>d){d=ds;far=i}
 }
 return far<0?[p[0],p[p.length-1]]:[...simplify(p.slice(0,far+1),t).slice(0,-1),...simplify(p.slice(far),t)]
}
function make(kind,n,rng){
 const raw=[outlines[kind],...islands[kind]],axis=i=>raw.flat().filter((v,j)=>j%2===i),left=Math.min(...axis(0)),right=Math.max(...axis(0)),top=Math.min(...axis(1)),bottom=Math.max(...axis(1))
 const scale=Math.min(472/(right-left),684/(bottom-top)),w=172,h=246,mask=new Uint8Array(w*h),coords=[],seeds=[]
 const polygons=raw.map(poly=>poly.map((a,i)=>i%2?(a-(bottom+top)/2)*scale+552:(a-(left+right)/2)*scale+256))
 const bias=rng()*70,noise=(x,y)=>Math.sin(x*.057+bias)*Math.cos(y*.071)*6+Math.sin(y*.19+x*.12)*3+Math.sin(y*.4-x*.31)*1.7
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
 const a=x*3,b=y*3+180
 if(polygons.some(poly=>inside(poly,a+noise(a,b),b+noise(b,a)))){mask[x+y*w]=1;coords.push(x+y*w)}
 }
 const good=coords.filter(i=>mask[i+6]&&mask[i-6]&&mask[i+w*6]&&mask[i-w*6]&&mask[i+4+w*4]&&mask[i-4-w*4]&&mask[i+4-w*4]&&mask[i-4+w*4])
 for(let i=0;i<n;i++){
 let best=-1,p
 for(let k=0;k<170;k++){
 let a=good[rng()*good.length|0],x=a%w,y=a/w|0,d=1e6
 for(let [sx,sy] of seeds)d=Math.min(d,(x-sx)**2+(y-sy)**2)
 if(d>best){best=d;p=[x,y]}
 }
 seeds.push(p)
 }
 for(let it=0;it<4;it++){
 let sums=seeds.map(()=>[0,0,0])
 for(let a of coords){
 let x=a%w,y=a/w|0,xx=x+noise(x*3,y*3)/3,yy=y+noise(y*3,x*3)/3,min=Infinity,k
 for(let j=0;j<n;j++){let v=seeds[j],d=(xx-v[0])**2+(yy-v[1])**2;if(d<min){min=d;k=j}}
 mask[a]=k+1;let z=sums[k];z[0]+=x;z[1]+=y;z[2]++
 }
 if(it===3)break
 const mins=seeds.map(()=>Infinity)
 for(let a of good){
 let k=mask[a]-1,c=sums[k],x=a%w,y=a/w|0,d=(x-c[0]/c[2])**2+(y-c[1]/c[2])**2
 if(d<mins[k]){mins[k]=d;seeds[k]=[x,y]}
 }
 }
 const edges=seeds.map(()=>new Map())
 for(let a of coords){
 let e=edges[mask[a]-1],add=(u,v)=>{if(!e.has(u))e.set(u,[]);e.get(u).push(v)}
 if(mask[a-w]!==mask[a])add(a,a+1)
 if(mask[a+1]!==mask[a])add(a+1,a+w+1)
 if(mask[a+w]!==mask[a])add(a+w+1,a+w)
 if(mask[a-1]!==mask[a])add(a+w,a)
 }
 return edges.map((e,k)=>{
 let paths=[]
 while(e.size){
 let p=e.keys().next().value,pts=[]
 while(e.has(p)){pts.push([p%w*3,(p/w|0)*3+180]);let next=e.get(p).pop();if(!e.get(p).length)e.delete(p);p=next}
 if(pts.length>9)paths.push(simplify([...pts,pts[0]],2.25).slice(0,-1).flat())
 }
 let [x,y]=seeds[k];return {x:x*3+1,y:y*3+181,paths}
 })
}
function board(level){
 const k=(level+2)%10,r=random(level*419)
 const fixed=k===0?ref.b:k===2?ref.u:null
 const zones=fixed?fixed.map(([x,y,...path])=>({x,y,paths:[path]})):make(k===1?0:k-2,level===19?17:10+(level*7%10)+Math.min(4,level/60|0),r)
 let starts=[]
 if(level===18)starts=[13,7,11,3,2]
 else{
 const count=level<=2?2:level<8?3:level===19?4:Math.min(8,3+level%3+Math.floor(level/80))
 let first=level===19?zones.reduce((k,z,i)=>z.y>zones[k].y&&z.x>246&&z.y<757?i:k,0):Math.floor(r()*zones.length)
 if(fixed)first=Math.floor(level/10)*7%zones.length;starts=[first]
 while(starts.length<count){
 let score=-1,choice; if(fixed&&starts.length===1){starts.push((first+5+Math.floor(level/10/zones.length))%zones.length);continue}
 zones.forEach((v,i)=>{const d=Math.min(...starts.map(a=>Math.hypot(v.x-zones[a].x,v.y-zones[a].y)))*(.84+r()*.16);if(d>score){score=d;choice=i}})
 starts.push(choice)
 }
 }
 return {zones,starts,context:k===0?ref.context:[],kind:k}
}
return {board,random,inside}
})()
if(typeof module!=='undefined')module.exports=Regions
