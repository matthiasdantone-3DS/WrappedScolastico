// Immagine del riepilogo, disegnata su canvas 1080x1920 (formato storia).
// Nessuna libreria esterna, nessun dato lascia il telefono.
import { summary, fmt, SCHOOL_YEAR } from './calc.js';

const W = 1080;
const H = 1920;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fit(ctx, text, maxWidth) {
  let out = String(text);
  if (ctx.measureText(out).width <= maxWidth) return out;
  while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) out = out.slice(0, -1);
  return out + '…';
}

export function renderPoster(state) {
  const s = summary(state);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Sfondo
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1b0b33');
  bg.addColorStop(0.55, '#100f24');
  bg.addColorStop(1, '#07131a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Macchie di colore
  const blobs = [
    [120, 240, 420, 'rgba(139,92,246,0.45)'],
    [980, 620, 380, 'rgba(34,211,238,0.28)'],
    [240, 1600, 460, 'rgba(244,114,182,0.25)'],
  ];
  for (const [x, y, radius, color] of blobs) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  const font = (weight, size) => `${weight} ${size}px system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;

  // Intestazione
  ctx.fillStyle = '#22d3ee';
  ctx.font = font(700, 34);
  ctx.letterSpacing = '8px';
  ctx.fillText('WRAPPED SCOLASTICO', 80, 150);
  ctx.letterSpacing = '0px';

  ctx.fillStyle = '#ffffff';
  ctx.font = font(800, 104);
  ctx.fillText(schoolYearLine(state), 80, 270);

  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.font = font(500, 36);
  const who = `${state.profile.nome || 'Studente'} · ${state.profile.classe || ''}`;
  ctx.fillText(fit(ctx, who.trim(), W - 160), 80, 330);

  // Media grande
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = font(600, 38);
  ctx.fillText('LA TUA MEDIA', W / 2, 520);

  const grad = ctx.createLinearGradient(W / 2 - 260, 0, W / 2 + 260, 0);
  grad.addColorStop(0, '#c4b5fd');
  grad.addColorStop(1, '#22d3ee');
  ctx.fillStyle = grad;
  ctx.font = font(800, 250);
  ctx.fillText(s.media == null ? '–' : fmt(s.media, 1), W / 2, 760);

  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.font = font(500, 34);
  ctx.fillText(suggestionLine(s.media), W / 2, 830);

  // Tre caselle
  const boxes = [
    ['VOTI', String(s.voti)],
    ['MATERIE', String(s.materieConVoti)],
    ['ASSENZE', String(s.assenze.assenzeGiorni)],
  ];
  const bw = 280;
  const gap = 30;
  let bx = (W - (bw * 3 + gap * 2)) / 2;
  ctx.textAlign = 'center';
  for (const [label, value] of boxes) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, bx, 910, bw, 190, 32);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = font(800, 76);
    ctx.fillText(value, bx + bw / 2, 1010);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = font(600, 26);
    ctx.fillText(label, bx + bw / 2, 1055);
    bx += bw + gap;
  }

  // Migliore materia
  ctx.textAlign = 'left';
  if (s.migliore) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = font(600, 28);
    ctx.fillText('LA MATERIA IN CUI BRILLI', 80, 1200);
    ctx.fillStyle = '#ffffff';
    ctx.font = font(800, 58);
    ctx.fillText(fit(ctx, s.migliore.nome, 560), 80, 1270);
    ctx.fillStyle = s.migliore.colore || '#8b5cf6';
    ctx.font = font(800, 84);
    ctx.textAlign = 'right';
    ctx.fillText(fmt(s.migliore.media, 1), W - 80, 1272);
    ctx.textAlign = 'left';
  }

  // Mini grafico delle materie
  const top = s.mediaPerMateria.filter((m) => m.media != null).slice(0, 6);
  let y = 1380;
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = font(600, 26);
  ctx.fillText('LE TUE MEDIE', 80, y - 40);

  for (const m of top) {
    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = font(500, 28);
    ctx.fillText(fit(ctx, m.nome, 330), 80, y + 8);

    const trackX = 440;
    const trackW = 460;
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    roundRect(ctx, trackX, y - 14, trackW, 22, 11);
    ctx.fill();

    const pct = Math.max(0.03, Math.min(1, m.media / 10));
    ctx.fillStyle = m.colore || '#8b5cf6';
    roundRect(ctx, trackX, y - 14, trackW * pct, 22, 11);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = font(700, 28);
    ctx.textAlign = 'right';
    ctx.fillText(fmt(m.media, 1), W - 80, y + 8);
    ctx.textAlign = 'left';
    y += 56;
  }

  // Momenti
  y += 30;
  if (s.momenti.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = font(600, 26);
    ctx.fillText('MOMENTI DELL\'ANNO', 80, y);
    y += 52;
    ctx.font = font(500, 30);
    for (const m of s.momenti.slice(0, 3)) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      const line = `${m.emoji || '✨'}  ${m.titolo}`;
      ctx.fillText(fit(ctx, line, W - 160), 80, y);
      y += 46;
    }
  }

  // Piede
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.font = font(500, 26);
  ctx.textAlign = 'center';
  const footer = `${state.profile.scuola || ''} · dati salvati solo sul tuo dispositivo`;
  ctx.fillText(fit(ctx, footer, W - 120), W / 2, H - 70);

  return canvas;
}

function schoolYearLine(state) {
  return state.profile.anno || SCHOOL_YEAR;
}

function suggestionLine(media) {
  if (media == null) return 'Inserisci i voti per scoprire la tua media.';
  if (media >= 9) return 'Annata da record.';
  if (media >= 8) return 'Un anno da eccellenza.';
  if (media >= 7) return 'Sopra la media, con stile.';
  if (media >= 6) return 'Obiettivo raggiunto.';
  return 'Anno duro, ma non è finita.';
}

export function posterBlob(state) {
  const canvas = renderPoster(state);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export function posterDataUrl(state) {
  return renderPoster(state).toDataURL('image/png');
}

export async function downloadPoster(state) {
  const blob = await posterBlob(state);
  if (!blob) throw new Error('Immagine non generata');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'wrapped-scolastico.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return blob.size;
}

export async function sharePoster(state) {
  const blob = await posterBlob(state);
  if (!blob) throw new Error('Immagine non generata');
  const file = new File([blob], 'wrapped-scolastico.png', { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({
      files: [file],
      title: 'Il mio Wrapped Scolastico',
      text: 'Il mio anno di scuola in numeri.',
    });
    return 'shared';
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'wrapped-scolastico.png';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}
