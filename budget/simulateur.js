// Simulateur de budget commun aux voyages à venir (modèle du Kirghizstan).
// Chaque page budget/<voyage>-budget.html définit window.SIMULATEUR avant de charger ce fichier :
//   voyageurs           nombre de voyageurs par défaut
//   placesParVehicule   personnes par véhicule, pour les postes « par véhicule » (4 par défaut)
//   imprevus            pourcentage d'imprévus par défaut (0 si absent)
//   preset              { label, selected, options: [{ label, prix: { idPoste: prix } }] } (facultatif)
//   choix               [{ label, selected, options: [{ label, qte: { idPoste: quantité } }] }] (facultatif)
//   postes              [[id, libellé, prix, quantité, base, type]]
//                       type : "p" par personne, "v" par véhicule, "g" pour le groupe
//   sections            { idPoste: titre } : titre et sous-total affichés avant ce poste, pour le groupe de postes qui suit (facultatif)
//   note                texte affiché sous le total (HTML)
(function () {
  const config = window.SIMULATEUR;
  const root = document.getElementById('simulateur');
  const places = config.placesParVehicule || 4;
  const sections = config.sections || {};
  const euro = value => `${Math.round(value).toLocaleString('fr-FR')} €`;
  const escape = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

  const selectHtml = (id, block) => `<div><label for="${id}">${block.label}</label><select id="${id}">`
    + block.options.map((option, index) => `<option value="${index}"${index === block.selected ? ' selected' : ''}>${option.label}</option>`).join('')
    + '</select></div>';

  let controls = `<div><label for="voyageurs">Voyageurs</label><input id="voyageurs" type="number" min="1" max="20" step="1" value="${config.voyageurs}"></div>`;
  if (config.preset) controls += selectHtml('preset', config.preset);
  (config.choix || []).forEach((block, index) => { controls += selectHtml(`choix-${index}`, block); });
  controls += `<div><label for="imprevus">Imprévus (%)</label><input id="imprevus" type="number" min="0" max="50" step="1" value="${config.imprevus || 0}"></div>`;

  let rows = '<tr class="head"><th>Poste</th><th class="r">Prix (€)</th><th class="r">Qté</th><th>Base</th><th class="r">Groupe</th><th class="r">Par pers.</th></tr>';
  config.postes.forEach(([id, label, , , base]) => {
    if (sections[id]) {
      rows += `<tr class="section"><th colspan="4" scope="rowgroup">${sections[id]}</th>`
        + `<td class="r" data-label="Groupe" id="section-groupe-${id}"></td><td class="r" data-label="Par pers." id="section-pers-${id}"></td></tr>`;
    }
    rows += `<tr><td class="poste">${label}</td>`
      + `<td class="r" data-label="Prix (€)"><input type="number" min="0" step="1" id="prix-${id}" aria-label="Prix, ${escape(label)}"></td>`
      + `<td class="r" data-label="Qté"><input type="number" min="0" step="1" id="qte-${id}" class="qty" aria-label="Quantité, ${escape(label)}"></td>`
      + `<td class="mut base">${base}</td>`
      + `<td class="r" data-label="Groupe" id="groupe-${id}"></td><td class="r" data-label="Par pers." id="pers-${id}"></td></tr>`;
  });
  rows += '<tr class="imprevus"><td class="poste">Imprévus</td><td></td><td></td><td class="mut base" id="imprevus-base"></td>'
    + '<td class="r" data-label="Groupe" id="imprevus-groupe"></td><td class="r" data-label="Par pers." id="imprevus-pers"></td></tr>';

  root.innerHTML = `<div class="sim">${controls}</div>`
    + `<div class="ov"><table class="budget-table">${rows}</table></div>`
    + '<p class="tot" id="total" aria-live="polite"></p>'
    + (config.note ? `<p class="mut">${config.note}</p>` : '');

  const $ = id => document.getElementById(id);
  const number = id => Math.max(0, Number($(id).value) || 0);

  function calc() {
    const travellers = Math.max(1, Math.floor(Number($('voyageurs').value) || 1));
    const vehicles = Math.ceil(travellers / places);
    let sum = 0;
    let section = null;
    const subtotals = {};
    config.postes.forEach(([id, , , , , type]) => {
      const units = type === 'p' ? travellers : type === 'v' ? vehicles : 1;
      const total = number(`prix-${id}`) * number(`qte-${id}`) * units;
      sum += total;
      if (sections[id]) section = id;
      if (section) subtotals[section] = (subtotals[section] || 0) + total;
      $(`groupe-${id}`).textContent = euro(total);
      $(`pers-${id}`).textContent = euro(total / travellers);
    });
    Object.entries(subtotals).forEach(([id, subtotal]) => {
      $(`section-groupe-${id}`).textContent = euro(subtotal);
      $(`section-pers-${id}`).textContent = euro(subtotal / travellers);
    });
    const percent = number('imprevus');
    const extra = sum * percent / 100;
    sum += extra;
    $('imprevus-base').textContent = `${percent} % du sous-total`;
    $('imprevus-groupe').textContent = euro(extra);
    $('imprevus-pers').textContent = euro(extra / travellers);
    $('total').textContent = `Total : ${euro(sum / travellers)} par personne · ${euro(sum)} pour ${travellers} voyageur${travellers > 1 ? 's' : ''}`;
  }

  function applyPreset() {
    const option = config.preset.options[Number($('preset').value)];
    Object.entries(option.prix).forEach(([id, price]) => { $(`prix-${id}`).value = price; });
  }

  function applyChoice(index) {
    const block = config.choix[index];
    const option = block.options[Number($(`choix-${index}`).value)];
    Object.entries(option.qte).forEach(([id, quantity]) => { $(`qte-${id}`).value = quantity; });
  }

  function init() {
    config.postes.forEach(([id, , price, quantity]) => {
      $(`prix-${id}`).value = price;
      $(`qte-${id}`).value = quantity;
    });
    $('voyageurs').value = config.voyageurs;
    $('imprevus').value = config.imprevus || 0;
    if (config.preset) $('preset').value = config.preset.selected;
    (config.choix || []).forEach((block, index) => { $(`choix-${index}`).value = block.selected; });
    calc();
  }

  if (config.preset) $('preset').addEventListener('change', () => { applyPreset(); calc(); });
  (config.choix || []).forEach((block, index) => {
    $(`choix-${index}`).addEventListener('change', () => { applyChoice(index); calc(); });
  });

  // Pas de montant négatif : la valeur est ramenée au minimum du champ avant le calcul.
  document.addEventListener('keydown', event => {
    const field = event.target;
    if (event.key === '-' && field.type === 'number' && field.min !== '' && Number(field.min) >= 0) event.preventDefault();
  }, true);
  document.addEventListener('input', event => {
    const field = event.target;
    if (field.type === 'number' && field.min !== '' && field.value !== '' && Number(field.value) < Number(field.min)) field.value = field.min;
    calc();
  }, true);

  init();

  // Hauteur du contenu envoyée à la page qui intègre le simulateur, pour éviter une barre de défilement.
  function contentHeight() {
    const body = document.body;
    const bottom = Math.max(0, ...[...body.children].map(element => element.getBoundingClientRect().bottom + parseFloat(getComputedStyle(element).marginBottom || 0)));
    return Math.ceil(bottom + scrollY + parseFloat(getComputedStyle(body).paddingBottom || 0));
  }
  function reportHeight() {
    if (window.parent !== window) window.parent.postMessage({ type: 'trip-embed-height', height: contentHeight() }, '*');
  }
  new ResizeObserver(reportHeight).observe(document.documentElement);
  window.addEventListener('message', event => {
    if (event.source === window.parent && event.data?.type === 'trip-embed-ping') reportHeight();
  });
})();
