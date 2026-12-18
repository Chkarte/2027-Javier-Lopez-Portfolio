// JavaScript Document — Navigation, Dark Mode, Language Toggle (EN/ES),
// Fullscreen Photo Zoom Lightbox, Copy Project Link, Accessibility & WhatsApp Alignment

const COLOR_MODE_KEY = 'jlp_color_mode';
const LANG_KEY = 'jlp_lang';
let lastFocusedBeforeModal = null;

const lightboxState = {
  items: [],
  index: 0,
  title: '',
  lastFocused: null
};

function getCurrentLang() {
  return document.documentElement.lang === 'es' ? 'es' : 'en';
}

function announceStatus(message) {
  const region = document.getElementById('a11yLiveRegion');
  if (!region) return;
  region.textContent = '';
  window.setTimeout(() => {
    region.textContent = message;
  }, 40);
}

/* Dark Mode Toggle (Pure CSS class on <html>, zero repaint lag) */
function syncDarkModeUI(isDark) {
  const toggleBtn = document.getElementById('darkModeToggle');
  const moonIcon = document.getElementById('themeIconMoon');
  const sunIcon = document.getElementById('themeIconSun');
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  const isEs = getCurrentLang() === 'es';

  if (toggleBtn) {
    const label = isDark
      ? (isEs ? 'Activar modo claro' : 'Switch to light mode')
      : (isEs ? 'Activar modo oscuro' : 'Switch to dark mode');
    toggleBtn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    toggleBtn.setAttribute('aria-label', label);
    toggleBtn.setAttribute('title', label);
  }
  if (moonIcon) moonIcon.hidden = isDark;
  if (sunIcon) sunIcon.hidden = !isDark;
  if (themeMeta) {
    themeMeta.setAttribute('content', isDark ? '#181818' : '#008080');
  }
}

function toggleDarkMode() {
  const root = document.documentElement;
  const nextDark = !root.classList.contains('dark');
  root.classList.toggle('dark', nextDark);
  try {
    localStorage.setItem(COLOR_MODE_KEY, nextDark ? 'dark' : 'light');
  } catch {
    // Ignore private-mode storage restrictions
  }
  syncDarkModeUI(nextDark);
  const isEs = getCurrentLang() === 'es';
  announceStatus(
    nextDark
      ? (isEs ? 'Modo oscuro activado' : 'Dark mode enabled')
      : (isEs ? 'Modo claro activado' : 'Light mode enabled')
  );
}

/* Bilingual EN / ES Language Toggle */
function syncLanguageUI(lang) {
  const normalized = lang === 'es' ? 'es' : 'en';
  document.documentElement.lang = normalized;

  const langBtn = document.getElementById('langToggle');
  if (langBtn) {
    const isEs = normalized === 'es';
    langBtn.textContent = isEs ? 'EN' : 'ES';
    langBtn.setAttribute('aria-label', isEs ? 'Switch language to English' : 'Cambiar idioma a español');
    langBtn.setAttribute('title', isEs ? 'Switch to English' : 'Cambiar a español');
  }

  syncDarkModeUI(document.documentElement.classList.contains('dark'));
}

function toggleLanguage() {
  const nextLang = getCurrentLang() === 'es' ? 'en' : 'es';
  try {
    localStorage.setItem(LANG_KEY, nextLang);
  } catch {
    // Ignore private-mode storage restrictions
  }
  syncLanguageUI(nextLang);
  window.dispatchEvent(new CustomEvent('jlp:langchange', { detail: { lang: nextLang } }));
  announceStatus(nextLang === 'es' ? 'Idioma cambiado a español' : 'Language switched to English');
}

/* Fullscreen Photo Zoom Lightbox */
function renderLightboxImage() {
  const imgEl = document.getElementById('lightboxImg');
  const counterEl = document.getElementById('lightboxCounter');
  const captionEl = document.getElementById('lightboxCaption');
  const prevBtn = document.getElementById('lightboxPrevBtn');
  const nextBtn = document.getElementById('lightboxNextBtn');
  if (!imgEl || !lightboxState.items.length) return;

  const current = lightboxState.items[lightboxState.index];
  imgEl.src = current.src;
  imgEl.alt = current.alt || lightboxState.title;
  if (counterEl) {
    counterEl.textContent = `${lightboxState.index + 1} / ${lightboxState.items.length}`;
  }
  if (captionEl) {
    captionEl.textContent = lightboxState.title;
  }
  const hasMultiple = lightboxState.items.length > 1;
  if (prevBtn) prevBtn.hidden = !hasMultiple;
  if (nextBtn) nextBtn.hidden = !hasMultiple;
}

function openLightbox(items, startIndex, title) {
  const overlay = document.getElementById('imageLightbox');
  if (!overlay || !items.length) return;
  lightboxState.items = items;
  lightboxState.index = Math.max(0, Math.min(startIndex, items.length - 1));
  lightboxState.title = title || '';
  lightboxState.lastFocused = document.activeElement;

  renderLightboxImage();
  overlay.hidden = false;
  const closeBtn = document.getElementById('lightboxCloseBtn');
  if (closeBtn) {
    window.setTimeout(() => closeBtn.focus(), 40);
  }
}

function closeLightbox() {
  const overlay = document.getElementById('imageLightbox');
  if (!overlay || overlay.hidden) return;
  overlay.hidden = true;
  if (lightboxState.lastFocused && typeof lightboxState.lastFocused.focus === 'function') {
    lightboxState.lastFocused.focus();
  }
  lightboxState.lastFocused = null;
}

function stepLightbox(delta) {
  if (!lightboxState.items.length) return;
  const total = lightboxState.items.length;
  lightboxState.index = (lightboxState.index + delta + total) % total;
  renderLightboxImage();
}

/* Copy Shareable Direct Project Link */
async function copyProjectLink(btn) {
  const modalId = btn.dataset.modalId;
  if (!modalId) return;
  const shareUrl = `${window.location.origin}${window.location.pathname}#${modalId}`;
  let copied = false;

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(shareUrl);
      copied = true;
    } catch {
      copied = false;
    }
  }

  if (!copied) {
    const temp = document.createElement('textarea');
    temp.value = shareUrl;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand('copy');
      copied = true;
    } catch {
      copied = false;
    }
    document.body.removeChild(temp);
  }

  if (copied) {
    const labelSpan = btn.querySelector('.modal-share-label');
    const originalLabel = btn.dataset.defaultLabel || (getCurrentLang() === 'es' ? 'Copiar enlace' : 'Copy link');
    const copiedLabel = btn.dataset.copiedLabel || (getCurrentLang() === 'es' ? '¡Copiado!' : 'Copied!');
    btn.classList.add('is-copied');
    if (labelSpan) labelSpan.textContent = copiedLabel;
    announceStatus(getCurrentLang() === 'es' ? 'Enlace del proyecto copiado' : 'Project link copied');

    window.setTimeout(() => {
      btn.classList.remove('is-copied');
      if (labelSpan) labelSpan.textContent = originalLabel;
    }, 2000);
  }
}

/* Open and close About navigation overlay with ARIA & keyboard focus management */
function openNav() {
  const nav = document.getElementById('myNav');
  const trigger = document.getElementById('openNavBtn');
  if (nav) {
    nav.style.height = '100%';
    nav.setAttribute('aria-hidden', 'false');
  }
  if (trigger) {
    trigger.setAttribute('aria-expanded', 'true');
  }
  const closeBtn = document.getElementById('closeNavBtn');
  if (closeBtn) {
    window.setTimeout(() => closeBtn.focus(), 120);
  }
}

function closeNav() {
  const nav = document.getElementById('myNav');
  const trigger = document.getElementById('openNavBtn');
  if (nav) {
    nav.style.height = '0%';
    nav.setAttribute('aria-hidden', 'true');
  }
  if (trigger) {
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  }
}

function syncFixedLayoutMetrics() {
  const root = document.documentElement;
  const header = document.querySelector('.header');
  const footer = document.querySelector('.footer');
  const logoSvg = document.querySelector('.logo-icon svg');
  const openNavBtn = document.getElementById('openNavBtn');

  if (logoSvg && openNavBtn) {
    const logoRect = logoSvg.getBoundingClientRect();
    const navRect = openNavBtn.getBoundingClientRect();
    if (logoRect.width > 0 && navRect.width > 0) {
      const navFontSize = parseFloat(window.getComputedStyle(openNavBtn).fontSize) || 26;
      const glyphInset = Math.max(0, (navRect.width - navFontSize * 0.58) / 2);
      const insetLeft = Math.max(8, Math.round(logoRect.left));
      const insetRight = Math.max(8, Math.round(window.innerWidth - (navRect.right - glyphInset)));
      root.style.setProperty('--filter-inset-left', `${insetLeft}px`);
      root.style.setProperty('--filter-inset-right', `${insetRight}px`);
    }
  }

  const headerRect = header ? header.getBoundingClientRect() : null;
  const headerBottom = headerRect && headerRect.height > 0 ? Math.ceil(headerRect.bottom) : 108;
  root.style.setProperty('--header-bottom', `${headerBottom}px`);
  root.style.setProperty('--cards-clip-top', `${headerBottom}px`);

  const footerRect = footer ? footer.getBoundingClientRect() : null;
  const footerOffset = footerRect && footerRect.height > 0 ? Math.ceil(footerRect.height) : 64;
  root.style.setProperty('--footer-top-offset', `${footerOffset}px`);
}

function adjustWhatsAppButton() {
  syncFixedLayoutMetrics();

  const floatButton = document.querySelector('.float');
  const footer = document.querySelector('.footer');
  const footerHeight = footer ? footer.getBoundingClientRect().height : 64;
  const viewportWidth = document.documentElement.clientWidth || window.innerWidth;

  // Find the right-most edge of the rendered project cards
  const grid = document.getElementById('portfolioGrid');
  let cardsRight = null;
  if (grid) {
    const cards = grid.querySelectorAll('.item');
    const sampleCount = Math.min(cards.length, 8);
    for (let i = 0; i < sampleCount; i += 1) {
      const r = cards[i].getBoundingClientRect();
      if (r.width > 0 && (cardsRight === null || r.right > cardsRight)) {
        cardsRight = r.right;
      }
    }
    if (cardsRight === null) {
      const gridRect = grid.getBoundingClientRect();
      if (gridRect.width > 0) {
        cardsRight = gridRect.right;
      }
    }
  }

  const floatRect = floatButton ? floatButton.getBoundingClientRect() : null;
  const floatWidth = floatRect && floatRect.width > 0 ? floatRect.width : 58;
  const floatHeight = floatRect && floatRect.height > 0 ? floatRect.height : 58;

  // Ensure we also stay clear of right-aligned footer social icons when straddling the footer edge
  const socialsWrap = document.getElementById('footerSocials');
  const socialsRect = socialsWrap ? socialsWrap.getBoundingClientRect() : null;
  const socialsRight = socialsRect && socialsRect.width > 0 ? socialsRect.right : 0;

  let gutterLeft = cardsRight !== null ? cardsRight : viewportWidth - floatWidth - 24;
  if (socialsRight > gutterLeft && viewportWidth - socialsRight >= floatWidth + 10) {
    gutterLeft = socialsRight;
  }

  const gutterCenterX = (gutterLeft + viewportWidth) / 2;

  if (floatButton) {
    // Sit vertically halfway between the body and the footer (centered on the footer top border)
    const straddleBottom = Math.max(4, Math.round(footerHeight - floatHeight / 2));
    const targetLeft = Math.max(
      8,
      Math.min(viewportWidth - floatWidth - 6, gutterCenterX - floatWidth / 2)
    );
    floatButton.style.bottom = `${straddleBottom}px`;
    floatButton.style.left = `${Math.round(targetLeft)}px`;
    floatButton.style.right = 'auto';
  }

  const adminFab = document.getElementById('adminFab');
  if (adminFab) {
    const fabWidth = adminFab.getBoundingClientRect().width || 88;
    const fabBottom = Math.round(footerHeight + floatHeight / 2 + 12);
    const fabLeft = Math.max(
      8,
      Math.min(viewportWidth - fabWidth - 8, gutterCenterX - fabWidth / 2)
    );
    adminFab.style.bottom = `${fabBottom}px`;
    adminFab.style.left = `${Math.round(fabLeft)}px`;
    adminFab.style.right = 'auto';
  }
}

function closeActiveModal(event) {
  if (event) {
    event.preventDefault();
  }
  const prevScrollY = window.scrollY;
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    if (document.querySelector('.modal:target')) {
      window.location.hash = 'close';
      history.replaceState(null, '', window.location.pathname + window.location.search);
      window.scrollTo(0, prevScrollY);
    }
  }
  if (lastFocusedBeforeModal && typeof lastFocusedBeforeModal.focus === 'function') {
    lastFocusedBeforeModal.focus();
    lastFocusedBeforeModal = null;
  }
}

const preloadedSrcSet = new Set();

function warmImageUrl(url) {
  if (!url || typeof url !== 'string' || url.startsWith('media:') || preloadedSrcSet.has(url)) return;
  preloadedSrcSet.add(url);
  const img = new Image();
  img.decoding = 'async';
  img.src = url;
}

function preloadModalImages(modalEl) {
  if (!modalEl) return;
  const imgs = Array.from(modalEl.querySelectorAll('.slider-container img'));
  imgs.forEach((img, idx) => {
    if (idx < 3) {
      img.loading = 'eager';
    }
    const src = img.dataset.preloadSrc || img.currentSrc || img.getAttribute('src');
    if (src) {
      warmImageUrl(src);
    }
  });

  // Also preload the adjacent next project's cover + first slide for instant switching
  const list = Array.isArray(window.__jlpVisibleModals) ? window.__jlpVisibleModals : [];
  if (list.length > 1) {
    const curIdx = list.findIndex((item) => item.modalId === modalEl.id);
    if (curIdx !== -1) {
      const nextItem = list[(curIdx + 1) % list.length];
      if (nextItem) {
        warmImageUrl(nextItem.coverImage);
        warmImageUrl(nextItem.firstImage);
      }
    }
  }
}

function openProjectModal(modalId) {
  if (!modalId) return;
  const targetModal = document.getElementById(modalId);
  if (!targetModal) return;
  const prevScrollY = window.scrollY;

  // Replace current hash cleanly so Prev/Next browsing doesn't bloat browser Back history
  if (window.location.hash !== `#${modalId}`) {
    window.location.replace(`#${modalId}`);
  }
  window.scrollTo(0, prevScrollY);

  const sliderContainer = targetModal.querySelector('.slider-container');
  if (sliderContainer) {
    sliderContainer.scrollLeft = 0;
  }
  const infoPanel = targetModal.querySelector('.modal-info-panel');
  if (infoPanel) {
    infoPanel.scrollTop = 0;
  }

  preloadModalImages(targetModal);
  const heading = targetModal.querySelector('h2');
  if (heading) {
    announceStatus(heading.textContent || '');
  }
}

window.openNav = openNav;
window.closeNav = closeNav;
window.toggleDarkMode = toggleDarkMode;
window.toggleLanguage = toggleLanguage;
window.getCurrentLang = getCurrentLang;
window.syncFixedLayoutMetrics = syncFixedLayoutMetrics;
window.adjustWhatsAppButton = adjustWhatsAppButton;
window.closeActiveModal = closeActiveModal;
window.openProjectModal = openProjectModal;
window.preloadModalImages = preloadModalImages;
window.announceStatus = announceStatus;
window.openLightbox = openLightbox;
window.closeLightbox = closeLightbox;

function scheduleAdjustWhatsApp() {
  adjustWhatsAppButton();
  requestAnimationFrame(adjustWhatsAppButton);
}

document.addEventListener('DOMContentLoaded', () => {
  syncLanguageUI(getCurrentLang());

  const langBtn = document.getElementById('langToggle');
  if (langBtn) {
    langBtn.addEventListener('click', toggleLanguage);
  }

  const toggleBtn = document.getElementById('darkModeToggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleDarkMode);
  }

  const brandLink = document.getElementById('siteBrandLink');
  if (brandLink) {
    brandLink.addEventListener('click', (event) => {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  const lightboxCloseBtn = document.getElementById('lightboxCloseBtn');
  if (lightboxCloseBtn) {
    lightboxCloseBtn.addEventListener('click', closeLightbox);
  }
  const lightboxPrevBtn = document.getElementById('lightboxPrevBtn');
  if (lightboxPrevBtn) {
    lightboxPrevBtn.addEventListener('click', () => stepLightbox(-1));
  }
  const lightboxNextBtn = document.getElementById('lightboxNextBtn');
  if (lightboxNextBtn) {
    lightboxNextBtn.addEventListener('click', () => stepLightbox(1));
  }
  const lightboxOverlay = document.getElementById('imageLightbox');
  if (lightboxOverlay) {
    lightboxOverlay.addEventListener('click', (event) => {
      if (event.target === lightboxOverlay || event.target.classList.contains('lightbox-stage')) {
        closeLightbox();
      }
    });
  }

  if (typeof ResizeObserver === 'function') {
    const layoutObserver = new ResizeObserver(() => {
      scheduleAdjustWhatsApp();
    });
    ['.header', '#portfolioFilters', '.footer'].forEach((selector) => {
      const el = document.querySelector(selector);
      if (el) layoutObserver.observe(el);
    });
  }

  scheduleAdjustWhatsApp();

  // Event delegation for dynamically rendered project cards, modals, share button & photo zoom
  document.addEventListener('click', (event) => {
    const cardLink = event.target.closest('a.item[href^="#modal-"]');
    if (cardLink) {
      lastFocusedBeforeModal = cardLink;
      return;
    }

    const navProjectBtn = event.target.closest('.modal-project-nav-btn[data-target-modal]');
    if (navProjectBtn) {
      event.preventDefault();
      openProjectModal(navProjectBtn.dataset.targetModal);
      return;
    }

    const shareBtn = event.target.closest('.modal-share-btn');
    if (shareBtn) {
      copyProjectLink(shareBtn);
      return;
    }

    const closeLink = event.target.closest('.modal-close-anchor[href="#"], .modal-contenido > .swiffy-slider > a[href="#"]');
    if (closeLink) {
      closeActiveModal(event);
      return;
    }

    const modalImg = event.target.closest('.modal-contenido .slider-container img');
    if (modalImg) {
      const modal = modalImg.closest('.modal');
      const allImgs = Array.from(modal.querySelectorAll('.slider-container img'));
      const items = allImgs
        .map((img) => ({ src: img.currentSrc || img.src, alt: img.alt }))
        .filter((it) => Boolean(it.src));
      const clickedIdx = Math.max(0, allImgs.indexOf(modalImg));
      const heading = modal.querySelector('h2');
      openLightbox(items, clickedIdx, heading ? heading.textContent : '');
      return;
    }

    if (event.target.classList && event.target.classList.contains('modal')) {
      closeActiveModal(event);
    }
  });

  // Focus modal close button & preload gallery slides when opening a project modal via hash
  const syncActiveModal = () => {
    const activeModal = document.querySelector('.modal:target');
    if (activeModal) {
      preloadModalImages(activeModal);
      const closeAnchor = activeModal.querySelector('.modal-close-anchor[href="#"], .modal-contenido > .swiffy-slider > a[href="#"]');
      if (closeAnchor) {
        window.setTimeout(() => closeAnchor.focus(), 60);
      }
    }
  };
  window.addEventListener('hashchange', syncActiveModal);
  syncActiveModal();

  // Keyboard navigation: Lightbox arrows, Shift+Arrow project switch & Escape layering
  document.addEventListener('keydown', (event) => {
    const lightbox = document.getElementById('imageLightbox');
    if (lightbox && !lightbox.hidden) {
      if (event.key === 'Escape') {
        closeLightbox();
        return;
      }
      if (event.key === 'ArrowLeft') {
        stepLightbox(-1);
        return;
      }
      if (event.key === 'ArrowRight') {
        stepLightbox(1);
        return;
      }
      return;
    }

    const activeModal = document.querySelector('.modal:target');
    if (activeModal && event.shiftKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      const targetBtn = activeModal.querySelector(
        event.key === 'ArrowLeft' ? '.modal-project-nav-btn.is-prev' : '.modal-project-nav-btn.is-next'
      );
      if (targetBtn && targetBtn.dataset.targetModal) {
        event.preventDefault();
        openProjectModal(targetBtn.dataset.targetModal);
      }
      return;
    }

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
    if (activeModal) {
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
