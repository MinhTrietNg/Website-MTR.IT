import type { StructureItem, StructureView } from '../types';

export interface StructurePanelProps {
  structures: StructureView[];
  variables?: Record<string, string>;
}

const STATE_TEXT: Record<NonNullable<StructureItem['state']>, string> = {
  default: '',
  active: ' (đang xét)',
  new: ' (vừa thêm)',
  removed: ' (vừa lấy ra)',
};

function Item({ item, kind }: { item: StructureItem; kind: StructureView['kind'] }) {
  const st = item.state ?? 'default';
  const text = kind === 'heap' && item.value !== undefined
    ? `(${item.value}, ${item.label})`
    : item.value !== undefined
      ? `${item.label}: ${item.value}`
      : item.label;
  return (
    <li className={`viz-item viz-item--${st}`} aria-label={`${text}${STATE_TEXT[st]}`}>
      {kind === 'heap' && item.value !== undefined ? (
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
            <span className="viz-cell__value">{it.value ?? ''}</span>
            <span className="viz-cell__index">{it.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function View({ view }: { view: StructureView }) {
  if (view.kind === 'array') return <ArrayView view={view} />;
  const empty = view.items.length === 0;
  const listCls = `viz-seq viz-seq--${view.kind}`;
  const items = view.kind === 'stack' ? [...view.items].reverse() : view.items;
  return (
    <div className={`viz-seq-wrap viz-seq-wrap--${view.kind}`}>
      {view.kind === 'queue' && <span className="viz-seq__end">front</span>}
      {view.kind === 'stack' && <span className="viz-seq__end">top</span>}
      {empty ? (
        <span className="viz-seq__empty">(rỗng)</span>
      ) : (
        <ol className={listCls} aria-label={view.title}>
          {items.map((it, i) => (
            <Item key={`${it.label}-${it.value ?? ''}-${i}`} item={it} kind={view.kind} />
          ))}
        </ol>
      )}
      {view.kind === 'queue' && <span className="viz-seq__end">back</span>}
    </div>
  );
}

/** Các cấu trúc dữ liệu phụ và biến đang theo dõi. */
export default function StructurePanel({ structures, variables }: StructurePanelProps) {
  const vars = variables ? Object.entries(variables) : [];
  return (
    <div className="viz-structs">
      {structures.map((s) => (
        <section key={s.title} className={`viz-struct viz-struct--${s.kind}`}>
          <h4 className="viz-struct__title">{s.title}</h4>
          <View view={s} />
        </section>
      ))}
      {vars.length > 0 && (
        <section className="viz-struct viz-struct--vars">
          <h4 className="viz-struct__title">Biến</h4>
          <dl className="viz-vars">
            {vars.map(([k, v]) => (
              <div key={k} className="viz-var">
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </div>
  );
}
