import { describe, expect, it } from 'vitest';
import type { QuizQuestion } from '@/content/practice-types';
import {
  checkQuestion,
  choiceStatus,
  initialQuizState,
  isFinished,
  nextQuestion,
  pickTopicQuestions,
  quizScore,
  readQuizResult,
  saveQuizResult,
  selectChoice,
  type QuizStoreLike,
} from '@/lib/quiz';
import { LocalStore, MemoryStorage } from '@/lib/store';

const Q: QuizQuestion[] = [
  { prompt: 'Một cộng một?', choices: ['1', '2', '3'], answer: 1, explain: 'Là 2.' },
  { prompt: '$2^3$?', choices: ['6', '8'], answer: 1, explain: '$2^3 = 8$.' },
  { prompt: '`a[0]`?', choices: ['x', 'y', 'z'], answer: 0, explain: 'x.' },
];

describe('pickTopicQuestions', () => {
  const file = {
    quizzes: [
      { topic: 'a', questions: Q },
      {
        topic: 'b',
        questions: [
          Q[0],
          { prompt: 'hỏng', choices: ['1'], answer: 0, explain: '' },
          { prompt: 'lệch', choices: ['1', '2'], answer: 5, explain: '' },
          null,
        ],
      },
    ],
  };

  it('lấy đúng chủ đề, giữ thứ tự', () => {
    expect(pickTopicQuestions(file, 'a')).toEqual(Q);
  });

  it('bỏ câu hỏng', () => {
    expect(pickTopicQuestions(file, 'b')).toEqual([Q[0]]);
  });

  it('thiếu tệp hoặc thiếu chủ đề thì rỗng', () => {
    expect(pickTopicQuestions(null, 'a')).toEqual([]);
    expect(pickTopicQuestions({}, 'a')).toEqual([]);
    expect(pickTopicQuestions({ quizzes: 'x' }, 'a')).toEqual([]);
    expect(pickTopicQuestions(file, 'khong-co')).toEqual([]);
  });
});

describe('trạng thái làm bài', () => {
  it('khởi tạo theo số câu', () => {
    const s = initialQuizState(3);
    expect(s).toEqual({
      selected: [null, null, null],
      checked: [false, false, false],
      current: 0,
    });
    expect(isFinished(initialQuizState(0))).toBe(false);
  });

  it('chưa chọn thì không chấm được', () => {
    const s = initialQuizState(3);
    expect(checkQuestion(s, 0)).toBe(s);
  });

  it('chấm xong thì khóa lựa chọn', () => {
    let s = selectChoice(initialQuizState(3), 0, 2);
    s = checkQuestion(s, 0);
    expect(s.checked[0]).toBe(true);
    expect(selectChoice(s, 0, 1)).toBe(s);
    expect(checkQuestion(s, 0)).toBe(s);
  });

  it('sang câu tiếp dừng ở câu cuối', () => {
    let s = initialQuizState(2);
    s = nextQuestion(nextQuestion(nextQuestion(s)));
    expect(s.current).toBe(1);
  });

  it('trạng thái lựa chọn trước và sau khi chấm', () => {
    let s = selectChoice(initialQuizState(3), 0, 2);
    expect(choiceStatus(Q[0]!, s, 0, 2)).toBe('selected');
    expect(choiceStatus(Q[0]!, s, 0, 1)).toBe('idle');
    s = checkQuestion(s, 0);
    expect(choiceStatus(Q[0]!, s, 0, 2)).toBe('wrong');
    expect(choiceStatus(Q[0]!, s, 0, 1)).toBe('answer');
    expect(choiceStatus(Q[0]!, s, 0, 0)).toBe('idle');
    s = checkQuestion(selectChoice(s, 1, 1), 1);
    expect(choiceStatus(Q[1]!, s, 1, 1)).toBe('correct');
  });
});

describe('chấm điểm', () => {
  it('chỉ tính câu đã chấm', () => {
    let s = selectChoice(initialQuizState(3), 0, 1);
    s = selectChoice(s, 1, 1);
    s = checkQuestion(s, 0);
    expect(quizScore(Q, s)).toEqual({ correct: 1, total: 3 });
  });

  it('làm hết: đúng 2/3', () => {
    let s = initialQuizState(3);
    [1, 0, 0].forEach((c, i) => {
      s = checkQuestion(selectChoice(s, i, c), i);
    });
    expect(isFinished(s)).toBe(true);
    expect(quizScore(Q, s)).toEqual({ correct: 2, total: 3 });
  });
});

describe('lưu kết quả', () => {
  const attempt = { subjectId: 'dp', topicId: 'dp-intro', correct: 2, total: 3 };

  it('ghi rồi đọc lại, cộng dồn số lần làm', () => {
    const store = new LocalStore({ storage: new MemoryStorage(), clientId: 'c1' });
    expect(readQuizResult(store, 'dp', 'dp-intro')).toBeNull();
    saveQuizResult(store, attempt, 1000);
    const r = saveQuizResult(store, { ...attempt, correct: 3 }, 2000);
    expect(r).toMatchObject({ correct: 3, total: 3, attempts: 2, lastAttemptAt: 2000 });
    expect(readQuizResult(store, 'dp', 'dp-intro')).toEqual(r);
  });

  it('kho lỗi không ném ra ngoài', () => {
    const broken: QuizStoreLike = {
      get: () => {
        throw new Error('đọc lỗi');
      },
      put: () => {
        throw new Error('ghi lỗi');
      },
    };
    expect(readQuizResult(broken, 'dp', 'x')).toBeNull();
    expect(saveQuizResult(broken, attempt, 5)).toMatchObject({ correct: 2, attempts: 1 });
    expect(readQuizResult(null, 'dp', 'x')).toBeNull();
    expect(saveQuizResult(null, attempt, 5)).toBeNull();
  });
});
