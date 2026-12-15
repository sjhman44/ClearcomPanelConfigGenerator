/* Panel definitions, per-panel state and shared helpers. */
/* Clear-Com EHX panel configurator: VPanel (12 channels x 9 pages), FSII beltpack (4), FSE beltpack (8)
 * File format (from real EHX exports): <ExportKeySets><keysets><keyset panel panelType versionNo> ... one keyset per panel */
const $=s=>document.querySelector(s);
const NS="http://www.w3.org/2000/svg";
const ZERO="00000000-0000-0000-0000-000000000000";
const OWN="ccPanelTargets";
const VP_PAGES=9; // VPanel pages = ShiftPage entries: pageIndex 0 (main) plus 8 shift pages
const DEFAULT_X={region:"0",localassign:"1",interlockedgroup:"0",levelcontrol:"0",keygrouptarget:ZERO,dl:"0",autoL:"0"};

const PANELS={
 vpanel:{kind:"rotary",type:"V1RURotary",name:"PRT.0.607",
  hint:"Click a channel to set its target. The green knob light shows listen and the red lever shows talk. Click the bottom-right blue button (Menu) to change page: the main page plus 8 shift pages."},
 fsii:{kind:"keys",N:4,nKeys:5,type:"FreeSpeakIIBeltpack",name:"PRT.0.600",
  hint:"Click a key to assign it. Keys A to D are on the front. The reply key (key 4) is optional and is only written if you assign it."},
 fse:{kind:"keys",N:8,nKeys:9,type:"FreeSpeakEdgeBeltpack",name:"PRT.0.615",
  hint:"Click a key to assign it. Keys A to D are on the front, the reply key (key 4) is under the top row, and the four top buttons are keys 5 to 8."}
};
const MODES=[["Talk / listen (mutable)",0,0,1],["Listen only",2,0,0],["Talk, force listen",0,1,0],["Force listen only",2,1,0],["Talk only",1,0,0],["Talk while listen",0,0,0]];
const SPECIAL=[{value:"REPLY1",label:"REPLY"}];

let cur="vpanel",keys=[],N=4,sel=-1,targets=[],cfg="IC_2_STAND_STANDARD";
const S={};
const meta={};Object.keys(PANELS).forEach(k=>meta[k]={name:PANELS[k].name,type:PANELS[k].type});
/* A file can hold several keysets of one panel type (e.g. two FSE beltpacks). slots[k] holds them all; S[k] and meta[k] always point at the one being edited. */
const slots={},si={};
function stash(k){slots[k][si[k]]={S:S[k],meta:meta[k]}}
function useSlot(k,i){stash(k);si[k]=i;S[k]=slots[k][i].S;meta[k]=slots[k][i].meta}

/* A blank panel matches a blank EHX export: REPLY1 on VPanel channel 7 of every page, REPLY1 on FSE key 4, nothing on FSII.
 * empty=true starts with nothing at all (used when importing, so keys missing from the file stay unassigned). */
function resetPanel(k,empty){
 const rep=()=>empty?null:{t:"REPLY1",a:1,f:0,d:0,c:0,x:{}};
 if(k==="vpanel"){
  S.vpanel={p:0,bin:"",names:Array(VP_PAGES).fill(""),pages:Array.from({length:VP_PAGES},()=>{
   const g={l:Array(12).fill(""),k:Array(12).fill(""),lx:{},kx:{}};if(!empty)g.l[6]=g.k[6]="REPLY1";return g})};
 }else{
  S[k]={bin:"",keys:Array(PANELS[k].nKeys).fill(null)};
  if(k==="fse")S.fse.keys[4]=rep();
 }
}
Object.keys(PANELS).forEach(k=>{resetPanel(k);slots[k]=[{S:S[k],meta:meta[k]}];si[k]=0});
const VP=()=>S.vpanel.pages[S.vpanel.p];
const isRot=()=>PANELS[cur].kind==="rotary";

function el(t,a,p){const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);(p||$("#bp")).appendChild(e);return e}
const find=v=>[...targets,...SPECIAL].find(t=>t.value===v);
const labelOf=t=>t?((find(t)||{}).label||t):"";
const lab=k=>labelOf(k.t);
const msg=t=>{$("#pc").textContent=t};
const strict=()=>targets.some(t=>t.value);   // true once a partyline list is loaded: fields then only accept entries from it
