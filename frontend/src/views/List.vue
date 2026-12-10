<script setup>
import {computed,ref,watch,onMounted} from 'vue';
import {useRoute,useRouter} from 'vue-router';
import {useLibrary} from '../store.js';
import {CATEGORY} from '../state.js';
import MaterialGrid from '../components/MaterialGrid.vue';
const lib=useLibrary(),route=useRoute(),router=useRouter(),page=ref(1);
const pageSize=6,items=computed(()=>lib.filtered.slice((page.value-1)*pageSize,page.value*pageSize));
watch(()=>[lib.query,lib.category],()=>{page.value=1;lib.preserve()});
watch(()=>lib.filtered.length,n=>{if(page.value>Math.max(1,Math.ceil(n/pageSize)))page.value=1});
onMounted(()=>lib.loadList());
</script>
<template>
 <h1>全部方案</h1>
 <el-alert v-if="route.query.note==='invalid-id'" title="方案 ID 无效，已返回列表。" type="warning" :closable="false"/>
 <div class="filterbar">
  <label>搜索方案<el-input v-model="lib.query" clearable placeholder="方案名、干员或战术说明" maxlength="80"/></label>
  <label>按分类<el-select v-model="lib.category"><el-option label="全部分类" value=""/><el-option v-for="(label,key) in CATEGORY" :key="key" :label="label" :value="key"/></el-select></label>
  <el-button @click="lib.loadList()">刷新</el-button>
 </div>
 <p v-show="lib.listBusy" role="status">正在加载…</p>
 <div v-if="lib.listError"><el-alert :title="lib.listError" type="error" :closable="false"/><el-button @click="lib.loadList()">重试</el-button></div>
 <el-empty v-else-if="!lib.listBusy && !items.length" description="没有符合当前条件的方案。"/>
 <MaterialGrid v-else :items="items" @select="router.push({name:'detail',params:{id:$event}})"/>
 <el-pagination v-show="lib.filtered.length>pageSize" v-model:current-page="page" :page-size="pageSize" :total="lib.filtered.length" layout="prev, pager, next"/>
</template>
