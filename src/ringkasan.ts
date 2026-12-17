/** Ringkasan riwayat darah dalam bentuk teks, untuk ditanyakan kepada guru/ustadzah. */
import { hariStr } from './engine/hitung';
import { WARNA_LABEL, type Catatan, type Hasil, type Rentang } from './engine/types';
import type { KalenderHijri } from './hijri';
import { HUKUM_LABEL } from './ui';

const fmt = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function teksCatatan(c: Catatan) {
  if (c.jenis === 'berhenti') return 'darah berhenti (bersih)';
  if (c.jenis === 'melahirkan') return 'melahirkan';
  const sifat = [c.kental && 'kental', c.bau && 'berbau'].filter(Boolean).join(', ');
  return `darah ${WARNA_LABEL[c.warna ?? 'merah'].toLowerCase()}${sifat ? ` (${sifat})` : ''}`;
}

/** Gabungkan rentang berurutan yang hukum dan alasannya sama. */
function gabung(r: Rentang[]) {
  const out: Rentang[] = [];
  for (const x of r) {
    if (x.hukum === 'suci') continue;
    const p = out[out.length - 1];
    if (p && p.akhir === x.mulai && p.hukum === x.hukum && (p.alasan === x.alasan || !x.darah || !p.darah)) {
      p.akhir = x.akhir;
      if (x.darah && !p.darah) p.alasan = x.alasan;
    } else out.push({ ...x });
  }
  return out;
}

export function buatRingkasan(o: { catatan: Catatan[]; hasil: Hasil; kal: KalenderHijri; sejak?: number }) {
  const { hasil, kal } = o;
  const sejak = o.sejak ?? -Infinity;
  const b: string[] = ['RIWAYAT DARAH (Kalender Haidl)', ''];
  b.push(hasil.adah ? `Kebiasaan: haid ${hariStr(hasil.adah.haid)}, suci ${hariStr(hasil.adah.suci)}.` : 'Kebiasaan: belum ada (mubtada\'ah).');
  if (hasil.adahNifas !== null) b.push(`Kebiasaan nifas: ${hariStr(hasil.adahNifas)}.`);
  b.push('', 'CATATAN:');
  const cat = o.catatan.filter((c) => c.t >= sejak);
  if (!cat.length) b.push('- (belum ada)');
  for (const c of cat) b.push(`- ${fmt.format(c.t)} (${kal.teks(c.t)}): ${teksCatatan(c)}`);
  b.push('', 'HUKUM MENURUT APLIKASI (al-Ibanah wal-Ifadah):');
  const r = gabung(hasil.rentang).filter((x) => x.akhir >= sejak);
  if (!r.length) b.push('- (belum ada)');
  for (const x of r) {
    b.push(`- ${HUKUM_LABEL[x.hukum]}${x.sementara ? ' (sementara)' : ''}: ${fmt.format(x.mulai)} s.d. ${fmt.format(x.akhir)} (${hariStr(x.akhir - x.mulai)})`);
    b.push(`  ${x.alasan}`);
  }
  for (const p of hasil.peringatan) b.push('', `Catatan: ${p}`);
  b.push('', 'Mohon dikoreksi bila ada yang keliru. Jazakumullah khairan.');
  return b.join('\n');
}
