import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restoreTree,filterMaterials,validMaterialId} from '../src/state.js';
const tree={id:'materials',type:'folder',children:[{id:'one',type:'folder',children:[{id:'one/plans',type:'folder',children:[{id:'one/plans/a.json',type:'file'}]}]}]};
test('restore opening parents and selected file from route hash query',()=>{
 const {file,open}=restoreTree(tree,{file:'one/plans/a.json'});
 assert.equal(file.id,'one/plans/a.json');assert.deepEqual([...open],['materials','one','one/plans']);
});
test('stale or incompatible route hash data safely falls back',()=>{
 const {file,open}=restoreTree(tree,{file:'missing',open:['missing','one']});
 assert.equal(file,null);assert.deepEqual([...open],['materials','one']);
 assert.equal(validMaterialId('broken'),false);assert.equal(validMaterialId('a'.repeat(32)),true);
});
test('actual search includes core operator names and combines categories',()=>{
 const list=[{name:'围墙',coreIds:['key'],category:'pacts'},{name:'另一处',coreIds:['key'],category:'range'}];
 assert.deepEqual(filterMaterials(list,'黑键','pacts'),[list[0]]);
 assert.deepEqual(filterMaterials(list,'围墙','range'),[]);
});
