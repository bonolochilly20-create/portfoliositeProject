/* DOMContentLoaded. Each module is clearly labelled and can
 * be toggled independently.
 *
 * Modules:
 *  1. Custom Cursor
 *  2. Navigation (scroll shadow + active-link highlight)
 *  3. Smooth Scroll (nav offset compensation)
 *  4. Scroll-Reveal Animations (IntersectionObserver)
 *  5. Lazy Image Loading (IntersectionObserver)
 *  6. Hero Parallax
 *  7. Stat Counter Animation
 *  8. 3-D Card Tilt (project & education cards)
 *  9. Skill Tag Stagger on Reveal
 * 10. Typewriter Effect (hero role)
 * 11. Nav Active-Link Tracker
 * 12. Contact CTA Panel Magnetic Hover
 * ============================================================
 */

(function () {
  'use strict';

  /* ============================================================
     UTILITIES
     ============================================================ */

  /**
   * Debounce — limits how often a function fires on rapid events
   * (resize, scroll). Returns a version that waits `delay` ms
   * after the last call before executing.
   */
  function debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /**
   * Linear interpolation — used for smooth cursor lag.
   * @param {number} a  start value
   * @param {number} b  target value
   * @param {number} t  interpolation factor (0–1)
   */
  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  /**
   * Clamp a value between min and max.
   */
  function clamp(val, min, max) {
    return Math.min(Math.max(val, min), max);
  }

  /* ============================================================
     1. CUSTOM CURSOR
     A small solid dot that follows the pointer exactly, paired
     with a larger ring that lags behind using lerp for a fluid
     feel. On hover over interactive elements the ring expands
     and blends to accent colour. Hides on touch devices.
     ============================================================ */
  function initCustomCursor() {
    // Skip on touch-only devices — they have no pointer
    if (!window.matchMedia('(pointer: fine)').matches) return;

    /* ── Build DOM ── */
    const dot  = document.createElement('div');
    const ring = document.createElement('div');

    dot.className  = 'c-cursor-dot';
    ring.className = 'c-cursor-ring';

    Object.assign(dot.style, {
      position:      'fixed',
      top:           '0',
      left:          '0',
      width:         '8px',
      height:        '8px',
      borderRadius:  '50%',
      background:    'var(--color-accent)',
      pointerEvents: 'none',
      zIndex:        '99999',
      transform:     'translate(-50%, -50%)',
      transition:    'width 0.2s, height 0.2s, background 0.2s, opacity 0.3s',
      willChange:    'transform',
    });

    Object.assign(ring.style, {
      position:      'fixed',
      top:           '0',
      left:          '0',
      width:         '36px',
      height:        '36px',
      borderRadius:  '50%',
      border:        '1.5px solid var(--color-accent)',
      pointerEvents: 'none',
      zIndex:        '99998',
      transform:     'translate(-50%, -50%)',
      transition:    'width 0.25s ease, height 0.25s ease, border-color 0.25s, opacity 0.3s',
      willChange:    'transform',
      opacity:       '0.6',
    });

    document.body.appendChild(ring);
    document.body.appendChild(dot);

    // Hide the native cursor globally
    document.body.style.cursor = 'none';

    /* ── Track raw mouse position ── */
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX  = mouseX;
    let ringY  = mouseY;
    let rafId;

    document.addEventListener('mousemove', (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      // Dot snaps instantly
      dot.style.transform = `translate(calc(-50% + ${mouseX}px), calc(-50% + ${mouseY}px))`;
    });

    /* ── Smooth ring via rAF lerp loop ── */
    function animateRing() {
      ringX = lerp(ringX, mouseX, 0.12);
      ringY = lerp(ringY, mouseY, 0.12);
      ring.style.transform = `translate(calc(-50% + ${ringX}px), calc(-50% + ${ringY}px))`;
      rafId = requestAnimationFrame(animateRing);
    }
    animateRing();

    /* ── Hover states for interactive elements ── */
    const interactiveSelectors = [
      'a', 'button', '.btn', '.skill-tag', '.project-card',
      '.edu-card', '.stat-box', '.nav-logo', '.social-link',
      '.contact-item', '.project-link', '.exp-item',
      '.btn-contact', '.btn-contact-secondary', '.btn-download-cv',
    ].join(', ');

    function onEnter() {
      dot.style.width   = '4px';
      dot.style.height  = '4px';
      dot.style.background = 'var(--color-accent)';
      ring.style.width  = '52px';
      ring.style.height = '52px';
      ring.style.opacity = '0.85';
      ring.style.borderColor = 'var(--color-accent)';
    }

    function onLeave() {
      dot.style.width   = '8px';
      dot.style.height  = '8px';
      ring.style.width  = '36px';
      ring.style.height = '36px';
      ring.style.opacity = '0.6';
      ring.style.borderColor = 'var(--color-accent)';
    }

    // Use event delegation on the body for performance
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(interactiveSelectors)) onEnter();
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(interactiveSelectors)) onLeave();
    });

    /* ── Click pulse ── */
    document.addEventListener('mousedown', () => {
      dot.style.transform  = dot.style.transform + ' scale(0.6)';
      ring.style.transform = ring.style.transform + ' scale(0.85)';
    });
    document.addEventListener('mouseup', () => {
      // transforms are overwritten by the next mousemove — no reset needed
    });

    /* ── Fade out when cursor leaves the window ── */
    document.addEventListener('mouseleave', () => {
      dot.style.opacity  = '0';
      ring.style.opacity = '0';
    });
    document.addEventListener('mouseenter', () => {
      dot.style.opacity  = '1';
      ring.style.opacity = '0.6';
    });
  }


  /* ============================================================
     2. NAVIGATION — SCROLL SHADOW & SCROLLED CLASS
     Adds a subtle shadow beneath the nav once the user has
     scrolled past 10 px, signalling elevation above the page.
     ============================================================ */
  function initNavShadow() {
    const nav = document.querySelector('nav');
    if (!nav) return;

    const THRESHOLD = 10;

    function update() {
      if (window.scrollY > THRESHOLD) {
        nav.style.boxShadow = '0 2px 24px rgba(28, 25, 22, 0.08)';
        nav.classList.add('nav--scrolled');
      } else {
        nav.style.boxShadow = 'none';
        nav.classList.remove('nav--scrolled');
      }
    }

    window.addEventListener('scroll', update, { passive: true });
    update(); // run once on init
  }


  /* ============================================================
     3. SMOOTH SCROLL — compensates for fixed nav height
     Intercepts in-page anchor clicks and scrolls to the target
     with a pixel offset equal to the nav's height so headings
     aren't hidden underneath the fixed bar.
     ============================================================ */
  function initSmoothScroll() {
    const NAV_HEIGHT = parseInt(
      getComputedStyle(document.documentElement)
        .getPropertyValue('--nav-height') || '64',
      10
    );
    const EXTRA_PADDING = 16; // a little breathing room above the section

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const targetId = anchor.getAttribute('href');
        if (!targetId || targetId === '#') return;

        const target = document.querySelector(targetId);
        if (!target) return;

        e.preventDefault();

        const top =
          target.getBoundingClientRect().top +
          window.scrollY -
          NAV_HEIGHT -
          EXTRA_PADDING;

        window.scrollTo({ top, behavior: 'smooth' });

        // Update URL hash without jumping
        history.pushState(null, '', targetId);
      });
    });
  }


  /* ============================================================
     4. SCROLL-REVEAL ANIMATIONS
     Sections and key content blocks fade + rise into view as
     the user scrolls down. Classes added:

       .js-reveal        — applied to all target elements by JS
       .js-reveal--visible — triggers the CSS animation

     CSS required (injected below via initRevealStyles):
       .js-reveal {
         opacity: 0;
         transform: translateY(32px);
         transition: opacity 0.65s cubic-bezier(0.4,0,0.2,1),
                     transform 0.65s cubic-bezier(0.4,0,0.2,1);
       }
       .js-reveal--visible {
         opacity: 1;
         transform: translateY(0);
       }
     ============================================================ */
  function initRevealStyles() {
    const style = document.createElement('style');
    style.textContent = `
      /* Scroll-reveal base state — hidden until IntersectionObserver fires */
      .js-reveal {
        opacity: 0;
        transform: translateY(32px);
        transition:
          opacity   0.65s cubic-bezier(0.4, 0, 0.2, 1),
          transform 0.65s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .js-reveal--visible {
        opacity: 1;
        transform: translateY(0);
      }

      /* Stagger utility: children get incrementally longer delays */
      .js-reveal--delay-1 { transition-delay: 0.08s; }
      .js-reveal--delay-2 { transition-delay: 0.16s; }
      .js-reveal--delay-3 { transition-delay: 0.24s; }
      .js-reveal--delay-4 { transition-delay: 0.32s; }
      .js-reveal--delay-5 { transition-delay: 0.40s; }
      .js-reveal--delay-6 { transition-delay: 0.48s; }

      /* 3-D tilt card — preserves perspective for child transforms */
      .project-card,
      .edu-card {
        transform-style: preserve-3d;
        will-change: transform;
      }

      /* Skill-tag entrance animation (triggered by JS class) */
      @keyframes skillTagPop {
        0%   { opacity: 0; transform: scale(0.82) translateY(6px); }
        70%  { transform: scale(1.04) translateY(-1px); }
        100% { opacity: 1; transform: scale(1) translateY(0); }
      }
      .skill-tag.tag-animate {
        animation: skillTagPop 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
      }
    `;
    document.head.appendChild(style);
  }

  function initScrollReveal() {
    // Elements to watch — each group can have stagger applied
    const REVEAL_SELECTORS = [
      '.section-label',
      '.section-title',
      '.section-intro',
      '.about-text p',
      '.about-values',
      '.stat-box',
      '.skill-category',
      '.skills-learning',
      '.project-card',
      '.exp-item',
      '.edu-card',
      '.contact-availability',
      '.contact-intro',
      '.contact-detail',
      '.contact-social',
      '.contact-cta-panel',
      '.footer-bar',
    ];

    const elements = document.querySelectorAll(REVEAL_SELECTORS.join(', '));

    // Mark each element; apply stagger delay to sibling groups
    elements.forEach((el) => {
      el.classList.add('js-reveal');

      // Stagger siblings within the same parent container
      const parent = el.parentElement;
      if (!parent) return;
      const siblings = Array.from(
        parent.querySelectorAll(':scope > .js-reveal')
      );
      const idx = siblings.indexOf(el);
      if (idx > 0 && idx <= 5) {
        el.classList.add(`js-reveal--delay-${idx}`);
      }
    });

    // Trigger elements already in view on page load (e.g. hero area)
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('js-reveal--visible');
            // Once revealed, no need to keep observing
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,        // fire when 12 % of the element is visible
        rootMargin: '0px 0px -40px 0px', // start slightly before fully in view
      }
    );

    elements.forEach((el) => observer.observe(el));
  }


  /* ============================================================
     5. LAZY IMAGE LOADING
     Images with a `data-src` attribute are swapped in as they
     approach the viewport. Existing `src`-bearing images are
     treated normally (the browser handles them). Adds a smooth
     fade-in once the image loads.
     ============================================================ */
  function initLazyImages() {
    const lazyImages = document.querySelectorAll('img[data-src]');
    if (!lazyImages.length) return;

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const img = entry.target;
          img.style.opacity = '0';
          img.style.transition = 'opacity 0.5s ease';

          img.src = img.dataset.src;
          img.removeAttribute('data-src');

          img.addEventListener(
            'load',
            () => {
              img.style.opacity = '1';
            },
            { once: true }
          );

          obs.unobserve(img);
        });
      },
      { rootMargin: '200px 0px' } // start loading 200 px before entering viewport
    );

    lazyImages.forEach((img) => observer.observe(img));
  }


  /* ============================================================
     6. HERO PARALLAX
     The hero banner image translates upward at half the scroll
     speed, creating a depth illusion. Pauses when hero is off-
     screen to save CPU.
     ============================================================ */
  function initHeroParallax() {
    const heroSection = document.querySelector('#hero');
    const bannerImg   = document.querySelector('.hero-banner-img');
    if (!heroSection || !bannerImg) return;

    // Respect reduced-motion preference
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let ticking = false;

    function applyParallax() {
      const heroBottom = heroSection.getBoundingClientRect().bottom;
      if (heroBottom < 0) {
        ticking = false;
        return; // hero is above viewport — skip
      }

      const scrollY = window.scrollY;
      const offset  = scrollY * 0.35; // 35 % of scroll speed = moderate depth

      // Use 3-D translate for GPU acceleration
      bannerImg.style.transform = `scale(1.04) translate3d(0, ${offset}px, 0)`;
      ticking = false;
    }

    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          requestAnimationFrame(applyParallax);
          ticking = true;
        }
      },
      { passive: true }
    );
  }


  /* ============================================================
     7. STAT COUNTER ANIMATION
     When the about-section statistics come into view, the
     numbers count up from 0 to their target value with an
     easing curve, giving recruiters a dynamic first impression.
     ============================================================ */
  function initStatCounters() {
    const statNumbers = document.querySelectorAll('.stat-number');
    if (!statNumbers.length) return;

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function animateCounter(el) {
      const rawText = el.textContent.trim();

      // Extract numeric part and any suffix (e.g. "3+" → 3 and "+")
      const match = rawText.match(/^(\d+)(.*)$/);
      if (!match) return;

      const target = parseInt(match[1], 10);
      const suffix = match[2] || '';
      const DURATION = 1400; // ms
      let start = null;

      function step(timestamp) {
        if (!start) start = timestamp;
        const elapsed  = timestamp - start;
        const progress = Math.min(elapsed / DURATION, 1);
        const eased    = easeOutCubic(progress);
        const current  = Math.round(eased * target);

        el.textContent = current + suffix;

        if (progress < 1) requestAnimationFrame(step);
      }

      requestAnimationFrame(step);
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.5 }
    );

    statNumbers.forEach((el) => observer.observe(el));
  }


  /* ============================================================
     8. 3-D CARD TILT
     Project and education cards subtly tilt toward the cursor
     on hover, adding tactile depth. Shadow intensifies with
     tilt angle, reinforcing the lifting effect.
     ============================================================ */
  function initCardTilt() {
    // Respect reduced-motion preference
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const cards = document.querySelectorAll('.project-card, .edu-card');
    if (!cards.length) return;

    const MAX_TILT   = 8;   // degrees
    const MAX_LIFT   = -8;  // px (negative = up)
    const PERSPECTIVE = 900; // px

    cards.forEach((card) => {
      // Wrap card in perspective container without altering layout
      card.style.transition =
        'transform 0.08s linear, box-shadow 0.08s linear';

      card.addEventListener('mousemove', (e) => {
        const rect    = card.getBoundingClientRect();
        const centerX = rect.left + rect.width  / 2;
        const centerY = rect.top  + rect.height / 2;

        // Normalise pointer position to –1 → +1
        const normX = (e.clientX - centerX) / (rect.width  / 2);
        const normY = (e.clientY - centerY) / (rect.height / 2);

        const tiltY =  normX * MAX_TILT;  // rotate around Y-axis (left/right)
        const tiltX = -normY * MAX_TILT;  // rotate around X-axis (up/down)

        // Dynamic shadow follows the tilt direction
        const shadowX = normX * 12;
        const shadowY = normY * 12 + 12;
        const shadowBlur = 28 + Math.abs(normX + normY) * 10;

        card.style.transform =
          `perspective(${PERSPECTIVE}px) ` +
          `rotateX(${tiltX}deg) rotateY(${tiltY}deg) ` +
          `translateY(${MAX_LIFT}px) scale(1.01)`;

        card.style.boxShadow =
          `${shadowX}px ${shadowY}px ${shadowBlur}px rgba(28, 25, 22, 0.13)`;
      });

      card.addEventListener('mouseleave', () => {
        card.style.transition =
          'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1), ' +
          'box-shadow 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
        card.style.transform  = '';
        card.style.boxShadow  = '';
      });

      // Snap back on mouse-enter after a transition reset
      card.addEventListener('mouseenter', () => {
        card.style.transition = 'transform 0.08s linear, box-shadow 0.08s linear';
      });
    });
  }


  /* ============================================================
     9. SKILL TAG STAGGER ON REVEAL
     When the skills section enters the viewport, skill tags pop
     in one-by-one with a slight stagger, drawing attention to
     the breadth of Bonolo's tech stack.
     ============================================================ */
  function initSkillTagStagger() {
    const skillSections = document.querySelectorAll('.skill-tags');
    if (!skillSections.length) return;

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const tags = entry.target.querySelectorAll('.skill-tag');
          tags.forEach((tag, i) => {
            tag.style.opacity = '0';
            setTimeout(() => {
              tag.classList.add('tag-animate');
            }, i * 55); // 55 ms gap between each tag
          });

          obs.unobserve(entry.target);
        });
      },
      { threshold: 0.2 }
    );

    skillSections.forEach((section) => observer.observe(section));
  }


  /* ============================================================
     10. TYPEWRITER EFFECT — hero role text
     The `.hero-role` text is re-typed character-by-character
     after the hero's initial load animation completes, adding
     a polished "typing" feel. Falls back gracefully if the
     element doesn't exist.
     ============================================================ */
  function initTypewriter() {
    const roleEl = document.querySelector('.hero-role');
    if (!roleEl) return;

    // Respect reduced-motion preference
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const originalText = roleEl.textContent.trim();
    if (!originalText) return;

    // Clear the text visually; keep height stable with a zero-width space
    roleEl.textContent = '\u200B';

    // Start after the hero's staggered entrance animations finish (~1.1 s)
    const DELAY_BEFORE_START = 1100; // ms
    const CHAR_INTERVAL       =   55; // ms per character

    setTimeout(() => {
      let index = 0;
      roleEl.textContent = '';

      const interval = setInterval(() => {
        roleEl.textContent += originalText[index];
        index++;
        if (index >= originalText.length) clearInterval(interval);
      }, CHAR_INTERVAL);
    }, DELAY_BEFORE_START);
  }


  /* ============================================================
     11. NAV ACTIVE-LINK TRACKER
     As the user scrolls, nav links are highlighted to match the
     section currently occupying the majority of the viewport.
     The active class adds the existing underline animation.
     ============================================================ */
  function initNavActiveTracker() {
    const navLinks = document.querySelectorAll('.nav-links a[href^="#"]');
    if (!navLinks.length) return;

    const sections = Array.from(navLinks)
      .map((link) => {
        const id = link.getAttribute('href').slice(1);
        return document.getElementById(id);
      })
      .filter(Boolean);

    // Inject the active-link style
    const style = document.createElement('style');
    style.textContent = `
      .nav-links a.nav-active {
        color: var(--color-ink) !important;
      }
      .nav-links a.nav-active::after {
        transform: scaleX(1) !important;
      }
    `;
    document.head.appendChild(style);

    const NAV_HEIGHT = 80; // px offset to trigger slightly early

    function updateActiveLink() {
      const scrollY = window.scrollY + NAV_HEIGHT;
      let activeSectionId = null;

      // Walk backwards through sections — the last one whose top
      // is above the trigger line is the "current" section.
      for (let i = sections.length - 1; i >= 0; i--) {
        if (sections[i].offsetTop <= scrollY) {
          activeSectionId = sections[i].id;
          break;
        }
      }

      navLinks.forEach((link) => {
        const href = link.getAttribute('href').slice(1);
        link.classList.toggle('nav-active', href === activeSectionId);
      });
    }

    window.addEventListener('scroll', debounce(updateActiveLink, 30), {
      passive: true,
    });
    updateActiveLink();
  }


  /* ============================================================
     12. CONTACT CTA PANEL — MAGNETIC HOVER
     The CTA panel button subtly follows the cursor within its
     bounds, creating a magnetic pull effect that encourages
     clicks.
     ============================================================ */
  function initMagneticButtons() {
    // Respect reduced-motion preference
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const magnets = document.querySelectorAll(
      '.btn-contact, .btn-primary, .btn-ghost'
    );
    if (!magnets.length) return;

    const STRENGTH = 0.28; // how strongly the button follows the cursor (0–1)

    magnets.forEach((btn) => {
      btn.style.transition =
        'transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1), ' +
        'box-shadow 0.3s ease';

      btn.addEventListener('mousemove', (e) => {
        const rect    = btn.getBoundingClientRect();
        const centerX = rect.left + rect.width  / 2;
        const centerY = rect.top  + rect.height / 2;

        const moveX = (e.clientX - centerX) * STRENGTH;
        const moveY = (e.clientY - centerY) * STRENGTH;

        btn.style.transform = `translate(${moveX}px, ${moveY}px)`;
      });

      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }


  /* ============================================================
     13. EXPERIENCE ITEM — HOVER REVEAL BAR
     A terracotta accent bar slides in from the left when an
     experience row is hovered, reinforcing the timeline feel.
     ============================================================ */
  function initExpHoverBars() {
    const style = document.createElement('style');
    style.textContent = `
      .exp-item {
        position: relative;
        padding-left: 0;
        transition: padding-left 0.25s ease, background var(--transition-fast);
      }
      .exp-item::before {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 3px;
        background: var(--color-accent);
        border-radius: 2px;
        transform: scaleY(0);
        transform-origin: top;
        transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      }
      .exp-item:hover {
        padding-left: 18px !important;
        background: rgba(201, 95, 42, 0.03) !important;
      }
      .exp-item:hover::before {
        transform: scaleY(1);
      }
    `;
    document.head.appendChild(style);
  }


  /* ============================================================
     14. HERO SCROLL INDICATOR — BOUNCING ARROW
     Injects a gentle bounce animation on the scroll line so
     visitors notice it. Hides once the user scrolls past 120 px.
     ============================================================ */
  function initScrollIndicator() {
    const scrollEl = document.querySelector('.hero-scroll');
    if (!scrollEl) return;

    window.addEventListener(
      'scroll',
      () => {
        scrollEl.style.opacity = window.scrollY > 120 ? '0' : '';
      },
      { passive: true }
    );
  }


  /* ============================================================
     15. STAT BOX — SHADOW DEPTH ON HOVER
     Intensifies the box-shadow beyond the CSS default when the
     cursor is over an `.about-stats` card, creating a lifting
     "press to interact" affordance.
     ============================================================ */
  function initStatBoxShadow() {
    const statBoxes = document.querySelectorAll('.stat-box');
    statBoxes.forEach((box) => {
      box.addEventListener('mouseenter', () => {
        box.style.boxShadow = '0 16px 40px rgba(201, 95, 42, 0.14)';
        box.style.transition = 'transform 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease';
      });
      box.addEventListener('mouseleave', () => {
        box.style.boxShadow = '';
      });
    });
  }


  /* ============================================================
     INITIALISE ALL MODULES
     Run everything once the DOM is fully parsed.
     ============================================================ */
  function init() {
    initRevealStyles();       // must run before initScrollReveal
    initCustomCursor();
    initNavShadow();
    initSmoothScroll();
    initScrollReveal();
    initLazyImages();
    initHeroParallax();
    initStatCounters();
    initCardTilt();
    initSkillTagStagger();
    initTypewriter();
    initNavActiveTracker();
    initMagneticButtons();
    initExpHoverBars();
    initScrollIndicator();
    initStatBoxShadow();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    // DOM already parsed (e.g. script loaded with `defer`)
    init();
  }

})();