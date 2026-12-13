/**
 * Lógica interactiva de cesargutierrez.app
 * - Menú móvil accesible
 * - Estado del header y resaltado de sección activa
 * - Animaciones sutiles al hacer scroll (IntersectionObserver)
 * - Preselección de tipo de cliente desde tarjetas de segmento / crowdfunding
 * - Envío del formulario hacia Google Apps Script con respaldo directo a WhatsApp
 */
(function () {
  'use strict';

  const config = window.SITE_CONFIG || {};
  const WHATSAPP_NUMBER = config.WHATSAPP_NUMBER || '573188741217';
  const DEFAULT_WA_MSG =
    config.WHATSAPP_DEFAULT_MSG ||
    'Hola César, me gustaría conversar sobre un proyecto a medida.';

  function buildWhatsAppUrl(message) {
    const text = encodeURIComponent(message || DEFAULT_WA_MSG);
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
  }

  // ---- Menú móvil ----
  function initMobileMenu() {
    const toggleBtn = document.getElementById('mobile-menu-btn');
    const mobileMenu = document.getElementById('mobile-menu');
    const iconOpen = document.getElementById('menu-icon-open');
    const iconClose = document.getElementById('menu-icon-close');
    if (!toggleBtn || !mobileMenu) return;

    function setOpen(isOpen) {
      mobileMenu.classList.toggle('hidden', !isOpen);
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
      if (iconOpen && iconClose) {
        iconOpen.classList.toggle('hidden', isOpen);
        iconClose.classList.toggle('hidden', !isOpen);
      }
    }

    toggleBtn.addEventListener('click', () => {
      const currentlyOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
      setOpen(!currentlyOpen);
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  // ---- Sticky header + enlace activo ----
  function initHeaderAndScrollSpy() {
    const header = document.getElementById('site-header');
    const navLinks = Array.from(document.querySelectorAll('.nav-link[href^="#"]'));
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute('href')))
      .filter(Boolean);

    function onScroll() {
      if (!header) return;
      header.classList.toggle('is-scrolled', window.scrollY > 24);
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    if ('IntersectionObserver' in window && sections.length) {
      const spy = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const id = '#' + entry.target.id;
            navLinks.forEach((link) => {
              link.classList.toggle('is-active', link.getAttribute('href') === id);
            });
          });
        },
        { rootMargin: '-35% 0px -55% 0px', threshold: 0 }
      );
      sections.forEach((sec) => spy.observe(sec));
    }
  }

  // ---- Animaciones de entrada al hacer scroll ----
  function initScrollReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;

    if (!('IntersectionObserver' in window)) {
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    items.forEach((el) => observer.observe(el));
  }

  // ---- Botones que preseleccionan el tipo de cliente en el formulario ----
  function initSegmentPreselect() {
    const select = document.getElementById('contact-client-type');
    const nameInput = document.getElementById('contact-name');
    if (!select) return;

    document.querySelectorAll('[data-select-client]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const value = trigger.getAttribute('data-select-client');
        if (value) {
          select.value = value;
          select.dispatchEvent(new Event('change'));
        }
        // Enfocar el campo nombre después de un breve retardo del scroll
        setTimeout(() => {
          if (nameInput) nameInput.focus({ preventScroll: true });
        }, 450);
      });
    });
  }

  // ---- Botones directos de WhatsApp ----
  function initWhatsAppLinks() {
    document.querySelectorAll('[data-whatsapp-link]').forEach((el) => {
      const customMsg = el.getAttribute('data-whatsapp-msg') || DEFAULT_WA_MSG;
      el.setAttribute('href', buildWhatsAppUrl(customMsg));
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer');
    });
  }

  // ---- Formulario de contacto hacia Google Apps Script ----
  function initContactForm() {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const nameInput = document.getElementById('contact-name');
    const clientSelect = document.getElementById('contact-client-type');
    const contactInput = document.getElementById('contact-channel');
    const messageInput = document.getElementById('contact-message');
    const honeypotInput = document.getElementById('contact-website');
    const submitBtn = document.getElementById('contact-submit');
    const btnText = document.getElementById('contact-submit-text');
    const btnSpinner = document.getElementById('contact-submit-spinner');
    const feedbackBox = document.getElementById('contact-feedback');

    function setLoading(loading) {
      submitBtn.disabled = loading;
      submitBtn.classList.toggle('opacity-80', loading);
      submitBtn.classList.toggle('cursor-not-allowed', loading);
      if (btnSpinner) btnSpinner.classList.toggle('hidden', !loading);
      if (btnText) btnText.textContent = loading ? 'Enviando solicitud...' : 'Enviar solicitud';
    }

    function showFeedback(type, title, body, waMessage) {
      if (!feedbackBox) return;
      const isSuccess = type === 'success';
      const isWarning = type === 'warning';

      let classes = 'mt-5 rounded-xl p-4 border text-sm ';
      if (isSuccess) {
        classes += 'bg-emerald-50 border-emerald-200 text-emerald-900';
      } else if (isWarning) {
        classes += 'bg-amber-50 border-amber-200 text-amber-900';
      } else {
        classes += 'bg-red-50 border-red-200 text-red-900';
      }

      feedbackBox.className = classes;
      feedbackBox.innerHTML = '';

      const titleEl = document.createElement('p');
      titleEl.className = 'font-semibold';
      titleEl.textContent = title;
      feedbackBox.appendChild(titleEl);

      const bodyEl = document.createElement('p');
      bodyEl.className = 'mt-1 leading-relaxed opacity-90';
      bodyEl.textContent = body;
      feedbackBox.appendChild(bodyEl);

      if (waMessage) {
        const waBtn = document.createElement('a');
        waBtn.href = buildWhatsAppUrl(waMessage);
        waBtn.target = '_blank';
        waBtn.rel = 'noopener noreferrer';
        waBtn.className =
          'mt-3 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition';
        waBtn.textContent = 'Continuar por WhatsApp ahora';
        feedbackBox.appendChild(waBtn);
      }

      feedbackBox.classList.remove('hidden');
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (feedbackBox) feedbackBox.classList.add('hidden');

      const nombre = (nameInput.value || '').trim();
      const tipo_cliente = (clientSelect.value || '').trim();
      const contacto = contactInput ? (contactInput.value || '').trim() : '';
      const mensaje = (messageInput.value || '').trim();
      const website = honeypotInput ? (honeypotInput.value || '').trim() : '';

      if (nombre.length < 2) {
        showFeedback('error', 'Falta tu nombre', 'Por favor escribe tu nombre para saber cómo dirigirnos a ti.');
        nameInput.focus();
        return;
      }
      if (!tipo_cliente) {
        showFeedback('error', 'Selecciona un perfil', 'Elige si eres Emprendedor, PyME, Gran Industria o Estudiante.');
        clientSelect.focus();
        return;
      }
      if (mensaje.length < 5) {
        showFeedback('error', 'Cuéntanos un poco más', 'Describe brevemente tu idea, necesidad operativa o consulta.');
        messageInput.focus();
        return;
      }

      const waSummary =
        `Hola César, soy ${nombre} (${tipo_cliente}).` +
        (contacto ? ` Mi contacto: ${contacto}.` : '') +
        ` Te escribo desde cesargutierrez.app: ${mensaje}`;

      const apiUrl = (config.GAS_API_URL || '').trim();
      if (!apiUrl) {
        showFeedback(
          'warning',
          'Envío directo por WhatsApp',
          'Tu mensaje está listo. Haz clic en el botón para enviarlo directamente al WhatsApp de César.',
          waSummary
        );
        return;
      }

      setLoading(true);
      try {
        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            nombre,
            tipo_cliente,
            contacto,
            mensaje,
            origen: window.location.hostname || 'cesargutierrez.app',
            website
          })
        });

        const rawText = await response.text();
        let data = null;
        try {
          data = JSON.parse(rawText);
        } catch (parseErr) {
          data = null;
        }

        if (response.ok && data && data.ok) {
          form.reset();
          showFeedback(
            'success',
            `¡Mensaje recibido! (${data.id || 'Registrado'})`,
            'Gracias por escribir. Revisaré tu caso y me pondré en contacto contigo muy pronto. Si prefieres atención inmediata, también puedes escribirme por WhatsApp.',
            waSummary
          );
        } else {
          const errMsg =
            (data && data.error) ||
            'El servicio de registro no respondió en formato JSON.';
          showFeedback(
            'warning',
            'Envía tu mensaje por WhatsApp',
            `No pudimos completar el registro automático (${errMsg}), pero puedes enviarme exactamente este mensaje por WhatsApp en un clic.`,
            waSummary
          );
        }
      } catch (err) {
        showFeedback(
          'warning',
          'Conexión alternativa por WhatsApp',
          'Hubo un inconveniente de conexión al enviar el formulario. Haz clic abajo para enviarme tu solicitud directo a WhatsApp sin perder lo que escribiste.',
          waSummary
        );
      } finally {
        setLoading(false);
      }
    });
  }

  // ---- Año dinámico en el footer ----
  function initFooterYear() {
    const yearEl = document.getElementById('footer-year');
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMobileMenu();
    initHeaderAndScrollSpy();
    initScrollReveal();
    initSegmentPreselect();
    initWhatsAppLinks();
    initContactForm();
    initFooterYear();
  });
})();
