import { HARI } from '../engine/types';
import { KalenderHijri, NAMA_BULAN, SETELAN_HIJRI_AWAL, kunciBulan, type SistemHijri } from '../hijri';
import { SetelanLokasi } from '../JadwalShalat';
import { KartuKunci } from '../LayarKunci';
import { KartuPengingat } from './KartuPengingat';
import { useKunci } from '../kunci';
import { bacaCadangan, TEMA, useData, type Data, type ModeTampilan } from '../store';
import { fmtTgl } from '../ui';

export function Pengaturan({ data, setData, kal, sekarang, kunci }: {
  data: Data;
  setData: ReturnType<typeof useData>[1];
  kal: KalenderHijri;
  sekarang: number;
  kunci: ReturnType<typeof useKunci>;
}) {
  const p = data.profil;
  const ubah = (q: Partial<typeof p>) => setData((d) => ({ ...d, profil: { ...d.profil, ...q } }));
  const angka = (s: string) => (s === '' ? undefined : Math.max(0, Number(s)));

  const ekspor = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `haidl-cadangan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  const impor = (f: File) =>
    f.text().then((s) => {
      const d = bacaCadangan(s, data.tampilan);
      if (typeof d === 'string') return alert(`Cadangan tidak dapat dipulihkan. ${d}`);
      const pesan = `Pulihkan ${d.catatan.length} catatan dari cadangan ini?` +
        (data.catatan.length ? ` ${data.catatan.length} catatan yang ada sekarang akan diganti.` : '');
      if (confirm(pesan)) setData(d);
    });

  const tampilan = { tema: 'mawar', mode: 'otomatis' as ModeTampilan, ...data.tampilan };
  if (!TEMA.some((t) => t.id === tampilan.tema)) tampilan.tema = 'mawar';
  const ubahTampilan = (q: Partial<typeof tampilan>) => setData((d) => ({ ...d, tampilan: { ...tampilan, ...q } }));

  return (
    <section>
      <div className="kartu">
        <h3>Warna tema</h3>
        <div className="tema">
          {TEMA.map((t) => (
            <button key={t.id} className={tampilan.tema === t.id ? 'aktif' : ''} onClick={() => ubahTampilan({ tema: t.id })}>
              <span className="contoh" style={{ background: t.warna }} />
              {t.nama}
            </button>
          ))}
        </div>
        <h3 style={{ marginTop: 14 }}>Mode</h3>
        <div className="pilihan">
          {(['otomatis', 'terang', 'gelap'] as ModeTampilan[]).map((m) => (
            <button key={m} className={tampilan.mode === m ? 'aktif' : ''} onClick={() => ubahTampilan({ mode: m })}>
              {m === 'otomatis' ? 'Otomatis' : m === 'terang' ? 'Terang' : 'Gelap'}
            </button>
          ))}
        </div>
      </div>
      <SetelanLokasi lokasi={data.lokasi} manual={data.lokasiManual} setelan={data.shalat}
        ubahLokasi={(l, manual) => setData((d) => ({ ...d, lokasi: l, lokasiManual: manual }))}
        ubahSetelan={(x) => setData((d) => ({ ...d, shalat: x }))} />
      <SetelanKalender data={data} setData={setData} kal={kal} sekarang={sekarang} />
      <div className="kartu form">
        <h3>Data diri</h3>
        <label>Tanggal lahir (opsional, untuk syarat usia 9 tahun)
          <input type="date" value={p.tglLahir ?? ''} onChange={(e) => ubah({ tglLahir: e.target.value || undefined })} />
        </label>
        <h3>Kebiasaan sebelum memakai aplikasi</h3>
        <p className="redup kecil">Isi jika sudah pernah haid sebelumnya. Kebiasaan akan diperbarui otomatis dari catatan.</p>
        <div className="dua">
          <label>Lama haid (hari)
            <input type="number" min={1} max={15} value={p.adahAwal?.haidHari ?? ''}
              onChange={(e) => { const h = angka(e.target.value); ubah({ adahAwal: h ? { haidHari: h, suciHari: p.adahAwal?.suciHari ?? 24 } : undefined }); }} />
          </label>
          <label>Lama suci (hari)
            <input type="number" min={15} value={p.adahAwal?.suciHari ?? ''}
              onChange={(e) => { const s = angka(e.target.value); if (p.adahAwal && s) ubah({ adahAwal: { ...p.adahAwal, suciHari: s } }); }} />
          </label>
        </div>
        <label>Lama nifas biasanya (hari, opsional)
          <input type="number" min={1} max={60} value={p.adahNifasHari ?? ''} onChange={(e) => ubah({ adahNifasHari: angka(e.target.value) })} />
        </label>
        <label className="cek">
          <input type="checkbox" checked={!!p.mutahayyirah} onChange={(e) => ubah({ mutahayyirah: e.target.checked })} />
          Saya lupa kebiasaan haid saya (mutahayyirah)
        </label>
      </div>
      <KartuPengingat aktif={!!data.pengingat} ada={!!data.lokasi} ubah={(v) => setData((d) => ({ ...d, pengingat: v }))} />
      <KartuKunci setelan={kunci.setelan} simpan={kunci.simpan} />
      <div className="kartu">
        <h3>Data</h3>
        <p className="redup kecil">Semua catatan hanya tersimpan di perangkat ini.</p>
        <div className="aksi">
          <button onClick={ekspor}>Simpan cadangan</button>
          <label className="tombol">Pulihkan<input type="file" accept="application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) impor(f); }} /></label>
          <button className="bahaya" onClick={() => confirm('Hapus semua catatan?') && setData({ catatan: [], profil: {}, tampilan: data.tampilan, hijri: data.hijri })}>Hapus semua</button>
        </div>
      </div>
    </section>
  );
}

function SetelanKalender({ data, setData, kal, sekarang }: {
  data: Data;
  setData: ReturnType<typeof useData>[1];
  kal: KalenderHijri;
  sekarang: number;
}) {
  const setelan = data.hijri ?? SETELAN_HIJRI_AWAL;
  const ubah = (q: Partial<typeof setelan>) => setData((d) => ({ ...d, hijri: { ...setelan, ...q } }));
  const ini = kal.bulanPada(sekarang);
  const depan = kal.bulanPada(ini.akhir);
  const geser = (tahun: number, bulan: number, n: number) => {
    const k = kunciBulan(tahun, bulan);
    const koreksi = { ...setelan.koreksi };
    const baru = (koreksi[k] ?? 0) + n;
    if (baru) koreksi[k] = baru;
    else delete koreksi[k];
    ubah({ koreksi });
  };
  return (
    <div className="kartu">
      <h3>Kalender hijriah</h3>
      <div className="pilihan">
        {(['mabims', 'ummulqura'] as SistemHijri[]).map((m) => (
          <button key={m} className={setelan.sistem === m ? 'aktif' : ''} onClick={() => ubah({ sistem: m })}>
            {m === 'mabims' ? 'MABIMS (Indonesia)' : 'Ummul Qura (Saudi)'}
          </button>
        ))}
      </div>
      <p className="redup kecil">
        {setelan.sistem === 'mabims'
          ? 'Hisab kriteria MABIMS seperti Kemenag dan NU: hilal setinggi minimal 3° dengan elongasi minimal 6,4° saat matahari terbenam.'
          : 'Kalender resmi Arab Saudi. Awal bulannya sering lebih dulu sehari dari Indonesia.'}
        {' '}Bila hasil sidang isbat berbeda, geser tanggal 1 di bawah ini.
      </p>
      {[ini, depan].map((b) => {
        const k = setelan.koreksi[kunciBulan(b.tahun, b.bulan)] ?? 0;
        const panjang = Math.round((b.akhir - b.mulai) / HARI);
        return (
          <div className="baris-bulan" key={b.mulai}>
            <div>
              <b>1 {NAMA_BULAN[b.bulan - 1]} {b.tahun} H</b>
              <p className="redup kecil">{fmtTgl.format(b.mulai)}{k ? ` (dikoreksi ${k > 0 ? '+' : ''}${k} hari)` : ''}</p>
              {(panjang < 29 || panjang > 30) && <p className="kecil peringatan-teks">Bulan ini menjadi {panjang} hari, periksa koreksinya.</p>}
            </div>
            <span className="tombol-baris">
              <button onClick={() => geser(b.tahun, b.bulan, -1)} aria-label="Majukan sehari">−1</button>
              <button onClick={() => geser(b.tahun, b.bulan, 1)} aria-label="Mundurkan sehari">+1</button>
            </span>
          </div>
        );
      })}
    </div>
  );
}
