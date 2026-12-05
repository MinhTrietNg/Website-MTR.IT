import { Link } from 'react-router-dom';
import { useResumeTarget } from '@/lib/resume';

/**
 * Nút quay lại học, đặt ngay trong thẻ của trang đăng nhập và trang hồ sơ.
 *
 * Trỏ tới bài đang học dở (hoặc bài đầu tiên) giống nút "Học tiếp" trên
 * header; khi không xác định được bài thì về lộ trình ở trang chủ.
 */
export default function BackToLearning() {
  const resume = useResumeTarget();
  if (!resume) {
    return (
      <Link className="auth-button" to="/">
        Về lộ trình học
      </Link>
    );
  }
  const label = resume.kind === 'resume' ? 'Học tiếp' : 'Bắt đầu học';
  return (
    <Link className="auth-button" to={resume.href} title={`${label}: ${resume.title}`}>
      {label}: {resume.title}
    </Link>
  );
}
