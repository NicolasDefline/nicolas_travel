// Réduit les photos trop lourdes du dossier images/ : largeur ramenée à 1600 px au plus,
// recompression JPEG (qualité 80) ou WebP, et orientation de l'appareil photo appliquée.
// Ne touche qu'aux fichiers de plus de 1,5 Mo, et ne garde le résultat que s'il est plus léger.
// Les originaux restent dans l'historique Git.
// Usage : npm run images:reduire
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
sharp.cache(false);

const root = path.resolve(__dirname, '..', 'images');
const LIMIT = 1.5 * 1024 * 1024;
const MAX_WIDTH = 1600;
const mo = bytes => `${(bytes / 1024 / 1024).toFixed(1)} Mo`;

async function reduce(file) {
  const before = fs.statSync(file).size;
  if (before <= LIMIT) return;
  const ext = path.extname(file).toLowerCase();
  let pipeline = sharp(fs.readFileSync(file)).rotate().resize({ width: MAX_WIDTH, withoutEnlargement: true });
  if (ext === '.jpg' || ext === '.jpeg') pipeline = pipeline.jpeg({ quality: 80, mozjpeg: true });
  else if (ext === '.webp') pipeline = pipeline.webp({ quality: 80 });
  else if (ext === '.png') pipeline = pipeline.png({ compressionLevel: 9 });
  else return;
  const output = await pipeline.toBuffer();
  if (output.length >= before) return;
  // Sous Windows, un fichier peut être bloqué un instant (antivirus, indexation) : on réessaie.
  for (let attempt = 1; ; attempt++) {
    try {
      fs.writeFileSync(file, output);
      break;
    } catch (error) {
      if (attempt >= 5) throw error;
      await new Promise(resolve => setTimeout(resolve, 500 * attempt));
    }
  }
  console.log(`${path.relative(root, file).replace(/\\/g, '/')} : ${mo(before)} → ${mo(output.length)}`);
}

(async () => {
  const files = fs.readdirSync(root, { recursive: true }).map(f => path.join(root, f)).filter(f => fs.statSync(f).isFile());
  for (const file of files) await reduce(file);
})();
