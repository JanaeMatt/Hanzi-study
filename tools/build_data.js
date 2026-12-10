// Builds data/*.json for the app. Needs: parsed PDFs (wik_words.json, top_chars.json),
// src/*.json|tsv, extract_dictionary.js output (dict.json), chinese-lexicon, opencc-js, animCJK.
const fs=require('fs'),path=require('path');
const L=require('chinese-lexicon');const OpenCC=require('opencc-js');
const conv=OpenCC.Converter({from:'cn',to:'twp'});
const OUT=path.join(__dirname,'..','data')+'/';const SRC=path.join(__dirname,'src')+'/',SD=path.join(__dirname,'source-data')+'/';
const J=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const wik=J(SD+'wik_words.json'),top=J(SD+'top_chars.json'),topics0=J(SRC+'topics.json'),stories=J(SRC+'stories.json'),dict15=J(SD+'dict_top15000.json');

// ---- topics: base file + additions from topics_extra.txt
const GROUPS={greetings:'People & society',family:'People & society',numbers:'Time',food:'Everyday life',places:'Everyday life',feelings:'People & society',hobbies:'Everyday life',daily:'Everyday life',weather:'Everyday life',body:'Everyday life',school:'Everyday life',describing:'Language basics'};
const topics=topics0.map(t=>({...t,group:GROUPS[t.id]||'Everyday life',phr:[]}));
{let cur=null;for(const raw of fs.readFileSync(SRC+'topics_extra.txt','utf8').split('\n')){const l=raw.trim();if(!l||l[0]==='#'&&l[1]!=='#')continue;
  if(l.startsWith('## ')){const f=l.slice(3).split('|').map(x=>x.trim());cur=topics.find(t=>t.id===f[0]);if(!cur){cur={id:f[0],name:f[1],zh:f[2],group:f[3]||'Everyday life',words:[],phr:[]};topics.push(cur)}}
  else if(l.startsWith('w ')&&cur){for(const w of l.slice(2).split(/\s+/)){if(w&&!cur.words.includes(w))cur.words.push(w)}}
  else if(l.startsWith('p ')&&cur){const [zh,en]=l.slice(2).split(' = ');if(zh&&en)cur.phr.push([zh.trim(),en.trim()])}}}
const ex=fs.readFileSync(SRC+'examples.tsv','utf8').trim().split('\n').map(l=>l.split('\t'));
const clean=s=>(s||'').replace(/​/g,'');
const badDef=/^(surname|(old |archaic |ancient )?variant of|archaic|erhua|abbr\. for|see |CL:)/i;
const cache={};
function entry(trad){ // best lexicon entry for a traditional word
  if(trad in cache)return cache[trad];
  let es=L.getEntries(trad).filter(e=>e.trad===trad&&e.pinyin&&!/^[A-Z]/.test(e.pinyin)&&e.definitions.length&&!badDef.test(e.definitions[0]));
  es.sort((a,b)=>((b.statistics.pinyinFrequency||0)-(a.statistics.pinyinFrequency||0))||(b.boost-a.boost));
  if(!es.length)es=L.getEntries(trad).filter(e=>e.trad===trad&&e.pinyin&&e.definitions.length&&!badDef.test(e.definitions[0]));
  return cache[trad]=es[0]||null;
}
const defs=e=>e?e.definitions.filter(d=>!/^CL:|^(see|variant of|old variant of|also written)/i.test(d)).slice(0,3):[];
const shortG=m=>{const parts=m.split(/,\s*/);let out='';for(const p of parts){if((out+', '+p).length>52&&out)break;out=out?out+', '+p:p;if(out.split(', ').length>=3)break}return out};
// ---- words (Wiktionary list)
const fixP={'嗎':['ma','(yes/no question particle)']};
const words=wik.map(r=>{const e=entry(r.t);let m=r.m||defs(e).join(', ')||'';
  if(/^m\.\[|^\[[^\]]*\]$/.test(m))m=(m.startsWith('[')?m+' ':'')+defs(e).join(', ');
  if(fixP[r.t]){r={...r,p:fixP[r.t][0]};m=fixP[r.t][1]}
  return{r:r.rank,t:r.t,s:r.s===r.t?'':r.s,p:r.p,m,g:shortG(m),h:e&&e.statistics.hskLevel>0&&e.statistics.hskLevel<7?e.statistics.hskLevel:0}});
const wmap={};words.forEach(w=>{if(!wmap[w.t])wmap[w.t]=w});
// ---- characters (top-1000 list, simplified -> traditional)
const s2t={};wik.forEach(r=>{if([...r.t].length===1&&r.s!==r.t&&!s2t[r.s])s2t[r.s]=r.t});
const chars=top.map(c=>{
  let t=s2t[c.s]||conv(c.s);const e=entry(t)||entry(c.s);
  const pys=c.p.split(/,\s*/);let m=c.m;if(/…$/.test(m)||!m)m=(defs(e)[0]||m.replace('…',''));
  const et=e&&(e.tradEtymology||e.simpEtymology);
  return{r:c.rank,t,s:t===c.s?'':c.s,p:pys,m,h:e&&e.statistics.hskLevel>0&&e.statistics.hskLevel<7?e.statistics.hskLevel:0,
    et:et&&et.notes&&et.notes!=='Origin unclear.'?{n:et.notes,d:et.definition||''}:null}});
const cmap={};chars.forEach(c=>cmap[c.t]=c);
// ---- segmentation
const known=new Set([...Object.keys(dict15),...words.map(w=>w.t),...chars.map(c=>c.t),...topics.flatMap(t=>t.words)]);
const has=w=>known.has(w)||(w.length>1&&!!entry(w));
function seg(text){const out=[];let i=0;const cs=[...text];while(i<cs.length){
  if(!/[一-鿿]/.test(cs[i])){let j=i;while(j<cs.length&&!/[一-鿿]/.test(cs[j]))j++;out.push(cs.slice(i,j).join(''));i=j;continue}
  let n=Math.min(5,cs.length-i);while(n>1&&!has(cs.slice(i,i+n).join('')))n--;out.push(cs.slice(i,i+n).join(''));i+=n}return out}
const manualP={'得':'de','地':'de','著':'zhe','了':'le','的':'de','還':'hái','都':'dōu','裡':'lǐ','好':'hǎo','什麼':'shénme','為':'wèi','會':'huì','要':'yào','和':'hé','中':'zhōng','長':'cháng','行':'xíng','上':'shàng','下':'xià','發':'fā','看':'kàn','把':'bǎ','不':'bù','一':'yī','數':'shù','少':'shǎo','還是':'háishi','沒':'méi','覺得':'juéde','知道':'zhīdào','那':'nà','這':'zhè','個':'gè','多':'duō','大':'dà','正':'zhèng','種':'zhǒng','期':'qī','便宜':'piányi','重':'zhòng','相':'xiāng','樂':'lè','教':'jiào','調':'diào','倒':'dào','假':'jiǎ','空':'kōng','拿':'ná'};
const manualW={'中文':['zhōngwén','Chinese (language)',''],'英文':['yīngwén','English (language)',''],'畫畫':['huàhuà','to draw, to paint','画画'],
'兩百':['liǎngbǎi','two hundred','两百'],'初次見面':['chūcì jiànmiàn','meeting for the first time','初次见面'],'請多指教':['qǐng duō zhǐjiào','pleased to meet you (lit. please advise me)','请多指教'],'見到你很高興':['jiàndào nǐ hěn gāoxìng','nice to meet you','见到你很高兴'],'回頭見':['huítóu jiàn','see you later','回头见'],'待會見':['dāihuì jiàn','see you in a bit','待会见'],'兄弟姐妹':['xiōngdì jiěmèi','siblings','兄弟姐妹'],'一千':['yīqiān','one thousand',''],'電話號碼':['diànhuà hàomǎ','phone number','电话号码'],'滷肉飯':['lǔròufàn','braised pork rice','卤肉饭'],'彈鋼琴':['tán gāngqín','to play the piano','弹钢琴'],'流鼻水':['liú bíshuǐ','runny nose',''],'每個月':['měi ge yuè','every month','每个月'],'很少':['hěn shǎo','rarely, very few',''],'這週':['zhè zhōu','this week','这周'],'上週':['shàng zhōu','last week','上周'],'還沒':['hái méi','not yet','还没'],'換貨':['huànhuò','to exchange goods','换货'],'陽台':['yángtái','balcony','阳台'],'鍋子':['guōzi','pot, pan','锅子'],'洗衣服':['xǐ yīfu','to wash clothes',''],'倒垃圾':['dào lājī','to take out the trash',''],'公車站':['gōngchēzhàn','bus stop','公车站'],'捷運站':['jiéyùnzhàn','MRT station','捷运站'],'單人房':['dānrénfáng','single room','单人房'],'直走':['zhízǒu','to go straight',''],'辛苦了':['xīnkǔ le','thank you for your hard work',''],'請坐':['qǐng zuò','please sit down','请坐'],'台灣人':['táiwānrén','Taiwanese person','台湾人'],'請勿':['qǐngwù','please do not','请勿'],'營業中':['yíngyè zhōng','open for business','营业中'],'休息中':['xiūxí zhōng','closed for a break',''],'禁菸':['jìnyān','no smoking','禁烟'],'緊急出口':['jǐnjí chūkǒu','emergency exit','紧急出口'],'售票':['shòupiào','ticket sales',''],'對啊':['duì a','yes, right','对啊'],'是嗎':['shì ma','is that so?','是吗'],'好吧':['hǎo ba','okay then',''],'不懂':['bù dǒng','to not understand',''],'截止日期':['jiézhǐ rìqī','deadline','截止日期']};
function info(w){ // [pinyin, gloss, simp]
  if(manualW[w])return manualW[w];
  if(wmap[w]&&!manualP[w])return[wmap[w].p,wmap[w].g,wmap[w].s];
  const e=entry(w);const c=cmap[w];
  const p=manualP[w]||(wmap[w]&&wmap[w].p)||(c&&c.p[0])||(e&&clean(e.pinyin))||'';
  const g=(wmap[w]&&wmap[w].g)||(c&&c.m)||defs(e).join('; ')||'';
  const s=(wmap[w]&&wmap[w].s)||(e&&e.simp!==w?e.simp:'')||(c&&c.s)||'';
  return[clean(p).replace(/\s+/g,''),g,s];
}
const tokenize=text=>seg(text).map(w=>{if(!/[一-鿿]/.test(w))return[w];const[p,g,s]=info(w);return[w,p,g,s]});
// ---- examples
const examples={};const unknownTok=new Set();
for(const[w,t,en] of ex){const tok=tokenize(t);tok.forEach(x=>{if(x[1]===''||x[1]===undefined&&/[一-鿿]/.test(x[0]))unknownTok.add(x[0])});(examples[w]=examples[w]||[]).push({t,en,k:tok})}
const st=stories.map(s=>({...s,lines:s.lines.map(l=>({...l,k:tokenize(l.t)}))}));
st.forEach(s=>s.lines.forEach(l=>l.k.forEach(x=>{if(x[1]!==undefined&&x[1]==='')unknownTok.add(x[0])})));
// ---- topics resolved
const GORDER=['Time','Everyday life','People & society','Language basics'];
const topicOut=topics.map(t=>{const seenW=new Set(),ws=[];for(const w of t.words){if(seenW.has(w))continue;seenW.add(w);const[p,g,s]=info(w);if(!p){unknownTok.add('TOPIC:'+t.id+':'+w);continue}ws.push({t:w,s,p,g,r:wmap[w]?wmap[w].r:0})}
  const seenP=new Set(),ph=[];for(const[zh,en] of t.phr){if(seenP.has(zh))continue;seenP.add(zh);const k=tokenize(zh);k.forEach(x=>{if(x.length>1&&!x[1])unknownTok.add('PHRASE:'+t.id+':'+x[0])});ph.push({t:zh,en,p:k.map(x=>x.length>1?x[1]:x[0]).join(' ').replace(/\s+([，。？！：、,.?!])/g,'$1'),k})}
  return{id:t.id,name:t.name,zh:t.zh,group:t.group,words:ws,phrases:ph}}).sort((a,b)=>GORDER.indexOf(a.group)-GORDER.indexOf(b.group));
// ---- strokes
const hant={};for(const l of fs.readFileSync(path.join(__dirname,'animCJK','graphicsZhHant.txt'),'utf8').split('\n')){if(!l)continue;const d=JSON.parse(l);hant[d.character]=d}
const need=[];const seen=new Set();const add=c=>{if(/[一-鿿]/.test(c)&&!seen.has(c)){seen.add(c);need.push(c)}};
chars.forEach(c=>add(c.t));
const allText=[...words.map(w=>w.t),...topicOut.flatMap(t=>t.words.map(w=>w.t)),...topicOut.flatMap(t=>t.phrases.map(p=>p.t)),...ex.map(e=>e[1]),...st.flatMap(s=>s.lines.map(l=>l.t))].join('');
[...allText].forEach(add);
// extra frequent characters for the sentence tool
Object.keys(dict15).filter(k=>[...k].length===1).forEach(add);
for(const l of fs.readFileSync(path.join(__dirname,'animCJK','graphicsZhHans.txt'),'utf8').split('\n')){if(!l)continue;const d=JSON.parse(l);if(!hant[d.character])hant[d.character]=d}
const missing=need.filter(c=>!hant[c]);
const have=need.filter(c=>hant[c]);
const shardOf={};const SH=120;
for(let i=0;i<have.length;i+=SH){const o={};have.slice(i,i+SH).forEach(c=>{o[c]={s:hant[c].strokes,m:hant[c].medians};shardOf[c]=i/SH});fs.writeFileSync(OUT+`strokes/s${i/SH}.json`,JSON.stringify(o))}
// ---- radicals and characters outside the top 1000
const RAD={};for(const l of fs.readFileSync(path.join(__dirname,'animCJK','dictionaryZhHant.txt'),'utf8').split('\n')){if(!l)continue;const d=JSON.parse(l);if(d.radical){const m=d.radical.match(/\((.)\)/);RAD[d.character]=m?m[1]:d.radical}}
const extraChars=[];const hasC=new Set(chars.map(c=>c.t));
for(const c of [...allText]){if(!isHanC(c)||hasC.has(c))continue;hasC.add(c);const e=entry(c);if(!e)continue;const et=e.tradEtymology||e.simpEtymology;
  extraChars.push({t:c,s:e.simp!==c?e.simp:'',p:[clean(e.pinyin)],m:defs(e)[0]||'',h:e.statistics.hskLevel>0&&e.statistics.hskLevel<7?e.statistics.hskLevel:0,et:et&&et.notes&&et.notes!=='Origin unclear.'?{n:et.notes,d:et.definition||''}:null,n:hant[c]?hant[c].strokes.length:0,sh:shardOf[c],rad:RAD[c]||'',r:0})}
function isHanC(c){return /[\u4e00-\u9fff]/.test(c)}
fs.writeFileSync(OUT+'chars_extra.json',JSON.stringify(extraChars));
// ---- browser dictionary
const dictOut={};for(const[k,v] of Object.entries(dict15)){dictOut[k]=[v[0],v[1].replace(/​/g,''),(v[2]||'').slice(0,60)]}
for(const w of words)dictOut[w.t]=[w.s,w.p,w.g];
for(const c of chars)dictOut[c.t]=[c.s,c.p[0],c.m.slice(0,60)];
for(const t of topicOut)for(const w of t.words)dictOut[w.t]=[w.s,w.p,w.g];
// words count by sentence
fs.writeFileSync(OUT+'words.json',JSON.stringify(words));fs.writeFileSync(OUT+'chars.json',JSON.stringify(chars.map(c=>({...c,n:hant[c.t]?hant[c.t].strokes.length:0,sh:shardOf[c.t],rad:RAD[c.t]||''}))));
fs.writeFileSync(OUT+'topics.json',JSON.stringify(topicOut));fs.writeFileSync(OUT+'examples.json',JSON.stringify(examples));fs.writeFileSync(OUT+'stories.json',JSON.stringify(st));
fs.writeFileSync(OUT+'dict.json',JSON.stringify(dictOut));fs.writeFileSync(OUT+'strokemap.json',JSON.stringify(shardOf));
console.log({extraChars:extraChars.length,topicWords:topicOut.reduce((n,t)=>n+t.words.length,0),phrases:topicOut.reduce((n,t)=>n+t.phrases.length,0),words:words.length,chars:chars.length,topics:topicOut.length,exWords:Object.keys(examples).length,strokesHave:have.length,missingStrokes:missing.join(''),unknown:[...unknownTok]});
console.log('emptyMeaning words',words.filter(w=>!w.m).map(w=>w.t).join(' '));
console.log('chars no strokes',chars.filter(c=>!hant[c.t]).map(c=>c.t).join(''));
