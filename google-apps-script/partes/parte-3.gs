/* ── Speaking Test · parte 3 de 6 ── */

/* The Rubric tab's rows: each score from 5 to 0, and what it means for each criterion. */
function rubricRows_() {
  return ['5', '4', '3', '2', '1', '0'].map(function (score, i) {
    return [score].concat(RUBRIC.map(function (c) { return c[1][i]; }));
  });
}

function setup() {
  return withLock_(function () {
    /* The first row again, in case the exam changed (the total says how many points). */
    Object.keys(SHEETS).forEach(function (k) {
      sheet_(k).getRange(1, 1, 1, SHEETS[k].headers.length).setValues([SHEETS[k].headers]).setFontWeight('bold');
    });
    reference_('articles', ARTICLES);
    reference_('rubric', rubricRows_());
    rootFolder_();
    const msg = 'Listo: hojas Exams, Responses, Articles y Rubric, y la carpeta «' + ROOT_FOLDER +
      '» en tu Drive. Ahora implementá la aplicación web.';
    Logger.log(msg);
    return msg;
  });
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu(APP).addItem('Configurar (setup)', 'setup').addToUi();
}

function doGet() {
  const name = SpreadsheetApp.getActiveSpreadsheet().getName();
  return json_({ ok: true, app: APP, sheet: name, version: VERSION, articles: ARTICLES.length });
}

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    /* A page from before: it asked for one of the 14 versions. */
    if (data.type === 'version') throw new Error('The exam has changed. Reload the page to get it.');
    if (data.type === 'start') return json_(withLock_(function () { return start_(data); }));
    if (data.type === 'recording') return json_(recording_(data));
    if (data.type === 'finish') return json_(withLock_(function () { return finish_(data); }));
    throw new Error('Pedido desconocido: ' + String(data.type));
  } catch (err) {
    return json_({ ok: false, error: err.message });
  }
}

/* ── fin de la parte 3 de 6 ── */
