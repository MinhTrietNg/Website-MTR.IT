import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'matrix-exponentiation',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều dãy số được cho bởi công thức truy hồi tuyến tính, ví dụ dãy Fibonacci $F_n = F_{n-1} + F_{n-2}$. Tính lần lượt từng số hạng mất $O(n)$, không chạy nổi khi $n = 10^{18}$.',
        },
        {
          type: 'p',
          text: 'Gom các số hạng liên tiếp thành một vector. Khi đó một bước truy hồi là phép nhân vector với một ma trận cố định $M$, gọi là **ma trận chuyển**. Với dãy Fibonacci:',
        },
        {
          type: 'math',
          tex: '\\begin{pmatrix} F_{n+1} \\\\ F_n \\end{pmatrix} = \\begin{pmatrix} 1 & 1 \\\\ 1 & 0 \\end{pmatrix} \\begin{pmatrix} F_n \\\\ F_{n-1} \\end{pmatrix}',
          caption: 'Một bước của dãy Fibonacci',
        },
        {
          type: 'p',
          text: 'Đi $n$ bước nghĩa là nhân với $M^n$. Lũy thừa $M^n$ tính bằng lũy thừa nhanh, chỉ mất $O(\\log n)$ phép nhân ma trận. Với $n = 10^{18}$, $\\log n$ (cơ số 2) chỉ khoảng 60, vì $2^{60} \\approx 1{,}15 \\cdot 10^{18}$.',
        },
        {
          type: 'p',
          text: 'Với $n = 10 = 8 + 2$, chỉ cần nhân $M^8$ với $M^2$:',
        },
        {
          type: 'math',
          tex: 'M^{10} = M^8 \\cdot M^2 = \\begin{pmatrix} 89 & 55 \\\\ 55 & 34 \\end{pmatrix}',
          caption: 'Lũy thừa bậc 10 của ma trận Fibonacci',
        },
        {
          type: 'p',
          text: 'Phần tử ở hàng 1, cột 2 là $F_{10} = 55$.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chọn trạng thái: với truy hồi bậc $k$, vector gồm $k$ số hạng gần nhất.',
            'Lập ma trận chuyển $M$ cỡ $k \\times k$. Hàng đầu là các hệ số của công thức, các hàng sau dời mỗi số hạng xuống một vị trí.',
            'Tích $C = A \\cdot B$ có $C[i][j]$ bằng tổng các tích $A[i][t] \\cdot B[t][j]$ trên mọi $t$, lấy modulo sau mỗi phép nhân. Mỗi lần nhân hai ma trận $k \\times k$ mất $O(k^3)$.',
            'Tính $M^n$ như lũy thừa nhanh, bắt đầu từ ma trận đơn vị $I$. Nếu bit thấp nhất của $n$ là 1 thì `res = mul(res, M)`; sau đó `M = mul(M, M)` và `n >>= 1`. Tổng cộng mất $O(k^3 \\log n)$.',
          ],
        },
        {
          type: 'p',
          text: 'Bảng dưới tính $M^{10}$ theo các bit của $10 = 1010_2$. Bit đánh số từ 0, bit 0 là bit thấp nhất, ứng với $M^1$; bit $i$ ứng với $M^{2^i}$. Mỗi ô ghi hai hàng của ma trận.',
        },
        {
          type: 'table',
          headers: ['Lũy thừa', 'Ma trận', 'Ghi chú'],
          rows: [
            ['$M^1$', 'Hàng $(1, 1)$ và $(1, 0)$', 'Ma trận gốc. Bit 0 của 10 tắt: bỏ qua'],
            ['$M^2$', 'Hàng $(2, 1)$ và $(1, 1)$', 'Bit 1 bật: nhân vào kết quả'],
            ['$M^4$', 'Hàng $(5, 3)$ và $(3, 2)$', 'Bit 2 tắt: bỏ qua'],
            ['$M^8$', 'Hàng $(34, 21)$ và $(21, 13)$', 'Bit 3 bật: nhân vào kết quả'],
            ['$M^{10} = M^8 \\cdot M^2$', 'Hàng $(89, 55)$ và $(55, 34)$', '$F_{11} = 89$, $F_{10} = 55$'],
          ],
        },
        {
          type: 'p',
          text: 'Cách làm này còn dùng để đếm đường đi. Gọi $A$ là ma trận kề của đồ thị $V$ đỉnh. Phần tử $(A^L)[u][v]$ là số đường đi dài đúng $L$ cạnh từ $u$ tới $v$, được phép đi lại đỉnh. Đây là trường hợp cỡ ma trận $k = V$ và số mũ $n = L$, nên mất $O(V^3 \\log L)$.',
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
          text: 'Viết sẵn kiểu `Mat` là `vector<vector<long long>>` cùng hai hàm `mul` và `power` để dùng lại cho mọi bài. Truy hồi có hằng số, ví dụ $f_n = f_{n-1} + f_{n-2} + 3$, thì thêm số 1 vào vector trạng thái.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mỗi tích $A[i][t] \\cdot B[t][j]$ có thể tới $10^{18}$, nên phải lấy modulo ngay sau mỗi phép nhân; cộng dồn nhiều tích rồi mới lấy modulo sẽ tràn `long long`. Số $n$ tới $10^{18}$ cũng phải đọc bằng `long long`. Với $\\log n \\approx 60$ có khoảng 120 lần nhân ma trận, mỗi lần $k^3$ phép nhân modulo. Khi $k = 100$, tổng khoảng $1{,}2 \\cdot 10^8$, vẫn chạy được; khi $k$ cỡ vài trăm trở lên thì quá chậm, ví dụ $k = 300$ cần khoảng $3 \\cdot 10^9$.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Số Fibonacci thứ n với n tới 10¹⁸',
      source: `// Input: n (0 <= n <= 1e18)
// Output: F(n) mod 1e9+7, với F(0) = 0, F(1) = 1
#include <bits/stdc++.h>
using namespace std;
typedef vector<vector<long long>> Mat;
const long long MOD = 1000000007;

Mat mul(const Mat &A, const Mat &B) {
    int k = A.size();
    Mat C(k, vector<long long>(k, 0));
    for (int i = 0; i < k; i++)
        for (int t = 0; t < k; t++)
            for (int j = 0; j < k; j++)
                C[i][j] = (C[i][j] + A[i][t] * B[t][j]) % MOD; // modulo ngay
    return C;
}

Mat power(Mat M, long long n) {
    int k = M.size();
    Mat res(k, vector<long long>(k, 0));
    for (int i = 0; i < k; i++) res[i][i] = 1; // ma trận đơn vị
    while (n > 0) {
        if (n & 1) res = mul(res, M);
        M = mul(M, M);
        n >>= 1;
    }
    return res;
}

int main() {
    long long n;
    cin >> n;
    Mat M = {{1, 1}, {1, 0}};
    Mat P = power(M, n);
    cout << P[0][1] << "\\n"; // M^n = [[F(n+1), F(n)], [F(n), F(n-1)]]
    return 0;
}`,
      explain:
        'Độ phức tạp $O(k^3 \\log n)$ với $k = 2$. Khi $n = 10^{18}$, vòng lặp chạy khoảng 60 lần. Mỗi lần có một phép bình phương $M$ và có thể thêm một phép nhân vào `res`, nên tổng cộng tối đa khoảng 120 lần nhân ma trận $2 \\times 2$. Khi $n = 0$, hàm `power` trả về ma trận đơn vị nên vẫn in đúng $F_0 = 0$.',
    },
    {
      title: 'Đếm đường đi dài đúng L cạnh',
      source: `// Input: V L (V <= 100, L <= 1e18), sau đó ma trận kề V x V (0/1)
// Output: số đường đi dài đúng L cạnh từ đỉnh 1 tới đỉnh V, mod 1e9+7
#include <bits/stdc++.h>
using namespace std;
typedef vector<vector<long long>> Mat;
const long long MOD = 1000000007;

Mat mul(const Mat &A, const Mat &B) {
    int k = A.size(); // cỡ ma trận, ở đây k = V
    Mat C(k, vector<long long>(k, 0));
    for (int i = 0; i < k; i++)
        for (int t = 0; t < k; t++) {
            if (A[i][t] == 0) continue;
            for (int j = 0; j < k; j++)
                C[i][j] = (C[i][j] + A[i][t] * B[t][j]) % MOD;
        }
    return C;
}

int main() {
    int V;
    long long L;
    cin >> V >> L;
    Mat A(V, vector<long long>(V));
    for (auto &row : A)
        for (auto &v : row) cin >> v;
    Mat res(V, vector<long long>(V, 0));
    for (int i = 0; i < V; i++) res[i][i] = 1;
    while (L > 0) { // lũy thừa nhanh A^L
        if (L & 1) res = mul(res, A);
        A = mul(A, A);
        L >>= 1;
    }
    cout << res[0][V - 1] << "\\n"; // A^L[u][v] = số đường đi dài L từ u tới v
    return 0;
}`,
      explain:
        'Độ phức tạp $O(V^3 \\log L)$, tức $O(k^3 \\log n)$ với cỡ ma trận $k = V$ là số đỉnh và số mũ $n = L$ là độ dài đường đi. Đường đi ở đây được phép đi lại đỉnh và cạnh, nên phần tử $(A^L)[u][v]$ đếm đúng các dãy $L$ cạnh nối $u$ tới $v$.',
    },
  ],
};

export default content;
