import { beforeEach, describe, expect, it } from 'vitest';
import {
  MOCK_ACCOUNTS_KEY,
  MOCK_SESSION_KEY,
  createMockAuthProvider,
  memoryStorage,
  normalizeNickname,
  normalizeUsername,
  type KeyValueStorage,
} from '@/lib/auth/mockProvider';
import { AuthError, type AuthProvider, type AuthSession } from '@/lib/auth/types';

let storage: KeyValueStorage;
let clock: number;
const now = () => new Date(clock);

function makeProvider(): AuthProvider {
  return createMockAuthProvider({ storage, now });
}

beforeEach(() => {
  storage = memoryStorage();
  clock = Date.UTC(2026, 11, 5, 3, 0, 0);
});

async function expectAuthError(p: Promise<unknown>, code: string): Promise<void> {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(AuthError);
  expect((err as AuthError).code).toBe(code);
}

describe('chuẩn hóa dữ liệu nhập', () => {
  it('tên đăng nhập: bỏ khoảng trắng, chữ thường, đúng bộ ký tự', () => {
    expect(normalizeUsername('  An.Nguyen_09 ')).toBe('an.nguyen_09');
    for (const bad of ['', 'ab', 'có dấu', 'a b c', 'x'.repeat(33), 'a@b.c']) {
      expect(() => normalizeUsername(bad)).toThrow(AuthError);
    }
  });

  it('biệt danh: gộp khoảng trắng, đếm theo ký tự Unicode', () => {
    expect(normalizeNickname('  Minh   Triết ')).toBe('Minh Triết');
    expect(normalizeNickname('Tú')).toBe('Tú');
    expect(() => normalizeNickname(' a ')).toThrow(AuthError);
    expect(() => normalizeNickname('é'.repeat(31))).toThrow(AuthError);
    expect(normalizeNickname('é'.repeat(30))).toBe('é'.repeat(30));
  });
});

describe('createMockAuthProvider', () => {
  it('chưa đăng nhập: không có phiên, không có hồ sơ', async () => {
    const auth = makeProvider();
    expect(await auth.getSession()).toBeNull();
    expect(await auth.getProfile()).toBeNull();
  });

  it('đăng nhập lần đầu tạo tài khoản và hồ sơ mặc định', async () => {
    const auth = makeProvider();
    const session = await auth.signIn({ username: ' HocSinh01 ' });
    expect(session).toEqual({
      userId: 'mock-hocsinh01',
      username: 'hocsinh01',
      signedInAt: '2026-12-05T03:00:00.000Z',
      provider: 'mock',
    });
    expect(await auth.getSession()).toEqual(session);
    expect(await auth.getProfile()).toEqual({
      nickname: 'hocsinh01',
      ageGroup: null,
      updatedAt: '2026-12-05T03:00:00.000Z',
    });
  });

  it('tên không hợp lệ: ném lỗi và không ghi gì', async () => {
    const auth = makeProvider();
    await expectAuthError(auth.signIn({ username: 'x' }), 'invalid-username');
    expect(storage.getItem(MOCK_SESSION_KEY)).toBeNull();
    expect(storage.getItem(MOCK_ACCOUNTS_KEY)).toBeNull();
  });

  it('phiên và hồ sơ còn sau khi tạo lại bộ chuyển đổi (tải lại trang)', async () => {
    const first = makeProvider();
    await first.signIn({ username: 'lan' });
    await first.updateProfile({ nickname: 'Lan Anh', ageGroup: '12-15' });
    const second = makeProvider();
    expect((await second.getSession())?.username).toBe('lan');
    expect(await second.getProfile()).toMatchObject({
      nickname: 'Lan Anh',
      ageGroup: '12-15',
    });
  });

  it('sửa hồ sơ: chỉ đổi trường được truyền, cập nhật thời điểm', async () => {
    const auth = makeProvider();
    await auth.signIn({ username: 'binh' });
    clock += 60_000;
    const a = await auth.updateProfile({ ageGroup: '16-18' });
    expect(a).toEqual({
      nickname: 'binh',
      ageGroup: '16-18',
      updatedAt: '2026-12-05T03:01:00.000Z',
    });
    const b = await auth.updateProfile({ nickname: '  Bình  Minh ' });
    expect(b.nickname).toBe('Bình Minh');
    expect(b.ageGroup).toBe('16-18');
    const c = await auth.updateProfile({ ageGroup: null });
    expect(c.ageGroup).toBeNull();
  });

  it('sửa hồ sơ sai: ném lỗi, hồ sơ giữ nguyên', async () => {
    const auth = makeProvider();
    await auth.signIn({ username: 'chi' });
    const before = await auth.getProfile();
    await expectAuthError(auth.updateProfile({ nickname: 'a' }), 'invalid-nickname');
    await expectAuthError(
      auth.updateProfile({ ageGroup: 'gia' as never }),
      'invalid-age-group',
    );
    expect(await auth.getProfile()).toEqual(before);
  });

  it('sửa hồ sơ khi chưa đăng nhập: ném not-signed-in', async () => {
    const auth = makeProvider();
    await expectAuthError(auth.updateProfile({ nickname: 'Ai đó' }), 'not-signed-in');
  });

  it('đăng xuất giữ tài khoản; đăng nhập lại thấy hồ sơ cũ', async () => {
    const auth = makeProvider();
    await auth.signIn({ username: 'dung' });
    await auth.updateProfile({ nickname: 'Dũng' });
    await auth.signOut();
    expect(await auth.getSession()).toBeNull();
    expect(await auth.getProfile()).toBeNull();
    await auth.signIn({ username: 'DUNG' });
    expect((await auth.getProfile())?.nickname).toBe('Dũng');
  });

  it('hai tài khoản trên cùng máy có hồ sơ riêng', async () => {
    const auth = makeProvider();
    await auth.signIn({ username: 'mot' });
    await auth.updateProfile({ nickname: 'Số Một' });
    await auth.signIn({ username: 'hai' });
    expect((await auth.getProfile())?.nickname).toBe('hai');
    await auth.signIn({ username: 'mot' });
    expect((await auth.getProfile())?.nickname).toBe('Số Một');
  });

  it('onChange báo đăng nhập và đăng xuất; hủy đăng ký thì thôi báo', async () => {
    const auth = makeProvider();
    const seen: (AuthSession | null)[] = [];
    const off = auth.onChange((s) => seen.push(s));
    await auth.signIn({ username: 'emma' });
    await auth.signOut();
    await auth.signOut();
    off();
    await auth.signIn({ username: 'emma' });
    expect(seen.map((s) => s?.username ?? null)).toEqual(['emma', null]);
  });

  it('dữ liệu lưu hỏng: coi như chưa đăng nhập, không ném lỗi', async () => {
    storage.setItem(MOCK_SESSION_KEY, '{không phải json');
    storage.setItem(MOCK_ACCOUNTS_KEY, '[1,2,3]');
    const auth = makeProvider();
    expect(await auth.getSession()).toBeNull();
    expect(await auth.getProfile()).toBeNull();
    expect((await auth.signIn({ username: 'phuc' })).username).toBe('phuc');
  });

  it('phiên trỏ tới tài khoản đã mất: coi như chưa đăng nhập', async () => {
    const auth = makeProvider();
    await auth.signIn({ username: 'giang' });
    storage.removeItem(MOCK_ACCOUNTS_KEY);
    expect(await auth.getSession()).toBeNull();
  });

  it('tên trùng thuộc tính của Object vẫn là tài khoản bình thường', async () => {
    for (const name of ['constructor', '__proto__', 'tostring', 'hasownproperty']) {
      const auth = makeProvider();
      const session = await auth.signIn({ username: name });
      expect(session).toMatchObject({ userId: `mock-${name}`, username: name });
      expect(await auth.getSession()).toEqual(session);
      await auth.updateProfile({ nickname: `Bạn ${name}` });
      const reloaded = makeProvider();
      expect((await reloaded.getSession())?.username).toBe(name);
      expect((await reloaded.getProfile())?.nickname).toBe(`Bạn ${name}`);
    }
  });

  it('không ghi được khi đăng nhập: báo storage-failed, không phát sự kiện', async () => {
    const broken: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => undefined,
    };
    const auth = createMockAuthProvider({ storage: broken, now });
    const seen: unknown[] = [];
    auth.onChange((s) => seen.push(s));
    await expectAuthError(auth.signIn({ username: 'hanh' }), 'storage-failed');
    expect(seen).toEqual([]);
  });

  it('không ghi được khi sửa hồ sơ hay đăng xuất: báo storage-failed', async () => {
    let failing = false;
    const flaky: KeyValueStorage = {
      getItem: (k) => storage.getItem(k),
      setItem: (k, v) => {
        if (failing) throw new Error('QuotaExceededError');
        storage.setItem(k, v);
      },
      removeItem: (k) => {
        if (failing) throw new Error('SecurityError');
        storage.removeItem(k);
      },
    };
    const auth = createMockAuthProvider({ storage: flaky, now });
    await auth.signIn({ username: 'hanh' });
    const before = await auth.getProfile();
    failing = true;
    await expectAuthError(auth.updateProfile({ nickname: 'Hạnh' }), 'storage-failed');
    expect(await auth.getProfile()).toEqual(before);
    await expectAuthError(auth.signOut(), 'storage-failed');
    expect((await auth.getSession())?.username).toBe('hanh');
  });

  it('không cần localStorage: tự dùng bộ nhớ trong', async () => {
    const auth = createMockAuthProvider();
    await auth.signIn({ username: 'khoa' });
    expect((await auth.getSession())?.username).toBe('khoa');
  });
});
