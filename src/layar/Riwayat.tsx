import { Share } from '@capacitor/share';
import { useState } from 'react';
import { hariStr, type hitung } from '../engine/hitung';
import { HARI, type Catatan, type Hukum } from '../engine/types';
import type { KalenderHijri } from '../hijri';
import { buatRingkasan } from '../ringkasan';
import { native } from '../simpan';
import { HUKUM_LABEL, fmtJam } from '../ui';
import { BarisCatatan } from './Kalender';

export function Riwayat({ catatan, hasil, kal, hapus, ubah }: {
  catatan: Catatan[];
  hasil: ReturnType<typeof hitung>;
  kal: KalenderHijri;
  hapus: (id: string) => void;
  ubah: (c: Catatan) => void;
}) {
  const rentang = hasil.rentang;
  const [rentangBagi, setRentangBagi] = useState<'3' | '6' | 'semua'>('3');
  const [pesan, setPesan] = useState<string | null>(null);
  const teks = () => buatRingkasan({
    catatan, hasil, kal,
    sejak: rentangBagi === 'semua' ? undefined : Date.now() - Number(rentangBagi) * 31 * HARI,
  });
  const bagikan = async () => {
    const t = teks();
    setPesan(null);
    try {
      if (native()) await Share.share({ title: 'Riwayat darah', text: t, dialogTitle: 'Bagikan riwayat' });
      else if (navigator.share) await navigator.share({ title: 'Riwayat darah', text: t });
      else { await navigator.clipboard.writeText(t); setPesan('Ringkasan disalin. Tempelkan di WhatsApp atau pesan lain.'); }
    } catch {
      /* dibatalkan */
    }
  };
  const cetak = () => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.title = 'Riwayat darah';
    const pre = w.document.createElement('pre');
    pre.style.cssText = 'white-space:pre-wrap;font:14px/1.5 system-ui,sans-serif;max-width:720px;margin:24px auto';
    pre.textContent = teks();
    w.document.body.appendChild(pre);
    w.print();
  };

  // ringkas per blok hukum (haid/nifas) terbaru di atas
  const blok: { hukum: Hukum; mulai: number; akhir: number }[] = [];
  for (const r of rentang) {
    if (r.hukum === 'suci') continue;
    const p = blok[blok.length - 1];
    if (p && p.hukum === r.hukum && p.akhir === r.mulai) p.akhir = r.akhir;
    else blok.push({ hukum: r.hukum, mulai: r.mulai, akhir: r.akhir });
  }
  return (
    <section>
      <div className="kartu">
        <h3>Ringkasan</h3>
        {blok.length === 0 && <p className="redup">Belum ada.</p>}
        {[...blok].reverse().map((b, i) => (
          <div key={i} className={`baris h-${b.hukum}`}>
            <b>{HUKUM_LABEL[b.hukum]}</b> · {fmtJam.format(b.mulai)} – {fmtJam.format(b.akhir)} · {hariStr(b.akhir - b.mulai)}
          </div>
        ))}
      </div>
      <div className="kartu">
        <h3>Tanyakan ke ustadzah</h3>
        <p className="redup kecil">Kirim catatan darah beserta hukum dan alasannya, agar mudah dikoreksi oleh guru atau ustadzah.</p>
        <div className="pilihan">
          {([['3', '3 bulan'], ['6', '6 bulan'], ['semua', 'Semua']] as const).map(([k, l]) => (
            <button key={k} className={rentangBagi === k ? 'aktif' : ''} onClick={() => setRentangBagi(k)}>{l}</button>
          ))}
        </div>
        <div className="aksi">
          <button className="utama" onClick={() => void bagikan()} disabled={!catatan.length}>Bagikan ringkasan</button>
          {!native() && <button onClick={cetak} disabled={!catatan.length}>Cetak</button>}
        </div>
        {pesan && <p className="redup kecil">{pesan}</p>}
      </div>
      <div className="kartu">
        <h3>Semua catatan</h3>
        {catatan.length === 0 && <p className="redup">Belum ada.</p>}
        {[...catatan].reverse().map((c) => <BarisCatatan key={c.id} c={c} hapus={hapus} ubah={ubah} />)}
      </div>
    </section>
  );
}
