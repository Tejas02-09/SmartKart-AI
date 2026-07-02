require("dotenv").config();
const fs = require("fs");
const path = require("path");
const https = require("https");
const { CATALOG } = require("./productCatalog");
const CURATED = require("./curatedProductImages.json");
const { PHOTOS_DIR, photoPath } = require("../utils/productImageUtils");
const UA = "SmartCart/1.0";
const BLOCKED = /googleplex|headquarters|hq_|office_building|company_logo|favicon|icon\.|\.svg$/i;
function altThumb(url){if(url.includes("/800px-"))return url.replace("/800px-","/440px-");return url;}
function download(url,dest){return new Promise((resolve)=>{https.get(url,{headers:{"User-Agent":UA,Accept:"image/*"}},(res)=>{if(res.statusCode>=300&&res.statusCode<400&&res.headers.location)return download(res.headers.location,dest).then(resolve);if(res.statusCode!==200){res.resume();return resolve(false);}const c=[];res.on("data",(x)=>c.push(x));res.on("end",()=>{const b=Buffer.concat(c);if(b.length<3000||BLOCKED.test(url))return resolve(false);fs.writeFileSync(dest,b);resolve(true);});}).on("error",()=>resolve(false));});}
(async()=>{fs.mkdirSync(PHOTOS_DIR,{recursive:true});const report={ok:[],failed:[]};for(let i=0;i<CATALOG.length;i++){const slug=CATALOG[i].imgKey;const urls=CURATED[slug];process.stdout.write(`[${i+1}/100] ${slug} `);if(!urls||urls.length<2){report.failed.push({slug,reason:"no urls"});console.log("NO URLS");continue;}const saved=[];for(const u of [urls[0],urls[1],altThumb(urls[0]),altThumb(urls[1])]){if(saved.length>=2)break;const slot=saved.length+1;const dest=path.join(PHOTOS_DIR,`${slug}-${slot}.jpg`);if(await download(u,dest))saved.push(photoPath(`${slug}-${slot}.jpg`));}if(saved.length>=2){report.ok.push({slug,images:saved});console.log("OK");}else{report.failed.push({slug,urls,saved});console.log("FAIL",saved.length);}}fs.writeFileSync(path.join(__dirname,"imageRebuildReport.json"),JSON.stringify(report,null,2));console.log(`Done: ${report.ok.length} ok, ${report.failed.length} failed`);})().catch(e=>{console.error(e);process.exit(1);});
