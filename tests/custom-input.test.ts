/**
 * Kiểm tra "Dữ liệu của em": phân tích chuỗi, lời báo lỗi, và mọi mô phỏng có
 * `input` chạy được với dữ liệu ngẫu nhiên hợp lệ mà không vượt giới hạn.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { VIZ_LIMITS } from '@/visualizer/constants';
import {
  defaultRaw,
  defaultValues,
  formatInputValue,
  parseField,
  parseIntToken,
  validateInput,
} from '@/visualizer/customInput';
import { listVisualizationIds, loadVisualization } from '@/visualizer/registry';
import type {
  AlgorithmVisualization,
  TraceStep,
  VizInputField,
  VizInputSpec,
} from '@/visualizer/types';

/** Đúng các mô phỏng được bật nhập dữ liệu. */
const WITH_INPUT = [
  'arrays',
  'binary-search',
  'knapsack',
  'lis',
  'monotonic-stack',
  'prefix-sums',
  'sieve',
  'sorting-algorithms',
  'two-pointers',
];
const SAMPLES = 30;

const listField: VizInputField = {
  id: 'a',
  label: 'a',
  kind: 'int-list',
  default: [1, 2, 3],
  min: -5,
  max: 20,
  minLength: 2,
  maxLength: 5,
  sorted: { why: 'tìm kiếm nhị phân chỉ đúng trên dãy đã sắp' },
};
const intField: VizInputField = {
  id: 'x',
  label: 'x',
  kind: 'int',
  default: 3,
  min: 1,
  max: 9,
  rangeWhy: 'vì bảng chỉ có 9 cột',
};

function errorOf(field: VizInputField, raw: string): string {
  const r = parseField(field, raw);
  if (r.ok) throw new Error(`mong có lỗi với "${raw}"`);
  return r.error;
}

describe('phân tích ô nhập', () => {
  it('đọc số nguyên, kể cả dấu trừ và dấu cộng', () => {
    expect(parseIntToken('42')).toBe(42);
    expect(parseIntToken(' -7 ')).toBe(-7);
    expect(parseIntToken('+3')).toBe(3);
    expect(parseIntToken('3.5')).toBeNull();
    expect(parseIntToken('1e3')).toBeNull();
    expect(parseIntToken('')).toBeNull();
    expect(parseIntToken('99999999999999999999')).toBeNull();
  });

  it('số nguyên quá lớn được báo là quá lớn, không báo sai dạng', () => {
    expect(errorOf(intField, '99999999999999999999')).toContain('quá lớn');
    expect(errorOf(intField, 'abc')).toContain('không phải một số nguyên');
  });

  it('dãy chấp nhận dấu cách, dấu phẩy, chấm phẩy lẫn nhau', () => {
    expect(parseField(listField, ' 1, 2;3   4 ')).toEqual({ ok: true, value: [1, 2, 3, 4] });
    expect(parseField(listField, '-5,-5,0')).toEqual({ ok: true, value: [-5, -5, 0] });
  });

  it('báo lỗi dãy chưa sắp, nêu vị trí, giá trị và lý do', () => {
    expect(errorOf(listField, '1 5 2')).toBe(
      'Mảng phải sắp tăng dần vì tìm kiếm nhị phân chỉ đúng trên dãy đã sắp; ' +
        'phần tử thứ 3 (2) nhỏ hơn phần tử thứ 2 (5).',
    );
  });

  it('báo lỗi số không hợp lệ, độ dài và khoảng giá trị', () => {
    expect(errorOf(listField, '1 x 3')).toMatch(/"x" \(số thứ 2\) không phải số nguyên/);
    expect(errorOf(listField, '1')).toMatch(/Cần từ 2 đến 5 số .*em đang nhập 1 số/);
    expect(errorOf(listField, '1 2 3 4 5 6')).toMatch(/em đang nhập 6 số/);
    expect(errorOf(listField, '1 2 30')).toMatch(/Số thứ 3 \(30\) nằm ngoài khoảng cho phép từ -5 đến 20/);
    expect(errorOf(listField, '   ')).toMatch(/Ô này đang trống/);
    expect(errorOf(intField, '')).toMatch(/Ô này đang trống/);
    expect(errorOf(intField, 'abc')).toMatch(/"abc" không phải một số nguyên/);
    expect(errorOf(intField, '12')).toBe(
      '12 nằm ngoài khoảng cho phép từ 1 đến 9. Vì bảng chỉ có 9 cột.',
    );
    expect(errorOf(intField, '1 2')).toMatch(/không phải một số nguyên/);
  });

  it('không nhắc dấu trừ khi miền giá trị của ô là dương', () => {
    expect(errorOf(intField, 'abc')).not.toMatch(/dấu trừ/);
    expect(errorOf({ ...listField, min: 1 }, '1 x')).not.toMatch(/dấu trừ/);
    expect(errorOf(listField, '1 x')).toMatch(/dấu trừ/);
  });

  it('kiểm mọi ô trong một lượt, lỗi liên trường chỉ gắn vào ô chưa có lỗi riêng', () => {
    const spec: VizInputSpec = {
      fields: [listField, intField],
      check: (v) =>
        Array.isArray(v.a) && typeof v.x === 'number' && v.x > v.a.length
          ? [{ field: 'x', message: 'x phải ≤ số phần tử của a.' }]
          : [],
    };
    expect(validateInput(spec, { a: '1 2', x: '3' })).toEqual({
      errors: { x: 'x phải ≤ số phần tử của a.' },
    });
    // Hai ô cùng sai: thấy đủ cả hai lỗi.
    const both = validateInput(spec, { a: '2 1', x: '0' }).errors;
    expect(Object.keys(both).sort()).toEqual(['a', 'x']);
    expect(validateInput(spec, { a: '2 1', x: '3' }).errors).toHaveProperty('a');
    expect(validateInput(spec, { a: '2 1', x: '3' }).errors).not.toHaveProperty('x');
    expect(validateInput(spec, { a: '1 2 3', x: '2' })).toEqual({
      values: { a: [1, 2, 3], x: 2 },
      errors: {},
    });
    expect(validateInput(spec, {}).values).toBeUndefined();
  });

  it('chuỗi mẫu đọc lại đúng dữ liệu mẫu', () => {
    const spec: VizInputSpec = { fields: [listField, intField] };
    expect(defaultRaw(spec)).toEqual({ a: '1 2 3', x: '3' });
    expect(validateInput(spec, defaultRaw(spec)).values).toEqual(defaultValues(spec));
    expect(formatInputValue([4, -1])).toBe('4 -1');
  });
});

/** Bộ sinh số giả ngẫu nhiên có seed (mulberry32). */
function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Một bộ chuỗi nhập ngẫu nhiên theo mô tả ô (chưa chắc qua ràng buộc chung). */
function randomRaw(spec: VizInputSpec, rand: () => number): Record<string, string> {
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const raw: Record<string, string> = {};
  for (const f of spec.fields) {
    // Thu hẹp khoảng giá trị ở một số lượt để có nhiều số lặp lại.
    const narrow = rand() < 0.3;
    const lo = f.min;
    const hi = narrow ? Math.min(f.max, f.min + 5) : f.max;
    if (f.kind === 'int') {
      raw[f.id] = String(int(lo, hi));
      continue;
    }
    const minLen = f.minLength ?? 1;
    const maxLen = f.maxLength ?? 12;
    const r = rand();
    const len = r < 0.2 ? minLen : r < 0.5 ? maxLen : int(minLen, maxLen);
    const xs = Array.from({ length: len }, () => int(lo, hi));
    if (f.sorted) xs.sort((p, q) => p - q);
    raw[f.id] = xs.join(rand() < 0.5 ? ' ' : ', ');
  }
  return raw;
}

/** Lỗi bất biến của trace sinh từ dữ liệu riêng; rỗng khi ổn. */
function traceIssues(steps: readonly TraceStep[]): string[] {
  const issues: string[] = [];
  if (steps.length === 0) issues.push('trace rỗng');
  if (steps.length > VIZ_LIMITS.inputStepsMax) {
    issues.push(`${steps.length} bước > ${VIZ_LIMITS.inputStepsMax}`);
  }
  if (steps[0]?.predict) issues.push('bước đầu có câu hỏi');
  steps.forEach((s, k) => {
    const len = [...s.description].length;
    if (len > VIZ_LIMITS.stepDescMax) issues.push(`b${k}: mô tả dài ${len} ký tự`);
    const rows = s.board?.rows ?? [];
    if (rows.length > VIZ_LIMITS.boardRowsMax) issues.push(`b${k}: ${rows.length} hàng`);
    for (const r of rows) {
      if (r.cells.length > VIZ_LIMITS.boardColsMax) issues.push(`b${k}: ${r.cells.length} cột`);
    }
    for (const st of s.structures) {
      if (st.items.length > VIZ_LIMITS.structItemsMax) issues.push(`b${k}: cấu trúc quá dài`);
    }
    const p = s.predict;
    if (!p) return;
    if (p.choices.length < 2 || p.choices.length > 4) issues.push(`b${k}: ${p.choices.length} lựa chọn`);
    if (new Set(p.choices).size !== p.choices.length) issues.push(`b${k}: lựa chọn trùng`);
    if (!Number.isInteger(p.answer) || p.answer < 0 || p.answer >= p.choices.length) {
      issues.push(`b${k}: answer ${p.answer} không hợp lệ`);
    }
  });
  return issues;
}

describe('mô phỏng có "Dữ liệu của em"', () => {
  const vizs = new Map<string, AlgorithmVisualization>();
  beforeAll(async () => {
    for (const id of listVisualizationIds()) {
      const v = await loadVisualization(id);
      if (v) vizs.set(id, v);
    }
  });

  it('đúng 6 mô phỏng bật ô nhập', () => {
    const ids = [...vizs.values()].filter((v) => v.input).map((v) => v.id).sort();
    expect(ids).toEqual(WITH_INPUT);
  });

  it('knapsack: w và v lệch số lượng thì cả hai ô đều báo lỗi, không nhắc dấu trừ', () => {
    const spec = vizs.get('knapsack')?.input as VizInputSpec;
    const r = validateInput(spec, { w: '2 3', v: '1', W: '5' });
    expect(r.values).toBeUndefined();
    expect(Object.keys(r.errors).sort()).toEqual(['v', 'w']);
    expect(r.errors.w).toMatch(/cùng số lượng.*2 khối lượng.*1 số/);
    expect(r.errors.v).toMatch(/cùng số lượng.*1 giá trị.*2 số/);
    const bad = validateInput(spec, { w: '2 x', v: '1', W: 'abc' }).errors;
    expect(Object.keys(bad).sort()).toEqual(['W', 'w']);
    expect(bad.w).not.toMatch(/dấu trừ/);
    expect(bad.W).not.toMatch(/dấu trừ/);
  });

  for (const id of WITH_INPUT) {
    describe(id, () => {
      it('dữ liệu mẫu qua được mọi ràng buộc của chính nó', () => {
        const spec = vizs.get(id)?.input as VizInputSpec;
        const r = validateInput(spec, defaultRaw(spec));
        expect(r.errors).toEqual({});
        expect(r.values).toEqual(defaultValues(spec));
      });

      it(`${SAMPLES} bộ dữ liệu ngẫu nhiên hợp lệ chạy trọn và trong giới hạn`, () => {
        const viz = vizs.get(id) as AlgorithmVisualization;
        const spec = viz.input as VizInputSpec;
        const rand = rng(0x5eed + id.length * 7919);
        let made = 0;
        let tries = 0;
        while (made < SAMPLES) {
          tries++;
          if (tries > SAMPLES * 200) throw new Error('bộ sinh không tạo đủ dữ liệu hợp lệ');
          const raw = randomRaw(spec, rand);
          const r = validateInput(spec, raw);
          if (!r.values) continue;
          made++;
          let steps: TraceStep[] = [];
          expect(() => {
            steps = viz.buildTrace(r.values);
          }, JSON.stringify(raw)).not.toThrow();
          expect(traceIssues(steps), JSON.stringify(raw)).toEqual([]);
        }
      });
    });
  }
});
