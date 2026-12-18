(async()=>{
const gate=document.querySelector('#gate'),base=location.href.split('#')[0].split('?')[0],key=location.hash.slice(1)||localStorage.getItem('yx-key')
gate.innerHTML='<img src="icon.png" width="84"><h1>高项研习</h1><p>正在打开题库…</p>'
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{})
function unlock(msg){
 gate.querySelector('p').textContent=msg
 gate.insertAdjacentHTML('beforeend','<input aria-label="学习码" placeholder="学习码" autocapitalize="none" spellcheck="false"><button class="btn">打开题库</button>')
 gate.querySelector('button').onclick=()=>{location.hash=gate.querySelector('input').value.trim().split('#').pop();location.reload()}
}
if(!key)return unlock('请扫描专属二维码，或输入学习码')
const get=async name=>{const r=await fetch(name);if(!r.ok)throw Error(name);return new Uint8Array(await r.arrayBuffer())}
let data
try{data=await get('library.dat')}catch{gate.querySelector('p').textContent='网络连接失败，请刷新重试';return}
let pack,aes
const decrypt=b=>crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},aes,b.slice(12))
try{
 aes=await crypto.subtle.importKey('raw',Uint8Array.from(atob(key.replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0)),'AES-GCM',false,['decrypt'])
 pack=await decrypt(data)
}catch{return unlock('请用最新的专属二维码打开')}
localStorage.setItem('yx-key',key)
const manifest=await (await fetch('manifest.webmanifest')).json()
manifest.start_url=base+'#'+key;manifest.scope=manifest.id=new URL('./',base).href
manifest.icons.forEach(icon=>icon.src=new URL(icon.src,base).href)
document.querySelector('link[rel=manifest]').href=URL.createObjectURL(new Blob([JSON.stringify(manifest)],{type:'application/manifest+json'}))
const {code,index}=await new Response(new Blob([pack]).stream().pipeThrough(new DecompressionStream('gzip'))).json()
let pending={},urls=new Map()
const load=async img=>{
 const [name,start,end]=index[img.dataset.page]
 try{
 const b=await(pending[name]??=get(name).finally(()=>delete pending[name]))
 const url=URL.createObjectURL(new Blob([await decrypt(b.slice(start,end))],{type:'image/png'}))
 if(img.isConnected){urls.set(img,url);img.src=url}else URL.revokeObjectURL(url)
 }catch{img.alt='原页暂未下载，请联网后重试';img.onclick=()=>load(img)}
}
const spy=new IntersectionObserver(rows=>rows.filter(r=>r.isIntersecting).forEach(({target})=>{spy.unobserve(target);load(target)}))
new MutationObserver(()=>{
 for(const [img,url] of urls)if(!img.isConnected){URL.revokeObjectURL(url);urls.delete(img)}
 document.querySelectorAll('img[data-page]:not([data-watched])').forEach(img=>{img.dataset.watched=1;spy.observe(img)})
}).observe(document.body,{childList:true,subtree:true})
const script=document.createElement('script');script.src=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
script.onload=()=>{gate.remove();URL.revokeObjectURL(script.src)}
document.body.append(script)
})().catch(()=>document.querySelector('#gate p').textContent='请使用新版 Safari 刷新重试')
