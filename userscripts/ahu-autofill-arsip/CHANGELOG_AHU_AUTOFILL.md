# AHU Fidusia Autofill v3 — Changelog & Dokumentasi

Userscript untuk web baru AHU Fidusia **layanan.ahu.go.id/fidusia** (pengganti fidusia.ahu.go.id, tutup 18 Des 2026).
Versi final saat ini: **v3.11.2-beta29** (22 Des 2026, live-tested bagus), file utama `userscripts/ahu-autofill.user.js`.
Semua versi beta diarsipkan di folder ini (`ahu-autofill-arsip/`) untuk dokumentasi.

Install: https://raw.githubusercontent.com/pmamediajogja-cyber/pma.wtf/rebuild-v2/userscripts/ahu-autofill.user.js

## Fitur final beta29

- Baca Excel Template (.xlsx, sheet DATA_FIDUSIA), pilih **batch REQ** (kolom `request`), record urut **nomor akta menaik** di dalam batch, Prev/Next + Loncat (No. Akta / #record), shortcut Alt+A/S/D/F.
- Panel ringkas: Batch, No. Akta, Tgl. Akta, Nama, No. Kontrak + email fallback pemberi. Panel bisa digeser/diskala/minimize, posisi tersimpan, hilang dari hasil print.
- **Langkah 1 Pemberi**: isi dari Template, email pemberi dari Template (kosong pakai fallback panel), HP pemberi dari Template, alamat pendek dilengkapi nama kelurahan, klik ikon NIK untuk verifikasi Dukcapil, Jenis Penggunaan Produktif sub default Usaha Mikro. Auto-Selanjutnya hanya bila lengkap + valid + Dukcapil VALID.
- **Langkah 2 Penerima**: tabel kosong script klik **+ Tambah** sendiri, isi modal korporasi **cepat** jeda singkat (Korporasi → Korporasi Indonesia → Lembaga Keuangan Bukan Bank → PT), lalu field Nama **langsung diketikkan/dicarikan PT FEDERAL INTERNATIONAL FINANCE** oleh script dan **berhenti menunggu user klik opsi itu**. Begitu **NPWP keluar** terisi otomatis (tanda pilihan benar), script lanjut sendiri isi email/telepon FIF tertanam + Nama Kantor Cabang Yogyakarta, Auto-Simpan modal, auto-Selanjutnya. Tabel sudah ada FIF = langsung Selanjutnya, tidak dobel.
- **Langkah 3 Informasi Jaminan**: nomor/tanggal akta, jangka waktu, modal Perjanjian Pokok (Perjanjian Pembiayaan Konsumen, nomor kontrak, tanggal, KURS IDR, nominal pokok), Auto-Simpan modal.
- **Langkah 4 Objek Jaminan**: modal objek berserial nomor kendaraan roda dua (merk/tipe/rangka/mesin apa adanya, bukti objek, nilai = harga barang), modal Nilai Penjaminan (KURS IDR, nominal nilai penjaminan), verifikasi Total + Harga Voucher PNBP (<Rp25jt Rp50.000, ≥Rp25jt Rp75.000).
- Popup **Sukses** tiap Simpan modal otomatis di-OK script. Popup peringatan/error tidak disentuh.
- **S&K dicentang script** setelah PNBP cocok + tanpa error (izin Imam 22 Des 2026), hitung mundur, lalu klik Selanjutnya ke **Langkah 5 Konfirmasi Data dan berhenti**.
- **Langkah 6 Pembayaran**: script berhenti, tidak download bukti pemesanan (dihandle terpisah di Daftar Pendaftaran, sama seperti download sertifikat), tidak bayar.

## Batasan (tidak pernah dilakukan script)

- Tidak klik Preview/Selanjutnya di Langkah 5, tidak submit final, tidak bayar voucher — itu klik user.
- Tidak mengklik opsi nama PT Federal sendiri — script mengetikkan pencariannya, user yang klik opsinya, script menunggu NPWP keluar sebagai tanda pilihan benar.
- Tidak mengedit nomor rangka/mesin.
- Auto-Simpan modal + Auto-Selanjutnya bisa dimatikan lewat toggle panel.

## Alur pakai singkat

1. Install Tampermonkey, install script dari link raw di atas, matikan/hapus versi lama (jangan dua versi aktif).
2. Login layanan.ahu.go.id akun notaris yang benar → Pendaftaran → Mulai Pendaftaran.
3. Panel: pilih file Template.xlsx, pilih batch REQ, isi email fallback pemberi.
4. Klik **Isi record (Alt+S)**, ikuti panel. Jenis-jenis penerima terisi otomatis cepat; pas panel minta, klik opsi PT FEDERAL INTERNATIONAL FINANCE yang sudah diketikkan/dicarikan script, tunggu NPWP keluar, script lanjut sendiri.
5. Sampai Langkah 5: periksa, klik Selanjutnya manual, bayar voucher manual, Selesai, lalu **Next (Alt+D)** record berikutnya.

## Riwayat versi

### 21 Des 2026 — pemetaan form baru
- **beta1 v3.0.0** — Langkah 1 Pemberi saja dari Excel Template.
- **beta2 v3.0.1** — email wajib fallback panel benar-benar dipakai, verifikasi Dukcapil klik ikon NIK.
- **beta3 v3.0.2** — alamat pendek dilengkapi nama desa/kelurahan saja.
- **beta4 v3.1.0** — Auto-Selanjutnya bersyarat (lengkap+valid+Dukcapil VALID), Langkah 2 klik +Tambah.
- **beta5 v3.2.0** — modal penerima FIF otomatis sampai sebelum Simpan.
- **beta6 v3.3.0** — Langkah 3 + modal Perjanjian Pokok.
- **beta7 v3.4.0** — Langkah 4 modal Jenis Objek Jaminan.
- **beta8 v3.5.0** — modal Nilai Penjaminan + verifikasi PNBP. Terbukti Langkah 1–5.

### 22 Des 2026 — live akun Totalis, batch Desember 192–214
- **beta9 v3.6.0** — email/telepon penerima FIF tertanam di script.
- **beta10 v3.7.0** — panel adopsi script lama: batch REQ terkunci, Loncat, shortcut Alt+A/S/D/F, salin FEDERAL INTER, drag+skala panel.
- **beta11 v3.7.1** — KURS dicari IDR dulu (label form IDR, bukan Rupiah).
- **beta12 v3.8.0** — Auto-Simpan modal (toggle, default ON, hanya bila lengkap+valid).
- **beta13 v3.8.1** — Langkah 2 andal: tabel kosong klik +Tambah sendiri, sudah ada FIF langsung Selanjutnya.
- **beta14 v3.8.2** — ringkasan panel disederhanakan (batch, no akta, tgl akta, nama, no kontrak).
- **beta15 v3.8.3** — panel hanya tampil email fallback pemberi.
- **beta16 v3.8.4** — catatan shortcut + menu Format Excel dihilangkan dari panel.
- **beta17 v3.8.5** — urutan batch nomor akta menaik (load terendah dulu).
- **beta18 v3.8.6** — nama PT Federal diklik user, script menunggu lalu lanjut.
- **beta19 v3.9.0** — (sementara) auto-download bukti Tahap 6.
- **beta20 v3.9.1** — panel hilang dari hasil print/PDF.
- **beta21 v3.9.2** — Produktif sub default Usaha Mikro, tidak memblokir auto-Selanjutnya.
- **beta22 v3.9.3** — deteksi klik nama FIF multi-sinyal, Tahap 2 tidak berhenti di tengah.
- **beta23 v3.9.4** — modal penerima diperlambat, popup "Pilih Jenis Badan Hukum" dihandle + retry pelan.
- **beta24 v3.9.5** — popup Sukses semua modal auto-OK.
- **beta25 v3.9.6** — fungsi download bukti Tahap 6 dihilangkan (handle terpisah di Daftar Pendaftaran).
- **beta26 v3.10.0** — S&K dicentang script + Selanjutnya otomatis, deteksi Langkah 5 diperbaiki, berhenti di Konfirmasi Data.
- **beta27 v3.11.0** — percobaan script memilih nama PT Federal sendiri (ketik FEDERAL INTER, klik opsi persis).
- **beta28 v3.11.1** — perbaikan pencarian nama: tanpa Escape (Escape ikut menutup modal), tunggu opsi async lebih sabar, modal tidak ditutup script.
- **beta29 v3.11.2** — alur final live-tested bagus: pemilihan jenis-jenis penerima dipercepat jeda singkat, script langsung mengetikkan/mencarikan PT FEDERAL INTERNATIONAL FINANCE di field Nama, user klik opsinya, NPWP keluar = script lanjut sendiri.

### AHU Download Sertifikat v2 (arsip pendamping)
- **beta1–beta7 v2.0.0** (21 Des 2026) — download sertifikat di Daftar Fidusia halaman Sertifikat Terbit, pencarian hanya nomor sertifikat, Download 10 di Layar + Next + progress bar (beta7). Belum tes live 1 halaman saat diarsipkan.
