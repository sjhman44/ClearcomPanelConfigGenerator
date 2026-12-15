/* feature: ids - bulk Panel ID renumbering and per-keyset Panel ID table */
(function(){
 const st=document.createElement("style");
 st.textContent=`#ids .ir{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin:12px 0}#ids .ir>div{min-width:130px}
#ids table{width:100%;border-collapse:collapse;font-size:14px}#ids th,#ids td{text-align:left;padding:4px 8px;border-bottom:1px solid var(--line)}
#ids th{color:var(--mute);font-weight:500}#ids td input{font-family:"Courier New",monospace;padding:5px 8px}
#ids input.dup{border-color:#e5484d;color:#ff8a8d}#ids .dn{color:#ff8a8d;font-size:13px}#ids .none{color:var(--mute)}`;
 document.head.appendChild(st);
 const d=document.createElement("details");d.id="ids";
 d.innerHTML=`<summary>Panel IDs</summary><div class="ir"><div><label for="idT">Panel type</label><select id="idT"><option value="">All</option><option value="vpanel">VPanel</option><option value="fsii">FSII</option><option value="fse">FSE</option></select></div>
<div><label for="idS">Start ID</label><input id="idS" placeholder="PRT.0.615" autocomplete="off"></div>
<div style="min-width:80px"><label for="idP">Step</label><input id="idP" type="number" value="1"></div><button type="button" id="idGo">Renumber</button></div>
<p class="hint" style="margin-top:0">Assigns sequential IDs in table order. The last number in the ID is the part that counts up.</p><div id="idTb"></div>`;
 document.querySelector("section.actions").before(d);
 const NAMES={vpanel:"VPanel",fsii:"FSII",fse:"FSE"};
 const all=()=>{stash(cur);const r=[];for(const k in PANELS)slots[k].forEach((x,i)=>r.push({k,i,m:x.meta}));return r};
 const dupSet=rows=>{const c={};rows.forEach(r=>{const n=(r.m.name||"").trim();if(n)c[n]=(c[n]||0)+1});return c};
 const mark=()=>{const rows=all(),c=dupSet(rows);let n=0;
  document.querySelectorAll("#idTb input").forEach(e=>{const v=e.value.trim(),bad=!!v&&c[v]>1;e.classList.toggle("dup",bad)});
  rows.forEach(r=>{if(c[(r.m.name||"").trim()]>1)n++});
  const w=$("#idDn");if(w)w.textContent=Object.keys(c).filter(v=>c[v]>1).length?"Duplicate Panel IDs (in red): "+Object.keys(c).filter(v=>c[v]>1).join(", ")+". Each keyset should have its own ID.":""};
 function render(){const rows=all(),b=$("#idTb");b.innerHTML="";
  if(!rows.length){b.innerHTML='<p class="none">No keysets.</p>';return}
  const t=document.createElement("table");t.innerHTML="<thead><tr><th>Panel type</th><th>Keyset</th><th>Panel ID</th></tr></thead>";
  const tb=document.createElement("tbody");
  rows.forEach(r=>{const tr=document.createElement("tr"),n=slots[r.k].length;
   tr.innerHTML=`<td>${NAMES[r.k]}</td><td>${r.i+1} of ${n}</td><td><input type="text" aria-label="Panel ID for ${NAMES[r.k]} keyset ${r.i+1}" autocomplete="off"></td>`;
   const e=tr.querySelector("input");e.value=r.m.name||"";
   e.oninput=()=>{const x=slots[r.k][r.i].meta;x.name=e.value;
    if(r.k===cur&&r.i===si[cur])$("#nm").value=e.value;
    const o=$("#slotSel").options[r.i];if(r.k===cur&&o)o.textContent=(e.value||"keyset "+(r.i+1))+" ("+(r.i+1)+" of "+n+")";
    $("#pv").textContent=build();renderCombo();autosave(true);mark()};
   tb.appendChild(tr)});
  t.appendChild(tb);b.appendChild(t);
  const w=document.createElement("p");w.id="idDn";w.className="dn";w.setAttribute("role","status");b.appendChild(w);mark()}
 $("#idGo").onclick=()=>{
  const m=/^(.*?)(\d+)$/.exec($("#idS").value.trim()),step=parseInt($("#idP").value,10);
  if(!m){msg("Start ID must end in a number, for example PRT.0.615.");return}
  if(!step){msg("Step must be a whole number other than 0.");return}
  const ty=$("#idT").value,rows=all().filter(r=>!ty||r.k===ty);
  if(!rows.length){msg("No keysets of that type.");return}
  let n=+m[2];const w=m[2].length,last=n+step*(rows.length-1);
  if(Math.min(n,last)<0){msg("Step would go below 0.");return}
  rows.forEach(r=>{const s=String(n);r.m.name=m[1]+(m[2][0]==="0"?s.padStart(w,"0"):s);n+=step});
  const live=slots[cur][si[cur]].meta;$("#nm").value=live.name;
  const ss=$("#slotSel");slots[cur].forEach((x,i)=>{if(ss.options[i])ss.options[i].textContent=(x.meta.name||"keyset "+(i+1))+" ("+(i+1)+" of "+slots[cur].length+")"});
  refresh();msg(`Renumbered ${rows.length} keyset${rows.length>1?"s":""}: ${rows[0].m.name} to ${rows[rows.length-1].m.name}.`)};
 d.addEventListener("toggle",()=>{if(d.open)render()});
 const _r=refresh;refresh=function(){const r=_r.apply(this,arguments);if(d.open)render();return r};
})();
