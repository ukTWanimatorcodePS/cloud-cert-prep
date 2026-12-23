// 內容檢查（不需安裝套件）：node scripts/check-content.mjs [F1 S1 ...]
// 規則來源：docs/CONTENT_SPEC.md。有錯誤時結束代碼為 1。
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content');
const curriculum = JSON.parse(readFileSync(join(root, 'curriculum.json'), 'utf8'));
const wanted = process.argv.slice(2);
const domains = curriculum.exams.flatMap((exam) => exam.domains.map((d) => ({ ...d, exam })));
const known = domains.map((d) => d.code);
const unknown = wanted.filter((w) => !known.includes(w));
if (unknown.length) {
  console.error(`沒有這個領域：${unknown.join('、')}（可用：${known.join('、')}）`);
  process.exit(1);
}

const HEADINGS = ['學習目標', '必考核心觀念', 'AWS 服務對照', '容易混淆的觀念比較', '實際案例', '常見考試陷阱', '中英名詞對照', '單元重點整理', '延伸參考與來源'];
const TABLE_HEADINGS = ['AWS 服務對照', '容易混淆的觀念比較', '中英名詞對照'];
const ABSOLUTE = /一定|絕對|永遠|完全|所有|只要|必定|只能/;
const TIERS = ['basic', 'advanced', 'applied'];
const QTYPES = ['concept', 'scenario', 'comparison', 'practical'];
// 與 src/content/validate.ts 的 LATEX 相同；題目畫面不渲染公式
const LATEX = /\$(?=[^$\n]*[\\^_{}=])[^$\n]+\$|\$\$|\\[([]|\\(frac|sqrt|approx|times|cdot|sum|log|leq|geq|bar|hat|left|right|text)\b/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const errors = [];
const warnings = [];
const seenIds = new Set();
const seenStems = new Map();
let lessonCount = 0;
let questionCount = 0;

const isText = (v, min = 2) => typeof v === 'string' && v.trim().length >= min;

/** 找出不會變成粗體的 **：結尾前是標點、後面緊接文字（或開頭反之）時，Markdown 會直接顯示符號 */
function brokenBold(line) {
  const punct = /[\p{P}\p{S}]/u;
  const plain = (c) => !punct.test(c) && !/\s/.test(c);
  return [...line.replace(/`[^`]*`/g, 'x').matchAll(/\*\*/g)].some((m, i) => {
    const before = m.input[m.index - 1] ?? ' ';
    const after = m.input[m.index + 2] ?? ' ';
    return i % 2 ? punct.test(before) && plain(after) : punct.test(after) && plain(before);
  });
}

function checkLesson(domain, task) {
  const file = join(root, 'lessons', domain.code, `${task.code}.md`);
  const at = `lessons/${domain.code}/${task.code}.md`;
  if (!existsSync(file)) {
    errors.push(`${at}: 檔案不存在`);
    return null;
  }
  lessonCount++;
  const text = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const [min, max] = domain.exam.lessonChars;
  if (text.length < min || text.length > max) warnings.push(`${at}: ${text.length} 字元，建議 ${min}～${max}`);

  const sections = [];
  const headings = new Set();
  let inFence = false;
  for (const line of text.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    if (!inFence && brokenBold(line)) errors.push(`${at}: 粗體不會生效，請把括號移到 ** 外面：「${line.trim().slice(0, 40)}」`);
    const m = !inFence && /^(#{2,3})\s+(.+?)\s*$/.exec(line);
    if (m) headings.add(m[2]);
    if (m && m[1] === '##') sections.push({ title: m[2], body: '' });
    else if (sections.length) sections.at(-1).body += `${line}\n`;
  }
  const order = sections.map((s) => s.title).filter((t) => HEADINGS.includes(t));
  if (order.join('|') !== HEADINGS.join('|')) errors.push(`${at}: ## 段落缺少或順序不符，目前為「${order.join('、')}」`);
  for (const title of TABLE_HEADINGS) {
    const section = sections.find((s) => s.title === title);
    if (section && !/^\|.*-{3,}.*\|/m.test(section.body)) errors.push(`${at}: 「${title}」沒有表格`);
  }
  for (const term of task.scopeTerms) if (!new RegExp(term, 'i').test(text)) errors.push(`${at}: 沒有教到「${term}」`);
  if (!text.includes('非 AWS 官方教材')) errors.push(`${at}: 缺少自編聲明`);
  return headings;
}

function checkQuestion(q, at, domain, task, headings) {
  const fail = (msg) => errors.push(`${at}: ${msg}`);
  if (!new RegExp(`^original-${task.code}-\\d{4}$`).test(q.id ?? '')) fail('ID 格式應為 original-<任務>-<四位流水號>');
  if (seenIds.has(q.id)) fail('ID 重複');
  seenIds.add(q.id);
  if (q.domain !== domain.code || q.task !== task.code) fail('domain 或 task 與檔案位置不符');
  if (q.origin !== 'original' || q.copyrightStatus !== 'original') fail('origin 與 copyrightStatus 都要是 original');
  if (q.guideVersion !== domain.exam.guideVersion) fail(`guideVersion 應為 ${domain.exam.guideVersion}`);
  if (!isText(q.stem, 10)) fail('題幹太短');
  if (seenStems.has(q.stem)) fail(`題幹與 ${seenStems.get(q.stem)} 相同`);
  seenStems.set(q.stem, q.id);

  const options = Array.isArray(q.options) ? q.options : [];
  const correct = Array.isArray(q.correctOptionIds) ? q.correctOptionIds : [];
  const ids = options.map((o) => o.id);
  if (ids.join('') !== 'ABCDEF'.slice(0, ids.length)) fail('選項 ID 要從 A 依序排列');
  if (options.some((o) => !isText(o.text, 1))) fail('有空白選項');
  if (new Set(options.map((o) => o.text)).size !== options.length) fail('選項文字重複');
  if (new Set(correct).size !== correct.length || correct.some((c) => !ids.includes(c))) fail('正解重複或不在選項中');
  if (q.type === 'single-choice') {
    if (ids.length !== 4 || correct.length !== 1) fail('單選題要 4 個選項、1 個正解');
  } else if (q.type === 'multiple-choice') {
    if (!((ids.length === 5 && correct.length === 2) || (ids.length === 6 && correct.length === 3))) fail('複選題要 5 選 2 或 6 選 3');
    if (!String(q.stem).endsWith(`（選出 ${correct.length} 個）`)) fail(`題幹結尾要寫「（選出 ${correct.length} 個）」`);
  } else fail('type 不正確');

  const ex = q.explanation ?? {};
  for (const key of ['summary', 'correctRationale', 'commonTrap']) if (!isText(ex[key], 5)) fail(`explanation.${key} 缺少或太短`);
  const rationales = ex.optionRationales ?? {};
  if (Object.keys(rationales).sort().join('') !== [...ids].sort().join('')) fail('每個選項都要有 optionRationales');
  for (const id of ids) {
    if (!isText(rationales[id], 4)) {
      if (id in rationales) fail(`選項 ${id} 的解析空白或太短`);
      continue;
    }
    if (rationales[id].startsWith('正確') !== correct.includes(id)) fail(`選項 ${id} 的解析開頭與正解不符`);
  }
  const prose = [ex.summary, ex.correctRationale, ex.commonTrap, ...Object.values(rationales)].join('\n');
  if (/(選項|答案)\s*[A-F](?![A-Za-z])/.test(prose)) fail('解析不可用 A、B、C、D 指稱選項');
  if (LATEX.test([q.stem, ...options.map((o) => o.text), prose].join('\n'))) fail('含 LaTeX 公式，請改用一般文字');

  if (!TIERS.includes(q.difficultyTier)) fail('difficultyTier 不正確');
  if (!QTYPES.includes(q.questionType)) fail('questionType 不正確');
  if (headings && !headings.has(q.lessonSection)) fail(`講義沒有「${q.lessonSection}」這個標題`);
  if (!Array.isArray(q.sources) || !q.sources.length) fail('至少要有一筆 sources');
  else for (const s of q.sources) if (!isText(s.title) || !/^https:\/\//.test(s.url ?? '') || !DATE.test(s.checkedAt ?? '')) fail('sources 需有 title、https 網址與 checkedAt（YYYY-MM-DD）');
  if (q.authoring !== 'ai-drafted') fail('authoring 應為 ai-drafted');
  if (!Array.isArray(q.tags)) fail('tags 應為陣列');
  if (!['draft', 'ai-checked', 'human-reviewed', 'retired'].includes(q.reviewStatus)) fail('reviewStatus 不正確');
  if (q.reviewStatus === 'draft' ? q.verifiedAt !== null : !DATE.test(q.verifiedAt ?? '')) fail('verifiedAt 與 reviewStatus 不符');
  for (const o of options) if (!correct.includes(o.id) && ABSOLUTE.test(o.text)) warnings.push(`${at}: 誘答 ${o.id} 含絕對用語`);
}

function checkSet(task, at, all) {
  const questions = all.filter((q) => q.reviewStatus !== 'retired');
  if (questions.length !== task.questionTarget) errors.push(`${at}: ${questions.length} 題，目標 ${task.questionTarget} 題`);
  const multi = questions.filter((q) => q.type === 'multiple-choice').length;
  if (multi / questions.length < 0.12 || multi / questions.length > 0.3) warnings.push(`${at}: 複選 ${multi}／${questions.length}，建議約兩成`);
  const single = questions.filter((q) => q.type === 'single-choice' && q.options?.length === 4 && q.correctOptionIds?.length === 1);
  if (single.length < 8) return;
  let longest = 0;
  const position = { A: 0, B: 0, C: 0, D: 0 };
  for (const q of single) {
    const answer = q.options.find((o) => o.id === q.correctOptionIds[0]);
    if (!answer) continue;
    position[answer.id]++;
    if (q.options.every((o) => o === answer || o.text.length < answer.text.length)) longest++;
  }
  if (longest / single.length > 0.35) errors.push(`${at}: 正解是最長選項的有 ${longest}／${single.length}，不可超過三成五`);
  for (const [id, n] of Object.entries(position)) if (n / single.length > 0.4) errors.push(`${at}: 正解在 ${id} 的有 ${n}／${single.length}，不可超過四成`);
}

for (const domain of domains) {
  if (wanted.length && !wanted.includes(domain.code)) continue;
  for (const task of domain.tasks) {
    const headings = checkLesson(domain, task);
    const at = `questions/${domain.code}/${task.code}.json`;
    const file = join(root, 'questions', domain.code, `${task.code}.json`);
    if (!existsSync(file)) {
      errors.push(`${at}: 檔案不存在`);
      continue;
    }
    let questions;
    try {
      questions = JSON.parse(readFileSync(file, 'utf8'));
    } catch (e) {
      errors.push(`${at}: JSON 格式錯誤：${e.message}`);
      continue;
    }
    if (!Array.isArray(questions) || !questions.length) {
      errors.push(`${at}: 應為非空的 JSON 陣列`);
      continue;
    }
    questionCount += questions.length;
    questions.forEach((q, i) => checkQuestion(q, `${at} ${q.id ?? `第 ${i + 1} 題`}`, domain, task, headings));
    checkSet(task, at, questions);
  }
}

for (const w of warnings) console.log(`警告  ${w}`);
for (const e of errors) console.log(`錯誤  ${e}`);
console.log(`\n講義 ${lessonCount} 份、題目 ${questionCount} 題：${errors.length} 個錯誤、${warnings.length} 個警告`);
process.exit(errors.length ? 1 : 0);
