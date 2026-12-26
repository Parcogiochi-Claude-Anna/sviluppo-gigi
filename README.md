# sviluppo-gigi: ambiente personale di Gigi

## Questo ambiente
- **A cosa serve:** prove e primi progetti personali di Gigi.
- **Chi scrive:** Gigi e chi è abilitato da un admin.
- **Sito:** https://parcogiochi-claude-anna.github.io/sviluppo-gigi/

## Come si lavora qui
- Qui si prova liberamente.
- Quando un progetto è pronto, va proposto allo sviluppo ufficiale o alla Produzione.

## Scheda dell'ambiente
In `index.html` (nella pagina principale di questo repository), subito sotto la riga `viewport`:

```html
<meta name="spazio" content="Sviluppo Gigi">
<meta name="descrizione" content="Ambiente personale di Gigi: prove e primi progetti">
<meta name="versione" content="v1.0">
```

## Aggiungere o modificare un progetto
1. Crea la cartella `autore-nomeprogetto/` con `index.html` e `info.json`.
2. In `info.json` compila `titolo`, `autore`, `data` e `modifica` (esempio completo nelle convenzioni).
3. Commit: `nomeprogetto: cosa è cambiato`.
4. Controlla la pagina: `sviluppo-gigi/autore-nomeprogetto/`.

L'elenco si aggiorna da solo: per un progetto nuovo non toccare l'`index.html` principale.

## Regole comuni
Meta, `info.json`, codice e stati: [CONVENZIONI.md](https://github.com/Parcogiochi-Claude-Anna/Main-Home/blob/main/CONVENZIONI.md). Se usi un'AI, passale questo README e quel file.
