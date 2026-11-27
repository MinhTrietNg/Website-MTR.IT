import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'sorting-algorithms',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Sắp xếp** là đổi chỗ các phần tử để dãy tăng dần (hoặc giảm dần). Trên dãy đã sắp, ta dễ tìm số lớn nhất, số nhỏ nhất và các số trùng nhau, việc tìm kiếm cũng nhanh hơn.',
        },
        {
          type: 'list',
          items: [
            '**Sắp xếp chọn**: tìm số nhỏ nhất trong phần chưa sắp rồi đổi nó lên đầu phần đó.',
            '**Sắp xếp chèn**: lấy từng số và chèn vào đúng chỗ trong phần đầu đã sắp, giống cách xếp bài trên tay.',
            '**Nổi bọt**: so hai số kề nhau, sai thứ tự thì đổi chỗ. Sau mỗi lượt, số lớn nhất của phần chưa sắp được đẩy về cuối.',
            '**Merge sort**: chia đôi dãy, sắp mỗi nửa bằng đệ quy, rồi trộn hai nửa đã sắp.',
            '**Quicksort**: chọn một số làm chốt, đưa số nhỏ hơn sang trái và số lớn hơn sang phải, rồi sắp từng bên.',
            '**Counting sort**: khi giá trị nhỏ, ví dụ từ 0 đến $10^6$, đếm mỗi giá trị xuất hiện mấy lần rồi in ra theo thứ tự.',
          ],
        },
        {
          type: 'p',
          text: 'Ví dụ, trộn hai nửa đã sắp là dãy 2, 5, 8 và dãy 1, 6. Mỗi lần ta so hai số đứng đầu và lấy số nhỏ hơn, lần lượt được 1, 2, 5, 6, 8. Kết quả là dãy 1, 2, 5, 6, 8.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'p',
          text: 'Bảng dưới so sánh các cách trên. Merge sort chia đôi dãy tới khi mỗi phần chỉ còn một phần tử, nên có khoảng $\\log n$ tầng (logarit cơ số 2), tức chừng 20 tầng khi $n = 10^6$.',
        },
        {
          type: 'table',
          headers: ['Thuật toán', 'Thời gian', 'Bộ nhớ thêm', 'Ổn định?'],
          rows: [
            ['Chọn', '$O(n^2)$', '$O(1)$', 'Không'],
            ['Chèn', '$O(n^2)$, gần $O(n)$ khi dãy gần sắp', '$O(1)$', 'Có'],
            ['Nổi bọt', '$O(n^2)$', '$O(1)$', 'Có'],
            ['Merge sort', '$O(n \\log n)$', '$O(n)$', 'Có'],
            ['Quicksort', 'Trung bình $O(n \\log n)$, xấu nhất $O(n^2)$', '$O(\\log n)$ cho đệ quy', 'Không'],
            ['Counting sort', '$O(n + K)$, với $K$ là giá trị lớn nhất', '$O(K)$', 'Có (nếu cài theo vị trí)'],
          ],
        },
        {
          type: 'p',
          text: '**Ổn định (stable)** nghĩa là hai phần tử bằng nhau giữ nguyên thứ tự ban đầu. Ví dụ, khi sắp danh sách học sinh theo điểm, hai học sinh bằng điểm vẫn đứng theo thứ tự như trong danh sách cũ.',
        },
        {
          type: 'steps',
          items: [
            'Merge sort đoạn $[l, r]$: nếu $l \\ge r$ thì dừng.',
            'Lấy `m = (l + r) / 2`, rồi sắp hai đoạn $[l, m]$ và $[m + 1, r]$ bằng đệ quy.',
            'Trộn hai nửa bằng hai con trỏ $i$, $j$ đặt ở đầu mỗi nửa. Mỗi lần lấy số nhỏ hơn đưa vào mảng phụ; khi hai số bằng nhau thì lấy số bên trái.',
            'Chép phần còn lại rồi chép mảng phụ về mảng chính. Đệ quy có khoảng $\\log n$ tầng, mỗi tầng tốn $O(n)$.',
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          text: 'Bài tập thêm: đếm số **nghịch thế**, tức số cặp $i < j$ mà $a[i] > a[j]$, bằng cách sửa bước trộn. Cách làm chính cho bài này được dạy ở chủ đề Fenwick tree.',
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
          text: 'Đi thi thường dùng `sort` có sẵn. Tự cài merge sort khi cần sửa bước trộn. Dùng counting sort khi giá trị nhỏ mà $n$ lớn.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Trong bước trộn phải viết `a[i] <= a[j]`; viết `a[i] < a[j]` sẽ làm mất tính ổn định. Quên chép phần còn lại của một nửa thì kết quả sai. Đặt mảng phụ cục bộ trong hàm đệ quy thì chương trình chạy chậm.',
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
        'Thời gian là $O(n \\log n)$ trong mọi trường hợp, bộ nhớ thêm là $O(n)$ cho mảng phụ. Mảng phụ được cấp phát một lần ở ngoài hàm, nên không tốn thời gian tạo lại ở mỗi lời gọi.',
    },
  ],
};

export default content;
