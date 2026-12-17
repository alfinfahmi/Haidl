import { useState } from 'react';
import { izinNotifikasi } from '../pengingat';
import { native } from '../simpan';

export function KartuPengingat({ aktif, ada, ubah }: { aktif: boolean; ada: boolean; ubah: (v: boolean) => void }) {
  const [pesan, setPesan] = useState<string | null>(null);
  if (!native()) {
    return (
      <div className="kartu">
        <h3>Pengingat</h3>
        <p className="redup kecil">Notifikasi pengingat hanya tersedia di aplikasi Android dan iPhone. Di versi web, pengingat tampil di Beranda saat aplikasi dibuka.</p>
      </div>
    );
  }
  const nyalakan = async (v: boolean) => {
    setPesan(null);
    if (!v) return ubah(false);
    if (await izinNotifikasi(true)) ubah(true);
    else setPesan('Izin notifikasi ditolak. Nyalakan di Pengaturan HP > Aplikasi > Kalender Haidl > Notifikasi.');
  };
  return (
    <div className="kartu">
      <h3>Pengingat</h3>
      <label className="cek">
        <input type="checkbox" checked={aktif} onChange={(e) => void nyalakan(e.target.checked)} />
        Kirim notifikasi pengingat
      </label>
      <p className="redup kecil">
        Selama darah tercatat masih keluar: {ada ? 'setiap masuk waktu shalat fardhu' : 'setiap 24 jam (atur lokasi agar mengikuti waktu shalat)'}, untuk memeriksa apakah darah sudah berhenti. Juga sehari sebelum perkiraan haid berikutnya.
      </p>
      {pesan && <p className="kecil peringatan-teks">{pesan}</p>}
    </div>
  );
}
