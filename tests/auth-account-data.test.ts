import { beforeEach, describe, expect, it } from 'vitest';
import { emptyAccountData, type AccountData } from '@/lib/auth/accountData';
import {
  EXPORT_FORMAT,
  MOCK_DATA_PREFIX,
  createMockAccountDataStore,
  parseAccountData,
} from '@/lib/auth/mockAccountData';
import { memoryStorage, type KeyValueStorage } from '@/lib/auth/mockProvider';
import { AuthError } from '@/lib/auth/types';

let storage: KeyValueStorage;
const now = () => new Date(Date.UTC(2026, 11, 5, 4, 0, 0));

const SAMPLE: AccountData = {
  version: 1,
  progress: { 'cpp-basics': ['hello-cpp'] },
  mistakes: {
    m1: { id: 'm1', updatedAt: 1, clientId: 'c', deleted: false, data: { q: 1 } },
  },
  reviews: { r1: { id: 'r1', updatedAt: 2, clientId: 'c', deleted: true, data: null } },
};

beforeEach(() => {
  storage = memoryStorage();
});

describe('kho dữ liệu tài khoản giả', () => {
  it('chưa có dữ liệu: trả về dữ liệu rỗng', () => {
    const store = createMockAccountDataStore({ storage, now });
    expect(store.load('mock-an')).toEqual(emptyAccountData());
  });

  it('lưu rồi đọc lại đúng, tách riêng từng tài khoản', () => {
    const store = createMockAccountDataStore({ storage, now });
    store.save('mock-an', SAMPLE);
    expect(createMockAccountDataStore({ storage }).load('mock-an')).toEqual(SAMPLE);
    expect(store.load('mock-binh')).toEqual(emptyAccountData());
  });

  it('xuất: JSON có định dạng, phiên bản, mã tài khoản, thời điểm và đủ dữ liệu', () => {
    const store = createMockAccountDataStore({ storage, now });
    store.save('mock-an', SAMPLE);
    const exported = JSON.parse(store.exportData('mock-an')) as Record<string, unknown>;
    expect(exported).toEqual({
      format: EXPORT_FORMAT,
      version: 1,
      userId: 'mock-an',
      exportedAt: '2026-12-05T04:00:00.000Z',
      data: SAMPLE,
    });
  });

  it('xuất khi chưa có dữ liệu: vẫn ra tệp hợp lệ với dữ liệu rỗng', () => {
    const store = createMockAccountDataStore({ storage, now });
    const exported = JSON.parse(store.exportData('mock-an')) as { data: unknown };
    expect(exported.data).toEqual(emptyAccountData());
  });

  it('xóa: mất dữ liệu của đúng tài khoản đó, các khóa khác giữ nguyên', () => {
    const store = createMockAccountDataStore({ storage, now });
    store.save('mock-an', SAMPLE);
    store.save('mock-binh', SAMPLE);
    storage.setItem('mtr.progress.cpp-basics', '["hello-cpp"]');
    expect(store.deleteData('mock-an')).toBe(true);
    expect(storage.getItem(MOCK_DATA_PREFIX + 'mock-an')).toBeNull();
    expect(store.load('mock-an')).toEqual(emptyAccountData());
    expect(store.load('mock-binh')).toEqual(SAMPLE);
    expect(storage.getItem('mtr.progress.cpp-basics')).toBe('["hello-cpp"]');
    expect(store.deleteData('mock-an')).toBe(false);
  });

  it('dữ liệu lưu hỏng: đọc ra rỗng, không ném lỗi', () => {
    const store = createMockAccountDataStore({ storage, now });
    for (const raw of ['{hỏng', '[]', '{"version":2}', '{"version":1,"progress":{"a":[1]}}']) {
      storage.setItem(MOCK_DATA_PREFIX + 'mock-an', raw);
      expect(store.load('mock-an')).toEqual(emptyAccountData());
    }
    expect(parseAccountData(SAMPLE)).toEqual(SAMPLE);
  });

  it('không ghi hoặc xóa được: báo storage-failed', () => {
    const broken: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    const store = createMockAccountDataStore({ storage: broken, now });
    expect(() => store.save('mock-an', SAMPLE)).toThrow(AuthError);
    expect(() => store.deleteData('mock-an')).toThrow(AuthError);
  });
});

describe('dữ liệu tài khoản hỏng', () => {
  it('xuất khi dữ liệu đã lưu bị hỏng: báo lỗi, không ra tệp rỗng', () => {
    const store = createMockAccountDataStore({ storage, now });
    storage.setItem(MOCK_DATA_PREFIX + 'mock-an', '{hỏng');
    expect(() => store.exportData('mock-an')).toThrow(AuthError);
  });

  it('bản ghi thiếu siêu dữ liệu bị coi là hỏng', () => {
    const bad = { ...SAMPLE, mistakes: { m1: { id: 'm1', updatedAt: 1, data: {} } } };
    expect(parseAccountData(bad)).toBeNull();
  });

  it('đọc bộ lưu trữ ném lỗi khi xóa: báo AuthError', () => {
    const broken: KeyValueStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    };
    const store = createMockAccountDataStore({ storage: broken, now });
    expect(() => store.deleteData('mock-an')).toThrow(AuthError);
    expect(store.load('mock-an')).toEqual(emptyAccountData());
  });
});
