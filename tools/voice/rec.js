// preload: record every say() text with its language, write to $REC on exit
const Module=require('module');const fs=require('fs');const jsdom=require('jsdom');const Orig=jsdom.JSDOM;const said=new Set();
class R extends Orig{constructor(...a){super(...a);const w=this.window;try{const s=w.say;if(typeof s==='function'){w.say=function(t){try{if(t!=null&&String(t).trim())said.add(w.D.lang+'\t'+String(t));}catch(e){}return s.apply(this,arguments);};}}catch(e){}}}
jsdom.JSDOM=R;process.on('exit',()=>{try{fs.writeFileSync(process.env.REC,[...said].join('\n'));}catch(e){}});
