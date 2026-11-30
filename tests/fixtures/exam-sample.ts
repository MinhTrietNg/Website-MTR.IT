import type { ExamProblem } from '@/content/practice-types';

/** Bài mẫu đúng kiểu ExamProblem, dùng cho test trang bài thi. */
export const examSample: ExamProblem = {
  id: 'mau-tong-doan',
  title: 'Tổng đoạn con',
  contest: { kind: 'hsg9', region: 'Hà Nội', year: 2024 },
  source: { url: 'https://example.org/de-mau', license: 'viet-lai' },
  statement: [
    { type: 'p', text: 'Cho dãy $a$ gồm $n$ số và $q$ truy vấn tổng đoạn $[l, r]$.' },
  ],
  limits: { timeMs: 1000, memoryMb: 256 },
  submit: [{ oj: 'VNOJ', url: 'https://oj.vnoi.info/problem/mau' }],
  verification: 'doi-chieu-trau',
  prerequisites: [],
  subtasks: [
    {
      id: 'st1',
      points: 40,
      constraints: '$n, q \\le 1000$',
      targetComplexity: 'O(nq)',
      ladder: {
        hints: ['Duyệt từng truy vấn và cộng trực tiếp.'],
        keyIdea: 'Hai vòng lặp lồng nhau là đủ.',
        pitfalls: ['Tổng có thể vượt `int`.'],
      },
      solution: {
        code: 'int main() {\n  long long s = 0;\n  for (int i = l; i <= r; i++) s += a[i];\n}\n',
        complexity: 'O(nq)',
      },
      patterns: ['trâu'],
    },
    {
      id: 'st2',
      points: 60,
      constraints: '$n, q \\le 10^5$',
      targetComplexity: 'O(n + q)',
      ladder: {
        hints: ['Tính trước một mảng phụ.', 'Tổng đoạn bằng hiệu hai tổng tiền tố.'],
        predict: {
          prompt: 'Tổng đoạn $[l, r]$ bằng?',
          choices: ['$p_r - p_{l-1}$', '$p_r - p_l$'],
          answer: 0,
          explain: 'Phải trừ phần trước $l$.',
        },
        keyIdea: 'Mảng tiền tố $p$.',
        pitfalls: [],
      },
      solution: {
        code: 'int main() {\n  long long s = 0;\n  s = p[r] - p[l - 1];\n}\n',
        diffFrom: 'st1',
        complexity: 'O(n + q)',
      },
      visualization: 'prefix-sum',
      patterns: ['tiền tố'],
    },
  ],
  strategy: {
    steps: [
      { subtask: 'st1', minutes: 10 },
      { subtask: 'st2', minutes: 20 },
    ],
    expectedPoints: 100,
    note: 'Làm trâu trước để có bộ đối chiếu.',
  },
};
