/* ── Speaking Test · parte 1 de 6 ── */

/*
 * ── Speaking Test · Google Apps Script ──
 *
 * Recibe las grabaciones del examen oral completo (Questions 1–11, formato
 * TOEIC Speaking) y las guarda en tu Google Drive, con una fila por respuesta
 * en esta planilla para que pongas la nota. Es un solo examen para todos, sin
 * límite de estudiantes, y cada pregunta sale de uno de los 14 artículos: la
 * columna «Article» de Responses dice de cuál, y la hoja «Articles» los lista.
 *
 * Instalación (una vez):
 *   1. Creá una planilla nueva (sheets.new) → Extensiones → Apps Script.
 *   2. Borrá lo que haya, pegá todo este archivo (o las partes, en orden) y guardá.
 *   3. Elegí la función «setup» → ▶ Ejecutar → aceptá los permisos.
 *   4. Implementar → Nueva implementación → Aplicación web · Ejecutar como: Yo ·
 *      Quién tiene acceso: Cualquier persona → copiá la URL que termina en /exec.
 *   5. Pasale la URL a quien arma la página (o pegala en …/#teacher y guardá).
 * Si cambiás este código: ejecutá «setup» otra vez y después Implementar →
 * Administrar implementaciones → ✏ → Nueva versión.
 */

const APP = 'Speaking Test';
const VERSION = 5;
const ROOT_FOLDER = 'Speaking Test — Recordings';
/* exam:start */
/* The recorded answers (id, label, highest score, how to score, the articles it comes from) and
   the 14 articles (number, title, source, where in the exam). Made from js/format.js and js/exam.js:
   npm run gs. */
const ANSWERS = [
  ["q1","Question 1",5,"Questions 1–2, both readings: pronunciation and intelligibility.","4"],
  ["q2","Question 2",5,"Questions 1–2, both readings: stress, intonation, rhythm, and pausing.","5"],
  ["q3","Question 3",10,"Relevant details and task fulfillment (0–4) + delivery, fluency, and intelligibility (0–3) + vocabulary and grammatical structures (0–3).","7"],
  ["q4","Question 4",5,"","2"],
  ["q5","Question 5",5,"","1"],
  ["q6","Question 6",5,"","13"],
  ["q7","Question 7",3,"","6"],
  ["q8","Question 8",3,"","10"],
  ["q9","Question 9",3,"","8 and 9"],
  ["q10","Question 10",5,"","11"],
  ["q11","Question 11",5,"","3"],
];
const ARTICLES = [
  [1,"‘It keeps growing’: the tent camp that stands against Spain’s housing crisis","Ashifa Kassam · The Guardian, 29 September 2026","Question 5"],
  [2,"‘I’m screwed’: young adults forced by EU housing crisis to live with parents","Clea Skopeliti · The Guardian, 21 May 2024","Question 4"],
  [3,"AI threatens democracy. But we are not powerless: here’s how to fight back","Carine Fouteau · The Guardian, 16 October 2026","Question 11"],
  [4,"We are teaching children maths they will never use. Isn’t it better to help them speak fluently?","Simon Jenkins · The Guardian, 16 October 2026","Question 1"],
  [5,"Britain is addicted to prisons. Our crumbling probation service proves they don’t work","Polly Toynbee · The Guardian, 16 October 2026","Question 2"],
  [6,"The scandal of food waste – and how we can stop it","Julian Baggini · The Guardian, 8 October 2024","Question 7"],
  [7,"‘I have no neighbours’: overtourism pushes residents in Spain and Portugal to the limit","Ashifa Kassam · The Guardian, 25 January 2025","Question 3"],
  [8,"‘The way universities are run is making us ill’: inside the student mental health crisis","Samira Shackle · The Guardian, 27 September 2019","Question 9"],
  [9,"Japan’s September surge in student suicides: What are the key drivers?","Mai Yoshikawa · The Japan Times, 23 September 2026","Question 9"],
  [10,"School phone bans alone do not improve grades or wellbeing, says UK study","Matthew Weaver · The Guardian, 5 February 2025","Question 8"],
  [11,"Do you remember your first crappy job? Today’s young people would wish for half your luck","Gaby Hinsliff · The Guardian, 20 February 2026","Question 10"],
  [12,"Burnt out: is the exhausting cult of productivity finally over?","Zoe Williams · The Guardian, 22 April 2021","Questions 7–9 (on the programme)"],
  [13,"‘Where do they expect us to go?’ Life at one Bay Area encampment before eviction","Maanvi Singh · The Guardian, 5 May 2022","Question 6"],
  [14,"How do we know that the climate crisis is to blame for extreme weather?","Damian Carrington · The Guardian, 18 November 2024","Questions 7–9 (on the programme)"],
];
/* exam:end */
const QUESTIONS = ANSWERS.map(function (a) { return a[0]; });
const LABELS = {};
const MAX = {};
const SCORING = {};
const SOURCE = {};
ANSWERS.forEach(function (a) {
  LABELS[a[0]] = a[1]; MAX[a[0]] = a[2]; SCORING[a[0]] = a[3] || ''; SOURCE[a[0]] = a[4] || '';
});
const TOTAL = ANSWERS.reduce(function (n, a) { return n + a[2]; }, 0);
/* Every student takes the same exam: it has all the articles. */
const ALL_ARTICLES = '1–' + ARTICLES.length;
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

const SHEETS = {
  exams: {
    name: 'Exams',
    headers: [
      'Started', 'Student', 'Articles', 'Status', 'Answers', 'Finished',
      'Left the page', 'Restarts', 'Total (of ' + TOTAL + ')', 'Folder', 'Attempt',
    ],
  },
  responses: {
    name: 'Responses',
    headers: [
      'Recorded', 'Student', 'Article', 'Question', 'Prompt',
      'Seconds', 'Recording', 'Score', 'Out of', 'Comments', 'Attempt',
    ],
  },
  articles: {
    name: 'Articles',
    headers: ['Article', 'Title', 'Source', 'In the exam'],
  },
  rubric: {
    name: 'Rubric',
    /* A column for each criterion of RUBRIC (the next part). */
    get headers() { return ['Score'].concat(RUBRIC.map(function (c) { return c[0]; })); },
  },
};
/* Exams and Responses keep the columns of the exam with 14 versions, where version n
   was all from article n: the rows of that exam stay right where they are. */
const EX = { articles: 3, status: 4, answers: 5, finished: 6, left: 7, restarts: 8, total: 9, folder: 10, attempt: 11 };
const RE = { article: 3, label: 4, recording: 7, score: 8, max: 9, attempt: 11 };

/* ── fin de la parte 1 de 6 ── */
