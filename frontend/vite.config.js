import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';
const target='http://127.0.0.1:'+ (process.env.TACTICAL_NODE_PORT||3000);
export default defineConfig({
 base:'/library/', plugins:[vue()],
 server:{host:'127.0.0.1',port:5173,fs:{allow:[fileURLToPath(new URL('./',import.meta.url)),fileURLToPath(new URL('../src/data/',import.meta.url))]},proxy:Object.fromEntries(['/api','/files','/art','/demo'].map(k=>[k,target]))}
});
