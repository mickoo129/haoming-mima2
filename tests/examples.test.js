// 核對教材、筆記入面每個例子數字，拆出嚟係咪同例子講嘅組合一致：node tests/examples.test.js
globalThis.solarLunar=require('../js/vendor/solarlunar.min.js');
const E=require('../js/engine.js'), D=require('../js/data.js');
const NAME={}; for(const k in E.STARS) NAME[E.STARS[k].name]=k;
const stars=(num,kind='phone')=>E.bridgePairs(num,kind).map(p=>E.STARS[p.star].name);
const raw=(num)=>{const o=[];for(let i=0;i<num.length-1;i++){const x=E.PAIR[num.substr(i,2)];o.push(x?E.STARS[x.star].name:'?'+num.substr(i,2))}return o};
let bad=[];
function chk(tag,num,want){ // want: array of star names in order (adjacent subsequence)
  const s=stars(num); const ok = s.join(',').includes(want.join(','));
  if(!ok) bad.push(`${tag}：${num} 拆成 ${s.join('、')}，應有 ${want.join('＋')}`);
}
// 號碼清單
D.NUM_LISTS.forEach(L=>{const w=L.sub.split('＋');L.list.forEach(n=>chk(L.name+'('+L.sub+')',n,w));});
// 吉後凶
for(const key in D.JI_XIONG){const [a,b]=key.split('|');D.JI_XIONG[key][0].replace(/（.*）/,'').split('、').forEach(n=>chk('吉後凶 '+E.STARS[a].name+'＋'+E.STARS[b].name,n,[E.STARS[a].name,E.STARS[b].name]));}
// 崗位
D.ROLE.forEach(r=>{const w=r[1].split('＋');r[2].split('、').forEach(n=>chk('崗位 '+r[0],n,w));});
// 生天延
D.SHENGTIANYAN.forEach(n=>chk('生天延',n,['生氣','天醫','延年']));
// 筆記清單
chk('延年＋禍害 917',  '917',['延年','禍害']); D.NOTES.yanHuo.list.forEach(n=>chk('高能量延年＋禍害',n,['延年','禍害']));
D.NOTES.pianziWG.list.forEach(n=>{const s=stars(n);if(!(s.includes('五鬼')&&s.includes('禍害')))bad.push('騙子號五鬼＋禍害：'+n+' → '+s)});
D.NOTES.pianziJH.list.forEach(n=>{const s=stars(n);if(!(s.includes('絕命')&&s.includes('禍害')))bad.push('騙子號絕命＋禍害：'+n+' → '+s)});
D.NOTES.huoZeroTail.list.forEach(n=>{const p=E.bridgePairs(n,'phone');if(!(p.length===1&&p[0].rawStar==='huohai'&&p[0].has0))bad.push('禍害夾0：'+n)});
D.NOTES.sheng0.list.forEach(n=>{const x=E.PAIR[n.slice(0,2)];if(!x||x.star!=='shengqi')bad.push('生氣後0：'+n)});
['156','457','358','259'].forEach(n=>{const p=E.bridgePairs(n,'phone');if(!(p[0].rawStar==='liusha'))bad.push('六煞中有5：'+n)});
['612','169','473','692'].forEach(n=>{const s=stars(n);if(!(s.includes('六煞')&&s.includes('絕命')))bad.push('六煞＋絕命例：'+n+' → '+s)});
['712','217','698','896'].forEach(n=>{const s=stars(n);if(!(s.includes('絕命')&&s.includes('禍害')))bad.push('絕命＋禍害例：'+n+' → '+s)});
// 身份例子（教材）
[['2108',['五鬼','絕命']],['8102',['五鬼','絕命']],['2018',['五鬼','絕命']],['817',['五鬼','禍害']],['971',['五鬼','禍害']],['871',['延年','禍害']],['917',['延年','禍害']],['612',['六煞','絕命']],['691',['絕命','延年']],['819',['五鬼','延年']],['912',['延年','絕命']],['298',['六煞','禍害']],['609',['絕命']],['102',['絕命']],['199',['延年']],['678',['生氣','延年']],['934',['生氣','延年']],['826',['生氣','延年']],['341914',['延年','生氣']],['218',['五鬼','絕命']],['812',['五鬼','絕命']]].forEach(([n,w])=>{const s=stars(n);if(!w.every(x=>s.includes(x)))bad.push('身份／定律例：'+n+' 拆成 '+s+'，應有 '+w.join('＋'))});
// 定價
[['123',2,'凶'],['179',2,'凶'],['184',2,'凶'],['163',2,'凶']].forEach(([n])=>{const s=raw(n);if(!s.every(x=>['六煞','禍害','五鬼','絕命'].includes(x)))bad.push('定價四大凶星：'+n+' → '+s)});
['128','176','182','167'].forEach(n=>{const s=raw(n);if(!(['六煞','禍害','五鬼','絕命'].includes(s[0])&&s[1]==='生氣'))bad.push('定價凶＋生氣：'+n+' → '+s)});
['122','177','188','166'].forEach(n=>{const s=raw(n);if(!(['六煞','禍害','五鬼','絕命'].includes(s[0])&&s[1]==='伏位'))bad.push('定價凶＋伏位：'+n+' → '+s)});
// 黃表／筆記分值檔一致
[['絕命','12',100],['絕命','69',75],['絕命','48',50],['絕命','37',25]].forEach(([s,p,v])=>{if(E.PAIR[p].score!==v)bad.push('分值 '+p)});
// 手機尾號能量（筆記）
['16','74','38','29'].forEach(p=>{if(E.PAIR[p].star!=='liusha')bad.push('六煞尾號 '+p)});
['17','89','46','23'].forEach(p=>{if(E.PAIR[p].star!=='huohai')bad.push('禍害尾號 '+p)});
// 老師車牌例
const ex=[['14319',['生氣','延年','天醫','延年']],['27572',['天醫','天醫','天醫']],['14099',['生氣','天醫','天醫']]];
ex.forEach(([n,w])=>{const s=stars(n,'plate');if(s.join()!==w.join())bad.push('車牌例 '+n+' → '+s)});
// 疾病號：重度抑鬱例
console.log(bad.length?bad.join('\n'):'全部例子一致'); process.exit(bad.length?1:0);
