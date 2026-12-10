const test=require('node:test'), assert=require('node:assert/strict');
const M=require('../src/model.js'), board=require('../src/data/map.json'), pacts=require('../src/data/pacts.json');
const operators=require('../src/data/operators.json'),ops=Object.fromEntries(operators.map(o=>[o.id,o]));
const names=['key','earth','eyja','fold','archet','pianst','lap','ho'], cells=[[2,1],[3,1],[4,1],[5,1],[1,0],[2,0],[1,3],[3,0]];
const full=()=>Object.fromEntries(names.map((k,i)=>[k,{x:cells[i][0],y:cells[i][1],dir:0,tier:0}]));
const calc=p=>M.calculate(ops,pacts,p);
test('real crop: 36 tiles, 4 walls, 2 entries, 1 goal, 3 restricted floor tiles',()=>{
 const keys=board.tiles.flat().map(t=>t.tileKey);
 assert.equal(keys.length,36);
 for(const [k,num] of Object.entries({fence_bound:4,start:2,end:1,floor:3}))assert.equal(keys.filter(x=>x==='tile_'+k).length,num);
});
test('forbidden, entrance, goal and no-deploy floor rejected',()=>{
 for(const [x,y] of [[0,0],[8,0],[0,3],[7,0],[9,2]])assert.ok(M.place(board,ops,{},'key',x,y).error);
});
test('eight valid deployments, duplicate card moves rather than consuming slot',()=>{
 let p={};
 names.forEach((id,i)=>p=M.place(board,ops,p,id,...cells[i]).plan);
 assert.equal(Object.keys(p).length,8);
 const more={...ops,ninth:ops.key};
 assert.match(M.place(board,more,p,'ninth',5,0).error,/8/);
 assert.equal(Object.keys(M.place(board,ops,p,'key',5,0).plan).length,8);
});
test('exchange preserves both tier and orientation',()=>{
 const p=full();p.key.tier=1;p.key.dir=3;
 const {plan,swapped}=M.place(board,ops,p,'key',p.earth.x,p.earth.y);
 assert.equal(swapped,'earth');assert.deepEqual(plan.key,{x:3,y:1,dir:3,tier:1});assert.equal(plan.earth.x,2);
});
test('sanitize drops duplicates, non-integral coords and invalid IDs',()=>{
 assert.deepEqual(M.sanitize(board,ops,{key:{x:1,y:0,dir:7,tier:1},lap:{x:1,y:0},earth:{x:0,y:0},eyja:{x:1.5,y:1},unknown:{x:3,y:1}}),{key:{x:1,y:0,dir:0,tier:1}});
});
test('range rotates all four directions and clips out of bounds',()=>{
 assert.deepEqual([0,1,2,3].map(i=>M.rot([2,1],i)),[[2,1],[-1,2],[-2,-1],[1,-2]]);
 assert.deepEqual(M.rangeCells(board,{x:8,y:3,dir:0},[[1,0],[0,0],[0,1],[-1,0]]),[[8,3],[7,3]]);
});
test('Black Key initial/elite caps 14/28, no fabricated event count',()=>{
 let p=full();
 const key=d=>d.details.find(r=>r.id==='key').contributions.find(x=>x.p==='莱塔尼亚');
 assert.deepEqual([key(calc(p)).lo,key(calc(p)).hi],[0,14]);
 p.key.tier=1;assert.deepEqual([key(calc(p)).lo,key(calc(p)).hi],[0,28]);
});
test('inactive covenant contributes zero, not unknown',()=>{
 const key=calc({key:full().key}).details[0].contributions[0];
 assert.deepEqual(key,{p:'莱塔尼亚',lo:0,hi:0,reason:'盟约未激活'});
});
test('round, battle, rest boundary and acquisition do not mix',()=>{
 const {groups}=calc(full());
 assert.deepEqual(groups.round.莱塔尼亚,{lo:3,hi:21});
 assert.deepEqual(groups.battle.莱塔尼亚,{lo:0,hi:20});
 assert.deepEqual(groups.entry.莱塔尼亚,{lo:3,hi:3});
 assert.deepEqual(groups.once.叙拉古,{lo:0,hi:0});
 assert.equal(groups.round.叙拉古,undefined);
});
test('Archet facing changes the front-target pact only in boundary output',()=>{
 const p=full(),east=calc(p);
 p.archet.dir=2;const west=calc(p);
 assert.deepEqual(east.groups.round,west.groups.round);
 assert.deepEqual(east.groups.battle,west.groups.battle);
 assert.equal(east.groups.entry.莱塔尼亚.hi,3);assert.equal(west.groups.entry.莱塔尼亚,undefined);
 assert.equal(east.details.find(d=>d.id==='archet').front,'pianst');
});
test('shared pact at next rest remains explicitly unresolved',()=>{
 const p=full();p.ho={...p.ho,x:2,y:0};p.pianst={...p.pianst,x:3,y:0};
 assert.deepEqual(calc(p).groups.entry.精准,{lo:3,hi:6});
});
test('built HTML carries own code, map and portraits without external dependencies',()=>{
 const html=require('fs').readFileSync('dist/index.html','utf8');
 assert.match(html,/data:image\/webp;base64/);
 assert.doesNotMatch(html,/<script [^>]*src=|<link [^>]*rel="stylesheet"|__MODEL__|type="range"/);
 assert.equal((html.match(/data:image\/webp;base64/g)||[]).length,1+new Set(operators.map(o=>o.portrait)).size);
});
