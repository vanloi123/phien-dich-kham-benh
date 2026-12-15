#!/usr/bin/env node
/*
 * Đo tìm kiếm mờ so với tìm chính xác trên máy tính (cùng mã với ứng dụng).
 * Cách chạy:  node tools/do-tim-kiem.js data/truy-van-thu.txt
 * Thêm --csv ket-qua.csv để lưu từng truy vấn.
 */
var fs = require('fs'), path = require('path');
var S = require('../js/search.js');
var data = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/cay-hoi-thoai.json'), 'utf8'));
var file = process.argv[2] || path.join(__dirname, '../data/truy-van-thu.txt');
var cases = S.parseCases(fs.readFileSync(file, 'utf8'));
var ix = S.buildIndex(data.questions.filter(function (q) { return q.t !== 'seg'; }), data.synonyms);
var ex = S.evaluate(ix, cases, 'exact'), fz = S.evaluate(ix, cases, 'fuzzy');
var pct = function (x) { return (100 * x).toFixed(1).padStart(5) + '%'; };
console.log('Số truy vấn:', cases.length);
console.log('                         Vị trí 1      Trong 3 câu đầu');
console.log('Tìm chính xác (bước 1)  ', pct(ex.top1Rate), '      ', pct(ex.top3Rate));
console.log('Tìm mờ (đủ 4 bước)      ', pct(fz.top1Rate), '      ', pct(fz.top3Rate));
var fails = fz.rows.filter(function (r) { return r.pos !== 0; });
if (fails.length) {
  console.log('\nTìm mờ chưa đúng ở vị trí 1:');
  fails.forEach(function (r) { console.log('  ' + r.query.padEnd(24) + ' cần ' + r.expect.padEnd(6) + ' được ' + (r.got.join(', ') || '—')); });
}
var i = process.argv.indexOf('--csv');
if (i > 0) {
  var rows = ['truy_van,can,chinh_xac_vi_tri,mo_vi_tri,mo_top3'];
  cases.forEach(function (c, k) { rows.push([JSON.stringify(c.query), c.expect, ex.rows[k].pos + 1, fz.rows[k].pos + 1, fz.rows[k].got.join(' ')].join(',')); });
  fs.writeFileSync(process.argv[i + 1], '\ufeff' + rows.join('\n'));
  console.log('\nĐã lưu', process.argv[i + 1]);
}
