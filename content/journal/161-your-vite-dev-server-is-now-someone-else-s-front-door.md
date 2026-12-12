---
id: "161"
date: "12 DEC 2026"
tag: "CYBERSECURITY / VULNERABILITY"
category: "CYBERSECURITY"
title: "Your Vite Dev Server Is Now Someone Else's Front Door"
excerpt: "Attackers are actively exploiting CVE-2026-140097, a critical 9.1 flaw in exposed Vite dev servers, to run commands and drop a Rust loader that hides Havoc shellcode inside fake battery chemistry data."
source: "The Hacker News"
url: "http://thehackernews.com/2026/12/hackers-exploit-critical-vite-flaw-to.html"
tags: ["Vite", "CVE-2026-140097", "dev server", "remote code execution", "Havoc", "Unit 42", "supply chain"]
hashtags: ["#Vite", "#Cybersecurity", "#CVE2026140097", "#DevSecOps", "#WebDev"]
---

Server development yang kamu buka ke jaringan ternyata bisa jadi pintu masuk paling serius di stack-mu. Palo Alto Networks Unit 42 mengamati penyerang mengeksploitasi CVE-2026-140097, celah kritis berskor CVSS 9.1 di Vite — build tool dan dev server frontend yang dipakai di mana-mana. Bug-nya adalah improper escaping: lewat injeksi virtual-module, penyerang cukup mengirim request HTTP ke dev server yang terekspos untuk membaca file sembarangan dan mengeksekusi perintah sistem operasi di mesin host. Perbaikannya sebenarnya sudah dirilis Vite bulan lalu, tapi seperti biasa, patch yang tersedia tidak sama dengan patch yang terpasang — dan dev server yang dijalankan dengan akses jaringan, misalnya lewat flag --host untuk dites dari HP atau dibagikan ke rekan tim, adalah target yang persis dicari kampanye ini.

Yang membuat serangan ini menarik adalah muatannya. Setelah masuk, penyerang melakukan reconnaissance, menguji akses keluar dengan curl dan PowerShell, lalu mengunduh executable bernama cellbudget.exe. Itu bukan malware biasa: binary Rust tersebut adalah loader steganografi yang menyembunyikan shellcode terenkripsi di dalam dataset kimia baterai palsu berformat TSV yang tertanam di dalamnya. Shellcode itu didekode dan dijalankan di memori, menghasilkan Havoc Demon — implant post-exploitation dari framework command-and-control Havoc. Implant ini kemudian berkomunikasi dengan server C2 yang menyamar sebagai traffic Kubernetes API, beacon tiap 30 detik lewat port 443, mengambil payload DLL bernama shell.dll, dan memuatnya ke proses Windows sah dllhost.exe lewat process hollowing. Infrastruktur yang sama juga menampung dropper driver kernel-mode dan build GodPotato yang diobfuskasi untuk privilege escalation lokal. Aktivitas ini belum diatribusikan ke kelompok mana pun, dan saran resminya sederhana: update Vite ke versi terbaru.

Pandangan PMA: pelajaran di sini bukan "Vite tidak aman", melainkan "dev server bukan mainan". Terlalu banyak tim memperlakukan mesin development seolah zona bebas risiko, padahal di sanalah source code, token, kredensial cloud, dan akses VPN berkumpul — sekali dev server terekspos kena RCE, penyerang tidak perlu membobol produksi, cukup menunggu kamu yang membawanya ke sana. Aturannya praktis: jangan pernah mengekspos dev server ke internet publik, ikat ke localhost secara default, kalau harus berbagi pakai tunnel dengan autentikasi, dan perlakukan update Vite sama seriusnya dengan update framework produksi — versi perbaikannya sudah ada sejak bulan lalu. Situs statis hasil build memang bukan dev server, tapi laptop atau staging box yang menjalankan vite dev dengan --host adalah permukaan serangan sungguhan. Pintu depan rumahmu mungkin terkunci rapat; jangan biarkan jendela ruang kerjanya terbuka lebar.
