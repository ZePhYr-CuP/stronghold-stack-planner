<script setup>
import {CATEGORY,OP_NAMES} from '../state.js';
defineProps({items:{type:Array,required:true}});
const emit=defineEmits(['select']);
</script>
<template>
 <div class="cards">
  <el-card v-for="m in items" :key="m.id" shadow="never">
   <img class="cover" :src="m.files.image?.previewUrl || '/art/field.webp'" :alt="m.mapName">
   <div class="card-line"><el-tag size="small">{{ CATEGORY[m.category] || m.category }}</el-tag><span>{{ m.count }} 人部署</span></div>
   <h2>{{ m.name }}</h2><p>{{ m.mapName }}</p>
   <div class="portraits"><img v-for="key in m.coreIds" :key="key" :src="'/art/'+key+'.webp'" :alt="OP_NAMES[key]" :title="OP_NAMES[key]"></div>
   <p class="excerpt">{{ m.tactics }}</p>
   <el-button @click="emit('select',m.id)">查看方案</el-button>
  </el-card>
 </div>
</template>
