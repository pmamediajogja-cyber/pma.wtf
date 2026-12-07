---
id: "152"
date: "07 DEC 2026"
tag: "AI & TECHNOLOGY / PHYSICS AI"
category: "AI & TECHNOLOGY"
title: "Mistral's Crashtral Predicts Car Crashes in Seconds"
excerpt: "Mistral's first physics foundation model predicts how a whole car crumples in a frontal crash in seconds instead of up to 24 hours of simulation — trained on 40,000 crash simulations, with open weights coming to Hugging Face in January 2027."
source: "Mistral AI"
url: "https://mistral.ai/news/mistral-crash-dynamics/"
tags: ["Mistral", "Crashtral", "physics AI", "crash simulation", "foundation model", "automotive AI", "open weights"]
hashtags: ["#Mistral", "#Crashtral", "#AI", "#PhysicsAI", "#Automotive"]
---

Mistral AI pada 3 Desember mengumumkan Mistral Crash Dynamics — dijuluki Crashtral — model foundation fisika pertamanya yang memprediksi bagaimana struktur sebuah mobil berubah bentuk dalam tabrakan frontal, dalam hitungan detik. Selama ini insinyur otomotif mengandalkan simulasi finite element (FEA) yang memakan waktu berjam-jam di klaster HPC, bahkan sampai 24 jam untuk model paling detail, plus uji tabrak fisik yang menghabiskan satu prototipe per tes. Crashtral, yang dilatih dari lebih dari 40.000 simulasi tabrakan kendaraan utuh dari delapan desain mobil, memangkas bottleneck itu: ia membaca mesh kendaraan sebagai ribuan token lewat arsitektur transformer bernama Armadillo, lalu memprediksi perpindahan tiap node, tegangan, dan regangan plastik setiap 5 milidetik selama tabrakan.

Yang membuat Crashtral menarik bukan sekadar kecepatannya, melainkan kemampuannya menggeneralisasi. Versi terbesarnya, 1,5 miliar parameter, ternyata lebih akurat daripada delapan model spesialis yang masing-masing hanya dilatih untuk satu kendaraan — unggul 2,7% untuk perpindahan dan 4,8% untuk regangan plastik — dan ia beradaptasi ke kendaraan yang belum pernah dilihatnya dengan simulasi jauh lebih sedikit: 44 simulasi untuk sebuah truk baru, dibanding 108 yang dibutuhkan model baseline terbaik. Model ini juga sanggup menangani mesh kendaraan produksi di atas 20 juta node, dan satu GPU NVIDIA H200 cukup untuk fine-tuning pada mesh 30 juta node. Stellantis sudah mengevaluasi Crashtral terhadap data tabrakannya sendiri, dan Tata Consultancy Services menjajaki kolaborasi serupa. Mistral merilisnya sebagai early preview sekarang, dengan bobot terbuka (open weights) dijadwalkan meluncur di Hugging Face pada Januari 2027.

Pandangan PMA: ini bukti paling konkret bahwa era foundation model sudah keluar dari dunia teks dan masuk ke dunia fisik. LLM belajar bahasa dengan scaling; Crashtral membuktikan fisika tabrakan bisa dipelajari dengan cara yang sama — satu model yang makin pintar justru karena melihat banyak mobil, bukan satu. Tapi jangan salah baca: Mistral sendiri menegaskan ini belum alat produksi, baru tabrakan frontal, dan sertifikasi keselamatan tetap bertumpu pada simulasi konvensional serta uji fisik. Nilai sebenarnya ada di tahap awal desain: insinyur bisa menyaring ratusan ide dalam sehari, bukan menunggu semalam untuk satu simulasi. Buat industri otomotif, itu berarti mobil yang lebih aman bisa lahir lebih cepat — dan buat kita yang memperhatikan AI, ini sinyal bahwa "foundation model" berikutnya mungkin bukan chatbot, melainkan mesin yang memahami dunia nyata.
