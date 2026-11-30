/** Sinh uuid và giữ `clientId` cố định cho mỗi thiết bị. */
import type { StorageLike } from './types';

/** Khóa lưu `clientId` của thiết bị. */
export const CLIENT_ID_KEY = 'mtr.store.clientId';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Sinh uuid phiên bản 4.
 *
 * Returns
 * -------
 * str
 *     uuid chữ thường. Dùng `crypto.randomUUID` nếu có (cần secure context),
 *     nếu không thì tự ghép từ `getRandomValues` hoặc `Math.random`.
 */
export function createUuid(): string {
  const c: Crypto | undefined = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  const bytes = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') {
    c.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

/** Kiểm tra chuỗi có đúng dạng uuid chữ thường. */
export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value);
}

/**
 * Đọc `clientId` đã lưu, hoặc sinh mới và lưu lại.
 *
 * Parameters
 * ----------
 * storage : StorageLike
 *     Nên là `SafeStorage` để không ném lỗi.
 */
export function getOrCreateClientId(storage: StorageLike): string {
  const saved = storage.getItem(CLIENT_ID_KEY);
  if (isUuid(saved)) return saved;
  const id = createUuid();
  storage.setItem(CLIENT_ID_KEY, id);
  return id;
}
