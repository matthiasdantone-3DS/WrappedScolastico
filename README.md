# Wrapped Scolastico

Il riepilogo grafico del tuo anno di scuola, in stile Wrapped: voti per materia,
media, assenze e momenti dell'anno, con grafici veri e l'esportazione del
riepilogo come immagine.

Sito statico: HTML, CSS e JavaScript, senza build e senza dipendenze.

## Funzioni

- **Voti**: inserisci materia, voto (1–10), data, tipo e una nota.
- **Materie**: aggiungi le materie della tua classe, ognuna con un colore.
- **Assenze**: assenze, ritardi e uscite, con giorni e giustifica.
- **Momenti**: le cose belle dell'anno, con emoji e descrizione.
- **Riepilogo**: media generale, media per materia (barre), andamento dei voti
  (linea con media mobile), presenze (ciambella), numeri principali.
- **Wrapped**: schermata a tutto schermo a slide, con tasti, swipe e tap.
- **Immagine**: poster PNG 1080×1920 disegnato su canvas, da scaricare o
  condividere con il menu del telefono.

## Privacy

Non ci sono account e non c'è un server. Voti, assenze e momenti restano nel
`localStorage` del browser. Cancellando i dati del sito i dati si perdono.
L'immagine del riepilogo viene creata sul dispositivo e non viene inviata da nessuna parte.

## Come provarla in locale

Serve solo un server statico (i moduli ES non si caricano da `file://`):

```bash
python3 -m http.server 3000
# poi apri http://localhost:3000
```

## Test

```bash
npm test        # node --test tests/
```

I test coprono i calcoli in `src/calc.js`: medie, migliore/peggiore, voto massimo,
distribuzione, tendenza, assenze per mese, stato vuoto.

## Struttura

```
index.html          pagina unica
assets/styles.css   stili (tema scuro, responsive)
src/app.js          interfaccia, navigazione, form, Wrapped
src/calc.js         calcoli puri (testati)
src/store.js        stato e localStorage (con dati di esempio)
src/charts.js       grafici in SVG/HTML
src/share.js        poster PNG su canvas
tests/calc.test.mjs test con node --test
```

## Dati di esempio

Al primo avvio l'app carica un anno di esempio (classe 3DS, Istituto Tecnico
Buonarroti di Trento). Il banner permette di azzerare tutto e inserire i propri dati.

## Pubblicazione

Il sito è pubblicato con GitHub Pages dal branch `main`, cartella principale.
