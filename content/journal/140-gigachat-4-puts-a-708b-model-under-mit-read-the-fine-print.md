---
id: "140"
date: "30 NOV 2026"
tag: "AI & TECHNOLOGY / OPEN WEIGHTS"
category: "AI & TECHNOLOGY"
title: "GigaChat 4 Puts a 708B Model Under MIT — Read the Fine Print"
excerpt: "Sber's GigaChat 4 is a 708-billion-parameter open-weight model with a one-million-token context and an MIT license on the flagship — but its own benchmark table shows a 39-point coding gap to DeepSeek, the 708B needs 16 H100 GPUs to run, and the bank behind it sits under US blocking sanctions."
source: "Tech Times"
url: "https://www.techtimes.com/articles/331654/20261127/sber-releases-gigachat-4-1m-token-window-lists-35-coding-test-where-deepseek-gets-74.htm"
tags: ["GigaChat 4", "Sber", "open weights", "MIT license", "708B", "1M context", "DeepSWE"]
hashtags: ["#GigaChat4", "#OpenWeights", "#MIT", "#AI", "#LLM"]
---

Sber, bank terbesar Rusia yang dikendalikan negara, merilis GigaChat 4 pada Kamis, 26 November 2026 di konferensi AI Journey di Moskow — dua model open-weight sekaligus: flagship 708 miliar parameter dan adiknya yang 37 miliar, keduanya dengan jendela konteks 1.048.576 token. Yang bikin rilis ini langsung jadi bahan obrolan adalah lisensinya: model 708B dilepas di bawah lisensi MIT, bebas dipakai komersial, sementara model 37B justru memakai Noncommercial License for Individuals 1.0 yang melarang pemakaian oleh perusahaan, universitas, dan lembaga pemerintah. Bobotnya sudah tersedia di Hugging Face di bawah organisasi ai-sage, lengkap dengan technical report di GitHub.

Secara teknis, GigaChat 4 adalah eksperimen arsitektur yang ambisius. Dari 64 layer model 708B, 48 layer memakai Gated DeltaNet — linear attention yang memampatkan riwayat ke memori berukuran tetap — dan 16 layer sisanya memakai sparse attention yang hanya membaca maksimal 2.048 posisi per token, sekitar 0,2% dari prompt satu juta token. Hanya 41 miliar dari 708 miliar parameter yang aktif per token, lewat 8 dari 256 routed expert plus satu shared expert. Angka benchmark-nya, semuanya laporan Sber sendiri dan belum terverifikasi independen, bercampur: SWE-bench Verified 80,89% dan Terminal-Bench 2.1 69,66% di mode reasoning, tapi DeepSWE cuma 35,40% — tertinggal 39 poin dari DeepSeek V4.1 Flash yang 74,34%. Model ini justru memimpin di function calling (BFCL v4 79,55%) dan instruction following (IFBench 80,33%).

Pandangan PMA: GigaChat 4 adalah pengingat bahwa "open" dan "bisa dipakai" adalah dua hal yang berbeda. Lisensi MIT di model 708B memang langka di skala ini, tapi tagihan hardwarenya tidak main-main — 16 GPU H100 80GB untuk menjalankan versi FP8 — dan Sber sendiri mengakui tabel perbandingannya tidak sepenuhnya setara antar model, sementara Sberbank berada di bawah sanksi blokir AS. Yang paling menarik justru kejujuran tabelnya: Sber mempublikasikan skor jeleknya sendiri di DeepSWE berdampingan dengan skor bagusnya, sesuatu yang jarang dilakukan lab lain. Pelajaran praktisnya: jangan menilai model dari angka konteks satu juta token atau dari lisensinya saja — uji retrieval di panjang dokumenmu sendiri, hitung biaya serving-nya, dan cek urusan hukumnya sebelum mengunduh. Model sebesar ini bukan untuk semua orang, dan Sber tampaknya tahu itu.
