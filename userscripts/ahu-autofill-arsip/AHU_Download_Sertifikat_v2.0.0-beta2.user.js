// ==UserScript==
// @name         AHU Download Sertifikat (layanan baru)
// @namespace    pma.wtf
// @version      2.0.0-beta2
// @description  Download sertifikat fidusia antrean dari Daftar Fidusia layanan.ahu.go.id/fidusia — cari per voucher/nama, buka Sertifikat Pendaftaran, simpan PDF nama pola {Pemberi}_{akta}_{tgl}_{Voucher}_SERTIFIKAT FIDUSIA.pdf. Tidak submit/bayar.
// @match        https://elayanan.ahu.go.id/fidusia/*
// @match        https://layanan.ahu.go.id/fidusia/*
// @grant        unsafeWindow
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';
  const W = (typeof unsafeWindow !== 'undefined') ? unsafeWindow : window;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  let berhenti = false;
  let sedangJalan = false;
  let blobTerakhir = null;      // {blob, waktu}
  let penungguBlob = null;      // resolver

  // Tangkap PDF yang dibuat aplikasi (blob:) tanpa menyentuh token/login.
  try {
    const asli = W.URL.createObjectURL.bind(W.URL);
    W.URL.createObjectURL = function (obj) {
      const url = asli(obj);
      try {
        if (obj && obj.type && obj.type.indexOf('pdf') !== -1) {
          blobTerakhir = { blob: obj, waktu: Date.now() };
          if (penungguBlob) { const p = penungguBlob; penungguBlob = null; p(obj); }
        }
      } catch (e) { /* abaikan */ }
      return url;
    };
  } catch (e) { /* fallback iframe di bawah */ }

  function tungguBlob(timeoutMs) {
    return new Promise(resolve => {
      const mulai = Date.now();
      penungguBlob = resolve;
      (async () => {
        while (Date.now() - mulai < timeoutMs) {
          await sleep(500);
          if (!penungguBlob) return; // sudah ter-resolve hook
          // fallback: iframe dialog blob:
          const ifr = document.querySelector('.MuiDialog-root iframe[src^="blob:"]');
          if (ifr) {
            try {
              const r = await fetch(ifr.src);
              const b = await r.blob();
              if (b && b.size > 1000) { const p = penungguBlob; penungguBlob = null; p(b); return; }
            } catch (e) { /* tunggu lagi */ }
          }
        }
        if (penungguBlob) { penungguBlob = null; resolve(null); }
      })();
    });
  }

  // ---------- Panel ----------
  const panel = document.createElement('div');
  panel.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:99999;width:340px;background:#fff;border:2px solid #041043;border-radius:10px;padding:10px;font:13px system-ui;box-shadow:0 4px 18px rgba(0,0,0,.25)';
  panel.innerHTML =
    '<b>AHU Download Sertifikat v2.0.0-beta2</b>' +
    '<div style="margin:6px 0;color:#444">Antrean 1 baris 1 sertifikat:<br><code>voucher|nama|akta|tgl-akta</code><br>atau nama pemberi saja. Akta/tgl boleh kosong.</div>' +
    '<textarea id="ahu-antrean" rows="6" style="width:100%;box-sizing:border-box" placeholder="8202...|NAMA PEMBERI|192|17-12-2026"></textarea>' +
    '<div style="display:flex;gap:6px;margin-top:6px">' +
    '<button id="ahu-jalan" style="flex:1;padding:8px;background:#041043;color:#fff;border:0;border-radius:6px;cursor:pointer">Download Antrean</button>' +
    '<button id="ahu-halaman" style="flex:1;padding:8px;background:#e8ecf7;border:0;border-radius:6px;cursor:pointer">Halaman Ini Saja</button>' +
    '<button id="ahu-stop" style="padding:8px;background:#c62828;color:#fff;border:0;border-radius:6px;cursor:pointer">Stop</button></div>' +
    '<div id="ahu-log" style="margin-top:8px;max-height:180px;overflow:auto;white-space:pre-wrap;font-size:12px"></div>';
  document.body.appendChild(panel);
  const logEl = panel.querySelector('#ahu-log');
  function log(s) { logEl.textContent += s + '\n'; logEl.scrollTop = logEl.scrollHeight; }
  panel.querySelector('#ahu-stop').onclick = () => { berhenti = true; log('⏹ Stop diminta, berhenti setelah file ini.'); };

  // ---------- Helper DOM ----------
  function inputCari() {
    return [...document.querySelectorAll('input')].find(i => /cari/i.test(i.placeholder || ''));
  }
  function setNilaiReact(el, nilai) {
    const setter = Object.getOwnPropertyDescriptor(W.HTMLInputElement.prototype, 'value').set;
    setter.call(el, nilai);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function barisTabel() {
    return [...document.querySelectorAll('tbody tr')].map(tr => {
      const td = [...tr.querySelectorAll('td')].map(x => x.textContent.trim().replace(/\s+/g, ' '));
      return { tr, sertifikat: td[1] || '', voucher: (td[2] || '').replace(/\D/g, ''), pemberi: td[4] || '', tglAkta: td[8] || '', status: td[10] || '' };
    }).filter(r => r.voucher);
  }
  async function tunggu(fn, timeoutMs, jeda) {
    const mulai = Date.now();
    while (Date.now() - mulai < timeoutMs) {
      const v = fn();
      if (v) return v;
      await sleep(jeda || 400);
    }
    return null;
  }
  function namaFile(item, row) {
    const bersih = s => (s || '').toString().trim().replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ');
    const nama = bersih(item.nama || row.pemberi).replace(/^(TUAN|NYONYA|NONA)\s+/i, '');
    const akta = bersih(item.akta);
    const tgl = bersih(item.tgl);
    const voucher = bersih(item.voucher || row.voucher);
    return [nama, akta, tgl, voucher].filter(Boolean).join('_') + '_SERTIFIKAT FIDUSIA.pdf';
  }
  function simpanBlob(blob, nama) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nama;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  async function tutupDialog() {
    const dlg = document.querySelector('.MuiDialog-root');
    if (!dlg) return;
    const btn = dlg.querySelector('h2 button, .MuiDialogTitle-root button');
    if (btn) btn.click();
    await tunggu(() => !document.querySelector('.MuiDialog-root iframe'), 5000);
  }

  async function downloadSatu(item) {
    const kataCari = item.voucher || item.nama;
    const inp = inputCari();
    if (!inp) { log('✗ Kolom pencarian tidak ketemu. Buka menu Daftar Fidusia tab Sertifikat Terbit dulu.'); return false; }
    setNilaiReact(inp, kataCari);
    // Sebagian pencarian React baru jalan setelah Enter; kirim juga sebagai pengaman.
    ['keydown','keypress','keyup'].forEach(t => inp.dispatchEvent(new KeyboardEvent(t, {key:'Enter', code:'Enter', keyCode:13, which:13, bubbles:true})));
    await sleep(rand(1200, 2200));
    const normNama = x => (x||'').toUpperCase().replace(/^(TUAN|NYONYA|NONA)\s+/,'').replace(/\s+/g,' ').trim();
    const cocok = () => barisTabel().filter(r =>
      (item.voucher && r.voucher === item.voucher) ||
      (!item.voucher && normNama(r.pemberi).includes(normNama(item.nama)))
    );
    const rows = await tunggu(() => { const c = cocok(); return c.length ? c : null; }, 15000);
    if (!rows) { log('✗ Tidak ketemu: ' + kataCari); return false; }
    if (!item.voucher && rows.length > 1) { log('⛔ Nama "' + item.nama + '" ketemu ' + rows.length + ' baris, berhenti biar tidak salah file. Pakai format voucher|nama|akta|tgl.'); return false; }
    const row = rows[0];
    if (item.voucher && item.nama && normNama(row.pemberi) !== normNama(item.nama) && !normNama(row.pemberi).includes(normNama(item.nama))) {
      log('⛔ Voucher ketemu tapi nama beda: antrean "' + item.nama + '" vs tabel "' + row.pemberi + '". Berhenti, cek antrean dulu.'); return false;
    }
    if (row.status && !/berhasil/i.test(row.status)) { log('⛔ Status bukan berhasil (' + row.status + '): ' + row.pemberi + '. Dilewati.'); return false; }
    log('→ ' + row.pemberi + ' | voucher ' + row.voucher);
    const tombolAksi = [...row.tr.querySelectorAll('button')].pop();
    if (!tombolAksi) { log('✗ Tombol aksi tidak ketemu'); return false; }
    tombolAksi.click();
    const menu = await tunggu(() => [...document.querySelectorAll('.MuiPopover-root *, [role="menu"] *')]
      .find(el => el.children.length === 0 && el.textContent.trim() === 'Sertifikat Pendaftaran'), 8000);
    if (!menu) { log('✗ Menu Sertifikat Pendaftaran tidak muncul'); return false; }
    await sleep(rand(500, 1100));
    blobTerakhir = null;
    const janjiBlob = tungguBlob(90000); // PDF bisa 13 detik+
    (menu.closest('div') || menu).click();
    const blob = await janjiBlob;
    if (!blob) { log('✗ PDF tidak tertangkap dalam 90 detik: ' + row.pemberi); await tutupDialog(); return false; }
    const kepala = await blob.slice(0,5).text().catch(()=> '');
    if (kepala.indexOf('%PDF-') !== 0) { log('✗ File tertangkap bukan PDF valid: ' + row.pemberi); await tutupDialog(); return false; }
    const nama = namaFile(item, row);
    simpanBlob(blob, nama);
    log('✓ Tersimpan: ' + nama + ' (' + Math.round(blob.size / 1024) + ' kB)');
    await sleep(rand(800, 1500));
    await tutupDialog();
    return true;
  }

  function parseAntrean(teks) {
    return teks.split('\n').map(s => s.trim()).filter(Boolean).map(baris => {
      const p = baris.split('|').map(x => x.trim());
      if (p.length === 1) return /^\d{10,}$/.test(p[0].replace(/\s/g, ''))
        ? { voucher: p[0].replace(/\D/g, ''), nama: '', akta: '', tgl: '' }
        : { voucher: '', nama: p[0], akta: '', tgl: '' };
      return { voucher: (p[0] || '').replace(/\D/g, ''), nama: p[1] || '', akta: p[2] || '', tgl: p[3] || '' };
    });
  }

  async function jalan(items) {
    if (sedangJalan) { log('⚠ Masih jalan, tunggu selesai atau klik Stop dulu.'); return; }
    sedangJalan = true;
    berhenti = false;
    let ok = 0, gagal = 0;
    log('Mulai ' + items.length + ' sertifikat…');
    for (let i = 0; i < items.length; i++) {
      if (berhenti) { log('Berhenti di ' + i + '/' + items.length); break; }
      log('[' + (i + 1) + '/' + items.length + ']');
      try { (await downloadSatu(items[i])) ? ok++ : gagal++; }
      catch (e) { gagal++; log('✗ Error: ' + e.message); await tutupDialog(); }
      if (i < items.length - 1) await sleep(rand(2000, 4000));
    }
    const inp = inputCari(); if (inp) setNilaiReact(inp, '');
    sedangJalan = false;
    log('Selesai. Berhasil ' + ok + ', gagal ' + gagal + '. Cek folder Download, jumlah file harus ' + ok + '.');
  }

  panel.querySelector('#ahu-jalan').onclick = () => {
    const items = parseAntrean(panel.querySelector('#ahu-antrean').value);
    if (!items.length) { log('Antrean kosong.'); return; }
    jalan(items);
  };
  panel.querySelector('#ahu-halaman').onclick = () => {
    const rows = barisTabel();
    if (!rows.length) { log('Tidak ada baris di halaman ini.'); return; }
    jalan(rows.map(r => ({ voucher: r.voucher, nama: r.pemberi, akta: '', tgl: '' })));
  };
  log('Panel siap. Buka Daftar Fidusia tab Sertifikat Terbit, tempel antrean, klik Download Antrean. Tes 1 dulu ya.');
})();
