// Menus déroulants des régions dans la barre de navigation (partagé par toutes les pages).
(function () {
  const regions = document.querySelectorAll('.nav-region');

  function positionNavMenu(region) {
    if (!region.open) return;

    const navbarRect = document.querySelector('.navbar').getBoundingClientRect();
    const summaryRect = region.querySelector('summary').getBoundingClientRect();
    const menu = region.querySelector('.nav-region-menu');
    const menuWidth = menu.offsetWidth || 190;
    const rightmostLeft = Math.max(12, window.innerWidth - menuWidth - 12);
    const left = Math.min(Math.max(summaryRect.left, 12), rightmostLeft);

    region.style.setProperty('--nav-menu-top', `${navbarRect.bottom + 8}px`);
    region.style.setProperty('--nav-menu-left', `${left}px`);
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

  window.addEventListener('resize', () => {
    document.querySelectorAll('.nav-region[open]').forEach(positionNavMenu);
  });
})();
