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
  inputText,
  inputTuples,
  inputWords,
  parseIntToken,
  TEXT_ALPHABET,
  toTuples,
  toWords,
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
  'arrays-2d',
  'binary-search',
  'heap',
  'interval-dp',
  'kmp',
  'knapsack',
  'lcs-edit-distance',
  'lis',
  'monotonic-queue',
  'monotonic-stack',
  'prefix-sums',
  'sieve',
  'sorting-algorithms',
  'two-pointers',
];
const SAMPLES = 30;
/**
 * Các mô phỏng được kiểm thêm: đáp án số của câu "đoán bước kế" phải hiện ra ở
 * bước mang câu hỏi, với cả dữ liệu ngẫu nhiên.
 */
const PREDICT_CHECKED = new Set([
  'arrays-2d',
  'heap',
  'interval-dp',
  'kmp',
  'lcs-edit-distance',
  'monotonic-queue',
  'prefix-sums',
]);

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

const textField: VizInputField = {
  id: 's',
  label: 's',
  kind: 'text',
  default: 'abab',
  minLength: 2,
  maxLength: 6,
  lengthWhy: 'vì bảng chỉ có 6 cột',
  alphabet: { ...TEXT_ALPHABET.lower, why: 'vì code đổi ký tự thành chỉ số bằng c - \'a\'' },
};
const edgeField: VizInputField = {
  id: 'edges',
  label: 'Danh sách cạnh',
  kind: 'int-tuples',
  size: 3,
  noun: 'cạnh',
  default: [
    [1, 2, 7],
    [2, 3, 4],
  ],
  min: 1,
  max: 5,
  rangeWhy: 'vì đồ thị có 5 đỉnh',
  parts: [{ name: 'u' }, { name: 'v' }, { name: 'w', min: 0, max: 99, rangeWhy: 'vì nhãn cạnh vừa hai chữ số' }],
  minLength: 1,
  maxLength: 4,
};
const gridField: VizInputField = {
  id: 'g',
  label: 'Lưới',
  kind: 'int-tuples',
  size: 2,
  noun: 'hàng',
  default: [
    [1, 2],
    [3, 4],
  ],
  min: -9,
  max: 9,
  minLength: 2,
  maxLength: 2,
  lengthWhy: 'vì code khai báo int g[2][2]',
};

const wordsField: VizInputField = {
  id: 'words',
  label: 'Các từ',
  kind: 'text-list',
  default: ['cat', 'car', 'dog'],
  noun: 'từ',
  minLength: 1,
  maxLength: 4,
  lengthWhy: 'để cây vừa màn hình',
  itemMaxLength: 5,
  itemLengthWhy: 'vì cây chỉ vẽ tối đa 5 tầng',
  alphabet: { ...TEXT_ALPHABET.lower, why: 'vì mỗi nút có 26 nhánh a đến z' },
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

  it('dãy cần đúng một số lượng thì báo "đúng", kèm lý do riêng nếu có', () => {
    const four: VizInputField = {
      ...listField,
      sorted: undefined,
      minLength: 4,
      maxLength: 4,
      lengthWhy: 'vì hình chữ nhật cho bằng hai góc',
    };
    expect(errorOf(four, '1 2 3')).toBe(
      'Cần đúng 4 số vì hình chữ nhật cho bằng hai góc; em đang nhập 3 số.',
    );
    expect(errorOf(four, '')).toMatch(/Nhập đúng 4 số/);
  });
});

describe('ô nhập xâu ký tự', () => {
  it('đọc xâu, bỏ khoảng trắng hai đầu, giữ nguyên hoa thường', () => {
    expect(parseField(textField, '  abca ')).toEqual({ ok: true, value: 'abca' });
    expect(parseField({ ...textField, alphabet: TEXT_ALPHABET.alnum }, 'aB9')).toEqual({
      ok: true,
      value: 'aB9',
    });
  });

  it('đổi hoa thường trước khi kiểm khi ô khai báo fold', () => {
    expect(parseField({ ...textField, fold: 'lower' }, 'AbC')).toEqual({ ok: true, value: 'abc' });
    expect(parseField({ ...textField, alphabet: TEXT_ALPHABET.upper, fold: 'upper' }, 'abc')).toEqual(
      { ok: true, value: 'ABC' },
    );
  });

  it('báo ký tự ngoài bảng chữ cái: vị trí, ký tự và lý do', () => {
    expect(errorOf(textField, 'abXa')).toBe(
      'Ký tự thứ 3 ("X") không dùng được: xâu chỉ gồm chữ cái thường không dấu (a đến z). ' +
        "Vì code đổi ký tự thành chỉ số bằng c - 'a'.",
    );
    expect(errorOf(textField, 'ab cd')).toMatch(/Ký tự thứ 3 \(dấu cách\) không dùng được/);
    expect(errorOf(textField, 'ắb')).toMatch(/Ký tự đầu tiên \("ắ"\)/);
  });

  it('báo độ dài ngoài giới hạn kèm lý do, và ô trống', () => {
    expect(errorOf(textField, 'a')).toBe(
      'Cần từ 2 đến 6 ký tự; em đang nhập 1 ký tự. Vì bảng chỉ có 6 cột.',
    );
    expect(errorOf(textField, 'abcdefg')).toMatch(/em đang nhập 7 ký tự/);
    expect(errorOf(textField, '   ')).toMatch(
      /Ô này đang trống\. Nhập một xâu từ 2 đến 6 ký tự, chỉ gồm chữ cái thường/,
    );
  });

  it('chuỗi mẫu đọc lại đúng dữ liệu mẫu, đọc bằng inputText', () => {
    const spec: VizInputSpec = { fields: [textField] };
    expect(defaultRaw(spec)).toEqual({ s: 'abab' });
    const values = validateInput(spec, defaultRaw(spec)).values;
    expect(values).toEqual({ s: 'abab' });
    expect(inputText(values, 's', 'zz')).toBe('abab');
    expect(inputText(undefined, 's', 'zz')).toBe('zz');
    expect(inputText({ s: 3 }, 's', 'zz')).toBe('zz');
  });
});

describe('ô nhập nhiều xâu', () => {
  it('đọc các xâu cách nhau bằng dấu cách, dấu phẩy, chấm phẩy hoặc xuống dòng', () => {
    const want = { ok: true, value: 'cat car dog' };
    expect(parseField(wordsField, ' cat  car dog ')).toEqual(want);
    expect(parseField(wordsField, 'cat, car;dog')).toEqual(want);
    expect(parseField(wordsField, 'cat\ncar\ndog')).toEqual(want);
    expect(parseField({ ...wordsField, fold: 'lower' }, 'Cat CAR dog')).toEqual(want);
  });

  it('giá trị là một xâu, tách lại bằng toWords và inputWords', () => {
    const spec: VizInputSpec = { fields: [wordsField] };
    expect(defaultRaw(spec)).toEqual({ words: 'cat car dog' });
    expect(defaultValues(spec)).toEqual({ words: 'cat car dog' });
    const values = validateInput(spec, defaultRaw(spec)).values;
    expect(values).toEqual(defaultValues(spec));
    expect(toWords(values?.words)).toEqual(['cat', 'car', 'dog']);
    expect(inputWords(values, 'words', [])).toEqual(['cat', 'car', 'dog']);
    expect(inputWords(undefined, 'words', ['x'])).toEqual(['x']);
    expect(toWords(undefined)).toEqual([]);
    expect(toWords('')).toEqual([]);
  });

  it('báo đúng từ sai: ký tự lạ, quá dài, kèm lý do', () => {
    expect(errorOf(wordsField, 'cat cAr')).toBe(
      'Từ thứ 2 ("cAr"): ký tự thứ 2 ("A") không dùng được, mỗi từ chỉ gồm chữ cái thường ' +
        'không dấu (a đến z). Vì mỗi nút có 26 nhánh a đến z.',
    );
    expect(errorOf(wordsField, 'banana cat')).toBe(
      'Từ đầu tiên ("banana") có 6 ký tự; mỗi từ cần từ 1 đến 5 ký tự. Vì cây chỉ vẽ tối đa 5 tầng.',
    );
    expect(errorOf({ ...wordsField, itemMinLength: 2 }, 'cat a')).toMatch(
      /Từ thứ 2 \("a"\) có 1 ký tự; mỗi từ cần từ 2 đến 5 ký tự/,
    );
  });

  it('báo số xâu ngoài giới hạn và ô trống', () => {
    expect(errorOf(wordsField, 'a b c d e')).toBe(
      'Cần từ 1 đến 4 từ để cây vừa màn hình; em đang nhập 5 từ.',
    );
    expect(errorOf(wordsField, '  ')).toBe(
      'Ô này đang trống. Nhập từ 1 đến 4 từ, cách nhau bằng dấu cách hoặc dấu phẩy; ' +
        'mỗi từ chỉ gồm chữ cái thường không dấu (a đến z).',
    );
  });

  it('ràng buộc giữa các xâu viết được trong check bằng toWords', () => {
    const spec: VizInputSpec = {
      fields: [wordsField],
      check: (v) => {
        const words = toWords(v.words);
        const dup = words.find((w, k) => words.indexOf(w) !== k);
        return dup ? [{ field: 'words', message: `Từ "${dup}" bị lặp.` }] : [];
      },
    };
    expect(validateInput(spec, { words: 'cat dog cat' }).errors).toEqual({
      words: 'Từ "cat" bị lặp.',
    });
    expect(validateInput(spec, { words: 'cat dog' }).values).toEqual({ words: 'cat dog' });
  });
});

describe('giá trị rỗng và ô không có trần', () => {
  it('minLength 0: để trống ô là hợp lệ ở cả bốn kiểu có độ dài', () => {
    expect(parseField({ ...textField, minLength: 0 }, '  ')).toEqual({ ok: true, value: '' });
    expect(parseField({ ...listField, minLength: 0 }, '')).toEqual({ ok: true, value: [] });
    expect(parseField({ ...edgeField, minLength: 0 }, ' \n ')).toEqual({ ok: true, value: [] });
    expect(parseField({ ...wordsField, minLength: 0 }, '')).toEqual({ ok: true, value: '' });
  });

  it('minLength 0: giá trị rỗng đọc lại được và vẫn chặn khi vượt trần', () => {
    const spec: VizInputSpec = {
      fields: [
        { ...edgeField, minLength: 0, default: [] },
        { ...wordsField, minLength: 0, default: [] },
        { ...textField, minLength: 0, default: '' },
      ],
    };
    expect(defaultRaw(spec)).toEqual({ edges: '', words: '', s: '' });
    const values = validateInput(spec, defaultRaw(spec)).values;
    expect(values).toEqual({ edges: [], words: '', s: '' });
    expect(values).toEqual(defaultValues(spec));
    // Mẫu khác rỗng vẫn không lấn vào khi học sinh cố ý để trống.
    expect(inputTuples(values, 'edges', 3, [[1, 2, 3]])).toEqual([]);
    expect(inputWords(values, 'words', ['x'])).toEqual([]);
    expect(inputText(values, 's', 'x')).toBe('');
    expect(errorOf({ ...wordsField, minLength: 0 }, 'a b c d e')).toMatch(/Cần nhiều nhất 4 từ/);
    expect(errorOf({ ...textField, minLength: 0 }, 'abcdefg')).toMatch(/Cần nhiều nhất 6 ký tự/);
  });

  it('không khai minLength thì vẫn không được để trống', () => {
    expect(errorOf({ ...listField, minLength: undefined }, '')).toMatch(/Ô này đang trống/);
    expect(errorOf({ ...edgeField, minLength: undefined }, '')).toMatch(/Ô này đang trống/);
    expect(errorOf({ ...wordsField, minLength: undefined }, '')).toMatch(/Ô này đang trống/);
  });

  it('thiếu maxLength thì lời báo ghi "ít nhất n", không in Infinity', () => {
    const open = { minLength: 3, maxLength: undefined };
    const msgs = [
      errorOf({ ...edgeField, ...open }, '1 2 3'),
      errorOf({ ...edgeField, ...open }, ''),
      errorOf({ ...listField, ...open, sorted: undefined }, '1 2'),
      errorOf({ ...listField, ...open, sorted: undefined }, ''),
      errorOf({ ...wordsField, ...open }, 'a b'),
      errorOf({ ...wordsField, ...open }, ''),
    ];
    for (const m of msgs) expect(m).not.toMatch(/Infinity/);
    expect(msgs[0]).toBe(
      'Cần ít nhất 3 cạnh để mô phỏng vừa màn hình và không quá dài; em đang nhập 1 cạnh.',
    );
    expect(msgs[2]).toMatch(/^Cần ít nhất 3 số /);
    expect(msgs[3]).toMatch(/Nhập ít nhất 3 số/);
    expect(msgs[4]).toMatch(/^Cần ít nhất 3 từ /);
    // Không có trần thì nhập nhiều vẫn qua.
    expect(parseField({ ...edgeField, ...open }, '1 2 3\n'.repeat(40)).ok).toBe(true);
  });
});

describe('ô nhập nhiều bộ số', () => {
  it('đọc mỗi bộ một dòng, hoặc ngăn bằng chấm phẩy, hoặc gõ liền một mạch', () => {
    const want = { ok: true, value: [1, 2, 7, 2, 3, 4] };
    expect(parseField(edgeField, '1 2 7\n2 3 4')).toEqual(want);
    expect(parseField(edgeField, ' 1 2 7 ;2, 3, 4;\n')).toEqual(want);
    expect(parseField(edgeField, '1 2 7 2 3 4')).toEqual(want);
    expect(parseField(edgeField, '1,2,7,2,3,4')).toEqual(want);
    expect(parseField(edgeField, '1 2 7\r\n\r\n2 3 4\r\n')).toEqual(want);
  });

  it('giá trị là dãy phẳng, tách lại thành từng bộ bằng toTuples và inputTuples', () => {
    const spec: VizInputSpec = { fields: [edgeField] };
    const values = validateInput(spec, { edges: '1 2 7\n2 3 4' }).values;
    expect(toTuples(values?.edges, 3)).toEqual([
      [1, 2, 7],
      [2, 3, 4],
    ]);
    expect(inputTuples(values, 'edges', 3, [])).toEqual([
      [1, 2, 7],
      [2, 3, 4],
    ]);
    const sample = [[9, 9, 9]];
    const copy = inputTuples(undefined, 'edges', 3, sample);
    expect(copy).toEqual(sample);
    expect(copy[0]).not.toBe(sample[0]);
    expect(toTuples(undefined, 3)).toEqual([]);
  });

  it('gõ liền mà số lượng số không chia hết cho k: nêu bộ đang thiếu', () => {
    expect(errorOf(edgeField, '1 2 7 2 3')).toBe(
      'Mỗi cạnh cần đúng 3 số (u v w) nhưng em nhập 5 số, không chia hết cho 3: ' +
        'cạnh thứ 2 mới có 2 số.',
    );
    expect(errorOf(edgeField, '1 2')).toMatch(/cạnh đầu tiên mới có 2 số/);
    expect(errorOf(gridField, '1 2 3')).toMatch(/Mỗi hàng cần đúng 2 số nhưng em nhập 3 số/);
  });

  it('mỗi bộ một dòng: nêu đúng bộ thừa hoặc thiếu số', () => {
    expect(errorOf(edgeField, '1 2 7\n2 3\n3 4 1')).toBe(
      'Cạnh thứ 2 có 2 số, nhưng mỗi cạnh cần đúng 3 số (u v w).',
    );
    expect(errorOf(edgeField, '1 2 7 9; 2 3 4')).toMatch(/^Cạnh đầu tiên có 4 số/);
    // Tổng số lượng số vẫn chia hết cho 3 nhưng từng dòng thì sai.
    expect(errorOf(edgeField, '1 2\n7 2 3 4')).toMatch(/^Cạnh đầu tiên có 2 số/);
  });

  it('báo số không hợp lệ kèm vị trí', () => {
    expect(errorOf(edgeField, '1 2 7\n2 x 4')).toMatch(/"x" \(ở cạnh thứ 2\) không phải số nguyên/);
    expect(errorOf(edgeField, '1 2 7 2 x 4')).toMatch(/"x" \(số thứ 5\) không phải số nguyên/);
    expect(errorOf(edgeField, '1 2 7\n2 x 4')).not.toMatch(/dấu trừ/);
    expect(errorOf(gridField, '1 x')).toMatch(/dấu trừ/);
  });

  it('báo giá trị ngoài khoảng theo từng vị trí trong bộ, kèm lý do', () => {
    expect(errorOf(edgeField, '1 2 7\n6 3 4')).toBe(
      'Cạnh thứ 2: u = 6 nằm ngoài khoảng cho phép từ 1 đến 5. Vì đồ thị có 5 đỉnh.',
    );
    expect(errorOf(edgeField, '1 2 100')).toBe(
      'Cạnh đầu tiên: w = 100 nằm ngoài khoảng cho phép từ 0 đến 99. Vì nhãn cạnh vừa hai chữ số.',
    );
    // Trọng số 0 hợp lệ dù đỉnh phải từ 1.
    expect(parseField(edgeField, '1 2 0').ok).toBe(true);
    expect(errorOf(gridField, '1 2\n3 10')).toBe(
      'Hàng thứ 2: số thứ 2 (10) nằm ngoài khoảng cho phép từ -9 đến 9.',
    );
  });

  it('báo số bộ ngoài giới hạn và ô trống', () => {
    expect(errorOf(edgeField, '1 2 3\n1 2 3\n1 2 3\n1 2 3\n1 2 3')).toBe(
      'Cần từ 1 đến 4 cạnh để mô phỏng vừa màn hình và không quá dài; em đang nhập 5 cạnh.',
    );
    expect(errorOf(gridField, '1 2')).toBe(
      'Cần đúng 2 hàng vì code khai báo int g[2][2]; em đang nhập 1 hàng.',
    );
    expect(errorOf(edgeField, ' \n ')).toBe(
      'Ô này đang trống. Nhập mỗi cạnh 3 số (u v w) trên một dòng.',
    );
  });

  it('chuỗi mẫu mỗi bộ một dòng và đọc lại đúng dữ liệu mẫu', () => {
    const spec: VizInputSpec = { fields: [edgeField, gridField] };
    expect(defaultRaw(spec)).toEqual({ edges: '1 2 7\n2 3 4', g: '1 2\n3 4' });
    expect(defaultValues(spec)).toEqual({ edges: [1, 2, 7, 2, 3, 4], g: [1, 2, 3, 4] });
    expect(validateInput(spec, defaultRaw(spec)).values).toEqual(defaultValues(spec));
    expect(formatInputValue([1, 2, 3, 4], gridField)).toBe('1 2\n3 4');
  });

  it('ràng buộc giữa các bộ viết được trong check bằng toTuples', () => {
    const spec: VizInputSpec = {
      fields: [edgeField],
      check: (v) =>
        toTuples(v.edges, 3).flatMap(([u, w], k) =>
          u === w ? [{ field: 'edges', message: `Cạnh thứ ${k + 1} nối một đỉnh với chính nó.` }] : [],
        ),
    };
    expect(validateInput(spec, { edges: '1 2 3\n4 4 1' }).errors).toEqual({
      edges: 'Cạnh thứ 2 nối một đỉnh với chính nó.',
    });
    expect(validateInput(spec, { edges: '1 2 3' }).values).toEqual({ edges: [1, 2, 3] });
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
    const pickLen = (minLen = 1, maxLen = 12) => {
      const r = rand();
      return r < 0.2 ? minLen : r < 0.5 ? maxLen : int(minLen, maxLen);
    };
    if (f.kind === 'text-list') {
      const all = [...f.alphabet.chars];
      const pool = narrow ? all.slice(0, 2) : all;
      const word = () =>
        Array.from({ length: int(f.itemMinLength ?? 1, f.itemMaxLength) }, () => pool[int(0, pool.length - 1)]).join('');
      raw[f.id] = Array.from({ length: pickLen(f.minLength, f.maxLength) }, word).join(' ');
      continue;
    }
    if (f.kind === 'text') {
      // Bảng chữ cái hẹp (2 hoặc 3 ký tự) ở phần lớn lượt để có nhiều ký tự trùng nhau.
      const all = [...f.alphabet.chars];
      const pool = rand() < 0.7 ? all.slice(0, narrow ? 2 : 3) : all;
      raw[f.id] = Array.from({ length: pickLen(f.minLength, f.maxLength) }, () => pool[int(0, pool.length - 1)]).join('');
      continue;
    }
    const lo = f.min;
    const hi = narrow ? Math.min(f.max, f.min + 5) : f.max;
    if (f.kind === 'int') {
      raw[f.id] = String(int(lo, hi));
      continue;
    }
    if (f.kind === 'int-tuples') {
      const rows = Array.from({ length: pickLen(f.minLength, f.maxLength) }, () =>
        Array.from({ length: f.size }, (_, p) => {
          const pLo = f.parts?.[p]?.min ?? lo;
          const pHi = f.parts?.[p]?.max ?? f.max;
          return int(pLo, narrow ? Math.min(pHi, pLo + 5) : pHi);
        }).join(' '),
      );
      raw[f.id] = rows.join(rand() < 0.5 ? '\n' : '; ');
      continue;
    }
    const xs = Array.from({ length: pickLen(f.minLength, f.maxLength) }, () => int(lo, hi));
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

/** Mọi chữ hiển thị trạng thái của một bước, để dò con số của đáp án. */
function stateText(step: TraceStep): string {
  const parts: string[] = [step.description, step.board?.caption ?? ''];
  parts.push(...Object.values(step.variables ?? {}), ...Object.values(step.badges ?? {}));
  for (const st of step.structures) {
    for (const item of st.items) parts.push(item.label, item.value ?? '');
  }
  for (const row of step.board?.rows ?? []) {
    for (const cell of row.cells) parts.push(cell.value);
  }
  return parts.join(' \n ').replace(/−/g, '-');
}

/**
 * Câu "đoán bước kế" có đáp án là một con số thì con số đó phải hiện ra ở bước
 * mang câu hỏi (bước được hiện sau khi trả lời); rỗng khi ổn.
 */
function predictAnswerIssues(steps: readonly TraceStep[]): string[] {
  const issues: string[] = [];
  steps.forEach((s, k) => {
    const answer = s.predict?.choices[s.predict.answer]?.trim() ?? '';
    if (!/^-?\d+$/.test(answer)) return;
    const shown = new Set<number>();
    for (const m of stateText(s).matchAll(/(-?)(\d+)/g)) {
      shown.add(Number(m[2]));
      if (m[1] === '-') shown.add(-Number(m[2]));
    }
    if (!shown.has(Number(answer))) issues.push(`b${k}: đáp án ${answer} không hiện trong bước`);
  });
  return issues;
}

/** Băm FNV-1a 32 bit của một chuỗi, viết dạng 8 chữ số hex. */
function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/**
 * Bản tóm tắt cố định của trace mẫu (không truyền `input`), chụp từ nhánh dev
 * TRƯỚC khi bảy mô phỏng này nhận dữ liệu riêng. `hash` băm toàn bộ trace nên
 * lệch một chữ trong lời dẫn mẫu cũng bị bắt; `steps` và `answers` để khi test đỏ
 * thì thấy ngay lệch ở đâu. Chỉ cập nhật khi cố ý đổi nội dung mô phỏng mẫu.
 */
const SAMPLE_TRACE: Record<string, { steps: number; hash: string; answers: string[] }> = {
  'kmp': {
    steps: 39,
    hash: '29f64e7a',
    answers: ['2', '0', '2', '3'],
  },
  'lcs-edit-distance': {
    steps: 52,
    hash: 'd735d993',
    answers: ['1', '2', 'Lên ô trên (i--)', "Chéo lên, thêm 'A' vào res"],
  },
  'heap': {
    steps: 50,
    hash: '28fe4935',
    answers: ['Đổi chỗ 9 với cha h[1]', 'Dừng: cha ≥ 8', 'lá cuối h[6] = 2', '2', 'Dừng (break)'],
  },
  'prefix-sums': {
    steps: 37,
    hash: 'a6c09b66',
    answers: ['8', '6', '21', '35', '58'],
  },
  'arrays-2d': {
    steps: 23,
    hash: '30a3fbef',
    answers: ['0', '16', '1'],
  },
  'interval-dp': {
    steps: 37,
    hash: '09e4c52b',
    answers: ['12', '11', 'dp[1][2] + dp[3][4]', '34'],
  },
  'monotonic-queue': {
    steps: 56,
    hash: 'aa271536',
    answers: ['Đúng (4 ≥ 2): sắp bật 0 khỏi cuối', 'Dừng bật cuối, giữ chỉ số 1', 'Bật chỉ số 1 khỏi đầu deque', 'Không bật, giữ chỉ số 3 ở đầu'],
  },
};

/** Chạy mô phỏng với chuỗi nhập cho trước (phải hợp lệ). */
function runWith(viz: AlgorithmVisualization, raw: Record<string, string>): TraceStep[] {
  const spec = viz.input as VizInputSpec;
  const r = validateInput(spec, { ...defaultRaw(spec), ...raw });
  expect(r.errors, JSON.stringify(raw)).toEqual({});
  return viz.buildTrace(r.values);
}

describe('mô phỏng có "Dữ liệu của em"', () => {
  const vizs = new Map<string, AlgorithmVisualization>();
  beforeAll(async () => {
    for (const id of listVisualizationIds()) {
      const v = await loadVisualization(id);
      if (v) vizs.set(id, v);
    }
  });

  it(`đúng ${WITH_INPUT.length} mô phỏng bật ô nhập`, () => {
    const ids = [...vizs.values()].filter((v) => v.input).map((v) => v.id).sort();
    expect(ids).toEqual(WITH_INPUT);
  });

  for (const [id, want] of Object.entries(SAMPLE_TRACE)) {
    it(`${id}: không truyền input thì trace mẫu giữ nguyên`, () => {
      const viz = vizs.get(id) as AlgorithmVisualization;
      const steps = viz.buildTrace();
      const answers = steps.flatMap((s) => (s.predict ? [s.predict.choices[s.predict.answer]] : []));
      expect({ steps: steps.length, answers }).toEqual({ steps: want.steps, answers: want.answers });
      expect(fnv1a(JSON.stringify(steps))).toBe(want.hash);
      // Truyền đúng dữ liệu mẫu qua ô nhập cũng phải ra cùng trace. Riêng prefix-sums
      // thì không: bài mẫu chạy nhiều truy vấn, còn ô nhập chỉ nhận một truy vấn.
      if (id === 'prefix-sums') return;
      const spec = viz.input as VizInputSpec;
      expect(viz.buildTrace(defaultValues(spec))).toEqual(steps);
    });
  }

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

  it('kmp: tìm đúng mọi vị trí, kể cả chồng nhau và khi không có', () => {
    const viz = vizs.get('kmp') as AlgorithmVisualization;
    const found = (t: string, p: string) => {
      const steps = runWith(viz, { t, p });
      return {
        res: steps[steps.length - 1].structures[0].items.map((x) => x.label),
        last: steps[steps.length - 1].description,
        cols: steps[0].board?.rows[0].cells.length,
      };
    };
    expect(found('abababca', 'aba')).toMatchObject({ res: ['0', '2'], cols: 8 });
    expect(found('abcabcab', 'cab').res).toEqual(['2', '5']);
    expect(found('aaaa', 'aa').res).toEqual(['0', '1', '2']);
    const none = found('aaaa', 'b');
    expect(none.res).toEqual([]);
    expect(none.last).toMatch(/không xuất hiện/);
    expect(viz.codeFor?.({ t: 'aaaa', p: 'b' })).toContain('kmpSearch("aaaa", "b")');
    const spec = viz.input as VizInputSpec;
    expect(validateInput(spec, { t: 'ab', p: 'abc' }).errors.p).toMatch(
      /Mẫu p \(3 ký tự\) phải không dài hơn văn bản t \(2 ký tự\)/,
    );
    expect(validateInput(spec, { t: 'a b', p: 'a' }).errors.t).toMatch(/dấu cách/);
    // Ký tự cuối không khớp: lời dẫn không được nhắc tới chỉ số nằm ngoài văn bản.
    const miss = runWith(viz, { t: 'ab', p: 'a' });
    expect(miss.some((s) => /Sang i = 2/.test(s.description))).toBe(false);
    expect(miss.some((s) => /Đã hết văn bản/.test(s.description))).toBe(true);
    expect(runWith(viz, { t: 'ab', p: 'a' })[1].description).toMatch(/Mẫu chỉ có một ký tự/);
  });

  it('lcs-edit-distance: độ dài và xâu con chung đúng, kể cả khi không có ký tự chung', () => {
    const viz = vizs.get('lcs-edit-distance') as AlgorithmVisualization;
    const last = (a: string, b: string) => {
      const steps = runWith(viz, { a, b });
      return steps[steps.length - 1];
    };
    expect(last('AGGTAB', 'GXTXAYB').variables).toMatchObject({ res: '"GTAB"', 'dp[n][m]': '4' });
    const none = last('ABC', 'XYZ');
    expect(none.variables).toMatchObject({ res: '""', 'dp[n][m]': '0' });
    expect(none.description).toMatch(/LCS dài 0/);
    expect(viz.codeFor?.({ a: 'ABC', b: 'XYZ' }).split('\n')[0]).toContain('a = "ABC" (hàng), b = "XYZ"');
  });

  it('heap: pop ra theo thứ tự không tăng, pop hết thì heap rỗng', () => {
    const viz = vizs.get('heap') as AlgorithmVisualization;
    const steps = runWith(viz, { xs: '5 1 5 9', pops: '4' });
    const end = steps[steps.length - 1];
    expect(end.structures[0].items.map((x) => x.label)).toEqual(['9', '5', '5', '1']);
    expect(end.description).toMatch(/4 lần pop\(\) in ra 9 5 5 1 theo thứ tự không tăng/);
    expect(end.description).toMatch(/Heap đã rỗng/);
    expect(steps.some((s) => /undefined|NaN/.test(s.description))).toBe(false);
    const code = viz.codeFor?.({ xs: [5, 1, 5, 9], pops: 4 }) ?? '';
    expect(code).toContain('for (int x : {5, 1, 5, 9}) push(x);');
    expect(code).toContain('t < 4;');
    const spec = viz.input as VizInputSpec;
    expect(validateInput(spec, { xs: '1 2', pops: '3' }).errors.pops).toMatch(/Số lần pop phải ≤ 2/);
  });

  it('interval-dp: chi phí gộp nhỏ nhất đúng với dãy nhập', () => {
    const viz = vizs.get('interval-dp') as AlgorithmVisualization;
    const ans = (a: string) => {
      const steps = runWith(viz, { a });
      return steps[steps.length - 1].variables?.ans;
    };
    expect(ans('1 2 3')).toBe('9');
    expect(ans('4 4')).toBe('8');
    expect(ans('6 4 4 6')).toBe('40');
  });

  it('monotonic-queue: min từng cửa sổ đúng với k = 1, k = n và k ở giữa', () => {
    const viz = vizs.get('monotonic-queue') as AlgorithmVisualization;
    const mins = (a: string, k: string) => {
      const steps = runWith(viz, { a, k });
      return steps[steps.length - 1].board?.rows[2].cells.map((c) => c.value).filter(Boolean);
    };
    expect(mins('3 1 2', '1')).toEqual(['3', '1', '2']);
    expect(mins('3 1 2', '3')).toEqual(['1']);
    expect(mins('5 5 4 6 7', '2')).toEqual(['5', '4', '4', '6']);
    const spec = viz.input as VizInputSpec;
    expect(validateInput(spec, { a: '1 2', k: '3' }).errors.k).toMatch(/k phải ≤ n = 2/);
    expect(validateInput(spec, { a: '1 100', k: '1' }).errors.a).toBe(
      'Số thứ 2 (100) nằm ngoài khoảng cho phép từ 0 đến 99. Vì mỗi ô của bảng chỉ vừa hai chữ số.',
    );
  });

  it('arrays-2d: tổng từng hàng và hàng lớn nhất đúng, code in đúng bảng đã nhập', () => {
    const viz = vizs.get('arrays-2d') as AlgorithmVisualization;
    const steps = runWith(viz, { a: '1 2 3 4\n9 9 9 9\n9 9 9 9' });
    const screen = steps[steps.length - 1].structures[0].items.map((x) => x.label);
    // Hai hàng bằng nhau: code dùng > nên giữ hàng gặp trước.
    expect(screen).toEqual(['Hang 0: 10', 'Hang 1: 36', 'Hang 2: 36', 'Hang lon nhat: 1']);
    // Hàng nhập trùng một hàng mẫu vẫn được in đúng chỗ.
    const code = viz.codeFor?.({ a: [5, 9, 2, 6, 5, 3, 5, 8, 0, 0, 0, 0] }) ?? '';
    expect(code).toContain('int a[3][4] = {{5, 9, 2, 6},');
    expect(code).toContain('{5, 3, 5, 8},');
    expect(code).toContain('{0, 0, 0, 0}};');
    const spec = viz.input as VizInputSpec;
    expect(validateInput(spec, { a: '1 2 3 4\n5 6 7\n1 1 1 1' }).errors.a).toBe(
      'Hàng thứ 2 có 3 số, nhưng mỗi hàng cần đúng 4 số.',
    );
    expect(validateInput(spec, { a: '1 2 3 4\n5 6 7 8' }).errors.a).toMatch(
      /Cần đúng 3 hàng vì code khai báo int a\[3\]\[4\]/,
    );
  });

  it('prefix-sums: lưới và truy vấn 2D của em, kể cả truy vấn chạm cột 1', () => {
    const viz = vizs.get('prefix-sums') as AlgorithmVisualization;
    const grid = Array.from({ length: 6 }, (_, i) =>
      Array.from({ length: 6 }, (_, j) => (i + j) % 10).join(' '),
    ).join('\n');
    const steps = runWith(viz, { g: grid, q: '2 1 3 2' });
    // Hàng 2..3, cột 1..2 của lưới (i + j) % 10 (đếm từ 0): 1 + 2 + 2 + 3 = 8.
    expect(steps.some((s) => /Kết quả truy vấn hai chiều 1 là 8\./.test(s.description))).toBe(true);
    expect(steps.some((s) => /đến 0|undefined|NaN/.test(s.description))).toBe(false);
    const spec = viz.input as VizInputSpec;
    const bad = validateInput(spec, { ...defaultRaw(spec), q: '3 1 2 2' }).errors;
    expect(bad.q).toMatch(/x1 phải ≤ x2/);
    expect(validateInput(spec, { ...defaultRaw(spec), q: '1 1 2' }).errors.q).toMatch(/Cần đúng 4 số/);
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
          if (PREDICT_CHECKED.has(id)) {
            expect(predictAnswerIssues(steps), JSON.stringify(raw)).toEqual([]);
          }
          if (viz.codeFor) {
            // Dữ liệu nằm trong code: khung code phải giữ nguyên số dòng.
            const shown = viz.codeFor(r.values);
            expect(shown.split('\n').length, JSON.stringify(raw)).toBe(viz.code.split('\n').length);
          }
        }
      });
    });
  }
});
