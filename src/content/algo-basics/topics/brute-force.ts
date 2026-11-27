import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'brute-force',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Vét cạn** là thử hết mọi khả năng rồi chọn cái đúng. **Mô phỏng** là làm y hệt từng bước đề mô tả. Hai cách này dễ viết, ít sai, và thường đủ ăn các subtask nhỏ.',
        },
        {
          type: 'p',
          text: 'Ví dụ: đếm bộ ba `i < j < k` có `a[i] + a[j] + a[k] = S`. Ta dùng ba vòng lặp thử mọi bộ ba, `O(n^3)`, chạy tốt khi `n ≤ 300`. Với `a = [1, 2, 3, 4, 0]`, `S = 6` có 2 bộ ba: `1 + 2 + 3` và `2 + 4 + 0`.',
        },
        {
          type: 'p',
          text: 'Một nhận xét toán học thường bỏ được một vòng lặp. Ví dụ, đếm cặp `i < j` có `a[i] = a[j]`: thay vì thử mọi cặp, ta đếm mỗi giá trị xuất hiện `c` lần rồi cộng `c · (c − 1) / 2`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Cần duyệt', 'Cách viết', 'Độ phức tạp'],
          rows: [
            ['Mọi cặp', '`for i`, `for j = i + 1`', '`O(n^2)`'],
            ['Mọi bộ ba', 'thêm `for k = j + 1`', '`O(n^3)`'],
            ['Mọi đoạn con `[l, r]`', '`for l`, `for r = l`, cộng dồn tổng khi `r` tăng', '`O(n^2)`'],
            ['Mô phỏng theo ngày', 'tăng ngày, hết tháng thì sang tháng mới', 'số ngày cần đi qua'],
          ],
        },
        {
          type: 'p',
          text: '**Stress test** dùng lời giải trâu để bắt lỗi lời giải chính. Các bước:',
        },
        {
          type: 'steps',
          items: [
            'Viết lời giải trâu (vét cạn, chắc chắn đúng) và lời giải chính (nhanh).',
            'Viết bộ sinh test ngẫu nhiên, **nhỏ** (ví dụ `n ≤ 8`, giá trị `0..3`) để dễ soi khi sai.',
            'Lặp nhiều lần: sinh test, chạy cả hai, so kết quả.',
            'Gặp test khác nhau thì in test đó ra, tự chạy tay để tìm lỗi.',
          ],
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Luôn có điểm lót',
          text: 'Chưa nghĩ ra lời giải tốt thì nộp vét cạn trước để lấy điểm subtask nhỏ. Lời giải đó sau này lại dùng làm lời giải trâu cho stress test.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Khi mô phỏng, hay sai ở **biên**: năm nhuận (chia hết cho 400, hoặc chia hết cho 4 mà không chia hết cho 100), chỉ số đầu/cuối mảng, đếm thừa hay thiếu một bước. Đọc kỹ đề và chạy tay ví dụ mẫu.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Vét cạn: đếm bộ ba có tổng bằng S',
      source: `// Input: n S, sau đó n số nguyên a[1..n] (n <= 300)
// Output: số bộ ba i < j < k có a[i] + a[j] + a[k] = S
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long S;
    cin >> n >> S;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    long long cnt = 0;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)      // j bắt đầu từ i + 1: không đếm trùng
            for (int k = j + 1; k < n; k++)
                if (a[i] + a[j] + a[k] == S) cnt++;
    cout << cnt << "\\n";
    return 0;
}
`,
      explain:
        'Ba vòng lặp lồng nhau nên `O(n^3)`. Cho chỉ số sau bắt đầu từ chỉ số trước cộng 1 để mỗi bộ ba chỉ được đếm một lần.',
    },
    {
      title: 'Stress test: so lời giải trâu với lời giải chính',
      source: `// Input: T = số test ngẫu nhiên cần thử
// Output: "OK" nếu mọi test khớp, ngược lại in test sai đầu tiên
#include <bits/stdc++.h>
using namespace std;

// Bài toán: đếm số cặp i < j có a[i] == a[j], với 0 <= a[i] <= 1000
long long brute(const vector<int>& a) {          // lời giải trâu O(n^2)
    long long res = 0;
    for (size_t i = 0; i < a.size(); i++)
        for (size_t j = i + 1; j < a.size(); j++)
            if (a[i] == a[j]) res++;
    return res;
}

long long solve(const vector<int>& a) {          // lời giải chính O(n)
    vector<long long> cnt(1001, 0);
    for (int x : a) cnt[x]++;
    long long res = 0;
    for (long long c : cnt) res += c * (c - 1) / 2; // chọn 2 trong c số bằng nhau
    return res;
}

mt19937 rng(12345);
int rnd(int l, int r) { return uniform_int_distribution<int>(l, r)(rng); }

int main() {
    int T;
    cin >> T;
    for (int t = 1; t <= T; t++) {
        int n = rnd(1, 8);                // test nhỏ để dễ soi khi sai
        vector<int> a(n);
        for (int &x : a) x = rnd(0, 3);   // giá trị nhỏ để hay bị trùng
        long long b = brute(a), s = solve(a);
        if (b != s) {
            cout << "WRONG at test " << t << "\\n" << n << "\\n";
            for (int x : a) cout << x << " ";
            cout << "\\nbrute = " << b << ", solve = " << s << "\\n";
            return 0;
        }
    }
    cout << "OK " << T << " tests\\n";
    return 0;
}
`,
      explain:
        'Bộ sinh test, lời giải trâu, lời giải chính và vòng so sánh nằm chung một file nên chạy ngay được. Dùng `mt19937` với seed cố định để test sai luôn tái hiện được.',
    },
  ],
};

export default content;
