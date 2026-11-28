import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

/** Số đo khung hình của các cảnh 3D (chỉ có ở chế độ phát triển). */
export interface FrameStats {
  /** Số khung đã vẽ. */
  frames: number;
  /** Khoảng cách dài nhất (ms) giữa hai khung liền nhau trong một chuỗi vẽ liên tục. */
  longest: number;
  /** Đặt lại số đo trước một lần đo mới. */
  reset: () => void;
}

declare global {
  interface Window {
    __mtrFrames?: FrameStats;
  }
}

/** Khoảng nghỉ dài hơn mức này coi là cảnh đứng yên (frameloop 'demand'), không tính. */
const IDLE_GAP_MS = 250;

let lastFrameAt = 0;

/** Tạo (một lần) đối tượng số đo trên window. */
function frameStats(): FrameStats {
  if (!window.__mtrFrames) {
    const stats: FrameStats = {
      frames: 0,
      longest: 0,
      reset: () => {
        stats.frames = 0;
        stats.longest = 0;
        lastFrameAt = 0;
      },
    };
    window.__mtrFrames = stats;
  }
  return window.__mtrFrames;
}

/** Đầu dò khung hình: ghi số khung và khung dài nhất vào window.__mtrFrames. */
function FrameProbe() {
  useFrame(() => {
    const now = performance.now();
    const stats = frameStats();
    stats.frames++;
    const gap = now - lastFrameAt;
    if (lastFrameAt > 0 && gap < IDLE_GAP_MS) stats.longest = Math.max(stats.longest, gap);
    lastFrameAt = now;
  });
  return null;
}

/**
 * Chuyển frameloop từ 'never'/'demand' sang 'always' không tự khởi động lại
 * vòng requestAnimationFrame của R3F; gọi invalidate để kích vòng lặp.
 * Ở chế độ phát triển, gắn thêm đầu dò khung hình.
 */
export default function LoopKick({ frameloop }: { frameloop: string }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
  }, [frameloop, invalidate]);
  return import.meta.env.DEV ? <FrameProbe /> : null;
}
