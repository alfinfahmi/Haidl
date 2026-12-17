import { useEffect, useMemo, useState } from 'react';
import { hariStr, hitung, hukumPada, perkiraanBerikut } from './engine/hitung';
import { HARI, WARNA_LABEL, type Catatan, type Hukum, type JenisCatatan, type Rentang, type Warna } from './engine/types';
import { KalenderHijri, NAMA_BULAN, SETELAN_HIJRI_AWAL, kunciBulan, type SistemHijri } from './hijri';
import { KartuJadwal, KartuQadha, SetelanLokasi } from './JadwalShalat';
import { PANDUAN, PENAFIAN } from './panduan';
import { LABEL_WAKTU, jadwalTanggal, jamDaerah, waktuFardhuPada, type Lokasi, type SetelanShalat } from './shalat/waktu';
import { KartuKunci, LayarKunci } from './LayarKunci';
import { useKunci } from './kunci';
import { bacaCadangan, idBaru, TEMA, useData, type Data, type ModeTampilan } from './store';

type Tab = 'beranda' | 'kalender' | 'riwayat' | 'panduan' | 'pengaturan';

const HUKUM_LABEL: Record<Hukum, string> = {
  haid: 'Haid',
  nifas: 'Nifas',
  istihadhah: 'Istihadhah',
  suci: 'Suci',
  mutahayyirah: 'Mutahayyirah',
};

const WARNA_DARAH: Record<Warna, string> = {
  hitam: '#2b1416',
  merah: '#b3172f',
  asyqar: '#c8563a',
  kuning: '#d8a326',
  keruh: '#9a8a6f',
};

const fmtTgl = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fmtJam = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const fmtTglPendek = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtBulan = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });

const dua = (n: number) => String(n).padStart(2, '0');
/** Tanggal & jam lokal perangkat (tanpa konversi UTC). */
function keTanggal(t: number) {
  const d = new Date(t);
  return `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`;
}
function keJam(t: number) {
  const d = new Date(t);
  return `${dua(d.getHours())}:${dua(d.getMinutes())}`;
}
function dariInput(tgl: string, jam: string) {
  const [y, m, d] = tgl.split('-').map(Number);
  const [h, mi] = jam.split(':').map(Number);
  return new Date(y, m - 1, d, h || 0, mi || 0).getTime();
}

function awalHari(t: number) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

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
        {tab === 'riwayat' && <Riwayat catatan={data.catatan} rentang={hasil.rentang} hapus={hapus} ubah={ubah} />}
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

// ---------------------------------------------------------------------------

function Beranda({ hasil, sekarang, catatan, kal, cekDarah, masihKeluar, buka, lokasi, setelanShalat, qadhaSelesai, tandaiQadha, keAtur }: {
  lokasi?: Lokasi;
  setelanShalat?: SetelanShalat;
  qadhaSelesai: string[];
  tandaiQadha: (k: string, sudah: boolean) => void;
  keAtur: () => void;
  hasil: ReturnType<typeof hitung>;
  sekarang: number;
  catatan: Catatan[];
  kal: KalenderHijri;
  cekDarah?: number;
  masihKeluar: () => void;
  buka: (j: JenisCatatan) => void;
}) {
  const kini = hukumPada(hasil, sekarang - 1);
  const terakhir = [...catatan].filter((c) => c.t <= sekarang).pop();
  const berdarah = terakhir?.jenis === 'darah';
  const blok = kini ? gabungBlok(hasil.rentang, kini) : null;
  const berikut = perkiraanBerikut(hasil);
  const hutang = useMemo(() => kal.hutangPuasa(hasil.rentang, lokasi ? (t) => {
    const d = new Date(t);
    const j = jadwalTanggal(d.getFullYear(), d.getMonth() + 1, d.getDate(), lokasi, setelanShalat);
    return [j.subuh, j.maghrib];
  } : undefined), [kal, hasil.rentang, lokasi, setelanShalat]);
  const hukum: Hukum = kini?.hukum ?? 'suci';
  // pengingat bila "darah berhenti" mungkin lupa dicatat
  // Dengan lokasi: tanyakan di setiap waktu shalat yang sudah masuk dan belum diperiksa sejak awal waktunya.
  // Tanpa lokasi: tanyakan bila catatan terakhir sudah lebih dari 24 jam.
  const waktuKini = lokasi ? waktuFardhuPada(sekarang, lokasi, setelanShalat) : null;
  const diperiksa = Math.max(terakhir?.t ?? 0, cekDarah ?? 0);
  const tanyaDarah = berdarah && terakhir && (lokasi ? !!waktuKini && diperiksa < waktuKini.mulai : sekarang - diperiksa >= HARI);
  const hariKe = blok ? Math.floor((sekarang - blok.mulai) / HARI) + 1 : 0;
  const batas = kini?.sementara && blok ? BATAS_HARI[hukum] : undefined;
  const dekatBatas = batas !== undefined && hariKe >= batas - 2;

  return (
    <section>
      <div className={`status h-${hukum}`}>
        <Cincin hukum={hukum} mulai={blok && hukum !== 'suci' ? blok.mulai : hasil.haidTerakhir?.akhir ?? null} sekarang={sekarang} />
        <p className="label">Hukum saat ini</p>
        <h2>{HUKUM_LABEL[hukum]}{kini?.sementara ? <span className="lencana">sementara</span> : null}</h2>
        {blok && hukum !== 'suci' && (
          <p>Sejak {fmtJam.format(blok.mulai)} · {hariStr(Math.max(0, sekarang - blok.mulai)).replace(/ 0 jam$/, '')}</p>
        )}
        {kini && hukum !== 'suci' && <p className="alasan">{kini.alasan}</p>}
        {(!kini || hukum === 'suci') && (
          <p className="alasan">{catatan.length ? 'Tidak ada darah yang tercatat saat ini.' : 'Belum ada catatan. Mulailah dengan mencatat saat darah keluar.'}</p>
        )}
      </div>

      {tanyaDarah && (
        <div className="kartu tanya">
          <h3>Apakah darah masih keluar?</h3>
          {waktuKini && lokasi ? (
            <p>Sudah masuk waktu {LABEL_WAKTU[waktuKini.nama]} (sampai pukul {jamDaerah(waktuKini.akhir, lokasi.zona)}). Periksalah apakah darah sudah berhenti sebelum waktu ini habis: bila sudah suci, wajib mandi dan shalat {LABEL_WAKTU[waktuKini.nama]} (hlm. 33, 44).</p>
          ) : (
            <p>Catatan terakhir: darah keluar sejak {fmtJam.format(terakhir!.t)}. Bila sebenarnya sudah berhenti, catat waktu berhentinya agar hukumnya tidak keliru dihitung sebagai istihadhah.</p>
          )}
          <div className="aksi">
            <button onClick={masihKeluar}>Masih keluar</button>
            <button className="utama" onClick={() => buka('berhenti')}>Sudah berhenti</button>
          </div>
        </div>
      )}
      {dekatBatas && (
        <div className="kartu peringatan">
          Hari ke-{hariKe} dari paling lama {batas} hari {hukum}. Bila darah melewati {batas} hari, hukumnya akan dihitung ulang
          {hukum === 'haid' ? ' (mustahadhah: dikembalikan ke tamyiz atau kebiasaan)' : ' (sebagian menjadi istihadhah)'} dan shalat yang ditinggalkan sesudah batas itu wajib diqadha.
        </div>
      )}

      <div className="aksi-besar">
        <button className="utama" onClick={() => buka('darah')}><span className="ik">💧</span>{berdarah ? 'Warna berubah' : 'Darah keluar'}</button>
        <button disabled={!berdarah} onClick={() => buka('berhenti')}><span className="ik">✓</span>Darah berhenti</button>
        <button onClick={() => buka('melahirkan')}><span className="ik">👶</span>Melahirkan</button>
      </div>

      <KartuJadwal lokasi={lokasi} setelan={setelanShalat} sekarang={sekarang} keAtur={keAtur} />
      <KartuQadha rentang={hasil.rentang} lokasi={lokasi} setelan={setelanShalat} selesai={qadhaSelesai} tandai={tandaiQadha} />

      <div className="kartu">
        <h3>Kebiasaan (‘adah)</h3>
        {hasil.adah ? (
          <p>Haid {hariStr(hasil.adah.haid)}, suci {hariStr(hasil.adah.suci)}.</p>
        ) : (
          <p className="redup">Belum ada kebiasaan tercatat (mubtada'ah).</p>
        )}
        {hasil.adahNifas !== null && <p>Nifas {hariStr(hasil.adahNifas)}.</p>}
        {berikut && berikut > sekarang && (
          <p>Perkiraan haid berikutnya: <b>{fmtTgl.format(berikut)}</b></p>
        )}
      </div>

      {Object.keys(hutang).length > 0 && (
        <div className="kartu">
          <h3>Hutang puasa Ramadan</h3>
          {Object.entries(hutang).map(([th, hari]) => (
            <p key={th}>Ramadan {th} H: <b>{hari.length} hari</b></p>
          ))}
          <p className="redup kecil">{lokasi ? `Haid/nifas yang mengenai waktu Subuh sampai Maghrib di ${lokasi.nama}.` : 'Perkiraan: haid/nifas yang mengenai siang hari (±04.00–18.00). Atur lokasi agar memakai jadwal Subuh & Maghrib.'}</p>
        </div>
      )}

      {hasil.peringatan.map((p) => (
        <div className="kartu peringatan" key={p}>{p}</div>
      ))}
      <p className="penafian">{PENAFIAN}</p>
    </section>
  );
}

const BATAS_HARI: Partial<Record<Hukum, number>> = { haid: 15, nifas: 60 };

function Cincin({ hukum, mulai, sekarang }: { hukum: Hukum; mulai: number | null; sekarang: number }) {
  if (mulai === null) return null;
  const hari = Math.max(0, (sekarang - mulai) / HARI);
  const batas = BATAS_HARI[hukum] ?? 30;
  const r = 30;
  const k = 2 * Math.PI * r;
  const isi = Math.min(1, hari / batas);
  return (
    <div className="cincin" aria-label={`Hari ke-${Math.floor(hari) + 1}`}>
      <svg viewBox="0 0 72 72">
        <circle cx="36" cy="36" r={r} className="jalur" />
        <circle cx="36" cy="36" r={r} className="isi" strokeDasharray={`${k * isi} ${k}`} transform="rotate(-90 36 36)" />
      </svg>
      <div><b>{Math.floor(hari) + 1}</b><small>{hukum === 'suci' ? 'hari suci' : `dari ${batas}`}</small></div>
    </div>
  );
}

function gabungBlok(r: Rentang[], kini: Rentang) {
  const i = r.indexOf(kini);
  let mulai = kini.mulai;
  for (let j = i - 1; j >= 0 && r[j].hukum === kini.hukum && r[j].akhir === mulai; j--) mulai = r[j].mulai;
  return { mulai };
}

// ---------------------------------------------------------------------------

function FormCatatan({ awal, tutup, simpan }: {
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

// ---------------------------------------------------------------------------

const URUTAN: Hukum[] = ['haid', 'nifas', 'mutahayyirah', 'istihadhah'];

function Kalender({ hasil, catatan, sekarang, hapus, ubah, kal, buka }: {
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

function BarisCatatan({ c, hapus, ubah }: { c: Catatan; hapus: (id: string) => void; ubah: (c: Catatan) => void }) {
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

// ---------------------------------------------------------------------------

function Riwayat({ catatan, rentang, hapus, ubah }: {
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

function Panduan() {
  const [buka, setBuka] = useState<number | null>(0);
  return (
    <section>
      <div className="kartu">
        <h3>al-Ibanah wal-Ifadah</h3>
        <p className="kecil">fi Ahkam al-Haidh wan-Nifas wal-Istihadhah, karya as-Sayyid ‘Abdurrahman bin ‘Abdillah bin ‘Abdil Qadir as-Saqqaf, mazhab Syafi‘i. Ringkasan berikut menjadi dasar perhitungan aplikasi ini.</p>
      </div>
      {PANDUAN.map((b, i) => (
        <div className="kartu bab" key={b.judul}>
          <button className="judulbab" onClick={() => setBuka(buka === i ? null : i)}>{b.judul}<span>{buka === i ? '−' : '+'}</span></button>
          {buka === i && <ul>{b.isi.map((x) => <li key={x}>{x}</li>)}</ul>}
        </div>
      ))}
      <p className="penafian">{PENAFIAN}</p>
    </section>
  );
}

function Pengaturan({ data, setData, kal, sekarang, kunci }: {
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
      <SetelanLokasi lokasi={data.lokasi} setelan={data.shalat}
        ubahLokasi={(l) => setData((d) => ({ ...d, lokasi: l }))}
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
