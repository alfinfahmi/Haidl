import { useState } from 'react';
import { WARNA_LABEL, type Catatan, type JenisCatatan, type Warna } from '../engine/types';
import { WARNA_DARAH, fmtTgl, keTanggal, keJam, dariInput } from '../ui';

export function FormCatatan({ awal, tutup, simpan }: {
  awal: { jenis: JenisCatatan; t: number; lama?: Catatan };
  tutup: () => void;
  simpan: (c: Omit<Catatan, 'id'>) => void;
}) {
  const [jenis, setJenis] = useState<JenisCatatan>(awal.jenis);
  const [tgl, setTgl] = useState(keTanggal(awal.t));
  const [jam, setJam] = useState(keJam(awal.t));
  const [ubahWaktu, setUbahWaktu] = useState(!!awal.lama || awal.jenis === 'berhenti');
  const t = dariInput(tgl, jam);
  const [warna, setWarna] = useState<Warna>(awal.lama?.warna ?? 'merah');
  const [kental, setKental] = useState(!!awal.lama?.kental);
  const [bau, setBau] = useState(!!awal.lama?.bau);

  return (
    <div className="latar" onClick={tutup}>
      <div className="lembar" onClick={(e) => e.stopPropagation()}>
        <h3>{awal.lama ? 'Ubah catatan' : 'Catatan baru'}</h3>
        <div className="pilihan">
          {(['darah', 'berhenti', 'melahirkan'] as JenisCatatan[]).map((j) => (
            <button key={j} className={jenis === j ? 'aktif' : ''} onClick={() => setJenis(j)}>
              {j === 'darah' ? 'Darah keluar' : j === 'berhenti' ? 'Berhenti' : 'Melahirkan'}
            </button>
          ))}
        </div>
        <div className="waktu">
          <div>
            <p className="label">Waktu</p>
            <p className="waktu-isi">{fmtTgl.format(t)}, pukul {jam.replace(':', '.')}</p>
            {!ubahWaktu && Math.abs(t - Date.now()) < 120_000 && <p className="redup kecil">Sekarang</p>}
          </div>
          <button className="kecil-tombol" onClick={() => setUbahWaktu(!ubahWaktu)}>{ubahWaktu ? 'Selesai' : 'Ubah'}</button>
        </div>
        {ubahWaktu && (
          <div className="dua">
            <label>Tanggal<input type="date" value={tgl} onChange={(e) => e.target.value && setTgl(e.target.value)} /></label>
            <label>Jam<input type="time" value={jam} onChange={(e) => e.target.value && setJam(e.target.value)} /></label>
          </div>
        )}
        {jenis === 'darah' && (
          <>
            <p className="label">Warna darah</p>
            <div className="warna">
              {(Object.keys(WARNA_LABEL) as Warna[]).map((w) => (
                <button key={w} className={warna === w ? 'aktif' : ''} onClick={() => setWarna(w)}>
                  <span className="bulat" style={{ background: WARNA_DARAH[w] }} />
                  {WARNA_LABEL[w]}
                </button>
              ))}
            </div>
            <label className="cek"><input type="checkbox" checked={kental} onChange={(e) => setKental(e.target.checked)} /> Kental</label>
            <label className="cek"><input type="checkbox" checked={bau} onChange={(e) => setBau(e.target.checked)} /> Berbau tidak sedap</label>
            <p className="redup kecil">Jika warna berubah di tengah jalan, tambahkan catatan "Darah keluar" baru dengan warna yang baru.</p>
          </>
        )}
        {jenis === 'berhenti' && <p className="redup kecil">Berhenti berarti kapas yang dimasukkan keluar bersih, tanpa kuning atau keruh (hlm. 33).</p>}
        {jenis === 'melahirkan' && <p className="redup kecil">Saat rahim kosong. Keguguran berupa ‘alaqah atau mudhghah juga termasuk (hlm. 37).</p>}
        <div className="aksi">
          <button onClick={tutup}>Batal</button>
          <button className="utama" onClick={() => {
            if (Number.isNaN(t)) return;
            simpan(jenis === 'darah' ? { t, jenis, warna, kental, bau } : { t, jenis });
          }}>Simpan</button>
        </div>
      </div>
    </div>
  );
}
