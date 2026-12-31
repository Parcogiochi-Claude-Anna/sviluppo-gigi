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
  return response.json();
}

// 31/12/2026, Gigi: collega il supermercato alla pagina volantini della sua catena.
// Si confrontano parole intere, per non scambiare ad esempio "md" con parte di un altro nome.
export function findFlyer(store, { chains, fallbackUrl }) {
  const words = ` ${normalize(`${store.brand} ${store.name}`)} `;
  const chain = chains.find(({ aliases }) =>
    aliases.some((alias) => words.includes(` ${normalize(alias)} `))
  );

  if (!chain) return { url: fallbackUrl, official: false };
  return { url: chain.byRegion?.[store.region] ?? chain.url, official: true, chain: chain.name };
}
