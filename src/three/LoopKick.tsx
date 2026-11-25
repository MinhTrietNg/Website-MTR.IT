import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

/**
 * Chuyển frameloop từ 'never'/'demand' sang 'always' không tự khởi động lại
 * vòng requestAnimationFrame của R3F; gọi invalidate để kích vòng lặp.
 */
export default function LoopKick({ frameloop }: { frameloop: string }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
  }, [frameloop, invalidate]);
  return null;
}
