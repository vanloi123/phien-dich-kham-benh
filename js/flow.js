/*
 * CÂY HỘI THOẠI — bài toán kỹ thuật (a) của dự án.
 *
 * Toàn bộ câu hỏi và đường rẽ nằm trong data/cay-hoi-thoai.json, không nằm trong mã.
 * "plan" là danh sách câu theo thứ tự; mỗi câu có thể có điều kiện "if".
 * Máy đi từ trên xuống, bỏ qua câu có điều kiện sai. Vì điều kiện dựa trên câu trả lời
 * trước đó nên mỗi người bệnh đi một nhánh riêng của cây.
 *
 * Cú pháp điều kiện:
 *   A09=dau|bung   câu A09 được trả lời "dau" hoặc "bung"
 *                  (với câu chạm bản đồ cơ thể: có chạm vào một trong các vùng đó)
 *   E03!=yes       câu E03 KHÔNG được trả lời "yes"
 *   C02?           câu C02 đã được trả lời
 *   adult          tên viết tắt, định nghĩa trong "macros"
 *   a & b          và        a ; b    hoặc   ("&" ưu tiên hơn ";")
 */
(function (root) {
  'use strict';

  function hasValue(v) {
    if (v === undefined || v === null || v === '') return false;
    if (Array.isArray(v)) return v.length > 0;
    return true;
  }

  function matches(v, wanted) {
    if (!hasValue(v)) return false;
    var arr = Array.isArray(v) ? v : [v];
    return arr.some(function (x) { return wanted.indexOf(String(x)) >= 0; });
  }

  function evalAtom(atom, answers, macros, depth) {
    atom = atom.trim();
    if (!atom) return true;
    if ((depth || 0) > 10) throw new Error('Điều kiện lặp vô hạn: ' + atom);
    var m;
    if ((m = atom.match(/^([A-Za-z0-9_]+)\s*!=\s*(.+)$/))) {
      return !matches(answers[m[1]], m[2].split('|').map(function (s) { return s.trim(); }));
    }
    if ((m = atom.match(/^([A-Za-z0-9_]+)\s*=\s*(.+)$/))) {
      return matches(answers[m[1]], m[2].split('|').map(function (s) { return s.trim(); }));
    }
    if ((m = atom.match(/^([A-Za-z0-9_]+)\?$/))) return hasValue(answers[m[1]]);
    if (macros && macros[atom]) return evalCond(macros[atom], answers, macros, (depth || 0) + 1);
    throw new Error('Không hiểu điều kiện: ' + atom);
  }

  function evalCond(cond, answers, macros, depth) {
    if (!cond) return true;
    return cond.split(';').some(function (orPart) {
      return orPart.split('&').every(function (a) { return evalAtom(a, answers, macros, depth); });
    });
  }

  // Tìm vị trí câu tiếp theo trong plan, bắt đầu sau vị trí "from".
  // skip(id) = true: bỏ qua câu đó (đã biết từ lần khám trước) nhưng câu trả lời cũ
  // vẫn nằm trong "answers" nên các điều kiện rẽ nhánh vẫn dùng được.
  function nextIndex(flow, from, answers, skip) {
    for (var i = from + 1; i < flow.plan.length; i++) {
      var step = flow.plan[i];
      if (skip && !step.repeat && skip(step.id)) continue;
      if (evalCond(step.if, answers, flow.macros)) return i;
    }
    return -1; // hết câu -> sang phiếu tóm tắt
  }

  // Kiểm tra dữ liệu: mọi câu trong plan phải có thật, mọi điều kiện phải đọc được.
  function validate(data) {
    var ids = {}, errors = [];
    data.questions.forEach(function (q) {
      if (ids[q.id]) errors.push('Trùng mã câu ' + q.id);
      ids[q.id] = q;
    });
    data.flow.plan.forEach(function (p, i) {
      if (!ids[p.id]) errors.push('Bước ' + (i + 1) + ': không có câu ' + p.id);
      try { evalCond(p.if, {}, data.flow.macros); } catch (e) { errors.push('Bước ' + (i + 1) + ' (' + p.id + '): ' + e.message); }
      (p.if || '').replace(/([A-Za-z0-9_]+)\s*(?:!?=|\?)/g, function (_, ref) {
        if (!ids[ref]) errors.push('Bước ' + (i + 1) + ': điều kiện nhắc tới câu không có ' + ref);
      });
    });
    return errors;
  }

  // ----- Phiếu tóm tắt bằng tiếng Việt -----
  function answerText(q, v, data) {
    if (!hasValue(v)) return '';
    if (v === 'unknown') return 'không rõ (bệnh nhân không trả lời được)';
    switch (q.t) {
      case 'yesno': return v === 'yes' ? 'có' : 'không';
      case 'body':
        return (Array.isArray(v) ? v : [v]).map(function (r) { return data.bodyRegions[r] || r; }).join(', ');
      case 'pain': {
        var p = data.answerSets.pain.filter(function (o) { return String(o.v) === String(v); })[0];
        return v + '/5' + (p ? ' (' + p.l.toLowerCase() + ')' : '');
      }
      case 'choice': case 'days': case 'count': case 'months': {
        var opts = q.opts || data.answerSets[q.t] || [];
        var o = opts.filter(function (x) { return String(x.v) === String(v); })[0];
        return o ? o.l.toLowerCase() : String(v);
      }
      default: return String(v);
    }
  }

  // Câu trả lời có phải dấu hiệu đáng chú ý không.
  // pos "good": trả lời Không mới bất thường (ví dụ "Ăn ngon miệng: không").
  // pos "neutral": không phải triệu chứng. Không ghi pos: trả lời Có là triệu chứng.
  function abnormal(q, v) {
    if (!q || q.t !== 'yesno') return false;
    if (q.pos === 'neutral') return false;
    return q.pos === 'good' ? v === 'no' : v === 'yes';
  }
  function findingText(q, v) {
    return q.pos === 'good' && v === 'no' ? 'không ' + q.l.toLowerCase() : q.l.toLowerCase();
  }

  // So sánh với lần khám trước: dấu hiệu mới, dấu hiệu đã hết, mức đau thay đổi.
  // Chỉ coi là "đã hết" khi lần này hỏi lại và bệnh nhân trả lời là bình thường.
  function compareVisits(data, cur, prev) {
    var byId = {};
    data.questions.forEach(function (q) { byId[q.id] = q; });
    var added = [], gone = [], still = [];
    Object.keys(cur).forEach(function (id) {
      var q = byId[id];
      if (!abnormal(q, cur[id])) return;
      (abnormal(q, prev[id]) ? still : added).push(findingText(q, cur[id]));
    });
    Object.keys(prev).forEach(function (id) {
      var q = byId[id];
      if (!abnormal(q, prev[id])) return;
      if (hasValue(cur[id]) && cur[id] !== 'unknown' && !abnormal(q, cur[id])) gone.push(findingText(q, prev[id]));
    });
    var num = function (v) { return hasValue(v) && v !== 'unknown' ? Number(v) : null; };
    var pain = num(prev.C04) !== null && num(cur.C04) !== null ? { from: num(prev.C04), to: num(cur.C04) } : null;
    return { added: added, gone: gone, still: still, pain: pain };
  }

  function buildSummary(data, session) {
    var byId = {};
    data.questions.forEach(function (q) { byId[q.id] = q; });
    var lines = [], positives = [], groups = {};
    session.order.forEach(function (id) {
      var q = byId[id];
      if (!q || q.t === 'info' || q.t === 'seg') return;
      var v = session.answers[id];
      if (!hasValue(v)) return;
      var g = id[0];
      (groups[g] = groups[g] || []).push(q.l + ': ' + answerText(q, v, data));
      if (abnormal(q, v)) positives.push(findingText(q, v));
    });
    Object.keys(data.groups).forEach(function (g) {
      if (groups[g]) lines.push({ group: data.groups[g], items: groups[g] });
    });
    var head = [];
    if (session.answers.A04) head.push('Người bệnh: ' + answerText(byId.A04, session.answers.A04, data));
    if (session.answers.A05) head.push('nhóm tuổi ' + answerText(byId.A05, session.answers.A05, data));
    if (session.answers.A09) head.push('lý do đến khám: ' + answerText(byId.A09, session.answers.A09, data));
    var pain = [];
    ['C02', 'J02'].forEach(function (k) { if (hasValue(session.answers[k])) pain.push(answerText(byId[k], session.answers[k], data)); });
    var para = head.join(', ') + (head.length ? '. ' : '');
    if (pain.length) para += 'Đau/bị thương ở ' + pain.join('; ') + (hasValue(session.answers.C04) ? ', mức ' + session.answers.C04 + '/5' : '') +
      (hasValue(session.answers.C05) ? ', ' + answerText(byId.C05, session.answers.C05, data) : '') + '. ';
    if (positives.length) para += 'Dấu hiệu đáng chú ý: ' + positives.join(', ') + '.';
    return { paragraph: para.trim(), sections: lines };
  }

  var api = { evalCond: evalCond, nextIndex: nextIndex, validate: validate, buildSummary: buildSummary, answerText: answerText,
    hasValue: hasValue, abnormal: abnormal, compareVisits: compareVisits };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CayHoiThoai = api;
})(this);
