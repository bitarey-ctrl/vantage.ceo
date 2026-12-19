
/* VANTAGE decision assistant: the Orbit character parked in the corner of the main app.
 * Reads the account state client.js already loaded (global `state`); makes no requests of its own
 * except the model file. Shows open decisions by deadline and the most urgent outside change. */
(function(){
'use strict';
async function orbit(canvas,bytes){
 const g=canvas.getContext('webgl',{alpha:true,antialias:true})
 if(!g)throw Error('WebGL unavailable')
 const len=new DataView(bytes).getUint32(12,true),d=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,len)))
 function read(i){let a=d.accessors[i],b=d.bufferViews[a.bufferView],T=a.componentType===5123?Uint16Array:Float32Array;return new T(bytes,28+len+b.byteOffset,b.byteLength/T.BYTES_PER_ELEMENT)}
 const program=g.createProgram()
 function shader(type,src){let s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(program,s);g.deleteShader(s)}
 const view=d.bufferViews[d.images[0].bufferView]
 // createImageBitmap keeps the texture inside the page's CSP (no blob: image source needed)
 const image=await createImageBitmap(new Blob([new Uint8Array(bytes,28+len+view.byteOffset,view.byteLength)],{type:'image/jpeg'}))
 const tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex)
 for(const p of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,p,g.CLAMP_TO_EDGE)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image)
 shader(g.VERTEX_SHADER,`attribute vec3 p,a,b;
 attribute vec3 uv; varying vec3 tint; varying vec2 coord;
 uniform vec3 shift,motion;
 void main(){
 vec3 q=p+a*max(0.,motion.x)+b*max(0.,-motion.x)+shift;
 float r=motion.y,s=motion.z;
 mat3 R=mat3(cos(r),0.,-sin(r),0.,1.,0.,sin(r),0.,cos(r))*mat3(cos(s),sin(s),0.,-sin(s),cos(s),0.,0.,0.,1.);
 coord=uv.xy;tint=uv;gl_Position=vec4((R*q)*vec3(.65,.65,-.65),1.);}`)
 shader(g.FRAGMENT_SHADER,`precision highp float; varying vec2 coord;uniform sampler2D ruby; varying vec3 tint; uniform float black;
 void main(){vec4 r=texture2D(ruby,coord);r.rgb=vec3(min(1.,r.r*1.02),r.g*.62,r.b*.6);gl_FragColor=black>0.5?vec4(pow(tint,vec3(0.454545)),1.):r;}`)
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
 g.useProgram(program);g.enable(g.DEPTH_TEST)
 const U=x=>g.getUniformLocation(program,x),buffers=[]
 function buf(i,type){let b=g.createBuffer();buffers.push(b);g.bindBuffer(type,b);g.bufferData(type,read(i),g.STATIC_DRAW);return b}
 const anim=d.animations[0],draws=d.nodes.map((node,j)=>{
 let q=d.meshes[j].primitives[0],o=q.attributes,T=q.targets||[]
 let attrs=[o.POSITION,o.TEXCOORD_0??o.COLOR_0,...T.map(x=>x.POSITION)].map(i=>buf(i,g.ARRAY_BUFFER))
 let idx=buf(q.indices,g.ELEMENT_ARRAY_BUFFER),ch=anim.channels.find(x=>x.target.node===j),data=ch&&read(anim.samplers[ch.sampler].output)
 return f=>{
 for(let i=0;i<4;i++){let l=g.getAttribLocation(program,['p','uv','a','b'][i]);if(attrs[i]){g.bindBuffer(g.ARRAY_BUFFER,attrs[i]);g.enableVertexAttribArray(l);g.vertexAttribPointer(l,i===1&&!q.material?2:3,g.FLOAT,false,0,0)}else g.disableVertexAttribArray(l)}
 let k=Math.floor(f),a=f-k,val=path=>ch?.target.path===path?[0,1,2].map(i=>data[k*3+i]*(1-a)+data[k*3+i+3]*a):null
 g.uniform1f(U('black'),q.material);g.uniform3fv(U('shift'),val('translation')||node.translation||[0,0,0])
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,idx);g.drawElements(g.TRIANGLES,d.accessors[q.indices].count,g.UNSIGNED_SHORT,0)
 }})
 function render(seconds,yaw=0,roll=0,surge=0){
 g.viewport(0,0,canvas.width,canvas.height);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
 g.uniform3f(U('motion'),Math.max(-1,Math.min(1,Math.sin(seconds*Math.PI/2)*.75+surge)),yaw,roll);draws.forEach(fn=>fn(seconds*16%64))}
 render.dispose=()=>{buffers.forEach(b=>g.deleteBuffer(b));g.deleteTexture(tex);g.deleteProgram(program)}
 return render
}


const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const el=(tag,attrs,html)=>{const n=document.createElement(tag);for(const k in attrs)n.setAttribute(k,attrs[k]);if(html!=null)n.innerHTML=html;return n};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const live=()=>{try{return typeof state!=='undefined'&&state&&Array.isArray(state.decisions)?state:null}catch{return null}};
const daysLeft=iso=>{if(!iso)return null;const t=Date.parse(iso);if(isNaN(t))return null;return Math.ceil((t-Date.now())/864e5)};
const dueText=n=>n==null?'No date':n<0?'Overdue':n===0?'Due today':n===1?'1 day left':n+' days left';
const URG={act_this_week:0,decide_this_month:1,watch:2};
function read(){
 const s=live();if(!s)return null;
 const open=s.decisions.filter(d=>d.status==='open').sort((a,b)=>{const x=daysLeft(a.deadline),y=daysLeft(b.deadline);return (x??1e9)-(y??1e9)});
 const sig=(s.signals||[]).filter(x=>!(s.signalPreferences?.[x.id]?.dismissed)).sort((a,b)=>(URG[a.urgency]??3)-(URG[b.urgency]??3))[0]||null;
 return {open,sig};
}
let canvas,hit,panel,bubble,root,paint=null,open=false,hover=false;
function build(){
 root=el('div',{class:'vx-assist'});
 canvas=el('canvas',{class:'vx-assist-canvas',width:'480',height:'480','aria-hidden':'true'});
 bubble=el('div',{class:'vx-assist-bubble','aria-hidden':'true'});
 hit=el('button',{class:'vx-assist-hit',type:'button','aria-label':'Your decisions right now','aria-expanded':'false','aria-controls':'vx-assist-panel'});
 panel=el('div',{class:'vx-assist-panel',id:'vx-assist-panel',role:'dialog','aria-labelledby':'vx-assist-title',hidden:''});
 root.append(canvas,bubble,hit,panel);document.body.appendChild(root);
 hit.addEventListener('mouseenter',()=>hover=true);hit.addEventListener('mouseleave',()=>hover=false);
 hit.addEventListener('click',()=>setOpen(!open));
 panel.addEventListener('click',e=>{if(e.target.closest('[data-assist-close]'))setOpen(false,true);else if(e.target.closest('a'))setOpen(false)});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&open)setOpen(false,true)});
 document.addEventListener('pointerdown',e=>{if(open&&!root.contains(e.target))setOpen(false)});
 addEventListener('hashchange',route);route();
}
function route(){root.hidden=/^#advisor/.test(location.hash);if(root.hidden&&open)setOpen(false)}
function fill(){
 const r=read();
 if(!r){panel.innerHTML='<p class="vx-assist-lead">Opening your workspace…</p>';return}
 const {open:list,sig}=r,n=list.length,first=list[0],fd=first?daysLeft(first.deadline):null;
 const lead=n?`You have ${n} open decision${n===1?'':'s'}.`+(fd!=null?` The nearest is ${dueText(fd).toLowerCase()}.`:''):'No open decisions right now.';
 panel.innerHTML=`<button class="vx-assist-close" type="button" data-assist-close aria-label="Close">×</button>
<p class="vx-assist-kicker">Right now</p><h2 id="vx-assist-title">Your decisions</h2><p class="vx-assist-lead">${esc(lead)}</p>
${n?`<ul class="vx-assist-list">${list.slice(0,4).map(d=>{const k=daysLeft(d.deadline);return `<li><a href="#decisions/${encodeURIComponent(d.id)}"><span>${esc(d.title)}</span><span class="vx-assist-due${k!=null&&k<7?' is-soon':''}">${esc(dueText(k))}</span></a></li>`}).join('')}</ul>`:''}
${n>4?`<a class="vx-assist-more" href="#decisions">All ${n} decisions</a>`:''}
${sig?`<p class="vx-assist-kicker">Changed around you</p><a class="vx-assist-signal" href="#signals/${encodeURIComponent(sig.id)}">${esc(sig.title)}</a>`:''}`;
}
let returnFocus=null;
function setOpen(v,restore){open=v;hit.setAttribute('aria-expanded',String(v));
 if(v){fill();panel.hidden=false;bubbleUntil=0;returnFocus=document.activeElement;requestAnimationFrame(()=>panel.classList.add('is-open'))}
 else{panel.classList.remove('is-open');setTimeout(()=>{if(!open)panel.hidden=true},200);if(restore)hit.focus()}}
let bubbleUntil=0;
function greet(){
 let seen=false;try{seen=sessionStorage.getItem('vx-assist-greeted')==='1';sessionStorage.setItem('vx-assist-greeted','1')}catch{}
 if(seen)return;const r=read();if(!r||!r.open.length)return;
 const d=daysLeft(r.open[0].deadline);
 bubble.textContent=`${r.open.length} decision${r.open.length===1?'':'s'} open.`+(d!=null?` One is ${dueText(d).toLowerCase()}.`:'');
 bubbleUntil=performance.now()+7000;
}
let t=0,last=performance.now(),py=null,vy=0,sx=1,sy=1,greetAt=0;
function frame(now){
 const dt=Math.min(.045,(now-last)/1000);last=now;const still=reduce.matches;if(!still)t+=dt;
 const W=innerWidth,H=innerHeight,size=W<640?84:116,gap=W<640?12:20;
 const sinceGreet=now-(bubbleUntil-7000),hop=!still&&bubbleUntil&&sinceGreet>0&&sinceGreet<2500?Math.max(0,Math.sin(sinceGreet/180))*Math.exp(-sinceGreet/900)*16:0;
 const ty=H-size-gap-(still?0:Math.sin(t*1.6)*4)-hop;
 if(py==null||still)py=ty;const ny=py+(ty-py)*(1-Math.exp(-6*dt));vy=(ny-py)/Math.max(dt,.001);py=ny;
 const speed=Math.min(1,Math.abs(vy)/300),surge=still?0:speed*.6+(hover?.35:0);
 const st=1+speed*.12,sq=1-speed*.08;sx+=(sq-sx)*.2;sy+=(st-sy)*.2;
 const x=W-size-gap;
 canvas.style.width=size+'px';canvas.style.transform=`translate(${x}px,${py}px) scale(${sx},${sy})`;
 hit.style.width=hit.style.height=Math.round(size*.72)+'px';hit.style.transform=`translate(${x+size*.14}px,${py+size*.14}px)`;
 panel.style.bottom=(size+gap+12)+'px';panel.style.right=gap+'px';
 const show=!open&&now<bubbleUntil;bubble.classList.toggle('is-shown',show);bubble.style.bottom=(size*.7+gap)+'px';bubble.style.right=(size+gap+4)+'px';
 if(paint&&!document.hidden)paint(t,.05*Math.sin(t*.8),.06*Math.sin(t*1.57),surge);
 requestAnimationFrame(frame);
}
async function start(){
 build();
 // wait for client.js to load the account, then greet once per session
 const wait=setInterval(()=>{if(live()){clearInterval(wait);greet()}},400);setTimeout(()=>clearInterval(wait),20000);
 requestAnimationFrame(frame);
 try{const res=await fetch('/comparison/orbit.glb?v=1',{cache:'force-cache'});if(!res.ok)throw Error('model');paint=await orbit(canvas,await res.arrayBuffer())}
 catch{root.classList.add('is-fallback')}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
