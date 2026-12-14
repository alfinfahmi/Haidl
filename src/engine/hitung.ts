/**
 * Mesin hukum darah wanita menurut kitab
 * «al-Ibanah wal-Ifadah fi Ahkam al-Haidh wan-Nifas wal-Istihadhah»
 * karya as-Sayyid 'Abdurrahman bin 'Abdillah bin 'Abdil Qadir as-Saqqaf (mazhab Syafi'i).
 *
 * Nomor halaman (hlm.) merujuk ke cetakan ketiga kitab tersebut.
 */
import {
  Adah,
  Catatan,
  HARI,
  Hasil,
  Hukum,
  JAM,
  Profil,
  Rentang,
  Warna,
} from './types';

export interface Segmen {
  mulai: number;
  akhir: number;
  warna: Warna;
  kekuatan: number;
  /** Darah masih keluar sampai "sekarang". */
  berlanjut: boolean;
}

const MIN_HAID = 24 * JAM; // sehari semalam (hlm. 23)
const MAKS_HAID = 15 * HARI; // 15 hari 15 malam (hlm. 23)
const MIN_SUCI = 15 * HARI; // (hlm. 34)
const MAKS_NIFAS = 60 * HARI; // (hlm. 38)
const BATAS_NIFAS = 15 * HARI; // darah > 15 hari setelah melahirkan bukan nifas (hlm. 37)
const SUCI_MUBTADAAH = 29 * HARI; // (hlm. 72)
const SEKEJAP = 60_000; // "lahzhah" untuk nifas paling sedikit

const PERINGKAT: Record<Warna, number> = { hitam: 5, merah: 4, asyqar: 3, kuning: 2, keruh: 1 };

/** Kekuatan darah: warna, lalu kental, lalu bau (hlm. 69). */
export function kekuatan(c: Pick<Catatan, 'warna' | 'kental' | 'bau'>): number {
  return PERINGKAT[c.warna ?? 'merah'] * 10 + (c.kental ? 1 : 0) + (c.bau ? 1 : 0);
}

/** Usia minimal haid: 9 tahun qamariyah taqribiyah (kurang dari 16 hari dimaafkan) (hlm. 21). */
export function batasUsia(tglLahir?: string): number {
  if (!tglLahir) return -Infinity;
  const lahir = Date.parse(tglLahir + 'T00:00:00');
  if (Number.isNaN(lahir)) return -Infinity;
  return lahir + 9 * 354.367 * HARI - 16 * HARI;
}

/** Ubah catatan menjadi potongan darah berwarna dan daftar waktu melahirkan. */
export function susunSegmen(catatan: Catatan[], sekarang: number) {
  const urut = [...catatan].filter((c) => c.t <= sekarang).sort((a, b) => a.t - b.t);
  const segmen: Segmen[] = [];
  const lahir: number[] = [];
  let aktif: Catatan | null = null;
  let mulai = 0;
  const tutup = (t: number) => {
    if (aktif && t > mulai) {
      segmen.push({
        mulai,
        akhir: t,
        warna: aktif.warna ?? 'merah',
        kekuatan: kekuatan(aktif),
        berlanjut: false,
      });
    }
  };
  for (const c of urut) {
    if (c.jenis === 'darah') {
      tutup(c.t);
      aktif = c;
      mulai = c.t;
    } else if (c.jenis === 'berhenti') {
      tutup(c.t);
      aktif = null;
    } else {
      // melahirkan: darah sebelum melahirkan bukan nifas, darah sesudahnya dipotong di sini
      tutup(c.t);
      lahir.push(c.t);
      if (aktif) mulai = c.t;
    }
  }
  if (aktif && sekarang > mulai) {
    segmen.push({
      mulai,
      akhir: sekarang,
      warna: aktif.warna ?? 'merah',
      kekuatan: kekuatan(aktif),
      berlanjut: true,
    });
  }
  // gabungkan potongan berurutan dengan kekuatan sama dan tanpa jeda
  const gabung: Segmen[] = [];
  for (const s of segmen) {
    const p = gabung[gabung.length - 1];
    if (p && p.akhir === s.mulai && p.kekuatan === s.kekuatan && !lahir.includes(s.mulai)) {
      p.akhir = s.akhir;
      p.berlanjut = s.berlanjut;
    } else gabung.push({ ...s });
  }
  return { segmen: gabung, lahir };
}

// ---------------------------------------------------------------------------

interface Jendela {
  mulai: number;
  akhir: number;
}

class Mesin {
  out: Rentang[] = [];
  adah: Adah | null;
  adahNifas: number | null;
  haidTerakhir: { mulai: number; akhir: number } | null = null;
  peringatan: string[] = [];

  constructor(
    public seg: Segmen[],
    public lahir: number[],
    public profil: Profil,
    public sekarang: number,
  ) {
    this.adah = profil.adahAwal
      ? { haid: profil.adahAwal.haidHari * HARI, suci: profil.adahAwal.suciHari * HARI }
      : null;
    this.adahNifas = profil.adahNifasHari ? profil.adahNifasHari * HARI : null;
  }

  /** Potongan darah yang beririsan dengan [a, b], dipotong ke rentang itu. */
  darahDi(a: number, b: number): Segmen[] {
    const r: Segmen[] = [];
    for (const s of this.seg) {
      if (s.akhir <= a || s.mulai >= b) continue;
      r.push({ ...s, mulai: Math.max(s.mulai, a), akhir: Math.min(s.akhir, b) });
    }
    return r;
  }

  jumlahDarah(a: number, b: number) {
    return this.darahDi(a, b).reduce((n, s) => n + (s.akhir - s.mulai), 0);
  }

  /** Ada darah yang melewati titik t (mulai sebelum t dan berakhir sesudah t). */
  darahMelewati(t: number) {
    return (
      this.seg.some((s) => s.mulai <= t && s.akhir > t) &&
      this.seg.some((s) => s.mulai < t && s.akhir >= t)
    );
  }

  lahirBerikut(t: number) {
    return this.lahir.find((b) => b > t) ?? Infinity;
  }

  /** Ujung rangkaian darah mulai t: berlanjut selama jeda bersih < 15 hari dan tidak ada kelahiran. */
  ujungRangkaian(t: number): number {
    const batasLahir = this.lahirBerikut(t);
    let ujung = t;
    for (const s of this.seg) {
      if (s.akhir <= t) continue;
      if (s.mulai >= batasLahir) break;
      if (s.mulai - ujung >= MIN_SUCI && ujung > t) break;
      ujung = Math.max(ujung, s.akhir);
    }
    return ujung;
  }

  /**
   * Tulis hukum untuk [a, b]: darah di dalam salah satu `masa` dihukumi `hukumMasa`,
   * darah lainnya `hukumLain`; bersih di sela darah dalam satu masa ikut `hukumMasa` (qaul as-sahb).
   */
  tulis(
    a: number,
    b: number,
    masa: Jendela[],
    hukumMasa: Hukum,
    alasanMasa: string,
    hukumLain: Hukum,
    alasanLain: string,
    sementara = false,
  ) {
    const darah = this.darahDi(a, b);
    // pecah potongan darah di batas setiap masa
    const titik = new Set<number>();
    for (const m of masa) {
      titik.add(m.mulai);
      titik.add(m.akhir);
    }
    const potong: Segmen[] = [];
    for (const s of darah) {
      const ts = [...titik].filter((x) => x > s.mulai && x < s.akhir).sort((x, y) => x - y);
      let m = s.mulai;
      for (const x of [...ts, s.akhir]) {
        potong.push({ ...s, mulai: m, akhir: x });
        m = x;
      }
    }
    const dalam = (s: { mulai: number; akhir: number }) =>
      masa.find((m) => s.mulai >= m.mulai && s.akhir <= m.akhir);
    for (const s of potong) {
      const m = dalam(s);
      this.out.push({
        mulai: s.mulai,
        akhir: s.akhir,
        hukum: m ? hukumMasa : hukumLain,
        darah: true,
        warna: s.warna,
        alasan: m ? alasanMasa : alasanLain,
        sementara: sementara || undefined,
      });
    }
    // bersih di sela-sela darah
    for (let i = 0; i + 1 < potong.length; i++) {
      const x = potong[i];
      const y = potong[i + 1];
      if (y.mulai <= x.akhir) continue;
      const mx = dalam(x);
      const sama = mx && mx === dalam(y);
      this.out.push({
        mulai: x.akhir,
        akhir: y.mulai,
        hukum: sama ? hukumMasa : 'suci',
        darah: false,
        alasan: sama
          ? `Bersih (naqa') di sela darah ${hukumMasa} ikut dihukumi ${hukumMasa} menurut qaul as-sahb (hlm. 26–27, 39).`
          : 'Bersih dari darah: suci.',
        sementara: sementara || undefined,
      });
    }
  }

  catatHaid(mulai: number, akhir: number, perbaruiAdah: boolean) {
    if (perbaruiAdah) {
      const suci = this.haidTerakhir ? mulai - this.haidTerakhir.akhir : this.adah?.suci;
      this.adah = { haid: akhir - mulai, suci: suci ?? SUCI_MUBTADAAH };
    }
    this.haidTerakhir = { mulai, akhir };
  }

  // -------------------------------------------------------------------------
  // Tamyiz (hlm. 63–75, 89–95)

  /**
   * Cari masa darah kuat (qawi) mulai `dari` sampai `ujung`.
   * Mengembalikan daftar masa haid berdasarkan tamyiz, atau null jika syarat tamyiz tidak terpenuhi
   * pada siklus pertama.
   */
  tamyiz(dari: number, ujung: number, nifas = false): { masa: Jendela[]; gagalDi?: number } | null {
    const darah = this.darahDi(dari, ujung);
    if (darah.length === 0) return null;
    const Q = Math.max(...darah.map((s) => s.kekuatan));
    const lemah = Math.min(...darah.map((s) => s.kekuatan));
    if (Q === lemah) return null; // satu sifat saja: ghairu mumayyizah
    const kuat = darah.filter((s) => s.kekuatan === Q);
    const masa: Jendela[] = [];
    let i = 0;
    const batas = nifas ? MAKS_NIFAS : MAKS_HAID;
    while (i < kuat.length) {
      const q1 = kuat[i].mulai;
      // syarat 2: darah kuat yang bersambung tidak melebihi batas maksimal
      if (kuat[i].akhir - q1 > batas) return masa.length ? { masa, gagalDi: q1 } : null;
      // kumpulkan blok kuat yang selesai dalam batas (yang melewati batas tidak diikutkan)
      let e = kuat[i].akhir;
      let j = i + 1;
      while (j < kuat.length && kuat[j].akhir <= q1 + batas) {
        e = kuat[j].akhir;
        j++;
      }
      // syarat 1: darah kuat tidak kurang dari sehari semalam (nifas: tidak ada batas minimal)
      if (!nifas && this.jumlahDarahKuat(q1, e, Q) < MIN_HAID) return masa.length ? { masa, gagalDi: q1 } : null;
      // darah "lebih kuat" berikutnya (ashbah) yang langsung menyambung ikut, selama total ≤ batas
      // dan sesudahnya ada darah yang lebih lemah (hlm. 69–70)
      e = this.gabungAshbah(e, ujung, Q, lemah, q1 + batas);
      // syarat 3 & 4: darah lemah sesudahnya bersambung minimal 15 hari selama darah terus keluar
      const berikut = kuat[j];
      if (berikut && berikut.mulai - e < MIN_SUCI) {
        const akhirBlok = berikut.akhir;
        const darahBerhentiSetelahnya = this.jumlahDarah(akhirBlok, ujung) === 0;
        const blokPanjang = akhirBlok - berikut.mulai > batas;
        if (!darahBerhentiSetelahnya || blokPanjang || berikut.berlanjut) {
          return masa.length ? { masa, gagalDi: q1 } : null;
        }
        // darah kuat terakhir yang muncul sebelum 15 hari lalu darah berhenti: istihadhah (hlm. 71)
        masa.push({ mulai: q1, akhir: e });
        return { masa };
      }
      if (!berikut && ujung - e < MIN_SUCI) {
        // darah berhenti sebelum lemahnya genap 15 hari: syarat 3 tidak berlaku (hlm. 65, 75)
      }
      masa.push({ mulai: q1, akhir: e });
      if (nifas) return { masa };
      i = j;
    }
    return { masa };
  }

  jumlahDarahKuat(a: number, b: number, Q: number) {
    return this.darahDi(a, b)
      .filter((s) => s.kekuatan === Q)
      .reduce((n, s) => n + (s.akhir - s.mulai), 0);
  }

  gabungAshbah(e: number, ujung: number, Q: number, lemah: number, batas: number) {
    const sesudah = this.darahDi(e, ujung);
    if (!sesudah.length || sesudah[0].mulai !== e) return e;
    const s2 = sesudah[0].kekuatan;
    if (s2 >= Q || s2 <= lemah) return e;
    let akhir = e;
    let k = 0;
    while (k < sesudah.length && sesudah[k].mulai === akhir && sesudah[k].kekuatan === s2) {
      akhir = sesudah[k].akhir;
      k++;
    }
    const adaLebihLemah = sesudah.slice(k).some((s) => s.kekuatan < s2);
    if (akhir <= batas && adaLebihLemah) return akhir;
    return e;
  }

  /** Masa haid berulang (radd) mulai `mulai` sampai `ujung`. */
  radd(mulai: number, ujung: number, haid: number, suci: number): Jendela[] {
    const r: Jendela[] = [];
    let t = mulai;
    while (t < ujung && r.length < 1000) {
      r.push({ mulai: t, akhir: Math.min(t + haid, ujung) });
      t += haid + Math.max(suci, MIN_SUCI);
    }
    return r;
  }

  // -------------------------------------------------------------------------
  // Mustahadhah dalam haid (hlm. 61–87)

  mustahadhahHaid(S: number, E: number, elig: number) {
    const masa: Jendela[] = [];
    let alasan = '';
    let perbaruiAdah = false;
    // suci sebelum darah ini menjadi bagian dari daur kebiasaan (hlm. 79)
    if (this.adah && this.haidTerakhir && S - this.haidTerakhir.akhir >= MIN_SUCI) {
      this.adah = { ...this.adah, suci: S - this.haidTerakhir.akhir };
    }
    const ujungHaid = (m: Jendela[]) => (m.length ? m[m.length - 1] : null);

    if (this.profil.mutahayyirah && !this.adah) {
      this.tulis(
        S,
        E,
        [{ mulai: S, akhir: E }],
        'mutahayyirah',
        'Mutahayyirah (lupa kebiasaan): wajib ihtiyath. Diperlakukan seperti haid dalam hal suami, membaca Al-Qur’an di luar shalat, menyentuh mushaf, berdiam di masjid; seperti suci dalam hal shalat, puasa, thawaf, mandi tiap shalat fardhu jika waktu berhenti darah tidak diketahui (hlm. 81–87).',
        'istihadhah',
        '',
      );
      return;
    }

    let t = this.tamyiz(S, E);
    let awalTamyiz = S;
    // Mu'tadah: jika antara masa kebiasaan dan darah kuat ada minimal 15 hari, masa kebiasaan
    // tetap haid dan darah kuat menjadi haid baru (hlm. 74).
    if (t && this.adah && t.masa[0].mulai - S >= this.adah.haid + MIN_SUCI) {
      masa.push({ mulai: S, akhir: S + this.adah.haid });
      awalTamyiz = S + this.adah.haid + MIN_SUCI;
      t = this.tamyiz(awalTamyiz, E);
    }
    if (t && t.masa[0].mulai < elig) t = null;
    if (t) {
      masa.push(...t.masa);
      alasan = this.adah
        ? "Mu'tadah mumayyizah: darah kuat adalah haid, darah lemah istihadhah; tamyiz didahulukan atas kebiasaan (hlm. 74)."
        : "Mubtada'ah mumayyizah: darah kuat adalah haid, darah lemah — walau lama — istihadhah (hlm. 63–67).";
      perbaruiAdah = true;
      if (t.gagalDi !== undefined) {
        const terakhir = ujungHaid(masa)!;
        const sebelum = masa.length >= 2 ? masa[masa.length - 2] : null;
        const suci = sebelum ? terakhir.mulai - sebelum.akhir : this.adah?.suci ?? SUCI_MUBTADAAH;
        masa.push(...this.radd(t.gagalDi, E, terakhir.akhir - terakhir.mulai, suci));
        this.peringatan.push(
          'Tamyiz hilang di tengah masa istihadhah; sisa masa dikembalikan ke kebiasaan dari tamyiz sebelumnya. Sebaiknya dikonsultasikan kepada guru/ustadzah.',
        );
      }
    } else if (this.adah) {
      masa.push(...this.radd(S, E, this.adah.haid, this.adah.suci));
      alasan = `Mu'tadah ghairu mumayyizah: dikembalikan ke kebiasaan terakhir (haid ${hariStr(this.adah.haid)}, suci ${hariStr(this.adah.suci)}) (hlm. 76–80).`;
    } else {
      masa.push(...this.radd(S, E, MIN_HAID, SUCI_MUBTADAAH));
      alasan = "Mubtada'ah ghairu mumayyizah: haidnya sehari semalam dan sucinya 29 hari (hlm. 72–73).";
    }
    // masa haid tidak boleh melewati darah yang ada: potong ke darah pertama/terakhir di dalamnya
    const masaNyata = rapikanMasa(masa, this.darahDi(S, E));
    const sementara = this.seg.some((s) => s.berlanjut && s.akhir > S);
    this.tulis(
      S,
      E,
      masaNyata,
      'haid',
      alasan,
      'istihadhah',
      'Istihadhah: darah melebihi 15 hari sehingga bercampur; bagian ini bukan haid (hlm. 55, 61). Wajib shalat & puasa; basuh, sumbat, balut, wudhu tiap fardhu setelah masuk waktu (hlm. 56–58).',
      sementara,
    );
    const akhir = ujungHaid(masaNyata);
    if (akhir) {
      if (perbaruiAdah) for (const m of masaNyata) this.catatHaid(m.mulai, m.akhir, !sementara);
      else this.haidTerakhir = { mulai: akhir.mulai, akhir: akhir.akhir };
    }
  }

  // -------------------------------------------------------------------------
  // Nifas (hlm. 36–42, 88–98)

  nifas(b: number, t0: number): { cursor: number; elig: number } {
    const N = b + MAKS_NIFAS;
    // rangkaian darah nifas: jeda bersih < 15 hari
    let ujung = t0;
    const batasLahir = this.lahirBerikut(b);
    for (const s of this.seg) {
      if (s.akhir <= t0 || s.mulai >= batasLahir) continue;
      if (s.mulai >= N) break;
      if (s.mulai - ujung >= MIN_SUCI) break;
      ujung = Math.max(ujung, s.akhir);
    }
    const melewati = ujung > N;
    if (!melewati) {
      const sementara = this.seg.some((s) => s.berlanjut && s.akhir === ujung) && this.sekarang < N;
      this.tulis(
        t0,
        ujung,
        [{ mulai: t0, akhir: ujung }],
        'nifas',
        'Nifas: darah setelah rahim kosong, datang sebelum 15 hari dan tidak melebihi 60 hari; bersih di sela kurang dari 15 hari juga nifas (hlm. 36–39).',
        'nifas',
        '',
        sementara,
      );
      if (!sementara) this.adahNifas = ujung - b;
      return { cursor: ujung, elig: Math.min(ujung + MIN_SUCI, N) };
    }

    // Mustahadhah dalam nifas: darah melebihi 60 hari (hlm. 40, 88)
    const E = this.ujungRangkaian(t0);
    const sementara = this.seg.some((s) => s.berlanjut && s.akhir > t0);
    let akhirNifas: number;
    let mulaiNifas = t0;
    let alasan: string;
    const t = this.tamyiz(t0, E, true);
    let selanjutnyaTamyiz = false;
    if (t && t.masa[0].akhir <= N) {
      const q = t.masa[0];
      akhirNifas = q.akhir;
      // darah lemah sebelum darah kuat: jika ≥ 15 hari ikut nifas, jika kurang menjadi istihadhah (hlm. 90–92)
      if (q.mulai - t0 < MIN_SUCI) mulaiNifas = q.mulai;
      alasan = this.adahNifas
        ? "Mu'tadah mumayyizah dalam nifas: nifasnya darah kuat (hlm. 94–95)."
        : "Mubtada'ah mumayyizah dalam nifas: nifasnya darah kuat, darah lemah suci/istihadhah (hlm. 89–92).";
      selanjutnyaTamyiz = true;
    } else if (this.adahNifas) {
      akhirNifas = Math.min(b + this.adahNifas, E);
      alasan = `Mu'tadah ghairu mumayyizah dalam nifas: dikembalikan ke kebiasaan nifas (${hariStr(this.adahNifas)}) (hlm. 96–97).`;
    } else {
      akhirNifas = t0 + SEKEJAP;
      alasan = "Mubtada'ah ghairu mumayyizah dalam nifas: nifasnya hanya sekejap (lahzhah) (hlm. 92–94).";
    }
    const masaNifas = [{ mulai: mulaiNifas, akhir: akhirNifas }];
    const istihadhah =
      'Istihadhah: darah nifas melebihi 60 hari sehingga bercampur (hlm. 40, 88). Wajib shalat & puasa.';

    // Sesudah nifas: haid berikutnya
    const sisaMulai = akhirNifas;
    let masaHaid: Jendela[] = [];
    let alasanHaid = '';
    if (selanjutnyaTamyiz) {
      const th = this.tamyiz(sisaMulai, E);
      const valid = th && th.masa[0].mulai >= sisaMulai + MIN_SUCI ? th : null;
      if (valid) {
        masaHaid = valid.masa;
        alasanHaid = 'Haid berdasarkan tamyiz setelah nifas (hlm. 89).';
      }
    } else {
      const haid = this.adah?.haid ?? MIN_HAID;
      const suci = this.adah?.suci ?? SUCI_MUBTADAAH;
      masaHaid = this.radd(sisaMulai + suci, E, haid, suci);
      alasanHaid = this.adah
        ? `Setelah nifas: suci seperti kebiasaan suci terakhir (${hariStr(suci)}), lalu haid seperti kebiasaan (${hariStr(haid)}) (hlm. 96–97).`
        : "Setelah nifas: sebagai mubtada'ah dalam haid, suci 29 hari lalu haid sehari semalam (hlm. 93).";
    }
    // tulis nifas + haid sekaligus, lainnya istihadhah
    const darahE = this.darahDi(t0, E);
    const nifasNyata = rapikanMasa(masaNifas, darahE);
    const haidNyata = rapikanMasa(masaHaid, darahE);
    this.tulisCampur(t0, E, nifasNyata, alasan, haidNyata, alasanHaid, istihadhah, sementara);
    if (!sementara && !selanjutnyaTamyiz) {
      // kebiasaan tidak berubah karena radd
    } else if (!sementara && nifasNyata.length) this.adahNifas = nifasNyata[0].akhir - b;
    if (haidNyata.length) {
      const h = haidNyata[haidNyata.length - 1];
      this.haidTerakhir = { mulai: h.mulai, akhir: h.akhir };
      return { cursor: E, elig: h.akhir + MIN_SUCI };
    }
    return { cursor: E, elig: Math.max(akhirNifas + MIN_SUCI, Math.min(E, N)) };
  }

  tulisCampur(
    a: number,
    b: number,
    nifas: Jendela[],
    alasanNifas: string,
    haid: Jendela[],
    alasanHaid: string,
    alasanLain: string,
    sementara: boolean,
  ) {
    const mulaiOut = this.out.length;
    this.tulis(a, b, [...nifas, ...haid], 'haid', alasanHaid, 'istihadhah', alasanLain, sementara);
    for (const r of this.out.slice(mulaiOut)) {
      if (r.hukum === 'haid' && nifas.some((m) => r.mulai >= m.mulai && r.akhir <= m.akhir)) {
        r.hukum = 'nifas';
        r.alasan = r.darah ? alasanNifas : r.alasan.replaceAll('haid', 'nifas');
      }
    }
  }

  // -------------------------------------------------------------------------

  jalankan(): Hasil {
    const usia = batasUsia(this.profil.tglLahir);
    let elig = usia;
    let cursor = -Infinity;
    const lahirDiproses = new Set<number>();

    for (let guard = 0; guard < 10000; guard++) {
      const s = this.seg.find((x) => x.akhir > cursor);
      if (!s) break;
      const t = Math.max(s.mulai, cursor);

      // kelahiran sebelum darah ini?
      const b = [...this.lahir].reverse().find((x) => x <= t && !lahirDiproses.has(x));
      if (b !== undefined) {
        for (const x of this.lahir) if (x <= t) lahirDiproses.add(x);
        if (t - b <= BATAS_NIFAS) {
          const r = this.nifas(b, t);
          cursor = r.cursor;
          elig = Math.max(r.elig, usia);
          continue;
        }
      }

      // belum boleh haid: belum usia, atau sisa suci (baqiyyat ath-thuhr) belum genap 15 hari
      if (t < elig) {
        const akhir = Math.min(s.akhir, elig);
        const alasan =
          elig === usia
            ? 'Darah fasad: keluar sebelum usia haid (9 tahun hijriah kurang 16 hari) (hlm. 21).'
            : 'Darah fasad/istihadhah untuk menyempurnakan suci minimal 15 hari antara dua haid (baqiyyat ath-thuhr) (hlm. 29, 31, 61).';
        this.tulis(t, akhir, [], 'haid', '', 'istihadhah', alasan, s.berlanjut);
        cursor = akhir;
        continue;
      }

      const S = t;
      const W = S + MAKS_HAID;
      const L = Math.min(W, this.lahirBerikut(S));
      const melewati = W < this.lahirBerikut(S) && this.darahMelewati(W);

      if (!melewati) {
        const darah = this.darahDi(S, L);
        const total = darah.reduce((n, x) => n + (x.akhir - x.mulai), 0);
        const akhir = Math.max(...darah.map((x) => x.akhir));
        const berlanjut = darah.some((x) => x.berlanjut);
        const sementara = berlanjut || (this.sekarang < W && L === W);
        if (total >= MIN_HAID) {
          this.tulis(
            S,
            akhir,
            [{ mulai: S, akhir }],
            'haid',
            'Haid: darah keluar di masa yang mungkin haid, jumlahnya ≥ sehari semalam dan tidak melebihi 15 hari; bersih di selanya ikut haid (hlm. 23, 26–28).',
            'haid',
            '',
            sementara,
          );
          this.catatHaid(S, akhir, !sementara);
          elig = akhir + MIN_SUCI;
        } else if (sementara) {
          this.tulis(
            S,
            akhir,
            [{ mulai: S, akhir }],
            'haid',
            'Dihukumi haid sejak melihat darah; jika ternyata kurang dari sehari semalam, shalat & puasa yang ditinggalkan wajib diqadha (hlm. 30–31).',
            'haid',
            '',
            true,
          );
        } else {
          this.tulis(
            S,
            akhir,
            [],
            'haid',
            '',
            'istihadhah',
            'Darah fasad: jumlah darah dalam 15 hari kurang dari sehari semalam (24 jam). Shalat & puasa yang ditinggalkan wajib diqadha (hlm. 27–28, 31).',
          );
        }
        cursor = akhir;
        continue;
      }

      // Darah melebihi 15 hari: mustahadhah
      const E = this.ujungRangkaian(S);
      this.mustahadhahHaid(S, E, elig);
      cursor = E;
      elig = this.haidTerakhir ? Math.max(this.haidTerakhir.akhir + MIN_SUCI, usia) : elig;
    }

    return {
      rentang: isiSuci(this.out.sort((a, b) => a.mulai - b.mulai)),
      adah: this.adah,
      adahNifas: this.adahNifas,
      haidTerakhir: this.haidTerakhir,
      peringatan: this.peringatan,
    };
  }
}

/** Potong setiap masa supaya mulai dan berakhir pada darah yang benar-benar keluar. */
function rapikanMasa(masa: Jendela[], darah: Segmen[]): Jendela[] {
  const r: Jendela[] = [];
  for (const m of masa) {
    const di = darah.filter((s) => s.akhir > m.mulai && s.mulai < m.akhir);
    if (!di.length) continue;
    r.push({
      mulai: Math.max(m.mulai, Math.min(...di.map((s) => s.mulai))),
      akhir: Math.min(m.akhir, Math.max(...di.map((s) => s.akhir))),
    });
  }
  return r;
}

function isiSuci(r: Rentang[]): Rentang[] {
  return r.filter((x) => x.akhir > x.mulai);
}

export function hariStr(ms: number): string {
  const h = ms / HARI;
  if (Number.isInteger(h)) return `${h} hari`;
  const hari = Math.floor(h);
  const jam = Math.round((ms - hari * HARI) / JAM);
  return hari ? `${hari} hari ${jam} jam` : `${jam} jam`;
}

/** Hitung hukum semua darah dari catatan. */
export function hitung(catatan: Catatan[], profil: Profil = {}, sekarang = Date.now()): Hasil {
  const { segmen, lahir } = susunSegmen(catatan, sekarang);
  return new Mesin(segmen, lahir, profil, sekarang).jalankan();
}

/** Hukum pada waktu t (default: sekarang). */
export function hukumPada(h: Hasil, t: number): Rentang | null {
  return h.rentang.find((r) => r.mulai <= t && t < r.akhir) ?? null;
}

/** Perkiraan awal haid berikutnya berdasarkan kebiasaan. */
export function perkiraanBerikut(h: Hasil): number | null {
  if (!h.haidTerakhir || !h.adah) return null;
  return h.haidTerakhir.akhir + Math.max(h.adah.suci, MIN_SUCI);
}
