import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'kth-configuration',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài hỏi: liệt kê mọi cấu hình (hoán vị, xâu nhị phân, dãy ngoặc…) theo **thứ tự từ điển** thì cấu hình thứ $k$ là gì? Bài ngược lại hỏi một cấu hình cho trước đứng thứ mấy. Số cấu hình có thể tới $10^{18}$ nên không thể sinh lần lượt.',
        },
        {
          type: 'p',
          text: 'Ở mỗi vị trí, thử ký tự nhỏ nhất trước và đếm số cách hoàn thiện phần còn lại. Nếu $k$ lớn hơn số đó thì cả nhóm bị bỏ qua: trừ số đó khỏi $k$ rồi thử ký tự tiếp theo. Ngược lại thì chốt ký tự này và đi tiếp. Tra từ điển cũng vậy: muốn tìm từ thứ $k$, ta nhảy qua cả nhóm từ chứ không đọc từng trang.',
        },
        {
          type: 'p',
          text: 'Ví dụ: hoán vị $(3, 1, 2)$ của $\\{1, 2, 3\\}$ đứng thứ mấy? Vị trí 1 là số 3, có hai số nhỏ hơn chưa dùng, mỗi số mở đầu $2! = 1 \\cdot 2 = 2$ hoán vị, nên bỏ qua 4 hoán vị. Vị trí 2 là số 1, không có số nhỏ hơn chưa dùng. Vậy có 4 hoán vị đứng trước và $(3, 1, 2)$ là hoán vị thứ 5.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chuẩn bị bảng đếm số cách hoàn thiện từ mỗi trạng thái. Với hoán vị đã điền $i$ vị trí, số đó là $(n - i)!$. Với xâu nhị phân độ dài $n$ không có hai số 1 liền nhau, dùng quy hoạch động đếm theo số ký tự còn lại. Với dãy ngoặc, gọi $\\mathit{cnt}[\\mathit{len}][b]$ là số cách viết thêm $\\mathit{len}$ ký tự khi đang có $b$ ngoặc mở chưa đóng.',
            'Tìm cấu hình thứ $k$ (đánh số từ 1): tại mỗi vị trí, duyệt các lựa chọn hợp lệ từ nhỏ đến lớn. Gọi $c$ là số cách hoàn thiện nếu chọn lựa chọn đó. Nếu $k > c$ thì gán `k -= c` và thử lựa chọn tiếp theo, ngược lại thì chốt lựa chọn đó.',
            'Tính thứ tự của một cấu hình: đi qua từng vị trí và cộng số cách hoàn thiện của mọi lựa chọn nhỏ hơn lựa chọn thật. Thứ tự bằng tổng này cộng 1.',
            'Khi số cách có thể vượt $10^{18}$, chặn trên bằng `c = min(c, LIMIT)` để không tràn `long long`.',
          ],
        },
        {
          type: 'table',
          headers: ['Vị trí', 'Thử', 'Số cách hoàn thiện', 'Cập nhật $k$', 'Chốt'],
          rows: [
            ['1', '`(`', '5 (mọi dãy đều mở đầu bằng `(`)', 'Giữ 3', '`(`'],
            ['2', '`(`', '3', 'Giữ 3', '`((`'],
            ['3', '`(`', '1 (chỉ có `((()))`)', '$3 - 1 = 2$', 'không'],
            ['3', '`)`', '2', 'Giữ 2', '`(()`'],
            ['4', '`(`', '1 (`(()())`)', '$2 - 1 = 1$', 'không'],
            ['4', '`)`', '1', 'Giữ 1', '`(())`, còn lại `()`'],
          ],
        },
        {
          type: 'p',
          text: 'Bảng trên dựng dãy ngoặc đúng thứ 3 có độ dài 6, với quy ước `(` nhỏ hơn `)`. Kết quả là `(())()`. Khi $k$ nhỏ (vài nghìn) và cấu hình là hoán vị, có thể gọi `next_permutation` đúng $k - 1$ lần cho gọn.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Một khuôn cho mọi bài',
          text: 'Mọi bài tìm cấu hình thứ $k$ chỉ khác nhau ở hàm đếm. Viết hàm đếm trước và kiểm tra nó bằng duyệt trâu với $n$ nhỏ, rồi mới ghép vòng dựng cấu hình.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Nhầm đánh số từ 0 và từ 1 làm kết quả lệch đúng một vị trí. Quên chặn trên khi đếm thì `long long` tràn và phép so sánh $k > c$ cho kết quả sai. Thứ tự duyệt lựa chọn phải đúng thứ tự từ điển của đề, vì đề có thể quy ước `)` nhỏ hơn `(`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Dãy ngoặc đúng thứ k và thứ tự của một dãy ngoặc',
      source: `// Input: n k (n <= 100, dãy dài 2n, 1 <= k <= 1e18), rồi một dãy ngoặc đúng s dài 2n
// Output: dòng 1 = dãy thứ k (hoặc -1), dòng 2 = thứ tự của s
#include <bits/stdc++.h>
using namespace std;

const long long LIMIT = (long long)2e18;
long long cnt[205][205]; // cnt[len][b]: viết thêm len ký tự, đang mở b ngoặc

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    long long k;
    string s;
    cin >> n >> k >> s;
    int L = 2 * n;
    cnt[0][0] = 1;
    for (int len = 1; len <= L; len++)
        for (int b = 0; b <= L; b++) {
            long long v = cnt[len - 1][b + 1];           // thêm '('
            if (b > 0) v += cnt[len - 1][b - 1];         // thêm ')'
            cnt[len][b] = min(v, LIMIT);                 // chặn trên, tránh tràn
        }

    // Dựng dãy thứ k
    if (k > cnt[L][0]) {
        cout << -1 << "\\n";
    } else {
        string res;
        int b = 0;
        for (int i = 0; i < L; i++) {
            int rest = L - i - 1;
            long long c = cnt[rest][b + 1];  // số dãy nếu đặt '(' ở đây
            if (k <= c) {
                res += '(';
                b++;
            } else {
                k -= c;                      // bỏ qua cả nhóm bắt đầu bằng '('
                res += ')';
                b--;
            }
        }
        cout << res << "\\n";
    }

    // Thứ tự của s: cộng số dãy có '(' ở vị trí s có ')'
    long long rnk = 0;
    int b = 0;
    for (int i = 0; i < L; i++) {
        int rest = L - i - 1;
        if (s[i] == ')') {
            rnk = min(rnk + cnt[rest][b + 1], LIMIT);
            b--;
        } else {
            b++;
        }
    }
    cout << rnk + 1 << "\\n";
    return 0;
}
`,
      explain:
        'Bảng đếm tốn $O(n^2)$ thời gian và bộ nhớ, mỗi lần dựng dãy hoặc tính thứ tự chỉ tốn $O(n)$. Cần chặn trên bằng `LIMIT`, vì số dãy ngoặc đúng (số Catalan) vượt $10^{18}$ từ $n = 35$ ($C_{35} \\approx 3{,}1 \\cdot 10^{18}$) và vượt giới hạn của `long long` từ $n = 36$ ($C_{36} \\approx 1{,}2 \\cdot 10^{19}$).',
    },
  ],
};

export default content;
