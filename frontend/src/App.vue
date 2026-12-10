<script setup>
import {submitURL} from './state.js';
</script>
<template>
 <div class="page">
  <header class="top"><div><p class="eyebrow">卫戍协议 / 围墙折线 / 场地 1</p><p class="brand">战术方案共享中心</p></div><a class="linkbtn" href="/demo/">回到布阵</a></header>
  <nav aria-label="资料库导航"><RouterLink to="/materials">概览</RouterLink><RouterLink to="/materials/list">全部方案</RouterLink><RouterLink to="/materials/files">文件树</RouterLink><RouterLink to="/materials/draft">投稿草稿</RouterLink><a :href="submitURL">Flask 投稿室</a></nav>
  <main><RouterView/></main>
  <footer>本地资料库。仅发布到本机共享目录，不进行云同步。</footer>
 </div>
</template>
