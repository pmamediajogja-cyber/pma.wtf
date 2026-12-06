---
id: "151"
date: "06 DEC 2026"
tag: "CYBERSECURITY / ZERO-DAY"
category: "CYBERSECURITY"
title: "Acronis Patches Backup Plugin Zero-Day Already Under Attack"
excerpt: "Acronis rushed out emergency patches for a high-severity flaw in its Backup plugin for cPanel & WHM after spotting limited, targeted exploitation in the wild — the second zero-day in the plugin in three months, and CISA has already added it to the KEV catalog."
source: "SecurityWeek"
url: "https://www.securityweek.com/another-acronis-backup-plugin-zero-day-exploited-in-attacks/"
tags: ["Acronis", "CVE-2026-87887", "zero-day", "cPanel", "CISA KEV", "backup security", "vulnerability"]
hashtags: ["#Acronis", "#ZeroDay", "#Cybersecurity", "#CVE", "#CISA"]
---

Acronis pada Kamis merilis patch darurat untuk celah keamanan parah di Backup plugin untuk cPanel & WHM, setelah celah itu terbukti sudah dieksploitasi di alam liar sebagai zero-day. Celah yang dilacak sebagai CVE-2026-87887 dengan skor CVSS 7.5 ini adalah masalah improper authorization yang bisa membuat penyerang jarak jauh tanpa akun membaca informasi sensitif — tanpa interaksi pengguna dan dengan kompleksitas serangan yang rendah. Acronis belum membagikan detail teknis celahnya, tapi eksploitasinya sendiri sudah terkonfirmasi: "limited, targeted attacks" terhadap deployment plugin tersebut.

Patch tersedia di Backup plugin versi 1.9.3.1031 dan Backup extension untuk Plesk versi 1.8.12.659 untuk Linux. Yang agak janggal: pengguna di rilis 1.9.4 sampai build 1.9.4.1022 masih menunggu patch mereka sendiri — Acronis menyarankan mereka downgrade ke 1.9.3 supaya bisa segera memasang perbaikan. Di hari yang sama, CISA memasukkan CVE ini ke katalog Known Exploited Vulnerabilities (KEV) dan memerintahkan instansi federal menambalnya sebelum 17 Desember. Ini zero-day kedua di plugin yang sama dalam tiga bulan — September lalu Acronis menambal CVE-2026-87886, celah insecure file permissions yang berujung privilege escalation lokal dan juga sudah dieksploitasi. Acronis juga meminta pengguna memeriksa perubahan tak terduga pada protection plan dan perintah tak dikenal di Backup Options, tanda penyerang mungkin sudah bermain lebih jauh dari sekadar membaca data.

Pandangan PMA: yang bikin celah ini berbahaya bukan skornya — 7.5 itu "cuma" high — melainkan posisinya. Plugin backup duduk tepat di atas data paling berharga di server: backup itu sendiri. Sekali penyerang bisa membaca lewat celah otorisasi, yang bocor bukan satu file, melainkan arsip lengkap yang biasanya berisi kredensial, database, dan email. Dan pola Acronis yang dua kali kena zero-day di plugin yang sama dalam tiga bulan adalah peringatan buat siapa pun yang mengandalkan satu vendor backup tanpa rencana cadangan: patch itu wajib, tapi jangan tunggu pengumuman berikutnya untuk mulai mengecek apakah backup-mu sendiri masih utuh dan belum disentuh orang lain.
