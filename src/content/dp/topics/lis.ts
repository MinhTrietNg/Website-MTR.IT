import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'lis',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Cho dãy $a$. Chọn ra một số phần tử, giữ nguyên thứ tự nhưng không cần liền nhau, sao cho chúng tăng dần. Hỏi **dãy con tăng dài nhất** (Longest Increasing Subsequence, LIS) dài bao nhiêu?',
        },
        {
          type: 'p',
          text: 'Ví dụ dãy `3 1 4 1 5 9 2 6` có một LIS là `1 4 5 9` (hoặc `1 4 5 6`), dài 4.',
        },
        {
          type: 'p',
          text: 'Cách dễ nghĩ: gọi $\\mathit{dp}[i]$ là độ dài LIS kết thúc tại $a[i]$. Phần tử đứng ngay trước $a[i]$ trong dãy con là một $a[j]$ nào đó với $j < i$ và $a[j] < a[i]$.',
        },
        {
          type: 'p',
          text: 'Cách nhanh hơn giữ mảng $\\mathit{tails}$, trong đó $\\mathit{tails}[k]$ là phần tử cuối nhỏ nhất của một dãy con tăng dài $k + 1$. Phần tử cuối càng nhỏ thì càng dễ nối thêm.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            '**Bản $O(n^2)$**: $\\mathit{dp}[i]$ bằng 1 cộng giá trị $\\mathit{dp}[j]$ lớn nhất trên mọi $j < i$ có $a[j] < a[i]$. Nếu không có $j$ nào như vậy thì $\\mathit{dp}[i] = 1$. Đáp án là giá trị $\\mathit{dp}[i]$ lớn nhất.',
            '**Bản $O(n \\log n)$**: với mỗi $x = a[i]$, tìm `pos = lower_bound(tails, x)`, tức vị trí đầu tiên có $\\mathit{tails}[\\mathit{pos}] \\ge x$. Nếu $\\mathit{pos}$ bằng độ dài $\\mathit{tails}$ thì thêm $x$ vào cuối, ngược lại gán `tails[pos] = x`. Đáp án là độ dài $\\mathit{tails}$.',
            '**Không giảm** (cho phép bằng nhau): thay `lower_bound` bằng `upper_bound` ở bản $O(n \\log n)$, hoặc dùng điều kiện $a[j] \\le a[i]$ ở bản $O(n^2)$.',
            '**Truy vết**: lưu thêm $\\mathit{idx}[k]$, tức chỉ số trong $a$ của phần tử đang nằm ở $\\mathit{tails}[k]$. Khi xử lý $a[i]$, gán `par[i] = idx[pos - 1]`. Cuối cùng đi ngược theo $\\mathit{par}$ từ phần tử cuối của dãy dài nhất.',
          ],
        },
        {
          type: 'p',
          text: 'Mỗi lần gọi `lower_bound` là một lần tìm kiếm nhị phân tốn $O(\\log n)$, nên cả thuật toán chạy trong $O(n \\log n)$. Tìm kiếm nhị phân bỏ đi một nửa sau mỗi bước, nên chỉ cần $\\log n$ bước (cơ số 2), khoảng 20 bước khi $n = 10^6$.',
        },
        {
          type: 'table',
          headers: ['$x$', 'Vị trí `lower_bound`', '$\\mathit{tails}$ sau bước', '$\\mathit{dp}[i]$ bản $O(n^2)$'],
          rows: [
            ['3', '0 (thêm)', '3', '1'],
            ['1', '0 (thay 3)', '1', '1'],
            ['4', '1 (thêm)', '1 4', '2'],
            ['1', '0 (thay 1)', '1 4', '1'],
            ['5', '2 (thêm)', '1 4 5', '3'],
            ['9', '3 (thêm)', '1 4 5 9', '4'],
            ['2', '1 (thay 4)', '1 2 5 9', '2'],
            ['6', '3 (thay 9)', '1 2 5 6', '4'],
          ],
        },
        {
          type: 'p',
          text: 'Chú ý rằng mảng $\\mathit{tails}$ cuối cùng là `1 2 5 6` nhưng đó không phải một dãy con, vì 2 đứng sau 5 trong $a$. Chỉ độ dài là đúng. Muốn in dãy phải truy vết bằng $\\mathit{par}$, kết quả là `1 4 5 6`.',
        },
        {
          type: 'p',
          text: 'Bài xếp hộp, xếp cặp cũng dùng LIS. Mỗi vật có hai số $(a, b)$, cần chuỗi dài nhất mà cả $a$ và $b$ đều tăng. Sắp xếp theo $a$ tăng, khi $a$ bằng nhau thì xếp $b$ giảm, rồi tìm LIS trên dãy $b$. Xếp $b$ giảm để hai vật cùng $a$ không thể cùng vào dãy.',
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
          text: 'Với $n \\le 5000$, dùng bản $O(n^2)$ cho dễ đúng. Khi $n$ tới $10^5$ hoặc $10^6$ thì phải dùng mảng $\\mathit{tails}$ cùng `lower_bound`. Tăng chặt dùng `lower_bound`, không giảm dùng `upper_bound`.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'In thẳng mảng `tails` làm dãy con đáp án là sai. Nhầm `lower_bound` với `upper_bound` khi dãy có phần tử bằng nhau sẽ ra sai độ dài. Ở bài xếp cặp, quên xếp $b$ giảm khi $a$ bằng nhau thì sẽ đếm dư.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'LIS O(n log n) có truy vết',
      source: `// Input: n, sau đó n số nguyên a[0..n-1]
// Output: độ dài LIS (tăng chặt); một dãy con tăng dài nhất
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<long long> a(n);
    for (auto &x : a) cin >> x;

    vector<long long> tails;   // tails[k]: phần tử cuối nhỏ nhất của dãy dài k+1
    vector<int> idx;           // idx[k]: chỉ số của tails[k] trong a
    vector<int> par(n, -1);    // par[i]: phần tử đứng trước a[i] trong dãy con
    for (int i = 0; i < n; i++) {
        // tăng chặt: lower_bound; không giảm: đổi thành upper_bound
        int pos = lower_bound(tails.begin(), tails.end(), a[i]) - tails.begin();
        if (pos > 0) par[i] = idx[pos - 1];
        if (pos == (int)tails.size()) {
            tails.push_back(a[i]);
            idx.push_back(i);
        } else {
            tails[pos] = a[i];
            idx[pos] = i;
        }
    }

    int len = tails.size();
    vector<long long> seq;
    for (int i = idx[len - 1]; i != -1; i = par[i]) seq.push_back(a[i]);
    reverse(seq.begin(), seq.end());

    cout << len << "\\n";
    for (long long x : seq) cout << x << ' ';
    cout << "\\n";
    return 0;
}`,
      explain:
        'Chạy trong $O(n \\log n)$ thời gian và $O(n)$ bộ nhớ. Mảng `tails` chỉ cho độ dài, dãy con thật phải lấy theo `par`. Chương trình cần $n \\ge 1$.',
    },
  ],
};

export default content;
