/** Tô màu cú pháp C++ tối giản, đủ dùng cho code thi đấu. */

export type TokenKind =
  | 'keyword'
  | 'type'
  | 'number'
  | 'string'
  | 'comment'
  | 'preprocessor'
  | 'function'
  | 'punct'
  | 'plain';

export interface Token {
  kind: TokenKind;
  text: string;
}

const KEYWORDS = new Set([
  'if', 'else', 'for', 'while', 'do', 'return', 'break', 'continue',
  'using', 'namespace', 'struct', 'class', 'const', 'auto', 'true', 'false',
  'template', 'typename', 'typedef', 'static', 'switch', 'case', 'default',
  'public', 'private', 'operator', 'sizeof', 'new', 'delete', 'nullptr',
  'constexpr', 'inline', 'this',
]);

const TYPES = new Set([
  'int', 'long', 'bool', 'char', 'void', 'double', 'float', 'unsigned',
  'short', 'string', 'vector', 'queue', 'stack', 'deque', 'pair', 'map',
  'set', 'priority_queue', 'array', 'tuple', 'greater', 'less', 'bitset',
  'unordered_map', 'unordered_set', 'multiset', 'size_t', 'll',
]);

const PATTERN =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d[\w.]*\b)|([A-Za-z_]\w*)|(\s+)|([^\sA-Za-z_\d])/g;

/** Tách một dòng code thành các token đã phân loại. */
export function tokenizeLine(line: string): Token[] {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#')) return [{ kind: 'preprocessor', text: line }];

  const tokens: Token[] = [];
  PATTERN.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = PATTERN.exec(line)) !== null) {
    const text = m[0];
    if (m[1]) tokens.push({ kind: 'comment', text });
    else if (m[2]) tokens.push({ kind: 'string', text });
    else if (m[3]) tokens.push({ kind: 'number', text });
    else if (m[4]) {
      const rest = line.slice(PATTERN.lastIndex);
      if (KEYWORDS.has(text)) tokens.push({ kind: 'keyword', text });
      else if (TYPES.has(text)) tokens.push({ kind: 'type', text });
      else if (/^\s*\(/.test(rest)) tokens.push({ kind: 'function', text });
      else tokens.push({ kind: 'plain', text });
    } else if (m[5]) tokens.push({ kind: 'plain', text });
    else tokens.push({ kind: 'punct', text });
  }
  return tokens;
}

/** Tách toàn bộ mã nguồn thành danh sách token theo từng dòng. */
export function tokenizeCode(source: string): Token[][] {
  return source.replace(/\r\n/g, '\n').split('\n').map(tokenizeLine);
}
