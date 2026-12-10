import {defineStore} from 'pinia';
import axios from 'axios';
import {CATEGORY,PREF_KEY,filterMaterials,readLocal,saveLocal} from './state.js';
const client=axios.create({timeout:6500});
const message=e=>e.response?.data?.error||(e.response?.status===404?'方案不存在。':'无法连接本地资料服务。请检查 3000 端口后重试。');
export const useLibrary=defineStore('library',{
 state:()=>{
  const pref=readLocal(PREF_KEY,{});
  return {items:[],selected:null,tree:null,query:typeof pref.query==='string'?pref.query:'',
   category:Object.hasOwn(CATEGORY,pref.category)?pref.category:'',recent:typeof pref.recent==='string'?pref.recent:'',
   listBusy:false,detailBusy:false,treeBusy:false,listError:'',detailError:'',treeError:''};
 },
 getters:{filtered:s=>filterMaterials(s.items,s.query,s.category)},
 actions:{
  preserve(){saveLocal(PREF_KEY,{query:this.query,category:this.category,recent:this.recent})},
  async loadList(){
   this.listBusy=true;this.listError='';
   try{this.items=(await client.get('/api/materials')).data.materials}catch(e){this.listError=message(e)}
   finally{this.listBusy=false}
  },
  async loadDetail(id,signal){
   this.detailBusy=true;this.selected=null;this.detailError='';
   try{const {data}=await client.get('/api/materials/'+id,{signal});
    if(!signal?.aborted){this.selected=data;this.recent=id;this.preserve()}
   }catch(e){if(!signal?.aborted)this.detailError=message(e)}
   finally{if(!signal?.aborted)this.detailBusy=false}
  },
  async loadTree(){
   this.treeBusy=true;this.treeError='';
   try{this.tree=(await client.get('/api/tree')).data.tree}catch(e){this.treeError=message(e)}
   finally{this.treeBusy=false}
  }
 }
});
