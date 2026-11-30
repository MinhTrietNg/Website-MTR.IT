// Sinh test cho "Tổng đoạn". Cách gọi: gen <subtask> <seed>.
//   subtask 1: n, q <= 100,  |a_i| <= 1000
//   subtask 2: n, q <= 1e5,  |a_i| <= 1e9
// Đa số test rất nhỏ (n, q <= 8) để phản ví dụ dễ đọc; thỉnh thoảng test vừa
// (vẫn trong ràng buộc) để trâu O(nq) còn chạy kịp.
#include <bits/stdc++.h>
using namespace std;

int main(int argc, char** argv) {
    if (argc < 3) {
        cerr << "cách gọi: gen <subtask> <seed>\n";
        return 1;
    }
    int sub = atoi(argv[1]);
    unsigned long long seed = strtoull(argv[2], nullptr, 10);
    mt19937_64 rng(seed * 1000003ULL + sub);
    auto rnd = [&](long long lo, long long hi) {
        return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1));
    };

    int maxN = sub == 1 ? 100 : 100000;
    long long maxA = sub == 1 ? 1000 : 1000000000LL;
    int cap = rnd(1, 10) <= 8 ? 8 : min(maxN, sub == 1 ? 100 : 1000);
    int n = rnd(1, cap), q = rnd(1, cap);
    // Đôi khi dồn giá trị về sát biên để thử tràn số
    bool extreme = rnd(0, 2) == 0;

    cout << n << ' ' << q << '\n';
    for (int i = 1; i <= n; i++) {
        long long v = extreme ? maxA - rnd(0, 3) : rnd(-maxA, maxA);
        if (extreme && rnd(0, 9) == 0) v = -v;
        cout << v << (i == n ? '\n' : ' ');
    }
    for (int i = 0; i < q; i++) {
        int l = rnd(1, n), r = rnd(1, n);
        if (l > r) swap(l, r);
        cout << l << ' ' << r << '\n';
    }
    return 0;
}
