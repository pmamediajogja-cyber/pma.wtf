---
id: "154"
date: "08 DEC 2026"
tag: "BUILD / TECH / DATABASE"
category: "BUILD / TECH"
title: "SQLite 3.55.0 Fights AI Bug Reports With AI Agents"
excerpt: "SQLite 3.55.0 is the first release built with AI agents in the loop: after 600+ AI-generated bug reports flooded in over two months, the project now lets agents suggest patches — reviewed and committed only by humans — while adding DoS hardening, CLI scripting, and faster integrity checks."
source: "SQLite"
url: "https://sqlite.org/draft/news.html"
tags: ["SQLite", "SQLite 3.55.0", "AI-assisted development", "database", "bug reports", "open source"]
hashtags: ["#SQLite", "#Database", "#AI", "#OpenSource", "#DevTools"]
---

SQLite pada 7 Desember merilis versi 3.55.0, dan rilis ini menandai garis batas yang tidak akan kembali: 3.54.1 adalah rilis terakhir SQLite yang seluruh kodenya ditulis manusia. Sejak pertengahan Oktober, proyek ini dibanjiri laporan bug yang dihasilkan AI — lebih dari 600 laporan hanya dalam dua bulan sejak 3.54.0 — dan satu-satunya cara mengimbangi banjir itu, kata tim SQLite, adalah melawan api dengan api: agen AI kini ikut menyarankan patch, yang kemudian ditinjau dan biasanya dimodifikasi oleh developer manusia sebelum di-commit. Agen tidak punya hak commit; semua check-in tetap dilakukan manusia, dengan standar yang mereka tetapkan sendiri: "Kamu seharusnya tidak bisa membedakan mana kode yang ditulis manusia dan mana yang berasal dari agen."

Sebagian besar dari 600+ bug itu ternyata tidak berbahaya dan sangat aneh — hal-hal yang tidak akan pernah terpikir oleh programmer manusia, seperti fungsi abs(X) yang tidak mengubah -0.0 menjadi +0.0, atau stack overflow kalau seseorang membuat rantai 4.000 generated column bersarang dalam satu tabel. Tapi sebagian kecil cukup serius hingga tim SQLite menyarankan upgrade, terutama bagi aplikasi yang menerima teks SQL atau file database yang tidak tervalidasi. Di luar perbaikan bug, 3.55.0 membawa limit baru SQLITE_LIMIT_CTES untuk mengeraskan sistem dari serangan DoS lewat input SQL jahat, perintah kondisional .if/.elseif/.else/.endif di CLI, sekitar 10.000 baris tes CLI baru, penanganan JSON untuk integer raksasa, PRAGMA integrity_check yang kini mendeteksi entri berlebih di partial index, dan batas default memory-mapped database yang naik ke 64 GiB. Total churn-nya besar: sekitar 28.200 baris skrip tes, 9.200 baris dokumentasi, dan 5.500 baris kode inti.

Pandangan PMA: ini momen yang layak dicatat bukan karena fiturnya, melainkan karena kejujurannya. SQLite tidak berpura-pura AI tidak ada, juga tidak menyerahkan kunci ke AI — mereka menulis aturannya di depan umum: agen mengusulkan, manusia memutuskan, dan kualitas kode harus tidak bisa dibedakan. Itu standar yang sehat, dan jauh lebih masuk akal daripada dua kubu ekstrem yang biasa kita dengar: menolak AI mentah-mentah, atau membiarkannya commit sendiri. Pelajaran praktisnya untuk builder: kalau proyek sekecil dan setua SQLite saja akhirnya butuh agen untuk menahan banjir laporan bug, maka workflow review manusia bukan lagi "nice to have" — itu satu-satunya pagar yang tersisa. Dan buat pengguna biasa, pesannya sederhana: upgrade saja, karena rilis yang lahir dari 600 laporan bug kemungkinan besar adalah SQLite paling bersih yang pernah ada.
