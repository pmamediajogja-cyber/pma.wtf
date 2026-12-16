// ==UserScript==
// @name         FIMS Upload Sertifikat - Antrean Nama
// @namespace    pma.fims.upload-sertifikat
// @version      1.0.8
// @updateURL    https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/fims-upload-sertifikat.user.js
// @downloadURL  https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/fims-upload-sertifikat.user.js
// @description  Antrean nama -> filter Nama Customer -> klik ikon mata (Detail Fiducia) -> verifikasi nama -> klik Upload kolom Sertifikat di Daftar Collateral -> BERHENTI, user memilih file sendiri. Alt+U = mulai/lanjut nama berikutnya setelah upload selesai (kembali ke daftar via history.back, tanpa refresh/ganti URL). Berhenti bila nama tidak cocok persis / hasil pencarian tidak tunggal.
// @match        https://fims.fifgroup.co.id/fims/fiducia/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';
  var KEY = 'fims-upload-sertifikat-v1';
  var state = load() || { queue: [], idx: 0, stage: 'idle' };
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function norm(s) { return (s || '').replace(/\s+/g, ' ').trim().toUpperCase(); }
  function cur() { return state.queue[0] || ''; }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  async function waitFor(fn, timeout) {
    var t0 = Date.now();
    while (Date.now() - t0 < (timeout || 15000)) {
      var v = fn(); if (v) return v;
      await sleep(300);
    }
    return null;
  }
  function beep() {
    try {
      var ctx = new (window.AudioContext || window.webkitAudioContext)();
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.value = 0.08; o.start(); setTimeout(function () { o.stop(); ctx.close(); }, 250);
    } catch (e) {}
  }

  // ---------- panel ----------
  var panel = document.createElement('div');
  panel.id = 'fims-up-panel-v108';
  panel.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:999999;width:320px;' +
    'background:#111827;color:#f9fafb;border:1px solid #374151;border-radius:18px;' +
    'font-family:Inter,Arial,sans-serif;font-size:13px;padding:14px;box-shadow:0 10px 30px rgba(0,0,0,.45)';
  panel.innerHTML =
    '<div id="fims-up-drag" style="font-weight:800;font-size:14px;cursor:move;user-select:none" title="Geser untuk memindah panel">FIMS Upload Sertifikat <span style="color:#9ca3af;font-weight:600">v1.0.8</span></div>' +
    '<div id="fims-up-now" style="margin:8px 0;padding:10px;background:#0b1220;border:1px solid #374151;border-radius:12px;min-height:34px"></div>' +
    '<textarea id="fims-up-queue" rows="5" placeholder="Antrean nama, satu nama per baris (urut akta)" ' +
    'style="width:100%;box-sizing:border-box;background:#0b1220;color:#f9fafb;border:1px solid #374151;border-radius:12px;padding:8px"></textarea>' +
    '<div style="display:flex;gap:8px;margin-top:8px">' +
    '<button id="fims-up-go" style="flex:1;background:#059669;color:#fff;border:0;border-radius:12px;padding:10px;font-weight:700;cursor:pointer">Mulai / Lanjut (Alt+S)</button>' +
    '<button id="fims-up-reset" style="background:#374151;color:#f9fafb;border:0;border-radius:12px;padding:10px;cursor:pointer">Reset</button></div>' +
    '<button id="fims-up-next" style="width:100%;margin-top:8px;background:#2563eb;color:#fff;border:0;border-radius:12px;padding:12px;font-weight:800;font-size:14px;cursor:pointer">Next &#9654; Antrian Berikutnya (Alt+D)</button>' +
    '<div id="fims-up-log" style="margin-top:8px;color:#d1d5db;font-size:12px;line-height:1.5;max-height:110px;overflow:auto"></div>' +
    '<div style="margin-top:8px;color:#9ca3af;font-size:11px">Script berhenti di dialog pilih file — file dipilih sendiri. Setelah upload selesai, klik Next (Alt+D) untuk nama berikutnya.</div>';
  document.body.appendChild(panel);
  var elNow = panel.querySelector('#fims-up-now');
  var elQueue = panel.querySelector('#fims-up-queue');
  var elLog = panel.querySelector('#fims-up-log');
  elQueue.value = state.queue.join('\n');
  function log(msg) {
    elLog.innerHTML = '<div>' + msg + '</div>' + elLog.innerHTML;
  }
  function render() {
    elNow.innerHTML = cur()
      ? '<div style="color:#9ca3af;font-size:11px">ANTRIAN NO. 1 &middot; SISA ' + state.queue.length + ' NAMA</div>' +
        '<div style="font-weight:800;font-size:16px">' + cur() + '</div>'
      : '<div style="color:#9ca3af">Belum ada antrean / sudah selesai semua.</div>';
  }
  render();


  // ---------- panel bisa digeser (posisi tersimpan) ----------
  (function () {
    var POS = 'fims-upload-sertifikat-pos-v1';
    try {
      var p = JSON.parse(localStorage.getItem(POS));
      if (p && typeof p.left === 'number') {
        panel.style.left = Math.max(0, Math.min(p.left, window.innerWidth - 80)) + 'px';
        panel.style.top = Math.max(0, Math.min(p.top, window.innerHeight - 60)) + 'px';
        panel.style.right = 'auto'; panel.style.bottom = 'auto';
      }
    } catch (e) {}
    var handle = panel.querySelector('#fims-up-drag');
    handle.addEventListener('mousedown', function (e) {
      var r = panel.getBoundingClientRect();
      var dx = e.clientX - r.left, dy = e.clientY - r.top;
      panel.style.left = r.left + 'px'; panel.style.top = r.top + 'px';
      panel.style.right = 'auto'; panel.style.bottom = 'auto';
      function move(ev) {
        panel.style.left = Math.max(0, Math.min(ev.clientX - dx, window.innerWidth - 80)) + 'px';
        panel.style.top = Math.max(0, Math.min(ev.clientY - dy, window.innerHeight - 60)) + 'px';
      }
      function up() {
        document.removeEventListener('mousemove', move);
        document.removeEventListener('mouseup', up);
        try {
          localStorage.setItem(POS, JSON.stringify({
            left: parseInt(panel.style.left, 10), top: parseInt(panel.style.top, 10)
          }));
        } catch (e2) {}
      }
      document.addEventListener('mousemove', move);
      document.addEventListener('mouseup', up);
      e.preventDefault();
    });
  })();

  // ---------- deteksi halaman ----------
  function isDetail() {
    return document.body.innerText.indexOf('Daftar Collateral') !== -1;
  }
  function findNameFilterInput() {
    var inputs = Array.prototype.slice.call(document.querySelectorAll('input'));
    // input teks di dekat label/select "Nama Customer"
    for (var i = 0; i < inputs.length; i++) {
      var inp = inputs[i];
      if (inp.type && inp.type !== 'text' && inp.type !== 'search') continue;
      var box = inp.closest('div');
      for (var d = 0; d < 4 && box; d++) {
        if ((box.innerText || '').indexOf('Nama Customer') !== -1) return inp;
        box = box.parentElement;
      }
    }
    return null;
  }
  function setInput(inp, val) {
    var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(inp, val);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function clickSearch(inp) {
    var box = inp.closest('div');
    for (var d = 0; d < 5 && box; d++) {
      var btns = box.querySelectorAll('button, a.btn, input[type=submit]');
      for (var i = 0; i < btns.length; i++) {
        if (btns[i] !== inp && btns[i].offsetParent !== null) { btns[i].click(); return true; }
      }
      box = box.parentElement;
    }
    inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    return false;
  }
  function findRow(name) {
    var rows = document.querySelectorAll('table tbody tr');
    var hits = [];
    rows.forEach(function (tr) {
      var cells = tr.querySelectorAll('td');
      for (var i = 0; i < cells.length; i++) {
        if (norm(cells[i].innerText) === norm(name)) { hits.push(tr); break; }
      }
    });
    return hits;
  }
  function clickEye(tr) {
    var cells = tr.querySelectorAll('td');
    var last = cells[cells.length - 1];
    var btn = last.querySelector('button, a');
    if (btn) { btn.click(); return true; }
    return false;
  }
  function detailNameOk(name) {
    var txt = norm(document.body.innerText);
    return txt.indexOf(norm(name)) !== -1;
  }
  function clickUploadSertifikat() {
    var tables = document.querySelectorAll('table');
    for (var t = 0; t < tables.length; t++) {
      var heads = tables[t].querySelectorAll('thead th, tr th');
      var col = -1;
      heads.forEach(function (th, i) { if (norm(th.innerText) === 'SERTIFIKAT') col = i; });
      if (col === -1) continue;
      var rows = tables[t].querySelectorAll('tbody tr');
      for (var r = 0; r < rows.length; r++) {
        var cells = rows[r].querySelectorAll('td');
        if (!cells[col]) continue;
        var btns = cells[col].querySelectorAll('button, a');
        for (var b = 0; b < btns.length; b++) {
          if (norm(btns[b].innerText).indexOf('UPLOAD') !== -1) {
            var btn = btns[b];
            btn.scrollIntoView({ block: 'center' });
            btn.style.outline = '3px solid #10b981';
            // klik berlapis: mouse event asli + click(), diulang 3x.
            // Dialog file butuh user-activation; klik script setelah proses
            // async panjang kadang ditolak browser, jadi jangan sekali klik.
            [0, 700, 1600].forEach(function (d) {
              setTimeout(function () {
                ['mousedown', 'mouseup', 'click'].forEach(function (t) {
                  btn.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, view: window }));
                });
                btn.focus();
                btn.click();
              }, d);
            });
            return true;
          }
        }
      }
    }
    return false;
  }

  // ---------- alur ----------
  var busy = false;
  async function run() {
    if (busy) return;
    // antrean dari textarea bila berubah
    var q = elQueue.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
    if (q.join('\n') !== state.queue.join('\n')) {
      state = { queue: q, idx: 0, stage: 'idle' }; save(); render();
    }
    if (!cur()) { log('Antrean kosong / selesai semua.'); render(); return; }
    busy = true;
    try {
      if (isDetail()) {
        if (state.stage === 'waitUser') {
          // Next: klik Validasi Dokumen dulu, tunggu, baru hapus antrean no. 1 + back
          var vbtn = null;
          document.querySelectorAll('button, a').forEach(function (b) {
            if (norm(b.innerText) === 'VALIDASI DOKUMEN') vbtn = b;
          });
          if (vbtn) {
            log('Klik Validasi Dokumen untuk <b>' + cur() + '</b>…');
            vbtn.scrollIntoView({ block: 'center' });
            vbtn.click();
            await sleep(4000);
          } else {
            log('Tombol Validasi Dokumen tidak ketemu — lanjut hapus antrean + back.');
          }
          var done = state.queue.shift();
          state.idx = 0; state.stage = 'search'; save(); render();
          elQueue.value = state.queue.join('\n');
          log('Selesai: <b>' + done + '</b> — dihapus dari antrean. Sisa ' + state.queue.length + ' nama.');
          if (!cur()) { log('Semua antrean selesai.'); beep(); return; }
          log('Lanjut ke: <b>' + cur() + '</b> — kembali ke daftar…');
          history.back();
          await sleep(1200);
          if (isDetail()) { log('Masih di detail. Kembali ke daftar manual, lalu Alt+D.'); return; }
        } else {
          // baru masuk detail (atau mulai dari detail)
          await doDetail();
          return;
        }
      }
      // halaman daftar
      state.stage = 'search'; save();
      var inp = await waitFor(findNameFilterInput, 10000);
      if (!inp) { log('Filter Nama Customer tidak ketemu. Berhenti.'); return; }
      log('Mencari: <b>' + cur() + '</b>');
      setInput(inp, cur());
      await sleep(400);
      clickSearch(inp);
      var hits = await waitFor(function () {
        var h = findRow(cur());
        return h.length ? h : null;
      }, 15000);
      if (!hits) { log('Nama tidak ketemu di tabel. BERHENTI — cek ejaan/filter tanggal.'); beep(); return; }
      if (hits.length > 1) { log('Hasil ' + hits.length + ' baris nama sama. BERHENTI — klik manual.'); beep(); return; }
      log('Ketemu 1 baris, klik ikon mata…');
      if (!clickEye(hits[0])) { log('Ikon mata tidak ketemu. Berhenti.'); return; }
      var ok = await waitFor(function () { return isDetail() ? true : null; }, 15000);
      if (!ok) { log('Detail tidak terbuka. Berhenti.'); return; }
      await doDetail();
    } finally { busy = false; }
  }
  async function doDetail() {
    if (!detailNameOk(cur())) {
      log('Nama di detail TIDAK sama dengan antrean. BERHENTI, tidak klik apa-apa.');
      beep(); return;
    }
    await sleep(2000);
    if (clickUploadSertifikat()) {
      state.stage = 'waitUser'; save();
      log('Upload Sertifikat diklik untuk <b>' + cur() + '</b>. Silakan pilih file-nya. Dialog tidak terbuka? Tekan Alt+S lagi. Selesai upload + verifikasi, klik Next / Alt+D.');
      beep();
    } else {
      log('Tombol Upload kolom Sertifikat tidak ketemu. Berhenti.');
      beep();
    }
  }

  panel.querySelector('#fims-up-go').addEventListener('click', run);
  panel.querySelector('#fims-up-next').addEventListener('click', run);
  panel.querySelector('#fims-up-reset').addEventListener('click', function () {
    state = { queue: [], idx: 0, stage: 'idle' }; save();
    elQueue.value = ''; elLog.innerHTML = ''; render();
    log('Antrean direset.');
  });
  document.addEventListener('keydown', function (e) {
    if (e.altKey && (e.key === 's' || e.key === 'S' || e.key === 'd' || e.key === 'D')) {
      var tag = (document.activeElement || {}).tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT') document.activeElement.blur();
      e.preventDefault();
      if ((e.key === 's' || e.key === 'S') && isDetail() && state.stage === 'waitUser' && cur()) {
        log('Klik Upload Sertifikat lagi untuk <b>' + cur() + '</b>…');
        if (clickUploadSertifikat()) beep();
        return;
      }
      run();
    }
  });
  if (state.stage === 'waitUser' && cur()) {
    log('Melanjutkan antrean: <b>' + cur() + '</b> (tahap pilih file). Selesai upload, Alt+D.');
  }
})();
