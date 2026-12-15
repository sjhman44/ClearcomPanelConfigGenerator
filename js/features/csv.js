/* feature: csv - spreadsheet round trip (Export/Import CSV) and one .ccl per keyset. Uses globals from js/core. */
(()=>{
 const TYPES={vpanel:"VPanel",fsii:"FSII",fse:"FSE"};
 const typeKey=s=>{s=(s||"").trim().toLowerCase();return /^(vpanel|v1ru|rotary)/.test(s)?"vpanel":/^(fsii|freespeakii|fs2)/.test(s)?"fsii":/^(fse|freespeakedge|edge)/.test(s)?"fse":null};
 const modeIdx=(a,f,d)=>MODES.findIndex(x=>x[1]===a&&x[2]===f&&x[3]===d);
 const modeName=i=>i<0?"Custom":MODES[i][0];

 /* ---- CSV text ---- */
 const q=v=>{v=String(v==null?"":v);return /[",\r\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
 function parseCSV(text,d){
  const rows=[];let row=[],f="",inQ=false;
  for(let i=0;i<text.length;i++){const c=text[i];
   if(inQ){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else inQ=false}else f+=c}
   else if(c==='"'&&!f)inQ=true;
   else if(c===d){row.push(f);f=""}
   else if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;row.push(f);f="";rows.push(row);row=[]}
   else f+=c}
  if(f!==""||row.length){row.push(f);rows.push(row)}
  return rows.filter(r=>r.some(x=>x.trim()!==""))}

 /* ---- export ---- */
 const HEAD=["Panel type","Panel ID","Page","Key","Listen target","Talk target","Target label","Behaviour"];
 function csvText(){
  stash(cur);const out=[HEAD.map(q).join(",")];
  const add=(k,x,page,key,l,t,b)=>out.push([TYPES[k],x.meta.name,page,key,l,t,labelOf(l||t),b].map(q).join(","));
  allItems().forEach(([k,i])=>{const x=slots[k][i];
   if(k==="vpanel")x.S.pages.forEach((g,p)=>{for(let c=0;c<12;c++){
    if(!g.l[c]&&!g.k[c])continue;
    const w=g.l[c]?"l":"k",m=g[w+"x"][c]||{};
    add(k,x,p+1,"Ch "+(c+1),g.l[c],g.k[c],modeName(modeIdx(m.a??VDEF[w],m.f??0,m.d??0)))}});
   else x.S.keys.forEach((o,j)=>{if(o&&o.t)add(k,x,"",kn(j),o.t,"",modeName(modeIdx(o.a,o.f,o.d)))})});
  return out.join("\r\n")+"\r\n"}
 function download(blob,name){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();URL.revokeObjectURL(a.href)}
 function exportCSV(){
  const t=csvText();download(new Blob(["﻿"+t],{type:"text/csv;charset=utf-8"}),`keysets_${today()}.csv`);
  msg(`Exported ${t.split("\r\n").length-2} keys to CSV.`)}

 /* ---- import ---- */
 function setVm(g,w,c,idx){const e=g[w+"x"][c]||{},m=MODES[idx];Object.assign(e,{a:m[1],f:m[2],d:m[3]});
  if(e.a===VDEF[w]&&!e.f&&!e.d&&!e.c&&!Object.keys(e.x||{}).length)delete g[w+"x"][c];else g[w+"x"][c]=e}
 const resolve=v=>{v=v.trim();if(!v)return"";const t=exactMatch(v);return t?t.value:v};   // a list label is turned into its ID
 function importCSV(text){
  text=text.replace(/^﻿/,"");
  const first=text.split(/\r?\n/)[0]||"",d=first.includes(",")?",":first.includes(";")?";":first.includes("\t")?"\t":",";
  const rows=parseCSV(text,d);if(!rows.length)return{error:"That CSV is empty."};
  const col={};rows[0].forEach((h,i)=>{h=h.trim().toLowerCase();if(h==="behavior")h="behaviour";if(!(h in col))col[h]=i});
  const miss=["panel type","panel id","key","listen target"].filter(h=>!(h in col));
  if(miss.length)return{error:`Not imported: the header row is missing ${miss.join(", ")}. Expected: ${HEAD.join(", ")}.`};
  stash(cur);const keep={};for(const k in PANELS)keep[k]=si[k];
  const bad=[],unknown=new Set();let set=0,cleared=0;
  const get=(r,h)=>h in col?(r[col[h]]||"").trim():"";
  const slotFor=(k,id)=>{let i=slots[k].findIndex(x=>(x.meta.name||"").trim()===id);
   if(i<0){stash(k);meta[k]={name:id,type:PANELS[k].type};resetPanel(k);slots[k].push({S:S[k],meta:meta[k]});si[k]=i=slots[k].length-1}
   return slots[k][i]};
  rows.slice(1).forEach((r,n)=>{const no=m=>bad.push(`row ${n+2}: ${m}`);
   const k=typeKey(get(r,"panel type")),id=get(r,"panel id"),key=get(r,"key");
   if(!k)return no(`unknown panel type "${get(r,"panel type")}"`);
   if(!id)return no("no Panel ID");
   const lt=resolve(get(r,"listen target")),tt="talk target" in col?resolve(get(r,"talk target")):lt;   // no Talk column: talk follows listen
   const bn=get(r,"behaviour").toLowerCase(),mi=bn?MODES.findIndex(x=>x[0].toLowerCase()===bn):-1;
   let idx,pg;
   if(k==="vpanel"){
    const m=/^(?:ch(?:annel)?\s*)?(\d+)$/i.exec(key);idx=m?+m[1]-1:-1;
    if(!(idx>=0&&idx<12))return no(`unknown key "${key}"`);
    pg=get(r,"page");const p=/^\d+$/.test(pg)?+pg:0;if(!(p>=1&&p<=VP_PAGES))return no(`bad page "${pg}"`);pg=p-1}
   else{const kk=key.replace(/^key\s+/i,"").toLowerCase();idx=[...Array(PANELS[k].nKeys).keys()].findIndex(j=>kn(j).toLowerCase()===kk);
    if(idx<0)return no(`unknown key "${key}"`)}
   const sl=slotFor(k,id);
   [lt,tt].forEach(v=>{if(v&&strict()&&!find(v))unknown.add(v)});
   if(k==="vpanel"){const g=sl.S.pages[pg];g.l[idx]=lt;g.k[idx]=tt;
    if(!lt)delete g.lx[idx];if(!tt)delete g.kx[idx];
    if(mi>=0&&(lt||tt))setVm(g,lt?"l":"k",idx,mi)}
   else{const arr=sl.S.keys;let o=arr[idx];
    if(!lt)arr[idx]=null;
    else{if(!o)o={...blank(),...(lt.startsWith("REPLY")?{a:1,f:0,d:0}:{})};o.t=lt;
     if(mi>=0)Object.assign(o,{a:MODES[mi][1],f:MODES[mi][2],d:MODES[mi][3]});arr[idx]=o}}
   if(lt||tt)set++;else cleared++});
  for(const k in PANELS)useSlot(k,keep[k]);   // back to the keysets that were showing
  switchTo(cur);   // redraws and calls refresh() once, so the whole import is one undo step
  let m=`CSV imported: ${set} key${set===1?"":"s"} set`+(cleared?`, ${cleared} cleared`:"")+".";
  if(bad.length)m+=` ${bad.length} row${bad.length>1?"s":""} could not be used (${bad.slice(0,5).join("; ")}${bad.length>5?`; and ${bad.length-5} more`:""}).`;
  if(unknown.size){const u=[...unknown];m+=` Not in your partyline list: ${u.slice(0,6).join(", ")}${u.length>6?`, and ${u.length-6} more`:""}.`}
  return{msg:m}}

 /* ---- one .ccl per keyset, built with the app's own build() and save() ---- */
 function downloadEach(){
  const items=allItems();if(items.length<2||!confirmIssues(items))return;
  stash(cur);const c0=cur,keep={},used={};for(const k in PANELS)keep[k]=si[k];
  try{items.forEach(([k,i])=>{
   useSlot(k,i);cur=k;const text=build();
   let nm=((meta[k].name||"").trim()||"output").replace(/[\\\/:*?"<>|]+/g,"_");
   const n=used[nm]=(used[nm]||0)+1;if(n>1)nm+="_"+TYPES[k]+(n>2?n:"");
   save(text,`${nm}_${today()}.ccl`)})}
  finally{cur=c0;for(const k in PANELS)useSlot(k,keep[k]);if(PANELS[cur].kind==="keys")keys=S[cur].keys}
  msg(`Downloaded ${items.length} files, one per keyset.`)}

 /* ---- UI ---- */
 const st=document.createElement("style");
 st.textContent="#csvBox .row{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0}";
 document.head.appendChild(st);
 const box=document.createElement("div");box.id="csvBox";
 box.innerHTML='<h3>Spreadsheet</h3><p class="hint">Edit every panel and keyset in Excel or Google Sheets. <b>Import CSV</b> matches rows to keysets by Panel ID (a new keyset is added if the ID is not there yet), and a blank target clears the key. Import is one undo step.</p>'
  +'<div class="row"><button type="button" id="csvExp">Export CSV</button><button type="button" id="csvImp">Import CSV</button><input type="file" id="csvIn" accept=".csv,.txt,text/csv" hidden><button type="button" id="csvEach">Download each keyset separately</button></div>';
 const adv=[...document.querySelectorAll("details")].find(d=>/^\s*Advanced/.test((d.querySelector("summary")||{}).textContent||""));
 const prev=adv&&[...adv.querySelectorAll("h3")].find(h=>/Config preview/.test(h.textContent));
 if(adv)adv.insertBefore(box,prev||null);
 $("#csvExp").onclick=exportCSV;
 $("#csvImp").onclick=()=>$("#csvIn").click();
 $("#csvIn").onchange=async e=>{const f=e.target.files[0];if(!f)return;
  const r=importCSV(decodeText(await f.arrayBuffer()));e.target.value="";msg(r.error||r.msg)};
 $("#csvEach").onclick=downloadEach;
 const upd=()=>{const b=$("#csvEach"),n=allItems().length;b.disabled=n<2;b.title=n<2?"Add another keyset first":""};
 const _refresh=refresh;refresh=function(){const r=_refresh.apply(this,arguments);upd();return r};
 upd();
})();
