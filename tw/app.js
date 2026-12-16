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
const SETK=['cap','riskp','disc','minFee','slip','token'];
for(const k of SETK){const v=LS.get('set_'+k,null);if(v!=null)$(k).value=v;$(k).addEventListener('change',()=>{LS.set('set_'+k,$(k).value);if(k==='token')return;if(S.K)renderAll();renderCalc()})}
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
async function getCandles(code,force,onMsg){let c=await IDB.get('k_'+code);const today=iso(Date.now());
 const fresh=c&&!force&&c.at&&(Date.now()-c.at<3*36e5);
 if(!fresh){try{const start=c&&c.rows&&c.rows.length>600?c.rows[Math.max(0,c.rows.length-10)][0]:'2008-01-01';onMsg&&onMsg('正在抓 '+code+' 的日 K（FinMind）…');
   const d=await fm({dataset:'TaiwanStockPrice',data_id:code,start_date:start,end_date:today});
   const rows=d.filter(r=>r.close>0&&r.open>0&&r.max>0&&r.min>0).map(r=>[r.date,+r.open,+r.max,+r.min,+r.close,+r.Trading_Volume||0]);
   let all=rows;if(c&&c.rows&&start!=='2008-01-01'){const keep=c.rows.filter(r=>r[0]<start);all=keep.concat(rows)}
   let div=c&&c.div||null,divOk=c&&c.divOk||false;if(!c||!c.divAt||Date.now()-c.divAt>7*864e5||force){try{onMsg&&onMsg('正在抓股利資料（還原除權息用）…');const dv=await fm({dataset:'TaiwanStockDividendResult',data_id:code,start_date:'2008-01-01',end_date:today});div=dv.map(x=>[x.date,+x.before_price,+(x.after_price||x.reference_price)]).filter(x=>x[1]>0&&x[2]>0&&x[2]<x[1]);divOk=!dv.length||div.length>0}catch(e){if(!div){div=[];divOk=false}}}
   if(!all.length)throw new Error('FinMind 沒有這個代號的資料');
   c={code,rows:all,div,divOk,divAt:Date.now(),at:Date.now(),src:'FinMind'};await IDB.set('k_'+code,c)}
  catch(e){if(c&&c.rows){c.stale=e.message;return c}
   try{onMsg&&onMsg('FinMind 讀不到，改試 Yahoo…');c=await yahoo(code);c.fmErr=e.message;await IDB.set('k_'+code,c)}catch(e2){const er=new Error(e.limit?'FinMind 這小時的查詢次數用完了，請晚一點再試，或在設定貼上 token。':`抓不到資料（FinMind：${e.message}；Yahoo：${e2.message}）。可以在設定裡貼上 K 線。`);er.limit=e.limit;throw er}}}
 return c}
async function yahoo(code){const s=LIST.find(x=>x.id===code);const sfx=s&&s.t==='tpex'?['.TWO','.TW']:['.TW','.TWO'];let last;
 for(const x of sfx){try{const u=`https://query1.finance.yahoo.com/v8/finance/chart/${code}${x}?period1=${Math.floor(Date.UTC(2008,0,1)/1000)}&period2=${Math.floor(Date.now()/1000)}&interval=1d&events=div`;const r=await fetch(u,{signal:tmo(20000)});const j=await r.json();const q=j.chart.result[0];const ts=q.timestamp,Q=q.indicators.quote[0],ac=q.indicators.adjclose&&q.indicators.adjclose[0].adjclose;
  const rows=[],adj=[];for(let i=0;i<ts.length;i++){if(!(Q.close[i]>0&&Q.open[i]>0))continue;rows.push([iso(ts[i]*1000+8*36e5),Q.open[i],Q.high[i],Q.low[i],Q.close[i],Math.round((Q.volume[i]||0)/1000)]);adj.push(ac&&ac[i]>0?ac[i]/Q.close[i]:1)}
  if(rows.length<50)throw new Error('資料太少');return{code,rows,yAdj:adj,div:[],divOk:!!ac,at:Date.now(),src:'Yahoo'}}catch(e){last=e}}
 throw last||new Error('Yahoo 失敗')}
// 還原除權息（往前調整）
function buildK(c){const R=c.rows,N=R.length,f=new Array(N).fill(1);
 if(c.yAdj){for(let i=0;i<N;i++)f[i]=c.yAdj[i]/c.yAdj[N-1]}
 else if(c.div&&c.div.length){for(const[d,b,a]of c.div){const r=a/b;if(!(r>0.2&&r<1))continue;for(let i=0;i<N&&R[i][0]<d;i++)f[i]*=r}}
 const K={t:[],o:[],h:[],l:[],c:[],v:[],raw:[]};for(let i=0;i<N;i++){const[d,o,h,l,cl,v]=R[i];K.t.push(Date.parse(d+'T13:30:00+08:00'));K.o.push(o*f[i]);K.h.push(h*f[i]);K.l.push(l*f[i]);K.c.push(cl*f[i]);K.v.push(v);K.raw.push(cl)}
 return K}

// ---------- 學習 ----------
function learnStale(code){const L=LEARN[code];if(!L)return'還沒有學習結果';if(L.v!==E.ENGINE_V)return'學習規則更新了';if(Date.now()-(L.at||0)>30*864e5)return'學習已超過 30 天';return''}
async function doLearn(code,K,A,msg){msg&&msg('學習中…（約 1~5 秒，請保持畫面開著）');await sleep(40);const L=E.learn(K,{A,cost:costCfg(code)});LEARN[code]=L;saveLearn();return L}

// ---------- 載入一檔 ----------
async function openStock(q,force){const s=findStock(q);if(!s){$('prog').textContent='找不到這檔股票。請輸入代號，例如 2330。';return}
 if(S.busy)return;S.busy=true;$('go').disabled=true;$('prog').textContent='';$('prog').classList.remove('err');
 try{const c=await getCandles(s.id,force,t=>$('prog').textContent=t);S.code=s.id;S.name=s.n||(LIST.find(x=>x.id===s.id)||{}).n||'';S.type=s.t;LS.set('last',s.id);$('q').value=s.id+(S.name?' '+S.name:'');
  S.K=buildK(c);S.A=E.analyze(S.K);S.src=c.src;S.adj=c.yAdj?'已還原除權息（Yahoo）':c.divOk?(c.div.length?'已還原除權息':'這段期間沒有除權息'):'未還原除權息（股利資料抓不到）';S.stale=c.stale||'';
  const why=learnStale(s.id);if(why){$('prog').textContent=why+'，開始學習…';S.L=await doLearn(s.id,S.K,S.A,t=>$('prog').textContent=t)}else S.L=LEARN[s.id];
  $('prog').textContent='';judgeJournal(s.id,S.K);renderAll();updFavV(s.id)}
 catch(e){$('prog').textContent=e.message;$('prog').classList.add('err')}
 finally{S.busy=false;$('go').disabled=false}}

// ---------- 畫面 ----------
function renderAll(){renderHead();renderVerdict();renderPlan();renderChart();renderLearn();renderJournal();renderFav();renderCalc()}
function renderHead(){const K=S.K;if(!K)return;const n=K.c.length-1,c=K.raw[n],p=K.raw[n-1];$('nm').textContent=`${S.code} ${S.name}`;$('favBtn').hidden=false;const on=FAV.some(f=>f.code===S.code);$('favBtn').textContent=on?'★':'☆';$('favBtn').setAttribute('aria-label',on?'從我的最愛移除':'加入我的最愛');
 $('last').textContent=fmt(c);const ch=c-p;$('chg').textContent=`${ch>=0?'▲':'▼'} ${fmt(Math.abs(ch))} (${pct1(c/p-1)})`;$('chg').className=ch>0?'up':ch<0?'dn':'';$('last').className='big '+(ch>0?'up':ch<0?'dn':'');
 const lastD=K.t[n];let t=`資料到 ${ymd(lastD)} 收盤 · ${S.src} · ${S.adj}`;const now=new Date(),tw=new Date(now.getTime()+(now.getTimezoneOffset()+480)*6e4);const wd=tw.getDay(),hm=tw.getHours()*60+tw.getMinutes();if(wd>=1&&wd<=5&&hm>=14*60+30&&ymd(lastD)!==ymd(tw))t+=' · 今天的收盤資料可能還沒更新（通常傍晚），晚一點按「更新」。';if(S.stale)t+=` · 這次更新失敗（${S.stale}），用上次存的資料。`;$('src').textContent=t}
function verdictTxt(v){return v.kind==='buy'?`買進訊號 (${pct(v.wr)} ${v.star?'★':'☆'})`:v.kind==='wait'?'觀望（休息）':'無法判斷'}
function renderVerdict(){const box=$('verdict');box.textContent='';box.className='verdict';const K=S.K,A=S.A;if(!K)return;const v=E.verdict(K,A,S.L);S.v=v;
 if(v.kind==='buy'){box.classList.add('buy');const t=el('div','vt');t.append(`買進訊號 (${pct(v.wr)} `);const st=el('span',v.star?'s1':'',v.star?'★':'☆');t.append(st,')');box.append(t);const b=v.best;
  box.append(el('p','note',`符合條件：${E.ruleName(b.rule)}`),el('p','note',`過去 ${b.all.n} 次：勝率 ${pct(b.all.wr)}、平均每次 ${sgR(b.all.ev)}；最近期間另外測試 ${b.test.n} 次 ${sgR(b.test.ev)}。出場：停損 ${b.ex.sk} 倍 ATR、目標 ${b.ex.rr}R${b.ex.half?'、1R 先賣一半':''}、最多抱 ${E.MAXHOLD} 天。`));
  if(v.hits.length>1)box.append(el('p','note',`今天同時符合 ${v.hits.length} 個通過的條件。`));
  const ul=el('ul','chk');for(const[t2,ok]of v.checks){const li=el('li','',t2);li.dataset.m=ok?'✓':'✗';ul.append(li)}box.append(el('p','note',v.star?'★ 條件全部通過：':'☆ 有一項沒過：'),ul)}
 else{box.append(el('div','vt',verdictTxt(v)),el('p','note',v.why||''));if(S.L&&S.L.ok&&S.L.passed.length){box.append(el('p','note',`這檔有 ${S.L.passed.length} 個通過的條件，出現時才給買進訊號。`))}}
 const o=E.upOdds(K,A);const od=$('odds');od.textContent='';if(o){od.append('上漲機率 ',el('b','up',pct(o.up)),' · 下跌機率 ',el('b','dn',pct(1-o.up)));od.append(el('div','note',`類似情況過去 ${o.n} 次，之後 10 天內先漲 1 個 ATR（約 ${fmt(A.atr[K.c.length-1])} 元）還是先跌 1 個 ATR。${Math.abs(o.up-0.5)<0.05?'差不多一半一半，參考價值低。':''}`))}
 renderPre()}
function renderPre(){const box=$('pre');box.textContent='';const v=S.v;if(!v||!S.K)return;const co=coach(),today=JOUR.filter(j=>j.code===S.code&&j.date===S.K.t[S.K.t.length-1]).length;
 const items=[[ 'App 判斷是「買進訊號」',v.kind==='buy'],['是 ★（不是 ☆）',v.kind==='buy'&&v.star],['這檔今天還沒記過模擬交易',today===0],['模擬日誌沒有連續 3 次虧損',!co.rest]];const go=items.every(x=>x[1]);
 const d=el('div','pre '+(go?'go':'stop'));d.append(el('b','',go?'進場前確認：全部通過':'先不要買'));const ul=el('ul','chk');for(const[t,ok]of items){const li=el('li','',t);li.dataset.m=ok?'✓':'✗';ul.append(li)}d.append(ul);if(co.f<1)d.append(el('p','note',`模擬日誌最近不順（${co.why}），建議張數已自動減到 ${Math.round(co.f*100)}%。`));box.append(d)}
function copyBtn(v){const b=el('button','cp','複製');b.type='button';b.onclick=()=>{copy(String(v))};return b}
async function copy(t){try{await navigator.clipboard.writeText(t);toast('已複製 '+t)}catch(e){const ta=el('textarea');ta.value=t;document.body.append(ta);ta.select();try{document.execCommand('copy');toast('已複製 '+t)}catch(e2){toast('無法複製')}ta.remove()}}
function cell(lbl,val,cls,copyv){const d=el('div');d.append(el('span','',lbl));const b=el('b',cls||'',val);d.append(b);if(copyv!=null)d.append(copyBtn(copyv));return d}
function renderPlan(){const box=$('plan');box.textContent='';const K=S.K,A=S.A;if(!K)return;const v=S.v||{};const x=v.kind==='buy'?v.best:(S.L&&S.L.ok&&S.L.passed[0])||null;const P=E.plan(K,A,null,x,planCfg(S.code));if(!P)return;S.plan=P;
 if(v.kind!=='buy')box.append(el('p','err',x?'今天沒有買進訊號。下面是「如果條件出現」時的參考數字，不是建議買。':'沒有通過測試的條件。下面只是用 2 倍 ATR 停損、2R 目標算的參考，不是建議買。'));
 const g=el('div','nums');const etf=E.isEtf(S.code);
 g.append(cell('明天限價買進',fmt(P.entry),'',P.entry),cell(`停損（${pct1(P.stopPct)}）`,fmt(P.stop),'dn',P.stop));
 if(P.ex.half)g.append(cell('停利 1（1R，先賣一半）',fmt(P.tp1),'up',P.tp1));
 g.append(cell(`停利${P.ex.half?' 2（剩下的）':''}（${pct1(P.tp2Pct)}）`,fmt(P.tp2),'up',P.tp2));
 g.append(cell('建議股數',P.shares?`${fmt(P.shares)} 股`:'0 股','',P.shares),cell('= 張 + 零股',`${P.lots} 張 + ${P.shares%1000} 股`),cell('投入金額',fmt(P.amount)+' 元'),cell('停損時最多虧（含成本）',fmt(P.loss)+' 元','dn'),cell('到目標時賺（含成本）',fmt(P.gain)+' 元','up'),cell('買進手續費',fmt(P.buyCost.fee)+' 元'),cell(`賣出手續費＋證交稅（${etf?'0.1%':'0.3%'}）`,`${fmt(P.tpCost.fee)} + ${fmt(P.tpCost.tax)} 元`),cell('損益兩平價',fmt(P.be)),cell('明天漲停 / 跌停',`${fmt(P.lim.up)} / ${fmt(P.lim.down)}`));
 box.append(g);
 const all=`${S.code} ${S.name} 限價 ${P.entry} / 停損 ${P.stop}${P.ex.half?` / 停利1 ${P.tp1}`:''} / 停利 ${P.tp2} / ${P.shares} 股`;const r=el('div','row');const cb=el('button','btn ghost sm','全部複製');cb.onclick=()=>copy(all);r.append(cb);
 const jb=el('button','btn acc sm','加入模擬交易');jb.onclick=()=>addTrade(P,v);r.append(jb);box.append(r);
 const notes=[];if(P.shares===0)notes.push(`本金 ${fmt(num('cap'))} 元、風險 ${num('riskp')}% 買不到 1 股，請調整設定。`);if(P.cashCap)notes.push('本金不夠，張數被本金限制住了（實際虧損會比設定的少）。');if(P.lots===0&&P.shares>0)notes.push('不到 1 張，要用零股下單（盤中零股 9:00~13:30 每 5 秒撮合一次）。');
 const w=E.worst(x,(num('riskp')||1));if(w)notes.push(`最壞情況：可能連續停損 ${w.streak} 次，本金約少 ${pct(w.lossPct)}。`);notes.push('開盤跳空跌破停損、或跌停賣不掉時，虧損會比上面多。限價單沒成交就不要追高。');notes.push(`沒有下單功能，請在券商 App 自己下單。最多抱 ${E.MAXHOLD} 個交易日，到期還沒碰到就收盤賣。`);
 for(const t of notes)box.append(el('p','note',t))}

// ---------- 圖 ----------
function renderChart(){const box=$('chartBox');box.textContent='';const K=S.K,A=S.A;if(!K)return;const n=Math.min(100,K.c.length),s=K.c.length-n,W=Math.max(320,box.clientWidth||360),H=260,VH=40,pad=44;
 let lo=Infinity,hi=-Infinity;for(let i=s;i<K.c.length;i++){lo=Math.min(lo,K.l[i]);hi=Math.max(hi,K.h[i])}const P=S.plan;if(P&&S.v&&S.v.kind==='buy'){lo=Math.min(lo,P.stop);hi=Math.max(hi,P.tp2)}const sp=(hi-lo)||1;lo-=sp*0.04;hi+=sp*0.04;
 const X=i=>pad/4+(i-s+0.5)*(W-pad)/n,Y=p=>8+(hi-p)/(hi-lo)*(H-VH-16),cw=Math.max(1,(W-pad)/n*0.6);let vmax=0;for(let i=s;i<K.c.length;i++)vmax=Math.max(vmax,K.v[i]);
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('width','100%');svg.setAttribute('role','img');svg.setAttribute('aria-label','最近 100 天 K 線、20 日與 60 日均線');
 const mk=(t,a)=>{const e=document.createElementNS(ns,t);for(const k in a)e.setAttribute(k,a[k]);svg.append(e);return e};
 for(let g=0;g<=4;g++){const p=lo+(hi-lo)*g/4,y=Y(p);mk('line',{x1:0,x2:W-pad+pad/4,y1:y,y2:y,stroke:'var(--hair)'});const t=mk('text',{x:W-pad+pad/4+2,y:y+4});t.textContent=fmt(p,p<100?1:0)}
 for(let i=s;i<K.c.length;i++){const up=K.c[i]>=K.o[i],col=up?'var(--up)':'var(--dn)';mk('line',{x1:X(i),x2:X(i),y1:Y(K.h[i]),y2:Y(K.l[i]),stroke:col});mk('rect',{x:X(i)-cw/2,y:Y(Math.max(K.o[i],K.c[i])),width:cw,height:Math.max(1,Math.abs(Y(K.o[i])-Y(K.c[i]))),fill:col});const vh=vmax?K.v[i]/vmax*(VH-6):0;mk('rect',{x:X(i)-cw/2,y:H-vh,width:cw,height:vh,fill:col,opacity:.35})}
 for(const[arr,col]of[[A.ma20,'var(--ma20)'],[A.ma60,'var(--ma60)']]){let d='';for(let i=s;i<K.c.length;i++)if(arr[i]!=null)d+=(d?'L':'M')+X(i).toFixed(1)+' '+Y(arr[i]).toFixed(1);mk('path',{d,fill:'none',stroke:col,'stroke-width':1.5})}
 if(P&&S.v&&S.v.kind==='buy'){for(const[p,col,t]of[[P.entry,'var(--ink)','買'],[P.stop,'var(--dn)','損'],[P.tp2,'var(--up)','利']]){mk('line',{x1:0,x2:W-pad+pad/4,y1:Y(p),y2:Y(p),stroke:col,'stroke-dasharray':'4 3'});const tt=mk('text',{x:2,y:Y(p)-3});tt.textContent=t+' '+fmt(p)}}
 box.append(svg,el('p','note','紅 K 漲、綠 K 跌。黃線 20 日均線、紫線 60 日均線。'))}

// ---------- 學習結果 ----------
function renderLearn(){const box=$('learnBox');box.textContent='';const L=S.L;if(!S.K)return box.append(el('p','note','載入股票後會自動學習。'));if(!L||!L.ok){box.append(el('p','note',L&&L.why==='short'?`資料只有 ${L.N} 天，至少要 600 天才能學習。`:'還沒有學習結果。'));return}
 box.append(el('p','note',`${S.code} 用 ${ymd(L.from)}~${ymd(L.to)} 的 ${L.N} 天資料，在 ${ymd(L.at)} 學習（${L.rulesN} 個條件 × ${E.EXITS.length} 種出場，花了 ${(L.ms/1000).toFixed(1)} 秒）。前段挑出 ${L.candN} 個候選，最好的 ${L.topN} 個拿去最近期間（${ymd(L.split)} 之後）測試。`));
 box.append(el('p',L.passed.length?'':'err',L.passed.length?`通過的條件：${L.passed.length} 個（判斷只用這些）`:'沒有通過的條件 → 這檔一律「觀望」。'));
 const mk=(arr,ok)=>{const t=el('table'),hd=el('tr');for(const h of['條件','出場','全部','最近測試'])hd.append(el('th','',h));t.append(hd);for(const x of arr){const tr=el('tr'),now=S.A&&E.ruleMatch(x.rule,S.K,S.A,S.K.c.length-1);tr.append(el('td','',(now?'👉 今天符合：':'')+E.ruleName(x.rule)),el('td','',`停損 ${x.ex.sk}ATR · ${x.ex.rr}R${x.ex.half?' · 半賣':''}`),el('td','',`${x.all.n} 次 · ${pct(x.all.wr)} · ${sgR(x.all.ev)}`),el('td',ok?'':'dn',`${x.test.n} 次 · ${sgR(x.test.ev)}`));t.append(tr)}return t};
 if(L.passed.length)box.append(mk(L.passed,true));if(L.failed.length){const d=el('details');d.append(el('summary','',`沒通過最近測試的 ${L.failed.length} 個（不使用）`),mk(L.failed,false));box.append(d)}
 const cc=L.costCfg||{},now=costCfg(S.code);if(cc.disc!==now.disc||cc.slip!==now.slip)box.append(el('p','err','學習時的手續費折扣或滑價和現在設定不同，建議按「重新學習這檔」。'))}

// ---------- 我的最愛 ----------
function toggleFav(){if(!S.code)return;const i=FAV.findIndex(f=>f.code===S.code);if(i>=0){FAV.splice(i,1);toast('已從我的最愛移除')}else{FAV.push({code:S.code,name:S.name});updFavV(S.code);toast('已加入我的最愛')}saveFav();renderHead();renderFav()}
function updFavV(code){if(!FAV.some(f=>f.code===code)||!S.K||S.code!==code)return;const v=S.v||E.verdict(S.K,S.A,S.L);FAVV[code]={kind:v.kind,star:!!v.star,wr:v.wr||null,date:S.K.t[S.K.t.length-1],px:S.K.raw[S.K.raw.length-1],chg:S.K.raw[S.K.raw.length-1]/S.K.raw[S.K.raw.length-2]-1,at:Date.now()};saveFav();renderFav()}
function renderFav(){const box=$('favList');box.textContent='';if(!FAV.length){box.append(el('p','note','還沒有我的最愛。'));return}
 const sorted=FAV.slice().sort((a,b)=>{const va=FAVV[a.code],vb=FAVV[b.code];const sc=v=>!v?0:v.kind==='buy'?(v.star?3:2):1;return sc(vb)-sc(va)});
 for(const f of sorted){const v=FAVV[f.code];const r=el('div','fav');const a=el('div');a.append(el('div','t',`${f.code} ${f.name||''}`));a.append(el('div','note',v?`${fmt(v.px)} (${pct1(v.chg)}) · ${ymd(v.date)}`:'還沒檢查'));
  const tg=el('span','tag '+(v&&v.kind==='buy'?'buy':'wait'),v?verdictTxt(v):'-');const o=el('button','btn ghost sm','打開');o.onclick=()=>{$('q').value=f.code;openStock(f.code).then(()=>location.hash='#sec-verdict')};r.append(a,tg,o);box.append(r)}}
let favStop=false;async function favScan(){if(S.busy)return;favStop=false;$('favScan').disabled=true;$('favStop').hidden=false;let i=0,fail=0,limit=false;const keep=S.code;
 for(const f of FAV){if(favStop)break;i++;$('favMsg').textContent=`${i}/${FAV.length} ${f.code} ${f.name||''}…`;try{const c=await getCandles(f.code,false,t=>$('favMsg').textContent=`${i}/${FAV.length} ${t}`);const K=buildK(c),A=E.analyze(K);let L=LEARN[f.code];if(learnStale(f.code))L=await doLearn(f.code,K,A,t=>$('favMsg').textContent=`${i}/${FAV.length} ${f.code} ${t}`);const v=E.verdict(K,A,L);
   FAVV[f.code]={kind:v.kind,star:!!v.star,wr:v.wr||null,date:K.t[K.t.length-1],px:K.raw[K.raw.length-1],chg:K.raw[K.raw.length-1]/K.raw[K.raw.length-2]-1,at:Date.now()};judgeJournal(f.code,K);saveFav();renderFav()}catch(e){fail++;if(e.limit){limit=true;break}}await sleep(300)}
 const buys=FAV.filter(f=>FAVV[f.code]&&FAVV[f.code].kind==='buy');$('favMsg').textContent=limit?'FinMind 這小時的查詢次數用完了，請晚一點再按。':`檢查完 ${i} 檔${fail?`（${fail} 檔失敗）`:''}。買進訊號 ${buys.length} 檔${buys.length?'：'+buys.map(f=>f.code+' '+(f.name||'')+(FAVV[f.code].star?' ★':' ☆')).join('、'):''}。`;
 $('favScan').disabled=false;$('favStop').hidden=true;renderJournal();if(keep&&S.code===keep)renderPre()}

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
 const st={wait:'等成交',open:'持有中',nofill:'沒成交',done:''};for(const j of JOUR.slice(0,60)){const tr=el('tr');tr.append(el('td','',ymd(j.date)),el('td','',`${j.code} ${j.name||''} ${j.sig||''}`),el('td','',`買 ${fmt(j.entry)} 損 ${fmt(j.stop)} 利 ${fmt(j.tp2)} · ${fmt(j.shares)} 股`));
  const res=j.state==='done'?`${sgR(j.R)}（${{stop:'停損',be:'保本出場',tgt:'到目標',time:'到期賣'}[j.out]||''}）`:(st[j.state]||'');tr.append(el('td',j.state==='done'?(j.R>0?'up':'dn'):'',res));const x=el('button','cp','刪除');x.onclick=()=>{if(confirm('刪除這筆模擬交易？')){JOUR=JOUR.filter(q=>q.id!==j.id);saveJour();renderJournal()}};const td=el('td');td.append(x);tr.append(td);t.append(tr)}lst.append(t)}
async function jUpdate(){const codes=[...new Set(JOUR.filter(j=>j.state!=='done'&&j.state!=='nofill').map(j=>j.code))];if(!codes.length){toast('沒有要更新的');return}let n=0;for(const c of codes){try{const d=await getCandles(c,false);judgeJournal(c,buildK(d));n++}catch(e){if(e.limit)break}}renderJournal();toast(`更新了 ${n} 檔`)}

// ---------- 試算 ----------
function renderCalc(){const box=$('calcOut');box.textContent='';const e=num('cEntry'),s=num('cStop'),t=num('cTp');if(!(e>0&&s>0)){box.append(el('p','note','填買進價和停損價就會算出股數。'));return}if(s>=e){box.append(el('p','err','停損價要低於買進價（只算買進）。'));return}
 const code=S.code||'',cfg=planCfg(code),r=E.costRates(cfg);const per=e*(1+r.buy)-s*(1-r.sell);let sh=Math.floor((cfg.cap*cfg.riskp/100)/per);const mx=Math.floor(cfg.cap/(e*(1+r.buy)));if(sh>mx)sh=mx;
 const bc=E.tradeCost(e,sh,'buy',cfg),sc=E.tradeCost(s,sh,'sell',cfg),tc=t>0?E.tradeCost(t,sh,'sell',cfg):null;const loss=sh?Math.round(e*sh+bc.total-(s*sh-sc.total)):0,gain=tc&&sh?Math.round(t*sh-tc.total-(e*sh+bc.total)):null;
 const g=el('div','nums');g.append(cell('股數',`${fmt(sh)} 股（${Math.floor(sh/1000)} 張 + ${sh%1000} 股）`,'',sh),cell('投入',fmt(Math.round(e*sh))+' 元'),cell('停損虧（含成本）',fmt(loss)+' 元','dn'));if(gain!=null)g.append(cell('到目標賺（含成本）',fmt(gain)+' 元','up'),cell('報酬風險比',loss>0?(gain/loss).toFixed(2)+' : 1':'-'));g.append(cell('手續費（買）',fmt(bc.fee)+' 元'));box.append(g);
 if(S.code){const lim=E.limits(S.K.raw[S.K.raw.length-1],E.isEtf(S.code));box.append(el('p','note',`${S.code} 明天漲停 ${fmt(lim.up)}、跌停 ${fmt(lim.down)}。價格要符合升降單位（現在 ${E.tick(e,E.isEtf(S.code))} 元一檔）。`))}}

// ---------- 資料來源檢查、貼上 ----------
async function probe(){const out=$('probeOut');out.textContent='檢查中…';const res=[];const t0=Date.now();
 try{const d=await fm({dataset:'TaiwanStockPrice',data_id:'2330',start_date:iso(Date.now()-10*864e5)});res.push(`FinMind 日 K：可以（${d.length} 筆，${Date.now()-t0}ms）`)}catch(e){res.push('FinMind 日 K：不行（'+e.message+'）')}
 try{const d=await fm({dataset:'TaiwanStockDividendResult',data_id:'2330',start_date:'2024-01-01'});res.push(`FinMind 股利：可以（${d.length} 筆）`)}catch(e){res.push('FinMind 股利：不行（'+e.message+'）')}
 try{const c=await yahoo('2330');res.push(`Yahoo：可以（${c.rows.length} 筆）`)}catch(e){res.push('Yahoo：不行（'+(e.message||e)+'）')}
 out.textContent=res.join('\n');out.style.whiteSpace='pre-line'}
async function pasteGo(){const txt=$('paste').value;const rows=[];for(const ln of txt.split(/\r?\n/)){const p=ln.split(/[,\t;]/).map(x=>x.trim());if(p.length<5)continue;const d=p[0].replace(/\//g,'-');if(!/^\d{4}-\d{1,2}-\d{1,2}$/.test(d))continue;const[o,h,l,c]=p.slice(1,5).map(Number);if(!(o>0&&h>0&&l>0&&c>0))continue;const dd=d.split('-').map((x,i)=>i?x.padStart(2,'0'):x).join('-');rows.push([dd,o,h,l,c,+p[5]||0])}
 rows.sort((a,b)=>a[0].localeCompare(b[0]));if(rows.length<60){toast('讀到的行數太少（'+rows.length+'）');return}const code=(findStock($('q').value)||{id:'PASTE'}).id;await IDB.set('k_'+code,{code,rows,div:[],divOk:false,at:Date.now(),src:'貼上'});LEARN[code]=null;delete LEARN[code];await openStock(code,false);toast(`用貼上的 ${rows.length} 天資料`)}

// ---------- 事件 ----------
$('go').onclick=()=>openStock($('q').value);
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('q').blur();openStock($('q').value)}});
$('q').addEventListener('change',()=>{const s=findStock($('q').value);if(s&&LIST.some(x=>x.id===s.id)&&$('q').value.startsWith(s.id+' '))openStock(s.id)});
$('reload').onclick=()=>S.code?openStock(S.code,true):openStock($('q').value,true);
$('favBtn').onclick=toggleFav;$('favScan').onclick=favScan;$('favStop').onclick=()=>{favStop=true};
$('relearn').onclick=async()=>{if(!S.K||S.busy)return;S.busy=true;try{S.L=await doLearn(S.code,S.K,S.A,t=>$('prog').textContent=t);$('prog').textContent='';renderAll();updFavV(S.code);toast('學習完成')}finally{S.busy=false}};
$('jUpdate').onclick=jUpdate;$('probe').onclick=probe;$('pasteGo').onclick=pasteGo;
for(const id of['cEntry','cStop','cTp'])$(id).addEventListener('input',renderCalc);
addEventListener('resize',()=>{clearTimeout(renderChart.t);renderChart.t=setTimeout(()=>{if(S.K)renderChart()},200)});
renderFav();renderJournal();renderCalc();
loadList().then(()=>{const last=LS.get('last',null);if(last)openStock(last)});
