(() => {
  'use strict';

  if (window.top !== window.self) {
    try {
      window.top.location.replace(window.self.location.href);
    } catch {
      document.documentElement.replaceChildren();
      return;
    }
  }

  const mobileNav = document.getElementById('mobile-nav');
  const hasPopover = Boolean(mobileNav && typeof mobileNav.hidePopover === 'function');
  const bgRegions = Array.from(document.querySelectorAll('main, footer'));

  const syncBackgroundInert = (isOpen) => {
    for (const region of bgRegions) {
      if ('inert' in region) {
        region.inert = isOpen;
      }
    }
  };

  const isPopoverOpen = () => {
    if (!hasPopover) {
      return false;
    }
    try {
      return mobileNav.matches(':popover-open');
    } catch {
      return false;
    }
  };

  const closePopoverIfOpen = () => {
    if (isPopoverOpen()) {
      mobileNav.hidePopover();
    }
    syncBackgroundInert(false);
  };

  const isPrimaryUnmodifiedClick = (event) => (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );

  if (hasPopover) {
    const navToggle = document.querySelector('[popovertarget="mobile-nav"]');
    if (navToggle) {
      navToggle.setAttribute('aria-expanded', String(isPopoverOpen()));
    }

    mobileNav.addEventListener('toggle', (event) => {
      const isOpen = event.newState
        ? event.newState === 'open'
        : isPopoverOpen();
      if (navToggle) {
        navToggle.setAttribute('aria-expanded', String(isOpen));
      }
      syncBackgroundInert(isOpen);
    });

    mobileNav.addEventListener('click', (event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link) {
        return;
      }

      const href = link.getAttribute('href') || '';
      if (!href.startsWith('#') || href.length <= 1) {
        closePopoverIfOpen();
        return;
      }

      if (!isPrimaryUnmodifiedClick(event)) {
        return;
      }

      const rawId = href.slice(1);
      let target = document.getElementById(rawId);
      if (!target) {
        try {
          target = document.getElementById(decodeURIComponent(rawId));
        } catch {
          target = null;
        }
      }

      if (!target) {
        closePopoverIfOpen();
        return;
      }

      event.preventDefault();
      closePopoverIfOpen();

      if (!target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
      }
      target.focus({ preventScroll: true });

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });

      if (window.location.hash !== href) {
        if (window.history && typeof window.history.pushState === 'function') {
          try {
            window.history.pushState(null, '', href);
          } catch {
            window.location.hash = href;
          }
        } else {
          window.location.hash = href;
        }
      }
    });

    const desktopQuery = window.matchMedia('(min-width: 60rem)');
    desktopQuery.addEventListener('change', (event) => {
      if (event.matches) {
        closePopoverIfOpen();
      }
    });

    window.addEventListener('pagehide', closePopoverIfOpen);
  }

  const tgDialog = document.getElementById('tg-leave-dialog');
  if (tgDialog && typeof tgDialog.showModal === 'function') {
    const confirmLink = document.getElementById('tg-confirm-link');
    const cancelBtn = tgDialog.querySelector('[data-tg-cancel]');
    const targetUrlCode = tgDialog.querySelector('code');
    let backdropPointerDown = false;

    document.addEventListener('click', (event) => {
      if (!isPrimaryUnmodifiedClick(event)) {
        return;
      }

      const link = event.target instanceof Element
        ? event.target.closest('a[href^="https://t.me/"], a[href^="https://telegram.me/"]')
        : null;

      if (!link || link.closest('#tg-leave-dialog')) {
        return;
      }

      let parsedUrl;
      try {
        parsedUrl = new URL(link.href, window.location.href);
      } catch {
        return;
      }

      if (parsedUrl.protocol !== 'https:') {
        return;
      }

      event.preventDefault();
      closePopoverIfOpen();

      if (confirmLink) {
        confirmLink.href = parsedUrl.href;
      }

      if (targetUrlCode) {
        targetUrlCode.textContent = `${parsedUrl.host}${parsedUrl.pathname}${parsedUrl.search}`;
      }

      if (!tgDialog.open) {
        tgDialog.showModal();
      }
    });

    if (cancelBtn) {
	  cancelBtn.addEventListener('click', () => {
		// Если браузер нативно поддерживает Invoker Commands API (Chrome 135+),
		// он закроет диалог сам — не вызываем tgDialog.close() повторно.
		if ('commandForElement' in HTMLButtonElement.prototype && cancelBtn.hasAttribute('commandfor')) {
		  return;
		}

		// Для остальных браузеров (Safari, старые движки) работает JS-фоллбэк:
		if (tgDialog.open) {
		  tgDialog.close('cancel');
		}
	  });
	}

    if (confirmLink) {
      confirmLink.addEventListener('click', () => {
        window.setTimeout(() => {
          if (tgDialog.open) {
            tgDialog.close('confirm');
          }
        }, 0);
      });
    }

    tgDialog.addEventListener('pointerdown', (event) => {
      backdropPointerDown = event.target === tgDialog;
    });

    tgDialog.addEventListener('click', (event) => {
      if (event.target === tgDialog && backdropPointerDown && tgDialog.open) {
        tgDialog.close('backdrop');
      }
      backdropPointerDown = false;
    });

    window.addEventListener('pagehide', () => {
      backdropPointerDown = false;
      if (tgDialog.open) {
        tgDialog.close();
      }
    });
  }
})();