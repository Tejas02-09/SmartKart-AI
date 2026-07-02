const fs=require("fs");
const path=require("path");
const {CATALOG}=require("./productCatalog");
const OUT=path.join(__dirname,"curatedProductImageUrls.js");
function extractPool(file,key){
  const src=fs.readFileSync(path.join(__dirname,file),"utf8");
  const start=src.indexOf("const "+key+" = {");
  if(start<0) return {};
  let i=start+("const "+key+" = ").length,d=0;
  for(;i<src.length;i++){if(src[i]==="{")d++;if(src[i]==="}"){d--;if(d===0)break;}}
  const block=src.slice(start+("const "+key+" = ").length,i+1);
  const raw=Function('"use strict"; const W=(p)=>"https://upload.wikimedia.org/wikipedia/commons/"+p; const WE=(p)=>"https://upload.wikimedia.org/wikipedia/en/"+p; return '+block+";")();
  const out={};
  for(const [k,v] of Object.entries(raw)) out[k]=v.map(u=>u.replace(/800px/g,"960px"));
  return out;
}
let legacy={}; try{legacy=require("./curatedProductImages.json");}catch{}
for(const k of Object.keys(legacy)) legacy[k]=legacy[k].map(u=>u.replace(/800px/g,"960px"));
let existing={}; try{existing=require("./curatedProductImageUrls");}catch{}
const pools=[extractPool("buildCuratedImageUrls.js","MANUAL"),existing,extractPool("createCuratedImages.js","CURATED"),legacy];
const allUrls=[];
for(const pool of pools) for(const urls of Object.values(pool)) for(const u of urls) if(u&&!allUrls.includes(u)) allUrls.push(u);
function brandOf(p){return p.brand.toLowerCase().replace(/[^a-z0-9]/g,"");}
function modelTokens(p){return String(p.model).toLowerCase().replace(/[^a-z0-9]+/g," ").split(" ").filter(t=>t.length>1&&!["gb","tb","pro","max","plus","gen","with"].includes(t));}
function scoreUrl(p,u){
  const b=brandOf(p); const t=u.toLowerCase(); let s=0;
  if(t.includes(b)) s+=5;
  for(const m of modelTokens(p)) if(t.includes(m)) s+=3;
  if(/logo|wordmark|flag|\.svg/i.test(t)) s-=20;
  return s;
}
const curated={};
const usedGlobal=new Set();
for(const p of CATALOG){
  if(existing[p.imgKey]?.length>=3&&!["beats-studio-pro","nothing-ear-2","ralph-lauren-classic-fit-polo-shirt","h-m-regular-fit-cotton-t-shirt"].includes(p.imgKey)){
    curated[p.imgKey]=existing[p.imgKey].slice(0,3); continue;
  }
  for(const pool of pools){if(pool[p.imgKey]?.length>=3){curated[p.imgKey]=pool[p.imgKey].slice(0,3);break;}}
  if(curated[p.imgKey]) continue;
  const ranked=allUrls.map(u=>({u,s:scoreUrl(p,u)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s);
  const pick=[];
  for(const {u} of ranked){
    if(pick.includes(u)) continue;
    if(usedGlobal.has(u)&&pick.length>=2) continue;
    pick.push(u);
    if(pick.length>=3) break;
  }
  if(pick.length<3){
    const b=brandOf(p);
    for(const u of allUrls){
      if(!u.toLowerCase().includes(b)||pick.includes(u)) continue;
      pick.push(u);
      if(pick.length>=3) break;
    }
  }
  if(pick.length>=3){curated[p.imgKey]=pick.slice(0,3); pick.forEach(u=>usedGlobal.add(u));}
}
fs.writeFileSync(OUT,"/** Brand-family assigned Wikimedia URLs */\nmodule.exports = "+JSON.stringify(curated,null,2)+";\n","utf8");
const ok=Object.keys(curated).filter(k=>curated[k].length>=3).length;
console.log("Assigned",ok+"/"+CATALOG.length);
const miss=CATALOG.filter(p=>!curated[p.imgKey]).map(p=>p.imgKey);
if(miss.length) console.log("Still missing",miss.length);
