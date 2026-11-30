import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { ScenePalette } from './sceneEnv';

interface PaletteSyncProps {
  palette: ScenePalette;
  /** Đặt màu nền canvas theo `palette.bg` (tắt cho canvas trong suốt). */
  clear?: boolean;
}

/**
 * Đồng bộ cảnh với bảng màu hiện tại: đặt màu nền canvas và yêu cầu vẽ lại
 * một khung để vật liệu, nhãn nhận màu mới ngay cả khi vòng render đang ở
 * chế độ `demand` (tạm dừng, giảm chuyển động).
 */
export default function PaletteSync({ palette, clear = true }: PaletteSyncProps) {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (clear) gl.setClearColor(new THREE.Color(palette.bg), 1);
    invalidate();
  }, [gl, invalidate, palette, clear]);
  return null;
}
