import { createSearchForm } from './components/search-form.js';
import { createStoreCard } from './components/store-card.js';
import { suggestAddresses } from './services/geocoding.js';
import { findStores, MAX_STORES } from './services/stores.js';
import { loadFlyers, findFlyer } from './services/flyers.js';
import { loadSearch, saveSearch } from './services/storage.js';

const title = document.querySelector('#results-title');
const status = document.querySelector('#status');
const results = document.querySelector('#results');
const form = document.querySelector('#search-form');

function showResults({ place, radiusKm, stores }, flyers) {
  title.hidden = false;
  results.replaceChildren(
    ...stores.map((store) => createStoreCard(store, findFlyer(store, flyers)))
  );

  const area = `entro ${radiusKm} km da ${place.label}`;
  if (!stores.length) {
    status.textContent = `Nessun supermercato trovato ${area}. Prova un raggio più grande.`;
  } else if (stores.length === MAX_STORES) {
    status.textContent = `Ecco i ${MAX_STORES} supermercati più vicini ${area}.`;
  } else {
    status.textContent = `Supermercati trovati ${area}: ${stores.length}.`;
  }
}

async function start() {
  // Import dinamico: se config.js manca si mostra un messaggio invece di una pagina muta
  const [{ GEOAPIFY_KEY }, flyers] = await Promise.all([import('./config.js'), loadFlyers()]);
  if (!GEOAPIFY_KEY) throw new Error('Chiave Geoapify mancante');

  const searchForm = createSearchForm({
    form,
    suggest: (text, signal) => suggestAddresses(text, GEOAPIFY_KEY, signal),
    onSearch: async (place, radiusKm) => {
      title.hidden = true;
      results.replaceChildren();
      status.textContent = 'Sto cercando i supermercati…';
      try {
        const search = { place, radiusKm, stores: await findStores(place, radiusKm, GEOAPIFY_KEY) };
        saveSearch(search);
        showResults(search, flyers);
      } catch (error) {
        status.textContent = '';
        throw error;
      }
    },
  });

  const previous = loadSearch();
  if (previous) {
    searchForm.restore(previous.place, previous.radiusKm);
    showResults(previous, flyers);
  }
}

// Blocca l'invio tradizionale del form anche se l'avvio non è riuscito
form.addEventListener('submit', (event) => event.preventDefault());

start().catch((error) => {
  console.error(error);
  form.querySelector('button[type="submit"]').disabled = true;
  status.textContent = 'La ricerca non è disponibile in questo momento.';
});
