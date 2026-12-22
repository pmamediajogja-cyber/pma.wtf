// ==UserScript==
// @name         AHU Fidusia Autofill v3.1.0-beta4 (layanan.ahu.go.id, Step 1 + auto ke Step 2)
// @namespace    local.ahu-fidusia-autofill
// @version      3.1.0-beta4
// @description  BETA: isi Langkah 1 Identitas Pemberi Perseorangan di layanan AHU baru dari Excel Template yang sama. Bila semua wajib terisi, tanpa error, dan Dukcapil VALID, auto-klik Selanjutnya ke Langkah 2 lalu klik + Tambah penerima bila tabel kosong, kemudian BERHENTI (form penerima belum ada HTML-nya). Tidak pernah submit/bayar.
// @match        https://layanan.ahu.go.id/fidusia*
// @match        https://*.ahu.go.id/fidusia*
// @grant        none
// @require      https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js
// @run-at       document-idle
// ==/UserScript==

/*
 * AHU BARU (layanan.ahu.go.id/fidusia) — React SPA, form 6 langkah:
 * 1 Identitas Pemberi, 2 Identitas Penerima, 3 Informasi Jaminan,
 * 4 Objek Jaminan, 5 Konfirmasi Data, 6 Pembayaran.
 * Beta ini mengisi Langkah 1 (Perseorangan). Bila SEMUA field wajib
 * terisi, tidak ada error merah/.invalid-feedback terlihat, tidak ada
 * log ⚠/✗, dan verifikasi Dukcapil sukses (teks "VALID SESUAI
 * DUKCAPIL"), script auto-klik "Selanjutnya" (checkbox panel "Auto
 * Selanjutnya", default ON) setelah jeda manusiawi 1-2,5 detik.
 * Ada ⚠/✗/error/verifikasi tidak jelas = BERHENTI, user periksa manual.
 * Di Langkah 2: bila tabel penerima kosong ("Data Tidak Ditemukan"),
 * script klik "+ Tambah" lalu BERHENTI dan minta HTML/screenshot form
 * penerima (field-nya belum diketahui, tidak dikarang). Bila tabel
 * sudah berisi penerima, script TIDAK klik Tambah, melaporkan nama di
 * tabel, dan berhenti menunggu user memilih. Tidak pernah submit/bayar.
 *
 * Data: file Excel Template yang sama seperti script lama v2.3.1
 * (sheet DATA_FIDUSIA, baris header ID teknis). Mapping:
 *   nm_pemberi            -> identity_pemberi.nama
 *   NIK (digit 7-8)       -> identity_pemberi.jenis_kelamin (Laki-Laki/Perempuan)
 *   email_pemberi         -> identity_pemberi.email        (wajib di form baru!)
 *   no_hp_pemberi         -> identity_pemberi.no_tlpon     (kosong -> fallback panel)
 *   nik_npwp_pemberi      -> identity_pemberi.npwp DAN .nik (NPWP = NIK)
 *   nm_debitur            -> identity_pemberi.nama_debitur (kosong bila sama dgn pemberi)
 *   jenis_penggunaan      -> identity_pemberi.jenis_penggunaan (Produktif/Konsumtif)
 *   provinsi_pemberi      -> react-select Provinsi
 *   sel_kab_kota|kab_kota_pemberi -> react-select Kabupaten/Kota
 *   kecamatan_pemberi     -> react-select Kecamatan
 *   kelurahan_pemberi     -> react-select Kelurahan/Desa
 *   rt_pemberi/rw_pemberi -> identity_pemberi.rt/.rw (RW kosong -> 000)
 *   kode_pos_pemberi|kodepos_pemberi|kode_pos -> identity_pemberi.kode_pos
 *   almt_pemberi          -> identity_pemberi.alamat
 * Tetap: jenis_pendaftaran=perseorangan, kewarganegaraan=WNI.
 * Sub penggunaan (Usaha Mikro/Kecil/...) TIDAK ditebak, manual.
 *
 * Perbaikan beta2/beta3 (tes live 21-12-2026):
 * - Email WAJIB: bila email_pemberi DAN fallback panel kosong/tidak valid,
 *   script BERHENTI SEBELUM mengisi apa pun dan minta fallback diisi.
 * - Alamat Template <15 karakter ditolak form ("terlalu pendek"), jadi
 *   dilengkapi otomatis cukup dengan nama desa/kelurahan saja:
 *   "ALAMAT, KELURAHAN" (keputusan user 21-12-2026, beta3). Bila hasil
 *   gabungan masih <10 karakter, kecamatan ditambah sebagai cadangan.
 * - Ikon kaca pembesar di sebelah NIK diklik untuk verifikasi Dukcapil;
 *   hasil ditunggu, bila gagal script berhenti sebelum wilayah.
 *   Tes live 21-12-2026: sukses = "DATA NIK, NAMA, DAN JENIS KELAMIN
 *   VALID SESUAI DUKCAPIL"; alamat dilengkapi nama desa diterima form.
 * Beta4: auto-Selanjutnya bersyarat + klik "+ Tambah" di Langkah 2
 * (tabel kosong), lalu berhenti menunggu HTML form penerima.
 *
 * Ada Dynatrace monitoring di halaman: script memberi jeda acak
 * manusiawi 300-1200ms antar field dan TIDAK mengakali/mematikannya.
 */
(() => {
  'use strict';
  if (document.getElementById('ahuV3Panel')) return;

  const state = { rows: [], headers: [], index: 0, fileName: '', busy: false, step2Handled: false, step2Busy: false };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const jeda = () => sleep(300 + Math.random() * 900); // 300-1200ms acak
  const norm = v => String(v ?? '').trim().toUpperCase().replace(/\s+/g, ' ');

  // ---------- Panel ----------
  const panel = document.createElement('section');
  panel.id = 'ahuV3Panel';
  panel.innerHTML = `
    <div class="ahu-head"><strong>AHU AUTOFILL v3.1.0-beta4 · Step 1–2</strong>
      <button type="button" id="ahuMin" title="Minimalkan">−</button></div>
    <div id="ahuBody">
      <div id="ahuSummary" class="ahu-note">Excel: belum dipilih</div>
      <label class="ahu-label">Pilih file Excel Template (.xlsx)
        <input id="ahuFile" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>
      <label class="ahu-label">Email fallback (bila email_pemberi kosong)
        <input id="ahuEmailFb" type="text" placeholder="email aktif"></label>
      <label class="ahu-label">HP fallback (bila no_hp_pemberi kosong)
        <input id="ahuHpFb" type="text" placeholder="08xxxxxxxxxx"></label>
      <label class="ahu-check"><input type="checkbox" id="ahuAutoNext" checked>
        Auto Selanjutnya (hanya bila semua wajib terisi, tanpa error, Dukcapil VALID)</label>
      <button type="button" id="ahuFill" disabled>Isi Langkah 1 (Pemberi)</button>
      <div class="ahu-nav">
        <button type="button" id="ahuPrev" disabled>← Prev</button>
        <button type="button" id="ahuNext" disabled>Next →</button>
      </div>
      <div id="ahuProgress">Record 0 / 0</div>
      <div id="ahuStatus" role="status">Menunggu file Excel. BETA: Langkah 1 + auto ke Langkah 2 bila bersih & Dukcapil VALID, lalu klik + Tambah dan berhenti.</div>
    </div>`;
  document.body.appendChild(panel);
  const css = document.createElement('style');
  css.textContent = `
    #ahuV3Panel{position:fixed;z-index:2147483647;left:12px;bottom:12px;width:min(270px,calc(100vw - 24px));background:rgba(250,252,255,.95);color:#18212b;border:1px solid #b8c4d0;border-radius:10px;box-shadow:0 6px 22px rgba(0,0,0,.18);font:12px/1.4 -apple-system,BlinkMacSystemFont,Arial,sans-serif}
    #ahuV3Panel *{box-sizing:border-box}
    #ahuV3Panel .ahu-head{display:flex;justify-content:space-between;align-items:center;background:#173b63;color:#fff;padding:7px 9px;border-radius:10px 10px 0 0}
    #ahuV3Panel .ahu-head button{background:transparent;color:#fff;border:1px solid #ffffff66;border-radius:6px;padding:0 7px;cursor:pointer}
    #ahuV3Panel #ahuBody{padding:9px}
    #ahuV3Panel .ahu-note{background:#fff6d9;padding:7px;border-radius:6px;margin:0 0 8px;overflow-wrap:anywhere}
    #ahuV3Panel .ahu-label{display:block;font-weight:600;margin:0 0 8px}
    #ahuV3Panel .ahu-label input{display:block;width:100%;margin-top:4px;padding:6px;border:1px solid #b7c2ce;border-radius:6px;font-size:12px}
    #ahuV3Panel .ahu-check{display:flex;gap:6px;align-items:flex-start;font-weight:600;margin:0 0 8px;cursor:pointer}
    #ahuV3Panel .ahu-check input{margin-top:2px}
    #ahuV3Panel #ahuFill{width:100%;padding:12px 10px;font-size:14px;font-weight:800;color:#fff;background:linear-gradient(135deg,#2563eb,#173b63);border:none;border-radius:10px;cursor:pointer}
    #ahuV3Panel .ahu-nav{display:flex;gap:8px;margin:8px 0}
    #ahuV3Panel .ahu-nav button{flex:1;padding:9px 6px;font-weight:700;background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;cursor:pointer}
    #ahuV3Panel button:disabled{opacity:.45;cursor:not-allowed}
    #ahuV3Panel #ahuStatus{padding:7px;background:#f1f5f9;border-radius:6px;overflow-wrap:anywhere;white-space:pre-line}
    #ahuV3Panel #ahuProgress{margin:6px 0;color:#445466}`;
  document.head.appendChild(css);
  const $ = s => panel.querySelector(s);
  const status = (msg, bad = false) => {
    $('#ahuStatus').textContent = msg;
    $('#ahuStatus').style.background = bad ? '#ffe5e5' : '#f1f5f9';
  };
  // Fallback tersimpan lokal di browser user sendiri.
  for (const [id, key] of [['#ahuEmailFb', 'ahuV3EmailFb'], ['#ahuHpFb', 'ahuV3HpFb']]) {
    $(id).value = localStorage.getItem(key) || '';
    $(id).addEventListener('input', () => localStorage.setItem(key, $(id).value.trim()));
  }
  $('#ahuAutoNext').checked = localStorage.getItem('ahuV3AutoNext') !== '0';
  $('#ahuAutoNext').addEventListener('change', () =>
    localStorage.setItem('ahuV3AutoNext', $('#ahuAutoNext').checked ? '1' : '0'));
  $('#ahuMin').addEventListener('click', () => {
    const b = $('#ahuBody');
    b.style.display = b.style.display === 'none' ? '' : 'none';
  });

  function update() {
    $('#ahuProgress').textContent = `Record ${state.rows.length ? state.index + 1 : 0} / ${state.rows.length}`;
    $('#ahuPrev').disabled = state.busy || state.index <= 0;
    $('#ahuNext').disabled = state.busy || state.index >= state.rows.length - 1;
    $('#ahuFill').disabled = state.busy || !state.rows.length;
    const row = state.rows[state.index] || {};
    $('#ahuSummary').textContent = state.rows.length
      ? `Pemberi: ${row.nm_pemberi || '—'}\nDebitur: ${row.nm_debitur || '— (sama)'}\nAkta: ${row.no_akta || '—'} · ${row.tgl_akta || '—'}\nWilayah: ${[row.kelurahan_pemberi, row.kecamatan_pemberi, row.sel_kab_kota || row.kab_kota_pemberi].filter(Boolean).join(', ') || '—'}`
      : 'Excel: belum dipilih';
    $('#ahuSummary').style.whiteSpace = 'pre-line';
  }

  // ---------- React helpers ----------
  // React controlled input: pakai native setter + event input/change,
  // kalau hanya el.value = x, state React tidak berubah.
  function setNative(el, value) {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype
      : el.tagName === 'SELECT' ? HTMLSelectElement.prototype
      : HTMLInputElement.prototype;
    const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
    if (setter) setter.call(el, value); else el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  const byId = id => document.getElementById(id);
  async function waitFor(fn, timeout = 8000, step = 200) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const v = fn();
      if (v) return v;
      await sleep(step);
    }
    return null;
  }
  async function setSelect(id, value, label, log) {
    const el = await waitFor(() => byId(id));
    if (!el) { log.push(`✗ ${label}: field tidak ditemukan`); return false; }
    if (![...el.options].some(o => o.value === value)) {
      log.push(`✗ ${label}: opsi "${value}" tidak ada`); return false;
    }
    el.focus(); setNative(el, value); el.blur();
    log.push(`✓ ${label}: ${value}`);
    await jeda();
    return true;
  }
  async function setText(id, value, label, log, { required = true } = {}) {
    const el = await waitFor(() => byId(id));
    if (!el) { log.push(`✗ ${label}: field tidak ditemukan`); return false; }
    if (!String(value ?? '').trim()) {
      if (required) log.push(`⚠ ${label}: kosong di Excel, isi manual`);
      return false;
    }
    el.focus(); setNative(el, String(value).trim()); el.blur();
    log.push(`✓ ${label}`);
    await jeda();
    return true;
  }

  // React-select wilayah berjenjang: cari input lewat label-nya,
  // ketik nama, tunggu menu opsi, klik yang cocok.
  function regionInput(labelText) {
    const labels = [...document.querySelectorAll('label')];
    const lab = labels.find(l => norm(l.textContent).startsWith(norm(labelText)));
    if (!lab) return null;
    const box = lab.parentElement;
    return box ? box.querySelector('input[role="combobox"], input') : null;
  }
  async function setRegion(labelText, wanted, log) {
    if (!String(wanted ?? '').trim()) { log.push(`⚠ ${labelText}: kosong di Excel, pilih manual`); return false; }
    const input = await waitFor(() => {
      const i = regionInput(labelText);
      return i && !i.disabled ? i : null;
    }, 10000);
    if (!input) { log.push(`✗ ${labelText}: dropdown tidak aktif/tidak ditemukan`); return false; }
    // Coba beberapa bentuk nama: apa adanya, tanpa awalan KABUPATEN/KOTA.
    const core = norm(wanted).replace(/^(KABUPATEN|KAB\.?|KOTA)\s+/, '');
    const tries = [...new Set([norm(wanted), core])];
    for (const term of tries) {
      input.focus();
      setNative(input, term);
      const opt = await waitFor(() => {
        const menus = document.querySelectorAll('[class*="-menu"], [role="listbox"]');
        for (const m of menus) {
          const opts = [...m.querySelectorAll('[role="option"], [class*="-option"]')];
          const hit = opts.find(o => {
            const t = norm(o.textContent).replace(/^(KABUPATEN|KAB\.?|KOTA)\s+/, '');
            return t === core || t === norm(wanted);
          }) || (opts.length === 1 && norm(opts[0].textContent).includes(core) ? opts[0] : null);
          if (hit) return hit;
        }
        return null;
      }, 6000);
      if (opt) {
        opt.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        opt.click();
        log.push(`✓ ${labelText}: ${opt.textContent.trim()}`);
        await jeda();
        return true;
      }
      setNative(input, '');
      await sleep(400);
    }
    log.push(`✗ ${labelText}: opsi "${wanted}" tidak ketemu, pilih manual lalu lanjutkan wilayah di bawahnya manual juga`);
    return false;
  }

  // Alamat Template pendek (<15 karakter, mis. nama dusun saja) ditolak
  // form baru: "Alamat terlalu pendek". Keputusan user 21-12-2026: cukup
  // ditambah nama desa/kelurahan saja -> "ALAMAT, KELURAHAN" (huruf
  // mengikuti Template). Bila gabungan masih <10 karakter, kecamatan
  // ditambah sebagai cadangan terakhir. Alamat panjang tidak disentuh.
  function composeAlamat(row) {
    const asli = String(row.almt_pemberi || '').trim();
    if (asli.length >= 15) return { alamat: asli, dilengkapi: false, cadanganKecamatan: false };
    const kelurahan = String(row.kelurahan_pemberi || '').trim();
    const kecamatan = String(row.kecamatan_pemberi || '').trim();
    const parts = [asli];
    if (kelurahan && !asli.toUpperCase().includes(kelurahan.toUpperCase())) parts.push(kelurahan);
    let alamat = parts.filter(Boolean).join(', ');
    let cadanganKecamatan = false;
    if (alamat.length < 10 && kecamatan && !alamat.toUpperCase().includes(kecamatan.toUpperCase())) {
      alamat = [alamat, kecamatan].filter(Boolean).join(', ');
      cadanganKecamatan = true;
    }
    return { alamat, dilengkapi: alamat !== asli, cadanganKecamatan };
  }

  // Ikon kaca pembesar di sebelah NIK = verifikasi Dukcapil (wajib klik).
  // Struktur form: input#identity_pemberi.nik di dalam div relatif, ikon
  // search (svg) di div saudara sesudahnya. Klik ikonnya, lalu tunggu
  // indikator hasil: toast/modal/alert baru, pesan validasi di dekat
  // field NIK, atau field NIK ditandai invalid. Kembalikan
  // { ok: true|false|null, pesan } — null = tidak ada indikator jelas.
  async function verifyNikDukcapil(log) {
    const nikEl = byId('identity_pemberi.nik');
    if (!nikEl) { log.push('✗ Verifikasi Dukcapil: field NIK tidak ditemukan'); return { ok: false, pesan: 'field NIK hilang' }; }
    const wrap = nikEl.parentElement;
    const svg = wrap ? wrap.querySelector('svg') : null;
    const clickable = svg ? (svg.closest('button, [role="button"], div') || svg) : null;
    if (!clickable) {
      log.push('⚠ Verifikasi Dukcapil: ikon kaca pembesar tidak ditemukan, klik manual ikon di sebelah NIK');
      return { ok: null, pesan: 'ikon tidak ditemukan' };
    }
    // Potret teks indikator yang SUDAH ada, supaya yang lama tidak
    // dikira hasil verifikasi (form bisa sudah menampilkan error lain).
    const indicatorTexts = () => {
      const texts = [];
      document.querySelectorAll('.Toastify__toast, .swal2-popup, [role="alert"], [role="dialog"]')
        .forEach(el => { const t = norm(el.textContent); if (t) texts.push(t); });
      const box = nikEl.closest('.mb-3') || wrap;
      if (box) box.querySelectorAll('.invalid-feedback, .valid-feedback, small, p')
        .forEach(el => { const t = norm(el.textContent); if (t) texts.push(t); });
      return texts;
    };
    const before = new Set(indicatorTexts());
    const namaSebelum = byId('identity_pemberi.nama')?.value || '';
    await sleep(800 + Math.random() * 1000); // jeda manusiawi sebelum klik
    clickable.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    clickable.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    if (typeof clickable.click === 'function') clickable.click();
    log.push('… Verifikasi Dukcapil: ikon kaca pembesar diklik, menunggu hasil');
    status('Verifikasi Dukcapil berjalan, menunggu hasil...');
    const GAGAL = /(TIDAK DITEMUKAN|TIDAK COCOK|TIDAK SESUAI|TIDAK VALID|TIDAK TERDAFTAR|GAGAL|ERROR|SALAH|BELUM TERDAFTAR)/;
    const SUKSES = /(BERHASIL|TERVERIFIKASI|VALID|SESUAI|DITEMUKAN|COCOK|TERDAFTAR)/;
    let sawLoading = false;
    const t0 = Date.now();
    while (Date.now() - t0 < 15000) {
      await sleep(300);
      if (document.querySelector('.MuiCircularProgress-root, [role="progressbar"]') &&
          [...document.querySelectorAll('[role="progressbar"]')].some(el => el.offsetParent !== null)) sawLoading = true;
      const baru = indicatorTexts().filter(t => !before.has(t));
      for (const t of baru) {
        if (GAGAL.test(t)) { log.push(`✗ Verifikasi Dukcapil GAGAL: ${t.slice(0, 160)}`); return { ok: false, pesan: t }; }
        if (SUKSES.test(t)) { log.push(`✓ Verifikasi Dukcapil: ${t.slice(0, 160)}`); return { ok: true, pesan: t }; }
      }
      if (nikEl.getAttribute('aria-invalid') === 'true' || nikEl.classList.contains('is-invalid')) {
        const box = nikEl.closest('.mb-3');
        const msg = box ? norm(box.querySelector('.invalid-feedback')?.textContent || '') : '';
        if (msg && !before.has(msg)) {
          log.push(`✗ Verifikasi Dukcapil: NIK ditandai tidak valid${msg ? ` — ${msg.slice(0, 160)}` : ''}`);
          return { ok: false, pesan: msg || 'NIK invalid' };
        }
      }
    }
    // Tidak ada toast/pesan: bisa berarti sukses diam-diam. Jangan
    // mengarang hasil — tandai ⚠, user wajib cek manual sebelum lanjut.
    const namaSesudah = byId('identity_pemberi.nama')?.value || '';
    const berubah = namaSesudah && namaSesudah !== namaSebelum
      ? ' Nama Pemberi berubah setelah verifikasi, periksa kesesuaiannya.' : '';
    log.push(`⚠ Verifikasi Dukcapil: tidak ada indikator hasil yang jelas dalam 15 detik${sawLoading ? ' (loading sempat terlihat)' : ''}. Periksa manual status NIK sebelum klik Selanjutnya.${berubah}`);
    return { ok: null, pesan: 'tidak ada indikator' };
  }


  // ---------- Auto-Selanjutnya + Langkah 2 (beta4) ----------
  const visible = el => !!el && el.getClientRects().length > 0;
  function findButtonByText(text) {
    return [...document.querySelectorAll('button')]
      .find(b => !panel.contains(b) && visible(b) && norm(b.textContent).includes(norm(text))) || null;
  }
  function step2Heading() {
    return [...document.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
      .find(el => visible(el) && norm(el.textContent) === 'INFORMASI PENERIMA FIDUSIA') || null;
  }
  function findPenerimaTable() {
    return [...document.querySelectorAll('table')]
      .find(t => { const h = norm(t.querySelector('thead')?.textContent || '');
                   return h.includes('NAMA') && h.includes('EMAIL'); }) || null;
  }
  // Gerbang auto-Selanjutnya: SEMUA harus bersih. Kembalikan daftar
  // alasan berhenti (kosong = boleh lanjut).
  function checkStep1Ready(log, verif) {
    const reasons = [];
    const masalah = log.filter(l => l.startsWith('⚠') || l.startsWith('✗'));
    if (masalah.length) reasons.push(`ada ${masalah.length} catatan ⚠/✗ di laporan (lihat di bawah)`);
    if (!verif || verif.ok !== true || !norm(verif.pesan).includes('VALID SESUAI DUKCAPIL'))
      reasons.push('verifikasi Dukcapil belum terkonfirmasi sukses ("VALID SESUAI DUKCAPIL")');
    const wajib = [
      ['identity_pemberi.jenis_pendaftaran', 'Pemberi Fidusia'],
      ['identity_pemberi.kewarganegaraan', 'Kewarganegaraan'],
      ['identity_pemberi.jenis_penggunaan', 'Jenis Penggunaan'],
      ['identity_pemberi.nama', 'Nama Pemberi'],
      ['identity_pemberi.jenis_kelamin', 'Jenis Kelamin'],
      ['identity_pemberi.email', 'Email'],
      ['identity_pemberi.no_tlpon', 'Nomor Telepon'],
      ['identity_pemberi.npwp', 'NPWP'],
      ['identity_pemberi.nik', 'NIK'],
      ['identity_pemberi.kode_pos', 'Kode Pos'],
      ['identity_pemberi.alamat', 'Alamat Lengkap'],
    ];
    for (const [id, label] of wajib) {
      const el = byId(id);
      if (!el || !String(el.value ?? '').trim()) reasons.push(`field wajib kosong: ${label}`);
      else if (el.getAttribute('aria-invalid') === 'true' || el.classList.contains('is-invalid'))
        reasons.push(`field ditandai tidak valid: ${label}`);
    }
    for (const label of ['Provinsi', 'Kabupaten/Kota', 'Kecamatan', 'Kelurahan/Desa']) {
      const input = regionInput(label);
      const box = input ? input.closest('div')?.parentElement?.parentElement : null;
      const terpilih = box ? box.querySelector('[class*="singleValue"]') : null;
      if (!terpilih || !terpilih.textContent.trim()) reasons.push(`wilayah belum terpilih: ${label}`);
    }
    const errors = [...document.querySelectorAll('.invalid-feedback')]
      .filter(el => visible(el) && el.textContent.trim())
      .map(el => el.textContent.trim());
    if (errors.length) reasons.push(`error form terlihat: ${[...new Set(errors)].join('; ')}`);
    return reasons;
  }
  // Langkah 2 Identitas Penerima: tabel kosong -> klik "+ Tambah" lalu
  // BERHENTI (form penerima belum ada HTML-nya, field tidak dikarang).
  // Tabel sudah berisi -> TIDAK klik Tambah, lapor nama, tunggu user.
  async function handleStep2(prevLog = []) {
    if (state.step2Busy) return;
    state.step2Busy = true;
    const log = [...prevLog];
    try {
      await sleep(600 + Math.random() * 700); // jeda manusiawi
      const table = findPenerimaTable();
      const names = table
        ? [...table.querySelectorAll('tbody tr')]
            .map(tr => (tr.querySelectorAll('td')[1]?.textContent || '').trim())
            .filter(Boolean)
        : [];
      const kosong = !table || norm(table.textContent).includes('DATA TIDAK DITEMUKAN') || names.length === 0;
      if (!kosong) {
        status(`⛔ BERHENTI di Langkah 2: tabel penerima sudah ada isinya (${names.join(', ')}). Script TIDAK klik + Tambah. Pilih penerima yang benar manual, lalu klik Selanjutnya sendiri.\n${log.join('\n')}`, true);
        return;
      }
      const btnTambah = findButtonByText('Tambah');
      if (!btnTambah) {
        status(`Langkah 2 terdeteksi dan tabel penerima kosong, tapi tombol "+ Tambah" tidak ditemukan. Klik manual, lalu kirim HTML/screenshot form penerimanya.\n${log.join('\n')}`, true);
        return;
      }
      const inputsBefore = document.querySelectorAll('input, select, textarea').length;
      status('Langkah 2: tabel penerima kosong, mengklik + Tambah...');
      await sleep(800 + Math.random() * 1000); // jeda manusiawi sebelum klik
      btnTambah.click();
      log.push('✓ Langkah 2: klik + Tambah (tabel penerima kosong)');
      const terbuka = await waitFor(() =>
        document.querySelector('[role="dialog"], .MuiDialog-root, [id^="identity_penerima"]') ||
        document.querySelectorAll('input, select, textarea').length > inputsBefore,
        6000, 300);
      status(terbuka
        ? `Form penerima terbuka. Script BERHENTI di sini — kirim HTML/screenshot form penerima ini supaya Langkah 2 bisa diotomatiskan. Jangan submit apa pun dari form ini dulu.\n${log.join('\n')}`
        : `Sudah klik + Tambah tapi form penerima belum terdeteksi terbuka. Screenshot tampilan sekarang dan kirim, script berhenti di sini.\n${log.join('\n')}`,
        !terbuka);
    } finally {
      state.step2Busy = false;
    }
  }

  // ---------- Isi Langkah 1 ----------
  async function fillStep1() {
    if (state.busy || !state.rows.length) return;
    const row = { ...state.rows[state.index] };
    if (!byId('identity_pemberi.jenis_pendaftaran')) {
      status('Form Langkah 1 tidak ditemukan. Buka menu Pendaftaran → Mulai Pendaftaran dulu, lalu klik lagi.', true);
      return;
    }
    // Email WAJIB di form baru. Cek SEBELUM mengisi apa pun: bila
    // email_pemberi kosong dan fallback panel juga kosong/tidak valid,
    // berhenti di sini — jangan isi form setengah lalu ditolak.
    const emailAwal = String(row.email_pemberi || '').trim() || $('#ahuEmailFb').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailAwal)) {
      const fb = $('#ahuEmailFb');
      fb.style.border = '2px solid #dc2626';
      fb.focus();
      status('⛔ BERHENTI SEBELUM MENGISI: Email wajib di form baru, tapi email_pemberi di Excel kosong dan Email fallback di panel belum diisi (atau formatnya tidak valid).\nIsi Email fallback di panel ini dulu, lalu klik "Isi Langkah 1" lagi. Form belum disentuh sama sekali.', true);
      return;
    }
    $('#ahuEmailFb').style.border = '';
    state.busy = true; update();
    const log = [];
    try {
      // Aturan nama: sama -> nama_debitur dikosongkan.
      if (norm(row.nm_debitur) && norm(row.nm_debitur) === norm(row.nm_pemberi)) row.nm_debitur = '';
      const nik = String(row.nik_npwp_pemberi || '').replace(/\D/g, '');
      // Jenis kelamin dari NIK digit 7-8: 01-31 laki-laki, 41-71 perempuan.
      const dd = parseInt(nik.slice(6, 8), 10);
      const gender = dd >= 1 && dd <= 31 ? 'Laki-Laki' : dd >= 41 && dd <= 71 ? 'Perempuan' : '';
      const jenisRaw = norm(row.jenis_penggunaan);
      const jenis = jenisRaw === 'PRODUKTIF' || jenisRaw === '1' ? 'Produktif'
        : jenisRaw === 'KONSUMTIF' || jenisRaw === '2' ? 'Konsumtif' : '';
      const email = String(row.email_pemberi || '').trim() || $('#ahuEmailFb').value.trim();
      const hp = String(row.no_hp_pemberi || '').replace(/\D/g, '') || $('#ahuHpFb').value.replace(/\D/g, '');
      const kodePos = row.kode_pos_pemberi || row.kodepos_pemberi || row.kode_pos || '';
      const rw = String(row.rw_pemberi || '').trim() || '000';

      status(`Mengisi Langkah 1 untuk ${row.nm_pemberi || 'record ini'}...`);
      await setSelect('identity_pemberi.jenis_pendaftaran', 'perseorangan', 'Pemberi Perseorangan', log);
      await setSelect('identity_pemberi.kewarganegaraan', 'WNI', 'Kewarganegaraan WNI', log);
      if (jenis) await setSelect('identity_pemberi.jenis_penggunaan', jenis, `Jenis Penggunaan ${jenis}`, log);
      else log.push('⚠ Jenis Penggunaan: kosong/tidak dikenal di Excel, pilih manual');
      if (jenis === 'Produktif') log.push('⚠ Jenis Sub Penggunaan (Mikro/Kecil/Menengah): manual, tidak ditebak');

      await setText('identity_pemberi.nama', row.nm_pemberi, 'Nama Pemberi', log);
      if (gender) await setSelect('identity_pemberi.jenis_kelamin', gender, `Jenis Kelamin ${gender} (dari NIK)`, log);
      else log.push('⚠ Jenis Kelamin: NIK kosong/tidak valid, pilih manual');
      await setText('identity_pemberi.email', email,
        String(row.email_pemberi || '').trim() ? 'Email (dari Excel)' : 'Email (fallback panel)', log);
      await setText('identity_pemberi.no_tlpon', hp, 'Nomor Telepon', log);
      await setText('identity_pemberi.npwp', nik, 'NPWP (=NIK)', log);
      const nikTerisi = await setText('identity_pemberi.nik', nik, 'NIK', log);
      let verif = null;
      // Verifikasi Dukcapil wajib: klik ikon kaca pembesar di sebelah NIK.
      // Bila gagal/tidak cocok, BERHENTI di sini — wilayah tidak diisi.
      if (nikTerisi) {
        verif = await verifyNikDukcapil(log);
        if (verif.ok === false) {
          status(`⛔ BERHENTI: verifikasi Dukcapil gagal untuk record ini. Periksa NIK/nama pemberi, jangan lanjutkan wilayah dan jangan klik Selanjutnya.\n${log.join('\n')}`, true);
          return;
        }
      } else {
        log.push('⚠ Verifikasi Dukcapil dilewati karena NIK kosong — isi NIK manual lalu klik ikon kaca pembesar di sebelahnya');
      }
      await setText('identity_pemberi.nama_debitur', row.nm_debitur, 'Nama Debitur', log, { required: false });
      if (!row.nm_debitur) log.push('✓ Nama Debitur dikosongkan (sama dengan pemberi)');

      // Wilayah berjenjang: berhenti berurutan, yang gagal dilaporkan.
      await setRegion('Provinsi', row.provinsi_pemberi, log);
      await setRegion('Kabupaten/Kota', row.sel_kab_kota || row.kab_kota_pemberi, log);
      await setRegion('Kecamatan', row.kecamatan_pemberi, log);
      await setRegion('Kelurahan/Desa', row.kelurahan_pemberi, log);

      await setText('identity_pemberi.rt', String(row.rt_pemberi || '').trim(), 'RT', log, { required: false });
      await setText('identity_pemberi.rw', rw, 'RW', log, { required: false });
      await setText('identity_pemberi.kode_pos', kodePos, 'Kode Pos', log);
      const { alamat, dilengkapi, cadanganKecamatan } = composeAlamat(row);
      await setText('identity_pemberi.alamat', alamat, 'Alamat Lengkap', log);
      if (dilengkapi) log.push(`✓ Alamat asli di Excel terlalu pendek (<15 karakter), dilengkapi nama desa/kelurahan${cadanganKecamatan ? ' + kecamatan (cadangan, gabungan masih <10 karakter)' : ''} jadi: ${alamat}`);

      await sleep(800); // beri waktu validasi form selesai render
      const reasons = checkStep1Ready(log, verif);
      if (!$('#ahuAutoNext').checked) {
        status(`Langkah 1 selesai diisi. Auto Selanjutnya MATI di panel — periksa semua field, lalu klik "Selanjutnya" SENDIRI.${reasons.length ? `\nCatatan gerbang: ${reasons.join('; ')}` : ''}\n${log.join('\n')}`,
          reasons.length > 0);
        return;
      }
      if (reasons.length) {
        status(`⛔ Langkah 1 selesai tapi TIDAK auto-Selanjutnya:\n- ${reasons.join('\n- ')}\nPeriksa/perbaiki manual, lalu klik "Selanjutnya" sendiri.\n${log.join('\n')}`, true);
        return;
      }
      const btnNext = findButtonByText('Selanjutnya');
      if (!btnNext) {
        status(`Langkah 1 bersih dan Dukcapil VALID, tapi tombol "Selanjutnya" tidak ditemukan. Klik manual.\n${log.join('\n')}`, true);
        return;
      }
      status('Langkah 1 bersih + Dukcapil VALID. Auto-klik Selanjutnya ke Langkah 2...');
      await sleep(1000 + Math.random() * 1500); // jeda manusiawi 1-2,5 detik
      if (!$('#ahuAutoNext').checked) {
        status(`Auto Selanjutnya dimatikan saat jeda — script berhenti, klik "Selanjutnya" sendiri.\n${log.join('\n')}`, true);
        return;
      }
      btnNext.click();
      log.push('✓ Auto-klik Selanjutnya -> Langkah 2');
      const arrived = await waitFor(() => step2Heading(), 10000, 300);
      if (!arrived) {
        status(`Sudah klik Selanjutnya tapi Langkah 2 (Informasi Penerima Fidusia) belum terdeteksi dalam 10 detik. Periksa tampilan form, script berhenti.\n${log.join('\n')}`, true);
        return;
      }
      state.step2Handled = true; // watcher tidak dobel menangani
      await handleStep2(log);
    } catch (err) {
      status(`Berhenti karena error: ${err.message}\n${log.join('\n')}`, true);
    } finally {
      state.busy = false; update();
    }
  }

  // ---------- Baca Excel (pola sama script lama) ----------
  $('#ahuFile').addEventListener('change', async e => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (typeof XLSX === 'undefined') throw new Error('Library pembaca Excel belum dimuat, refresh halaman.');
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: false });
      const sheetName = wb.SheetNames.includes('DATA_FIDUSIA') ? 'DATA_FIDUSIA' : wb.SheetNames[0];
      const parsed = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, raw: false, defval: '' });
      const clean = parsed.filter(r => Array.isArray(r) && r.some(v => String(v ?? '').trim() !== ''));
      if (clean.length < 2) throw new Error('Sheet harus berisi header dan minimal satu baris data.');
      const keys = new Set(['nm_debitur', 'no_perjanjian', 'no_akta', 'tgl_akta', 'nm_pemberi', 'nik_npwp_pemberi', 'pokok_dasar']);
      let hi = 0, best = 0;
      clean.forEach((r, i) => {
        const score = r.filter(v => keys.has(String(v ?? '').trim())).length;
        if (score > best) { best = score; hi = i; }
      });
      state.headers = clean[hi].map(h => String(h ?? '').trim());
      state.rows = clean.slice(hi + 1)
        .filter(c => c.some(v => String(v ?? '').trim() !== ''))
        .map(c => Object.fromEntries(state.headers.map((h, i) => [h, String(c[i] ?? '').trim()]).filter(([h]) => h)));
      state.index = 0; state.fileName = file.name;
      status(`Excel dimuat: ${state.rows.length} record (sheet ${sheetName}). Buka form Pendaftaran, lalu klik "Isi Langkah 1".`);
      update();
    } catch (err) {
      state.rows = []; update();
      status(`Gagal membaca Excel: ${err.message}`, true);
    }
  });
  $('#ahuFill').addEventListener('click', fillStep1);
  $('#ahuPrev').addEventListener('click', () => { if (state.index > 0) { state.index--; update(); } });
  $('#ahuNext').addEventListener('click', () => { if (state.index < state.rows.length - 1) { state.index++; update(); } });
  // Pantau kedatangan di Langkah 2 (mis. user klik Selanjutnya manual
  // karena Auto mati): tangani sekali per kedatangan. Heading hilang
  // (kembali ke Langkah 1) = reset, kedatangan berikutnya ditangani lagi.
  setInterval(() => {
    if (!step2Heading()) { state.step2Handled = false; return; }
    if (!state.busy && !state.step2Busy && !state.step2Handled) {
      state.step2Handled = true;
      handleStep2([]);
    }
  }, 1000);
  document.addEventListener('keydown', e => {
    if (e.altKey && e.shiftKey && e.code === 'KeyF') { e.preventDefault(); fillStep1(); }
  });
  update();
})();
