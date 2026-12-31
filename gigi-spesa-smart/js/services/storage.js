const KEY = 'gigi-spesa-smart:ultima-ricerca';

export function saveSearch(search) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(search));
  } catch {
    // La memoria del browser può essere bloccata: l'app funziona lo stesso
  }
}

export function loadSearch() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}
