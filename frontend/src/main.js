import {createApp} from 'vue';
import {createPinia} from 'pinia';
import {ElAlert,ElButton,ElCard,ElDialog,ElEmpty,ElForm,ElFormItem,ElInput,ElOption,ElPagination,ElSelect,ElTag} from 'element-plus';
import 'element-plus/dist/index.css';
import 'element-plus/theme-chalk/dark/css-vars.css';
import './style.css';
import {router} from './router.js';
import App from './App.vue';

const app=createApp(App);
for(const component of [ElAlert,ElButton,ElCard,ElDialog,ElEmpty,ElForm,ElFormItem,ElInput,ElOption,ElPagination,ElSelect,ElTag])app.component(component.name,component);
app.use(createPinia()).use(router).mount('#app');
