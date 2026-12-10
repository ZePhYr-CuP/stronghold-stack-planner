import {readFileSync as read, writeFileSync as write, mkdirSync, cpSync, existsSync} from 'node:fs';
const json=p=>JSON.parse(read('src/data/'+p+'.json','utf8'));
const operators=json('operators');
const img=id=>'data:image/webp;base64,'+read('src/media/'+id+'.webp').toString('base64');
const keys=new Set(['field', ...operators.map(o=>o.portrait ?? o.id)]);
const data={operators,board:json('map'),thresholds:json('pacts'),pactMeta:json('pact-meta'),media:Object.fromEntries([...keys].map(k=>[k,img(k)]))};
const html=read('src/index.html','utf8');
const dataTag='<script src="../dist/web/data.js"></script>';
const labTag='href="lab/index.html"';
const assets=['style.css','model.js','presentation.js','plan-share.js','app.js'];
const jsData='const Data='+JSON.stringify(data)+';';
const inlineScript=code=>'<script>'+code+'</script>';

mkdirSync('dist/web',{recursive:true});
// The online entry actually links to CSS and executes the same source files.
for(const asset of assets)write('dist/web/'+asset,read('src/'+asset));
write('dist/web/data.js',jsData);
write('dist/web/index.html',html.replace(dataTag,'<script src="data.js"></script>').replace(labTag,'href="../lab/index.html"'));
// Preserve the previous double-click entry; no CSS, JS, images or data are fetched.
let offline=html.replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('src/style.css','utf8')+'</style>')
 .replace(dataTag,()=>inlineScript(jsData));
for(const file of assets.slice(1))offline=offline.replace('<script src="'+file+'"></script>',()=>inlineScript(read('src/'+file,'utf8')));
write('dist/index.html',offline);
if(existsSync('src/lab/index.html'))cpSync('src/lab','dist/lab',{recursive:true});
