import assert from 'node:assert/strict';
import { generateKeyPairSync, sign, webcrypto, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('./theme/feed.js',import.meta.url),'utf8');
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
const config={repo:'example/news',branch:'master',key:publicKey.export({type:'spki',format:'der'}).subarray(-32).toString('hex')};
const article={channel:'cnf',url:'https://git.gtahub.st/github/gamingwithhomie--larp/releases/tag/v1',date:'2026-12-09',id:'auto-01234567890123456789',title:'测试',english:'Original markdown',chinese:'中文',summary:'更新'};
let raw=Buffer.from(JSON.stringify([article]));
const hash=createHash('sha256').update(raw).digest('hex');
function envelope(revision,key=privateKey,checksum=hash){
  const payload=Buffer.from(JSON.stringify({schema:2,revision,count:1,bundles:[{path:'downloads/cnf-'+checksum+'.json',sha256:checksum,count:1}]}));
  return Buffer.from(JSON.stringify({payload:payload.toString('base64'),signature:sign(null,payload,key).toString('base64')})).toString('base64');
}
let reply=envelope(2),cache=new Map(), throttled=false, timer;
const context=vm.createContext({crypto:{subtle:{
   digest:webcrypto.subtle.digest.bind(webcrypto.subtle),
   importKey:async()=>{throw new DOMException('Algorithm: Unrecognized name','NotSupportedError')}
 }},Uint8Array,TextDecoder,atob,AbortSignal,console:{warn(){},info(){}},window:{setTimeout(fn,delay){timer={fn,delay}}},
 localStorage:{getItem:k=>cache.get(k)??null,setItem:(k,v)=>cache.set(k,v)},fetch:async url=>{
   if(throttled)return {ok:false,status:403,text:async()=>'403 Forbidden (Rate Limit Exceeded)',headers:{get:()=>null}};
   if(!reply)throw Error('offline');
   return {ok:true,json:async()=>({encoding:'base64',content:url.includes('catalog.json')?reply:raw.toString('base64')})};
 }});
vm.runInContext(readFileSync(new URL('./theme/vendor/ed25519.js',import.meta.url),'utf8'),context);
vm.runInContext(src,context);
const read=async()=>{const seen=[];await context.followFeed(config,a=>seen.push(a[0].english));return seen};
assert.deepEqual(await read(),['Original markdown']);
reply=null;assert.deepEqual(await read(),['Original markdown']);
reply=envelope(1);assert.deepEqual(await read(),['Original markdown']);
reply=envelope(3,generateKeyPairSync('ed25519').privateKey);assert.deepEqual(await read(),['Original markdown']);
reply=envelope(3,privateKey,'f'.repeat(64));assert.deepEqual(await read(),['Original markdown']);
reply=envelope(3);assert.deepEqual(await read(),['Original markdown','Original markdown']);
console.log('Verified full archive downloads, offline articles, rollback, bad signatures and modified bundles.');

cache.clear();
throttled = true;
const states = [], received = [];
await context.followFeed(config, rows=>received.push(rows.length), (...args)=>states.push(args));
assert.deepEqual(states, [['rate-limit',1]]);
assert.equal(timer.delay,60_000);
throttled=false;
await timer.fn();
assert.deepEqual(received,[1]);
assert.equal(timer.delay,30*60_000);

for (const [url, expected] of [
  ['https://github.com/larpcity/larp/releases/tag/v1.2.5', ['Original markdown']],
  ['https://github.com/other/larp/releases/tag/v1.2.5', []]
]) {
  cache.clear();
  raw = Buffer.from(JSON.stringify([{...article, url}]));
  reply = envelope(4, privateKey, createHash('sha256').update(raw).digest('hex'));
  assert.deepEqual(await read(), expected);
}
