// 한국어 대사 목록: 게임 안의 한국어 문장을 모두 모아 kitchen/ko/phrases.json 으로
const {JSDOM}=require('jsdom');const fs=require('fs');
const dom=new JSDOM(fs.readFileSync(process.argv[2],'utf8'),{runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.org/kitchen/',beforeParse(w){w.Element.prototype.animate=function(){return {onfinish:null,cancel(){}}};w.Element.prototype.getAnimations=()=>[];}});
const g=s=>dom.window.eval(s);
setTimeout(()=>{g("D.lang='ko'");const out=new Set();const add=t=>{if(t!=null&&String(t).trim())out.add(String(t));};const K=g('KOT'),W=g('WORDS'),KOW=g('KOW');const en=k=>W[k][3];
 Object.values(g('KOSTR')).forEach(add);Object.values(KOW).forEach(add);add('한국어');
 for(let n=0;n<=200;n++){add(String(n));add(n+'원');add('모두 '+n+'원이에요');add('딱 '+n+'원');}
 add('동전으로 내요');add('고마워요');add('이렇게 사 주세요');add('엄마 심부름');add('그거 말고요');
 const foods=['tea','chicken','xlb','mangoice','sausage','tanghulu','pancake','milk','green','mango','berry','tomato','pepper','chili','banana','bamboo','carrot','leaf','fish','watermelon'];
 for(const a of foods){add(K('I want '+en(a)));add(K('The customer wants '+en(a)));add(K('Done! '+en(a)));add(K('Pour in the '+en(a)));}
 for(let lv=1;lv<=3;lv++)for(const id of g('PLACES.market.pool('+lv+')')){const [a,b]=id.split(':');add(K('I want '+en(a)+(b?' with '+en(b):'')));add(K('The customer wants '+en(a)));}
 for(const [a,bs] of [['tea',['milk','green','mango']],['chicken',['pepper','chili']],['tanghulu',['berry','tomato']],['mangoice',['mango']],['pancake',['egg']],['sausage',['garlic']]])for(const b of bs)add(K('I want '+en(a)+' with '+en(b)));
 for(const z of g('ZOOANI'))add(K('The '+en(z.k)+' wants '+en(z.food)));
 for(const x of ['swing','slide','seesaw','sandbox'])add(K('I want to play on the '+en(x)));
 for(let n=1;n<=6;n++)add(K('Push the swing '+n+' times'));
 const SH=['circle','triangle','square','heart','star','cross','hexagon'],CO=['red','yellow','blue','greenc','purple','orange'];
 for(const k of SH){add(K('Put the '+en(k)+' in'));for(const c of CO){add(K('Put the '+en(c)+' '+en(k)+' in'));add(KOW[c]+' '+KOW[k]);}}
 const V=g('VEH');for(const a of V){add(K('Drive the '+en(a)+' into the garage'));add(KOW[a]+'!');for(const b of V)if(a!==b)add(K('This is the '+en(a)+', not the '+en(b)));}
 for(let a=1;a<=9;a++){add(K('Start at '+a+' and count by '+a+'s'));add(K('Think again: '+a+', '+(a*2)+', '+(a*3)));for(let b=1;b<=9;b++){add(K(a+' times '+b+'. What is it?'));add(K(a+' times '+b+' is '+(a*b)+'!'));}}
 for(let n=1;n<=81;n++)add(K('In order! Next is '+n));
 const GK=g('GKEYS');for(const k of GK){for(let n=1;n<=6;n++)add(g(`goodsSay('${k}',${n})`));add(K("Mom didn't ask for "+g('GOODS')[k][1]));add(K("That's enough "+g('GOODS')[k][1]+'!'));add(K('Not that one. We need '+g('GOODS')[k][1]));add(KOW[k]+'를 사 오라고');}
 for(let h=1;h<=12;h++)for(let m=0;m<60;m+=5){const t=g(`timeWord(${h},${m})`);add(t.ko);const ex=g(`clockExplain(${h},${m})`);add(ex[2]);add('맞아요! '+ex[2]);}
 for(let h=1;h<=12;h++){add(K('The short hand goes to '+h+'. Look at the glowing numbers!'));for(let m=1;m<=12;m++)add(K('The short hand goes to '+h+', the long hand to '+m+'. Look at the glowing numbers!'));}
 add(K('Look where the short blue hand points.'));add(K('Look where the short blue hand points. And the long red hand?'));
 // 낱말 + 시각 (sayTime pre)
 for(const d of g('DAY'))add(K(W[d[0]][3]));
 // 코드 안의 한국어 문장 (L·sayL 세 번째 말, 배우기 설명, 글자 등)
 const src=[...dom.window.document.querySelectorAll('script')].map(x=>x.textContent).join('\n').replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'');for(const m of src.matchAll(/'([^'\\\n<>{}]*[가-힣][^'\\\n<>{}]*)'/g)){const t=m[1];if(t===t.trim()&&!/^[a-z]+:/.test(t)&&!/[;=()]/.test(t)&&!/^[.,:!?]/.test(t)&&(t.length>=3||/^[가-힣]$/.test(t)))add(t);}
 const arr=[...out].filter(t=>/[가-힣0-9]/.test(t));
 const H=s=>{let h=0x811c9dc5;for(const c of new TextEncoder().encode(s)){h^=c;h=Math.imul(h,0x01000193)>>>0;}return ('0000000'+h.toString(16)).slice(-8);};
 const key=t=>t.trim().replace(/\s+/g,' ').replace(/[.,!?:…~]+$/,'').trim();
 const P={};for(const t of arr){const k=key(t);if(!k)continue;P[H(k)]=k;
   for(const c of k.split(/(?<=[.!?:,])\s+/)){const kc=key(c);if(kc)P[H(kc)]=kc;}}
 fs.writeFileSync(process.argv[3],JSON.stringify(P,null,0));console.log('phrases',Object.keys(P).length,'chars',Object.values(P).join('').length);process.exit(0);},400);
