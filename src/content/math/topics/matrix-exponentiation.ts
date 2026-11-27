import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'matrix-exponentiation',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Nhiều dãy số được cho bởi công thức truy hồi **tuyến tính**, ví dụ Fibonacci `F(n) = F(n − 1) + F(n − 2)`. Tính lần lượt mất `O(n)`, không chạy nổi khi `n = 10^18`.',
        },
        {
          type: 'p',
          text: 'Mẹo: gom các số hạng liên tiếp thành một vector, và một bước truy hồi trở thành **phép nhân với một ma trận cố định** `M`. Với Fibonacci: `(F(n+1), F(n)) = M · (F(n), F(n−1))` với `M = [[1, 1], [1, 0]]`. Đi `n` bước nghĩa là nhân với `M^n`, và `M^n` tính bằng lũy thừa nhanh chỉ mất `O(log n)` phép nhân ma trận.',
        },
        {
          type: 'p',
          text: 'Ví dụ `n = 10 = 8 + 2`: `M^10 = M^8 · M^2 = [[89, 55], [55, 34]]`, nên `F(10) = 55`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Chọn trạng thái: vector gồm `k` số hạng gần nhất nếu truy hồi bậc `k`.',
            'Lập ma trận chuyển `M` cỡ `k × k`: dòng đầu là các hệ số của công thức, các dòng sau "dời" số hạng xuống một vị trí.',
            'Nhân hai ma trận: `C[i][j] = Σ A[i][t] · B[t][j]` (lấy modulo sau mỗi phép nhân). Mất `O(k^3)`.',
            'Tính `M^n` như lũy thừa nhanh: bắt đầu từ ma trận đơn vị `I`; nếu bit thấp nhất của `n` là 1 thì `res = res · M`; rồi `M = M · M`, `n = n / 2`. Tổng `O(k^3 log n)`.',
            '**Đếm đường đi:** với `A` là ma trận kề của đồ thị, phần tử `A^k[u][v]` là số đường đi (được lặp đỉnh) dài đúng `k` cạnh từ `u` tới `v`.',
          ],
        },
        {
          type: 'table',
          headers: ['Lũy thừa', 'Ma trận', 'Ghi chú'],
          rows: [
            ['M^1', '`[[1, 1], [1, 0]]`', 'Ma trận gốc'],
            ['M^2', '`[[2, 1], [1, 1]]`', 'Bit 1 của 10 bật: nhân vào kết quả'],
            ['M^4', '`[[5, 3], [3, 2]]`', 'Bit 2 tắt: bỏ qua'],
            ['M^8', '`[[34, 21], [21, 13]]`', 'Bit 3 bật: nhân vào kết quả'],
            ['M^10 = M^8 · M^2', '`[[89, 55], [55, 34]]`', '`F(11) = 89, F(10) = 55`'],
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
          title: 'Mẹo cài đặt',
          text: 'Viết sẵn kiểu `Mat` là `vector<vector<long long>>` cùng hai hàm `mul` và `power`, dùng lại cho mọi bài. Truy hồi có hằng số, ví dụ `f(n) = f(n−1) + f(n−2) + 3`, thì thêm số `1` vào vector trạng thái.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Mỗi tích `A[i][t] · B[t][j]` cỡ `10^18`: phải lấy modulo **ngay sau mỗi phép nhân**, nếu cộng dồn nhiều tích rồi mới modulo sẽ tràn `long long`. Đọc `n` bằng `long long`. Ma trận cỡ `k > 100` với `log n = 60` sẽ quá chậm vì `O(k^3 log n)`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Số Fibonacci thứ n với n tới 1e18',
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
      explain: 'Độ phức tạp `O(k^3 log n)` với `k = 2`, khoảng 60 lần nhân ma trận. Chú ý trường hợp `n = 0` cho ma trận đơn vị nên vẫn in đúng `F(0) = 0`.',
    },
    {
      title: 'Đếm đường đi dài đúng k cạnh',
      source: `// Input: n k (n <= 100, k <= 1e18), sau đó ma trận kề n x n (0/1)
// Output: số đường đi dài đúng k cạnh từ đỉnh 1 tới đỉnh n, mod 1e9+7
#include <bits/stdc++.h>
using namespace std;
typedef vector<vector<long long>> Mat;
const long long MOD = 1000000007;

Mat mul(const Mat &A, const Mat &B) {
    int n = A.size();
    Mat C(n, vector<long long>(n, 0));
    for (int i = 0; i < n; i++)
        for (int t = 0; t < n; t++) {
            if (A[i][t] == 0) continue;
            for (int j = 0; j < n; j++)
                C[i][j] = (C[i][j] + A[i][t] * B[t][j]) % MOD;
        }
    return C;
}

int main() {
    int n;
    long long k;
    cin >> n >> k;
    Mat A(n, vector<long long>(n));
    for (auto &row : A)
        for (auto &v : row) cin >> v;
    Mat res(n, vector<long long>(n, 0));
    for (int i = 0; i < n; i++) res[i][i] = 1;
    while (k > 0) { // lũy thừa nhanh A^k
        if (k & 1) res = mul(res, A);
        A = mul(A, A);
        k >>= 1;
    }
    cout << res[0][n - 1] << "\\n"; // A^k[u][v] = số đường đi dài k từ u tới v
    return 0;
}`,
      explain: 'Độ phức tạp `O(n^3 log k)`. Đường đi ở đây được phép đi lại đỉnh và cạnh; mỗi phần tử `A^k[u][v]` đếm đúng các dãy `k` cạnh nối `u` tới `v`.',
    },
  ],
};

export default content;
