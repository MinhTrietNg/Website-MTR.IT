import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'interval-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Quy hoạch động trên đoạn** dùng trạng thái $\\mathit{dp}[l][r]$ là đáp án tối ưu cho riêng đoạn $a[l..r]$. Đoạn dài được ghép từ các đoạn ngắn hơn nằm bên trong nó. Vì vậy ta tính theo độ dài tăng dần: mọi đoạn dài 1, rồi mọi đoạn dài 2, cứ thế tới đoạn $[1, n]$.',
        },
        {
          type: 'p',
          text: 'Bài mẫu là gộp đá. Có $n$ đống đá xếp thành hàng, mỗi lần gộp hai đống kề nhau và tốn chi phí bằng tổng số đá của hai đống. Hỏi chi phí nhỏ nhất để gộp tất cả thành một đống.',
        },
        {
          type: 'p',
          text: 'Gọi $S(l, r)$ là tổng số đá từ đống $l$ đến đống $r$. Lần gộp cuối cùng của đoạn $[l, r]$ luôn ghép hai khối $[l, k]$ và $[k+1, r]$ với một $k$ nào đó, và tốn đúng $S(l, r)$ dù $k$ là bao nhiêu. Vậy $\\mathit{dp}[i][i] = 0$, còn với $l < r$:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\mathit{dp}[l][r] = \\min_{l \\le k < r} \\bigl(&\\mathit{dp}[l][k] \\\\ &+ \\mathit{dp}[k+1][r]\\bigr) + S(l, r) \\end{aligned}',
          caption: 'Truy hồi gộp đá',
        },
        {
          type: 'p',
          text: 'Điểm chia $k$ chạy từ $l$ đến $r - 1$. Ví dụ $a = [1, 2, 3]$: gộp 1 với 2 (tốn 3) rồi gộp 3 với 3 (tốn 6), tổng 9 là tốt nhất.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gán $\\mathit{dp}[i][i]$ theo trường hợp cơ sở (với gộp đá là 0). Tính mảng cộng dồn để có $S(l, r)$ trong $O(1)$.',
            'Cho độ dài $\\mathit{len}$ chạy từ 2 đến $n$. Với mỗi $l$, đặt $r = l + \\mathit{len} - 1$.',
            'Thử mọi điểm chia $k$ từ $l$ đến $r - 1$ và lấy giá trị tốt nhất. Lúc này $\\mathit{dp}[l][k]$ và $\\mathit{dp}[k+1][r]$ thuộc các đoạn ngắn hơn nên đã tính xong.',
            'Đáp án là $\\mathit{dp}[1][n]$. Có $O(n^2)$ trạng thái, mỗi trạng thái thử $O(n)$ điểm chia, tổng cộng $O(n^3)$. Cách này chạy kịp với $n$ khoảng 400 đến 500.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài', 'Ý nghĩa của $\\mathit{dp}[l][r]$', 'Chuyển trạng thái'],
          rows: [
            ['Gộp đá', 'Chi phí nhỏ nhất để gộp đoạn thành một đống', '$\\min_k (\\mathit{dp}[l][k] + \\mathit{dp}[k+1][r]) + S(l, r)$'],
            ['Nhân chuỗi ma trận (ma trận $i$ cỡ $d[i-1] \\times d[i]$)', 'Số phép nhân ít nhất để tính tích các ma trận từ $l$ đến $r$', 'Như gộp đá, nhưng thay $S(l, r)$ bằng $d[l-1] \\cdot d[k] \\cdot d[r]$ và đưa vào trong $\\min$'],
            ['Dãy con đối xứng dài nhất', 'Độ dài lớn nhất của một dãy con đối xứng của $s[l..r]$', 'Nếu $s[l] = s[r]$ thì $\\mathit{dp}[l+1][r-1] + 2$, ngược lại $\\max(\\mathit{dp}[l+1][r], \\mathit{dp}[l][r-1])$'],
            ['Chèn ít ký tự nhất để thành xâu đối xứng', 'Số ký tự cần chèn vào $s[l..r]$', 'Nếu $s[l] = s[r]$ thì $\\mathit{dp}[l+1][r-1]$, ngược lại $1 + \\min(\\mathit{dp}[l+1][r], \\mathit{dp}[l][r-1])$'],
            ['Xóa dãy', 'Số lần xóa ít nhất để xóa hết đoạn', 'Xét $a[l]$ bị xóa một mình, hoặc bị xóa cùng lượt với một $a[k]$ bằng nó trong đoạn'],
          ],
        },
        {
          type: 'p',
          text: 'Chạy tay gộp đá với $a = [1, 2, 3, 4]$. Các đoạn dài 2 có $\\mathit{dp}$ lần lượt là 3, 5, 7. Các đoạn dài 3 có $\\mathit{dp}[1][3] = 9$ và $\\mathit{dp}[2][4] = 14$. Cuối cùng $\\mathit{dp}[1][4] = \\min(0 + 14,\\ 3 + 7,\\ 9 + 0) + 10 = 19$.',
        },
        {
          type: 'p',
          text: 'So với LCS, bảng cũng có hai chiều, nhưng mỗi ô phải thử mọi điểm chia.',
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
          text: 'Vòng ngoài cùng duyệt theo độ dài đoạn, không theo $l$. Muốn vòng ngoài theo $l$ thì cho $l$ giảm dần từ $n$ về 1 và cho $r$ tăng dần từ $l$. Khi chưa chắc về thứ tự tính, viết đệ quy có nhớ `solve(l, r)`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Duyệt $l$ tăng dần cùng $r$ tăng dần sẽ dùng $\\mathit{dp}[k+1][r]$ khi ô này chưa được tính. Tổng chi phí có thể vượt `int`, nên dùng `long long`. Nếu đá xếp thành vòng tròn thì nhân đôi dãy và lấy giá trị nhỏ nhất trên các đoạn dài $n$.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Gộp đá: quy hoạch động trên đoạn O(n³)',
      source: `// Input: n (n <= 400), sau đó n số a[1..n] là số đá mỗi đống
// Output: chi phí nhỏ nhất để gộp tất cả thành một đống
#include <bits/stdc++.h>
using namespace std;

int n;
long long P[405], dp[405][405];

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n;
    for (int i = 1; i <= n; i++) {
        long long x; cin >> x;
        P[i] = P[i - 1] + x;
    }
    // dp[i][i] = 0 vì mảng toàn cục đã bằng 0
    for (int len = 2; len <= n; len++) {          // độ dài tăng dần
        for (int l = 1; l + len - 1 <= n; l++) {
            int r = l + len - 1;
            long long best = LLONG_MAX;
            for (int k = l; k < r; k++)           // điểm chia của lần gộp cuối
                best = min(best, dp[l][k] + dp[k + 1][r]);
            dp[l][r] = best + (P[r] - P[l - 1]);
        }
    }
    cout << dp[1][n] << "\\n";
    return 0;
}`,
      explain:
        'Độ phức tạp $O(n^3)$ thời gian và $O(n^2)$ bộ nhớ. Mảng `P` là mảng cộng dồn, nên $S(l, r)$ được tính bằng `P[r] - P[l - 1]`. Vòng ngoài duyệt theo độ dài đoạn, nhờ đó mọi đoạn con đã có kết quả trước khi được dùng.',
    },
  ],
};

export default content;
