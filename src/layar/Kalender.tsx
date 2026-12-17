import { useState } from 'react';
import { HARI, WARNA_LABEL, type Catatan, type Hukum, type JenisCatatan, type Rentang } from '../engine/types';
import { KalenderHijri } from '../hijri';
import { HUKUM_LABEL, fmtTgl, fmtJam, fmtBulan, awalHari } from '../ui';

const URUTAN: Hukum[] = ['haid', 'nifas', 'mutahayyirah', 'istihadhah'];

export function Kalender({ hasil, catatan, sekarang, hapus, ubah, kal, buka }: {
  hasil: Rentang[];
  catatan: Catatan[];
  sekarang: number;
  hapus: (id: string) => void;
  ubah: (c: Catatan) => void;
  kal: KalenderHijri;
  buka: (j: JenisCatatan, t: number) => void;
}) {
  const [bulan, setBulan] = useState(() => { const d = new Date(sekarang); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [pilih, setPilih] = useState<number>(awalHari(sekarang));

  const hari: number[] = [];
  const mulaiGrid = new Date(bulan);
  mulaiGrid.setDate(1 - ((bulan.getDay() + 6) % 7)); // Senin di kiri
  for (let i = 0; i < 42; i++) {
    const d = new Date(mulaiGrid);
    d.setDate(mulaiGrid.getDate() + i);
    hari.push(d.getTime());
  }

  const hukumHari = (t: number) => {
    const akhir = t + HARI;
    const di = hasil.filter((r) => r.mulai < akhir && r.akhir > t);
    for (const h of URUTAN) if (di.some((r) => r.hukum === h)) return { hukum: h, darah: di.some((r) => r.darah) };
    return { hukum: 'suci' as Hukum, darah: false };
  };

  const geser = (n: number) => setBulan(new Date(bulan.getFullYear(), bulan.getMonth() + n, 1));
  const diHari = hasil.filter((r) => r.mulai < pilih + HARI && r.akhir > pilih && (r.darah || r.hukum !== 'suci'));
  const catHari = catatan.filter((c) => c.t >= pilih && c.t < pilih + HARI);

  return (
    <section>
      <div className="navbulan">
        <button onClick={() => geser(-1)}>‹</button>
        <h2>{fmtBulan.format(bulan)}</h2>
        <button onClick={() => geser(1)}>›</button>
      </div>
      <div className="grid">
        {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((n) => <div key={n} className="nh">{n}</div>)}
        {hari.map((t) => {
          const d = new Date(t);
          const { hukum, darah } = hukumHari(t);
          const h = kal.tanggal(t);
          return (
            <button key={t} onClick={() => setPilih(t)}
              className={`hari h-${hukum} ${d.getMonth() !== bulan.getMonth() ? 'luar' : ''} ${t === pilih ? 'dipilih' : ''} ${t === awalHari(sekarang) ? 'kini' : ''}`}>
              <span>{d.getDate()}</span>
              <small>{h.hari}</small>
              {darah && <i className="titik" />}
            </button>
          );
        })}
      </div>
      <div className="legenda">
        {(['haid', 'nifas', 'istihadhah', 'mutahayyirah'] as Hukum[]).map((h) => (
          <span key={h}><i className={`kotak h-${h}`} />{HUKUM_LABEL[h]}</span>
        ))}
      </div>

      <div className="kartu">
        <h3>{fmtTgl.format(pilih)}</h3>
        <p className="redup kecil">{kal.teks(pilih)}</p>
        {diHari.length === 0 && <p className="redup">Suci, tidak ada darah.</p>}
        {diHari.map((r, i) => (
          <div key={i} className={`baris h-${r.hukum}`}>
            <b>{HUKUM_LABEL[r.hukum]}{r.sementara ? ' (sementara)' : ''}</b> · {fmtJam.format(r.mulai)} – {fmtJam.format(r.akhir)}
            {r.darah ? (r.warna ? ` · ${WARNA_LABEL[r.warna]}` : '') : ' · bersih'}
            <p className="alasan">{r.alasan}</p>
          </div>
        ))}
        {catHari.length > 0 && <h4>Catatan</h4>}
        {catHari.map((c) => <BarisCatatan key={c.id} c={c} hapus={hapus} ubah={ubah} />)}
        <p className="label" style={{ marginTop: 12 }}>Catat di tanggal ini</p>
        <div className="aksi kiri">
          {(['darah', 'berhenti', 'melahirkan'] as JenisCatatan[]).map((j) => (
            <button key={j} className={j === 'darah' ? 'utama' : ''} onClick={() => {
              const n = new Date();
              buka(j, new Date(pilih).setHours(n.getHours(), n.getMinutes(), 0, 0));
            }}>+ {j === 'darah' ? 'Darah keluar' : j === 'berhenti' ? 'Berhenti' : 'Melahirkan'}</button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BarisCatatan({ c, hapus, ubah }: { c: Catatan; hapus: (id: string) => void; ubah: (c: Catatan) => void }) {
  return (
    <div className="catatan">
      <span>
        {fmtJam.format(c.t)} · {c.jenis === 'darah' ? `Darah ${WARNA_LABEL[c.warna ?? 'merah'].toLowerCase()}${c.kental ? ', kental' : ''}${c.bau ? ', berbau' : ''}` : c.jenis === 'berhenti' ? 'Darah berhenti' : 'Melahirkan'}
      </span>
      <span className="tombol-baris">
        <button className="ubah" onClick={() => ubah(c)}>Ubah</button>
        <button className="hapus" onClick={() => confirm('Hapus catatan ini?') && hapus(c.id)}>Hapus</button>
      </span>
    </div>
  );
}
