#!/usr/bin/env node
/*
 * Lập danh sách tệp âm thanh trong thư mục audio/ -> data/audio-index.json
 * Chạy lại mỗi khi thêm hoặc sửa tệp âm thanh. Ứng dụng dùng danh sách này để
 * biết câu nào đã có giọng và để lưu sẵn âm thanh cho lúc không có mạng.
 * Đồng thời báo những câu còn thiếu âm thanh cho từng ngôn ngữ.
 */
var fs = require('fs'), path = require('path');
var root = path.join(__dirname, '..');
var data = JSON.parse(fs.readFileSync(path.join(root, 'data/cay-hoi-thoai.json'), 'utf8'));
var audioDir = path.join(root, data.audio.folder);
var files = [], bytes = 0;
(fs.existsSync(audioDir) ? fs.readdirSync(audioDir) : []).forEach(function (lang) {
  var dir = path.join(audioDir, lang);
  if (!fs.statSync(dir).isDirectory()) return;
  fs.readdirSync(dir).forEach(function (f) {
    if (data.audio.ext.indexOf(f.split('.').pop()) < 0) return;
    files.push(lang + '/' + f); bytes += fs.statSync(path.join(dir, f)).size;
  });
});
files.sort();
fs.writeFileSync(path.join(root, 'data/audio-index.json'), JSON.stringify({ taoLuc: new Date().toISOString(), files: files }, null, 1));
console.log('Đã ghi data/audio-index.json:', files.length, 'tệp,', (bytes / 1048576).toFixed(2), 'MB');
data.languages.forEach(function (l) {
  var have = {};
  files.forEach(function (f) { var m = f.match(new RegExp('^' + l.code + '/(.+)_' + l.code + '\\.')); if (m) have[m[1]] = true; });
  var miss = data.questions.filter(function (q) { return !have[q.id]; }).map(function (q) { return q.id; });
  console.log(l.name + ': có ' + (data.questions.length - miss.length) + '/' + data.questions.length + ' câu' + (miss.length ? '. Thiếu: ' + miss.join(' ') : ''));
});
