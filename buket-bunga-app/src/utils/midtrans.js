/**
 * midtrans.js — Loader script Midtrans Snap.js dinamis
 */

let snapPromise = null;

export function loadMidtransSnap(snapJsUrl, clientKey) {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window tidak tersedia.'));
  }
  if (window.snap) {
    return Promise.resolve(window.snap);
  }
  if (snapPromise) {
    return snapPromise;
  }

  snapPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-midtrans-snap="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.snap));
      existing.addEventListener('error', () => {
        snapPromise = null;
        reject(new Error('Gagal memuat Midtrans Snap.js.'));
      });
      return;
    }

    const script = document.createElement('script');
    script.src = snapJsUrl || 'https://app.sandbox.midtrans.com/snap/snap.js';
    script.setAttribute('data-client-key', clientKey || '');
    script.setAttribute('data-midtrans-snap', 'true');
    script.async = true;

    script.onload = () => {
      if (window.snap) {
        resolve(window.snap);
      } else {
        snapPromise = null;
        reject(new Error('Objek window.snap tidak ditemukan setelah script dimuat.'));
      }
    };
    script.onerror = () => {
      snapPromise = null;
      reject(new Error('Gagal memuat Midtrans Snap.js.'));
    };

    document.body.appendChild(script);
  });

  return snapPromise;
}
