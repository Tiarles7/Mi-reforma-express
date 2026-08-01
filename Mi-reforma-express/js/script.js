/**
 * Mi Reforma Express - Script principal de comportamiento
 * Maneja todas las interacciones dinámicas de la página:
 * 1. Efecto sticky y de scroll en la cabecera (Header)
 * 2. Comportamiento y animación del menú móvil (Menú de hamburguesa)
 * 3. Scroll Spy para resaltar el enlace activo de navegación según la posición en pantalla
 * 4. Animaciones de entrada de contenido con Scroll Reveal (Intersection Observer)
 * 5. Filtrado dinámico de proyectos del portafolio por categorías
 * 6. Validación del formulario de contacto y redirección automatizada con datos estructurados a WhatsApp
 */

// Evento de inicio cuando el DOM está completamente cargado y parseado
document.addEventListener('DOMContentLoaded', () => {
    initHeader();            // Inicialización de la cabecera adhesiva
    initAutoLogos();        // Inicialización del logo automático según el fondo
    initMobileMenu();        // Inicialización del menú móvil
    initScrollSpy();        // Inicialización del scroll spy (menú activo)
    initRevealAnimations(); // Inicialización de las animaciones al hacer scroll
    initPortfolioFilter();   // Inicialización de filtros de proyectos
    initContactForm();       // Inicialización de envío del formulario a WhatsApp
});

/* =============================================================
   1. HEADER STICKY (Cabecera Adhesiva)
   Añade una clase de estilo a la cabecera cuando el usuario hace scroll hacia abajo,
   permitiendo un fondo translúcido y bordes sutiles para mayor legibilidad.
   ============================================================= */
function initHeader() {
    const header = document.getElementById('header');
    if (!header) return; // Validación de existencia del elemento para evitar errores JS

    const onScroll = () => {
        // Añade o quita la clase 'is-scrolled' dependiendo de si el scroll vertical supera los 40px
        header.classList.toggle('is-scrolled', window.scrollY > 40);
    };

    // Añade el oyente de eventos de scroll con optimización pasiva para mejor rendimiento en móviles
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll(); // Llamada inicial en carga para establecer el estado correcto si ya hay scroll previo
}

function initAutoLogos() {
    const logos = document.querySelectorAll('.logo-auto');
    if (!logos.length) return;

    const isDarkColor = (color) => {
        if (!color || color === 'transparent') return false;
        const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
        if (!match) return false;
        const [, r, g, b] = match.map(Number);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance < 0.5;
    };

    const getThemeForLogo = (logo) => {
        const explicitTheme = logo.getAttribute('data-logo-theme');
        if (explicitTheme) return explicitTheme;

        const parentContainer = logo.closest('footer, header, section, .section, .hero, .trust-bar, .cta-box, .page-hero');
        if (parentContainer) {
            const bg = window.getComputedStyle(parentContainer).backgroundColor;
            return isDarkColor(bg) ? 'dark' : 'light';
        }

        const bodyBg = window.getComputedStyle(document.body).backgroundColor;
        return isDarkColor(bodyBg) ? 'dark' : 'light';
    };

    const updateLogo = (logo) => {
        const theme = getThemeForLogo(logo);
        const variant = theme === 'light' ? logo.getAttribute('data-logo-light') : logo.getAttribute('data-logo-dark');
        if (variant) {
            logo.setAttribute('src', variant);
        }
    };

    logos.forEach(updateLogo);
    window.addEventListener('scroll', () => logos.forEach(updateLogo), { passive: true });
    window.addEventListener('resize', () => logos.forEach(updateLogo));
}

/* =============================================================
   2. MENU MOBILE (Menú responsive para dispositivos móviles)
   Maneja la apertura y cierre del cajón de navegación, así como del botón hamburguesa.
   Mantiene accesibilidad ARIA y previene el scroll de fondo cuando está abierto.
   ============================================================= */
function initMobileMenu() {
    const toggle = document.getElementById('menuToggle'); // Botón hamburguesa
    const nav = document.getElementById('navMenu');       // Caja del menú de navegación
    const overlay = document.getElementById('navOverlay'); // Capa de superposición para oscurecer fondo
    const closeBtn = document.getElementById('navClose');   // Botón X para cerrar el panel
    
    if (!toggle || !nav || !overlay || !closeBtn) return; // Validación de existencia para robustez

    let isOpeningAfterScroll = false;
    let openRequestId = 0;

    // Función para cerrar el menú móvil de forma limpia
    const closeMenu = () => {
        openRequestId += 1;
        nav.classList.remove('is-open');                  // Oculta el panel lateral deslizando hacia la derecha
        overlay.classList.remove('is-active');            // Oculta la capa de oscurecimiento con fade-out
        toggle.classList.remove('is-active');              // Restablece el icono hamburguesa en el header
        toggle.setAttribute('aria-expanded', 'false');     // Actualiza accesibilidad ARIA
        document.body.classList.remove('menu-open');       // Habilita nuevamente el scroll general de la página
    };

    // Función para abrir el menú móvil de forma limpia
    const openMenu = () => {
        nav.classList.add('is-open');                     // Desliza el panel lateral hacia adentro
        overlay.classList.add('is-active');               // Muestra el overlay oscuro con fade-in
        toggle.classList.add('is-active');                 // Cambia el estado visual del botón hamburguesa
        toggle.setAttribute('aria-expanded', 'true');      // Actualiza accesibilidad ARIA
        document.body.classList.add('menu-open');          // Bloquea el scroll de fondo de la página
    };

    const waitForTopScroll = () => new Promise((resolve) => {
        if (window.scrollY <= 1) {
            resolve();
            return;
        }

        let fallbackTimer;

        const finish = () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('scrollend', finish);
            clearTimeout(fallbackTimer);
            resolve();
        };

        const onScroll = () => {
            if (window.scrollY <= 1) finish();
        };

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('scrollend', finish, { once: true });

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });

        fallbackTimer = window.setTimeout(() => {
            window.scrollTo(0, 0);
            finish();
        }, 1200);
    });

    // Alternar apertura/cierre del menú al hacer clic en el botón de hamburguesa
    toggle.addEventListener('click', async () => {
        const isOpen = nav.classList.contains('is-open');
        if (isOpen) {
            closeMenu();
        } else if (window.scrollY > 1) {
            if (isOpeningAfterScroll) return;
            isOpeningAfterScroll = true;
            const requestId = ++openRequestId;
            await waitForTopScroll();
            isOpeningAfterScroll = false;
            if (requestId === openRequestId) openMenu();
        } else {
            openRequestId += 1;
            openMenu();
        }
    });

    // Cerrar el menú al hacer clic en el botón de cierre 'X'
    closeBtn.addEventListener('click', closeMenu);

    // Cerrar el menú al hacer clic en cualquier parte fuera de él (en la capa overlay)
    overlay.addEventListener('click', closeMenu);

    // Cerrar el menú automáticamente al hacer clic en cualquier enlace de navegación del menú móvil
    nav.querySelectorAll('.nav__link').forEach((link) => {
        link.addEventListener('click', closeMenu);
    });

    // Cerrar el menú si se pulsa la tecla Escape (Mejora de accesibilidad en teclado)
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') closeMenu();
    });

    window.addEventListener('resize', () => {
        isOpeningAfterScroll = false;
        closeMenu();
    });
    window.addEventListener('orientationchange', () => {
        isOpeningAfterScroll = false;
        closeMenu();
    });
}

/* =============================================================
   3. SCROLL SPY (Navegación Activa Dinámica)
   Utiliza Intersection Observer para detectar en qué sección se encuentra
   el usuario en tiempo real y marcar como activa la opción correcta del menú.
   ============================================================= */
function initScrollSpy() {
    const sections = document.querySelectorAll('section[id]'); // Obtiene todas las secciones con ID
    const navLinks = document.querySelectorAll('.nav__link[href^="#"]'); // Enlaces que apuntan a secciones locales
    if (!sections.length || !navLinks.length) return;

    // Crea el observador de intersección con márgenes ajustados para el viewport del usuario
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                // Solo reacciona cuando una sección entra en el foco de visualización
                if (!entry.isIntersecting) return;

                const id = entry.target.getAttribute('id');
                // Alterna la clase activa en los enlaces según el ID de la sección visualizada
                navLinks.forEach((link) => {
                    link.classList.toggle(
                        'is-active',
                        link.getAttribute('href') === `#${id}`
                    );
                });
            });
        },
        // Configura los márgenes de detección para el scroll central
        { rootMargin: '-40% 0px -55% 0px', threshold: 0 }
    );

    // Observar cada sección con ID del sitio
    sections.forEach((section) => observer.observe(section));
}

/* =============================================================
   4. ANIMAÇÕES DE ENTRADA (Scroll Reveal con fade-in y traducción)
   Hace que los elementos con la clase '.reveal' aparezcan suavemente
   al hacer scroll por primera vez utilizando el API IntersectionObserver.
   ============================================================= */
function initRevealAnimations() {
    const elements = document.querySelectorAll('.reveal');
    if (!elements.length) return;

    // Configura el observador para las animaciones de entrada graduales
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible'); // Añade la clase que activa la transición en CSS
                    observer.unobserve(entry.target);        // Deja de observar el elemento una vez animado
                }
            });
        },
        // Inicia la animación ligeramente antes de que el elemento entre al viewport completo
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    // Adjunta el observador a cada elemento configurado con reveal
    elements.forEach((el) => observer.observe(el));
}

/* =============================================================
   5. FILTRO DE PORTFOLIO (Trabajos Recientes)
   Maneja el filtrado dinámico de las tarjetas del portafolio al hacer clic
   en las pestañas de categorías, aplicando una transición suave en CSS.
   ============================================================= */
function initPortfolioFilter() {
    const filterBtns = document.querySelectorAll('.portfolio-filter__btn'); // Botones de filtro
    const items = document.querySelectorAll('.portfolio-item');             // Tarjetas de proyecto
    if (!filterBtns.length || !items.length) return;

    filterBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter; // Obtiene la categoría a filtrar

            // Quita la clase activa de todos los botones y se la añade al pulsado
            filterBtns.forEach((b) => b.classList.remove('is-active'));
            btn.classList.add('is-active');

            // Muestra u oculta tarjetas aplicando o quitando la clase '.is-hidden'
            items.forEach((item) => {
                const category = item.dataset.category;
                const show = filter === 'all' || category === filter;
                item.classList.toggle('is-hidden', !show);
            });
        });
    });
}

/* =============================================================
   6. FORMULÁRIO DE CONTACTO (Redirección Estructurada a WhatsApp)
   Captura los datos del formulario, realiza una validación básica,
   da formato de texto estructurado al mensaje y redirige al usuario
   de forma segura para enviar su solicitud por WhatsApp.
   ============================================================= */
function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    // Mapeo amigable para los valores de selección de servicios
    const serviceLabels = {
        integral: 'Reforma integral',
        'baño': 'Reforma de baño',
        cocina: 'Reforma de cocina',
        'diseño': 'Diseño personalizado',
        acabados: 'Acabados y revestimientos',
        otro: 'Otro proyecto'
    };

    form.addEventListener('submit', (event) => {
        event.preventDefault(); // Evita el envío por defecto de HTML (recarga de página)

        // Limpieza y captura de valores de los inputs
        const name = form.name.value.trim();
        const phone = form.phone.value.trim();
        const email = form.email.value.trim();
        const service = form.service.value;
        const message = form.message.value.trim();

        // Validaciones requeridas básicas de privacidad y campos obligatorios
        if (!name || !phone || !form.privacy.checked) {
            form.reportValidity();
            return;
        }

        // Traduce la clave técnica del servicio a un texto legible para el mensaje
        const serviceLabel = serviceLabels[service] || service;

        // Construcción del mensaje con formato Markdown para WhatsApp
        let text = `Hola, me gustaría solicitar un presupuesto a Mi Reforma Express.\n\n`;
        text += `*Nombre:* ${name}\n`;
        text += `*Teléfono:* ${phone}\n`;
        if (email) text += `*Email:* ${email}\n`;
        text += `*Tipo de reforma:* ${serviceLabel}\n`;
        if (message) text += `*Proyecto:* ${message}`;

        // Construcción del enlace oficial del API de WhatsApp y apertura segura en nueva pestaña
        const whatsappUrl = `https://api.whatsapp.com/send?phone=34667699682&text=${encodeURIComponent(text)}`;
        window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    });
}
