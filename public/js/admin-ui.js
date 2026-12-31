/* Utilidades accesibles del panel admin (sin alert()/confirm()).
 * Requiere <AdminUiHost /> en la página: regiones en vivo y <dialog> de confirmación. */
(function () {
  if (window.AdminUI) return;

  function host() {
    return document.getElementById('admin-ui-host');
  }

  function fmt(text, vars) {
    return String(text).replace(/\{(\w+)\}/g, function (_, k) {
      return vars && vars[k] != null ? vars[k] : '';
    });
  }

  /* Mensaje global: type 'success' -> role=status; 'error' -> role=alert. */
  function notify(message, type) {
    var h = host();
    if (!h) return;
    var status = h.querySelector('[data-admin-status]');
    var alertEl = h.querySelector('[data-admin-alert]');
    if (!status || !alertEl) return;
    status.textContent = '';
    alertEl.textContent = '';
    var target = type === 'success' ? status : alertEl;
    // Pequeño retardo: asegura que el lector anuncie el cambio de contenido
    window.setTimeout(function () {
      target.textContent = message;
    }, 30);
    if (type === 'success') {
      window.setTimeout(function () {
        if (target.textContent === message) target.textContent = '';
      }, 6000);
    }
  }

  /* Confirmación destructiva con <dialog> nativo (foco atrapado, Esc y restauración de foco). */
  function confirmDialog(opts) {
    var h = host();
    var dialog = h && h.querySelector('dialog');
    if (!dialog || typeof dialog.showModal !== 'function') {
      return Promise.resolve(false);
    }
    dialog.querySelector('[data-dlg-title]').textContent = opts.title || '';
    dialog.querySelector('[data-dlg-message]').textContent = opts.message || '';
    var ok = dialog.querySelector('[data-dlg-confirm]');
    var cancel = dialog.querySelector('[data-dlg-cancel]');
    if (opts.confirmLabel) ok.textContent = opts.confirmLabel;
    return new Promise(function (resolve) {
      var done = false;
      function finish(value) {
        if (done) return;
        done = true;
        ok.removeEventListener('click', onOk);
        cancel.removeEventListener('click', onCancel);
        dialog.removeEventListener('cancel', onCancel);
        dialog.removeEventListener('click', onBackdrop);
        if (dialog.open) dialog.close();
        resolve(value);
      }
      function onOk() { finish(true); }
      function onCancel(e) { if (e) e.preventDefault(); finish(false); }
      function onBackdrop(e) { if (e.target === dialog) finish(false); }
      ok.addEventListener('click', onOk);
      cancel.addEventListener('click', onCancel);
      dialog.addEventListener('cancel', onCancel);
      dialog.addEventListener('click', onBackdrop);
      dialog.showModal();
      cancel.focus(); // acción segura por defecto
    });
  }

  /* Error junto a un campo: aria-invalid + aria-describedby. */
  function setFieldError(input, message) {
    clearFieldError(input);
    if (!input.id) input.id = 'f-' + Math.random().toString(36).slice(2, 8);
    var p = document.createElement('p');
    p.id = input.id + '-error';
    p.className = 'field-error text-sm text-red-600 mt-1';
    p.textContent = message;
    input.setAttribute('aria-invalid', 'true');
    var prev = input.getAttribute('aria-describedby');
    input.setAttribute('data-prev-describedby', prev || '');
    input.setAttribute('aria-describedby', (prev ? prev + ' ' : '') + p.id);
    input.insertAdjacentElement('afterend', p);
    input.addEventListener('input', function onInput() {
      clearFieldError(input);
      input.removeEventListener('input', onInput);
    });
  }

  function clearFieldError(input) {
    var err = document.getElementById(input.id + '-error');
    if (err) err.remove();
    if (input.hasAttribute('data-prev-describedby')) {
      var prev = input.getAttribute('data-prev-describedby');
      if (prev) input.setAttribute('aria-describedby', prev);
      else input.removeAttribute('aria-describedby');
      input.removeAttribute('data-prev-describedby');
    }
    input.removeAttribute('aria-invalid');
  }

  /* Valida los campos required del formulario; enfoca el primero inválido. */
  function validateForm(form, messages) {
    var first = null;
    var fields = form.querySelectorAll('input[required], select[required], textarea[required]');
    fields.forEach(function (el) {
      clearFieldError(el);
      var empty = typeof el.value === 'string' && el.value.trim() === '';
      if (empty || !el.checkValidity()) {
        setFieldError(el, (messages && messages.required) || el.validationMessage);
        if (!first) first = el;
      }
    });
    if (first) {
      first.focus();
      return false;
    }
    return true;
  }

  window.AdminUI = {
    fmt: fmt,
    notify: notify,
    confirm: confirmDialog,
    setFieldError: setFieldError,
    clearFieldError: clearFieldError,
    validateForm: validateForm,
  };
})();
