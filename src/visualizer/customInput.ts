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
  VizIntField,
  VizIntListField,
  VizIntTuplesField,
  VizTextField,
  VizTextListField,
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
/** Dấu ngăn giữa các bộ số: xuống dòng hoặc chấm phẩy. */
const GROUP_RE = /[;\n]+/;
/** Dấu phân cách giữa các số trong cùng một bộ. */
const IN_GROUP_RE = /[\s,]+/;

/** Lý do mặc định của giới hạn số lượng khi ô không nêu lý do riêng. */
const FIT_WHY = 'để mô phỏng vừa màn hình và không quá dài';

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';

/** Vài bảng chữ cái dùng sẵn cho ô `text` (gán vào `alphabet`, thêm `why` nếu cần). */
export const TEXT_ALPHABET = {
  upper: { chars: UPPER, name: 'chữ cái in hoa không dấu (A đến Z)' },
  lower: { chars: LOWER, name: 'chữ cái thường không dấu (a đến z)' },
  alnum: { chars: `${UPPER}${LOWER}0123456789`, name: 'chữ cái không dấu và chữ số' },
} as const;

/** Thứ tự kiểu "thứ 3" (đếm từ 1) cho lời báo lỗi. */
function nth(k: number): string {
  return k === 1 ? 'đầu tiên' : `thứ ${k}`;
}

function rangeText(f: { min: number; max: number }): string {
  return `từ ${f.min} đến ${f.max}`;
}

/** Viết hoa chữ đầu (đầu câu của lời báo lỗi). */
function cap(text: string): string {
  return text === '' ? text : `${text[0].toUpperCase()}${text.slice(1)}`;
}

function withWhy(msg: string, why?: string): string {
  return why ? `${msg} ${cap(why)}.` : msg;
}

/**
 * "đúng 4", "từ 2 đến 5", "ít nhất 3" (không có trần) hoặc "nhiều nhất 5"
 * (cho phép rỗng), cho lời báo lỗi về số lượng.
 */
function countText(lo: number, hi: number): string {
  if (!Number.isFinite(hi)) return `ít nhất ${lo}`;
  if (lo === hi) return `đúng ${lo}`;
  if (lo <= 0) return `nhiều nhất ${hi}`;
  return `từ ${lo} đến ${hi}`;
}

/** Chỉ nhắc dấu trừ khi miền giá trị có số âm. */
function digitsText(allowNegative: boolean): string {
  return allowNegative ? 'chữ số, có thể có dấu trừ ở đầu' : 'chữ số';
}

/** Số nguyên có chữ số 0 thừa ở đầu, ví dụ `047` hay `-00`. */
const LEADING_ZERO_RE = /^[+-]?0\d+$/;
/** Số thực viết bằng dấu chấm hoặc dấu phẩy thập phân, ví dụ `8.5`, `8,5`, `.5`. */
const DECIMAL_RE = /^[+-]?(\d+[.,]\d*|[.,]\d+)$/;
/** Số có dấu ngăn nghìn, ví dụ `1.000` hay `10.000.000` (một loại dấu xuyên suốt). */
const THOUSANDS_RE = /^[+-]?[1-9]\d{0,2}(?:(\.)\d{3}(?:\1\d{3})*|(,)\d{3}(?:\2\d{3})*)$/;

/**
 * Đọc một số nguyên trong chuỗi đã cắt khoảng trắng.
 *
 * Returns
 * -------
 * number | null
 *     null khi không phải số nguyên hợp lệ (kể cả quá lớn để biểu diễn chính xác,
 *     và số có chữ số 0 thừa ở đầu như `047`).
 */
export function parseIntToken(token: string): number | null {
  const t = token.trim().replace(/^\+/, '');
  if (!INT_RE.test(t) || LEADING_ZERO_RE.test(t)) return null;
  const v = Number(t);
  return Number.isSafeInteger(v) ? v : null;
}

/**
 * Lý do một chuỗi trông như số nhưng không được nhận làm số nguyên.
 *
 * Returns
 * -------
 * string | null
 *     Phần lời báo đặt ngay sau chuỗi trong ngoặc kép (có chữ số 0 ở đầu, hoặc là
 *     số thực); null khi chuỗi không thuộc hai dạng đó.
 */
function intFormIssue(token: string): string | null {
  const t = token.trim();
  if (LEADING_ZERO_RE.test(t)) {
    const plain = String(Number(t.replace(/^\+/, '')) || 0);
    return (
      'có chữ số 0 ở đầu. Số nguyên không viết số 0 ở đầu, vì trong code C++ số ' +
      `bắt đầu bằng 0 được đọc theo hệ tám; em viết ${plain}.`
    );
  }
  if (THOUSANDS_RE.test(t)) {
    // "1.000" có thể là 1000 viết kiểu có dấu ngăn nghìn, cũng có thể là số thực:
    // không đoán, nêu cả hai cách hiểu và không gợi ý số đã cắt phần sau dấu.
    const joined = String(Number(t.replace(/^\+/, '').replace(/[.,]/g, '')));
    return (
      'có dấu ngăn giữa các chữ số. Nếu em muốn nhập ' +
      `${joined} thì viết liền, không dùng dấu ngăn nghìn; ô này chỉ nhận số ` +
      'nguyên nên cũng không nhận phần thập phân.'
    );
  }
  if (DECIMAL_RE.test(t)) {
    const v = Number(t.replace(',', '.'));
    const lo = Math.floor(v);
    const hi = Math.ceil(v);
    const example = lo === hi ? `${lo}` : `${lo} hoặc ${hi}`;
    return (
      'là số thực (có phần thập phân), nhưng ô này chỉ nhận số nguyên vì mô phỏng ' +
      `chỉ làm việc với kiểu int; em nhập một số nguyên, ví dụ ${example}.`
    );
  }
  return null;
}

function parseInt1(field: VizIntField, text: string): FieldResult {
  const digits = digitsText(field.min < 0);
  if (text === '') {
    return { ok: false, error: `Ô này đang trống. Nhập một số nguyên ${rangeText(field)}.` };
  }
  const issue = intFormIssue(text);
  if (issue !== null) {
    return {
      ok: false,
      error: `"${text}" ${issue} Ô cần một số nguyên ${rangeText(field)}.`,
    };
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

function parseList(field: VizIntListField, text: string): FieldResult {
  const digits = digitsText(field.min < 0);
  const minLen = field.minLength ?? 1;
  const maxLen = field.maxLength ?? Number.POSITIVE_INFINITY;
  const tokens = text === '' ? [] : text.split(SEP_RE).filter((t) => t !== '');
  // Ô khai minLength 0 thì để trống là hợp lệ (dãy rỗng).
  if (tokens.length === 0 && minLen > 0) {
    return {
      ok: false,
      error:
        `Ô này đang trống. Nhập ${countText(minLen, maxLen)} số, ` +
        'cách nhau bằng dấu cách hoặc dấu phẩy.',
    };
  }
  const values: number[] = [];
  for (let k = 0; k < tokens.length; k++) {
    const v = parseIntToken(tokens[k]);
    const issue = v === null ? intFormIssue(tokens[k]) : null;
    if (issue !== null) {
      return { ok: false, error: `"${tokens[k]}" (số ${nth(k + 1)}) ${issue}` };
    }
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
        `Cần ${countText(minLen, maxLen)} số ${field.lengthWhy ?? FIT_WHY}; ` +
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

/** Cách gọi một ký tự trong lời báo lỗi (dấu cách không nhìn thấy nên gọi tên). */
function charName(ch: string): string {
  return ch === ' ' ? 'dấu cách' : `"${ch}"`;
}

function parseText(field: VizTextField, text: string): FieldResult {
  const { alphabet, minLength, maxLength } = field;
  const folded =
    field.fold === 'upper' ? text.toUpperCase() : field.fold === 'lower' ? text.toLowerCase() : text;
  const chars = [...folded];
  // Ô khai minLength 0 thì để trống là hợp lệ (xâu rỗng).
  if (chars.length === 0 && minLength > 0) {
    return {
      ok: false,
      error:
        `Ô này đang trống. Nhập một xâu ${countText(minLength, maxLength)} ký tự, ` +
        `chỉ gồm ${alphabet.name}.`,
    };
  }
  const allowed = new Set([...alphabet.chars]);
  for (let k = 0; k < chars.length; k++) {
    if (!allowed.has(chars[k])) {
      return {
        ok: false,
        error: withWhy(
          `Ký tự ${nth(k + 1)} (${charName(chars[k])}) không dùng được: ` +
            `xâu chỉ gồm ${alphabet.name}.`,
          alphabet.why,
        ),
      };
    }
  }
  if (chars.length < minLength || chars.length > maxLength) {
    return {
      ok: false,
      error: withWhy(
        `Cần ${countText(minLength, maxLength)} ký tự; em đang nhập ${chars.length} ký tự.`,
        field.lengthWhy,
      ),
    };
  }
  return { ok: true, value: folded };
}

/**
 * Một vị trí trong bộ số của ô `int-tuples`, thêm cận dưới hợp lệ thật.
 *
 * `validMin` dùng khi ô vẫn đọc được số từ `min` chỉ để `spec.check` báo lỗi
 * riêng kèm lý do của thuật toán (ví dụ Dijkstra đọc được cạnh âm để chỉ sang
 * Bellman-Ford). Khi đó lời báo "nằm ngoài khoảng" ghi khoảng từ `validMin`, đúng
 * khoảng mô phỏng nhận, thay vì khoảng đọc được.
 */
export type VizTuplePart = NonNullable<VizIntTuplesField['parts']>[number] & {
  validMin?: number;
};

function parseTuples(field: VizIntTuplesField, text: string): FieldResult {
  const k = field.size;
  const noun = field.noun ?? 'bộ';
  const parts: readonly VizTuplePart[] = field.parts ?? [];
  const partRange = (p: number): { min: number; max: number; why?: string } => ({
    min: parts[p]?.min ?? field.min,
    max: parts[p]?.max ?? field.max,
    why: parts[p]?.rangeWhy ?? field.rangeWhy,
  });
  /** Khoảng ghi trong lời báo: cận dưới là `validMin` nếu vị trí có khai. */
  const shownRange = (p: number): { min: number; max: number } => {
    const r = partRange(p);
    return { min: Math.max(r.min, parts[p]?.validMin ?? r.min), max: r.max };
  };
  const names = parts.map((p) => p.name ?? '');
  const shape =
    names.length === k && names.every((x) => x !== '') ? ` (${names.join(' ')})` : '';
  let negative = field.min < 0;
  for (let p = 0; p < k; p++) negative = negative || partRange(p).min < 0;
  const digits = digitsText(negative);
  const minLen = field.minLength ?? 1;
  const maxLen = field.maxLength ?? Number.POSITIVE_INFINITY;

  // Có xuống dòng hoặc chấm phẩy: học sinh tự ngăn từng bộ, kiểm từng bộ một.
  const explicit = GROUP_RE.test(text);
  const rawGroups = (explicit ? text.split(GROUP_RE) : [text])
    .map((g) => g.split(IN_GROUP_RE).filter((t) => t !== ''))
    .filter((g) => g.length > 0);
  // Ô khai minLength 0 thì để trống là hợp lệ (không có bộ nào).
  if (rawGroups.length === 0 && minLen > 0) {
    return {
      ok: false,
      error: `Ô này đang trống. Nhập mỗi ${noun} ${k} số${shape} trên một dòng.`,
    };
  }
  const groups: number[][] = [];
  let seen = 0; // số lượng số đã đọc, để nêu vị trí khi gõ liền một mạch
  for (let g = 0; g < rawGroups.length; g++) {
    const nums: number[] = [];
    for (const token of rawGroups[g]) {
      seen++;
      const v = parseIntToken(token);
      if (v === null) {
        const where = explicit ? `ở ${noun} ${nth(g + 1)}` : `số ${nth(seen)}`;
        const issue = intFormIssue(token);
        if (issue !== null) return { ok: false, error: `"${token}" (${where}) ${issue}` };
        return {
          ok: false,
          error:
            `"${token}" (${where}) không phải số nguyên. Mỗi số chỉ gồm ${digits}; ` +
            `mỗi ${noun} gồm ${k} số${shape} trên một dòng.`,
        };
      }
      nums.push(v);
    }
    if (explicit) {
      if (nums.length !== k) {
        return {
          ok: false,
          error:
            `${cap(noun)} ${nth(g + 1)} có ${nums.length} số, nhưng mỗi ${noun} ` +
            `cần đúng ${k} số${shape}.`,
        };
      }
      groups.push(nums);
      continue;
    }
    // Gõ liền một mạch: chia lần lượt thành từng bộ k số.
    if (nums.length % k !== 0) {
      const full = Math.floor(nums.length / k);
      return {
        ok: false,
        error:
          `Mỗi ${noun} cần đúng ${k} số${shape} nhưng em nhập ${nums.length} số, không chia ` +
          `hết cho ${k}: ${noun} ${nth(full + 1)} mới có ${nums.length % k} số.`,
      };
    }
    for (let at = 0; at < nums.length; at += k) groups.push(nums.slice(at, at + k));
  }
  if (groups.length < minLen || groups.length > maxLen) {
    return {
      ok: false,
      error:
        `Cần ${countText(minLen, maxLen)} ${noun} ${field.lengthWhy ?? FIT_WHY}; ` +
        `em đang nhập ${groups.length} ${noun}.`,
    };
  }
  for (let g = 0; g < groups.length; g++) {
    for (let p = 0; p < k; p++) {
      const v = groups[g][p];
      const r = partRange(p);
      if (v < r.min || v > r.max) {
        const what = names[p] ? `${names[p]} = ${v}` : `số ${nth(p + 1)} (${v})`;
        return {
          ok: false,
          error: withWhy(
            `${cap(noun)} ${nth(g + 1)}: ${what} nằm ngoài khoảng cho phép ` +
              `${rangeText(shownRange(p))}.`,
            r.why,
          ),
        };
      }
    }
  }
  return { ok: true, value: groups.flat() };
}

function parseTextList(field: VizTextListField, text: string): FieldResult {
  const { alphabet } = field;
  const noun = field.noun ?? 'từ';
  const minLen = field.minLength ?? 1;
  const maxLen = field.maxLength ?? Number.POSITIVE_INFINITY;
  const itemMin = field.itemMinLength ?? 1;
  const itemMax = field.itemMaxLength;
  const folded =
    field.fold === 'upper' ? text.toUpperCase() : field.fold === 'lower' ? text.toLowerCase() : text;
  const words = folded === '' ? [] : folded.split(SEP_RE).filter((w) => w !== '');
  // Ô khai minLength 0 thì để trống là hợp lệ (không có xâu nào).
  if (words.length === 0 && minLen > 0) {
    return {
      ok: false,
      error:
        `Ô này đang trống. Nhập ${countText(minLen, maxLen)} ${noun}, cách nhau bằng dấu cách ` +
        `hoặc dấu phẩy; mỗi ${noun} chỉ gồm ${alphabet.name}.`,
    };
  }
  const allowed = new Set([...alphabet.chars]);
  for (let g = 0; g < words.length; g++) {
    const chars = [...words[g]];
    const who = `${cap(noun)} ${nth(g + 1)} ("${words[g]}")`;
    for (let c = 0; c < chars.length; c++) {
      if (!allowed.has(chars[c])) {
        return {
          ok: false,
          error: withWhy(
            `${who}: ký tự ${nth(c + 1)} (${charName(chars[c])}) không dùng được, ` +
              `mỗi ${noun} chỉ gồm ${alphabet.name}.`,
            alphabet.why,
          ),
        };
      }
    }
    if (chars.length < itemMin || chars.length > itemMax) {
      return {
        ok: false,
        error: withWhy(
          `${who} có ${chars.length} ký tự; mỗi ${noun} cần ${countText(itemMin, itemMax)} ký tự.`,
          field.itemLengthWhy,
        ),
      };
    }
  }
  if (words.length < minLen || words.length > maxLen) {
    return {
      ok: false,
      error:
        `Cần ${countText(minLen, maxLen)} ${noun} ${field.lengthWhy ?? FIT_WHY}; ` +
        `em đang nhập ${words.length} ${noun}.`,
    };
  }
  return { ok: true, value: words.join(' ') };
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
  switch (field.kind) {
    case 'int':
      return parseInt1(field, text);
    case 'int-list':
      return parseList(field, text);
    case 'text':
      return parseText(field, text);
    case 'text-list':
      return parseTextList(field, text);
    case 'int-tuples':
      return parseTuples(field, text);
  }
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

/**
 * Tách một dãy phẳng thành các bộ `size` số (giá trị của ô `int-tuples`).
 *
 * Returns
 * -------
 * number[][]
 *     Các bộ theo thứ tự nhập; mảng rỗng khi `flat` không phải một dãy số (ô
 *     đang lỗi nên vắng mặt trong `check`).
 */
export function toTuples(flat: VizInputValue | undefined, size: number): number[][] {
  if (!Array.isArray(flat)) return [];
  const out: number[][] = [];
  for (let at = 0; at + size <= flat.length; at += size) out.push(flat.slice(at, at + size));
  return out;
}

/**
 * Giá trị → chuỗi hiển thị trong ô nhập: dãy cách nhau bằng dấu cách; truyền
 * `field` kiểu `int-tuples` thì mỗi bộ nằm trên một dòng.
 */
export function formatInputValue(value: VizInputValue, field?: VizInputField): string {
  if (field?.kind === 'int-tuples') {
    return toTuples(value, field.size)
      .map((t) => t.join(' '))
      .join('\n');
  }
  return Array.isArray(value) ? value.join(' ') : String(value);
}

/**
 * Tách giá trị của ô `text-list` (các xâu nối bằng một dấu cách) thành từng xâu.
 *
 * Returns
 * -------
 * string[]
 *     Các xâu theo thứ tự nhập; mảng rỗng khi `value` không phải xâu (ô đang lỗi
 *     nên vắng mặt trong `check`) hoặc là xâu rỗng.
 */
export function toWords(value: VizInputValue | undefined): string[] {
  return typeof value === 'string' ? value.split(' ').filter((w) => w !== '') : [];
}

/** Dữ liệu mẫu của một ô, ở đúng dạng `validateInput` trả về (bản sao). */
function defaultValue(field: VizInputField): VizInputValue {
  if (field.kind === 'int-tuples') return field.default.flat();
  if (field.kind === 'text-list') return field.default.join(' ');
  return Array.isArray(field.default) ? [...field.default] : field.default;
}

/** Chuỗi mẫu của mọi ô, theo id. */
export function defaultRaw(spec: VizInputSpec): Record<string, string> {
  return Object.fromEntries(
    spec.fields.map((f) => [f.id, formatInputValue(defaultValue(f), f)]),
  );
}

/** Dữ liệu mẫu của mọi ô, theo id. */
export function defaultValues(spec: VizInputSpec): VizInputValues {
  return Object.fromEntries(spec.fields.map((f) => [f.id, defaultValue(f)]));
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

/** Đọc một ô dạng xâu từ dữ liệu đã kiểm; thiếu thì dùng `fallback`. */
export function inputText(input: VizInputValues | undefined, id: string, fallback: string): string {
  const v = input?.[id];
  return typeof v === 'string' ? v : fallback;
}

/** Đọc một ô nhiều xâu từ dữ liệu đã kiểm, tách thành từng xâu; thiếu thì dùng `fallback`. */
export function inputWords(
  input: VizInputValues | undefined,
  id: string,
  fallback: readonly string[],
): string[] {
  const v = input?.[id];
  return typeof v === 'string' ? toWords(v) : [...fallback];
}

/**
 * Đọc một ô nhiều bộ số từ dữ liệu đã kiểm, tách thành từng bộ `size` số (bản
 * sao); thiếu thì dùng `fallback`.
 */
export function inputTuples(
  input: VizInputValues | undefined,
  id: string,
  size: number,
  fallback: readonly (readonly number[])[],
): number[][] {
  const v = input?.[id];
  return Array.isArray(v) ? toTuples(v, size) : fallback.map((t) => [...t]);
}
