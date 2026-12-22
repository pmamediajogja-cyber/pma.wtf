---
id: "179"
date: "22 DEC 2026"
tag: "BUILD / TECH / AOT COMPILER"
category: "BUILD / TECH"
title: "Bun 1.5 Turns TypeScript Into a Native Executable"
excerpt: "Bun 1.5 adds bun compile, an ahead-of-time compiler that turns TypeScript and JavaScript — npm packages included — into native executables, plus a built-in type checker, linter and formatter."
source: "Bun Blog"
url: "https://bun.sh/blog/bun-v1.5"
tags: ["Bun 1.5", "bun compile", "AOT compilation", "TypeScript", "JavaScript runtime", "native executable", "developer tools"]
hashtags: ["#Bun", "#TypeScript", "#JavaScript", "#DevTools", "#BuildTech"]
---

Bun 1.5, yang dirilis 18 Desember 2026, membawa perubahan terbesar sejak toolkit JavaScript dan TypeScript ini mencapai 1.0: `bun compile`, compiler ahead-of-time (AOT) yang mengubah kode yang sudah ada — termasuk paket npm, CommonJS, proxies, dan `any` — menjadi executable native tanpa JIT di dalamnya. Selama ini jawaban standar untuk program JavaScript yang start-nya lambat atau memorinya boros adalah menulis ulang ke Go atau Rust; Bun sekarang menawarkan jalan ketiga, yaitu mengompilasi kode yang sama sekali jalan saat build, bukan mengulang kerja parse dan JIT setiap proses menyala lalu membuangnya saat proses mati. Rilis ini juga membundel type checker, linter, dan formatter bawaan sehingga tidak ada lagi yang perlu diinstal terpisah, menutup lebih dari 1.300 issue sejak 1.4.0, dan membawa breaking change yang perlu dicatat: `Bun.serve()` dan `bun build` kini default ke mode production, dan assertion async di `bun test` wajib memakai `await`.

Angka yang diterbitkan Bun menunjukkan pola yang jelas: kemenangan AOT ada di cold start dan footprint, bukan throughput mentah. Server Express hasil compile start 3,5x lebih cepat dari JIT Bun (22 ms berbanding 78 ms) dengan memori 39% lebih kecil (53 MiB berbanding 88 MiB) di Linux x64, dan aplikasi bisa start hingga 4,7x lebih cepat. Bukti produksinya bukan benchmark sintetis semata — Claude Code v2.1.339 sudah beralih ke compiler AOT Bun dan mencatat memori serta CPU turun sekitar 40%, startup 20% lebih cepat, dan binary 22% lebih kecil. Tapi ada harga yang harus dibayar: error tipe menggagalkan build, kompilasi hanya bisa untuk platform tempat build berjalan (tidak ada cross-compile), executable secara default tidak membaca `.env` atau `bunfig.toml`, dan JIT yang sudah hangat masih bisa menang di kode tanpa tipe — Express hasil compile berakhir 11% lebih lambat dari JIT Bun setelah warm-up, Fastify 20%. Semua angka ini berasal dari pengukuran Bun sendiri, jadi klaim penghematannya masih menunggu replikasi independen di beban kerja nyata.

Pandangan PMA: ini rilis yang benar-benar mengubah hitungan buat builder kecil. CLI, fungsi serverless, dan server di VPS mungil adalah tempat cold start dan memori paling terasa, dan di situlah `bun compile` menang telak tanpa memaksa rewrite bahasa. Yang paling menarik justru efek sampingnya — tipe TypeScript yang selama ini cuma dokumentasi yang dibuang saat runtime sekarang benar-benar menghasilkan kode mesin yang lebih cepat, jadi menulis tipe yang rapi akhirnya dibayar tunai. Tapi jangan asal `bun upgrade` di production: default production yang baru dan `.env` yang tidak terbaca adalah jenis perubahan yang diam-diam mematahkan deploy. Uji dulu dengan flag `--no-aot` sebagai pembanding, ukur di beban kerja sendiri, baru putuskan. Bun tidak lagi sekadar runtime cepat — ia mulai menelan seluruh toolchain, dan itu kabar baik selama kita tetap membaca catatan breaking change-nya.
