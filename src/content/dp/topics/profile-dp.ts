import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'profile-dp',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Bài mẫu: đếm số cách lát kín lưới $n \\times m$ bằng các quân domino $1 \\times 2$, đặt ngang hoặc dọc. Lưới hẹp, $m \\le 10$, còn $n$ có thể tới 1000. Ví dụ lưới $2 \\times 3$ có 3 cách: ba quân dọc, hoặc một quân dọc ở bên trái cùng hai quân ngang chồng nhau, hoặc ngược lại.',
        },
        {
          type: 'p',
          text: 'Ta lát dần từng ô theo thứ tự đọc sách, từ trái sang phải và từ trên xuống dưới. Phần đã lát và phần chưa lát ngăn cách nhau bởi một **đường biên gãy khúc** (profile). Muốn đi tiếp, ta chỉ cần biết ô nào trên đường biên đã bị một quân dọc từ hàng trên lấn xuống. Đường biên có đúng $m$ ô nên được ghi bằng một mặt nạ $m$ bit.',
        },
        {
          type: 'p',
          text: 'Khi đang xét ô $(i, j)$, bit của các cột nhỏ hơn $j$ nói về hàng $i + 1$, còn bit của các cột từ $j$ trở đi nói về hàng $i$. Mỗi ô chỉ làm thay đổi bit $j$ và bit $j + 1$ của mặt nạ, nên mỗi bước chuyển chỉ tốn $O(1)$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Gọi $\\mathit{dp}[\\mathit{mask}]$ là số cách ứng với đường biên hiện tại. Ban đầu $\\mathit{dp}[0] = 1$.',
            'Xét lần lượt từng ô $(i, j)$ theo hàng. Với mỗi $\\mathit{mask}$ có $\\mathit{dp}[\\mathit{mask}] > 0$, tạo bảng mới $\\mathit{ndp}$ theo ba trường hợp ở bảng dưới.',
            'Sau ô cuối cùng, đáp án là $\\mathit{dp}[0]$, vì không có quân dọc nào được thò ra ngoài lưới.',
            'Độ phức tạp là $O(n m \\cdot 2^m)$, bộ nhớ $O(2^m)$ vì chỉ giữ hai bảng.',
          ],
        },
        {
          type: 'table',
          headers: ['Tình huống ở ô $(i, j)$', 'Điều kiện', 'Mặt nạ mới'],
          rows: [
            ['Ô đã bị quân dọc phía trên phủ', 'bit $j$ bằng 1', 'tắt bit $j$ (ô $(i+1, j)$ còn trống)'],
            ['Đặt quân dọc phủ $(i, j)$ và $(i+1, j)$', 'bit $j$ bằng 0 và $i + 1 < n$', 'bật bit $j$'],
            ['Đặt quân ngang phủ $(i, j)$ và $(i, j+1)$', 'bit $j$ và bit $j + 1$ bằng 0, $j + 1 < m$', 'bật bit $j + 1$, bit $j$ giữ 0'],
          ],
        },
        {
          type: 'p',
          text: 'Cùng khuôn này giải được bài đặt quân không tấn công nhau trên lưới hẹp. Mặt nạ lưu những ô vừa đặt quân trên đường biên, có khi cần thêm 1 bit cho ô chéo trái. Ở mỗi ô, chọn đặt quân hoặc không đặt rồi kiểm tra các bit hàng xóm.',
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
          text: 'Luôn xoay lưới để chiều hẹp hơn, tức $\\min(n, m)$, là chiều được mã hóa bằng bit. Quy hoạch động bitmask theo cả hàng tốn $O(n \\cdot 4^m)$, còn duyệt theo từng ô chỉ tốn $O(n m \\cdot 2^m)$. Kiểm tra nhanh: lưới $2 \\times 3$ có 3 cách, lưới $4 \\times 4$ có 36 cách, lưới có số ô lẻ có 0 cách.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Nhầm ý nghĩa của bit trước và sau vị trí $j$ thì sẽ đặt quân ngang chồng lên ô đã bị phủ. Quên điều kiện $i + 1 < n$ thì quân dọc thò ra ngoài hàng cuối. Ngoài ra hay quên xóa $\\mathit{ndp}$ trước mỗi ô hoặc quên lấy modulo khi cộng.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số cách lát domino lưới n × m bằng broken profile',
      source: `// Input: n m (1 <= n, m <= 1000 và min(n, m) <= 12)
// Output: số cách lát kín lưới n x m bằng domino 1x2, modulo 1e9+7
#include <bits/stdc++.h>
using namespace std;

const long long MOD = 1000000007;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    if (m > n) swap(n, m);              // m là chiều hẹp, mã hóa bằng bit
    int full = 1 << m;
    vector<long long> dp(full, 0), ndp(full);
    dp[0] = 1;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++) {
            fill(ndp.begin(), ndp.end(), 0);
            for (int mask = 0; mask < full; mask++) {
                long long v = dp[mask];
                if (v == 0) continue;
                if (mask >> j & 1) {
                    // ô (i, j) đã bị quân dọc phủ: bit j giờ nói về ô (i+1, j)
                    int nm = mask ^ (1 << j);
                    ndp[nm] = (ndp[nm] + v) % MOD;
                    continue;
                }
                if (i + 1 < n) {            // đặt quân dọc
                    int nm = mask | (1 << j);
                    ndp[nm] = (ndp[nm] + v) % MOD;
                }
                if (j + 1 < m && !(mask >> (j + 1) & 1)) {  // đặt quân ngang
                    int nm = mask | (1 << (j + 1));
                    ndp[nm] = (ndp[nm] + v) % MOD;
                }
            }
            swap(dp, ndp);
        }
    cout << dp[0] << "\\n";
    return 0;
}
`,
      explain:
        'Độ phức tạp $O(n m \\cdot 2^m)$ thời gian với $m$ là chiều hẹp, bộ nhớ $O(2^m)$. Ngay sau khi xử lý ô $(i, j)$, bit $j$ đổi nghĩa từ hàng $i$ sang hàng $i + 1$.',
    },
  ],
};

export default content;
