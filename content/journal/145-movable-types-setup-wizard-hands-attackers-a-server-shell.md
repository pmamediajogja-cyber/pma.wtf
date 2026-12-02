---
id: "145"
date: "02 DEC 2026"
tag: "CYBERSECURITY / VULNERABILITY"
category: "CYBERSECURITY"
title: "Movable Type's Setup Wizard Hands Attackers a Server Shell"
excerpt: "Six Apart rushed out emergency fixes on December 1 after confirming attackers are already exploiting a critical command-injection flaw in Movable Type's installation wizard — an unauthenticated bug that turns a forgotten setup script into full server access, affecting every version since 3.3."
source: "SecurityOnline.info"
url: "https://securityonline.info/cve-2026-125615-movable-type-rce-vulnerability/"
tags: ["Movable Type", "CVE-2026-125615", "Six Apart", "mt-wizard.cgi", "command injection", "RCE", "JVN"]
hashtags: ["#MovableType", "#CVE", "#RCE", "#CyberSecurity", "#ZeroDay"]
---

Six Apart merilis perbaikan darurat pada 1 Desember 2026 untuk celah kritis di Movable Type, CVE-2026-125615 dengan skor CVSS 9.8 — dan alasannya bukan sekadar skor: vendor mengonfirmasi serangan yang mengeksploitasi celah ini sudah terjadi di dunia nyata. Bug-nya ada di `mt-wizard.cgi`, skrip setup instalasi yang seharusnya hanya dipakai sekali saat pertama memasang CMS, tapi di banyak server tetap bisa diakses publik bertahun-tahun setelahnya. Lewat satu request yang dibuat khusus ke skrip itu, penyerang tanpa login bisa menjalankan perintah sistem operasi apa pun di server — tanpa kredensial, tanpa interaksi pengguna.

Jangkauannya yang membuat kasus ini berat: semua versi Movable Type dari 3.3 ke atas rentan, termasuk versi-versi yang sudah lama end-of-life dan tidak akan pernah menerima patch. Versi yang masih didukung harus naik ke 9.3.2, 9.0.12, atau 8.8.8 (Premium ke 2.20 untuk lini MT8), sementara pengguna Movable Type Cloud sudah diperbaiki otomatis oleh Six Apart — bahkan yang mematikan auto-update. Japan Vulnerability Notes (JVN#73624238) ikut mengonfirmasi skor kritis yang sama, dan sampai artikel ini ditulis belum ada kode exploit publik — tapi dengan serangan yang sudah terkonfirmasi, menunggu bukan strategi.

Pandangan PMA: ini pelajaran klasik yang tidak pernah basi — file setup yang tertinggal di server adalah pintu belakang yang kamu pasang sendiri. `mt-wizard.cgi` bukan fitur, melainkan sisa instalasi, dan celah ini membuktikan kenapa setiap deployment harus punya langkah "hapus installer setelah selesai" yang tidak bisa dinegosiasikan. Kalau kamu tidak bisa patch hari ini, ikuti saran vendor yang paling jujur: hapus saja file-nya sekarang, lalu cek access log untuk panggilan aneh ke `mt-wizard.cgi` — karena kalau penyerang sudah sempat masuk, patch tidak lagi cukup, yang dibutuhkan adalah investigasi.
