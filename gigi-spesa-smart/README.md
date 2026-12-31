# Spesa Smart

Trova i supermercati vicini a una via o a un CAP italiano e apre la pagina volantini della loro catena.

## Avvio in locale

1. Copia `js/config.example.js` in `js/config.js` e inserisci una chiave Geoapify limitata a `localhost`.
2. Avvia un server locale (es. estensione Live Server, o `python -m http.server 8000`).
   I moduli ES non funzionano aprendo il file con un doppio clic.

## Pubblicazione

Il workflow `.github/workflows/pages.yml` genera `config.js` dal secret `GEOAPIFY_KEY`.
La chiave è comunque visibile nel browser: in futuro passerà da un proxy backend.

## Struttura

- `css/`: `tokens.css` (colori e spazi), `base.css`, `components.css`
- `js/components/`: form, autocompletamento, cartellino del supermercato
- `js/services/`: Geoapify, volantini, `sessionStorage`
- `data/flyers.json`: catena → pagina volantini
- `.editorconfig`, `.prettierrc`: formattazione
