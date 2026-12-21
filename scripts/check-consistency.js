// Vérifie les règles de cohérence du site (voir CLAUDE.md) :
// 1. le menu des régions est le même sur toutes les pages (à part le chemin des liens et la page courante) ;
// 2. le pied de page (Outils, Listes de voyages) est le même sur toutes les pages ;
// 3. chaque page de destination a une carte sur l'accueil et une entrée dans le menu ;
// 4. la région, le statut, le type et les pays d'une carte de l'accueil correspondent aux tags affichés sur la page.
// Usage : node scripts/check-consistency.js   (code de sortie 1 si une règle n'est pas respectée)
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const rel = file => path.relative(root, file).replace(/\\/g, '/');
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const listHtml = dir => fs.existsSync(path.join(root, dir))
  ? fs.readdirSync(path.join(root, dir), { recursive: true }).filter(f => f.endsWith('.html')).map(f => path.join(root, dir, f))
  : [];

const destinations = listHtml('travel');
const pagesWithChrome = [path.join(root, 'index.html'), ...destinations, ...listHtml('outil')];
const problems = [];

// Remplace chaque lien relatif par son chemin depuis la racine du site, pour comparer des pages de dossiers différents.
function normaliseBlock(html, file) {
  return html
    .replace(/(href|src)="([^"]+)"/g, (m, attr, url) => {
      if (/^(https?:|mailto:|#)/.test(url)) return m;
      const [p, hash] = url.split('#');
      const abs = rel(path.resolve(path.dirname(file), p));
      return `${attr}="/${abs}${hash ? '#' + hash : ''}"`;
    })
    .replace(/ aria-current="page"/g, '')
    .replace(/ is-current/g, '')
    .replace(/ class="active"/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function compareBlock(label, extract) {
  const reference = new Map();
  for (const file of pagesWithChrome) {
    const html = read(file);
    const block = extract(html);
    if (!block) { problems.push(`${rel(file)} : ${label} introuvable`); continue; }
    const normalised = normaliseBlock(block, file);
    if (!reference.has(normalised)) reference.set(normalised, []);
    reference.get(normalised).push(rel(file));
  }
  if (reference.size > 1) {
    const groups = [...reference.values()].sort((a, b) => b.length - a.length);
    const majority = groups[0];
    for (const group of groups.slice(1)) {
      problems.push(`${label} différent de celui des autres pages (ex. ${majority[0]}) sur : ${group.join(', ')}`);
    }
  }
}

compareBlock('menu des régions', html => (html.match(/<nav class="nav-links"[\s\S]*?<\/nav>/) || [])[0]);
compareBlock('pied de page', html => (html.match(/<footer class="footer">[\s\S]*?<\/footer>/) || [])[0]);

// Cartes de l'accueil.
const index = read(path.join(root, 'index.html'));
const labels = { region: {}, status: { upcoming: ['À venir'], past: ['Passé', 'Passés'] }, type: {} };
for (const m of index.matchAll(/data-filter-group="(region|type)" data-filter-value="([^"]+)" data-filter-label="([^"]+)"/g)) {
  if (m[2] !== 'all') labels[m[1]][m[2]] = [m[3]];
}
const cards = new Map();
for (const m of index.matchAll(/<article class="card"([^>]*)>[\s\S]*?href="\.\/([^"]+\.html)"/g)) {
  const attr = name => (m[1].match(new RegExp(`${name}="([^"]*)"`)) || [])[1];
  for (const name of ['data-region', 'data-status', 'data-types', 'data-countries', 'data-cities']) {
    if (attr(name) === undefined) problems.push(`index.html : la carte de ${m[2]} n'a pas d'attribut ${name}`);
  }
  cards.set(m[2], {
    region: attr('data-region'),
    status: attr('data-status'),
    types: (attr('data-types') || '').split(/\s+/).filter(Boolean),
    countries: (attr('data-countries') || '').split('|').filter(Boolean),
  });
  // Le filtre Ville ne concerne que les City Trips.
  if (attr('data-cities') && !(attr('data-types') || '').split(/\s+/).includes('citytrip')) {
    problems.push(`index.html : la carte de ${m[2]} a des villes (data-cities) mais n'est pas un City Trip`);
  }
}
const menuLinks = new Set([...(index.match(/<nav class="nav-links"[\s\S]*?<\/nav>/) || [''])[0].matchAll(/href="\.\/([^"]+\.html)"/g)].map(m => m[1]));

for (const file of destinations) {
  const page = rel(file);
  const html = read(file);
  if (!menuLinks.has(page)) problems.push(`${page} : absente du menu des régions`);
  const card = cards.get(page);
  if (!card) { problems.push(`${page} : pas de carte sur l'accueil`); continue; }
  const tags = {};
  const countries = [];
  for (const m of html.matchAll(/<li class="trip-tag"><span class="visually-hidden">([^:<]+?) : <\/span>([^<]+)<\/li>/g)) {
    tags[m[1].trim()] = m[2].trim();
    if (m[1].trim() === 'Pays') countries.push(m[2].trim());
  }
  if ([...countries].sort().join('|') !== [...card.countries].sort().join('|')) {
    problems.push(`${page} : les tags Pays sont « ${countries.join(', ') || 'absents'} » mais la carte de l'accueil indique « ${card.countries.join(', ')} »`);
  }
  const expect = (name, group, value) => {
    const allowed = labels[group][value];
    if (!allowed) problems.push(`index.html : valeur « ${value} » inconnue pour ${name} (carte de ${page})`);
    else if (!allowed.includes(tags[name])) problems.push(`${page} : le tag ${name} est « ${tags[name] || 'absent'} » mais la carte de l'accueil indique « ${allowed[0]} »`);
  };
  expect('Région', 'region', card.region);
  expect('Statut', 'status', card.status);
  if (!card.types.some(t => (labels.type[t] || []).includes(tags.Type))) {
    problems.push(`${page} : le tag Type est « ${tags.Type || 'absent'} » mais la carte de l'accueil indique « ${card.types.map(t => (labels.type[t] || [t])[0]).join(', ')} »`);
  }
}
for (const page of cards.keys()) {
  if (!destinations.some(f => rel(f) === page)) problems.push(`index.html : la carte pointe vers ${page}, qui n'est pas une page de destination`);
}

if (problems.length) {
  console.error(`${problems.length} incohérence(s) :\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Cohérence vérifiée : menu et pied de page identiques sur ${pagesWithChrome.length} pages, ${cards.size} cartes de l'accueil conformes à leurs pages.`);
