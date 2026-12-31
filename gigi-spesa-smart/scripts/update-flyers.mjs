// Raccoglie i link ai volantini. Viene eseguito da GitHub Actions, non dal browser.
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const AGENT = 'spesa-smart (github.com/Parcogiochi-Claude-Anna/sviluppo-gigi)';
const robotsCache = new Map();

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

// 31/12/2026, Gigi: ALDI indica il lunedì di inizio nell'indirizzo. Si sceglie l'ultimo già iniziato;
// la scadenza a 6 giorni è una stima, usata solo per nascondere i volantini vecchi.
export function pickAldi(links, today = new Date()) {
  return links
    .flatMap((url) => {
      const match = url.match(/volantino\.aldi\.it\/aldi_offerte_da_lunedi_(\d{1,2})_([a-z]+)/i);
      const month = match ? MONTHS.indexOf(match[2].toUpperCase()) : -1;
      if (month < 0) return [];
      const year = today.getUTCFullYear();
      const start = [year - 1, year, year + 1]
        .map((y) => Date.UTC(y, month, match[1]))
        .sort((a, b) => Math.abs(a - today) - Math.abs(b - today))[0];
      return start <= today ? [{ url, start }] : [];
    })
    .sort((a, b) => b.start - a.start)
    .map(({ url, start }) => ({
      url,
      expires: new Date(start + 6 * 86400000).toISOString().slice(0, 10),
    }))[0];
}

// Rispetta le regole che ogni sito pubblica per i programmi automatici
async function allowed(url) {
  const { origin, pathname, search } = new URL(url);
  if (!robotsCache.has(origin)) {
    const res = await fetch(`${origin}/robots.txt`, {
      headers: { 'User-Agent': AGENT },
      signal: AbortSignal.timeout(20000),
    });
    if (res.status >= 500) throw new Error(`robots.txt HTTP ${res.status}`);
    robotsCache.set(origin, res.ok ? await res.text() : '');
  }
  const rules = [];
  let applies = false;
  let inAgents = false;
  for (const line of robotsCache.get(origin).split('\n')) {
    const [, key, value] = line.split('#')[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? [];
    if (!key) continue;
    if (key.toLowerCase() === 'user-agent') {
      applies = (inAgents && applies) || value === '*';
      inAgents = true;
      continue;
    }
    inAgents = false;
    if (applies && value && /^(dis)?allow$/i.test(key)) {
      const source = value.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      rules.push({
        allow: key.toLowerCase() === 'allow',
        length: value.length,
        re: new RegExp(`^${source}`),
      });
    }
  }
  const best = rules
    .filter((rule) => rule.re.test(pathname + search))
    .sort((a, b) => b.length - a.length || b.allow - a.allow)[0];
  return best ? best.allow : true;
}

async function getLinks(context, url) {
  if (!(await allowed(url))) throw new Error('vietato da robots.txt');
  const page = await context.newPage();
  try {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    if (!response?.ok()) throw new Error(`HTTP ${response?.status()}`);
    await page.waitForTimeout(6000);
    return await page.$$eval('a[href]', (nodes) => nodes.map((node) => node.href));
  } finally {
    await page.close();
  }
}

// Ogni raccoglitore restituisce zero o più volantini; region null significa tutta Italia
const COLLECTORS = {
  async Decò(context) {
    const links = await getLinks(context, 'https://supermercatideco.gruppoarena.it/volantini/');
    const formats = {
      standard: /\/\d+-DECO-SUPERMERCATI-[^/]+\.pdf$/i,
      large: /\/\d+-SUPERSTORE-[^/]+\.pdf$/i,
    };
    return Object.entries(formats).flatMap(([format, pattern]) => {
      const url = links.find((link) => pattern.test(link));
      return url ? [{ region: 'Sicilia', format, url, ...parseValidity(url) }] : [];
    });
  },
  async Despar(context) {
    const links = await getLinks(context, 'https://desparsicilia.it/sfogliabile-despar/');
    const url = links.find((link) =>
      /^https:\/\/media\.etihub\.it\/ergon\/[^/]+\.pdf$/i.test(link)
    );
    return url ? [{ region: 'Sicilia', format: 'standard', url }] : [];
  },
  async Aldi(context) {
    const current = pickAldi(await getLinks(context, 'https://www.aldi.it/volantino-online'));
    if (!current) return [];
    const links = await getLinks(context, current.url);
    const pdf = links.find((link) => /^https:\/\/volantino\.aldi\.it\/.+\.pdf(\?|$)/i.test(link));
    return [{ region: null, format: null, url: pdf ?? current.url, expires: current.expires }];
  },
  async Eurospin(context) {
    const links = await getLinks(context, 'https://www.eurospin.com/it-it/volantino/');
    const url = links.find((link) => link.startsWith('https://flyer.eurospin.com/it-it/'));
    return url ? [{ region: null, format: null, url }] : [];
  },
};

async function main() {
  const browser = await chromium.launch();
  const userAgent = await (await browser.newPage()).evaluate(() => navigator.userAgent);
  const context = await browser.newContext({ locale: 'it-IT', userAgent: `${userAgent} ${AGENT}` });
  const results = [];

  for (const [chain, collect] of Object.entries(COLLECTORS)) {
    try {
      const flyers = await collect(context);
      // I messaggi ::warning:: compaiono nel riepilogo del workflow
      if (!flyers.length) console.log(`::warning::${chain}: nessun volantino trovato`);
      else console.log(`${chain}: ${flyers.length} volantini`);
      results.push(...flyers.map((flyer) => ({ chain, ...flyer })));
    } catch (error) {
      console.log(`::warning::${chain}: ${error.message.split('\n')[0]}`);
    }
  }

  await browser.close();
  const output = new URL('../data/flyers-live.json', import.meta.url);
  await writeFile(output, `${JSON.stringify(results, null, 2)}\n`);
}

await main();
