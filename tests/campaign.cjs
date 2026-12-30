const R=require('../dist/regions.js'),assert=require('node:assert')
let bad=0,dist=1000,layouts=new Set()
for(let level=1;level<=300;level++){
 const b=R.board(level),z=b.zones
 assert.equal(new Set(b.starts).size,b.starts.length)
 layouts.add(JSON.stringify([b.starts,z.map(({x,y})=>[x,y])]))
 for(let a of z){
 if(!a.paths.some(p=>R.inside(p,a.x,a.y))){bad++;console.log('Outside',level,a.x,a.y)}
 for(let t of z)if(t!==a)dist=Math.min(dist,Math.hypot(a.x-t.x,a.y-t.y))
 }
}
console.log('Campaign',layouts.size,'layouts, minimum distance',dist)
assert.equal(bad,0)
assert.equal(layouts.size,300)
