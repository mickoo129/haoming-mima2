/* 好命密碼 · 計算核心
 * 只做計算，唔郁畫面。所有規則出處見 RULES.md。
 * 瀏覽器：window.HMEngine；Node 測試：module.exports
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HMEngine = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  /* ---------- 八星同黃表（教材：數字易經黃表） ---------- */
  var STARS = {
    shengqi: { name: '生氣', pol: '吉', grade: '大吉', wx: '木', levels: [['14', '41'], ['67', '76'], ['39', '93'], ['28', '82']] },
    tianyi:  { name: '天醫', pol: '吉', grade: '大吉', wx: '土', levels: [['13', '31'], ['68', '86'], ['49', '94'], ['27', '72']] },
    yannian: { name: '延年', pol: '吉', grade: '小吉', wx: '金', levels: [['19', '91'], ['78', '87'], ['34', '43'], ['26', '62']] },
    fuwei:   { name: '伏位', pol: '平', grade: '小吉（依附）', wx: '木', levels: [['11', '22'], ['88', '99'], ['66', '77'], ['33', '44']] },
    liusha:  { name: '六煞', pol: '凶', grade: '小凶', wx: '水', levels: [['16', '61'], ['47', '74'], ['38', '83'], ['29', '92']] },
    huohai:  { name: '禍害', pol: '凶', grade: '小凶', wx: '土', levels: [['17', '71'], ['89', '98'], ['46', '64'], ['23', '32']] },
    wugui:   { name: '五鬼', pol: '凶', grade: '大凶', wx: '火', levels: [['18', '81'], ['79', '97'], ['36', '63'], ['24', '42']] },
    jueming: { name: '絕命', pol: '凶', grade: '大凶', wx: '金', levels: [['12', '21'], ['69', '96'], ['48', '84'], ['37', '73']] }
  };
  var STAR_ORDER = ['shengqi', 'tianyi', 'yannian', 'fuwei', 'liusha', 'huohai', 'wugui', 'jueming'];
  var LEVEL_SCORE = [100, 75, 50, 25];
  var LEVEL_NAME = ['最強', '次強', '次弱', '最弱'];
  var PAIR = {};
  STAR_ORDER.forEach(function (k) {
    STARS[k].levels.forEach(function (lv, i) {
      lv.forEach(function (p) { PAIR[p] = { star: k, level: i, score: LEVEL_SCORE[i] }; });
    });
  });

  var KINDS = ['phone', 'id', 'birth', 'plate', 'address', 'account', 'other'];

  /* ---------- 字母（學員確認：身份證雙位、其他單位） ---------- */
  function letterValue(ch, kind) {
    var n = ch.toUpperCase().charCodeAt(0) - 64;
    if (kind === 'id') return (n < 10 ? '0' : '') + n;
    return String(n);
  }
  function convertLetters(raw, kind) {
    var out = '', steps = [];
    String(raw || '').split('').forEach(function (ch) {
      if (/[A-Za-z]/.test(ch)) { var v = letterValue(ch, kind); out += v; steps.push(ch.toUpperCase() + '＝' + v); }
      else if (/[0-9]/.test(ch)) out += ch;
    });
    return { digits: out, steps: steps };
  }

  /* ---------- 萬年曆 ---------- */
  function lunarLib() {
    var s = root.solarLunar || (typeof require === 'function' ? safeRequire() : null);
    if (!s) return null;
    return s.solar2lunar ? s : (s.default && s.default.solar2lunar ? s.default : null);
  }
  function safeRequire() {
    try { root.self = root.self || root; require('./vendor/solarlunar.min.js'); return root.solarLunar; } catch (e) { return null; }
  }
  function toLunar(y, m, d) {
    var lib = lunarLib();
    if (!lib) throw new Error('萬年曆未載入，無法計算出生日期。');
    var L = lib.solar2lunar(y, m, d);
    if (!L || L === -1 || !L.lMonth) throw new Error('萬年曆找不到這個日期（支援 1900–2100 年）。');
    return { year: L.lYear, month: L.lMonth, day: L.lDay, leap: !!L.isLeap, text: L.monthCn + L.dayCn };
  }

  /* ---------- 出生日期 → 先天數 ---------- */
  function birthCode(iso) {
    var p = String(iso || '').split('-');
    var y = +p[0], m = +p[1], d = +p[2];
    if (!y || !m || !d) throw new Error('請選擇出生日期。');
    if (y < 1911) throw new Error('老師計法由 1911 年起計，1911 年以前出生未有說明。');
    var L = toLunar(y, m, d);
    var base = y <= 2000 ? 1911 : 1971;
    var yn = y - base;
    var code = String(yn) + String(L.month) + (L.day < 10 ? '0' : '') + L.day;
    return {
      code: code, solar: { y: y, m: m, d: d }, lunar: L, base: base, yearNum: yn,
      explain: y + '年' + m + '月' + d + '日（新曆）→ 萬年曆農曆' + (L.leap ? '閏' : '') + L.month + '月' + L.day + '日；' +
        (L.year !== y ? '（農曆仍屬 ' + L.year + ' 年；年份照老師做法用新曆 ' + y + ' 年）' : '') +
        y + '－' + base + '＝' + yn + '，接農曆月「' + L.month + '」（個位數不加 0' + (L.leap ? '；閏月照寫月份數字，待老師確認' : '') + '）及日「' + (L.day < 10 ? '0' : '') + L.day + '」（個位數加 0）→ ' + code
    };
  }

  /* ---------- 身份證 → 流年數串 ---------- */
  function idDigits(raw) {
    var s = String(raw || '').toUpperCase().replace(/[\s()（）\-]/g, '');
    if (!/^[A-Z0-9]+$/.test(s)) throw new Error('身份證只可以有英文字母及數字。');
    var conv = convertLetters(s, 'id');
    var d = conv.digits, removed = 0, out = '';
    for (var i = 0; i < d.length; i++) {
      var ch = d.charAt(i);
      if (ch === '5' && i > 0 && i < d.length - 1) { removed++; continue; }
      out += ch;
    }
    return { digits: out, converted: d, letterSteps: conv.steps, removed5: removed };
  }

  function pairRec(a, b, display) {
    var p = a + b, info = PAIR[p];
    return {
      pair: p, display: display || p,
      rawStar: info ? info.star : null,
      level: info ? info.level : null,
      score: info ? info.score : null,
      star: info ? info.star : 'fuwei',
      follow: null, notes: []
    };
  }

  /* 伏位（包括 0／5 唔成星嘅組）跟上一組 */
  function applyFollow(pairs, startPrev) {
    var prev = startPrev || null;
    pairs.forEach(function (p) {
      var isFu = !p.rawStar || p.rawStar === 'fuwei';
      if (!p.rawStar) p.notes.push(p.pair.indexOf('0') >= 0 || p.pair.indexOf('5') >= 0 ? '0／5 不成星，當伏位' : '不在八星表內，當伏位');
      if (isFu && prev) { p.star = prev; p.follow = prev; }
      prev = p.star;
    });
    return pairs;
  }

  /* 逐兩位重疊（出生日期、身份證） */
  function slidePairs(d) {
    var out = [];
    for (var i = 0; i < d.length - 1; i++) out.push(pairRec(d.charAt(i), d.charAt(i + 1)));
    return applyFollow(out);
  }

  /* 夾心拆法（手機、車牌、門牌、帳號、其他）：0／5 唔成星，夾喺中間 */
  function bridgePairs(d, kind) {
    var core = [], pending = '', lead = '';
    for (var i = 0; i < d.length; i++) {
      var ch = d.charAt(i);
      if (ch === '0' || ch === '5') { pending += ch; continue; }
      if (!core.length) { lead = pending; core.push({ d: ch, bridge: '' }); }
      else core.push({ d: ch, bridge: pending });
      pending = '';
    }
    var trail = pending, out = [];
    for (var j = 1; j < core.length; j++) {
      var a = core[j - 1].d, b = core[j].d, br = core[j].bridge;
      var r = pairRec(a, b, a + br + b);
      r.bridge = br;
      if (br.indexOf('0') >= 0) r.has0 = true;
      if (br.indexOf('5') >= 0) r.has5 = true;
      out.push(r);
    }
    out.forEach(function (r, idx) {
      if (kind === 'phone') {
        if (r.has5) r.notes.push('夾 5：顯性');
        if (r.has0) r.notes.push('夾 0：隱性');
      } else {
        if (r.has5) r.notes.push('夾 5：當伏位跟前，不另成星');
        if (r.has0) {
          r.notes.push('夾 0');
          if (idx > 0) out[idx - 1].notes.push('後面接 0：減弱這組能量');
        }
      }
    });
    if (out.length && trail) {
      var last = out[out.length - 1];
      last.display += trail;
      last.trail = trail;
      if (trail.indexOf('0') >= 0) last.notes.push(kind === 'phone' ? '尾 0' : '後面接 0：減弱這組能量');
      if (trail.indexOf('5') >= 0) last.notes.push('尾 5');
    }
    if (out.length && lead) out[0].lead = lead;
    applyFollow(out);
    return out;
  }

  /* ---------- 準備數字 ---------- */
  function prepare(kind, raw) {
    if (KINDS.indexOf(kind) < 0) throw new Error('未知類別');
    if (kind === 'birth') {
      var b = birthCode(raw);
      return { kind: kind, digits: b.code, birth: b, steps: [b.explain] };
    }
    /* 全形數字、字母（中文輸入法常見）轉為半形 */
    var text = String(raw || '').replace(/[\uFF01-\uFF5E]/g, function (ch) { return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0); }).replace(/\u3000/g, ' ').trim();
    if (!text) throw new Error('請輸入號碼。');
    if (kind === 'id') {
      var r = idDigits(text);
      var st = [];
      if (r.letterSteps.length) st.push('字母轉雙位數：' + r.letterSteps.join('、') + ' → ' + r.converted);
      if (r.removed5) st.push('刪去中間的 5（共 ' + r.removed5 + ' 個，頭尾的 5 保留）→ ' + r.digits);
      var w = /^[A-Z]/.test(text.toUpperCase().replace(/[\s()（）\-]/g, '')) ? [] : ['香港身份證通常以英文字母開頭，請檢查有沒有漏打字母。'];
      return { kind: kind, digits: r.digits, steps: st, idInfo: r, warns: w };
    }
    if (kind === 'phone' && /[A-Za-z]/.test(text)) throw new Error('手機號碼只可以輸入數字。');
    var c = convertLetters(text, kind);
    var steps = [], warns = [], digits = c.digits;
    if (c.steps.length) steps.push('字母轉數字（A＝1 至 Z＝26）：' + c.steps.join('、') + ' → ' + c.digits);
    if (kind === 'address' && c.steps.length > 2) warns.push('門牌只需輸入數字及單位字母（例如 12B），Flat、F 等英文字不用輸入。');
    if (kind === 'phone') {
      var m = digits.match(/^(?:00)?852(\d{8})$/);
      if (m) { steps.push('已去掉區號 852 → ' + m[1]); digits = m[1]; }
      if (digits.length !== 8) warns.push('香港手機號碼一般是 8 位，現時有 ' + digits.length + ' 位，請檢查有沒有輸入錯。');
    }
    return { kind: kind, digits: digits, steps: steps, warns: warns };
  }

  function analyse(kind, raw) {
    var prep = prepare(kind, raw);
    var d = prep.digits;
    if (d.length < 2) throw new Error('有效位數不足，最少要兩個數字。');
    var pairs = (kind === 'birth' || kind === 'id') ? slidePairs(d) : bridgePairs(d, kind);
    if (!pairs.length) throw new Error('拆不出任何一組（可能全部是 0 或 5）。');
    var res = { kind: kind, raw: raw, digits: d, prep: prep, pairs: pairs };
    if (pairs[0].lead) prep.steps.push('開頭的「' + pairs[0].lead + '」前面沒有數字可夾，不成星，由「' + pairs[0].pair.charAt(0) + '」開始配對');
    res.counts = countStars(pairs);
    res.rawCounts = countRaw(pairs);
    res.scores = scoreStars(pairs);
    res.last = pairs[pairs.length - 1];
    if (kind === 'birth') res.mingge = mingge(pairs);
    if (kind === 'id') res.cycles = idCycles(pairs);
    return res;
  }

  function countStars(pairs) { var c = {}; pairs.forEach(function (p) { c[p.star] = (c[p.star] || 0) + 1; }); return c; }
  function countRaw(pairs) { var c = {}; pairs.forEach(function (p) { if (p.rawStar) c[p.rawStar] = (c[p.rawStar] || 0) + 1; }); return c; }

  /* 計分：每組用自己黃表級數；伏位組分數加落被跟嗰粒星（學員確認，例 91558881） */
  function scoreStars(pairs) {
    var s = {}, parts = {};
    pairs.forEach(function (p) {
      if (p.score == null) return;
      s[p.star] = (s[p.star] || 0) + p.score;
      (parts[p.star] = parts[p.star] || []).push(p.pair + '＝' + p.score);
    });
    var top = null;
    Object.keys(s).forEach(function (k) { if (!top || s[k] > s[top]) top = k; });
    return { total: s, parts: parts, top: top };
  }

  /* 出生命格：星數最多；同數比最強級數（學員確認） */
  function mingge(pairs) {
    var c = {}, best = {};
    pairs.forEach(function (p) {
      c[p.star] = (c[p.star] || 0) + 1;
      if (p.level != null && (p.rawStar === p.star)) {
        if (best[p.star] == null || p.level < best[p.star]) best[p.star] = p.level;
      }
    });
    var keys = Object.keys(c);
    keys.sort(function (a, b) {
      if (c[b] !== c[a]) return c[b] - c[a];
      var la = best[a] == null ? 9 : best[a], lb = best[b] == null ? 9 : best[b];
      return la - lb;
    });
    var topN = c[keys[0]];
    var tied = keys.filter(function (k) { return c[k] === topN; });
    return { star: keys[0], counts: c, best: best, tied: tied.length > 1, by: tied.length > 1 ? '星數一樣，比最強級數' : '星數最多' };
  }

  /* 身份證流年：0–13 歲第一段，其後每 5 年至 98 歲；星序不斷重複；
     新一輪開頭如果係伏位，跟上一輪最後一段（學員確認，例 K368717(1)） */
  function idCycles(pairs) {
    var n = pairs.length, out = [], prevStar = null, i = 0, from = 0;
    while (from < 98) {
      var src = pairs[i % n];
      var isFu = !src.rawStar || src.rawStar === 'fuwei';
      var star = isFu ? (prevStar || 'fuwei') : src.rawStar;
      var to = i === 0 ? 13 : Math.min(from + 5, 98);
      out.push({ from: from, to: to, idx: i % n, pair: src, star: star, round: Math.floor(i / n) + 1, followed: isFu && !!prevStar });
      prevStar = star; from = to; i++;
    }
    return out;
  }

  /* 而家行緊邊段：虛歲；交界歲中秋前睇前一段、中秋後睇後一段 */
  function currentSegment(cycles, birthIso, todayIso) {
    var b = String(birthIso).split('-').map(Number), t = String(todayIso).split('-').map(Number);
    var bl = toLunar(b[0], b[1], b[2]), tl = toLunar(t[0], t[1], t[2]);
    var xu = tl.year - bl.year + 1;
    var shi = t[0] - b[0] - ((t[1] < b[1] || (t[1] === b[1] && t[2] < b[2])) ? 1 : 0);
    var afterMid = tl.month > 8 || (tl.month === 8 && tl.day >= 15 && !tl.leap) || (tl.month === 8 && tl.leap);
    function pick(age) {
      for (var i = 0; i < cycles.length; i++) {
        var c = cycles[i];
        if (age === c.to && i + 1 < cycles.length) return afterMid ? i + 1 : i;
        if (age > c.from && age < c.to) return i;
        if (age === c.from && i === 0) return i;
      }
      return cycles.length - 1;
    }
    return { xu: xu, shi: shi, afterMidAutumn: afterMid, idxXu: pick(xu), idxShi: pick(shi), todayLunar: tl };
  }

  /* ---------- 工具 ---------- */
  function adjacent(pairs, a, b, ordered) {
    var hits = [];
    for (var i = 1; i < pairs.length; i++) {
      var x = pairs[i - 1].star, y = pairs[i].star;
      if ((x === a && y === b) || (!ordered && x === b && y === a)) {
        /* 左邊如果是跟前的伏位，連同它跟的那組一起列出，例 68 88／81 */
        var k = i - 1, left = [pairs[k].display];
        while (k > 0 && pairs[k].follow) { k--; left.unshift(pairs[k].display); }
        hits.push(left.join(' ') + '／' + pairs[i].display);
      }
    }
    return hits;
  }
  function seqHits(digits, list) { return list.filter(function (x) { return digits.indexOf(x) >= 0; }); }
  function coreDigits(d) { return d.replace(/[05]/g, ''); }

  return {
    STARS: STARS, STAR_ORDER: STAR_ORDER, PAIR: PAIR, LEVEL_SCORE: LEVEL_SCORE, LEVEL_NAME: LEVEL_NAME, KINDS: KINDS,
    letterValue: letterValue, convertLetters: convertLetters, toLunar: toLunar, birthCode: birthCode, idDigits: idDigits,
    slidePairs: slidePairs, bridgePairs: bridgePairs, prepare: prepare, analyse: analyse, mingge: mingge,
    idCycles: idCycles, currentSegment: currentSegment, adjacent: adjacent, seqHits: seqHits, coreDigits: coreDigits
  };
});
