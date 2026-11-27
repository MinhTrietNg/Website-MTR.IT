import type { TopicContent } from '../../types';

const content: TopicContent = {
  id: 'greedy',
  sections: [
    {
      heading: 'Ý tưởng',
      blocks: [
        {
          type: 'p',
          text: 'Tham lam là ở mỗi bước chọn cái **có lợi nhất ngay lúc đó** và không bao giờ quay lại sửa. Cách này rất nhanh, nhưng **chỉ đúng với một số bài**. Vì vậy phần quan trọng nhất là kiểm tra chiến lược có đúng không.',
        },
        {
          type: 'p',
          text: 'Ví dụ chọn đoạn: có các cuộc họp `[1,4] [3,5] [0,6] [5,7] [8,9] [5,9]`, chọn nhiều cuộc họp nhất không trùng giờ. Tham lam đúng: **ưu tiên cuộc kết thúc sớm nhất**. Chọn `[1,4]`, bỏ `[3,5]` và `[0,6]` vì trùng, chọn `[5,7]`, chọn `[8,9]`, bỏ `[5,9]`. Được **3** cuộc họp.',
        },
        {
          type: 'p',
          text: 'Vì sao đúng? Lời giải tốt nhất nào cũng có thể thay cuộc họp đầu tiên của nó bằng cuộc kết thúc sớm nhất mà không mất gì (**lập luận đổi chỗ**). Ngược lại, muốn bác bỏ một chiến lược thì chỉ cần **một phản ví dụ**: chọn cuộc họp ngắn nhất sẽ sai với `[1,5] [4,7] [6,10]` (chọn `[4,7]` được 1, đáp án là 2).',
        },
      ],
    },
    {
      heading: 'Thuật toán',
      blocks: [
        {
          type: 'steps',
          items: [
            'Đoán một tiêu chí chọn, thường gắn với **sắp xếp** (theo đầu mút, theo giá trị, theo tỉ lệ...).',
            'Thử tìm phản ví dụ với dữ liệu nhỏ, hoặc viết chương trình vét cạn để so sánh với tham lam.',
            'Nếu không tìm được phản ví dụ, chứng minh bằng đổi chỗ: đổi một bước của lời giải tối ưu thành bước tham lam mà kết quả không xấu đi.',
            'Cài đặt: sắp xếp `O(n log n)` rồi duyệt một lượt, có thể kèm `priority_queue`.',
          ],
        },
        {
          type: 'table',
          headers: ['Bài', 'Chiến lược tham lam', 'Ghi chú'],
          rows: [
            ['Chọn nhiều đoạn không giao nhau', 'Sắp theo đầu mút phải tăng dần, nhận đoạn nếu không chạm đoạn vừa nhận', 'Đúng'],
            ['Đổi tiền ít tờ nhất', 'Lấy tờ mệnh giá lớn nhất còn dùng được', 'Đúng với `1, 2, 5, 10...`; **sai** với `1, 3, 4` và số tiền 6 (`4+1+1` thay vì `3+3`)'],
            ['Ghép cặp tổng lớn nhất nhỏ nhất', 'Sắp xếp, ghép số nhỏ nhất với số lớn nhất', 'Đúng'],
            ['Xếp lịch có hạn chót, mỗi việc 1 đơn vị thời gian', 'Duyệt theo hạn tăng dần, nhận việc vào heap; heap vượt hạn thì bỏ việc lãi ít nhất', 'Đúng, dùng `priority_queue`'],
          ],
        },
        {
          type: 'callout',
          tone: 'info',
          title: 'Mở rộng THPT: tham lam có hoàn tác',
          text: 'Bài xếp lịch ở trên là ví dụ của **tham lam có hoàn tác** (regret greedy): cứ nhận việc trước, khi vi phạm điều kiện thì "rút lại" lựa chọn tệ nhất đang giữ trong heap.',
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
          text: 'Viết thêm một chương trình vét cạn cho `n` nhỏ, sinh test ngẫu nhiên và so với kết quả tham lam. Đây là cách nhanh nhất để phát hiện tham lam sai trong phòng thi.',
        },
        {
          type: 'callout',
          tone: 'warn',
          title: 'Bẫy hay gặp',
          text: 'Tham lam "nghe hợp lý" vẫn có thể sai (như đổi tiền `1, 3, 4`). Đọc kỹ đề: hai đoạn **chạm đầu mút** có tính là giao nhau không, vì nó quyết định dùng `>=` hay `>`. Tổng lợi nhuận dễ tràn `int`.',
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
        'Sắp xếp `O(n log n)` rồi duyệt `O(n)`. Nếu đề cho phép hai đoạn chạm đầu mút thì đổi điều kiện thành `l >= lastEnd`.',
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
        'Mỗi việc vào và ra heap tối đa một lần nên độ phức tạp `O(n log n)`. Heap luôn giữ các việc được chọn; khi số việc vượt hạn thì bỏ việc lãi nhỏ nhất.',
    },
  ],
};

export default content;
