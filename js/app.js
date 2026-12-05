/* 好命密碼 · 畫面 */
(function () {
  'use strict';
  var E = window.HMEngine, D = window.HMData, R = window.HMRules;
  if (!E || !D || !R) { document.body.insertAdjacentHTML('afterbegin', '<p class="err">程式未能載入，請重新整理。</p>'); return; }
  var S = E.STARS;
  var state = { kind: 'phone', profile: [] };
  /* 男女只可揀一個；學生、老年人各自獨立，可以加揀 */
  var PGROUP = { male: 'sex', female: 'sex', student: 'student', elder: 'elder' };
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function nm(k) { return S[k].name; }
  function src(k) { return k ? '<span class="src ' + k + '">' + D.SRC[k] + '</span>' : ''; }
  function todayIso() { var t = new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); }
  var PH = { phone: '例如 98764321', id: '例如 A123456(7)', plate: '例如 AB1234', address: '例如 12B', account: '例如 012345678', other: '例如 VIP123' };

  /* ---------- 輸入 ---------- */
  function setKind(k) {
    state.kind = k;
    [].forEach.call(document.querySelectorAll('#kinds button'), function (b) { b.classList.toggle('on', b.dataset.kind === k); b.setAttribute('aria-checked', b.dataset.kind === k); b.tabIndex = b.dataset.kind === k ? 0 : -1; });
    $('roleHint').innerHTML = '<b>' + esc(R.ROLE[k].tag) + '</b>' + esc(R.ROLE[k].t);
    $('profileBox').hidden = k !== 'phone';
    $('textBox').hidden = k === 'birth';
    $('dateBox').hidden = k !== 'birth';
    $('dateHint').hidden = k !== 'birth';
    $('idBirthBox').hidden = k !== 'id';
    if (PH[k]) $('num').placeholder = PH[k];
    $('err').textContent = '';
    $('out').innerHTML = '';
    clrShow();
  }
  /* 清除掣：有輸入先顯示；撳一下清走號碼（或日期）及結果，游標返回輸入格 */
  function curInput() { return state.kind === 'birth' ? $('birth') : $('num'); }
  function clrShow() { [].forEach.call(document.querySelectorAll('.clr'), function (b) { b.disabled = !curInput().value; }); }
  function setProfile(p) {
    /* 同組只可揀一個；再撳一次取消 */
    var on = state.profile.indexOf(p) >= 0;
    state.profile = state.profile.filter(function (x) { return PGROUP[x] !== PGROUP[p]; });
    if (!on) state.profile.push(p);
    [].forEach.call(document.querySelectorAll('#profiles button'), function (b) {
      var sel = state.profile.indexOf(b.dataset.profile) >= 0;
      b.classList.toggle('on', sel); b.setAttribute('aria-pressed', sel ? 'true' : 'false');
    });
  }
  function run() {
    $('err').textContent = ''; markErr(false);
    var raw = state.kind === 'birth' ? $('birth').value : $('num').value;
    var res;
    try { res = E.analyse(state.kind, raw); }
    catch (e) { $('err').textContent = e.message; $('out').innerHTML = ''; markErr(true); $('sr').textContent = ''; return; }
    var secs = R.build(res, { profile: state.profile, today: new Date() });
    $('out').innerHTML = renderResult(res, secs);
    beadLines();
    $('out').firstElementChild.scrollIntoView({ behavior: 'smooth', block: 'start' });
    /* 讀屏：讀出解讀完成及總結 */
    var vd = document.querySelector('#out .verdict');
    $('sr').textContent = '';
    setTimeout(function () { $('sr').textContent = '解讀完成：' + res.digits + '。' + (vd ? vd.innerText.replace(/\s*\n\s*/g, '；') : ''); }, 60);
  }
  /* 出錯時標明輸入格有錯，並連去錯誤提示 */
  function markErr(on) {
    [$('num'), $('birth')].forEach(function (el) {
      if (on && el === curInput()) { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', 'err'); }
      else { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); }
    });
  }

  /* 珠串換行時，新一行開頭不畫連接線 */
  function beadLines() {
    var prev = null;
    [].forEach.call(document.querySelectorAll('#out .bead'), function (b) {
      b.classList.toggle('nl', !!prev && b.offsetTop > prev.offsetTop + 4);
      prev = b;
    });
  }
  var blT = null;
  window.addEventListener('resize', function () { clearTimeout(blT); blT = setTimeout(beadLines, 120); });
  window.addEventListener('beforeprint', beadLines);
  window.addEventListener('afterprint', beadLines);

  /* ---------- 洛書九宮軌跡 ---------- */
  var LS = { 4: [0, 0], 9: [1, 0], 2: [2, 0], 3: [0, 1], 5: [1, 1], 7: [2, 1], 8: [0, 2], 1: [1, 2], 6: [2, 2] };
  var COL = { '吉': '#2E7458', '凶': '#B3362B', '平': '#6B7780' };
  function luoshu(res) {
    var c = function (d) { var p = LS[d]; return [34 + p[0] * 66, 34 + p[1] * 66]; };
    var used = {}, lines = '', rings = '';
    res.pairs.forEach(function (p, i) {
      var a = p.pair.charAt(0), b = p.pair.charAt(1);
      if (!LS[a] || !LS[b]) return;
      used[a] = used[b] = 1;
      var col = COL[S[p.star].pol], dash = p.follow ? ' stroke-dasharray="4 4"' : '';
      if (a === b) { var q = c(a); rings += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + (22 + (i % 3) * 3) + '" fill="none" stroke="' + col + '" stroke-width="2"' + dash + ' opacity=".75"/>'; return; }
      var A = c(a), B = c(b);
      lines += '<line x1="' + A[0] + '" y1="' + A[1] + '" x2="' + B[0] + '" y2="' + B[1] + '" stroke="' + col + '" stroke-width="3" stroke-linecap="round"' + dash + ' opacity=".8"/>';
    });
    var cells = '';
    Object.keys(LS).forEach(function (d) {
      var q = c(d), on = used[d];
      cells += '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="15" fill="' + (on ? '#1C2421' : '#FBFCFA') + '" stroke="#D2DAD4"/>' +
        '<text x="' + q[0] + '" y="' + (q[1] + 5.5) + '" text-anchor="middle" font-size="16" font-weight="900" font-family="Noto Serif TC,serif" fill="' + (on ? '#fff' : '#9AA59F') + '">' + d + '</text>';
    });
    var first = res.pairs[0].pair.charAt(0), start = LS[first] ? c(first) : null;
    var st = start ? '<circle cx="' + start[0] + '" cy="' + start[1] + '" r="19" fill="none" stroke="#9C7E3A" stroke-width="2"/>' : '';
    return '<div class="luoshu"><svg viewBox="0 0 200 200" role="img" aria-label="號碼在洛書九宮的軌跡"><rect x="1" y="1" width="198" height="198" rx="14" fill="#F3F5F1" stroke="#D2DAD4"/>' +
      '<path d="M67 1V199M133 1V199M1 67H199M1 133H199" stroke="#E2E8E3"/>' + rings + lines + st + cells + '</svg><p>號碼在洛書九宮的走法</p><ul class="lslegend"><li><i class="j"></i>吉</li><li><i class="x"></i>凶</li><li><i class="f"></i>伏位</li><li><i class="o"></i>起點</li></ul></div>';
  }

  /* ---------- 結果 ---------- */
  var SN = E.STAR_ORDER.map(function (k) { return { n: S[k].name, c: S[k].pol === '吉' ? 'j' : S[k].pol === '凶' ? 'x' : 'f' }; });
  function colorStars(t) {
    var h = esc(t);
    SN.forEach(function (o) { h = h.split(o.n).join('<span class="sn ' + o.c + '">' + o.n + '</span>'); });
    return h;
  }
  /* 重點：冒號後面嘅後果；冇冒號嘅定律句，第一個逗號後面嘅後果；括號入面唔計 */
  function findOut(t, re, from) {
    var depth = 0;
    for (var i = from || 0; i < t.length; i++) {
      var ch = t.charAt(i);
      if (!depth && re.test(ch)) return i;
      if (ch === '（' || ch === '「' || ch === '【') depth++;
      else if (ch === '）' || ch === '」' || ch === '】') depth = Math.max(0, depth - 1);
    }
    return -1;
  }
  function wrapBold(t, a, b) { return colorStars(t.slice(0, a)) + '<strong>' + colorStars(t.slice(a, b)) + '</strong>' + colorStars(t.slice(b)); }
  function emph(t) {
    var k = t.indexOf('批斷問題：');
    if (k >= 0) { var e = t.indexOf('。', k); return wrapBold(t, k + 5, e < 0 ? t.length : e); }
    var i = findOut(t, /：/);
    if (i < 0 || i > 30) {
      i = /^(手機號碼|號碼中|凡|手機尾號|凶星|在任何位置|老年人|個人命格)/.test(t) ? findOut(t, /，/) : -1;
    }
    if (i < 0) return colorStars(t);
    var j = findOut(t, /[。；（【]/, i + 1); if (j < 0) j = t.length;
    if (j - i - 1 > 46) { var c = findOut(t, /[，、]/, i + 1); if (c > i + 2 && c - i - 1 <= 46) j = c; else return colorStars(t); }
    if (j - i - 1 < 2) return colorStars(t);
    return wrapBold(t, i + 1, j);
  }
  function rowHtml(x) {
    /* 原文有分點的（以換行分隔），每點另起一行 */
    var body = x.t.split('\n').map(function (t, i) { return i ? '<span class="pt">' + emph(t) + '</span>' : emph(t); }).join('');
    return '<div class="row ' + x.lv + '">' + body + ' <span class="meta">' + src(x.src) + (x.hit ? '<span class="hit">命中 ' + esc(x.hit) + '</span>' : '') + '</span></div>';
  }
  function secHtml(id, title, lead, inner, n, grp) {
    return '<section class="sec" data-g="' + (grp == null ? 0 : grp) + '" id="' + id + '"><h2>' + esc(title) + (n != null ? '<em>' + n + ' 項</em>' : '') + '</h2>' + (lead ? '<p class="lead">' + lead + '</p>' : '') + inner + '</section>';
  }

  function renderResult(res, secs) {
    var k = res.kind, h = '';
    var sum = R.summary(res, secs);
    var GROUP = { laws: 0, zero: 0, profile: 0, jixiong: 0, combo: 0, lists: 0, plate: 0, account: 0, story: 1, order: 1, birth: 1, idnote: 1, tail: 1, people: 1, industry: 1, address: 1, other: 1, sales: 2, jueming: 2, y2026: 2, resolve: 2, plateex: 2 };
    function g(id) { return GROUP[id] != null ? GROUP[id] : 1; }

    h += '<div class="chart"><div class="lhs"><span class="kind">' + esc(R.ROLE[k].tag) + '</span>';
    h += '<p class="printonly">列印日期：' + new Date().toLocaleDateString('zh-HK') + '　紅＝凶、綠＝吉、灰＝伏位</p>';
    h += '<div class="bignum">' + esc(res.digits) + '</div>';
    var steps = (res.prep.steps || []).slice();
    if (k === 'phone' && state.profile.length) steps.push('身份：' + ['male', 'female', 'student', 'elder'].filter(function (x) { return state.profile.indexOf(x) >= 0; }).map(function (x) { return D.PROFILE_NAME[x]; }).join('、'));
    if (steps.length) h += '<ul class="steps">' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ul>';
    (res.prep.warns || []).forEach(function (w) { h += '<p class="fmtwarn">' + esc(w) + '</p>'; });

    h += '<p class="beadhead">每組顯示：數字、星名、吉凶類別及黃表分數；「跟」＝伏位跟上一組。</p>';
    h += '<div class="beads" role="list" aria-label="拆組結果">' + res.pairs.map(function (p) {
      var st = S[p.star];
      var m = p.follow ? '跟' + nm(p.follow) : (p.score != null ? st.grade + ' ' + p.score : st.grade);
      var notes = p.notes.filter(function (n) { return n.indexOf('不成星') < 0 && n.indexOf('不在八星') < 0; });
      return '<div class="bead ' + st.pol + (p.follow ? ' fol' : '') + '" role="listitem" aria-label="' + esc(p.display + '，' + nm(p.star) + '，' + m + (notes.length ? '，' + notes.join('；') : '')) + '" title="' + esc(notes.join('；')) + '"><span class="n">' + esc(p.display) + '</span><span class="s">' + nm(p.star) + '</span><span class="m">' + esc(m) + (notes.length ? '<br>' + esc(notes.join('；')) : '') + '</span></div>';
    }).join('') + '</div><p class="beadnote">大吉、小吉、大凶、小凶是星的類別；數字是能量，按黃表：最強 100、次強 75、次弱 50、最弱 25。' + esc(R.SPLIT[k]) + '</p>';

    h += '<ul class="verdict">' + sum.map(function (s) {
      var cls = /凶）|尾 0|缺少|凶的提示/.test(s) ? 'x' : (/吉）|命格/.test(s) ? 'j' : '');
      return '<li class="' + cls + '">' + esc(s) + '</li>';
    }).join('') + '</ul>';
    var SHORT = { laws: '手機定律', zero: '後五位 0', profile: '身份', jixiong: '吉後接凶', combo: '組合', lists: '號碼清單', plate: '車牌', account: '銀行', story: '由頭到尾', order: '分析次序', birth: '命格', idnote: '流年看法', tail: '尾號性格', people: '人物與合作', industry: '行業', address: '門牌', other: '其他數字', sales: '銷售', jueming: '絕命深度', y2026: '2026 年', resolve: '化解', plateex: '車牌例子' };
    var watch = [], seenW = {};
    secs.forEach(function (s) { if (s.id === 'story') return; s.items.forEach(function (x) {
      if (x.lv !== 'bad') return;
      var pre = (x.t.match(/^(男性|女性|學生|老年人) · /) || [''])[0], body = x.t.slice(pre.length);
      var br = body.match(/^【([^】]*)】/), pq = body.match(/批斷問題：([^。]*)/);
      var t;
      if (br && pq) t = br[1] + '：' + pq[1].split('、')[0];
      else {
        t = body.replace(/^【[^】]*】/, function (m) { return /^【[^】]*】[^；，。]*：/.test(body) ? m : m.slice(1, -1) + '：'; }).split(/[；，。]/)[0];
        var bi = t.indexOf('（');
        if (bi >= 8) t = t.slice(0, bi);
      }
      /* 有命中數字的，只取前段標題再註明命中，免得截出的半句與命中原因不符 */
      if (x.hit && t.indexOf('命中') < 0) {
        var ps = t.split('：');
        if (ps.length >= 3) t = ps.slice(0, 2).join('：') + '（命中 ' + x.hit + '）';
      }
      if (t.length > 40) t = t.slice(0, 40) + '…';
      t = pre + t;
      if (seenW[t]) return; seenW[t] = 1;
      /* 同一組星講同一樣嘢（例如女性身份及組合都講六煞＋絕命婦科病），只列一次並註明兩處 */
      var stars = (t.match(/生氣|天醫|延年|伏位|六煞|禍害|五鬼|絕命/g) || []).sort().join('');
      var rest = t.replace(/生氣|天醫|延年|伏位|六煞|禍害|五鬼|絕命|[^\u4e00-\u9fff]/g, '');
      var dup = stars.length >= 4 && watch.filter(function (w) {
        if (w[2] !== stars) return false;
        for (var i = 0; i < rest.length - 1; i++) if (w[3].indexOf(rest.substr(i, 2)) >= 0) return true;
        return false;
      })[0];
      if (dup) { if (dup[4].indexOf(s.id) < 0) dup[4].push(s.id); return; }
      watch.push([s.id, t, stars, rest, [s.id]]);
    }); });
    if (watch.length) h += '<div class="watch"><b>要留意</b>' + watch.slice(0, 6).map(function (w) { return '<a href="#s-' + w[0] + '">' + esc(w[1]) + (w[4].length > 1 ? '（見' + w[4].map(function (id) { return SHORT[id] || id; }).join('、') + '）' : '') + '</a>'; }).join('') + (watch.length > 6 ? '<span>另有 ' + (watch.length - 6) + ' 項，見下面紅色標示</span>' : '') + '</div>';
    h += '<p class="colorkey"><span class="ck x"></span>紅：凶，要避免　<span class="ck w"></span>金：留意　<span class="ck j"></span>綠：吉　<span class="hit">命中</span> 這組號碼確實出現的數字</p>';
    h += '<div class="printbar"><button type="button" data-print="all">列印全部</button><button type="button" data-print="brief">精簡列印</button><span>精簡列印只印命盤、要留意、警示部分' + (k === 'id' ? ($('idBirth').value ? '及現時段與之後兩段流年' : '及流年') : '') + (k === 'birth' ? '及先天命格' : '') + '</span></div>';
    h += '</div>' + luoshu(res) + '</div>';

    var GNAME = ['警示', '運勢', '實用'];
    var groups = [[], [], []];
    if (k === 'id') groups[1].push(['flow', '流年', 0]);
    secs.forEach(function (s) {
      var bad = s.items.filter(function (x) { return x.lv === 'bad'; }).length;
      groups[g(s.id)].push(['s-' + s.id, SHORT[s.id] || s.title.replace(/（.*$/, ''), bad]);
    });
    groups[1].push(['starsec', '出現的星', 0]);
    h += '<nav class="jump" aria-label="跳到"><a class="tp" href="#s-topics">按主題看</a>' + groups.map(function (gr, gi) {
      if (!gr.length) return '';
      return '<span class="jg">' + GNAME[gi] + '</span>' + gr.map(function (n) { return '<a href="#' + n[0] + '">' + esc(n[1]) + (n[2] ? '<i>' + n[2] + '</i>' : '') + '</a>'; }).join('');
    }).join('') + '</nav>';

    function secOut(s) { return secHtml('s-' + s.id, s.title, (s.src ? src(s.src) + ' ' : '') + esc(s.intro), '<div class="rows">' + s.items.map(rowHtml).join('') + '</div>', s.items.length, g(s.id)); }
    var seen = [];
    res.pairs.forEach(function (p) { if (seen.indexOf(p.star) < 0) seen.push(p.star); });
    h += topicsHtml(seen, res);
    secs.filter(function (s) { return g(s.id) === 0; }).forEach(function (s) { h += secOut(s); });
    if (k === 'id') h += renderCycles(res);
    secs.filter(function (s) { return g(s.id) === 1; }).forEach(function (s) { h += secOut(s); });
    h += secHtml('starsec', '出現的星', src('jc') + ' 教材「八大命格解讀」原文', '<div class="stars">' + seen.map(function (s) { return starBlock(s, false); }).join('') + '</div>', null, 1);
    secs.filter(function (s) { return g(s.id) === 2; }).forEach(function (s) { h += secOut(s); });
    h += '<p class="legendline">出處：' + ['jc', 'bj', 'zl', 'xy', 'xt'].map(src).join('') + '教材＝課堂投影片；筆記＝老師筆記；資料＝學員提供；學員確認＝你確認的計法；系統＝程式計算。</p>';
    return h;
  }

  function renderCycles(res) {
    var h = '', cur = null, b = $('idBirth').value;
    if (b) {
      try {
        cur = E.currentSegment(res.cycles, b, todayIso());
        var cx = res.cycles[cur.idxXu], cs = res.cycles[cur.idxShi];
        h += '<div class="nowbox">' + src('xy') + ' 今日農曆' + cur.todayLunar.month + '月' + cur.todayLunar.day + '日，' + (cur.afterMidAutumn ? '已過中秋' : '未過中秋') + '。虛歲 ' + cur.xu + ' 歲，現正行 <b>' + cx.from + '–' + cx.to + ' 歲「' + esc(cx.pair.pair) + '」' + nm(cx.star) + '</b>。' +
          (cur.idxXu !== cur.idxShi ? '若用實歲（' + cur.shi + ' 歲）計，則是 ' + cs.from + '–' + cs.to + ' 歲「' + esc(cs.pair.pair) + '」' + nm(cs.star) + '。虛歲／實歲待老師確認。' : '用實歲 ' + cur.shi + ' 歲計亦是同一段。') + '</div>';
      } catch (e) { h += '<p class="err">' + esc(e.message) + '</p>'; }
    }
    h += '<div class="timeline">' + res.cycles.map(function (c, i) {
      var st = S[c.star], k = c.star;
      /* 精簡列印只印現時段（虛歲及實歲）及之後兩段 */
      var lo = cur ? Math.min(cur.idxXu, cur.idxShi) : -1, near = cur && i >= lo && i <= cur.idxXu + 2;
      return '<div class="seg-y ' + st.pol + (cur && i === cur.idxXu ? ' now' : '') + (near ? ' near' : '') + '"><div class="age">' + c.from + '–' + c.to + '<small>歲' + (c.round > 1 ? '・第 ' + c.round + ' 輪' : '') + '</small></div><div>' +
        '<div class="who">「' + esc(c.pair.pair) + '」' + nm(k) + ' <span class="src xt">' + esc(st.grade) + (c.followed ? '，伏位跟上一段' : '') + '</span></div>' +
        '<p>' + src('bj') + ' ' + D.LIUNIAN5[k].map(function (t, j) { return (j + 1) + '. ' + esc(t); }).join('　') + '</p>' +
        '<p>' + src('jc') + ' ' + esc(D.LIUNIAN[k]) + '</p>' +
        '<p>' + src('jc') + ' <b>事業</b> ' + esc(D.CAREER[k]) + '　<b>感情</b> ' + esc(D.LOVE[k]) + '　<b>健康</b> ' + esc(D.HEALTH[k]) + '</p></div></div>';
    }).join('') + '</div>';
    if (cur) h += '<p class="printonly briefonly">精簡列印只印現時段及之後兩段；完整流年請用「完整列印」或在畫面查看。</p>';
    return secHtml('flow', '身份證流年', '0–13 歲第一段，之後每 5 年一段至 98 歲。流年運勢五點筆記的原圖未在資料夾，文字取自舊工具，待核對。', h);
  }

  /* 速記表一格：「+」＝與上一項同一句，「!」＝原表紅字 */
  function quickText(c) {
    return c.map(function (x, j) {
      var glue = j ? '、' : '';
      if (x.charAt(0) === '+') { glue = ''; x = x.slice(1); }
      return glue + (x.charAt(0) === '!' ? '<b class="hot">' + esc(x.slice(1)) + '</b>' : esc(x));
    }).join('');
  }

  /* 按主題看：把出現的星在同一主題的速記表關鍵詞放在一起，每行連到該星的完整解讀 */
  var TOPICS = [['事業', [2]], ['財運', [3]], ['婚姻', [4]], ['健康', [5]], ['學習', [6]], ['性格', [0, 1]]];
  function topicsHtml(seen, res) {
    var cnt = {}; res.pairs.forEach(function (q) { cnt[q.star] = (cnt[q.star] || 0) + 1; });
    var stars = seen.filter(function (k) { return D.QUICK[k]; });
    if (!stars.length) return '';
    var inner = '<div class="topics">' + TOPICS.map(function (tp) {
      return '<div class="topic"><h3>' + tp[0] + '</h3><ul>' + stars.map(function (k) {
        var cls = S[k].pol === '吉' ? 'j' : S[k].pol === '凶' ? 'x' : 'f';
        var txt = tp[1].map(function (i) { return (tp[1].length > 1 ? (i ? '不好：' : '好：') : '') + quickText(D.QUICK[k][i]); }).join('；');
        return '<li><a class="sn ' + cls + '" href="#st-' + k + '">' + nm(k) + '<small>' + cnt[k] + ' 組</small></a>' + txt + '</li>';
      }).join('') + '</ul></div>';
    }).join('') + '</div>';
    return secHtml('s-topics', '按主題看', src('bj') + ' 「八星詳情速記表」關鍵詞，只列這組號碼出現的星（組數連跟它的伏位）；撳星名看該星完整解讀。', inner, null, 0);
  }

  function starBlock(k, full) {
    var st = S[k], d = D.STAR[k];
    var h = '<article class="star ' + st.pol + '"' + (full ? '' : ' id="st-' + k + '"') + '><h3>' + nm(k) + '<span class="g">' + esc(st.grade) + '</span></h3>';
    h += '<p class="sub">' + st.wx + '｜' + esc(d.trait) + '｜核心象意：' + esc(d.core) + '<br>' + st.levels.map(function (lv, i) { return lv.join(' ') + '（' + E.LEVEL_SCORE[i] + '）'; }).join('　') + '</p>';
    if (d.intro) h += '<p>' + esc(d.intro) + '</p>';
    h += '<dl>' + [['優點', d.pros], ['缺點', d.cons], ['事業', d.job], ['錢財', d.wealth], ['感情', d.love], ['健康', d.health]].map(function (x) { return '<dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl>';
    if (D.QUICK[k]) h += '<div class="quick"><p class="sub">' + src('bj') + ' 八星詳情速記表</p><dl>' + D.QUICK[k].map(function (c, i) {
      return '<dt>' + D.QUICK_COLS[i] + '</dt><dd>' + quickText(c) + '</dd>';
    }).join('') + '</dl></div>';
    if (d.extra.length) h += '<ul>' + d.extra.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
    if (full) {
      var rows = [['流年', D.LIUNIAN[k]], ['工作', D.CAREER[k]], ['行業', D.INDUSTRY[k]], ['財運', D.WEALTH[k]], ['婚姻', D.LOVE[k]], ['健康', D.HEALTH[k]], ['成交', D.DEAL[k]], ['車牌', D.PLATE[k]], ['銀行', D.BANK[k]], ['化解', D.RESOLVE[k] ? '用' + D.RESOLVE[k] : ''], ['交友', D.FRIEND[k]], ['談判', D.NEGOTIATE[k]], ['銷售', D.SALES[k]]];
      h += '<div class="more"><dl>' + rows.filter(function (r) { return r[1]; }).map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl>';
      if (D.PEOPLE[k]) h += '<p class="sub" style="margin-top:8px">' + src('bj') + ' 代表人物：' + esc(D.PEOPLE[k].who) + '。' + esc(D.PEOPLE[k].why) + '</p>';
      if (D.SALES_CLASS[k]) h += '<p class="sub">' + src('bj') + ' 成交技巧（課堂筆記）：' + esc(D.SALES_CLASS[k].join(' ')) + '</p>';
      if (D.COOP[k]) h += '<p class="sub">' + src('jc') + ' 合作與風險：' + esc(D.COOP[k].pts.join(' ')) + ' 建議：' + esc(D.COOP[k].adv) + '</p>';
      h += '</div>';
    }
    return h + '</article>';
  }

  /* ---------- 百科 ---------- */
  function renderWiki() {
    var heads = [];
    var WS = { '如何看手機號碼的好壞': '號碼好壞', '絕對不能用的磁場': '不能用的磁場', '分析手機號碼的次序': '分析次序', '手機號碼後五位 0': '後五位 0', '使用者：老年人': '老年人', '使用者：女性': '女性', '使用者：學生': '學生', '使用者：男性': '男性',
      '疾病號及任何位置': '疾病號', '三數成像常用語': '三數成像', '命格組合：健康': '健康組合', '命格組合：感情婚姻': '婚姻組合', '不同的崗位配合適的磁場': '崗位配磁場',
      '不好的產品定價設定結尾': '產品定價', '2026 丙午年必須警惕的手機號碼': '2026 警惕號碼' };
    var h = '<div class="doc"><div class="stars">' + E.STAR_ORDER.map(function (k) { return '<div id="w-' + k + '">' + starBlock(k, true) + '</div>'; }).join('') + '</div>';
    function list(title, arr, s) { var id = 'w-h' + heads.length; var sh = title.replace(/（.*$/, ''); heads.push([id, WS[sh] || sh]); return '<h2 id="' + id + '">' + esc(title) + '</h2><div class="rows">' + arr.map(function (t) { return '<div class="row">' + esc(t) + '<div class="meta">' + src(s) + '</div></div>'; }).join('') + '</div>'; }
    h += list('如何看手機號碼的好壞', D.PHONE_RULE_TEXT.end, 'jc');
    h += list('絕對定律', D.PHONE_RULE_TEXT.law, 'jc');
    h += list('絕對不能用的磁場', D.PHONE_RULE_TEXT.never, 'jc');
    h += list('分析手機號碼的次序（例：6468 9726 → 禍害 禍害 天醫 禍害 五鬼 天醫 延年）', D.PHONE_RULE_TEXT.order, 'jc');
    h += list('手機號碼後五位 0', D.ZERO_POS.map(function (z) { return z.note + '（' + z.palace + '：' + z.short + '；身體：' + z.body + '）'; }), 'jc');
    h += list('使用者：老年人', D.PROFILE.elder, 'jc') + list('使用者：女性', D.PROFILE.female.concat(['女人不能用的號碼：' + D.WOMEN_BAN.nums.join('、') + ' 等等', D.WOMEN_BAN.married, D.WOMEN_BAN.single]), 'jc') + list('使用者：學生', D.PROFILE.student, 'jc') + list('使用者：男性', D.PROFILE.male, 'jc');
    h += list('大延年（19／91）至陽至剛，女性一定不能使用', D.BIG_YANNIAN_FEMALE.map(function (t, i) { return (i + 1) + '、' + t; }), 'jc');
    h += list('號碼清單', D.NUM_LISTS.map(function (L) { return L.name + '（' + L.sub + '）：' + L.list.join('、'); }), 'jc');
    h += list('疾病號及任何位置', D.DISEASE.map(function (x) { return x.cat + '：' + x.t; }).concat(D.ANYPOS, Object.keys(D.DISEASE_COND).map(function (k) { return D.DISEASE_COND[k]; })), 'jc');
    h += list('三數成像常用語', D.SANSHU.map(function (c) { return nm(c[0]) + '＋' + nm(c[1]) + '：' + c[2]; }), 'jc');
    h += list('命格組合：健康', D.HEALTH_COMBO.map(function (c) { return c.t; }), 'jc');
    h += list('命格組合：感情婚姻', D.LOVE_COMBO.map(function (c) { return c.t; }), 'jc');
    h += list('不同的崗位配合適的磁場', D.ROLE.map(function (r) { return r[0] + '：配上「' + r[1] + '」' + r[2]; }), 'jc');
    h += list('＋生天延', [D.SHENGTIANYAN.join('　')], 'jc');
    h += list('手機尾號性格', ['六煞（16，47，38，29）關鍵詞：' + D.TAIL.liusha.kw + '。' + D.TAIL.liusha.feat + D.TAIL.liusha.note, '禍害（17，89，46，23）關鍵詞：' + D.TAIL.huohai.kw + '。' + D.TAIL.huohai.feat + D.TAIL.huohai.note, '五鬼（18，79，36，24）：' + D.WUGUI_NOTE.join('')], 'bj');
    h += list('老師筆記', Object.keys(D.NOTES).map(function (k) { var n = D.NOTES[k]; return typeof n === 'string' ? n : n.t; }).concat([D.LIUSHA5.bad, '六煞中有 5（156，457，358，259）：' + D.LIUSHA5.five]), 'bj');
    h += list('吉星後接凶星', Object.keys(D.JI_XIONG).map(function (key) { var a = key.split('|'), d = D.JI_XIONG[key]; return nm(a[0]) + '＋' + nm(a[1]) + '（例：' + d[0] + '）批斷問題：' + d[1] + ' 原義：' + d[2]; }), 'zl');
    h += list('車牌', Object.keys(D.PLATE).map(function (k) { return nm(k) + '：' + D.PLATE[k]; }).concat(D.PLATE_COMBO.map(function (c) { return c.t; }), [D.PLATE_LIUSHA], D.PLATE_EXAMPLES), 'jc');
    h += list('銀行卡／密碼', Object.keys(D.BANK).map(function (k) { return nm(k) + '：' + D.BANK[k]; }).concat(D.BANK_COMBO.map(function (c) { return c.t; }), ['不好的銀行卡密碼結尾：' + D.BANK_BAD_END.join('；'), '守不住錢財的密碼特徵：' + D.PASSWORD_KEEP.join('；')]), 'jc');
    h += list('不好的產品定價設定結尾', D.PRICE_BAD.map(function (x) { return x[0] + '：' + x[1]; }).concat(D.PRICE_EXAMPLES), 'jc');
    h += list('2026 丙午年必須警惕的手機號碼', [D.Y2026.jueming.t, D.Y2026.sensitiveIntro + ' ' + Object.keys(D.Y2026.sensitive).map(function (k) { return k + '：' + D.Y2026.sensitive[k]; }).join('；'), D.Y2026.zero, D.Y2026.wugui.t], 'bj');
    var J = D.JUEMING_DEEP;
    h += list('絕命深度分析', [J.intro, J.energy, J.three, J.rule, J.money, J.invest, J.job, D.NOTES.manJue, D.NOTES.jue121], 'bj');
    h += list('銷售攻略', [D.SALES_INTRO, D.SALES_SCORE, '課堂總結：較易成交為六煞、天醫、絕命；相對難搞為延年。'], 'bj');
    /* 頂部跳轉列：八粒星＋各部分資料，內容照舊全部直接顯示 */
    var nav = '<h2 class="sr-only">八星百科</h2><div class="jwrap"><button type="button" class="jarr" data-d="-1" aria-label="跳轉列向左捲">‹</button><nav class="jump wide" aria-label="跳到"><span class="jg">八星</span>' + E.STAR_ORDER.map(function (k) { return '<a href="#w-' + k + '">' + nm(k) + '</a>'; }).join('') +
      '<span class="jg">資料</span>' + heads.map(function (x) { return '<a href="#' + x[0] + '">' + esc(x[1]) + '</a>'; }).join('') + '</nav><button type="button" class="jarr" data-d="1" aria-label="跳轉列向右捲">›</button></div>';
    $('wiki').innerHTML = nav + h + '</div>';
    /* 電腦用滑鼠拉唔到橫向跳轉列：左右箭咀逐段捲 */
    var wn = $('wiki').querySelector('.jump.wide'), arrs = $('wiki').querySelectorAll('.jarr');
    function arrState() { if (!wn.clientWidth) return; arrs[0].disabled = wn.scrollLeft <= 2; arrs[1].disabled = wn.scrollLeft + wn.clientWidth >= wn.scrollWidth - 2; }
    [].forEach.call(arrs, function (b) { b.addEventListener('click', function () { wn.scrollBy({ left: +b.dataset.d * wn.clientWidth * 0.7, behavior: 'smooth' }); }); });
    wn.addEventListener('scroll', arrState, { passive: true }); window.addEventListener('resize', arrState); setTimeout(arrState, 0);
    $('t-wiki').addEventListener('click', function () { setTimeout(arrState, 50); });
  }

  /* ---------- 計法 ---------- */
  function renderRules() {
    var h = '<div class="doc"><h2>各類號碼的計法</h2><div class="rows">';
    E.KINDS.forEach(function (k) { h += '<div class="row"><b>' + esc(R.ROLE[k].tag) + '</b>　' + esc(R.ROLE[k].t) + '<br>' + esc(R.SPLIT[k]) + '<div class="meta">' + src(R.ROLE[k].src) + src('xy') + '</div></div>'; });
    h += '</div><h2>共通規則</h2><div class="rows">' + [
      '英文字母：身份證用雙位數（A＝01、B＝02…）；其他所有情況用單位數（A＝1…I＝9，J＝10…Z＝26）。',
      '伏位（11、22 等，及含 0／5 不成星的組）跟上一組的星；第一組前面沒有星就保留伏位。',
      '計分：每組按黃表級數計分（100／75／50／25），伏位組的分數加到它所跟的星。例：91558881 → 五鬼 350 分、延年 100 分。',
      '出生命格：數哪顆星最多；數目相同，比較黃表上最強的一組。例：52702 → 伏 天 天 天 → 天醫命格。',
      '出生日期：1963 年 8 月 20 日 → 農曆七月初二 → 1963－1911＝52 → 52702；1985 年 9 月 16 日 → 農曆八月初二 → 74802。年份一律用新曆年。',
      '身份證：K368717(1) → 113687171 → 11、13、36、68、87、71、17、71，之後由 11 再開始（11 跟上一段禍害）。'
    ].map(function (t) { return '<div class="row">' + esc(t) + '<div class="meta">' + src('xy') + '</div></div>'; }).join('') + '</div>';
    h += '<h2>待老師確認</h2><div class="rows">' + [
      '2000 年出生減 1911 還是減 1971？暫時減 1911。',
      '閏月出生照寫月份數字（閏四月初五寫 405）？暫時照寫。',
      '流年歲數用虛歲還是實歲？暫時用虛歲，同時列出實歲結果。',
      '門牌、銀行帳號的 0／5 是否跟車牌同一套拆法？暫時跟車牌。',
      '車牌「共同數不看，只看變異數」：現時理解為重複數字（如 353 的 33）作伏位跟前，與老師例子 A9A353 一致。',
      '「流年運勢」五點筆記原圖未在資料夾，文字取自舊工具轉錄。',
      '絕命深度筆記寫「47，38（三、四級的低能量）」，47、38 屬六煞；絕命三、四級為 48、37。',
      '「太多天醫」以 3 組或以上計；「凶星太多」以 2 組或以上計：教材未寫明數目，屬系統設定。',
      '「號碼中沒有『生氣＋天醫』」：現時缺其中一顆就顯示；如老師的意思是兩顆都沒有才算，需要更改。',
      '吉星後接凶星：延年＋絕命原列 192、876、261，延年＋六煞原列 194、872、268，拆出來都不是該組合，已刪去，只保留 348、347。',
      '騙子號五鬼＋禍害原列 637（拆出為五鬼＋絕命）、女性滑胎例子 1082（拆出為五鬼＋生氣）：保留原文，但不用作比對。',
      '課堂筆記「成交技巧」說要找號碼的「中心磁場」，但未寫找法：暫時用最後兩位及分數最高的星。'
    ].map(function (t) { return '<div class="row warn pending">' + esc(t) + '</div>'; }).join('') + '</div>';
    h += '<p class="legendline">出處：' + ['jc', 'bj', 'zl', 'xy', 'xt'].map(src).join('') + '</p></div>';
    $('rules').innerHTML = h;
  }

  /* ---------- 綁定 ---------- */
  function showTab(b) {
    [].forEach.call(document.querySelectorAll('.seg button'), function (t) { var on = t === b; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    [].forEach.call(document.querySelectorAll('.panel'), function (p) { p.classList.toggle('on', p.id === 'tab-' + b.dataset.tab); });
    window.scrollTo(0, 0);
  }
  document.querySelector('.seg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) showTab(b); });
  $('kinds').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setKind(b.dataset.kind); });
  /* 分頁同類別：方向鍵轉換（左右／上下，Home、End） */
  function arrows(box, sel, act) {
    box.addEventListener('keydown', function (e) {
      var bs = [].slice.call(box.querySelectorAll(sel)), i = bs.indexOf(document.activeElement); if (i < 0) return;
      var n = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: bs.length - 1 }[e.key];
      if (n == null) return;
      e.preventDefault(); n = (n + bs.length) % bs.length; bs[n].focus(); act(bs[n]);
    });
  }
  arrows(document.querySelector('.seg'), 'button', showTab);
  arrows($('kinds'), 'button', function (b) { setKind(b.dataset.kind); });
  $('profiles').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) setProfile(b.dataset.profile); });
  $('ask').addEventListener('submit', function (e) { e.preventDefault(); run(); });
  $('out').addEventListener('click', function (e) {
    var b = e.target.closest('[data-print]'); if (!b) return;
    document.body.classList.toggle('brief', b.dataset.print === 'brief');
    window.print();
  });
  window.addEventListener('afterprint', function () { document.body.classList.remove('brief'); });
  var tt = $('toTop'), spyT = null, lock = null;
  /* 分析頁同八星百科各有一條跳轉列，用而家睇得到嗰條 */
  function curNav() { var ns = document.querySelectorAll('.jump'); for (var i = 0; i < ns.length; i++) if (ns[i].offsetParent !== null) return ns[i]; return null; }
  function navBottom() { var nav = curNav(); return nav ? nav.getBoundingClientRect().bottom : 0; }
  function mark(cur) {
    var nav = curNav(); if (!nav) return;
    [].forEach.call(nav.querySelectorAll('a'), function (a) { a.classList.toggle('on', a === cur); });
    /* 只係著燈嗰粒改變先自動捲跳轉列，免得用家用箭咀捲開之後又被拉返轉頭 */
    if (nav._cur === cur) return; nav._cur = cur;
    if (!cur && nav.scrollLeft > 0) nav.scrollTo({ left: 0, behavior: 'smooth' });
    if (cur && nav.scrollWidth > nav.clientWidth) { var l = cur.offsetLeft - 40; if (Math.abs(nav.scrollLeft - l) > 4) nav.scrollTo({ left: l, behavior: 'smooth' }); }
  }
  /* 而家喺邊一部分：標題頂部已經去到導覽列下面就算 */
  function spy() {
    var nav = curNav(); if (!nav || lock) return;
    var lim = navBottom() + 24, cur = null;
    var links = nav.querySelectorAll('a');
    [].forEach.call(links, function (a) { var t = document.getElementById(a.getAttribute('href').slice(1)); if (t && t.getBoundingClientRect().top <= lim) cur = a; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && links.length) cur = links[links.length - 1];
    mark(cur);
  }
  /* 撳掣：準確碌到標題啱啱喺導覽列下面，並即刻亮返撳嗰粒；用家自己再碌先恢復自動判斷 */
  function jumpClick(e) {
    var a = e.target.closest('.jump a'); if (!a) return;
    var t = document.getElementById(a.getAttribute('href').slice(1)); if (!t) return;
    e.preventDefault();
    lock = a; mark(a);
    var nav = curNav(), bar = document.querySelector('.bar');
    var navH = nav.getBoundingClientRect().height, barH = bar.getBoundingClientRect().height;
    var y = window.scrollY + t.getBoundingClientRect().top - barH - navH - 8;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    history.replaceState(null, '', '#' + t.id);
  }
  $('out').addEventListener('click', jumpClick);
  $('wiki').addEventListener('click', jumpClick);
  function unlock() { if (lock) { lock = null; } }
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (ev === 'mousedown' && e.target.closest && e.target.closest('.jump')) return; unlock(); }, { passive: true }); });
  window.addEventListener('scroll', function () {
    tt.classList.toggle('show', window.scrollY > 700);
    clearTimeout(spyT); spyT = setTimeout(spy, 80);
  }, { passive: true });
  tt.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  if (!window.solarLunar) $('err').textContent = '萬年曆未能載入，出生日期及流年現時段暫時無法計算，請重新整理。';
  setKind('phone'); renderWiki(); renderRules();

  ['num', 'birth', 'idBirth'].forEach(function (id) { var el = $(id); if (el) el.addEventListener('input', function () { clrShow(); if (el.getAttribute('aria-invalid')) { markErr(false); } }); });
  [].forEach.call(document.querySelectorAll('.clr'), function (b) { b.addEventListener('click', function () {
    var el = curInput(); el.value = '';
    if (state.kind === 'id' && $('idBirth')) $('idBirth').value = '';
    $('err').textContent = ''; $('out').innerHTML = '';
    clrShow(); el.focus();
  }); });
})();
