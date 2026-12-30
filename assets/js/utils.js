(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const isPrimaryUnmodifiedClick = (event) => (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );

  /**
   * Создаёт и подключает кнопку возврата в начало страницы.
   * Инжектируется через JS, чтобы не оставлять нерабочий элемент при scripting: none.
   */
  const initBackToTop = () => {
    if (document.querySelector('[data-util="back-to-top"]')) {
      return;
    }

    const focusTarget = document.getElementById('top') || document.querySelector('main');
    const targetHref = focusTarget && focusTarget.id ? `#${focusTarget.id}` : '#top';

    const link = document.createElement('a');
    link.className = 'util-top';
    link.href = targetHref;
    link.dataset.util = 'back-to-top';
    link.setAttribute('aria-label', 'Наверх');
    link.title = 'Наверх';

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'util-top-icon');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', 'M5.75 11.75L10 7.5L14.25 11.75');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.35');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    svg.appendChild(path);
    link.appendChild(svg);
    document.body.appendChild(link);

    let rafId = 0;

    const updateVisibility = () => {
      rafId = 0;
      const threshold = Math.max(400, Math.round(window.innerHeight * 0.6));
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const shouldShow = maxScroll > threshold && window.scrollY >= threshold;
      link.classList.toggle('is-visible', shouldShow);
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) {
        return;
      }
      rafId = window.requestAnimationFrame(updateVisibility);
    };

    link.addEventListener('click', (event) => {
      if (!isPrimaryUnmodifiedClick(event)) {
        return;
      }

      event.preventDefault();

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });

      if (focusTarget) {
        if (!focusTarget.hasAttribute('tabindex')) {
          focusTarget.setAttribute('tabindex', '-1');
        }
        focusTarget.focus({ preventScroll: true });
      }
    });

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('pageshow', scheduleUpdate);

    if ('ResizeObserver' in window) {
      const resizeObserver = new ResizeObserver(scheduleUpdate);
      resizeObserver.observe(document.documentElement);
    }

    updateVisibility();
  };

  const init = () => {
    initBackToTop();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();