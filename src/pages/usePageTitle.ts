import { useEffect } from 'react';

/**
 * Đặt tiêu đề tab trình duyệt khi trang đang mở, trả lại tiêu đề cũ khi rời trang.
 *
 * Trang nào không gọi hook này giữ tiêu đề gốc trong `index.html`, nên mỗi trang
 * tự đặt phải tự dọn.
 *
 * @param title Tiêu đề đầy đủ, ví dụ `'Kho đề · MTR.IT'`.
 */
export function usePageTitle(title: string): void {
  useEffect(() => {
    const prev = document.title;
    document.title = title;
    return () => {
      document.title = prev;
    };
  }, [title]);
}
