import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'prefix-sums',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho mảng $a$ gồm $n$ số, đánh số từ 1, và nhiều câu hỏi dạng "tổng các số từ vị trí $l$ đến $r$ là bao nhiêu?". Nếu mỗi câu hỏi cộng lại từ đầu thì mất $O(n)$, quá chậm khi có $10^5$ câu hỏi.',
        },
        {
          type: 'p',
          text: 'Ta tính trước **tổng tiền tố** $\\mathit{pre}[i] = a[1] + a[2] + \\cdots + a[i]$, với $\\mathit{pre}[0] = 0$. Khi đó tổng của đoạn $a[l..r]$ chỉ cần một phép trừ:',
        },
        {
          type: 'math',
          tex: 'a[l] + \\cdots + a[r] = \\mathit{pre}[r] - \\mathit{pre}[l-1]',
          caption: 'Tổng một đoạn bằng hiệu hai tổng tiền tố',
        },
        {
          type: 'p',
          text: 'Chạy tay với mảng $a$ gồm 3, 1, 4, 1, 5. Mỗi ô $\\mathit{pre}[i]$ lấy ô ngay bên trái cộng thêm $a[i]$, ví dụ $\\mathit{pre}[3] = 4 + 4 = 8$:',
        },
        {
          type: 'table',
          headers: ['Mảng', '$i = 0$', '1', '2', '3', '4', '5'],
          rows: [
            ['$a[i]$', '—', '3', '1', '4', '1', '5'],
            ['$\\mathit{pre}[i]$', '0', '3', '4', '8', '9', '14'],
          ],
        },
        {
          type: 'p',
          text: 'Tổng đoạn $a[2..4]$ là $\\mathit{pre}[4] - \\mathit{pre}[1] = 9 - 3 = 6$, đúng bằng $1 + 4 + 1$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán $\\mathit{pre}[0] = 0$, rồi với $i$ từ 1 đến $n$ tính $\\mathit{pre}[i] = \\mathit{pre}[i-1] + a[i]$. Bước này mất $O(n)$.',
            'Với mỗi câu hỏi $[l, r]$, trả lời $\\mathit{pre}[r] - \\mathit{pre}[l-1]$ trong $O(1)$.',
          ],
        },
        {
          type: 'p',
          text: 'Bản hai chiều dùng $P[i][j]$ là tổng các ô của hình chữ nhật từ ô $(1, 1)$ đến ô $(i, j)$. Khi dựng, ô chung $P[i-1][j-1]$ bị cộng hai lần nên phải trừ đi một lần:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} P[i][j] &= a[i][j] + P[i-1][j] \\\\ &\\quad + P[i][j-1] - P[i-1][j-1] \\end{aligned}',
          caption: 'Dựng mảng cộng dồn hai chiều',
        },
        {
          type: 'p',
          text: 'Gọi $S$ là tổng hình chữ nhật có góc trên trái $(x_1, y_1)$ và góc dưới phải $(x_2, y_2)$. Truy vấn dùng bốn góc:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} S &= P[x_2][y_2] - P[x_1-1][y_2] \\\\ &\\quad - P[x_2][y_1-1] + P[x_1-1][y_1-1] \\end{aligned}',
          caption: 'Tổng một hình chữ nhật',
        },
        {
          type: 'p',
          text: 'Mảng cộng dồn một chiều còn dùng để đếm phần tử thỏa điều kiện và để tính XOR của một đoạn, như bảng dưới. Phép XOR viết `^` trong C++, còn trong toán ký hiệu là $\\oplus$.',
        },
        {
          type: 'table',
          headers: ['Loại cộng dồn', 'Công thức dựng', 'Trả lời đoạn $[l, r]$'],
          rows: [
            ['Tổng', '$\\mathit{pre}[i] = \\mathit{pre}[i-1] + a[i]$', '$\\mathit{pre}[r] - \\mathit{pre}[l-1]$'],
            ['Đếm phần tử thỏa điều kiện', '$\\mathit{num}[i] = \\mathit{num}[i-1]$, cộng thêm 1 nếu $a[i]$ thỏa', '$\\mathit{num}[r] - \\mathit{num}[l-1]$'],
            ['XOR','$\\mathit{px}[i] = \\mathit{px}[i-1] \\oplus a[i]$', '$\\mathit{px}[r] \\oplus \\mathit{px}[l-1]$'],
          ],
        },
        {
          type: 'p',
          text: 'Ứng dụng: đếm số đoạn có tổng bằng $k$. Đoạn $a[i+1..j]$ có tổng $k$ khi $\\mathit{pre}[j] - \\mathit{pre}[i] = k$. Duyệt $j$ từ trái sang phải, cộng vào đáp án số lần giá trị $\\mathit{pre}[j] - k$ đã xuất hiện (đếm bằng `map`). Sau đó ghi nhận thêm $\\mathit{pre}[j]$.',
        },
        {
          type: 'p',
          text: 'Chạy tay đếm đoạn có tổng $k = 3$ với mảng $a$ gồm 1, 2, 1, 2, 1. Khi đó mảng $\\mathit{pre}$ gồm 0, 1, 3, 4, 6, 7. Các cặp giá trị của $\\mathit{pre}$ chênh nhau đúng 3 là 0 với 3, 1 với 4, 3 với 6 và 4 với 7. Chúng ứng với các đoạn $a[1..2]$, $a[2..3]$, $a[3..4]$, $a[4..5]$, nên có 4 đoạn.',
        },
      ],
    },
    {
      heading: 'Đọc mô phỏng',
      blocks: [
        {
          type: 'p',
          text: 'Tab Mô phỏng minh họa bản hai chiều, với $P[i][j]$ là tổng hình chữ nhật từ ô $(1, 1)$ tới ô $(i, j)$. Bản một chiều cũng vậy: $\\mathit{pre}[i]$ là tổng từ ô 1 tới ô $i$. Trước khi xem bản hai chiều, em nên nắm chắc bản một chiều qua ví dụ nhỏ dưới đây.',
        },
        {
          type: 'table',
          headers: ['$i$', '0', '1', '2', '3', '4', '5'],
          rows: [
            ['$a[i]$', '—', '3', '1', '4', '1', '5'],
            ['$\\mathit{pre}[i]$', '0', '3', '4', '8', '9', '14'],
          ],
        },
        {
          type: 'p',
          text: 'Tổng đoạn $a[2..4]$ là $\\mathit{pre}[4] - \\mathit{pre}[1] = 9 - 3 = 6$, bằng $1 + 4 + 1$. Bản hai chiều làm giống hệt nhưng theo cả hàng và cột. Mô phỏng dựng $P[i][j]$ đúng bằng công thức ở phần Thuật toán, còn truy vấn dùng bốn góc thay cho hai đầu mút.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo cài đặt',
          text: 'Đánh chỉ số mảng từ 1 và để $\\mathit{pre}[0] = 0$. Khi đó $\\mathit{pre}[r] - \\mathit{pre}[l-1]$ đúng cả khi $l = 1$, không cần xét riêng. Khi đếm đoạn có tổng $k$, nhớ đặt sẵn `cnt[0] = 1` cho tiền tố rỗng, với `cnt` là `map` đếm số lần mỗi giá trị tổng tiền tố xuất hiện.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tổng tiền tố dễ vượt $2 \\cdot 10^9$, nên luôn dùng `long long` cho mảng $\\mathit{pre}$. Cách dùng `map` để đếm đoạn có tổng $k$ đúng cả khi mảng có số âm, còn cách hai con trỏ thì không.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Trả lời nhiều câu hỏi tổng đoạn',
      source: `// Input: n q, dòng sau n số a[1..n], tiếp theo q dòng "l r"
// Output: mỗi câu hỏi in tổng a[l] + ... + a[r]
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<long long> pre(n + 1, 0); // pre[0] = 0
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        pre[i] = pre[i - 1] + x;
    }
    while (q--) {
        int l, r;
        cin >> l >> r;
        cout << pre[r] - pre[l - 1] << "\\n"; // O(1) mỗi câu
    }
    return 0;
}
`,
      explain: 'Tiền xử lý mất $O(n)$, mỗi câu hỏi mất $O(1)$, tổng cộng $O(n + q)$. Dùng `long long` vì tổng có thể vượt giới hạn của `int`.',
    },
    {
      title: 'Đếm số đoạn con có tổng bằng k',
      source: `// Input: n k, dòng sau n số nguyên (có thể âm)
// Output: số đoạn con liên tiếp có tổng đúng bằng k
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    cin >> n >> k;
    map<long long, long long> cnt;
    cnt[0] = 1; // tiền tố rỗng
    long long pre = 0, ans = 0;
    for (int i = 0; i < n; i++) {
        long long x;
        cin >> x;
        pre += x;
        // số tiền tố trước đó bằng pre - k = số đoạn kết thúc tại i có tổng k
        if (cnt.count(pre - k)) ans += cnt[pre - k];
        cnt[pre]++;
    }
    cout << ans << "\\n";
    return 0;
}
`,
      explain: 'Độ phức tạp là $O(n \\log n)$ do dùng `map`. Phải tra `pre - k` trước khi thêm `pre` hiện tại, để không đếm đoạn rỗng.',
    },
  ],
};

export default content;
