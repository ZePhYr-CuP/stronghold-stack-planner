// Exchange protocol; does not write localStorage or modify the rules engine.
const PlanShare = (() => {
 const FORMAT='tactical-lab-plan', VERSION=1, LIMIT=64*1024;
 const isObject=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
 const only=(o,keys)=>Object.keys(o).every(k=>keys.includes(k));
 function validate(raw,board,ops,model,presentation,{allowLegacy=true}={}){
  if(!isObject(raw))throw new Error('方案必须是 JSON 对象。');
  const legacy=!Object.hasOwn(raw,'version')&&!Object.hasOwn(raw,'format');
  if(legacy){
   if(!allowLegacy||!only(raw,['map','plan']))throw new Error('不支持的旧版格式。');
  }else if(raw.format!==FORMAT||raw.version!==VERSION||!only(raw,['format','version','name','map','plan'])){
   throw new Error('不支持的交换格式或版本。');
  }
  if(raw.map!==board.id)throw new Error('该方案的地图不是当前场地。');
  if(!isObject(raw.plan))throw new Error('缺少有效的阵型对象。');
  const entries=Object.entries(raw.plan);
  if(!entries.length||entries.length>model.MAX)throw new Error('阵型须包含 1 到 8 名干员。');
  let name='';
  if(Object.hasOwn(raw,'name')){
   if(typeof raw.name!=='string')throw new Error('名称应为文本。');
   name=raw.name;
   if(name!==''){
    const checked=presentation.validateName(name);
    if(checked.errors.length)throw new Error(checked.errors[0]);
    name=checked.name;
   }
  }
  const occupied=new Set();
  for(const [id,u] of entries){
   if(!Object.hasOwn(ops,id))throw new Error('方案含未收录的干员。');
   if(!isObject(u)||!only(u,['x','y','dir','tier'])||!Number.isInteger(u.x)||!Number.isInteger(u.y)||
      !model.legal(board,ops[id],u.x,u.y))throw new Error('存在不合法的部署格位。');
   if(![0,1,2,3].includes(u.dir)||![0,1].includes(u.tier))throw new Error('朝向或精锐状态无效。');
   const at=u.x+','+u.y;
   const conflict=model.rosterConflict(ops,raw.plan,id);if(conflict)throw new Error(conflict);
   if(occupied.has(at))throw new Error('两名干员不能占同一个格位。');
   occupied.add(at);
  }
  const plan=model.sanitize(board,ops,raw.plan);
  if(Object.keys(plan).length!==entries.length)throw new Error('阵型与当前部署规则不兼容。');
  return {format:FORMAT,version:VERSION,name,map:board.id,plan};
 }
 const snapshot=(name,plan,board,ops,model,presentation)=>validate({format:FORMAT,version:VERSION,name,map:board.id,plan},board,ops,model,presentation);
 return {LIMIT,validate,snapshot};
})();
if(typeof module!=='undefined')module.exports=PlanShare;
