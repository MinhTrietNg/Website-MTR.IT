/**
 * Kiểm tra "Dữ liệu của em": phân tích chuỗi, lời báo lỗi, và mọi mô phỏng có
 * `input` chạy được với dữ liệu ngẫu nhiên hợp lệ mà không vượt giới hạn.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { LAYOUT, layoutQuality } from '@/visualizer/algorithms-shared/layout';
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
  type VizTuplePart,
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
  'backtracking',
  'bellman-ford',
  'bfs',
  'binary-search',
  'bridges-articulation',
  'conditionals',
  'convex-hull',
  'convex-hull-trick',
  'dfs',
  'dijkstra',
  'dsu',
  'fenwick-tree',
  'functions',
  'heap',
  'heavy-light-decomposition',
  'interval-dp',
  'kmp',
  'knapsack',
  'lca',
  'lcs-edit-distance',
  'lis',
  'loop-patterns',
  'loops',
  'merge-sort-tree',
  'monotonic-queue',
  'monotonic-stack',
  'mst-kruskal',
  'operators-expressions',
  'prefix-sums',
  'recursion',
  'scc',
  'segment-tree',
  'segment-tree-lazy',
  'sieve',
  'sorting-algorithms',
  'strings-basic',
  'suffix-array',
  'topological-sort',
  'trie',
  'two-pointers',
  'variables-io',
];
const SAMPLES = 30;
/**
 * Các mô phỏng được kiểm thêm: đáp án số của câu "đoán bước kế" phải hiện ra ở
 * bước mang câu hỏi, với cả dữ liệu ngẫu nhiên.
 */
const PREDICT_CHECKED = new Set([
  'arrays-2d',
  'bellman-ford',
  'bfs',
  'bridges-articulation',
  'dfs',
  'dijkstra',
  'dsu',
  'mst-kruskal',
  'scc',
  'topological-sort',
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

  it('chặn số có chữ số 0 ở đầu, kèm lời giải thích và cách viết đúng', () => {
    expect(parseIntToken('047')).toBeNull();
    expect(parseIntToken('-00')).toBeNull();
    expect(parseIntToken('0')).toBe(0);
    expect(errorOf(intField, '07')).toBe(
      '"07" có chữ số 0 ở đầu. Số nguyên không viết số 0 ở đầu, vì trong code C++ số ' +
        'bắt đầu bằng 0 được đọc theo hệ tám; em viết 7. Ô cần một số nguyên từ 1 đến 9.',
    );
    expect(errorOf(listField, '1 -05 3')).toMatch(
      /^"-05" \(số thứ 2\) có chữ số 0 ở đầu\..*em viết -5\.$/,
    );
    expect(errorOf(edgeField, '1 2 7\n2 3 047')).toMatch(
      /^"047" \(ở cạnh thứ 2\) có chữ số 0 ở đầu\..*em viết 47\.$/,
    );
  });

  it('chặn số thực ở ô số nguyên, nêu lý do và gợi ý số nguyên gần nhất', () => {
    expect(errorOf(intField, '8.5')).toBe(
      '"8.5" là số thực (có phần thập phân), nhưng ô này chỉ nhận số nguyên vì mô phỏng ' +
        'chỉ làm việc với kiểu int; em nhập một số nguyên, ví dụ 8 hoặc 9. ' +
        'Ô cần một số nguyên từ 1 đến 9.',
    );
    expect(errorOf(intField, '3,0')).toMatch(/^"3,0" là số thực .*ví dụ 3\. /);
    expect(errorOf(listField, '1 2.5')).toMatch(
      /^"2\.5" \(số thứ 2\) là số thực .*ví dụ 2 hoặc 3\.$/,
    );
    expect(errorOf(edgeField, '1 2 7.5')).toMatch(/^"7\.5" \(số thứ 3\) là số thực/);
    // Dấu ngăn nghìn: nêu số viết liền, không gợi ý số đã bị cắt phần sau dấu.
    const wide = { ...intField, max: 100000 } as VizInputField;
    expect(errorOf(wide, '1.000')).toBe(
      '"1.000" có dấu ngăn giữa các chữ số. Nếu em muốn nhập 1000 thì viết liền, ' +
        'không dùng dấu ngăn nghìn; ô này chỉ nhận số nguyên nên cũng không nhận phần ' +
        'thập phân. Ô cần một số nguyên từ 1 đến 100000.',
    );
    expect(errorOf(wide, '10.000')).toMatch(/^"10\.000" có dấu ngăn .*nhập 10000 thì viết liền/);
    expect(errorOf(wide, '10.000')).not.toMatch(/ví dụ 10\b/);
    expect(errorOf(listField, '1 2.000')).toMatch(
      /^"2\.000" \(số thứ 2\) có dấu ngăn .*nhập 2000 thì viết liền/,
    );
    // Không phải nhóm ba chữ số thì vẫn là số thực.
    expect(errorOf(wide, '1.50')).toMatch(/là số thực .*ví dụ 1 hoặc 2/);
    // Chuỗi không giống số vẫn nhận lời báo sai dạng như cũ.
    expect(errorOf(intField, '1e3')).toMatch(/không phải một số nguyên/);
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

  it('vị trí có validMin: lời báo ghi khoảng hợp lệ thật, không ghi khoảng đọc được', () => {
    const parts: VizTuplePart[] = [
      { name: 'u' },
      { name: 'v' },
      { name: 'w', min: -99, max: 99, validMin: 0, rangeWhy: 'vì nhãn cạnh vừa hai chữ số' },
    ];
    const soft = { ...edgeField, parts } as VizInputField;
    expect(errorOf(soft, '1 2 100')).toBe(
      'Cạnh đầu tiên: w = 100 nằm ngoài khoảng cho phép từ 0 đến 99. Vì nhãn cạnh vừa hai chữ số.',
    );
    // Số âm trong khoảng đọc được vẫn qua ô để check báo lý do riêng.
    expect(parseField(soft, '1 2 -5')).toEqual({ ok: true, value: [1, 2, -5] });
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

/** Cách sinh dữ liệu ngẫu nhiên cho một mô phỏng đồ thị (ô `n`, `edges`, `s`). */
interface GraphGen {
  directed: boolean;
  /** Khoảng trọng số; bỏ trống thì cạnh không có trọng số. */
  weight?: [number, number];
  /** Đồ thị phải liên thông. */
  connected?: boolean;
  /** Có ô đỉnh xuất phát `s`. */
  source?: boolean;
}
const GRAPH_GEN: Record<string, GraphGen> = {
  'bfs': { directed: false, source: true },
  'dfs': { directed: false, source: true },
  'dijkstra': { directed: false, weight: [0, 99], source: true },
  'bellman-ford': { directed: true, weight: [-20, 50], source: true },
  'topological-sort': { directed: true },
  'scc': { directed: true },
  'bridges-articulation': { directed: false, connected: true },
  'mst-kruskal': { directed: false, weight: [1, 99], connected: true },
};

/** Một đồ thị đơn ngẫu nhiên hợp lệ (không khuyên, không cạnh trùng), ở dạng chuỗi nhập. */
function randomGraphRaw(gen: GraphGen, rand: () => number): Record<string, string> {
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const r = rand();
  // Đồ thị có trọng số nhận tối đa 7 đỉnh, còn lại 8.
  const most = gen.weight ? 7 : 8;
  const n = r < 0.15 ? 2 : r < 0.45 ? most : int(2, most);
  const pairs: [number, number][] = [];
  for (let u = 1; u <= n; u++) {
    for (let v = u + 1; v <= n; v++) {
      pairs.push(rand() < 0.5 ? [u, v] : [v, u]);
      // Đồ thị có hướng: thêm cung ngược chiều làm một ứng viên riêng.
      if (gen.directed) pairs.push(pairs[pairs.length - 1][0] === u ? [v, u] : [u, v]);
    }
  }
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  const chosen: [number, number][] = [];
  if (gen.connected) {
    // Cây khung ngẫu nhiên trước, rồi mới thêm cạnh thừa.
    for (let v = 2; v <= n; v++) chosen.push(rand() < 0.5 ? [int(1, v - 1), v] : [v, int(1, v - 1)]);
  }
  const key = ([u, v]: [number, number]) => (gen.directed || u < v ? `${u},${v}` : `${v},${u}`);
  const taken = new Set(chosen.map(key));
  const q = rand();
  const want = q < 0.2 ? Math.max(1, chosen.length) : q < 0.5 ? 12 : int(1, 12);
  for (const p of pairs) {
    if (chosen.length >= Math.min(12, Math.max(want, chosen.length))) break;
    if (taken.has(key(p))) continue;
    taken.add(key(p));
    chosen.push(p);
  }
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  const narrow = rand() < 0.3;
  const rows = chosen.map(([u, v]) => {
    if (!gen.weight) return `${u} ${v}`;
    const [lo, hi] = gen.weight;
    return `${u} ${v} ${narrow ? int(Math.max(lo, -3), Math.min(hi, 3)) || 1 : int(lo, hi)}`;
  });
  const raw: Record<string, string> = { n: String(n), edges: rows.join(rand() < 0.5 ? '\n' : '; ') };
  if (gen.source) raw.s = String(int(1, n));
  return raw;
}

/** Kịch bản DSU ngẫu nhiên hợp lệ: n phần tử, vài phép gộp, một lời gọi find. */
function randomDsuRaw(rand: () => number): Record<string, string> {
  const int = (lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));
  const n = rand() < 0.4 ? 8 : int(2, 8);
  const count = rand() < 0.5 ? 8 : int(1, 8);
  // Nửa số lượt gộp theo kiểu xây chuỗi dài để có nhiều lần nén đường.
  const chain = rand() < 0.5;
  const ops = Array.from({ length: count }, (_, k) =>
    chain ? `${(k % n) + 1} ${((k + 1) % n) + 1}` : `${int(1, n)} ${int(1, n)}`,
  );
  return { n: String(n), ops: ops.join('\n'), x: String(int(1, n)) };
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
    hash: '98d0c49f',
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
  'bfs': {
    steps: 34,
    hash: '81f5e4e9',
    answers: ['2', '2', '[4, 5]', '5'],
  },
  'dfs': {
    steps: 68,
    hash: 'f60d58ae',
    answers: ['Bỏ qua 1 (`continue`)', 'Gọi `dfs(4)`', 'Không: 2 đã thăm nên cạnh bị bỏ qua, không là cạnh cây', 'dfs(1), dfs(2), dfs(4), dfs(6)'],
  },
  'dijkstra': {
    steps: 48,
    hash: '728bcd8e',
    answers: ['3', '13', '(8, 4)', '13'],
  },
  'bellman-ford': {
    steps: 44,
    hash: '9f3669b9',
    answers: ['Bỏ qua: `dist[5]` còn ∞', 'Giữ nguyên `dist[6]` = 8', '2', 'Dừng vòng lặp ngay (`break`)'],
  },
  'topological-sort': {
    steps: 43,
    hash: 'dbc685b7',
    answers: ['indeg của 3, 4 giảm 1', 'Đẩy 3 vào `queue`', '6 chưa vào `queue`, còn phải chờ', '4'],
  },
  'scc': {
    steps: 46,
    hash: 'bcba18a5',
    answers: ['1', '5', 'Lấy 1 đỉnh: 8 (dừng khi gặp gốc 8)', '7 không là gốc: để lại trong stack', '7'],
  },
  'bridges-articulation': {
    steps: 31,
    hash: 'a1a11ce5',
    answers: ['4', 'Không phải cầu; 7 không phải khớp', 'Cầu; 3 là khớp', 'Không: gốc chỉ có 1 con trong cây DFS'],
  },
  'mst-kruskal': {
    steps: 32,
    hash: 'eec2c2f5',
    answers: ['total = 8 + 4 = 12', 'Loại cạnh (2, 4)', 'Nhận cạnh (6, 7)'],
  },
  'dsu': {
    steps: 80,
    hash: 'c2ce4b70',
    answers: ['Gốc 1 làm cha của 3', '1', 'Không: nén đường chỉ đổi `par`, không đụng `sz`', 'Trả về false, không gộp gì'],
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
      // thì không: bài mẫu chạy nhiều truy vấn, còn ô nhập chỉ nhận một truy vấn. dsu
      // cũng không: kịch bản mẫu gọi find xen giữa, còn ô nhập gọi find sau cùng.
      if (id === 'prefix-sums' || id === 'dsu') return;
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

  /** Chạy mô phỏng đồ thị với nhiều đồ thị ngẫu nhiên hợp lệ; gọi `check` cho từng lượt. */
  function eachRandomGraph(
    id: string,
    check: (g: { n: number; edges: number[][]; s: number }, steps: TraceStep[], note: string) => void,
  ) {
    const viz = vizs.get(id) as AlgorithmVisualization;
    const spec = viz.input as VizInputSpec;
    const rand = rng(0xc0ffee + id.length * 104729);
    const size = GRAPH_GEN[id].weight ? 3 : 2;
    for (let k = 0; k < 60; k++) {
      const raw = randomGraphRaw(GRAPH_GEN[id], rand);
      const r = validateInput(spec, raw);
      expect(r.errors, JSON.stringify(raw)).toEqual({});
      const v = r.values as Record<string, number | number[]>;
      const g = { n: v.n as number, edges: toTuples(v.edges, size), s: (v.s as number | undefined) ?? 1 };
      check(g, viz.buildTrace(r.values), JSON.stringify(raw));
    }
  }
  const last = (steps: TraceStep[]) => steps[steps.length - 1];
  /** Giá trị của cấu trúc phụ có tiêu đề bắt đầu bằng `title` ở bước cuối. */
  const finalArray = (steps: TraceStep[], title: string) =>
    (last(steps).structures.find((s) => s.title.startsWith(title))?.items ?? []).map((x) => x.value ?? x.label);
  const INF = Number.POSITIVE_INFINITY;
  /** Khoảng cách ngắn nhất từ s bằng cách nới mọi cạnh n lần (đúng khi không có chu trình âm). */
  const relaxAll = (n: number, arcs: number[][], s: number) => {
    const d = Array<number>(n + 1).fill(INF);
    d[s] = 0;
    let changedLast = false;
    for (let it = 0; it < n; it++) {
      changedLast = false;
      for (const [u, v, w] of arcs) {
        if (d[u] !== INF && d[u] + w < d[v]) {
          d[v] = d[u] + w;
          changedLast = true;
        }
      }
    }
    return { d, negative: changedLast };
  };
  /** Bao đóng bắc cầu: reach[u][v] khi có đường đi u tới v theo các cung. */
  const closure = (n: number, arcs: number[][]) => {
    const reach = Array.from({ length: n + 1 }, (_, u) => Array.from({ length: n + 1 }, (_, v) => u === v));
    for (const [u, v] of arcs) reach[u][v] = true;
    for (let k = 1; k <= n; k++) {
      for (let u = 1; u <= n; u++) {
        for (let v = 1; v <= n; v++) if (reach[u][k] && reach[k][v]) reach[u][v] = true;
      }
    }
    return reach;
  };
  const bothWays = (edges: number[][]) => edges.flatMap(([u, v, w]) => [[u, v, w ?? 1], [v, u, w ?? 1]]);
  /** Số thành phần liên thông của đồ thị vô hướng trên tập đỉnh `alive`. */
  const components = (n: number, edges: number[][], alive: (v: number) => boolean) => {
    const reach = closure(n, bothWays(edges).filter(([u, v]) => alive(u) && alive(v)));
    let count = 0;
    for (let v = 1; v <= n; v++) {
      if (!alive(v)) continue;
      let first = true;
      for (let u = 1; u < v; u++) if (alive(u) && reach[u][v]) first = false;
      if (first) count++;
    }
    return count;
  };

  it('bfs: dist đúng bằng số cạnh ít nhất từ s, đỉnh không tới được giữ -1', () => {
    eachRandomGraph('bfs', (g, steps, note) => {
      const { d } = relaxAll(g.n, bothWays(g.edges), g.s);
      const want = d.slice(1).map((x) => (x === INF ? '-1' : String(x)));
      expect(finalArray(steps, 'dist[]'), note).toEqual(want);
      expect(steps[0].description, note).toContain(`Bắt đầu BFS từ đỉnh ${g.s}`);
    });
  });

  it('dfs: thăm đúng các đỉnh nối tới s, mỗi đỉnh một lần, code gọi dfs(s)', () => {
    eachRandomGraph('dfs', (g, steps, note) => {
      const { d } = relaxAll(g.n, bothWays(g.edges), g.s);
      const order = (last(steps).structures.find((s) => s.title === 'order')?.items ?? []).map((x) => Number(x.label));
      expect(order[0], note).toBe(g.s);
      expect([...order].sort((a, b) => a - b), note).toEqual(
        Array.from({ length: g.n }, (_, i) => i + 1).filter((v) => d[v] !== INF),
      );
    });
    const viz = vizs.get('dfs') as AlgorithmVisualization;
    expect(viz.codeFor?.({ n: 3, edges: [1, 2], s: 3 })).toContain('    dfs(3);');
    expect(runWith(viz, { n: '3', edges: '1 2', s: '3' })[0].description).toBe('Hàm main gọi dfs(3).');
  });

  it('dijkstra: dist đúng với mọi đồ thị trọng số dương, kể cả đỉnh không tới được', () => {
    eachRandomGraph('dijkstra', (g, steps, note) => {
      const { d } = relaxAll(g.n, bothWays(g.edges), g.s);
      expect(finalArray(steps, 'dist[]'), note).toEqual(d.slice(1).map((x) => (x === INF ? '∞' : String(x))));
    });
  });

  it('bellman-ford: dist đúng khi không có chu trình âm, có thì báo trả về false', () => {
    let negatives = 0;
    eachRandomGraph('bellman-ford', (g, steps, note) => {
      const { d, negative } = relaxAll(g.n, g.edges, g.s);
      if (negative) {
        negatives++;
        expect(last(steps).description, note).toMatch(/Hàm trả về false: có chu trình âm/);
        return;
      }
      expect(finalArray(steps, 'dist[]'), note).toEqual(d.slice(1).map((x) => (x === INF ? '∞' : String(x))));
      expect(last(steps).description, note).toContain(`gốc ${g.s}`);
    });
    expect(negatives).toBeGreaterThan(0);
    const viz = vizs.get('bellman-ford') as AlgorithmVisualization;
    // Đúng n - 1 vòng mà vẫn đổi: không được nói "còn phải chạy vòng tiếp theo".
    const cyc = runWith(viz, { n: '3', edges: '1 2 3\n2 3 -5\n3 2 1', s: '1' });
    expect(cyc.some((s) => /Kết thúc vòng 2: .*còn phải chạy vòng tiếp theo/.test(s.description))).toBe(false);
    expect(cyc.some((s) => /đã chạy đủ n - 1 = 2 vòng/.test(s.description))).toBe(true);
    expect(runWith(viz, { n: '2', edges: '1 2 4', s: '1' })[0].description).toContain('không có cạnh trọng số âm');
  });

  it('topological-sort: DAG cho thứ tự topo hợp lệ, có chu trình thì báo chu trình', () => {
    let cyclic = 0;
    eachRandomGraph('topological-sort', (g, steps, note) => {
      const reach = closure(g.n, g.edges);
      const hasCycle = g.edges.some(([u, v]) => reach[v][u]);
      const order = (last(steps).structures.find((s) => s.title === 'order')?.items ?? []).map((x) => Number(x.label));
      const at = new Map(order.map((v, i) => [v, i]));
      if (hasCycle) {
        cyclic++;
        expect(order.length, note).toBeLessThan(g.n);
        expect(last(steps).description, note).toMatch(/Đồ thị có chu trình nên không có thứ tự topo/);
        return;
      }
      expect(order.length, note).toBe(g.n);
      for (const [u, v] of g.edges) expect(at.get(u)!, note).toBeLessThan(at.get(v)!);
      expect(last(steps).description, note).toMatch(/không có chu trình/);
    });
    expect(cyclic).toBeGreaterThan(0);
  });

  it('scc: hai đỉnh cùng SCC đúng khi đi được tới nhau theo cả hai chiều', () => {
    eachRandomGraph('scc', (g, steps, note) => {
      const reach = closure(g.n, g.edges);
      const badge = last(steps).badges ?? {};
      for (let u = 1; u <= g.n; u++) {
        expect(badge[String(u)], note).toMatch(/^SCC \d+$/);
        for (let v = 1; v <= g.n; v++) {
          expect(badge[String(u)] === badge[String(v)], `${note}: ${u}, ${v}`).toBe(reach[u][v] && reach[v][u]);
        }
      }
    });
  });

  it('bridges-articulation: khớp và cầu khớp với cách thử xóa từng đỉnh, từng cạnh', () => {
    eachRandomGraph('bridges-articulation', (g, steps, note) => {
      const end = last(steps);
      const cuts: number[] = [];
      for (let v = 1; v <= g.n; v++) {
        if (components(g.n, g.edges, (x) => x !== v) > 1) cuts.push(v);
      }
      const shownCuts = Object.entries(end.nodes).filter(([, st]) => st === 'highlight').map(([id]) => Number(id));
      expect(shownCuts.sort((a, b) => a - b), note).toEqual(cuts);
      const bridges = g.edges
        .filter((e) => components(g.n, g.edges.filter((x) => x !== e), () => true) > 1)
        .map(([u, v]) => (u < v ? `${u}-${v}` : `${v}-${u}`));
      const shownBridges = Object.entries(end.edges).filter(([, st]) => st === 'highlight').map(([id]) => id);
      expect(shownBridges.sort(), note).toEqual(bridges.sort());
      expect(end.description, note).not.toMatch(/là ;|là \./);
    });
    const viz = vizs.get('bridges-articulation') as AlgorithmVisualization;
    expect(last(runWith(viz, { n: '3', edges: '1 2\n2 3\n3 1' })).description).toMatch(/không có khớp; không có cầu/);
  });

  it('mst-kruskal: tổng trọng số cây khung nhỏ nhất đúng, chọn đúng n - 1 cạnh', () => {
    eachRandomGraph('mst-kruskal', (g, steps, note) => {
      // Prim làm đối chứng.
      const inTree = new Set([1]);
      let total = 0;
      while (inTree.size < g.n) {
        let best: number[] | undefined;
        for (const e of g.edges) {
          if (inTree.has(e[0]) === inTree.has(e[1])) continue;
          if (!best || e[2] < best[2]) best = e;
        }
        if (!best) throw new Error(`đồ thị không liên thông: ${note}`);
        total += best[2];
        inTree.add(best[0]);
        inTree.add(best[1]);
      }
      const end = last(steps);
      expect(end.variables, note).toMatchObject({ total: String(total), cnt: String(g.n - 1) });
      expect(Object.values(end.edges).filter((st) => st === 'tree').length, note).toBe(g.n - 1);
    });
  });

  it('dsu: par cuối chia đúng các tập, code main in đúng thao tác của em', () => {
    const viz = vizs.get('dsu') as AlgorithmVisualization;
    const spec = viz.input as VizInputSpec;
    const rand = rng(0xd5);
    for (let k = 0; k < 60; k++) {
      const raw = randomDsuRaw(rand);
      const r = validateInput(spec, raw);
      expect(r.errors, JSON.stringify(raw)).toEqual({});
      const v = r.values as Record<string, number | number[]>;
      const n = v.n as number;
      const unites = toTuples(v.ops, 2);
      const steps = viz.buildTrace(r.values);
      const par = finalArray(steps, 'par[]').map(Number);
      const root = (x: number): number => (par[x - 1] === x ? x : root(par[x - 1]));
      const reach = closure(n, bothWays(unites));
      for (let a = 1; a <= n; a++) {
        for (let b = 1; b <= n; b++) {
          expect(root(a) === root(b), `${JSON.stringify(raw)}: ${a}, ${b}`).toBe(reach[a][b]);
        }
      }
      const code = (viz.codeFor?.(r.values as never) ?? '').split('\n');
      const main = code.slice(code.indexOf('int main() {') + 1, -1).join(' ');
      expect(main.replace(/\s+/g, ' ').trim(), JSON.stringify(raw)).toBe(
        [`init(${n});`, ...unites.map(([a, b]) => `unite(${a}, ${b});`), `find(${v.x});`].join(' '),
      );
      // Mỗi bước tô một dòng có thật; thao tác nào thì tô đúng dòng chứa nó.
      for (const s of steps) {
        const op = s.variables?.['thao tác'];
        const line = code[(Array.isArray(s.line) ? s.line[0] : s.line) - 1];
        if (op && /^Gọi /.test(s.description)) expect(line, JSON.stringify(raw)).toContain(`${op};`);
      }
    }
    expect(validateInput(spec, { n: '3', ops: '1 4', x: '2' }).errors.ops).toMatch(
      /Phép gộp đầu tiên \(1 4\): phần tử 4 không tồn tại, vì init\(3\)/,
    );
    expect(validateInput(spec, { n: '3', ops: '1 2', x: '5' }).errors.x).toMatch(/find\(5\) không gọi được/);
    expect(validateInput(spec, { n: '8', ops: Array(9).fill('1 2').join('\n'), x: '1' }).errors.ops).toMatch(
      /Cần từ 1 đến 8 phép gộp vì hàm main của code mẫu có 4 dòng unite/,
    );
  });

  it('ô nhập đồ thị: chặn đỉnh ngoài 1..n, khuyên, cạnh trùng, trọng số âm, mất liên thông', () => {
    const spec = (id: string) => vizs.get(id)?.input as VizInputSpec;
    const errs = (id: string, raw: Record<string, string>) => validateInput(spec(id), raw).errors;
    expect(errs('bfs', { n: '4', edges: '1 2\n2 5', s: '1' }).edges).toBe(
      'Cạnh thứ 2 (2 5): đỉnh 5 không có trong đồ thị, vì đồ thị chỉ có n = 4 đỉnh (đánh số từ 1 đến 4). ' +
        'Tăng n hoặc sửa cạnh này.',
    );
    expect(errs('bfs', { n: '4', edges: '1 9', s: '1' }).edges).toMatch(/v = 9 nằm ngoài khoảng cho phép từ 1 đến 8/);
    expect(errs('bfs', { n: '4', edges: '1 0', s: '1' }).edges).toMatch(/v = 0 nằm ngoài khoảng cho phép từ 1 đến 8/);
    expect(errs('bfs', { n: '4', edges: '1 2', s: '6' }).s).toMatch(/s = 6 không có trong đồ thị: đồ thị chỉ có n = 4 đỉnh/);
    // Lý do của ô n phải đúng cho cả hai cận: n quá lớn và n quá nhỏ.
    const nWhy =
      ' nằm ngoài khoảng cho phép từ 2 đến 8. Vì cần ít nhất 2 đỉnh mới có cạnh để duyệt, và hình vẽ chỉ rõ ' +
      'trên điện thoại khi đồ thị có nhiều nhất 8 đỉnh.';
    expect(errs('bfs', { n: '9', edges: '1 2', s: '1' }).n).toBe(`9${nWhy}`);
    expect(errs('bfs', { n: '1', edges: '1 2', s: '1' }).n).toBe(`1${nWhy}`);
    // Đồ thị có trọng số nhận tối đa 7 đỉnh, lý do là nhãn trọng số.
    for (const id of ['dijkstra', 'bellman-ford', 'mst-kruskal']) {
      const raw = { n: '8', edges: '1 2 3', s: '1' };
      expect(errs(id, raw).n, id).toBe(
        '8 nằm ngoài khoảng cho phép từ 2 đến 7. Vì cần ít nhất 2 đỉnh mới có cạnh để duyệt, và nhãn trọng số ' +
          'chỉ đọc rõ trên điện thoại khi đồ thị có nhiều nhất 7 đỉnh.',
      );
      expect(errs(id, { ...raw, n: '7', edges: '1 2 3\n2 3 1\n3 4 1\n4 5 1\n5 6 1\n6 7 1' }).n, id).toBeUndefined();
    }
    // DSU: lý do nói về phần tử, không nói về cạnh.
    expect(errs('dsu', { n: '1', ops: '1 1', x: '1' }).n).toBe(
      '1 nằm ngoài khoảng cho phép từ 2 đến 8. Vì cần ít nhất 2 phần tử mới gộp được, và hình vẽ chỉ rõ trên ' +
        'điện thoại khi có nhiều nhất 8 phần tử.',
    );
    expect(errs('dfs', { n: '4', edges: '1 2\n3 3', s: '1' }).edges).toMatch(/Cạnh thứ 2 nối đỉnh 3 với chính nó \(khuyên\)/);
    expect(errs('dfs', { n: '4', edges: '1 2\n3 4\n2 1', s: '1' }).edges).toMatch(
      /Cạnh thứ 3 \(2 1\) trùng với cạnh đầu tiên \(1 2\): đồ thị vô hướng nên 1 2 và 2 1 là cùng một cạnh/,
    );
    expect(errs('dfs', { n: '4', edges: Array.from({ length: 13 }, () => '1 2').join('\n'), s: '1' }).edges).toMatch(
      /Cần từ 1 đến 12 cạnh để hình vẽ không rối/,
    );
    // Dijkstra: mỗi loại lỗi trọng số một lời giải thích đúng với lỗi đó.
    // Cạnh âm: lý do của thuật toán, hướng sang Bellman-Ford.
    expect(errs('dijkstra', { n: '3', edges: '1 2 4\n2 3 -1', s: '1' }).edges).toBe(
      'Cạnh thứ 2 (2 3 -1): trọng số w = -1 là số âm. Dijkstra chốt dist của một đỉnh ngay khi lấy nó khỏi ' +
        'hàng đợi; có cạnh âm thì một đường đi qua đỉnh chốt sau vẫn có thể ngắn hơn và kết quả sai. ' +
        'Đồ thị có cạnh âm thì dùng Bellman-Ford.',
    );
    // Trọng số quá lớn: lý do là nhãn trên hình, không nhắc tới cạnh âm.
    const big = errs('dijkstra', { n: '3', edges: '1 2 100\n2 3 1', s: '1' }).edges;
    expect(big).toBe(
      'Cạnh đầu tiên: w = 100 nằm ngoài khoảng cho phép từ 0 đến 99. Vì nhãn trọng số trên hình chỉ vừa hai chữ số.',
    );
    expect(big).not.toMatch(/âm|Bellman|-99/);
    const tooLow = errs('dijkstra', { n: '3', edges: '1 2 -100', s: '1' }).edges;
    expect(tooLow).not.toMatch(/Bellman|-99/);
    expect(tooLow).toMatch(/w = -100 nằm ngoài khoảng cho phép từ 0 đến 99\./);
    // Khoảng ghi trong lời báo khớp với lời gợi ý của ô.
    const hint = spec('dijkstra').fields.find((f) => f.id === 'edges')?.hint;
    expect(hint).toMatch(/trọng số w từ 0 đến 99/);
    // Trọng số 0: Dijkstra vẫn đúng nên được nhận.
    expect(errs('dijkstra', { n: '3', edges: '1 2 0\n2 3 5', s: '1' })).toEqual({});
    // Lời gợi ý của ô ghi khoảng thật sự được nhận (0 đến 99), không ghi khoảng đọc số.
    expect(spec('dijkstra').fields.find((f) => f.id === 'edges')?.hint).toMatch(/trọng số w từ 0 đến 99/);
    // Bellman-Ford và Kruskal: một lý do đúng cho cả hai cận.
    for (const w of ['-21', '51']) {
      expect(errs('bellman-ford', { n: '2', edges: `1 2 ${w}`, s: '1' }).edges).toBe(
        `Cung đầu tiên: w = ${w} nằm ngoài khoảng cho phép từ -20 đến 50. Để nhãn trọng số và dist còn vừa trên hình.`,
      );
    }
    for (const w of ['0', '-3', '100']) {
      expect(errs('mst-kruskal', { n: '2', edges: `1 2 ${w}` }).edges).toBe(
        `Cạnh đầu tiên: w = ${w} nằm ngoài khoảng cho phép từ 1 đến 99. Vì mô phỏng này chỉ nhận trọng số nguyên ` +
          'dương gọn trong hai chữ số để nhãn vừa trên hình (bản thân Kruskal vẫn đúng với trọng số bất kỳ).',
      );
    }
    expect(errs('dijkstra', { n: '3', edges: '1 2', s: '1' }).edges).toMatch(/cần đúng 3 số \(u v w\)/);
    // Đồ thị có hướng: hai cung ngược chiều là hợp lệ, hai cung cùng chiều thì không.
    expect(errs('scc', { n: '3', edges: '1 2\n2 1' })).toEqual({});
    expect(errs('scc', { n: '3', edges: '1 2\n1 2' }).edges).toBe(
      'Cung thứ 2 (1 2) trùng với cung đầu tiên (1 2): cùng là cung 1 → 2. Mỗi cung chỉ nhập một lần vì hình vẽ ' +
        'không tách được hai cung cùng chiều chồng lên nhau (cung ngược chiều thì nhập được).',
    );
    // Vô hướng thì luật vẫn là "mỗi cặp đỉnh một cạnh".
    expect(errs('bfs', { n: '3', edges: '1 2\n2 1', s: '1' }).edges).toMatch(
      /Mỗi cặp đỉnh chỉ nhập một cạnh vì hình vẽ không tách được hai cạnh chồng lên nhau\.$/,
    );
    expect(errs('bellman-ford', { n: '3', edges: '1 2 -5\n2 1 -5', s: '1' })).toEqual({});
    expect(errs('topological-sort', { n: '3', edges: '1 2\n2 2' }).edges).toMatch(/Khuyên cũng là một chu trình/);
    expect(errs('topological-sort', { n: '3', edges: '1 2\n2 1' })).toEqual({});
    // Khớp cầu và Kruskal cần đồ thị liên thông.
    expect(errs('bridges-articulation', { n: '4', edges: '1 2\n3 4' }).edges).toMatch(
      /Đồ thị chưa liên thông: từ đỉnh 1 không đi tới được đỉnh 3, 4\. Code mẫu chỉ gọi dfs\(1, 0\)/,
    );
    expect(errs('mst-kruskal', { n: '3', edges: '1 2 5' }).edges).toMatch(/không đi tới được đỉnh 3\. Đồ thị không liên thông thì không có cây khung/);
    expect(errs('mst-kruskal', { n: '2', edges: '1 2 0' }).edges).toMatch(/w = 0 nằm ngoài khoảng cho phép từ 1 đến 99/);
  });

  it('đồ thị mẫu nhập lại qua ô nhập thì cảnh giữ nguyên hình vẽ tay', () => {
    for (const id of Object.keys(GRAPH_GEN)) {
      const viz = vizs.get(id) as AlgorithmVisualization;
      const spec = viz.input as VizInputSpec;
      expect(viz.graphFor?.(defaultValues(spec)), id).toEqual(viz.graph);
      // Đổi một cạnh là thành đồ thị khác: cảnh phải được xếp lại.
      const first = spec.fields.find((x) => x.id === 'edges');
      if (first?.kind !== 'int-tuples') throw new Error(id);
      const fewer: Record<string, number | number[] | string> = { ...defaultValues(spec), edges: first.default.slice(1).flat() };
      if (validateInput(spec, Object.fromEntries(spec.fields.map((x) => [x.id, formatInputValue(fewer[x.id], x)]))).values) {
        expect(viz.graphFor?.(fewer).nodes, id).not.toEqual(viz.graph.nodes);
      }
    }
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
          const gen = GRAPH_GEN[id];
          const raw = gen ? randomGraphRaw(gen, rand) : id === 'dsu' ? randomDsuRaw(rand) : randomRaw(spec, rand);
          const r = validateInput(spec, raw);
          // Bộ sinh riêng của mô phỏng đồ thị phải luôn ra dữ liệu hợp lệ.
          if (gen || id === 'dsu') expect(r.errors, JSON.stringify(raw)).toEqual({});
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
          if (viz.graphFor) {
            // Cảnh đồ thị dựng từ dữ liệu: đủ đỉnh và cạnh mà trace nhắc tới, hình vẽ sạch.
            const g = viz.graphFor(r.values);
            const nodeIds = new Set(g.nodes.map((v) => v.id));
            const edgeIds = new Set(g.edges.map((e) => e.id));
            expect(edgeIds.size, JSON.stringify(raw)).toBe(g.edges.length);
            for (const s of steps) {
              for (const k of [...Object.keys(s.nodes), ...Object.keys(s.badges ?? {})]) {
                expect(nodeIds.has(k), `${JSON.stringify(raw)}: đỉnh ${k}`).toBe(true);
              }
              for (const k of Object.keys(s.edges)) {
                expect(edgeIds.has(k), `${JSON.stringify(raw)}: cạnh ${k}`).toBe(true);
              }
            }
            const q = layoutQuality(g.nodes, g.edges);
            expect(q.minNodeDist, JSON.stringify(raw)).toBeGreaterThanOrEqual(LAYOUT.nodeGap);
            expect(q.edgeThroughNode, JSON.stringify(raw)).toBe(0);
            expect(viz.graphFor(r.values), JSON.stringify(raw)).toEqual(g);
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
