const {test}=require('node:test'), assert=require('node:assert/strict');
const {readFileSync:read}=require('node:fs'),{sortOperators,contributionCounts,validateName,PlanPreview}=require('../src/presentation.js');
const Model=require('../src/model.js');
const operators=require('../src/data/operators.json'),board=require('../src/data/map.json'),thresholds=require('../src/data/pacts.json');
const ops=Object.fromEntries(operators.map(o=>[o.id,o]));

test('sort by name or job copies the input, with default order preserved',()=>{
 const sample=Object.freeze([{name:'Z',job:'Support'},{name:'B',job:'Caster'},{name:'A',job:'Support'}]);
 assert.deepEqual(sortOperators(sample,'name').map(o=>o.name),['A','B','Z']);
 assert.deepEqual(sortOperators(sample,'job').map(o=>o.name),['B','A','Z']);
 assert.notEqual(sortOperators(sample,''),sample);
 assert.deepEqual(sample.map(o=>o.name),['Z','B','A']);
});
test('reduce counts contribution records separately on actual Model output',()=>{
 const plan={key:{x:2,y:1,dir:0,tier:1},earth:{x:3,y:1,dir:0,tier:0},fold:{x:5,y:1,dir:0,tier:0},eyja:{x:4,y:1,dir:0,tier:0}};
 const model=Model.calculate(ops,thresholds,plan);
 assert.deepEqual(contributionCounts(model.details),{round:{records:4,positive:3},battle:{records:2,positive:1}});
 assert.deepEqual(model.groups.round.莱塔尼亚,{lo:3,hi:35});
 assert.deepEqual(model.groups.battle.莱塔尼亚,{lo:0,hi:20});
 assert.equal(model.details[0].contributions[0].hi,28);
});
test('names accept Chinese, English, numbers and allowed separators',()=>{
 assert.deepEqual(validateName('  围墙·Team_01-A  '),{name:'围墙·Team_01-A',errors:[]});
 assert.deepEqual(validateName('界'.repeat(24)).errors,[]);
 assert.equal(validateName('  ').errors.length,1);
 assert.equal(validateName('界'.repeat(25)).errors.length,1);
 assert.equal(validateName('!'.repeat(25)).errors.length,2);
 assert.equal(validateName('-队').errors.length,1);
});
test('actual PlanPreview instances report placement, unique tiles and direction',()=>{
 const p={key:{x:2,y:1,dir:0,tier:1},archet:{x:3,y:1,dir:3,tier:0},earth:{x:4,y:1,dir:3,tier:0}};
 const preview=new PlanPreview(p,ops);
 assert.equal(Object.getPrototypeOf(preview),PlanPreview.prototype);
 assert.deepEqual(preview.getSummary(),{count:3,cells:3,directions:[1,0,0,2],names:['黑键','空弦','地灵']});
 assert.deepEqual(new PlanPreview({},ops).getSummary(),{count:0,cells:0,directions:[0,0,0,0],names:[]});
});
test('old saved array-free JSON payload can be restored unchanged',()=>{
 const payload='{"map":"'+board.id+'","plan":{"key":{"x":2,"y":1,"dir":3,"tier":1}}}';
 const stored=JSON.parse(payload);
 assert.deepEqual(Model.sanitize(board,ops,stored.plan),stored.plan);
 const app=read('src/app.js','utf8');
 assert.match(app,/STORE='sweep-field02-eight-v1'/);
 assert.match(app,/NAME_STORE=STORE\+'-name'/);
 assert.match(app,/localStorage\.setItem\(STORE,JSON\.stringify\(\{map:board\.id,plan\}\)\)/);
});
test('online source uses an external stylesheet; offline bundle embeds all dependencies',()=>{
 const online=read('dist/web/index.html','utf8'),offline=read('dist/index.html','utf8');
 assert.match(online,/<link rel="stylesheet" href="style.css">/);
 assert.equal(read('dist/web/style.css','utf8'),read('src/style.css','utf8'));
 assert.match(offline,/<style>/);
 assert.doesNotMatch(offline,/<script [^>]*src=|<link [^>]*rel="stylesheet"/);
 assert.match(offline,/<ul id="roster"/);
 assert.match(offline,/el\('table'/);
 assert.match(online,/\.\.\/lab\/index\.html/);
 assert.equal(read('dist/lab/field-notes.json','utf8'),read('src/lab/field-notes.json','utf8'));
});
