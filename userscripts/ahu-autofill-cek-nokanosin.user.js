// ==UserScript==
// @name         AHU Autofill Cek Noka Nosin
// @namespace    local.ahu-fidusia-autofill-ceknokanosin
// @version      1.0.2
// @updateURL   https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/ahu-autofill-cek-nokanosin.user.js
// @downloadURL https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/ahu-autofill-cek-nokanosin.user.js
// @description  AHU Autofill Cek Noka Nosin: hanya mengisi No. Rangka + No. Mesin di form Pendaftaran AHU, lalu menyorot tombol "cek data" (tetap manual, tidak pernah diklik otomatis). Untuk cek NOKA/NOSIN sebelum penomoran akta. Tanpa submit/pembayaran otomatis.
// @match        https://ahu.go.id/*
// @match        https://*.ahu.go.id/*
// @match        http://ahu.go.id/*
// @match        http://*.ahu.go.id/*
// @grant        none
// @require      https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js
// @run-at       document-idle
// ==/UserScript==

// AHU Autofill Cek Noka Nosin v1.0.2 (2026-12-07, laporan user 08:28 WIB):
// - Sheet CEK_NOKA_NOSIN diutamakan: tab cek pindah 5 Des dari MASTER ke
//   Template, jadi export Template lengkap kini berisi sheet DATA_FIDUSIA
//   (357 record pendaftaran online) DAN CEK_NOKA_NOSIN (20 kontrak yang
//   memang mau dicek). v1.0.1 selalu memilih DATA_FIDUSIA, sehingga user
//   malah dapat template online. Kini urutan: CEK_NOKA_NOSIN >
//   DATA_FIDUSIA > sheet pertama. Kolom tab CEK_NOKA_NOSIN (label Bahasa
//   Indonesia: No Akta, Id Kontrak, Nama Customer, Nama BPKB, Jenis, Tipe,
//   No Rangka, No Mesin, Tgl Kontrak) dinormalisasi ke kunci internal
//   (no_akta, no_perjanjian, nm_pemberi, nm_debitur, category[0][input][22],
//   category[0][input][23], tgl_kontrak); nm_debitur hanya diisi bila
//   Nama BPKB beda dari Nama Customer. Header tab CEK ikut dihitung dalam
//   deteksi baris header. File DATA_FIDUSIA lama tetap jalan tanpa berubah.
// AHU Autofill Cek Noka Nosin v1.0.1 (2026-12-04, laporan user 15:40 WIB):
// - Perbaikan Next: clear kini me-reset Kategori Obyek (parent + subtype)
//   DENGAN dispatch change, supaya handler AHU (load_category) jalan dan
//   field objek dinamis + teks status "Obyek Belum Terdaftar" ikut hilang.
//   Sebelumnya reset diam-diam tanpa dispatch, jadi field + teks status
//   record lama tertinggal di form. Fill berikutnya selalu memilih kategori
//   dari awal lagi (parent "1 Obyek Berserial Nomor" + subtype "4 Kendaraan
//   Roda Dua"). Ditambah pengaman clearObyekStatusText (dipanggil di akhir
//   clear dan di awal fill) yang mengosongkan teks status "Obyek (Belum)
//   Terdaftar" secara langsung.
// - Shortcut keyboard (Alt+huruf, tidak bentrok dengan ketikan form):
//   klaster home row KIRI A-S-D-F (satu tangan kiri): Alt+A = Prev,
//   Alt+S = Isi Noka Nosin (aksi utama), Alt+D = Next (tepat di sebelah S
//   — alur berulang: Isi → cek data → Next → Isi lagi), Alt+F = fokus ke
//   kotak Loncat (langsung ketik lalu Enter). Tidak aktif saat focus di
//   pemilih file Excel. Shortcut ditampilkan di title/label tombol + bantuan.
// AHU Autofill Cek Noka Nosin v1.0.0 (2026-12-04, perintah user):
// Varian ramping dari AHU Autofill — HANYA mengisi No. Rangka + No. Mesin
// di form Pendaftaran AHU, untuk cek NOKA/NOSIN kontrak baru sebelum
// penomoran akta. Tidak mengisi field lain apa pun (tidak ada pemberi,
// debitur, wilayah, penerima, atau notaris). Tombol "cek data" hanya
// disorot, TIDAK PERNAH diklik otomatis; submit/Simpan/bayar tetap manual.
// Next/Prev/Loncat/ganti batch mengosongkan form AHU supaya siap untuk
// data baru (logika clear yang sama seperti script utama).
// Namespace + id panel + localStorage key BERBEDA dari script utama,
// supaya keduanya bisa terpasang bersamaan di Tampermonkey tanpa bentrok.
// Alur pakai: install .user.js di Tampermonkey -> buka form Pendaftaran
// AHU -> import Excel cek -> "Isi Noka Nosin" -> klik "cek data" manual
// -> Next ke record berikutnya.

(() => {
  'use strict';
  // Guard: hanya jalan di form Pendaftaran Fidusia AHU.
  if (!document.querySelector('#form_daftar')) return;
  if (document.querySelector('#ahuCekNokanosinPanel')) return;

  const state = { rows: [], headers: [], index: 0, fileName: '', batches: [], batchKey: '' };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  const panel = document.createElement('section');
  panel.id = 'ahuCekNokanosinPanel';
  panel.innerHTML = `
    <div class="ahu-head">
      <div style="display:flex;align-items:center;gap:7px;min-width:0">
        <div style="width:23px;height:23px;flex:none;border-radius:7px;background:#064e3b;color:#6ee7b7;display:grid;place-items:center;font-size:12px">✓</div>
        <div style="min-width:0"><div class="ahu-title" style="font-size:12px;font-weight:700;letter-spacing:0">AHU Autofill Cek Noka Nosin</div><div class="ahu-muted" style="font-size:9px;margin-top:1px">v1.0.2</div></div>
      </div>
      <button type="button" id="cekMin" title="Minimalkan">−</button>
    </div>
    <div id="cekBody">
      <div id="cekRecordSummary" class="ahu-note" aria-live="polite">Excel: belum dipilih</div>
      <label class="ahu-label">Batch (kolom REQ)
        <select id="cekBatch" style="display:block;width:100%;margin:5px 0 0;padding:7px;border:1px solid #374151;border-radius:9px;background:#0b1220;color:#f9fafb">
          <option value="" selected>Semua record</option>
        </select>
      </label>
      <div style="display:flex;gap:6px">
        <input id="cekJump" type="text" placeholder="Loncat di batch ini: #record (#5) / No. Akta (80)" style="flex:1;min-width:0;padding:7px 9px;border:1px solid #374151;border-radius:9px;background:#0b1220;color:#f9fafb;font-size:12px">
        <button type="button" id="cekJumpBtn" title="Loncat (Alt+F)" style="flex:none;padding:7px 12px">Loncat (Alt+F)</button>
      </div>
      <label class="ahu-label">Pilih file Excel (.xlsx) <input id="cekCsvFile" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>
      <div id="cekFileInfo">Belum ada file.</div>
      <label style="display:flex;align-items:center;gap:7px;font-weight:600;color:#d1d5db;font-size:12px">
        <input type="checkbox" id="cekAnimasi" checked style="accent-color:#10b981;width:15px;height:15px;flex:none"> Animasi ketik
        <select id="cekAnimasiSpeed" title="Kecepatan ketik" style="margin-left:auto;flex:none;font-size:11px">
          <option value="cepat" selected>Cepat (10 ms)</option>
          <option value="normal">Normal (25 ms)</option>
        </select>
      </label>
      <div class="ahu-main-actions">
        <button type="button" id="cekFill" title="Isi Noka Nosin (Alt+S)" disabled>Isi Noka Nosin (Alt+S)</button>
      </div>
      <div class="ahu-nav-actions">
        <button type="button" id="cekPrev" title="Record sebelumnya (Alt+A)" disabled>← Prev (Alt+A)</button>
        <button type="button" id="cekNext" title="Record berikutnya (Alt+D)" disabled>Next → (Alt+D)</button>
      </div>
      <div id="cekProgress">Record 0 / 0</div>
      <div id="cekStatus" role="status">Menunggu file Excel.</div>
      <details>
        <summary>Format Excel dan batasan</summary>
        <p>Panel bisa digeser (tarik header) dan diperbesar/diperkecil (tarik grip ↘ di sudut kanan-bawah) — tulisan dan kotak ikut mengecil/membesar; posisi dan ukuran tersimpan otomatis.</p>
        <p>Script ini HANYA mengisi No. Rangka dan No. Mesin di form Pendaftaran AHU, lalu menyorot tombol "cek data" supaya user bisa mengkliknya secara manual. Script TIDAK PERNAH mengklik "cek data", tidak menekan Simpan, tidak submit, dan tidak membayar. Field lain (pemberi, debitur, wilayah, penerima, notaris) TIDAK disentuh sama sekali.</p>
        <p>Excel: sheet <b>CEK_NOKA_NOSIN</b> diutamakan (tab cek di Template), lalu DATA_FIDUSIA. Format CEK_NOKA_NOSIN: No Akta, Id Kontrak, Nama Customer, Nama BPKB, Jenis, Tipe, No Rangka, No Mesin, No Polisi, Tgl Kontrak. Format DATA_FIDUSIA: baris header berisi ID teknis; kolom yang dipakai no_perjanjian, nm_pemberi, nm_debitur, request (batch, misal 04/12), tgl_kontrak, category[0][input][22] (No. Rangka), category[0][input][23] (No. Mesin). Kolom no_akta boleh kosong — cek NOKA/NOSIN dilakukan sebelum penomoran akta. Baris tanpa No. Perjanjian DAN tanpa No. Akta dibuang.</p>
        <p>Batch dipilih dari kolom request (REQ); Next/Prev dan Kotak Loncat HANYA bergerak di dalam batch yang dipilih. Ketik #N (misal #5) untuk record ke-N di batch ini; ketik No. Akta (misal 80) bila Excel-nya punya nomor akta. Untuk loncat bebas ke semua record, pilih dulu 'Semua record' di dropdown batch.</p>
        <p>Next/Prev/Loncat/ganti batch mengosongkan form AHU (kecuali Penerima Fidusia dan data notaris) supaya siap untuk data baru. Form baru diisi ulang hanya saat "Isi Noka Nosin" diklik. Setelah rangka/mesin terisi, klik tombol "cek data" di form AHU secara manual, periksa hasilnya, lalu Next ke record berikutnya.</p>
        <p>Shortcut keyboard (Alt+huruf, bisa dipakai dari mana saja di halaman, tidak mengganggu ketikan di form): <code>Alt+A</code> = Prev, <code>Alt+S</code> = Isi Noka Nosin, <code>Alt+D</code> = Next, <code>Alt+F</code> = fokus ke kotak Loncat (langsung ketik No. Akta / #record lalu tekan Enter). Empat tombol berdekatan di home row kiri (A-S-D-F) supaya gampang dijangkau satu tangan kiri — alur berulang: Isi (S) → cek data manual → Next (D) → Isi lagi. Shortcut tidak aktif saat kursor sedang di pemilih file Excel.</p>
      </details>
    </div>
    <div id="cekResize" title="Tarik untuk memperbesar / memperkecil panel — tulisan ikut mengecil/membesar">↘</div>`;
  document.body.appendChild(panel);

  const css = document.createElement('style');
  css.textContent = `
    #ahuCekNokanosinPanel{color-scheme:dark;position:fixed;z-index:2147483647;left:16px;right:auto;bottom:16px;width:min(280px,calc(100vw - 32px));max-width:calc(100vw - 20px);max-height:none;overflow:visible;background:#111827;color:#f9fafb;border:1px solid #374151;border-radius:18px;box-shadow:0 18px 48px rgba(0,0,0,.38);font-family:Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:13px}
    #ahuCekNokanosinPanel *{box-sizing:border-box} #ahuCekNokanosinPanel *{min-width:0}
    #ahuCekNokanosinPanel .ahu-head{display:flex;justify-content:space-between;align-items:center;gap:10px;background:linear-gradient(135deg,#0b1220,#1f2937);color:#f9fafb;padding:8px 10px;border-bottom:1px solid #273449;position:sticky;top:0;z-index:2;cursor:grab;touch-action:none;user-select:none} #ahuCekNokanosinPanel .ahu-head .ahu-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #ahuCekNokanosinPanel .ahu-head strong{font-size:13px}
    #ahuCekNokanosinPanel button{cursor:pointer;border:1px solid #374151;background:#1f2937;border-radius:10px;padding:5px 7px;color:#e5e7eb;font-size:12px;transition:background .18s,border-color .18s,transform .18s}
    #ahuCekNokanosinPanel button:hover:not(:disabled){filter:brightness(1.15)}
    #ahuCekNokanosinPanel button:active:not(:disabled){transform:scale(.985)}
    #ahuCekNokanosinPanel .ahu-head button{background:#273449;color:#d1d5db;border:1px solid #3b475b;padding:3px 8px}
    #ahuCekNokanosinPanel #cekBody{padding:8px 8px 14px;display:grid;gap:7px} #ahuCekNokanosinPanel #cekBody[hidden]{display:none}
    #ahuCekNokanosinPanel .ahu-muted{color:#9ca3af}
    #ahuCekNokanosinPanel .ahu-note{background:#0b1220;border:1px solid #273449;padding:7px 8px;border-radius:10px;margin:0;overflow-wrap:anywhere;color:#f9fafb} #ahuCekNokanosinPanel #cekRecordSummary strong{font-weight:800} #ahuCekNokanosinPanel #cekRecordSummary div{margin:2px 0;overflow-wrap:anywhere}
    #ahuCekNokanosinPanel .ahu-label{display:block;font-weight:600;color:#d1d5db} #ahuCekNokanosinPanel input[type=file]{display:block;max-width:100%;width:100%;margin-top:5px;font-size:11px;color:#f9fafb;background:#0b1220}
    #ahuCekNokanosinPanel input::placeholder{color:#6b7280} #ahuCekNokanosinPanel input:focus{outline:2px solid #10b981;outline-offset:1px}
    #ahuCekNokanosinPanel select{max-width:100%;font-size:12px;padding:5px!important;color:#f9fafb;background:#0b1220;border:1px solid #374151;border-radius:9px}
    #ahuCekNokanosinPanel .ahu-main-actions{display:flex;flex-direction:column;gap:7px;margin:0} #ahuCekNokanosinPanel .ahu-main-actions #cekFill{width:100%;padding:12px 10px;font-size:15px;font-weight:800;letter-spacing:.2px;color:#fff;background:#059669;border:1px solid #10b981;border-radius:10px;box-shadow:0 5px 14px rgba(5,150,105,.2)} #ahuCekNokanosinPanel .ahu-main-actions #cekFill:hover:not(:disabled){filter:brightness(1.12)}
    #ahuCekNokanosinPanel .ahu-nav-actions{display:flex;gap:8px;margin:0} #ahuCekNokanosinPanel .ahu-nav-actions button{flex:1;padding:9px 6px;font-size:13px;font-weight:700;color:#e5e7eb;background:#1f2937;border:1px solid #374151;border-radius:10px}
    #ahuCekNokanosinPanel button:disabled{opacity:.45;cursor:not-allowed}
    #ahuCekNokanosinPanel #cekStatus{padding:7px 8px;background:#0b1220;border:1px solid #273449;border-radius:10px;overflow-wrap:anywhere;color:#d1d5db}
    #ahuCekNokanosinPanel #cekProgress,#ahuCekNokanosinPanel #cekFileInfo{margin-top:0;color:#9ca3af;font-size:11px;overflow-wrap:anywhere}
    #ahuCekNokanosinPanel details{margin-top:0} #ahuCekNokanosinPanel summary{cursor:pointer;font-weight:600;color:#d1d5db}
    #ahuCekNokanosinPanel details p{color:#d1d5db;overflow-wrap:anywhere} #ahuCekNokanosinPanel #cekResize{position:absolute;right:3px;bottom:3px;width:14px;height:14px;cursor:nwse-resize;z-index:3;font-size:11px;line-height:14px;color:#6b7280;text-align:center;user-select:none;touch-action:none}
    #ahuCekNokanosinPanel code{overflow-wrap:anywhere;background:#0b1220;color:#a7f3d0;padding:1px 3px;border-radius:4px;border:1px solid #273449}
    /* Sorotan tombol "cek data" di form AHU (di luar panel). Kelas sendiri supaya tidak bentrok dengan script utama bila keduanya terpasang. */
    .cek-cekdata-highlight{outline:3px solid #f97316 !important;outline-offset:2px;border-radius:6px;animation:cekCekDataPulse 1s ease-in-out infinite}
    @keyframes cekCekDataPulse{0%,100%{box-shadow:0 0 0 0 rgba(249,115,22,.45)}50%{box-shadow:0 0 0 8px rgba(249,115,22,0)}}`;
  document.head.appendChild(css);

  const $ = sel => panel.querySelector(sel);

  // Panel responsif — geser (tarik header) + skala isi (grip ↘).
  // Grip mengubah ZOOM panel (bukan lebar): semua tulisan + kotak ikut
  // mengecil/membesar sebanding dengan panel. Lebar layout panel tetap
  // (base); tinggi mengikuti isi otomatis (auto) supaya tidak ada scroll.
  // Skala + posisi tersimpan di localStorage (key sendiri, tidak bentrok).
  const PANEL_RECT_KEY = 'pma_ahu_ceknokanosin_panel_rect_v1';
  const PANEL_BASE_W = 280; // lebar layout panel (px) sebelum zoom
  const PANEL_MIN_SCALE = 0.6;  // teks ~8px pada base 13px
  const PANEL_MAX_SCALE = 1.8;
  let panelScale = 1;
  // Lebar layout panel saat zoom=1 (ditangkap sebelum skala diterapkan).
  const panelBaseW = Math.max(200, panel.getBoundingClientRect().width || PANEL_BASE_W);
  const maxScaleByViewport = () => Math.max(PANEL_MIN_SCALE, (window.innerWidth - 20) / panelBaseW);
  const clampScale = s => Math.max(PANEL_MIN_SCALE, Math.min(s, Math.min(PANEL_MAX_SCALE, maxScaleByViewport())));
  const loadPanelRect = () => {
    try {
      const raw = localStorage.getItem(PANEL_RECT_KEY);
      if (raw) {
        const r = JSON.parse(raw);
        if (r && typeof r === 'object') return r;
      }
    } catch (e) { /* abaikan */ }
    return null;
  };
  const savePanelRect = () => {
    try {
      const r = panel.getBoundingClientRect();
      localStorage.setItem(PANEL_RECT_KEY, JSON.stringify({
        scale: panelScale,
        l: Math.round(r.left),
        t: Math.round(r.top)
      }));
    } catch (e) { /* penyimpanan posisi tidak wajib untuk autofill */ }
  };
  const applyScale = (s) => {
    panelScale = clampScale(s);
    panel.style.zoom = String(panelScale);
  };
  // Terapkan skala + posisi tersimpan (bila ada).
  const savedRect = loadPanelRect();
  if (savedRect) {
    if (Number.isFinite(savedRect.scale)) applyScale(savedRect.scale);
    if (Number.isFinite(savedRect.l) && Number.isFinite(savedRect.t)) {
      panel.style.left = Math.max(0, Math.min(savedRect.l, window.innerWidth - 100)) + 'px';
      panel.style.top = Math.max(0, Math.min(savedRect.t, window.innerHeight - 60)) + 'px';
      panel.style.bottom = 'auto';
    }
  }
  // Geser panel: tarik header (bukan tombol minimize).
  const headEl = panel.querySelector('.ahu-head');
  if (headEl) {
    headEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      const rect = panel.getBoundingClientRect();
      // Pindah ke koordinat left/top (dari bottom) supaya bisa digeser.
      panel.style.left = rect.left + 'px';
      panel.style.top = rect.top + 'px';
      panel.style.bottom = 'auto';
      panel.style.right = 'auto';
      const startX = e.clientX, startY = e.clientY;
      const startL = rect.left, startT = rect.top;
      headEl.style.cursor = 'grabbing';
      const onMove = (ev) => {
        const w = panel.getBoundingClientRect().width;
        const l = Math.max(0, Math.min(startL + (ev.clientX - startX), window.innerWidth - Math.min(w, 120)));
        const t = Math.max(0, Math.min(startT + (ev.clientY - startY), window.innerHeight - 40));
        panel.style.left = l + 'px';
        panel.style.top = t + 'px';
      };
      const onUp = () => {
        headEl.removeEventListener('pointermove', onMove);
        headEl.removeEventListener('pointerup', onUp);
        headEl.removeEventListener('pointercancel', onUp);
        headEl.style.cursor = '';
        savePanelRect();
      };
      // Pointer capture supaya drag tidak nyangkut bila mouse dilepas di luar jendela.
      try { headEl.setPointerCapture(e.pointerId); } catch (_) {}
      headEl.addEventListener('pointermove', onMove);
      headEl.addEventListener('pointerup', onUp);
      headEl.addEventListener('pointercancel', onUp);
    });
  }
  // Skala isi: tarik grip ↘ di sudut kanan-bawah. Semua tulisan + kotak
  // ikut mengecil/membesar sebanding. Tinggi tetap auto (isi).
  const gripEl = panel.querySelector('#cekResize');
  if (gripEl) {
    gripEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX;
      const startVisualW = panel.getBoundingClientRect().width;
      const minVisualW = panelBaseW * PANEL_MIN_SCALE;
      const maxVisualW = Math.min(panelBaseW * PANEL_MAX_SCALE, window.innerWidth - 20);
      const onMove = (ev) => {
        const w = Math.max(minVisualW, Math.min(startVisualW + (ev.clientX - startX), maxVisualW));
        applyScale(w / panelBaseW);
      };
      const onUp = () => {
        gripEl.removeEventListener('pointermove', onMove);
        gripEl.removeEventListener('pointerup', onUp);
        gripEl.removeEventListener('pointercancel', onUp);
        savePanelRect();
      };
      // Pointer capture supaya grip tidak nyangkut bila mouse dilepas di luar jendela.
      try { gripEl.setPointerCapture(e.pointerId); } catch (_) {}
      gripEl.addEventListener('pointermove', onMove);
      gripEl.addEventListener('pointerup', onUp);
      gripEl.addEventListener('pointercancel', onUp);
    });
  }

  const status = (msg, bad=false) => {
    $('#cekStatus').textContent = msg;
    $('#cekStatus').style.background = bad ? '#450a0a' : '#0b1220';
    $('#cekStatus').style.color = bad ? '#fca5a5' : '#d1d5db';
  };
  const update = () => {
    // Navigasi dibatasi batch yang dipilih (batchIndices); progress tampil
    // posisi di dalam batch + nama batch + total record.
    const idxs = batchIndices();
    const pos = idxs.indexOf(state.index);
    const batchLabel = state.batchKey ? (state.batches.find(b => b.key === state.batchKey)?.label || state.batchKey) : '';
    $('#cekProgress').textContent = state.rows.length
      ? `Record ${pos >= 0 ? pos + 1 : 1} / ${idxs.length}${batchLabel ? ` · Batch ${batchLabel}` : ''} · Total ${state.rows.length}`
      : 'Record 0 / 0';
    $('#cekPrev').disabled = !state.rows.length || pos <= 0;
    $('#cekFill').disabled = !state.rows.length;
    $('#cekNext').disabled = !state.rows.length || pos < 0 || pos >= idxs.length - 1;
    const summary = $('#cekRecordSummary');
    if (summary) {
      summary.replaceChildren();
      const addLine = (label, value) => {
        const line = document.createElement('div');
        const strong = document.createElement('strong');
        strong.textContent = label + ': ';
        line.append(strong, document.createTextNode(String(value || '—')));
        summary.appendChild(line);
      };
      addLine('Excel', state.fileName || 'belum dipilih');
      const row = state.rows[state.index] || {};
      addLine('Batch (REQ)', row.request || '—');
      addLine('Nama Pemberi', row.nm_pemberi || '—');
      addLine('Nama Debitur', row.nm_debitur || '—');
      addLine('No. Perjanjian', row.no_perjanjian || '—');
      addLine('No. Rangka', row['category[0][input][22]'] || '—');
      addLine('No. Mesin', row['category[0][input][23]'] || '—');
      addLine('Tgl Kontrak', row.tgl_kontrak || '—');
    }
  };

  function dispatch(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  // Animasi ketik + auto-scroll (logika sama seperti script utama).
  // - typeInto: ketik per huruf seperti orang mengetik (default Cepat 10 ms/huruf).
  //   Event `input` dipicu per huruf (persis ketikan manual); `change` HANYA
  //   sekali di akhir (bukan per huruf) supaya handler AHU yang mendengarkan
  //   `change` tidak terpicu berkali-kali di tengah nilai. Bila animasi
  //   dimatikan di panel, isi instan.
  // - scrollToField: geser layar (smooth) ke field yang sedang diisi, hanya
  //   bila field itu di luar layar.
  // - highlightCekData: di akhir pengisian, scroll ke area rangka (noka) dan
  //   sorot tombol "cek data" supaya user langsung menemukannya. TIDAK PERNAH
  //   mengklik tombol itu; submit/Simpan/bayar tetap manual.
  const ANIM_MS_FAST = 10;
  const ANIM_MS_NORMAL = 25;
  function animEnabled() {
    const cb = panel.querySelector('#cekAnimasi');
    return !cb || cb.checked; // default ON
  }
  function animMsPerChar() {
    const sel = panel.querySelector('#cekAnimasiSpeed');
    if (!sel) return ANIM_MS_FAST;
    return sel.value === 'normal' ? ANIM_MS_NORMAL : ANIM_MS_FAST;
  }
  function isInViewport(el) {
    try {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      return r.top >= 0 && r.bottom <= vh;
    } catch (_) { return false; }
  }
  async function scrollToField(el) {
    try {
      if (!el || typeof el.scrollIntoView !== 'function') return;
      if (isInViewport(el)) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Tunggu scroll smooth benar-benar selesai (field masuk viewport)
      // sebelum field diisi. Timeout ~1000 ms supaya scroll yang macet
      // tidak menggantung pengisian.
      const deadline = Date.now() + 1000;
      while (Date.now() < deadline) {
        await sleep(50);
        if (isInViewport(el)) return;
      }
    } catch (_) {}
  }
  async function typeInto(el, text) {
    const value = String(text ?? '');
    if (!animEnabled()) { el.value = value; dispatch(el); return true; }
    try { el.focus({ preventScroll: true }); } catch (_) { try { el.focus(); } catch (_) {} }
    el.value = '';
    const delay = animMsPerChar();
    for (const ch of value) {
      el.value += ch;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      if (delay > 0) await sleep(delay);
    }
    dispatch(el);
    return true;
  }
  function findCekDataButton() {
    const isCekData = el => {
      if (!el) return false;
      const t = String(el.value || el.textContent || '').trim().toLowerCase();
      return t.includes('cek data');
    };
    // 1) Cari di sekitar field rangka (noka) — container terdekat yang memuat tombol.
    const rangkaEls = [...document.querySelectorAll('input,textarea')].filter(el =>
      /^category\[\d+\]\[input\]\[22\]$/.test(el.name || ''));
    for (const r of rangkaEls) {
      let node = r;
      for (let d = 0; d < 6 && node; d++) {
        node = node.parentElement;
        if (!node) break;
        const btn = [...node.querySelectorAll('button,input[type="button"],input[type="submit"]')].find(isCekData);
        if (btn) return btn;
      }
    }
    // 2) Fallback: cari di seluruh form.
    const form = document.querySelector('#form_daftar') || document;
    return [...form.querySelectorAll('button,input[type="button"],input[type="submit"]')].find(isCekData) || null;
  }
  async function highlightCekData() {
    const rangkaEl = [...document.querySelectorAll('input,textarea')].find(el =>
      /^category\[\d+\]\[input\]\[22\]$/.test(el.name || ''));
    const target = rangkaEl || document.querySelector('[name*="rangka"], [id*="rangka"]');
    if (target) {
      await scrollToField(target);
      await sleep(200);
    }
    const btn = findCekDataButton();
    if (!btn) return; // tombol tidak ditemukan: cukup scroll ke rangka, berhenti.
    try { btn.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
    btn.classList.add('cek-cekdata-highlight');
    const clear = () => btn.classList.remove('cek-cekdata-highlight');
    btn.addEventListener('click', clear, { once: true });
    setTimeout(clear, 8000);
  }

  function findControls(header) {
    // Compare the actual DOM properties instead of building CSS selectors from
    // names containing brackets. Some AHU controls live outside #form_daftar.
    const all = [...document.querySelectorAll('input,textarea,select')];
    let matches = all.filter(el => el.name === header || el.id === header);
    // Bagian E: pilih kategori/jenis objek lebih dulu; load_category() membuat field dinamis.
    // Tunggu setelah dropdown berubah agar field Merk/Tipe/Rangka/Mesin tersedia.
    // Object fields are generated asynchronously by load_category(). The
    // first category index is runtime-generated (often 1, not Excel's 0), so
    // match the trailing control path, e.g. category[1][input][22].
    const cat = header.match(/^category\[\d+\]\[(select|input)\]\[([^\]]+)\]$/);
    if (cat) {
      const [, kind, tail] = cat;
      matches.push(...all.filter(el => {
        if (el.tagName !== (kind === 'select' ? 'SELECT' : 'INPUT')) return false;
        const m = (el.name || '').match(/^category\[\d+\]\[(select|input)\]\[([^\]]+)\]$/);
        return !!m && m[1] === kind && m[2] === tail;
      }));
    }
    return [...new Set(matches)].filter(el => !el.disabled && !el.readOnly && el.type !== 'hidden');
  }

  function batchIndices() {
    if (!state.batchKey) return state.rows.map((_, i) => i);
    const b = state.batches.find(x => x.key === state.batchKey);
    if (!b) {
      // Batch tidak ditemukan — JANGAN fail-open ke semua record
      // (kunci batch batal diam-diam). Kembalikan kosong + reset kunci.
      state.batchKey = '';
      const sel = $('#cekBatch');
      if (sel) sel.value = '';
      return [];
    }
    return b.indices.slice();
  }
  function buildBatches() {
    const map = new Map();
    state.rows.forEach((r, i) => {
      const req = String(r.request || '').trim();
      const key = req || '';
      if (!map.has(key)) map.set(key, { key, label: req || '(Tanpa batch)', indices: [] });
      map.get(key).indices.push(i);
    });
    // Batch TERBARU dulu (05/11, 04/11, ...); '(Tanpa batch)' tetap akhir.
    // REQ "NN/MM" diparse jadi (bulan, nomor) — sort bulan desc lalu
    // nomor desc, supaya "01/12" (Des) di atas "05/11" (Nov), bukan terselip.
    const parseReq = (k) => {
      const m = String(k || '').trim().match(/^(\d{1,2})\/(\d{1,2})$/);
      if (!m) return null;
      return { num: parseInt(m[1], 10), month: parseInt(m[2], 10) };
    };
    const keys = [...map.keys()].sort((a, b) => {
      if (!a) return 1;
      if (!b) return -1;
      const pa = parseReq(a), pb = parseReq(b);
      if (pa && pb) {
        if (pb.month !== pa.month) return pb.month - pa.month;
        return pb.num - pa.num;
      }
      return b.localeCompare(a);
    });
    state.batches = keys.map(k => map.get(k));
    state.batchKey = '';
  }
  function populateBatchSelect() {
    const sel = document.querySelector('#cekBatch');
    if (!sel) return;
    sel.replaceChildren();
    const all = document.createElement('option');
    all.value = '';
    all.textContent = `Semua record (${state.rows.length})`;
    sel.appendChild(all);
    for (const b of state.batches) {
      const o = document.createElement('option');
      o.value = b.key;
      const aktas = b.indices.map(i => parseInt(String(state.rows[i]?.no_akta || '').trim(), 10)).filter(n => !isNaN(n));
      const range = aktas.length ? ` · Akta ${Math.min(...aktas)}–${Math.max(...aktas)}` : '';
      o.textContent = `${b.label} (${b.indices.length} record${range})`;
      sel.appendChild(o);
    }
    sel.value = state.batchKey || '';
  }

  let chimeIndex = 0;
  const funnyLines = ['Gas, next, bro!', 'Mantap, lanjut, bro!', 'Tumbang, satu, lagi!', 'Kelar, gas, bro!', 'Lanjut, jangan, kendor!', 'Selesai, cuan, bro!'];
  function completionChime() {
    // Suara ucapan DIGILIR, maks 3 kata per kalimat. Dibatalkan dulu
    // ucapan sebelumnya supaya tidak menumpuk kalau tombol diklik cepat.
    try {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
        const line = funnyLines[chimeIndex % funnyLines.length];
        chimeIndex++;
        const utter = new SpeechSynthesisUtterance(line);
        utter.lang = 'id-ID';
        utter.volume = 1;
        utter.rate = 1;
        utter.pitch = 1;
        window.speechSynthesis.speak(utter);
        return;
      }
    } catch (e) {
      console.info('[AHU Cek Noka Nosin] Ucapan tidak tersedia, pakai nada fallback.', e);
    }
    // Fallback: 3 nada naik triangle, hanya kalau ucapan tidak ada.
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      const playTone = (frequency, startAt, duration) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(0.35, startAt + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(startAt);
        osc.stop(startAt + duration + 0.02);
      };
      const start = ctx.currentTime + 0.03;
      playTone(659.25, start, 0.18);
      playTone(987.77, start + 0.20, 0.20);
      playTone(1318.51, start + 0.42, 0.30);
      setTimeout(() => ctx.close().catch(() => {}), 1100);
    } catch (e) {
      console.info('[AHU Cek Noka Nosin] Bunyi selesai tidak tersedia di browser ini.', e);
    }
  }

  // v1.0.1 — pengaman: bersihkan teks status hasil "cek data" record
  // sebelumnya ("Obyek Belum Terdaftar" / "Obyek Terdaftar", teks hijau di
  // bawah field No. Rangka dan No. Mesin). Hanya elemen yang teksnya PENDEK
  // (< 60 karakter) yang dibersihkan, supaya container besar tidak ikut
  // tersentuh. Dipanggil di akhir clear dan di awal fillCekRecord.
  function clearObyekStatusText() {
    const formEl = document.getElementById('form_daftar') || document;
    for (const el of formEl.querySelectorAll('*')) {
      if (el.children && el.children.length) continue; // hanya elemen daun (tanpa anak)
      const t = String(el.textContent || '').trim();
      if (!t || t.length >= 60) continue;
      if (/obyek\s+(belum\s+)?terdaftar/i.test(t)) {
        try { el.textContent = ''; } catch (e) {}
      }
    }
  }

  // INTI SCRIPT INI — hanya mengisi 2 field: No. Rangka + No. Mesin.
  // Field lain TIDAK disentuh. Di akhir, tombol "cek data" disorot supaya
  // user mengkliknya secara manual. TIDAK PERNAH klik "cek data",
  // TIDAK PERNAH submit/Simpan/bayar.
  async function fillCekRecord() {
    const row = state.rows[state.index];
    if (!row) { status('Tidak ada record yang dipilih.', true); return; }
    const btn = $('#cekFill');
    if (btn) btn.disabled = true;
    const rangkaVal = String(row['category[0][input][22]'] || '').trim();
    const mesinVal = String(row['category[0][input][23]'] || '').trim();
    const form = document.querySelector('#form_daftar');
    if (!form) {
      status('Form Pendaftaran AHU (#form_daftar) tidak ditemukan.', true);
      if (btn) btn.disabled = false;
      return;
    }
    const failures = [], filled = [];
    // 0) Bersihkan dulu teks status "Obyek (Belum) Terdaftar" yang mungkin
    // masih tertinggal dari cek record sebelumnya.
    clearObyekStatusText();
    // 1) SELALU mulai dari memilih Kategori Obyek (v1.0.1): clear saat Next
    // me-reset kategori dengan dispatch, jadi field dinamis hilang dan
    // pengisian HARUS memilih kategori dari awal lagi. Jangan lewati langkah
    // ini walau field rangka/mesin kebetulan masih ada di DOM.
    // Bagian E: select[-1]: 1 = Obyek Berserial Nomor; select[1]: 4 = Kendaraan Roda Dua.
    // load_category() membuat field dinamis, jadi pilih parent dulu dan tunggu.
    let categoryChosen = false;
    let activeCategoryIndex = '0';
    const categorySelects = [...form.querySelectorAll('select')].filter(el => /^category\[\d+\]\[select\]\[-1\]$/.test(el.name || ''));
    for (const sel of categorySelects) {
      const m = (sel.name || '').match(/^category\[(\d+)\]/);
      if (m) activeCategoryIndex = m[1];
      if ([...sel.options].some(o => o.value === '1' && /obyek berserial nomor/i.test(o.textContent || ''))) {
        // Scroll dropdown kategori ke layar supaya terlihat dipilih.
        await scrollToField(sel);
        sel.value = '1';
        dispatch(sel);
        categoryChosen = true;
        await sleep(1100);
        break;
      }
    }
    if (categoryChosen) {
      const subtypeSelects = [...form.querySelectorAll('select')].filter(el => {
        const m = (el.name || '').match(/^category\[(\d+)\]\[select\]\[1\]$/);
        return !!m && m[1] === activeCategoryIndex;
      });
      for (const sel of subtypeSelects) {
        if ([...sel.options].some(o => o.value === '4' && /kendaraan roda dua/i.test(o.textContent || ''))) {
          // Scroll dropdown sub-kategori ke layar supaya terlihat dipilih.
          await scrollToField(sel);
          sel.value = '4';
          dispatch(sel);
          await sleep(1200);
          break;
        }
      }
    }
    if (!categoryChosen) failures.push('Bagian E: kategori Obyek Berserial Nomor tidak ditemukan; periksa dropdown kategori AHU.');
    const rangkaEls = findControls('category[0][input][22]');
    const mesinEls = findControls('category[0][input][23]');
    // 2) Isi No. Rangka (category[][input][22]).
    if (!rangkaVal) {
      failures.push('No. Rangka kosong di Excel (category[0][input][22]).');
    } else if (!rangkaEls.length) {
      failures.push('Field No. Rangka (category[][input][22]) tidak ditemukan di form.');
    } else {
      const el = rangkaEls[0];
      await scrollToField(el);
      await typeInto(el, rangkaVal);
      filled.push('No. Rangka');
    }
    // 3) Isi No. Mesin (category[][input][23]).
    if (!mesinVal) {
      failures.push('No. Mesin kosong di Excel (category[0][input][23]).');
    } else if (!mesinEls.length) {
      failures.push('Field No. Mesin (category[][input][23]) tidak ditemukan di form.');
    } else {
      const el = mesinEls[0];
      await scrollToField(el);
      await typeInto(el, mesinVal);
      filled.push('No. Mesin');
    }
    status(`Record ${state.index + 1}: terisi ${filled.length}/2 (${filled.join(', ') || 'tidak ada'}).${failures.length ? ' Perlu diperiksa: ' + failures.join(' | ') : ' Klik tombol "cek data" di form AHU secara manual.'}`, failures.length > 0);
    if (failures.length) console.warn('[AHU Cek Noka Nosin] Field yang perlu diperiksa:', failures);
    console.info('[AHU Cek Noka Nosin] Field terisi:', filled);
    if (btn) btn.disabled = false;
    // Serah terima ke langkah manual "cek data" (rangka/mesin).
    // Scroll ke area rangka + sorot tombol "cek data". TIDAK PERNAH mengklik
    // tombol itu, dan TIDAK PERNAH submit/Simpan/bayar.
    try { await highlightCekData(); } catch (e) { console.info('[AHU Cek Noka Nosin] highlight cek data dilewati:', e); }
    completionChime();
  }

  $('#cekCsvFile').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (!/\.xlsx$/i.test(file.name)) throw new Error('Pilih file Excel .xlsx sesuai template tetap.');
      if (typeof XLSX === 'undefined') throw new Error('Library pembaca Excel belum dimuat. Periksa koneksi lalu refresh halaman AHU.');
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
      if (!workbook.SheetNames.length) throw new Error('Workbook Excel tidak memiliki sheet.');
      // v1.0.2: CEK_NOKA_NOSIN diutamakan — tab cek kini tinggal di Template
      // (pindah 5 Des dari MASTER). Kalau file yang dimuat adalah export
      // Template lengkap, sheet DATA_FIDUSIA berisi 357 record pendaftaran
      // online; CEK_NOKA_NOSIN berisi 20 kontrak yang memang mau dicek.
      const sheetName = workbook.SheetNames.includes('CEK_NOKA_NOSIN') ? 'CEK_NOKA_NOSIN'
        : workbook.SheetNames.includes('DATA_FIDUSIA') ? 'DATA_FIDUSIA' : workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const parsed = XLSX.utils.sheet_to_json(worksheet, { header: 1, raw: false, defval: '' });
      const cleanRows = parsed.filter(r => Array.isArray(r) && r.some(v => String(v ?? '').trim() !== ''));
      if (cleanRows.length < 2) throw new Error(`Sheet ${sheetName} harus berisi header dan minimal satu baris data.`);

      // Template dapat memiliki 1, 2, atau 3 baris header:
      // judul kelompok, label kolom, lalu ID field teknis.
      // Prioritaskan baris yang berisi ID teknis karena itulah kunci pemetaan autofill.
      const technicalKeys = new Set([
        'nm_debitur', 'no_perjanjian', 'tgl_perjanjian', 'no_akta', 'tgl_akta',
        'tgl_jangka_waktu', 'tgl_jangka_waktu_akhir', 'nm_pemberi',
        'nik_npwp_pemberi', 'pokok_dasar', 'penjaminan'
      ]);
      // v1.0.2: label kolom tab CEK_NOKA_NOSIN (Template) — header Bahasa
      // Indonesia, bukan ID teknis. Ikut dihitung supaya baris header
      // terdeteksi walau sheet diawali baris judul.
      const cekKeys = new Set([
        'No Akta', 'Id Kontrak', 'Nama Customer', 'Nama BPKB', 'Jenis', 'Tipe',
        'No Rangka', 'No Mesin', 'No Polisi', 'Tgl Kontrak', 'Hasil Cek', 'Tgl Cek'
      ]);
      let headerIndex = -1;
      let bestScore = 0;
      cleanRows.forEach((row, index) => {
        const values = row.map(v => String(v ?? '').trim());
        const score = values.filter(v => technicalKeys.has(v) || cekKeys.has(v) || /^category\[0\]\[(?:input|select)\]\[.+\]$/.test(v)).length;
        if (score > bestScore) { bestScore = score; headerIndex = index; }
      });
      // Backward compatibility: template satu baris header atau dua baris header
      // tetap diterima. Jika tidak ditemukan ID teknis, gunakan baris nonkosong pertama.
      if (headerIndex < 0 || bestScore < 2) headerIndex = 0;

      state.headers = cleanRows[headerIndex].map(h => String(h ?? '').trim());
      const nonEmptyHeaders = state.headers.filter(Boolean);
      if (nonEmptyHeaders.length < 2) throw new Error('Baris header tidak dikenali. Gunakan template Excel resmi.');
      const duplicate = nonEmptyHeaders.filter((h, i) => nonEmptyHeaders.indexOf(h) !== i);
      if (duplicate.length) throw new Error(`Header duplikat: ${[...new Set(duplicate)].join(', ')}`);
      state.rows = cleanRows.slice(headerIndex + 1)
        .filter(cells => cells.some(v => String(v ?? '').trim() !== ''))
        .map(cells => Object.fromEntries(state.headers
          .map((h, i) => [h, String(cells[i] ?? '').trim()])
          .filter(([h]) => h)))
        // v1.0.2: normalisasi format tab CEK_NOKA_NOSIN (Template) ke kunci
        // internal yang dipakai script. Format DATA_FIDUSIA sudah memakai
        // kunci ini langsung, jadi tidak berubah apa-apa untuk file lama.
        .map(row => {
          if (row['Id Kontrak'] === undefined && row['Nama BPKB'] === undefined) return row;
          const pemberi = String(row['Nama BPKB'] || '').trim();
          const customer = String(row['Nama Customer'] || '').trim();
          return {
            ...row,
            no_akta: String(row['No Akta'] || '').trim(),
            no_perjanjian: String(row['Id Kontrak'] || '').trim(),
            nm_pemberi: pemberi,
            // nm_debitur hanya diisi bila pemberi (BPKB) beda dari customer;
            // sama orang → dikosongkan (aturan UU 42/1999).
            nm_debitur: (customer && customer !== pemberi) ? customer : '',
            tgl_kontrak: String(row['Tgl Kontrak'] || '').trim(),
            'category[0][input][13]': String(row['Jenis'] || '').trim(),
            'category[0][input][14]': String(row['Tipe'] || '').trim(),
            'category[0][input][22]': String(row['No Rangka'] || '').trim(),
            'category[0][input][23]': String(row['No Mesin'] || '').trim(),
          };
        })
        // Buang baris nyasar (tanpa No. Akta DAN tanpa No. Perjanjian —
        // bukan record fidusia, mis. sisa edit yang hanya berisi satu kolom).
        .filter(row => String(row.no_akta || '').trim() !== '' || String(row.no_perjanjian || '').trim() !== '');
      state.index = 0; state.fileName = `${file.name} · sheet ${sheetName}`;
      buildBatches(); populateBatchSelect(); // Kelompokkan per REQ
      $('#cekFileInfo').textContent = `${file.name} · sheet ${sheetName} · ${state.rows.length} record · ${state.headers.length} kolom · ${state.batches.length} batch`;
      status(`Excel dimuat dari sheet ${sheetName}. Klik "Isi Noka Nosin" untuk mengisi record pertama.`);
      update();
    } catch (err) {
      state.rows = []; state.headers = []; state.batches = []; state.batchKey = ''; populateBatchSelect(); update(); status(`Gagal membaca Excel: ${err.message}`, true);
    } finally {
      // Kosongkan input file supaya file yang sama bisa dipilih lagi
      // (re-export lalu re-import) — tanpa ini event change tidak terpicu.
      e.target.value = '';
    }
  });
  $('#cekFill').addEventListener('click', fillCekRecord);
  // Next/Prev mengosongkan form AHU dari data record sebelumnya,
  // supaya rangka/mesin lama tidak tertinggal dan dikira data record baru.
  // Form baru diisi ulang hanya saat 'Isi Noka Nosin' diklik (tidak ada submit
  // otomatis di langkah ini).
  const clearPemberiFormForNext = async () => {
    // v1.0.1: Kategori Obyek di-reset DENGAN dispatch change, supaya handler
    // AHU (load_category) jalan dan field objek dinamis (Merk/Tipe/Rangka/
    // Mesin/Bukti/Nilai) beserta teks status "Obyek Belum Terdaftar" ikut
    // hilang — Next kembali ke awal (memilih Kategori Obyek), form benar-benar
    // bersih. Sebelumnya reset diam-diam tanpa dispatch, jadi field + teks
    // status record lama tertinggal. Select LAIN tetap di-reset diam-diam
    // supaya Next tetap ringan.
    // Hanya field yang benar-benar terisi yang disentuh.
    const formEl = document.getElementById('form_daftar') || document;
    const isProtected = (el) => {
      // Field disabled (abu-abu) JANGAN PERNAH disentuh, termasuk
      // Kedudukan Notaris (select name='tempat' id='tempat', disabled).
      if (el.disabled) return true;
      if (el.id === 'tempat' || el.name === 'tempat') return true;
      const key = `${el.id || ''} ${el.name || ''}`.toLowerCase();
      return key.includes('penerima') || key.includes('notaris') || key.includes('kedudukan') ||
        key.includes('flag_hutang') || el.id === 'agree';
    };
    // v1.0.1: select kategori objek (parent [-1] + subtype [1]) — reset
    // DENGAN dispatch supaya load_category AHU jalan dan field dinamis
    // beserta teks status ikut terhapus.
    const isCategorySelect = (el) => /^category\[\d+\]\[select\]\[(?:-1|1)\]$/.test(el.name || '');
    for (const sel of formEl.querySelectorAll('select')) {
      if (isProtected(sel) || !isCategorySelect(sel)) continue;
      if (sel.value === '' && sel.selectedIndex <= 0) continue;
      sel.value = '';
      sel.selectedIndex = 0;
      dispatch(sel);
    }
    // Beri handler AHU waktu untuk menghapus field dinamis + teks status.
    await sleep(300);
    for (const el of formEl.querySelectorAll('input, textarea')) {
      if (isProtected(el)) continue;
      if (el.type === 'radio' || el.type === 'checkbox') {
        // Bersihkan radio/checkbox antar record supaya nilai record
        // lama tidak bocor ke record baru yang datanya kosong. Tanpa dispatch (tetap ringan).
        if (el.checked) el.checked = false;
        continue;
      }
      if (['hidden', 'submit', 'button', 'file'].includes(el.type)) continue;
      if (!String(el.value || '').trim()) continue;
      const wasReadonly = el.readOnly;
      if (wasReadonly) el.readOnly = false;
      el.value = '';
      if (wasReadonly) el.readOnly = true;
      try {
        if (window.jQuery && window.jQuery(el).hasClass('hasDatepicker')) window.jQuery(el).datepicker('setDate', null);
      } catch (e) {}
    }
    for (const sel of formEl.querySelectorAll('select')) {
      if (isProtected(sel) || isCategorySelect(sel)) continue;
      if (sel.value === '' || sel.selectedIndex <= 0) continue;
      sel.value = '';
      sel.selectedIndex = 0;
    }
    for (const sp of formEl.querySelectorAll('[id*="terbilang"], [class*="terbilang"], #format_rp1, .format_rp2, #format, #format2, #RpText, #RpText2, .RpText2')) {
      try { sp.textContent = ''; } catch (e) {}
      try { if (sp.id === 'RpText' || sp.id === 'RpText2' || sp.classList.contains('RpText2')) sp.innerHTML = ''; } catch (e) {}
    }
    // v1.0.1: pengaman — bersihkan teks status "Obyek (Belum) Terdaftar"
    // secara langsung, bila masih lolos setelah dispatch kategori.
    clearObyekStatusText();
  };
  // Nomor panel di-update DULU, baru form dikosongkan, supaya klik
  // langsung terlihat di panel dan tidak terasa 'tidak masuk' lalu diklik lagi.
  const goToRecord = async (delta) => {
    // Next/Prev hanya bergerak di dalam batch yang dipilih.
    const idxs = batchIndices();
    const pos = idxs.indexOf(state.index);
    const nextPos = (pos < 0 ? 0 : pos) + delta;
    if (nextPos < 0 || nextPos >= idxs.length) return;
    state.index = idxs[nextPos];
    update();
    status('Record dipilih, form dikosongkan (kecuali Penerima Fidusia dan data notaris). Klik "Isi Noka Nosin" untuk memuat record ini.');
    await clearPemberiFormForNext();
  };
  // Kotak Loncat — TERKUNCI di batch yang dipilih.
  // Ketik #N (cth #5) -> record ke-N di dalam batch yang dipilih.
  // Ketik No. Akta (cth 80) -> cari HANYA di batch yang dipilih; bila tidak
  // ada di batch itu, loncat GAGAL dan batch TIDAK berubah (tidak pindah ke
  // batch lain). Untuk loncat bebas, pilih dulu 'Semua record' di dropdown batch.
  const jumpToRecord = async () => {
    const input = document.querySelector('#cekJump');
    if (!input) return;
    const q = String(input.value || '').trim();
    if (!q) { status('Ketik #No. record (cth #5) atau No. Akta (cth 80) di kotak Loncat.', true); return; }
    const idxs = batchIndices();
    const batchLabel = state.batchKey ? (state.batches.find(b => b.key === state.batchKey)?.label || state.batchKey) : 'Semua';
    let target = -1;
    if (q.startsWith('#')) {
      // #N = record ke-N di dalam batch yang dipilih (1-based).
      const n = parseInt(q.slice(1), 10);
      if (!isNaN(n) && n >= 1 && n <= idxs.length) target = idxs[n - 1];
    } else {
      // No. Akta: cari HANYA di batch yang dipilih. Batch TIDAK pernah berubah.
      target = idxs.find(i => String(state.rows[i]?.no_akta || '').trim() === q);
      if (target === undefined) target = -1;
    }
    if (target === -1 || target === undefined || target === null) {
      // Bantu: akta itu ada di batch mana (bila ada), supaya user tahu harus
      // pilih batch apa — tapi batch TIDAK diubah otomatis.
      let where = '';
      if (!q.startsWith('#')) {
        const found = state.batches.find(b => b.indices.some(i => String(state.rows[i]?.no_akta || '').trim() === q));
        if (found) where = ` No. Akta ${q} ada di batch ${found.label} — pilih batch itu atau 'Semua record' dulu.`;
        else where = ` No. Akta ${q} tidak ada di Excel ini.`;
      }
      status(`Tidak ketemu${state.batchKey ? ` di batch ${batchLabel}` : ''}: ${q.startsWith('#') ? `record ${q}` : `No. Akta ${q}`}.${where}`, true);
      return;
    }
    state.index = target;
    update();
    const row = state.rows[target] || {};
    const pos = idxs.indexOf(target);
    status(`Loncat ke record ${pos + 1} / ${idxs.length} di batch ${batchLabel} (No. Akta ${row.no_akta || '—'}). Klik "Isi Noka Nosin" untuk memuat record ini.`);
    await clearPemberiFormForNext();
  };
  $('#cekPrev').addEventListener('click', () => goToRecord(-1));
  $('#cekNext').addEventListener('click', () => goToRecord(1));
  // Ganti batch -> loncat ke record pertama batch itu.
  $('#cekBatch').addEventListener('change', async () => {
    const sel = document.querySelector('#cekBatch');
    state.batchKey = sel ? sel.value : '';
    const idxs = batchIndices();
    if (!idxs.length) { update(); return; }
    state.index = idxs[0];
    update();
    const b = state.batches.find(x => x.key === state.batchKey);
    status(b ? `Batch ${b.label} dipilih (${b.indices.length} record). Record pertama batch ini sudah dipilih.` : `Semua record dipilih (${state.rows.length} record).`);
    await clearPemberiFormForNext();
  });
  // Kotak Loncat (tombol + Enter).
  $('#cekJumpBtn').addEventListener('click', jumpToRecord);
  $('#cekJump').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); jumpToRecord(); } });

  // v1.0.1 — Shortcut keyboard (Alt+huruf): Alt+A = Prev, Alt+S = Isi
  // Noka Nosin, Alt+D = Next, Alt+F = fokus ke kotak Loncat (langsung
  // ketik lalu Enter). Klaster A-S-D-F di home row kiri, gampang dijangkau
  // satu tangan kiri. Alt+huruf tidak mengetik karakter ke field, jadi
  // shortcut boleh jalan dari mana saja — KECUALI saat focus sedang di
  // pemilih file Excel (supaya tidak mengganggu dialog file).
  document.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = e.target;
    if (t && t.tagName === 'INPUT' && t.type === 'file') return;
    const k = String(e.key || '').toLowerCase();
    if (k === 's') {
      e.preventDefault();
      if (!$('#cekFill').disabled) fillCekRecord();
    } else if (k === 'd') {
      e.preventDefault();
      if (!$('#cekNext').disabled) goToRecord(1);
    } else if (k === 'a') {
      e.preventDefault();
      if (!$('#cekPrev').disabled) goToRecord(-1);
    } else if (k === 'f') {
      e.preventDefault();
      const jump = document.querySelector('#cekJump');
      if (jump) { jump.focus(); jump.select(); }
    }
  });

  $('#cekMin').addEventListener('click', () => {
    const body = $('#cekBody');
    body.hidden = !body.hidden;
    $('#cekMin').textContent = body.hidden ? '+' : '−';
  });
  update();
})();
