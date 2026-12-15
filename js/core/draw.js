/* SVG drawings of the FSII, FSE and VPanel. */
/* ---------- beltpack drawings (FSII = 4 channel, FSE = 8 channel) ---------- */
const kn=i=>i<4?"ABCD"[i]:i===4?"REPLY":"Top "+(i-4);
function replyKey(x,y,w,h,col="#e8ecee",ph="#d9a35f",fill="#2a1d1f",rx=8,fs=12){const k=keys[4],g=el("g",{class:"key"+(sel===4?" sel":""),"data-i":4,tabindex:0,role:"button","aria-label":"Reply key"+(k?": "+lab(k):": empty")});
 el("rect",{class:"lcd",x,y,width:w,height:h,rx,style:"fill:"+fill},g);
 const t=el("text",{x:x+w/2,y:y+h/2+fs/3,fill:k?col:ph,style:"font:600 "+fs+"px Barlow Condensed,sans-serif"},g);t.textContent=k?lab(k).slice(0,10):"REPLY";
 g.onclick=()=>pick(4);g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(4)}}}
function drawFSE(p){
 p.setAttribute("viewBox","0 50 700 255");p.style.minWidth="460px";p.style.maxWidth="700px";p.style.margin="0 auto";
 el("path",{d:"M100,70 Q350,56 600,70 L690,175 Q698,250 640,292 L60,292 Q2,250 10,175 Z",fill:"#2b2f34",stroke:"#14161a","stroke-width":3});
 for(let i=5;i<9;i++){
  const x=188+(i-5)*85,k=keys[i];
  const g=el("g",{class:"key"+(i===sel?" sel":""),"data-i":i,tabindex:0,role:"button","aria-label":"Key "+kn(i)+(k?": "+lab(k):": empty")});
  el("rect",{class:"lcd",x,y:84,width:72,height:26,rx:5,style:"fill:#15181b"},g);
  if(k){const t=el("text",{x:x+36,y:101,fill:"#e8ecee",style:"font:600 11px Barlow Condensed,sans-serif"},g);t.textContent=lab(k).slice(0,9)}
  else{const n=i-4;for(let j=0;j<n;j++)el("circle",{cx:x+36+(j-(n-1)/2)*9,cy:97,r:2.3,fill:"#7a858e"},g)}   // 1 to 4 dots until a target is assigned
  g.onclick=()=>pick(i);g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(i)}};
 }
 el("rect",{x:48,y:126,width:604,height:150,rx:30,fill:"#1d2024"});
 el("rect",{x:175,y:148,width:350,height:112,rx:8,fill:"#050607",stroke:"#3a4046"});
 el("rect",{x:183,y:155,width:334,height:98,rx:3,fill:"#0b0f13"});
 [0,1,2].forEach(i=>el("rect",{x:484+i*7,y:164-i*3,width:4,height:3+i*3,fill:"#3ddc84"}));
 const R=[[62,150,88,68,"#1f3b2a","#46d68a",195,208],[550,150,88,68,"#1f3b2a","#46d68a",508,208],[78,226,72,42,"#3a1f22","#e8505b",195,240],[550,226,72,42,"#3a1f22","#e8505b",508,240]];
 R.forEach(([x,y,w,h,f,c,tx,ty],i)=>{
  const k=keys[i],g=el("g",{class:"key"+(i===sel?" sel":""),"data-i":i,tabindex:0,role:"button","aria-label":"Key "+"ABCD"[i]+(k?": "+lab(k):": empty")});
  el("rect",{class:"lcd",x,y,width:w,height:h,rx:12,style:"fill:"+f},g);
  const t=el("text",{x:x+w/2,y:y+h/2+(h>50?11:8),fill:c,style:"font:700 "+(h>50?32:24)+"px Barlow Condensed,sans-serif"},g);t.textContent="ABCD"[i];
  g.onclick=()=>pick(i);g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(i)}};
  const st=el("text",{x:tx,y:ty,"text-anchor":i%2?"end":"start",fill:k?("#e8ecee"):"#3d4750",style:"font:600 18px Barlow Condensed,sans-serif"});st.textContent=k?lab(k).slice(0,10):"-";
 });
}
function drawFS2(p){
 p.setAttribute("viewBox","0 172 700 253");p.style.minWidth="440px";p.style.maxWidth="660px";p.style.margin="0 auto";
 el("path",{d:"M78,200 Q350,170 622,200 L664,238 L36,238 Z",fill:"#323a47"});
 el("path",{d:"M78,200 Q350,170 622,200",fill:"none",stroke:"#566174","stroke-width":2});
 el("rect",{x:22,y:226,width:656,height:190,rx:78,fill:"#1b1e22"});
 el("rect",{x:40,y:246,width:620,height:152,rx:62,fill:"#3a495d"});
 el("text",{x:450,y:300,style:"font:700 24px Barlow Condensed,sans-serif",fill:"#dfe5eb"}).textContent="";
 el("rect",{x:263,y:265,width:177,height:103,rx:6,fill:"#07090b"});
 el("rect",{x:275,y:277,width:153,height:79,rx:2,fill:"#0d1216"});
 const KP=[[108,325,46],[597,322,46],[201,347,34],[502,347,34]],SP=[[283,305],[357,305],[283,340],[357,340]];
 for(let i=0;i<4;i++){
  const [cx,cy,r]=KP[i],k=keys[i],L="ABCD"[i];
  const g=el("g",{class:"key"+(i===sel?" sel":""),"data-i":i,tabindex:0,role:"button","aria-label":"Key "+L+(k?": "+lab(k):": empty")});
  el("circle",{class:"lcd",cx,cy,r,style:"fill:#2a3038"},g);
  if(k)el("circle",{cx,cy,r:r-7,fill:"none",stroke:"#e8ecee","stroke-width":3,opacity:.85},g);
  const t=el("text",{x:cx,y:cy+(r>40?11:9),fill:"#aab3bc",style:"font:600 "+(r>40?34:26)+"px Barlow Condensed,sans-serif"},g);t.textContent=L;
  g.onclick=()=>pick(i);g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(i)}};
  const st=el("text",{x:SP[i][0],y:SP[i][1],fill:k?"#ffe400":"#3d4750",style:"font:600 14px Barlow Condensed,sans-serif"});
  st.textContent=L+" "+(k?lab(k).slice(0,6):"-");
 }
}


/* ---------- VPanel: knob = listen key, lever = talk key ---------- */
/* channel c: listen key = c (top row) or c+6 (bottom row), talk key = listen key + 6 */
const listenKey=c=>c<6?c:c+6,talkKey=c=>listenKey(c)+6;
function keyInfo(n){
 if(n<6)return{ch:n,talk:false};if(n<12)return{ch:n-6,talk:true};
 if(n<18)return{ch:n-6,talk:false};if(n<24)return{ch:n-12,talk:true};return null}
function drawVP(p){
 p.setAttribute("viewBox","0 0 700 80");p.style.minWidth="880px";p.style.maxWidth="1300px";p.style.margin="0 auto";
 el("rect",{width:700,height:80,rx:2,fill:"#262b30"});
 [0,672].forEach(x=>{el("rect",{x,y:0,width:28,height:80,fill:"#1a1e22"});for(let i=0;i<7;i++)el("rect",{x:x+5,y:8+i*10,width:18,height:3,rx:1.5,fill:"#0e1114"})});
 el("circle",{cx:56,cy:22,r:12,fill:"#101315",stroke:"#555d64"});
 [[-5,-3.5],[5,-3.5],[-3.5,4.5],[3.5,4.5]].forEach(([x,y])=>el("circle",{cx:56+x,cy:22+y,r:1.4,fill:"#8c949a"}));
 el("circle",{cx:56,cy:57,r:12,fill:"#1d2a1f",stroke:"#6b8a6e"});el("circle",{cx:56,cy:57,r:5,fill:"#080a09"});
 el("rect",{x:92,y:43,width:14,height:7,fill:"#0a0c0d",stroke:"#555d64",rx:1});
 [[96,14],[114,14],[96,26]].forEach(([x,y])=>el("rect",{x,y,width:12,height:7,rx:3.5,fill:"#2f66c4"}));
 const mg=el("g",{class:"menuBtn",tabindex:0,role:"button","aria-label":"Menu: change page, currently page "+(S.vpanel.p+1)});
 el("title",{},mg).textContent="Menu: change page";
 el("rect",{x:111,y:23,width:18,height:13,fill:"transparent"},mg);
 el("rect",{x:114,y:26,width:12,height:7,rx:3.5,fill:"#2f66c4"},mg);
 const ml=el("text",{x:127,y:39.5,fill:"#9fb4c7","text-anchor":"end",style:"font:600 5.2px Barlow Condensed,sans-serif"});ml.textContent="Additional pages";
 mg.onclick=()=>$("#pageMenu").hidden?openPageMenu():closePageMenu();
 mg.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();mg.onclick()}};
 const pt=el("text",{x:110,y:64,fill:"#f08a24","text-anchor":"middle",style:"font:600 5px Barlow Condensed,sans-serif"});pt.textContent="PAGE "+(S.vpanel.p+1);
 const g0=VP();
 for(let i=0;i<12;i++){
  const x=142+(i%6)*61.5,y=i<6?9:43,l=g0.l[i],k=g0.k[i],name=labelOf(l||k);
  const note=l&&!k?"LISTEN ONLY":!l&&k?"TALK ONLY":l&&k&&l!==k?"TALK: "+labelOf(k).slice(0,8):"";
  const g=el("g",{class:"key"+(i===sel?" sel":""),"data-i":i,tabindex:0,role:"button","aria-label":"Channel "+(i+1)+(l||k?": "+name+(note?", "+note.toLowerCase():""):": empty")});
  el("circle",{cx:x+7,cy:y+11,r:6.5,fill:"#15181b",stroke:"#4a525a","stroke-width":.6},g);
  el("circle",{cx:x+7,cy:y+11,r:2.2,fill:l?"#3ddc84":"#2a3038"},g);
  el("rect",{class:"lcd",x:x+16,y,width:44,height:21,rx:2},g);
  if(l||k){const a=el("text",{x:x+38,y:y+10,fill:"#ffe400",style:"font:600 6.4px Courier New,monospace"},g);a.textContent=name.slice(0,10);
   if(note){const b=el("text",{x:x+38,y:y+17,fill:"#f08a24",style:"font:600 4px Barlow Condensed,sans-serif"},g);b.textContent=note}}
  el("rect",{x:x+16,y:y+23,width:44,height:5,rx:2.5,fill:k?"#d9433f":"#7b8288"},g);
  g.onclick=()=>pick(i);g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();pick(i)}};
 }
 el("circle",{cx:547,cy:40,r:26,fill:"#14181b",stroke:"#3c444b"});
 for(let r=6;r<26;r+=5)el("circle",{cx:547,cy:40,r,fill:"none",stroke:"#2a3036"});
 [[618,62],[650,62]].forEach(([x,y])=>{el("circle",{cx:x,cy:y,r:7,fill:"#14181b",stroke:"#3c444b"});el("circle",{cx:x,cy:y,r:4.5,fill:"#f08a24"})});
}

function drawBP(){
 const p=$("#bp");p.innerHTML="";p.style.minWidth="";
 if(isRot())return drawVP(p);
 if(N===4){drawFS2(p);replyKey(305,192,90,26,"#ffe400","#ffe400")}else{drawFSE(p);replyKey(316,226,68,18,"#e8ecee","#8d98a1","#20262c",3,10)}
}
