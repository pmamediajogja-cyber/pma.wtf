// REVISI 2026-11-04 (v1.3.0, permintaan user: penamaan file baru):
// - Bukti Pemesanan: {Pemberi}_{Nomor akta}_{tanggal akta}_{Voucher}_BUKTI-PEMESANAN.pdf
// - Sertifikat: {Pemberi}_{Nomor akta}_{tanggal akta}_{Voucher}_SERTIFIKAT FIDUSIA.pdf
// - Nomor akta = cells[13], tanggal akta = cells[14] dari baris tabel AHU.
//   Label akhir sertifikat sengaja ditulis literal dengan spasi ('SERTIFIKAT
//   FIDUSIA'), BUKAN lewat cleanFilename, karena cleanFilename mengubah spasi
//   jadi underscore. Panel ID sengaja tetap 'ahu-paket-panel-v12' supaya kalau
//   v1.2.0 masih aktif, tidak muncul panel ganda.
// // ==UserScript==
// @name         AHU Fidusia - 1 Paket Download Bukti & Sertifikat
// @namespace    pma.ahu.fidusia
// @version      1.3.0
// @updateURL    https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/ahu-download.user.js
// @downloadURL  https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/ahu-download.user.js
// @description  Satu panel untuk download Bukti Pemesanan dan Sertifikat Fidusia dari halaman Daftar Transaksi AHU yang sedang terbuka. Panel kiri bawah, lebar 250px seperti panel autofill pendaftaran. Endpoint bukti TERVERIFIKASI dari console AHU 2026-11-01: app/form_cetak.php?id=BILLID&bukti=cetak (fungsi cetak_bukti_bayar), jadi bukti bisa di-fetch dan dinamai sesuai data baris; fallback klik tombol asli kalau fetch gagal.
// @match        https://fidusia.ahu.go.id/*
// @run-at       document-idle
// @grant        GM_xmlhttpRequest
// @connect      fidusia.ahu.go.id
// ==/UserScript==

(() => {
  'use strict';

  // Panel ID baru, beda dari kedua script lama. Nonaktifkan script
  // sertifikat v2.0.0 dan script bukti v1 di Tampermonkey kalau panel
  // ganda muncul — pakai script paket ini saja.
  if (document.getElementById('ahu-paket-panel-v12')) return;

  const CFG = {
    delayBuktiMs: 2000,      // antar klik tombol Bukti (beri waktu download situs jalan)
    delaySertifikatMs: 1400, // antar fetch Sertifikat (sama seperti script sertifikat)
    requestTimeoutMs: 60000,
    sertifikatUrlPath: '/app/form_cetak_sertifikat_pdf.php',
    // Endpoint bukti TERVERIFIKASI dari console AHU (2026-11-01):
    //   function cetak_bukti_bayar(id){
    //     window.open('app/form_cetak.php?id='+id+'&bukti=cetak');
    //     return false;
    //   }
    // Jadi argumennya BILL ID, dan URL-nya form_cetak.php dengan DUA
    // parameter: id + bukti=cetak. Inilah kenapa kandidat tebakan lama
    // (cetak_bukti_bayar.php dkk.) selalu gagal — nama file-nya salah.
    buktiEndpoint: '/app/form_cetak.php',
  };

  let buktiItems = [];
  let sertifikatItems = [];
  let isDownloading = false;
  let stopRequested = false;
  const doneBukti = new Set();
  const doneSertifikat = new Set();

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  function cleanFilename(value) {
    return String(value || '')
      .normalize('NFKD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[\\/:*?"<>|]/g, '')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 120) || 'TIDAK_ADA_DATA';
  }

  function setStatus(text) {
    const el = document.getElementById('ahu-paket-status');
    if (el) el.textContent = text;
  }

  function setProgress(done, total) {
    const el = document.getElementById('ahu-paket-progress');
    if (el) el.style.width = (total ? Math.round(done / total * 100) : 0) + '%';
    const count = document.getElementById('ahu-paket-count');
    if (count) count.textContent = `${done}/${total}`;
  }

  function setDetail() {
    const el = document.getElementById('ahu-paket-detail');
    if (!el) return;
    const bTodo = buktiItems.filter(x => !doneBukti.has(x.id)).length;
    const sTodo = sertifikatItems.filter(x => !doneSertifikat.has(x.id)).length;
    el.textContent =
      `Bukti: ${buktiItems.length} ditemukan · ${bTodo} belum diunduh | ` +
      `Sertifikat: ${sertifikatItems.length} ditemukan · ${sTodo} belum diunduh`;
    document.getElementById('ahu-paket-dl-bukti').disabled = !bTodo;
    document.getElementById('ahu-paket-dl-sertifikat').disabled = !sTodo;
    document.getElementById('ahu-paket-dl-semua').disabled = !(bTodo || sTodo);
  }

  function firstQuotedArg(onclick) {
    const m = (onclick || '').match(/\(\s*['"]([^'"]+)['"]/);
    return m ? m[1] : '';
  }

  function scanCurrentPage() {
    const table = document.querySelector('#product-table');
    if (!table) {
      setStatus('Tabel transaksi #product-table tidak ditemukan. Pastikan sedang di halaman Daftar Transaksi.');
      return;
    }

    const rows = [...table.querySelectorAll('tbody tr')];
    const bukti = [];
    const sertifikat = [];

    for (const row of rows) {
      // Struktur tabel AHU (sama di script sertifikat + contoh halaman bukti):
      // cells[2] = Nomor Voucher, cells[3] = BILL ID, cells[4] = No Sertifikat,
      // cells[5] = Pemberi Fidusia, cells[13] = No Akta, cells[14] = Tanggal Akta.
      const voucher = (row.cells[2]?.innerText || '').trim();
      const grantor = (row.cells[5]?.innerText || '').trim();
      const noAkta = (row.cells[13]?.innerText || '').trim();
      const tglAkta = (row.cells[14]?.innerText || '').trim();

      // --- Bukti Pemesanan: tombolnya cetak_bukti_bayar('BILL ID') ---
      // Argumennya BILL ID (cells[3]), BUKAN nomor voucher. Klik tombol
      // ini di situs langsung memicu download, jadi script paket ini
      // TIDAK fetch PDF lewat URL tebakan — dia mengklik tombol aslinya.
      const buktiEl = row.querySelector('a[onclick*="cetak_bukti_bayar"]');
      if (buktiEl) {
        const billId = firstQuotedArg(buktiEl.getAttribute('onclick'));
        if (billId) {
          // Penamaan v1.3.0: Pemberi_NomorAkta_TanggalAkta_Voucher_BUKTI-PEMESANAN.
          // Dipakai kalau fetch bukti berhasil; kalau fallback klik, nama
          // file tetap ikut bawaan AHU (browser tidak bisa rename download
          // dari klik tombol situs).
          bukti.push({
            id: billId, voucher: voucher || '-', grantor: grantor || '-',
            noAkta: noAkta || '-', tglAkta: tglAkta || '-',
            filename: `${cleanFilename(grantor || billId)}_${cleanFilename(noAkta || '-')}_${cleanFilename(tglAkta || '-')}_${cleanFilename(voucher || billId)}_BUKTI-PEMESANAN.pdf`,
            el: buktiEl,
          });
        }
      }

      // --- Sertifikat: tombolnya cetak_sertifikat('id') ---
      // Sengaja HANYA cetak_sertifikat, bukan cetak_sertifikat_penghapusan
      // (Surat Penghapusan itu dokumen lain, jangan ikut terunduh).
      const sertEl = [...row.querySelectorAll('a[onclick]')].find(a => {
        const fn = (a.getAttribute('onclick') || '').match(/^\s*([A-Za-z_$][\w$]*)/);
        return fn && fn[1] === 'cetak_sertifikat';
      });
      if (sertEl) {
        const id = firstQuotedArg(sertEl.getAttribute('onclick'));
        const certificateNo = (row.cells[4]?.innerText || '').trim();
        if (id && voucher && voucher !== '-' && grantor && grantor !== '-') {
          sertifikat.push({
            id, voucher, grantor, certificateNo, noAkta: noAkta || '-', tglAkta: tglAkta || '-',
            // Penamaan v1.3.0: Pemberi_NomorAkta_TanggalAkta_Voucher_SERTIFIKAT FIDUSIA.
            // Label akhir ditulis literal dengan spasi, bukan lewat cleanFilename.
            filename: `${cleanFilename(grantor)}_${cleanFilename(noAkta || '-')}_${cleanFilename(tglAkta || '-')}_${cleanFilename(voucher)}_SERTIFIKAT FIDUSIA.pdf`,
          });
        }
      }
    }

    buktiItems = [...new Map(bukti.map(x => [x.id, x])).values()];
    sertifikatItems = [...new Map(sertifikat.map(x => [x.id, x])).values()];

    setProgress(0, buktiItems.length + sertifikatItems.length);
    setDetail();
    if (buktiItems.length || sertifikatItems.length) {
      setStatus(`Scan berhasil: ${buktiItems.length} bukti pemesanan dan ${sertifikatItems.length} sertifikat ditemukan pada halaman ini.`);
    } else {
      setStatus('Scan selesai: tidak ditemukan tombol Bukti Pemesanan maupun Sertifikat pada halaman ini.');
    }
  }

  // ---------- Download Sertifikat (fetch, seperti script lama) ----------
  function downloadBlob(blob, filename) {
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objectUrl;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 120000);
  }

  function gmFetchPdf(url) {
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: 'GET',
        url,
        responseType: 'blob',
        timeout: CFG.requestTimeoutMs,
        onload: response => {
          if (response.status < 200 || response.status >= 300) {
            reject(new Error(`HTTP ${response.status}`));
            return;
          }
          const blob = response.response instanceof Blob
            ? response.response
            : new Blob([response.response], { type: '' });
          blob.slice(0, 5).arrayBuffer().then(buf => {
            const header = String.fromCharCode(...new Uint8Array(buf));
            if (header !== '%PDF-') {
              reject(new Error('Respons bukan PDF. Periksa sesi login atau hak akses AHU.'));
              return;
            }
            resolve(blob);
          }).catch(reject);
        },
        ontimeout: () => reject(new Error('Request timeout')),
        onerror: () => reject(new Error('Gagal menghubungi server AHU')),
      });
    });
  }

  // ---------- Download Bukti: fetch dulu (nama sesuai data), fallback klik ----------
  // Alasan dua jalur: klik tombol cetak_bukti_bayar di situs langsung
  // memicu download, tapi nama file dari klik itu ikut bawaan AHU dan
  // tidak bisa dinamai ulang dari userscript. Supaya penamaan bukti
  // juga disesuaikan datanya (Pemberi_NomorAkta_TanggalAkta_Voucher_BUKTI-PEMESANAN.pdf),
  // script mencoba fetch dulu ke kandidat endpoint cetak_bukti_bayar
  // dengan BILL ID; hanya respons %PDF- yang diterima. Kalau semua
  // kandidat gagal (mis. endpointnya POST, bukan GET), script fallback
  // ke klik tombol asli — file tetap terunduh, hanya namanya ikut
  // bawaan AHU, dan status akan menandai item itu "via klik".
  async function fetchBukti(item) {
    // URL persis seperti yang dibuka fungsi situsnya, hanya saja diambil
    // lewat GM fetch supaya blob-nya bisa disimpan dengan nama custom
    // (Pemberi_NomorAkta_TanggalAkta_Voucher_BUKTI-PEMESANAN.pdf), bukan nama bawaan AHU.
    const url = new URL(CFG.buktiEndpoint, location.origin);
    url.searchParams.set('id', item.id);
    url.searchParams.set('bukti', 'cetak');
    try {
      return await gmFetchPdf(url.href);
    } catch (e) {
      console.warn('[AHU Paket] Fetch bukti gagal, fallback klik:', url.href, e.message);
      return null;
    }
  }

  async function downloadBuktiAll() {
    const queue = buktiItems.filter(x => !doneBukti.has(x.id));
    let success = 0;
    let viaFetch = 0;
    let viaClick = 0;
    const errors = [];
    for (let i = 0; i < queue.length; i++) {
      if (stopRequested) break;
      const item = queue[i];
      const label = `Akta ${item.noAkta} · ${item.grantor} · ${item.voucher}`;
      setStatus(`Bukti ${i + 1}/${queue.length}: ${label}`);
      try {
        const blob = await fetchBukti(item);
        if (blob) {
          downloadBlob(blob, item.filename);
          viaFetch++;
          setStatus(`Bukti ${i + 1}/${queue.length}: ${label} (via fetch, nama sesuai data)`);
        } else {
          // el.click() menjalankan onclick inline halaman (cetak_bukti_bayar)
          // meskipun userscript berjalan di isolated world Tampermonkey.
          item.el.click();
          viaClick++;
          setStatus(`Bukti ${i + 1}/${queue.length}: ${label} (via klik, nama ikut bawaan AHU)`);
        }
        doneBukti.add(item.id);
        success++;
      } catch (err) {
        errors.push(`${item.id}: ${err.message}`);
      }
      setProgress(i + 1, queue.length);
      if (i < queue.length - 1 && !stopRequested) await sleep(CFG.delayBuktiMs);
    }
    return { success, failed: errors.length, errors, total: queue.length, viaFetch, viaClick };
  }

  async function downloadSertifikatAll() {
    const queue = sertifikatItems.filter(x => !doneSertifikat.has(x.id));
    let success = 0;
    const errors = [];
    for (let i = 0; i < queue.length; i++) {
      if (stopRequested) break;
      const item = queue[i];
      setStatus(`Sertifikat ${i + 1}/${queue.length}: ${item.grantor} · ${item.voucher}`);
      try {
        const url = new URL(CFG.sertifikatUrlPath, location.origin);
        url.searchParams.set('id', item.id);
        const blob = await gmFetchPdf(url.href);
        downloadBlob(blob, item.filename);
        doneSertifikat.add(item.id);
        success++;
      } catch (err) {
        errors.push(`${item.filename}: ${err.message}`);
      }
      setProgress(i + 1, queue.length);
      if (i < queue.length - 1 && !stopRequested) await sleep(CFG.delaySertifikatMs);
    }
    return { success, failed: errors.length, errors, total: queue.length };
  }

  async function runDownload(kind) {
    if (isDownloading) return;
    if (!buktiItems.length && !sertifikatItems.length) {
      setStatus('Scan terlebih dahulu sebelum download.');
      return;
    }
    isDownloading = true;
    stopRequested = false;
    const scanBtn = document.getElementById('ahu-paket-scan-now');
    const stopBtn = document.getElementById('ahu-paket-stop-now');
    for (const id of ['ahu-paket-dl-bukti', 'ahu-paket-dl-sertifikat', 'ahu-paket-dl-semua']) {
      document.getElementById(id).disabled = true;
    }
    scanBtn.disabled = true;
    stopBtn.disabled = false;

    let summary = [];
    let allErrors = [];
    try {
      if (kind === 'bukti' || kind === 'semua') {
        const r = await downloadBuktiAll();
        summary.push(`Bukti: ${r.success}/${r.total} (fetch ${r.viaFetch}, klik ${r.viaClick})`);
        allErrors = allErrors.concat(r.errors);
      }
      if (!stopRequested && (kind === 'sertifikat' || kind === 'semua')) {
        const r = await downloadSertifikatAll();
        summary.push(`Sertifikat: ${r.success}/${r.total} berhasil`);
        allErrors = allErrors.concat(r.errors);
      }
      const ending = stopRequested ? 'Dihentikan.' : 'Selesai.';
      setStatus(`${ending} ${summary.join(' · ')}`);
      if (allErrors.length) {
        console.warn('[AHU Paket] Gagal:', allErrors);
        alert(`${ending}\n${summary.join('\n')}\nGagal: ${allErrors.length}\nDetail di Console (F12).`);
      } else {
        alert(`${ending}\n${summary.join('\n')}`);
      }
    } finally {
      isDownloading = false;
      scanBtn.disabled = false;
      stopBtn.disabled = true;
      setDetail();
    }
  }

  function buildPanel() {
    const panel = document.createElement('section');
    panel.id = 'ahu-paket-panel-v12';
    // Posisi & ukuran disamakan panel autofill pendaftaran:
    // kiri bawah, lebar 250px (max lebar viewport - 24px).
    panel.style.cssText = [
      'position:fixed','left:12px','bottom:12px','z-index:2147483647',
      'width:min(250px,calc(100vw - 24px))','box-sizing:border-box','padding:10px',
      'background:#17212b','color:#fff','border:1px solid #52606d',
      'border-radius:10px','box-shadow:0 6px 22px #0008',
      'font:12px/1.38 Arial,sans-serif'
    ].join(';');
    panel.innerHTML = `
      <div style="font-size:14px;font-weight:700;margin-bottom:9px">AHU Fidusia · 1 Paket Download</div>
      <div id="ahu-paket-status" style="min-height:38px;margin-bottom:8px">Siap. Klik Scan untuk menghitung bukti & sertifikat pada halaman ini.</div>
      <div style="height:7px;background:#45515d;border-radius:8px;overflow:hidden;margin:8px 0">
        <div id="ahu-paket-progress" style="height:100%;width:0;background:#35b56a"></div>
      </div>
      <div id="ahu-paket-count" style="font-size:11px;color:#d4dce4;margin-bottom:8px">0/0</div>
      <div style="display:flex;gap:7px;margin-bottom:7px">
        <button id="ahu-paket-scan-now" style="flex:1;padding:9px 6px;border:0;border-radius:6px;background:#2878c7;color:white;font-weight:700;cursor:pointer">Scan Halaman</button>
        <button id="ahu-paket-stop-now" disabled style="padding:9px 8px;border:0;border-radius:6px;background:#b74747;color:white;cursor:pointer">Stop</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px">
        <button id="ahu-paket-dl-bukti" disabled style="width:100%;padding:8px 6px;border:0;border-radius:6px;background:#269b59;color:white;font-weight:700;cursor:pointer">Download Bukti</button>
        <button id="ahu-paket-dl-sertifikat" disabled style="width:100%;padding:8px 6px;border:0;border-radius:6px;background:#7a5cc7;color:white;font-weight:700;cursor:pointer">Download Sertifikat</button>
        <button id="ahu-paket-dl-semua" disabled style="width:100%;padding:8px 6px;border:0;border-radius:6px;background:#c77a28;color:white;font-weight:700;cursor:pointer">Download Semua</button>
      </div>
      <div id="ahu-paket-detail" style="font-size:11px;color:#c8d0d8;margin-top:8px">Belum discan.</div>
      <div style="font-size:10px;color:#aeb9c4;margin-top:7px">Hanya halaman yang sedang tampil. Klik Selanjutnya AHU sendiri, lalu Scan lagi. Bukti di-fetch dari form_cetak.php?id=BILLID&bukti=cetak (terverifikasi) supaya namanya Pemberi_NomorAkta_TanggalAkta_Voucher_BUKTI-PEMESANAN.pdf; kalau fetch gagal, fallback klik tombol asli (nama file ikut bawaan AHU). Sertifikat dinamai Pemberi_NomorAkta_TanggalAkta_Voucher_SERTIFIKAT FIDUSIA.pdf. Script ini tidak menekan Simpan/submit/pembayaran. Kalau browser memblokir download beruntun, izinkan "multiple downloads" untuk situs ini saat muncul peringatannya.</div>`;
    document.body.appendChild(panel);

    panel.querySelector('#ahu-paket-scan-now').addEventListener('click', scanCurrentPage);
    panel.querySelector('#ahu-paket-dl-bukti').addEventListener('click', () => runDownload('bukti'));
    panel.querySelector('#ahu-paket-dl-sertifikat').addEventListener('click', () => runDownload('sertifikat'));
    panel.querySelector('#ahu-paket-dl-semua').addEventListener('click', () => runDownload('semua'));
    panel.querySelector('#ahu-paket-stop-now').addEventListener('click', () => {
      stopRequested = true;
      setStatus('Stop diminta. Menunggu proses yang sedang berjalan selesai…');
    });
  }

  function init() {
    if (!document.body) {
      setTimeout(init, 500);
      return;
    }
    buildPanel();
  }

  init();
})();
