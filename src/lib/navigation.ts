import { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/** Id của khối lộ trình tổng trên trang chủ. */
export const ROADMAP_ANCHOR = 'lo-trinh';

export interface ScrollState {
  scrollTo?: string;
}

function prefersReduced(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : true;
}

/** Cuộn tới một phần tử theo id (HashRouter dùng hash cho route nên không dùng #id). */
export function scrollToId(id: string): boolean {
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ block: 'start', behavior: prefersReduced() ? 'auto' : 'smooth' });
  return true;
}

/**
 * Đi tới lộ trình tổng: đang ở trang chủ thì cuộn, trang khác thì về trang chủ
 * kèm `state.scrollTo` để trang chủ cuộn sau khi vẽ.
 */
export function useGoToRoadmap(): () => void {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return useCallback(() => {
    if (pathname === '/' && scrollToId(ROADMAP_ANCHOR)) return;
    const state: ScrollState = { scrollTo: ROADMAP_ANCHOR };
    navigate('/', { state });
  }, [navigate, pathname]);
}
