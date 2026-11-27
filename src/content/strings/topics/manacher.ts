import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'manacher',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Xâu đối xứng (palindrome) đọc xuôi hay ngược đều như nhau, ví dụ `"aba"`, `"abba"`. Mỗi xâu con đối xứng có một **tâm**: là một ký tự (độ dài lẻ) hoặc khe giữa hai ký tự (độ dài chẵn). Bài toán: với **mọi tâm**, tìm bán kính đối xứng lớn nhất, từ đó suy ra xâu con đối xứng dài nhất và số xâu con đối xứng.',
        },
        {
          type: 'p',
          text: 'Để khỏi xét riêng chẵn và lẻ, chèn `#` vào giữa và hai đầu: `"aa"` thành `"#a#a#"`. Khi đó mọi tâm đều là một ký tự của xâu mới `t`. Gọi `d[i]` là số ký tự lớn nhất sao cho `t[i-k] == t[i+k]` với mọi `k < d[i]`. Ví dụ với `t = "#a#a#"`: `d = 1 2 3 2 1`. Tại `i = 2` (khe giữa hai chữ `a`), `d = 3`, ứng với `"aa"`.',
        },
        {
          type: 'p',
          text: 'Mấu chốt của Manacher giống soi gương: nếu `i` nằm trong một xâu đối xứng lớn `[l, r]` đã biết, thì quanh `i` trông giống hệt quanh điểm đối xứng `j = l + r - i`. Ta lấy sẵn `d[j]` (chặn trong `[l, r]`) rồi chỉ mở rộng thêm phần chưa biết.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Dựng `t` dài `2n + 1`: `t[2i] = #`, `t[2i + 1] = s[i]`. Đặt `l = 0`, `r = -1` (xâu đối xứng có `r` xa nhất).',
            'Với mỗi `i`: nếu `i > r` thì `k = 1`, ngược lại `k = min(d[l + r - i], r - i + 1)`.',
            'Trong khi `i - k >= 0`, `i + k < 2n + 1` và `t[i - k] == t[i + k]`: tăng `k`. Gán `d[i] = k`.',
            'Nếu `i + k - 1 > r` thì cập nhật `l = i - k + 1`, `r = i + k - 1`.',
            'Kết quả: xâu đối xứng tại tâm `i` dài nhất `d[i] - 1` ký tự của `s`, bắt đầu ở `(i - d[i] + 1) / 2`; số xâu con đối xứng có tâm `i` là `d[i] / 2`. Cộng lại cho mọi `i` được tổng số xâu con đối xứng.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách làm', 'Ý tưởng', 'Độ phức tạp'],
          rows: [
            ['Vét mọi tâm', 'Mở rộng từng tâm tới khi sai', '`O(n²)`'],
            ['Hash', 'Hash xuôi và hash xâu đảo; tại mỗi tâm chặt nhị phân bán kính', '`O(n log n)`, có rủi ro đụng độ'],
            ['Manacher', 'Mượn kết quả qua tâm gương, chỉ mở rộng phần mới', '`O(n)`, chính xác tuyệt đối'],
          ],
        },
        {
          type: 'p',
          text: 'Vì sao `O(n)`: mỗi lần vòng `while` tăng `k` mà vượt qua `r` thì `r` cũng tăng theo; còn phần nằm trong `[l, r]` đã được lấy sẵn từ `d[j]` mà không so lại. Biên `r` chỉ tăng, tối đa tới `2n`.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Mẹo',
          text: 'Cách chèn `#` cho một mảng `d` duy nhất, đỡ phải viết hai phiên bản chẵn và lẻ. Số xâu con đối xứng có thể tới `n(n+1)/2`, phải cộng vào `long long`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Quên chặn `min(d[l + r - i], r - i + 1)` sẽ lấy bán kính vượt ra ngoài `[l, r]`, nơi chưa chắc còn đối xứng. Khi đổi chỉ số giữa `t` và `s`, hãy thử tay với `"a"` và `"aa"` trước khi nộp.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Manacher: xâu con đối xứng dài nhất và số xâu con đối xứng',
      source: `// Input: một xâu s (không chứa ký tự '#', không có dấu cách)
// Output: dòng 1 độ dài và xâu con đối xứng dài nhất, dòng 2 số xâu con đối xứng
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    cin >> s;
    int n = s.size();
    // t = #s0#s1#...#s(n-1)#, mọi tâm đều là một ký tự của t
    string t(2 * n + 1, '#');
    for (int i = 0; i < n; i++) t[2 * i + 1] = s[i];
    int m = t.size();

    vector<int> d(m, 0);
    int l = 0, r = -1; // xâu đối xứng [l, r] có r xa nhất
    for (int i = 0; i < m; i++) {
        int k = (i > r) ? 1 : min(d[l + r - i], r - i + 1); // mượn qua tâm gương
        while (i - k >= 0 && i + k < m && t[i - k] == t[i + k]) k++;
        d[i] = k;
        if (i + k - 1 > r) {
            l = i - k + 1;
            r = i + k - 1;
        }
    }

    int bestLen = 0, bestStart = 0;
    long long total = 0;
    for (int i = 0; i < m; i++) {
        int len = d[i] - 1; // độ dài trong xâu gốc s
        if (len > bestLen) {
            bestLen = len;
            bestStart = (i - d[i] + 1) / 2;
        }
        total += d[i] / 2; // số xâu đối xứng có tâm i
    }
    cout << bestLen << " " << s.substr(bestStart, bestLen) << "\\n";
    cout << total << "\\n";
    return 0;
}
`,
      explain:
        'Biên phải `r` chỉ tăng nên thuật toán chạy `O(n)`, bộ nhớ `O(n)`. Tổng số xâu con đối xứng dùng `long long` vì có thể tới cỡ `n²/2`.',
    },
  ],
};

export default content;
