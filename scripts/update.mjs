import {readFile,writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";

const root=new URL("../",import.meta.url);
const locations=JSON.parse(await readFile(new URL("data/locations.json",root),"utf8"));
const snapshotPath=process.env.PANAHON_SNAPSHOT_PATH||fileURLToPath(new URL("data/snapshot.json",root));
const now=new Date();
const nowIso=now.toISOString();
const API="https://api.open-meteo.com/v1/forecast";
const CAP="https://panahon.gov.ph/api/v1/cap-alerts";

async function fetchJson(url){const res=await fetch(url,{signal:AbortSignal.timeout(25000),headers:{Accept:"application/json"}});if(!res.ok)throw Error(`HTTP ${res.status}`);return res.json();}
async function readOld(){try{return JSON.parse(await readFile(snapshotPath,"utf8"));}catch{return {version:1,locations:[],advisories:{items:[]}};}}
function number(value){return Number.isFinite(value)?value:null;}
function localDate(value){if(!value)return NaN;const raw=String(value).trim();return Date.parse(/[zZ]$|[+-]\d\d:\d\d$/.test(raw)?raw:`${raw.replace(" ","T")}+08:00`);}
function parseAdvisories(feed){if(feed?.success!==true||!Array.isArray(feed.data?.alert_data))throw Error("Unexpected PAGASA CAP response");const items=[];for(const alert of feed.data.alert_data){if(!alert||alert.event==="NOTE")continue;const provinces=Array.isArray(alert.provinces)?alert.provinces:[];const matching=provinces.filter(x=>/\bbataan\b/i.test(String(x?.province||"")));if(!matching.length)continue;const sent=localDate(alert.issued_date),expires=localDate(alert.valid_date);if(!Number.isFinite(sent)||!Number.isFinite(expires)||sent>now.getTime()+300000||expires<=now.getTime()||!alert.identifier||!alert.headline)continue;items.push({id:String(alert.identifier),title:String(alert.headline).slice(0,220),sent:new Date(sent).toISOString(),expires:new Date(expires).toISOString(),area:matching.map(x=>[x.municipality,x.province].filter(Boolean).join(", ")).join("; "),severity:String(alert.severity||"Unknown"),url:"https://panahon.gov.ph/"});}return items.sort((a,b)=>Date.parse(b.sent)-Date.parse(a.sent));}

const old=await readOld();
const previousBySlug=new Map((old.locations||[]).map(x=>[x.slug,x]));
const next={version:1,updatedAt:nowIso,weather:{state:"unavailable",checkedAt:nowIso,lastSuccessAt:old.weather?.lastSuccessAt||null},advisories:{state:"unavailable",checkedAt:nowIso,lastSuccessAt:old.advisories?.lastSuccessAt||null,items:old.advisories?.items||[]},locations:locations.map(place=>({slug:place.slug,state:"unavailable",fetchedAt:previousBySlug.get(place.slug)?.fetchedAt||null,current:previousBySlug.get(place.slug)?.current||null,hourly:previousBySlug.get(place.slug)?.hourly||null}))};

try{
  const lat=locations.map(x=>x.latitude).join(",");
  const lon=locations.map(x=>x.longitude).join(",");
  const url=`${API}?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code&forecast_days=2&timezone=Asia%2FManila`;
  const raw=await fetchJson(url);
  const results=Array.isArray(raw)?raw:[raw];
  if(results.length!==locations.length)throw Error(`Expected ${locations.length} model locations, got ${results.length}`);
  next.locations=locations.map((place,index)=>{const item=results[index];const current=item?.current;const hourly=item?.hourly;if(!current||!Number.isFinite(current.temperature_2m)||!Array.isArray(hourly?.time)||!Array.isArray(hourly?.precipitation_probability))return next.locations[index];return {slug:place.slug,state:"ok",fetchedAt:nowIso,current:{temperature_2m:number(current.temperature_2m),apparent_temperature:number(current.apparent_temperature),precipitation:number(current.precipitation),weather_code:number(current.weather_code),wind_speed_10m:number(current.wind_speed_10m)},hourly:{time:hourly.time.slice(0,24),temperature_2m:hourly.temperature_2m.slice(0,24),precipitation_probability:hourly.precipitation_probability.slice(0,24),weather_code:hourly.weather_code.slice(0,24)}};});
  if(next.locations.some(x=>x.state==="ok")){next.weather={state:"ok",checkedAt:nowIso,lastSuccessAt:nowIso};}else throw Error("No location returned a complete forecast");
}catch(error){console.warn("Weather fetch unavailable:",error.message);}

try{const feed=await fetchJson(CAP);next.advisories={state:"ok",checkedAt:nowIso,lastSuccessAt:nowIso,items:parseAdvisories(feed)};}catch(error){console.warn("PAGASA feed unavailable:",error.message);}

await writeFile(snapshotPath,JSON.stringify(next,null,2)+"\n");
const good=next.locations.filter(x=>x.state==="ok").length;
console.log(`Snapshot checked ${nowIso}; weather locations ${good}/${locations.length}; PAGASA CAP ${next.advisories.state}; Bataan notices ${next.advisories.items.length}.`);
