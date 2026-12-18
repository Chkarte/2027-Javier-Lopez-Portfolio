// Bilingual (EN/ES) Content Dictionary & Grammar-Proofread Copy for Javier López Portfolio

export const SITE_TRANSLATIONS = {
  en: {
    brandName: 'JAVIER LOPEZ',
    brandHighlight: 'PORTFOLIO',
    subtitle: 'Art Direction & Display Strategy',
    aboutHeading: 'Hello!',
    aboutParagraphs: [
      'Welcome to my portfolio. My name is Javier Alejandro López, an Art Director from Venezuela now based in Santiago, Chile. I focus on display strategy and brand experiences—from concept to execution. Over the past few years, I’ve led the creative development of retail spaces and product exhibitions for Sony, including the full redesign of the Sony Store and interactive displays across major malls in Chile.',
      'My work blends visual storytelling with strategic thinking to create spaces that not only look great, but also connect meaningfully with people. Whether launching a new product line, designing immersive experiences, or reimagining how a brand shows up in-store, I bring ideas to life in a bold and purposeful way.',
      'In this portfolio, you’ll find a curated selection of my recent work, including Display Development, Graphic Design, Illustration, and Experimental Personal Projects that showcase my range across different mediums.',
      'If you’d like to get in touch, feel free to reach out via WhatsApp or email—I’d love to connect!'
    ],
    copyrightText: 'All rights reserved to Javier López',
    skipLink: 'Skip to portfolio projects',
    openMenuLabel: 'Open About and contact menu',
    closeMenuLabel: 'Close About menu',
    whatsappLabel: 'Contact Javier López on WhatsApp',
    viewProjectPrefix: 'View project',
    closeProjectPrefix: 'Close project',
    prevImagePrefix: 'Previous image of',
    nextImagePrefix: 'Next image of',
    slideLabel: (n, title) => `View image ${n} of ${title}`,
    galleryLabel: (title) => `Image gallery for ${title}`,
    imageAlt: (title, caption, loc, idx, total) =>
      `${title} — ${caption}${loc ? ` (${loc})` : ''}, image ${idx} of ${total} by Javier López`,
    draftBadge: 'Hidden',
    darkModeOn: 'Switch to dark mode',
    darkModeOff: 'Switch to light mode',
    langSwitchLabel: 'Cambiar idioma a español',
    langBadge: 'ES',
    filterAriaLabel: 'Filter portfolio projects by category',
    filters: {
      all: 'All',
      retail: 'Display & Retail',
      branding: 'Graphic & Branding',
      illustration: 'Illustration & Art'
    },
    filtersShort: {
      all: 'All',
      retail: 'Display',
      branding: 'Graphic',
      illustration: 'Illustration'
    },
    copyLink: 'Copy link',
    linkCopied: 'Copied!',
    copyLinkAria: (title) => `Copy direct link to ${title}`,
    zoomImageAria: 'Open full-screen photo zoom',
    zoomHint: 'Tap photo to zoom',
    cvDownloadBtn: 'Download CV (PDF)',
    cvDownloadAria: 'Download or print Javier López CV in PDF format',
    emptyCategory: 'No projects in this category yet.',
    kpiRole: 'Role',
    kpiChannel: 'Channel',
    kpiImpact: 'Scope & Impact',
    prevProject: 'Previous',
    nextProject: 'Next',
    prevProjectAria: (title) => `Previous project: ${title}`,
    nextProjectAria: (title) => `Next project: ${title}`,
    projectNavAria: 'Navigate between portfolio projects'
  },
  es: {
    brandName: 'JAVIER LOPEZ',
    brandHighlight: 'PORTAFOLIO',
    subtitle: 'Dirección de Arte & Display',
    aboutHeading: '¡Hola!',
    aboutParagraphs: [
      'Bienvenido a mi portafolio. Mi nombre es Javier Alejandro López, Director de Arte venezolano radicado en Santiago, Chile. Me especializo en estrategia de exhibición y experiencias de marca, desde el concepto hasta la ejecución. Durante los últimos años he liderado el desarrollo creativo de espacios retail y exhibiciones de producto para Sony, incluyendo el rediseño integral de Sony Store y exhibiciones interactivas en los principales centros comerciales de Chile.',
      'Mi trabajo combina narrativa visual con pensamiento estratégico para crear espacios que no solo destacan estéticamente, sino que conectan genuinamente con las personas. Ya sea lanzando una nueva línea de productos, diseñando experiencias inmersivas o reimaginando cómo una marca se presenta en punto de venta, doy vida a las ideas de forma audaz y con propósito.',
      'En este portafolio encontrarás una selección curada de mis trabajos recientes, incluyendo Desarrollo de Exhibiciones (Display), Diseño Gráfico, Ilustración y Proyectos Personales Experimentales que muestran mi versatilidad en distintos medios.',
      'Si deseas ponerte en contacto, puedes escribirme por WhatsApp o correo electrónico. ¡Será un gusto conversar!'
    ],
    copyrightText: 'Todos los derechos reservados a Javier López',
    skipLink: 'Saltar a los proyectos del portafolio',
    openMenuLabel: 'Abrir menú Acerca de y contacto',
    closeMenuLabel: 'Cerrar menú Acerca de',
    whatsappLabel: 'Contactar a Javier López por WhatsApp',
    viewProjectPrefix: 'Ver proyecto',
    closeProjectPrefix: 'Cerrar proyecto',
    prevImagePrefix: 'Imagen anterior de',
    nextImagePrefix: 'Imagen siguiente de',
    slideLabel: (n, title) => `Ver imagen ${n} de ${title}`,
    galleryLabel: (title) => `Galería de imágenes de ${title}`,
    imageAlt: (title, caption, loc, idx, total) =>
      `${title} — ${caption}${loc ? ` (${loc})` : ''}, imagen ${idx} de ${total} por Javier López`,
    draftBadge: 'Oculto',
    darkModeOn: 'Activar modo oscuro',
    darkModeOff: 'Activar modo claro',
    langSwitchLabel: 'Switch language to English',
    langBadge: 'EN',
    filterAriaLabel: 'Filtrar proyectos del portafolio por categoría',
    filters: {
      all: 'Todos',
      retail: 'Display y Retail',
      branding: 'Diseño Gráfico',
      illustration: 'Ilustración y Arte'
    },
    filtersShort: {
      all: 'Todos',
      retail: 'Display',
      branding: 'Gráfico',
      illustration: 'Ilustración'
    },
    copyLink: 'Copiar enlace',
    linkCopied: '¡Copiado!',
    copyLinkAria: (title) => `Copiar enlace directo a ${title}`,
    zoomImageAria: 'Ampliar foto en pantalla completa',
    zoomHint: 'Toca una foto para ampliar',
    cvDownloadBtn: 'Descargar CV (PDF)',
    cvDownloadAria: 'Descargar o imprimir el CV de Javier López en PDF',
    emptyCategory: 'Aún no hay proyectos en esta categoría.',
    kpiRole: 'Rol',
    kpiChannel: 'Canal / PDV',
    kpiImpact: 'Alcance e Impacto',
    prevProject: 'Anterior',
    nextProject: 'Siguiente',
    prevProjectAria: (title) => `Proyecto anterior: ${title}`,
    nextProjectAria: (title) => `Proyecto siguiente: ${title}`,
    projectNavAria: 'Navegar entre proyectos del portafolio'
  }
};

// Proofread English overrides & natural Spanish translations keyed by default project ID
export const PROJECT_TRANSLATIONS = {
  'project-29': {
    en: {
      cardTitle: 'SONY STORE\nKENNEDY',
      modalTitle: 'Sony Store Kennedy',
      caption: 'Project Direction, Display, Visual Merchandising',
      description:
        'I led the redesign of Sony Store Kennedy so visitors can experience the brand like never before—through a modern, interactive space that feels more connected to people. It is an environment crafted to inspire, engage, and bring Sony even closer to its audience.',
      locationYear: 'Sony Store Kennedy, Chile 2025',
      role: 'Project Lead, Art Direction & Visual Merchandising',
      channel: 'Sony Store Flagship — Kennedy, Santiago',
      impact: 'End-to-end flagship redesign integrating interactive demo zones, shopper flow & global Sony brand standards'
    },
    es: {
      cardTitle: 'SONY STORE\nKENNEDY',
      modalTitle: 'Sony Store Kennedy',
      caption: 'Dirección de Proyecto, Display, Visual Merchandising',
      description:
        'Lideré el rediseño de Sony Store Kennedy para ofrecer una experiencia de marca renovada a través de un espacio moderno, interactivo y cercano. Un entorno concebido para inspirar, conectar y acercar la tecnología de Sony a las personas.',
      locationYear: 'Sony Store Kennedy, Chile 2025',
      role: 'Líder de Proyecto, Dirección de Arte y Visual Merchandising',
      channel: 'Sony Store Flagship — Kennedy, Santiago',
      impact: 'Rediseño integral de tienda integrando zonas de demo interactivas, recorrido shopper y estándares globales de marca'
    }
  },
  'project-28': {
    en: {
      cardTitle: 'MULTI-CATEGORY DISPLAY TABLE\nPARIS COSTANERA CENTER',
      modalTitle: 'Multi-Category Display Table — Paris Costanera Center',
      caption: 'Project Direction, Display, Visual Merchandising',
      description:
        'An interactive display table created to showcase a curated selection of Sony speakers and headphones across multiple categories. The layout invites hands-on exploration, allowing shoppers to test and compare products directly on the spot.',
      locationYear: 'Paris Costanera Center, Chile 2024',
      role: 'Project Lead & Display Strategy',
      channel: 'Department Store — Paris Costanera Center',
      impact: 'Multi-category audio experience table engineered for hands-on product comparison and higher shopper dwell time'
    },
    es: {
      cardTitle: 'MESA MULTICATEGORÍA\nPARIS COSTANERA CENTER',
      modalTitle: 'Mesa de Exhibición Multicategoría — Paris Costanera Center',
      caption: 'Dirección de Proyecto, Display, Visual Merchandising',
      description:
        'Mesa interactiva creada para exhibir una selección de parlantes y audífonos Sony de distintas categorías. Su distribución invita a la exploración directa, permitiendo a los clientes probar y comparar los productos en el punto de venta.',
      locationYear: 'Paris Costanera Center, Chile 2024',
      role: 'Líder de Proyecto y Estrategia de Display',
      channel: 'Tienda por Departamentos — Paris Costanera Center',
      impact: 'Mesa interactiva multicategoría diseñada para comparación directa de audio y mayor tiempo de permanencia en PDV'
    }
  },
  'project-27': {
    en: {
      cardTitle: 'ULT AND XPLOD WALL\nSONY STORE COSTANERA CENTER',
      modalTitle: 'ULT & XPLOD Wall — Sony Store Costanera Center',
      caption: 'Project Direction, Display, Visual Merchandising',
      description:
        'The ULT space was designed to showcase Sony’s powerful new audio systems through bold visuals and hands-on demos, letting visitors fully experience the energy and acoustic impact of the lineup.\n\nThe XPLOD area focused on car audio, recreating an in-car listening environment where users could feel the deep bass and clarity that define XPLOD.\n\nBoth installations delivered immersive brand experiences, elevating customer engagement and product visibility in a high-traffic, premium retail setting.',
      locationYear: 'Sony Store Costanera Center, Chile 2024',
      role: 'Project Direction & Retail Exhibition Design',
      channel: 'Sony Store — Costanera Center (High-Traffic Mall)',
      impact: 'Dual experiential wall uniting ULT & XPLOD audio lines with live sound demos and high-impact in-store visibility'
    },
    es: {
      cardTitle: 'MURO ULT Y XPLOD\nSONY STORE COSTANERA CENTER',
      modalTitle: 'Muro ULT y XPLOD — Sony Store Costanera Center',
      caption: 'Dirección de Proyecto, Display, Visual Merchandising',
      description:
        'El espacio ULT fue diseñado para presentar los nuevos sistemas de audio de Sony mediante gráficos potentes y demostraciones interactivas, permitiendo vivir de cerca la energía y calidad sonora de la línea.\n\nEl área XPLOD se enfocó en audio para automóviles, recreando una experiencia de cabina para apreciar los graves profundos y la claridad que caracterizan a la marca.\n\nAmbas exhibiciones lograron experiencias inmersivas que potenciaron la interacción y visibilidad de producto en un entorno retail de alto tráfico.',
      locationYear: 'Sony Store Costanera Center, Chile 2024',
      role: 'Dirección de Proyecto y Diseño de Exhibición Retail',
      channel: 'Sony Store — Costanera Center (Mall de Alto Tráfico)',
      impact: 'Muro experiencial dual para líneas ULT y XPLOD con demos sonoras en vivo y alto impacto visual en tienda'
    }
  },
  'project-26': {
    en: {
      cardTitle: 'SOUNDBAR WALL\nCOMPARISON\nSONY STORE MARINA',
      modalTitle: 'Soundbar Wall Comparison — Sony Store Marina (Viña)',
      caption: 'Project Direction, Display, Visual Merchandising',
      description:
        'Carefully planned and executed to present a range of Sony soundbars in a cascading layout. The design provides customers with an intuitive, immersive way to compare models across design, features, and audio performance.',
      locationYear: 'Sony Store Boulevard Mall Marina (Viña del Mar), Chile 2024',
      role: 'Display Strategy & Visual Merchandising',
      channel: 'Sony Store — Boulevard Mall Marina, Viña del Mar',
      impact: 'Cascading comparison wall built to simplify soundbar range differentiation and guided consultative selling'
    },
    es: {
      cardTitle: 'MURO COMPARATIVO SOUNDBARS\nSONY STORE MARINA',
      modalTitle: 'Muro Comparativo de Soundbars — Sony Store Marina (Viña)',
      caption: 'Dirección de Proyecto, Display, Visual Merchandising',
      description:
        'Exhibición planificada y ejecutada para presentar una gama de barras de sonido Sony en formato escalonado. Su objetivo fue ofrecer a los clientes una forma clara e inmersiva de comparar diseño, prestaciones y calidad de audio.',
      locationYear: 'Sony Store Boulevard Mall Marina (Viña del Mar), Chile 2024',
      role: 'Estrategia de Display y Visual Merchandising',
      channel: 'Sony Store — Boulevard Mall Marina, Viña del Mar',
      impact: 'Muro escalonado diseñado para diferenciar la gama de soundbars y facilitar la venta consultiva en punto de venta'
    }
  },
  'project-25': {
    en: {
      cardTitle: 'SONY CORNER RENEWAL\nPARIS PARQUE ARAUCO',
      modalTitle: 'Sony Corner Renewal — Paris Parque Arauco',
      caption: 'Project Direction, Display, Visual Merchandising',
      description:
        'A full renovation of the Sony corner at Paris Parque Arauco to elevate the shopper experience and align with the brand’s global identity. The refreshed space features an open, modern layout with updated fixtures, enhanced lighting, and dedicated audio and video zones.',
      locationYear: 'Paris Parque Arauco, Chile 2023',
      role: 'Retail Redesign Lead & Visual Merchandising',
      channel: 'Department Store Corner — Paris Parque Arauco',
      impact: 'Full corner modernization aligning fixtures, lighting, and dedicated audio/video zones with global brand guidelines'
    },
    es: {
      cardTitle: 'RENOVACIÓN CORNER SONY\nPARIS PARQUE ARAUCO',
      modalTitle: 'Renovación Corner Sony — Paris Parque Arauco',
      caption: 'Dirección de Proyecto, Display, Visual Merchandising',
      description:
        'Renovación integral del corner Sony en Paris Parque Arauco para mejorar la experiencia del cliente y alinearla con la imagen global de la marca. Incorpora un diseño abierto y contemporáneo con mobiliario actualizado, iluminación optimizada y zonas dedicadas de audio y video.',
      locationYear: 'Paris Parque Arauco, Chile 2023',
      role: 'Líder de Rediseño Retail y Visual Merchandising',
      channel: 'Corner Multitienda — Paris Parque Arauco',
      impact: 'Modernización completa de mobiliario, iluminación y zonas de audio/video alineada al estándar global de Sony'
    }
  },
  'project-24': {
    en: {
      cardTitle: 'NEW SONY CORNER\nPARIS PLAZA EL TRÉBOL',
      modalTitle: 'New Sony Corner — Paris Plaza El Trébol',
      caption: 'Project Direction, Display, Visual Merchandising',
      description:
        'A dedicated Sony exhibition created in a prominent corner of a major regional shopping mall in Chile. Designed to showcase Sony’s latest audio innovations, the space integrated interactive displays, live demos, and hands-on stations to strengthen regional brand presence and direct customer engagement.',
      locationYear: 'Paris Mall Plaza El Trébol (Concepción), Chile 2023',
      role: 'Project Direction & Regional Retail Rollout',
      channel: 'Department Store — Paris Mall Plaza El Trébol, Concepción',
      impact: 'Regional flagship corner deployment strengthening Sony audio presence through interactive live demo stations'
    },
    es: {
      cardTitle: 'NUEVO CORNER SONY\nPARIS PLAZA EL TRÉBOL',
      modalTitle: 'Nuevo Corner Sony — Paris Plaza El Trébol',
      caption: 'Dirección de Proyecto, Display, Visual Merchandising',
      description:
        'Exhibición integral de Sony desarrollada en un corner estratégico de uno de los principales centros comerciales del sur de Chile. El espacio integró exhibidores interactivos, demostraciones en vivo y estaciones de prueba para fortalecer la presencia regional de marca y la conexión directa con el público.',
      locationYear: 'Paris Mall Plaza El Trébol (Concepción), Chile 2023',
      role: 'Dirección de Proyecto y Despliegue Retail Regional',
      channel: 'Multitienda — Paris Mall Plaza El Trébol, Concepción',
      impact: 'Implementación de corner regional con estaciones de prueba en vivo para potenciar presencia de marca en regiones'
    }
  },
  'project-23': {
    en: {
      cardTitle: 'SOUNDBAR WALL\nCOMPARISON\nPARIS ALTO LAS CONDES',
      modalTitle: 'Soundbar Wall Comparison — Paris Alto Las Condes',
      caption: 'Project Direction, Display, Visual Merchandising',
      description:
        'A custom exhibition developed to display and compare multiple Sony soundbars side by side, allowing shoppers to effortlessly switch between models and evaluate acoustic quality, features, and performance.',
      locationYear: 'Paris Alto Las Condes, Chile 2022',
      role: 'Display Strategy & Shopper Experience Design',
      channel: 'Department Store — Paris Alto Las Condes',
      impact: 'Side-by-side interactive comparison display enabling instant switching across soundbar models at point of sale'
    },
    es: {
      cardTitle: 'MURO COMPARATIVO SOUNDBARS\nPARIS ALTO LAS CONDES',
      modalTitle: 'Muro Comparativo de Soundbars — Paris Alto Las Condes',
      caption: 'Dirección de Proyecto, Display, Visual Merchandising',
      description:
        'Exhibición especialmente diseñada para comparar diferentes barras de sonido Sony lado a lado, permitiendo a los visitantes alternar entre modelos con facilidad para evaluar calidad de audio, funciones y potencia.',
      locationYear: 'Paris Alto Las Condes, Chile 2022',
      role: 'Estrategia de Display y Experiencia Shopper',
      channel: 'Multitienda — Paris Alto Las Condes',
      impact: 'Exhibidor comparativo interactivo lado a lado para alternar entre modelos de soundbars en tiempo real en PDV'
    }
  },
  'project-22': {
    en: {
      cardTitle: 'ILLUSTRATOR\nAT PENJI',
      modalTitle: 'Illustrator at Penji',
      caption: 'Art Direction, Illustration',
      description:
        'As an illustrator for Penji, I crafted custom illustrations on demand, translating client briefs into distinct visual stories.',
      locationYear: 'Penji, USA 2022'
    },
    es: {
      cardTitle: 'ILUSTRADOR\nEN PENJI',
      modalTitle: 'Ilustrador en Penji',
      caption: 'Dirección de Arte, Ilustración',
      description:
        'Como ilustrador para Penji, desarrollé piezas a medida bajo demanda, transformando ideas y conceptos de clientes en historias visuales únicas.',
      locationYear: 'Penji, EE. UU. 2022'
    }
  },
  'project-3': {
    en: {
      cardTitle: 'SONY STORE\nPREMIUM IDENTITY PROGRAM',
      modalTitle: 'Sony Store Premium Identity Program',
      caption: 'Art Direction, Brand Identity, Visual Strategy',
      description:
        'A visual display strategy designed to highlight the value of Premium products and programs inside Sony Stores—differentiating flagship models at a glance and driving immediate consumer recognition.',
      locationYear: 'Sony Store, Chile 2018'
    },
    es: {
      cardTitle: 'PROGRAMA IDENTIDAD PREMIUM\nSONY STORE',
      modalTitle: 'Programa de Identidad Premium — Sony Store',
      caption: 'Dirección de Arte, Identidad Corporativa, Estrategia Visual',
      description:
        'Estrategia visual diseñada para destacar los beneficios de los productos y programas Premium dentro de Sony Store, diferenciando las líneas tope de gama y generando reconocimiento inmediato en el consumidor.',
      locationYear: 'Sony Store, Chile 2018'
    }
  },
  'project-7': {
    en: {
      cardTitle: 'RECYCLED\nTOY DESIGN',
      modalTitle: 'Recycled Toy Design',
      caption: 'Art Direction, Toy Design',
      description:
        'Personal project repurposing recycled plastic materials to build articulated prototypes of collectible designer toys.',
      locationYear: 'Personal Project, Spain 2013'
    },
    es: {
      cardTitle: 'DISEÑO DE JUGUETES\nRECICLADOS',
      modalTitle: 'Diseño de Juguetes Reciclados',
      caption: 'Dirección de Arte, Diseño de Juguetes',
      description:
        'Proyecto personal basado en la reutilización de plástico reciclado para crear prototipos articulados de juguetes coleccionables.',
      locationYear: 'Proyecto Personal, España 2013'
    }
  },
  'project-8': {
    en: {
      cardTitle: 'SONY TRUE WIRELESS\nHEADPHONES DISPLAY',
      modalTitle: 'Sony True Wireless Headphones Display',
      caption: 'Art Direction, Industrial Design',
      description:
        'Modular, adaptable display furniture designed for marketing activations inside Sony Stores. In this edition, the totem introduced Sony’s new lineup of true wireless earbuds while integrating seamlessly into the permanent store layout.',
      locationYear: 'Sony Store, Chile 2018'
    },
    es: {
      cardTitle: 'EXHIBIDOR AUDÍFONOS\nSONY TRUE WIRELESS',
      modalTitle: 'Exhibidor Sony True Wireless',
      caption: 'Dirección de Arte, Diseño Industrial',
      description:
        'Mobiliario de exhibición desmontable y adaptable para diversas activaciones dentro de Sony Store. En este proyecto se utilizó para lanzar la nueva línea de audífonos inalámbricos, integrándose al mobiliario permanente de tienda.',
      locationYear: 'Sony Store, Chile 2018'
    }
  },
  'project-11': {
    en: {
      cardTitle: 'PIZZA RESTAURANT\nSERVICE COUNTER',
      modalTitle: 'Pizza Restaurant Service Counter',
      caption: 'Art Direction, Industrial Design',
      description:
        'Modular service counter designed to streamline pizza preparation and handling. Balancing functional food storage with clean aesthetics, its understated form was accented with warm tones aligned with the pizzeria’s brand identity.',
      locationYear: 'Pizzas La Central, Chile 2021'
    },
    es: {
      cardTitle: 'MESÓN DE ATENCIÓN\nPIZZERÍA LA CENTRAL',
      modalTitle: 'Mesón de Atención — Pizzería La Central',
      caption: 'Dirección de Arte, Diseño Industrial',
      description:
        'Mobiliario modular diseñado para facilitar la manipulación y producción de pizzas. Combinando ergonomía y almacenamiento funcional, su estilo sobrio se realzó con colores cálidos alineados con el look & feel de la pizzería.',
      locationYear: 'Pizzas La Central, Chile 2021'
    }
  },
  'project-19': {
    en: {
      cardTitle: 'PIZZAS\nLA CENTRAL\nIDENTITY',
      modalTitle: 'Pizzas La Central Identity',
      caption: 'Art Direction, Brand Identity',
      description:
        'A vibrant visual identity grounded in green, red, and white—evoking Italian culinary heritage at the core of every touchpoint. Its structured graphic system positions the brand with franchise-level authority, enabling it to compete on equal footing with established chains.',
      locationYear: 'Pizzas La Central, Chile 2021'
    },
    es: {
      cardTitle: 'IDENTIDAD\nPIZZAS LA CENTRAL',
      modalTitle: 'Identidad Visual — Pizzas La Central',
      caption: 'Dirección de Arte, Identidad Corporativa',
      description:
        'Identidad visual creada con colores vibrantes que comunican directamente el producto y su origen italiano mediante verde, rojo y blanco. Su sistema gráfico posiciona la marca con estética de franquicia para competir de igual a igual con cadenas consolidadas.',
      locationYear: 'Pizzas La Central, Chile 2021'
    }
  },
  'project-16': {
    en: {
      cardTitle: 'SONY HEADPHONES\nLAUNCH CAMPAIGN',
      modalTitle: 'Sony WH-1000XM4 Launch Campaign',
      caption: 'Art Direction',
      description:
        'A series of minimalist campaign visuals created for the Sony WH-1000XM4 headphones launch in Chile, crafted to harmoniously reinforce the tagline “Only music. Nothing more.”',
      locationYear: 'Sony Chile, Chile 2020'
    },
    es: {
      cardTitle: 'CAMPAÑA LANZAMIENTO\nAUDÍFONOS SONY',
      modalTitle: 'Campaña de Lanzamiento Sony WH-1000XM4',
      caption: 'Dirección de Arte',
      description:
        'Serie de piezas visuales minimalistas creadas para el lanzamiento de los audífonos Sony WH-1000XM4 en Chile, diseñadas para acompañar armónicamente el concepto “Solo música. Nada más”.',
      locationYear: 'Sony Chile, Chile 2020'
    }
  },
  'project-5': {
    en: {
      cardTitle: 'SIGNAGE FOR\nCOVID-19 PREVENTION',
      modalTitle: 'Signage for COVID-19 Prevention',
      caption: 'Art Direction, Brand Identity, Illustration',
      description:
        'Corporate signage system developed to clearly communicate COVID-19 health and safety guidelines throughout the Sony Executive Building.',
      locationYear: 'Sony Chile, Chile 2020'
    },
    es: {
      cardTitle: 'SEÑALÉTICA PREVENCIÓN\nCOVID-19',
      modalTitle: 'Señalética de Prevención COVID-19',
      caption: 'Dirección de Arte, Identidad Corporativa, Ilustración',
      description:
        'Sistema de señalética corporativa desarrollado para comunicar de forma clara las medidas de prevención de COVID-19 en el edificio ejecutivo de Sony.',
      locationYear: 'Sony Chile, Chile 2020'
    }
  },
  'project-2': {
    en: {
      cardTitle: 'SONY BRAVIA 2018\nTV LINEUP CATALOG',
      modalTitle: 'Sony BRAVIA 2018 TV Lineup Catalog',
      caption: 'Art Direction, Print, Editorial Design',
      description:
        'Editorial catalog design created for the Sony BRAVIA 2018 television lineup launch campaign.',
      locationYear: 'Sony Chile, Chile 2018'
    },
    es: {
      cardTitle: 'CATÁLOGO LÍNEA TV\nSONY BRAVIA 2018',
      modalTitle: 'Catálogo Línea de Televisores Sony BRAVIA 2018',
      caption: 'Dirección de Arte, Impresos, Diseño Editorial',
      description:
        'Diseño editorial de catálogo creado para la campaña de lanzamiento de la línea de televisores Sony BRAVIA 2018.',
      locationYear: 'Sony Chile, Chile 2018'
    }
  },
  'project-13': {
    en: {
      cardTitle: 'SONY STORE XMAS\nSHOPPING GUIDE',
      modalTitle: 'Sony Store Christmas Shopping Guide',
      caption: 'Art Direction, Print, Editorial Design',
      description:
        'Seasonal shopping guide and product catalog designed for the 2018 Sony Store Christmas campaign.',
      locationYear: 'Sony Store, Chile 2018'
    },
    es: {
      cardTitle: 'GUÍA DE COMPRAS\nNAVIDAD SONY STORE',
      modalTitle: 'Guía de Compras Navidad — Sony Store',
      caption: 'Dirección de Arte, Impresos, Diseño Editorial',
      description:
        'Catálogo y guía de regalos diseñados para la campaña navideña 2018 de Sony Store.',
      locationYear: 'Sony Store, Chile 2018'
    }
  },
  'project-14': {
    en: {
      cardTitle: 'SONY STORE TOP LINE\nPRODUCT BROCHURE',
      modalTitle: 'Sony Store Top Line Product Brochure',
      caption: 'Editorial Design, Lettering',
      description:
        'Minimalist brochure highlighting the refined industrial design of Sony Store’s flagship product collection.',
      locationYear: 'Sony Store, Chile 2017'
    },
    es: {
      cardTitle: 'FOLLETO PRODUCTOS\nTOP LINE SONY STORE',
      modalTitle: 'Folleto de Productos Top Line — Sony Store',
      caption: 'Diseño Editorial, Lettering',
      description:
        'Folleto minimalista concebido para resaltar el diseño estilizado de los productos tope de gama de Sony Store.',
      locationYear: 'Sony Store, Chile 2017'
    }
  },
  'project-1': {
    en: {
      cardTitle: 'SONY BLUETOOTH HEADPHONES\nDISPLAY BACKDROP',
      modalTitle: 'Sony Bluetooth Headphones Display Backdrop',
      caption: 'Art Direction, Visual Strategy',
      description:
        'Retail display graphics developed for Sony Chile’s in-store visual strategy across major department stores.',
      locationYear: 'Ripley / Paris Costanera Center, Chile 2018'
    },
    es: {
      cardTitle: 'GRÁFICA BACKDROP\nAUDÍFONOS BLUETOOTH SONY',
      modalTitle: 'Gráfica de Exhibición — Audífonos Bluetooth Sony',
      caption: 'Dirección de Arte, Estrategia Visual',
      description:
        'Pieza gráfica desarrollada para la estrategia visual de Sony Chile en puntos de venta retail.',
      locationYear: 'Ripley / Paris Costanera Center, Chile 2018'
    }
  },
  'project-10': {
    en: {
      cardTitle: 'SONY TAIKO FEATURE\nCAMPAIGN',
      modalTitle: 'Sony TAIKO Feature Campaign',
      caption: 'Art Direction, Visual Strategy',
      description:
        'A vibrant campaign celebrating the interactive TAIKO mode on Sony audio systems. I created the complete visual concept—from logo and color palette to graphic shapes and layouts—for its regional rollout across Latin America.',
      locationYear: 'Sony Chile, Chile 2018'
    },
    es: {
      cardTitle: 'CAMPAÑA FUNCIÓN\nSONY TAIKO',
      modalTitle: 'Campaña Función Sony TAIKO',
      caption: 'Dirección de Arte, Estrategia Visual',
      description:
        'Campaña vibrante que celebra el modo interactivo TAIKO en los sistemas de audio Sony. Desarrollé el concepto visual completo —logotipo, paleta cromática, formas y composición— para su despliegue en Latinoamérica.',
      locationYear: 'Sony Chile, Chile 2018'
    }
  },
  'project-17': {
    en: {
      cardTitle: 'SONY FOR MUSIC LOVERS\nBACKDROP DESIGN',
      modalTitle: 'Sony For Music Lovers — Backdrop Design',
      caption: 'Art Direction, Visual Strategy',
      description:
        'Created to amplify Sony’s visual impact in highly competitive retail audio environments.',
      locationYear: 'Paris Parque Arauco, Chile 2017'
    },
    es: {
      cardTitle: 'BACKDROP SONY\nFOR MUSIC LOVERS',
      modalTitle: 'Diseño Backdrop — Sony For Music Lovers',
      caption: 'Dirección de Arte, Estrategia Visual',
      description:
        'Pieza creada para potenciar el impacto visual de Sony en espacios retail de audio con alta presencia de competidores.',
      locationYear: 'Paris Parque Arauco, Chile 2017'
    }
  },
  'project-4': {
    en: {
      cardTitle: 'CLEAR SKY\nIDENTITY',
      modalTitle: 'Clear Sky Identity',
      caption: 'Art Direction, Brand Identity',
      description:
        'A clean, trustworthy corporate identity designed for a residential building management company.',
      locationYear: 'Clear Sky, Chile 2016'
    },
    es: {
      cardTitle: 'IDENTIDAD\nCLEAR SKY',
      modalTitle: 'Identidad Corporativa — Clear Sky',
      caption: 'Dirección de Arte, Identidad Corporativa',
      description:
        'Identidad de marca limpia y profesional desarrollada para una empresa dedicada a la administración de edificios residenciales.',
      locationYear: 'Clear Sky, Chile 2016'
    }
  },
  'project-12': {
    en: {
      cardTitle: 'KIDDOS\nONLINE STORE\nIDENTITY',
      modalTitle: 'Kiddos Online Store Identity',
      caption: 'Art Direction, Brand Identity, Illustration',
      description:
        'Brand identity and graphic system for an online children’s and baby clothing store, including ongoing visual assets and a complete implementation manual for external e-commerce development.',
      locationYear: 'Kiddos.cl, Chile 2017'
    },
    es: {
      cardTitle: 'IDENTIDAD TIENDA\nONLINE KIDDOS',
      modalTitle: 'Identidad Tienda Online Kiddos',
      caption: 'Dirección de Arte, Identidad Corporativa, Ilustración',
      description:
        'Tienda online de vestuario para bebés y niños. Se desarrolló todo el contenido gráfico para su operación junto con un manual de implementación para el equipo externo de e-commerce.',
      locationYear: 'Kiddos.cl, Chile 2017'
    }
  },
  'project-6': {
    en: {
      cardTitle: 'OFFICE\nBRANDING',
      modalTitle: 'Office Branding',
      caption: 'Art Direction, Lettering',
      description:
        'Environmental graphics created for the Sony Executive Building featuring motivational lettering to foster harmony and a positive workplace culture.',
      locationYear: 'Sony Latin America, Chile / Bolivia 2016'
    },
    es: {
      cardTitle: 'BRANDING\nDE OFICINAS',
      modalTitle: 'Branding de Oficinas',
      caption: 'Dirección de Arte, Lettering',
      description:
        'Gráfica ambiental creada para el edificio ejecutivo de Sony con mensajes motivacionales orientados a fomentar la armonía y un clima laboral positivo.',
      locationYear: 'Sony Latin America, Chile / Bolivia 2016'
    }
  },
  'project-20': {
    en: {
      cardTitle: 'LA CULPA ES DE\nMIKE',
      modalTitle: 'La Culpa es de Mike',
      caption: 'Art Direction, Lettering',
      description:
        'Promotional poster designed for the Escola Joso comic art exhibition in Barcelona.',
      locationYear: 'Escola Joso, Spain 2012'
    },
    es: {
      cardTitle: 'LA CULPA ES DE\nMIKE',
      modalTitle: 'La Culpa es de Mike',
      caption: 'Dirección de Arte, Lettering',
      description:
        'Afiche promocional diseñado para la exposición de cómic de la Escola Joso.',
      locationYear: 'Escola Joso, España 2012'
    }
  },
  'project-15': {
    en: {
      cardTitle: 'SONY BILLBOARD\nADVERTISING',
      modalTitle: 'Sony Billboard Advertising',
      caption: 'Art Direction, Visual Strategy',
      description:
        'Large-format outdoor campaigns developed for Sony Store’s seasonal promotions and brand activation initiatives.',
      locationYear: 'Sony Latin America, Chile 2016 – 2020'
    },
    es: {
      cardTitle: 'PUBLICIDAD EXTERIOR\nSONY',
      modalTitle: 'Publicidad Exterior y Vallas Sony',
      caption: 'Dirección de Arte, Estrategia Visual',
      description:
        'Diseños en gran formato desarrollados para campañas estacionales y activaciones de marca de Sony Store.',
      locationYear: 'Sony Latin America, Chile 2016 – 2020'
    }
  },
  'project-9': {
    en: {
      cardTitle: 'SONY EXTRA BASS\nBACKDROP DISPLAY',
      modalTitle: 'Sony EXTRA BASS Backdrop Display',
      caption: 'Art Direction, Visual Strategy',
      description:
        'Three visual display pieces created for EXTRA BASS wireless speakers, each color-coded to spotlight the signature finish of the featured speaker.',
      locationYear: 'Sony Electronics Latin America, Chile 2017'
    },
    es: {
      cardTitle: 'BACKDROP DISPLAY\nSONY EXTRA BASS',
      modalTitle: 'Exhibición Backdrop — Sony EXTRA BASS',
      caption: 'Dirección de Arte, Estrategia Visual',
      description:
        'Tres piezas gráficas diseñadas para exhibidores de parlantes inalámbricos EXTRA BASS, cada una pensada para resaltar el color protagonista del producto exhibido.',
      locationYear: 'Sony Electronics Latin America, Chile 2017'
    }
  },
  'project-18': {
    en: {
      cardTitle: 'SONY SOCIAL MEDIA\n& ONLINE CAMPAIGNS',
      modalTitle: 'Sony Social Media & Online Campaigns',
      caption: 'Art Direction, Visual Strategy',
      description:
        'Digital campaign assets created for distribution across social media and major retail e-commerce portals including Falabella, Ripley, and Paris.',
      locationYear: 'Falabella / Ripley / Paris, Chile 2016 – 2020'
    },
    es: {
      cardTitle: 'CAMPAÑAS RRSS\nY DIGITALES SONY',
      modalTitle: 'Campañas en Redes Sociales y Digitales Sony',
      caption: 'Dirección de Arte, Estrategia Visual',
      description:
        'Activos digitales diseñados para redes sociales y los principales portales de e-commerce de retail como Falabella, Ripley y Paris.',
      locationYear: 'Falabella / Ripley / Paris, Chile 2016 – 2020'
    }
  },
  'project-21': {
    en: {
      cardTitle: 'ILLUSTRATIONS',
      modalTitle: 'Illustrations',
      caption: 'Illustration',
      description:
        'A curated selection of personal illustration works reflecting diverse graphic styles and visual influences across different creative stages.',
      locationYear: 'Personal Project, Venezuela – Spain 2008 – 2012'
    },
    es: {
      cardTitle: 'ILUSTRACIONES',
      modalTitle: 'Ilustraciones',
      caption: 'Ilustración',
      description:
        'Selección de proyectos personales de ilustración que reflejan distintas influencias y estilos gráficos explorados a lo largo de mi trayectoria.',
      locationYear: 'Proyecto Personal, Venezuela – España 2008 – 2012'
    }
  }
};
