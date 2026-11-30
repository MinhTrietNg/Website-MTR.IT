import { describe, expect, it } from 'vitest';
import { getOrderedTopics, getRoadmap } from '@/content';
import {
  EMPTY_FORM,
  PROFILE_KEY,
  PROFILE_VERSION,
  buildDiagnostic,
  diagnosticLevel,
  formatSnippet,
  getDiagnosticQuestions,
  nextTopic,
  splitPrompt,
  parseProfile,
  profileToForm,
  readProfile,
  scoreDiagnostic,
  serializeProfile,
  suggestKnown,
  validateForm,
  writeProfile,
  type DiagnosticQuestion,
  type LearnerProfile,
  type ProfileForm,
} from '@/lib/learnerProfile';

const questions = getDiagnosticQuestions();

const GOOD_FORM: ProfileForm = {
  exam: 'hsg9',
  grade: '9',
  weeks: '12',
  hoursPerWeek: '6',
  pace: 'vua',
  known: ['algo-basics/complexity', 'cpp-basics/hello-cpp'],
};

const PROFILE: LearnerProfile = {
  exam: 'hsg12',
  grade: 10,
  weeks: 20,
  hoursPerWeek: 8,
  known: ['cpp-basics/hello-cpp'],
  pace: 'nhanh',
  diagnostic: { answers: [0, 1, null], score: 2, level: 2, at: '2026-11-30T00:00:00.000Z' },
};

/** Đáp án đúng ở các câu có chỉ số trong `right`, còn lại chọn sai. */
function answersFor(right: (i: number) => boolean): (number | null)[] {
  return questions.map((q, i) => (right(i) ? q.answer : (q.answer + 1) % 4));
}

/** Câu giả chỉ có mức, để thử hàm tính mức. */
const qs = (...levels: number[]) => levels.map((level) => ({ level }));

describe('kiểm hợp lệ biểu mẫu', () => {
  it('biểu mẫu đúng cho ra hồ sơ, chủ đề đã học xếp theo thứ tự học', () => {
    const { errors, value } = validateForm(GOOD_FORM);
    expect(errors).toEqual({});
    expect(value).toEqual({
      exam: 'hsg9',
      grade: 9,
      weeks: 12,
      hoursPerWeek: 6,
      pace: 'vua',
      known: ['cpp-basics/hello-cpp', 'algo-basics/complexity'],
    });
  });

  it('biểu mẫu trống báo lỗi ở cả năm ô bắt buộc', () => {
    const { errors, value } = validateForm(EMPTY_FORM);
    expect(value).toBeUndefined();
    expect(Object.keys(errors).sort()).toEqual(
      ['exam', 'grade', 'hoursPerWeek', 'pace', 'weeks'].sort(),
    );
    for (const msg of Object.values(errors)) expect(msg?.length).toBeGreaterThan(5);
  });

  it('bắt ngoài khoảng, số lẻ, chữ và lớp không hợp kỳ thi', () => {
    const bad = (patch: Partial<ProfileForm>) =>
      validateForm({ ...GOOD_FORM, ...patch }).errors;
    expect(bad({ grade: '5' }).grade).toBeDefined();
    expect(bad({ grade: '10' }).grade).toMatch(/lớp 9/);
    expect(bad({ exam: 'voi', grade: '10' }).grade).toBeUndefined();
    expect(bad({ weeks: '0' }).weeks).toBeDefined();
    expect(bad({ weeks: '2.5' }).weeks).toBeDefined();
    expect(bad({ weeks: 'mười' }).weeks).toBeDefined();
    expect(bad({ weeks: '104' }).weeks).toBeUndefined();
    expect(bad({ weeks: '105' }).weeks).toBeDefined();
    expect(bad({ hoursPerWeek: '1,5' }).hoursPerWeek).toBeUndefined();
    expect(bad({ hoursPerWeek: '41' }).hoursPerWeek).toBeDefined();
    expect(bad({ hoursPerWeek: '-3' }).hoursPerWeek).toBeDefined();
    expect(bad({ exam: 'ioi' }).exam).toBeDefined();
    expect(bad({ pace: 'rat-nhanh' }).pace).toBeDefined();
    expect(bad({ known: ['cpp-basics/khong-co'] }).known).toMatch(/khong-co/);
  });

  it('điền lại biểu mẫu từ hồ sơ rồi kiểm lại vẫn ra hồ sơ cũ', () => {
    const { diagnostic: _d, ...base } = PROFILE;
    expect(validateForm(profileToForm(base)).value).toEqual(base);
  });
});

describe('chấm mức bài chẩn đoán', () => {
  it('đúng hết thì 10 điểm, mức 5; sai hết thì mức 0', () => {
    const all = scoreDiagnostic(questions, answersFor(() => true));
    expect(all).toMatchObject({ score: 10, level: 5 });
    const none = scoreDiagnostic(questions, answersFor(() => false));
    expect(none).toMatchObject({ score: 0, level: 0 });
  });

  it('"chưa học" (null) và câu thiếu tính sai', () => {
    const r = scoreDiagnostic(questions, [questions[0].answer, null]);
    expect(r.correct.slice(0, 3)).toEqual([true, false, false]);
    expect(r.score).toBe(1);
    expect(r.level).toBe(1);
  });

  it('đúng đúng 2/3 thì đạt, dưới 2/3 thì không', () => {
    // Mức 3 có ba câu: đúng 2 là đạt, đúng 1 là không (mức 4 có câu nên dừng ở 3).
    expect(diagnosticLevel(qs(3, 3, 3, 4), [true, true, false, false])).toBe(3);
    expect(diagnosticLevel(qs(3, 3, 3, 4), [true, false, false, true])).toBe(2);
    // Mức có hai câu: 1/2 < 2/3 nên phải đúng cả hai.
    expect(diagnosticLevel(qs(1, 2, 2), [true, true, false])).toBe(1);
    expect(diagnosticLevel(qs(1, 2, 2), [true, true, true])).toBe(5);
  });

  it('trượt một mức thấp thì dừng, dù các mức cao đúng hết', () => {
    const right = new Set([0, 3, 4, 5, 6, 7, 8, 9]); // sai cả hai câu mức 2
    const r = scoreDiagnostic(questions, answersFor((i) => right.has(i)));
    expect(r.score).toBe(8);
    expect(r.level).toBe(1);
  });

  it('sai câu mức 1 thì mức 0 dù đúng mọi câu khác', () => {
    const r = scoreDiagnostic(questions, answersFor((i) => i !== 0));
    expect(r).toMatchObject({ score: 9, level: 0 });
  });

  it('mức không có câu nào không chặn mức sau', () => {
    expect(diagnosticLevel(qs(1, 3), [true, true])).toBe(5);
    expect(diagnosticLevel([], [])).toBe(5);
  });

  it('gói kết quả đủ 10 câu, ghi thời điểm', () => {
    const d = buildDiagnostic(questions, [0], new Date('2026-11-30T08:00:00Z'));
    expect(d.answers).toHaveLength(10);
    expect(d.answers.slice(1).every((a) => a === null)).toBe(true);
    expect(d.at).toBe('2026-11-30T08:00:00.000Z');
  });
});

describe('gợi ý danh sách "đã vững"', () => {
  it('lấy chủ đề câu đúng cộng chủ đề nhập môn đứng trước', () => {
    const answers = answersFor((i) => i < 6); // đúng hết mức 1-3
    const { level } = scoreDiagnostic(questions, answers);
    expect(level).toBe(3);
    const known = suggestKnown(questions, answers, level);
    for (const q of questions.slice(0, 6)) expect(known).toContain(`${q.subject}/${q.topic}`);
    expect(known).toContain('cpp-basics/hello-cpp');
    expect(known.some((k) => k.startsWith('graph/'))).toBe(false);
    // Mọi chủ đề thêm vào đều đứng trước một câu đúng và không khó hơn mức câu đó.
    const byQ = new Map<string, DiagnosticQuestion[]>();
    for (const q of questions.slice(0, 6)) {
      byQ.set(q.subject, [...(byQ.get(q.subject) ?? []), q]);
    }
    for (const k of known) {
      const [s, t] = k.split('/');
      const ordered = getOrderedTopics(s);
      const idx = ordered.findIndex((x) => x.id === t);
      const ok = (byQ.get(s) ?? []).some(
        (q) =>
          q.topic === t ||
          (idx < ordered.findIndex((x) => x.id === q.topic) &&
            ordered[idx].difficulty <= q.level),
      );
      expect(ok, k).toBe(true);
    }
  });

  it('câu đúng vượt mức (đoán may) chỉ thêm đúng chủ đề đó', () => {
    const answers = answersFor((i) => i === 9);
    const { level } = scoreDiagnostic(questions, answers);
    expect(level).toBe(0);
    expect(suggestKnown(questions, answers, level)).toEqual([
      `${questions[9].subject}/${questions[9].topic}`,
    ]);
  });

  it('không đúng câu nào thì danh sách rỗng', () => {
    expect(suggestKnown(questions, answersFor(() => false), 0)).toEqual([]);
  });
});

describe('tách đề và bài học tiếp theo', () => {
  it('code nhiều lệnh tách thành khối, xuống dòng và thụt lề theo khối', () => {
    const parts = splitPrompt(
      'Đoạn `int a[2] = {1, 2}; while (l < r) { l++; } cout << l;` in ra gì với `n`?',
    );
    expect(parts).toEqual([
      { kind: 'text', text: 'Đoạn' },
      {
        kind: 'code',
        code: 'int a[2] = {1, 2};\nwhile (l < r) {\n  l++;\n}\ncout << l;',
      },
      { kind: 'text', text: 'in ra gì với `n`?' },
    ]);
  });

  it('code ngắn và dấu ; trong ngoặc tròn giữ nguyên', () => {
    expect(splitPrompt('Mảng `a[5]` và $n$.')).toEqual([
      { kind: 'text', text: 'Mảng `a[5]` và $n$.' },
    ]);
    expect(formatSnippet('for (int i = 0; i < n; i++) s += i;')).toBe(
      'for (int i = 0; i < n; i++) s += i;',
    );
  });

  it('mọi đề chẩn đoán tách xong vẫn giữ đủ nội dung', () => {
    for (const q of questions) {
      const flat = splitPrompt(q.prompt)
        .map((p) => (p.kind === 'text' ? p.text : p.code))
        .join('')
        .replace(/[\s`]/g, '');
      expect(flat, q.id).toBe(q.prompt.replace(/[\s`]/g, ''));
    }
  });

  it('học tiếp: chủ đề đầu tiên chưa vững, bỏ chủ đề vượt tầm kỳ thi', () => {
    const first = getOrderedTopics('cpp-basics')[0];
    expect(nextTopic({ exam: 'hsg9', known: [] })).toMatchObject({
      subjectId: 'cpp-basics',
      topicId: first.id,
    });
    const n = nextTopic({ exam: 'hsg9', known: [`cpp-basics/${first.id}`] });
    expect(n?.topicId).not.toBe(first.id);
    const t = getRoadmap(n?.subjectId ?? '').topics.find((x) => x.id === n?.topicId);
    expect(t?.level ?? 'thcs').toBe('thcs');
  });
});

describe('đọc/ghi localStorage', () => {
  function memoryStore() {
    const data = new Map<string, string>();
    return {
      data,
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
  }

  it('ghi rồi đọc lại đúng hồ sơ, có version', () => {
    const store = memoryStore();
    expect(writeProfile(PROFILE, store)).toBe(true);
    expect(JSON.parse(store.data.get(PROFILE_KEY) ?? '{}').version).toBe(PROFILE_VERSION);
    expect(readProfile(store)).toEqual(PROFILE);
  });

  it('bản lưu hỏng, sai version hay sai dạng không ném lỗi, trả null', () => {
    const cases = [
      '{hỏng',
      'null',
      '42',
      JSON.stringify(PROFILE),
      JSON.stringify({ version: 99, profile: PROFILE }),
      JSON.stringify({ version: PROFILE_VERSION, profile: { ...PROFILE, grade: 'chín' } }),
      JSON.stringify({ version: PROFILE_VERSION, profile: { ...PROFILE, pace: 'bay' } }),
    ];
    for (const raw of cases) expect(parseProfile(raw), raw).toBeNull();
    expect(parseProfile(null)).toBeNull();
  });

  it('bỏ chủ đề lạ và kết quả chẩn đoán hỏng, giữ phần còn lại', () => {
    const raw = JSON.stringify({
      version: PROFILE_VERSION,
      profile: {
        ...PROFILE,
        known: ['cpp-basics/hello-cpp', 'x/y', 3],
        diagnostic: { answers: 'abc', score: 1, level: 9, at: 1 },
      },
    });
    const p = parseProfile(raw);
    expect(p?.known).toEqual(['cpp-basics/hello-cpp']);
    expect(p?.diagnostic).toBeUndefined();
  });

  it('kho ném lỗi hoặc không có kho thì không vỡ', () => {
    const throwing = {
      getItem: () => {
        throw new Error('bị chặn');
      },
      setItem: () => {
        throw new Error('hết chỗ');
      },
      removeItem: () => {
        throw new Error('bị chặn');
      },
    };
    expect(readProfile(throwing)).toBeNull();
    expect(writeProfile(PROFILE, throwing)).toBe(false);
    expect(readProfile(null)).toBeNull();
    expect(writeProfile(PROFILE, null)).toBe(false);
    expect(serializeProfile(PROFILE)).toContain('"version":1');
  });
});
