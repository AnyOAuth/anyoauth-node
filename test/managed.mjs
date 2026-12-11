// Shipped integration tests: actual SDK, Fetch handler, Node/Express adapter and HTTP.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createAuth } from '../auth.js';
import { createAuth as expressAuth } from '../express.js';

const profile={subject:'usr_test',provider:'google',providerSubject:'123',name:'Test user',username:null,email:null,emailVerified:false,avatarUrl:null};
const attempts=new Map(),requests=[];
let scenario='pending',badLaunch=false;
const api=createServer(async(req,res)=>{
  let raw='';for await(const part of req)raw+=part;
  const input=JSON.parse(raw);requests.push({path:req.url,input});
  assert.equal(input.client_id,'test-client');assert.equal(input.client_secret,'test-secret');
  assert.equal(input.redirect_uri,'https://app.example/auth/callback');assert.match(input.session_key,/^[A-Za-z0-9_-]{43}$/);
  res.setHeader('Content-Type','application/json');
  if(req.url==='/v1/login/session'){
    attempts.set(input.session_key,{provider:input.provider});
    res.end(JSON.stringify({authorization_url:badLaunch?'https://evil.example/auth/login/aol_'+'l'.repeat(43):apiOrigin+'/auth/login/aol_'+'l'.repeat(43),expires_in:600}));return;
  }
  assert.equal(req.url,'/v1/login/result');
  const attempt=attempts.get(input.session_key);
  if(!attempt){res.statusCode=400;res.end('{"error":"invalid_session"}');return;}
  if(scenario==='pending'){res.end('{"status":"pending"}');return;}
  attempts.delete(input.session_key);
  const p={...profile,provider:attempt.provider};
  if(scenario==='wrong-provider')p.provider=attempt.provider==='google'?'github':'google';
  if(scenario==='large')p.name='x'.repeat(8000);
  res.end(JSON.stringify(scenario==='failed'?{status:'failed',error:'access_denied'}:scenario==='malformed'?{status:'succeeded'}:{status:'succeeded',profile:p}));
});
await new Promise(resolve=>api.listen(0,'127.0.0.1',resolve));
const apiOrigin='http://127.0.0.1:'+api.address().port;
const config={clientId:'test-client',clientSecret:'test-secret',origin:'https://app.example',baseUrl:apiOrigin};
const auth=createAuth(config);
const call=(path,init={})=>auth.handle(new Request(config.origin+path,init));
const cookies=response=>response.headers.getSetCookie().filter(s=>!s.includes('Max-Age=0')).map(s=>s.split(';')[0]).join('; ');
const login=async(provider='google')=>{
  const start=await call('/auth/login/'+provider);assert.equal(start.status,303);return {start,cookie:cookies(start)};
};
const callback=cookie=>call('/auth/callback',{headers:{Cookie:cookie}});
const read=cookie=>call('/auth/profile',{headers:{Cookie:cookie}});
try {
  for(const value of [undefined,null,[],false])assert.throws(()=>createAuth(value));
  for(const changes of [{origin:'https://app.example/'},{origin:'http://public.example'},{returnTo:'//evil.example'},{returnTo:'/\\evil.example'},{authPath:'/auth/'},{sessionMaxAge:0},{sessionMaxAge:1.5},{sessionSecret:'short'},{onLogin:true},{session:{}}])assert.throws(()=>createAuth({...config,...changes}));
  assert.throws(()=>createAuth({...config,origin:'https://APP.example'}));
  assert.throws(()=>createAuth({...config,sessionMaxAge:2592001}));
  assert.equal((await read('')).status,401);
  assert.equal((await call('/auth/login/other')).status,400);
  assert.equal((await call('/auth/login/google?returnTo=https://evil.example')).status,400);
  assert.equal((await call('/unknown')).status,404);
  assert.equal((await call('/auth/logout')).status,405);
  for(const path of ['/auth/profile','/auth/callback','/auth/login/google'])assert.equal((await call(path,{method:'POST'})).status,405);
  assert.equal((await call('/auth/unknown')).status,404);
  assert.equal((await auth.handle(new Request('https://evil.example/auth/profile'))).status,400);
  assert.equal(await auth.getProfile(new Request('https://evil.example/account')),null);
  const {start,cookie:pending}=await login();
  assert.equal(start.headers.get('Location'),apiOrigin+'/auth/login/aol_'+'l'.repeat(43));
  assert.match(start.headers.get('Set-Cookie'),/__Host-anyoauth_.*; Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+; Secure/);
  assert.ok(!pending.includes(requests.at(-1).input.session_key),'private keys never appear as plaintext in the cookie');
  const before=requests.length;
  assert.match((await callback('')).headers.get('Location'),/auth_error=sign_in_failed/);
  assert.match((await call('/auth/callback?',{headers:{Cookie:pending}})).headers.get('Location'),/auth_error=sign_in_failed/);
  assert.match((await callback(pending+'; '+pending)).headers.get('Location'),/auth_error=sign_in_failed/);
  assert.equal(requests.length,before,'invalid callbacks never call the API');
  const pendingResponse=await callback(pending);assert.equal(pendingResponse.status,202);assert.equal(pendingResponse.headers.getSetCookie().length,0);
  assert.equal((await read(pending)).status,401);
  scenario='succeeded';
  const completed=await callback(pending);assert.equal(completed.status,303);assert.equal(completed.headers.get('Location'),config.origin+'/');
  const authenticated=cookies(completed);assert.notEqual(authenticated,pending);
  assert.ok(!authenticated.includes(profile.subject));assert.ok(!authenticated.includes(profile.name));
  assert.deepEqual(await (await read(authenticated)).json(),profile);
  const cookieName=authenticated.split('=')[0];
  for(const token of ['invalid','ao2.a.b','ao1.*.abc','ao1.YQ.abc','x'.repeat(4000)])assert.equal((await read(cookieName+'='+token)).status,401);
  assert.equal(await createAuth({...config,sessionSecret:'s'.repeat(32)}).getProfile(new Request(config.origin+'/auth/profile',{headers:{Cookie:authenticated}})),null);
  assert.equal((await read(authenticated)).headers.get('Cache-Control'),'no-store');
  assert.match((await callback(pending)).headers.get('Location'),/auth_error=sign_in_failed/);
  assert.equal((await read(authenticated.slice(0,-2)+'xx')).status,401);
  assert.equal(await createAuth({...config,clientSecret:'rotated-secret'}).getProfile(new Request(config.origin+'/auth/profile',{headers:{Cookie:authenticated}})),null);
  // Purpose separation: a session ciphertext cannot serve as a pending-login cookie.
  assert.match((await callback(pending.split('=')[0]+'='+authenticated.slice(authenticated.indexOf('=')+1))).headers.get('Location'),/auth_error=sign_in_failed/);
  const originalNow=Date.now;Date.now=()=>originalNow()+86401*1000;
  try{assert.equal((await read(authenticated)).status,401);}finally{Date.now=originalNow;}
  const wrongLogout=await call('/auth/logout',{method:'POST',headers:{Origin:'https://evil.example',Cookie:authenticated}});assert.equal(wrongLogout.status,403);assert.equal(wrongLogout.headers.getSetCookie().length,0);
  const logout=await call('/auth/logout',{method:'POST',headers:{Origin:config.origin,Cookie:authenticated}});assert.equal(logout.status,204);assert.equal(logout.headers.getSetCookie().length,2);assert.ok(logout.headers.getSetCookie().every(s=>s.includes('Max-Age=0')));
  const failed=await login('github');scenario='failed';assert.match((await callback(failed.cookie)).headers.get('Location'),/auth_error=access_denied/);
  for(const mode of ['malformed','wrong-provider','large']){const attempt=await login();scenario=mode;const outcome=await callback(attempt.cookie);assert.match(outcome.headers.get('Location'),/auth_error=sign_in_failed/);assert.ok(outcome.headers.getSetCookie().every(s=>s.includes('Max-Age=0')));}
  badLaunch=true;assert.equal((await call('/auth/login/google')).status,502);badLaunch=false;
  let hookCalls=0;
  const hooked=createAuth({...config,onLogin:p=>{hookCalls++;p.subject='untrusted-mutation';}});
  scenario='succeeded';
  const begun=await hooked.handle(new Request(config.origin+'/auth/login/google'));
  const [first,second]=await Promise.all([hooked.handle(new Request(config.origin+'/auth/callback',{headers:{Cookie:cookies(begun)}})),hooked.handle(new Request(config.origin+'/auth/callback',{headers:{Cookie:cookies(begun)}}))]);
  assert.equal(hookCalls,1,'one remote result creates one application session');
  const success=[first,second].find(r=>!r.headers.get('Location').includes('auth_error'));
  assert.equal((await hooked.getProfile(new Request(config.origin+'/auth/profile',{headers:{Cookie:cookies(success)}}))).subject,profile.subject);
  // Custom storage is optional: the adapter keeps immediate server-side revocation.
  let stored=null;
  const custom=createAuth({...config,session:{read:()=>stored,create:p=>{stored=p;return {'Set-Cookie':'app_session=opaque; Path=/; HttpOnly; Secure; SameSite=Lax'};},destroy:()=>{stored=null;return {'Set-Cookie':'app_session=; Path=/; Max-Age=0'};}}});
  const customStart=await custom.handle(new Request(config.origin+'/auth/login/google'));
  const customFinish=await custom.handle(new Request(config.origin+'/auth/callback',{headers:{Cookie:cookies(customStart)}}));
  assert.match(customFinish.headers.get('Set-Cookie'),/app_session=opaque/);
  assert.deepEqual(await custom.getProfile(new Request(config.origin+'/auth/profile')),profile);
  assert.equal((await custom.handle(new Request(config.origin+'/auth/logout',{method:'POST',headers:{Origin:config.origin}}))).status,204);
  assert.equal(await custom.getProfile(new Request(config.origin+'/auth/profile')),null);
  assert.equal((await custom.handle(new Request(config.origin+'/auth/profile'))).status,401);
  const broken=createAuth({...config,session:{read:()=>{throw new Error('store unavailable');},create:()=>{},destroy:()=>{throw new Error('store unavailable');}}});
  assert.equal((await broken.handle(new Request(config.origin+'/auth/profile'))).status,503);
  assert.equal((await broken.handle(new Request(config.origin+'/auth/logout',{method:'POST',headers:{Origin:config.origin}}))).status,503);
  const noCookie=createAuth({...config,session:{read:()=>null,create:()=>{},destroy:()=>{}}});
  const noCookieStart=await noCookie.handle(new Request(config.origin+'/auth/login/google'));
  assert.equal((await noCookie.handle(new Request(config.origin+'/auth/callback',{headers:{Cookie:cookies(noCookieStart)}}))).headers.get('Location'),config.origin+'/');
  assert.equal((await noCookie.handle(new Request(config.origin+'/auth/logout',{method:'POST',headers:{Origin:config.origin}}))).status,204);
  const unexpected=createAuth({...config,session:{read:()=>null,create:()=>({'Location':'https://evil.example'}),destroy:()=>({'Location':'https://evil.example'})}});
  const unexpectedStart=await unexpected.handle(new Request(config.origin+'/auth/login/google'));
  assert.match((await unexpected.handle(new Request(config.origin+'/auth/callback',{headers:{Cookie:cookies(unexpectedStart)}}))).headers.get('Location'),/auth_error/);
  assert.equal((await unexpected.handle(new Request(config.origin+'/auth/logout',{method:'POST',headers:{Origin:config.origin}}))).status,503);
  // Actual Node HTTP requests through the Express-compatible middleware.
  const adapter=expressAuth(config),middleware=adapter.router();
  assert.deepEqual(await adapter.getProfile(new Request(config.origin+'/account',{headers:{Cookie:authenticated}})),profile);
  assert.deepEqual(await adapter.getProfile({url:'/account',headers:{Cookie:authenticated,'X-Multi':['one','two'],'X-Absent':undefined}}),profile);
  const mockResponse=()=>{const output={statusCode:200,values:{},body:null,setHeader(name,value){this.values[name]=value;},end(body){this.body=body;}};return output;};
  const outside=mockResponse();await middleware({url:'/outside',headers:{}},outside);assert.equal(outside.statusCode,404);
  for(const old of ['other=one',['other=one','another=two'],undefined]){
    const output=mockResponse();output.getHeader=()=>old;
    await middleware({url:'/auth/logout',method:'POST',headers:{Origin:config.origin}},output);
    assert.equal(output.statusCode,204);assert.deepEqual(output.values['Set-Cookie'].slice(0,Array.isArray(old)?old.length:old?1:0),Array.isArray(old)?old:old?[old]:[]);
  }
  const server=createServer((req,res)=>{req.originalUrl=req.url;req.url=req.url.replace(/^\/auth/,'');middleware(req,res,()=>{res.statusCode=404;res.end();});});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const local='http://127.0.0.1:'+server.address().port;
  try {
    const response=await fetch(local+'/auth/profile',{headers:{Cookie:authenticated}});assert.equal(response.status,200);assert.deepEqual(await response.json(),profile);
    const started=await fetch(local+'/auth/login/google',{redirect:'manual'});assert.equal(started.status,303);assert.match(started.headers.get('Set-Cookie'),/HttpOnly/);
    assert.equal((await fetch(local+'/elsewhere')).status,404);
    const mockedReq={method:'GET',url:'https://evil.example/',headers:{}};
    let code,body;await middleware(mockedReq,{set statusCode(value){code=value;},setHeader(){},end(value){body=value;}});assert.equal(code,500);assert.match(body,/auth_unavailable/);
  }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
  console.log('PASS managed auth: encrypted cookies, callbacks, expiry, project/purpose binding, one-time login, custom sessions, CSRF, logout and Express/Node routing');
}finally{api.closeAllConnections();await new Promise(resolve=>api.close(resolve));}
