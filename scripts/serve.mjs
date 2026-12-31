import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {extname,join,normalize,resolve} from "node:path";
import {fileURLToPath} from "node:url";
const root=process.env.PANAHON_SERVE_DIR?resolve(process.env.PANAHON_SERVE_DIR):fileURLToPath(new URL("../",import.meta.url));
const port=4173;
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".json":"application/json; charset=utf-8",".svg":"image/svg+xml"};
createServer(async(req,res)=>{try{const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);const relative=normalize(pathname.replace(/^\/+/,"")||"index.html");if(relative.startsWith("..")){res.writeHead(403);return res.end("Forbidden");}const file=join(root,relative);const body=await readFile(file);res.writeHead(200,{"Content-Type":types[extname(file)]||"application/octet-stream","Cache-Control":"no-store"});res.end(body);}catch{res.writeHead(404);res.end("Not found");}}).listen(port,()=>console.log(`Panahon Bataan preview at http://localhost:${port}`));
