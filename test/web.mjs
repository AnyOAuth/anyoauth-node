import assert from 'node:assert/strict';
import { createAuth } from '../express.js';
import { createApp } from '../examples/web/server.mjs';

const app=createApp({auth:createAuth({clientId:'example',clientSecret:'fixture-secret',origin:'http://localhost:3000'})});
await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+app.address().port;
try {
  const response=await fetch(origin);assert.equal(response.status,200);const html=await response.text();
  assert.match(html,/Continue with Google/);assert.match(html,/Continue with GitHub/);assert.match(html,/Sign out/);
  assert.match(response.headers.get('Content-Security-Policy'),/script-src 'self'/);
  for(const path of ['/assets/app.js','/assets/sdk/index.js','/assets/sdk/browser.js']){const script=await fetch(origin+path);assert.equal(script.status,200);assert.match(script.headers.get('Content-Type'),/javascript/);assert.ok((await script.text()).length>100);}
  assert.equal((await fetch(origin+'/assets/unknown.js')).status,404);
  assert.equal((await fetch(origin+'/auth/profile')).status,401);
  assert.equal((await fetch(origin+'/auth/logout',{method:'POST',headers:{Origin:'https://evil.example'}})).status,403);
  assert.equal((await fetch(origin+'/auth/logout',{method:'POST',headers:{Origin:'http://localhost:3000'}})).status,204);
  console.log('PASS quickstart example: real browser SDK assets, provider buttons, backend router and logout');
}finally{app.closeAllConnections();await new Promise(resolve=>app.close(resolve));}
