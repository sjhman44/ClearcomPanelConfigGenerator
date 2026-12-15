/* feature: diff - "Show side by side" visual comparison under the Compare-with-a-file table */
(function(){
 const st=document.createElement("style");
 st.textContent=`#cmpSbs{margin-top:12px}#cmpSbs .bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}
#cmpSbs select{width:auto;min-width:220px}#cmpSbs .pg button{min-width:44px;padding:6px 10px}
#cmpSbs .pg button[aria-pressed=true]{border-color:var(--amber);background:#2a2218}#cmpSbs .pg small{color:var(--amber);margin-left:4px}
#cmpSbs .cols{display:grid;grid-template-columns:1fr;gap:12px}
#cmpSbs .col{background:#0b0d0f;border:1px solid var(--line);border-radius:6px;padding:10px;min-width:0}
#cmpSbs .col h4{margin:0 0 6px;font:600 16px "Barlow Condensed",sans-serif;color:var(--mute)}
#cmpSbs svg{display:block;width:100%;height:auto;margin:0 auto;pointer-events:none}
#cmpSbs .none{color:var(--mute);padding:24px 8px;text-align:center}#cmpSbs .note{color:var(--amber);font-size:13px;margin:6px 0 0}
#cmpSbs .key.dif .lcd{stroke:#f5a623;stroke-width:3.5}
@media(max-width:800px){#cmpSbs .cols{grid-template-columns:1fr}}`;
 document.head.appendChild(st);

 let A=null,B=null,fname="";
 const _ds=diffStates;
 diffStates=function(a,b){A=a;B=b;const r=_ds.apply(this,arguments);if(r.length)queueMicrotask(build);return r};   // the #cmpIn handler appends its table right after this returns

 const ents=()=>{const o=[];for(const k in PANELS){const n=Math.max((A.slots[k]||[]).length,(B.slots[k]||[]).length);
  for(let i=0;i<n;i++){const xa=(A.slots[k]||[])[i],xb=(B.slots[k]||[])[i];o.push({k,i,xa,xb,name:(xa||xb).meta.name,n})}}return o};
 /* differing indices: VPanel -> per page Set of channels; beltpack -> {0:Set of keys} */
 function dset(e){const r=[];if(!e.xa||!e.xb)return r;
  if(e.k==="vpanel")for(let p=0;p<VP_PAGES;p++){const s=new Set(),ga=e.xa.S.pages[p],gb=e.xb.S.pages[p];
   for(let c=0;c<12;c++)if(`${descVk(ga,"l",c)}|${descVk(ga,"k",c)}`!==`${descVk(gb,"l",c)}|${descVk(gb,"k",c)}`)s.add(c);
   if((e.xa.S.names[p]||"")!==(e.xb.S.names[p]||""))s.nameDiff=true;r.push(s)}
  else{const s=new Set();for(let j=0;j<PANELS[e.k].nKeys;j++)if(descKey(e.xa.S.keys[j])!==descKey(e.xb.S.keys[j]))s.add(j);r.push(s)}
  return r}
 /* draw one side into a fresh view-only svg: swap the live globals, retarget #bp, draw, restore */
 function render(k,x,page,marks){
  const live=$("#bp"),svg=document.createElementNS(NS,"svg");svg.setAttribute("role","img");
  const sv={cur,keys,N,sel,Sk:S[k],mk:meta[k]},sp=x.S.p;
  live.id="bp_live";svg.id="bp";live.after(svg);
  try{S[k]=x.S;meta[k]=x.meta;cur=k;sel=-1;if(k==="vpanel")x.S.p=page;else{keys=x.S.keys;N=PANELS[k].N}drawBP()}
  finally{svg.remove();live.id="bp";cur=sv.cur;keys=sv.keys;N=sv.N;sel=sv.sel;S[k]=sv.Sk;meta[k]=sv.mk;if(k==="vpanel")x.S.p=sp}
  const out=svg.cloneNode(true);out.removeAttribute("id");out.style.minWidth=out.style.maxWidth="";   // clone drops every handler
  out.querySelectorAll("[tabindex]").forEach(g=>{g.removeAttribute("tabindex");g.removeAttribute("role")});
  out.querySelectorAll("g.key").forEach(g=>{if(marks&&marks.has(+g.dataset.i))g.classList.add("dif")});
  return out}
 function build(){
  const out=$("#cmpOut");if(!A||!B||!out.querySelector("table"))return;
  const old=$("#cmpSbs");if(old)old.remove();
  const E=ents(),box=document.createElement("div");box.id="cmpSbs";
  const btn=document.createElement("button");btn.type="button";btn.textContent="Show side by side";btn.setAttribute("aria-expanded","false");
  const body=document.createElement("div");body.hidden=true;box.append(btn,body);out.appendChild(box);
  const cnt=e=>dset(e).reduce((n,s)=>n+s.size+(s.nameDiff?1:0),0);
  let ei=Math.max(0,E.findIndex(e=>e.xa&&e.xb&&cnt(e)>0)),pg=0;
  const draw=()=>{const e=E[ei],ds=dset(e);body.innerHTML="";
   const bar=document.createElement("div");bar.className="bar";
   const sel2=document.createElement("select");sel2.setAttribute("aria-label","Panel / keyset to compare");
   E.forEach((x,i)=>{const o=document.createElement("option");o.value=i;const c=cnt(x);
    o.textContent=TITLES[x.k]+" "+x.name+(x.n>1?` (${x.i+1} of ${x.n})`:"")+(!x.xa?" - only in file":!x.xb?" - only in current":c?` - ${c} difference${c>1?"s":""}`:" - same");sel2.appendChild(o)});
   sel2.value=ei;sel2.onchange=()=>{ei=+sel2.value;const d2=dset(E[ei]);pg=Math.max(0,d2.findIndex(s=>s.size||s.nameDiff));draw()};bar.appendChild(sel2);
   if(e.k==="vpanel"){const w=document.createElement("span");w.className="pg";
    for(let p=0;p<VP_PAGES;p++){const b=document.createElement("button"),n=ds[p]?ds[p].size+(ds[p].nameDiff?1:0):0;b.type="button";b.textContent=p+1;
     b.setAttribute("aria-pressed",p===pg);b.dataset.page=p;b.setAttribute("aria-label",`Page ${p+1}${n?`, ${n} difference${n>1?"s":""}`:""}`);
     if(n){const s=document.createElement("small");s.textContent=n;b.appendChild(s)}
     b.onclick=()=>{pg=p;draw()};w.appendChild(b)}bar.appendChild(w)}
   body.appendChild(bar);
   const cols=document.createElement("div");cols.className="cols";
   const mk=ds[e.k==="vpanel"?pg:0]||new Set();
   [["Current",e.xa],["File: "+fname,e.xb]].forEach(([t,x])=>{const c=document.createElement("div");c.className="col";
    const h=document.createElement("h4");h.textContent=t;c.appendChild(h);
    if(x)c.appendChild(render(e.k,x,pg,mk));else{const m=document.createElement("div");m.className="none";m.textContent="Not in this config";c.appendChild(m)}
    if(x&&e.k==="vpanel"&&mk.nameDiff){const m=document.createElement("p");m.className="note";m.textContent="Page name: "+(x.S.names[pg]||"(none)");c.appendChild(m)}
    cols.appendChild(c)});
   body.appendChild(cols);
   const lg=document.createElement("p");lg.className="hint";lg.textContent="Amber outline: this key differs between the two configs. View only; nothing here changes your config.";body.appendChild(lg)};
  btn.onclick=()=>{const open=body.hidden;body.hidden=!open;btn.setAttribute("aria-expanded",open);btn.textContent=open?"Hide side by side":"Show side by side";if(open)draw()};
  if(E[ei]&&E[ei].k==="vpanel"){const d=dset(E[ei]);pg=Math.max(0,d.findIndex(s=>s.size||s.nameDiff))}
 }
 /* the file name comes from the input the handler reads, so remember it when a file is chosen */
 $("#cmpIn").addEventListener("change",e=>{fname=(e.target.files[0]||{}).name||"file"},true);
})();
