// Salvataggio dei dati nel browser (localStorage). Nessun server, nessun account.
import { uid } from './util.js';
import { SCHOOL_YEAR } from './calc.js';

export const STORAGE_KEY = 'wrapped-scolastico-v1';
export const DEMO_FLAG = 'wrapped-scolastico-demo';

export const PALETTE = [
  '#8b5cf6', '#22d3ee', '#f472b6', '#34d399', '#fbbf24',
  '#fb7185', '#60a5fa', '#a3e635', '#c084fc', '#f97316',
];

export function emptyState() {
  return {
    profile: {
      nome: 'Matthias Dantone',
      classe: '3DS',
      scuola: 'Istituto Tecnico Buonarroti, Trento',
      anno: SCHOOL_YEAR,
    },
    subjects: [],
    grades: [],
    absences: [],
    moments: [],
  };
}

export function demoState() {
  const s = emptyState();
  const subjects = [
    ['Italiano', '#fb7185'],
    ['Storia', '#fbbf24'],
    ['Inglese', '#60a5fa'],
    ['Matematica', '#f97316'],
    ['Informatica', '#8b5cf6'],
    ['Sistemi e Reti', '#22d3ee'],
    ['TPSIT', '#34d399'],
    ['GPOI', '#c084fc'],
    ['Scienze Motorie', '#a3e635'],
    ['Religione', '#94a3b8'],
  ];
  s.subjects = subjects.map(([nome, colore]) => ({ id: uid(), nome, colore }));

  const grade = (sigla, value, date, tipo, note) => ({
    id: uid(),
    subjectId: s.subjects.find((x) => x.nome === sigla).id,
    value,
    date,
    tipo,
    note: note || '',
  });

  s.grades = [
    grade('Italiano', 6.5, '2026-09-28', 'orale', 'Analisi del testo'),
    grade('Italiano', 7, '2026-10-15', 'scritto', 'Tema argomentativo'),
    grade('Italiano', 6, '2026-11-20', 'scritto', ''),
    grade('Storia', 7, '2026-10-02', 'orale', ''),
    grade('Storia', 8, '2026-11-27', 'orale', 'Il Risorgimento'),
    grade('Inglese', 8, '2026-10-09', 'scritto', 'Listening + writing'),
    grade('Inglese', 7.5, '2026-12-01', 'orale', ''),
    grade('Matematica', 5.5, '2026-10-05', 'scritto', 'Derivate'),
    grade('Matematica', 6, '2026-11-11', 'scritto', ''),
    grade('Matematica', 5, '2026-12-04', 'orale', 'Da recuperare'),
    grade('Informatica', 9, '2026-09-30', 'pratico', 'Basi di dati'),
    grade('Informatica', 8.5, '2026-10-23', 'scritto', 'SQL'),
    grade('Informatica', 10, '2026-11-18', 'pratico', 'Progetto in Java'),
    grade('Sistemi e Reti', 8, '2026-10-16', 'orale', ''),
    grade('Sistemi e Reti', 7.5, '2026-11-25', 'scritto', 'Subnetting'),
    grade('TPSIT', 7, '2026-10-21', 'pratico', ''),
    grade('TPSIT', 8, '2026-12-09', 'orale', ''),
    grade('GPOI', 8.5, '2026-11-06', 'scritto', 'Diagramma di Gantt'),
    grade('Scienze Motorie', 9, '2026-10-10', 'pratico', ''),
    grade('Scienze Motorie', 8, '2026-12-12', 'pratico', ''),
    grade('Religione', 8, '2026-11-13', 'orale', ''),
  ];

  s.absences = [
    { id: uid(), date: '2026-10-06', tipo: 'assenza', giorni: 1, giustificata: true, note: 'Influenza' },
    { id: uid(), date: '2026-10-07', tipo: 'assenza', giorni: 1, giustificata: true, note: 'Influenza' },
    { id: uid(), date: '2026-11-12', tipo: 'ritardo', giorni: 1, giustificata: false, note: 'Autobus in ritardo' },
    { id: uid(), date: '2026-11-24', tipo: 'assenza', giorni: 1, giustificata: false, note: '' },
    { id: uid(), date: '2026-12-03', tipo: 'uscita', giorni: 1, giustificata: true, note: 'Visita medica' },
    { id: uid(), date: '2026-12-11', tipo: 'ritardo', giorni: 1, giustificata: false, note: '' },
  ];

  s.moments = [
    { id: uid(), emoji: '🏆', titolo: '10 e lode al progetto di informatica', descrizione: 'Il database della biblioteca, funzionava al primo colpo.' },
    { id: uid(), emoji: '🎉', titolo: 'Festa di classe', descrizione: 'L\'ultima sera prima delle vacanze di Natale.' },
    { id: uid(), emoji: '⚽', titolo: 'Torneo di calcetto', descrizione: 'Secondo posto, ma che gol.' },
    { id: uid(), emoji: '🚌', titolo: 'Gita a Verona', descrizione: 'Tre giorni, due gelati al giorno.' },
    { id: uid(), emoji: '💻', titolo: 'Primo sito pubblicato', descrizione: 'Online, con il link mandato a tutti.' },
  ];

  return s;
}

function normalize(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== 'object') return base;
  const state = {
    profile: { ...base.profile, ...(raw.profile || {}) },
    subjects: Array.isArray(raw.subjects) ? raw.subjects : [],
    grades: Array.isArray(raw.grades) ? raw.grades : [],
    absences: Array.isArray(raw.absences) ? raw.absences : [],
    moments: Array.isArray(raw.moments) ? raw.moments : [],
  };
  // Toglie riferimenti a materie che non esistono più.
  const ids = new Set(state.subjects.map((s) => s.id));
  state.grades = state.grades.filter((g) => ids.has(g.subjectId));
  return state;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = demoState();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      localStorage.setItem(DEMO_FLAG, '1');
      return seeded;
    }
    return normalize(JSON.parse(raw));
  } catch (err) {
    console.warn('Dati non leggibili, riparto da zero.', err);
    return emptyState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Salvataggio non riuscito.', err);
  }
}

export function isDemo() {
  return localStorage.getItem(DEMO_FLAG) === '1';
}

export function clearDemoFlag() {
  localStorage.removeItem(DEMO_FLAG);
}

export function resetState() {
  const fresh = emptyState();
  saveState(fresh);
  clearDemoFlag();
  return fresh;
}

export function newSubject(nome, colore) {
  return { id: uid(), nome: String(nome).trim().slice(0, 40), colore };
}
