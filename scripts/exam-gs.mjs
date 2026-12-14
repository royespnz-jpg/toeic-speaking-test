#!/usr/bin/env node
// Copies what the teacher's script needs from the page into Code.gs, so they
// always match: the recorded answers with their highest scores and the
// articles they come from (ANSWERS, from js/format.js and js/exam.js), and the
// 14 articles for the «Articles» tab (ARTICLES, from js/exam.js). Then split
// the script again:
//
//   node scripts/exam-gs.mjs && node scripts/split-gs.mjs   (npm run gs)

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RESPONSES } from '../js/format.js';
import { ARTICLES, inExam, sourceText } from '../js/exam.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'google-apps-script', 'Code.gs');

// id, label, highest score, how to score (or '') and the articles of each recorded answer.
export const answerRows = () => RESPONSES.map((r) => [r.id, r.label, r.max, r.scoring, sourceText(r.id)]);
// The «Articles» tab: number, title, author and newspaper, and where the article is in the exam.
export const articleRows = () => ARTICLES.map((a) => [a.n, a.title, `${a.author} · ${a.outlet}, ${a.date}`, inExam(a.n)]);

export function examBlock() {
  return [
    '/* exam:start */',
    '/* The recorded answers (id, label, highest score, how to score, the articles it comes from) and',
    '   the 14 articles (number, title, source, where in the exam). Made from js/format.js and js/exam.js:',
    '   npm run gs. */',
    `const ANSWERS = [\n${answerRows().map((row) => `  ${JSON.stringify(row)},`).join('\n')}\n];`,
    `const ARTICLES = [\n${articleRows().map((row) => `  ${JSON.stringify(row)},`).join('\n')}\n];`,
    '/* exam:end */',
  ].join('\n');
}

export const EXAM_RE = /\/\* exam:start \*\/[\s\S]*?\/\* exam:end \*\//;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const code = readFileSync(SRC, 'utf8');
  if (!EXAM_RE.test(code)) throw new Error('the exam block (exam:start … exam:end) is not in Code.gs');
  // A function as the replacement: the text could have "$", which replace() would read as a pattern.
  writeFileSync(SRC, code.replace(EXAM_RE, () => examBlock()));
  console.log(`Code.gs: ${answerRows().length} answers, ${articleRows().length} articles`);
}
