import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'suffix-array',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Mảng hậu tố** `sa` của xâu `s` độ dài `n` là danh sách vị trí bắt đầu của mọi hậu tố, xếp theo **thứ tự từ điển**. **Mảng LCP**: `lcp[i]` là độ dài tiền tố chung dài nhất của hai hậu tố đứng cạnh nhau `sa[i]` và `sa[i+1]`. Hai mảng này biến nhiều bài về xâu con thành bài trên mảng số.',
        },
        {
          type: 'p',
          text: 'Ý tưởng then chốt: mọi xâu con là **tiền tố của một hậu tố**. Khi các hậu tố đã sắp xếp, những hậu tố có phần đầu giống nhau sẽ đứng sát nhau, nên phần trùng lặp chỉ cần so giữa hai hậu tố kề nhau.',
        },
        {
          type: 'table',
          headers: ['i', 'sa[i]', 'Hậu tố', 'lcp với hậu tố kế tiếp'],
          rows: [
            ['0', '5', '`a`', '1'],
            ['1', '3', '`ana`', '3'],
            ['2', '1', '`anana`', '0'],
            ['3', '0', '`banana`', '0'],
            ['4', '4', '`na`', '2'],
            ['5', '2', '`nana`', '—'],
          ],
        },
        {
          type: 'p',
          text: 'Với `s = banana`: có `6 * 7 / 2 = 21` cách chọn xâu con, tổng `lcp` là `1 + 3 + 0 + 0 + 2 = 6`, nên số **xâu con phân biệt** là `21 - 6 = 15`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Nhân đôi.** Thêm ký tự canh nhỏ nhất (ví dụ mã 0) vào cuối `s`. Bước đầu sắp xếp các đoạn độ dài `1` và gán **lớp** `c[i]`: hai đoạn bằng nhau thì cùng lớp, đoạn nhỏ hơn thì lớp nhỏ hơn.',
            'Đã biết thứ tự các đoạn độ dài `k`. Đoạn độ dài `2k` bắt đầu ở `i` được mô tả bởi cặp `(c[i], c[i+k])`. Sắp xếp theo cặp này (đếm phân phối, nửa sau đã có thứ tự sẵn) cho ta thứ tự các đoạn `2k`, rồi tính lại lớp.',
            'Lặp đến khi `k >= n`: có `log n` vòng, mỗi vòng `O(n)`, tổng `O(n log n)`. Bỏ hậu tố chỉ gồm ký tự canh là được `sa`.',
            '**Kasai.** Gọi `rk[i]` là vị trí của hậu tố `i` trong `sa`. Duyệt `i = 0, 1, ..., n-1` và so hậu tố `i` với hậu tố đứng ngay sau nó trong `sa`. Nhận xét: nếu LCP ở bước `i` là `k` thì ở bước `i+1` nó **ít nhất `k - 1`**, nên chỉ cần giảm `k` đi 1 rồi so tiếp. Tổng `O(n)`.',
            '**Xâu con chung dài nhất** của `A` và `B`: dựng `sa`, `lcp` cho `A#B` (`#` không có trong hai xâu). Đáp án là `max lcp[i]` trên các cặp kề nhau mà một hậu tố bắt đầu trong `A`, hậu tố kia bắt đầu trong `B`.',
          ],
        },
        {
          type: 'table',
          headers: ['Cách dựng', 'Độ phức tạp', 'Khi nào dùng'],
          rows: [
            ['Sắp xếp mọi hậu tố bằng so sánh xâu', '`O(n^2 log n)`', '`n` tới vài nghìn'],
            ['Nhân đôi + `sort` theo cặp', '`O(n log^2 n)`', 'Dễ viết, `n` tới khoảng `10^5`'],
            ['Nhân đôi + đếm phân phối', '`O(n log n)`', '`n` tới `5 * 10^5` trở lên'],
            ['Băm + chặt nhị phân để so hai hậu tố', '`O(n log^2 n)`', 'Khi đã có sẵn code hash'],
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
          title: 'Mẹo dùng LCP',
          text: 'LCP của hai hậu tố bất kỳ ở vị trí `i < j` trong `sa` bằng `min(lcp[i..j-1])`, nên ghép thêm sparse table là trả lời được truy vấn LCP trong `O(1)`. Số xâu con phân biệt luôn là `n(n+1)/2 - tổng lcp`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Ký tự canh phải **nhỏ hơn mọi ký tự** khác và chỉ xuất hiện một lần, kể cả nhỏ hơn dấu ngăn `#` khi nối hai xâu; nếu không, thứ tự hậu tố bị sai. Mảng đếm trong vòng đầu phải đủ chỗ cho mã ký tự (256). Số xâu con `n(n+1)/2` tràn `int` khi `n` cỡ `10^5`, phải dùng `long long`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Mảng hậu tố, LCP, đếm xâu con phân biệt và xâu con chung dài nhất',
      source: `// Input: hai xâu A, B (chữ thường, không có dấu cách)
// Output: số xâu con phân biệt của A, độ dài xâu con chung dài nhất của A và B
#include <bits/stdc++.h>
using namespace std;

vector<int> buildSA(string s) {
    s.push_back(char(0)); // ký tự canh: nhỏ nhất, xuất hiện một lần
    int n = s.size(), K = max(256, n);
    vector<int> p(n), c(n), pn(n), cn(n), cnt(K, 0);
    for (int i = 0; i < n; i++) cnt[(unsigned char)s[i]]++;
    for (int i = 1; i < K; i++) cnt[i] += cnt[i - 1];
    for (int i = n - 1; i >= 0; i--) p[--cnt[(unsigned char)s[i]]] = i;
    int cls = 1; c[p[0]] = 0;
    for (int i = 1; i < n; i++) {
        if (s[p[i]] != s[p[i - 1]]) cls++;
        c[p[i]] = cls - 1;
    }
    for (int k = 1; k < n; k <<= 1) {
        // lùi k: p[i] - k đã được sắp theo nửa sau
        for (int i = 0; i < n; i++) pn[i] = (p[i] - k + n) % n;
        fill(cnt.begin(), cnt.begin() + cls, 0);
        for (int i = 0; i < n; i++) cnt[c[pn[i]]]++;
        for (int i = 1; i < cls; i++) cnt[i] += cnt[i - 1];
        for (int i = n - 1; i >= 0; i--) p[--cnt[c[pn[i]]]] = pn[i];
        cls = 1;
        cn[p[0]] = 0;
        for (int i = 1; i < n; i++) {
            pair<int, int> cur = {c[p[i]], c[(p[i] + k) % n]};
            pair<int, int> pre = {c[p[i - 1]], c[(p[i - 1] + k) % n]};
            if (cur != pre) cls++;
            cn[p[i]] = cls - 1;
        }
        c.swap(cn);
    }
    p.erase(p.begin()); // bỏ hậu tố chỉ gồm ký tự canh
    return p;
}

// lcp[i] = LCP của hậu tố sa[i] và sa[i+1] (Kasai)
vector<int> buildLCP(const string& s, const vector<int>& sa) {
    int n = s.size(), k = 0;
    vector<int> rk(n), lcp(max(n - 1, 0));
    for (int i = 0; i < n; i++) rk[sa[i]] = i;
    for (int i = 0; i < n; i++) {
        if (rk[i] == n - 1) { k = 0; continue; }
        int j = sa[rk[i] + 1];
        while (i + k < n && j + k < n && s[i + k] == s[j + k]) k++;
        lcp[rk[i]] = k;
        if (k > 0) k--; // bước sau LCP giảm tối đa 1
    }
    return lcp;
}

int main() {
    string a, b;
    cin >> a >> b;
    long long n = a.size();
    vector<int> sa = buildSA(a), lcp = buildLCP(a, sa);
    long long distinct = n * (n + 1) / 2;
    for (int x : lcp) distinct -= x;
    string t = a + "#" + b;
    vector<int> sa2 = buildSA(t), lcp2 = buildLCP(t, sa2);
    int best = 0, na = a.size();
    for (int i = 0; i + 1 < (int)sa2.size(); i++)
        if ((sa2[i] < na) != (sa2[i + 1] < na)) // một hậu tố ở A, một ở B
            best = max(best, lcp2[i]);
    cout << distinct << "\\n" << best << "\\n";
    return 0;
}
`,
      explain:
        'Dựng mảng hậu tố `O(n log n)`, Kasai `O(n)`. Chú ý ký tự canh mã 0 nhỏ hơn dấu `#`, và LCP không thể vượt qua `#` vì nó chỉ xuất hiện một lần.',
    },
  ],
};

export default content;
