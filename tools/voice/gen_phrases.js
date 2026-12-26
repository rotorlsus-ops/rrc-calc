// 중국어·영어 대사 목록 → kitchen/zh/phrases.json, kitchen/en/phrases.json (아이폰용 음성 파일)
// 사용: node genzhen.js game.html outdir [기록된 say 파일들...]
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(process.argv[2],'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.org/kitchen/',beforeParse(w){w.Element.prototype.animate=function(){return {onfinish:null,cancel(){}}};w.Element.prototype.getAnimations=()=>[];}});
const g=s=>dom.window.eval(s);
setTimeout(()=>{const OUT={zh:new Set(),en:new Set()};const A=(lg,t)=>{if(t!=null&&String(t).trim())OUT[lg].add(String(t));};const Z=t=>A('zh',t),E=t=>A('en',t);
 const W=g('WORDS');const z=k=>W[k][0],e=k=>W[k][3];
 for(const k in W){Z(W[k][0]);E(W[k][3]);}
 Z('中文');E('English');
 for(const k in W){Z('客人要'+z(k));Z('客人要'+z(k)+'喔');E('The customer wants '+e(k));Z('把'+z(k)+'倒進杯子');E('Pour in the '+e(k));Z('完成了！'+z(k));E('Done! '+e(k));}
 for(let n=1;n<=9;n++){Z('推'+g('numZh('+n+')')+'下鞦韆');E('Push the swing '+n+' times');}
 // 기록된 대사 (자동 놀이 중 실제로 말한 것)
 for(const f of process.argv.slice(4)){if(!fs.existsSync(f))continue;for(const line of fs.readFileSync(f,'utf8').split('\n')){const i=line.indexOf('\t');if(i<0)continue;const lg=line.slice(0,i);if(lg==='zh'||lg==='en')A(lg,line.slice(i+1));}}
 // 코드 안의 '중국어','English' 짝
 const src=[...dom.window.document.querySelectorAll('script')].map(x=>x.textContent).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
 const S="'((?:[^'\\\\\\n]|\\\\.)*)'";const un=s=>s.replace(/\\(.)/g,'$1');
 for(const m of src.matchAll(new RegExp(S+'\\s*,\\s*'+S,'g'))){const a=un(m[1]),b=un(m[2]);if(/[\u4e00-\u9fff]/.test(a)&&!/[<>{}]/.test(a)&&/[A-Za-z]{2}/.test(b)&&!/[<>{}\u4e00-\u9fff]/.test(b)&&/\s|[.!?]$/.test(b)){Z(a);E(b);}}
 // 짜 맞춘 대사
 const foods=['tea','chicken','xlb','mangoice','sausage','tanghulu','pancake'];
 for(let lv=1;lv<=3;lv++)for(const id of g('PLACES.market.pool('+lv+')')){const [a,b]=id.split(':');Z('我要'+z(a)+(b?'，要'+z(b):''));E('I want '+e(a)+(b?' with '+e(b):''));Z('客人要'+z(a)+'喔');E('The customer wants '+e(a));Z('完成了！'+z(a));E('Done! '+e(a));}
 for(const a of g('ZOOANI')){Z(z(a.k)+'想吃'+z(a.food));E('The '+e(a.k)+' wants '+e(a.food));Z('我想吃'+z(a.food));E('I want '+e(a.food));}
 for(const x of ['swing','slide','seesaw','sandbox'])if(W[x]){Z('我想玩'+z(x));E('I want to play on the '+e(x));}
 const SH=['circle','triangle','square','heart','star','cross','hexagon'],CO=['red','yellow','blue','greenc','purple','orange'];
 for(const k of SH){if(!W[k])continue;Z('把'+z(k)+'放進去');E('Put the '+e(k)+' in');for(const c of CO){if(!W[c])continue;Z('把'+z(c)+'的'+z(k)+'放進去');E('Put the '+e(c)+' '+e(k)+' in');Z(z(c)+'的'+z(k));E(e(c)+' '+e(k));}}
 const V=g('VEH');for(const a of V){Z('把'+z(a)+'開進車庫');E('Drive the '+e(a)+' into the garage');Z(z(a)+'！');E('The '+e(a)+'!');for(const b of V)if(a!==b){Z('這是'+z(a)+'，不是'+z(b)+'喔');E('This is the '+e(a)+', not the '+e(b));}}
 for(let n=1;n<=99;n++){Z(g('numZh('+n+')'));E(String(n));}
 for(let a=1;a<=9;a++){Z('從'+a+'開始，一次跳'+a);E('Start at '+a+' and count by '+a+'s');Z('再想一想：'+a+'、'+(a*2)+'、'+(a*3));E('Think again: '+a+', '+(a*2)+', '+(a*3));
   for(let b=1;b<=9;b++){Z(a+'乘以'+b+'等於多少？');E(a+' times '+b+'. What is it?');Z(g('rhymeZh('+a+','+b+')')+'！'+a+'乘以'+b+'等於'+(a*b));E(a+' times '+b+' is '+(a*b)+'!');}}
 for(let n=1;n<=81;n++){Z('照順序，下一個是'+n);E('In order! Next is '+n);}
 for(let n=1;n<=99;n++){const nz=g('numZh('+n+')');Z(nz+'元');Z(n+'元');E(n+' dollars');E(n+' dollar');Z('一共'+n+'元');E('The total is '+n+' dollars');Z('剛好'+n+'元');E('Exactly '+n+' dollars');}
 Z('用硬幣付錢');E('Pay with coins');Z('謝謝光臨');E('Thank you');
 const GK=g('GKEYS'),GO=g('GOODS');
 for(const lg of ['zh','en']){g("D.lang='"+lg+"'");for(const k of GK){for(let n=1;n<=6;n++){const t=g(`goodsSay('${k}',${n})`);A(lg,t);A(lg,lg==='zh'?'請買'+t:'please buy '+t);A(lg,lg==='zh'?'還有'+t:'and '+t);}}}
 Z('媽媽說');E('Mom says');
 for(const k of GK){Z('媽媽沒有要'+z(k)+'喔');E("Mom didn't ask for "+GO[k][1]);}
 for(let h=1;h<=12;h++)for(let m=0;m<60;m+=5){const t=g(`timeWord(${h},${m})`);Z(t.zh);E(t.enSay);const ex=g(`clockExplain(${h},${m})`);Z(ex[0]);E(ex[1]);Z('答對了！'+ex[0]);E('Right! '+ex[1]);
   Z('撥到'+t.zh);E('Set the clock to '+t.enSay);}
 for(const d of g('DAY')){Z(z(d[0])+'，現在幾點？');E(e(d[0])+'. What time is it?');}
 for(let h=1;h<=12;h++){Z(`短針要指到${h}。看發亮的數字！`);E(`The short hand goes to ${h}. Look at the glowing numbers!`);for(let mm=1;mm<=12;mm++){Z(`短針要指到${h}，長針要指到${mm}。看發亮的數字！`);E(`The short hand goes to ${h}, the long hand to ${mm}. Look at the glowing numbers!`);}}
 const ZS=g('ZYSAY');for(const k in ZS)Z(ZS[k]);for(const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')E(c);
 const H=s=>{let h=0x811c9dc5;for(const c of new TextEncoder().encode(s)){h^=c;h=Math.imul(h,0x01000193)>>>0;}return ('0000000'+h.toString(16)).slice(-8);};
 const key=t=>t.trim().replace(/\s+/g,' ').replace(/[.,!?:…~。！？，：、]+$/,'').trim();
 for(const lg of ['zh','en']){const P={};const sp=lg==='zh'?/(?<=[。！？，：、.!?:,])\s*/:/(?<=[.!?:,])\s+/;
   for(const t of OUT[lg]){if(/[<>{}]/.test(t))continue;if(lg==='en'&&/[\u3100-\u9fff]/.test(t))continue;if(lg==='zh'&&!/[\u4e00-\u9fff0-9]/.test(t))continue;const k=key(t);if(!k)continue;P[H(k)]=k;for(const c of k.split(sp)){const kc=key(c);if(kc)P[H(kc)]=kc;}}
   fs.mkdirSync(process.argv[3]+'/'+lg,{recursive:true});fs.writeFileSync(process.argv[3]+'/'+lg+'/phrases.json',JSON.stringify(P));console.log(lg,'phrases',Object.keys(P).length,'chars',Object.values(P).join('').length);}
 process.exit(0);},400);
