import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

// Terapkan tema sebelum tampilan pertama agar tidak berkedip.
try {
  const t = JSON.parse(localStorage.getItem('haidl:v1') ?? '{}').tampilan;
  if (t) {
    document.documentElement.dataset.tema = t.tema;
    document.documentElement.dataset.mode = t.mode;
  }
} catch {
  /* abaikan */
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Aktifkan mode offline (PWA) hanya di web, bukan di dalam aplikasi Capacitor.
if ('serviceWorker' in navigator && location.protocol === 'https:' && !('Capacitor' in window)) {
  navigator.serviceWorker.register('./sw.js');
}
