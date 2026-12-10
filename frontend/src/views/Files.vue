<script setup>
import {computed,onMounted,onUnmounted,shallowRef,watch,nextTick} from 'vue';
import {useRoute,useRouter} from 'vue-router';
import {useLibrary} from '../store.js';
import {restoreTree,indexTree} from '../state.js';
import TreeNode from '../components/TreeNode.vue';
const lib=useLibrary(),route=useRoute(),router=useRouter();
const view=shallowRef({file:null,open:new Set(['materials'])});
const active=computed(()=>view.value.file?.id||'');
const invalid=computed(()=>Boolean(lib.tree&&route.query.file&&!view.value.file));
function restore(){if(route.name==='files')view.value=restoreTree(lib.tree,route.query)}
function hashChanged(){nextTick(restore)}
async function setState(file,open){
 await router.replace({name:'files',query:{file:file||undefined,open:[...open].filter(k=>k!=='materials')}});
}
function toggle(id){
 if(id==='materials')return;
 const open=new Set(view.value.open),closing=open.has(id);
 if(closing)open.delete(id);else open.add(id);
 setState(closing&&active.value.startsWith(id+'/')?null:active.value,open);
}
function select(id){
 if(indexTree(lib.tree).files.has(id))setState(id,view.value.open);
}
watch(()=>[lib.tree,route.fullPath],restore,{immediate:true});
onMounted(()=>{window.addEventListener('hashchange',hashChanged);lib.loadTree()});
onUnmounted(()=>window.removeEventListener('hashchange',hashChanged));
</script>
<template>
 <h1>文件浏览器</h1><p class="dim">文件树来自本地资料目录。分享当前地址可恢复文件选中和展开状态。</p>
 <p v-if="lib.treeBusy" role="status">正在读取目录…</p>
 <div v-else-if="lib.treeError"><el-alert :title="lib.treeError" type="error" :closable="false"/><el-button @click="lib.loadTree()">重试</el-button></div>
 <div v-else-if="lib.tree" class="tree-layout">
  <aside class="detail-panel"><h2>{{ lib.tree.name }}</h2><p v-if="!lib.tree.children.length">还没有附件。</p>
   <ul class="tree-list root-list"><TreeNode v-for="node in lib.tree.children" :key="node.id" :node="node" :open="view.open" :active="active" @toggle="toggle" @select="select"/></ul>
  </aside>
  <section class="detail-panel" aria-label="选中文件">
   <el-alert v-if="invalid" title="这个文件已不在目录中，请重新选择。" type="warning" :closable="false"/>
   <div v-show="!!view.file" v-if="view.file">
    <h2>{{ view.file.name }}</h2><p>{{ view.file.size }} 字节</p>
    <img v-if="view.file.kind==='image'" class="dialog-image" :alt="view.file.name" :src="view.file.previewUrl">
    <div class="action-row"><a v-if="view.file.kind==='report'" class="linkbtn" :href="view.file.previewUrl" target="_blank" rel="noopener noreferrer">新标签预览 PDF</a><a class="linkbtn primary" :href="view.file.downloadUrl" download>下载文件</a><a v-if="view.file.kind==='plan'" class="linkbtn" href="/demo/">去布阵页导入</a></div>
   </div>
   <p v-else>从左侧选择文件。</p>
  </section>
 </div>
</template>
