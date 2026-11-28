import type { StructureItem, StructureView } from '../types';

export interface StructurePanelProps {
  structures: StructureView[];
  variables?: Record<string, string>;
  /** Tên biến xuất hiện ở bất kỳ bước nào, để khối Biến không đổi cao. */
  varNames: string[];
}

const STATE_TEXT: Record<NonNullable<StructureItem['state']>, string> = {
  default: '',
  active: ' (đang xét)',
  new: ' (vừa thêm)',
  removed: ' (vừa lấy ra)',
};

const HINT: Partial<Record<StructureView['kind'], string>> = {
  queue: 'đầu → cuối',
  stack: 'đáy → đỉnh',
};

function Item({ item, kind, top }: { item: StructureItem; kind: StructureView['kind']; top: boolean }) {
  const st = item.state ?? 'default';
  const text =
    kind === 'heap' && item.value !== undefined
      ? `(${item.value}, ${item.label})`
      : item.value !== undefined
        ? `${item.label}: ${item.value}`
        : item.label;
  return (
    <li
      className={`viz-item viz-item--${st}${top ? ' viz-item--top' : ''}`}
      aria-label={`${text}${top ? ' (đỉnh)' : ''}${STATE_TEXT[st]}`}
    >
      {item.value !== undefined ? (
        <>
          <span className="viz-item__sub">{item.value}</span>
          <span className="viz-item__main">{item.label}</span>
        </>
      ) : (
        <span className="viz-item__main">{item.label}</span>
      )}
    </li>
  );
}

function ArrayView({ view }: { view: StructureView }) {
  return (
    <ol className="viz-array" aria-label={view.title}>
      {view.items.map((it, i) => {
        const st = it.state ?? 'default';
        return (
          <li
            key={`${it.label}-${i}`}
            className={`viz-cell viz-cell--${st}`}
            aria-label={`${view.title.replace('[]', '')}[${it.label}] = ${it.value ?? ''}${STATE_TEXT[st]}`}
          >
            <span className="viz-cell__index">{it.label}</span>
            <span className="viz-cell__value">{it.value ?? ''}</span>
          </li>
        );
      })}
    </ol>
  );
}

function View({ view }: { view: StructureView }) {
  if (view.kind === 'array') return <ArrayView view={view} />;
  if (view.items.length === 0) return <p className="viz-seq__empty">(rỗng)</p>;
  const last = view.items.length - 1;
  return (
    <ol className={`viz-seq viz-seq--${view.kind}`} aria-label={view.title}>
      {view.items.map((it, i) => (
        <Item
          key={`${it.label}-${it.value ?? ''}-${i}`}
          item={it}
          kind={view.kind}
          top={view.kind === 'stack' && i === last}
        />
      ))}
    </ol>
  );
}

/** Biến đang theo dõi và các cấu trúc dữ liệu phụ; chip tự xuống dòng. */
export default function StructurePanel({ structures, variables, varNames }: StructurePanelProps) {
  return (
    <div className="viz-structs">
      {varNames.length > 0 && (
        <section className="viz-struct viz-struct--vars" aria-label="Biến">
          <h4 className="viz-struct__title">Biến</h4>
          <dl className="viz-vars">
            {varNames.map((k) => (
              <div key={k} className="viz-var">
                <dt>{k}</dt>
                <dd title={variables?.[k]}>{variables?.[k] ?? '—'}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {structures.map((s) => (
        <section key={s.title} className={`viz-struct viz-struct--${s.kind}`} aria-label={s.title}>
          <h4 className="viz-struct__title">
            <span>{s.title}</span>
            {HINT[s.kind] && <span className="viz-struct__hint">{HINT[s.kind]}</span>}
          </h4>
          <View view={s} />
        </section>
      ))}
      {varNames.length === 0 && structures.length === 0 && (
        <p className="viz-seq__empty">Bước này không có cấu trúc phụ.</p>
      )}
    </div>
  );
}
