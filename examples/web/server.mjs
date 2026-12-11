// Run from the Node SDK repository: node examples/web/server.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createAuth } from '../../express.js';

export function createApp({auth}) {
  const router=auth.router();
  return createServer(async(req,res)=>{
    const pathname=new URL(req.url,auth.origin).pathname;
    if(pathname.startsWith(auth.authPath+'/'))return router(req,res);
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    if(req.method==='GET' && pathname.startsWith('/assets/')) {
      const files={'/assets/app.js':'assets/app.js','/assets/sdk/index.js':'assets/sdk/index.js','/assets/sdk/browser.js':'assets/sdk/browser.js'};
      if(files[pathname]){res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(await readFile(new URL(files[pathname],import.meta.url)));return;}
    }
    if(req.method!=='GET'||pathname!=='/'){res.statusCode=404;res.end('Not found');return;}
    res.setHeader('Content-Type','text/html; charset=utf-8');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'");
    res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>AnyOAuth quickstart</title><style>body{font:18px system-ui;max-width:680px;margin:64px auto;padding:0 24px}button{font:inherit;padding:12px 20px;margin:8px 8px 8px 0;cursor:pointer}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#eee;padding:20px}</style><h1>Google and GitHub login</h1><p id="message">Loading your session…</p><div id="signed-out" hidden><button id="google">Continue with Google</button><button id="github">Continue with GitHub</button></div><div id="signed-in" hidden><pre id="profile"></pre><button id="logout">Sign out</button></div><script type="module" src="/assets/app.js"></script></html>`);
  });
}

if(process.argv[1]===fileURLToPath(import.meta.url)) {
  const port=Number(process.env.PORT??3000);
  const origin=process.env.APP_ORIGIN??`http://localhost:${port}`;
  const auth=createAuth({clientId:process.env.ANYOAUTH_CLIENT_ID,clientSecret:process.env.ANYOAUTH_CLIENT_SECRET,origin,baseUrl:process.env.ANYOAUTH_API_ORIGIN??'https://api.anyoauth.com'});
  createApp({auth}).listen(port,()=>console.log(`Open ${origin}. Register ${origin}/auth/callback.`));
}
