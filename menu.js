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

  window.addEventListener('resize', () => {
    document.querySelectorAll('.nav-region[open]').forEach(positionNavMenu);
  });
})();
