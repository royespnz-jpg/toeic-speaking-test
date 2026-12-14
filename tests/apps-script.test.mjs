import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { splitCode, stripMarkers, MAX_LINES } from '../scripts/split-gs.mjs';
import { answerRows, articleRows } from '../scripts/exam-gs.mjs';
import { RESPONSES, TOTAL_POINTS } from '../js/format.js';
import { ARTICLES, sourceText } from '../js/exam.js';
import { SCRIPT_VERSION, SCRIPT_APP } from '../js/config.js';

const DIR = new URL('../google-apps-script/', import.meta.url);
const code = readFileSync(new URL('Code.gs', DIR), 'utf8');
const ROOT = 'Speaking Test — Recordings';

// A small stand-in for the Google services the script uses.
function makeEnv(src = code) {
  const sheets = new Map();
  const makeSheet = (name) => {
    const data = [];
    const formulas = new Map(); // "r,c" → formula
    const rules = new Map(); // "r,c" → the score rule
    const sheet = {
      name,
      data,
      formulas,
      rules,
      getLastRow: () => data.length,
      getLastColumn: () => Math.max(0, ...data.map((r) => r.length)),
      appendRow: (row) => data.push([...row]),
      setFrozenRows: () => {},
      setColumnWidth: () => {},
      setColumnWidths: () => {},
      getRange: (r, c, nr = 1, nc = 1) => ({
        setValues: (vals) => {
          vals.forEach((row, i) => row.forEach((v, j) => ((data[r - 1 + i] ??= [])[c - 1 + j] = v)));
          return { setFontWeight: () => {} };
        },
        setValue: (v) => ((data[r - 1] ??= [])[c - 1] = v),
        setFormula: (f) => formulas.set(`${r},${c}`, f),
        setDataValidation: (rule) => rules.set(`${r},${c}`, rule),
        clearContent: () => data.splice(r - 1, nr),
        getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => data[r - 1 + i]?.[c - 1 + j] ?? '')),
        getFormulas: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => formulas.get(`${r + i},${c + j}`) ?? '')),
        setFontWeight: () => {},
        setWrap() { return this; },
        setVerticalAlignment() { return this; },
      }),
    };
    return sheet;
  };
  const folders = new Map();
  const files = [];
  const props = new Map();
  let made = 0; // how many times a folder was created at the top of the Drive
  const makeFolder = (path) => {
    if (folders.has(path)) return folders.get(path);
    const f = {
      path,
      trashed: false,
      getId: () => `folder:${path}`,
      isTrashed: () => f.trashed,
      getUrl: () => `https://drive/${encodeURIComponent(path)}`,
      getFoldersByName: (name) => iter(folders.has(`${path}/${name}`) ? [folders.get(`${path}/${name}`)] : []),
      createFolder: (name) => makeFolder(`${path}/${name}`),
      createFile: (blob) => {
        const n = files.length;
        const file = { blob, folder: path, getUrl: () => `https://drive/file/${n}`, getId: () => `id${n}`, setDescription: (d) => (file.description = d) };
        files.push(file);
        return file;
      },
    };
    folders.set(path, f);
    return f;
  };
  const iter = (items) => {
    let i = 0;
    return { hasNext: () => i < items.length, next: () => items[i++] };
  };
  const ctx = {
    console,
    Logger: { log: () => {} },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getName: () => 'Speaking Test 2026',
        getSheetByName: (n) => sheets.get(n) || null,
        insertSheet: (n) => {
          const s = makeSheet(n);
          sheets.set(n, s);
          return s;
        },
      }),
      newDataValidation: () => {
        const rule = {};
        const b = {
          requireNumberBetween: (min, max) => ((rule.min = min), (rule.max = max), b),
          setAllowInvalid: (allow) => ((rule.allowInvalid = allow), b),
          setHelpText: (text) => ((rule.help = text), b),
          build: () => rule,
        };
        return b;
      },
    },
    DriveApp: {
      getFoldersByName: (name) => iter(folders.has(name) && !folders.get(name).trashed ? [folders.get(name)] : []),
      createFolder: (name) => (made++, makeFolder(name)),
      getFolderById: (id) => {
        const f = [...folders.values()].find((x) => x.getId() === id);
        if (!f) throw new Error('No item with the given ID could be found.');
        return f;
      },
    },
    PropertiesService: {
      getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v) }),
    },
    Utilities: {
      base64Decode: (s) => [...Buffer.from(s, 'base64')],
      newBlob: (bytes, type, name) => ({ bytes, type, name }),
    },
    LockService: { getScriptLock: () => ({ waitLock: () => {}, releaseLock: () => {} }) },
    ContentService: {
      MimeType: { JSON: 'json' },
      createTextOutput: (body) => ({ body, setMimeType() { return this; } }),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  const post = (payload) => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(payload) } }).body);
  return { ctx, post, sheets, files, folders, props, madeAtTop: () => made };
}

const plain = (x) => JSON.parse(JSON.stringify(x));
const who = { attempt: 'mg1abc-x7y8z9', student: 'Ana Pérez' };
const audio = Buffer.from('fake webm').toString('base64');

test('setup makes the sheets, the articles, the rubric and the Drive folder', () => {
  const { ctx, sheets, folders } = makeEnv();
  assert.match(ctx.setup(), /Listo/);
  assert.deepEqual([...sheets.keys()], ['Exams', 'Responses', 'Articles', 'Rubric']);
  assert.deepEqual(sheets.get('Exams').data[0], [
    'Started', 'Student', 'Articles', 'Status', 'Answers', 'Finished', 'Left the page', 'Restarts', `Total (of ${TOTAL_POINTS})`, 'Folder', 'Attempt',
  ]);
  assert.deepEqual(sheets.get('Responses').data[0], [
    'Recorded', 'Student', 'Article', 'Question', 'Prompt', 'Seconds', 'Recording', 'Score', 'Out of', 'Comments', 'Attempt',
  ]);
  // The articles: one row for each, and where it is in the exam.
  const articles = sheets.get('Articles').data;
  assert.deepEqual(articles[0], ['Article', 'Title', 'Source', 'In the exam']);
  assert.equal(articles.length, 1 + ARTICLES.length);
  assert.deepEqual(articles[4], [4, ARTICLES[3].title, 'Simon Jenkins · The Guardian, 16 October 2026', 'Question 1']);
  assert.equal(articles[9][3], 'Question 9');
  assert.equal(articles[12][3], 'Questions 7–9 (on the programme)');
  // The rubric: the course's scoring guide, a row for each score from 5 to 0 and a column for each criterion.
  const rubric = sheets.get('Rubric').data;
  assert.deepEqual(rubric.map((r) => r[0]), ['Score', '5', '4', '3', '2', '1', '0']);
  assert.deepEqual(rubric[0], [
    'Score',
    'Question 1 · Questions 1–2, both readings: Pronunciation and Intelligibility (0–5)',
    'Question 2 · Questions 1–2, both readings: Stress, Intonation, Rhythm, and Pausing (0–5)',
    'Question 3 · Relevant Details and Task Fulfillment (0–4 of 10)',
    'Question 3 · Delivery, Fluency, and Intelligibility (0–3 of 10)',
    'Question 3 · Vocabulary and Grammatical Structures (0–3 of 10)',
    'Questions 4–6 · Respond to Questions (0–5 each)',
    'Questions 7–9 · Respond to Questions Using Information Provided (0–3 each)',
    'Question 10 · Propose a Solution (0–5)',
    'Question 11 · Express an Opinion (0–5)',
  ]);
  assert.ok(rubric.slice(1).every((r) => r.length === 10 && r.every((cell) => String(cell).length > 0)));
  // Each criterion describes the scores up to its highest one, and only those.
  const top = [5, 5, 4, 3, 3, 5, 3, 5, 5];
  top.forEach((max, j) => rubric.slice(1).forEach((r) => assert.equal(r[j + 1] === '—', Number(r[0]) > max, `${rubric[0][j + 1]}: ${r[0]}`)));
  // The criteria add up to the test's points: Questions 1–2 once, the picture's three, 4–6 and 7–9 three times, 10 and 11.
  assert.equal(5 + 5 + (4 + 3 + 3) + 3 * 5 + 3 * 3 + 5 + 5, TOTAL_POINTS);
  assert.match(rubric[1][1], /^Pronunciation is consistently clear and highly intelligible\./);
  assert.match(rubric[3][7], /^The response is a full, relevant, socially appropriate reply to the question\. In the case of Questions 7–9, information from the prompt is accurate\.\n• The delivery requires little listener effort\./);
  assert.match(rubric[1][8], /^The response successfully completes all parts of the task .* ALL of the following:\n• The speaker plays the appropriate role/);
  assert.match(rubric[1][9], /characterized by ALL of the following:\n• The speaker’s choice or opinion is supported/);
  // Running setup again rewrites the rubric and the articles instead of adding rows twice.
  ctx.setup();
  assert.equal(sheets.get('Rubric').data.length, 7);
  assert.equal(sheets.get('Articles').data.length, 15);
  assert.ok(folders.has(ROOT));
  const info = JSON.parse(ctx.doGet().body);
  assert.deepEqual(info, { ok: true, app: 'Speaking Test', sheet: 'Speaking Test 2026', version: 5, articles: 14 });
  assert.equal(info.app, SCRIPT_APP, 'the Teacher page knows this script by its name');
  assert.ok(info.version >= SCRIPT_VERSION, 'the page works with this script');
});

test('the exam in the script is the one on the page', () => {
  const { ctx } = makeEnv();
  assert.deepEqual(plain(vm.runInContext('ANSWERS', ctx)), answerRows(), 'run: npm run gs');
  assert.deepEqual(plain(vm.runInContext('ARTICLES', ctx)), articleRows(), 'run: npm run gs');
  assert.deepEqual(plain(vm.runInContext('QUESTIONS', ctx)), RESPONSES.map((r) => r.id));
  assert.equal(vm.runInContext('TOTAL', ctx), TOTAL_POINTS);
  assert.deepEqual(plain(vm.runInContext('SOURCE', ctx)), Object.fromEntries(RESPONSES.map((r) => [r.id, sourceText(r.id)])));
  assert.equal(vm.runInContext('ALL_ARTICLES', ctx), '1–14');
});

test('no limit: any number of students take the same exam, at the same time or not, and again', () => {
  const { post, sheets, files } = makeEnv();
  const students = Array.from({ length: 60 }, (_, i) => ({ attempt: `class-${String(i).padStart(3, '0')}`, student: `Student ${i + 1}` }));
  for (const s of students) assert.equal(post({ type: 'start', ...s }).ok, true);
  for (const s of students) assert.equal(post({ type: 'recording', ...s, qid: 'q1', mime: 'audio/webm', audio }).ok, true);
  // The same student again, another attempt: another row.
  assert.equal(post({ type: 'start', attempt: 'class-again', student: 'Student 1' }).ok, true);
  const exams = sheets.get('Exams').data.slice(1);
  assert.equal(exams.length, 61);
  assert.ok(exams.every((r) => r[2] === '1–14'), 'everyone has the same exam, with all the articles');
  assert.equal(files.length, 60);
  assert.equal(sheets.get('Versions'), undefined, 'no versions to give out');
});

test('a page from before, which asks for a version, is told to reload', () => {
  const { post, sheets } = makeEnv();
  const res = post({ type: 'version', student: 'Ana' });
  assert.equal(res.ok, false);
  assert.match(res.error, /^The exam has changed\. Reload the page to get it\.$/);
  assert.equal(sheets.get('Versions'), undefined);
});

test('a sheet of the exam with 14 versions keeps its rows where they are, under the new names', () => {
  const { ctx, post, sheets } = makeEnv();
  const ss = ctx.SpreadsheetApp.getActiveSpreadsheet();
  const oldExam = ['2026-11-30', 'Old Student', 7, 'finished', 11, '2026-11-30', 0, 0, '', 'https://drive/old', 'old-attempt'];
  const oldAnswer = ['2026-11-30', 'Old Student', 7, 'Question 1', 'A text', 45, '', 4, 5, '', 'old-attempt'];
  const exams = ss.insertSheet('Exams');
  exams.appendRow(['Started', 'Student', 'Version', 'Status', 'Answers', 'Finished', 'Left the page', 'Restarts', 'Total (of 54)', 'Folder', 'Attempt']);
  exams.appendRow(oldExam);
  const responses = ss.insertSheet('Responses');
  responses.appendRow(['Recorded', 'Student', 'Version', 'Question', 'Prompt', 'Seconds', 'Recording', 'Score', 'Out of', 'Comments', 'Attempt']);
  responses.appendRow(oldAnswer);
  ss.insertSheet('Versions').appendRow(['Given', 'Student', 'Version', 'Article']);
  ctx.setup();
  // Version n of that exam was all from article n: the column keeps its numbers under its new name.
  assert.equal(sheets.get('Exams').data[0][2], 'Articles');
  assert.equal(sheets.get('Responses').data[0][2], 'Article');
  assert.deepEqual(sheets.get('Exams').data[1], oldExam);
  assert.deepEqual(sheets.get('Responses').data[1], oldAnswer);
  assert.deepEqual(sheets.get('Versions').data, [['Given', 'Student', 'Version', 'Article']], 'left as it was');
  // A new exam goes in the same columns: the score where the old ones are, and its total adds them up the same way.
  post({ type: 'start', ...who });
  post({ type: 'recording', ...who, qid: 'q9', mime: 'audio/webm', audio });
  const answer = sheets.get('Responses').data[2];
  assert.deepEqual([answer[1], answer[2], answer[3], answer[8], answer[10]], ['Ana Pérez', '8 and 9', 'Question 9', 3, who.attempt]);
  assert.equal(sheets.get('Exams').formulas.get('3,9'), '=IF(COUNTIFS(Responses!K:K,K3,Responses!H:H,"<>")=0,"",SUMIFS(Responses!H:H,Responses!K:K,K3))');
});

test('an exam: start, eleven answers in the student’s folder, finish', () => {
  const { post, sheets, files } = makeEnv();
  assert.equal(post({ type: 'start', ...who, startedAt: '2026-11-25T15:00:00Z' }).ok, true);
  assert.equal(post({ type: 'start', ...who }).duplicate, true);
  for (const r of RESPONSES) {
    const res = post({ type: 'recording', ...who, qid: r.id, label: r.label, prompt: `Prompt of ${r.id}`, durationSec: 44.6, mime: 'audio/webm;codecs=opus', audio, recordedAt: '2026-11-25T15:05:00Z' });
    assert.equal(res.ok, true, res.error);
    assert.match(res.url, /^https:\/\/drive\/file\//);
  }
  // The same answer sent twice (the first reply got lost) is saved once.
  const again = post({ type: 'recording', ...who, qid: 'q8', mime: 'audio/webm', audio });
  assert.equal(again.duplicate, true);
  assert.equal(again.url, 'https://drive/file/7');
  assert.equal(files.length, 11);
  assert.equal(files[0].folder, `${ROOT}/Ana Pérez · x7y8z9`);
  assert.deepEqual(files.map((f) => f.blob.name), RESPONSES.map((r) => `${r.label}.webm`));
  assert.equal(files[2].description, 'Prompt of q3');
  const responses = sheets.get('Responses');
  assert.equal(responses.data.length, 12);
  assert.deepEqual(responses.data[1].slice(1, 6), ['Ana Pérez', '4', 'Question 1', 'Prompt of q1', 45]);
  assert.deepEqual(responses.data.slice(1).map((row) => row[2]), ['4', '5', '7', '2', '1', '13', '6', '10', '8 and 9', '11', '3'], 'the article of each answer');
  assert.deepEqual(responses.data.slice(1).map((row) => row[8]), [5, 5, 10, 5, 5, 5, 3, 3, 3, 5, 5], 'the highest score of each answer');
  assert.match(responses.formulas.get('2,7'), /^=HYPERLINK\("https:\/\/drive\/file\/0","▶ Listen"\)$/);
  // The score cells of Questions 1–3 say what goes in them.
  assert.deepEqual(plain(responses.rules.get('2,8')), {
    min: 0, max: 5, allowInvalid: false, help: 'Questions 1–2, both readings: pronunciation and intelligibility. A number from 0 to 5.',
  });
  assert.equal(responses.rules.get('3,8').help, 'Questions 1–2, both readings: stress, intonation, rhythm, and pausing. A number from 0 to 5.');
  assert.equal(responses.rules.get('4,8').help,
    'Relevant details and task fulfillment (0–4) + delivery, fluency, and intelligibility (0–3) + vocabulary and grammatical structures (0–3). A number from 0 to 10.');
  assert.equal(responses.rules.get('4,8').max, 10);
  assert.deepEqual(plain(responses.rules.get('5,8')), { min: 0, max: 5, allowInvalid: false, help: 'A number from 0 to 5.' });
  assert.deepEqual(plain(responses.rules.get('8,8')), { min: 0, max: 3, allowInvalid: false, help: 'A number from 0 to 3.' });
  assert.equal(responses.rules.get('11,8').max, 5);
  assert.equal(responses.rules.get('12,8').max, 5);

  assert.equal(post({ type: 'finish', ...who, leftPage: 1, resumed: 0, finishedAt: '2026-11-25T15:25:00Z' }).ok, true);
  const exam = sheets.get('Exams').data[1];
  assert.deepEqual([exam[1], exam[2], exam[3], exam[4], exam[6], exam[7], exam[10]], ['Ana Pérez', '1–14', 'finished', 11, 1, 0, who.attempt]);
  assert.match(exam[9], /^https:\/\/drive\//);
  // The total adds the scores of this attempt, and stays empty until one is given.
  assert.equal(sheets.get('Exams').formulas.get('2,9'), '=IF(COUNTIFS(Responses!K:K,K2,Responses!H:H,"<>")=0,"",SUMIFS(Responses!H:H,Responses!K:K,K2))');
});

test('an exam that never sent its start is added when it finishes', () => {
  const { post, sheets } = makeEnv();
  assert.equal(post({ type: 'finish', ...who, leftPage: 0, resumed: 2, finishedAt: '2026-11-25T15:25:00Z' }).ok, true);
  const exam = sheets.get('Exams').data[1];
  assert.deepEqual([exam[1], exam[2], exam[3], exam[4], exam[7]], ['Ana Pérez', '1–14', 'finished', 0, 2]);
});

test('a second folder with the same name is never made', () => {
  const { ctx, post, folders, props, madeAtTop } = makeEnv();
  ctx.setup();
  ctx.setup();
  post({ type: 'start', ...who });
  assert.equal(madeAtTop(), 1);
  assert.equal(props.get('ROOT_FOLDER_ID'), `folder:${ROOT}`);
  // The teacher renames the folder: the script still uses it (it remembers which one it is).
  const root = folders.get(ROOT);
  folders.delete(ROOT);
  folders.set('Examen oral', root);
  post({ type: 'start', ...who, attempt: 'mg1abc-aaaaaa' });
  assert.equal(madeAtTop(), 1);
  // Only if the folder is in the trash does the script make a new one.
  root.trashed = true;
  post({ type: 'start', ...who, attempt: 'mg1abc-bbbbbb' });
  assert.equal(madeAtTop(), 2);
});

test('a demo is marked as one; a version a page from before still sends is left out', () => {
  const { post, sheets, files } = makeEnv();
  post({ type: 'start', ...who, demo: true });
  assert.equal(sheets.get('Exams').data[1][3], 'demo');
  post({ type: 'start', ...who, attempt: 'mg1abc-cccccc', version: '=1+1' });
  assert.equal(sheets.get('Exams').data[2][2], '1–14');
  post({ type: 'recording', ...who, attempt: 'mg1abc-cccccc', version: 3, qid: 'q7', mime: 'audio/mp4', audio });
  assert.equal(files[0].folder, `${ROOT}/Ana Pérez · cccccc`);
  assert.equal(files[0].blob.name, 'Question 7.m4a');
  assert.equal(sheets.get('Responses').data[1][2], '6');
});

test('the answer is saved even if the score rule can’t be set', () => {
  const { ctx, post, sheets } = makeEnv();
  ctx.SpreadsheetApp.newDataValidation = () => {
    throw new Error('not here');
  };
  const res = post({ type: 'recording', ...who, qid: 'q10', mime: 'audio/webm', audio });
  assert.equal(res.ok, true, res.error);
  assert.equal(sheets.get('Responses').data.length, 2);
});

test('bad requests are refused with a message', () => {
  const { post } = makeEnv();
  assert.match(post({ type: 'recording', ...who, qid: 'q12', mime: 'audio/webm', audio }).error, /Pregunta desconocida/);
  assert.match(post({ type: 'recording', ...who, qid: 'constructor', mime: 'audio/webm', audio }).error, /Pregunta desconocida/);
  assert.match(post({ type: 'recording', ...who, qid: 'q7', mime: 'text/html', audio }).error, /no es un audio/);
  assert.match(post({ type: 'recording', ...who, qid: 'q7', mime: 'audio/webm' }).error, /No llegó el audio/);
  assert.match(post({ type: 'recording', ...who, attempt: '../x', qid: 'q7', mime: 'audio/webm', audio }).error, /Intento inválido/);
  assert.match(post({ type: 'start', ...who, student: ' ' }).error, /Falta el nombre/);
  assert.match(post({ type: 'nope' }).error, /Pedido desconocido/);
  // A name that looks like a formula stays text.
  const { post: post2, sheets } = makeEnv();
  post2({ type: 'start', ...who, student: '=IMPORTXML("x")' });
  assert.equal(sheets.get('Exams').data[1][1], '\'=IMPORTXML("x")');
  post2({ type: 'recording', ...who, student: '=IMPORTXML("x")', qid: 'q2', mime: 'audio/webm', audio });
  assert.equal(sheets.get('Responses').data[1][1], '\'=IMPORTXML("x")');
});

test('the code still works if the editor joins its lines (only block comments)', () => {
  assert.doesNotThrow(() => new vm.Script(code.replace(/\n/g, ' ')));
});

test('the parts are the whole Code.gs, in order, and short', () => {
  const names = readdirSync(new URL('partes/', DIR)).filter((f) => f.endsWith('.gs')).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)));
  const parts = names.map((n) => stripMarkers(readFileSync(new URL(`partes/${n}`, DIR), 'utf8')));
  assert.deepEqual(parts, splitCode(code), 'run: node scripts/split-gs.mjs');
  assert.ok(parts.length <= 6, `${parts.length} parts`);
  for (const p of parts) {
    assert.doesNotThrow(() => new vm.Script(p), 'each part is complete code');
    assert.ok(p.split('\n').length <= MAX_LINES, `a part has ${p.split('\n').length} lines`);
  }
});

test('the parts work one after the other, as the Apps Script editor loads them', () => {
  const { ctx, post } = makeEnv(splitCode(code).join('\n\n'));
  assert.match(ctx.setup(), /Listo/);
  assert.equal(post({ type: 'start', ...who }).ok, true);
  assert.equal(post({ type: 'recording', ...who, qid: 'q11', mime: 'audio/webm', audio }).ok, true);
  assert.equal(post({ type: 'finish', ...who }).ok, true);
});
