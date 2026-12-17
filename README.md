# Kalender Haidl — Haid, Nifas & Istihadhah

Aplikasi pencatat dan penghitung hukum darah wanita berdasarkan kitab
**«الإبانة والإفاضة في أحكام الحيض والنفاس والاستحاضة»**
karya as-Sayyid ‘Abdurrahman bin ‘Abdillah bin ‘Abdil Qadir as-Saqqaf (mazhab Syafi‘i).

Satu kode untuk tiga tempat:

| Tempat | Cara |
| --- | --- |
| Website | PWA (bisa dibuka tanpa internet, bisa "Tambahkan ke Layar Utama") lewat GitHub Pages |
| Android | Capacitor → folder `android/` (APK debug otomatis dibuat oleh GitHub Actions) |
| iPhone | Capacitor → folder `ios/` (dibuka dengan Xcode di Mac) |

Semua catatan disimpan **hanya di perangkat pengguna** (localStorage). Tidak ada server.

## Fitur

- Catat darah keluar (warna: hitam, merah, asyqar, kuning, keruh; kental; berbau), darah berhenti, dan melahirkan, lengkap dengan jam.
- Hukum otomatis tiap rentang waktu: **haid, nifas, istihadhah/fasad, suci, mutahayyirah**, beserta alasan dan halaman kitab.
- Kalender Masehi + tanggal Hijriah: hisab kriteria MABIMS (bawaan, seperti Kemenag/NU) atau Ummul Qura, bisa dikoreksi ±1 hari per bulan mengikuti sidang isbat.
- Kebiasaan (‘adah) haid, suci, dan nifas diperbarui otomatis; perkiraan haid berikutnya.
- **Jadwal shalat berdasarkan lokasi** (GPS atau cari dari 7.274 kecamatan), dihitung dengan cara AFLAK:
  Subuh −19,8°, Isya' −17,8°, ihtiyath 2 menit (bisa diubah di Atur).
- **Qadha shalat** otomatis saat haid/nifas datang setelah masuk waktu (thuru' al-mani') atau berhenti
  sebelum waktu habis (zawal al-mani', termasuk shalat sebelumnya yang bisa dijamak) (hlm. 44–46).
- Pengingat "Apakah darah masih keluar?" di setiap waktu shalat selama darah tercatat keluar.
- Hitungan hutang puasa Ramadan (memakai waktu Subuh–Maghrib lokasi).
- Pengingat bila darah tercatat masih keluar lebih dari sehari, dan peringatan menjelang batas 15 hari haid / 60 hari nifas.
- Catatan bisa diubah; cadangan diperiksa dan dikonfirmasi sebelum dipulihkan.
- Panduan ringkas isi kitab (8 pelajaran).
- Cadangan & pulihkan data (berkas JSON).
- Notifikasi pengingat opsional (Android & iPhone): periksa darah setiap masuk waktu shalat selama darah tercatat keluar, dan sehari sebelum perkiraan haid.
- Kartu wajib mandi saat haid/nifas berhenti, dan panduan amalan ihtiyath untuk mutahayyirah.
- Bagikan atau cetak ringkasan riwayat darah beserta hukumnya untuk ditanyakan ke ustadzah.
- Kunci aplikasi opsional: PIN 4–6 angka, plus sidik jari / Face ID di aplikasi Android & iPhone.
- Di Android & iPhone data disimpan di penyimpanan native (Capacitor Preferences), tidak hanya localStorage.

## Kaidah yang dipakai (src/engine/hitung.ts)

| Kaidah | Halaman |
| --- | --- |
| Usia haid 9 tahun qamariyah kurang 16 hari | 21 |
| Haid min. 24 jam, maks. 15 hari; bersih di sela darah ikut haid (qaul as-sahb) | 23, 26–29 |
| Suci min. 15 hari; sisa suci (baqiyyat ath-thuhr) disempurnakan dari darah berikutnya | 29, 31, 34, 61 |
| Nifas: datang < 15 hari setelah melahirkan, maks. 60 hari; bersih < 15 hari di selanya ikut nifas | 36–42 |
| Antara nifas & haid: 15 hari suci, kecuali darah kembali setelah hari ke-60 | 35, 41 |
| Darah > 15 hari: 7 golongan mustahadhah (mubtada‘ah/mu‘tadah, mumayyizah/ghairu mumayyizah, mutahayyirah) | 61–87 |
| 4 syarat tamyiz; urutan kekuatan warna; darah menengah ikut darah kuat | 63–72 |
| Mubtada‘ah ghairu mumayyizah: haid 1 hari, suci 29 hari | 72 |
| ‘Adah tetap dengan sekali kejadian, kembali ke kebiasaan terakhir | 77–80 |
| Mustahadhah dalam nifas | 88–98 |

Semua contoh di atas diuji di `src/engine/hitung.test.ts` (30 uji dari contoh kitab).

### Batasan yang perlu diketahui

- Untuk tamyiz, bila darah kuat muncul lagi sebelum darah lemah genap 15 hari lalu darah berhenti, darah kuat kedua dihukumi istihadhah (mengikuti pendapat Ibnu Hajar pada hlm. 71). Ar-Ramli berpendapat lain.
- Radd ke kebiasaan dihitung mulai awal darah (kitab membolehkan kebiasaan maju/mundur, hlm. 80).
- Mutahayyirah hanya ditandai dan diberi panduan ihtiyath, tidak dihitung harinya.
- Hutang puasa memakai perkiraan siang 04.00–18.00, belum memakai jadwal shalat lokal.

Untuk kasus yang rumit, tetap tanyakan kepada guru/ustadzah.

## Menjalankan

Perlu Node.js 24 ke atas.

```bash
npm install
npm run dev      # buka http://localhost:5173
npm test         # uji mesin hukum
npm run build    # hasil di dist/
```

## Menerbitkan

### Website (GitHub Pages)
1. Push ke cabang `main`.
2. Di GitHub: **Settings → Pages → Source: GitHub Actions**.
3. Workflow `.github/workflows/build.yml` akan menguji, membangun, dan menerbitkan ke `https://<username>.github.io/Haidl/`.

### Android
- APK percobaan: buka tab **Actions** → run terakhir → unduh artefak `haidl-debug-apk`.
- Untuk Play Store: `npm run cap:sync`, lalu `npx cap open android` dan buat *signed bundle* di Android Studio.

### iPhone
Perlu Mac dengan Xcode:
```bash
npm run cap:sync
npx cap open ios
```
Lalu atur *Signing & Capabilities* dengan akun Apple Developer dan unggah ke App Store Connect.
Tanpa Mac, pengguna iPhone tetap bisa memakai versi web: buka di Safari → Bagikan → **Tambahkan ke Layar Utama**.

## Struktur

```
src/engine/   mesin hukum (tanpa tampilan) + uji
src/App.tsx   tampilan: Beranda, Kalender, Riwayat, Panduan, Atur
src/panduan.ts ringkasan kitab
src/hijri.ts  tanggal Hijriah & hutang puasa
android/ ios/ proyek native Capacitor
```

## Sumber data & algoritma jadwal shalat

Algoritma waktu shalat (`src/shalat/waktu.ts`) dan daftar koordinat kecamatan (`public/data/kecamatan.json`)
diambil dari aplikasi **AFLAK — Falak Ma'had Aly Lirboyo** (Lajnah Falakiyah Ma'had 'Aly Lirboyo, Kediri),
atas permintaan pemilik proyek.
