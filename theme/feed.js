/* Gitee serves the signed catalog and the bilingual article bundles it identifies. */
async function followFeed(config, accept, unavailable = () => {}) {
  if (!config.repo) return;
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
  const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,"0")).join("");
  const decode=b=>JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(b));
  const key=Uint8Array.from(config.key.match(/../g), h=>parseInt(h,16));
  const slot="gta6-archive-v2:"+config.repo+":"+config.key;
  const origins={
    official:["https://www.rockstargames.com/newswire/article/","https://support.rockstargames.com/articles/","https://www.take2games.com/ir/news/"],
    cnf:["https://github.com/larpcity/larp/releases/tag/","https://git.gtahub.st/github/gamingwithhomie--larp/releases/tag/"],amd:["https://github.com/iceboerg00/larp-amd/releases/tag/"],
    rv:["https://github.com/VGLALALA/ReVictory-RDNA3/releases/tag/"],darner:["https://git.gtahub.st/TrustNo1/Darner/releases/tag/"]
  };
  let revision=0, known={}, busy=false;
  async function get(path){
    const url="https://gitee.com/api/v5/repos/"+config.repo+"/contents/"+path+"?ref="+encodeURIComponent(config.branch);
    const response=await fetch(url,{credentials:"omit",cache:"no-cache",signal:AbortSignal.timeout(20000)});
    if (!response.ok) {
      const message = response.status === 403 ? (await response.text()).slice(0,256) : "";
      const error = Error("Gitee HTTP "+response.status);
      error.rateLimited = response.status === 429 || /rate limit/i.test(message);
      const retryHeader = response.headers.get("Retry-After");
      const seconds = Number(retryHeader) || (Date.parse(retryHeader) - Date.now()) / 1000;
      error.retryAfter = seconds > 0 ? seconds * 1000 : 0;
      throw error;
    }
    const file=await response.json();
    if(file.encoding!=="base64"||typeof file.content!=="string"||file.content.length>1800000) throw Error("Invalid Gitee file "+path);
    return file.content;
  }
  async function apply(catalog,read){
    const env=decode(bytes(catalog)), payload=bytes(env.payload);
    if(!await GtaNewsSignature.verify(bytes(env.signature),payload,key,{zip215:false})) throw Error("Invalid catalog signature");
    const doc=decode(payload);
    if(doc.schema!==2||!Number.isSafeInteger(doc.revision)||doc.revision<1||!Number.isSafeInteger(doc.count)||doc.count<1||!Array.isArray(doc.bundles)) throw Error("Invalid catalog");
    if(doc.revision<=revision)return;
    const articles=[], files={};
    for(const b of doc.bundles){
      if(!/^downloads\/(official|cnf|amd|rv|darner)-[0-9a-f]{64}\.json$/.test(b.path)||!b.path.endsWith("-"+b.sha256+".json")) throw Error("Invalid bundle path");
      const encoded=known[b.path]||await read(b.path), raw=bytes(encoded);
      if(hex(await crypto.subtle.digest("SHA-256",raw))!==b.sha256)throw Error("Article checksum mismatch");
      const rows=decode(raw);
      if(!Array.isArray(rows)||rows.length!==b.count)throw Error("Invalid bundle count");
      for(const a of rows){
        if(!Object.hasOwn(origins,a.channel)||!origins[a.channel].some(p=>a.url.startsWith(p))||!/^auto-[0-9a-f]{20}$/.test(a.id)
          ||!/^\d{4}-\d\d-\d\d$/.test(a.date)||!["title","summary","chinese","english"].every(k=>typeof a[k]==="string"&&a[k].trim()))throw Error("Invalid article");
        articles.push(a);
      }
      files[b.path]=encoded;
    }
    if(articles.length!==doc.count||new Set(articles.map(a=>a.url)).size!==doc.count)throw Error("Incomplete archive");
    accept(articles); console.info("GTA VI news: verified revision "+doc.revision+", "+articles.length+" articles"); known=files; revision=doc.revision;
    try{localStorage.setItem(slot,JSON.stringify({catalog,files}));}catch{}
  }
  try{
    const cache=JSON.parse(localStorage.getItem(slot));
    if(cache)await apply(cache.catalog,async p=>cache.files[p]);
  }catch(e){console.warn("GTA VI cache:",String(e));}
  let retryDelay = 60_000;
  async function refresh(){
    if(busy)return;
    busy=true;
    let next = 30 * 60_000;
    try {
      await apply(await get("catalog.json"),get);
      retryDelay = 60_000;
    }
    catch(e){
      next = Math.max(retryDelay, e.retryAfter || 0);
      retryDelay = Math.min(retryDelay * 2, 30 * 60_000);
      if (!revision) unavailable(e.rateLimited ? "rate-limit" : "unavailable", Math.ceil(next / 60_000));
      console.warn("GTA VI Gitee:", String(e), "retry in", Math.ceil(next / 1000), "s");
    }
    finally{busy=false; window.setTimeout(refresh,next);}
  }
  await refresh();
}
