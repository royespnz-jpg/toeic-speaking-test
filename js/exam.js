// The exam: one for everyone. Each question comes from one of the teacher's
// 14 articles, a different one each time: a passage to read aloud, a photo,
// a question about what an article tells, a talk on the programme of
// Questions 7–9, a problem an article describes, or its debate. SOURCES says
// which article each answer comes from. The programme of Questions 7–9 has
// six talks, one for each of six articles, so the exam has all 14.
//
//   read       Questions 1 and 2: two passages to read aloud
//   picture    Question 3: an article's photo (img/) and its credit
//   interview  Questions 4–6: the context of a telephone interview and 3 questions
//   info       Questions 7–9: the programme, the caller and 3 questions — the
//              questions are only heard, never shown
//   solution   Question 10: who the student answers as, and the voice message
//   opinion    Question 11: the topic

export const ARTICLES = [
  { n: 1, title: '‘It keeps growing’: the tent camp that stands against Spain’s housing crisis', outlet: 'The Guardian', author: 'Ashifa Kassam', date: '29 September 2026' },
  { n: 2, title: '‘I’m screwed’: young adults forced by EU housing crisis to live with parents', outlet: 'The Guardian', author: 'Clea Skopeliti', date: '21 May 2024' },
  { n: 3, title: 'AI threatens democracy. But we are not powerless: here’s how to fight back', outlet: 'The Guardian', author: 'Carine Fouteau', date: '16 October 2026' },
  { n: 4, title: 'We are teaching children maths they will never use. Isn’t it better to help them speak fluently?', outlet: 'The Guardian', author: 'Simon Jenkins', date: '16 October 2026' },
  { n: 5, title: 'Britain is addicted to prisons. Our crumbling probation service proves they don’t work', outlet: 'The Guardian', author: 'Polly Toynbee', date: '16 October 2026' },
  { n: 6, title: 'The scandal of food waste – and how we can stop it', outlet: 'The Guardian', author: 'Julian Baggini', date: '8 October 2024' },
  { n: 7, title: '‘I have no neighbours’: overtourism pushes residents in Spain and Portugal to the limit', outlet: 'The Guardian', author: 'Ashifa Kassam', date: '25 January 2025' },
  { n: 8, title: '‘The way universities are run is making us ill’: inside the student mental health crisis', outlet: 'The Guardian', author: 'Samira Shackle', date: '27 September 2019' },
  { n: 9, title: 'Japan’s September surge in student suicides: What are the key drivers?', outlet: 'The Japan Times', author: 'Mai Yoshikawa', date: '23 September 2026' },
  { n: 10, title: 'School phone bans alone do not improve grades or wellbeing, says UK study', outlet: 'The Guardian', author: 'Matthew Weaver', date: '5 February 2025' },
  { n: 11, title: 'Do you remember your first crappy job? Today’s young people would wish for half your luck', outlet: 'The Guardian', author: 'Gaby Hinsliff', date: '20 February 2026' },
  { n: 12, title: 'Burnt out: is the exhausting cult of productivity finally over?', outlet: 'The Guardian', author: 'Zoe Williams', date: '22 April 2021' },
  { n: 13, title: '‘Where do they expect us to go?’ Life at one Bay Area encampment before eviction', outlet: 'The Guardian', author: 'Maanvi Singh', date: '5 May 2022' },
  { n: 14, title: 'How do we know that the climate crisis is to blame for extreme weather?', outlet: 'The Guardian', author: 'Damian Carrington', date: '18 November 2024' },
];

export const EXAM = {
  read: [
    // Question 1 · article 4
    'At last the fourth R is born. Articulation – speaking – is to join reading, writing and arithmetic in the education canon. The pundits call it oracy. The education secretary, Lucy Powell, wants a radical reform of the national curriculum in England to reduce “desktop” working in favour of verbal fluency and practical skills.',
    // Question 2 · article 5
    'Eleven hostels and seven halfway houses, places that help probation officers supervise released prisoners, have just closed for repairs and because of a lack of staff. Drug addiction and mental health problems untreated in prisons, coupled with cuts to education, training and rehabilitation, make prisoners even less prepared for release.',
  ],
  // Question 3 · article 7
  picture: { file: 'a07.jpg', alt: 'Tourists pulling suitcases through a narrow street in an old city centre', credit: 'Photograph: Paco Freire/SOPA Images/LightRocket/Getty Images' },
  interview: {
    narrator: 'Imagine that a research company is preparing a report about housing. You have agreed to participate in a telephone interview about where you live.',
    questions: [
      // Question 4 · article 2
      'At what age do young people in your country usually leave their parents’ home?',
      // Question 5 · article 1
      'How easy is it for young people in your area to find a place to live? Why?',
      // Question 6 · article 13
      'What should cities do to help people who live on the streets?',
    ],
  },
  info: {
    // A programme of talks, each one about an article (`article`); the welcome and the lunch break have none.
    title: 'Big Questions Forum',
    when: 'Saturday 16 January · Riverside Library, Main Hall · Free entry',
    rows: [
      { time: '9:00 a.m.', talk: 'Welcome and coffee' },
      { time: '9:30 a.m.', talk: 'Food waste: how Denmark cut it by a quarter', speaker: 'a food-waste campaigner', article: 6 },
      { time: '10:30 a.m.', talk: 'Phones at school: why a ban alone doesn’t improve grades', speaker: 'an education researcher', article: 10 },
      { time: '11:30 a.m.', talk: 'Burnout: is the 100-hour working week finally over?', speaker: 'a workplace psychologist', article: 12 },
      { time: '12:30 p.m.', talk: 'Lunch break' },
      { time: '1:30 p.m.', talk: 'Anxiety and loneliness at university', speaker: 'a university counsellor', article: 8 },
      { time: '2:30 p.m.', talk: 'Japan: first for physical health, 32nd for mental well-being', speaker: 'a child psychiatrist', article: 9 },
      { time: '3:30 p.m.', talk: 'Extreme weather: what 744 studies say about climate change', speaker: 'a climate scientist', article: 14 },
    ],
    note: 'Each talk is based on an article from The Guardian or The Japan Times.',
    narrator: 'Hi, I’m interested in the Big Questions Forum at Riverside Library, but I don’t have the programme. Could you answer a few questions?',
    questions: [
      // Question 7 · article 6
      'What time is the talk about food waste, and what is it about?',
      // Question 8 · article 10
      'I heard that the talk about phones will say that banning them at school improves students’ grades. Is that right?',
      // Question 9 · articles 8 and 9
      'I’m a teacher, and I’m especially interested in students’ mental health. Could you tell me about the talks on that topic?',
    ],
  },
  // Question 10 · article 11
  solution: {
    role: 'Respond as if you are the manager of a café.',
    message: 'Hi, this is Jack Wilson. I’m eighteen, and I’ve just finished school. I’ve applied for more than twenty jobs in shops, pubs and cafés, but nobody has called me back. Most places say they want someone with experience, but how can I get experience if nobody gives me a first job? I’d really like to work at your café. Please call me back and tell me what I can do.',
  },
  // Question 11 · article 3
  opinion: 'Some people believe AI tools will help people to be better informed. Others believe they will spread more false information. Which view do you agree with?',
};

// The article each recorded answer comes from (Question 9 asks about two talks: two articles).
export const SOURCES = { q1: [4], q2: [5], q3: [7], q4: [2], q5: [1], q6: [13], q7: [6], q8: [10], q9: [8, 9], q10: [11], q11: [3] };

export const articleOf = (n) => ARTICLES.find((a) => a.n === Number(n)) || null;

// Where an article is in the exam: “Question 5”, or “Questions 7–9 (on the programme)”
// for a talk that no question asks about.
export function inExam(n) {
  const asked = Object.keys(SOURCES).filter((id) => SOURCES[id].includes(n)).map((id) => id.slice(1));
  if (asked.length) return `Question${asked.length > 1 ? 's' : ''} ${asked.join(', ')}`;
  return EXAM.info.rows.some((r) => r.article === n) ? 'Questions 7–9 (on the programme)' : '';
}

// The articles of an answer, as the teacher's sheet writes them: "4", or "8 and 9"
// (not "8, 9", which a sheet in Spanish could take for a number).
export function sourceText(id) {
  const ns = SOURCES[id] || [];
  return ns.length > 1 ? `${ns.slice(0, -1).join(', ')} and ${ns.at(-1)}` : ns.join('');
}
