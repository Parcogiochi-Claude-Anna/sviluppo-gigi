import { createAutocomplete } from './address-autocomplete.js';

export function createSearchForm({ form, suggest, onSearch }) {
  const input = form.querySelector('#address');
  const error = form.querySelector('#form-error');
  const button = form.querySelector('button[type="submit"]');

  const autocomplete = createAutocomplete({
    input,
    list: form.querySelector('#suggestions'),
    search: suggest,
    onError: () => {
      error.textContent = 'I suggerimenti non sono disponibili. Riprova tra poco.';
    },
  });

  input.addEventListener('input', () => {
    error.textContent = '';
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    autocomplete.close();
    error.textContent = '';

    const text = input.value.trim();
    if (text.length < 3) {
      error.textContent = 'Scrivi una via o un CAP.';
      input.focus();
      return;
    }

    button.disabled = true;
    try {
      // Se non è stato scelto un suggerimento si usa il primo risultato
      const place = autocomplete.getSelected() ?? (await suggest(text))[0];
      if (!place) {
        error.textContent = 'Indirizzo non trovato. Controlla come è scritto.';
        return;
      }
      autocomplete.select(place);
      await onSearch(place, Number(new FormData(form).get('radius')));
    } catch {
      error.textContent = 'La ricerca non è riuscita. Controlla la connessione e riprova.';
    } finally {
      button.disabled = false;
    }
  });

  return {
    restore(place, radiusKm) {
      autocomplete.select(place);
      form.elements.radius.value = String(radiusKm);
    },
  };
}
