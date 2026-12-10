<script setup>
import {CATEGORY,OP_NAMES} from '../state.js';
defineProps({item:{type:Object,required:true}});
const emit=defineEmits(['preview']);
</script>
<template>
 <article class="detail-panel">
  <img class="hero-image" :src="item.files.image?.previewUrl || '/art/field.webp'" :alt="item.mapName">
  <div class="card-line"><el-tag>{{ CATEGORY[item.category] || item.category }}</el-tag><span>{{ item.mapName }} · {{ item.count }} 人</span></div>
  <h1>{{ item.name }}</h1>
  <div class="portraits"><span v-for="id in item.coreIds" :key="id"><img :src="'/art/'+id+'.webp'" :alt="OP_NAMES[id]"> {{ OP_NAMES[id] }}</span></div>
  <p class="tactics">{{ item.tactics }}</p>
  <div class="action-row" aria-label="附件状态"><el-tag v-for="file in item.files" :key="file.kind" type="success" size="small">{{ file.name }} · 已上传</el-tag></div>
  <div class="action-row">
   <a class="linkbtn primary" :href="item.files.plan.downloadUrl" download>下载阵型 JSON</a>
   <a class="linkbtn" href="/demo/">去布阵页导入</a>
   <el-button v-if="item.files.image" @click="emit('preview',item.files.image)">预览截图</el-button>
   <a v-if="item.files.report" class="linkbtn" :href="item.files.report.previewUrl" target="_blank" rel="noopener noreferrer">预览 PDF</a>
   <a v-if="item.files.report" class="linkbtn" :href="item.files.report.downloadUrl" download>下载 PDF</a>
  </div>
 </article>
</template>
