/*
 * KHO DỮ LIỆU TRÊN MÁY (IndexedDB), dùng chung cho cả ứng dụng.
 *   rec       bản thu âm, khóa "<ngôn ngữ>/<mã câu>"
 *   patients  hồ sơ bệnh nhân, khóa = mã bệnh nhân
 *   visits    các lượt khám (phiếu tóm tắt), có chỉ mục theo mã bệnh nhân
 *   meta      vài giá trị lẻ (bộ đếm mã bệnh nhân…)
 * Dữ liệu chỉ nằm trên máy này, không gửi đi đâu.
 */
(function (root) {
  'use strict';
  var NAME = 'phien-dich-kham-benh', VERSION = 2, dbp = null;

  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var r = indexedDB.open(NAME, VERSION);
      r.onupgradeneeded = function () {
        var d = r.result;
        if (!d.objectStoreNames.contains('rec')) d.createObjectStore('rec');
        if (!d.objectStoreNames.contains('patients')) d.createObjectStore('patients', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('visits')) d.createObjectStore('visits', { keyPath: 'id' }).createIndex('patientId', 'patientId');
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
      };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { dbp = null; rej(r.error); };
    });
    return dbp;
  }

  // Chạy một thao tác trên một kho, trả về Promise kết quả.
  function run(store, mode, fn) {
    return open().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction(store, mode), req = fn(t.objectStore(store));
        t.oncomplete = function () { res(req ? req.result : undefined); };
        t.onerror = function () { rej(t.error); };
        t.onabort = function () { rej(t.error); };
      });
    });
  }

  root.KhoDuLieu = {
    open: open,
    get: function (store, key) { return run(store, 'readonly', function (s) { return s.get(key); }); },
    put: function (store, val, key) { return run(store, 'readwrite', function (s) { return key === undefined ? s.put(val) : s.put(val, key); }); },
    del: function (store, key) { return run(store, 'readwrite', function (s) { return s.delete(key); }); },
    all: function (store) { return run(store, 'readonly', function (s) { return s.getAll(); }); },
    keys: function (store) { return run(store, 'readonly', function (s) { return s.getAllKeys(); }); },
    byIndex: function (store, index, value) { return run(store, 'readonly', function (s) { return s.index(index).getAll(value); }); },
    putMany: function (store, vals) { return run(store, 'readwrite', function (s) { vals.forEach(function (v) { s.put(v); }); return null; }); },
    delMany: function (store, keys) { return run(store, 'readwrite', function (s) { keys.forEach(function (k) { s.delete(k); }); return null; }); }
  };
})(this);
