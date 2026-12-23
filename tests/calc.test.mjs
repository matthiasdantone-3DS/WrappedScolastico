// Test dei calcoli con node --test. Nessuna dipendenza.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  overallAverage, subjectAverage, averagesBySubject, subjectWeightedAverage,
  bestSubject, worstSubject, highestGrade, gradeDistribution, absenceStats,
  trendSeries, summary, suggestion, round2, fmt, SCHOOL_MONTHS,
} from '../src/calc.js';

function makeState() {
  return {
    profile: { nome: 'Matthias Dantone', classe: '3DS', scuola: 'Buonarroti', anno: '2026 / 2027' },
    subjects: [
      { id: 's1', nome: 'Matematica', colore: '#f00' },
      { id: 's2', nome: 'Italiano', colore: '#0f0' },
      { id: 's3', nome: 'Religione', colore: '#00f' },
    ],
    grades: [
      { id: 'g1', subjectId: 's1', value: 6, date: '2026-10-01', tipo: 'scritto' },
      { id: 'g2', subjectId: 's1', value: 8, date: '2026-11-01', tipo: 'orale' },
      { id: 'g3', subjectId: 's2', value: 7, date: '2026-09-15', tipo: 'orale' },
      { id: 'g4', subjectId: 's2', value: 9, date: '2026-12-01', tipo: 'scritto' },
    ],
    absences: [
      { id: 'a1', date: '2026-10-05', tipo: 'assenza', giorni: 2, giustificata: true },
      { id: 'a2', date: '2026-11-10', tipo: 'assenza', giorni: 1, giustificata: false },
      { id: 'a3', date: '2026-11-20', tipo: 'ritardo', giorni: 1, giustificata: false },
      { id: 'a4', date: '2026-12-02', tipo: 'uscita', giorni: 1, giustificata: true },
    ],
    moments: [{ id: 'm1', emoji: '🏆', titolo: '10 al progetto', descrizione: '' }],
  };
}

test('round2 e fmt usano la virgola', () => {
  assert.equal(round2(6.6666), 6.67);
  assert.equal(fmt(7.5), '7,50');
  assert.equal(fmt(7.5, 1), '7,5');
  assert.equal(fmt(Number.NaN), '–');
});

test('media generale e per materia', () => {
  const state = makeState();
  assert.equal(subjectAverage(state, 's1'), 7);
  assert.equal(subjectAverage(state, 's3'), null);
  assert.equal(overallAverage(state), 7.5);
  assert.equal(subjectWeightedAverage(state), 7.5);
});

test('materie senza voti finiscono in fondo', () => {
  const state = makeState();
  const list = averagesBySubject(state);
  assert.deepEqual(list.map((x) => x.nome), ['Italiano', 'Matematica', 'Religione']);
  assert.equal(list[2].media, null);
});

test('migliore, peggiore e voto massimo', () => {
  const state = makeState();
  assert.equal(bestSubject(state).nome, 'Italiano');
  assert.equal(worstSubject(state).nome, 'Matematica');
  assert.equal(highestGrade(state).value, 9);
});

test('distribuzione dei voti', () => {
  const state = makeState();
  assert.deepEqual(gradeDistribution(state), [
    { voto: 6, count: 1 },
    { voto: 7, count: 1 },
    { voto: 8, count: 1 },
    { voto: 9, count: 1 },
  ]);
});

test('tendenza: media mobile sugli ultimi 5 voti', () => {
  const state = makeState();
  const t = trendSeries(state);
  assert.equal(t.length, 4);
  assert.equal(t[0].media, 7);      // 6,7
  assert.equal(t[1].media, 6.5);    // 6,7,8
  assert.equal(t[3].media, 7.5);    // tutti
});

test('statistiche assenze', () => {
  const state = makeState();
  const a = absenceStats(state);
  assert.equal(a.assenzeGiorni, 3);
  assert.equal(a.nonGiustificate, 1);
  assert.equal(a.ritardi, 1);
  assert.equal(a.uscite, 1);
  assert.equal(a.voci, 4);
  assert.equal(a.byMonth.length, SCHOOL_MONTHS.length);
  assert.equal(a.byMonth.find((m) => m.m === 10).count, 2);
  assert.equal(a.byMonth.find((m) => m.m === 11).count, 2);
  assert.equal(a.byMonth.find((m) => m.m === 9).count, 0);
  assert.equal(a.presenza, Math.round(((200 - 3) / 200) * 100));
});

test('stato vuoto non rompe i calcoli', () => {
  const empty = { profile: {}, subjects: [], grades: [], absences: [], moments: [] };
  const s = summary(empty);
  assert.equal(s.media, null);
  assert.equal(s.voti, 0);
  assert.equal(s.migliori, undefined);
  assert.equal(s.migliore, null);
  assert.equal(s.peggiore, null);
  assert.equal(s.votoMassimo, null);
  assert.equal(s.assenze.assenzeGiorni, 0);
  assert.equal(suggestion(null), 'Aggiungi i tuoi voti per scoprire la tua media.');
});

test('suggerimento cambia con la media', () => {
  assert.equal(suggestion(9.5), 'Sei una macchina da 10. Continua così.');
  assert.equal(suggestion(8), 'Annata da eccellenza. Ti meriti una pausa.');
  assert.equal(suggestion(6.5), 'Obiettivo raggiunto. Il prossimo anno si sale.');
  assert.match(suggestion(5), /recupero/);
});
