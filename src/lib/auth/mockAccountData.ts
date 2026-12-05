/**
 * Kho dữ liệu tài khoản của bộ giả: lưu, xuất và xóa theo `userId`.
 *
 * Chạy cục bộ trên localStorage, không gọi dịch vụ ngoài và không tự đồng bộ
 * với dữ liệu học trên máy. Xóa dữ liệu tài khoản không đụng tới tiến độ,
 * sổ lỗi hay lịch ôn đang lưu cục bộ.
 */
import { ACCOUNT_DATA_VERSION, emptyAccountData, type AccountData } from './accountData';
import { memoryStorage, type KeyValueStorage } from './mockProvider';
import { AuthError } from './types';

/** Tiền tố khóa lưu dữ liệu của từng tài khoản giả. */
export const MOCK_DATA_PREFIX = 'mtr.auth.mock.data.';

/** Tên định dạng của tệp xuất. */
export const EXPORT_FORMAT = 'mtr-account-export';

/** Nội dung tệp xuất. */
export interface AccountExport {
  format: typeof EXPORT_FORMAT;
  version: typeof ACCOUNT_DATA_VERSION;
  userId: string;
  exportedAt: string;
  data: AccountData;
}

/** Kho dữ liệu tài khoản. */
export interface MockAccountDataStore {
  /** Dữ liệu của tài khoản; rỗng khi chưa có hoặc dữ liệu lưu bị hỏng. */
  load(userId: string): AccountData;
  /** Ghi đè dữ liệu của tài khoản. Ném `AuthError` khi không ghi được. */
  save(userId: string, data: AccountData): void;
  /** Xuất toàn bộ dữ liệu tài khoản thành chuỗi JSON để người học tải về. */
  exportData(userId: string): string;
  /** Xóa dữ liệu tài khoản; trả về `true` nếu trước đó có dữ liệu. */
  deleteData(userId: string): boolean;
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function isStringArray(x: unknown): x is string[] {
  return Array.isArray(x) && x.every((v) => typeof v === 'string');
}

function isStoredRecord(x: unknown): boolean {
  return (
    isRecord(x) &&
    typeof x.id === 'string' &&
    typeof x.updatedAt === 'number' &&
    Number.isFinite(x.updatedAt) &&
    typeof x.clientId === 'string' &&
    typeof x.deleted === 'boolean'
  );
}

/**
 * Kiểm tra dữ liệu đọc từ bộ lưu trữ: khung ngoài và siêu dữ liệu từng bản ghi.
 *
 * Returns
 * -------
 * AccountData | null
 *     `null` khi sai phiên bản hoặc sai khung; nội dung từng bản ghi để lớp
 *     sổ lỗi và lịch ôn tự kiểm khi dùng.
 */
export function parseAccountData(x: unknown): AccountData | null {
  if (!isRecord(x) || x.version !== ACCOUNT_DATA_VERSION) return null;
  const { progress, mistakes, reviews } = x;
  if (!isRecord(progress) || !isRecord(mistakes) || !isRecord(reviews)) return null;
  if (!Object.values(progress).every(isStringArray)) return null;
  if (!Object.values(mistakes).every(isStoredRecord)) return null;
  if (!Object.values(reviews).every(isStoredRecord)) return null;
  return x as unknown as AccountData;
}

function keyOf(userId: string): string {
  return MOCK_DATA_PREFIX + userId;
}

function storageFailed(): AuthError {
  return new AuthError(
    'storage-failed',
    'Trình duyệt không cho lưu dữ liệu (chế độ riêng tư hoặc hết dung lượng).',
  );
}

/**
 * Tạo kho dữ liệu tài khoản giả.
 *
 * Parameters
 * ----------
 * options.storage : KeyValueStorage, optional
 *     Mặc định là `localStorage`, không có thì dùng bộ nhớ trong.
 * options.now : () => Date, optional
 *     Đồng hồ cho `exportedAt`.
 */
export function createMockAccountDataStore(
  options: { storage?: KeyValueStorage; now?: () => Date } = {},
): MockAccountDataStore {
  const storage = options.storage ?? defaultStorage();
  const now = options.now ?? (() => new Date());

  // `null`: chưa có dữ liệu; `unreadable`: có nhưng hỏng hoặc không đọc được.
  const read = (userId: string): AccountData | null | 'unreadable' => {
    let raw: string | null;
    try {
      raw = storage.getItem(keyOf(userId));
    } catch {
      return 'unreadable';
    }
    if (raw === null) return null;
    try {
      return parseAccountData(JSON.parse(raw)) ?? 'unreadable';
    } catch {
      return 'unreadable';
    }
  };

  return {
    load(userId) {
      const found = read(userId);
      return found && found !== 'unreadable' ? found : emptyAccountData();
    },

    save(userId, data) {
      try {
        storage.setItem(keyOf(userId), JSON.stringify(data));
      } catch {
        throw storageFailed();
      }
    },

    exportData(userId) {
      const found = read(userId);
      if (found === 'unreadable') {
        // Không xuất tệp rỗng thay cho dữ liệu hỏng: người học sẽ tưởng đã đủ.
        throw new AuthError(
          'storage-failed',
          'Dữ liệu tài khoản đã lưu bị hỏng hoặc không đọc được nên chưa xuất được.',
        );
      }
      const payload: AccountExport = {
        format: EXPORT_FORMAT,
        version: ACCOUNT_DATA_VERSION,
        userId,
        exportedAt: now().toISOString(),
        data: found ?? emptyAccountData(),
      };
      return JSON.stringify(payload, null, 2);
    },

    deleteData(userId) {
      let existed: boolean;
      try {
        existed = storage.getItem(keyOf(userId)) !== null;
        storage.removeItem(keyOf(userId));
      } catch {
        throw storageFailed();
      }
      return existed;
    },
  };
}

function defaultStorage(): KeyValueStorage {
  try {
    const ls: unknown = (globalThis as { localStorage?: unknown }).localStorage;
    if (ls && typeof ls === 'object') return ls as KeyValueStorage;
  } catch {
    // Truy cập bị chặn: rơi về bộ nhớ trong.
  }
  return memoryStorage();
}
