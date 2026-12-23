// Interfaccia dell'app: navigazione, moduli, schermata Wrapped, esportazione.
import { esc, todayISO } from './util.js';
import { summary, suggestion, fmt, SCHOOL_YEAR } from './calc.js';
import {
  loadState, saveState, isDemo, clearDemoFlag, resetState,
  newSubject, emptyState, PALETTE,
} from './store.js';
import { barsChart, lineChart, donutChart, ring } from './charts.js';
import { posterDataUrl, downloadPoster, sharePoster } from './share.js';

const ROUTES = [
  { id: 'riepilogo', label: 'Riepilogo', ico: '🎬' },
  { id: 'voti', label: 'Voti', ico: '📝' },
  { id: 'materie', label: 'Materie', ico: '📚' },
  { id: 'assenze', label: 'Assenze', ico: '🗓️' },
  { id: 'momenti', label: 'Momenti', ico: '✨' },
  { id: 'impostazioni', label: 'Impostazioni', ico: '⚙️' },
];

const TITLES = {
  riepilogo: ['Il tuo anno di scuola', 'Tutto il 2026/2027 in una schermata.'],
  voti: ['Voti', 'Aggiungi un voto per ogni verifica.'],
  materie: ['Materie', 'Le materie del tuo anno.'],
  assenze: ['Assenze', 'Assenze, ritardi e uscite.'],
  momenti: ['Momenti', 'Le cose belle da ricordare.'],
  impostazioni: ['Impostazioni', 'Profilo, dati e privacy.'],
};

const GRADE_TIPI = ['orale', 'scritto', 'pratico'];
const ABS_TIPI = [
  ['assenza', 'Assenza'],
  ['ritardo', 'Ritardo'],
  ['uscita', 'Uscita'],
];

let state = loadState();
let route = currentRoute();

const app = document.getElementById('app');

function currentRoute() {
  const id = String(location.hash || '').replace(/^#\/?/, '');
  return ROUTES.some((r) => r.id === id) ? id : 'riepilogo';
}

function go(id) {
  if (location.hash === `#/${id}`) {
    route = id;
    render();
  } else {
    location.hash = `#/${id}`;
  }
}

function subjectName(id) {
  const s = state.subjects.find((x) => x.id === id);
  return s ? s.nome : 'Materia';
}

function subjectColor(id) {
  const s = state.subjects.find((x) => x.id === id);
  return s ? s.colore : '#8b5cf6';
}

function fmtDateShort(iso) {
  if (!iso || iso.length < 10) return '';
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

function voteClass(v) {
  const n = Number(v);
  if (n >= 7) return 'good';
  if (n >= 6) return 'mid';
  return 'bad';
}

/* ------------------------------------------------------------------ toast */

let toastTimer = null;
function toast(message) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* ------------------------------------------------------------------ shell */

function navButton(r, cls) {
  const active = r.id === route ? ' active' : '';
  return `<button type="button" class="${cls}${active}" data-action="nav" data-route="${r.id}">
    <span class="ico" aria-hidden="true">${r.ico}</span><span>${r.label}</span>
  </button>`;
}

function shell() {
  const [title, sub] = TITLES[route];
  return `
  <div class="shell">
    <aside class="sidebar">
      <div class="brand">
        <div class="brand-mark">W</div>
        <div class="brand-text"><strong>Wrapped Scolastico</strong><span>${esc(state.profile.anno || SCHOOL_YEAR)}</span></div>
      </div>
      <nav class="nav" aria-label="Sezioni">${ROUTES.map((r) => navButton(r, 'nav-btn')).join('')}</nav>
      <div class="sidebar-foot">
        <button type="button" class="btn-wrapped" data-action="open-wrapped">▶ Guarda il Wrapped</button>
        <p class="privacy-note"><strong>I tuoi dati restano qui.</strong> Niente account, niente server: tutto è salvato solo in questo browser.</p>
      </div>
    </aside>

    <main class="main">
      <header class="topbar">
        <div>
          <h1>${esc(title)}</h1>
          <p>${esc(sub)}</p>
        </div>
        <button type="button" class="btn-wrapped" data-action="open-wrapped">▶ Wrapped</button>
      </header>
      ${isDemo() ? demoBanner() : ''}
      <div id="page">${page()}</div>
    </main>
  </div>
  <nav class="tabbar" aria-label="Sezioni">${ROUTES.map((r) => navButton(r, 'tab')).join('')}</nav>
  `;
}

function demoBanner() {
  return `<div class="banner">
    <span><strong>Dati di esempio.</strong> Puoi guardare subito com'è il Wrapped. Quando vuoi, azzera tutto e inserisci i tuoi voti.</span>
    <span style="display:flex;gap:8px;flex-wrap:wrap">
      <button type="button" class="btn small ghost" data-action="hide-demo">Ho capito</button>
      <button type="button" class="btn small danger" data-action="reset-all">Azzera</button>
    </span>
  </div>`;
}

/* ------------------------------------------------------------------ pages */

function page() {
  switch (route) {
    case 'voti': return pageVoti();
    case 'materie': return pageMaterie();
    case 'assenze': return pageAssenze();
    case 'momenti': return pageMomenti();
    case 'impostazioni': return pageImpostazioni();
    default: return pageRiepilogo();
  }
}

function statCard(key, value, small, accent) {
  return `<div class="stat${accent ? ' accent' : ''}"><div class="k">${esc(key)}</div><div class="v">${value}${small ? `<small>${esc(small)}</small>` : ''}</div></div>`;
}

function pageRiepilogo() {
  const s = summary(state);
  if (!s.voti) {
    return `<div class="card"><div class="empty-state">
      <strong>Ancora nessun voto</strong>
      Inserisci le materie e i voti, poi torna qui per il riepilogo con i grafici.
      <div class="hero-actions" style="justify-content:center">
        <button type="button" class="btn primary" data-action="nav" data-route="materie">Aggiungi materie</button>
        <button type="button" class="btn" data-action="nav" data-route="voti">Aggiungi un voto</button>
      </div>
    </div></div>`;
  }

  const media = s.media;
  const barsItems = s.mediaPerMateria
    .filter((m) => m.media != null)
    .map((m) => ({ label: m.nome, value: m.media, color: m.colore }));

  return `
  <section class="hero">
    <div>
      <div class="eyebrow">Wrapped Scolastico · ${esc(state.profile.anno || SCHOOL_YEAR)}</div>
      <h2>Ciao ${esc((state.profile.nome || '').split(' ')[0] || 'studente')}, che anno è stato.</h2>
      <p>${esc(suggestion(media))} Media ${fmt(media)} su 10, ${s.voti} voti in ${s.materieConVoti} materie.</p>
      <div class="hero-actions">
        <button type="button" class="btn primary" data-action="open-wrapped">▶ Guarda il Wrapped</button>
        <button type="button" class="btn" data-action="download">⬇ Scarica immagine</button>
        <button type="button" class="btn ghost" data-action="share">Condividi</button>
      </div>
    </div>
    ${ring(media, 170)}
  </section>

  <div class="stats">
    ${statCard('Media generale', media == null ? '–' : fmt(media, 1))}
    ${statCard('Voti inseriti', s.voti)}
    ${statCard('Giorni di assenza', s.assenze.assenzeGiorni)}
    ${statCard('Presenza', s.assenze.presenza + '%')}
  </div>

  <div class="grid two">
    <div class="card">
      <div class="card-head"><h2>Media per materia</h2><span class="tag">su 10</span></div>
      ${barsChart(barsItems, { empty: 'Aggiungi i voti per vedere le medie.' })}
    </div>
    <div class="card">
      <div class="card-head"><h2>Come vanno i voti</h2><span class="tag">nel tempo</span></div>
      ${lineChart(s.trend)}
    </div>
    <div class="card">
      <div class="card-head"><h2>Presenze e assenze</h2><span class="tag">giorni</span></div>
      ${donutChart(
        [
          { label: 'Assenze', value: s.assenze.assenzeGiorni, color: '#fb7185' },
          { label: 'Ritardi', value: s.assenze.ritardi, color: '#fbbf24' },
          { label: 'Uscite', value: s.assenze.uscite, color: '#22d3ee' },
        ],
        String(s.assenze.presenza) + '%',
        'presenza'
      )}
    </div>
    <div class="card">
      <div class="card-head"><h2>Numeri da ricordare</h2><span class="tag">2026 / 2027</span></div>
      <div class="list">
        ${s.migliore ? `<div class="row"><div class="row-main"><strong>La materia in cui brilli</strong><small>${esc(s.migliore.nome)}</small></div><span class="vote good">${fmt(s.migliore.media, 1)}</span></div>` : ''}
        ${s.peggiore ? `<div class="row"><div class="row-main"><strong>La materia da recuperare</strong><small>${esc(s.peggiore.nome)}</small></div><span class="vote ${voteClass(s.peggiore.media)}">${fmt(s.peggiore.media, 1)}</span></div>` : ''}
        ${s.votoMassimo ? `<div class="row"><div class="row-main"><strong>Il voto più alto</strong><small>${esc(subjectName(s.votoMassimo.subjectId))} · ${esc(fmtDateShort(s.votoMassimo.date))}</small></div><span class="vote good">${fmt(s.votoMassimo.value, 2)}</span></div>` : ''}
        <div class="row"><div class="row-main"><strong>Assenze non giustificate</strong><small>su ${s.assenze.assenzeGiorni} giorni di assenza</small></div><span class="vote ${s.assenze.nonGiustificate ? 'mid' : 'good'}">${s.assenze.nonGiustificate}</span></div>
      </div>
    </div>
  </div>

  ${s.momenti.length ? `<div class="card" style="margin-top:18px">
    <div class="card-head"><h2>Momenti dell'anno</h2><button type="button" class="btn small ghost" data-action="nav" data-route="momenti">Modifica</button></div>
    <div class="moments-grid">${s.momenti.slice(0, 6).map(momentCard).join('')}</div>
  </div>` : ''}
  `;
}

function momentCard(m) {
  return `<div class="moment-card">
    <span class="emoji" aria-hidden="true">${esc(m.emoji || '✨')}</span>
    <div><strong>${esc(m.titolo)}</strong>${m.descrizione ? `<p>${esc(m.descrizione)}</p>` : ''}</div>
  </div>`;
}

function pageVoti() {
  const s = summary(state);
  const sorted = [...state.grades].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const options = state.subjects
    .map((x) => `<option value="${esc(x.id)}">${esc(x.nome)}</option>`)
    .join('');

  return `
  <div class="stats">
    ${statCard('Media generale', s.media == null ? '–' : fmt(s.media, 2))}
    ${statCard('Voti inseriti', s.voti)}
    ${statCard('Voto più alto', s.votoMassimo ? fmt(s.votoMassimo.value, 2) : '–')}
  </div>

  <div class="card">
    <div class="card-head"><h2>Nuovo voto</h2><span class="tag">da 1 a 10</span></div>
    ${state.subjects.length ? `
    <form data-form="grade" novalidate>
      <div class="form-grid">
        <label class="field"><span>Materia</span><select name="subjectId" required>${options}</select></label>
        <label class="field"><span>Voto</span><input name="value" type="number" inputmode="decimal" step="0.25" min="1" max="10" required placeholder="7,5" /></label>
        <label class="field"><span>Data</span><input name="date" type="date" required value="${todayISO()}" /></label>
        <label class="field"><span>Tipo</span><select name="tipo">${GRADE_TIPI.map((t) => `<option value="${t}">${t}</option>`).join('')}</select></label>
        <label class="field span2"><span>Nota (facoltativa)</span><input name="note" maxlength="80" placeholder="Es. verifica di matematica" /></label>
        <button class="btn primary" type="submit">Aggiungi voto</button>
      </div>
    </form>` : `<div class="empty-state"><strong>Prima aggiungi una materia</strong>I voti si collegano a una materia.
      <div class="hero-actions" style="justify-content:center"><button type="button" class="btn primary" data-action="nav" data-route="materie">Vai alle materie</button></div>
    </div>`}
  </div>

  <div class="card">
    <div class="card-head"><h2>Tutti i voti</h2><span class="tag">${sorted.length}</span></div>
    ${sorted.length ? `<ul class="list">${sorted.map((g) => `
      <li class="row">
        <span class="swatch" style="background:${esc(subjectColor(g.subjectId))}"></span>
        <div class="row-main">
          <strong>${esc(subjectName(g.subjectId))}</strong>
          <small>${esc(fmtDateShort(g.date))} · ${esc(g.tipo || 'voto')}${g.note ? ' · ' + esc(g.note) : ''}</small>
        </div>
        <span class="vote ${voteClass(g.value)}">${fmt(g.value, 2)}</span>
        <button type="button" class="icon-btn" data-action="del-grade" data-id="${esc(g.id)}" aria-label="Elimina voto">✕</button>
      </li>`).join('')}</ul>`
      : `<div class="empty-state"><strong>Ancora nessun voto</strong>Aggiungi il primo voto con il modulo qui sopra.</div>`}
  </div>`;
}

function pageMaterie() {
  const list = summary(state).mediaPerMateria;
  return `
  <div class="card">
    <div class="card-head"><h2>Nuova materia</h2><span class="tag">${state.subjects.length} materie</span></div>
    <form data-form="subject" novalidate>
      <div class="form-grid">
        <label class="field"><span>Nome</span><input name="nome" maxlength="40" required placeholder="Es. Matematica" /></label>
        <label class="field"><span>Colore</span><select name="colore">${PALETTE.map((c, i) => `<option value="${c}">Colore ${i + 1}</option>`).join('')}</select></label>
        <button class="btn primary" type="submit">Aggiungi materia</button>
      </div>
    </form>
    <p class="hint">Le materie non hanno voti? Va bene, restano a zero finché non ne aggiungi uno.</p>
  </div>

  <div class="card">
    <div class="card-head"><h2>Le tue materie</h2><span class="tag">media</span></div>
    ${list.length ? `<ul class="list">${list.map((m) => `
      <li class="row">
        <span class="swatch" style="background:${esc(m.colore)}"></span>
        <div class="row-main"><strong>${esc(m.nome)}</strong><small>${m.voti} ${m.voti === 1 ? 'voto' : 'voti'}</small></div>
        <span class="vote ${m.media == null ? '' : voteClass(m.media)}">${m.media == null ? '–' : fmt(m.media, 2)}</span>
        <button type="button" class="icon-btn" data-action="del-subject" data-id="${esc(m.id)}" aria-label="Elimina materia">✕</button>
      </li>`).join('')}</ul>`
      : `<div class="empty-state"><strong>Nessuna materia</strong>Aggiungi le materie della tua classe.</div>`}
  </div>`;
}

function pageAssenze() {
  const a = summary(state).assenze;
  const sorted = [...state.absences].sort((x, y) => String(y.date).localeCompare(String(x.date)));
  const labelOf = (t) => (ABS_TIPI.find(([k]) => k === t) || ['', t])[1];

  return `
  <div class="stats">
    ${statCard('Giorni di assenza', a.assenzeGiorni)}
    ${statCard('Non giustificate', a.nonGiustificate)}
    ${statCard('Ritardi', a.ritardi)}
    ${statCard('Uscite', a.uscite)}
  </div>

  <div class="card">
    <div class="card-head"><h2>Nuova voce</h2><span class="tag">assenza, ritardo, uscita</span></div>
    <form data-form="absence" novalidate>
      <div class="form-grid">
        <label class="field"><span>Data</span><input name="date" type="date" required value="${todayISO()}" /></label>
        <label class="field"><span>Tipo</span><select name="tipo">${ABS_TIPI.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
        <label class="field"><span>Giorni</span><input name="giorni" type="number" min="1" max="30" step="1" value="1" /></label>
        <label class="field"><span>Giustificata</span><select name="giustificata"><option value="no">No</option><option value="si">Sì</option></select></label>
        <label class="field span2"><span>Nota (facoltativa)</span><input name="note" maxlength="80" placeholder="Es. visita medica" /></label>
        <button class="btn primary" type="submit">Aggiungi voce</button>
      </div>
    </form>
  </div>

  <div class="grid two">
    <div class="card">
      <div class="card-head"><h2>Ripartizione</h2><span class="tag">giorni</span></div>
      ${donutChart([
        { label: 'Assenze', value: a.assenzeGiorni, color: '#fb7185' },
        { label: 'Ritardi', value: a.ritardi, color: '#fbbf24' },
        { label: 'Uscite', value: a.uscite, color: '#22d3ee' },
      ], String(a.assenzeGiorni), 'giorni')}
    </div>
    <div class="card">
      <div class="card-head"><h2>Mese per mese</h2><span class="tag">giorni</span></div>
      ${barsChart(a.byMonth.map((m) => ({ label: m.label, value: m.count, color: '#8b5cf6' })), { max: 10, decimals: 0 })}
    </div>
  </div>

  <div class="card">
    <div class="card-head"><h2>Le voci</h2><span class="tag">${sorted.length}</span></div>
    ${sorted.length ? `<ul class="list">${sorted.map((x) => `
      <li class="row">
        <div class="row-main"><strong>${esc(labelOf(x.tipo))} · ${esc(fmtDateShort(x.date))}</strong>
          <small>${Number(x.giorni) > 1 ? esc(x.giorni) + ' giorni · ' : ''}${x.giustificata ? 'giustificata' : 'non giustificata'}${x.note ? ' · ' + esc(x.note) : ''}</small>
        </div>
        <button type="button" class="icon-btn" data-action="del-absence" data-id="${esc(x.id)}" aria-label="Elimina voce">✕</button>
      </li>`).join('')}</ul>`
      : `<div class="empty-state"><strong>Nessuna voce</strong>Anno perfetto, oppure non hai ancora inserito niente.</div>`}
  </div>`;
}

function pageMomenti() {
  return `
  <div class="card">
    <div class="card-head"><h2>Nuovo momento</h2><span class="tag">le cose belle</span></div>
    <form data-form="moment" novalidate>
      <div class="form-grid">
        <label class="field"><span>Emoji</span><input name="emoji" maxlength="4" placeholder="🏆" value="✨" /></label>
        <label class="field"><span>Titolo</span><input name="titolo" maxlength="70" required placeholder="Es. Gita a Verona" /></label>
        <label class="field span2"><span>Descrizione (facoltativa)</span><textarea name="descrizione" maxlength="160" placeholder="Cosa è successo?"></textarea></label>
        <button class="btn primary" type="submit">Aggiungi momento</button>
      </div>
    </form>
  </div>

  <div class="card">
    <div class="card-head"><h2>I tuoi momenti</h2><span class="tag">${state.moments.length}</span></div>
    ${state.moments.length ? `<div class="moments-grid">${state.moments.map((m) => `
      <div class="moment-card">
        <span class="emoji" aria-hidden="true">${esc(m.emoji || '✨')}</span>
        <div style="min-width:0;flex:1"><strong>${esc(m.titolo)}</strong>${m.descrizione ? `<p>${esc(m.descrizione)}</p>` : ''}</div>
        <button type="button" class="icon-btn" data-action="del-moment" data-id="${esc(m.id)}" aria-label="Elimina momento">✕</button>
      </div>`).join('')}</div>`
      : `<div class="empty-state"><strong>Nessun momento</strong>La gita, il 10, la festa di classe: scrivili qui.</div>`}
  </div>`;
}

function pageImpostazioni() {
  const p = state.profile;
  return `
  <div class="card">
    <div class="card-head"><h2>Profilo</h2><span class="tag">compare nel riepilogo</span></div>
    <form data-form="profile" novalidate>
      <div class="form-grid">
        <label class="field"><span>Nome</span><input name="nome" maxlength="50" value="${esc(p.nome)}" /></label>
        <label class="field"><span>Classe</span><input name="classe" maxlength="10" value="${esc(p.classe)}" /></label>
        <label class="field span2"><span>Scuola</span><input name="scuola" maxlength="80" value="${esc(p.scuola)}" /></label>
        <label class="field"><span>Anno scolastico</span><input name="anno" maxlength="20" value="${esc(p.anno)}" /></label>
        <button class="btn primary" type="submit">Salva profilo</button>
      </div>
    </form>
  </div>

  <div class="card">
    <div class="card-head"><h2>Immagine del riepilogo</h2><span class="tag">PNG 1080×1920</span></div>
    <p class="hint" style="margin-top:0">Un'immagine in formato storia, pronta per Instagram o WhatsApp.</p>
    <div class="hero-actions">
      <button type="button" class="btn primary" data-action="download">⬇ Scarica immagine</button>
      <button type="button" class="btn cyan" data-action="share">Condividi</button>
    </div>
  </div>

  <div class="card">
    <div class="card-head"><h2>Dati e privacy</h2><span class="tag">solo sul dispositivo</span></div>
    <p class="hint" style="margin-top:0">
      Questa app non ha account e non ha un server. Voti, assenze e momenti sono salvati nel
      <strong>localStorage</strong> di questo browser. Se cancelli i dati del sito, o cambi telefono,
      i dati non ci sono più. Il riepilogo non viene inviato da nessuna parte: l'immagine nasce sul tuo dispositivo.
    </p>
    <div class="hero-actions">
      <button type="button" class="btn danger" data-action="reset-all">Azzera tutti i dati</button>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ wrapped */

let wrapped = null;

function slides() {
  const s = summary(state);
  const out = [];

  out.push({
    bg: 'radial-gradient(900px 700px at 20% 10%, rgba(139,92,246,.55), transparent 60%), #08080d',
    html: `<div class="eyebrow">${esc(state.profile.anno || SCHOOL_YEAR)}</div>
      <h2>Il tuo anno<br><em>in numeri</em></h2>
      <p class="sub">${esc(state.profile.nome || 'Studente')} · ${esc(state.profile.classe || '')}</p>`,
  });

  if (s.media != null) {
    out.push({
      bg: 'radial-gradient(900px 700px at 80% 20%, rgba(34,211,238,.45), transparent 60%), #08080d',
      html: `<div class="eyebrow">La tua media</div>
        <h2>Quest'anno hai chiuso con</h2>
        <div class="story-big">${fmt(s.media, 1)}<span>/10</span></div>
        <p class="sub">${esc(suggestion(s.media))}</p>`,
    });
  }

  if (s.voti) {
    out.push({
      bg: 'radial-gradient(900px 700px at 30% 80%, rgba(244,114,182,.4), transparent 60%), #08080d',
      html: `<div class="eyebrow">I numeri</div>
        <h2>${s.voti} voti in ${s.materieConVoti} materie</h2>
        <p class="sub">${s.assenze.assenzeGiorni} giorni di assenza, ${s.assenze.ritardi} ritardi, ${s.assenze.uscite} uscite.
        ${s.assenze.nonGiustificate ? s.assenze.nonGiustificate + ' giorni non giustificati.' : 'Tutto giustificato.'}</p>`,
    });
  }

  if (s.migliore) {
    out.push({
      bg: 'radial-gradient(900px 700px at 70% 30%, rgba(52,211,153,.4), transparent 60%), #08080d',
      html: `<div class="eyebrow">La materia in cui brilli</div>
        <h2>${esc(s.migliore.nome)}</h2>
        <div class="story-big">${fmt(s.migliore.media, 1)}<span>/10</span></div>
        <p class="sub">La tua media più alta.</p>`,
    });
  }

  if (s.mediaPerMateria.some((m) => m.media != null)) {
    const items = s.mediaPerMateria.filter((m) => m.media != null).map((m) => ({ label: m.nome, value: m.media, color: m.colore }));
    out.push({
      bg: 'linear-gradient(160deg, rgba(139,92,246,.35), rgba(34,211,238,.18)), #08080d',
      html: `<div class="eyebrow">Materia per materia</div>
        <h2>Le tue medie</h2>
        <div class="story-panel story-bars">${barsChart(items)}</div>
        <p class="sub">Dalla più alta alla più bassa.</p>`,
    });
  }

  if (s.trend.length >= 2) {
    out.push({
      bg: 'radial-gradient(900px 700px at 20% 20%, rgba(34,211,238,.35), transparent 60%), #08080d',
      html: `<div class="eyebrow">L'andamento</div>
        <h2>Come sono andati i voti</h2>
        <div class="story-panel">${lineChart(s.trend)}</div>
        <p class="sub">${esc(s.trend[0].date.slice(0, 4))} · ${s.trend.length} voti in ordine di data.</p>`,
    });
  }

  if (s.votoMassimo) {
    out.push({
      bg: 'radial-gradient(900px 700px at 60% 70%, rgba(251,191,36,.35), transparent 60%), #08080d',
      html: `<div class="eyebrow">Il voto più alto</div>
        <h2>${esc(subjectName(s.votoMassimo.subjectId))}</h2>
        <div class="story-big">${fmt(s.votoMassimo.value, 2)}</div>
        <p class="sub">${esc(fmtDateShort(s.votoMassimo.date))}${s.votoMassimo.note ? ' · ' + esc(s.votoMassimo.note) : ''}</p>`,
    });
  }

  out.push({
    bg: 'radial-gradient(900px 700px at 30% 30%, rgba(251,113,133,.35), transparent 60%), #08080d',
    html: `<div class="eyebrow">Presenza</div>
      <h2>Sei stato a scuola il</h2>
      <div class="story-big">${s.assenze.presenza}<span>%</span></div>
      <p class="sub">${s.assenze.assenzeGiorni} giorni di assenza in tutto l'anno.</p>`,
  });

  if (s.momenti.length) {
    out.push({
      bg: 'radial-gradient(900px 700px at 70% 20%, rgba(192,132,252,.4), transparent 60%), #08080d',
      html: `<div class="eyebrow">Momenti</div>
        <h2>Da ricordare</h2>
        <ul class="story-moments">${s.momenti.slice(0, 4).map((m) => `
          <li><span class="emoji" aria-hidden="true">${esc(m.emoji || '✨')}</span>
          <span>${esc(m.titolo)}${m.descrizione ? `<small>${esc(m.descrizione)}</small>` : ''}</span></li>`).join('')}
        </ul>`,
    });
  }

  out.push({
    bg: 'linear-gradient(135deg, rgba(244,114,182,.4), rgba(139,92,246,.45) 50%, rgba(34,211,238,.35)), #08080d',
    html: `<div class="eyebrow">Fine</div>
      <h2>Che anno, ${esc((state.profile.nome || '').split(' ')[0] || 'studente')}.</h2>
      <p class="sub">Portati dietro l'immagine del riepilogo. I tuoi dati restano solo su questo dispositivo.</p>
      <div class="hero-actions" style="justify-content:center;margin-top:22px">
        <button type="button" class="btn primary" data-action="download">⬇ Scarica immagine</button>
        <button type="button" class="btn ghost" data-action="share">Condividi</button>
      </div>`,
  });

  return out;
}

function openWrapped() {
  if (!state.subjects.length && !state.grades.length) {
    toast('Aggiungi almeno un voto per vedere il Wrapped.');
    return;
  }
  const list = slides();
  const el = document.createElement('div');
  el.className = 'wrapped';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Wrapped Scolastico');
  el.innerHTML = `
    <div class="story-bg"></div>
    <div class="story-progress" aria-hidden="true">${list.map(() => '<span></span>').join('')}</div>
    <button type="button" class="story-tap-zone left" data-action="prev" aria-label="Indietro"></button>
    <button type="button" class="story-tap-zone right" data-action="next" aria-label="Avanti"></button>
    <div class="story-stage"><div class="story-slide"></div></div>
    <div class="story-controls">
      <div class="story-nav">
        <button type="button" class="btn small ghost" data-action="prev" aria-label="Indietro">←</button>
        <button type="button" class="btn small ghost" data-action="next" aria-label="Avanti">→</button>
        <span class="story-dot-nav"></span>
      </div>
      <button type="button" class="btn small ghost" data-action="close-wrapped">Chiudi ✕</button>
    </div>`;
  document.body.appendChild(el);
  wrapped = { el, list, index: 0 };

  el.addEventListener('click', onWrappedClick);
  el.addEventListener('touchstart', onTouchStart, { passive: true });
  el.addEventListener('touchend', onTouchEnd, { passive: true });
  document.addEventListener('keydown', onKey);
  drawSlide();
  document.body.style.overflow = 'hidden';
  el.tabIndex = -1;
  el.focus();
}

function drawSlide() {
  if (!wrapped) return;
  const { el, list, index } = wrapped;
  const slide = list[index];
  el.querySelector('.story-bg').style.background = slide.bg;
  const holder = el.querySelector('.story-slide');
  holder.innerHTML = slide.html;
  holder.style.animation = 'none';
  void holder.offsetWidth;
  holder.style.animation = '';
  holder.scrollTop = 0;
  el.querySelectorAll('.story-progress span').forEach((s, i) => {
    s.className = i < index ? 'done' : i === index ? 'active' : '';
  });
  el.querySelector('.story-dot-nav').textContent = `${index + 1} / ${list.length}`;
}

function step(delta) {
  if (!wrapped) return;
  const next = wrapped.index + delta;
  if (next < 0) {
    wrapped.index = 0;
  } else if (next >= wrapped.list.length) {
    closeWrapped();
    return;
  } else {
    wrapped.index = next;
  }
  drawSlide();
}

function closeWrapped() {
  if (!wrapped) return;
  wrapped.el.remove();
  wrapped = null;
  document.removeEventListener('keydown', onKey);
  document.body.style.overflow = '';
}

function onWrappedClick(e) {
  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  if (action === 'prev') step(-1);
  else if (action === 'next') step(1);
  else if (action === 'close-wrapped') closeWrapped();
  else if (action === 'download') doDownload(btn);
  else if (action === 'share') doShare(btn);
}

function onKey(e) {
  if (e.key === 'Escape') closeWrapped();
  else if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft') step(-1);
}

let touchX = null;
function onTouchStart(e) {
  touchX = e.changedTouches[0].clientX;
}
function onTouchEnd(e) {
  if (touchX == null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  touchX = null;
  if (Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
}

/* ------------------------------------------------------------------ azioni */

async function doDownload(btn) {
  try {
    if (btn) btn.disabled = true;
    const size = await downloadPoster(state);
    toast(`Immagine salvata (${Math.round(size / 1024)} KB).`);
  } catch (err) {
    console.error(err);
    toast('Non riesco a creare l\'immagine.');
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function doShare(btn) {
  try {
    if (btn) btn.disabled = true;
    const result = await sharePoster(state);
    toast(result === 'shared' ? 'Condivisione aperta.' : 'Immagine scaricata: condividila dalle foto.');
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    console.error(err);
    toast('Condivisione non disponibile in questo browser.');
  } finally {
    if (btn) btn.disabled = false;
  }
}

function persist() {
  saveState(state);
}

function onAction(btn) {
  const action = btn.dataset.action;
  const id = btn.dataset.id;

  if (action === 'nav') {
    go(btn.dataset.route);
    return;
  }
  if (action === 'open-wrapped') { openWrapped(); return; }
  if (action === 'download') { doDownload(btn); return; }
  if (action === 'share') { doShare(btn); return; }
  if (action === 'hide-demo') {
    clearDemoFlag();
    render();
    toast('Bene, il banner sparisce.');
    return;
  }
  if (action === 'reset-all') {
    if (!confirm('Cancellare tutti i dati di questo browser? L\'operazione non si può annullare.')) return;
    state = resetState();
    render();
    toast('Dati azzerati. Inserisci i tuoi voti.');
    return;
  }
  if (action === 'del-grade') {
    state.grades = state.grades.filter((g) => g.id !== id);
    persist(); render(); toast('Voto eliminato.');
    return;
  }
  if (action === 'del-subject') {
    const subj = state.subjects.find((s) => s.id === id);
    if (!subj) return;
    if (!confirm(`Eliminare "${subj.nome}" e i suoi voti?`)) return;
    state.subjects = state.subjects.filter((s) => s.id !== id);
    state.grades = state.grades.filter((g) => g.subjectId !== id);
    persist(); render(); toast('Materia eliminata.');
    return;
  }
  if (action === 'del-absence') {
    state.absences = state.absences.filter((a) => a.id !== id);
    persist(); render(); toast('Voce eliminata.');
    return;
  }
  if (action === 'del-moment') {
    state.moments = state.moments.filter((m) => m.id !== id);
    persist(); render(); toast('Momento eliminato.');
  }
}

function onForm(form) {
  const kind = form.dataset.form;
  const data = new FormData(form);
  const val = (k) => String(data.get(k) || '').trim();

  if (kind === 'grade') {
    const value = Number(String(data.get('value') || '').replace(',', '.'));
    if (!Number.isFinite(value) || value < 1 || value > 10) {
      toast('Il voto deve essere un numero da 1 a 10.');
      return false;
    }
    const subjectId = val('subjectId');
    if (!state.subjects.some((s) => s.id === subjectId)) {
      toast('Scegli una materia.');
      return false;
    }
    state.grades.push({
      id: Math.random().toString(36).slice(2, 12),
      subjectId,
      value: Math.round(value * 100) / 100,
      date: val('date') || todayISO(),
      tipo: GRADE_TIPI.includes(val('tipo')) ? val('tipo') : 'orale',
      note: val('note').slice(0, 80),
    });
    persist(); render(); toast('Voto aggiunto.');
    return true;
  }

  if (kind === 'subject') {
    const nome = val('nome');
    if (!nome) { toast('Scrivi il nome della materia.'); return false; }
    if (state.subjects.some((s) => s.nome.toLowerCase() === nome.toLowerCase())) {
      toast('Questa materia c\'è già.');
      return false;
    }
    state.subjects.push(newSubject(nome, val('colore') || PALETTE[0]));
    persist(); render(); toast('Materia aggiunta.');
    return true;
  }

  if (kind === 'absence') {
    const tipo = ['assenza', 'ritardo', 'uscita'].includes(val('tipo')) ? val('tipo') : 'assenza';
    const giorni = Math.min(30, Math.max(1, Number(val('giorni')) || 1));
    state.absences.push({
      id: Math.random().toString(36).slice(2, 12),
      date: val('date') || todayISO(),
      tipo,
      giorni: tipo === 'assenza' ? giorni : 1,
      giustificata: val('giustificata') === 'si',
      note: val('note').slice(0, 80),
    });
    persist(); render(); toast('Voce aggiunta.');
    return true;
  }

  if (kind === 'moment') {
    const titolo = val('titolo');
    if (!titolo) { toast('Dai un titolo al momento.'); return false; }
    state.moments.push({
      id: Math.random().toString(36).slice(2, 12),
      emoji: (val('emoji') || '✨').slice(0, 4),
      titolo: titolo.slice(0, 70),
      descrizione: val('descrizione').slice(0, 160),
    });
    persist(); render(); toast('Momento aggiunto.');
    return true;
  }

  if (kind === 'profile') {
    state.profile = {
      nome: val('nome').slice(0, 50) || 'Studente',
      classe: val('classe').slice(0, 10),
      scuola: val('scuola').slice(0, 80),
      anno: val('anno').slice(0, 20) || SCHOOL_YEAR,
    };
    persist(); render(); toast('Profilo salvato.');
    return true;
  }

  return false;
}

/* ------------------------------------------------------------------ avvio */

app.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-action]');
  if (btn && app.contains(btn)) onAction(btn);
});

app.addEventListener('submit', (e) => {
  const form = e.target.closest('form[data-form]');
  if (!form) return;
  e.preventDefault();
  onForm(form);
});

window.addEventListener('hashchange', () => {
  route = currentRoute();
  render();
  window.scrollTo(0, 0);
});

function render() {
  app.innerHTML = shell();
}

render();

// Gancio per i test automatici.
window.__wrapped = {
  getState: () => state,
  summary: () => summary(state),
  posterDataUrl: () => posterDataUrl(state),
  openWrapped,
  go,
  emptyState,
};
