const {test}=require('node:test'),assert=require('node:assert/strict');
const S=require('../src/plan-share.js'),M=require('../src/model.js'),P=require('../src/presentation.js');
const board=require('../src/data/map.json'),ops=Object.fromEntries(require('../src/data/operators.json').map(o=>[o.id,o]));
const key={x:2,y:1,dir:3,tier:1},raw={map:board.id,plan:{key}},validate=x=>S.validate(x,board,ops,M,P);
test('share snapshot round trips and leaves legacy state unchanged',()=>{
 const v=S.snapshot('围墙 1',{key},board,ops,M,P);
 assert.deepEqual(validate(JSON.parse(JSON.stringify(v))),v);
 assert.deepEqual(validate(raw).plan,{key});
 assert.deepEqual(raw,{map:board.id,plan:{key}});
});
test('invalid version, map and malformed structure rejected',()=>{
 for(const row of [{...raw,version:2},{...raw,map:'different'},{...raw,plan:null}])assert.throws(()=>validate(row));
});
test('unknown roster, oversized roster and forbidden tile rejected',()=>{
 assert.throws(()=>validate({...raw,plan:{unknown:key}}),/未收录/);
 assert.throws(()=>validate({...raw,plan:Object.fromEntries(Array.from({length:9},(_,i)=>[String(i),key]))}),/1 到 8/);
 assert.throws(()=>validate({...raw,plan:{key:{...key,x:0,y:0}}}),/格位/);
});
test('duplicate, invalid tier and direction rejected without mutating the input',()=>{
 assert.throws(()=>validate({...raw,plan:{key,earth:key}}),/同一个/);
 assert.throws(()=>validate({...raw,plan:{key:{...key,dir:4}}}),/朝向/);
 assert.throws(()=>validate({...raw,plan:{key:{...key,tier:2}}}),/精锐/);
 assert.equal(key.dir,3);
});
