const L=require('chinese-lexicon');
const fs=require('fs');
const P=require('path').dirname(require.resolve('chinese-lexicon'))+'/statistics/';
const mw=require(P+'movieWordFrequency.js').movieWordFrequencies, bw=require(P+'bookWordFrequency.js').bookWordFrequencies;
const mc=require(P+'movieCharFrequency.js'), bc=require(P+'bookCharFrequency.js');
const sum=o=>Object.values(o).reduce((a,x)=>a+(+x.count||0),0);
const T={mw:sum(mw),bw:sum(bw),mc:sum(mc),bc:sum(bc)};
const score=(w,m,b,tm,tb)=>((m[w]?+m[w].count:0)/tm+(b[w]?+b[w].count:0)/tb)/2;
const wScore=w=>score(w,mw,bw,T.mw,T.bw), cScore=c=>score(c,mc,bc,T.mc,T.bc);
const pref={'后':'後','发':'發','里':'裡','么':'麼'};const _unused={'后':'後','发':'發','里':'裡','台':'臺','干':'幹','只':'只','么':'麼','钟':'鐘','复':'復','占':'佔','系':'係','范':'範','制':'製','云':'雲','松':'鬆','面':'面','表':'表','获':'獲','价':'價','据':'據','采':'採','准':'準','历':'歷','听':'聽','并':'並','谷':'穀'};
function pick(simp){
  let es=L.getEntries(simp).filter(e=>e.simp===simp&&e.pinyin&&!/^[A-Z]/.test(e.pinyin)&&e.definitions&&e.definitions.length&&!/^(surname|(old |archaic |ancient )?variant of|archaic|erhua|abbr\. for|see )/i.test(e.definitions[0]));
  if(!es.length)return null;
  const want=pref[simp]||conv(simp);{const p=es.filter(e=>e.trad===want);if(p.length)es=p}
  es.sort((a,b)=>((b.statistics.pinyinFrequency||0)-(a.statistics.pinyinFrequency||0))||(b.boost-a.boost));
  return es[0];
}
const OpenCC=require('opencc-js');const conv=OpenCC.Converter({from:'cn',to:'twp'});
const clean=d=>d.filter(x=>!/^CL:|^\(.*classifier/i.test(x)&&!/^(see|variant of|old variant of|also written|erhua variant)/i.test(x)).slice(0,3);
const man={'啊':'ah (particle)','吧':'(suggestion particle)','呢':'(particle: and you? / still)','嗎':'(yes/no question particle)','了':'(completed action particle)','的':"('s, of; modifier particle)",'得':'(complement particle) / to get','著':'(ongoing action particle)','地':'(adverb particle) / ground','們':'(plural for people)','麼':'(question word part)','呀':'ah (particle)','哦':'oh (particle)','嘛':'(emphasis particle)','啦':'(了+啊 particle)'};
function rec(simp,e){
  const g=man[e.trad]||L.getGloss(e.trad,e.pinyin);
  return{t:e.trad,s:e.simp===e.trad?'':e.simp,p:e.pinyin.replace(/\u200b/g,''),g:g&&g!==e.trad?g:clean(e.definitions)[0],d:clean(e.definitions),h:e.statistics.hskLevel>0&&e.statistics.hskLevel<7?e.statistics.hskLevel:0};
}
// characters
const cs=[...new Set([...Object.keys(mc),...Object.keys(bc)])].filter(c=>[...c].length===1).sort((a,b)=>cScore(b)-cScore(a));
const chars=[];for(const c of cs){if(chars.length>=500)break;const e=pick(c);if(!e)continue;if(/[a-zA-Z0-9]/.test(c))continue;const r=rec(c,e);const et=e.tradEtymology||e.simpEtymology;r.et=et?{n:et.notes||'',def:et.definition||'',c:(et.components||[]).map(x=>x.character||x.char||'')}:null;
 const alts=L.getEntries(c).filter(x=>x.simp===c&&x.trad!==e.trad).map(x=>x.trad);r.alt=[...new Set(alts)];chars.push(r)}
// words
const ws=[...new Set([...Object.keys(mw),...Object.keys(bw)])].filter(w=>/^[一-鿿]+$/.test(w)&&w.length<=4);
const scored=ws.map(w=>[w,wScore(w)]).sort((a,b)=>b[1]-a[1]);
const words=[],dict={};let n=0;
for(const [w] of scored){const e=pick(w);if(!e)continue;n++;const r=rec(w,e);if(words.length<1000)words.push(r);if(n<=15000)dict[r.t]=[r.s,r.p,r.g||''];}
for(const c of chars){if(!dict[c.t])dict[c.t]=[c.s,c.p,c.g||'']}
fs.writeFileSync('chars.json',JSON.stringify(chars));fs.writeFileSync('words.json',JSON.stringify(words));fs.writeFileSync('dict.json',JSON.stringify(dict));
console.log(chars.slice(0,60).map(c=>c.t).join(''));console.log(words.slice(0,60).map(c=>c.t).join(' '));
console.log(chars.length,words.length,Object.keys(dict).length);
console.log(JSON.stringify(chars[7]),JSON.stringify(words[40]));
