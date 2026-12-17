// JavaScript Document

/* Open and close navigation overlay */
function openNav() {
  const nav = document.getElementById('myNav');
  if (nav) {
    nav.style.height = '100%';
  }
}

function closeNav() {
  const nav = document.getElementById('myNav');
  if (nav) {
    nav.style.height = '0%';
  }
}

function adjustWhatsAppButton() {
  const floatButton = document.querySelector('.float');
  const footer = document.querySelector('.footer');
  const footerHeight = footer ? footer.getBoundingClientRect().height : 64;
  const gap = 16;

  const linkedin = document.getElementById('linkedin');
  const behance = document.getElementById('behance');
  const liRect = linkedin ? linkedin.getBoundingClientRect() : null;
  const beRect = behance ? behance.getBoundingClientRect() : null;
  const hasLi = Boolean(liRect && liRect.width > 0 && liRect.height > 0);
  const hasBe = Boolean(beRect && beRect.width > 0 && beRect.height > 0);

  let centerX = null;
  if (hasLi && hasBe) {
    const liCenter = liRect.left + liRect.width / 2;
    const beCenter = beRect.left + beRect.width / 2;
    centerX = (liCenter + beCenter) / 2;
  } else if (hasLi) {
    centerX = liRect.left + liRect.width / 2;
  } else if (hasBe) {
    centerX = beRect.left + beRect.width / 2;
  }

  if (floatButton) {
    floatButton.style.bottom = `${Math.round(footerHeight + gap)}px`;
    if (centerX !== null) {
      const floatWidth = floatButton.getBoundingClientRect().width || 60;
      const targetLeft = Math.max(8, Math.min(window.innerWidth - floatWidth - 8, centerX - floatWidth / 2));
      floatButton.style.left = `${Math.round(targetLeft)}px`;
      floatButton.style.right = 'auto';
    } else {
      floatButton.style.left = 'auto';
      floatButton.style.right = '16px';
    }
  }

  const adminFab = document.getElementById('adminFab');
  if (adminFab) {
    const floatHeight = floatButton ? floatButton.getBoundingClientRect().height : 60;
    adminFab.style.bottom = `${Math.round(footerHeight + gap + floatHeight + 10)}px`;
    if (centerX !== null) {
      const fabWidth = adminFab.getBoundingClientRect().width || 88;
      const fabLeft = Math.max(8, Math.min(window.innerWidth - fabWidth - 8, centerX - fabWidth / 2));
      adminFab.style.left = `${Math.round(fabLeft)}px`;
      adminFab.style.right = 'auto';
    } else {
      adminFab.style.left = 'auto';
      adminFab.style.right = '16px';
    }
  }
}

function closeActiveModal(event) {
  if (event) {
    event.preventDefault();
  }
  const scrollY = window.scrollY;
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    if (document.querySelector('.modal:target')) {
      window.location.hash = 'close';
      history.replaceState(null, '', window.location.pathname + window.location.search);
      window.scrollTo(0, scrollY);
    }
  }
}

window.openNav = openNav;
window.closeNav = closeNav;
window.adjustWhatsAppButton = adjustWhatsAppButton;
window.closeActiveModal = closeActiveModal;

function scheduleAdjustWhatsApp() {
  adjustWhatsAppButton();
  requestAnimationFrame(adjustWhatsAppButton);
}

document.addEventListener('DOMContentLoaded', () => {
  scheduleAdjustWhatsApp();

  // Event delegation for dynamically rendered project modals
  document.addEventListener('click', (event) => {
    const closeLink = event.target.closest('.modal-contenido > .swiffy-slider > a[href="#"]');
    if (closeLink) {
      closeActiveModal(event);
      return;
    }

    if (event.target.classList && event.target.classList.contains('modal')) {
      closeActiveModal(event);
    }
  });

  // Allow closing overlay or active modal with Escape key
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') {
      return;
    }
    const adminBackdrop = document.getElementById('adminBackdrop');
    if (adminBackdrop && !adminBackdrop.hidden) {
      return;
    }
    const nav = document.getElementById('myNav');
    if (nav && nav.style.height === '100%') {
      closeNav();
      return;
    }
    if (document.querySelector('.modal:target')) {
      closeActiveModal();
    }
  });
});

window.addEventListener('load', scheduleAdjustWhatsApp);
window.addEventListener('resize', scheduleAdjustWhatsApp);
window.addEventListener('orientationchange', () => {
  scheduleAdjustWhatsApp();
  setTimeout(scheduleAdjustWhatsApp, 150);
});
