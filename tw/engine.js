/* 台股買進計算機 — 計算核心（頁面與測試共用）。只做買進（做多）。沒有下單功能。 */
"use strict";
(function(G){
const ENGINE_V = 4; // 策略或規則改變時加一 → 手機會自動重新學習

// ---------- 小工具 ----------
const sma=(a,n)=>{const r=new Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)r[i]=s/n}return r};
const ema=(a,n)=>{const r=new Array(a.length).fill(null),k=2/(n+1);let e=null;for(let i=0;i<a.length;i++){if(e==null){if(i===n-1){let s=0;for(let j=0;j<n;j++)s+=a[j];e=s/n;r[i]=e}}else{e=a[i]*k+e*(1-k);r[i]=e}}return r};
function rsi(c,n){const r=new Array(c.length).fill(null);let g=0,l=0;for(let i=1;i<c.length;i++){const d=c[i]-c[i-1],up=d>0?d:0,dn=d<0?-d:0;if(i<=n){g+=up;l+=dn;if(i===n){g/=n;l/=n;r[i]=l===0?100:100-100/(1+g/l)}}else{g=(g*(n-1)+up)/n;l=(l*(n-1)+dn)/n;r[i]=l===0?100:100-100/(1+g/l)}}return r}
function atr(h,l,c,n){const r=new Array(c.length).fill(null);let a=null;for(let i=1;i<c.length;i++){const tr=Math.max(h[i]-l[i],Math.abs(h[i]-c[i-1]),Math.abs(l[i]-c[i-1]));if(i<n){a=(a||0)+tr;if(i===n-1){a/=n-1;r[i]=a}}else{a=(a*(n-1)+tr)/n;r[i]=a}}return r}
function hhv(a,n){const r=new Array(a.length).fill(null);for(let i=n;i<a.length;i++){let m=-Infinity;for(let j=i-n;j<i;j++)if(a[j]>m)m=a[j];r[i]=m}return r} // 前 n 天（不含今天）
function llv(a,n){const r=new Array(a.length).fill(null);for(let i=n;i<a.length;i++){let m=Infinity;for(let j=i-n;j<i;j++)if(a[j]<m)m=a[j];r[i]=m}return r}
function adx(h,l,c,n){const N=c.length,r=new Array(N).fill(null);let tr=0,pd=0,md=0,ad=null,cnt=0,dxs=[];for(let i=1;i<N;i++){const up=h[i]-h[i-1],dn=l[i-1]-l[i],p=up>dn&&up>0?up:0,m=dn>up&&dn>0?dn:0,t=Math.max(h[i]-l[i],Math.abs(h[i]-c[i-1]),Math.abs(l[i]-c[i-1]));if(i<=n){tr+=t;pd+=p;md+=m}else{tr=tr-tr/n+t;pd=pd-pd/n+p;md=md-md/n+m}if(i>=n&&tr>0){const pdi=100*pd/tr,mdi=100*md/tr,dx=pdi+mdi>0?100*Math.abs(pdi-mdi)/(pdi+mdi):0;if(ad==null){dxs.push(dx);if(dxs.length===n){ad=dxs.reduce((a,b)=>a+b,0)/n;r[i]=ad}}else{ad=(ad*(n-1)+dx)/n;r[i]=ad}}}return r}

// KD（隨機指標 9,3,3，台灣常用算法）
function kdi(h,l,c,n){const N=c.length,Kk=new Array(N).fill(null),Dd=new Array(N).fill(null);let k=50,d=50;for(let i=n-1;i<N;i++){let hh=-Infinity,ll=Infinity;for(let j=i-n+1;j<=i;j++){if(h[j]>hh)hh=h[j];if(l[j]<ll)ll=l[j]}const rsv=hh>ll?100*(c[i]-ll)/(hh-ll):50;k=k*2/3+rsv/3;d=d*2/3+k/3;Kk[i]=k;Dd[i]=d}return{K:Kk,D:Dd}}
// OBV（能量潮）
function obvi(c,v){const r=new Array(c.length).fill(0);for(let i=1;i<c.length;i++)r[i]=r[i-1]+(c[i]>c[i-1]?v[i]:c[i]<c[i-1]?-v[i]:0);return r}

// ---------- 台股規則 ----------
const isEtf=code=>/^00/.test(String(code||''));
function tick(px,etf){if(etf)return px<50?0.01:0.05;return px<10?0.01:px<50?0.05:px<100?0.1:px<500?0.5:px<1000?1:5}
const rnd=(x,d)=>Math.round(x*Math.pow(10,d))/Math.pow(10,d);
function roundTick(px,etf,mode){const t=tick(px,etf);const q=px/t;let v=(mode==='up'?Math.ceil(q-1e-9):mode==='down'?Math.floor(q+1e-9):Math.round(q))*t;// 跨級距時重新對齊
 const t2=tick(v,etf);if(t2!==t){const q2=v/t2;v=(mode==='up'?Math.ceil(q2-1e-9):mode==='down'?Math.floor(q2+1e-9):Math.round(q2))*t2}return rnd(v,2)}
function limits(prevClose,etf){return{up:roundTick(prevClose*1.1,etf,'down'),down:roundTick(prevClose*0.9,etf,'up')}}
// 成本：cfg = {disc 手續費折扣(1=不打折), minFee 最低手續費, slip 滑價(小數), etf}
function costRates(cfg){const fee=0.001425*(cfg.disc==null?1:cfg.disc),tax=cfg.etf?0.001:0.003,slip=cfg.slip==null?0.001:cfg.slip;return{fee,tax,slip,buy:fee+slip,sell:fee+tax+slip}}
function tradeCost(px,shares,side,cfg){const r=costRates(cfg),amt=px*shares,fee=Math.max(cfg.minFee==null?20:cfg.minFee,Math.floor(amt*r.fee));const f=shares>0?fee:0;return side==='buy'?{fee:f,tax:0,total:f}:{fee:f,tax:Math.floor(amt*r.tax),total:f+Math.floor(amt*r.tax)}}

// ---------- 指標 ----------
function analyze(K){const {o,h,l,c,v}=K,N=c.length;
 const A={N,ma5:sma(c,5),ma10:sma(c,10),ma20:sma(c,20),ma60:sma(c,60),ma120:sma(c,120),ma150:sma(c,150),ma240:sma(c,240),rsi14:rsi(c,14),rsi2:rsi(c,2),atr:atr(h,l,c,14),hh20:hhv(h,20),hh55:hhv(h,55),hh250:hhv(h,250),ll20:llv(l,20),vma20:sma(v,20),adx:adx(h,l,c,14)};
 const e12=ema(c,12),e26=ema(c,26),mac=c.map((x,i)=>e12[i]!=null&&e26[i]!=null?e12[i]-e26[i]:null);const macv=mac.map(x=>x==null?0:x),sig=ema(macv.slice(),9);A.macdH=mac.map((x,i)=>x==null||i<34?null:x-sig[i]);
 const sd=new Array(N).fill(null);for(let i=19;i<N;i++){const m=A.ma20[i];let s=0;for(let j=i-19;j<=i;j++)s+=(c[j]-m)*(c[j]-m);sd[i]=Math.sqrt(s/20)}A.bbU=c.map((x,i)=>sd[i]==null?null:A.ma20[i]+2*sd[i]);A.bbL=c.map((x,i)=>sd[i]==null?null:A.ma20[i]-2*sd[i]);A.bbw=c.map((x,i)=>sd[i]==null||!A.ma20[i]?null:4*sd[i]/A.ma20[i]);
 // 市場狀態：60 天漲跌 >+8% 上漲，<-8% 下跌，其他盤整
 const kd=kdi(h,l,c,9);A.kdK=kd.K;A.kdD=kd.D;A.obv=obvi(c,v);A.obvMa=sma(A.obv,20);A.obvHH=hhv(A.obv,20);
 // 三大法人（FinMind 才有；沒有資料的天是 null）
 A.fi=K.fi||null;A.it=K.it||null;
 // 大盤（加權指數）：沒有的天沿用前一天；在 60 日線之上＝大盤偏多
 A.mkUp=new Array(N).fill(null);if(K.mk){const m=[];let last=null;for(let i=0;i<N;i++){if(K.mk[i]!=null)last=K.mk[i];m.push(last)}let s=0,cnt=0;const q=[];for(let i=0;i<N;i++){const x=m[i];q.push(x);if(x!=null){s+=x;cnt++}if(q.length>60){const y=q.shift();if(y!=null){s-=y;cnt--}}if(x!=null&&cnt===60)A.mkUp[i]=x>s/60?1:0}}
 // 流動性：20 日平均成交金額（元，用未還原價格）
 const raw=K.raw||c,lm=K.liqMul||1;A.turn20=sma(v.map((x,i)=>x*raw[i]),20).map(x=>x==null?null:x*lm);
 A.reg=c.map((x,i)=>i<60?null:(x/c[i-60]-1>0.08?'U':x/c[i-60]-1<-0.08?'D':'S'));
 A.F=features(K,A);return A}

const FEATS=[
 ['up60','收盤在 60 日均線之上'],['up120','收盤在 120 日均線之上'],['ma20up','20 日均線往上（比 5 天前高）'],['stack','均線多頭排列（5>20>60）'],
 ['pull','回檔：跌破 20 日線但仍在 60 日線之上'],['near20','靠近 20 日均線（0.5 個 ATR 內）'],['rsiLow','RSI(14) 低於 40'],['rsiMid','RSI(14) 在 40~60'],['rsi2low','RSI(2) 低於 10（短線超跌）'],
 ['brk20','突破前 20 日最高價'],['brk55','突破前 55 日最高價'],['volUp','成交量大於 20 日均量 1.5 倍'],['volLow','成交量小於 20 日均量 0.8 倍'],['macdUp','MACD 柱狀體翻正或變長'],
 ['bbSqz','布林通道收窄（近 120 天最窄 20%）'],['bbLow','收盤跌破布林下軌'],['adx25','ADX 大於 25（有趨勢）'],['green','今天收紅 K'],['red','今天收黑 K'],['high52','接近 52 週高點（90% 以上）'],
 ['kdLow','KD 的 K 值低於 20（低檔）'],['kdGold','KD 低檔黃金交叉（K<40 上穿 D）'],['kdUp','KD 的 K 在 D 之上'],
 ['bullDiv','RSI 底背離（股價破底、RSI 沒破底）'],['obvUp','OBV 在 20 日均線之上且往上'],['obvAcc','OBV 創 20 日新高但股價沒有（有人默默買）'],
 ['fBuy3','外資連 3 天買超'],['itBuy3','投信連 3 天買超'],['instBoth','外資和投信今天同時買超'],['fBig','外資近 5 天買超超過成交量 10%'],['mktUp','大盤（加權指數）在 60 日線之上']];
const FNAME=Object.fromEntries(FEATS);
function features(K,A){const {o,h,l,c,v}=K,N=c.length,F={};for(const[f]of FEATS)F[f]=new Uint8Array(N);
 const bbwP=new Array(N).fill(null);for(let i=140;i<N;i++){const x=A.bbw[i];if(x==null)continue;let below=0,cnt=0;for(let j=i-119;j<=i;j++){if(A.bbw[j]!=null){cnt++;if(A.bbw[j]<x)below++}}bbwP[i]=cnt?below/cnt:null}
 for(let i=1;i<N;i++){const x=c[i],a=A.atr[i];
  F.up60[i]=A.ma60[i]!=null&&x>A.ma60[i];F.up120[i]=A.ma120[i]!=null&&x>A.ma120[i];F.ma20up[i]=i>=25&&A.ma20[i]!=null&&A.ma20[i-5]!=null&&A.ma20[i]>A.ma20[i-5];
  F.stack[i]=A.ma60[i]!=null&&A.ma5[i]>A.ma20[i]&&A.ma20[i]>A.ma60[i];F.pull[i]=A.ma60[i]!=null&&x<A.ma20[i]&&x>A.ma60[i];F.near20[i]=a!=null&&A.ma20[i]!=null&&Math.abs(x-A.ma20[i])<0.5*a;
  F.rsiLow[i]=A.rsi14[i]!=null&&A.rsi14[i]<40;F.rsiMid[i]=A.rsi14[i]!=null&&A.rsi14[i]>=40&&A.rsi14[i]<=60;F.rsi2low[i]=A.rsi2[i]!=null&&A.rsi2[i]<10;
  F.brk20[i]=A.hh20[i]!=null&&x>A.hh20[i];F.brk55[i]=A.hh55[i]!=null&&x>A.hh55[i];F.volUp[i]=A.vma20[i]>0&&v[i]>1.5*A.vma20[i];F.volLow[i]=A.vma20[i]>0&&v[i]<0.8*A.vma20[i];
  F.macdUp[i]=A.macdH[i]!=null&&A.macdH[i-1]!=null&&A.macdH[i]>0&&A.macdH[i]>A.macdH[i-1];F.bbSqz[i]=bbwP[i]!=null&&bbwP[i]<0.2;F.bbLow[i]=A.bbL[i]!=null&&x<A.bbL[i];
  if(A.kdK[i]!=null&&A.kdK[i-1]!=null){F.kdLow[i]=A.kdK[i]<20;F.kdUp[i]=A.kdK[i]>A.kdD[i];F.kdGold[i]=A.kdK[i]<40&&A.kdK[i]>A.kdD[i]&&A.kdK[i-1]<=A.kdD[i-1]}
  F.obvUp[i]=A.obvMa[i]!=null&&A.obv[i]>A.obvMa[i]&&A.obv[i]>A.obv[i-1];F.obvAcc[i]=A.obvHH[i]!=null&&A.hh20[i]!=null&&A.obv[i]>A.obvHH[i]&&h[i]<A.hh20[i];
  if(i>=30&&A.rsi14[i-30]!=null){let ja=i,jb=i-30;for(let j=i-4;j<=i;j++)if(c[j]<c[ja])ja=j;for(let j=i-30;j<=i-10;j++)if(c[j]<c[jb])jb=j;F.bullDiv[i]=c[ja]<c[jb]&&A.rsi14[ja]>A.rsi14[jb]+3&&x>c[i-1]}
  const fi=A.fi,it=A.it;if(fi&&i>=4&&fi[i]!=null&&fi[i-1]!=null&&fi[i-2]!=null){F.fBuy3[i]=fi[i]>0&&fi[i-1]>0&&fi[i-2]>0;let sf=0,sv=0,ok=1;for(let j=i-4;j<=i;j++){if(fi[j]==null){ok=0;break}sf+=fi[j];sv+=v[j]}F.fBig[i]=ok&&sv>0&&sf>0.1*sv}
  if(it&&i>=2&&it[i]!=null&&it[i-1]!=null&&it[i-2]!=null)F.itBuy3[i]=it[i]>0&&it[i-1]>0&&it[i-2]>0;
  if(fi&&it&&fi[i]!=null&&it[i]!=null)F.instBoth[i]=fi[i]>0&&it[i]>0;
  F.mktUp[i]=A.mkUp[i]===1;
  F.adx25[i]=A.adx[i]!=null&&A.adx[i]>25;F.green[i]=x>o[i];F.red[i]=x<o[i];F.high52[i]=A.hh250[i]!=null&&x>=0.9*A.hh250[i]}
 return F}

// 已知策略（固定條件）
const KNOWN=[
 {id:'k_trendPull',name:'趨勢回檔：60 日線之上、RSI(14)<45、今天收紅',fn:(K,A,i)=>A.ma60[i]!=null&&K.c[i]>A.ma60[i]&&A.ma60[i]>A.ma60[i-10]&&A.rsi14[i]<45&&K.c[i]>K.o[i]},
 {id:'k_rsi2',name:'RSI(2) 超跌反彈：240 日線之上、RSI(2)<5',fn:(K,A,i)=>A.ma240[i]!=null&&K.c[i]>A.ma240[i]&&A.rsi2[i]<5},
 {id:'k_donchian',name:'唐奇安突破：創 55 日新高且量增',fn:(K,A,i)=>A.hh55[i]!=null&&K.c[i]>A.hh55[i]&&A.vma20[i]>0&&K.v[i]>1.2*A.vma20[i]},
 {id:'k_squeeze',name:'布林收窄後突破上軌',fn:(K,A,i)=>A.F.bbSqz[i-1]&&A.bbU[i]!=null&&K.c[i]>A.bbU[i]},
 {id:'k_golden',name:'5 日線上穿 20 日線，且在 60 日線之上',fn:(K,A,i)=>A.ma60[i]!=null&&A.ma5[i]>A.ma20[i]&&A.ma5[i-1]<=A.ma20[i-1]&&K.c[i]>A.ma60[i]},
 {id:'k_high52',name:'52 週新高突破',fn:(K,A,i)=>A.hh250[i]!=null&&K.c[i]>A.hh250[i]},
 {id:'k_macd',name:'MACD 柱狀體翻正，且在 120 日線之上',fn:(K,A,i)=>A.ma120[i]!=null&&K.c[i]>A.ma120[i]&&A.macdH[i]>0&&A.macdH[i-1]<=0},
 {id:'k_kdGold',name:'KD 低檔黃金交叉（K<30 上穿 D），且在 120 日線之上',fn:(K,A,i)=>A.ma120[i]!=null&&K.c[i]>A.ma120[i]&&A.kdK[i]<30&&A.kdK[i]>A.kdD[i]&&A.kdK[i-1]<=A.kdD[i-1]},
 {id:'k_bullDiv',name:'RSI 底背離後收紅（股價破底、RSI 沒破底）',fn:(K,A,i)=>A.F.bullDiv[i]===1&&K.c[i]>K.o[i]},
 {id:'k_inst',name:'外資與投信都連 3 天買超，且在 60 日線之上',fn:(K,A,i)=>A.ma60[i]!=null&&K.c[i]>A.ma60[i]&&A.F.fBuy3[i]===1&&A.F.itBuy3[i]===1},
 {id:'k_bbRev',name:'跌破布林下軌後收回，且在 240 日線之上',fn:(K,A,i)=>A.ma240[i]!=null&&K.c[i]>A.ma240[i]&&A.bbL[i-1]!=null&&K.c[i-1]<A.bbL[i-1]&&K.c[i]>A.bbL[i]}];
// 組合用的條件（太多會過度擬合，只用一部分）
const COMBO_F=['up60','up120','ma20up','stack','pull','near20','rsiLow','rsiMid','rsi2low','brk20','volUp','volLow','macdUp','bbSqz','adx25','green','high52','bbLow','kdGold','kdLow','bullDiv','obvUp','fBuy3','itBuy3','instBoth','mktUp'];
// 出場方式：停損 k×ATR、目標 R 倍、是否 1R 先賣一半（之後停損移到成本）
const EXITS=[];for(const sk of[1.5,2,3])for(const rr of[1.5,2,3])for(const half of[0,1])EXITS.push({sk,rr,half});
const MAXHOLD=20;
// 買進：訊號出在收盤，隔天才買得到。掛「收盤＋0.3 個 ATR」的限價單：開盤更低就用開盤價成交，開高後回落到限價也成交，一直沒回來就不買
const ENTRY_K=0.3;

function ruleSig(rule,K,A){const N=K.c.length,s=new Uint8Array(N);const st=260;if(rule.known){const k=KNOWN.find(x=>x.id===rule.known);if(!k)return s;for(let i=st;i<N;i++){try{s[i]=k.fn(K,A,i)?1:0}catch(e){s[i]=0}}}else{for(let i=st;i<N;i++){let ok=1;for(const f of rule.cb){if(!A.F[f][i]){ok=0;break}}s[i]=ok}}return s}
const ruleMatch=(rule,K,A,i)=>{if(i<260)return false;if(rule.known){const k=KNOWN.find(x=>x.id===rule.known);try{return!!(k&&k.fn(K,A,i))}catch(e){return false}}return rule.cb.every(f=>A.F[f][i])};
const ruleName=rule=>rule.known?(KNOWN.find(x=>x.id===rule.known)||{name:rule.known}).name:rule.cb.map(f=>FNAME[f]).join('＋');

// 回測一個條件＋出場（訊號出現在收盤 → 隔天用限價買進）
function backtest(K,A,sig,ex,cost,from,to){const {o,h,l,c}=K,N=c.length,tr=[];const end=Math.min(to==null?N:to,N);
 for(let i=Math.max(from||0,1);i<end-1;i++){if(!sig[i])continue;const a=A.atr[i];if(!a)continue;
  const lim=c[i]+ENTRY_K*a;let e,intra=false;if(o[i+1]<=lim)e=o[i+1];else if(l[i+1]<=lim){e=lim;intra=true}else continue;
  if(e>=c[i]*1.095)continue;/* 接近漲停（幾乎買不到）就跳過 */const risk=ex.sk*a;let stop=e-risk;if(stop<=0)continue;const tgt=e+ex.rr*risk,t1=e+risk;
  let rem=1,got=0,j=i+1,out=null,half=false,exitJ=null;
  for(;j<Math.min(N,i+1+MAXHOLD);j++){const lockedDown=h[j]===l[j]&&c[j-1]&&l[j]<=c[j-1]*0.905;
   if(l[j]<=stop){if(lockedDown){/* 跌停鎖死賣不掉 → 隔天開盤 */if(j+1<N){got+=rem*o[j+1]*(1-cost.sell);rem=0;exitJ=j+1}else{got+=rem*c[j]*(1-cost.sell);rem=0;exitJ=j}}else{const px=Math.min(o[j]<stop?o[j]:stop,stop);got+=rem*px*(1-cost.sell);rem=0;exitJ=j}out='stop';break}
   if(intra&&j===i+1)continue;// 盤中才成交的那天，不知道高點在成交前還是後 → 保守不算停利
   if(ex.half&&!half&&h[j]>=t1){got+=0.5*t1*(1-cost.sell);rem=0.5;half=true;stop=Math.max(stop,e)}
   if(h[j]>=tgt){got+=rem*tgt*(1-cost.sell);rem=0;exitJ=j;out='tgt';break}}
  if(rem>0){if(j>=N)break;/* 資料結束時還沒出場的部位不算 */got+=rem*c[j-1]*(1-cost.sell);rem=0;exitJ=j-1;out='time'}
  const R=(got-e*(1+cost.buy))/risk;tr.push({i,j:exitJ,R,out,reg:A.reg[i]});i=exitJ;// 有部位時不重複進場
 }
 return tr}
function tstat(tr){const n=tr.length;if(n<3)return 0;let m=0;for(const t of tr)m+=t.R;m/=n;let v=0;for(const t of tr)v+=(t.R-m)*(t.R-m);v/=n-1;return v>0?m/Math.sqrt(v/n):0}
function stats(tr){const n=tr.length;if(!n)return{n:0,wr:0,ev:0,sum:0,pf:0,maxStreak:0,dd:0,t:0};let w=0,s=0,gp=0,gl=0,st=0,mx=0,eq=0,pk=0,dd=0;for(const t of tr){s+=t.R;if(t.R>0){w++;gp+=t.R;st=0}else{gl-=t.R;st++;if(st>mx)mx=st}eq+=t.R;if(eq>pk)pk=eq;if(pk-eq>dd)dd=pk-eq}return{n,wr:w/n,ev:s/n,sum:s,pf:gl>0?gp/gl:gp>0?99:0,maxStreak:mx,dd,t:tstat(tr)}}

// ---------- 學習（嚴格測試） ----------
// 1) 前 75% 資料挑候選：次數≥50、期望值≥+0.1R、訓練期 6 段中有交易（≥3 筆）的段落全部為正（最多容許 1 段）、上漲/下跌/盤整各狀態（≥5 筆）都為正
// 2) 最近 25% 資料另外測試：次數≥10 且期望值≥+0.1R 才「通過」
const CRIT={minN:50,minEv:0.1,segs:6,segMin:3,segFailMax:1,regMin:5,testFrac:0.25,testMinN:10,testMinEv:0.1,top:12,trainT:2.5,testT:1,poolTrainT:3,poolTestT:1.5,poolTestMinN:20};
function learn(K,opt){opt=opt||{};if(K.c.length<600)return{ok:false,why:'short',N:K.c.length};const r=learnPool([{K,A:opt.A}],opt);return r}
// 一起學：很多檔放在一起找條件（樣本多 → 比較不會是運氣）。用日期切訓練／測試，所有股票同一天切。
function learnPool(items,opt){opt=opt||{};const t0=Date.now();const cost=costRates(opt.cost||{});const onp=opt.onProgress||(()=>{});const st=260;
 const it=items.filter(x=>x.K&&x.K.c.length>=st+200).map(x=>({K:x.K,A:x.A||analyze(x.K),code:x.code,cr:x.cost?costRates(x.cost):cost}));
 const totN=it.reduce((s,x)=>s+x.K.c.length,0);if(!it.length||totN<600)return{ok:false,why:'short',N:totN};
 // 訓練用日期（每檔第 260 天以後）→ 第 75% 那天切開
 const ds=[];for(const x of it)for(let i=st;i<x.K.t.length;i++)ds.push(x.K.t[i]);ds.sort((a,b)=>a-b);
 const splitT=ds[Math.floor(ds.length*(1-CRIT.testFrac))];const trD=ds.filter(t=>t<splitT);const bnd=[];for(let g=0;g<=CRIT.segs;g++)bnd.push(g===CRIT.segs?splitT:trD[Math.floor(trD.length*g/CRIT.segs)]);
 for(const x of it){let k=x.K.t.findIndex(t=>t>=splitT);x.split=k<0?x.K.t.length:k}
 const multi=it.length>1,trT=multi?CRIT.poolTrainT:CRIT.trainT,teT=multi?CRIT.poolTestT:CRIT.testT,teN=multi?CRIT.poolTestMinN:CRIT.testMinN;
 const rules=[];for(const k of KNOWN)rules.push({known:k.id});
 const cf=COMBO_F;for(let a=0;a<cf.length;a++)for(let b=a+1;b<cf.length;b++){rules.push({cb:[cf[a],cf[b]]});for(let d=b+1;d<cf.length;d++)rules.push({cb:[cf[a],cf[b],cf[d]]})}
 const bt=(x,sig,ex,from,to)=>backtest(x.K,x.A,sig,ex,x.cr,from,to).map(t=>(t.t=x.K.t[t.i],t.code=x.code||x.K.code||'',t));const byT=(a,b)=>a.t-b.t;
 const cands=[];let tested=0;
 for(let ri=0;ri<rules.length;ri++){const r=rules[ri];const sigs=it.map(x=>ruleSig(r,x.K,x.A));let cnt=0;it.forEach((x,q)=>{const sg=sigs[q];for(let i=st;i<x.split;i++)cnt+=sg[i]});if(cnt<CRIT.minN*0.6){if(ri%50===0)onp(ri/rules.length);continue}
  for(const ex of EXITS){tested++;let tr=[];it.forEach((x,q)=>{tr=tr.concat(bt(x,sigs[q],ex,st,x.split))});if(tr.length<CRIT.minN)continue;tr.sort(byT);const s=stats(tr);if(s.ev<CRIT.minEv||s.t<trT)continue;
   let segFail=0,segUsed=0;for(let g=0;g<CRIT.segs;g++){const lo=bnd[g],hi=bnd[g+1];const y=tr.filter(t=>t.t>=lo&&t.t<hi);if(y.length<CRIT.segMin)continue;segUsed++;if(stats(y).ev<=0)segFail++}
   if(segUsed<4||segFail>CRIT.segFailMax)continue;
   let regOk=true,regs={};for(const g of['U','D','S']){const y=tr.filter(t=>t.reg===g);regs[g]=y.length?{n:y.length,ev:stats(y).ev}:{n:0,ev:null};if(y.length>=CRIT.regMin&&regs[g].ev<=0)regOk=false}
   if(!regOk)continue;cands.push({rule:r,ex,train:s,segFail,segUsed,regs})}
  if(ri%50===0)onp(ri/rules.length)}
 const best={};for(const x of cands){const key=x.rule.known||x.rule.cb.join('+');if(!best[key]||x.train.ev>best[key].train.ev)best[key]=x}
 const top=Object.values(best).sort((a,b)=>b.train.ev*Math.sqrt(b.train.n)-a.train.ev*Math.sqrt(a.train.n)).slice(0,CRIT.top);
 const passed=[],failed=[];for(const x of top){let tt=[],all=[];it.forEach(y=>{const sig=ruleSig(x.rule,y.K,y.A);tt=tt.concat(bt(y,sig,x.ex,y.split,y.K.c.length));all=all.concat(bt(y,sig,x.ex,st,y.K.c.length))});tt.sort(byT);all.sort(byT);
  const ts=stats(tt);x.test=ts;x.all=stats(all);if(multi){const bc={};for(const t of all){const q=bc[t.code]||(bc[t.code]={n:0,s:0});q.n++;q.s+=t.R}x.byCode={};for(const k in bc)x.byCode[k]={n:bc[k].n,ev:+(bc[k].s/bc[k].n).toFixed(3)}}x.recent=all.slice(-20).map(t=>+t.R.toFixed(2));x.lastR=all.length?all[all.length-1].R:null;
  if(ts.n>=teN&&ts.ev>=CRIT.testMinEv&&ts.t>=teT)passed.push(x);else failed.push(x)}
 passed.sort((a,b)=>b.all.ev-a.all.ev);
 const from=Math.min(...it.map(x=>x.K.t[0])),to=Math.max(...it.map(x=>x.K.t[x.K.t.length-1]));
 return{ok:true,v:ENGINE_V,N:totN,from,to,split:splitT,at:Date.now(),ms:Date.now()-t0,rulesN:rules.length,tested,candN:cands.length,topN:top.length,pool:it.length>1?it.map(x=>x.code||''):null,
  passed:passed.map(slim),failed:failed.map(slim),costCfg:opt.cost||{}}}
const slim=x=>({byCode:x.byCode,rule:x.rule,ex:x.ex,train:pick(x.train),test:pick(x.test),all:pick(x.all),regs:x.regs,segFail:x.segFail,segUsed:x.segUsed,recent:x.recent});
const pick=s=>({t:+(s.t||0).toFixed(2),n:s.n,wr:+s.wr.toFixed(4),ev:+s.ev.toFixed(4),pf:+(s.pf||0).toFixed(3),maxStreak:s.maxStreak,dd:+s.dd.toFixed(3)});


// ---------- 歷史模擬（用過去的圖假裝交易） ----------
// 做法：每隔 STEP 天，只用「那天以前」的資料重新學習，接下來 STEP 天照判斷買賣。不偷看未來。
const RP={start:1000,step:250};
function sliceK(K,n){const o={};for(const k of Object.keys(K)){o[k]=Array.isArray(K[k])?K[k].slice(0,n):K[k]}return o}
function replaySegs(K){const N=K.c.length,seg=[];for(let s=RP.start;s<N-1;s+=RP.step)seg.push([s,Math.min(N-1,s+RP.step)]);return seg}
// 法人（外資＋投信）最近 5 天合計買超？資料沒有 → null
function instBuy(K,i){const f=K.fi,t=K.it;if(!f&&!t)return null;let s=0,ok=false;for(let j=i-4;j<=i;j++){if(j<0)continue;const a=f&&f[j],b=t&&t[j];if(a!=null){s+=a;ok=true}if(b!=null){s+=b;ok=true}}return ok?s>0:null}
// 學一段，回傳這一段每天的判斷（只記有訊號的天）
function sigsFor(K,A,L,s,e){const sig=[];if(L&&L.ok)for(let i=s;i<e;i++){const v=verdict(K,A,L,i);if(v.kind==='buy')sig.push({i,t:K.t[i],star:v.star,hits:v.hits.length,ex:v.best.ex,name:ruleName(v.best.rule),wr:v.wr,inst:instBuy(K,i)})}return sig}
function replaySeg(K,A,seg,cost){const[s,e]=seg;const Ks=sliceK(K,s);const L=learn(Ks,{cost});return{seg,passed:L.ok?L.passed.length:0,sig:sigsFor(K,A,L,s,e)}}
// 一起學的模擬：每年用「那天以前」全部股票的資料一起學，再判斷之後一年
function poolDates(items){const firsts=items.filter(x=>x.K.c.length>RP.start).map(x=>x.K.t[RP.start]).sort((a,b)=>a-b);if(!firsts.length)return[];const d0=firsts[Math.floor((firsts.length-1)/2)];const end=Math.max(...items.map(x=>x.K.t[x.K.t.length-1]));const out=[];for(let d=d0;d<end;d+=365*864e5)out.push(d);return out}
// judge：要判斷的股票（不給就是 items）。資料太短的股票可以只被判斷、不參加學習
function replayPoolSeg(items,d,cost,judge){const d1=d+365*864e5;const sl=[];for(const x of items){const n=x.K.t.findIndex(t=>t>=d);if(n<0)continue;if(n<400)continue;sl.push({K:sliceK(x.K,n),code:x.code,cost:x.cost})}
 const L=sl.length?learnPool(sl,{cost}):{ok:false};const out={};for(const x of(judge||items)){const s=x.K.t.findIndex(t=>t>=d);if(s<0)continue;let e=x.K.t.findIndex(t=>t>=d1);if(e<0)e=x.K.c.length;out[x.code]=sigsFor(x.K,x.A,L,s,e)}
 return{d,passed:L.ok?L.passed.length:0,n:sl.length,sig:out}}
const MODES=['all','star','star2','inst'];
const modeOk=(x,mode)=>mode==='all'||(mode==='star'&&x.star)||(mode==='star2'&&x.star&&x.hits>=2)||(mode==='inst'&&x.star&&x.inst===true);
// 一筆交易（照 App 的買法），eq：當時的資金
function execTrade(K,A,x,eq,cfg){const {o,h,l,c}=K,N=c.length,cost=costRates(cfg);const i=x.i;if(i>=N-1)return null;const r0=(cfg.riskp||1)/100;
 const a=A.atr[i];if(!a)return null;const ex=x.ex;const lim=c[i]+ENTRY_K*a;let e,intra=false;if(o[i+1]<=lim)e=o[i+1];else if(l[i+1]<=lim){e=lim;intra=true}else return null;if(e>=c[i]*1.095)return null;
 const risk=ex.sk*a;let stop=e-risk;if(stop<=0)return null;const tgt=e+ex.rr*risk,t1=e+risk;
 const per=e*(1+cost.buy)-stop*(1-cost.sell);let sh=Math.floor(eq*r0/per);sh=Math.min(sh,Math.floor(eq/(e*(1+cost.buy))));if(sh<1)return null;
 let rem=sh,cash=-(e*sh+tradeCost(e,sh,'buy',cfg).total),j=i+1,out=null,half=false,exitJ=null;const sell=(px,q)=>{cash+=px*q-tradeCost(px,q,'sell',cfg).total;rem-=q};
 for(;j<Math.min(N,i+1+MAXHOLD);j++){const lockedDown=h[j]===l[j]&&l[j]<=c[j-1]*0.905;
  if(l[j]<=stop){if(lockedDown&&j+1<N){sell(o[j+1],rem);exitJ=j+1}else{sell(Math.min(o[j],stop),rem);exitJ=j}out=half?'be':'stop';break}
  if(intra&&j===i+1)continue;
  if(ex.half&&!half&&h[j]>=t1){const q=Math.floor(sh/2);if(q>0)sell(t1,q);half=true;stop=Math.max(stop,e)}
  if(h[j]>=tgt){sell(tgt,rem);exitJ=j;out='tgt';break}}
 if(rem>0){if(j>=N)return null;sell(c[j-1],rem);exitJ=j-1;out='time'}
 const pnl=cash;return{t:K.t[i+1],tx:K.t[exitJ],exitJ,e,x:out,R:pnl/(per*sh),pnl:Math.round(pnl),amt:e*sh,name:x.name,star:x.star}}
function finish(mode,tr,start,eq,dd){const st=stats(tr);const yrs={};for(const t of tr){const y=new Date(t.t+8*36e5).getUTCFullYear();(yrs[y]=yrs[y]||{n:0,w:0,R:0}).n++;if(t.R>0)yrs[y].w++;yrs[y].R+=t.R}
 return{mode,tr,n:st.n,wr:st.wr,ev:st.ev,sumR:st.sum,maxStreak:st.maxStreak,ret:eq/start-1,dd,end:Math.round(eq),yrs}}
// 照訊號買賣（一檔）
function simulate(K,A,sigs,mode,cfg){const tr=[];const start=cfg.cap||1e6;let eq=start,peak=eq,dd=0,busyTo=-1;
 for(const x of sigs){if(x.i<=busyTo||!modeOk(x,mode))continue;const r=execTrade(K,A,x,eq,cfg);if(!r)continue;eq+=r.pnl;if(eq>peak)peak=eq;if((peak-eq)/peak>dd)dd=(peak-eq)/peak;r.eq=Math.round(eq);tr.push(r);busyTo=r.exitJ}
 return finish(mode,tr,start,eq,dd)}
// 很多檔一起買賣：同時最多 maxPos 檔，每筆風險用「已實現」資金算
function simulatePort(items,sigBy,mode,cfg,maxPos){maxPos=maxPos||5;const start=cfg.cap||1e6;let real=start,peak=start,dd=0;const all=[];
 for(const x of items){for(const s of(sigBy[x.code]||[]))if(modeOk(s,mode))all.push({x,s})}all.sort((a,b)=>a.s.t-b.s.t);
 const open=[],busy={},tr=[];const settle=t=>{open.sort((a,b)=>a.tx-b.tx);while(open.length&&open[0].tx<t){const r=open.shift();real+=r.pnl;if(real>peak)peak=real;if((peak-real)/peak>dd)dd=(peak-real)/peak}};
 for(const {x,s} of all){settle(s.t);if((busy[x.code]||0)>=s.t)continue;if(open.length>=maxPos)continue;const r=execTrade(x.K,x.A,s,real,x.cost?Object.assign({},cfg,x.cost):cfg);if(!r)continue;r.code=x.code;busy[x.code]=r.tx;open.push(r);tr.push(r)}
 settle(Infinity);return finish(mode,tr,start,real,dd)}

// ---------- 判斷 ----------
// i：要判斷的那天（通常是最後一根）。回傳 kind: 'buy' | 'wait' | 'none'
function verdict(K,A,L,i){if(i==null)i=K.c.length-1;if(!L||!L.ok)return{kind:'none',why:L&&L.why==='short'?'資料太少（至少要 600 天）':'還沒有學習結果'};
 const hits=L.passed.filter(x=>ruleMatch(x.rule,K,A,i)&&!poolBad(x,K));if(!L.passed.length)return{kind:'wait',why:'這檔股票沒有通過嚴格測試的條件',hits:[]};if(!hits.length)return{kind:'wait',why:'今天沒有符合通過測試的條件',hits:[]};
 const b=hits.slice().sort((a,b)=>b.all.ev-a.all.ev)[0];const c=K.c[i],ref=K.pc&&K.pc[i]?K.pc[i]:i>0?K.c[i-1]:c,chg=c/ref-1,m15=K.tf==='m15';
 const t20=A.turn20[i];const checks=[[m15?'長一點的趨勢向上（收盤在 150 根 15 分 K 均線之上，大約 8 個交易日）':'周線趨勢向上（收盤在 150 日均線之上）',A.ma150[i]!=null&&c>A.ma150[i]],
  A.mkUp[i]==null?['大盤在 60 日線之上（大盤資料抓不到，先不算）',true]:['大盤（加權指數）在 60 日線之上',A.mkUp[i]===1],
  [`成交量夠（${m15?'最近 20 根換算成一天約':'20 日平均成交金額'} ${t20==null?'-':Math.round(t20/1e6).toLocaleString()} 百萬 ≥ ${LIQ/1e6} 百萬）`,t20!=null&&t20>=LIQ],[m15?'現在不是接近漲停（比昨天收盤漲 < 9%）':'今天不是接近漲停（漲幅 < 9%）',chg<0.09],['最近 20 筆裡沒有連續 4 次停損',!(b.recent&&tailLoss(b.recent)>=4)],['期望值 ≥ +0.15R',b.all.ev>=0.15]];
 const star=checks.every(x=>x[1]);return{kind:'buy',best:b,hits,star,checks,wr:b.all.wr,liq:t20}}
// 一起學的條件：在這檔自己過去至少 5 次、平均是虧的 → 這檔不用
const poolBad=(x,K)=>{const b=x.byCode&&K.code&&x.byCode[K.code];return!!(b&&b.n>=5&&b.ev<0)};
const LIQ=2e7;// 20 日平均成交金額至少 2,000 萬元，不然買賣價差和滑價會很大
const tailLoss=a=>{let s=0;for(let j=a.length-1;j>=0&&a[j]<=0;j--)s++;return s};

// 類似情況的上漲機率：同樣的市場狀態、RSI 區間、是否在 20 日線上、5 日線是否在 20 日線上
// 結果：之後 10 天內先碰到 +1 ATR 還是先碰到 -1 ATR
// R：拿別檔（例如 0050）的歷史來找「類似情況」，給資料太短的新股票／ETF 用
function upOdds(K,A,i,R){if(i==null)i=K.c.length-1;const b=x=>x==null?null:x<30?0:x<50?1:x<70?2:3;const kz=x=>x==null?null:x<20?0:x>80?2:1;const keyOf=(K,A,j)=>[A.reg[j],b(A.rsi14[j]),A.ma20[j]!=null&&K.c[j]>A.ma20[j],A.ma5[j]>A.ma20[j],kz(A.kdK[j])];
 const want=keyOf(K,A,i);if(want[0]==null||want[1]==null)return null;if(R){K=R.K;A=R.A}const N=K.c.length,key=j=>keyOf(K,A,j);let use=want[4]==null?4:5;let res=null;
 while(use>=2){let up=0,dn=0;for(let j=260;j<N-11;j++){const k=key(j);let ok=true;for(let q=0;q<use;q++)if(k[q]!==want[q]){ok=false;break}if(!ok)continue;const a=A.atr[j];if(!a)continue;const u=K.c[j]+a,d=K.c[j]-a;for(let m=j+1;m<=j+10&&m<N;m++){const hu=K.h[m]>=u,hd=K.l[m]<=d;if(hu&&hd){dn++;break}if(hu){up++;break}if(hd){dn++;break}}}
  if(up+dn>=30){res={up:up/(up+dn),n:up+dn,ups:up,use,key:want};break}use--}
 return res}

// 下單參考：明天的買進參考價、停損、停利、張數
// cfg：{cap 本金, riskp 每筆風險%, disc, minFee, slip, etf, odd 是否用零股}
function plan(K,A,i,x,cfg){if(i==null)i=K.c.length-1;const etf=!!cfg.etf,c=K.c[i],a=A.atr[i];if(!a)return null;const ex=x?x.ex:{sk:2,rr:2,half:1};
 const entry=roundTick(c+ENTRY_K*a,etf,'down');const risk=ex.sk*a;const stop=roundTick(entry-risk,etf,'down');const R=entry-stop;const tp1=roundTick(entry+R,etf,'up');const tp2=roundTick(entry+ex.rr*R,etf,'up');
 const r=costRates(cfg);const perShareRisk=entry*(1+r.buy)-stop*(1-r.sell);const riskAmt=(cfg.cap||0)*(cfg.riskp||0)/100;
 let shares=perShareRisk>0?Math.floor(riskAmt/perShareRisk):0;const maxByCash=Math.floor((cfg.cap||0)/(entry*(1+r.buy)));if(shares>maxByCash)shares=maxByCash;
 const lots=Math.floor(shares/1000),odd=shares;const lim=limits(c,etf);
 const buyC=tradeCost(entry,shares,'buy',cfg),stopC=tradeCost(stop,shares,'sell',cfg),tpC=tradeCost(tp2,shares,'sell',cfg);
 const loss=shares?Math.round(entry*shares+buyC.total-(stop*shares-stopC.total)):0;const gain=shares?Math.round(tp2*shares-tpC.total-(entry*shares+buyC.total)):0;
 const be=shares?roundTick((entry*shares+buyC.total)/(shares)*(1/(1-r.fee-r.tax)),etf,'up'):null;
 const sellBy=addTradingDays(K.t[i],MAXHOLD);// 從買進那天算第 MAXHOLD 個交易日（回測一樣）
 return{sellBy,close:c,entry,stop,tp1,tp2,R,ex,shares,lots,odd,amount:Math.round(entry*shares),buyCost:buyC,stopCost:stopC,tpCost:tpC,loss,gain,be,lim,stopPct:(stop/entry-1),tp2Pct:(tp2/entry-1),riskAmt:Math.round(riskAmt),cashCap:shares===maxByCash&&shares>0}}

// 往後算 n 個交易日（只跳過週六日，國定假日不知道 → 大約）
function addTradingDays(t,n){const d=new Date(t+8*36e5);let k=0;while(k<n){d.setUTCDate(d.getUTCDate()+1);const w=d.getUTCDay();if(w!==0&&w!==6)k++}return d.getTime()-8*36e5}

// 最壞情況：用通過條件的勝率估計連續停損次數與資金回落
function worst(x,riskp){if(!x)return null;const wr=x.all.wr,n=Math.max(100,x.all.n);// 100 筆裡最長連續虧損的大約值
 const q=1-wr;const streak=q<=0?0:Math.ceil(Math.log(n)/Math.log(1/q));const lossPct=1-Math.pow(1-riskp/100,Math.max(streak,x.all.maxStreak||0));return{streak:Math.max(streak,x.all.maxStreak||0),lossPct}}

// 模擬交易：用之後的 K 棒判斷結果
function judgeTrade(tr,K){const N=K.c.length;let idx=0;while(idx<N&&K.t[idx]<=tr.date)idx++;if(idx>=N)return{state:'wait'};
 let f=-1,e=tr.entry;if(K.l[idx]<=tr.entry){f=idx;e=Math.min(K.o[idx],tr.entry)}
 if(f<0)return{state:'nofill'};
 const R=tr.entry-tr.stop,sh=e-tr.entry;tr=Object.assign({},tr,{stop:tr.stop+sh,tp1:tr.tp1+sh,tp2:tr.tp2+sh});let stop=tr.stop,rem=1,got=0,half=false,j=f;
 for(;j<N&&j<f+MAXHOLD;j++){if(K.l[j]<=stop){const px=K.o[j]<stop&&j>f?K.o[j]:stop;got+=rem*px;return{state:'done',R:(got-e)/R,exit:px,out:half?'be':'stop',at:K.t[j],fill:e,fillAt:K.t[f]}}
  if(j===f&&K.o[f]>tr.entry)continue;// 開高後回落才成交的那天，保守不算停利
  if(tr.half&&!half&&K.h[j]>=tr.tp1){got+=0.5*tr.tp1;rem=0.5;half=true;stop=Math.max(stop,e)}
  if(K.h[j]>=tr.tp2){got+=rem*tr.tp2;return{state:'done',R:(got-e)/R,exit:tr.tp2,out:'tgt',at:K.t[j],fill:e,fillAt:K.t[f]}}}
 if(j>=f+MAXHOLD){const px=K.c[j-1];got+=rem*px;return{state:'done',R:(got-e)/R,exit:px,out:'time',at:K.t[j-1],fill:e,fillAt:K.t[f]}}
 return{state:'open',half,fill:e,fillAt:K.t[f],held:N-f}}

const API={learnPool,instBuy,sigsFor,poolDates,replayPoolSeg,MODES,modeOk,execTrade,simulatePort,RP,sliceK,replaySegs,replaySeg,simulate,LIQ,ENTRY_K,addTradingDays,ENGINE_V,kdi,obvi,sma,ema,rsi,atr,adx,isEtf,tick,roundTick,limits,costRates,tradeCost,analyze,FEATS,FNAME,KNOWN,COMBO_F,EXITS,MAXHOLD,CRIT,ruleSig,ruleMatch,ruleName,backtest,stats,learn,verdict,upOdds,plan,worst,judgeTrade};
if(typeof module!=='undefined'&&module.exports)module.exports=API;else G.TWE=API;
})(typeof window!=='undefined'?window:globalThis);
