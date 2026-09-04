# Prompt Pembuka untuk Claude Code

Simpan `KPI-PRO-SPEC.md` di root folder project, lalu jalankan `claude` di folder tersebut dan tempel prompt di bawah ini.

---

## Prompt 1 — Perencanaan (jalankan dulu, jangan langsung koding)

```
Baca @KPI-PRO-SPEC.md secara menyeluruh sebelum melakukan apa pun.

Itu adalah spesifikasi lengkap aplikasi "KPI Pro (Performax)" yang akan kita bangun
dari nol. Dokumen tersebut adalah sumber kebenaran.

Tugas Anda SEKARANG hanya perencanaan — jangan tulis kode apa pun dulu:

1. Konfirmasi Anda sudah membaca seluruh 21 bagian dokumen.
2. Tuliskan rencana implementasi Fase 0 sampai Fase 8 (bagian 19 dokumen)
   dalam bentuk daftar tugas konkret per fase, lengkap dengan file yang akan
   dibuat di tiap fase.
3. Daftar semua dependensi npm yang akan diinstall beserta alasannya.
4. Sebutkan setiap ambiguitas atau kontradiksi yang Anda temukan dalam dokumen
   yang BELUM terjawab di bagian 18 "Keputusan & Ambiguitas". Ajukan
   pertanyaan, jangan diputuskan sendiri.
5. Perkirakan berapa lama tiap fase dan mana yang paling berisiko.

Setelah saya menyetujui rencananya, baru mulai Fase 0.
```

---

## Prompt 2 — Eksekusi per fase (ulangi untuk tiap fase)

```
Kerjakan Fase 0 sesuai @KPI-PRO-SPEC.md bagian 19.

Aturan:
- Hanya kerjakan Fase 0. Jangan menyentuh scope fase berikutnya.
- Setelah selesai: jalankan `npm run build` dan `npm run lint`, pastikan hijau.
- Commit dengan pesan konvensional.
- Lalu laporkan ke saya: apa yang dibuat, file apa saja, dan apa yang belum
  berfungsi. Berhenti dan tunggu persetujuan saya sebelum lanjut ke Fase 1.
```

Ganti angka fasenya untuk tiap iterasi berikutnya.

---

## Prompt 3 — Verifikasi akhir

```
Kita sudah menyelesaikan Fase 0–8. Sekarang audit hasil kerja terhadap
checklist "Definition of Done" di @KPI-PRO-SPEC.md bagian 20.

Untuk setiap poin, tandai LULUS / GAGAL / SEBAGIAN, dan sertakan bukti
(nama file, hasil perintah, atau langkah reproduksi). Jangan menandai LULUS
tanpa benar-benar memverifikasi. Setelah itu, perbaiki semua yang GAGAL.
```

---

## Tips penggunaan

- **Gunakan plan mode** (tekan `Shift+Tab` dua kali di Claude Code) untuk Prompt 1 agar Claude tidak langsung mengedit file.
- **Satu fase, satu sesi.** Kalau konteks mulai penuh, jalankan `/compact` atau mulai sesi baru dan cukup rujuk kembali `@KPI-PRO-SPEC.md` plus fase yang sedang dikerjakan.
- **Buat `CLAUDE.md`** di root project berisi ringkasan 10 baris: nama project, tech stack, aturan bahasa UI Indonesia, format Rupiah, ambang rating 90/70, dan larangan menambah dependensi tanpa izin. Claude Code membaca file ini otomatis di setiap sesi.
- **Minta test lebih dulu** untuk `scoring.ts`. Logika ambang rating dan rata-rata kriteria aktif adalah bagian yang paling mudah salah dan paling mahal kalau baru ketahuan di akhir.
- Kalau hasil visualnya kurang pas, jangan minta "perbaiki desainnya" — sebutkan komponen dan tokennya, misalnya "kartu statistik terlalu renggang, kurangi padding dan besarkan angkanya".
