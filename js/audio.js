/*
 * ÂM THANH: phát giọng tiếng dân tộc, thu âm ngay trên điện thoại, đo độ trễ.
 *
 * Thứ tự tìm âm thanh cho câu <MÃ> và ngôn ngữ <lang>:
 *   1. Bản thu trong máy (thu ở màn hình "Thu âm", lưu trong IndexedDB).
 *   2. Tệp đóng gói sẵn: audio/<lang>/<MÃ>_<lang>.opus  (ví dụ audio/hm/BUNG_01_hm.opus)
 * Thêm ngôn ngữ mới chỉ cần thêm tệp, không phải sửa mã.
 */
(function (root) {
  'use strict';

  // ---------- Kho bản thu (IndexedDB, xem js/db.js) ----------
  var K = root.KhoDuLieu;
  var Store = {
    put: function (key, val) { return K.put('rec', val, key); },
    get: function (key) { return K.get('rec', key); },
    del: function (key) { return K.del('rec', key); },
    keys: function () { return K.keys('rec'); }
  };

  // ---------- Phát âm thanh ----------
  var cfg = { folder: 'audio', ext: ['opus', 'webm'] };
  var bundled = null;          // danh sách tệp có sẵn (data/audio-index.json), null = chưa biết
  var missing = {};            // URL đã thử mà không có, để khỏi thử lại
  var current = null;
  var recKeys = {};            // bản thu đang có: "hm/A01" -> true

  function setConfig(c) { if (c) cfg = c; }
  function setBundled(list) {
    bundled = {};
    (list || []).forEach(function (f) { bundled[f] = true; });
  }
  function refreshKeys() {
    return Store.keys().then(function (ks) { recKeys = {}; ks.forEach(function (k) { recKeys[k] = true; }); return ks; })
      .catch(function () { return []; });
  }

  function candidates(id, lang) {
    return cfg.ext.map(function (e) { return lang + '/' + id + '_' + lang + '.' + e; })
      .filter(function (f) { return bundled ? bundled[f] : !missing[f]; });
  }

  function has(id, lang) {
    return !!recKeys[lang + '/' + id] || (bundled ? candidates(id, lang).length > 0 : false);
  }

  function stop() {
    if (current) { try { current.pause(); } catch (e) { /* bỏ qua */ } current = null; }
  }

  function playUrl(url, t0) {
    return new Promise(function (res) {
      var a = new Audio(url), started = false, latency = null;
      current = a;
      a.addEventListener('playing', function () {
        if (!started) { started = true; latency = performance.now() - t0; logLatency(latency); }
      });
      a.addEventListener('ended', function () { res({ ok: true, latency: latency }); });
      a.addEventListener('error', function () { res({ ok: false, started: started }); });
      var p = a.play();
      if (p && p.catch) p.catch(function () { res({ ok: false, blocked: true }); });
    });
  }

  // Phát 1 câu. Trả về Promise {ok, source, latency}.
  function play(id, lang) {
    stop();
    var t0 = performance.now();
    var key = lang + '/' + id;
    var fromRec = recKeys[key] ? Store.get(key) : Promise.resolve(null);
    return fromRec.then(function (rec) {
      if (rec && rec.blob) {
        var url = URL.createObjectURL(rec.blob);
        return playUrl(url, t0).then(function (r) { URL.revokeObjectURL(url); r.source = 'thu'; return r; });
      }
      var list = candidates(id, lang);
      var tryNext = function (i) {
        if (i >= list.length) return Promise.resolve({ ok: false, source: null });
        var file = list[i];
        return playUrl(cfg.folder + '/' + file, t0).then(function (r) {
          if (r.ok || r.started) { r.source = 'goi'; return r; }
          if (!r.blocked) missing[file] = true;
          return tryNext(i + 1);
        });
      };
      return tryNext(0);
    });
  }

  // Phát nối tiếp nhiều đoạn (dặn dò dùng thuốc). Trả về danh sách mã bị thiếu.
  function playSequence(ids, lang) {
    var missed = [];
    return ids.reduce(function (p, id) {
      return p.then(function () {
        return play(id, lang).then(function (r) { if (!r.ok) missed.push(id); });
      });
    }, Promise.resolve()).then(function () { return missed; });
  }

  // ---------- Đo độ trễ: từ lúc chạm đến lúc bắt đầu phát ----------
  function logLatency(ms) {
    try {
      var arr = JSON.parse(localStorage.getItem('doTre') || '[]');
      arr.push({ t: Date.now(), ms: Math.round(ms) });
      localStorage.setItem('doTre', JSON.stringify(arr.slice(-200)));
    } catch (e) { /* bộ nhớ bị chặn */ }
  }

  // ---------- Thu âm (Opus trong WebM, mono) ----------
  function Recorder() { this.mr = null; this.chunks = []; this.stream = null; }
  Recorder.supported = function () { return !!(navigator.mediaDevices && root.MediaRecorder); };
  Recorder.prototype.start = function (kbps) {
    var self = this;
    return navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, sampleRate: 16000, noiseSuppression: true, echoCancellation: false } })
      .then(function (stream) {
        self.stream = stream; self.chunks = [];
        var mime = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm', 'audio/mp4']
          .filter(function (m) { return MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m); })[0];
        var opt = { audioBitsPerSecond: (kbps || 24) * 1000 };
        if (mime) opt.mimeType = mime;
        self.mr = new MediaRecorder(stream, opt);
        self.mr.ondataavailable = function (e) { if (e.data.size) self.chunks.push(e.data); };
        self.t0 = Date.now();
        self.mr.start();
      });
  };
  Recorder.prototype.stop = function () {
    var self = this;
    return new Promise(function (res) {
      self.mr.onstop = function () {
        self.stream.getTracks().forEach(function (t) { t.stop(); });
        var blob = new Blob(self.chunks, { type: self.mr.mimeType || 'audio/webm' });
        res({ blob: blob, seconds: (Date.now() - self.t0) / 1000 });
      };
      self.mr.stop();
    });
  };


  // ---------- Gói âm thanh: gom mọi bản thu vào 1 tệp để chép sang máy khác ----------
  // Định dạng: JSON { dinhDang, phienBan, taoLuc, clips: [{lang, id, type, kbps, seconds, at, text, data(base64)}] }
  var PACK = 'phien-dich-kham-benh/am-thanh';
  var SAFE_LANG = /^[a-z]{1,8}$/, SAFE_ID = /^[A-Za-z0-9_]{1,60}$/;
  function blobToB64(blob) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(String(r.result).split(',')[1] || ''); };
      r.onerror = rej;
      r.readAsDataURL(blob);
    });
  }
  function b64ToBlob(s, type) {
    var bin = atob(s), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: type || 'audio/webm' });
  }
  // langs: danh sách mã ngôn ngữ cần xuất, bỏ trống = tất cả
  function exportPack(langs) {
    return Store.keys().then(function (keys) {
      keys = keys.filter(function (k) { return !langs || langs.indexOf(k.split('/')[0]) >= 0; }).sort();
      var clips = [];
      return keys.reduce(function (p, k) {
        return p.then(function () { return Store.get(k); }).then(function (r) {
          if (!r || !r.blob) return;
          return blobToB64(r.blob).then(function (data) {
            var i = k.indexOf('/');
            clips.push({ lang: k.slice(0, i), id: k.slice(i + 1), type: r.blob.type, kbps: r.kbps, seconds: r.seconds, at: r.at, text: r.text, data: data });
          });
        });
      }, Promise.resolve()).then(function () {
        return { dinhDang: PACK, phienBan: 1, taoLuc: new Date().toISOString(), clips: clips };
      });
    });
  }
  // Nhập gói: câu chưa có thì thêm; câu đã có thì giữ bản thu mới hơn.
  function importPack(pack) {
    if (!pack || pack.dinhDang !== PACK || !Array.isArray(pack.clips)) return Promise.reject(new Error('Tệp này không phải gói âm thanh của ứng dụng'));
    var out = { added: 0, updated: 0, kept: 0, bad: 0, langs: {} };
    return pack.clips.reduce(function (p, c) {
      return p.then(function () {
        if (!c || !SAFE_LANG.test(c.lang) || !SAFE_ID.test(c.id) || typeof c.data !== 'string' || !c.data) { out.bad++; return; }
        var key = c.lang + '/' + c.id, blob;
        try { blob = b64ToBlob(c.data, c.type); } catch (e) { out.bad++; return; }
        return Store.get(key).then(function (old) {
          if (old && (old.at || 0) >= (c.at || 0)) { out.kept++; return; }
          out[old ? 'updated' : 'added']++;
          out.langs[c.lang] = (out.langs[c.lang] || 0) + 1;
          return Store.put(key, { blob: blob, size: blob.size, seconds: +c.seconds || 0, kbps: +c.kbps || 0, at: c.at || Date.now(), text: c.text });
        });
      });
    }, Promise.resolve()).then(refreshKeys).then(function () { return out; });
  }

  root.AmThanh = {
    Store: Store, setConfig: setConfig, setBundled: setBundled, refreshKeys: refreshKeys,
    has: has, play: play, exportPack: exportPack, importPack: importPack, PACK: PACK, playSequence: playSequence, stop: stop, Recorder: Recorder,
    hasRec: function (id, lang) { return !!recKeys[lang + '/' + id]; }
  };
})(this);
