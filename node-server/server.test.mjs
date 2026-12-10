import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {once} from 'node:events';
import {createServer,safePath} from './server.mjs';

const ID='a'.repeat(32);
async function fixture(t){
 const root=await mkdtemp(path.join(os.tmpdir(),'sweep-test-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const dir=path.join(root,'records',ID);
 for(const s of ['plans','images','reports'])await mkdir(path.join(dir,s),{recursive:true});
 await writeFile(path.join(dir,'plans','strategy.json'),'{"version":1}');
 await writeFile(path.join(dir,'images','map.webp'),'webp fixture');
 await writeFile(path.join(dir,'reports','analysis.pdf'),'%PDF-1.4\n%%EOF');
 const data={id:ID,name:'测试资料',map:'m02-field1',category:'pacts',count:3,submittedAt:'2026-12-09',files:{plan:{filename:'strategy.json'},image:{filename:'map.webp'},report:{filename:'analysis.pdf'}}};
 await writeFile(path.join(dir,'metadata.json'),JSON.stringify(data));
 const s=createServer({materialsRoot:root});
 s.listen(0,'127.0.0.1');await once(s,'listening');
 t.after(()=>new Promise(resolve=>s.close(resolve)));
 return {call:(u,opt)=>fetch('http://127.0.0.1:'+s.address().port+u,opt),root,dir};
}

test('list, detail and recursive tree include only manifest files',async t=>{
 const {call,dir}=await fixture(t);
 await writeFile(path.join(dir,'plans','unlisted.json'),'{}');
 const {materials}=await (await call('/api/materials')).json();
 const m=await (await call('/api/materials/'+ID)).json();
 const {tree}=await (await call('/api/tree')).json();
 assert.equal(materials.length,1);assert.equal(m.name,'测试资料');
 assert.equal(m.files.plan.size,13);
 assert.equal(tree.children[0].children.length,3);
 assert.equal(tree.children[0].children.find(n=>n.name==='阵型').children.length,1);
 assert.ok(!JSON.stringify(tree).includes('metadata.json'));
});
test('streamed JSON attachment, inline PDF and WebP return proper MIME',async t=>{
 const {call}=await fixture(t);
 const res=await call('/files/'+ID);
 assert.match(res.headers.get('content-disposition'),/^attachment/);
 assert.deepEqual(await res.json(),{version:1});
 for(const [kind,type] of [['report','application/pdf'],['image','image/webp']]){
  const r=await call('/files/'+ID+'/'+kind+'?preview=1');
  assert.equal(r.headers.get('content-type'),type);
  assert.match(r.headers.get('content-disposition'),/^inline/);
  assert.ok((await r.arrayBuffer()).byteLength>0);
 }
});
test('rejects missing/invalid identifiers and symlink pointing outside the materials root',async t=>{
 const {call,root,dir}=await fixture(t);
 assert.equal((await call('/files/missing')).status,404);
 await assert.rejects(safePath(dir,path.join(root,'outside.json')),e=>e.code==='NOT_FOUND');
 await writeFile(path.join(root,'private.json'),'{}');
 await rm(path.join(dir,'plans','strategy.json'));
 try{await symlink(path.join(root,'private.json'),path.join(dir,'plans','strategy.json'))}
 catch(e){if(['EPERM','EACCES'].includes(e.code)){t.diagnostic('环境不允许创建符号链接，仅执行路径范围断言。');return}throw e}
 const r=await call('/files/'+ID);
 assert.equal(r.status,404);
 assert.doesNotMatch(JSON.stringify(await r.json()),/private\.json/);
});
test('405 returns Allow and corrupted manifest produces sanitized 500',async t=>{
 const {call,dir}=await fixture(t);
 const rejected=await call('/api/materials',{method:'POST'});
 assert.equal(rejected.status,405);assert.equal(rejected.headers.get('allow'),'GET');
 await writeFile(path.join(dir,'metadata.json'),'broken');
 const problem=await call('/api/materials');
 assert.equal(problem.status,500);
 assert.deepEqual(await problem.json(),{error:'资料暂时无法读取，请稍后重试。'});
});

test('the existing portrait endpoint resolves expanded roster and alternate identifiers only',async t=>{
 const {call}=await fixture(t);
 const r=await call('/art/char_4244_tocka.webp');
 assert.equal(r.status,200);
 assert.equal(r.headers.get('content-type'),'image/webp');
 assert.equal(Buffer.from(await r.arrayBuffer()).subarray(8,12).toString(),'WEBP');
 assert.equal((await call('/art/key-backup.webp')).status,200);
 assert.equal((await call('/art/not-a-character.webp')).status,404);
});
