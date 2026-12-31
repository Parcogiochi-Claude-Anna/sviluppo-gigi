// Raccoglie i link ai PDF dei volantini. Viene eseguito da GitHub Actions, non dal browser.
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const MONTHS = [
  'GENNAIO',
  'FEBBRAIO',
  'MARZO',
  'APRILE',
  'MAGGIO',
  'GIUGNO',
  'LUGLIO',
  'AGOSTO',
  'SETTEMBRE',
  'OTTOBRE',
  'NOVEMBRE',
  'DICEMBRE',
];

const SOURCES = [
  {
    chain: 'Decò',
    page: 'https://supermercatideco.gruppoarena.it/volantini/',
    flyers: [
      { pattern: /\/\d+-DECO-SUPERMERCATI-[^/]+\.pdf$/i, format: 'standard' },
      { pattern: /\/\d+-SUPERSTORE-[^/]+\.pdf$/i, format: 'large' },
    ],
  },
  {
    chain: 'Despar',
    page: 'https://desparsicilia.it/sfogliabile-despar/',
    flyers: [{ pattern: /^https:\/\/media\.etihub\.it\/ergon\/[^/]+\.pdf$/i, format: 'standard' }],
  },
];

// 31/12/2026, Gigi: ricava le date dal nome del file (es. 28-DICEMBRE-4-GENNAIO).
// L'anno non è indicato: si sceglie quello che porta la scadenza più vicina a oggi.
export function parseValidity(url, today = new Date()) {
  const match = url.toUpperCase().match(/-(\d{1,2})(?:-([A-Z]+))?-(\d{1,2})-([A-Z]+)/);
  if (!match) return {};
  const [, startDay, startName, endDay, endName] = match;
  const endMonth = MONTHS.indexOf(endName);
  const startMonth = startName ? MONTHS.indexOf(startName) : endMonth;
  if (endMonth < 0 || startMonth < 0) return {};

  const year = today.getUTCFullYear();
  const distance = (y) => Math.abs(Date.UTC(y, endMonth, endDay) - today.getTime());
  const endYear = [year - 1, year, year + 1].sort((a, b) => distance(a) - distance(b))[0];
  const startYear = startMonth > endMonth ? endYear - 1 : endYear;
  const iso = (y, m, d) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);

  return { from: iso(startYear, startMonth, startDay), to: iso(endYear, endMonth, endDay) };
}

export function extractFlyers(html, source, today) {
  const links = [...html.matchAll(/href=["']([^"']+?\.pdf)["']/gi)].map(
    ([, href]) => new URL(href, source.page).href
  );
  return source.flyers.flatMap(({ pattern, format }) => {
    const url = links.find((link) => pattern.test(link));
    return url
      ? [{ chain: source.chain, region: 'Sicilia', format, url, ...parseValidity(url, today) }]
      : [];
  });
}

async function main() {
  const results = [];
  for (const source of SOURCES) {
    try {
      const response = await fetch(source.page, {
        headers: { 'User-Agent': 'spesa-smart (github.com/Parcogiochi-Claude-Anna/sviluppo-gigi)' },
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const flyers = extractFlyers(await response.text(), source);
      // I messaggi ::warning:: compaiono nel riepilogo del workflow
      if (!flyers.length) console.log(`::warning::${source.chain}: nessun PDF trovato`);
      else console.log(`${source.chain}: ${flyers.length} PDF`);
      results.push(...flyers);
    } catch (error) {
      console.log(`::warning::${source.chain}: ${error.message}`);
    }
  }
  const output = new URL('../data/flyers-live.json', import.meta.url);
  await writeFile(output, `${JSON.stringify(results, null, 2)}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) await main();
