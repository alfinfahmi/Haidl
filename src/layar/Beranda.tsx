import { useMemo } from 'react';
import { hariStr, hitung, hukumPada, perkiraanBerikut } from '../engine/hitung';
import { HARI, type Catatan, type Hukum, type JenisCatatan, type Rentang } from '../engine/types';
import { KalenderHijri } from '../hijri';
import { KartuJadwal, KartuQadha } from '../JadwalShalat';
import { PENAFIAN } from '../panduan';
import { LABEL_WAKTU, jadwalTanggal, jamDaerah, waktuFardhuPada, type Lokasi, type SetelanShalat } from '../shalat/waktu';
import { HUKUM_LABEL, fmtTgl, fmtJam } from '../ui';

export function Beranda({ hasil, sekarang, catatan, kal, cekDarah, masihKeluar, buka, lokasi, setelanShalat, qadhaSelesai, tandaiQadha, keAtur }: {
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
  // baru berhenti dari haid/nifas: ingatkan mandi wajib
  const hukumSebelum = terakhir?.jenis === 'berhenti' ? hukumPada(hasil, terakhir.t - 1)?.hukum : undefined;
  const baruBerhenti = terakhir && sekarang - terakhir.t < HARI && (hukumSebelum === 'haid' || hukumSebelum === 'nifas') ? hukumSebelum : null;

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
      {baruBerhenti && (
        <div className="kartu tanya">
          <h3>Wajib mandi {baruBerhenti}</h3>
          <p>Darah berhenti sejak {fmtJam.format(terakhir!.t)}. Mandilah lalu kerjakan shalat. Shalat yang waktunya masih tersisa saat darah berhenti juga wajib dikerjakan (lihat Qadha shalat di bawah).</p>
          <p className="redup kecil">Bila darah keluar lagi sebelum genap 15 hari, masa bersih ini ikut dihukumi {baruBerhenti} (qaul as-sahb). Catat lagi, aplikasi akan menghitung ulang; puasa yang dikerjakan di masa bersih itu wajib diqadha.</p>
        </div>
      )}
      {hukum === 'mutahayyirah' && (
        <div className="kartu peringatan">
          <h3>Amalan mutahayyirah (ihtiyath)</h3>
          <p className="kecil">Karena lupa kebiasaan, setiap saat mungkin haid dan mungkin suci, maka diambil yang paling hati-hati (al-Ibanah hlm. 81–87):</p>
          <ul className="kecil">
            <li><b>Seperti orang haid:</b> tidak boleh berhubungan suami istri, membaca Al-Qur'an di luar shalat, menyentuh dan membawa mushaf, berdiam di masjid.</li>
            <li><b>Seperti orang suci:</b> tetap wajib shalat fardhu, puasa Ramadan, dan boleh thawaf.</li>
            <li><b>Mandi</b> setiap akan shalat fardhu (bila waktu berhentinya darah tidak diketahui), setelah masuk waktu, lalu segera shalat.</li>
            <li><b>Puasa Ramadan</b> dikerjakan penuh, lalu wajib mengqadha. Cara qadha-nya rinci, tanyakan kepada ustadzah.</li>
          </ul>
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
