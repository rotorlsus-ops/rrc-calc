/* 台股買進計算機 — 畫面與資料。只讀公開股價，沒有下單、沒有券商連線。 */
"use strict";
const E=window.TWE;
const $=id=>document.getElementById(id);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const fmt=(x,d)=>x==null||!isFinite(x)?'-':Number(x).toLocaleString('zh-TW',{minimumFractionDigits:d==null?0:d,maximumFractionDigits:d==null?2:d});
const pct=x=>x==null||!isFinite(x)?'-':(x*100).toFixed(0)+'%';
const pct1=x=>x==null||!isFinite(x)?'-':(x>=0?'+':'')+(x*100).toFixed(1)+'%';
const sgR=x=>x==null||!isFinite(x)?'-':(x>=0?'+':'')+x.toFixed(2)+'R';
const ymd=t=>{const d=new Date(t);return`${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`};
const iso=t=>new Date(t).toISOString().slice(0,10);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const tmo=ms=>{try{return AbortSignal.timeout(ms)}catch(e){return undefined}};
// 手機（Safari）直接抓 Yahoo、證交所會被擋（CORS），擋到就改走公開轉接站，記住哪一條通
const PX=[['直接',u=>u],['轉接1',u=>'https://api.allorigins.win/raw?url='+encodeURIComponent(u)],['轉接2',u=>'https://api.codetabs.com/v1/proxy/?quest='+encodeURIComponent(u)],['轉接3',u=>'https://api.allorigins.win/get?url='+encodeURIComponent(u),j=>JSON.parse(j.contents)]];
const PXR={};try{Object.assign(PXR,JSON.parse(localStorage.getItem('pxRoute2')||'{}'))}catch(e){}
const PXUSED={};
const PXDEAD={};
async function xjson(url,ms){const host=new URL(url).host;if(PXDEAD[host]&&Date.now()-PXDEAD[host]<5*6e4)throw new Error('連不上（直接和轉接站都不通，5 分鐘後再試）');const pref=PXR[host];const order=PX.map((_,i)=>i);if(pref!=null&&pref<PX.length){order.splice(order.indexOf(pref),1);order.unshift(pref)}
 let err,http=0;for(const i of order){try{const r=await fetch(PX[i][1](url),{signal:tmo(i?Math.max(ms,25000):ms),cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);let j=JSON.parse(await r.text());if(PX[i][2])j=PX[i][2](j);if(PXR[host]!==i){PXR[host]=i;try{localStorage.setItem('pxRoute2',JSON.stringify(PXR))}catch(e){}}PXUSED[host]=PX[i][0];return j}catch(e){err=e;if(/^HTTP/.test(e.message||''))http=1}}
 if(!http)PXDEAD[host]=Date.now();throw err||new Error('抓不到')}

function toast(t){const x=$('toast');x.textContent=t;x.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>x.classList.remove('on'),1800)}

// ---------- 儲存（localStorage ＋ IndexedDB 兩份） ----------
const LS={get(k,d){try{const v=localStorage.getItem('tw:'+k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('tw:'+k,JSON.stringify(v));return true}catch(e){return false}}};
const MEM=new Map();const IDB={db:null,open(){return new Promise(r=>{try{if(IDB.db)return r(IDB.db);const q=indexedDB.open('twcalc',1);q.onupgradeneeded=()=>{q.result.createObjectStore('kv')};q.onsuccess=()=>{IDB.db=q.result;r(IDB.db)};q.onerror=()=>r(null)}catch(e){r(null)}})},
 async get(k){const db=await IDB.open();if(!db)return MEM.has(k)?MEM.get(k):null;return new Promise(r=>{try{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>r(q.result==null?null:q.result);q.onerror=()=>r(null)}catch(e){r(null)}})},
 async set(k,v){const db=await IDB.open();if(!db){MEM.set(k,v);return false}return new Promise(r=>{try{const tx=db.transaction('kv','readwrite');tx.objectStore('kv').put(v,k);tx.oncomplete=()=>r(true);tx.onerror=()=>r(false)}catch(e){r(false)}})}};
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}

// ---------- 狀態 ----------
const S={code:null,name:'',type:'',K:null,A:null,L:null,adj:'',src:'',busy:false};
let LEARN=LS.get('learn',{});   // code → 學習結果
let FAV=LS.get('fav',[]);       // [{code,name}]
let FAVV=LS.get('favv',{});     // code → 最近判斷摘要
let JOUR=LS.get('jour',[]);     // 模擬交易
let LIST=[];                    // 股票清單
IDB.get('learn').then(m=>{if(m&&typeof m==='object'){let n=0;for(const k of Object.keys(m)){if(!LEARN[k]||(m[k].at||0)>(LEARN[k].at||0)){LEARN[k]=m[k];n++}}if(n){LS.set('learn',LEARN);if(S.K)renderAll()}}});
IDB.get('jour').then(m=>{if(Array.isArray(m)&&m.length>JOUR.length){JOUR=m;LS.set('jour',JOUR);renderJournal()}});
IDB.get('fav').then(m=>{if(Array.isArray(m)&&m.length&&!FAV.length){FAV=m;LS.set('fav',FAV);renderFav()}});
const saveLearn=()=>{LS.set('learn',LEARN);IDB.set('learn',JSON.parse(JSON.stringify(LEARN)))};
const saveFav=()=>{LS.set('fav',FAV);LS.set('favv',FAVV);IDB.set('fav',FAV)};
const saveJour=()=>{LS.set('jour',JOUR);IDB.set('jour',JOUR)};

// ---------- 設定 ----------
const SETK=['cap','riskp','disc','minFee','slip','token','fugleKey','buyMode','learnMode'];
for(const k of SETK){const v=LS.get('set_'+k,null);if(v!=null)$(k).value=v;$(k).addEventListener('change',()=>{LS.set('set_'+k,$(k).value);if(k==='token')return;if(k==='fugleKey'){fgTest();return}if(S.K)renderAll();renderCalc()})}
const num=id=>{const v=parseFloat($(id).value);return isFinite(v)?v:null};
const costCfg=code=>({disc:num('disc')??1,minFee:num('minFee')??20,slip:(num('slip')??0.1)/100,etf:E.isEtf(code)});
const planCfg=code=>Object.assign(costCfg(code),{cap:num('cap')||0,riskp:(num('riskp')||0)*coach().f});

// ---------- 資料：FinMind（日 K，跨網域可讀）→ Yahoo → 貼上 ----------
const FM='https://api.finmindtrade.com/api/v4/data';
async function fm(params){const u=new URL(FM);for(const[k,v]of Object.entries(params))u.searchParams.set(k,v);const tk=($('token').value||'').trim();if(tk)u.searchParams.set('token',tk);
 const r=await fetch(u.toString(),{signal:tmo(25000)});let j=null;try{j=await r.json()}catch(e){}
 if(!r.ok||!j||j.status!==200){const m=(j&&j.msg)||('HTTP '+r.status);const e=new Error(m);e.http=r.status;e.limit=r.status===402||/limit|upper/i.test(m);throw e}return j.data||[]}
async function loadList(){const c=LS.get('list',null);if(c&&Date.now()-c.at<7*864e5&&c.items&&c.items.length>500){LIST=c.items;fillList();return}
 try{const d=await fm({dataset:'TaiwanStockInfo'});const m=new Map();for(const r of d){if(!r.stock_id)continue;const o=m.get(r.stock_id);if(!o)m.set(r.stock_id,{id:r.stock_id,n:r.stock_name,t:r.type,ind:r.industry_category});}
  if(m.size<100)throw new Error('清單是空的');LIST=[...m.values()].sort((a,b)=>a.id.localeCompare(b.id));LS.set('list',{at:Date.now(),items:LIST});fillList()}
 catch(e){if(c&&c.items){LIST=c.items;fillList();$('listNote').textContent+=' （清單更新失敗，先用上次的）'}else $('listNote').textContent='讀不到股票清單（'+e.message+'）。還是可以直接輸入代號，例如 2330。'}}
function fillList(){const dl=$('stockList');dl.textContent='';const f=document.createDocumentFragment();for(const s of LIST){const o=document.createElement('option');o.value=s.id+' '+s.n;f.append(o)}dl.append(f);const tw=LIST.filter(x=>x.t==='twse').length,tp=LIST.filter(x=>x.t==='tpex').length;$('listNote').textContent=`股票清單：上市 ${tw}、上櫃 ${tp}、其他 ${LIST.length-tw-tp}（含 ETF）。輸入代號或名稱都可以。`}
function findStock(q){q=(q||'').trim();if(!q)return null;const code=q.split(/\s+/)[0];let s=LIST.find(x=>x.id===code);if(s)return s;s=LIST.find(x=>x.n===q)||LIST.find(x=>x.n&&x.n.includes(q));if(s)return s;if(/^[0-9A-Z]{4,6}$/i.test(code))return{id:code.toUpperCase(),n:'',t:''};return null}

// K 線快取：原始資料（未還原）＋股利事件
// 減資、股票分割（股數變了 → 價格和成交量都要調整）。抓不到時，買賣時會用「跳空超過漲跌停」來猜
async function getEvents(code,today,old){const out=[];let ok=0;
 try{const a=await fm({dataset:'TaiwanStockCapitalReductionReferencePrice',data_id:code,start_date:'2008-01-01',end_date:today});ok++;for(const x of a){const b=+x.ClosingPriceonTheLastTradingDay,f=+(x.PostReductionReferencePrice||x.OpeningReferencePrice);if(x.date&&b>0&&f>0)out.push([x.date,b,f,'減資'])}}catch(e){}
 try{const a=await fm({dataset:'TaiwanStockSplitPrice',data_id:code,start_date:'2008-01-01',end_date:today});ok++;for(const x of a){const b=+x.before_price,f=+x.after_price;if(x.date&&b>0&&f>0)out.push([x.date,b,f,'分割'])}}catch(e){}
 return ok?out:(old||[])}
// 加權指數（大盤）：所有股票共用，3 小時更新一次
let MKT=null;async function ensureMkt(){if(MKT&&Date.now()-MKT.at<3*36e5)return;let m=await IDB.get('mkt');if(m&&Date.now()-m.at<3*36e5){MKT=m;return}
 try{const start=m&&m.rows&&m.rows.length>500?m.rows[m.rows.length-10][0]:'2008-01-01';const d=await fm({dataset:'TaiwanStockPrice',data_id:'TAIEX',start_date:start,end_date:iso(Date.now())});const rows=d.filter(r=>r.close>0).map(r=>[r.date,+r.close]);if(!rows.length)throw new Error('empty');
  const all=m&&m.rows&&start!=='2008-01-01'?m.rows.filter(r=>r[0]<start).concat(rows):rows;MKT={rows:all,at:Date.now()};await IDB.set('mkt',MKT)}catch(e){if(m)MKT=m}}
async function getCandles(code,force,onMsg){try{await ensureMkt()}catch(e){}let c=await IDB.get('k_'+code);const today=iso(Date.now());
 const tp=twP(Date.now()),lastD=c&&c.rows&&c.rows.length?String(c.rows[c.rows.length-1][0]):'',waitNew=tp.wd>0&&tp.wd<6&&tp.hm>=14*60+30&&lastD<tp.day;
 const fresh=c&&!force&&c.at&&(Date.now()-c.at<(waitNew?30*6e4:3*36e5))&&(c.src!=='FinMind'||(c.instAt&&c.evt));
 if(!fresh){try{const start=c&&c.rows&&c.rows.length>600?c.rows[Math.max(0,c.rows.length-10)][0]:'2008-01-01';onMsg&&onMsg('正在抓 '+code+' 的日 K（FinMind）…');
   const d=await fm({dataset:'TaiwanStockPrice',data_id:code,start_date:start,end_date:today});
   const rows=d.filter(r=>r.close>0&&r.open>0&&r.max>0&&r.min>0).map(r=>[r.date,+r.open,+r.max,+r.min,+r.close,+r.Trading_Volume||0]);
   let all=rows;if(c&&c.rows&&start!=='2008-01-01'){const keep=c.rows.filter(r=>r[0]<start);all=keep.concat(rows)}
   let div=c&&c.div||null,divOk=c&&c.divOk||false,evt=c&&c.evt||[],divAt=c&&c.divAt||0;if(!c||!c.divAt||!c.evt||Date.now()-c.divAt>7*864e5||force){divAt=Date.now();try{onMsg&&onMsg('正在抓股利資料（還原除權息用）…');const dv=await fm({dataset:'TaiwanStockDividendResult',data_id:code,start_date:'2008-01-01',end_date:today});div=dv.map(x=>[x.date,+x.before_price,+(x.after_price||x.reference_price)]).filter(x=>x[1]>0&&x[2]>0&&x[2]<x[1]);divOk=!dv.length||div.length>0}catch(e){if(!div){div=[];divOk=false}}
    evt=await getEvents(code,today,evt)}
   if(!all.length)throw new Error('FinMind 沒有這個代號的資料');
   const inst=await getInst(code,c,today,onMsg);
   c={code,rows:all,div,divOk,evt,divAt,at:Date.now(),src:'FinMind',inst:inst.rows,instOk:inst.ok,instAt:Date.now()};await IDB.set('k_'+code,c)}
  catch(e){if(c&&c.rows){c.stale=e.message;return c}
   try{onMsg&&onMsg('FinMind 讀不到，改試 Yahoo…');c=await yahoo(code);c.fmErr=e.message;await IDB.set('k_'+code,c)}catch(e2){const er=new Error(e.limit?'FinMind 這小時的查詢次數用完了，請晚一點再試，或在設定貼上 token。':`抓不到資料（FinMind：${e.message}；Yahoo：${e2.message}）。可以在設定裡貼上 K 線。`);er.limit=e.limit;throw er}}}
 return c}
// 三大法人買賣超（外資＝外資＋外資自營，投信）。抓不到也沒關係，只是少了這幾個條件
async function getInst(code,c,today,onMsg){const old=c&&c.inst&&c.inst.length>100?c.inst:null;const start=old?old[Math.max(0,old.length-10)][0]:'2008-01-01';
 try{onMsg&&onMsg('正在抓外資、投信買賣超…');const d=await fm({dataset:'TaiwanStockInstitutionalInvestorsBuySell',data_id:code,start_date:start,end_date:today});
  const m=new Map();for(const r of d){if(!r.date)continue;let x=m.get(r.date);if(!x){x=[r.date,0,0];m.set(r.date,x)}const net=(+r.buy||0)-(+r.sell||0);if(/^Foreign/i.test(r.name||''))x[1]+=net;else if(/Investment_Trust/i.test(r.name||''))x[2]+=net}
  const rows=[...m.values()].sort((a,b)=>a[0]<b[0]?-1:1);const all=old?old.filter(r=>r[0]<start).concat(rows):rows;return{rows:all,ok:all.length>0}}
 catch(e){return{rows:old||[],ok:!!old}}}
async function yahoo(code){const s=LIST.find(x=>x.id===code);const sfx=s&&s.t==='tpex'?['.TWO','.TW']:['.TW','.TWO'];let last;
 for(const x of sfx){try{const u=`https://query1.finance.yahoo.com/v8/finance/chart/${code}${x}?period1=${Math.floor(Date.UTC(2008,0,1)/1000)}&period2=${Math.floor(Date.now()/1000)}&interval=1d&events=div`;const j=await xjson(u,20000);const q=j.chart.result[0];const ts=q.timestamp,Q=q.indicators.quote[0],ac=q.indicators.adjclose&&q.indicators.adjclose[0].adjclose;
  const rows=[],adj=[];for(let i=0;i<ts.length;i++){if(!(Q.close[i]>0&&Q.open[i]>0))continue;rows.push([iso(ts[i]*1000+8*36e5),Q.open[i],Q.high[i],Q.low[i],Q.close[i],Math.round(Q.volume[i]||0)]);adj.push(ac&&ac[i]>0?ac[i]/Q.close[i]:1)}
  if(rows.length<50)throw new Error('資料太少');return{code,rows,yAdj:adj,div:[],divOk:!!ac,at:Date.now(),src:'Yahoo'}}catch(e){last=e}}
 throw last||new Error('Yahoo 失敗')}
// 還原除權息（往前調整）
function buildK(c){const R=c.rows,N=R.length,f=new Array(N).fill(1);
 if(c.yAdj){for(let i=0;i<N;i++)f[i]=c.yAdj[i]/c.yAdj[N-1]}
 else if(c.div&&c.div.length){for(const[d,b,a]of c.div){const r=a/b;if(!(r>0.2&&r<1))continue;for(let i=0;i<N&&R[i][0]<d;i++)f[i]*=r}}
 const vf=new Array(N).fill(1),ev=[];
 if(!c.yAdj){const days=new Set();for(const[d,b,a,kind]of(c.evt||[])){const r=a/b;if(!(r>0.05&&r<20)||Math.abs(r-1)<0.005)continue;ev.push(kind);days.add(d);for(let i=0;i<N&&R[i][0]<d;i++){f[i]*=r;vf[i]/=r}}
  // 沒有事件資料卻跳空超過 12%（台股一天最多 10%）→ 當作減資或分割
  if(!E.isEtf(c.code)){const near=d=>[...days].some(x=>Math.abs(Date.parse(x)-Date.parse(d))<6*864e5);for(let i=6;i<N;i++){const g=R[i][1]/R[i-1][4];if((g>1.12||g<0.88)&&!near(R[i][0])){const r=g;ev.push('推測');for(let j=0;j<i;j++){f[j]*=r;vf[j]/=r}}}}}
 const K={code:c.code,t:[],o:[],h:[],l:[],c:[],v:[],raw:[],evN:ev.length,evGuess:ev.filter(x=>x==='推測').length};for(let i=0;i<N;i++){const[d,o,h,l,cl,v]=R[i];K.t.push(Date.parse(d+'T13:30:00+08:00'));K.o.push(o*f[i]);K.h.push(h*f[i]);K.l.push(l*f[i]);K.c.push(cl*f[i]);K.v.push(Math.round(v*vf[i]));K.raw.push(cl)}
 if(MKT&&MKT.rows&&MKT.rows.length){const m=new Map(MKT.rows);K.mk=R.map(r=>m.has(r[0])?m.get(r[0]):null)}
 if(c.inst&&c.inst.length){const m=new Map(c.inst.map(r=>[r[0],r]));const first=c.inst[0][0];K.fi=[];K.it=[];for(let i=0;i<N;i++){const d=R[i][0],x=m.get(d);K.fi.push(x?x[1]:null);K.it.push(x?x[2]:null)}K.instFrom=first}
 return K}

// ---------- 學習 ----------
function learnStale(code){const L=LEARN[code];if(!L)return'還沒有學習結果';if(L.v!==E.ENGINE_V)return'學習規則更新了';if(Date.now()-(L.at||0)>30*864e5)return'學習已超過 30 天';return''}
// 一起學（我的最愛的股票放在一起學）
const favKey=()=>FAV.map(f=>f.code).sort().join(',');
function poolStale(){const L=LEARN['@pool'];if(!L)return'還沒有一起學過';if(L.v!==E.ENGINE_V)return'學習規則更新了';if(Date.now()-(L.at||0)>30*864e5)return'超過 30 天';if(L.key!==favKey())return'我的最愛換過了';return''}
const usePool=()=>($('learnMode').value||'single')==='pool';
function effL(code){if(usePool()){const P=LEARN['@pool'];if(P&&P.ok&&P.v===E.ENGINE_V)return P}const L=LEARN[code];if(L&&!L.ok&&L.why==='short'){const F=fallbackL();if(F)return F}return L}
// 資料太短（新股、新 ETF）：先用我的最愛一起學的條件，沒有就用 0050 學到的條件
const PROXY='0050';
function fallbackL(){const P=LEARN['@pool'];if(P&&P.ok&&P.v===E.ENGINE_V&&!poolStale())return P;const Q=LEARN['@proxy'];if(Q&&Q.ok&&Q.v===E.ENGINE_V)return Q;return null}
const isShort=code=>{const L=LEARN[code];return!!(L&&!L.ok&&L.why==='short')};
async function ensureProxy(msg){if(fallbackL())return;const Q=LEARN['@proxy'];if(Q&&Q.ok&&Q.v===E.ENGINE_V&&Date.now()-(Q.at||0)<30*864e5)return;msg&&msg(`資料太短，改用 ${PROXY} 學習…`);const c=await getCandles(PROXY,false,msg);const K=buildK(c);const L=E.learn(K,{cost:costCfg(PROXY)});L.proxy=PROXY;LEARN['@proxy']=L;saveLearn()}
async function proxyItem(items,msg){const x=items&&items.find(y=>y.code===PROXY);if(x)return x;const c=await getCandles(PROXY,false,msg);const K=buildK(c);return{code:PROXY,K,A:E.analyze(K),cost:costCfg(PROXY)}}
async function loadItems(codes,msg){const out=[];let k=0;for(const code of codes){k++;msg&&msg(`${k}/${codes.length} 讀取 ${code}…`);const c=await getCandles(code,false,t=>msg&&msg(`${k}/${codes.length} ${t}`));const K=buildK(c);out.push({code,K,A:E.analyze(K),cost:costCfg(code)});await sleep(20)}return out}
async function doPool(items,msg){if(items.length<2)throw new Error('我的最愛至少要 2 檔才能一起學');msg&&msg(`${items.length} 檔一起學習中…（大約 ${Math.ceil(items.length*3)} 秒，請保持畫面開著）`);await sleep(40);const L=E.learnPool(items,{cost:costCfg('')});L.key=favKey();LEARN['@pool']=L;saveLearn();return L}
async function doLearn(code,K,A,msg){msg&&msg('學習中…（約 1~5 秒，請保持畫面開著）');await sleep(40);const L=E.learn(K,{A,cost:costCfg(code)});LEARN[code]=L;saveLearn();return L}


// ---------- 盤中即時價（只顯示，判斷還是用收盤的日 K） ----------
const RT={};let rtSrc='';
const twNow=()=>{const n=new Date();return new Date(n.getTime()+(n.getTimezoneOffset()+480)*6e4)};
const twDay=()=>{const t=twNow();return`${t.getFullYear()}/${String(t.getMonth()+1).padStart(2,'0')}/${String(t.getDate()).padStart(2,'0')}`};
function rtWindow(){const t=twNow(),wd=t.getDay(),hm=t.getHours()*60+t.getMinutes();return wd>=1&&wd<=5&&hm>=8*60+55&&hm<=18*60}
function mktOpen(){const t=twNow(),wd=t.getDay(),hm=t.getHours()*60+t.getMinutes();return wd>=1&&wd<=5&&hm>=9*60&&hm<=13*60+35}
async function rtMis(codes){const ex=[];for(const c of codes){const s=LIST.find(x=>x.id===c);const k=c.toLowerCase();if(!s||s.t!=='tpex')ex.push('tse_'+k+'.tw');if(!s||s.t!=='twse')ex.push('otc_'+k+'.tw')}
 ex.push('tse_t00.tw');const u=`https://mis.twse.com.tw/stock/api/getStockInfo.jsp?ex_ch=${encodeURIComponent(ex.join('|'))}&json=1&delay=0&_=${Date.now()}`;const j=await xjson(u,8000);const out={};
 for(const m of (j.msgArray||[])){const y=+m.y;let px=+m.z,bid=false;if(!(px>0)){const b=String(m.b||'').split('_')[0];px=+b;bid=true}if(!(px>0&&y>0)||!m.d)continue;const d=`${m.d.slice(0,4)}/${m.d.slice(4,6)}/${m.d.slice(6,8)}`;out[m.c]={px,prev:y,o:+m.o||null,h:+m.h||null,l:+m.l||null,vol:(+m.v||0)*1000,day:d,time:(m.t||'').slice(0,5),bid,src:'證交所即時'}}
 if(!Object.keys(out).length)throw new Error('沒有資料');return out}
async function rtYahoo(codes){const out={};for(const c of codes.concat(['t00'])){const s=LIST.find(x=>x.id===c);const sfx=c==='t00'?['']:s&&s.t==='tpex'?['.TWO','.TW']:['.TW','.TWO'];for(const x of sfx){try{const j=await xjson(`https://query1.finance.yahoo.com/v8/finance/chart/${c==='t00'?'%5ETWII':c}${x}?interval=1m&range=1d&_=${Date.now()}`,8000);const m=j.chart.result[0].meta;if(!(m.regularMarketPrice>0))continue;const t=new Date(m.regularMarketTime*1000+(new Date().getTimezoneOffset()+480)*6e4);const d=`${t.getFullYear()}/${String(t.getMonth()+1).padStart(2,'0')}/${String(t.getDate()).padStart(2,'0')}`;out[c]={px:m.regularMarketPrice,prev:m.chartPreviousClose||m.previousClose,h:m.regularMarketDayHigh||null,l:m.regularMarketDayLow||null,vol:m.regularMarketVolume||0,day:d,time:`${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`,src:'Yahoo（可能延遲）'};break}catch(e){}}}
 if(!Object.keys(out).length)throw new Error('沒有資料');return out}
let rtBusy=false;
async function rtUpdate(codes,force){codes=[...new Set(codes.filter(Boolean))];if(!codes.length||rtBusy)return;if(!force&&!rtWindow())return;rtBusy=true;
 try{let got=null;const all=[['c',rtCny],['m',rtMis],['y',rtYahoo]];const order=all.filter(x=>x[0]===rtSrc).concat(all.filter(x=>x[0]!==rtSrc));for(const[k,f]of order){try{got=await f(codes);rtSrc=k;break}catch(e){}}
  if(got){for(const c of Object.keys(got))RT[c]=Object.assign(got[c],{at:Date.now()});renderHead();renderFavBar();renderProv();renderChart()}}finally{rtBusy=false}}
function rtFor(code,K){const q=RT[code];if(!q||!K)return null;if(q.day!==twDay())return null;if(ymd(K.t[K.t.length-1])>=q.day)return null;return q}
let jWait=0;setInterval(async()=>{if(document.hidden)return;if(!mktOpen()){if(JM==='m15'&&S.J&&S.J.err&&S.J.code===S.code&&Date.now()-jWait>5*6e4){jWait=Date.now();refreshJ()}return}await rtUpdate([S.code,...FAV.map(f=>f.code)]);refreshJ()},60000);

// 盤中暫定判斷：把現在價格當作今天收盤，用同樣學到的條件算一次（不是正式判斷）
function provVerdict(){const q=rtFor(S.code,S.K);if(!q||!S.c||!S.c.rows||!S.L)return null;const d=q.day.replace(/\//g,'-');const R=S.c.rows;if(R[R.length-1][0]>=d)return null;
 const px=q.px,o=q.o||px,h=Math.max(q.h||px,px,o),l=Math.min(q.l||px,px,o);const c2=Object.assign({},S.c,{rows:R.concat([[d,o,h,l,px,q.vol||0]])});if(S.c.yAdj)c2.yAdj=S.c.yAdj.concat([S.c.yAdj[S.c.yAdj.length-1]]);
 const save=MKT;try{const ix=RT.t00&&RT.t00.day===q.day?RT.t00.px:null;if(MKT&&MKT.rows&&ix)MKT=Object.assign({},MKT,{rows:MKT.rows.concat([[d,ix]])});const K=buildK(c2),A=E.analyze(K);return{v:E.verdict(K,A,S.L),q,ix:!!ix}}catch(e){return null}finally{MKT=save}}
function renderProv(){const box=$('prov');box.textContent='';const P=jOn()?null:provVerdict();box.hidden=!P;if(!P)return;const v=P.v,q=P.q;
 box.append(el('div','pt',`盤中暫定（不是正式判斷）：${v.kind==='buy'?`買進訊號 ${v.star?'★':'☆'}`:v.kind==='wait'?'觀望':'無法判斷'}`));
 box.append(el('p','note',`假設今天用 ${fmt(q.px)}（${q.time}）收盤，用同樣的條件算的。價格到 13:30 收盤前都會變，正式判斷要等收盤後資料更新。成交量只算到現在，會比全天少；今天的外資、投信資料收盤後才有${P.ix?'':'；大盤即時資料抓不到，★ 的大盤條件用昨天的'}。下單參考還是用昨天收盤算的。`))}
// ---------- 載入一檔 ----------
async function openStock(q,force){const s=findStock(q);if(!s){$('prog').textContent='找不到這檔股票。請輸入代號，例如 2330。';return}
 if(S.busy)return;S.busy=true;$('go').disabled=true;$('prog').textContent='';$('prog').classList.remove('err');
 try{const c=await getCandles(s.id,force,t=>$('prog').textContent=t);S.code=s.id;S.name=s.n||(LIST.find(x=>x.id===s.id)||{}).n||'';S.type=s.t;LS.set('last',s.id);$('q').value=s.id+(S.name?' '+S.name:'');
  S.c=c;S.K=buildK(c);S.A=E.analyze(S.K);S.src=c.src;S.adj=c.yAdj?'已還原除權息（Yahoo）':c.divOk?(c.div.length?'已還原除權息':'這段期間沒有除權息'):'未還原除權息（股利資料抓不到）';if(S.K.evN)S.adj+=`，已調整 ${S.K.evN} 次減資／分割${S.K.evGuess?`（其中 ${S.K.evGuess} 次是從跳空推測的）`:''}`;S.stale=c.stale||'';
  const why=learnStale(s.id);if(why){$('prog').textContent=why+'，開始學習…';await doLearn(s.id,S.K,S.A,t=>$('prog').textContent=t)}if(isShort(s.id))try{await ensureProxy(t=>$('prog').textContent=t)}catch(e){}S.L=effL(s.id);
  if(!S.J||S.J.code!==s.id)S.J=null;if(JM==='m15')try{S.J=await loadJ(s.id,t=>$('prog').textContent=t,{force:force})}catch(e){S.J={code:s.id,err:e.message||String(e)}}
  $('prog').textContent='';judgeJournal(s.id,S.K);renderAll();updFavV(s.id);rtUpdate([s.id,...FAV.map(f=>f.code)])}
 catch(e){$('prog').textContent=e.message;$('prog').classList.add('err')}
 finally{S.busy=false;$('go').disabled=false}}

// ---------- 畫面 ----------
function renderAll(){renderHead();renderJM();inJ(renderVerdict);renderProv();inJ(renderPlan);renderChart();inJ(renderLearn);tfApply();renderRp();renderPort();renderJournal();renderFav();renderCalc()}
function renderHead(){const K=S.K;if(!K)return;const n=K.c.length-1,c=K.raw[n],p=K.raw[n-1];$('nm').textContent=`${S.code} ${S.name}`;$('favBtn').hidden=false;const on=FAV.some(f=>f.code===S.code);$('favBtn').textContent=on?'★':'☆';$('favBtn').setAttribute('aria-label',on?'從我的最愛移除':'加入我的最愛');
 $('last').textContent=fmt(c);const ch=c-p;$('chg').textContent=`${ch>=0?'▲':'▼'} ${fmt(Math.abs(ch))} (${pct1(c/p-1)})`;$('chg').className=ch>0?'up':ch<0?'dn':'';$('last').className='big '+(ch>0?'up':ch<0?'dn':'');
 const lastD=K.t[n];let t=`資料到 ${ymd(lastD)} 收盤 · ${S.src} · ${S.adj}`;const now=new Date(),tw=new Date(now.getTime()+(now.getTimezoneOffset()+480)*6e4);const wd=tw.getDay(),hm=tw.getHours()*60+tw.getMinutes();if(wd>=1&&wd<=5&&hm>=14*60+30&&ymd(lastD)!==ymd(tw))t+=' · 今天的收盤資料可能還沒更新（通常傍晚），晚一點按「更新」。';if(S.stale)t+=` · 這次更新失敗（${S.stale}），用上次存的資料。`;const q=rtFor(S.code,K);if(q){const d=q.px-q.prev;$('last').textContent=fmt(q.px);$('chg').textContent=`${d>=0?'▲':'▼'} ${fmt(Math.abs(d))} (${pct1(q.px/q.prev-1)})`;$('chg').className=d>0?'up':d<0?'dn':'';$('last').className='big '+(d>0?'up':d<0?'dn':'');t=`${mktOpen()?'盤中':'今天'} ${q.time}${q.bid?'（還沒成交，用委買價）':''} · ${q.src} · 判斷和下單參考還是用 ${ymd(K.t[n])} 收盤的日 K，收盤後資料更新才會重新判斷`}if(jOn()){const J=S.J.K,m=J.c.length-1;t=(q?`${mktOpen()?'盤中':'今天'} ${q.time}${q.bid?'（還沒成交，用委買價）':''} · ${q.src}`:`日 K 資料到 ${ymd(lastD)}`)+` · 判斷用 15 分 K（最後收完一根 ${hhmm(J.t[m])}）`}$('src').textContent=t}
function verdictTxt(v){return v.kind==='buy'?`買進訊號 (${pct(v.wr)} ${v.star?'★':'☆'})`:v.kind==='wait'?'觀望（休息）':'無法判斷'}
function renderVerdict(){const box=$('verdict');box.textContent='';box.className='verdict';const K=S.K,A=S.A;if(!K)return;const v=E.verdict(K,A,S.L);S.v=v;
 if(v.kind==='buy'){box.classList.add('buy');const t=el('div','vt');t.append(`買進訊號 (${pct(v.wr)} `);const st=el('span',v.star?'s1':'',v.star?'★':'☆');t.append(st,')');box.append(t);const b=v.best;
  box.append(el('p','note',`符合條件：${E.ruleName(b.rule)}`),el('p','note',`過去 ${b.all.n} 次：勝率 ${pct(b.all.wr)}、平均每次 ${sgR(b.all.ev)}；最近期間另外測試 ${b.test.n} 次 ${sgR(b.test.ev)}。出場：停損 ${b.ex.sk} 倍 ATR、目標 ${b.ex.rr}R${b.ex.half?'、1R 先賣一半':''}、最多抱 ${S.K.tf==='m15'?E.MAXHOLD+' 根 15 分 K（約 1 個交易日）':E.MAXHOLD+' 天'}。`));
  if(v.hits.length>1)box.append(el('p','note',`今天同時符合 ${v.hits.length} 個通過的條件。`));
  const ul=el('ul','chk');for(const[t2,ok]of v.checks){const li=el('li','',t2);li.dataset.m=ok?'✓':'✗';ul.append(li)}box.append(el('p','note',v.star?'★ 條件全部通過：':'☆ 有一項沒過：'),ul)}
 else{box.append(el('div','vt',verdictTxt(v)),el('p','note',v.why||''));if(S.L&&S.L.ok&&S.L.passed.length){box.append(el('p','note',`這檔有 ${S.L.passed.length} 個通過的條件，出現時才給買進訊號。`))}else if(S.K.tf==='m15'&&S.L&&S.L.ok)box.append(el('p','note','15 分 K 每次停損的距離很小，可是一買一賣的成本（手續費＋證交稅＋滑價）約 0.6% 不會變小，所以扣掉成本還賺錢的條件很少。沒有通過的條件時一律觀望，這是正常的。'))}
 renderOdds();
 renderInd();renderPre()}
// 上漲／下跌機率＋理由
// 資料太短的新股票／ETF：用 0050 過去的走勢來算「類似情況」
let PXKA=null;async function proxyKA(){if(PXKA&&Date.now()-PXKA.at<6*36e5)return PXKA;try{const c=await IDB.get('k_'+PROXY);if(!c||!c.rows||c.rows.length<400)return null;const K=buildK(c);PXKA={K,A:E.analyze(K),at:Date.now()};return PXKA}catch(e){return null}}
function oddsOf(K,A){let o=E.upOdds(K,A);if(!o&&K.tf!=='m15'&&PXKA){o=E.upOdds(K,A,null,PXKA);if(o)o.proxy=PROXY}return o}
function renderOdds(){const od=$('odds');od.textContent='';const K=S.K,A=S.A;if(!K)return;const n=K.c.length-1,o=oddsOf(K,A);
 if(!o){od.append(el('p','note','資料不夠，算不出上漲／下跌機率。'));if(K.tf!=='m15'&&S.code!==PROXY&&!PXKA){(async()=>{try{await ensureProxy();await getCandles(PROXY,false)}catch(e){}if(await proxyKA()&&S.K===K)inJ(renderOdds)})()}return}
 const u=Math.round(o.up*100),d=100-u;const top=el('div','oddsTop');const bu=el('button','ob up');bu.type='button';const hu=el('div','oh','看理由 ▾'),hd=el('div','oh','看理由 ▾');bu.append(el('div','ol','上漲機率'),el('div','ov',u+'%'),hu);const bd=el('button','ob dn');bd.type='button';bd.append(el('div','ol','下跌機率'),el('div','ov',d+'%'),hd);top.append(bu,bd);
 const bar=el('div','obar');const bi=el('i');bi.style.width=u+'%';bar.append(bi);od.append(el('div','sub',K.tf==='m15'?'接下來 10 根 15 分 K（約 2.5 小時）':'接下來 10 天'),top,bar);
 od.append(el('p','note',`${o.proxy?`這檔資料太短，用 ${o.proxy} 過去的走勢來比：`:''}過去和今天類似的 ${o.n} 次裡，有 ${o.ups} 次先漲 1 個 ATR（約 ${fmt(A.atr[n])} 元），${o.n-o.ups} 次先跌 1 個 ATR。${Math.abs(o.up-0.5)<0.05?'差不多一半一半，參考價值低。':o.n<60?'次數不多，參考就好。':''}`));
 // 為什麼：用來比對的「類似情況」
 const k=o.key,R={U:'過去 60 天在上漲',D:'過去 60 天在下跌',S:'過去 60 天在盤整'},RZ=['RSI 低於 30（超賣）','RSI 30~50（偏弱）','RSI 50~70（偏強）','RSI 70 以上（過熱）'],KZ=['KD 低檔（K<20）','KD 中間','KD 高檔（K>80）'];
 const sim=[R[k[0]],RZ[k[1]],k[2]?'在 20 日線之上':'在 20 日線之下',k[3]?'5 日線在 20 日線之上':'5 日線在 20 日線之下',k[4]==null?null:KZ[k[4]]].slice(0,o.use).filter(Boolean);
 const why=el('div','why');why.hidden=true;const wp=el('div'),wm=el('div');why.append(el('p','note','比對的類似情況：'+sim.join('、')),wp,wm);
 // 今天的加分／減分
 const F=A.F,c=K.c,fi=K.fi,it=K.it;const s3=a=>{if(!a)return null;let t=0;for(let j=n-2;j<=n;j++){if(a[j]==null)return null;t+=a[j]}return t};const all3=(a,sg)=>a&&[n,n-1,n-2].every(j=>a[j]!=null&&Math.sign(a[j])===sg);
 const P=[],M=[];const pm=(ok,t)=>ok&&P.push(t),mm=(ok,t)=>ok&&M.push(t);
 pm(A.ma60[n]!=null&&c[n]>A.ma60[n],'在 60 日線之上（中期趨勢向上）');mm(A.ma60[n]!=null&&c[n]<A.ma60[n],'在 60 日線之下（中期趨勢向下）');
 pm(F.stack[n],'均線多頭排列');mm(A.ma150[n]!=null&&c[n]<A.ma150[n],'在 150 日線之下（長期偏弱）');
 pm(F.kdGold[n],'KD 低檔黃金交叉');pm(F.kdLow[n],'KD 低檔，可能反彈');mm(A.kdK[n]>80&&A.kdK[n]<A.kdD[n],'KD 高檔往下交叉');mm(A.kdK[n]>80&&A.kdK[n]>=A.kdD[n],'KD 高檔（過熱）');
 pm(F.rsi2low[n],'RSI(2) 短線超跌');mm(A.rsi14[n]>70,'RSI(14) 過熱');pm(F.bullDiv[n],'RSI 底背離');
 pm(F.macdUp[n],'MACD 柱轉強');mm(A.macdH[n]!=null&&A.macdH[n]<0&&A.macdH[n]<A.macdH[n-1],'MACD 柱轉弱');
 pm(F.obvUp[n],'OBV 往上（買盤進來）');pm(F.obvAcc[n],'OBV 先創新高');mm(A.obvMa[n]!=null&&A.obv[n]<A.obvMa[n]&&A.obv[n]<A.obv[n-1],'OBV 往下（賣壓）');
 pm(F.volUp[n]&&F.green[n],'放量收紅');mm(F.volUp[n]&&F.red[n],'放量收黑');pm(F.brk20[n],'突破 20 日高點');
 pm(all3(fi,1),'外資連 3 天買超');mm(all3(fi,-1),'外資連 3 天賣超');pm(all3(it,1),'投信連 3 天買超');mm(all3(it,-1),'投信連 3 天賣超');
 const mk=(arr,cls,m)=>{const ul=el('ul','chk '+cls);for(const t of arr){const li=el('li','',t);li.dataset.m=m;ul.append(li)}return ul};
 wp.append(el('div','sub up','往上的理由'),P.length?mk(P,'pl','＋'):el('p','note','今天沒有明顯往上的理由。'));wm.append(el('div','sub dn','往下的理由'),M.length?mk(M,'mi','－'):el('p','note','今天沒有明顯往下的理由。'));
 let open='';const show=w=>{open=open===w?'':w;why.hidden=!open;wp.hidden=open==='dn';wm.hidden=open==='up';bu.className='ob up'+(open==='up'?' on':'');bd.className='ob dn'+(open==='dn'?' on':'');hu.textContent=open==='up'?'收起 ▴':'看理由 ▾';hd.textContent=open==='dn'?'收起 ▴':'看理由 ▾'};
 bu.onclick=()=>show('up');bd.onclick=()=>show('dn');
 why.append(el('p','note','這些理由只是幫你看懂，不算進買進判斷。買不買只看上面「通過嚴格測試的條件」。'));od.append(why)}
// 今天的指標（只是參考，判斷還是看上面通過測試的條件）
function renderInd(){const box=$('ind');if(!box)return;box.textContent='';const K=S.K,A=S.A;if(!K)return;const n=K.c.length-1;const L=[];
 if(A.kdK[n]!=null)L.push(['KD',`K ${A.kdK[n].toFixed(0)} / D ${A.kdD[n].toFixed(0)}${A.kdK[n]<20?'（低檔）':A.kdK[n]>80?'（高檔）':''}${A.F.kdGold[n]?' · 黃金交叉':''}`]);
 if(A.rsi14[n]!=null)L.push(['RSI(14)',A.rsi14[n].toFixed(0)+(A.F.bullDiv[n]?' · 底背離':'')]);
 if(A.macdH[n]!=null)L.push(['MACD 柱',(A.macdH[n]>0?'正':'負')+(A.macdH[n]>A.macdH[n-1]?'、變大':'、變小')]);
 L.push(['OBV',A.obvMa[n]==null?'-':(A.obv[n]>A.obvMa[n]?'在 20 日均線之上':'在 20 日均線之下')+(A.F.obvAcc[n]?' · 量先創高':'')]);
 if(A.vma20[n]>0)L.push(['成交量',`20 日均量的 ${(K.v[n]/A.vma20[n]).toFixed(1)} 倍`]);
 const lots=x=>x==null?'-':(x>=0?'+':'')+fmt(Math.round(x/1000))+' 張';const s3=a=>{let t=0;for(let j=n-2;j<=n;j++){if(a[j]==null)return null;t+=a[j]}return t};
 if(K.fi&&K.fi[n]!=null){L.push(['外資',`今天 ${lots(K.fi[n])}，3 天 ${lots(s3(K.fi))}`]);L.push(['投信',`今天 ${lots(K.it[n])}，3 天 ${lots(s3(K.it))}`])}
 else L.push(['外資・投信',K.tf==='m15'?'15 分 K 沒有（只有每天的資料）':S.src==='FinMind'?'今天的資料還沒出來（通常晚上）':'抓不到（只有 FinMind 有）']);
 const t=el('table','ind');for(const[a,b]of L){const tr=el('tr');tr.append(el('td','',a),el('td','',b));t.append(tr)}t.hidden=!S.indOpen;const tb=el('button','btn ghost tgl',(S.indOpen?'▴ ':'▾ ')+'今天的指標（KD、RSI、OBV、外資、投信）');tb.type='button';tb.onclick=()=>{S.indOpen=!S.indOpen;t.hidden=!S.indOpen;tb.textContent=(S.indOpen?'▴ ':'▾ ')+'今天的指標（KD、RSI、OBV、外資、投信）'};box.append(tb,t)}
function renderPre(){const box=$('pre');box.textContent='';const v=S.v;if(!v||!S.K)return;const co=coach(),today=JOUR.filter(j=>j.code===S.code&&j.date===S.K.t[S.K.t.length-1]).length;
 const bm=$('buyMode').value||'star',n0=S.K.c.length-1,okMode=v.kind==='buy'&&(bm==='all'||(v.star&&(bm==='star'||(bm==='star2'&&(v.hits||[]).length>=2)||(bm==='inst'&&E.instBuy(S.K,n0)===true))));
 const items=[[ 'App 判斷是「買進訊號」',v.kind==='buy'],[{all:'符合你選的買法（全部訊號）',star:'符合你選的買法：是 ★（不是 ☆）',star2:'符合你選的買法：★ 而且同時 2 個以上條件',inst:'符合你選的買法：★ 而且外資＋投信 5 天合計買超'}[bm],okMode],...(S.K.tf==='m15'?[]:[['這檔今天還沒記過模擬交易',today===0]]),['模擬日誌沒有連續 3 次虧損',!co.rest]];const go=items.every(x=>x[1]);
 const d=el('div','pre '+(go?'go':'stop'));d.append(el('b','',go?'進場前確認：全部通過':'先不要買'));const ul=el('ul','chk');for(const[t,ok]of items){const li=el('li','',t);li.dataset.m=ok?'✓':'✗';ul.append(li)}d.append(ul);if(co.f<1)d.append(el('p','note',`模擬日誌最近不順（${co.why}），建議張數已自動減到 ${Math.round(co.f*100)}%。`));box.append(d)}
function copyBtn(v){const b=el('button','cp','複製');b.type='button';b.onclick=()=>{copy(String(v))};return b}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('已複製 '+t)}catch(e){const ta=el('textarea');ta.value=t;document.body.append(ta);ta.select();try{document.execCommand('copy');toast('已複製 '+t)}catch(e2){toast('無法複製')}ta.remove()}}
function cell(lbl,val,cls,copyv){const d=el('div');d.append(el('span','',lbl));const b=el('b',cls||'',val);d.append(b);if(copyv!=null)d.append(copyBtn(copyv));return d}
function renderPlan(){const box=$('plan');box.textContent='';const K=S.K,A=S.A;if(!K)return;const v=S.v||{};const x=v.kind==='buy'?v.best:(S.L&&S.L.ok&&S.L.passed[0])||null;const P=E.plan(K,A,null,x,planCfg(S.code));if(!P)return;S.plan=P;
 if(v.kind!=='buy')box.append(el('p','err',x?'今天沒有買進訊號。下面是「如果條件出現」時的參考數字，不是建議買。':'沒有通過測試的條件。下面只是用 2 倍 ATR 停損、2R 目標算的參考，不是建議買。'));
 const g=el('div','nums');const etf=E.isEtf(S.code);
 const m15=K.tf==='m15',n15=K.c.length-1;if(m15){P.sellBy=add15(K.t[n15],E.MAXHOLD);if(K.pc[n15])P.lim=E.limits(K.pc[n15],etf)}
 g.append(cell(m15?'下一根 15 分 K 限價買進（最高）':'明天限價買進（最高）',fmt(P.entry),'',P.entry),cell(`停損（${pct1(P.stopPct)}）`,fmt(P.stop),'dn',P.stop));
 if(P.ex.half)g.append(cell('停利 1（1R，先賣一半）',fmt(P.tp1),'up',P.tp1));
 g.append(cell(`停利${P.ex.half?' 2（剩下的）':''}（${pct1(P.tp2Pct)}）`,fmt(P.tp2),'up',P.tp2));
 g.append(cell('建議股數',P.shares?`${fmt(P.shares)} 股`:'0 股','',P.shares),cell('= 張 + 零股',`${P.lots} 張 + ${P.shares%1000} 股`),cell('投入金額',fmt(P.amount)+' 元'),cell('停損時最多虧（含成本）',fmt(P.loss)+' 元','dn'),cell('到目標時賺（含成本）',fmt(P.gain)+' 元','up'),cell('買進手續費',fmt(P.buyCost.fee)+' 元'),cell(`賣出手續費＋證交稅（${etf?'0.1%':'0.3%'}）`,`${fmt(P.tpCost.fee)} + ${fmt(P.tpCost.tax)} 元`),cell('損益兩平價',fmt(P.be)),cell(m15?'今天漲停 / 跌停':'明天漲停 / 跌停',`${fmt(P.lim.up)} / ${fmt(P.lim.down)}`));
 box.append(g);
 box.append(el('p','note',m15?`最後收完的 15 分 K（${hhmm(K.t[n15])}）收盤 ${fmt(P.close)}。訊號出在這根收盤，下一根才買得到，所以限價多留 ${E.ENTRY_K} 個 ATR：下一根開盤比 ${fmt(P.entry)} 低就用開盤價買；開高後跌回 ${fmt(P.entry)} 也會成交；沒回來就不買、不追。`:`今天收盤 ${fmt(P.close)}。訊號出在收盤，明天才買得到，所以限價多留 ${E.ENTRY_K} 個 ATR：開盤比 ${fmt(P.entry)} 低就用開盤價買；開高後跌回 ${fmt(P.entry)} 也會成交；一直沒回來就不買、不追。`));
 // 成交後依實際價格重算（停損、停利跟著成交價一起移）
 const fx=el('div','fill');const lab=el('label','', '實際成交價 ');const inp=el('input');inp.type='number';inp.inputMode='decimal';inp.step='any';inp.placeholder=String(P.entry);inp.id='fillPx';lab.append(inp);const fo=el('div','note');fx.append(lab,fo);
 const upd=()=>{const f=parseFloat(inp.value);const b=f>0?f:P.entry,sh=b-P.entry;const st=E.roundTick(P.stop+sh,etf,'down'),t1=E.roundTick(P.tp1+sh,etf,'up'),t2=E.roundTick(P.tp2+sh,etf,'up');fo.textContent=`停損 ${fmt(st)}${P.ex.half?` · 停利 1 ${fmt(t1)}`:''} · 停利 ${fmt(t2)}`;S.sell={st,t1,t2}};inp.oninput=upd;upd();box.append(fx);
 // 什麼時候賣
 const sb=el('div','sell');sb.append(el('div','sub','什麼時候賣'));const ol=el('ol');const add=t=>ol.append(el('li','',t));
 add(`跌到停損價 → 全部賣。可以先在券商掛「觸價／停損單」。`);
 if(P.ex.half)add(`漲到停利 1 → 先賣一半，剩下的停損改成買進價（不會變成虧錢）。`);
 add(`漲到停利${P.ex.half?' 2':''} → ${P.ex.half?'剩下的':''}全部賣。`);
 add(m15?`都沒碰到 → 抱滿 ${E.MAXHOLD} 根 15 分 K 就賣（大約 ${ymd(P.sellBy)} ${hhmm(P.sellBy)}，遇到休市往後延）。`:`都沒碰到 → 最晚 ${ymd(P.sellBy)}（從買進那天算第 ${E.MAXHOLD} 個交易日，遇到國定假日往後延）收盤前賣掉。`);
 add('開盤就跳空跌破停損 → 開盤直接賣，不要等它回來。');sb.append(ol);box.append(sb);
 const all=`${S.code} ${S.name} 限價 ${P.entry} / 停損 ${P.stop}${P.ex.half?` / 停利1 ${P.tp1}`:''} / 停利 ${P.tp2} / ${P.shares} 股 / 最晚 ${ymd(P.sellBy)}${m15?' '+hhmm(P.sellBy):''} 賣`;const r=el('div','row');const cb=el('button','btn ghost sm','全部複製');cb.onclick=()=>copy(all);r.append(cb);
 if(!m15){const jb=el('button','btn acc sm','加入模擬交易');jb.onclick=()=>addTrade(P,v);r.append(jb)}box.append(r);
 const notes=[];if(P.shares===0)notes.push(`本金 ${fmt(num('cap'))} 元、風險 ${num('riskp')}% 買不到 1 股，請調整設定。`);if(P.cashCap)notes.push('本金不夠，張數被本金限制住了（實際虧損會比設定的少）。');const n0=K.c.length-1,t20=A.turn20[n0];if(t20!=null&&t20<E.LIQ)notes.push(`這檔成交金額偏小（20 日平均約 ${fmt(Math.round(t20/1e6))} 百萬元），實際買賣價差會比較大，可能買得比較貴。`);if(A.vma20[n0]>0&&P.shares>0.02*A.vma20[n0]*(K.liqMul||1))notes.push(`建議股數超過每天平均成交量的 2%，可能不好成交，建議減少。`);
 if(P.lots===0&&P.shares>0)notes.push('不到 1 張，要用零股下單（盤中零股 9:00~13:30 每 5 秒撮合一次）。');
 const w=E.worst(x,(num('riskp')||1));if(w)notes.push(`最壞情況：可能連續停損 ${w.streak} 次，本金約少 ${pct(w.lossPct)}。`);notes.push('開盤跳空跌破停損、或跌停賣不掉時，虧損會比上面多。');if(m15)notes.push('15 分 K 沒有還原除權息，除息前後幾天判斷可能不準。模擬日誌只記日 K 的交易。');notes.push('沒有下單功能，請在券商 App 自己下單。');
 for(const t of notes)box.append(el('p','note',t))}

// ---------- 圖 ----------
// ---------- 15 分 K（判斷用，Yahoo，最近約 60 天）----------
let JM=LS.get('judgeMode','m15');
const sma=(a,p)=>a.map((_,i)=>{if(i<p-1)return null;let s=0;for(let k=i-p+1;k<=i;k++)s+=a[k];return s/p});
const M15=15*6e4,TWO=8*36e5;
const twP=t=>{const d=new Date(t+TWO);return{day:d.toISOString().slice(0,10),hm:d.getUTCHours()*60+d.getUTCMinutes(),wd:d.getUTCDay()}};
const hhmm=t=>{const p=twP(t);return String(Math.floor(p.hm/60)).padStart(2,'0')+':'+String(p.hm%60).padStart(2,'0')};
async function y15(code,range){const syms=code==='^TWII'?['%5ETWII']:(()=>{const s=LIST.find(y=>y.id===code);return(s&&s.t==='tpex'?['.TWO','.TW']:['.TW','.TWO']).map(f=>code+f)})();let err;
 for(const sy of syms){try{const j=await xjson(`https://query1.finance.yahoo.com/v8/finance/chart/${sy}?interval=15m&${typeof range==='string'?'range='+range:'period1='+range.p1+'&period2='+range.p2}&_=${Date.now()}`,15000);const q=j.chart.result[0],ts=q.timestamp||[],Q=q.indicators.quote[0];const m=new Map();
  for(let i=0;i<ts.length;i++){if(!(Q.close[i]>0&&Q.open[i]>0&&Q.high[i]>0&&Q.low[i]>0))continue;const t=Math.floor(ts[i]*1000/M15)*M15;const p=twP(t);if(p.wd===0||p.wd===6||p.hm<9*60||p.hm>13*60+30)continue;m.set(t,[t,Q.open[i],Q.high[i],Q.low[i],Q.close[i],Q.volume[i]||0])}
  const B=[...m.values()].sort((a,b)=>a[0]-b[0]);if(!B.length)throw new Error('沒有資料');return B}catch(e){err=e}}
 throw err||new Error('抓不到')}
// Yahoo 兩個月的 15 分 K 拆成 10 天一段：轉接站時好時壞，小段比較容易成功，抓到的段落存起來，下次只補缺的
async function yHist(code){let st=null;try{st=await IDB.get('yh_'+code)}catch(e){}st=st&&st.done?st:{bars:[],done:{}};const D=864e5,now=Date.now(),d0=Date.parse(twDay().replace(/\//g,'-')+'T00:00:00+08:00');
 const k0=Math.floor((now-58*D)/(10*D)),k1=Math.floor(now/(10*D)),W=[];for(let k=k1;k>=k0;k--){const a=Math.max(k*10*D,now-59*D),b=Math.min((k+1)*10*D,now);W.push({k,a,b,end:Math.min(b,d0)})}
 const miss=W.filter(w=>!(st.done[w.k]>w.end));const m=new Map(st.bars.map(b=>[b[0],b]));let err=null,got=0;
 for(const w of miss.slice(0,3)){try{const B=await y15(code,{p1:Math.floor(w.a/1000),p2:Math.floor(w.b/1000)});for(const b of B)m.set(b[0],b);st.done[w.k]=Date.now();got++}catch(e){err=e;break}}
 st.bars=[...m.values()].sort((a,b)=>a[0]-b[0]).filter(b=>b[0]>=now-62*D);for(const k in st.done)if(+k<k0)delete st.done[k];if(got)try{await IDB.set('yh_'+code,st)}catch(e){}
 if(!got&&err&&!st.bars.length)throw err;return{bars:st.bars,complete:miss.length-got<=0,left:Math.max(0,miss.length-got),of:W.length}}
// ---------- 富果 Fugle 行情 API（要自己申請的免費金鑰）：一次拿兩個月的 15 分 K ----------
const fgKey=()=>(($('fugleKey')&&$('fugleKey').value)||'').trim();let FGCHG=0,FGLAST='';
const fgSym=code=>code==='^TWII'?'IX0001':code;
async function fgGet(code,from,to){const k=fgKey();if(!k)throw new Error('沒有金鑰');let r;
 try{r=await fetch(`https://api.fugle.tw/marketdata/v1.0/stock/historical/candles/${encodeURIComponent(fgSym(code))}?timeframe=15&from=${from}&to=${to}&sort=asc&fields=open,high,low,close,volume`,{headers:{'X-API-KEY':k},signal:tmo(20000),cache:'no-store'})}
 catch(e){throw new Error((e.name==='TimeoutError'||e.name==='AbortError')?'逾時':'手機瀏覽器擋住了（連不到富果）')}
 if(r.status===401||r.status===403)throw new Error('金鑰不對或沒有權限（'+r.status+'）');if(r.status===429)throw new Error('這段時間查太多次了（429），晚一點再試');if(r.status===404)return[];if(!r.ok)throw new Error('HTTP '+r.status);
 const j=await r.json();const d=j&&j.data||[];const m=new Map();for(const x of d){const ts=Date.parse(x.date);const o=+x.open,h=+x.high,l=+x.low,c=+x.close;if(!(ts>0&&o>0&&h>0&&l>0&&c>0))continue;const t=Math.floor(ts/M15)*M15;const p=twP(t);if(p.wd===0||p.wd===6||p.hm<9*60||p.hm>13*60+30)continue;m.set(t,[t,o,h,l,c,+x.volume||0])}
 return[...m.values()].sort((a,b)=>a[0]-b[0])}
async function fgHist(code){const to=twDay().replace(/\//g,'-'),from=twP(Date.now()-61*864e5).day;try{const B=await fgGet(code,from,to);FGLAST=`可以（${code} ${B.length} 根）`;if(!B.length)throw new Error('富果沒有這檔的 15 分 K');return B}catch(e){FGLAST='不行（'+(e.message||e)+'）';throw e}}
// ---------- 鉅亨網（cnyes）15 分 K：手機可以直接抓（不用轉接站），也拿來當盤中即時價 ----------
const CNY='https://ws.api.cnyes.com/ws/api/v1/charting/history';
const cnySyms=code=>{if(code==='^TWII'||code==='t00')return['TWS:TSE01:INDEX'];const s=LIST.find(y=>y.id===code);return s&&s.t==='tpex'?[`TWO:${code}:STOCK`,`TWS:${code}:STOCK`,`TWG:${code}:STOCK`]:[`TWS:${code}:STOCK`,`TWO:${code}:STOCK`]};
let CNYV=null;try{CNYV=JSON.parse(localStorage.getItem('cnyV')||'null')}catch(e){}
const CNYSYM={};let CNYLAST='';
async function cnyGet(sym,res,rev,days){const now=Math.floor(Date.now()/1000),old=now-days*86400;const u=`${CNY}?resolution=${res}&symbol=${sym}&from=${rev?now:old}&to=${rev?old:now}`;const r=await fetch(u,{signal:tmo(15000),cache:'no-store'});const tx=await r.text();CNYLAST=tx.slice(0,90);if(!r.ok)throw new Error('HTTP '+r.status);const j=JSON.parse(tx);const d=j&&j.data&&j.data.t?j.data:j;if(!d||!d.t||!d.t.length)return null;return d}
const CNYBAD={};
async function c15(code,days){if(CNYBAD[code]&&Date.now()-CNYBAD[code]<10*6e4)throw new Error('鉅亨沒有這檔（10 分鐘後再試）');try{return await c15x(code,days)}catch(e){if(!/鉅亨沒有|^HTTP 4/.test(e.message||''))throw e;CNYBAD[code]=Date.now();throw e}}
async function c15x(code,days){const syms=CNYSYM[code]?[CNYSYM[code]]:cnySyms(code);const vs=[];if(CNYV)vs.push(CNYV);for(const res of['15','5','1'])for(const rev of[true,false])if(!(CNYV&&CNYV.res===res&&CNYV.rev===rev))vs.push({res,rev});
 let err=null;for(const sym of syms){for(const v of vs){let d;try{d=await cnyGet(sym,v.res,v.rev,v.res==='1'?Math.min(days,20):days)}catch(e){err=e;if(!/^HTTP 4/.test(e.message||''))throw e;continue}if(!d)continue;
  if(!CNYV||CNYV.res!==v.res||CNYV.rev!==v.rev){CNYV=v;try{localStorage.setItem('cnyV',JSON.stringify(v))}catch(e){}}CNYSYM[code]=sym;
  const B=agg15(d);if(B.length)return B}}
 throw err||new Error('鉅亨沒有資料')}
function agg15(d){const m=new Map();const n=d.t.length;const idx=[...Array(n).keys()].sort((a,b)=>d.t[a]-d.t[b]);
 for(const i of idx){const ts=d.t[i]>1e12?d.t[i]:d.t[i]*1000;const o=+d.o[i],h=+d.h[i],l=+d.l[i],c=+d.c[i],vv=d.v?+d.v[i]||0:0;if(!(o>0&&h>0&&l>0&&c>0))continue;const t=Math.floor(ts/M15)*M15;const p=twP(t);if(p.wd===0||p.wd===6||p.hm<9*60||p.hm>13*60+30)continue;
  const b=m.get(t);if(!b)m.set(t,[t,o,h,l,c,vv]);else{b[2]=Math.max(b[2],h);b[3]=Math.min(b[3],l);b[4]=c;b[5]+=vv}}
 return[...m.values()].sort((a,b)=>a[0]-b[0])}
// 鉅亨一次只給今天；試試「指定某一天」能不能拿到那天的 K，可以的話一天一天往回補兩個月
const dayWin=day=>{const[y,mo,dd]=day.split('-').map(Number);const a=Date.UTC(y,mo-1,dd,1,0)/1000;return[a,a+4*3600+31*60]};
async function cnyDay(sym,res,day,rev){const[a,b]=dayWin(day);const r=await fetch(`${CNY}?resolution=${res}&symbol=${sym}&from=${rev?b:a}&to=${rev?a:b}`,{signal:tmo(12000),cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const j=JSON.parse(await r.text());const d=j&&j.data&&j.data.t?j.data:j;if(!d||!d.t||!d.t.length)return[];return agg15(d)}
let CNYBK=null;try{CNYBK=JSON.parse(localStorage.getItem('cnyBk')||'null')}catch(e){}
async function tradeDays(code){let rows=null;try{if(code==='^TWII'){await ensureMkt();rows=MKT&&MKT.rows}else{const k=await IDB.get('k_'+code);rows=k&&k.rows}}catch(e){}const today=twDay().replace(/\//g,'-');
 let ds=rows&&rows.length?rows.map(r=>String(r[0]).replace(/\//g,'-')).filter(d=>d<today&&d>=twP(Date.now()-63*864e5).day).slice(-45):[];if(ds.length<10){ds=[];const t=Date.now();for(let i=1;i<64&&ds.length<45;i++){const p=twP(t-i*864e5);if(p.wd>0&&p.wd<6)ds.unshift(p.day)}}return ds}
// 回傳補到的 K（沒辦法補就 null）。CNYBK.ok===false 表示鉅亨不給過去的日子，一天內不再試
async function cnyBack(code){if(CNYBK&&CNYBK.ok===false&&Date.now()-CNYBK.at<20*36e5)return null;const sym=CNYSYM[code]||cnySyms(code)[0];
 let st=null;try{st=await IDB.get('cb_'+code)}catch(e){}st=st&&st.bars?st:{bars:[],done:[]};const done=new Set(st.done);const todo=(await tradeDays(code)).filter(d=>!done.has(d));
 const tries=CNYBK&&CNYBK.ok?[CNYBK]:[{res:'5',rev:false},{res:'5',rev:true},{res:'1',rev:false},{res:'1',rev:true}];
 const one=async d=>{for(const v of tries){let B;try{B=await cnyDay(sym,v.res,d,v.rev)}catch(e){continue}const own=B.filter(b=>twP(b[0]).day===d);if(own.length>=8){if(!CNYBK||!CNYBK.ok){CNYBK={ok:true,res:v.res,rev:v.rev,at:Date.now()};try{localStorage.setItem('cnyBk',JSON.stringify(CNYBK))}catch(e){}}return own}}return null};
 if(todo.length&&!(CNYBK&&CNYBK.ok)){const t=todo[todo.length-1];const B=await one(t);if(!B){CNYBK={ok:false,at:Date.now()};try{localStorage.setItem('cnyBk',JSON.stringify(CNYBK))}catch(e){}return null}st.bars.push(...B);done.add(t);todo.pop()}
 for(let i=0;i<todo.length;i+=4){const part=todo.slice(i,i+4);const got=await Promise.all(part.map(d=>one(d).catch(()=>null)));part.forEach((d,k)=>{if(got[k]){st.bars.push(...got[k]);done.add(d)}})}
 const cut=Date.now()-70*864e5;st.bars=st.bars.filter(b=>b[0]>=cut);st.done=[...done].filter(d=>d>=twP(cut).day);try{await IDB.set('cb_'+code,st)}catch(e){}return st.bars}
// 鉅亨的量可能是「張」：和 FinMind 日 K（股）比一比，差 1000 倍就換成股
async function volFix(code,B){if(code==='^TWII'||!B.length)return 1;let c=null;try{c=await IDB.get('k_'+code)}catch(e){}if(!c||!c.rows||!c.rows.length)return 0;const dv=new Map(c.rows.slice(-15).map(r=>[r[0],r[5]]));const sv=new Map();for(const b of B){const d=twP(b[0]).day;sv.set(d,(sv.get(d)||0)+b[5])}
 const rs=[];for(const[d,v]of sv){if(dv.has(d)&&v>0&&dv.get(d)>0)rs.push(dv.get(d)/v)}if(!rs.length)return 0;rs.sort((a,b)=>a-b);const r=rs[Math.floor(rs.length/2)];return r>300&&r<3000?1000:1}
async function rtCny(codes){const out={};for(const c of codes.concat(['t00'])){try{const B=await c15(c==='t00'?'^TWII':c,5);const last=B[B.length-1],day=twP(last[0]).day;const td=B.filter(b=>twP(b[0]).day===day),pv=B.filter(b=>twP(b[0]).day<day);let prev=pv.length?pv[pv.length-1][4]:null;if(!prev){try{if(c==='t00'){await ensureMkt();const r=MKT&&MKT.rows?MKT.rows.filter(x=>x[0]<day):[];if(r.length)prev=r[r.length-1][1]}else{const k=await IDB.get('k_'+c);const r=k&&k.rows?k.rows.filter(x=>x[0]<day):[];if(r.length)prev=r[r.length-1][4]}}catch(e){}}if(!prev)continue;const vf=c==='t00'?0:await volFix(c,B);
  const tn=twNow();const live=day===twDay().replace(/\//g,'-');out[c]={px:last[4],prev,o:td[0][1],h:Math.max(...td.map(b=>b[2])),l:Math.min(...td.map(b=>b[3])),vol:vf?td.reduce((x,b)=>x+b[5],0)*(vf===1000?1000:1):0,day:day.replace(/-/g,'/'),time:live&&mktOpen()?`${String(tn.getHours()).padStart(2,'0')}:${String(tn.getMinutes()).padStart(2,'0')}`:'13:30',src:'鉅亨'}}catch(e){}}
 if(!Object.keys(out).filter(k=>k!=='t00').length)throw new Error('沒有資料');return out}
const J15M={};
async function get15(code,force){let c=J15M[code]||await IDB.get('k15_'+code);const has=c&&c.bars&&c.bars.length;
 if(has&&!force&&Date.now()-c.at<(mktOpen()?50e3:10*6e4))return c.bars;
 const m=new Map(has?c.bars.map(b=>[b[0],b]):[]);const errs=[];let full=c&&c.full||0,src=c&&c.src||'',hTry=c&&c.hTry||0;
 // 兩個月的歷史：鉅亨只給今天，所以歷史從 Yahoo（走轉接站）抓，一天抓一次；抓不到 30 分鐘後再試
 let fg=c&&c.fg||0;const needH=!full||Date.now()-full>20*36e5||(fgKey()&&!fg);if(needH&&(force||Date.now()-hTry>5*6e4||hTry<FGCHG)){hTry=Date.now();let fgOk=false;if(fgKey()){try{const F=await fgHist(code);const f=await volFix(code,F);if(f===1000)F.forEach(b=>b[5]*=1000);for(const b of F)m.set(b[0],b);if(F.length>=200){full=fg=Date.now();fgOk=true;src='富果'}}catch(e){errs.push('富果：'+(e.message||e))}}
 if(!fgOk)try{const Y=await yHist(code);for(const b of Y.bars)m.set(b[0],b);if(Y.complete)full=Date.now();else errs.push(`Yahoo 歷史：還差 ${Y.left}/${Y.of} 段`);if(Y.bars.length)src='Yahoo'}catch(e){errs.push('Yahoo 歷史：'+(e.message||e))}}
 // 最近的 K：先鉅亨（手機可以直接抓），不行再 Yahoo 5 天
 try{const C=await c15(code,5);const f=await volFix(code,C);if(f===1000)C.forEach(b=>b[5]*=1000);
  if(!full&&m.size<1200){try{const H=await cnyBack(code);if(H&&H.length){const g=f===1000?1000:1;for(const b of H)if(!m.has(b[0]))m.set(b[0],[b[0],b[1],b[2],b[3],b[4],b[5]*g])}}catch(e){}}
  for(const b of C)m.set(b[0],b);src=src&&src!=='鉅亨'?src+'＋鉅亨':'鉅亨'}catch(e){errs.push('鉅亨：'+(e.message||e));if(!needH||!full)try{const Y=await y15(code,'5d');for(const b of Y)m.set(b[0],b)}catch(e2){}}
 let B=[...m.values()].sort((a,b)=>a[0]-b[0]);const cut=Date.now()-62*864e5;B=B.filter(b=>b[0]>=cut);
 if(!B.length)throw new Error(errs.join('；')||'抓不到');
 c={bars:B,at:Date.now(),full,fg,src,hTry,err:errs.join('；')};J15M[code]=c;IDB.set('k15_'+code,c);return B}
// 只用已經收完的 15 分 K 判斷（還在走的那根不算）
function build15(code,bars,ix){const now=Date.now(),B=bars.filter(b=>b[0]+M15<=now);const K={code,tf:'m15',liqMul:18,t:[],o:[],h:[],l:[],c:[],v:[],raw:[],pc:[]};
 let day='',prevClose=null,lastClose=null;for(const b of B){const d=twP(b[0]).day;if(d!==day){prevClose=lastClose;day=d}K.t.push(b[0]);K.o.push(b[1]);K.h.push(b[2]);K.l.push(b[3]);K.c.push(b[4]);K.v.push(b[5]);K.raw.push(b[4]);K.pc.push(prevClose);lastClose=b[4]}
 if(ix&&ix.length){const m=new Map(ix.map(b=>[b[0],b[4]]));K.mk=K.t.map(t=>m.has(t)?m.get(t):null)}return K}
const learn15Stale=(code,L)=>!L||L.v!==E.ENGINE_V||L.day!==twDay()||(L.costCfg&&(L.costCfg.disc!==costCfg(code).disc||L.costCfg.slip!==costCfg(code).slip));
async function loadJ(code,msg,opt){opt=opt||{};msg&&msg('讀取 15 分 K…');const bars=await get15(code,opt.force);let ix=null;try{ix=await get15('^TWII',opt.force)}catch(e){}
 const K=build15(code,bars,ix);if(K.c.length<600){const e2=J15M[code]&&J15M[code].err;throw new Error(`15 分 K 只有 ${K.c.length} 根（已存 ${new Set(K.t.map(t=>twP(t).day)).size} 天），學習要 600 根，大約 33 個交易日${e2&&/富果：/.test(e2)?'；'+e2.match(/富果：[^；]*/)[0]:''}${e2&&/Yahoo 歷史：/.test(e2)?'；'+e2.match(/Yahoo 歷史：[^；]*/)[0]:''}`)}const A=E.analyze(K);const key='m15:'+code;let L=LEARN[key];
 if(!opt.noLearn&&learn15Stale(code,L)){msg&&msg('15 分 K 學習中…（約 1~3 秒）');await sleep(40);L=E.learn(K,{A,cost:costCfg(code)});L.day=twDay();L.tf='m15';LEARN[key]=L;saveLearn()}
 return{code,K,A,L,bars,ix:!!ix}}
// 15 分 K 模式：把判斷／下單參考／學習畫面暫時換成 15 分 K 的資料
function inJ(fn){if(JM!=='m15'||!S.J||!S.J.K||S.J.code!==S.code)return fn();const sv=[S.K,S.A,S.L];S.K=S.J.K;S.A=S.J.A;S.L=S.J.L;try{return fn()}finally{S.K=sv[0];S.A=sv[1];S.L=sv[2]}}
const jOn=()=>JM==='m15'&&S.J&&S.J.K&&S.J.code===S.code;
const TFR=[[/52 週高點/g,'最近 250 根高點'],[/(\d+) ?日均線/g,'$1 根均線'],[/(\d+) ?日線/g,'$1 根均線'],[/(\d+) ?日最高價/g,'$1 根最高價'],[/(\d+) ?日高點/g,'$1 根高點'],[/(\d+) ?日均量/g,'$1 根均量'],[/(\d[\d,]*) ?天資料/g,'$1 根 15 分 K 資料'],[/(\d[\d,]*) ?天/g,'$1 根'],[/今天/g,'現在']];
function tfApply(){if(!jOn())return;try{for(const id of['verdict','odds','ind','plan','learnBox']){const r=$(id);if(!r)continue;const w=document.createTreeWalker(r,4);let n;while((n=w.nextNode())){let t=n.nodeValue,o=t;for(const[a,b]of TFR)t=t.replace(a,b);if(t!==o)n.nodeValue=t}}}catch(e){}}
// 往後數 n 根 15 分 K（9:00~13:15 開始的 18 根，跳過週末）
function add15(t,n){let x=t,k=0;while(k<n){x+=M15;const p=twP(x);if(p.wd===0||p.wd===6||p.hm<9*60||p.hm>13*60+15)continue;k++}return x}
function renderJM(){const box=$('jmBar');if(!box)return;box.textContent='';const r=el('div','row');r.append(el('span','note','判斷用：'));for(const[m,t]of[['m15','15 分 K'],['d','日 K']]){const b=el('button','btn sm '+(JM===m?'acc':'ghost'),t);b.type='button';b.onclick=()=>setJM(m);r.append(b)}box.append(r);
 if(JM==='m15'&&S.code){if(S.J&&S.J.err&&S.J.code===S.code)box.append(el('p','err',`15 分 K 現在不能判斷（${S.J.err}）。下面先用日 K 判斷，圖和盤中價格照樣即時更新。每個交易日收盤後（13:30 以後）打開 App 一次，我的最愛和大盤當天的 15 分 K 就會從鉅亨存起來；夠 600 根就自動改用 15 分 K。App 也會每 5 分鐘試著從 Yahoo 補，抓到就更快。`));else if(jOn()){const K=S.J.K,n=K.c.length-1;box.append(el('p','note',`用最近大約兩個月的 15 分 K（${(J15M[S.code]&&J15M[S.code].src)||'Yahoo'}，可能延遲一兩分鐘）。最後一根收完的是 ${ymd(K.t[n])} ${hhmm(K.t[n])}，${mktOpen()?'盤中每分鐘更新，每收完一根就重新判斷':'收盤了，明天開盤後繼續'}。`))}}}
async function setJM(m){if(JM===m||S.busy)return;JM=m;LS.set('judgeMode',m);if(m==='m15'&&S.code&&!jOn()){S.busy=true;try{S.J=await loadJ(S.code,t=>$('prog').textContent=t)}catch(e){S.J={code:S.code,err:e.message||String(e)}}finally{S.busy=false;$('prog').textContent=''}}renderAll();updFavV(S.code)}
let jBusy=false;async function refreshJ(){if(JM!=='m15'||!S.code||S.busy||jBusy)return;jBusy=true;const code=S.code;try{const old=jOn()?S.J.K.c.length:0,pk=S.v&&S.v.kind;const wasErr=!!(S.J&&S.J.err);const J=await loadJ(code,null,{noLearn:!!LEARN['m15:'+code]});if(S.code!==code)return;S.J=J;if(wasErr){renderAll();updFavV(code);return}
 if(J.K.c.length!==old){inJ(renderVerdict);inJ(renderPlan);inJ(renderLearn);tfApply();renderJM();updFavV(code);if(S.v&&S.v.kind==='buy'&&pk!=='buy')toast(`${code} 15 分 K 出現買進訊號`)}renderHead();renderChart()}catch(e){}finally{jBusy=false}}
function chartData(){const K=S.K,A=S.A;const n=Math.min(100,K.c.length),s=K.c.length-n;const D={t:K.t.slice(s),o:K.o.slice(s),h:K.h.slice(s),l:K.l.slice(s),c:K.c.slice(s),v:K.v.slice(s),m1:A.ma20.slice(s),m2:A.ma60.slice(s),live:false};
 const q=rtFor(S.code,K);if(q){const o=q.o||q.px;D.t.push(Date.now());D.o.push(o);D.h.push(Math.max(q.h||q.px,q.px,o));D.l.push(Math.min(q.l||q.px,q.px,o));D.c.push(q.px);D.v.push(q.vol||0);
  const cl=K.c.concat([q.px]);const a=sma(cl,20),b=sma(cl,60);D.m1.push(a[a.length-1]);D.m2.push(b[b.length-1]);D.live=true}return D}
function drawChart(box,D,o){const n=D.c.length,W=Math.max(320,box.clientWidth||360),H=260,VH=40,pad=44;let lo=Infinity,hi=-Infinity;for(let i=0;i<n;i++){lo=Math.min(lo,D.l[i]);hi=Math.max(hi,D.h[i])}const P=o.plan;if(P){lo=Math.min(lo,P.stop);hi=Math.max(hi,P.tp2)}const sp=(hi-lo)||1;lo-=sp*0.04;hi+=sp*0.04;
 const X=i=>pad/4+(i+0.5)*(W-pad)/n,Y=p=>8+(hi-p)/(hi-lo)*(H-VH-16),cw=Math.max(1,(W-pad)/n*0.6);let vmax=0;for(let i=0;i<n;i++)vmax=Math.max(vmax,D.v[i]);
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('width','100%');svg.setAttribute('role','img');svg.setAttribute('aria-label',o.label);
 const mk=(t,a)=>{const e=document.createElementNS(ns,t);for(const k in a)e.setAttribute(k,a[k]);svg.append(e);return e};
 for(let g=0;g<=4;g++){const p=lo+(hi-lo)*g/4,y=Y(p);mk('line',{x1:0,x2:W-pad+pad/4,y1:y,y2:y,stroke:'var(--hair)'});const t=mk('text',{x:W-pad+pad/4+2,y:y+4});t.textContent=fmt(p,p<100?1:0)}
 for(let i=0;i<n;i++){const up=D.c[i]>=D.o[i],col=up?'var(--up)':'var(--dn)',lv=D.live&&i===n-1;mk('line',{x1:X(i),x2:X(i),y1:Y(D.h[i]),y2:Y(D.l[i]),stroke:col});const r=mk('rect',{x:X(i)-cw/2,y:Y(Math.max(D.o[i],D.c[i])),width:cw,height:Math.max(1,Math.abs(Y(D.o[i])-Y(D.c[i]))),fill:lv?'none':col,stroke:col});const vh=vmax?D.v[i]/vmax*(VH-6):0;mk('rect',{x:X(i)-cw/2,y:H-vh,width:cw,height:vh,fill:col,opacity:.35})}
 for(const[arr,col]of[[D.m1,'var(--ma20)'],[D.m2,'var(--ma60)']]){let d='';for(let i=0;i<n;i++)if(arr[i]!=null)d+=(d?'L':'M')+X(i).toFixed(1)+' '+Y(arr[i]).toFixed(1);mk('path',{d,fill:'none',stroke:col,'stroke-width':1.5})}
 if(D.live){const y=Y(D.c[n-1]);mk('line',{x1:0,x2:W-pad+pad/4,y1:y,y2:y,stroke:'var(--acc)','stroke-dasharray':'2 3'})}
 if(P){for(const[p,col,t]of[[P.entry,'var(--ink)','買'],[P.stop,'var(--dn)','損'],[P.tp2,'var(--up)','利']]){mk('line',{x1:0,x2:W-pad+pad/4,y1:Y(p),y2:Y(p),stroke:col,'stroke-dasharray':'4 3'});const tt=mk('text',{x:2,y:Y(p)-3});tt.textContent=t+' '+fmt(p)}}
 box.append(svg)}
function chart15(){const B=S.J.bars.slice();const q=RT[S.code];const now=Date.now();
 if(q&&q.day===twDay()&&mktOpen()){const slot=Math.floor(now/M15)*M15,L=B[B.length-1];if(L&&L[0]===slot)B[B.length-1]=[L[0],L[1],Math.max(L[2],q.px),Math.min(L[3],q.px),q.px,L[5]];else if(!L||L[0]<slot)B.push([slot,q.px,q.px,q.px,q.px,0])}
 const cl=B.map(b=>b[4]),m1=sma(cl,20),m2=sma(cl,60),n=Math.min(100,B.length),s=B.length-n,X=B.slice(s);const D={t:X.map(b=>b[0]),o:X.map(b=>b[1]),h:X.map(b=>b[2]),l:X.map(b=>b[3]),c:X.map(b=>b[4]),v:X.map(b=>b[5]),m1:m1.slice(s),m2:m2.slice(s)};D.live=D.t.length&&D.t[D.t.length-1]+M15>now;return D}
function renderChart(){const box=$('chartBox');box.textContent='';const K=S.K;if(!K)return;
 if(jOn()){const D=chart15();if(!D.c.length)return;drawChart(box,D,{label:'最近 100 根 15 分 K',plan:S.plan&&S.v&&S.v.kind==='buy'?S.plan:null});const lt=D.t[D.t.length-1];
  box.append(el('p','note',`15 分 K（最近 100 根，約 5 天半）。紅 K 漲、綠 K 跌。黃線 20 根均線、紫線 60 根均線。${D.live?`最右邊空心的是 ${hhmm(lt)} 開始、還沒收完的 K，每分鐘用即時價更新。`:''}`));return}
 const D=chartData();drawChart(box,D,{label:'最近 100 天 K 線、20 日與 60 日均線',plan:S.plan&&S.v&&S.v.kind==='buy'?S.plan:null});
 box.append(el('p','note',`紅 K 漲、綠 K 跌。黃線 20 日均線、紫線 60 日均線。${D.live?'最右邊空心的 K 是今天盤中還沒收完的 K，每分鐘更新。':''}`))}

// ---------- 學習結果 ----------
function renderPoolNote(){const b=$('poolNote');if(!b)return;b.textContent='';if(!usePool()){b.append(el('p','note','學習方式：每檔自己學（設定裡可以改成「我的最愛一起學」）。'));return}const w=poolStale(),P=LEARN['@pool'];b.append(el('p',w?'err':'note',w?`學習方式：我的最愛一起學。${w} → 按下面「我的最愛一起學習」。${P&&P.ok&&P.v===E.ENGINE_V?'（先用上次的結果）':'（還沒學好之前，先用每檔自己學的結果）'}`:`學習方式：我的最愛一起學（${P.pool.length} 檔，${ymd(P.at)}，通過 ${P.passed.length} 個條件）。`))}
async function poolLearnNow(){if(S.busy)return;if(FAV.length<2){toast('我的最愛至少要 2 檔');return}S.busy=true;$('poolGo').disabled=true;try{const items=await loadItems(FAV.map(f=>f.code),t=>$('prog2').textContent=t);await doPool(items,t=>$('prog2').textContent=t);$('prog2').textContent='';if(S.code)S.L=effL(S.code);renderAll();toast('一起學習完成')}catch(e){$('prog2').textContent=e.message}finally{S.busy=false;$('poolGo').disabled=false}}
function renderLearn(){const box=$('learnBox');box.textContent='';const L=S.L;renderPoolNote();if(S.K&&S.K.tf==='m15')box.append(el('p','note','15 分 K：每檔自己學最近大約兩個月的 15 分 K，每天第一次打開時重新學。標準和日 K 一樣嚴格。'));if(!S.K)return box.append(el('p','note','載入股票後會自動學習。'));if(!L||!L.ok){box.append(el('p','note',L&&L.why==='short'?`資料只有 ${L.N} 天，至少要 600 天才能學習。`:'還沒有學習結果。'));return}
 const own=LEARN[S.code];if(own&&!own.ok&&own.why==='short'&&L!==own)box.append(el('p','err',`這檔資料只有 ${own.N} 天（新股或新 ETF），不夠自己學 → 先用${L.proxy?`「${L.proxy}」`:'「我的最愛一起學」'}學到的條件判斷。資料滿 600 天後會自己學。`));
 if(L.pool)box.append(el('p','note',`現在用「我的最愛一起學」的條件（${L.pool.length} 檔：${L.pool.join('、')}）。條件在這檔自己過去 5 次以上、平均是虧的，這檔就不用。`));
 box.append(el('p','note',`${L.pool?'一起學':L.proxy||S.code} 用 ${ymd(L.from)}~${ymd(L.to)} 的 ${L.N} 天資料，在 ${ymd(L.at)} 學習（${L.rulesN} 個條件 × ${E.EXITS.length} 種出場，花了 ${(L.ms/1000).toFixed(1)} 秒）。前段挑出 ${L.candN} 個候選，最好的 ${L.topN} 個拿去最近期間（${ymd(L.split)} 之後）測試。`));
 box.append(el('p',L.passed.length?'':'err',L.passed.length?`通過的條件：${L.passed.length} 個（判斷只用這些）`:'沒有通過的條件 → 這檔一律「觀望」。'));
 const mk=(arr,ok)=>{const t=el('table'),hd=el('tr');for(const h of['條件','出場','全部','最近測試'])hd.append(el('th','',h));t.append(hd);for(const x of arr){const tr=el('tr'),now=S.A&&E.ruleMatch(x.rule,S.K,S.A,S.K.c.length-1);tr.append(el('td','',(now?'👉 今天符合：':'')+E.ruleName(x.rule)),el('td','',`停損 ${x.ex.sk}ATR · ${x.ex.rr}R${x.ex.half?' · 半賣':''}`),el('td','',`${x.all.n} 次 · ${pct(x.all.wr)} · ${sgR(x.all.ev)}`),el('td',ok?'':'dn',`${x.test.n} 次 · ${sgR(x.test.ev)}`));t.append(tr)}return t};
 if(L.passed.length)box.append(mk(L.passed,true));if(L.failed.length){const d=el('details');d.append(el('summary','',`沒通過最近測試的 ${L.failed.length} 個（不使用）`),mk(L.failed,false));box.append(d)}
 const cc=L.costCfg||{},now=costCfg(S.code);if(cc.disc!==now.disc||cc.slip!==now.slip)box.append(el('p','err','學習時的手續費折扣或滑價和現在設定不同，建議按「重新學習這檔」。'))}


// ---------- 歷史模擬 ----------
let RPC=LS.get('rp',{});const MODEN={all:'全部訊號',star:'只買 ★',star2:'★ 且 2 個以上條件',inst:'★ 且法人買超'};
async function runReplay(){if(!S.K||S.busy){if(!S.K)toast('先載入一檔股票');return}const K=S.K,A=S.A,segs=E.replaySegs(K);if(!segs.length)return runReplayShort();
 S.busy=true;$('rpGo').disabled=true;const code=S.code;const cfg=Object.assign(costCfg(code),{cap:num('cap')||100000,riskp:num('riskp')||1});const sig=[],per=[];
 try{for(let k=0;k<segs.length;k++){$('rpProg').textContent=`模擬中 ${k+1}/${segs.length}（${ymd(K.t[segs[k][0]])} 那時重新學習）…請保持畫面開著`;await sleep(30);const r=E.replaySeg(K,A,segs[k],cfg);sig.push(...r.sig);per.push({from:K.t[segs[k][0]],passed:r.passed,sig:r.sig.length})}
  const modes={};for(const m of E.MODES){const r=E.simulate(K,A,sig,m,cfg);modes[m]={n:r.n,wr:r.wr,ev:r.ev,sumR:r.sumR,ret:r.ret,dd:r.dd,maxStreak:r.maxStreak,end:r.end,yrs:r.yrs,last:r.tr.slice(-30)}}
  RPC[code]={v:E.ENGINE_V,at:Date.now(),from:K.t[segs[0][0]],to:K.t[K.c.length-1],cap:cfg.cap,riskp:cfg.riskp,modes,per,sig:sig.map(x=>({t:x.t,star:x.star,hits:x.hits,ex:x.ex,name:x.name,inst:x.inst}))};LS.set('rp',RPC);$('rpProg').textContent='';renderRp()}
 catch(e){$('rpProg').textContent='模擬失敗：'+e.message}finally{S.busy=false;$('rpGo').disabled=false}}
// 資料太短：每年用「那時以前」的 0050 學，再判斷這檔
async function runReplayShort(){const K=S.K,A=S.A,code=S.code;if(K.c.length<80){$('rpProg').textContent=`資料只有 ${K.c.length} 天，太短了，還不能模擬。`;return}
 S.busy=true;$('rpGo').disabled=true;const cfg=Object.assign(costCfg(code),{cap:num('cap')||100000,riskp:num('riskp')||1});const sig=[],per=[];
 try{const P=await proxyItem(null,t=>$('rpProg').textContent=t);const me={code,K,A,cost:costCfg(code)};const ds=[];for(let d=K.t[60];d<K.t[K.t.length-1];d+=365*864e5)ds.push(d);
  for(let k=0;k<ds.length;k++){$('rpProg').textContent=`模擬中 ${k+1}/${ds.length}（資料太短，用 ${PROXY} 在 ${ymd(ds[k])} 以前的資料學習）…`;await sleep(30);const r=E.replayPoolSeg([P],ds[k],costCfg(PROXY),[me]);const sg=r.sig[code]||[];sig.push(...sg);per.push({from:ds[k],passed:r.passed,sig:sg.length})}
  const modes={};for(const m of E.MODES){const r=E.simulate(K,A,sig,m,cfg);modes[m]={n:r.n,wr:r.wr,ev:r.ev,sumR:r.sumR,ret:r.ret,dd:r.dd,maxStreak:r.maxStreak,end:r.end,yrs:r.yrs,last:r.tr.slice(-30)}}
  RPC[code]={v:E.ENGINE_V,at:Date.now(),from:ds[0],to:K.t[K.c.length-1],cap:cfg.cap,riskp:cfg.riskp,modes,per,proxy:PROXY,sig:sig.map(x=>({t:x.t,star:x.star,hits:x.hits,ex:x.ex,name:x.name,inst:x.inst}))};LS.set('rp',RPC);$('rpProg').textContent='';renderRp()}
 catch(e){$('rpProg').textContent='模擬失敗：'+e.message}finally{S.busy=false;$('rpGo').disabled=false}}
function renderRp(){const box=$('rpBox');box.textContent='';if(!S.code)return;const R=RPC[S.code];if(!R){box.append(el('p','note','還沒有模擬過這檔。按「開始模擬這檔」（大約 10~60 秒）。'));return}
 if(R.v!==E.ENGINE_V)box.append(el('p','err','規則更新過了，這是舊的模擬結果，建議重新模擬。'));
 box.append(el('p','note',`${S.code}：${ymd(R.from)} ~ ${ymd(R.to)}，本金 ${fmt(R.cap)} 元、每筆風險 ${R.riskp}%（在 ${ymd(R.at)} 模擬）。${R.proxy?`這檔資料太短，用「${R.proxy}」那時以前的資料學習再判斷這檔。`:''}`));
 // 哪個買法最好：總報酬最高（至少 10 次、要賺錢）；一樣就選比較嚴格的
 let best=null;for(const m of['inst','star2','star','all']){const x=R.modes[m];if(!x)continue;if(x.n>=10&&x.ret>0&&(!best||x.ret>R.modes[best].ret+1e-9))best=m}
 const B=best&&R.modes[best],yrsN=Math.max(1,(R.to-R.from)/(365.25*864e5));
 const bx=el('div','rpbest'+(best?'':' bad'));bx.textContent=best?`這檔過去用「${MODEN[best]}」最好：${B.n} 次、勝率 ${pct(B.wr)}、平均每次 ${sgR(B.ev)}、總報酬 ${pct1(B.ret)}。`:'過去模擬沒有一種買法穩定賺錢（或次數太少）→ 這檔不建議買。';box.append(bx);
 if(best&&B.n<20)box.append(el('p','note',`次數不到 20 次，參考就好。`));
 if(best&&B.n/yrsN<3)box.append(el('p','note',`這檔平均一年只有 ${(B.n/yrsN).toFixed(1)} 次機會 → 一檔賺不多，要靠「我的最愛」放很多檔一起找訊號。`));
 const cur=$('buyMode').value||'star';const t=el('table'),hd=el('tr');for(const h of['買法','次數','勝率','平均','總報酬','最大回落','最多連虧'])hd.append(el('th','',h));t.append(hd);
 for(const m of E.MODES){const x=R.modes[m];if(!x)continue;const tr=el('tr',m===cur?'sel':'');tr.append(el('td','',(m===cur?'👉 ':'')+MODEN[m]),el('td','',x.n+' 次'),el('td','',x.n?pct(x.wr):'-'),el('td',x.ev>0?'up':x.ev<0?'dn':'',x.n?sgR(x.ev):'-'),el('td',x.n?(x.ret>0?'up':x.ret<0?'dn':''):'',x.n?pct1(x.ret):'-'),el('td',x.n?'dn':'',x.n?'-'+pct(x.dd):'-'),el('td','',x.n?x.maxStreak+' 次':'-'));t.append(tr)}box.append(t);
 box.append(el('p','note','👉 是你在「設定」選的買法。勝率高的買法通常次數比較少。'));
 const X=R.modes[cur]||R.modes.star;const ys=Object.keys(X.yrs||{}).sort();if(ys.length){const d=el('details');d.append(el('summary','',`每年的結果（${MODEN[cur]}）`));const ty=el('table'),h2=el('tr');for(const h of['年','次數','勝率','合計'])h2.append(el('th','',h));ty.append(h2);for(const y of ys){const q=X.yrs[y],tr=el('tr');tr.append(el('td','',y),el('td','',q.n+' 次'),el('td','',pct(q.w/q.n)),el('td',q.R>=0?'up':'dn',sgR(q.R)));ty.append(tr)}d.append(ty);box.append(d)}
 if(X.last&&X.last.length){const d=el('details');d.append(el('summary','',`最近 ${X.last.length} 筆模擬交易（${MODEN[cur]}）`));const tt=el('table'),h3=el('tr');for(const h of['買進日','賣出日','結果','損益'])h3.append(el('th','',h));tt.append(h3);for(const q of X.last.slice().reverse()){const tr=el('tr');tr.append(el('td','',ymd(q.t)),el('td','',ymd(q.tx)),el('td',q.R>0?'up':'dn',`${sgR(q.R)}（${{stop:'停損',be:'保本',tgt:'到目標',time:'到期賣'}[q.x]||''}）`),el('td',q.pnl>=0?'up':'dn',fmt(q.pnl)+' 元'));tt.append(tr)}d.append(tt);box.append(d)}
 box.append(el('p','note','過去賺錢不代表以後也會賺。模擬是每年重新學一次（App 平常是 30 天），結果只當參考。'))}

// 我的最愛一起模擬（一個帳戶，同時最多 5 檔）
let RPP=LS.get('rpp',null);const LMN={single:'每檔自己學',pool:'一起學'};const PORT_MAX=12,PORT_POS=5;
async function runPort(){if(S.busy)return;const codes=FAV.map(f=>f.code).slice(0,PORT_MAX);if(codes.length<2){toast('我的最愛至少要 2 檔');return}
 S.busy=true;$('rpAll').disabled=true;const P=$('rpAllProg');const cfg=Object.assign(costCfg(''),{cap:num('cap')||100000,riskp:num('riskp')||1});
 try{const items=await loadItems(codes,t=>P.textContent='讀取資料 '+t);const ds=E.poolDates(items);if(!ds.length)throw new Error('資料太短（每檔至少要 1,000 天以上）');const t0=ds[0];
  const single={};for(let q=0;q<items.length;q++){const x=items[q];const C=RPC[x.code];
   if(C&&C.v===E.ENGINE_V&&C.sig&&C.to===x.K.t[x.K.c.length-1]){single[x.code]=C.sig.map(g=>Object.assign({},g,{i:x.K.t.indexOf(g.t)})).filter(g=>g.i>=0&&g.t>=t0);continue}
   const segs=E.replaySegs(x.K);const sg=[];
   if(!segs.length){const Px=await proxyItem(items,t=>P.textContent=t);for(let k=0;k<ds.length;k++){if(ds[k]+365*864e5<x.K.t[0])continue;P.textContent=`① 每檔自己學：${q+1}/${items.length} ${x.code}（資料短，用 ${PROXY} 學，${k+1}/${ds.length}）…`;await sleep(20);sg.push(...(E.replayPoolSeg([Px],ds[k],costCfg(PROXY),[x]).sig[x.code]||[]))}}
   for(let k=0;k<segs.length;k++){P.textContent=`① 每檔自己學：${q+1}/${items.length} ${x.code}（${k+1}/${segs.length}）…請保持畫面開著`;await sleep(20);sg.push(...E.replaySeg(x.K,x.A,segs[k],costCfg(x.code)).sig)}single[x.code]=sg.filter(g=>g.t>=t0)}
  const pool={};for(const x of items)pool[x.code]=[];for(let k=0;k<ds.length;k++){P.textContent=`② 一起學：${k+1}/${ds.length}（${ymd(ds[k])} 那時 ${items.length} 檔一起重新學習）…請保持畫面開著`;await sleep(20);const r=E.replayPoolSeg(items,ds[k],cfg);for(const c in r.sig)pool[c].push(...r.sig[c])}
  const res={};for(const [nm,sg] of [['single',single],['pool',pool]]){res[nm]={};for(const m of E.MODES){const r=E.simulatePort(items,sg,m,cfg,PORT_POS);/* 每檔用自己的成本（ETF 證交稅 0.1%） */const by={};for(const t of r.tr)by[t.code]=(by[t.code]||0)+t.pnl;res[nm][m]={n:r.n,wr:r.wr,ev:r.ev,ret:r.ret,dd:r.dd,maxStreak:r.maxStreak,yrs:r.yrs,by}}}
  RPP={v:E.ENGINE_V,at:Date.now(),codes,cap:cfg.cap,riskp:cfg.riskp,from:t0,to:Math.max(...items.map(x=>x.K.t[x.K.t.length-1])),res};LS.set('rpp',RPP);P.textContent='';renderPort()}
 catch(e){P.textContent='模擬失敗：'+e.message}finally{S.busy=false;$('rpAll').disabled=false}}
function renderPort(){const box=$('rpAllBox');if(!box)return;box.textContent='';const R=RPP;
 if(!R||!R.res){box.append(el('p','note',`把我的最愛（最多 ${PORT_MAX} 檔）放在同一個帳戶一起模擬，同時最多 ${PORT_POS} 檔，比較「每檔自己學」和「一起學」。${Math.min(FAV.length,PORT_MAX)} 檔大約 ${Math.max(1,Math.ceil(Math.min(FAV.length,PORT_MAX)*0.4))}~${Math.max(2,Math.ceil(Math.min(FAV.length,PORT_MAX)*0.8))} 分鐘，畫面不要關。`));return}
 if(R.v!==E.ENGINE_V)box.append(el('p','err','規則更新過了，這是舊的模擬結果，建議重新模擬。'));
 box.append(el('p','note',`${R.codes.join('、')}：${ymd(R.from)} ~ ${ymd(R.to)}，本金 ${fmt(R.cap)} 元、每筆風險 ${R.riskp}%、同時最多 ${PORT_POS} 檔（在 ${ymd(R.at)} 模擬）。`));
 let best=null;for(const lm of['pool','single'])for(const m of['inst','star2','star','all']){const x=R.res[lm][m];if(x&&x.n>=20&&x.ret>0&&(!best||x.ret>R.res[best[0]][best[1]].ret+1e-9))best=[lm,m]}
 const B=best&&R.res[best[0]][best[1]];const bx=el('div','rpbest'+(best?'':' bad'));bx.textContent=best?`最好的是「${LMN[best[0]]}」＋「${MODEN[best[1]]}」：${B.n} 次、勝率 ${pct(B.wr)}、平均每次 ${sgR(B.ev)}、總報酬 ${pct1(B.ret)}、最大回落 -${pct(B.dd)}。`:'沒有一種方法穩定賺錢（或次數太少）→ 先不要用真錢。';box.append(bx);
 const curL=$('learnMode').value||'single',curB=$('buyMode').value||'star';
 if(best&&(best[0]!==curL||best[1]!==curB)){const b=el('button','btn acc sm','改用這個設定');b.type='button';b.onclick=()=>{$('learnMode').value=best[0];$('buyMode').value=best[1];LS.set('set_learnMode',best[0]);LS.set('set_buyMode',best[1]);if(S.code)S.L=effL(S.code);renderAll();toast(best[0]==='pool'&&poolStale()?'已改。到「學習」按「我的最愛一起學習」':'已改用這個設定')};box.append(b)}
 const t=el('table'),hd=el('tr');for(const h of['買法','每檔自己學','一起學'])hd.append(el('th','',h));t.append(hd);
 for(const m of E.MODES){const tr=el('tr');tr.append(el('td','',(m===curB?'👉 ':'')+MODEN[m]));for(const lm of['single','pool']){const x=R.res[lm][m];const td=el('td',(best&&best[0]===lm&&best[1]===m?'sel ':'')+(x.n?(x.ret>0?'up':x.ret<0?'dn':''):''));td.append(el('div','',x.n?pct1(x.ret):'-'),el('div','note',x.n?`${x.n} 次 · ${pct(x.wr)}`:'0 次'));tr.append(td)}t.append(tr)}box.append(t);
 box.append(el('p','note',`格子：總報酬（次數 · 勝率）。👉 是你設定的買法，現在的學習方式是「${LMN[curL]}」。`));
 if(B){const ys=Object.keys(B.yrs||{}).sort();const d=el('details');d.append(el('summary','',`每年的結果（${LMN[best[0]]}＋${MODEN[best[1]]}）`));const ty=el('table'),h2=el('tr');for(const h of['年','次數','勝率','合計'])h2.append(el('th','',h));ty.append(h2);for(const y of ys){const q=B.yrs[y],tr=el('tr');tr.append(el('td','',y),el('td','',q.n+' 次'),el('td','',pct(q.w/q.n)),el('td',q.R>=0?'up':'dn',sgR(q.R)));ty.append(tr)}d.append(ty);
  const tb=el('table'),h3=el('tr');for(const h of['股票','賺賠'])h3.append(el('th','',h));tb.append(h3);for(const [c,v] of Object.entries(B.by||{}).sort((a,b)=>b[1]-a[1])){const tr=el('tr');tr.append(el('td','',c),el('td',v>=0?'up':'dn',fmt(Math.round(v))+' 元'));tb.append(tr)}d.append(el('p','note','每檔賺賠：'),tb);box.append(d)}
 box.append(el('p','note',`資料不滿 1,000 天的新股、新 ETF：「每檔自己學」那一欄用 ${PROXY} 學到的條件判斷，「一起學」用其他股票一起學的條件判斷。手續費和證交稅每檔分開算（ETF 0.1%）。`));
 box.append(el('p','note','「一起學」：很多檔一起找條件，樣本多比較不會是運氣，訊號也比較多；但如果某個條件在某檔自己過去是虧的，那檔就不用。'))}

// ---------- 我的最愛 ----------
function toggleFav(){if(!S.code)return;const i=FAV.findIndex(f=>f.code===S.code);if(i>=0){FAV.splice(i,1);toast('已從我的最愛移除')}else{FAV.push({code:S.code,name:S.name});updFavV(S.code);toast('已加入我的最愛')}saveFav();renderHead();renderFav()}
function updFavV(code){if(!FAV.some(f=>f.code===code)||!S.K||S.code!==code)return;if(jOn()){const K=S.J.K,n=K.c.length-1,v=S.v||E.verdict(K,S.J.A,S.J.L),od0=oddsOf(K,S.J.A),od=od0||oddsOf(S.K,S.A);FAVV[code]={up:od?od.up:null,upTf:od0?undefined:'d',why:v.kind==='none'?v.why:'',kind:v.kind,star:!!v.star,wr:v.wr||null,date:K.t[n],px:K.c[n],chg:K.c[n]/(K.pc[n]||K.c[n-1])-1,at:Date.now(),tf:'m15'};saveFav();renderFav();return}const v=S.v||E.verdict(S.K,S.A,S.L);const od=oddsOf(S.K,S.A);FAVV[code]={up:od?od.up:null,why:v.kind==='none'?v.why:'',kind:v.kind,star:!!v.star,wr:v.wr||null,date:S.K.t[S.K.t.length-1],px:S.K.raw[S.K.raw.length-1],chg:S.K.raw[S.K.raw.length-1]/S.K.raw[S.K.raw.length-2]-1,at:Date.now()};saveFav();renderFav()}
function renderFavBar(){const bar=$('favBar');bar.textContent='';bar.hidden=!FAV.length;for(const f of FAV){const v=FAVV[f.code];const b=el('button',(v&&v.kind==='buy'?'buy ':'')+(S.code===f.code?'on':''));b.type='button';const up=v&&v.up!=null?Math.round(v.up*100):null;const q=RT[f.code]&&RT[f.code].day===twDay()?RT[f.code]:null;b.append(`★ ${f.code} ${(f.name||'').slice(0,4)}${q?` ${fmt(q.px)}`:''}`,el('span','fs',v?(v.kind==='buy'?'買進':v.kind==='wait'?'觀望':'無法判斷')+(up!=null?` · 漲${up}%`:''):'還沒檢查'));b.onclick=()=>{if(S.busy)return;$('q').value=f.code;openStock(f.code).then(()=>{if(S.code!==f.code)return;const t=document.getElementById('sec-verdict');if(t&&t.scrollIntoView)t.scrollIntoView({behavior:'smooth'});else location.hash='#sec-verdict'})};bar.append(b)}}
function renderFav(){renderFavBar();const box=$('favList');box.textContent='';if(!FAV.length){box.append(el('p','note','還沒有我的最愛。'));return}
 const sorted=FAV.slice().sort((a,b)=>{const va=FAVV[a.code],vb=FAVV[b.code];const sc=v=>!v?0:v.kind==='buy'?(v.star?3:2):1;return sc(vb)-sc(va)});
 for(const f of sorted){const v=FAVV[f.code];const r=el('div','fav');const a=el('div');a.append(el('div','t',`${f.code} ${f.name||''}`));a.append(el('div','note',v?`${fmt(v.px)} (${pct1(v.chg)}) · ${ymd(v.date)}${v.tf==='m15'?' '+hhmm(v.date)+' · 15 分 K':''}${v.kind!=='buy'&&v.kind!=='wait'?' · '+(v.why||'按「全部檢查」重新判斷'):''}`:'還沒檢查'));if(v&&v.up!=null){const u=Math.round(v.up*100);const o=el('div','note');o.append(v.tf==='m15'&&v.upTf!=='d'?'10 根 15 分 K 內 ':'10 天內 ',el('span','up','漲 '+u+'%'),' · ',el('span','dn','跌 '+(100-u)+'%'));a.append(o)}
  const tg=el('span','tag '+(v&&v.kind==='buy'?'buy':'wait'),v?verdictTxt(v):'-');const o=el('button','btn ghost sm','打開');o.onclick=()=>{$('q').value=f.code;openStock(f.code).then(()=>location.hash='#sec-verdict')};r.append(a,tg,o);box.append(r)}}
let favStop=false;async function favScan15(){if(S.busy)return;favStop=false;$('favScan').disabled=true;$('favStop').hidden=false;let i=0,fail=0;const keep=S.code;const bad=[];
 for(const f of FAV){if(favStop)break;i++;const m=t=>$('favMsg').textContent=`${i}/${FAV.length} ${f.code} ${t}`;m('');try{const J=await loadJ(f.code,m);const K=J.K,n=K.c.length-1,v=E.verdict(K,J.A,J.L);let od=oddsOf(K,J.A),upTf;if(!od){od=await dayOdds(f.code);upTf=od?'d':undefined}FAVV[f.code]={up:od?od.up:null,upTf,why:v.kind==='none'?v.why:'',kind:v.kind,star:!!v.star,wr:v.wr||null,date:K.t[n],px:K.c[n],chg:K.c[n]/(K.pc[n]||K.c[n-1])-1,at:Date.now(),tf:'m15'};if(f.code===S.code)S.J=J}catch(e){fail++;bad.push(f.code)}await sleep(300)}
 saveFav();renderFav();if(bad.length&&!favStop){$('favScan').disabled=false;$('favStop').hidden=true;await favScanD(new Set(bad),`15 分 K 還不夠的 ${bad.length} 檔用日 K：`);return}const buys=FAV.filter(f=>FAVV[f.code]&&FAVV[f.code].kind==='buy');$('favMsg').textContent=`用 15 分 K 檢查完 ${i} 檔${fail?`（${fail} 檔失敗）`:''}。買進訊號 ${buys.length} 檔${buys.length?'：'+buys.map(f=>f.code+' '+(f.name||'')+(FAVV[f.code].star?' ★':' ☆')).join('、'):''}。`;
 $('favScan').disabled=false;$('favStop').hidden=true;if(keep&&S.code===keep)renderAll()}
async function dayOdds(code){try{const c=await IDB.get('k_'+code);if(!c||!c.rows||!c.rows.length)return null;await proxyKA();const K=buildK(c);return oddsOf(K,E.analyze(K))}catch(e){return null}}
function favScan(){return JM==='m15'?favScan15():favScanD()}
async function favScanD(only,pre){if(S.busy)return;favStop=false;$('favScan').disabled=true;$('favStop').hidden=false;let i=0,fail=0,limit=false;const keep=S.code;const got=[];const LST=FAV.filter(f=>!only||only.has(f.code));
 for(const f of LST){if(favStop)break;i++;$('favMsg').textContent=`${pre||''}${i}/${LST.length} ${f.code} ${f.name||''}…`;try{const c=await getCandles(f.code,false,t=>$('favMsg').textContent=`${pre||''}${i}/${LST.length} ${t}`);const K=buildK(c),A=E.analyze(K);if(learnStale(f.code))await doLearn(f.code,K,A,t=>$('favMsg').textContent=`${pre||''}${i}/${LST.length} ${f.code} ${t}`);got.push({code:f.code,K,A,cost:costCfg(f.code)})}catch(e){fail++;if(e.limit){limit=true;break}}await sleep(300)}
 if(got.some(x=>isShort(x.code)))try{await ensureProxy(t=>$('favMsg').textContent=t)}catch(e){}
 if(usePool()&&!favStop&&!limit&&got.length>=2&&poolStale()){try{await doPool(got,t=>$('favMsg').textContent=t);if(S.code)S.L=effL(S.code)}catch(e){toast(e.message)}}
 await proxyKA();for(const {code,K,A} of got){let v=E.verdict(K,A,effL(code));if(v.kind==='none'){try{if(K.c.length>=600)await doLearn(code,K,A,t=>$('favMsg').textContent=`${code} ${t}`);else await ensureProxy(t=>$('favMsg').textContent=t)}catch(e){}v=E.verdict(K,A,effL(code))}const od=oddsOf(K,A);FAVV[code]={up:od?od.up:null,why:v.kind==='none'?v.why:'',kind:v.kind,star:!!v.star,wr:v.wr||null,date:K.t[K.t.length-1],px:K.raw[K.raw.length-1],chg:K.raw[K.raw.length-1]/K.raw[K.raw.length-2]-1,at:Date.now()};judgeJournal(code,K)}saveFav();renderFav();
 const buys=FAV.filter(f=>FAVV[f.code]&&FAVV[f.code].kind==='buy');$('favMsg').textContent=limit?'FinMind 這小時的查詢次數用完了，請晚一點再按。':`${pre||''}檢查完 ${i} 檔${fail?`（${fail} 檔失敗）`:''}。買進訊號 ${buys.length} 檔${buys.length?'：'+buys.map(f=>f.code+' '+(f.name||'')+(FAVV[f.code].star?' ★':' ☆')).join('、'):''}。`;
 $('favScan').disabled=false;$('favStop').hidden=true;renderJournal();if(keep&&S.code===keep)renderAll()}

// ---------- 模擬交易日誌 ----------
function addTrade(P,v){if(!S.K||!P.shares){toast('股數是 0，不能記');return}const d=S.K.t[S.K.t.length-1];if(JOUR.some(j=>j.code===S.code&&j.date===d)){toast('這檔今天已經記過了');return}
 JOUR.unshift({id:Date.now(),code:S.code,name:S.name,date:d,entry:P.entry,stop:P.stop,tp1:P.tp1,tp2:P.tp2,half:P.ex.half,shares:P.shares,sig:v.kind==='buy'?(v.star?'★':'☆'):'無訊號',state:'wait'});saveJour();judgeJournal(S.code,S.K);renderJournal();renderPre();toast('已加入模擬交易')}
function judgeJournal(code,K){let ch=false;for(const j of JOUR){if(j.code!==code||j.state==='done'||j.state==='nofill')continue;const r=E.judgeTrade(j,{t:K.t,o:K.o.map((x,i)=>x/K.c[i]*K.raw[i]),h:K.h.map((x,i)=>x/K.c[i]*K.raw[i]),l:K.l.map((x,i)=>x/K.c[i]*K.raw[i]),c:K.raw});if(r.state!==j.state||r.R!==j.R){Object.assign(j,r);ch=true}}if(ch)saveJour()}
function coach(){const d=JOUR.filter(j=>j.state==='done').sort((a,b)=>(b.at||0)-(a.at||0));let st=0;for(const j of d){if(j.R<=0)st++;else break}const last10=d.slice(0,10),sum=last10.reduce((a,j)=>a+j.R,0);
 if(st>=3)return{f:0.5,rest:true,why:`連續 ${st} 次虧損`};if(st===2)return{f:0.5,rest:false,why:'連續 2 次虧損'};if(last10.length>=10&&sum<0)return{f:0.5,rest:false,why:`最近 10 筆合計 ${sgR(sum)}`};return{f:1,rest:false,why:''}}
function renderJournal(){const sum=$('jSum'),lst=$('jList');sum.textContent='';lst.textContent='';const done=JOUR.filter(j=>j.state==='done');
 if(!JOUR.length){lst.append(el('p','note','還沒有紀錄。'));return}
 const w=done.filter(j=>j.R>0).length,tot=done.reduce((a,j)=>a+j.R,0);const first=JOUR.length?Math.min(...JOUR.map(j=>j.id)):Date.now(),days=Math.floor((Date.now()-first)/864e5);
 const g=el('div','nums');g.append(cell('完成',`${done.length} 筆`),cell('勝率',done.length?pct(w/done.length):'-'),cell('合計',sgR(tot),tot>=0?'up':'dn'),cell('平均',done.length?sgR(tot/done.length):'-'));sum.append(g);
 sum.append(el('p',done.length>=30&&days>=30?'note':'err',done.length>=30&&days>=30?'已經有 30 筆以上、30 天以上的模擬紀錄。實戰也請先用每筆 1% 以下的風險。':`實戰前：還差 ${Math.max(0,30-done.length)} 筆、${Math.max(0,30-days)} 天。`));
 const co=coach();if(co.why)sum.append(el('p','err',`${co.why}${co.rest?'，建議先休息。':'，張數自動減半。'}`));
 const t=el('table'),hd=el('tr');for(const h of['日期','股票','價格','結果',''])hd.append(el('th','',h));t.append(hd);
 const st={wait:'等成交',open:'持有中',nofill:'沒成交（不追）',done:''};for(const j of JOUR.slice(0,60)){const tr=el('tr');tr.append(el('td','',ymd(j.date)),el('td','',`${j.code} ${j.name||''} ${j.sig||''}`),el('td','',`買 ${fmt(j.entry)} 損 ${fmt(j.stop)} 利 ${fmt(j.tp2)} · ${fmt(j.shares)} 股`));
  const res=j.state==='done'?`${sgR(j.R)}（${{stop:'停損',be:'保本出場',tgt:'到目標',time:'到期賣'}[j.out]||''}）`:(j.state==='open'?`持有中（第 ${j.held||1}/${E.MAXHOLD} 天${(j.held||1)>=E.MAXHOLD?'，今天收盤前賣':''}）`:(st[j.state]||''));tr.append(el('td',j.state==='done'?(j.R>0?'up':'dn'):'',res));const x=el('button','cp','刪除');x.onclick=()=>{if(confirm('刪除這筆模擬交易？')){JOUR=JOUR.filter(q=>q.id!==j.id);saveJour();renderJournal()}};const td=el('td');td.append(x);tr.append(td);t.append(tr)}lst.append(t)}
async function jUpdate(){const codes=[...new Set(JOUR.filter(j=>j.state!=='done'&&j.state!=='nofill').map(j=>j.code))];if(!codes.length){toast('沒有要更新的');return}let n=0;for(const c of codes){try{const d=await getCandles(c,false);judgeJournal(c,buildK(d));n++}catch(e){if(e.limit)break}}renderJournal();toast(`更新了 ${n} 檔`)}

// ---------- 試算 ----------
function renderCalc(){const box=$('calcOut');box.textContent='';const e=num('cEntry'),s=num('cStop'),t=num('cTp');if(!(e>0&&s>0)){box.append(el('p','note','填買進價和停損價就會算出股數。'));return}if(s>=e){box.append(el('p','err','停損價要低於買進價（只算買進）。'));return}
 const code=S.code||'',cfg=planCfg(code),r=E.costRates(cfg);const per=e*(1+r.buy)-s*(1-r.sell);let sh=Math.floor((cfg.cap*cfg.riskp/100)/per);const mx=Math.floor(cfg.cap/(e*(1+r.buy)));if(sh>mx)sh=mx;
 const bc=E.tradeCost(e,sh,'buy',cfg),sc=E.tradeCost(s,sh,'sell',cfg),tc=t>0?E.tradeCost(t,sh,'sell',cfg):null;const loss=sh?Math.round(e*sh+bc.total-(s*sh-sc.total)):0,gain=tc&&sh?Math.round(t*sh-tc.total-(e*sh+bc.total)):null;
 const g=el('div','nums');g.append(cell('股數',`${fmt(sh)} 股（${Math.floor(sh/1000)} 張 + ${sh%1000} 股）`,'',sh),cell('投入',fmt(Math.round(e*sh))+' 元'),cell('停損虧（含成本）',fmt(loss)+' 元','dn'));if(gain!=null)g.append(cell('到目標賺（含成本）',fmt(gain)+' 元','up'),cell('報酬風險比',loss>0?(gain/loss).toFixed(2)+' : 1':'-'));g.append(cell('手續費（買）',fmt(bc.fee)+' 元'));box.append(g);
 if(S.code){const lim=E.limits(S.K.raw[S.K.raw.length-1],E.isEtf(S.code));box.append(el('p','note',`${S.code} 明天漲停 ${fmt(lim.up)}、跌停 ${fmt(lim.down)}。價格要符合升降單位（現在 ${E.tick(e,E.isEtf(S.code))} 元一檔）。`))}}

// ---------- 資料來源檢查、貼上 ----------
async function probe(){const out=$('probeOut');out.textContent='檢查中…';for(const k in PXDEAD)delete PXDEAD[k];const res=[];const t0=Date.now();
 try{const d=await fm({dataset:'TaiwanStockPrice',data_id:'2330',start_date:iso(Date.now()-10*864e5)});res.push(`FinMind 日 K：可以（${d.length} 筆，${Date.now()-t0}ms）`)}catch(e){res.push('FinMind 日 K：不行（'+e.message+'）')}
 try{const d=await fm({dataset:'TaiwanStockDividendResult',data_id:'2330',start_date:'2024-01-01'});res.push(`FinMind 股利：可以（${d.length} 筆）`)}catch(e){res.push('FinMind 股利：不行（'+e.message+'）')}
 try{const c=await yahoo('2330');res.push(`Yahoo：可以（${c.rows.length} 筆）`)}catch(e){res.push('Yahoo：不行（'+(e.message||e)+'）')}
 try{const q=await rtMis(['2330']);res.push(`證交所即時：可以（2330 ${q['2330'].px}，${q['2330'].time}）`)}catch(e){res.push('證交所即時：不行（'+(e.message||e)+'）')}
 try{const q=await rtYahoo(['2330']);res.push(`Yahoo 即時：可以（2330 ${q['2330'].px}，${q['2330'].time}）`)}catch(e){res.push('Yahoo 即時：不行（'+(e.message||e)+'）')}
 try{const B=await c15('2330',5);res.push(`鉅亨 15 分 K：可以（${B.length} 根，最後 ${hhmm(B[B.length-1][0])}，${CNYV?CNYV.res+'分'+(CNYV.rev?'倒':'正'):''}）`)}catch(e){res.push('鉅亨 15 分 K：不行（'+(e.message||e)+'）回應：'+CNYLAST)}
 try{const q=await rtCny(['2330']);res.push(`鉅亨即時：可以（2330 ${q['2330'].px}，前一天 ${q['2330'].prev}）`)}catch(e){res.push('鉅亨即時：不行（'+(e.message||e)+'）')}
 if(fgKey())try{const B=await fgGet('2330',twP(Date.now()-10*864e5).day,twDay().replace(/\//g,'-'));res.push(`富果 15 分 K：可以（2330 最近 10 天 ${B.length} 根）`)}catch(e){res.push('富果 15 分 K：不行（'+(e.message||e)+'）')}else res.push('富果 15 分 K：沒有填金鑰');
 try{const B=await y15('2330','5d');res.push(`Yahoo 15 分 K：可以（${B.length} 根，最後 ${hhmm(B[B.length-1][0])}）`)}catch(e){res.push('Yahoo 15 分 K：不行（'+(e.message||e)+'）')}
 {const now=Math.floor(Date.now()/1000);const T=[['Yahoo15',`https://query1.finance.yahoo.com/v8/finance/chart/2330.TW?interval=15m&range=5d&_=${Date.now()}`],['證交所',`https://mis.twse.com.tw/stock/api/getStockInfo.jsp?ex_ch=tse_2330.tw&json=1&delay=0&_=${Date.now()}`],['鉅亨15',`https://ws.api.cnyes.com/ws/api/v1/charting/history?resolution=15&symbol=TWS:2330:STOCK&from=${now}&to=${now-5*86400}`]];
  res.push('— 每條路分開試 —');{const now=Math.floor(Date.now()/1000);const row=[];for(const res of['1','5','15','30','60'])for(const rev of[true,false]){try{const old=now-30*86400;const r=await fetch(`${CNY}?resolution=${res}&symbol=TWS:2330:STOCK&from=${rev?now:old}&to=${rev?old:now}`,{signal:tmo(12000),cache:'no-store'});const j=JSON.parse(await r.text());const d=j&&j.data&&j.data.t?j.data:j;const t=d&&d.t||[];const days=new Set(t.map(x=>twP(x>1e12?x:x*1000).day)).size;row.push(`${res}${rev?'倒':'正'} ${t.length}根${days}天`)}catch(e){row.push(`${res}${rev?'倒':'正'} ✗`)}}res.push('鉅亨 30 天試：'+row.join('｜'))}
  {const ds=await tradeDays('2330');const d=ds[ds.length-1]||'';const row=[];for(const res of['1','5','15'])for(const rev of[false,true]){try{const B=await cnyDay('TWS:2330:STOCK',res,d,rev);const own=B.filter(b=>twP(b[0]).day===d).length;row.push(`${res}${rev?'倒':'正'} ${own}根`)}catch(e){row.push(`${res}${rev?'倒':'正'} ✗`)}}res.push(`鉅亨 指定 ${d.slice(5)} 試：`+row.join('｜'));
   try{CNYBK=null;try{localStorage.removeItem('cnyBk')}catch(e){}await IDB.set('cb_2330',null).catch(()=>{});const H=await cnyBack('2330');res.push(H?`鉅亨 往回補：可以（2330 補到 ${new Set(H.map(b=>twP(b[0]).day)).size} 天、${H.length} 根）`:'鉅亨 往回補：不行（鉅亨只給今天）')}catch(e){res.push('鉅亨 往回補：不行（'+(e.message||e)+'）')}}for(const[nm,u]of T){const row=[];for(let i=0;i<(nm==='鉅亨15'?1:PX.length);i++){const t1=Date.now();try{const r=await fetch(PX[i][1](u),{signal:tmo(12000),cache:'no-store'});const tx=await r.text();row.push(`${PX[i][0]} ${r.status}${r.ok?' ok '+tx.length+'字':''}`)}catch(e){row.push(`${PX[i][0]} ✗${(e.name==='TimeoutError'||e.name==='AbortError')?'逾時':(e.message||e).slice(0,20)}`)}}res.push(nm+'：'+row.join('｜'))}}
 res.push('走哪條路：'+(Object.keys(PXUSED).map(h=>(h.includes('yahoo')?'Yahoo':h.includes('twse')?'證交所':h)+'＝'+PXUSED[h]).join('、')||'都沒通'));out.textContent=res.join('\n');out.style.whiteSpace='pre-line'}
async function pasteGo(){const txt=$('paste').value;const rows=[];for(const ln of txt.split(/\r?\n/)){const p=ln.split(/[,\t;]/).map(x=>x.trim());if(p.length<5)continue;const d=p[0].replace(/\//g,'-');if(!/^\d{4}-\d{1,2}-\d{1,2}$/.test(d))continue;const[o,h,l,c]=p.slice(1,5).map(Number);if(!(o>0&&h>0&&l>0&&c>0))continue;const dd=d.split('-').map((x,i)=>i?x.padStart(2,'0'):x).join('-');rows.push([dd,o,h,l,c,+p[5]||0])}
 rows.sort((a,b)=>a[0].localeCompare(b[0]));if(rows.length<60){toast('讀到的行數太少（'+rows.length+'）');return}const code=(findStock($('q').value)||{id:'PASTE'}).id;await IDB.set('k_'+code,{code,rows,div:[],divOk:false,at:Date.now(),src:'貼上'});LEARN[code]=null;delete LEARN[code];await openStock(code,false);toast(`用貼上的 ${rows.length} 天資料`)}

// ---------- 事件 ----------
$('go').onclick=()=>openStock($('q').value);
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('q').blur();openStock($('q').value)}});
$('q').addEventListener('change',()=>{const s=findStock($('q').value);if(s&&LIST.some(x=>x.id===s.id)&&$('q').value.startsWith(s.id+' '))openStock(s.id)});
$('reload').onclick=()=>S.code?openStock(S.code,true):openStock($('q').value,true);
$('rpGo').onclick=runReplay;$('rpAll').onclick=runPort;$('poolGo').onclick=poolLearnNow;$('buyMode').addEventListener('change',()=>{renderRp();renderPort();renderPre()});$('learnMode').addEventListener('change',()=>{if(S.code)S.L=effL(S.code);renderAll();renderPoolNote();renderPort()});
$('favBtn').onclick=toggleFav;$('favScan').onclick=favScan;$('favStop').onclick=()=>{favStop=true};
$('relearn').onclick=async()=>{if(!S.K||S.busy)return;S.busy=true;try{if(JM==='m15'&&jOn()){delete LEARN['m15:'+S.code];S.J=await loadJ(S.code,t=>$('prog').textContent=t);$('prog').textContent='';renderAll();updFavV(S.code);toast('15 分 K 學習完成');return}await doLearn(S.code,S.K,S.A,t=>$('prog').textContent=t);S.L=effL(S.code);$('prog').textContent='';renderAll();updFavV(S.code);toast('學習完成')}finally{S.busy=false}};
$('jUpdate').onclick=jUpdate;$('probe').onclick=probe;$('pasteGo').onclick=pasteGo;
for(const id of['cEntry','cStop','cTp'])$(id).addEventListener('input',renderCalc);
addEventListener('resize',()=>{clearTimeout(renderChart.t);renderChart.t=setTimeout(()=>{if(S.K)renderChart()},200)});
renderFav();renderJournal();renderCalc();
loadList().then(()=>{const last=LS.get('last',null);if(last)openStock(last)});
// 每個交易日把鉅亨今天的 15 分 K 存起來（我的最愛全部＋大盤），不管現在用哪種判斷。開著 App 時每 30 分鐘看一次
async function fgTest(){const o=$('fgOut');FGCHG=Date.now();for(const k in J15M)J15M[k].hTry=0;if(!fgKey()){if(o)o.textContent='';return}if(o){o.className='note';o.textContent='試著連富果…'}
 try{const B=await fgHist('2330');if(o){o.className='note ok';o.textContent=`富果可以用：2330 拿到 ${B.length} 根 15 分 K。我的最愛和大盤會開始補兩個月的資料。`}toast('富果金鑰可以用');if(S.code&&JM==='m15'){try{await refreshJ()}catch(e){}}setTimeout(save15All,1500)}
 catch(e){if(o){o.className='err';o.textContent='富果現在不能用：'+(e.message||e)}}}
let saveBusy=false;async function save15All(){if(saveBusy||document.hidden)return;saveBusy=true;try{for(const code of['^TWII',...FAV.map(f=>f.code)]){try{const c=J15M[code]||await IDB.get('k15_'+code);const L=c&&c.bars&&c.bars.length?c.bars[c.bars.length-1][0]:0;
 const needFg=fgKey()&&!(c&&c.fg);if(!needFg){if(L&&Date.now()-L<20*6e4)continue;if(L&&!mktOpen()&&twP(L).hm>=13*60+15&&Date.now()-c.at<3*36e5)continue}await get15(code,false)}catch(e){}await sleep(400)}}finally{saveBusy=false}}
setTimeout(save15All,8000);setInterval(save15All,30*6e4);try{document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(save15All,3000)})}catch(e){}
