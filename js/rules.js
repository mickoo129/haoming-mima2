/* 好命密碼 · 解讀規則
 * 每條規則只喺適用嘅類別出現；每項都帶出處（src）。
 * 輸出：sections = [{ id, title, src, intro, items:[{ t, src, lv, hit }] }]
 * lv：bad 凶／warn 留意／ok 吉／info 說明
 */
(function (root, factory) {
  var api = factory(root.HMEngine || (typeof require === 'function' ? require('./engine.js') : null), root.HMData || (typeof require === 'function' ? require('./data.js') : null));
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HMRules = api;
})(typeof window !== 'undefined' ? window : globalThis, function (E, D) {
  'use strict';
  var S = E.STARS;
  var JI = ['shengqi', 'tianyi', 'yannian', 'fuwei'];
  var XIONG = ['liusha', 'huohai', 'wugui', 'jueming'];
  function nm(k) { return S[k].name; }
  function isX(k) { return XIONG.indexOf(k) >= 0; }
  function has(res, k) { return !!res.counts[k]; }
  function item(t, src, lv, hit) { return { t: t, src: src || 'jc', lv: lv || 'info', hit: hit || '' }; }
  function sec(id, title, items, opt) { opt = opt || {}; return { id: id, title: title, items: items.filter(Boolean), intro: opt.intro || '', src: opt.src || '' }; }
  function adj(res, a, b, ordered) { return E.adjacent(res.pairs, a, b, ordered); }
  function hitsIn(res, list) {
    var raw = res.digits, core = E.coreDigits(res.digits), out = [];
    list.forEach(function (x) { if ((raw.indexOf(x) >= 0 || core.indexOf(x) >= 0) && out.indexOf(x) < 0) out.push(x); });
    return out;
  }
  function present(res) { var k = []; res.pairs.forEach(function (p) { if (k.indexOf(p.star) < 0) k.push(p.star); }); return k; }
  function dominant(res) {
    var max = 0, out = [];
    Object.keys(res.counts).forEach(function (k) { if (res.counts[k] > max) { max = res.counts[k]; out = [k]; } else if (res.counts[k] === max) out.push(k); });
    return { stars: out, n: max };
  }

  function domN(res, k, n) { var raw = res.rawCounts[k] || 0; return n + ' 組' + (raw < n ? '，其中 ' + (n - raw) + ' 組是跟' + nm(k) + '的伏位' : ''); }

  /* ---------- 類別角色 ---------- */
  var ROLE = {
    phone: { tag: '後天分身', t: '手機號碼是第二個分身，代表現時這段人生；先天命格有缺乏或不好的地方，可以用手機號碼去彌補。', src: 'xy' },
    id: { tag: '流年', t: '身份證號碼看流年：0–13 歲為第一段，之後每 5 年一段，至 98 歲，星序不斷重複。證件不能更改，較差的年段以後天號碼（手機）補足。', src: 'xy' },
    birth: { tag: '先天命格', t: '出生年月日是先天命格，出世即定，一世不變。這裡講底子：性格、好壞、健康、事業、財運。', src: 'xy' },
    plate: { tag: '車牌', t: '車牌看開車、出行與車上人事的安危。', src: 'jc' },
    address: { tag: '門牌', t: '門牌代表家宅氣場，看住屋與家人。', src: 'xy' },
    account: { tag: '銀行帳號／密碼', t: '銀行卡專門用來看「財運的去向」：錢從哪裡入、從哪裡出、守不守得住。', src: 'jc' },
    other: { tag: '其他數字', t: '輸入甚麼就計甚麼；沒有指明類別時，與車牌同一套拆法。', src: 'xy' }
  };
  var SPLIT = {
    phone: '手機：0 是隱性、5 是顯性，0 與 5 不成星，夾在中間，前後兩個數字配成一組；後 4 位決定 80% 的運勢。',
    id: '身份證：英文字母用雙位數（A＝01），括號內的核對碼照計；號碼中間的 5 刪去，頭尾的 5 保留；之後每兩個數字重疊一組。0／5 不成星，當伏位跟上一組。',
    birth: '出生日期：年份 ≤2000 減 1911，≥2001 減 1971；月日用萬年曆轉農曆，月份個位數不加 0，日子個位數加 0；之後每兩個數字重疊一組，伏位跟上一組。',
    plate: '車牌：英文字母用單位數（A＝1）；0 與 5 夾在中間：0 緊接前一組會減弱該組，5 當伏位跟前，不另成星（老師例：14099＝14／409／99；27572＝27／757／72；A9A353＝19／91／13／353）。',
    address: '門牌：與車牌同一套拆法（暫定，待老師確認）。英文字母用單位數。',
    account: '銀行帳號／密碼：與車牌同一套拆法（暫定，待老師確認）。英文字母用單位數。',
    other: '其他數字：與車牌同一套拆法。英文字母用單位數。'
  };

  /* ---------- 手機：由頭到尾 ---------- */
  function storySection(res) {
    var bits = [], prev = null;
    res.pairs.forEach(function (p, i) {
      var k = p.star, word;
      var pol = S[k].pol;
      if (i === 0) word = '開頭';
      else if (prev === '吉' && pol === '凶') word = '接著轉凶';
      else if (prev === '凶' && pol === '吉') word = '之後轉吉';
      else if (i === res.pairs.length - 1) word = '收尾';
      else word = '再接';
      var extra = p.follow ? '（伏位，跟前面「' + nm(p.follow) + '」）' : '（' + D.STAR[k].core + '）';
      bits.push(word + '「' + p.display + '」' + nm(k) + extra);
      prev = pol === '平' ? prev : pol;
    });
    var tail4 = res.digits.slice(-4);
    var items = [item(bits.join('，') + '。', 'xt', 'info')];
    items.push(item('後 4 位「' + tail4 + '」決定 80% 的運勢；最後一組是「' + res.last.display + '」' + nm(res.last.star) + '。', 'jc', S[res.last.star].pol === '凶' ? 'bad' : (S[res.last.star].pol === '吉' ? 'ok' : 'info')));
    return sec('story', '由頭到尾', items, { intro: '按號碼次序串連每一組星；括號內字詞取自教材「八星核心象意」。' });
  }

  function orderSection(res) {
    var it = [];
    D.PHONE_RULE_TEXT.order.forEach(function (t) { it.push(item(t, 'jc', 'info')); });
    if (has(res, 'tianyi')) it.push(item('天醫（婚姻／財運）：' + D.STAR.tianyi.love + '；' + D.STAR.tianyi.wealth, 'jc', 'ok'));
    else it.push(item('號碼中沒有「天醫」（後果見「手機定律」）。', 'jc', 'warn'));
    if (has(res, 'yannian')) it.push(item('延年（事業／專業）：' + D.STAR.yannian.job, 'jc', 'ok'));
    if (has(res, 'jueming')) it.push(item('絕命（錢的來去）：' + D.STAR.jueming.wealth, 'jc', 'warn'));
    return sec('order', '分析手機號碼的次序', it);
  }

  function phoneLaws(res) {
    var it = [], d = res.digits, last4 = d.slice(-4), last = res.last;
    var zeros = (d.match(/0/g) || []).length;
    if (last4.indexOf('0') >= 0) it.push(item('手機號碼最後 4 個位不可以為 0', 'jc', 'bad', last4));
    var p4 = E.bridgePairs(last4, 'phone').filter(function (p) { return p.rawStar && isX(p.rawStar); });
    if (p4.length) it.push(item('手機號碼最後 4 個位絕對不可以是凶星（' + p4.map(function (p) { return nm(p.rawStar); }).join('、') + '）', 'jc', 'bad', p4.map(function (p) { return p.display; }).join('、')));
    if (zeros >= 2) it.push(item('手機號碼多個〔原文如此，疑為「多過」〕 2 個 0，成為別人踏腳石（號碼中有 ' + zeros + ' 個 0）', 'jc', 'bad'));
    if (!has(res, 'tianyi')) it.push(item('號碼中沒有「天醫」（13，27，49，68），財運不理想，賺錢辛苦，婚姻不和諧', 'jc', 'warn'));
    if (!has(res, 'shengqi') || !has(res, 'tianyi')) it.push(item('號碼中沒有「生氣＋天醫」，缺乏貴人運，還是靠自己，賺錢比較辛苦' + (!has(res, 'shengqi') && !has(res, 'tianyi') ? '（生氣、天醫都沒有）' : !has(res, 'shengqi') ? '（缺生氣）' : '（缺天醫）'), 'jc', 'warn'));
    var wj = adj(res, 'wugui', 'jueming').concat(hitsIn(res, ['218', '812']));
    if (wj.length) it.push(item('手機號碼出現「五鬼＋絕命」，如 218，812，容易引發身體差，絕症等', 'jc', 'bad', wj.join('、')));
    if ((res.rawCounts.tianyi || 0) >= 3) it.push(item('手機號碼出現太多「天醫」（' + res.rawCounts.tianyi + ' 組），容易引發心臟，血管問題【「太多」以 3 組或以上計，系統設定】', 'jc', 'warn'));
    if (/0$/.test(d)) it.push(item('手機號碼不能以 0 結尾，結局一場空', 'jc', 'bad', d.slice(-2)));
    var endTxt = { wugui: '損財富，出意外', liusha: '損財富，傷婚姻', huohai: '招小人，傷身體', jueming: '損財富，出意外' };
    if (endTxt[last.star]) it.push(item('手機號碼不能以' + nm(last.star) + '結尾，' + endTxt[last.star], 'jc', 'bad', last.display));
    /* 絕對不能用的磁場 */
    var x0 = res.pairs.filter(function (p) { return p.has0 && p.rawStar && isX(p.rawStar); });
    if (x0.length) it.push(item('絕對不能用的磁場：四凶星中間有 0', 'jc', 'bad', x0.map(function (p) { return p.display + ' ' + nm(p.rawStar); }).join('、')));
    var t0 = res.pairs.filter(function (p) { return p.has0 && p.rawStar === 'tianyi'; });
    if (t0.length) it.push(item('絕對不能用的磁場：天醫中間有 0', 'jc', 'bad', t0.map(function (p) { return p.display; }).join('、')));
    var big = []; var tw = adj(res, 'tianyi', 'wugui'); if (tw.length) big.push('天醫＋五鬼 ' + tw.join('、'));
    var wj2 = adj(res, 'wugui', 'jueming'); if (wj2.length) big.push('五鬼＋絕命 ' + wj2.join('、'));
    if (last.star === 'wugui') big.push('五鬼在尾 ' + last.display);
    if (big.length) it.push(item('大凶：' + big.join('；'), 'jc', 'bad'));
    var mid = []; [['yannian', 'liusha'], ['yannian', 'wugui'], ['tianyi', 'liusha']].forEach(function (c) { var h = adj(res, c[0], c[1]); if (h.length) mid.push(nm(c[0]) + '＋' + nm(c[1]) + ' ' + h.join('、')); });
    if (mid.length) it.push(item('次凶：' + mid.join('；'), 'jc', 'bad'));
    var sm = adj(res, 'wugui', 'liusha'); if (sm.length) it.push(item('小凶：五鬼＋六煞 ' + sm.join('、'), 'jc', 'warn'));
    ['jueming', 'wugui'].forEach(function (k) {
      var run = []; for (var i = 1; i < res.pairs.length; i++) if (res.pairs[i].rawStar === k && res.pairs[i - 1].rawStar === k) run.push(res.pairs[i - 1].display + '／' + res.pairs[i].display);
      if (run.length) it.push(item(k === 'jueming' ? '絕命連號：官司牢獄' : '五鬼連號：人生際遇變化多', 'jc', 'bad', run.join('、')));
    });
    if (last.star === 'shengqi') it.push(item('手機尾號有生氣，容易受騙', 'jc', 'warn'));
    var x0next = []; res.pairs.forEach(function (p, i) { var nx = res.pairs[i + 1]; if (isX(p.star) && ((nx && nx.has0) || (!nx && p.trail && p.trail.indexOf('0') >= 0))) x0next.push(p.display); });
    if (x0next.length) it.push(item('凶星後面為 0，代表達到頂點', 'jc', 'bad', x0next.join('、')));
    var hi = res.pairs.filter(function (p) { return ['17', '71', '89', '98'].indexOf(p.pair) >= 0; });
    if (hi.length) it.push(item('高能量禍害的數字 17，89，你和他爭吵，說不過他，心服口不服', 'jc', 'warn', hi.map(function (p) { return p.display; }).join('、')));
    if (res.last.star !== 'yannian') it.push(item('凡不是以延年結尾的，都花錢太快，存不住錢【教材原屬「守不住錢財的密碼特徵」】', 'jc', 'warn'));
    var badN = 0; XIONG.forEach(function (k) { badN += res.rawCounts[k] || 0; });
    return sec('laws', '手機定律', it, { intro: '只列出這組號碼有觸發的。教材「如何看手機號碼的好壞」、「絕對定律」、「絕對不能用的磁場」。' });
  }

  function zeroSection(res) {
    var last5 = res.digits.slice(-5), it = [];
    for (var i = 0; i < last5.length; i++) {
      if (last5.charAt(i) !== '0') continue;
      var pos = last5.length - i, z = D.ZERO_POS[pos - 1];
      it.push(item('倒數第 ' + pos + ' 位是 0 → ' + z.palace + '（' + z.short + '）、身體部位：' + z.body + '。' + z.note, 'jc', 'bad'));
    }
    if (!it.length) it.push(item('後五位（' + last5 + '）沒有 0。教材：手機號碼後面五位絕對不能有 0。', 'jc', 'ok'));
    return sec('zero', '後五位 0：宮位與身體部位', it);
  }

  /* 身份可以同時揀：男／女揀一個，學生、老年人可另外加揀 */
  function profileList(profile) {
    if (!profile) return [];
    var l = Array.isArray(profile) ? profile : [profile];
    return ['male', 'female', 'student', 'elder'].filter(function (k) { return l.indexOf(k) >= 0; });
  }
  function profileSection(res, profile) {
    var list = profileList(profile);
    if (!list.length) return sec('profile', '身份組合', [item('未選擇身份。可選男性或女性，另可加選學生、老年人；選了會顯示教材對應的禁號及組合。', 'xt', 'info')]);
    var it = [];
    list.forEach(function (p) {
      var sub = profileItems(res, p);
      if (list.length > 1) sub.forEach(function (x) { x.t = D.PROFILE_NAME[p] + ' · ' + x.t; });
      it = it.concat(sub);
    });
    return sec('profile', '身份組合（' + list.map(function (p) { return D.PROFILE_NAME[p]; }).join('、') + '）', it);
  }
  function profileItems(res, profile) {
    var it = [], d = res.digits;
    var P = D.PROFILE[profile];
    if (profile === 'female') {
      var ban = D.WOMEN_BAN.nums.concat(['109', '901']).filter(function (x, i, a) { return a.indexOf(x) === i; }).filter(function (x) { return d.indexOf(x) >= 0; });
      if (ban.length) {
        it.push(item('女人不能用的號碼：命中 ' + ban.join('、') + '（19、91、159、951、911、191、87、78、857、758、877、887、1559、9551、8557、7558 等等）', 'jc', 'bad', ban.join('、')));
        it.push(item(D.WOMEN_BAN.married, 'jc', 'bad')); it.push(item(D.WOMEN_BAN.single, 'jc', 'bad'));
      }
      if (res.pairs.some(function (p) { return p.pair === '19' || p.pair === '91'; })) it.push(item('大延年（19／91）至陽至剛，女性一定不能使用：' + D.BIG_YANNIAN_FEMALE.map(function (t, i) { return (i + 1) + '、' + t; }).join('；'), 'jc', 'bad'));
      var mis = hitsIn(res, ['2108', '8102', '2018']).concat(adj(res, 'wugui', 'jueming'));
      if (mis.length) it.push(item(P[1], 'jc', 'bad', mis.join('、')));
      var wh = hitsIn(res, ['817', '971']); if (wh.length) it.push(item('五鬼＋禍害，比如 817、971（容易滑胎流產）', 'jc', 'bad', wh.join('、')));
      if ((res.rawCounts.jueming || 0) >= 2 || (res.rawCounts.yannian || 0) >= 2) it.push(item(P[2] + '【「多個／磁場重」以 2 組或以上計，系統設定】', 'jc', 'warn'));
      var yh = adj(res, 'yannian', 'huohai', true); if (yh.length) it.push(item(P[3], 'jc', 'warn', yh.join('、')));
      var yh2 = hitsIn(res, D.NOTES.yanHuo.list); if (yh2.length) it.push(item(D.NOTES.yanHuo.t, 'bj', 'warn', yh2.join('、')));
      var lj = adj(res, 'liusha', 'jueming'); if (lj.length) it.push(item(P[4], 'jc', 'bad', lj.join('、')));
      var jy = adj(res, 'jueming', 'yannian', true); if (jy.length) it.push(item(P[5], 'jc', 'warn', jy.join('、')));
      if (d.indexOf('4058') >= 0) it.push(item(P[6], 'jc', 'bad', '4058'));
    }
    if (profile === 'elder') {
      if ((res.rawCounts.tianyi || 0) >= 2) it.push(item(P[0] + '（這組有 ' + res.rawCounts.tianyi + ' 組天醫）', 'jc', 'warn'));
      it.push(item(P[1], 'jc', 'info'));
      var wy = adj(res, 'wugui', 'yannian', true).concat(hitsIn(res, ['819'])); if (wy.length) it.push(item(P[2], 'jc', 'bad', wy.join('、')));
    }
    if (profile === 'student') {
      var good = hitsIn(res, ['341914', '678', '934', '826']); if (good.length) it.push(item(P[0], 'jc', 'ok', good.join('、')));
      var badS = []; if (res.pairs.some(function (p) { return p.rawStar === 'tianyi' && p.level <= 1; })) badS.push('大天醫'); if (has(res, 'liusha')) badS.push('六煞'); if (has(res, 'jueming')) badS.push('絕命');
      if (badS.length) it.push(item(P[1] + '（這組有：' + badS.join('、') + '）', 'jc', 'warn'));
    }
    if (profile === 'male') {
      var m1 = hitsIn(res, ['912', '917']); if (m1.length) it.push(item(P[0], 'jc', 'warn', m1.join('、')));
      if (d.indexOf('199') >= 0) it.push(item(P[1], 'jc', 'warn', '199'));
      if (d.indexOf('298') >= 0) it.push(item(P[2], 'jc', 'warn', '298'));
      var m4 = res.pairs.filter(function (p) { return p.has0 && p.rawStar === 'jueming'; }).map(function (p) { return p.display; }).concat(hitsIn(res, ['609', '102']));
      if (m4.length) it.push(item(P[3], 'jc', 'warn', m4.filter(function (x, i, a) { return a.indexOf(x) === i; }).join('、')));
    }
    if (!it.length) it.push(item('教材對「' + D.PROFILE_NAME[profile] + '」列出的號碼及組合，這組都沒有出現。', 'xt', 'ok'));
    return it;
  }

  /* 吉星後接凶星（連續三碼，吉在前、凶在後） */
  function jiXiong(res, kind) {
    var it = [], seen = {};
    for (var i = 1; i < res.pairs.length; i++) {
      var a = res.pairs[i - 1].star, b = res.pairs[i].star;
      if (JI.indexOf(a) < 0 || XIONG.indexOf(b) < 0) continue;
      var key = a + '|' + b, def = D.JI_XIONG[key]; if (!def) continue;
      var hit = res.pairs[i - 1].display + '／' + res.pairs[i].display;
      if (seen[key]) { seen[key].hit += '、' + hit; continue; }
      seen[key] = item('【' + nm(a) + '＋' + nm(b) + '】' + D.JI_XIONG_GROUP[a] + ' 批斷問題：' + def[1] + ' 原義：' + def[2] + '（例：' + def[0] + '）', 'zl', 'bad', hit);
      it.push(seen[key]);
    }
    if (!it.length) return null;
    return sec('jixiong', '吉星後接凶星', it, { intro: (D.JI_XIONG_CTX[kind] || '') + ' 只計「吉星在前、凶星在後」的相連兩組。', src: 'zl' });
  }

  function comboSection(res, kind) {
    var it = [];
    D.SANSHU.forEach(function (c) { var h = adj(res, c[0], c[1], true); if (h.length) it.push(item('三數成像：' + nm(c[0]) + '＋' + nm(c[1]) + '——' + c[2], 'jc', isX(c[1]) || isX(c[0]) ? 'warn' : 'info', h.join('、'))); });
    if (kind !== 'plate' && kind !== 'account') {
      D.HEALTH_COMBO.forEach(function (c) { var h = adj(res, c.a, c.b); if (h.length) it.push(item('健康組合：' + c.t, 'jc', 'warn', h.join('、'))); });
      D.LOVE_COMBO.forEach(function (c) {
        if (c.b) { var h = adj(res, c.a, c.b); if (h.length) it.push(item('感情婚姻：' + c.t, 'jc', 'bad', h.join('、'))); }
        if (c.many && (res.rawCounts[c.many] || 0) >= 2) it.push(item('感情婚姻：' + c.t + '（這組有 ' + res.rawCounts[c.many] + ' 組五鬼）', 'jc', 'bad'));
      });
    }
    if (!it.length) return null;
    return sec('combo', '星曜組合', it, { intro: '教材「三數成像常用語」、「不同命格組合的健康特徵」、「不同命格組合的感情，婚姻特徵」；組合以相連兩組計。' });
  }

  function listSection(res) {
    var it = [];
    D.NUM_LISTS.forEach(function (L) { var h = hitsIn(res, L.list); if (h.length) it.push(item(L.name + '（' + L.sub + '）：' + L.list.join('、'), 'jc', L.name === '健康號' || L.name === '學習號' ? 'ok' : 'bad', h.join('、'))); });
    D.DISEASE.forEach(function (x) { var h = hitsIn(res, x.list); if (h.length) it.push(item(x.cat + '：' + x.t, 'jc', 'bad', h.join('、'))); });
    var n = D.NOTES;
    var p1 = hitsIn(res, n.pianziWG.list); if (p1.length) it.push(item(n.pianziWG.t, 'bj', 'bad', p1.join('、')));
    var jh = adj(res, 'jueming', 'huohai'); var p2 = hitsIn(res, n.pianziJH.list);
    if (p2.length) it.push(item(n.pianziJH.t, 'bj', 'bad', p2.join('、')));
    if (jh.length) it.push(item(n.jueHuo, 'bj', 'bad', jh.join('、')));
    var h0 = res.pairs.filter(function (p) { return p.has0 && p.rawStar === 'huohai'; });
    if (h0.length) it.push(item(n.huoZero, 'bj', 'warn', h0.map(function (p) { return p.display; }).join('、')));
    var h0t = n.huoZeroTail.list.filter(function (x) { return res.digits.slice(-4).indexOf(x) >= 0; });
    if (h0t.length) it.push(item(n.huoZeroTail.t, 'bj', 'bad', h0t.join('、')));
    var s0 = hitsIn(res, n.sheng0.list); if (s0.length) it.push(item(n.sheng0.t, 'bj', 'warn', s0.join('、')));
    if (res.digits.indexOf('409') >= 0) it.push(item(n.asset409, 'bj', 'warn', '409'));
    var lj = adj(res, 'liusha', 'jueming'); if (lj.length) it.push(item(n.liuJue, 'bj', 'bad', lj.join('、')));
    var l5 = hitsIn(res, ['156', '457', '358', '259', '651', '754', '853', '952']);
    if (l5.length) it.push(item('六煞中有 5（156，457，358，259）：' + D.LIUSHA5.five, 'bj', 'warn', l5.join('、')));
    else { var lb = res.pairs.filter(function (p) { return ['16', '47', '38', '29', '61', '74', '83', '92'].indexOf(p.pair) >= 0; }); if (lb.length) it.push(item(D.LIUSHA5.bad, 'bj', 'warn', lb.map(function (p) { return p.display; }).join('、'))); }
    var c = D.DISEASE_COND;
    if (res.pairs.some(function (p) { return p.rawStar === 'liusha' && p.has0; })) it.push(item('皮膚：' + c.liushaZero, 'jc', 'warn'));
    if (adj(res, 'liusha', 'huohai').length) it.push(item('腺體：' + c.gland, 'jc', 'warn', adj(res, 'liusha', 'huohai').join('、')));
    if (!it.length) return null;
    return sec('lists', '號碼清單與疾病號', it, { intro: '教材「如何看手機號碼的好壞」（小三號、騙子號、健康號、學習號、疾病號）及老師筆記。' });
  }

  function tailSection(res) {
    var k = res.last.star, p = res.last.pair, it = [];
    var T = D.TAIL[k];
    if (T) {
      it.push(item('手機尾號' + nm(k) + '的關鍵詞：' + T.kw, 'bj', 'warn'));
      it.push(item(nm(k) + '在手機號碼結尾 2 位的特徵：' + T.feat, 'bj', 'warn'));
      it.push(item('注意：' + T.note, 'bj', 'warn'));
      if (T.lv[res.last.pair]) it.push(item('能量等級（' + res.last.pair + '）：' + T.lv[res.last.pair], 'bj', 'warn', res.last.pair));
    }
    if (k === 'wugui') D.WUGUI_NOTE.forEach(function (t) { it.push(item(t, 'bj', 'warn')); });
    if (!it.length) return null;
    return sec('tail', '手機尾號性格', it, { intro: '手機尾號可看出個人性格特質。尾段：' + res.last.display + ' ' + nm(k) + '。' });
  }

  function salesSection(res) {
    var k = res.last.star, top = res.scores.top, it = [];
    it.push(item(D.SALES_INTRO, 'bj', 'info'));
    it.push(item('最後兩位「' + res.last.display + '」→ ' + nm(k) + '：' + (D.SALES[k] || '筆記未有伏位的成交方法。'), 'bj', 'info'));
    var parts = Object.keys(res.scores.total).sort(function (a, b) { return res.scores.total[b] - res.scores.total[a]; }).map(function (s) { return nm(s) + ' ' + res.scores.total[s] + ' 分（' + res.scores.parts[s].join('、') + '）'; });
    it.push(item(D.SALES_SCORE + ' 這組各星合計：' + parts.join('；') + '。伏位組的分數加到它所跟的星。', 'bj', 'info'));
    if (top) {
      if (top === k) it.push(item('分數最高：' + nm(top) + '（' + res.scores.total[top] + ' 分），與最後兩位相同，成交方法見上。', 'bj', 'info'));
      else it.push(item('分數最高：' + nm(top) + '（' + res.scores.total[top] + ' 分）：' + (D.SALES[top] || '筆記未有伏位的成交方法。'), 'bj', 'info'));
    }
    var deal = [k, top].filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    deal.forEach(function (s) { if (D.DEAL[s]) it.push(item('八大命格如何成交 · ' + nm(s) + '：' + D.DEAL[s], 'jc', 'info')); });
    if (deal.some(function (s) { return D.SALES_CLASS[s]; })) {
      it.push(item('成交技巧（課堂筆記）：' + D.SALES_CLASS_INTRO, 'bj', 'info'));
      it.push(item('系統說明：課堂筆記未有寫明「中心磁場」的找法，下面暫時按上面筆記的看法，列出最後兩位及分數最高的星的成交技巧；中心磁場的找法待老師確認。', 'xt', 'info'));
    }
    deal.forEach(function (s) { if (D.SALES_CLASS[s]) it.push(item('成交技巧 · ' + nm(s) + '：' + D.SALES_CLASS[s].join('\n'), 'bj', 'info')); });
    it.push(item('課堂總結：較易成交為六煞、天醫、絕命；相對難搞為延年。', 'jc', 'info'));
    return sec('sales', '銷售攻略', it);
  }

  function peopleSection(res) {
    var it = [], dom = dominant(res);
    present(res).forEach(function (k) {
      var P = D.PEOPLE[k]; if (P) it.push(item(nm(k) + '｜特質：' + P.trait + '。模擬代表：' + P.who + '。解釋：' + P.why, 'bj', 'info'));
      var C = D.COOP[k]; if (C) it.push(item('與' + nm(k) + '星合作：' + C.pts.map(function (t, i) { return '第' + '一二三四'.charAt(i) + '點：' + t; }).join(' ') + ' 建議：' + C.adv, 'jc', 'info'));
    });
    dom.stars.forEach(function (k) {
      if (D.FRIEND[k]) it.push(item('識人交友 · ' + nm(k) + '多的（' + domN(res, k, dom.n) + '）：' + D.FRIEND[k], 'jc', 'info'));
      if (D.NEGOTIATE[k]) it.push(item('合作談判 · ' + nm(k) + '多的（' + domN(res, k, dom.n) + '）：' + D.NEGOTIATE[k], 'jc', 'info'));
    });
    if (['tianyi', 'shengqi', 'jueming'].some(function (k) { return dom.stars.indexOf(k) >= 0; })) it.push(item('識人交友：' + D.FRIEND.good, 'jc', 'info'));
    return sec('people', '代表人物、合作與識人', it, { intro: '只列出這組號碼有出現的星。' });
  }

  function juemingSection(res, profile) {
    if (!has(res, 'jueming')) return null;
    var it = [], J = D.JUEMING_DEEP, sc = res.scores.total.jueming || 0;
    it.push(item('絕命計分：' + (res.scores.parts.jueming || []).join('，') + '，合計 ' + sc + ' 分（12／21＝100、69／96＝75、48／84＝50、37／73＝25；伏位跟絕命時加入伏位組分數）。', 'bj', 'info'));
    var pl = profileList(profile);
    if (pl.indexOf('female') < 0 && sc > 100) it.push(item(D.NOTES.manJue + '（這組 ' + sc + ' 分' + (pl.indexOf('male') >= 0 ? '' : '，適用於男性') + '）', 'bj', 'bad'));
    if (res.digits.indexOf('121') >= 0) it.push(item(D.NOTES.jue121, 'bj', 'warn', '121'));
    ['intro', 'energy', 'three', 'rule', 'money', 'invest', 'job'].forEach(function (k) { it.push(item(J[k], 'bj', 'info')); });
    return sec('jueming', '絕命深度分析', it, { intro: '老師筆記，只用於手機。' });
  }

  function y2026Section(res, today) {
    var Y = D.Y2026; if (!today || today.getFullYear() !== Y.year) return null;
    var it = [], t2 = res.digits.slice(-2), lp = res.last.pair;
    if (res.last.rawStar === 'jueming' || Y.jueming.tails.indexOf(t2) >= 0) it.push(item(Y.jueming.t, 'bj', 'warn', lp));
    var sens = Object.keys(Y.sensitive).filter(function (k) { return res.pairs.some(function (p) { return p.pair === k; }); });
    if (sens.length) it.push(item(Y.sensitiveIntro + ' ' + sens.map(function (k) { return k + '：' + Y.sensitive[k]; }).join('；'), 'bj', 'warn', sens.join('、')));
    if (/0$/.test(res.digits) || (res.digits.match(/0/g) || []).length >= 2) it.push(item(Y.zero, 'bj', 'warn'));
    if (res.last.rawStar === 'wugui' || Y.wugui.tails.indexOf(t2) >= 0) it.push(item(Y.wugui.t, 'bj', 'warn', lp));
    if (!it.length) return null;
    return sec('y2026', '2026 丙午年必須警惕的手機號碼', it, { intro: '老師 2026 年筆記；只在 2026 年顯示。' });
  }

  function industrySection(res) {
    var it = [];
    present(res).forEach(function (k) { it.push(item(nm(k) + '：' + D.INDUSTRY[k], 'jc', 'info')); });
    D.INDUSTRY_PAIR.forEach(function (x) { var n = 0; res.pairs.forEach(function (p) { if (x.p.indexOf(p.pair) >= 0) n++; }); if (n) it.push(item(x.t + '（出現 ' + n + ' 次）', 'jc', 'info')); });
    return sec('industry', '適合的行業', it);
  }

  function resolveSection(res, kind) {
    var it = [];
    var bad = present(res).filter(function (k) { return isX(k); });
    bad.forEach(function (k) { it.push(item(nm(k) + ' → 用' + D.RESOLVE[k] + '化解', 'jc', 'info')); });
    var miss = ['shengqi', 'tianyi', 'yannian'].filter(function (k) { return !has(res, k); });
    if (miss.length) it.push(item('這組缺少：' + miss.map(nm).join('、'), 'xt', 'warn'));
    if (kind === 'birth' || kind === 'id') it.push(item('先天（出生日期）與身份證都改不到，用後天號碼補足，手機號碼最重要。', 'xy', 'info'));
    if (kind === 'phone') it.push(item('手機本身就是用來補足：最後 4 位不可以有 0、不可以是凶星；後五位不可以有 0；以延年結尾才守得住錢。', 'jc', 'info'));
    it.push(item('＋生天延（生氣→天醫→延年）四位數：' + D.SHENGTIANYAN.join('、'), 'jc', 'ok'));
    if (kind === 'phone' || kind === 'other') it.push(item('不同的崗位配合適的磁場：' + D.ROLE.map(function (r) { return r[0] + '配「' + r[1] + '」' + r[2]; }).join('；'), 'jc', 'info'));
    return sec('resolve', '化解與補足', it, { intro: '教材「如何化解」：絕命→天醫；六煞→延年；禍害→生氣；五鬼→生氣＋天醫＋延年或延年；伏位→生氣／天醫／延年。' });
  }

  /* ---------- 其他類別 ---------- */
  function plateSection(res) {
    var it = [];
    present(res).forEach(function (k) { if (D.PLATE[k]) it.push(item(nm(k) + '：' + D.PLATE[k], 'jc', 'bad')); });
    D.PLATE_COMBO.forEach(function (c) { if (has(res, c.a) && has(res, c.b)) it.push(item(c.t, 'jc', 'bad')); });
    var l16 = res.pairs.filter(function (p) { return p.pair === '16' || p.pair === '61'; }); if (l16.length) it.push(item(D.PLATE_LIUSHA, 'bj', 'warn', l16.map(function (p) { return p.display; }).join('、')));
    var w0 = res.pairs.filter(function (p) { return p.notes.join().indexOf('後面接 0') >= 0; }); if (w0.length) it.push(item('0 緊接前一組會減弱該組能量', 'xy', 'warn', w0.map(function (p) { return p.display + ' ' + nm(p.star); }).join('、')));
    if (!it.length) it.push(item('這組沒有出現教材車牌頁所列的四凶星及組合。', 'xt', 'ok'));
    return sec('plate', '車牌：出行安危', it, { intro: '教材「車牌」頁：看開車、出行、車上人事與安危。' });
  }
  function plateExamples() { return sec('plateex', '老師車牌例子', D.PLATE_EXAMPLES.map(function (t) { return item(t, 'bj', 'info'); })); }

  function accountSection(res) {
    var it = [], d = res.digits, last = res.last;
    present(res).forEach(function (k) { it.push(item(nm(k) + '：' + D.BANK[k], 'jc', isX(k) ? 'bad' : 'ok')); });
    D.BANK_COMBO.forEach(function (c) { if (has(res, c.a) && has(res, c.b)) it.push(item(c.t, 'jc', 'bad')); });
    var bad = [];
    if (isX(last.star)) bad.push(D.BANK_BAD_END[0] + '（' + last.display + ' ' + nm(last.star) + '）');
    var prev = res.pairs[res.pairs.length - 2];
    if (prev && isX(prev.star) && last.star === 'shengqi') bad.push(D.BANK_BAD_END[1] + '（' + prev.display + '／' + last.display + '）');
    if (/0$|05$/.test(d)) bad.push(D.BANK_BAD_END[2]);
    if (bad.length) it.push(item('不好的銀行咭密碼結尾：' + bad.join('；'), 'jc', 'bad'));
    if (last.star !== 'yannian') it.push(item('守不住錢財的密碼特徵：' + D.PASSWORD_KEEP[0], 'jc', 'warn'));
    var xn = 0; XIONG.forEach(function (k) { xn += res.rawCounts[k] || 0; });
    if (xn >= 2) it.push(item('守不住錢財的密碼特徵：' + D.PASSWORD_KEEP[1] + '（這組有 ' + xn + ' 組凶星）【「太多」以 2 組或以上計，系統設定】', 'jc', 'warn'));
    if (/0$/.test(d)) it.push(item('守不住錢財的密碼特徵：' + D.PASSWORD_KEEP[2], 'jc', 'bad'));
    return sec('account', '銀行帳號／密碼：錢財進出', it, { intro: '教材「銀行卡」、「不好的銀行咭密碼結尾」、「守不住錢財的密碼特徵」。' });
  }

  function addressSection(res) {
    var it = [];
    present(res).forEach(function (k) { it.push(item(nm(k) + '｜健康：' + D.HEALTH[k] + '｜感情：' + D.LOVE[k], 'jc', isX(k) ? 'warn' : 'info')); });
    return sec('address', '門牌：家宅與家人', it, { intro: '教材未有門牌專頁，以下用「健康特徵」及「感情，婚姻特徵」兩張表，按這組出現的星列出。' });
  }

  function otherSection(res) {
    var it = [];
    present(res).forEach(function (k) { it.push(item(nm(k) + '｜適合的工作：' + D.CAREER[k] + '｜財運：' + D.WEALTH[k] + '｜感情：' + D.LOVE[k] + '｜健康：' + D.HEALTH[k], 'jc', isX(k) ? 'warn' : 'info')); });
    var ps = res.pairs, n = ps.length, price = [];
    if (n >= 2 && isX(ps[n - 2].star) && isX(ps[n - 1].star)) price.push(D.PRICE_BAD[0][0]);
    if (n >= 2 && isX(ps[n - 2].star) && ps[n - 1].star === 'shengqi') price.push(D.PRICE_BAD[1][0]);
    if (n >= 1 && isX(ps[n - 1].star) && ps[n - 1].rawStar === 'fuwei') price.push(D.PRICE_BAD[2][0]);
    if (/5$/.test(res.digits) && isX(ps[n - 1].star)) price.push(D.PRICE_BAD[3][0]);
    if (price.length) it.push(item('如果用作產品定價：不好的產品定價設定結尾——' + price.join('、') + '（' + D.PRICE_BAD.map(function (x) { return x[0] + ' ' + x[1]; }).join('；') + '）', 'jc', 'bad'));
    return sec('other', '其他數字', it);
  }

  /* ---------- 出生日期 ---------- */
  function birthSection(res) {
    var m = res.mingge, it = [];
    var cnt = Object.keys(m.counts).map(function (k) { return nm(k) + ' ×' + m.counts[k] + (m.best[k] != null ? '（最強一組：' + E.LEVEL_NAME[m.best[k]] + '）' : ''); });
    it.push(item('先天命格：' + nm(m.star) + '命格。判斷方法：數哪顆星最多；數目相同就比黃表能量，最強那顆為命格。這組：' + cnt.join('、') + '。判斷：' + m.by + '。', 'xy', 'ok'));
    var k = m.star, St = D.STAR[k];
    it.push(item(nm(k) + '命格｜優點：' + St.pros + '｜缺點：' + St.cons, 'jc', 'info'));
    it.push(item(nm(k) + '命格｜適合的工作：' + D.CAREER[k] + '｜財運：' + D.WEALTH[k] + '｜感情：' + D.LOVE[k] + '｜健康：' + D.HEALTH[k], 'jc', 'info'));
    return sec('birth', '先天命格', it);
  }

  /* ---------- 身份證 ---------- */
  function idNotes(res) {
    var it = [item('交界歲按虛歲、以中秋前後決定：中秋前看前一段，中秋後看後一段。【虛歲待老師確認】', 'xy', 'info'),
      item('0／5 與 11 等伏位組跟隨上一組；流年走完一輪從頭再行時，開頭的伏位跟上一輪最後一段。', 'xy', 'info'),
      item('感情婚姻：五鬼，流年遇煞會離婚；六煞，流年遇鬼會離婚。', 'jc', 'warn')];
    return sec('idnote', '流年看法', it);
  }

  function build(res, opt) {
    opt = opt || {};
    var k = res.kind, out = [];
    if (k === 'phone') {
      out.push(storySection(res), orderSection(res), phoneLaws(res), zeroSection(res), profileSection(res, opt.profile));
      out.push(jiXiong(res, k), comboSection(res, k), listSection(res), tailSection(res), salesSection(res), peopleSection(res), juemingSection(res, opt.profile), y2026Section(res, opt.today), industrySection(res), resolveSection(res, k));
    } else if (k === 'birth') {
      out.push(birthSection(res), comboSection(res, k), peopleSection(res), industrySection(res), resolveSection(res, k));
    } else if (k === 'id') {
      out.push(idNotes(res), resolveSection(res, k));
    } else if (k === 'plate') {
      out.push(plateSection(res), jiXiong(res, k), comboSection(res, k), listSection(res), plateExamples(), resolveSection(res, k));
    } else if (k === 'account') {
      out.push(accountSection(res), jiXiong(res, k), comboSection(res, k), resolveSection(res, k));
    } else if (k === 'address') {
      out.push(addressSection(res), jiXiong(res, k), comboSection(res, k), resolveSection(res, k));
    } else {
      out.push(otherSection(res), jiXiong(res, k), comboSection(res, k), listSection(res), resolveSection(res, k));
    }
    return out.filter(Boolean);
  }

  function summary(res, sections) {
    var it = [];
    var ji = 0, xi = 0, fu = 0, fol = 0;
    res.pairs.forEach(function (p) {
      var isFu = !p.rawStar || p.rawStar === 'fuwei';
      if (isFu) { fu++; if (p.follow) fol++; }
      else if (S[p.star].pol === '吉') ji++; else if (S[p.star].pol === '凶') xi++;
    });
    if (res.kind === 'birth') it.push('先天命格：' + nm(res.mingge.star) + '命格');
    else if (res.kind !== 'id') {
      var tail0 = /0$/.test(res.digits);
      it.push('最後一組：「' + res.last.display + '」' + nm(res.last.star) + '（' + (tail0 ? '尾 0' : S[res.last.star].pol) + '）');
    }
    it.push('吉星 ' + ji + ' 組、凶星 ' + xi + ' 組、伏位 ' + fu + ' 組' + (fol ? '（其中 ' + fol + ' 組已跟前一組）' : ''));
    var miss = ['shengqi', 'tianyi', 'yannian'].filter(function (k) { return !res.counts[k]; });
    if (miss.length) it.push('缺少：' + miss.map(nm).join('、'));
    var bad = 0; sections.forEach(function (s) { s.items.forEach(function (x) { if (x.lv === 'bad') bad++; }); });
    if (res.kind !== 'id' && res.kind !== 'birth' && bad) it.push('凶的提示 ' + bad + ' 項（紅色）');
    return it;
  }

  return { build: build, summary: summary, ROLE: ROLE, SPLIT: SPLIT, JI: JI, XIONG: XIONG };
});
