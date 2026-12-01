---
id: "143"
date: "01 DEC 2026"
tag: "BUILD / TECH / FRAMEWORK"
category: "BUILD / TECH"
title: "Taylor Otwell Ships Laravel for Rust"
excerpt: "Laravel's creator published laravel-rust 0.1.0 to crates.io — 26 crates of full-stack framework on Axum, Tokio and SQLx, with Laravel's vocabulary but Rust's compile-time guarantees. No facades, no runtime surprises, one binary — and no official guide yet."
source: "Sulat"
url: "https://news.sulat.com/2026/12/01/laravel-rust/"
tags: ["Laravel for Rust", "Taylor Otwell", "Rust", "laravel-rust", "Axum", "crates.io", "web framework"]
hashtags: ["#Laravel", "#Rust", "#TaylorOtwell", "#WebDev", "#BuildTech"]
---

Taylor Otwell, pencipta Laravel, menerbitkan laravel-rust 0.1.0 ke crates.io pada 30 November 2026 — framework web full-stack untuk Rust yang terdiri dari 26 crate di atas Axum, Tokio, dan SQLx. Satu crate payung, `laravel-rust`, me-re-export semuanya: routing, validasi, ORM dengan relasi dan factory, migrasi, queue, durable workflow, scheduler, event dengan broadcast Reverb, mail, SMS, notifikasi Slack, feature flag, pencarian, test harness, konsol ala Artisan, OpenTelemetry, sampai hook Laravel Cloud. Otwell menegaskan ini bukan port Laravel PHP — melainkan "spiritually similar", Laravel dengan kosakata yang sama tapi jaminan yang berbeda.

Perbedaan terbesarnya ada di kapan kesalahan ketahuan. Kolom model dicek oleh compiler, bukan saat query berjalan; request tervalidasi wajib membawa aturan atau pernyataan otorisasi eksplisit `#[validate(anyone)]`, kalau tidak, compile error; migrasi hanya maju, tidak bisa mundur; dan hasil akhirnya satu binary, bukan runtime PHP plus ekstensi. Penulis Sulat yang mencoba langsung membangun API notes di SQLite membuktikan klaim itu bekerja: validasi gagal mengembalikan 422, route web tanpa token CSRF mengembalikan 419, dan workflow yang tidur tiga hari bisa diuji dalam sepersekian detik karena test harness bisa memajukan jam. Syaratnya Rust 1.99, dan yang belum ada: homepage laravel.com/rust, repositori, dan panduan resmi masih mengembalikan not found saat artikel ditulis — yang bisa dibaca baru crate-nya di crates.io dan docs.rs.

Pandangan PMA: versi 0.1.0 berarti API-nya masih bebas berubah, jadi jangan pindahkan aplikasi produksi ke sini minggu ini — tapi sinyalnya lebih besar dari versinya. Otwell sedang mempertaruhkan masa depan Laravel pada konvensi yang bisa diikuti coding agent: tipe yang ketat, cek saat compile, dan log error yang menyebut sendiri cara memperbaikinya. Untuk developer, pertanyaan praktisnya sederhana: apakah cek compile-time dan satu binary sepadan dengan belajar Rust? Cara mengetahuinya bukan dengan berdebat, melainkan dengan mencoba di satu layanan internal kecil, seperti yang dilakukan penulis Sulat — dan cerita testing-nya, dengan time travel dan database in-memory, sudah lebih bagus dari yang pantas diharapkan dari rilis pertama.
