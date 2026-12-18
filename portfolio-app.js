import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  writeBatch,
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';
import { DEFAULT_SITE_CONFIG, DEFAULT_PROJECTS } from './default-data.js';
import { SITE_TRANSLATIONS, PROJECT_TRANSLATIONS } from './i18n.js';

const BOOTSTRAPPED_ADMIN_EMAIL = 'chk.003@gmail.com';
const DEFAULT_PROJECTS_BY_ID = new Map(DEFAULT_PROJECTS.map((p) => [p.id, p]));
const FIXED_SOCIAL_URLS = [
  'https://youtube.com/@invisiblepixelstudio',
  'https://www.etsy.com/es/shop/InvisiblePixelStudio',
  'https://www.instagram.com/invisiblepixelstudio?evlk=b3B3aWRxMTFueXRq',
  'https://x.com/InviPixelSt',
  'https://www.tiktok.com/@ivisiblepixelstudio'
];

function getActiveLang() {
  return document.documentElement.lang === 'es' ? 'es' : 'en';
}

function getLocalizedSiteConfig(cfg, lang) {
  const dict = SITE_TRANSLATIONS[lang] || SITE_TRANSLATIONS.en;
  const firstPara = Array.isArray(cfg.aboutParagraphs) && cfg.aboutParagraphs[0]
    ? String(cfg.aboutParagraphs[0]).toLowerCase()
    : '';
  const isDefaultAbout =
    !firstPara ||
    (firstPara.includes('welcome to my portfolio') && firstPara.includes('javier alejandro')) ||
    (firstPara.includes('bienvenido a mi portafolio') && firstPara.includes('javier alejandro')) ||
    cfg.aboutParagraphs[0] === DEFAULT_SITE_CONFIG.aboutParagraphs[0];
  const isDefaultSubtitle =
    !cfg.subtitle ||
    cfg.subtitle.trim().toLowerCase() === 'art direction & display strategy' ||
    cfg.subtitle.trim().toLowerCase().startsWith('dirección de arte');
  const isDefaultHighlight =
    !cfg.brandHighlight ||
    cfg.brandHighlight.trim().toUpperCase() === 'PORTFOLIO' ||
    cfg.brandHighlight.trim().toUpperCase() === 'PORTAFOLIO';
  const isDefaultHeading =
    !cfg.aboutHeading ||
    cfg.aboutHeading.trim().toLowerCase() === 'hello!' ||
    cfg.aboutHeading.trim().toLowerCase() === '¡hola!';
  const isDefaultCopyright =
    !cfg.copyrightText ||
    cfg.copyrightText.toLowerCase().includes('all copyrights are reserved') ||
    cfg.copyrightText.toLowerCase().includes('all rights reserved to javier') ||
    cfg.copyrightText.toLowerCase().includes('todos los derechos reservados');

  return {
    ...cfg,
    brandHighlight: isDefaultHighlight ? dict.brandHighlight : cfg.brandHighlight,
    subtitle: isDefaultSubtitle ? dict.subtitle : cfg.subtitle,
    aboutHeading: isDefaultHeading ? dict.aboutHeading : cfg.aboutHeading,
    aboutParagraphs: isDefaultAbout ? dict.aboutParagraphs : cfg.aboutParagraphs,
    copyrightText: isDefaultCopyright ? dict.copyrightText : cfg.copyrightText
  };
}

function sortProjects(list) {
  return [...list].sort((a, b) => {
    const featDiff = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    if (featDiff !== 0) return featDiff;
    return (Number(a.order) || 0) - (Number(b.order) || 0);
  });
}

function getLocalizedProject(proj, lang) {
  const tr = PROJECT_TRANSLATIONS[proj.id];
  const baseDefault = DEFAULT_PROJECTS_BY_ID.get(proj.id);

  // Helper: preserve any custom value saved by Javier in Firestore, only localizing untouched defaults
  const pickField = (field, targetLang) => {
    const rawVal = typeof proj[field] === 'string' ? proj[field] : '';
    const defaultVal = baseDefault && typeof baseDefault[field] === 'string' ? baseDefault[field] : '';
    const translated = tr && tr[targetLang] && typeof tr[targetLang][field] === 'string' ? tr[targetLang][field] : '';

    if (field === 'role' || field === 'channel' || field === 'impact') {
      if (rawVal && rawVal !== defaultVal) return rawVal;
      return translated || rawVal || defaultVal;
    }

    if (targetLang === 'es') {
      if (rawVal && baseDefault && rawVal !== defaultVal) return rawVal;
      return translated || rawVal;
    }

    if (!baseDefault || rawVal === defaultVal) {
      return translated || rawVal;
    }
    return rawVal;
  };

  if (!tr) return proj;

  if (lang === 'es' && tr.es) {
    return {
      ...proj,
      cardTitle: pickField('cardTitle', 'es'),
      modalTitle: pickField('modalTitle', 'es'),
      caption: pickField('caption', 'es'),
      description: pickField('description', 'es'),
      locationYear: pickField('locationYear', 'es'),
      role: pickField('role', 'es'),
      channel: pickField('channel', 'es'),
      impact: pickField('impact', 'es')
    };
  }

  if (lang === 'en' && tr.en) {
    return {
      ...proj,
      cardTitle: pickField('cardTitle', 'en'),
      modalTitle: pickField('modalTitle', 'en'),
      caption: pickField('caption', 'en'),
      description: pickField('description', 'en'),
      locationYear: pickField('locationYear', 'en'),
      role: pickField('role', 'en'),
      channel: pickField('channel', 'en'),
      impact: pickField('impact', 'en')
    };
  }

  return proj;
}

// Verbatim Blueprint Validation Constants (synced with firebase-blueprint.json & firestore.rules)
const LIMITS = {
  brandName: 80,
  brandHighlight: 80,
  subtitle: 120,
  aboutHeading: 80,
  aboutParagraphMax: 1500,
  aboutParagraphsCount: 10,
  contactEmail: 120,
  whatsappPhone: 30,
  whatsappMessage: 200,
  socialUrl: 300,
  cvUrl: 500,
  copyrightText: 150,
  copyrightHighlight: 60,
  cardTitle: 120,
  modalTitle: 160,
  caption: 160,
  description: 2500,
  locationYear: 140,
  role: 140,
  channel: 160,
  impact: 320,
  imageRef: 500,
  imagesMax: 24,
  mediaDataUrlMax: 400000,
  mediaFileNameMax: 160
};

const PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^[0-9+\-\s]+$/,
  httpsUrl: /^https:\/\/.*$/,
  cvUrl: /^(|https:\/\/[^\s]+|[a-zA-Z0-9_\-.]+\.pdf)$/,
  imageRef: /^(https:\/\/[^\s]+|media:[a-zA-Z0-9_\-]{1,128}|[a-zA-Z0-9_\-.]+\.(jpg|jpeg|png|webp|svg|gif|JPG|JPEG|PNG|WEBP))$/,
  mediaDataUrl: /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/
};

const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
});

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

const state = {
  authReady: false,
  user: null,
  isAdmin: false,
  hasCloudSite: false,
  hasCloudProjects: false,
  siteConfig: { ...DEFAULT_SITE_CONFIG },
  projects: DEFAULT_PROJECTS.map((p) => ({ ...p, images: [...p.images] })),
  activeCategory: 'all',
  adminOpen: false,
  activeTab: 'projects',
  editingProjectId: null, // null = list view, '__new__' = new project, string = project id
  draftProject: null,
  pendingDeleteId: null,
  busy: false,
  mediaCache: new Map()
};

// --- Structured Firestore Error Handler (Mandatory) ---
function handleFirestoreError(error, operationType, path) {
  const currentUser = auth ? auth.currentUser : null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function getFriendlyErrorMessage(error) {
  const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
  const raw = `${code} ${error instanceof Error ? error.message : String(error)}`;
  if (raw.includes('unauthorized-domain')) {
    const host = window.location.hostname || 'este dominio';
    return `El dominio "${host}" aún no está autorizado en Firebase. Agrégalo en Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (raw.includes('popup-blocked')) {
    return 'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes para este sitio e intenta nuevamente.';
  }
  if (raw.includes('cancelled-popup-request')) {
    return 'Ya hay una ventana de inicio de sesión abierta. Complétala o intenta nuevamente.';
  }
  if (raw.includes('network-request-failed')) {
    return 'Error de conexión con Firebase. Verifica tu conexión a internet e intenta nuevamente.';
  }
  if (raw.includes('Quota exceeded') || raw.includes('RESOURCE_EXHAUSTED')) {
    return 'Se alcanzó la cuota diaria gratuita de Firestore. Intenta nuevamente mañana o revisa tu plan en Firebase Console.';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('PERMISSION_DENIED')) {
    return 'Permisos insuficientes. Verifica haber iniciado sesión con tu cuenta de administrador verificada.';
  }
  if (raw.includes('popup-closed-by-user')) {
    return 'Se cerró la ventana de inicio de sesión antes de completar el acceso.';
  }
  return 'Ocurrió un error al comunicarse con Firebase. Revisa los datos e intenta nuevamente.';
}

// --- Safe Media Resolution (`media:<id>` -> dataUrl cached in memory) ---
async function resolveImageSrc(ref) {
  if (!ref || typeof ref !== 'string') return '';
  if (!ref.startsWith('media:')) return ref;
  const mediaId = ref.slice('media:'.length);
  if (state.mediaCache.has(mediaId)) {
    return state.mediaCache.get(mediaId);
  }
  if (!db) return '';
  const mediaPath = `media/${mediaId}`;
  try {
    const snap = await getDoc(doc(db, 'media', mediaId));
    if (snap.exists()) {
      const dataUrl = snap.data().dataUrl || '';
      state.mediaCache.set(mediaId, dataUrl);
      return dataUrl;
    }
  } catch (error) {
    try {
      handleFirestoreError(error, OperationType.GET, mediaPath);
    } catch {
      // Keep portfolio UI resilient even if a single media doc is missing
    }
  }
  return '';
}

function markCardLoaded(el, src) {
  if (!src) {
    el.classList.remove('is-img-loading');
    el.classList.add('is-img-loaded');
    return;
  }
  el.style.backgroundImage = `url("${src.replace(/"/g, '\\"')}")`;
  if (!el.classList.contains('item')) return;

  const probe = new Image();
  const finish = () => {
    el.classList.remove('is-img-loading');
    el.classList.add('is-img-loaded');
  };
  probe.onload = finish;
  probe.onerror = finish;
  probe.src = src;
  if (probe.complete) {
    finish();
  }
}

function applyResolvedBackground(el, imageRef) {
  if (!imageRef) return;
  if (el.classList.contains('item')) {
    el.classList.add('is-img-loading');
  }
  if (!imageRef.startsWith('media:')) {
    markCardLoaded(el, imageRef);
    return;
  }
  resolveImageSrc(imageRef).then((src) => {
    markCardLoaded(el, src);
  });
}

function attachImgFadeIn(imgEl) {
  if (!imgEl || !imgEl.classList.contains('fade-img')) return;
  const reveal = () => {
    imgEl.classList.add('is-loaded');
  };
  imgEl.addEventListener('load', reveal, { once: true });
  imgEl.addEventListener('error', reveal, { once: true });
  if (imgEl.complete && imgEl.naturalWidth > 0) {
    reveal();
  }
}

function applyResolvedImg(imgEl, imageRef) {
  if (!imageRef) return;
  if (!imageRef.startsWith('media:')) {
    imgEl.src = imageRef;
    attachImgFadeIn(imgEl);
    return;
  }
  resolveImageSrc(imageRef).then((src) => {
    if (src) {
      imgEl.src = src;
      attachImgFadeIn(imgEl);
    } else if (imgEl.classList.contains('fade-img')) {
      imgEl.classList.add('is-loaded');
    }
  });
}

// --- Public Portfolio DOM Rendering (Safe DOM APIs, Zero raw innerHTML for user content) ---
function appendMultilineText(container, text) {
  const lines = String(text || '').split('\n');
  lines.forEach((line, idx) => {
    if (idx > 0) {
      container.appendChild(document.createElement('br'));
    }
    container.appendChild(document.createTextNode(line));
  });
}

function renderSiteConfig() {
  const lang = getActiveLang();
  const dict = SITE_TRANSLATIONS[lang] || SITE_TRANSLATIONS.en;
  const cfg = getLocalizedSiteConfig(state.siteConfig, lang);

  const skipLinkEl = document.getElementById('skipLink');
  if (skipLinkEl) skipLinkEl.textContent = dict.skipLink;

  const openNavBtn = document.getElementById('openNavBtn');
  if (openNavBtn) openNavBtn.setAttribute('aria-label', dict.openMenuLabel);

  const closeNavBtn = document.getElementById('closeNavBtn');
  if (closeNavBtn) closeNavBtn.setAttribute('aria-label', dict.closeMenuLabel);

  const brandLinkEl = document.getElementById('siteBrandLink');
  if (brandLinkEl) {
    brandLinkEl.textContent = '';
    brandLinkEl.appendChild(document.createTextNode(`${cfg.brandName} `));
    const strongHighlight = document.createElement('strong');
    strongHighlight.textContent = cfg.brandHighlight;
    brandLinkEl.appendChild(strongHighlight);
    brandLinkEl.appendChild(document.createElement('br'));
    const subDiv = document.createElement('div');
    const subStrong = document.createElement('strong');
    subStrong.textContent = cfg.subtitle;
    subDiv.appendChild(subStrong);
    brandLinkEl.appendChild(subDiv);
  }

  const aboutHeadingEl = document.getElementById('aboutHeading');
  const aboutBodyEl = document.getElementById('aboutBody');
  if (aboutHeadingEl) aboutHeadingEl.textContent = cfg.aboutHeading;
  if (aboutBodyEl) {
    aboutBodyEl.textContent = '';
    const paragraphs = Array.isArray(cfg.aboutParagraphs) ? cfg.aboutParagraphs : [];
    paragraphs.forEach((para, idx) => {
      if (idx > 0) {
        aboutBodyEl.appendChild(document.createElement('br'));
        aboutBodyEl.appendChild(document.createElement('br'));
      }
      aboutBodyEl.appendChild(document.createTextNode(para));
    });
    if (cfg.contactEmail) {
      aboutBodyEl.appendChild(document.createElement('br'));
      aboutBodyEl.appendChild(document.createElement('br'));
      const strongEmail = document.createElement('strong');
      strongEmail.textContent = cfg.contactEmail;
      aboutBodyEl.appendChild(strongEmail);
    }
  }

  const whatsappEl = document.getElementById('whatsappLink');
  if (whatsappEl) {
    const cleanDigits = String(cfg.whatsappPhone || '').replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(cfg.whatsappMessage || '');
    whatsappEl.href = `https://api.whatsapp.com/send?phone=${cleanDigits}&text=${msg}`;
    whatsappEl.setAttribute('aria-label', dict.whatsappLabel);
  }

  const linkedinEl = document.getElementById('linkedinLink');
  if (linkedinEl) {
    if (cfg.linkedinUrl) {
      linkedinEl.href = cfg.linkedinUrl;
      linkedinEl.style.display = '';
    } else {
      linkedinEl.style.display = 'none';
    }
  }

  const cvLinkEl = document.getElementById('cvDownloadLink');
  const cvLabelEl = document.getElementById('cvDownloadLabel');
  if (cvLinkEl) {
    const customCv = String(cfg.cvUrl || '').trim();
    cvLinkEl.href = customCv || `cv.html?lang=${lang}`;
    cvLinkEl.setAttribute('aria-label', dict.cvDownloadAria);
  }
  if (cvLabelEl) {
    cvLabelEl.textContent = dict.cvDownloadBtn;
  }

  const footerEl = document.getElementById('footerCopyright');
  if (footerEl) {
    footerEl.textContent = '';
    footerEl.appendChild(document.createTextNode(`${cfg.copyrightText} `));
    const strongHighlight = document.createElement('strong');
    strongHighlight.textContent = cfg.copyrightHighlight;
    footerEl.appendChild(strongHighlight);
  }

  if (typeof window.adjustWhatsAppButton === 'function') {
    window.adjustWhatsAppButton();
  }
}

function updatePortfolioStructuredData(visibleProjects) {
  const scriptEl = document.getElementById('portfolioJsonLd');
  if (!scriptEl) return;

  const baseUrl = 'https://chkarte.github.io/';
  const cfg = state.siteConfig || DEFAULT_SITE_CONFIG;
  const sameAs = [cfg.linkedinUrl, ...FIXED_SOCIAL_URLS].filter(Boolean);

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${baseUrl}#person`,
        name: 'Javier Alejandro López',
        alternateName: ['Javier López', 'CHK'],
        jobTitle: 'Trade Marketing Lead & Senior Retail Art Director (Display Strategy, Sell-Out & Visual Merchandising)',
        description:
          'Trade Marketing Leader and Senior Art Director based in Santiago, Chile, specializing in Sell-Out & Sell-In Growth, Display Strategy, Retail Design, Visual Merchandising, Shopper Marketing, POS/POP Execution, and Brand Experiences for global brands including Sony.',
        url: baseUrl,
        image: `${baseUrl}sskennedy-color.jpg`,
        email: cfg.contactEmail ? `mailto:${cfg.contactEmail}` : 'mailto:chk.003@gmail.com',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Santiago',
          addressRegion: 'Región Metropolitana',
          addressCountry: 'CL'
        },
        sameAs,
        knowsLanguage: ['es', 'en'],
        knowsAbout: [
          'Trade Marketing',
          'Jefatura de Trade Marketing',
          'Trade Marketing Management',
          'Sell-Out',
          'Sell-In',
          'Shopper Marketing',
          'Retail Marketing',
          'Point of Sale Execution (PDV / POS / POP)',
          'Display Strategy',
          'Visual Merchandising',
          'Share of Shelf',
          'Category Management',
          'Go-to-Market (GTM)',
          'Planogramación',
          'Retail Design',
          'Brand Experience',
          'Art Direction',
          'Creative Direction',
          'Graphic Design',
          'Illustration'
        ]
      },
      {
        '@type': 'ProfilePage',
        '@id': `${baseUrl}#profilepage`,
        url: baseUrl,
        name: 'Javier López – Art Direction, Display & Retail Design Portfolio',
        description:
          'Curated portfolio featuring Retail Store Redesigns, Interactive Product Displays, Visual Merchandising, Branding, Graphic Design, and Illustrations by Javier Alejandro López.',
        inLanguage: ['en', 'es'],
        mainEntity: { '@id': `${baseUrl}#person` }
      },
      {
        '@type': 'ItemList',
        '@id': `${baseUrl}#projects`,
        name: 'Selected Art Direction, Retail Display & Visual Merchandising Projects',
        numberOfItems: visibleProjects.length,
        itemListElement: visibleProjects.slice(0, 40).map((proj, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          item: {
            '@type': 'CreativeWork',
            name: proj.modalTitle,
            description: proj.description,
            keywords: proj.caption,
            url: `${baseUrl}#modal-${proj.id}`,
            creator: { '@id': `${baseUrl}#person` }
          }
        }))
      }
    ]
  };

  scriptEl.textContent = JSON.stringify(structuredData);
}

function getProjectCategories(proj) {
  const hay = `${proj.caption || ''} ${proj.modalTitle || ''}`.toLowerCase();
  const cats = new Set();

  if (
    hay.includes('display') ||
    hay.includes('visual merchandising') ||
    hay.includes('retail') ||
    hay.includes('project direction') ||
    hay.includes('dirección de proyecto') ||
    hay.includes('sony store') ||
    hay.includes('exhibi')
  ) {
    cats.add('retail');
  }

  if (
    hay.includes('illustration') ||
    hay.includes('ilustración') ||
    hay.includes('character') ||
    hay.includes('experimental') ||
    hay.includes('personal') ||
    hay.includes('art') && hay.includes('illustr')
  ) {
    cats.add('illustration');
  }

  if (
    hay.includes('graphic') ||
    hay.includes('gráfico') ||
    hay.includes('branding') ||
    hay.includes('editorial') ||
    hay.includes('web') ||
    hay.includes('social') ||
    hay.includes('redes') ||
    hay.includes('packaging') ||
    hay.includes('campañ') ||
    hay.includes('campaign') ||
    cats.size === 0
  ) {
    cats.add('branding');
  }

  return cats;
}

function renderCategoryFilters(allSortedProjects, dict) {
  const filtersEl = document.getElementById('portfolioFilters');
  if (!filtersEl) return;

  filtersEl.setAttribute('aria-label', dict.filterAriaLabel);
  filtersEl.textContent = '';

  const categories = ['all', 'retail', 'branding', 'illustration'];
  const counts = { all: allSortedProjects.length, retail: 0, branding: 0, illustration: 0 };

  allSortedProjects.forEach((p) => {
    const cats = getProjectCategories(p);
    if (cats.has('retail')) counts.retail += 1;
    if (cats.has('branding')) counts.branding += 1;
    if (cats.has('illustration')) counts.illustration += 1;
  });

  categories.forEach((catKey) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `filter-tab${state.activeCategory === catKey ? ' is-active' : ''}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', state.activeCategory === catKey ? 'true' : 'false');

    const fullSpan = document.createElement('span');
    fullSpan.className = 'filter-label-full';
    fullSpan.textContent = dict.filters[catKey] || catKey;
    btn.appendChild(fullSpan);

    const shortSpan = document.createElement('span');
    shortSpan.className = 'filter-label-short';
    shortSpan.setAttribute('aria-hidden', 'true');
    shortSpan.textContent = (dict.filtersShort && dict.filtersShort[catKey]) || dict.filters[catKey] || catKey;
    btn.appendChild(shortSpan);

    const countSpan = document.createElement('span');
    countSpan.className = 'filter-tab-count';
    countSpan.textContent = `${counts[catKey]}`;
    btn.appendChild(countSpan);

    btn.addEventListener('click', () => {
      const nextCat = state.activeCategory === catKey && catKey !== 'all' ? 'all' : catKey;
      if (state.activeCategory === nextCat) return;
      state.activeCategory = nextCat;
      renderPortfolioProjects();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (typeof window.announceStatus === 'function') {
        window.announceStatus(`${dict.filters[nextCat]}: ${counts[nextCat]}`);
      }
    });

    filtersEl.appendChild(btn);
  });

  if (typeof window.syncFixedLayoutMetrics === 'function') {
    window.syncFixedLayoutMetrics();
    requestAnimationFrame(window.syncFixedLayoutMetrics);
  }
}

function renderPortfolioProjects() {
  const grid = document.getElementById('portfolioGrid');
  if (!grid) return;

  const modalsContainer = document.getElementById('portfolioModals') || grid;
  const lang = getActiveLang();
  const dict = SITE_TRANSLATIONS[lang] || SITE_TRANSLATIONS.en;

  const sorted = sortProjects(state.projects.filter((p) => state.isAdmin || p.visible !== false));

  renderCategoryFilters(sorted, dict);

  grid.textContent = '';
  if (modalsContainer !== grid) {
    modalsContainer.textContent = '';
  }

  const localizedSorted = sorted.map((rawProj) => ({
    raw: rawProj,
    proj: getLocalizedProject(rawProj, lang),
    matchesCategory: state.activeCategory === 'all' || getProjectCategories(rawProj).has(state.activeCategory)
  }));

  const filteredNavItems = localizedSorted.filter((entry) => entry.matchesCategory);
  const allNavItems = localizedSorted;

  // Expose ordered modal metadata for script.js keyboard & preloading helpers
  window.__jlpVisibleModals = (filteredNavItems.length > 0 ? filteredNavItems : allNavItems).map((entry) => ({
    modalId: `modal-${entry.proj.id}`,
    title: entry.proj.modalTitle,
    coverImage: entry.proj.coverImage,
    firstImage: Array.isArray(entry.proj.images) && entry.proj.images[0] ? entry.proj.images[0] : entry.proj.coverImage
  }));

  const cardsFragment = document.createDocumentFragment();
  const modalsFragment = document.createDocumentFragment();
  const localizedPublicProjects = [];
  let visibleCardCount = 0;

  localizedSorted.forEach(({ proj, matchesCategory }) => {
    if (proj.visible !== false) {
      localizedPublicProjects.push(proj);
    }

    const modalId = `modal-${proj.id}`;
    const titleId = `${modalId}-title`;
    const metaSuffix = proj.locationYear ? ` (${proj.locationYear})` : '';

    // 1. Project Square Card (only append to grid if matches active category filter)
    if (matchesCategory) {
      visibleCardCount += 1;
      const card = document.createElement('a');
      card.href = `#${modalId}`;
      card.className = proj.visible === false ? 'item is-hidden-draft' : 'item';
      card.dataset.projectId = proj.id;
      card.setAttribute('role', 'listitem');
      card.setAttribute('aria-label', `${dict.viewProjectPrefix}: ${proj.modalTitle} — ${proj.caption}${metaSuffix}`);
      applyResolvedBackground(card, proj.coverImage);

      appendMultilineText(card, proj.cardTitle);

      if (proj.visible === false && state.isAdmin) {
        const badge = document.createElement('span');
        badge.className = 'item-draft-badge';
        badge.textContent = dict.draftBadge;
        card.appendChild(badge);
      }

      const caption = document.createElement('p');
      caption.className = 'caption';
      caption.textContent = proj.caption;
      card.appendChild(caption);

      cardsFragment.appendChild(card);
    }

    // 2. Project Detail Modal (Always rendered outside <main> so shared direct links work in any filter)
    const modal = document.createElement('div');
    modal.id = modalId;
    modal.className = 'modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', titleId);

    const content = document.createElement('div');
    content.className = 'modal-contenido';

    const slider = document.createElement('div');
    slider.className =
      'swiffy-slider slider-item-ratio-3x4 slider-item-nogap slider-item-nosnap slider-nav-dark slider-nav-visible slider-nav-page slider-indicators-square slider-indicators-dark slider-indicators-outside slider-indicators-highlight slider-indicators-sm';
    slider.style.setProperty('--swiffy-slider-nav-light', 'b');

    // Header bar: Title + Share Link + Close X (zero collision!)
    const headerBar = document.createElement('div');
    headerBar.className = 'modal-header-bar';

    const heading = document.createElement('h2');
    heading.id = titleId;
    heading.textContent = proj.modalTitle;

    const headerActions = document.createElement('div');
    headerActions.className = 'modal-header-actions';

    const shareBtn = document.createElement('button');
    shareBtn.type = 'button';
    shareBtn.className = 'modal-share-btn';
    shareBtn.dataset.modalId = modalId;
    shareBtn.dataset.defaultLabel = dict.copyLink;
    shareBtn.dataset.copiedLabel = dict.linkCopied;
    shareBtn.setAttribute('aria-label', dict.copyLinkAria(proj.modalTitle));

    const shareIcon = document.createElement('i');
    shareIcon.className = 'fa fa-link';
    shareIcon.setAttribute('aria-hidden', 'true');
    const shareLabel = document.createElement('span');
    shareLabel.className = 'modal-share-label';
    shareLabel.textContent = dict.copyLink;
    shareBtn.append(shareIcon, shareLabel);

    const closeLink = document.createElement('a');
    closeLink.href = '#';
    closeLink.className = 'modal-close-anchor';
    closeLink.setAttribute('aria-label', `${dict.closeProjectPrefix} ${proj.modalTitle}`);
    closeLink.textContent = '\u00d7';

    headerActions.append(shareBtn, closeLink);
    headerBar.append(heading, headerActions);

    // Body grid: vertical stack on Portrait/Desktop, 2-column split on Short Landscape
    const bodyGrid = document.createElement('div');
    bodyGrid.className = 'modal-body-grid';

    const galleryStage = document.createElement('div');
    galleryStage.className = 'modal-gallery-stage';

    const ul = document.createElement('ul');
    ul.className = 'slider-container';
    ul.setAttribute('aria-label', dict.galleryLabel(proj.modalTitle));

    const gallery = Array.isArray(proj.images) && proj.images.length > 0 ? proj.images : [proj.coverImage];
    gallery.forEach((imgRef, idx) => {
      const li = document.createElement('li');
      const img = document.createElement('img');
      img.className = 'fade-img';
      img.alt = dict.imageAlt(proj.modalTitle, proj.caption, proj.locationYear, idx + 1, gallery.length);
      img.title = dict.zoomHint;
      img.loading = 'lazy';
      img.decoding = 'async';
      if (typeof imgRef === 'string' && !imgRef.startsWith('media:')) {
        img.dataset.preloadSrc = imgRef;
      }
      applyResolvedImg(img, imgRef);
      li.appendChild(img);
      ul.appendChild(li);
    });

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'slider-nav';
    prevBtn.setAttribute('aria-label', `${dict.prevImagePrefix} ${proj.modalTitle}`);

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'slider-nav slider-nav-next';
    nextBtn.setAttribute('aria-label', `${dict.nextImagePrefix} ${proj.modalTitle}`);

    const indicators = document.createElement('div');
    indicators.className = 'slider-indicators';
    const dotCount = Math.min(Math.max(gallery.length, 1), 12);
    for (let i = 0; i < dotCount; i += 1) {
      const dot = document.createElement('button');
      dot.type = 'button';
      if (i === 0) dot.className = 'active';
      dot.setAttribute('aria-label', dict.slideLabel(i + 1, proj.modalTitle));
      indicators.appendChild(dot);
    }

    galleryStage.append(ul, prevBtn, nextBtn, indicators);

    const infoPanel = document.createElement('div');
    infoPanel.className = 'modal-info-panel';

    // Optional Trade Marketing Case-Study / KPI Strip
    const kpiEntries = [
      { label: dict.kpiRole, value: String(proj.role || '').trim(), wide: false },
      { label: dict.kpiChannel, value: String(proj.channel || '').trim(), wide: false },
      { label: dict.kpiImpact, value: String(proj.impact || '').trim(), wide: true }
    ].filter((item) => Boolean(item.value));

    if (kpiEntries.length > 0) {
      const kpiStrip = document.createElement('dl');
      kpiStrip.className = 'modal-kpi-strip';
      kpiEntries.forEach((entry) => {
        const cell = document.createElement('div');
        cell.className = entry.wide ? 'modal-kpi-cell is-impact' : 'modal-kpi-cell';
        const dt = document.createElement('dt');
        dt.className = 'modal-kpi-label';
        dt.textContent = entry.label;
        const dd = document.createElement('dd');
        dd.className = 'modal-kpi-value';
        dd.textContent = entry.value;
        cell.append(dt, dd);
        kpiStrip.appendChild(cell);
      });
      infoPanel.appendChild(kpiStrip);
    }

    const descP = document.createElement('p');
    appendMultilineText(descP, proj.description);
    if (proj.locationYear) {
      descP.appendChild(document.createElement('br'));
      descP.appendChild(document.createElement('br'));
      const locStrong = document.createElement('strong');
      locStrong.textContent = proj.locationYear;
      descP.appendChild(locStrong);
    }

    const zoomHint = document.createElement('div');
    zoomHint.className = 'modal-zoom-hint';
    const zoomIcon = document.createElement('i');
    zoomIcon.className = 'fa fa-search-plus';
    zoomIcon.setAttribute('aria-hidden', 'true');
    zoomHint.append(zoomIcon, document.createTextNode(dict.zoomHint));

    infoPanel.append(descP, zoomHint);
    bodyGrid.append(galleryStage, infoPanel);

    slider.append(headerBar, bodyGrid);

    // Bottom Prev / Next Project Navigation Bar (respects active category filter)
    const navPool = matchesCategory && filteredNavItems.length > 1 ? filteredNavItems : allNavItems;
    const currentNavIdx = navPool.findIndex((entry) => entry.proj.id === proj.id);
    if (navPool.length > 1 && currentNavIdx !== -1) {
      const prevEntry = navPool[(currentNavIdx - 1 + navPool.length) % navPool.length].proj;
      const nextEntry = navPool[(currentNavIdx + 1) % navPool.length].proj;

      const projectNav = document.createElement('nav');
      projectNav.className = 'modal-project-nav';
      projectNav.setAttribute('aria-label', dict.projectNavAria);

      const prevProjBtn = document.createElement('button');
      prevProjBtn.type = 'button';
      prevProjBtn.className = 'modal-project-nav-btn is-prev';
      prevProjBtn.dataset.targetModal = `modal-${prevEntry.id}`;
      prevProjBtn.setAttribute('aria-label', dict.prevProjectAria(prevEntry.modalTitle));
      prevProjBtn.title = prevEntry.modalTitle;
      const prevArrow = document.createElement('span');
      prevArrow.className = 'modal-nav-arrow';
      prevArrow.setAttribute('aria-hidden', 'true');
      prevArrow.textContent = '\u2039';
      const prevText = document.createElement('span');
      prevText.className = 'modal-nav-label';
      prevText.textContent = dict.prevProject;
      const prevTitle = document.createElement('span');
      prevTitle.className = 'modal-nav-title';
      prevTitle.textContent = prevEntry.modalTitle;
      prevProjBtn.append(prevArrow, prevText, prevTitle);

      const counterSpan = document.createElement('span');
      counterSpan.className = 'modal-project-counter';
      counterSpan.textContent = `${currentNavIdx + 1} / ${navPool.length}`;

      const nextProjBtn = document.createElement('button');
      nextProjBtn.type = 'button';
      nextProjBtn.className = 'modal-project-nav-btn is-next';
      nextProjBtn.dataset.targetModal = `modal-${nextEntry.id}`;
      nextProjBtn.setAttribute('aria-label', dict.nextProjectAria(nextEntry.modalTitle));
      nextProjBtn.title = nextEntry.modalTitle;
      const nextTitle = document.createElement('span');
      nextTitle.className = 'modal-nav-title';
      nextTitle.textContent = nextEntry.modalTitle;
      const nextText = document.createElement('span');
      nextText.className = 'modal-nav-label';
      nextText.textContent = dict.nextProject;
      const nextArrow = document.createElement('span');
      nextArrow.className = 'modal-nav-arrow';
      nextArrow.setAttribute('aria-hidden', 'true');
      nextArrow.textContent = '\u203a';
      nextProjBtn.append(nextTitle, nextText, nextArrow);

      projectNav.append(prevProjBtn, counterSpan, nextProjBtn);
      slider.appendChild(projectNav);
    }

    content.appendChild(slider);
    modal.appendChild(content);

    modalsFragment.appendChild(modal);
  });

  if (visibleCardCount === 0) {
    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'portfolio-empty-state';
    emptyMsg.textContent = dict.emptyCategory;
    cardsFragment.appendChild(emptyMsg);
  }

  grid.appendChild(cardsFragment);
  modalsContainer.appendChild(modalsFragment);

  // Sync structured data for search engines with live published projects
  updatePortfolioStructuredData(localizedPublicProjects);

  // Re-initialize Swiffy Slider on freshly created modal sliders
  if (window.swiffyslider && typeof window.swiffyslider.init === 'function') {
    window.swiffyslider.init(modalsContainer);
  }

  // If a project modal is currently open via hash, eagerly preload its photos
  const activeModal = document.querySelector('.modal:target');
  if (activeModal && typeof window.preloadModalImages === 'function') {
    window.preloadModalImages(activeModal);
  }

  // Re-align WhatsApp button to the exact empty gutter between cards and viewport right edge
  if (typeof window.adjustWhatsAppButton === 'function') {
    window.adjustWhatsAppButton();
    requestAnimationFrame(window.adjustWhatsAppButton);
  }
}

// --- Firestore Data Loading (Bounded One-Time Reads for Quota Efficiency) ---
async function testConnection() {
  if (!db) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

async function checkAdminStatus(user) {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  if (!db) return false;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

async function loadCloudSiteConfig() {
  if (!db) return;
  const path = 'site/main';
  try {
    const snap = await getDoc(doc(db, 'site', 'main'));
    if (snap.exists()) {
      const data = snap.data();
      state.hasCloudSite = true;
      state.siteConfig = {
        ...DEFAULT_SITE_CONFIG,
        ...data,
        aboutParagraphs: Array.isArray(data.aboutParagraphs)
          ? data.aboutParagraphs
          : DEFAULT_SITE_CONFIG.aboutParagraphs
      };
      renderSiteConfig();
    } else {
      state.hasCloudSite = false;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function loadCloudProjects() {
  if (!db) return;
  const path = 'projects';
  try {
    const q = state.isAdmin
      ? query(collection(db, 'projects'), limit(100))
      : query(collection(db, 'projects'), where('visible', '==', true), limit(100));
    const snap = await getDocs(q);
    if (!snap.empty) {
      state.hasCloudProjects = true;
      state.projects = sortProjects(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      renderPortfolioProjects();
    } else {
      state.hasCloudProjects = false;
      state.projects = sortProjects(DEFAULT_PROJECTS.map((p) => ({ ...p, images: [...p.images] })));
      renderPortfolioProjects();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function refreshAllCloudData() {
  try {
    await Promise.all([loadCloudSiteConfig(), loadCloudProjects()]);
  } catch (err) {
    console.warn('Portfolio fallback active:', err);
  }
  if (state.adminOpen) {
    renderAdminPanel();
  }
}

// --- Client-Side Image Compression & Upload to `/media/{mediaId}` ---
function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no es una imagen válida.'));
      img.onload = () => {
        const attempts = [
          { maxDim: 1280, quality: 0.82 },
          { maxDim: 1080, quality: 0.74 },
          { maxDim: 900, quality: 0.66 },
          { maxDim: 720, quality: 0.58 }
        ];
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen en el navegador.'));
          return;
        }
        for (const attempt of attempts) {
          const scale = Math.min(1, attempt.maxDim / Math.max(img.width, img.height));
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
          if (dataUrl.length <= 360000 && PATTERNS.mediaDataUrl.test(dataUrl)) {
            resolve({ dataUrl, mimeType: 'image/jpeg' });
            return;
          }
        }
        reject(new Error('La imagen es demasiado pesada incluso tras comprimirla. Prueba con una foto más liviana.'));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

async function uploadMediaAsset(file) {
  if (!auth?.currentUser || !state.isAdmin) {
    throw new Error('Debes iniciar sesión como administrador para subir fotos.');
  }
  const { dataUrl, mimeType } = await compressImageFile(file);
  const safeName = String(file.name || 'photo.jpg')
    .replace(/[^a-zA-Z0-9._\- ]/g, '_')
    .slice(0, LIMITS.mediaFileNameMax);
  const mediaId = `img-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `media/${mediaId}`;

  try {
    await setDoc(doc(db, 'media', mediaId), {
      dataUrl,
      mimeType,
      fileName: safeName || 'photo.jpg',
      ownerId: auth.currentUser.uid,
      createdAt: serverTimestamp()
    });
    state.mediaCache.set(mediaId, dataUrl);
    return `media:${mediaId}`;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Blueprint-Synchronized Sanitizers & Validators ---
function buildValidatedSitePayload(formData, isCreate) {
  const brandName = String(formData.brandName || '').trim().slice(0, LIMITS.brandName);
  const brandHighlight = String(formData.brandHighlight || '').trim().slice(0, LIMITS.brandHighlight);
  const subtitle = String(formData.subtitle || '').trim().slice(0, LIMITS.subtitle);
  const aboutHeading = String(formData.aboutHeading || '').trim().slice(0, LIMITS.aboutHeading);
  const aboutParagraphs = String(formData.aboutText || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim().slice(0, LIMITS.aboutParagraphMax))
    .filter(Boolean)
    .slice(0, LIMITS.aboutParagraphsCount);
  const contactEmail = String(formData.contactEmail || '').trim().slice(0, LIMITS.contactEmail);
  const whatsappPhone = String(formData.whatsappPhone || '').trim().slice(0, LIMITS.whatsappPhone);
  const whatsappMessage = String(formData.whatsappMessage || '').trim().slice(0, LIMITS.whatsappMessage);
  const linkedinUrl = String(formData.linkedinUrl || '').trim().slice(0, LIMITS.socialUrl);
  const behanceUrl = String(formData.behanceUrl || '').trim().slice(0, LIMITS.socialUrl);
  const cvUrl = String(formData.cvUrl || '').trim().slice(0, LIMITS.cvUrl);
  const copyrightText = String(formData.copyrightText || '').trim().slice(0, LIMITS.copyrightText);
  const copyrightHighlight = String(formData.copyrightHighlight || '').trim().slice(0, LIMITS.copyrightHighlight);

  if (!brandName) throw new Error('El nombre de marca es obligatorio.');
  if (!aboutHeading) throw new Error('El título de la sección About es obligatorio.');
  if (aboutParagraphs.length === 0) throw new Error('Agrega al menos un párrafo en About.');
  if (!PATTERNS.email.test(contactEmail)) throw new Error('Ingresa un correo electrónico válido.');
  if (whatsappPhone.length < 6 || !PATTERNS.phone.test(whatsappPhone)) {
    throw new Error('Ingresa un número de WhatsApp válido (solo dígitos, +, - o espacios).');
  }
  if (linkedinUrl && !PATTERNS.httpsUrl.test(linkedinUrl)) {
    throw new Error('La URL de LinkedIn debe comenzar con https://');
  }
  if (behanceUrl && !PATTERNS.httpsUrl.test(behanceUrl)) {
    throw new Error('La URL secundaria debe comenzar con https://');
  }
  if (cvUrl && !PATTERNS.cvUrl.test(cvUrl)) {
    throw new Error('El enlace del CV debe comenzar con https:// o ser un archivo .pdf (ej. cv-javier-lopez.pdf).');
  }
  if (!copyrightText) throw new Error('El texto de copyright es obligatorio.');

  const payload = {
    brandName,
    brandHighlight,
    subtitle,
    aboutHeading,
    aboutParagraphs,
    contactEmail,
    whatsappPhone,
    whatsappMessage,
    linkedinUrl,
    behanceUrl,
    cvUrl,
    copyrightText,
    copyrightHighlight,
    updatedBy: auth.currentUser.uid,
    updatedAt: serverTimestamp()
  };

  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

function buildValidatedProjectPayload(draft, isCreate) {
  const cardTitle = String(draft.cardTitle || '').trim().slice(0, LIMITS.cardTitle);
  const modalTitle = String(draft.modalTitle || '').trim().slice(0, LIMITS.modalTitle);
  const caption = String(draft.caption || '').trim().slice(0, LIMITS.caption);
  const description = String(draft.description || '').trim().slice(0, LIMITS.description);
  const locationYear = String(draft.locationYear || '').trim().slice(0, LIMITS.locationYear);
  const role = String(draft.role || '').trim().slice(0, LIMITS.role);
  const channel = String(draft.channel || '').trim().slice(0, LIMITS.channel);
  const impact = String(draft.impact || '').trim().slice(0, LIMITS.impact);
  const coverImage = String(draft.coverImage || '').trim().slice(0, LIMITS.imageRef);
  const images = (Array.isArray(draft.images) ? draft.images : [])
    .map((ref) => String(ref || '').trim().slice(0, LIMITS.imageRef))
    .filter(Boolean)
    .slice(0, LIMITS.imagesMax);
  const order = Math.max(0, Math.min(10000, Math.round(Number(draft.order) || 0)));
  const visible = Boolean(draft.visible);
  const featured = Boolean(draft.featured);

  if (!cardTitle) throw new Error('El título de la tarjeta es obligatorio.');
  if (!modalTitle) throw new Error('El título del modal es obligatorio.');
  if (!caption) throw new Error('La categoría / caption es obligatoria.');
  if (!description) throw new Error('La descripción del proyecto es obligatoria.');
  if (!PATTERNS.imageRef.test(coverImage)) {
    throw new Error('La imagen de portada debe ser un archivo de imagen válido, una URL https:// o una foto subida.');
  }
  if (images.length === 0) {
    throw new Error('Agrega al menos 1 imagen a la galería del modal.');
  }
  const invalidImg = images.find((ref) => !PATTERNS.imageRef.test(ref));
  if (invalidImg) {
    throw new Error(`Imagen no válida en galería: ${invalidImg}`);
  }

  if (isCreate) {
    return {
      cardTitle,
      modalTitle,
      caption,
      description,
      locationYear,
      role,
      channel,
      impact,
      coverImage,
      images,
      order,
      visible,
      featured,
      ownerId: auth.currentUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
  }

  return {
    cardTitle,
    modalTitle,
    caption,
    description,
    locationYear,
    role,
    channel,
    impact,
    coverImage,
    images,
    order,
    visible,
    featured,
    updatedAt: serverTimestamp()
  };
}

// --- Firestore Admin Write Actions ---
async function migrateDefaultsToCloud() {
  if (!auth?.currentUser || !state.isAdmin) return;
  setBusy(true);
  showToast('Importando configuración y proyectos a la nube...', 'info');
  try {
    if (!state.hasCloudSite) {
      const sitePayload = buildValidatedSitePayload(
        {
          ...state.siteConfig,
          aboutText: state.siteConfig.aboutParagraphs.join('\n\n')
        },
        true
      );
      try {
        await setDoc(doc(db, 'site', 'main'), sitePayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, 'site/main');
      }
    }

    for (let i = 0; i < DEFAULT_PROJECTS.length; i += 1) {
      const p = DEFAULT_PROJECTS[i];
      showToast(`Importando proyecto ${i + 1} de ${DEFAULT_PROJECTS.length}...`, 'info');
      const payload = buildValidatedProjectPayload(p, true);
      try {
        await setDoc(doc(db, 'projects', p.id), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `projects/${p.id}`);
      }
    }

    await refreshAllCloudData();
    showToast('¡Listo! Tus 29 proyectos y secciones ya están sincronizados en Firebase.', 'success');
  } catch (error) {
    showToast(getFriendlyErrorMessage(error), 'error');
  } finally {
    setBusy(false);
    renderAdminPanel();
  }
}

async function saveSiteConfigToCloud(formData) {
  if (!auth?.currentUser || !state.isAdmin) return;
  setBusy(true);
  try {
    const isCreate = !state.hasCloudSite;
    const payload = buildValidatedSitePayload(formData, isCreate);
    const ref = doc(db, 'site', 'main');
    try {
      if (isCreate) {
        await setDoc(ref, payload);
      } else {
        await updateDoc(ref, payload);
      }
    } catch (err) {
      handleFirestoreError(err, isCreate ? OperationType.CREATE : OperationType.UPDATE, 'site/main');
    }
    await loadCloudSiteConfig();
    showToast('Secciones y datos de contacto guardados correctamente.', 'success');
  } catch (error) {
    showToast(error instanceof Error && !error.message.startsWith('{') ? error.message : getFriendlyErrorMessage(error), 'error');
  } finally {
    setBusy(false);
    renderAdminPanel();
  }
}

async function saveProjectToCloud(draft) {
  if (!auth?.currentUser || !state.isAdmin) return;
  setBusy(true);
  try {
    const isNew = state.editingProjectId === '__new__' || !state.hasCloudProjects;
    const projectId =
      state.editingProjectId === '__new__'
        ? `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        : state.editingProjectId;
    const payload = buildValidatedProjectPayload(draft, isNew);
    const ref = doc(db, 'projects', projectId);

    try {
      if (isNew) {
        await setDoc(ref, payload);
      } else {
        await updateDoc(ref, payload);
      }
    } catch (err) {
      handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, `projects/${projectId}`);
    }

    state.editingProjectId = null;
    state.draftProject = null;
    await loadCloudProjects();
    showToast('Proyecto guardado y publicado correctamente.', 'success');
  } catch (error) {
    showToast(error instanceof Error && !error.message.startsWith('{') ? error.message : getFriendlyErrorMessage(error), 'error');
  } finally {
    setBusy(false);
    renderAdminPanel();
  }
}

async function toggleProjectVisibility(proj) {
  if (!state.hasCloudProjects || !state.isAdmin) {
    showToast('Primero importa tus proyectos a la nube para editar su visibilidad.', 'info');
    return;
  }
  setBusy(true);
  try {
    try {
      await updateDoc(doc(db, 'projects', proj.id), {
        visible: !proj.visible,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `projects/${proj.id}`);
    }
    await loadCloudProjects();
    showToast(proj.visible ? 'Proyecto ocultado al público.' : 'Proyecto visible al público.', 'success');
  } catch (error) {
    showToast(getFriendlyErrorMessage(error), 'error');
  } finally {
    setBusy(false);
    renderAdminPanel();
  }
}

async function toggleProjectFeatured(proj) {
  if (!state.hasCloudProjects || !state.isAdmin) {
    showToast('Primero importa tus proyectos a la nube para destacarlos.', 'info');
    return;
  }
  const nextFeatured = !Boolean(proj.featured);
  setBusy(true);
  try {
    try {
      await updateDoc(doc(db, 'projects', proj.id), {
        featured: nextFeatured,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `projects/${proj.id}`);
    }
    await loadCloudProjects();
    showToast(
      nextFeatured
        ? 'Proyecto destacado arriba de todo (★).'
        : 'Proyecto quitado de destacados.',
      'success'
    );
  } catch (error) {
    showToast(getFriendlyErrorMessage(error), 'error');
  } finally {
    setBusy(false);
    renderAdminPanel();
  }
}

async function moveProjectOrder(index, direction) {
  if (!state.hasCloudProjects || !state.isAdmin) {
    showToast('Primero importa tus proyectos a la nube para reordenarlos.', 'info');
    return;
  }
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= state.projects.length) return;

  const current = state.projects[index];
  const neighbor = state.projects[targetIndex];
  if (Boolean(current.featured) !== Boolean(neighbor.featured)) {
    showToast('Los proyectos destacados (★) siempre se muestran arriba. Quita o agrega ★ para cambiar de grupo.', 'info');
    return;
  }

  const reordered = [...state.projects];
  reordered[index] = neighbor;
  reordered[targetIndex] = current;

  setBusy(true);
  try {
    try {
      const batch = writeBatch(db);
      reordered.forEach((item, idx) => {
        if (item.order !== idx) {
          batch.update(doc(db, 'projects', item.id), {
            order: idx,
            updatedAt: serverTimestamp()
          });
        }
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `projects/${current.id}`);
    }
    await loadCloudProjects();
    showToast('Orden actualizado.', 'success');
  } catch (error) {
    showToast(getFriendlyErrorMessage(error), 'error');
  } finally {
    setBusy(false);
    renderAdminPanel();
  }
}

async function deleteProjectFromCloud(projectId) {
  if (!state.hasCloudProjects || !state.isAdmin) return;
  setBusy(true);
  try {
    try {
      await deleteDoc(doc(db, 'projects', projectId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${projectId}`);
    }
    state.pendingDeleteId = null;
    await loadCloudProjects();
    showToast('Proyecto eliminado.', 'success');
  } catch (error) {
    showToast(getFriendlyErrorMessage(error), 'error');
  } finally {
    setBusy(false);
    renderAdminPanel();
  }
}

// --- Admin UI Helpers & Rendering ---
let toastTimer = null;

function showToast(message, type = 'info') {
  const el = document.getElementById('adminToast');
  if (!el) return;
  el.textContent = message;
  el.className = `admin-toast is-${type}`;
  el.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  if (type === 'success') {
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 4500);
  }
}

function clearToast() {
  const el = document.getElementById('adminToast');
  if (el) el.hidden = true;
}

function setBusy(flag) {
  state.busy = flag;
}

function updateAdminFab() {
  const fab = document.getElementById('adminFab');
  if (!fab) return;
  fab.hidden = !state.isAdmin;
  if (typeof window.adjustWhatsAppButton === 'function') {
    window.adjustWhatsAppButton();
  }
}

function openAdminPanel() {
  if (typeof window.closeNav === 'function') {
    window.closeNav();
  }
  state.adminOpen = true;
  const backdrop = document.getElementById('adminBackdrop');
  if (backdrop) backdrop.hidden = false;
  clearToast();
  renderAdminPanel();
}

function closeAdminPanel() {
  state.adminOpen = false;
  state.editingProjectId = null;
  state.draftProject = null;
  state.pendingDeleteId = null;
  const backdrop = document.getElementById('adminBackdrop');
  if (backdrop) backdrop.hidden = true;
  if (window.location.hash === '#admin') {
    history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}

function renderAdminPanel() {
  const userLabel = document.getElementById('adminUserLabel');
  const signOutBtn = document.getElementById('adminSignOutBtn');
  const tabsEl = document.getElementById('adminTabs');
  const bodyEl = document.getElementById('adminBody');
  if (!bodyEl) return;

  if (userLabel) {
    userLabel.textContent = state.user
      ? `${state.user.email} (${state.isAdmin ? 'Admin' : 'Sin permisos'})`
      : 'Acceso privado';
  }
  if (signOutBtn) {
    signOutBtn.hidden = !state.user;
  }
  if (tabsEl) {
    tabsEl.hidden = !state.isAdmin;
    tabsEl.querySelectorAll('.admin-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === state.activeTab);
    });
  }

  bodyEl.textContent = '';

  if (!state.authReady) {
    const loadingCard = document.createElement('div');
    loadingCard.className = 'admin-auth-card';
    const p = document.createElement('p');
    p.textContent = 'Conectando con Firebase...';
    loadingCard.appendChild(p);
    bodyEl.appendChild(loadingCard);
    return;
  }

  if (!state.user) {
    renderSignInView(bodyEl);
    return;
  }

  if (!state.isAdmin) {
    const denied = document.createElement('div');
    denied.className = 'admin-auth-card';
    const h3 = document.createElement('h3');
    h3.textContent = 'Cuenta sin permisos';
    const p = document.createElement('p');
    p.textContent = `La cuenta ${state.user.email || ''} no está autorizada para editar este portafolio. Inicia sesión con la cuenta de administrador.`;
    const outBtn = document.createElement('button');
    outBtn.type = 'button';
    outBtn.className = 'admin-btn admin-btn-secondary';
    outBtn.textContent = 'Cambiar de cuenta';
    outBtn.addEventListener('click', handleSignOut);
    denied.append(h3, p, outBtn);
    bodyEl.appendChild(denied);
    return;
  }

  if (state.activeTab === 'projects') {
    if (state.editingProjectId && state.draftProject) {
      renderProjectEditor(bodyEl);
    } else {
      renderProjectsList(bodyEl);
    }
  } else {
    renderSiteEditor(bodyEl);
  }
}

function renderSignInView(container) {
  const card = document.createElement('div');
  card.className = 'admin-auth-card';

  const h3 = document.createElement('h3');
  h3.textContent = 'Panel de Administración';

  const p = document.createElement('p');
  p.textContent =
    'Inicia sesión con tu cuenta de Google para crear proyectos, subir o cambiar fotos y editar los textos de tu portafolio en tiempo real.';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'admin-btn admin-btn-primary';
  btn.disabled = state.busy;
  btn.textContent = 'Iniciar sesión con Google';
  btn.addEventListener('click', handleGoogleSignIn);

  card.append(h3, p, btn);
  container.appendChild(card);
}

function renderProjectsList(container) {
  if (!state.hasCloudProjects) {
    const callout = document.createElement('div');
    callout.className = 'admin-callout';

    const text = document.createElement('div');
    text.className = 'admin-callout-text';
    const strong = document.createElement('strong');
    strong.textContent = 'Activa la edición en la nube';
    text.appendChild(strong);
    text.appendChild(
      document.createTextNode(
        'Tus 29 proyectos actuales todavía están en modo base. Impórtalos una sola vez a Firebase para poder editarlos, reordenarlos, ocultarlos o agregar nuevos.'
      )
    );

    const migrateBtn = document.createElement('button');
    migrateBtn.type = 'button';
    migrateBtn.className = 'admin-btn admin-btn-accent';
    migrateBtn.disabled = state.busy;
    migrateBtn.textContent = state.busy ? 'Importando...' : 'Importar 29 proyectos a la nube';
    migrateBtn.addEventListener('click', migrateDefaultsToCloud);

    callout.append(text, migrateBtn);
    container.appendChild(callout);
  }

  const toolbar = document.createElement('div');
  toolbar.className = 'admin-toolbar';

  const count = document.createElement('div');
  count.className = 'admin-count';
  count.textContent = `${state.projects.length} proyectos ${state.hasCloudProjects ? '(en la nube)' : '(locales)'}`;

  const newBtn = document.createElement('button');
  newBtn.type = 'button';
  newBtn.className = 'admin-btn admin-btn-primary';
  newBtn.disabled = state.busy || !state.hasCloudProjects;
  newBtn.textContent = '+ Nuevo proyecto';
  newBtn.addEventListener('click', () => {
    if (!state.hasCloudProjects) {
      showToast('Primero importa tus 29 proyectos a la nube para conservarlos.', 'info');
      return;
    }
    state.editingProjectId = '__new__';
    state.draftProject = {
      cardTitle: '',
      modalTitle: '',
      caption: 'Art Direction, Display',
      description: '',
      locationYear: 'Chile 2027',
      role: '',
      channel: '',
      impact: '',
      coverImage: '',
      images: [],
      order: 0,
      visible: true,
      featured: false
    };
    clearToast();
    renderAdminPanel();
  });

  toolbar.append(count, newBtn);
  container.appendChild(toolbar);

  const list = document.createElement('div');
  list.className = 'admin-project-list';

  state.projects.forEach((proj, index) => {
    const isFeatured = Boolean(proj.featured);
    const prevProj = index > 0 ? state.projects[index - 1] : null;
    const nextProj = index < state.projects.length - 1 ? state.projects[index + 1] : null;
    const canMoveUp = Boolean(prevProj && Boolean(prevProj.featured) === isFeatured);
    const canMoveDown = Boolean(nextProj && Boolean(nextProj.featured) === isFeatured);

    const row = document.createElement('div');
    row.className = `admin-project-row${isFeatured ? ' is-featured-row' : ''}`;

    const thumb = document.createElement('img');
    thumb.className = 'admin-project-thumb';
    thumb.alt = proj.modalTitle || '';
    applyResolvedImg(thumb, proj.coverImage);

    const meta = document.createElement('div');
    meta.className = 'admin-project-meta';

    const title = document.createElement('p');
    title.className = 'admin-project-title';
    title.textContent = proj.modalTitle || proj.cardTitle.replace(/\n/g, ' ');

    const sub = document.createElement('p');
    sub.className = 'admin-project-sub';
    sub.textContent = `${proj.caption} · ${Array.isArray(proj.images) ? proj.images.length : 0} fotos`;

    const tagsWrap = document.createElement('div');
    tagsWrap.className = 'admin-tags-row';

    const status = document.createElement('span');
    status.className = `admin-status-tag ${proj.visible === false ? 'is-hidden' : 'is-visible'}`;
    status.textContent = proj.visible === false ? 'Oculto' : 'Visible';
    tagsWrap.appendChild(status);

    if (isFeatured) {
      const featTag = document.createElement('span');
      featTag.className = 'admin-status-tag is-featured';
      featTag.textContent = '★ Destacado';
      tagsWrap.appendChild(featTag);
    }

    if (proj.role || proj.channel || proj.impact) {
      const kpiTag = document.createElement('span');
      kpiTag.className = 'admin-status-tag is-kpi';
      kpiTag.textContent = 'KPI';
      tagsWrap.appendChild(kpiTag);
    }

    meta.append(title, sub, tagsWrap);

    const actions = document.createElement('div');
    actions.className = 'admin-row-actions';

    if (state.pendingDeleteId === proj.id) {
      const confirmBar = document.createElement('div');
      confirmBar.className = 'admin-confirm-bar';
      confirmBar.appendChild(document.createTextNode('¿Eliminar? '));

      const yesBtn = document.createElement('button');
      yesBtn.type = 'button';
      yesBtn.className = 'admin-btn admin-btn-danger admin-btn-sm';
      yesBtn.disabled = state.busy;
      yesBtn.textContent = 'Sí, borrar';
      yesBtn.addEventListener('click', () => deleteProjectFromCloud(proj.id));

      const noBtn = document.createElement('button');
      noBtn.type = 'button';
      noBtn.className = 'admin-btn admin-btn-secondary admin-btn-sm';
      noBtn.textContent = 'Cancelar';
      noBtn.addEventListener('click', () => {
        state.pendingDeleteId = null;
        renderAdminPanel();
      });

      confirmBar.append(yesBtn, noBtn);
      actions.appendChild(confirmBar);
    } else {
      const starBtn = document.createElement('button');
      starBtn.type = 'button';
      starBtn.className = `admin-btn admin-btn-sm admin-star-btn${isFeatured ? ' is-featured' : ''}`;
      starBtn.title = isFeatured ? 'Quitar de destacados' : 'Destacar arriba de todo';
      starBtn.setAttribute('aria-pressed', isFeatured ? 'true' : 'false');
      starBtn.disabled = state.busy || !state.hasCloudProjects;
      starBtn.textContent = isFeatured ? '★' : '☆';
      starBtn.addEventListener('click', () => toggleProjectFeatured(proj));

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'admin-btn admin-btn-secondary admin-btn-sm';
      upBtn.title = canMoveUp ? 'Subir' : 'Ya está al inicio de su grupo';
      upBtn.disabled = state.busy || !canMoveUp || !state.hasCloudProjects;
      upBtn.textContent = '↑';
      upBtn.addEventListener('click', () => moveProjectOrder(index, -1));

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'admin-btn admin-btn-secondary admin-btn-sm';
      downBtn.title = canMoveDown ? 'Bajar' : 'Ya está al final de su grupo';
      downBtn.disabled = state.busy || !canMoveDown || !state.hasCloudProjects;
      downBtn.textContent = '↓';
      downBtn.addEventListener('click', () => moveProjectOrder(index, 1));

      const visBtn = document.createElement('button');
      visBtn.type = 'button';
      visBtn.className = 'admin-btn admin-btn-secondary admin-btn-sm';
      visBtn.disabled = state.busy || !state.hasCloudProjects;
      visBtn.textContent = proj.visible === false ? 'Mostrar' : 'Ocultar';
      visBtn.addEventListener('click', () => toggleProjectVisibility(proj));

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'admin-btn admin-btn-primary admin-btn-sm';
      editBtn.disabled = state.busy || !state.hasCloudProjects;
      editBtn.textContent = 'Editar';
      editBtn.addEventListener('click', () => {
        const baseDefault = DEFAULT_PROJECTS_BY_ID.get(proj.id);
        state.editingProjectId = proj.id;
        state.draftProject = {
          cardTitle: proj.cardTitle || '',
          modalTitle: proj.modalTitle || '',
          caption: proj.caption || '',
          description: proj.description || '',
          locationYear: proj.locationYear || '',
          role: proj.role ?? (baseDefault?.role || ''),
          channel: proj.channel ?? (baseDefault?.channel || ''),
          impact: proj.impact ?? (baseDefault?.impact || ''),
          coverImage: proj.coverImage || '',
          images: Array.isArray(proj.images) ? [...proj.images] : [],
          order: Number.isInteger(proj.order) ? proj.order : index,
          visible: proj.visible !== false,
          featured: Boolean(proj.featured)
        };
        clearToast();
        renderAdminPanel();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'admin-btn admin-btn-danger admin-btn-sm';
      delBtn.disabled = state.busy || !state.hasCloudProjects;
      delBtn.textContent = 'Borrar';
      delBtn.addEventListener('click', () => {
        state.pendingDeleteId = proj.id;
        renderAdminPanel();
      });

      actions.append(starBtn, upBtn, downBtn, visBtn, editBtn, delBtn);
    }

    row.append(thumb, meta, actions);
    list.appendChild(row);
  });

  container.appendChild(list);
}

function createField(labelText, inputEl, hintText = '') {
  const wrap = document.createElement('div');
  wrap.className = 'admin-field';
  const label = document.createElement('label');
  label.textContent = labelText;
  wrap.append(label, inputEl);
  if (hintText) {
    const hint = document.createElement('span');
    hint.className = 'admin-hint';
    hint.textContent = hintText;
    wrap.appendChild(hint);
  }
  return wrap;
}

function renderProjectEditor(container) {
  const draft = state.draftProject;
  const isNew = state.editingProjectId === '__new__';

  const form = document.createElement('form');
  form.className = 'admin-form';

  const header = document.createElement('div');
  header.className = 'admin-form-header';
  const h3 = document.createElement('h3');
  h3.textContent = isNew ? 'Crear nuevo proyecto' : 'Editar proyecto';
  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'admin-btn admin-btn-secondary admin-btn-sm';
  backBtn.textContent = '← Volver a la lista';
  backBtn.addEventListener('click', () => {
    state.editingProjectId = null;
    state.draftProject = null;
    renderAdminPanel();
  });
  header.append(h3, backBtn);
  form.appendChild(header);

  const gridTop = document.createElement('div');
  gridTop.className = 'admin-grid-2';

  const cardTitleInput = document.createElement('textarea');
  cardTitleInput.rows = 2;
  cardTitleInput.maxLength = LIMITS.cardTitle;
  cardTitleInput.required = true;
  cardTitleInput.value = draft.cardTitle;
  cardTitleInput.placeholder = 'SONY STORE\nKENNEDY';
  cardTitleInput.addEventListener('input', () => {
    draft.cardTitle = cardTitleInput.value;
  });

  const modalTitleInput = document.createElement('input');
  modalTitleInput.type = 'text';
  modalTitleInput.maxLength = LIMITS.modalTitle;
  modalTitleInput.required = true;
  modalTitleInput.value = draft.modalTitle;
  modalTitleInput.placeholder = 'Sony Store Kennedy';
  modalTitleInput.addEventListener('input', () => {
    draft.modalTitle = modalTitleInput.value;
  });

  gridTop.append(
    createField('Título en tarjeta', cardTitleInput, 'Usa Enter para separar líneas en la tarjeta.'),
    createField('Título en modal', modalTitleInput)
  );
  form.appendChild(gridTop);

  const gridMid = document.createElement('div');
  gridMid.className = 'admin-grid-2';

  const captionInput = document.createElement('input');
  captionInput.type = 'text';
  captionInput.maxLength = LIMITS.caption;
  captionInput.required = true;
  captionInput.value = draft.caption;
  captionInput.placeholder = 'Project Direction, Display, Visual Merchandising';
  captionInput.addEventListener('input', () => {
    draft.caption = captionInput.value;
  });

  const locationInput = document.createElement('input');
  locationInput.type = 'text';
  locationInput.maxLength = LIMITS.locationYear;
  locationInput.value = draft.locationYear;
  locationInput.placeholder = 'Sony Store Kennedy, Chile 2025';
  locationInput.addEventListener('input', () => {
    draft.locationYear = locationInput.value;
  });

  gridMid.append(
    createField('Disciplinas (franja blanca)', captionInput),
    createField('Cliente / Lugar y Año', locationInput)
  );
  form.appendChild(gridMid);

  const descInput = document.createElement('textarea');
  descInput.rows = 4;
  descInput.maxLength = LIMITS.description;
  descInput.required = true;
  descInput.value = draft.description;
  descInput.placeholder = 'Describe el concepto y ejecución del proyecto...';
  descInput.addEventListener('input', () => {
    draft.description = descInput.value;
  });
  form.appendChild(createField('Descripción del proyecto', descInput));

  // Trade Marketing / Case-Study KPI Block (Optional)
  const kpiSection = document.createElement('div');
  kpiSection.className = 'admin-kpi-box';

  const kpiHeading = document.createElement('p');
  kpiHeading.className = 'admin-kpi-box-title';
  kpiHeading.textContent = 'Ficha Trade Marketing / Impacto Comercial (Opcional)';
  kpiSection.appendChild(kpiHeading);

  const kpiGrid = document.createElement('div');
  kpiGrid.className = 'admin-grid-2';

  const roleInput = document.createElement('input');
  roleInput.type = 'text';
  roleInput.maxLength = LIMITS.role;
  roleInput.value = draft.role || '';
  roleInput.placeholder = 'Ej. Líder de Proyecto y Visual Merchandising';
  roleInput.addEventListener('input', () => {
    draft.role = roleInput.value;
  });

  const channelInput = document.createElement('input');
  channelInput.type = 'text';
  channelInput.maxLength = LIMITS.channel;
  channelInput.value = draft.channel || '';
  channelInput.placeholder = 'Ej. Sony Store / Paris Costanera Center (Retail)';
  channelInput.addEventListener('input', () => {
    draft.channel = channelInput.value;
  });

  kpiGrid.append(
    createField('Rol', roleInput),
    createField('Canal / Tiendas / PDV', channelInput)
  );
  kpiSection.appendChild(kpiGrid);

  const impactInput = document.createElement('input');
  impactInput.type = 'text';
  impactInput.maxLength = LIMITS.impact;
  impactInput.value = draft.impact || '';
  impactInput.placeholder = 'Ej. +24% sell-out en audio o Rediseño integral de punto de venta';
  impactInput.addEventListener('input', () => {
    draft.impact = impactInput.value;
  });
  kpiSection.appendChild(
    createField(
      'Resultado / KPI comercial / Alcance',
      impactInput,
      'Si completas al menos uno de estos campos, aparecerá una ficha ejecutiva destacada dentro del proyecto.'
    )
  );
  form.appendChild(kpiSection);

  // Order, visibility & featured row
  const gridMeta = document.createElement('div');
  gridMeta.className = 'admin-grid-2';

  const orderInput = document.createElement('input');
  orderInput.type = 'number';
  orderInput.min = '0';
  orderInput.max = '10000';
  orderInput.value = String(draft.order ?? 0);
  orderInput.addEventListener('input', () => {
    draft.order = Number(orderInput.value) || 0;
  });

  const flagsStack = document.createElement('div');
  flagsStack.className = 'admin-flags-stack';

  const visWrap = document.createElement('label');
  visWrap.className = 'admin-checkbox-row';
  const visCheckbox = document.createElement('input');
  visCheckbox.type = 'checkbox';
  visCheckbox.checked = draft.visible !== false;
  visCheckbox.addEventListener('change', () => {
    draft.visible = visCheckbox.checked;
  });
  visWrap.append(visCheckbox, document.createTextNode('Visible para visitantes públicos'));

  const featWrap = document.createElement('label');
  featWrap.className = 'admin-checkbox-row';
  const featCheckbox = document.createElement('input');
  featCheckbox.type = 'checkbox';
  featCheckbox.checked = Boolean(draft.featured);
  featCheckbox.addEventListener('change', () => {
    draft.featured = featCheckbox.checked;
  });
  featWrap.append(featCheckbox, document.createTextNode('★ Destacar al inicio del portafolio'));

  flagsStack.append(visWrap, featWrap);

  gridMeta.append(
    createField('Posición (0 = primero)', orderInput),
    createField('Visibilidad y Destacado', flagsStack)
  );
  form.appendChild(gridMeta);

  // Cover Image Section with Live 1:1 Card Preview & Visual Gallery Selector
  const coverField = document.createElement('div');
  coverField.className = 'admin-field';
  const coverLabel = document.createElement('label');
  coverLabel.textContent = 'Imagen de portada de la tarjeta (1:1)';

  const coverBox = document.createElement('div');
  coverBox.className = 'admin-cover-box';

  const liveCard = document.createElement('div');
  liveCard.className = 'admin-card-live-preview';
  applyResolvedBackground(liveCard, draft.coverImage);

  const liveTitle = document.createElement('div');
  liveTitle.className = 'admin-card-live-title';
  appendMultilineText(liveTitle, draft.cardTitle || 'TÍTULO TARJETA');

  const liveCaption = document.createElement('div');
  liveCaption.className = 'admin-card-live-caption';
  liveCaption.textContent = draft.caption || 'Disciplinas';

  liveCard.append(liveTitle, liveCaption);

  cardTitleInput.addEventListener('input', () => {
    liveTitle.textContent = '';
    appendMultilineText(liveTitle, cardTitleInput.value || 'TÍTULO TARJETA');
  });
  captionInput.addEventListener('input', () => {
    liveCaption.textContent = captionInput.value || 'Disciplinas';
  });

  const coverControls = document.createElement('div');
  coverControls.className = 'admin-cover-controls';

  const coverUploadRow = document.createElement('div');
  coverUploadRow.className = 'admin-upload-row';

  const coverFileLabel = document.createElement('label');
  coverFileLabel.className = 'admin-file-label';
  coverFileLabel.textContent = 'Subir nueva foto de portada';
  const coverFileInput = document.createElement('input');
  coverFileInput.type = 'file';
  coverFileInput.accept = 'image/jpeg,image/png,image/webp';
  coverFileInput.addEventListener('change', async () => {
    const file = coverFileInput.files?.[0];
    if (!file) return;
    setBusy(true);
    showToast('Comprimiendo y subiendo portada...', 'info');
    try {
      const ref = await uploadMediaAsset(file);
      draft.coverImage = ref;
      if (draft.images.length === 0) {
        draft.images.push(ref);
      }
      showToast('Portada subida correctamente.', 'success');
    } catch (err) {
      showToast(err instanceof Error && !err.message.startsWith('{') ? err.message : getFriendlyErrorMessage(err), 'error');
    } finally {
      setBusy(false);
      renderAdminPanel();
    }
  });
  coverFileLabel.appendChild(coverFileInput);
  coverUploadRow.appendChild(coverFileLabel);

  const coverUrlInput = document.createElement('input');
  coverUrlInput.type = 'text';
  coverUrlInput.maxLength = LIMITS.imageRef;
  coverUrlInput.placeholder = 'O escribe archivo (ej. sskennedy-color.jpg) o URL https://...';
  coverUrlInput.value = draft.coverImage;
  coverUrlInput.addEventListener('change', () => {
    draft.coverImage = coverUrlInput.value.trim();
    applyResolvedBackground(liveCard, draft.coverImage);
  });

  const coverHint = document.createElement('span');
  coverHint.className = 'admin-hint';
  coverHint.textContent = 'Haz clic en cualquier foto del proyecto abajo para usarla como portada de la tarjeta, o sube una nueva.';

  coverControls.append(coverUploadRow, coverUrlInput, coverHint);
  coverBox.append(liveCard, coverControls);

  // Visual Cover Picker Strip (all project gallery photos + current cover)
  const coverCandidates = [];
  const seenRefs = new Set();
  if (draft.coverImage && !seenRefs.has(draft.coverImage)) {
    seenRefs.add(draft.coverImage);
    coverCandidates.push(draft.coverImage);
  }
  draft.images.forEach((imgRef) => {
    if (imgRef && !seenRefs.has(imgRef)) {
      seenRefs.add(imgRef);
      coverCandidates.push(imgRef);
    }
  });

  if (coverCandidates.length > 0) {
    const pickerWrap = document.createElement('div');
    pickerWrap.className = 'admin-cover-picker-wrap';

    const pickerTitle = document.createElement('span');
    pickerTitle.className = 'admin-cover-picker-label';
    pickerTitle.textContent = `Seleccionar imagen para la tarjeta (${coverCandidates.length} disponibles en este proyecto):`;

    const pickerStrip = document.createElement('div');
    pickerStrip.className = 'admin-cover-picker-strip';

    coverCandidates.forEach((ref, idx) => {
      const isSelected = ref === draft.coverImage;
      const optionBtn = document.createElement('button');
      optionBtn.type = 'button';
      optionBtn.className = `admin-cover-option${isSelected ? ' is-selected' : ''}`;
      optionBtn.title = isSelected ? 'Imagen actual de la tarjeta' : 'Usar esta imagen en la tarjeta';
      optionBtn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');

      const thumbImg = document.createElement('img');
      thumbImg.alt = `Opción de portada ${idx + 1}`;
      applyResolvedImg(thumbImg, ref);
      optionBtn.appendChild(thumbImg);

      if (isSelected) {
        const badge = document.createElement('span');
        badge.className = 'admin-cover-option-badge';
        badge.textContent = 'Portada';
        optionBtn.appendChild(badge);
      }

      optionBtn.addEventListener('click', () => {
        draft.coverImage = ref;
        showToast('Imagen de tarjeta actualizada. Recuerda guardar el proyecto.', 'info');
        renderAdminPanel();
      });

      pickerStrip.appendChild(optionBtn);
    });

    pickerWrap.append(pickerTitle, pickerStrip);
    coverBox.appendChild(pickerWrap);
  }

  coverField.append(coverLabel, coverBox);
  form.appendChild(coverField);

  // Gallery Images Section
  const galleryField = document.createElement('div');
  galleryField.className = 'admin-field';
  const galleryLabel = document.createElement('label');
  galleryLabel.textContent = `Galería de fotos del modal (${draft.images.length} / ${LIMITS.imagesMax})`;

  const uploadGalleryRow = document.createElement('div');
  uploadGalleryRow.className = 'admin-upload-row';

  const galleryFileLabel = document.createElement('label');
  galleryFileLabel.className = 'admin-file-label';
  galleryFileLabel.textContent = '+ Subir foto(s) desde dispositivo';
  const galleryFileInput = document.createElement('input');
  galleryFileInput.type = 'file';
  galleryFileInput.accept = 'image/jpeg,image/png,image/webp';
  galleryFileInput.multiple = true;
  galleryFileInput.addEventListener('change', async () => {
    const files = Array.from(galleryFileInput.files || []);
    if (!files.length) return;
    const remaining = LIMITS.imagesMax - draft.images.length;
    const batch = files.slice(0, Math.max(0, remaining));
    if (!batch.length) {
      showToast(`Máximo ${LIMITS.imagesMax} fotos por proyecto.`, 'error');
      return;
    }
    setBusy(true);
    try {
      for (let i = 0; i < batch.length; i += 1) {
        showToast(`Subiendo foto ${i + 1} de ${batch.length}...`, 'info');
        const ref = await uploadMediaAsset(batch[i]);
        draft.images.push(ref);
        if (!draft.coverImage) {
          draft.coverImage = ref;
        }
      }
      showToast('Fotos agregadas a la galería.', 'success');
    } catch (err) {
      showToast(err instanceof Error && !err.message.startsWith('{') ? err.message : getFriendlyErrorMessage(err), 'error');
    } finally {
      setBusy(false);
      renderAdminPanel();
    }
  });
  galleryFileLabel.appendChild(galleryFileInput);
  uploadGalleryRow.appendChild(galleryFileLabel);

  const addUrlRow = document.createElement('div');
  addUrlRow.className = 'admin-add-url-row';
  const addUrlInput = document.createElement('input');
  addUrlInput.type = 'text';
  addUrlInput.maxLength = LIMITS.imageRef;
  addUrlInput.placeholder = 'Agregar por archivo (ej. SSKENNEDY-1.jpg) o URL https://...';
  const addUrlBtn = document.createElement('button');
  addUrlBtn.type = 'button';
  addUrlBtn.className = 'admin-btn admin-btn-secondary admin-btn-sm';
  addUrlBtn.textContent = 'Agregar';
  addUrlBtn.addEventListener('click', () => {
    const val = addUrlInput.value.trim();
    if (!val) return;
    if (!PATTERNS.imageRef.test(val)) {
      showToast('URL o nombre de imagen no válido. Usa https://... o un archivo .jpg/.png/.webp', 'error');
      return;
    }
    if (draft.images.length >= LIMITS.imagesMax) {
      showToast(`Máximo ${LIMITS.imagesMax} fotos por proyecto.`, 'error');
      return;
    }
    draft.images.push(val);
    if (!draft.coverImage) {
      draft.coverImage = val;
    }
    addUrlInput.value = '';
    renderAdminPanel();
  });
  addUrlRow.append(addUrlInput, addUrlBtn);

  const galleryGrid = document.createElement('div');
  galleryGrid.className = 'admin-gallery-grid';

  draft.images.forEach((imgRef, idx) => {
    const isCurrentCover = imgRef === draft.coverImage;
    const card = document.createElement('div');
    card.className = `admin-gallery-card${isCurrentCover ? ' is-cover' : ''}`;

    const img = document.createElement('img');
    img.alt = `Foto ${idx + 1}`;
    applyResolvedImg(img, imgRef);

    const setCoverBtn = document.createElement('button');
    setCoverBtn.type = 'button';
    setCoverBtn.className = `admin-gallery-cover-btn${isCurrentCover ? ' is-active' : ''}`;
    setCoverBtn.textContent = isCurrentCover ? '★ Portada actual' : 'Usar en tarjeta';
    setCoverBtn.disabled = isCurrentCover;
    setCoverBtn.addEventListener('click', () => {
      draft.coverImage = imgRef;
      showToast('Foto seleccionada como portada de tarjeta. Recuerda guardar el proyecto.', 'info');
      renderAdminPanel();
    });

    const actions = document.createElement('div');
    actions.className = 'admin-gallery-actions';

    const leftBtn = document.createElement('button');
    leftBtn.type = 'button';
    leftBtn.textContent = '←';
    leftBtn.disabled = idx === 0;
    leftBtn.addEventListener('click', () => {
      const tmp = draft.images[idx - 1];
      draft.images[idx - 1] = draft.images[idx];
      draft.images[idx] = tmp;
      renderAdminPanel();
    });

    const rightBtn = document.createElement('button');
    rightBtn.type = 'button';
    rightBtn.textContent = '→';
    rightBtn.disabled = idx === draft.images.length - 1;
    rightBtn.addEventListener('click', () => {
      const tmp = draft.images[idx + 1];
      draft.images[idx + 1] = draft.images[idx];
      draft.images[idx] = tmp;
      renderAdminPanel();
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'is-del';
    delBtn.textContent = '×';
    delBtn.addEventListener('click', () => {
      draft.images.splice(idx, 1);
      renderAdminPanel();
    });

    actions.append(leftBtn, rightBtn, delBtn);
    card.append(img, setCoverBtn, actions);
    galleryGrid.appendChild(card);
  });

  galleryField.append(galleryLabel, uploadGalleryRow, addUrlRow, galleryGrid);
  form.appendChild(galleryField);

  // Form Footer
  const footer = document.createElement('div');
  footer.className = 'admin-form-footer';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'admin-btn admin-btn-secondary';
  cancelBtn.textContent = 'Cancelar';
  cancelBtn.addEventListener('click', () => {
    state.editingProjectId = null;
    state.draftProject = null;
    renderAdminPanel();
  });

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'admin-btn admin-btn-primary';
  saveBtn.disabled = state.busy;
  saveBtn.textContent = state.busy ? 'Guardando...' : 'Guardar proyecto';

  footer.append(cancelBtn, saveBtn);
  form.appendChild(footer);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    draft.coverImage = coverUrlInput.value.trim();
    await saveProjectToCloud(draft);
  });

  container.appendChild(form);
}

function renderSiteEditor(container) {
  const cfg = state.siteConfig;
  const form = document.createElement('form');
  form.className = 'admin-form';

  const header = document.createElement('div');
  header.className = 'admin-form-header';
  const h3 = document.createElement('h3');
  h3.textContent = 'Información de secciones y contacto';
  header.appendChild(h3);
  form.appendChild(header);

  const row1 = document.createElement('div');
  row1.className = 'admin-grid-2';

  const brandNameInput = document.createElement('input');
  brandNameInput.type = 'text';
  brandNameInput.maxLength = LIMITS.brandName;
  brandNameInput.required = true;
  brandNameInput.value = cfg.brandName || '';

  const brandHighlightInput = document.createElement('input');
  brandHighlightInput.type = 'text';
  brandHighlightInput.maxLength = LIMITS.brandHighlight;
  brandHighlightInput.value = cfg.brandHighlight || '';

  row1.append(
    createField('Encabezado (Nombre)', brandNameInput),
    createField('Encabezado (Palabra destacada)', brandHighlightInput)
  );
  form.appendChild(row1);

  const subtitleInput = document.createElement('input');
  subtitleInput.type = 'text';
  subtitleInput.maxLength = LIMITS.subtitle;
  subtitleInput.value = cfg.subtitle || '';
  form.appendChild(createField('Subtítulo amarillo del encabezado', subtitleInput));

  const aboutHeadingInput = document.createElement('input');
  aboutHeadingInput.type = 'text';
  aboutHeadingInput.maxLength = LIMITS.aboutHeading;
  aboutHeadingInput.required = true;
  aboutHeadingInput.value = cfg.aboutHeading || '';
  form.appendChild(createField('Título del menú About', aboutHeadingInput));

  const aboutTextInput = document.createElement('textarea');
  aboutTextInput.rows = 7;
  aboutTextInput.required = true;
  aboutTextInput.value = Array.isArray(cfg.aboutParagraphs) ? cfg.aboutParagraphs.join('\n\n') : '';
  form.appendChild(
    createField('Biografía (About)', aboutTextInput, 'Separa los párrafos dejando una línea en blanco (máx. 10 párrafos).')
  );

  const rowContact = document.createElement('div');
  rowContact.className = 'admin-grid-2';

  const emailInput = document.createElement('input');
  emailInput.type = 'email';
  emailInput.maxLength = LIMITS.contactEmail;
  emailInput.required = true;
  emailInput.value = cfg.contactEmail || '';

  const phoneInput = document.createElement('input');
  phoneInput.type = 'text';
  phoneInput.maxLength = LIMITS.whatsappPhone;
  phoneInput.required = true;
  phoneInput.value = cfg.whatsappPhone || '';

  rowContact.append(
    createField('Email visible en About', emailInput),
    createField('Teléfono WhatsApp (con código país)', phoneInput, 'Ejemplo: 56939132270')
  );
  form.appendChild(rowContact);

  const waMsgInput = document.createElement('input');
  waMsgInput.type = 'text';
  waMsgInput.maxLength = LIMITS.whatsappMessage;
  waMsgInput.value = cfg.whatsappMessage || '';
  waMsgInput.placeholder = 'Hola Javier, vi tu portafolio y...';
  form.appendChild(createField('Mensaje prellenado de WhatsApp (opcional)', waMsgInput));

  const rowSocial = document.createElement('div');
  rowSocial.className = 'admin-grid-2';

  const linkedinInput = document.createElement('input');
  linkedinInput.type = 'url';
  linkedinInput.maxLength = LIMITS.socialUrl;
  linkedinInput.value = cfg.linkedinUrl || '';

  const behanceInput = document.createElement('input');
  behanceInput.type = 'url';
  behanceInput.maxLength = LIMITS.socialUrl;
  behanceInput.value = cfg.behanceUrl || '';

  rowSocial.append(
    createField('Enlace LinkedIn', linkedinInput),
    createField('Enlace Behance', behanceInput)
  );
  form.appendChild(rowSocial);

  const cvUrlInput = document.createElement('input');
  cvUrlInput.type = 'text';
  cvUrlInput.maxLength = LIMITS.cvUrl;
  cvUrlInput.placeholder = 'Opcional: https://drive.google.com/... o cv-javier-lopez.pdf';
  cvUrlInput.value = cfg.cvUrl || '';
  form.appendChild(
    createField(
      'Enlace CV en PDF (LinkedIn / Drive / Archivo .pdf)',
      cvUrlInput,
      'Déjalo vacío para usar el CV bilingüe imprimible a PDF integrado, o pega aquí el link a tu PDF exportado desde LinkedIn.'
    )
  );

  const rowFooter = document.createElement('div');
  rowFooter.className = 'admin-grid-2';

  const copyTextInput = document.createElement('input');
  copyTextInput.type = 'text';
  copyTextInput.maxLength = LIMITS.copyrightText;
  copyTextInput.required = true;
  copyTextInput.value = cfg.copyrightText || '';

  const copyHighlightInput = document.createElement('input');
  copyHighlightInput.type = 'text';
  copyHighlightInput.maxLength = LIMITS.copyrightHighlight;
  copyHighlightInput.value = cfg.copyrightHighlight || '';

  rowFooter.append(
    createField('Texto pie de página', copyTextInput),
    createField('Año / Marca destacada en amarillo', copyHighlightInput)
  );
  form.appendChild(rowFooter);

  const footer = document.createElement('div');
  footer.className = 'admin-form-footer';
  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'admin-btn admin-btn-primary';
  saveBtn.disabled = state.busy;
  saveBtn.textContent = state.busy ? 'Guardando...' : 'Guardar secciones';
  footer.appendChild(saveBtn);
  form.appendChild(footer);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    await saveSiteConfigToCloud({
      brandName: brandNameInput.value,
      brandHighlight: brandHighlightInput.value,
      subtitle: subtitleInput.value,
      aboutHeading: aboutHeadingInput.value,
      aboutText: aboutTextInput.value,
      contactEmail: emailInput.value,
      whatsappPhone: phoneInput.value,
      whatsappMessage: waMsgInput.value,
      linkedinUrl: linkedinInput.value,
      behanceUrl: behanceInput.value,
      cvUrl: cvUrlInput.value,
      copyrightText: copyTextInput.value,
      copyrightHighlight: copyHighlightInput.value
    });
  });

  container.appendChild(form);
}

// --- Auth Actions ---
async function handleGoogleSignIn() {
  if (!auth || !googleProvider) return;
  setBusy(true);
  clearToast();
  renderAdminPanel();
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (error) {
    showToast(getFriendlyErrorMessage(error), 'error');
  } finally {
    setBusy(false);
    renderAdminPanel();
  }
}

async function handleSignOut() {
  if (!auth) return;
  try {
    await signOut(auth);
    state.isAdmin = false;
    state.editingProjectId = null;
    state.draftProject = null;
    updateAdminFab();
    await loadCloudProjects();
    renderAdminPanel();
    showToast('Sesión cerrada.', 'info');
  } catch (error) {
    showToast(getFriendlyErrorMessage(error), 'error');
  }
}

// --- Bootstrap ---
function bindUiEvents() {
  const openAboutBtn = document.getElementById('openAdminFromAbout');
  if (openAboutBtn) {
    openAboutBtn.addEventListener('click', openAdminPanel);
  }

  const fab = document.getElementById('adminFab');
  if (fab) {
    fab.addEventListener('click', openAdminPanel);
  }

  const closeBtn = document.getElementById('adminCloseBtn');
  if (closeBtn) {
    closeBtn.addEventListener('click', closeAdminPanel);
  }

  const signOutBtn = document.getElementById('adminSignOutBtn');
  if (signOutBtn) {
    signOutBtn.addEventListener('click', handleSignOut);
  }

  const backdrop = document.getElementById('adminBackdrop');
  if (backdrop) {
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) {
        closeAdminPanel();
      }
    });
  }

  const tabsEl = document.getElementById('adminTabs');
  if (tabsEl) {
    tabsEl.addEventListener('click', (event) => {
      const btn = event.target.closest('.admin-tab');
      if (!btn) return;
      state.activeTab = btn.dataset.tab;
      state.editingProjectId = null;
      state.draftProject = null;
      clearToast();
      renderAdminPanel();
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && state.adminOpen) {
      closeAdminPanel();
    }
  });

  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#admin') {
      openAdminPanel();
    }
  });

  window.addEventListener('jlp:langchange', () => {
    renderSiteConfig();
    renderPortfolioProjects();
  });

  window.addEventListener('load', () => {
    const modalsContainer = document.getElementById('portfolioModals') || document.getElementById('portfolioGrid');
    if (modalsContainer && window.swiffyslider && typeof window.swiffyslider.init === 'function') {
      window.swiffyslider.init(modalsContainer);
    }
  });
}

async function initApp() {
  // 1. Render default portfolio immediately for instant First Contentful Paint
  renderSiteConfig();
  renderPortfolioProjects();
  bindUiEvents();

  if (window.location.hash === '#admin') {
    openAdminPanel();
  }

  // 2. Load Firebase config using relative path (works both on root `/` and GitHub Pages `/repo-name/`)
  try {
    const response = await fetch('./firebase-applet-config.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`No se pudo cargar firebase-applet-config.json (${response.status})`);
    }
    const cfg = await response.json();
    app = initializeApp(cfg);
    auth = getAuth(app);
    db = getFirestore(app, cfg.firestoreDatabaseId);
    googleProvider = new GoogleAuthProvider();

    // Startup Firestore connection check
    testConnection();

    // Auth Readiness Gate
    onAuthStateChanged(auth, async (user) => {
      state.user = user;
      state.isAdmin = await checkAdminStatus(user);
      state.authReady = true;
      updateAdminFab();
      await refreshAllCloudData();
    });
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    state.authReady = true;
    if (state.adminOpen) {
      renderAdminPanel();
      showToast('No se encontró la configuración de Firebase.', 'error');
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
