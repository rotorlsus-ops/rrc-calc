const fs=require('fs');const [,, dir,...files]=process.argv;
const H=s=>{let h=0x811c9dc5;for(const c of new TextEncoder().encode(s)){h^=c;h=Math.imul(h,0x01000193)>>>0;}return ('0000000'+h.toString(16)).slice(-8);};
const key=t=>String(t).trim().replace(/\s+/g,' ').replace(/[.,!?:…~。！？，：、]+$/,'').trim();
const I={zh:JSON.parse(fs.readFileSync(dir+'/zh/phrases.json')),en:JSON.parse(fs.readFileSync(dir+'/en/phrases.json'))};
function clips(lg,t){const k=key(t);if(I[lg][H(k)])return 1;const hs=k.split(lg==='zh'?/(?<=[。！？，：、.!?:,])\s*/:/(?<=[.!?:,])\s+/).map(key).filter(Boolean).map(H);return hs.length>1&&hs.every(x=>I[lg][x]);}
const miss={zh:new Set(),en:new Set()},tot={zh:0,en:0};
for(const f of files)for(const line of fs.readFileSync(f,'utf8').split('\n')){const i=line.indexOf('\t');if(i<0)continue;const lg=line.slice(0,i),t=line.slice(i+1);if(!(lg in I))continue;tot[lg]++;if(!clips(lg,t))miss[lg].add(t);}
for(const lg of ['zh','en'])console.log(lg,'said',tot[lg],'miss',miss[lg].size,JSON.stringify([...miss[lg]].slice(0,40)));
