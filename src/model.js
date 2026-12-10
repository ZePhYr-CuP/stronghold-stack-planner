// Pure domain logic. All numbers belong to a named pact and settlement phase.
const DIR=[[1,0],[0,1],[-1,0],[0,-1]];
const MAX=8;
const at=(m,x,y)=>m.tiles[y]?.[x];
const legal=(m,o,x,y)=>{
 const t=at(m,x,y);
 if(!t || !['ALL','RANGED','MELEE'].includes(t.buildableType))return false;
 // Mode allows ranged units on ground. ALL walls use the published tile mask.
 return t.buildableType==='ALL'||o.position==='ALL'||t.buildableType===o.position||
 (t.buildableType==='MELEE'&&o.position==='RANGED');
};
const occupant=(plan,x,y)=>Object.keys(plan).find(k=>plan[k].x===x&&plan[k].y===y);
const rot=([x,y],d)=>[[x,y],[-y,x],[-x,-y],[y,-x]][d];
function rangeCells(board,unit,offsets){
 if(!unit||!offsets)return [];
 return offsets.map(pair=>rot(pair,unit.dir)).map(([x,y])=>[unit.x+x,unit.y+y]).filter(([x,y])=>at(board,x,y));
}
function rosterConflict(ops,plan,id){
 const op=ops[id], other=Object.keys(plan).filter(k=>k!==id);
 if(op.slot && other.some(k=>Object.hasOwn(ops,k)&&ops[k].slot===op.slot))return '同一干员或其原型替补不能同时部署。';
 if(op.source==='diy' && other.filter(k=>Object.hasOwn(ops,k)&&ops[k].source==='diy' && ops[k].tier===op.tier).length>=2)
  return '自选编队的Ⅴ、Ⅵ阶各最多部署两名。';
 return null;
}
function place(m,ops,plan,id,x,y){
 const old=plan[id],other=occupant(plan,x,y);
 if(!Object.hasOwn(ops,id)||!legal(m,ops[id],x,y))return {error:'此格不可部署该干员。'};
 if(!old&&Object.keys(plan).length>=MAX)return {error:'场上最多 8 名干员。'};
 const conflict=rosterConflict(ops,plan,id);if(conflict)return {error:conflict};
 if(other===id)return {plan};
 if(other&&(!old||!legal(m,ops[other],old.x,old.y)))return {error:'该格已有干员，无法交换。请先选空格或移动已部署干员。'};
 const updated={...plan,[id]:{x,y,dir:old?.dir??0,tier:old?.tier??0}};
 if(other)updated[other]={...plan[other],x:old.x,y:old.y};
 return {plan:updated,swapped:other};
}
function sanitize(m,ops,raw){
 const plan={};
 for(const [id,v] of Object.entries(raw&&typeof raw==='object'?raw:{})){
  if(Object.keys(plan).length===MAX)break;
  if(!Object.hasOwn(ops,id)||!v||!Number.isInteger(v.x)||!Number.isInteger(v.y)||
     !legal(m,ops[id],v.x,v.y)||occupant(plan,v.x,v.y)||rosterConflict(ops,plan,id))continue;
  plan[id]={x:v.x,y:v.y,dir:[0,1,2,3].includes(v.dir)?v.dir:0,tier:v.tier===1?1:0};
 }
 return plan;
}
function calculate(ops,thresholds,plan,meta={}){
 const ids=Object.keys(plan), counts=Object.fromEntries(Object.keys(thresholds).map(k=>[k,0]));
 for(const id of ids)for(const p of new Set(ops[id].pacts))if(Object.hasOwn(counts,p))counts[p]++;
 if(meta.绝技)counts.绝技=ids.filter(id=>plan[id].tier===1).length;
 const active=p=>p==='独行'?counts[p]===1:counts[p]>=thresholds[p];
 const groups={round:{},battle:{},entry:{},once:{},temporary:{}}, details=[];
 for(const id of ids){
  const o=ops[id],u=plan[id],t=u.tier;
  for(const r of (o.rules||[o.rule])){
   const row={id,scope:r.scope,trigger:r.trigger,note:r.note,rate:r.rate,cap:r.cap,contributions:[],front:null,adjacent:r.adjacent,pending:r.kind==='pending'};
   let targets=r.pacts, multiplier=1;
   if(r.kind==='front'||r.adjacent){
    const [dx,dy]=DIR[u.dir],d=r.adjacent==='behind'?-1:1;
    row.front=occupant(plan,u.x+dx*d,u.y+dy*d)||null;
    if(r.kind==='front')targets=[...new Set([...o.pacts,...(row.front?ops[row.front].pacts:[])])];
   }
   if(r.kind==='row')multiplier=ids.filter(k=>plan[k].y===u.y).length;
   if(r.kind==='distinct')multiplier=new Set(ids.filter(k=>ops[k].pacts.includes('维多利亚')).map(k=>ops[k].tier)).size;
   for(const p of targets){
    if(meta[p]?.stacks===false)continue;
    const on=active(p),rate=r.rate[t]*multiplier,cap=r.cap?.[t]??rate;
    const shared=r.kind==='front'&&row.front&&o.pacts.includes(p)&&ops[row.front].pacts.includes(p);
    let lo=0,hi=0,reason='盟约未激活';
    if(r.kind==='once')reason='仅限获得时，此方案不计';
    else if(on&&r.kind==='conditional'){hi=cap; reason='条件触发次数不可推导';}
    else if(on){lo=rate;hi=rate*(shared?2:1);reason=shared?'同盟约双目标是否重复待核验':multiplier!==1?'按阵型可核实的数量结算':'按该时点触发一次';}
    row.contributions.push({p,lo,hi,reason});
    const sum=groups[r.scope][p]??={lo:0,hi:0};
    sum.lo+=lo;sum.hi+=hi;
   }
   details.push(row);
  }
 }
 const activation=Object.entries(counts).filter(([,count])=>count>0).map(([p,count])=>({p,count,need:thresholds[p],active:active(p),reserve:meta[p]?.seesReserve||false,noStack:meta[p]?.stacks===false}));
 return {groups,details,activation,partial:details.some(r=>r.pending)||ids.some(id=>ops[id].source==='diy')};
}
const Model={DIR,MAX,legal,occupant,rot,rangeCells,place,sanitize,calculate,rosterConflict};
if(typeof module!=='undefined')module.exports=Model;
