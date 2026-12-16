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
  if (!floatButton) {
    return;
  }

  const footer = document.querySelector('.footer');
  const footerHeight = footer ? footer.getBoundingClientRect().height : 64;
  const gap = 16;

  floatButton.style.bottom = `${Math.round(footerHeight + gap)}px`;
  floatButton.style.right = '16px';
}

function closeActiveModal(event) {
  if (event) {
    event.preventDefault();
  }
  const scrollY = window.scrollY;
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    // Clear CSS :target state without jumping scroll to top
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    // Force browser to clear :target by briefly shifting hash if still matched
    if (document.querySelector('.modal:target')) {
      window.location.hash = 'close';
      history.replaceState(null, '', window.location.pathname + window.location.search);
      window.scrollTo(0, scrollY);
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  adjustWhatsAppButton();

  // Preserve scroll position when closing project modals
  document.querySelectorAll('.modal-contenido > .swiffy-slider > a[href="#"]').forEach((closeLink) => {
    closeLink.addEventListener('click', closeActiveModal);
  });

  // Allow closing a modal by clicking outside its white content box
  document.querySelectorAll('.modal').forEach((modal) => {
    modal.addEventListener('click', (event) => {
      if (event.target === modal) {
        closeActiveModal(event);
      }
    });
  });

  // Allow closing overlay or active modal with Escape key
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') {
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
