import {createRouter,createWebHashHistory} from 'vue-router';
import Home from './views/Home.vue';
import List from './views/List.vue';
import Detail from './views/Detail.vue';
import Files from './views/Files.vue';
import Draft from './views/Draft.vue';
import {validMaterialId} from './state.js';
export const router=createRouter({history:createWebHashHistory(import.meta.env.BASE_URL),routes:[
 {path:'/',redirect:'/materials'},
 {path:'/materials',name:'home',component:Home},
 {path:'/materials/list',name:'list',component:List},
 {path:'/materials/files',name:'files',component:Files},
 {path:'/materials/draft',name:'draft',component:Draft},
 {path:'/materials/:id',name:'detail',component:Detail},
 {path:'/:pathMatch(.*)*',redirect:'/materials'}
]});
router.beforeEach(to=>{
 if(to.name==='detail'&&!validMaterialId(to.params.id))return {name:'list',query:{note:'invalid-id'}};
 return true;
});
