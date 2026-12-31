const MIN_CHARS = 3;
const DELAY_MS = 300;

// 31/12/2026, Gigi: casella con suggerimenti, usabile con mouse, tocco e tastiera.
// Riceve la funzione di ricerca dall'esterno, così si può riusare con un altro servizio.
export function createAutocomplete({ input, list, search, onError }) {
  let places = [];
  let active = -1;
  let selected = null;
  let timer;
  let controller;

  function close() {
    list.hidden = true;
    list.replaceChildren();
    places = [];
    active = -1;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }

  function cancel() {
    clearTimeout(timer);
    controller?.abort();
  }

  function select(place) {
    cancel();
    selected = place;
    input.value = place.label;
    close();
  }

  function highlight(index) {
    active = (index + places.length) % places.length;
    [...list.children].forEach((item, i) =>
      item.setAttribute('aria-selected', String(i === active))
    );
    input.setAttribute('aria-activedescendant', list.children[active].id);
  }

  function render(results) {
    close();
    places = results;
    if (!places.length) return;

    places.forEach((place, index) => {
      const item = document.createElement('li');
      item.id = `${list.id}-${index}`;
      item.role = 'option';
      item.textContent = place.label;
      // pointerdown evita che l'input perda il focus prima della scelta
      item.addEventListener('pointerdown', (event) => event.preventDefault());
      item.addEventListener('click', () => select(place));
      list.append(item);
    });
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  input.addEventListener('input', () => {
    selected = null;
    cancel();
    close();
    const text = input.value.trim();
    if (text.length < MIN_CHARS) return;

    // Attende una pausa nella digitazione e annulla le richieste superate
    timer = setTimeout(async () => {
      controller = new AbortController();
      try {
        render(await search(text, controller.signal));
      } catch (error) {
        if (error.name !== 'AbortError') onError(error);
      }
    }, DELAY_MS);
  });

  input.addEventListener('keydown', (event) => {
    if (list.hidden) return;
    if (event.key === 'ArrowDown') highlight(active + 1);
    else if (event.key === 'ArrowUp') highlight(active < 0 ? places.length - 1 : active - 1);
    else if (event.key === 'Enter' && active >= 0) select(places[active]);
    else if (event.key === 'Escape') close();
    else return;
    event.preventDefault();
  });

  input.addEventListener('blur', () => {
    cancel();
    close();
  });

  return {
    getSelected: () => selected,
    select,
    close: () => {
      cancel();
      close();
    },
  };
}
