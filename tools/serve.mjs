import { createServer } from 'node:http'
import { createReadStream, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const port=Number(process.env.PORT||4173)
createServer((req,res)=>{
  const test=process.argv.includes('--test')
  const path=({ '/':'index.html','/index.html':'index.html',...(test?{'/test':'checks/test.html'}:{}) })[new URL(req.url,'http://localhost').pathname]
  if(!path||!existsSync(path)){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
  createReadStream(path).pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('The Last Bell • http://127.0.0.1:'+port))

