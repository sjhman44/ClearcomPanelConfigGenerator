/* Importing .ccl files and comparing with a file. */
/* ---------- import ---------- */
function decodeText(buf){
 const u=new Uint8Array(buf);
 if(u[0]===255&&u[1]===254)return new TextDecoder("utf-16le").decode(u.subarray(2));
 if(u[0]===254&&u[1]===255)return new TextDecoder("utf-16be").decode(u.subarray(2));
 return new TextDecoder().decode(u).replace(/^\uFEFF/,"")}
function readExtras(x){const ex={};for(const nm in DEFAULT_X){const v=x.getAttribute(nm);if(v!==null&&v!==DEFAULT_X[nm])ex[nm]=v}
 return{a:+x.getAttribute("activation"),f:+x.getAttribute("tfl"),d:+x.getAttribute("dtl"),c:+(x.getAttribute("ColourIndexOverride")||0),x:ex}}
const TYPE_TO_PANEL={V1RURotary:"vpanel",FreeSpeakIIBeltpack:"fsii",FreeSpeakEdgeBeltpack:"fse"};
$("#imb").onclick=()=>$("#im").click();
function importText(text){
 const d=new DOMParser().parseFromString(text,"application/xml");
 if(d.querySelector("parsererror"))return{error:"Could not read that file as XML."}
 let sets=[...d.getElementsByTagName("keyset")];
 if(!sets.length)sets=[...d.getElementsByTagName("ExportKeySet")];   // older single-panel exports
 if(!sets.length)return{error:"No key sets found in that file."}
 const cn=d.getElementsByTagName("exportedfromconfiguration")[0];if(cn&&cn.textContent.trim())cfg=cn.textContent.trim();
 let skipped=0,last=null;const unsupported=[],seen={};
 sets.forEach(r=>{
  const type=r.getAttribute("panelType")||"",ks=[...r.getElementsByTagName("exportkey")],mx=Math.max(0,...ks.map(x=>+x.getAttribute("number")));
  let k=TYPE_TO_PANEL[type];
  if(!k&&type==="EdgeRole")k=sets.length===1&&cur!=="vpanel"?cur:mx>4?"fse":"fsii";
  if(!k){unsupported.push(type||"unknown");return}
  last=k;
  if(seen[k]){stash(k);meta[k]={...meta[k]};slots[k].push(null);si[k]=slots[k].length-1}   // second keyset of this type: new slot
  else{seen[k]=1;slots[k]=[null];si[k]=0;meta[k]={...meta[k]}}
  resetPanel(k,true);slots[k][si[k]]={S:S[k],meta:meta[k]};
  const be=r.getElementsByTagName("BinauralEntities")[0];
  if(be&&be.children.length)S[k].bin=new XMLSerializer().serializeToString(be).replace(/\r?\n/g,"\r\n").replace(/"\/>/g,'" />');
  meta[k].name=r.getAttribute("panel")||meta[k].name;meta[k].type=type==="EdgeRole"?meta[k].type:type;
  if(k==="vpanel"){
   [...r.getElementsByTagName("ShiftPage")].forEach(sp=>{const i=+sp.getAttribute("pageIndex");if(i>=0&&i<VP_PAGES)S.vpanel.names[i]=sp.getAttribute("pageName")||""});
   ks.forEach(x=>{const pi=+x.getAttribute("page"),i=keyInfo(+x.getAttribute("number"));
    if(!(pi>=0&&pi<VP_PAGES)||!i){skipped++;return}
    const g=S.vpanel.pages[pi],tk=i.talk;(tk?g.k:g.l)[i.ch]=x.getAttribute("target");
    const e=readExtras(x),def=tk?1:2;
    if(e.a!==def||e.f||e.d||e.c||Object.keys(e.x).length)(tk?g.kx:g.lx)[i.ch]=e});
  }else{
   const arr=S[k].keys;
   ks.forEach(x=>{const n=+x.getAttribute("number");if(x.getAttribute("page")!=="0"||!(n>=0&&n<arr.length)){skipped++;return}
    arr[n]={t:x.getAttribute("target"),...readExtras(x)}})}
 });
 if(!last)return{error:`Nothing imported. This page handles V1RURotary, FreeSpeakIIBeltpack and FreeSpeakEdgeBeltpack key sets, not: ${[...new Set(unsupported)].join(", ")}.`}
 Object.keys(seen).forEach(k=>useSlot(k,0));
 return{last,sets:sets.length,skipped,unsupported}
}
$("#im").onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 const r=importText(decodeText(await f.arrayBuffer()));e.target.value="";
 if(r.error){msg(r.error);return}
 switchTo(r.last);
 msg(`Loaded ${f.name}${r.sets>1?` (${r.sets} key sets)`:""}.`
  +(r.skipped?` ${r.skipped} key(s) outside this panel's keys or pages were skipped.`:"")
  +(r.unsupported.length?` Skipped other panel types: ${[...new Set(r.unsupported)].join(", ")}.`:""));
};
/* ---------- compare the current config with a file ---------- */
const mname=i=>(MODES[i]||[])[0];
function descKey(o){if(!o||!o.t)return"(empty)";const m=MODES.findIndex(x=>x[1]===o.a&&x[2]===o.f&&x[3]===o.d);
 return labelOf(o.t)+(o.t!==labelOf(o.t)?` (${o.t})`:"")+` [${m<0?"custom":mname(m)}${o.c?", colour "+o.c:""}]`}
function descVk(g,w,c){const t=g[w][c];if(!t)return"–";const e=exOf(g,w,c),x=g[w+"x"][c]||{};
 return labelOf(t)+(t!==labelOf(t)?` (${t})`:"")+((e.a!==VDEF[w]||e.f||e.d||x.c)?` [a${e.a} f${e.f} d${e.d}${x.c?" c"+x.c:""}]`:"")}
function diffStates(A,B){const rows=[];
 for(const k in PANELS){const a=(A.slots[k]||[]),b=(B.slots[k]||[]),n=Math.max(a.length,b.length);
  for(let i=0;i<n;i++){const xa=a[i],xb=b[i],t=TITLES[k]+(n>1?` ${i+1}`:"");
   if(!xa){rows.push([t,"Only in the file",xb.meta.name,""]);continue}
   if(!xb){rows.push([t,"Only in your current config",xa.meta.name,""]);continue}
   if(xa.meta.name!==xb.meta.name)rows.push([t,"Panel ID",xa.meta.name,xb.meta.name]);
   if(xa.meta.type!==xb.meta.type)rows.push([t,"Panel type",xa.meta.type,xb.meta.type]);
   if(k==="vpanel"){for(let p=0;p<VP_PAGES;p++){const ga=xa.S.pages[p],gb=xb.S.pages[p];
     if((xa.S.names[p]||"")!==(xb.S.names[p]||""))rows.push([t,`Page ${p+1} name`,xa.S.names[p]||"(none)",xb.S.names[p]||"(none)"]);
     for(let c=0;c<12;c++){const da=`listen ${descVk(ga,"l",c)}, talk ${descVk(ga,"k",c)}`,db=`listen ${descVk(gb,"l",c)}, talk ${descVk(gb,"k",c)}`;
      if(da!==db)rows.push([t,`Page ${p+1}, channel ${c+1}`,da,db])}}}
   else for(let j=0;j<PANELS[k].nKeys;j++){const da=descKey(xa.S.keys[j]),db=descKey(xb.S.keys[j]);if(da!==db)rows.push([t,"Key "+kn(j),da,db])}}}
 return rows}
$("#cmpBtn").onclick=()=>$("#cmpIn").click();
$("#cmpIn").onchange=async e=>{
 const f=e.target.files[0];if(!f)return;const text=decodeText(await f.arrayBuffer());e.target.value="";
 const before=snapStr(true),c0=cur,A=JSON.parse(before),r=importText(text);
 const B=r.error?null:JSON.parse(snapStr(true));
 applyState(JSON.parse(before));cur=c0;switchTo(cur);   // importText works on the live state, so put everything back
 const out=$("#cmpOut");out.hidden=false;out.innerHTML="";
 if(r.error){out.textContent=r.error;return}
 const rows=diffStates(A,B),h=document.createElement("p");h.className="hint";
 h.textContent=rows.length?`${rows.length} difference${rows.length>1?"s":""} between your current config and ${f.name}. Nothing was changed.`:`No differences: your current config matches ${f.name}.`;out.appendChild(h);
 if(!rows.length)return;
 const tb=document.createElement("table");tb.className="cmp";tb.innerHTML="<thead><tr><th>Panel</th><th>Where</th><th>Current</th><th>File</th></tr></thead>";
 const body=document.createElement("tbody");
 rows.slice(0,300).forEach(r=>{const tr=document.createElement("tr");r.forEach(v=>{const td=document.createElement("td");td.textContent=v;tr.appendChild(td)});body.appendChild(tr)});
 tb.appendChild(body);out.appendChild(tb);
 if(rows.length>300){const m=document.createElement("p");m.className="hint";m.textContent=`…and ${rows.length-300} more.`;out.appendChild(m)}};
$("#rs").onclick=()=>{if(!confirm("Reset this panel to a blank config?"))return;resetPanel(cur);stash(cur);switchTo(cur)};
