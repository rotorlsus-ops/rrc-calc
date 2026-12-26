// preload: record every say() text with its language, write to $REC on exit
const fs=require('fs');const jsdom=require('jsdom');const Orig=jsdom.JSDOM;const wins=[];
class R extends Orig{constructor(...a){super(...a);const w=this.window;try{w.eval("window.__SAID=new Set();(function(){const s0=say;say=function(t){try{if(t!=null&&String(t).trim())__SAID.add(D.lang+'\\t'+String(t));}catch(e){}return s0.apply(this,arguments);};})();");wins.push(w);}catch(e){}}}
jsdom.JSDOM=R;process.on('exit',()=>{try{const all=new Set();for(const w of wins)for(const x of w.__SAID)all.add(x);fs.writeFileSync(process.env.REC,[...all].join('\n'));}catch(e){}});
