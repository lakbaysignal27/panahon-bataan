import {readFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
const root=new URL("../",import.meta.url);
const locations=JSON.parse(await readFile(new URL("data/locations.json",root),"utf8"));
const snapshot=JSON.parse(await readFile(process.env.PANAHON_SNAPSHOT_PATH||fileURLToPath(new URL("data/snapshot.json",root)),"utf8"));
const allowed=new Set(["ok","unavailable","not_checked"]);
if(!Array.isArray(locations)||locations.length!==12)throw Error("Expected all 12 Bataan LGUs");
const slugs=new Set();
for(const place of locations){if(!/^[a-z0-9-]+$/.test(place.slug)||slugs.has(place.slug))throw Error(`Invalid or duplicate slug: ${place.slug}`);slugs.add(place.slug);if(typeof place.name!=="string"||!Number.isFinite(place.latitude)||!Number.isFinite(place.longitude))throw Error(`Invalid location: ${place.slug}`);if(place.latitude<14||place.latitude>15.2||place.longitude<119.8||place.longitude>121)throw Error(`Coordinates outside Bataan bounds: ${place.slug}`);}
if(snapshot.version!==1||!Array.isArray(snapshot.locations)||snapshot.locations.length!==locations.length)throw Error("Snapshot does not match location list");
for(const place of locations){const row=snapshot.locations.find(x=>x.slug===place.slug);if(!row||!allowed.has(row.state))throw Error(`Missing or invalid snapshot row: ${place.slug}`);if(row.state==="ok"){if(!Number.isFinite(row.current?.temperature_2m)||!Array.isArray(row.hourly?.time)||!Array.isArray(row.hourly?.precipitation_probability))throw Error(`Incomplete forecast: ${place.slug}`);if(row.hourly.time.length!==row.hourly.precipitation_probability.length)throw Error(`Forecast array mismatch: ${place.slug}`);}}
if(!snapshot.advisories||!allowed.has(snapshot.advisories.state)||!Array.isArray(snapshot.advisories.items))throw Error("Invalid advisory state");
for(const item of snapshot.advisories.items){if(!item.id||!item.title||!Number.isFinite(Date.parse(item.sent))||!/^https:\/\//i.test(item.url))throw Error("Invalid advisory record");}
console.log(`Data checks passed: ${locations.length} LGUs, ${snapshot.locations.filter(x=>x.state==="ok").length} forecasts, ${snapshot.advisories.items.length} PAGASA advisory matches.`);
