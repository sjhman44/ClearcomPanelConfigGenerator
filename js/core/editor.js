/* Target autocomplete, the key editor, bulk fill and the VPanel page menu. */
/* ---------- target fields: autocomplete that only accepts entries from the list (free text when there is no list) ---------- */
const combos=new WeakMap();let noOpen=false;
const disp=v=>strict()&&find(v)?(find(v).label||v):v;
function setCombo(input,v){const c=combos.get(input);c.committed=v||"";input.value=disp(v||"");c.warn()}
function suggestions(q){
 q=q.trim().toLowerCase();
 const all=[...targets.filter(t=>t.value),...SPECIAL];
 if(!q)return all.slice(0,500);   // nothing typed: your list in its own order
 const rank=t=>{const l=(t.label||"").toLowerCase(),v=t.value.toLowerCase();
  if(!q)return 0;if(l.startsWith(q))return 0;if(v.startsWith(q))return 1;
  if(l.split(/[\s\-_]+/).some(w=>w.startsWith(q)))return 2;if(l.includes(q)||v.includes(q))return 3;return -1};
 return all.map(t=>[rank(t),t]).filter(x=>x[0]>=0)
  .sort((a,b)=>a[0]-b[0]||(a[1].label||a[1].value).localeCompare(b[1].label||b[1].value,undefined,{numeric:true}))
  .map(x=>x[1]).slice(0,500)}
function exactMatch(q){q=q.trim().toLowerCase();return q&&[...targets,...SPECIAL].find(t=>t.value&&(t.value.toLowerCase()===q||(t.label||"").toLowerCase()===q))}
function attachCombo(input,commit){
 const box=input.parentElement,list=document.createElement("ul"),note=document.createElement("small");
 list.className="combo-list";list.id=input.id+"-list";list.setAttribute("role","listbox");list.hidden=true;
 note.className="combo-warn";note.id=input.id+"-warn";note.hidden=true;
 const wrap=document.createElement("div"),btn=document.createElement("button");
 wrap.className="combo-wrap";btn.type="button";btn.className="combo-btn";btn.tabIndex=-1;btn.hidden=!strict();
 btn.setAttribute("aria-label","Show all targets");btn.textContent="\u25BE";
 input.replaceWith(wrap);wrap.append(input,btn,list);box.appendChild(note);
 input.setAttribute("role","combobox");input.setAttribute("aria-autocomplete","list");input.setAttribute("aria-expanded","false");
 input.setAttribute("aria-controls",list.id);input.setAttribute("aria-describedby",note.id);
 const c={committed:"",items:[],active:-1,btn,
  warn(){const v=c.committed,bad=strict()&&v&&!find(v);note.hidden=!bad;if(bad)note.textContent=`"${v}" is not in your partyline list, so EHX may not accept it.`}};
 combos.set(input,c);
 const close=()=>{list.hidden=true;input.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant");c.active=-1};
 const mark=()=>{[...list.children].forEach((li,i)=>li.setAttribute("aria-selected",i===c.active));
  const a=list.children[c.active];if(a){input.setAttribute("aria-activedescendant",a.id);a.scrollIntoView({block:"nearest"})}};
 const pickItem=t=>{c.committed=t.value;input.value=disp(t.value);close();c.warn();commit(t.value)};
 const open=()=>{
  const untouched=!input.value.trim()||(c.committed&&input.value===disp(c.committed));   // not typing yet: show every target
  c.items=suggestions(untouched?"":input.value);list.innerHTML="";
  if(!c.items.length){const li=document.createElement("li");li.className="none";li.textContent="Nothing in your list matches";list.appendChild(li)}
  c.items.forEach((t,i)=>{const li=document.createElement("li");li.id=`${list.id}-${i}`;li.setAttribute("role","option");
   const a=document.createElement("span"),b=document.createElement("small");a.textContent=t.label||t.value;b.textContent=t.value;li.append(a,b);
   li.onmousedown=e=>{e.preventDefault();pickItem(t)};list.appendChild(li)});
  const cur=untouched&&c.committed?c.items.findIndex(t=>t.value===c.committed):-1;
  c.active=c.items.length?Math.max(cur,0):-1;list.hidden=false;input.setAttribute("aria-expanded","true");mark()};
 input.addEventListener("input",()=>{
  if(!strict()){c.committed=input.value.trim();c.warn();commit(c.committed);return}   // no list: any text is accepted
  if(!input.value.trim()){c.committed="";c.warn();commit("")}                            // clearing the field clears the key
  open()});
 input.addEventListener("focus",()=>{if(strict()&&!noOpen){input.select();open()}});
 input.addEventListener("click",()=>{if(strict()&&list.hidden)open()});
 btn.addEventListener("mousedown",e=>{e.preventDefault();if(!strict())return;if(document.activeElement!==input)input.focus();if(list.hidden)open();else close()});
 input.addEventListener("keydown",e=>{
  if(!strict())return;
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(list.hidden)open();else if(c.items.length){c.active=(c.active+(e.key==="ArrowDown"?1:-1)+c.items.length)%c.items.length;mark()}}
  else if(e.key==="Enter"){if(!list.hidden&&c.items[c.active]){e.preventDefault();pickItem(c.items[c.active])}}
  else if(e.key==="Escape"&&!list.hidden){e.stopPropagation();input.value=disp(c.committed);close()}});
 input.addEventListener("blur",()=>{
  if(!strict()){close();return}
  const q=input.value.trim();
  if(!q||q===disp(c.committed)){close();return}
  const ex=exactMatch(q),sg=suggestions(q);
  if(ex)pickItem(ex);else if(sg.length===1)pickItem(sg[0]);   // one possible match: take it
  else{input.value=disp(c.committed);close()}                 // anything else is not in the list, so put the old value back
 });
}

/* ---------- key editor ---------- */
const blank=()=>({t:"",a:0,f:0,d:1,c:0,x:{}});
function pick(i){sel=i;drawBP();syncEd();$("#editor").hidden=false;
 $("#kt").textContent=isRot()?"Page "+(S.vpanel.p+1)+", channel "+(i+1):"Key "+kn(i);noOpen=true;$("#tg").focus();noOpen=false}
function modeIdx(k){return MODES.findIndex(x=>x[1]===k.a&&x[2]===k.f&&x[3]===k.d)}
const VDEF={l:2,k:1};   // a VPanel knob listens (activation 2), a lever talks (activation 1)
function exOf(g,w,c){const m=g[w+"x"][c]||{};return{a:m.a??VDEF[w],f:m.f??0,d:m.d??0}}
function setVMode(w,c,idx){const g=VP(),e=g[w+"x"][c]||{},m=MODES[idx];if(!m)return;Object.assign(e,{a:m[1],f:m[2],d:m[3]});
 if(e.a===VDEF[w]&&!e.f&&!e.d&&!e.c&&!Object.keys(e.x||{}).length)delete g[w+"x"][c];else g[w+"x"][c]=e}
function fillVModes(){const g=VP();
 [["l","#mdL"],["k","#mdT"]].forEach(([w,id])=>{const sl=$(id),has=!!g[w][sel],e=exOf(g,w,sel),i=MODES.findIndex(x=>x[1]===e.a&&x[2]===e.f&&x[3]===e.d);
  sl.innerHTML=MODES.map((x,j)=>`<option value="${j}">${x[0]}</option>`).join("")+(i<0?'<option value="-1">Imported (custom)</option>':"");
  sl.value=i;sl.disabled=!has})}
$("#mdL").onchange=e=>{setVMode("l",sel,+e.target.value);refresh();fillVModes()};
$("#mdT").onchange=e=>{setVMode("k",sel,+e.target.value);refresh();fillVModes()};
function syncRot(){const g=VP();setCombo($("#tk"),g.k[sel]||"");$("#lo").checked=!!g.l[sel]&&!g.k[sel];fillVModes()}
function syncEd(){
 const rot=isRot();
 $("#fMode").hidden=rot;$("#fTalk").hidden=!rot;$("#fLo").hidden=!rot;$("#fVModes").hidden=!rot;
 $("#tgl").textContent=rot?"Listen target (rotary knob)":"Target (partyline, group, or reply)";
 if(rot){setCombo($("#tg"),VP().l[sel]||"");syncRot();return}
 const k=keys[sel]||blank(),m=modeIdx(k);
 setCombo($("#tg"),k.t);
 $("#md").innerHTML=MODES.map((x,i)=>`<option value="${i}">${x[0]}</option>`).join("")+(m<0?'<option value="-1">Imported (custom)</option>':"");
 $("#md").value=m;
}
function commitTg(val){
 if(isRot()){const g=VP(),old=g.l[sel];g.l[sel]=val;if(g.k[sel]===old)g.k[sel]=val;syncRot();refresh();return}   // talk follows listen unless set separately
 const k=keys[sel]||{...blank(),...(val.startsWith("REPLY")?{a:1,f:0,d:0}:{})};
 k.t=val;keys[sel]=val?k:null;refresh();if(keys[sel])$("#md").value=modeIdx(keys[sel])}
function commitTk(val){VP().k[sel]=val;refresh()}
$("#lo").onchange=e=>{const g=VP();g.k[sel]=e.target.checked?"":g.l[sel];syncRot();refresh()};
$("#md").onchange=e=>{const m=MODES[e.target.value];if(m&&keys[sel]){Object.assign(keys[sel],{a:m[1],f:m[2],d:m[3]});refresh()}};
attachCombo($("#tg"),commitTg);attachCombo($("#tk"),commitTk);
$("#clr").onclick=()=>{if(isRot()){const g=VP();g.l[sel]=g.k[sel]="";delete g.lx[sel];delete g.kx[sel]}else keys[sel]=null;syncEd();refresh()};

/* ---------- bulk fill: assign the list to several keys in order ---------- */
function fillBulkStart(){const sl=$("#bkStart"),v=sl.value;sl.innerHTML="";
 targets.filter(t=>t.value).forEach(t=>{const o=document.createElement("option");o.value=t.value;o.textContent=t.label&&t.label!==t.value?`${t.label} (${t.value})`:t.value;sl.appendChild(o)});
 if(v)sl.value=v;$("#bkGo").disabled=!sl.options.length;
 $("#bkWhere").textContent=isRot()?`channels on page ${S.vpanel.p+1}`:"the keys of this beltpack (the reply key is not touched)"}
$("#bkGo").onclick=()=>{
 const list=targets.filter(t=>t.value);if(!list.length){msg("Load or build a partyline list first.");return}
 let at=Math.max(0,list.findIndex(t=>t.value===$("#bkStart").value)),n=0;const only=$("#bkEmpty").checked;
 if(isRot()){const g=VP();
  for(let c=0;c<12&&at<list.length;c++){if(only&&(g.l[c]||g.k[c]))continue;g.l[c]=g.k[c]=list[at++].value;delete g.lx[c];delete g.kx[c];n++}}
 else{const order=N===4?[0,1,2,3]:[0,1,2,3,5,6,7,8];
  for(const i of order){if(at>=list.length)break;if(only&&keys[i])continue;keys[i]={...blank(),t:list[at++].value};n++}}
 sel=-1;$("#editor").hidden=true;refresh();msg(n?`Filled ${n} key${n>1?"s":""} in list order.`:"Nothing to fill: every key already has a target (untick Only fill empty keys to overwrite).")};
$("#bkClr").onclick=()=>{
 if(!confirm(isRot()?`Clear every channel on page ${S.vpanel.p+1}?`:"Clear every key on this beltpack?"))return;
 if(isRot()){const g=VP();g.l.fill("");g.k.fill("");g.lx={};g.kx={}}else keys.fill(null);
 sel=-1;$("#editor").hidden=true;refresh();msg("Cleared.")};

/* ---------- VPanel page menu (blue Menu button) ---------- */
function openPageMenu(){
 const m=$("#pageMenu"),svg=$("#bp"),st=svg.parentElement.getBoundingClientRect(),r=svg.getBoundingClientRect(),box=$("#pageBtns");
 box.innerHTML="";
 S.vpanel.pages.forEach((g,i)=>{
  const n=g.l.filter((x,j)=>x||g.k[j]).length,b=document.createElement("button");
  b.type="button";b.textContent=`Page ${i+1}`+(n?` (${n})`:"");b.title=i===0?"Main page (pageIndex 0)":`Shift page ${i} (pageIndex ${i})`;b.setAttribute("aria-pressed",i===S.vpanel.p);
  b.onclick=()=>{S.vpanel.p=i;closePageMenu();sel=-1;$("#editor").hidden=true;refresh()};
  box.appendChild(b)});
 m.hidden=false;
 m.style.left=Math.max(8,r.left-st.left+114/700*r.width-24)+"px";
 m.style.top=(r.top-st.top+36/80*r.height)+"px";
 box.querySelector("button[aria-pressed=true]").focus()}
function closePageMenu(){$("#pageMenu").hidden=true}
document.addEventListener("keydown",e=>{if(e.key==="Escape")closePageMenu()});
document.addEventListener("click",e=>{if(!$("#pageMenu").hidden&&!e.target.closest("#pageMenu")&&!e.target.closest(".menuBtn"))closePageMenu()});
