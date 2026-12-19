// Vérifie que chaque lien interne du site pointe vers un fichier qui existe :
// liens <a>, images, cartes et simulateurs en <iframe>, scripts, feuilles de style
// et images de fond en CSS. Vérifie aussi les ancres (#section) vers une page du site.
// Usage : node scripts/check-links.js   (code de sortie 1 si un lien est cassé)
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const skipDirs = new Set(['.git', 'node_modules', '.github', '.claude', '.husky', 'scripts', '_site']);

function listFiles(dir, ext, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) listFiles(path.join(dir, entry.name), ext, out);
    } else if (entry.name.endsWith(ext)) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

const isExternal = url => /^(https?:|mailto:|tel:|data:|javascript:|\/\/)/i.test(url);
const idsCache = new Map();
function idsOf(file) {
  if (!idsCache.has(file)) {
    const html = fs.readFileSync(file, 'utf8');
    idsCache.set(file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1])));
  }
  return idsCache.get(file);
}

function check(from, url, problems) {
  url = url.trim();
  if (!url || isExternal(url) || url.includes('${')) return; // liens externes ou construits en JavaScript
  const [withoutHash, hash] = url.split('#');
  const target = withoutHash.split('?')[0];
  const file = target ? path.resolve(path.dirname(from), decodeURIComponent(target)) : from;
  const rel = path.relative(root, from).replace(/\\/g, '/');
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    problems.push(`${rel} : « ${url} » pointe vers un fichier qui n'existe pas`);
  } else if (hash && file.endsWith('.html') && !idsOf(file).has(hash)) {
    problems.push(`${rel} : « ${url} » pointe vers une section (#${hash}) qui n'existe pas`);
  }
}

const problems = [];
const htmlFiles = listFiles(root, '.html');
for (const file of htmlFiles) {
  const html = fs.readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  for (const m of html.matchAll(/<(?:a|link|img|iframe|script|source|image)\b[^>]*?\s(?:href|src)="([^"]*)"/gi)) check(file, m[1], problems);
  for (const m of html.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) check(file, m[1], problems);
}
for (const file of listFiles(root, '.css')) {
  for (const m of fs.readFileSync(file, 'utf8').matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) check(file, m[1], problems);
}

if (problems.length) {
  console.error(`${problems.length} lien(s) cassé(s) :\n- ${problems.join('\n- ')}`);
  process.exit(1);
}
console.log(`Liens internes vérifiés : ${htmlFiles.length} pages, aucun lien cassé.`);
