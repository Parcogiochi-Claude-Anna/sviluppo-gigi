const ENDPOINT = 'https://api.geoapify.com/v2/places';
export const MAX_STORES = 100;

export async function findStores({ lat, lon }, radiusKm, apiKey) {
  const params = new URLSearchParams({
    categories: 'commercial.supermarket',
    filter: `circle:${lon},${lat},${radiusKm * 1000}`,
    bias: `proximity:${lon},${lat}`,
    limit: String(MAX_STORES),
    lang: 'it',
    apiKey,
  });

  const response = await fetch(`${ENDPOINT}?${params}`);
  if (!response.ok) throw new Error(`Places: HTTP ${response.status}`);
  const { features = [] } = await response.json();

  return features
    .map(({ properties }) => ({
      name: properties.name || properties.datasource?.raw?.brand || 'Supermercato',
      brand: properties.datasource?.raw?.brand || '',
      address: properties.address_line2 || properties.formatted || '',
      region: properties.state || '',
      distance: properties.distance,
    }))
    .sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
}
