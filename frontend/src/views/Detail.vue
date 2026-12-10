<script setup>
import {ref,watch,onBeforeUnmount} from 'vue';
import {useRoute} from 'vue-router';
import {useLibrary} from '../store.js';
import MaterialDetail from '../components/MaterialDetail.vue';
const route=useRoute(),lib=useLibrary(),show=ref(false),image=ref('');
let controller=null;
function refresh(){
 controller?.abort();
 controller=new AbortController();
 lib.loadDetail(route.params.id,controller.signal);
}
watch(()=>route.params.id,id=>{if(typeof id==='string' && route.name==='detail')refresh()},{immediate:true});
onBeforeUnmount(()=>controller?.abort());
</script>
<template>
 <RouterLink class="back" to="/materials/list">返回方案列表</RouterLink>
 <p v-if="lib.detailBusy" role="status">正在读取方案…</p>
 <div v-else-if="lib.detailError"><el-alert :title="lib.detailError" type="error" :closable="false"/><el-button @click="refresh">重试</el-button></div>
 <MaterialDetail v-else-if="lib.selected" :item="lib.selected" @preview="file=>{image=file.previewUrl;show=true}"/>
 <el-dialog v-model="show" title="地图截图"><img class="dialog-image" :src="image" alt="上传的地图截图"></el-dialog>
</template>
