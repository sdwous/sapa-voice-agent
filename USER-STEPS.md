# Langkah yang hanya bisa dilakukan user (semua gratis)

Urutan persis. Asisten tidak membuat akun, tidak membayar, tidak memakai
kredensial user. Sesudah langkah 1–4 selesai dan kredensial diserahkan lewat
Secure Vault, asisten memasang server + nomor + video + submit Devpost.

## 1. Daftar akun Twilio trial (gratis, ±5 menit)
- Buka https://www.twilio.com/try-twilio — daftar pakai email
  asuukowe14@gmail.com (email yang sama dengan Devpost).
- Verifikasi email + nomor HP (kode SMS ke HP user — ini yang membuat
  langkah ini user-only).
- Trial memberi kredit awal; tidak perlu kartu kredit untuk mulai.

## 2. Minta kode promo hackathon $25 — SEBELUM 22 Jan 2027
- Di halaman hackathon twilio.devpost.com ada tautan/form permintaan kode
  promo peserta terdaftar. Minta secepatnya: first come, first served,
  dan tidak diproses 23 Des – 4 Jan.
- Penting: Conversation Relay TIDAK tersedia di akun trial biasa; kode
  promo $25 ini yang membukanya sekaligus membiayai nomor + panggilan.
- Redeem kode di Twilio Console → Billing → Promo code.

## 3. Ambil nomor telepon Twilio (pakai kredit promo, bukan uang sendiri)
- Console → Phone Numbers → Buy a number: pilih nomor US voice+SMS
  (±$1,15/bulan dari kredit promo).
- Catat nomornya untuk field "testing access" di Devpost.

## 4. Serahkan kredensial lewat Secure Vault (bukan chat)
- Account SID + Auth Token (Console dashboard) dan nomor Twilio dari
  langkah 3. Simpan lewat kartu Secure Vault yang asisten kirim;
  jangan ketik di chat.
- Opsional: API key LLM (OpenAI/Gemini) bila mau mode LLM penuh.
  Tanpa key pun Sapa jalan penuh dengan demo brain — jadi ini benar-benar
  opsional dan tidak boleh jadi biaya: pakai free tier saja.

## Sesudah itu asisten yang kerjakan (tanpa konfirmasi, gratis)
5. Deploy server Sapa ke host publik gratis + pasang webhook nomor
   Twilio ke `/voice`, uji panggilan masuk/keluar + SMS konfirmasi.
6. Push repo publik GitHub (MIT) — perlu persetujuan user sekali untuk
   publikasi repo atas nama sdwous, sama seperti pulseguard-qnx.
7. Rekam video demo <3 menit sesuai VIDEO-PLAN.md, upload YouTube
   (butuh sesi browser sekali-pakai yang disetujui user, atau user
   upload manual dari HP — pola yang sama seperti QNX).
8. Isi form Devpost dari SUBMISSION.md + submit sebelum
   26 Jan 2027 08:00 WIB (butuh sesi browser sekali-pakai / manual HP).
