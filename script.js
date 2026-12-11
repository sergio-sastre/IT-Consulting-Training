(function () {
  'use strict';

  // 0. Umami Analytics Helper (queues early events until deferred Umami script loads)
  const PAGE_NAME = (() => {
    const seg = window.location.pathname.split('/').pop() || 'index.html';
    const clean = seg.replace(/\.html$/i, '').toLowerCase();
    return clean === 'index' || clean === '' ? 'home' : clean;
  })();

  const pendingAnalyticsEvents = [];
  let analyticsFlushTimer = null;

  function flushAnalyticsQueue() {
    if (!window.umami || typeof window.umami.track !== 'function') return false;
    while (pendingAnalyticsEvents.length > 0) {
      const item = pendingAnalyticsEvents.shift();
      try {
        window.umami.track(item.name, item.data);
      } catch (_) {
        // Ignore analytics errors
      }
    }
    return true;
  }

  function trackEvent(name, data) {
    if (window.umami && typeof window.umami.track === 'function') {
      try {
        window.umami.track(name, data);
      } catch (_) {
        // Ignore analytics errors
      }
      return;
    }

    pendingAnalyticsEvents.push({ name, data });
    if (!analyticsFlushTimer) {
      let attempts = 0;
      analyticsFlushTimer = window.setInterval(() => {
        attempts += 1;
        if (flushAnalyticsQueue() || attempts >= 25) {
          window.clearInterval(analyticsFlushTimer);
          analyticsFlushTimer = null;
        }
      }, 200);
    }
  }

  window.addEventListener('load', flushAnalyticsQueue, { once: true });

  // 1. Scroll Reveal (progressive enhancement — never hides above-the-fold or no-JS content)
  const revealElements = document.querySelectorAll('.reveal');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;
            el.classList.add('is-visible');
            obs.unobserve(el);
            window.setTimeout(() => {
              el.classList.remove('reveal', 'reveal-pending', 'is-visible');
            }, 420);
          }
        });
      },
      { threshold: 0.01, rootMargin: '0px 0px 80px 0px' }
    );

    revealElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight + 80) {
        el.classList.remove('reveal');
      } else {
        el.classList.add('reveal-pending');
        observer.observe(el);
      }
    });
  } else {
    revealElements.forEach((el) => el.classList.remove('reveal', 'reveal-pending'));
  }

  // 1b. Mobile Navigation Drawer & Sticky Header Scroll Shadow (All Pages)
  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    let headerScrolled = false;
    const syncHeaderShadow = () => {
      const next = window.scrollY > 12;
      if (next !== headerScrolled) {
        headerScrolled = next;
        siteHeader.classList.toggle('is-scrolled', next);
      }
    };
    syncHeaderShadow();
    window.addEventListener('scroll', syncHeaderShadow, { passive: true });
  }

  const navMenuToggle = document.querySelector('.nav-menu-toggle');
  const desktopNavLinks = document.querySelectorAll('.header-nav .nav-pill');

  if (siteHeader && navMenuToggle && desktopNavLinks.length > 0) {
    const mobileBackdrop = document.createElement('div');
    mobileBackdrop.className = 'mobile-nav-backdrop';
    mobileBackdrop.setAttribute('aria-hidden', 'true');

    const mobilePanel = document.createElement('nav');
    mobilePanel.className = 'mobile-nav-panel';
    mobilePanel.id = 'mobile-nav-panel';
    mobilePanel.setAttribute('aria-label', 'Mobile navigation');
    mobilePanel.setAttribute('aria-hidden', 'true');
    mobilePanel.inert = true;

    const panelContainer = document.createElement('div');
    panelContainer.className = 'container';

    const panelList = document.createElement('div');
    panelList.className = 'mobile-nav-list';

    desktopNavLinks.forEach((pill) => {
      if (pill.hidden) return;
      const link = document.createElement('a');
      link.className = 'mobile-nav-link';
      link.href = pill.getAttribute('href') || '#';
      link.textContent = pill.textContent.replace(/\s+/g, ' ').trim();

      if (pill.hasAttribute('data-cohort-promo')) {
        link.setAttribute('data-cohort-promo', '');
      }

      if (pill.getAttribute('aria-current') === 'page' || pill.classList.contains('nav-pill--active')) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'page');
      }

      link.addEventListener('click', () => {
        setMenuOpen(false);
      });

      panelList.appendChild(link);
    });

    panelContainer.appendChild(panelList);
    mobilePanel.appendChild(panelContainer);
    siteHeader.appendChild(mobileBackdrop);
    siteHeader.appendChild(mobilePanel);

    let isMenuOpen = false;

    function setMenuOpen(open) {
      isMenuOpen = open;
      mobilePanel.classList.toggle('is-open', open);
      mobileBackdrop.classList.toggle('is-open', open);
      mobilePanel.setAttribute('aria-hidden', String(!open));
      mobilePanel.inert = !open;
      navMenuToggle.setAttribute('aria-expanded', String(open));
      navMenuToggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    }

    let touchStartX = 0;
    let touchStartY = 0;
    let touchMoved = false;
    let lastTouchToggleAt = 0;

    navMenuToggle.addEventListener(
      'touchstart',
      (event) => {
        if (event.touches.length !== 1) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
        touchMoved = false;
      },
      { passive: true }
    );

    navMenuToggle.addEventListener(
      'touchmove',
      (event) => {
        if (event.touches.length !== 1) return;
        const dx = Math.abs(event.touches[0].clientX - touchStartX);
        const dy = Math.abs(event.touches[0].clientY - touchStartY);
        if (dx > 10 || dy > 10) {
          touchMoved = true;
        }
      },
      { passive: true }
    );

    navMenuToggle.addEventListener('touchend', (event) => {
      if (touchMoved) return;
      event.preventDefault();
      event.stopPropagation();
      lastTouchToggleAt = Date.now();
      setMenuOpen(!isMenuOpen);
    });

    navMenuToggle.addEventListener('click', (event) => {
      event.stopPropagation();
      if (Date.now() - lastTouchToggleAt < 450) return;
      setMenuOpen(!isMenuOpen);
    });

    mobileBackdrop.addEventListener('click', () => {
      setMenuOpen(false);
    });

    document.querySelectorAll('[data-contact-modal]').forEach((trigger) => {
      trigger.addEventListener('click', () => {
        if (isMenuOpen) setMenuOpen(false);
      });
    });

    document.addEventListener('click', (event) => {
      if (isMenuOpen && !siteHeader.contains(event.target)) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && isMenuOpen) {
        setMenuOpen(false);
        navMenuToggle.focus();
      }
    });

    const desktopMedia = window.matchMedia('(min-width: 760px)');
    const handleDesktopChange = (event) => {
      if (event.matches && isMenuOpen) {
        setMenuOpen(false);
      }
    };
    if (typeof desktopMedia.addEventListener === 'function') {
      desktopMedia.addEventListener('change', handleDesktopChange);
    } else if (typeof desktopMedia.addListener === 'function') {
      desktopMedia.addListener(handleDesktopChange);
    }
  }

  // 2. Silky-Smooth 3D Tilt on the Floating Profile Card (rAF lerp)
  const profileCard = document.getElementById('profile-card');
  if (profileCard && !prefersReducedMotion) {
    let targetX = 0;
    let targetY = 0;
    let targetScale = 1;
    let currentX = 0;
    let currentY = 0;
    let currentScale = 1;
    let rafId = null;

    const ease = 0.1;

    function animateTilt() {
      currentX += (targetX - currentX) * ease;
      currentY += (targetY - currentY) * ease;
      currentScale += (targetScale - currentScale) * ease;

      profileCard.style.transform =
        `perspective(900px) rotateX(${currentX.toFixed(3)}deg) rotateY(${currentY.toFixed(3)}deg) scale3d(${currentScale.toFixed(4)}, ${currentScale.toFixed(4)}, 1)`;

      const settled =
        Math.abs(targetX - currentX) < 0.01 &&
        Math.abs(targetY - currentY) < 0.01 &&
        Math.abs(targetScale - currentScale) < 0.0005;

      if (!settled) {
        rafId = window.requestAnimationFrame(animateTilt);
      } else {
        if (targetX === 0 && targetY === 0 && targetScale === 1) {
          profileCard.style.transform = '';
        }
        rafId = null;
      }
    }

    function startTiltLoop() {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(animateTilt);
      }
    }

    profileCard.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return;
      const rect = profileCard.getBoundingClientRect();
      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;
      targetY = (px - 0.5) * 7;
      targetX = (0.5 - py) * 7;
      targetScale = 1.01;

      profileCard.classList.add('is-tilting');
      profileCard.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      profileCard.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      startTiltLoop();
    });

    profileCard.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      targetScale = 1;
      profileCard.classList.remove('is-tilting');
      startTiltLoop();
    });
  }

  // 2b. Subtle Specular Spotlight across Split-Chamber Cards
  if (!prefersReducedMotion) {
    const spotlightCards = document.querySelectorAll(
      '.service-card, .gde-card, .award-card, .impact-card'
    );
    spotlightCards.forEach((card) => {
      card.addEventListener(
        'pointermove',
        (e) => {
          const rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const x = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
          const y = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);
          card.style.setProperty('--mx', `${x}%`);
          card.style.setProperty('--my', `${y}%`);
        },
        { passive: true }
      );
    });
  }

  // 3. Sync GDE & Peer Bonus badge box heights on desktop
  const gdeBadgesBox = document.querySelector('.gde-badges-box');
  const awardBadgeBox = document.querySelector('.award-badge-box');

  if (gdeBadgesBox && awardBadgeBox) {
    const syncBadgeBoxHeights = () => {
      gdeBadgesBox.style.minHeight = '';
      awardBadgeBox.style.minHeight = '';

      if (window.innerWidth >= 900) {
        const maxHeight = Math.max(
          gdeBadgesBox.getBoundingClientRect().height,
          awardBadgeBox.getBoundingClientRect().height
        );
        const target = `${Math.ceil(maxHeight)}px`;
        gdeBadgesBox.style.minHeight = target;
        awardBadgeBox.style.minHeight = target;
      }
    };

    syncBadgeBoxHeights();
    window.addEventListener('resize', syncBadgeBoxHeights);
    window.addEventListener('load', syncBadgeBoxHeights);
  }

  // 4. Resume Experience Filter Pills
  const filterPills = document.querySelectorAll('.filter-pill[data-filter]');
  if (filterPills.length > 0) {
    const majorItems = document.querySelectorAll('#major-timeline .exp-entry');
    const minorWrap = document.getElementById('minor-projects-wrap');
    const minorCards = document.querySelectorAll('#minor-projects-wrap .minor-card');

    filterPills.forEach((pill) => {
      pill.addEventListener('click', () => {
        const selected = pill.getAttribute('data-filter') || 'all';

        filterPills.forEach((btn) => {
          const active = btn === pill;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', String(active));
        });

        majorItems.forEach((item) => {
          const cats = (item.getAttribute('data-categories') || '').split(/\s+/);
          item.hidden = selected !== 'all' && !cats.includes(selected);
        });

        let visibleMinorCount = 0;
        minorCards.forEach((card) => {
          const cats = (card.getAttribute('data-categories') || '').split(/\s+/);
          const match = selected === 'all' || cats.includes(selected);
          card.hidden = !match;
          if (match) visibleMinorCount += 1;
        });

        if (minorWrap) {
          minorWrap.hidden = visibleMinorCount === 0;
        }
      });
    });
  }

  // 5. Print / Save PDF & One-Click Email Copy (Resume Page)
  const getContactEmail = () => ['sergio.sastre.florez', 'gmail.com'].join('@');

  const printEmailEl = document.getElementById('print-contact-email');
  if (printEmailEl) {
    printEmailEl.textContent = getContactEmail();
  }

  const printBtn = document.getElementById('print-resume-btn');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      trackEvent('resume-print', { page: PAGE_NAME });
      window.print();
    });
  }

  // 5b. Contact Email Chooser Modal (All Pages)
  const contactTriggers = document.querySelectorAll('[data-contact-modal]');
  if (contactTriggers.length > 0) {

    const CONTACT_TOPICS = {
      project: {
        eyebrow: 'Architecture & Feature Delivery',
        title: 'Discuss a project',
        subject: 'Project Inquiry — Architecture & Feature Delivery',
        body:
          "Hi Sergio,\n\nWe'd like to discuss an Android architecture / feature delivery project.\n\n- Team / Company:\n- Timeline:\n- Brief context:\n"
      },
      audit: {
        eyebrow: 'Testing & CI/CD Audit',
        title: 'Request an audit',
        subject: 'Audit Inquiry — Testing & CI/CD Audit',
        body:
          "Hi Sergio,\n\nWe're interested in a Testing & CI/CD audit for our Android team.\n\n- Team / Company:\n- Main pain points:\n- Target timeframe:\n"
      },
      workshop: {
        eyebrow: 'Team Workshops — AI, Testing & Compose',
        title: 'Book a workshop',
        subject: 'Workshop Inquiry — Android Team Workshop',
        body:
          "Hi Sergio,\n\nWe'd like to inquire about a hands-on Android workshop for our team (e.g. AI-driven workflows, screenshot/UI testing, or Compose).\n\n- Team / Company & size:\n- Preferred format (Remote / Munich / On-site):\n- Topics or goals:\n"
      },
      general: {
        eyebrow: 'Get in Touch',
        title: 'Choose how to reach out',
        subject: 'Consulting & Training Inquiry',
        body:
          "Hi Sergio,\n\nI'd love to discuss how we might work together.\n\n- Team / Company:\n- Topic (Project / Audit / Workshop):\n- Brief context:\n"
      }
    };

    let modalEl = null;
    let eyebrowEl = null;
    let titleEl = null;
    let copyOptionEl = null;
    let copyLabelEl = null;
    let copyBadgeEl = null;
    let copyResetTimer = null;
    let currentTopic = CONTACT_TOPICS.general;
    let currentTopicKey = 'general';

    const DEFAULT_COPY_LABEL = 'Copy email address';
    const DEFAULT_COPY_BADGE = 'Copy';

    function resetCopyState() {
      if (copyResetTimer) {
        window.clearTimeout(copyResetTimer);
        copyResetTimer = null;
      }
      if (copyOptionEl) {
        copyOptionEl.classList.remove('is-copied', 'is-copy-error');
      }
      if (copyLabelEl) copyLabelEl.textContent = DEFAULT_COPY_LABEL;
      if (copyBadgeEl) copyBadgeEl.textContent = DEFAULT_COPY_BADGE;
    }

    function closeContactModal() {
      if (!modalEl) return;
      if (typeof modalEl.close === 'function' && modalEl.open) {
        modalEl.close();
      } else {
        modalEl.removeAttribute('open');
        document.body.style.overflow = '';
        resetCopyState();
      }
    }

    async function copyEmailToClipboard(email) {
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(email);
          return true;
        } catch (_err) {
          // Fall back to execCommand below
        }
      }

      const textarea = document.createElement('textarea');
      textarea.value = email;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.top = '0';
      textarea.style.opacity = '0';
      const host = modalEl || document.body;
      host.appendChild(textarea);
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, email.length);

      let copied = false;
      try {
        copied = document.execCommand('copy');
      } catch (_err) {
        copied = false;
      }
      textarea.remove();
      if (copyOptionEl) copyOptionEl.focus();
      return copied;
    }

    function ensureContactModal() {
      if (modalEl) return modalEl;

      const dialog = document.createElement('dialog');
      dialog.className = 'contact-modal';
      dialog.id = 'contact-modal';
      dialog.setAttribute('tabindex', '-1');
      dialog.setAttribute('aria-labelledby', 'contact-modal-title');
      dialog.setAttribute('aria-describedby', 'contact-modal-desc');

      dialog.innerHTML = `
        <div class="contact-modal-inner">
          <div class="contact-modal-header">
            <div>
              <span class="contact-modal-eyebrow" id="contact-modal-eyebrow">Get in Touch</span>
              <h2 class="contact-modal-title" id="contact-modal-title">Choose how to reach out</h2>
              <p class="contact-modal-desc" id="contact-modal-desc">
                A subject line and starter note will be pre-filled for you.
              </p>
            </div>
            <button type="button" class="contact-modal-close" aria-label="Close dialog">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </button>
          </div>

          <div class="contact-modal-body">
            <div class="contact-option-grid">
              <button type="button" class="contact-option contact-option--card" data-contact-action="gmail">
                <span class="contact-option-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                </span>
                <span class="contact-option-copy">
                  <span class="contact-option-title">Gmail</span>
                  <span class="contact-option-sub">Pre-filled web draft</span>
                </span>
                <span class="contact-option-arrow" aria-hidden="true">&#8599;</span>
              </button>

              <button type="button" class="contact-option contact-option--card" data-contact-action="outlook">
                <span class="contact-option-icon" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M21.2 8.4c.5.38.8.97.8 1.6v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 .8-1.6l8-6a2 2 0 0 1 2.4 0l8 6Z" />
                    <path d="m22 10-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 10" />
                  </svg>
                </span>
                <span class="contact-option-copy">
                  <span class="contact-option-title">Outlook Web</span>
                  <span class="contact-option-sub">Microsoft 365 draft</span>
                </span>
                <span class="contact-option-arrow" aria-hidden="true">&#8599;</span>
              </button>
            </div>

            <button type="button" class="contact-option contact-option--wide" data-contact-action="mailto">
              <span class="contact-option-icon" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                  <path d="m22 2-7 20-4-9-9-4Z" />
                  <path d="M22 2 11 13" />
                </svg>
              </span>
              <span class="contact-option-copy">
                <span class="contact-option-title">Default Mail App</span>
                <span class="contact-option-sub">Apple Mail, Outlook desktop, or Thunderbird</span>
              </span>
              <span class="contact-option-arrow" aria-hidden="true">&rarr;</span>
            </button>
          </div>

          <div class="contact-modal-footer">
            <button type="button" class="contact-copy-bar" data-contact-action="copy">
              <span class="contact-copy-icon" aria-hidden="true">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                  <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
                  <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </svg>
              </span>
              <span class="contact-copy-label" aria-live="polite">${DEFAULT_COPY_LABEL}</span>
              <span class="contact-copy-badge">${DEFAULT_COPY_BADGE}</span>
            </button>
            <p class="contact-modal-note">Replies typically within 1 business day &middot; EN / DE / ES</p>
          </div>
        </div>
      `;

      document.body.appendChild(dialog);
      modalEl = dialog;
      eyebrowEl = dialog.querySelector('#contact-modal-eyebrow');
      titleEl = dialog.querySelector('#contact-modal-title');
      copyOptionEl = dialog.querySelector('[data-contact-action="copy"]');
      copyLabelEl = copyOptionEl.querySelector('.contact-copy-label');
      copyBadgeEl = copyOptionEl.querySelector('.contact-copy-badge');

      dialog.querySelector('.contact-modal-close').addEventListener('click', closeContactModal);

      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) {
          closeContactModal();
        }
      });

      dialog.addEventListener('close', () => {
        document.body.style.overflow = '';
        resetCopyState();
      });

      dialog.querySelectorAll('[data-contact-action]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const action = btn.getAttribute('data-contact-action');
          trackEvent('contact-action', { action, topic: currentTopicKey, page: PAGE_NAME });
          const email = getContactEmail();
          const subject = encodeURIComponent(currentTopic.subject);
          const body = encodeURIComponent(currentTopic.body);
          const to = encodeURIComponent(email);

          if (action === 'gmail') {
            window.open(
              `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${subject}&body=${body}`,
              '_blank',
              'noopener,noreferrer'
            );
            closeContactModal();
            return;
          }

          if (action === 'outlook') {
            window.open(
              `https://outlook.office.com/mail/deeplink/compose?to=${to}&subject=${subject}&body=${body}`,
              '_blank',
              'noopener,noreferrer'
            );
            closeContactModal();
            return;
          }

          if (action === 'mailto') {
            window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
            closeContactModal();
            return;
          }

          if (action === 'copy') {
            const ok = await copyEmailToClipboard(email);
            if (copyResetTimer) window.clearTimeout(copyResetTimer);
            if (ok) {
              copyOptionEl.classList.remove('is-copy-error');
              copyOptionEl.classList.add('is-copied');
              copyLabelEl.textContent = 'Email copied to clipboard';
              copyBadgeEl.textContent = 'Copied ✓';
            } else {
              copyOptionEl.classList.remove('is-copied');
              copyOptionEl.classList.add('is-copy-error');
              copyLabelEl.textContent = 'Copy blocked — use an email option above';
              copyBadgeEl.textContent = 'Blocked';
            }
            copyResetTimer = window.setTimeout(resetCopyState, 2400);
          }
        });
      });

      return dialog;
    }

    contactTriggers.forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        const topicKey = trigger.getAttribute('data-contact-topic') || 'general';
        currentTopicKey = CONTACT_TOPICS[topicKey] ? topicKey : 'general';
        currentTopic = CONTACT_TOPICS[currentTopicKey];
        trackEvent('contact-open', { topic: currentTopicKey, page: PAGE_NAME });

        const dialog = ensureContactModal();
        eyebrowEl.textContent = currentTopic.eyebrow;
        titleEl.textContent = currentTopic.title;
        resetCopyState();

        document.body.style.overflow = 'hidden';
        if (typeof dialog.showModal === 'function') {
          dialog.showModal();
        } else {
          dialog.setAttribute('open', '');
        }
        dialog.focus({ preventScroll: true });
      });
    });
  }

  // 6. Dynamic Ongoing Role Duration (inclusive month count, e.g. "3 yrs 4 mos")
  const dynamicDurations = document.querySelectorAll('[data-duration-start]');
  if (dynamicDurations.length > 0) {
    const now = new Date();
    const nowYear = now.getFullYear();
    const nowMonth = now.getMonth() + 1;

    dynamicDurations.forEach((el) => {
      const raw = el.getAttribute('data-duration-start') || '';
      const match = /^(\d{4})-(\d{2})$/.exec(raw);
      if (!match) return;

      const startYear = Number(match[1]);
      const startMonth = Number(match[2]);
      const totalMonths = Math.max(
        1,
        (nowYear - startYear) * 12 + (nowMonth - startMonth) + 1
      );
      const years = Math.floor(totalMonths / 12);
      const months = totalMonths % 12;

      const parts = [];
      if (years > 0) parts.push(`${years} ${years === 1 ? 'yr' : 'yrs'}`);
      if (months > 0) parts.push(`${months} ${months === 1 ? 'mo' : 'mos'}`);
      el.textContent = parts.join(' ');
    });
  }

  // 7. Dynamic Total Years of Experience (e.g. "12+" since 2014-03)
  const yearsSinceEls = document.querySelectorAll('[data-years-since]');
  if (yearsSinceEls.length > 0) {
    const now = new Date();
    const nowYear = now.getFullYear();
    const nowMonth = now.getMonth() + 1;

    yearsSinceEls.forEach((el) => {
      const raw = el.getAttribute('data-years-since') || '';
      const match = /^(\d{4})-(\d{2})$/.exec(raw);
      if (!match) return;

      const startYear = Number(match[1]);
      const startMonth = Number(match[2]);
      const totalMonths = Math.max(
        0,
        (nowYear - startYear) * 12 + (nowMonth - startMonth)
      );
      const years = Math.floor(totalMonths / 12);
      el.textContent = `${years}+`;
    });
  }

  // 8. Micro Data-Visualizations & Interactive Proportional Career Ribbon
  const releaseGrid = document.getElementById('viz-release-grid');
  if (releaseGrid) {
    // 52 weeks (1 full year): <5 low-criticality issue markers across the span
    const lowCritIndices = new Set([3, 22, 31, 50]);
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 52; i += 1) {
      const tick = document.createElement('span');
      tick.className = lowCritIndices.has(i) ? 'viz-tick viz-tick--hotfix' : 'viz-tick';
      frag.appendChild(tick);
    }
    releaseGrid.appendChild(frag);
  }

  const ribbonCurrent = document.querySelector('[data-ribbon-start]');
  if (ribbonCurrent) {
    const raw = ribbonCurrent.getAttribute('data-ribbon-start') || '';
    const match = /^(\d{4})-(\d{2})$/.exec(raw);
    if (match) {
      const now = new Date();
      const totalMonths = Math.max(
        1,
        (now.getFullYear() - Number(match[1])) * 12 + (now.getMonth() + 1 - Number(match[2])) + 1
      );
      ribbonCurrent.style.flexGrow = String(totalMonths);
      const yrs = Math.floor(totalMonths / 12);
      const mos = totalMonths % 12;
      const shortDur = [yrs > 0 ? `${yrs}y` : '', mos > 0 ? `${mos}m` : ''].filter(Boolean).join(' ');
      const longDur = [
        yrs > 0 ? `${yrs} ${yrs === 1 ? 'yr' : 'yrs'}` : '',
        mos > 0 ? `${mos} ${mos === 1 ? 'mo' : 'mos'}` : ''
      ].filter(Boolean).join(' ');

      const labelEl = ribbonCurrent.querySelector('[data-ribbon-label]');
      if (labelEl) {
        const base = labelEl.getAttribute('data-ribbon-label') || 'Current';
        labelEl.textContent = `${base} · ${shortDur}`;
      }
      document.querySelectorAll('[data-ribbon-short-dur]').forEach((el) => {
        el.textContent = shortDur;
      });
      const currentLaneFill = document.querySelector('[data-lane-current]');
      if (currentLaneFill) {
        currentLaneFill.setAttribute('data-lane-months', String(totalMonths));
      }
      const laneFills = Array.from(document.querySelectorAll('.ribbon-lane-fill[data-lane-months]'));
      if (laneFills.length > 0) {
        const chronological = laneFills.slice().reverse();
        const totalSpanMonths = chronological.reduce(
          (sum, el) => sum + Math.max(1, Number(el.getAttribute('data-lane-months')) || 1),
          0
        );
        let offsetMonths = 0;
        chronological.forEach((el) => {
          const months = Math.max(1, Number(el.getAttribute('data-lane-months')) || 1);
          el.style.left = `${((offsetMonths / totalSpanMonths) * 100).toFixed(2)}%`;
          el.style.width = `${((months / totalSpanMonths) * 100).toFixed(2)}%`;
          offsetMonths += months;
        });
      }
      ribbonCurrent.setAttribute(
        'data-tooltip',
        `Deutsche Bahn Systel · Aug 2023–Present (${longDur})`
      );
    }
  }

  const ribbonCard = document.querySelector('.career-ribbon-card');
  const ribbonBar = ribbonCard ? ribbonCard.querySelector('.career-ribbon-bar') : null;
  if (ribbonCard && ribbonBar) {
    const ribbonSegLabels = Array.from(ribbonBar.querySelectorAll('.ribbon-seg-label'));
    const compactMq = window.matchMedia('(max-width: 959px)');

    const checkRibbonFit = () => {
      if (compactMq.matches) {
        ribbonCard.classList.remove('is-compact-ribbon');
        return;
      }
      const wasCompact = ribbonCard.classList.contains('is-compact-ribbon');
      if (wasCompact) {
        ribbonCard.classList.remove('is-compact-ribbon');
      }
      const hasEllipsis = ribbonSegLabels.some(
        (label) => label.scrollWidth > label.clientWidth
      );
      ribbonCard.classList.toggle('is-compact-ribbon', hasEllipsis);
    };

    checkRibbonFit();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(checkRibbonFit);
    }

    if (typeof ResizeObserver === 'function') {
      let rafId = 0;
      let lastWidth = Math.round(ribbonCard.getBoundingClientRect().width);
      const ro = new ResizeObserver((entries) => {
        const nextWidth = Math.round(entries[0].contentRect.width);
        if (nextWidth === lastWidth) return;
        lastWidth = nextWidth;
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(checkRibbonFit);
      });
      ro.observe(ribbonCard);
    } else {
      window.addEventListener('resize', checkRibbonFit, { passive: true });
    }
  }

  const jumpTriggers = document.querySelectorAll('[data-jump]');
  if (jumpTriggers.length > 0) {
    const allFilterPill = document.querySelector('.filter-pill[data-filter="all"]');
    jumpTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const selector = trigger.getAttribute('data-jump');
        if (!selector) return;
        const target = document.querySelector(selector);
        if (!target) return;

        if (target.hidden && allFilterPill) {
          allFilterPill.click();
        }

        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const card = target.querySelector('.exp-card') || target;
        card.classList.remove('is-jump-highlight');
        void card.offsetWidth;
        card.classList.add('is-jump-highlight');
      });
    });
  }

  // 8b. Speaking Page Category Filters
  const speakingFilterButtons = document.querySelectorAll('[data-speaking-filter]');
  const speakingGroups = document.querySelectorAll('[data-speaking-group]');
  if (speakingFilterButtons.length > 0 && speakingGroups.length > 0) {
    speakingFilterButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.getAttribute('data-speaking-filter') || 'all';
        speakingFilterButtons.forEach((other) => {
          const isActive = other === btn;
          other.classList.toggle('is-active', isActive);
          other.setAttribute('aria-selected', String(isActive));
        });
        speakingGroups.forEach((group) => {
          const groupKey = group.getAttribute('data-speaking-group');
          const show = selected === 'all' || groupKey === selected;
          group.hidden = !show;
          if (show) {
            group.querySelectorAll('.reveal').forEach((el) => {
              el.classList.remove('reveal', 'reveal-pending', 'is-visible');
            });
          }
        });
      });
    });
  }

  // 8c. Live GitHub Star Counts (with static HTML fallbacks & sessionStorage cache)
  const starNodes = document.querySelectorAll('[data-github-stars]');
  const totalStarNodes = document.querySelectorAll('[data-github-stars-total]');
  if (starNodes.length > 0 || totalStarNodes.length > 0) {
    const CACHE_KEY = 'gh_stars_cache_v1';
    const CACHE_TTL_MS = 30 * 60 * 1000;
    const nowMs = Date.now();
    let cache = {};

    try {
      const raw = window.sessionStorage.getItem(CACHE_KEY);
      if (raw) cache = JSON.parse(raw) || {};
    } catch (_) {
      cache = {};
    }

    const reposNeeded = new Set();
    starNodes.forEach((el) => {
      const repo = el.getAttribute('data-github-stars');
      if (repo) reposNeeded.add(repo);
    });
    totalStarNodes.forEach((el) => {
      const list = (el.getAttribute('data-github-stars-total') || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      list.forEach((repo) => reposNeeded.add(repo));
    });

    const fetchRepoStars = async (repo) => {
      const cached = cache[repo];
      if (cached && typeof cached.count === 'number' && nowMs - cached.ts < CACHE_TTL_MS) {
        return cached.count;
      }
      try {
        const res = await window.fetch(`https://api.github.com/repos/${repo}`, {
          headers: { Accept: 'application/vnd.github+json' }
        });
        if (!res.ok) return null;
        const data = await res.json();
        if (typeof data.stargazers_count !== 'number') return null;
        cache[repo] = { count: data.stargazers_count, ts: Date.now() };
        try {
          window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(cache));
        } catch (_) {
          // Ignore storage quota / private mode errors
        }
        return data.stargazers_count;
      } catch (_) {
        return null;
      }
    };

    Promise.all(
      Array.from(reposNeeded).map(async (repo) => [repo, await fetchRepoStars(repo)])
    ).then((entries) => {
      const counts = Object.fromEntries(entries);

      starNodes.forEach((el) => {
        const repo = el.getAttribute('data-github-stars');
        const count = repo ? counts[repo] : null;
        if (typeof count === 'number') {
          el.textContent = count.toLocaleString('en-US');
        }
      });

      totalStarNodes.forEach((el) => {
        const repos = (el.getAttribute('data-github-stars-total') || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        const resolved = repos.map((r) => counts[r]);
        if (repos.length > 0 && resolved.every((v) => typeof v === 'number')) {
          const sum = resolved.reduce((acc, n) => acc + n, 0);
          el.textContent = sum.toLocaleString('en-US');
        }
      });
    });
  }

  // 8d. Live Monthly Library Downloads (sum of JitPack & Scarf badges with static fallback)
  const downloadNodes = document.querySelectorAll('[data-library-downloads]');
  if (downloadNodes.length > 0) {
    const DL_CACHE_KEY = 'lib_downloads_cache_v1';
    const DL_CACHE_TTL_MS = 30 * 60 * 1000;
    const scarfBadgeUrl =
      'https://api.scarf.sh/v2/packages/Sergio-sastre/87e0cced-b5ee-4c8a-806c-81bdc43f6ec6/downloads-badge';
    const DOWNLOAD_SOURCES = [
      'https://jitpack.io/v/sergio-sastre/ComposablePreviewScanner/month.svg',
      `https://img.shields.io/badge/dynamic/xml?url=${encodeURIComponent(scarfBadgeUrl)}&query=${encodeURIComponent("//*[local-name()='title']")}&label=scarf`,
      'https://jitpack.io/v/sergio-sastre/AndroidUiTestingUtils/month.svg'
    ];

    const parseMonthlyDownloads = (svgText) => {
      const match = /(\d[\d,]*(?:\.\d+)?)\s*([kKmM])?\s*\/\s*month/i.exec(svgText);
      if (!match) return null;
      const value = Number.parseFloat(match[1].replace(/,/g, ''));
      if (!Number.isFinite(value)) return null;
      const unit = (match[2] || '').toLowerCase();
      const multiplier = unit === 'm' ? 1000000 : unit === 'k' ? 1000 : 1;
      return Math.round(value * multiplier);
    };

    const applyDownloadTotal = (total) => {
      const formatted = total.toLocaleString('en-US');
      downloadNodes.forEach((el) => {
        el.textContent = formatted;
      });
    };

    let cachedTotal = null;
    try {
      const raw = window.sessionStorage.getItem(DL_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          typeof parsed.total === 'number' &&
          Date.now() - parsed.ts < DL_CACHE_TTL_MS
        ) {
          cachedTotal = parsed.total;
        }
      }
    } catch (_) {
      cachedTotal = null;
    }

    if (typeof cachedTotal === 'number') {
      applyDownloadTotal(cachedTotal);
    } else {
      Promise.all(
        DOWNLOAD_SOURCES.map(async (url) => {
          try {
            const res = await window.fetch(url);
            if (!res.ok) return null;
            const svgText = await res.text();
            return parseMonthlyDownloads(svgText);
          } catch (_) {
            return null;
          }
        })
      ).then((counts) => {
        if (counts.every((n) => typeof n === 'number' && n > 0)) {
          const total = counts.reduce((acc, n) => acc + n, 0);
          applyDownloadTotal(total);
          try {
            window.sessionStorage.setItem(
              DL_CACHE_KEY,
              JSON.stringify({ total, ts: Date.now() })
            );
          } catch (_) {
            // Ignore storage quota / private mode errors
          }
        }
      });
    }
  }

  // 9. Testimonials Carousel (Horizontal Scroll-Snap)
  const carousel = document.getElementById('testimonials-carousel');
  if (carousel) {
    const viewport = document.getElementById('testimonials-viewport');
    const slides = Array.from(carousel.querySelectorAll('.testimonial-slide'));
    const dots = Array.from(carousel.querySelectorAll('.carousel-dot'));
    const prevBtn = document.getElementById('testimonials-prev');
    const nextBtn = document.getElementById('testimonials-next');

    if (viewport && slides.length > 0) {
      let activeIndex = 0;
      let scrollRafId = null;

      function updateIndicators() {
        const maxScroll = Math.max(0, viewport.scrollWidth - viewport.clientWidth);
        const currentScroll = viewport.scrollLeft;

        if (currentScroll <= 4) {
          activeIndex = 0;
        } else if (currentScroll >= maxScroll - 4) {
          activeIndex = slides.length - 1;
        } else {
          let closestIndex = 0;
          let closestDist = Infinity;
          slides.forEach((slide, i) => {
            const dist = Math.abs(slide.offsetLeft - currentScroll);
            if (dist < closestDist) {
              closestDist = dist;
              closestIndex = i;
            }
          });
          activeIndex = closestIndex;
        }

        dots.forEach((dot, i) => {
          const isActive = i === activeIndex;
          dot.classList.toggle('is-active', isActive);
          dot.setAttribute('aria-selected', String(isActive));
        });

        if (prevBtn) prevBtn.disabled = currentScroll <= 4;
        if (nextBtn) nextBtn.disabled = currentScroll >= maxScroll - 4;
      }

      function scrollToSlide(index) {
        const clamped = Math.max(0, Math.min(slides.length - 1, index));
        const targetLeft = slides[clamped].offsetLeft;
        viewport.scrollTo({
          left: targetLeft,
          behavior: prefersReducedMotion ? 'auto' : 'smooth'
        });
      }

      if (prevBtn) {
        prevBtn.addEventListener('click', () => scrollToSlide(activeIndex - 1));
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', () => scrollToSlide(activeIndex + 1));
      }

      dots.forEach((dot) => {
        dot.addEventListener('click', () => {
          const target = Number(dot.getAttribute('data-slide-to'));
          if (!Number.isNaN(target)) {
            scrollToSlide(target);
          }
        });
      });

      viewport.addEventListener(
        'scroll',
        () => {
          if (scrollRafId === null) {
            scrollRafId = window.requestAnimationFrame(() => {
              updateIndicators();
              scrollRafId = null;
            });
          }
        },
        { passive: true }
      );

      carousel.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          scrollToSlide(activeIndex - 1);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          scrollToSlide(activeIndex + 1);
        }
      });

      window.addEventListener('resize', updateIndicators, { passive: true });
      updateIndicators();
    }
  }

  // 10. Cohort Waitlist Tracking & Placeholder Handler
  const waitlistForm = document.getElementById('cohort-waitlist-form');
  if (waitlistForm) {
    waitlistForm.addEventListener('submit', (event) => {
      trackEvent('waitlist-submit', { page: PAGE_NAME });
      if (waitlistForm.getAttribute('data-waitlist-placeholder') === 'true') {
        event.preventDefault();
        const statusEl = document.getElementById('cohort-waitlist-status');
        const emailInput = document.getElementById('waitlist-email');
        if (statusEl) {
          const emailVal = emailInput ? emailInput.value.trim() : '';
          statusEl.textContent =
            `Preview mode: "${emailVal || 'your email'}" was not submitted yet. Connect a free waitlist provider (Buttondown, Kit, or MailerLite) in cohort.html to start collecting signups.`;
          statusEl.hidden = false;
        }
      }
    });
  }

  // 11. Copyright Year
  const yearEl = document.getElementById('current-year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // 12. Umami Outbound Link Click Tracking & Section Scroll Tracking
  document.addEventListener('click', (event) => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || link.hasAttribute('data-umami-event')) return;

    const rawHref = (link.getAttribute('href') || '').trim();
    if (!rawHref || rawHref.startsWith('#')) return;

    const label = (
      link.getAttribute('aria-label') ||
      link.getAttribute('title') ||
      link.textContent ||
      rawHref
    )
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);

    if (rawHref.startsWith('mailto:')) {
      trackEvent('outbound-click', { host: 'mailto', label, page: PAGE_NAME });
      return;
    }

    let parsedUrl = null;
    try {
      parsedUrl = new URL(link.href, window.location.href);
    } catch (_) {
      return;
    }

    if (
      (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') &&
      parsedUrl.host !== window.location.host
    ) {
      trackEvent('outbound-click', {
        host: parsedUrl.host.replace(/^www\./, ''),
        label,
        page: PAGE_NAME
      });
    }
  });

  if ('IntersectionObserver' in window) {
    const trackedSections = document.querySelectorAll('section[id], section[data-track-section]');
    if (trackedSections.length > 0) {
      const seenSections = new Set();
      const sectionObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            const sectionName = el.getAttribute('data-track-section') || el.id;
            if (!sectionName || seenSections.has(sectionName)) return;
            seenSections.add(sectionName);
            trackEvent('section-view', { section: sectionName, page: PAGE_NAME });
            obs.unobserve(el);
          });
        },
        { rootMargin: '0px 0px -20% 0px', threshold: 0.05 }
      );

      trackedSections.forEach((sec) => sectionObserver.observe(sec));
    }
  }
})();
