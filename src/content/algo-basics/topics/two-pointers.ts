import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'two-pointers',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Hai con trỏ là dùng hai chỉ số `l`, `r` cùng di chuyển trên mảng, **không bao giờ lùi lại**. Vì mỗi con trỏ đi tối đa `n` bước, tổng số bước chỉ là `O(n)` thay vì thử mọi cặp `O(n^2)`.',
        },
        {
          type: 'list',
          items: [
            '**Cùng chiều (cửa sổ trượt):** `r` mở rộng cửa sổ sang phải, `l` thu hẹp từ trái khi cửa sổ vi phạm điều kiện. Dùng khi điều kiện đơn điệu: đoạn đã "tốt" thì mọi đoạn con bên trong cũng tốt.',
            '**Ngược chiều:** trên mảng đã sắp xếp, `l` ở đầu, `r` ở cuối, tiến lại gần nhau để tìm cặp có tổng bằng `X`.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: mảng số dương `a = [2, 1, 3, 2, 1, 4]`, tìm đoạn dài nhất có tổng `<= 6`. Đáp án là 3 (chẳng hạn `[2, 1, 3]`).',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Cửa sổ trượt: `l = 0`, `sum = 0`. Với mỗi `r` từ 0 đến `n-1`: cộng `a[r]` vào `sum`.',
            'Khi `sum > S`: trừ `a[l]` rồi tăng `l`. Sau vòng này đoạn `[l, r]` hợp lệ và là đoạn dài nhất kết thúc tại `r`.',
            'Cập nhật đáp án bằng `r - l + 1`.',
            'Ngược chiều (mảng đã sắp): nếu `a[l] + a[r] < X` thì tăng `l`; nếu lớn hơn thì giảm `r`; bằng thì tìm được cặp.',
            'Vì sao `O(n)`: `r` tăng đúng `n` lần, `l` chỉ tăng và không vượt quá `n`, nên vòng `while` bên trong tổng cộng chạy tối đa `n` lần cho cả chương trình.',
          ],
        },
        {
          type: 'table',
          headers: ['r', 'a[r]', 'sum sau khi cộng', 'Thu hẹp', 'Cửa sổ [l, r]', 'Độ dài'],
          rows: [
            ['0', '2', '2', '—', '[0, 0]', '1'],
            ['1', '1', '3', '—', '[0, 1]', '2'],
            ['2', '3', '6', '—', '[0, 2]', '3'],
            ['3', '2', '8', 'bỏ a[0], sum = 6', '[1, 3]', '3'],
            ['4', '1', '7', 'bỏ a[1], sum = 6', '[2, 4]', '3'],
            ['5', '4', '10', 'bỏ a[2], a[3], sum = 5', '[4, 5]', '2'],
          ],
        },
      ],
    },
    {
      heading: 'Đọc mô phỏng',
      blocks: [
        {
          type: 'p',
          text: 'Tab Mô phỏng chỉ minh hoạ kiểu **cửa sổ trượt cùng chiều** (cả `l` và `r` cùng đi sang phải) với mảng dài hơn để có nhiều lần co cửa sổ: `a = [2, 1, 3, 2, 4, 1, 1, 3, 2, 1]`, `S = 7`. Như phần lý thuyết, `sum` là tổng đoạn `[l, r]`; mô phỏng thêm `best` là độ dài đoạn dài nhất tìm được tới lúc đó.',
        },
        {
          type: 'p',
          text: 'Kiểu **hai con trỏ ngược chiều** (một con trỏ từ đầu, một từ cuối mảng đã sắp, tìm cặp có tổng `X`) chưa có mô phỏng; hãy tự chạy tay theo phần Thuật toán. Điểm chung của hai kiểu: mỗi con trỏ chỉ đi một chiều, không bao giờ lùi, nên tổng số bước là `O(n)`.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Dấu hiệu nhận biết',
          text: 'Hỏi về **đoạn con liên tiếp** và điều kiện đơn điệu (tổng không vượt `S` với số không âm, số phần tử khác nhau không vượt `k`, ...) thì nghĩ tới cửa sổ trượt. Hỏi về **cặp phần tử** trên mảng sắp xếp thì nghĩ tới hai con trỏ ngược chiều.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Cửa sổ trượt theo tổng **sai khi mảng có số âm**, vì thêm phần tử có thể làm tổng giảm; khi đó dùng mảng cộng dồn. Hai con trỏ ngược chiều bắt buộc mảng phải được sắp xếp trước.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Cửa sổ trượt: đoạn dài nhất có tổng không vượt S',
      source: `// Input: n S, dòng sau n số nguyên dương
// Output: độ dài đoạn con liên tiếp dài nhất có tổng <= S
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
    long long sum = 0;
    int l = 0, best = 0;
    for (int r = 0; r < n; r++) {
        sum += a[r];                 // mở rộng cửa sổ sang phải
        while (sum > S) sum -= a[l++]; // thu hẹp từ trái, l không bao giờ lùi
        best = max(best, r - l + 1);
    }
    cout << best << "\\n";
    return 0;
}
`,
      explain: 'Mỗi phần tử vào và ra khỏi cửa sổ tối đa một lần nên độ phức tạp `O(n)`. Khi `a[r] > S`, vòng while làm cửa sổ rỗng (`l = r + 1`), độ dài 0 vẫn đúng.',
    },
    {
      title: 'Hai con trỏ ngược chiều: tìm cặp có tổng bằng X',
      source: `// Input: n X, dòng sau n số nguyên
// Output: hai giá trị có tổng bằng X, hoặc -1 nếu không có
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long X;
    cin >> n >> X;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;
    sort(a.begin(), a.end()); // bắt buộc sắp xếp
    int l = 0, r = n - 1;
    while (l < r) {
        long long s = a[l] + a[r];
        if (s == X) {
            cout << a[l] << " " << a[r] << "\\n";
            return 0;
        }
        if (s < X) l++; // cần tổng lớn hơn
        else r--;       // cần tổng nhỏ hơn
    }
    cout << -1 << "\\n";
    return 0;
}
`,
      explain: 'Sau khi sắp xếp `O(n log n)`, phần tìm chỉ `O(n)` vì mỗi bước `l` tăng hoặc `r` giảm. Điều kiện `l < r` đảm bảo không lấy một phần tử hai lần.',
    },
  ],
};

export default content;
