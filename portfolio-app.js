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
  serverTimestamp
} from 'https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js';
import { DEFAULT_SITE_CONFIG, DEFAULT_PROJECTS } from './default-data.js';

const BOOTSTRAPPED_ADMIN_EMAIL = 'chk.003@gmail.com';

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
  copyrightText: 150,
  copyrightHighlight: 60,
  cardTitle: 120,
  modalTitle: 160,
  caption: 160,
  description: 2500,
  locationYear: 140,
  imageRef: 500,
  imagesMax: 24,
  mediaDataUrlMax: 400000,
  mediaFileNameMax: 160
};

const PATTERNS = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  phone: /^[0-9+\-\s]+$/,
  httpsUrl: /^https:\/\/.*$/,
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

function applyResolvedBackground(el, imageRef) {
  if (!imageRef) return;
  if (!imageRef.startsWith('media:')) {
    el.style.backgroundImage = `url("${imageRef.replace(/"/g, '\\"')}")`;
    return;
  }
  resolveImageSrc(imageRef).then((src) => {
    if (src) {
      el.style.backgroundImage = `url("${src}")`;
    }
  });
}

function applyResolvedImg(imgEl, imageRef) {
  if (!imageRef) return;
  if (!imageRef.startsWith('media:')) {
    imgEl.src = imageRef;
    return;
  }
  resolveImageSrc(imageRef).then((src) => {
    if (src) {
      imgEl.src = src;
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
  const cfg = state.siteConfig;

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
  }

  const linkedinEl = document.getElementById('linkedinLink');
  if (linkedinEl) {
    if (cfg.linkedinUrl) {
      linkedinEl.href = cfg.linkedinUrl;
      linkedinEl.parentElement.style.display = '';
    } else {
      linkedinEl.parentElement.style.display = 'none';
    }
  }

  const behanceEl = document.getElementById('behanceLink');
  if (behanceEl) {
    if (cfg.behanceUrl) {
      behanceEl.href = cfg.behanceUrl;
      behanceEl.parentElement.style.display = '';
    } else {
      behanceEl.parentElement.style.display = 'none';
    }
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

function renderPortfolioProjects() {
  const grid = document.getElementById('portfolioGrid');
  if (!grid) return;

  const sorted = [...state.projects]
    .filter((p) => state.isAdmin || p.visible !== false)
    .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));

  grid.textContent = '';
  const fragment = document.createDocumentFragment();

  sorted.forEach((proj) => {
    const modalId = `modal-${proj.id}`;

    // 1. Project Square Card
    const card = document.createElement('a');
    card.href = `#${modalId}`;
    card.className = proj.visible === false ? 'item is-hidden-draft' : 'item';
    card.dataset.projectId = proj.id;
    applyResolvedBackground(card, proj.coverImage);

    appendMultilineText(card, proj.cardTitle);

    if (proj.visible === false && state.isAdmin) {
      const badge = document.createElement('span');
      badge.className = 'item-draft-badge';
      badge.textContent = 'Oculto';
      card.appendChild(badge);
    }

    const caption = document.createElement('p');
    caption.className = 'caption';
    caption.textContent = proj.caption;
    card.appendChild(caption);

    // 2. Project Detail Modal
    const modal = document.createElement('div');
    modal.id = modalId;
    modal.className = 'modal';

    const content = document.createElement('div');
    content.className = 'modal-contenido';

    const slider = document.createElement('div');
    slider.className =
      'swiffy-slider slider-item-ratio-3x4 slider-item-nogap slider-item-nosnap slider-nav-dark slider-nav-visible slider-nav-page slider-indicators-square slider-indicators-dark slider-indicators-outside slider-indicators-highlight slider-indicators-sm';
    slider.style.setProperty('--swiffy-slider-nav-light', 'b');

    const closeLink = document.createElement('a');
    closeLink.href = '#';
    closeLink.setAttribute('aria-label', 'Cerrar proyecto');
    closeLink.textContent = '\u00d7';

    const heading = document.createElement('h2');
    heading.textContent = proj.modalTitle;

    const ul = document.createElement('ul');
    ul.className = 'slider-container';

    const gallery = Array.isArray(proj.images) && proj.images.length > 0 ? proj.images : [proj.coverImage];
    gallery.forEach((imgRef, idx) => {
      const li = document.createElement('li');
      const img = document.createElement('img');
      img.alt = `${proj.modalTitle} - ${idx + 1}`;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.style.maxWidth = '100%';
      img.style.height = 'auto';
      applyResolvedImg(img, imgRef);
      li.appendChild(img);
      ul.appendChild(li);
    });

    const prevBtn = document.createElement('button');
    prevBtn.type = 'button';
    prevBtn.className = 'slider-nav';
    prevBtn.setAttribute('aria-label', 'Imagen anterior');

    const nextBtn = document.createElement('button');
    nextBtn.type = 'button';
    nextBtn.className = 'slider-nav slider-nav-next';
    nextBtn.setAttribute('aria-label', 'Imagen siguiente');

    const descP = document.createElement('p');
    appendMultilineText(descP, proj.description);
    if (proj.locationYear) {
      descP.appendChild(document.createElement('br'));
      descP.appendChild(document.createElement('br'));
      const locStrong = document.createElement('strong');
      locStrong.textContent = proj.locationYear;
      descP.appendChild(locStrong);
    }

    const indicators = document.createElement('div');
    indicators.className = 'slider-indicators';
    const dotCount = Math.min(Math.max(gallery.length, 1), 12);
    for (let i = 0; i < dotCount; i += 1) {
      const dot = document.createElement('button');
      if (i === 0) dot.className = 'active';
      dot.setAttribute('aria-label', `Diapositiva ${i + 1}`);
      indicators.appendChild(dot);
    }

    slider.appendChild(closeLink);
    slider.appendChild(heading);
    slider.appendChild(ul);
    slider.appendChild(prevBtn);
    slider.appendChild(nextBtn);
    slider.appendChild(descP);
    slider.appendChild(indicators);

    content.appendChild(slider);
    modal.appendChild(content);

    fragment.appendChild(card);
    fragment.appendChild(modal);
  });

  grid.appendChild(fragment);

  // Re-initialize Swiffy Slider on freshly created modal sliders
  if (window.swiffyslider && typeof window.swiffyslider.init === 'function') {
    window.swiffyslider.init(grid);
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
      state.projects = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
      renderPortfolioProjects();
    } else {
      state.hasCloudProjects = false;
      state.projects = DEFAULT_PROJECTS.map((p) => ({ ...p, images: [...p.images] }));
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
    throw new Error('La URL de Behance debe comenzar con https://');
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
  const coverImage = String(draft.coverImage || '').trim().slice(0, LIMITS.imageRef);
  const images = (Array.isArray(draft.images) ? draft.images : [])
    .map((ref) => String(ref || '').trim().slice(0, LIMITS.imageRef))
    .filter(Boolean)
    .slice(0, LIMITS.imagesMax);
  const order = Math.max(0, Math.min(10000, Math.round(Number(draft.order) || 0)));
  const visible = Boolean(draft.visible);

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
      coverImage,
      images,
      order,
      visible,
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
    coverImage,
    images,
    order,
    visible,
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

async function moveProjectOrder(index, direction) {
  if (!state.hasCloudProjects || !state.isAdmin) {
    showToast('Primero importa tus proyectos a la nube para reordenarlos.', 'info');
    return;
  }
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= state.projects.length) return;

  const current = state.projects[index];
  const neighbor = state.projects[targetIndex];
  const currentOrder = Number.isInteger(current.order) ? current.order : index;
  const neighborOrder = Number.isInteger(neighbor.order) ? neighbor.order : targetIndex;
  const newCurrentOrder = currentOrder === neighborOrder ? targetIndex : neighborOrder;
  const newNeighborOrder = currentOrder === neighborOrder ? index : currentOrder;

  setBusy(true);
  try {
    try {
      await updateDoc(doc(db, 'projects', current.id), {
        order: newCurrentOrder,
        updatedAt: serverTimestamp()
      });
      await updateDoc(doc(db, 'projects', neighbor.id), {
        order: newNeighborOrder,
        updatedAt: serverTimestamp()
      });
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
      coverImage: '',
      images: [],
      order: 0,
      visible: true
    };
    clearToast();
    renderAdminPanel();
  });

  toolbar.append(count, newBtn);
  container.appendChild(toolbar);

  const list = document.createElement('div');
  list.className = 'admin-project-list';

  state.projects.forEach((proj, index) => {
    const row = document.createElement('div');
    row.className = 'admin-project-row';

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

    const status = document.createElement('span');
    status.className = `admin-status-tag ${proj.visible === false ? 'is-hidden' : 'is-visible'}`;
    status.textContent = proj.visible === false ? 'Oculto' : 'Visible';

    meta.append(title, sub, status);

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
      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'admin-btn admin-btn-secondary admin-btn-sm';
      upBtn.title = 'Subir';
      upBtn.disabled = state.busy || index === 0 || !state.hasCloudProjects;
      upBtn.textContent = '↑';
      upBtn.addEventListener('click', () => moveProjectOrder(index, -1));

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'admin-btn admin-btn-secondary admin-btn-sm';
      downBtn.title = 'Bajar';
      downBtn.disabled = state.busy || index === state.projects.length - 1 || !state.hasCloudProjects;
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
        state.editingProjectId = proj.id;
        state.draftProject = {
          cardTitle: proj.cardTitle || '',
          modalTitle: proj.modalTitle || '',
          caption: proj.caption || '',
          description: proj.description || '',
          locationYear: proj.locationYear || '',
          coverImage: proj.coverImage || '',
          images: Array.isArray(proj.images) ? [...proj.images] : [],
          order: Number.isInteger(proj.order) ? proj.order : index,
          visible: proj.visible !== false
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

      actions.append(upBtn, downBtn, visBtn, editBtn, delBtn);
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

  // Order & visibility row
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

  const visWrap = document.createElement('label');
  visWrap.className = 'admin-checkbox-row';
  const visCheckbox = document.createElement('input');
  visCheckbox.type = 'checkbox';
  visCheckbox.checked = draft.visible !== false;
  visCheckbox.addEventListener('change', () => {
    draft.visible = visCheckbox.checked;
  });
  visWrap.append(visCheckbox, document.createTextNode('Visible para visitantes públicos'));

  gridMeta.append(
    createField('Posición (0 = primero)', orderInput),
    createField('Visibilidad', visWrap)
  );
  form.appendChild(gridMeta);

  // Cover Image Section
  const coverField = document.createElement('div');
  coverField.className = 'admin-field';
  const coverLabel = document.createElement('label');
  coverLabel.textContent = 'Imagen de portada (cuadrada 1:1)';

  const coverBox = document.createElement('div');
  coverBox.className = 'admin-cover-box';

  const coverPreview = document.createElement('img');
  coverPreview.className = 'admin-cover-preview';
  coverPreview.alt = 'Vista previa de portada';
  applyResolvedImg(coverPreview, draft.coverImage);

  const coverControls = document.createElement('div');
  coverControls.className = 'admin-cover-controls';

  const coverUploadRow = document.createElement('div');
  coverUploadRow.className = 'admin-upload-row';

  const coverFileLabel = document.createElement('label');
  coverFileLabel.className = 'admin-file-label';
  coverFileLabel.textContent = 'Subir foto de portada';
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
    applyResolvedImg(coverPreview, draft.coverImage);
  });

  coverControls.append(coverUploadRow, coverUrlInput);
  coverBox.append(coverPreview, coverControls);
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
    const card = document.createElement('div');
    card.className = 'admin-gallery-card';

    const img = document.createElement('img');
    img.alt = `Foto ${idx + 1}`;
    applyResolvedImg(img, imgRef);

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
    card.append(img, actions);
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

  window.addEventListener('load', () => {
    const grid = document.getElementById('portfolioGrid');
    if (grid && window.swiffyslider && typeof window.swiffyslider.init === 'function') {
      window.swiffyslider.init(grid);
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
