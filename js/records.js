/*
 * HỒ SƠ BỆNH NHÂN: lưu lịch sử khám để lần sau không phải hỏi lại từ đầu.
 *
 * Nguyên tắc riêng tư:
 *   - KHÔNG lưu tên. Mỗi người có một mã (ví dụ K7-0012); y bác sĩ ghi mã này vào sổ khám
 *     của người bệnh để lần sau tìm lại.
 *   - Chỉ lưu năm sinh, giới, bản/xã, ngôn ngữ và các lượt khám.
 *   - Dữ liệu chỉ nằm trên máy này. Sao lưu ra tệp khi cần chuyển máy.
 *
 * Thông tin lâu dài (dị ứng thuốc, bệnh nền…) và thời hạn dùng lại cấu hình trong
 * data/cay-hoi-thoai.json, mục "patientFacts".
 */
(function (root) {
  'use strict';
  var DAY = 86400000;

  // ---------- Phần tính toán (không đụng tới kho, kiểm thử được bằng Node) ----------
  function age(birthYear, now) {
    if (!birthYear) return null;
    return new Date(now || Date.now()).getFullYear() - birthYear;
  }
  function ageGroup(birthYear, now) {
    var a = age(birthYear, now);
    if (a === null) return null;
    return a < 5 ? 'u5' : a <= 15 ? '5-15' : a <= 60 ? '16-60' : '60+';
  }
  // Ô "Năm sinh hoặc tuổi": số nhỏ hơn 150 hiểu là tuổi.
  function parseBirth(text, now) {
    var n = parseInt(String(text || '').trim(), 10);
    if (!n || n < 0) return null;
    var y = new Date(now || Date.now()).getFullYear();
    if (n < 150) return y - n;
    return n >= 1890 && n <= y ? n : null;
  }

  // Câu trả lời được mang sang lần khám mới: nhóm tuổi (tính từ năm sinh) và các thông tin
  // lâu dài còn trong thời hạn. Trả về { answers: {mã: giá trị}, list: [{id, v, at}] }.
  function carryOver(patient, days, now) {
    now = now || Date.now();
    var answers = {}, list = [];
    var g = ageGroup(patient.birthYear, now);
    if (g) { answers.A05 = g; list.push({ id: 'A05', v: g, at: now, derived: true }); }
    Object.keys(patient.facts || {}).forEach(function (id) {
      var f = patient.facts[id], keep = (days || {})[id] || 0;
      if (!keep || !f || f.v === 'unknown') return;
      if (now - f.at > keep * DAY) return;
      answers[id] = f.v; list.push({ id: id, v: f.v, at: f.at });
    });
    return { answers: answers, list: list };
  }

  // Cập nhật thông tin lâu dài từ một lượt khám. Câu mang sang từ lần trước giữ nguyên ngày cũ
  // để hết hạn đúng lúc; câu "không rõ" không ghi đè câu trả lời đã có.
  function applyFacts(patient, visit, days) {
    patient.facts = patient.facts || {};
    var carried = {};
    (visit.carried || []).forEach(function (id) { carried[id] = true; });
    Object.keys(days || {}).forEach(function (id) {
      var v = (visit.answers || {})[id];
      if (v === undefined || v === null || v === '' || v === 'unknown' || carried[id]) return;
      patient.facts[id] = { v: v, at: visit.endedAt || visit.startedAt || Date.now(), visitId: visit.id };
    });
    return patient;
  }

  // Ước tính tuổi thai hiện tại từ lần ghi nhận gần nhất.
  function pregnancy(patient, now) {
    var f = (patient.facts || {}).G01;
    now = now || Date.now();
    if (!f || f.v !== 'yes' || now - f.at > 280 * DAY) return null;
    var m = (patient.facts || {}).G02, months = null;
    if (m && !isNaN(Number(m.v))) months = Number(m.v) + Math.floor((now - m.at) / (30 * DAY));
    return { since: f.at, months: months };
  }

  // Gộp dữ liệu khôi phục: hồ sơ nào sửa sau thì giữ; lượt khám chưa có thì thêm.
  function merge(existingPatients, existingVisitIds, data) {
    var have = {}, addP = [], addV = [];
    existingPatients.forEach(function (p) { have[p.id] = p; });
    (data.patients || []).forEach(function (p) {
      var old = have[p.id];
      if (!old || (p.updatedAt || 0) > (old.updatedAt || 0)) addP.push(p);
    });
    var vids = {};
    existingVisitIds.forEach(function (id) { vids[id] = true; });
    (data.visits || []).forEach(function (v) { if (!vids[v.id]) addV.push(v); });
    return { patients: addP, visits: addV };
  }

  // ---------- Phần lưu trữ (trình duyệt) ----------
  var K = root.KhoDuLieu;
  var LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ', DIGITS = '23456789';

  // Mỗi máy có 2 ký tự riêng ở đầu mã (ví dụ K7), để hai máy không cấp trùng mã.
  function deviceTag() {
    return K.get('meta', 'thietBi').then(function (t) {
      if (t) return t;
      t = LETTERS[Math.floor(Math.random() * LETTERS.length)] + DIGITS[Math.floor(Math.random() * DIGITS.length)];
      return K.put('meta', t, 'thietBi').then(function () { return t; });
    });
  }
  function nextCode() {
    return deviceTag().then(function (tag) {
      return K.get('meta', 'demBN').then(function (n) {
        n = (n || 0) + 1;
        return K.put('meta', n, 'demBN').then(function () { return tag + '-' + String(n).padStart(4, '0'); });
      });
    });
  }

  function createPatient(info) {
    return nextCode().then(function (id) {
      var now = Date.now();
      var p = { id: id, createdAt: now, updatedAt: now, birthYear: info.birthYear || null, sex: info.sex || '',
        village: info.village || '', note: info.note || '', lang: info.lang || '', facts: {}, lastVisitAt: null, visitCount: 0 };
      return K.put('patients', p).then(function () { return p; });
    });
  }
  function savePatient(p) { p.updatedAt = Date.now(); return K.put('patients', p).then(function () { return p; }); }
  function getPatient(id) { return K.get('patients', id); }
  function allPatients() {
    return K.all('patients').then(function (list) {
      return list.sort(function (a, b) { return (b.lastVisitAt || b.createdAt) - (a.lastVisitAt || a.createdAt); });
    });
  }
  function visitsOf(id) {
    return K.byIndex('visits', 'patientId', id).then(function (list) { return list.sort(function (a, b) { return b.startedAt - a.startedAt; }); });
  }
  function allVisits() { return K.all('visits').then(function (list) { return list.sort(function (a, b) { return b.startedAt - a.startedAt; }); }); }

  // Lưu một lượt khám; nếu gắn với bệnh nhân thì cập nhật hồ sơ.
  function saveVisit(visit, days) {
    return K.put('visits', visit).then(function () {
      if (!visit.patientId) return null;
      return getPatient(visit.patientId).then(function (p) {
        if (!p) return null;
        return visitsOf(p.id).then(function (vs) {
          applyFacts(p, visit, days);
          p.visitCount = vs.length;
          p.lastVisitAt = vs.length ? vs[0].startedAt : null;
          return savePatient(p);
        });
      });
    });
  }

  function deletePatient(id) {
    return visitsOf(id).then(function (vs) {
      return K.delMany('visits', vs.map(function (v) { return v.id; }));
    }).then(function () { return K.del('patients', id); });
  }
  function deleteAnonymousVisits() {
    return K.all('visits').then(function (vs) {
      return K.delMany('visits', vs.filter(function (v) { return !v.patientId; }).map(function (v) { return v.id; }));
    });
  }

  // Phiếu cũ (lưu trong localStorage trước bản này) chuyển sang kho mới một lần.
  function migrate() {
    var old;
    try { old = JSON.parse(localStorage.getItem('phieu') || 'null'); } catch (e) { return Promise.resolve(0); }
    if (!old || !old.length) return Promise.resolve(0);
    return K.putMany('visits', old.map(function (v) { v.patientId = v.patientId || null; return v; })).then(function () {
      try { localStorage.removeItem('phieu'); } catch (e) { /* bỏ qua */ }
      return old.length;
    });
  }

  function exportAll() {
    return Promise.all([K.all('patients'), K.all('visits')]).then(function (r) {
      return { dinhDang: 'phien-dich-kham-benh/ho-so', phienBan: 1, xuatLuc: new Date().toISOString(), patients: r[0], visits: r[1] };
    });
  }
  function importAll(data) {
    if (!data || data.dinhDang !== 'phien-dich-kham-benh/ho-so') return Promise.reject(new Error('Tệp không phải bản sao lưu hồ sơ của ứng dụng này.'));
    return Promise.all([K.all('patients'), K.keys('visits'), deviceTag(), K.get('meta', 'demBN')]).then(function (r) {
      var m = merge(r[0], r[1], data);
      // Khôi phục trên chính máy đã cấp mã: đẩy bộ đếm lên để không cấp lại mã cũ.
      var maxN = r[3] || 0;
      (data.patients || []).forEach(function (p) {
        var parts = String(p.id).split('-');
        if (parts[0] === r[2]) maxN = Math.max(maxN, parseInt(parts[1], 10) || 0);
      });
      return K.putMany('patients', m.patients)
        .then(function () { return K.putMany('visits', m.visits); })
        .then(function () { return K.put('meta', maxN, 'demBN'); })
        .then(function () { return { patients: m.patients.length, visits: m.visits.length }; });
    });
  }

  var api = {
    age: age, ageGroup: ageGroup, parseBirth: parseBirth, carryOver: carryOver, applyFacts: applyFacts, pregnancy: pregnancy, merge: merge,
    createPatient: createPatient, savePatient: savePatient, getPatient: getPatient, allPatients: allPatients,
    visitsOf: visitsOf, allVisits: allVisits, saveVisit: saveVisit, deletePatient: deletePatient,
    deleteAnonymousVisits: deleteAnonymousVisits, migrate: migrate, exportAll: exportAll, importAll: importAll
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HoSo = api;
})(this);
