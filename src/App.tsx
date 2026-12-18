import { useEffect, useMemo, useState } from 'react';
import { hitung } from './engine/hitung';
import { type Catatan, type JenisCatatan } from './engine/types';
import { KalenderHijri, SETELAN_HIJRI_AWAL } from './hijri';
import { LayarKunci } from './LayarKunci';
import { useKunci } from './kunci';
import { rencanaPengingat, useSinkronPengingat } from './pengingat';
import { lokasiDariGps } from './JadwalShalat';
import { idBaru, TEMA, useData } from './store';
import { fmtTglPendek } from './ui';
import { Beranda } from './layar/Beranda';
import { FormCatatan } from './layar/FormCatatan';
import { Kalender } from './layar/Kalender';
import { Riwayat } from './layar/Riwayat';
import { Panduan } from './layar/Panduan';
import { Pengaturan } from './layar/Pengaturan';

type Tab = 'beranda' | 'kalender' | 'riwayat' | 'panduan' | 'pengaturan';

export default function App() {
  const [data, setData] = useData();
  const kunci = useKunci();
  const [tab, setTab] = useState<Tab>('beranda');
  const [sekarang, setSekarang] = useState(Date.now());
  const [form, setForm] = useState<{ jenis: JenisCatatan; t: number; lama?: Catatan } | null>(null);

  useEffect(() => {
    const id = setInterval(() => setSekarang(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  const tema = TEMA.some((t) => t.id === data.tampilan?.tema) ? data.tampilan!.tema : 'mawar';
  const mode = data.tampilan?.mode ?? 'otomatis';
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.tema = tema;
    el.dataset.mode = mode;
    const gelap = mode === 'gelap' || (mode === 'otomatis' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(el).getPropertyValue(gelap ? '--latar' : '--utama').trim());
  }, [tema, mode]);

  const hasil = useMemo(() => hitung(data.catatan, data.profil, sekarang), [data.catatan, data.profil, sekarang]);
  const kal = useMemo(() => new KalenderHijri(data.hijri ?? SETELAN_HIJRI_AWAL), [data.hijri]);

  const tambah = (c: Omit<Catatan, 'id'>) =>
    setData((d) => ({ ...d, catatan: [...d.catatan, { ...c, id: idBaru() }].sort((a, b) => a.t - b.t) }));
  const hapus = (id: string) => setData((d) => ({ ...d, catatan: d.catatan.filter((c) => c.id !== id) }));
  const ganti = (c: Catatan) =>
    setData((d) => ({ ...d, catatan: d.catatan.map((x) => (x.id === c.id ? c : x)).sort((a, b) => a.t - b.t) }));
  const ubah = (c: Catatan) => setForm({ jenis: c.jenis, t: c.t, lama: c });

  // Lokasi bawaan: otomatis dari GPS setiap aplikasi dibuka (kecuali dipilih sendiri dari daftar kecamatan).
  const terkunci = kunci.terkunci && !!kunci.setelan;
  useEffect(() => {
    if (terkunci || data.lokasiManual) return;
    lokasiDariGps()
      .then((l) => setData((d) => (d.lokasiManual ? d : { ...d, lokasi: l })))
      .catch(() => { /* tetap pakai lokasi terakhir; bisa dipilih manual di Atur */ });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terkunci, data.lokasiManual]);

  const rencana = useMemo(
    () => rencanaPengingat({ catatan: data.catatan, hasil, sekarang, cekDarah: data.cekDarah, lokasi: data.lokasi, shalat: data.shalat }),
    [data.catatan, hasil, sekarang, data.cekDarah, data.lokasi, data.shalat],
  );
  useSinkronPengingat(!!data.pengingat, rencana);

  if (kunci.terkunci && kunci.setelan) return <LayarKunci setelan={kunci.setelan} buka={kunci.buka} />;

  return (
    <div className="app">
      <header className="atas">
        <h1>Kalender Haidl</h1>
        <p className="sub">{fmtTglPendek.format(sekarang)} · {kal.teks(sekarang)}</p>
      </header>
      <main>
        {tab === 'beranda' && (
          <Beranda hasil={hasil} sekarang={sekarang} catatan={data.catatan} kal={kal} cekDarah={data.cekDarah}
            masihKeluar={() => setData((d) => ({ ...d, cekDarah: Date.now() }))}
            lokasi={data.lokasi} setelanShalat={data.shalat} qadhaSelesai={data.qadhaSelesai ?? []}
            tandaiQadha={(k, sudah) => setData((d) => ({ ...d, qadhaSelesai: sudah ? [...(d.qadhaSelesai ?? []), k] : (d.qadhaSelesai ?? []).filter((x) => x !== k) }))}
            keAtur={() => setTab('pengaturan')}
            buka={(jenis) => setForm({ jenis, t: Date.now() })} />
        )}
        {tab === 'kalender' && (
          <Kalender hasil={hasil.rentang} catatan={data.catatan} sekarang={sekarang} hapus={hapus} ubah={ubah} kal={kal}
            buka={(jenis, t) => setForm({ jenis, t })} />
        )}
        {tab === 'riwayat' && <Riwayat catatan={data.catatan} hasil={hasil} kal={kal} hapus={hapus} ubah={ubah} />}
        {tab === 'panduan' && <Panduan />}
        {tab === 'pengaturan' && <Pengaturan data={data} setData={setData} kal={kal} sekarang={sekarang} kunci={kunci} />}
      </main>
      <nav className="bawah">
        {(
          [
            ['beranda', 'Beranda', '◉'],
            ['kalender', 'Kalender', '▦'],
            ['riwayat', 'Riwayat', '☰'],
            ['panduan', 'Panduan', '✎'],
            ['pengaturan', 'Atur', '⚙'],
          ] as [Tab, string, string][]
        ).map(([k, l, i]) => (
          <button key={k} className={tab === k ? 'aktif' : ''} onClick={() => setTab(k)}>
            <span className="ikon">{i}</span>
            {l}
          </button>
        ))}
      </nav>
      {form && <FormCatatan awal={form} tutup={() => setForm(null)} simpan={(c) => { if (form.lama) ganti({ ...c, id: form.lama.id }); else tambah(c); setForm(null); }} />}
    </div>
  );
}
