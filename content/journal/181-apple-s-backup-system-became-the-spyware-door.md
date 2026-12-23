---
id: "181"
date: "23 DEC 2026"
tag: "CYBERSECURITY / ZERO-DAY"
category: "CYBERSECURITY"
title: "Apple's Backup System Became the Spyware Door"
excerpt: "Apple patched CVE-2026-145459, a MobileBackup zero-day that let a crafted SQLite database run arbitrary code on iPhone and iPad — and says it may already have been used in extremely sophisticated targeted attacks."
source: "BleepingComputer"
url: "https://www.bleepingcomputer.com/news/security/apple-patches-mobilebackup-zero-day-flaw-exploited-in-attacks/"
tags: ["Apple", "iOS 27.3.1", "MobileBackup", "CVE-2026-145459", "zero-day", "SQLite", "Citizen Lab"]
hashtags: ["#Apple", "#iOS", "#Cybersecurity", "#ZeroDay", "#Infosec"]
---

Apple merilis iOS 27.3.1 dan iPadOS 27.3.1 untuk menambal celah zero-day di MobileBackup, framework internal yang menangani pembuatan, pengelolaan, dan pemulihan backup di iPhone dan iPad. Kerentanan yang dilacak sebagai CVE-2026-145459 ini berakar pada kelemahan SQL injection yang ditemukan Maddie Stone dari OpenAI dan Bill Marczak dari Citizen Lab: memproses database SQLite yang dibuat khusus dapat berujung pada eksekusi kode sembarang di perangkat. Perbaikannya terdengar sederhana tapi masuk akal — Apple membatasi folder tempat database SQLite boleh diproses selama backup, menutup jalur bagi database berbahaya untuk menyelinap ke komponen yang punya hak istimewa. Apple sendiri menyatakan mengetahui laporan bahwa celah ini mungkin telah dieksploitasi dalam serangan yang sangat canggih terhadap individu tertentu pada versi iOS sebelum 27.3, frasa yang dalam bahasa Apple biasanya berarti operasi spyware tertarget, bukan serangan massal.

Cakupan perangkatnya luas: iPhone 11 ke atas, iPad Pro 12,9 inci generasi ke-4 dan iPad Pro 11 inci generasi ke-2 ke atas, iPad Air generasi ke-4, iPad generasi ke-9, dan iPad mini generasi ke-6 ke atas. Ini zero-day ketiga yang dieksploitasi di dunia nyata dan ditambal Apple tahun ini, setelah celah eksekusi kode di dyld pada Februari (CVE-2026-20700) dan bug out-of-bounds write di CoreGraphics pada September (CVE-2026-86950), keduanya juga dipakai dalam serangan tertarget. Polanya konsisten: penyerang tingkat negara atau vendor spyware komersial tidak menyerang semua orang, mereka membakar celah mahal hanya untuk target bernilai tinggi, dan publik baru tahu setelah patch keluar. Nama Citizen Lab di kredit penemuan memperkuat dugaan itu, karena lab tersebut memang menghabiskan waktunya membongkar kampanye spyware terhadap jurnalis, aktivis, dan pembela HAM.

Pandangan PMA: jangan tunggu jadi target untuk update. Frasa "serangan tertarget" sering membuat pengguna biasa merasa aman, padahal begitu patch dirilis, detail celahnya mulai bisa direkayasa balik dan risiko menyebar ke penyerang yang jauh kurang canggih. MobileBackup juga pengingat bahwa permukaan serangan iPhone bukan cuma Safari dan iMessage — komponen latar yang tidak pernah dilihat pengguna, seperti sistem backup, sama berharganya bagi penyerang karena berjalan dengan hak istimewa dan memproses data dari luar. Buat siapa pun yang memegang iPhone atau iPad, tindakannya konkret dan murah: buka Pengaturan, masuk ke Umum, lalu Pembaruan Perangkat Lunak, dan pasang 27.3.1 hari ini juga. Buat yang pekerjaannya sensitif — jurnalis, pengacara, aktivis — pertimbangkan juga Lockdown Mode, karena zero-day berikutnya tidak akan mengumumkan dirinya sebelum dipakai.
