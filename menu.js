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

  // La touche Échap ferme le menu et rend la main au bouton qui l'avait ouvert.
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
