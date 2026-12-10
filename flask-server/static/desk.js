// The Vue draft arrives as a fragment, never as part of an HTTP request URL.
const form=document.querySelector('form[data-draft-prefill]');
if(form&&location.hash.startsWith('#prefill=')){
 try{
  const value=JSON.parse(decodeURIComponent(location.hash.slice(9)));
  if(typeof value.name==='string'&&value.name.length<=48)form.elements.name.value=value.name;
  if(typeof value.tactics==='string'&&value.tactics.length<=1200)form.elements.tactics.value=value.tactics;
  if([...form.elements.category.options].some(o=>o.value===value.category))form.elements.category.value=value.category;
 }catch{}
 history.replaceState(null,'',location.pathname+location.search);
}

const coreSearch=document.getElementById('core-search');
coreSearch?.addEventListener('input',()=>{
 const q=coreSearch.value.trim().toLocaleLowerCase();
 for(const row of document.querySelectorAll('#core-roster [data-operator]')){
  row.hidden=!row.querySelector('input').checked&&!row.dataset.operator.toLocaleLowerCase().includes(q);
 }
});
