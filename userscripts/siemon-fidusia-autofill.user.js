// ==UserScript==
// @name         SiEMON Fidusia Autofill (Review Before Submit) v1.5.0
// @namespace    local.siemon-fidusia-autofill
// @version      1.5.0
// @updateURL    https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/siemon-fidusia-autofill.user.js
// @downloadURL  https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/siemon-fidusia-autofill.user.js
// @description  Autofill form Tambah Akta Fidusia SiEMON dari file Excel data sertifikat. Data & posisi tersimpan (tetap ada setelah Simpan/pindah halaman, lanjut otomatis ke akta berikutnya). Panel bisa digeser, fleksibel tanpa scroll, isi diketik per huruf, bunyi saat selesai. Prev/Isi/Next + Loncat. TIDAK pernah klik Simpan/submit.
// @author       PMA Media
// @copyright    2026, PMA Media
// @license      PMA Media — Hak cipta dilindungi undang-undang. Diberikan kepada Notaris Totalis untuk penggunaan internal. Dilarang memperbanyak atau mendistribusikan tanpa izin PMA Media.
// @match        https://siemon.kemenkum.go.id/sysAdmin/fidusia*
// @grant        none
// @require      https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js
// @run-at       document-idle
// ==/UserScript==

/* LISENSI — PMA Media (2026):
 * Hak cipta dilindungi undang-undang. Script ini dibuat oleh PMA Media
 * untuk Notaris Totalis (Totalis Tyas Inung Prihanto Suryo, S.H., M.Kn.)
 * dan stafnya, khusus untuk pengisian form Tambah Akta Fidusia di SiEMON.
 * Dilarang memperbanyak, mengubah, atau mendistribusikan script ini
 * tanpa izin tertulis dari PMA Media.
 */

/* ATURAN (jangan diubah tanpa perintah user):
 * - Data dari file Excel (.xlsx) yang dipilih staf di panel. Kolom (baris header):
 *     nomor_akta | tanggal_akta | nama_pemberi | nomor_sertifikat | tanggal_sertifikat
 *   Tanggal format YYYY-MM-DD (atau DD-MM-YYYY / DD/MM/YYYY).
 * - Nama Penerima SELALU 'PT FEDERAL INTERNATIONAL FINANCE'.
 * - Pendaftaran Fidusia SELALU '1' (Sertifikat Didaftarkan Menggunakan Akun Notaris).
 * - Script TIDAK PERNAH klik Simpan / submit. Staf wajib cek dulu, lalu klik Simpan sendiri.
 * - Shortcut: Alt+S Isi, Alt+A Prev, Alt+D Next, Alt+F Loncat.
 * - Tanggal Akta & Tanggal Sertifikat diisi lewat hidden input + mask div (daterangepicker
 *   disinkronkan bila ada). Server hanya membaca hidden input saat submit.
 */
(function () {
  'use strict';

  var PENERIMA = 'PT FEDERAL INTERNATIONAL FINANCE';
  var PENDAFTARAN = '1'; // 1 = Sertifikat Didaftarkan Menggunakan Akun Notaris
  var HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var BULAN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  var rows = [];      // array record {nomor_akta, tanggal_akta, nama_pemberi, nomor_sertifikat, tanggal_sertifikat}
  var idx = -1;      // index record aktif
  var fileName = '';
  var justFilledIdx = -1; // index record yang terakhir selesai diisi (untuk lanjut otomatis setelah Simpan)

  /* ---------- simpan state (tahan saat pindah halaman / setelah Simpan) ---------- */
  var LS_KEY = 'siemonAutofillState.v1';
  function saveState() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({ rows: rows, idx: idx, fileName: fileName, justFilled: justFilledIdx }));
    } catch (e) { /* abaikan: penyimpanan opsional */ }
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return false;
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.rows) || !data.rows.length) return false;
      rows = data.rows;
      idx = typeof data.idx === 'number' ? data.idx : 0;
      if (idx < 0) idx = 0;
      if (idx >= rows.length) idx = rows.length - 1;
      fileName = data.fileName || '';
      justFilledIdx = typeof data.justFilled === 'number' ? data.justFilled : -1;
      return true;
    } catch (e) { return false; }
  }
  function clearState() {
    try { localStorage.removeItem(LS_KEY); } catch (e) { /* abaikan */ }
    rows = []; idx = -1; fileName = ''; justFilledIdx = -1;
  }

  function $(s) { return document.querySelector(s); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function status(msg, isErr) {
    var el = $('#siemonStatus');
    if (!el) return;
    el.textContent = msg;
    el.style.background = isErr ? 'rgba(255,235,235,.92)' : 'rgba(241,245,249,.9)';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* ---------- suara (Web Audio, tanpa file eksternal) ---------- */
  var soundOn = true;
  var audioCtx = null;
  function getAudioCtx() {
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      return audioCtx;
    } catch (e) { return null; }
  }
  function beep(freq, startAt, dur, vol) {
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, ctx.currentTime + startAt);
      gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + startAt + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startAt + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + startAt);
      osc.stop(ctx.currentTime + startAt + dur + 0.05);
    } catch (e) { /* abaikan: suara opsional */ }
  }
  function playDoneSound() {
    if (!soundOn) return;
    beep(880, 0, 0.15, 0.18);       // A5 — ding pertama
    beep(1318.5, 0.12, 0.25, 0.18); // E6 — ding kedua
  }
  function playErrorSound() {
    if (!soundOn) return;
    beep(220, 0, 0.2, 0.15); // nada rendah
  }

  /* ---------- ketik per huruf (animasi) ---------- */
  var TYPE_MS = 12; // ~12 ms per karakter (mirip AHU Autofill)
  function highlightField(el, on) {
    if (!el) return;
    try {
      if (on) {
        el.style.outline = '2px solid #027461';
        el.style.boxShadow = '0 0 0 3px rgba(2,116,97,.25)';
      } else {
        el.style.outline = '';
        el.style.boxShadow = '';
      }
    } catch (e) { /* abaikan */ }
  }
  async function typeText(id, value) {
    var el = document.getElementById(id);
    if (!el) return false;
    var text = value == null ? '' : String(value);
    var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, '');
    el.dispatchEvent(new Event('input', { bubbles: true }));
    highlightField(el, true);
    for (var i = 0; i < text.length; i++) {
      setter.call(el, text.slice(0, i + 1));
      el.dispatchEvent(new Event('input', { bubbles: true }));
      await sleep(TYPE_MS);
    }
    el.dispatchEvent(new Event('keyup', { bubbles: true }));
    el.dispatchEvent(new Event('focusout', { bubbles: true }));
    highlightField(el, false);
    return true;
  }

  /* ---------- tanggal ---------- */
  function parseDate(v) {
    if (v == null || String(v).trim() === '') return null;
    if (v instanceof Date && !isNaN(v)) return v;
    if (typeof v === 'number' && v > 20000 && v < 80000) {
      // serial Excel (1900-based)
      var base = new Date(Date.UTC(1899, 11, 30));
      return new Date(base.getTime() + v * 86400000);
    }
    var s = String(v).trim();
    var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    var d = new Date(s);
    return isNaN(d) ? null : d;
  }
  function toISO(d) {
    var y = d.getFullYear(), mo = ('0' + (d.getMonth() + 1)).slice(-2), da = ('0' + d.getDate()).slice(-2);
    return y + '-' + mo + '-' + da;
  }
  function labelID(d) {
    if (window.moment) return window.moment(d).locale('id').format('dddd, D MMMM YYYY');
    return HARI_ID[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN_ID[d.getMonth()] + ' ' + d.getFullYear();
  }
  function hariID(d) {
    if (window.moment) return window.moment(d).locale('id').format('dddd');
    return HARI_ID[d.getDay()];
  }

  /* ---------- isi field ---------- */
  function setText(id, value) {
    var el = document.getElementById(id);
    if (!el) return false;
    var setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(el, value == null ? '' : String(value));
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('keyup', { bubbles: true }));
    el.dispatchEvent(new Event('focusout', { bubbles: true }));
    return true;
  }
  function setSelect(id, value) {
    var el = document.getElementById(id);
    if (!el) return false;
    el.value = value;
    el.classList.remove('empty');
    el.dispatchEvent(new Event('change', { bubbles: true }));
    el.dispatchEvent(new Event('focusout', { bubbles: true }));
    return true;
  }
  function setDate(maskId, hiddenId, hariId, dateStr) {
    var d = parseDate(dateStr);
    if (!d) return false;
    var iso = toISO(d);
    var hidden = document.getElementById(hiddenId);
    if (hidden) {
      hidden.value = iso;
      hidden.setAttribute('value', iso);
    }
    if (hariId) {
      var hariEl = document.getElementById(hariId);
      if (hariEl) {
        hariEl.value = hariID(d);
        hariEl.setAttribute('value', hariID(d));
      }
    }
    var mask = document.getElementById(maskId);
    if (mask) {
      mask.textContent = labelID(d);
      // Sinkronkan kalender daterangepicker supaya kalau staf membuka kalendernya,
      // tanggal yang tampil sudah benar (bukan hari ini). Tanpa ini, kalender tetap
      // menunjukkan tanggal lama saat dibuka, meski hidden input sudah benar.
      try {
        var $m = window.jQuery ? window.jQuery(mask) : null;
        var drp = $m && $m.data('daterangepicker');
        if (drp && window.moment) {
          drp.setStartDate(window.moment(d));
          if (typeof drp.updateView === 'function') drp.updateView();
        }
      } catch (e) { /* abaikan: hidden input sudah benar */ }
      var fg = mask.closest('div.form-group');
      if (fg) {
        fg.classList.remove('warning');
        fg.classList.add('has-success');
        // ikon centang di form-group ini (ada 2 #spanIcon di halaman, jadi cari di dalam form-group)
        var icon = fg.querySelector('span.glyphicon');
        if (icon) { icon.classList.remove('glyphicon-warning-sign'); icon.classList.add('glyphicon-ok'); }
      }
    }
    return true;
  }
  function refreshValidation() {
    try {
      if (typeof window.input_validate_form === 'function' && window.jQuery) {
        var btn = window.jQuery('#btnSubmit');
        ['nomor_akta_input', 'inputNamaPemberi', 'inputNamaPenerima', 'inputAkun'].forEach(function (id) {
          var el = document.getElementById(id);
          if (el) window.input_validate_form(id, el.value, btn);
        });
      }
    } catch (e) { /* abaikan */ }
  }

  /* ---------- navigasi record ---------- */
  function showRecord() {
    var box = $('#siemonRecordSummary');
    if (!box) return;
    if (idx < 0 || idx >= rows.length) {
      box.innerHTML = '<div>Belum ada record. Pilih file Excel dulu.</div>';
      return;
    }
    var r = rows[idx];
    box.innerHTML =
      '<div><strong>#' + (idx + 1) + ' / ' + rows.length + '</strong> — Akta ' + esc(r.nomor_akta) + '</div>' +
      '<div>Tgl akta: ' + esc(r.tanggal_akta) + '</div>' +
      '<div>Pemberi: ' + esc(r.nama_pemberi) + '</div>' +
      '<div>Sertifikat: ' + esc(r.nomor_sertifikat) + '</div>' +
      '<div>Tgl sertifikat: ' + esc(r.tanggal_sertifikat) + '</div>';
    var prog = $('#siemonProgress');
    if (prog) prog.textContent = 'Record ' + (idx + 1) + ' dari ' + rows.length;
    updateNavButtons();
  }
  function updateNavButtons() {
    var prev = $('#siemonPrev'), next = $('#siemonNext'), fill = $('#siemonFill');
    if (prev) prev.disabled = rows.length === 0 || idx <= 0;
    if (next) next.disabled = rows.length === 0 || idx >= rows.length - 1;
    if (fill) fill.disabled = rows.length === 0 || idx < 0;
  }

  async function fillRecord() {
    if (!document.getElementById('nomor_akta_input')) {
      status('Form Tambah Akta tidak ada di halaman ini — buka tab Tambah Akta Fidusia dulu.', true);
      playErrorSound();
      return;
    }
    if (idx < 0 || idx >= rows.length) { status('Pilih file Excel dan record dulu.', true); playErrorSound(); return; }
    var r = rows[idx];
    status('Mengisi akta ' + r.nomor_akta + ' ...');
    setDate('tanggalAktaMask', 'inputTanggal', 'inputHari', r.tanggal_akta);
    await sleep(120);
    await typeText('nomor_akta_input', r.nomor_akta);
    await sleep(80);
    await typeText('inputNamaPemberi', r.nama_pemberi);
    await sleep(80);
    await typeText('inputNamaPenerima', PENERIMA);
    await sleep(80);
    setSelect('inputAkun', PENDAFTARAN);
    await sleep(120);
    await typeText('inputNomorSertifikat', r.nomor_sertifikat);
    await sleep(80);
    setDate('tanggalSertifikatMask', 'inputTanggalSertifikat', null, r.tanggal_sertifikat);
    await sleep(200);
    refreshValidation();
    // Baca balik nilai yang benar-benar tersimpan (bukti tanggal masuk, bukan cuma tampil).
    var tglAkta = (document.getElementById('inputTanggal') || {}).value || '-';
    var tglSert = (document.getElementById('inputTanggalSertifikat') || {}).value || '-';
    var btn = document.getElementById('btnSubmit');
    var enabled = btn && !btn.disabled;
    status('Terisi: akta ' + r.nomor_akta + ' (' + (idx + 1) + '/' + rows.length + '). ' +
      'Tersimpan: tgl akta ' + tglAkta + ', tgl sertifikat ' + tglSert + '. ' +
      (enabled ? 'Tombol Simpan AKTIF — cek dulu, lalu klik Simpan sendiri.' : 'Tombol Simpan masih nonaktif — cek field yang kosong, lalu isi manual.'));
    justFilledIdx = idx;
    saveState();
    playDoneSound();
  }

  function goPrev() { if (idx > 0) { idx--; justFilledIdx = -1; saveState(); showRecord(); status('Record ' + (idx + 1) + '/' + rows.length + ' — akta ' + rows[idx].nomor_akta); } }
  function goNext() { if (idx < rows.length - 1) { idx++; justFilledIdx = -1; saveState(); showRecord(); status('Record ' + (idx + 1) + '/' + rows.length + ' — akta ' + rows[idx].nomor_akta); } }
  function goJump() {
    if (!rows.length) { status('Pilih file Excel dulu.', true); return; }
    var v = window.prompt('Loncat ke nomor akta (atau nomor urut 1-' + rows.length + '):', '');
    if (v == null) return;
    v = String(v).trim();
    if (!v) return;
    var found = -1;
    if (/^\d+$/.test(v)) {
      var n = parseInt(v, 10);
      if (n >= 1 && n <= rows.length) {
        // coba sebagai nomor urut dulu bila tidak ada nomor akta yang cocok
        for (var i = 0; i < rows.length; i++) {
          if (String(rows[i].nomor_akta).trim() === v) { found = i; break; }
        }
        if (found < 0) found = n - 1;
      } else {
        for (var j = 0; j < rows.length; j++) {
          if (String(rows[j].nomor_akta).trim() === v) { found = j; break; }
        }
      }
    } else {
      for (var k = 0; k < rows.length; k++) {
        if (String(rows[k].nomor_akta).trim() === v) { found = k; break; }
      }
    }
    if (found < 0) { status('Nomor akta ' + v + ' tidak ditemukan di file.', true); return; }
    idx = found;
    justFilledIdx = -1;
    saveState();
    showRecord();
    status('Loncat ke record ' + (idx + 1) + '/' + rows.length + ' — akta ' + rows[idx].nomor_akta);
  }

  /* ---------- baca Excel ---------- */
  var ALIASES = {
    nomor_akta: ['nomor_akta', 'no_akta', 'nomor akta', 'no akta', 'nomorakta', 'noakta'],
    tanggal_akta: ['tanggal_akta', 'tgl_akta', 'tanggal akta', 'tgl akta', 'tanggalakta'],
    nama_pemberi: ['nama_pemberi', 'nama', 'nama pemberi', 'namapemberi', 'pemberi'],
    nomor_sertifikat: ['nomor_sertifikat', 'no_sertifikat', 'nomor sertifikat', 'no sertifikat', 'nomorsertifikat', 'nosertifikat'],
    tanggal_sertifikat: ['tanggal_sertifikat', 'tgl_sertifikat', 'tanggal sertifikat', 'tgl sertifikat', 'tgl_daftar', 'tanggal_daftar', 'tanggal daftar']
  };
  function normHeader(h) {
    return String(h == null ? '' : h).trim().toLowerCase().replace(/\s+/g, '_');
  }
  function findCol(headers, key) {
    var aliases = ALIASES[key];
    for (var i = 0; i < headers.length; i++) {
      if (aliases.indexOf(headers[i]) >= 0) return i;
    }
    return -1;
  }

  async function loadFile(file) {
    try {
      if (!/\.xlsx$/i.test(file.name)) throw new Error('Pilih file Excel .xlsx sesuai template.');
      if (typeof XLSX === 'undefined') throw new Error('Library pembaca Excel belum dimuat. Periksa koneksi lalu refresh halaman SiEMON.');
      var buffer = await file.arrayBuffer();
      var workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
      if (!workbook.SheetNames.length) throw new Error('Workbook Excel tidak memiliki sheet.');
      var sheetName = workbook.SheetNames[0];
      var worksheet = workbook.Sheets[sheetName];
      var parsed = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: '' });
      var cleanRows = parsed.filter(function (r) { return Array.isArray(r) && r.some(function (v) { return String(v == null ? '' : v).trim() !== ''; }); });
      if (cleanRows.length < 2) throw new Error('Sheet ' + sheetName + ' harus berisi header dan minimal satu baris data.');
      var headers = cleanRows[0].map(normHeader);
      var colIdx = {};
      ['nomor_akta', 'tanggal_akta', 'nama_pemberi', 'nomor_sertifikat', 'tanggal_sertifikat'].forEach(function (k) { colIdx[k] = findCol(headers, k); });
      var missing = Object.keys(colIdx).filter(function (k) { return colIdx[k] < 0; });
      if (missing.length) throw new Error('Kolom tidak ditemukan di header Excel: ' + missing.join(', ') + '. Header yang dibaca: ' + headers.join(' | '));
      var data = [];
      for (var i = 1; i < cleanRows.length; i++) {
        var row = cleanRows[i];
        var rec = {
          nomor_akta: String(row[colIdx.nomor_akta] == null ? '' : row[colIdx.nomor_akta]).trim(),
          tanggal_akta: String(row[colIdx.tanggal_akta] == null ? '' : row[colIdx.tanggal_akta]).trim(),
          nama_pemberi: String(row[colIdx.nama_pemberi] == null ? '' : row[colIdx.nama_pemberi]).trim(),
          nomor_sertifikat: String(row[colIdx.nomor_sertifikat] == null ? '' : row[colIdx.nomor_sertifikat]).trim(),
          tanggal_sertifikat: String(row[colIdx.tanggal_sertifikat] == null ? '' : row[colIdx.tanggal_sertifikat]).trim()
        };
        if (!rec.nomor_akta && !rec.nama_pemberi) continue;
        data.push(rec);
      }
      if (!data.length) throw new Error('Tidak ada baris data yang bisa dibaca dari file.');
      rows = data;
      idx = 0;
      fileName = file.name;
      justFilledIdx = -1;
      saveState();
      var fi = $('#siemonFileInfo');
      if (fi) fi.textContent = 'File: ' + fileName + ' — ' + rows.length + ' akta.';
      showRecord();
      status('File dimuat: ' + rows.length + ' akta. Klik "Isi form" untuk akta pertama, lalu cek sebelum Simpan.');
    } catch (e) {
      status('Gagal memuat file: ' + (e && e.message ? e.message : e), true);
    }
  }

  /* ---------- drag panel (geser lewat judul) ---------- */
  function makeDraggable(panel) {
    var head = panel.querySelector('.siemon-head');
    if (!head) return;
    head.style.cursor = 'move';
    head.style.userSelect = 'none';
    head.style.touchAction = 'none';
    var startX = 0, startY = 0, origLeft = 0, origTop = 0, dragging = false;

    function onDown(e) {
      // jangan mulai drag kalau yang diklik itu tombol (suara/min/max)
      if (e.target && e.target.closest && e.target.closest('button')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragging = true;
      var rect = panel.getBoundingClientRect();
      // ubah posisi dari bottom-based ke top-based sekali saja, supaya
      // posisi visual tidak loncat saat mulai digeser
      panel.style.bottom = 'auto';
      panel.style.left = rect.left + 'px';
      panel.style.top = rect.top + 'px';
      startX = e.clientX;
      startY = e.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      try { head.setPointerCapture(e.pointerId); } catch (err) { /* abaikan */ }
      e.preventDefault();
    }
    function onMove(e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      var newLeft = origLeft + dx;
      var newTop = origTop + dy;
      // batasi supaya panel tidak keluar layar
      var maxLeft = window.innerWidth - 60;
      var maxTop = window.innerHeight - 40;
      if (newLeft < 0) newLeft = 0;
      if (newLeft > maxLeft) newLeft = maxLeft;
      if (newTop < 0) newTop = 0;
      if (newTop > maxTop) newTop = maxTop;
      panel.style.left = newLeft + 'px';
      panel.style.top = newTop + 'px';
    }
    function onUp() { dragging = false; }
    head.addEventListener('pointerdown', onDown);
    head.addEventListener('pointermove', onMove);
    head.addEventListener('pointerup', onUp);
    head.addEventListener('pointercancel', onUp);
  }

  /* ---------- panel ---------- */
  function buildPanel() {
    if (document.querySelector('#siemonAutofillPanel')) return;
    var css = [
      '#siemonAutofillPanel{position:fixed;z-index:2147483647;left:12px;bottom:12px;width:min(270px,calc(100vw - 24px));min-width:180px;max-width:420px;resize:horizontal;overflow:hidden;container-type:inline-size;background:rgba(250,252,255,.93);color:#18212b;border:1px solid rgba(184,194,204,.8);border-radius:10px;box-shadow:0 6px 22px rgba(0,0,0,.18);font-size:clamp(9px,4.4cqw,12px);line-height:1.38;font-family:-apple-system,BlinkMacSystemFont,Arial,sans-serif}',
      '#siemonAutofillPanel *{box-sizing:border-box}',
      '#siemonAutofillPanel .siemon-head{display:flex;justify-content:space-between;align-items:center;background:rgba(2,116,97,.94);color:#fff;padding:7px 9px;border-radius:10px 10px 0 0}',
      '#siemonAutofillPanel .siemon-head strong{font-size:clamp(10px,4.8cqw,13px)}',
      '#siemonAutofillPanel .siemon-head span{display:flex;gap:6px;align-items:center}',
      '#siemonAutofillPanel .siemon-head button{background:transparent;color:#fff;border-color:#ffffff66;padding:0 7px;cursor:pointer;border-radius:6px}',
      '#siemonAutofillPanel #siemonSound{font-size:clamp(9px,3.8cqw,11px)}',
      '#siemonAutofillPanel #siemonBody{padding:9px}',
      '#siemonAutofillPanel .siemon-note{background:rgba(255,246,217,.88);padding:7px;border-radius:6px;margin:0 0 8px;overflow-wrap:anywhere}',
      '#siemonAutofillPanel #siemonRecordSummary div{margin:2px 0}',
      '#siemonAutofillPanel .siemon-label{display:block;font-weight:600}',
      '#siemonAutofillPanel input[type=file]{display:block;max-width:100%;width:100%;margin-top:5px;font-size:clamp(9px,4cqw,11px)}',
      '#siemonAutofillPanel .siemon-main-actions{display:flex;flex-direction:column;gap:8px;margin:10px 0}',
      '#siemonAutofillPanel #siemonFill{width:100%;padding:clamp(8px,3.5cqw,12px) 10px;font-size:clamp(11px,5.5cqw,15px);font-weight:800;color:#fff;background:linear-gradient(135deg,#027461,#014d40);border:none;border-radius:10px;cursor:pointer}',
      '#siemonAutofillPanel #siemonFill:hover:not(:disabled){filter:brightness(1.12)}',
      '#siemonAutofillPanel .siemon-nav-actions{display:flex;gap:8px;margin:0 0 8px}',
      '#siemonAutofillPanel .siemon-nav-actions button{flex:1;min-width:0;padding:clamp(6px,3cqw,9px) 6px;font-size:clamp(10px,4.8cqw,13px);font-weight:700;color:#152536;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;cursor:pointer;overflow-wrap:anywhere}',
      '#siemonAutofillPanel .siemon-nav-actions button:hover:not(:disabled){background:#e2e8f0}',
      '#siemonAutofillPanel button:disabled{opacity:.45;cursor:not-allowed}',
      '#siemonAutofillPanel #siemonStatus{padding:7px;background:rgba(241,245,249,.9);border-radius:6px;overflow-wrap:anywhere}',
      '#siemonAutofillPanel #siemonProgress,#siemonAutofillPanel #siemonFileInfo{margin-top:6px;color:#445466}',
      '#siemonAutofillPanel details{margin-top:8px}',
      '#siemonAutofillPanel summary{cursor:pointer;font-weight:600}',
      '#siemonAutofillPanel code{overflow-wrap:anywhere;background:#eef2f6;padding:1px 3px}',
      '#siemonAutofillPanel .siemon-license{margin-top:8px;padding-top:6px;border-top:1px solid rgba(184,194,204,.6);color:#6b7a8a;text-align:center}'
    ].join('\n');
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);

    var panel = document.createElement('div');
    panel.id = 'siemonAutofillPanel';
    panel.innerHTML =
      '<div class="siemon-head"><strong>SiEMON Autofill</strong><span><button id="siemonSound" title="Suara selesai isi on/off">Suara: ON</button><button id="siemonMin" title="Minimize panel">−</button><button id="siemonMax" title="Maximize panel" style="display:none">□</button></span></div>' +
      '<div id="siemonBody">' +
      '<p class="siemon-note">Petunjuk import: pilih file Excel data sertifikat, klik Isi form, cek dulu sebelum submit.</p>' +
      '<label class="siemon-label">Pilih file Excel (.xlsx) <input id="siemonFile" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>' +
      '<div id="siemonFileInfo"></div>' +
      '<div id="siemonRecordSummary" style="margin-top:8px"><div>Belum ada record. Pilih file Excel dulu.</div></div>' +
      '<div class="siemon-main-actions"><button id="siemonFill" disabled>Isi form (Alt+S)</button></div>' +
      '<div class="siemon-nav-actions"><button id="siemonPrev" disabled>◀ Prev (Alt+A)</button><button id="siemonJump">Loncat (Alt+F)</button><button id="siemonNext" disabled>Next (Alt+D) ▶</button></div>' +
      '<div id="siemonStatus">Siap. Pilih file Excel data sertifikat.</div>' +
      '<div id="siemonProgress"></div>' +
      '<details><summary>Kolom Excel yang dibaca</summary><p><code>nomor_akta | tanggal_akta | nama_pemberi | nomor_sertifikat | tanggal_sertifikat</code><br>Tanggal format <code>YYYY-MM-DD</code> (atau <code>DD-MM-YYYY</code>). Nomor sertifikat lengkap dengan <code>TAHUN 2026</code>, contoh: <code>W14.00168943.AH.05.01 TAHUN 2026</code>.</p><p><button id="siemonReset" style="background:none;border:none;padding:0;color:#0b6fa4;text-decoration:underline;cursor:pointer">Hapus data tersimpan (mulai batch baru)</button></p></details>' +
      '<div class="siemon-license">© 2026 PMA Media — untuk Notaris Totalis Tyas Inung Prihanto Suryo, S.H., M.Kn.</div>' +
      '</div>';
    document.body.appendChild(panel);
    makeDraggable(panel);

    $('#siemonMin').addEventListener('click', function () {
      var body = $('#siemonBody');
      if (body) body.style.display = 'none';
      this.style.display = 'none';
      var max = $('#siemonMax');
      if (max) max.style.display = '';
    });
    $('#siemonMax').addEventListener('click', function () {
      var body = $('#siemonBody');
      if (body) body.style.display = '';
      this.style.display = 'none';
      var min = $('#siemonMin');
      if (min) min.style.display = '';
    });
    $('#siemonSound').addEventListener('click', function () {
      soundOn = !soundOn;
      this.textContent = soundOn ? 'Suara: ON' : 'Suara: OFF';
      if (soundOn) playDoneSound();
    });
    $('#siemonFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      if (f) loadFile(f);
    });
    $('#siemonFill').addEventListener('click', fillRecord);
    $('#siemonPrev').addEventListener('click', goPrev);
    $('#siemonNext').addEventListener('click', goNext);
    $('#siemonJump').addEventListener('click', goJump);
    $('#siemonReset').addEventListener('click', function (e) {
      e.preventDefault();
      clearState();
      var fi = $('#siemonFileInfo');
      if (fi) fi.textContent = '';
      var fileInput = $('#siemonFile');
      if (fileInput) fileInput.value = '';
      showRecord();
      status('Data tersimpan dihapus. Pilih file Excel baru untuk mulai.');
    });
    document.addEventListener('keydown', function (e) {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      var k = (e.key || '').toLowerCase();
      if (k === 's') { e.preventDefault(); fillRecord(); }
      else if (k === 'a') { e.preventDefault(); goPrev(); }
      else if (k === 'd') { e.preventDefault(); goNext(); }
      else if (k === 'f') { e.preventDefault(); goJump(); }
    });

    // Pulihkan data & posisi tersimpan (habis Simpan / pindah halaman).
    // Kalau record terakhir sudah diisi lalu form Tambah sekarang kosong,
    // berarti staf sudah Simpan dan balik untuk akta berikutnya → lanjut otomatis.
    if (loadState()) {
      var addForm = document.getElementById('nomor_akta_input');
      if (justFilledIdx >= 0 && addForm && !addForm.value) {
        var next = justFilledIdx + 1;
        if (next < rows.length) {
          idx = next;
          status('Lanjut otomatis ke record ' + (idx + 1) + '/' + rows.length + ' — akta ' + rows[idx].nomor_akta + ' (sebelumnya sudah diisi & disimpan).');
        } else {
          status('Semua ' + rows.length + ' akta sudah diisi. Muat file Excel baru untuk batch berikutnya.');
        }
        justFilledIdx = -1;
        saveState();
      }
      var fi = $('#siemonFileInfo');
      if (fi && fileName) fi.textContent = 'File: ' + fileName + ' — ' + rows.length + ' akta. (dipulihkan)';
      showRecord();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', buildPanel);
  } else {
    buildPanel();
  }
})();
