/**
 * Bọc bộ lưu trữ để không bao giờ ném lỗi ra ngoài.
 *
 * localStorage có thể không truy cập được (chế độ riêng tư, chặn cookie) hoặc
 * ném lỗi khi ghi (hết dung lượng). Khi đó dữ liệu rơi về bộ nhớ trong của
 * phiên hiện tại, và đọc lại vẫn thấy giá trị vừa ghi.
 */
import type { StorageLike } from './types';

const PROBE_KEY = 'mtr.store.__probe__';

/** Bộ lưu trữ thuần trong bộ nhớ, cùng giao diện với Web Storage. */
export class MemoryStorage implements StorageLike {
  private readonly map = new Map<string, string>();

  get length(): number {
    return this.map.size;
  }

  key(index: number): string | null {
    return [...this.map.keys()][index] ?? null;
  }

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.map.set(key, String(value));
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }
}

/** `persistent`: ghi được xuống bộ lưu trữ thật; `memory`: chỉ còn bộ nhớ trong. */
export type StorageMode = 'persistent' | 'memory';

function probe(storage: StorageLike): boolean {
  try {
    storage.setItem(PROBE_KEY, '1');
    storage.removeItem(PROBE_KEY);
    return true;
  } catch {
    return false;
  }
}

/**
 * Lấy `localStorage` của môi trường nếu có.
 *
 * Returns
 * -------
 * StorageLike | null
 *     `null` khi không có (Node) hoặc truy cập bị chặn (ném SecurityError).
 */
export function defaultStorage(): StorageLike | null {
  try {
    const ls: unknown = (globalThis as { localStorage?: unknown }).localStorage;
    return ls && typeof ls === 'object' ? (ls as StorageLike) : null;
  } catch {
    return null;
  }
}

/**
 * Bộ lưu trữ an toàn: mọi thao tác nuốt lỗi và rơi về bộ nhớ trong.
 *
 * Parameters
 * ----------
 * backing : StorageLike | null
 *     Bộ lưu trữ thật. Nếu thử ghi thất bại ngay từ đầu thì bỏ qua hẳn.
 *
 * Notes
 * -----
 * Khóa nào ghi thất bại sẽ được giữ trong bộ nhớ và bộ nhớ là nguồn đúng cho
 * khóa đó tới khi một lần ghi sau thành công.
 */
export class SafeStorage implements StorageLike {
  private readonly backing: StorageLike | null;
  private readonly overlay = new MemoryStorage();
  private readonly memoryKeys = new Set<string>();

  constructor(backing: StorageLike | null) {
    this.backing = backing && probe(backing) ? backing : null;
  }

  /** Chế độ hiện tại; `memory` nếu không có bộ thật hoặc đã có khóa phải giữ trong bộ nhớ. */
  get mode(): StorageMode {
    return this.backing && this.memoryKeys.size === 0 ? 'persistent' : 'memory';
  }

  private keys(): string[] {
    const out = new Set<string>();
    if (this.backing) {
      try {
        for (let i = 0; i < this.backing.length; i += 1) {
          const k = this.backing.key(i);
          if (k !== null) out.add(k);
        }
      } catch {
        // Không liệt kê được bộ thật: chỉ còn các khóa trong bộ nhớ.
      }
    }
    for (let i = 0; i < this.overlay.length; i += 1) {
      const k = this.overlay.key(i);
      if (k !== null) out.add(k);
    }
    return [...out];
  }

  get length(): number {
    return this.keys().length;
  }

  key(index: number): string | null {
    return this.keys()[index] ?? null;
  }

  getItem(key: string): string | null {
    if (this.memoryKeys.has(key) || !this.backing) return this.overlay.getItem(key);
    try {
      return this.backing.getItem(key);
    } catch {
      return this.overlay.getItem(key);
    }
  }

  setItem(key: string, value: string): void {
    if (this.backing) {
      try {
        this.backing.setItem(key, value);
        this.memoryKeys.delete(key);
        this.overlay.removeItem(key);
        return;
      } catch {
        // Hết dung lượng hoặc bị chặn: giữ trong bộ nhớ ở dưới.
      }
      this.memoryKeys.add(key);
    }
    this.overlay.setItem(key, value);
  }

  removeItem(key: string): void {
    this.overlay.removeItem(key);
    this.memoryKeys.delete(key);
    if (!this.backing) return;
    try {
      this.backing.removeItem(key);
    } catch {
      // Bỏ qua: không có gì để giữ lại.
    }
  }
}
