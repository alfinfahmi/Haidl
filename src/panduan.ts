/**
 * Ringkasan kitab «al-Ibanah wal-Ifadah fi Ahkam al-Haidh wan-Nifas wal-Istihadhah»
 * karya as-Sayyid 'Abdurrahman bin 'Abdillah bin 'Abdil Qadir as-Saqqaf (cetakan ketiga).
 * Nomor halaman mengikuti kitab.
 */
export interface Bab {
  judul: string;
  isi: string[];
}

export const PANDUAN: Bab[] = [
  {
    judul: '1. Darah yang keluar dari farji (hlm. 9–20)',
    isi: [
      'Darah yang keluar dari farji wanita ada tiga: haid, nifas, dan istihadhah (fasad).',
      'Haid adalah darah tabiat yang keluar dari pangkal rahim dalam keadaan sehat, bukan karena melahirkan, pada waktu-waktu tertentu.',
      'Dasar hukumnya firman Allah dalam al-Baqarah 222 dan hadits Fathimah binti Abi Hubaisy: "Itu darah urat, bukan haid. Bila datang haid tinggalkan shalat, bila telah berlalu mandilah dan shalatlah."',
    ],
  },
  {
    judul: '2. Usia, lama, warna dan sifat haid (hlm. 21–29)',
    isi: [
      'Usia paling muda: 9 tahun qamariyah taqribiyah. Darah yang keluar kurang dari 16 hari sebelum genap 9 tahun masih bisa haid; lebih awal dari itu darah fasad. Haid tidak punya batas usia akhir.',
      'Paling sedikit sehari semalam (24 jam), baik darah keluar terus-menerus maupun terputus-putus yang jumlahnya 24 jam dalam 15 hari. Ukurannya: bila kapas dimasukkan ke farji, kapas itu keluar berwarna.',
      'Paling lama 15 hari 15 malam. Yang umum (ghalib) 6 atau 7 hari.',
      'Darah kurang dari sehari semalam adalah darah fasad. Darah lebih dari 15 hari membuat wanita menjadi mustahadhah dan dikembalikan ke salah satu dari tujuh golongan.',
      'Warna haid dari yang terkuat: hitam, merah, merah kekuningan (asyqar), kuning (shufrah), keruh (kudrah). Menurut pendapat yang paling shahih, kuning dan keruh juga haid bila keluar pada masa yang mungkin haid.',
      'Wanita hamil yang melihat darah dengan syarat-syarat haid, darahnya haid (pendapat azhar).',
      'Qaul as-sahb: bila wanita melihat darah sehari dan bersih sehari (atau berselang jam), selama jumlah darah tidak kurang dari 24 jam dan seluruh darah serta bersihnya tidak melewati 15 hari, maka bersih di sela-sela darah itu juga haid.',
      'Contoh: 3 hari darah, berhenti, lalu darah lagi pada hari ke-10 → seluruh 10 hari haid. 6 jam darah lalu 10 jam pada hari ke-5 → semuanya darah fasad.',
    ],
  },
  {
    judul: '3. Suci dari haid dan nifas (hlm. 30–35)',
    isi: [
      'Wanita dihukumi haid sejak melihat darah pada masa yang mungkin haid: mubtada\'ah (pertama kali) bila sudah berusia haid; mu\'tadah bila sudah lewat 15 hari suci dari haid sebelumnya. Bila kurang, darah itu fasad untuk menyempurnakan suci, dan sisanya haid baru.',
      'Jika ternyata darah berhenti sebelum 24 jam, shalat dan puasa yang ditinggalkan wajib diqadha, dan tidak wajib mandi.',
      'Tanda suci: darah, kuning dan keruh berhenti; kapas keluar bersih ("al-qashshah al-baidha\'"). Saat itu wajib mandi, shalat dan puasa, dan suami boleh mendekat. Bila darah kembali dalam 15 hari, ternyata ia masih haid; puasanya diqadha dan tidak ada dosa atas hubungan suami istri.',
      'Suci paling sedikit antara dua haid 15 hari; umumnya sisa bulan setelah haid; tidak ada batas paling lama.',
      'Antara haid dan nifas tidak disyaratkan 15 hari suci. Antara nifas dan haid: bila darah kembali sebelum genap 60 hari, harus ada 15 hari suci; bila kembali setelah 60 hari, langsung haid walau sucinya kurang dari 15 hari.',
    ],
  },
  {
    judul: '4. Nifas (hlm. 36–42)',
    isi: [
      'Nifas adalah darah yang keluar setelah rahim kosong (melahirkan, walau berupa \'alaqah atau mudhghah). Darah sebelum melahirkan (thalq) bukan nifas.',
      'Syarat: keluar setelah rahim kosong; datang sebelum 15 hari setelah melahirkan (setelah itu haid); di sela dua darah nifas tidak ada bersih 15 hari; tidak melebihi 60 hari.',
      'Paling sedikit sekejap (lahzhah), paling lama 60 hari, umumnya 40 hari. Hukum nifas dimulai sejak melihat darah, tetapi hitungan harinya dari saat melahirkan.',
      'Bersih di sela darah nifas yang kurang dari 15 hari dihukumi nifas. Bila 15 hari atau lebih, darah sesudahnya haid.',
      'Bila darah melebihi 60 hari, ia mustahadhah dalam nifas.',
    ],
  },
  {
    judul: '5. Yang diharamkan karena haid dan nifas (hlm. 43–54)',
    isi: [
      'Shalat (termasuk jenazah, sujud tilawah dan syukur), thawaf, menyentuh dan membawa mushaf, berdiam di masjid, membaca Al-Qur\'an dengan niat membaca, puasa, thalaq, melintasi masjid jika khawatir mengotori, bersenang-senang antara pusar dan lutut, dan bersuci dengan niat ibadah.',
      'Shalat yang ditinggalkan karena haid/nifas tidak diqadha, tetapi puasa Ramadan wajib diqadha.',
      'Zawal al-mani\' (hlm. 44): bila suci sebelum habis waktu shalat walau sekadar takbiratul ihram, wajib qadha shalat waktu itu, juga shalat sebelumnya bila bisa dijamak (Zhuhur bersama Ashar, Maghrib bersama Isya).',
      'Thuru\' al-mani\' (hlm. 45): bila haid datang setelah masuk waktu dan ia sempat melaksanakan shalat itu (beserta bersucinya bila tidak bisa didahulukan), wajib mengqadhanya setelah suci.',
    ],
  },
  {
    judul: '6. Mustahadhah dan kewajibannya (hlm. 55–60)',
    isi: [
      'Istihadhah adalah hadats yang terus-menerus; tidak menghalangi shalat dan puasa.',
      'Bila hendak shalat: basuh farji, sumbat dengan kapas (kecuali puasa atau menyakitkan), balut, lalu wudhu setelah masuk waktu, dan segera shalat. Lakukan untuk setiap shalat fardhu.',
      'Boleh menunda shalat hanya untuk kemaslahatan shalat (menutup aurat, menunggu jamaah, adzan, iqamah, qabliyah).',
      'Boleh shalat sunnah kapan saja. Darah yang keluar setelah dibalut tidak membatalkan kecuali karena kelalaian.',
    ],
  },
  {
    judul: '7. Mustahadhah dalam haid: tujuh golongan (hlm. 61–87)',
    isi: [
      'Mubtada\'ah mumayyizah: pertama kali haid dan bisa membedakan darah kuat dan lemah. Haidnya darah kuat; darah lemah istihadhah walau lama.',
      'Syarat tamyiz: (1) darah kuat tidak kurang dari 24 jam; (2) tidak lebih dari 15 hari; (3) darah lemah tidak kurang dari 15 hari bila darah terus keluar; (4) darah lemah bersambung, tidak diselingi darah kuat.',
      'Bila ada darah kuat, lemah, dan lebih lemah: yang menengah ikut haid bila datang sesudah yang kuat, bersambung, dan jumlah keduanya tidak lebih dari 15 hari (pendapat ar-Ramli).',
      'Mubtada\'ah ghairu mumayyizah: haidnya sehari semalam dan sucinya 29 hari dalam setiap bulan.',
      'Mu\'tadah mumayyizah: pernah haid dan suci, dan kini bisa membedakan darah. Tamyiz didahulukan atas kebiasaan, kecuali antara kebiasaan dan darah kuat ada 15 hari: maka keduanya haid.',
      'Mu\'tadah ghairu mumayyizah: dikembalikan ke kebiasaan haid dan sucinya. Kebiasaan tetap dengan sekali kejadian, dan yang dipakai kebiasaan terakhir.',
      'Mutahayyirah (lupa kebiasaan): wajib ihtiyath. Seperti orang haid dalam hal hubungan suami istri, membaca Al-Qur\'an di luar shalat, menyentuh mushaf, berdiam dan lewat di masjid; seperti orang suci dalam hal shalat, thawaf, puasa, thalaq dan mandi. Mandi setiap shalat fardhu bila waktu berhenti darah tidak diketahui. Puasa Ramadan penuh lalu satu bulan lagi.',
      'Mutahayyirah yang ingat waktu atau lamanya: yang yakin haid dihukumi haid, yang yakin suci dihukumi suci, yang mungkin keduanya dengan ihtiyath.',
    ],
  },
  {
    judul: '8. Mustahadhah dalam nifas (hlm. 88–98)',
    isi: [
      'Bila darah nifas melebihi 60 hari, berlaku tujuh golongan yang sama.',
      'Mumayyizah: nifasnya darah kuat bila tidak melebihi 60 hari. Darah lemah sebelum darah kuat ikut nifas bila 15 hari atau lebih; bila kurang dari 15 hari menjadi istihadhah.',
      'Mubtada\'ah ghairu mumayyizah: nifasnya sekejap. Lalu bila ia mubtada\'ah dalam haid: suci 29 hari, haid sehari semalam; bila mu\'tadah dalam haid: suci dan haid seperti kebiasaannya.',
      'Mu\'tadah ghairu mumayyizah: nifasnya seperti kebiasaan nifas, lalu suci dan haid seperti di atas.',
      'Mutahayyirah dalam nifas wajib ihtiyath selamanya.',
    ],
  },
];

export const PENAFIAN =
  'Aplikasi ini membantu mencatat dan menghitung berdasarkan kaidah kitab al-Ibanah wal-Ifadah (mazhab Syafi\'i). Untuk kasus yang rumit atau ragu, tanyakan kepada guru/ustadzah yang menguasai fiqh haid.';
