/** 講義必備段落，依 docs/CONTENT_SPEC.md 第 2 節的順序 */
export const REQUIRED_SECTIONS = [
  '學習目標',
  '必考核心觀念',
  'AWS 服務對照',
  '容易混淆的觀念比較',
  '實際案例',
  '常見考試陷阱',
  '中英名詞對照',
  '單元重點整理',
  '延伸參考與來源',
] as const;

/** 講義頁在文末自動加上的練習題入口（依題庫即時計算題數） */
export const PRACTICE_SECTION = '對應練習題入口';

export function headingId(text: string): string {
  return 'h-' + text.trim().replace(/[\s/／]+/g, '-').replace(/[()（）.、,，:：?？「」"'`*]/g, '');
}

export interface OutlineItem {
  depth: 2 | 3;
  text: string;
  id: string;
}

export function outline(md: string): OutlineItem[] {
  const items: OutlineItem[] = [];
  let inCode = false;
  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith('```')) inCode = !inCode;
    if (inCode) continue;
    const m = line.match(/^(##|###)\s+(.+?)\s*$/);
    if (m) {
      const text = m[2].replace(/[*`]/g, '');
      items.push({ depth: m[1].length as 2 | 3, text, id: headingId(text) });
    }
  }
  return items;
}

/** 取出某個 `##` 或 `###` 段落的內文（不含標題），到下一個同級或更高層的標題為止 */
export function sectionBody(md: string, heading: string): string | null {
  const body: string[] = [];
  let depth = 0;
  let inCode = false;
  for (const line of md.split(/\r?\n/)) {
    if (line.startsWith('```')) inCode = !inCode;
    const m = inCode ? null : line.match(/^(#{1,3})\s+(.+?)\s*$/);
    if (depth && m && m[1].length <= depth) break;
    if (depth) body.push(line);
    else if (m && m[1].length > 1 && m[2] === heading) depth = m[1].length;
  }
  return depth ? body.join('\n').trim() : null;
}

/** 取出段落中的項目符號清單文字 */
export function bulletsOf(body: string | null): string[] {
  if (!body) return [];
  return body
    .split('\n')
    .map((l) => l.match(/^\s*[-*]\s+(.+)$/)?.[1] ?? null)
    .filter((x): x is string => !!x);
}

/** 取出段落中第一個 Markdown 表格的表頭與資料列 */
export function tableOf(body: string | null): { head: string[]; rows: string[][] } {
  const lines = (body ?? '').split('\n').map((l) => l.trim());
  const start = lines.findIndex((l) => l.startsWith('|'));
  if (start < 0) return { head: [], rows: [] };
  const end = lines.findIndex((l, i) => i > start && !l.startsWith('|'));
  const cells = (l: string) =>
    l
      .replace(/^\||\|$/g, '')
      .split('|')
      .map((c) => c.trim());
  const [head, , ...rows] = lines.slice(start, end < 0 ? undefined : end).map(cells);
  return { head, rows };
}

export function plainText(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`|_-]+/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}
