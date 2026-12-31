const ENDPOINT = 'https://api.geoapify.com/v1/geocode/autocomplete';
const cache = new Map();

// 31/12/2026, Gigi: per una via intera si omette il CAP, perché i dati possono riportarne di errati
// e la stessa via compariva più volte. Con un civico o un CAP cercato resta l'etichetta completa.
function toLabel(result) {
  if (result.result_type !== 'street') return result.formatted;
  const province = result.county_code ? ` (${result.county_code})` : '';
  return `${result.street || result.name}, ${result.city}${province}`;
}

// 31/12/2026, Gigi: suggerimenti di indirizzi italiani.
// La cache evita di consumare crediti quando si ridigita lo stesso testo.
export async function suggestAddresses(text, apiKey, signal) {
  const query = text.trim().toLowerCase();
  if (cache.has(query)) return cache.get(query);

  const params = new URLSearchParams({
    text: query,
    filter: 'countrycode:it',
    lang: 'it',
    limit: '10',
    format: 'json',
    apiKey,
  });
  if (/^\d{5}$/.test(query)) params.set('type', 'postcode');

  const response = await fetch(`${ENDPOINT}?${params}`, { signal });
  if (!response.ok) throw new Error(`Geocoding: HTTP ${response.status}`);
  const { results = [] } = await response.json();

  // La Map tiene un solo risultato per etichetta, il primo (il più pertinente)
  const unique = new Map();
  for (const result of results) {
    const label = toLabel(result);
    if (!unique.has(label)) unique.set(label, { label, lat: result.lat, lon: result.lon });
  }
  const places = [...unique.values()].slice(0, 5);
  cache.set(query, places);
  return places;
}
