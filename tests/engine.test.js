// 用老師同學員確認過嘅例子核對計算核心：node tests/engine.test.js
globalThis.self = globalThis;
globalThis.solarLunar = require('../js/vendor/solarlunar.min.js');
const E = require('../js/engine.js');
let fail = 0;
function eq(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fail++;
  console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : `\n   got:  ${JSON.stringify(got)}\n   want: ${JSON.stringify(want)}`));
}
const names = r => r.pairs.map(p => E.STARS[p.star].name);
const disp = r => r.pairs.map(p => p.display);

// 出生日期（學員確認）
eq('1963-08-20 → 52702', E.birthCode('1963-08-20').code, '52702');
eq('1985-09-16 → 74802', E.birthCode('1985-09-16').code, '74802');
eq('2003-01-05 → 321203（年份用新曆年）', E.birthCode('2003-01-05').code, '321203');
eq('2000 年減 1911', E.birthCode('2000-06-01').yearNum, 89);
eq('2001 年減 1971', E.birthCode('2001-06-01').yearNum, 30);
let r = E.analyse('birth', '1963-08-20');
eq('52702 拆法：伏天天天', names(r), ['伏位', '天醫', '天醫', '天醫']);
eq('52702 命格：天醫', E.STARS[r.mingge.star].name, '天醫');

// 身份證（學員確認例子）
r = E.analyse('id', 'K368717(1)');
eq('K368717(1) 數串', r.digits, '113687171');
eq('K368717(1) 組', disp(r), ['11', '13', '36', '68', '87', '71', '17', '71']);
eq('K368717(1) 第二輪 48–53 歲 11 跟上一段禍害', [r.cycles[8].from, r.cycles[8].pair.pair, E.STARS[r.cycles[8].star].name], [48, '11', '禍害']);
eq('流年分段', r.cycles.slice(0, 4).map(c => c.from + '-' + c.to), ['0-13', '13-18', '18-23', '23-28']);
eq('流年去到 98 歲', r.cycles[r.cycles.length - 1].to, 98);
r = E.analyse('id', 'D274267(A)');
eq('D274267(A) 數串（核對碼 A＝01）', r.digits, '0427426701');
r = E.analyse('id', 'C235456(8)');
eq('C2354568 刪中間 5', r.digits, '0323468');
r = E.analyse('id', 'Y123456(7)');
eq('Y123456(7) 字母嘅 5 都刪', r.digits, '2123467');

// 手機（教材例子 6468 9726）
r = E.analyse('phone', '6468 9726');
eq('64689726', names(r), ['禍害', '禍害', '天醫', '禍害', '五鬼', '天醫', '延年']);
r = E.analyse('phone', '91558881');
eq('91558881 組', disp(r), ['91', '1558', '88', '88', '81']);
eq('91558881 計分 五鬼 350', [r.scores.total.wugui, r.scores.total.yannian, E.STARS[r.scores.top].name], [350, 100, '五鬼']);

r = E.analyse('phone', '+852 9876 4321');
eq('+852 去掉區號', r.digits, '98764321');
r = E.analyse('phone', '0085298764321');
eq('00852 去掉區號', r.digits, '98764321');
eq('8 位手機冇警告', E.analyse('phone', '98764321').prep.warns.length, 0);
eq('30 位手機有警告', E.analyse('phone', '9'.repeat(30)).prep.warns.length, 1);
eq('身份證冇字母有警告', E.analyse('id', '12345678').prep.warns.length, 1);
eq('1975-01-29 註明農曆仍屬 1974 年', E.birthCode('1975-01-29').explain.indexOf('農曆仍屬 1974 年') >= 0, true);

// 車牌（老師例子）
r = E.analyse('plate', 'A9A353');
eq('A9A353 → 19 91 13 353', disp(r), ['19', '91', '13', '353']);
eq('A9A353 星', names(r), ['延年', '延年', '天醫', '天醫']);
r = E.analyse('plate', '14099');
eq('14099 → 14 409 99', disp(r), ['14', '409', '99']);
eq('14099 星', names(r), ['生氣', '天醫', '天醫']);
r = E.analyse('plate', '27572');
eq('27572 → 27 757 72', disp(r), ['27', '757', '72']);
eq('27572 全部天醫', names(r), ['天醫', '天醫', '天醫']);
r = E.analyse('plate', '14319');
eq('14319', names(r), ['生氣', '延年', '天醫', '延年']);

// 字母
eq('車牌 A＝1', E.letterValue('A', 'plate'), '1');
eq('身份證 A＝01', E.letterValue('A', 'id'), '01');
eq('其他 K＝11', E.letterValue('K', 'other'), '11');

// 流年現時段（虛歲＋中秋）
r = E.analyse('id', 'K368717(1)');
let cs = E.currentSegment(r.cycles, '1990-03-01', '2026-11-27');
eq('1990-03-01 於 2026-11-27 虛歲 37', cs.xu, 37);
eq('中秋後', cs.afterMidAutumn, true);

// 開頭 0 不成星，步驟有註明
r = E.analyse('account', '012-345678-905');
eq('帳號開頭 0 由 12 開始', r.pairs[0].pair, '12');
eq('帳號開頭 0 有步驟', r.prep.steps.some(s => s.indexOf('開頭的「0」') === 0), true);
// 組合顯示：左邊伏位連同它跟的那組
r = E.analyse('phone', '66881314');
eq('天醫＋五鬼 68 88／81', E.adjacent(r.pairs, 'tianyi', 'wugui'), ['68 88／81', '81／13']);
// 出生步驟用「及」
eq('出生步驟書面語', E.analyse('birth', '1948-02-10').prep.steps[0].indexOf('及日「01」') > 0, true);
// 多的星：註明跟它的伏位
const Rr = require('../js/rules.js');
const peo = Rr.build(E.analyse('birth', '1948-02-10'), {}).find(s => s.id === 'people');
eq('禍害多的註明伏位', peo.items.some(i => i.t.indexOf('禍害多的（3 組，其中 2 組是跟禍害的伏位）') >= 0), true);

// 身份：性別＋年齡一齊揀
{
  const ph = E.analyse('phone', '91998819');
  const one = Rr.build(ph, { profile: 'female' }).find(s => s.id === 'profile');
  const two = Rr.build(ph, { profile: ['elder', 'female'] }).find(s => s.id === 'profile');
  eq('兩個身份標題', two.title, '身份組合（女性、老年人）');
  eq('兩個身份有女性項', two.items.some(i => i.t.indexOf('女性 · ') === 0), true);
  eq('兩個身份有老年人項', two.items.some(i => i.t.indexOf('老年人 · ') === 0), true);
  eq('女性項數一致', two.items.filter(i => i.t.indexOf('女性 · ') === 0).length, one.items.length);
  eq('未選身份', Rr.build(ph, { profile: [] }).find(s => s.id === 'profile').title, '身份組合');
}

// 學生、老年人可同時加揀
eq('三個身份標題', Rr.build(E.analyse('phone', '91998819'), { profile: ['student', 'elder', 'female'] }).find(s => s.id === 'profile').title, '身份組合（女性、學生、老年人）');
// 凶的提示 0 項唔顯示
eq('門牌冇凶提示唔顯示 0 項', (r => Rr.summary(r, Rr.build(r, {})))(E.analyse('address', 'B座 1203')).some(t => t.indexOf('凶的提示 0') >= 0), false);
// 閏月註明
eq('閏月步驟註明', E.analyse('birth', '2023-03-22').prep.steps[0].indexOf('閏月照寫月份數字') > 0, true);

// 成交技巧課堂筆記：按最後兩位顯示
{
  const sal = Rr.build(E.analyse('phone', '98764321'), {}).find(s => s.id === 'sales');
  eq('成交技巧絕命', sal.items.some(i => i.t.indexOf('成交技巧 · 絕命：性格極端') === 0), true);
  eq('成交技巧有出處', sal.items.filter(i => i.t.indexOf('成交技巧') === 0).every(i => i.src === 'bj'), true);
}

// 八星詳情速記表：八粒星各七欄
{
  const D = require('../js/data.js');
  eq('速記表八粒星', Object.keys(D.QUICK).length, 8);
  eq('速記表每粒星七欄', Object.values(D.QUICK).every(v => v.length === 7), true);
  eq('速記表冇簡體字', /[详记气医财运学习钱说爱脑压闷绝杀祸]/.test(JSON.stringify(D.QUICK)), false);
}

// 成交技巧有中心磁場系統說明
eq('中心磁場說明', Rr.build(E.analyse('phone', '98764321'), {}).find(s => s.id === 'sales').items.some(i => i.src === 'xt' && i.t.indexOf('中心磁場的找法待老師確認') > 0), true);
// 車牌步驟字眼
eq('車牌字母步驟', E.analyse('plate', 'HK 2026').prep.steps[0].indexOf('字母轉數字（A＝1 至 Z＝26）') === 0, true);

// 兩個 0 已計「有 2 個或以上的 0」；一個 0 唔計
{
  const has = (n) => Rr.build(E.analyse('phone', n), {}).some(sec => sec.items.some(i => i.t.indexOf('手機號碼有 2 個或以上的 0') === 0));
  eq('2 個 0 有提示', has('60031278'), true);
  eq('1 個 0 冇提示', has('60131278'), false);
}

// 全形數字、字母
eq('全形手機', E.analyse('phone', '９８７６　４３２１').digits, '98764321');
eq('全形身份證', E.analyse('id', 'Ｋ３６８７１７（１）').digits, E.analyse('id', 'K368717(1)').digits);
// 門牌英文字提示
eq('門牌英文字提示', E.analyse('address', 'Flat 5, 10/F').prep.warns.some(w => w.indexOf('Flat、F 等英文字不用輸入') > 0), true);
eq('門牌單位字母冇提示', E.analyse('address', '12B').prep.warns.length, 0);

// 1911 年以前出生
{ let msg = ''; try { E.analyse('birth', '1900-01-31'); } catch (e) { msg = e.message; } eq('1911 年前提示', msg.indexOf('1911 年以前出生') > 0, true); }
eq('1911 年照計', E.analyse('birth', '1911-03-01').digits.length > 0, true);

console.log(fail ? `\n${fail} 項唔啱` : '\n全部通過');
process.exit(fail ? 1 : 0);
