#!/usr/bin/env node
/* Kiểm tra tệp cây hội thoại và in thử vài nhánh. Chạy: node tools/kiem-tra-du-lieu.js */
var fs = require('fs'), path = require('path');
var F = require('../js/flow.js');
var d = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/cay-hoi-thoai.json'), 'utf8'));
var errs = F.validate(d);
console.log(errs.length ? 'LỖI:\n  ' + errs.join('\n  ') : 'Dữ liệu hợp lệ: ' + d.questions.length + ' câu, ' + d.flow.plan.length + ' bước.');
function walk(name, given) {
  var a = {}, seen = [], i = -1;
  while ((i = F.nextIndex(d.flow, i, a)) >= 0) { var id = d.flow.plan[i].id; seen.push(id); if (given[id] !== undefined) a[id] = given[id]; }
  console.log('\n' + name + ' (' + seen.length + ' câu):\n  ' + seen.join(' '));
}
walk('Người lớn đau bụng dưới phải', { A05: '16-60', A09: 'dau', C02: ['bung_duoi_p'], C03: 'no', E01: 'no', F01: 'no' });
walk('Trẻ dưới 5 tuổi ho có đờm', { A05: 'u5', C01: 'no', D01: 'yes', D02: 'yes', E01: 'no' });
walk('Thai phụ', { A05: '16-60', A09: 'thai', G01: 'yes', C01: 'no' });
walk('Ngã xe', { A05: '16-60', A09: 'chan_thuong', J01: 'xe', J03: 'yes' });
if (errs.length) process.exit(1);
