import { hariStr } from '../engine/hitung';
import { type Catatan, type Hukum, type Rentang } from '../engine/types';
import { HUKUM_LABEL, fmtJam } from '../ui';
import { BarisCatatan } from './Kalender';

export function Riwayat({ catatan, rentang, hapus, ubah }: {
  catatan: Catatan[];
  rentang: Rentang[];
  hapus: (id: string) => void;
  ubah: (c: Catatan) => void;
}) {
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
        <h3>Semua catatan</h3>
        {catatan.length === 0 && <p className="redup">Belum ada.</p>}
        {[...catatan].reverse().map((c) => <BarisCatatan key={c.id} c={c} hapus={hapus} ubah={ubah} />)}
      </div>
    </section>
  );
}
