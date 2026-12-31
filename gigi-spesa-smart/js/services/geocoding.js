const ENDPOINT = 'https://api.geoapify.com/v1/geocode/autocomplete';
const cache = new Map();

// 31/12/2026, Gigi: suggerimenti di indirizzi italiani.
// La cache evita di consumare crediti quando si ridigita lo stesso testo.
export async function suggestAddresses(text, apiKey, signal) {
  const query = text.trim().toLowerCase();
  if (cache.has(query)) return cache.get(query);

  const params = new URLSearchParams({
    text: query,
    filter: 'countrycode:it',
    lang: 'it',
    limit: '5',
    format: 'json',
    apiKey,
  });
  if (/^\d{5}$/.test(query)) params.set('type', 'postcode');

  const response = await fetch(`${ENDPOINT}?${params}`, { signal });
  if (!response.ok) throw new Error(`Geocoding: HTTP ${response.status}`);
  const { results = [] } = await response.json();

  const places = results.map(({ formatted, lat, lon }) => ({ label: formatted, lat, lon }));
  cache.set(query, places);
  return places;
}
