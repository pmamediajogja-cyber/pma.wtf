// ==UserScript==
// @name         AHU Download Sertifikat (layanan baru)
// @namespace    pma.wtf
// @version      2.0.0-beta7
// @description  Download sertifikat fidusia antrean dari Daftar Fidusia layanan.ahu.go.id/fidusia — cari per nomor sertifikat (pencarian tab Sertifikat Terbit hanya nomor sertifikat), buka Sertifikat Pendaftaran, simpan PDF nama pola {Pemberi}_{akta}_{tgl}_{Voucher}_SERTIFIKAT FIDUSIA.pdf. Tidak submit/bayar.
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
  panel.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:99999;width:350px;background:#fff;border-radius:14px;overflow:hidden;font:13px system-ui;box-shadow:0 10px 32px rgba(4,16,67,.35);border:1px solid #d7deef';
  panel.innerHTML =
    '<div style="background:linear-gradient(135deg,#041043,#123a8f);color:#fff;padding:12px 14px">' +
    '<div style="font-size:15px;font-weight:700">AHU Download Sertifikat</div>' +
    '<div style="font-size:11px;opacity:.85;margin-top:2px">v2.0.0-beta7 · Daftar Fidusia · Sertifikat Terbit</div></div>' +
    '<div style="padding:12px 14px">' +
    '<button id="ahu-halaman" style="width:100%;padding:12px;background:#041043;color:#fff;border:0;border-radius:9px;cursor:pointer;font-size:14px;font-weight:700">⬇ Download 10 di Layar</button>' +
    '<div style="display:flex;gap:8px;margin-top:8px">' +
    '<button id="ahu-next" style="flex:1;padding:10px;background:#e8ecf7;color:#041043;border:0;border-radius:9px;cursor:pointer;font-weight:700">Halaman Berikutnya →</button>' +
    '<button id="ahu-stop" style="padding:10px 16px;background:#c62828;color:#fff;border:0;border-radius:9px;cursor:pointer;font-weight:700">Stop</button></div>' +
    '<details style="margin-top:10px"><summary style="cursor:pointer;color:#123a8f;font-weight:600">Antrean nomor sertifikat</summary>' +
    '<div style="margin:6px 0;color:#555;font-size:12px">1 baris 1 sertifikat: <code>no-sertifikat|nama|akta|tgl</code><br>Nomor sertifikat saja juga bisa.</div>' +
    '<textarea id="ahu-antrean" rows="5" style="width:100%;box-sizing:border-box;border:1px solid #c9d2e8;border-radius:8px;padding:8px" placeholder="W18.00...|NAMA PEMBERI|192|17-12-2026"></textarea>' +
    '<button id="ahu-jalan" style="width:100%;margin-top:6px;padding:10px;background:#123a8f;color:#fff;border:0;border-radius:9px;cursor:pointer;font-weight:700">Download Antrean</button></details>' +
    '<div id="ahu-selesai" style="display:none;margin-top:10px;padding:10px;border-radius:9px;font-weight:700;text-align:center"></div>' +
    '<div style="margin-top:10px;background:#e3e8f5;border-radius:99px;height:14px;overflow:hidden"><div id="ahu-bar" style="height:100%;width:0%;background:linear-gradient(90deg,#123a8f,#2e7d32);transition:width .4s"></div></div>' +
    '<div id="ahu-persen" style="text-align:center;font-size:12px;color:#444;margin-top:4px">0%</div>' +
    '<div id="ahu-log" style="margin-top:10px;max-height:170px;overflow:auto;white-space:pre-wrap;font-size:12px;background:#f4f6fc;border-radius:8px;padding:8px;color:#222"></div>' +
    '</div>';
  document.body.appendChild(panel);
  const logEl = panel.querySelector('#ahu-log');
  function log(s) { logEl.textContent += s + '\n'; logEl.scrollTop = logEl.scrollHeight; }
  function progres(selesai, total) {
    const pct = total ? Math.round(selesai / total * 100) : 0;
    panel.querySelector('#ahu-bar').style.width = pct + '%';
    panel.querySelector('#ahu-persen').textContent = selesai + '/' + total + ' file · ' + pct + '%';
  }
  function notifikasiSelesai(ok, gagal) {
    const el = panel.querySelector('#ahu-selesai');
    el.style.display = 'block';
    if (gagal === 0) { el.style.background = '#e2f2e4'; el.style.color = '#1b5e20'; el.textContent = '✅ SELESAI — ' + ok + ' sertifikat terdownload'; }
    else { el.style.background = '#fde8e8'; el.style.color = '#8e1414'; el.textContent = '⚠ SELESAI — berhasil ' + ok + ', gagal ' + gagal + ', cek log di bawah'; }
    try { const ctx = new (W.AudioContext || W.webkitAudioContext)(); const o = ctx.createOscillator(); o.frequency.value = gagal ? 440 : 880; o.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.25); } catch (e) {}
  }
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
  function tglKeDDMMYYYY(s) {
    const bulan = {januari:'01',februari:'02',maret:'03',april:'04',mei:'05',juni:'06',juli:'07',agustus:'08',september:'09',oktober:'10',november:'11',desember:'12'};
    const m = (s || '').toString().trim().match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
    if (m && bulan[m[2].toLowerCase()]) return m[1].padStart(2, '0') + '-' + bulan[m[2].toLowerCase()] + '-' + m[3];
    return (s || '').toString().trim();
  }
  function namaFile(item, row) {
    const bersih = s => (s || '').toString().trim().replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, ' ');
    const nama = bersih(item.nama || row.pemberi).replace(/^(TUAN|NYONYA|NONA)\s+/i, '');
    const akta = bersih(item.akta);
    const tgl = bersih(tglKeDDMMYYYY(item.tgl || row.tglAkta));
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
    const kataCari = item.sertifikat;
    if (!item.direct) {
      const inp = inputCari();
      if (!inp) { log('✗ Kolom pencarian tidak ketemu. Buka menu Daftar Fidusia tab Sertifikat Terbit dulu.'); return false; }
      setNilaiReact(inp, kataCari);
      // Sebagian pencarian React baru jalan setelah Enter; kirim juga sebagai pengaman.
      ['keydown','keypress','keyup'].forEach(t => inp.dispatchEvent(new KeyboardEvent(t, {key:'Enter', code:'Enter', keyCode:13, which:13, bubbles:true})));
      await sleep(rand(1200, 2200));
    }
    const normNama = x => (x||'').toUpperCase().replace(/^(TUAN|NYONYA|NONA)\s+/,'').replace(/\s+/g,' ').trim();
    const normSert = x => (x||'').toUpperCase().replace(/\s+/g,'');
    const cocok = () => barisTabel().filter(r => normSert(r.sertifikat) === normSert(item.sertifikat));
    const rows = await tunggu(() => { const c = cocok(); return c.length ? c : null; }, 15000);
    if (!rows) { log('✗ Tidak ketemu: ' + kataCari); return false; }
    if (rows.length > 1) { log('⛔ Nomor sertifikat ketemu ' + rows.length + ' baris, berhenti biar tidak salah file.'); return false; }
    const row = rows[0];
    if (item.nama && normNama(row.pemberi) !== normNama(item.nama) && !normNama(row.pemberi).includes(normNama(item.nama))) {
      log('⛔ Sertifikat ketemu tapi nama beda: antrean "' + item.nama + '" vs tabel "' + row.pemberi + '". Berhenti, cek antrean dulu.'); return false;
    }
    if (row.status && !/berhasil/i.test(row.status)) { log('⛔ Status bukan berhasil (' + row.status + '): ' + row.pemberi + '. Dilewati.'); return false; }
    log('→ ' + row.pemberi + ' | sertifikat ' + row.sertifikat + ' | voucher ' + row.voucher);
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
      if (p.length === 1) return { sertifikat: p[0].replace(/\s/g, ''), nama: '', akta: '', tgl: '' };
      return { sertifikat: (p[0] || '').replace(/\s/g, ''), nama: p[1] || '', akta: p[2] || '', tgl: p[3] || '' };
    });
  }

  async function jalan(items) {
    if (sedangJalan) { log('⚠ Masih jalan, tunggu selesai atau klik Stop dulu.'); return; }
    sedangJalan = true;
    berhenti = false;
    let ok = 0, gagal = 0;
    panel.querySelector('#ahu-selesai').style.display = 'none';
    progres(0, items.length);
    log('Mulai ' + items.length + ' sertifikat…');
    for (let i = 0; i < items.length; i++) {
      if (berhenti) { log('Berhenti di ' + i + '/' + items.length); break; }
      log('[' + (i + 1) + '/' + items.length + ']');
      try { (await downloadSatu(items[i])) ? ok++ : gagal++; }
      catch (e) { gagal++; log('✗ Error: ' + e.message); await tutupDialog(); }
      progres(ok + gagal, items.length);
      if (i < items.length - 1) await sleep(rand(2000, 4000));
    }
    const inp = inputCari(); if (inp) setNilaiReact(inp, '');
    sedangJalan = false;
    log('Selesai. Berhasil ' + ok + ', gagal ' + gagal + '. Cek folder Download, jumlah file harus ' + ok + '.');
    notifikasiSelesai(ok, gagal);
  }

  panel.querySelector('#ahu-jalan').onclick = () => {
    const items = parseAntrean(panel.querySelector('#ahu-antrean').value);
    if (!items.length) { log('Antrean kosong.'); return; }
    jalan(items);
  };
  panel.querySelector('#ahu-halaman').onclick = () => {
    const rows = barisTabel();
    if (!rows.length) { log('Tidak ada baris di halaman ini.'); return; }
    jalan(rows.map(r => ({ sertifikat: r.sertifikat.replace(/\s/g,''), nama: r.pemberi, akta: '', tgl: '', direct: true })));
  };
  panel.querySelector('#ahu-next').onclick = async () => {
    if (sedangJalan) { log('⚠ Download masih jalan, tunggu selesai dulu baru next.'); return; }
    const btn = document.querySelector('button[aria-label="Go to next page"]');
    if (!btn || btn.disabled) { log('⛔ Sudah halaman terakhir / tombol next tidak ada.'); return; }
    const sebelum = barisTabel().map(r => r.sertifikat).join(',');
    btn.click();
    log('→ Pindah halaman berikutnya…');
    const berubah = await tunggu(() => {
      const kini = barisTabel().map(r => r.sertifikat).join(',');
      return kini && kini !== sebelum ? kini : null;
    }, 20000);
    if (berubah) log('✓ Halaman baru tampil, ' + barisTabel().length + ' baris. Klik Download 10 di Layar lagi.');
    else log('⚠ Halaman belum berubah dalam 20 detik, cek tabelnya ya.');
  };
  log('Panel siap. Buka Daftar Fidusia tab Sertifikat Terbit, tempel antrean, klik Download Antrean. Tes 1 dulu ya.');
})();
