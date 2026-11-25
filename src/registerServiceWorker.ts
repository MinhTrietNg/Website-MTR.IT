/**
 * Đăng ký service worker (public/sw.js) để dùng offline.
 * Chỉ chạy ở bản build production và khi trang được phục vụ qua http/https
 * (mở trực tiếp file:// thì service worker không khả dụng).
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  const { protocol } = window.location;
  if (protocol !== 'http:' && protocol !== 'https:') return;

  window.addEventListener('load', () => {
    // Đường dẫn tương đối: HashRouter giữ trang ở index.html gốc nên './'
    // luôn trỏ đúng thư mục phát hành, kể cả dưới thư mục con.
    navigator.serviceWorker
      .register('./sw.js', { scope: './' })
      .catch((err: unknown) => {
        console.warn('Không đăng ký được service worker:', err);
      });
  });
}

registerServiceWorker();
