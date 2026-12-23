// Grafici veri, disegnati in SVG o con barre HTML. Nessuna libreria esterna.
import { esc } from './util.js';
import { fmt } from './calc.js';

// Barre orizzontali: voti o medie da 1 a 10.
export function barsChart(items, { max = 10, empty = 'Nessun dato ancora.', decimals = 2 } = {}) {
  if (!items.length) return `<p class="chart-empty">${esc(empty)}</p>`;
  return `<div class="bars">${items
    .map((it) => {
      const value = Number(it.value);
      const pct = Math.max(2, Math.min(100, (value / max) * 100));
      return `
      <div class="bar-row">
        <span class="bar-label" title="${esc(it.label)}">${esc(it.label)}</span>
        <span class="bar-track"><span class="bar-fill" style="width:${pct.toFixed(1)}%;background:${esc(it.color || 'var(--accent)')}"></span></span>
        <span class="bar-value">${Number.isFinite(value) ? fmt(value, decimals) : '–'}</span>
      </div>`;
    })
    .join('')}</div>`;
}

// Linea di tendenza con area e punti. Mostra i voti e la media mobile.
export function lineChart(points) {
  if (points.length < 2) {
    return `<p class="chart-empty">Servono almeno due voti per vedere l'andamento.</p>`;
  }
  const w = 640;
  const h = 240;
  const pad = { l: 28, r: 12, t: 16, b: 26 };
  const minV = 3;
  const maxV = 10;
  const innerW = w - pad.l - pad.r;
  const innerH = h - pad.t - pad.b;
  const x = (i) => pad.l + (innerW * i) / (points.length - 1);
  const y = (v) => pad.t + innerH - ((Math.min(maxV, Math.max(minV, v)) - minV) / (maxV - minV)) * innerH;

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.media).toFixed(1)}`).join(' ');
  const area = `${line} L${x(points.length - 1).toFixed(1)},${(pad.t + innerH).toFixed(1)} L${pad.l.toFixed(1)},${(pad.t + innerH).toFixed(1)} Z`;
  const dots = points
    .map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="3.6" fill="#0b0b12" stroke="#22d3ee" stroke-width="2" />`)
    .join('');
  const grid = [6, 7, 8, 9, 10]
    .map(
      (v) =>
        `<line x1="${pad.l}" y1="${y(v).toFixed(1)}" x2="${w - pad.r}" y2="${y(v).toFixed(1)}" stroke="rgba(255,255,255,.09)" stroke-width="1" />
         <text x="0" y="${(y(v) + 4).toFixed(1)}" fill="#8f8fa8" font-size="12">${v}</text>`
    )
    .join('');

  return `<div class="linechart">
    <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Andamento dei voti nel tempo">
      <defs>
        <linearGradient id="lineArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#22d3ee" stop-opacity=".38" />
          <stop offset="100%" stop-color="#22d3ee" stop-opacity="0" />
        </linearGradient>
      </defs>
      ${grid}
      <path d="${area}" fill="url(#lineArea)" />
      <path d="${line}" fill="none" stroke="#22d3ee" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
      ${dots}
    </svg>
    <p class="chart-legend"><span class="dot dot-cyan"></span> media mobile degli ultimi 5 voti <span class="dot dot-violet"></span> ogni punto è un voto</p>
  </div>`;
}

// Ciambella per le assenze: assenze, ritardi, uscite.
export function donutChart(segments, centerLabel, centerSub) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const r = 66;
  const c = 2 * Math.PI * r;
  if (!total) {
    return `<div class="donut"><svg viewBox="0 0 180 180" role="img" aria-label="Nessuna assenza registrata">
      <circle cx="90" cy="90" r="${r}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="20" />
      <text x="90" y="92" text-anchor="middle" fill="#f5f5fa" font-size="30" font-weight="700">0</text>
      <text x="90" y="116" text-anchor="middle" fill="#8f8fa8" font-size="13">giorni</text>
    </svg><div class="donut-legend"><p class="chart-empty">Nessuna assenza registrata.</p></div></div>`;
  }
  let offset = 0;
  const arcs = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const len = (s.value / total) * c;
      const dash = `<circle cx="90" cy="90" r="${r}" fill="none" stroke="${s.color}" stroke-width="20"
        stroke-dasharray="${len.toFixed(2)} ${(c - len).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"
        transform="rotate(-90 90 90)" stroke-linecap="butt" />`;
      offset += len;
      return dash;
    })
    .join('');

  return `<div class="donut">
    <svg viewBox="0 0 180 180" role="img" aria-label="Ripartizione delle assenze">
      <circle cx="90" cy="90" r="${r}" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="20" />
      ${arcs}
      <text x="90" y="88" text-anchor="middle" fill="#f5f5fa" font-size="34" font-weight="800">${esc(centerLabel)}</text>
      <text x="90" y="112" text-anchor="middle" fill="#8f8fa8" font-size="13">${esc(centerSub || '')}</text>
    </svg>
    <ul class="donut-legend">
      ${segments
        .map(
          (s) => `<li><span class="dot" style="background:${s.color}"></span>${esc(s.label)}<strong>${s.value}</strong></li>`
        )
        .join('')}
    </ul>
  </div>`;
}

// Anello con la percentuale della media (media su 10).
export function ring(media, size = 220) {
  const value = media == null ? 0 : Math.min(10, Math.max(0, media));
  const r = 90;
  const c = 2 * Math.PI * r;
  const filled = (value / 10) * c;
  return `<svg class="ring" viewBox="0 0 220 220" style="width:${size}px;height:${size}px" role="img" aria-label="Media ${fmt(value)} su 10">
    <defs>
      <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#8b5cf6" />
        <stop offset="100%" stop-color="#22d3ee" />
      </linearGradient>
    </defs>
    <circle cx="110" cy="110" r="${r}" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="16" />
    <circle cx="110" cy="110" r="${r}" fill="none" stroke="url(#ringGrad)" stroke-width="16" stroke-linecap="round"
      stroke-dasharray="${filled.toFixed(2)} ${c.toFixed(2)}" transform="rotate(-90 110 110)" />
    <text x="110" y="118" text-anchor="middle" fill="#f5f5fa" font-size="52" font-weight="800">${media == null ? '–' : fmt(media, 1)}</text>
    <text x="110" y="146" text-anchor="middle" fill="#8f8fa8" font-size="14">media su 10</text>
  </svg>`;
}
