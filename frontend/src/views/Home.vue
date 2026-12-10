<script setup>
import {onMounted} from 'vue';
import {useRouter} from 'vue-router';
import {useLibrary} from '../store.js';
import MaterialGrid from '../components/MaterialGrid.vue';
const lib=useLibrary(),router=useRouter();
onMounted(()=>lib.loadList());
</script>
<template>
 <section class="hero"><div><p class="eyebrow">部署 / 投稿 / 复盘</p><h1>把阵型交给下一位博士</h1><p>分享围墙折线部署。下载 JSON 后，可回到原战术实验室导入、继续调整。</p><div class="action-row"><RouterLink class="linkbtn primary" to="/materials/list">浏览 {{ lib.items.length }} 份方案</RouterLink><RouterLink class="linkbtn" to="/materials/draft">准备投稿</RouterLink></div></div><img :src="'/art/field.webp'" alt="围墙折线场地原图"></section>
 <h2>最近投稿</h2>
 <p v-if="lib.listBusy" role="status">正在连接资料目录…</p>
 <div v-else-if="lib.listError"><el-alert :title="lib.listError" type="error" :closable="false"/><el-button @click="lib.loadList()">重试</el-button></div>
 <el-empty v-else-if="!lib.items.length" description="资料库还空着，可以投稿第一份方案。"/>
 <MaterialGrid v-else :items="lib.items.slice(0,3)" @select="router.push({name:'detail',params:{id:$event}})"/>
</template>
