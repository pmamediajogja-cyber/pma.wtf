---
id: "139"
date: "29 NOV 2026"
tag: "CYBERSECURITY / ZERO-DAY"
category: "CYBERSECURITY"
title: "Cacti Zero-Day Turns Four Requests Into a Server Shell"
excerpt: "An unpatched zero-day in Cacti lets anyone with guest access run commands on the monitoring server in just four HTTP requests — no login, no phishing, no CVE yet — and the fix so far exists only as merged commits waiting for version 1.2.32."
source: "The Hacker News"
url: "https://thehackernews.com/2026/11/unpatched-cacti-zero-day-enables-rce-in.html"
tags: ["Cacti", "4HTTP2SHELL", "zero-day", "SQL injection", "RCE", "network monitoring", "guest account"]
hashtags: ["#Cacti", "#ZeroDay", "#4HTTP2SHELL", "#CyberSecurity", "#RCE"]
---

Peneliti dengan alias "ek0ms savi0r" merilis proof-of-concept 4HTTP2SHELL pada 26 November 2026 — sebuah zero-day di Cacti Core 1.2.31 yang mengubah empat HTTP request anonim menjadi eksekusi perintah di server. Syaratnya cuma satu: akun guest sedang aktif. Rantai serangannya memanfaatkan celah yang nyaris komikal: tamu bisa menulis teks non-numerik ke pengaturan "preview_graphs_per_page" lewat auth_profile.php, nilai itu lalu menjadi SQL injection orde kedua yang mengubah baris di tabel poller, dan endpoint graph_realtime.php melempar nilai tersimpan itu ke fungsi PHP popen() tanpa sanitasi apa pun. "No login. No valid API key. No phishing. Just four HTTP requests against the default guest surface," kata peneliti itu. Saat berita ini terbit, celah tersebut belum punya nomor CVE, dan per 27 November belum ada laporan eksploitasi di alam liar — tapi PoC-nya sudah publik dan bisa diotomasi siapa saja.

Yang membuat celah ini lebih berbahaya dari sekadar RCE biasa adalah posisi Cacti di jaringan. Server monitoring menyimpan kredensial dan detail koneksi router, switch, dan server di seluruh infrastruktur — jadi sekali server Cacti jebol, penyerang mendapat titik pivot ke semua perangkat yang diawasi. Lebih parah lagi, penyerang bisa mengubah tabel poller untuk membungkam alert, sehingga korban tidak hanya dibobol tapi juga dibuat buta terhadap serangan itu sendiri. Kabar baiknya, mitigasi daruratnya sederhana: matikan akun guest (yang memang nonaktif secara default sejak Cacti 0.8.7), batasi akses ke antarmuka web, dan periksa entri poller dari nilai perintah yang mencurigakan. Maintainer Cacti sudah me-merge patch ke semua branch aktif — 1.2.31, 1.2.x, dan develop — dengan fix resmi menyusul di rilis 1.2.32; peneliti Md. Amdadul Bari Imad juga tercatat menemukan celah SQL injection yang sama secara independen pada 19 November (GHSA-5x85-g4vc-gq53).

Pandangan PMA: inilah harga dari fitur "tamu" yang diaktifkan "sementara" untuk layar dinding atau kontraktor lalu dilupakan bertahun-tahun — sebuah tombol kenyamanan yang ternyata membuka shell. Pelajarannya bukan cuma soal Cacti: server monitoring adalah target paling berharga di jaringan karena ia memegang kunci semua perangkat lain, dan justru server seperti inilah yang paling sering dibiarkan dengan setelan lama. Patch-nya sudah ada di branch tapi belum jadi rilis, jadi jangan menunggu 1.2.32 sambil berharap tidak ada yang mengetuk: cek sekarang apakah guest account di Cacti kalian aktif, dan kalau ya, matikan malam ini juga — empat request itu terlalu murah untuk sebuah jaringan.
