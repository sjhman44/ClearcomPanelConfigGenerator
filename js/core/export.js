/* Building the EHX XML, checks before download, and downloading. */
/* ---------- build config (real EHX layout) ---------- */
const attr=s=>String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");
function keyXML(n,pg,a,f,d,c,t,x){
 const e={...DEFAULT_X,...(x||{})};
 return `        <exportkey number="${n}" page="${pg}" region="${e.region}" activation="${a}" tfl="${f}" dtl="${d}" localassign="${e.localassign}" interlockedgroup="${e.interlockedgroup}" levelcontrol="${e.levelcontrol}" keygrouptarget="${attr(e.keygrouptarget)}" ColourIndexOverride="${c}" dl="${e.dl}" autoL="${e.autoL}" target="${attr(t)}" />`}
function keysetXML(k){
 const m=meta[k],rot=PANELS[k].kind==="rotary",rows=[];
 if(rot)S.vpanel.pages.forEach((g,pi)=>{for(let c=0;c<12;c++){
  const tx=g.kx&&g.kx[c]||{},lx=g.lx&&g.lx[c]||{};
  if(g.k[c])rows.push(keyXML(talkKey(c),pi,tx.a??1,tx.f??0,tx.d??0,tx.c??0,g.k[c],tx.x));       // lever = talk
  if(g.l[c])rows.push(keyXML(listenKey(c),pi,lx.a??2,lx.f??0,lx.d??0,lx.c??0,g.l[c],lx.x))}});  // knob = listen
 else S[k].keys.forEach((o,i)=>{if(o)rows.push(keyXML(i,0,o.a,o.f,o.d,o.c||0,o.t,o.x))});
 const L=[`    <keyset panel="${attr(m.name)}" panelType="${attr(m.type)}" versionNo="3">`];
 if(rot){L.push("      <ShiftPages>");for(let p=0;p<VP_PAGES;p++)L.push(`        <ShiftPage pageName="${attr(S.vpanel.names[p]||"")}" pageIndex="${p}" />`);L.push("      </ShiftPages>")}
 else L.push("      <ShiftPages />");
 if(rows.length)L.push("      <keys>",...rows,"      </keys>");else L.push("      <keys />");
 L.push(S[k].bin?"      "+S[k].bin:"      <BinauralEntities />","    </keyset>");return L.join("\r\n")}
function keysetsOf(k){const keep=si[k],out=slots[k].map((_,i)=>{useSlot(k,i);return keysetXML(k)});useSlot(k,keep);return out}
function fileXML(list){
 return['<?xml version="1.0" encoding="utf-16"?>',"<ExportKeySets>",
  `  <exportedfromconfiguration><![CDATA[${cfg.replace(/\]\]>/g,"")}]]></exportedfromconfiguration>`,
  "  <keysets>",...list.flatMap(keysetsOf),"  </keysets>","</ExportKeySets>"].join("\r\n")}
const build=()=>{stash(cur);return["<?xml version=\"1.0\" encoding=\"utf-16\"?>","<ExportKeySets>",`  <exportedfromconfiguration><![CDATA[${cfg.replace(/\]\]>/g,"")}]]></exportedfromconfiguration>`,"  <keysets>",keysetXML(cur),"  </keysets>","</ExportKeySets>"].join("\r\n")};
const AUTO="ccPanelState";let saveT;
function autosave(merge){histCheck(merge);clearTimeout(saveT);saveT=setTimeout(flushSave,300)}
function flushSave(){clearTimeout(saveT);{try{stash(cur);const o={v:1,cur,cfg,si:{},slots:{}};
 for(const k in slots){o.si[k]=si[k];o.slots[k]=slots[k]}localStorage.setItem(AUTO,JSON.stringify(o))}catch(e){}}}
addEventListener("pagehide",flushSave);document.addEventListener("visibilitychange",()=>{if(document.hidden)flushSave()});
/* whole-config state: used by autosave, undo/redo, templates, compare and the config share link */
function stateObj(full){stash(cur);const o={v:1,cfg,si:{},slots:{}};for(const k in slots){o.si[k]=si[k];o.slots[k]=slots[k]}if(full)o.cur=cur;return o}
const snapStr=full=>JSON.stringify(stateObj(full),full?undefined:(k,v)=>k==="p"?undefined:v);   // page navigation is not an edit, so "p" is left out
function applyState(o){try{if(!o||o.v!==1)return false;const keepP=(S.vpanel&&S.vpanel.p)|0;
 for(const k in PANELS){const a=o.slots&&o.slots[k];if(!Array.isArray(a)||!a.length)continue;
  if(k==="vpanel"&&!a.every(x=>x.S&&x.S.pages&&x.S.pages.length===VP_PAGES))continue;
  if(k!=="vpanel"&&!a.every(x=>x.S&&Array.isArray(x.S.keys)))continue;
  slots[k]=a.map(x=>({S:x.S,meta:{name:String(x.meta.name||""),type:String(x.meta.type||PANELS[k].type)}}));
  if(k==="vpanel")slots[k].forEach(x=>{if(!(x.S.p>=0&&x.S.p<VP_PAGES))x.S.p=keepP;x.S.pages.forEach(g=>{g.lx=g.lx||{};g.kx=g.kx||{}})});
  si[k]=Math.min(o.si[k]|0,a.length-1);S[k]=slots[k][si[k]].S;meta[k]=slots[k][si[k]].meta}
 if(typeof o.cfg==="string")cfg=o.cfg;if(PANELS[o.cur])cur=o.cur;return true}catch(e){return false}}
const restore=()=>{try{return applyState(JSON.parse(localStorage.getItem(AUTO)))}catch(e){return false}};

/* undo / redo: every edit is a snapshot of the whole config (up to 100 steps) */
const hist={u:[],r:[],last:null,mt:0};
function histCheck(merge){const now=snapStr();
 if(hist.last!==null&&now!==hist.last){
  if(!(merge&&Date.now()-hist.mt<1500))hist.u.push(hist.last);   // typing in a text field counts as one step
  if(merge)hist.mt=Date.now();if(hist.u.length>100)hist.u.shift();hist.r=[]}
 hist.last=now;updUndo()}
function updUndo(){const u=$("#undoBtn"),r=$("#redoBtn");if(u){u.disabled=!hist.u.length;r.disabled=!hist.r.length}}
function stepHist(from,to,word){if(!from.length)return;to.push(hist.last);const t=from.pop();hist.last=t;
 const c=cur;applyState(JSON.parse(t));cur=c;sel=-1;$("#editor").hidden=true;switchTo(cur);msg(word)}
const undo=()=>stepHist(hist.u,hist.r,"Undone."),redo=()=>stepHist(hist.r,hist.u,"Redone.");
document.addEventListener("keydown",e=>{
 if(!(e.ctrlKey||e.metaKey)||/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName||""))||e.target.isContentEditable)return;
 const k=e.key.toLowerCase();if(k==="z"&&!e.shiftKey){e.preventDefault();undo()}else if(k==="y"||(k==="z"&&e.shiftKey)){e.preventDefault();redo()}});
function refresh(){drawBP();fillCp();fillBulkStart();$("#pv").textContent=build();renderCombo();autosave()}

/* ---------- checks before download ---------- */
function issuesFor(items){stash(cur);const out=[],ids={},unknown={};
 items.forEach(([k,i])=>{const x=slots[k][i],nm=(x.meta.name||"").trim(),vals=[];let n=0;
  if(k==="vpanel")x.S.pages.forEach(g=>{for(let c=0;c<12;c++){[g.l[c],g.k[c]].forEach(v=>{if(v){n++;vals.push(v)}})}});
  else x.S.keys.forEach(o=>{if(o&&o.t){n++;vals.push(o.t)}});
  const who=`${TITLES[k]} ${nm||"(no Panel ID)"}`;
  if(!nm)out.push(`${who}: the Panel ID is empty.`);
  if(!n)out.push(`${who}: no keys are assigned.`);
  if(nm){const key=nm;(ids[key]=ids[key]||[]).push(who)}
  if(strict())vals.forEach(v=>{if(!find(v))(unknown[v]=unknown[v]||new Set()).add(who)})});
 Object.values(ids).forEach(a=>{if(a.length>1)out.push(`Panel ID used more than once: ${a.join(" and ")}.`)});
 const u=Object.keys(unknown);if(u.length)out.push(`${u.length} target${u.length>1?"s are":" is"} not in your partyline list: ${u.slice(0,6).join(", ")}${u.length>6?`, and ${u.length-6} more`:""}.`);
 return out}
const allItems=()=>Object.keys(PANELS).flatMap(k=>slots[k].map((_,i)=>[k,i]));
function confirmIssues(items){const a=issuesFor(items);return !a.length||confirm("Check before downloading:\n\n- "+a.join("\n- ")+"\n\nDownload anyway?")}

/* ---------- download ---------- */
function utf16(s){const b=new Uint8Array(2+s.length*2);b[0]=255;b[1]=254;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);b[2+i*2]=c&255;b[3+i*2]=c>>8}return b}
function save(text,file){
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([utf16(text)],{type:"text/xml"}));a.download=file;a.click();URL.revokeObjectURL(a.href)}
const today=()=>new Date().toISOString().split("T")[0];
$("#dl").onclick=()=>confirmIssues([[cur,si[cur]]])&&save(build(),`${(meta[cur].name||"").trim()||"output"}_${today()}.ccl`);

/* combined file: several keysets in one ExportKeySets file (advanced) */
const TITLES={vpanel:"VPanel",fsii:"FSII beltpack",fse:"FSE beltpack"},inc={vpanel:false,fsii:false,fse:false};
function renderCombo(){
 const box=$("#combo");box.innerHTML="";
 Object.keys(PANELS).forEach(k=>{
  const ns=keysetsOf(k),n=ns.join("").match(/<exportkey /g)?.length||0;if(!n)inc[k]=false;
  const l=document.createElement("label"),c=document.createElement("input");
  l.className="chk";c.type="checkbox";c.checked=inc[k];c.disabled=!n;
  c.onchange=()=>{inc[k]=c.checked;$("#dlAll").disabled=!Object.values(inc).some(Boolean)};
  l.append(c,` ${TITLES[k]}${ns.length>1?" ×"+ns.length:""}: ${n?n+" keys":"no keys"} (${meta[k].type}, ${slots[k].map(x=>x.meta.name).join(", ")})`);
  box.appendChild(l)});
 $("#dlAll").disabled=!Object.values(inc).some(Boolean)}
$("#dlAll").onclick=()=>confirmIssues(Object.keys(PANELS).filter(k=>inc[k]).flatMap(k=>slots[k].map((_,i)=>[k,i])))&&save(fileXML(Object.keys(PANELS).filter(k=>inc[k])),`combined_${today()}.ccl`);
