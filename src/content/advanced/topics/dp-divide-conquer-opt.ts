import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'dp-divide-conquer-opt',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài mẫu: chia dãy $n$ số không âm thành đúng $k$ đoạn liên tiếp. Chi phí của mỗi đoạn là bình phương tổng các số trong đoạn. Cần tìm tổng chi phí nhỏ nhất.',
        },
        {
          type: 'p',
          text: 'Gọi $\\mathit{dp}[g][i]$ là chi phí nhỏ nhất khi chia $i$ số đầu thành $g$ đoạn, $\\operatorname{cost}(l, r)$ là chi phí của đoạn $a[l..r]$. Đoạn cuối là $a[j+1..i]$ nên:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\mathit{dp}[g][i] = \\min_{j < i} \\bigl(&\\mathit{dp}[g-1][j]\\\\ &+ \\operatorname{cost}(j + 1,\\ i)\\bigr) \\end{aligned}',
          caption: 'Truy hồi chia dãy thành k đoạn',
        },
        {
          type: 'p',
          text: 'Tính thẳng mất $O(k n^2)$. Gọi $\\mathit{opt}[g][i]$ là $j$ tốt nhất, lấy $j$ nhỏ nhất nếu nhiều $j$ cho cùng giá trị. Nhiều hàm chi phí thỏa **bất đẳng thức tứ giác**, tức với mọi $a \\le b \\le c \\le d$:',
        },
        {
          type: 'math',
          tex: '\\begin{aligned} \\operatorname{cost}(a, c) + \\operatorname{cost}(b, d) &\\le \\operatorname{cost}(a, d)\\\\ &\\quad + \\operatorname{cost}(b, c) \\end{aligned}',
          caption: 'Bất đẳng thức tứ giác',
        },
        {
          type: 'p',
          text: 'Khi đó $\\mathit{opt}[g][i] \\le \\mathit{opt}[g][i+1]$, tức điểm cắt cuối không lùi khi $i$ tăng. Vì vậy ta tính $i = \\mathit{mid}$ trước. Sau đó nửa trái chỉ cần xét $j \\le \\mathit{opt}[g][\\mathit{mid}]$, nửa phải chỉ cần xét $j \\ge \\mathit{opt}[g][\\mathit{mid}]$.',
        },
        {
          type: 'p',
          text: 'Ví dụ: $a = [1, 2, 3, 4]$ và $k = 2$. Ba cách cắt cho chi phí $1 + 81 = 82$, $9 + 49 = 58$ và $36 + 16 = 52$. Đáp án là 52, ứng với cách chia $[1, 2, 3]$ và $[4]$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Khởi tạo `prv[0] = 0` và `prv[i] = INF` với $i > 0$, ứng với 0 nhóm. Dùng tổng tiền tố để hàm `cost(l, r)` chạy trong $O(1)$.',
            'Với mỗi $g$ từ 1 đến $k$, gọi `solve(1, n, 0, n - 1)` để điền mảng `cur` từ chỉ số 1 đến $n$.',
            'Hàm `solve(l, r, optl, optr)` lấy `mid = (l + r) / 2` rồi duyệt $j$ từ `optl` tới `min(mid - 1, optr)`. Chỉ số $j$ tốt nhất lưu vào `best`, giá trị tốt nhất gán vào `cur[mid]`.',
            'Gọi đệ quy `solve(l, mid - 1, optl, best)` và `solve(mid + 1, r, best, optr)`. Mỗi tầng đệ quy duyệt tổng cộng $O(n)$ giá trị $j$. Mỗi lần gọi, đoạn $[l, r]$ ngắn đi một nửa nên có khoảng $\\log n$ tầng.',
            'Gán `prv = cur` rồi sang nhóm tiếp theo. Đáp án là `prv[n]`.',
          ],
        },
        {
          type: 'table',
          headers: ['Kỹ thuật', 'Dạng truy hồi', 'Điều kiện', 'Độ phức tạp'],
          rows: [
            ['Chia để trị', '$\\mathit{dp}[g][i]$ là min của $\\mathit{dp}[g-1][j] + \\operatorname{cost}(j + 1,\\ i)$', '$\\mathit{opt}[g][i] \\le \\mathit{opt}[g][i+1]$', 'Từ $O(k n^2)$ xuống $O(k n \\log n)$'],
            ['Knuth', '$\\mathit{dp}[l][r]$ là min của $\\mathit{dp}[l][m] + \\mathit{dp}[m+1][r] + w(l, r)$', '$w$ thỏa bất đẳng thức tứ giác và đơn điệu theo bao hàm, kéo theo $\\mathit{opt}[l][r-1] \\le \\mathit{opt}[l][r] \\le \\mathit{opt}[l+1][r]$', 'Từ $O(n^3)$ xuống $O(n^2)$'],
            ['Aliens (WQS)', 'Bắt buộc dùng đúng $k$ nhóm', 'Đáp án là hàm lồi theo $k$', 'Bỏ chiều $k$, nhân thêm số bước tìm kiếm nhị phân'],
          ],
        },
        {
          type: 'p',
          text: 'Hai kỹ thuật sau chỉ được giới thiệu ở đây:',
        },
        {
          type: 'list',
          items: [
            '**Knuth**: điều kiện đủ thường dùng gồm hai phần. Một là $w$ thỏa bất đẳng thức tứ giác $w(a, c) + w(b, d) \\le w(a, d) + w(b, c)$ với mọi $a \\le b \\le c \\le d$. Hai là $w$ đơn điệu theo bao hàm: $w(b, c) \\le w(a, d)$ khi $[b, c] \\subseteq [a, d]$. Khi đó $\\mathit{opt}$ đơn điệu theo cả hai đầu: $\\mathit{opt}[l][r-1] \\le \\mathit{opt}[l][r] \\le \\mathit{opt}[l+1][r]$, và đây mới là điều thuật toán thực sự dùng.',
            'Duyệt quy hoạch động đoạn theo độ dài tăng dần, $m$ chỉ cần chạy trong $[\\mathit{opt}[l][r-1], \\mathit{opt}[l+1][r]]$. Với mỗi độ dài cố định, tổng các khoảng này rút gọn liên tiếp còn $O(n)$, nên cả bài mất $O(n^2)$. Thiếu một trong hai điều kiện thì $\\mathit{opt}$ có thể không đơn điệu, cần kiểm bằng vét cạn như mục dưới.',
            '**Aliens trick**: phạt mỗi nhóm thêm $\\lambda$, rồi giải quy hoạch động một chiều không giới hạn số nhóm. Khi nhiều số nhóm cho cùng giá trị nhỏ nhất, hàm giải phải chọn nhất quán một quy ước, ví dụ luôn lấy số nhóm ít nhất. Có thể không có $\\lambda$ nào cho đúng $k$ nhóm, nên ta tìm $\\lambda$ nhỏ nhất mà số nhóm ít nhất không quá $k$. Tại $\\lambda$ đó, $k$ vẫn là một số nhóm tối ưu. Đáp án là giá trị có phạt trừ đi $\\lambda k$, không phải $\\lambda$ nhân số nhóm hàm trả về. Chi tiết và chứng minh ở bài Aliens trick.',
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
          title: 'Kiểm tra nhanh',
          text: 'Khi không chắc $\\mathit{opt}$ đơn điệu, viết bản $O(k n^2)$ in ra $\\mathit{opt}$ trên vài bộ dữ liệu ngẫu nhiên nhỏ. Xem $\\mathit{opt}$ có tăng dần không, rồi so đáp án của hai bản. Các chi phí như bình phương tổng hay số cặp bằng nhau trong đoạn thường thỏa điều kiện này.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Khoảng duyệt $j$ phải dừng ở `min(mid - 1, optr)` để đoạn cuối không rỗng. Giá trị `INF` phải đủ lớn nhưng `INF + cost` không được tràn `long long`. Khi nhiều $j$ cho cùng giá trị, nên lấy $j$ nhỏ nhất (so sánh bằng dấu `<`) cho nhất quán.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Chia dãy thành k đoạn, chi phí bình phương tổng',
      source: `// Input: n k (1 <= k <= n <= 1e5, k * n <= 2e7), rồi n số a[i] (0 <= a[i] <= 1000)
// Output: tổng nhỏ nhất của (tổng đoạn)^2 khi chia dãy thành đúng k đoạn liên tiếp
#include <bits/stdc++.h>
using namespace std;

const long long INF = LLONG_MAX / 2;
int n, k;
vector<long long> pre, prv, cur;

long long cost(int l, int r) { // chi phí đoạn a[l..r]
    long long s = pre[r] - pre[l - 1];
    return s * s;
}

// tính cur[l..r], biết điểm cắt tối ưu nằm trong [optl, optr]
void solve(int l, int r, int optl, int optr) {
    if (l > r) return;
    int mid = (l + r) / 2, best = optl;
    long long bestVal = INF;
    for (int j = optl; j <= min(mid - 1, optr); j++) {
        if (prv[j] >= INF) continue;
        long long v = prv[j] + cost(j + 1, mid);
        if (v < bestVal) { bestVal = v; best = j; }
    }
    cur[mid] = bestVal;
    solve(l, mid - 1, optl, best);  // nửa trái: opt không vượt best
    solve(mid + 1, r, best, optr);  // nửa phải: opt không nhỏ hơn best
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    cin >> n >> k;
    pre.assign(n + 1, 0);
    for (int i = 1; i <= n; i++) {
        long long x;
        cin >> x;
        pre[i] = pre[i - 1] + x;
    }
    prv.assign(n + 1, INF);
    cur.assign(n + 1, INF);
    prv[0] = 0; // 0 nhóm chỉ phủ được tiền tố rỗng
    for (int g = 1; g <= k; g++) {
        cur.assign(n + 1, INF);
        solve(1, n, 0, n - 1);
        prv = cur;
    }
    cout << prv[n] << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi nhóm tốn $O(n \\log n)$ nên tổng thời gian là $O(k n \\log n)$. Vì vậy đề phải chặn tích $k n$: với $k n \\le 2 \\cdot 10^7$ là khoảng $3{,}4 \\cdot 10^8$ phép tính đơn giản, còn $k = n = 10^5$ thì quá chậm. Bộ nhớ là $O(n)$ vì chỉ giữ hai hàng `prv` và `cur`. Chương trình đúng nhờ $\\mathit{opt}$ đơn điệu, và điều này thỏa với chi phí bình phương tổng khi các số không âm.',
    },
  ],
};

export default content;
