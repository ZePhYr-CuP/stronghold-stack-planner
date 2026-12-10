import RAW_OPERATORS from '../../src/data/operators.json' with {type:'json'};
export const MAP_ID='m02-field1';
export const CATEGORY={general:'通用部署',pacts:'盟约叠层',range:'范围站位'};
export const OP_NAMES=Object.fromEntries(RAW_OPERATORS.map(o=>[o.id,o.name]));
const flaskPort=import.meta.env?.VITE_FLASK_PORT||5000;
export const submitURL='http://127.0.0.1:'+flaskPort+'/submit';
export const PREF_KEY='sweep-library-v1-preferences';
export const DRAFT_KEY='sweep-library-v1-submission-draft';
export function readLocal(key,fallback){
 try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}
}
export function saveLocal(key,value){
 try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}
}
export function filterMaterials(items,query,category){
 const q=String(query).trim().toLocaleLowerCase();
 return items.filter(m=>(!category||m.category===category)&&(!q||
  [m.name,m.mapName,m.tactics,...(m.coreIds||[]).map(k=>OP_NAMES[k]||k)].join(' ').toLocaleLowerCase().includes(q)));
}
export const validMaterialId=id=>typeof id==='string'&&/^[0-9a-f]{32}$/.test(id);
export function indexTree(tree){
 const files=new Map(),folders=new Set();
 function walk(node){
  if(!node)return;
  if(node.type==='file')files.set(node.id,node);
  else if(node.type==='folder'){folders.add(node.id);(node.children||[]).forEach(walk)}
 }
 walk(tree);return {files,folders};
}
export function restoreTree(tree,query){
 const {files,folders}=indexTree(tree);
 const file=typeof query.file==='string'?files.get(query.file)||null:null;
 const raw=Array.isArray(query.open)?query.open:[query.open];
 const open=new Set(['materials',...raw.filter(id=>folders.has(id))]);
 if(file){
  const ids=file.id.split('/');
  for(let i=1;i<ids.length;i++){const p=ids.slice(0,i).join('/');if(folders.has(p))open.add(p)}
 }
 return {file,open};
}
