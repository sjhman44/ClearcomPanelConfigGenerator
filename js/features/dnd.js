/* feature: dnd - drop .ccl/.xml/.json files on the page; drag keys on the drawing to swap (Alt/Ctrl = copy) */
(function(){
 const st=document.createElement("style");
 st.textContent=`#dropOv{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(10,12,14,.82);pointer-events:none}
#dropOv.on{display:flex}#dropOv div{border:3px dashed var(--amber,#f5a623);border-radius:16px;padding:40px 60px;color:#e8ecee;font:600 22px "Barlow Condensed",sans-serif;text-align:center;line-height:1.5}
#dropOv small{display:block;font-size:15px;opacity:.7}
#bp .key{touch-action:none}#bp .key.dnd-src{opacity:.55}#bp .key.dnd-t .lcd,#bp .key.dnd-t rect{stroke:var(--amber,#f5a623);stroke-width:3}
body.dnd-drag,body.dnd-drag .key{cursor:grabbing}`;
 document.head.appendChild(st);
 const ov=document.createElement("div");ov.id="dropOv";ov.innerHTML="<div>Drop a file to load it<small>.ccl / .xml config, or .json partyline list</small></div>";
 document.body.appendChild(ov);

 /* ---- file drop ---- */
 let depth=0;const hasFiles=e=>e.dataTransfer&&[...e.dataTransfer.types||[]].includes("Files");
 addEventListener("dragenter",e=>{if(hasFiles(e)){depth++;ov.classList.add("on")}});
 addEventListener("dragleave",e=>{if(hasFiles(e)&&--depth<=0){depth=0;ov.classList.remove("on")}});
 addEventListener("dragover",e=>{if(hasFiles(e)){e.preventDefault();e.dataTransfer.dropEffect="copy"}});
 addEventListener("drop",e=>{
  if(!hasFiles(e))return;e.preventDefault();depth=0;ov.classList.remove("on");
  const f=e.dataTransfer.files[0];if(!f)return;const n=f.name.toLowerCase();
  if(/\.(ccl|xml)$/.test(n))$("#im").onchange({target:{files:[f],value:""}});
  else if(n.endsWith(".json"))$("#pf").onchange({target:{files:[f],value:""}});
  else msg("Drop a .ccl or .xml config, or a .json partyline list.");
 });

 /* ---- key drag ---- */
 function tag(){document.querySelectorAll("#bp .key").forEach(g=>{g.__i=+g.dataset.i})}   // js/core/draw.js tags each key with data-i
 const _draw=drawBP;
 drawBP=function(){_draw.apply(this,arguments);tag();document.querySelectorAll("#bp .key").forEach(g=>g.addEventListener("pointerdown",down))};

 const clone=o=>o===undefined?undefined:JSON.parse(JSON.stringify(o));
 function xfer(a,b,copy){
  if(isRot()){const g=VP();
   const sw=(o,x,y)=>{const v=o[x],w=o[y];if(copy)o[y]=v;else{o[x]=w;o[y]=v}};
   const swx=(o,x,y)=>{const v=clone(o[x]),w=clone(o[y]);
    const put=(i,val)=>{if(val===undefined)delete o[i];else o[i]=val};
    put(y,v);if(!copy)put(x,w)};
   sw(g.l,a,b);sw(g.k,a,b);swx(g.lx,a,b);swx(g.kx,a,b)}
  else{const v=clone(keys[a]),w=clone(keys[b]);keys[b]=v||null;if(!copy)keys[a]=w||null}
  const nm=i=>isRot()?"channel "+(i+1):"key "+kn(i);
  refresh();msg((copy?"Copied ":"Swapped ")+nm(a)+(copy?" to ":" with ")+nm(b)+".")}

 let d=null;
 function keyAt(x,y){const e=document.elementFromPoint(x,y),g=e&&e.closest&&e.closest("#bp .key");return g&&g.__i>=0?g:null}
 function clear(){document.querySelectorAll("#bp .dnd-t,#bp .dnd-src").forEach(g=>g.classList.remove("dnd-t","dnd-src"))}
 function down(e){
  if(e.button>0||!e.isPrimary)return;const g=e.currentTarget;
  d={g,i:g.__i,x:e.clientX,y:e.clientY,on:false,t:null};
  addEventListener("pointermove",move);addEventListener("pointerup",up);addEventListener("pointercancel",cancel)}
 function move(e){
  if(!d)return;
  if(!d.on){if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<=6)return;d.on=true;d.g.classList.add("dnd-src");document.body.classList.add("dnd-drag")}
  const t=keyAt(e.clientX,e.clientY);
  document.querySelectorAll("#bp .dnd-t").forEach(x=>x.classList.remove("dnd-t"));
  d.t=t&&t!==d.g?t:null;if(d.t)d.t.classList.add("dnd-t")}
 function end(){removeEventListener("pointermove",move);removeEventListener("pointerup",up);removeEventListener("pointercancel",cancel);
  document.body.classList.remove("dnd-drag")}
 function cancel(){end();clear();d=null}
 function up(e){
  const s=d;end();d=null;if(!s||!s.on){return}
  clear();
  // a drag must not also fire a click (which would open the editor)
  const eat=ev=>{ev.stopPropagation();ev.preventDefault()};
  addEventListener("click",eat,{capture:true,once:true});setTimeout(()=>removeEventListener("click",eat,true),50);
  const t=keyAt(e.clientX,e.clientY);
  if(t&&t.__i!==s.i)xfer(s.i,t.__i,e.altKey||e.ctrlKey);
 }
 drawBP();
})();
