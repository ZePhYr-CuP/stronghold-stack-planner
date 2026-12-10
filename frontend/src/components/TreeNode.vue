<script setup>
defineProps({node:{type:Object,required:true},open:{type:Set,required:true},active:{type:String,default:''}});
const emit=defineEmits(['toggle','select']);
</script>
<template>
 <li>
  <button v-if="node.type==='folder'" class="tree-button" type="button" :aria-expanded="open.has(node.id)" @click="emit('toggle',node.id)">
   <span aria-hidden="true">{{ open.has(node.id) ? '▾' : '▸' }}</span> {{ node.name }}
  </button>
  <button v-else class="tree-button" type="button" :aria-pressed="active===node.id" @click="emit('select',node.id)">
   <span aria-hidden="true">◈</span> {{ node.name }} <small>{{ node.size }} B</small>
  </button>
  <ul v-if="node.type==='folder' && node.children?.length" v-show="open.has(node.id)" class="tree-list">
   <TreeNode v-for="child in node.children" :key="child.id" :node="child" :open="open" :active="active" @toggle="emit('toggle',$event)" @select="emit('select',$event)"/>
  </ul>
 </li>
</template>
