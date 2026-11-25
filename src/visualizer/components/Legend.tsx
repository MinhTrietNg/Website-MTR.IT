import type { LegendItem } from '../types';

const DEFAULT_LEGEND: LegendItem[] = [
  { kind: 'node', state: 'default', label: 'Chưa xét' },
  { kind: 'node', state: 'active', label: 'Đang xử lý' },
  { kind: 'node', state: 'frontier', label: 'Đang chờ' },
  { kind: 'node', state: 'visited', label: 'Đã thăm' },
  { kind: 'node', state: 'done', label: 'Xong' },
  { kind: 'edge', state: 'active', label: 'Cạnh đang xét' },
  { kind: 'edge', state: 'tree', label: 'Cạnh được chọn' },
];

/** Chú giải màu trạng thái đỉnh/cạnh. */
export default function Legend({ items }: { items?: LegendItem[] }) {
  const list = items && items.length > 0 ? items : DEFAULT_LEGEND;
  return (
    <ul className="viz-legend" aria-label="Chú giải màu">
      {list.map((it) => (
        <li key={`${it.kind}-${it.state}-${it.label}`} className="viz-legend__item">
          <span
            className={`viz-legend__swatch viz-legend__swatch--${it.kind} viz-sw--${it.state}`}
            aria-hidden="true"
          />
          {it.label}
        </li>
      ))}
    </ul>
  );
}
