import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * Sau khi build: ghi BUILD_ID (hash danh sách file) và danh sách asset cần
 * nạp trước vào dist/sw.js để service worker tự dọn cache của bản cũ.
 */
function serviceWorkerManifest(): Plugin {
  return {
    name: 'mtr-sw-manifest',
    apply: 'build',
    writeBundle(options, bundle) {
      const outDir = options.dir ?? 'dist';
      const swFile = path.join(outDir, 'sw.js');
      if (!existsSync(swFile)) return;
      const files = Object.keys(bundle)
        .filter((f) => !f.endsWith('.map') && f !== 'index.html')
        .sort();
      const buildId = createHash('sha256')
        .update(files.join('\n'))
        .digest('hex')
        .slice(0, 12);
      const precache = JSON.stringify(files.map((f) => `./${f}`));
      const src = readFileSync(swFile, 'utf8')
        .replace("'__BUILD_ID__'", `'${buildId}'`)
        .replace('/* __PRECACHE__ */ []', precache);
      writeFileSync(swFile, src);
    },
  };
}

/**
 * CSS của @fontsource khai báo mỗi subset hai định dạng (woff2 + woff) và kèm cả
 * subset cyrillic, greek. Trang chỉ cần chữ Việt và Latin, mọi trình duyệt đích đọc
 * woff2, nên bỏ url(...woff) và các khối @font-face cyrillic/greek: bản build và
 * danh sách nạp trước của service worker không còn các file thừa đó.
 */
function fontsourceWoff2Only(): Plugin {
  return {
    name: 'mtr-fontsource-woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (!/[\\/]@fontsource(?:-variable)?[\\/][^?]*\.css(\?|$)/.test(id)) return undefined;
      const out = code
        .replace(/\/\*[^*]*\*\/\s*@font-face\s*\{[^}]*-(?:cyrillic|greek)[^}]*\}/g, '')
        .replace(/@font-face\s*\{[^}]*-(?:cyrillic|greek)(?:-ext)?-[^}]*\}/g, '')
        .replace(/,\s*url\([^)]*\.woff\)\s*format\(['"]woff['"]\)/g, '');
      return { code: out, map: null };
    },
  };
}

/**
 * CSS của KaTeX khai báo mỗi font ba định dạng (woff2, woff, ttf). Mọi trình duyệt
 * đích đều đọc woff2, nên bỏ hai định dạng còn lại: bản build chỉ chép 20 file
 * woff2 thay vì 60 file, và service worker không phải nạp trước phần thừa.
 */
function katexWoff2Only(): Plugin {
  return {
    name: 'mtr-katex-woff2-only',
    enforce: 'pre',
    transform(code, id) {
      if (!/[\\/]katex[\\/]dist[\\/]katex[^\\/]*\.css(\?|$)/.test(id)) return undefined;
      const out = code.replace(/,\s*url\([^)]*\.(?:woff|ttf)\)\s*format\("(?:woff|truetype)"\)/g, '');
      return { code: out, map: null };
    },
  };
}

/** Mã module thay cho trang tài khoản khi cờ tắt. */
const ACCOUNT_PAGE_OFF_ID = '\0mtr-account-page-off';

/**
 * Đường dẫn file của hai trang và mục `AccountLink` trên header, chỉ dùng khi
 * bật cờ tài khoản.
 */
const ACCOUNT_PAGE_FILE =
  /[\\/]src[\\/](pages[\\/](LoginPage|ProfilePage)|lib[\\/]auth[\\/]AccountLink)\.tsx$/;

/**
 * Đọc cờ `VITE_FEATURE_ACCOUNTS` giống `isAccountsEnabled` trong
 * `src/lib/auth/flag.ts` (file đó dùng `import.meta.env` nên không nạp được ở đây).
 */
function accountsFlagOn(mode: string): boolean {
  const raw = loadEnv(mode, process.cwd(), 'VITE_').VITE_FEATURE_ACCOUNTS ?? '';
  const value = raw.trim().toLowerCase();
  return value === 'true' || value === '1';
}

/**
 * Khi cờ tài khoản tắt, thay `LoginPage`, `ProfilePage` và `AccountLink` bằng
 * một module rỗng để bản build không sinh chunk của chúng (và service worker
 * không nạp trước chúng). `App`, `AppLayout` và `SubjectMenu` vẫn giữ lời gọi
 * `import()` nhưng không bao giờ gọi tới.
 */
function accountPagesOff(enabled: boolean): Plugin {
  return {
    name: 'mtr-account-pages-off',
    apply: 'build',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (enabled || !/(LoginPage|ProfilePage|AccountLink)(\.tsx)?$/.test(source)) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (!resolved || !ACCOUNT_PAGE_FILE.test(resolved.id)) return null;
      return ACCOUNT_PAGE_OFF_ID;
    },
    load(id) {
      if (id !== ACCOUNT_PAGE_OFF_ID) return null;
      return 'export default function AccountPageOff() { return null; }';
    },
  };
}

/** Gom thư viện lớn thành chunk riêng để cache lâu dài giữa các lần phát hành. */
function vendorChunk(id: string): string | undefined {
  if (!id.includes('node_modules')) return undefined;
  const p = id.replace(/\\/g, '/');
  if (/\/node_modules\/(three|@react-three|three-stdlib|troika-[^/]+|maath|camera-controls|meshline|stats-gl|@monogrid)\//.test(p))
    return 'three';
  if (/\/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(p)) return 'motion';
  if (/\/node_modules\/katex\//.test(p)) return 'katex';
  if (/\/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|cookie|set-cookie-parser)\//.test(p))
    return 'react';
  return undefined;
}

// base './' + HashRouter: bản build chạy được ở mọi đường dẫn con
// (GitHub Pages, Cloudflare Pages, mở từ server offline) mà không cần rewrite.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [
    accountPagesOff(accountsFlagOn(mode)),
    katexWoff2Only(),
    fontsourceWoff2Only(),
    react(),
    serviceWorkerManifest(),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    target: 'es2022',
    cssTarget: 'chrome100',
    sourcemap: false,
    assetsInlineLimit: 4096,
    // three.js tự thân đã ~600 kB; chunk này được nạp lười nên ngưỡng nới ra.
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks: vendorChunk,
      },
    },
  },
  preview: { host: '127.0.0.1', port: 4173 },
}));
