import Button from '@/components/ui/Button';
import './NotFoundPage.css';

export default function NotFoundPage() {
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
        <Button to="/hoc/graph" variant="secondary">
          Lý thuyết đồ thị
        </Button>
      </div>
    </section>
  );
}
