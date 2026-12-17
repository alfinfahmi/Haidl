import { useEffect, useState } from 'react';
import {
  biometrikTersedia, buatKunci, cocok, pinSah, verifikasiBiometrik, type SetelanKunci,
} from './kunci';
import { KUNCI_DATA, KUNCI_KUNCI, tulis } from './simpan';

/** Papan angka PIN. */
function PapanPin({ judul, pesan, panjang, kirim, bio }: {
  judul: string;
  pesan?: string;
  /** Kirim otomatis saat panjang ini tercapai; tanpa ini ada tombol Lanjut. */
  panjang?: number;
  kirim: (pin: string) => Promise<string | void> | string | void;
  bio?: { label: string; tekan: () => void };
}) {
  const [pin, setPin] = useState('');
  const [salah, setSalah] = useState<string | undefined>();
  const [sibuk, setSibuk] = useState(false);

  const coba = async (p: string) => {
    setSibuk(true);
    const err = await kirim(p);
    setSibuk(false);
    if (err) { setSalah(err); setPin(''); }
  };
  const tekan = (d: string) => {
    if (sibuk || pin.length >= 6) return;
    const p = pin + d;
    setPin(p);
    setSalah(undefined);
    if (panjang && p.length === panjang) void coba(p);
  };
  return (
    <div className="papan-pin">
      <h2>{judul}</h2>
      <p className={salah ? 'salah' : 'redup'}>{salah ?? pesan ?? '\u00a0'}</p>
      <div className={`titik-pin ${salah ? 'goyang' : ''}`} aria-label={`${pin.length} angka`}>
        {Array.from({ length: panjang ?? Math.max(4, pin.length) }, (_, i) => <i key={i} className={i < pin.length ? 'isi' : ''} />)}
      </div>
      <div className="tombol-pin">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} onClick={() => tekan(d)}>{d}</button>)}
        {bio ? <button className="teks" onClick={bio.tekan}>{bio.label}</button> : <span />}
        <button onClick={() => tekan('0')}>0</button>
        <button className="teks" onClick={() => { setPin(pin.slice(0, -1)); setSalah(undefined); }} aria-label="Hapus angka">⌫</button>
      </div>
      {!panjang && (
        <button className="lanjut" disabled={!pinSah(pin) || sibuk} onClick={() => coba(pin)}>Lanjut</button>
      )}
    </div>
  );
}

/** Layar yang menutupi seluruh aplikasi saat terkunci. */
export function LayarKunci({ setelan, buka }: { setelan: SetelanKunci; buka: () => void }) {
  const [bio, setBio] = useState<string | null>(null);
  const [gagal, setGagal] = useState(0);
  const [tunggu, setTunggu] = useState(0);

  const cobaBio = async () => { if (await verifikasiBiometrik()) buka(); };
  useEffect(() => {
    if (!setelan.biometrik) return;
    biometrikTersedia().then((b) => { setBio(b); if (b) void cobaBio(); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (tunggu <= 0) return;
    const id = setTimeout(() => setTunggu(tunggu - 1), 1000);
    return () => clearTimeout(id);
  }, [tunggu]);

  const lupa = () => {
    if (!confirm('PIN tidak bisa dipulihkan. Untuk membuka aplikasi, SEMUA catatan di perangkat ini harus dihapus. Lanjutkan?')) return;
    if (!confirm('Yakin? Catatan yang belum dicadangkan akan hilang selamanya.')) return;
    tulis(KUNCI_DATA, null);
    tulis(KUNCI_KUNCI, null);
    location.reload();
  };

  return (
    <div className="layar-kunci">
      <div className="logo-kunci">🔒</div>
      {tunggu > 0 ? (
        <div className="papan-pin"><h2>Terlalu banyak percobaan</h2><p className="redup">Coba lagi dalam {tunggu} detik.</p></div>
      ) : (
        <PapanPin
          judul="Kalender Haidl terkunci"
          pesan="Masukkan PIN"
          panjang={setelan.panjang}
          bio={bio ? { label: bio === 'Face ID' ? 'Face ID' : 'Sidik jari', tekan: cobaBio } : undefined}
          kirim={async (p) => {
            if (await cocok(setelan, p)) return buka();
            const n = gagal + 1;
            setGagal(n);
            if (n % 5 === 0) setTunggu(30);
            return 'PIN salah';
          }}
        />
      )}
      <button className="lupa" onClick={lupa}>Lupa PIN?</button>
    </div>
  );
}

type Langkah = { jenis: 'pasang' | 'ganti' | 'matikan'; tahap: 'lama' | 'baru' | 'ulang'; baru?: string };

/** Kartu pengaturan kunci di halaman Atur. */
export function KartuKunci({ setelan, simpan }: { setelan: SetelanKunci | null; simpan: (k: SetelanKunci | null) => void }) {
  const [bio, setBio] = useState<string | null>(null);
  const [langkah, setLangkah] = useState<Langkah | null>(null);
  useEffect(() => { biometrikTersedia().then(setBio); }, []);

  const mulai = (jenis: Langkah['jenis']) => setLangkah({ jenis, tahap: jenis === 'pasang' ? 'baru' : 'lama' });
  const judul = !langkah ? '' : langkah.tahap === 'lama' ? 'Masukkan PIN sekarang' : langkah.tahap === 'baru' ? 'Buat PIN baru (4–6 angka)' : 'Ulangi PIN baru';

  const kirim = async (p: string) => {
    if (!langkah) return;
    if (langkah.tahap === 'lama') {
      if (!setelan || !(await cocok(setelan, p))) return 'PIN salah';
      if (langkah.jenis === 'matikan') { simpan(null); setLangkah(null); return; }
      setLangkah({ ...langkah, tahap: 'baru' });
    } else if (langkah.tahap === 'baru') {
      setLangkah({ ...langkah, tahap: 'ulang', baru: p });
    } else {
      if (p !== langkah.baru) { setLangkah({ ...langkah, tahap: 'baru', baru: undefined }); return 'PIN tidak sama, ulangi dari awal'; }
      simpan(await buatKunci(p, setelan?.biometrik ?? !!bio));
      setLangkah(null);
    }
  };

  return (
    <div className="kartu">
      <h3>Kunci aplikasi</h3>
      {setelan ? (
        <>
          <p>Aktif. PIN diminta setiap aplikasi dibuka atau ditinggal lebih dari 1 menit.</p>
          {bio && (
            <label className="cek">
              <input type="checkbox" checked={setelan.biometrik} onChange={(e) => simpan({ ...setelan, biometrik: e.target.checked })} />
              Buka dengan {bio}
            </label>
          )}
          <div className="aksi">
            <button onClick={() => mulai('ganti')}>Ganti PIN</button>
            <button className="bahaya" onClick={() => mulai('matikan')}>Matikan kunci</button>
          </div>
        </>
      ) : (
        <>
          <p className="redup">Mati. Aplikasi terbuka tanpa PIN. Nyalakan bila HP sering dipinjam orang lain.</p>
          <div className="aksi"><button className="utama" onClick={() => mulai('pasang')}>Pasang PIN{bio ? ` & ${bio}` : ''}</button></div>
        </>
      )}
      <p className="redup kecil">Bila PIN lupa, catatan hanya bisa dibuka dengan menghapus semuanya. Simpan cadangan secara berkala.</p>
      {langkah && (
        <div className="latar" onClick={() => setLangkah(null)}>
          <div className="lembar" onClick={(e) => e.stopPropagation()}>
            <PapanPin key={langkah.tahap} judul={judul} kirim={kirim}
              panjang={langkah.tahap === 'lama' ? setelan?.panjang : langkah.tahap === 'ulang' ? langkah.baru?.length : undefined} />
            <div className="aksi"><button onClick={() => setLangkah(null)}>Batal</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
