const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export async function loadFlyers() {
  const response = await fetch('data/flyers.json');
  if (!response.ok) throw new Error(`Volantini: HTTP ${response.status}`);
  return { ...(await response.json()), pdfs: await loadPdfs() };
}

// I PDF sono un di più: se il file manca, restano i link alle catene
async function loadPdfs() {
  try {
    const response = await fetch('data/flyers-live.json', { cache: 'no-cache' });
    return response.ok ? await response.json() : [];
  } catch {
    return [];
  }
}

// 31/12/2026, Gigi: sceglie il volantino valido oggi per catena, regione e formato del negozio.
// Per Eurospar e Interspar non si usa il volantino Despar, che è di un altro formato.
function findPdf(store, chainName, words, pdfs) {
  if (chainName === 'Despar' && / (eurospar|interspar) /.test(words)) return undefined;
  const format = / (superstore|iperstore) /.test(words) ? 'large' : 'standard';
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

  return pdfs.find(
    (pdf) =>
      pdf.chain === chainName &&
      (!pdf.region || pdf.region === store.region) &&
      (!pdf.format || pdf.format === format) &&
      (!pdf.from || pdf.from <= today) &&
      (!pdf.to || pdf.to >= today) &&
      (!pdf.expires || pdf.expires >= today)
  );
}

// 31/12/2026, Gigi: collega il supermercato alla pagina volantini della sua catena.
// Si confrontano parole intere, per non scambiare ad esempio "md" con parte di un altro nome.
export function findFlyer(store, { chains, fallbackUrl, pdfs }) {
  const words = ` ${normalize(`${store.brand} ${store.name}`)} `;
  const chain = chains.find(({ aliases }) =>
    aliases.some((alias) => words.includes(` ${normalize(alias)} `))
  );

  if (!chain) return { url: fallbackUrl, official: false };
  const pdf = findPdf(store, chain.name, words, pdfs);
  if (pdf)
    return {
      url: pdf.url,
      official: true,
      chain: chain.name,
      isPdf: /\.pdf(\?|$)/i.test(pdf.url),
      direct: true,
      to: pdf.to,
    };
  return { url: chain.byRegion?.[store.region] ?? chain.url, official: true, chain: chain.name };
}
