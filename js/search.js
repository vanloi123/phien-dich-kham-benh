/*
 * TÌM KIẾM MỜ TIẾNG VIỆT — bài toán kỹ thuật (b) của dự án.
 *
 * 4 bước:
 *   1. Chuẩn hóa: chữ thường, bỏ dấu ("đau bụng" -> "dau bung").
 *   2. Thay từ đồng nghĩa bằng bảng tự lập ("nhuc dau" -> "dau dau").
 *   3. So từng từ gõ với từ khóa của câu bằng khoảng cách Levenshtein;
 *      cho phép sai 1 ký tự với từ từ 4 chữ trở lên.
 *   4. Tính điểm khớp, xếp hạng, trả về 3 câu cao điểm nhất.
 *
 * Có thêm hàm tìm CHÍNH XÁC (chỉ bước 1) để làm thí nghiệm so sánh.
 * Tệp này chạy được cả trong trình duyệt và trong Node (tools/do-tim-kiem.js).
 */
(function (root) {
  'use strict';

  // Các từ hầu như câu nào cũng có, không giúp phân biệt câu. Chỉ bỏ ở truy vấn.
  // Cẩn thận: khi bỏ dấu, nhiều từ trùng nhau ("cho" = cho/chó, "can" = cần/cắn,
  // "toi" = tôi/tối, "de" = để/đẻ) nên KHÔNG đưa những từ đó vào đây.
  var STOP = ['ban', 'co', 'khong', 'gi', 'nao', 'the', 'la', 'cua', 'hay', 'roi',
    'duoc', 'nhu', 'mot', 'va', 'hoac', 'voi', 'bi', 'chua', 'nay', 'thi', 'neu'];

  // ---------- Bước 1: chuẩn hóa ----------
  function normalize(s) {
    return String(s || '')
      .toLowerCase()
      .replace(/đ/g, 'd')
      .normalize('NFD').replace(/[̀-ͯ]/g, '') // bỏ dấu thanh, dấu mũ
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  // ---------- Bước 2: thay từ đồng nghĩa ----------
  // Đi từ trái sang phải; tại mỗi vị trí thử cụm dài nhất có trong bảng.
  // Làm một lượt duy nhất để "vo oi" (vỡ ối) không bị đổi thành "vo non".
  function buildSynonyms(pairs) {
    var map = {}, maxLen = 1;
    (pairs || []).forEach(function (p) {
      var from = normalize(p[0]), to = normalize(p[1]);
      map[from] = to;
      maxLen = Math.max(maxLen, from.split(' ').length);
    });
    return { map: map, maxLen: maxLen };
  }

  function applySynonyms(text, syn) {
    var w = text.split(' ').filter(Boolean), out = [], i = 0;
    while (i < w.length) {
      var hit = false;
      for (var n = Math.min(syn.maxLen, w.length - i); n >= 1; n--) {
        var phrase = w.slice(i, i + n).join(' ');
        if (Object.prototype.hasOwnProperty.call(syn.map, phrase)) {
          out.push(syn.map[phrase]); i += n; hit = true; break;
        }
      }
      if (!hit) { out.push(w[i]); i++; }
    }
    return out.join(' ');
  }

  // ---------- Bước 3: khoảng cách Levenshtein ----------
  // Số phép thêm / xóa / thay 1 ký tự ít nhất để biến a thành b.
  // Nếu transpose = true: đổi chỗ 2 ký tự cạnh nhau ("bugn" -> "bung")
  // cũng tính là 1 lỗi (Damerau–Levenshtein), vì gõ vội hay bị lỗi này.
  function levenshtein(a, b, transpose) {
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 0; j <= n; j++) { d[0][j] = j; }
    for (i = 1; i <= m; i++) {
      for (j = 1; j <= n; j++) {
        var cost = a[i - 1] === b[j - 1] ? 0 : 1;
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
        if (transpose && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
          d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
        }
      }
    }
    return d[m][n];
  }

  function tokens(text) {
    var all = text.split(' ').filter(Boolean);
    var kept = all.filter(function (t) { return STOP.indexOf(t) < 0; });
    return kept.length ? kept : all;
  }

  // Tạo chỉ mục: mỗi câu -> danh sách từ khóa (đã chuẩn hóa + đồng nghĩa).
  function buildIndex(questions, synonymPairs) {
    var syn = buildSynonyms(synonymPairs);
    var items = questions.map(function (q) {
      var base = applySynonyms(normalize(q.vi), syn);
      var extra = (q.kw || []).map(function (k) { return applySynonyms(normalize(k), syn); });
      var seq = base.split(' ').filter(Boolean);
      var set = {};
      seq.concat(extra.join(' ').split(' ').filter(Boolean)).forEach(function (t) { set[t] = true; });
      return { q: q, plain: normalize(q.vi), seq: seq, seqText: ' ' + seq.join(' ') + ' ', extraText: ' ' + extra.join(' | ') + ' ', words: Object.keys(set) };
    });
    return { syn: syn, items: items };
  }

  // Điểm khớp của 1 từ gõ với 1 từ khóa.
  function wordScore(qt, kt, isLast, opt) {
    if (qt === kt) return 1;
    // Sai 1 ký tự: chỉ chấp nhận với từ từ 4 chữ trở lên.
    if (qt.length >= 4 && kt.length >= 3 && Math.abs(qt.length - kt.length) <= 1 &&
        levenshtein(qt, kt, opt.transpose) <= 1) return 0.75;
    // Từ cuối đang gõ dở: "dau bu" vẫn gợi ý "dau bung".
    if (isLast && qt.length >= 2 && kt.indexOf(qt) === 0) return 0.6;
    return 0;
  }

  // ---------- Bước 4: tính điểm và xếp hạng ----------
  function fuzzySearch(index, query, limit, opt) {
    opt = opt || {};
    if (opt.transpose === undefined) opt.transpose = true;
    var q = applySynonyms(normalize(query), index.syn);
    var qt = tokens(q);
    if (!qt.length) return [];
    var res = [];
    index.items.forEach(function (it) {
      var sum = 0, mw = [];
      qt.forEach(function (t, k) {
        var best = 0, bestWord = null;
        it.words.forEach(function (w) {
          var s = wordScore(t, w, k === qt.length - 1, opt);
          if (s > best) { best = s; bestWord = w; }
        });
        sum += best;
        mw.push(bestWord);
      });
      if (sum <= 0) return;
      // Thưởng khi 2 từ gõ liền nhau cũng đứng liền nhau trong câu ("dau bung").
      var bonus = 0;
      for (var k = 1; k < mw.length; k++) {
        if (mw[k] && mw[k - 1] && it.seqText.indexOf(' ' + mw[k - 1] + ' ' + mw[k] + ' ') >= 0) bonus += 0.3;
      }
      // Thưởng khi cả cụm gõ có trong từ khóa phụ của câu.
      if (qt.length > 1 && it.extraText.indexOf(' ' + qt.join(' ') + ' ') >= 0) bonus += 0.3;
      var coverage = sum / qt.length;               // tỷ lệ từ gõ tìm thấy
      var score = coverage + bonus / qt.length - tokens(it.seq.join(' ')).length * 0.01; // câu ngắn, cụ thể hơn được ưu tiên nhẹ
      res.push({ q: it.q, score: Math.round(score * 1000) / 1000, coverage: coverage });
    });
    res.sort(function (a, b) { return b.score - a.score; });
    return res.slice(0, limit || 3);
  }

  // Tìm CHÍNH XÁC: chỉ có bước 1 (chuẩn hóa), không đồng nghĩa, không cho sai chữ.
  // Câu khớp khi chứa đủ mọi từ đã gõ.
  function exactSearch(index, query, limit) {
    var qt = normalize(query).split(' ').filter(Boolean);
    if (!qt.length) return [];
    var res = [];
    index.items.forEach(function (it) {
      var words = it.plain.split(' ');
      var ok = qt.every(function (t) { return words.indexOf(t) >= 0; });
      if (ok) res.push({ q: it.q, score: 1 - words.length * 0.005 });
    });
    res.sort(function (a, b) { return b.score - a.score; });
    return res.slice(0, limit || 3);
  }

  // Đo đạc: mỗi dòng {query, expect}. Trả về tỷ lệ đúng ở vị trí 1 và trong top 3.
  function evaluate(index, cases, mode, opt) {
    var top1 = 0, top3 = 0, rows = [];
    cases.forEach(function (c) {
      var r = mode === 'exact' ? exactSearch(index, c.query, 3) : fuzzySearch(index, c.query, 3, opt);
      var ids = r.map(function (x) { return x.q.id; });
      var pos = ids.map(function (x) { return x.toLowerCase(); }).indexOf(c.expect.toLowerCase());
      if (pos === 0) top1++;
      if (pos >= 0) top3++;
      rows.push({ query: c.query, expect: c.expect, got: ids, pos: pos });
    });
    var n = cases.length || 1;
    return { n: cases.length, top1: top1, top3: top3, top1Rate: top1 / n, top3Rate: top3 / n, rows: rows };
  }

  // Đọc tệp truy vấn thử: mỗi dòng "truy vấn | MÃ_CÂU", dòng bắt đầu bằng # là ghi chú.
  function parseCases(text) {
    return String(text).split(/\r?\n/).map(function (line) {
      line = line.trim();
      if (!line || line[0] === '#') return null;
      var p = line.split('|');
      if (p.length < 2) return null;
      return { query: p[0].trim(), expect: p[1].trim() };
    }).filter(Boolean);
  }

  var api = {
    normalize: normalize, buildSynonyms: buildSynonyms, applySynonyms: applySynonyms,
    levenshtein: levenshtein, buildIndex: buildIndex, fuzzySearch: fuzzySearch,
    exactSearch: exactSearch, evaluate: evaluate, parseCases: parseCases
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TimKiem = api;
})(this);
