import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import './TopicTabs.css';

export interface TabDef<T extends string> {
  id: T;
  label: string;
  /** Nhãn ngắn cho màn hình hẹp. */
  short?: string;
  count?: number;
}

interface TopicTabsProps<T extends string> {
  tabs: TabDef<T>[];
  active: T;
  /** `push`: bấm chuột (thêm lịch sử); `replace`: đi bằng phím mũi tên. */
  onSelect: (id: T, mode: 'push' | 'replace') => void;
  idPrefix: string;
  label: string;
  /** Panel đã được dựng chưa (chỉ trỏ aria-controls tới phần tử có thật). */
  isMounted?: (id: T) => boolean;
  /** Vùng bên trái thanh tab (ví dụ tên bài ở tab Mô phỏng). */
  lead?: ReactNode;
  /** Vùng bên phải thanh tab (tiến độ, bài trước/tiếp). */
  trail?: ReactNode;
  /** Khung trong rộng như không gian làm việc (tab Mô phỏng). */
  wide?: boolean;
}

export function tabId(prefix: string, id: string): string {
  return `${prefix}-tab-${id}`;
}

export function panelId(prefix: string, id: string): string {
  return `${prefix}-panel-${id}`;
}

/**
 * Thanh tab dính dưới header, theo mẫu tablist của WAI-ARIA:
 * tab đang chọn có tabindex 0, mũi tên trái/phải, Home/End để di chuyển.
 */
export default function TopicTabs<T extends string>({
  tabs,
  active,
  onSelect,
  idPrefix,
  label,
  isMounted,
  lead,
  trail,
  wide = false,
}: TopicTabsProps<T>) {
  const listRef = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ x: number; w: number } | null>(null);
  // Còn tab bị khuất bên phải/trái: hiện mép mờ để báo có thể cuộn ngang.
  const [fade, setFade] = useState({ left: false, right: false });
  const updateFade = () => {
    const l = listRef.current;
    if (!l) return;
    const left = l.scrollLeft > 1;
    const right = l.scrollLeft + l.clientWidth < l.scrollWidth - 1;
    setFade((f) => (f.left === left && f.right === right ? f : { left, right }));
  };

  // Gạch dưới trượt theo tab đang chọn; đo lại khi đổi cỡ hoặc đổi danh sách tab.
  const tabKey = tabs.map((t) => t.id).join('|');
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const el = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (!el) return setBar(null);
      const inset = parseFloat(getComputedStyle(el).paddingLeft) || 0;
      setBar({ x: el.offsetLeft + inset, w: Math.max(0, el.offsetWidth - 2 * inset) });
      updateFade();
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [active, tabKey]);

  const focusTab = (id: T) => {
    const el = listRef.current?.querySelector<HTMLButtonElement>(
      `#${CSS.escape(tabId(idPrefix, id))}`,
    );
    el?.focus();
    el?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = tabs.findIndex((t) => t.id === active);
    if (i < 0) return;
    let next = -1;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onSelect(tabs[next].id, 'replace');
    focusTab(tabs[next].id);
  };

  return (
    <div className="topic-tabs">
      <div className={`container${wide ? ' container--wide' : ''} topic-tabs__inner`}>
        {lead && <div className="topic-tabs__lead">{lead}</div>}
        <div
          ref={listRef}
          className={[
            'topic-tabs__list',
            fade.left ? 'fade-left' : '',
            fade.right ? 'fade-right' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          onScroll={updateFade}
          role="tablist"
          aria-label={label}
          onKeyDown={onKeyDown}
        >
          {tabs.map((t) => {
            const selected = t.id === active;
            return (
              <button
                key={t.id}
                id={tabId(idPrefix, t.id)}
                type="button"
                role="tab"
                className="topic-tabs__tab"
                aria-selected={selected}
                aria-controls={
                  !isMounted || isMounted(t.id) ? panelId(idPrefix, t.id) : undefined
                }
                tabIndex={selected ? 0 : -1}
                onClick={() => onSelect(t.id, 'push')}
              >
                {t.short ? (
                  <>
                    <span className="topic-tabs__full">{t.label}</span>
                    <span className="topic-tabs__short" aria-hidden="true">
                      {t.short}
                    </span>
                  </>
                ) : (
                  t.label
                )}
                {t.count !== undefined && t.count > 0 && (
                  <span className="topic-tabs__count">{t.count}</span>
                )}
              </button>
            );
          })}
          {bar && (
            <span
              className="topic-tabs__indicator"
              aria-hidden="true"
              style={{ transform: `translateX(${bar.x}px) scaleX(${bar.w})` }}
            />
          )}
        </div>
        {trail && <div className="topic-tabs__trail">{trail}</div>}
      </div>
    </div>
  );
}
