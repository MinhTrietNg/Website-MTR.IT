#!/usr/bin/env node
// Server tĩnh tối giản (chỉ dùng node:http) để chạy bản build offline.
// Cách dùng: node scripts/serve-dist.mjs [cổng] [--open]
//   Mặc định cổng 4173, chỉ lắng nghe 127.0.0.1 (máy khác không truy cập được).
import { createReadStream, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const HOST = '127.0.0.1';

const args = process.argv.slice(2);
const portArg = args.find((a) => /^\d+$/.test(a));
const PORT = Number(portArg ?? process.env.PORT ?? 4173);
const OPEN = args.includes('--open');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.hdr': 'application/octet-stream',
  '.map': 'application/json; charset=utf-8',
};

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  console.error(`Cổng không hợp lệ: ${portArg}`);
  process.exit(1);
}
if (!existsSync(path.join(DIST, 'index.html'))) {
  console.error('Chưa có dist/index.html. Hãy chạy "npm run build" trước.');
  process.exit(1);
}

/** Đổi URL thành đường dẫn tuyệt đối trong dist; null nếu ra ngoài dist. */
function resolveSafe(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  if (decoded.includes('\0')) return null;
  const target = path.resolve(DIST, `.${path.posix.normalize(`/${decoded}`)}`);
  const rel = path.relative(DIST, target);
  if (rel.startsWith('..') || path.isAbsolute(rel)) return null;
  return target;
}

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end(body);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return send(res, 405, 'Method Not Allowed');
  }
  const { pathname } = new URL(req.url ?? '/', `http://${HOST}`);
  let file = resolveSafe(pathname);
  if (!file) return send(res, 403, 'Forbidden');

  let stat = existsSync(file) ? statSync(file) : null;
  if (stat?.isDirectory()) {
    file = path.join(file, 'index.html');
    stat = existsSync(file) ? statSync(file) : null;
  }
  if (!stat?.isFile()) return send(res, 404, 'Not Found');

  const ext = path.extname(file).toLowerCase();
  const isHashed = /[\\/]assets[\\/]/.test(file);
  res.writeHead(200, {
    'Content-Type': MIME[ext] ?? 'application/octet-stream',
    'Content-Length': stat.size,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': isHashed ? 'public, max-age=31536000, immutable' : 'no-cache',
  });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).on('error', () => res.destroy()).pipe(res);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE')
    console.error(`Cổng ${PORT} đang bận. Thử: node scripts/serve-dist.mjs ${PORT + 1}`);
  else console.error(err.message);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const url = `http://${HOST}:${PORT}/`;
  console.log(`MTR.IT đang chạy offline tại ${url}`);
  console.log('Nhấn Ctrl+C để dừng.');
  if (OPEN) {
    const cmd =
      process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', url]]
        : process.platform === 'darwin'
          ? ['open', [url]]
          : ['xdg-open', [url]];
    spawn(cmd[0], cmd[1], { stdio: 'ignore', detached: true }).on('error', () => {}).unref();
  }
});
