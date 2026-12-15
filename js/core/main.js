/* Panel switching and start-up. Loaded last. */
/* ---------- panel switching ---------- */
function switchTo(k){
 cur=k;closePageMenu();const P=PANELS[k];
 if(P.kind==="keys"){keys=S[k].keys;N=P.N}
 sel=-1;$("#editor").hidden=true;
 document.querySelectorAll(".picker button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.panel===k));
 $("#hint").textContent=P.hint;
 const ss=$("#slotSel");ss.hidden=slots[k].length<2;ss.innerHTML="";
 slots[k].forEach((x,i)=>{const o=document.createElement("option");o.value=i;o.textContent=(x.meta.name||"keyset "+(i+1))+(" ("+(i+1)+" of "+slots[k].length+")");ss.appendChild(o)});ss.value=si[k];$("#delKs").hidden=slots[k].length<2;
 fillCp();
 $("#nm").value=meta[k].name;$("#ty").value=meta[k].type;$("#cfg").value=cfg;
 refresh()}
function fillCp(){const cp=$("#cpPage"),vp=cur==="vpanel";cp.hidden=!vp;if(!vp)return;cp.innerHTML='<option value="">Copy this page to…</option>';
 for(let i=0;i<VP_PAGES;i++)if(i!==S.vpanel.p){const o=document.createElement("option");o.value=i;o.textContent="Page "+(i+1);cp.appendChild(o)}}
function nextName(n){const m=/^(.*?)(\d+)$/.exec(n||"");return m?m[1]+(+m[2]+1):(n||"")+" 2"}
$("#addKs").onclick=()=>{const k=cur;stash(k);const nm=nextName(slots[k].map(x=>x.meta.name).sort().pop()),t=meta[k].type;
 meta[k]={name:nm,type:t};resetPanel(k);slots[k].push({S:S[k],meta:meta[k]});si[k]=slots[k].length-1;switchTo(k);msg(`Added keyset ${nm}. Switch between keysets with the selector next to Panel ID.`)};
$("#delKs").onclick=()=>{const k=cur;if(slots[k].length<2||!confirm(`Remove keyset ${meta[k].name}?`))return;
 slots[k].splice(si[k],1);si[k]=Math.max(0,si[k]-1);S[k]=slots[k][si[k]].S;meta[k]=slots[k][si[k]].meta;switchTo(k)};
$("#cpPage").onchange=e=>{const to=+e.target.value;e.target.value="";if(isNaN(to))return;const from=S.vpanel.p,a=S.vpanel.pages[from],b=S.vpanel.pages[to];
 if([...b.l,...b.k].some((v,i)=>v&&!(i%12===6&&v==="REPLY1"))&&!confirm(`Page ${to+1} already has assignments. Replace them with a copy of page ${from+1}?`))return;
 S.vpanel.pages[to]=JSON.parse(JSON.stringify(a));S.vpanel.names[to]=S.vpanel.names[from];refresh();switchTo("vpanel");msg(`Copied page ${from+1} to page ${to+1}.`)};
$("#slotSel").onchange=e=>{useSlot(cur,+e.target.value);switchTo(cur)};
document.querySelectorAll(".picker button").forEach(b=>b.onclick=()=>switchTo(b.dataset.panel));
$("#nm").oninput=e=>{meta[cur].name=e.target.value;$("#pv").textContent=build();renderCombo();autosave(true)};
$("#ty").oninput=e=>{meta[cur].type=e.target.value;$("#pv").textContent=build();renderCombo();autosave(true)};
$("#cfg").oninput=e=>{cfg=e.target.value;$("#pv").textContent=build();autosave(true)};

/* ---------- start ---------- */
const restored=restore();
switchTo(restored?cur:"vpanel");
(async()=>{
 const all=await fromAll();
 if(all){
  if(!restored||confirm("Open the shared config? It replaces the work saved in this browser (you can undo this).")){
   const c=cur;if(applyState(all.s)){cur=PANELS[all.s.cur]?all.s.cur:c;switchTo(cur)}
   if(all.pl&&all.pl.length&&!targets.some(t=>t.value)&&!stored()){targets=all.pl.map(([value,label])=>({value,label}));try{localStorage.setItem(OWN,JSON.stringify(targets))}catch(e){}}}
  history.replaceState(null,"",location.pathname+location.search)}
 const h=all?null:await fromHash();
 if(h&&h.length){targets=h;try{localStorage.setItem(OWN,JSON.stringify(h))}catch(e){}
  history.replaceState(null,"",location.pathname+location.search);onTargets("a shared link")}
 else{const{list,src}=await loadTargets();targets=list;onTargets(src);
  if(h===false)msg($("#pc").textContent+" The shared link could not be read.")}
})();
