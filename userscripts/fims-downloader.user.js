// ==UserScript==
// @name         FIMS Downloader - Modern Dark UI
// @namespace    pma.fims.download
// @version      2.8.27
// @updateURL    https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/fims-downloader.user.js
// @downloadURL  https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/fims-downloader.user.js
// @description  FIMS Downloader v2.8.13 - Tema panel disamakan dengan AHU Autofill; shortcut keyboard Alt+Shift+S (Scan) dan Alt+Shift+D (Download); tiap kontrak diunduh ke folder sendiri "{NoKontrak} - {NAMA CUSTOMER}" di dalam folder Downloads (via GM_download, fallback ke cara lama bila tidak tersedia); setelah download selesai OTOMATIS kembali ke daftar dalam 3 detik TANPA ganti alamat (history.back saja — navigasi ganti URL ke daftar TERBUKTI terpental ke login, jadi fallback URL DIHAPUS; kalau tab dibuka terpisah dari daftar, tidak ada navigasi otomatis, banner menyuruh tutup tab ini). Logika download v2.8.8 dipertahankan: panel tetap MENUNGGU tiap tombol Download benar-benar terpicu (rename diterapkan) sebelum pindah ke file berikut.
// @match        https://fims.fifgroup.co.id/fims/fiducia/*
// @grant        GM_download
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const LEGACY_CODES = {
    'Formulir Permohonan Pembiayaan': 'formulir',
    'Surat Kuasa Pembebanan Jaminan Fidusia': 'skpjf',
    'KTP Pemohon': 'ktp_pemohon',
    'KTP Atas Nama BPKB': 'ktp_bpkb',
    'Perjanjian Pembiayaan Konsumen': 'ppk',
  };

  // v2.8.8: jeda tetap 2000ms DIHAPUS. Dulu panel pindah file setelah 2 detik
  // walau tombol FIMS masih muter (AJAX belum selesai) — nama file berikut keburu
  // menggantikan nama file ini, atau nama malah hilang sehingga file keunduh
  // pakai nama server (UUID). Sekarang panel menunggu sampai rename file ini
  // benar-benar diterapkan (helper menandai data-fims-dl-fired-name-v26),
  // atau sampai timeout, baru pindah ke file berikut.
  // v2.8.9 (2026-11-26): tiga perubahan atas permintaan user.
  // v2.8.10 (2026-11-26): tombol "Kembali ke Daftar" setelah download selesai (lihat D di bawah).
  // v2.8.11 (2026-11-26): tombol itu ditekan OTOMATIS 3 detik setelah download dipastikan selesai (lihat E di bawah).
  // v2.8.12 (2026-11-26): perbaikan cek referrer — hanya halaman daftar PERSIS yang dianggap "dari daftar" (lihat F di bawah).
  // v2.8.13 (2026-11-26): fallback navigasi ganti URL DIHAPUS — terbukti terpental ke login (lihat G di bawah).
  //  A) TEMA disamakan dengan AHU Autofill 2.3.2: palet yang sama (#111827 panel,
  //     #0b1220 kartu/header, #059669/#10b981 hijau primer, #374151 border,
  //     teks #f9fafb/#d1d5db, muted #9ca3af, font Inter 13px, radius 18px,
  //     hover tombol brightness 1.15, z-index panel disamakan, area status
  //     memakai kartu yang sama dengan #ahuStatus). Logika download TIDAK
  //     berubah. Label versi panel yang masih lama diperbaiki ke v2.8.10.
  //  B) SHORTCUT KEYBOARD: Alt+S = Scan lalu 1 detik kemudian Download (satu shortcut untuk dua tombol; tombol tetap ada).
  //     Tidak aktif saat fokus di input/textarea/select. Memanggil fungsi
  //     scan()/downloadAll() yang sama dengan tombol panel.
  //  C) FOLDER PER KONTRAK: tiap batch diunduh ke folder baru di dalam folder
  //     Downloads, dinamai "{NoKontrak} - {NAMA CUSTOMER}" (contoh:
  //     "438000660526 - NURUL YULIARTI"). Chrome men-strip "/" pada atribut
  //     download, jadi folder TIDAK bisa dibuat lewat anchor — dipakai
  //     GM_download (butuh @grant GM_download + Tampermonkey). Alurnya:
  //     helper halaman mencegat klik anchor download (href ditampung),
  //     userscript mengunduh ulang via GM_download ke "Folder/file".
  //     Kalau GM_download tidak tersedia / gagal, file tetap terunduh lewat
  //     anchor seperti biasa (tanpa subfolder) + peringatan di panel.
  //     Penanda "rename terpicu" v2.8.8 tetap dipakai; GM_download ditunggu
  //     lewat callback onload/onerror + timeout 20 detik per file.
  //  D) v2.8.10 — TOMBOL KEMBALI KE DAFTAR (tanpa refresh): setelah download
  //     selesai, muncul tombol "← Kembali ke Daftar" di bawah banner hijau.
  //     Klik memakai history.back() bila halaman ini dibuka DARI daftar
  //     (history.length > 1 DAN referrer = halaman daftar fidusia) — daftar
  //     dipulihkan dari bfcache TANPA reload, jadi filter/paginasi/scroll
  //     tetap seperti semula. Kalau halaman dibuka langsung/tab baru
  //     (tidak ada history kembali ke daftar), fallback ke navigasi biasa
  //     ke LIST_URL. Tombol disembunyikan lagi saat download baru dimulai.
  //  E) v2.8.11 — OTOMATIS: tombol itu ditekan sendiri 3 detik setelah
  //     download dipastikan selesai (setCompleted(true)). Jeda 3 detik
  //     supaya user sempat melihat banner hijau + mendengar bunyi selesai.
  //     Timer dibatalkan kalau download baru dimulai / Stop diklik
  //     (setCompleted(false)). Tombol tetap bisa diklik manual untuk balik
  //     lebih cepat dari 3 detik.
  //  F) v2.8.12 — CEK REFERRER DIPERKETAT: v2.8.10/2.8.11 memakai
  //     indexOf('fims.fifgroup.co.id/fims/fiducia') — itu cocok juga dengan
  //     URL DETAIL kontrak lain (/fims/fiducia/<id>), sehingga history.back()
  //     bisa salah sasaran (balik ke detail lain, bukan ke daftar). Sekarang
  //     dicek via URL: hostname harus fims.fifgroup.co.id DAN pathname
  //     PERSIS '/fims/fiducia' (atau '/fims/fiducia/'). Kalau bukan dari
  //     daftar persis, langsung fallback ke LIST_URL.
  //  G) v2.8.13 — FALLBACK URL DIHAPUS: user membuktikan ganti alamat URL
  //     (ketik manual / location.href) LANGSUNG terpental ke halaman login,
  //     walau sesi baru login. Jadi navigasi ganti URL ke daftar TIDAK
  //     dipakai lagi — baik otomatis maupun tombol manual. Satu-satunya
  //     jalan kembali yang TIDAK ganti alamat adalah history.back()
  //     (pulih dari bfcache, tanpa request baru), dan itu hanya mungkin
  //     bila detail dibuka DARI daftar di tab yang sama (fromList +
  //     history.length > 1). Kalau tab dibuka terpisah (tab baru / URL
  //     langsung), TIDAK ada navigasi otomatis sama sekali — banner
  //     menyuruh tutup tab ini dan kembali ke tab daftar (tab daftarnya
  //     masih terbuka). LIST_URL dihapus dari kode.
  const FIRE_POLL_MS = 150;
  const FIRE_TIMEOUT_MS = 20000;
  let queue = [];
  let timer = null;
  let stopped = false;
  let running = false;
  let audioCtx = null;
  let lastAutoPemberi = '';
  let lastAutoCustomer = '';
  // v2.8.11: timer auto-kembali ke daftar (dibatalkan bila download baru / Stop).
  let backTimer = null;
  const PANEL_SIZE_KEY = 'pma_fims_downloader_panel_width_v288';
  const FOLDER_MODE_KEY = 'pma_fims_downloader_folder_mode_v289';
  // v2.8.9: shortcut keyboard (lihat changelog di atas). Dipilih karena TIDAK
  // dipakai Chrome (Alt+D = address bar, Ctrl+S = save page, Ctrl+P = print,
  // F5 = reload) dan bukan single-key (rawan saat mengetik).
  const SHORTCUT_SCAN = { key: 's', code: 'KeyS' };
  const SHORTCUT_DOWNLOAD = { key: 'd', code: 'KeyD' };
  const HAS_GM_DL = (typeof GM_download === 'function');
  let folderMode = true;
  let currentFolderName = '';

  function loadPanelSize() {
    try {
      const saved = Number(localStorage.getItem(PANEL_SIZE_KEY));
      if (!Number.isFinite(saved) || saved < 215) return null;
      return Math.max(215, Math.min(saved, window.innerWidth - 20));
    } catch (e) { return null; }
  }

  function savePanelSize(panel) {
    if (!panel) return;
    try {
      localStorage.setItem(PANEL_SIZE_KEY, String(Math.round(panel.getBoundingClientRect().width)));
    } catch (e) { /* penyimpanan lebar tidak wajib untuk fungsi download */ }
  }

  function norm(s) {
    return (s || '').replace(/\s+/g, ' ').trim();
  }

  function log(msg) {
    const el = document.getElementById('fims-dl-status-v26');
    if (el) el.textContent = msg;
  }

  function slugify(name) {
    if (LEGACY_CODES[name]) return LEGACY_CODES[name];
    return name.toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .replace(/_+/g, '_') || 'dokumen';
  }

  // ---------- v2.8.9: folder per kontrak + GM_download ----------

  function sanitizeFolderName(name) {
    return (name || '')
      .replace(/[\\/:*?"<>|]+/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 100)
      .replace(/[. ]+$/, '') || 'FIMS';
  }

  function detectContractNo() {
    const href = location.href || '';
    let m = href.match(/438\d{9}/);
    if (m) return m[0];
    m = href.match(/(\d{12})/);
    if (m) return m[1];
    const txt = sectionText('Data Kontrak') || '';
    m = txt.match(/No\.?\s*(Kontrak|Perjanjian)\s*:?\s*(\d{9,12})/i);
    if (m) return m[2];
    m = txt.match(/438\d{9}/);
    if (m) return m[0];
    return '';
  }

  function buildFolderName() {
    const kontrak = detectContractNo();
    const customer = getPemberiName();
    if (kontrak && customer) return sanitizeFolderName(kontrak + ' - ' + customer);
    if (kontrak) return sanitizeFolderName(kontrak);
    if (customer) return sanitizeFolderName(customer);
    return 'FIMS';
  }

  function updateFolderLabel() {
    const el = document.getElementById('fims-dl-folder-name-v26');
    if (!el) return;
    if (!HAS_GM_DL) { el.textContent = '(butuh Tampermonkey)'; return; }
    if (!folderMode) { el.textContent = '(nonaktif)'; return; }
    el.textContent = currentFolderName ? '"' + currentFolderName + '"' : '';
  }

  function clearPendingAnchors() {
    try {
      Array.from(document.querySelectorAll('a[data-fims-dl-pending-v26]')).forEach((a) => {
        try { a.removeAttribute('data-fims-dl-pending-v26'); } catch (e) {}
      });
    } catch (e) { /* abaikan */ }
  }

  function gmDownloadFile(url, filename, onDone) {
    let done = false;
    const finish = (ok, info) => {
      if (done) return;
      done = true;
      try { onDone(ok, info); } catch (e) {}
    };
    try {
      GM_download({
        url: url,
        name: filename,
        saveAs: false,
        timeout: FIRE_TIMEOUT_MS,
        onload: () => finish(true),
        onerror: (err) => finish(false, (err && (err.error || err.message)) || 'GM_download error'),
        ontimeout: () => finish(false, 'timeout ' + (FIRE_TIMEOUT_MS / 1000) + ' detik'),
      });
    } catch (e) { finish(false, (e && e.message) || String(e)); }
  }

  function fallbackAnchorClick() {
    try {
      const anchors = Array.from(document.querySelectorAll('a[data-fims-dl-pending-v26="1"]'));
      const a = anchors[anchors.length - 1];
      if (!a) return false;
      document.documentElement.setAttribute('data-fims-dl-allow-anchor-v26', '1');
      try { a.click(); } catch (e) { /* abaikan */ }
      try { a.removeAttribute('data-fims-dl-pending-v26'); } catch (e) {}
      document.documentElement.removeAttribute('data-fims-dl-allow-anchor-v26');
      return true;
    } catch (e) { return false; }
  }

  function pageHelper() {
    try {
      var origSetAttr = Element.prototype.setAttribute;
      Element.prototype.setAttribute = function (attrName, value) {
        if (String(attrName).toLowerCase() === 'download') {
          var desired = document.documentElement.getAttribute('data-fims-dl-name-v26');
          if (desired) {
            var m = String(value).match(/\.([A-Za-z0-9]{1,5})$/);
            var ext = m ? '.' + m[1] : '';
            value = desired + ext;
            // v2.8.8: tandai nama yang baru saja diterapkan, supaya panel tahu
            // unduhan file ini sudah terpicu (tombol FIMS tidak lagi muter).
            try {
              var _el = document.documentElement;
              var _c = parseInt(_el.getAttribute('data-fims-dl-fired-v26') || '0', 10) || 0;
              _el.setAttribute('data-fims-dl-fired-v26', String(_c + 1));
              _el.setAttribute('data-fims-dl-fired-name-v26', desired);
            } catch (e) { /* penanda gagal, panel tetap jalan pakai timeout */ }
            // v2.8.9: tampung href + nama file hasil rename sedini mungkin untuk
            // alur folder via GM_download (klik anchor dicegat di bawah).
            try {
              if (this.href) document.documentElement.setAttribute('data-fims-dl-href-v26', this.href);
              document.documentElement.setAttribute('data-fims-dl-file-v26', value);
            } catch (e) {}
          }
        }
        return origSetAttr.call(this, attrName, value);
      };
      try {
        Object.defineProperty(HTMLAnchorElement.prototype, 'download', {
          configurable: true,
          enumerable: true,
          get: function () { return this.getAttribute('download') || ''; },
          set: function (v) {
            var desired = document.documentElement.getAttribute('data-fims-dl-name-v26');
            if (desired) {
              var mm = String(v).match(/\.([A-Za-z0-9]{1,5})$/);
              var ee = mm ? '.' + mm[1] : '';
              v = desired + ee;
              // v2.8.8: tandai rename sudah diterapkan (lihat setAttribute di atas).
              try {
                var _el2 = document.documentElement;
                var _c2 = parseInt(_el2.getAttribute('data-fims-dl-fired-v26') || '0', 10) || 0;
                _el2.setAttribute('data-fims-dl-fired-v26', String(_c2 + 1));
                _el2.setAttribute('data-fims-dl-fired-name-v26', desired);
              } catch (e) { /* penanda gagal, panel tetap jalan pakai timeout */ }
              // v2.8.9: tampung href + nama file hasil rename (lihat setAttribute).
              try {
                if (this.href) document.documentElement.setAttribute('data-fims-dl-href-v26', this.href);
                document.documentElement.setAttribute('data-fims-dl-file-v26', v);
              } catch (e) {}
            }
            origSetAttr.call(this, 'download', v);
          },
        });
      } catch (e) { /* properti tidak bisa di-override di browser ini, setAttribute tetap jalan */ }
      // v2.8.9: FOLDER PER KONTRAK — cegat klik anchor download supaya file
      // bisa diunduh ulang via GM_download ke "Folder/file" (Chrome men-strip
      // "/" pada atribut download, jadi anchor tidak bisa membuat subfolder).
      // Pemicu download FIMS bisa berupa .click() atau dispatchEvent('click');
      // keduanya dicegat. Kalau pemicunya cara lain (mis. window.location),
      // cegatan tidak kena dan file tetap terunduh lewat anchor seperti biasa.
      function shouldInterceptAnchor(a) {
        try {
          if (!a || a.tagName !== 'A') return false;
          if (document.documentElement.getAttribute('data-fims-dl-allow-anchor-v26') === '1') return false;
          var desired = document.documentElement.getAttribute('data-fims-dl-name-v26');
          var folder = document.documentElement.getAttribute('data-fims-dl-folder-v26');
          if (!desired || !folder) return false;
          var dl = a.getAttribute('download');
          if (!dl) return false;
          return true;
        } catch (e) { return false; }
      }
      function interceptAnchor(a) {
        try {
          var el = document.documentElement;
          if (a.href) el.setAttribute('data-fims-dl-href-v26', a.href);
          var dl = a.getAttribute('download') || '';
          if (dl) el.setAttribute('data-fims-dl-file-v26', dl);
          var desired = el.getAttribute('data-fims-dl-name-v26') || '';
          if (desired) el.setAttribute('data-fims-dl-fired-name-v26', desired);
          try { a.setAttribute('data-fims-dl-pending-v26', '1'); } catch (e2) {}
          return true;
        } catch (e) { return false; }
      }
      try {
        var origAnchorClick = HTMLAnchorElement.prototype.click;
        HTMLAnchorElement.prototype.click = function () {
          if (shouldInterceptAnchor(this)) { interceptAnchor(this); return; }
          return origAnchorClick.call(this);
        };
      } catch (e) { /* click tidak bisa di-override: fallback anchor tetap jalan */ }
      try {
        var origAnchorDispatch = HTMLAnchorElement.prototype.dispatchEvent;
        HTMLAnchorElement.prototype.dispatchEvent = function (ev) {
          if (ev && ev.type === 'click' && shouldInterceptAnchor(this)) {
            interceptAnchor(this);
            return true;
          }
          return origAnchorDispatch.call(this, ev);
        };
      } catch (e) { /* dispatchEvent tidak bisa di-override: fallback anchor tetap jalan */ }
    } catch (e) { /* helper gagal dipasang, unduhan tetap jalan dengan nama server */ }
  }

  function injectPageHelper() {
    if (window.__fimsDlHelperInjectedV21) return;
    window.__fimsDlHelperInjectedV21 = true;
    try {
      const s = document.createElement('script');
      s.textContent = '(' + pageHelper.toString() + ')();';
      (document.head || document.documentElement).appendChild(s);
      s.remove();
    } catch (e) { /* CSP / injeksi diblokir: unduhan tetap jalan, rename mungkin gagal */ }
  }

  // v2.3.0: PENAMAAN PAKAI NAMA CUSTOMER (user 2026-11-03).
  // Folder akta di Drive sudah memakai nama customer, jadi file hasil
  // download juga memakai nama customer supaya langsung cocok dengan
  // nama folder, tanpa perlu dicocokkan lewat Nama BPKB lagi.
  // Deteksi Customer, urutannya:
  //  1) Bagian 'Data Customer' di halaman: cari label 'Nama' / 'Nama Customer'
  //     / 'Nama Pemohon' di dalam bagian itu, ambil nilai di sebelahnya
  //     (sel tabel berikutnya, atau teks setelah titik dua).
  //  2) Tabel apa pun yang headernya mengandung 'Nama Customer' / 'Nama Pemohon'.
  //  3) Fallback: Nama BPKB dari tabel Collateral, hanya kalau Customer
  //     tidak ketemu sama sekali, dan status panel akan bilang itu fallback
  //     supaya user bisa koreksi manual di kotak Nama Customer.
  // HATI-HATI: untuk baris pihak ketiga, Customer != Pemberi (BPKB). Jadi
  // fallback BPKB ini hanya darurat, bukan aturan normal.
  function sectionEl(keyword) {
    const els = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6, div, span, p, label, strong, b'));
    for (const el of els) {
      if (norm(el.textContent).toLowerCase() === keyword.toLowerCase()) return el;
    }
    return null;
  }
  function valueAfterLabel(container, labelRe) {
    if (!container) return '';
    const cells = Array.from(container.querySelectorAll('td, th, span, div, p, label'));
    for (let i = 0; i < cells.length; i++) {
      const t = norm(cells[i].textContent);
      if (labelRe.test(t)) {
        // Nilai di sel berikutnya, atau di teks yang sama setelah titik dua.
        const afterColon = t.split(':').slice(1).join(':').trim();
        if (afterColon && !labelRe.test(afterColon)) return afterColon;
        if (cells[i + 1]) {
          const v = norm(cells[i + 1].textContent);
          if (v) return v;
        }
      }
    }
    // Fallback teks mentah bagian itu: 'Nama : <nilai>' di baris berikutnya.
    const txt = norm(container.textContent);
    const m = txt.match(/Nama(?: Customer| Pemohon)?\s*:\s*([^\n]+)/i);
    return m ? norm(m[1]) : '';
  }
  // v2.6.0: perbaikan deteksi Nama Customer dari screenshot user 2026-11-03.
  // Bug v2.3-v2.5: deteksi lama bisa mengembalikan kata "Nama" itu sendiri
  // (labelnya, bukan nilainya), karena ia mengambil 'sel berikutnya' dalam
  // urutan document.querySelectorAll, yang belum tentu sel nilai — struktur
  // kartu Data Customer di FIMS adalah baris label : nilai, dan sel
  // berikutnya dalam urutan dokumen bisa jadi elemen pembungkus / label lain.
  // Cara baru: cari elemen label yang teksnya persis "Nama" / "Nama Customer"
  // / "Nama Pemohon", lalu naik ke BARIS-nya (ancestor terdekat yang teksnya
  // hanya baris itu, bukan seluruh kartu), dan ambil nilai dari teks baris
  // itu sendiri setelah "Nama :" — jadi tidak mungkin lagi tertukar dengan
  // label. Nilai yang persis sama dengan label ("Nama", "Nama Customer",
  // "Nama Pemohon", ":", "-") selalu DITOLAK sebagai bukan-nama.
  const LABEL_LIKE = ['nama', 'nama customer', 'nama pemohon', 'nama bpkb', ':', '-', ''];
  function cleanCustomerValue(raw) {
    let v = norm(raw || '').replace(/^[:\s]+/, '').trim();
    // Potong kalau teks baris ternyata ikut membawa label berikutnya.
    const cut = v.search(/\s+(Alamat|Tanggal Lahir|No\.?\s*KTP|Telepon|HP|Email)\s*:/i);
    if (cut > 0) v = v.slice(0, cut).trim();
    if (LABEL_LIKE.indexOf(v.toLowerCase()) !== -1) return '';
    if (v.length < 2 || v.length > 100) return '';
    return v;
  }
  function detectCustomerNameFromRows() {
    const labels = Array.from(document.querySelectorAll('td, th, span, div, label, p'));
    for (const el of labels) {
      const t = norm(el.textContent).toLowerCase();
      if (t !== 'nama' && t !== 'nama customer' && t !== 'nama pemohon') continue;
      // Naik ke baris: ancestor yang teksnya diawali "Nama" + ":" dan tidak
      // mengandung label baris lain (Alamat / Tanggal Lahir / No. KTP).
      let node = el.parentElement;
      for (let depth = 0; depth < 5 && node; depth++) {
        const rowText = norm(node.textContent);
        if (/^Nama( Customer| Pemohon)?\s*:/i.test(rowText) &&
            !/Alamat\s*:/i.test(rowText) &&
            !/Tanggal Lahir\s*:/i.test(rowText) &&
            !/No\.?\s*KTP\s*:/i.test(rowText)) {
          const m = rowText.match(/^Nama( Customer| Pemohon)?\s*:\s*(.+)$/i);
          if (m) {
            const v = cleanCustomerValue(m[2]);
            if (v) return v;
          }
          break;
        }
        node = node.parentElement;
      }
      // Cadangan: nilai ada di elemen saudara berikutnya (struktur tabel).
      let sib = el.nextElementSibling;
      while (sib) {
        const v = cleanCustomerValue(sib.textContent);
        if (v) return v;
        sib = sib.nextElementSibling;
      }
    }
    return '';
  }
  function detectCustomerName() {
    const fromRows = detectCustomerNameFromRows();
    if (fromRows) return fromRows;
    // 1) Bagian Data Customer: cari container terdekat dari heading itu.
    const head = sectionEl('Data Customer') || sectionEl('DATA CUSTOMER');
    if (head) {
      let container = head.closest('div, section, table, form') || head.parentElement;
      // Naik sampai container yang cukup besar untuk memuat label Nama.
      for (let i = 0; i < 4 && container; i++) {
        const v = valueAfterLabel(container, /^(Nama( Customer| Pemohon)?)$/i);
        const cv = cleanCustomerValue(v); if (cv) return cv;
        if (container.parentElement) container = container.parentElement;
      }
    }
    // 2) Tabel dengan header Nama Customer / Nama Pemohon.
    for (const table of Array.from(document.querySelectorAll('table'))) {
      const headerCells = Array.from(table.querySelectorAll('th')).map((th) => norm(th.textContent).toLowerCase());
      let colIdx = headerCells.findIndex((h) => h === 'nama customer' || h === 'nama pemohon' || h === 'nama');
      let dataRows = Array.from(table.querySelectorAll('tbody tr'));
      if (colIdx === -1) {
        const firstRow = table.querySelector('tr');
        if (!firstRow) continue;
        const firstRowCells = Array.from(firstRow.querySelectorAll('td, th')).map((c) => norm(c.textContent).toLowerCase());
        colIdx = firstRowCells.findIndex((h) => h === 'nama customer' || h === 'nama pemohon');
        if (colIdx === -1) continue;
        dataRows = Array.from(table.querySelectorAll('tr')).slice(1);
      }
      for (const row of dataRows) {
        const cells = Array.from(row.querySelectorAll('td'));
        if (cells.length <= colIdx) continue;
        const v = norm(cells[colIdx].textContent);
        const cv = cleanCustomerValue(v); if (cv) return cv;
      }
    }
    return '';
  }
  function detectPemberiName() {
    const tables = Array.from(document.querySelectorAll('table'));
    for (const table of tables) {
      const headerCells = Array.from(table.querySelectorAll('th'));
      let headers = headerCells.map((th) => norm(th.textContent).toLowerCase());
      let colIdx = headers.indexOf('nama bpkb');
      let dataRows = Array.from(table.querySelectorAll('tbody tr'));
      if (colIdx === -1) {
        const firstRow = table.querySelector('tr');
        if (!firstRow) continue;
        const firstRowCells = Array.from(firstRow.querySelectorAll('td, th')).map((c) => norm(c.textContent).toLowerCase());
        colIdx = firstRowCells.indexOf('nama bpkb');
        if (colIdx === -1) continue;
        dataRows = Array.from(table.querySelectorAll('tr')).slice(1);
      }
      for (const row of dataRows) {
        const cells = Array.from(row.querySelectorAll('td'));
        if (cells.length <= colIdx) continue;
        const v = norm(cells[colIdx].textContent);
        if (v && v.toLowerCase() !== 'nama bpkb') return v;
      }
    }
    return '';
  }
  function autoFillPemberiOnScan() {
    const input = document.getElementById('fims-dl-pemberi-v26');
    if (!input) return '';
    let customer = detectCustomerName();
    if (customer && LABEL_LIKE.indexOf(customer.toLowerCase()) !== -1) customer = '';
    const fallback = customer ? '' : detectPemberiName();
    const detected = customer || fallback;
    const current = norm(input.value);
    if (!detected) return current;
    if (!current || current === lastAutoCustomer || current === lastAutoPemberi) {
      input.value = detected;
      lastAutoCustomer = customer || '';
      lastAutoPemberi = fallback || '';
      return detected;
    }
    return current;
  }

// v2.5.0: fungsi ini HILANG di v2.3.0 saat penamaan diubah ke Customer,
  // sehingga Scan dan Download memanggil fungsi yang tidak ada (ReferenceError)
  // dan diam-diam gagal sebelum menampilkan daftar / mengunduh. Ini penyebab
  // 'tombol Scan tidak bisa' dan 'malah jadi tidak fungsi' di v2.3/v2.4.
  // Dikembalikan di sini, dan Scan dibungkus try/catch supaya deteksi nama
  // tidak akan pernah lagi mematikan Scan.
  function getPemberiName() {
    const input = document.getElementById('fims-dl-pemberi-v26');
    return norm(input ? input.value : '');
  }

  // --- Animasi sedang bekerja: spinner + progress bar + tombol berdenyut ---
  function setWorking(on) {
    const spinner = document.getElementById('fims-dl-spinner-v26');
    const btn = document.getElementById('fims-dl-all-v26');
    if (spinner) spinner.style.display = on ? 'inline-block' : 'none';
    if (btn) btn.style.animation = on ? 'fims-pulse-v26 1s ease-in-out infinite' : '';
    if (!on) {
      const bar = document.getElementById('fims-dl-progress-bar-v26');
      if (bar) bar.style.width = '0%';
    }
  }

  function setProgress(pct) {
    const bar = document.getElementById('fims-dl-progress-bar-v26');
    if (bar) bar.style.width = Math.max(0, Math.min(100, pct)) + '%';
    const label = document.getElementById('fims-dl-progress-label-v26');
    if (label) label.textContent = Math.round(Math.max(0, Math.min(100, pct))) + '%';
  }

  // v2.4.0: kepastian sudah diunduh. Panel berubah HIJAU dan banner
  // 'Sudah diunduh' muncul hanya kalau SEMUA langkah selesai (semua dokumen
  // + TXT terakhir), bukan di tengah jalan. Keadaan hijau ini bertahan di
  // halaman ini sampai download baru dimulai atau Stop diklik, jadi user
  // tidak perlu menebak-nebak apakah tadi sudah selesai atau belum.
  // v2.8.10: kembali ke daftar fidusia TANPA refresh.
  // Kalau halaman ini dibuka DARI daftar (ada history kembali + referrer
  // adalah halaman daftar), history.back() memulihkan daftar dari bfcache —
  // tanpa reload, jadi filter/paginasi/scroll tetap seperti semula.
  // v2.8.13: kalau TIDAK dibuka dari daftar (langsung / tab baru), TIDAK
  // ada navigasi — ganti alamat URL terbukti terpental ke halaman login.
  // v2.8.12: cek apakah referrer adalah halaman daftar PERSIS (bukan
  // halaman detail kontrak lain di bawah /fims/fiducia/).
  function isListReferrer(ref) {
    try {
      const u = new URL(ref);
      return u.hostname === 'fims.fifgroup.co.id' &&
        (u.pathname === '/fims/fiducia' || u.pathname === '/fims/fiducia/');
    } catch (e) { return false; }
  }

  // v2.8.13: apakah bisa kembali ke daftar TANPA ganti alamat?
  // Hanya bila detail dibuka DARI daftar di tab yang sama (referrer =
  // halaman daftar persis + ada history kembali). Kalau tidak, TIDAK ADA
  // cara kembali yang aman — ganti alamat URL terbukti terpental ke login.
  function canGoBack() {
    try {
      return isListReferrer(document.referrer || '') && window.history.length > 1;
    } catch (e) { return false; }
  }

  // v2.8.13: kembali ke daftar HANYA via history.back() (tanpa ganti
  // alamat, tanpa request baru). Mengembalikan true bila back() dijalankan,
  // false bila tidak bisa (tab terpisah) — pemanggil menampilkan arahan.
  function goBackToList() {
    if (canGoBack()) {
      window.history.back();
      return true;
    }
    log('Tab ini dibuka terpisah dari daftar — tutup tab ini dan kembali ke tab daftar (tab daftarnya masih terbuka).');
    return false;
  }

  function setCompleted(on, docCount, txtName) {
    const panel = document.getElementById('fims-dl-panel-v26');
    const banner = document.getElementById('fims-dl-done-v26');
    const backBtn = document.getElementById('fims-dl-back-v26');
    const header = document.getElementById('fims-dl-head-v26');
    const btn = document.getElementById('fims-dl-all-v26');
    if (!panel) return;
    if (on) {
      panel.style.background = '#111827';
      panel.style.borderColor = '#16a34a';
      if (header) header.style.background = 'linear-gradient(135deg,#064e3b,#047857)';
      if (banner) {
        banner.style.display = 'block';
        const customerInput = document.getElementById('fims-dl-pemberi-v26');
        const customerName = customerInput ? norm(customerInput.value) : '';
        // v2.8.13: hanya janji auto-kembali bila back() memang bisa.
        const autoBack = canGoBack();
        banner.textContent = '✓ Download selesai · ' + docCount + ' dokumen + TXT' +
          (customerName ? '\n(' + customerName + ')' : '') +
          (currentFolderName ? '\nFolder: ' + currentFolderName : '') +
          (autoBack ? '\nOtomatis kembali ke daftar dalam 3 detik…' :
            '\nTab ini dibuka terpisah dari daftar — tutup tab ini untuk kembali ke tab daftar.');
      }
      if (backBtn) backBtn.style.display = 'block';
      // v2.8.11 + v2.8.13: tekan tombol kembali OTOMATIS 3 detik setelah
      // selesai — HANYA bila back() bisa (tanpa ganti alamat).
      if (backTimer) { clearTimeout(backTimer); backTimer = null; }
      if (canGoBack()) {
        backTimer = setTimeout(() => { backTimer = null; goBackToList(); }, 3000);
      }
      if (btn) btn.textContent = '✓ Download selesai — Ulangi?';
    } else {
      // v2.8.11: batalkan auto-kembali kalau download baru / Stop.
      if (backTimer) { clearTimeout(backTimer); backTimer = null; }
      panel.style.background = '#111827';
      panel.style.borderColor = '#374151';
      if (header) header.style.background = 'linear-gradient(135deg,#0b1220,#1f2937)';
      if (banner) banner.style.display = 'none';
      if (backBtn) backBtn.style.display = 'none';
    }
  }

  // --- Suara selesai: ding-dong (880 Hz lalu 659 Hz), tanpa file eksternal ---
  // v2.4.0: bunyi selesai baru, lebih jelas dan lebih enak didengar dari
  // ding-dong lama (880 lalu 659 Hz). Nada naik 4 nada: C5 - E5 - G5 - C6,
  // gelombang triangle supaya lebih hangat, volume sedikit lebih besar,
  // tanpa file suara eksternal (Web Audio saja, konteks sudah disiapkan
  // sejak klik Download supaya tidak diblokir browser).
  // Suara selesai: jingle chiptune lucu bergaya game retro (naik, ceria, singkat).
  // Dibuat via Web Audio; tidak memerlukan file suara eksternal.
  function playCompletionSound() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const ctx = audioCtx;
      const melody = [
        { f: 659.25, at: 0.00, d: 0.12 },
        { f: 783.99, at: 0.13, d: 0.12 },
        { f: 987.77, at: 0.26, d: 0.14 },
        { f: 1318.51, at: 0.43, d: 0.22 },
        { f: 1046.50, at: 0.68, d: 0.13 },
        { f: 1318.51, at: 0.83, d: 0.30 }
      ];
      melody.forEach((n, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + n.at;
        osc.type = 'square';
        osc.frequency.setValueAtTime(n.f, t);
        // Sedikit efek pitch-bend agar terdengar seperti game/toy notification.
        if (i === 0 || i === 3) {
          osc.frequency.setValueAtTime(n.f * 0.94, t);
          osc.frequency.exponentialRampToValueAtTime(n.f, t + 0.055);
        }
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.105, t + 0.012);
        gain.gain.setValueAtTime(0.085, t + Math.max(0.025, n.d - 0.035));
        gain.gain.exponentialRampToValueAtTime(0.0001, t + n.d);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + n.d + 0.015);
      });

      // Dua bunyi "pop" lembut sebagai aksen penutup.
      [0.96, 1.08].forEach((at, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = ctx.currentTime + at;
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i ? 1046 : 880, t);
        osc.frequency.exponentialRampToValueAtTime(i ? 1568 : 1320, t + 0.07);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.075, t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.13);
      });
    } catch (e) { /* suara diblokir browser: proses tetap selesai, hanya tanpa bunyi */ }
  }
  function playDingDong() { playCompletionSound(); }

  function createPanel() {
    if (document.getElementById('fims-dl-panel-v26') || !document.body) return;
    if (!document.getElementById('fims-dl-style-v26')) {
      const style = document.createElement('style');
      style.id = 'fims-dl-style-v26';
      style.textContent = `
        @keyframes fims-spin-v26 { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes fims-pulse-v26 { 0%,100% { opacity:1; } 50% { opacity:.68; } }
        #fims-dl-panel-v26 { color-scheme:dark; }
        #fims-dl-panel-v26, #fims-dl-panel-v26 * { box-sizing:border-box; }
        #fims-dl-panel-v26 * { min-width:0; }
        #fims-dl-panel-v26 input { max-width:100%; }
        #fims-dl-panel-v26 #fims-dl-done-v26, #fims-dl-panel-v26 #fims-dl-status-v26 { white-space:pre-line; overflow-wrap:anywhere; word-break:break-word; }
        #fims-dl-panel-v26 .fims-card { overflow:hidden; }
        #fims-dl-panel-v26 { min-width:205px; }
        #fims-dl-panel-v26 #fims-dl-body-v26 { width:100%; overflow:visible; }
        #fims-dl-panel-v26 #fims-dl-list-v26 { overflow-wrap:anywhere; word-break:break-word; }
        #fims-dl-panel-v26 { overflow:visible; }
        #fims-dl-panel-v26 #fims-dl-head-v26 { flex:none; }
        #fims-dl-panel-v26 #fims-dl-body-v26 { flex:none; overflow:visible; }

        #fims-dl-panel-v26 * { box-sizing:border-box; }
        #fims-dl-panel-v26 button {
          box-sizing:border-box !important;
          display:block !important;
          width:100% !important;
          max-width:100% !important;
          min-width:0 !important;
          white-space:normal !important;
          overflow-wrap:anywhere !important;
          word-break:break-word !important;
          line-height:1.35 !important;
          font:inherit;
          border-radius:10px;
          transition:background .18s,border-color .18s,transform .18s;
        }
        #fims-dl-panel-v26 #fims-dl-all-v26 {
          width:100% !important;
          max-width:100% !important;
          min-width:0 !important;
          padding-left:6px !important;
          padding-right:6px !important;
        }
        #fims-dl-panel-v26 button:active { transform:scale(.985); }
        #fims-dl-panel-v26 input { color:#f9fafb; background:#0b1220; }
        #fims-dl-panel-v26 input::placeholder { color:#6b7280; }
        #fims-dl-panel-v26 input:focus { outline:2px solid #10b981; outline-offset:1px; }
        #fims-dl-panel-v26 .fims-muted { color:#9ca3af; }
        #fims-dl-panel-v26 .fims-card { background:#0b1220; border:1px solid #273449; border-radius:10px; padding:7px 8px; min-width:0; }
        #fims-dl-panel-v26 .fims-action { cursor:pointer; }
        #fims-dl-panel-v26 .fims-action:hover { filter:brightness(1.15); }
        #fims-dl-list-v26 { max-height:none; overflow:visible; padding:8px 9px; background:#0b1220; border:1px solid #273449; border-radius:10px; line-height:1.65; overflow-wrap:anywhere; }
      `;
      document.head.appendChild(style);
    }

    const panel = document.createElement('div');
    panel.id = 'fims-dl-panel-v26';
    panel.style.cssText = [
      'position:fixed', 'left:16px', 'bottom:16px', 'z-index:2147483647',
      'width:272px', 'height:auto', 'min-width:215px', 'min-height:0',
      'max-width:calc(100vw - 20px)', 'max-height:none',
      'background:#111827',
      'border:1px solid #374151', 'border-radius:18px', 'padding:0',
      'overflow:visible', 'display:flex', 'flex-direction:column',
      'font-family:Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif',
      'font-size:13px', 'color:#f9fafb', 'box-shadow:0 18px 48px rgba(0,0,0,.38)',
    ].join(';');

    // Ukuran panel dapat diubah dari handle kanan-bawah dan disimpan per browser.
    const savedSize = loadPanelSize();
    if (savedSize) {
      panel.style.width = savedSize + 'px';
    }

    panel.innerHTML =
      '<div id="fims-dl-head-v26" style="background:linear-gradient(135deg,#0b1220,#1f2937);display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-bottom:1px solid #273449">' +
        '<div style="display:flex;align-items:center;gap:7px;min-width:0">' +
          '<div style="width:23px;height:23px;flex:none;border-radius:7px;background:#064e3b;color:#6ee7b7;display:grid;place-items:center;font-size:12px">↓</div>' +
          '<div style="min-width:0"><div style="font-size:12px;font-weight:700;letter-spacing:0">FIMS Downloader</div><div class="fims-muted" style="font-size:9px;margin-top:1px">v2.8.27</div></div>' +
        '</div>' +
        '<button id="fims-dl-min-v26" class="fims-action" title="Minimize / kembalikan" style="padding:3px 8px;background:#273449;color:#d1d5db;border:1px solid #3b475b">—</button>' +
      '</div>' +
      '<div id="fims-dl-body-v26" style="padding:8px;display:grid;gap:7px;min-height:0;overflow:visible;min-width:0">' +
        '<div id="fims-dl-done-v26" style="display:none;box-sizing:border-box;width:100%;min-width:0;max-width:100%;padding:8px 9px;background:#052e24;border:1px solid #059669;border-radius:9px;color:#a7f3d0;font-weight:650;font-size:11px;line-height:1.45;white-space:pre-line;overflow-wrap:anywhere;word-break:break-word"></div>' +
        '<button id="fims-dl-back-v26" class="fims-action" title="Kembali ke daftar tanpa ganti alamat (tombol Back browser). Kalau tab ini dibuka terpisah, tutup tab ini saja." style="display:none;width:100%;height:36px;padding:8px;background:#1f2937;border:1px solid #374151;color:#e5e7eb;font-size:11.5px;font-weight:700">← &nbsp;Kembali ke Daftar</button>' +
        '<div class="fims-card" style="display:grid;gap:4px;min-width:0">' +
          '<div style="display:flex;justify-content:space-between;align-items:center"><label for="fims-dl-pemberi-v26" class="fims-muted" style="font-size:10px;font-weight:750;letter-spacing:.09em">CUSTOMER</label><span style="font-size:10px;color:#6ee7b7">AUTO DETECT</span></div>' +
          '<input id="fims-dl-pemberi-v26" type="text" style="width:100%;padding:9px 10px;border:1px solid #374151;border-radius:9px;font-size:13px" placeholder="Nama customer">' +
        '</div>' +
        '<label style="display:flex;align-items:center;gap:7px;font-weight:600;color:#d1d5db;font-size:11.5px;cursor:pointer">' +
          '<input type="checkbox" id="fims-dl-folder-v26" checked style="accent-color:#10b981;width:15px;height:15px;flex:none"> Folder per kontrak' +
          '<span id="fims-dl-folder-name-v26" class="fims-muted" style="font-size:10px;font-weight:400;margin-left:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:52%"></span>' +
        '</label>' +
        '<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:5px;min-width:0">' +
          '<div class="fims-card"><div class="fims-muted" style="font-size:8px;font-weight:700;letter-spacing:.025em;white-space:nowrap">UPLOADED</div><div id="fims-dl-uploaded-count-v26" style="font-size:17px;font-weight:750;color:#6ee7b7;margin-top:1px">—</div><div class="fims-muted" style="font-size:10px">Siap diunduh</div></div>' +
          '<div class="fims-card"><div class="fims-muted" style="font-size:8px;font-weight:700;letter-spacing:0;white-space:nowrap">NOT UPLOADED</div><div id="fims-dl-missing-count-v26" style="font-size:17px;font-weight:750;color:#fbbf24;margin-top:1px">—</div><div class="fims-muted" style="font-size:10px">Dilewati</div></div>' +
        '</div>' +
        '<div style="display:grid;gap:7px">' +
          '<div style="display:flex;align-items:flex-start;gap:7px;min-height:20px;min-width:0;width:100%;background:#0b1220;border:1px solid #273449;border-radius:10px;padding:7px 8px"><span id="fims-dl-spinner-v26" style="display:none;width:13px;height:13px;flex:none;margin-top:2px;border:2px solid #374151;border-top-color:#34d399;border-radius:50%;animation:fims-spin-v26 .8s linear infinite"></span><span id="fims-dl-status-v26" style="display:block;flex:1 1 0;min-width:0;max-width:100%;font-size:10.5px;line-height:1.4;white-space:normal;overflow-wrap:anywhere;word-break:break-word;color:#d1d5db">Scan dokumen untuk memulai.</span></div>' +
          '<div style="height:6px;background:#273449;border-radius:99px;overflow:hidden"><div id="fims-dl-progress-bar-v26" style="height:100%;width:0%;background:linear-gradient(90deg,#059669,#34d399);border-radius:99px;transition:width .35s"></div></div>' +
          '<div style="display:flex;justify-content:space-between"><span class="fims-muted" style="font-size:10px">PROGRESS</span><span id="fims-dl-progress-label-v26" class="fims-muted" style="font-size:10px">0%</span></div>' +
        '</div>' +
        '<div style="display:grid;gap:7px">' +
          '<button id="fims-dl-list-toggle-v26" class="fims-action" style="width:100%;padding:8px 10px;text-align:left;display:flex;justify-content:space-between;align-items:center;background:#172235;color:#d1d5db;border:1px solid #2d3b50;font-size:11.5px;font-weight:650"><span>Daftar dokumen <span id="fims-dl-list-count-v26" style="color:#9ca3af;font-weight:500">(belum scan)</span></span><span id="fims-dl-list-chevron-v26">＋</span></button>' +
          '<div id="fims-dl-list-wrap-v26" style="display:none"><div id="fims-dl-list-v26" style="font-size:11.5px;color:#d1d5db">Belum ada data.</div></div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:minmax(0,1fr);gap:7px;width:100%;min-width:0;max-width:100%;overflow:hidden">' +
          '<button id="fims-dl-scan-v26" class="fims-action" title="Scan dokumen — shortcut Alt+S (scan lalu download)" style="width:100%;height:38px;padding:8px;background:#1f2937;border:1px solid #374151;color:#e5e7eb;font-size:11.5px;font-weight:700">↻ &nbsp;Scan</button>' +
          '<button id="fims-dl-all-v26" class="fims-action" title="Download semua — shortcut Alt+Shift+D" style="width:100%;height:38px;padding:8px;background:#059669;border:1px solid #10b981;color:#fff;font-weight:750;font-size:12px;box-shadow:0 5px 14px rgba(5,150,105,.2)">↓ &nbsp;Download Semua</button>' +
          '<button id="fims-dl-stop-v26" class="fims-action" style="width:100%;height:38px;padding:8px;background:#1f2937;border:1px solid #374151;color:#fca5a5;font-size:11.5px;font-weight:700">■ &nbsp;Stop</button>' +
        '</div>' +
        '<div style="display:grid;gap:7px;background:linear-gradient(160deg,#0b1220,#132033);border:1px solid #1d4ed8;border-radius:12px;padding:9px">' +
          '<div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:10px;font-weight:800;letter-spacing:.12em;color:#93c5fd">ANTREAN DOWNLOAD</span><span id="fims-dl-antrean-info-v26" style="font-size:10px;font-weight:700;color:#0b1220;background:#34d399;border-radius:99px;padding:1px 8px"></span></div>' +
          '<div id="fims-dl-antrean-cur-v26" style="font-size:14px;font-weight:800;color:#f9fafb;line-height:1.3;overflow-wrap:anywhere">—</div>' +
          '<textarea id="fims-dl-antrean-v26" rows="4" style="width:100%;padding:8px;border:1px solid #2d3b50;border-radius:9px;font-size:11px;background:#0b1220;color:#f9fafb" placeholder="Satu baris: nomor kontrak|nama customer"></textarea>' +
          '<div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">' +
            '<button id="fims-dl-start-v26" class="fims-action" style="height:40px;padding:8px;background:#059669;border:1px solid #10b981;color:#fff;font-size:12px;font-weight:800;border-radius:10px">\u25b6 Mulai (Alt+S)</button>' +
            '<button id="fims-dl-next-v26" class="fims-action" style="height:40px;padding:8px;background:#2563eb;border:1px solid #3b82f6;color:#fff;font-size:12px;font-weight:800;border-radius:10px">Next \u25b6 (Alt+D)</button>' +
          '</div>' +
        '</div>' +
        '<div class="fims-muted" style="font-size:10px;line-height:1.5">Shortcut: <b style="color:#d1d5db">Alt+Shift+S</b> Scan &nbsp;·&nbsp; <b style="color:#d1d5db">Alt+Shift+D</b> Download</div>' +
      '</div>';

    document.body.appendChild(panel);

    // Handle resize di sudut kanan-bawah: tarik untuk mengubah lebar panel, tersimpan otomatis.
    const grip = document.createElement('div');
    grip.id = 'fims-dl-resize-v26';
    grip.title = 'Tarik untuk mengubah lebar panel';
    grip.textContent = '\u2198';
    grip.style.cssText = 'position:absolute;right:3px;bottom:3px;width:15px;height:15px;cursor:nwse-resize;z-index:2;font-size:11px;line-height:15px;color:#6b7280;text-align:center;user-select:none;';
    panel.appendChild(grip);
    grip.addEventListener('mousedown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startW = panel.getBoundingClientRect().width;
      const onMove = (ev) => {
        const w = Math.max(215, Math.min(startW + (ev.clientX - startX), window.innerWidth - 20));
        panel.style.width = w + 'px';
      };
      const onUp = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        savePanelSize(panel);
      };
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });
    document.getElementById('fims-dl-min-v26').addEventListener('click', () => {
      const body = document.getElementById('fims-dl-body-v26');
      const btn = document.getElementById('fims-dl-min-v26');
      const minimized = body.style.display === 'none';
      body.style.display = minimized ? 'grid' : 'none';
      btn.textContent = minimized ? '—' : '□';
    });
    document.getElementById('fims-dl-list-toggle-v26').addEventListener('click', () => {
      const wrap = document.getElementById('fims-dl-list-wrap-v26');
      const open = wrap.style.display === 'none';
      wrap.style.display = open ? 'block' : 'none';
      document.getElementById('fims-dl-list-chevron-v26').textContent = open ? '−' : '＋';
    });

    try {
      let detectedCustomer = detectCustomerName();
      if (detectedCustomer && LABEL_LIKE.indexOf(detectedCustomer.toLowerCase()) !== -1) detectedCustomer = '';
      const detectedFallback = detectedCustomer ? '' : detectPemberiName();
      if (detectedCustomer || detectedFallback) {
        document.getElementById('fims-dl-pemberi-v26').value = detectedCustomer || detectedFallback;
        lastAutoCustomer = detectedCustomer;
        lastAutoPemberi = detectedFallback;
      }
    } catch (e) { /* deteksi awal gagal: Scan tetap tersedia */ }
    document.getElementById('fims-dl-next-v26').addEventListener('click', antreanNext);
    document.getElementById('fims-dl-start-v26').addEventListener('click', () => { antreanSyncFromBox(); if (antrean.queue.length) antreanStart(); else { scan(); setTimeout(downloadAll, 1000); } });
    const antreanTa = document.getElementById('fims-dl-antrean-v26');
    if (antreanTa) antreanTa.addEventListener('change', () => { antreanSyncFromBox(); antreanRender(); });
    antreanRender();
    document.getElementById('fims-dl-scan-v26').addEventListener('click', scan);
    document.getElementById('fims-dl-all-v26').addEventListener('click', downloadAll);
    document.getElementById('fims-dl-stop-v26').addEventListener('click', stop);
    document.getElementById('fims-dl-back-v26').addEventListener('click', goBackToList);
    // v2.8.9: checkbox folder per kontrak (tersimpan per browser).
    try {
      folderMode = localStorage.getItem(FOLDER_MODE_KEY) !== '0';
    } catch (e) { folderMode = true; }
    const folderChk = document.getElementById('fims-dl-folder-v26');
    if (folderChk) {
      folderChk.checked = folderMode && HAS_GM_DL;
      folderChk.disabled = !HAS_GM_DL;
      folderChk.title = HAS_GM_DL ? 'Tiap kontrak diunduh ke folder sendiri di dalam folder Downloads' : 'GM_download tidak tersedia di manager ini — folder per kontrak nonaktif';
      folderChk.addEventListener('change', () => {
        folderMode = folderChk.checked;
        try { localStorage.setItem(FOLDER_MODE_KEY, folderMode ? '1' : '0'); } catch (e) {}
        updateFolderLabel();
        log(folderMode ? 'Folder per kontrak AKTIF — file masuk folder "{NoKontrak} - {NAMA CUSTOMER}".' : 'Folder per kontrak NONAKTIF — file masuk folder Downloads seperti biasa.');
      });
    }
    updateFolderLabel();
    injectPageHelper();
  }

  function findRows() {
    const found = new Map();
    const notUploaded = [];
    const spans = Array.from(document.querySelectorAll('span.custom-link-download'));
    spans.forEach((span) => {
      if (span.closest('table')) return;
      const row = span.closest('div.row');
      if (!row) return;
      const ps = Array.from(row.querySelectorAll('p')).map((p) => norm(p.textContent));
      const name = ps[0] || '';
      const status = ps[1] || '';
      if (!name) return;
      if (status === 'Uploaded' || status === '') {
        if (!found.has(name)) found.set(name, span);
      } else if (status === 'Not Uploaded') {
        if (notUploaded.indexOf(name) === -1) notUploaded.push(name);
      }
    });
    Array.from(document.querySelectorAll('span.custom-link-download-disabled')).forEach((sp) => {
      if (sp.closest('table')) return;
      const row = sp.closest('div.row');
      if (!row) return;
      const ps = Array.from(row.querySelectorAll('p')).map((p) => norm(p.textContent));
      const name = ps[0] || '';
      if (name && !found.has(name) && notUploaded.indexOf(name) === -1) notUploaded.push(name);
    });
    if (found.size === 0) {
      Array.from(document.querySelectorAll('a, button'))
        .filter((el) => norm(el.textContent).toLowerCase() === 'download' && !el.disabled && !el.closest('table'))
        .forEach((el) => {
          const row = el.closest('div.row');
          if (!row) return;
          const ps = Array.from(row.querySelectorAll('p')).map((p) => norm(p.textContent));
          const name = ps[0] || '';
          if (name && !found.has(name)) found.set(name, el);
        });
    }
    return { found, notUploaded, totalActive: spans.length };
  }

  function buildQueue(found) {
    const used = {};
    const q = [];
    found.forEach((el, name) => {
      let code = slugify(name);
      if (used[code]) {
        used[code] += 1;
        code = code + '_' + used[code];
      } else {
        used[code] = 1;
      }
      q.push({ name: name, code: code, el: el });
    });
    return q;
  }

  function scan() {
    stop();
    injectPageHelper();
    // v2.2.0: Scan selalu mendeteksi ulang Nama Pemberi dari tabel Collateral
    // yang sedang tampil, jadi kalau tabelnya baru dimuat setelah panel dibuat,
    // atau user pindah kontrak, namanya tetap terisi otomatis tanpa diketik.
    let autoName = '';
    try { autoName = autoFillPemberiOnScan(); } catch (e) { autoName = ''; }
    const { found, notUploaded, totalActive } = findRows();
    queue = buildQueue(found);
    const list = document.getElementById('fims-dl-list-v26');
    const uploadedCount = document.getElementById('fims-dl-uploaded-count-v26');
    const missingCount = document.getElementById('fims-dl-missing-count-v26');
    const listCount = document.getElementById('fims-dl-list-count-v26');
    if (uploadedCount) uploadedCount.textContent = queue.length;
    if (missingCount) missingCount.textContent = notUploaded.length;
    if (listCount) listCount.textContent = '(' + (queue.length + notUploaded.length) + ' item)';
    const pemberi = getPemberiName();
    // v2.8.9: hitung folder tujuan dari No Kontrak + Nama Customer.
    currentFolderName = (folderMode && HAS_GM_DL) ? buildFolderName() : '';
    updateFolderLabel();
    let html = '';
    queue.forEach((item) => {
      const fname = pemberi ? pemberi + '_' + item.code : '(isi Nama Pemberi dulu)';
      html += '<div>✓ ' + item.name + ' → ' + (currentFolderName ? currentFolderName + ' / ' + fname : fname) + '</div>';
    });
    notUploaded.forEach((name) => {
      html += '<div>— ' + name + ' — Not Uploaded, dilewati</div>';
    });
    if (!queue.length && !notUploaded.length) html = '<div>Tidak ada baris dokumen yang ketemu di halaman ini.</div>';
    list.innerHTML = html;
    const btn = document.getElementById('fims-dl-all-v26');
    if (btn) btn.textContent = 'Download Semua + TXT (' + queue.length + ' Uploaded)';
    log('Link Download aktif: ' + totalActive + '. Ketemu ' + queue.length + ' dokumen Uploaded. ' +
      (notUploaded.length ? 'Not Uploaded (' + notUploaded.length + '): ' + notUploaded.join(', ') + '.' : '') +
      (autoName ? ' Nama Customer terdeteksi otomatis, cek di kotak Nama Customer sebelum Download. Kalau yang terisi itu Nama BPKB (fallback, karena Data Customer tidak ketemu), koreksi manual ke nama customer sebelum Download.' : ' Nama Customer TIDAK terdeteksi (Data Customer belum tampil?) - isi manual di kotak Nama Customer, lalu Scan lagi.') +
      (currentFolderName ? ' Folder tujuan: "' + currentFolderName + '".' : (folderMode && !HAS_GM_DL ? ' Folder per kontrak tidak tersedia (GM_download tidak ada di manager ini) — file masuk folder Downloads.' : '')));
    return queue.length;
  }

  // --- TXT Data Kontrak / Data Customer / Daftar Collateral ---
  function cleanText(t) {
    return (t || '').replace(/\r/g, '')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/[ \t]+/g, ' ')
      .replace(/ *\n */g, '\n')
      .trim();
  }

  function sectionText(keyword) {
    const candidates = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, div, p, span, legend, th, td'))
      .filter((el) => norm(el.textContent) === keyword);
    for (const head of candidates) {
      let container = head.parentElement;
      for (let depth = 0; depth < 5 && container; depth++) {
        const txt = cleanText(container.innerText || container.textContent || '');
        if (txt.length > keyword.length + 40) return txt;
        container = container.parentElement;
      }
    }
    return '';
  }

  function collateralTableText() {
    const tables = Array.from(document.querySelectorAll('table'));
    for (const table of tables) {
      const headers = Array.from(table.querySelectorAll('th')).map((th) => norm(th.textContent));
      if (headers.indexOf('Nama BPKB') !== 0) continue;
      const lines = [];
      lines.push(headers.join('\t'));
      table.querySelectorAll('tbody tr').forEach((tr) => {
        lines.push(Array.from(tr.querySelectorAll('td')).map((td) => norm(td.textContent)).join('\t'));
      });
      return lines.join('\n');
    }
    return '';
  }

  // v2.8.9: folderName kosong = cara lama (anchor, tanpa subfolder).
  // done(filename) dipanggil setelah unduhan TXT terpicu (atau gagal).
  function downloadTxtFile(pemberi, folderName, done) {
    const stamp = new Date().toLocaleString('id-ID');
    const kontrak = sectionText('Data Kontrak');
    const customer = sectionText('Data Customer');
    let collateral = sectionText('Daftar Collateral');
    if (!collateral) collateral = collateralTableText();
    const parts = [];
    parts.push('DATA FIMS - DETAIL FIDUCIA');
    parts.push('Nama Customer: ' + (pemberi || '(tidak terdeteksi)'));
    parts.push('Diunduh: ' + stamp);
    parts.push('');
    parts.push('=== DATA KONTRAK ===');
    parts.push(kontrak || '(tidak ketemu di halaman ini)');
    parts.push('');
    parts.push('=== DATA CUSTOMER ===');
    parts.push(customer || '(tidak ketemu di halaman ini)');
    parts.push('');
    parts.push('=== DAFTAR COLLATERAL ===');
    parts.push(collateral || '(tidak ketemu di halaman ini)');
    const content = parts.join('\n');
    const safeName = (pemberi || 'FIMS').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, '_');
    const filename = safeName + '_data_kontrak_customer_collateral.txt';
    document.documentElement.removeAttribute('data-fims-dl-name-v26');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const finish = () => { if (typeof done === 'function') { try { done(filename); } catch (e) {} } };
    // TXT ikut masuk folder kontrak bila GM_download tersedia.
    if (folderName && HAS_GM_DL) {
      gmDownloadFile(url, folderName + '/' + filename, (ok) => {
        if (!ok) {
          const a = document.createElement('a');
          a.href = url;
          a.setAttribute('download', filename);
          document.body.appendChild(a);
          a.click();
          a.remove();
        }
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        finish();
      });
      return filename;
    }
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    finish();
    return filename;
  }

  // v2.8.8: Tunggu sampai rename file yang baru diklik benar-benar diterapkan
  // (helper di halaman menandai data-fims-dl-fired-name-v26 dengan nama file itu),
  // baru lanjut ke file berikut. Kalau tidak ada tanda dalam FIRE_TIMEOUT_MS,
  // lanjut saja sambil memberi peringatan (tombol mungkin gagal / server lambat).
  // v2.8.9: next({ fired, href }) — href = URL file yang ditangkap helper
  // halaman (untuk diunduh ulang via GM_download ke dalam folder). Bila folder
  // aktif tapi href belum ada 2 detik setelah rename terpicu, dianggap anchor
  // sudah jalan sendiri (tanpa folder) dan proses lanjut.
  const FIRE_HREF_GRACE_MS = 2000;
  function waitForFire(desiredBase, next) {
    const start = Date.now();
    const needHref = folderMode && HAS_GM_DL;
    let firedAt = 0;
    const tick = () => {
      if (stopped) { timer = null; return; }
      let firedName = '';
      let href = '';
      try {
        firedName = document.documentElement.getAttribute('data-fims-dl-fired-name-v26') || '';
        href = document.documentElement.getAttribute('data-fims-dl-href-v26') || '';
      } catch (e) { firedName = ''; href = ''; }
      if (firedName === desiredBase) {
        if (!firedAt) firedAt = Date.now();
        if (!needHref || href) { timer = null; next({ fired: true, href: href }); return; }
        if (Date.now() - firedAt >= FIRE_HREF_GRACE_MS) {
          timer = null; next({ fired: true, href: '' }); return;
        }
        timer = setTimeout(tick, FIRE_POLL_MS);
        return;
      }
      if (Date.now() - start >= FIRE_TIMEOUT_MS) {
        log('Peringatan: "' + desiredBase + '" tidak terpicu dalam ' + (FIRE_TIMEOUT_MS / 1000) + ' detik (tombol mungkin masih loading / gagal) — lanjut ke file berikut. Cek nama file di folder Download.');
        timer = null;
        next({ fired: false, href: '' });
        return;
      }
      timer = setTimeout(tick, FIRE_POLL_MS);
    };
    timer = setTimeout(tick, FIRE_POLL_MS);
  }

  function downloadAll() {
    if (running) return;
    const pemberi = getPemberiName();
    if (!pemberi) {
      log('Isi dulu Nama Customer di panel (atau pastikan bagian Data Customer sudah tampil, lalu klik Scan).');
      return;
    }
    const n = scan();
    if (!n) {
      log('Tidak ada dokumen Uploaded yang bisa diunduh di halaman ini.');
      return;
    }
    // Siapkan konteks suara sejak klik user, supaya bunyi selesai tidak diblokir browser.
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === 'suspended') audioCtx.resume();
      }
    } catch (e) { /* tanpa suara, proses tetap jalan */ }
    running = true;
    stopped = false;
    setCompleted(false);
    setWorking(true);
    // v2.8.9: folder tujuan dihitung sekali per batch.
    currentFolderName = (folderMode && HAS_GM_DL) ? buildFolderName() : '';
    updateFolderLabel();
    const useFolder = !!(currentFolderName && HAS_GM_DL);
    if (useFolder) {
      document.documentElement.setAttribute('data-fims-dl-folder-v26', currentFolderName);
    } else {
      document.documentElement.removeAttribute('data-fims-dl-folder-v26');
    }
    const totalSteps = queue.length + 1; // dokumen + TXT terakhir
    let i = 0;
    let firedCount = 0; // v2.8.16 verifikasi: file yang benar-benar terpicu
    let folderWarned = false;
    const step = () => {
      if (stopped) {
        running = false;
        document.documentElement.removeAttribute('data-fims-dl-name-v26');
        document.documentElement.removeAttribute('data-fims-dl-folder-v26');
        document.documentElement.removeAttribute('data-fims-dl-href-v26');
        document.documentElement.removeAttribute('data-fims-dl-file-v26');
        clearPendingAnchors();
        setWorking(false);
        setCompleted(false);
        log('Dihentikan. Sudah berjalan ' + i + ' dari ' + queue.length + ' dokumen.');
        return;
      }
      if (i < queue.length) {
        const item = queue[i];
        const desiredBase = pemberi + '_' + item.code;
        document.documentElement.setAttribute('data-fims-dl-name-v26', desiredBase);
        try {
          document.documentElement.setAttribute('data-fims-dl-fired-name-v26', '');
          document.documentElement.removeAttribute('data-fims-dl-href-v26');
          document.documentElement.removeAttribute('data-fims-dl-file-v26');
        } catch (e) { /* abaikan */ }
        setProgress(((i) / totalSteps) * 100);
        log('Mengunduh ' + (i + 1) + '/' + queue.length + ': ' + desiredBase + '...');
        try { item.el.click(); } catch (e) { /* lanjut */ }
        i++;
        // v2.8.9: tunggu file ini terpicu (rename diterapkan) sebelum pindah file.
        // Kalau folder aktif + href tertangkap, unduh ulang via GM_download
        // ke dalam folder, baru pindah file.
        waitForFire(desiredBase, (res) => {
          if (res.fired) firedCount++;
          if (stopped) { step(); return; }
          if (useFolder && res.fired && res.href) {
            const fullName = document.documentElement.getAttribute('data-fims-dl-file-v26') || desiredBase;
            let gmUrl = res.href;
            if (gmUrl.charAt(0) === '/') gmUrl = location.origin + gmUrl;
            else if (gmUrl.indexOf('//') === 0) gmUrl = location.protocol + gmUrl;
            gmDownloadFile(gmUrl, currentFolderName + '/' + fullName, (ok, info) => {
              if (ok) {
                clearPendingAnchors();
              } else {
                const fb = fallbackAnchorClick();
                log('Peringatan: GM_download gagal untuk "' + desiredBase + '" (' + info + ') — ' + (fb ? 'file tetap diunduh lewat cara lama (tanpa folder).' : 'file MUNGKIN tidak terunduh; cek folder Download.'));
              }
              step();
            });
            return;
          }
          if (useFolder && res.fired && !res.href && !folderWarned) {
            folderWarned = true;
            log('Catatan: pemicu download file ini tidak tertangkap untuk folder — file tetap terunduh lewat cara lama (tanpa subfolder). File berikutnya tetap dicoba masuk folder.');
          }
          step();
        });
        return;
      }
      // Langkah terakhir: TXT, baru selesai + bunyi.
      setProgress((queue.length / totalSteps) * 100);
      log('Mengunduh TXT Data Kontrak / Customer / Collateral...');
      downloadTxtFile(pemberi, useFolder ? currentFolderName : '', (txtName) => {
        setProgress(100);
        running = false;
        document.documentElement.removeAttribute('data-fims-dl-name-v26');
        document.documentElement.removeAttribute('data-fims-dl-folder-v26');
        document.documentElement.removeAttribute('data-fims-dl-href-v26');
        clearPendingAnchors();
        setWorking(false);
        // v2.8.16 VERIFIKASI: semua file harus terpicu sebelum antrean
        // dihapus / lanjut nama berikut. Kurang = berhenti di nama ini.
        if (firedCount < queue.length) {
          setCompleted(false);
          log('\u26a0 VERIFIKASI GAGAL: baru ' + firedCount + ' dari ' + queue.length + ' dokumen terpicu download. Antrean TIDAK dihapus dan tidak lanjut otomatis. Cek folder Download, lalu Alt+S untuk coba lagi atau Next (Alt+D) untuk lewati nama ini.');
          try { playCompletionSound(); } catch (e) {}
          return;
        }
        setCompleted(true, queue.length, txtName);
        playCompletionSound();
        if (antrean.queue.length) {
          antrean.auto = false; antrean.stage = 'done'; antreanSave();
          log('\u2713 Download "' + antreanCur() + '" selesai + terverifikasi. Kembali ke daftar Fiducia — tekan Alt+D untuk hapus antrean ini, lalu Alt+S untuk nama berikutnya.');
          setTimeout(() => { try { window.history.back(); } catch (e) {} }, 1500);
        }
        // v2.8.14 (permintaan user 14 Des 2026): satu-satunya tambahan dari
        // v2.8.13 — setelah nada selesai bunyi, langsung kembali ke daftar
        // pakai history.back() tanpa syarat referrer dan tanpa ganti alamat.
        if (backTimer) { clearTimeout(backTimer); backTimer = null; }
        if (!antrean.queue.length) {
          setTimeout(() => { try { window.history.back(); } catch (e) { /* abaikan */ } }, 1500);
        }
        log('✓ Selesai diunduh semua: ' + queue.length + ' dokumen + TXT (' + txtName + ')' + (useFolder ? ' — folder "' + currentFolderName + '".' : '.') + ' Panel hijau menandakan proses selesai dijalankan. Cek nama file di folder Download — kalau ada yang masih pakai nama server, kabari aku dokumen yang mana.');
      });
    };
    step();
  }

  function stop() {
    stopped = true;
    running = false;
    // v2.8.11: batalkan auto-kembali bila Stop diklik.
    if (backTimer) { clearTimeout(backTimer); backTimer = null; }
    document.documentElement.removeAttribute('data-fims-dl-name-v26');
    document.documentElement.removeAttribute('data-fims-dl-folder-v26');
    document.documentElement.removeAttribute('data-fims-dl-href-v26');
    document.documentElement.removeAttribute('data-fims-dl-file-v26');
    clearPendingAnchors();
    setWorking(false);
    if (timer) { clearTimeout(timer); timer = null; }
  }


  // ---------- v2.8.16: ANTREAN NAMA (adopsi FIMS Upload Sertifikat) ----------
  // Paste nama customer -> Alt+S di daftar: isi filter, verifikasi 1 baris,
  // klik mata, di detail scan+download otomatis, verifikasi semua file
  // terpicu, hapus antrean no.1, back ke daftar, lanjut nama berikut.
  const ANTREAN_KEY = 'fims-downloader-antrean-v1';
  let antrean = { queue: [], stage: 'search', auto: false };
  try {
    const saved = JSON.parse(localStorage.getItem(ANTREAN_KEY) || 'null');
    if (saved && Array.isArray(saved.queue)) antrean = saved;
  } catch (e) {}
  let antreanBusy = false;
  function antreanSave() { try { localStorage.setItem(ANTREAN_KEY, JSON.stringify(antrean)); } catch (e) {} }
  function antreanCur() { return antrean.queue[0] || ''; }
  function antreanRender() {
    const ta = document.getElementById('fims-dl-antrean-v26');
    const info = document.getElementById('fims-dl-antrean-info-v26');
    if (ta && document.activeElement !== ta) ta.value = antrean.queue.join('\n');
    if (info) info.textContent = antrean.queue.length ? ('SISA ' + antrean.queue.length) : 'KOSONG';
    const curEl = document.getElementById('fims-dl-antrean-cur-v26');
    if (curEl) curEl.textContent = antreanCur() || '— antrean kosong —';
  }
  function antreanSyncFromBox() {
    const ta = document.getElementById('fims-dl-antrean-v26');
    if (!ta) return;
    const names = ta.value.split('\n').map((s) => s.trim()).filter(Boolean);
    if (names.join('\n') !== antrean.queue.join('\n')) {
      antrean.queue = names; antrean.stage = 'search'; antreanSave();
    }
  }
  function normUp(s) { return (s || '').replace(/\s+/g, ' ').trim().toUpperCase(); }
  function isDetailPage() { return normUp(document.body.innerText).indexOf('DAFTAR COLLATERAL') !== -1; }
  function findFilterInput() {
    // v2.8.19: JANGAN ambil input panel sendiri (placeholder-nya juga
    // "Nama customer") — filter FIMS yang dicari, bukan kotak CUSTOMER panel.
    const inputs = Array.from(document.querySelectorAll('input'))
      .filter((inp) => !inp.closest('#fims-dl-panel-v26'));
    // v2.8.26: antrean pakai nomor kontrak (nama bisa dobel). Utamakan
    // filter No Kontrak kalau ada; kalau tidak, kotak Nama Customer
    // diisi nomor kontrak.
    for (const inp of inputs) {
      const ph = normUp(inp.placeholder);
      if (ph.indexOf('KONTRAK') !== -1) return inp;
    }
    for (const inp of inputs) {
      const ph = normUp(inp.placeholder);
      if (ph.indexOf('NAMA') !== -1) return inp;
    }
    const labels = Array.from(document.querySelectorAll('label, div, span, p'))
      .filter((el) => !el.closest('#fims-dl-panel-v26'));
    for (const lb of labels) {
      if (normUp(lb.textContent) === 'NO KONTRAK' || normUp(lb.textContent) === 'NOMOR KONTRAK' || normUp(lb.textContent) === 'NAMA CUSTOMER') {
        let box = lb.parentElement;
        for (let d = 0; d < 4 && box; d++) {
          const inp = box.querySelector('input');
          if (inp) return inp;
          box = box.parentElement;
        }
      }
    }
    // v2.8.21 fallback: input teks di area filter (bukan tanggal, bukan
    // panel) yang wadahnya memuat teks "Nama Customer".
    for (const inp of inputs) {
      if ((inp.type || 'text') !== 'text' && inp.type !== 'search') continue;
      let box = inp.parentElement;
      for (let d = 0; d < 5 && box; d++) {
        if (normUp(box.innerText).indexOf('NAMA CUSTOMER') !== -1) return inp;
        box = box.parentElement;
      }
    }
    return null;
  }
  function setInputValue(inp, val) {
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
    setter.call(inp, val);
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));
  async function antreanSearch() {
    if (antreanBusy || !antreanCur()) return;
    antreanBusy = true;
    try {
      // v2.8.27: antrean format "nomor kontrak|nama customer".
      // Cari pakai nomor kontrak, lalu verifikasi nama di baris hasil
      // harus cocok sebelum klik detail.
      const parts = antreanCur().split('|');
      const kontrak = (parts[0] || '').trim();
      const name = (parts[1] || '').trim();
      const inp = findFilterInput();
      if (!inp) { log('Filter pencarian tidak ketemu di halaman ini.'); return; }
      log('Antrean: cari kontrak "' + kontrak + '"' + (name ? ' (' + name + ')' : '') + ' (sisa ' + antrean.queue.length + ')...');
      // v2.8.17: kosongkan filter dulu + tunggu, halaman daftar hasil
      // history.back (bfcache) masih menyimpan filter nama sebelumnya.
      inp.focus(); setInputValue(inp, '');
      await sleepMs(600);
      setInputValue(inp, kontrak.replace(/-F$/i, ''));
      await sleepMs(600);
      let btn = null;
      // v2.8.23: tombol cari FIMS itu ikon kaca pembesar tanpa teks,
      // nempel di wadah yang sama dengan kotak Search filter.
      let box = inp.parentElement;
      for (let d = 0; d < 5 && box && !btn; d++) {
        btn = box.querySelector('button');
        box = box.parentElement;
      }
      if (!btn) {
        document.querySelectorAll('button, a').forEach((b) => {
          if (b.closest('#fims-dl-panel-v26')) return;
          const t = normUp(b.innerText);
          if (t === 'CARI' || t === 'SEARCH' || t.indexOf('CARI') === 0) btn = b;
        });
      }
      if (btn) btn.click();
      else inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      // tunggu hasil: tepat 1 baris nama sama
      for (let t = 0; t < 40; t++) {
        await sleepMs(500);
        const key = normUp(kontrak).replace(/-F$/, '');
        const rows = Array.from(document.querySelectorAll('table tbody tr'))
          .filter((tr) => normUp(tr.innerText).indexOf(key) !== -1);
        if (rows.length === 1 && name && normUp(rows[0].innerText).indexOf(normUp(name)) === -1) {
          log('\u26a0 Kontrak ' + kontrak + ' ketemu tapi nama di baris TIDAK cocok dengan "' + name + '". Berhenti, tidak klik apa pun. Periksa manual.');
          antrean.auto = false; antreanSave();
          return;
        }
        if (rows.length === 1) {
          const cells = rows[0].querySelectorAll('td');
          const last = cells[cells.length - 1];
          const eye = last ? last.querySelector('a, button, i, svg, span') : null;
          if (eye) {
            antrean.stage = 'download'; antreanSave();
            log('Ketemu 1 baris, nama cocok. Masuk detail "' + (name || kontrak) + '"...');
            eye.click();
            return;
          }
        } else if (rows.length > 1) {
          log('\\u26a0 Hasil pencarian kontrak "' + kontrak + '" lebih dari 1 baris (' + rows.length + '). Berhenti, tidak klik apa pun. Periksa manual.');
          antrean.auto = false; antreanSave();
          return;
        }
      }
      log('\\u26a0 Kontrak "' + kontrak + '" tidak ketemu di daftar setelah 20 detik. Berhenti.');
      antrean.auto = false; antreanSave();
    } finally { antreanBusy = false; }
  }
  async function antreanDownload() {
    if (antreanBusy || running) return;
    antreanBusy = true;
    try {
      log('Antrean: detail "' + antreanCur() + '" — tunggu loading 2 detik, lalu scan + download...');
      await sleepMs(2000);
      scan();
      await sleepMs(1000);
      downloadAll();
    } finally { antreanBusy = false; }
  }
  function antreanSelesaiSatu() {
    if (!antrean.queue.length) return;
    const done = antrean.queue.shift();
    antrean.stage = 'search'; antreanSave(); antreanRender();
    log('Antrean selesai: "' + done + '" terverifikasi terdownload semua, dihapus dari antrean. Sisa ' + antrean.queue.length + ' nama.');
  }
  function antreanNext() {
    antreanSyncFromBox();
    if (!antrean.queue.length) { log('Antrean kosong.'); return; }
    const done = antrean.queue.shift();
    antrean.stage = 'search'; antrean.auto = false; antreanSave(); antreanRender();
    log('Next: "' + done + '" dihapus dari antrean. Sisa ' + antrean.queue.length + '.');
    if (isDetailPage()) { setTimeout(() => { try { window.history.back(); } catch (e) {} }, 600); }
  }
  function antreanStart() {
    antreanSyncFromBox();
    if (!antrean.queue.length) return false;
    antrean.auto = true; antreanSave(); antreanRender();
    if (isDetailPage()) { antrean.stage = 'download'; antreanSave(); antreanDownload(); }
    else { antrean.stage = 'search'; antreanSave(); antreanSearch(); }
    return true;
  }
  // watcher: lanjut otomatis antar halaman (daftar <-> detail, termasuk bfcache)
  setInterval(() => {
    if (!antrean.auto || !antrean.queue.length || antreanBusy || running) return;
    if (antrean.stage === 'search' && !isDetailPage() && findFilterInput()) antreanSearch();
    else if (antrean.stage === 'download' && isDetailPage()) antreanDownload();
  }, 1200);

  // ---------- v2.8.9: shortcut keyboard ----------
  function isEditableTarget(t) {
    if (!t) return false;
    if (t.isContentEditable) return true;
    const tag = (t.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  // v2.8.15 (permintaan user 14 Des 2026): shortcut disederhanakan jadi
  // SATU saja — Alt+S menjalankan Scan, lalu 1 detik kemudian Download.
  // Tombol Scan dan Download Semua di panel tetap ada seperti biasa.
  function onKeyDown(e) {
    if (!e.altKey || e.shiftKey || e.ctrlKey || e.metaKey) return;
    if (isEditableTarget(e.target)) return;
    const k = (e.key || '').toLowerCase();
    const code = e.code || '';
    if (k === 'd' || code === 'KeyD') {
      e.preventDefault(); e.stopPropagation();
      if (!document.getElementById('fims-dl-panel-v26')) createPanel();
      antreanNext();
      return;
    }
    if (k === SHORTCUT_SCAN.key || code === SHORTCUT_SCAN.code) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
      if (!document.getElementById('fims-dl-panel-v26')) createPanel();
      // v2.8.16: ada antrean -> mode antrean; kosong -> perilaku lama.
      antreanSyncFromBox();
      if (antrean.queue.length) { antreanStart(); return; }
      log('Shortcut Alt+S: Scan, download mulai 1 detik lagi...');
      try { scan(); } catch (err) { log('Scan gagal: ' + (err && err.message)); return; }
      setTimeout(() => {
        try { downloadAll(); } catch (err) { log('Download gagal: ' + (err && err.message)); }
      }, 1000);
    }
  }

  createPanel();
  // v2.8.9: shortcut keyboard (sekali saja, bukan per panel).
  try { document.addEventListener('keydown', onKeyDown, true); } catch (e) {}
  if (document.body && window.MutationObserver) {
    const panelObserver = new MutationObserver(() => {
      if (!document.getElementById('fims-dl-panel-v26')) createPanel();
    });
    panelObserver.observe(document.body, { childList: true });
  }
})();
