/* Print sheet, whole-config share link, templates, undo buttons. */
/* ---------- print / PDF sheet ---------- */
const esc=t=>String(t).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const cellH=(head,t,note)=>`<td><b>${esc(head)}</b><span class="nm">${t?esc(labelOf(t)):"&nbsp;"}</span>${t&&labelOf(t)!==t?`<small>${esc(t)}</small>`:""}${note?`<em>${esc(note)}</em>`:""}</td>`;
function printHTML(){stash(cur);let h=`<h1>Clear-Com key sheet</h1><p>Configuration ${esc(cfg)}, printed ${today()}</p>`,n=0;
 allItems().forEach(([k,i])=>{const x=slots[k][i];
  if(k==="vpanel"){x.S.pages.forEach((g,p)=>{
    const used=g.l.some((v,c)=>(v||g.k[c])&&!(c===6&&v==="REPLY1"&&g.k[c]==="REPLY1"&&!g.lx[c]&&!g.kx[c]));if(!used)return;n++;
    let rows="";for(let r=0;r<2;r++){rows+="<tr>";for(let c=r*6;c<r*6+6;c++){const l=g.l[c],t=g.k[c];
     const note=l&&!t?"listen only":!l&&t?"talk only":l&&t&&l!==t?"talk: "+labelOf(t):"";rows+=cellH("Ch "+(c+1),l||t,note)}rows+="</tr>"}
    h+=`<section><h2>VPanel ${esc(x.meta.name)} · page ${p+1}${x.S.names[p]?" · "+esc(x.S.names[p]):""}</h2><table class="grid">${rows}</table></section>`})}
  else{const ks=x.S.keys;if(!ks.some((o,j)=>o&&o.t&&!(j===4&&o.t==="REPLY1"&&!o.c&&!Object.keys(o.x||{}).length&&o.a===1&&!o.f&&!o.d)))return;n++;
   const order=PANELS[k].nKeys===5?[0,1,2,3,4]:[0,1,2,3,4,5,6,7,8];
   const cells=order.map(j=>{const o=ks[j],m=o?MODES.findIndex(q=>q[1]===o.a&&q[2]===o.f&&q[3]===o.d):-1;return cellH(kn(j),o&&o.t,o?(m<0?"custom":mname(m)):"")});
   h+=`<section><h2>${TITLES[k]} ${esc(x.meta.name)}</h2><table class="grid"><tr>${cells.slice(0,5).join("")}</tr>${cells.length>5?`<tr>${cells.slice(5).join("")}</tr>`:""}</table></section>`}});
 return n?h:""}
$("#printBtn").onclick=()=>{const h=printHTML();if(!h){msg("Nothing to print yet: assign some keys first.");return}$("#printArea").innerHTML=h;print()};

/* ---------- share the whole config by link, and named templates ---------- */
async function encodeObj(o){const raw=new TextEncoder().encode(JSON.stringify(o));
 return typeof CompressionStream==="function"?"z."+b64u(await pipe(raw,new CompressionStream("deflate-raw"))):"r."+b64u(raw)}
async function decodeObj(s){let u=unb64u(s.slice(2));if(s[0]==="z")u=await pipe(u,new DecompressionStream("deflate-raw"));return JSON.parse(new TextDecoder().decode(u))}
$("#shareAllBtn").onclick=async()=>{
 const u=location.origin+location.pathname+"#all="+await encodeObj({s:JSON.parse(snapStr(true)),pl:targets.filter(t=>t.value).map(t=>[t.value,t.label])});
 try{await navigator.clipboard.writeText(u);msg(`Link to this whole config copied (${u.length} characters). It holds every panel and your partyline list, and nothing is stored on a server.`)}
 catch(e){prompt("Copy this link:",u)}};
const TPL="ccTemplates";
const tplGet=()=>{try{return JSON.parse(localStorage.getItem(TPL))||{}}catch(e){return{}}};
function tplFill(){const sl=$("#tplSel"),t=tplGet(),names=Object.keys(t).sort();sl.innerHTML="";
 names.forEach(n=>{const o=document.createElement("option");o.value=n;o.textContent=n;sl.appendChild(o)});
 $("#tplLoad").disabled=$("#tplDel").disabled=!names.length}
$("#tplSave").onclick=()=>{const n=$("#tplName").value.trim();if(!n){msg("Give the template a name first.");return}
 const t=tplGet();if(t[n]&&!confirm(`Replace the template "${n}"?`))return;t[n]=snapStr(true);
 try{localStorage.setItem(TPL,JSON.stringify(t))}catch(e){msg("Could not save: browser storage is unavailable.");return}
 tplFill();$("#tplSel").value=n;msg(`Saved template "${n}" in this browser.`)};
$("#tplLoad").onclick=()=>{const n=$("#tplSel").value,t=tplGet();if(!t[n])return;
 if(!confirm(`Replace your current config with the template "${n}"? You can undo this.`))return;
 const c=cur;applyState(JSON.parse(t[n]));cur=c;sel=-1;$("#editor").hidden=true;switchTo(cur);msg(`Loaded template "${n}".`)};
$("#tplDel").onclick=()=>{const n=$("#tplSel").value,t=tplGet();if(!t[n]||!confirm(`Delete the template "${n}"?`))return;delete t[n];
 try{localStorage.setItem(TPL,JSON.stringify(t))}catch(e){}tplFill();msg(`Deleted "${n}".`)};
$("#undoBtn").onclick=undo;$("#redoBtn").onclick=redo;
