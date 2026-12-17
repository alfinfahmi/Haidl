import { useEffect, useMemo, useState } from 'react';
import type { Rentang } from './engine/types';
import { hitungQadha, nama } from './shalat/qadha';
import {
  LABEL_WAKTU,
  OPSI_IHTIYATH,
  OPSI_SUDUT_ISYA,
  OPSI_SUDUT_SUBUH,
  SETELAN_SHALAT_AWAL,
  jadwalPada,
  jamDaerah,
  namaZona,
  waktuFardhuPada,
  type Lokasi,
  type NamaWaktu,
  type SetelanShalat,
} from './shalat/waktu';

const URUT: NamaWaktu[] = ['imsak', 'subuh', 'terbit', 'dhuha', 'dhuhur', 'ashar', 'maghrib', 'isya'];
const fmtTglJam = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });

// ---------------------------------------------------------------------------
// Jadwal hari ini

export function KartuJadwal({ lokasi, setelan, sekarang, keAtur }: {
  lokasi?: Lokasi;
  setelan?: SetelanShalat;
  sekarang: number;
  keAtur: () => void;
}) {
  if (!lokasi) {
    return (
      <div className="kartu">
        <h3>Jadwal shalat</h3>
        <p className="redup">Pilih lokasi agar aplikasi bisa menampilkan jadwal shalat dan menghitung shalat yang wajib diqadha.</p>
        <div className="aksi"><button className="utama" onClick={keAtur}>Atur lokasi</button></div>
      </div>
    );
  }
  const j = jadwalPada(sekarang, lokasi, setelan);
  const berikut = URUT.find((k) => j[k] > sekarang && k !== 'imsak' && k !== 'dhuha' && k !== 'terbit');
  const kini = waktuFardhuPada(sekarang, lokasi, setelan);
  return (
    <div className="kartu">
      <div className="judul-baris">
        <h3>Jadwal shalat hari ini</h3>
        <span className="redup kecil">{lokasi.nama} · {namaZona(lokasi.zona)}</span>
      </div>
      <div className="jadwal">
        {URUT.map((k) => (
          <div key={k} className={`${k === berikut ? 'berikut' : ''} ${kini && kini.nama === k ? 'kini' : ''} ${['imsak', 'terbit', 'dhuha'].includes(k) ? 'tambahan' : ''}`}>
            <small>{LABEL_WAKTU[k]}</small>
            <b>{jamDaerah(j[k], lokasi.zona)}</b>
          </div>
        ))}
      </div>
      {kini && (
        <p className="redup kecil">Sekarang waktu {LABEL_WAKTU[kini.nama]}, berakhir pukul {jamDaerah(kini.akhir, lokasi.zona)}.</p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Qadha shalat

export function KartuQadha({ rentang, lokasi, setelan, selesai, tandai, batas = 5 }: {
  rentang: Rentang[];
  lokasi?: Lokasi;
  setelan?: SetelanShalat;
  selesai: string[];
  tandai: (kunci: string, sudah: boolean) => void;
  batas?: number;
}) {
  const daftar = useMemo(() => (lokasi ? hitungQadha(rentang, lokasi, setelan) : []), [rentang, lokasi, setelan]);
  if (!lokasi || !daftar.length) return null;
  const terbaru = [...daftar].reverse().slice(0, batas);
  return (
    <div className="kartu">
      <h3>Shalat yang wajib diqadha</h3>
      {terbaru.map((q) => (
        <div key={q.t + q.jenis} className="qadha">
          <p className="kecil redup">
            {q.hukum === 'haid' ? 'Haid' : 'Nifas'} {q.jenis === 'datang' ? 'datang' : 'berhenti'} · {fmtTglJam.format(q.t)}, pukul {jamDaerah(q.t, lokasi.zona)}
          </p>
          <div className="centang">
            {q.shalat.map((f) => {
              const k = `${q.t}-${f}`;
              const sudah = selesai.includes(k);
              return (
                <label key={k} className={`cek ${sudah ? 'sudah' : ''}`}>
                  <input type="checkbox" checked={sudah} onChange={(e) => tandai(k, e.target.checked)} />
                  {nama(f)}{q.jenis === 'datang' ? ' (bila belum dikerjakan)' : ''}
                </label>
              );
            })}
          </div>
          <p className="alasan">{q.alasan}</p>
        </div>
      ))}
      <p className="redup kecil">Perkiraan waktu shalat tersingkat: 1 menit per rakaat. Centang bila sudah diqadha.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Pengaturan lokasi

type Baris = [string, string, string, number, number, number, number];
let cache: Promise<Baris[]> | null = null;
function muatKecamatan() {
  cache ??= fetch('data/kecamatan.json').then((r) => r.json() as Promise<Baris[]>);
  return cache;
}
const keLokasi = (b: Baris, nama?: string): Lokasi => ({
  nama: nama ?? `${b[0]}, ${b[1].replace(/^Kabupaten /, 'Kab. ')}`,
  lat: b[3],
  lng: b[4],
  elevasi: b[5],
  zona: b[6],
});

function jarak(a: { lat: number; lng: number }, b: Baris) {
  const r = Math.PI / 180;
  const x = (b[4] - a.lng) * r * Math.cos(((a.lat + b[3]) / 2) * r);
  const y = (b[3] - a.lat) * r;
  return x * x + y * y;
}

/** Lokasi dari GPS perangkat: koordinat GPS, zona & nama dari kecamatan terdekat. */
export function lokasiDariGps(): Promise<Lokasi> {
  return new Promise((ok, gagal) => {
    if (!navigator.geolocation) return gagal(new Error('Perangkat ini tidak mendukung GPS.'));
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        try {
          const d = await muatKecamatan();
          const pos = { lat: p.coords.latitude, lng: p.coords.longitude };
          const dekat = d.reduce((a, b) => (jarak(pos, b) < jarak(pos, a) ? b : a));
          ok({
            ...keLokasi(dekat),
            nama: `${keLokasi(dekat).nama} (GPS)`,
            lat: +pos.lat.toFixed(5),
            lng: +pos.lng.toFixed(5),
            elevasi: p.coords.altitude && p.coords.altitude > 0 ? Math.round(p.coords.altitude) : dekat[5],
          });
        } catch (e) {
          gagal(e);
        }
      },
      () => gagal(new Error('Izin lokasi ditolak atau GPS tidak aktif. Silakan cari nama kecamatan.')),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10 * 60_000 },
    );
  });
}

export function SetelanLokasi({ lokasi, manual, setelan, ubahLokasi, ubahSetelan }: {
  lokasi?: Lokasi;
  manual?: boolean;
  setelan?: SetelanShalat;
  /** manual = true bila dipilih dari daftar kecamatan. */
  ubahLokasi: (l: Lokasi, manual: boolean) => void;
  ubahSetelan: (s: SetelanShalat) => void;
}) {
  const [cari, setCari] = useState('');
  const [data, setData] = useState<Baris[] | null>(null);
  const [pesan, setPesan] = useState('');
  const s = { ...SETELAN_SHALAT_AWAL, ...setelan };

  useEffect(() => {
    if (cari.length >= 3 && !data) muatKecamatan().then(setData).catch(() => setPesan('Daftar kecamatan gagal dimuat.'));
  }, [cari, data]);

  const hasil = useMemo(() => {
    if (!data || cari.length < 3) return [];
    const q = cari.toLowerCase();
    return data.filter((b) => b[0].toLowerCase().includes(q) || b[1].toLowerCase().includes(q)).slice(0, 12);
  }, [data, cari]);

  const gps = () => {
    setPesan('Mencari lokasi…');
    lokasiDariGps()
      .then((l) => { ubahLokasi(l, false); setPesan(''); })
      .catch((e: Error) => setPesan(e.message));
  };

  return (
    <div className="kartu form">
      <h3>Lokasi & jadwal shalat</h3>
      {lokasi ? (
        <p>
          <b>{lokasi.nama}</b>
          <br />
          <span className="redup kecil">
            {lokasi.lat.toFixed(4)}, {lokasi.lng.toFixed(4)} · {lokasi.elevasi} mdpl · {namaZona(lokasi.zona)}
          </span>
        </p>
      ) : (
        <p className="redup kecil">Belum ada lokasi. Izinkan akses lokasi, atau cari kecamatan (7.274 kecamatan dari data AFLAK).</p>
      )}
      <div className="pilihan">
        <button className={!manual ? 'aktif' : ''} onClick={gps}>📍 Otomatis (GPS)</button>
        <button className={manual ? 'aktif' : ''} onClick={() => setPesan('Ketik nama kecamatan atau kabupaten di bawah.')}>Pilih kecamatan</button>
      </div>
      <p className="redup kecil">{manual ? 'Lokasi tetap seperti yang dipilih.' : 'Lokasi diperbarui dari GPS setiap aplikasi dibuka.'}</p>
      <label>Cari kecamatan / kabupaten
        <input type="search" placeholder="mis. Mojoroto" value={cari} onChange={(e) => setCari(e.target.value)} />
      </label>
      {pesan && <p className="redup kecil">{pesan}</p>}
      {hasil.length > 0 && (
        <div className="daftar-lokasi">
          {hasil.map((b) => (
            <button key={b.join()} onClick={() => { ubahLokasi(keLokasi(b), true); setCari(''); setPesan(''); }}>
              <b>{b[0]}</b>
              <span className="redup kecil">{b[1]}, {b[2]}</span>
            </button>
          ))}
        </div>
      )}
      <div className="tiga">
        <label>Sudut Subuh
          <select value={s.sudutSubuh} onChange={(e) => ubahSetelan({ ...s, sudutSubuh: +e.target.value })}>
            {OPSI_SUDUT_SUBUH.map((x) => <option key={x} value={x}>{x.toFixed(1)}°</option>)}
          </select>
        </label>
        <label>Sudut Isya'
          <select value={s.sudutIsya} onChange={(e) => ubahSetelan({ ...s, sudutIsya: +e.target.value })}>
            {OPSI_SUDUT_ISYA.map((x) => <option key={x} value={x}>{x.toFixed(1)}°</option>)}
          </select>
        </label>
        <label>Ihtiyath
          <select value={s.ihtiyath} onChange={(e) => ubahSetelan({ ...s, ihtiyath: +e.target.value })}>
            {OPSI_IHTIYATH.map((x) => <option key={x} value={x}>{x} menit</option>)}
          </select>
        </label>
      </div>
      <p className="redup kecil">Perhitungan mengikuti AFLAK (Lajnah Falakiyah Ma'had Aly Lirboyo): Subuh {'\u2212'}19,8°, Isya' {'\u2212'}17,8°, ihtiyath 2 menit.</p>
    </div>
  );
}
