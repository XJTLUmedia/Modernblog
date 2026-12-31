import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiClient } from '../dist/client.js';

test('only HTTPS or local HTTP; no credentials or fragments', () => {
  for(const baseUrl of ['ftp://example.com','http://example.com','https://user:pass@example.com','https://example.com/?x=1','https://example.com/#x']) assert.throws(()=>new ApiClient({baseUrl}));
  assert.doesNotThrow(()=>new ApiClient({baseUrl:'http://localhost:3000'}));
});
test('each request has an abort deadline and rejects redirects; response 401 clears prior privileges', async()=>{
  const original=globalThis.fetch;
  const client=new ApiClient({baseUrl:'https://example.com',cookies:{modernblog_session:'synthetic'}});
  client.setSession({userId:'test',email:'demo@example.com',name:null,role:'admin',isAdmin:true});
  try{
    globalThis.fetch=async(url,opts)=>{assert(String(url).startsWith('https://example.com/'));assert.equal(opts.redirect,'error');assert(opts.signal instanceof AbortSignal);return new Response('{"error":"expired"}',{status:401})};
    assert(client.isAdmin());await client.get('/api/test');assert(!client.isAuthenticated());assert(!client.isAdmin());assert.equal(client.getSession(),null);
  }finally{globalThis.fetch=original}
});
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
test('stdio account switch and failed logout cannot retain admin privileges', {timeout:20000}, async()=>{
  const child=spawn(process.execPath,['--import',fileURLToPath(new URL('mock-blog-api.mjs',import.meta.url)),fileURLToPath(new URL('../dist/index.js',import.meta.url))],{env:{...process.env,BLOG_API_URL:'https://example.com'},stdio:['pipe','pipe','pipe']});
  const pending=new Map();let seq=0;
  createInterface({input:child.stdout}).on('line',l=>{const r=JSON.parse(l);pending.get(r.id)?.(r)});
  const req=(method,params)=>new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>reject(Error(method+' timeout')),6000);pending.set(id,r=>{clearTimeout(timer);pending.delete(id);resolve(r)});child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')});
  const tool=async(name,args={})=>{const r=await req('tools/call',{name,arguments:args});return JSON.parse(r.result.content[0].text)};
  try{
    assert((await req('initialize',{protocolVersion:'2025-03-26',capabilities:{},clientInfo:{name:'test',version:'1'}})).result.serverInfo);
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n');
    const list=await req('tools/list');assert(list.result.tools.length>=60);
    await tool('auth_login',{email:'admin@example.com',password:'synthetic-password'});
    assert.equal((await tool('auth_whoami')).admin,true);
    await tool('auth_login',{email:'other@example.com',password:'wrong-test-password'});
    let state=await tool('auth_whoami');assert.equal(state.authenticated,false);assert.equal(state.admin,false);
    await tool('auth_login',{email:'admin@example.com',password:'synthetic-password'});
    await tool('auth_logout');
    state=await tool('auth_whoami');assert.equal(state.authenticated,false);assert.equal(state.admin,false);
  } finally { child.stdin.end();child.kill(); }
});
