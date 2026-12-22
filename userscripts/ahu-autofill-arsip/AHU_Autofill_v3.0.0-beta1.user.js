// ==UserScript==
// @name         AHU Fidusia Autofill v3.0.0-beta1 (layanan.ahu.go.id, Step 1 saja)
// @namespace    local.ahu-fidusia-autofill
// @version      3.0.0-beta1
// @description  BETA: isi Langkah 1 Identitas Pemberi Perseorangan di layanan AHU baru dari Excel Template yang sama. TIDAK PERNAH klik Selanjutnya/submit/bayar. Step 2-4 menyusul setelah HTML form-nya ada.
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
 * Beta ini HANYA mengisi Langkah 1 (Perseorangan), lalu BERHENTI.
 * User memeriksa sendiri dan mengklik "Selanjutnya" sendiri.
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
 * Ada Dynatrace monitoring di halaman: script memberi jeda acak
 * manusiawi 300-1200ms antar field dan TIDAK mengakali/mematikannya.
 */
(() => {
  'use strict';
  if (document.getElementById('ahuV3Panel')) return;

  const state = { rows: [], headers: [], index: 0, fileName: '', busy: false };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const jeda = () => sleep(300 + Math.random() * 900); // 300-1200ms acak
  const norm = v => String(v ?? '').trim().toUpperCase().replace(/\s+/g, ' ');

  // ---------- Panel ----------
  const panel = document.createElement('section');
  panel.id = 'ahuV3Panel';
  panel.innerHTML = `
    <div class="ahu-head"><strong>AHU AUTOFILL v3.0.0-beta1 · Step 1</strong>
      <button type="button" id="ahuMin" title="Minimalkan">−</button></div>
    <div id="ahuBody">
      <div id="ahuSummary" class="ahu-note">Excel: belum dipilih</div>
      <label class="ahu-label">Pilih file Excel Template (.xlsx)
        <input id="ahuFile" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>
      <label class="ahu-label">Email fallback (bila email_pemberi kosong)
        <input id="ahuEmailFb" type="text" placeholder="email aktif"></label>
      <label class="ahu-label">HP fallback (bila no_hp_pemberi kosong)
        <input id="ahuHpFb" type="text" placeholder="08xxxxxxxxxx"></label>
      <button type="button" id="ahuFill" disabled>Isi Langkah 1 (Pemberi)</button>
      <div class="ahu-nav">
        <button type="button" id="ahuPrev" disabled>← Prev</button>
        <button type="button" id="ahuNext" disabled>Next →</button>
      </div>
      <div id="ahuProgress">Record 0 / 0</div>
      <div id="ahuStatus" role="status">Menunggu file Excel. BETA: hanya Langkah 1, script tidak klik Selanjutnya.</div>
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
    $(id).addEventListener('change', () => localStorage.setItem(key, $(id).value.trim()));
  }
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

  // ---------- Isi Langkah 1 ----------
  async function fillStep1() {
    if (state.busy || !state.rows.length) return;
    const row = { ...state.rows[state.index] };
    if (!byId('identity_pemberi.jenis_pendaftaran')) {
      status('Form Langkah 1 tidak ditemukan. Buka menu Pendaftaran → Mulai Pendaftaran dulu, lalu klik lagi.', true);
      return;
    }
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
      await setText('identity_pemberi.email', email, 'Email', log);
      await setText('identity_pemberi.no_tlpon', hp, 'Nomor Telepon', log);
      await setText('identity_pemberi.npwp', nik, 'NPWP (=NIK)', log);
      await setText('identity_pemberi.nik', nik, 'NIK', log);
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
      await setText('identity_pemberi.alamat', row.almt_pemberi, 'Alamat Lengkap', log);

      const gagal = log.filter(l => l.startsWith('✗') || l.startsWith('⚠'));
      status(`Langkah 1 selesai diisi. Periksa semua field, lalu klik "Selanjutnya" SENDIRI.\n${log.join('\n')}`,
        gagal.length > 0);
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
  document.addEventListener('keydown', e => {
    if (e.altKey && e.shiftKey && e.code === 'KeyF') { e.preventDefault(); fillStep1(); }
  });
  update();
})();
