/**
 * Widget embed script — the tiny bootstrap that customers paste on their sites.
 * Reads data-widget-id, fetches config, and renders the widget.
 */
(function () {
  // Find our script tag
  const scripts = document.querySelectorAll('script[data-widget-id]');
  const currentScript = scripts[scripts.length - 1] as HTMLScriptElement;
  if (!currentScript) return;

  const widgetId = currentScript.getAttribute('data-widget-id');
  if (!widgetId) return;

  // Determine base URL from the script src
  const scriptSrc = currentScript.src;
  const baseUrl = scriptSrc.substring(0, scriptSrc.lastIndexOf('/'));

  // Create container
  const container = document.createElement('div');
  container.id = `widget-container-${widgetId}`;
  container.setAttribute('data-widget-id', widgetId);
  currentScript.parentNode?.insertBefore(container, currentScript.nextSibling);

  // Fetch config and render
  fetch(`${baseUrl}/api/widgets/${widgetId}/config`)
    .then((res) => {
      if (!res.ok) throw new Error(`Config fetch failed: ${res.status}`);
      return res.json();
    })
    .then((config) => {
      renderWidget(container, config, baseUrl);
    })
    .catch((err) => {
      console.error('[Widget] Failed to load widget:', err);
    });

  function renderWidget(
    el: HTMLElement,
    config: {
      id: string;
      type: string;
      config: {
        headline?: string;
        description?: string;
        buttonText?: string;
        successMessage?: string;
        fields?: Array<{ name: string; type?: string; label?: string; required?: boolean; placeholder?: string }>;
        colors?: { primary?: string; background?: string; text?: string };
        notifications?: { email?: string; webhookUrl?: string };
      };
      version: number;
    },
    base: string
  ) {
    const { type, config: cfg } = config;
    const colors = cfg.colors || { primary: '#6366f1', background: '#1e1b4b', text: '#ffffff' };
    const timestamp = Date.now();

    // Inject styles
    if (!document.getElementById('widget-platform-styles')) {
      const style = document.createElement('style');
      style.id = 'widget-platform-styles';
      style.textContent = getStyles();
      document.head.appendChild(style);
    }

    if (type === 'popover') {
      renderPopover(el, config, cfg, colors, base, timestamp);
    } else if (type === 'signup') {
      renderSignup(el, config, cfg, colors, base, timestamp);
    } else if (type === 'cta') {
      renderCTA(el, config, cfg, colors, base, timestamp);
    }
  }

  function renderPopover(
    el: HTMLElement, config: any, cfg: any, colors: any, base: string, timestamp: number
  ) {
    // Floating trigger button
    const trigger = document.createElement('div');
    trigger.className = 'wp-popover-trigger';
    trigger.style.cssText = `background:${colors.primary};`;
    trigger.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>`;

    const panel = document.createElement('div');
    panel.className = 'wp-popover-panel wp-hidden';
    panel.style.cssText = `background:${colors.background};color:${colors.text};`;
    panel.innerHTML = buildFormHTML(config, cfg, colors, timestamp);

    trigger.addEventListener('click', () => {
      panel.classList.toggle('wp-hidden');
      trigger.classList.toggle('wp-active');
    });

    const closeBtn = panel.querySelector('.wp-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        panel.classList.add('wp-hidden');
        trigger.classList.remove('wp-active');
      });
    }

    el.appendChild(trigger);
    el.appendChild(panel);

    attachFormHandler(panel, config.id, base, cfg);
  }

  function renderSignup(
    el: HTMLElement, config: any, cfg: any, colors: any, base: string, timestamp: number
  ) {
    el.className = 'wp-signup-container';
    el.style.cssText = `background:${colors.background};color:${colors.text};`;
    el.innerHTML = buildFormHTML(config, cfg, colors, timestamp);
    attachFormHandler(el, config.id, base, cfg);
  }

  function renderCTA(
    el: HTMLElement, config: any, cfg: any, colors: any, base: string, timestamp: number
  ) {
    el.className = 'wp-cta-container';
    el.style.cssText = `background:${colors.background};color:${colors.text};`;
    el.innerHTML = `
      <div class="wp-cta-inner">
        <div class="wp-cta-text">
          <h3 class="wp-heading">${cfg.headline || 'Take Action Now'}</h3>
          ${cfg.description ? `<p class="wp-desc">${cfg.description}</p>` : ''}
        </div>
        <div class="wp-cta-form">
          ${buildFormHTML(config, cfg, colors, timestamp)}
        </div>
      </div>
    `;
    attachFormHandler(el, config.id, base, cfg);
  }

  function buildFormHTML(config: any, cfg: any, colors: any, timestamp: number): string {
    const fields = cfg.fields || [{ name: 'email', type: 'email', label: 'Email', required: true, placeholder: 'Enter your email' }];

    let fieldsHTML = '';
    for (const f of fields) {
      const type = f.type || 'text';
      const isEmail = f.name === 'email';
      const required = (f.required || isEmail) ? 'required' : '';
      const indicator = isEmail ? ' <span style="color: #ef4444;">*</span>' : '';
      fieldsHTML += `
        <div class="wp-field">
          <label class="wp-label" for="wp-${f.name}">${f.label || f.name}${indicator}</label>
          <input class="wp-input" type="${type}" id="wp-${f.name}" name="${f.name}"
            placeholder="${f.placeholder || ''}" ${required}
            style="border-color:${colors.primary}40;" />
        </div>`;
    }

    // Honeypot field
    fieldsHTML += `<div style="position:absolute;left:-9999px;"><input type="text" name="_hp" tabindex="-1" autocomplete="off" /></div>`;

    return `
      <div class="wp-form-wrapper">
        <button class="wp-close" aria-label="Close">&times;</button>
        <h3 class="wp-heading">${cfg.headline || 'Get Started'}</h3>
        ${cfg.description ? `<p class="wp-desc">${cfg.description}</p>` : ''}
        <form class="wp-form" data-widget-id="${config.id}">
          <input type="hidden" name="_timestamp" value="${timestamp}" />
          ${fieldsHTML}
          <button type="submit" class="wp-submit" style="background:${colors.primary};">
            ${cfg.buttonText || 'Submit'}
          </button>
        </form>
        <div class="wp-message wp-hidden"></div>
      </div>`;
  }

  function attachFormHandler(container: HTMLElement, widgetId: string, base: string, cfg: any) {
    const form = container.querySelector('.wp-form') as HTMLFormElement;
    if (!form) return;

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('.wp-submit') as HTMLButtonElement;
      const msgEl = container.querySelector('.wp-message') as HTMLElement;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';

      const formData = new FormData(form);
      const fields: Record<string, string> = {};
      formData.forEach((value, key) => {
        fields[key] = value as string;
      });

      const timestamp = parseInt(fields._timestamp || '0', 10);
      delete fields._timestamp;

      try {
        const res = await fetch(`${base}/api/submissions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ widgetId, fields, _timestamp: timestamp }),
        });

        const data = await res.json();

        if (res.ok) {
          form.classList.add('wp-hidden');
          msgEl.classList.remove('wp-hidden');
          msgEl.classList.add('wp-success');
          msgEl.textContent = cfg.successMessage || data.message || 'Thank you!';
        } else {
          msgEl.classList.remove('wp-hidden');
          msgEl.classList.add('wp-error');
          msgEl.textContent = data.error || 'Something went wrong.';
          submitBtn.disabled = false;
          submitBtn.textContent = cfg.buttonText || 'Submit';
        }
      } catch (err) {
        msgEl.classList.remove('wp-hidden');
        msgEl.classList.add('wp-error');
        msgEl.textContent = 'Network error. Please try again.';
        submitBtn.disabled = false;
        submitBtn.textContent = cfg.buttonText || 'Submit';
      }
    });
  }

  function getStyles(): string {
    return `
      .wp-hidden { display: none !important; }
      .wp-popover-trigger {
        position: fixed; bottom: 24px; right: 24px; z-index: 99999;
        width: 56px; height: 56px; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; box-shadow: 0 4px 24px rgba(0,0,0,0.3);
        transition: transform 0.2s, box-shadow 0.2s;
      }
      .wp-popover-trigger:hover { transform: scale(1.08); box-shadow: 0 6px 32px rgba(0,0,0,0.4); }
      .wp-popover-trigger.wp-active { transform: rotate(45deg); }
      .wp-popover-panel {
        position: fixed; bottom: 96px; right: 24px; z-index: 99998;
        width: 360px; max-width: calc(100vw - 48px);
        border-radius: 16px; padding: 24px;
        box-shadow: 0 8px 40px rgba(0,0,0,0.4);
        animation: wp-slide-up 0.3s ease-out;
      }
      @keyframes wp-slide-up {
        from { opacity: 0; transform: translateY(16px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .wp-signup-container {
        border-radius: 12px; padding: 24px; max-width: 400px;
        box-shadow: 0 4px 24px rgba(0,0,0,0.15);
      }
      .wp-cta-container {
        border-radius: 12px; padding: 24px;
        box-shadow: 0 4px 24px rgba(0,0,0,0.15);
      }
      .wp-cta-inner { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }
      .wp-cta-text { flex: 1; min-width: 200px; }
      .wp-cta-form { flex: 1; min-width: 240px; }
      .wp-form-wrapper { position: relative; }
      .wp-close {
        position: absolute; top: 0; right: 0; background: none; border: none;
        font-size: 24px; cursor: pointer; color: inherit; opacity: 0.6;
        transition: opacity 0.2s;
      }
      .wp-close:hover { opacity: 1; }
      .wp-heading { margin: 0 0 8px; font-size: 20px; font-weight: 700; }
      .wp-desc { margin: 0 0 16px; opacity: 0.8; font-size: 14px; line-height: 1.5; }
      .wp-field { margin-bottom: 12px; }
      .wp-label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 4px; }
      .wp-input {
        width: 100%; padding: 10px 12px; border: 1px solid; border-radius: 8px;
        font-size: 14px; background: rgba(255,255,255,0.08); color: inherit;
        outline: none; transition: border-color 0.2s; box-sizing: border-box;
      }
      .wp-input:focus { border-color: currentColor; }
      .wp-submit {
        width: 100%; padding: 12px; border: none; border-radius: 8px;
        font-size: 15px; font-weight: 600; color: white; cursor: pointer;
        transition: opacity 0.2s, transform 0.1s; margin-top: 4px;
      }
      .wp-submit:hover { opacity: 0.9; }
      .wp-submit:active { transform: scale(0.98); }
      .wp-submit:disabled { opacity: 0.6; cursor: not-allowed; }
      .wp-message {
        padding: 12px; border-radius: 8px; text-align: center;
        font-size: 14px; margin-top: 12px;
      }
      .wp-success { background: rgba(34,197,94,0.15); color: #22c55e; }
      .wp-error { background: rgba(239,68,68,0.15); color: #ef4444; }
    `;
  }
})();
