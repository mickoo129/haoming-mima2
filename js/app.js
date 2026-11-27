/* 好命密碼 · 畫面 */
(function () {
  'use strict';
  var E = window.HMEngine, D = window.HMData, R = window.HMRules, S = E.STARS;
  var state = { kind: 'phone', profile: '' };
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nm(k) { return S[k].name; }
  function srcTag(k) { return k ? '<span class="src ' + k + '">' + D.SRC[k] + '</span>' : ''; }
  function todayIso() { var t = new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); }

  var PH = { phone: '例如 98764321', id: '例如 A123456(7)', plate: '例如 AB1234', address: '例如 12B', account: '例如 012345678', other: '例如 VIP123' };

  function setKind(k) {
    state.kind = k;
    [].forEach.call(document.querySelectorAll('#kinds .pill'), function (b) { b.classList.toggle('on', b.dataset.kind === k); });
    var role = R.ROLE[k];
    $('roleHint').innerHTML = '<b>' + esc(role.tag) + '</b>　' + esc(role.t) + '<br><span class="meta">' + esc(R.SPLIT[k]) + '</span>';
    $('profileBox').hidden = k !== 'phone';
    $('textBox').hidden = k === 'birth';
    $('dateBox').hidden = k !== 'birth';
    $('idBirthBox').hidden = k !== 'id';
    $('inputTitle').textContent = (k === 'phone' ? '3. ' : '2. ') + (k === 'birth' ? '輸入出生日期' : '輸入號碼');
    if (PH[k]) $('num').placeholder = PH[k];
    $('err').textContent = '';
    $('out').innerHTML = '';
  }
  function setProfile(p) {
    state.profile = state.profile === p ? '' : p;
    [].forEach.call(document.querySelectorAll('#profiles .pill'), function (b) { b.classList.toggle('on', b.dataset.profile === state.profile); });
  }

  function run() {
    $('err').textContent = '';
    var raw = state.kind === 'birth' ? $('birth').value : $('num').value;
    var res;
    try { res = E.analyse(state.kind, raw); }
    catch (e) { $('err').textContent = e.message; $('out').innerHTML = ''; return; }
    var secs = R.build(res, { profile: state.profile, today: new Date() });
    $('out').innerHTML = renderResult(res, secs);
    $('out').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function itemHtml(x) {
    return '<div class="it ' + x.lv + '">' + srcTag(x.src) + esc(x.t) + (x.hit ? '<span class="hit">命中：' + esc(x.hit) + '</span>' : '') + '</div>';
  }

  function renderResult(res, secs) {
    var h = '', k = res.kind, role = R.ROLE[k];
    h += '<div class="legend">出處：' + ['jc', 'bj', 'zl', 'xy', 'xt'].map(function (s) { return srcTag(s); }).join('') +
      '<br>教材＝課堂投影片；筆記＝老師筆記／分享；資料＝學員提供的資料；學員確認＝你確認過的計法；系統＝程式計算或串連。黃底「命中」＝這組號碼確實出現的數字。</div>';

    h += '<div class="card"><h2 class="card-t">本次分析：' + esc(role.tag) + '</h2>';
    var steps = res.prep.steps || [];
    if (steps.length) h += '<ul class="steps">' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>';
    h += '<p>計算用數字：<span class="digits">' + esc(res.digits) + '</span></p>';
    if (k === 'phone' && state.profile) h += '<p class="meta">身份：' + esc(D.PROFILE_NAME[state.profile]) + '</p>';
    h += '</div>';

    h += '<div class="card"><h2 class="card-t">重點</h2><div class="sum">' + R.summary(res, secs).map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div><div class="chips">';
    E.STAR_ORDER.forEach(function (s) { if (res.counts[s]) h += '<span class="chip ' + S[s].pol + '">' + nm(s) + ' ×' + res.counts[s] + '</span>'; });
    h += '</div></div>';

    h += '<div class="card"><h2 class="card-t">數組拆解</h2><table class="pairs">';
    res.pairs.forEach(function (p) {
      var st = S[p.star];
      var lv = p.score != null ? ' · ' + p.score + ' 分（' + E.LEVEL_NAME[p.level] + '）' : '';
      var fol = p.follow ? '伏位，跟上一組「' + nm(p.follow) + '」' : '';
      var notes = [fol].concat(p.notes).filter(Boolean);
      h += '<tr><td><span class="pbox">' + esc(p.display) + '</span></td><td><span class="star ' + st.pol + '">' + nm(p.star) + '</span> <span class="meta">' + (st.pol === '平' ? '平' : st.pol + '星') + ' · ' + esc(st.grade) + lv + '</span>' +
        notes.map(function (n) { return '<span class="note">' + esc(n) + '</span>'; }).join('') + '</td></tr>';
    });
    h += '</table><p class="meta">分數按黃表：最強 100、次強 75、次弱 50、最弱 25（掉轉同分）。</p></div>';

    if (k === 'id') h += renderCycles(res);

    secs.forEach(function (s) {
      h += '<div class="card" id="sec-' + s.id + '"><h2 class="card-t">' + esc(s.title) + '</h2>' + (s.intro ? '<p class="intro">' + (s.src ? srcTag(s.src) : '') + esc(s.intro) + '</p>' : '') + s.items.map(itemHtml).join('') + '</div>';
    });

    h += '<div class="card"><h2 class="card-t">這組出現的星（教材八大命格解讀）</h2>';
    var seen = [];
    res.pairs.forEach(function (p) { if (seen.indexOf(p.star) < 0) seen.push(p.star); });
    seen.forEach(function (s) { h += starBlock(s, false); });
    h += '</div>';
    return h;
  }

  function renderCycles(res) {
    var h = '<div class="card"><h2 class="card-t">身份證流年走勢</h2>', cur = null;
    var b = $('idBirth').value;
    if (b) {
      try {
        cur = E.currentSegment(res.cycles, b, todayIso());
        var cx = res.cycles[cur.idxXu], cs = res.cycles[cur.idxShi];
        h += '<div class="now-box">' + srcTag('xy') + '今日農曆' + cur.todayLunar.month + '月' + cur.todayLunar.day + '日（' + (cur.afterMidAutumn ? '已過中秋' : '未過中秋') + '）。虛歲 ' + cur.xu + ' 歲 → 正行 <b>' + cx.from + '–' + cx.to + ' 歲「' + esc(cx.pair.pair) + '」' + nm(cx.star) + '</b>。';
        if (cur.idxXu !== cur.idxShi) h += '<br>如果用實歲（' + cur.shi + ' 歲）計，則是 ' + cs.from + '–' + cs.to + ' 歲「' + esc(cs.pair.pair) + '」' + nm(cs.star) + '。【虛歲／實歲待老師確認】';
        else h += '（用實歲 ' + cur.shi + ' 歲計亦是同一段）';
        h += '</div>';
      } catch (e) { h += '<p class="err">' + esc(e.message) + '</p>'; }
    }
    h += '<div class="cyc">';
    res.cycles.forEach(function (c, i) {
      var st = S[c.star], k = c.star;
      var nowCls = cur && i === cur.idxXu ? ' now' : '';
      h += '<div class="cy ' + st.pol + nowCls + '"><div class="age">' + c.from + '–' + c.to + ' 歲　<span class="pbox">' + esc(c.pair.pair) + '</span> <span class="star ' + st.pol + '">' + nm(k) + '</span> <span class="meta">' + esc(st.grade) + (c.followed ? '，伏位跟上一段' : '') + (c.round > 1 ? '，第 ' + c.round + ' 輪' : '') + '</span></div>';
      h += '<div class="five">' + srcTag('bj') + '流年運勢：' + D.LIUNIAN5[k].map(function (t, j) { return (j + 1) + '. ' + esc(t); }).join('　') + '</div>';
      h += '<div class="five">' + srcTag('jc') + '流年走勢：' + esc(D.LIUNIAN[k]) + '</div>';
      h += '<dl>' + srcTag('jc') + '<dt>事業</dt><dd>' + esc(D.CAREER[k]) + '</dd><dt>感情</dt><dd>' + esc(D.LOVE[k]) + '</dd><dt>健康</dt><dd>' + esc(D.HEALTH[k]) + '</dd></dl></div>';
    });
    h += '</div><p class="meta">「流年運勢」五點筆記的原圖未在資料夾，文字取自舊工具，待核對。</p></div>';
    return h;
  }

  function starBlock(k, full) {
    var st = S[k], d = D.STAR[k];
    var h = '<div class="starcard"><h3><span class="star ' + st.pol + '">' + nm(k) + '</span><span class="tag ' + st.pol + '">' + esc(st.grade) + '</span> <span class="meta">（' + st.wx + '）' + esc(d.trait) + '</span></h3>';
    h += '<p class="lvl">' + st.levels.map(function (lv, i) { return E.LEVEL_NAME[i] + ' ' + lv.join('／') + '（' + E.LEVEL_SCORE[i] + '）'; }).join('　') + '</p>';
    if (d.intro) h += '<p>' + srcTag('jc') + esc(d.intro) + '</p>';
    h += '<p>' + srcTag('jc') + '核心象意：' + esc(d.core) + '</p>';
    h += '<div class="six">' + [['優點', d.pros], ['缺點', d.cons], ['事業', d.job], ['錢財', d.wealth], ['感情', d.love], ['健康', d.health]].map(function (x) { return '<div><b>' + x[0] + '</b>' + esc(x[1]) + '</div>'; }).join('') + '</div>';
    if (d.extra.length) h += '<ul class="plain">' + d.extra.map(function (t) { return '<li>' + srcTag('jc') + esc(t) + '</li>'; }).join('') + '</ul>';
    if (full) {
      var rows = [['流年走勢', D.LIUNIAN[k]], ['適合的工作', D.CAREER[k]], ['適合的行業', D.INDUSTRY[k]], ['財運特征', D.WEALTH[k]], ['感情婚姻', D.LOVE[k]], ['健康特征', D.HEALTH[k]], ['如何成交', D.DEAL[k]], ['車牌', D.PLATE[k]], ['銀行卡', D.BANK[k]], ['化解', D.RESOLVE[k] ? '用' + D.RESOLVE[k] : ''], ['識人交友（多的）', D.FRIEND[k]], ['合作談判（多的）', D.NEGOTIATE[k]]];
      h += '<table class="tbl">' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<tr><th>' + r[0] + '</th><td>' + esc(r[1]) + '</td></tr>'; }).join('') + '</table>';
      if (D.SALES[k]) h += '<p>' + srcTag('bj') + '銷售攻略：' + esc(D.SALES[k]) + '</p>';
      if (D.PEOPLE[k]) h += '<p>' + srcTag('bj') + '代表人物：' + esc(D.PEOPLE[k].who) + '。特質：' + esc(D.PEOPLE[k].trait) + '。解釋：' + esc(D.PEOPLE[k].why) + '</p>';
      if (D.COOP[k]) h += '<p>' + srcTag('jc') + '合作與風險：' + esc(D.COOP[k].pts.join(' ')) + ' 建議：' + esc(D.COOP[k].adv) + '</p>';
    }
    return h + '</div>';
  }

  function renderWiki() {
    var h = '<div class="legend">出處：' + ['jc', 'bj', 'zl', 'xy', 'xt'].map(srcTag).join('') + '</div>';
    E.STAR_ORDER.forEach(function (k) { h += starBlock(k, true); });
    function list(title, arr, src) { return '<div class="card"><h2 class="card-t">' + title + '</h2><ul class="plain">' + arr.map(function (t) { return '<li>' + srcTag(src) + esc(t) + '</li>'; }).join('') + '</ul></div>'; }
    h += list('如何看手機號碼的好壞', D.PHONE_RULE_TEXT.end, 'jc');
    h += list('絕對定律', D.PHONE_RULE_TEXT.law, 'jc');
    h += list('絕對不能用的磁場', D.PHONE_RULE_TEXT.never, 'jc');
    h += list('分析手機號碼的次序（例子：6468 9726 → 禍害 禍害 天醫 禍害 五鬼 天醫 延年）', D.PHONE_RULE_TEXT.order, 'jc');
    h += list('手機號碼後五位 0（宮位、身體部位）', D.ZERO_POS.map(function (z) { return z.note + '（' + z.palace + '：' + z.short + '；身體：' + z.body + '）'; }), 'jc');
    h += list('使用者身份：老年人', D.PROFILE.elder, 'jc') + list('使用者身份：女性', D.PROFILE.female.concat(['女人不能用的號碼：' + D.WOMEN_BAN.nums.join('、') + ' 等等', D.WOMEN_BAN.married, D.WOMEN_BAN.single]), 'jc') + list('使用者身份：學生', D.PROFILE.student, 'jc') + list('使用者身份：男性', D.PROFILE.male, 'jc');
    h += list('大延年（19／91）至陽至剛，女性一定不能使用', D.BIG_YANNIAN_FEMALE.map(function (t, i) { return (i + 1) + '、' + t; }), 'jc');
    h += list('號碼清單', D.NUM_LISTS.map(function (L) { return L.name + '（' + L.sub + '）：' + L.list.join('、'); }), 'jc');
    h += list('疾病號及任何位置', D.DISEASE.map(function (x) { return x.cat + '：' + x.t; }).concat(D.ANYPOS, Object.keys(D.DISEASE_COND).map(function (k) { return D.DISEASE_COND[k]; })), 'jc');
    h += list('三數成像常用語', D.SANSHU.map(function (c) { return nm(c[0]) + '＋' + nm(c[1]) + '——' + c[2]; }), 'jc');
    h += list('不同命格組合的健康特征（組合）', D.HEALTH_COMBO.map(function (c) { return c.t; }), 'jc');
    h += list('不同命格組合的感情，婚姻特征（組合）', D.LOVE_COMBO.map(function (c) { return c.t; }), 'jc');
    h += list('不同的崗位：配合適的磁場', D.ROLE.map(function (r) { return r[0] + '：配上「' + r[1] + '」的數字磁場 ' + r[2]; }), 'jc');
    h += list('＋生天延', [D.SHENGTIANYAN.join('　')], 'jc');
    h += list('手機尾號性格：六煞／禍害／五鬼', [
      '六煞（16，47，38，29）關鍵詞：' + D.TAIL.liusha.kw + '。' + D.TAIL.liusha.feat + D.TAIL.liusha.note,
      '禍害（17，89，46，23）關鍵詞：' + D.TAIL.huohai.kw + '。' + D.TAIL.huohai.feat + D.TAIL.huohai.note,
      '五鬼（18，79，36，24）：' + D.WUGUI_NOTE.join('')
    ], 'bj');
    h += list('老師筆記', Object.keys(D.NOTES).map(function (k) { var n = D.NOTES[k]; return typeof n === 'string' ? n : n.t; }).concat([D.LIUSHA5.bad, '六煞中有 5（156，457，358，259）：' + D.LIUSHA5.five]), 'bj');
    h += list('吉星後接凶星（學員提供資料）', Object.keys(D.JI_XIONG).map(function (key) { var a = key.split('|'), d = D.JI_XIONG[key]; return nm(a[0]) + '＋' + nm(a[1]) + '（例：' + d[0] + '）批斷問題：' + d[1] + ' 原義：' + d[2]; }), 'zl');
    h += list('車牌', Object.keys(D.PLATE).map(function (k) { return nm(k) + '：' + D.PLATE[k]; }).concat(D.PLATE_COMBO.map(function (c) { return c.t; }), [D.PLATE_LIUSHA], D.PLATE_EXAMPLES), 'jc');
    h += list('銀行卡／密碼', Object.keys(D.BANK).map(function (k) { return nm(k) + '：' + D.BANK[k]; }).concat(D.BANK_COMBO.map(function (c) { return c.t; }), ['不好的銀行咭密碼結尾：' + D.BANK_BAD_END.join('；')], ['守不住錢財的密碼特徵：' + D.PASSWORD_KEEP.join('；')]), 'jc');
    h += list('不好的產品定價設定結尾', D.PRICE_BAD.map(function (x) { return x[0] + '：' + x[1]; }).concat(D.PRICE_EXAMPLES), 'jc');
    h += list('2026 丙午年必須警惕的手機號碼', [D.Y2026.jueming.t, D.Y2026.sensitiveIntro + ' ' + Object.keys(D.Y2026.sensitive).map(function (k) { return k + '：' + D.Y2026.sensitive[k]; }).join('；'), D.Y2026.zero, D.Y2026.wugui.t], 'bj');
    var J = D.JUEMING_DEEP;
    h += list('絕命深度分析', [J.intro, J.energy, J.three, J.rule, J.money, J.invest, J.job, D.NOTES.manJue, D.NOTES.jue121], 'bj');
    h += list('銷售攻略', [D.SALES_INTRO, D.SALES_SCORE, '課堂總結：較易成交為六煞、天醫、絕命；相對難搞為延年。'], 'bj');
    $('wiki').innerHTML = h;
  }

  function renderRules() {
    var h = '<div class="card"><h2 class="card-t">各類號碼的計法</h2>';
    E.KINDS.forEach(function (k) { h += '<h3>' + esc(R.ROLE[k].tag) + '</h3><p>' + srcTag(R.ROLE[k].src) + esc(R.ROLE[k].t) + '</p><p>' + srcTag('xy') + esc(R.SPLIT[k]) + '</p>'; });
    h += '</div><div class="card"><h2 class="card-t">共通規則</h2><ul class="plain">' + [
      ['xy', '英文字母：身份證用雙位數（A＝01、B＝02…）；其他所有情況用單位數（A＝1…I＝9，J＝10…Z＝26）。'],
      ['xy', '伏位（11、22 等，及含 0／5 不成星的組）跟上一組的星；第一組前面沒有星就保留伏位。'],
      ['xy', '計分：每組按黃表級數計分（100／75／50／25），伏位組的分數加到它所跟的星。例：91558881 → 五鬼 350 分、延年 100 分。'],
      ['xy', '出生命格：數哪顆星最多；數目相同，比較黃表上最強的一組。例：52702 → 伏 天 天 天 → 天醫命格。'],
      ['xy', '出生日期：1963 年 8 月 20 日 → 農曆七月初二 → 1963－1911＝52 → 52702；1985 年 9 月 16 日 → 農曆八月初二 → 74802。年份一律用新曆年。'],
      ['xy', '身份證：K368717(1) → 113687171 → 11、13、36、68、87、71、17、71，之後由 11 再開始（11 跟上一段禍害）。']
    ].map(function (x) { return '<li>' + srcTag(x[0]) + esc(x[1]) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="card"><h2 class="card-t">待老師確認</h2>' + [
      '2000 年出生減 1911 還是減 1971？暫時減 1911。',
      '閏月出生照寫月份數字（閏四月初五寫 405）？暫時照寫。',
      '流年歲數用虛歲還是實歲？暫時用虛歲，同時列出實歲結果。',
      '門牌、銀行帳號的 0／5 是否跟車牌同一套拆法？暫時跟車牌。',
      '車牌「共同數不看，只看變異數」：現時理解為重複數字（如 353 的 33）作伏位跟前，計法與老師例子 A9A353 一致。',
      '「流年運勢」五點筆記原圖未在資料夾，文字取自舊工具轉錄。',
      '絕命深度筆記寫「47，38（三、四級的低能量）」，47、38 屬六煞；絕命三、四級為 48、37。',
      '「太多天醫」以 3 組或以上計；「凶星太多」以 2 組或以上計：教材未寫明數目，屬系統設定。'
    ].map(function (t) { return '<div class="pending">' + esc(t) + '</div>'; }).join('') + '</div>';
    $('rules').innerHTML = h;
  }

  function bind() {
    document.querySelector('.tabs').addEventListener('click', function (e) {
      var b = e.target.closest('.tab'); if (!b) return;
      [].forEach.call(document.querySelectorAll('.tab'), function (t) { t.classList.toggle('on', t === b); });
      [].forEach.call(document.querySelectorAll('.panel'), function (p) { p.classList.toggle('on', p.id === 'tab-' + b.dataset.tab); });
    });
    $('kinds').addEventListener('click', function (e) { var b = e.target.closest('.pill'); if (b) setKind(b.dataset.kind); });
    $('profiles').addEventListener('click', function (e) { var b = e.target.closest('.pill'); if (b) setProfile(b.dataset.profile); });
    $('go').addEventListener('click', run);
    $('num').addEventListener('keydown', function (e) { if (e.key === 'Enter') run(); });
    $('clear').addEventListener('click', function () { $('num').value = ''; $('birth').value = ''; $('idBirth').value = ''; $('out').innerHTML = ''; $('err').textContent = ''; });
    var tt = $('toTop');
    window.addEventListener('scroll', function () { tt.classList.toggle('show', window.scrollY > 600); }, { passive: true });
    tt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  }

  if (!E || !D || !R) { document.body.insertAdjacentHTML('afterbegin', '<p class="err">程式未能載入，請重新整理。</p>'); return; }
  if (!window.solarLunar) $('err').textContent = '萬年曆未能載入，出生日期及流年現時段暫時無法計算，請重新整理。';
  bind(); setKind('phone'); renderWiki(); renderRules();
})();
