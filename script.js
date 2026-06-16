/* =============================================
   AUTOVERA – SKRYPT GŁÓWNY
   ============================================= */

document.addEventListener('DOMContentLoaded', () => {

  // ── Header scroll ─────────────────────────
  const header = document.getElementById('header');
  window.addEventListener('scroll', () => {
    header.classList.toggle('solid', window.scrollY > 80);
  }, { passive: true });

  // ── Hamburger ─────────────────────────────
  const hamburger = document.getElementById('hamburger');
  const mainNav   = document.getElementById('mainNav');

  hamburger.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    document.body.style.overflow = open ? 'hidden' : '';
  });
  mainNav.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      mainNav.classList.remove('open');
      document.body.style.overflow = '';
    });
  });

  // ── Accordion ─────────────────────────────
  document.querySelectorAll('.accordion__trigger').forEach(trigger => {
    trigger.addEventListener('click', () => {
      const item    = trigger.closest('.accordion__item');
      const isOpen  = item.classList.contains('open');
      // Close all
      document.querySelectorAll('.accordion__item').forEach(i => i.classList.remove('open'));
      // Open clicked if it was closed
      if (!isOpen) item.classList.add('open');
    });
  });

  // ── Reviews slider ────────────────────────
  const track    = document.getElementById('reviewsTrack');
  const dotsWrap = document.getElementById('reviewDots');
  const cards    = track ? track.querySelectorAll('.review-card') : [];
  let revIdx     = 0;

  function getVisible() {
    const w = window.innerWidth;
    if (w < 640)  return 1;
    if (w < 900)  return 1;
    if (w < 1100) return 2;
    return 3;
  }

  function buildDots() {
    dotsWrap.innerHTML = '';
    const total = Math.ceil(cards.length / getVisible());
    for (let i = 0; i < total; i++) {
      const d = document.createElement('button');
      d.className = 'dot' + (i === 0 ? ' active' : '');
      d.setAttribute('aria-label', `Strona ${i + 1}`);
      d.addEventListener('click', () => goToRev(i));
      dotsWrap.appendChild(d);
    }
  }

  function goToRev(idx) {
    const vis    = getVisible();
    const total  = Math.ceil(cards.length / vis);
    revIdx       = Math.max(0, Math.min(idx, total - 1));
    const cardW  = cards[0] ? cards[0].offsetWidth + 20 : 0;
    track.style.transform = `translateX(-${revIdx * vis * cardW}px)`;
    dotsWrap.querySelectorAll('.dot').forEach((d, i) => d.classList.toggle('active', i === revIdx));
  }

  if (track && cards.length) {
    buildDots();
    document.getElementById('prevReview')?.addEventListener('click', () => goToRev(revIdx - 1));
    document.getElementById('nextReview')?.addEventListener('click', () => goToRev(revIdx + 1));
    window.addEventListener('resize', () => { buildDots(); goToRev(0); });
  }

  // ── Scroll fade-in ────────────────────────
  const observer = new IntersectionObserver(entries => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) {
        e.target.style.transitionDelay = (e.target.dataset.delay || 0) + 's';
        e.target.classList.add('visible');
        observer.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.fade-up').forEach((el, i) => {
    el.dataset.delay = (i % 4) * 0.1;
    observer.observe(el);
  });

  // ── Hero indicator dots animation ─────────
  const heroDots = document.querySelectorAll('.hero__dot');
  let heroIdx = 0;
  setInterval(() => {
    heroDots[heroIdx].classList.remove('active');
    heroIdx = (heroIdx + 1) % heroDots.length;
    heroDots[heroIdx].classList.add('active');
  }, 3500);

  // ── Contact form submit: działa na Live Server i Vercel bez PHP ──────────────
  const FORM_EMAIL = 'zapytanie@pssyho.int.pl';
  const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${FORM_EMAIL}`;

  const form       = document.getElementById('contactForm');
  const successMsg = document.getElementById('formSuccess');
  const errorMsg   = document.getElementById('formError');

  if (form) {
    form.setAttribute('action', FORMSUBMIT_ENDPOINT);
  }

  function showFormMessage(type, text) {
    successMsg?.classList.remove('show');
    errorMsg?.classList.remove('show');

    const target = type === 'success' ? successMsg : errorMsg;
    if (!target) return;

    target.textContent = text;
    target.classList.add('show');
    target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function isFormSubmitActivatedMessage(message = '') {
    const normalized = String(message).toLowerCase();
    return normalized.includes('activation') || normalized.includes('confirm') || normalized.includes('email');
  }

  form?.addEventListener('submit', async e => {
    e.preventDefault();

    const name      = form.querySelector('#name')?.value.trim() || '';
    const phone     = form.querySelector('#phone')?.value.trim() || '';
    const service   = form.querySelector('#service')?.value || '';
    const honey     = form.querySelector('#website')?.value.trim() || form.querySelector('[name="_honey"]')?.value.trim() || '';
    const btn       = form.querySelector('[type="submit"]');
    const btnText   = btn?.textContent || 'Wyślij zgłoszenie';
    const endpoint  = FORMSUBMIT_ENDPOINT;

    if (honey) {
      form.reset();
      showFormMessage('success', 'Dziękujemy! Zgłoszenie zostało wysłane.');
      return;
    }

    if (!name || !phone || !service) {
      showFormMessage('error', 'Uzupełnij wymagane pola: imię, telefon i wybierz usługę.');
      return;
    }

    if (!FORM_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(FORM_EMAIL)) {
      showFormMessage('error', 'Adres e-mail odbiorcy w script.js jest niepoprawny. Ustaw FORM_EMAIL na prawdziwy e-mail.');
      return;
    }

    if (btn) {
      btn.textContent = 'Wysyłanie...';
      btn.disabled = true;
    }

    try {
      const formData = new FormData(form);
      formData.append('strona', window.location.href);
      formData.append('data_wysylki', new Date().toLocaleString('pl-PL'));

      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
        headers: { 'Accept': 'application/json' }
      });

      const data = await response.json().catch(() => ({}));
      const serviceMessage = data.message || data.error || '';
      const ok = response.ok && (
        data.success === true ||
        data.success === 'true' ||
        String(serviceMessage).toLowerCase().includes('success') ||
        String(serviceMessage).toLowerCase().includes('sent')
      );

      if (!ok) {
        if (response.ok && isFormSubmitActivatedMessage(serviceMessage)) {
          form.reset();
          showFormMessage('success', `Sprawdź skrzynkę ${FORM_EMAIL} i aktywuj FormSubmit. Po aktywacji wiadomości będą dochodzić normalnie.`);
          return;
        }
        throw new Error(serviceMessage || 'Nie udało się wysłać zgłoszenia. Spróbuj ponownie.');
      }

      form.reset();
      showFormMessage('success', 'Dziękujemy! Zgłoszenie zostało wysłane.');
    } catch (err) {
      showFormMessage('error', err.message || 'Nie udało się wysłać zgłoszenia. Sprawdź połączenie i spróbuj ponownie.');
    } finally {
      if (btn) {
        btn.textContent = btnText;
        btn.disabled = false;
      }
    }
  });

  // ── Partner tabs (visual only) ────────────
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

});