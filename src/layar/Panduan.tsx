import { useState } from 'react';
import { PANDUAN, PENAFIAN } from '../panduan';

export function Panduan() {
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
