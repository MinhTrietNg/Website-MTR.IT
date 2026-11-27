import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'sorting-algorithms',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Sắp xếp** là đổi chỗ các phần tử để dãy tăng dần (hoặc giảm dần). Dãy đã sắp thì dễ tìm số lớn nhất, nhỏ nhất, số trùng nhau và tìm kiếm nhanh hơn.',
        },
        {
          type: 'list',
          items: [
            '**Sắp xếp chọn:** tìm số nhỏ nhất trong phần chưa sắp, đổi nó lên đầu phần đó.',
            '**Sắp xếp chèn:** lấy từng số, chèn vào đúng chỗ trong phần đầu đã sắp, như xếp bài trên tay.',
            '**Nổi bọt:** so hai số kề nhau, sai thứ tự thì đổi; sau mỗi lượt, số lớn nhất "nổi" về cuối.',
            '**Merge sort:** chia đôi dãy, sắp mỗi nửa bằng đệ quy, rồi **trộn** hai nửa đã sắp.',
            '**Quicksort:** chọn một số làm chốt, đưa số nhỏ hơn sang trái, lớn hơn sang phải, rồi sắp mỗi bên.',
            '**Counting sort:** khi giá trị nhỏ (ví dụ `0..10^6`), đếm mỗi giá trị xuất hiện mấy lần rồi in ra theo thứ tự.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ trộn hai nửa đã sắp `[2, 5, 8]` và `[1, 6]`: so hai số đầu, lấy số nhỏ hơn: 1, rồi 2, rồi 5, rồi 6, rồi 8. Kết quả `[1, 2, 5, 6, 8]`.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'table',
          headers: ['Thuật toán', 'Thời gian', 'Bộ nhớ thêm', 'Ổn định?'],
          rows: [
            ['Chọn', '`O(n^2)`', '`O(1)`', 'Không'],
            ['Chèn', '`O(n^2)`, gần `O(n)` khi dãy gần sắp', '`O(1)`', 'Có'],
            ['Nổi bọt', '`O(n^2)`', '`O(1)`', 'Có'],
            ['Merge sort', '`O(n log n)`', '`O(n)`', 'Có'],
            ['Quicksort', 'Trung bình `O(n log n)`, xấu nhất `O(n^2)`', '`O(log n)` cho đệ quy', 'Không'],
            ['Counting sort', '`O(n + V)`, `V` là giá trị lớn nhất', '`O(V)`', 'Có (nếu cài theo vị trí)'],
          ],
        },
        {
          type: 'p',
          text: '**Ổn định (stable)** nghĩa là hai phần tử bằng nhau giữ nguyên thứ tự ban đầu. Điều này quan trọng khi sắp các bạn học sinh theo điểm mà muốn bạn đứng trước vẫn đứng trước.',
        },
        {
          type: 'steps',
          items: [
            'Merge sort đoạn `[l, r]`: nếu `l >= r` thì dừng.',
            'Lấy `m = (l + r) / 2`, sắp `[l, m]` và `[m + 1, r]` bằng đệ quy.',
            'Trộn: hai con trỏ `i`, `j` ở đầu hai nửa; lấy số nhỏ hơn đưa vào mảng phụ, khi bằng nhau lấy bên trái.',
            'Chép phần còn lại rồi chép mảng phụ về mảng chính. Có `log n` tầng, mỗi tầng `O(n)`.',
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          text: 'Bài tập: đếm số **nghịch thế** (cặp `i < j` mà `a[i] > a[j]`) bằng cách sửa bước trộn. Cách dạy chính cho bài này nằm ở chủ đề Fenwick tree.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Khi nào tự cài',
          text: 'Đi thi thường dùng `sort` có sẵn. Tự cài merge sort khi cần sửa bước trộn; dùng counting sort khi giá trị nhỏ và `n` rất lớn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Trong bước trộn, viết `a[i] < a[j]` thay vì `a[i] <= a[j]` sẽ làm mất tính ổn định. Quên chép phần còn lại của một nửa hoặc đặt mảng phụ cục bộ trong hàm đệ quy cũng hay gây sai hoặc chậm.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Merge sort',
      source: `// Input: n, sau đó n số nguyên
// Output: dãy sau khi sắp xếp tăng dần
#include <bits/stdc++.h>
using namespace std;

vector<long long> a, tmp;

// Sắp xếp đoạn a[l..r]
void mergeSort(int l, int r) {
    if (l >= r) return;                 // đoạn 0 hoặc 1 phần tử: đã sắp
    int m = (l + r) / 2;
    mergeSort(l, m);
    mergeSort(m + 1, r);
    int i = l, j = m + 1, k = l;
    while (i <= m && j <= r) {
        if (a[i] <= a[j]) tmp[k++] = a[i++];   // <= để giữ tính ổn định
        else tmp[k++] = a[j++];
    }
    while (i <= m) tmp[k++] = a[i++];   // chép phần còn lại
    while (j <= r) tmp[k++] = a[j++];
    for (int t = l; t <= r; t++) a[t] = tmp[t];
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    a.resize(n);
    tmp.resize(n);                      // mảng phụ dùng chung, cấp phát một lần
    for (auto &x : a) cin >> x;
    mergeSort(0, n - 1);
    for (int i = 0; i < n; i++) cout << a[i] << " \\n"[i == n - 1];
    return 0;
}
`,
      explain:
        'Thời gian `O(n log n)` trong mọi trường hợp, bộ nhớ thêm `O(n)` cho mảng phụ. Mảng phụ được cấp phát một lần ở ngoài để không tốn thời gian tạo lại trong mỗi lời gọi.',
    },
  ],
};

export default content;
