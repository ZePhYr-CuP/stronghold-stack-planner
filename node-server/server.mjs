import {createServer as httpServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {readFile,readdir,realpath,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const project=fileURLToPath(new URL('..',import.meta.url));
const operators=JSON.parse(await readFile(path.join(project,'src','data','operators.json'),'utf8'));
const artById=new Map([['field','field'],...operators.map(o=>[o.id,o.portrait??o.id])]);
const recordId=/^[0-9a-f]{32}$/;
const slots={
 plan:{dir:'plans',valid:/^strategy\.json$/},
 image:{dir:'images',valid:/^map\.(?:png|jpg|webp)$/},
 report:{dir:'reports',valid:/^analysis\.pdf$/}
};
const mime={
 '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
 '.json':'application/json; charset=utf-8','.pdf':'application/pdf','.png':'image/png','.jpg':'image/jpeg',
 '.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'
};
const gone=e=>e.code==='ENOENT'||e.code==='ENOTDIR'||e.code==='NOT_FOUND'||e.code==='ELOOP';
const notFound=()=>Object.assign(new Error('Unavailable'),{code:'NOT_FOUND'});
const under=(root,target)=>{
 const rel=path.relative(root,target);
 return !!rel&&!path.isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+path.sep);
};
export async function safePath(root,...parts){
 const rootReal=await realpath(root), target=path.resolve(rootReal,...parts);
 if(!under(rootReal,target))throw notFound();
 const targetReal=await realpath(target);
 if(!under(rootReal,targetReal))throw notFound();
 return targetReal;
}
function fileType(name){return mime[path.extname(name).toLowerCase()]??'application/octet-stream'}
function json(res,status,value,additional={}){
 res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',...additional});
 res.end(JSON.stringify(value));
}
async function stream(res,target,{name,preview=false,attachment=false}={}){
 const info=await stat(target);
 if(!info.isFile())throw notFound();
 const type=fileType(target);
 const headers={'Content-Type':type,'Content-Length':info.size};
 if(attachment){
  const inline=preview&&(type==='application/pdf'||['image/png','image/jpeg','image/webp'].includes(type));
  headers['Content-Disposition']=(inline?'inline':'attachment')+'; filename="'+name+'"';
  headers['Cache-Control']='no-store';
 }
 // Wait for open before sending status so missing/read errors can still return JSON.
 const input=createReadStream(target);
 await new Promise((resolve,reject)=>{
  function openingError(error){input.destroy();reject(error)}
  input.once('error',openingError);
  input.once('open',()=>{
   input.off('error',openingError);
   input.on('error',()=>res.destroy());
   res.on('close',()=>input.destroy());
   res.writeHead(200,headers);
   input.pipe(res);
   resolve();
  });
 });
}
function fileInfo(id,kind,filename,size){
 const href='/files/'+id+'/'+kind;
 return {kind,name:filename,size,downloadUrl:href,previewUrl:kind==='plan'?null:href+'?preview=1'};
}
async function readMaterial(root,id){
 if(!recordId.test(id))throw notFound();
 const record=await safePath(root,id);
 const metaPath=await safePath(record,'metadata.json');
 const raw=JSON.parse(await readFile(metaPath,'utf8'));
 if(raw.id!==id||!raw.files?.plan)throw Error('Invalid material metadata');
 const found=[];
 for(const [kind,slot] of Object.entries(slots)){
  const item=raw.files[kind];
  if(!item)continue;
  if(typeof item.filename!=='string'||!slot.valid.test(item.filename))throw Error('Invalid attachment name');
  const target=await safePath(record,slot.dir,item.filename);
  const info=await stat(target);
  if(!info.isFile())throw notFound();
  found.push([kind,{...fileInfo(id,kind,item.filename,info.size),target}]);
 }
 const f=Object.fromEntries(found);
 const exposed=Object.fromEntries(found.map(([k,{target,...detail}])=>[k,detail]));
 const {name,map,mapName,category,tactics,coreIds,count,submittedAt}=raw;
 return {data:{id,name,map,mapName,category,tactics,coreIds,count,submittedAt,files:exposed}, lookup:f};
}
async function readAll(root){
 let entries;
 try{entries=await readdir(root,{withFileTypes:true})}catch(e){if(gone(e))return [];throw e}
 const all=[];
 for(const e of entries){
  if(!e.isDirectory()||!recordId.test(e.name))continue;
  try{all.push((await readMaterial(root,e.name)).data)}catch(error){if(!gone(error))throw error}
 }
 return all.sort((a,b)=>String(b.submittedAt).localeCompare(String(a.submittedAt))||a.id.localeCompare(b.id));
}
async function directoryTree(root,materials){
 // Recurse over actual directories, publishing only manifest-listed files.
 const aliases=new Map(materials.map(m=>[m.id,m]));
 async function visit(current,allow,base,title){
  const children=[];
  const listing=(await readdir(current,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name));
  for(const item of listing){
   const child=allow[item.name];
   if(!Object.hasOwn(allow,item.name)||item.isSymbolicLink())continue;
   const key=base?base+'/'+item.name:item.name;
   if(item.isDirectory()&&child.children){
    children.push(await visit(await safePath(root,...key.split('/')),child.children,key,child.name));
   }else if(item.isFile()&&child.file)children.push({id:key,type:'file',...child.file});
  }
  return {id:base||'materials',name:title,type:'folder',children};
 }
 const allowed=Object.create(null);
 for(const [id,m] of aliases){
  const folders=Object.create(null);
  for(const [kind,f] of Object.entries(m.files)){
   const {dir}=slots[kind];
   folders[dir]={name:{plan:'阵型',image:'截图',report:'报告'}[kind],children:{[f.name]:{file:f}}};
  }
  allowed[id]={name:m.name,children:folders};
 }
 if(!materials.length)return {id:'materials',type:'folder',name:'方案资料库',children:[]};
 return visit(root,allowed,'','方案资料库');
}
function staticRelative(prefix,pathname){
 const rel=pathname.slice(prefix.length)||'index.html';
 if(rel.split('/').some(p=>!p||p==='.'||p==='..'||!(/^[A-Za-z0-9_@.-]+$/.test(p))))throw notFound();
 if(!Object.hasOwn(mime,path.extname(rel)))throw notFound();
 return rel.split('/');
}
export function createServer({materialsRoot=process.env.TACTICAL_MATERIALS||path.join(project,'shared-materials'),
 libraryRoot=path.join(project,'frontend','dist'),demoRoot=path.join(project,'dist'),artRoot=path.join(project,'src','media')}={}){
 const records=()=>safePath(materialsRoot,'records');
 return httpServer(async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  try{
   const host=req.headers.host??'';
   if(!/^(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(host))return json(res,400,{error:'仅供本地访问。'});
   const raw=req.url??'/';
   if(!raw.startsWith('/')||raw.startsWith('//')||raw.split('?')[0].split('/').some(p=>{
    let q;try{q=decodeURIComponent(p)}catch{return true}
    return q==='.'||q==='..'||q.includes('/')||q.includes('\\')||q.includes('\0');
   }))throw notFound();
   const url=new URL(raw,'http://127.0.0.1');
   const p=url.pathname;
   if(req.method!=='GET')return json(res,405,{error:'仅允许 GET。'},{Allow:'GET'});
   if(p==='/api/materials')return json(res,200,{materials:await readAll(await records())});
   if(p==='/api/tree'){const root=await records();return json(res,200,{tree:await directoryTree(root,await readAll(root))})}
   const m=p.match(/^\/api\/materials\/([0-9a-f]{32})$/);
   if(m)return json(res,200,(await readMaterial(await records(),m[1])).data);
   const file=p.match(/^\/files\/([0-9a-f]{32})(?:\/(plan|image|report))?$/);
   if(file){
    const material=await readMaterial(await records(),file[1]);
    const item=material.lookup[file[2]??'plan'];
    if(!item)throw notFound();
    return await stream(res,item.target,{name:item.name,preview:url.searchParams.get('preview')==='1',attachment:true});
   }
   const art=p.match(/^\/art\/([a-z0-9_-]+)\.webp$/);
   if(art&&artById.has(art[1]))return await stream(res,await safePath(artRoot,artById.get(art[1])+'.webp'));
   const redirects={'/':'/library/','/library':'/library/','/demo':'/demo/'};
   if(Object.hasOwn(redirects,p)){res.writeHead(302,{Location:redirects[p]});res.end();return}
   for(const [prefix,root] of [['/library/',libraryRoot],['/demo/',demoRoot]]){
    if(p.startsWith(prefix))return await stream(res,await safePath(root,...staticRelative(prefix,p)));
   }
   throw notFound();
  }catch(error){
   if(res.headersSent){res.destroy();return}
   if(gone(error))json(res,404,{error:'资源不存在或不可访问。'});
   else json(res,500,{error:'资料暂时无法读取，请稍后重试。'});
  }
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const port=Number(process.env.TACTICAL_NODE_PORT||3000);
 createServer().listen(port,'127.0.0.1',()=>console.log('资料库 http://127.0.0.1:'+port+'/library/'));
}
