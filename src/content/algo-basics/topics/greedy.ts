import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'greedy',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: '**Tham lam** là cách giải mà ở mỗi bước ta chọn phương án có lợi nhất ngay lúc đó và không quay lại sửa. Cách này chạy nhanh, thường chỉ cần sắp xếp rồi duyệt một lượt, nhưng chỉ đúng với một số bài. Vì vậy việc chính khi dùng tham lam là kiểm tra chiến lược có đúng không.',
        },
        {
          type: 'p',
          text: 'Ví dụ có sáu cuộc họp $[1, 4]$, $[3, 5]$, $[0, 6]$, $[5, 7]$, $[8, 9]$, $[5, 9]$, cần chọn nhiều cuộc họp nhất mà không có hai cuộc nào trùng giờ. Chiến lược tham lam đúng là ưu tiên cuộc họp kết thúc sớm nhất. Chọn $[1, 4]$, bỏ $[3, 5]$ và $[0, 6]$ vì trùng giờ, chọn $[5, 7]$, chọn $[8, 9]$, bỏ $[5, 9]$. Kết quả là 3 cuộc họp.',
        },
        {
          type: 'p',
          text: 'Vì sao cách này đúng? Trong một lời giải tốt nhất bất kỳ, ta luôn thay được cuộc họp đầu tiên bằng cuộc kết thúc sớm nhất mà số cuộc họp không giảm. Cách chứng minh này gọi là **lập luận đổi chỗ**.',
        },
        {
          type: 'p',
          text: 'Ngược lại, muốn bác bỏ một chiến lược thì chỉ cần một phản ví dụ. Chẳng hạn, chiến lược chọn cuộc họp ngắn nhất trước sai với ba cuộc $[1, 5]$, $[4, 7]$, $[6, 10]$. Nó chọn $[4, 7]$ nên chỉ được 1 cuộc, trong khi đáp án là 2.',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đoán một tiêu chí chọn, thường gắn với việc sắp xếp theo đầu mút, theo giá trị hay theo tỉ lệ.',
            'Thử tìm phản ví dụ với dữ liệu nhỏ, hoặc viết chương trình vét cạn để so sánh với tham lam.',
            'Nếu không tìm được phản ví dụ, chứng minh bằng đổi chỗ: đổi một bước của lời giải tối ưu thành bước tham lam mà kết quả không xấu đi.',
            'Cài đặt thường là sắp xếp rồi duyệt một lượt, có khi kèm `priority_queue`.',
          ],
        },
        {
          type: 'p',
          text: 'Phần tốn thời gian nhất thường là sắp xếp, mất $O(n \\log n)$. Ở đây $\\log n$ là số lần nhân đôi từ 1 lên tới $n$, chỉ khoảng 17 khi $n = 10^5$.',
        },
        {
          type: 'table',
          headers: ['Bài', 'Chiến lược tham lam', 'Ghi chú'],
          rows: [
            ['Chọn nhiều đoạn không giao nhau', 'Sắp theo đầu mút phải tăng dần, nhận đoạn nếu không chạm đoạn vừa nhận', 'Đúng'],
            ['Đổi tiền ít tờ nhất', 'Lấy tờ mệnh giá lớn nhất còn dùng được', 'Đúng với mệnh giá 1, 2, 5, 10, …; sai với mệnh giá 1, 3, 4 và số tiền 6, vì tham lam lấy $4 + 1 + 1$ còn cách tối ưu là $3 + 3$'],
            ['Ghép cặp sao cho tổng lớn nhất là nhỏ nhất', 'Sắp xếp, ghép số nhỏ nhất với số lớn nhất', 'Đúng'],
            ['Xếp lịch có hạn chót, mỗi việc 1 đơn vị thời gian', 'Duyệt theo hạn chót tăng dần, đưa việc vào heap; số việc trong heap vượt hạn thì bỏ việc lãi ít nhất', 'Đúng, dùng `priority_queue`'],
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Mở rộng THPT: tham lam có hoàn tác',
          text: 'Bài xếp lịch ở trên dùng **tham lam có hoàn tác** (regret greedy). Ta cứ nhận việc trước. Khi vi phạm điều kiện, ta bỏ lựa chọn tệ nhất đang giữ trong heap.',
        },
      ],
    },
    {
      heading: 'Ghi nhớ khi thi',
      blocks: [
        {
          type: 'callout',
          tone: 'tip',
          title: 'Kiểm tra trước khi nộp',
          text: 'Viết thêm một chương trình vét cạn cho $n$ nhỏ, sinh test ngẫu nhiên rồi so với kết quả tham lam. Trong phòng thi, cách này phát hiện tham lam sai nhanh nhất.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Một chiến lược tham lam nghe có vẻ hợp lý vẫn có thể sai, như đổi tiền với mệnh giá 1, 3, 4. Đọc kỹ đề xem hai đoạn chạm đầu mút có tính là giao nhau không, vì điều đó quyết định dùng `>=` hay `>`. Tổng lợi nhuận dễ tràn `int`.',
        },
      ],
    },
  ],
  code: [
    {
      title: 'Chọn nhiều đoạn không giao nhau nhất',
      source: `// Input: n, tiếp theo n dòng "l r" (đoạn [l, r], hai đoạn chạm đầu mút là giao nhau)
// Output: số đoạn nhiều nhất chọn được, đôi một không giao nhau
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<pair<long long, long long>> seg(n); // lưu (r, l) để sắp theo r
    for (auto &p : seg) cin >> p.second >> p.first;
    sort(seg.begin(), seg.end()); // đầu mút phải tăng dần

    int cnt = 0;
    long long lastEnd = LLONG_MIN;
    for (auto &p : seg) {
        long long r = p.first, l = p.second;
        if (l > lastEnd) { // không chạm đoạn vừa nhận
            cnt++;
            lastEnd = r;
        }
    }
    cout << cnt << "\\n";
    return 0;
}
`,
      explain:
        'Sắp xếp mất $O(n \\log n)$, duyệt mất $O(n)$. Nếu đề cho phép hai đoạn chạm đầu mút thì đổi điều kiện thành `l >= lastEnd`.',
    },
    {
      title: 'Xếp lịch theo hạn chót để lợi nhuận lớn nhất',
      source: `// Input: n, tiếp theo n dòng "d p": việc làm mất 1 đơn vị thời gian,
// phải xong trước hoặc đúng thời điểm d, lãi p. Output: tổng lãi lớn nhất
#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n;
    cin >> n;
    vector<pair<long long, long long>> job(n); // (hạn d, lãi p)
    for (auto &j : job) cin >> j.first >> j.second;
    sort(job.begin(), job.end()); // hạn chót tăng dần

    priority_queue<long long, vector<long long>, greater<long long>> pq; // heap min
    long long total = 0;
    for (auto &j : job) {
        pq.push(j.second);
        total += j.second;
        if ((long long)pq.size() > j.first) { // số việc vượt quá hạn hiện tại
            total -= pq.top();                 // bỏ việc lãi ít nhất
            pq.pop();
        }
    }
    cout << total << "\\n";
    return 0;
}
`,
      explain:
        'Mỗi việc vào và ra heap tối đa một lần, nên độ phức tạp là $O(n \\log n)$. Heap luôn giữ các việc đang được chọn. Khi số việc vượt hạn chót, chương trình bỏ việc có lãi nhỏ nhất.',
    },
  ],
};

export default content;
