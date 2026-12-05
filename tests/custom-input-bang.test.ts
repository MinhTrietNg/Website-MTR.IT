/**
 * Kiểm tra "Dữ liệu của em" của nhóm mô phỏng nhập môn, đệ quy, xâu, bao lồi và CHT:
 * dữ liệu hợp lệ chạy đúng, dữ liệu sai bị chặn kèm lời giải thích, ca biên
 * không làm vỡ trace, và trace mẫu (không truyền input) giữ nguyên như trước.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { LAYOUT, layoutQuality } from '@/visualizer/algorithms-shared/layout';
import { VIZ_LIMITS } from '@/visualizer/constants';
import { defaultRaw, defaultValues, validateInput } from '@/visualizer/customInput';
import { loadVisualization } from '@/visualizer/registry';
import type {
  AlgorithmVisualization,
  TraceStep,
  VizInputSpec,
} from '@/visualizer/types';

/** Các mô phỏng của nhóm được bật nhập dữ liệu. */
const WITH_INPUT = [
  'backtracking',
  'conditionals',
  'convex-hull',
  'convex-hull-trick',
  'functions',
  'loop-patterns',
  'loops',
  'operators-expressions',
  'recursion',
  'strings-basic',
  'suffix-array',
  'variables-io',
];
/** Mô phỏng của nhóm được miễn: hello-cpp không đọc dữ liệu vào. */
const EXEMPT = ['hello-cpp'];
const SAMPLES = 40;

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
 * Bản tóm tắt cố định của trace mẫu, chụp từ nhánh dev TRƯỚC khi nhóm này nhận
 * dữ liệu riêng. `hash` băm toàn bộ trace, `code` băm khung code mẫu. Chỉ cập
 * nhật khi cố ý đổi nội dung mô phỏng mẫu.
 */
const SAMPLE_TRACE: Record<string, { steps: number; hash: string; code: string }> = {
  'hello-cpp': { steps: 12, hash: '25d4e536', code: '84948a8d' },
  'variables-io': { steps: 17, hash: 'bfa2cc0e', code: '8436e724' },
  'operators-expressions': { steps: 18, hash: 'fd3a1312', code: 'ed3cdeef' },
  'conditionals': { steps: 18, hash: 'ff219927', code: 'da480415' },
  'loops': { steps: 28, hash: '494bc5b8', code: '3f175c09' },
  'loop-patterns': { steps: 24, hash: 'cea844a7', code: '15d6d573' },
  'functions': { steps: 25, hash: '15e1797f', code: '6b82380f' },
  'recursion': { steps: 48, hash: '4e7a8b77', code: 'd4325159' },
  'backtracking': { steps: 66, hash: '0dfe8155', code: '2bfa000c' },
  'strings-basic': { steps: 24, hash: '4dfdd469', code: 'ad4c66d2' },
  'suffix-array': { steps: 36, hash: 'dd68f325', code: '4e061e71' },
  'convex-hull': { steps: 43, hash: '19700c6f', code: '89da878e' },
  'convex-hull-trick': { steps: 42, hash: '5f7124e6', code: '65644021' },
};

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
    // Hay rơi vào hai đầu của giới hạn, nơi dễ vỡ nhất.
    const edge = rand();
    const pick = (lo: number, hi: number) => (edge < 0.2 ? lo : edge < 0.4 ? hi : int(lo, hi));
    if (f.kind === 'int') {
      raw[f.id] = String(pick(f.min, f.max));
    } else if (f.kind === 'int-list') {
      const len = pick(f.minLength ?? 1, f.maxLength ?? 8);
      const narrow = rand() < 0.3;
      const hi = narrow ? Math.min(f.max, f.min + 2) : f.max;
      raw[f.id] = Array.from({ length: len }, () => int(f.min, hi)).join(rand() < 0.5 ? ' ' : ', ');
    } else if (f.kind === 'text') {
      const all = [...f.alphabet.chars];
      // Bảng chữ cái hẹp ở phần lớn lượt để có nhiều ký tự trùng nhau.
      const pool = rand() < 0.6 ? all.slice(0, 3) : all;
      const len = pick(f.minLength, f.maxLength);
      raw[f.id] = Array.from({ length: len }, () => pool[int(0, pool.length - 1)]).join('');
    } else if (f.kind === 'int-tuples') {
      const len = pick(f.minLength ?? 1, f.maxLength ?? 8);
      const rows = Array.from({ length: len }, () =>
        Array.from({ length: f.size }, (_, p) =>
          int(f.parts?.[p]?.min ?? f.min, f.parts?.[p]?.max ?? f.max),
        ).join(' '),
      );
      raw[f.id] = rows.join(rand() < 0.5 ? '\n' : '; ');
    } else {
      throw new Error(`chưa có bộ sinh cho ô kiểu ${f.kind}`);
    }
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
    if (/undefined|NaN|Infinity|\[object/.test(JSON.stringify(s))) {
      issues.push(`b${k}: có giá trị hỏng trong bước`);
    }
    const rows = s.board?.rows ?? [];
    if (rows.length > VIZ_LIMITS.boardRowsMax) issues.push(`b${k}: ${rows.length} hàng`);
    for (const r of rows) {
      if (r.cells.length > VIZ_LIMITS.boardColsMax) issues.push(`b${k}: ${r.cells.length} cột`);
      for (const ptr of r.pointers ?? []) {
        if (ptr.index < 0 || ptr.index >= r.cells.length) issues.push(`b${k}: con trỏ lệch ô`);
      }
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

const vizs = new Map<string, AlgorithmVisualization>();
beforeAll(async () => {
  for (const id of [...WITH_INPUT, ...EXEMPT]) {
    const v = await loadVisualization(id);
    if (v) vizs.set(id, v);
  }
});

const get = (id: string): AlgorithmVisualization => vizs.get(id) as AlgorithmVisualization;
const specOf = (id: string): VizInputSpec => get(id).input as VizInputSpec;

/** Chạy mô phỏng với chuỗi nhập cho trước (phải hợp lệ); ô không nêu thì dùng mẫu. */
function run(id: string, raw: Record<string, string>): TraceStep[] {
  const spec = specOf(id);
  const r = validateInput(spec, { ...defaultRaw(spec), ...raw });
  expect(r.errors, JSON.stringify(raw)).toEqual({});
  const steps = get(id).buildTrace(r.values);
  expect(traceIssues(steps), `${id} ${JSON.stringify(raw)}`).toEqual([]);
  expect(predictAnswerIssues(steps), `${id} ${JSON.stringify(raw)}`).toEqual([]);
  return steps;
}

/** Lời báo lỗi của ô `field` khi nhập `raw` (các ô khác dùng mẫu); phải có lỗi. */
function errorOf(id: string, field: string, value: string): string {
  const spec = specOf(id);
  const r = validateInput(spec, { ...defaultRaw(spec), [field]: value });
  expect(r.values, `${id}.${field} = "${value}" lẽ ra phải bị chặn`).toBeUndefined();
  return r.errors[field] ?? '';
}

const last = (steps: readonly TraceStep[]): TraceStep => steps[steps.length - 1];
/** Mô tả của mọi bước, nối lại để dò một ý. */
const story = (steps: readonly TraceStep[]): string => steps.map((s) => s.description).join('\n');
/** Đáp án đúng của mọi câu "đoán bước kế", theo thứ tự. */
const answers = (steps: readonly TraceStep[]): string[] =>
  steps.flatMap((s) => (s.predict ? [s.predict.choices[s.predict.answer]] : []));
/** Giá trị các ô của hàng có nhãn `label` trong bảng của một bước. */
const rowOf = (step: TraceStep, label: string): string[] =>
  (step.board?.rows.find((r) => r.label === label)?.cells ?? []).map((c) => c.value);

describe('nhóm nhập môn, đệ quy, xâu: bật ô nhập và trace mẫu', () => {
  it('đúng các mô phỏng của nhóm có ô nhập, mô phỏng được miễn thì không', () => {
    for (const id of WITH_INPUT) expect(get(id).input, id).toBeDefined();
    for (const id of EXEMPT) expect(get(id).input, id).toBeUndefined();
  });

  for (const [id, want] of Object.entries(SAMPLE_TRACE)) {
    it(`${id}: không truyền input thì trace mẫu và code mẫu giữ nguyên`, () => {
      const viz = get(id);
      const steps = viz.buildTrace();
      expect(steps.length).toBe(want.steps);
      expect(fnv1a(JSON.stringify(steps))).toBe(want.hash);
      expect(fnv1a(viz.code)).toBe(want.code);
      if (!viz.input) return;
      // Truyền đúng dữ liệu mẫu qua ô nhập cũng phải ra cùng trace và cùng code.
      expect(viz.buildTrace(defaultValues(viz.input))).toEqual(steps);
      if (viz.codeFor) expect(viz.codeFor(defaultValues(viz.input))).toBe(viz.code);
    });
  }

  for (const id of WITH_INPUT) {
    describe(id, () => {
      it('dữ liệu mẫu qua được mọi ràng buộc của chính nó', () => {
        const spec = specOf(id);
        const r = validateInput(spec, defaultRaw(spec));
        expect(r.errors).toEqual({});
        expect(r.values).toEqual(defaultValues(spec));
      });

      it('mọi ô đều có gợi ý, và ô trống bị chặn bằng lời báo tiếng Việt', () => {
        const spec = specOf(id);
        for (const f of spec.fields) {
          expect(f.hint, f.id).toBeTruthy();
          expect(errorOf(id, f.id, '   ')).toMatch(/Ô này đang trống/);
        }
      });

      it(`${SAMPLES} bộ dữ liệu ngẫu nhiên hợp lệ chạy trọn và trong giới hạn`, () => {
        const viz = get(id);
        const spec = specOf(id);
        const rand = rng(0xb0a2d + id.length * 7919);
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
          expect(predictAnswerIssues(steps), JSON.stringify(raw)).toEqual([]);
          // Chạy lại cùng dữ liệu phải ra cùng trace (buildTrace thuần).
          expect(viz.buildTrace(r.values)).toEqual(steps);
          if (viz.graphFor) {
            // Cảnh dựng từ dữ liệu: có đủ đỉnh, cạnh mà trace nhắc tới; hình vẽ sạch.
            const g = viz.graphFor(r.values);
            const nodeIds = new Set(g.nodes.map((v) => v.id));
            const edgeIds = new Set(g.edges.map((e) => e.id));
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

describe('variables-io: tuổi, lớp và số a của em', () => {
  it('a nhỏ thì không tràn: tongInt đúng và câu hỏi đổi theo', () => {
    const steps = run('variables-io', { tuoi: '9', lop: 'c', a: '1000' });
    expect(last(steps).variables).toMatchObject({
      tuoi: '10',
      lop: 'c',
      a: '1000',
      tongInt: '2000',
      tongLL: '2000',
    });
    expect(story(steps)).toContain('lần này không tràn');
    expect(story(steps)).not.toContain('bị tràn số');
    expect(answers(steps)).toContain('Có, vì 2000 vẫn nằm trong sức chứa của int');
    expect(last(steps).board?.caption).toBe('Màn hình: 10 8.75 c | 2000 | 2000');
    expect(get('variables-io').codeFor?.({ tuoi: 9, lop: 'c', a: 1000 })).toContain(
      'int a = 1000;',
    );
  });

  it('ca biên của tràn số: 1073741823 còn vừa, 1073741824 và 2147483647 thì tràn', () => {
    const fit = run('variables-io', { a: '1073741823' });
    expect(last(fit).variables?.tongInt).toBe('2147483646');
    const over = run('variables-io', { a: '1073741824' });
    expect(last(over).variables).toMatchObject({ tongInt: '-2147483648', tongLL: '2147483648' });
    expect(answers(over)).toContain('Không: int không chứa nổi nên tongInt ra số sai');
    const max = run('variables-io', { a: '2147483647' });
    expect(last(max).variables).toMatchObject({ tongInt: '-2', tongLL: '4294967294' });
  });

  it('chặn tuổi, lớp và a không hợp lệ kèm lý do', () => {
    expect(errorOf('variables-io', 'tuoi', '0')).toBe(
      '0 nằm ngoài khoảng cho phép từ 1 đến 120. Vì đây là tuổi của một người.',
    );
    expect(errorOf('variables-io', 'tuoi', '8.5')).toMatch(/^"8\.5" là số thực .*chỉ nhận số nguyên/);
    expect(errorOf('variables-io', 'lop', 'AB')).toBe(
      'Cần đúng 1 ký tự; em đang nhập 2 ký tự. Vì biến kiểu char chỉ chứa đúng một ký tự.',
    );
    expect(errorOf('variables-io', 'lop', 'ê')).toMatch(/Ký tự đầu tiên \("ê"\) không dùng được/);
    expect(errorOf('variables-io', 'a', '2147483648')).toMatch(
      /nằm ngoài khoảng cho phép từ 1 đến 2147483647\. Vì a là biến int/,
    );
    expect(errorOf('variables-io', 'a', '99999999999999999999')).toMatch(/quá lớn/);
  });
});

describe('operators-expressions: số n và a của em', () => {
  it('tách đúng ba chữ số với mọi n, kể cả khi có chữ số 0', () => {
    for (let n = 100; n <= 999; n++) {
      const steps = run('operators-expressions', { n: String(n) });
      const v = last(steps).variables ?? {};
      expect(`${v.tram}${v.chuc}${v.dv}`, String(n)).toBe(String(n));
    }
  });

  it('các phép gán gộp đúng với mọi a ban đầu', () => {
    for (let a = 0; a <= 99; a++) {
      const steps = run('operators-expressions', { a: String(a) });
      const want = (Math.trunc(((a + 5 - 3) * 2) / 5) % 3) + 1;
      expect(last(steps).variables?.a, String(a)).toBe(String(want));
      expect(last(steps).board?.caption).toBe(`Màn hình: 472 14 20 ${want}`);
    }
  });

  it('chặn số không đủ ba chữ số và a ngoài khoảng', () => {
    expect(errorOf('operators-expressions', 'n', '99')).toBe(
      '99 nằm ngoài khoảng cho phép từ 100 đến 999. Vì code tách đúng ba chữ số: ' +
        'hàng trăm, hàng chục, hàng đơn vị.',
    );
    expect(errorOf('operators-expressions', 'n', '1000')).toMatch(/ngoài khoảng cho phép/);
    expect(errorOf('operators-expressions', 'n', '4a2')).toMatch(/không phải một số nguyên/);
    expect(errorOf('operators-expressions', 'a', '-1')).toMatch(/từ 0 đến 99/);
  });
});

describe('conditionals: điểm của từng lần chạy', () => {
  /** Dòng được in ở mỗi lần chạy (ô "in ra" được chọn tại bước return). */
  const printed = (steps: readonly TraceStep[]): string[] =>
    steps
      .filter((s) => s.description.startsWith('Ra khỏi khối if'))
      .map((s) => s.board?.rows[2].cells.find((c) => c.state === 'selected')?.value ?? '');
  const grade = (d: number): string =>
    d >= 8 ? 'Gioi' : d >= 7 ? 'Kha' : d >= 5 ? 'Trung binh' : 'Yeu';

  it('xếp loại đúng mọi điểm 0..10, chạy một lần', () => {
    for (let d = 0; d <= 10; d++) {
      const steps = run('conditionals', { d: String(d) });
      expect(printed(steps), String(d)).toEqual([grade(d)]);
      expect(steps[0].board?.caption).toBe(`Chương trình sẽ được chạy 1 lần với d = ${d}`);
    }
  });

  it('mọi bộ hai điểm đều chạy trọn, câu hỏi có đáp án khớp nhánh thật', () => {
    for (let a = 0; a <= 10; a++) {
      for (let b = 0; b <= 10; b++) {
        const steps = run('conditionals', { d: `${a} ${b}` });
        expect(printed(steps)).toEqual([grade(a), grade(b)]);
        for (const s of steps) {
          const p = s.predict;
          if (!p) continue;
          const ans = p.choices[p.answer];
          // Câu hỏi về kết quả một điều kiện: đáp án "Đúng/Sai" phải khớp bước mang nó.
          if (/^(Đúng|Sai):/.test(ans)) {
            expect(s.description.includes(ans.startsWith('Đúng') ? 'là ĐÚNG' : 'là SAI')).toBe(true);
          }
        }
      }
    }
  });

  it('bốn lần chạy, mỗi nhánh một lần', () => {
    const steps = run('conditionals', { d: '10, 7, 5, 0' });
    expect(printed(steps)).toEqual(['Gioi', 'Kha', 'Trung binh', 'Yeu']);
    expect(steps[1].board?.caption).toBe('Lần chạy 1/4 · d = 10');
    expect(answers(steps).length).toBeGreaterThanOrEqual(3);
    // Không có điểm nào từ 8 trở lên thì câu kết không nêu một điểm không có thật.
    expect(last(run('conditionals', { d: '3 4' })).description).toContain('điểm 8 trở lên');
  });

  it('chặn điểm ngoài 0..10 và quá nhiều lần chạy', () => {
    expect(errorOf('conditionals', 'd', '9 11')).toBe(
      'Số thứ 2 (11) nằm ngoài khoảng cho phép từ 0 đến 10. Vì điểm chỉ từ 0 đến 10.',
    );
    expect(errorOf('conditionals', 'd', '-1')).toMatch(/từ 0 đến 10/);
    expect(errorOf('conditionals', 'd', '1 2 3 4 5')).toMatch(
      /Cần từ 1 đến 4 số vì mỗi điểm là một lần chạy.*em đang nhập 5 số/,
    );
    // Dấu phẩy ngăn hai điểm, không phải dấu thập phân: "8,5" là hai lần chạy.
    expect(printed(run('conditionals', { d: '8,5' }))).toEqual(['Gioi', 'Trung binh']);
    expect(errorOf('conditionals', 'd', '8.5')).toMatch(/^"8\.5" \(số đầu tiên\) là số thực .*ví dụ 8 hoặc 9\.$/);
  });
});

describe('loops: n của vòng for và số đem đếm chữ số', () => {
  it('tổng 1..n đúng với mọi n cho phép', () => {
    for (let n = 1; n <= 10; n++) {
      const steps = run('loops', { n: String(n) });
      expect(story(steps)).toContain(`In ra "Tong = ${(n * (n + 1)) / 2}"`);
      const forSteps = steps.filter((s) => s.board?.rows[0].label === 'i');
      expect(forSteps.every((s) => s.board?.rows[0].cells.length === n)).toBe(true);
    }
  });

  it('đếm đúng chữ số, kể cả số một chữ số, số tận cùng 0 và số lớn nhất', () => {
    for (const m of [1, 7, 10, 90, 100, 4096, 4090, 50000, 99999]) {
      const steps = run('loops', { m: String(m) });
      expect(last(steps).variables?.cnt, String(m)).toBe(String(String(m).length));
      expect(rowOf(last(steps), 'n').length).toBe(String(m).length + 1);
    }
  });

  it('ca biên m = 0: vòng while không chạy lần nào và lời dẫn nói rõ', () => {
    const steps = run('loops', { m: '0' });
    expect(last(steps).variables?.cnt).toBe('0');
    expect(last(steps).description).toContain('dù số 0 viết ra có 1 chữ số');
    expect(story(steps)).toContain('Thân vòng không chạy lần nào');
    expect(answers(steps)).toContain('Vòng while dừng');
    expect(story(steps)).not.toContain('Sau vòng 0');
  });

  it('chia hết cho 10 thì không đem "409,0" ra làm lựa chọn sai', () => {
    const steps = run('loops', { m: '4090' });
    const ask = steps.find((s) => s.predict?.prompt.includes('n /= 10'))?.predict;
    expect(ask?.choices[ask.answer]).toBe('409');
    expect(ask?.choices).not.toContain('409,0');
  });

  it('chặn n và m ngoài khoảng kèm lý do', () => {
    expect(errorOf('loops', 'n', '11')).toMatch(
      /11 nằm ngoài khoảng cho phép từ 1 đến 10\. Vì mỗi vòng lặp là một cột/,
    );
    expect(errorOf('loops', 'n', '0')).toMatch(/từ 1 đến 10/);
    expect(errorOf('loops', 'm', '100000')).toMatch(/từ 0 đến 99999\. Vì mỗi chữ số là một vòng/);
    expect(errorOf('loops', 'm', '-5')).toMatch(/từ 0 đến 99999/);
  });
});

describe('loop-patterns: dãy số của em', () => {
  it('đếm chẵn, tổng và nhỏ nhất đúng với dãy ngẫu nhiên', () => {
    const rand = rng(77);
    for (let t = 0; t < 60; t++) {
      const len = 1 + Math.floor(rand() * 8);
      const arr = Array.from({ length: len }, () => Math.floor(rand() * 199) - 99);
      const steps = run('loop-patterns', { a: arr.join(' ') });
      const even = arr.filter((v) => v % 2 === 0).length;
      const sum = arr.reduce((p, q) => p + q, 0);
      expect(last(steps).description, arr.join(' ')).toContain(
        `In ra: ${even} ${sum} ${Math.min(...arr)}.`,
      );
      expect(last(steps).variables?.n).toBe(String(len));
    }
  });

  it('ca biên: một số, toàn số lẻ, toàn số 0, dài và lớn nhất', () => {
    expect(last(run('loop-patterns', { a: '-7' })).description).toContain(
      'In ra: 0 -7 -7. Không có số chẵn nào',
    );
    expect(last(run('loop-patterns', { a: '0 0 0' })).description).toContain('In ra: 3 0 0.');
    const big = run('loop-patterns', { a: '99 99 99 99 99 99 99 99' });
    expect(last(big).description).toContain('In ra: 0 792 99.');
    expect(get('loop-patterns').codeFor?.({ a: [5, -2] })).toContain('// gõ: 5 -2');
  });

  it('chặn dãy quá dài, số ngoài khoảng và ký tự lạ', () => {
    expect(errorOf('loop-patterns', 'a', '1 2 3 4 5 6 7 8 9')).toMatch(
      /Cần từ 1 đến 8 số vì mỗi số là một cột của bảng.*em đang nhập 9 số/,
    );
    expect(errorOf('loop-patterns', 'a', '5 100')).toMatch(/Số thứ 2 \(100\) nằm ngoài khoảng/);
    expect(errorOf('loop-patterns', 'a', '3 x')).toMatch(/"x" \(số thứ 2\) không phải số nguyên/);
    expect(errorOf('loop-patterns', 'a', '1.5')).toMatch(/^"1\.5" \(số đầu tiên\) là số thực/);
  });
});

describe('functions: x, y và lời gọi ucln thứ hai', () => {
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

  it('ucln đúng và hoanDoi đổi chỗ thật với dữ liệu ngẫu nhiên', () => {
    const rand = rng(2024);
    const num = () => 1 + Math.floor(rand() * 999);
    for (let t = 0; t < 80; t++) {
      const [x, p, q] = [num(), num(), num()];
      let y = num();
      if (y === x) y = (x % 999) + 1;
      const steps = run('functions', { x: String(x), y: String(y), p: String(p), q: String(q) });
      expect(last(steps).variables, `${x} ${y} ${p} ${q}`).toMatchObject({
        x: String(y),
        y: String(x),
        g: String(gcd(x, y)),
        h: String(gcd(p, q)),
      });
      expect(story(steps)).toContain(`In "Sau doiTri: ${x} ${y}"`);
      expect(story(steps)).toContain(`In "Sau hoanDoi: ${y} ${x}"`);
    }
  });

  it('ca biên: x < y, chia hết ngay, hai số liên tiếp Fibonacci (nhiều vòng nhất)', () => {
    expect(last(run('functions', { x: '1', y: '999' })).variables?.g).toBe('1');
    expect(last(run('functions', { x: '999', y: '333' })).variables?.g).toBe('333');
    const fib = run('functions', { x: '987', y: '610', p: '610', q: '987' });
    expect(last(fib).variables).toMatchObject({ g: '1', h: '1' });
    const code = get('functions').codeFor?.({ x: 7, y: 21, p: 4, q: 6 }) ?? '';
    expect(code).toContain('int x = 7, y = 21;');
    expect(code).toContain('int h = ucln(4, 6);');
    expect(code).toContain('cout << "UCLN(4, 6) = " << h');
  });

  it('x bằng y bị chặn bằng một lời báo dưới ô y, kèm lý do', () => {
    const spec = specOf('functions');
    const r = validateInput(spec, { ...defaultRaw(spec), x: '12', y: '12' });
    expect(r.values).toBeUndefined();
    expect(Object.keys(r.errors)).toEqual(['y']);
    expect(r.errors.y).toContain('y đang bằng x (cùng bằng 12)');
    expect(r.errors.y).toContain('không nhìn ra được hàm nào đổi thật');
    // p bằng q thì không sao: ucln(p, p) = p.
    expect(last(run('functions', { p: '8', q: '8' })).variables?.h).toBe('8');
  });

  it('chặn số 0, số âm và số quá lớn', () => {
    expect(errorOf('functions', 'y', '0')).toMatch(
      /0 nằm ngoài khoảng cho phép từ 1 đến 999\. Vì ước chung lớn nhất tính trên số nguyên dương/,
    );
    expect(errorOf('functions', 'x', '-4')).toMatch(/từ 1 đến 999/);
    expect(errorOf('functions', 'q', '1000')).toMatch(/từ 1 đến 999/);
  });
});

describe('recursion: độ dài dãy nhị phân', () => {
  it('in đủ 2ⁿ dãy theo thứ tự tăng dần với mọi n cho phép', () => {
    for (let n = 1; n <= 4; n++) {
      const steps = run('recursion', { n: String(n) });
      const list = last(steps).structures.find((s) => s.title === 'Các dãy đã in');
      const want = Array.from({ length: 2 ** n }, (_, k) => k.toString(2).padStart(n, '0'));
      expect(list?.items.map((it) => it.label), String(n)).toEqual(want);
      expect(last(steps).description).toContain(`đã in đủ ${2 ** n} = 2`);
      expect(get('recursion').codeFor?.({ n })).toContain(`int n = ${n}, x[${n + 1}];`);
    }
  });

  it('phần fib(5) không đổi theo n', () => {
    const base = get('recursion').buildTrace();
    const firstGen = (steps: readonly TraceStep[]) =>
      steps.findIndex((s) => s.description.startsWith('Sang phần 2'));
    const other = run('recursion', { n: '1' });
    const k = firstGen(other);
    expect(k).toBe(firstGen(base));
    expect(other.slice(1, k)).toEqual(base.slice(1, k));
    // Bước đầu thêm đúng một câu báo phần của em bắt đầu từ đâu.
    expect(other[0]).toEqual({
      ...base[0],
      description: `${base[0].description} Phần 1 giống mẫu; phần dãy nhị phân với n = 1 của em bắt đầu từ bước ${k + 1}.`,
    });
  });

  it('chặn n ngoài 1..4 kèm lý do', () => {
    expect(errorOf('recursion', 'n', '5')).toMatch(
      /5 nằm ngoài khoảng cho phép từ 1 đến 4\. Vì có 2ⁿ dãy phải in/,
    );
    expect(errorOf('recursion', 'n', '0')).toMatch(/từ 1 đến 4/);
  });
});

describe('backtracking: số quân hậu', () => {
  it('mọi n cho phép: lời giải hợp lệ, hoặc báo không có lời giải với n = 2, 3', () => {
    for (let n = 1; n <= 7; n++) {
      const steps = run('backtracking', { n: String(n) });
      const end = last(steps);
      expect(end.board?.rows.length).toBe(n);
      const queens = (end.board?.rows ?? []).map((r) => r.cells.findIndex((c) => c.value === 'Q'));
      if (n === 2 || n === 3) {
        expect(end.description, String(n)).toContain(`không có cách đặt ${n} hậu`);
        expect(queens.every((c) => c < 0)).toBe(true);
        continue;
      }
      expect(end.description).toContain(`Đã đặt đủ ${n} hậu: col = [${queens.join(', ')}]`);
      for (let r = 0; r < n; r++) {
        for (let t = 0; t < r; t++) {
          expect(queens[r]).not.toBe(queens[t]);
          expect(Math.abs(queens[r] - queens[t])).not.toBe(r - t);
        }
      }
      expect(get('backtracking').codeFor?.({ n })).toContain(`int n = ${n};`);
    }
  });

  it('chặn n = 8 trở lên và n = 0 kèm lý do', () => {
    expect(errorOf('backtracking', 'n', '8')).toMatch(
      /8 nằm ngoài khoảng cho phép từ 1 đến 7\. Vì với n = 8 máy phải đặt thử hơn 100 lần/,
    );
    expect(errorOf('backtracking', 'n', '0')).toMatch(/từ 1 đến 7/);
    expect(errorOf('backtracking', 'n', 'sáu')).toMatch(/không phải một số nguyên/);
  });
});

describe('strings-basic: xâu của em', () => {
  it('đếm chữ hoa và đổi sang chữ hoa đúng, kể cả chữ số và dấu cách', () => {
    const steps = run('strings-basic', { s: 'Tin hoc 10 A' });
    expect(last(steps).description).toContain('In "So chu hoa: 2" (đó là T, A)');
    expect(last(steps).description).toContain('Dòng sau in "TIN HOC 10 A"');
    expect(rowOf(last(steps), 's').join('')).toBe('TIN␣HOC␣10␣A');
    expect(story(steps)).toContain("s[8] = '1', mã 49");
    expect(get('strings-basic').codeFor?.({ s: 'ab C' })).toContain('string s = "ab C";');
  });

  it('ca biên: một ký tự, không có chữ hoa, toàn chữ hoa, đủ 13 ký tự', () => {
    expect(last(run('strings-basic', { s: 'z' })).description).toContain(
      'In "So chu hoa: 0". Dòng sau in "Z"',
    );
    expect(last(run('strings-basic', { s: '2024' })).description).toContain('In "So chu hoa: 0".');
    const caps = run('strings-basic', { s: 'ABCDEFGHIJKLM' });
    expect(last(caps).variables?.dem).toBe('13');
    expect(caps[0].description).not.toContain('dấu cách');
    // Khoảng trắng hai đầu bị bỏ, khoảng trắng ở giữa được giữ.
    expect(rowOf(last(run('strings-basic', { s: '  a  b ' })), 's')).toEqual(['A', '␣', '␣', 'B']);
  });

  it('chặn xâu quá dài và ký tự có dấu', () => {
    expect(errorOf('strings-basic', 's', 'Hoc Sinh Gioi!')).toMatch(
      /Ký tự thứ 14 \("!"\) không dùng được: xâu chỉ gồm chữ cái không dấu, chữ số và dấu cách/,
    );
    expect(errorOf('strings-basic', 's', 'abcdefghijklmn')).toMatch(
      /Cần từ 1 đến 13 ký tự; em đang nhập 14 ký tự\. Vì mỗi ký tự là một cột/,
    );
    expect(errorOf('strings-basic', 's', 'Học')).toMatch(
      /Ký tự thứ 2 \("ọ"\) không dùng được.*Vì code so sánh theo bảng mã ASCII/,
    );
    expect(errorOf('strings-basic', 's', 'a"b')).toMatch(/không dùng được/);
  });
});

describe('suffix-array: xâu của em', () => {
  /** Mảng hậu tố và LCP tính trực tiếp, để đối chiếu. */
  const direct = (w: string): { sa: number[]; lcp: number[] } => {
    const sa = [...w].map((_, i) => i).sort((a, b) => (w.slice(a) < w.slice(b) ? -1 : 1));
    const lcp = sa.slice(0, -1).map((v, r) => {
      const [x, y] = [w.slice(v), w.slice(sa[r + 1])];
      let t = 0;
      while (t < x.length && t < y.length && x[t] === y[t]) t++;
      return t;
    });
    return { sa, lcp };
  };

  it('sa và lcp đúng với xâu ngẫu nhiên trên bảng chữ cái hẹp và rộng', () => {
    const rand = rng(4242);
    for (let t = 0; t < 120; t++) {
      const len = 2 + Math.floor(rand() * 7);
      const sigma = 1 + Math.floor(rand() * (t % 3 === 0 ? 26 : 3));
      const w = Array.from({ length: len }, () =>
        String.fromCharCode(97 + Math.floor(rand() * sigma)),
      ).join('');
      const steps = run('suffix-array', { s: w });
      const { sa, lcp } = direct(w);
      expect(last(steps).description, w).toContain(
        `Xong: sa = [${sa.join(', ')}], lcp = [${lcp.join(', ')}].`,
      );
      expect(rowOf(last(steps), 'sa')).toEqual(sa.map(String));
    }
  });

  it('ca biên: hai ký tự, toàn ký tự giống nhau, toàn ký tự khác nhau, đủ 8 ký tự', () => {
    expect(last(run('suffix-array', { s: 'ba' })).description).toContain('sa = [1, 0], lcp = [0]');
    const same = run('suffix-array', { s: 'aaaaaaaa' });
    expect(last(same).description).toContain('lcp = [1, 2, 3, 4, 5, 6, 7]');
    expect(story(same)).toContain('ví dụ tám chữ a ở vị trí 0, 1, 2, 3, 4, 5, 6, 7');
    const distinct = run('suffix-array', { s: 'hgfedcba' });
    expect(story(distinct)).toContain('không có chữ nào lặp lại');
    expect(last(distinct).description).toContain('sa = [7, 6, 5, 4, 3, 2, 1, 0]');
    expect(run('suffix-array', { s: 'mississi' })[0].board?.rows[0].cells.length).toBe(9);
  });

  it('chữ hoa được đổi sang chữ thường; chặn xâu quá ngắn, quá dài và ký tự lạ', () => {
    expect(run('suffix-array', { s: 'BaNaNa' })).toEqual(get('suffix-array').buildTrace());
    expect(errorOf('suffix-array', 's', 'a')).toBe(
      'Cần từ 2 đến 8 ký tự; em đang nhập 1 ký tự. Vì cần ít nhất 2 hậu tố để so sánh, ' +
        'còn nhiều hơn 8 ký tự thì bảng không vừa màn hình.',
    );
    expect(errorOf('suffix-array', 's', 'abcdefghi')).toMatch(/em đang nhập 9 ký tự/);
    expect(errorOf('suffix-array', 's', 'ab1')).toMatch(
      /Ký tự thứ 3 \("1"\) không dùng được.*Vì ký tự canh ∅ phải nhỏ hơn mọi ký tự của xâu/,
    );
    expect(errorOf('suffix-array', 's', 'ab cd')).toMatch(/Ký tự thứ 3 \(dấu cách\)/);
  });
});

describe('convex-hull-trick: dãy a và chi phí C của em', () => {
  /** dp[n] bằng quy hoạch động O(n²), để đối chiếu. */
  const best = (a: number[], c: number): number => {
    const s = [0];
    for (const v of a) s.push(s[s.length - 1] + v);
    const dp = [0];
    for (let i = 1; i < s.length; i++) {
      dp.push(Math.min(...dp.map((d, j) => d + (s[i] - s[j]) ** 2)) + c);
    }
    return dp[dp.length - 1];
  };

  it('đáp án dp[n] đúng với dãy và C ngẫu nhiên', () => {
    const rand = rng(909);
    for (let t = 0; t < 120; t++) {
      const len = 2 + Math.floor(rand() * 6);
      const a = Array.from({ length: len }, () => 1 + Math.floor(rand() * 9));
      const c = Math.floor(rand() * 100);
      const steps = run('convex-hull-trick', { a: a.join(' '), c: String(c) });
      expect(last(steps).description, `${a.join(' ')} | ${c}`).toContain(
        `đáp án dp[${len}] = ${best(a, c)}.`,
      );
      expect(last(steps).board?.rows.every((r) => r.cells.length === len + 1)).toBe(true);
    }
  });

  it('ca biên: C = 0 (mỗi phần tử một đoạn), C lớn nhất, dãy dài và lớn nhất', () => {
    const zero = run('convex-hull-trick', { a: '2 3 4', c: '0' });
    expect(last(zero).description).toContain('dp = [0, 4, 13, 29]');
    const big = run('convex-hull-trick', { a: '9 9 9 9 9 9 9', c: '99' });
    expect(last(big).description).toContain(`đáp án dp[7] = ${best([9, 9, 9, 9, 9, 9, 9], 99)}.`);
    const one = run('convex-hull-trick', { a: '1 1', c: '99' });
    expect(last(one).description).toContain('đáp án dp[2] = 103.');
  });

  it('chặn phần tử không dương, dãy quá dài hoặc quá ngắn, C ngoài khoảng', () => {
    expect(errorOf('convex-hull-trick', 'a', '1 0 2')).toMatch(
      /Số thứ 2 \(0\) nằm ngoài khoảng cho phép từ 1 đến 9\. Vì a\[i\] phải dương/,
    );
    expect(errorOf('convex-hull-trick', 'a', '1 2 3 4 5 6 7 8')).toMatch(
      /Cần từ 2 đến 7 số vì mỗi phần tử thêm một cột.*em đang nhập 8 số/,
    );
    expect(errorOf('convex-hull-trick', 'a', '5')).toMatch(/em đang nhập 1 số/);
    expect(errorOf('convex-hull-trick', 'c', '100')).toMatch(/từ 0 đến 99\. Vì chi phí không âm/);
    expect(errorOf('convex-hull-trick', 'c', '-1')).toMatch(/từ 0 đến 99/);
  });
});

describe('convex-hull: tập điểm của em', () => {
  /** Các đỉnh bao lồi tính bằng định nghĩa: điểm không nằm trong tam giác nào của ba điểm khác. */
  const hullRef = (pts: number[][]): string[] => {
    const cr = (o: number[], a: number[], b: number[]) =>
      (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const inTri = (p: number[], a: number[], b: number[], c: number[]) => {
      const d1 = cr(a, b, p);
      const d2 = cr(b, c, p);
      const d3 = cr(c, a, p);
      return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
    };
    const sorted = [...pts].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    const out: string[] = [];
    sorted.forEach((p, i) => {
      const others = sorted.filter((_, j) => j !== i);
      let inside = false;
      for (let a = 0; a < others.length && !inside; a++)
        for (let b = a + 1; b < others.length && !inside; b++)
          for (let c = b + 1; c < others.length && !inside; c++)
            if (cr(others[a], others[b], others[c]) !== 0 && inTri(p, others[a], others[b], others[c]))
              inside = true;
      if (!inside) out.push(String.fromCharCode(65 + i));
    });
    return out;
  };
  const hullOfStep = (s: TraceStep): string[] =>
    Object.entries(s.nodes).filter(([, st]) => st === 'highlight').map(([k]) => k).sort();
  const asRaw = (pts: number[][]) => pts.map((p) => p.join(' ')).join('\n');

  it('đỉnh bao lồi cuối cùng khớp định nghĩa với tập điểm ngẫu nhiên hợp lệ', () => {
    const spec = specOf('convex-hull');
    const rand = rng(4242);
    let made = 0;
    for (let t = 0; t < 4000 && made < 60; t++) {
      const n = 3 + Math.floor(rand() * 10);
      const pts = Array.from({ length: n }, () => [Math.floor(rand() * 15), Math.floor(rand() * 11)]);
      const r = validateInput(spec, { pts: asRaw(pts) });
      if (!r.values) continue;
      made++;
      const steps = run('convex-hull', { pts: asRaw(pts) });
      expect(hullOfStep(last(steps)), asRaw(pts)).toEqual(hullRef(pts));
    }
    expect(made).toBe(60);
  });

  it('thứ tự nhập không quan trọng: điểm mẫu đảo thứ tự cho cùng trace', () => {
    const spec = specOf('convex-hull');
    const sample = defaultValues(spec).pts as number[];
    const rows: number[][] = [];
    for (let k = 0; k < sample.length; k += 2) rows.push([sample[k], sample[k + 1]]);
    const steps = run('convex-hull', { pts: asRaw([...rows].reverse()) });
    expect(steps).toEqual(get('convex-hull').buildTrace());
  });

  it('ca biên: tam giác, 12 điểm, không có hai điểm cùng x', () => {
    const tri = run('convex-hull', { pts: '0 0\n14 0\n7 10' });
    expect(story(tri)).toContain('Sắp 3 điểm theo x tăng dần');
    expect(story(tri)).toContain('Ví dụ A(0, 0) đứng trước B(7, 10) vì có x nhỏ hơn.');
    expect(last(tri).description).toContain('Không có điểm nào nằm bên trong.');
    expect(last(tri).description).toContain('mỗi điểm vào và ra khỏi h tối đa hai lần.');
    expect(last(tri).description).toContain('140/2 = 70');
    expect(get('convex-hull').codeFor?.({ pts: [0, 0, 14, 0, 7, 10] })).toContain(
      '// main: convexHull({A, B, C}); // 3 điểm như hình',
    );
    const one = run('convex-hull', { pts: '0 0\n14 0\n7 10\n7 4' });
    expect(last(one).description).toContain('Điểm B nằm bên trong.');
    const twelve = run('convex-hull', {
      pts: '0 4\n2 9\n2 1\n5 10\n5 0\n9 10\n9 0\n12 9\n12 1\n14 5\n6 6\n8 4',
    });
    expect(story(twelve)).toContain('Sắp 12 điểm');
    expect(Object.keys(last(twelve).nodes)).toHaveLength(12);
  });

  it('đồ thị của cảnh dựng theo điểm của em, mẫu thì giữ nguyên hình', () => {
    const viz = get('convex-hull');
    expect(viz.graphFor?.(defaultValues(specOf('convex-hull')))).toEqual(viz.graph);
    const g = viz.graphFor?.({ pts: [0, 0, 14, 0, 7, 10] });
    expect(g?.nodes.map((v) => [v.id, v.x, v.y])).toEqual([
      ['A', 6, 64],
      ['B', 49.4, 6],
      ['C', 92.8, 64],
    ]);
  });

  it('chặn điểm trùng, điểm quá sát, mọi điểm thẳng hàng, đoạn sát điểm; nêu cả vi phạm khác', () => {
    expect(errorOf('convex-hull', 'pts', '0 0\n5 5\n0 0')).toMatch(
      /^Điểm thứ 3 \(0, 0\) trùng với điểm đầu tiên\. Mỗi điểm chỉ nhập một lần/,
    );
    expect(errorOf('convex-hull', 'pts', '0 0\n5 5\n6 6')).toMatch(
      /^Điểm thứ 3 \(6, 6\) và điểm thứ 2 \(5, 5\) quá sát nhau\. Hai điểm phải lệch nhau ít nhất 2 ô/,
    );
    expect(errorOf('convex-hull', 'pts', '0 0\n5 5\n6 6\n10 0\n11 1')).toMatch(
      /đè lên nhau trên hình\. Còn 1 cặp quá sát khác: điểm thứ 5 \(11, 1\) và điểm thứ 4 \(10, 0\)\.$/,
    );
    expect(errorOf('convex-hull', 'pts', '0 0\n2 2\n4 4\n8 8')).toMatch(
      /^Cả 4 điểm đều nằm trên một đường thẳng\. Khi đó bao lồi chỉ là một đoạn thẳng/,
    );
    expect(errorOf('convex-hull', 'pts', '0 0\n6 1\n12 0\n6 9')).toMatch(
      /^Thuật toán sẽ xét đoạn \(0, 0\)–\(12, 0\) sát điểm \(6, 1\) mà không đi qua đúng điểm đó\./,
    );
    // Chữ thập tay ngắn: bốn chỗ sát, lời báo nêu chỗ đầu và liệt kê ba chỗ còn lại.
    expect(errorOf('convex-hull', 'pts', '4 0\n4 2\n4 4\n4 6\n4 8\n0 4\n2 4\n6 4\n8 4')).toMatch(
      /^Thuật toán sẽ xét đoạn \(2, 4\)–\(4, 0\) sát điểm \(4, 2\).* Còn 3 chỗ khác: đoạn \(4, 8\)–\(6, 4\) sát điểm \(4, 6\); .*\.$/,
    );
  });

  // Các hình người học hay thử, có điểm nằm đúng trên cạnh hoặc thẳng hàng một phần.
  const COMMON: Record<string, string> = {
    'hình vuông thêm điểm trên cạnh đáy': '0 0\n8 0\n8 8\n0 8\n4 0',
    'hình vuông và 4 trung điểm cạnh': '0 0\n4 0\n8 0\n8 4\n8 8\n4 8\n0 8\n0 4',
    'tam giác vuông và trung điểm cạnh huyền': '0 0\n8 0\n0 8\n4 4',
    'hình thoi và tâm': '4 0\n8 4\n4 8\n0 4\n4 4',
    'chữ thập': '7 0\n7 3\n7 5\n7 7\n7 10\n0 5\n3 5\n11 5\n14 5',
    'lưới 3 x 3': '0 0\n4 0\n8 0\n0 4\n4 4\n8 4\n0 8\n4 8\n8 8',
    'lưới 2 x 3': '0 0\n6 0\n0 4\n6 4\n0 8\n6 8',
    'ngũ giác hình sao': '7 10\n14 6\n11 0\n3 0\n0 6',
    'mũi tên': '0 3\n8 3\n8 0\n14 5\n8 10\n8 7\n0 7',
    'tam giác và 3 trung điểm cạnh': '0 0\n12 0\n6 10\n6 0\n9 5\n3 5',
    'bảy điểm kiểu sách giáo khoa': '0 2\n6 0\n12 2\n12 8\n6 10\n0 8\n6 5',
  };

  it('các hình thường gặp có điểm trên cạnh đều chạy được, bao lồi khớp định nghĩa', () => {
    for (const [name, raw] of Object.entries(COMMON)) {
      const pts = raw.split('\n').map((l) => l.split(' ').map(Number));
      const steps = run('convex-hull', { pts: raw });
      expect(hullOfStep(last(steps)), name).toEqual(hullRef(pts));
      const g = get('convex-hull').graphFor?.({ pts: pts.flat() });
      const q = layoutQuality(g?.nodes ?? [], g?.edges ?? []);
      expect(q.edgeThroughNode, name).toBe(0);
      expect(q.minNodeDist, name).toBeGreaterThanOrEqual(LAYOUT.nodeGap);
    }
  });

  it('điểm nằm đúng trên cạnh: thuật toán đi vào nhánh cross = 0 và bỏ điểm đó', () => {
    const steps = run('convex-hull', { pts: COMMON['hình vuông thêm điểm trên cạnh đáy'] });
    // Sắp lại: A(0, 0), B(0, 8), C(4, 0), D(8, 0), E(8, 8); C nằm giữa A và D.
    expect(story(steps)).toContain('cross(A, C, D) = 0, ba điểm thẳng hàng: C nằm ngay trên đường thẳng AD');
    expect(steps.some((s) => s.variables?.cross === '0')).toBe(true);
    expect(hullOfStep(last(steps))).toEqual(['A', 'B', 'D', 'E']);
    expect(last(steps).description).toContain('C nằm trên cạnh nhưng không là đỉnh vì code dùng <= 0.');
    // Cạnh AD được vẽ thành hai khúc A-C và C-D, cùng tô là cạnh bao lồi.
    expect(last(steps).edges).toMatchObject({ 'A-C': 'highlight', 'C-D': 'highlight' });
    expect(last(steps).nodes.C).toBe('visited');
    const mid = run('convex-hull', { pts: COMMON['hình vuông và 4 trung điểm cạnh'] });
    expect(hullOfStep(last(mid))).toHaveLength(4);
    expect(last(mid).description).toMatch(/nằm trên cạnh nhưng không là đỉnh/);
    expect(last(mid).description).not.toMatch(/nằm bên trong/);
    const center = run('convex-hull', { pts: COMMON['hình thoi và tâm'] });
    expect(last(center).description).toContain('Điểm C nằm bên trong.');
  });

  it('mọi cạnh của cảnh đều được trace dùng tới, và ngược lại', () => {
    const viz = get('convex-hull');
    const spec = specOf('convex-hull');
    const rand = rng(77);
    const sets = [...Object.values(COMMON)];
    for (let t = 0; t < 3000 && sets.length < 60; t++) {
      const n = 3 + Math.floor(rand() * 6);
      const raw = Array.from({ length: n }, () => `${Math.floor(rand() * 15)} ${Math.floor(rand() * 11)}`).join('\n');
      if (validateInput(spec, { pts: raw }).values) sets.push(raw);
    }
    for (const raw of sets) {
      const values = validateInput(spec, { pts: raw }).values;
      if (!values) throw new Error(raw);
      const steps = viz.buildTrace(values);
      const used = new Set(steps.flatMap((s) => Object.entries(s.edges).filter(([, st]) => st !== 'muted').map(([k]) => k)));
      const drawn = new Set(viz.graphFor?.(values).edges.map((e) => e.id));
      expect([...used].sort(), raw).toEqual([...drawn].sort());
    }
  });

  it('chặn ít hơn 3 điểm, nhiều hơn 12 điểm, toạ độ ngoài khung', () => {
    expect(errorOf('convex-hull', 'pts', '0 0\n5 5')).toMatch(/Cần từ 3 đến 12 điểm vì cần ít nhất 3 điểm/);
    const many = Array.from({ length: 13 }, (_, i) => `${i} ${(i * 7) % 11}`).join('\n');
    expect(errorOf('convex-hull', 'pts', many)).toMatch(/em đang nhập 13 điểm/);
    expect(errorOf('convex-hull', 'pts', '0 0\n15 0\n7 9')).toMatch(
      /x = 15 nằm ngoài khoảng cho phép từ 0 đến 14\. Vì khung hình chỉ rộng 15 ô lưới/,
    );
    expect(errorOf('convex-hull', 'pts', '0 0\n14 0\n7 11')).toMatch(/y = 11 nằm ngoài khoảng cho phép từ 0 đến 10/);
    expect(errorOf('convex-hull', 'pts', '0 0\n14 0\n7')).toMatch(/điểm/);
  });
});

describe('các chỗ chỉnh chữ theo review', () => {
  it('strings-basic: dấu câu được giải thích riêng, không gọi là chữ có dấu', () => {
    expect(errorOf('strings-basic', 's', 'a,b')).toMatch(
      /Ký tự thứ 2 \(","\) không dùng được.*dấu câu thì có trong bảng mã nhưng mô phỏng không nhận để bảng gọn/,
    );
    expect(specOf('strings-basic').fields[0].hint).toContain('dấu cách ở giữa');
  });

  it('backtracking: không nói "0 lựa chọn bị cắt" khi n = 1', () => {
    expect(last(run('backtracking', { n: '1' })).description).not.toContain('Có 0 lựa chọn');
    expect(last(run('backtracking', { n: '4' })).description).toMatch(/Có \d+ lựa chọn bị cắt ngay/);
  });

  it('loop-patterns: số đầu âm thì nhiễu không phải một phép so sánh sai hiển nhiên', () => {
    const choices = run('loop-patterns', { a: '-1' }).flatMap((s) => s.predict?.choices ?? []);
    expect(choices).toContain('0, vì mn đã có giá trị 0 từ trước');
    expect(choices).not.toContain('0, vì -1 < 0 sai');
  });

  it('convex-hull-trick: hai đường bằng nhau tại x thì nói "không cao hơn"', () => {
    const text = story(run('convex-hull-trick', { a: '5 1 9', c: '10' }));
    expect(text).toContain('không cao hơn L0 với mọi x ≥ 6');
    expect(text).not.toContain('luôn thấp hơn L0 với mọi x ≥ 6');
  });

  it('recursion: n bằng mẫu thì trace giữ nguyên, khác mẫu thì bước đầu báo phần của em', () => {
    expect(run('recursion', { n: '3' })[0].description).not.toContain('của em bắt đầu');
    expect(run('recursion', { n: '2' })[0].description).toMatch(/của em bắt đầu từ bước \d+\.$/);
  });
});
