/* feature: labels - "Display label length" settings, long-label warnings, and a "show labels as the panel will" drawing mode */
(function(){
 const KEY="ccLabelLimits",TKEY="ccLabelAsPanel",NAMES={vpanel:"VPanel",fsii:"FSII",fse:"FSE"};
 let lim={vpanel:10,fsii:10,fse:10},asPanel=false;
 const clampN=v=>{v=Math.floor(+v);return v>=1&&v<=60?v:10};
 try{const o=JSON.parse(localStorage.getItem(KEY)||"{}");for(const k in lim)if(o[k]!=null)lim[k]=clampN(o[k]);asPanel=localStorage.getItem(TKEY)==="1"}catch(e){}
 const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(lim));localStorage.setItem(TKEY,asPanel?"1":"0")}catch(e){}};
 const st=document.createElement("style");
 st.textContent=`.lbset{margin:0 0 14px;padding:10px 12px;border:1px solid var(--line);border-radius:6px;background:var(--card)}
.lbset .lbrow{display:flex;gap:16px;margin:8px 0}.lbset .hint{margin:0}.lbset label{display:flex;flex-direction:column;font-size:13px;color:var(--mute)}.lbset input{width:70px}
#teTable input.nm.lbwarn{border-color:var(--amber);background:#2a2218}#lbNote{display:block;color:var(--amber);font-size:13px;margin-top:4px}#lbAs{margin:-8px 0 14px}`;
 document.head.appendChild(st);
 const set=document.createElement("details");set.className="lbset";set.id="lbSet";
 set.innerHTML='<summary><b>Display label length</b></summary><div class="lbrow">'+Object.keys(NAMES).map(k=>`<label>${NAMES[k]}<input type="number" min="1" max="60" id="lb_${k}" value="${lim[k]}"></label>`).join("")+
  '</div><p class="hint">Number of characters each panel shows for a label. These are adjustable because they vary by device and firmware; check your hardware and set what you see.</p>';
 {const adv=document.querySelector("main details:not([id]) .fields");adv?adv.after(set):$("#tedit").after(set)}
 const as=document.createElement("label");as.className="chk";as.id="lbAs";as.innerHTML='<input type="checkbox" id="lbAsCb"> Show labels as the panel will';
 $("#hint").after(as);$("#lbAsCb").checked=asPanel;
 const cut=(s,n)=>String(s).slice(0,n),minLim=()=>Math.min(lim.vpanel,lim.fsii,lim.fse);
 function markTE(){
  document.querySelectorAll("#teTable tbody tr").forEach(tr=>{const b=tr.querySelector("input.nm");if(!b)return;
   const v=b.value,bad=Object.keys(NAMES).filter(k=>v.length>lim[k]);b.classList.toggle("lbwarn",bad.length>0);
   if(bad.length)b.title="Too long for "+bad.map(k=>`${NAMES[k]} (${lim[k]}): "${cut(v,lim[k])}"`).join(", ")+". The panel cuts it off after that many characters.";
   else b.removeAttribute("title")})}
 const tgBox=$("#tgl").parentElement,note=document.createElement("small");note.id="lbNote";note.hidden=true;tgBox.appendChild(note);
 const fullAt=i=>isRot()?labelOf(VP().l[i]||VP().k[i]):(keys[i]&&keys[i].t?labelOf(keys[i].t):"");
 function markEd(){
  let v="";if(sel>=0)v=fullAt(sel);
  const n=lim[cur];if(v&&v.length>n){note.hidden=false;note.textContent=`Shows on this panel as "${cut(v,n)}".`}else{note.hidden=true;note.textContent=""}}
 function restyle(){   // rewrite drawing text to the current panel's limit
  if(!asPanel)return;const n=lim[cur],fix=(t,i,pre)=>{const full=fullAt(i),body=t.textContent.slice(pre.length);
   if(full&&body&&full.startsWith(body)&&!(body===kn(i)))t.textContent=pre+cut(full,n)};
  document.querySelectorAll("#bp g.key[data-i]").forEach(g=>g.querySelectorAll("text").forEach(t=>{
   if(isRot()&&/^(TALK|LISTEN)/.test(t.textContent)&&!/^(TALK|LISTEN)/.test(fullAt(+g.dataset.i)))return;fix(t,+g.dataset.i,"")}));
  if(cur==="fsii")document.querySelectorAll("#bp > text").forEach(t=>{const m=/^([A-D]) /.exec(t.textContent);if(m)fix(t,"ABCD".indexOf(m[1]),m[0])});
  if(cur==="fse"){const r=document.querySelectorAll("#bp > text");if(r.length===4)r.forEach((t,i)=>fix(t,i,""))}}   // A-D labels sit outside the key groups, in key order
 const _d=drawBP;drawBP=function(){const r=_d.apply(this,arguments);restyle();return r};
 const _r=refresh;refresh=function(){const r=_r.apply(this,arguments);markEd();markTE();return r};
 const _s=syncEd;syncEd=function(){const r=_s.apply(this,arguments);markEd();return r};
 const _t=renderTE;renderTE=function(){const r=_t.apply(this,arguments);markTE();return r};
 $("#teTable").addEventListener("input",markTE);
 Object.keys(NAMES).forEach(k=>$("#lb_"+k).addEventListener("input",e=>{if(e.target.value==="")return;lim[k]=clampN(e.target.value);save();markTE();markEd();drawBP()}));
 $("#lbAsCb").addEventListener("change",e=>{asPanel=e.target.checked;save();drawBP()});
 markTE();
})();
