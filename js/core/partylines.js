/* Partyline list: loading, the list editor, share link and QR code. */
/* ---------- partylines ---------- */
function stored(){
 try{const a=JSON.parse(localStorage.getItem(OWN));if(Array.isArray(a)&&a.length)return{list:a,src:"your uploaded list"}}catch(e){}
 try{for(let i=0;i<localStorage.length;i++){
  const v=JSON.parse(localStorage.getItem(localStorage.key(i))),l=Array.isArray(v)?v:v&&v.targets;
  if(Array.isArray(l)&&l.length&&l[0]&&"value" in l[0]&&"label" in l[0])return{list:l,src:"your saved partylines"}}}catch(e){}
 return null}
async function loadTargets(){
 const s=stored();if(s)return s;
 for(const u of ["data/targets.json"]){
  try{const r=await fetch(u);if(r.ok){const j=await r.json();return{list:j.targets||j,src:u}}}catch(e){}}
 return{list:[],src:null}}
/* with a list loaded, panel fields only accept entries from it; with no list they accept any text */
function listChanged(){if(!$("#editor").hidden)syncEd();$("#freeNote").hidden=strict();document.querySelectorAll(".combo-btn").forEach(b=>b.hidden=!strict())}
function onTargets(src){
 targets=targets.filter(t=>t&&t.value);   // the blank first entry in older JSON files is not a real target
 refresh();listChanged();hideQR();
 if(!$("#tedit").hidden)renderTE();
 msg(src?`${targets.length} targets loaded from ${src}.`:"No partyline list yet, so you can type any target. A list from your matrix is recommended, because its IDs are what actually work in the system: use Edit list, upload a JSON, or open a share link.")}
$("#pf").onchange=async e=>{
 try{const j=JSON.parse(await e.target.files[0].text()),a=(j.targets||j).filter(t=>t&&typeof t.value==="string");
  if(!a.length)throw 0;targets=a;try{localStorage.setItem(OWN,JSON.stringify(a))}catch(x){}
  onTargets("your uploaded list")}catch(x){msg('That file has no targets. Expected {"targets":[{"value":"CNF.1.3","label":"Audio"}]}')}};



/* ---------- target list editor: build the list by hand instead of uploading one ---------- */
const prefixOf=()=>{const p=$("#teP").value.trim()||"CNF.0.";return p.endsWith(".")?p:p+"."};
function saveTargets(){try{localStorage.setItem(OWN,JSON.stringify(targets.filter(t=>t.value).map(({value,label})=>({value,label}))))}catch(e){}}
function applyTargets(note){
 saveTargets();refresh();listChanged();markDupes();hideQR();
 msg(note||`${targets.filter(t=>t.value).length} targets (edited here, saved in this browser).`)}
function markDupes(){
 const seen={};document.querySelectorAll("#teTable tbody input.id").forEach(i=>{const v=i.value.trim();if(v)seen[v]=(seen[v]||0)+1});
 document.querySelectorAll("#teTable tbody input.id").forEach(i=>i.classList.toggle("dup",seen[i.value.trim()]>1))}
/* Changing a target's ID in the list moves every key already assigned to it, on all panels and keysets. */
function renameKeys(from,to){stash(cur);for(const k in slots)slots[k].forEach(x=>{
 if(k==="vpanel")x.S.pages.forEach(g=>{for(let i=0;i<12;i++){if(g.l[i]===from)g.l[i]=to;if(g.k[i]===from)g.k[i]=to}});
 else x.S.keys.forEach(o=>{if(o&&o.t===from)o.t=to})})}
function renderTE(){
 const tb=$("#teTable tbody");tb.innerHTML="";
 targets.forEach(t=>{
  const tr=document.createElement("tr"),a=document.createElement("input"),b=document.createElement("input"),x=document.createElement("button");
  a.className="id";a.value=t.value;a.autocomplete="off";a.setAttribute("aria-label","Target ID");a.placeholder="CNF.0.1";
  b.className="nm";b.value=t.label;b.autocomplete="off";b.setAttribute("aria-label","Name");b.placeholder="Name shown on the panel";
  x.type="button";x.textContent="Remove";x.setAttribute("aria-label","Remove "+(t.value||"this row"));
  a.oninput=()=>{const old=t.value;t.value=a.value.trim();if(old&&t.value&&old!==t.value&&!targets.some(o=>o!==t&&o.value===old))renameKeys(old,t.value);applyTargets()};
  b.oninput=()=>{t.label=b.value;if(b.value.trim())delete t._new;applyTargets()};
  b.onkeydown=e=>{if(e.key==="Enter"&&b.value.trim()){e.preventDefault();addRow()}};   // Enter adds the next row
  x.onclick=()=>{targets.splice(targets.indexOf(t),1);renderTE();applyTargets()};
  [a,b,x].forEach(n=>{const td=document.createElement("td");td.appendChild(n);tr.appendChild(td)});
  tb.appendChild(tr)});
 markDupes();$("#teCount").textContent=targets.filter(t=>t.value).length+" targets"}
function setTE(open){   // the button says what it will do: Edit list when closed, Hide list when open
 $("#tedit").hidden=!open;$("#teBtn").setAttribute("aria-expanded",String(open));$("#teBtn").textContent=open?"Hide list":"Edit list";
 if(open)renderTE()}
$("#teBtn").onclick=()=>setTE($("#tedit").hidden);
function nextId(){
 const pre=prefixOf(),re=new RegExp("^"+pre.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(\\d+)$");let mx=0;
 targets.forEach(t=>{const m=re.exec(t.value);if(m)mx=Math.max(mx,+m[1])});return pre+(mx+1)}
function addRow(){
 targets.push({value:nextId(),label:"",_new:true});renderTE();applyTargets();   // _new: added by Add row and not named yet
 const r=document.querySelectorAll("#teTable tbody input.nm");r[r.length-1].focus()}   // the ID is filled in, so go straight to the name
$("#teAdd").onclick=addRow;
$("#teGen").onclick=()=>{
 const pre=prefixOf(),a=+$("#teFrom").value,b=+$("#teTo").value,lp=$("#teLP").value;
 if(!(a>=0&&b>=a&&b-a<1000)){msg("Check the From and To numbers.");return}
 const have=new Set(targets.map(t=>t.value));let n=0;
 for(let i=a;i<=b;i++){const v=pre+i;if(have.has(v))continue;targets.push({value:v,label:lp+i});n++}
 renderTE();applyTargets(`Added ${n} targets (${pre}${a} to ${pre}${b}).`)};
$("#tePasteBtn").onclick=()=>{
 const lines=$("#tePaste").value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);if(!lines.length)return;
 const pre=prefixOf();if($("#tePasteRep").checked)targets=[];
 const re=new RegExp("^"+pre.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(\\d+)$");
 let next=1+Math.max(0,...targets.map(t=>{const m=re.exec(t.value);return m?+m[1]:0}));
 const have=new Map(targets.map(t=>[t.value,t]));let added=0,updated=0;
 lines.forEach(l=>{
  const m=/^([^\t,]+)[\t,]\s*(.*)$/.exec(l);let v,lbl;
  if(m){v=m[1].trim();lbl=m[2].trim()}else{v=pre+next++;lbl=l}   // a name on its own becomes the next partyline
  const ex=have.get(v);if(ex){ex.label=lbl;updated++}else{const t={value:v,label:lbl};targets.push(t);have.set(v,t);added++}});
 $("#tePaste").value="";renderTE();applyTargets(`Pasted: ${added} added, ${updated} updated.`)};
$("#teSave").onclick=()=>{
 markDupes();
 if(document.querySelector("#teTable input.dup")){msg("Some IDs are used twice (shown in red). Fix them, then press Save.");return}
 const before=targets.length;targets=targets.filter(t=>t.value&&!(t._new&&!(t.label||"").trim()));   // empty rows and rows added but never named
 const dropped=before-targets.length;
 saveTargets();renderTE();applyTargets(`Saved ${targets.length} targets${dropped?` (${dropped} unfinished row${dropped>1?"s":""} removed)`:""}. They are kept in this browser. Use Download JSON or Copy share link to pass them on.`);
 setTE(false)};
$("#teClear").onclick=()=>{if(!confirm("Remove every target from the list?"))return;targets=[];renderTE();applyTargets("List cleared.")};
$("#teDl").onclick=()=>{
 const j=JSON.stringify({targets:[{value:"",label:""},...targets.filter(t=>t.value)]},null,2),a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([j],{type:"application/json"}));a.download="targets.json";a.click();URL.revokeObjectURL(a.href)};

/* ---------- share link: partylines packed into the URL fragment (nothing is stored or sent anywhere) ---------- */
const b64u=u=>{let t="";for(let i=0;i<u.length;i+=8192)t+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(t).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")};
const unb64u=s=>{s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
async function pipe(u,stream){return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(stream)).arrayBuffer())}
async function encodeTargets(list){
 const raw=new TextEncoder().encode(JSON.stringify(list.filter(t=>t.value).map(t=>[t.value,t.label])));
 return typeof CompressionStream==="function"?"z."+b64u(await pipe(raw,new CompressionStream("deflate-raw"))):"r."+b64u(raw)}
async function decodeTargets(s){
 let u=unb64u(s.slice(2));if(s[0]==="z")u=await pipe(u,new DecompressionStream("deflate-raw"));
 return JSON.parse(new TextDecoder().decode(u)).map(([value,label])=>({value,label}))}
async function shareURL(){return location.origin+location.pathname+"#pl="+await encodeTargets(targets)}
$("#shareBtn").onclick=async()=>{
 const u=await shareURL();
 try{await navigator.clipboard.writeText(u);msg(`Share link copied (${u.length} characters).`)}
 catch(e){prompt("Copy this link:",u)}
 if(u.length>8000)msg($("#pc").textContent+" It is long, so some chat apps may cut it off.")};
function hideQR(){$("#qr").hidden=true;$("#qrBtn").textContent="Show QR code";$("#qrBtn").setAttribute("aria-expanded","false")}
$("#qrBtn").onclick=async()=>{
 if(!$("#qr").hidden){hideQR();return}
 const u=await shareURL(),c=$("#qr");
 if(typeof QRious==="undefined"){msg("The QR library did not load. Check your connection.");return}
 if(u.length>2400){c.hidden=true;msg("This list is too large for a QR code. Use the share link instead.");return}
 new QRious({element:c,value:u,size:240,level:"L"});c.hidden=false;$("#qrBtn").textContent="Hide QR code";$("#qrBtn").setAttribute("aria-expanded","true");msg("Scan the code to open the page with these partylines.")};
async function fromAll(){
 if(!location.hash.startsWith("#all="))return null;
 try{const o=await decodeObj(location.hash.slice(5));return o&&o.s?o:null}catch(e){return null}}
async function fromHash(){
 if(!location.hash.startsWith("#pl="))return null;
 try{return await decodeTargets(location.hash.slice(4))}catch(e){return false}}
