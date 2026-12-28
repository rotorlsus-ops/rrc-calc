#!/usr/bin/env node
// 손익비 계산기 길게 학습 (컴퓨터용). 아래 계산 부분은 페이지와 같은 logic.js에서 만들어져요. LOGIC_ID d49d823fae
"use strict";
const sma=(a,n)=>{const o=new Array(a.length).fill(null);let s=0,c=0;for(let i=0;i<a.length;i++){const v=a[i];if(v==null){s=0;c=0;continue}s+=v;c++;if(c>n){s-=a[i-n];c=n}if(c===n)o[i]=s/n}return o};
const ema=(a,n)=>{const o=new Array(a.length).fill(null);const k=2/(n+1);let e=null,c=0,s=0;for(let i=0;i<a.length;i++){const v=a[i];if(v==null)continue;if(e==null){s+=v;c++;if(c===n){e=s/n;o[i]=e}}else{e=v*k+e*(1-k);o[i]=e}}return o};
const rsiCalc=(c,n=14)=>{const o=new Array(c.length).fill(null);if(c.length<=n)return o;let g=0,l=0;for(let i=1;i<=n;i++){const d=c[i]-c[i-1];if(d>0)g+=d;else l-=d}g/=n;l/=n;o[n]=l===0?100:100-100/(1+g/l);for(let i=n+1;i<c.length;i++){const d=c[i]-c[i-1];g=(g*(n-1)+Math.max(d,0))/n;l=(l*(n-1)+Math.max(-d,0))/n;o[i]=l===0?100:100-100/(1+g/l)}return o};
const atrCalc=(k,n=14)=>{const o=new Array(k.length).fill(null);let a=0;for(let i=1;i<k.length;i++){const tr=Math.max(k[i].h-k[i].l,Math.abs(k[i].h-k[i-1].c),Math.abs(k[i].l-k[i-1].c));if(i<=n){a+=tr;if(i===n){a/=n;o[i]=a}}else{a=(a*(n-1)+tr)/n;o[i]=a}}return o};
const stdev=(a,n,m)=>{const o=new Array(a.length).fill(null);for(let i=n-1;i<a.length;i++){if(m[i]==null)continue;let s=0;for(let j=i-n+1;j<=i;j++)s+=(a[j]-m[i])**2;o[i]=Math.sqrt(s/n)}return o};
const stochRsi=(r,n=14)=>{const o=new Array(r.length).fill(null);for(let i=0;i<r.length;i++){if(i<n-1||r[i-n+1]==null)continue;let lo=Infinity,hi=-Infinity;for(let j=i-n+1;j<=i;j++){lo=Math.min(lo,r[j]);hi=Math.max(hi,r[j])}o[i]=hi===lo?50:(r[i]-lo)/(hi-lo)*100}const K=sma(o,3),D=sma(K,3);return{K,D}};
const pivots=(k,P=3)=>{const lo=[],hi=[];for(let i=P;i<k.length-P;i++){let isL=true,isH=true;for(let j=i-P;j<=i+P;j++){if(j===i)continue;if(k[j].l<k[i].l)isL=false;if(k[j].h>k[i].h)isH=false}if(isL)lo.push(i);if(isH)hi.push(i)}return{lo,hi}};
// divergence seen at bar `at` using only pivots confirmed by then (pivot p is known at p+P)
const divAt=(k,osc,pv,at,P=3,recent=20,span=60)=>{const res={bull:null,bear:null};const pick=list=>{const v=[];let hiIdx=list.length-1;while(hiIdx>=0&&list[hiIdx]+P>at)hiIdx--;for(let x=hiIdx;x>=0&&v.length<2;x--){const p=list[x];if(at-p>span)break;if(osc[p]==null)continue;if(v.length&&v[0]-p<5)continue;v.push(p)}return v};
const L=pick(pv.lo);if(L.length===2){const[b,a]=L;if(at-b<=recent&&k[b].l<k[a].l&&osc[b]>osc[a])res.bull=[a,b]}
const H=pick(pv.hi);if(H.length===2){const[b,a]=H;if(at-b<=recent&&k[b].h>k[a].h&&osc[b]<osc[a])res.bear=[a,b]}return res};
const TF_MS={'1m':6e4,'5m':3e5,'15m':9e5,'1h':36e5,'4h':144e5,'1d':864e5};
const HTF={'1m':'15m','5m':'1h','15m':'1h','1h':'4h','4h':'1d','1d':null};
function adxCalc(k,p=14){const n=k.length,out=new Array(n).fill(null);if(n<2*p+1)return out;let tr=0,pd=0,md=0;const dx=new Array(n).fill(null);
for(let i=1;i<n;i++){const up=k[i].h-k[i-1].h,dn=k[i-1].l-k[i].l;const P=up>dn&&up>0?up:0,M=dn>up&&dn>0?dn:0;const T=Math.max(k[i].h-k[i].l,Math.abs(k[i].h-k[i-1].c),Math.abs(k[i].l-k[i-1].c));
if(i<=p){tr+=T;pd+=P;md+=M}else{tr=tr-tr/p+T;pd=pd-pd/p+P;md=md-md/p+M}if(i>=p){const pi=tr?100*pd/tr:0,mi=tr?100*md/tr:0;dx[i]=pi+mi?100*Math.abs(pi-mi)/(pi+mi):0}}
let a=0;for(let i=p;i<2*p;i++)a+=dx[i];a/=p;out[2*p-1]=a;for(let i=2*p;i<n;i++){a=(a*(p-1)+dx[i])/p;out[i]=a}return out}
function bbwRank(A,i,look=120){const w=A.bbw[i];if(w==null)return null;let lo=0,c=0;for(let j=Math.max(0,i-look+1);j<=i;j++)if(A.bbw[j]!=null){c++;if(A.bbw[j]<w)lo++}return c>=30?lo/c:null}
function volRead(k,A,i,n=10){if(i<n+1||A.va[i-1]==null)return null;const ratio=k[i].v/A.va[i-1];const up=k[i].c>=k[i].o;let sp=0,sv=0;const pc=k[i].c-k[i-n].c;for(let j=i-n+1;j<=i;j++){sv+=k[j].v}const prev=k.slice(i-2*n+1,i-n+1).reduce((a,x)=>a+x.v,0);const vchg=prev?sv/prev:null;
const brk=(A.F.donch&&A.F.donch[i])||(A.bbU[i]!=null&&k[i].c>A.bbU[i]),brkD=(A.F.donchS&&A.F.donchS[i])||(A.bbL[i]!=null&&k[i].c<A.bbL[i]);
const msgs=[],x=ratio.toFixed(2),dir=up?'상승':'하락',bong=up?'양봉':'음봉';
if(brk||brkD){const w=brk?'위로 돌파':'아래로 이탈',bd=brk?'상승':'하락';if(ratio>=1.5)msgs.push(['y',`${w}한 캔들은 거래량이 평소의 ${x}배라 ${bd} 힘이 강해요(진짜 쪽).`]);else if(ratio<1)msgs.push(['w',`${w}한 캔들은 거래량이 평소의 ${x}배뿐이라 ${bd} 힘이 약해요(가짜 쪽, 속임수일 수 있어요).`]);else msgs.push(['',`${w}한 캔들은 거래량이 평소의 ${x}배라 ${bd} 힘은 보통이에요. 1.5배를 넘으면 진짜 쪽이에요.`])}
else if(ratio>=1.5)msgs.push(['y',`마지막 ${bong}은 거래량이 평소의 ${x}배라 ${dir} 힘이 강해요(진짜 쪽).`]);else if(ratio<1)msgs.push(['w',`마지막 ${bong}은 거래량이 평소의 ${x}배라 ${dir} 힘이 약해요(가짜 쪽).`]);else msgs.push(['',`마지막 ${bong}은 거래량이 평소의 ${x}배라 ${dir} 힘은 보통이에요. 1.5배를 넘으면 진짜 쪽이에요.`]);
if(vchg!=null){const go=pc>=0?'올라서 상승':'내려서 하락',dn=pc>=0?'상승':'하락';if(vchg>=1.2)msgs.push(['y',`최근 ${n}개 캔들은 거래량이 ${Math.round((vchg-1)*100)}% 늘면서 ${go} 쪽이 진짜에 가까워요.`]);else if(vchg<0.8)msgs.push(['w',`최근 ${n}개 캔들은 ${pc>=0?'올랐':'내렸'}는데 거래량이 ${Math.round((1-vchg)*100)}% 줄어서 ${dn} 쪽이 가짜에 가까워요(힘이 약해요).`]);else msgs.push(['',`최근 ${n}개 캔들은 거래량이 앞 ${n}개와 비슷해서(${vchg.toFixed(2)}배) ${dn} 쪽 힘은 보통이에요.`])}
if(A.hasTaker&&A.tsh&&A.tsh[i]!=null){const t=Math.round(A.tsh[i]*100);if(t>=55)msgs.push(['y',`마지막 캔들은 시장가로 산 비율이 ${t}%라 사려는 쪽이 급해요(진짜 상승 쪽). 55%를 넘으면 사는 힘이 강해요.`]);else if(t<=45)msgs.push(['w',`마지막 캔들은 시장가로 산 비율이 ${t}%뿐이라 팔려는 쪽이 급해요(하락 쪽). 45% 아래면 파는 힘이 강해요.`]);else msgs.push(['',`마지막 캔들은 시장가로 산 비율이 ${t}%라 사고파는 힘이 비슷해요.`])}
if(A.hasTaker&&A.cvd&&A.cvd[i]!=null){const c=Math.round(A.cvd[i]*100);if(c>=3)msgs.push(['y',`최근 20개 캔들은 시장가 매수가 매도보다 ${c}% 많아서 사는 돈이 밀고 있어요(진짜 상승 쪽).`]);else if(c<=-3)msgs.push(['w',`최근 20개 캔들은 시장가 매도가 매수보다 ${-c}% 많아서 파는 돈이 밀고 있어요(하락 쪽).`])}
if(A.F.obvDivS&&A.F.obvDivS[i])msgs.push(['w','OBV 하락 다이버전스: 가격 고점은 높아졌는데 사는 돈(OBV)은 줄었어요. 상승이 가짜일 수 있어요(가짜 쪽).']);if(A.F.obvDiv&&A.F.obvDiv[i])msgs.push(['y','OBV 상승 다이버전스: 가격 저점은 낮아졌는데 사는 돈(OBV)은 늘었어요. 하락이 가짜일 수 있어요.']);
return{ratio,vchg,pc,msgs,obvUp:A.obvM[i]!=null?A.obv[i]>A.obvM[i]:null}}
function analyze(k,htf,tf){const n=k.length;const c=k.map(x=>x.c),v=k.map(x=>x.v);const r=rsiCalc(c),m7=sma(c,7),m25=sma(c,25),m99=sma(c,99),e20=ema(c,20),e50=ema(c,50),va=sma(v,20),atr=atrCalc(k),pv=pivots(k);
const e12=ema(c,12),e26=ema(c,26);const macd=c.map((_,i)=>e12[i]!=null&&e26[i]!=null?e12[i]-e26[i]:null);const sig=ema(macd,9);const hist=macd.map((m,i)=>m!=null&&sig[i]!=null?m-sig[i]:null);
const bbm=sma(c,20),bsd=stdev(c,20,bbm);const bbU=bbm.map((m,i)=>m==null?null:m+2*bsd[i]),bbL=bbm.map((m,i)=>m==null?null:m-2*bsd[i]);
const st=stochRsi(r);const obv=new Array(n).fill(0);for(let i=1;i<n;i++)obv[i]=obv[i-1]+(c[i]>c[i-1]?v[i]:c[i]<c[i-1]?-v[i]:0);const obvM=sma(obv,20);
// higher timeframe trend aligned without lookahead
let htfUp=new Array(n).fill(null);if(htf&&htf.k&&htf.k.length>55&&TF_MS[tf]&&TF_MS[htf.tf]){const hc=htf.k.map(x=>x.c),he=ema(hc,50);let j=-1;for(let i=0;i<n;i++){const closeT=k[i].t+TF_MS[tf];while(j+1<htf.k.length&&htf.k[j+1].t+TF_MS[htf.tf]<=closeT)j++;if(j>=0&&he[j]!=null)htfUp[i]=hc[j]>he[j]}}
const bpd=TF_MS[tf]?86400000/TF_MS[tf]:1,tf1=Math.max(5,Math.min(200,Math.round(10*bpd))),tf2=Math.min(800,tf1*4);const tsF=sma(c,tf1),tsS=sma(c,tf2),m200=sma(c,200),r2=rsiCalc(c,2);
const adx=adxCalc(k),atrM=sma(atr.map(x=>x==null?NaN:x),100).map(x=>x==null||isNaN(x)?null:x),bbw=bbm.map((m,i)=>m?(bbU[i]-bbL[i])/m:null);const reg=adx.map(x=>x==null?null:x>=25?'trend':'range');
const A={c,v,r,m7,m25,m99,e20,e50,va,atr,pv,macd,sig,hist,bbm,bbU,bbL,K:st.K,D:st.D,obv,obvM,htfUp,hasHtf:htfUp.some(x=>x!=null),adx,atrM,bbw,reg,tsF,tsS,m200,r2,tsLen:[tf1,tf2]};A.bwr=bbw.map((_,i)=>bbwRank(A,i));
A.hasSes=!!TF_MS[tf]&&TF_MS[tf]<864e5;A.tfMs=TF_MS[tf]||0;A.fund=new Array(n).fill(null);A.fundP=new Array(n).fill(null);
const fu=Array.isArray(k.fund)?k.fund:null;if(fu&&fu.length>100&&TF_MS[tf]){const fp=fu.map((x,j)=>{if(j<90)return null;let lo=0,m=0;for(let q=Math.max(0,j-270);q<j;q++){m++;if(fu[q][1]<x[1])lo++}return lo/m});let j=-1;for(let i=0;i<n;i++){const ct=k[i].t+TF_MS[tf];while(j+1<fu.length&&fu[j+1][0]<=ct)j++;if(j>=0&&ct-fu[j][0]<12*36e5){A.fund[i]=fu[j][1];A.fundP[i]=fp[j]}}}
A.hasFund=A.fundP.some(x=>x!=null);A.cf=null;if(A.hasFund){const cf=new Float64Array(n);let j=0,acc=0;for(let i=0;i<n;i++){const ct=k[i].t+TF_MS[tf];while(j<fu.length&&fu[j][0]<=ct){acc+=fu[j][1];j++}cf[i]=acc}A.cf=cf}A.tsh=new Array(n).fill(null);A.tshP=new Array(n).fill(null);A.cvd=new Array(n).fill(null);A.hasTaker=n>0&&k.every(x=>x.tb!=null&&isFinite(x.tb)&&x.tb>=0)&&k.some(x=>x.tb>0);
if(A.hasTaker){for(let i=0;i<n;i++)if(k[i].v>0)A.tsh[i]=Math.min(1,k[i].tb/k[i].v);let sd=0,sv=0;for(let i=0;i<n;i++){sd+=2*k[i].tb-k[i].v;sv+=k[i].v;if(i>=20){sd-=2*k[i-20].tb-k[i-20].v;sv-=k[i-20].v}if(i>=19&&sv>0)A.cvd[i]=sd/sv;
const x=A.tsh[i];if(x!=null&&i>=100){let lo=0,m=0;for(let q=i-100;q<i;q++){const y=A.tsh[q];if(y==null)continue;m++;if(y<x)lo++;else if(y===x)lo+=0.5}if(m>=80)A.tshP[i]=lo/m}}}
A.btcUp=new Array(n).fill(null);const bk=Array.isArray(k.btc)?k.btc:null;if(bk&&bk.length>55&&TF_MS[tf]){const bc=bk.map(x=>x.c),be=ema(bc,50);let j=-1;for(let i=0;i<n;i++){const ct=k[i].t+TF_MS[tf];while(j+1<bk.length&&bk[j+1].t+864e5<=ct)j++;if(j>=0&&be[j]!=null)A.btcUp[i]=bc[j]>be[j]}}A.hasBtc=A.btcUp.some(x=>x!=null);A.fng=new Array(n).fill(null);const fg=Array.isArray(k.fng)?k.fng:null;if(fg&&fg.length>100&&TF_MS[tf]){let j=-1;for(let i=0;i<n;i++){const ct=k[i].t+TF_MS[tf];while(j+1<fg.length&&fg[j+1][0]+864e5<=ct)j++;if(j>=0&&ct-fg[j][0]<3*864e5)A.fng[i]=fg[j][1]}}A.hasFng=A.fng.some(x=>x!=null);
extraInd(k,A);A.F=features(k,A);Object.defineProperty(A,'k',{value:k,enumerable:false,configurable:true});return A}
const FEATS=[
['rsi30','RSI 30 아래 (많이 떨어짐)'],
['rsi40','RSI 40 아래'],
['stoch','스토캐스틱 RSI가 바닥(20 아래)에서 위로 교차'],
['macdTurn','MACD 막대가 아래에서 위로 꺾임'],
['macdUp','MACD선이 시그널선 위'],
['rsiDiv','RSI 상승 다이버전스'],
['macdDiv','MACD 상승 다이버전스'],
['bbLow','볼린저 밴드 아래 선 밖으로 내려감'],
['aboveE50','가격이 EMA50 위 (중기 상승)'],
['e20e50','EMA20이 EMA50 위'],
['ma','MA7이 MA25 위 (짧은 흐름 위쪽)'],
['vol','거래량이 평소의 1.5배 이상'],
['obv','OBV가 평균 위 (사는 돈이 더 들어옴)'],
['htf','큰 시간 단위도 상승 추세 (EMA50 위)'],
['tsmom','[알려진 전략] 추세 추종: 짧은 평균선(약 10일)이 긴 평균선(약 40일) 위'],
['rsi2','[알려진 전략] RSI(2) 10 아래 + 가격 MA200 위 (상승 중 눌림)'],
['donch','[알려진 전략] 돈치안 돌파: 앞 20개 캔들 최고가를 넘어 마감'],
['squeeze','[알려진 전략] 볼린저 스퀴즈 뒤 위 선 돌파'],
['volUp','거래량 실린 양봉 (평소의 1.5배 이상)'],
['obvDiv','OBV 상승 다이버전스 (가격 저점은 낮아졌는데 OBV는 높아짐)'],
['donch55','[알려진 전략] 큰 돌파: 앞 55개 캔들 최고가를 넘어 마감 (터틀)'],
['boxL','[알려진 전략] 박스권 되돌림: 추세 약할 때(ADX 20 아래) 50개 캔들 범위 아래쪽 15% 안'],
['pullE20','[알려진 전략] 상승 중 눌림: EMA20이 EMA50 위인데 저가가 EMA20에 닿고 그 위로 마감'],
['fundLo','[펀딩비] 극단적으로 낮음 (숏 과열, 최근 90일 중 하위 10%)'],
['sesAsia','시간대: 아시아장 (대만 오전 8시~오후 4시)'],
['sesEU','시간대: 유럽장 (대만 오후 3시~밤 11시)'],
['sesUS','시간대: 미국장 (대만 밤 9시~새벽 5시)'],
['wkday','평일 (주말 빼고)'],
['atrLo','변동성 낮음 (ATR이 평소의 0.8배 아래)'],
['atrHi','변동성 높음 (ATR이 평소의 1.3배 위)'],
['takerHi','[주문 흐름] 이번 캔들 시장가 매수 비율이 최근 100개 중 상위 20% (사려는 쪽이 급함)'],
['cvdUp','[주문 흐름] 최근 20개 캔들 시장가 매수가 매도보다 3% 이상 많음'],
['btcUp','[비트코인] 비트코인 일봉도 상승 추세 (EMA50 위)'],
['srL','[알려진 전략] 지지선 반등: 최근 바닥(스윙 저점)에 닿았다가 그 위로 마감'],
['obL','[알려진 전략] 오더블록 되돌림: 강하게 오르기 직전 음봉 구간까지 내려왔다가 그 위로 마감'],
['engL','[캔들 모양] 상승 장악형: 앞 음봉을 통째로 덮는 양봉'],
['pinL','[캔들 모양] 망치형: 아래 꼬리가 몸통의 2배 이상 (밑에서 사는 힘)'],
['ibUp','[알려진 전략] 인사이드바 돌파: 앞 캔들 안에 갇힌 캔들 다음 위로 돌파'],
['fibL','[피보나치] 직전 상승폭의 0.5~0.618 되돌림까지 내려왔다가 0.618 위로 마감'],
['ichiL','[일목균형표] 가격이 구름 위 + 전환선이 기준선 위'],
['stL','[슈퍼트렌드] 최근 3개 캔들 안에 상승으로 바뀜'],
['sarL','[파라볼릭 SAR] 최근 3개 캔들 안에 점이 가격 아래로 바뀜'],
['gcL','[이동평균] 골든크로스 상태 (MA50이 MA200 위)'],
['vwL','[VWAP] 가격이 VWAP(하루 평균 거래 가격)을 위로 돌파'],
['cciL','[CCI] -100 아래에서 위로 올라옴'],
['wrL','[윌리엄스 %R] -80 아래에서 위로 올라옴'],
['mfiL','[MFI] 20 아래 (돈이 많이 빠져나감, 과매도)'],
['keltL','[켈트너 채널] 위 선 돌파 (EMA20 + ATR×2)'],
['haL','[하이킨아시] 아래 꼬리 없는 양봉 2개 연속 (강한 상승)'],
['swpL','[유동성 스윕] 최근 바닥 아래를 찍고 다시 위로 마감 (손절 물량 털기)'],
['fvgL','[FVG] 위로 비어 있던 가격 구간까지 내려왔다가 그 위로 마감'],
['panL','[심리] 공포 투매 뒤: 3개 캔들에 ATR 3배 넘게 급락 + 거래량 2배'],
['strL','[심리] 지친 매도: 음봉 5개 이상 연속'],
['rndL','[심리] 큰 숫자 지지: 딱 떨어지는 가격(예: 90,000)에 닿았다가 위로 마감'],
['fngL','[심리] 공포·탐욕 지수 20 아래 (극단적 공포)'],
['hi52L','[논문 검증] 52주 신고가 근처: 1년 최고가의 5% 안 (George·Hwang 2004)'],
['tsm12L','[논문 검증] 1년 추세: 지난 12개월 수익률 플러스 (Moskowitz·Ooi·Pedersen 2012)'],
['cmomL','[논문 검증] 코인 1주 모멘텀: 지난 7일 수익률이 최근 1년 중 상위 20% (Liu·Tsyvinski 2021)']];
const FEATS_S=[
['rsi70','RSI 70 위 (많이 오름)'],
['rsi60','RSI 60 위'],
['stochS','스토캐스틱 RSI가 천장(80 위)에서 아래로 교차'],
['macdTurnS','MACD 막대가 위에서 아래로 꺾임'],
['macdDn','MACD선이 시그널선 아래'],
['rsiDivS','RSI 하락 다이버전스'],
['macdDivS','MACD 하락 다이버전스'],
['bbHigh','볼린저 밴드 위 선 밖으로 올라감'],
['belowE50','가격이 EMA50 아래 (중기 하락)'],
['e20e50S','EMA20이 EMA50 아래'],
['maS','MA7이 MA25 아래 (짧은 흐름 아래쪽)'],
['vol','거래량이 평소의 1.5배 이상'],
['obvS','OBV가 평균 아래 (파는 돈이 더 많음)'],
['htfS','큰 시간 단위도 하락 추세 (EMA50 아래)'],
['tsmomS','[알려진 전략] 추세 추종: 짧은 평균선(약 10일)이 긴 평균선(약 40일) 아래'],
['rsi2S','[알려진 전략] RSI(2) 90 위 + 가격 MA200 아래 (하락 중 반등)'],
['donchS','[알려진 전략] 돈치안 이탈: 앞 20개 캔들 최저가 아래로 마감'],
['squeezeS','[알려진 전략] 볼린저 스퀴즈 뒤 아래 선 이탈'],
['volDn','거래량 실린 음봉 (평소의 1.5배 이상)'],
['obvDivS','OBV 하락 다이버전스 (가격 고점은 높아졌는데 OBV는 낮아짐, 약한 상승)'],
['donch55S','[알려진 전략] 큰 이탈: 앞 55개 캔들 최저가 아래로 마감 (터틀)'],
['boxS','[알려진 전략] 박스권 되돌림: 추세 약할 때(ADX 20 아래) 50개 캔들 범위 위쪽 15% 안'],
['pullE20S','[알려진 전략] 하락 중 반등: EMA20이 EMA50 아래인데 고가가 EMA20에 닿고 그 아래로 마감'],
['fundHi','[펀딩비] 극단적으로 높음 (롱 과열, 최근 90일 중 상위 10%)'],
['sesAsia','시간대: 아시아장 (대만 오전 8시~오후 4시)'],
['sesEU','시간대: 유럽장 (대만 오후 3시~밤 11시)'],
['sesUS','시간대: 미국장 (대만 밤 9시~새벽 5시)'],
['wkday','평일 (주말 빼고)'],
['atrLo','변동성 낮음 (ATR이 평소의 0.8배 아래)'],
['atrHi','변동성 높음 (ATR이 평소의 1.3배 위)'],
['takerLo','[주문 흐름] 이번 캔들 시장가 매수 비율이 최근 100개 중 하위 20% (팔려는 쪽이 급함)'],
['cvdDn','[주문 흐름] 최근 20개 캔들 시장가 매도가 매수보다 3% 이상 많음'],
['btcDn','[비트코인] 비트코인 일봉도 하락 추세 (EMA50 아래)'],
['srS','[알려진 전략] 저항선 반락: 최근 천장(스윙 고점)에 닿았다가 그 아래로 마감'],
['obS','[알려진 전략] 오더블록 되돌림: 강하게 내리기 직전 양봉 구간까지 올라왔다가 그 아래로 마감'],
['engS','[캔들 모양] 하락 장악형: 앞 양봉을 통째로 덮는 음봉'],
['pinS','[캔들 모양] 유성형: 위 꼬리가 몸통의 2배 이상 (위에서 파는 힘)'],
['ibDn','[알려진 전략] 인사이드바 이탈: 앞 캔들 안에 갇힌 캔들 다음 아래로 이탈'],
['fibS','[피보나치] 직전 하락폭의 0.5~0.618 되돌림까지 올라왔다가 0.618 아래로 마감'],
['ichiS','[일목균형표] 가격이 구름 아래 + 전환선이 기준선 아래'],
['stS','[슈퍼트렌드] 최근 3개 캔들 안에 하락으로 바뀜'],
['sarS','[파라볼릭 SAR] 최근 3개 캔들 안에 점이 가격 위로 바뀜'],
['gcS','[이동평균] 데드크로스 상태 (MA50이 MA200 아래)'],
['vwS','[VWAP] 가격이 VWAP(하루 평균 거래 가격)을 아래로 이탈'],
['cciS','[CCI] +100 위에서 아래로 내려옴'],
['wrS','[윌리엄스 %R] -20 위에서 아래로 내려옴'],
['mfiS','[MFI] 80 위 (돈이 많이 들어옴, 과매수)'],
['keltS','[켈트너 채널] 아래 선 이탈 (EMA20 − ATR×2)'],
['haS','[하이킨아시] 위 꼬리 없는 음봉 2개 연속 (강한 하락)'],
['swpS','[유동성 스윕] 최근 천장 위를 찍고 다시 아래로 마감 (손절 물량 털기)'],
['fvgS','[FVG] 아래로 비어 있던 가격 구간까지 올라왔다가 그 아래로 마감'],
['fomS','[심리] 추격 매수(포모) 뒤: 3개 캔들에 ATR 3배 넘게 급등 + 거래량 2배'],
['strS','[심리] 지친 매수: 양봉 5개 이상 연속'],
['rndS','[심리] 큰 숫자 저항: 딱 떨어지는 가격(예: 100,000)에 닿았다가 아래로 마감'],
['fngS','[심리] 공포·탐욕 지수 80 위 (극단적 탐욕)'],
['lo52S','[논문 검증] 52주 신저가 근처: 1년 최저가의 5% 안 (George·Hwang 2004)'],
['tsm12S','[논문 검증] 1년 추세: 지난 12개월 수익률 마이너스 (Moskowitz·Ooi·Pedersen 2012)'],
['cmomS','[논문 검증] 코인 1주 모멘텀: 지난 7일 수익률이 최근 1년 중 하위 20% (Liu·Tsyvinski 2021)']];
const KNOWN=new Set(['srL','srS','obL','obS','ibUp','ibDn','tsmom','rsi2','donch','squeeze','tsmomS','rsi2S','donchS','squeezeS','donch55','donch55S','boxL','boxS','pullE20','pullE20S']);
// schools of trading: each condition belongs to one, so the page can show how each school did on its own
const FAMS=[['RSI·스토캐스틱',['rsi30','rsi40','rsiDiv','rsi2','stoch','rsi70','rsi60','rsiDivS','rsi2S','stochS']],['MACD',['macdTurn','macdUp','macdDiv','macdTurnS','macdDn','macdDivS']],['볼린저·켈트너',['bbLow','squeeze','keltL','bbHigh','squeezeS','keltS']],['이동평균·추세',['aboveE50','e20e50','ma','tsmom','pullE20','gcL','belowE50','e20e50S','maS','tsmomS','pullE20S','gcS']],['큰 시간봉',['htf','htfS']],['일목균형표',['ichiL','ichiS']],['슈퍼트렌드·SAR',['stL','sarL','stS','sarS']],['거래량·OBV·MFI',['vol','volUp','obv','obvDiv','mfiL','volDn','obvS','obvDivS','mfiS']],['VWAP',['vwL','vwS']],['CCI·윌리엄스',['cciL','wrL','cciS','wrS']],['돌파 (돈치안·터틀·인사이드바)',['donch','donch55','ibUp','donchS','donch55S','ibDn']],['지지·저항·박스권',['srL','boxL','srS','boxS']],['피보나치',['fibL','fibS']],['스마트머니 (오더블록·FVG·스윕)',['obL','fvgL','swpL','obS','fvgS','swpS']],['캔들 모양',['engL','pinL','haL','engS','pinS','haS']],['주문 흐름',['takerHi','cvdUp','takerLo','cvdDn']],['펀딩비',['fundLo','fundHi']],['심리',['panL','strL','rndL','fngL','fomS','strS','rndS','fngS']],['비트코인 흐름',['btcUp','btcDn']],['시간대·변동성',['sesAsia','sesEU','sesUS','wkday','atrLo','atrHi']],['논문 검증 (1년 추세·52주 고저·코인 모멘텀)',['hi52L','tsm12L','cmomL','lo52S','tsm12S','cmomS']]];
const FAM_OF={};FAMS.forEach(([,ids],f)=>{for(const id of ids)FAM_OF[id]=f});
const featsOf=dir=>dir==='S'?FEATS_S:FEATS;
const SES=new Set(['sesAsia','sesEU','sesUS']),TAKER=new Set(['takerHi','takerLo','cvdUp','cvdDn']);const featIds=(dir,A)=>featsOf(dir).map(f=>f[0]).filter(id=>((id!=='htf'&&id!=='htfS')||A.hasHtf)&&(!SES.has(id)||A.hasSes)&&((id!=='fundLo'&&id!=='fundHi')||A.hasFund)&&(!TAKER.has(id)||A.hasTaker)&&((id!=='btcUp'&&id!=='btcDn')||A.hasBtc)&&((id!=='fngL'&&id!=='fngS')||A.hasFng));
// widely used methods from other schools; every value at i uses candles up to i only
function extraInd(k,A){const n=k.length,h=k.map(x=>x.h),l=k.map(x=>x.l),c=A.c,X={};const hiLo=(P,i)=>{let a=-Infinity,b=Infinity;for(let j=Math.max(0,i-P+1);j<=i;j++){if(h[j]>a)a=h[j];if(l[j]<b)b=l[j]}return[a,b]};
const tk=new Array(n).fill(null),kj=new Array(n).fill(null),sB=new Array(n).fill(null);for(let i=0;i<n;i++){if(i>=8){const[a,b]=hiLo(9,i);tk[i]=(a+b)/2}if(i>=25){const[a,b]=hiLo(26,i);kj[i]=(a+b)/2}if(i>=51){const[a,b]=hiLo(52,i);sB[i]=(a+b)/2}}
X.ichi=new Int8Array(n);for(let i=77;i<n;i++){const j=i-26;if(tk[j]==null||kj[j]==null||sB[j]==null||tk[i]==null||kj[i]==null)continue;const sa=(tk[j]+kj[j])/2,top=Math.max(sa,sB[j]),bot=Math.min(sa,sB[j]);X.ichi[i]=c[i]>top&&tk[i]>kj[i]?1:c[i]<bot&&tk[i]<kj[i]?-1:0}
X.st=new Int8Array(n);{let fu=null,fl=null,tr=0;for(let i=0;i<n;i++){const at=A.atr[i];if(at==null){continue}const m=(h[i]+l[i])/2,bu=m+3*at,bl=m-3*at;if(fu==null){fu=bu;fl=bl;tr=c[i]>m?1:-1;X.st[i]=tr;continue}const nu=(bu<fu||c[i-1]>fu)?bu:fu,nl=(bl>fl||c[i-1]<fl)?bl:fl;tr=tr===1?(c[i]<nl?-1:1):(c[i]>nu?1:-1);fu=nu;fl=nl;X.st[i]=tr}}
X.sar=new Int8Array(n);if(n>2){let up=c[1]>=c[0],af=0.02,ep=up?h[0]:l[0],sar=up?l[0]:h[0];for(let i=1;i<n;i++){sar=sar+af*(ep-sar);if(up){sar=Math.min(sar,l[i-1],i>1?l[i-2]:l[i-1]);if(l[i]<sar){up=false;sar=ep;ep=l[i];af=0.02}else if(h[i]>ep){ep=h[i];af=Math.min(0.2,af+0.02)}}else{sar=Math.max(sar,h[i-1],i>1?h[i-2]:h[i-1]);if(h[i]>sar){up=true;sar=ep;ep=h[i];af=0.02}else if(l[i]<ep){ep=l[i];af=Math.min(0.2,af+0.02)}}X.sar[i]=up?1:-1}}
const m50=sma(c,50);X.m50=m50;
const tp=k.map(x=>(x.h+x.l+x.c)/3),tpm=sma(tp,20);X.cci=new Array(n).fill(null);for(let i=19;i<n;i++){if(tpm[i]==null)continue;let md=0;for(let j=i-19;j<=i;j++)md+=Math.abs(tp[j]-tpm[i]);md/=20;X.cci[i]=md>0?(tp[i]-tpm[i])/(0.015*md):0}
X.wr=new Array(n).fill(null);for(let i=13;i<n;i++){const[a,b]=hiLo(14,i);X.wr[i]=a>b?(a-c[i])/(a-b)*-100:-50}
X.mfi=new Array(n).fill(null);{let ps=0,ng=0;const f=i=>tp[i]*k[i].v;for(let i=1;i<n;i++){const d=tp[i]>tp[i-1]?1:tp[i]<tp[i-1]?-1:0;if(d>0)ps+=f(i);else if(d<0)ng+=f(i);if(i>14){const o=i-14,od=tp[o]>tp[o-1]?1:tp[o]<tp[o-1]?-1:0;if(od>0)ps-=f(o);else if(od<0)ng-=f(o)}if(i>=14)X.mfi[i]=ps+ng>0?100*ps/(ps+ng):50}}
X.vw=new Array(n).fill(null);{const w=Math.max(20,Math.min(1440,Math.round(A.tfMs?864e5/A.tfMs:20)));let sp=0,sv=0;for(let i=0;i<n;i++){sp+=tp[i]*k[i].v;sv+=k[i].v;if(i>=w){sp-=tp[i-w]*k[i-w].v;sv-=k[i-w].v}if(i>=w-1&&sv>0)X.vw[i]=sp/sv}}
X.ha=new Int8Array(n);{let ho=(k[0].o+k[0].c)/2,hc=(k[0].o+k[0].h+k[0].l+k[0].c)/4,prev=0;for(let i=1;i<n;i++){const no=(ho+hc)/2,nc=(k[i].o+k[i].h+k[i].l+k[i].c)/4;ho=no;hc=nc;const g=nc>no&&k[i].l>=Math.min(no,nc)?1:nc<no&&k[i].h<=Math.max(no,nc)?-1:0;X.ha[i]=g!==0&&g===prev?g:0;prev=g}}
A.X=X}
function features(k,A){const n=k.length;const F={};for(const[id]of FEATS.concat(FEATS_S))F[id]=new Uint8Array(n);
{const P=3,pl=A.pv.lo,ph=A.pv.hi;let jl=0,jh=0;for(let i=2;i<n;i++){const at=A.atr[i];if(at==null||!(at>0))continue;const x=k[i];
while(jl<pl.length&&pl[jl]+P<=i)jl++;while(jh<ph.length&&ph[jh]+P<=i)jh++;
for(let q=jl-1,m=0;q>=0&&m<5;q--,m++){const p=pl[q];if(i-p>100)break;const lv=k[p].l;if(lv>=x.c)continue;if(x.l<=lv+0.3*at&&x.l>=lv-0.5*at&&x.c>lv){F.srL[i]=1}break}
for(let q=jh-1,m=0;q>=0&&m<5;q--,m++){const p=ph[q];if(i-p>100)break;const hv=k[p].h;if(hv<=x.c)continue;if(x.h>=hv-0.3*at&&x.h<=hv+0.5*at&&x.c<hv){F.srS[i]=1}break}
const p1=k[i-1],p2=k[i-2],b=Math.abs(x.c-x.o),b1=Math.abs(p1.c-p1.o),rg=x.h-x.l;
F.engL[i]=p1.c<p1.o&&x.c>x.o&&x.c>=p1.o&&x.o<=p1.c&&b>b1&&b>=0.3*at;F.engS[i]=p1.c>p1.o&&x.c<x.o&&x.c<=p1.o&&x.o>=p1.c&&b>b1&&b>=0.3*at;
const lw=Math.min(x.o,x.c)-x.l,uw=x.h-Math.max(x.o,x.c),bb=Math.max(b,rg*0.05);F.pinL[i]=rg>=0.5*at&&lw>=2*bb&&uw<=bb;F.pinS[i]=rg>=0.5*at&&uw>=2*bb&&lw<=bb;
const ins=p1.h<=p2.h&&p1.l>=p2.l;F.ibUp[i]=ins&&x.c>p1.h;F.ibDn[i]=ins&&x.c<p1.l;
const X=A.X;if(X){F.ichiL[i]=X.ichi[i]===1;F.ichiS[i]=X.ichi[i]===-1;let su=false,sd=false,pu=false,pd=false;for(let q=Math.max(1,i-2);q<=i;q++){if(X.st[q]===1&&X.st[q-1]===-1)su=true;if(X.st[q]===-1&&X.st[q-1]===1)sd=true;if(X.sar[q]===1&&X.sar[q-1]===-1)pu=true;if(X.sar[q]===-1&&X.sar[q-1]===1)pd=true}
F.stL[i]=su&&X.st[i]===1;F.stS[i]=sd&&X.st[i]===-1;F.sarL[i]=pu&&X.sar[i]===1;F.sarS[i]=pd&&X.sar[i]===-1;
if(X.m50[i]!=null&&A.m200[i]!=null){F.gcL[i]=X.m50[i]>A.m200[i];F.gcS[i]=X.m50[i]<A.m200[i]}
const vw=X.vw[i],vw1=X.vw[i-1];if(vw!=null&&vw1!=null){F.vwL[i]=x.c>vw&&p1.c<=vw1;F.vwS[i]=x.c<vw&&p1.c>=vw1}
const cc=X.cci[i],cc1=X.cci[i-1];if(cc!=null&&cc1!=null){F.cciL[i]=cc1<-100&&cc>=-100;F.cciS[i]=cc1>100&&cc<=100}
const w0=X.wr[i],w1=X.wr[i-1];if(w0!=null&&w1!=null){F.wrL[i]=w1<-80&&w0>=-80;F.wrS[i]=w1>-20&&w0<=-20}
const mf=X.mfi[i];if(mf!=null){F.mfiL[i]=mf<20;F.mfiS[i]=mf>80}
if(A.e20[i]!=null){F.keltL[i]=x.c>A.e20[i]+2*at;F.keltS[i]=x.c<A.e20[i]-2*at}
F.haL[i]=X.ha[i]===1;F.haS[i]=X.ha[i]===-1}
if(i>=22&&A.va[i-3]!=null){const d=x.c-k[i-3].c,vv=(x.v+p1.v+p2.v)/3;if(vv>=2*A.va[i-3]){F.panL[i]=d<=-3*at;F.fomS[i]=d>=3*at}}
if(i>=5){let r=0,g=0;for(let q=i;q>i-5;q--){if(k[q].c<k[q].o)r++;else if(k[q].c>k[q].o)g++}F.strL[i]=r===5;F.strS[i]=g===5}
if(x.c>0){const st=Math.pow(10,Math.floor(Math.log10(x.c))-1)*5;const lvD=Math.floor(x.c/st)*st,lvU=Math.ceil(x.c/st)*st;F.rndL[i]=lvD>0&&x.l<=lvD+0.1*at&&x.l>=lvD-0.5*at&&x.c>lvD;F.rndS[i]=x.h>=lvU-0.1*at&&x.h<=lvU+0.5*at&&x.c<lvU}
if(A.fng){const fv=A.fng[i];F.fngL[i]=fv!=null&&fv<20;F.fngS[i]=fv!=null&&fv>80}
{const ql=jl-1,qh=jh-1;if(ql>=0&&i-pl[ql]<=50){const lv=k[pl[ql]].l;F.swpL[i]=x.l<lv&&x.c>lv}if(qh>=0&&i-ph[qh]<=50){const hv=k[ph[qh]].h;F.swpS[i]=x.h>hv&&x.c<hv}
if(ql>=0&&qh>=0){const a=pl[ql],b=ph[qh];if(i-Math.min(a,b)<=100){const H=k[b].h,Lw=k[a].l,R=H-Lw;if(R>=3*at){if(b>a){const f5=H-0.5*R,f6=H-0.618*R,f7=H-0.786*R;F.fibL[i]=x.l<=f5&&x.l>=f7&&x.c>f6}else{const f5=Lw+0.5*R,f6=Lw+0.618*R,f7=Lw+0.786*R;F.fibS[i]=x.h>=f5&&x.h<=f7&&x.c<f6}}}}}
if(i>=4){let gL=false,gS=false;for(let j=i-2;j>=Math.max(1,i-20)&&!(gL&&gS);j--){const a=k[j-1],b=k[j+1];if(!gL&&b.l-a.h>=0.3*at){const bot=a.h,top=b.l;let ok=true;for(let t=j+2;t<i;t++)if(k[t].c<bot){ok=false;break}if(ok&&x.l<=top&&x.l>=bot-0.2*at&&x.c>top)gL=true}
if(!gS&&a.l-b.h>=0.3*at){const top=a.l,bot=b.h;let ok=true;for(let t=j+2;t<i;t++)if(k[t].c>top){ok=false;break}if(ok&&x.h>=bot&&x.h<=top+0.2*at&&x.c<bot)gS=true}}F.fvgL[i]=gL;F.fvgS[i]=gS}
if(i>=8){let okL=false,okS=false;for(let bI=i-4;bI>=Math.max(1,i-30)&&!(okL&&okS);bI--){const c0=k[bI],ab=A.atr[bI];if(ab==null)continue;let mx=-Infinity,mn=Infinity;for(let t=bI+1;t<=bI+3;t++){if(k[t].c>mx)mx=k[t].c;if(k[t].c<mn)mn=k[t].c}
if(!okL&&c0.c<c0.o&&mx-c0.h>=1.5*ab){let alive=true;for(let t=bI+4;t<i;t++)if(k[t].c<c0.l){alive=false;break}if(alive&&x.l<=c0.h&&x.c>c0.h&&x.l>=c0.l-0.2*at)okL=true}
if(!okS&&c0.c>c0.o&&c0.l-mn>=1.5*ab){let alive=true;for(let t=bI+4;t<i;t++)if(k[t].c>c0.h){alive=false;break}if(alive&&x.h>=c0.l&&x.c<c0.l&&x.h<=c0.h+0.2*at)okS=true}}F.obL[i]=okL;F.obS[i]=okS}}}
for(let i=2;i<n;i++){const r=A.r[i];F.rsi30[i]=r!=null&&r<30;F.rsi40[i]=r!=null&&r<40;F.rsi70[i]=r!=null&&r>70;F.rsi60[i]=r!=null&&r>60;
const q=x=>x==null?null:Math.round(x*1e6)/1e6;const K=q(A.K[i]),D=q(A.D[i]),K1=q(A.K[i-1]),D1=q(A.D[i-1]),kd=K!=null&&D!=null&&K1!=null&&D1!=null;F.stoch[i]=kd&&K1<=D1&&K>D&&Math.min(K1,D1)<20;F.stochS[i]=kd&&K1>=D1&&K<D&&Math.max(K1,D1)>80;
const h=A.hist[i],h1=A.hist[i-1],h2=A.hist[i-2],hh=h!=null&&h1!=null&&h2!=null;F.macdTurn[i]=hh&&h1<0&&h>h1&&h1<=h2;F.macdTurnS[i]=hh&&h1>0&&h<h1&&h1>=h2;
const ms=A.macd[i]!=null&&A.sig[i]!=null;F.macdUp[i]=ms&&A.macd[i]>A.sig[i];F.macdDn[i]=ms&&A.macd[i]<A.sig[i];
const d1=divAt(k,A.r,A.pv,i),d2=divAt(k,A.macd,A.pv,i);F.rsiDiv[i]=!!d1.bull;F.rsiDivS[i]=!!d1.bear;F.macdDiv[i]=!!d2.bull;F.macdDivS[i]=!!d2.bear;
F.bbLow[i]=A.bbL[i]!=null&&k[i].l<A.bbL[i];F.bbHigh[i]=A.bbU[i]!=null&&k[i].h>A.bbU[i];
const e50=A.e50[i];F.aboveE50[i]=e50!=null&&k[i].c>e50;F.belowE50[i]=e50!=null&&k[i].c<e50;
const ee=A.e20[i]!=null&&e50!=null;F.e20e50[i]=ee&&A.e20[i]>e50;F.e20e50S[i]=ee&&A.e20[i]<e50;
const mm=A.m7[i]!=null&&A.m25[i]!=null;F.ma[i]=mm&&A.m7[i]>A.m25[i];F.maS[i]=mm&&A.m7[i]<A.m25[i];
F.vol[i]=A.va[i-1]!=null&&k[i].v>=1.5*A.va[i-1];const om=A.obvM[i]!=null;F.obv[i]=om&&A.obv[i]>A.obvM[i];F.obvS[i]=om&&A.obv[i]<A.obvM[i];
F.htf[i]=A.htfUp[i]===true;F.htfS[i]=A.htfUp[i]===false;
const vb=A.va[i-1]!=null&&k[i].v>=1.5*A.va[i-1];F.volUp[i]=vb&&k[i].c>k[i].o;F.volDn[i]=vb&&k[i].c<k[i].o;const d3=divAt(k,A.obv,A.pv,i);F.obvDiv[i]=!!d3.bull;F.obvDivS[i]=!!d3.bear;
const ts=A.tsF[i]!=null&&A.tsS[i]!=null;F.tsmom[i]=ts&&A.tsF[i]>A.tsS[i];F.tsmomS[i]=ts&&A.tsF[i]<A.tsS[i];
const q2=A.r2[i]!=null&&A.m200[i]!=null;F.rsi2[i]=q2&&A.r2[i]<=10&&k[i].c>A.m200[i];F.rsi2S[i]=q2&&A.r2[i]>=90&&k[i].c<A.m200[i];
if(i>=20){let hh=-Infinity,ll=Infinity;for(let j=i-20;j<i;j++){hh=Math.max(hh,k[j].h);ll=Math.min(ll,k[j].l)}F.donch[i]=k[i].c>hh;F.donchS[i]=k[i].c<ll}
if(i>=55){let hh=-Infinity,ll=Infinity;for(let j=i-55;j<i;j++){if(k[j].h>hh)hh=k[j].h;if(k[j].l<ll)ll=k[j].l}F.donch55[i]=k[i].c>hh;F.donch55S[i]=k[i].c<ll}
if(i>=50&&A.adx[i]!=null&&A.adx[i]<20){let hh=-Infinity,ll=Infinity;for(let j=i-50;j<i;j++){if(k[j].h>hh)hh=k[j].h;if(k[j].l<ll)ll=k[j].l}const w=hh-ll;if(w>0){F.boxL[i]=k[i].c<=ll+0.15*w;F.boxS[i]=k[i].c>=hh-0.15*w}}
if(A.e20[i]!=null&&e50!=null){F.pullE20[i]=A.e20[i]>e50&&k[i].l<=A.e20[i]&&k[i].c>A.e20[i];F.pullE20S[i]=A.e20[i]<e50&&k[i].h>=A.e20[i]&&k[i].c<A.e20[i]}
let sq=false;for(let j=Math.max(0,i-5);j<i;j++)if(A.bwr[j]!=null&&A.bwr[j]<=0.2){sq=true;break}F.squeeze[i]=sq&&A.bbU[i]!=null&&k[i].c>A.bbU[i];F.squeezeS[i]=sq&&A.bbL[i]!=null&&k[i].c<A.bbL[i];
const fp=A.fundP[i],fr=A.fund[i];F.fundLo[i]=fp!=null&&fp<=0.1&&fr<0.0001;F.fundHi[i]=fp!=null&&fp>=0.9&&fr>0.0001;if(A.tshP){const tp=A.tshP[i],cv=A.cvd[i];F.takerHi[i]=tp!=null&&tp>=0.8;F.takerLo[i]=tp!=null&&tp<=0.2;F.cvdUp[i]=cv!=null&&cv>=0.03;F.cvdDn[i]=cv!=null&&cv<=-0.03}if(A.btcUp){F.btcUp[i]=A.btcUp[i]===true;F.btcDn[i]=A.btcUp[i]===false}
const ct=new Date(k[i].t+(A.tfMs||0)),hr=ct.getUTCHours(),wd=ct.getUTCDay();if(A.hasSes){F.sesAsia[i]=hr>=0&&hr<8;F.sesEU[i]=hr>=7&&hr<15;F.sesUS[i]=hr>=13&&hr<21}F.wkday[i]=wd!==0&&wd!==6;
const am=A.atrM[i],ai=A.atr[i];if(am&&ai){F.atrLo[i]=ai<0.8*am;F.atrHi[i]=ai>1.3*am}}{const bpd=A.tfMs?864e5/A.tfMs:1,Y=Math.round(365*bpd),W=Math.max(1,Math.round(7*bpd)),c=A.c;if(n>Y+1){const mx=[],mn=[];for(let i=0;i<n;i++){while(mx.length&&k[mx[mx.length-1]].h<=k[i].h)mx.pop();mx.push(i);while(mn.length&&k[mn[mn.length-1]].l>=k[i].l)mn.pop();mn.push(i);while(mx[0]<=i-Y)mx.shift();while(mn[0]<=i-Y)mn.shift();if(i<Y)continue;const H=k[mx[0]].h,L=k[mn[0]].l;F.hi52L[i]=c[i]>=0.95*H;F.lo52S[i]=c[i]<=1.05*L;const r=c[i]/c[i-Y]-1;F.tsm12L[i]=r>0;F.tsm12S[i]=r<0}}
if(n>W+Y/2){const rw=new Float64Array(n).fill(NaN);for(let i=W;i<n;i++)rw[i]=c[i]/c[i-W]-1;const step=Math.max(1,Math.round(bpd)),win=Math.min(Y,n);for(let i=W+Math.round(Y/2);i<n;i++){let hi=0,lo=0,m=0;for(let j=i-Math.min(win,i-W);j<i;j+=step){if(isNaN(rw[j]))continue;m++;if(rw[j]<rw[i])lo++;else if(rw[j]>rw[i])hi++}if(m>=60){F.cmomL[i]=lo/m>=0.8;F.cmomS[i]=hi/m>=0.8}}}}
F.bearDiv=F.rsiDivS;return F}
const STOPS=[1,1.5,2,3],RRS=[1,1.5,2,3],H=200;
// outcomes for each (stopK, rr): +1 target first, -1 stop first (or both same bar), 0 unresolved
const TRH=300;
// confluence stop ("근거 겹침", sk code SKC): per bar, the stop distance in ATR from levels that line up below (long) / above (short) the entry:
// recent swing lows, the 100-bar low (bigger structure), high-volume price zones, the 0.618 retracement of the last leg; then kept off round numbers.
// Uses only candles up to bar i. Falls back to the nearest swing (0.25 ATR beyond) or 1.5 ATR. Distance clipped to 0.4~3 ATR.
const SKC=9,CF_MEMO=new WeakMap();
function conflD(k,A,L){const key=L?'L':'S';let m=CF_MEMO.get(A);if(m&&m[key])return m[key];const n=k.length,d=new Float64Array(n).fill(1.5),P=L?A.pv.lo:A.pv.hi,Q=L?A.pv.hi:A.pv.lo;let nodes=[],pi=0,qi=0;const seen=[],seenQ=[];
for(let i=1;i<n;i++){while(pi<P.length&&P[pi]+3<=i){seen.push(P[pi]);pi++}while(qi<Q.length&&Q[qi]+3<=i){seenQ.push(Q[qi]);qi++}
if(i%12===0&&i>=120){const lo0=Math.min(...k.slice(i-120,i).map(b=>b.l)),hi0=Math.max(...k.slice(i-120,i).map(b=>b.h)),B=30,w=(hi0-lo0)/B||1,h=new Float64Array(B);for(let j=i-120;j<i;j++){const b=k[j],tp=(b.h+b.l+b.c)/3;h[Math.min(B-1,Math.max(0,Math.floor((tp-lo0)/w)))]+=b.v||0}const mv=h.reduce((x,y)=>x+y,0)/B;nodes=[];for(let q=0;q<B;q++)if(mv>0&&h[q]>=1.5*mv)nodes.push(lo0+(q+0.5)*w)}
const a=A.atr[i];if(!a||i<60)continue;const e=k[i].c,inR=x=>L?(x<=e-0.4*a&&x>=e-3*a):(x>=e+0.4*a&&x<=e+3*a),lv=[];
for(let t=seen.length-1;t>=0&&i-seen[t]<=40;t--){const x=L?k[seen[t]].l:k[seen[t]].h;if(inR(x))lv.push([x,'pv'])}
{let x=L?Infinity:-Infinity;for(let j=Math.max(0,i-100);j<i;j++)x=L?Math.min(x,k[j].l):Math.max(x,k[j].h);if(inR(x))lv.push([x,'big'])}
for(const x of nodes)if(inR(x))lv.push([x,'vol']);
{const qe=seenQ.length?seenQ[seenQ.length-1]:-1;let ps=-1;for(let t=seen.length-1;t>=0;t--)if(seen[t]<qe){ps=seen[t];break}if(qe>=0&&ps>=0&&i-qe<=60){const lo=L?k[ps].l:k[qe].l,hi=L?k[qe].h:k[ps].h,x=L?hi-0.618*(hi-lo):lo+0.618*(hi-lo);if(hi>lo&&inR(x))lv.push([x,'fib'])}}
lv.sort((x,y)=>L?y[0]-x[0]:x[0]-y[0]);let edge=null;
for(const[x]of lv){const cl=lv.filter(z=>Math.abs(z[0]-x)<=0.3*a);if(new Set(cl.map(z=>z[1])).size>=2){const ex=L?Math.min(...cl.map(z=>z[0])):Math.max(...cl.map(z=>z[0]));edge=L?ex-0.25*a:ex+0.25*a;break}}
if(edge==null){const pv=lv.find(z=>z[1]==='pv');if(pv)edge=L?pv[0]-0.25*a:pv[0]+0.25*a}if(edge==null)continue;
const st=Math.pow(10,Math.floor(Math.log10(e))-2)*5;if(st>0){const R=L?Math.ceil(edge/st)*st:Math.floor(edge/st)*st;if(Math.abs(R-edge)<=0.3*a)edge=L?R-0.4*a:R+0.4*a}
d[i]=Math.min(3,Math.max(0.4,Math.abs(e-edge)/a))}
if(!m){m={};CF_MEMO.set(A,m)}m[key]=d;return d}
const skAt=(o,i)=>o.d?o.d[i]:o.sk;
// Fibonacci extension targets (rr code 101 = 1.272, 102 = 1.618 of the last finished swing leg), used with the confluence stop only.
// The leg is the last confirmed swing low -> swing high (long; mirrored for short) that finished within 60 bars. No leg, or a target
// closer than 1R or further than 5R from the entry: no trade on that bar.
const FXR=[101,102],isFx=rr=>rr>100,fxExt=rr=>rr===101?1.272:1.618,FX_MEMO=new WeakMap();
function fibT(k,A,L,ext){const key=(L?'L':'S')+ext;let m=FX_MEMO.get(A);if(m&&m[key])return m[key];const n=k.length,t=new Float64Array(n).fill(NaN),P=L?A.pv.lo:A.pv.hi,Q=L?A.pv.hi:A.pv.lo;let pi=0,qi=0;const seen=[],seenQ=[];
for(let i=1;i<n;i++){while(pi<P.length&&P[pi]+3<=i){seen.push(P[pi]);pi++}while(qi<Q.length&&Q[qi]+3<=i){seenQ.push(Q[qi]);qi++}
const qe=seenQ.length?seenQ[seenQ.length-1]:-1;if(qe<0||i-qe>60)continue;let ps=-1;for(let j=seen.length-1;j>=0;j--)if(seen[j]<qe){ps=seen[j];break}if(ps<0)continue;
const lo=L?k[ps].l:k[qe].l,hi=L?k[qe].h:k[ps].h;if(!(hi>lo))continue;t[i]=L?lo+ext*(hi-lo):hi-ext*(hi-lo)}
if(!m){m={};FX_MEMO.set(A,m)}m[key]=t;return t}
// prices of a plan at bar i for a strategy b (any stop/target code); rr = the real reward/risk of these prices, null when no target fits
function planPx(k,A,i,b,L){const a=A.atr[i];if(!a)return null;const e=k[i].c,skv=b.sk===SKC?conflD(k,A,L)[i]:b.sk,dist=skv*a,s=L?e-dist:e+dist;
if(isFx(b.rr)){const T=fibT(k,A,L,fxExt(b.rr))[i],rr=(L?T-e:e-T)/dist;if(!(rr>=1&&rr<=5))return{e,s,t:L?e+2*dist:e-2*dist,dist,rr:null,skv};return{e,s,t:T,dist,rr,skv}}
const rm=Math.abs(b.rr)||3;return{e,s,t:L?e+rm*dist:e-rm*dist,dist,rr:b.rr>0?b.rr:null,skv}}
function feeOf(o,k,A,fee,feeRs){if(!o.d)return feeRs[STOPS.indexOf(o.sk)];if(o._fr&&o._frf===fee)return o._fr;const n=k.length,a=new Float64Array(n);for(let i=0;i<n;i++)a[i]=A.atr[i]?2*fee*k[i].c/(o.d[i]*A.atr[i]):0;o._fr=a;o._frf=fee;return a}
function outcomes(k,A,dir='L',opts={}){const n=k.length,P=[],L=dir!=='S';for(const sk of STOPS)for(const rr of RRS){const res=new Int8Array(n),ex=new Int32Array(n);for(let i=0;i<n-1;i++){const a=A.atr[i];if(a==null){ex[i]=i+1;continue}const e=k[i].c,sp=L?e-sk*a:e+sk*a,tp=L?e+rr*sk*a:e-rr*sk*a;let j=i+1,r=0;for(;j<n&&j<=i+H;j++){if(L?k[j].l<=sp:k[j].h>=sp){r=-1;break}if(L?k[j].h>=tp:k[j].l<=tp){r=1;break}}res[i]=r;ex[i]=r?j:i+1}P.push({sk,rr,res,ex})}
{const D=conflD(k,A,L);for(const rr of RRS){const res=new Int8Array(n),ex=new Int32Array(n);for(let i=0;i<n-1;i++){const a=A.atr[i];if(a==null){ex[i]=i+1;continue}const e=k[i].c,dd=D[i]*a,sp=L?e-dd:e+dd,tp=L?e+rr*dd:e-rr*dd;let j=i+1,r=0;for(;j<n&&j<=i+H;j++){if(L?k[j].l<=sp:k[j].h>=sp){r=-1;break}if(L?k[j].h>=tp:k[j].l<=tp){r=1;break}}res[i]=r;ex[i]=r?j:i+1}P.push({sk:SKC,rr,res,ex,d:D})}
for(const rr of FXR){const T=fibT(k,A,L,fxExt(rr)),res=new Int8Array(n),ex=new Int32Array(n),rv=new Float64Array(n);for(let i=0;i<n-1;i++){const a=A.atr[i];if(a==null||!(T[i]>0)){ex[i]=i+1;continue}const e=k[i].c,dd=D[i]*a,sp=L?e-dd:e+dd,tp=T[i],R0=(L?tp-e:e-tp)/dd;if(!(R0>=1&&R0<=5)){ex[i]=i+1;continue}let j=i+1,r=0;for(;j<n&&j<=i+H;j++){if(L?k[j].l<=sp:k[j].h>=sp){r=-1;break}if(L?k[j].h>=tp:k[j].l<=tp){r=1;break}}res[i]=r;ex[i]=r?j:i+1;rv[i]=r>0?R0:-1}P.push({sk:SKC,rr,res,ex,rv,d:D})}}
// trend following: no target, stop trails the best price since entry by the same ATR distance; time exit after TRH bars
if(opts.trail)for(const sk of STOPS){const res=new Int8Array(n),ex=new Int32Array(n),rv=new Float64Array(n);for(let i=0;i<n-1;i++){const a=A.atr[i];if(a==null){ex[i]=i+1;continue}const e=k[i].c,r=sk*a;let st=L?e-r:e+r,bx=e,j=i+1,x=null;
for(;j<n&&j<=i+TRH;j++){const b=k[j];if(L?b.l<=st:b.h>=st){x=L?Math.min(st,b.o):Math.max(st,b.o);break}if(L){if(b.h>bx)bx=b.h;st=Math.max(st,bx-r)}else{if(b.l<bx)bx=b.l;st=Math.min(st,bx+r)}}
if(x==null&&j===i+TRH+1){j=i+TRH;x=k[j].c}if(x==null){ex[i]=i+1;continue}const R=L?(x-e)/r:(e-x)/r;rv[i]=R;res[i]=R>0?1:-1;ex[i]=j}P.push({sk,rr:0,res,ex,rv})}
// partial: take half at 1R and move the stop to entry, the other half goes for rr (encoded as rr<0)
if(opts.trail)for(const sk of STOPS)for(const rr of[2,3]){const res=new Int8Array(n),ex=new Int32Array(n),rv=new Float64Array(n);for(let i=0;i<n-1;i++){const a=A.atr[i];if(a==null){ex[i]=i+1;continue}const e=k[i].c,r=sk*a,t1=L?e+r:e-r,tp=L?e+rr*r:e-rr*r;let st=L?e-r:e+r,half=false,j=i+1,R=null;
for(;j<n&&j<=i+H;j++){const b=k[j];if(L?b.l<=st:b.h>=st){R=half?0.5:-1;break}if(!half){if(L?b.h>=t1:b.l<=t1){half=true;st=e;if(L?b.h>=tp:b.l<=tp){R=0.5+0.5*rr;break}}}else if(L?b.h>=tp:b.l<=tp){R=0.5+0.5*rr;break}}
if(R==null&&half&&j===i+H+1){j=i+H;R=0.5+0.5*(L?(k[j].c-e):(e-k[j].c))/r}if(R==null){ex[i]=i+1;continue}rv[i]=R;res[i]=R>0?1:-1;ex[i]=j}P.push({sk,rr:-rr,res,ex,rv})}
// funding: a long pays (a short receives) the sum of funding rates while the trade is open, in R of the stop distance
if(A.cf){const cf=A.cf,sg=L?1:-1;for(const o of P){const rv=o.rv||new Float64Array(n);for(let i=0;i<n-1;i++){const r=o.res[i];if(!r)continue;const a=A.atr[i];const base=o.rv?o.rv[i]:(r>0?o.rr:-1);rv[i]=a?base-sg*(cf[o.ex[i]]-cf[i])*k[i].c/(skAt(o,i)*a):base}o.rv=rv}}return P}
const RV=(o,i,r)=>o.rv?o.rv[i]:(r>0?o.rr:-1);
function walk(mask,o,from,to,feeR){let w=0,l=0,sumR=0,i=from;while(i<to){if(!mask[i]||!o.res[i]){i++;continue}const r=o.res[i];const fr=feeR[i];if(r>0)w++;else l++;sumR+=RV(o,i,r)-fr;i=o.ex[i]+1}return{w,l,n:w+l,wr:w+l?w/(w+l):0,ev:w+l?sumR/(w+l):0}}
function walkIdx(idx,o,from,to,feeR){let w=0,l=0,sumR=0,next=from;for(let p=0;p<idx.length;p++){const i=idx[p];if(i<next)continue;if(i>=to)break;const r=o.res[i];if(!r)continue;const fr=feeR[i];if(r>0)w++;else l++;sumR+=RV(o,i,r)-fr;next=o.ex[i]+1}return{w,l,n:w+l,wr:w+l?w/(w+l):0,ev:w+l?sumR/(w+l):0}}
function searchPlain(k,A,fee,dir='L',opts={}){const n=k.length,start=110,end=n-1,split=Math.floor(start+(end-start)*0.7);if(end-start<200)return{ok:false,reason:'short',n,dir};
const ids=featIds(dir,A);const F=A.F;const O=outcomes(k,A,dir);
const feeRs=STOPS.map(sk=>{const a=new Float64Array(n);for(let i=0;i<n;i++)a[i]=A.atr[i]?2*fee*k[i].c/(sk*A.atr[i]):9;return a});
const combos=[];for(let a=0;a<ids.length;a++){combos.push([ids[a]]);for(let b=a+1;b<ids.length;b++){combos.push([ids[a],ids[b]]);for(let c=b+1;c<ids.length;c++)combos.push([ids[a],ids[b],ids[c]])}}
const minTrain=opts.minTrain||30;const out=[];const mask=new Uint8Array(n);const rg=opts.regime;
for(const cb of combos){let any=0;for(let i=0;i<n;i++){let m=rg&&A.reg[i]!==rg?0:1;if(m)for(const id of cb)if(!F[id][i]){m=0;break}mask[i]=m;any+=m}if(any<minTrain)continue;const idx=[];for(let i=start;i<end;i++)if(mask[i])idx.push(i);if(idx.length<minTrain)continue;
for(let p=0;p<O.length;p++){const o=O[p];const fr=feeOf(o,k,A,fee,feeRs);const tr=walkIdx(idx,o,start,split,fr);if(tr.n<minTrain||tr.ev<=0)continue;const te=walkIdx(idx,o,split,end,fr);out.push({cb,sk:o.sk,rr:o.rr,tr,te,dir})}}
return{ok:true,list:out,split,start,end,n,dir,regime:rg||null,trainBars:split-start,testBars:end-split}}
function search(k,A,fee,dir='L',opts={}){const n=k.length,start=110,end=n-1,split=Math.floor(start+(end-start)*0.7);if(end-start<200)return{ok:false,reason:'short',n,dir};
const ids=featIds(dir,A);const F=A.F;const O=outcomes(k,A,dir);
const feeRs=STOPS.map(sk=>{const a=new Float64Array(n);for(let i=0;i<n;i++)a[i]=A.atr[i]?2*fee*k[i].c/(sk*A.atr[i]):9;return a});
const minTrain=opts.minTrain||30;const out=[];const rg=opts.regime;
// bitset version of the same combo scan: a combo's rows are the AND of its features' rows (and the regime); counts only shrink when a feature is added,
// so a single or pair under minTrain can skip every larger combo that contains it. Same combos, same order, same results as the plain scan.
const NW=(n+31)>>>5,BS=ids.map(id=>{const f=F[id],b=new Uint32Array(NW);for(let i=0;i<n;i++)if(f[i]&&!(rg&&A.reg[i]!==rg))b[i>>>5]|=1<<(i&31);return b});
const pc=x=>{x=x-((x>>>1)&0x55555555);x=(x&0x33333333)+((x>>>2)&0x33333333);return(((x+(x>>>4))&0x0F0F0F0F)*0x01010101)>>>24};const cnt=b=>{let c=0;for(let w=0;w<NW;w++)if(b[w])c+=pc(b[w]);return c};
const tryCb=(cb,b)=>{const idx=[];for(let w=start>>>5;w<NW;w++){let x=b[w];while(x){const t=x&-x,i=(w<<5)+(31-Math.clz32(t));x^=t;if(i>=start&&i<end)idx.push(i)}}if(idx.length<minTrain)return;
for(let p=0;p<O.length;p++){const o=O[p];const fr=feeOf(o,k,A,fee,feeRs);const tr=walkIdx(idx,o,start,split,fr);if(tr.n<minTrain||tr.ev<=0)continue;const te=walkIdx(idx,o,split,end,fr);out.push({cb,sk:o.sk,rr:o.rr,tr,te,dir})}};
const m2=new Uint32Array(NW),m3=new Uint32Array(NW);
for(let a=0;a<ids.length;a++){const A1=BS[a];if(cnt(A1)<minTrain)continue;tryCb([ids[a]],A1);for(let b=a+1;b<ids.length;b++){const B1=BS[b];for(let w=0;w<NW;w++)m2[w]=A1[w]&B1[w];if(cnt(m2)<minTrain)continue;tryCb([ids[a],ids[b]],m2);for(let c=b+1;c<ids.length;c++){const C1=BS[c];for(let w=0;w<NW;w++)m3[w]=m2[w]&C1[w];if(cnt(m3)<minTrain)continue;tryCb([ids[a],ids[b],ids[c]],m3)}}}
return{ok:true,list:out,split,start,end,n,dir,regime:rg||null,trainBars:split-start,testBars:end-split}}

// ---- long learning: anchored walk-forward over LK chronological pieces ----
const LK=6,LREG=[null,'trend','range'];
const MKN={up:'상승장',down:'하락장',side:'횡보장'};
function mkType(k,tf){const n=k.length,bpd=TF_MS[tf]?86400000/TF_MS[tf]:1,sh=TF_MS[tf]&&TF_MS[tf]<9e5,th=sh?0.07:0.2,lb=Math.round((sh?14:90)*bpd),out=new Array(n).fill(null);for(let i=lb;i<n;i++){const r=k[i].c/k[i-lb].c-1;out[i]=r>=th?'up':r<=-th?'down':'side'}return out}
// strict: every market type where the rule traded 10+ times must be positive, and it must have traded 10+ times in at least two of them
const MK_N=10;function mkPass(m){if(!m)return false;let seen=0;for(const t of['up','down','side']){const q=m[t];if(q&&q.n>=MK_N){seen++;if(!(q.ev>0))return false}}return seen>=2}
function mkTally(idx,o,from,to,feeR,lim,mk,acc){let next=from;for(let p=lbound(idx,from);p<idx.length;p++){const i=idx[p];if(i<next)continue;if(i>=to)break;const r=o.res[i];if(!r||o.ex[i]>lim)continue;const t=mk[i]||'side',q=acc[t]||(acc[t]={n:0,w:0,s:0});q.n++;if(r>0)q.w++;q.s+=RV(o,i,r)-feeR[i];next=o.ex[i]+1}return acc}
const isect=(a,b)=>{const o=[];let i=0,j=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){o.push(a[i]);i++;j++}else if(a[i]<b[j])i++;else j++}return o};
const lbound=(a,x)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m]<x)lo=m+1;else hi=m}return lo};
function walkSeg(idx,p0,o,from,to,feeR,lim){let w=0,l=0,s=0,q=0,next=from;for(let p=p0;p<idx.length;p++){const i=idx[p];if(i<next)continue;if(i>=to)break;const r=o.res[i];if(!r||o.ex[i]>lim)continue;const fr=feeR[i];if(r>0)w++;else l++;const v=RV(o,i,r)-fr;s+=v;q+=v*v;next=o.ex[i]+1}return{w,l,s,q}}
function* learnGen(k,A,fee,dir,opts={}){const LK=opts.lk||6;const n=k.length,start=210,end=opts.end||n-1;if(end-start<LK*120)return{ok:false,reason:'short',n};
const B=[];for(let j=0;j<=LK;j++)B.push(Math.floor(start+(end-start)*j/LK));
const ids=featIds(dir,A);const F=A.F;
const O=opts.O||outcomes(k,A,dir);yield 0.08;
const feeRs=STOPS.map(sk=>{const a=new Float64Array(n);for(let i=0;i<n;i++)a[i]=A.atr[i]?2*fee*k[i].c/(sk*A.atr[i]):9;return a});
const base={};for(const id of ids){const a=[];for(let i=start;i<end;i++)if(F[id][i])a.push(i);base[id]=a}
const regIdx=r=>{const a=[];for(let i=start;i<end;i++)if(A.reg[i]===r)a.push(i);return a};const RI={trend:regIdx('trend'),range:regIdx('range')};
const combos=[];for(let a=0;a<ids.length;a++){combos.push([ids[a]]);for(let b=a+1;b<ids.length;b++){combos.push([ids[a],ids[b]]);for(let c=b+1;c<ids.length;c++)combos.push([ids[a],ids[b],ids[c]])}}
const W=LK-2,sel=Array.from({length:W},()=>({c:0,n:0,s:0}));const surv=[];let tested=0;const pairC=new Map();
for(let ci=0;ci<combos.length;ci++){const cb=combos[ci];let ix;if(cb.length===1)ix=base[cb[0]];else if(cb.length===2){ix=isect(base[cb[0]],base[cb[1]]);pairC.set(cb.join(),ix)}else{const pr=pairC.get(cb[0]+','+cb[1])||isect(base[cb[0]],base[cb[1]]);ix=pr.length<30?pr:isect(pr,base[cb[2]])}
if(ix.length>=30)for(const rg of LREG){const idx=rg?isect(ix,RI[rg]):ix;if(idx.length<30)continue;const P=B.map(b=>lbound(idx,b));
for(const o of O){const fr=feeOf(o,k,A,fee,feeRs);const sg=[];for(let j=0;j<LK;j++)sg.push(walkSeg(idx,P[j],o,B[j],B[j+1],fr,end));tested++;
let cw=sg[0].w+sg[1].w,cl=sg[0].l+sg[1].l,cs=sg[0].s+sg[1].s,allSel=true,pass=0,lastPass=false;const on={w:0,l:0,s:0,q:0},win=[];
for(let j=2;j<LK;j++){const t=sg[j],tn=t.w+t.l,picked=cw+cl>=30&&cs>0;if(picked){const q=sel[j-2];q.c++;q.n+=tn;q.s+=t.s;on.w+=t.w;on.l+=t.l;on.s+=t.s;on.q+=t.q}else allSel=false;const ok=picked&&tn>=3&&t.s>0;if(ok)pass++;if(j===LK-1)lastPass=ok;win.push(tn?[tn,+(t.s/tn).toFixed(3)]:[0,null]);cw+=t.w;cl+=t.l;cs+=t.s}
const on_n=on.w+on.l;if(allSel&&pass>=W-1&&lastPass&&on_n>=CONF_N&&on.s>0){const aw=sg.reduce((x,t)=>x+t.w,0),al=sg.reduce((x,t)=>x+t.l,0),as=sg.reduce((x,t)=>x+t.s,0);
const wr=on.w/on_n,ev=on.s/on_n,score=ev-Math.sqrt(Math.max(0,on.q/on_n-ev*ev)/on_n);let mk=null;if(score>0&&opts.mk){const acc={};for(let j=2;j<LK;j++)mkTally(idx,o,B[j],B[j+1],fr,end,opts.mk,acc);mk={};for(const t in acc){const q=acc[t];mk[t]={n:q.n,wr:+(q.w/q.n).toFixed(3),ev:+(q.s/q.n).toFixed(3)}}if(!mkPass(mk))continue}
if(score>0)surv.push({cb,reg:rg,sk:o.sk,rr:o.rr,score:+score.toFixed(3),oos:{n:on_n,w:on.w,l:on.l,wr,ev},all:{n:aw+al,wr:aw/(aw+al),ev:as/(aw+al)},win,...(mk?{mk}:{})})}}}
if(ci%15===0)yield 0.08+0.92*ci/combos.length}
const seen=new Map();for(const x of surv){const sig=[x.sk,x.rr,x.reg,x.oos.w,x.oos.l,x.all.n].join();const p=seen.get(sig);if(!p||x.cb.length<p.cb.length)seen.set(sig,x)}
const sorted=[...seen.values()].sort((a,b)=>(b.score-a.score)||(b.oos.n-a.oos.n)),list=sorted.slice(0,40);const famTop={},famCnt={};for(const x of sorted){const fs=new Set(x.cb.map(id=>FAM_OF[id]).filter(f=>f!=null));for(const f of fs){famCnt[f]=(famCnt[f]||0)+1;const a=famTop[f]||(famTop[f]=[]);if(a.length<5)a.push(x)}}
return{ok:true,dir,tested,survived:seen.size,list,famTop,famCnt,...(opts.mk?{strict:true,lk:LK}:{}),sel:sel.map(q=>q.n?{c:q.c,n:q.n,ev:+(q.s/q.n).toFixed(3)}:{c:q.c,n:0,ev:null}),from:k[start].t,to:k[end].t,bars:n,pieces:B.slice(1).map(b=>k[Math.min(b,n-1)].t)}}
// hidden recent part: learn without it, then use the page's own rule (best-scored matching survivor) bar by bar on it
function holdoutSim(k,A,fee,dir,list,O,from,to,mk){const by={},os=[];let w=0,l=0,s=0,i=from;while(i<to){let x=null;for(const c of list)if((c.reg==null||c.reg===A.reg[i])&&c.cb.every(id=>A.F[id][i])){x=c;break}
if(!x||!A.atr[i]){i++;continue}const o=O.find(q=>q.sk===x.sk&&q.rr===x.rr);const r=o.res[i];if(!r){i++;continue}const fr=2*fee*k[i].c/(skAt(o,i)*A.atr[i]),v=RV(o,i,r)-fr;if(r>0)w++;else l++;s+=v;os.push(o);if(mk){const t=mk[i]||'side',q=by[t]||(by[t]={n:0,w:0,s:0});q.n++;if(r>0)q.w++;q.s+=v}i=o.ex[i]+1}
const n=w+l,res={n,w,l,wr:n?w/n:0,ev:n?s/n:0};Object.defineProperty(res,'os',{value:os,enumerable:false});if(mk){res.mk={};for(const t in by){const q=by[t];res.mk[t]={n:q.n,wr:+(q.w/q.n).toFixed(3),ev:+(q.s/q.n).toFixed(3)}}}return res}
// chance check: how often do random entries in the same recent period, with the same stop/target styles and the same number of trades, do at least as well
function chanceP(k,A,fee,h,from,to,M=400){if(!h||!h.n||!h.os||!h.os.length)return null;const pool=new Map();for(const o of h.os){if(pool.has(o))continue;const v=[];for(let i=from;i<to;i++){const r=o.res[i];if(!r||!A.atr[i])continue;v.push(RV(o,i,r)-2*fee*k[i].c/(skAt(o,i)*A.atr[i]))}pool.set(o,v)}
let sd=12345;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};let ge=0;for(let m=0;m<M;m++){let t=0;for(const o of h.os){const v=pool.get(o);if(!v.length)return null;t+=v[Math.floor(rnd()*v.length)]}if(t/h.n>=h.ev-1e-12)ge++}return +((ge+1)/(M+1)).toFixed(3)}
const HOLD=0.15;
function* learnFullGen(k,A,fee,dir,opts={}){const go={lk:opts.lk,mk:opts.mk};const O=outcomes(k,A,dir,{trail:true});const sc=function*(g,a,b){let r;for(;;){r=g.next();if(r.done)return r.value;yield a+(b-a)*r.value}};
const main=yield* sc(learnGen(k,A,fee,dir,{O,...go}),0,0.6);if(!main.ok)return main;delete main.famTop;const n=k.length,end=n-1,cut=Math.floor(210+(end-210)*(1-HOLD));
const part=yield* sc(learnGen(k,A,fee,dir,{O,end:cut,...go}),0.6,1);if(part.ok){const h=holdoutSim(k,A,fee,dir,part.list,O,cut,end,opts.mk);main.hold={...h,from:k[cut].t,to:k[end].t,survived:part.survived};{const cp=chanceP(k,A,fee,h,cut,end);if(cp!=null)main.hold.p=cp}{const fam={};const ids=new Set(featIds(dir,A));FAMS.forEach(([,fi],f)=>{if(!fi.some(id=>ids.has(id)))return;const top=part.famTop&&part.famTop[f]||[];const r=top.length?holdoutSim(k,A,fee,dir,top,O,cut,end):null;fam[f]={s:(main.famCnt&&main.famCnt[f])||0,h:r?{n:r.n,wr:+r.wr.toFixed(3),ev:+r.ev.toFixed(3)}:null}});main.fam=fam}
if(opts.cmp){const tid=trendId(A,dir,opts.tf);const fl=part.list.map(c=>({...c,cb:c.cb.includes(tid)?c.cb:c.cb.concat(tid)}));main.cmp={trend:tid,before:h,after:holdoutSim(k,A,fee,dir,fl,O,cut,end,opts.mk)}}}else main.hold=null;return main}
function trendId(A,dir,tf){const L=dir!=='S';return A.hasHtf?(L?'htf':'htfS'):(L?'aboveE50':'belowE50')}
function learnRun(k,A,fee,dir){const g=learnFullGen(k,A,fee,dir);let r;do{r=g.next()}while(!r.done);return r.value}
// a learned side is used only when the recent period it never saw had 20+ trades and averaged +0.1R or more
const HOLD_N=20,HOLD_EV=0.1,CONF_N=50,STRAT_V=7,CHANCE_P=0.2,STAR_P=0.05;const holdPass=h=>!!h&&h.n>=HOLD_N&&h.ev>=HOLD_EV&&(h.p==null||h.p<=CHANCE_P)&&(!h.mk||Object.values(h.mk).every(q=>q.n<MK_N||q.ev>0));
function learnedPick(Ls,A,i){if(!Ls||!Ls.ok)return{state:'nodata'};const h=Ls.hold;if(!holdPass(h))return{state:'none',holdBad:!!h&&h.n>=20,holdThin:!h||h.n<20};const now=Ls.list.filter(x=>x.oos.n>=CONF_N&&(x.reg==null||x.reg===A.reg[i])&&x.cb.every(id=>A.F[id]&&A.F[id][i])&&(!isFx(x.rr)||!A.k||(planPx(A.k,A,i,x,Ls.dir!=='S')||{}).rr!=null));if(!now.length)return{state:'none',learnedOnly:true};
const b=now[0];return{state:'good',count:now.length,best:{cb:b.cb,sk:b.sk,rr:b.rr,reg:b.reg,te:b.oos,tr:b.all,dir:Ls.dir,learned:true,win:b.win,hold:Ls.hold||null}}}
const rrTxt=(rr,sk,dir)=>isFx(rr)?`익절은 피보나치 ${fxExt(rr)} 확장 자리 (손익비는 그때그때 1:1~1:5)`:rr<0?`1R에서 절반 익절 후 손절을 본전으로, 나머지는 손익비 1:${-rr}`:rr?`손익비 1:${rr}`:`추세 따라가기(목표 없이 손절선을 ${dir==='S'?'최저가':'최고가'}${sk?` ${dir==='S'?'+':'−'} ATR×${sk}`:''}로 ${dir==='S'?'내림':'올림'})`;
const LOGIC_ID='d49d823fae';
// results learned by these earlier ids were made by the same learning code (only the rule for using them changed)
const LOGIC_SAME=['4f4e68606a','16b653c2b6','3bafe16ce3','781e798c8a','931407ea21','1190004920','ff59059d1e','eb39b8b136','930638d5a1','2e3022fbc5'];const sameLogic=id=>id===LOGIC_ID||LOGIC_SAME.includes(id);
const fin=x=>typeof x==='number'&&isFinite(x);
function lrnSideValid(s,dir){if(!s||typeof s!=='object')return null;if(s.ok!==true)return{ok:false,reason:'short',n:fin(s.n)?s.n:0};
const ids=new Set(featsOf(dir).map(f=>f[0]));if(!Array.isArray(s.list)||s.list.length>60)return null;const list=[];
for(const x of s.list){if(!x||!Array.isArray(x.cb)||!x.cb.length||x.cb.length>3||!x.cb.every(id=>ids.has(id)))return null;if(!(x.reg==null||x.reg==='trend'||x.reg==='range'))return null;if(x.sk===SKC?!(RRS.includes(x.rr)||FXR.includes(x.rr)):(!STOPS.includes(x.sk)||!(x.rr===0||RRS.includes(x.rr)||x.rr===-2||x.rr===-3)))return null;
const o=x.oos,a=x.all;if(!o||!a||![o.n,o.w,o.l,o.wr,o.ev,a.n,a.wr,a.ev,x.score].every(fin))return null;if(!Array.isArray(x.win)||x.win.length>8)return null;
const win=x.win.map(w=>Array.isArray(w)&&fin(w[0])?[w[0],fin(w[1])?w[1]:null]:[0,null]);
const mk=mkValid(x.mk);list.push({cb:x.cb.slice(),reg:x.reg||null,sk:x.sk,rr:x.rr,score:x.score,oos:{n:o.n,w:o.w,l:o.l,wr:o.wr,ev:o.ev},all:{n:a.n,wr:a.wr,ev:a.ev},win,...(mk?{mk}:{})})}
const fam={};if(s.fam&&typeof s.fam==='object')for(const f in s.fam){const fi=+f,v=s.fam[f];if(!Number.isInteger(fi)||fi<0||fi>=FAMS.length||!v||!fin(v.s))continue;const h=v.h&&[v.h.n,v.h.wr,v.h.ev].every(fin)?{n:v.h.n,wr:v.h.wr,ev:v.h.ev}:null;fam[fi]={s:v.s,h}}
const sel=Array.isArray(s.sel)?s.sel.slice(0,8).map(q=>({c:fin(q&&q.c)?q.c:0,n:fin(q&&q.n)?q.n:0,ev:fin(q&&q.ev)?q.ev:null})):[];
const h=s.hold;const hold=h&&[h.n,h.w,h.l,h.wr,h.ev,h.from,h.to].every(fin)?{n:h.n,w:h.w,l:h.l,wr:h.wr,ev:h.ev,from:h.from,to:h.to,survived:fin(h.survived)?h.survived:0}:null;if(hold){if(fin(h.p)&&h.p>=0&&h.p<=1)hold.p=h.p;const m=mkValid(h.mk);if(m)hold.mk=m}
return{ok:true,dir,tested:fin(s.tested)?s.tested:0,survived:fin(s.survived)?s.survived:list.length,list,sel,hold,...(Object.keys(fam).length?{fam}:{}),...(s.strict===true?{strict:true,lk:fin(s.lk)?s.lk:LK}:{})}}
function mkValid(m){if(!m||typeof m!=='object')return null;const o={};for(const t of['up','down','side']){const q=m[t];if(q&&[q.n,q.wr,q.ev].every(fin))o[t]={n:q.n,wr:q.wr,ev:q.ev}}return Object.keys(o).length?o:null}
function lrnValid(o){if(!o||typeof o!=='object')return null;if(typeof o.sym!=='string'||!/^[A-Z0-9_.-]{2,20}$/.test(o.sym)||!TF_MS[o.tf])return null;if(![o.at,o.fee,o.bars,o.from,o.to].every(fin)||!o.sides)return null;
const L=lrnSideValid(o.sides.L,'L'),Sx=lrnSideValid(o.sides.S,'S');if(!L||!Sx)return null;const lg=typeof o.logic==='string'&&/^[A-Za-z0-9_]{1,40}$/.test(o.logic)?o.logic:'';
return{v:1,logic:lg,sv:Number.isInteger(o.sv)&&o.sv>0&&o.sv<1000?o.sv:1,hasFund:!!o.hasFund,sym:o.sym,tf:o.tf,at:o.at,fee:o.fee,bars:o.bars,from:o.from,to:o.to,hasHtf:!!o.hasHtf,sides:{L,S:Sx}}}
// candles from Binance's public market data, newest backwards, 1000 per request
// short timeframes: only recent days (1m since 2017 is millions of candles), with a 14-day market-type window
const DEEP_DAYS={'15m':730,'5m':183,'1m':60};const SHORT_TF=['5m','1m'];
const LPAGES={'1m':60,'5m':53,'15m':36,'1h':27,'4h':7,'1d':4};
const BHOSTS=['https://api.binance.com','https://data-api.binance.vision'];
async function binancePaged(fetchFn,h,sym,tf,pages,onp,stopped,gap=150){let all=[],end=null;for(let p=0;p<pages;p++){if(stopped&&stopped())throw new Error('stop');const u=`${h}/api/v3/klines?symbol=${encodeURIComponent(sym)}&interval=${tf}&limit=1000${end?`&endTime=${end}`:''}`;
const r=await fetchFn(u);if(!r.ok)throw Object.assign(new Error(r.status===400?'종목 이름을 바이낸스에서 못 찾았어요.':'바이낸스 응답 '+r.status),{bad:r.status===400});
const j=await r.json();if(!Array.isArray(j)||!j.length)break;all=j.concat(all);end=j[0][0]-1;if(onp)onp(p+1,pages);if(j.length<1000)break;if(gap)await new Promise(r=>setTimeout(r,gap))}
const seen=new Set();const k=all.filter(x=>!seen.has(x[0])&&seen.add(x[0])).map(x=>{const o={t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]};if(x[9]!=null&&isFinite(+x[9]))o.tb=+x[9];return o}).sort((a,b)=>a.t-b.t);
if(k.length&&k[k.length-1].t+TF_MS[tf]>Date.now())k.pop();return k}
// many possible orders of the same kind of trades: shuffle wins and losses and see how bad a run can get
function mcSim(wr,winR,lossR,risk,trades=100,runs=2000,seed=7){let sd=seed;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};const st=[],dd=[];let half=0,bust=0;
for(let r=0;r<runs;r++){let eq=1,pk=1,md=0,cur=0,mx=0,h=false;for(let t=0;t<trades;t++){if(rnd()<wr){eq*=1+risk*winR;cur=0}else{eq*=Math.max(0,1-risk*lossR);cur++;if(cur>mx)mx=cur}if(eq>pk)pk=eq;const d=1-eq/pk;if(d>md)md=d;if(eq<=0.5)h=true;if(eq<=0.001){bust++;break}}st.push(mx);dd.push(md);if(h)half++}
const q=(a,p)=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.floor(p*b.length))]};return{streak95:q(st,0.95),streakMax:Math.max(...st),dd95:q(dd,0.95),ddMed:q(dd,0.5),half:half/runs,bust:bust/runs,trades,runs}}
// funding rate history of the perpetual futures (every 8 hours). Optional: null when it can't be reached, then the funding conditions stay off.
const FHOSTS=['https://fapi.binance.com'];const FUND_FROM=Date.UTC(2019,8,10);
async function fetchFunding(fetchFn,sym,from,hosts=FHOSTS,stopped){for(const h of hosts){try{const out=[];let st=Math.max(from||FUND_FROM,FUND_FROM);for(let p=0;p<400;p++){if(stopped&&stopped())throw new Error('stop');const r=await fetchFn(`${h}/fapi/v1/fundingRate?symbol=${encodeURIComponent(sym)}&startTime=${st}&limit=1000`);if(!r.ok)throw new Error('funding '+r.status);const j=await r.json();if(!Array.isArray(j))throw new Error('funding');for(const x of j){const t=+x.fundingTime,v=+x.fundingRate;if(isFinite(t)&&isFinite(v)&&Math.abs(v)<0.05)out.push([t,v])}if(j.length<1000)break;st=+j[j.length-1].fundingTime+1}const seen=new Set();return out.filter(x=>!seen.has(x[0])&&seen.add(x[0])).sort((a,b)=>a[0]-b[0])}catch(e){if(e.message==='stop')throw e}}return null}
// crypto fear & greed index (daily, since 2018). Optional: null when it can't be reached, then those conditions stay off.
const FNG_URL='https://api.alternative.me/fng/?limit=0&format=json';
async function fetchFng(fetchFn,url=FNG_URL){try{const r=await fetchFn(url);if(!r.ok)return null;const j=await r.json();const d=j&&Array.isArray(j.data)?j.data:null;if(!d)return null;const out=d.map(x=>[+x.timestamp*1000,+x.value]).filter(x=>isFinite(x[0])&&isFinite(x[1])&&x[1]>=0&&x[1]<=100).sort((a,b)=>a[0]-b[0]);return out.length>100?out:null}catch(e){return null}}
async function fetchLongWith(fetchFn,sym,tf,pages,onp,stopped,hosts=BHOSTS){let last;for(const h of hosts){try{return await binancePaged(fetchFn,h,sym,tf,pages,onp,stopped)}catch(e){if(e.message==='stop'||e.bad)throw e;last=e}}throw last||new Error('연결 실패')}
// one learning item, in the exact shape the page stores and imports
function lrnItem(sym,tf,fee,k,A,sides){return lrnValid({logic:LOGIC_ID,sv:STRAT_V,hasFund:!!A.hasFund,sym,tf,at:Date.now(),fee,bars:k.length,from:k[0].t,to:k[k.length-1].t,hasHtf:A.hasHtf,sides})}
function dedupe(list){const seen=new Map();for(const x of list){const sig=[x.sk,x.rr,x.tr.w,x.tr.l,x.te.w,x.te.l].join();const o=seen.get(sig);if(!o||x.cb.length<o.cb.length)seen.set(sig,x)}return[...seen.values()]}
// best evidence for one side right now
function pickSide(R,A,i){if(!R||!R.ok)return{state:'nodata'};const now=dedupe(R.list).filter(x=>x.cb.every(id=>A.F[id][i]));if(!now.length)return{state:'none'};
const good=now.filter(x=>x.te.n>=10&&x.te.ev>0).sort((a,b)=>(b.te.ev-a.te.ev)||(b.te.wr-a.te.wr));if(good.length)return{state:'good',best:good[0],count:now.length};
const thin=now.filter(x=>x.te.n<10).sort((a,b)=>b.tr.ev-a.tr.ev);if(thin.length)return{state:'thin',best:thin[0],count:now.length};
return{state:'bad',best:now.sort((a,b)=>b.te.ev-a.te.ev)[0],count:now.length}}
function verdict(L,S){const nm={L:'롱',S:'숏'};if(L.state==='nodata'&&S.state==='nodata')return{side:null,kind:'hold',title:'판단 보류',text:'캔들이 부족해서 과거 시험을 못 했어요.'};
const ok=x=>x.state==='good';const strong=x=>ok(x)&&x.best.te.n>=20;
if(ok(L)&&ok(S)){const d=L.best.te.ev-S.best.te.ev;if(Math.abs(d)<0.05)return{side:null,kind:'hold',title:'판단 보류',text:'롱과 숏의 과거 기대값이 거의 같아요. 방향이 뚜렷하지 않아요.'};const w=d>0?'L':'S',o=d>0?S:L,x=d>0?L:S;if(!strong(x))return{side:w,kind:'hold',title:'판단 보류',text:`${nm[w]}이 조금 나아 보이지만 확인 구간 표본이 ${x.best.te.n}번뿐이에요.`};return{side:w,kind:'win',title:`${nm[w]} 우세`,text:`롱·숏 둘 다 과거에 이득이던 조건이 맞지만, ${nm[w]} 쪽 기대값이 더 높아요.`}}
for(const[w,x,o]of[['L',L,S],['S',S,L]])if(ok(x)&&!ok(o)){if(!strong(x))return{side:w,kind:'hold',title:'판단 보류',text:`${nm[w]} 쪽만 과거에 이득이던 조건이 맞지만, 확인 구간 표본이 ${x.best.te.n}번뿐이에요.`};return{side:w,kind:'win',title:`${nm[w]} 우세`,text:`지금은 ${nm[w]} 쪽만 과거에 이득이던 조건이 맞아요.`}}
if(L.holdFail&&S.holdFail)return{side:null,kind:'rest',title:'쉬기',text:'이 시간 단위는 롱·숏 모두 길게 학습한 조건이 학습에 안 쓴 최근 기간 시험을 통과하지 못했어요. 믿을 만한 자리가 없어요.'};
if(L.state==='thin'||S.state==='thin')return{side:null,kind:'hold',title:'판단 보류',text:(L.holdFail&&L.miss||S.holdFail&&S.miss)?'최근 캔들 시험에서는 이득이던 조건이 맞지만, 길게 학습한 조건이 학습에 안 쓴 최근 기간 시험을 통과하지 못했어요.':(L.miss||S.miss)?'최근 캔들 시험에서는 이득이던 조건이 맞지만, 길게 학습한 2~3년치에서는 살아남지 못한 조건이에요.':'지금 맞는 조합은 있지만 확인 구간 표본이 적어서 믿기 어려워요.'};
return{side:null,kind:'rest',title:'쉬기',text:L.state==='none'&&S.state==='none'?'지금은 롱·숏 모두 과거에 이득이던 조건이 아니에요.':'지금 맞는 조합은 확인 구간에서 롱·숏 모두 기대값이 마이너스였어요.'}}
// position math (isolated margin, linear contract approximation)
function position(dir,e,s,t,cap,riskp,fee,lev,mmr,whole,slip=0){const L=dir!=='S';if(!(L?(s<e&&t>e):(s>e&&t<e)))return{bad:true};const risk=Math.abs(e-s),reward=Math.abs(t-e);const rr=reward/risk;
let qty=null,cut=false,margin=null,loss=null,gain=null,liq=null,notional=null;lev=Math.max(1,lev||1);
if(cap>0&&riskp>0){qty=(cap*riskp/100)/(risk+fee*(e+s)+slip*s);const maxQ=cap/(e*(1/lev+fee));if(qty>maxQ){qty=maxQ;cut=true}qty=whole?Math.floor(qty):Math.floor(qty*1e6)/1e6;notional=qty*e;margin=notional/lev;loss=qty*risk+fee*qty*(e+s)+slip*qty*s;gain=qty*reward-fee*qty*(e+t)}
if(lev>1||!L)liq=L?e*(1-1/lev+mmr):e*(1+1/lev-mmr);
const liqFirst=liq!=null&&(L?liq>=s:liq<=s);const liqNear=liq!=null&&!liqFirst&&Math.abs(liq-s)<0.25*Math.abs(e-liq);
return{rr,qty,cut,notional,margin,loss,gain,liq,liqFirst,liqNear,lossPct:margin?loss/margin*100:null,gainPct:margin?gain/margin*100:null,stopPct:risk/e*100,tgtPct:reward/e*100}}
const matchesNow=(A,cb,i)=>cb.every(id=>A.F[id][i]);
// limit-order guide: values to copy into the exchange app by hand (no order is placed here)
function orderPlan(k,A,i,b,dir,tf,o={}){const a=A.atr[i];if(!b||!a)return null;const L=dir!=='S',PX=planPx(k,A,i,b,L),e=PX.e,s=PX.s,dist=PX.dist,t=PX.t,t1=b.rr<0?(L?e+dist:e-dist):null,cur=k[k.length-1].c,fxMiss=isFx(b.rr)&&PX.rr==null;
const ZR=0.1,z=dist*ZR,lp=L?e+z:e-z,rrW=Math.abs(lp-s)>0&&isFinite(t)?Math.abs(t-lp)/Math.abs(lp-s):null;let qty=null;if(o.cap>0&&o.riskp>0){const P=position(dir,lp,s,t,o.cap,o.riskp,o.fee||0,o.lev||1,o.mmr||0.005,false,o.slip||0);if(!P.bad)qty=P.qty}
const until=k[i].t+2*TF_MS[tf];return{dir,e,lp,z,rrW,s,t,t1,trail:!b.rr,fx:isFx(b.rr)?fxExt(b.rr):null,fxMiss,qty,until,lo:e-dist/2,hi:e+dist/2,cur,skip:Math.abs(cur-e)>dist/2}}
function orderLines(p,tfmt,unit){if(!p)return[];const lp=p.lp??p.e,Lg=p.dir!=='S',out=[`바이낸스 앱에 적을 값: 지정가 ${fmt(lp)} · 손절(SL) ${fmt(p.s)} · 익절(TP) ${fmt(p.t)}${p.trail?' (참고값)':''}${p.qty?` · 수량 ${p.qty} ${unit||''}`.trimEnd():''}`];if(p.lp!=null&&p.lp!==p.e)out.push(`주문하는 사이 가격이 움직이니 지정가를 신호 가격 ${fmt(p.e)}보다 ${Lg?'조금 위':'조금 아래'}(손절 거리의 10%)로 넣었어요. ${fmt(Math.min(p.e,lp))}~${fmt(Math.max(p.e,lp))} 어디서 체결돼도 손절·익절은 그대로예요.${p.rrW!=null&&!p.trail?` 가장 끝에서 체결되면 손익비는 1:${p.rrW.toFixed(2)}로 조금 줄어요.`:''} 수량은 끝에서 체결돼도 손실이 정한 %를 넘지 않게 맞췄어요.`);if(p.t1!=null)out.push(`${fmt(p.t1)}(1R)에 닿으면 수량 절반을 익절하고 손절을 체결한 가격으로 옮기세요. 나머지 절반은 ${fmt(p.t)}까지 둬요.`);
if(p.trail)out.push('추세 따라가기 신호라 익절은 참고값이에요. 가격이 유리하게 가면 손절선을 같이 옮겨 주세요.');if(p.fx)out.push(p.fxMiss?`지금은 맞는 피보나치 ${p.fx} 확장 자리가 없어서 익절을 1:2로 넣었어요. 학습은 그 자리가 있을 때만 시험했으니 이번엔 넘기는 걸 권해요.`:`익절은 직전 파동의 피보나치 ${p.fx} 확장 자리예요.`);
out.push(`신호는 ${tfmt(p.until)}(다음 캔들 마감)까지만 써요. 그때까지 체결 안 되면 주문을 취소하세요.`);
out.push(p.skip?`지금 가격 ${fmt(p.cur)}이 진입가에서 손절 거리의 절반 넘게 벗어났어요. 쫓아가지 말고 이번 신호는 넘기세요.`:`지금 가격이 ${fmt(p.lo)}~${fmt(p.hi)} 밖으로 나가면(손절 거리의 절반) 쫓아가지 말고 넘기세요.`);return out}
const rsiBucket=v=>v==null?null:v<30?0:v<45?1:v<55?2:v<70?3:4;
const BUCKET_NAMES=['30 아래','30~45','45~55','55~70','70 위'];
const stateAt=(k,A,i)=>{const d=divAt(k,A.r,A.pv,i);return{reg:A.reg[i],b:rsiBucket(A.r[i]),above:A.m25[i]!=null?k[i].c>A.m25[i]:null,trend:A.m7[i]!=null&&A.m25[i]!=null?A.m7[i]>A.m25[i]:null,bull:!!d.bull,bear:!!d.bear}};
function suggest(k,A,minRR,dir='L'){const n=k.length-1,e=k[n].c,atr=A.atr[n]||e*0.01;const why=[];let stop=null;const L=dir!=='S';
if(L){const ps=A.pv.lo.filter(p=>p+3<=n&&n-p<=40&&k[p].l<e);if(ps.length){const p=ps[ps.length-1];const s=k[p].l-0.25*atr;if(e-s<=3*atr&&e-s>=0.3*atr){stop=s;why.push(`손절: 최근 저점 ${fmt(k[p].l)} 바로 아래 (흔들림 여유 0.25 ATR)`)}}}
else{const ps=A.pv.hi.filter(p=>p+3<=n&&n-p<=40&&k[p].h>e);if(ps.length){const p=ps[ps.length-1];const s=k[p].h+0.25*atr;if(s-e<=3*atr&&s-e>=0.3*atr){stop=s;why.push(`손절: 최근 고점 ${fmt(k[p].h)} 바로 위 (흔들림 여유 0.25 ATR)`)}}}
if(stop==null){stop=L?e-1.5*atr:e+1.5*atr;why.push(`손절: 가까운 ${L?'저점':'고점'}이 너무 멀거나 가까워서 진입가 ${L?'−':'+'} 1.5 ATR (ATR = 평균 흔들림 폭 ${fmt(atr)})`)}
const risk=Math.abs(e-stop);const cands=[];const beyond=v=>L?v>e+risk:v<e-risk;
for(const p of(L?A.pv.hi:A.pv.lo))if(p+3<=n&&n-p<=150){const v=L?k[p].h:k[p].l;if(beyond(v))cands.push([v,`${L?'위쪽 가장 가까운 고점(저항)':'아래쪽 가장 가까운 저점(지지)'} ${fmt(v)}`])}
if(A.m99[n]!=null&&beyond(A.m99[n]))cands.push([A.m99[n],`${L?'위쪽':'아래쪽'} MA99 ${fmt(A.m99[n])} (${L?'저항':'지지'}이 되기 쉬운 선)`]);
const band=L?A.bbU[n]:A.bbL[n];if(band!=null&&beyond(band))cands.push([band,`볼린저 밴드 ${L?'위':'아래'} 선 ${fmt(band)}`]);
cands.sort((x,y)=>L?x[0]-y[0]:y[0]-x[0]);let target=null;const word=L?'저항':'지지';
if(cands.length&&Math.abs(cands[0][0]-e)/risk>=minRR){target=cands[0][0];why.push('목표: '+cands[0][1])}
else{target=L?e+minRR*risk:Math.max(e-minRR*risk,e*0.01);why.push(cands.length?`목표: 가장 가까운 ${word}(${fmt(cands[0][0])})까지는 손익비가 1:${minRR}보다 작아서, 1:${minRR}에 맞춤. ${word}에서 막힐 수 있어요`:`목표: ${L?'위':'아래'}쪽에 가까운 ${word}이 없어서 손익비 1:${minRR}에 맞춤`)}
return{entry:e,stop,target,why,dir}}
function backtest(k,A,entry,stop,target,cur,dir='L'){const L=dir!=='S';const sd=Math.abs(entry-stop)/entry,td=Math.abs(target-entry)/entry;const n=k.length,H=150;const start=110;const dv=L?'bull':'bear';
const lv=[{name:`시장 상태 + RSI 구간 + MA25 위아래 + 단기 흐름 + ${L?'상승':'하락'} 다이버전스`,f:s=>s.reg===cur.reg&&s.b===cur.b&&s.above===cur.above&&s.trend===cur.trend&&s[dv]===cur[dv]},{name:'시장 상태 + RSI 구간 + MA25 위아래',f:s=>s.reg===cur.reg&&s.b===cur.b&&s.above===cur.above},{name:'RSI 구간 + MA25 위아래',f:s=>s.b===cur.b&&s.above===cur.above},{name:'RSI 구간',f:s=>s.b===cur.b},{name:'조건 없이 모든 캔들',f:()=>true}];
const states=[];for(let i=start;i<n-1;i++)states[i]=stateAt(k,A,i);
let out=null;for(const Lv of lv){let w=0,lo=0,open=0,i=start;while(i<n-1){const s=states[i];if(!s||!Lv.f(s)){i++;continue}const e=k[i].c,sp=L?e*(1-sd):e*(1+sd),tp=L?e*(1+td):e*(1-td);let res=0,j=i+1;for(;j<n&&j<=i+H;j++){if(L?k[j].l<=sp:k[j].h>=sp){res=-1;break}if(L?k[j].h>=tp:k[j].l<=tp){res=1;break}}if(res===1)w++;else if(res===-1)lo++;else open++;i=res?j+1:i+1;if(!res&&j>=n)break}
out={level:Lv.name,wins:w,losses:lo,open,total:w+lo,scanned:n-start};if(w+lo>=20)break}return out}
const fmt=x=>{if(x==null||!isFinite(x))return'-';const a=Math.abs(x);const d=a>=1000?2:a>=1?3:a>=0.01?5:8;return x.toLocaleString('ko-KR',{maximumFractionDigits:d})};
function parsePaste(t){const out=[];for(let line of t.split(/\n/)){line=line.trim();if(!line)continue;let parts=/[\t ]/.test(line)?line.split(/[\t ]+/).map(s=>s.replace(/,/g,'')):line.split(',');let nums=parts.map(s=>s.trim()).filter(Boolean).map(Number);while(nums.length&&!isFinite(nums[0]))nums.shift();if(parts.length&&!isFinite(Number(parts[0].replace(/,/g,'')))){/* date skipped */}nums=nums.filter(isFinite);if(!nums.length)continue;let o,h,l,c,v=0;if(nums.length===1){o=h=l=c=nums[0]}else if(nums.length<4){c=nums[0];o=h=l=c}else{[o,h,l,c]=nums;v=nums[4]||0}
if(nums.length>=6){[o,h,l,c,v]=nums.slice(-5)}out.push({t:out.length,o,h:Math.max(h,o,c),l:Math.min(l,o,c),c,v})}return out}


// ---- 매매법 (trading styles) : fixed, published rules, run as-is on past candles. Separate from the indicator learning and the verdict. ----
// Nothing here is tuned to the data: the numbers are the textbook ones, so the whole history is an out-of-sample test.
const SR={
 sc:{nm:'스캘핑',tf:'5m',pages:20,c:'#e8590c',ev:['약함','r'],src:'코인에서 검증된 스캘핑 규칙은 찾지 못했어요. 트레이더들이 많이 쓰는 EMA·VWAP 눌림목 방식이고, 비용 비중이 커서 연구들은 개인에게 불리하다고 봐요.',
  rules:['9·21 지수이동평균(EMA)이 같은 방향이고, 가격이 그날 VWAP 위(롱)·아래(숏)','캔들이 9 EMA까지 눌렸다가 다시 그 위(롱)·아래(숏)에서 마감하면 다음 봉 시가에 진입','손절: 최근 3봉 저점(롱)·고점(숏) · 목표 1.5R · 2시간(24봉) 안에 안 끝나면 정리']},
 ob:{nm:'단타',sub:'15분 돌파',tf:'15m',pages:20,c:'#f0b90b',ev:['보통','y'],src:'오프닝 레인지 돌파 (Toby Crabel 1990, Zarattini·Aziz 2024 미국 주식 연구). 전 세계 단타 트레이더가 가장 많이 쓰는 방식 중 하나예요. 코인은 장 시작이 없어서 세계 표준시 0시(대만 오전 8시)를 하루 시작으로 써요. 코인 전용 연구는 아니라서 검증은 보통이에요.',
  rules:['하루 시작 30분(첫 15분봉 2개, 대만 오전 8:00~8:30)의 고점·저점이 레인지','그 뒤 15분봉이 레인지 고점 위로 마감하면 롱, 저점 아래로 마감하면 숏 (하루 첫 돌파 하나만, 다음 봉 시가 진입)','손절: 레인지 반대편 · 목표 2R · 그날 마지막 봉(대만 다음 날 오전 8시 전)에서 남은 건 정리']},
 dt:{nm:'단타',sub:'첫 30분 모멘텀',tf:'30m',pages:20,c:'#f0b90b',ev:['보통','y'],pct:true,src:'비트코인 하루 안 모멘텀 (Shen·Urquhart·Wang 2022, Financial Review). 하루 첫 30분 수익이 마지막 30분 수익을 같은 방향으로 예측한다는 코인 전용 연구예요. 논문은 거래량으로 하루를 나눴고, 여기선 세계 표준시 0시(대만 오전 8시)로 나눠서 그대로 재현은 아니에요.',
  rules:['하루 첫 30분봉(대만 오전 8:00~8:30)이 오르면 롱, 내리면 숏 방향','그날 마지막 30분봉(대만 다음 날 오전 7:30)이 시작할 때 진입','30분 뒤(대만 오전 8:00)에 정리. 손절·목표 없이 시간으로 끝내요']},
 sw:{nm:'스윙',tf:'1d',pages:4,c:'#1c7ed6',ev:['강함','g'],src:'코인 추세 연구 (Zarattini·Pagani·Barbon 2025 "Catching Crypto Trends"의 20일 돈치안 모델, Beluská·Vojtko 2024 비트코인 20일 신고가 규칙이 2022~2024 시험에서도 통함). 연구 결과 코인은 롱 쪽만 잘 통해서 롱만 해요.',
  rules:['일봉 종가가 최근 20일 최고 종가에 닿으면 다음 날 시가에 롱','손절: 진입할 때 20일 최고·최저 종가의 중간선','손절선은 매일 그 중간선을 따라 올라가기만 해요. 종가가 손절선 아래로 마감하면 다음 날 시가에 정리']},
 vb:{nm:'단타',sub:'변동성 돌파',tf:'1d',pages:4,c:'#f0b90b',ev:['보통','y'],pct:true,src:'변동성 돌파 (래리 윌리엄스, 1980년대). 국내 개인 투자자·업비트 자동매매에서 가장 많이 쓰는 단타 방식이고, 이유민·이민혁 2023(부산대) 연구가 이더리움에 썼어요. k=0.5는 널리 쓰이는 기본값이에요. 바이낸스 일봉은 세계 표준시 0시(한국 오전 9시, 대만 오전 8시)에 시작해서 업비트 하루와 같아요. 현물 기준이라 펀딩비는 안 빼요.',
  rules:['목표가 = 오늘 시가 + 어제 고가·저가 차이 × 0.5','오늘 가격이 목표가에 닿으면 그 가격에 매수 (롱만)','다음 날 시가(대만 오전 8시)에 무조건 정리. 손절·목표 없음']},
 wk:{nm:'주봉',sub:'현물 롱',tf:'1w',pages:1,c:'#7048e8',ev:['보통','y'],pct:true,src:'스탠 와인스타인 "단계 분석"(1988, Secrets for Profiting in Bull and Bear Markets)의 30주 이동평균 규칙이에요. 주봉 종가가 오르는 30주선 위에 있으면 2단계(상승)로 보고 사고, 30주선 아래로 마감하면 팔아요. 주식에서 오래 쓰인 장기 추세 방법이고, 코인에선 같은 생각의 Faber 10개월선 규칙과 비슷해요. 현물 롱만이라 펀딩비·청산이 없어요. 주봉은 거래 수가 적어서 확률이 흔들릴 수 있어요.',
  rules:['주봉 종가가 30주 이동평균 위에 있고, 30주선이 지난주보다 올랐으면 다음 주 시가에 현물로 매수','주봉 종가가 30주선 아래로 마감하면 다음 주 시가에 매도 (손절 겸 정리)','숏·레버리지 없음. 결과는 %로 봐요']},
 wb:{nm:'주봉',sub:'상승 지지밴드',tf:'1w',pages:1,c:'#7048e8',ev:['약함~보통','y'],pct:true,src:'"불마켓 서포트 밴드" (20주 단순이동평균과 21주 지수이동평균 사이). 벤저민 코웬 등 코인 분석가들이 가장 많이 보는 주봉 추세선이에요. 상승장에선 이 밴드 위에서 버티고, 밴드 아래로 마감하면 하락장으로 많이 바뀌었어요. 학술 연구는 아니라 검증은 약함~보통이에요. 현물 롱만이에요.',
  rules:['주봉 종가가 20주선과 21주 EMA 둘 다 위로 마감하면 다음 주 시가에 현물 매수','주봉 종가가 둘 다 아래로 마감하면 다음 주 시가에 매도','숏·레버리지 없음. 결과는 %로 봐요']},
 wm:{nm:'주봉',sub:'52주 모멘텀',tf:'1w',pages:1,c:'#7048e8',ev:['강함','g'],pct:true,src:'시계열 모멘텀 (Moskowitz·Ooi·Pedersen 2012, Journal of Financial Economics). 지난 1년 수익이 플러스면 보유, 마이너스면 현금으로 두는 규칙이에요. 58개 선물 시장에서 확인됐고, 코인에서도 비슷한 결과가 여러 번 나왔어요 (Liu·Tsyvinski 2021). 현물 롱만이에요.',
  rules:['주봉 종가가 52주(1년) 전 종가보다 높게 마감하면 다음 주 시가에 현물 매수','주봉 종가가 52주 전보다 낮게 마감하면 다음 주 시가에 매도','숏·레버리지 없음. 결과는 %로 봐요']},
 sr:{nm:'스윙',sub:'RSI(2) 눌림목',tf:'1d',pages:4,c:'#1c7ed6',ev:['보통','y'],pct:true,src:'래리 코너스·세사르 알바레즈 "Short Term Trading Strategies That Work"(2009)의 RSI(2) 규칙이에요. 큰 추세(200일선) 위에서 짧게 크게 빠진 날 사서, 5일선 위로 돌아오면 파는 눌림목 매매예요. 맞는 확률(승률)이 높고 한 번 수익은 작은 방식이에요. 주식에서 만든 규칙이라 코인에선 검증이 보통이에요. 롱만, 현물 기준이에요.',
  rules:['일봉 종가가 200일선 위이고, RSI(2)가 10 아래로 마감하면 다음 날 시가에 매수','종가가 5일선 위로 마감하면 다음 날 시가에 매도','원래 규칙엔 손절이 없어요. 화면의 손절은 평균 흔들림(ATR) 2.5배 참고값이에요']},
 m3:{nm:'스윙',sub:'3줄 이평선',tf:'4h',pages:6,c:'#1c7ed6',ev:['보통','y'],pct:true,src:'이동평균선 대순환 분석 (고지로 강사, 5·20·40 이동평균선 3줄). 국내에서는 "일본 트레이더 테스타의 3줄 이평선 매매법"으로 많이 알려졌어요. 원래 일본 주식 일봉용이라, 비트코인은 4시간봉에 교과서 숫자 그대로 넣었어요. 코인 전용 연구는 없어요.',
  rules:['5·20·40 단순이동평균선 3줄 (4시간봉)','5선>20선>40선 정배열이 새로 생기고 20선이 오르는 중이면 다음 봉 시가에 롱, 5선<20선<40선 역배열이 새로 생기고 20선이 내리는 중이면 숏','5선이 20선 아래(롱)·위(숏)로 가면 다음 봉 시가에 정리. 손절은 원래 규칙에 없어서 40선을 참고 손절로 보여 줘요. 결과는 %로 봐요']},
 pm:{nm:'급등락',sub:'따라가기',tf:'15m',pages:20,c:'#e03131',ev:['보통','y'],src:'큰 움직임 뒤 모멘텀 (Caporale·Plastun 2019, Financial Markets and Portfolio Management: 코인은 비정상적으로 크게 오르거나 내린 뒤 같은 방향으로 더 가는 경향, 거꾸로 가는 건 약함). 시계열 모멘텀 연구(Moskowitz 2012, 코인 Liu·Tsyvinski 2021)와 같은 생각이에요. 연구는 일봉이라, 15분봉에 쓴 건 그대로 재현은 아니에요.',
  rules:['급등·급락: 15분봉 4개(1시간) 동안 평소 흔들림(ATR 14)의 3배, 1% 넘게 움직이고 거래량이 평소(24시간 평균)의 1.5배 이상','다음 봉 시가에 같은 방향으로 진입 (급등이면 롱, 급락이면 숏)','손절: 움직임의 절반 · 목표 2R · 4시간(16봉) 안에 안 끝나면 정리']},
 pp:{nm:'급등락',sub:'되돌림 진입',tf:'15m',pages:20,c:'#e03131',ev:['보통','y'],src:'피보나치 되돌림 50% (다우 이론의 "움직임의 3분의 1~3분의 2 되돌림", 엘리엇 파동 트레이더들의 표준). 급하게 움직인 뒤 절반쯤 되돌아올 때 같은 방향으로 들어가는, 전 세계 트레이더가 가장 많이 쓰는 대응이에요. 학술 검증은 약해서 보통으로 봐요.',
  rules:['급등·급락(따라가기와 같은 기준) 뒤 4시간 안에 움직임의 50%까지 되돌아오면 그 가격에 진입 (급등이면 롱, 급락이면 숏)','손절: 78.6% 되돌림 · 목표: 급등 고점(급락 저점) 다시','되돌아오기 전에 새 고점(저점)이 나오면 놓친 걸로 보고 안 들어가요. 8시간(32봉) 안에 안 끝나면 정리']},
 pf:{nm:'급등락',sub:'깃발 돌파',tf:'15m',pages:20,c:'#e03131',ev:['보통','y'],src:'깃발 패턴 (토머스 불코우스키 "Encyclopedia of Chart Patterns", 상승 깃발·하락 깃발). 급하게 움직인 깃대 뒤 좁게 쉬다가 같은 방향으로 다시 터질 때 들어가는 방식이에요. 주식에서 오래 쓰였고 코인 트레이더도 많이 써요.',
  rules:['급등·급락(따라가기와 같은 기준) 뒤 1~3시간 동안 움직임의 절반 안에서 좁게 쉬는 구간(깃발)이 생기면','15분봉이 깃발 위(급등)·아래(급락)로 마감하면 다음 봉 시가에 진입','손절: 깃발 반대편 · 목표: 깃대 길이만큼 · 8시간(32봉) 안에 안 끝나면 정리. 깃발이 움직임의 절반을 깨면 취소']},
 pr:{nm:'급등락',sub:'과열 반대',tf:'15m',pages:20,c:'#e03131',ev:['약함','r'],src:'단기 과매수·과매도 되돌림 (RSI 80·20, 래리 코너스 방식)과 "청산 연쇄 뒤 반등"을 노리는 방식이에요. 코인 연구들은 큰 움직임 뒤 거꾸로 가는 것보다 같은 방향이 더 강하다고 봐서 검증은 약해요. 비교용으로 넣었어요.',
  rules:['1시간 동안 평소 흔들림(ATR)의 5배, 1% 넘게 움직이고 RSI(14)가 80 위(급등)·20 아래(급락)','다음 봉 시가에 반대로 진입 (급등이면 숏, 급락이면 롱)','손절: 극점에서 ATR 0.5배 더 · 목표: 움직임의 50% 되돌림 · 4시간(16봉) 안에 정리']},
 pv:{nm:'급등락',sub:'앵커 VWAP',tf:'15m',pages:20,c:'#e03131',ev:['보통','y'],src:'앵커 VWAP (브라이언 섀넌 "Maximum Trading Gains with Anchored VWAP" 2023). 급등·급락이 시작된 봉부터 거래량 평균 가격(VWAP)을 새로 그려서, 가격이 그 선까지 되돌아오면 같은 방향으로 들어가요. 그 뒤로 산 사람들의 평균 가격이라 지지·저항이 된다고 봐요. 미국 기관·데이트레이더들이 많이 쓰고, 학술 검증은 약해서 보통이에요.',
  rules:['급등·급락(따라가기와 같은 기준) 시작 봉부터 앵커 VWAP을 그려요','6시간(24봉) 안에 가격이 앵커 VWAP까지 되돌아오면 그 가격에 진입 (급등이면 롱, 급락이면 숏)','손절: 앵커 VWAP에서 ATR 1배 더 · 목표: 급등 고점(급락 저점) 다시 · 8시간(32봉) 안에 정리']},
 pt:{nm:'급등락',sub:'가짜 돌파 반대',tf:'15m',pages:20,c:'#e03131',ev:['보통','y'],src:'터틀 수프 (린다 라쉬키·로런스 코너스 "Street Smarts" 1995). 급하게 하루 최고가(최저가)를 뚫었다가 바로 다시 안으로 들어오면 가짜 돌파로 보고 반대로 들어가요. 청산을 노린 "휩소"를 거꾸로 타는 방식으로, 선물·코인 트레이더가 많이 써요.',
  rules:['급등·급락(1시간에 ATR 3배·1%)이 직전 24시간 최고가(최저가)를 뚫었는데','1시간 30분(6봉) 안에 15분봉이 다시 그 최고가 아래(최저가 위)로 마감하면 다음 봉 시가에 반대로 진입','손절: 이번 극점에서 ATR 0.25배 더 · 목표 2R · 4시간(16봉) 안에 정리']},
 lf:{nm:'장투',sub:'200일선',tf:'1d',pages:4,c:'#2f9e44',ev:['보통~강함','g'],pct:true,src:'메브 파버의 추세 규칙 (Faber 2007, "A Quantitative Approach to Tactical Asset Allocation")을 일봉 200일선으로 쓴 거예요. 여러 자산에서 큰 하락을 피한 것으로 알려졌고, 비트코인에서도 가장 많이 보는 장기선이에요. 현물 롱만이라 펀딩비가 없어요.',
  rules:['일봉 종가가 200일 이동평균 위로 마감하면 다음 날 시가에 현물 매수','종가가 200일선 아래로 마감하면 다음 날 시가에 매도','숏·레버리지 없음. 결과는 %로 봐요']},
 lt:{nm:'장투',tf:'1d',pages:4,c:'#2f9e44',ev:['강함','g'],eq:true,src:'Zarattini·Pagani·Barbon 2025 "Catching Crypto Trends": 돈치안 9개(5·10·20·30·60·90·150·250·360일) 묶음, 연 변동성 25%에 맞춘 비중. 논문 BTC 결과(2015~2025): 연 30%, 최대 낙폭 19% (그냥 들고 있기는 80% 넘게 빠짐). 여기선 레버리지 없이 비중을 100%까지만 써요.',
  rules:['9개 기간마다 따로: 종가가 그 기간 최고 종가에 닿으면 보유, 중간선 손절(올라가기만)을 종가로 깨면 정리','9개 중 보유 중인 개수만큼 비중 (9개 다면 최대)','비중 × (25% ÷ 최근 90일 연 변동성), 최대 100% · 변동성 비중은 20% 넘게 바뀔 때만 조정']}
};

function srEma(a,n){const o=new Array(a.length).fill(null),k=2/(n+1);let e=null;for(let i=0;i<a.length;i++){const v=a[i];if(v==null)continue;e=e==null?v:v*k+e*(1-k);if(i>=n-1)o[i]=e}return o}
function srAtr(K,n){const o=new Array(K.length).fill(null);let a=null;for(let i=1;i<K.length;i++){const tr=Math.max(K[i].h-K[i].l,Math.abs(K[i].h-K[i-1].c),Math.abs(K[i].l-K[i-1].c));a=a==null?tr:(a*(n-1)+tr)/n;if(i>=n)o[i]=a}return o}
function srRsi(a,n){const o=new Array(a.length).fill(null);let g=0,l=0;for(let i=1;i<a.length;i++){const d=a[i]-a[i-1],u=Math.max(d,0),w=Math.max(-d,0);if(i<=n){g+=u/n;l+=w/n;if(i===n)o[i]=l===0?100:100-100/(1+g/l);continue}g=(g*(n-1)+u)/n;l=(l*(n-1)+w)/n;o[i]=l===0?100:100-100/(1+g/l)}return o}
function srSma(a,n){const o=new Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)o[i]=s/n}return o}
const SR_DAY=864e5,SR_TFMS={'5m':3e5,'15m':9e5,'30m':18e5,'1h':36e5,'4h':144e5,'1d':864e5,'1w':6048e5},SR_LK=[5,10,20,30,60,90,150,250,360];
// K: closed candles only, ascending. cost: one-side cost fraction. fund: futures funding per 8h charged on holding (conservative).
function srRun(st,K,cost,fund,live,o){o=o||{};const T=[],n=K.length,TF=SR_TFMS[SR[st].tf];if(n<30)return{trades:T,pos:null,now:null};const C=K.map(x=>x.c);
const M2=srSma(C,200),trd=(i,d)=>st==='lt'?true:M2[i]==null?null:d*(K[i].c-M2[i])>0;
// optional filters (off by default): o.trend = only with the 200-bar trend, o.costMax = skip when round-trip cost is above this share of the stop distance, o.rvol = only on days whose opening volume beats the 14-day average
const okF=(i,d,e,s)=>{if(o.trend&&trd(i,d)!==true)return false;if(o.costMax&&s!=null&&Math.abs(e-s)>0&&2*cost*e/Math.abs(e-s)>o.costMax)return false;return true};const RV={};if(o.rvol&&(st==='ob'||st==='dt')){const nb=st==='ob'?2:1,dv={};for(let i=0;i<n;i++){const d=Math.floor(K[i].t/SR_DAY),m=Math.round((K[i].t-d*SR_DAY)/TF);if(m<nb)dv[d]=(dv[d]||0)+K[i].v}const ds=Object.keys(dv).map(Number).sort((a,b)=>a-b);for(let j=14;j<ds.length;j++){let a=0;for(let q=j-14;q<j;q++)a+=dv[ds[q]];RV[ds[j]]=dv[ds[j]]/(a/14)}}const rvOk=t=>!o.rvol||(RV[Math.floor(t/SR_DAY)]||0)>1;
let pos=null;const close=(j,x,how)=>{const L=pos.d===1,hrs=(K[j].t+(how==='open'?0:TF)-pos.et)/36e5,fc=st==='lt'||st==='vb'||st==='wk'||st==='wb'||st==='wm'||st==='sr'||st==='lf'?0:fund*Math.max(0,hrs)/8;
 const net=pos.d*(x-pos.e)-cost*(pos.e+x)-fc*pos.e;const rk=pos.s0!=null?Math.abs(pos.e-pos.s0):pos.s!=null?Math.abs(pos.e-pos.s):null;
 T.push({tr:pos.tr,d:pos.d,et:pos.et,e:pos.e,s:pos.s,t:pos.t,xt:how==='open'?K[j].t:K[j].t+TF,x,how,R:rk?net/rk:null,pct:net/pos.e*100});pos=null};
const hit=j=>{const c=K[j];if(pos.s!=null){if(pos.d===1&&c.l<=pos.s){close(j,Math.min(c.o,pos.s),'stop');return true}if(pos.d===-1&&c.h>=pos.s){close(j,Math.max(c.o,pos.s),'stop');return true}}
 if(pos.t!=null){if(pos.d===1&&c.h>=pos.t){close(j,Math.max(c.o,pos.t),'target');return true}if(pos.d===-1&&c.l<=pos.t){close(j,Math.min(c.o,pos.t),'target');return true}}return false};
let now=null;
if(st==='sc'){const e9=srEma(C,9),e21=srEma(C,21),A=srAtr(K,14),vw=new Array(n).fill(null);let d0=null,pv=0,vv=0;for(let i=0;i<n;i++){const d=Math.floor(K[i].t/SR_DAY);if(d!==d0){d0=d;pv=0;vv=0}const tp=(K[i].h+K[i].l+K[i].c)/3;pv+=tp*K[i].v;vv+=K[i].v;vw[i]=vv>0?pv/vv:null}
 for(let i=22;i<n;i++){if(pos){if(hit(i))continue;if((K[i].t-pos.et)/TF>=23){close(i,K[i].c,'time');continue}continue}
  if(e9[i]==null||e21[i]==null||vw[i]==null||!A[i])continue;const up=e9[i]>e21[i]&&K[i].c>vw[i]&&K[i].l<=e9[i]&&K[i].c>e9[i],dn=e9[i]<e21[i]&&K[i].c<vw[i]&&K[i].h>=e9[i]&&K[i].c<e9[i];
  const lo=Math.min(K[i].l,K[i-1].l,K[i-2].l),hi=Math.max(K[i].h,K[i-1].h,K[i-2].h);
  if(i===n-1){now={wait:true,lv:[['9 EMA',e9[i]],['21 EMA',e21[i]],['VWAP',vw[i]]],trend:e9[i]>e21[i]&&K[i].c>vw[i]?1:e9[i]<e21[i]&&K[i].c<vw[i]?-1:0};if(up||dn){const d=up?1:-1,e=K[i].c,s=up?lo:hi,rk=Math.abs(e-s);if(rk>0)now={sig:d,e,s,t:e+d*1.5*rk,until:K[i].t+2*TF,tr:trd(i,d)}}break}
  if(up||dn){const d=up?1:-1,e=K[i+1].o,s=up?lo:hi,rk=d*(e-s);if(rk<=0||!okF(i,d,e,s))continue;pos={d,et:K[i+1].t,e,s,t:e+d*1.5*rk,tr:trd(i,d)};if(hit(i+1)){}i++}}}
else if(st==='ob'){let day=null,rh=null,rl=null,done=false;
 for(let i=0;i<n;i++){const d=Math.floor(K[i].t/SR_DAY),m=Math.round((K[i].t-d*SR_DAY)/TF);if(d!==day){day=d;rh=null;rl=null;done=false}
  if(pos){if(hit(i))continue;if(K[i].t+TF>=(d+1)*SR_DAY){close(i,K[i].c,'dayend');continue}if(i===n-1)break;continue}
  if(m<2){rh=rh==null?K[i].h:Math.max(rh,K[i].h);rl=rl==null?K[i].l:Math.min(rl,K[i].l);if(i===n-1)now={wait:true,forming:true,lv:[['오늘 레인지 고점 (만드는 중)',rh],['오늘 레인지 저점 (만드는 중)',rl]],rh,rl,m};continue}
  const lastBar=K[i].t+TF>=(d+1)*SR_DAY,up=!done&&rh!=null&&K[i].c>rh,dn=!done&&rl!=null&&K[i].c<rl;
  if(i===n-1){now={wait:true,lv:[['오늘 레인지 고점',rh],['오늘 레인지 저점',rl]],done,rh,rl,until:(d+1)*SR_DAY};if((up||dn)&&!lastBar){const dd=up?1:-1,e=K[i].c,s=up?rl:rh,rk=Math.abs(e-s);if(rk>0)now={sig:dd,e,s,t:e+dd*2*rk,until:(d+1)*SR_DAY,tr:trd(i,dd),rh,rl}}break}
  if((up||dn)&&!lastBar){done=true;const dd=up?1:-1,e=K[i+1].o,s=up?rl:rh,rk=dd*(e-s);if(rk<=0||!okF(i,dd,e,s)||!rvOk(K[i].t))continue;pos={d:dd,et:K[i+1].t,e,s,t:e+dd*2*rk,tr:trd(i,dd)};i++;if(hit(i))continue;if(K[i].t+TF>=(d+1)*SR_DAY)close(i,K[i].c,'dayend')}}}
else if(st==='dt'){let fr=null,fd=null;
 for(let i=0;i<n;i++){const d=Math.floor(K[i].t/SR_DAY),m=Math.round((K[i].t-d*SR_DAY)/TF);if(m===0){fd=d;fr=K[i].c/K[i].o-1}
  if(m===47&&fd===d&&fr&&okF(i-1,fr>0?1:-1,K[i].o,null)&&rvOk(K[i].t)){const dd=fr>0?1:-1;pos={d:dd,et:K[i].t,e:K[i].o,s:null,t:null,tr:trd(i-1,dd)};close(i,K[i].c,'time');continue}
  if(i===n-1){const ok=fd===d&&fr&&m<47;now=ok?{sig:fr>0?1:-1,e:null,s:null,t:null,at:d*SR_DAY+47*TF,until:(d+1)*SR_DAY,tr:trd(i,fr>0?1:-1),fr}:{wait:true,fr:null}}}}
else if(st==='vb'){for(let i=1;i<n;i++){const rg=K[i-1].h-K[i-1].l,tg=K[i].o+0.5*rg;if(rg>0&&K[i].h>=tg&&okF(i-1,1,tg,null)){pos={d:1,et:K[i].t,e:Math.max(K[i].o,tg),s:null,t:null,tr:trd(i-1,1)};close(i,K[i].c,'dayend')}}
 if(live&&n&&live.t>K[n-1].t){const rg=K[n-1].h-K[n-1].l,tg=live.o+0.5*rg;now=rg>0&&live.h>=tg?{sig:1,vbIn:true,e:Math.max(live.o,tg),tg,until:live.t+SR_DAY,tr:trd(n-1,1)}:{wait:true,tg,lv:[['오늘 목표 매수가 (닿으면 매수)',tg]]}}else now={wait:true}}
else if(st==='sw'){
 for(let i=20;i<n;i++){let hi=-Infinity,lo=Infinity;for(let j=i-19;j<=i;j++){hi=Math.max(hi,C[j]);lo=Math.min(lo,C[j])}const mid=(hi+lo)/2;
  if(pos){pos.s=Math.max(pos.s,mid);if(C[i]<pos.s){if(i===n-1){now={exit:true,d:1,pos:{...pos}};break}close(i+1,K[i+1].o,'open');i++;continue}
   if(i===n-1){now={hold:true,pos:{...pos},lv:[['손절선 (종가로 깨면 정리)',pos.s]]};break}continue}
  let p19=-Infinity;for(let j=i-19;j<i;j++)p19=Math.max(p19,C[j]);const up=C[i]>=p19;
  if(i===n-1){now={wait:true,lv:[['20일 최고 종가 (닿으면 매수)',p19],['지금 중간선',mid]]};if(up&&C[i]>mid)now={sig:1,e:C[i],s:mid,t:null,tr:trd(i,1),lv:[['중간선 손절',mid]]};break}
  if(up){const e=K[i+1].o;if(e<=mid||!okF(i,1,e,mid))continue;pos={d:1,et:K[i+1].t,e,s:mid,s0:mid,t:null,tr:trd(i,1)}}}}
else if(st==='sr'){const R2=srRsi(C,2),M5=srSma(C,5),M200=srSma(C,200);
 for(let i=201;i<n;i++){if(pos){if(C[i]>M5[i]){if(i===n-1){now={exit:true,d:1,pos:{...pos}};break}close(i+1,K[i+1].o,'open');i++;continue}if(i===n-1){now={hold:true,pos:{...pos},lv:[['5일선 (위로 마감하면 매도)',M5[i]]]};break}continue}
  const up=C[i]>M200[i]&&R2[i]!=null&&R2[i]<10;
  if(i===n-1){now={wait:true,r2:R2[i],lv:[['200일선 (이 위에서만 매수)',M200[i]],['5일선',M5[i]]]};if(up)now={sig:1,e:C[i],s:null,t:M5[i],tr:trd(i,1),r2:R2[i]};break}
  if(up&&okF(i,1,K[i+1].o,null)){pos={d:1,et:K[i+1].t,e:K[i+1].o,s:null,t:null,tr:trd(i,1)}}}}
else if(st==='pm'||st==='pp'||st==='pf'||st==='pr'||st==='pv'||st==='pt'){const A=srAtr(K,14),R14=srRsi(C,14),cs=[0],cpv=[0];for(let i=0;i<n;i++){cs.push(cs[i]+(K[i].v||0));cpv.push(cpv[i]+(K[i].v||0)*(K[i].h+K[i].l+K[i].c)/3)}const avw=(a0,i)=>{const v=cs[i+1]-cs[a0];return v>0?(cpv[i+1]-cpv[a0])/v:null};
 const spk=i=>{if(i<104||!A[i-4])return null;const s0=K[i-3].o,m=C[i]-s0,big=st==='pr'?5:3;if(Math.abs(m)<big*A[i-4]||Math.abs(m)/s0<0.01)return null;const d=m>0?1:-1;let ex=d===1?-Infinity:Infinity;for(let j=i-3;j<=i;j++)ex=d===1?Math.max(ex,K[j].h):Math.min(ex,K[j].l);const vb=(cs[i-3]-cs[i-99])/96,vr=vb>0?(cs[i+1]-cs[i-3])/(4*vb):null;return{d,s0,ex,vr,a:A[i-4],i}};
 const mk=(sp,i)=>{const d=sp.d,e=K[i+1]?K[i+1].o:C[i],mid=(sp.s0+sp.ex)/2;if(st==='pm'){const s=mid,rk=d*(e-s);return rk>0?{d,e,s,t:e+d*2*rk,mx:16}:null}const d2=-d,s=sp.ex+d*0.5*sp.a,t=sp.ex-(sp.ex-sp.s0)*0.5;return d2*(e-s)>0&&d2*(t-e)>0?{d:d2,e,s,t,mx:16}:null};
 const ppLv=sp=>{const lim=sp.ex-(sp.ex-sp.s0)*0.5,stp=sp.ex-(sp.ex-sp.s0)*0.786;return{pend:{...sp,lim,stp},lv:[['되돌림 진입가 (50%)',lim],['손절 (78.6%)',stp],['목표 (극점 다시)',sp.ex]]}};
 let last=-99,pend=null;
 for(let i=104;i<n;i++){
  if(pos){if(hit(i))continue;if((K[i].t-pos.et)/TF>=pos.mx){close(i,K[i].c,'time');continue}if(i===n-1)break;continue}
  const s0=spk(i);let fresh=null;if(s0){if(i-last>4)fresh=s0;last=i}
  if(pend&&!fresh){const sp=pend,d=sp.d,age=i-sp.i;
   if(st==='pv'){const aw=avw(sp.i0-3,i-1),beyond=d===1?K[i].h>sp.ex:K[i].l<sp.ex;if(aw!=null){const stp=aw-d*sp.a,tch=d===1?K[i].l<=aw:K[i].h>=aw;
     if(tch&&!(beyond&&(d===1?K[i].o>aw:K[i].o<aw))){const e=d===1?Math.min(K[i].o,aw):Math.max(K[i].o,aw);pend=null;if(d*(sp.ex-e)>0&&d*(e-stp)>0&&okF(i,d,e,stp)){pos={d,et:K[i].t,e,s:stp,t:sp.ex,tr:trd(i,d),mx:32};if(hit(i))continue;if(i===n-1)break}continue}}
    if(beyond&&i-sp.f<=24){sp.ex=d===1?K[i].h:K[i].l}if(i-sp.f>24){pend=null}else if(i===n-1){const aw2=avw(sp.i0-3,i);now={wait:true,pend:{...sp,aw:aw2,stp:aw2!=null?aw2-d*sp.a:null},lv:aw2!=null?[['앵커 VWAP (여기 오면 진입)',aw2],['손절 (ATR 1배 더)',aw2-d*sp.a],['목표 (극점 다시)',sp.ex]]:[]};break}else continue}
   else if(st==='pt'){const beyond=d===1?K[i].h>sp.ex:K[i].l<sp.ex;if(beyond)sp.ex=d===1?K[i].h:K[i].l;const back=d===1?C[i]<sp.lvl:C[i]>sp.lvl;
    if(back){pend=null;const d2=-d,s=sp.ex+d*0.25*sp.a;if(i===n-1){const e=C[i],rk=d2*(e-s);if(rk>0)now={sig:d2,e,s,t:e+d2*2*Math.abs(e-s),until:K[i].t+2*TF,tr:trd(i,d2)};break}const e=K[i+1].o,rk=d2*(e-s);if(rk>0&&okF(i,d2,e,s)){pos={d:d2,et:K[i+1].t,e,s,t:e+d2*2*Math.abs(e-s),tr:trd(i,d2),mx:16};i++;if(hit(i))continue}continue}
    if(i-sp.f>6){pend=null}else if(i===n-1){now={wait:true,pend:{...sp},lv:[[d===1?'24시간 최고가 (이 아래로 마감하면 숏)':'24시간 최저가 (이 위로 마감하면 롱)',sp.lvl],['이번 극점',sp.ex]]};break}else continue}
   else if(st==='pp'){const{pend:pq}=ppLv(sp),lim=pq.lim,stp=pq.stp,tch=d===1?K[i].l<=lim:K[i].h>=lim,beyond=d===1?K[i].h>sp.ex:K[i].l<sp.ex;
    if(tch&&!(beyond&&(d===1?K[i].o>lim:K[i].o<lim))){const e=d===1?Math.min(K[i].o,lim):Math.max(K[i].o,lim);pend=null;if(d*(e-stp)>0&&okF(i,d,e,stp)){pos={d,et:K[i].t,e,s:stp,t:sp.ex,tr:trd(i,d),mx:32};if(hit(i))continue;if(i===n-1)break}continue}
    if(beyond&&i-sp.f<=16){sp.ex=d===1?K[i].h:K[i].l;sp.i=i;if(i===n-1){now={wait:true,...ppLv(sp)};break}continue}if(beyond||age>16){pend=null}else if(i===n-1){now={wait:true,...ppLv(sp)};break}else continue}
   else if(st==='pf'){const mid=(sp.s0+sp.ex)/2;let fh=-Infinity,fl=Infinity;for(let j=sp.i+1;j<i;j++){fh=Math.max(fh,K[j].h);fl=Math.min(fl,K[j].l)}
    if((d===1?K[i].h>sp.ex:K[i].l<sp.ex)&&i-sp.f<=16){sp.ex=d===1?K[i].h:K[i].l;sp.i=i;if(i===n-1){now={wait:true,pend:{...sp,fh:null,fl:null},lv:[['움직임 절반 (깨면 취소)',(sp.s0+sp.ex)/2]]};break}continue}const broke=d===1?K[i].l<mid:K[i].h>mid;
    if(age>=5&&isFinite(fh)&&(d===1?C[i]>fh:C[i]<fl)){pend=null;const s=d===1?fl:fh,pole=Math.abs(sp.ex-sp.s0);if(i===n-1){if(d*(C[i]-s)>0)now={sig:d,e:C[i],s,t:C[i]+d*pole,until:K[i].t+2*TF,tr:trd(i,d)};break}const e=K[i+1].o;if(d*(e-s)>0&&okF(i,d,e,s)){pos={d,et:K[i+1].t,e,s,t:e+d*pole,tr:trd(i,d),mx:32};i++;if(hit(i))continue}continue}
    if(broke||age>12){pend=null}else if(i===n-1){now={wait:true,pend:{...sp,fh:isFinite(fh)?fh:null,fl:isFinite(fl)?fl:null},lv:isFinite(fh)?[[d===1?'깃발 위 (이 위로 마감하면 롱)':'깃발 아래 (이 아래로 마감하면 숏)',d===1?fh:fl],['깃발 반대편 (손절)',d===1?fl:fh],['움직임 절반 (깨면 취소)',mid]]:[['움직임 절반 (깨면 취소)',mid]]};break}else continue}}
  if(fresh){const sp=fresh,vok=sp.vr!=null&&sp.vr>=1.5;
   if(st==='pt'){let ph=d1=>{let m=d1===1?-Infinity:Infinity;for(let j=Math.max(0,i-99);j<=i-4;j++)m=d1===1?Math.max(m,K[j].h):Math.min(m,K[j].l);return m};const lvl=ph(sp.d);if(sp.d===1?sp.ex>lvl:sp.ex<lvl)pend={...sp,f:i,lvl};if(i===n-1){now=pend?{wait:true,pend:{...pend},lv:[[sp.d===1?'24시간 최고가 (이 아래로 마감하면 숏)':'24시간 최저가 (이 위로 마감하면 롱)',lvl]]}:{wait:true,lv:[]};break}continue}
   if(st==='pv'){if(vok)pend={...sp,f:i,i0:i};if(i===n-1){const aw=vok?avw(i-3,i):null;now=vok&&aw!=null?{wait:true,pend:{...sp,i0:i,aw,stp:aw-sp.d*sp.a},lv:[['앵커 VWAP (여기 오면 진입)',aw],['목표 (극점 다시)',sp.ex]]}:{wait:true,lv:[]};break}continue}
   if(st==='pp'||st==='pf'){if(vok)pend={...sp,f:i};if(i===n-1){now=vok?(st==='pp'?{wait:true,...ppLv(sp)}:{wait:true,pend:{...sp,fh:null,fl:null},lv:[['움직임 절반 (깨면 취소)',(sp.s0+sp.ex)/2]]}):{wait:true,lv:[]};break}continue}
   const ok=st==='pm'?vok:(sp.d===1?R14[i]>=80:R14[i]<=20);
   if(ok){const q=mk(sp,i);if(q){if(i===n-1){const e=C[i],s=q.s,rk=q.d*(e-s);now=rk>0?{sig:q.d,e,s,t:st==='pm'?e+q.d*2*rk:q.t,until:K[i].t+2*TF,tr:trd(i,q.d)}:{wait:true,lv:[]};break}
    if(okF(i,q.d,q.e,q.s)){pos={d:q.d,et:K[i+1].t,e:q.e,s:q.s,t:q.t,tr:trd(i,q.d),mx:q.mx};i++;if(hit(i))continue;if(i===n-1)break;continue}}}}
  if(i===n-1){const g=A[i]?Math.max((st==='pr'?5:3)*A[i],0.01*C[i]):0;now={wait:true,lv:g?[['1시간 안에 이 위로 가면 급등',C[i]+g],['1시간 안에 이 아래로 가면 급락',C[i]-g]]:[]};break}}}
else if(st==='m3'){const M5=srSma(C,5),M20=srSma(C,20),M40=srSma(C,40),ok=i=>M5[i]!=null&&M20[i]!=null&&M40[i]!=null,up=i=>ok(i)&&M5[i]>M20[i]&&M20[i]>M40[i],dn=i=>ok(i)&&M5[i]<M20[i]&&M20[i]<M40[i],lv=i=>[['5선',M5[i]],['20선',M20[i]],['40선',M40[i]]];
 for(let i=41;i<n;i++){if(!ok(i)||!ok(i-1))continue;
  if(pos){const ex=pos.d===1?M5[i]<M20[i]:M5[i]>M20[i];if(ex){if(i===n-1){now={exit:true,d:pos.d,pos:{...pos},lv:lv(i)};break}close(i+1,K[i+1].o,'open');i++;continue}if(i===n-1){now={hold:true,pos:{...pos,s:M40[i]},lv:[['5선',M5[i]],[pos.d===1?'20선 (5선이 이 아래로 가면 정리)':'20선 (5선이 이 위로 가면 정리)',M20[i]],['40선',M40[i]]]};break}continue}
  const sL=up(i)&&!up(i-1)&&M20[i]>M20[i-1],sS=dn(i)&&!dn(i-1)&&M20[i]<M20[i-1];
  if(i===n-1){now={wait:true,lv:lv(i)};if(sL)now={sig:1,e:C[i],s:M40[i],t:null,tr:trd(i,1),lv:lv(i)};else if(sS)now={sig:-1,e:C[i],s:M40[i],t:null,tr:trd(i,-1),lv:lv(i)};break}
  if(sL||sS){const d=sL?1:-1,e=K[i+1].o;if(!okF(i,d,e,M40[i]))continue;pos={d,et:K[i+1].t,e,s:M40[i],s0:M40[i],t:null,tr:trd(i,d)}}}}
else if(st==='lf'){const M=srSma(C,200);
 for(let i=200;i<n;i++){if(M[i]==null)continue;if(pos){if(C[i]<M[i]){if(i===n-1){now={exit:true,d:1,pos:{...pos},lv:[['200일선',M[i]]]};break}close(i+1,K[i+1].o,'open');i++;continue}if(i===n-1){now={hold:true,pos:{...pos,s:M[i]},lv:[['200일선 (종가로 깨면 매도)',M[i]]]};break}continue}
  if(i===n-1){now={wait:true,lv:[['200일선 (위로 마감하면 매수)',M[i]]]};if(C[i]>M[i])now={sig:1,e:C[i],s:M[i],t:null,tr:true,lv:[['200일선 (종가로 깨면 매도)',M[i]]]};break}
  if(C[i]>M[i]){const e=K[i+1].o;pos={d:1,et:K[i+1].t,e,s:M[i],s0:M[i],t:null,tr:true}}}}
else if(st==='wb'||st==='wm'){const S20=srSma(C,20),E21=srEma(C,21),i0=st==='wb'?22:53;
 const inC=i=>st==='wb'?(S20[i]!=null&&E21[i]!=null&&C[i]>Math.max(S20[i],E21[i])):C[i]>C[i-52],outC=i=>st==='wb'?(S20[i]!=null&&E21[i]!=null&&C[i]<Math.min(S20[i],E21[i])):C[i]<C[i-52],ref=i=>st==='wb'?Math.min(S20[i],E21[i]):C[i-52],nmL=st==='wb'?'상승 지지밴드 아래쪽 (종가로 깨면 매도)':'52주 전 종가 (이 아래로 마감하면 매도)';
 for(let i=i0;i<n;i++){if(pos){if(outC(i)){if(i===n-1){now={exit:true,d:1,pos:{...pos},lv:[[nmL,ref(i)]]};break}close(i+1,K[i+1].o,'open');i++;continue}if(i===n-1){now={hold:true,pos:{...pos,s:ref(i)},lv:[[nmL,ref(i)]]};break}continue}
  if(i===n-1){now={wait:true,lv:[[st==='wb'?'상승 지지밴드 위쪽 (위로 마감하면 매수)':'52주 전 종가 (위로 마감하면 매수)',st==='wb'?Math.max(S20[i],E21[i]):C[i-52]]]};if(inC(i))now={sig:1,e:C[i],s:ref(i),t:null,tr:trd(i,1),lv:[[nmL,ref(i)]]};break}
  if(inC(i)&&okF(i,1,K[i+1].o,ref(i))){const e=K[i+1].o;pos={d:1,et:K[i+1].t,e,s:ref(i),s0:ref(i),t:null,tr:trd(i,1)}}}}
else if(st==='wk'){const M=srSma(C,30);
 for(let i=31;i<n;i++){if(M[i]==null||M[i-1]==null)continue;
  if(pos){if(C[i]<M[i]){if(i===n-1){now={exit:true,d:1,pos:{...pos},lv:[['30주선',M[i]]]};break}close(i+1,K[i+1].o,'open');i++;continue}if(i===n-1){now={hold:true,pos:{...pos,s:M[i]},lv:[['30주선 (종가로 깨면 매도)',M[i]]]};break}continue}
  const up=C[i]>M[i]&&M[i]>M[i-1];
  if(i===n-1){now={wait:true,lv:[[M[i]>M[i-1]?'30주선 (오르는 중)':'30주선 (내리는 중)',M[i]]]};if(up)now={sig:1,e:C[i],s:M[i],t:null,tr:trd(i,1),lv:[['30주선 (종가로 깨면 매도)',M[i]]]};break}
  if(up&&okF(i,1,K[i+1].o,M[i])){const e=K[i+1].o;pos={d:1,et:K[i+1].t,e,s:M[i],s0:M[i],t:null,tr:trd(i,1)}}}}
else if(st==='lt'){
 // ensemble of 9 Donchian long-only models on daily closes; exposure = (long models/9) * min(1, 25% / 90d vol); signals act from the next day's return
 const st9=SR_LK.map(()=>({on:false,stop:0})),lr=C.map((c,i)=>i?Math.log(c/C[i-1]):0),EQ=[];let E=1,B=1,ex=0,w=null,i0=Math.min(360,n-2),pk=1,bpk=1,mdd=0,bmdd=0,on=0;
 const vol=i=>{const a=lr.slice(Math.max(1,i-89),i+1),m=a.reduce((x,y)=>x+y,0)/a.length;return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/Math.max(1,a.length-1))*Math.sqrt(365)};
 for(let i=1;i<n;i++){if(i>i0){const r=C[i]/C[i-1]-1;E*=1+ex*r;B*=1+r;pk=Math.max(pk,E);bpk=Math.max(bpk,B);mdd=Math.min(mdd,E/pk-1);bmdd=Math.min(bmdd,B/bpk-1);if(i%7===0||i>n-400||i===n-1)EQ.push([K[i].t,+E.toFixed(5),+B.toFixed(5),+ex.toFixed(3)])}
  on=0;SR_LK.forEach((L,q)=>{if(i<L)return;let hi=-Infinity,lo=Infinity;for(let j=i-L+1;j<=i;j++){hi=Math.max(hi,C[j]);lo=Math.min(lo,C[j])}const mid=(hi+lo)/2,m=st9[q];if(m.on){m.stop=Math.max(m.stop,mid);if(C[i]<m.stop)m.on=false}else if(C[i]>=hi){m.on=true;m.stop=mid}if(m.on)on++});
  const v=vol(i),wn=v>0?Math.min(1,0.25/v):1;if(w==null||Math.abs(wn-w)/w>0.2)w=wn;const nx=w*on/9;if(i>=i0){if(i>i0)E*=1-cost*Math.abs(nx-ex);ex=nx}else ex=nx}
 const yrs=n>i0+1?(K[n-1].t-K[i0].t)/(365*SR_DAY):0,cg=x=>yrs>0?(Math.pow(x,1/yrs)-1)*100:0;
 now={eqv:true,exp:ex,on,w,models:SR_LK.map((L,q)=>({L,on:st9[q].on,stop:st9[q].on?st9[q].stop:null}))};
 return{trades:T,pos:null,now,eq:EQ,es:{cagr:cg(E),mdd:mdd*100,bcagr:cg(B),bmdd:bmdd*100,tot:(E-1)*100,btot:(B-1)*100,from:K[Math.max(0,i0)].t},from:K[0].t,to:K[n-1].t+TF}}
if(pos&&!now)now={hold:true,pos:{...pos}};else if(pos&&now&&!now.pos)now.pos={...pos};
if(now&&n){const i=n-1,px=live?live.c:K[i].c,A=srAtr(K,14)[i]||0,tN=d=>trd(i,d),P=(e,s,t,o)=>e!=null&&s!=null?{e,s,t,...o}:null;let L=null,Sh=null,nt='';
 if(st==='ob'){const rh=now.rh,rl=now.rl;if(rh!=null&&rl!=null&&rh>rl){const rk=rh-rl;L=P(rh,rl,rh+2*rk,{cond:'15분봉이 이 위로 마감하면 다음 봉 시가'});Sh=P(rl,rh,rl-2*rk,{cond:'15분봉이 이 아래로 마감하면 다음 봉 시가'});if(now.forming)nt='레인지가 아직 만들어지는 중이라 가격이 바뀔 수 있어요.';else if(now.done)nt='오늘 돌파는 이미 한 번 나왔어요. 규칙상 내일 다시 봐요.'}else if(!now.hold)nt='오늘 레인지(대만 오전 8:00~8:30)가 아직 없어요.'}
 else if(st==='sc'&&n>3){const lo=Math.min(K[i].l,K[i-1].l,K[i-2].l),hi=Math.max(K[i].h,K[i-1].h,K[i-2].h),e=K[i].c;if(e>lo)L=P(e,lo,e+1.5*(e-lo),{cond:'9 EMA까지 눌렸다가 위로 마감하면'});if(hi>e)Sh=P(e,hi,e-1.5*(hi-e),{cond:'9 EMA까지 올랐다가 아래로 마감하면'})}
 else if(st==='dt'&&A){L=P(px,px-A,px+A,{ref:true,cond:'첫 30분이 플러스인 날, 마지막 30분 시작에'});Sh=P(px,px+A,px-A,{ref:true,cond:'첫 30분이 마이너스인 날, 마지막 30분 시작에'});nt='이 규칙엔 손절·목표가 없고 30분 뒤 정리해요. 손절·목표는 30분봉 평균 흔들림(ATR) 1배로 넣은 참고값이에요.'}
 else if(st==='vb'&&live){const rg=K[i].h-K[i].l,tg=live.o+0.5*rg;L=P(tg,live.o,null,{ref:true,cond:'오늘 가격이 닿으면 그 가격에 매수',tNote:'다음 날 오전 8시 정리'});nt='손절은 규칙에 없어요. 오늘 시가는 많이 쓰는 참고 손절이에요.'}
 else if(st==='sw'){if(now.pos&&now.pos.s!=null)L=P(now.pos.e,now.pos.s,null,{tNote:'손절선 따라 올림'});else{let p19=-Infinity,hi=-Infinity,lo=Infinity;for(let j=Math.max(0,i-19);j<i;j++)p19=Math.max(p19,C[j]);for(let j=Math.max(0,i-19);j<=i;j++){hi=Math.max(hi,C[j]);lo=Math.min(lo,C[j])}L=P(Math.max(p19,C[i]),(hi+lo)/2,null,{cond:'일봉 종가가 닿으면 다음 날 시가',tNote:'손절선 따라 올림'})}}
 else if(st==='sr'&&n>201){const M5=srSma(C,5),M200=srSma(C,200),A2=srAtr(K,14)[i]||0,r2=srRsi(C,2)[i];const e=now.pos?now.pos.e:C[i];if(A2)L=P(e,e-2.5*A2,M5[i],{ref:true,cond:now.pos?'5일선 위로 마감하면 다음 날 시가에 매도':`지금 RSI(2) ${r2==null?'-':r2.toFixed(0)} · 10 아래로 마감하고 200일선(${Math.round(M200[i]).toLocaleString('en-US')}) 위면 다음 날 시가 매수`});nt='손절·목표는 참고값이에요. 원래 규칙은 손절 없이 5일선 위로 돌아오면 팔아요.'}
 else if(st==='pm'||st==='pp'||st==='pf'||st==='pr'||st==='pv'||st==='pt'){const w=now.pend,set=(d,e,s,t,o)=>{const q=P(e,s,t,o);if(d===1)L=q;else Sh=q};
  if(now.pos){if(now.pos.d===1)L=P(now.pos.e,now.pos.s,now.pos.t,{tNote:'시간 다 되면 정리'});else Sh=P(now.pos.e,now.pos.s,now.pos.t,{tNote:'시간 다 되면 정리'})}
  else if(now.sig)set(now.sig,now.e,now.s,now.t,{cond:'방금 신호: 다음 봉 시가',tNote:st==='pf'||st==='pp'?'8시간 안에 정리':'4시간 안에 정리'});
  else if(w&&st==='pv'&&w.aw!=null)set(w.d,w.aw,w.stp,w.ex,{cond:'6시간 안에 앵커 VWAP까지 되돌아오면 진입',tNote:'8시간 안에 정리'});
  else if(w&&st==='pt'&&w.lvl!=null){const d2=-w.d,s2=w.ex+w.d*0.25*(w.a||0);set(d2,w.lvl,s2,w.lvl+d2*2*Math.abs(w.lvl-s2),{cond:w.d===1?'15분봉이 24시간 최고가 아래로 다시 마감하면 다음 봉 시가 숏':'15분봉이 24시간 최저가 위로 다시 마감하면 다음 봉 시가 롱',tNote:'4시간 안에 정리'})}
  else if(w&&st==='pp')set(w.d,w.lim,w.stp,w.ex,{cond:'4시간 안에 이 가격까지 되돌아오면 진입',tNote:'8시간 안에 정리'});
  else if(w&&st==='pf'&&w.fh!=null)set(w.d,w.d===1?w.fh:w.fl,w.d===1?w.fl:w.fh,(w.d===1?w.fh:w.fl)+w.d*Math.abs(w.ex-w.s0),{cond:'15분봉이 깃발 밖으로 마감하면 다음 봉 시가',tNote:'목표는 깃대 길이만큼'});
  if(!L&&!Sh)nt=w?(st==='pf'?'급등·급락 뒤 깃발이 만들어지는 중이에요.':'급등·급락이 나왔어요.'):`지금은 급등·급락이 없어요. 1시간에 평소 흔들림의 ${st==='pr'?5:3}배(지금 약 ${A?Math.round(Math.max((st==='pr'?5:3)*A,0.01*px)).toLocaleString('en-US'):'-'}달러), 1% 넘게 움직이면 신호가 나와요.`}
 else if(st==='m3'&&n>41){const M5=srSma(C,5),M20=srSma(C,20),M40=srSma(C,40),m=M40[i];if(m!=null){if(now.pos){if(now.pos.d===1)L=P(now.pos.e,m,null,{tNote:'5선이 20선 아래로 가면 정리'});else Sh=P(now.pos.e,m,null,{tNote:'5선이 20선 위로 가면 정리'})}else{if(C[i]>m)L=P(C[i],m,null,{ref:true,cond:'5선>20선>40선 정배열이 새로 생기고 20선이 오르면 다음 봉 시가',tNote:'5선이 20선 아래로 가면 정리'});if(C[i]<m)Sh=P(C[i],m,null,{ref:true,cond:'5선<20선<40선 역배열이 새로 생기고 20선이 내리면 다음 봉 시가',tNote:'5선이 20선 위로 가면 정리'})}}nt=`지금 5선 ${Math.round(M5[i]).toLocaleString('en-US')} · 20선 ${Math.round(M20[i]).toLocaleString('en-US')} · 40선 ${Math.round(m).toLocaleString('en-US')}. 손절은 원래 규칙에 없어서 40선을 참고 손절로 넣었어요.`}
 else if(st==='lf'&&n>200){const M=srSma(C,200),m=M[i];if(m!=null)L=now.pos?P(now.pos.e,m,null,{tNote:'200일선 깨질 때까지 보유'}):P(Math.max(C[i],m),m,null,{cond:'일봉 종가가 200일선 위면 다음 날 시가에 현물 매수',tNote:'200일선 깨질 때까지 보유'})}
 else if((st==='wb'||st==='wm')&&n>53){const S20=srSma(C,20),E21=srEma(C,21),lo=st==='wb'?Math.min(S20[i],E21[i]):C[i-52],hi=st==='wb'?Math.max(S20[i],E21[i]):C[i-52];if(now.pos)L=P(now.pos.e,lo,null,{tNote:'규칙이 깨질 때까지 보유'});else L=P(Math.max(C[i],hi),lo,null,{cond:'주봉 종가가 이 위로 마감하면 다음 주 시가에 현물 매수',tNote:'규칙이 깨질 때까지 보유'})}
 else if(st==='wk'&&n>31){const M=srSma(C,30),m=M[i];if(m!=null){if(now.pos)L=P(now.pos.e,m,null,{tNote:'30주선 깨질 때까지 보유'});else L=P(Math.max(C[i],m),m,null,{cond:M[i]>M[i-1]?'주봉 종가가 30주선 위면 다음 주 시가에 현물 매수':'30주선이 아직 내려가는 중이라, 오르기 시작하고 종가가 그 위일 때 매수',tNote:'30주선 깨질 때까지 보유'})}}
 if(st==='vb'||st==='sw'||st==='wk'||st==='wb'||st==='wm'||st==='sr'||st==='lf')Sh={none:st[0]==='w'||st==='lf'?'주봉은 현물 롱만 봐요. 숏·선물은 안 해요.':'연구에서 코인은 롱 쪽만 잘 통해서 이 규칙은 숏을 안 해요.'};
 if(L&&!L.none)L.tr=tN(1);if(Sh&&!Sh.none)Sh.tr=tN(-1);now.plan={L,S:Sh,note:nt}}
if(now&&n>200&&(st==='wk'||st==='wb'||st==='wm')){const M2w=srSma(C,200)[n-1];if(M2w){now.w200=M2w;(now.lv||(now.lv=[])).push(['200주선 (큰 하락 때 바닥 참고)',M2w])}}
let bh=null;if(st==='lt'&&n>201){const a=K[200].o,b=K[n-1].c;bh=(b/a-1)*100}
return{trades:T,pos,now,bh,from:K[0].t,to:K[n-1].t+TF}}
function srStats(T,lt){const n=T.length;if(!n)return{n:0};const w=T.filter(x=>(lt?x.pct:x.R)>0).length;
 if(lt){let g=1;for(const x of T)g*=1+x.pct/100;return{n,wr:w/n,avgP:T.reduce((a,x)=>a+x.pct,0)/n,tot:(g-1)*100}}
 const Rs=T.filter(x=>x.R!=null).map(x=>x.R);let cum=0,pk=0,dd=0,ls=0,cl=0;for(const r of Rs){cum+=r;pk=Math.max(pk,cum);dd=Math.min(dd,cum-pk);if(r<0){cl++;ls=Math.max(ls,cl)}else cl=0}
 return{n,wr:w/n,avg:Rs.length?cum/Rs.length:0,sum:cum,dd,ls}}
//={SR,srRun,srStats,srEma,srAtr,srSma};

// ---- 차트분석: classic chart patterns with fixed textbook definitions, scored on this coin's own past candles. Display only; separate from the verdict. ----
const CP={
 engulf:{nm:'장악형 캔들',ds:['상승 장악형','하락 장악형'],tip:'앞 캔들 몸통을 반대 색 캔들이 통째로 덮음 (하락·상승 뒤)'},
 hammer:{nm:'망치형·유성형',ds:['망치형','유성형'],tip:'아래(위) 꼬리가 몸통의 2배 이상 (하락·상승 뒤)'},
 dbl:{nm:'쌍바닥·쌍봉',ds:['쌍바닥 돌파','쌍봉 이탈'],tip:'비슷한 높이의 저점(고점) 두 번, 그 사이 고점(저점)을 종가로 넘김'},
 brk:{nm:'50봉 돌파',ds:['50봉 고점 돌파','50봉 저점 이탈'],tip:'직전 50봉 최고가(최저가)를 종가로 처음 넘김'},
 tri:{nm:'삼각수렴 돌파',ds:['삼각수렴 위로 돌파','삼각수렴 아래로 이탈'],tip:'20봉 동안 고점은 낮아지고 저점은 높아지다가 종가로 빠져나감'},
 flag:{nm:'깃발형',ds:['상승 깃발','하락 깃발'],tip:'5봉에 평균 흔들림 3배 이상 급하게 움직인 뒤 좁게 쉬다가 같은 방향으로 돌파'},
 cross:{nm:'골든·데드크로스',ds:['골든크로스','데드크로스'],tip:'50봉 이동평균이 200봉 이동평균을 위(아래)로 뚫음'}
};
function cpSlope(a){const n=a.length;let sx=0,sy=0,sxy=0,sxx=0;for(let i=0;i<n;i++){sx+=i;sy+=a[i];sxy+=i*a[i];sxx+=i*i}return(n*sxy-sx*sy)/(n*sxx-sx*sx)}
// returns [{p,d,i}] for every completed pattern at candle i (uses only candles <= i)
function cpScan(K){const n=K.length,out=[],A=srAtr(K,14),C=K.map(x=>x.c),M50=srSma(C,50),M200=srSma(C,200),last={};const add=(p,d,i)=>{const k=p+d;if(last[k]!=null&&i-last[k]<4)return;last[k]=i;out.push({p,d,i})};
const PV=3,pl=[],ph=[];
for(let i=12;i<n;i++){const a=A[i];if(!a)continue;const k=K[i],q=K[i-1],body=Math.abs(k.c-k.o),rg=k.h-k.l;
 // swing points confirmed PV bars later
 const j=i-PV;if(j>=PV){let lo=true,hi=true;for(let x=j-PV;x<=j+PV;x++){if(x===j)continue;if(K[x].l<=K[j].l)lo=false;if(K[x].h>=K[j].h)hi=false}if(lo)pl.push(j);if(hi)ph.push(j)}
 if(q.c<q.o&&k.c>k.o&&k.o<=q.c&&k.c>=q.o&&body>=Math.abs(q.c-q.o)&&q.c<K[i-4].c)add('engulf',1,i);
 if(q.c>q.o&&k.c<k.o&&k.o>=q.c&&k.c<=q.o&&body>=Math.abs(q.c-q.o)&&q.c>K[i-4].c)add('engulf',-1,i);
 if(rg>0){const lw=Math.min(k.o,k.c)-k.l,uw=k.h-Math.max(k.o,k.c),b=Math.max(body,0.1*rg);if(lw>=2*b&&uw<=0.25*rg&&k.c<K[i-5].c)add('hammer',1,i);if(uw>=2*b&&lw<=0.25*rg&&k.c>K[i-5].c)add('hammer',-1,i)}
 if(pl.length>=2){const p2=pl[pl.length-1],p1=pl[pl.length-2];if(p2-p1>=5&&p2-p1<=60&&i>p2&&i-p2<=20&&Math.abs(K[p1].l-K[p2].l)<=0.5*(A[p2]||a)){let nk=-Infinity;for(let x=p1;x<=p2;x++)nk=Math.max(nk,K[x].h);if(k.c>nk&&q.c<=nk)add('dbl',1,i)}}
 if(ph.length>=2){const p2=ph[ph.length-1],p1=ph[ph.length-2];if(p2-p1>=5&&p2-p1<=60&&i>p2&&i-p2<=20&&Math.abs(K[p1].h-K[p2].h)<=0.5*(A[p2]||a)){let nk=Infinity;for(let x=p1;x<=p2;x++)nk=Math.min(nk,K[x].l);if(k.c<nk&&q.c>=nk)add('dbl',-1,i)}}
 if(i>=51){let hh=-Infinity,ll=Infinity;for(let x=i-50;x<i;x++){hh=Math.max(hh,K[x].h);ll=Math.min(ll,K[x].l)}let ph2=-Infinity,pl2=Infinity;for(let x=i-51;x<i-1;x++){ph2=Math.max(ph2,K[x].h);pl2=Math.min(pl2,K[x].l)}if(k.c>hh&&q.c<=ph2)add('brk',1,i);if(k.c<ll&&q.c>=pl2)add('brk',-1,i)}
 if(i>=21){const W=K.slice(i-20,i),sh=cpSlope(W.map(x=>x.h)),sl=cpSlope(W.map(x=>x.l));let hh=-Infinity,ll=Infinity;for(const x of W){hh=Math.max(hh,x.h);ll=Math.min(ll,x.l)}if(sh<0&&sl>0&&hh-ll<=4*a){if(k.c>hh&&q.c<=hh)add('tri',1,i);if(k.c<ll&&q.c>=ll)add('tri',-1,i)}}
 if(i>=12){const mv=K[i-6].c-K[i-11].c;let hh=-Infinity,ll=Infinity;for(let x=i-6;x<i;x++){hh=Math.max(hh,K[x].h);ll=Math.min(ll,K[x].l)}if(hh-ll<=1.5*a){if(mv>=3*a&&k.c>hh)add('flag',1,i);if(mv<=-3*a&&k.c<ll)add('flag',-1,i)}}
 if(M50[i]!=null&&M200[i]!=null&&M50[i-1]!=null&&M200[i-1]!=null){if(M50[i]>M200[i]&&M50[i-1]<=M200[i-1])add('cross',1,i);if(M50[i]<M200[i]&&M50[i-1]>=M200[i-1])add('cross',-1,i)}}
return{hits:out,A,M200}}
// outcome after a pattern at i: enter next open, stop 1 ATR, target 2 ATR, at most H bars. ok = +1 ATR reached before -1 ATR.
function cpOut(K,A,i,d,cost,H){const n=K.length;if(i+1>=n||!A[i])return null;const a=A[i],e=K[i+1].o,s=e-d*a,t=e+d*2*a,one=e+d*a;let ok=null,x=null;
 for(let j=i+1;j<n&&j<=i+H;j++){const c=K[j];const hs=d===1?c.l<=s:c.h>=s,h1=d===1?c.h>=one:c.l<=one,ht=d===1?c.h>=t:c.l<=t;if(ok==null){if(hs&&!h1)ok=false;else if(h1&&!hs)ok=true;else if(hs&&h1)ok=false}if(hs){x=s;break}if(ht){x=t;break}}
 if(x==null){if(i+H>=n)return{open:true};x=K[i+H].c}if(ok==null)ok=d*(x-e)>0;return{ok,R:(d*(x-e)-cost*(e+x))/a}}
function cpStats(K,cost,H){const sc=cpScan(K),S={},n=K.length;for(const h of sc.hits){if(h.i>=n-1)continue;const o=cpOut(K,sc.A,h.i,h.d,cost,H);if(!o||o.open)continue;const tr=sc.M200[h.i]==null?null:(h.d===1?K[h.i].c>sc.M200[h.i]:K[h.i].c<sc.M200[h.i]);
 for(const key of [h.p+'|'+h.d,...(tr?[h.p+'|'+h.d+'|t']:[])]){const g=S[key]||(S[key]={n:0,ok:0,R:0});g.n++;if(o.ok)g.ok++;g.R+=o.R}}
 const now=sc.hits.filter(h=>h.i>=n-3);const a=sc.A[n-1],m2=sc.M200[n-1];return{S,now,atr:a,m200:m2,last:K[n-1],n,from:K[0].t,to:K[n-1].t}}
//={CP,cpScan,cpOut,cpStats};

// ---- 계산기 속 작은 AI의 계산 부분 (앱과 Termux가 같이 씀). 시간봉·방향마다 로지스틱 회귀 하나. 판정·★·알림 계산에는 안 씀. ----
// 입력: 지표 조건(켜짐 1/꺼짐 0), 추세장 여부, RSI·ADX·펀딩비 위치, 분석 칸 차트 모양(최근 3봉 안), 상수 1.
// 정답: 그 캔들 종가에 들어가서 손절 ATR 1배, 목표 ATR 2배일 때 목표가 먼저 닿았나 (48봉 안, 비용 뺀 R도 같이).
// 앞 70%로 배우고 뒤 30%(배울 때 안 쓴 기간)로 시험: 확률 상위 20% 자리가 20번 이상, 평균 플러스, 전체보다 0.05R 이상 낫고, 우연일 확률 20% 이하면 통과.
const AIM_H=48,AIM_TR=2,AIM_TOP=0.2,AIM_VER=4,AIM_XK=[['m3upN','3줄 이평선 정배열 새로'],['m3dnN','3줄 이평선 역배열 새로'],['m3up','3줄 이평선 정배열 중'],['m3dn','3줄 이평선 역배열 중'],['rbUp','EMA 8·13·21 리본 위쪽'],['rbDn','EMA 8·13·21 리본 아래쪽'],['rbPbL','리본 위쪽에서 21선 눌림 반등'],['rbPbS','리본 아래쪽에서 21선 되돌림 하락'],['vwUp','VWAP 위'],['vwTL','VWAP 닿고 위로 마감'],['vwTS','VWAP 닿고 아래로 마감'],['bbRL','볼린저 아래 띠+RSI(7) 30 아래'],['bbRS','볼린저 위 띠+RSI(7) 70 위'],['stL','스토캐스틱 5·3·3 20 아래서 위로'],['stS','스토캐스틱 5·3·3 80 위서 아래로'],['spU','급등 (4봉에 ATR 3배)'],['spD','급락 (4봉에 ATR 3배)'],['spUv','거래량 터진 급등'],['spDv','거래량 터진 급락'],['spRtL','급등 뒤 절반 되돌림'],['spRtS','급락 뒤 절반 되돌림'],['spXU','과열 급등 (ATR 5배·RSI 80↑)'],['spXD','과열 급락 (ATR 5배·RSI 20↓)']];let AIM_PK_=null;const aimPKs=()=>AIM_PK_||(AIM_PK_=Object.keys(CP).flatMap(p=>[p+'L',p+'S']).concat(AIM_XK.map(x=>x[0])));
function aimPat(K){const n=K.length,o={};try{const sc=cpScan(K);for(const h of sc.hits){const key=h.p+(h.d>0?'L':'S');const a=o[key]||(o[key]=new Uint8Array(n));for(let j=h.i;j<Math.min(n,h.i+3);j++)a[j]=1}}catch(e){}
 try{const C=K.map(x=>x.c),M5=srSma(C,5),M20=srSma(C,20),M40=srSma(C,40),U=new Uint8Array(n),D=new Uint8Array(n),UN=new Uint8Array(n),DN=new Uint8Array(n);let lu=-99,ld=-99;for(let i=1;i<n;i++){if(M5[i]==null||M20[i]==null||M40[i]==null)continue;const u=M5[i]>M20[i]&&M20[i]>M40[i],d=M5[i]<M20[i]&&M20[i]<M40[i];U[i]=u?1:0;D[i]=d?1:0;if(u&&!U[i-1])lu=i;if(d&&!D[i-1])ld=i;if(u&&i-lu<3)UN[i]=1;if(d&&i-ld<3)DN[i]=1}o.m3up=U;o.m3dn=D;o.m3upN=UN;o.m3dnN=DN}catch(e){}
 // 초단타에서 많이 쓰는 신호들 (다른 시간봉에도 같이 넣어요): EMA 리본, 그날 VWAP, 볼린저+RSI(7), 스토캐스틱 5·3·3
 try{const C=K.map(x=>x.c),E8=srEma(C,8),E13=srEma(C,13),E21=srEma(C,21),R7=srRsi(C,7),SM=srSma(C,20),z=()=>new Uint8Array(n),a={rbUp:z(),rbDn:z(),rbPbL:z(),rbPbS:z(),vwUp:z(),vwTL:z(),vwTS:z(),bbRL:z(),bbRS:z(),stL:z(),stS:z()};
  let day=-1,pv=0,vv=0;const kk=new Array(n).fill(null),dd=new Array(n).fill(null);
  for(let i=0;i<n;i++){const k=K[i],dy=Math.floor(k.t/864e5);if(dy!==day){day=dy;pv=0;vv=0}const tp=(k.h+k.l+k.c)/3,v=k.v||0;pv+=tp*v;vv+=v;const vw=vv>0?pv/vv:null;
   if(E8[i]!=null&&E13[i]!=null&&E21[i]!=null){const up=E8[i]>E13[i]&&E13[i]>E21[i],dn=E8[i]<E13[i]&&E13[i]<E21[i];a.rbUp[i]=up?1:0;a.rbDn[i]=dn?1:0;if(up&&k.l<=E21[i]&&k.c>E13[i])a.rbPbL[i]=1;if(dn&&k.h>=E21[i]&&k.c<E13[i])a.rbPbS[i]=1}
   if(vw!=null){if(k.c>vw)a.vwUp[i]=1;if(k.l<=vw&&k.c>vw)a.vwTL[i]=1;if(k.h>=vw&&k.c<vw)a.vwTS[i]=1}
   if(i>=19&&SM[i]!=null){let q=0;for(let j=i-19;j<=i;j++)q+=(C[j]-SM[i])**2;const sd=Math.sqrt(q/20);if(R7[i]!=null){if(k.l<=SM[i]-2*sd&&R7[i]<30)a.bbRL[i]=1;if(k.h>=SM[i]+2*sd&&R7[i]>70)a.bbRS[i]=1}}
   if(i>=4){let hh=-Infinity,ll=Infinity;for(let j=i-4;j<=i;j++){hh=Math.max(hh,K[j].h);ll=Math.min(ll,K[j].l)}kk[i]=hh>ll?(k.c-ll)/(hh-ll)*100:50}
   if(i>=6&&kk[i]!=null&&kk[i-1]!=null&&kk[i-2]!=null){const ks=(kk[i]+kk[i-1]+kk[i-2])/3;dd[i]=ks;if(i>=8&&dd[i-1]!=null&&dd[i-2]!=null){const ds=(dd[i]+dd[i-1]+dd[i-2])/3,dp=dd[i-1]!=null&&dd[i-3]!=null?(dd[i-1]+dd[i-2]+dd[i-3])/3:null;if(dp!=null){if(dd[i-1]<=dp&&ks>ds&&ks<25)a.stL[i]=1;if(dd[i-1]>=dp&&ks<ds&&ks>75)a.stS[i]=1}}}}
  Object.assign(o,a)}catch(e){}
 // 급등·급락 (매매법 급등락 칸과 같은 기준: 4봉에 ATR 3배·1% 이상, 거래량 1.5배, 절반 되돌림, 과열 ATR 5배+RSI)
 try{const C=K.map(x=>x.c),A=srAtr(K,14),R14=srRsi(C,14),cs=[0];for(let i=0;i<n;i++)cs.push(cs[i]+(K[i].v||0));const z=()=>new Uint8Array(n),b={spU:z(),spD:z(),spUv:z(),spDv:z(),spRtL:z(),spRtS:z(),spXU:z(),spXD:z()};let lst=null;
  for(let i=104;i<n;i++){const a=A[i-4];if(a){const s0=K[i-3].o,m=C[i]-s0;if(Math.abs(m)>=3*a&&Math.abs(m)/s0>=0.01){const d=m>0?1:-1,vb=(cs[i-3]-cs[i-99])/96,vr=vb>0?(cs[i+1]-cs[i-3])/(4*vb):0;let ex=d===1?-Infinity:Infinity;for(let j=i-3;j<=i;j++)ex=d===1?Math.max(ex,K[j].h):Math.min(ex,K[j].l);
    for(let j=i;j<Math.min(n,i+3);j++){(d===1?b.spU:b.spD)[j]=1;if(vr>=1.5)(d===1?b.spUv:b.spDv)[j]=1;if(Math.abs(m)>=5*a&&(d===1?R14[i]>=80:R14[i]<=20))(d===1?b.spXU:b.spXD)[j]=1}
    if(!lst||lst.d!==d||i-lst.i>4)lst={d,s0,ex,i};else{lst.ex=d===1?Math.max(lst.ex,ex):Math.min(lst.ex,ex);lst.i=i}}}
   if(lst&&i-lst.i>0&&i-lst.i<=16){const mv=lst.ex-lst.s0,r38=lst.ex-mv*0.382,r62=lst.ex-mv*0.618;if(lst.d===1?K[i].l<=r38&&C[i]>=r62:K[i].h>=r38&&C[i]<=r62)(lst.d===1?b.spRtL:b.spRtS)[i]=1}}
  Object.assign(o,b)}catch(e){}return o}
function aimRow(A,i,pat,ids){const ix=[],vx=[];ids.forEach((id,j)=>{if(A.F[id]&&A.F[id][i]){ix.push(j);vx.push(1)}});let j=ids.length;const rg=A.reg&&A.reg[i];if(rg==='trend'){ix.push(j);vx.push(1)}j++;
 const r=A.r&&A.r[i];if(isFinite(r)){ix.push(j);vx.push((r-50)/50)}j++;const ad=A.adx&&A.adx[i];if(isFinite(ad)){ix.push(j);vx.push(Math.min(ad,60)/60)}j++;const fp=A.fundP&&A.fundP[i];if(fp!=null&&isFinite(fp)){ix.push(j);vx.push(fp-0.5)}j++;
 for(const k of aimPKs()){if(pat[k]&&pat[k][i]){ix.push(j);vx.push(1)}j++}ix.push(j);vx.push(1);return{ix,vx}}
const aimDim=ids=>ids.length+4+aimPKs().length+1;
function aimLab(K,atr,i,d,cost){const n=K.length,a=atr[i];if(i+1>=n||!(a>0))return null;const e=K[i].c,s=e-d*a,t=e+d*AIM_TR*a;for(let j=i+1;j<n&&j<=i+AIM_H;j++){const c=K[j];if(d===1?c.l<=s:c.h>=s)return{y:0,R:(-a-cost*(e+s))/a};if(d===1?c.h>=t:c.l<=t)return{y:1,R:(AIM_TR*a-cost*(e+t))/a}}if(i+AIM_H>=n)return null;const x=K[i+AIM_H].c;return{y:0,R:(d*(x-e)-cost*(e+x))/a}}
const aimP=(w,r)=>{let z=0;for(let k=0;k<r.ix.length;k++)z+=(w[r.ix[k]]||0)*r.vx[k];return 1/(1+Math.exp(-Math.max(-30,Math.min(30,z))))};
async function aimFit(rows,Y,m,w0,it,yieldFn){const w=w0&&w0.length===m?Float64Array.from(w0):new Float64Array(m),g=new Float64Array(m),n=rows.length,lr=0.8,l2=2e-3;
 for(let k=0;k<it;k++){g.fill(0);for(let q=0;q<n;q++){const r=rows[q],e=aimP(w,r)-Y[q];for(let t=0;t<r.ix.length;t++)g[r.ix[t]]+=e*r.vx[t]}for(let j=0;j<m;j++)w[j]-=lr*(g[j]/n+l2*w[j]);if(yieldFn&&k%30===29)await yieldFn()}return Array.from(w,x=>+x.toFixed(5))}

// 작은 신경망 (숨은 칸 8개): 조건끼리 섞인 관계도 배워요. 같은 시드라 같은 데이터면 같은 결과.
function nnInit(m,H){let s=11;const r=()=>{s=(s*16807)%2147483647;return s/2147483647-0.5};return{H,W1:Array.from({length:m*H},()=>r()*0.2),b1:new Array(H).fill(0),W2:Array.from({length:H},()=>r()*0.2),b2:0}}
function nnP(N,r){const H=N.H,h=new Float64Array(H);for(let u=0;u<H;u++){let z=N.b1[u];for(let k=0;k<r.ix.length;k++)z+=(N.W1[r.ix[k]*H+u]||0)*r.vx[k];h[u]=Math.tanh(z)}let o=N.b2;for(let u=0;u<H;u++)o+=N.W2[u]*h[u];return{p:1/(1+Math.exp(-Math.max(-30,Math.min(30,o)))),h}}
async function nnFit(rows,Y,m,ep,yieldFn,H=8){const N=nnInit(m,H),lr=0.03,l2=1e-4,n=rows.length,ord=[...Array(n).keys()];let s=3;
 for(let e=0;e<ep;e++){for(let q=n-1;q>0;q--){s=(s*16807)%2147483647;const j=s%(q+1),t=ord[q];ord[q]=ord[j];ord[j]=t}
  for(const q of ord){const r=rows[q],{p,h}=nnP(N,r),er=p-Y[q];for(let u=0;u<H;u++){const gh=er*N.W2[u]*(1-h[u]*h[u]);N.W2[u]-=lr*(er*h[u]+l2*N.W2[u]);N.b1[u]-=lr*gh;for(let k=0;k<r.ix.length;k++){const id=r.ix[k]*H+u;N.W1[id]-=lr*(gh*r.vx[k]+l2*N.W1[id])}}N.b2-=lr*er}if(yieldFn)await yieldFn()}
 const f=x=>+x.toFixed(4);return{H,W1:N.W1.map(f),b1:N.b1.map(f),W2:N.W2.map(f),b2:f(N.b2)}}
// one chance from whichever brain the model chose
const aimPred=(M,r)=>M.kind==='nn'&&M.nn?nnP(M.nn,r).p:aimP(M.w,r);
// names for every input, in the same order as aimRow
/* 시간대 재료 (사용자 12-28 "2번"): UTC 기준 아시아(0~7시)·유럽(7~13시)·미국(13~20시)·미국 장 시작(13:30~15:30)·늦은 밤(20~24시)·주말·월요일. 판정 학습과 안 섞이게 복사본에만 붙여요 */
const AIM_TN={t_as:'아시아 시간대',t_eu:'유럽 시간대',t_us:'미국 시간대',t_uo:'미국 장 시작 직후',t_nt:'미국 늦은 밤',t_we:'주말',t_mo:'월요일'};
function aimTimeA(K,A){const n=K.length,T={};for(const k in AIM_TN)T[k]=new Uint8Array(n);for(let i=0;i<n;i++){const dt=new Date(K[i].t),h=dt.getUTCHours()+dt.getUTCMinutes()/60,w=dt.getUTCDay();if(h<7)T.t_as[i]=1;else if(h<13)T.t_eu[i]=1;else if(h<20)T.t_us[i]=1;else T.t_nt[i]=1;if(h>=13.5&&h<15.5)T.t_uo[i]=1;if(w===0||w===6)T.t_we[i]=1;if(w===1)T.t_mo[i]=1}return{...A,F:{...A.F,...T}}}
function aimNames(ids){const L={...AIM_TN};for(const[a,b]of(typeof FEATS!=='undefined'?FEATS:[]).concat(typeof FEATS_S!=='undefined'?FEATS_S:[]))L[a]=String(b).replace(/^\[[^\]]*\]\s*/,'').replace(/\s*\([^)]*\)/g,'').split(':').pop().trim().slice(0,28);return[...ids.map(id=>L[id]||(/^m_/.test(id)&&typeof SR!=='undefined'&&SR[id.slice(2,-1)]?`매매법 ${SR[id.slice(2,-1)].nm}${SR[id.slice(2,-1)].sub?' '+SR[id.slice(2,-1)].sub:''} ${id.slice(-1)==='L'?'롱':'숏'} 자리`:id)),'추세장','RSI 높낮이','ADX(추세 세기)','펀딩비 위치',...aimPKs().map(k=>{const x=AIM_XK.find(y=>y[0]===k);if(x)return x[1];const p=k.slice(0,-1),d=k.slice(-1);return CP[p]?CP[p].ds[d==='L'?0:1]:k}),'기본']}
// why: how much each input that is on right now moves the chance (take it away and see), biggest first
function aimWhy(M,r,names){const p0=aimPred(M,r),out=[];for(let k=0;k<r.ix.length;k++){const j=r.ix[k];if(j===r.ix[r.ix.length-1])continue;const r2={ix:r.ix.filter((_,q)=>q!==k),vx:r.vx.filter((_,q)=>q!==k)};const c=p0-aimPred(M,r2);if(Math.abs(c)>=0.005)out.push([names[j]||String(j),c])}return out.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).slice(0,6)}
// train one model on closed candles K (with its analysis A) for side d ('L'/'S'); null when there is too little data
async function aimTrain(K,A,ids,pat,d,cost,yieldFn){const n=K.length,atr=A.atr,sg2=d==='L'?1:-1,I=[],Y=[],RR=[];for(let j=250;j<n;j++){const l=aimLab(K,atr,j,sg2,cost);if(!l)continue;I.push(j);Y.push(l.y);RR.push(l.R)}if(I.length<300)return null;
 const rows=I.map(j=>aimRow(A,j,pat,ids)),m=aimDim(ids),cut=Math.floor(I.length*0.7),trN=I.findIndex(j=>j>=I[cut]-AIM_H),tr=trN>0?trN:cut,tR=RR.slice(cut),tY=Y.slice(cut),all=tR.reduce((s,x)=>s+x,0)/tR.length;
 const score=ps=>{const ord=ps.map((p,q)=>q).sort((a,b)=>ps[b]-ps[a]),top=ord.slice(0,Math.max(1,Math.round(ord.length*AIM_TOP))),tm=top.reduce((s,q)=>s+tR[q],0)/top.length,sd=Math.sqrt(top.reduce((s,q)=>s+(tR[q]-tm)**2,0)/Math.max(1,top.length-1)),z=sd>0?tm/(sd/Math.sqrt(top.length)):0;
  return{thr:ps[top[top.length-1]],thr5:ps[ord[Math.max(0,Math.round(ord.length*0.05)-1)]],tm,p:z>0?Math.min(0.5,0.5*Math.exp(-0.717*z-0.416*z*z)):0.5,wr:top.filter(q=>tY[q]===1).length/top.length,n:top.length}};
 const wT=await aimFit(rows.slice(0,tr),Y.slice(0,tr),m,null,150,yieldFn),sL=score(rows.slice(cut).map(r=>aimP(wT,r)));
 const nT=await nnFit(rows.slice(0,tr),Y.slice(0,tr),m,12,yieldFn),sN=score(rows.slice(cut).map(r=>nnP(nT,r).p));
 const useNN=sN.tm>sL.tm+0.03,sc=useNN?sN:sL,base=Y.reduce((s,x)=>s+x,0)/Y.length,ok=sc.n>=20&&sc.tm>0&&sc.tm>=all+0.05&&sc.p<=0.2;
 const M={ver:AIM_VER,at:Date.now(),f:ids,kind:useNN?'nn':'lr',thr:sc.thr,thr5:sc.thr5,base,test:{n:sc.n,m:sc.tm,all,wr:sc.wr,p:sc.p,from:K[I[cut]].t,to:K[I[I.length-1]].t,N:tR.length,lr:+sL.tm.toFixed(4),nn:+sN.tm.toFixed(4)},ok,bars:n};
 if(useNN)M.nn=await nnFit(rows,Y,m,12,yieldFn);else M.w=await aimFit(rows,Y,m,wT,60,yieldFn);return M}
// a model as received from elsewhere (Termux through ntfy): check every field before use
function aimValid(M){const num=x=>typeof x==='number'&&isFinite(x)&&Math.abs(x)<100;if(!M||typeof M!=='object'||!Array.isArray(M.f)||M.f.length>400||!M.f.every(x=>typeof x==='string'&&/^[A-Za-z0-9]{1,24}$/.test(x)))return false;const m=aimDim(M.f);
 if(M.kind==='nn'){const N=M.nn;if(!N||!Number.isInteger(N.H)||N.H<1||N.H>16||!Array.isArray(N.W1)||N.W1.length!==m*N.H||!Array.isArray(N.b1)||N.b1.length!==N.H||!Array.isArray(N.W2)||N.W2.length!==N.H||!num(N.b2)||![N.W1,N.b1,N.W2].every(a=>a.every(num)))return false}
 else{M.kind='lr';if(!Array.isArray(M.w)||M.w.length!==m||!M.w.every(num))return false}
 for(const k of['thr','base','at'])if(typeof M[k]!=='number'||!isFinite(M[k]))return false;const T=M.test;if(!T||!['n','m','all','wr','p'].every(k=>typeof T[k]==='number'&&isFinite(T[k])))return false;return M.thr>=0&&M.thr<=1&&M.base>=0&&M.base<=1}
// split a model into ntfy-sized pieces (each under 3,500 letters) and put them back together
function aimPack(o){const t=JSON.stringify(o),id=Math.random().toString(36).slice(2,10),P=[];for(let i=0;i<t.length;i+=3400)P.push(t.slice(i,i+3400));return P.map((x,k)=>JSON.stringify({v:2,id,k,n:P.length,x}))}
// 연쇄 신호: 신호 A가 나오고 6봉 안에 신호 B가 새로 나오는 조합. 앞 70%에서 고르고(10번↑·평균 +0.1R↑), 배울 때 안 쓴 뒤 30%에서도 플러스(5번↑)인 것만 통과. 결과는 손절 ATR 1배·목표 2배·48봉, 비용 뺌.
const CH_W=6;
function chName(k){const x=AIM_XK.find(q=>q[0]===k);if(x)return x[1];const p=k.slice(0,-1),d=k.slice(-1);try{return CP[p].ds[d==='L'?0:1]}catch(e){return k}}
function chStats(K,A,pat,cost){const n=K.length,keys=aimPKs().filter(k=>pat[k]),atr=A.atr;if(n<400||!keys.length)return null;
 const L={L:new Array(n),S:new Array(n)};for(let i=250;i<n;i++){L.L[i]=aimLab(K,atr,i,1,cost);L.S[i]=aimLab(K,atr,i,-1,cost)}
 const cut=Math.floor(250+(n-250)*0.7),pre={},ev={};for(const k of keys){const a=pat[k],c=new Int32Array(n+1);for(let i=0;i<n;i++)c[i+1]=c[i]+(a[i]?1:0);pre[k]=c;const e=[];for(let i=250;i<n;i++)if(a[i]&&!a[i-1])e.push(i);ev[k]=e}
 const out=[],last=n-1,nowB=keys.filter(k=>pat[k][last]&&!pat[k][last-1]);
 for(const b of keys){const E=ev[b];if(E.length<8&&!nowB.includes(b))continue;for(const a of keys){if(a===b)continue;const ca=pre[a];for(const d of['L','S']){const tr=[],te=[];for(const i of E){if(ca[i]-ca[Math.max(0,i-CH_W)]<=0)continue;const l=L[d][i];if(!l)continue;(i+AIM_H<cut?tr:te).push(l.R)}
   if(tr.length<10)continue;const m=tr.reduce((s,x)=>s+x,0)/tr.length;if(m<0.1)continue;const tm=te.length?te.reduce((s,x)=>s+x,0)/te.length:0,tw=te.length?te.filter(r=>r>0).length/te.length:0;out.push({a,b,d,n:tr.length,m,tn:te.length,tm,tw,ok:te.length>=5&&tm>0})}}}
 out.sort((x,y)=>(y.ok-x.ok)||(y.tm-x.tm));const ok=out.filter(x=>x.ok);
 const act=ok.filter(x=>nowB.includes(x.b)&&pre[x.a][last]-pre[x.a][Math.max(0,last-CH_W)]>0);return{ok:ok.slice(0,8),act,cand:out.length,at:K[last].t}}

// 놓친 자리 학습 (사용자 12-25 "급등·급락에 탈 자리 충분했는데 놓쳐"): 과거에 H봉 안에 thr 넘게 움직인 큰 움직임의 시작점을 다 찾고,
// 그 직전(0~2봉 전)에 자주 먼저 나온 신호를 골라요(평소보다 2배 넘게 자주). 그 신호가 뜰 때마다 움직임 방향으로 들어갔다면(손절 ATR 1.5배·목표 3R·2H봉 안에 끝)
// 앞 70%에서도 뒤 30%(안 쓴 기간)에서도 비용 빼고 플러스인 것만 후보로 남겨요. 주문 없음, 모의 채점용.
function mlLab(K,atr,i,d,cost,H){const n=K.length,a=atr[i];if(i+1>=n||!(a>0))return null;const sl=1.5*a,e=K[i].c,s=e-d*sl,t=e+d*3*sl;for(let j=i+1;j<n&&j<=i+2*H;j++){const c=K[j];if(d===1?c.l<=s:c.h>=s)return(-sl-cost*(e+s))/sl;if(d===1?c.h>=t:c.l<=t)return(3*sl-cost*(e+t))/sl}if(i+2*H>=n)return null;const x=K[i+2*H].c;return(d*(x-e)-cost*(e+x))/sl}
function missLearn(K,A,pat,cost,H,thr){const n=K.length,atr=A.atr;if(n<600)return null;const st=250,cut=Math.floor(st+(n-st)*0.7);
 const mv=[];let lastL=-1e9,lastS=-1e9;for(let i=st;i<n-H;i++){const r=K[i+H].c/K[i].c-1;if(r>=thr&&i-lastL>H){mv.push({i,d:1,r});lastL=i}else if(r<=-thr&&i-lastS>H){mv.push({i,d:-1,r});lastS=i}}
 const keys=aimPKs().filter(k=>pat[k]),edge={};for(const k of keys){const a=pat[k],E=[];for(let i=st;i<n;i++)if(a[i]&&!a[i-1])E.push(i);edge[k]=E}
 const near=(E,i)=>{let lo=0,hi=E.length-1;while(lo<=hi){const m=(lo+hi)>>1;if(E[m]<i-2)lo=m+1;else if(E[m]>i)hi=m-1;else return true}return false};
 const out=[];for(const d of[1,-1]){const M=mv.filter(x=>x.d===d&&x.i<cut);if(M.length<10)continue;for(const k of keys){const E=edge[k];if(E.length<20)continue;const hit=M.filter(x=>near(E,x.i)).length;if(hit<6)continue;const base=E.filter(i=>i<cut).length/(cut-st)*3,lift=(hit/M.length)/Math.max(1e-9,base);if(lift<2)continue;
   const tr=[],te=[];for(const i of E){const R=mlLab(K,atr,i,d,cost,H);if(R==null)continue;(i<cut?tr:te).push(R)}const av=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;if(tr.length<30||te.length<10)continue;const mt=av(tr),me=av(te);if(mt>0.05&&me>0)out.push({k,d,lift:+lift.toFixed(2),hit,tr:{n:tr.length,m:+mt.toFixed(3)},te:{n:te.length,m:+me.toFixed(3),wr:+(te.filter(x=>x>0).length/te.length).toFixed(3)}})}}
 out.sort((a,b)=>b.te.m-a.te.m);const C=out.slice(0,6);
 const last30=mv.filter(x=>K[x.i].t>=K[n-1].t-30*864e5),caught=last30.filter(x=>C.some(c=>c.d===x.d&&near(edge[c.k],x.i))).length;
 return{moves:mv.length,mL:mv.filter(x=>x.d>0).length,mS:mv.filter(x=>x.d<0).length,last30:last30.length,caught,cands:C}}

// 복습·예습 (사용자 12-25 "과거 데이터 복습하고 미리 예습해서 경우의 수를 대입, 가상 시뮬로 합리적인 포지션"):
// 예습 = 지금과 가장 비슷했던 과거 순간(최근 움직임·변동성·RSI·50선 거리·거래량이 닮은 곳) 150개를 찾아, 그 뒤 H봉 동안 실제로 움직인 길을 그대로 대입해
// 롱·숏 × 손절(ATR 1·1.5·2·3배) × 목표(손절의 1·1.5·2·3배) 32가지를 가상으로 다 돌려 보고 평균 R(비용 뺌)이 가장 좋은 자리 하나를 골라요(사용자 12-25 "쉬는 게 너무 많아": 평균이 조금이라도 플러스면 모의로 들어가 데이터를 쌓고, +0.10R 아래는 '약한 자리'로 표시). 플러스인 게 하나도 없을 때만 쉬기.
// 고르는 기준: 목표 먼저 닿는 쪽이 손절 먼저보다 많고, 절반 넘게는 H봉 안에 목표나 손절에 닿는 자리만(시간 끝 청산 운에 기대지 않게).
// 복습 = 같은 예습을 과거에 그 시점까지의 데이터만 써서 다시 돌리고, 실제 결과로 채점해요(미래를 안 봐요). 주문 없음, 모의용.
const ANA_S=[1,1.5,2,3],ANA_M=[1,1.5,2,3];
// 레버리지 (사용자 12-25: 최소 5배, 5·10·15·20배별로 학습). 손절이 청산가 안쪽(청산까지 거리의 80%)이어야 그 레버리지로 들어갈 수 있어요.
const LEVS=[5,10,15,20],levSafe=L=>0.8*(1/L-0.005);
// 배율별 위험 (사용자 12-25 "15배 경고 20배 위험, 안전하면 안 붙이기"): 손절까지 거리가 청산까지 거리의 절반 안이면 안전(0), 80% 안이면 경고(1), 넘거나 청산이 먼저면 위험(2)
const levRisk=(e,s,L)=>{const r=(Math.abs(e-s)/e)/(1/L-0.005);return r<=0.5?0:r<=0.8?1:2},levWarn=(e,s)=>{if(!(e>0)||!isFinite(s))return'';const w=LEVS.map(L=>[L,levRisk(e,s,L)]).filter(x=>x[1]);return w.map(([L,k])=>`${L}배 ${k===2?'위험':'경고'}`).join(' · ')};
function anaFeat(K,A){const n=K.length,c=K.map(x=>x.c),atr=A.atr,F=[];const ema=new Array(n);let e=c[0];const k50=2/51;for(let i=0;i<n;i++){e=i?c[i]*k50+e*(1-k50):c[i];ema[i]=e}
 const rsi=new Array(n).fill(50);let ag=0,al=0;for(let i=1;i<n;i++){const ch=c[i]-c[i-1],g=Math.max(0,ch),l=Math.max(0,-ch);if(i<=14){ag+=g/14;al+=l/14}else{ag=(ag*13+g)/14;al=(al*13+l)/14}rsi[i]=al>0?100-100/(1+ag/al):100}
 let va=0,aa=0;const vs=[],as=[];for(let i=0;i<n;i++){vs.push(K[i].v||0);as.push(atr[i]||0)}
 for(let i=0;i<n;i++){const a=atr[i];if(!(a>0)||i<120){F.push(null);continue}let v20=0;for(let j=i-19;j<=i;j++)v20+=vs[j];v20/=20;let a100=0;for(let j=i-99;j<=i;j++)a100+=as[j];a100/=100;
  F.push([(c[i]-c[i-4])/a,(c[i]-c[i-16])/a,a100>0?a/a100:1,(rsi[i]-50)/10,(c[i]-ema[i])/a,v20>0&&vs[i]>0?Math.log(vs[i]/v20):0])}
 const sd=[0,0,0,0,0,0];let cnt=0;const mu=[0,0,0,0,0,0];for(const f of F)if(f){cnt++;for(let q=0;q<6;q++)mu[q]+=f[q]}for(let q=0;q<6;q++)mu[q]/=Math.max(1,cnt);for(const f of F)if(f)for(let q=0;q<6;q++)sd[q]+=(f[q]-mu[q])**2;for(let q=0;q<6;q++)sd[q]=Math.sqrt(sd[q]/Math.max(1,cnt))||1;
 return F.map(f=>f&&f.map((x,q)=>(x-mu[q])/sd[q]))}
function anaSim(K,A,F,i,H,cost,kN,lo,thr,lev){kN=kN||150;thr=isFinite(thr)?thr:0;const lvL=lo?[0]:(Array.isArray(lev)?lev:[lev||5]);const f=F[i],a=A.atr[i];if(!f||!(a>0))return null;const nb=[];for(let j=120;j<=i-H-1;j++){const g=F[j];if(!g||!(A.atr[j]>0))continue;let d=0;for(let q=0;q<6;q++)d+=(f[q]-g[q])**2;nb.push([d,j])}if(nb.length<kN*2)kN=Math.floor(nb.length/2);if(kN<40)return null;nb.sort((x,y)=>x[0]-y[0]);const N=nb.slice(0,kN).map(x=>x[1]);
 const cR=2*cost*K[i].c/a;let best=null;const all=[];
 for(const d of(lo?[1]:[1,-1]))for(const s of ANA_S)for(const m of ANA_M){let sum=0,w=0,l=0;const cr=cR/s;for(const j of N){const aj=A.atr[j],c0=K[j].c;let R=null;for(let t=1;t<=H;t++){const b=K[j+t];const fav=d===1?(b.h-c0)/aj:(c0-b.l)/aj,adv=d===1?(c0-b.l)/aj:(b.h-c0)/aj;if(adv>=s){R=-1-cr;l++;break}if(fav>=s*m){R=m-cr;w++;break}}if(R==null){R=d*(K[j+H].c-c0)/aj/s-cr}sum+=R}
   const ev=sum/N.length,o={d,s,m,ev:+ev.toFixed(3),pw:+(w/N.length).toFixed(3),ps:+(l/N.length).toFixed(3),n:N.length};all.push(o)}
 const mk=b=>({...b,e:K[i].c,sl:K[i].c-b.d*b.s*a,tp:K[i].c+b.d*b.s*b.m*a});
 const pickL=L=>{let b=null,pb=null;for(const o of all){if(L&&o.s*a/K[i].c>levSafe(L))continue;if(!pb||o.ev>pb.ev)pb=o;if(o.pw>=o.ps&&o.pw+o.ps>=0.5&&(!b||o.ev>b.ev))b=o}return b&&b.ev>thr?{...mk(b),lev:L,weak:b.ev<Math.max(0.1,thr+0.1)}:{none:true,lev:L,top:b,px:pb?{...mk(pb),lev:L}:null}};
 const byL={};for(const L of lvL)byL[L]=pickL(L);const main=byL[lvL[0]];return{...main,lv:byL}}
function anaReal(K,A,i,rec,H,cost){const a=A.atr[i],d=rec.d,e=K[i].c,sl=rec.s*a;for(let t=1;t<=H&&i+t<K.length;t++){const b=K[i+t];if(d===1?b.l<=e-sl:b.h>=e+sl)return(-sl-cost*(2*e))/sl;if(d===1?b.h>=e+sl*rec.m:b.l<=e-sl*rec.m)return(rec.m*sl-cost*2*e)/sl}if(i+H>=K.length)return null;return(d*(K[i+H].c-e)-cost*2*e)/sl}
function anaBack(K,A,H,cost,opt){opt=opt||{};const n=K.length,F=anaFeat(K,A),st=Math.max(300,Math.floor(n*0.45)),step=opt.step||Math.max(2,Math.floor(H/2)),R=[],rows=[],levs=opt.lo?[0]:(opt.levs||[5]),RL={};let skip=0;for(const L of levs)RL[L]=[];
 for(let i=st;i<n-H-1;i+=step){const r=anaSim(K,A,F,i,H,cost,opt.kN,opt.lo,opt.thr,levs);if(r&&r.lv)for(const L of levs){const q=r.lv[L];if(q&&!q.none){const x=anaReal(K,A,i,q,H,cost);if(x!=null)RL[L].push(x)}}if(!r||r.none){skip++;continue}const x=anaReal(K,A,i,r,H,cost);if(x==null)continue;R.push(x);rows.push({t:K[i].t,d:r.d,R:+x.toFixed(3),ev:r.ev})}
 const m=R.length?R.reduce((s,x)=>s+x,0)/R.length:0,wr=R.length?R.filter(x=>x>0).length/R.length:0;let p=0.5;if(R.length>1){const sd=Math.sqrt(R.reduce((s,x)=>s+(x-m)**2,0)/(R.length-1)),z=sd>0?m/(sd/Math.sqrt(R.length)):0;p=z>0?Math.min(0.5,0.5*Math.exp(-0.717*z-0.416*z*z)):0.5}
 const st2=A2=>{const m2=A2.length?A2.reduce((q,x)=>q+x,0)/A2.length:0,p2=stmPval(A2);return{n:A2.length,m:+m2.toFixed(3),wr:A2.length?+(A2.filter(x=>x>0).length/A2.length).toFixed(3):0,p:+p2.toFixed(3),ok:A2.length>=30&&m2>0&&p2<=0.2}},lvS={};for(const L of levs)if(L)lvS[L]=st2(RL[L]);
 const L=n-1,now=anaSim(K,A,F,L,H,cost,opt.kN,opt.lo,opt.thr,levs);return{lv:lvS,n:R.length,m:+m.toFixed(3),wr:+wr.toFixed(3),p:+p.toFixed(3),skip,ok:R.length>=30&&m>0&&p<=0.2,rows:rows.slice(-40),now,at:K[L].t}}

// 모든 봉 복습·예습 (사용자 12-25 "1분·5분·15분·30분·1시간·4시간·일봉·주봉 전부"): 봉마다 앞으로 볼 길이(H봉)와 봉 길이. 1일·주봉은 현물 롱만(사용자 12-21).
const ANA_TF={'1m':[30,6e4],'5m':[24,3e5],'15m':[16,9e5],'30m':[16,18e5],'1h':[24,36e5],'4h':[18,144e5],'1d':[10,864e5],'1w':[8,6048e5]},ANA_LO={'1d':1,'1w':1};
function anaAgg(K,ms,off){off=off||0;const W=[];for(const x of K){const t=Math.floor((x.t-off)/ms)*ms+off,l=W[W.length-1];if(l&&l.t===t){l.h=Math.max(l.h,x.h);l.l=Math.min(l.l,x.l);l.c=x.c;l.v=(l.v||0)+(x.v||0)}else W.push({t,o:x.o,h:x.h,l:x.l,c:x.c,v:x.v||0})}return W}

// 진입 기준 스스로 고치기 (사용자 12-25 "스스로 모의매매해서 변화되는 게 있어야지"): 기준 바로 아래 '연습' 자리가 실시간으로 플러스면 기준을 낮추고, 기준 바로 위 자리가 마이너스면 올려요.
// L: 끝난 모의 [{ev,R,pr(연습이면 1)}] (마지막 변경 뒤 것만), thr: 지금 기준. 바꿀 게 없으면 null.
function anaThrAdj(L,thr){thr=isFinite(thr)?thr:0;const below=L.filter(x=>x.pr&&x.ev<=thr&&x.ev>thr-0.15&&isFinite(x.R)),above=L.filter(x=>!x.pr&&x.ev>thr&&x.ev<=thr+0.15&&isFinite(x.R)),mean=A=>A.reduce((s,x)=>s+x.R,0)/A.length;
 if(below.length>=20&&mean(below)>0.05&&thr>-0.15)return{thr:+Math.max(-0.15,thr-0.05).toFixed(2),why:`기준 바로 아래 연습 자리 ${below.length}번이 평균 ${(mean(below)>=0?'+':'')+mean(below).toFixed(2)}R`,dir:-1};
 if(above.length>=20&&mean(above)<-0.05&&thr<0.3)return{thr:+Math.min(0.3,thr+0.05).toFixed(2),why:`기준 바로 위 자리 ${above.length}번이 평균 ${mean(above).toFixed(2)}R`,dir:1};return null}

// 급등락 진입 타이밍 복습·예습 (사용자 12-25 "급등락 들어갈 타이밍 학습 예습 복습"): 과거 급등락마다 7가지 진입 방법 × 손절 3 × 목표 3을 다 돌려 보고,
// 그때까지 끝난 급등락만으로 고른 방법이 다음 급등락에서 실제로 어땠는지 채점(복습). 최근 급등락일수록 크게 쳐서(40번 반감) 시장이 바뀌면 방법도 저절로 바뀌어요.
// [w봉 동안 몇 % 움직이면 급등락, 앞으로 볼 H봉]. 진입 기다리는 건 6봉까지.
const STM_TF={'1m':[3,0.6,30],'5m':[3,0.9,24],'15m':[4,1.6,16],'1h':[4,3,16]},STM_E=6,STM_S=[1,1.5,2],STM_M=[1.5,2,3];
const STM_V=[['now','바로 따라가기'],['p38','38% 되돌림 기다리기'],['p50','50% 되돌림 기다리기'],['p62','62% 되돌림 기다리기'],['brk','고점·저점 돌파 때'],['fnow','바로 반대로'],['ffail','꺾이면 반대로']],STM_NM=Object.fromEntries(STM_V);
function stmFind(K,w,thr,from){const E=[];let last=-1e9;for(let i=Math.max(w,from||0);i<K.length;i++){const c0=K[i-w].c;if(!(c0>0))continue;const mv=(K[i].c-c0)/c0*100;if(Math.abs(mv)<thr||i-last<=w)continue;const d=mv>0?1:-1;let hi=-Infinity,lo=Infinity;for(let j=i-w;j<=i;j++){if(K[j].h>hi)hi=K[j].h;if(K[j].l<lo)lo=K[j].l}E.push({i,t:K[i].t,d,ex:d>0?hi:lo,org:d>0?lo:hi,pct:+mv.toFixed(2)});last=i}return E}
// 한 급등락에서 한 방법: {R,e,st,tg,j} / {nf:1} 안 채워짐 / null 아직 결과 전
function stmOne(K,A,ev,v,s,m,H,cost){const i=ev.i,d=ev.d,a=A.atr[i];if(!(a>0))return{nf:1};const mv=Math.abs(ev.ex-ev.org);let dir=v==='fnow'||v==='ffail'?-d:d,e=null,j0=null,intra=false;
 if(v==='now'||v==='fnow'){e=K[i].c;j0=i}
 else{const f=v==='p38'?0.382:v==='p50'?0.5:v==='p62'?0.618:null,lim=f!=null?ev.ex-d*mv*f:null;
  for(let j=i+1;j<=i+STM_E;j++){if(j>=K.length)return null;const b=K[j];
   if(lim!=null){if(d>0?b.l<=lim:b.h>=lim){e=d>0?Math.min(lim,b.o):Math.max(lim,b.o);j0=j;intra=true;break}}
   else if(v==='brk'){if(d>0?b.h>ev.ex:b.l<ev.ex){e=d>0?Math.max(ev.ex,b.o):Math.min(ev.ex,b.o);j0=j;intra=true;break}}
   else if(v==='ffail'){const p=K[j-1];if(d>0?b.c<p.l:b.c>p.h){e=b.c;j0=j;break}}}
  if(e==null)return{nf:1}}
 const sl=s*a,st=e-dir*sl,tg=e+dir*sl*m,R=px=>(dir*(px-e)-cost*2*e)/sl;
 if(intra){const b=K[j0];if(dir>0?b.l<=st:b.h>=st)return{R:R(st),e,st,tg,j:j0}}
 for(let t=1;t<=H;t++){const j=j0+t;if(j>=K.length)return null;const b=K[j];if(dir>0?b.l<=st:b.h>=st)return{R:R(st),e,st,tg,j};if(dir>0?b.h>=tg:b.l<=tg)return{R:R(tg),e,st,tg,j}}
 return{R:R(K[j0+H].c),e,st,tg,j:j0+H}}
const STM_C=[];for(const[v]of STM_V)for(const s of STM_S)for(const m of STM_M)STM_C.push({v,s,m});
function stmPval(R){const n=R.length;if(n<2)return 0.5;const m=R.reduce((s,x)=>s+x,0)/n,sd=Math.sqrt(R.reduce((s,x)=>s+(x-m)**2,0)/(n-1)),z=sd>0?m/(sd/Math.sqrt(n)):0;return z>0?Math.min(0.5,0.5*Math.exp(-0.717*z-0.416*z*z)):0.5}
// 고르기: 끝난 급등락 가중 평균(기회당, 안 채워지면 0)이 가장 높은 방법
function stmPick(RES,upto,lo){let best=null;const n=upto.length;if(n<15)return null;for(let c=0;c<STM_C.length;c++){if(lo&&(STM_C[c].v==='fnow'||STM_C[c].v==='ffail'))continue;let sw=0,sr=0,fill=0;for(let q=0;q<n;q++){const r=RES[upto[q]][c];if(!r)continue;const w=Math.pow(0.5,(n-1-q)/40);sw+=w;if(!r.nf){sr+=w*r.R;fill+=w}}if(!sw)continue;const ev=sr/sw;if(!best||ev>best.ev)best={...STM_C[c],ev:+ev.toFixed(3),fill:+(fill/sw).toFixed(2),n}}return best}
function stmBack(K,A,tf,cost,opt){opt=opt||{};const[w,thr,H]=STM_TF[tf]||[3,1,16],EV=stmFind(K,w,thr,120),RES0=EV.map(ev=>STM_C.map(c=>stmOne(K,A,ev,c.v,c.s,c.m,H,cost)));
 const done=q=>EV[q].i+STM_E+H<K.length,all=[];for(let q=0;q<EV.length;q++)if(done(q))all.push(q);
 // 레버리지 L에선 손절이 청산 안쪽인 자리만 (아니면 안 들어간 것으로)
 const mask=L=>L?RES0.map(row=>row.map(r=>r&&!r.nf&&Math.abs(r.e-r.st)/r.e>levSafe(L)?{nf:1}:r)):RES0;
 const wf=RES=>{const R=[],rows=[];for(let q=0;q<EV.length;q++){if(!done(q))continue;const upto=[];for(let p=0;p<q;p++)if(EV[p].i+STM_E+H<EV[q].i)upto.push(p);const b=stmPick(RES,upto,opt.lo);if(!b||b.ev<=0)continue;const r=RES[q][STM_C.findIndex(c=>c.v===b.v&&c.s===b.s&&c.m===b.m)];if(!r||r.nf)continue;R.push(r.R);rows.push({t:EV[q].t,d:EV[q].d,v:b.v,R:+r.R.toFixed(3)})}
  const n=R.length,m=n?R.reduce((s,x)=>s+x,0)/n:0,p=stmPval(R);return{n,m:+m.toFixed(3),wr:n?+(R.filter(x=>x>0).length/n).toFixed(3):0,p:+p.toFixed(3),ok:n>=30&&m>0&&p<=0.2,rows,cur:stmPick(RES,all,opt.lo)}};
 const levs=opt.lo?[0]:(opt.levs||[5]),lv={};let main=null;for(const L of levs){const o=wf(mask(L));if(!main)main=o;if(L)lv[L]={n:o.n,m:o.m,wr:o.wr,p:o.p,ok:o.ok,cur:o.cur?{v:o.cur.v,s:o.cur.s,m:o.cur.m,ev:o.cur.ev}:null}}
 const RES=mask(levs[0]),vs=STM_V.filter(([v])=>!(opt.lo&&(v==='fnow'||v==='ffail'))).map(([v,nm])=>{let b=null;for(let c=0;c<STM_C.length;c++){if(STM_C[c].v!==v)continue;let sw=0,sr=0;for(let q=0;q<all.length;q++){const r=RES[all[q]][c];if(!r)continue;const wq=Math.pow(0.5,(all.length-1-q)/40);sw+=wq;if(!r.nf)sr+=wq*r.R}const ev=sw?sr/sw:0;if(!b||ev>b.ev)b={v,nm,ev:+ev.toFixed(3),s:STM_C[c].s,m:STM_C[c].m}}return b}).filter(Boolean).sort((x,y)=>y.ev-x.ev);
 return{ev:EV.length,n:main.n,m:main.m,wr:main.wr,p:main.p,ok:main.ok,cur:main.cur,vs,lv,rows:main.rows.slice(-12),last:EV.length?EV[EV.length-1]:null}}
// 지금 막 끝난 봉이 급등락 시작이면 그 급등락, 아니면 null
function stmNow(K,tf){const[w,thr]=STM_TF[tf]||[3,1];const L=K.length-1,E=stmFind(K,w,thr,Math.max(w,L-w*6));const e=E[E.length-1];return e&&e.i===L?e:null}
// 배운 방법을 말로: 진입 가격까지
function stmPlan(ev,c,a){const mv=Math.abs(ev.ex-ev.org),d=ev.d,dir=c.v==='fnow'||c.v==='ffail'?-d:d,f=c.v==='p38'?0.382:c.v==='p50'?0.5:c.v==='p62'?0.618:null;let e=null,how='';
 if(c.v==='now'||c.v==='fnow'){e=null;how='지금 가격에서'}else if(f!=null){e=ev.ex-d*mv*f;how=`${STM_NM[c.v].replace(' 기다리기','')} 가격까지 오면`}else if(c.v==='brk'){e=ev.ex;how=`${d>0?'고점':'저점'}을 넘으면`}else how='한 봉이 반대로 꺾여 닫히면';
 return{dir,e,how,sl:c.s*a,m:c.m}}
function stmAtr(K){const o=[];let a=0;for(let i=0;i<K.length;i++){const b=K[i],p=i?K[i-1].c:b.c,tr=Math.max(b.h-b.l,Math.abs(b.h-p),Math.abs(b.l-p));a=i<14?(a*i+tr)/(i+1):(a*13+tr)/14;o.push(a)}return o}

// 복기 핵심 (앱·Termux 같이 씀): T = 끝난 모의 {R,exitT,fillT,tf,how,fk}, segs(x) = [[종류,이름],...]
const FK_MIN=15;
function fkCore(T,F,now,segs,opt){opt=opt||{};now=now||Date.now();F=F&&typeof F==='object'?F:{};const rules=Array.isArray(F.rules)?F.rules.map(r=>({...r})):[],mean=A=>A.length?A.reduce((q,x)=>q+x.R,0)/A.length:0,sg2=v=>(v>=0?'+':'')+v.toFixed(2),pc=v=>Math.round(v*100)+'%';
 const C=T.filter(x=>isFinite(x.R)&&(x.exitT||0)>now-30*864e5),seg={};for(const x of C)for(const[k,v]of segs(x)){const q=seg[k+'|'+v]||(seg[k+'|'+v]={k,v,A:[]});q.A.push(x)}
 const ban=[],kkd=[],chg=[];
 for(const q of Object.values(seg)){const n=q.A.length;if(n<FK_MIN)continue;const m=mean(q.A),rest=C.filter(x=>!q.A.includes(x)),mr=mean(rest),wr=q.A.filter(x=>x.R>0).length/n,lost=q.A.reduce((s,x)=>s+x.R,0);
  if(m<=-0.25&&m<mr-0.2)ban.push({k:q.k,v:q.v,n,m,wr,mr,lost,tx:`${q.v}: ${n}번 승률 ${pc(wr)} · 평균 ${sg2(m)}R (나머지는 ${sg2(mr)}R)`});
  else if(m>=0.15&&m>mr+0.2)kkd.push({k:q.k,v:q.v,n,m,wr,mr,tx:`${q.v}: ${n}번 승률 ${pc(wr)} · 평균 ${sg2(m)}R (나머지는 ${sg2(mr)}R)`})}
 // 같은 거래 묶음이면 하나만 (예: '작은 AI 1분봉 숏'과 '1분봉 숏'이 똑같은 거래면 넓은 쪽)
 const dd=A=>{const seen=new Set();return A.sort((a,b)=>(a.k==='t'?0:1)-(b.k==='t'?0:1)).filter(x=>{const sig=x.n+'|'+(x.m||0).toFixed(4);if(seen.has(sig))return false;seen.add(sig);return true})};ban.splice(0,ban.length,...dd(ban));kkd.splice(0,kkd.length,...dd(kkd));
 ban.sort((a,b)=>a.lost-b.lost);kkd.sort((a,b)=>b.m*Math.sqrt(b.n)-a.m*Math.sqrt(a.n));
 // 손절 습관: 지자마자 손절, 시간 끝 정리
 const los=C.filter(x=>x.R<0),fast=los.filter(x=>x.how==='stop'&&TF_MS[x.tf]&&(x.exitT-(x.fillT||x.ts))<=2*TF_MS[x.tf]);if(!opt.noFast&&los.length>=FK_MIN&&fast.length/los.length>=0.4)ban.push({k:'q',v:'fast',n:fast.length,tx:`진 모의 ${los.length}번 중 ${fast.length}번(${pc(fast.length/los.length)})이 들어가고 2봉 안에 손절됐어요. 급하게 쫓아 들어갔거나 손절이 너무 가까웠어요.`});
 const tmo=C.filter(x=>x.how==='time'||x.how==='timeout');if(C.length>=FK_MIN&&tmo.length/C.length>=0.35)kkd.push({k:'q',v:'time',n:tmo.length,tx:`모의 ${C.length}번 중 ${pc(tmo.length/C.length)}가 목표·손절 전에 시간 끝으로 정리됐어요. 목표가 멀었을 수 있어요.`});
 // 규칙 다시 따지기
 for(const r of rules){if(!r.on)continue;const A=T.filter(x=>x.fk===r.id&&isFinite(x.R)),n=A.length,m=mean(A);r.n=n;r.m=+m.toFixed(3);
  if(n>=FK_MIN&&m>=0){r.on=false;r.off=now;r.why=`규칙 건 뒤 그 자리 모의 ${n}번 평균 ${sg2(m)}R로 다시 좋아져서 풀었어요`;chg.push(`개선 규칙 풀음: ${r.v} (${r.why})`)}
  else if(n>=30&&m<0&&!r.ok){r.ok=true;chg.push(`개선 맞음: ${r.v} → 규칙 건 뒤에도 ${n}번 평균 ${sg2(m)}R이라 계속 연습으로 돌려요`)}
  else if(now-r.at>14*864e5&&!r.ok){r.on=false;r.off=now;r.why='14일이 지나 다시 따져요';}}
 // 새 개선 규칙: 반성 자리(진입을 가를 수 있는 것) 중 손실 큰 순서로 3개까지
 for(const b of ban){if(b.k==='q')continue;if(rules.filter(r=>r.on).length>=3)break;if(rules.some(r=>r.on&&r.k===b.k&&r.v===b.v))continue;if(rules.some(r=>!r.on&&r.k===b.k&&r.v===b.v&&now-(r.off||0)<3*864e5&&/좋아져서/.test(r.why||'')))continue;
  const r={id:'fk'+now.toString(36)+rules.length,k:b.k,v:b.v,at:now,on:true,from:`${b.n}번 평균 ${sg2(b.m)}R`};rules.push(r);chg.push(`개선 규칙 걸음: ${b.v} → 앞으로 연습으로만 (최근 ${r.from})`)}
 const w1=C.filter(x=>x.exitT>now-7*864e5),w0=T.filter(x=>isFinite(x.R)&&x.exitT>now-14*864e5&&x.exitT<=now-7*864e5);
 const log=(Array.isArray(F.log)?F.log:[]).concat(chg.map(x=>({t:now,x}))).slice(-60);
 return{at:now,n:C.length,m:mean(C),w1:{n:w1.length,m:mean(w1),wr:w1.length?w1.filter(x=>x.R>0).length/w1.length:0},w0:{n:w0.length,m:mean(w0)},ban:ban.slice(0,8),kkd:kkd.slice(0,8),rules:rules.slice(-30),log}}

// 작은 AI 2 (사용자 12-25 "좋은 방법 쪽으로"): 작은 AI 재료에 매매법 칸 신호를 더한 두 번째 모델. 같은 봉의 매매법이 지금 롱·숏 자리에 들어가 있는지(그 봉 시점에 알 수 있는 것만)를 재료로 써요.
// 지금 작은 AI는 그대로 두고 옆에서 같이 돌려요. 실시간 30번씩 쌓이면 성적 좋은 쪽만 알려요.
function srFeat(K,tf,cost){if(typeof SR==='undefined'||typeof srRun!=='function')return null;const sts=Object.keys(SR).filter(s=>SR[s].tf===tf);if(!sts.length)return null;const n=K.length,F={};
 for(const st of sts){let T=[],P=null;try{const r=srRun(st,K,cost,0.0001,[]);T=(r.trades||[]).slice();P=r.pos}catch(e){continue}if(P&&isFinite(P.et))T.push({d:P.d,et:P.et,xt:Infinity});const L=new Uint8Array(n),S=new Uint8Array(n);
  for(const x of T){const a=x.et,b=x.xt,arr=x.d===1||x.d==='L'?L:S;for(let i=0;i<n;i++){const t=K[i].t;if(t<a)continue;if(t>=b)break;arr[i]=1}}
  if(L.some(v=>v))F['m_'+st+'L']=L;if(S.some(v=>v))F['m_'+st+'S']=S}return Object.keys(F).length?F:null}

// ---- 앞으로 예상 경로 (사용자 12-28 "앞으로 차트가 어떻게 움직일지 예상하는 것도"): 지금과 비슷했던 과거 kN개 자리(복습·예습과 같은 6가지 재료)를 찾아, 그 뒤 H봉 동안 실제로 움직인 길(가격 비율)을 모아 10·25·50·75·90% 줄을 만들어요. 미래 데이터는 안 써요(j ≤ i−H−1).
const FC_H={'1m':30,'5m':24,'15m':16,'30m':16,'1h':24,'4h':18,'1d':10};
function fcPath(K,A,F,i,H,kN){kN=kN||150;const f=F[i];if(!f||!(A.atr[i]>0))return null;const nb=[];for(let j=120;j<=i-H-1;j++){const g=F[j];if(!g||!(A.atr[j]>0))continue;let d=0;for(let q=0;q<6;q++)d+=(f[q]-g[q])**2;nb.push([d,j])}if(nb.length<kN*2)kN=Math.floor(nb.length/2);if(kN<40)return null;nb.sort((x,y)=>x[0]-y[0]);const N=nb.slice(0,kN).map(x=>x[1]);
 const qs=[0.1,0.25,0.5,0.75,0.9],q=[];for(let t=1;t<=H;t++){const r=N.map(j=>K[j+t].c/K[j].c-1).sort((a,b)=>a-b);q.push(qs.map(p=>r[Math.min(r.length-1,Math.floor(p*(r.length-1)))]))}const last=N.map(j=>K[j+H].c/K[j].c-1);return{q,up:last.filter(v=>v>0).length/last.length,n:N.length,H}}
// 과거 시점마다 그때까지 데이터만으로 예상해 보고 실제와 비교한 채점: 방향을 말한 것(오를 확률 55%↑ 또는 45%↓) 중 맞힌 비율, 실제 가격이 50%·80% 범위 안에 든 비율
function fcScore(K,A,F,H,pts){pts=pts||120;const n=K.length,step=Math.max(1,Math.floor((n-600-H)/pts));let N=0,call=0,hit=0,c50=0,c80=0;for(let i=n-1-H;i>=600&&N<pts;i-=step){const r=fcPath(K,A,F,i,H,150);if(!r)continue;const act=K[i+H].c/K[i].c-1,Q=r.q[H-1];N++;if(act>=Q[1]&&act<=Q[3])c50++;if(act>=Q[0]&&act<=Q[4])c80++;if(r.up>=0.55||r.up<=0.45){call++;if((r.up>=0.55)===(act>0))hit++}}return N?{n:N,call,hit:call?hit/call:0,c50:c50/N,c80:c80/N}:null}

// ---- 방법 의견 일치 시험 (12-28 "승률 더 올리고 싶은데?"): 재료가 서로 다른 4가지(작은 AI·매매법 규칙·앞으로 예상·큰 추세)가 같은 쪽일 때 성적이 정말 좋아지는지. 같은 재료끼리는 한 표로 묶어요(매매법 여러 개 = 매매법 한 표).
function agEma(K,p){const k=2/(p+1),o=new Array(K.length);let e=K[0].c;for(let i=0;i<K.length;i++){e=i?K[i].c*k+e*(1-k):K[i].c;o[i]=e}return o}
function agVote(K,A,pat,i,o){const v={ai:0,rule:0,fc:0,tr:0};try{const pl=o.ML&&(o.ML.w||o.ML.nn)?aimPred(o.ML,aimRow(A,i,pat,o.ML.f))>=o.ML.thr:false,ps=o.MS&&(o.MS.w||o.MS.nn)?aimPred(o.MS,aimRow(A,i,pat,o.MS.f))>=o.MS.thr:false;v.ai=pl&&!ps?1:ps&&!pl?-1:0}catch(e){}
 let l=0,s=0;for(const k in(o.SF||{})){if(o.SF[k][i]){if(/L$/.test(k))l++;else s++}}v.rule=Math.sign(l-s);
 if(o.F&&o.H&&!o.noFc){const r=fcPath(K,A,o.F,i,o.H,150);if(r)v.fc=r.up>=0.55?1:r.up<=0.45?-1:0}
 const c=K[i].c,e2=o.E200[i],e5=o.E50[i];v.tr=c>e2&&e5>e2?1:c<e2&&e5<e2?-1:0;return v}
function agPrep(K,A,tf,cost,ML,MS){return{ML,MS,SF:(()=>{try{return srFeat(K,tf,cost)||{}}catch(e){return{}}})(),F:anaFeat(K,A),H:FC_H[tf],E200:agEma(K,200),E50:agEma(K,50)}}
// 과거 시험: 작은 AI 모델이 배울 때 안 쓴 구간(from 이후)만, 진입은 방향마다 4봉 간격. 결과 = 손절 ATR 1배·목표 2배·48봉(작은 AI와 같은 채점)
async function agTest(K,A,pat,tf,cost,ML,MS,from,stride,yieldFn){const n=K.length,o=agPrep(K,A,tf,cost,ML,MS);let st=K.findIndex(x=>x.t>=from);if(st<260)st=260;const G={},put=(g,R,w)=>{const q=G[g]||(G[g]={n:0,s:0,w:0,R:[]});q.n++;q.s+=R;if(w)q.w++;q.R.push(R)},last={};
 for(let i=st;i<n-AIM_H-1;i+=stride){if(yieldFn&&(i-st)%(stride*200)===0)await yieldFn();const v=agVote(K,A,pat,i,o);for(const d of[1,-1]){const ag=['ai','rule','fc','tr'].filter(k=>v[k]===d).length,op=['ai','rule','fc','tr'].filter(k=>v[k]===-d).length;
   if(v.ai===d&&!(last['a'+d]>i-4)){const lb=aimLab(K,A.atr,i,d,cost);if(lb){last['a'+d]=i;const oth=ag-1;put('ai',lb.R,lb.y);put('ai'+oth,lb.R,lb.y);if(op)put('aiop',lb.R,lb.y)}}
   if(ag>=3&&op===0&&!(last['f'+d]>i-4)){const lb=aimLab(K,A.atr,i,d,cost);if(lb){last['f'+d]=i;put('f3',lb.R,lb.y)}}}}
 const out={};for(const g in G){const q=G[g],m=q.s/q.n,sd=Math.sqrt(q.R.reduce((a,x)=>a+(x-m)**2,0)/Math.max(1,q.n-1)),z=sd>0?m/(sd/Math.sqrt(q.n)):0;out[g]={n:q.n,m:+m.toFixed(3),wr:+(q.w/q.n).toFixed(3),p:+(z>0?Math.min(0.5,0.5*Math.exp(-0.717*z-0.416*z*z)):0.5).toFixed(3)}}return out}

// ---- 손절·목표 거리 다시 채점 (사용자 12-28 "익절라인 타이트하게", "손절 좀 더 여유롭게"): 끝난 모의 자리를 손절 배수 × 목표 거리 조합으로 같은 캔들에 다시 대입. 결과는 원래 손절 폭 = 1R 기준(공정 비교), 수수료 뺌, 한 캔들에 둘 다 닿으면 손절 먼저.
const SLTP_SM=[1,1.3,1.5,2],SLTP_TM=[0.5,0.7,1,'o',2];
function sltpSim(K,i,d,e,risk,sm,tm,half,H,cost){const st=e-d*risk*sm,tg=e+d*risk*tm,cR=2*cost*e/risk;let hf=false,sl=st;for(let j=i+1;j<K.length&&j<=i+H;j++){const c=K[j];if(d===1?c.l<=sl:c.h>=sl){const r=d*(sl-e)/risk;return{R:(hf?0.5+0.5*r:r)-cR,hit:'s',j}}if(half&&!hf&&(d===1?c.h>=e+d*risk:c.l<=e+d*risk)){hf=true;sl=e}if(d===1?c.h>=tg:c.l<=tg){const r=tm;return{R:(hf?0.5+0.5*r:r)-cR,hit:'t',j}}}if(i+H>=K.length)return null;const x=K[i+H].c,r=d*(x-e)/risk;return{R:(hf?0.5+0.5*r:r)-cR,hit:'x',j:i+H}}
/* 들어간 뒤 대응 (사용자 12-28 "대응도 학습시켜… 목표가가 짧아지면 알림, 손절라인을 더 올려야 하면 알림"): 들어간 자리를 봉마다 다시 보면서 손절을 본전·따라 올리기, 목표 줄이기, 시간 지나면 정리. 같은 봉에선 손절 먼저, 바뀐 값은 다음 봉부터 써요 */
const MG_R=['none','be:0.5','be:0.7','be:1','tr:1','tr:1.5','tr:2','sh:0.33','sh:0.5','tx:0.5','be:0.7+sh:0.5','tr:1.5+sh:0.5','be:0.7+tx:0.5'];
function mgLbl(r){if(!r||r==='none')return'그대로';return r.split('+').map(p=>{const[t,v]=p.split(':');return t==='be'?`+${v}R 가면 손절을 본전으로`:t==='tr'?`+1R 가면 손절을 ATR ${v}배로 따라 올리기`:t==='sh'?`시간 ${Math.round(+v*100)}% 지나도 +0.5R 못 가면 목표 절반으로`:t==='tx'?`시간 ${Math.round(+v*100)}% 지나도 +0.3R 못 가면 정리`:p}).join(' + ')}
function mgSim(K,i,d,e,s,g,H,rule,cost,end){const risk=Math.abs(e-s);if(!(risk>0))return null;const P={};for(const p of String(rule||'none').split('+')){const[t,v]=p.split(':');if(t!=='none')P[t]=+v}const cR=2*cost*e/risk,last=end==null?K.length-1:Math.min(end,K.length-1);let a=0,na=0;for(let j=Math.max(1,i-13);j<=i;j++){const c=K[j],p0=K[j-1];a+=Math.max(c.h-c.l,Math.abs(c.h-p0.c),Math.abs(c.l-p0.c));na++}const atr=na?a/na:risk;let sl=s,tg=g,pk=e,shd=false;const ev=[];for(let j=i+1;j<=i+H;j++){if(j>last)return{open:true,sl,tg,ev,j:last};const c=K[j];if(d===1?c.l<=sl:c.h>=sl)return{R:d*(sl-e)/risk-cR,hit:sl===s?'s':'m',j,ev,sl,tg};if(d===1?c.h>=tg:c.l<=tg)return{R:d*(tg-e)/risk-cR,hit:'t',j,ev,sl,tg};pk=d===1?Math.max(pk,c.h):Math.min(pk,c.l);const mfe=d*(pk-e)/risk,el=(j-i)/H;
  if(P.tx!=null&&el>=P.tx&&mfe<0.3){ev.push({j,t:c.t,k:'tx',px:c.c});return{R:d*(c.c-e)/risk-cR,hit:'x',j,ev,sl,tg}}
  if(P.be!=null&&mfe>=P.be){const ns=e+d*2*cost*e;if(d*(ns-sl)>0){sl=ns;ev.push({j,t:c.t,k:'be',sl})}}
  if(P.tr!=null&&mfe>=1){const ns=pk-d*P.tr*atr;if(d*(ns-sl)>0&&d*(c.c-ns)>0){sl=ns;ev.push({j,t:c.t,k:'tr',sl})}}
  if(P.sh!=null&&!shd&&el>=P.sh&&mfe<0.5){const nt=e+(tg-e)*0.5;if(d*(nt-c.c)>0){tg=nt;shd=true;ev.push({j,t:c.t,k:'sh',tg})}}}
 if(i+H>last)return{open:true,sl,tg,ev,j:last};const x=K[i+H].c;return{R:d*(x-e)/risk-cR,hit:'x',j:i+H,ev,sl,tg}}
/* 겹친 자리는 한 묶음 (12-28): 앞 자리가 끝나기 전에 들어간 자리는 같은 움직임이라 평균 하나로 */
function rowsEpi(R,K){const out=[];let cur=null,end=-1;for(const r of R){if(cur&&r.t<end){cur.push(r);end=Math.max(end,r.xe||r.t)}else{cur=[r];out.push(cur);end=r.xe||r.t}}return out.map(q=>{if(q.length===1)return q[0];const c={};for(const k in q[0].c)c[k]=q.reduce((s,r)=>s+r.c[k],0)/q.length;return{...q[0],c,nr:q.length}})}
function mgTest(K,T,cost){const ix=new Map(K.map((c,i)=>[c.t,i])),G={};for(const x of T){const i=ix.get(x.t);if(i==null)continue;const d=x.d==='L'?1:-1,H=x.h||48,row={t:x.t,c:{}};let ok=true;for(const r of MG_R){const q=mgSim(K,i,d,x.e,x.s,x.g,H,r,cost);if(!q||q.open){ok=false;break}row.c[r]=q.R;if(r==='none')row.xe=K[q.j].t}if(ok)(G[x.src]||(G[x.src]=[])).push(row)}
 const out={};for(const g in G){const R0=G[g].sort((a,b)=>a.t-b.t),raw=R0.length,R=rowsEpi(R0,K);if(R.length<10)continue;const mean=(A,k)=>A.reduce((s,r)=>s+r.c[k],0)/A.length,wr=(A,k)=>A.filter(r=>r.c[k]>0).length/A.length,h=Math.floor(R.length/2),E=R.slice(0,h),L2=R.slice(h);let bk='none',bm=-1e9;for(const k of MG_R){const m=mean(E,k);if(m>bm){bm=m;bk=k}}const dif=L2.map(r=>r.c[bk]-r.c.none),dm=dif.reduce((s,v)=>s+v,0)/dif.length,sd=Math.sqrt(dif.reduce((s,v)=>s+(v-dm)**2,0)/Math.max(1,dif.length-1)),z=sd>0?dm/(sd/Math.sqrt(dif.length)):0,p=z>0?Math.min(0.5,0.5*Math.exp(-0.717*z-0.416*z*z)):0.5;
  const top=MG_R.map(k=>[k,+mean(R,k).toFixed(3),+wr(R,k).toFixed(2)]).sort((a,b)=>b[1]-a[1]).slice(0,3);out[g]={n:R.length,raw,o:[+mean(R,'none').toFixed(3),+wr(R,'none').toFixed(2)],pick:bk,late:[L2.length,+mean(L2,bk).toFixed(3),+wr(L2,bk).toFixed(2),+mean(L2,'none').toFixed(3)],p:+p.toFixed(3),top}}return out}
function sltpTest(K,T,cost){const ix=new Map(K.map((c,i)=>[c.t,i])),G={};for(const x of T){const i=ix.get(x.t);if(i==null)continue;const risk=Math.abs(x.e-x.s),rt=Math.abs(x.g-x.e);if(!(risk>0)||!(rt>0))continue;const tmo=+(rt/risk).toFixed(2);for(const dir of['o','r']){const d=(x.d==='L'?1:-1)*(dir==='r'?-1:1),g=`${x.src}|${dir}`,q=G[g]||(G[g]={rows:[]});const row={t:x.t,c:{},rf:risk/x.e};let ok=true;for(const sm of SLTP_SM)for(const tm0 of SLTP_TM.concat(['h'])){const half=tm0==='h',tm=tm0==='o'||half?tmo:tm0;const r=sltpSim(K,i,d,x.e,risk,sm,tm,half,x.h||48,cost);if(!r){ok=false;break}row.c[`${sm}|${tm0}`]=r.R;if(sm===1&&tm0==='o')row.base=r;if(sm>1&&tm0==='o')row['w'+sm]=r}if(ok)q.rows.push(row)}}
 const out={};for(const g in G){const R=rowsEpi(G[g].rows.sort((a,b)=>a.t-b.t).map(r=>({...r,xe:r.base&&r.base.j!=null&&K[r.base.j]?K[r.base.j].t:r.t+(K.length>1?(K[1].t-K[0].t)*48:0)})),K);if(R.length<10)continue;const keys=Object.keys(R[0].c),mean=(A,k)=>A.reduce((s,r)=>s+r.c[k],0)/A.length,wr=(A,k)=>A.filter(r=>r.c[k]>0).length/A.length,h=Math.floor(R.length/2),E=R.slice(0,h),L2=R.slice(h);
  let bk='1|o',bm=-1e9;for(const k of keys){const m=mean(E,k);if(m>bm){bm=m;bk=k}}const dif=L2.map(r=>r.c[bk]-r.c['1|o']),dm=dif.reduce((s,v)=>s+v,0)/dif.length,sd=Math.sqrt(dif.reduce((s,v)=>s+(v-dm)**2,0)/Math.max(1,dif.length-1)),z=sd>0?dm/(sd/Math.sqrt(dif.length)):0,p=z>0?Math.min(0.5,0.5*Math.exp(-0.717*z-0.416*z*z)):0.5;
  const sm=+bk.split('|')[0],wi=R.filter(r=>r.base&&r.base.hit==='s'),rec=sm>1?wi.filter(r=>{const w=r['w'+sm];return w&&w.hit!=='s'&&w.R>0}).length:0,wor=sm>1?wi.filter(r=>{const w=r['w'+sm];return w&&w.hit==='s'}).length:0;
  const top=keys.map(k=>[k,mean(R,k),wr(R,k)]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,m,w])=>[k,+m.toFixed(3),+w.toFixed(2)]);
  const lq=L=>typeof levSafe==='function'?+(R.filter(r=>r.rf*sm>levSafe(L)).length/R.length).toFixed(2):null;out[g]={liq:[lq(5),lq(10),lq(20)],n:R.length,o:[+mean(R,'1|o').toFixed(3),+wr(R,'1|o').toFixed(2)],pick:bk,late:[L2.length,+mean(L2,bk).toFixed(3),+wr(L2,bk).toFixed(2),+mean(L2,'1|o').toFixed(3)],p:+p.toFixed(3),top,wide:wi.length?[wi.length,rec,wor]:null}}return out}

// 급등·급락 계산 (앱과 Termux가 같이 씀). 5분봉으로 5분·15분·1시간·4시간 움직임, 거래량 배수, 대응책 숫자.
const SPK_COST=0.00075; // 한쪽 비용: 수수료 0.05% + 슬리피지 0.025%
function spkL5(d,e,s,t,c){c=c==null?SPK_COST:c;if(!(e>0)||!isFinite(s)||!isFinite(t))return'';const g=(Math.abs(t-e)/e-2*c)*500,l=(Math.abs(e-s)/e+2*c)*500;const w=typeof levWarn==='function'?levWarn(e,s):'';return`5배 기준 증거금 목표 ${g>=0?'+':''}${g.toFixed(1)}% · 손절 −${l.toFixed(1)}% (수수료 포함)${w?' · '+w:''}`}
const SPK_WIN=[[1,'5분',0.6],[3,'15분',0.9],[12,'1시간',1.6],[48,'4시간',3]],SPK_W1=[[1,'1분',0.4],[3,'3분',0.6]],SPK_V1=3;
const spkF=v=>{const x=Math.abs(v);return(+v).toFixed(x>=1000?0:x>=10?2:4)},spkSg=v=>(v>=0?'+':'')+v.toFixed(1);
function spkCalc(k,sc=1){const WIN=SPK_WIN;return(()=>{const n=k.length-1,px=k[n].c,o=[];let vb=0,cn=0;for(let j=n-289;j<n;j++){if(j<0)continue;vb+=k[j].v;cn++}const vAvg=cn?vb/cn:0;
  for(const[b,nm,th]of WIN){if(n-b<300)continue;const ref=k[n-b+1].o;let hi=-1e18,lo=1e18,vw=0;for(let j=n-b+1;j<=n;j++){hi=Math.max(hi,k[j].h);lo=Math.min(lo,k[j].l);vw+=k[j].v}const pct=(px-ref)/ref*100;o.push({b,nm,th:th*sc,pct,vr:vAvg?vw/(vAvg*b):null,hi,lo,ref})}
  let h24=-1e18,l24=1e18;for(let j=Math.max(0,n-288-48);j<n-48;j++){h24=Math.max(h24,k[j].h);l24=Math.min(l24,k[j].l)}
  const v5=o.find(x=>x.b===1),early=v5&&v5.vr!=null&&v5.vr>=3&&Math.abs(v5.pct)>=0.35*sc;return{px,o,h24,l24,early}})()}
function spkPlan(d,top,px,h24,l24){const f=spkF;return(()=>{const up=d==='L',st=top.ref,ex=up?Math.max(top.hi,px):Math.min(top.lo,px),mv=ex-st,r38=ex-mv*0.382,r50=ex-mv*0.5,r62=ex-mv*0.618,vr=top.vr,real=vr!=null&&vr>=1.5,weak=vr!=null&&vr<1,brk=up?ex>h24:ex<l24,o=[];
  o.push(`거래량 평소의 ${vr==null?'?':vr.toFixed(1)}배: ${real?'진짜 쪽 (돈이 실제로 들어옴)':weak?'약함, 가짜일 수 있음':'보통'}${brk?` · 하루 ${up?'최고가':'최저가'} ${f(up?h24:l24)} ${up?'돌파':'이탈'}`:''}`);
  o.push('[대응책]');
  o.push(`1) 지금 따라 ${up?'사지':'팔지'} 마세요. 급하게 움직인 뒤엔 되돌림이 자주 와요.`);
  if(real||brk)o.push(`2) ${up?'롱':'숏'} 하려면 되돌림 기다리기: ${f(r38)}~${f(r50)} 근처에서 멈추면 진입 후보 · 손절 ${f(r62)} ${up?'아래':'위'} · 1차 목표 ${f(ex)} 다시 ${up?'돌파':'이탈'}`);
  else o.push(`2) 거래량이 받쳐 주지 않아요. ${f(r50)}까지 되돌아갈 수 있어요. 새로 들어가지 말고 지켜보세요.`);
  o.push(`3) ${up?'숏':'롱'} 들고 있으면: 손절가가 ${f(ex)}보다 ${up?'위':'아래'}인지 바로 확인하세요. 손절이 없으면 지금 거세요.`);
  o.push(`4) ${up?'롱':'숏'} 들고 있으면: 일부 익절하거나 손절을 본전(진입가)으로 옮기세요. ${f(r38)} ${up?'아래':'위'}로 마감하면 남은 것도 조심.`);
  o.push('앱 판정·지표 칸에서 큰 방향을 같이 보세요. 주문은 직접 하세요.');return o})()}
function spkPick(k,sc=1,ST=null,k1=null){const R=spkCalc(k,sc);if(k1&&k1.length>70){try{const o1=spkCalc1(k1,sc);R.o=[...o1,...R.o];R.px=k1[k1.length-1].c}catch(e){}}let hit=R.o.filter(x=>Math.abs(x.pct)>=x.th&&(!x.m1||(x.vr!=null&&x.vr>=SPK_V1)));if(!hit.length&&R.early)hit=[R.o.find(x=>x.b===1)];if(!hit.length)return{...R,top:null};const top=hit.reduce((m,x)=>Math.abs(x.pct)/x.th>Math.abs(m.pct)/m.th?x:m),d=top.pct>0?'L':'S',up=d==='L',small=Math.abs(top.pct)<top.th;const pl=spkPlan(d,top,R.px,R.h24,R.l24),bs=spkBest(d,ST);const trd=spkTrade(d,top,R.px,bs.best||null);if(trd&&trd.ok){const i2=pl.findIndex(x=>/^2\) .*되돌림 기다리기/.test(x));if(i2>=0)pl[i2]=`2) ${up?'롱':'숏'} 하려면 되돌림 기다리기: ${spkF(trd.e)} 근처까지 오면 진입 후보 · 손절 ${spkF(trd.s)} ${up?'아래':'위'} · 목표 ${spkF(trd.t)} (위험의 ${trd.rr.toFixed(1)}배${trd.wide?', 수수료 때문에 넓힘':''})`}if(bs.best&&bs.best.st==='pm'){const mid=(top.ref+(up?Math.max(top.hi,R.px):Math.min(top.lo,R.px)))/2;pl[2]=`1) 과거 성적은 따라가기가 가장 나았어요. 들어가려면 작게, 손절은 움직임 절반(${spkF(mid)}) ${up?'아래':'위'}, 목표는 위험의 2배, 4시간 안에 정리.`}else if(bs.best&&(bs.best.st==='pr'||bs.best.st==='pt')){pl[2]=`1) 과거 성적은 ${bs.best.nm}(${up?'숏':'롱'})가 가장 나았어요. 매매법 칸 급등락 > ${bs.best.nm}에서 숫자를 보세요.`}if(bs.length)pl.splice(pl.length-1,0,...bs);return{...R,top,d,small,bs,title:`${up?'급등':'급락'}${small?' 시작?':''} ${top.nm} ${spkSg(top.pct)}% (${spkF(R.px)})`,trade:trd,lines:[R.o.map(x=>`${x.nm} ${spkSg(x.pct)}%`).join(' · '),`지금 ${spkF(R.px)} · ${top.nm} 전 ${spkF(top.ref)}`,`[들어간다면${trd.vf?'':', 검증 전 참고만'}] ${trd.d===1?'롱':'숏'} · 진입 ${spkF(trd.e)} ${trd.how} · 손절 ${spkF(trd.s)} · 목표 ${spkF(trd.t)} · 손익비 1:${trd.rr.toFixed(1)} (${trd.nm}${trd.wide?', 수수료 때문에 넓힘':''}) · ${spkL5(trd.d,trd.e,trd.s,trd.t)}`,...pl]}}
// 급등락 매매법 4가지의 과거 성적(같은 방향 거래만)으로 "지금 쓸 만한 방법"을 골라 줘요. S[st]={L:{n,wr,avg},S:{...}}
const SPK_ST=[['pm','따라가기'],['pp','되돌림 진입'],['pf','깃발 돌파'],['pv','앵커 VWAP'],['pt','가짜 돌파 반대'],['pr','과열 반대']];
function spkStat(T){const o={};for(const k of['L','S']){const A=T.filter(x=>(x.d===1)===(k==='L')&&x.R!=null&&isFinite(x.R)),n=A.length;o[k]={n,wr:n?A.filter(x=>x.R>0).length/n:0,avg:n?A.reduce((a,x)=>a+x.R,0)/n:0}}return o}
function spkStatV(T,live){const h=spkStat(T),o={};for(const k of['L','S']){const half=T.filter(x=>(x.d===1)===(k==='L')&&x.R!=null&&isFinite(x.R)),cut=Math.floor(half.length*0.7),te=half.slice(cut).map(x=>x.R),lv=(live||[]).filter(x=>(x.d===1)===(k==='L')&&x.R!=null&&isFinite(x.R)).map(x=>x.R),oo=te.length?{n:te.length,avg:te.reduce((a,x)=>a+x,0)/te.length}:null,ll=lv.length?{n:lv.length,avg:lv.reduce((a,x)=>a+x,0)/lv.length,p:vPval(lv)}:null;o[k]={...h[k],stage:vStage(h[k],oo,ll),live:ll}}return o}
function spkBest(d,S){if(!S)return[];const up=d==='L',rows=SPK_ST.map(([st,nm])=>{const dir=st==='pr'||st==='pt'?(up?'S':'L'):(up?'L':'S'),q=S[st]&&S[st][dir];return q?{st,nm,dir,...q}:null}).filter(Boolean);if(!rows.length)return[];
 const sg=v=>(v>=0?'+':'')+v.toFixed(2),ok=rows.filter(x=>x.n>=20&&x.avg>0).sort((a,b)=>((b.stage||0)-(a.stage||0))||(b.avg-a.avg)),o=['[과거 BTC 급등락 매매법 성적 (15분봉, 비용 뺌)]',rows.map(x=>`${x.nm} ${x.dir==='L'?'롱':'숏'} ${x.n}번 · 승률 ${x.n?Math.round(x.wr*100):0}% · ${sg(x.avg)}R${x.stage!=null?' · '+VL_NM[x.stage]:''}`).join('\n')];
 o.best=ok[0]||null;o.rows=rows;o.push(ok.length?`지금 쓸 만한 방법: ${ok[0].nm} (${ok[0].dir==='L'?'롱':'숏'}, 과거 ${ok[0].n}번 평균 ${sg(ok[0].avg)}R). 매매법 칸에서 진입·손절·목표를 보세요.`:'과거에 20번 넘게 플러스였던 방법이 아직 없어요. 이번엔 쉬는 게 나아요.');return o}

// 급등락 때 들어간다면: 방향·진입·손절·목표. 과거 성적이 가장 나은 방법(없으면 50% 되돌림)으로 정해요.
function spkTrade(d,top,px,best){const up=d==='L',sd=up?1:-1,ex=up?Math.max(top.hi,px):Math.min(top.lo,px),mv=ex-top.ref,r50=ex-mv*0.5,r786=ex-mv*0.786,k=best?best.st:'pp',nm=best?best.nm:'되돌림 진입';let o;
 if(k==='pm'){const s=top.ref+mv*0.5,rk=sd*(px-s);o=rk>0?{d:sd,e:px,s,t:px+sd*2*rk,how:'지금 가격 (따라가기)'}:null}
 else if(k==='pr'||k==='pt'){const s=ex+mv*0.1,t=r50;o=-sd*(px-s)>0&&-sd*(t-px)>0?{d:-sd,e:px,s,t,how:'지금 가격 (반대로)'}:null}
 if(!o)o={d:sd,e:r50,s:r786,t:ex,how:'지정가 (움직임 50% 되돌림)'};
 // 목표가 너무 가까웠어요 (사용자 12-25 "목표가가 너무 타이트해"): 목표는 위험의 2배 이상·움직임 1.618배 연장까지, 수수료·슬리피지가 손절 폭의 25%를 넘으면 손절·목표를 같이 넓혀요.
 {const rk=Math.abs(o.e-o.s);if(rk>0){const ext=o.d===sd?ex+sd*Math.abs(mv)*0.618:o.t,t2=o.e+o.d*Math.max(2*rk,o.d*(ext-o.e));o.t=t2;const W=costWiden(o.d,o.e,o.s,o.t,SPK_COST,0.25);if(W.w){const r2=Math.abs(o.e-W.s);o.s=W.s;o.t=o.e+o.d*Math.max(2*r2,Math.abs(ext-o.e));o.wide=true}}}
 const rr=Math.abs(o.t-o.e)/Math.abs(o.e-o.s);return{...o,nm,rr,vf:!!(best&&(best.stage||0)>=1),ok:isFinite(rr)&&rr>0&&Math.sign(o.e-o.s)===o.d&&Math.sign(o.t-o.e)===o.d}}

// 1분봉: 잡음이 많아서 기준을 높게 (1분 0.4%·3분 0.6% + 거래량이 최근 1시간 평균의 3배 이상일 때만)
function spkCalc1(k,sc=1){const n=k.length-1,o=[];if(n<70)return o;const px=k[n].c;let vb=0,cn=0;for(let j=n-63;j<n-3;j++){if(j<0)continue;vb+=k[j].v||0;cn++}const vAvg=cn?vb/cn:0;
 for(const[b,nm,th]of SPK_W1){const ref=k[n-b+1].o;let hi=-1e18,lo=1e18,vw=0;for(let j=n-b+1;j<=n;j++){hi=Math.max(hi,k[j].h);lo=Math.min(lo,k[j].l);vw+=k[j].v||0}o.push({b,nm,th:th*sc,pct:(px-ref)/ref*100,vr:vAvg?vw/(vAvg*b):null,hi,lo,ref,m1:true})}return o}
// 뉴스 등급: 'A' 진짜 큰 일(늘 알림) · 'B' 클 수도 있음(가격이 실제로 움직일 때만 알림) · null 알림 안 함(매일 나오는 자금 흐름·전망·시황·인터뷰)
const NEWS_A=/\b(hack(?:ed|er|s)?|exploit(?:ed)?|stolen|drain(?:ed)?|ETF\S*\s+(?:approv\w*|reject\w*|den(?:y|ied|ies))|(?:approv\w*|reject\w*|den(?:y|ied|ies))\s+(?:\w+\s+){0,3}ETF|Fed\s+(?:cuts|raises|hikes|lowers|holds)|FOMC\s+(?:decision|cuts|raises|holds)|SEC\s+(?:sues|charges)|bankrupt\w*|insolven\w*|halt(?:s|ed)?\s+withdrawals?|depeg\w*|Mt\.? ?Gox\s+(?:moves?|transfers?|wallet)|ban(?:s|ned)?\s+(?:crypto|bitcoin))\b|해킹|탈취|ETF\S{0,8}\s?(?:승인|거부|거절)|(?:기준)?금리\s?(?:인하|인상|동결)\s?(?:결정|단행)|연준\S{0,4}\s?금리\s?(?:인하|인상|동결)|파산|출금\s?(?:중단|정지)|디페그|마운트곡스\S{0,4}\s?(?:이체|상환|이동)|(?:가상자산|암호화폐|코인|비트코인)\S{0,4}\s?(?:전면\s?)?금지/i;
const NEWS_B=/\b(ETFs?|SEC|CFTC|FOMC|Fed|Powell|rate (?:cut|hike)|interest rate|CPI|liquidat\w*|lawsuit|delist\w*|Tether|MicroStrategy|Strategy buys|Saylor|BlackRock|tariff|whale)\b|금리|연준|파월|청산|상장폐지|소송|(?:가상자산|암호화폐|코인|디지털자산|스테이블코인) ?(?:규제|법)|관세|테더|고래/i;
const NEWS_NO=/\b(inflows?|outflows?|net flows?|predict\w*|forecast\w*|could|might|may|analyst\w*|price analysis|weekly|recap|opinion|podcast|interview|explained|how to|what is|says|thinks|expects?|odds)\b|순유입|순유출|유입|유출|전망|예상|가능성|분석가|시황|주간|브리핑|칼럼|인터뷰|오늘의|마감|정리|\?$/i;
// 양자·암호 보안 뉴스 (사용자 12-24, 코인 관련만): 양자컴퓨터·암호 약점 이야기가 비트코인·코인과 같이 나올 때만 B급(가격도 같이 움직이면 알림)
const NEWS_Q=/\b(quantum|post-quantum|PQC|cryptograph\w*|ECDSA|Schnorr|lattice|NSA)\b|양자|암호 ?(?:취약|약점|해독|공격|깨)|격자 ?(?:기반|암호)/i,NEWS_QC=/\b(bitcoin|BTC|crypto\w*|blockchain|Satoshi|wallets?|Zcash|ZEC|Ethereum|ETH|coins?)\b|비트코인|코인|가상자산|암호화폐|블록체인|지갑|이더리움/i;
function newsGrade(title){const t=String(title||'');if(NEWS_A.test(t))return'A';if(NEWS_Q.test(t)&&NEWS_QC.test(t)&&(/\b(quantum|post-quantum|PQC|lattice|NSA|ECDSA|Schnorr)\b|양자|격자|암호 ?(?:취약|약점|해독|공격|깨)/i.test(t)||/cryptograph\w*\s+(?:flaw|weakness|attack|break|vulnerab\w*|upgrade)/i.test(t)))return'B';if(!NEWS_B.test(t))return null;if(NEWS_NO.test(t)&&!/\b(?:[5-9]\d{2}|\d{1,3},\d{3}) ?million|\bbillion\b|\d+(?:\.\d+)?\s?억\s?달러|\d{2,}억\s?달러/i.test(t))return null;if(/순유입|순유출|inflow|outflow/i.test(t)&&!/\bbillion\b|\d{2,}억\s?달러|[5-9]\d{2}\s?million/i.test(t))return null;return'B'}
// 검증 사다리 (모든 방법에 같은 기준): 1 과거 시험 20번↑ 플러스(비용 뺌) · 2 배울 때 안 쓴 기간 10번↑ 플러스 · 3 실시간 모의 30번↑ 플러스 · 4 실시간 우연 확률 20%↓
const VL_NM=['검증 전','1단계 과거 시험 통과','2단계 안 쓴 기간 통과','3단계 실시간 30번 통과','4단계 우연 아님'];
function vPval(R){const n=R.length;if(n<2)return 0.5;const m=R.reduce((s,x)=>s+x,0)/n,sd=Math.sqrt(R.reduce((s,x)=>s+(x-m)**2,0)/(n-1)),z=sd>0?m/(sd/Math.sqrt(n)):0;return z>0?Math.min(0.5,0.5*Math.exp(-0.717*z-0.416*z*z)):0.5}
function vStage(h,o,l){const ok=(q,n)=>q&&q.n>=n&&q.avg>0;let s=0;if(ok(h,20))s=1;if(s===1&&(o==null||ok(o,10)))s=2;if(s>=1&&ok(l,30))s=Math.max(s,3);if(s>=3&&l&&l.p!=null&&l.p<=0.2)s=4;if(!h&&ok(l,30))s=l.p!=null&&l.p<=0.2?4:3;return s}

// Termux 알림용 (읽기 쉽게): 결론 → 목표·진입·손절 → 거래량 진짜/가짜 → 들고 있을 때 → 과거에 통한 방법만. 급등·급락 같은 모양.
function spkMsg(R){const up=R.d==='L',top=R.top,T=R.trade,n=v=>v==null||!isFinite(v)?'-':Math.abs(v)>=1000?Math.round(v).toLocaleString('en-US'):(+v).toFixed(Math.abs(v)>=10?2:4),sg=v=>(v>=0?'+':'')+v.toFixed(2),pc=v=>(v>=0?'+':'−')+Math.abs(v).toFixed(1)+'%',L='━━━━━━━━━━',bs=R.bs||[],best=bs.best||null,vr=top.vr,real=vr!=null&&vr>=1.5,weak=vr!=null&&vr<1;
 const act=best?(best.st==='pm'?`👉 지금: 작게 따라가기 가능 (과거 성적 1등: ${best.nm})`:best.st==='pr'||best.st==='pt'?`👉 지금: 반대로 노려볼 자리 (과거 성적 1등: ${best.nm})`:`👉 지금: 따라 ${up?'사지':'팔지'} 말고 ${best.nm} 자리 기다리기`):`👉 지금: 따라 ${up?'사지':'팔지'} 마세요. 기다리기`;
 const o=[act,L];if(T&&T.ok){o.push(`${T.d===1?'🟢 롱':'🔴 숏'} 들어간다면 (${T.nm})`,`🎯 목표  ${n(T.t)}`,`➡️ 진입  ${n(T.e)}  ${T.how.replace(/^지정가 \(움직임 50% 되돌림\)$/,'되돌림 지정가')}`,`🛑 손절  ${n(T.s)}`,`손익비 1:${T.rr.toFixed(1)}`,L)}
 const ws=(R.o||[]).filter(x=>x===top||['15분','1시간','4시간'].includes(x.nm)).slice(0,4);o.push(`📊 거래량 ${vr==null?'?':vr.toFixed(1)+'배'} → ${real?`진짜 ${up?'급등':'급락'}`:weak?'약함, 가짜일 수도':'보통'}`,ws.map(x=>`${x.nm} ${pc(x.pct)}`).join(' · '),L);
 o.push(`${up?'숏':'롱'} 들고 있으면: 손절 확인 (없으면 지금 걸기)`,`${up?'롱':'숏'} 들고 있으면: 절반 익절, 손절은 본전으로`,L);
 const good=(bs.rows||[]).filter(x=>x.n>=8&&x.avg>0).sort((a,b)=>b.avg-a.avg).slice(0,2);o.push(good.length?'✅ 과거에 통한 방법: '+good.map(x=>`${x.nm} ${x.dir==='L'?'롱':'숏'} ${sg(x.avg)}R (${x.n}번${x.stage>=1?'':', 검증 전'})`).join(' · '):'과거에 통한 방법 없음 → 이번엔 쉬는 게 나아요');o.push('주문은 직접 하세요.');
 return{title:`${up?'🔺 급등':'🔻 급락'}${R.small?' 시작?':''} BTC ${n(R.px)} (${top.nm} ${pc(top.pct)})`,body:o.join('\n')}}
// 모의 매매 손절 넓히기 (사용자 12-23): 사고팔 때 비용(c = 한 번 비용 비율)이 손절 폭의 15%를 넘으면, 비용이 딱 15%가 되게 손절을 넓히고 목표도 같은 손익비로 옮겨요. d=1 롱, −1 숏.
function costWiden(d,e,s,t,c,lim=0.15){const rk=Math.abs(e-s),cost=2*c*e;if(!(rk>0)||!(cost>0)||cost<=lim*rk)return{s,t,w:false};const rr=t!=null&&isFinite(t)?Math.abs(t-e)/rk:2,rk2=cost/lim;return{s:e-d*rk2,t:e+d*rr*rk2,w:true,s0:s,t0:t}}

// 영어 뉴스 제목 한국어 번역 (사용자 12-25 "영어로된 뉴스는 한국어로 자동번역"): 구글 번역 무료 주소(키 없음). 공개 뉴스 제목만 보내요. 실패하면 원문 그대로.
const TR_HAN=/[\uac00-\ud7a3]/;
async function trKo(text,fetchFn){const t=String(text||'').trim();if(!t||TR_HAN.test(t))return null;try{const f=fetchFn||fetch,r=await f('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=ko&dt=t&q='+encodeURIComponent(t.slice(0,300)),{signal:typeof AbortSignal!=='undefined'&&AbortSignal.timeout?AbortSignal.timeout(10000):undefined});if(!r.ok)return null;const j=await r.json();if(!Array.isArray(j)||!Array.isArray(j[0]))return null;const o=j[0].map(x=>Array.isArray(x)&&typeof x[0]==='string'?x[0]:'').join('').replace(/[\u200b-\u200d\ufeff]/g,'').replace(/[<>]/g,'').replace(/\s+/g,' ').trim().slice(0,220);return o&&TR_HAN.test(o)?o:null}catch(e){return null}}

// ---- AI 매매법 (진화 방식, 앱과 Termux가 같이 씀) ----
// AI가 기존 매매법에 묶이지 않고 재료부터 스스로 매매법을 짜요. 재료: 가격 움직임(ATR 배수)·거래량 배수·N봉 고점/저점 돌파·EMA 위아래·봉 모양·시간대(대만 시간)·지표 조건·차트 모양·추세장/횡보장.
// 매매법 하나 = 조건 1~3개가 새로 다 맞으면 그 봉 종가에 진입 + 방향 + 손절(ATR 배수) + 목표(손절의 몇 배) + 최대 보유 봉 수.
// 진화: 무작위 80개 → 과거 앞 60%로 점수(비용 뺀 평균 R × √횟수, 세 구간 고르게 플러스일수록 좋음) → 잘 된 것끼리 섞고(교배) 조금씩 바꿔서(돌연변이) 30세대.
// 전날 살아남은 매매법도 씨앗으로 다시 넣고, 실시간 모의 최근 10번이 −0.2R보다 나쁜 건 빼요.
// 검증: 다음 20%(고르기용)에서 플러스인 것 중 상위 3개(+탐색 후보 합쳐 6개까지 모의 진입), 마지막 20%(한 번도 안 쓴 기간)에서 8번↑·플러스여야 모의 매매. 여러 개를 시험한 만큼 기준을 높여 우연 확률 ≤ 0.2/3이면 "검증 통과".
// 판정·★ 기준에는 안 섞고, 주문 기능 없음.
const EV_VER=1,EV_SL=[0.75,1,1.5,2],EV_TP=[1,1.5,2,3],EV_HB=[12,24,48,96],EV_POP=80,EV_GEN=30;
function evRng(seed){let a=seed>>>0||1;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function evHash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
const EV_Q=(()=>{const o=[];for(const n of[1,3,6,12,24])for(const t of[-3,-2,-1,1,2,3])o.push(`q:ret:${n}:${t}`);for(const t of[1.5,2,3])o.push(`q:vol:${t}`);o.push('q:volLo');for(const n of[12,24,48,96]){o.push(`q:hi:${n}`);o.push(`q:lo:${n}`)}
 for(const n of[20,50,100,200]){o.push(`q:ab:${n}`);o.push(`q:be:${n}`)}o.push('q:cTop','q:cBot','q:wkLo','q:wkHi','q:big','q:small');for(let b=0;b<6;b++)o.push(`q:hr:${b}`);return o})();
// 재료 하나를 봉마다 켜짐(1)/꺼짐(0)으로 계산 (한 번 계산하면 기억)
function evPrim(K,A,key,M){if(M[key])return M[key];const n=K.length,o=new Uint8Array(n),C=K.map(x=>x.c),at=A.atr,p=key.split(':'),ty=p[1];
 if(ty==='ret'){const N=+p[2],t=+p[3];for(let i=N;i<n;i++){const a=at[i];if(!(a>0))continue;const r=(C[i]-C[i-N])/a;if(t>0?r>=t:r<=t)o[i]=1}}
 else if(ty==='vol'||ty==='volLo'){const t=+p[2]||0;let s=0;for(let i=0;i<n;i++){s+=K[i].v||0;if(i>=48)s-=K[i-48].v||0;if(i<48)continue;const av=(s-(K[i].v||0))/47;if(!(av>0))continue;const r=(K[i].v||0)/av;if(ty==='vol'?r>=t:r<=0.6)o[i]=1}}
 else if(ty==='hi'||ty==='lo'){const N=+p[2];for(let i=N;i<n;i++){let m=ty==='hi'?-Infinity:Infinity;for(let j=i-N;j<i;j++)m=ty==='hi'?Math.max(m,K[j].h):Math.min(m,K[j].l);if(ty==='hi'?C[i]>m:C[i]<m)o[i]=1}}
 else if(ty==='ab'||ty==='be'){const N=+p[2],E=srEma(C,N);for(let i=N;i<n;i++){if(E[i]==null)continue;if(ty==='ab'?C[i]>E[i]:C[i]<E[i])o[i]=1}}
 else if(ty==='hr'){const b=+p[2];for(let i=0;i<n;i++){const h=Math.floor(((K[i].t/36e5)+8)%24);if(Math.floor(h/4)===b)o[i]=1}}
 else{for(let i=1;i<n;i++){const k=K[i],rg=k.h-k.l,bd=Math.abs(k.c-k.o),a=at[i];if(!(rg>0))continue;const cp=(k.c-k.l)/rg;
   if(ty==='cTop'&&cp>=0.8)o[i]=1;else if(ty==='cBot'&&cp<=0.2)o[i]=1;else if(ty==='wkLo'&&Math.min(k.o,k.c)-k.l>=2*Math.max(bd,rg*0.05))o[i]=1;else if(ty==='wkHi'&&k.h-Math.max(k.o,k.c)>=2*Math.max(bd,rg*0.05))o[i]=1;else if(ty==='big'&&a>0&&rg>=2*a)o[i]=1;else if(ty==='small'&&a>0&&rg<=0.5*a)o[i]=1}}
 return M[key]=o}
// 쓸 수 있는 재료 목록 (원재료 + 지표 조건 + 차트 모양 + 장세)
function evKeys(A,pat){const ks=EV_Q.slice();for(const id in(A.F||{}))if(A.F[id]&&A.F[id].length)ks.push('f:'+id);for(const k of aimPKs())if(pat[k])ks.push('p:'+k);ks.push('x:trend','x:range');return ks}
function evArr(K,A,pat,key,M){if(key[0]==='!'){if(M[key])return M[key];const b=evArr(K,A,pat,key.slice(1),M);if(!b)return null;const o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b[i]?0:1;return M[key]=o}if(key.startsWith('s:')||key.startsWith('m:'))return M[key]||null;if(key.startsWith('q:'))return evPrim(K,A,key,M);if(key.startsWith('f:'))return A.F[key.slice(2)]||null;if(key.startsWith('p:'))return pat[key.slice(2)]||null;
 if(M[key])return M[key];const n=K.length,o=new Uint8Array(n);for(let i=0;i<n;i++){const t=A.reg&&A.reg[i]==='trend';o[i]=(key==='x:trend'?t:!t)?1:0}return M[key]=o}
const evId=g=>`${g.d>0?'L':'S'}|${g.c.slice().sort().join('+')}|${g.sl}|${g.tp}|${g.h}`;
function evFire(arr,i){for(const x of arr)if(!x||!x[i])return false;for(const x of arr)if(!x[i-1])return true;return false}
// 매매법 하나를 [a,b) 구간에서 돌려 보기: 한 번에 하나만 들고, 비용 뺀 R
function evSim(K,A,pat,g,a,b,cost,M){const arr=g.c.map(k=>evArr(K,A,pat,k,M));if(arr.some(x=>!x))return null;const at=A.atr,R=[],T=[];let busy=-1;
 for(let i=Math.max(a,1);i<b;i++){if(i<=busy||!evFire(arr,i))continue;const v=at[i];if(!(v>0))continue;const e=K[i].c,d=g.d,sl=g.sl*v,s=e-d*sl,t=e+d*g.tp*sl;let ex=null,j;
  for(j=i+1;j<K.length&&j<=i+g.h;j++){const c=K[j];if(d===1?c.l<=s:c.h>=s){ex=s;break}if(d===1?c.h>=t:c.l<=t){ex=t;break}}
  if(ex==null){if(i+g.h>=K.length)break;j=i+g.h;ex=K[j].c}if(j>=b)break;R.push((d*(ex-e)-cost*(e+ex))/sl);T.push(i);busy=j}return{R,T}}
const evSt=R=>{const n=R.length;if(!n)return{n:0,m:0,wr:0};const m=R.reduce((s,x)=>s+x,0)/n;return{n,m,wr:R.filter(x=>x>0).length/n}};
function evFit(K,A,pat,g,a,b,cost,M){const r=evSim(K,A,pat,g,a,b,cost,M);if(!r||r.R.length<20)return{f:-9,st:r?evSt(r.R):{n:0,m:0}};const st=evSt(r.R),w=(b-a)/3;let pos=0;
 for(let q=0;q<3;q++){const P=r.R.filter((x,z)=>r.T[z]>=a+q*w&&r.T[z]<a+(q+1)*w);if(P.length>=3&&P.reduce((s,x)=>s+x,0)>0)pos++}
 return{f:st.m*Math.sqrt(Math.min(st.n,150))-(3-pos)*0.4-(g.c.length-1)*0.05,st}}
function evRand(rnd,keys){const pick=a=>a[Math.floor(rnd()*a.length)],nc=rnd()<0.5?2:rnd()<0.7?1:3,c=[];while(c.length<nc){const k=pick(keys);if(!c.includes(k))c.push(k)}return{c,d:rnd()<0.5?1:-1,sl:pick(EV_SL),tp:pick(EV_TP),h:pick(EV_HB)}}
function evMut(rnd,g,keys){const pick=a=>a[Math.floor(rnd()*a.length)],x={c:g.c.slice(),d:g.d,sl:g.sl,tp:g.tp,h:g.h},r=rnd();
 if(r<0.35){const k=pick(keys);if(!x.c.includes(k))x.c[Math.floor(rnd()*x.c.length)]=k}else if(r<0.5&&x.c.length<3){const k=pick(keys);if(!x.c.includes(k))x.c.push(k)}else if(r<0.6&&x.c.length>1)x.c.splice(Math.floor(rnd()*x.c.length),1)
 else if(r<0.7)x.sl=pick(EV_SL);else if(r<0.8)x.tp=pick(EV_TP);else if(r<0.9)x.h=pick(EV_HB);else x.d=-x.d;return x}
function evCross(rnd,a,b){const pool=[...new Set(a.c.concat(b.c))],c=[];const nc=Math.min(pool.length,rnd()<0.5?a.c.length:b.c.length);while(c.length<nc){const k=pool[Math.floor(rnd()*pool.length)];if(!c.includes(k))c.push(k)}return{c,d:rnd()<0.5?a.d:b.d,sl:rnd()<0.5?a.sl:b.sl,tp:rnd()<0.5?a.tp:b.tp,h:rnd()<0.5?a.h:b.h}}
const evP=R=>{const n=R.length;if(n<2)return 0.5;const m=R.reduce((s,x)=>s+x,0)/n,sd=Math.sqrt(R.reduce((s,x)=>s+(x-m)**2,0)/(n-1)),z=sd>0?m/(sd/Math.sqrt(n)):0;return z>0?Math.min(0.5,0.5*Math.exp(-0.717*z-0.416*z*z)):0.5};
// 진화 한 번 (하루 한 번). seeds: 전날 살아남은 매매법, bad: 실시간 모의가 나빠서 뺄 매매법 id
async function evRun(K,A,pat,cost,opt,yieldFn){opt=opt||{};const n=K.length;if(n<900)return null;const st0=250,c1=Math.floor(st0+(n-st0)*0.6),c2=Math.floor(st0+(n-st0)*0.8),keys=evKeys(A,pat),M={},
 // 기존 매매법 신호도 재료로: 그 매매법이 진입한 봉 바로 앞 봉에 켜짐. 기존 매매법 원래 성적(같은 구간)도 비교용으로 기억
 ix=new Map(K.map((k,i)=>[k.t,i])),RB={},rseed=[];for(const st in(opt.rules||{})){const T=opt.rules[st]||[];for(const d of[1,-1]){const key=`s:${st}:${d>0?'L':'S'}`,o=new Uint8Array(n),seg=[[],[],[]];let any=0;
  for(const x of T){if(x.d!==d)continue;const j=ix.get(x.et);if(j==null||j<1)continue;const q=evSigBar(K,x,j);o[q]=1;any++;const z=q<c1?0:q<c2?1:2;if(isFinite(x.R))seg[z].push(x.R)}
  if(any<10)continue;M[key]=o;keys.push(key);RB[key]={tr:evSt(seg[0]),va:evSt(seg[1]),te:evSt(seg[2])};for(const[sl,tp]of[[1,2],[1.5,1.5],[0.75,3]])rseed.push({c:[key],d,sl,tp,h:48})}}
 // 시장 데이터(미결제약정·롱숏 비율·청산·호가 등) 재료: Termux가 90일 넘게 모았을 때만 들어와요
 for(const k in(opt.extra||{})){const o=opt.extra[k];if(o&&o.length===n){M[k]=o;keys.push(k)}}
 // 돌아보기: 전날 살아남은 매매법이 배우는 기간(앞 60%)에서 진 거래·이긴 거래를 비교해, 진 거래에 유난히 많던 조건은 "그때는 빼기", 이긴 거래에 많던 조건은 "그때만 하기"로 고친 새 매매법을 스스로 만들어 같이 진화시켜요
 const think=evThink(K,A,pat,cost,(opt.seeds||[]).filter(g=>g&&Array.isArray(g.c)&&g.c.every(k=>keys.includes(k.replace(/^!/,'')))),keys,st0,c1,M,opt.live||{});
 opt.seeds=(opt.seeds||[]).concat(think.kids).concat(rseed);const bad=new Set(opt.bad||[]),rnd=evRng(evHash((opt.tf||'')+'|'+Math.floor(K[n-1].t/864e5)+(opt.seed?'|'+opt.seed:'')));
 const cache=new Map(),score=g=>{const id=evId(g);if(bad.has(id))return-9;if(cache.has(id))return cache.get(id).f;const r=evFit(K,A,pat,g,st0,c1,cost,M);/* 승률형(opt.wr): 기존 매매법 신호와 스스로 만든 재료를 같이 쓰되, 배우는 기간 승률이 목표보다 낮으면 점수를 크게 깎아서 승률 높은 매매법 쪽으로 진화해요 (사용자 12-25) */if(opt.wr&&r.st&&isFinite(r.st.wr)&&r.f>-9&&r.st.wr<opt.wr)r.f-=(opt.wr-r.st.wr)*8;cache.set(id,r);return r.f};
 const seeds=(opt.seeds||[]).filter(g=>g&&Array.isArray(g.c)&&g.c.every(k=>keys.includes(k.replace(/^!/,'')))).map(g=>({c:g.c.slice(0,3),d:g.d>0?1:-1,sl:EV_SL.includes(g.sl)?g.sl:1,tp:EV_TP.includes(g.tp)?g.tp:2,h:EV_HB.includes(g.h)?g.h:48})),G=opt.gen||EV_GEN,ISL=opt.isl||4;
 // 섬 4개: 서로 다른 무작위 출발점에서 따로 진화 (한 방향으로만 몰리지 않게)
 for(let is=0;is<ISL;is++){let pop=is===0?seeds.slice():seeds.filter(g=>g.c.some(k=>k.startsWith('s:')));
 while(pop.length<(opt.pop||EV_POP))pop.push(evRand(rnd,keys));
 for(let gn=0;gn<G;gn++){const sc=pop.map(g=>({g,f:score(g)})).sort((x,y)=>y.f-x.f),el=sc.slice(0,6).map(x=>x.g),nx=el.slice(),tour=()=>{let b=null;for(let q=0;q<3;q++){const x=sc[Math.floor(rnd()*sc.length)];if(!b||x.f>b.f)b=x}return b.g};
  while(nx.length<pop.length){let ch=rnd()<0.6?evCross(rnd,tour(),tour()):tour();if(rnd()<0.5)ch=evMut(rnd,ch,keys);if(rnd()<0.08)ch=evRand(rnd,keys);nx.push(ch)}pop=nx;if(yieldFn)await yieldFn()}}
 const seen=new Set(),fin=[...cache.entries()].filter(([id,r])=>r.f>0&&!bad.has(id)).sort((x,y)=>y[1].f-x[1].f).map(([id])=>id).filter(id=>{const k=id.split('|').slice(0,2).join('|');return!seen.has(k)&&seen.add(k)}).slice(0,12).map(id=>{const[d,c,sl,tp,h]=id.split('|');return{d:d==='L'?1:-1,c:c.split('+'),sl:+sl,tp:+tp,h:+h}});
 const va=fin.map(g=>{const r=evSim(K,A,pat,g,c1,c2,cost,M),st=r?evSt(r.R):{n:0,m:0};return{g,tr:cache.get(evId(g)).st,va:st,vR:r?r.R:[]}}).filter(x=>x.va.n>=6).sort((x,y)=>y.va.m*Math.sqrt(y.va.n)-x.va.m*Math.sqrt(x.va.n));const vp=va.filter(x=>x.va.m>0),va3=vp.slice(0,3),rr=vp.find(x=>x.g.c.some(k=>k.startsWith('s:')));if(rr&&!va3.includes(rr))va3.push(rr);
 // 탐색: 모의 매매는 과감하게 (사용자 12-23). 시험 통과 전 후보(무리수 포함)도 상위 8개까지 모의로 들어가서 실시간 데이터를 쌓아요. 판정에는 실시간 30번 검증된 것만 나가요.
 for(const x of va){if(va3.length>=8)break;if(!va3.includes(x))va3.push(x)}
 const nT=Math.max(1,va3.filter(x=>x.va.m>0).length),best=va3.map(x=>{const r=evSim(K,A,pat,x.g,c2,n,cost,M),te=r?evSt(r.R):{n:0,m:0,wr:0},p=evP(x.vR.concat(r?r.R:[])),ok=te.n>=8&&te.m>0,rk=x.g.c.find(k=>k.startsWith('s:'));return{id:evId(x.g),g:x.g,tr:x.tr,va:x.va,te,p:+p.toFixed(4),ok:ok&&x.va.m>0,explore:true,strong:ok&&x.va.m>0&&p<=0.2/nT,base:rk&&RB[rk]?{key:rk,...RB[rk]}:null}});
 const last=n-1,now=best.filter(b=>(b.ok||b.explore)&&evFire(b.g.c.map(k=>evArr(K,A,pat,k,M)),last)).map(b=>b.id);
 return{ver:EV_VER,tf:opt.tf||'',at:Date.now(),bar:K[last].t,cand:cache.size,gen:G,best,now,seeds:best.map(b=>b.g),think:think.lines,mkt:Object.keys(opt.extra||{}).length}}
// 지금 봉에서 이 매매법이 새로 켜졌나 (실시간 확인용)
function evNow(K,A,pat,g,M){M=M||{};const arr=g.c.map(k=>evArr(K,A,pat,k,M));return arr.every(Boolean)&&evFire(arr,K.length-1)}
// 실시간 확인용: 기존 매매법 신호 배열 만들기
// 기존 매매법 신호를 어느 봉에 켤지: 다음 봉 시가 진입이면 그 앞 봉(종가에 이미 알 수 있음), 지정가·돌파처럼 봉 안에서 체결되면 그 봉 자체(미래를 미리 보지 않게)
function evSigBar(K,x,j){const o=K[j].o;return isFinite(x.e)&&Math.abs(x.e-o)<=Math.abs(o)*1e-7?j-1:j}
function evRuleM(K,rules){const ix=new Map(K.map((k,i)=>[k.t,i])),M={};for(const st in(rules||{}))for(const d of[1,-1]){const o=new Uint8Array(K.length);for(const x of rules[st]||[]){if(x.d!==d)continue;const j=ix.get(x.et);if(j!=null&&j>=1)o[evSigBar(K,x,j)]=1}M[`s:${st}:${d>0?'L':'S'}`]=o}return M}
// 사람이 읽는 이름
function evCName(k){const p=k.split(':');if(p[0]==='q'){const t=p[1];if(t==='ret')return`${p[2]}봉 동안 ${+p[3]>0?'+':''}${p[3]} ATR 움직임`;if(t==='vol')return`거래량 평소 ${p[2]}배↑`;if(t==='volLo')return'거래량 평소의 0.6배↓';if(t==='hi')return`${p[2]}봉 고점 돌파`;if(t==='lo')return`${p[2]}봉 저점 깨짐`;if(t==='ab')return`EMA${p[2]} 위`;if(t==='be')return`EMA${p[2]} 아래`;
  if(t==='cTop')return'봉 위쪽 20%에서 마감';if(t==='cBot')return'봉 아래쪽 20%에서 마감';if(t==='wkLo')return'아래꼬리 긴 봉';if(t==='wkHi')return'위꼬리 긴 봉';if(t==='big')return'평소 2배 큰 봉';if(t==='small')return'평소 절반 작은 봉';if(t==='hr'){const b=+p[2];return`대만 ${b*4}~${b*4+4}시`}}
 if(p[0]==='f'){const L=(typeof FEATS!=='undefined'?FEATS:[]).concat(typeof FEATS_S!=='undefined'?FEATS_S:[]).find(x=>x[0]===p[1]);return L?String(L[1]).replace(/^\[[^\]]*\]\s*/,'').replace(/\s*\([^)]*\)/g,'').split(':').pop().trim().slice(0,28):p[1]}
 if(p[0]==='s'){const r=typeof SR!=='undefined'&&SR[p[1]];return`[기존] ${r?r.nm+(r.sub?' '+r.sub:''):p[1]} ${p[2]==='L'?'롱':'숏'} 신호`}if(p[0]==='p')return typeof chName==='function'?chName(p[1]):p[1];return k==='x:trend'?'추세장':k==='x:range'?'횡보장':k}
const EV_MN={oiUp:'미결제약정 24시간 급증',oiDn:'미결제약정 24시간 급감',lsHi:'개인 롱 쏠림(롱숏 비율 높음)',lsLo:'개인 숏 쏠림(롱숏 비율 낮음)',topHi:'큰손 롱 쏠림',topLo:'큰손 숏 쏠림',takB:'시장가 매수 우세(4시간)',takS:'시장가 매도 우세(4시간)',fundHi:'펀딩비 높음(롱 과열)',fundLo:'펀딩비 낮음(숏 과열)',liqL:'롱 청산 많음',liqS:'숏 청산 많음',bookB:'호가 매수벽 두꺼움',bookA:'호가 매도벽 두꺼움'};
function evCN2(k){if(k[0]==='!')return`${evCName(k.slice(1))} 아닐 때`;if(k.startsWith('m:'))return'[시장] '+(EV_MN[k.slice(2)]||k.slice(2));return evCName(k)}
// 돌아보기: 진 거래·이긴 거래에서 각 조건이 켜져 있던 비율을 비교 (배우는 기간만 써서 시험 기간은 깨끗하게)
function evThink(K,A,pat,cost,par,keys,a,b,M,live){const kids=[],lines=[],seen=new Set();for(const g of par.slice(0,12)){const id=evId(g);if(seen.has(id))continue;seen.add(id);const r=evSim(K,A,pat,g,a,b,cost,M);if(!r||r.R.length<15)continue;
  const Li=r.T.filter((t,z)=>r.R[z]<0),Wi=r.T.filter((t,z)=>r.R[z]>0);if(Li.length<6||Wi.length<4)continue;const CA=[];
  for(const k of keys){if(g.c.includes(k)||g.c.includes('!'+k))continue;const ar=evArr(K,A,pat,k,M);if(!ar)continue;let lf=0,wf=0;for(const i of Li)lf+=ar[i]?1:0;for(const i of Wi)wf+=ar[i]?1:0;lf/=Li.length;wf/=Wi.length;
   const dx=lf-wf;if(Math.abs(dx)<0.2)continue;const sc=Math.abs(dx);if(dx>0&&lf>=0.35)CA.push({k:'!'+k,sc,f:lf,w:'lose',base:k});else if(dx<0&&wf>=0.35)CA.push({k,sc,f:wf,w:'win',base:k})}
  CA.sort((x,y)=>y.sc-x.sc);const m1=evSt(r.R).m;let bx=null,ch=null,m2=0;for(const q of CA.slice(0,8)){const c=g.c.length<3?g.c.concat(q.k):g.c.slice(0,2).concat(q.k),h2={c,d:g.d,sl:g.sl,tp:g.tp,h:g.h},r2=evSim(K,A,pat,h2,a,b,cost,M);if(!r2||r2.R.length<10)continue;const mm=evSt(r2.R).m;if(mm>m1+0.05&&(!bx||mm>m2)){bx=q;ch=h2;m2=mm}}
  if(!bx)continue;kids.push(ch);const lv=live[id],ls=lv&&lv.n?` · 실시간 모의 ${lv.n}번 평균 ${(lv.m>=0?'+':'')+lv.m.toFixed(2)}R`:'';
  lines.push(bx.w==='lose'?`${evName(g)}: 진 거래 ${Li.length}번 중 ${Math.round(bx.f*100)}%가 "${evCN2(bx.base)}"일 때였어요 → 그때는 빼는 버전을 만들어 다시 시험 (평균 ${(m1>=0?'+':'')+m1.toFixed(2)}R → ${(m2>=0?'+':'')+m2.toFixed(2)}R)${ls}`:`${evName(g)}: 이긴 거래 ${Wi.length}번 중 ${Math.round(bx.f*100)}%가 "${evCN2(bx.base)}"일 때였어요 → 그때만 들어가는 버전을 만들어 다시 시험 (평균 ${(m1>=0?'+':'')+m1.toFixed(2)}R → ${(m2>=0?'+':'')+m2.toFixed(2)}R)${ls}`)}
 return{kids,lines:lines.slice(0,3)}}
function evName(g){return`${g.d>0?'롱':'숏'}: ${g.c.map(evCN2).join(' + ')}`}
function evRule(g){return`손절 ATR ${g.sl}배 · 목표 손절의 ${g.tp}배 · 최대 ${g.h}봉`}
//={evThink,evCN2,evRun,evNow,evName,evRule,evId,evSim,evKeys,evRuleM};

// ---- computer script: node rrc_learn.js --sym BTCUSDT,ETHUSDT --tf 15m,1h,4h,1d ----
const fs=require('fs'),path=require('path');
function argv(){const a={},v=process.argv.slice(2);for(let i=0;i<v.length;i++){const m=v[i].match(/^--([a-z-]+)(?:=(.*))?$/);if(!m)continue;if(m[2]!=null)a[m[1]]=m[2];else if(v[i+1]&&!v[i+1].startsWith('--'))a[m[1]]=v[++i];else a[m[1]]=true}return a}
const UPD_URL='https://rotorlsus-ops.github.io/rrc-calc/rrc_learn.js';
// self update from the user's own web address (GitHub Pages); only replaces this file when the download looks like this script
const RRC_BUILD='1798456173407';
async function selfUpdate(a,quiet){const url=String(a['update-url']||UPD_URL);try{const r=await fetch(url+(url.includes('?')?'&':'?')+'t='+Date.now(),{signal:AbortSignal.timeout(20000),cache:'no-store'});if(!r.ok)throw new Error('HTTP '+r.status);const t=await r.text();if(!t.startsWith('#!/usr/bin/env node')||!t.includes('손익비 계산기 길게 학습')||t.length<50000)throw new Error('받은 파일이 이 스크립트가 아니에요');const me=fs.readFileSync(__filename,'utf8');if(t===me){globalThis.__updSt&&globalThis.__updSt(true);if(!quiet)console.log('이미 최신 버전이에요.');return false}try{const h=require('crypto').createHash('sha256').update(t).digest('hex');if(fs.existsSync(__filename+'.badver')&&fs.readFileSync(__filename+'.badver','utf8').trim()===h){if(!quiet)console.log('지난번에 멈춘 버전이라 받지 않았어요.');return false}}catch(e){}fs.writeFileSync(__filename+'.new',t);{const tj=__filename.replace(/\.js$/,'')+'.check.js';fs.writeFileSync(tj,t);const ck=require('child_process').spawnSync(process.execPath,['--check',tj]);try{fs.unlinkSync(tj)}catch(e){}if(ck.status!==0){try{fs.unlinkSync(__filename+'.new')}catch(e){}throw new Error('받은 파일에 문법 오류가 있어서 안 바꿨어요')}}try{fs.copyFileSync(__filename,__filename+'.bak')}catch(e){}fs.renameSync(__filename+'.new',__filename);globalThis.__updSt&&globalThis.__updSt(true);console.log('\n새 버전을 받아서 바꿨어요.');return true}catch(e){globalThis.__updSt&&globalThis.__updSt(false,e&&e.message||String(e));if(!quiet)console.log('새 버전을 확인하지 못했어요: '+(e&&e.message||e));return false}}
// 다시 켜기: 새 버전이 켜지자마자(3분 안) 멈추면 이전 버전(.bak)으로 되돌리고 그 버전은 다시 안 받아요 (사람 없이 오래 돌아가게)
function relaunch(){const cp=require('child_process'),fs2=require('fs'),cr=require('crypto'),t0=Date.now();let r=cp.spawnSync(process.execPath,process.argv.slice(1),{stdio:'inherit'});
 if(r.status&&Date.now()-t0<180000&&fs2.existsSync(__filename+'.bak')&&(()=>{try{return Date.now()-fs2.statSync(__filename).mtimeMs<3*36e5&&!fs2.readFileSync(__filename).equals(fs2.readFileSync(__filename+'.bak'))}catch(e){return false}})()){try{const h=cr.createHash('sha256').update(fs2.readFileSync(__filename)).digest('hex');fs2.writeFileSync(__filename+'.badver',h);fs2.copyFileSync(__filename+'.bak',__filename);console.log('\n새 버전이 바로 멈춰서 이전 버전으로 되돌렸어요. 그 버전은 다시 받지 않아요.');r=cp.spawnSync(process.execPath,process.argv.slice(1),{stdio:'inherit'})}catch(e){}}
 process.exit(r.status==null?0:r.status)}
const HELP=`손익비 계산기 길게 학습 (페이지와 같은 계산법)
사용: node rrc_learn.js [--sym BTCUSDT,ETHUSDT] [--tf 15m,1h,4h,1d] [--fee 0.1] [--out 학습결과.json]
  --sym     바이낸스 종목, 쉼표로 여러 개 (기본 BTCUSDT,ETHUSDT,SOLUSDT,BNBUSDT,XRPUSDT)
  --tf      시간 단위, 쉼표로 (1m,5m,15m,1h,4h,1d 중, 기본 15m,1h,4h,1d. 5m는 최근 6개월, 1m는 최근 60일만)
  --fee     한 번 사고팔 때 수수료 % (기본 0.1, 페이지의 수수료 칸과 같게)
  --slip    손절이 시장가로 나갈 때 밀리는 % (기본 0.05, 학습 비용에 넣어요)
  --years   몇 년치 받을지 (기본: 15분 1년, 1시간·4시간 3년, 1일 최대)
  --out     결과 파일 (기본: 종목 하나면 rrc_learn_<종목>.json, 여러 개면 rrc_learn_all.json, 있으면 합쳐서 저장)
  --cache   받은 캔들 저장 폴더 (기본 rrc_cache), --offline 이면 저장된 캔들만 씀
  --check   결과 파일만 검사: node rrc_learn.js --check 파일.json
  --watch   학습 결과에서 통과한 종목·시간 단위를 계속 보다가 롱·숏 우세가 뜨면 휴대폰으로 알려요
            node rrc_learn.js --watch   (처음 켜면 휴대폰 ntfy 앱에 넣을 알림 이름을 알려 줘요)
            기본은 BTC만 봐요. --sym XRP,ETH 처럼 고르면 다음부터 기억해요. --sym all 이면 통과한 코인 전부, --cap 원금(USDT) --risk 1 --lev 3 을 한 번 주면 알림에 수량도 넣고 다음부터 기억해요, --in 파일.json (기본 rrc_learn_all.json), --test (시험 알림만 보내고 끝), --new-topic (알림 이름 새로 만들기)
  --deep    비트코인 전체 기간 깐깐한 학습: BTCUSDT를 바이낸스 상장(2017년)부터 전부 받아서,
            8개 기간으로 나눠 앞에서 고른 조건이 뒤 기간에서 계속 맞는지 보고(6개 중 5개 이상 + 마지막 기간 통과),
            상승장·하락장·횡보장 각각에서도 플러스여야만 통과로 쳐요. 큰 시간 단위 추세 필터 전후 비교도 보여 줘요.
            node rrc_learn.js --deep   (--tf 로 시간 단위 고르기, 기본 15m,1h,4h,1d, 결과는 rrc_learn_all.json에 합쳐 저장)
  --phone   --deep 과 같이 쓰면 15분봉은 최근 2년만 받아요 (휴대폰 메모리용)
            --watch 는 보고 있는 코인 학습 결과가 7일 넘거나 새 전략이 나오면 저절로 --deep --phone 으로 다시 학습해요
            (--relearn-days 날수로 바꾸기, --no-relearn 이면 안 함). 통과한 조건이 없어도 꺼지지 않고 기다려요.
  --all-alerts  집중 모드를 끄고 모든 알림을 휴대폰으로 받아요 (기본은 검증된 자리·큰 급등락·큰 사건만)\n  --update  새 버전이 있으면 받아서 바꿔요 (--watch 는 켤 때와 2시간마다 저절로 확인하고, 새 전략이 들어 있으면 바로 다시 학습해요, 끄려면 --no-update)
  --compare 큰 시간 단위 추세 필터를 넣기 전과 후의 최근 기간 성과를 같이 보여 줘요
결과 파일은 페이지의 "학습 결과 옮기기"에서 파일 고르기나 붙여넣기로 불러와요.
주문이나 거래소 계정 연결은 하지 않아요. 공개 시세만 받아요.`;
const tfLabel={'1m':'1분','5m':'5분','15m':'15분','1h':'1시간','4h':'4시간','1d':'1일'};
const ymd2=t=>new Date(t).toISOString().slice(0,10);
const sgn=x=>x==null?'-':(x>=0?'+':'')+x.toFixed(2)+'R';
function summary(it){const out=[`${it.sym} ${tfLabel[it.tf]}봉  ${ymd2(it.from)}~${ymd2(it.to)}  캔들 ${it.bars}개  수수료 ${(it.fee*100).toFixed(2)}%`];
for(const d of['L','S']){const s=it.sides[d],nm=d==='L'?'롱':'숏';if(!s.ok){out.push(`  ${nm}: 캔들 부족`);continue}
out.push(`  ${nm}: 시험 ${s.tested}개 중 ${s.survived}개 살아남음 · 다음 조각 평균 기대값 ${s.sel.map(q=>sgn(q.ev)).join(' / ')}`);
if(s.hold&&!s.hold.n)out.push(`  ${nm}: 학습에 안 쓴 최근 ${ymd2(s.hold.from)}~${ymd2(s.hold.to)} 따로 시험 못 함 (앞부분만으로 ${s.hold.survived?'살아남은 조건이 그 기간에 안 맞음':'살아남은 조건 없음'}) → 페이지 판정에 안 씀`);else if(s.hold)out.push(`  ${nm}: 학습에 안 쓴 최근 ${ymd2(s.hold.from)}~${ymd2(s.hold.to)} 따로 시험 ${s.hold.n}번, 승률 ${(s.hold.wr*100).toFixed(0)}%, 기대값 ${sgn(s.hold.ev)}${holdPass(s.hold)?' → 통과, 페이지 판정에 씀':s.hold.n>=HOLD_N&&s.hold.ev>0&&s.hold.ev<HOLD_EV?' → +0.1R 미만이라 페이지 판정에 안 씀':s.hold.p!=null&&s.hold.p>CHANCE_P?' → 우연일 수 있어서 페이지 판정에 안 씀':' → 페이지 판정에 안 씀'}${s.hold.p!=null?` (우연일 확률 ${Math.round(s.hold.p*100)}%)`:''}`);
if(s.strict)out.push(`  ${nm}: 깐깐한 기준(기간 ${s.lk}개로 나눔 + 상승장·하락장·횡보장 각각 플러스)`);if(s.hold&&s.hold.mk)out.push(`  ${nm}: 최근 기간 시장별 ${mkTxt(s.hold.mk)}`);
for(const x of s.list.slice(0,3))out.push(`    · ${x.cb.join('+')}${x.reg?' ['+x.reg+']':''} ${x.sk===SKC?'근거겹침':'ATR×'+x.sk} ${isFx(x.rr)?'피보확장'+fxExt(x.rr):x.rr<0?'절반익절+1:'+(-x.rr):x.rr?'1:'+x.rr:'추세따라가기'} 확인 ${x.oos.n}번 ${(x.oos.wr*100).toFixed(0)}% ${sgn(x.oos.ev)}`)}
return out.join('\n')}
function mkTxt(m){return['up','down','side'].filter(t=>m[t]).map(t=>`${MKN[t]} ${m[t].n}번 ${sgn(m[t].ev)}`).join(' · ')||'-'}
function cmpLine(d,c){const f=h=>h&&h.n?`${h.n}번, 승률 ${(h.wr*100).toFixed(0)}%, 기대값 ${sgn(h.ev)}`:'거래 없음';return`  ${d==='L'?'롱':'숏'} 추세 필터 비교 (최근 기간, 학습에 안 쓴 부분): 필터 전 ${f(c.before)} → 필터 후 ${f(c.after)}`}
function readItems(file){if(!fs.existsSync(file))return[];try{const j=JSON.parse(fs.readFileSync(file,'utf8'));return j&&j.app==='rrc-learn'&&Array.isArray(j.items)?j.items.map(lrnValid).filter(Boolean):[]}catch(e){return[]}}
async function main(){const a=argv();if(a.help||a.h){console.log(HELP);return}
if(a.update){await selfUpdate(a,false);return}
if(a.check){const f=String(a.check);let j;try{j=JSON.parse(fs.readFileSync(f,'utf8'))}catch(e){console.log('파일을 읽지 못했어요: '+e.message);process.exitCode=1;return}
const items=j&&j.app==='rrc-learn'&&Array.isArray(j.items)?j.items:[];const ok=items.map(lrnValid).filter(Boolean);console.log(`페이지가 불러올 수 있는 항목 ${ok.length}/${items.length}개 · 계산법 ${ok.every(x=>sameLogic(x.logic))?'지금 페이지와 같음':'다른 버전 섞임'}`);for(const it of ok)console.log(summary(it));if(ok.length!==items.length)process.exitCode=1;return}
const syms=String(a.sym||(a.deep?'BTCUSDT':'BTCUSDT,ETHUSDT,SOLUSDT,BNBUSDT,XRPUSDT')).toUpperCase().split(',').map(x=>x.trim()).filter(Boolean);if(!syms.length||!syms.every(x=>/^[A-Z0-9_.-]{2,20}$/.test(x))){console.log('종목 이름이 이상해요.');process.exitCode=1;return}
const tfs=String(a.tf||'15m,1h,4h,1d').split(',').map(x=>x.trim()).filter(x=>TF_MS[x]);if(!tfs.length){console.log('시간 단위는 1m,5m,15m,1h,4h,1d 중에서 골라 주세요.');process.exitCode=1;return}
const slip=(a.slip!=null&&isFinite(+a.slip)&&+a.slip>=0&&+a.slip<1?+a.slip:0.05)/100;const fee=(a.fee!=null&&isFinite(+a.fee)?+a.fee:0.1)/100+slip/2;const out=String(a.out||(a.deep?'rrc_learn_all.json':syms.length===1?`rrc_learn_${syms[0]}.json`:'rrc_learn_all.json'));const cache=String(a.cache||'rrc_cache');fs.mkdirSync(cache,{recursive:true});
const hosts=a.host?[String(a.host)]:BHOSTS;const FIRST=Date.UTC(2017,7,14);const pagesFor=tf=>a.deep&&!a.years?((SHORT_TF.includes(tf)||a.phone&&tf==='15m')?Math.ceil(DEEP_DAYS[tf]*864e5/TF_MS[tf]/1000):Math.ceil((Date.now()-FIRST)/TF_MS[tf]/1000)+1):a.years?Math.max(1,Math.min(150,Math.ceil(+a.years*365*864e5/TF_MS[tf]/1000))):LPAGES[tf];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
// network hiccups and rate limits: try again a few times before giving up
const fetchFn=async u=>{let last;for(let t=0;t<6;t++){if(t){const ms=Math.min(30000,2000*2**(t-1));process.stdout.write(`\n  연결이 끊겨서 ${Math.round(ms/1000)}초 뒤 다시 받아요 (${t}/5)   `);await wait(ms)}
try{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(r.status===429||r.status===418||r.status>=500){last=new Error('HTTP '+r.status);continue}return r}catch(e){last=e}}throw last};
if(a.watch){await watchMain(a,fetchFn,hosts,wait);return}
const fhosts=a.host?[String(a.host)]:FHOSTS;
async function funding(sym){const f=path.join(cache,`${sym}_funding.json`);if(a.offline){return fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null}let v=null;try{v=await fetchFunding(fetchFn,sym,FUND_FROM,fhosts)}catch(e){}if(v){fs.writeFileSync(f,JSON.stringify(v));console.log(`  펀딩비 기록 ${v.length}개 받음`)}else console.log('  펀딩비 기록을 못 받아서 펀딩비 조건은 빼고 해요.');return v}
async function candles(sym,tf,pages){const f=path.join(cache,`${sym}_${tf}_${pages}.json`);if(a.offline){if(!fs.existsSync(f))throw new Error(`저장된 캔들이 없어요: ${f}`);return JSON.parse(fs.readFileSync(f,'utf8'))}
const k=await fetchLongWith(fetchFn,sym,tf,pages,(p,P)=>process.stdout.write(`\r  ${tf} 캔들 받는 중 ${p}/${P}   `),null,hosts);process.stdout.write('\n');fs.writeFileSync(f,JSON.stringify(k));try{const pre=`${sym}_${tf}_`,me=path.basename(f);for(const g of fs.readdirSync(cache))if(g!==me&&g.startsWith(pre)&&/^\d+\.json$/.test(g.slice(pre.length)))fs.unlinkSync(path.join(cache,g))}catch(e){}return k}
const cmpsAll=new Map();const items=new Map(readItems(out).map(x=>[x.sym+'|'+x.tf,x]));const done=[];console.log(`계산법 ${LOGIC_ID} · ${syms.join(',')} · ${tfs.join(',')} · 수수료 ${((fee-slip/2)*100).toFixed(3)}% + 슬리피지 ${(slip*100).toFixed(2)}%`);
let fngD;const fngAll=async()=>{if(fngD!==undefined)return fngD;const f=path.join(cache,'fng.json');if(a.offline){fngD=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):null;return fngD}fngD=await fetchFng(fetchFn,a['fng-url']?String(a['fng-url']):FNG_URL);if(fngD)fs.writeFileSync(f,JSON.stringify(fngD));else console.log('  공포·탐욕 지수를 못 받아서 그 조건은 빼고 해요.');return fngD};
let btcD;const btcDaily=async()=>{if(btcD!==undefined)return btcD;try{btcD=await candles('BTCUSDT','1d',4)}catch(e){console.log(`  비트코인 일봉을 못 받아서 비트코인 조건은 빼고 해요: ${e.message}`);btcD=null}return btcD};
for(const sym of syms){console.log(`\n========== ${sym} ==========`);const fund=await funding(sym);const btc=/^BTC/.test(sym)?null:await btcDaily();const fng=await fngAll();
for(const tf of tfs){const t0=Date.now();console.log(`\n[${sym} ${tfLabel[tf]}봉]`);let k;try{k=await candles(sym,tf,pagesFor(tf))}catch(e){if(e.bad){console.log(`  ${e.message} 이 종목은 건너뛰어요.`);break}throw e}let htf=null;const ht=HTF[tf];
if(ht){try{htf={tf:ht,k:await candles(sym,ht,Math.ceil(pagesFor(tf)*TF_MS[tf]/TF_MS[ht])+1)}}catch(e){console.log(`  큰 시간 단위 ${ht}를 못 받아서 빼고 해요: ${e.message}`)}}
if(k.length<1200){console.log(`  캔들이 ${k.length}개라 부족해요. 건너뛰어요.`);continue}
if(fund)k.fund=fund;if(btc&&sym!=='PAXGUSDT')k.btc=btc;if(fng&&sym!=='PAXGUSDT')k.fng=fng;const A=analyze(k,htf,tf);const lo=a.deep?{lk:8,mk:mkType(k,tf),cmp:true,tf}:a.compare?{cmp:true,tf}:{};const sides={};for(const d of['L','S']){const g=learnFullGen(k,A,fee,d,lo);let r,last=0;for(;;){r=g.next();if(r.done)break;const pc=Math.floor(r.value*20);if(pc!==last){last=pc;process.stdout.write(`\r  ${d==='L'?'롱':'숏'} 조건 시험 ${pc*5}%   `)}}process.stdout.write('\n');sides[d]=r.value}
const it=lrnItem(sym,tf,fee,k,A,sides);const cmps={L:sides.L&&sides.L.cmp,S:sides.S&&sides.S.cmp};if(!it){console.log('  결과 모양이 이상해서 저장하지 않았어요.');continue}items.set(sym+'|'+tf,it);done.push(it);for(const d of['L','S'])if(cmps[d])cmpsAll.set(sym+'|'+tf+'|'+d,cmps[d]);
const i=k.length-1;const now=['L','S'].map(d=>{const p=learnedPick(it.sides[d],A,i);return`${d==='L'?'롱':'숏'} ${p.state==='good'?`맞음(${p.best.cb.join('+')}, 확인 ${p.best.te.n}번 ${sgn(p.best.te.ev)})`:p.holdBad?'최근 따로 시험 +0.1R 미만이라 안 씀':p.holdThin?'최근 따로 시험 표본 부족이라 안 씀':'맞는 조건 없음'}`}).join(' · ');
console.log(summary(it));for(const d of['L','S'])if(cmps[d])console.log(cmpLine(d,cmps[d]));{const fL=it.sides.L.ok&&it.sides.L.fam,fS=it.sides.S.ok&&it.sides.S.fam;if(fL||fS){const c=v=>!v?'-':!v.s?'통과 조합 없음':!v.h||!v.h.n?`${v.s}개, 최근엔 안 나옴`:`${v.h.n}번 ${(v.h.wr*100).toFixed(0)}% ${v.h.ev>=0?'+':''}${v.h.ev.toFixed(2)}R${v.h.n>=HOLD_N&&v.h.ev>=HOLD_EV?' ✓':''}`;console.log('  방법별 최근 따로 시험 (롱 | 숏):');FAMS.forEach(([nm],f)=>{const a=fL&&fL[f],b=fS&&fS[f];if(a||b)console.log(`    ${nm}: ${c(a)} | ${c(b)}`)})}}console.log(`  마지막 마감 캔들 기준 지금: ${now}`);console.log(`  걸린 시간 ${((Date.now()-t0)/1000).toFixed(1)}초`);
fs.writeFileSync(out,JSON.stringify({app:'rrc-learn',v:1,logic:LOGIC_ID,items:[...items.values()]}))}}
const pass=[];for(const it of done)for(const d of['L','S']){const s=it.sides[d],h=s.ok&&s.hold;if(holdPass(h))pass.push(`  ${it.sym} ${tfLabel[it.tf]}봉 ${d==='L'?'롱':'숏'}: 최근 따로 시험 ${h.n}번, 승률 ${(h.wr*100).toFixed(0)}%, 기대값 ${sgn(h.ev)}`)}
console.log(`\n===== 최근 기간 시험을 통과해서 페이지 판정에 쓰이는 것 =====\n${pass.length?pass.join('\n'):'  없음. 이번에 학습한 종목·시간 단위에서는 믿을 만한 진입 조건을 못 찾았어요.'}`);
const cl=[];for(const it of done)for(const d of['L','S']){const c=it.sides[d].ok&&cmpsAll.get(it.sym+'|'+it.tf+'|'+d);if(c)cl.push(`  ${it.sym} ${tfLabel[it.tf]}봉 `+cmpLine(d,c).trim())}if(cl.length)console.log(`\n===== 큰 시간 단위 추세 필터 전후 (최근 기간) =====\n${cl.join('\n')}`);
console.log(`\n저장했어요: ${path.resolve(out)}\n페이지의 "학습 결과 옮기기"에서 이 파일을 고르면 불러와요. 과거 결과라 앞으로를 보장하지 않아요.`)}

// ---- watch: check the passing setups at every candle close and push a phone notification ----
// 시장 데이터 재료 (사용자 12-24 "자동으로 넣게"): Termux가 모은 rrc_data_<SYM>.jsonl이 90일 넘으면 AI 매매법 재료로 저절로 들어가요.
// 시간마다 값(미결제약정 24시간 변화·롱숏 비율·큰손 비율·시장가 매수/매도·펀딩비·청산·호가)을 지난 30일 안에서 높은 쪽 20%/낮은 쪽 20%로 켜고, 봉이 끝나기 1시간 전까지 나온 값만 써요(미래 안 봄).
const MKT_DAYS=90,MKC={};
function mktExtra(sym,K,tf){try{const f=`rrc_data_${sym}.jsonl`;let st;try{st=fs.statSync(f)}catch(e){return{days:0,extra:null}}
 const ck=f+tf+(K.length?K[K.length-1].t:0)+st.mtimeMs;if(MKC[tf]&&MKC[tf].ck===ck)return MKC[tf].v;
 const R=[];for(const ln of fs.readFileSync(f,'utf8').split('\n')){if(!ln.trim())continue;try{const o=JSON.parse(ln);if(isFinite(o.t)&&isFinite(o.oi))R.push(o)}catch(e){}}R.sort((x,y)=>x.t-y.t);
 const days=R.length?(R[R.length-1].t-R[0].t)/864e5:0;let v={days:Math.floor(days),extra:null};
 if(days>=MKT_DAYS&&R.length>=MKT_DAYS*20){const byT=new Map(R.map((o,i)=>[o.t,i])),n=R.length,F={};
  const put=(nm,fn)=>{F[nm]=R.map((o,i)=>{try{const x=fn(o,i);return isFinite(x)?x:null}catch(e){return null}})};
  put('oi',(o,i)=>{const j=byT.get(o.t-864e5);return j!=null&&R[j].oi>0?o.oi/R[j].oi-1:null});put('ls',o=>o.glob);put('top',o=>o.topP);put('fund',o=>o.fundNext);
  put('tak',(o,i)=>{let b=0,s2=0,c=0;for(let j=i;j>i-4&&j>=0;j--){if(isFinite(R[j].buyV)&&isFinite(R[j].sellV)){b+=R[j].buyV;s2+=R[j].sellV;c++}}return c>=3&&b+s2>0?b/(b+s2):null});
  put('liqL',o=>o.liqL);put('liqS',o=>o.liqS);put('book',o=>o.bookImb);
  const pct=(A,i)=>{const x=A[i];if(x==null)return null;let lo=0,c=0;for(let j=Math.max(0,i-720);j<i;j++){const y=A[j];if(y==null)continue;c++;if(y<x)lo++}return c>=168?lo/c:null};
  const P={};for(const k in F)P[k]=F[k].map((x,i)=>pct(F[k],i));
  const def=[['oiUp','oi',1],['oiDn','oi',0],['lsHi','ls',1],['lsLo','ls',0],['topHi','top',1],['topLo','top',0],['takB','tak',1],['takS','tak',0],['fundHi','fund',1],['fundLo','fund',0],['liqL','liqL',2],['liqS','liqS',2],['bookB','book',1],['bookA','book',0]];
  const TF=TF_MS[tf],ex={};let r=0;const row=new Int32Array(K.length).fill(-1);for(let i=0;i<K.length;i++){const lim=K[i].t+TF-36e5;while(r<n&&R[r].t<=lim)r++;const j=r-1;if(j>=0&&lim-R[j].t<=3*36e5)row[i]=j}
  for(const[nm,src,hi]of def){const o=new Uint8Array(K.length);let on=0;for(let i=0;i<K.length;i++){const j=row[i];if(j<0)continue;const q=P[src][j];if(q==null)continue;if(hi===2?q>=0.9:hi?q>=0.8:q<=0.2){o[i]=1;on++}}if(on>=30)ex['m:'+nm]=o}
  v={days:Math.floor(days),extra:Object.keys(ex).length?ex:null}}
 MKC[tf]={ck,v};return v}catch(e){return{days:0,extra:null}}}
// hourly market-data collector (Termux): open interest, long/short ratios, taker flow, funding, order book, liquidations → rrc_data_<SYM>.jsonl. After 90 days the AI-method evolution reads it as extra ingredients (mktExtra); verdicts never read it.
function collectMake(syms,opt){const once=!!opt.once,log=opt.log||console.log,H1=36e5,FA='https://fapi.binance.com',BY='https://api.bybit.com';
const gj=async u=>{try{const r=await fetch(u,{signal:AbortSignal.timeout(20000)});if(!r||!r.ok)return null;return await r.json()}catch(e){return null}};
const num=v=>{const x=+v;return v!=null&&v!==''&&isFinite(x)?+x.toPrecision(8):null};const hr=t=>Math.floor(+t/H1)*H1;
const S={};for(const sym of syms){const f=`rrc_data_${sym}.jsonl`;const have=new Set();let last=0;try{const keep=[],cut=Date.now()-730*864e5;let old=0;for(const ln of fs.readFileSync(f,'utf8').split('\n')){if(!ln.trim())continue;try{const o=JSON.parse(ln);if(isFinite(o.t)){if(o.t<cut){old++;continue}keep.push(ln);have.add(o.t);if(o.t>last)last=o.t}}catch(e){}}if(old){fs.writeFileSync(f+'.tmp',keep.join('\n')+(keep.length?'\n':''));fs.renameSync(f+'.tmp',f);log(`  ${f}: 2년 넘은 ${old}줄을 지웠어요 (저장 공간 아끼기).`)}}catch(e){}S[sym]={f,have,last,tryAt:0,liq:{},cov:{},ws:{}}}
const series=async(sym,lim)=>{const M=new Map(),g=t=>{const k=hr(t);if(!M.has(k))M.set(k,{t:k});return M.get(k)};const q=`symbol=${sym}&period=1h&limit=${lim}`;
const [kl,oi,ta,tp,gl,tk,fu,bo]=await Promise.all([gj(`${FA}/fapi/v1/klines?symbol=${sym}&interval=1h&limit=${lim}`),gj(`${FA}/futures/data/openInterestHist?${q}`),gj(`${FA}/futures/data/topLongShortAccountRatio?${q}`),gj(`${FA}/futures/data/topLongShortPositionRatio?${q}`),gj(`${FA}/futures/data/globalLongShortAccountRatio?${q}`),gj(`${FA}/futures/data/takerlongshortRatio?${q}`),gj(`${FA}/fapi/v1/fundingRate?symbol=${sym}&limit=${Math.min(1000,Math.ceil(lim/8)+2)}`),gj(`${BY}/v5/market/open-interest?category=linear&symbol=${sym}&intervalTime=1h&limit=${Math.min(200,lim)}`)]);
if(Array.isArray(kl))for(const x of kl){if(!Array.isArray(x))continue;const o=g(x[0]);o.o=num(x[1]);o.h=num(x[2]);o.l=num(x[3]);o.px=num(x[4]);o.vol=num(x[7])}
if(Array.isArray(oi))for(const x of oi){const o=g(x.timestamp);o.oi=num(x.sumOpenInterest);o.oiv=num(x.sumOpenInterestValue)}
if(Array.isArray(ta))for(const x of ta)g(x.timestamp).topA=num(x.longShortRatio);if(Array.isArray(tp))for(const x of tp)g(x.timestamp).topP=num(x.longShortRatio);
if(Array.isArray(gl))for(const x of gl)g(x.timestamp).glob=num(x.longShortRatio);if(Array.isArray(tk))for(const x of tk){const o=g(x.timestamp);o.taker=num(x.buySellRatio);o.buyV=num(x.buyVol);o.sellV=num(x.sellVol)}
if(Array.isArray(fu))for(const x of fu)g(x.fundingTime).fund=num(x.fundingRate);
const bl=bo&&bo.result&&Array.isArray(bo.result.list)?bo.result.list:[];for(const x of bl)g(x.timestamp).bOi=num(x.openInterest);
return M};
const live=async(sym,o)=>{const[pi,dp]=await Promise.all([gj(`${FA}/fapi/v1/premiumIndex?symbol=${sym}`),gj(`${FA}/fapi/v1/depth?symbol=${sym}&limit=1000`)]);
if(pi){o.mark=num(pi.markPrice);o.idx=num(pi.indexPrice);o.fundNext=num(pi.lastFundingRate)}
if(dp&&Array.isArray(dp.bids)&&Array.isArray(dp.asks)&&dp.bids.length&&dp.asks.length){const mid=(+dp.bids[0][0]+ +dp.asks[0][0])/2,w=Math.min(+dp.bids[dp.bids.length-1][0]/mid,mid/ +dp.asks[dp.asks.length-1][0]);const lo=mid*Math.max(w,0.99),hi=mid*Math.min(1/w,1.01);let b=0,a=0;for(const[p,q]of dp.bids)if(+p>=lo)b+=+p* +q;for(const[p,q]of dp.asks)if(+p<=hi)a+=+p* +q;if(b+a>0){o.bookImb=num((b-a)/(b+a));o.bookUsd=Math.round(b+a);o.bookPct=num((hi/mid-1)*100)}}
const s=S[sym],L=s.liq[o.t];o.liqL=L?Math.round(L.L):0;o.liqS=L?Math.round(L.S):0;o.liqMin=s.cov[o.t]||0;for(const k of Object.keys(s.liq))if(+k<=o.t)delete s.liq[k];for(const k of Object.keys(s.cov))if(+k<=o.t)delete s.cov[k];return o};
const KEYS=['px','oi','topA','glob','taker','bOi'];
const fill=async(sym,lim,withLive)=>{const s=S[sym],now=Date.now(),H=hr(now-5*60e3)-H1;const M=await series(sym,lim);let rows=[...M.values()].filter(o=>o.t<=H&&!s.have.has(o.t)&&KEYS.some(k=>o[k]!=null)).sort((x,y)=>x.t-y.t);
if(withLive&&!s.have.has(H)&&(rows.some(r=>r.t===H)||now>=H+2*H1)){let o=rows.find(r=>r.t===H);const fresh=!o;if(!o)o={t:H};await live(sym,o);o.src='live';if(fresh&&(o.mark!=null||o.bookImb!=null))rows.push(o)}for(const r of rows)if(!r.src)r.src='hist';
if(!rows.length)return 0;try{fs.appendFileSync(s.f,rows.map(r=>JSON.stringify(r)).join('\n')+'\n')}catch(e){log('  시장 데이터 파일을 못 썼어요: '+(e&&e.message));return 0}for(const r of rows){s.have.add(r.t);if(r.t>s.last)s.last=r.t}return rows.length};
const wsOn=typeof globalThis.WebSocket==='function'&&!once;
const conn=(sym,x,url,onMsg,sub,ping)=>{const s=S[sym];let w;try{w=new WebSocket(url)}catch(e){return}s.ws[x]=w;let pt=null;w.onopen=()=>{if(sub)try{w.send(sub)}catch(e){}if(ping){pt=setInterval(()=>{try{w.send(ping)}catch(e){}},20000);if(pt.unref)pt.unref()}};
w.onmessage=ev=>{try{onMsg(typeof ev.data==='string'?ev.data:String(ev.data))}catch(e){}};w.onclose=()=>{if(pt)clearInterval(pt);s.ws[x]=null;const r=setTimeout(()=>conn(sym,x,url,onMsg,sub,ping),30000);if(r.unref)r.unref()};w.onerror=()=>{try{w.close()}catch(e){}}};
const add=(sym,t,side,usd)=>{if(!(usd>0))return;const s=S[sym],k=hr(t||Date.now());const b=s.liq[k]||(s.liq[k]={L:0,S:0});b[side]+=usd};
const startWs=()=>{if(!wsOn)return;for(const sym of syms){conn(sym,'BN',`wss://fstream.binance.com/ws/${sym.toLowerCase()}@forceOrder`,d=>{const j=JSON.parse(d),o=j&&j.o;if(!o||o.s!==sym)return;add(sym,+o.T,o.S==='SELL'?'L':'S',+(o.z||o.q)*+(o.ap||o.p))});
conn(sym,'BB','wss://stream.bybit.com/v5/public/linear',d=>{const j=JSON.parse(d);if(!j||!Array.isArray(j.data)||!String(j.topic||'').endsWith(sym))return;for(const o of j.data){if(o.s&&o.s!==sym)continue;add(sym,+o.T,o.S==='Buy'?'L':'S',+o.v*+o.p)}},JSON.stringify({op:'subscribe',args:['allLiquidation.'+sym]}),JSON.stringify({op:'ping'}))}
const ct=setInterval(()=>{const k=hr(Date.now());for(const sym of syms){const s=S[sym];if(s.ws.BN&&s.ws.BN.readyState===1)s.cov[k]=(s.cov[k]||0)+1}},60000);if(ct.unref)ct.unref()};
return{async init(){for(const sym of syms){const s=S[sym];let n=0;if(s.have.size<24){n=await fill(sym,500,false);s.tryAt=Date.now()}log(`시장 데이터 모으기: ${path.resolve(s.f)} 파일에 1시간마다 미결제약정·롱숏 비율·체결 쏠림·펀딩비·호가·청산을 쌓아요 (지금 ${s.have.size}시간치${n?`, 그중 지난 기록 ${n}시간치를 방금 받음`:''}). 90일 넘게 쌓이면 AI 매매법 재료로 저절로 써요(판정엔 안 섞어요). 끄려면 --no-collect.`)}if(!wsOn&&!once)log('  이 Node에는 실시간 청산 연결 기능이 없어서 청산 합계는 0으로 적어요 (나머지는 그대로 쌓여요).');startWs()},
async tick(){const now=Date.now(),H=hr(now-5*60e3)-H1;for(const sym of syms){const s=S[sym];if(s.have.has(H)||now-s.tryAt<5*60e3)continue;s.tryAt=now;const gap=s.last?Math.round((H-s.last)/H1):500;const n=await fill(sym,Math.max(4,Math.min(500,gap+3)),true);if(n)log(`  시장 데이터 ${n}시간치 저장 (모두 ${s.have.size}시간치)`)}},state:S}}
async function watchMain(a,fetchFn,hosts,wait){const crypto=require('crypto');const SN={L:'롱',S:'숏'};
const autoUpd=!a.once&&!a.test&&!a.offline&&!a['no-update'];if(autoUpd&&await selfUpdate(a,true)){console.log('새 버전으로 다시 켤게요.');relaunch()}let updAt=Date.now();
const inF=String(a.in||'rrc_learn_all.json');const conf='rrc_watch.json';let cf={};try{cf=JSON.parse(fs.readFileSync(conf,'utf8'))||{}}catch(e){}
 /* 기록 파일 저장은 1분에 한 번만 모아서 해요(모의 기록이 4만 개로 늘어서 매번 통째로 쓰면 배터리·저장 공간에 부담, 12-28 점검). 끌 때는 바로 저장. */
 let cfSavedAt=0,cfTimer=null;const cfWrite=()=>{cfTimer=null;cfSavedAt=Date.now();try{fs.writeFileSync(conf+'.tmp',JSON.stringify(cf));fs.renameSync(conf+'.tmp',conf)}catch(e){try{fs.writeFileSync(conf,JSON.stringify(cf))}catch(e2){}}},saveCf=()=>{if(Date.now()-cfSavedAt>=60000&&!cfTimer)return cfWrite();if(!cfTimer)cfTimer=setTimeout(cfWrite,Math.max(1000,60000-(Date.now()-cfSavedAt)))};process.on('exit',()=>{if(cfTimer){clearTimeout(cfTimer);cfWrite()}});for(const[sg0,cd]of[['SIGINT',130],['SIGTERM',143],['SIGHUP',129]])process.on(sg0,()=>{if(cfTimer){clearTimeout(cfTimer);cfWrite()}process.exit(cd)});
{const sv=['cap','risk','lev'];let ch=false;for(const x of sv){if(a[x]!=null&&a[x]!==true&&isFinite(+a[x])&&+a[x]>0){if(cf[x]!==+a[x]){cf[x]=+a[x];ch=true}}else if(cf[x]>0)a[x]=String(cf[x])}if(+a.lev>5)a.lev='5';{const sy=a.sym;if(typeof sy==='string'&&/^[A-Za-z0-9_.,-]{2,80}$/.test(sy)){if(cf.sym!==sy){cf.sym=sy;ch=true}}else if(sy==null&&typeof cf.sym==='string'){a.sym=cf.sym;console.log(`볼 코인: ${cf.sym} (지난번 그대로. 바꾸려면 --sym BTC 처럼 붙이세요)`)}}if(ch)saveCf();if(+a.cap>0)console.log(`알림 수량 계산: 원금 ${a.cap} USDT · 한 번 위험 ${a.risk||1}% · ${a.lev||1}배 (다음부터 저절로 기억해요)`)}
if(a['new-topic']||typeof cf.topic!=='string'||!/^[A-Za-z0-9_-]{8,64}$/.test(cf.topic)){cf.topic='rrc-'+crypto.randomBytes(8).toString('hex');fs.writeFileSync(conf,JSON.stringify(cf))}
/* 서명 (12-28 점검): 앱과 주고받는 ntfy 이름은 공개 저장소에 있어서 누구나 가짜 메시지를 올릴 수 있어요. 이 휴대폰의 Termux만 가진 비밀 열쇠로 모든 메시지에 서명하고, 앱은 연결 코드로 고정한 열쇠의 서명만 믿어요. 비밀 열쇠는 rrc_watch.json에만 있어요 */
{let sk=null;try{if(cf.sigKey&&cf.sigKey.d)sk=crypto.createPrivateKey({key:cf.sigKey,format:'jwk'})}catch(e){sk=null}if(!sk){const kp=crypto.generateKeyPairSync('ec',{namedCurve:'P-256'});cf.sigKey=kp.privateKey.export({format:'jwk'});fs.writeFileSync(conf,JSON.stringify(cf));sk=kp.privateKey}const pj=crypto.createPublicKey(sk).export({format:'jwk'}),raw=Buffer.concat([Buffer.from([4]),Buffer.from(pj.x,'base64url'),Buffer.from(pj.y,'base64url')]),AL='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',h=crypto.createHash('sha256').update(raw).digest();let bits=0,val=0,fp='';for(const b of h){val=(val<<8)|b;bits+=8;while(bits>=5&&fp.length<10){fp+=AL[(val>>(bits-5))&31];bits-=5}if(fp.length>=10)break}globalThis.__rrcSPK=raw.toString('base64');globalThis.__rrcFP=fp.slice(0,5)+'-'+fp.slice(5);globalThis.__rrcSig=(ty,msg)=>`${ty}|${fp}|${crypto.sign('sha256',Buffer.from(ty+'|'+msg,'utf8'),{key:sk,dsaEncoding:'ieee-p1363'}).toString('base64')}`}if(process.argv.includes('--watch'))console.log(`앱 연결 코드: ${globalThis.__rrcFP} (앱 더보기 → AI 학습 맨 위 "Termux 연결" 칸에 한 번 넣어 주세요)`);
const topic=cf.topic,base=String(a['push-url']||'https://ntfy.sh').replace(/\/+$/,''),fee=(a.fee!=null&&isFinite(+a.fee)?+a.fee:0.1)/100+(a.slip!=null&&isFinite(+a.slip)&&+a.slip>=0&&+a.slip<1?+a.slip:0.05)/200;
const push=async(title,message,priority=4,tags=[])=>{for(let t=0;t<3;t++){try{const r=await fetch(base+'/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({topic,title,message,priority,tags}),signal:AbortSignal.timeout(15000)});if(r.ok)return true;if(r.status===429){console.log('  휴대폰 알림을 못 보냈어요: ntfy 무료 한도를 넘었어요 (잠시 뒤 풀려요).');return false}}catch(e){}await wait(3000)}console.log('  휴대폰 알림을 못 보냈어요 (인터넷 연결 확인).');return false};
// 집중 모드 (사용자 12-24 "중요한 자리가 왔을 때만 알림"): 검증된 자리·큰 급등락·큰 사건·아침 점검·주간 성적만 휴대폰에 보내고, 나머지는 Termux 화면과 기록에만 남겨요. --all-alerts 로 예전처럼 다 받기.
const FOCUS=!a['all-alerts'];const pushI=async(imp,...r)=>{try{const ad=globalThis.__sltpAdj;if(ad&&Date.now()-ad.at<3000&&typeof r[1]==='string'&&(r[1].includes(ad.rep[0][0])||r[1].includes(ad.rep[1][0]))){let b=r[1];for(const[o2,n2]of ad.rep)if(o2&&n2&&o2!==n2)b=b.split(o2).join(n2);r[1]=b+'\n'+ad.note;globalThis.__sltpAdj=null}}catch(e){}if(globalThis.__fcxAt&&Date.now()-globalThis.__fcxAt<3000&&/^\[AI/.test(String(r[0]||''))){globalThis.__fcxAt=0;console.log('      (예상 차트가 반대쪽이라 알림 없이 연습으로 기록)');return}if(FOCUS&&!imp){console.log('      (집중 모드: 휴대폰 알림은 안 보냄, 기록만)');return false}return push(...r)};
// 자가 점검 (사용자 12-25 "계속 내가 보고 알려주니깐 힘들다"): 오류·새 버전 확인 실패·알림 실패를 스스로 기록해서 아침 7시(한국 시간) 알림에 붙이고, 같은 문제가 6시간에 20번 넘게 나면 바로 알려요(하루 한 번).
if(WATCH_ARG)cf.startAt=Date.now();const HL=cf.health=cf.health&&typeof cf.health==='object'?cf.health:{};HL.err=HL.err&&typeof HL.err==='object'?HL.err:{};HL.upd=HL.upd||{ok:0,fail:0,msg:''};
const hlNote=m=>{if(!WATCH_ARG)return;const now=Date.now(),txt=String(m).replace(/\s+/g,' ').trim(),key=txt.replace(/[0-9][0-9.,:]*/g,'#').slice(0,70);const E=HL.err[key]||(HL.err[key]={n:0,c:0,f:now,h:[]});E.n++;E.c=(E.c||0)+1;E.l=now;E.m=txt.slice(0,140);E.h=(E.h||[]).filter(t=>now-t<6*36e5);E.h.push(now);
 const ks=Object.keys(HL.err);if(ks.length>40){ks.sort((x,y)=>HL.err[x].l-HL.err[y].l);for(const k of ks.slice(0,ks.length-40))delete HL.err[k]}for(const k of Object.keys(HL.err))if(now-HL.err[k].l>7*864e5)delete HL.err[k];
 if(E.h.length>=20&&now-(E.al||0)>24*36e5&&!/알림을 못 보냈/.test(txt)){E.al=now;setTimeout(()=>{push('[자가 점검] 같은 문제가 계속 나요',`최근 6시간에 ${E.h.length}번: ${E.m}\n계산기는 계속 돌아요. 아침 7시(한국 시간) 점검에도 적어 둘게요.`,3,['warning']).catch(()=>{})},10)}};
globalThis.__updSt=(ok,msg)=>{if(ok){HL.upd={ok:Date.now(),fail:0,msg:''}}else{HL.upd.fail=(HL.upd.fail||0)+1;HL.upd.msg=String(msg||'').slice(0,120);HL.upd.ft=Date.now();hlNote('새 버전 확인 실패: '+HL.upd.msg)}};
if(WATCH_ARG&&!console.__hl){const _cl=console.log.bind(console);console.log=(...x)=>{_cl(...x);try{const t=x.map(String).join(' ');if(/오류|못 받|못 했|못 보냈|실패|멈췄/.test(t)&&!/끄려면|자가 점검/.test(t))hlNote(t)}catch(e){}};console.__hl=1}
// 바뀐 점 (사용자 12-25 "계산기가 스스로 모의매매해서 변화되는 게 있어야지"): 계산기가 스스로 바꾼 것(진입 방법·진입 기준·통과/탈락)을 기록해서 아침 알림·주간 성적·앱에 보여요.
const chg=x=>{const L=cf.chg=Array.isArray(cf.chg)?cf.chg:[];L.push({t:Date.now(),x:String(x).slice(0,160)});cf.chg=L.slice(-200);console.log(`  [바뀐 점] ${x}`)};
// 학습 점검 (사용자 12-25 "학습 제대로 안 할까 걱정"): 24시간 모의 진입·채점 수, 복습·급등락 타이밍·복기가 마지막으로 돈 때. 8시간 넘게 안 돈 게 있으면 멈춤으로.
const lrnCheck=()=>{const now=Date.now(),L=cf.aiLive||[],e24=L.filter(x=>now-x.t<864e5).length,s24=L.filter(x=>x.R!=null&&now-(x.st||x.t)<864e5).length,old=[],AS=cf.anaStat||{},ST=cf.stm||{},TN={'1m':'1분','5m':'5분','15m':'15분','30m':'30분','1h':'1시간','4h':'4시간','1d':'1일','1w':'주'};
 const up0=(now-(cf.startAt||now))/36e5;if(!a['no-ai']&&!a['no-ana']&&up0>=1){for(const t of Object.keys(TN))if(!AS[t]||now-AS[t].at>8*36e5)old.push(`${TN[t]}봉 복습`);for(const t of['1m','5m','15m','1h'])if(!ST[t]||!ST[t].at||now-ST[t].at>8*36e5)old.push(`${TN[t]}봉 급등락 타이밍`);if(!cf.fk||now-cf.fk.at>8*36e5)old.push('복기')}
 const up=Math.round((now-(cf.startAt||now))/36e5);return{at:now,e24,s24,old,up,ok:!old.length&&(up<3||e24>0)}};
const hlReport=()=>{const now=Date.now(),E=Object.values(HL.err).filter(e=>(e.c||0)>0).sort((x,y)=>y.c-x.c),L=[];const uh=HL.upd.ok?Math.round((now-HL.upd.ok)/36e5):null,updBad=!a['no-update']&&(HL.upd.fail>=2||(uh!=null&&uh>=6));
 if(!E.length&&!updBad)L.push('자가 점검: 문제 없음'+(uh!=null?' (새 버전 확인 정상)':''));else{L.push(`자가 점검: 확인할 것 ${E.length+(updBad?1:0)}가지`);if(updBad)L.push(`- 새 버전 확인이 ${uh!=null?uh+'시간째':'계속'} 안 돼요${HL.upd.msg?': '+HL.upd.msg:''}. Termux에서 node rrc_learn.js --update 를 한 번 해 주세요.`);for(const e of E.filter(e=>!(updBad&&/^새 버전 확인 실패/.test(e.m))).slice(0,3))L.push(`- ${e.m.slice(0,90)} (${e.c}번)`)}
 {const q=lrnCheck();L.push(q.ok?`학습 정상: 어제 모의 ${q.e24}번 들어가고 ${q.s24}번 채점했어요`:`학습 확인 필요: ${q.old.length?q.old.slice(0,4).join('·')+' '+(q.old.length>4?`등 ${q.old.length}가지가 `:'')+'8시간 넘게 안 돌았어요':'어제 모의 진입이 0번이에요'}`)}
 for(const e of Object.values(HL.err))e.c=0;const C=(cf.chg||[]).filter(x=>now-x.t<864e5);L.push(C.length?`어제 스스로 바꾼 것 ${C.length}가지:`:'어제 스스로 바꾼 것: 없음 (모의 결과가 더 쌓이면 스스로 바꿔요)');for(const x of C.slice(-4))L.push('- '+x.x);return L.join('\n')};

const tz=a.tz?String(a.tz):(Intl.DateTimeFormat().resolvedOptions().timeZone==='UTC'&&!process.env.TZ?'Asia/Taipei':undefined);const hm=()=>new Date().toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit',timeZone:tz});const tfm=t=>new Date(t).toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:tz});
console.log(`\n휴대폰 알림 이름: ${topic}\n휴대폰 ntfy 앱에서 + 를 누르고 이 이름을 그대로 넣어 구독하세요. (이 이름을 아는 사람은 알림을 볼 수 있으니 남에게 알려 주지 마세요.)`);
if(a.test){const ok=await push('손익비 계산기 알림 시험','이 알림이 보이면 연결된 거예요.',3,['white_check_mark']);console.log(ok?'시험 알림을 보냈어요. 휴대폰에 왔는지 보세요.':'');return}
const rlDays=a['no-relearn']?0:(a['relearn-days']!=null&&isFinite(+a['relearn-days'])?+a['relearn-days']:7);const rlOn=rlDays>0&&!a.once&&!a.offline&&!a.in;
const only=a.sym===true||String(a.sym||'').toLowerCase()==='all'?null:String(a.sym||'BTC').toUpperCase().split(',').map(x=>x.trim()).filter(Boolean).map(x=>/USDT$/.test(x)?x:x+'USDT');
const WS=only||['BTCUSDT'],wsN=WS.map(x=>x.replace(/USDT$/,'')).join('·');
const newer=its=>its.filter(x=>WS.includes(x.sym)).some(x=>(x.sv||1)<STRAT_V);const stale=its=>{const b=its.filter(x=>WS.includes(x.sym));return WS.some(w=>!b.some(x=>x.sym===w))||newer(its)||Date.now()-Math.max(...b.map(x=>x.at||0))>rlDays*864e5};const why0=its=>!its.length?'학습 결과가 없어서':newer(its)?'새 전략(펀딩비·시간대·변동성·절반 익절)이 추가돼서':`학습한 지 ${rlDays}일이 지나서`;
const relearn=async(why)=>{console.log(`\n${why} ${wsN} 학습을 다시 할게요 (--deep, 휴대폰용: 15분봉은 최근 2년). 몇 분 걸려요. 그동안 알림은 잠깐 쉬어요.`);await pushI(false,'손익비 계산기 다시 학습 중',`${why} 다시 학습하고 있어요. 끝나면 알려 드려요.`,2,['hourglass']);
const r=require('child_process').spawnSync(process.execPath,[__filename,'--deep','--phone','--sym',WS.join(','),'--out',inF,...(a.fee!=null?['--fee',String(a.fee)]:[]),...(a.slip!=null?['--slip',String(a.slip)]:[]),...(a.host?['--host',String(a.host)]:[]),...(a.cache?['--cache',String(a.cache)]:[])],{stdio:'inherit'});const its=readItems(inF);
const np=its.filter(x=>WS.includes(x.sym)).reduce((n,it)=>n+['L','S'].filter(d=>it.sides[d].ok&&holdPass(it.sides[d].hold)).length,0);
await pushI(false,'손익비 계산기 학습 끝',r.status===0?(np?`통과한 조건 ${np}개로 감시를 이어 가요.`:'통과한 조건이 없어요. 계속 쉬기이고, 통과한 조건이 생기면 알려 드려요.'):'학습이 중간에 멈췄어요. 6시간 뒤 다시 해 볼게요.',2,['white_check_mark']);return r.status===0};
let items=readItems(inF);if(rlOn&&stale(items)){await relearn(why0(items));items=readItems(inF)}
if(!items.length){console.log(`\n학습 결과 파일이 없어요: ${path.resolve(inF)}\n먼저 node rrc_learn.js 로 학습하세요.`);process.exitCode=1;return}
const W=items.filter(it=>(!only||only.includes(it.sym))&&['L','S'].some(d=>it.sides[d].ok&&holdPass(it.sides[d].hold)));
if(!W.length){console.log(`\n${only?only.join(', ')+'에는 ':'학습 결과에 '}최근 기간 시험을 통과한 시간 단위가 없어서 지금은 볼 게 없어요.`);if((!rlOn&&!(!a['no-paper']&&items.some(it=>WS.includes(it.sym))))||a.test)return;console.log(`꺼지지 않고 기다려요. ${rlDays}일마다 저절로 다시 학습하고, 통과한 조건이 생기면 그때부터 지켜봐요. 끝내려면 Ctrl+C.`)}
const PAPER=!a['no-paper'],PF=String(a['paper-file']||'rrc_paper.json');const Wp=PAPER?items.filter(it=>WS.includes(it.sym)&&!W.includes(it)&&TF_MS[it.tf]&&!['1m','5m'].includes(it.tf)):[],ALL=W.concat(Wp);
// trial paper trades: the learned condition that came closest to breakeven on the recent test period (it did NOT pass), logged apart so the record grows; never used by verdicts or alerts
const STYC={sc:{nm:'스캘핑',tfs:['5m']},dt:{nm:'단타',tfs:['15m','1h']},sw:{nm:'스윙',tfs:['4h']},lt:{nm:'장투',tfs:['1d']}};const styL=st=>STYC[st].tfs.map(t=>tfLabel[t]).join('·')+'봉';const styC=tf=>Object.keys(STYC).find(k=>STYC[k].tfs.includes(tf))||null;
const trialSel=(its,sym,d,tfs)=>{let best=null;for(const it of its){if(it.sym!==sym||!TF_MS[it.tf]||!it.sides)continue;if(tfs?!tfs.includes(it.tf):['1m','5m'].includes(it.tf))continue;{const ls=it.sides[d],h=ls&&ls.ok?ls.hold:null;if(!h||!(h.n>=HOLD_N)||!isFinite(h.ev)||holdPass(h)||!Array.isArray(ls.list)||!ls.list.some(x=>x.oos&&x.oos.n>=CONF_N))continue;if(!best||h.ev>best.ev)best={sym,tf:it.tf,d,ev:h.ev,n:h.n,p:h.p}}}return best};
const trialPick=(ls,A,i)=>{if(!ls||!ls.ok||!Array.isArray(ls.list))return null;const now=ls.list.filter(x=>x.oos.n>=CONF_N&&(x.reg==null||x.reg===A.reg[i])&&x.cb.every(id=>A.F[id]&&A.F[id][i])&&(!isFx(x.rr)||!A.k||(planPx(A.k,A,i,x,ls.dir!=='S')||{}).rr!=null));if(!now.length)return null;const b=now[0];return{cb:b.cb,sk:b.sk,rr:b.rr,reg:b.reg,te:b.oos,tr:b.all,dir:ls.dir,learned:true,win:b.win,hold:ls.hold||null}};
const TRIAL=PAPER&&!a['no-trial']?WS.flatMap(sy=>Object.keys(STYC).flatMap(st=>['L','S'].map(d=>{if(st==='lt'&&d==='S')return null;const t=trialSel(items,sy,d,STYC[st].tfs);return t&&{...t,st}}))).filter(Boolean):[];
for(const t of TRIAL){if(!ALL.some(it=>it.sym===t.sym&&it.tf===t.tf)){const it=items.find(x=>x.sym===t.sym&&x.tf===t.tf);if(it){Wp.push(it);ALL.push(it)}}}
if(PAPER)console.log(`\n자동 모의 기록: 판정이 롱·숏 우세가 되면 ${path.resolve(PF)} 파일에 적고, 손절·목표 결과도 채워요 (돈·주문 없음). 계산기 일지의 "Termux 자동 모의 불러오기"로 합쳐 보세요. 끄려면 --no-paper.`);for(const t of TRIAL)console.log(`시험용 모의 [${styL(t.st)}]: ${t.sym.replace(/USDT$/,'')} ${tfLabel[t.tf]}봉 ${SN[t.d]} (학습에 안 쓴 최근 기간 ${t.n}번 · 평균 ${t.ev>=0?'+':''}${t.ev.toFixed(2)}R, 기준은 못 넘음). 판정·알림과 상관없이 이 조건이 맞을 때만 따로 적어요. 끄려면 --no-trial.`);
// 매매법 (fixed published rules from the page's 매매법 tab) checked every 15 minutes; a new signal goes to ntfy once. Display only: no orders.
const STW=!a['no-style']&&!a.offline&&!a.test&&typeof SR!=='undefined'?(()=>{const LIST=['ob','dt','vb','pm','pp','pf','pv','pt','pr','sw','sr','m3','lf','wk','wb','wm'],K={},sent=new Set((cf.stSent||[]).slice(-300)),sym=WS[0]||'BTCUSDT';
 const get=async tf=>{const pg=Math.max(...LIST.filter(s=>SR[s].tf===tf).map(s=>SR[s].pages)),c=K[tf];if(c&&c.length>100){try{const nw=await fetchLongWith(fetchFn,sym,tf,1,null,null,hosts);if(nw.length&&nw[0].t<=c[c.length-1].t+SR_TFMS[tf]){K[tf]=c.filter(x=>x.t<nw[0].t).concat(nw).slice(-pg*1000);return K[tf]}}catch(e){}}K[tf]=await fetchLongWith(fetchFn,sym,tf,pg,null,null,hosts);return K[tf]};
 const nm=s=>SR[s].nm+(SR[s].sub?' '+SR[s].sub:''),spot=s=>['vb','sr','lf','wk','wb','wm'].includes(s),f=v=>{const x=Math.abs(v);return(+v).toFixed(x>=1000?1:x>=10?2:4)};
 let at=0;return{async tick(force){if(!force&&Date.now()-at<15*60000)return;at=Date.now();const U=sym.replace(/USDT$/,'');
  for(const s of LIST){try{const tf=SR[s].tf,raw=await get(tf),now0=Date.now(),Kc=raw.filter(x=>x.t+SR_TFMS[tf]<=now0),live=raw.length&&raw[raw.length-1].t+SR_TFMS[tf]>now0?raw[raw.length-1]:null;const r=srRun(s,Kc,fee,0.0001,live),nw=r.now;if(['pm','pp','pf','pv','pt','pr'].includes(s)){(cf.spStats||(cf.spStats={}))[s]=spkStatV(r.trades,[])}if(!nw||!nw.sig)continue;
   const key=s+'|'+(s==='dt'?nw.at:(s==='ob'||s==='vb')?nw.until:Kc[Kc.length-1].t);if(sent.has(key))continue;sent.add(key);
   const PM=!!SR[s].pct,T=r.trades,sA=srStats(T,PM),sT=srStats(T.filter(x=>x.tr&&x.d===nw.sig),PM),pos=q=>PM?q.tot>0:q.avg>0,star=!!(nw.tr&&sA.n>=30&&pos(sA)&&sT.n>=30&&pos(sT)),av=q=>q.n?(PM?(q.tot>=0?'+':'')+q.tot.toFixed(0)+'% 누적':(q.avg>=0?'+':'')+q.avg.toFixed(2)+'R 평균'):'-';
   const L=nw.sig===1,lines=[];if(nw.e!=null)lines.push(`진입 ${f(nw.e)}${nw.s!=null?` · 손절 ${f(nw.s)}`:''}${nw.t!=null?` · 목표 ${f(nw.t)}`:''}`);if(s==='dt'&&nw.at)lines.push(`진입: ${new Date(nw.at).toLocaleString('ko-KR',{timeZone:tz,month:'numeric',day:'numeric',hour:'numeric',minute:'2-digit'})} 마지막 30분봉 시작, 30분 뒤 정리`);
   lines.push(`과거 ${sA.n}번 · 맞을 확률 ${sA.n?Math.round(sA.wr*100)+'%':'-'} · ${av(sA)}`,star?'★ 과거 근거가 겹친 자리예요. 그래도 한 번 위험은 1%로.':'★ 아님 (과거 근거가 부족하거나 큰 추세와 반대)');if(spot(s))lines.push('현물 롱 규칙이에요. 펀딩비·레버리지 없이 보세요.');else if(!L)lines.push('숏은 선물에서만 할 수 있어요.');lines.push('매매법 칸 규칙 그대로예요. 판정과는 따로고, 주문은 직접 하세요.');
   const title=`[매매법] ${U} ${nm(s)} ${L?'롱':'숏'}${star?' ★':''}`;console.log(`  ${hm()} >>> ${title}\n      `+lines.join('\n      '));(cf.stLog||(cf.stLog=[])).push({t:Date.now(),s,d:nw.sig,star});cf.stLog=cf.stLog.filter(x=>Date.now()-x.t<14*864e5);cf.stSent=[...sent].slice(-300);saveCf();
   await pushI(star,title,lines.join('\n'),star?5:3,[L?'chart_with_upwards_trend':'chart_with_downwards_trend'])}catch(e){console.log(`  매매법 ${s} 확인 오류: ${e&&e.message||e}`)}await wait(300)}}}})():null;
// 코인 뉴스: 무료 RSS(CoinDesk·Cointelegraph·블록미디어)를 10분마다 받아, 큰 뉴스(ETF·SEC·해킹·금리 등)는 휴대폰 알림, 모든 제목은 앱용 공개 뉴스 이름(NEWS_TOPIC)으로 조용히 보냄. 판정·학습엔 안 씀. 끄려면 --no-news.
const NEWS_TOPIC='kms-rrc-news-7f3a91c2e8';
// 뉴스 매매 학습 (사용자 12-24 "그 뉴스에 맞춰서 매매 학습"): 큰 뉴스(A·B급)가 뜨면 종류를 나누고, 15분·1시간봉에서
// "뉴스 직전 움직임 따라가기"와 "반대로 가기"를 둘 다 모의로 들어가 스스로 채점해요(손절 ATR 1.5배·목표 2R, 15분봉 6시간·1시간봉 12시간 안에 끝).
// 종류·방법마다 실시간 30번↑·평균 플러스·우연 20%↓면 "실전 검증됨" → 그 뒤 같은 종류 뉴스가 오면 휴대폰에 알려요. 주문 없음.
const NEWS_CAT=[['quantum','양자·암호',/\b(quantum|post-quantum|PQC|lattice|ECDSA|Schnorr|NSA|cryptograph\w*)\b|양자|격자|암호 ?(?:취약|약점|해독|공격|깨)/i],['hack','해킹',/\b(hack\w*|exploit\w*|stolen|drain\w*|breach)\b|해킹|탈취|유출/i],['etf','ETF',/\bETFs?\b|ETF/i],['rate','금리·물가',/\b(Fed|FOMC|Powell|rate (?:cut|hike)s?|interest rates?|CPI|inflation|jobs report|payrolls)\b|금리|연준|파월|물가|고용/i],['reg','규제·소송',/\b(SEC|CFTC|lawsuit|sues|ban(?:s|ned)?|regulat\w*|delist\w*|bankrupt\w*)\b|규제|법안|소송|상장폐지|파산|금지/i],['liq','청산',/\bliquidat\w*\b|청산/i],['whale','기관·고래',/\b(MicroStrategy|Strategy buys|Saylor|BlackRock|whale\w*|Tether|USDT|treasury)\b|고래|테더|기관/i],['macro','관세·거시',/\b(tariff\w*|trade war|recession|GDP|yields?)\b|관세|무역|경기침체|국채/i]];
function newsCat(t){for(const[k,nm,re]of NEWS_CAT)if(re.test(t))return{k,nm};return null}
const NEWS_CN=Object.fromEntries(NEWS_CAT.map(x=>[x[0],x[1]]));
function newsEvAdd(title,gr,src){const c=newsCat(title);if(!c)return;const E=globalThis.__newsEv||(globalThis.__newsEv=[]);const now=Date.now();if(E.some(x=>x.cat===c.k&&now-x.t<60*60000))return;E.push({t:now,cat:c.k,gr,src:String(src||'').slice(0,20),title:String(title).slice(0,120),done:{}});while(E.length>40)E.shift();console.log(`  ${new Date().toLocaleTimeString('ko-KR',{hour:'numeric',minute:'2-digit'})} 뉴스 매매 학습: [${c.nm}] 뉴스 → 다음 봉에서 따라가기·반대 모의로 들어가요`)}
const NW=!a['no-news']&&!a.offline&&!a.test?(()=>{const FEEDS=[['CoinDesk','https://www.coindesk.com/arc/outboundfeeds/rss/'],['Cointelegraph','https://cointelegraph.com/rss'],['블록미디어','https://www.blockmedia.co.kr/feed']];
 const BIG=/\b(ETF|SEC|CFTC|FOMC|Fed|Powell|rate (?:cut|hike)|interest rate|CPI|hack(?:ed|er)?|exploit|stolen|liquidat\w*|ban(?:s|ned)?|bankrupt\w*|lawsuit|delist\w*|Tether|USDT depeg|Mt\.? ?Gox|MicroStrategy|Saylor|BlackRock|tariff)\b|금리|연준|파월|해킹|탈취|청산|상장폐지|파산|소송|(?:가상자산|암호화폐|코인|디지털자산|스테이블코인) ?(?:규제|법)|(?:가상자산|암호화폐|코인|디지털자산|스테이블코인)\S{0,6} (?:규제|법안)|ETF ?승인|ETF|관세|테더|마운트곡스/i;
 const seen=new Set((cf.newsSeen||[]).slice(-600));let at=0;
 const dec=x=>String(x||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0?39;|&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/\s+/g,' ').trim();
 const tag=(it,t)=>{const m=it.match(new RegExp('<'+t+'[^>]*>([\\s\\S]*?)</'+t+'>','i'));return m?dec(m[1]):''};
 const okLink=u=>/^https:\/\/(www\.)?(coindesk\.com|cointelegraph\.com|blockmedia\.co\.kr)\//.test(u);
 const pub=async(o)=>{try{if(globalThis.__rrcSig&&typeof o.title==='string'&&typeof o.message==='string'&&!o.title.includes('|'))o={...o,title:globalThis.__rrcSig(o.title,o.message)}}catch(e){}try{await fetch(base+'/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o),signal:AbortSignal.timeout(15000)})}catch(e){}};
 let first=!(cf.newsSeen&&cf.newsSeen.length);const NBUF=[];let nbAt=Date.now()-55*60000;return{async tick(force){if(!force&&Date.now()-at<10*60000)return;at=Date.now();let nNew=0,nBig=0;const NB=NBUF;
  for(const[src,url]of FEEDS){let xml='';try{const r=await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 (rrc-news)','Accept':'application/rss+xml, application/xml, text/xml'},signal:AbortSignal.timeout(20000)});if(!r.ok)continue;xml=(await r.text()).slice(0,800000)}catch(e){continue}
   const items=xml.split(/<item[\s>]/i).slice(1,31);for(const it of items.reverse()){const title=tag(it,'title').slice(0,200),link=tag(it,'link'),pd=Date.parse(tag(it,'pubDate'))||Date.now();if(!title||!okLink(link)||seen.has(link))continue;seen.add(link);if(Date.now()-pd>6*36e5)continue;
    const gr=newsGrade(title);if(gr&&!first)try{newsEvAdd(title,gr,src)}catch(e){}const sp=globalThis.__spkLast,mv=sp&&Date.now()-sp.t<6*60000&&sp.o.some(x=>(x.nm==='1시간'&&Math.abs(x.pct)>=1)||(x.nm==='15분'&&Math.abs(x.pct)>=0.6)),big=gr==='A'||(gr==='B'&&!!mv);nNew++;const TC=cf.trCache||(cf.trCache={});let ko=TC[link]||null;if(!ko&&!TR_HAN.test(title)){ko=await trKo(title);if(ko){TC[link]=ko;const ks=Object.keys(TC);if(ks.length>400)for(const k0 of ks.slice(0,ks.length-400))delete TC[k0]}}if(NB.length>=60)NB.shift();NB.push({t:Date.now(),src,msg:title.slice(0,220),...(ko?{ko}:{}),url:link,big:big?1:0});
    if(big&&!first&&nBig<3){nBig++;console.log(`  ${hm()} >>> [큰 뉴스] ${src}: ${ko||title}${ko?` (${title})`:''}`);(cf.newsLog||(cf.newsLog=[])).push({t:Date.now(),src,title:title.slice(0,120)});cf.newsLog=cf.newsLog.filter(x=>Date.now()-x.t<14*864e5);await pushI(true,`[큰 뉴스] ${src}`,(ko?ko+'\n('+title+')':title)+(gr==='A'?'\n큰 사건 뉴스예요. 크게 움직일 수 있어요. 손절 꼭 걸고, 새로 들어가는 건 조심하세요.':'\n지금 가격도 같이 크게 움직이고 있어요. 손절 꼭 걸고, 새로 들어가는 건 조심하세요.'),gr==='A'?4:3,['newspaper'])}await wait(200)}}
  first=false;cf.newsSeen=[...seen].slice(-600);saveCf();// 앱용 뉴스는 1시간에 한 번 묶어서 보내요 (큰 뉴스 알림은 바로) (ntfy 무료 한도를 아껴서 진짜 알림이 막히지 않게): 최근 것부터 최대 20개, 메시지 하나에 여러 개
  if(NB.length&&(force||Date.now()-nbAt>=60*60000)){nbAt=Date.now();const L=NB.splice(0).slice(-20).reverse();let cur=[];const send=async()=>{if(cur.length){await pub({topic:NEWS_TOPIC,title:'nb',message:JSON.stringify(cur),tags:cur.some(x=>x.big)?['big']:['news'],priority:1});cur=[]}};for(const x of L){cur.push(x);if(JSON.stringify(cur).length>3300){cur.pop();await send();cur=[x]}}await send()}
  if(nNew)console.log(`  ${hm()} 코인 뉴스 ${nNew}개 받음${nBig?` (큰 뉴스 ${nBig}개 알림)`:''}`)}}})():null;
// 계산기 속 작은 AI (Termux): 화면이 꺼져도 돌아요. 시간봉마다 더 긴 과거(5분·15분 6천, 1시간·4시간 1만, 1일 전부)로 1시간마다(1일·4시간은 그 봉마다) 다시 배우고,
// 배울 때 안 쓴 최근 30%로 시험. 배운 모델은 앱으로 보내고(AI_TOPIC, ntfy, 앱이 더 새 것만 씀), 통과한 모델이 시험 상위 5% 확률을 내면 알림. 판정·★엔 안 씀. 끄려면 --no-ai.
const AI_TOPIC='kms-rrc-ai-3c7e19d4b2';
const AIW=!a['no-ai']&&!a.offline&&!a.test?(()=>{const TFS=[['1m','초단타',8],['5m','스캘핑',6],['15m','단타',6],['1h','단타',10],['4h','스윙',10],['1d','장투',4]],TN={'1m':'1분봉','5m':'5분봉','15m':'15분봉','1h':'1시간봉','4h':'4시간봉','1d':'1일봉'},sym=WS[0]||'BTCUSDT',M={},K={},FU={at:0,v:null},sent=new Set((cf.aiSent||[]).slice(-300)),last={};let at=0;
 const get=async(tf,pg)=>{const c=K[tf],TF=TF_MS[tf];if(c&&c.length>500){try{const nw=await fetchLongWith(fetchFn,sym,tf,1,null,null,hosts);if(nw.length&&nw[0].t<=c[c.length-1].t+TF){K[tf]=c.filter(x=>x.t<nw[0].t).concat(nw).slice(-pg*1000);return K[tf]}}catch(e){}}K[tf]=await fetchLongWith(fetchFn,sym,tf,pg,null,null,hosts);return K[tf]};
 const pub=async o=>{try{if(globalThis.__rrcSig&&typeof o.title==='string'&&typeof o.message==='string'&&!o.title.includes('|'))o={...o,title:globalThis.__rrcSig(o.title,o.message)}}catch(e){}try{await fetch(base+'/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o),signal:AbortSignal.timeout(15000)})}catch(e){}};
 const f=v=>{const x=Math.abs(v);return(+v).toFixed(x>=1000?1:x>=10?2:4)},sg=v=>(v>=0?'+':'')+v.toFixed(2);
 // 알림 보낸 자리를 스스로 채점: 손절(ATR 1배)·목표(2배)·48봉 안에 어느 쪽이 먼저인지, 비용 빼고 R로. 20번 넘고 평균 플러스·우연 20% 이하면 그 시간봉·방향은 "실전 검증됨".
 // 모의 채점 기록은 오래됐다고 지우지 않아요(사용자 12-24): 1년치·최근 8,000개를 남기고, 넘치면 방법(key)마다 최근 150개는 꼭 지켜요
  const LV=cf.aiLive=(cf.aiLive||[]).filter(x=>Date.now()-x.t<365*864e5);const lvTrim=()=>{if(LV.length<=40000)return; /* 사용자 12-26 "기가바이트로 해도 되니 많이 매매해서 방법을 찾아": 모의 기록 9천→4만 개, 방법마다 최근 500개는 꼭 지켜요 */const cnt={},keep=new Set();for(let i=LV.length-1;i>=0;i--){const k=LV[i].key;cnt[k]=(cnt[k]||0)+1;if(cnt[k]<=500||i>=LV.length-35000)keep.add(i)}const N=LV.filter((x,i)=>keep.has(i));/* 빠지는 오래된 기록은 버리지 않고 rrc_archive 파일 끝에 덧붙여 계속 보관해요 (사용자 12-26 "왜 4만 개에서 멈춰?") */try{const old=LV.filter((x,i)=>!keep.has(i)&&x.R!=null);if(old.length)fs.appendFileSync(`rrc_archive_${(WS[0]||'BTCUSDT')}.jsonl`,old.map(x=>JSON.stringify(x)).join('\n')+'\n')}catch(e){}LV.splice(0,LV.length,...N)};lvTrim();
 /* 여러 방법을 같이 시험하면 우연히 통과하는 것도 늘어요. 실시간 30번↑·플러스인 것들끼리 우연 확률을 순서대로 엄하게 봐요(Benjamini–Hochberg, 20%). 사용자 12-26 "많이 매매해서 방법을 찾아" */
 const bhSet=P=>{const A=P.filter(([k,p])=>isFinite(p)).sort((a,b)=>a[1]-b[1]),m=A.length,ok=new Set();let cut=-1;for(let i=0;i<m;i++)if(A[i][1]<=0.2*(i+1)/m)cut=i;for(let i=0;i<=cut;i++)ok.add(A[i][0]);return ok},bhOk=(fld,id)=>{const G={};for(const x of LV){if(x.R==null||!x[fld]||/^X/.test(x.key||''))continue;(G[x[fld]]=G[x[fld]]||[]).push(x.R)}const P=Object.entries(G).filter(([k,A])=>A.length>=30&&A.reduce((s,v)=>s+v,0)>0).map(([k,A])=>[k,evP(A)]);return bhSet(P).has(String(id))};
  // 반대 기록 (사용자 12-25 "반대로 했다면 수익인거잖아", "리마인드", "스스로 매매법 찾는거"): 모든 모의 자리를 같은 진입가에서 방향·손절·목표를 뒤집어 따로 채점해요. 기존 성적·복기엔 안 섞여요.
  const VLV=cf.aiRev=(cf.aiRev||[]).filter(x=>Date.now()-x.t<365*864e5).slice(-30000);
  globalThis.__newsEv=(cf.newsEv||[]).filter(x=>Date.now()-x.t<6*36e5);
 /* 내 포지션 대응 (사용자 12-28 "넣어줘"): 앱 일지의 열린 포지션(방향·진입·손절·목표·시간봉·방법만, 수량·금액 없음)을 받아, 앱을 닫아도 통과한 대응 규칙대로 알려요. ntfy는 주소를 알면 누구나 읽을 수 있어서, 휴대폰 둘(앱·Termux)만 아는 열쇠(ECDH)로 잠가서 주고받아요 */
 const POS_TOPIC=AI_TOPIC+'-pos',posEC=crypto.createECDH('prime256v1');try{if(typeof cf.posKey==='string'&&/^[0-9a-f]{64}$/.test(cf.posKey))posEC.setPrivateKey(Buffer.from(cf.posKey,'hex'));else{posEC.generateKeys();cf.posKey=posEC.getPrivateKey('hex');saveCf()}}catch(e){posEC.generateKeys();cf.posKey=posEC.getPrivateKey('hex')}const POS_PK=posEC.getPublicKey('base64');
 const posPoll=async()=>{try{const r=await fetch(`${base}/${POS_TOPIC}/json?poll=1&since=${encodeURIComponent(cf.posSince||'12h')}`,{signal:AbortSignal.timeout(15000)});if(!r.ok)return;const tx=await r.text();let best=null;for(const ln of tx.split('\n')){if(!ln.trim())continue;let ev;try{ev=JSON.parse(ln)}catch(e){continue}if(ev.event!=='message'||typeof ev.message!=='string')continue;cf.posSince=ev.id;try{const o=JSON.parse(ev.message);if(o.v!==1||typeof o.a!=='string'||typeof o.iv!=='string'||typeof o.ct!=='string')continue;const pin=cf.posApp;if(pin&&pin.a!==o.a&&Date.now()-(pin.seen||0)<3*864e5)continue;const sh=posEC.computeSecret(Buffer.from(o.a,'base64')),key=crypto.createHash('sha256').update(Buffer.concat([sh,Buffer.from('rrc-pos')])).digest(),ct=Buffer.from(o.ct,'base64'),dc=crypto.createDecipheriv('aes-256-gcm',key,Buffer.from(o.iv,'base64'));dc.setAuthTag(ct.subarray(ct.length-16));const pt=Buffer.concat([dc.update(ct.subarray(0,ct.length-16)),dc.final()]).toString('utf8'),q=JSON.parse(pt);if(!q||!Array.isArray(q.pos)||!isFinite(q.at))continue;if(!best||q.at>best.q.at)best={q,a:o.a}}catch(e){}}if(best&&(!cf.myPos||best.q.at>=(cf.myPos.at||0))){cf.posApp={a:best.a,seen:Date.now()};const P=best.q.pos.filter(p=>p&&typeof p.id==='string'&&['L','S'].includes(p.d)&&[p.e,p.s,p.ts].every(isFinite)&&TN[p.tf]).slice(0,20).map(p=>({id:p.id.slice(0,40),tf:p.tf,d:p.d,e:+p.e,s:+p.s,t:isFinite(p.t)?+p.t:null,ts:+p.ts,src:String(p.src||'').slice(0,30)}));const was=(cf.myPos&&cf.myPos.pos||[]).length;cf.myPos={at:best.q.at,pos:P};const ids=new Set(P.map(p=>p.id));for(const id in(cf.posMg||{}))if(!ids.has(id))delete cf.posMg[id];if(P.length!==was)console.log(`  ${hm()} 앱에서 내 포지션 ${P.length}개 받음 (앱을 닫아도 대응 알림)`);saveCf()}}catch(e){}};
 const posEval=(tf,k,kE)=>{try{const P=(cf.myPos&&cf.myPos.pos||[]).filter(p=>p.tf===tf);if(!P.length)return;const MO=cf.mgOn||{},PM=cf.posMg||(cf.posMg={});for(const p of P){const ru=MO[`${tf}|${p.src}`];if(!ru||p.t==null)continue;let i=-1;for(let j=kE;j>=0;j--)if(k[j].t<=p.ts){i=j;break}if(i<0||kE-i>AIM_H)continue;const d=p.d==='L'?1:-1,r=mgSim(k,i,d,p.e,p.s,p.t,AIM_H,ru.rule,fee,kE);if(!r)continue;const st=PM[p.id]||(PM[p.id]={n:0});const ev=(r.ev||[]).filter(e2=>e2.t>p.ts);if(ev.length<=st.n)continue;const nw=ev.slice(st.n);st.n=ev.length;if(!r.open&&r.hit!=='x')continue;const dn=d===1?'롱':'숏',pre=`내 ${String(sym).replace(/USDT$/,'')} ${TN[tf]} ${dn}`;for(const e2 of nw){if(Date.now()-e2.t>(TF_MS[tf]||9e5)*3)continue;if(e2.k!=='tx'&&e2.k!=='sh'&&!(d*(e2.sl-p.s)>Math.abs(p.e-p.s)*0.05))continue;const title=e2.k==='tx'?`[내 포지션 대응] ${pre}: 지금 정리하는 게 나아요`:e2.k==='sh'?`[내 포지션 대응] ${pre}: 목표 줄이기 → ${f(e2.tg)}`:`[내 포지션 대응] ${pre}: 손절 올리기 → ${f(e2.sl)}${e2.k==='be'?' (수수료 포함 본전)':''}`,lines=[`일지 포지션: 진입 ${f(p.e)} · 손절 ${f(p.s)} · 목표 ${f(p.t)}`,`대응 규칙: ${mgLbl(ru.rule)} (${p.src} ${TN[tf]} 모의 자리로 다시 채점해서 통과한 것)`,'바꿨다면 앱 일지에도 적어 주세요. 주문은 직접 하세요.'];console.log(`  ${hm()} >>> ${title}`);pushI(true,title,lines.join('\n'),4,['shield']).catch(()=>{})}}}catch(e){}};
 const mgAlert=(x,r)=>{try{const ev=r.ev||[],n0=x.mgn||0;if(ev.length<=n0)return;x.mgn=ev.length;x.mgs=r.sl;x.mgt=r.tg;if(/^X/.test(x.key||'')||x.mir)return;const dn=x.d==='L'?'롱':'숏',pre=`${String(sym).replace(/USDT$/,'')} ${TN[x.tf]||x.tf} ${dn}`;for(const e2 of ev.slice(n0)){if(Date.now()-e2.t>(TF_MS[x.tf]||9e5)*3)continue;const title=e2.k==='tx'?`[대응] ${pre}: 지금 정리하는 게 나아요`:e2.k==='sh'?`[대응] ${pre}: 목표 줄이기 → ${f(e2.tg)}`:`[대응] ${pre}: 손절 올리기 → ${f(e2.sl)}${e2.k==='be'?' (수수료 포함 본전)':''}`,why=e2.k==='be'?'충분히 갔으니 손절을 본전으로 올려 지키는 게 이 방법에선 더 나았어요.':e2.k==='tr'?'이익이 났으니 손절을 따라 올려 이익을 지키는 게 이 방법에선 더 나았어요.':e2.k==='sh'?'시간이 꽤 지났는데 목표 쪽으로 잘 안 가요. 목표를 줄여 일찍 챙기는 게 이 방법에선 더 나았어요.':'시간이 꽤 지났는데 거의 안 갔어요. 이 방법은 이럴 때 일찍 정리하는 게 더 나았어요.',lines=[`진입 ${f(x.e)} 자리 · 지금 손절 ${f(r.sl)} · 목표 ${f(r.tg)}`,why,`대응 규칙: ${mgLbl(x.mgr)} (과거 모의로 다시 채점해서 통과한 것만 써요)`,'주문은 직접 하세요.'];console.log(`  ${hm()} >>> ${title}`);pushI(true,title,lines.join('\n'),4,['shield']).catch(()=>{});try{const m1=JSON.stringify({v:3,kind:'mg',sym,tf:x.tf,d:x.d,e:+(+x.e).toFixed(2),s:+(+r.sl).toFixed(2),t:+(+r.tg).toFixed(2),k:e2.k,at:Date.now(),rule:x.mgr}).replace(/[\u0080-\uffff]/g,ch=>'\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0'));pub({topic:AI_TOPIC,title:'sig',priority:1,tags:['gear'],message:m1}).catch(()=>{})}catch(e3){}}}catch(e){}};
 const score=(tf,k)=>{const TF=TF_MS[tf],ixm=new Map(k.map((c,i)=>[c.t,i]));let kE=k.length-1;while(kE>0&&k[kE].t+TF>Date.now())kE--;for(const x of LV.concat(VLV)){if(x.tf!==tf)continue;if(x.mgr&&x.R!=null&&x.R0==null){const i=ixm.get(x.t);if(i!=null){try{const r0=mgSim(k,i,x.d==='L'?1:-1,x.e,x.s,x.g,x.h||AIM_H,'none',fee,kE);if(r0&&!r0.open)x.R0=+r0.R.toFixed(3)}catch(e){}}}if(x.R!=null)continue;const sd=x.d==='L'?1:-1,rk=Math.abs(x.e-x.s);/* 들어간 뒤 대응 (사용자 12-28): 검증된 대응이 붙은 자리는 봉마다 손절·목표를 바꾸며 채점, 원래대로 결과는 R0에 따로 */if(x.mgr){const i=ixm.get(x.t);if(i!=null){try{const r=mgSim(k,i,sd,x.e,x.s,x.g,x.h||AIM_H,x.mgr,fee,kE);if(r){mgAlert(x,r);if(!r.open){x.R=+r.R.toFixed(3);x.st=Date.now();x.xt=k[r.j].t;x.mgh=r.hit;const r0=mgSim(k,i,sd,x.e,x.s,x.g,x.h||AIM_H,'none',fee,kE);if(r0&&!r0.open)x.R0=+r0.R.toFixed(3)}continue}}catch(e){}}}let n=0;for(const c of k){if(c.t<=x.t)continue;n++;let px=null;if(sd===1?c.l<=x.s:c.h>=x.s)px=x.s;else if(sd===1?c.h>=x.g:c.l<=x.g)px=x.g;else if(n>=(x.h||AIM_H))px=c.c;if(px!=null){x.R=+((sd*(px-x.e)-fee*(x.e+px))/rk).toFixed(3);x.st=Date.now();x.xt=c.t;break}}}};
 const live=key=>{const A=LV.filter(x=>x.key===key&&x.R!=null).sort((a,b)=>(b.st||b.t)-(a.st||a.t));if(!A.length)return{n:0,m:0,ok:false,pause:null};/* 겹쳐 들어간 자리는 한 번으로 (12-28): 같은 움직임에 여러 번 들어가면 검증 횟수가 부풀어요 */const E=epi(A),n=E.length,raw=A.length;const m=E.reduce((s,v)=>s+v,0)/n,sd=Math.sqrt(E.reduce((s,v)=>s+(v-m)**2,0)/Math.max(1,n-1)),z=sd>0?m/(sd/Math.sqrt(n)):0,p=z>0?Math.min(0.5,0.5*Math.exp(-0.717*z-0.416*z*z)):0.5;
  // 자동 자기개선: 최근 10번 평균이 −0.2R보다 나쁘면 하루 쉬기 (앱과 같은 규칙). 쉬는 동안도 알림 없이 모의 채점은 계속해서, 좋아지면 일찍 풀려요
  const t10=A.slice(0,10),m10=t10.reduce((s,x)=>s+x.R,0)/t10.length,until=(t10[0].st||t10[0].t)+864e5,pause=t10.length>=10&&m10<-0.2&&Date.now()<until?until:null;return{n,raw,m,p,m10,pause,ok:n>=20&&m>0&&p<=0.2}};
 // 작은 AI와 작은 AI 2 중 실시간 30번씩 쌓인 뒤 평균이 0.05R 넘게 좋은 쪽만 알려요. 아직이면 둘 다. 'M'=작은 AI가 나음, 'Q'=작은 AI 2가 나음.
 const aiWin=key=>{const k1=key.replace(/^Q/,''),a1=live(k1),a2=live('Q'+k1);if(a1.n<30||a2.n<30)return null;return a2.m>a1.m+0.05?'Q':a1.m>a2.m+0.05?'M':null};
 const CHC={},MLC={},ANC={},pausedLog=new Set();
 // 급등락 진입 타이밍 복습·예습 (사용자 12-25): 6시간마다 과거 급등락을 다시 돌려 가장 나았던 진입 방법을 고르고(최근 급등락일수록 크게), 새 급등락이 나면 그 방법대로 모의 진입.
 // 1분·5분봉은 1분마다(급등락 확인할 때), 15분·1시간봉은 15분마다. 실시간 모의가 계속 손절 나면 바로 다시 골라요. 주문 없음.
 const STC=cf.stm=cf.stm&&typeof cf.stm==='object'?cf.stm:{},STL={'1m':'1분봉','5m':'5분봉','15m':'15분봉','1h':'1시간봉'},cKey=c=>c?`${c.v}/${c.s}/${c.m}`:'',cName=c=>c?`${STM_NM[c.v]} (손절 ATR ${c.s}배·목표 ${c.m}배)`:'없음';
 const stmReview=async(tf,k,force)=>{if(!STM_TF[tf]||k.length<400)return;const Q=STC[tf]||(STC[tf]={});if(!force&&Q.at&&Date.now()-Q.at<6*36e5)return;await wait(0);const B=stmBack(k,{atr:stmAtr(k)},tf,fee,{levs:LEVS});Q.at=Date.now();const pv=Q.rev;Q.rev={ev:B.ev,n:B.n,m:B.m,wr:B.wr,p:B.p,ok:B.ok};Q.lv=B.lv;Q.vs=B.vs.slice(0,4).map(x=>({v:x.v,ev:x.ev}));
  const nc=B.cur?{v:B.cur.v,s:B.cur.s,m:B.cur.m,ev:B.cur.ev,fill:B.cur.fill}:null;if(cKey(nc)!==cKey(Q.cur)&&(Q.cur||nc))chg(`${STL[tf]} 급등락 진입: ${Q.cur?STM_NM[Q.cur.v]:'없음'} → ${cName(nc)}${force?', 실시간 모의가 계속 손절 나서 다시 골랐어요':''} (최근 급등락을 더 크게 쳐서 평균 ${nc?sg(nc.ev):'-'}R)`);Q.cur=nc;
  if(pv&&!!pv.ok!==!!B.ok)chg(`${STL[tf]} 급등락 타이밍 복습 ${B.ok?'통과':'통과 취소'} (${B.n}번 평균 ${sg(B.m)}R)`);
  console.log(`  ${hm()} 급등락 타이밍 복습 ${STL[tf]}: 과거 급등락 ${B.ev}번 · 그때그때 고른 방법대로 ${B.n}번 승률 ${Math.round(B.wr*100)}% · 평균 ${sg(B.m)}R${B.ok?' → 통과':''} · 지금 방법: ${cName(nc)}`)};
 const stmLive=async(tf,k)=>{const Q=STC[tf];if(!Q||!STM_TF[tf]||k.length<100)return;const[w,thr,H]=STM_TF[tf],A={atr:stmAtr(k)},L2=k.length-1,U=sym.replace(/USDT$/,'');Q.open=Array.isArray(Q.open)?Q.open:[];let ch=false;
  for(const o of Q.open.slice()){const i=k.findIndex(c=>c.t===o.t);if(i<0){if(Date.now()-o.t>(STM_E+H+2)*TF_MS[tf]){Q.open.splice(Q.open.indexOf(o),1);ch=true}continue}const r=stmOne(k,A,{i,d:o.d,ex:o.ex,org:o.org},o.v,o.s,o.m,H,fee);if(!r)continue;Q.open.splice(Q.open.indexOf(o),1);ch=true;
   if(r.nf){Q.nf=(Q.nf||0)+1;console.log(`  ${hm()} 급등락 타이밍 ${STL[tf]}: ${STM_NM[o.v]} 자리가 ${STM_E}봉 안에 안 와서 안 들어갔어요`);continue}
   const key=(o.pr?'XK':'K')+tf;LV.push({key,tf,d:o.dir>0?'L':'S',t:o.t,e:r.e,s:r.st,g:r.tg,h:H,R:+r.R.toFixed(3),st:Date.now(),v:o.v});console.log(`  ${hm()} 급등락 타이밍 ${STL[tf]} 모의 끝: ${STM_NM[o.v]} ${o.dir>0?'롱':'숏'} ${sg(r.R)}R${o.pr?' (연습)':''}`);
   const T10=LV.filter(x=>/^X?K/.test(x.key)&&x.tf===tf&&x.R!=null).sort((x,y)=>(y.st||y.t)-(x.st||x.t)).slice(0,8);if(T10.length>=8&&T10.reduce((q,x)=>q+x.R,0)/8<-0.3&&Date.now()-(Q.fAt||0)>6*36e5){Q.fAt=Date.now();Q.at=0;Q.redo=1}}
  const ev=stmNow(k,tf);if(ev&&Q.cur&&Q.lastT!==ev.t){Q.lastT=ev.t;ch=true;const c=Q.cur,pr=!(c.ev>0),P=stmPlan(ev,c,A.atr[L2]);Q.open.push({t:ev.t,d:ev.d,ex:ev.ex,org:ev.org,v:c.v,s:c.s,m:c.m,dir:P.dir,pr});
   const Lq=live('K'+tf),ok=!pr&&Q.rev&&Q.rev.ok&&Lq.n>=30&&Lq.m>0&&Lq.p<=0.2,px=k[L2].c,e=P.e!=null?P.e:px;
   const title=`[급등락 타이밍${ok?' ✅실전 검증됨':''}] ${U} ${STL[tf]} ${ev.d>0?'급등':'급락'} ${sg(ev.pct)}%`,lines=[`배운 진입: ${STM_NM[c.v]} → ${P.dir>0?'롱':'숏'}${pr?' (연습)':''}`,P.e!=null?`${P.how} 진입 약 ${f(e)} · ${STM_E}봉 안에 안 오면 취소`:`${P.how} 진입 약 ${f(px)}`,`손절 약 ${f(e-P.dir*P.sl)} (ATR ${c.s}배) · 목표 약 ${f(e+P.dir*P.sl*c.m)} (손절의 ${c.m}배)`,spkL5(P.dir,e,e-P.dir*P.sl,e+P.dir*P.sl*c.m,fee),`복습: 과거 급등락 ${Q.rev?Q.rev.ev:0}번, 그때그때 고른 방법대로 ${Q.rev?Q.rev.n:0}번 평균 ${sg(Q.rev?Q.rev.m:0)}R · 실시간 모의 ${Lq.n}번 ${sg(Lq.m)}R`,ok?'모의 채점으로 검증된 방법이에요. 주문은 직접 하세요.':'검증 전이라 모의로만 들어가요.'];
   console.log(`  ${hm()} >>> ${title}\n      `+lines.join('\n      '));await pushI(!!ok,title,lines.join('\n'),5,['zap'])}
  if(Q.redo){Q.redo=0;await stmReview(tf,k,true)}if(ch){lvTrim();cf.aiLive=LV;saveCf();}};
 globalThis.__stmLive=async(tf,k)=>{try{await stmLive(tf,k)}catch(e){console.log(`  급등락 타이밍 ${tf} 오류: ${e&&e.message||e}`)}};
 globalThis.__stmLine=tf=>{const Q=STC[tf];if(!Q||!Q.cur)return'';const Lq=live('K'+tf);return`배운 진입 타이밍(${STL[tf]}): ${STM_NM[Q.cur.v]} · 복습 ${Q.rev?Q.rev.n:0}번 평균 ${sg(Q.rev?Q.rev.m:0)}R${Q.rev&&Q.rev.ok&&Lq.n>=30&&Lq.m>0&&Lq.p<=0.2?' (실전 검증됨)':' (검증 전)'}`};
 // 복기 (사용자 12-25): Termux 모의(LV)도 6시간마다 반성·깨달은 점을 찾고, 크게 진 자리는 개선 규칙으로 다음 모의부터 '연습(X)'으로 돌려요. 좋아지면 스스로 풀어요. 앱 복기 칸에 같이 보여요.
 const FKN={W:'AI 승률형',T:'지표 조합',P:'차트 모양',Q:'작은 AI 2',C:'연쇄 신호',E:'AI 매매법',N:'뉴스 매매',M:'큰 움직임 신호',R:'예습',K:'급등락 타이밍'},FKT={'1m':'1분봉','5m':'5분봉','15m':'15분봉','30m':'30분봉','1h':'1시간봉','4h':'4시간봉','1d':'1일봉','1w':'주봉'};
 const fkSess=t=>{const h=+new Date(t).toLocaleString('en-US',{hour:'numeric',hour12:false,timeZone:'Asia/Taipei'})%24;return h>=8&&h<16?'아시아장 시간(오전 8시~오후 4시)':h>=16&&h<22?'유럽장 시간(오후 4시~10시)':h>=22||h<4?'미국장 시간(밤 10시~새벽 4시)':'새벽(4시~8시)'};
 const fkSegT=x=>{const k=x.key.replace(/^X/,''),mn=FKN[k[0]]||'작은 AI',tfn=FKT[x.tf]||x.tf,dn=x.d==='L'?'롱':'숏';const o=[['m',`${mn} ${tfn} ${dn}`],['t',`${tfn} ${dn}`],['s',fkSess(x.fillT)]];if(x.ag===0)o.push(['a','작은 AI는 반대·낮은 자리']);if(x.ag===1)o.push(['a','작은 AI도 같은 쪽인 자리']);return o};
 const fkM=x=>{const F=cf.fk;if(!F||!Array.isArray(F.rules)||!x||!x.key||/^X/.test(x.key)||!x.tf||!x.d)return null;const sg=fkSegT({key:x.key,tf:x.tf,d:x.d,fillT:x.t,ag:x.ag});return F.rules.find(r=>r.on&&sg.some(([k,v])=>k===r.k&&v===r.v))||null};
 const FCN={},VTN={};{const _lp=LV.push.bind(LV);LV.push=(...xs)=>{const r0=_lp(...xs.map(x=>{try{const MO=cf.mgOn||{};if(x&&x.R==null&&!x.mir&&!x.mgr&&x.key&&x.tf){const cg=MO[`${x.tf}|${FKN[x.key.replace(/^X/,'')[0]]||'작은 AI'}`];if(cg)x.mgr=cg.rule}}catch(e){}try{/* 손절·목표 저절로 (사용자 12-28 "손절·목표도 저절로"): 다시 채점에서 ✓인 시간봉·방법만 새 거리로. 원래 가격은 s0·g0에 남겨 비교·되돌리기에 써요. 5배에서도 손절 전에 청산될 만큼 넓어지면 안 바꿔요 */const SO=cf.sltpOn||{};if(x&&x.R==null&&!x.mir&&!x.sltp&&x.key&&x.tf&&isFinite(x.e)&&isFinite(x.s)&&isFinite(x.g)){const src=FKN[x.key.replace(/^X/,'')[0]]||'작은 AI',cg=SO[`${x.tf}|${src}|o`];if(cg){const d=x.g>x.e?1:-1,risk=Math.abs(x.e-x.s);if(risk>0&&risk*cg.sm/x.e<=levSafe(5)){const ns=x.e-d*risk*cg.sm,ng=cg.tm==='o'?x.g:x.e+d*risk*cg.tm;x.s0=x.s;x.g0=x.g;x.s=ns;x.g=ng;x.sltp=cg.lbl;let l5o='',l5n='';try{l5o=spkL5(d,x.e,x.s0,x.g0,fee)||'';l5n=spkL5(d,x.e,ns,ng,fee)||''}catch(e2){}globalThis.__sltpAdj={at:Date.now(),e:x.e,rep:[[`손절 ${f(x.s0)}`,`손절 ${f(ns)}`],[`목표 ${f(x.g0)}`,`목표 ${f(ng)}`],[l5o,l5n]],note:`손절·목표는 스스로 고른 거리예요: ${cg.lbl} → 손절 ${f(ns)} · 목표 ${f(ng)} (원래 손절 ${f(x.s0)} · 목표 ${f(x.g0)})${risk*cg.sm/x.e>levSafe(20)?' · 20배면 이 손절 전에 청산돼요':''}`}}}}}catch(e){}try{if(x&&x.fc==null&&x.tf&&x.d){const f0=FCN[x.tf];if(f0&&x.t>=f0.t&&x.t-f0.t<=2*(TF_MS[x.tf]||36e5))x.fc=(f0.up>=0.55||f0.up<=0.45)?(((f0.up>=0.55)===(x.d==='L'))?1:0):2}if(x&&x.vt==null&&x.tf&&x.d){const v0=VTN[x.tf];if(v0&&x.t>=v0.t&&x.t-v0.t<=2*(TF_MS[x.tf]||36e5)){const dd=x.d==='L'?1:-1;x.vt=['ai','rule','fc','tr'].filter(k2=>v0.v[k2]===dd).length;x.vo=['ai','rule','fc','tr'].filter(k2=>v0.v[k2]===-dd).length}}if(x&&cf.fcOn&&x.fc===0&&x.key&&!/^X/.test(x.key)&&!/^R/.test(x.key)&&x.R==null){x.key='X'+x.key;x.fcx=1;globalThis.__fcxAt=Date.now()}}catch(e){}try{if(x&&x.ag==null&&x.tf&&x.d&&x.key&&!/^X?Q?\d/.test(x.key)){const m0=M[x.tf+x.d];if(m0&&isFinite(m0.pNow)&&m0.tNow&&x.t-m0.tNow<=2*(TF_MS[x.tf]||36e5)&&x.t>=m0.tNow)x.ag=m0.pNow>=m0.base?1:0}}catch(e){}try{const r=fkM(x);if(r){x.key='X'+x.key;x.fk=r.id}}catch(e){}return x}));for(const x of xs)try{revAdd(x)}catch(e){}return r0}}
 // 반대 자리: 원래 자리의 묶음(방법·봉·방향)이 반대로 30번↑·평균 플러스·우연 20%↓로 통과하면 그 뒤 같은 신호가 나올 때 반대 방향 자리로 알려요. 다시 마이너스가 되면 스스로 내려요.
 const revSeg=x=>{const k=(x.k0||x.key).replace(/^X/,''),mn=FKN[k[0]]||'작은 AI',tfn=FKT[x.tf]||x.tf;return`${mn} ${tfn} ${(x.d0||x.d)==='L'?'롱':'숏'}`};
 const revAdd=x=>{if(!x||x.R!=null||x.mir||!x.key||/\|x\d+$/.test(x.key)||!isFinite(x.e)||!isFinite(x.s)||!isFinite(x.g)||!(Math.abs(x.g-x.e)>0)||!TN[x.tf])return;const v={key:'V'+x.key.replace(/^X/,''),k0:x.key,d0:x.d,mir:1,tf:x.tf,d:x.d==='L'?'S':'L',t:x.t,e:x.e,s:x.g0??x.g,g:x.s0??x.s,h:x.h,R:null};VLV.push(v);if(VLV.length>30000)VLV.splice(0,VLV.length-28000);
  const sg0=revSeg(x),ok=(cf.revOk||{})[sg0];if(!ok)return;/* 이 자리 손익비로도 맞는지 (12-28): 본전 승률(비용 포함)과 실시간 모의 승률 비교, 기대값이 0 이하면 알리지 않아요 */const rr_r=Math.abs(v.e-v.s),rr_w=Math.abs(v.g-v.e),rr_c=2*fee*v.e,rr_be=(rr_r+rr_c)/(rr_w+rr_r),rr_ex=ok.wr*(rr_w-rr_c)/rr_r-(1-ok.wr)*(rr_r+rr_c)/rr_r,rr_warn=ok.wr<rr_be+0.05;if(!(rr_r>0)||rr_ex<=0){console.log(`  ${hm()} 반대 매매 ${sg0}: 이 자리는 손익비 1:${(rr_w/(rr_r||1)).toFixed(2)}라 본전 승률 ${Math.round(rr_be*100)}% > 모의 승률 ${Math.round(ok.wr*100)}%, 안 알림`);return}const dn=v.d==='L'?'롱':'숏',title=`[반대 매매 ✅${rr_warn?' ⚠ 본전 겨우':''}] ${String(sym).replace(/USDT$/,'')} ${TN[x.tf]} ${dn}: ${sg0} 신호를 반대로`,lines=[`${sg0} 신호가 나왔는데, 이 신호는 반대로 했을 때 오늘부터 ${ok.n}번 평균 ${sg(ok.m)}R · 승률 ${Math.round(ok.wr*100)}%로 통과했어요.`,`반대 ${dn} · 진입 약 ${f(v.e)} · 손절 ${f(v.s)} · 목표 ${f(v.g)}`,`손익비 1:${(rr_w/rr_r).toFixed(2)} · 본전 승률 ${Math.round(rr_be*100)}% (비용 포함) · 모의 승률 ${Math.round(ok.wr*100)}% (${ok.n}번)${rr_warn?' · ⚠ 본전을 겨우 넘어요':''}`,(()=>{try{return spkL5(v.d==="L"?1:-1,v.e,v.s,v.g,fee)}catch(e){return''}})(),'모의 기록에서 스스로 찾은 방법이에요. 판정과는 따로고, 주문은 직접 하세요.'].filter(Boolean);console.log(`  ${hm()} >>> ${title}\n      `+lines.join('\n      '));pushI(true,title,lines.join('\n'),4,['repeat']).catch(()=>{});/* 앱 판정 "지금 할 일"에도 (사용자 12-26 "반대로 해서 플러스된 건 다음 자리에") */try{const sg1=JSON.stringify({v:3,kind:'sig',src:'V',sym,tf:x.tf,d:v.d,e:+(+v.e).toFixed(2),s:+(+v.s).toFixed(2),t:+(+v.g).toFixed(2),at:Date.now(),nm:(sg0+' 신호를 반대로').slice(0,60),n:ok.n,wr:+(ok.wr||0).toFixed(2),m:+(+ok.m).toFixed(3)}).replace(/[\u0080-\uffff]/g,ch=>'\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0'));pub({topic:AI_TOPIC,title:'sig',priority:1,tags:['gear'],message:sg1}).catch(()=>{})}catch(e2){}};
 /* 겹친 자리는 한 번으로 (12-28 점검): 같은 신호가 여러 모델·여러 봉에서 겹쳐 들어가면 사실상 같은 움직임이라 30번이 부풀려져요. 앞 자리가 끝나기 전에 들어간 자리는 한 묶음으로 보고 평균 R 하나로 세요 */function epi(L){const A=L.slice().sort((a,b)=>a.t-b.t),out=[];let cur=null,end=-1;for(const x of A){const e2=x.xt||(x.t+(x.h||AIM_H)*(TF_MS[x.tf]||9e5));if(cur&&x.t<end){cur.push(x.R);end=Math.max(end,e2)}else{cur=[x.R];out.push(cur);end=e2}}return out.map(q=>q.reduce((s,v)=>s+v,0)/q.length)}
 const revStat=()=>{const G={};for(const x of VLV){if(x.R==null)continue;const q=G[revSeg(x)]||(G[revSeg(x)]=[]);q.push(x)}const out={};for(const k in G){const raw=G[k].length,A=epi(G[k]),n=A.length,m=A.reduce((q,v)=>q+v,0)/n;out[k]={n,raw,m:+m.toFixed(3),wr:+(A.filter(v=>v>0).length/n).toFixed(2),p:+stmPval(A).toFixed(3)}}return out};
 const revRun=()=>{const S0=revStat(),O=cf.revOk||(cf.revOk={}),OG={};/* 원래대로 벌고 있는 신호는 뒤집지 않아요 (사용자 12-26 "익절한 걸 반대로 하면 안 되지") */for(const x of LV){if(x.R==null||x.mir||!x.key||/\|x\d+$/.test(x.key)||!TN[x.tf])continue;const g=revSeg(x),q=OG[g]||(OG[g]={n:0,s:0});q.n++;q.s+=x.R}for(const k in S0){const q=S0[k],og=OG[k],ogBad=!og||og.s<0,pass=q.n>=30&&q.m>0&&q.p<=0.2&&ogBad&&bhSet(Object.entries(S0).filter(([kk,qq])=>qq.n>=30&&qq.m>0).map(([kk,qq])=>[kk,qq.p])).has(k);q.og=og?+(og.s/og.n).toFixed(3):null;if(pass&&!O[k]){O[k]={...q,at:Date.now()};chg(`반대 매매 찾음: ${k} 신호를 반대로 (${q.n}번 평균 ${sg(q.m)}R · 승률 ${Math.round(q.wr*100)}%)`);const title=`[반대 매매 ✅ 찾음] ${k} 신호는 반대로 하는 게 나아요`,body=`모의 기록을 뒤집어 본 결과, 오늘부터 ${q.n}번 평균 ${sg(q.m)}R · 승률 ${Math.round(q.wr*100)}% (우연일 확률 ${Math.round(q.p*100)}%).\n앞으로 이 신호가 나오면 반대 방향 자리로 알려요. 다시 마이너스가 되면 스스로 내려요.\n판정과는 따로고, 주문은 직접 하세요.`;console.log(`  ${hm()} >>> ${title}`);pushI(true,title,body,4,['repeat']).catch(()=>{})}else if(O[k]){if(q.n<30||q.p>0.3){delete O[k];chg(`반대 매매 내림: ${k} (겹친 자리를 한 번으로 세니 ${q.n}번${q.raw?` (원래 ${q.raw}번)`:''}, 아직 검증 전)`)}else if(q.n>=30&&q.m<=0){delete O[k];chg(`반대 매매 내림: ${k} (반대로도 ${q.n}번 평균 ${sg(q.m)}R)`)}else if(!ogBad){delete O[k];chg(`반대 매매 내림: ${k} (원래대로가 플러스라서)`)}else O[k]={...O[k],...q}}}return S0};
 /* 예상 차트 + AI 시너지 (사용자 12-28 "넣어"): 같은 쪽 30번↑·나머지 30번↑·같은 쪽 플러스·차이 +0.1R↑·우연 20%↓면 저절로 켜요 → 예상이 반대인 AI 자리는 연습으로만 들어가고 알림 안 함. 켜진 뒤 같은 쪽이 마이너스거나 차이가 0.05R 아래로 떨어지면 저절로 꺼요. 복습·예습은 재료가 같아서 빼요. */
 const fcSynStat=()=>{const a=[],b=[];for(const x of LV){if(x.R==null||x.fc==null||x.sh||!x.key||/^X?R/.test(x.key))continue;(x.fc===1?a:b).push(x.R)}const st=A=>{const n=A.length,m=n?A.reduce((s,v)=>s+v,0)/n:0,v=n>1?A.reduce((s,y)=>s+(y-m)**2,0)/(n-1):0;return{n,m,v}},A=st(a),B=st(b),se=Math.sqrt((A.n?A.v/A.n:0)+(B.n?B.v/B.n:0)),z=se>0?(A.m-B.m)/se:0,p=z>0?0.5*Math.exp(-0.717*z-0.416*z*z):0.5;return{a:A,b:B,d:A.m-B.m,p}};
 const fcSynRun=()=>{const q=fcSynStat();cf.fcSyn={an:q.a.n,am:+q.a.m.toFixed(3),bn:q.b.n,bm:+q.b.m.toFixed(3),p:+q.p.toFixed(3)};const pass=q.a.n>=30&&q.b.n>=30&&q.a.m>0&&q.d>=0.1&&q.p<=0.2;if(pass&&!cf.fcOn){cf.fcOn=Date.now();chg(`예상 차트 시너지 켬: 같은 쪽 ${q.a.n}번 ${sg(q.a.m)}R vs 나머지 ${q.b.n}번 ${sg(q.b.m)}R`);pushI(true,'[예상 차트 + AI ✅ 적용]',`AI가 들어갈 때 "앞으로 예상"도 같은 쪽이면 성적이 더 좋았어요: 같은 쪽 ${q.a.n}번 평균 ${sg(q.a.m)}R, 나머지 ${q.b.n}번 ${sg(q.b.m)}R (우연일 확률 ${Math.round(q.p*100)}%).\n이제 예상이 반대인 AI 자리는 연습으로만 기록하고 알림을 안 보내요. 나빠지면 스스로 꺼요.`,4,['chart_with_upwards_trend']).catch(()=>{})}else if(cf.fcOn&&(q.a.m<=0||q.d<0.05)){cf.fcOn=0;chg(`예상 차트 시너지 끔: 같은 쪽 ${sg(q.a.m)}R, 차이 ${sg(q.d)}R`)}};
 let fkAt=0;const fkRunT=()=>{if(fkAt&&Date.now()-fkAt<6*36e5)return;fkAt=Date.now();const T=LV.filter(x=>x.R!=null&&x.tf&&x.d&&(!/^X/.test(x.key)||x.fk)).map(x=>({R:x.R,exitT:x.st||x.t,fillT:x.t,tf:x.tf,d:x.d,key:x.key,fk:x.fk,ag:x.ag}));const F=fkCore(T,cf.fk,Date.now(),fkSegT,{noFast:true});const old=new Set(((cf.fk&&cf.fk.log)||[]).map(x=>x.t+x.x));for(const x of F.log)if(!old.has(x.t+x.x))chg('복기: '+x.x);cf.fk=F;try{revRun()}catch(e){console.log('  반대 기록 오류: '+(e&&e.message||e))}try{fcSynRun()}catch(e){console.log('  예상 시너지 오류: '+(e&&e.message||e))}
  console.log(`  ${hm()} 복기: 최근 30일 모의 ${F.n}번 · 반성 ${F.ban.length}가지 · 깨달은 점 ${F.kkd.length}가지 · 적용 중인 개선 ${F.rules.filter(r=>r.on).length}가지`)};
 // 앱으로 상태 보내기: 버전·자가 점검·바뀐 점·복습·급등락 타이밍. 켤 때 한 번, 그 뒤 6시간마다. 앱은 Termux가 옛 버전이면 경고해요.
 let stPub=0;const stSend=async()=>{if(stPub&&Date.now()-stPub<6*36e5)return;stPub=Date.now();const lv={};for(const x of LV){if(x.R==null||!/^(R|K|X?T|X?P|X?W)/.test(x.key)||/\|x\d+$/.test(x.key))continue; /* 앱이 쓰는 것만 보내요(알림 한도·크기 때문에): 연습 예습(XR)·배율별(x10 등)은 빼요 */const q=lv[x.key]||(lv[x.key]=[]);q.push(x.R)}const LS={};for(const kk in lv){const A=lv[kk],n=A.length,m=A.reduce((q,v)=>q+v,0)/n;LS[kk]={n,m:+m.toFixed(3),wr:+(A.filter(v=>v>0).length/n).toFixed(2),p:+stmPval(A).toFixed(3)}}
  const st={v:3,kind:'st',sym,build:RRC_BUILD,at:Date.now(),pk:POS_PK,spk:globalThis.__rrcSPK,myPosAt:cf.myPos?cf.myPos.at:0,myPosN:cf.myPos?(cf.myPos.pos||[]).length:0,timeOn:cf.timeOn||{},timeAB:(()=>{const o={};for(const t in(cf.timeAB||{}))if(cf.timeAB[t].R)o[t]={dif:cf.timeAB[t].dif,R:cf.timeAB[t].R};return o})(),mgOn:cf.mgOn||{},mg:(()=>{try{const o={};for(const tf in(cf.mgT||{}))for(const src in(cf.mgT[tf].g||{})){const q=cf.mgT[tf].g[src];if(q.late[0]>=10)o[`${tf}|${src}`]={n:q.n,o:q.o[0],pick:q.pick,late:q.late,p:q.p}}const E2=Object.entries(o).sort((a2,b2)=>(b2[1].late[1]-b2[1].late[3])-(a2[1].late[1]-a2[1].late[3])).slice(0,8);return Object.fromEntries(E2)}catch(e){return{}}})(),sltpOn:cf.sltpOn||{},sltp:(()=>{try{const o={};for(const t in (cf.sltp||{})){const g=cf.sltp[t].g||{};for(const k2 in g){const q=g[k2];if(q.late[0]<10)continue;o[t+'|'+k2]=[q.n,q.o[0],q.o[1],q.pick,q.late[0],q.late[1],q.late[2],q.late[3],q.p,q.wide,q.liq]}}const E=Object.entries(o).sort((a2,b2)=>(b2[1][5]-b2[1][7])-(a2[1][5]-a2[1][7])).slice(0,8);return Object.fromEntries(E)}catch(e){return null}})(),agT:(()=>{try{const o={};for(const t in (cf.agT||{})){const g=cf.agT[t].g||{};o[t]={};for(const k2 of['ai','ai0','ai1','ai2','ai3','aiop','f3'])if(g[k2])o[t][k2]=[g[k2].n,g[k2].m,g[k2].wr,g[k2].p]}return o}catch(e){return null}})(),vts:(()=>{try{const G={};for(const x of LV){if(x.R==null||x.vt==null||x.sh||!x.key||/^X?R/.test(x.key))continue;const b=(G[x.vo?'op':x.vt]=G[x.vo?'op':x.vt]||[]);b.push(x.R)}const o={};for(const b in G){const A2=G[b];o[b]=[A2.length,+(A2.reduce((s,v)=>s+v,0)/A2.length).toFixed(3),+(A2.filter(v=>v>0).length/A2.length).toFixed(2)]}return o}catch(e){return null}})(),fcOn:cf.fcOn||0,fcs:(()=>{try{const G={};for(const x of LV){if(x.R==null||x.fc==null||x.sh||!x.key)continue;const g=/^X?R/.test(x.key)?'rv':'ot',q=(G[g]=G[g]||{});const b=(q[x.fc]=q[x.fc]||[]);b.push(x.R)}const o={};for(const g in G){o[g]={};for(const b in G[g]){const A=G[g][b];o[g][b]=[A.length,+(A.reduce((s,v)=>s+v,0)/A.length).toFixed(3),+(A.filter(v=>v>0).length/A.length).toFixed(2)]}}return o}catch(e){return null}})(),wr:(()=>{try{const o2={};for(const t in (cf.evoW||{})){const E=cf.evoW[t];const hi=(E.best||[]).filter(b=>b.hi);const own=LV.filter(x=>x.wid&&x.tf===t&&x.R!=null&&!/^X/.test(x.key)).map(x=>x.R);o2[t]={cand:E.cand||0,hi:hi.length,top:hi.slice(0,2).map(b=>({nm:evName(b.g).slice(0,60),wr:+(b.te.wr||0).toFixed(2),m:+b.te.m.toFixed(2),n:b.te.n})),n:own.length,m:own.length?+(own.reduce((q,x)=>q+x,0)/own.length).toFixed(3):0,w:own.length?+(own.filter(x=>x>0).length/own.length).toFixed(2):0}}return o2}catch(e){return null}})(),ai2:(()=>{try{const o2={};for(const kk in (cf.ai2||{})){const q=live(kk),q1=live(kk.slice(1));o2[kk]={...cf.ai2[kk],n:q.n,m:+q.m.toFixed(3),ok2:q.ok,n1:q1.n,m1:+q1.m.toFixed(3),win:aiWin(kk)}}return o2}catch(e){return null}})(),rv:(()=>{try{const R0=revStat();return{s:Object.fromEntries(Object.entries(R0).filter(([k,q])=>q.n>=5).sort((a,b)=>b[1].m-a[1].m).slice(0,8)),ok:Object.keys(cf.revOk||{})}}catch(e){return null}})(),ana:cf.anaStat||{},thr:cf.anaThr||{},stm:Object.fromEntries(Object.entries(STC).map(([t,Q])=>[t,{rev:Q.rev||null,cur:Q.cur||null,vs:Q.vs||[],lv:Q.lv?Object.fromEntries(Object.entries(Q.lv).map(([L,q])=>[L,{n:q.n,m:q.m,wr:q.wr,ok:q.ok,v:q.cur&&q.cur.v}])):null}])),live:LS,fk:cf.fk?{at:cf.fk.at,n:cf.fk.n,w1:cf.fk.w1,w0:cf.fk.w0,ban:cf.fk.ban.slice(0,3).map(x=>x.tx),kkd:cf.fk.kkd.slice(0,3).map(x=>x.tx),rules:cf.fk.rules.filter(r=>r.on).map(r=>({v:r.v,from:r.from,n:r.n||0,m:r.m||0,ok:!!r.ok}))}:null,lrn:lrnCheck(),chg:(cf.chg||[]).slice(-10),hl:{upd:HL.upd,err:Object.values(HL.err).sort((x,y)=>y.l-x.l).slice(0,5).map(e=>({m:e.m.slice(0,90),n:e.n,l:e.l}))}};
  const t=JSON.stringify(st).replace(/[\u0080-\uffff]/g,ch=>'\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0')),id=Math.random().toString(36).slice(2,10),P=[];for(let i=0;i<t.length;i+=1500)P.push(t.slice(i,i+1500));if(P.length>20){console.log(`  ${hm()} 앱으로 보낼 상태가 너무 커서(${P.length}조각) 이번엔 건너뛰어요`);return}for(let q=0;q<P.length;q++)await pub({topic:AI_TOPIC,title:'st',priority:1,tags:['gear'],message:JSON.stringify({v:2,id,k:q,n:P.length,x:P[q]})})};
 // AI 매매법 (진화): 하루 한 번(대만 날짜 바뀌면) 15분·1시간·4시간봉마다 진화. 기존 매매법 신호를 출발점으로, 전날 살아남은 것도 씨앗으로. 실시간 채점 최근 10번 −0.2R↓인 매매법은 빼요.
 const EVO=cf.evo=cf.evo||{},evDay=()=>new Date().toLocaleDateString('en-CA',{timeZone:tz}),/* 새 매매법 만들기는 하루 한 번이 아니라 3시간마다 (사용자 12-28 "상시 상관없음"). 매번 다른 씨앗으로 이어서 찾아요 */evSlot=()=>`${new Date().toLocaleDateString('en-CA',{timeZone:tz})}|${Math.floor(+new Intl.DateTimeFormat('en-US',{timeZone:tz,hour:'numeric',hourCycle:'h23'}).format(new Date())/3)}`,evBad=()=>{const g={};for(const x of LV)if(x.eid&&x.R!=null)(g[x.eid]=g[x.eid]||[]).push(x);return Object.entries(g).filter(([id,A])=>{const t=A.sort((a,b)=>(b.st||b.t)-(a.st||a.t)).slice(0,10);return t.length>=10&&t.reduce((s,x)=>s+x.R,0)/10<-0.2}).map(([id])=>id)};
 /* 진화(AI 매매법·AI 승률형)는 하루 한 번 더 긴 과거로 해요: 15분봉 약 10달, 1시간봉 약 3년, 4시간봉 약 5년 반 (사용자 12-26 "많이 매매해서 방법을 찾아"). 실패하면 평소 데이터로 해요. */
 /* 긴 과거는 rrc_cache에 저장해 두고 다음 날엔 새 부분(1쪽)만 받아요: 데이터 1년 약 3GB → 수백 MB (사용자 12-26 "일 년에 몇 MB야?") */
 const LCD='rrc_cache',lcf=t2=>`${LCD}/long_${sym}_${t2}.json`,cachedLong=async(t2,pages)=>{const TF2=TF_MS[t2];let old=[];try{old=JSON.parse(fs.readFileSync(lcf(t2),'utf8')).map(a2=>({t:a2[0],o:a2[1],h:a2[2],l:a2[3],c:a2[4],v:a2[5],tb:a2[6]}))}catch(e){}let kk=null;const last=old.length?old[old.length-1].t:0;if(old.length>=pages*800&&Date.now()-last<900*TF2){try{const nw=await fetchLongWith(fetchFn,sym,t2,1,null,null,hosts);if(nw.length&&nw[0].t<=last+TF2)kk=old.filter(x=>x.t<nw[0].t).concat(nw).slice(-Math.max(pages*1000,old.length)) /* 같은 파일을 큰 시간봉 재료로 짧게 받아 갈 때도 저장은 긴 쪽으로 (12-28 점검: 1시간봉 파일이 9천↔2만5천으로 오가며 매일 다시 받던 문제) */}catch(e){}}if(!kk){kk=await fetchLongWith(fetchFn,sym,t2,pages,null,null,hosts);if(old.length>kk.length&&kk.length&&old[old.length-1].t>=kk[0].t)kk=old.filter(x=>x.t<kk[0].t).concat(kk)}try{fs.mkdirSync(LCD,{recursive:true});fs.writeFileSync(lcf(t2)+'.tmp',JSON.stringify(kk.map(x=>[x.t,x.o,x.h,x.l,x.c,x.v,x.tb])));fs.renameSync(lcf(t2)+'.tmp',lcf(t2))}catch(e){}return kk.slice(-pages*1000)};
 const LPG={'15m':30,'1h':25,'4h':12},LKC={};const longKA=async(tf,k0,A0,pat0)=>{const c=LKC[tf];if(c&&c.slot===evSlot()&&c.k)return c;if(c&&c.slot===evSlot())return{k:k0,A:A0,pat:pat0};try{const TF=TF_MS[tf],raw=await cachedLong(tf,LPG[tf]),kL=raw.filter(x=>x.t+TF<=Date.now());if(kL.length<k0.length*1.2)throw new Error('짧음');if(FU.v)kL.fund=FU.v;const ht=HTF[tf];let htf=null;if(ht){try{htf={tf:ht,k:await cachedLong(ht,Math.min(12,Math.ceil(LPG[tf]*TF/TF_MS[ht])+1))}}catch(e){}}await wait(0);const AL=analyze(kL,htf,tf),rl={};for(const st in SR){if(SR[st].tf!==tf)continue;try{rl[st]=srRun(st,kL,fee,0.0001,[]).trades}catch(e){}}LKC[tf]={slot:evSlot(),k:kL,A:AL,pat:aimPat(kL),rules:rl};console.log(`  ${hm()} 진화용 긴 과거 ${TN[tf]} ${kL.length}개 (${Math.round(kL.length*TF/864e5)}일)`);return LKC[tf]}catch(e){LKC[tf]={slot:evSlot()};return{k:k0,A:A0,pat:pat0}}},longDone=tf=>{if(LKC[tf]&&LKC[tf].k)LKC[tf]={slot:LKC[tf].slot}};
 return{async tick(force){if(!force&&Date.now()-at<15*60000)return;at=Date.now();const U=sym.replace(/USDT$/,'');let nT=0;try{if(globalThis.__rrcFP&&cf.pairSent!==globalThis.__rrcFP){cf.pairSent=globalThis.__rrcFP;saveCf();console.log(`  ${hm()} 앱 연결 코드: ${globalThis.__rrcFP} (앱 더보기 → AI 학습 맨 위 칸에 한 번 넣어 주세요)`);await pushI(true,`[연결 코드] ${globalThis.__rrcFP}`,`손익비 계산기 앱의 더보기 → AI 학습 맨 위 "Termux 연결" 칸에 이 코드를 한 번만 넣어 주세요.\n앱이 이 휴대폰 Termux가 보낸 신호만 믿게 돼요. 남이 보낸 가짜 신호는 버려요.`,4,['key'])}}catch(e){}await posPoll();
  if(!FU.v||Date.now()-FU.at>36e5){try{FU.v=await fetchFunding(fetchFn,sym,Date.now()-4000*864e5,fhosts);FU.at=Date.now()}catch(e){}}
  for(const[tf,stn,pg]of TFS){try{const TF=TF_MS[tf],raw=await get(tf,pg),now=Date.now(),Kc=raw.filter(x=>x.t+TF<=now);if(Kc.length<600)continue;let htf=null;const ht=HTF[tf];
    if(ht){try{htf={tf:ht,k:await get(ht,Math.min(10,Math.ceil(pg*TF/TF_MS[ht])+1))}}catch(e){}}const k=Kc.slice();if(FU.v)k.fund=FU.v;const A=analyze(k,htf,tf),AT=(cf.timeOn||{})[tf]?aimTimeA(k,A):A,ids=Object.keys(AT.F).sort(),pat=aimPat(k),i=k.length-1;/* 앞으로 예상(부채꼴)과 AI 시너지 시험 (사용자 12-28 "그렇게 시험해 줘"): 지금 예상 방향을 적어 두고, 모의 진입 때 같은 쪽인지 기록해요 */try{if(FC_H[tf]){const r=fcPath(k,A,anaFeat(k,A),i,FC_H[tf],150);if(r)FCN[tf]={up:r.up,t:k[i].t}}}catch(e){}try{const o=agPrep(k,AT,tf,fee,M[tf+'L'],M[tf+'S']);o.noFc=true;const v=agVote(k,AT,pat,i,o);const fu=FCN[tf]&&FCN[tf].t===k[i].t?FCN[tf].up:0.5;v.fc=fu>=0.55?1:fu<=0.45?-1:0;VTN[tf]={t:k[i].t,v};}catch(e){console.log(`  의견 일치 ${tf} 오류: ${e&&e.message||e}`)}score(tf,k);{let kE=k.length-1;while(kE>0&&k[kE].t+TF>Date.now())kE--;posEval(tf,k,kE)}if(STM_TF[tf]&&!a['no-ana']){try{await stmReview(tf,k);if(tf==='15m'||tf==='1h')await globalThis.__stmLive(tf,k)}catch(e){console.log(`  급등락 타이밍 ${tf} 오류: ${e&&e.message||e}`)}}
    try{/* 시간대 재료 시험 (사용자 12-28 "2번"): 하루 한 번, 같은 캔들로 시간대를 넣은 작은 AI와 안 넣은 작은 AI를 둘 다 배우고, 배울 때 안 쓴 뒤쪽 30%에서 넣은 쪽이 확실히 나을 때만 켜요. 나빠지면 꺼요 */const TB=cf.timeAB||(cf.timeAB={}),TO=cf.timeOn||(cf.timeOn={});if(!a['no-timef']&&['5m','15m','1h','4h'].includes(tf)&&(!TB[tf]||TB[tf].day!==evDay())){const A0=A,A1=aimTimeA(k,A),i0=Object.keys(A0.F).sort(),i1=Object.keys(A1.F).sort(),R={};for(const d of['L','S']){await wait(0);const b0=await aimTrain(k,A0,i0,pat,d,fee,()=>wait(0)),b1=await aimTrain(k,A1,i1,pat,d,fee,()=>wait(0));if(b0&&b1)R[d]={o:[+b0.test.m.toFixed(3),+b0.test.p.toFixed(3),b0.ok?1:0],t:[+b1.test.m.toFixed(3),+b1.test.p.toFixed(3),b1.ok?1:0]}}const ds=Object.values(R);if(ds.length){const dif=ds.reduce((s,q)=>s+(q.t[0]-q.o[0]),0)/ds.length,okT=ds.reduce((s,q)=>s+q.t[2],0),okO=ds.reduce((s,q)=>s+q.o[2],0),on=!!TO[tf],want=on?dif>=0.02&&okT>=okO:dif>=0.05&&okT>=okO&&ds.some(q=>q.t[1]<=0.2);TB[tf]={day:evDay(),at:Date.now(),dif:+dif.toFixed(3),R};if(want!==on){if(want)TO[tf]=1;else delete TO[tf];chg(`시간대 재료 ${want?'켬':'끔'}: 작은 AI ${TN[tf]} (뒤쪽 시험에서 넣은 쪽이 평균 ${sg(dif)}R ${dif>=0?'나음':'나쁨'})`)}console.log(`  ${hm()} 시간대 재료 시험 ${TN[tf]}: 넣은 쪽이 상위 자리 평균 ${sg(dif)}R ${dif>=0?'더 좋음':'더 나쁨'} → ${want?'켜짐':'꺼짐'}`)}else TB[tf]={day:evDay(),at:Date.now(),R}}}catch(e){console.log(`  시간대 재료 시험 ${tf} 오류: ${e&&e.message||e}`)}
    for(const d of['L','S']){if(tf==='1d'&&d==='S')continue;const key=tf+d;let m=M[key];if(!m||m.ver!==AIM_VER||Date.now()-m.at>Math.max(TF,36e5)||m.f.join()!==ids.join()){const nm=await aimTrain(k,AT,ids,pat,d,fee,()=>wait(0));if(nm){const pv=m;m=M[key]=nm;nT++;if(pv&&pv.ver===AIM_VER&&!!pv.ok!==!!nm.ok)chg(`작은 AI ${TN[tf]} ${d==='L'?'롱':'숏'} ${nm.ok?'시험 통과로 다시 켜짐':'시험 탈락으로 꺼짐'}`);const PA=cf.aiPubAt||(cf.aiPubAt={});if(Date.now()-(PA[key]||0)>=6*36e5||(pv&&!!pv.ok!==!!nm.ok)){PA[key]=Date.now();
      for(const msg of aimPack({ver:AIM_VER,sym,tf,d,at:nm.at,f:ids.join(','),kind:nm.kind,w:nm.w,nn:nm.nn,thr:+nm.thr.toFixed(5),thr5:+nm.thr5.toFixed(5),base:+nm.base.toFixed(5),test:{n:nm.test.n,m:+nm.test.m.toFixed(4),all:+nm.test.all.toFixed(4),wr:+nm.test.wr.toFixed(4),p:+nm.test.p.toFixed(4),N:nm.test.N,lr:nm.test.lr,nn:nm.test.nn},ok:nm.ok,bars:nm.bars}))await pub({topic:AI_TOPIC,title:'ai',priority:1,tags:['ai'],message:msg})}}}
     if(!m)continue;const row=aimRow(AT,i,pat,m.f),p=aimPred(m,row),ak=key+'|'+k[i].t,LS=live(key);m.pNow=p;m.tNow=k[i].t;if(!m.ok||(!LS.ok&&p>=m.thr&&p<m.thr5)){/* 시험 통과 전 모델, 통과했어도 상위 5%까지는 아닌 자리도 연습(X)으로 모의 진입 (사용자 12-25 "너무 쉬게 하지 말고", 12-26 "AI 매매도 쉬지 말고 자리 나오면 들어가"). 알림·검증엔 안 섞어요 */const xk='X'+key;if(p>=m.thr&&!sent.has('X'+ak)&&!(last[xk]&&k[i].t-last[xk]<4*TF)){const a2=A.atr[i];if(a2>0){sent.add('X'+ak);last[xk]=k[i].t;const sd=d==='L'?1:-1,e=k[i].c,WX=costWiden(sd,e,e-sd*a2,e+sd*AIM_TR*a2,fee);LV.push({key:xk,tf,d,t:k[i].t,e,s:WX.s,g:WX.t,R:null});console.log(`  ${hm()} 작은 AI ${TN[tf]} ${d==='L'?'롱':'숏'}: ${m.ok?'자리':'시험 통과 전이지만 자리'}라 연습으로 모의 진입 (확률 ${Math.round(p*100)}%)`)}}continue}if(!m.ok||!(p>=(LS.ok?m.thr:m.thr5))||sent.has(ak)||(last[key]&&k[i].t-last[key]<4*TF))continue;if(LS.pause){{const a2p=A.atr[i];if(a2p>0){sent.add(ak);last[key]=k[i].t;const sdp=d==='L'?1:-1,ep=k[i].c,WP=costWiden(sdp,ep,ep-sdp*a2p,ep+sdp*AIM_TR*a2p,fee);LV.push({key,tf,d,t:k[i].t,e:ep,s:WP.s,g:WP.t,R:null,sh:1})}}if(!pausedLog.has(key+LS.pause)){pausedLog.add(key+LS.pause);console.log(`  ${hm()} 작은 AI ${TN[tf]} ${d==='L'?'롱':'숏'}: 최근 10번 평균 ${sg(LS.m10)}R라 알림은 ${new Date(LS.pause).toLocaleString('ko-KR',{timeZone:tz,month:'numeric',day:'numeric',hour:'numeric'})}까지 쉬어요. 모의 채점은 계속해요 (자동 자기개선)`)}continue}sent.add(ak);last[key]=k[i].t;
     const a2=A.atr[i];if(!(a2>0))continue;const sd=d==='L'?1:-1,e=k[i].c,title=`[AI${LS.ok?' ✅실전 검증됨':''}] ${U} ${TN[tf]} ${d==='L'?'롱':'숏'} 확률 ${Math.round(p*100)}%`;const WA=costWiden(sd,e,e-sd*a2,e+sd*AIM_TR*a2,fee);LV.push({key,tf,d,t:k[i].t,e,s:WA.s,g:WA.t,R:null});
     const lines=[`목표가 손절보다 먼저 닿을 확률 ${Math.round(p*100)}% (보통 ${Math.round(m.base*100)}%, ${m.kind==='nn'?'신경망':'단순 모델'})`,(()=>{try{const W=aimWhy(m,row,aimNames(m.f));return W.length?'이유: '+W.slice(0,4).map(([x,c])=>`${x} ${c>0?'+':'−'}${Math.abs(Math.round(c*100))}%p`).join(', '):''}catch(e){return''}})(),`진입 약 ${f(e)} · 손절 ${f(WA.s)} · 목표 ${f(WA.t)}${WA.w?' (비용 때문에 손절 넓힘)':''}`,spkL5(sd,e,WA.s,WA.t,fee),`배울 때 안 쓴 최근 기간: 확률 상위 ${m.test.n}번 평균 ${sg(m.test.m)}R (전체 ${sg(m.test.all)}R)`,LS.n?`실시간 알림 채점 ${LS.n}번 평균 ${sg(LS.m)}R${LS.ok?' · 실전 검증 통과':' · 20번 넘고 플러스면 실전 검증됨'}`:'실시간 알림 채점은 이번이 처음이에요',tf==='1d'?'현물 롱으로 보세요.':'',`계산기 속 작은 AI예요. 판정과는 따로고, 주문은 직접 하세요.`].filter(Boolean);
     console.log(`  ${hm()} >>> ${title}\n      `+lines.join('\n      '));cf.aiSent=[...sent].slice(-300);lvTrim();cf.aiLive=LV;saveCf();await pushI(!!LS.ok&&aiWin(key)!=='Q',title,lines.join('\n'),LS.ok?4:3,['robot'])}
    // 작은 AI 2: 작은 AI 재료 + 같은 봉 매매법 칸 신호. 지금 작은 AI는 그대로 두고 옆에서 같이 돌려요 (사용자 12-25). 앱으로 모델은 안 보내요(앱 작은 AI와 안 섞이게).
    try{/* 의견 일치 과거 시험: 하루 한 번, 작은 AI가 배울 때 안 쓴 구간만 */const AG=cf.agT||(cf.agT={});if(['15m','1h','4h'].includes(tf)&&!a['no-ag']&&(!AG[tf]||AG[tf].day!==evDay())&&M[tf+'L']&&M[tf+'L'].test&&M[tf+'L'].test.from){const fr=Math.max(M[tf+'L'].test.from,(M[tf+'S']&&M[tf+'S'].test&&M[tf+'S'].test.from)||0);const g=await agTest(k,AT,pat,tf,fee,M[tf+'L'],M[tf+'S'],fr,tf==='15m'?1:1,()=>wait(0));AG[tf]={day:evDay(),at:Date.now(),from:fr,g};const q=x=>g[x]?`${g[x].n}번 승률 ${Math.round(g[x].wr*100)}% ${sg(g[x].m)}R`:'0번';console.log(`  ${hm()} 의견 일치 시험 ${TN[tf]}: AI 신호 전체 ${q('ai')} · 다른 방법 0개 같은 쪽 ${q('ai0')} · 1개 ${q('ai1')} · 2개 ${q('ai2')} · 3개 ${q('ai3')} · 반대 있음 ${q('aiop')} · 4가지 중 3개↑ 일치 ${q('f3')}`)}}catch(e){console.log(`  의견 일치 시험 ${tf} 오류: ${e&&e.message||e}`)}
    try{/* 손절·목표 거리 다시 채점: 하루 한 번, 이 시간봉의 끝난 모의 자리(원래·반대 방향) */const SP=cf.sltp||(cf.sltp={});if(!a['no-sltp']&&(!SP[tf]||SP[tf].day!==evDay())){const T=LV.filter(x=>x.tf===tf&&x.R!=null&&!x.mir&&x.key&&isFinite(x.e)&&isFinite(x.s)&&isFinite(x.g)).map(x=>({t:x.t,e:x.e,s:x.s0??x.s,g:x.g0??x.g,h:x.h,d:x.d,src:(FKN[x.key.replace(/^X/,'')[0]]||'작은 AI')}));if(T.length>=10){const g=sltpTest(k,T,fee);SP[tf]={day:evDay(),at:Date.now(),g};try{const SO=cf.sltpOn||(cf.sltpOn={}),good=q=>q.late[0]>=15&&q.late[1]>0&&q.late[1]-q.late[3]>=0.1&&q.p<=0.2,lb2=kk=>{const[sm,tm]=kk.split('|');return`손절 ${sm}배·${tm==='o'?'원래 목표':'목표 '+tm+'R'}`};for(const gg in g){if(!/\|o$/.test(gg))continue;const q=g[gg],key=`${tf}|${gg}`,[sm0,tm0]=q.pick.split('|');const ok=good(q)&&q.pick!=='1|o'&&tm0!=='h';const old=SO[key];if(ok){const cg={sm:+sm0,tm:tm0==='o'?'o':+tm0,lbl:lb2(q.pick),at:Date.now(),late:q.late[1],orig:q.late[3]};if(!old||old.lbl!==cg.lbl){SO[key]=cg;chg(`손절·목표 바꿈: ${TN[tf]} ${gg.replace('|o','')} → ${cg.lbl} (뒤쪽 ${q.late[0]}번 ${sg(q.late[1])}R, 원래 거리 ${sg(q.late[3])}R)`)}}else if(old){delete SO[key];chg(`손절·목표 원래대로: ${TN[tf]} ${gg.replace('|o','')} (원래 거리로 다시 채점해 보니 더 이상 확실히 낫지 않아서)`)}}}catch(e2){}const lbl=kk=>{const[sm,tm]=kk.split('|');return`손절 ${sm}배·${tm==='o'?'원래 목표':tm==='h'?'절반 익절 후 본전':'목표 '+tm+'R'}`};for(const gg in g){const q=g[gg];if(q.late[0]>=10)console.log(`  ${hm()} 손절·목표 다시 채점 ${TN[tf]} ${gg.replace('|o',' 원래').replace('|r',' 반대')} ${q.n}번: 지금 ${sg(q.o[0])}R(승률 ${Math.round(q.o[1]*100)}%) → 앞쪽으로 고른 "${lbl(q.pick)}" 뒤쪽 ${q.late[0]}번 ${sg(q.late[1])}R(승률 ${Math.round(q.late[2]*100)}%, 지금은 ${sg(q.late[3])}R)`)}}else SP[tf]={day:evDay(),at:Date.now(),g:{}}}}catch(e){console.log(`  손절·목표 다시 채점 ${tf} 오류: ${e&&e.message||e}`)}
    try{/* 들어간 뒤 대응 다시 채점 (사용자 12-28 "대응도 학습시켜"): 하루 한 번, 끝난 모의 자리를 봉마다 다시 보며 본전·따라 올리기·목표 줄이기·정리를 시험. 앞쪽 반으로 고르고 뒤쪽 반으로 확인, 겹친 자리는 한 묶음 */const MG=cf.mgT||(cf.mgT={});if(!a['no-mg']&&(!MG[tf]||MG[tf].day!==evDay())){const T=LV.filter(x=>x.tf===tf&&x.R!=null&&!x.mir&&x.key&&isFinite(x.e)&&isFinite(x.s)&&isFinite(x.g)).map(x=>({t:x.t,e:x.e,s:x.s,g:x.g,h:x.h,d:x.d,src:(FKN[x.key.replace(/^X/,'')[0]]||'작은 AI')}));await wait(0);const g=T.length>=10?mgTest(k,T,fee):{};MG[tf]={day:evDay(),at:Date.now(),g};const MO=cf.mgOn||(cf.mgOn={}),good=q=>q.late[0]>=15&&q.late[1]>0&&q.late[1]-q.late[3]>=0.1&&q.p<=0.2;for(const src in g){const q=g[src],key=`${tf}|${src}`,ok=good(q)&&q.pick!=='none',old=MO[key];if(ok){if(!old||old.rule!==q.pick){MO[key]={rule:q.pick,lbl:mgLbl(q.pick),at:Date.now(),late:q.late[1],orig:q.late[3],n:q.late[0]};chg(`들어간 뒤 대응 켬: ${TN[tf]} ${src} → ${mgLbl(q.pick)} (뒤쪽 ${q.late[0]}번 ${sg(q.late[1])}R, 그대로 두면 ${sg(q.late[3])}R)`)}}else if(old){delete MO[key];chg(`들어간 뒤 대응 끔: ${TN[tf]} ${src} (그대로 두는 것보다 더 이상 확실히 낫지 않아서)`)}if(q.late[0]>=10)console.log(`  ${hm()} 들어간 뒤 대응 ${TN[tf]} ${src} ${q.n}묶음(${q.raw}번): 그대로 ${sg(q.o[0])}R → "${mgLbl(q.pick)}" 뒤쪽 ${q.late[0]}번 ${sg(q.late[1])}R (그대로 ${sg(q.late[3])}R, 우연 ${Math.round(q.p*100)}%)`)}}}catch(e){console.log(`  들어간 뒤 대응 ${tf} 오류: ${e&&e.message||e}`)}
    if(!a['no-ai2']){try{const SF=srFeat(k,tf,fee);if(SF){const A2={...A,F:{...A.F,...SF}},ids2=Object.keys(A2.F).sort();for(const d of['L','S']){if(tf==='1d'&&d==='S')continue;const key='Q'+tf+d,dn=d==='L'?'롱':'숏';let m=M[key];
     if(!m||m.ver!==AIM_VER||Date.now()-m.at>Math.max(TF,36e5)||m.f.join()!==ids2.join()){const nm=await aimTrain(k,A2,ids2,pat,d,fee,()=>wait(0));if(nm){const pv=m;m=M[key]=nm;nT++;if(pv&&pv.ver===AIM_VER&&!!pv.ok!==!!nm.ok)chg(`작은 AI 2 ${TN[tf]} ${dn} ${nm.ok?'시험 통과로 켜짐':'시험 탈락으로 꺼짐'}`);const Q2=cf.ai2||(cf.ai2={});Q2[key]={ok:!!nm.ok,at:nm.at,test:{n:nm.test.n,m:+nm.test.m.toFixed(3)},mf:ids2.filter(x=>/^m_/.test(x)).length}}}
     if(!m)continue;const row=aimRow(A2,i,pat,m.f),p=aimPred(m,row),ak=key+'|'+k[i].t,LS=live(key),a2=A.atr[i];if(!(a2>0))continue;const sd=d==='L'?1:-1,e=k[i].c;
     if(!m.ok||aiWin(key)==='M'||(!LS.ok&&p>=m.thr&&p<m.thr5)){const xk='X'+key;if(p>=m.thr&&!sent.has('X'+ak)&&!(last[xk]&&k[i].t-last[xk]<4*TF)){sent.add('X'+ak);last[xk]=k[i].t;const WX=costWiden(sd,e,e-sd*a2,e+sd*AIM_TR*a2,fee);LV.push({key:xk,tf,d,t:k[i].t,e,s:WX.s,g:WX.t,R:null});console.log(`  ${hm()} 작은 AI 2 ${TN[tf]} ${dn}: ${m.ok?'지금 작은 AI가 더 나아서':'시험 통과 전이라'} 연습으로 모의 진입 (확률 ${Math.round(p*100)}%)`)}continue}
     if(!(p>=(LS.ok?m.thr:m.thr5))||sent.has(ak)||(last[key]&&k[i].t-last[key]<4*TF))continue;sent.add(ak);last[key]=k[i].t;const WA=costWiden(sd,e,e-sd*a2,e+sd*AIM_TR*a2,fee);if(LS.pause){LV.push({key,tf,d,t:k[i].t,e,s:WA.s,g:WA.t,R:null,sh:1});continue}LV.push({key,tf,d,t:k[i].t,e,s:WA.s,g:WA.t,R:null});
     const title=`[AI 2${LS.ok?' ✅실전 검증됨':''}] ${U} ${TN[tf]} ${dn} 확률 ${Math.round(p*100)}%`,lines=[`목표가 손절보다 먼저 닿을 확률 ${Math.round(p*100)}% (보통 ${Math.round(m.base*100)}%) · 작은 AI에 매매법 신호까지 넣은 모델`,(()=>{try{const W=aimWhy(m,row,aimNames(m.f));return W.length?'이유: '+W.slice(0,4).map(([x,c])=>`${x} ${c>0?'+':'−'}${Math.abs(Math.round(c*100))}%p`).join(', '):''}catch(e){return''}})(),`진입 약 ${f(e)} · 손절 ${f(WA.s)} · 목표 ${f(WA.t)}${WA.w?' (비용 때문에 손절 넓힘)':''}`,spkL5(sd,e,WA.s,WA.t,fee),`배울 때 안 쓴 최근 기간: 확률 상위 ${m.test.n}번 평균 ${sg(m.test.m)}R`,LS.n?`실시간 채점 ${LS.n}번 평균 ${sg(LS.m)}R${LS.ok?' · 실전 검증 통과':''}`:'실시간 채점은 이번이 처음이에요',tf==='1d'?'현물 롱으로 보세요.':'','판정과는 따로고, 주문은 직접 하세요.'].filter(Boolean);
     console.log(`  ${hm()} >>> ${title}\n      `+lines.join('\n      '));await pushI(!!LS.ok,title,lines.join('\n'),LS.ok?4:3,['robot'])}}}catch(e){console.log(`  작은 AI 2 ${tf} 오류: ${e&&e.message||e}`)}}
    // 지표 조합·차트 모양 모의도 Termux가 해요 (사용자 12-25 "앱도 닫아도 알아서"): 앱과 같은 규칙. 시험 30번↑·평균 +0.1R↑면 성적에(T·P), 그보다 약하면 연습(XT·XP). 같은 봉·방향이 열려 있으면 다시 안 들어가요.
    if(!a['no-tp']){try{const k3=k.length>3000?k.slice(-3000):k;if(k.fund&&k3!==k)k3.fund=k.fund;const A3=k3===k?A:analyze(k3,htf,tf),i3=k3.length-1,a3=A3.atr[i3],t3=k3[i3].t;
     const tpIn=(src,d,strong,nm,n,ev,wr)=>{const key=(strong?'':'X')+src+tf+d,ak=key+'|'+t3;if(sent.has(ak)||LV.some(x=>x.R==null&&x.tf===tf&&x.d===d&&new RegExp('^X?'+src+'\\d').test(x.key)))return;sent.add(ak);const sd=d==='L'?1:-1,e=k3[i3].c,W=costWiden(sd,e,e-sd*a3,e+sd*AIM_TR*a3,fee);LV.push({key,tf,d,t:t3,e,s:W.s,g:W.t,R:null});const LS=live(key),dn=d==='L'?'롱':'숏',sn=src==='T'?'지표 조합':'차트 모양';
      console.log(`  ${hm()} ${sn} ${TN[tf]} ${dn}: ${nm} (과거 ${n}번 승률 ${Math.round(wr*100)}% 평균 ${sg(ev)}R) → ${strong?'모의 진입':'약해서 연습으로'}`);
      if(strong&&LS.ok&&!LS.pause){const title=`[${sn} ✅실전 검증됨] ${String(sym).replace(/USDT$/,'')} ${TN[tf]} ${dn}`,lines=[`${nm} · 과거 ${n}번 평균 ${sg(ev)}R`,`진입 약 ${f(e)} · 손절 ${f(W.s)} · 목표 ${f(W.t)}`,spkL5(sd,e,W.s,W.t,fee),`실시간 채점 ${LS.n}번 평균 ${sg(LS.m)}R`,'판정과는 따로고, 주문은 직접 하세요.'].filter(Boolean);pushI(true,title,lines.join('\n'),4,['chart']).catch(()=>{})}};
     if(a3>0){const rg=A3.reg[i3]||undefined;for(const d of['L','S']){if(tf==='1d'&&d==='S')continue;let p=null;try{p=pickSide(search(k3,A3,fee,d,{regime:rg}),A3,i3)}catch(e){}const b=p&&p.state==='good'&&p.best&&p.best.te&&p.best.te.n>=5&&p.best.te.ev>0?p.best:null;if(b)tpIn('T',d,b.te.n>=30&&b.te.ev>=0.1,'지금 맞는 지표 조합',b.te.n,b.te.ev,b.te.wr);await wait(0)}
      try{const cs=cpStats(k3,fee,48);if(cs.atr>0)for(const h of cs.now){if(h.i!==i3)continue;const d=h.d===1?'L':'S';if(tf==='1d'&&d==='S')continue;const tr=cs.m200!=null&&(h.d===1?k3[i3].c>cs.m200:k3[i3].c<cs.m200),g1=cs.S[h.p+'|'+h.d+'|t'],g0=cs.S[h.p+'|'+h.d],g=tr&&g1&&g1.n>=5&&g1.R/g1.n>0?g1:g0;if(!g||g.n<5||!(g.R/g.n>0))continue;tpIn('P',d,g.n>=30&&g.R/g.n>=0.1,CP[h.p].ds[h.d===1?0:1]+(g===g1?' (추세 같음)':''),g.n,g.R/g.n,g.ok/g.n)}}catch(e){console.log(`  차트 모양 ${tf} 오류: ${e&&e.message||e}`)}}
    }catch(e){console.log(`  지표 조합 ${tf} 오류: ${e&&e.message||e}`)}}
    // AI 매매법 (진화 방식)
    if(['15m','1h','4h'].includes(tf)&&!a['no-evo']){try{const rules={};for(const st in SR){if(SR[st].tf!==tf)continue;try{rules[st]=srRun(st,k,fee,0.0001,[]).trades}catch(e){}}
     let E=EVO[tf];if(!E||E.slot!==evSlot()||E.ver!==EV_VER){await wait(0);const LK=await longKA(tf,k,A,pat),MX=mktExtra(sym,LK.k,tf),LVm={};for(const x of LV){if(!x.eid||x.R==null)continue;const q=LVm[x.eid]||(LVm[x.eid]={n:0,s:0});q.n++;q.s+=x.R}for(const id in LVm)LVm[id].m=LVm[id].s/LVm[id].n;if(MX.extra&&!cf.mktOn){cf.mktOn=Date.now();console.log(`  ${hm()} 시장 데이터가 ${MX.days}일 쌓여서 AI 매매법 재료에 넣었어요 (${Object.keys(MX.extra).length}가지: 미결제약정·롱숏 비율·청산·호가 등).`)}else if(!MX.extra&&tf==='15m')console.log(`  ${hm()} 시장 데이터 ${MX.days}/${MKT_DAYS}일 (다 모이면 AI 매매법 재료로 저절로 넣어요)`);const r=await evRun(LK.k,LK.A,LK.pat,fee,{tf,rules:LK.rules||rules,seeds:(E&&E.seeds||[]).concat((()=>{try{const bd=new Set(evBad());return((E&&E.best)||[]).filter(b=>bd.has(b.id)&&b.g&&Array.isArray(b.g.c)).map(b=>({c:b.g.c.slice(),d:-(b.g.d>0?1:-1),sl:b.g.sl,tp:b.g.tp,h:b.g.h}))}catch(e){return[]}})()),bad:evBad(),extra:MX.extra||undefined,live:LVm,seed:evSlot()},()=>wait(0));if(r){E=EVO[tf]={tot:((E&&E.tot)||0)+r.cand,slot:evSlot(),day:evDay(),ver:EV_VER,at:Date.now(),cand:r.cand,best:r.best.map(b=>({id:b.id,g:b.g,tr:b.tr,va:b.va,te:b.te,p:b.p,ok:b.ok,explore:b.explore,strong:b.strong,base:b.base})),seeds:r.seeds,think:r.think||[],mkt:r.mkt||0};const okN=r.best.filter(b=>b.ok).length;if(r.think&&r.think.length)console.log(`  ${hm()} AI 생각 (${TN[tf]}):`+r.think.map(t=>'\n      · '+t).join(''));console.log(`  ${hm()} AI 매매법 ${TN[tf]}: ${r.cand}개 시험, 통과 ${okN}개`+r.best.filter(b=>b.ok).map(b=>`\n      · ${evName(b.g)} (${evRule(b.g)}) 안 쓴 기간 ${b.te.n}번 ${sg(b.te.m)}R`).join(''));saveCf();}}
     if(E){const RM=Object.assign(E.best.some(b=>(b.ok||b.explore)&&b.g.c.some(x=>x.replace(/^!/,'').startsWith('s:')))?evRuleM(k,rules):{},E.best.some(b=>b.g.c.some(x=>x.replace(/^!/,'').startsWith('m:')))?(mktExtra(sym,k,tf).extra||{}):{}),L2=k.length-1,bad=new Set(evBad());
      for(const b of E.best){if(!(b.ok||b.explore)||!evNow(k,A,pat,b.g,RM))continue;if(LV.some(x=>x.eid===b.id&&x.R==null))continue;const isBad=bad.has(b.id); /* 사용자 12-25 "모의매매는 쉬지 마": 최근 성적이 나쁜 매매법도 연습(X)으로 계속 채점해요. 좋아지면 저절로 다시 써요 */ /* 같은 매매법이 봉마다 겹쳐 들어가면 한 번의 움직임을 수십 번 세요 (12-25 점검: 15분봉 숏 46번 모두 손절). 열린 모의가 끝나야 다시 들어가요 */const d=b.g.d>0?'L':'S',ek='E'+tf+d,ak=`${ek}|${b.id}|${k[L2].t}`;if(sent.has(ak))continue;const a2=A.atr[L2];if(!(a2>0))continue;sent.add(ak);
       const sd=b.g.d,e=k[L2].c,sl=b.g.sl*a2,ES=live(ek),own=LV.filter(x=>x.eid===b.id&&x.R!=null);const WE=costWiden(sd,e,e-sd*sl,e+sd*b.g.tp*sl,fee);LV.push({key:(isBad?'X':'')+ek,eid:b.id,tf,d,t:k[L2].t,e,s:WE.s,g:WE.t,h:b.g.h,R:null});if(!b.ok||isBad){console.log(`  ${hm()} AI 매매법 탐색 모의 ${TN[tf]} ${evName(b.g)} (알림 없이 채점만)`);cf.aiSent=[...sent].slice(-300);saveCf();continue}
       const oR=own.map(x=>x.R),oM=oR.length?oR.reduce((q,x)=>q+x,0)/oR.length:0,liveOk=oR.length>=30&&oM>0&&evP(oR)<=0.2&&bhOk('eid',b.id),title=`[AI 매매법${liveOk?' ✅실전 검증됨':b.strong?' ✅시험 통과':''}] ${U} ${TN[tf]} ${evName(b.g)}`,lines=[`AI가 스스로 찾은 매매법이에요: ${evRule(b.g)}`,`진입 약 ${f(e)} · 손절 ${f(WE.s)} · 목표 ${f(WE.t)}${WE.w?' (비용 때문에 손절 넓힘)':''}`,`한 번도 안 쓴 기간 ${b.te.n}번 평균 ${sg(b.te.m)}R (승률 ${Math.round(b.te.wr*100)}%)`+(b.base&&b.base.te.n?` · 같은 기간 기존 매매법 ${b.base.te.n}번 ${sg(b.base.te.m)}R`:''),own.length?`실시간 채점 ${own.length}번 평균 ${sg(own.reduce((q,x)=>q+x.R,0)/own.length)}R`:'실시간 채점은 이번이 처음이에요','모의 확인용이에요. 판정과는 따로고, 주문은 직접 하세요.'];
       console.log(`  ${hm()} >>> ${title}\n      `+lines.join('\n      '));cf.aiSent=[...sent].slice(-300);saveCf();await pushI(!!liveOk,title,lines.join('\n'),liveOk?5:b.strong?4:3,['dna'])}}}catch(e){console.log(`  AI 매매법 ${tf} 오류: ${e&&e.message||e}`)}}
    // AI 승률형 (사용자 12-25 "기존 매매법도, 스스로 만드는 매매법도 생각해서, 학습을 통해서, 승률 높은 것만"): 기존 매매법 신호 + 스스로 만든 재료로 하루 한 번 따로 진화하는데, 승률 60%↓면 점수를 크게 깎아요.
    // 배울 때 안 쓴 최근 기간에서 승률 60%↑·수수료 빼고 플러스인 것만 모의 진입(W), 나머지 후보는 연습(XW). 실시간 30번↑·플러스·우연 20%↓·승률 55%↑면 알림.
    if(['15m','1h','4h'].includes(tf)&&!a['no-evo']&&!a['no-wr']){try{const EW=cf.evoW||(cf.evoW={});let E=EW[tf];const rules={};for(const st in SR){if(SR[st].tf!==tf)continue;try{rules[st]=srRun(st,k,fee,0.0001,[]).trades}catch(e){}}
     const LVw={};for(const x of LV){if(!x.wid||x.R==null)continue;const q=LVw[x.wid]||(LVw[x.wid]={n:0,s:0});q.n++;q.s+=x.R}for(const id in LVw)LVw[id].m=LVw[id].s/LVw[id].n;
     const badW=Object.entries(LVw).filter(([id,q])=>{const t=LV.filter(x=>x.wid===id&&x.R!=null).sort((p,q2)=>(q2.st||q2.t)-(p.st||p.t)).slice(0,10);return t.length>=10&&t.reduce((s2,x)=>s2+x.R,0)/10<-0.2}).map(([id])=>id);
     if(!E||E.slot!==evSlot()||E.ver!==EV_VER){await wait(0);const LK=await longKA(tf,k,A,pat);const sdW=(E&&E.seeds||[]).slice();try{/* 씨앗: 기존 매매법 신호를 원래 방향·반대 방향 둘 다, AI 매매법이 찾은 것과 그 반대 버전까지 (사용자 12-25 "기존 매매법 + 학습 + 반대로 했을 때") */for(const st in rules)for(const dd of['L','S'])for(const dir of[1,-1])sdW.push({c:[`s:${st}:${dd}`],d:dir,sl:1,tp:1,h:24},{c:[`s:${st}:${dd}`],d:dir,sl:1.5,tp:1,h:48});const E1=EVO[tf];for(const b of((E1&&E1.best)||[])){if(!b.g||!Array.isArray(b.g.c))continue;sdW.push({...b.g,c:b.g.c.slice()},{...b.g,c:b.g.c.slice(),d:-(b.g.d>0?1:-1)})}}catch(e){}const r=await evRun(LK.k,LK.A,LK.pat,fee,{tf,rules:LK.rules||rules,seeds:sdW,bad:badW,live:LVw,wr:0.6,pop:160,gen:50,seed:evSlot()},()=>wait(0));if(r){const pick=r.best.filter(b=>b.te&&b.te.n>=8&&b.te.m>0&&(b.te.wr||0)>=0.6&&b.va&&b.va.m>0);E=EW[tf]={tot:((E&&E.tot)||0)+r.cand,slot:evSlot(),day:evDay(),ver:EV_VER,at:Date.now(),cand:r.cand,best:r.best.map(b=>({id:b.id,g:b.g,te:b.te,va:b.va,p:b.p,hi:pick.includes(b)})),seeds:r.seeds};console.log(`  ${hm()} AI 승률형 ${TN[tf]}: ${r.cand}개 시험, 승률 60%↑·플러스 통과 ${pick.length}개`+pick.map(b=>`\n      · ${evName(b.g)} (${evRule(b.g)}) 안 쓴 기간 ${b.te.n}번 승률 ${Math.round(b.te.wr*100)}% ${sg(b.te.m)}R`).join(''));if(pick.length)chg(`AI 승률형 ${TN[tf]}: 승률 60%↑ 매매법 ${pick.length}개 찾음`)}}
     if(E){const L2=k.length-1,RM=E.best.some(b=>b.g.c.some(x=>x.replace(/^!/,'').startsWith('s:')))?evRuleM(k,rules):{},bw=new Set(badW);for(const b of E.best){if(!evNow(k,A,pat,b.g,RM))continue;if(LV.some(x=>x.wid===b.id&&x.R==null))continue;const d=b.g.d>0?'L':'S',key=(b.hi&&!bw.has(b.id)?'':'X')+'W'+tf+d,ak=`${key}|${b.id}|${k[L2].t}`;if(sent.has(ak))continue;const a2=A.atr[L2];if(!(a2>0))continue;sent.add(ak);
      const sd=b.g.d,e=k[L2].c,sl=b.g.sl*a2,WE=costWiden(sd,e,e-sd*sl,e+sd*b.g.tp*sl,fee);LV.push({key,wid:b.id,tf,d,t:k[L2].t,e,s:WE.s,g:WE.t,h:b.g.h,R:null});if(key[0]==='X')continue;
      const own=LV.filter(x=>x.wid===b.id&&x.R!=null).map(x=>x.R),oM=own.length?own.reduce((q,x)=>q+x,0)/own.length:0,oW=own.length?own.filter(x=>x>0).length/own.length:0,ok=own.length>=30&&oM>0&&evP(own)<=0.2&&oW>=0.55&&bhOk('wid',b.id);console.log(`  ${hm()} AI 승률형 ${TN[tf]} ${d==='L'?'롱':'숏'} 모의 진입: ${evName(b.g)}`);
      if(ok){const title=`[AI 승률형 ✅실전 검증됨] ${String(sym).replace(/USDT$/,'')} ${TN[tf]} ${d==='L'?'롱':'숏'}`,lines=[`스스로 만든 승률형 매매법: ${evRule(b.g)}`,`실시간 ${own.length}번 승률 ${Math.round(oW*100)}% · 평균 ${sg(oM)}R`,`진입 약 ${f(e)} · 손절 ${f(WE.s)} · 목표 ${f(WE.t)}`,spkL5(sd,e,WE.s,WE.t,fee),'판정과는 따로고, 주문은 직접 하세요.'].filter(Boolean);console.log(`  ${hm()} >>> ${title}`);await pushI(true,title,lines.join('\n'),5,['dna']);/* 앱 판정 "지금 할 일"에도 (사용자 12-26 "판정에서도 알려주는거지?") */try{const lw=LV[LV.length-1],ws=lw&&lw.wid===b.id?lw.s:WE.s,wt=lw&&lw.wid===b.id?lw.g:WE.t;const sg0=JSON.stringify({v:3,kind:'sig',src:'W',sym,tf,d,e:+e.toFixed(2),s:+ws.toFixed(2),t:+wt.toFixed(2),at:Date.now(),nm:evName(b.g).slice(0,60),n:own.length,wr:+oW.toFixed(2),m:+oM.toFixed(3)}).replace(/[\u0080-\uffff]/g,ch=>'\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0'));await pub({topic:AI_TOPIC,title:'sig',priority:1,tags:['gear'],message:sg0})}catch(e2){}}}}
    }catch(e){console.log(`  AI 승률형 ${tf} 오류: ${e&&e.message||e}`)}longDone(tf)}
    // 뉴스 매매 학습: 새 뉴스가 있으면 방금 끝난 봉에서 따라가기·반대를 둘 다 모의 진입 (알림은 검증된 것만)
    if((tf==='15m'||tf==='1h')&&!a['no-newstrade']){try{const EV=globalThis.__newsEv||[],TFm=TF_MS[tf],L2=k.length-1,a2=A.atr[L2];
     for(const ev of EV){if(ev.done[tf]||!(a2>0)||L2<5)continue;if(k[L2].t+TFm<ev.t)continue;if(Date.now()-ev.t>2*TFm+5*60000){ev.done[tf]=-1;continue}ev.done[tf]=1;
      const e=k[L2].c,mv=(e-k[L2-4].c)/k[L2-4].c,fd=mv>=0?1:-1,cn=NEWS_CN[ev.cat]||ev.cat,hh=tf==='15m'?24:12,got=[];
      for(const[st,sd]of[['fol',fd],['fad',-fd]]){const key=`N${tf}|${ev.cat}|${st}`,sl=1.5*a2,W=costWiden(sd,e,e-sd*sl,e+sd*2*sl,fee),Q=live(key);LV.push({key,tf,d:sd>0?'L':'S',t:k[L2].t,e,s:W.s,g:W.t,h:hh,R:null,nw:ev.cat});got.push({st,sd,W,Q})}
      const ok=got.filter(x=>x.Q.n>=30&&x.Q.m>0&&x.Q.p<=0.2);console.log(`  ${hm()} 뉴스 매매 학습 ${TN[tf]} [${cn}]: 직전 ${(mv*100).toFixed(2)}% → 따라가기 ${fd>0?'롱':'숏'}·반대 ${fd>0?'숏':'롱'} 모의 진입`+got.map(x=>x.Q.n?` (${x.st==='fol'?'따라가기':'반대'} 지금까지 ${x.Q.n}번 ${sg(x.Q.m)}R)`:'').join(''));
      for(const x of ok){const title=`[뉴스 매매 ✅실전 검증됨] ${U} ${TN[tf]} ${cn} 뉴스 → ${x.st==='fol'?'따라가기':'반대로'} ${x.sd>0?'롱':'숏'}`,lines=[`뉴스: ${ev.src?ev.src+' · ':''}${ev.title}`,`진입 약 ${f(e)} · 손절 ${f(x.W.s)} · 목표 ${f(x.W.t)}${x.W.w?' (비용 때문에 손절 넓힘)':''}`,`${cn} 뉴스 때 ${x.st==='fol'?'뉴스 직전 움직임을 따라간':'반대로 간'} 모의 ${x.Q.n}번 평균 ${sg(x.Q.m)}R · 승률 ${(()=>{const A=LV.filter(y=>y.key===`N${tf}|${ev.cat}|${x.st}`&&y.R!=null);return A.length?Math.round(A.filter(y=>y.R>0).length/A.length*100):0})()}% (우연 확률 ${Math.round(x.Q.p*100)}%)`,'모의 채점으로 검증된 방법이에요. 주문은 직접 하세요.'];console.log(`  ${hm()} >>> ${title}\n      `+lines.join('\n      '));await pushI(true,title,lines.join('\n'),4,['newspaper'])}}
     globalThis.__newsEv=EV.filter(x=>Date.now()-x.t<6*36e5);cf.newsEv=globalThis.__newsEv;lvTrim();saveCf();}catch(e){console.log(`  뉴스 매매 학습 오류: ${e&&e.message||e}`)}}
    // 놓친 자리 학습 (사용자 12-25): 큰 움직임(15분봉 4시간 2.5%↑, 1시간봉 하루 5%↑) 직전에 먼저 나온 신호를 과거에서 찾아 6시간마다 다시 배우고,
    // 그 신호가 뜨면 움직임 방향으로 모의 진입·채점(30번↑·평균 플러스·우연 20%↓면 알림). 실제로 큰 움직임이 끝날 때마다 미리 잡았는지도 기록해요. 주문 없음.
    if((tf==='15m'||tf==='1h')&&!a['no-miss']){try{const H=tf==='15m'?16:24,thr=tf==='15m'?0.025:0.05,L2=k.length-1;let Q=MLC[tf];
     if(!Q||Date.now()-Q.at>6*36e5){let KK=k,AA=A,PP=pat;if(tf==='15m'){try{const K2=(await fetchLongWith(fetchFn,sym,'15m',30,null,null,hosts)).filter(x=>x.t+TF<=Date.now());if(K2.length>k.length+1000){KK=K2;AA=analyze(KK,null,tf);PP=aimPat(KK)}}catch(e){}}await wait(0);const r=missLearn(KK,AA,PP,fee,H,thr);Q=MLC[tf]={at:Date.now(),r};
      if(r){cf.missStat=cf.missStat||{};cf.missStat[tf]={at:Date.now(),moves:r.moves,last30:r.last30,caught:r.caught,cands:r.cands.map(c=>({k:c.k,d:c.d,lift:c.lift,te:c.te}))};console.log(`  ${hm()} 놓친 자리 학습 ${TN[tf]}: 과거 큰 움직임 ${r.moves}번(오름 ${r.mL}·내림 ${r.mS}) · 최근 30일 ${r.last30}번 중 ${r.caught}번 미리 잡을 신호 있었음 · 후보 ${r.cands.length}개`+r.cands.map(c=>`\n      · ${chName(c.k)} → ${c.d>0?'롱':'숏'} (큰 움직임 직전에 평소보다 ${c.lift}배 자주 · 안 쓴 기간 ${c.te.n}번 ${sg(c.te.m)}R)`).join(''))}}
     if(L2>H){const r1=k[L2].c/k[L2-H].c-1;if(Math.abs(r1)>=thr){const d=r1>0?'L':'S',ML=cf.missLog||(cf.missLog=[]);if(!ML.some(x=>x.tf===tf&&x.d===d&&k[L2].t-x.t<H*TF)){const t0=k[L2-H].t,caught=LV.some(x=>x.d===d&&x.t>=t0-2*TF&&x.t<=t0+(H/2)*TF);ML.push({t:k[L2].t,tf,d,pct:+(r1*100).toFixed(2),caught});cf.missLog=ML.filter(x=>Date.now()-x.t<365*864e5);console.log(`  ${hm()} 큰 움직임 ${TN[tf]} ${d==='L'?'급등':'급락'} ${sg(r1*100)}% → ${caught?'미리 모의로 잡았어요':'놓쳤어요 (다음 학습 때 이 움직임도 배워요)'}`)}}}
     const RR=Q.r;if(RR)for(const c of RR.cands){if(!(pat[c.k]&&pat[c.k][L2]&&!pat[c.k][L2-1]))continue;const d=c.d>0?'L':'S',key=`M${tf}|${c.k}|${d}`,ak=key+'|'+k[L2].t;if(sent.has(ak))continue;const a2=A.atr[L2];if(!(a2>0))continue;sent.add(ak);
      const sd=c.d,e=k[L2].c,sl=1.5*a2,W=costWiden(sd,e,e-sd*sl,e+sd*3*sl,fee),Q2=live(key);LV.push({key,tf,d,t:k[L2].t,e,s:W.s,g:W.t,h:2*H,R:null});const ok=Q2.n>=30&&Q2.m>0&&Q2.p<=0.2;
      console.log(`  ${hm()} 놓친 자리 학습 모의 ${TN[tf]} ${chName(c.k)} → ${d==='L'?'롱':'숏'}${Q2.n?` (지금까지 ${Q2.n}번 ${sg(Q2.m)}R)`:''}`);
      if(ok){const A3=LV.filter(y=>y.key===key&&y.R!=null),wr=A3.length?Math.round(A3.filter(y=>y.R>0).length/A3.length*100):0,title=`[큰 움직임 신호 ✅실전 검증됨] ${U} ${TN[tf]} ${d==='L'?'롱':'숏'}: ${chName(c.k)}`,lines=[`큰 ${d==='L'?'급등':'급락'} 직전에 평소보다 ${c.lift}배 자주 나온 신호예요.`,`진입 약 ${f(e)} · 손절 ${f(W.s)} · 목표 ${f(W.t)}${W.w?' (비용 때문에 손절 넓힘)':''}`,`실시간 모의 ${Q2.n}번 평균 ${sg(Q2.m)}R · 승률 ${wr}% (우연 확률 ${Math.round(Q2.p*100)}%)`,'모의 채점으로 검증된 방법이에요. 주문은 직접 하세요.'];console.log(`  ${hm()} >>> ${title}\n      `+lines.join('\n      '));await pushI(true,title,lines.join('\n'),5,['rocket'])}}
     lvTrim();saveCf();}catch(e){console.log(`  놓친 자리 학습 오류: ${e&&e.message||e}`)}}
    // 복습·예습 (사용자 12-25, 모든 봉): 6시간마다 과거 전체를 미래 안 보고 다시 돌려 채점(복습), 봉마다 비슷했던 과거 150번을 대입해 32가지 자리를 가상으로 돌려 가장 나은 자리에 모의 진입(예습).
    // 1분·5분·15분·1시간·4시간·1일봉은 받은 그대로, 30분봉은 15분봉 2개, 주봉은 일봉 7개를 묶어서. 1일·주봉은 현물 롱만. 복습 통과 + 실시간 모의 30번↑·평균 플러스·우연 20%↓면 알림. 주문 없음.
    if(!a['no-ana']){const TL={'1m':'1분봉','5m':'5분봉','15m':'15분봉','30m':'30분봉','1h':'1시간봉','4h':'4시간봉','1d':'1일봉','1w':'주봉'};
     const anaRun=async(t2,kk,AA)=>{const[H,ms]=ANA_TF[t2]||[16,TF];const lo=!!ANA_LO[t2],L2=kk.length-1;if(L2<300)return;let Q=ANC[t2];
      const TH=cf.anaThr=cf.anaThr||{},THA=cf.anaThrAt=cf.anaThrAt||{};if(!Q||Date.now()-Q.at>6*36e5){await wait(0);
       {const J2=LV.filter(x=>x.R!=null&&x.ev!=null&&x.tf===t2&&/^X?R/.test(x.key)&&!/\|x\d+$/.test(x.key)&&x.t>(THA[t2]||0)).map(x=>({ev:x.ev,R:x.R,pr:/^X/.test(x.key)})),adj=anaThrAdj(J2,TH[t2]||0);if(adj){chg(`${TL[t2]} 예습 진입 기준 ${sg(TH[t2]||0)}R → ${sg(adj.thr)}R (${adj.why}${adj.dir<0?', 더 자주 들어가요':', 더 골라서 들어가요'})`);TH[t2]=adj.thr;THA[t2]=Date.now()}}
       const B=anaBack(kk,AA,H,fee,{lo,thr:TH[t2]||0,levs:LEVS});const pv=cf.anaStat&&cf.anaStat[t2];Q=ANC[t2]={at:Date.now(),b:B};cf.anaStat=cf.anaStat||{};cf.anaStat[t2]={at:Date.now(),n:B.n,m:B.m,wr:B.wr,p:B.p,ok:B.ok,thr:TH[t2]||0,lv:B.lv};if(pv&&!!pv.ok!==!!B.ok)chg(`${TL[t2]} 복습 ${B.ok?'통과':'통과 취소'} (${B.n}번 평균 ${sg(B.m)}R)`);console.log(`  ${hm()} 복습 ${TL[t2]}: 과거로 돌아가 예습대로 했다면 ${B.n}번 · 승률 ${Math.round(B.wr*100)}% · 평균 ${sg(B.m)}R${B.ok?' → 복습 통과':' (아직 검증 전)'}${lo?' (현물)':' (5배)'}${B.lv&&!lo?' · '+[10,15,20].filter(L=>B.lv[L]).map(L=>`${L}배 ${B.lv[L].n}번 ${sg(B.lv[L].m)}R${B.lv[L].ok?'✓':''}`).join(' · '):''}`)}
      let r=anaSim(kk,AA,anaFeat(kk,AA),L2,H,fee,150,lo,TH[t2]||0,LEVS);if(!r)return;
      // 레버리지별 예습 (사용자 12-25: 최소 5배, 10·15·20배도 따로 학습): 그 레버리지에서 손절이 청산 안쪽인 자리 중 가장 나은 자리에 따로 모의 진입
      if(!lo&&r.lv)for(const Lv of[10,15,20]){let q=r.lv[Lv];if(!q)continue;const prL=!!q.none;if(prL){q=q.px;if(!q)continue}if(Math.abs(q.e-q.sl)/q.e>levSafe(Lv))continue;const dL=q.d>0?'L':'S',kL=`${prL?'X':''}R${t2}|${dL}|x${Lv}`,akL=kL+'|'+kk[L2].t;if(sent.has(akL))continue;if(LV.filter(x=>x.tf===t2&&x.R==null&&x.key.endsWith('|x'+Lv)).length>=4)continue;sent.add(akL);LV.push({key:kL,tf:t2,d:dL,t:kk[L2].t,e:q.e,s:q.sl,g:q.tp,h:H,R:null,ev:q.ev,lev:Lv})}
      // 겹쳐 들어가면 같은 움직임을 여러 번 세서 채점이 부풀어요: 봉마다 열린 모의는 4개까지만 (연습 포함)
      if(LV.filter(x=>x.tf===t2&&x.R==null&&/^X?R/.test(x.key)&&!/\|x\d+$/.test(x.key)).length>=4)return;
      const pr=!!r.none;if(pr){r=r.px;if(!r)return}const d=r.d>0?'L':'S',key=`${pr?'X':''}R${t2}|${d}`,ak=key+'|'+kk[L2].t;if(sent.has(ak))return;sent.add(ak);const W=costWiden(r.d,r.e,r.sl,r.tp,fee),Q2=live(`R${t2}|${d}`);LV.push({key,tf:t2,d,t:kk[L2].t,e:r.e,s:W.s,g:W.t,h:H,R:null,ev:r.ev});
      if(pr){console.log(`  ${hm()} 예습 ${TL[t2]}: 기준(${sg(TH[t2]||0)}R) 못 넘은 자리지만 연습으로 ${d==='L'?'롱':'숏'} 모의 진입 (평균 ${sg(r.ev)}R). 연습 결과가 좋으면 기준을 스스로 낮춰요`);return}
      const ok=Q.b.ok&&Q2.n>=30&&Q2.m>0&&Q2.p<=0.2;
      console.log(`  ${hm()} 예습 ${TL[t2]}: ${d==='L'?'롱':'숏'} (비슷했던 과거 ${r.n}번 중 목표 먼저 ${Math.round(r.pw*100)}% · 손절 먼저 ${Math.round(r.ps*100)}% · 평균 ${sg(r.ev)}R) 모의 진입${Q2.n?` · 지금까지 ${Q2.n}번 ${sg(Q2.m)}R`:''}`);
      if(ok){const A3=LV.filter(y=>y.key===key&&y.R!=null),wr=A3.length?Math.round(A3.filter(y=>y.R>0).length/A3.length*100):0,title=`[예습 ✅실전 검증됨] ${U} ${TL[t2]} ${d==='L'?'롱':'숏'}`,lines=[`지금과 비슷했던 과거 ${r.n}번을 대입해 보니 목표 먼저 ${Math.round(r.pw*100)}% · 손절 먼저 ${Math.round(r.ps*100)}% · 평균 ${sg(r.ev)}R`,`진입 약 ${f(r.e)} · 손절 ${f(W.s)} · 목표 ${f(W.t)}${W.w?' (비용 때문에 손절 넓힘)':''}`,spkL5(r.d,r.e,W.s,W.t,fee),`복습 ${Q.b.n}번 ${sg(Q.b.m)}R · 실시간 모의 ${Q2.n}번 평균 ${sg(Q2.m)}R · 승률 ${wr}%`,lo?'현물 롱 기준이에요. 주문은 직접 하세요.':'모의 채점으로 검증된 방법이에요. 주문은 직접 하세요.'];console.log(`  ${hm()} >>> ${title}\n      `+lines.join('\n      '));await pushI(true,title,lines.join('\n'),5,['crystal_ball'])}};
     try{await anaRun(tf,k,A);if(tf==='15m'||tf==='1d'){const t2=tf==='15m'?'30m':'1w',ms=ANA_TF[t2][1],off=t2==='1w'?4*864e5:0,lc=k[k.length-1].t+TF,kk=anaAgg(k,ms,off).filter(x=>x.t+ms<=lc);if(kk.length>=150){const AA=analyze(kk,null,t2);score(t2,kk);await anaRun(t2,kk,AA)}}lvTrim();saveCf();}catch(e){console.log(`  복습·예습 오류: ${e&&e.message||e}`)}}
    // 연쇄 신호 (15분·1시간봉): A가 나오고 6봉 안에 B. 배울 때 안 쓴 기간에서도 플러스인 조합만 알림·채점. 1시간마다 다시 찾아요. 주문 없음.
    if((tf==='15m'||tf==='1h')&&!a['no-chain']){try{let C=CHC[tf];if(!C||Date.now()-C.at>36e5){await wait(0);const r=chStats(k,A,pat,fee);C=CHC[tf]={at:Date.now(),r};if(r)console.log(`  ${hm()} 연쇄 신호 ${TN[tf]}: 후보 ${r.cand}개 중 ${r.ok.length}개 통과`)}
     const R=C.r;if(R){const L2=k.length-1,act=R.ok.filter(x=>pat[x.b]&&pat[x.b][L2]&&!pat[x.b][L2-1]&&pat[x.a]&&pat[x.a].slice(Math.max(0,L2-CH_W),L2).some(Boolean));
      for(const x of act.slice(0,2)){const d=x.d,ck='C'+tf+d,ak=`${ck}|${x.a}>${x.b}|${k[L2].t}`;if(sent.has(ak))continue;const CS=live(ck);if(CS.pause){const a2p=A.atr[L2];if(a2p>0){sent.add(ak);const sdp=d==='L'?1:-1,ep=k[L2].c,WP=costWiden(sdp,ep,ep-sdp*a2p,ep+sdp*AIM_TR*a2p,fee);LV.push({key:ck,tf,d,t:k[L2].t,e:ep,s:WP.s,g:WP.t,R:null,sh:1})}continue}const a2=A.atr[L2];if(!(a2>0))continue;sent.add(ak);
       if(LV.some(y=>y.key===ck&&y.R==null&&y.ch===`${chName(x.a)} → ${chName(x.b)}`))continue;const sd=d==='L'?1:-1,e=k[L2].c,nm=`${chName(x.a)} → ${chName(x.b)}`;const WC=costWiden(sd,e,e-sd*a2,e+sd*AIM_TR*a2,fee);LV.push({key:ck,tf,d,t:k[L2].t,e,s:WC.s,g:WC.t,R:null,ch:nm});
       const title=`[연쇄${CS.ok?' ✅실전 검증됨':''}] ${U} ${TN[tf]} ${d==='L'?'롱':'숏'}: ${nm}`,lines=[`${chName(x.a)} 뒤 ${CH_W}봉 안에 ${chName(x.b)}가 나왔어요.`,`진입 약 ${f(e)} · 손절 ${f(WC.s)} · 목표 ${f(WC.t)}${WC.w?' (비용 때문에 손절 넓힘)':''}`,`배울 때 쓴 기간 ${x.n}번 평균 ${sg(x.m)}R · 안 쓴 기간 ${x.tn}번 평균 ${sg(x.tm)}R (승률 ${Math.round(x.tw*100)}%)`,CS.n?`실시간 채점 ${CS.n}번 평균 ${sg(CS.m)}R${CS.ok?' · 실전 검증 통과':''}`:'실시간 채점은 이번이 처음이에요','연쇄 신호는 모의 확인용이에요. 판정과는 따로고, 주문은 직접 하세요.'];
       console.log(`  ${hm()} >>> ${title}\n      `+lines.join('\n      '));cf.aiSent=[...sent].slice(-300);saveCf();await pushI(!!CS.ok,title,lines.join('\n'),CS.ok?4:3,['link'])}}}catch(e){console.log(`  연쇄 신호 ${tf} 오류: ${e&&e.message||e}`)}}
   }catch(e){console.log(`  작은 AI ${tf} 오류: ${e&&e.message||e}`)}await wait(300)}
  try{fkRunT()}catch(e){console.log('  복기 오류: '+(e&&e.message||e))}try{await stSend()}catch(e){}lvTrim();cf.aiLive=LV;saveCf();
  if(nT)console.log(`  ${hm()} 작은 AI ${nT}개 다시 배움 (앱에는 6시간마다 보냄): `+Object.entries(M).map(([k,m])=>`${k} ${m.kind==='nn'?'신경망':'단순'} ${m.ok?'통과':'아직'}`).join(', '))}}})():null;
// 급등·급락 알림: 1분마다 5분봉으로 5분·15분·1시간·4시간 움직임을 봐요. 기준(5분 0.6% · 15분 0.9% · 1시간 1.6% · 4시간 3%)을 넘거나, 5분봉 거래량이 평소 3배↑에 0.35%↑ 움직이면 바로 알림. 대응책(되돌림 기다릴 가격·손절·목표, 들고 있는 포지션 할 일)을 숫자로. 같은 방향은 1% 더 가거나 1시간 지나야 다시. 끄려면 --no-spike, 덜 민감하게 --spike 1.5. 주문 없음.
const SPK=!a['no-spike']&&!a.offline&&!a.test?(()=>{const sym=WS[0]||'BTCUSDT',U=sym.replace(/USDT$/,''),sc=a['spike']!=null&&isFinite(+a.spike)&&+a.spike>0?+a.spike:1;let at=0;
 return{async tick(force){if(!force&&Date.now()-at<55000)return;at=Date.now();const k=(await fetchLongWith(fetchFn,sym,'5m',1,null,null,hosts)).filter(x=>isFinite(x.c)&&x.c>0);if(k.length<400)return;let k1=null;try{k1=(await fetchLongWith(fetchFn,sym,'1m',1,null,null,hosts)).filter(x=>isFinite(x.c)&&x.c>0)}catch(e){}if(globalThis.__stmLive){const nw=Date.now();await globalThis.__stmLive('5m',k.filter(x=>x.t+3e5<=nw));if(k1)await globalThis.__stmLive('1m',k1.filter(x=>x.t+6e4<=nw))}const R=spkPick(k,sc,cf.spStats||null,k1);globalThis.__spkLast={t:Date.now(),o:R.o};if(!R.top)return;const{px,top,d}=R,S=cf.spk=cf.spk||{},prv=S[d],now=Date.now();
  if(prv&&now-prv.t<3600e3&&(d==='L'?px<prv.px*1.01:px>prv.px*0.99))return;S[d]={t:now,px};const up=d==='L',title=`[${up?'급등':'급락'}${R.small?' 시작?':''}] ${U} ${top.nm} ${spkSg(top.pct)}% (${spkF(px)})`;
  const MS=spkMsg(R);{const tfm={'1분':'1m','3분':'1m','5분':'5m','15분':'15m','1시간':'1h','4시간':'1h'}[top.nm],ln=tfm&&globalThis.__stmLine?globalThis.__stmLine(tfm):'';if(ln)MS.body+='\n'+ln}console.log(`  ${hm()} >>> ${MS.title}\n      `+MS.body.split('\n').join('\n      '));process.stdout.write('\x07');await pushI(!R.small||!!(R.trade&&R.trade.vf),MS.title,MS.body,Math.abs(top.pct)>=top.th*1.6?5:4,[]);(cf.spkLog||(cf.spkLog=[])).push({t:now,d,nm:top.nm,pct:+top.pct.toFixed(2),px});cf.spkLog=cf.spkLog.filter(x=>now-x.t<14*864e5);saveCf();}}})():null;
if(SPK)console.log('급등·급락도 1분마다 봐요 (1분 0.4%·3분 0.6%는 거래량 3배일 때만, 5분 0.6% · 15분 0.9% · 1시간 1.6% · 4시간 3%). 알림에 대응책도 같이 와요. 끄려면 --no-spike.');
if(!a.once&&!a.test&&/com\.termux/.test(process.env.PREFIX||'')){try{require('child_process').spawn('termux-wake-lock',[],{stdio:'ignore',detached:true}).unref();console.log('휴대폰이 잠들어도 멈추지 않게 했어요 (Termux 알림줄에 "wake lock"이 보여요).')}catch(e){}}
if(AIW)console.log('계산기 속 작은 AI도 15분마다 확인하고 1시간마다 다시 배워요. 배운 건 앱으로 보내고, 확률이 아주 높은 자리만 알려요. 끄려면 --no-ai.\n연쇄 신호(15분·1시간봉)도 찾아서 알리고, AI·연쇄 알림은 스스로 채점해서 최근 10번이 −0.2R보다 나쁘면 하루 쉬어요(쉬는 동안도 조용히 채점). 연쇄만 끄려면 --no-chain.\nAI 매매법도 하루 한 번 스스로 진화시켜서(기존 매매법을 출발점으로), 안 쓴 기간 시험을 통과한 것만 알려요. 끄려면 --no-evo.');
if(NW)console.log('코인 뉴스도 받아요 (CoinDesk·Cointelegraph·블록미디어). 큰 뉴스는 알림, 나머지는 1시간마다 모아서 앱 지표 칸으로 보내요. 뉴스마다 따라가기·반대로 모의 채점도 해요. 끄려면 --no-news.');
if(AIW&&!a['no-ana'])console.log('복습·예습: 모든 봉(1분~주봉)을 6시간마다 복습하고 봉마다 예습해서 모의 진입해요. 급등락 진입 타이밍(1분·5분·15분·1시간봉)도 복습·예습하고, 놓친 큰 움직임도 다시 배워요.\n스스로 바꾸기: 모의 결과로 진입 방법·진입 기준을 스스로 바꾸고 "바뀐 점"으로 기록해요. 자가 점검 결과와 같이 아침 7시(한국 시간) 알림에 붙여요.');
if(STW)console.log('\n매매법도 15분마다 확인해요 (15분 돌파·첫 30분·변동성 돌파·급등락 6가지·스윙 3가지·200일선·주봉 3가지). 새 신호가 나오면 한 번 알려 드려요. 끄려면 --no-style.');
const COL=!a['no-collect']&&!a.offline&&!a.test?collectMake(WS,{once:!!a.once}):null;if(COL)try{await COL.init()}catch(e){console.log('  시장 데이터 모으기 시작 오류: '+(e&&e.message))}
const paperLoad=()=>{try{const v=JSON.parse(fs.readFileSync(PF,'utf8'));return Array.isArray(v)?v:[]}catch(e){return[]}};const paperSave=L=>{try{fs.writeFileSync(PF+'.tmp',JSON.stringify(L));fs.renameSync(PF+'.tmp',PF)}catch(e){console.log('  자동 모의 파일을 못 썼어요: '+(e&&e.message))}};
const paperClose=(tr,px,how,tm)=>{const d=tr.dir==='L'?1:-1,rk=Math.abs(tr.e-tr.s);tr.exit=px;tr.how=how;tr.exitT=tm;tr.status='closed';tr.pR=d*(px-tr.e)/rk;tr.pnl=tr.qty*d*(px-tr.e)-tr.fee*tr.qty*(tr.e+px);tr.R=tr.qty*rk?tr.pnl/(tr.qty*rk):0;tr.u=Date.now();tr.fb=[how==='target'?`목표가에 먼저 닿았어요 (${tr.R>=0?'+':''}${tr.R.toFixed(2)}R, 비용 뺌).`:`손절가에 먼저 닿았어요 (${tr.R.toFixed(2)}R, 비용 뺌).`]};
function paperStep(it,r){const L=paperLoad();let ch=false;const TF=TF_MS[it.tf],k=r.k,now=Date.now();
for(const tr of L){if(tr.status!=='open'||tr.sym!==it.sym||tr.tf!==it.tf)continue;const Lg=tr.dir==='L';let from=tr.fillT||tr.ts;
if(tr.filled===false){let fc=null;for(const c of k){if(c.t+TF<=tr.ts||c.t>tr.fillBy)continue;if(c.t+TF>now)break;if(c.l<=tr.e&&tr.e<=c.h){fc=c;break}}if(fc){tr.filled=true;tr.fillT=Math.max(fc.t,tr.ts);tr.u=now;from=fc.t;ch=true}else{if(now>tr.fillBy){tr.status='cancel';tr.how='nofill';tr.exitT=tr.fillBy;tr.u=now;ch=true}continue}}
for(const c of k){if(c.t<=from)continue;if(c.t+TF>now)break;const tm=c.t+TF;if(Lg?c.l<=tr.s:c.h>=tr.s){paperClose(tr,tr.s,'stop',tm);ch=true;break}if(Lg?c.h>=tr.t:c.l<=tr.t){paperClose(tr,tr.t,'target',tm);ch=true;break}}
if(tr.status==='closed')console.log(`  ${tr.trial?'시험용':'자동'} 모의 끝: ${tr.sym.replace(/USDT$/,'')} ${tfLabel[tr.tf]}봉 ${SN[tr.dir]} ${tr.how==='target'?'익절':'손절'} ${tr.R>=0?'+':''}${tr.R.toFixed(2)}R`)}
if(r.v.kind==='win'){const d=r.v.side,b=r.P[d]&&r.P[d].best,key=`${it.sym}|${it.tf}|${d}|${r.k[r.i].t}`;if(b&&!(it.tf==='1d'&&d==='S')&&!L.some(x=>x.autoKey===key||(!x.trial&&x.status==='open'&&x.sym===it.sym&&x.tf===it.tf))){const op=orderPlan(r.k,r.A,r.i,b,d,it.tf,{cap:+a.cap||0,riskp:+(a.risk||1),fee,lev:1});
if(op&&!op.skip&&isFinite(op.s)&&isFinite(op.t)){const e=op.lp??op.e,rk=Math.abs(e-op.s);if(rk>0){const U=it.sym.replace(/USDT$/,'');L.push({auto:true,paper:true,src:'termux',star:false,id:'a'+now.toString(36)+crypto.randomBytes(3).toString('hex'),ts:now,u:now,sym:it.sym,mkt:'coin',tf:it.tf,unit:U,dir:d,lev:1,e,s:op.s,t:op.t,qty:op.qty||1,cap:+a.cap||0,risk:+(a.risk||1),fee,rr:Math.abs(op.t-e)/rk,minrr:2,liq:null,maxLev:null,margin:0,verdict:{t:r.v.title,side:d,kind:r.v.kind},rule:null,reg:null,conds:[],exp:b.te&&b.te.n?{wr:b.te.wr,ev:b.te.ev,n:b.te.n,src:b.learned?'길게 학습':'확인 구간'}:null,why:{entry:`자동 모의 (Termux): 판정이 "${r.v.title}"일 때 저절로 적었어요. 지정가 ${+e.toPrecision(7)}에 닿으면 체결로 봐요.`,stop:String(op.s),tp:String(op.t)},flags:[],status:'open',memo:'',filled:false,fillBy:Math.max(op.until||0,now+15*60000),autoKey:key});ch=true;console.log(`  자동 모의 적음: ${U} ${tfLabel[it.tf]}봉 ${SN[d]} 지정가 ${+e.toPrecision(7)}`)}}}}
for(const t of TRIAL){if(t.sym!==it.sym||t.tf!==it.tf)continue;const d=t.d,b=trialPick(it.sides&&it.sides[d],r.A,r.i);if(!b)continue;const key=`T|${it.sym}|${it.tf}|${d}|${r.k[r.i].t}`;if(L.some(x=>x.autoKey===key||(x.trial&&x.status==='open'&&x.sym===it.sym&&x.tf===it.tf&&x.dir===d)))continue;const op=orderPlan(r.k,r.A,r.i,b,d,it.tf,{cap:+a.cap||0,riskp:+(a.risk||1),fee,lev:1});if(!op||op.skip||!isFinite(op.s)||!isFinite(op.t))continue;const e=op.lp??op.e,rk=Math.abs(e-op.s);if(!(rk>0))continue;const U=it.sym.replace(/USDT$/,'');
L.push({auto:true,trial:true,style:t.st,paper:true,src:'termux',star:false,id:'a'+now.toString(36)+crypto.randomBytes(3).toString('hex'),ts:now,u:now,sym:it.sym,mkt:'coin',tf:it.tf,unit:U,dir:d,lev:1,e,s:op.s,t:op.t,qty:op.qty||1,cap:+a.cap||0,risk:+(a.risk||1),fee,rr:Math.abs(op.t-e)/rk,minrr:2,liq:null,maxLev:null,margin:0,verdict:{t:'시험용',side:d,kind:'trial'},rule:null,reg:null,conds:[],exp:b.te&&b.te.n?{wr:b.te.wr,ev:b.te.ev,n:b.te.n,src:'길게 학습'}:null,why:{entry:`시험용 모의 (Termux, ${styL(t.st)}): 기준을 못 넘었지만 이 스타일에서 본전에 가장 가까웠던 조건(${b.cb.join('+')})이 맞아서 저절로 적었어요. 판정과는 상관없어요. 지정가 ${+e.toPrecision(7)}에 닿으면 체결로 봐요.`,stop:String(op.s),tp:String(op.t)},flags:[],status:'open',memo:'',filled:false,fillBy:Math.max(op.until||0,now+15*60000),autoKey:key});ch=true;console.log(`  시험용 모의 적음 [${styL(t.st)}]: ${U} ${tfLabel[it.tf]}봉 ${SN[d]} 지정가 ${+e.toPrecision(7)}`)}
if(ch)paperSave(L)}
const paperStats=()=>{const all=paperLoad().filter(x=>x.status==='closed'&&isFinite(x.R)),o=[];for(const[nm,C]of[['자동 모의',all.filter(x=>!x.trial)],...Object.keys(STYC).flatMap(st=>['L','S'].map(d=>[`시험용 ${styL(st)} ${SN[d]}`,all.filter(x=>x.trial&&x.dir===d&&(x.style||styC(x.tf))===st)]))]){if(!C.length)continue;const w=C.filter(x=>x.R>0).length,avg=C.reduce((s,x)=>s+x.R,0)/C.length;o.push(`${nm}: 끝난 ${C.length}번 · 승률 ${Math.round(w/C.length*100)}% · 평균 ${avg>=0?'+':''}${avg.toFixed(2)}R`)}return o.join('\n')};
const botStats=A=>{let cum=0,pk=0,dd=0,gw=0,gl=0,w=0;for(const x of A){cum+=x.R;pk=Math.max(pk,cum);dd=Math.max(dd,pk-cum);if(x.R>0){w++;gw+=x.R}else gl-=x.R}return{n:A.length,sum:cum,avg:A.length?cum/A.length:0,wr:A.length?w/A.length:0,dd,pf:gl>0?gw/gl:Infinity}};
const weekText=()=>{const L=paperLoad(),now=Date.now(),wk=now-7*864e5,o=[],f=v=>(v>=0?'+':'')+v.toFixed(2);
const C=L.filter(x=>x.status==='closed'&&isFinite(x.R));
for(const[nm,P,exp]of[['자동 모의',x=>!x.trial,null],...Object.keys(STYC).flatMap(st=>['L','S'].map(d=>[`시험용 ${styL(st)} ${SN[d]}`,x=>x.trial&&x.dir===d&&(x.style||styC(x.tf))===st,TRIAL.find(t=>t.st===st&&t.d===d)]))]){const A=C.filter(P),Wk=A.filter(x=>(x.exitT||x.u||0)>=wk);if(!A.length&&!exp)continue;
const line=[`[${nm}]`];if(Wk.length){const w=Wk.filter(x=>x.R>0).length,sm=Wk.reduce((q,x)=>q+x.R,0);line.push(`이번 주 ${Wk.length}번 · 승 ${w}번 · 합계 ${f(sm)}R`)}else line.push('이번 주 끝난 것 없음');
if(A.length){const w=A.filter(x=>x.R>0).length,av=A.reduce((q,x)=>q+x.R,0)/A.length;line.push(`지금까지 ${A.length}번 · 승률 ${Math.round(w/A.length*100)}% · 평균 ${f(av)}R${exp&&isFinite(exp.ev)?` (학습 때 ${f(exp.ev)}R)`:''}`)}
if(exp)line.push(A.length>=30?(A.reduce((q,x)=>q+x.R,0)/A.length>0?'30번 넘음: 비용 빼고 플러스예요. 그래도 실전은 작게.':'30번 넘음: 마이너스예요. 실제 돈은 쉬세요.'):`판단까지 ${30-A.length}번 더 필요해요.`);o.push(line.join('\n'))}
const op=L.filter(x=>x.status==='open').length;if(op)o.push(`아직 안 끝난 모의 ${op}개`);
if(COL)for(const sym of WS){const st=COL.state[sym];if(st)o.push(`시장 데이터 ${st.have.size}시간치 모임 (약 ${Math.floor(st.have.size/24)}일)`)}
{const NL=(cf.newsLog||[]).filter(x=>x.t>=wk);if(NL.length)o.push(`이번 주 큰 뉴스: ${NL.length}개 (마지막: ${NL[NL.length-1].src} ${NL[NL.length-1].title.slice(0,40)})`)}{const SL=(cf.stLog||[]).filter(x=>x.t>=wk);if(SL.length&&typeof SR!=='undefined'){const g={};for(const x of SL){const k=SR[x.s].nm+(SR[x.s].sub?' '+SR[x.s].sub:'');g[k]=g[k]||{n:0,st:0};g[k].n++;if(x.star)g[k].st++}o.push('이번 주 매매법 신호: '+Object.entries(g).map(([k,v])=>`${k} ${v.n}번${v.st?` (★${v.st})`:''}`).join(', '))}}
{const NV=(cf.aiLive||[]).filter(x=>x.R!=null&&/^N/.test(x.key));if(NV.length){const g={};for(const x of NV){const[,cat,st]=x.key.split('|');const q=g[cat]||(g[cat]={fol:[],fad:[]});(q[st]||(q[st]=[])).push(x.R)}const av=A=>A.length?A.reduce((q,x)=>q+x,0)/A.length:0;o.push('[뉴스 매매 학습: 뉴스 종류별 모의 성적]\n'+Object.entries(g).map(([c,q])=>`${NEWS_CN[c]||c}: 따라가기 ${q.fol.length}번 ${f(av(q.fol))}R · 반대 ${q.fad.length}번 ${f(av(q.fad))}R`).join('\n')+'\n종류·방법마다 30번 넘고 플러스면 실전 검증돼서, 그다음부터 그 뉴스 때 알려 드려요.')}}
{const RV=(cf.aiLive||[]).filter(x=>x.R!=null&&/^R/.test(x.key)),AS=cf.anaStat||{},av=A=>A.length?A.reduce((q,x)=>q+x.R,0)/A.length:0;if(RV.length||Object.keys(AS).length)o.push('[복습·예습]\n'+['1m','5m','15m','30m','1h','4h','1d','1w'].filter(tf=>AS[tf]).map(tf=>`${({'1m':'1분','5m':'5분','15m':'15분','30m':'30분','1h':'1시간','4h':'4시간','1d':'1일','1w':'주'})[tf]}봉 복습 ${AS[tf].n}번 ${f(AS[tf].m)}R${AS[tf].ok?' (통과)':''}`).join(' · ')+(RV.length?`\n예습 실시간 모의 ${RV.length}번 평균 ${f(av(RV))}R`:'')+(()=>{const g=L=>RV.filter(x=>L===5?!/\|x\d+$/.test(x.key):x.key.endsWith('|x'+L)),T=[5,10,15,20].map(L=>[L,g(L)]).filter(([L,A])=>A.length);return T.length?'\n레버리지별: '+T.map(([L,A])=>`${L}배 ${A.length}번 ${f(av(A))}R`).join(' · '):''})())}
{const ST=cf.stm||{},KV=(cf.aiLive||[]).filter(x=>x.R!=null&&/^K/.test(x.key)),XV=(cf.aiLive||[]).filter(x=>x.R!=null&&/^X/.test(x.key)),av=A=>A.length?A.reduce((q,x)=>q+x.R,0)/A.length:0,NM={'1m':'1분','5m':'5분','15m':'15분','1h':'1시간'};const TT=Object.keys(NM).filter(t=>ST[t]&&ST[t].rev);if(TT.length||KV.length)o.push('[급등락 진입 타이밍]\n'+TT.map(t=>`${NM[t]}봉: ${ST[t].cur?STM_NM[ST[t].cur.v]:'고르는 중'} · 복습 ${ST[t].rev.n}번 ${f(ST[t].rev.m)}R${ST[t].rev.ok?' (통과)':''}`).join('\n')+(KV.length?`\n실시간 모의 ${KV.length}번 평균 ${f(av(KV))}R`:'')+(XV.length?`\n기준 아래 연습 모의 ${XV.length}번 평균 ${f(av(XV))}R`:''))}
{const F=cf.fk;if(F&&F.n)o.push(`[복기: 최근 30일 모의 ${F.n}번]`+(F.ban.length?'\n반성: '+F.ban.slice(0,2).map(x=>x.tx).join(' / '):'')+(F.kkd.length?'\n깨달은 점: '+F.kkd.slice(0,2).map(x=>x.tx).join(' / '):'')+(F.rules.filter(r=>r.on).length?'\n스스로 적용 중: '+F.rules.filter(r=>r.on).map(r=>r.v+' → 연습으로만').join(' / '):''))}
{const C=(cf.chg||[]).filter(x=>x.t>=wk);o.push(C.length?`[이번 주 스스로 바꾼 것 ${C.length}가지]\n`+C.slice(-6).map(x=>'- '+x.x).join('\n'):'[이번 주 스스로 바꾼 것]\n없음. 모의 결과가 더 쌓이면 스스로 바꿔요.')}
{const ML=(cf.missLog||[]).filter(x=>x.t>=wk),MV=(cf.aiLive||[]).filter(x=>x.R!=null&&/^M/.test(x.key)),av=A=>A.length?A.reduce((q,x)=>q+x.R,0)/A.length:0;if(ML.length||MV.length)o.push(`[놓친 자리 학습]\n이번 주 큰 움직임 ${ML.length}번 · 미리 모의로 잡은 것 ${ML.filter(x=>x.caught).length}번`+(MV.length?`\n큰 움직임 신호 모의 ${MV.length}번 평균 ${f(av(MV))}R`:'')+'\n신호마다 30번 넘고 플러스면 실전 검증돼서 그때부터 알려 드려요.')}
{const LV=(cf.aiLive||[]).filter(x=>x.R!=null&&!x.sh&&!/^[NMRKX]/.test(x.key)).sort((a,b)=>(a.st||a.t)-(b.st||b.t));if(LV.length){const bs=botStats(LV),W=LV.filter(x=>(x.st||x.t)>=wk),grp=[['작은 AI',x=>!/^[CENMRKXQTPW]/.test(x.key)],['AI 승률형',x=>/^W/.test(x.key)],['작은 AI 2',x=>/^Q/.test(x.key)],['지표 조합',x=>/^T/.test(x.key)],['차트 모양',x=>/^P/.test(x.key)],['연쇄 신호',x=>/^C/.test(x.key)],['AI 매매법',x=>/^E/.test(x.key)]].map(([n,P])=>{const A=LV.filter(P);if(!A.length)return null;const q=botStats(A);return`${n} ${q.n}번 ${f(q.sum)}R`}).filter(Boolean);
 o.push(`[봇 성적표: AI 알림을 모두 따랐다면]\n지금까지 ${bs.n}번 · 승률 ${Math.round(bs.wr*100)}% · 합계 ${f(bs.sum)}R · 평균 ${f(bs.avg)}R\n가장 크게 잃은 구간 ${f(-bs.dd)}R${isFinite(bs.pf)?` · 이익/손실 비율 ${bs.pf.toFixed(2)}`:''}\n이번 주 ${W.length}번 합계 ${f(W.reduce((q,x)=>q+x.R,0))}R\n${grp.join(' · ')}\n${bs.n<30?`판단까지 ${30-bs.n}번 더 필요해요.`:bs.avg>0?'30번 넘음: 비용 빼고 플러스예요. 그래도 실전은 작게.':'30번 넘음: 마이너스예요. 따라 하지 마세요.'}`)}}
{const TH=[];for(const tf of['15m','1h','4h']){const E=(cf.evo||{})[tf];if(E&&Array.isArray(E.think))for(const t of E.think.slice(0,1))TH.push(`${({'15m':'15분','1h':'1시간','4h':'4시간'})[tf]}봉 ${t}`)}const md=(()=>{try{return mktExtra('BTCUSDT',[],'1h').days}catch(e){return 0}})();o.push(`[AI 생각: 이번 주 스스로 돌아본 것]\n${TH.length?TH.join('\n'):'아직 고칠 점을 못 찾았어요. 매일 다시 봐요.'}${md>=MKT_DAYS?'':`\n시장 데이터 ${md}/${MKT_DAYS}일 모임 (다 모이면 AI 매매법 재료로 저절로 들어가요)`}`)}{const KL=(cf.spkLog||[]).filter(x=>x.t>=wk);if(KL.length)o.push(`이번 주 급등·급락 알림: ${KL.length}번 (마지막: ${KL[KL.length-1].nm} ${KL[KL.length-1].pct>0?'+':''}${KL[KL.length-1].pct}%)`)}o.push('돈·주문과 상관없는 기록이에요.');return o.join('\n\n')};
/* 주간 성적 (12-28 점검: 12-27 첫 알림이 안 왔다고 함): 낮은 중요도(2)라 소리·팝업 없이 묻혔을 수 있고, 일요일 21~24시에 Termux가 쉬고 있었으면 아예 안 나갔어요. → 중요도 4, 놓친 주는 다음에 켜졌을 때 "늦게 보냄"으로 보내고, 4KB가 넘으면 나눠 보내요. */
const weekKey=()=>{const now=Date.now();for(let d=0;d<=7;d++){const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:tz,weekday:'short',hour:'numeric',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(now-d*864e5)).map(x=>[x.type,x.value]));if(p.weekday!=='Sun')continue;if(d===0&&+p.hour<21)continue;return{k:`${p.year}-${p.month}-${p.day}`,late:d>0||false}}return null};
const weekSend=async force=>{const w=weekKey();if(!force&&(!w||cf.weekSent2===w.k))return;if(!force&&w.late){const hh=+new Intl.DateTimeFormat('en-US',{timeZone:tz,hour:'numeric',hourCycle:'h23'}).format(new Date());const kh=+new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',hour:'numeric',hourCycle:'h23'}).format(new Date());if(kh<7||hh>=21)return /* 늦게 보내는 성적은 밤에 안 울리게 한국 시간 아침 7시~(대만) 밤 9시에만 (12-28) */}const tx=weekText(),parts=[];let cur='';for(const sec of tx.split('\n\n')){if(cur&&Buffer.byteLength(cur+'\n\n'+sec)>3500){parts.push(cur);cur=sec}else cur=cur?cur+'\n\n'+sec:sec}if(cur)parts.push(cur);let ok=true;for(let i=0;i<parts.length;i++){const t=`손익비 계산기 주간 성적${w&&w.late&&!force?' (늦게 보냄)':''}${parts.length>1?` (${i+1}/${parts.length})`:''}`;ok=(await push(t,parts[i],4,['bar_chart']))&&ok;if(i<parts.length-1)await wait(1500)}if(ok&&!force&&w){cf.weekSent2=w.k;cf.weekSent=w.k;saveCf();console.log(`  ${hm()} 주간 성적 보냄 (${parts.length}개)`)}else if(!ok)console.log('  주간 성적을 못 보냈어요. 다음에 다시 보내요.');if(force)console.log('\n[주간 성적 미리 보기]\n'+tx)};
if(items.some(it=>!sameLogic(it.logic)))console.log('\n주의: 학습 결과 중 지금 계산법과 다른 버전이 있어요. 학습을 다시 돌리는 걸 권해요.');
const list=W.map(it=>`${it.sym.replace(/USDT$/,'')} ${tfLabel[it.tf]}`);if(Wp.length)console.log(`\n자동 모의만 볼 것 ${Wp.length}개: ${Wp.map(it=>`${it.sym.replace(/USDT$/,'')} ${tfLabel[it.tf]}`).join(', ')}`);console.log(`\n알림 보낼 것 ${W.length}개: ${list.join(', ')||'없음'}\n각 캔들이 끝날 때마다 확인해요. 이 창을 닫거나 컴퓨터가 잠들면 알림이 멈춰요. 끝내려면 Ctrl+C.`);
const st=new Map(),due=new Map();
const FUC={};const fundNow=async sym=>{const c=FUC[sym];if(c&&Date.now()-c.at<30*60000)return c.v;let v=null;try{v=await fetchFunding(fetchFn,sym,Date.now()-120*864e5,a.host?[String(a.host)]:FHOSTS)}catch(e){}FUC[sym]={at:Date.now(),v};return v};
const FNG_C={};const fngNow=async()=>{if(FNG_C.at&&Date.now()-FNG_C.at<60*60000)return FNG_C.v;const v=await fetchFng(fetchFn,a['fng-url']?String(a['fng-url']):FNG_URL);FNG_C.at=Date.now();FNG_C.v=v;return v};
const BTC_C={};const btcNow=async()=>{if(BTC_C.at&&Date.now()-BTC_C.at<30*60000)return BTC_C.v;let v=null;try{v=await fetchLongWith(fetchFn,'BTCUSDT','1d',1,null,null,hosts)}catch(e){}BTC_C.at=Date.now();BTC_C.v=v;return v};
async function check(it){const tf=it.tf,TF=TF_MS[tf];const k=await fetchLongWith(fetchFn,it.sym,tf,3,null,null,hosts);{const f=await fundNow(it.sym);if(f)k.fund=f}if(!/^BTC/.test(it.sym)&&it.sym!=='PAXGUSDT'){const b=await btcNow();if(b)k.btc=b}if(it.sym!=='PAXGUSDT'){const g=await fngNow();if(g)k.fng=g}let htf=null;const ht=HTF[tf];if(ht){try{htf={tf:ht,k:await fetchLongWith(fetchFn,it.sym,ht,1,null,null,hosts)}}catch(e){}}
if(k.length<320)return null;const n=k.length-1,i=k[n].t+TF>Date.now()?n-1:n;const A=analyze(k,htf,tf);const rg=A.reg[i]||undefined;const P={};
for(const d of['L','S']){let p=pickSide(search(k,A,fee,d,{regime:rg}),A,i);const ls=it.sides&&it.sides[d];if(ls&&ls.ok){const lp=learnedPick(ls,A,i);const hf=!!(lp.holdBad||lp.holdThin);if(lp.state==='good')p=lp;else if(p.state==='good')p={...p,state:'thin',miss:true,holdFail:hf};else p={...p,holdFail:hf}}P[d]=p}
const v=verdict(P.L,P.S);return{v,P,k,A,i,n}}
function msg(it,r){const d=r.v.side,b=r.P[d].best,L=d==='L',e=r.k[r.n].c,atr0=r.A.atr[r.i];const lines=[];
if(b&&atr0){lines.push(b.rr>0&&!isFx(b.rr)?`손익비 1:${b.rr}`:rrTxt(b.rr,b.sk,d),`과거 승률 ${Math.round(b.te.wr*100)}% (확인 ${b.te.n}번) · 기대값 ${b.te.ev>=0?'+':''}${b.te.ev.toFixed(2)}R`)}
const op=orderPlan(r.k,r.A,r.i,b,d,it.tf,{cap:+a.cap||0,riskp:+(a.risk||1),fee,lev:Math.min(5,+a.lev||1)});lines.push(...orderLines(op,tfm,it.sym.replace(/USDT$/,'')));if(op){const U=it.sym.replace(/USDT$/,''),px=v=>{const x=Math.abs(v);return(+v).toFixed(x>=1000?1:x>=10?2:x>=1?4:6)},qs=op.qty>0?(/^(BTC|ETH)/.test(it.sym)?(Math.floor(op.qty/0.001+1e-9)*0.001).toFixed(3):/^XRP/.test(it.sym)?(Math.floor(op.qty/0.1+1e-9)*0.1).toFixed(1):String(+(+op.qty).toPrecision(6))):null;lines.push('',`[바이낸스에 옮길 숫자] ${SN[d]} ${Math.min(5,Math.max(1,+a.lev||1))}배 격리`,`지정가 ${px(op.lp??op.e)}`,`수량 ${qs||'계산기에서 확인'}${qs?' '+U:''}`,`손절가 ${px(op.s)}`,`익절가 ${px(op.t)}`);if(op.t1!=null)lines.push(`절반 익절 ${px(op.t1)}`);if(qs&&/^BTC/.test(it.sym)&&(+qs<0.001||+qs*(op.lp??op.e)<100))lines.push('이 수량은 바이낸스 BTC 선물 최소 주문(보통 0.001 BTC, 100 USDT)보다 작아서 주문이 안 될 수 있어요.');lines.push('')}if(!(+a.cap>0))lines.push('수량도 알림에 넣으려면 한 번만 --cap 원금USDT 를 붙여 켜세요. 다음부터 기억해요.');
lines.push(r.v.text);if(['15m','5m','1m'].includes(it.tf))lines.push(`${tfLabel[it.tf]}봉 신호라 주의하세요. 수수료와 잡음 영향이 커요.`);if(!L)lines.push('숏은 선물에서만 할 수 있어요.');lines.push('주문은 직접 하세요. 과거 결과라 앞으로를 보장하지 않아요.');return lines.join('\n')}
let hb=cf.hbDay||null,cnt=0,fails=0; /* 아침 점검 알림: 한국 시간 아침 7시 (사용자 12-28 "한국시간 기준 아침7시로"). 날짜를 기록 파일에 남겨서 새 버전으로 다시 켜져도 그날 알림을 빠뜨리지 않아요 */const kst=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Seoul',hour:'numeric',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return{h:+p.hour,day:`${p.year}-${p.month}-${p.day}`}};
if(await pushI(!FOCUS||Date.now()-(cf.startPushAt||0)>12*36e5,'손익비 계산기 감시 시작',W.length?`지켜볼 것: ${list.join(', ')}\n롱·숏 우세가 뜨면 바로 알려 드려요.`:`지금은 통과한 조건이 없어서 기다려요. ${rlDays}일마다 저절로 다시 학습해요.`,2,['eyes'])){cf.startPushAt=Date.now();saveCf();}if(FOCUS)console.log('  집중 모드: 검증된 자리·큰 급등락·큰 사건·아침 7시(한국 시간) 점검·주간 성적만 휴대폰에 알려요 (다 받으려면 --all-alerts).');let rlAt=Date.now();
for(;;){const now=Date.now();
for(const it of ALL){const key=it.sym+'|'+it.tf,TF=TF_MS[it.tf],slot=Math.floor((now-15000)/TF);if(due.get(key)===slot)continue;const watchOn=W.includes(it);
try{const r=await check(it);due.set(key,slot);fails=0;if(!r)continue;if(PAPER)try{paperStep(it,r)}catch(e){console.log('  자동 모의 오류: '+(e&&e.message))}if(!watchOn){console.log(`  ${hm()} ${it.sym.replace(/USDT$/,'')} ${tfLabel[it.tf]}봉: ${r.v.title} (자동 모의만)`);continue}const side=r.v.kind==='win'?r.v.side:null,prev=st.get(key);st.set(key,side);
const name=`${it.sym.replace(/USDT$/,'')} ${tfLabel[it.tf]}봉`;console.log(`  ${hm()} ${name}: ${r.v.title}`);
if(side&&prev!==side){cnt++;process.stdout.write('\x07');const title=`${name} ${SN[side]} 우세`;const body=msg(it,r);console.log('  >>> '+title+'\n      '+body.split('\n').join('\n      '));await push(title,body,5,[side==='L'?'chart_with_upwards_trend':'chart_with_downwards_trend'])}}
catch(e){fails++;console.log(`  ${hm()} ${it.sym} ${it.tf} 시세를 못 받았어요 (${e&&e.message||e}). 1분 뒤 다시 해요.`)}
await wait(400)}
if(SPK)try{await SPK.tick()}catch(e){console.log('  급등·급락 확인 오류: '+(e&&e.message))}
if(COL)try{await COL.tick()}catch(e){console.log('  시장 데이터 저장 오류: '+(e&&e.message))}
if(STW)try{await STW.tick()}catch(e){console.log('  매매법 확인 오류: '+(e&&e.message))}if(NW)try{await NW.tick()}catch(e){console.log('  뉴스 확인 오류: '+(e&&e.message))}if(AIW)try{await AIW.tick()}catch(e){console.log('  작은 AI 오류: '+(e&&e.message))}
try{const wn=!!a['weekly-now'];a['weekly-now']=false;await weekSend(wn)}catch(e){console.log('  주간 성적 오류: '+(e&&e.message))}
const KS=kst(),day=KS.day;if(KS.h>=7&&hb!==day){if(hb!==null||cf.hbDay==null){let hr='';try{hr='\n'+hlReport();fs.writeFileSync(conf,JSON.stringify(cf))}catch(e){}await push('손익비 계산기 감시 중',`어제부터 신호 ${cnt}번. 계속 지켜보고 있어요.${PAPER&&paperStats()?'\n'+paperStats():''}${hr}${globalThis.__rrcFP?'\n앱 연결 코드: '+globalThis.__rrcFP+' (앱에 이미 넣었으면 무시)':''}`,/확인 필요/.test(hr)?4:3,/확인 필요/.test(hr)?['warning']:['eyes']) /* 12-28: 중요도 1이면 소리·팝업 없이 묻혀서 3으로, 학습 확인 필요면 4 */}hb=day;cf.hbDay=day;saveCf();cnt=0}
if(a.once)return;if(rlOn&&Date.now()-rlAt>6*3600e3){rlAt=Date.now();{const its=readItems(inF);if(stale(its)){if(await relearn(why0(its)))relaunch()}}}if(autoUpd&&Date.now()-updAt>2*3600e3){updAt=Date.now();if(await selfUpdate(a,true)){await pushI(false,'손익비 계산기 새 버전','새 버전을 받아서 감시를 다시 켰어요.',2,['arrows_counterclockwise']);relaunch()}}await wait(60000-Date.now()%60000+500)}}

// 감시 모드에서 예상 못 한 오류가 나도 꺼지지 않고 1분 뒤 다시 켜요
const WATCH_ARG=process.argv.includes('--watch')&&!process.argv.includes('--once');
if(WATCH_ARG){process.on('unhandledRejection',e=>{console.log('  (무시하고 계속) 오류: '+(e&&e.message||e))});process.on('uncaughtException',e=>{console.log('  (무시하고 계속) 오류: '+(e&&e.message||e))})}
main().catch(e=>{console.log('\n멈췄어요: '+(e&&e.message||e)+(e&&e.bad?'':'\n인터넷 연결이나 바이낸스 접속을 확인해 주세요.'));process.exitCode=1;if(WATCH_ARG&&!(e&&e.bad)){console.log('감시 중이라 1분 뒤 다시 켜요.');setTimeout(()=>relaunch(),60000)}});
