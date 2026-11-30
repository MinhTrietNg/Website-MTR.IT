/**
 * Logic thuần cho "Dữ liệu của em": đọc chuỗi học sinh gõ, kiểm ràng buộc của
 * `VizInputSpec` và trả lời báo lỗi tiếng Việt có giải thích.
 *
 * Không phụ thuộc React hay DOM để kiểm thử được bằng vitest.
 */
import type {
  VizInputField,
  VizInputSpec,
  VizInputValue,
  VizInputValues,
} from './types';

/** Kết quả đọc một ô: có giá trị hoặc có lỗi (không bao giờ cả hai). */
export type FieldResult =
  | { ok: true; value: VizInputValue }
  | { ok: false; error: string };

/** Kết quả kiểm cả bảng nhập. */
export interface InputResult {
  /** Có khi mọi ô và mọi ràng buộc chung đều hợp lệ. */
  values?: VizInputValues;
  /** Lỗi theo id ô; rỗng khi hợp lệ. */
  errors: Record<string, string>;
}

/** Số nguyên viết thập phân, có thể có dấu trừ ở đầu. */
const INT_RE = /^-?\d+$/;
/** Dấu phân cách giữa các số của một dãy. */
const SEP_RE = /[\s,;]+/;

/** Thứ tự kiểu "thứ 3" (đếm từ 1) cho lời báo lỗi. */
function nth(k: number): string {
  return k === 1 ? 'đầu tiên' : `thứ ${k}`;
}

function rangeText(f: VizInputField): string {
  return `từ ${f.min} đến ${f.max}`;
}

function withWhy(msg: string, why?: string): string {
  return why ? `${msg} ${why[0].toUpperCase()}${why.slice(1)}.` : msg;
}

/**
 * Đọc một số nguyên trong chuỗi đã cắt khoảng trắng.
 *
 * Returns
 * -------
 * number | null
 *     null khi không phải số nguyên hợp lệ (kể cả quá lớn để biểu diễn chính xác).
 */
export function parseIntToken(token: string): number | null {
  const t = token.trim().replace(/^\+/, '');
  if (!INT_RE.test(t)) return null;
  const v = Number(t);
  return Number.isSafeInteger(v) ? v : null;
}

/**
 * Đọc và kiểm một ô nhập.
 *
 * Parameters
 * ----------
 * field : mô tả ô (kiểu, giới hạn, ràng buộc).
 * raw : chuỗi học sinh gõ.
 *
 * Returns
 * -------
 * FieldResult
 *     Giá trị đã đọc, hoặc lời báo lỗi tiếng Việt nêu chỗ sai và lý do.
 */
export function parseField(field: VizInputField, raw: string): FieldResult {
  const text = raw.trim();
  // Chỉ nhắc dấu trừ khi miền giá trị của ô có số âm.
  const digits = field.min < 0 ? 'chữ số, có thể có dấu trừ ở đầu' : 'chữ số';
  if (field.kind === 'int') {
    if (text === '') {
      return { ok: false, error: `Ô này đang trống. Nhập một số nguyên ${rangeText(field)}.` };
    }
    const v = parseIntToken(text);
    if (v === null && /^-?\d+$/.test(text)) {
      // Đúng là số nguyên nhưng dài quá mức đọc được: báo là quá lớn, không báo sai dạng.
      return { ok: false, error: `Số này quá lớn. Nhập một số nguyên ${rangeText(field)}.` };
    }
    if (v === null) {
      return {
        ok: false,
        error: `"${text}" không phải một số nguyên. Chỉ gõ ${digits}, ${rangeText(field)}.`,
      };
    }
    if (v < field.min || v > field.max) {
      return {
        ok: false,
        error: withWhy(`${v} nằm ngoài khoảng cho phép ${rangeText(field)}.`, field.rangeWhy),
      };
    }
    return { ok: true, value: v };
  }

  const minLen = field.minLength ?? 1;
  const maxLen = field.maxLength ?? Number.POSITIVE_INFINITY;
  const tokens = text === '' ? [] : text.split(SEP_RE).filter((t) => t !== '');
  if (tokens.length === 0) {
    return {
      ok: false,
      error: `Ô này đang trống. Nhập ${minLen} đến ${maxLen} số, cách nhau bằng dấu cách hoặc dấu phẩy.`,
    };
  }
  const values: number[] = [];
  for (let k = 0; k < tokens.length; k++) {
    const v = parseIntToken(tokens[k]);
    if (v === null) {
      return {
        ok: false,
        error:
          `"${tokens[k]}" (số ${nth(k + 1)}) không phải số nguyên. Mỗi số chỉ gồm ${digits}; ` +
          'các số cách nhau bằng dấu cách hoặc dấu phẩy.',
      };
    }
    values.push(v);
  }
  if (values.length < minLen || values.length > maxLen) {
    return {
      ok: false,
      error:
        `Cần từ ${minLen} đến ${maxLen} số để mô phỏng vừa màn hình và không quá dài; ` +
        `em đang nhập ${values.length} số.`,
    };
  }
  for (let k = 0; k < values.length; k++) {
    const v = values[k];
    if (v < field.min || v > field.max) {
      return {
        ok: false,
        error: withWhy(
          `Số ${nth(k + 1)} (${v}) nằm ngoài khoảng cho phép ${rangeText(field)}.`,
          field.rangeWhy,
        ),
      };
    }
  }
  if (field.sorted) {
    for (let k = 1; k < values.length; k++) {
      if (values[k] < values[k - 1]) {
        return {
          ok: false,
          error:
            `Mảng phải sắp tăng dần vì ${field.sorted.why}; phần tử ${nth(k + 1)} ` +
            `(${values[k]}) nhỏ hơn phần tử ${nth(k)} (${values[k - 1]}).`,
        };
      }
    }
  }
  return { ok: true, value: values };
}

/**
 * Kiểm cả bảng nhập trong một lượt: mọi ô, rồi ràng buộc chung (`spec.check`)
 * trên các ô đã đọc được, để học sinh thấy đủ lỗi của từng ô cùng lúc.
 *
 * Parameters
 * ----------
 * spec : mô tả các ô của mô phỏng.
 * raw : chuỗi học sinh gõ theo id ô; ô thiếu coi như trống.
 *
 * Returns
 * -------
 * InputResult
 *     `values` chỉ có khi `errors` rỗng. Ô đã có lỗi riêng thì giữ lỗi đó, không
 *     chồng thêm lỗi liên trường.
 */
export function validateInput(spec: VizInputSpec, raw: Record<string, string>): InputResult {
  const errors: Record<string, string> = {};
  const values: VizInputValues = {};
  for (const f of spec.fields) {
    const r = parseField(f, raw[f.id] ?? '');
    if (r.ok) values[f.id] = r.value;
    else errors[f.id] = r.error;
  }
  for (const issue of spec.check?.(values) ?? []) {
    if (!(issue.field in errors)) errors[issue.field] = issue.message;
  }
  if (Object.keys(errors).length > 0) return { errors };
  return { values, errors };
}

/** Giá trị → chuỗi hiển thị trong ô nhập (dãy cách nhau bằng dấu cách). */
export function formatInputValue(value: VizInputValue): string {
  return Array.isArray(value) ? value.join(' ') : String(value);
}

/** Chuỗi mẫu của mọi ô, theo id. */
export function defaultRaw(spec: VizInputSpec): Record<string, string> {
  return Object.fromEntries(spec.fields.map((f) => [f.id, formatInputValue(f.default)]));
}

/** Dữ liệu mẫu của mọi ô, theo id. */
export function defaultValues(spec: VizInputSpec): VizInputValues {
  return Object.fromEntries(
    spec.fields.map((f) => [f.id, Array.isArray(f.default) ? [...f.default] : f.default]),
  );
}

/** Đọc một ô dạng số từ dữ liệu đã kiểm; thiếu thì dùng `fallback`. */
export function inputInt(input: VizInputValues | undefined, id: string, fallback: number): number {
  const v = input?.[id];
  return typeof v === 'number' ? v : fallback;
}

/** Đọc một ô dạng dãy từ dữ liệu đã kiểm (bản sao); thiếu thì dùng `fallback`. */
export function inputList(
  input: VizInputValues | undefined,
  id: string,
  fallback: readonly number[],
): number[] {
  const v = input?.[id];
  return Array.isArray(v) ? [...v] : [...fallback];
}
