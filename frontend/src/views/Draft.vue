<script setup>
import {computed,reactive,ref,onUnmounted} from 'vue';
import {onBeforeRouteLeave} from 'vue-router';
import {CATEGORY,DRAFT_KEY,MAP_ID,readLocal,saveLocal,submitURL} from '../state.js';
const original=readLocal(DRAFT_KEY,{});
const values=reactive({name:typeof original.name==='string'?original.name:'',map:MAP_ID,category:Object.hasOwn(CATEGORY,original.category)?original.category:'general',tactics:typeof original.tactics==='string'?original.tactics:''});
const saved=ref(JSON.stringify(values)),form=ref(null),toast=ref('');
const dirty=computed(()=>JSON.stringify(values)!==saved.value);
const text=(max,msg)=>({validator:(_rule,value,done)=>typeof value==='string'&&value.trim().length>0&&value.trim().length<=max?done():done(new Error(msg)),trigger:['blur','change']});
const rules={name:[text(48,'填写 1 到 48 字的方案名称。')],map:[{required:true,message:'请选择地图。'}],category:[{required:true,message:'请选择分类。'}],tactics:[text(1200,'填写 1 到 1200 字的战术说明。')]};
let timer;
function flash(message){clearTimeout(timer);toast.value=message;timer=setTimeout(()=>{toast.value=''},2800)}
async function checkpoint(open=false){
 if(!await form.value.validate().catch(()=>false))return;
 const payload={name:values.name.trim(),map:values.map,category:values.category,tactics:values.tactics.trim()};
 const persisted=saveLocal(DRAFT_KEY,payload);
 if(persisted)saved.value=JSON.stringify(values);
 flash(persisted?'草稿已保存在本机；尚未投稿。':'此浏览器不允许保存草稿。');
 if(open)window.location.assign(submitURL+'#prefill='+encodeURIComponent(JSON.stringify(payload)));
}
onBeforeRouteLeave(()=>!dirty.value||window.confirm('投稿草稿尚未保存，确定离开？'));
onUnmounted(()=>clearTimeout(timer));
</script>
<template>
 <h1>准备投稿</h1><p class="dim">先在本地保存文字草稿。继续后会预填 Flask 投稿表单，你仍需选择已部署的核心干员和上传文件。</p>
 <el-form ref="form" class="detail-panel draft" label-position="top" :model="values" :rules="rules" @submit.prevent="checkpoint(false)">
  <el-form-item label="方案名称" prop="name"><el-input v-model="values.name" maxlength="48"/></el-form-item>
  <el-form-item label="地图" prop="map"><el-select v-model="values.map"><el-option label="围墙折线 · 场地 1" :value="MAP_ID"/></el-select></el-form-item>
  <el-form-item label="分类" prop="category"><el-select v-model="values.category"><el-option v-for="(label,key) in CATEGORY" :key="key" :label="label" :value="key"/></el-select></el-form-item>
  <el-form-item label="战术说明" prop="tactics"><el-input v-model="values.tactics" type="textarea" :rows="4" maxlength="1200"/></el-form-item>
  <div class="action-row"><el-button native-type="submit">保存本地草稿</el-button><el-button type="primary" @click="checkpoint(true)">继续到 Flask 投稿室</el-button></div>
  <p v-show="toast" role="status">{{ toast }}</p>
 </el-form>
</template>
