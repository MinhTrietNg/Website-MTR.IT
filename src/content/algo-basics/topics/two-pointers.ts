import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'two-pointers',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Kỹ thuật **hai con trỏ** dùng hai chỉ số $l$ và $r$ cùng di chuyển trên mảng và không bao giờ lùi lại. Mỗi con trỏ đi tối đa $n$ bước, nên tổng số bước chỉ là $O(n)$. Thử mọi cặp $(l, r)$ thì mất $O(n^2)$.',
        },
        {
          type: 'list',
          items: [
            '**Cùng chiều (cửa sổ trượt)**: $r$ mở rộng cửa sổ sang phải, $l$ thu hẹp cửa sổ từ bên trái khi cửa sổ không còn thỏa điều kiện. Cách này dùng được khi điều kiện đơn điệu, tức một đoạn thỏa điều kiện thì mọi đoạn con bên trong nó cũng thỏa.',
            '**Ngược chiều**: trên mảng đã sắp xếp, $l$ bắt đầu ở đầu mảng, $r$ ở cuối mảng. Hai con trỏ tiến lại gần nhau để tìm cặp có tổng bằng $X$.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ: mảng số dương $a = [2, 1, 3, 2, 1, 4]$, tìm đoạn dài nhất có tổng không vượt quá $S = 6$. Đáp án là 3, chẳng hạn đoạn gồm 2, 1, 3.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Kiểu cửa sổ trượt làm theo ba bước:',
        },
        {
          type: 'steps',
          items: [
            'Bắt đầu với `l = 0` và `sum = 0`. Cho $r$ chạy từ 0 đến $n - 1$, mỗi bước cộng $a[r]$ vào `sum`.',
            'Khi `sum > S`, trừ $a[l]$ khỏi `sum` rồi tăng $l$. Sau vòng này, đoạn $[l, r]$ thỏa điều kiện và là đoạn dài nhất kết thúc tại $r$.',
            'Cập nhật đáp án bằng độ dài đoạn $r - l + 1$.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới chạy tay ví dụ ở phần Ý tưởng, với $S = 6$.',
        },
        {
          type: 'table',
          headers: ['$r$', '$a[r]$', '`sum` sau khi cộng', 'Thu hẹp', 'Cửa sổ $[l, r]$', 'Độ dài'],
          rows: [
            ['0', '2', '2', '—', '$[0, 0]$', '1'],
            ['1', '1', '3', '—', '$[0, 1]$', '2'],
            ['2', '3', '6', '—', '$[0, 2]$', '3'],
            ['3', '2', '8', 'Bỏ $a[0]$, tổng còn 6', '$[1, 3]$', '3'],
            ['4', '1', '7', 'Bỏ $a[1]$, tổng còn 6', '$[2, 4]$', '3'],
            ['5', '4', '10', 'Bỏ $a[2]$ và $a[3]$, tổng còn 5', '$[4, 5]$', '2'],
          ],
        },
        {
          type: 'p',
          text: 'Vì sao $O(n)$? Con trỏ $r$ tăng đúng $n$ lần, còn $l$ chỉ tăng và không vượt quá $n$. Vì vậy vòng `while` bên trong chạy tổng cộng tối đa $n$ lần cho cả chương trình.',
        },
        {
          type: 'p',
          text: 'Kiểu ngược chiều chạy trên mảng đã sắp xếp: nếu $a[l] + a[r] < X$ thì tăng $l$, nếu lớn hơn $X$ thì giảm $r$, nếu bằng $X$ thì đã tìm được cặp.',
        },
      ],
    },
    {
      heading: 'Đọc mô phỏng',
      blocks: [
        {
          type: 'p',
          text: 'Tab Mô phỏng chỉ minh họa kiểu cửa sổ trượt cùng chiều, trong đó cả $l$ và $r$ cùng đi sang phải. Mảng ở đây dài hơn để cửa sổ co lại nhiều lần: `a = [2, 1, 3, 2, 4, 1, 1, 3, 2, 1]` và `S = 7`. Giống phần lý thuyết, `sum` là tổng đoạn $[l, r]$. Mô phỏng có thêm `best` là độ dài đoạn dài nhất tìm được tới lúc đó.',
        },
        {
          type: 'p',
          text: 'Kiểu hai con trỏ ngược chiều, tìm cặp có tổng $X$ trên mảng đã sắp xếp, chưa có mô phỏng. Em hãy tự chạy tay theo phần Thuật toán. Hai kiểu có chung một điểm: mỗi con trỏ chỉ đi một chiều, không bao giờ lùi, nên tổng số bước là $O(n)$.',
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
          text: 'Đề hỏi về đoạn con liên tiếp với điều kiện đơn điệu thì nghĩ tới cửa sổ trượt. Ví dụ: tổng không vượt quá $S$ khi mọi số không âm, hay số giá trị khác nhau không vượt quá $k$. Đề hỏi về cặp phần tử trên mảng đã sắp xếp thì nghĩ tới hai con trỏ ngược chiều.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Cửa sổ trượt theo tổng **sai khi mảng có số âm**, vì thêm phần tử có thể làm tổng giảm. Khi đó dùng mảng cộng dồn. Hai con trỏ ngược chiều bắt buộc mảng phải được sắp xếp trước.',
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
      explain: 'Mỗi phần tử vào và ra khỏi cửa sổ tối đa một lần, nên độ phức tạp là $O(n)$. Khi $a[r] > S$, vòng `while` làm cửa sổ rỗng với $l = r + 1$, và độ dài 0 vẫn là kết quả đúng.',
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
      explain: 'Sắp xếp tốn $O(n \\log n)$. Phần tìm chỉ tốn $O(n)$ vì mỗi bước $l$ tăng hoặc $r$ giảm. Điều kiện $l < r$ của vòng lặp đảm bảo không lấy một phần tử hai lần.',
    },
  ],
};

export default content;
