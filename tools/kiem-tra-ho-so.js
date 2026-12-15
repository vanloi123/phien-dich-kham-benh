#!/usr/bin/env node
/* Kiểm tra phần tính toán của hồ sơ bệnh nhân. Chạy: node tools/kiem-tra-ho-so.js */
var assert = require('assert'), fs = require('fs'), path = require('path');
var H = require('../js/records.js'), F = require('../js/flow.js');
var d = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/cay-hoi-thoai.json'), 'utf8'));
var DAY = 86400000, now = new Date('2026-11-27T09:00:00').getTime();
var days = d.patientFacts.days, n = 0;
function ok(name, fn) { fn(); n++; console.log('✓ ' + name); }

ok('Tuổi và nhóm tuổi', function () {
  assert.strictEqual(H.ageGroup(2024, now), 'u5');
  assert.strictEqual(H.ageGroup(2015, now), '5-15');
  assert.strictEqual(H.ageGroup(1980, now), '16-60');
  assert.strictEqual(H.ageGroup(1950, now), '60+');
  assert.strictEqual(H.parseBirth('45', now), 1981);
  assert.strictEqual(H.parseBirth('1975', now), 1975);
  assert.strictEqual(H.parseBirth('abc', now), null);
});

var p = { id: 'K7-0001', birthYear: 1980, facts: {} };
var v1 = { id: 1, startedAt: now - 40 * DAY, endedAt: now - 40 * DAY, answers: { I01: 'yes', I04: 'no', I05: 'unknown', I02: 'yes', B01: 'yes', D01: 'yes', B06: 'no', C04: 4 }, carried: [] };
H.applyFacts(p, v1, days);

ok('Lưu thông tin lâu dài, bỏ qua câu "không rõ"', function () {
  assert.deepStrictEqual(Object.keys(p.facts).sort(), ['I01', 'I02', 'I04']);
});
ok('Mang sang lần sau: còn hạn thì dùng lại', function () {
  var c = H.carryOver(p, days, now);
  assert.strictEqual(c.answers.A05, '16-60');
  assert.strictEqual(c.answers.I01, 'yes');
  assert.strictEqual(c.answers.I02, 'yes');      // 40 ngày < 90 ngày
  var later = H.carryOver(p, days, now + 60 * DAY); // 100 ngày: thuốc đang dùng phải hỏi lại
  assert.strictEqual(later.answers.I02, undefined);
  assert.strictEqual(later.answers.I01, 'yes');
});
ok('Câu mang sang không làm mới ngày ghi nhận', function () {
  var v2 = { id: 2, startedAt: now, endedAt: now, answers: { I01: 'yes', I02: 'yes' }, carried: ['I01', 'I02'] };
  H.applyFacts(p, v2, days);
  assert.strictEqual(p.facts.I01.at, now - 40 * DAY);
});
ok('Luồng bỏ qua câu đã biết nhưng vẫn rẽ nhánh theo nhóm tuổi', function () {
  var c = H.carryOver(p, days, now), a = Object.assign({}, c.answers), seen = [], i = -1;
  var skip = function (id) { return c.answers[id] !== undefined; };
  var given = { A09: 'sot_ho', D01: 'no' };
  while ((i = F.nextIndex(d.flow, i, a, skip)) >= 0) { var id = d.flow.plan[i].id; seen.push(id); if (given[id]) a[id] = given[id]; }
  assert(seen.indexOf('A05') < 0, 'không hỏi lại tuổi');
  assert(seen.indexOf('I01') < 0 && seen.indexOf('I04') < 0, 'không hỏi lại dị ứng, huyết áp');
  assert(seen.indexOf('I05') >= 0, 'vẫn hỏi tiểu đường (lần trước không rõ)');
  assert(seen.indexOf('A06') >= 0 && seen.indexOf('B03') >= 0, 'vẫn đi nhánh người lớn');
});
ok('So sánh với lần trước', function () {
  var cur = { B01: 'no', D01: 'yes', B06: 'yes', B09: 'yes', C04: 2 };
  var r = F.compareVisits(d, cur, v1.answers);
  assert.deepStrictEqual(r.added, ['ngứa, nổi mẩn']);
  assert.deepStrictEqual(r.gone.sort(), ['không ăn ngon miệng', 'sốt'].sort());
  assert.deepStrictEqual(r.still, ['ho']);
  assert.deepStrictEqual(r.pain, { from: 4, to: 2 });
});
ok('"Ăn ngon miệng: có" không bị coi là triệu chứng', function () {
  assert.strictEqual(F.abnormal(d.questions.filter(function (q) { return q.id === 'B06'; })[0], 'yes'), false);
  assert.strictEqual(F.abnormal(d.questions.filter(function (q) { return q.id === 'A06'; })[0], 'yes'), false);
});
ok('Gộp bản sao lưu: hồ sơ mới hơn thắng, lượt khám không trùng', function () {
  var m = H.merge([{ id: 'A', updatedAt: 5 }, { id: 'B', updatedAt: 9 }], [1, 2], { patients: [{ id: 'A', updatedAt: 7 }, { id: 'B', updatedAt: 3 }, { id: 'C', updatedAt: 1 }], visits: [{ id: 2 }, { id: 3 }] });
  assert.deepStrictEqual(m.patients.map(function (x) { return x.id; }), ['A', 'C']);
  assert.deepStrictEqual(m.visits.map(function (x) { return x.id; }), [3]);
});
ok('Ước tính tuổi thai', function () {
  var q = { facts: { G01: { v: 'yes', at: now - 61 * DAY }, G02: { v: '5', at: now - 61 * DAY } } };
  assert.strictEqual(H.pregnancy(q, now).months, 7);
});
console.log('\nĐạt ' + n + ' kiểm tra.');
