/* feature: usage - "Where each target is used" cross-reference, search, jump-to-key and duplicate outlines */
(function(){
 const st=document.createElement("style");
 st.textContent=`#usage .uf{margin-bottom:10px}#usage table{width:100%;border-collapse:collapse;font-size:14px}
#usage th,#usage td{text-align:left;padding:5px 8px;border-bottom:1px solid var(--line);vertical-align:top}
#usage th{color:var(--mute);font-weight:500}#usage td.id{font-family:"Courier New",monospace;white-space:nowrap}
#usage .loc{display:inline-block;margin:2px 4px 2px 0;padding:2px 8px;font-size:13px}
#usage .tag{color:var(--amber);font-size:12px;margin-left:6px}#usage .none{color:var(--mute)}#usage .cnt{color:var(--mute);font-size:13px;margin:6px 0 0}
.key.dup .lcd{stroke:#4fc3f7;stroke-width:1.6;stroke-dasharray:4 2}`;
 document.head.appendChild(st);
 const d=document.createElement("details");d.id="usage";
 d.innerHTML='<summary>Where each target is used</summary><div class="uf"><input type="text" id="usF" placeholder="Filter by label or ID" aria-label="Filter targets"></div><div id="usT"></div>';
 $("#bulk").after(d);
 const CAP=40;
 function collect(){   // value -> [{k,i,p,idx,text}]
  stash(cur);const m=new Map(),add=(v,loc)=>{if(!v)return;if(!m.has(v))m.set(v,[]);m.get(v).push(loc)};
  for(const k in slots)slots[k].forEach((x,i)=>{const nm=x.meta.name||PANELS[k].name,T={vpanel:"VPanel",fsii:"FSII",fse:"FSE"}[k];
   if(k==="vpanel")x.S.pages.forEach((g,p)=>{for(let c=0;c<12;c++){const l=g.l[c],t=g.k[c];
     if(l&&l===t)add(l,{k,i,p,idx:c,text:`${T} ${nm} p${p+1} ch${c+1} (listen+talk)`});
     else{if(l)add(l,{k,i,p,idx:c,text:`${T} ${nm} p${p+1} ch${c+1} (listen)`});if(t)add(t,{k,i,p,idx:c,text:`${T} ${nm} p${p+1} ch${c+1} (talk)`})}}});
   else x.S.keys.forEach((key,idx)=>{if(key&&key.t)add(key.t,{k,i,idx,text:`${T} ${nm} key ${kn(idx)}`})})});
  return m}
 function jump(loc){
  stash(cur);if(loc.k!==cur||si[loc.k]!==loc.i){useSlot(loc.k,loc.i);switchTo(loc.k)}
  if(loc.k==="vpanel"&&S.vpanel.p!==loc.p){S.vpanel.p=loc.p;drawBP()}
  pick(loc.idx);$("#bp").scrollIntoView({block:"nearest"})}
 function render(){
  const m=collect(),q=$("#usF").value.trim().toLowerCase(),rows=[],seen=new Set();
  [...targets,...SPECIAL].forEach(t=>{if(!t.value||seen.has(t.value))return;seen.add(t.value);rows.push({v:t.value,l:t.label||"",tag:m.has(t.value)?"":"unused"})});
  if(strict())m.forEach((_,v)=>{if(!seen.has(v)){seen.add(v);rows.push({v,l:"",tag:"not in list"})}});
  else m.forEach((_,v)=>{if(!seen.has(v)){seen.add(v);rows.push({v,l:"",tag:""})}});
  const shown=rows.filter(r=>!q||r.v.toLowerCase().includes(q)||r.l.toLowerCase().includes(q));
  const box=$("#usT");box.innerHTML="";
  if(!shown.length){box.innerHTML='<p class="none">No targets to show.</p>';return}
  const tb=document.createElement("table");tb.innerHTML="<thead><tr><th>Target</th><th>ID</th><th>Used at</th></tr></thead>";
  const body=document.createElement("tbody");
  shown.forEach(r=>{const tr=document.createElement("tr"),locs=m.get(r.v)||[];
   const a=document.createElement("td");a.textContent=r.l||r.v;if(r.tag){const s=document.createElement("span");s.className="tag";s.textContent=r.tag;a.appendChild(s)}
   const b=document.createElement("td");b.className="id";b.textContent=r.v;
   const c=document.createElement("td");
   if(!locs.length)c.innerHTML='<span class="none">-</span>';
   locs.slice(0,CAP).forEach(loc=>{const bt=document.createElement("button");bt.type="button";bt.className="loc";bt.textContent=loc.text;bt.onclick=()=>jump(loc);c.appendChild(bt)});
   if(locs.length>CAP){const s=document.createElement("span");s.className="none";s.textContent="+"+(locs.length-CAP)+" more";c.appendChild(s)}
   tr.append(a,b,c);body.appendChild(tr)});
  tb.appendChild(body);box.appendChild(tb);
  const n=document.createElement("p");n.className="cnt";n.textContent=shown.length+" of "+rows.length+" targets";box.appendChild(n)}
 d.addEventListener("toggle",()=>{if(d.open)render()});
 $("#usF").addEventListener("input",render);
 const _r=refresh;refresh=function(){const r=_r.apply(this,arguments);if(d.open)render();return r};
 /* duplicate outlines */
 const tgOf=i=>isRot()?[VP().l[i],VP().k[i]].filter(Boolean):(keys[i]&&keys[i].t?[keys[i].t]:[]);
 const idxOf=g=>g.dataset.i===undefined?-1:+g.dataset.i;
 const _d=drawBP;drawBP=function(){const r=_d.apply(this,arguments);
  if(sel>=0){const s=tgOf(sel);if(s.length)document.querySelectorAll("#bp g.key").forEach(g=>{const i=idxOf(g);if(i>=0&&i!==sel&&tgOf(i).some(t=>s.includes(t)))g.classList.add("dup")})}
  return r};
})();
