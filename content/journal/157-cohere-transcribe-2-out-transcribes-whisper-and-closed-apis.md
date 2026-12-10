---
id: "157"
date: "10 DEC 2026"
tag: "AI & TECHNOLOGY / SPEECH RECOGNITION"
category: "AI & TECHNOLOGY"
title: "Cohere Transcribe 2 Out-Transcribes Whisper and the Closed APIs"
excerpt: "Cohere's Transcribe 2 is the new top-ranked open-weight speech recognition model — 4.39% word error rate in English, beating Whisper large-v3 by 3.45 points and edging out paid APIs, with a 450M-parameter Nano that runs anywhere."
source: "Cohere"
url: "https://cohere.com/blog/transcribe-2"
tags: ["Cohere", "Transcribe 2", "speech recognition", "open-weight", "Whisper", "ASR", "AI"]
hashtags: ["#Cohere", "#Transcribe2", "#SpeechRecognition", "#OpenSource", "#AI"]
---

Cohere merilis Transcribe 2 dan Transcribe 2 Nano pada 7 Desember — dua model speech recognition open-weight berlisensi Apache 2.0. Transcribe 2, dengan 2 miliar parameter, langsung memuncaki Hugging Face Open ASR Leaderboard untuk trek Inggris dan multibahasa: word error rate rata-rata 4,39% di tujuh dataset Inggris, 1,87 poin lebih baik dari Transcribe generasi pertama dan 3,45 poin lebih rendah dari Whisper large-v3 milik OpenAI. Di enam bahasa Eropa, WER-nya 2,55% — bahkan mengungguli MAI-Transcribe-2 dari Microsoft. Model ini dilatih untuk 14 bahasa, lengkap dengan deteksi bahasa otomatis, timestamp per kata, dan mode verbatim atau clean sesuai kebutuhan.

Yang lebih menarik justru adiknya: Transcribe 2 Nano hanya berukuran 450 juta parameter — seperempat dari Transcribe pertama — tapi akurasinya setara pendahulunya dan mengalahkan API berbayar seperti ElevenLabs Scribe v3 dan Mistral Voxtral Mini Transcribe 3 di bahasa Inggris, dengan WER 5,22%. Transcribe 2 juga paling tahan banting di kondisi nyata: di CHiME-6, percakapan multi-speaker yang direkam mikrofon jauh, WER-nya 13,26% — 38% lebih rendah dari ElevenLabs — dan di aksen serta code-switching ia memimpin semua model open-weight yang dibandingkan. Evaluator manusia pun lebih memilih transkripnya ketimbang model proprietary, termasuk Gemini 3.5 Transcribe. Lewat OpenRouter, tarifnya $0,000025 per detik audio untuk Transcribe 2 dan $0,00000833 untuk Nano — dan bobot keduanya bisa diunduh gratis untuk dijalankan on-device atau di cloud sendiri.

Pandangan PMA: ini kabar terbaik buat siapa pun yang selama ini membayar API transkripsi per menit. Whisper sudah lama jadi default gratis, tapi akurasinya di aksen, audio berisik, dan bahasa selain Inggris sering bikin hasil transkrip harus diedit manual — dan di situlah Transcribe 2 menang, bukan di angka benchmark yang bersih. Nano 450M adalah bagian yang paling praktis: cukup kecil untuk jalan di laptop atau perangkat edge, cukup akurat untuk mengalahkan layanan berbayar. Jadi kalau workflow-mu masih mengandalkan Whisper atau API transkripsi mahal, ini saatnya mencoba: unduh bobotnya, uji dengan rekaman rapat atau voice memo-mu sendiri, dan hitung berapa yang bisa dihemat sebelum memutuskan pindah.
