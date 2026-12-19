// Vérifie les liens vers d'autres sites (AllTrails, refuges, offices de tourisme…).
// Seuls les liens qui répondent « page introuvable » (404, 410) ou dont le site n'existe plus
// sont signalés comme cassés : beaucoup de sites refusent les robots (403, 429), ce qui ne
// veut pas dire que le lien est mort.
// Usage : node scripts/check-external-links.js [rapport.md]   (code de sortie 1 si un lien est cassé)
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const skipDirs = new Set(['.git', 'node_modules', '.github', '.claude', '.husky', 'scripts', '_site']);
// Adresses techniques (polices, bibliothèques, fonds de carte) : pas des liens à vérifier.
const ignoredHosts = ['fonts.googleapis.com', 'fonts.gstatic.com', 'unpkg.com', 'cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'tile.openstreetmap.org', 'basemaps.cartocdn.com', 'server.arcgisonline.com', 'www.w3.org'];

function listHtml(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { if (!skipDirs.has(entry.name)) listHtml(full, out); }
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const links = new Map(); // url -> pages qui l'utilisent
for (const file of listHtml(root)) {
  const html = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  for (const m of html.matchAll(/\s(?:href|src)="(https?:\/\/[^"]+)"/g)) {
    const url = m[1].replace(/&amp;/g, '&');
    const host = new URL(url).hostname;
    if (ignoredHosts.some(h => host === h || host.endsWith('.' + h)) || url.includes('{')) continue;
    const page = path.relative(root, file).replace(/\\/g, '/');
    if (!links.has(url)) links.set(url, new Set());
    links.get(url).add(page);
  }
}

async function status(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: AbortSignal.timeout(20000),
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; link-checker)', 'Accept': 'text/html,*/*' },
      });
      if (method === 'HEAD' && res.status >= 400) continue; // certains sites refusent HEAD : on réessaie en GET
      return res.status;
    } catch (err) {
      const code = err.cause && err.cause.code;
      if (code === 'ENOTFOUND') return 'site introuvable';
      if (method === 'GET') return `erreur (${code || err.name})`;
    }
  }
}

(async () => {
  const broken = [];
  const uncertain = [];
  const urls = [...links.keys()];
  for (let i = 0; i < urls.length; i += 8) {
    await Promise.all(urls.slice(i, i + 8).map(async url => {
      const result = await status(url);
      const line = `${url} (${result}) — ${[...links.get(url)].join(', ')}`;
      if (result === 404 || result === 410 || result === 'site introuvable') broken.push(line);
      else if (typeof result !== 'number' || result >= 400) uncertain.push(line);
    }));
  }

  let report = `${urls.length} liens externes vérifiés.\n`;
  if (broken.length) report += `\n### Liens cassés (${broken.length})\n\n- ${broken.join('\n- ')}\n`;
  if (uncertain.length) report += `\n### À vérifier à la main (${uncertain.length})\n\nCes sites refusent les robots ou n'ont pas répondu ; le lien marche peut-être.\n\n- ${uncertain.join('\n- ')}\n`;
  console.log(report);
  if (process.argv[2]) fs.writeFileSync(process.argv[2], report);
  process.exit(broken.length ? 1 : 0);
})();
