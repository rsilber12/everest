(() => {
  const root = document.documentElement;
  root.classList.add('js');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  /* ---------- Start the opening animations once the fonts are in ---------- */
  const ready = () => root.classList.add('is-ready');
  if (document.fonts && document.fonts.load) {
    const fonts = ['600 1em EverestBrand', '300 1em EverestBrand', '1em EverestDisplay'].map((f) => document.fonts.load(f));
    // Never wait more than 2.5s, even on a very slow connection
    Promise.race([Promise.all(fonts), new Promise((r) => setTimeout(r, 2500))]).then(ready, ready);
  } else {
    ready();
  }

  /* ---------- Hero video: show it once it is playing ---------- */
  $$('.hero__video').forEach((v) => {
    if (reduce) { v.pause(); return; }
    const on = () => v.classList.add('is-playing');
    if (!v.paused && v.readyState > 2) on(); else v.addEventListener('playing', on, { once: true });
    const p = v.play(); if (p && p.catch) p.catch(() => {});
  });

  /* ---------- Split the hero wordmark into letters ---------- */
  $$('[data-split]').forEach((el) => {
    let i = 0;
    const wrap = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...child.textContent].forEach((c) => {
            const s = document.createElement('span');
            s.className = 'ch';
            s.textContent = c;
            s.style.setProperty('--ci', i++);
            frag.appendChild(s);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          wrap(child);
        }
      });
    };
    wrap(el);
  });

  /* ---------- Stagger indexes ---------- */
  $$('.hero__nav a').forEach((a, i) => a.style.setProperty('--i', i));
  $$('.values .value').forEach((v, i) => {
    v.style.setProperty('--vi', i);
    v.style.setProperty('--r', `${(i - 2) * 2.5}deg`);
  });
  $$('.checklist').forEach((ul) => $$('li', ul).forEach((li, i) => li.style.setProperty('--li', i)));
  $$('.reveal-stagger').forEach((ul) => $$('li', ul).forEach((li, i) => li.style.setProperty('--si', i)));

  /* ---------- Scroll reveals ---------- */
  const targets = $$('.reveal, .reveal-up, .reveal-x, .reveal-lines, .reveal-stagger, .img-reveal, .draw, .values, .experience, .footer__brand, .svc, .slider');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
    targets.forEach((t) => io.observe(t));
  } else {
    targets.forEach((t) => t.classList.add('is-in'));
  }

  /* ---------- Parallax + header state ---------- */
  const parallax = $$('[data-parallax]');
  const floats = $$('[data-float]');
  const topbar = $('#topbar');
  const hero = $('.hero');
  let ticking = false;

  const onScroll = () => {
    const vh = window.innerHeight;
    if (!reduce) {
      parallax.forEach((el) => {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        el.style.transform = `translate3d(0, ${(-r.top) * parseFloat(el.dataset.parallax)}px, 0)`;
      });
      floats.forEach((el) => {
        const r = el.parentElement.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        const center = r.top + r.height / 2 - vh / 2;
        el.style.transform = `translate3d(0, ${center * parseFloat(el.dataset.float)}px, 0)`;
      });
    }
    ticking = false;
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- Mobile menu ---------- */
  const toggle = $('#menuToggle');
  const menu = $('#mobileMenu');
  if (toggle && menu) {
    const setMenu = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      if (open) { menu.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('is-open'))); }
      else { menu.classList.remove('is-open'); setTimeout(() => { if (toggle.getAttribute('aria-expanded') === 'false') menu.hidden = true; }, 700); }
      document.body.style.overflow = open ? 'hidden' : '';
    };
    toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });
    window.matchMedia('(min-width: 1001px)').addEventListener('change', (m) => { if (m.matches) setMenu(false); });
  }

  /* ---------- Highlight the menu item for the section on screen ---------- */
  const navLinks = $$('.topbar__nav a, .mobile-menu nav a');
  const sections = [...new Set(navLinks.map((a) => a.hash))].map((h) => h && $(h)).filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle('is-active', a.hash === `#${e.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- Communities slider ---------- */
  $$('[data-slider]').forEach((slider) => {
    const track = $('.slider__track', slider);
    const prev = $('.slider__btn--prev', slider);
    const next = $('.slider__btn--next', slider);
    if (!track || !prev || !next) return;
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 4;
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft >= max;
    };
    [prev, next].forEach((btn) => btn.addEventListener('click', () => {
      const card = $('.community', track);
      const step = card ? card.getBoundingClientRect().width + 48 : track.clientWidth * 0.8;
      track.scrollBy({ left: step * Number(btn.dataset.dir), behavior: reduce ? 'auto' : 'smooth' });
    }));
    track.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  });

  /* ---------- Touch carousels: depth, swipe hint, progress line ---------- */
  const touchSize = window.matchMedia('(max-width: 1000px)');
  $$('.slider__track, .values').forEach((track) => {
    const items = [...track.children];
    if (items.length < 2) return;
    const progress = document.createElement('div');
    progress.className = 'swipe-progress';
    progress.setAttribute('aria-hidden', 'true');
    progress.innerHTML = '<i></i>';
    track.after(progress);
    const thumb = progress.firstChild;
    const centred = getComputedStyle(items[0]).scrollSnapAlign.includes('center');
    let queued = false;

    const update = () => {
      queued = false;
      if (!touchSize.matches) { items.forEach((el) => el.style.removeProperty('--d')); return; }
      const tr = track.getBoundingClientRect();
      items.forEach((el) => {
        const r = el.getBoundingClientRect();
        const ref = centred ? tr.left + tr.width / 2 : tr.left + parseFloat(getComputedStyle(track).paddingLeft) + r.width / 2;
        const d = Math.min(1, Math.abs(r.left + r.width / 2 - ref) / r.width);
        if (!reduce) el.style.setProperty('--d', d.toFixed(3));
      });
      const max = track.scrollWidth - track.clientWidth;
      const w = Math.min(1, track.clientWidth / track.scrollWidth);
      const p = max > 0 ? track.scrollLeft / max : 0;
      thumb.style.width = `${w * 100}%`;
      thumb.style.transform = `translateX(${p * (1 / w - 1) * 100}%)`;
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    track.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    touchSize.addEventListener('change', queue);
    $$('img', track).forEach((img) => img.addEventListener('load', queue, { once: true }));
    update();

    // Once, when it first scrolls into view: a little nudge that says "swipe me"
    if (!reduce && 'IntersectionObserver' in window) {
      const hint = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        hint.disconnect();
        if (!touchSize.matches || track.scrollLeft > 4) return;
        setTimeout(() => {
          track.classList.add('is-hinting');
          track.addEventListener('animationend', () => track.classList.remove('is-hinting'), { once: true });
        }, 900);
      }, { threshold: 0.6 });
      hint.observe(track);
      track.addEventListener('touchstart', () => track.classList.remove('is-hinting'), { passive: true });
    }
  });

  /* ---------- Services carousel ---------- */
  $$('[data-carousel]').forEach((car) => {
    const slides = $$('.svc__slide', car);
    const dots = $$('.svc__dots button', car);
    const DURATION = 7000;
    car.style.setProperty('--svc-dur', `${DURATION}ms`);
    let index = 0;
    let timer = null;
    let started = 0;
    let remaining = DURATION;

    const go = (i) => {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => {
        const on = n === index;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', String(!on));
        $$('a, button', s).forEach((el) => { el.tabIndex = on ? 0 : -1; });
      });
      dots.forEach((d, n) => {
        d.setAttribute('aria-selected', String(n === index));
        // restart the progress bar animation
        const bar = $('i', d); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
      });
      schedule(DURATION);
    };
    const schedule = (ms) => {
      clearTimeout(timer);
      if (reduce || car.classList.contains('is-paused') || !car.classList.contains('is-in')) return;
      remaining = ms; started = Date.now();
      timer = setTimeout(() => go(index + 1), ms);
    };
    const pause = () => {
      if (car.classList.contains('is-paused')) return;
      car.classList.add('is-paused');
      clearTimeout(timer);
      remaining = Math.max(0, remaining - (Date.now() - started));
    };
    const resume = () => {
      if (!car.classList.contains('is-paused')) return;
      car.classList.remove('is-paused');
      schedule(remaining);
    };

    $$('.svc__btn', car).forEach((b) => b.addEventListener('click', () => go(index + Number(b.dataset.step))));
    dots.forEach((d, n) => d.addEventListener('click', () => go(n)));
    car.addEventListener('mouseenter', pause);
    car.addEventListener('mouseleave', resume);
    car.addEventListener('focusin', pause);
    car.addEventListener('focusout', (e) => { if (!car.contains(e.relatedTarget)) resume(); });
    car.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') go(index + 1);
      if (e.key === 'ArrowLeft') go(index - 1);
    });

    // Swipe on touch screens
    let x0 = null, y0 = null;
    car.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; pause(); }, { passive: true });
    car.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0;
      const dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(index + (dx < 0 ? 1 : -1));
      x0 = null;
      car.classList.remove('is-paused');
      schedule(DURATION);
    });

    // Only auto-advance while the carousel is on screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting) { car.classList.add('is-in'); schedule(remaining); }
        else clearTimeout(timer);
      }, { threshold: 0.3 }).observe(car);
    }
    go(0);
  });

  /* ---------- Contact form: each submission is emailed to info@everestcaregroup.com ----------
     Uses Web3Forms (free: 250 messages a month). WEB3FORMS_KEY is the access key that
     web3forms.com emails to the inbox; it is meant to be public. Messages go to the
     inbox the key was created for. Until a key is set, visitors are pointed to email. */
  const FORM_INBOX = 'info@everestcaregroup.com';
  const WEB3FORMS_KEY = 'a9087b66-38d0-4abc-8ddb-cef8446a4e5b';
  $$('[data-contact-form]').forEach((form) => {
    const status = $('.form__status', form);
    const button = $('button[type="submit"]', form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let ok = true;
      $$('[required]', form).forEach((input) => {
        const valid = input.checkValidity() && input.value.trim() !== '';
        input.closest('.field').classList.toggle('is-invalid', !valid);
        if (!valid) ok = false;
      });
      if (!ok) { status.textContent = 'Please add your name and a valid email.'; return; }

      const data = new FormData(form);
      if (data.get('botcheck')) return; // spam bots fill the hidden field
      button.disabled = true;
      status.textContent = 'Sending…';
      try {
        if (!WEB3FORMS_KEY) throw new Error('no key yet');
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            access_key: WEB3FORMS_KEY,
            subject: 'New message from the EverestCare website',
            from_name: 'EverestCare website',
            name: data.get('name'),
            email: data.get('email'),
            comments: data.get('comments') || '',
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || String(json.success) !== 'true') throw new Error(json.message || res.status);
        status.textContent = 'Thank you — we’ll be in touch shortly.';
        form.reset();
      } catch (err) {
        status.innerHTML = `Sorry, that didn’t send. Please email us at <a class="link-u" href="mailto:${FORM_INBOX}">${FORM_INBOX}</a>.`;
      } finally {
        button.disabled = false;
      }
    });
  });

  /* ---------- Soft fade between pages ---------- */
  if (!reduce) {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a');
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      if (a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
      if (url.pathname === location.pathname && url.hash) return; // same-page anchor
      e.preventDefault();
      document.body.classList.add('is-leaving');
      setTimeout(() => { location.href = url.href; }, 300);
    });
    // Coming back via the back button: make sure the page is visible
    window.addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));
  }

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
