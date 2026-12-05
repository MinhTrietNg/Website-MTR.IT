import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { VizInputSpec, VizInputValues } from '../types';
import { defaultRaw, formatInputValue, validateInput } from '../customInput';

export interface InputPanelProps {
  spec: VizInputSpec;
  /** Dữ liệu đang chạy; null là dữ liệu mẫu. */
  applied: VizInputValues | null;
  /** Chạy lại mô phỏng với dữ liệu đã kiểm. */
  onApply: (values: VizInputValues) => void;
  /** Quay về dữ liệu mẫu. */
  onReset: () => void;
  onClose: () => void;
}

/** Chuỗi ban đầu của các ô: dữ liệu đang chạy, hoặc dữ liệu mẫu. */
function initialRaw(spec: VizInputSpec, applied: VizInputValues | null): Record<string, string> {
  const raw = defaultRaw(spec);
  if (applied) {
    for (const f of spec.fields) {
      const v = applied[f.id];
      if (v !== undefined) raw[f.id] = formatInputValue(v, f);
    }
  }
  return raw;
}

/**
 * Bảng "Dữ liệu của em": mỗi ô một nhãn, gợi ý và lời báo lỗi ngay dưới ô
 * (nối với ô qua `aria-describedby`). Chỉ kiểm khi bấm chạy, sau đó kiểm lại
 * theo từng lần gõ để lỗi biến mất ngay khi đã sửa.
 */
export default function InputPanel({ spec, applied, onApply, onReset, onClose }: InputPanelProps) {
  const uid = useId();
  const [raw, setRaw] = useState(() => initialRaw(spec, applied));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tried, setTried] = useState(false);
  const firstRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  /** Gắn ô đầu tiên (ô một dòng hoặc vùng nhiều dòng) để đặt focus khi mở bảng. */
  const setFirst = (el: HTMLInputElement | HTMLTextAreaElement | null) => {
    firstRef.current = el;
  };
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    firstRef.current?.focus({ preventScroll: true });
  }, []);

  // Màn hẹp (tấm đáy): đẩy bảng lên trên phần đáy player bị bàn phím ảo hoặc mép
  // dưới khung nhìn che, để ô cuối và hàng nút luôn thấy. Màn rộng không dùng biến này.
  useEffect(() => {
    const vv = window.visualViewport;
    const layer = formRef.current?.parentElement;
    const player = layer?.closest<HTMLElement>('.viz-player');
    if (!vv || !layer || !player) return;
    const update = () => {
      const hidden = player.getBoundingClientRect().bottom - (vv.offsetTop + vv.height);
      layer.style.setProperty('--viz-kb', `${Math.max(0, Math.round(hidden))}px`);
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      window.removeEventListener('scroll', update);
    };
  }, []);

  // Ô vừa gõ được kiểm ngay (viền lỗi, aria-invalid, lời báo) để em thấy lỗi trước khi
  // bấm chạy; các ô chưa đụng tới chỉ được kiểm khi bấm chạy.
  const change = (id: string, value: string) => {
    const next = { ...raw, [id]: value };
    setRaw(next);
    const all = validateInput(spec, next).errors;
    if (tried) {
      setErrors(all);
      return;
    }
    const rest = { ...errors };
    delete rest[id];
    setErrors(all[id] ? { ...rest, [id]: all[id] } : rest);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    const r = validateInput(spec, raw);
    setErrors(r.errors);
    if (r.values) {
      onApply(r.values);
      return;
    }
    // Đưa focus tới ô lỗi đầu tiên để trình đọc màn hình đọc ngay lời báo lỗi.
    const bad = spec.fields.find((f) => r.errors[f.id]);
    if (bad) formRef.current?.querySelector<HTMLElement>(`[data-field="${bad.id}"]`)?.focus();
  };

  const reset = () => {
    setRaw(defaultRaw(spec));
    setErrors({});
    setTried(false);
    onReset();
  };

  return (
    <form
      ref={formRef}
      className="viz-input"
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
      aria-labelledby={`${uid}-title`}
      noValidate
    >
      <div className="viz-input__head">
        <h3 id={`${uid}-title`} className="viz-input__title">
          Dữ liệu của em
        </h3>
        <button type="button" className="viz-btn viz-btn--icon viz-input__close" onClick={onClose} aria-label="Đóng bảng nhập dữ liệu">
          <svg className="viz-icon" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div className="viz-input__fields">
        {spec.fields.map((f, k) => {
          const id = `${uid}-${f.id}`;
          const err = errors[f.id];
          const described = [f.hint ? `${id}-hint` : '', err ? `${id}-err` : ''].filter(Boolean).join(' ');
          return (
            <div key={f.id} className={`viz-input__field${f.kind === 'int' ? ' viz-input__field--int' : ''}`}>
              <label htmlFor={id} className="viz-input__label">
                {f.label}
              </label>
              {f.kind === 'int-tuples' ? (
                // Nhiều bộ số: mỗi bộ một dòng, nên cần vùng nhập nhiều dòng.
                <textarea
                  ref={k === 0 ? setFirst : undefined}
                  id={id}
                  data-field={f.id}
                  className="viz-input__box viz-input__box--rows"
                  rows={Math.min(6, Math.max(3, f.default.length))}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  value={raw[f.id] ?? ''}
                  onChange={(e) => change(f.id, e.target.value)}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={described || undefined}
                />
              ) : (
                <input
                  ref={k === 0 ? setFirst : undefined}
                  id={id}
                  data-field={f.id}
                  className="viz-input__box"
                  type="text"
                  inputMode={f.kind === 'int' && f.min >= 0 ? 'numeric' : 'text'}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  value={raw[f.id] ?? ''}
                  onChange={(e) => change(f.id, e.target.value)}
                  aria-invalid={err ? true : undefined}
                  aria-describedby={described || undefined}
                />
              )}
              {f.hint && (
                <p id={`${id}-hint`} className="viz-input__hint">
                  {f.hint}
                </p>
              )}
              {err && (
                <p id={`${id}-err`} className="viz-input__error">
                  {err} Em sửa lại ô này rồi bấm chạy nhé.
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="viz-input__actions">
        <button type="submit" className="viz-btn viz-btn--primary viz-input__run">
          Chạy với dữ liệu này
        </button>
        <button type="button" className="viz-btn viz-input__reset" onClick={reset}>
          Về dữ liệu mẫu
        </button>
      </div>
    </form>
  );
}
