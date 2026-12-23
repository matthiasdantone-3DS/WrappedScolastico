// Calcoli del riepilogo. Funzioni pure: nessun accesso al browser.
// Così sono facili da provare con node --test.

export const SCHOOL_YEAR = '2026 / 2027';

export const SCHOOL_MONTHS = [
  { m: 9, label: 'Set' },
  { m: 10, label: 'Ott' },
  { m: 11, label: 'Nov' },
  { m: 12, label: 'Dic' },
  { m: 1, label: 'Gen' },
  { m: 2, label: 'Feb' },
  { m: 3, label: 'Mar' },
  { m: 4, label: 'Apr' },
  { m: 5, label: 'Mag' },
  { m: 6, label: 'Giu' },
];

export function round2(n) {
  return Math.round(n * 100) / 100;
}

export function fmt(n, decimals = 2) {
  const value = Number(n);
  if (!Number.isFinite(value)) return '–';
  return value.toFixed(decimals).replace('.', ',');
}

export function monthIndex(iso) {
  const m = Number(String(iso || '').slice(5, 7));
  return SCHOOL_MONTHS.findIndex((x) => x.m === m);
}

export function gradesOf(state, subjectId) {
  return state.grades.filter((g) => g.subjectId === subjectId);
}

export function subjectAverage(state, subjectId) {
  const values = gradesOf(state, subjectId).map((g) => Number(g.value)).filter(Number.isFinite);
  if (!values.length) return null;
  return round2(values.reduce((a, b) => a + b, 0) / values.length);
}

// Materie con la loro media, dalla più alta alla più bassa.
export function averagesBySubject(state) {
  return state.subjects
    .map((s) => {
      const voti = gradesOf(state, s.id).length;
      return { ...s, media: subjectAverage(state, s.id), voti };
    })
    .sort((a, b) => {
      if (a.media == null && b.media == null) return a.nome.localeCompare(b.nome);
      if (a.media == null) return 1;
      if (b.media == null) return -1;
      return b.media - a.media;
    });
}

// Media semplice di tutti i voti.
export function overallAverage(state) {
  const values = state.grades.map((g) => Number(g.value)).filter(Number.isFinite);
  if (!values.length) return null;
  return round2(values.reduce((a, b) => a + b, 0) / values.length);
}

// Media delle medie delle materie (come fa il registro).
export function subjectWeightedAverage(state) {
  const medie = state.subjects.map((s) => subjectAverage(state, s.id)).filter((v) => v != null);
  if (!medie.length) return null;
  return round2(medie.reduce((a, b) => a + b, 0) / medie.length);
}

export function bestSubject(state) {
  return averagesBySubject(state).find((s) => s.media != null) || null;
}

export function worstSubject(state) {
  const list = averagesBySubject(state).filter((s) => s.media != null);
  if (list.length < 2) return null;
  return list[list.length - 1];
}

export function highestGrade(state) {
  if (!state.grades.length) return null;
  return state.grades.reduce((max, g) => (Number(g.value) > Number(max.value) ? g : max), state.grades[0]);
}

export function gradeDistribution(state) {
  const counts = {};
  for (const g of state.grades) {
    const v = Math.round(Number(g.value) * 2) / 2;
    counts[v] = (counts[v] || 0) + 1;
  }
  return Object.keys(counts)
    .map(Number)
    .sort((a, b) => a - b)
    .map((v) => ({ voto: v, count: counts[v] }));
}

// Voti in ordine di data, con media mobile per la linea di tendenza.
export function trendSeries(state) {
  const sorted = [...state.grades]
    .filter((g) => Number.isFinite(Number(g.value)))
    .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  return sorted.map((g, i) => {
    const from = Math.max(0, i - 4);
    const window = sorted.slice(from, i + 1).map((x) => Number(x.value));
    const media = window.reduce((a, b) => a + b, 0) / window.length;
    return { value: Number(g.value), media: round2(media), date: g.date, subjectId: g.subjectId };
  });
}

export function absenceStats(state) {
  const list = state.absences || [];
  const giorni = (a) => (Number(a.giorni) > 0 ? Number(a.giorni) : 1);
  const assenze = list.filter((a) => a.tipo === 'assenza');
  const ritardi = list.filter((a) => a.tipo === 'ritardo');
  const uscite = list.filter((a) => a.tipo === 'uscita');
  const giorniAssenza = assenze.reduce((sum, a) => sum + giorni(a), 0);
  const nonGiustificate = assenze.filter((a) => !a.giustificata).reduce((sum, a) => sum + giorni(a), 0);

  const byMonth = SCHOOL_MONTHS.map((m) => ({ ...m, count: 0 }));
  for (const a of list) {
    const idx = monthIndex(a.date);
    if (idx >= 0) byMonth[idx].count += giorni(a);
  }

  return {
    assenzeGiorni: giorniAssenza,
    nonGiustificate,
    ritardi: ritardi.length,
    uscite: uscite.length,
    voci: list.length,
    byMonth,
    // percentuale di presenza su circa 200 giorni di scuola
    presenza: Math.max(0, Math.round(((200 - giorniAssenza) / 200) * 100)),
  };
}

// Tutto quello che serve alle schermate di riepilogo.
export function summary(state) {
  const medie = averagesBySubject(state);
  return {
    media: overallAverage(state),
    mediaMaterie: subjectWeightedAverage(state),
    voti: state.grades.length,
    materie: state.subjects.length,
    materieConVoti: medie.filter((m) => m.media != null).length,
    mediaPerMateria: medie,
    migliore: bestSubject(state),
    peggiore: worstSubject(state),
    votoMassimo: highestGrade(state),
    distribuzione: gradeDistribution(state),
    trend: trendSeries(state),
    assenze: absenceStats(state),
    momenti: state.moments || [],
  };
}

export function suggestion(media) {
  if (media == null) return 'Aggiungi i tuoi voti per scoprire la tua media.';
  if (media >= 9) return 'Sei una macchina da 10. Continua così.';
  if (media >= 8) return 'Annata da eccellenza. Ti meriti una pausa.';
  if (media >= 7) return 'Sopra la media, con stile.';
  if (media >= 6) return 'Obiettivo raggiunto. Il prossimo anno si sale.';
  return 'Anno duro. Il recupero è la tua prossima vittoria.';
}
