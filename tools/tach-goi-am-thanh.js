#!/usr/bin/env node
/*
 * Tách gói âm thanh (tệp .json xuất từ màn hình Thu âm → "Xuất gói") thành các tệp
 *   audio/<ngôn ngữ>/<MÃ>_<ngôn ngữ>.<opus|webm|m4a>
 * rồi lập lại data/audio-index.json. Sau đó mọi máy cài ứng dụng đều có sẵn giọng.
 *
 * Cách dùng:  node tools/tach-goi-am-thanh.js goi-am-thanh-2026-12-15.json [gói khác ...]
 * Câu đã có tệp thì bị thay bằng bản trong gói (gói sau đè gói trước).
 */
var fs = require('fs'), path = require('path'), cp = require('child_process');
var root = path.join(__dirname, '..');
var data = JSON.parse(fs.readFileSync(path.join(root, 'data/cay-hoi-thoai.json'), 'utf8'));
var audioDir = path.join(root, data.audio.folder);
var PACK = 'phien-dich-kham-benh/am-thanh';
var SAFE_LANG = /^[a-z]{1,8}$/, SAFE_ID = /^[A-Za-z0-9_]{1,60}$/;

function extOf(type) { return /ogg/.test(type || '') ? 'opus' : /mp4|aac|m4a/.test(type || '') ? 'm4a' : 'webm'; }

var files = process.argv.slice(2);
if (!files.length) { console.error('Cách dùng: node tools/tach-goi-am-thanh.js <gói.json> [gói khác ...]'); process.exit(1); }

var written = 0, skipped = 0, byLang = {};
files.forEach(function (f) {
  var pack;
  try { pack = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { console.error('Không đọc được ' + f + ': ' + e.message); process.exit(1); }
  if (!pack || pack.dinhDang !== PACK || !Array.isArray(pack.clips)) { console.error(f + ' không phải gói âm thanh của ứng dụng.'); process.exit(1); }
  pack.clips.forEach(function (c) {
    if (!c || !SAFE_LANG.test(c.lang) || !SAFE_ID.test(c.id) || typeof c.data !== 'string' || !c.data) { skipped++; return; }
    var dir = path.join(audioDir, c.lang);
    fs.mkdirSync(dir, { recursive: true });
    var ext = extOf(c.type);
    // Xóa tệp cũ của cùng câu ở đuôi khác, để ứng dụng không phát nhầm bản cũ.
    data.audio.ext.forEach(function (e) {
      var old = path.join(dir, c.id + '_' + c.lang + '.' + e);
      if (e !== ext && fs.existsSync(old)) fs.unlinkSync(old);
    });
    fs.writeFileSync(path.join(dir, c.id + '_' + c.lang + '.' + ext), Buffer.from(c.data, 'base64'));
    written++; byLang[c.lang] = (byLang[c.lang] || 0) + 1;
  });
  console.log('Đã đọc ' + f + ' (' + pack.clips.length + ' bản thu, tạo lúc ' + (pack.taoLuc || '?') + ')');
});
console.log('Đã ghi ' + written + ' tệp vào ' + data.audio.folder + '/: ' +
  Object.keys(byLang).map(function (k) { return k + ' ' + byLang[k]; }).join(', ') + (skipped ? '. Bỏ qua ' + skipped + ' mục hỏng.' : '.'));

cp.execFileSync(process.execPath, [path.join(__dirname, 'tao-danh-sach-am-thanh.js')], { stdio: 'inherit' });
console.log('\nNhớ tăng số phiên bản CACHE trong sw.js (ví dụ pdkb-v4 → pdkb-v5) trước khi đưa bản mới lên,');
console.log('để các máy đã cài tự tải âm thanh mới.');
