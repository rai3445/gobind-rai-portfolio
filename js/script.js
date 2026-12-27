document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- Nav scroll state + mobile menu ---------- */
const nav = document.getElementById('nav');
const navToggle = document.getElementById('navToggle');
const mobileMenu = document.getElementById('mobileMenu');

window.addEventListener('scroll', () => {
  nav.classList.toggle('is-scrolled', window.scrollY > 12);
}, { passive: true });

navToggle.addEventListener('click', () => {
  const expanded = navToggle.getAttribute('aria-expanded') === 'true';
  navToggle.setAttribute('aria-expanded', String(!expanded));
  mobileMenu.classList.toggle('is-open', !expanded);
});

document.querySelectorAll('[data-nav]').forEach(link => {
  link.addEventListener('click', () => {
    mobileMenu.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  });
});

/* ---------- Scroll-spy active link ---------- */
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('[data-nav]');

const spyObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const id = entry.target.getAttribute('id');
      navLinks.forEach(link => {
        link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
      });
    }
  });
}, { rootMargin: '-45% 0px -50% 0px' });

sections.forEach(s => spyObserver.observe(s));

/* ---------- Copy to clipboard (email / phone) ---------- */
const toast = document.getElementById('toast');
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 1800);
}

document.querySelectorAll('.copy-target').forEach(btn => {
  btn.addEventListener('click', async () => {
    const value = btn.getAttribute('data-copy');
    try {
      await navigator.clipboard.writeText(value);
      showToast(`Copied ${value}`);
    } catch (err) {
      showToast('Could not copy — please copy manually');
    }
  });
});

/* ---------- Contact form -> backend API ---------- */
// Replace with your Render URL after deploying.
const API_URL = ['localhost', '127.0.0.1'].includes(location.hostname)
  ? 'http://localhost:3000'
  : 'https://gobind-rai-portfolio.onrender.com';

const contactForm = document.getElementById('contactForm');
const formStatus = document.getElementById('formStatus');
const sendBtn = contactForm.querySelector('button[type="submit"]');
let sending = false;

// Wake a sleeping free-tier server as soon as the visitor starts typing
contactForm.addEventListener('focusin', () => fetch(`${API_URL}/api/health`).catch(() => {}), { once: true });

function setStatus(text, type = '') {
  formStatus.textContent = text;
  formStatus.className = `form-status ${type}`;
}

contactForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (sending) return;
  sending = true;
  sendBtn.disabled = true;
  sendBtn.textContent = 'Sending...';
  setStatus('This can take up to a minute if the server is waking up.');

  try {
    const res = await fetch(`${API_URL}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(contactForm))),
      signal: AbortSignal.timeout(90000)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error || 'Could not send your message.');
    contactForm.reset();
    setStatus('Message sent. Thank you!', 'is-success');
  } catch (err) {
    const network = err.name === 'TypeError' || err.name === 'TimeoutError';
    setStatus(network ? 'Could not reach the server. Please email gr4153632@gmail.com.' : err.message, 'is-error');
  } finally {
    sending = false;
    sendBtn.disabled = false;
    sendBtn.textContent = 'Send message';
  }
});

/* ---------- Hero network canvas ---------- */
(function networkCanvas() {
  const canvas = document.getElementById('netCanvas');
  const ctx = canvas.getContext('2d');
  let w, h, nodes, animationId;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize() {
    const hero = canvas.parentElement;
    w = canvas.width = hero.offsetWidth;
    h = canvas.height = hero.offsetHeight;
  }

  function makeNodes() {
    const count = w < 700 ? 24 : 46;
    nodes = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
      r: Math.random() * 1.6 + 1
    }));
  }

  function step() {
    ctx.clearRect(0, 0, w, h);
    const maxDist = w < 700 ? 110 : 150;

    nodes.forEach(n => {
      n.x += n.vx;
      n.y += n.vy;
      if (n.x < 0 || n.x > w) n.vx *= -1;
      if (n.y < 0 || n.y > h) n.vy *= -1;
    });

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < maxDist) {
          ctx.strokeStyle = `rgba(79, 224, 200, ${0.16 * (1 - dist / maxDist)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    nodes.forEach(n => {
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(110, 140, 255, 0.55)';
      ctx.fill();
    });

    animationId = requestAnimationFrame(step);
  }

  function init() {
    resize();
    makeNodes();
    if (!prefersReduced) {
      cancelAnimationFrame(animationId);
      step();
    } else {
      // draw a single static frame
      step();
      cancelAnimationFrame(animationId);
    }
  }

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(init, 200);
  });

  init();
})();
