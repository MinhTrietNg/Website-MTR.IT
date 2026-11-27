import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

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
export default defineConfig({
  base: './',
  plugins: [katexWoff2Only(), react(), serviceWorkerManifest()],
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
});
