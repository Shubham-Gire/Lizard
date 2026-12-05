/* ==========================================================================
   Lizard Web Solution — Navigation, Popup Inquiry Modal & Enquiry Validation
   ========================================================================== */

(() => {
  'use strict';

  const CONTACT_WA = '917507417433';
  const CONTACT_EMAIL = 'shubhamgire96k@gmail.com';

  /* 1. Mobile Navigation Drawer */
  const menuToggle = document.getElementById('menu-toggle');
  const mobileDrawer = document.getElementById('mobile-nav');

  const setMenuOpen = (open) => {
    if (!menuToggle || !mobileDrawer) return;
    menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    mobileDrawer.hidden = !open;
  };

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen);
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (
        menuToggle.getAttribute('aria-expanded') === 'true' &&
        !mobileDrawer.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  /* 2. Focus Handoff from Section Scroll CTAs */
  document.querySelectorAll('[data-scroll-focus]:not([data-open-enquiry])').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const targetId = trigger.getAttribute('data-scroll-focus');
      const targetEl = targetId ? document.getElementById(targetId) : null;
      if (!targetEl) return;
      window.setTimeout(() => {
        targetEl.focus({ preventScroll: true });
      }, 400);
    });
  });

  /* 3. Shared Accessible Form Validation & WhatsApp/Email Preparation */
  const announcer = document.createElement('div');
  announcer.setAttribute('aria-live', 'polite');
  announcer.classList.add('visually-hidden');
  document.body.append(announcer);

  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
      n.replaceWith(`${n.getAttribute('aria-label')}: `);
    });
    return copy.textContent.replace(/\s+/g, ' ').trim();
  };

  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute('aria-describedby') || '')
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
    else el.removeAttribute('aria-describedby');
  };

  const announceError = (el) => {
    const error = el.dataset.error ? document.getElementById(el.dataset.error) : null;
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
    clearTimeout(announceTimer);
    announcer.textContent = '';
    announcedField = el;
    announceTimer = window.setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 450);
  };

  const supportsUserInvalid = typeof CSS !== 'undefined' && CSS.supports('selector(:user-invalid)');
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();

  const isFieldUserInvalid = (el) => {
    if (supportsUserInvalid) return el.matches(':user-invalid');
    return el.classList.contains('user-invalid-fallback');
  };

  const syncAria = (el, shouldAnnounce = false) => {
    if (!el.matches?.('input, select, textarea') || el.type === 'checkbox') return;
    const invalid = isFieldUserInvalid(el);
    if (invalid) {
      if (shouldAnnounce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute('aria-invalid', 'true');
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
      el.setAttribute('aria-invalid', 'false');
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = '';
      }
    }
  };

  const initEnquiryForm = (cfg) => {
    const form = document.getElementById(cfg.formId);
    const successPanel = document.getElementById(cfg.successId);
    const confirmName = document.getElementById(cfg.nameId);
    const confirmSummary = document.getElementById(cfg.summaryId);
    const confirmWaLink = document.getElementById(cfg.waId);
    const confirmMailLink = document.getElementById(cfg.mailId);
    const resetBtn = document.getElementById(cfg.resetId);
    const phoneInput = document.getElementById(cfg.phoneId);
    const firstInput = document.getElementById(cfg.firstInputId);

    if (!form) return;

    const controls = form.querySelectorAll('input:not([type="checkbox"]), select, textarea');
    controls.forEach((el) => syncAria(el));

    if (!supportsUserInvalid) {
      const updateFallback = (input) => {
        if (!input.checkValidity || input.type === 'checkbox') return;
        const valid = input.validity.valid;
        input.classList.toggle('user-invalid-fallback', !valid);
        input.classList.toggle('user-valid-fallback', valid);
      };

      form.addEventListener('blur', (e) => {
        const input = e.target;
        if (!input.matches?.('input, select, textarea')) return;
        const state = dirtyState.get(input) || { interacted: false, blurred: false };
        state.blurred = true;
        dirtyState.set(input, state);
        if (state.interacted) updateFallback(input);
      }, true);

      form.addEventListener('input', (e) => {
        const input = e.target;
        if (!input.matches?.('input, select, textarea')) return;
        const state = dirtyState.get(input) || { interacted: false, blurred: false };
        state.interacted = true;
        dirtyState.set(input, state);
        if (state.blurred) updateFallback(input);
      });

      form.addEventListener('invalid', (e) => {
        const input = e.target;
        dirtyState.set(input, { interacted: true, blurred: true });
        updateFallback(input);
      }, true);
    }

    form.addEventListener('blur', (e) => syncAria(e.target, true), true);
    form.addEventListener('input', (e) => {
      if (e.target.hasAttribute?.('aria-invalid')) syncAria(e.target);
    });
    form.addEventListener('invalid', (e) => {
      announced.add(e.target);
      syncAria(e.target);
    }, true);

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      if (phoneInput) {
        const digits = phoneInput.value.replace(/\D/g, '');
        if (digits.length > 0 && digits.length < 10) {
          phoneInput.setCustomValidity('Please enter at least 10 digits for your phone number.');
        } else {
          phoneInput.setCustomValidity('');
        }
      }

      if (!form.checkValidity()) {
        const firstInvalid = form.querySelector(':invalid');
        controls.forEach((el) => {
          if (!el.validity.valid) {
            if (!supportsUserInvalid) {
              el.classList.add('user-invalid-fallback');
              el.classList.remove('user-valid-fallback');
            }
            syncAria(el);
          }
        });
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const data = new FormData(form);
      const name = (data.get('name') || '').toString().trim();
      const phone = (data.get('phone') || '').toString().trim();
      const email = (data.get('email') || '').toString().trim();
      const city = (data.get('city') || '').toString().trim();
      const selectedServices = data
        .getAll('services')
        .map((item) => item.toString().trim())
        .filter(Boolean);
      const servicesText = selectedServices.length
        ? selectedServices.join(', ')
        : 'Software & Website Development';
      const message = (data.get('message') || '').toString().trim();

      const summaryText =
        `Services: ${servicesText}\n` +
        `City / Location: ${city}\n` +
        `Phone: ${phone} · Email: ${email}` +
        (message ? `\nProject Notes: ${message}` : '');

      const waMessage =
        `Hello, I would like to discuss a project enquiry.\n\n` +
        `Name: ${name}\n` +
        `Phone: ${phone}\n` +
        `Email: ${email}\n` +
        `Location: ${city}\n` +
        `Services: ${servicesText}\n` +
        (message ? `Details: ${message}` : '');

      const mailSubject = `Project Enquiry — ${name} (${city})`;

      if (confirmName) confirmName.textContent = name;
      if (confirmSummary) confirmSummary.textContent = summaryText;
      if (confirmWaLink) {
        confirmWaLink.href = `https://wa.me/${CONTACT_WA}?text=${encodeURIComponent(waMessage)}`;
      }
      if (confirmMailLink) {
        confirmMailLink.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(mailSubject)}&body=${encodeURIComponent(waMessage)}`;
      }

      form.hidden = true;
      if (successPanel) {
        successPanel.hidden = false;
        successPanel.focus();
      }
    });

    if (resetBtn && successPanel) {
      resetBtn.addEventListener('click', () => {
        successPanel.hidden = true;
        form.hidden = false;
        form.reset();
        controls.forEach((el) => {
          el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          syncAria(el);
        });
        firstInput?.focus();
      });
    }
  };

  initEnquiryForm({
    formId: 'inquiry-form',
    successId: 'inquiry-success',
    nameId: 'confirm-name',
    summaryId: 'confirm-summary',
    waId: 'confirm-wa-link',
    mailId: 'confirm-mail-link',
    resetId: 'reset-form-btn',
    phoneId: 'inq-phone',
    firstInputId: 'inq-name',
  });

  initEnquiryForm({
    formId: 'modal-inquiry-form',
    successId: 'modal-inquiry-success',
    nameId: 'modal-confirm-name',
    summaryId: 'modal-confirm-summary',
    waId: 'modal-confirm-wa-link',
    mailId: 'modal-confirm-mail-link',
    resetId: 'modal-reset-form-btn',
    phoneId: 'modal-inq-phone',
    firstInputId: 'modal-inq-name',
  });

  /* 4. Native Popup Inquiry Modal (<dialog>) */
  const inquiryDialog = document.getElementById('inquiry-modal');
  const closeDialogBtn = document.getElementById('close-inquiry-modal');

  if (inquiryDialog && typeof inquiryDialog.showModal === 'function') {
    document.querySelectorAll('[data-open-enquiry]').forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        setMenuOpen(false);
        if (!inquiryDialog.open) {
          inquiryDialog.showModal();
        }
      });
    });

    if (closeDialogBtn) {
      closeDialogBtn.addEventListener('click', () => {
        inquiryDialog.close('close-button');
      });
    }

    inquiryDialog.addEventListener('close', () => {
      inquiryDialog.returnValue = '';
    });

    // Progressive-enhancement light-dismiss fallback where closedby="any" is unsupported
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = inquiryDialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      inquiryDialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      inquiryDialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) {
          inquiryDialog.close('backdrop');
        }
      });
    }
  }
})();
