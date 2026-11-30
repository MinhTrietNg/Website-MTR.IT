// Tiện ích cho máy đối chiếu trâu (scripts/stress-exam.mjs): biên dịch C++,
// chạy chương trình có giới hạn thời gian, so sánh output, chạy song song có giới hạn.
import { spawn } from 'node:child_process';

export const EXE = process.platform === 'win32' ? '.exe' : '';

/**
 * Chạy một chương trình, đưa `input` vào stdin.
 * @param {string} cmd đường dẫn file chạy
 * @param {string[]} args tham số dòng lệnh
 * @param {{ input?: string, timeMs: number }} opts
 * @returns {Promise<{ status: 'ok'|'tle'|'re', code: number|null, stdout: string,
 *   stderr: string, ms: number }>}
 */
export function runProgram(cmd, args, { input = '', timeMs }) {
  return new Promise((resolve) => {
    const start = performance.now();
    const child = spawn(cmd, args, { windowsHide: true });
    const out = [];
    const err = [];
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGKILL');
    }, timeMs);
    child.stdout.on('data', (d) => out.push(d));
    child.stderr.on('data', (d) => err.push(d));
    // Chương trình có thể thoát trước khi đọc hết stdin: bỏ qua EPIPE
    child.stdin.on('error', () => {});
    child.on('error', (e) => {
      clearTimeout(timer);
      resolve({ status: 're', code: null, stdout: '', stderr: String(e), ms: 0 });
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      const ms = Math.round(performance.now() - start);
      const stdout = Buffer.concat(out).toString('utf8');
      const stderr = Buffer.concat(err).toString('utf8');
      const status = timedOut ? 'tle' : code === 0 ? 'ok' : 're';
      resolve({ status, code, stdout, stderr, ms });
    });
    child.stdin.end(input);
  });
}

/**
 * Biên dịch một file C++ bằng `g++ -std=c++17 -O2`.
 * @returns {Promise<{ ok: boolean, log: string }>}
 */
export async function compileCpp(src, exe, gxx = 'g++') {
  const r = await runProgram(gxx, ['-std=c++17', '-O2', '-o', exe, src], {
    timeMs: 120_000,
  });
  return { ok: r.status === 'ok', log: (r.stderr + r.stdout).trim() };
}

/** Chuẩn hóa output: bỏ khoảng trắng cuối dòng và dòng trống ở cuối. */
export function normalizeOutput(text) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').map((l) => l.trimEnd());
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

/** Cắt bớt văn bản quá dài khi in phản ví dụ. */
export function clip(text, max = 2000) {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}\n... (cắt bớt, tổng ${text.length} ký tự)`;
}

/**
 * Chạy `task(i)` với i = 0..n-1, tối đa `limit` việc cùng lúc. Nếu `task` trả về
 * giá trị khác undefined (một lỗi), ngừng nhận chỉ số lớn hơn nhưng vẫn chờ các
 * chỉ số nhỏ hơn đang chạy, rồi trả về lỗi có chỉ số nhỏ nhất. Nhờ vậy kết quả
 * không phụ thuộc thứ tự hoàn thành.
 * @template T
 * @param {number} n
 * @param {number} limit
 * @param {(i: number) => Promise<T | undefined>} task
 * @returns {Promise<{ index: number, value: T } | undefined>}
 */
export async function firstFailure(n, limit, task) {
  let next = 0;
  let best;
  const worker = async () => {
    while (next < n && (best === undefined || next < best.index)) {
      const i = next++;
      const value = await task(i);
      if (value !== undefined && (best === undefined || i < best.index))
        best = { index: i, value };
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, limit) }, worker));
  return best;
}
