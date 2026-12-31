const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
};

const formatDistance = (meters) =>
  meters < 1000
    ? `${Math.round(meters)} m`
    : `${(meters / 1000).toLocaleString('it-IT', { maximumFractionDigits: 1 })} km`;

function flyerLabel({ official, chain, isPdf, direct, to }) {
  if (!official) return 'Cerca il volantino su DoveConviene';
  if (!direct) return `Volantino ${chain}`;
  if (!isPdf) return `Sfoglia il volantino ${chain}`;
  const until = to ? ` (fino al ${to.slice(8)}/${to.slice(5, 7)})` : '';
  return `PDF volantino ${chain}${until}`;
}

export function createStoreCard(store, flyer) {
  const card = element('li', '', 'store-card');
  card.append(element('h3', store.name));
  if (Number.isFinite(store.distance)) {
    card.append(element('p', formatDistance(store.distance), 'distance'));
  }
  card.append(element('p', store.address));

  const link = element('a', flyerLabel(flyer), 'button');
  link.href = flyer.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute(
    'aria-label',
    `${link.textContent}, ${store.name} (si apre in una nuova scheda)`
  );
  card.append(link);
  return card;
}
