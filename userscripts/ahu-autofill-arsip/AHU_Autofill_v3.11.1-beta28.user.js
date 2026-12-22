// ==UserScript==
// @name         AHU Fidusia Autofill v3.11.1-beta28 (layanan.ahu.go.id, Step 1-4 + modal objek & nilai penjaminan)
// @namespace    local.ahu-fidusia-autofill
// @version      3.11.1-beta28
// @description  BETA: isi Langkah 1 Pemberi dari Excel Template; bila bersih + Dukcapil VALID auto-Selanjutnya ke Langkah 2, isi modal penerima FIF (nama PT FEDERAL INTERNATIONAL FINANCE dipilih script sendiri, opsi cocok persis; tidak ketemu = berhenti minta klik manual), Auto-Simpan modal bila lengkap+valid. Setelah user Simpan, auto ke Langkah 3: isi nomor/tanggal akta + jangka waktu, klik Tambah Data, isi modal Perjanjian Pokok, BERHENTI sebelum Simpan. Setelah user Simpan perjanjian, auto ke Langkah 4: isi modal Jenis Objek Jaminan (berserial nomor, kendaraan roda dua), BERHENTI sebelum Simpan. Setelah user Simpan objek, klik +Tambah Nilai Penjaminan, isi modalnya (KURS IDR, Nilai Nominal dari jaminan_fidusia[]), BERHENTI sebelum Simpan. Setelah user Simpan nilai, baca Total Nilai Penjaminan + Harga Voucher dan verifikasi PNBP (di bawah Rp25jt Rp50rb, Rp25jt ke atas Rp75rb). PNBP cocok + tanpa error form + Auto ON: script mencentang S&K sendiri (izin Imam 22-12-2026), jeda hitung mundur 1-2,5 detik (Auto OFF = batal), lalu klik Selanjutnya ke Langkah 5 Konfirmasi Data dan BERHENTI (tidak klik Preview/Selanjutnya/submit/bayar). Auto-Simpan modal (toggle panel, default ON) hanya mengklik Simpan modal bila lengkap+valid. Popup Sukses (berhasil ditambahkan/disimpan) modal Langkah 2-4 di-OK otomatis; popup peringatan/error tidak disentuh.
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
 * Di Langkah 2: tabel kosong -> klik "+ Tambah", isi modal penerima
 * korporasi FIF (Korporasi Indonesia, Lembaga Keuangan Bukan Bank,
 * badan hukum PT, nama FIF; NPWP/No.SK/alamat auto dari sistem),
 * email/HP penerima dari panel, Nama Kantor Cabang Yogyakarta, lalu
 * BERHENTI sebelum tombol Simpan (user periksa + klik sendiri).
 * Setelah user Simpan dan tabel berisi FIF, auto-klik Selanjutnya ke
 * Langkah 3 (checkbox Auto).
 * Tabel berisi penerima bukan FIF -> tidak klik Tambah, berhenti.
 * Langkah 3 (beta6, HTML live 21-12-2026): isi nomor akta + tanggal
 * akta (flatpickr) dari record, verifikasi Nama Notaris/Kedudukan +
 * Provinsi/Kab-Kota auto (TIDAK diubah, nama notaris dilaporkan di
 * panel), switch notaris pengganti dibiarkan TIDAK, isi jangka waktu
 * mulai/selesai (flatpickr), tabel perjanjian pokok kosong -> klik
 * "Tambah Data", isi modal Tambah Informasi Perjanjian Pokok
 * (Perjanjian Pembiayaan Konsumen, nomor+tanggal perjanjian, KURS
 * Rupiah, nilai nominal dari pokok_dasar; Nominal Rupiah + Sebutan
 * Nominal auto dari sistem), lalu BERHENTI sebelum Simpan modal.
 * Setelah user Simpan dan tabel perjanjian berisi, auto-Selanjutnya
 * ke Langkah 4. Tanggal akta masa depan = berhenti sebelum mengisi
 * apa pun di Langkah 3.
 * Langkah 4 (beta7, HTML live 21-12-2026): seksi Jenis Objek Jaminan
 * + Nilai Penjaminan, masing-masing tombol + Tambah, checkbox
 * "Saya setuju dengan syarat & ketentuan" dicentang script hanya
 * setelah PNBP terverifikasi cocok + tanpa error form (beta26).
 * Objek belum ada -> klik + Tambah Jenis Objek, isi modal Tambah
 * Jenis Objek Jaminan: kategori OBJEK BERSERIAL NOMOR, sub kategori
 * Kendaraan Roda Dua (roda empat hanya bila Template menyebutnya),
 * Merk/Tipe/No.Rangka/No.Mesin apa adanya (rangka/mesin TIDAK
 * diedit), Bukti Objek uraian "1 Unit ...", Mata Uang IDR,
 * Nilai KURS dibiarkan sistem (disabled), Jumlah Nilai = harga
 * barang/produk (~b, BUKAN nilai penjaminan, BUKAN pokok), Sebutan
 * Nominal auto. Lengkap + Simpan aktif -> BERHENTI sebelum Simpan.
 * Setelah user Simpan objek dan Nilai Penjaminan masih kosong ->
 * klik + Tambah Nilai Penjaminan, isi modalnya (beta8, HTML live
 * 21-12-2026): KURS IDR, Nilai KURS dibiarkan sistem (disabled),
 * Nilai Nominal = nilai penjaminan Template (jaminan_fidusia[],
 * fallback nilai_penjaminan; BUKAN pokok_dasar, BUKAN harga barang
 * ~b, dan BUKAN header penjaminan yang di script lama diisi pokok),
 * Nominal Rupiah + Sebutan Nominal auto diverifikasi sama dengan
 * nominal. Lengkap + Simpan aktif -> BERHENTI sebelum Simpan.
 * Setelah user Simpan nilai: baca Total Nilai Penjaminan + Harga
 * Voucher di halaman, verifikasi PNBP (<Rp25jt = Rp50rb, >=Rp25jt =
 * Rp75rb; tepat Rp25jt kategori tarif halaman yang jadi patokan,
 * dilaporkan apa adanya bila beda). Voucher cocok + tanpa error
 * form + Auto ON: script mencentang S&K sendiri (izin Imam
 * 22-12-2026 "disini kamu centang aja bro, dan nunggu dan klik
 * selanjutnya"), jeda hitung mundur 1-2,5 dtk (Auto OFF saat jeda
 * = batal klik Selanjutnya), lalu klik Selanjutnya Langkah 4 -> 5
 * dan BERHENTI di Langkah 5 Konfirmasi Data (tidak klik Preview/
 * Selanjutnya/submit/bayar; user periksa + klik Selanjutnya
 * manual). Auto OFF sejak awal = tidak centang, lapor saja.
 * Voucher tidak cocok / ada error form = berhenti, S&K TIDAK
 * dicentang. Langkah 5 dideteksi dari ciri halaman konfirmasi
 * (Akta Notaris Jaminan Fidusia + Informasi Perjanjian Pokok +
 * tombol Preview, atau stepper Konfirmasi Data aktif) — heading
 * akta itu juga ada di Langkah 3, jadi deteksi lama
 * (!step3Heading) salah mengira Langkah 5 belum sampai (tes live
 * akta 194, 22-12-2026).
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
 *   no_akta               -> information_jaminan.nomor_akta_notaris
 *   tgl_akta              -> information_jaminan.tgl_akta (flatpickr)
 *   tgl_jangka_waktu      -> information_jaminan.tgl_mulai_perjanjian
 *   tgl_jangka_waktu_akhir-> information_jaminan.tgl_akhir_perjanjian
 *   no_perjanjian         -> dialog_no_perjanjian (nomor kontrak)
 *   tgl_perjanjian        -> dialog_tgl_perjanjian (flatpickr)
 *   pokok_dasar           -> dialog_nominal (pokok pembiayaan; script
 *                            lama mengisi field penjaminan dari sini;
 *                            fallback jaminan_fidusia[]/penjaminan)
 *   (tetap)               -> dialog_nama_perjanjian =
 *                            "Perjanjian Pembiayaan Konsumen", KURS IDR
 *   category[0][input][13]-> object_jaminan.value_jenis_kategori.0 (Merk)
 *   category[0][input][14]-> .1 (Tipe)
 *   category[0][input][22]-> .2 (No. Rangka, apa adanya)
 *   category[0][input][23]-> .3 (No. Mesin, apa adanya)
 *   category[0][input][~a]|bukti_kepemilikan
 *                         -> .4 (Bukti Objek, "1 Unit ...")
 *   category[0][input][~b]-> object_jaminan.nilai_nominal
 *                            (harga barang/produk)
 *   jaminan_fidusia[]     -> object_jaminan.nilai_penjamin_nominal
 *                            (nilai penjaminan; fallback
 *                            nilai_penjaminan)
 * Tetap: jenis_pendaftaran=perseorangan, kewarganegaraan=WNI.
 * Sub penggunaan Produktif: nilai Template bila ada, default Usaha Mikro (beta21).
 * Beta22: Langkah 2 anti-berhenti. reactSelectValue dibatasi ke kontainer
 *   dropdown-nya sendiri (sebelumnya naik 5 parent bisa membaca singleValue
 *   dropdown lain, mis. Jenis Badan Hukum, sehingga Nama terbaca bukan FIF
 *   dan script berhenti "bukan-fif"). Deteksi user memilih FIF multi-sinyal:
 *   Nama mengandung FEDERAL ATAU NPWP+No.SK terisi otomatis ATAU alamat
 *   Menara FIF/Simatupang ATAU email/telepon/cabang sudah terisi. Setelah
 *   Auto-Simpan modal tertutup langsung handleStep2Ready (auto-Selanjutnya),
 *   tidak menunggu watcher. Isi/Alt+S saat menunggu = status, bukan diam.
 * Beta23: modal penerima diperlambat. Jeda manusiawi antar dropdown,
 *   tunggu nilai terpasang + field berikutnya aktif. Jenis Badan Hukum
 *   dipilih lewat klik opsi react-select (bukan ketik/set paksa), tunggu
 *   field Nama aktif. Popup "Perhatian! Pilih Jenis Badan Hukum" (state
 *   belum kesimpan krn terlalu cepat, tes live 22-12-2026) -> script klik
 *   OK lalu ulangi pilihan PT sekali perlahan (clear dulu bila tampil).
 * Beta24: popup "Sukses ... berhasil ditambahkan/disimpan" setelah Simpan
 *   modal Langkah 2-4 (penerima/perjanjian/objek/nilai, tes live Imam
 *   22-12-2026: "Objek Jaminan berhasil ditambahkan" menutupi modal Nilai
 *   Penjaminan) di-OK otomatis jeda 0,8-1,5 dtk, anti dobel, lalu alur
 *   lanjut. Popup Perhatian/Peringatan/error TIDAK di-OK otomatis
 *   (kecuali Pilih Jenis Badan Hukum beta23 yg di-retry).
 * Beta25: fungsi auto-download bukti Langkah 6 dihapus (Imam:
 *   bukti pemesanan dihandle terpisah di Daftar Pendaftaran).
 * Beta26: S&K dicentang script setelah PNBP cocok + tanpa error
 *   form, hitung mundur 1-2,5 dtk, klik Selanjutnya ke Langkah 5,
 *   berhenti (izin Imam 22-12-2026). Deteksi Langkah 5 dari ciri
 *   halaman konfirmasi + timeout 30 dtk cek berkala; status hijau
 *   "Sampai Langkah 5", tidak error merah, tidak klik Preview/
 *   Selanjutnya sendiri.
 * Beta28: perbaikan pencarian nama FIF (beta27 gagal live Imam
 *   22-12-2026: opsi persis belum muncul lalu modal tertutup).
 *   Penyebab: beta27 menekan Escape untuk menutup menu pencarian,
 *   Escape itu ikut menutup modal MUI; pencarian async juga kurang
 *   sabar (ketik per 4 karakter, ganti kata kunci buru-buru).
 *   Sekarang: klik field Nama, tunggu menu benar-benar terbuka,
 *   ketik "FEDERAL INTER" pelan per karakter (alur persis Imam:
 *   ketik federal inter, lalu klik PT FEDERAL INTERNATIONAL
 *   FINANCE), tunggu opsi + loading async selesai sampai 8 dtk,
 *   klik HANYA opsi persis. Fallback kata kunci "FEDERAL" lalu
 *   nama lengkap hanya bila FEDERAL INTER gagal. Menu tertutup
 *   sendiri = dibuka lagi, modal TIDAK ditutup, tidak ada
 *   Escape/Enter/klik luar. Tetap tidak ketemu = berhenti modal
 *   tetap terbuka minta klik manual, watcher lanjut sendiri.
 *   Log panel tiap percobaan: kata kunci + jumlah opsi muncul.
 * Beta27: nama penerima PT FEDERAL INTERNATIONAL FINANCE dipilih
 *   SCRIPT sendiri (Imam 22-12-2026 "pada saat menunggu input
 *   federal fif bisa kamu aja gak?", keputusan beta18 user klik
 *   sendiri dibatalkan). Script buka dropdown Nama, ketik
 *   "FEDERAL INTER", tunggu opsi, klik HANYA opsi yang teksnya
 *   persis "PT FEDERAL INTERNATIONAL FINANCE" (opsi mirip/anak
 *   perusahaan lain tidak diklik), lalu tunggu NPWP/No.SK/alamat
 *   terisi otomatis sebagai verifikasi. Opsi persis tidak ketemu
 *   setelah beberapa kali coba perlahan = berhenti, status jelas
 *   minta klik manual (fallback); begitu user memilih manual,
 *   watcher/Isi record melanjutkan email/telepon/cabang +
 *   Auto-Simpan + popup Sukses auto-OK + auto-Selanjutnya.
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
 * Beta4: auto-Selanjutnya bersyarat + klik "+ Tambah" di Langkah 2.
 * Beta5 (HTML modal live 21-12-2026): isi modal Tambah Penerima
 * Fidusia FIF sampai sebelum Simpan; email/HP penerima wajib dari
 * panel (tidak di-hardcode), kosong = berhenti + sorot kolom panel.
 *
 * Ada Dynatrace monitoring di halaman: script memberi jeda acak
 * manusiawi 300-1200ms antar field dan TIDAK mengakali/mematikannya.
 */
(() => {
  'use strict';
  if (document.getElementById('ahuV3Panel')) return;

  const state = { rows: [], headers: [], index: 0, fileName: '', batches: [], batchKey: '', busy: false, step2Handled: false, step2Busy: false, modalBusy: false, modalHandled: false, step2NextClicked: false, step2ReadyNotified: false, step2TambahClicked: false, step2NonFifNotified: false, step3Busy: false, step3Handled: false, step3NextClicked: false, step3ReadyNotified: false, perjanjianBusy: false, perjanjianHandled: false, step4Busy: false, step4Handled: false, objekBusy: false, objekHandled: false, nilaiClicked: false, nilaiBusy: false, nilaiHandled: false, step4ReadyBusy: false, step4ReadyKey: '', step4NextClicked: false, step5Notified: false, buktiBusy: false, buktiDone: new Set(), buktiWarned: '', popupSuksesBusy: false };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const jeda = () => sleep(300 + Math.random() * 900); // 300-1200ms acak
  const norm = v => String(v ?? '').trim().toUpperCase().replace(/\s+/g, ' ');

  // ---------- Panel ----------
  const panel = document.createElement('section');
  panel.id = 'ahuV3Panel';
  panel.innerHTML = `
    <div class="ahu-head">
      <div style="display:flex;align-items:center;gap:7px;min-width:0">
        <div style="width:23px;height:23px;flex:none;border-radius:7px;background:#064e3b;color:#6ee7b7;display:grid;place-items:center;font-size:12px">✓</div>
        <div style="min-width:0"><div class="ahu-title" style="font-size:12px;font-weight:700">AHU Fidusia Autofill</div><div class="ahu-muted" style="font-size:9px;margin-top:1px">v3.11.1-beta28 · layanan.ahu.go.id Step 1–5</div></div>
      </div>
      <button type="button" id="ahuMin" title="Minimalkan">−</button>
    </div>
    <div id="ahuBody">
      <button type="button" id="ahuCopyFederal" title="Klik untuk menyalin teks"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">FEDERAL INTER</span><span style="font-size:11px;font-weight:500;flex:none">Klik untuk salin</span></button>
      <div id="ahuSummary" class="ahu-note" aria-live="polite">Excel: belum dipilih</div>
      <label class="ahu-label">Batch (kolom REQ)
        <select id="ahuBatch"><option value="" selected>Semua record</option></select></label>
      <div style="display:flex;gap:6px">
        <input id="ahuJump" type="text" placeholder="Loncat di batch ini: No. Akta (80) / #record (#5)">
        <button type="button" id="ahuJumpBtn" title="Loncat (Alt+F)" style="flex:none;padding:7px 12px">Loncat</button>
      </div>
      <label class="ahu-label">Pilih file Excel Template (.xlsx)
        <input id="ahuFile" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label>
      <div id="ahuFileInfo">Belum ada file.</div>
      <label class="ahu-label">Email fallback pemberi (bila email_pemberi kosong)
        <input id="ahuEmailFb" type="text" placeholder="email aktif"></label>
      <input id="ahuHpFb" type="hidden" value="0217698899">
      <input id="ahuEmailPenerima" type="hidden" value="fidusia@fifgroup.astra.co.id">
      <input id="ahuHpPenerima" type="hidden" value="0217698899">
      <label class="ahu-check"><input type="checkbox" id="ahuAutoNext" checked>
        Auto Selanjutnya (hanya bila semua wajib terisi, tanpa error, Dukcapil VALID)</label>
      <label class="ahu-check"><input type="checkbox" id="ahuAutoSimpan" checked>
        Auto-Simpan modal (hanya bila modal lengkap + valid; matikan untuk klik Simpan sendiri)</label>
      <div class="ahu-main-actions">
        <button type="button" id="ahuFill" title="Isi record (Alt+S)" disabled>Isi record (Alt+S)</button>
      </div>
      <div class="ahu-nav-actions">
        <button type="button" id="ahuPrev" title="Record sebelumnya (Alt+A)" disabled>← Prev (Alt+A)</button>
        <button type="button" id="ahuNext" title="Record berikutnya (Alt+D)" disabled>Next → (Alt+D)</button>
      </div>
      <div id="ahuProgress">Record 0 / 0</div>
      <div id="ahuStatus" role="status">Menunggu file Excel. Langkah 1-4 + modal penerima/perjanjian/objek/nilai, Auto-Simpan modal bila lengkap+valid.</div>
    </div>
    <div id="ahuResize" title="Tarik untuk memperbesar / memperkecil panel">↘</div>`;
  document.body.appendChild(panel);
  const css = document.createElement('style');
  css.textContent = `
    #ahuV3Panel{color-scheme:dark;position:fixed;z-index:2147483647;left:16px;right:auto;bottom:16px;width:min(280px,calc(100vw - 32px));max-width:calc(100vw - 20px);background:#111827;color:#f9fafb;border:1px solid #374151;border-radius:18px;box-shadow:0 18px 48px rgba(0,0,0,.38);font-family:Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;font-size:13px}
    #ahuV3Panel *{box-sizing:border-box;min-width:0}
    #ahuV3Panel .ahu-head{display:flex;justify-content:space-between;align-items:center;gap:10px;background:linear-gradient(135deg,#0b1220,#1f2937);color:#f9fafb;padding:8px 10px;border-bottom:1px solid #273449;border-radius:18px 18px 0 0;cursor:grab;touch-action:none;user-select:none}
    #ahuV3Panel button{cursor:pointer;border:1px solid #374151;background:#1f2937;border-radius:10px;padding:5px 7px;color:#e5e7eb;font-size:12px;transition:filter .18s,transform .18s}
    #ahuV3Panel button:hover:not(:disabled){filter:brightness(1.15)}
    #ahuV3Panel button:active:not(:disabled){transform:scale(.985)}
    #ahuV3Panel .ahu-head button{background:#273449;color:#d1d5db;border:1px solid #3b475b;padding:3px 8px}
    #ahuV3Panel #ahuBody{padding:8px 8px 14px;display:grid;gap:7px}
    #ahuV3Panel .ahu-muted{color:#9ca3af}
    #ahuV3Panel #ahuCopyFederal{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;text-align:left;font-size:15px;font-weight:800;letter-spacing:.4px;padding:8px 10px;background:#172235;color:#d1d5db;border:1px solid #2d3b50;border-radius:10px}
    #ahuV3Panel .ahu-note{background:#0b1220;border:1px solid #273449;padding:7px 8px;border-radius:10px;overflow-wrap:anywhere;color:#f9fafb;font-size:12px}
    #ahuV3Panel #ahuSummary div{margin:2px 0;overflow-wrap:anywhere}
    #ahuV3Panel .ahu-label{display:block;font-weight:600;color:#d1d5db;font-size:12px}
    #ahuV3Panel .ahu-label input,#ahuV3Panel .ahu-label select,#ahuV3Panel #ahuJump{display:block;width:100%;margin-top:4px;padding:7px 9px;border:1px solid #374151;border-radius:9px;background:#0b1220;color:#f9fafb;font-size:12px}
    #ahuV3Panel #ahuJump{margin-top:0;flex:1}
    #ahuV3Panel input::placeholder{color:#6b7280}
    #ahuV3Panel input:focus,#ahuV3Panel select:focus{outline:2px solid #10b981;outline-offset:1px}
    #ahuV3Panel .ahu-check{display:flex;gap:7px;align-items:flex-start;font-weight:600;color:#d1d5db;font-size:12px;cursor:pointer}
    #ahuV3Panel .ahu-check input{accent-color:#10b981;width:15px;height:15px;flex:none;margin-top:1px}
    #ahuV3Panel .ahu-main-actions #ahuFill{width:100%;padding:12px 10px;font-size:15px;font-weight:800;color:#fff;background:#059669;border:1px solid #10b981;border-radius:10px;box-shadow:0 5px 14px rgba(5,150,105,.2)}
    #ahuV3Panel .ahu-nav-actions{display:flex;gap:8px}
    #ahuV3Panel .ahu-nav-actions button{flex:1;padding:9px 6px;font-size:13px;font-weight:700}
    #ahuV3Panel button:disabled{opacity:.45;cursor:not-allowed}
    #ahuV3Panel #ahuStatus{padding:7px 8px;background:#0b1220;border:1px solid #273449;border-radius:10px;overflow-wrap:anywhere;color:#d1d5db;white-space:pre-line;font-size:12px}
    #ahuV3Panel #ahuProgress,#ahuV3Panel #ahuFileInfo{color:#9ca3af;font-size:11px;overflow-wrap:anywhere}
    #ahuV3Panel summary{cursor:pointer;font-weight:600;color:#d1d5db;font-size:12px}
    #ahuV3Panel details p{color:#d1d5db;overflow-wrap:anywhere;font-size:12px}
    #ahuV3Panel #ahuResize{position:absolute;right:3px;bottom:3px;width:14px;height:14px;cursor:nwse-resize;z-index:3;font-size:11px;line-height:14px;color:#6b7280;text-align:center;user-select:none;touch-action:none}
    #ahuV3Panel code{background:#0b1220;color:#a7f3d0;padding:1px 3px;border-radius:4px;border:1px solid #273449}
    @media print{#ahuV3Panel,#ahuResize{display:none !important;visibility:hidden !important}}`;
  document.head.appendChild(css);
  const $ = s => panel.querySelector(s);
  const status = (msg, bad = false, good = false) => {
    $('#ahuStatus').textContent = msg;
    $('#ahuStatus').style.background = bad ? '#450a0a' : good ? '#052e16' : '#0b1220';
    $('#ahuStatus').style.color = bad ? '#fca5a5' : good ? '#86efac' : '#d1d5db';
  };
  // Fallback tersimpan lokal di browser user sendiri.
  for (const [id, key] of [['#ahuEmailFb', 'ahuV3EmailFb'], ['#ahuHpFb', 'ahuV3HpFb'], ['#ahuEmailPenerima', 'ahuV3EmailPenerima'], ['#ahuHpPenerima', 'ahuV3HpPenerima']]) {
    $(id).value = localStorage.getItem(key) || $(id).value || ''; // penerima FIF tertanam sbg default
    $(id).addEventListener('input', () => localStorage.setItem(key, $(id).value.trim()));
  }
  // Data penerima FIF tertanam (info FIF 22 Des 2026), selalu dipakai.
  $('#ahuEmailPenerima').value = 'fidusia@fifgroup.astra.co.id';
  $('#ahuHpPenerima').value = '0217698899';
  $('#ahuAutoNext').checked = localStorage.getItem('ahuV3AutoNext') !== '0';
  $('#ahuAutoNext').addEventListener('change', () =>
    localStorage.setItem('ahuV3AutoNext', $('#ahuAutoNext').checked ? '1' : '0'));
  $('#ahuAutoSimpan').checked = localStorage.getItem('ahuV3AutoSimpan') !== '0';
  $('#ahuAutoSimpan').addEventListener('change', () =>
    localStorage.setItem('ahuV3AutoSimpan', $('#ahuAutoSimpan').checked ? '1' : '0'));
  $('#ahuMin').addEventListener('click', () => {
    const b = $('#ahuBody');
    const hidden = b.style.display === 'none';
    b.style.display = hidden ? '' : 'none';
    $('#ahuMin').textContent = hidden ? '−' : '+';
  });
  // beta10 adopsi panel lama: salin FEDERAL INTER, drag header, skala grip.
  $('#ahuCopyFederal').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('FEDERAL INTER'); status('Teks FEDERAL INTER berhasil disalin.'); }
    catch (_) {
      const h = document.createElement('textarea');
      h.value = 'FEDERAL INTER'; h.style.position = 'fixed'; h.style.opacity = '0';
      document.body.appendChild(h); h.select();
      const ok = document.execCommand('copy'); h.remove();
      status(ok ? 'Teks FEDERAL INTER berhasil disalin.' : 'Salin teks FEDERAL INTER secara manual.', !ok);
    }
  });
  const PANEL_KEY = 'pma_ahu_v3_panel_rect';
  let panelScale = 1;
  const panelBaseW = Math.max(200, panel.getBoundingClientRect().width || 280);
  const clampScale = v => Math.max(0.6, Math.min(v, Math.min(1.8, Math.max(0.6, (window.innerWidth - 20) / panelBaseW))));
  const saveRect = () => { try { const r = panel.getBoundingClientRect(); localStorage.setItem(PANEL_KEY, JSON.stringify({ scale: panelScale, l: Math.round(r.left), t: Math.round(r.top) })); } catch (_) {} };
  try {
    const r = JSON.parse(localStorage.getItem(PANEL_KEY) || 'null');
    if (r) {
      if (Number.isFinite(r.scale)) { panelScale = clampScale(r.scale); panel.style.zoom = String(panelScale); }
      if (Number.isFinite(r.l) && Number.isFinite(r.t)) {
        panel.style.left = Math.max(0, Math.min(r.l, window.innerWidth - 100)) + 'px';
        panel.style.top = Math.max(0, Math.min(r.t, window.innerHeight - 60)) + 'px';
        panel.style.bottom = 'auto';
      }
    }
  } catch (_) {}
  const headEl = panel.querySelector('.ahu-head');
  headEl.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    e.preventDefault();
    const rect = panel.getBoundingClientRect();
    panel.style.left = rect.left + 'px'; panel.style.top = rect.top + 'px';
    panel.style.bottom = 'auto'; panel.style.right = 'auto';
    const sx = e.clientX, sy = e.clientY, sl = rect.left, st = rect.top;
    headEl.style.cursor = 'grabbing';
    const mv = ev => {
      panel.style.left = Math.max(0, Math.min(sl + ev.clientX - sx, window.innerWidth - 120)) + 'px';
      panel.style.top = Math.max(0, Math.min(st + ev.clientY - sy, window.innerHeight - 40)) + 'px';
    };
    const up = () => { headEl.removeEventListener('pointermove', mv); headEl.removeEventListener('pointerup', up); headEl.removeEventListener('pointercancel', up); headEl.style.cursor = ''; saveRect(); };
    try { headEl.setPointerCapture(e.pointerId); } catch (_) {}
    headEl.addEventListener('pointermove', mv); headEl.addEventListener('pointerup', up); headEl.addEventListener('pointercancel', up);
  });
  const gripEl = panel.querySelector('#ahuResize');
  gripEl.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    const sx = e.clientX, sw = panel.getBoundingClientRect().width;
    const mv = ev => { panelScale = clampScale((sw + ev.clientX - sx) / panelBaseW); panel.style.zoom = String(panelScale); };
    const up = () => { gripEl.removeEventListener('pointermove', mv); gripEl.removeEventListener('pointerup', up); gripEl.removeEventListener('pointercancel', up); saveRect(); };
    try { gripEl.setPointerCapture(e.pointerId); } catch (_) {}
    gripEl.addEventListener('pointermove', mv); gripEl.addEventListener('pointerup', up); gripEl.addEventListener('pointercancel', up);
  });
  // beta10 adopsi lama: batch REQ terkunci + kotak Loncat.
  function batchIndices() {
    if (!state.batchKey) return state.rows.map((_, i) => i);
    const b = state.batches.find(x => x.key === state.batchKey);
    if (!b) { state.batchKey = ''; const sel = $('#ahuBatch'); if (sel) sel.value = ''; return []; }
    return b.indices.slice();
  }
  function buildBatches() {
    const map = new Map();
    state.rows.forEach((r, i) => {
      const req = String(r.request || '').trim();
      if (!map.has(req)) map.set(req, { key: req, label: req || '(Tanpa batch)', indices: [] });
      map.get(req).indices.push(i);
    });
    // Urutan di dalam batch: no_akta menaik (terendah dulu, Next naik).
    // Tanpa no_akta numerik di akhir, urutan asal dipertahankan (stable).
    const aktaNum = i => { const n = parseFloat(String(state.rows[i]?.no_akta ?? '').trim()); return isNaN(n) ? null : n; };
    for (const b of map.values()) {
      b.indices = b.indices
        .map((idx, pos) => ({ idx, pos, akta: aktaNum(idx) }))
        .sort((x, y) => (x.akta === null) - (y.akta === null) || (x.akta ?? 0) - (y.akta ?? 0) || x.pos - y.pos)
        .map(x => x.idx);
    }
    const parseReq = k => { const m = String(k || '').match(/^(\d{1,2})\/(\d{1,2})$/); return m ? { num: +m[1], month: +m[2] } : null; };
    const keys = [...map.keys()].sort((a, b) => {
      if (!a) return 1; if (!b) return -1;
      const pa = parseReq(a), pb = parseReq(b);
      if (pa && pb) return pb.month - pa.month || pb.num - pa.num;
      return b.localeCompare(a);
    });
    state.batches = keys.map(k => map.get(k));
    state.batchKey = '';
  }
  function populateBatchSelect() {
    const sel = $('#ahuBatch'); if (!sel) return;
    sel.replaceChildren();
    const all = document.createElement('option');
    all.value = ''; all.textContent = `Semua record (${state.rows.length})`;
    sel.appendChild(all);
    for (const b of state.batches) {
      const o = document.createElement('option');
      o.value = b.key;
      const aktas = b.indices.map(i => parseInt(String(state.rows[i]?.no_akta || '').trim(), 10)).filter(n => !isNaN(n));
      o.textContent = `${b.label} (${b.indices.length} record${aktas.length ? ` · Akta ${Math.min(...aktas)}–${Math.max(...aktas)}` : ''})`;
      sel.appendChild(o);
    }
    sel.value = state.batchKey || '';
  }
  function resetStep2Flags() {
    state.step2Handled = false; state.step2NextClicked = false;
    state.step2ReadyNotified = false; state.step2TambahClicked = false;
    state.step2NonFifNotified = false;
  }
  function goToRecord(delta) {
    const idxs = batchIndices();
    const pos = idxs.indexOf(state.index);
    const next = (pos < 0 ? 0 : pos) + delta;
    if (next < 0 || next >= idxs.length) return;
    state.index = idxs[next]; resetStep2Flags(); update();
    status(`Record dipilih (No. Akta ${state.rows[state.index]?.no_akta || '—'}). Klik "Isi record" untuk memuat record ini.`);
  }
  function jumpToRecord() {
    const q = String($('#ahuJump').value || '').trim();
    if (!q) { status('Ketik No. Akta (cth 80) atau #No. record (cth #5) di kotak Loncat.', true); return; }
    const idxs = batchIndices();
    const batchLabel = state.batchKey ? (state.batches.find(b => b.key === state.batchKey)?.label || state.batchKey) : 'Semua';
    let target = -1;
    if (q.startsWith('#')) {
      const n = parseInt(q.slice(1), 10);
      if (!isNaN(n) && n >= 1 && n <= idxs.length) target = idxs[n - 1];
    } else {
      const found = idxs.find(i => String(state.rows[i]?.no_akta || '').trim() === q);
      target = found === undefined ? -1 : found;
    }
    if (target < 0) {
      let where = '';
      if (!q.startsWith('#')) {
        const b = state.batches.find(x => x.indices.some(i => String(state.rows[i]?.no_akta || '').trim() === q));
        where = b ? ` No. Akta ${q} ada di batch ${b.label} — pilih batch itu atau 'Semua record' dulu.` : ` No. Akta ${q} tidak ada di Excel ini.`;
      }
      status(`Tidak ketemu${state.batchKey ? ` di batch ${batchLabel}` : ''}: ${q.startsWith('#') ? `record ${q}` : `No. Akta ${q}`}.${where}`, true);
      return;
    }
    state.index = target; resetStep2Flags(); update();
    status(`Loncat ke record ${idxs.indexOf(target) + 1} / ${idxs.length} di batch ${batchLabel} (No. Akta ${state.rows[target]?.no_akta || '—'}). Klik "Isi record" untuk memuat record ini.`);
  }

  function update() {
    const idxs = batchIndices();
    const pos = idxs.indexOf(state.index);
    const batchLabel = state.batchKey ? (state.batches.find(b => b.key === state.batchKey)?.label || state.batchKey) : '';
    $('#ahuProgress').textContent = state.rows.length
      ? `Record ${pos >= 0 ? pos + 1 : 1} / ${idxs.length}${batchLabel ? ` · Batch ${batchLabel}` : ''} · Total ${state.rows.length}`
      : 'Record 0 / 0';
    $('#ahuPrev').disabled = state.busy || pos <= 0;
    $('#ahuNext').disabled = state.busy || pos < 0 || pos >= idxs.length - 1;
    $('#ahuFill').disabled = state.busy || !state.rows.length;
    const row = state.rows[state.index] || {};
    const sum = $('#ahuSummary');
    sum.replaceChildren();
    const line = (label, value) => {
      const d = document.createElement('div');
      const st = document.createElement('strong');
      st.textContent = label + ': ';
      d.append(st, document.createTextNode(String(value || '—')));
      sum.appendChild(d);
    };
    if (!state.rows.length) line('Excel', state.fileName || 'belum dipilih');
    if (state.rows.length) {
      line('Batch', row.request);
      line('No. Akta', row.no_akta);
      line('Tgl. Akta', row.tgl_akta);
      line('Nama', row.nm_pemberi);
      line('No. Kontrak', row.no_perjanjian);
    }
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
  function regionInput(labelText, scope = document) {
    const labels = [...scope.querySelectorAll('label')];
    const bersih = l => norm(l.textContent).replace(/\*+$/, '').trim();
    const lab = labels.find(l => bersih(l) === norm(labelText))
      || labels.find(l => bersih(l).startsWith(norm(labelText)));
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


  // React-select generik di dalam scope (mis. modal): cek nilai terpilih,
  // bila belum cocok ketik istilah cari lalu klik opsi yang cocok persis.
  function reactSelectValue(labelText, scope = document) {
    const input = regionInput(labelText, scope);
    if (!input) return '';
    // Naik parent HANYA selama ancestor itu berisi tepat satu combobox:
    // begitu ancestor memuat dropdown lain, singleValue pertama di
    // dalamnya bisa milik dropdown lain (bug beta<=21 di field Nama).
    let box = input;
    for (let i = 0; i < 8 && box; i++) {
      const combos = box.querySelectorAll?.('input[role="combobox"]') || [];
      if (combos.length > 1) break;
      const sv = box.querySelector?.('[class*="singleValue"]');
      if (sv && sv.textContent.trim()) return sv.textContent.trim();
      box = box.parentElement;
    }
    return '';
  }
  async function setReactSelect(labelText, searchTerm, matchText, log, scope = document) {
    const current = reactSelectValue(labelText, scope);
    if (norm(current) === norm(matchText)) { log.push(`✓ ${labelText}: ${current} (sudah terpilih)`); return true; }
    const input = await waitFor(() => {
      const i = regionInput(labelText, scope);
      return i && !i.disabled ? i : null;
    }, 10000);
    if (!input) { log.push(`✗ ${labelText}: dropdown tidak aktif/tidak ditemukan`); return false; }
    input.focus();
    setNative(input, searchTerm);
    const opt = await waitFor(() => {
      const menus = document.querySelectorAll('[class*="-menu"], [role="listbox"]');
      for (const m of menus) {
        const opts = [...m.querySelectorAll('[role="option"], [class*="-option"]')];
        const hit = opts.find(o => norm(o.textContent) === norm(matchText));
        if (hit) return hit;
      }
      return null;
    }, 8000);
    if (!opt) {
      setNative(input, '');
      log.push(`✗ ${labelText}: opsi "${matchText}" tidak ketemu, pilih manual`);
      return false;
    }
    opt.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    opt.click();
    log.push(`✓ ${labelText}: ${opt.textContent.trim()}`);
    await jeda();
    return true;
  }
  async function setSelectIfNeeded(id, value, label, log) {
    const el = await waitFor(() => byId(id));
    if (!el) { log.push(`✗ ${label}: field tidak ditemukan`); return false; }
    if (el.value === value) { log.push(`✓ ${label}: ${value} (sudah terpilih)`); return true; }
    return setSelect(id, value, label, log);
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

  // beta12: Auto-Simpan modal. Dipanggil HANYA setelah cek kurang/
  // masalah modal bersih. Toggle OFF -> false (perilaku lama).
  // ON -> jeda manusiawi 1-2,5 dtk (toggle dimatikan = batal), cek
  // ulang tombol Simpan + error terlihat, lalu klik Simpan modal.
  // S&K hanya dicentang di handleStep4Ready setelah PNBP cocok
  // (izin Imam 22-12-2026); Konfirmasi final/submit/bayar tidak pernah.
  async function autoSimpanModal(dialog, label, log, dialogFn) {
    if (!$('#ahuAutoSimpan').checked) return false;
    const cariBtn = d => d ? [...d.querySelectorAll('button')]
      .find(b => visible(b) && norm(b.textContent).includes('SIMPAN')) || null : null;
    let btn = cariBtn(dialog);
    if (!btn || btn.disabled) {
      status(`⛔ Auto-Simpan modal ${label} TIDAK klik: tombol Simpan ${btn ? 'masih disabled' : 'tidak ditemukan'}. Periksa manual, lalu klik Simpan sendiri.\n${log.join('\n')}`, true);
      return true;
    }
    const jedaMs = 1000 + Math.random() * 1500;
    status(`Modal ${label} lengkap + valid. Auto-Simpan modal ${label} dalam ${(jedaMs / 1000).toFixed(1).replace('.', ',')} detik — matikan toggle "Auto-Simpan modal" untuk membatalkan.\n${log.join('\n')}`);
    await sleep(jedaMs);
    if (!$('#ahuAutoSimpan').checked) {
      status(`Auto-Simpan modal ${label} dibatalkan (toggle dimatikan). Klik "Simpan" sendiri bila sudah periksa.\n${log.join('\n')}`, true);
      return true;
    }
    const dialog2 = dialogFn();
    btn = cariBtn(dialog2);
    const errors = dialog2 ? [...dialog2.querySelectorAll('.invalid-feedback')]
      .filter(el => visible(el) && el.textContent.trim())
      .map(el => el.textContent.trim()) : [];
    if (!dialog2 || !btn || btn.disabled || errors.length) {
      status(`⛔ Auto-Simpan modal ${label} TIDAK klik: ${!dialog2 ? 'modal sudah tertutup/berubah' : !btn ? 'tombol Simpan tidak ditemukan' : btn.disabled ? 'tombol Simpan jadi disabled' : 'error form: ' + [...new Set(errors)].join('; ')}. Periksa manual.\n${log.join('\n')}`, true);
      return true;
    }
    btn.click();
    log.push(`✓ Auto-Simpan modal ${label}: tombol Simpan diklik script`);
    const tertutup = await waitFor(() => !dialogFn(), 10000, 300);
    if (tertutup) status(`✓ Auto-Simpan modal ${label} berhasil, modal tertutup.\n${log.join('\n')}`);
    else status(`⚠ Auto-Simpan modal ${label} sudah diklik tapi modal belum tertutup dalam 10 detik. Periksa pesan/error di modal, jangan klik Simpan berulang sebelum jelas.\n${log.join('\n')}`, true);
    return true;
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
  // ---------- Langkah 2: modal penerima FIF (beta5) ----------
  function penerimaDialog() {
    return [...document.querySelectorAll('[role="dialog"], .MuiDialog-paper')]
      .find(d => visible(d) && norm(d.textContent).includes('TAMBAH PENERIMA FIDUSIA')) || null;
  }
  function penerimaNames() {
    const table = findPenerimaTable();
    if (!table) return [];
    return [...table.querySelectorAll('tbody tr')]
      .map(tr => (tr.querySelectorAll('td')[1]?.textContent || '').trim()
        || (norm(tr.textContent).includes('FEDERAL INTERNATIONAL FINANCE')
            ? 'PT FEDERAL INTERNATIONAL FINANCE' : ''))
      .filter(n => n && !norm(n).includes('DATA TIDAK DITEMUKAN'));
  }
  function panelPenerimaValid() {
    const email = $('#ahuEmailPenerima').value.trim();
    const hp = $('#ahuHpPenerima').value.replace(/\D/g, '');
    return { email, hp,
      emailOk: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
      hpOk: hp.length >= 10 && hp.length <= 14 };
  }
  // Isi modal Tambah Penerima Fidusia korporasi FIF, BERHENTI sebelum
  // Simpan. Email/HP penerima dari panel (diisi user sekali, tersimpan
  // lokal, tidak di-hardcode); kosong/tidak valid = berhenti + sorot.
  // Sinyal nama PT FEDERAL INTERNATIONAL FINANCE sudah terpilih di modal
  // (dipilih script beta27, atau manual sebagai fallback).
  // Jangan bergantung satu sinyal: nilai react-select Nama bisa kosong/
  // telat render, NPWP/No.SK bisa telat satu-satu.
  function sinyalFifModal(dialog) {
    const nama = norm(reactSelectValue('Nama', dialog));
    const npwp = (byId('identity_penerima.npwp')?.value || '').trim();
    const sk = (byId('identity_penerima.no_sk')?.value || '').trim();
    const alamat = norm(byId('identity_penerima.alamat')?.value || '');
    const emailAda = norm(byId('identity_penerima.email')?.value || '') === 'FIDUSIA@FIFGROUP.ASTRA.CO.ID';
    const telpAda = (byId('identity_penerima.no_tlpon')?.value || '').replace(/\D/g, '') === '0217698899';
    const cabangAda = norm(byId('identity_penerima.nama_kantor')?.value || '').includes('CABANG YOGYAKARTA');
    const fif = nama.includes('FEDERAL')
      || (!!npwp && !!sk)
      || alamat.includes('MENARA FIF') || alamat.includes('SIMATUPANG')
      || (emailAda && telpAda && cabangAda);
    return { nama, npwp, sk, fif };
  }

  // Beta23: urutan modal penerima perlahan. Terlalu cepat = nilai tampil
  // di react-select tapi state form belum kesimpan, popup "Perhatian!
  // Pilih Jenis Badan Hukum" muncul (tes live Imam 22-12-2026).
  const jedaPanjang = () => sleep(900 + Math.random() * 700); // 0,9-1,6 dtk
  function popupBadanHukum() {
    return [...document.querySelectorAll('.swal2-popup, [role="alertdialog"], [role="dialog"]')]
      .find(el => visible(el) && !panel.contains(el)
        && norm(el.textContent).includes('PILIH JENIS BADAN HUKUM')
        && !norm(el.textContent).includes('TAMBAH PENERIMA FIDUSIA')) || null;
  }
  async function tutupPopupBadanHukum(log) {
    const pop = popupBadanHukum();
    if (!pop) return false;
    const ok = [...pop.querySelectorAll('button')]
      .find(b => visible(b) && norm(b.textContent) === 'OK')
      || pop.querySelector('.swal2-confirm, button');
    if (ok) { await jedaPanjang(); ok.click(); }
    await waitFor(() => !popupBadanHukum(), 5000, 250);
    await jedaPanjang();
    log.push('ℹ Popup "Pilih Jenis Badan Hukum" ditutup script (OK), pilihan PT diulangi perlahan');
    return true;
  }
  // Select native modal penerima: tunggu aktif, jeda, pasang, tunggu nilai
  // benar-benar nempel + field berikutnya aktif, jeda lagi.
  async function setSelectPenerimaSlow(id, value, label, nextId, log) {
    const el = await waitFor(() => { const e = byId(id); return e && !e.disabled ? e : null; }, 10000, 300);
    if (!el) { log.push(`✗ ${label}: field tidak aktif/tidak ditemukan`); return false; }
    if (el.value !== value) {
      if (![...el.options].some(o => o.value === value)) {
        log.push(`✗ ${label}: opsi "${value}" tidak ada`); return false;
      }
      await jedaPanjang();
      el.focus(); await sleep(350);
      setNative(el, value);
      await sleep(500); el.blur();
    }
    const nempel = await waitFor(() => byId(id)?.value === value, 8000, 300);
    if (!nempel) { log.push(`✗ ${label}: nilai tidak nempel, pilih manual`); return false; }
    log.push(`✓ ${label}`);
    if (nextId) await waitFor(() => { const n = byId(nextId); return n && !n.disabled ? n : null; }, 8000, 300);
    await jedaPanjang();
    return true;
  }
  // Jenis Badan Hukum PT lewat klik opsi react-select asli: buka menu
  // dengan klik kontrolnya, tunggu opsi, klik opsi, tunggu nilai tampil
  // DAN field Nama aktif DAN tidak ada popup peringatan. Bila nilai sudah
  // tampil tapi popup bilang belum dipilih (state kosong), clear dulu
  // pakai tombol x lalu pilih ulang.
  async function pilihBadanHukumPT(dialog, log, ulangi = false) {
    const input = await waitFor(() => {
      const i = regionInput('Jenis Badan Hukum', dialog);
      return i && !i.disabled ? i : null;
    }, 10000, 300);
    if (!input) { log.push('✗ Jenis Badan Hukum: dropdown tidak aktif'); return false; }
    const sudahPT = () => norm(reactSelectValue('Jenis Badan Hukum', dialog)).includes('PERSEROAN');
    if (sudahPT() && !ulangi && !popupBadanHukum()) {
      const namaSiap = await waitFor(() => {
        const n = regionInput('Nama', dialog);
        return n && !n.disabled && !popupBadanHukum() ? n : null;
      }, 8000, 300);
      if (namaSiap) { log.push('✓ Jenis Badan Hukum: Perseroan Persekutuan Modal (PT) (sudah terpilih)'); return true; }
    }
    if (sudahPT()) {
      // Tampil PT tapi state form kosong: kosongkan dulu lewat tombol x.
      let box = input;
      for (let i = 0; i < 6 && box; i++) {
        const clear = box.querySelector?.('[class*="clearIndicator"], [aria-label="Clear"], [class*="indicatorContainer"] svg');
        if (clear && box.querySelectorAll('input[role="combobox"]').length <= 1) {
          (clear.closest('[class*="indicator"]') || clear).dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
          await jedaPanjang();
          break;
        }
        box = box.parentElement;
      }
      await waitFor(() => !sudahPT(), 4000, 300);
      await jedaPanjang();
    }
    await jedaPanjang();
    const inp2 = regionInput('Jenis Badan Hukum', dialog) || input;
    inp2.focus(); await sleep(500);
    // Buka menu: klik kontrol react-select (induk input), bukan ketik teks.
    let control = inp2;
    for (let i = 0; i < 6 && control; i++) {
      if (String(control.className || '').includes('-control')) break;
      control = control.parentElement;
    }
    (control || inp2).dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await sleep(600);
    let opt = await waitFor(() => {
      for (const m of document.querySelectorAll('[class*="-menu"], [role="listbox"]')) {
        const hit = [...m.querySelectorAll('[role="option"], [class*="-option"]')]
          .find(o => norm(o.textContent) === 'PERSEROAN PERSEKUTUAN MODAL (PT)');
        if (hit) return hit;
      }
      return null;
    }, 6000, 300);
    if (!opt) {
      // Cadangan: ketik sebagian perlahan, tunggu opsi.
      setNative(inp2, 'Perseroan');
      opt = await waitFor(() => {
        for (const m of document.querySelectorAll('[class*="-menu"], [role="listbox"]')) {
          const hit = [...m.querySelectorAll('[role="option"], [class*="-option"]')]
            .find(o => norm(o.textContent).includes('PERSEROAN'));
          if (hit) return hit;
        }
        return null;
      }, 8000, 300);
    }
    if (!opt) { log.push('✗ Jenis Badan Hukum: opsi PT tidak ketemu, pilih manual'); return false; }
    await jedaPanjang();
    opt.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    await sleep(450);
    opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    opt.click();
    // Tunggu nilai nempel + Nama aktif + stabil tanpa popup.
    const siap = await waitFor(() => {
      if (popupBadanHukum()) return null;
      if (!sudahPT()) return null;
      const n = regionInput('Nama', dialog);
      return n && !n.disabled ? n : null;
    }, 10000, 350);
    await jedaPanjang();
    if (!siap || popupBadanHukum()) return false;
    log.push('✓ Jenis Badan Hukum: Perseroan Persekutuan Modal (PT)');
    return true;
  }

  // Beta27/28: script sendiri memilih nama PT FEDERAL INTERNATIONAL
  // FINANCE (permintaan Imam 22-12-2026). Alur persis Imam: ketik
  // "FEDERAL INTER" di field Nama, tunggu opsi muncul, klik opsi
  // "PT FEDERAL INTERNATIONAL FINANCE". Beta27 gagal live: opsi
  // belum muncul lalu modal tertutup -- penyebabnya Escape untuk
  // menutup menu pencarian ikut menutup modal MUI, dan pencarian
  // async kurang sabar. Beta28: menu ditunggu benar-benar terbuka,
  // ketik pelan per karakter, tunggu loading opsi selesai s.d. 8 dtk
  // per percobaan, menu tertutup sendiri dibuka lagi, TIDAK ada
  // Escape/Enter/klik di luar menu. Fallback "FEDERAL" lalu nama
  // lengkap hanya bila FEDERAL INTER gagal. Tetap tidak ketemu =
  // berhenti, modal TETAP terbuka, minta klik manual (watcher
  // lanjut sendiri begitu Imam memilih). Opsi mirip tidak diklik.
  async function pilihNamaFIF(dialog, log) {
    const TARGET = 'PT FEDERAL INTERNATIONAL FINANCE';
    const sigAwal = sinyalFifModal(dialog);
    if (sigAwal.nama === TARGET || (sigAwal.fif && !sigAwal.nama)) return 'fif-sudah';
    if (sigAwal.nama && sigAwal.nama !== TARGET) return 'bukan-fif';

    const namaInput = () => {
      const i = regionInput('Nama', dialog);
      return i && !i.disabled ? i : null;
    };
    // Keadaan menu react-select saat ini: terbuka?, opsi terlihat,
    // masih loading async?
    const keadaanMenu = () => {
      const menus = [...document.querySelectorAll('[class*="-menu"], [role="listbox"]')]
        .filter(m => visible(m) && !panel.contains(m));
      let opsi = [];
      for (const m of menus) {
        let list = [...m.querySelectorAll('[role="option"]')].filter(o => visible(o));
        if (!list.length) list = [...m.querySelectorAll('[class*="-option"]')]
          .filter(o => visible(o) && !/message/i.test(String(o.className || '')));
        opsi = opsi.concat(list);
      }
      const loading = menus.some(m =>
        m.querySelector('[class*="loadingMessage"], [class*="loadingIndicator"]')
        || /^(loading|memuat)/i.test((m.textContent || '').trim()));
      const inp = namaInput();
      const expanded = inp?.getAttribute('aria-expanded') === 'true';
      return { terbuka: menus.length > 0 || expanded, opsi, loading };
    };
    // Buka menu: klik kontrol react-select, tunggu menu benar-benar
    // terbuka; belum terbuka -> ArrowDown (membuka menu react-select,
    // bukan Escape/Enter yang bisa menutup modal).
    const bukaMenu = async () => {
      const input = namaInput();
      if (!input) return false;
      if (keadaanMenu().terbuka) return true;
      input.focus(); await sleep(500);
      let control = input;
      for (let i = 0; i < 6 && control; i++) {
        if (String(control.className || '').includes('-control')) break;
        control = control.parentElement;
      }
      (control || input).dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      let ok = await waitFor(() => keadaanMenu().terbuka || null, 4000, 300);
      if (!ok && penerimaDialog()) {
        const inp2 = namaInput();
        if (inp2) {
          inp2.focus();
          inp2.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
          ok = await waitFor(() => keadaanMenu().terbuka || null, 4000, 300);
        }
      }
      return !!ok;
    };
    // Ketik pelan per karakter (async search + debounce server sempat
    // jalan, nilai akhir tidak diganti buru-buru).
    const ketikPelan = async term => {
      let input = namaInput();
      if (!input) return false;
      input.focus(); await sleep(400);
      if (input.value) { setNative(input, ''); await sleep(700); }
      for (const ch of term) {
        input = namaInput() || input;
        setNative(input, (input.value || '') + ch);
        await sleep(180 + Math.random() * 180);
        if (!penerimaDialog() || popupBadanHukum()) return false;
      }
      return true;
    };

    const terms = ['FEDERAL INTER', 'FEDERAL', TARGET];
    for (let coba = 0; coba < terms.length; coba++) {
      if (!penerimaDialog()) return 'modal-tutup';
      if (popupBadanHukum()) return 'popup-badan-hukum';
      const input = await waitFor(namaInput, 10000, 300);
      if (!input) { log.push('✗ Nama penerima: dropdown tidak aktif'); return 'tidak-ketemu'; }
      const term = terms[coba];
      await jedaPanjang();
      status(`Langkah 2: script ketik "${term}" di field Nama, tunggu opsi "${TARGET}" muncul, jangan klik dulu...`);
      const menuOk = await bukaMenu();
      log.push(`ℹ Cari Nama "${term}" (percobaan ${coba + 1}/${terms.length}): menu ${menuOk ? 'terbuka' : 'belum terbuka'}, mengetik pelan...`);
      if (!(await ketikPelan(term))) {
        if (popupBadanHukum()) return 'popup-badan-hukum';
        if (!penerimaDialog()) return 'modal-tutup';
      }
      // Tunggu opsi async cukup lama; menu tertutup sendiri dibuka
      // lagi (maks 2x), modal tidak pernah ditutup script.
      let opt = null, bukaUlang = 0, opsiTerbanyak = 0, pernahLoading = false;
      const t0 = Date.now();
      while (Date.now() - t0 < 8000) {
        if (popupBadanHukum() || !penerimaDialog()) break;
        const k = keadaanMenu();
        opsiTerbanyak = Math.max(opsiTerbanyak, k.opsi.length);
        if (k.loading) pernahLoading = true;
        opt = k.opsi.find(o => norm(o.textContent) === TARGET) || null;
        if (opt) break;
        if (!k.terbuka && Date.now() - t0 > 1500 && bukaUlang < 2) {
          bukaUlang++;
          log.push(`ℹ Menu Nama tertutup sendiri, script buka lagi (${bukaUlang}/2), modal tetap terbuka`);
          await bukaMenu();
        }
        status(`Langkah 2: menunggu opsi "${TARGET}" (cari "${term}", ${k.opsi.length} opsi muncul${k.loading ? ', masih loading' : ''})... jangan klik dulu`);
        await sleep(450);
      }
      if (popupBadanHukum()) return 'popup-badan-hukum';
      if (!penerimaDialog()) return 'modal-tutup';
      log.push(`ℹ Cari Nama "${term}": ${opsiTerbanyak} opsi muncul${pernahLoading ? ' (sempat loading async)' : ''}, opsi persis ${opt ? 'KETEMU' : 'belum ada'}`);
      if (!opt) {
        // JANGAN Escape/klik luar (menutup modal): bersihkan teks
        // pencarian saja, menu/modal dibiarkan terbuka, coba fallback.
        const inp2 = namaInput();
        if (inp2) { inp2.focus(); setNative(inp2, ''); }
        await jedaPanjang();
        continue;
      }
      await jedaPanjang();
      opt.scrollIntoView({ block: 'nearest' });
      await sleep(400);
      opt.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      await sleep(450);
      opt.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
      opt.click();
      // Verifikasi: nama persis terpilih + NPWP/No.SK/alamat auto sistem.
      const terpilih = await waitFor(() => {
        const sig = sinyalFifModal(dialog);
        return sig.nama === TARGET || (sig.fif && !sig.nama) ? sig : null;
      }, 10000, 350);
      if (!terpilih) {
        log.push('ℹ Opsi FIF sudah diklik tapi nama belum terkonfirmasi terpilih, coba lagi');
        await jedaPanjang();
        continue;
      }
      const autoOk = await waitFor(() =>
        (byId('identity_penerima.npwp')?.value || '').trim() &&
        (byId('identity_penerima.no_sk')?.value || '').trim() &&
        (byId('identity_penerima.alamat')?.value || '').trim(), 15000, 300);
      log.push(autoOk
        ? '✓ NPWP, No. SK, alamat penerima terisi otomatis dari sistem (verifikasi nama FIF benar)'
        : 'ℹ Nama FIF terpilih, NPWP/No. SK/alamat belum lengkap terisi otomatis, verifikasi akhir yang menentukan');
      await jedaPanjang();
      return 'fif';
    }
    // Semua percobaan gagal: berhenti, modal TETAP terbuka.
    const inpAkhir = namaInput();
    if (inpAkhir) { inpAkhir.focus(); if (inpAkhir.value) setNative(inpAkhir, ''); }
    log.push('ℹ Semua kata kunci sudah dicoba, modal dibiarkan terbuka untuk klik manual');
    return 'tidak-ketemu';
  }
  async function fillPenerimaModal(prevLog = []) {
    if (state.modalBusy) {
      status('⏳ Script sedang mengisi modal penerima Langkah 2 (termasuk memilih nama PT FEDERAL INTERNATIONAL FINANCE sendiri), tunggu sebentar jangan klik dulu.');
      return;
    }
    const dialog = penerimaDialog();
    if (!dialog) return;
    const { email, hp, emailOk, hpOk } = panelPenerimaValid();
    if (!emailOk || !hpOk) {
      $('#ahuEmailPenerima').style.border = emailOk ? '' : '2px solid #dc2626';
      $('#ahuHpPenerima').style.border = hpOk ? '' : '2px solid #dc2626';
      (emailOk ? $('#ahuHpPenerima') : $('#ahuEmailPenerima')).focus();
      status(`⛔ BERHENTI sebelum Simpan: ${!emailOk ? 'Email penerima FIF' : 'HP penerima FIF'} di panel belum diisi/tidak valid (wajib di form penerima).\nIsi kolom panel yang disorot merah, script lanjut otomatis mengisi modal. Modal belum di-Simpan.\n${prevLog.join('\n')}`, true);
      return; // modalHandled tetap false: watcher lanjut begitu panel valid
    }
    $('#ahuEmailPenerima').style.border = '';
    $('#ahuHpPenerima').style.border = '';
    state.modalBusy = true;
    const log = [...prevLog];
    try {
      status('Mengisi modal Tambah Penerima Fidusia (FIF) perlahan...');
      await tutupPopupBadanHukum(log);
      await setSelectPenerimaSlow('identity_penerima.jenis_pendaftaran', 'korporasi', 'Penerima Korporasi',
        'identity_penerima.id_jenis_korporasi', log);
      await setSelectPenerimaSlow('identity_penerima.id_jenis_korporasi', '1', 'Jenis Korporasi Indonesia',
        'identity_penerima.sub_jenis_korporasi', log);
      await setSelectPenerimaSlow('identity_penerima.sub_jenis_korporasi', 'lembaga_keuangan_bukan_bank',
        'Jenis Industri Lembaga Keuangan Bukan Bank', null, log);
      let badanOk = await pilihBadanHukumPT(dialog, log);
      if (!badanOk || popupBadanHukum()) {
        // Sekali ulangi perlahan setelah popup ditutup, jangan loop cepat.
        await tutupPopupBadanHukum(log);
        badanOk = await pilihBadanHukumPT(dialog, log, true);
        if (popupBadanHukum()) await tutupPopupBadanHukum(log);
      }
      if (!badanOk) {
        state.modalHandled = false;
        status(`⛔ Jenis Badan Hukum PT belum terkonfirmasi tersimpan di form, script berhenti sebelum Nama/Simpan.\nPilih "Perseroan Persekutuan Modal (PT)" manual perlahan, lalu klik Isi record (Alt+S) untuk lanjut.\n${log.join('\n')}`, true);
        return;
      }
      await jedaPanjang();
      // Nama penerima dipilih SCRIPT sendiri (beta27, permintaan Imam
      // 22-12-2026). Opsi persis tidak ketemu -> berhenti minta klik
      // manual (fallback), opsi lain tidak pernah diklik.
      status(`Langkah 2: script memilih nama PT FEDERAL INTERNATIONAL FINANCE sendiri...\n${log.join('\n')}`);
      let namaDipilih = await pilihNamaFIF(dialog, log);
      if (namaDipilih === 'popup-badan-hukum') {
        // Popup Jenis Badan Hukum muncul di tengah: tutup, ulangi PT
        // perlahan sekali, lalu pilih nama lagi sekali.
        await tutupPopupBadanHukum(log);
        const ulangOk = await pilihBadanHukumPT(dialog, log, true);
        if (popupBadanHukum()) await tutupPopupBadanHukum(log);
        namaDipilih = ulangOk ? await pilihNamaFIF(dialog, log) : 'badan-hukum-gagal';
        if (namaDipilih === 'popup-badan-hukum') namaDipilih = 'badan-hukum-gagal';
      }
      if (namaDipilih === 'badan-hukum-gagal') {
        state.modalHandled = false;
        status(`⛔ Popup Jenis Badan Hukum muncul lagi dan pilihan PT belum terkonfirmasi, script berhenti sebelum Simpan.\nPilih badan hukum PT manual perlahan, lalu klik Isi record (Alt+S).\n${log.join('\n')}`, true);
        return;
      }
      if (namaDipilih === 'modal-tutup') {
        state.modalHandled = false;
        status(`Modal penerima ditutup sebelum Nama dipilih. Klik Isi record untuk coba lagi.\n${log.join('\n')}`);
        return;
      }
      if (namaDipilih === 'bukan-fif') {
        state.modalHandled = true;
        status(`⛔ Nama penerima yang terpilih bukan PT FEDERAL INTERNATIONAL FINANCE, script berhenti, tidak Simpan.\nPeriksa pilihan Nama, kosongkan/ganti ke PT FEDERAL INTERNATIONAL FINANCE, lalu klik Isi record (Alt+S).\n${log.join('\n')}`, true);
        return;
      }
      if (namaDipilih === 'tidak-ketemu') {
        // Fallback manual: berhenti, jangan klik opsi lain. Begitu user
        // memilih manual, watcher melanjutkan (email/telepon/cabang
        // masih kosong) atau klik Isi record.
        state.modalHandled = true;
        status(`⛔ Opsi persis "PT FEDERAL INTERNATIONAL FINANCE" tidak ketemu di dropdown Nama setelah beberapa kali coba, script berhenti dan TIDAK klik opsi lain.\nModal sengaja dibiarkan TERBUKA. Silakan ketik FEDERAL INTER lalu klik/pilih PT FEDERAL INTERNATIONAL FINANCE manual di field Nama, script lanjut sendiri begitu terpilih (atau klik Isi record).\n${log.join('\n')}`, true);
        return;
      }
      log.push(namaDipilih === 'fif-sudah'
        ? '✓ Nama PT FEDERAL INTERNATIONAL FINANCE sudah terpilih'
        : '✓ Nama PT FEDERAL INTERNATIONAL FINANCE dipilih script');
      status('Nama FIF terpilih, script lanjut mengisi modal penerima...');
      // NPWP + No.SK + alamat auto dari sistem setelah nama dipilih.
      const autoOk = await waitFor(() =>
        (byId('identity_penerima.npwp')?.value || '').trim() &&
        (byId('identity_penerima.no_sk')?.value || '').trim() &&
        (byId('identity_penerima.alamat')?.value || '').trim(), 15000, 300);
      log.push(autoOk ? '✓ NPWP, No. SK, alamat penerima terisi otomatis dari sistem'
                      : 'ℹ NPWP/No. SK/alamat belum lengkap terisi otomatis, verifikasi akhir yang menentukan');
      await setText('identity_penerima.email', email, 'Email penerima (dari panel)', log);
      await setText('identity_penerima.no_tlpon', hp, 'Nomor Telepon penerima (dari panel)', log);
      await setText('identity_penerima.nama_kantor',
        'PT Federal International Finance Cabang Yogyakarta', 'Nama Kantor Cabang', log);
      await sleep(800); // validasi form render
      // Verifikasi semua wajib + tanpa error terlihat di modal.
      const kurang = [];
      for (const [id, label] of [
        ['identity_penerima.jenis_pendaftaran', 'Penerima Fidusia'],
        ['identity_penerima.id_jenis_korporasi', 'Jenis Korporasi'],
        ['identity_penerima.npwp', 'NPWP'],
        ['identity_penerima.email', 'Email'],
        ['identity_penerima.no_tlpon', 'Nomor Telepon'],
        ['identity_penerima.no_sk', 'No. SK'],
        ['identity_penerima.kode_pos', 'Kode Pos'],
        ['identity_penerima.alamat', 'Alamat Lengkap'],
      ]) {
        const el = byId(id);
        if (!el || !String(el.value ?? '').trim()) kurang.push(`wajib kosong: ${label}`);
        else if (el.getAttribute('aria-invalid') === 'true' || el.classList.contains('is-invalid'))
          kurang.push(`tidak valid: ${label}`);
      }
      if (!norm(reactSelectValue('Jenis Badan Hukum', dialog)).includes('PERSEROAN'))
        kurang.push('wajib belum terpilih: Jenis Badan Hukum');
      if (!sinyalFifModal(dialog).fif)
        kurang.push('wajib belum terpilih: Nama FIF');
      for (const label of ['Provinsi', 'Kabupaten/Kota', 'Kecamatan', 'Kelurahan/Desa'])
        if (!reactSelectValue(label, dialog)) kurang.push(`wilayah belum terpilih: ${label}`);
      const errors = [...dialog.querySelectorAll('.invalid-feedback')]
        .filter(el => visible(el) && el.textContent.trim())
        .map(el => el.textContent.trim());
      if (errors.length) kurang.push(`error form: ${[...new Set(errors)].join('; ')}`);
      state.modalHandled = true;
      if (kurang.length) {
        status(`⛔ Modal penerima berhenti sebelum Simpan, masih ada yang kurang:\n- ${kurang.join('\n- ')}\nPerbaiki manual, lalu klik Isi record (Alt+S) untuk lanjut dari sini, atau klik Simpan sendiri.\n${log.join('\n')}`, true);
        return;
      }
      if (await autoSimpanModal(dialog, 'penerima FIF', log, penerimaDialog)) {
        // Modal tertutup = tersimpan: langsung auto-Selanjutnya Langkah 3,
        // jangan menunggu watcher (watcher bisa kehalang flag).
        if (!penerimaDialog()) {
          state.modalBusy = false;
          await handleStep2Ready(log);
        }
        return;
      }
      status(`Modal penerima FIF lengkap. Auto-Simpan modal MATI — periksa, lalu klik "Simpan" SENDIRI.\nSetelah tersimpan dan tabel berisi FIF, ${$('#ahuAutoNext').checked ? 'script auto-klik Selanjutnya ke Langkah 3' : 'klik Selanjutnya manual (Auto mati)'}.\n${log.join('\n')}`);
    } catch (err) {
      state.modalHandled = true;
      status(`Berhenti mengisi modal penerima karena error: ${err.message}\n${log.join('\n')}`, true);
    } finally {
      state.modalBusy = false;
    }
  }
  // Deteksi Langkah 3: heading aslinya "Akta Notaris Jaminan Fidusia"
  // (beta5 mencari "INFORMASI JAMINAN" yang hanya ada di label stepper,
  // jadi timeout padahal sudah sampai). Field information_jaminan.*
  // adalah penanda paling pasti.
  // Deteksi Langkah 5 Konfirmasi Data (beta26, tes live akta 194):
  // halaman konfirmasi menampilkan seksi "Akta Notaris Jaminan
  // Fidusia" (heading yang SAMA dengan Langkah 3!) + "Informasi
  // Perjanjian Pokok" + "Informasi Objek Jaminan" + tombol Preview.
  // Deteksi lama (!step4 && !step3 && !step2) tidak pernah terpenuhi
  // di Langkah 5 karena step3Heading() ikut cocok -> error merah
  // padahal Langkah 5 sudah tampil.
  function step5Page() {
    const judul = [...document.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
      .filter(el => visible(el) && !panel.contains(el))
      .map(el => norm(el.textContent));
    const adaJudul = t => judul.includes(t);
    const btnPreview = [...document.querySelectorAll('button')]
      .find(b => visible(b) && !panel.contains(b) && norm(b.textContent) === 'PREVIEW') || null;
    if (btnPreview && adaJudul('INFORMASI PERJANJIAN POKOK')
        && (adaJudul('AKTA NOTARIS JAMINAN FIDUSIA') || adaJudul('INFORMASI OBJEK JAMINAN')))
      return btnPreview;
    // Cadangan: stepper Konfirmasi Data aktif (MUI Mui-active).
    const stepperAktif = [...document.querySelectorAll('.MuiStepLabel-label, [class*="StepLabel"]')]
      .find(el => visible(el) && norm(el.textContent) === 'KONFIRMASI DATA'
        && (el.classList.contains('Mui-active')
            || el.closest('[class*="Mui-active"]')
            || el.getAttribute('aria-current') === 'step'));
    return stepperAktif || null;
  }
  function handleStep5(prevLog = []) {
    if (state.step5Notified) return;
    state.step5Notified = true;
    const log = [...prevLog];
    log.push('✓ Langkah 5 Konfirmasi Data terdeteksi (halaman konfirmasi)');
    status(`✓ Sampai Langkah 5 Konfirmasi Data. Periksa ringkasannya, lalu klik "Selanjutnya" manual. Script BERHENTI di sini — tidak klik Preview/Selanjutnya/submit/bayar.\n${log.join('\n')}`, false, true);
  }
  function step3Heading() {
    if (step5Page()) return null; // heading akta juga tampil di Langkah 5
    if (byId('information_jaminan.nomor_akta_notaris')) return byId('information_jaminan.nomor_akta_notaris');
    return [...document.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
      .find(el => visible(el) && norm(el.textContent) === 'AKTA NOTARIS JAMINAN FIDUSIA') || null;
  }
  function step4Heading() {
    // Penanda pasti Langkah 4: heading seksi "Jenis Objek Jaminan"
    // (label stepper hanya "Objek Jaminan") / checkbox S&K.
    return [...document.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
      .find(el => visible(el) && norm(el.textContent) === 'JENIS OBJEK JAMINAN')
      || [...document.querySelectorAll('label')]
        .find(el => visible(el) && norm(el.textContent).includes('SAYA SETUJU DENGAN SYARAT'))
      || null;
  }
  // Tabel penerima sudah berisi FIF (user sudah Simpan): auto-Selanjutnya
  // ke Langkah 3 bila checkbox ON, lalu berhenti minta HTML Langkah 3.
  async function handleStep2Ready(prevLog = []) {
    if (state.step2Busy || state.step2NextClicked || penerimaDialog()) return;
    const names = penerimaNames();
    if (!names.some(n => norm(n).includes('FEDERAL INTERNATIONAL FINANCE'))) return;
    if (!$('#ahuAutoNext').checked) {
      if (!state.step2ReadyNotified) {
        state.step2ReadyNotified = true;
        status(`Penerima FIF sudah ada di tabel. Auto Selanjutnya MATI — klik "Selanjutnya" sendiri ke Langkah 3, lalu kirim HTML/screenshot Langkah 3.\n${prevLog.join('\n')}`);
      }
      return;
    }
    state.step2Busy = true;
    const log = [...prevLog, '✓ Tabel penerima berisi PT FEDERAL INTERNATIONAL FINANCE'];
    try {
      const btnNext = findButtonByText('Selanjutnya');
      if (!btnNext) { status(`Penerima FIF ada di tabel tapi tombol Selanjutnya tidak ditemukan. Klik manual.\n${log.join('\n')}`, true); return; }
      status('Penerima FIF tersimpan. Auto-klik Selanjutnya ke Langkah 3...');
      await sleep(1000 + Math.random() * 1500); // jeda manusiawi
      if (!$('#ahuAutoNext').checked || penerimaDialog() || !penerimaNames().some(n => norm(n).includes('FEDERAL INTERNATIONAL FINANCE'))) {
        status(`Auto Selanjutnya dibatalkan (checkbox dimatikan/modal terbuka). Klik Selanjutnya sendiri.\n${log.join('\n')}`, true);
        return;
      }
      state.step2NextClicked = true;
      btnNext.click();
      log.push('✓ Auto-klik Selanjutnya Langkah 2 -> 3');
      const arrived = await waitFor(() => step3Heading() && !step2Heading(), 10000, 300);
      if (!arrived) {
        status(`Sudah klik Selanjutnya tapi Langkah 3 belum terdeteksi dalam 10 detik. Screenshot tampilan sekarang, script berhenti.\n${log.join('\n')}`, true);
        return;
      }
      log.push('✓ Sampai Langkah 3 Informasi Jaminan');
      state.step3Handled = true; // watcher tidak dobel menangani
      await handleStep3(log);
    } finally {
      state.step2Busy = false;
    }
  }
  // Langkah 2: tabel kosong -> klik + Tambah -> isi modal FIF -> berhenti
  // sebelum Simpan. Tabel berisi FIF -> handleStep2Ready. Berisi bukan
  // FIF -> tidak klik Tambah, berhenti.
  async function handleStep2(prevLog = []) {
    if (state.step2Busy) return;
    if (penerimaDialog()) { await fillPenerimaModal(prevLog); return; }
    const names = penerimaNames();
    if (names.some(n => norm(n).includes('FEDERAL INTERNATIONAL FINANCE'))) {
      await handleStep2Ready(prevLog); return;
    }
    if (names.length) {
      if (!state.step2NonFifNotified) {
        state.step2NonFifNotified = true;
        status(`⛔ BERHENTI di Langkah 2: tabel penerima berisi bukan FIF (${names.join(', ')}). Script TIDAK klik + Tambah. Periksa manual.\n${prevLog.join('\n')}`, true);
      }
      return;
    }
    if (state.step2TambahClicked) return; // anti dobel klik + Tambah
    state.step2Busy = true;
    const log = [...prevLog];
    try {
      // Tunggu tabel penerima benar-benar tampil + stabil, lalu cek
      // ulang isi tabel sebelum klik (data bisa telat termuat).
      const table = await waitFor(() => findPenerimaTable(), 5000, 300);
      await sleep(600 + Math.random() * 700);
      const names2 = penerimaNames();
      if (names2.some(n => norm(n).includes('FEDERAL INTERNATIONAL FINANCE'))) {
        state.step2Busy = false; await handleStep2Ready(log); return;
      }
      if (names2.length) {
        if (!state.step2NonFifNotified) {
          state.step2NonFifNotified = true;
          status(`⛔ BERHENTI di Langkah 2: tabel penerima berisi bukan FIF (${names2.join(', ')}). Script TIDAK klik + Tambah. Periksa manual.\n${log.join('\n')}`, true);
        }
        return;
      }
      if (!table) {
        status(`Langkah 2 terdeteksi tapi tabel penerima belum tampil. Tunggu sebentar lalu klik "Isi record" (Alt+S) untuk mencoba lagi.\n${log.join('\n')}`, true);
        return;
      }
      const btnTambah = [...document.querySelectorAll('button')]
        .find(b => !panel.contains(b) && visible(b) && /^\+?\s*TAMBAH$/.test(norm(b.textContent))) || null;
      if (!btnTambah) {
        status(`Langkah 2 terdeteksi dan tabel penerima kosong, tapi tombol "+ Tambah" tidak ditemukan. Klik manual, script akan mengisi modalnya.\n${log.join('\n')}`, true);
        return;
      }
      status('Langkah 2: tabel penerima kosong, mengklik + Tambah...');
      await sleep(800 + Math.random() * 1000);
      state.step2TambahClicked = true;
      btnTambah.click();
      log.push('✓ Langkah 2: klik + Tambah (tabel penerima kosong)');
      const dialog = await waitFor(() => penerimaDialog(), 8000, 300);
      if (!dialog) {
        status(`Sudah klik + Tambah tapi modal Tambah Penerima Fidusia belum terdeteksi. Screenshot tampilan sekarang, script berhenti.\n${log.join('\n')}`, true);
        return;
      }
      state.step2Busy = false;
      await fillPenerimaModal(log);
    } finally {
      state.step2Busy = false;
    }
  }


  // ---------- Langkah 3: Informasi Jaminan + modal perjanjian (beta6) ----------
  // Parse tanggal Template: DD-MM-YYYY (format resmi), DD/MM/YYYY,
  // YYYY-MM-DD, atau "21 Desember 2026". Kembalikan Date lokal / null.
  const BULAN_ID = { JANUARI:0, FEBRUARI:1, MARET:2, APRIL:3, MEI:4, JUNI:5,
    JULI:6, AGUSTUS:7, SEPTEMBER:8, OKTOBER:9, NOVEMBER:10, DESEMBER:11 };
  function parseTanggalID(v) {
    const t = String(v ?? '').trim();
    if (!t) return null;
    let m = t.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
    if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = t.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
    if (m && BULAN_ID[m[2].toUpperCase()] !== undefined)
      return new Date(+m[3], BULAN_ID[m[2].toUpperCase()], +m[1]);
    return null;
  }
  const fmtTgl = d => `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
  // Flatpickr: hidden input ber-id + text input saudara. Utamakan API
  // instance (_flatpickr.setDate dengan triggerChange), verifikasi nilai
  // tampil; fallback ketik DD-MM-YYYY / DD/MM/YYYY / YYYY-MM-DD + blur.
  async function setFlatpickr(id, date, label, log) {
    const hidden = await waitFor(() => byId(id));
    if (!hidden) { log.push(`✗ ${label}: field tanggal tidak ditemukan`); return false; }
    const box = hidden.parentElement;
    const text = box ? [...box.querySelectorAll('input')].find(i => i !== hidden && i.type !== 'hidden') : null;
    const fp = hidden._flatpickr || text?._flatpickr || null;
    const tampil = () => String(text?.value || hidden.value || '').trim();
    if (fp && typeof fp.setDate === 'function') {
      try { fp.setDate(date, true); } catch (e) { /* lanjut verifikasi/fallback */ }
      await sleep(400);
      if (tampil()) {
        hidden.dispatchEvent(new Event('input', { bubbles: true }));
        hidden.dispatchEvent(new Event('change', { bubbles: true }));
        log.push(`✓ ${label}: ${tampil()}`);
        await jeda();
        return true;
      }
    }
    if (text) {
      for (const cand of [fmtTgl(date), fmtTgl(date).replace(/-/g, '/'),
                          `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`]) {
        text.focus(); setNative(text, cand);
        text.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
        text.blur();
        await sleep(500);
        document.body.click(); // tutup kalender bila terbuka
        if (tampil() && parseTanggalID(tampil()) &&
            fmtTgl(parseTanggalID(tampil())) === fmtTgl(date)) {
          log.push(`✓ ${label}: ${tampil()} (diketik)`);
          await jeda();
          return true;
        }
      }
    }
    log.push(`✗ ${label}: tanggal ${fmtTgl(date)} tidak berhasil terpasang (tampil: "${tampil() || 'kosong'}"), isi manual`);
    return false;
  }
  function perjanjianDialog() {
    return [...document.querySelectorAll('[role="dialog"], .MuiDialog-paper')]
      .find(d => visible(d) && norm(d.textContent).includes('TAMBAH INFORMASI PERJANJIAN POKOK')) || null;
  }
  function perjanjianTable() {
    return [...document.querySelectorAll('table')]
      .find(t => { const h = norm(t.querySelector('thead')?.textContent || '');
                   return h.includes('NAMA PERJANJIAN') && h.includes('NOMOR PERJANJIAN'); }) || null;
  }
  function perjanjianRows() {
    const table = perjanjianTable();
    if (!table) return [];
    return [...table.querySelectorAll('tbody tr')]
      .map(tr => [...tr.querySelectorAll('td')].map(td => td.textContent.trim()).join(' | '))
      .filter(t => t && !norm(t).includes('BELUM ADA DATA PERJANJIAN POKOK'));
  }
  // KURS react-select: opsi persis belum diketahui, coba istilah cari
  // Rupiah/IDR/Indonesia, klik opsi yang mengandung RUPIAH/IDR.
  async function setKursRupiah(log, scope, label = 'KURS') {
    const current = reactSelectValue(label, scope);
    if (/RUPIAH|IDR/.test(norm(current))) { log.push(`✓ ${label}: ${current} (sudah terpilih)`); return true; }
    const input = await waitFor(() => {
      const i = regionInput(label, scope);
      return i && !i.disabled ? i : null;
    }, 8000);
    if (!input) { log.push(`✗ ${label}: dropdown tidak ditemukan`); return false; }
    for (const term of ['IDR', 'Rupiah', 'Indonesia']) {
      input.focus(); setNative(input, term);
      const opt = await waitFor(() => {
        for (const m of document.querySelectorAll('[class*="-menu"], [role="listbox"]')) {
          const opts = [...m.querySelectorAll('[role="option"], [class*="-option"]')];
          const hit = opts.find(o => /RUPIAH/.test(norm(o.textContent)))
                   || opts.find(o => /\bIDR\b/.test(norm(o.textContent)));
          if (hit) return hit;
        }
        return null;
      }, 5000);
      if (opt) {
        opt.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
        opt.click();
        log.push(`✓ ${label}: ${opt.textContent.trim()}`);
        await jeda();
        return true;
      }
      setNative(input, '');
      await sleep(400);
    }
    log.push(`✗ ${label}: opsi Rupiah/IDR tidak ketemu, pilih manual`);
    return false;
  }
  // Isi modal Tambah Informasi Perjanjian Pokok, BERHENTI sebelum Simpan.
  async function fillPerjanjianModal(prevLog = []) {
    if (state.perjanjianBusy) return;
    const dialog = perjanjianDialog();
    if (!dialog) return;
    if (!state.rows.length) {
      status('Modal Perjanjian Pokok terbuka tapi Excel belum dimuat. Pilih file Excel Template di panel, lalu klik tombol Isi / Alt+Shift+F.', true);
      return;
    }
    const row = { ...state.rows[state.index] };
    state.perjanjianBusy = true;
    const log = [...prevLog];
    try {
      status('Mengisi modal Tambah Informasi Perjanjian Pokok...');
      await setText('dialog_nama_perjanjian', 'Perjanjian Pembiayaan Konsumen',
        'Nama / Jenis Perjanjian', log);
      await setText('dialog_no_perjanjian', row.no_perjanjian,
        'Nomor Perjanjian (nomor kontrak)', log);
      const tglPerjanjian = parseTanggalID(row.tgl_perjanjian);
      if (tglPerjanjian) await setFlatpickr('dialog_tgl_perjanjian', tglPerjanjian,
        'Tanggal Perjanjian', log);
      else log.push(`⚠ Tanggal Perjanjian: tgl_perjanjian kosong/tidak terbaca di Excel ("${row.tgl_perjanjian || ''}"), isi manual`);
      await setKursRupiah(log, dialog);
      // Nilai KURS: untuk Rupiah harusnya 1; bila sistem sudah mengisi
      // angka bukan 0, jangan diubah. Masih 0/kosong -> isi 1.
      await sleep(600);
      const kursEl = byId('dialog_nilai_kurs');
      const kursNow = String(kursEl?.value ?? '').replace(/[^\d]/g, '');
      if (!kursNow || kursNow === '0') {
        await setText('dialog_nilai_kurs', '1', 'Nilai KURS (Rupiah = 1)', log);
      } else {
        log.push(`✓ Nilai KURS: ${kursEl.value} (sudah terisi sistem)`);
      }
      // Nilai Nominal = pokok_dasar (pokok pembiayaan; script lama
      // mengisi field penjaminan dari sini). Fallback nilai penjaminan.
      const nominalRaw = row.pokok_dasar || row['jaminan_fidusia[]'] || row.penjaminan || '';
      const nominal = String(nominalRaw).replace(/[^\d]/g, '');
      if (nominal && nominal !== '0') {
        await setText('dialog_nominal', nominal,
          `Nilai Nominal (${row.pokok_dasar ? 'pokok_dasar' : 'nilai penjaminan'})`, log);
      } else {
        log.push('⚠ Nilai Nominal: pokok_dasar kosong/0 di Excel, isi manual');
      }
      // Nominal Rupiah + Sebutan Nominal auto dari sistem: tunggu + verifikasi.
      const autoOk = await waitFor(() => {
        const rp = String(byId('dialog_nominal_rupiah')?.value ?? '').replace(/[^\d]/g, '');
        const tb = String(byId('dialog_terbilang')?.value ?? '').trim();
        return rp && rp !== '000' && tb ? { rp, tb } : null;
      }, 8000, 300);
      if (autoOk) log.push('✓ Nominal Rupiah + Sebutan Nominal terisi otomatis dari sistem');
      else log.push('⚠ Nominal Rupiah/Sebutan Nominal belum terisi otomatis, periksa KURS + Nilai Nominal');
      await sleep(600);
      const kurang = [];
      for (const [id, label] of [
        ['dialog_nama_perjanjian', 'Nama / Jenis Perjanjian'],
        ['dialog_no_perjanjian', 'Nomor Perjanjian'],
        ['dialog_nilai_kurs', 'Nilai KURS'],
        ['dialog_nominal', 'Nilai Nominal'],
        ['dialog_nominal_rupiah', 'Nominal Rupiah'],
        ['dialog_terbilang', 'Sebutan Nominal'],
      ]) {
        const el = byId(id);
        const v = String(el?.value ?? '').trim();
        if (!el || !v || v === '0' || v === '0,00') kurang.push(`wajib kosong: ${label}`);
        else if (el.getAttribute('aria-invalid') === 'true' || el.classList.contains('is-invalid'))
          kurang.push(`tidak valid: ${label}`);
      }
      const tglEl = byId('dialog_tgl_perjanjian');
      const tglBox = tglEl?.parentElement;
      const tglText = tglBox ? [...tglBox.querySelectorAll('input')].find(i => i !== tglEl && i.type !== 'hidden') : null;
      if (!String(tglText?.value || tglEl?.value || '').trim()) kurang.push('wajib kosong: Tanggal Perjanjian');
      if (!/RUPIAH|IDR/.test(norm(reactSelectValue('KURS', dialog)))) kurang.push('wajib belum terpilih: KURS IDR');
      const errors = [...dialog.querySelectorAll('.invalid-feedback')]
        .filter(el => visible(el) && el.textContent.trim())
        .map(el => el.textContent.trim());
      if (errors.length) kurang.push(`error form: ${[...new Set(errors)].join('; ')}`);
      const masalah = log.filter(l => l.startsWith('⚠') || l.startsWith('✗'));
      state.perjanjianHandled = true;
      if (kurang.length || masalah.length) {
        status(`⛔ Modal perjanjian pokok berhenti sebelum Simpan, masih ada yang kurang:\n- ${[...kurang, ...masalah].join('\n- ')}\nPerbaiki manual, lalu klik Simpan sendiri.\n${log.join('\n')}`, true);
        return;
      }
      if (await autoSimpanModal(dialog, 'perjanjian pokok', log, perjanjianDialog)) return;
      status(`Modal perjanjian pokok lengkap. Auto-Simpan modal MATI — periksa, lalu klik "Simpan" SENDIRI.\nSetelah tersimpan dan tabel perjanjian berisi, ${$('#ahuAutoNext').checked ? 'script auto-klik Selanjutnya ke Langkah 4' : 'klik Selanjutnya manual (Auto mati)'}.\n${log.join('\n')}`);
    } catch (err) {
      state.perjanjianHandled = true;
      status(`Berhenti mengisi modal perjanjian pokok karena error: ${err.message}\n${log.join('\n')}`, true);
    } finally {
      state.perjanjianBusy = false;
    }
  }
  // Setelah user Simpan perjanjian dan tabel berisi: auto-Selanjutnya
  // ke Langkah 4 bila checkbox ON, lalu berhenti minta HTML Langkah 4.
  async function handleStep3Ready(prevLog = []) {
    if (state.step3Busy || state.step3NextClicked || perjanjianDialog()) return;
    const rows = perjanjianRows();
    if (!rows.length) return;
    if (!$('#ahuAutoNext').checked) {
      if (!state.step3ReadyNotified) {
        state.step3ReadyNotified = true;
        status(`Tabel perjanjian pokok sudah berisi. Auto Selanjutnya MATI — klik "Selanjutnya" sendiri ke Langkah 4, lalu kirim HTML/screenshot Langkah 4.\n${prevLog.join('\n')}`);
      }
      return;
    }
    state.step3Busy = true;
    const log = [...prevLog, `✓ Tabel perjanjian pokok berisi: ${rows[0].slice(0, 120)}`];
    try {
      const btnNext = findButtonByText('Selanjutnya');
      if (!btnNext) { status(`Perjanjian pokok ada di tabel tapi tombol Selanjutnya tidak ditemukan. Klik manual.\n${log.join('\n')}`, true); return; }
      status('Perjanjian pokok tersimpan. Auto-klik Selanjutnya ke Langkah 4...');
      await sleep(1000 + Math.random() * 1500);
      if (!$('#ahuAutoNext').checked || perjanjianDialog()) {
        status(`Auto Selanjutnya dibatalkan (checkbox dimatikan/modal terbuka). Klik Selanjutnya sendiri.\n${log.join('\n')}`, true);
        return;
      }
      state.step3NextClicked = true;
      btnNext.click();
      log.push('✓ Auto-klik Selanjutnya Langkah 3 -> 4');
      const arrived = await waitFor(() => step4Heading() && !step3Heading(), 10000, 300);
      if (!arrived) {
        status(`Sudah klik Selanjutnya tapi Langkah 4 belum terdeteksi dalam 10 detik. Screenshot tampilan sekarang, script berhenti.\n${log.join('\n')}`, true);
        return;
      }
      log.push('✓ Sampai Langkah 4 Objek Jaminan');
      state.step4Handled = true; // watcher tidak dobel menangani
      state.step3Busy = false;
      await handleStep4(log);
    } finally {
      state.step3Busy = false;
    }
  }
  // Langkah 3: nomor+tanggal akta, verifikasi notaris auto, jangka
  // waktu, lalu Tambah Data -> modal perjanjian (berhenti sebelum Simpan).
  async function handleStep3(prevLog = []) {
    if (state.step3Busy) return;
    if (perjanjianDialog()) { await fillPerjanjianModal(prevLog); return; }
    if (perjanjianRows().length) { await handleStep3Ready(prevLog); return; }
    if (!state.rows.length) {
      status('Sampai Langkah 3 Informasi Jaminan, tapi Excel belum dimuat. Pilih file Excel Template di panel, pastikan record terpilih benar, lalu klik tombol Isi / Alt+Shift+F.', true);
      return;
    }
    const row = { ...state.rows[state.index] };
    const tglAkta = parseTanggalID(row.tgl_akta);
    const hariIni = new Date(); hariIni.setHours(23, 59, 59, 999);
    if (tglAkta && tglAkta > hariIni) {
      status(`⛔ BERHENTI sebelum mengisi Langkah 3: tanggal akta record ini ${fmtTgl(tglAkta)} adalah MASA DEPAN (hari ini ${fmtTgl(new Date())}), form menolak tanggal masa depan.\nPeriksa record terpilih di panel / tgl_akta di Excel. Form belum disentuh.`, true);
      return;
    }
    state.step3Busy = true;
    const log = [...prevLog];
    try {
      status(`Mengisi Langkah 3 untuk akta ${row.no_akta || '—'}...`);
      const noAkta = String(row.no_akta || '').replace(/[^\d]/g, '');
      if (noAkta) await setText('information_jaminan.nomor_akta_notaris', noAkta, 'Nomor Akta', log);
      else log.push('⚠ Nomor Akta: no_akta kosong di Excel, isi manual');
      if (tglAkta) await setFlatpickr('information_jaminan.tgl_akta', tglAkta, 'Tanggal Akta', log);
      else log.push(`⚠ Tanggal Akta: tgl_akta kosong/tidak terbaca di Excel ("${row.tgl_akta || ''}"), isi manual`);
      // Notaris + kedudukan auto dari akun login: JANGAN diubah,
      // hanya verifikasi + laporkan nama notarisnya di panel.
      await sleep(600);
      const namaNotaris = reactSelectValue('Nama Notaris / Kedudukan');
      if (namaNotaris) log.push(`✓ Nama Notaris / Kedudukan (auto, tidak diubah): ${namaNotaris}`);
      else log.push('⚠ Nama Notaris / Kedudukan belum terisi otomatis, periksa akun login');
      for (const label of ['Provinsi', 'Kabupaten/Kota']) {
        const v = reactSelectValue(label);
        if (v) log.push(`✓ ${label} kedudukan (auto, tidak diubah): ${v}`);
        else log.push(`⚠ ${label} kedudukan belum terisi otomatis, periksa manual`);
      }
      // Switch notaris pengganti: biarkan TIDAK.
      const switchLabel = [...document.querySelectorAll('label')]
        .find(l => /NOTARIS PENGGANTI/.test(norm(l.textContent)));
      const switchInput = switchLabel?.parentElement?.querySelector('input[type="checkbox"]')
        || document.querySelector('input[type="checkbox"].MuiSwitch-input');
      if (switchInput && switchInput.checked)
        log.push('⚠ Switch notaris pengganti dalam keadaan YA, script tidak mengubahnya — matikan manual bila tidak ada pengganti');
      else log.push('✓ Notaris pengganti: TIDAK (dibiarkan)');
      // Jangka waktu perjanjian dari Template.
      const mulai = parseTanggalID(row.tgl_jangka_waktu);
      const akhir = parseTanggalID(row.tgl_jangka_waktu_akhir);
      if (mulai) await setFlatpickr('information_jaminan.tgl_mulai_perjanjian', mulai,
        'Jangka Waktu Mulai', log);
      else log.push(`⚠ Jangka Waktu Mulai: tgl_jangka_waktu kosong/tidak terbaca di Excel ("${row.tgl_jangka_waktu || ''}"), isi manual`);
      if (akhir) await setFlatpickr('information_jaminan.tgl_akhir_perjanjian', akhir,
        'Jangka Waktu Selesai', log);
      else log.push(`⚠ Jangka Waktu Selesai: tgl_jangka_waktu_akhir kosong/tidak terbaca di Excel ("${row.tgl_jangka_waktu_akhir || ''}"), isi manual`);
      if (mulai && akhir && akhir <= mulai)
        log.push(`⚠ Jangka waktu selesai (${fmtTgl(akhir)}) tidak sesudah mulai (${fmtTgl(mulai)}) — periksa tgl_jangka_waktu_akhir di Excel (harus dari PPK)`);
      await sleep(600);
      const masalah = log.filter(l => l.startsWith('⚠') || l.startsWith('✗'));
      if (masalah.length) {
        status(`⛔ Langkah 3 berhenti sebelum Tambah Data, masih ada yang kurang:\n- ${masalah.join('\n- ')}\nPerbaiki manual, lalu klik "Tambah Data" sendiri (script akan mengisi modal perjanjian) atau klik tombol Isi lagi.\n${log.join('\n')}`, true);
        return;
      }
      const btnTambah = findButtonByText('Tambah Data');
      if (!btnTambah) {
        status(`Langkah 3 terisi tapi tombol "Tambah Data" perjanjian pokok tidak ditemukan. Klik manual, script akan mengisi modalnya.\n${log.join('\n')}`, true);
        return;
      }
      status('Langkah 3 terisi. Mengklik Tambah Data perjanjian pokok...');
      await sleep(800 + Math.random() * 1000);
      btnTambah.click();
      log.push('✓ Langkah 3: klik Tambah Data (tabel perjanjian pokok kosong)');
      const dialog = await waitFor(() => perjanjianDialog(), 8000, 300);
      if (!dialog) {
        status(`Sudah klik Tambah Data tapi modal Perjanjian Pokok belum terdeteksi. Screenshot tampilan sekarang, script berhenti.\n${log.join('\n')}`, true);
        return;
      }
      state.step3Busy = false;
      await fillPerjanjianModal(log);
    } catch (err) {
      status(`Berhenti mengisi Langkah 3 karena error: ${err.message}\n${log.join('\n')}`, true);
    } finally {
      state.step3Busy = false;
    }
  }


  // ---------- Langkah 4: Objek Jaminan (beta7) ----------
  function objekDialog() {
    return [...document.querySelectorAll('[role="dialog"], .MuiDialog-paper')]
      .find(d => visible(d) && norm(d.textContent).includes('TAMBAH JENIS OBJEK JAMINAN')) || null;
  }
  function nilaiDialog() {
    return [...document.querySelectorAll('[role="dialog"], .MuiDialog-paper')]
      .find(d => visible(d) && norm(d.textContent).includes('TAMBAH NILAI PENJAMINAN')) || null;
  }
  // Tombol + Tambah di seksi ber-heading persis headingText.
  function sectionTambahButton(headingText) {
    const head = [...document.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
      .find(el => visible(el) && norm(el.textContent) === norm(headingText));
    if (!head) return null;
    let box = head;
    for (let i = 0; i < 6 && box; i++) {
      const btn = [...box.querySelectorAll('button')]
        .find(b => !panel.contains(b) && visible(b) && norm(b.textContent).includes('TAMBAH'));
      if (btn) return btn;
      box = box.parentElement;
    }
    return null;
  }
  function sectionText(headingText) {
    const head = [...document.querySelectorAll('p, h1, h2, h3, h4, h5, h6')]
      .find(el => visible(el) && norm(el.textContent) === norm(headingText));
    if (!head) return '';
    const fs = head.closest('fieldset') || head.parentElement?.parentElement;
    return fs ? norm(fs.textContent) : '';
  }
  // Objek sudah tersimpan? Penanda: No. Rangka record tampil di halaman
  // (di luar panel/modal) atau seksi Jenis Objek berisi lebih dari
  // heading + tombol Tambah. Nilai rangka tidak pernah ditulis ke log.
  function objekAda() {
    const row = state.rows[state.index] || {};
    const rangka = norm(row['category[0][input][22]'] || row.no_rangka || '');
    if (rangka && !objekDialog()) {
      const bodyText = norm(document.body.textContent || '');
      const panelText = norm(panel.textContent || '');
      if (bodyText.includes(rangka) && !panelText.includes(rangka)) return true;
    }
    const sisa = sectionText('Jenis Objek Jaminan')
      .replace('JENIS OBJEK JAMINAN', '').replace(/\+?\s*TAMBAH/g, '').trim();
    return sisa.length > 10 && !sisa.includes('BELUM ADA');
  }
  function nilaiKosong() {
    return [...document.querySelectorAll('p, div, span')]
      .some(el => visible(el) && norm(el.textContent).includes('BELUM ADA DATA NILAI PENJAMINAN'));
  }
  // Isi modal Tambah Jenis Objek Jaminan, BERHENTI sebelum Simpan.
  async function fillObjekModal(prevLog = []) {
    if (state.objekBusy) return;
    const dialog = objekDialog();
    if (!dialog) return;
    if (!state.rows.length) {
      status('Modal Jenis Objek Jaminan terbuka tapi Excel belum dimuat. Pilih file Excel Template di panel, lalu klik tombol Isi / Alt+Shift+F.', true);
      return;
    }
    const row = { ...state.rows[state.index] };
    state.objekBusy = true;
    const log = [...prevLog];
    try {
      status('Mengisi modal Tambah Jenis Objek Jaminan...');
      await setSelectIfNeeded('object_jaminan.kategori_obyek', 'obyek_berseri_nomor',
        'Kategori Objek OBJEK BERSERIAL NOMOR', log);
      await sleep(600); // opsi sub kategori bisa dimuat ulang sistem
      // Sub kategori: default Roda Dua (FIF motor). Roda Empat hanya
      // bila Template menyebutnya eksplisit; header category select
      // lama kosong di Template, jadi tidak dipakai menebak.
      const semuaNilai = norm(Object.values(row).join(' '));
      const rodaEmpat = /RODA EMPAT|KENDARAAN RODA 4/.test(semuaNilai);
      await setSelectIfNeeded('object_jaminan.id_jenis_kategori_obyek',
        rodaEmpat ? '2' : '1',
        rodaEmpat ? 'Sub Kategori Kendaraan Roda Empat (dari Template)'
                  : 'Sub Kategori Kendaraan Roda Dua (default FIF motor)', log);
      await setText('object_jaminan.value_jenis_kategori.0.value',
        row['category[0][input][13]'] || row.merk || row.merek, 'Merk', log);
      await setText('object_jaminan.value_jenis_kategori.1.value',
        row['category[0][input][14]'] || row.tipe, 'Tipe', log);
      // Rangka/mesin APA ADANYA dari Template, tidak diedit/dinormalisasi
      // (mengeditnya membuat pendaftaran jadi WFA, bukan RCE).
      await setText('object_jaminan.value_jenis_kategori.2.value',
        row['category[0][input][22]'] || row.no_rangka, 'No. Rangka (apa adanya)', log);
      await setText('object_jaminan.value_jenis_kategori.3.value',
        row['category[0][input][23]'] || row.no_mesin, 'No. Mesin (apa adanya)', log);
      // Bukti Objek: uraian "1 Unit ..." dari ~a/bukti_kepemilikan
      // (pola script lama). "MASIH DALAM PROSES"/kosong = tidak dikarang.
      let bukti = String(row['category[0][input][~a]'] || row.bukti_kepemilikan ||
        row.merk_model_ppk || row.model_kendaraan || row.bukti_obyek || '').trim();
      if (/masih dalam proses/i.test(bukti)) bukti = '';
      if (bukti && !/^1\s*unit\b/i.test(bukti)) bukti = `1 Unit ${bukti}`;
      if (bukti) await setText('object_jaminan.value_jenis_kategori.4.value',
        bukti, 'Bukti Objek', log);
      else log.push('⚠ Bukti Objek: category[0][input][~a]/bukti_kepemilikan kosong atau "MASIH DALAM PROSES" di Excel, isi manual uraian "1 Unit ..."');
      await setKursRupiah(log, dialog, 'Mata Uang');
      // Nilai KURS disabled, dibiarkan sistem (Rupiah harusnya jadi 1).
      await sleep(800);
      const kursEl = byId('object_jaminan.nilai_kurs');
      const kursNow = String(kursEl?.value ?? '').replace(/[^\d]/g, '');
      if (kursNow && kursNow !== '0') log.push(`✓ Nilai KURS: ${kursEl.value} (sistem, tidak diubah)`);
      else log.push('⚠ Nilai KURS masih 0/kosong dari sistem setelah Mata Uang dipilih, periksa manual sebelum Simpan');
      // Jumlah Nilai = harga barang/produk (~b). BUKAN nilai
      // penjaminan, BUKAN pokok pembiayaan.
      const harga = String(row['category[0][input][~b]'] || row.harga_barang ||
        row.harga_produk || '').replace(/[^\d]/g, '');
      if (harga && harga !== '0') await setText('object_jaminan.nilai_nominal',
        harga, 'Jumlah Nilai (harga barang/produk ~b)', log);
      else log.push('⚠ Jumlah Nilai: category[0][input][~b] (harga barang) kosong/0 di Excel, isi manual');
      const sebutanOk = await waitFor(() =>
        String(byId('object_jaminan.sebutan_nominal_display')?.value ?? '').trim() || null,
        8000, 300);
      if (sebutanOk) log.push('✓ Sebutan Nominal terisi otomatis dari sistem');
      else log.push('⚠ Sebutan Nominal belum terisi otomatis, periksa Mata Uang + Jumlah Nilai');
      await sleep(600);
      const kurang = [];
      for (const [id, label] of [
        ['object_jaminan.kategori_obyek', 'Kategori Objek'],
        ['object_jaminan.id_jenis_kategori_obyek', 'Sub Kategori Objek'],
        ['object_jaminan.value_jenis_kategori.0.value', 'Merk'],
        ['object_jaminan.value_jenis_kategori.1.value', 'Tipe'],
        ['object_jaminan.value_jenis_kategori.2.value', 'No. Rangka'],
        ['object_jaminan.value_jenis_kategori.3.value', 'No. Mesin'],
        ['object_jaminan.value_jenis_kategori.4.value', 'Bukti Objek'],
        ['object_jaminan.nilai_kurs', 'Nilai KURS'],
        ['object_jaminan.nilai_nominal', 'Jumlah Nilai'],
        ['object_jaminan.sebutan_nominal_display', 'Sebutan Nominal'],
      ]) {
        const el = byId(id);
        const v = String(el?.value ?? '').trim();
        if (!el || !v || v === '0' || v === '0,00') kurang.push(`wajib kosong: ${label}`);
        else if (el.getAttribute('aria-invalid') === 'true' || el.classList.contains('is-invalid'))
          kurang.push(`tidak valid: ${label}`);
      }
      if (!/RUPIAH|IDR/.test(norm(reactSelectValue('Mata Uang', dialog))))
        kurang.push('wajib belum terpilih: Mata Uang IDR');
      const errors = [...dialog.querySelectorAll('.invalid-feedback')]
        .filter(el => visible(el) && el.textContent.trim())
        .map(el => el.textContent.trim());
      if (errors.length) kurang.push(`error form: ${[...new Set(errors)].join('; ')}`);
      const btnSimpan = [...dialog.querySelectorAll('button')]
        .find(b => norm(b.textContent).includes('SIMPAN'));
      if (btnSimpan && btnSimpan.disabled) kurang.push('tombol Simpan masih disabled (form belum valid)');
      const masalah = log.filter(l => l.startsWith('⚠') || l.startsWith('✗'));
      state.objekHandled = true;
      if (kurang.length || masalah.length) {
        status(`⛔ Modal objek jaminan berhenti sebelum Simpan, masih ada yang kurang:\n- ${[...kurang, ...masalah].join('\n- ')}\nPerbaiki manual, lalu klik Simpan sendiri.\n${log.join('\n')}`, true);
        return;
      }
      if (await autoSimpanModal(dialog, 'objek jaminan', log, objekDialog)) return;
      status(`Modal objek jaminan lengkap dan Simpan aktif. Auto-Simpan modal MATI — periksa Merk/Tipe/Rangka/Mesin apa adanya, lalu klik "Simpan" SENDIRI.\nSetelah tersimpan, script klik + Tambah Nilai Penjaminan dan mengisi modalnya. S&K dicentang script hanya setelah PNBP terverifikasi cocok.\n${log.join('\n')}`);
    } catch (err) {
      state.objekHandled = true;
      status(`Berhenti mengisi modal objek jaminan karena error: ${err.message}\n${log.join('\n')}`, true);
    } finally {
      state.objekBusy = false;
    }
  }
  // Parse angka rupiah tampilan form: "Rp 50.000" -> 50000,
  // "Rp 17.229.640,00" -> 17229640, "0,00" -> 0. Null bila tidak ada angka.
  function parseRupiah(v) {
    let t = String(v ?? '').replace(/rp\.?/ig, '').replace(/\s/g, '');
    if (!/\d/.test(t)) return null;
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
    else t = t.replace(/[^\d,.-]/g, '').replace(',', '.');
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  const fmtRp = n => 'Rp' + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  // Isi modal Tambah Nilai Penjaminan, BERHENTI sebelum Simpan.
  // Nilai Nominal = nilai penjaminan Template: jaminan_fidusia[]
  // (mapping terkonfirmasi script lama), fallback nilai_penjaminan.
  // BUKAN pokok_dasar, BUKAN harga barang ~b, BUKAN header penjaminan
  // (di script lama header itu diisi pokok pembiayaan).
  async function fillNilaiModal(prevLog = []) {
    if (state.nilaiBusy) return;
    const dialog = nilaiDialog();
    if (!dialog) return;
    if (!state.rows.length) {
      status('Modal Nilai Penjaminan terbuka tapi Excel belum dimuat. Pilih file Excel Template di panel, lalu klik tombol Isi / Alt+Shift+F.', true);
      return;
    }
    const row = { ...state.rows[state.index] };
    state.nilaiBusy = true;
    const log = [...prevLog];
    try {
      status('Mengisi modal Tambah Nilai Penjaminan...');
      await setKursRupiah(log, dialog, 'KURS');
      // Nilai KURS disabled, dibiarkan sistem (Rupiah harusnya jadi 1).
      await sleep(800);
      const kursEl = byId('object_jaminan.nilai_penjamin_nilai_kurs');
      const kursNow = String(kursEl?.value ?? '').replace(/[^\d]/g, '');
      if (kursNow && kursNow !== '0') log.push(`✓ Nilai KURS: ${kursEl.value} (sistem, tidak diubah)`);
      else log.push('⚠ Nilai KURS masih 0/kosong dari sistem setelah KURS dipilih, periksa manual sebelum Simpan');
      const nominalRaw = row['jaminan_fidusia[]'] || row.nilai_penjaminan || '';
      const nominal = String(nominalRaw).replace(/[^\d]/g, '');
      if (nominal && nominal !== '0') await setText('object_jaminan.nilai_penjamin_nominal',
        nominal, `Nilai Nominal (nilai penjaminan ${row['jaminan_fidusia[]'] ? 'jaminan_fidusia[]' : 'nilai_penjaminan'})`, log);
      else log.push('⚠ Nilai Nominal: jaminan_fidusia[]/nilai_penjaminan kosong/0 di Excel, isi manual nilai penjaminan (bukan pokok, bukan harga barang)');
      // Nominal Rupiah + Sebutan Nominal auto dari sistem: tunggu,
      // lalu verifikasi Nominal Rupiah sama dengan nominal yang diisi.
      const autoOk = await waitFor(() => {
        const rp = parseRupiah(byId('object_jaminan.nilai_penjamin_nominal_rupiah')?.value ?? '');
        const tb = String(byId('object_jaminan.nilai_penjamin_terbilang_nominal')?.value ?? '').trim();
        return rp && rp > 0 && tb ? { rp, tb } : null;
      }, 8000, 300);
      if (autoOk) {
        log.push('✓ Nominal Rupiah + Sebutan Nominal terisi otomatis dari sistem');
        if (nominal && nominal !== '0' && Math.round(autoOk.rp) !== Number(nominal))
          log.push('⚠ Nominal Rupiah dari sistem TIDAK sama dengan Nilai Nominal yang diisi, periksa KURS + nominal sebelum Simpan');
        else if (nominal && nominal !== '0')
          log.push('✓ Nominal Rupiah sama dengan Nilai Nominal');
      } else log.push('⚠ Nominal Rupiah/Sebutan Nominal belum terisi otomatis, periksa KURS + Nilai Nominal');
      await sleep(600);
      const kurang = [];
      for (const [id, label] of [
        ['object_jaminan.nilai_penjamin_nilai_kurs', 'Nilai KURS'],
        ['object_jaminan.nilai_penjamin_nominal', 'Nilai Nominal'],
        ['object_jaminan.nilai_penjamin_nominal_rupiah', 'Nominal Rupiah'],
        ['object_jaminan.nilai_penjamin_terbilang_nominal', 'Sebutan Nominal'],
      ]) {
        const el = byId(id);
        const v = String(el?.value ?? '').trim();
        if (!el || !v || v === '0' || v === '0,00') kurang.push(`wajib kosong: ${label}`);
        else if (el.getAttribute('aria-invalid') === 'true' || el.classList.contains('is-invalid'))
          kurang.push(`tidak valid: ${label}`);
      }
      if (!/RUPIAH|IDR/.test(norm(reactSelectValue('KURS', dialog))))
        kurang.push('wajib belum terpilih: KURS IDR');
      const errors = [...dialog.querySelectorAll('.invalid-feedback')]
        .filter(el => visible(el) && el.textContent.trim())
        .map(el => el.textContent.trim());
      if (errors.length) kurang.push(`error form: ${[...new Set(errors)].join('; ')}`);
      const btnSimpan = [...dialog.querySelectorAll('button')]
        .find(b => norm(b.textContent).includes('SIMPAN'));
      if (btnSimpan && btnSimpan.disabled) kurang.push('tombol Simpan masih disabled (form belum valid)');
      const masalah = log.filter(l => l.startsWith('⚠') || l.startsWith('✗'));
      state.nilaiHandled = true;
      if (kurang.length || masalah.length) {
        status(`⛔ Modal nilai penjaminan berhenti sebelum Simpan, masih ada yang kurang:\n- ${[...kurang, ...masalah].join('\n- ')}\nPerbaiki manual, lalu klik Simpan sendiri.\n${log.join('\n')}`, true);
        return;
      }
      if (await autoSimpanModal(dialog, 'nilai penjaminan', log, nilaiDialog)) return;
      status(`Modal nilai penjaminan lengkap dan Simpan aktif. Auto-Simpan modal MATI — periksa, lalu klik "Simpan" SENDIRI.\nSetelah tersimpan, script membaca Total Nilai Penjaminan + Harga Voucher dan memverifikasi PNBP. ${$('#ahuAutoNext').checked ? 'PNBP cocok + tanpa error: script centang S&K sendiri lalu klik Selanjutnya ke Langkah 5' : 'Auto mati: centang S&K + klik Selanjutnya manual'}.\n${log.join('\n')}`);
    } catch (err) {
      state.nilaiHandled = true;
      status(`Berhenti mengisi modal nilai penjaminan karena error: ${err.message}\n${log.join('\n')}`, true);
    } finally {
      state.nilaiBusy = false;
    }
  }
  // Baca Total Nilai Penjaminan + Harga Voucher + Kategori tarif dari
  // halaman Langkah 4 (label <p> + nilai <h5>/<h6> di kotak yang sama;
  // kategori = input disabled di bawah labelnya).
  function bacaNilaiHalaman() {
    const cariNilai = label => {
      const el = [...document.querySelectorAll('p, span, div')]
        .find(e => visible(e) && norm(e.textContent) === norm(label));
      if (!el) return null;
      let box = el;
      for (let i = 0; i < 4 && box; i++) {
        const h = [...box.querySelectorAll('h5, h6')]
          .find(x => visible(x) && x.textContent.trim());
        if (h) return h.textContent.trim();
        box = box.parentElement;
      }
      return null;
    };
    const katLabel = [...document.querySelectorAll('label')]
      .find(l => visible(l) && norm(l.textContent).startsWith('KATEGORI NILAI PENJAMINAN'));
    const katBox = katLabel?.parentElement;
    const kategori = katBox ? String(katBox.querySelector('input')?.value ?? '').trim() : '';
    const totalTeks = cariNilai('Total Nilai Penjaminan');
    const voucherTeks = cariNilai('Harga Voucher');
    return { total: parseRupiah(totalTeks), totalTeks,
             voucher: parseRupiah(voucherTeks), voucherTeks, kategori };
  }
  function skCheckbox() {
    const lab = [...document.querySelectorAll('label')]
      .find(l => visible(l) && norm(l.textContent).includes('SAYA SETUJU DENGAN SYARAT'));
    return lab ? lab.querySelector('input[type="checkbox"]') : null;
  }
  // Objek + nilai penjaminan sudah tersimpan: verifikasi Total vs
  // Harga Voucher (PNBP). Voucher cocok + tanpa error form + Auto
  // ON -> script centang S&K sendiri (izin Imam 22-12-2026), jeda
  // hitung mundur 1-2,5 dtk (Auto OFF = batal), klik Selanjutnya
  // ke Langkah 5, BERHENTI di sana (tidak klik Preview/Selanjutnya).
  function formErrorsVisible() {
    const errs = [...document.querySelectorAll('.invalid-feedback')]
      .filter(el => visible(el) && !panel.contains(el) && el.textContent.trim())
      .map(el => el.textContent.trim());
    const invalid = [...document.querySelectorAll('input, select, textarea')]
      .filter(el => visible(el) && !panel.contains(el)
        && (el.getAttribute('aria-invalid') === 'true' || el.classList.contains('is-invalid')));
    if (invalid.length) errs.push(`${invalid.length} field ditandai tidak valid`);
    return [...new Set(errs)];
  }
  async function handleStep4Ready(prevLog = []) {
    if (state.step4ReadyBusy || state.step4NextClicked || nilaiDialog() || objekDialog()) return;
    const { total, totalTeks, voucher, voucherTeks, kategori } = bacaNilaiHalaman();
    const sk = skCheckbox();
    const skChecked = !!(sk && sk.checked);
    // Dedup laporan: hanya lapor ulang bila keadaan berubah.
    const key = [total, voucher, voucherTeks, skChecked, $('#ahuAutoNext').checked].join('|');
    const log = [...prevLog];
    if (total === null || total <= 0) {
      if (state.step4ReadyKey !== 'total:' + totalTeks) {
        state.step4ReadyKey = 'total:' + totalTeks;
        status(`Objek dan nilai penjaminan terdeteksi ada, tapi Total Nilai Penjaminan belum terbaca (${totalTeks || 'tidak ditemukan'}). Periksa halaman, script berhenti.\n${log.join('\n')}`, true);
      }
      return;
    }
    log.push(`✓ Total Nilai Penjaminan di halaman: ${fmtRp(total)}`);
    if (kategori) log.push(`✓ Kategori Nilai Penjaminan (auto sistem): ${kategori}`);
    if (voucher === null) {
      if (state.step4ReadyKey !== 'voucher:' + voucherTeks) {
        state.step4ReadyKey = 'voucher:' + voucherTeks;
        status(`Total Nilai Penjaminan ${fmtRp(total)}, tapi Harga Voucher belum terbaca (${voucherTeks || 'tidak ditemukan'}). Menunggu sistem memuat tarif...\n${log.join('\n')}`);
      }
      return; // watcher mencoba lagi begitu voucher tampil angka
    }
    log.push(`✓ Harga Voucher di halaman: ${fmtRp(voucher)}`);
    // Aturan PNBP: <Rp25jt = Rp50rb, >=Rp25jt = Rp75rb. Tepat Rp25jt:
    // kategori tarif halaman yang jadi patokan (kategori 1 "sampai
    // dengan Rp25.000.000"), dilaporkan apa adanya.
    const tepatBatas = total === 25000000;
    const harap = total < 25000000 ? 50000 : 75000;
    const cocok = tepatBatas ? (voucher === 50000 || voucher === 75000)
                             : voucher === harap;
    if (tepatBatas)
      log.push(`ℹ Total tepat Rp25.000.000 (batas kategori): Harga Voucher halaman ${fmtRp(voucher)} dijadikan patokan sesuai kategori tarif sistem.`);
    if (!cocok) {
      if (state.step4ReadyKey !== key) {
        state.step4ReadyKey = key;
        status(`⛔ BERHENTI: Harga Voucher ${fmtRp(voucher)} TIDAK cocok dengan aturan PNBP untuk Total Nilai Penjaminan ${fmtRp(total)} (harusnya ${fmtRp(harap)}: di bawah Rp25jt Rp50.000, Rp25jt ke atas Rp75.000).\nJangan lanjut dulu — periksa nilai penjaminan/kategori tarifnya. Script tidak auto-Selanjutnya.\n${log.join('\n')}`, true);
      }
      return;
    }
    if (!tepatBatas) log.push(`✓ Harga Voucher cocok aturan PNBP (${fmtRp(harap)})`);
    // Ada error form -> JANGAN centang S&K, berhenti kasih alasan.
    const formErrs = formErrorsVisible();
    if (formErrs.length) {
      if (state.step4ReadyKey !== 'err:' + key) {
        state.step4ReadyKey = 'err:' + key;
        status(`⛔ BERHENTI: PNBP cocok tapi masih ada error form (${formErrs.join('; ')}). S&K TIDAK dicentang script. Perbaiki dulu, script lanjut sendiri begitu error bersih.\n${log.join('\n')}`, true);
      }
      return;
    }
    if (!sk) {
      if (state.step4ReadyKey !== 'nosk:' + key) {
        state.step4ReadyKey = 'nosk:' + key;
        status(`⛔ BERHENTI: checkbox "Saya setuju dengan syarat & ketentuan" tidak ditemukan di halaman. Centang + klik Selanjutnya manual.\n${log.join('\n')}`, true);
      }
      return;
    }
    if (!$('#ahuAutoNext').checked) {
      if (state.step4ReadyKey !== key) {
        state.step4ReadyKey = key;
        status(`Objek + nilai penjaminan tersimpan dan voucher cocok. Auto Selanjutnya MATI — script tidak centang S&K; centang "Saya setuju dengan syarat & ketentuan" + klik "Selanjutnya" manual ke Langkah 5, atau nyalakan Auto Selanjutnya.\n${log.join('\n')}`);
      }
      return;
    }
    // Dibatalkan user saat hitung mundur (Auto dimatikan/S&K dilepas):
    // jangan centang ulang sendiri untuk record yang sama.
    if (state.step4ReadyKey === 'sk-cancelled:' + key) return;
    state.step4ReadyBusy = true;
    try {
      const btnNext = findButtonByText('Selanjutnya');
      if (!btnNext || btnNext.disabled) {
        status(`Langkah 4 lengkap + PNBP cocok tapi tombol Selanjutnya ${btnNext ? 'masih disabled' : 'tidak ditemukan'}. S&K tidak dicentang, klik manual.\n${log.join('\n')}`, true);
        return;
      }
      // Centang S&K sendiri (izin Imam 22-12-2026) — hanya sampai di
      // sini setelah PNBP cocok + tanpa error form + Auto ON.
      if (!sk.checked) {
        if (sk.disabled) {
          status(`⛔ BERHENTI: checkbox S&K masih disabled. Centang + klik Selanjutnya manual.\n${log.join('\n')}`, true);
          return;
        }
        sk.click();
        await sleep(400);
        if (!skCheckbox()?.checked) { // React kadang butuh klik label
          const lab = sk.closest('label');
          if (lab) lab.click();
          await sleep(400);
        }
        if (!skCheckbox()?.checked) {
          status(`⛔ BERHENTI: script gagal mencentang S&K (checkbox tidak berubah). Centang + klik Selanjutnya manual.\n${log.join('\n')}`, true);
          return;
        }
        log.push('✓ Syarat & ketentuan dicentang script (PNBP cocok, izin Imam 22-12-2026)');
      } else {
        log.push('✓ Syarat & ketentuan sudah dicentang');
      }
      // Jeda manusiawi 1-2,5 dtk dgn hitung mundur di panel;
      // Auto OFF / S&K dilepas / modal terbuka / error muncul = batal.
      const jedaMs = 1000 + Math.random() * 1500;
      const t0 = Date.now();
      let batal = '';
      while (Date.now() - t0 < jedaMs) {
        const sisa = Math.max(0, (jedaMs - (Date.now() - t0)) / 1000);
        status(`S&K dicentang. Klik Selanjutnya ke Langkah 5 dalam ${sisa.toFixed(1).replace('.', ',')} detik — matikan "Auto Selanjutnya" untuk membatalkan.\n${log.join('\n')}`);
        await sleep(250);
        if (!$('#ahuAutoNext').checked) { batal = 'Auto Selanjutnya dimatikan'; break; }
        if (!skCheckbox()?.checked) { batal = 'centang S&K dilepas'; break; }
        if (nilaiDialog() || objekDialog()) { batal = 'modal terbuka'; break; }
        if (formErrorsVisible().length) { batal = 'error form muncul'; break; }
      }
      if (batal) {
        state.step4ReadyKey = 'sk-cancelled:' + [total, voucher, voucherTeks, !!(skCheckbox()?.checked), $('#ahuAutoNext').checked].join('|');
        status(`Auto Selanjutnya dibatalkan (${batal}). S&K ${skCheckbox()?.checked ? 'sudah dicentang' : 'belum dicentang'} — klik "Selanjutnya" sendiri bila sudah periksa.\n${log.join('\n')}`, true);
        return;
      }
      const btnNext2 = findButtonByText('Selanjutnya');
      if (!btnNext2 || btnNext2.disabled) {
        status(`S&K dicentang tapi tombol Selanjutnya ${btnNext2 ? 'disabled' : 'tidak ditemukan'}. Klik manual.\n${log.join('\n')}`, true);
        return;
      }
      state.step4NextClicked = true;
      btnNext2.click();
      log.push('✓ Auto-klik Selanjutnya Langkah 4 -> 5');
      status(`Sudah klik Selanjutnya, menunggu Langkah 5 Konfirmasi Data tampil...\n${log.join('\n')}`);
      // Timeout panjang + cek berkala ciri halaman konfirmasi.
      const arrived = await waitFor(() => step5Page(), 30000, 400);
      if (!arrived) {
        if (step4Heading()) {
          state.step4NextClicked = false; // boleh dicoba lagi watcher
          state.step4ReadyKey = 'sk-cancelled:' + [total, voucher, voucherTeks, true, $('#ahuAutoNext').checked].join('|');
          status(`Sudah klik Selanjutnya tapi masih di Langkah 4 setelah 30 detik. Periksa pesan/error di halaman, lalu klik Selanjutnya manual. Script berhenti.\n${log.join('\n')}`, true);
        } else {
          status(`Sudah klik Selanjutnya, halaman sudah berubah tapi ciri Langkah 5 belum terbaca. Periksa tampilan sekarang, script berhenti (tidak klik apa pun lagi).\n${log.join('\n')}`);
        }
        return;
      }
      state.step5Notified = false;
      handleStep5(log);
    } finally {
      state.step4ReadyBusy = false;
    }
  }
  // Langkah 4: objek belum ada -> + Tambah Jenis Objek -> isi modal.
  // Objek sudah ada + nilai penjaminan kosong -> + Tambah Nilai
  // Penjaminan -> isi modalnya. Keduanya ada -> verifikasi voucher
  // + centang S&K & Selanjutnya ke Langkah 5 (handleStep4Ready).
  async function handleStep4(prevLog = []) {
    if (state.step4Busy) return;
    if (objekDialog()) { await fillObjekModal(prevLog); return; }
    if (nilaiDialog()) { await fillNilaiModal(prevLog); return; }
    if (!state.rows.length) {
      status('Sampai Langkah 4 Objek Jaminan, tapi Excel belum dimuat. Pilih file Excel Template di panel, pastikan record terpilih benar, lalu klik tombol Isi / Alt+Shift+F.', true);
      return;
    }
    state.step4Busy = true;
    const log = [...prevLog];
    try {
      if (!objekAda()) {
        const btn = sectionTambahButton('Jenis Objek Jaminan');
        if (!btn) {
          status(`Langkah 4 terdeteksi tapi tombol + Tambah Jenis Objek Jaminan tidak ditemukan. Klik manual, script akan mengisi modalnya.\n${log.join('\n')}`, true);
          return;
        }
        status('Langkah 4: objek belum ada, mengklik + Tambah Jenis Objek Jaminan...');
        await sleep(800 + Math.random() * 1000);
        btn.click();
        log.push('✓ Langkah 4: klik + Tambah Jenis Objek Jaminan');
        const dialog = await waitFor(() => objekDialog(), 8000, 300);
        if (!dialog) {
          status(`Sudah klik + Tambah tapi modal Jenis Objek Jaminan belum terdeteksi. Screenshot tampilan sekarang, script berhenti.\n${log.join('\n')}`, true);
          return;
        }
        state.step4Busy = false;
        await fillObjekModal(log);
        return;
      }
      log.push('✓ Objek jaminan sudah ada di Langkah 4');
      if (nilaiKosong()) {
        const btn = sectionTambahButton('Nilai Penjaminan');
        if (!btn) {
          status(`Objek sudah ada tapi tombol + Tambah Nilai Penjaminan tidak ditemukan. Klik manual, script akan mengisi modalnya.\n${log.join('\n')}`, true);
          return;
        }
        status('Objek tersimpan. Mengklik + Tambah Nilai Penjaminan...');
        await sleep(800 + Math.random() * 1000);
        state.nilaiClicked = true;
        btn.click();
        log.push('✓ Langkah 4: klik + Tambah Nilai Penjaminan');
        const dialog = await waitFor(() => nilaiDialog(), 8000, 300);
        if (!dialog) {
          status(`Sudah klik + Tambah Nilai Penjaminan tapi modal belum terdeteksi. Screenshot tampilan sekarang, script berhenti.\n${log.join('\n')}`, true);
          return;
        }
        state.step4Busy = false;
        await fillNilaiModal(log);
        return;
      }
      state.step4Busy = false;
      await handleStep4Ready(log);
      return;
    } catch (err) {
      status(`Berhenti di Langkah 4 karena error: ${err.message}\n${log.join('\n')}`, true);
    } finally {
      state.step4Busy = false;
    }
  }

  // ---------- Isi Langkah 1 ----------
  async function fillStep1() {
    if (nilaiDialog()) { state.nilaiHandled = false; await fillNilaiModal([]); return; }
    if (objekDialog()) { state.objekHandled = false; await fillObjekModal([]); return; }
    if (step5Page()) { state.step5Notified = false; handleStep5([]); return; }
    if (step4Heading()) { state.step4Handled = true; await handleStep4([]); return; }
    if (perjanjianDialog()) { state.perjanjianHandled = false; await fillPerjanjianModal([]); return; }
    if (penerimaDialog()) { state.modalHandled = false; await fillPenerimaModal([]); return; }
    if (step2Heading()) { resetStep2Flags(); state.step2Handled = true; await handleStep2([]); return; }
    if (step3Heading()) { state.step3Handled = true; await handleStep3([]); return; }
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
      if (jenis === 'Produktif') {
        // Sub penggunaan opsional: nilai Template bila ada, default Usaha Mikro.
        // Tidak boleh memblokir auto-Selanjutnya sendirian.
        const subRaw = norm(row.pengguna_produktif || row.jenis_sub_penggunaan ||
          row.sub_penggunaan || row.jenis_penggunaan_sub || row.sub_jenis_penggunaan || '');
        const sub = subRaw.includes('KECIL') ? 'usaha_kecil'
          : subRaw.includes('MENENGAH') ? 'usaha_menengah'
          : subRaw.includes('LAIN') ? 'lainnya'
          : 'usaha_mikro';
        const subLabel = { usaha_mikro: 'Usaha Mikro', usaha_kecil: 'Usaha Kecil',
          usaha_menengah: 'Usaha Menengah', lainnya: 'Usaha Lainnya' }[sub];
        const subEl = await waitFor(() => byId('identity_pemberi.pengguna_produktif'), 5000);
        if (subEl && [...subEl.options].some(o => o.value === sub)) {
          subEl.focus(); setNative(subEl, sub); subEl.blur();
          log.push(`✓ Jenis Sub Penggunaan: ${subLabel}${subRaw ? ' (dari Template)' : ' (default)'}`);
          await jeda();
        } else {
          log.push(`ℹ Jenis Sub Penggunaan: opsional, tidak terpilih otomatis (${subLabel}), lanjut`);
        }
      }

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
      state.index = 0; resetStep2Flags(); state.fileName = file.name;
      buildBatches(); populateBatchSelect();
      $('#ahuFileInfo').textContent = `${file.name} · sheet ${sheetName} · ${state.rows.length} record · ${state.headers.length} kolom · ${state.batches.length} batch`;
      status(`Excel dimuat: ${state.rows.length} record (sheet ${sheetName}). Buka form Pendaftaran, lalu klik "Isi Langkah 1".`);
      update();
    } catch (err) {
      state.rows = []; state.batches = []; state.batchKey = ''; populateBatchSelect(); update();
      status(`Gagal membaca Excel: ${err.message}`, true);
    }
  });
  $('#ahuFill').addEventListener('click', fillStep1);
  $('#ahuPrev').addEventListener('click', () => goToRecord(-1));
  $('#ahuNext').addEventListener('click', () => goToRecord(1));
  $('#ahuBatch').addEventListener('change', () => {
    state.batchKey = $('#ahuBatch').value;
    const idxs = batchIndices();
    if (!idxs.length) { update(); return; }
    state.index = idxs[0]; resetStep2Flags(); update();
    const b = state.batches.find(x => x.key === state.batchKey);
    status(b ? `Batch ${b.label} dipilih (${b.indices.length} record). Record pertama batch ini sudah dipilih.` : `Semua record dipilih (${state.rows.length} record).`);
  });
  $('#ahuJumpBtn').addEventListener('click', jumpToRecord);
  $('#ahuJump').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); jumpToRecord(); } });
  // Pantau Langkah 2 + modal penerima:
  // - modal terbuka & belum ditangani -> isi modal FIF (retry otomatis
  //   begitu email/HP penerima panel valid);
  // - modal tertutup -> reset, kedatangan berikutnya ditangani lagi;
  // - tiba Langkah 2 tabel kosong -> klik + Tambah lalu isi modal;
  // - tabel berisi FIF (user sudah Simpan) -> auto-Selanjutnya ke 3.

  // ---------- Langkah 6: bukti pemesanan voucher, berhenti saja (beta25, download dihandle terpisah) ----------
  function buktiPage() {
    const t = norm(document.body.innerText || '');
    if (!t.includes('BUKTI PEMESANAN NOMOR VOUCHER')) return null;
    const btn = [...document.querySelectorAll('button')].find(b => norm(b.textContent).includes('DOWNLOAD BUKTI'));
    return { btn: btn || null, text: document.body.innerText || '' };
  }
  function buktiField(text, label) {
    const lines = text.split('\n').map(x => x.trim()).filter(Boolean);
    const i = lines.findIndex(x => norm(x) === norm(label));
    return i >= 0 && lines[i + 1] ? lines[i + 1] : '';
  }
  function handleStep6Bukti() {
    const page = buktiPage();
    if (!page) return;
    const kode = buktiField(page.text, 'KODE VOUCHER').replace(/\D/g, '');
    const key = kode || `record-${state.index}`;
    if (state.buktiDone.has(key)) return;
    state.buktiDone.add(key);
    const tagihan = buktiField(page.text, 'TAGIHAN');
    const statusBayar = buktiField(page.text, 'STATUS');
    const expired = buktiField(page.text, 'TANGGAL EXPIRED');
    const info = [tagihan && `Tagihan ${tagihan}`, statusBayar && `Status ${statusBayar}`, expired && `Expired ${expired}`].filter(Boolean).join(' · ');
    status(`Langkah 6 bukti pemesanan tampil. ${info}. Bukti pemesanan dihandle terpisah di Daftar Pendaftaran (sama seperti download sertifikat). Script berhenti di sini, tidak klik apa pun — silakan bayar + klik Selesai manual, lalu Next record.`);
  }
  // ---------- Popup Sukses modal Langkah 2-4 (beta24) ----------
  // Setelah Simpan modal penerima/perjanjian/objek/nilai, web menampilkan
  // popup "Sukses - ... berhasil ditambahkan/disimpan" tombol OK yang
  // menutupi modal/alur berikutnya. Script klik OK sendiri jeda manusiawi.
  // HANYA popup sukses: Perhatian/Peringatan/error/gagal tidak disentuh
  // (keputusan user), kecuali Pilih Jenis Badan Hukum (beta23, retry PT).
  const popupSuksesHandled = new WeakSet();
  function popupSukses() {
    const kandidat = [...document.querySelectorAll('.swal2-popup, [role="alertdialog"], [role="dialog"]')]
      .filter(el => visible(el) && !panel.contains(el))
      .map(el => ({ el, teks: norm(el.textContent) }))
      .filter(({ teks }) => teks.includes('SUKSES')
        && /BERHASIL (DITAMBAHKAN|DISIMPAN)/.test(teks)
        && !/(PERHATIAN|PERINGATAN|GAGAL|ERROR|PENDAFTARAN|PEMBAYARAN|VOUCHER|SERTIFIKAT)/.test(teks))
      .sort((a, b) => a.teks.length - b.teks.length); // elemen popup terkecil dulu
    for (const { el, teks } of kandidat) {
      const ok = [...el.querySelectorAll('button')]
        .find(b => visible(b) && !b.disabled && norm(b.textContent) === 'OK');
      if (ok) return { pop: el, ok, teks };
    }
    return null;
  }
  async function handlePopupSukses() {
    const awal = popupSukses();
    if (!awal || state.popupSuksesBusy || popupSuksesHandled.has(awal.pop)) return;
    state.popupSuksesBusy = true;
    popupSuksesHandled.add(awal.pop);
    const pesan = awal.teks.replace(/^SUKSES\s*/, '').slice(0, 120);
    const jedaMs = 800 + Math.random() * 700; // 0,8-1,5 dtk
    status(`Popup Sukses tampil (${pesan}). Script klik OK dalam ${(jedaMs / 1000).toFixed(1).replace('.', ',')} detik, lalu alur lanjut sendiri.`);
    await sleep(jedaMs);
    const kini = popupSukses();
    if (kini && kini.pop === awal.pop) {
      kini.ok.click();
      const hilang = await waitFor(() => !popupSukses(), 5000, 250);
      if (hilang) status(`✓ Popup Sukses di-OK: ${pesan}. Alur lanjut otomatis.`);
      else status(`⚠ Popup Sukses sudah diklik OK tapi belum hilang: ${pesan}. Klik OK manual ya, alur lanjut setelah popup tertutup.`, true);
    }
    state.popupSuksesBusy = false;
  }
  setInterval(() => {
    if (popupSukses()) { handlePopupSukses(); return; }
    if (buktiPage()) { handleStep6Bukti(); return; }
    if (step5Page()) { handleStep5([]); return; }
    state.step5Notified = false;
    const dialog = penerimaDialog();
    if (!dialog) state.modalHandled = false;
    else if (!state.modalBusy && (!state.modalHandled
      || (sinyalFifModal(dialog).fif
          && (!(byId('identity_penerima.email')?.value || '').trim()
              || !(byId('identity_penerima.no_tlpon')?.value || '').trim()
              || !(byId('identity_penerima.nama_kantor')?.value || '').trim())))) {
      const v = panelPenerimaValid();
      if (v.emailOk && v.hpOk) fillPenerimaModal([]);
      else if (!state.modalWarned) { state.modalWarned = true; fillPenerimaModal([]); }
      return;
    }
    if (dialog) return;
    state.modalWarned = false;
    const pDialog = perjanjianDialog();
    if (!pDialog) state.perjanjianHandled = false;
    else if (!state.perjanjianBusy && !state.perjanjianHandled) { fillPerjanjianModal([]); return; }
    if (pDialog) return;
    const oDialog = objekDialog();
    if (!oDialog) state.objekHandled = false;
    else if (!state.objekBusy && !state.objekHandled) { fillObjekModal([]); return; }
    if (oDialog) return;
    const nDialog = nilaiDialog();
    if (!nDialog) state.nilaiHandled = false;
    else if (!state.nilaiBusy && !state.nilaiHandled) { fillNilaiModal([]); return; }
    if (nDialog) return;
    if (step4Heading()) {
      if (state.busy || state.step4Busy || state.objekBusy || state.nilaiBusy) return;
      if (objekAda() && !nilaiKosong()) {
        // Objek + nilai tersimpan: verifikasi PNBP, centang S&K, ke Langkah 5.
        if (!state.step4NextClicked) handleStep4Ready([]);
      } else if (objekAda() && nilaiKosong() && !state.nilaiClicked) {
        state.step4Handled = true;
        handleStep4([]);
      } else if (!state.step4Handled) {
        state.step4Handled = true;
        handleStep4([]);
      }
      return;
    }
    state.step4Handled = false;
    state.nilaiClicked = false;
    state.step4ReadyKey = '';
    state.step4NextClicked = false;
    if (step3Heading()) {
      if (state.busy || state.step3Busy) return;
      if (perjanjianRows().length) {
        if (!state.step3NextClicked) handleStep3Ready([]);
      } else if (!state.step3Handled) {
        state.step3Handled = true;
        handleStep3([]);
      }
      return;
    }
    state.step3Handled = false;
    state.step3NextClicked = false;
    state.step3ReadyNotified = false;
    if (!step2Heading()) { resetStep2Flags(); return; }
    if (state.busy || state.step2Busy) return;
    const names = penerimaNames();
    if (names.some(n => norm(n).includes('FEDERAL INTERNATIONAL FINANCE'))) {
      if (!state.step2NextClicked) handleStep2Ready([]);
    } else if (!state.step2Handled) {
      state.step2Handled = true;
      handleStep2([]);
    }
  }, 1000);
  document.addEventListener('keydown', e => {
    if (e.altKey && e.shiftKey && e.code === 'KeyF') { e.preventDefault(); fillStep1(); return; }
    // Shortcut lama Alt+A/S/D/F (tangan kiri), kecuali fokus di pemilih file.
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const t = e.target;
    if (t && t.tagName === 'INPUT' && t.type === 'file') return;
    const k = String(e.key || '').toLowerCase();
    if (k === 's') { e.preventDefault(); if (!$('#ahuFill').disabled) fillStep1(); }
    else if (k === 'd') { e.preventDefault(); if (!$('#ahuNext').disabled) goToRecord(1); }
    else if (k === 'a') { e.preventDefault(); if (!$('#ahuPrev').disabled) goToRecord(-1); }
    else if (k === 'f') { e.preventDefault(); const j = $('#ahuJump'); j.focus(); j.select(); }
  });
  update();
})();
