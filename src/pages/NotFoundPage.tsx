import Button from '@/components/ui/Button';
import { useGoToRoadmap } from '@/lib/navigation';
import { usePageTitle } from './usePageTitle';
import './NotFoundPage.css';

export default function NotFoundPage() {
  usePageTitle('Không tìm thấy trang · MTR.IT');
  // Về trang chủ rồi cuộn tới danh sách chuyên đề (neo `lo-trinh`).
  const goToSubjects = useGoToRoadmap();
  return (
    <section className="container nf" aria-labelledby="nf-title">
      <p className="nf-code" aria-hidden="true">
        404
      </p>
      <h1 id="nf-title" className="nf-title">
        Không tìm thấy trang
      </h1>
      <p className="nf-text">
        Đường dẫn không tồn tại hoặc nội dung đã được chuyển chỗ. BFS từ trang
        chủ chắc chắn tới được mọi nơi.
      </p>
      <div className="nf-actions">
        <Button to="/">Về trang chủ</Button>
        <Button variant="secondary" onClick={goToSubjects}>
          Xem các chuyên đề
        </Button>
        <Button to="/hoc/graph" variant="secondary">
          Lý thuyết đồ thị
        </Button>
      </div>
    </section>
  );
}
