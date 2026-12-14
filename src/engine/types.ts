/** Satuan waktu: milidetik (epoch). */
export const JAM = 3_600_000;
export const HARI = 24 * JAM;

/** Warna darah dari yang paling kuat ke paling lemah (al-Ibanah hlm. 24–25, 69). */
export type Warna = 'hitam' | 'merah' | 'asyqar' | 'kuning' | 'keruh';

export const WARNA_LABEL: Record<Warna, string> = {
  hitam: 'Hitam',
  merah: 'Merah',
  asyqar: 'Merah kekuningan (asyqar)',
  kuning: 'Kuning (shufrah)',
  keruh: 'Keruh (kudrah)',
};

export type JenisCatatan = 'darah' | 'berhenti' | 'melahirkan';

/**
 * Satu catatan pada waktu tertentu.
 * - darah: darah mulai keluar / warnanya berubah sejak waktu ini
 * - berhenti: darah berhenti (kapas bersih) sejak waktu ini
 * - melahirkan: rahim kosong (selesai melahirkan / keguguran berbentuk 'alaqah atau mudhghah)
 */
export interface Catatan {
  id: string;
  t: number;
  jenis: JenisCatatan;
  warna?: Warna;
  kental?: boolean;
  bau?: boolean;
  keterangan?: string;
}

export interface Profil {
  /** Tanggal lahir (ISO yyyy-mm-dd), untuk syarat usia 9 tahun hijriah. */
  tglLahir?: string;
  /** Kebiasaan sebelum memakai aplikasi (jika ada). */
  adahAwal?: { haidHari: number; suciHari: number };
  adahNifasHari?: number;
  /** Lupa kebiasaan (mutahayyirah) dan belum punya kebiasaan tercatat. */
  mutahayyirah?: boolean;
}

export type Hukum = 'haid' | 'nifas' | 'istihadhah' | 'suci' | 'mutahayyirah';

export interface Rentang {
  mulai: number;
  akhir: number;
  hukum: Hukum;
  /** true jika ada darah yang keluar; false = bersih (naqa'). */
  darah: boolean;
  warna?: Warna;
  /** Penjelasan singkat beserta rujukan halaman kitab. */
  alasan: string;
  /** Masih bisa berubah karena darah belum selesai. */
  sementara?: boolean;
}

export interface Adah {
  haid: number;
  suci: number;
}

export interface Hasil {
  rentang: Rentang[];
  adah: Adah | null;
  adahNifas: number | null;
  /** Awal haid terakhir (yang sudah pasti / sementara). */
  haidTerakhir: { mulai: number; akhir: number } | null;
  peringatan: string[];
}
