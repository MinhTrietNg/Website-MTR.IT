import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'inclusion-exclusion',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Khi đếm các phần tử thỏa **ít nhất một** trong nhiều điều kiện, cộng thẳng số lượng của từng điều kiện sẽ bị đếm trùng. Nguyên lý bao hàm loại trừ sửa lỗi đó: cộng các tập đơn, **trừ** các giao đôi, **cộng** lại các giao ba, cứ thế đổi dấu.',
        },
        {
          type: 'p',
          text: 'Công thức: `|A1 ∪ ... ∪ Ak| = Σ|A_i| − Σ|A_i ∩ A_j| + Σ|A_i ∩ A_j ∩ A_l| − ...`. Một giao gồm `t` tập mang dấu `+` nếu `t` lẻ, dấu `−` nếu `t` chẵn.',
        },
        {
          type: 'p',
          text: 'Ví dụ: đếm số trong `1..30` **không** chia hết cho 2, 3, 5. Số chia hết cho ít nhất một trong ba số là `(15 + 10 + 6) − (5 + 3 + 2) + 1 = 22`. Vậy đáp án là `30 − 22 = 8` (đó là 1, 7, 11, 13, 17, 19, 23, 29).',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đánh số `k` điều kiện từ `0` đến `k − 1`. Mỗi tập con điều kiện ứng với một `mask` từ `1` đến `2^k − 1`.',
            'Với mỗi `mask`, tính kích thước phần giao (ví dụ: `N / tích các số nguyên tố được chọn`).',
            'Nếu `__builtin_popcount(mask)` lẻ thì cộng, chẵn thì trừ. Tổng thu được là số phần tử thỏa ít nhất một điều kiện.',
            'Muốn đếm phần tử **không** thỏa điều kiện nào thì lấy tổng số trừ đi kết quả trên. Độ phức tạp `O(2^k · k)`.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài toán', 'Điều kiện "xấu" A_i', 'Công thức'],
          rows: [
            ['Số trong 1..N không chia hết cho p1..pk', 'Chia hết cho pi', '`Σ (−1)^|S| · N / tích(S)` trên mọi tập con S'],
            ['Toàn ánh từ n phần tử lên k phần tử', 'Phần tử thứ i của đích không được dùng', '`Σ (−1)^i · C(k, i) · (k − i)^n`, i từ 0 đến k'],
            ['Hoán vị không có điểm bất động (D(n))', 'Vị trí i giữ nguyên', '`Σ (−1)^i · C(n, i) · (n − i)!`; hoặc `D(n) = (n − 1)(D(n − 1) + D(n − 2))`'],
            ['Ví dụ nhỏ', '', '`D(1)=0, D(2)=1, D(3)=2, D(4)=9`; toàn ánh 3 → 2: `8 − 2 + 0 = 6`'],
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
          title: 'Nhận dạng bài',
          text: 'Thấy cụm "không chia hết cho số nào", "mỗi loại xuất hiện ít nhất một lần", "không ai về đúng chỗ" thì nghĩ ngay tới bao hàm loại trừ. Khi các giao cùng cỡ có cùng kích thước (như toàn ánh, D(n)) thì gộp bằng `C(k, i)` thay vì duyệt `2^k` mask.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tích các số được chọn có thể vượt `10^18` và tràn `long long`. Trước khi nhân, kiểm tra `prod > N / p`: nếu đúng thì giao rỗng, bỏ qua mask đó. Khi tính theo modulo, cộng thêm `MOD` sau phép trừ để không ra số âm.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Đếm số trong 1..N không chia hết cho các số nguyên tố cho trước',
      source: `// Input: N k (N <= 1e18, k <= 20), dòng sau là k số nguyên tố phân biệt
// Output: số lượng x trong [1, N] không chia hết cho số nào trong k số
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    long long n;
    int k;
    cin >> n >> k;
    vector<long long> p(k);
    for (auto &x : p) cin >> x;

    long long bad = 0; // số phần tử chia hết cho ít nhất một p[i]
    for (int mask = 1; mask < (1 << k); mask++) {
        long long prod = 1;
        bool tooBig = false;
        for (int i = 0; i < k; i++) {
            if (mask >> i & 1) {
                // kiểm tra trước khi nhân để không tràn số
                if (prod > n / p[i]) { tooBig = true; break; }
                prod *= p[i];
            }
        }
        if (tooBig) continue; // tích > N thì phần giao rỗng
        long long cnt = n / prod;
        if (__builtin_popcount(mask) % 2 == 1) bad += cnt; // lẻ: cộng
        else bad -= cnt;                                   // chẵn: trừ
    }
    cout << n - bad << "\\n";
    return 0;
}`,
      explain: 'Độ phức tạp `O(2^k · k)`, chạy tốt với `k ≤ 20`. Điểm mấu chốt là dấu theo số bit của mask và kiểm tra tràn số trước mỗi phép nhân.',
    },
  ],
};

export default content;
