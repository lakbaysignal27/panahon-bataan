import {cp,mkdir,rm} from "node:fs/promises";
import {join,resolve} from "node:path";
import {fileURLToPath} from "node:url";
const root=new URL("../",import.meta.url);
const output=process.env.PANAHON_BUILD_DIR?resolve(process.env.PANAHON_BUILD_DIR):fileURLToPath(new URL("_site/",root));
await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
await mkdir(join(output,"data"),{recursive:true});
for(const item of ["index.html",".nojekyll","assets","data/locations.json"]){await cp(fileURLToPath(new URL(item,root)),join(output,item),{recursive:true});}
await cp(process.env.PANAHON_SNAPSHOT_PATH||fileURLToPath(new URL("data/snapshot.json",root)),join(output,"data/snapshot.json"));
console.log("Built static site in _site/");
