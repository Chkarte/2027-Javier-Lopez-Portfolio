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

  if (floatButton) {
    floatButton.style.bottom = `${Math.round(footerHeight + gap)}px`;
    floatButton.style.right = '16px';
  }

  const adminFab = document.getElementById('adminFab');
  if (adminFab) {
    const floatHeight = floatButton ? floatButton.getBoundingClientRect().height : 60;
    adminFab.style.bottom = `${Math.round(footerHeight + gap + floatHeight + 10)}px`;
    adminFab.style.right = '16px';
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

document.addEventListener('DOMContentLoaded', () => {
  adjustWhatsAppButton();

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

window.addEventListener('load', adjustWhatsAppButton);
window.addEventListener('resize', adjustWhatsAppButton);
window.addEventListener('orientationchange', () => {
  adjustWhatsAppButton();
  setTimeout(adjustWhatsAppButton, 150);
});
