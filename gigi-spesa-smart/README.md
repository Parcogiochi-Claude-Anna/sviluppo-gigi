# Spesa Smart

Trova i supermercati vicini a una via o a un CAP italiano e apre la pagina volantini della loro catena.

## Avvio in locale

1. Copia `js/config.example.js` in `js/config.js` e inserisci una chiave Geoapify limitata a `localhost`.
2. Avvia un server locale (es. estensione Live Server, o `python -m http.server 8000`).
   I moduli ES non funzionano aprendo il file con un doppio clic.

## Pubblicazione

Il workflow `.github/workflows/pages.yml` genera `config.js` dal secret `GEOAPIFY_KEY`.
La chiave è comunque visibile nel browser: in futuro passerà da un proxy backend.

## Volantini PDF

`scripts/update-flyers.mjs` gira in GitHub Actions a ogni pubblicazione e una volta al giorno,
e scrive `data/flyers-live.json`. In locale: `node scripts/update-flyers.mjs`.
Automatici: Decò e Despar (Sicilia), Aldi ed Eurospin. Per le altre catene resta il link al sito.
Lo script usa Playwright; in locale va prima installato con `npm install --no-save playwright@1`.

## Struttura

- `css/`: `tokens.css` (colori e spazi), `base.css`, `components.css`
- `js/components/`: form, autocompletamento, cartellino del supermercato
- `js/services/`: Geoapify, volantini, `sessionStorage`
- `data/flyers.json`: catena → pagina volantini
- `.editorconfig`, `.prettierrc`: formattazione
