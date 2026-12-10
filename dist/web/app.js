(() => {
 const {operators,board,thresholds,pactMeta,media}=Data;
 const ops=Object.fromEntries(operators.map(o=>[o.id,o])), $=s=>document.querySelector(s);
 const coord=(x,y)=>'ABCDEFGHI'[x]+(y+1);
 const STORE='sweep-field02-eight-v1';
 const NAME_STORE=STORE+'-name';
 const names=['东','南','西','北'], tiers=['初始','精锐'];
 const roman=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ'];
 const origins={preset:'预设',backup:'原型替补',diy:'自选编队'};
 const sourceName=o=>o.hidden?'特殊来源':origins[o.source];
 const skillSlots={};
 const shownSkill=o=>o?.skills.find(sk=>sk.slot===(skillSlots[o.id]??o.defaultSkill))??o?.skills[0];
 const phase={temporary:'战斗临时层',round:'本回合',battle:'单场战斗',entry:'进入下一休整期',once:'获得时',none:'不直接叠层'};
 const tileInfo={
  tile_road:['地面','road',''],tile_fence_bound:['围墙（飞行通行）','wall','墙'],
  tile_floor:['不可部署地面','blocked','×'],tile_forbidden:['禁入','blocked',''],
  tile_start:['入口','spawn','入口'],tile_end:['保护点','goal','保护点']
 };
 let plan={},selected=null,readyMove=false,rangeMode='normal',dragId=null,displayed=false;
 let loaded=false;
 try{const raw=JSON.parse(localStorage.getItem(STORE)||'null');if(raw?.map===board.id){plan=Model.sanitize(board,ops,raw.plan);loaded=true;}}catch{}
 const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
 const portrait=(id,cls='')=>{const key=ops[id]?.portrait??id;const src=media[key];if(!src)return el('span',ops[id]?.name.slice(0,1)||'·','portrait-fallback '+cls);const e=el('img',undefined,cls);e.src=src;e.alt='';e.loading='lazy';e.draggable=false;return e};
 const btn=(label,fn,pressed)=>{const b=el('button',label);b.type='button';b.addEventListener('click',fn);if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));return b};
 const hint=t=>{$('#hint').textContent=t};
 const restoreFocus=(group,k)=>document.getElementById(group+k)?.focus();
 const tileButtons=[];
 function stale(){if(displayed){displayed=false;$('#results').replaceChildren(el('p','部署方案已变更，请重新计算。','dim'));}}
 function choose(id,move){
  selected=id;readyMove=move;
  hint(plan[id]?(move?'已选中 '+ops[id].name+'。点空格移动，点有人的格子交换。':'已选中 '+ops[id].name+'。再次点该格或左侧头像可进入移动。'):'已选中 '+ops[id].name+'。点一个可部署空格，或拖放头像。');
  render();
 }
 function move(id,x,y){
  if(!Object.hasOwn(ops,id))return;
  const res=Model.place(board,ops,plan,id,x,y);
  if(res.error){hint(res.error);return}
  const diff=res.plan!==plan;
  plan=res.plan;selected=id;readyMove=false;
  if(diff)stale();
  hint(res.swapped?'已交换 '+ops[id].name+' 与 '+ops[res.swapped].name+'。':ops[id].name+' 位于 '+coord(x,y)+'。');
  render();
 }
 function startDrag(e,id){dragId=id;e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move';}
 function paintRoster(){
  const q=$('#query').value.trim().toLowerCase(),p=$('#filter').value,job=$('#job-filter').value;
  const source=$('#source-filter').value,level=$('#tier-filter').value;
  const match=operators.filter(o=>(!p||o.pacts.includes(p))&&(!job||o.job===job)&&(!source||o.source===source)&&(!level||o.tier===Number(level))&&
   (!q||[o.name,o.job,o.branch,o.branchCode,...o.pacts,...o.rules.map(r=>r.trigger+' '+r.note)].join(' ').toLowerCase().includes(q)));
  const items=document.createDocumentFragment();
  for(const o of Presentation.sortOperators(match,$('#sort').value)){
   const b=btn('',()=>{choose(o.id,true);restoreFocus('op-',o.id)},o.id===selected);
   const t=el('span'),head=el('strong',o.name),li=el('li');
   b.id='op-'+o.id;b.className='op';b.draggable=true;b.dataset.operator=o.id;
   if(plan[o.id])head.append(el('span',coord(plan[o.id].x,plan[o.id].y),'loc'));
   t.append(head,el('small',roman[o.tier]+' · '+o.job+' · '+o.pacts.join(' / ')+(o.source!=='preset'||o.hidden?' · '+sourceName(o):'')));
   b.append(portrait(o.id),t);li.appendChild(b);items.appendChild(li);
  }
  $('#roster').replaceChildren(items);$('#no-matches').hidden=Boolean(match.length);
  $('#roster-count').textContent=match.length+' / '+operators.length+' 条';
 }
 function paintBoard(){
  const current=plan[selected], o=ops[selected];
  const n=current&&o?o.normal[current.tier]:null;
  const skill=current&&o?shownSkill(o):null;
  const offsets=rangeMode==='normal'?n:rangeMode==='skill'?skill?.ranges[current?.tier]:null;
  const hits=new Set(Model.rangeCells(board,current,offsets).map(([x,y])=>coord(x,y)));
  const adjacency=current&&rangeMode!=='off'&&o?.rules.find(r=>r.adjacent);
  const side=adjacency?.adjacent==='behind'?-1:1;
  const front=adjacency?coord(current.x+Model.DIR[current.dir][0]*side,current.y+Model.DIR[current.dir][1]*side):null;
  for(const {b,x,y,t} of tileButtons){
   const [label,cls,legend]=tileInfo[t.tileKey],pos=coord(x,y);
   const id=Model.occupant(plan,x,y),u=plan[id],allowed=o?Model.legal(board,o,x,y):t.buildableType!=='NONE';
   b.className='tile '+cls+(id&&id===selected?' sel':'')+((hits.has(pos)||rangeMode==='skill'&&skill?.global_&&skill.available[current?.tier])?' range '+(rangeMode==='skill'?'skill':''):'')+(front===pos?' front':'');
   b.title=pos+' '+label+(id?' · '+ops[id].name+' · 朝'+names[u.dir]:'');
   b.setAttribute('aria-label',b.title);
   b.setAttribute('aria-disabled',String(!id&&!allowed));
   b.draggable=Boolean(id);
   if(id){
    const dir=el('span','↑','dir');
    dir.style.setProperty('--heading',((u.dir+1)%4)*90+'deg');
    dir.setAttribute('aria-hidden','true');
    b.replaceChildren(portrait(id),dir);
   }else b.textContent=legend;
  }
 }
 function paintDetail(){
  const o=ops[selected],u=plan[selected],out=$('#detail');
  if(!o){out.replaceChildren(el('p','选择左侧干员或点击地图上的头像。','dim'));return}
  const bio=el('div',undefined,'bio'),intro=el('div');intro.append(el('h3',o.name),el('p',o.job+(o.branch?' · '+o.branch:'')+' · '+roman[o.tier]+'阶 · '+sourceName(o),'dim'),el('p',u?coord(u.x,u.y)+' · 朝'+names[u.dir]:'未部署','dim'));bio.append(portrait(o.id),intro);
  if(o.hidden)bio.append(el('p','特殊来源，具体获取条件以游戏为准。','dim'));
  const pact=el('p',o.pacts.join(' / ')+(o.source==='diy'?'（按客户端势力推定）':''),'dim');
  const traits=el('div',undefined,'block');
  traits.append(el('h3','卫戍特质'));
  for(const r of o.rules){
   traits.append(el('strong',r.trigger+(r.kind==='pending'?' · 暂不计算':'')),el('p',r.note));
   if(r.rate[0]&&!r.multiplier)traits.append(el('p','初始 / 精锐：+'+r.rate.join(' / +')+' 层'+(r.cap?'；'+phase[r.scope]+'限 '+r.cap.join(' / ')+' 层':''),'dim'));
  }
  const orientation=el('div',undefined,'block');orientation.append(el('h3','朝向与状态'));
  if(u){
   const dg=el('div',undefined,'buttons'),tg=el('div',undefined,'buttons');
   names.forEach((d,i)=>{const b=btn(d,()=>{if(u.dir!==i){plan[selected]={...u,dir:i};stale()}render();restoreFocus('dir-',i)},i===u.dir);b.id='dir-'+i;dg.append(b)});
   tiers.forEach((label,i)=>{const b=btn(label,()=>{if(u.tier!==i){plan[selected]={...u,tier:i};stale()}render();restoreFocus('tier-',i)},i===u.tier);b.id='tier-'+i;tg.append(b)});
   orientation.append(dg,tg);
  }else orientation.append(el('p','部署后可调整。','dim'));
  const range=el('div',undefined,'block');range.append(el('h3','攻击范围'));
  const rr=el('div',undefined,'buttons');
  for(const [id,n] of [['normal','常态'],['skill','技能'],['off','隐藏']]){const b=btn(n,()=>{rangeMode=id;render();restoreFocus('range-',id)},rangeMode===id);b.id='range-'+id;rr.append(b)}
  range.append(rr);
  const skill=shownSkill(o),stage=u?.tier??0;
  if(rangeMode==='skill'&&o.skills.length){
   const sel=el('select');sel.id='inspect-skill';sel.setAttribute('aria-label','预览指定技能');
   for(const row of o.skills)sel.append(new Option('S'+row.slot+' · '+row.name+(row.slot===o.defaultSkill?'（活动默认）':''),row.slot));
   sel.value=skill.slot;sel.addEventListener('change',()=>{skillSlots[o.id]=Number(sel.value);render();$('#inspect-skill')?.focus()});
   range.append(sel);
  }
  const mark=o.rules.find(r=>r.adjacent)?.adjacent;
  const suffix=mark?'；紫框为特质正'+(mark==='behind'?'后':'前')+'方一格。':'。';
  const rangeMsg=rangeMode==='off'?'已隐藏。':rangeMode==='normal'?(o.normal[stage]?'青绿：常态范围'+suffix:'常态范围待核验。'):
   !skill?'技能范围待核验。':!skill.available[stage]?'当前状态未解锁此技能。':
   skill.global_?'金色：全场治疗，不代表特质覆盖范围。':skill.ranges[stage]?'金色：客户端明确给出的技能范围。':'客户端未明确给出独立范围；不以常态范围冒充。';
  range.append(el('p',rangeMsg,'dim'));
  const nodes=[bio,pact,traits,orientation,range];
  if(u){const remove=btn('撤下 '+o.name,()=>{delete plan[o.id];readyMove=false;stale();render();hint('已撤下 '+o.name+'。');restoreFocus('op-',o.id)});remove.className='block';nodes.push(remove)}
  out.replaceChildren(...nodes);
 }
 function render(){
  $('#counter').textContent=Object.keys(plan).length+' / 8';$('#calc').disabled=!Object.keys(plan).length;$('#clear').disabled=!Object.keys(plan).length;
  $('#export-plan').disabled=!Object.keys(plan).length;
  paintRoster();paintBoard();paintDetail();paintSummary();
 }
 function paintSummary(){
  const summary=new Presentation.PlanPreview(plan,ops).getSummary();
  const out=$('#plan-summary');
  out.replaceChildren(
   el('p',`已部署 ${summary.count} / 8 · 已用 ${summary.cells} 格`),
   el('p','朝向：'+names.map((d,i)=>d+' '+summary.directions[i]).join(' · ')),
   el('p',summary.names.length?'名单：'+summary.names.join('、'):'还没有部署干员。'));
 }
 function showValidationMessages(...messages){
  $('#name-feedback').replaceChildren(...messages.map(message=>el('li',message)));
 }
 function checkPlanName(){
  const field=$('#plan-name');
  const result=Presentation.validateName(field.value);
  const optionalBlank=field.value==='';
  if(optionalBlank) {
   field.removeAttribute('aria-invalid');
   showValidationMessages();
  }else{
   field.setAttribute('aria-invalid',String(result.errors.length>0));
   showValidationMessages(...(result.errors.length?result.errors:['名称有效，点击「保存方案」一并保存。']));
  }
  return {...result,optionalBlank};
 }
 const fmt=(lo,hi)=>lo===hi?'+'+lo+' 层':'+'+lo+' 至 +'+hi+' 层';
 function renderResults(){
  displayed=true;
  const {groups,details,activation,partial}=Model.calculate(ops,thresholds,plan,pactMeta);
  const out=$('#results'),list=Object.keys(plan).map(id=>{
   const u=plan[id];return ops[id].name+' '+coord(u.x,u.y)+' '+tiers[u.tier]
  }).join('、');
  const pills=el('div',undefined,'pills');
  activation.forEach(v=>pills.append(el('span',v.p+' '+v.count+'/'+v.need+(v.active?' 已激活':' 未激活')+(v.noStack?' · 无叠层':'')+(v.reserve?' · 仅计场上':''),'pill'+(v.active?' on':''))));
  out.replaceChildren(el('p','本方案：'+list,'dim'),pills);
  if(partial)out.append(el('p','本阵型含未纳入的条件或推定盟约。下表仅为已核验规则的贡献，不是整队的完整理论上限。','hint'));
  const statistics=Presentation.contributionCounts(details);
  const table=el('table',undefined,'settlement'),thead=el('thead'),header=el('tr');
  for(const text of ['结算阶段','盟约','叠层贡献','计算状态']){
   const column=el('th',text);column.scope='col';header.append(column);
  }
  thead.append(header);table.append(el('caption','理论叠层汇总（各阶段独立结算）'),thead);
  for(const [key,title,desc] of [
   ['round','本回合结束 · 理论新增','定额至条件上限。上界相加只是保守上界，不代表同一场实战必然能同时达到。'],
   ['battle','单场战斗 · 单独列示','以每场战斗为上限；本方案不推定场数，也不加进上方。'],
   ['entry','进入下一休整期 · 单独列示','空弦依据当前阵型与朝向判定，不混入本回合栏。'],
   ['temporary','战斗临时层 · 不混入固定层','只展示能直接确认来源的临时层；不假定它会转成固定层。'],
   ['once','单次获得 · 不计入','没有获得事件输入，当前摆位不触发。']
  ]){
   const vals=Object.entries(groups[key]);if(!vals.length&&key!=='round')continue;
   const body=el('tbody'),count=statistics[key]??{records:0,positive:0};
   const phaseRow=el('tr'),phaseHead=el('th',undefined,'phase-head');
   phaseHead.colSpan=4;phaseHead.scope='rowgroup';
   const label=el('span',title);
   label.append(el('span',`有潜在贡献 ${count.positive} / ${count.records} 条`,'phase-count'));
   phaseHead.append(label,el('small',desc));phaseRow.append(phaseHead);body.append(phaseRow);
   if(!vals.length){
    const row=el('tr'),cell=el('td','当前无同口径贡献。');cell.colSpan=4;row.append(cell);body.append(row);
   }
   for(const [p,{lo,hi}] of vals){
    const row=el('tr'),pact=el('th',p),status=el('td');
    pact.scope='row';
    status.append(el('span',hi===0?'无新增':lo===hi?'定额':'条件上限','table-state'));
    row.append(el('td',phase[key]),pact,el('td',fmt(lo,hi),'layer-value'),status);
    body.append(row);
   }
   table.append(body);
  }
  const tableWrap=el('div',undefined,'table-scroll');
  tableWrap.tabIndex=0;tableWrap.setAttribute('role','region');tableWrap.setAttribute('aria-label','理论叠层汇总');
  tableWrap.append(table);out.append(tableWrap);
  const ds=el('details',undefined,'sublist');
  ds.open=true;ds.append(el('summary','逐干员依据与未满足条件'));
  for(const d of details){
   const o=ops[d.id],row=el('div');row.append(el('h3',o.name+' · '+(d.pending?'暂不可计算':phase[d.scope])+' · '+d.trigger),el('small',d.note));
   if(d.adjacent)row.append(el('small',(d.adjacent==='behind'?'正后':'正前')+'方：'+(d.front?ops[d.front].name:'没有干员')));
   if(d.cap)row.append(el('small','初始 / 精锐单盟约上限：'+d.cap.join(' / ')+' 层'));
   for(const c of d.contributions)row.append(el('small',c.p+' '+fmt(c.lo,c.hi)+' · '+c.reason));
   ds.append(row);
  }
  out.append(ds,el('p','口径：仅按当前场上阵型判定，默认无整备区与禁用盟约。不计算盟约自身产生的层数、联防、历史累计或实际战斗。','dim'));
 }
 for(const p of Object.keys(thresholds))if(pactMeta[p]?.condition!=='count_threshold_upward_golden')$('#filter').append(new Option(p,p));
 for(const [i,label] of roman.entries())if(i)$('#tier-filter').append(new Option(label+'阶',i));
 for(const job of new Set(operators.map(o=>o.job)))$('#job-filter').append(new Option(job,job));
 // Delegate roster drag events so rerendering the list never doubles handlers.
 $('#roster').addEventListener('dragstart',e=>{
  const id=e.target.closest('button[data-operator]')?.dataset.operator;
  if(id)startDrag(e,id);
 });
 $('#roster').addEventListener('dragend',()=>{dragId=null});
 $('#letters').append(...Array.from('ABCDEFGHI',c=>el('span',c)));
 $('#rows').append(...[1,2,3,4].map(r=>el('span',r)));
 board.tiles.forEach((row,y)=>row.forEach((t,x)=>{
  const b=btn('',()=>{
   const id=Model.occupant(plan,x,y);
   if(selected&&readyMove&&id!==selected){move(selected,x,y);return}
   if(id){choose(id,true);return}
   if(selected){move(selected,x,y);return}
   hint('先选择一名干员。');
  });
  b.id='tile-'+coord(x,y);
  b.addEventListener('dragstart',e=>{const id=Model.occupant(plan,x,y);if(id)startDrag(e,id)});
  b.addEventListener('dragover',e=>{if(dragId){e.preventDefault();e.dataTransfer.dropEffect='move'}});
  b.addEventListener('drop',e=>{e.preventDefault();const id=dragId;dragId=null;if(id)move(id,x,y)});
  b.addEventListener('dragend',()=>{dragId=null});
  tileButtons.push({b,x,y,t});$('#grid').append(b);
 }));
 $('#field-photo').src=media.field;
 $('#query').addEventListener('input',paintRoster);
 for(const key of ['#filter','#job-filter','#source-filter','#tier-filter','#sort'])$(key).addEventListener('change',paintRoster);
 const nameField=$('#plan-name');
 try{
  const savedName=localStorage.getItem(NAME_STORE);
  if(savedName&&!Presentation.validateName(savedName).errors.length){
   nameField.value=savedName;showValidationMessages('已恢复上次保存的方案名称。');
  }
 }catch{}
 nameField.addEventListener('blur',checkPlanName);
 nameField.addEventListener('input',()=>{nameField.removeAttribute('aria-invalid');showValidationMessages()});
 $('#save').addEventListener('click',()=>{
  // The old plan key and payload remain byte-for-byte the same shape.
  try{localStorage.setItem(STORE,JSON.stringify({map:board.id,plan}));hint('方案已保存在当前浏览器，刷新即可恢复。')}
  catch{hint('此浏览器阻止本地存储，未能保存方案。');return}
  const checked=checkPlanName();
  if(!checked.optionalBlank&&checked.errors.length){
   showValidationMessages(...checked.errors,'阵型已保存；无效名称未替换旧名称。');
   return;
  }
  try{
   if(checked.optionalBlank){localStorage.removeItem(NAME_STORE);return}
   localStorage.setItem(NAME_STORE,checked.name);nameField.value=checked.name;
   showValidationMessages('方案名称已保存。');
  }catch{showValidationMessages('阵型已保存，但名称未能保存。')}
 });
 const shareStatus=$('#share-status'),importFile=$('#import-file');
 if(location.pathname.startsWith('/demo/'))$('#shared-library').href='/library/#/materials';
 let pending=null,importTicket=0;
 function closeImport(){
  ++importTicket;pending=null;$('#import-preview').hidden=true;$('#apply-plan').disabled=true;
 }
 $('#export-plan').addEventListener('click',()=>{
  try{
   const share=PlanShare.snapshot(nameField.value.trim(),plan,board,ops,Model,Presentation);
   const url=URL.createObjectURL(new Blob([JSON.stringify(share,null,2)+'\n'],{type:'application/json'}));
   const a=el('a');a.href=url;a.download=(share.name||'围墙折线-战术方案')+'.json';
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
   shareStatus.textContent='已生成方案文件，可在共享中心投稿。';
  }catch(error){shareStatus.textContent=error.message}
 });
 $('#choose-plan').addEventListener('click',()=>importFile.click());
 importFile.addEventListener('change',async ()=>{
  const file=importFile.files[0];importFile.value='';
  if(!file)return;
  closeImport();const ticket=importTicket;
  try{
   if(!file.name.toLowerCase().endsWith('.json')||file.size>PlanShare.LIMIT)throw new Error('请选择 64 KiB 以内的 JSON 文件。');
   const share=PlanShare.validate(JSON.parse(await file.text()),board,ops,Model,Presentation);
   if(ticket!==importTicket)return;
   pending=share;
   $('#import-summary').textContent=(share.name||'未命名方案')+' · '+Object.keys(share.plan).length+' 名干员。应用会替换当前编辑中的阵型。';
   $('#apply-plan').disabled=false;$('#import-preview').hidden=false;
   shareStatus.textContent='格式和部署校验通过。当前部署尚未改动。';
  }catch(error){
   if(ticket===importTicket)shareStatus.textContent='未导入：'+(error instanceof SyntaxError?'JSON 格式无效。':error.message);
  }
 });
 $('#cancel-plan').addEventListener('click',()=>{closeImport();shareStatus.textContent='已取消；未改动当前阵型。'});
 $('#apply-plan').addEventListener('click',()=>{
  if(!pending)return;
  plan=pending.plan;nameField.value=pending.name;selected=null;readyMove=false;
  closeImport();stale();checkPlanName();render();
  shareStatus.textContent='已恢复导入的部署；需要保留请点击保存方案。';
 });
 $('#clear').addEventListener('click',()=>{plan={};selected=null;readyMove=false;stale();render();hint('已清空当前部署；保存后才会覆盖上次方案。')});
 $('#calc').addEventListener('click',renderResults);
 render();
 if(loaded)hint('已恢复上次保存的部署方案。');
})();
