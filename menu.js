// Menus déroulants des régions dans la barre de navigation (partagé par toutes les pages).
(function () {
  const navbar = document.querySelector('.navbar');
  const toggle = document.querySelector('.nav-toggle');
  const regions = document.querySelectorAll('.nav-region');

  function positionNavMenu(region) {
    if (!region.open) return;

    const navbarRect = navbar.getBoundingClientRect();
    const summaryRect = region.querySelector('summary').getBoundingClientRect();
    const menu = region.querySelector('.nav-region-menu');
    const menuWidth = menu.offsetWidth || 190;
    const rightmostLeft = Math.max(12, window.innerWidth - menuWidth - 12);
    const left = Math.min(Math.max(summaryRect.left, 12), rightmostLeft);

    region.style.setProperty('--nav-menu-top', `${navbarRect.bottom + 8}px`);
    region.style.setProperty('--nav-menu-left', `${left}px`);
  }

  function closeRegions() {
    regions.forEach(region => { region.open = false; });
  }

  function setMobileMenu(open) {
    if (!toggle) return;
    navbar.classList.toggle('nav-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  regions.forEach(region => {
    region.addEventListener('toggle', () => {
      if (!region.open) return;
      regions.forEach(other => {
        if (other !== region) other.open = false;
      });
      positionNavMenu(region);
    });
  });

  // Sur mobile : le bouton « Menu » affiche ou masque la liste des régions.
  if (toggle) {
    toggle.addEventListener('click', () => {
      setMobileMenu(!navbar.classList.contains('nav-open'));
    });
  }

  // Sous-menus par pays : celui de la page courante est ouvert et mis en avant,
  // et un seul pays est ouvert à la fois dans une même région.
  document.querySelectorAll('.nav-country').forEach(country => {
    if (country.querySelector('a[aria-current="page"]')) {
      country.open = true;
      country.classList.add('is-current');
    }
    country.addEventListener('toggle', () => {
      if (!country.open) return;
      country.parentElement.querySelectorAll(':scope > .nav-country[open]').forEach(other => {
        if (other !== country) other.open = false;
      });
    });
  });

  // Un clic en dehors du menu le ferme.
  document.addEventListener('click', event => {
    if (navbar.contains(event.target)) return;
    closeRegions();
    setMobileMenu(false);
  });

  // La touche Echap ferme le menu et rend la main au bouton qui l'avait ouvert.
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const openRegion = navbar.querySelector('.nav-region[open]');
    const mobileOpen = navbar.classList.contains('nav-open');
    if (!openRegion && !mobileOpen) return;
    closeRegions();
    if (openRegion && !mobileOpen) openRegion.querySelector('summary').focus();
    if (mobileOpen) {
      setMobileMenu(false);
      toggle.focus();
    }
  });

  window.addEventListener('resize', () => {
    document.querySelectorAll('.nav-region[open]').forEach(positionNavMenu);
  });
})();

// Champs de budget : pas de montant sous le minimum prévu (0 en général).
// Ecouté en phase de capture, donc corrigé avant que les calculs de la page ne lisent la valeur.
(function () {
  const isBounded = field => field.matches && field.matches('input[type="number"]') && field.min !== '';

  document.addEventListener('keydown', event => {
    if (event.key === '-' && isBounded(event.target) && Number(event.target.min) >= 0) event.preventDefault();
  }, true);

  ['input', 'change'].forEach(type => {
    document.addEventListener(type, event => {
      const field = event.target;
      if (!isBounded(field) || field.value === '') return;
      if (Number(field.value) < Number(field.min)) field.value = field.min;
    }, true);
  });
})();

// Tableaux : chaque cellule reçoit le nom de sa colonne (affiché en fiche sur mobile),
// et une note apparaît quand un tableau est plus large que la place disponible.
(function () {
  function labelCells(table) {
    const head = table.tHead && table.tHead.rows[0];
    if (!head) return;
    // labelText garde l’intitulé d’origine, avec ses accents, si le texte affiché en capitales a été modifié
    const labels = [...head.cells].map(cell => (cell.dataset.labelText || cell.textContent).trim());
    [...table.tBodies].forEach(body => {
      [...body.rows].forEach(row => {
        [...row.cells].forEach((cell, index) => {
          if (labels[index]) cell.dataset.label = labels[index];
        });
      });
    });
  }

  const scrollBoxes = [];
  function updateHints() {
    scrollBoxes.forEach(({ box, hint }) => {
      hint.hidden = box.scrollWidth <= box.clientWidth + 2;
    });
  }

  document.querySelectorAll('table').forEach(table => {
    labelCells(table);
    new MutationObserver(() => {
      labelCells(table);
      updateHints();
    }).observe(table, { childList: true, subtree: true });

    const box = table.parentElement;
    if (!box || !['auto', 'scroll'].includes(getComputedStyle(box).overflowX)) return;
    const hint = document.createElement('p');
    hint.className = 'scroll-hint';
    hint.hidden = true;
    hint.textContent = 'Fais défiler le tableau vers la droite pour voir toutes les colonnes →';
    box.before(hint);
    scrollBoxes.push({ box, hint });
  });

  updateHints();
  window.addEventListener('resize', updateHints);
  window.addEventListener('load', updateHints);
})();

// Pas de majuscule accentuée : les textes affichés en capitales par le style (étiquettes,
// petits titres, en-têtes de tableau) perdent leurs accents à l'écran (« PASSÉ » devient « PASSE »).
(function () {
  const accented = /[àâäéèêëîïôöùûüç]/i;
  const plain = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function stripUppercaseAccents(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (accented.test(node.textContent) && node.parentElement
        && getComputedStyle(node.parentElement).textTransform === 'uppercase') nodes.push(node);
    }
    nodes.forEach(node => {
      const cell = node.parentElement.closest('th, td');
      if (cell && !cell.dataset.labelText) cell.dataset.labelText = cell.textContent;
      node.textContent = plain(node.textContent);
    });
  }
  stripUppercaseAccents(document.body);
  new MutationObserver(records => {
    records.forEach(record => record.addedNodes.forEach(node => {
      if (node.nodeType === Node.ELEMENT_NODE) stripUppercaseAccents(node);
    }));
  }).observe(document.body, { childList: true, subtree: true });
})();
