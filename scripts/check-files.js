// Contrôle les fichiers suivis par Git avant qu'ils partent sur le site public :
// - pas de documents personnels (PDF, billets, réservations, passeport…) ;
// - pas de photo trop lourde (au-delà de MAX_IMAGE_MB, le contrôle échoue ;
//   au-delà de WARN_IMAGE_MB, un simple avertissement est affiché).
// Usage : node scripts/check-files.js   (code de sortie 1 si un fichier est refusé)
const { execSync } = require('child_process');
const fs = require('fs');

const MAX_IMAGE_MB = 4;
const WARN_IMAGE_MB = 1.5;

// Types de fichiers qui n'ont rien à faire sur le site.
const forbiddenExtensions = ['pdf', 'doc', 'docx', 'odt', 'rtf', 'xls', 'xlsx', 'ods', 'csv', 'ics', 'eml', 'msg', 'pkpass', 'zip', 'rar', '7z', 'heic', 'dng', 'cr2', 'nef', 'env', 'pem', 'key'];
// Mots dans un nom de fichier qui signalent un document personnel.
const forbiddenWords = ['billet', 'ticket', 'reservation', 'booking', 'boarding', 'embarquement', 'passeport', 'passport', 'facture', 'invoice', 'confirmation', 'identite', 'visa'];
const imageExtensions = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'svg'];

const normalise = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const files = execSync('git ls-files -z', { encoding: 'utf8' }).split('\0').filter(Boolean)
  .filter(f => !f.startsWith('node_modules/') && fs.existsSync(f));

const errors = [];
const warnings = [];
for (const file of files) {
  const name = normalise(file.split('/').pop());
  const ext = name.includes('.') ? name.split('.').pop() : '';
  if (forbiddenExtensions.includes(ext)) {
    errors.push(`${file} : les fichiers .${ext} ne doivent pas être publiés (document personnel ou fichier source)`);
    continue;
  }
  const word = forbiddenWords.find(w => name.includes(w));
  if (word) errors.push(`${file} : le nom contient « ${word} », ce qui ressemble à un document personnel`);
  if (imageExtensions.includes(ext)) {
    const mb = fs.statSync(file).size / 1024 / 1024;
    if (mb > MAX_IMAGE_MB) errors.push(`${file} : ${mb.toFixed(1)} Mo, au-delà de la limite de ${MAX_IMAGE_MB} Mo (réduire la photo)`);
    else if (mb > WARN_IMAGE_MB) warnings.push(`${file} : ${mb.toFixed(1)} Mo`);
  }
}

if (warnings.length) console.log(`Photos lourdes (au-delà de ${WARN_IMAGE_MB} Mo, à réduire si possible) :\n- ${warnings.join('\n- ')}`);
if (errors.length) {
  console.error(`${errors.length} fichier(s) refusé(s) :\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`Fichiers vérifiés : ${files.length}, aucun document personnel ni photo trop lourde.`);
