const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs');
const roster=require('../src/data/operators.json'), board=require('../src/data/map.json'), pacts=require('../src/data/pacts.json'), meta=require('../src/data/pact-meta.json');
const M=require('../src/model.js'), P=require('../src/presentation.js'), S=require('../src/plan-share.js');
const ops=Object.fromEntries(roster.map(o=>[o.id,o]));
const named=(name,source='preset')=>roster.find(x=>x.name===name&&x.source===source);
const unit=(x,y,dir=0,tier=0)=>({x,y,dir,tier});
const calc=plan=>M.calculate(ops,pacts,plan,meta);

test('V3_1_1 snapshot covers six tiers, 144 named records, 67 alternate profiles, 76 DIY choices across two tiers',()=>{
 assert.equal(new Set(roster.map(x=>x.id)).size,363);
 assert.equal(roster.filter(x=>x.source==='preset').length,144);
 assert.equal(roster.filter(x=>x.source==='backup').length,67);
 assert.equal(new Set(roster.filter(x=>x.source==='diy').map(x=>x.slot)).size,76);
 assert.equal(Object.keys(pacts).length,26);
 assert.deepEqual([1,2,3,4,5,6].map(t=>roster.filter(x=>x.source==='preset'&&x.tier===t).length),[20,24,27,27,26,20]);
 for(const row of roster){
  assert.ok(row.pacts.length&&row.pacts.every(k=>Object.hasOwn(pacts,k)));
  assert.ok(row.rules.length&&row.normal.every(r=>Array.isArray(r)&&r.length));
  assert.ok(fs.existsSync('src/media/'+row.portrait+'.webp'));
 }
 assert.equal(named('阿米娅（医疗）').characterId,'char_1037_amiya3');
 assert.equal(named('维什戴尔','diy').pacts[0],'协防干员');
 assert.equal(named('黑键').skills.find(s=>s.name==='渐快急板').slot,1);
});
test('backup shares the pact slot and cannot double count the same card',()=>{
 const o=ops['key-backup'];
 assert.equal(o.name,'Pith（替补黑键）');assert.deepEqual(o.pacts,ops.key.pacts);
 assert.notEqual(o.characterId,ops.key.characterId);
 const plan={key:unit(2,1)};
 assert.match(M.place(board,ops,plan,o.id,3,1).error,/原型替补/);
 assert.throws(()=>S.snapshot('',{...plan,[o.id]:unit(3,1)},board,ops,M,P),/原型替补/);
 assert.deepEqual(M.sanitize(board,ops,{...plan,[o.id]:unit(3,1)}),plan);
 assert.equal(S.snapshot('',{[o.id]:unit(3,1)},board,ops,M,P).version,1);
});
test('DIY is limited to two slots per game tier and the same operator cannot use both tiers',()=>{
 const ids=roster.filter(o=>o.source==='diy'&&o.tier===5).slice(0,3).map(o=>o.id);
 const plan={[ids[0]]:unit(2,1),[ids[1]]:unit(3,1)};
 assert.match(M.place(board,ops,plan,ids[2],4,1).error,/各最多部署两名/);
 assert.match(M.place(board,ops,plan,ids[0].replace('diy5','diy6'),4,1).error,/不能同时部署/);
 assert.equal(calc(plan).partial,true);
});
test('confirmed same-row counts and distinct game tiers do not use elite state as rank',()=>{
 const lr=named('罗比菈塔').id, sh=named('蛇屠箱').id, wt=named('温蒂').id, xi=named('夏栎').id, fina=named('维娜·维多利亚').id;
 const group={[lr]:unit(2,1),[sh]:unit(3,1),[wt]:unit(4,1),[xi]:unit(5,2)};
 assert.equal(calc(group).details.find(d=>d.id===lr).contributions.find(c=>c.p==='坚守').lo,6);
 const vk=named('慕斯').id, hk=named('哈洛德').id, ck=named('Miss.Christine').id;
 const result=calc({[fina]:unit(2,1,0,1),[vk]:unit(3,1),[hk]:unit(4,1,0,1),[ck]:unit(5,1)});
 assert.equal(result.details.find(d=>d.id===fina).contributions.find(c=>c.p==='维多利亚').lo,12);
});
test('rest-end front and next-rest rear are separate; no-stack pacts never acquire layers',()=>{
 const du=named('渡桥').id, qing=named('青枳').id, sk=named('蛇屠箱').id;
 const group={[du]:unit(2,1),[qing]:unit(3,1),[sk]:unit(1,1)};
 assert.equal(calc(group).details.find(d=>d.id===du).front,qing);
 assert.equal(calc(group).details.find(d=>d.id===qing).front,du);
 assert.equal(calc(group).details.find(d=>d.id===du).scope,'round');
 assert.equal(calc(group).details.find(d=>d.id===qing).scope,'entry');
 group[qing].dir=2;assert.equal(calc(group).details.find(d=>d.id===qing).front,null);
 const focus=calc({key:unit(2,1,0,1),earth:unit(3,1,0,1)});
 assert.deepEqual(focus.activation.find(x=>x.p==='绝技'),{p:'绝技',count:2,need:2,active:true,reserve:false,noStack:true});
});
test('per-pact caps, temporary stacks and unmodeled modifiers never turn into an exact total',()=>{
 const freeze=named('冻河').id, zima=named('烈夏').id, branch=named('折桠').id, metro=named('Mon3tr').id;
 const result=calc({[freeze]:unit(2,1),[zima]:unit(3,1),[branch]:unit(4,1),[metro]:unit(5,1),archet:unit(6,1)});
 assert.deepEqual(result.groups.battle.乌萨斯,{lo:0,hi:16});
 assert.equal(result.details.filter(d=>d.id===freeze).length,2);
 assert.deepEqual(result.groups.temporary.乌萨斯,{lo:4,hi:4});
 assert.equal(result.groups.round.乌萨斯,undefined);
 assert.equal(result.partial,true);
});
