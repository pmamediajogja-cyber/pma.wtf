---
id: "156"
date: "09 DEC 2026"
tag: "CYBERSECURITY / PATCH TUESDAY"
category: "CYBERSECURITY"
title: "Microsoft's Biggest Patch Tuesday Ever: 1,541 Flaws, Four Zero-Days"
excerpt: "Microsoft's December 2026 Patch Tuesday is the largest in its history — 1,541 vulnerabilities, 105 of them Critical — including two zero-days already exploited in attacks and a .NET flaw that needs only one HTTP request to own an IIS server."
source: "BleepingComputer"
url: "https://www.bleepingcomputer.com/news/microsoft/microsoft-december-2026-patch-tuesday-fixes-1-541-flaws-four-zero-days/"
tags: ["Microsoft", "Patch Tuesday", "zero-day", "Exchange Server", "CVE-2026-145693", "NemesIIS", "vulnerability"]
hashtags: ["#Microsoft", "#PatchTuesday", "#ZeroDay", "#Cybersecurity", "#Exchange"]
---

Microsoft menutup tahun 2026 dengan Patch Tuesday terbesar dalam sejarahnya: update keamanan 8 Desember memperbaiki 1.541 kerentanan, termasuk 105 yang berstatus Critical — 78 di antaranya remote code execution. Dari total itu, 736 berada di produk Windows. Angka ini belum termasuk 548 kerentanan lain yang sudah diperbaiki Microsoft lebih awal di bulan yang sama, dan menurut BleepingComputer, lonjakan ini didorong pemakaian AI untuk menemukan sekaligus menambal celah di produk-produk Microsoft. Ini juga Patch Tuesday terakhir sebelum sebagian besar tim IT masuk masa holiday change freeze — jadi jendela untuk menambal sebelum liburan praktis tinggal sekarang.

Empat zero-day jadi sorotan utama. Dua sudah dieksploitasi: CVE-2026-145693, celah cross-site scripting di Outlook on the web pada Exchange Server on-premises (CVSS 9.3), yang diungkap Microsoft pada 6 Desember setelah serangan terdeteksi dan masuk katalog CISA KEV sehari kemudian — satu email jebakan cukup untuk menjalankan skrip di sesi webmail korban; serta CVE-2026-139934 di Azure API Management Classic (CVSS 9.8), yang dipakai menyerang organisasi di Norwegia termasuk Equinor dan Skagerak Energi untuk mencuri kredensial API, dan sudah diperbaiki Microsoft di sisi layanan sejak 19 November sehingga pelanggan wajib memutar ulang secret mereka. Dua lainnya sudah diungkap publik sebelum patch tiba: CVE-2026-20961 di Entra Connect Sync — serangan "Syncjacking" yang bisa mengubah akses Active Directory lokal menjadi admin cloud (CVSS 7.2) — dan CVE-2026-135312 di Windows Narrator (CVSS 6.8). Di luar keempatnya, admin juga diminta memprioritaskan CVE-2026-142748, celah RCE di .NET Framework berjuluk "NemesIIS": penyerang tanpa autentikasi bisa mengeksekusi kode di server IIS dengan ASP.NET hanya lewat satu request HTTP, dan celah ini menyerang Windows Server 2012 sampai 2025.

Pandangan PMA: Patch Tuesday sebesar ini bukan kabar baik atau buruk — itu cermin. Microsoft makin cepat menemukan celah (dengan bantuan AI), tapi penyerang juga makin cepat memakainya, dan dua zero-day yang sudah dieksploitasi sebelum patch tiba adalah buktinya. Yang paling berbahaya di sini bukan angka 1.541-nya, melainkan detail kecilnya: Exchange 2016 dan 2019 tidak akan mendapat patch sama sekali, secret Azure yang dicuri tidak sembuh hanya karena layanannya diperbaiki, dan NemesIIS menyerang server IIS yang mungkin sudah bertahun-tahun tidak disentuh siapa pun. Jadi pesan praktisnya tiga: patch sekarang sebelum freeze liburan, putar ulang kredensial API kalau memakai APIM Classic, dan cek apakah masih ada Exchange lama atau IIS tua yang diam-diam jadi pintu masuk. Patch Tuesday terbesar dalam sejarah tidak berguna kalau yang menambal justru menunda.
