/**
 * Bộ chuyển đổi xác thực giả chạy hoàn toàn cục bộ.
 *
 * Tài khoản, phiên và hồ sơ lưu trong localStorage của trình duyệt; không gọi
 * dịch vụ ngoài và không cần khóa. Không có mật khẩu: bản thử chỉ phục vụ phát
 * triển giao diện, không bảo vệ dữ liệu.
 */
import {
  AGE_GROUPS,
  AuthError,
  type AccountProfile,
  type AgeGroup,
  type AuthListener,
  type AuthProvider,
  type AuthSession,
  type ProfilePatch,
  type SignInInput,
} from './types';

/** Khóa lưu phiên hiện tại. */
export const MOCK_SESSION_KEY = 'mtr.auth.mock.session';
/** Khóa lưu danh sách tài khoản (kèm hồ sơ) đã tạo trên máy. */
export const MOCK_ACCOUNTS_KEY = 'mtr.auth.mock.accounts';

const USERNAME_RE = /^[a-z0-9._-]{3,32}$/;
const NICKNAME_MIN = 2;
const NICKNAME_MAX = 30;

/** Phần tối thiểu của Web Storage mà bộ giả cần. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Tùy chọn khi tạo bộ giả; dùng trong test để cố định bộ lưu trữ và đồng hồ. */
export interface MockAuthOptions {
  /** Bộ lưu trữ; mặc định là `localStorage`, không có thì dùng bộ nhớ trong. */
  storage?: KeyValueStorage;
  /** Đồng hồ; mặc định là `new Date()`. */
  now?: () => Date;
}

interface StoredAccount {
  userId: string;
  username: string;
  createdAt: string;
  profile: AccountProfile;
}

type AccountMap = Record<string, StoredAccount>;

/** Bộ lưu trữ trong bộ nhớ, dùng khi môi trường không có localStorage. */
export function memoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
  };
}

function defaultStorage(): KeyValueStorage {
  try {
    const ls: unknown = (globalThis as { localStorage?: unknown }).localStorage;
    if (ls && typeof ls === 'object') return ls as KeyValueStorage;
  } catch {
    // Truy cập bị chặn (SecurityError): rơi về bộ nhớ trong.
  }
  return memoryStorage();
}

function readJson(storage: KeyValueStorage, key: string): unknown {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

/**
 * Ghi JSON và ném `AuthError` khi bộ lưu trữ từ chối.
 *
 * Báo lỗi thay vì nuốt để giao diện không hiện "đã đăng nhập" hay "đã lưu"
 * trong khi dữ liệu sẽ mất ở lần tải lại.
 */
function writeJson(storage: KeyValueStorage, key: string, value: unknown): void {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    throw storageFailed();
  }
}

function storageFailed(): AuthError {
  return new AuthError(
    'storage-failed',
    'Trình duyệt không cho lưu dữ liệu (chế độ riêng tư hoặc hết dung lượng).',
  );
}

/** Bảng tài khoản không có prototype, để tên như `constructor` là khóa thường. */
function emptyAccounts(): AccountMap {
  return Object.create(null) as AccountMap;
}

function findAccount(accounts: AccountMap, username: string): StoredAccount | undefined {
  return Object.hasOwn(accounts, username) ? accounts[username] : undefined;
}

function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

/** Kiểm tra một giá trị có phải mã nhóm tuổi hợp lệ. */
export function isAgeGroup(x: unknown): x is AgeGroup {
  return AGE_GROUPS.some((g) => g.id === x);
}

function parseProfile(x: unknown): AccountProfile | null {
  if (!isRecord(x)) return null;
  const { nickname, ageGroup, updatedAt } = x;
  if (typeof nickname !== 'string' || typeof updatedAt !== 'string') return null;
  return { nickname, ageGroup: isAgeGroup(ageGroup) ? ageGroup : null, updatedAt };
}

function parseAccounts(x: unknown): AccountMap {
  const out = emptyAccounts();
  if (!isRecord(x)) return out;
  for (const [key, value] of Object.entries(x)) {
    if (!isRecord(value)) continue;
    const { userId, username, createdAt } = value;
    const profile = parseProfile(value.profile);
    if (
      typeof userId === 'string' &&
      typeof username === 'string' &&
      typeof createdAt === 'string' &&
      profile
    ) {
      out[key] = { userId, username, createdAt, profile };
    }
  }
  return out;
}

function parseSession(x: unknown): AuthSession | null {
  if (!isRecord(x)) return null;
  const { userId, username, signedInAt, provider } = x;
  if (
    typeof userId !== 'string' ||
    typeof username !== 'string' ||
    typeof signedInAt !== 'string' ||
    provider !== 'mock'
  ) {
    return null;
  }
  return { userId, username, signedInAt, provider };
}

/**
 * Chuẩn hóa tên đăng nhập: bỏ khoảng trắng hai đầu, chuyển chữ thường.
 *
 * Parameters
 * ----------
 * raw : string
 *     Chuỗi người học nhập.
 *
 * Returns
 * -------
 * string
 *     Tên đăng nhập hợp lệ.
 *
 * Raises
 * ------
 * AuthError
 *     `invalid-username` khi không phải 3 đến 32 ký tự a-z, 0-9, `.`, `_`, `-`.
 */
export function normalizeUsername(raw: string): string {
  const name = raw.trim().toLowerCase();
  if (!USERNAME_RE.test(name)) {
    throw new AuthError(
      'invalid-username',
      'Tên đăng nhập gồm 3 đến 32 ký tự: chữ thường không dấu, số, ' +
        'dấu chấm, gạch dưới hoặc gạch ngang.',
    );
  }
  return name;
}

/**
 * Chuẩn hóa biệt danh: bỏ khoảng trắng thừa, kiểm tra độ dài.
 *
 * Raises
 * ------
 * AuthError
 *     `invalid-nickname` khi ngắn hơn 2 hoặc dài hơn 30 ký tự.
 */
export function normalizeNickname(raw: string): string {
  const nick = raw.trim().replace(/\s+/g, ' ');
  const length = [...nick].length;
  if (length < NICKNAME_MIN || length > NICKNAME_MAX) {
    throw new AuthError(
      'invalid-nickname',
      `Biệt danh dài từ ${NICKNAME_MIN} đến ${NICKNAME_MAX} ký tự.`,
    );
  }
  return nick;
}

/**
 * Tạo bộ chuyển đổi xác thực giả.
 *
 * Parameters
 * ----------
 * options : MockAuthOptions, optional
 *     Bộ lưu trữ và đồng hồ.
 *
 * Returns
 * -------
 * AuthProvider
 *     Đăng nhập lần đầu bằng một tên sẽ tạo tài khoản cục bộ cho tên đó, với
 *     biệt danh mặc định là tên đăng nhập và nhóm tuổi chưa chọn.
 */
export function createMockAuthProvider(options: MockAuthOptions = {}): AuthProvider {
  const storage = options.storage ?? defaultStorage();
  const now = options.now ?? (() => new Date());
  const listeners = new Set<AuthListener>();

  const loadAccounts = (): AccountMap =>
    parseAccounts(readJson(storage, MOCK_ACCOUNTS_KEY));
  const loadSession = (): AuthSession | null => {
    const session = parseSession(readJson(storage, MOCK_SESSION_KEY));
    // Phiên trỏ tới tài khoản không còn tồn tại thì coi như đã đăng xuất.
    return session && findAccount(loadAccounts(), session.username) ? session : null;
  };
  const emit = (session: AuthSession | null): void => {
    listeners.forEach((l) => l(session));
  };
  const requireAccount = (): { accounts: AccountMap; account: StoredAccount } => {
    const session = loadSession();
    const accounts = loadAccounts();
    const account = session ? findAccount(accounts, session.username) : undefined;
    if (!account) {
      throw new AuthError('not-signed-in', 'Bạn cần đăng nhập trước.');
    }
    return { accounts, account };
  };

  return {
    async signIn(input: SignInInput): Promise<AuthSession> {
      const username = normalizeUsername(input.username);
      const stamp = now().toISOString();
      const accounts = loadAccounts();
      let account = findAccount(accounts, username);
      if (!account) {
        account = {
          userId: `mock-${username}`,
          username,
          createdAt: stamp,
          profile: { nickname: username, ageGroup: null, updatedAt: stamp },
        };
        accounts[username] = account;
        writeJson(storage, MOCK_ACCOUNTS_KEY, accounts);
      }
      const session: AuthSession = {
        userId: account.userId,
        username,
        signedInAt: stamp,
        provider: 'mock',
      };
      writeJson(storage, MOCK_SESSION_KEY, session);
      emit(session);
      return session;
    },

    async signOut(): Promise<void> {
      const had = loadSession() !== null;
      try {
        storage.removeItem(MOCK_SESSION_KEY);
      } catch {
        // Phiên vẫn nằm trong bộ lưu trữ: không được báo là đã đăng xuất.
        throw storageFailed();
      }
      if (had) emit(null);
    },

    async getSession(): Promise<AuthSession | null> {
      return loadSession();
    },

    onChange(listener: AuthListener): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },

    async getProfile(): Promise<AccountProfile | null> {
      const session = loadSession();
      if (!session) return null;
      const account = findAccount(loadAccounts(), session.username);
      return account ? { ...account.profile } : null;
    },

    async updateProfile(patch: ProfilePatch): Promise<AccountProfile> {
      const { accounts, account } = requireAccount();
      const next: AccountProfile = { ...account.profile };
      if (patch.nickname !== undefined) next.nickname = normalizeNickname(patch.nickname);
      if (patch.ageGroup !== undefined) {
        if (patch.ageGroup !== null && !isAgeGroup(patch.ageGroup)) {
          throw new AuthError('invalid-age-group', 'Nhóm tuổi không hợp lệ.');
        }
        next.ageGroup = patch.ageGroup;
      }
      next.updatedAt = now().toISOString();
      accounts[account.username] = { ...account, profile: next };
      writeJson(storage, MOCK_ACCOUNTS_KEY, accounts);
      return { ...next };
    },
  };
}
