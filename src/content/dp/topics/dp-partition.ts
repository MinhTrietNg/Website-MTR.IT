import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-partition',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều bài yêu cầu **cắt một dãy thành các đoạn liên tiếp**, mỗi đoạn có một chi phí, sao cho tổng chi phí nhỏ nhất hoặc lớn nhất. Ví dụ có $n$ bài hát, bài thứ $i$ dài $a[i]$ phút, cần chia theo thứ tự thành các buổi. Buổi nào dài $s$ phút thì bị phạt $(s - T)^2$, với $T$ là độ dài mong muốn.',
        },
        {
          type: 'p',
          text: 'Gọi $\\mathit{dp}[i]$ là chi phí nhỏ nhất để chia xong $i$ phần tử đầu, với $\\mathit{dp}[0] = 0$. Đoạn cuối cùng phải là $a[j+1..i]$ với một $j$ nào đó từ 0 đến $i - 1$. Với $\\operatorname{cost}(l, r)$ là chi phí của đoạn $a[l..r]$, ta có:',
        },
        {
          type: 'math',
          tex: '\\mathit{dp}[i] = \\min_{0 \\le j < i} \\bigl(\\mathit{dp}[j] + \\operatorname{cost}(j + 1,\\ i)\\bigr)',
          caption: 'Truy hồi chia dãy',
        },
        {
          type: 'p',
          text: 'Tổng một đoạn tính trong $O(1)$ bằng mảng cộng dồn $P$, với $P[i]$ là tổng $i$ phần tử đầu. Tổng của đoạn $a[j+1..i]$ bằng $P[i] - P[j]$. Ví dụ $a = [3, 1, 4, 2]$ và $T = 5$. Chia thành $[3, 1]$ và $[4, 2]$ có chi phí $1 + 1 = 2$, nhỏ nhất.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Tính mảng cộng dồn: $P[0] = 0$ và $P[i] = P[i-1] + a[i]$.',
            'Gán $\\mathit{dp}[0] = 0$. Với $i$ từ 1 đến $n$, thử mọi $j$ từ 0 đến $i - 1$ và lấy giá trị nhỏ nhất của $\\mathit{dp}[j] + \\operatorname{cost}(j + 1,\\ i)$.',
            'Đáp án là $\\mathit{dp}[n]$. Hai vòng lặp lồng nhau nên độ phức tạp là $O(n^2)$.',
            'Mở rộng (THPT), chia thành đúng $k$ nhóm: thêm chiều số nhóm. Đặt $f[t][i]$ là chi phí nhỏ nhất khi chia $i$ phần tử đầu thành $t$ nhóm. Khi đó $f[t][i]$ là giá trị nhỏ nhất của $f[t-1][j] + \\operatorname{cost}(j + 1,\\ i)$, với $f[0][0] = 0$ và các ô khác ban đầu là vô cùng. Đáp án là $f[k][n]$, độ phức tạp $O(k n^2)$.',
          ],
        },
        {
          type: 'table',
          headers: ['$i$', 'Lựa chọn đoạn cuối', '$\\mathit{dp}[i]$'],
          rows: [
            ['1', '$[3]$: $0 + 4$', '4'],
            ['2', '$[3, 1]$: $0 + 1$; $[1]$: $4 + 16$', '1'],
            ['3', '$[3, 1, 4]$: $0 + 9$; $[1, 4]$: $4 + 0$; $[4]$: $1 + 1$', '2'],
            ['4', '$[3, 1, 4, 2]$: $0 + 25$; $[1, 4, 2]$: $4 + 4$; $[4, 2]$: $1 + 1$; $[2]$: $2 + 9$', '2'],
          ],
        },
        {
          type: 'p',
          text: 'Bảng trên chạy tay với $a = [3, 1, 4, 2]$ và $T = 5$. Mỗi lựa chọn ghi đoạn cuối, sau đó là $\\mathit{dp}[j]$ cộng chi phí của đoạn đó. Nếu bắt buộc chia đúng 3 nhóm thì đáp án là 11, ứng với $[3, 1]$, $[4]$, $[2]$.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo nhận dạng',
          text: 'Thấy đề yêu cầu chia dãy thành các đoạn liên tiếp thì đặt ngay câu hỏi: đoạn cuối bắt đầu từ đâu? Nếu cần in cách chia, lưu `trace[i] = j` tốt nhất rồi đi ngược từ $n$.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Chi phí bình phương dễ tràn `int`, nên dùng `long long`. Khi chia đúng $k$ nhóm, phải khởi tạo vô cùng và bỏ qua ô $f[t-1][j]$ chưa đạt được. Nếu không, phép cộng với vô cùng sẽ gây tràn.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Chia dãy tối ưu: số đoạn tùy ý và đúng k đoạn',
      source: `// Input: n k T, sau đó n số a[1..n]   (n <= 2000, k <= n)
// Output: chi phí nhỏ nhất khi chia tùy ý, rồi khi chia đúng k đoạn
#include <bits/stdc++.h>
using namespace std;

const long long INF = LLONG_MAX / 4;
int n, k;
long long T, P[2005];

long long cost(int l, int r) {         // phạt của đoạn a[l..r]
    long long s = P[r] - P[l - 1];       // tổng đoạn nhờ cộng dồn
    return (s - T) * (s - T);
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> k >> T;
    for (int i = 1; i <= n; i++) {
        long long x; cin >> x;
        P[i] = P[i - 1] + x;
    }

    // Số đoạn tùy ý: dp[i] = min dp[j] + cost(j+1, i)
    vector<long long> dp(n + 1, INF);
    dp[0] = 0;
    for (int i = 1; i <= n; i++)
        for (int j = 0; j < i; j++)
            dp[i] = min(dp[i], dp[j] + cost(j + 1, i));

    // Đúng k đoạn: f[t][i], chỉ giữ hai hàng t-1 và t
    vector<long long> prv(n + 1, INF), cur(n + 1);
    prv[0] = 0;
    for (int t = 1; t <= k; t++) {
        fill(cur.begin(), cur.end(), INF);
        for (int i = t; i <= n; i++)
            for (int j = t - 1; j < i; j++)
                if (prv[j] < INF)               // bỏ trạng thái không đạt được
                    cur[i] = min(cur[i], prv[j] + cost(j + 1, i));
        swap(prv, cur);
    }

    cout << dp[n] << "\\n" << prv[n] << "\\n";
    return 0;
}`,
      explain:
        'Phần chia tùy ý chạy trong $O(n^2)$, phần chia đúng $k$ đoạn chạy trong $O(k n^2)$. Mọi tổng và bình phương đều để kiểu `long long`, và ô vô cùng được bỏ qua trước khi cộng.',
    },
  ],
};

export default content;
