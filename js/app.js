/*
 * PHIÊN DỊCH KHÁM BỆNH — giao diện.
 * Màn hình: Trang chính, Hỏi bệnh theo luồng, Tìm câu nhanh, Bản đồ cơ thể,
 * Dặn dò dùng thuốc, Phiếu tóm tắt; thêm Thu âm, Đo đạc, Lịch sử phiếu.
 * Không lưu tên bệnh nhân. Mọi dữ liệu nằm trên máy.
 */
(function () {
  'use strict';
  var D = null;            // dữ liệu từ data/cay-hoi-thoai.json
  var IX = null;           // chỉ mục tìm kiếm
  var Q = {};              // mã câu -> câu
  var S = null;            // buổi hỏi bệnh hiện tại
  var app = document.getElementById('app');
  var ticker = null;       // đồng hồ đếm giờ trên màn hình hỏi bệnh
  var onLeave = null;      // việc cần làm khi rời màn hình (ví dụ tắt micro đang thu)

  // ---------- Biểu tượng (SVG nét, 24×24) ----------
  var ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/>',
    chat: '<path d="M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.1A8 8 0 1 1 20 11.5z"/><path d="M9 10h6M9 13.5h4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    pill: '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="m8.6 8.6 6.8 6.8"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
    volume: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6M21 9l-5 6"/>',
    play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    stop: '<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.4 2.4c-.6.3-1 .8-1 1.5v.5M12 17h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    skip: '<path d="m5 5 10 7-10 7z"/><path d="M19 5v14"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    check: '<path d="m4.5 12.5 5 5L19.5 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    chart: '<path d="M4 20h16M7 20v-7M12 20V6M17 20V10"/>',
    history: '<path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.5"/><path d="M3.5 3.5v5h5M12 7.5V12l3 2"/>',
    body: '<circle cx="12" cy="4.5" r="2"/><path d="M5 8.5h14M12 8.5v6M9 21l3-6.5 3 6.5"/>',
    alert: '<path d="M12 4 2.5 20h19z"/><path d="M12 10v4M12 17h.01"/>',
    flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>'
  };
  function icon(name, cls) {
    var t = document.createElement('template');
    t.innerHTML = '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>';
    return t.content.firstChild;
  }

  // ---------- Tiện ích ----------
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { add(el, x); });
    else el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  function ls(key, def) { try { var v = localStorage.getItem(key); return v == null ? def : JSON.parse(v); } catch (e) { return def; } }
  function lsSet(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }
  var toastTimer, keepToast = false;
  function toast(msg, ic) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var t = h('div', { class: 'toast', role: 'status' }, icon(ic || 'check'), msg);
    document.body.appendChild(t);
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, 2600);
  }
  // Hộp thoại trong trang (WebView Android không hiện confirm()/prompt() của trình duyệt).
  function ask(message, fields, okText) {
    return new Promise(function (res) {
      var inputs = (fields || []).map(function (f) { return h('input', { class: 'field', placeholder: f, 'aria-label': f }); });
      var close = function (ok) { bg.remove(); res(ok ? (inputs.length ? inputs.map(function (i) { return i.value.trim(); }) : true) : null); };
      var bg = h('div', { class: 'modal-bg', role: 'dialog', 'aria-modal': 'true', onclick: function (e) { if (e.target === bg) close(false); } },
        h('div', { class: 'card modal' }, h('div', { style: 'font-weight:600' }, message), inputs,
          h('div', { class: 'row', style: 'justify-content:flex-end' },
            h('button', { class: 'btn ghost', onclick: function () { close(false); } }, 'Hủy'),
            h('button', { class: 'btn primary', onclick: function () { close(true); } }, okText || 'Đồng ý'))));
      document.body.appendChild(bg);
      (inputs[0] || bg.querySelector('.primary')).focus();
    });
  }
  function fmtDur(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ' phút ' + (sec % 60) + ' giây'; }
  function fmtClock(sec) { sec = Math.max(0, Math.floor(sec)); return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0'); }
  function fmtTime(t) { var d = new Date(t); return d.toLocaleDateString('vi-VN') + ' ' + d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }); }
  function download(name, text, type) {
    var blob = text instanceof Blob ? text : new Blob(['﻿' + text], { type: type || 'text/csv;charset=utf-8' });
    var a = h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click(); a.remove();
  }
  function csv(rows) {
    return rows.map(function (r) { return r.map(function (c) { c = c == null ? '' : String(c); return /[",\n;]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n');
  }
  function seg(options, value, onPick) {
    return h('div', { class: 'seg', role: 'radiogroup' }, options.map(function (o) {
      return h('button', { class: value === o[0] ? 'on' : '', role: 'radio', 'aria-checked': String(value === o[0]), onclick: function () { onPick(o[0]); } }, o[1]);
    }));
  }

  // ---------- Ngôn ngữ ----------
  function languages() { return D.languages.concat(ls('ngonNguThem', [])); }
  function lang() { return ls('ngonNgu', D.languages[0].code); }
  function langName(c) { var l = languages().filter(function (x) { return x.code === c; })[0]; return l ? l.name : c; }

  // ---------- Buổi hỏi bệnh ----------
  function newSession(mode) {
    S = { id: Date.now(), mode: mode, lang: lang(), startedAt: Date.now(), firstQAt: null, endedAt: null,
      answers: {}, order: [], pos: -1, hist: [], saved: false, pair: '', scenario: '', patientId: null, carried: {} };
    return S;
  }
  function ensureSession(mode) { if (!S || S.endedAt) newSession(mode); return S; }
  function markShown() { if (!S.firstQAt) S.firstQAt = Date.now(); }
  function setAnswer(id, v) {
    S.answers[id] = v;
    if (S.order.indexOf(id) < 0) S.order.push(id);
  }
  function active() { return S && !S.endedAt && S.order.length > 0; }
  // Câu đã biết từ lần khám trước (mang sang từ hồ sơ): luồng tự bỏ qua.
  function isCarried(id) { return !!(S && S.carried && S.carried[id]); }

  // ---------- Khung màn hình ----------
  var TABS = [['home', 'home', 'Trang chủ'], ['flow', 'chat', 'Hỏi bệnh'], ['search', 'search', 'Tìm câu'], ['med', 'pill', 'Dặn thuốc'], ['summary', 'file', 'Phiếu']];
  function screen(o) {
    AmThanh.stop();
    clearInterval(ticker);
    if (onLeave) { var f = onLeave; onLeave = null; try { f(); } catch (e) { /* bỏ qua */ } }
    var t = document.querySelector('.toast'); if (t && !keepToast) t.remove();
    keepToast = false;
    var m = document.querySelector('.modal-bg'); if (m) m.remove();
    app.innerHTML = '';
    var title = h('h1', null, o.title, o.sub ? h('span', { class: 'sub' }, o.sub) : null);
    app.appendChild(h('header', { class: 'top' },
      o.back ? h('button', { class: 'icon-btn', 'aria-label': 'Quay lại', onclick: function () { if (typeof o.back === 'function') o.back(); else go(o.back); } }, icon('left')) : o.mark || null,
      title, o.right || null));
    var nav = document.querySelector('.nav');
    if (!nav) { nav = h('nav', { class: 'nav', 'aria-label': 'Điều hướng chính' }); document.body.appendChild(nav); }
    var tab = o.tab || currentRoute;
    nav.innerHTML = '';
    nav.appendChild(h('div', { class: 'nav-in' }, TABS.map(function (x) {
      return h('button', { class: x[0] === tab ? 'on' : '', 'aria-current': x[0] === tab ? 'page' : false, onclick: function () { go(x[0]); } },
        h('span', { class: 'pillbg' }, icon(x[1])), x[2]);
    })));
    window.scrollTo(0, 0);
    return title;
  }
  var routes = {};
  var currentRoute = 'home';
  function go(name, arg) { currentRoute = routes[name] ? name : 'home'; location.hash = currentRoute; routes[currentRoute](arg); }

  // ---------- Phát âm thanh kèm báo thiếu ----------
  function say(id, banner, btn) {
    if (btn) btn.classList.add('playing');
    return AmThanh.play(id, lang()).then(function (r) {
      if (btn) btn.classList.remove('playing');
      if (banner) {
        banner.hidden = r.ok;
        banner.lastChild.textContent = 'Chưa có giọng ' + langName(lang()) + ' cho câu ' + id + '. Hãy đọc câu hoặc thu âm ở mục Thu âm.';
      }
      return r;
    });
  }
  function actionCard(cls, tile, ic, t, s, onclick) {
    return h('button', { class: 'action ' + cls, onclick: onclick },
      h('span', { class: 'tile ' + tile }, icon(ic)), h('span', { class: 'grow' }, h('div', { class: 't' }, t), h('div', { class: 's' }, s)), icon('right'));
  }
  function missingBanner() { var b = h('div', { class: 'banner', role: 'status' }, icon('alert'), h('span')); b.hidden = true; return b; }

  // ================= TRANG CHÍNH =================
  routes.home = function () {
    screen({ title: 'Phiên dịch khám bệnh', sub: 'Hỏi bệnh song ngữ · chạy không cần mạng', mark: h('div', { class: 'brandmark' }, icon('cross')) });
    var cur = lang();
    var meterFill = h('div', { style: 'width:0%' });
    var stat = h('span', { class: 'small muted' }, 'Đang kiểm tra âm thanh…');
    var wrap = h('div', { class: 'stack' });
    app.appendChild(wrap);
    wrap.appendChild(h('section', { class: 'card stack-sm' },
      h('div', { class: 'row' }, h('span', { class: 'label grow' }, 'Ngôn ngữ của bệnh nhân'),
        h('button', { class: 'btn ghost small', style: 'min-height:32px;padding:4px 8px', onclick: addLanguage }, icon('plus'), 'Thêm')),
      seg(languages().map(function (l) { return [l.code, l.name]; }), cur, function (c) { lsSet('ngonNgu', c); routes.home(); }),
      h('div', { class: 'meter', style: 'margin-top:6px' }, meterFill), stat));
    AmThanh.refreshKeys().then(function () {
      var n = D.questions.filter(function (q) { return AmThanh.has(q.id, cur); }).length;
      meterFill.style.width = Math.round(100 * n / D.questions.length) + '%';
      stat.textContent = 'Đã có giọng ' + langName(cur) + ' cho ' + n + '/' + D.questions.length + ' câu' + (n < D.questions.length ? '. Câu chưa có giọng chỉ hiện chữ.' : '.');
    });
    if (active()) {
      wrap.appendChild(h('button', { class: 'resume', onclick: function () { go(S.mode === 'flow' ? 'flow' : 'summary'); } },
        icon('clock'), h('span', { class: 'grow' }, 'Đang có buổi hỏi dở · ' + S.order.length + ' câu'), h('span', null, 'Tiếp tục'), icon('right')));
    }
    var action = function (cls, tile, ic, t, s, to) { return actionCard(cls, tile, ic, t, s, function () { go(to); }); };
    wrap.appendChild(h('div', { class: 'hero-actions' },
      action('main', '', 'chat', 'Hỏi bệnh theo luồng', 'Bệnh nhân mới, bệnh nhân cũ hoặc không lưu hồ sơ', 'flow'),
      action('', 'c2', 'search', 'Tìm câu nhanh', 'Gõ vài chữ, có dấu hay không đều được', 'search'),
      action('', 'c3', 'pill', 'Dặn dò dùng thuốc', 'Ghép câu dặn từ các đoạn thu sẵn', 'med')));
    var auto = ls('tuPhat', true);
    var item = function (tile, ic, t, s, onclick, right) {
      return h('button', { class: 'list-item', onclick: onclick },
        h('span', { class: 'tile ' + tile }, icon(ic)), h('span', { class: 'grow' }, h('div', { class: 't' }, t), s ? h('div', { class: 's' }, s) : null), right || icon('right'));
    };
    wrap.appendChild(h('div', { class: 'label section-title' }, 'Công cụ'));
    var nPatients = h('span', null, 'Lịch sử khám của từng người, không lưu tên');
    var nVisits = h('span', null, 'Phiếu đã lưu · xuất Excel');
    Promise.all([HoSo.allPatients(), HoSo.allVisits()]).then(function (r) {
      if (r[0].length) nPatients.textContent = r[0].length + ' hồ sơ · lịch sử khám, không lưu tên';
      nVisits.textContent = r[1].length + ' phiếu đã lưu · xuất Excel';
    }).catch(function () {});
    wrap.appendChild(h('div', { class: 'list' },
      item('c1', 'users', 'Hồ sơ bệnh nhân', nPatients, function () { go('patients'); }),
      item('c1', 'body', 'Bản đồ cơ thể', 'Bệnh nhân chạm chỗ đau', function () { go('body'); }),
      item('c2', 'mic', 'Thu âm', 'Phiên thu từng câu · gói âm thanh cho máy khác', function () { go('record'); }),
      item('c4', 'history', 'Lịch sử phiếu', nVisits, function () { go('history'); }),
      item('c3', 'chart', 'Đo đạc', 'Tìm kiếm, hiệu năng, dung lượng âm thanh', function () { go('measure'); }),
      item('c1', auto ? 'volume' : 'mute', 'Tự phát âm thanh', 'Phát giọng ngay khi hiện câu hỏi', function () { lsSet('tuPhat', !auto); routes.home(); },
        h('span', { class: 'switch' + (auto ? ' on' : ''), role: 'switch', 'aria-checked': String(auto) }))));
    wrap.appendChild(h('p', { class: 'small muted', style: 'margin:4px 4px 0' }, 'Không lưu tên bệnh nhân. Mọi dữ liệu chỉ nằm trên máy này.'));
  };
  function addLanguage() {
    ask('Thêm ngôn ngữ. Tệp âm thanh đặt tên <MÃ CÂU>_<mã>.opus trong thư mục audio/<mã>/.', ['Tên ngôn ngữ, ví dụ: Dao', 'Mã không dấu 2–3 chữ, ví dụ: da'], 'Thêm').then(function (v) {
      if (!v || !v[0] || !v[1]) return;
      var code = TimKiem.normalize(v[1]).replace(/ /g, '');
      var extra = ls('ngonNguThem', []); extra.push({ code: code, name: v[0] }); lsSet('ngonNguThem', extra);
      lsSet('ngonNgu', code); routes.home();
    });
  }

  // ================= Ô TRẢ LỜI BẰNG HÌNH =================
  function answerWidget(q, cur, onAnswer) {
    var set = function (v) { return function () { onAnswer(v); }; };
    var unk = function () { return h('button', { class: 'unk', onclick: set('unknown') }, h('span', { class: 'q' }, '?'), 'Không hiểu / không biết'); };
    switch (q.t) {
      case 'yesno':
        return h('div', { class: 'stack-sm' }, h('div', { class: 'yn' },
          h('button', { class: 'y' + (cur === 'yes' ? ' on' : ''), 'aria-label': 'Có', onclick: set('yes') }, icon('check'), 'Có'),
          h('button', { class: 'n' + (cur === 'no' ? ' on' : ''), 'aria-label': 'Không', onclick: set('no') }, icon('x'), 'Không')), unk());
      case 'choice': case 'pain': case 'days': case 'count': case 'months': {
        var opts = q.opts || D.answerSets[q.t];
        var c3 = q.t === 'pain' || opts.length === 3 || opts.length > 4;
        return h('div', { class: 'stack-sm' }, h('div', { class: 'opts' + (c3 ? ' c3' : '') }, opts.map(function (o) {
          var ic = o.i, numeric = false;
          if (!ic && q.t === 'days') { ic = new Array(o.n + 1).join('☀️'); numeric = true; }
          if (!ic && q.t === 'count') { ic = o.n === 0 ? '○' : new Array(o.n + 1).join('●'); numeric = true; }
          if (!ic && q.t === 'months') { ic = new Array(o.n + 1).join('🌙'); numeric = true; }
          return h('button', { class: 'opt' + (String(cur) === String(o.v) ? ' on' : ''), onclick: set(o.v) },
            h('span', { class: 'i' + (numeric ? ' n' : '') }, ic), h('span', { class: 'l' }, o.l));
        })), q.t !== 'pain' ? unk() : null);
      }
      case 'body':
        return bodyMap(Array.isArray(cur) ? cur.slice() : [], onAnswer);
      default:
        return h('button', { class: 'btn primary lg block', onclick: set('ok') }, 'Tiếp tục', icon('right'));
    }
  }

  // ================= BẢN ĐỒ CƠ THỂ (21 vùng, mặt trước và sau) =================
  // Bên phải/trái là của BỆNH NHÂN: nhìn mặt trước thì bên phải bệnh nhân nằm ở phía trái hình.
  var FRONT = [
    ['dau', 'path', 'M70 42a30 30 0 0 1 60 0z'],
    ['mat', 'path', 'M70 42h60a30 30 0 0 1-60 0z'],
    ['co_hong', 'rect', '87,73,26,16,6'],
    ['nguc_p', 'rect', '56,90,44,56,14'],
    ['nguc_t', 'rect', '100,90,44,56,14'],
    ['bung_tren', 'rect', '60,146,80,34,6'],
    ['quanh_ron', 'rect', '60,180,80,30,6'],
    ['bung_duoi_p', 'rect', '60,210,40,36,6'],
    ['bung_duoi_t', 'rect', '100,210,40,36,6'],
    ['hang', 'rect', '64,246,72,30,14'],
    ['tay_p', 'rect', '28,92,24,156,12'],
    ['tay_t', 'rect', '148,92,24,156,12'],
    ['chan_p', 'rect', '64,276,35,142,14'],
    ['chan_t', 'rect', '101,276,35,142,14'],
    ['ban_chan_p', 'rect', '56,418,43,20,10'],
    ['ban_chan_t', 'rect', '101,418,43,20,10']
  ];
  var BACK = [
    ['dau', 'circle', '100,42,30'],
    ['gay', 'rect', '87,73,26,16,6'],
    ['lung_tren', 'rect', '56,90,88,76,14'],
    ['that_lung_t', 'rect', '60,166,40,62,6'],
    ['that_lung_p', 'rect', '100,166,40,62,6'],
    ['mong', 'rect', '62,228,76,48,16'],
    ['tay_t', 'rect', '28,92,24,156,12'],
    ['tay_p', 'rect', '148,92,24,156,12'],
    ['chan_t', 'rect', '64,276,35,162,14'],
    ['chan_p', 'rect', '101,276,35,162,14']
  ];
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) { var e = document.createElementNS(SVGNS, tag); Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); return e; }
  function bodySvg(regions, sel, toggle, sides) {
    var svg = svgEl('svg', { viewBox: '14 6 172 440', class: 'body-svg', role: 'group' });
    regions.forEach(function (r) {
      var e, p = r[2].split(',').map(Number);
      if (r[1] === 'rect') e = svgEl('rect', { x: p[0], y: p[1], width: p[2], height: p[3], rx: p[4] || 6 });
      else if (r[1] === 'circle') e = svgEl('circle', { cx: p[0], cy: p[1], r: p[2] });
      else e = svgEl('path', { d: r[2] });
      e.setAttribute('class', 'rg' + (sel.indexOf(r[0]) >= 0 ? ' on' : ''));
      e.setAttribute('aria-label', D.bodyRegions[r[0]]);
      e.setAttribute('role', 'button');
      e.setAttribute('data-r', r[0]);
      var title = svgEl('title', {}); title.textContent = D.bodyRegions[r[0]]; e.appendChild(title);
      e.addEventListener('click', function () { toggle(r[0]); });
      svg.appendChild(e);
    });
    var l = svgEl('text', { x: 18, y: 22, class: 'side' }); l.textContent = sides[0]; svg.appendChild(l);
    var rt = svgEl('text', { x: 182, y: 22, class: 'side', 'text-anchor': 'end' }); rt.textContent = sides[1]; svg.appendChild(rt);
    return svg;
  }
  function bodyMap(sel, onDone) {
    var wrap = h('div', { class: 'stack-sm' });
    var picked = h('div', { class: 'picked' });
    var front = h('figure'), back = h('figure');
    function draw() {
      front.innerHTML = ''; back.innerHTML = ''; picked.innerHTML = '';
      front.appendChild(bodySvg(FRONT, sel, toggle, ['Phải', 'Trái'])); front.appendChild(h('figcaption', null, 'Mặt trước'));
      back.appendChild(bodySvg(BACK, sel, toggle, ['Trái', 'Phải'])); back.appendChild(h('figcaption', null, 'Mặt sau'));
      if (!sel.length) picked.appendChild(h('span', { class: 'small muted' }, 'Chạm vào chỗ đau. Chọn được nhiều chỗ.'));
      sel.forEach(function (r) {
        picked.appendChild(h('button', { class: 'chip', 'aria-label': 'Bỏ chọn ' + D.bodyRegions[r], onclick: function () { toggle(r); } }, D.bodyRegions[r], ' ×'));
      });
    }
    function toggle(r) { var i = sel.indexOf(r); if (i >= 0) sel.splice(i, 1); else sel.push(r); draw(); }
    draw();
    add(wrap, [picked, h('div', { class: 'bodymap' }, front, back)]);
    if (onDone) wrap.appendChild(h('button', { class: 'btn primary lg block', onclick: function () { onDone(sel.length ? sel.slice() : 'unknown'); } }, 'Xong', icon('right')));
    return wrap;
  }

  // ================= KHỐI CÂU HỎI (dùng chung) =================
  function questionCard(q, opts) {
    var banner = missingBanner();
    var playBtn = h('button', { class: 'play', 'aria-label': 'Phát lại câu hỏi' }, icon('volume'));
    playBtn.addEventListener('click', function () { say(q.id, banner, playBtn); });
    var tool = function (ic, label, fn, disabled) { return h('button', { class: 'tool', onclick: fn, disabled: !!disabled }, icon(ic), label); };
    var tools = [tool('help', 'Hiểu không?', function () { say('A07', banner); }), tool('clock', 'Xin chờ', function () { say('A08', banner); })].concat(opts.tools || []);
    var card = h('section', { class: 'qcard' },
      h('div', { class: 'qmeta' }, h('span', { class: 'chip code' }, q.id), h('span', { class: 'grow' }, D.groups[q.id[0]] || ''), opts.meta || null),
      h('div', { class: 'qtext' }, h('div', { class: 'vi' }, q.vi), playBtn),
      banner,
      h('div', { class: 'toolbar' + (tools.length === 3 ? ' t3' : '') }, tools));
    if (opts.autoplay && ls('tuPhat', true)) setTimeout(function () { say(q.id, banner, playBtn); }, 60);
    return card;
  }
  function patientZone(q, widget) {
    var label = q.t === 'info' ? 'Câu thông báo, không cần trả lời' : q.t === 'body' ? 'Bệnh nhân chạm vào hình' : 'Bệnh nhân trả lời';
    return h('section', { class: 'patient' }, h('div', { class: 'patient-head' }, h('span', { class: 'label' }, label)), widget);
  }

  // ================= HỎI BỆNH THEO LUỒNG =================
  routes.flow = function () {
    if (S && !S.endedAt && S.mode === 'flow' && S.pos >= 0) { renderFlow(); return; }
    if (S && !S.endedAt && (S.order.length || S.patientId)) { startFlow(); return; }
    renderStart();
  };
  function startFlow() {
    S.mode = 'flow'; S.hist = [];
    S.pos = CayHoiThoai.nextIndex(D.flow, -1, S.answers, isCarried);
    renderFlow();
  }
  // Bước đầu: khám cho ai?
  function renderStart() {
    screen({ title: 'Hỏi bệnh', sub: 'Khám cho ai?', back: 'home', tab: 'flow' });
    var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
    wrap.appendChild(h('div', { class: 'hero-actions' },
      actionCard('main', '', 'plus', 'Bệnh nhân mới', 'Tạo hồ sơ để lần sau không phải hỏi lại từ đầu', function () { go('newpatient'); }),
      actionCard('', 'c4', 'chat', 'Khám không lưu hồ sơ', 'Khám một lần, hoặc dùng cho thí nghiệm', function () { newSession('flow'); startFlow(); })));
    wrap.appendChild(h('div', { class: 'label section-title' }, 'Bệnh nhân cũ'));
    wrap.appendChild(patientSearch(function (p) { go('patient', p.id); }));
  }
  function renderFlow() {
    if (S.pos < 0) { finish(); return; }
    var step = D.flow.plan[S.pos], q = Q[step.id];
    markShown();
    var who = (S.patientId ? S.patientId + ' · ' : '') + langName(S.lang);
    var title = screen({ title: 'Hỏi bệnh', sub: who + ' · 00:00', back: 'home', tab: 'flow',
      right: h('button', { class: 'btn soft', onclick: finish }, icon('flag'), 'Kết thúc') });
    var sub = title.querySelector('.sub');
    var tick = function () { sub.textContent = who + ' · ' + fmtClock((Date.now() - S.firstQAt) / 1000); };
    tick(); ticker = setInterval(tick, 1000);
    app.appendChild(h('div', { class: 'progress', role: 'progressbar', 'aria-valuenow': S.pos + 1, 'aria-valuemax': D.flow.plan.length },
      h('div', { style: 'width:' + Math.round(100 * (S.pos + 1) / D.flow.plan.length) + '%' })));
    app.appendChild(questionCard(q, { autoplay: true, meta: h('span', null, 'Câu ' + (S.hist.length + 1)), tools: [
      h('button', { class: 'tool', disabled: !S.hist.length, onclick: back }, icon('undo'), 'Câu trước'),
      h('button', { class: 'tool', onclick: function () { advance(); } }, icon('skip'), 'Bỏ qua')
    ] }));
    var cur = step.repeat ? undefined : S.answers[q.id];
    app.appendChild(patientZone(q, answerWidget(q, cur, function (v) {
      if (q.t === 'body' && step.repeat && Array.isArray(S.answers[q.id]) && Array.isArray(v)) {
        v = S.answers[q.id].concat(v.filter(function (r) { return S.answers[q.id].indexOf(r) < 0; }));
      }
      if (q.t === 'info') { if (S.order.indexOf(q.id) < 0) S.order.push(q.id); }
      else setAnswer(q.id, v);
      advance();
    })));
  }
  function advance() {
    S.hist.push(S.pos);
    S.pos = CayHoiThoai.nextIndex(D.flow, S.pos, S.answers, isCarried);
    renderFlow();
  }
  function back() { if (S.hist.length) { S.pos = S.hist.pop(); renderFlow(); } }
  function finish() { if (S) { S.endedAt = S.endedAt || Date.now(); } go('summary'); }

  // ================= TÌM CÂU NHANH =================
  var SUGGEST = ['sốt', 'đau bụng', 'ho', 'khó thở', 'tiêu chảy', 'nôn', 'mang thai', 'dị ứng thuốc', 'huyết áp', 'chuyển viện'];
  routes.search = function () {
    ensureSession('search');
    screen({ title: 'Tìm câu nhanh', sub: 'Tiếng ' + langName(lang()), back: 'home',
      right: S.order.length ? h('button', { class: 'btn soft', onclick: finish }, icon('file'), 'Phiếu') : null });
    var input = h('input', { type: 'search', placeholder: 'Gõ vài chữ: dau bung, ho dom…', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': 'Tìm câu' });
    var out = h('div', { class: 'stack-sm' });
    app.appendChild(h('div', { class: 'stack' }, h('div', { class: 'searchbox' }, icon('search'), input), out));
    function run() {
      out.innerHTML = '';
      var text = input.value.trim();
      if (!text) {
        out.appendChild(h('div', { class: 'label', style: 'margin:4px' }, 'Gợi ý'));
        out.appendChild(h('div', { class: 'row' }, SUGGEST.map(function (s) {
          return h('button', { class: 'btn soft', style: 'min-height:38px;padding:6px 14px', onclick: function () { input.value = s; run(); } }, s);
        })));
        if (S.order.length) out.appendChild(h('p', { class: 'small muted', style: 'margin:8px 4px' }, 'Đã ghi ' + S.order.length + ' câu vào phiếu của buổi này.'));
        return;
      }
      var r = TimKiem.fuzzySearch(IX, text, 3);
      if (!r.length) out.appendChild(h('div', { class: 'card muted' }, 'Không tìm thấy câu phù hợp. Thử gõ từ khác, ví dụ "đau" thay cho "nhức".'));
      r.forEach(function (x, i) {
        out.appendChild(h('button', { class: 'result' + (i === 0 ? ' best' : ''), onclick: function () { pick(x.q); } },
          h('span', { class: 'grow' }, h('div', { class: 'qmeta' }, h('span', { class: 'chip code' }, x.q.id), D.groups[x.q.id[0]]), h('div', { class: 'vi' }, x.q.vi)),
          h('span', { class: 'play', 'aria-hidden': 'true' }, icon('play'))));
      });
    }
    function pick(q) {
      markShown();
      out.innerHTML = '';
      out.appendChild(h('button', { class: 'btn ghost', style: 'justify-self:start', onclick: function () { run(); input.focus(); } }, icon('left'), 'Kết quả tìm'));
      out.appendChild(questionCard(q, { autoplay: true, tools: [h('button', { class: 'tool', onclick: function () { input.value = ''; run(); input.focus(); } }, icon('search'), 'Tìm câu khác')] }));
      if (q.t === 'seg') return;
      out.appendChild(patientZone(q, answerWidget(q, S.answers[q.id], function (v) {
        if (q.t === 'info') { if (S.order.indexOf(q.id) < 0) S.order.push(q.id); }
        else setAnswer(q.id, v);
        toast(q.t === 'info' ? 'Đã phát câu thông báo' : 'Đã ghi câu trả lời vào phiếu');
        input.value = ''; run(); input.focus();
      })));
    }
    input.addEventListener('input', run);
    run();
    setTimeout(function () { input.focus(); }, 50);
  };

  // ================= BẢN ĐỒ CƠ THỂ (màn hình riêng) =================
  routes.body = function () {
    ensureSession('body');
    screen({ title: 'Bản đồ cơ thể', back: 'home', tab: 'home' });
    var q = Q.C02;
    app.appendChild(questionCard(q, { autoplay: true }));
    app.appendChild(patientZone(q, bodyMap(Array.isArray(S.answers.C02) ? S.answers.C02.slice() : [], function (v) {
      markShown(); setAnswer('C02', v); toast('Đã ghi vị trí đau vào phiếu'); keepToast = true; go('home');
    })));
  };

  // ================= DẶN DÒ DÙNG THUỐC (ghép âm thanh) =================
  var MED = [
    { key: 'lan', label: 'Số lần mỗi ngày', opts: [['L02_1', '1 lần'], ['L02_2', '2 lần'], ['L02_3', '3 lần']] },
    { key: 'vien', label: 'Mỗi lần uống', opts: [['L03_n', 'Nửa viên'], ['L03_1', '1 viên'], ['L03_2', '2 viên']] },
    { key: 'an', label: 'Trước hay sau ăn', opts: [['', 'Không nói'], ['L04_truoc', 'Trước ăn'], ['L04_sau', 'Sau ăn']] },
    { key: 'buoi', label: 'Buổi', opts: [['', 'Không nói'], ['L05_sang', 'Sáng'], ['L05_toi', 'Tối']] },
    { key: 'ngay', label: 'Số ngày uống', opts: [['L06_3', '3 ngày'], ['L06_5', '5 ngày'], ['L06_7', '7 ngày']] }
  ];
  routes.med = function () {
    ensureSession('med');
    screen({ title: 'Dặn dò dùng thuốc', sub: 'Tiếng ' + langName(lang()), back: 'home' });
    var sel = ls('donThuoc', { lan: 'L02_2', vien: 'L03_1', an: 'L04_sau', buoi: '', ngay: 'L06_5', dan: ['L07'] });
    var sentence = h('div', { class: 'vi' }), banner = missingBanner();
    function ids() { return ['L01'].concat(MED.map(function (g) { return sel[g.key]; }).filter(Boolean)); }
    function comboId() { return 'LC_' + MED.map(function (g) { return (sel[g.key] || 'x').replace(/^L0\d_/, ''); }).join('_'); }
    function text() {
      var parts = ids().map(function (id) { return Q[id].vi.replace(/…/g, '').trim(); });
      return parts[0] + ' ' + parts.slice(1).join(', ') + '.';
    }
    var playBtn = h('button', { class: 'btn primary', onclick: playAll }, icon('play'), 'Phát');
    function playAll() {
      markShown();
      var l = lang(), combo = comboId();
      playBtn.disabled = true;
      var first = AmThanh.has(combo, l) ? AmThanh.play(combo, l).then(function () { return []; }) : AmThanh.playSequence(ids(), l);
      first.then(function (missed) {
        return AmThanh.playSequence(sel.dan, l).then(function (m2) { return missed.concat(m2); });
      }).then(function (missed) {
        playBtn.disabled = false;
        banner.hidden = !missed.length;
        banner.lastChild.textContent = 'Chưa có giọng cho: ' + missed.join(', ');
      });
      var given = S.answers.MED || [];
      setAnswer('MED', given.concat([text() + (sel.dan.length ? ' ' + sel.dan.map(function (id) { return Q[id].vi; }).join(' ') : '')]));
    }
    var recBtn = h('button', { class: 'btn soft', title: 'Thu nguyên câu cho tổ hợp này' }, icon('mic'), 'Thu câu');
    var rec = null;
    recBtn.addEventListener('click', function () {
      if (!AmThanh.Recorder.supported()) { toast('Máy này không hỗ trợ thu âm', 'alert'); return; }
      if (!rec) {
        rec = new AmThanh.Recorder();
        rec.start(ls('bitrate', 24)).then(function () { recBtn.innerHTML = ''; add(recBtn, [icon('stop'), 'Dừng thu']); recBtn.classList.add('recording'); })
          .catch(function () { rec = null; toast('Không mở được micro', 'alert'); });
      } else {
        rec.stop().then(function (r) {
          return AmThanh.Store.put(lang() + '/' + comboId(), { blob: r.blob, size: r.blob.size, seconds: r.seconds, kbps: ls('bitrate', 24), at: Date.now(), text: text() });
        }).then(function () {
          rec = null; recBtn.innerHTML = ''; add(recBtn, [icon('mic'), 'Thu câu']); recBtn.classList.remove('recording');
          toast('Đã lưu câu nguyên ' + comboId()); return AmThanh.refreshKeys();
        });
      }
    });
    app.appendChild(h('section', { class: 'card stack-sm preview' }, h('span', { class: 'label' }, 'Câu dặn sẽ phát'), sentence, banner,
      h('div', { class: 'btns' }, playBtn, recBtn)));
    var body = h('div', { class: 'stack', style: 'margin-top:12px' });
    app.appendChild(body);
    function render() {
      lsSet('donThuoc', sel);
      body.innerHTML = '';
      body.appendChild(h('section', { class: 'card stack' }, MED.map(function (g) {
        return h('div', { class: 'setting' }, h('span', { class: 'label' }, g.label), seg(g.opts, sel[g.key], function (v) { sel[g.key] = v; render(); }));
      })));
      body.appendChild(h('div', { class: 'label section-title', style: 'margin:8px 4px 0' }, 'Lời dặn thêm, phát sau câu dặn'));
      body.appendChild(h('div', { class: 'list' }, ['L07', 'L08', 'L09', 'L10', 'L11', 'L12'].map(function (id) {
        var on = sel.dan.indexOf(id) >= 0;
        return h('button', { class: 'list-item', role: 'switch', 'aria-checked': String(on), onclick: function () {
          if (on) sel.dan = sel.dan.filter(function (x) { return x !== id; }); else sel.dan.push(id); render();
        } }, h('span', { class: 'grow' }, Q[id].vi), h('span', { class: 'switch' + (on ? ' on' : '') }));
      })));
      body.appendChild(h('p', { class: 'small muted', style: 'margin:0 4px' }, 'Nếu câu ghép nghe không tự nhiên, bấm "Thu câu" để thu nguyên câu cho tổ hợp này. Lần sau ứng dụng phát câu nguyên thay cho các đoạn ghép.'));
      sentence.textContent = text();
    }
    render();
  };

  // ================= HỒ SƠ BỆNH NHÂN =================
  // Không lưu tên. Mỗi người có một mã (ví dụ K7-0012) ghi vào sổ khám để lần sau tìm lại.
  var SEX = { nam: 'Nam', nu: 'Nữ' };
  function patientLine(p) {
    var a = HoSo.age(p.birthYear);
    return [a !== null ? a + ' tuổi' : null, SEX[p.sex] || null, p.village || null, p.lang ? langName(p.lang) : null].filter(Boolean).join(' · ');
  }
  // Cảnh báo cần biết trước khi khám: dị ứng thuốc, bệnh nền, đang mang thai, thuốc đang dùng.
  function alertsOf(p) {
    var out = [];
    (D.patientFacts.alerts || []).forEach(function (id) {
      var f = (p.facts || {})[id];
      if (!f || f.v !== 'yes') return;
      if (id === 'G01') {
        var preg = HoSo.pregnancy(p);
        if (preg) out.push({ id: id, text: 'Đang mang thai' + (preg.months ? ', khoảng ' + preg.months + ' tháng' : ''), at: f.at });
        return;
      }
      out.push({ id: id, text: Q[id].l, at: f.at });
    });
    return out;
  }
  function patientRow(p, onPick) {
    var alerts = alertsOf(p);
    return h('button', { class: 'list-item', onclick: function () { onPick(p); } },
      h('span', { class: 'tile c1' }, icon('user')),
      h('span', { class: 'grow' },
        h('div', { class: 'row', style: 'gap:6px' }, h('span', { class: 't code-t' }, p.id), alerts.length ? h('span', { class: 'chip warn' }, icon('alert'), alerts.length) : null),
        h('div', { class: 's' }, patientLine(p) || 'Chưa có thông tin'),
        h('div', { class: 's' }, p.lastVisitAt ? 'Khám gần nhất ' + fmtTime(p.lastVisitAt) + ' · ' + p.visitCount + ' lần' : 'Chưa có lần khám nào')),
      icon('right'));
  }
  // Ô tìm hồ sơ theo mã, bản/xã, năm sinh, tuổi, giới.
  function patientSearch(onPick) {
    var input = h('input', { type: 'search', id: 'tim-bn', placeholder: 'Tìm theo mã, bản, năm sinh, tuổi…', autocomplete: 'off', 'aria-label': 'Tìm hồ sơ bệnh nhân' });
    var list = h('div', { class: 'list' });
    var hint = h('p', { class: 'small muted', style: 'margin:0 4px' });
    var all = [];
    function hay(p) {
      var a = HoSo.age(p.birthYear);
      return TimKiem.normalize([p.id, p.id.replace('-', ''), p.village, p.birthYear, a !== null ? a + ' tuoi' : '', SEX[p.sex], p.note, langName(p.lang)].join(' '));
    }
    function draw() {
      var q = TimKiem.normalize(input.value).split(' ').filter(Boolean);
      var found = all.filter(function (p) { var t = hay(p); return q.every(function (w) { return t.indexOf(w) >= 0; }); });
      list.innerHTML = '';
      found.slice(0, 30).forEach(function (p) { list.appendChild(patientRow(p, onPick)); });
      list.hidden = !found.length;
      hint.textContent = !all.length ? 'Chưa có hồ sơ nào trên máy này.' : !found.length ? 'Không có hồ sơ khớp. Kiểm tra lại mã trong sổ khám của người bệnh.' :
        found.length > 30 ? 'Hiện 30/' + found.length + ' hồ sơ. Gõ thêm để lọc.' : (q.length ? found.length + ' hồ sơ khớp' : 'Khám gần đây nhất ở trên cùng');
    }
    input.addEventListener('input', draw);
    HoSo.allPatients().then(function (ps) { all = ps; draw(); });
    return h('div', { class: 'stack-sm' }, h('div', { class: 'searchbox' }, icon('search'), input), hint, list);
  }

  routes.patients = function (arg) {
    var pick = !!(arg && arg.pick && S);
    screen({ title: pick ? 'Chọn hồ sơ' : 'Hồ sơ bệnh nhân', sub: pick ? 'Lưu phiếu vào hồ sơ của ai?' : 'Không lưu tên người bệnh',
      back: pick ? 'summary' : 'home', tab: pick ? 'summary' : 'home' });
    var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
    wrap.appendChild(h('button', { class: 'btn primary lg block', onclick: function () { go('newpatient', pick ? { attach: true } : {}); } }, icon('plus'), 'Bệnh nhân mới'));
    wrap.appendChild(patientSearch(function (p) {
      if (pick) { S.patientId = p.id; S.saved = false; S.autosave = true; go('summary'); }
      else go('patient', p.id);
    }));
    if (pick) return;
    // Sao lưu / khôi phục: dữ liệu chỉ nằm trên máy, mất máy là mất hồ sơ.
    var file = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', id: 'khoi-phuc', 'aria-label': 'Chọn tệp sao lưu' });
    file.addEventListener('change', function () {
      var f = file.files[0]; if (!f) return;
      f.text().then(function (t) { return HoSo.importAll(JSON.parse(t)); })
        .then(function (r) { toast('Đã khôi phục ' + r.patients + ' hồ sơ, ' + r.visits + ' lượt khám'); keepToast = true; routes.patients(); })
        .catch(function (e) { toast(e instanceof SyntaxError ? 'Tệp bị hỏng hoặc không đúng định dạng' : e.message, 'alert'); });
    });
    wrap.appendChild(h('section', { class: 'card stack-sm' }, h('h2', null, 'Sao lưu'),
      h('p', { class: 'small muted', style: 'margin:0' }, 'Hồ sơ chỉ nằm trên máy này. Hãy sao lưu ra tệp hằng tuần và cất ở nơi an toàn (máy tính của trạm). Tệp chứa thông tin sức khỏe: không gửi qua mạng xã hội.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn soft grow', onclick: function () {
          HoSo.exportAll().then(function (data) {
            download('ho-so-benh-nhan-' + new Date().toISOString().slice(0, 10) + '.json', new Blob([JSON.stringify(data)], { type: 'application/json' }));
            toast('Đã tạo tệp sao lưu: ' + data.patients.length + ' hồ sơ, ' + data.visits.length + ' lượt khám');
          });
        } }, icon('download'), 'Sao lưu ra tệp'),
        h('button', { class: 'btn grow', onclick: function () { file.click(); } }, icon('upload'), 'Khôi phục')), file));
  };

  routes.newpatient = function (arg) {
    arg = arg || {};
    var attach = !!(arg.attach && S);
    screen({ title: arg.edit ? 'Sửa thông tin' : 'Bệnh nhân mới', tab: attach ? 'summary' : 'flow',
      back: arg.edit ? function () { go('patient', arg.edit); } : attach ? function () { go('patients', { pick: true }); } : 'flow' });
    var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
    (arg.edit ? HoSo.getPatient(arg.edit) : Promise.resolve(null)).then(function (p) {
      var cur = p || {};
      var sex = cur.sex || '', plang = cur.lang || lang();
      var field = function (id, label, el, help) { return h('div', { class: 'f' }, h('label', { class: 'label', for: id }, label), el, help || null); };
      var birth = h('input', { class: 'field', id: 'bn-nam-sinh', inputmode: 'numeric', autocomplete: 'off', placeholder: 'Ví dụ: 1975 hoặc 50', value: cur.birthYear || '' });
      var birthHelp = h('span', { class: 'small muted' });
      var showBirth = function () {
        var y = HoSo.parseBirth(birth.value);
        birthHelp.textContent = !birth.value ? 'Không nhớ chính xác thì ghi tuổi ước chừng.' : y ? 'Sinh năm ' + y + ' · ' + HoSo.age(y) + ' tuổi' : 'Chưa đúng: ghi năm sinh (ví dụ 1975) hoặc tuổi (ví dụ 50).';
      };
      birth.addEventListener('input', showBirth); showBirth();
      var sexBox = h('div'), langBox = h('div');
      var drawSex = function () { sexBox.innerHTML = ''; sexBox.appendChild(seg([['nam', 'Nam'], ['nu', 'Nữ'], ['', 'Không rõ']], sex, function (v) { sex = v; drawSex(); })); };
      var drawLang = function () { langBox.innerHTML = ''; langBox.appendChild(seg(languages().map(function (l) { return [l.code, l.name]; }), plang, function (v) { plang = v; drawLang(); })); };
      drawSex(); drawLang();
      var village = h('input', { class: 'field', id: 'bn-ban', list: 'ds-ban', autocomplete: 'off', placeholder: 'Ví dụ: Bản Na Sang, xã Mường Phăng', value: cur.village || '' });
      var dl = h('datalist', { id: 'ds-ban' });
      HoSo.allPatients().then(function (ps) {
        var seen = {};
        ps.forEach(function (x) { if (x.village && !seen[x.village]) { seen[x.village] = 1; dl.appendChild(h('option', { value: x.village })); } });
      });
      var note = h('input', { class: 'field', id: 'bn-ghi-chu', autocomplete: 'off', placeholder: 'Ví dụ: thường đi cùng con gái', value: cur.note || '' });
      var submit = h('button', { class: 'btn primary lg block' }, icon(arg.edit ? 'save' : attach ? 'save' : 'chat'),
        arg.edit ? 'Lưu thay đổi' : attach ? 'Tạo hồ sơ và lưu phiếu' : 'Tạo hồ sơ và bắt đầu khám');
      submit.addEventListener('click', function () {
        var y = HoSo.parseBirth(birth.value);
        if (birth.value.trim() && !y) { toast('Năm sinh hoặc tuổi chưa đúng', 'alert'); birth.focus(); return; }
        var info = { birthYear: y, sex: sex, village: village.value.trim(), note: note.value.trim(), lang: plang };
        submit.disabled = true;
        if (p) {
          Object.keys(info).forEach(function (k) { p[k] = info[k]; });
          HoSo.savePatient(p).then(function () { toast('Đã lưu thông tin'); keepToast = true; go('patient', p.id); });
        } else {
          HoSo.createPatient(info).then(function (np) {
            if (attach) { S.patientId = np.id; S.saved = false; S.autosave = true; go('summary'); }
            else startVisit(np, true);
          }).catch(function (e) { submit.disabled = false; toast('Không tạo được hồ sơ: ' + e.message, 'alert'); });
        }
      });
      wrap.appendChild(h('div', { class: 'banner info' }, icon('user'), h('span', null, 'Không ghi tên người bệnh. Sau khi tạo, ghi mã bệnh nhân vào sổ khám để lần sau tìm lại.')));
      wrap.appendChild(h('section', { class: 'card form' },
        field('bn-nam-sinh', 'Năm sinh hoặc tuổi', birth, birthHelp),
        h('div', { class: 'f' }, h('span', { class: 'label' }, 'Giới'), sexBox),
        h('div', { class: 'f' }, h('span', { class: 'label' }, 'Ngôn ngữ'), langBox),
        field('bn-ban', 'Bản, xã', village), dl,
        field('bn-ghi-chu', 'Ghi chú để nhận ra (không ghi tên)', note)));
      wrap.appendChild(submit);
    });
  };

  var lastPatientId = null;
  routes.patient = function (id) {
    id = id || lastPatientId;
    if (!id) { go('patients'); return; }
    lastPatientId = id;
    screen({ title: 'Hồ sơ bệnh nhân', back: 'patients', tab: 'flow' });
    var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
    Promise.all([HoSo.getPatient(id), HoSo.visitsOf(id)]).then(function (r) {
      var p = r[0], vs = r[1];
      if (!p) { wrap.appendChild(h('div', { class: 'card muted' }, 'Không tìm thấy hồ sơ ' + id + '.')); return; }
      var chips = [HoSo.age(p.birthYear) !== null ? HoSo.age(p.birthYear) + ' tuổi' : null, SEX[p.sex], p.village, p.lang ? 'Tiếng ' + langName(p.lang) : null].filter(Boolean);
      wrap.appendChild(h('section', { class: 'card stack-sm' },
        h('div', { class: 'row' }, h('span', { class: 'label grow' }, 'Mã bệnh nhân'),
          h('button', { class: 'btn ghost', style: 'min-height:32px;padding:4px 8px', onclick: function () { go('newpatient', { edit: p.id }); } }, icon('edit'), 'Sửa')),
        h('div', { class: 'bigcode' }, p.id),
        chips.length ? h('div', { class: 'row', style: 'gap:6px' }, chips.map(function (c) { return h('span', { class: 'chip' }, c); })) : null,
        p.note ? h('div', { class: 'small muted' }, p.note) : null));
      alertsOf(p).forEach(function (a) {
        wrap.appendChild(h('div', { class: 'banner danger' }, icon('alert'), h('span', null, h('b', null, a.text), ' · ghi nhận ' + new Date(a.at).toLocaleDateString('vi-VN'))));
      });
      // Khám lần mới: các câu đã biết còn trong thời hạn sẽ không hỏi lại.
      var carry = HoSo.carryOver(p, D.patientFacts.days), useCarry = true;
      var sw = h('span', { class: 'switch on', role: 'switch', 'aria-checked': 'true' });
      var known = carry.list.map(function (x) { return Q[x.id].l + ': ' + CayHoiThoai.answerText(Q[x.id], x.v, D); });
      var startCard = h('section', { class: 'card stack-sm' }, h('h2', null, vs.length ? 'Khám lần ' + (vs.length + 1) : 'Khám lần đầu'));
      if (carry.list.length) {
        startCard.appendChild(h('button', { class: 'list-item', style: 'padding:8px 0;min-height:0', onclick: function () {
          useCarry = !useCarry; sw.classList.toggle('on', useCarry); sw.setAttribute('aria-checked', String(useCarry));
        } }, h('span', { class: 'grow' }, h('div', { class: 't' }, 'Không hỏi lại câu đã biết'), h('div', { class: 's' }, known.join(' · '))), sw));
      }
      startCard.appendChild(h('button', { class: 'btn primary lg block', onclick: function () { startVisit(p, useCarry); } }, icon('chat'), 'Bắt đầu khám'));
      wrap.appendChild(startCard);
      wrap.appendChild(h('div', { class: 'label section-title' }, vs.length ? 'Lịch sử khám · ' + vs.length + ' lần' : 'Chưa có lần khám nào'));
      vs.forEach(function (v) { wrap.appendChild(visitCard(v, false)); });
      wrap.appendChild(h('button', { class: 'btn ghost', style: 'justify-self:center;color:var(--no)', onclick: function () {
        ask('Xóa hồ sơ ' + p.id + ' và ' + vs.length + ' lần khám? Không khôi phục lại được, trừ khi có tệp sao lưu.', null, 'Xóa hồ sơ').then(function (ok) {
          if (ok) HoSo.deletePatient(p.id).then(function () { toast('Đã xóa hồ sơ ' + p.id); keepToast = true; lastPatientId = null; go('patients'); });
        });
      } }, icon('trash'), 'Xóa hồ sơ này'));
    });
  };

  // Bắt đầu lượt khám cho một bệnh nhân: chọn đúng ngôn ngữ, mang sang câu đã biết.
  function startVisit(p, useCarry) {
    if (p.lang && languages().some(function (l) { return l.code === p.lang; })) lsSet('ngonNgu', p.lang);
    newSession('flow');
    S.patientId = p.id;
    if (useCarry) {
      HoSo.carryOver(p, D.patientFacts.days).list.forEach(function (x) {
        S.answers[x.id] = x.v; S.carried[x.id] = true; S.order.push(x.id);
      });
    }
    go('flow');
  }

  // ================= PHIẾU TÓM TẮT =================
  function sessionStats(s) {
    var dur = s.firstQAt ? ((s.endedAt || Date.now()) - s.firstQAt) / 1000 : 0;
    var answered = Object.keys(s.answers).filter(function (k) { return k !== 'MED' && !(s.carried || {})[k] && CayHoiThoai.hasValue(s.answers[k]); }).length;
    var unknown = Object.keys(s.answers).filter(function (k) { return s.answers[k] === 'unknown'; }).length;
    return { dur: dur, answered: answered, unknown: unknown };
  }
  routes.summary = function () {
    screen({ title: 'Phiếu tóm tắt', back: 'home' });
    if (!S || !S.order.length) {
      app.appendChild(h('section', { class: 'card stack', style: 'text-align:center;padding:32px 20px' },
        h('div', { class: 'brandmark', style: 'margin:0 auto;width:56px;height:56px;border-radius:18px' }, icon('file')),
        h('h2', null, 'Chưa có buổi hỏi bệnh nào'),
        h('p', { class: 'muted', style: 'margin:0' }, 'Phiếu tự điền khi bệnh nhân trả lời các câu hỏi.'),
        h('button', { class: 'btn primary', onclick: function () { go('flow'); } }, icon('chat'), 'Bắt đầu hỏi bệnh')));
      return;
    }
    S.endedAt = S.endedAt || Date.now();
    var sum = CayHoiThoai.buildSummary(D, S), st = sessionStats(S);
    var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
    wrap.appendChild(h('section', { class: 'card stack' },
      h('div', { class: 'row' },
        S.patientId ? h('button', { class: 'chip code', onclick: function () { go('patient', S.patientId); } }, icon('user'), S.patientId) : null,
        h('span', { class: 'chip brand' }, 'Tiếng ' + langName(S.lang)), h('span', { class: 'small muted' }, fmtTime(S.startedAt))),
      h('div', { class: 'stats' },
        h('div', { class: 'stat' }, h('b', null, fmtClock(st.dur)), h('span', null, 'Thời gian hỏi')),
        h('div', { class: 'stat' }, h('b', null, st.answered), h('span', null, 'Câu trả lời')),
        h('div', { class: 'stat' }, h('b', null, st.unknown), h('span', null, 'Không rõ'))),
      sum.paragraph ? h('div', { class: 'callout' }, sum.paragraph) : null));
    // So với lần khám trước (chỉ khi phiếu gắn với hồ sơ bệnh nhân).
    var cmpBox = h('div'), cmpText = '';
    wrap.appendChild(cmpBox);
    if (S.patientId) {
      HoSo.visitsOf(S.patientId).then(function (vs) {
        var prev = vs.filter(function (v) { return v.id !== S.id && v.startedAt < S.startedAt; })[0];
        if (!prev) { cmpBox.appendChild(h('div', { class: 'banner info' }, icon('user'), h('span', null, 'Lần khám đầu tiên của bệnh nhân ' + S.patientId + '.'))); return; }
        // Chỉ so các câu hỏi lại trong lần này; câu lấy từ hồ sơ không phải quan sát mới.
        var asked = {};
        Object.keys(S.answers).forEach(function (k) { if (!isCarried(k)) asked[k] = S.answers[k]; });
        var c = CayHoiThoai.compareVisits(D, asked, prev.answers || {});
        var rows = [];
        var line = function (label, items, cls) { if (items.length) rows.push(h('div', null, h('span', null, label), h('span', { class: 'v ' + cls }, items.join(', ')))); };
        line('Mới xuất hiện', c.added, 'yes');
        line('Vẫn còn', c.still, '');
        line('Đã hết', c.gone, 'good');
        if (c.pain) rows.push(h('div', null, h('span', null, 'Mức đau'), h('span', { class: 'v ' + (c.pain.to > c.pain.from ? 'yes' : c.pain.to < c.pain.from ? 'good' : '') },
          c.pain.from + '/5 → ' + c.pain.to + '/5' + (c.pain.to > c.pain.from ? ' (tăng)' : c.pain.to < c.pain.from ? ' (giảm)' : ''))));
        if (!rows.length) rows.push(h('div', null, h('span', { class: 'muted' }, 'Không thấy thay đổi ở các câu đã hỏi cả hai lần.')));
        cmpBox.appendChild(h('section', { class: 'card' }, h('div', { class: 'row' }, h('h2', { class: 'grow' }, 'So với lần khám trước'), h('span', { class: 'small muted' }, fmtTime(prev.startedAt))),
          h('div', { class: 'kv' }, rows)));
        cmpText = '\n\nSO VỚI LẦN KHÁM TRƯỚC (' + fmtTime(prev.startedAt) + ')' +
          (c.added.length ? '\n- Mới xuất hiện: ' + c.added.join(', ') : '') + (c.still.length ? '\n- Vẫn còn: ' + c.still.join(', ') : '') +
          (c.gone.length ? '\n- Đã hết: ' + c.gone.join(', ') : '') + (c.pain ? '\n- Mức đau: ' + c.pain.from + '/5 → ' + c.pain.to + '/5' : '');
      });
    } else {
      cmpBox.appendChild(h('button', { class: 'resume', onclick: function () { go('patients', { pick: true }); } },
        icon('users'), h('span', { class: 'grow' }, 'Lưu phiếu này vào hồ sơ bệnh nhân'), icon('right')));
    }
    // Bảng câu trả lời theo nhóm: dấu hiệu đáng chú ý tô đỏ, câu bình thường và "không rõ" để mờ.
    // Câu lấy từ hồ sơ (lần khám trước) ghi chú "(hồ sơ)".
    var byGroup = {};
    S.order.forEach(function (id) {
      var q = Q[id]; if (!q || q.t === 'info' || q.t === 'seg') return;
      var v = S.answers[id]; if (!CayHoiThoai.hasValue(v)) return;
      var cls = CayHoiThoai.abnormal(q, v) ? 'yes' : v === 'unknown' ? 'unk' : q.t === 'yesno' ? 'no' : '';
      (byGroup[id[0]] = byGroup[id[0]] || []).push([q.l, CayHoiThoai.answerText(q, v, D), cls, isCarried(id)]);
    });
    Object.keys(D.groups).forEach(function (g) {
      if (!byGroup[g]) return;
      wrap.appendChild(h('section', { class: 'card' }, h('h2', { style: 'margin-bottom:4px' }, D.groups[g]),
        h('div', { class: 'kv' }, byGroup[g].map(function (r) {
          return h('div', null, h('span', null, r[0]), h('span', { class: 'v ' + r[2] }, r[1], r[3] ? h('small', { class: 'from' }, ' (hồ sơ)') : null));
        }))));
    });
    if (S.answers.MED) wrap.appendChild(h('section', { class: 'card' }, h('h2', { style: 'margin-bottom:4px' }, 'Đã dặn dùng thuốc'),
      h('div', { class: 'kv' }, S.answers.MED.map(function (t) { return h('div', null, h('span', null, t)); }))));
    var pair = h('input', { class: 'field', id: 'ma-cap', placeholder: 'Mã cặp, ví dụ C03', value: S.pair });
    var scen = h('input', { class: 'field', id: 'ma-kb', placeholder: 'Mã kịch bản, ví dụ KB04', value: S.scenario });
    wrap.appendChild(h('section', { class: 'card stack-sm' }, h('span', { class: 'label' }, 'Dùng cho thí nghiệm · không ghi tên'),
      h('div', { class: 'row' }, h('div', { class: 'grow' }, pair), h('div', { class: 'grow' }, scen))));
    var text = function () {
      return 'PHIẾU TÓM TẮT TRIỆU CHỨNG\n' + (S.patientId ? 'Mã bệnh nhân: ' + S.patientId + '\n' : '') + fmtTime(S.startedAt) + ' · tiếng ' + langName(S.lang) + '\n\n' + sum.paragraph + '\n' +
        sum.sections.map(function (s) { return '\n' + s.group.toUpperCase() + '\n' + s.items.map(function (t) { return '- ' + t; }).join('\n'); }).join('\n') +
        (S.answers.MED ? '\n\nĐÃ DẶN DÙNG THUỐC\n' + S.answers.MED.map(function (t) { return '- ' + t; }).join('\n') : '') + cmpText;
    };
    function save() {
      S.pair = pair.value.trim().toUpperCase(); S.scenario = scen.value.trim().toUpperCase();
      var visit = { id: S.id, patientId: S.patientId || null, mode: S.mode, lang: S.lang, startedAt: S.startedAt, firstQAt: S.firstQAt, endedAt: S.endedAt,
        durationSec: Math.round(st.dur), answered: st.answered, unknown: st.unknown, pair: S.pair, scenario: S.scenario,
        answers: S.answers, order: S.order, carried: Object.keys(S.carried || {}), paragraph: sum.paragraph, text: text() };
      var pid = S.patientId;
      return HoSo.saveVisit(visit, D.patientFacts.days).then(function () {
        if (S && S.id === visit.id) S.saved = true;
        toast(pid ? 'Đã lưu vào hồ sơ ' + pid : 'Đã lưu phiếu');
      }).catch(function (e) { toast('Không lưu được: ' + e.message, 'alert'); throw e; });
    }
    wrap.appendChild(h('div', { class: 'actions' },
      h('button', { class: 'btn primary', onclick: save }, icon('save'), 'Lưu phiếu'),
      h('button', { class: 'icon-btn', 'aria-label': 'Chép phiếu', title: 'Chép phiếu', onclick: function () {
        var t = text();
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('Đã chép phiếu'); }, function () { download('phieu.txt', t, 'text/plain;charset=utf-8'); });
        else download('phieu.txt', t, 'text/plain;charset=utf-8');
      } }, icon('copy')),
      h('button', { class: 'icon-btn', 'aria-label': 'Buổi mới', title: 'Buổi mới', onclick: function () {
        (S.saved ? Promise.resolve() : save()).then(function () { S = null; keepToast = true; go('home'); });
      } }, icon('plus'))));
    if (S.autosave) { S.autosave = false; save(); }
  };

  // ================= LỊCH SỬ PHIẾU (nhật ký sử dụng) =================
  routes.history = function () {
    screen({ title: 'Lịch sử phiếu', back: 'home', tab: 'home' });
    var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
    HoSo.allVisits().then(function (all) {
      var anon = all.filter(function (v) { return !v.patientId; }).length;
      wrap.appendChild(h('div', { class: 'row' },
        h('button', { class: 'btn primary grow', disabled: !all.length, onclick: function () {
          var rows = [['ngay_gio', 'ma_benh_nhan', 'ma_cap', 'ma_kich_ban', 'che_do', 'ngon_ngu', 'thoi_gian_giay', 'so_cau_tra_loi', 'so_cau_khong_ro', 'tom_tat']];
          all.slice().reverse().forEach(function (p) { rows.push([fmtTime(p.startedAt), p.patientId || '', p.pair, p.scenario, p.mode, p.lang, p.durationSec, p.answered, p.unknown, p.paragraph]); });
          download('nhat-ky-su-dung.csv', csv(rows));
        } }, icon('download'), 'Xuất CSV cho Excel'),
        h('button', { class: 'btn', disabled: !anon, onclick: function () {
          ask('Xóa ' + anon + ' phiếu không gắn hồ sơ? Phiếu trong hồ sơ bệnh nhân vẫn giữ.', null, 'Xóa').then(function (ok) {
            if (ok) HoSo.deleteAnonymousVisits().then(function () { routes.history(); });
          });
        } }, icon('trash'), 'Xóa phiếu lẻ')));
      if (!all.length) wrap.appendChild(h('div', { class: 'card muted', style: 'text-align:center;padding:28px' }, 'Chưa có phiếu nào được lưu.'));
      all.forEach(function (p) { wrap.appendChild(visitCard(p, true)); });
    });
  };
  function visitCard(p, showPatient) {
    return h('details', { class: 'card' },
      h('summary', null, h('span', { class: 'grow' }, h('div', { style: 'font-weight:600' }, fmtTime(p.startedAt)),
        h('div', { class: 'row', style: 'margin-top:4px' },
          showPatient && p.patientId ? h('span', { class: 'chip code' }, p.patientId) : null,
          h('span', { class: 'chip brand' }, langName(p.lang)), h('span', { class: 'chip' }, fmtClock(p.durationSec)),
          p.pair ? h('span', { class: 'chip' }, p.pair) : null, p.scenario ? h('span', { class: 'chip' }, p.scenario) : null),
        !showPatient && p.paragraph ? h('div', { class: 'small muted', style: 'margin-top:6px' }, p.paragraph) : null), icon('right')),
      h('pre', null, p.text));
  }

  // ================= THU ÂM =================
  routes.record = function () {
    var l = lang();
    screen({ title: 'Thu âm', sub: 'Tiếng ' + langName(l), back: 'home', tab: 'home' });
    var kbps = ls('bitrate', 24);
    var groupSel = h('select', { class: 'field', id: 'nhom-thu', 'aria-label': 'Nhóm câu' },
      h('option', { value: '' }, 'Tất cả nhóm câu'),
      Object.keys(D.groups).map(function (g) { return h('option', { value: g }, g + '. ' + D.groups[g]); }));
    groupSel.value = ls('nhomThu', '');
    var meterFill = h('div', { style: 'width:0%' }), totals = h('span', { class: 'small muted' });
    var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
    wrap.appendChild(h('section', { class: 'card stack-sm' },
      h('p', { class: 'small muted', style: 'margin:0' }, 'Thu ở phòng yên tĩnh, cầm máy cách miệng khoảng một gang tay. Bản thu dùng được ngay; bấm tải về để có tệp đặt tên theo mã câu, chép vào audio/' + l + '/ khi đóng gói.'),
      h('span', { class: 'label', style: 'margin-top:4px' }, 'Bit rate'),
      seg([[12, '12 kbps'], [24, '24 kbps'], [48, '48 kbps']], kbps, function (k) { lsSet('bitrate', k); routes.record(); }),
      groupSel, h('div', { class: 'meter', style: 'margin-top:4px' }, meterFill), totals,
      !AmThanh.Recorder.supported() ? h('div', { class: 'banner' }, icon('alert'), h('span', null, 'Trình duyệt này không cho thu âm.')) : null));
    wrap.insertBefore(h('button', { class: 'btn primary lg block', onclick: function () { go('session'); } }, icon('mic'), 'Bắt đầu phiên thu âm'), wrap.firstChild);
    wrap.appendChild(packCard());
    wrap.appendChild(h('div', { class: 'label section-title' }, 'Từng câu'));
    var list = h('div', { class: 'list' }); wrap.appendChild(list);
    wrap.appendChild(h('button', { class: 'btn block', onclick: exportAll }, icon('download'), 'Tải từng tệp tiếng ' + langName(l)));
    var activeRec = null;
    function ext(type) { return /ogg/.test(type) ? 'opus' : /mp4/.test(type) ? 'm4a' : 'webm'; }
    function draw() {
      lsSet('nhomThu', groupSel.value);
      AmThanh.Store.keys().then(function (keys) {
        var mine = keys.filter(function (k) { return k.indexOf(l + '/') === 0; });
        var extraIds = mine.map(function (k) { return k.slice(l.length + 1); }).filter(function (id) { return !Q[id]; });
        var items = D.questions.concat(extraIds.map(function (id) { return { id: id, vi: 'Câu dặn thuốc thu nguyên câu', t: 'seg' }; }))
          .filter(function (q) { return !groupSel.value || q.id[0] === groupSel.value; });
        return Promise.all(items.map(function (q) { return mine.indexOf(l + '/' + q.id) >= 0 ? AmThanh.Store.get(l + '/' + q.id) : null; })).then(function (recs) {
          list.innerHTML = '';
          var size = 0, n = 0;
          items.forEach(function (q, i) {
            var r = recs[i], has = !!r || AmThanh.has(q.id, l);
            if (r) { size += r.size; n++; }
            var info = r ? (r.size / 1024).toFixed(1) + ' KB · ' + r.seconds.toFixed(1) + ' giây · ' + r.kbps + ' kbps' : has ? 'Có tệp đóng gói' : 'Chưa thu';
            var recBtn = h('button', { class: 'icon-btn', 'aria-label': 'Thu câu ' + q.id }, icon('mic'));
            recBtn.addEventListener('click', function () { toggleRec(q, recBtn); });
            list.appendChild(h('div', { class: 'rec-row' },
              h('span', { class: 'dot' + (has ? '' : ' off') }),
              h('div', { class: 'txt' }, h('div', { class: 'row', style: 'gap:6px' }, h('span', { class: 'chip code' }, q.id), h('span', { class: 'info' }, info)), h('div', { class: 'vi' }, q.vi)),
              recBtn,
              h('button', { class: 'icon-btn', 'aria-label': 'Nghe câu ' + q.id, disabled: !has, onclick: function () { AmThanh.play(q.id, l).then(function (x) { if (!x.ok) toast('Chưa có âm thanh', 'alert'); }); } }, icon('play')),
              r ? h('button', { class: 'icon-btn', 'aria-label': 'Tải về câu ' + q.id, onclick: function () { download(q.id + '_' + l + '.' + ext(r.blob.type), r.blob); } }, icon('download')) : null,
              r ? h('button', { class: 'icon-btn', 'aria-label': 'Xóa bản thu ' + q.id, onclick: function () { ask('Xóa bản thu ' + q.id + '?', null, 'Xóa').then(function (ok) { if (ok) AmThanh.Store.del(l + '/' + q.id).then(AmThanh.refreshKeys).then(draw); }); } }, icon('trash')) : null));
          });
          var covered = items.filter(function (q, i) { return recs[i] || AmThanh.has(q.id, l); }).length;
          meterFill.style.width = (items.length ? Math.round(100 * covered / items.length) : 0) + '%';
          totals.textContent = 'Có giọng ' + covered + '/' + items.length + ' câu trong danh sách · bản thu trên máy ' + n + ' câu, ' + (size / 1024).toFixed(0) + ' KB';
        });
      });
    }
    function toggleRec(q, btn) {
      if (!AmThanh.Recorder.supported()) { toast('Máy này không hỗ trợ thu âm', 'alert'); return; }
      if (activeRec && activeRec.q !== q) { toast('Đang thu câu ' + activeRec.q.id + '. Hãy dừng trước', 'alert'); return; }
      if (!activeRec) {
        var rec = new AmThanh.Recorder();
        rec.start(ls('bitrate', 24)).then(function () { activeRec = { q: q, rec: rec }; btn.innerHTML = ''; btn.appendChild(icon('stop')); btn.classList.add('recording'); })
          .catch(function () { toast('Không mở được micro. Hãy cho phép quyền micro', 'alert'); });
      } else {
        activeRec.rec.stop().then(function (r) {
          return AmThanh.Store.put(l + '/' + q.id, { blob: r.blob, size: r.blob.size, seconds: r.seconds, kbps: ls('bitrate', 24), at: Date.now() });
        }).then(function () { activeRec = null; toast('Đã lưu bản thu ' + q.id); return AmThanh.refreshKeys(); }).then(draw);
      }
    }
    function exportAll() {
      AmThanh.Store.keys().then(function (keys) {
        var mine = keys.filter(function (k) { return k.indexOf(l + '/') === 0; });
        if (!mine.length) { toast('Chưa có bản thu', 'alert'); return; }
        mine.reduce(function (p, k) {
          return p.then(function () { return AmThanh.Store.get(k); }).then(function (r) {
            download(k.slice(l.length + 1) + '_' + l + '.' + ext(r.blob.type), r.blob);
            return new Promise(function (res) { setTimeout(res, 400); });
          });
        }, Promise.resolve());
      });
    }
    groupSel.addEventListener('change', draw);
    draw();
  };

  // ================= GÓI ÂM THANH: xuất / gửi / nhập =================
  function packCard() {
    var stat = h('p', { class: 'small', style: 'margin:0' }, '…');
    function count() {
      AmThanh.Store.keys().then(function (keys) {
        var by = {};
        keys.forEach(function (k) { var c = k.split('/')[0]; by[c] = (by[c] || 0) + 1; });
        stat.textContent = 'Trên máy này: ' + languages().map(function (x) { return 'tiếng ' + x.name + ' ' + (by[x.code] || 0) + ' bản thu'; }).join(', ') + '.';
      });
    }
    function build() {
      return AmThanh.exportPack().then(function (p) {
        if (!p.clips.length) { toast('Chưa có bản thu nào để xuất', 'alert'); return null; }
        var name = 'goi-am-thanh-' + new Date().toISOString().slice(0, 10) + '.json';
        return { pack: p, name: name, blob: new Blob([JSON.stringify(p)], { type: 'application/json' }) };
      });
    }
    var file = h('input', { type: 'file', accept: 'application/json,.json', class: 'sr-only', id: 'nhap-goi', 'aria-label': 'Chọn gói âm thanh' });
    file.addEventListener('change', function () {
      var f = file.files[0]; if (!f) return;
      toast('Đang nhập gói…', 'clock');
      f.text().then(function (t) { return AmThanh.importPack(JSON.parse(t)); })
        .then(function (r) {
          toast('Đã nhập ' + r.added + ' câu mới, cập nhật ' + r.updated + ' câu' + (r.kept ? ', giữ nguyên ' + r.kept + ' câu (bản trên máy mới hơn)' : '') + (r.bad ? ', bỏ qua ' + r.bad + ' mục hỏng' : ''));
          keepToast = true; go(currentRoute);
        })
        .catch(function (e) { toast(e instanceof SyntaxError ? 'Tệp bị hỏng hoặc không đúng định dạng' : e.message, 'alert'); })
        .then(function () { file.value = ''; });
    });
    var canShare = false;
    try { canShare = !!(navigator.canShare && navigator.canShare({ files: [new File(['{}'], 'a.json', { type: 'application/json' })] })); } catch (e) { canShare = false; }
    count();
    return h('section', { class: 'card stack-sm' }, h('h2', null, 'Gói âm thanh'),
      h('p', { class: 'small muted', style: 'margin:0' }, 'Gom mọi bản thu (cả hai thứ tiếng) vào một tệp. Chép tệp sang máy khác rồi bấm "Nhập gói" là máy đó có đủ giọng, không cần mạng. Tệp này cũng là bản sao lưu bản thu.'),
      stat,
      h('div', { class: 'row', style: 'flex-wrap:wrap' },
        h('button', { class: 'btn soft grow', onclick: function () {
          build().then(function (x) { if (!x) return; download(x.name, x.blob); toast('Đã xuất gói ' + x.pack.clips.length + ' bản thu · ' + (x.blob.size / 1048576).toFixed(1) + ' MB'); });
        } }, icon('download'), 'Xuất gói'),
        canShare ? h('button', { class: 'btn soft grow', onclick: function () {
          build().then(function (x) {
            if (!x) return;
            return navigator.share({ files: [new File([x.blob], x.name, { type: 'application/json' })], title: 'Gói âm thanh phiên dịch khám bệnh' });
          }).catch(function (e) { if (e && e.name !== 'AbortError') toast('Không gửi được: ' + e.message, 'alert'); });
        } }, icon('upload'), 'Gửi gói') : null,
        h('button', { class: 'btn grow', onclick: function () { file.click(); } }, icon('plus'), 'Nhập gói')), file);
  }

  // ================= PHIÊN THU ÂM: thu lần lượt từng câu =================
  routes.session = function () {
    var l = lang();
    var queue = [], i = 0, done = 0, rec = null, recT0 = 0, busy = false;
    function groupName(q) { return D.groups[q.id[0]] || ''; }
    function stopMic() { if (rec) { var r = rec; rec = null; clearInterval(ticker); r.stop().catch(function () {}); } }

    function setup() {
      screen({ title: 'Phiên thu âm', sub: 'Tiếng ' + langName(l), back: 'record', tab: 'home' });
      var group = ls('nhomThu', ''), only = ls('chiCauThieu', true), replay = ls('ngheLai', true);
      var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
      var groupSel = h('select', { class: 'field', id: 'nhom-phien', 'aria-label': 'Nhóm câu' },
        h('option', { value: '' }, 'Tất cả nhóm câu'),
        Object.keys(D.groups).map(function (g) { return h('option', { value: g }, g + '. ' + D.groups[g]); }));
      groupSel.value = group;
      var countEl = h('p', { class: 'small', style: 'margin:0' });
      var startBtn = h('button', { class: 'btn primary lg block' }, icon('mic'), 'Bắt đầu');
      function pick() {
        return D.questions.filter(function (q) { return (!group || q.id[0] === group) && (!only || !AmThanh.has(q.id, l)); });
      }
      function refresh() {
        var n = pick().length;
        countEl.textContent = n ? 'Phiên này có ' + n + ' câu.' : (only ? 'Các câu trong nhóm này đều đã có giọng. Tắt "Chỉ câu chưa có giọng" để thu lại.' : 'Không có câu nào.');
        startBtn.disabled = !n;
      }
      function toggle(label, val, onChange) {
        var sw = h('span', { class: 'switch' + (val ? ' on' : '') });
        var b = h('button', { class: 'list-item', role: 'switch', 'aria-checked': String(val), onclick: function () {
          val = !val; sw.classList.toggle('on', val); b.setAttribute('aria-checked', String(val)); onChange(val); refresh();
        } }, h('span', { class: 'grow' }, label), sw);
        return b;
      }
      groupSel.addEventListener('change', function () { group = groupSel.value; lsSet('nhomThu', group); refresh(); });
      startBtn.addEventListener('click', function () { queue = pick(); i = 0; done = 0; show(); });
      wrap.appendChild(h('section', { class: 'card stack-sm' },
        h('p', { class: 'small muted', style: 'margin:0' }, 'Ứng dụng hiện lần lượt từng câu tiếng Việt bằng chữ to. Người bản ngữ đọc câu đó bằng tiếng dân tộc. Nên để cùng một người thu cả bộ, ở phòng yên tĩnh, cầm máy cách miệng một gang tay.'),
        h('span', { class: 'label', style: 'margin-top:4px' }, 'Thứ tiếng'),
        seg(languages().map(function (x) { return [x.code, x.name]; }), l, function (c) { lsSet('ngonNgu', c); routes.session(); }),
        h('span', { class: 'label', style: 'margin-top:4px' }, 'Nhóm câu'), groupSel,
        h('span', { class: 'small muted' }, 'Bit rate: ' + ls('bitrate', 24) + ' kbps (đổi ở màn hình Thu âm)')));
      wrap.appendChild(h('div', { class: 'list' },
        toggle('Chỉ câu chưa có giọng', only, function (v) { only = v; lsSet('chiCauThieu', v); }),
        toggle('Nghe lại ngay sau khi thu', replay, function (v) { replay = v; lsSet('ngheLai', v); })));
      wrap.appendChild(countEl);
      wrap.appendChild(startBtn);
      AmThanh.refreshKeys().then(refresh);
    }

    function show() {
      if (i >= queue.length) { finish(); return; }
      var q = queue[i];
      screen({ title: 'Phiên thu âm', sub: 'Câu ' + (i + 1) + '/' + queue.length + ' · tiếng ' + langName(l),
        back: function () { setup(); }, tab: 'home' });
      onLeave = stopMic; busy = false;
      var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
      var meterFill = h('div', { style: 'width:' + Math.round(100 * i / queue.length) + '%' });
      var status = h('div', { class: 'small muted', style: 'text-align:center' }, '…');
      var recLabel = h('div', { class: 'small', style: 'text-align:center;font-weight:600' }, 'Bấm để thu');
      var recBtn = h('button', { class: 'recbig', 'aria-label': 'Thu câu ' + q.id }, icon('mic'));
      var playBtn = h('button', { class: 'btn grow', disabled: true }, icon('play'), 'Nghe');
      var nextBtn = h('button', { class: 'btn primary grow' }, i + 1 < queue.length ? 'Bỏ qua' : 'Kết thúc', icon('right'));
      var prevBtn = h('button', { class: 'btn', 'aria-label': 'Câu trước', disabled: i === 0 }, icon('left'));
      function info() {
        var key = l + '/' + q.id;
        return (AmThanh.hasRec(q.id, l) ? AmThanh.Store.get(key) : Promise.resolve(null)).then(function (r) {
          var has = !!r || AmThanh.has(q.id, l);
          status.textContent = r ? 'Đã có bản thu: ' + r.seconds.toFixed(1) + ' giây · ' + (r.size / 1024).toFixed(1) + ' KB. Thu lại sẽ thay bản cũ.' : has ? 'Đã có tệp đóng gói. Thu ở đây sẽ được ưu tiên phát.' : 'Chưa có giọng cho câu này.';
          playBtn.disabled = !has;
          if (has) { nextBtn.innerHTML = ''; add(nextBtn, [i + 1 < queue.length ? 'Câu tiếp' : 'Kết thúc', icon('right')]); }
          return has;
        });
      }
      function listen() {
        playBtn.classList.add('playing');
        return AmThanh.play(q.id, l).then(function (r) { playBtn.classList.remove('playing'); if (!r.ok) toast('Không phát được bản thu', 'alert'); });
      }
      recBtn.addEventListener('click', function () {
        if (busy) return;
        if (!AmThanh.Recorder.supported()) { toast('Máy này không hỗ trợ thu âm', 'alert'); return; }
        if (!rec) {
          busy = true; AmThanh.stop();
          var r = new AmThanh.Recorder();
          r.start(ls('bitrate', 24)).then(function () {
            rec = r; recT0 = Date.now(); busy = false;
            recBtn.classList.add('recording'); recBtn.innerHTML = ''; recBtn.appendChild(icon('stop')); recBtn.setAttribute('aria-label', 'Dừng thu');
            var tick = function () { recLabel.textContent = 'Đang thu ' + fmtClock((Date.now() - recT0) / 1000) + ' · bấm để dừng'; };
            tick(); clearInterval(ticker); ticker = setInterval(tick, 250);
          }).catch(function () { busy = false; toast('Không mở được micro. Hãy cho phép quyền micro', 'alert'); });
        } else {
          var cur = rec; rec = null; busy = true; clearInterval(ticker);
          recBtn.classList.remove('recording'); recBtn.innerHTML = ''; recBtn.appendChild(icon('mic')); recBtn.setAttribute('aria-label', 'Thu câu ' + q.id);
          recLabel.textContent = 'Đang lưu…';
          cur.stop().then(function (res) {
            if (res.seconds < 0.6 || !res.blob.size) { recLabel.textContent = 'Bấm để thu'; toast('Bản thu quá ngắn, hãy thu lại', 'alert'); return; }
            return AmThanh.Store.put(l + '/' + q.id, { blob: res.blob, size: res.blob.size, seconds: res.seconds, kbps: ls('bitrate', 24), at: Date.now(), text: q.vi })
              .then(AmThanh.refreshKeys).then(function () {
                done++; recLabel.textContent = 'Đã lưu. Bấm để thu lại';
                return info();
              }).then(function () { busy = false; if (ls('ngheLai', true)) listen(); });
          }).catch(function () { toast('Không lưu được bản thu', 'alert'); }).then(function () { busy = false; });
        }
      });
      playBtn.addEventListener('click', listen);
      nextBtn.addEventListener('click', function () { stopMic(); i++; show(); });
      prevBtn.addEventListener('click', function () { stopMic(); i--; show(); });
      wrap.appendChild(h('div', { class: 'meter' }, meterFill));
      wrap.appendChild(h('section', { class: 'qcard', style: 'text-align:center' },
        h('div', { class: 'row', style: 'justify-content:center;gap:6px' }, h('span', { class: 'chip code' }, q.id), h('span', { class: 'small muted' }, groupName(q))),
        h('p', { class: 'say-text' }, q.vi),
        h('p', { class: 'small muted', style: 'margin:0' }, 'Đọc câu trên bằng tiếng ' + langName(l)),
        recBtn, recLabel, status));
      wrap.appendChild(h('div', { class: 'row' }, prevBtn, playBtn, nextBtn));
      AmThanh.refreshKeys().then(info);
    }

    function finish() {
      screen({ title: 'Phiên thu âm', sub: 'Tiếng ' + langName(l), back: 'record', tab: 'home' });
      var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
      var cover = h('p', { class: 'small', style: 'margin:0' }, '…');
      AmThanh.refreshKeys().then(function () {
        var n = D.questions.filter(function (q) { return AmThanh.has(q.id, l); }).length;
        cover.textContent = 'Tiếng ' + langName(l) + ' đã có giọng ' + n + '/' + D.questions.length + ' câu.';
      });
      wrap.appendChild(h('section', { class: 'card stack-sm', style: 'text-align:center' },
        h('span', { class: 'tile c4', style: 'margin:0 auto' }, icon('check')),
        h('h2', null, 'Xong phiên: đã thu ' + done + ' câu'), cover,
        h('p', { class: 'small muted', style: 'margin:0' }, 'Nên xuất gói âm thanh ngay để sao lưu và chép sang các máy khác.')));
      wrap.appendChild(packCard());
      wrap.appendChild(h('div', { class: 'row' },
        h('button', { class: 'btn grow', onclick: function () { setup(); } }, icon('mic'), 'Phiên mới'),
        h('button', { class: 'btn grow', onclick: function () { go('record'); } }, 'Danh sách câu')));
    }

    setup();
  };

  // ================= ĐO ĐẠC (các phép đo kỹ thuật phụ) =================
  routes.measure = function () {
    screen({ title: 'Đo đạc', sub: 'Các phép đo kỹ thuật phụ', back: 'home', tab: 'home' });
    var wrap = h('div', { class: 'stack' }); app.appendChild(wrap);
    var head = function (n, t, s) { return [h('div', { class: 'row' }, h('span', { class: 'chip code' }, n), h('h2', { class: 'grow' }, t)), s ? h('p', { class: 'small muted', style: 'margin:0' }, s) : null]; };

    // 1. Tìm kiếm mờ so với tìm chính xác
    var ta = h('textarea', { class: 'field', id: 'truy-van', rows: 8, placeholder: 'Mỗi dòng: truy vấn | MÃ CÂU ĐÚNG' });
    var out = h('div', { class: 'scroll-x stack-sm' });
    fetch('data/truy-van-thu.txt').then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { if (!ta.value) ta.value = ls('truyVan', t); }).catch(function () { ta.value = ls('truyVan', ''); });
    var lastRows = null;
    function runEval() {
      lsSet('truyVan', ta.value);
      var cases = TimKiem.parseCases(ta.value);
      out.innerHTML = '';
      if (!cases.length) { out.textContent = 'Chưa có truy vấn.'; return; }
      var ex = TimKiem.evaluate(IX, cases, 'exact'), fz = TimKiem.evaluate(IX, cases, 'fuzzy');
      var pct = function (x) { return (100 * x).toFixed(1) + '%'; };
      out.appendChild(h('table', null,
        h('tr', null, h('th', null, cases.length + ' truy vấn'), h('th', { class: 'num' }, 'Đúng ở vị trí 1'), h('th', { class: 'num' }, 'Trong 3 câu đầu')),
        h('tr', null, h('td', null, 'Tìm chính xác (bước 1)'), h('td', { class: 'num' }, pct(ex.top1Rate)), h('td', { class: 'num' }, pct(ex.top3Rate))),
        h('tr', { class: 'hl' }, h('td', null, 'Tìm mờ (đủ 4 bước)'), h('td', { class: 'num' }, pct(fz.top1Rate)), h('td', { class: 'num' }, pct(fz.top3Rate)))));
      var fails = fz.rows.filter(function (r) { return r.pos !== 0; });
      if (fails.length) {
        out.appendChild(h('p', { class: 'small', style: 'margin:8px 0 0' }, 'Tìm mờ chưa đưa câu đúng lên đầu (' + fails.length + '):'));
        out.appendChild(h('table', null, h('tr', null, h('th', null, 'Truy vấn'), h('th', null, 'Cần'), h('th', null, 'Kết quả')),
          fails.map(function (r) { return h('tr', null, h('td', null, r.query), h('td', null, r.expect), h('td', null, r.got.join(', ') || '—')); })));
      }
      lastRows = [['truy_van', 'can', 'chinh_xac_top3', 'chinh_xac_vi_tri', 'mo_top3', 'mo_vi_tri']];
      cases.forEach(function (c, i) { lastRows.push([c.query, c.expect, ex.rows[i].got.join(' '), ex.rows[i].pos + 1, fz.rows[i].got.join(' '), fz.rows[i].pos + 1]); });
    }
    wrap.appendChild(h('section', { class: 'card stack-sm' }, head('1', 'Tìm kiếm mờ và tìm chính xác', 'Dán 100 truy vấn do 3–4 người gõ tự nhiên. Trong CSV, vị trí 0 nghĩa là không có trong 3 câu đầu.'),
      ta, h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: runEval }, icon('play'), 'Chạy so sánh'),
        h('button', { class: 'btn', onclick: function () { if (!lastRows) runEval(); if (lastRows) download('ket-qua-tim-kiem.csv', csv(lastRows)); } }, icon('download'), 'CSV')), out));

    // 2. Hiệu năng
    var perf = h('div', { class: 'scroll-x' });
    function drawPerf() {
      var ms = ls('doTre', []).map(function (x) { return x.ms; });
      var avg = ms.length ? ms.reduce(function (a, b) { return a + b; }, 0) / ms.length : 0;
      var opens = ls('moApp', []);
      perf.innerHTML = '';
      perf.appendChild(h('table', null,
        h('tr', null, h('td', null, 'Mở ứng dụng, lần này'), h('td', { class: 'num' }, Math.round(window.__openMs || 0) + ' ms')),
        h('tr', null, h('td', null, 'Mở ứng dụng, trung bình ' + opens.length + ' lần'), h('td', { class: 'num' }, opens.length ? Math.round(opens.reduce(function (a, b) { return a + b; }, 0) / opens.length) + ' ms' : '—')),
        h('tr', null, h('td', null, 'Chạm → bắt đầu phát, ' + ms.length + ' lần'), h('td', { class: 'num' }, ms.length ? Math.round(avg) + ' ms' : '—')),
        ms.length ? h('tr', null, h('td', null, 'Nhỏ nhất / lớn nhất'), h('td', { class: 'num' }, Math.min.apply(null, ms) + ' / ' + Math.max.apply(null, ms) + ' ms')) : null));
    }
    function test10() {
      var q = D.questions.filter(function (x) { return AmThanh.has(x.id, lang()); })[0];
      if (!q) { toast('Cần ít nhất 1 câu có âm thanh', 'alert'); return; }
      var i = 0;
      (function loop() {
        if (i++ >= 10) { drawPerf(); toast('Đã đo 10 lần với câu ' + q.id); return; }
        AmThanh.play(q.id, lang()).then(function () { setTimeout(loop, 200); });
      })();
    }
    drawPerf();
    wrap.appendChild(h('section', { class: 'card stack-sm' }, head('2', 'Hiệu năng trên máy này', 'Đo trên một máy giá rẻ (RAM 2 GB) và một máy tầm trung. Mỗi lần phát âm thanh đều tự ghi độ trễ.'),
      perf, h('div', { class: 'row' }, h('button', { class: 'btn primary', onclick: test10 }, icon('play'), 'Phát thử 10 lần'),
        h('button', { class: 'btn', onclick: function () { lsSet('doTre', []); drawPerf(); } }, icon('trash'), 'Xóa số đo'))));

    // 3. Dung lượng âm thanh theo bit rate
    var au = h('div', { class: 'scroll-x' });
    AmThanh.Store.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return AmThanh.Store.get(k); }));
    }).then(function (all) {
      var by = {};
      all.forEach(function (r) { var b = r.kbps; by[b] = by[b] || { n: 0, size: 0, sec: 0 }; by[b].n++; by[b].size += r.size; by[b].sec += r.seconds; });
      var ks = Object.keys(by);
      if (!ks.length) { au.appendChild(h('p', { class: 'small muted', style: 'margin:0' }, 'Chưa có bản thu nào trên máy.')); return; }
      au.appendChild(h('table', null, h('tr', null, h('th', null, 'Bit rate'), h('th', { class: 'num' }, 'Số câu'), h('th', { class: 'num' }, 'KB/câu'), h('th', { class: 'num' }, 'KB/giây'), h('th', { class: 'num' }, '150 câu')),
        ks.map(function (b) {
          var x = by[b];
          return h('tr', null, h('td', null, b + ' kbps'), h('td', { class: 'num' }, x.n), h('td', { class: 'num' }, (x.size / x.n / 1024).toFixed(1)),
            h('td', { class: 'num' }, (x.size / 1024 / x.sec).toFixed(2)), h('td', { class: 'num' }, (x.size / x.n * 150 / 1048576).toFixed(2) + ' MB'));
        })));
    });
    wrap.appendChild(h('section', { class: 'card stack-sm' }, head('3', 'Dung lượng âm thanh', 'Thu cùng vài câu ở 12, 24 và 48 kbps (mỗi lần lưu đè). Điểm độ rõ 1–5 do 5 người bản ngữ chấm trên phiếu giấy.'), au));

    // 4. Kiểm tra dữ liệu cây hội thoại
    var errs = CayHoiThoai.validate(D);
    wrap.appendChild(h('section', { class: 'card stack-sm' }, head('4', 'Tệp cây hội thoại'),
      h('p', { class: 'small', style: 'margin:0' }, D.questions.length + ' câu, ' + D.flow.plan.length + ' bước trong luồng. ' + (errs.length ? 'Có lỗi:' : 'Không có lỗi.')),
      errs.map(function (e) { return h('div', { class: 'banner' }, icon('alert'), h('span', null, e)); })));
  };

  // ---------- Khởi động ----------
  function boot() {
    Promise.all([
      fetch('data/cay-hoi-thoai.json').then(function (r) { return r.json(); }),
      fetch('data/audio-index.json').then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (res) {
      D = res[0];
      D.questions.forEach(function (q) { Q[q.id] = q; });
      IX = TimKiem.buildIndex(D.questions.filter(function (q) { return q.t !== 'seg'; }), D.synonyms);
      AmThanh.setConfig(D.audio);
      if (res[1] && res[1].files && res[1].files.length) AmThanh.setBundled(res[1].files);
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      return Promise.all([AmThanh.refreshKeys(), HoSo.migrate().catch(function () { return 0; })]);
    }).then(function () {
      var name = (location.hash || '#home').slice(1);
      go(routes[name] && ['flow', 'summary', 'patient', 'newpatient'].indexOf(name) < 0 ? name : 'home');
      window.__openMs = performance.now(); // từ lúc bắt đầu mở trang đến khi dùng được
      var opens = ls('moApp', []); opens.push(Math.round(window.__openMs)); lsSet('moApp', opens.slice(-20));
    }).catch(function (e) {
      app.innerHTML = '';
      app.appendChild(h('section', { class: 'card stack-sm', style: 'margin-top:24px' }, h('h2', null, 'Không đọc được dữ liệu'),
        h('p', { style: 'margin:0' }, 'Hãy mở ứng dụng qua máy chủ (xem README.md), không mở trực tiếp tệp index.html.'), h('pre', { class: 'small muted' }, String(e))));
    });
    window.addEventListener('hashchange', function () {
      var name = location.hash.slice(1);
      if (D && routes[name] && name !== currentRoute) go(name);
    });
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () { /* chạy được dù không có offline */ });
    }
  }
  boot();
})();
