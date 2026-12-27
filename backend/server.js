require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const {
  PORT = 3000,
  RESEND_API_KEY,
  CONTACT_TO = 'gr4153632@gmail.com',
  CONTACT_FROM = 'Portfolio <onboarding@resend.dev>',
  ALLOWED_ORIGINS = 'https://gobindraiportfolio.me,https://www.gobindraiportfolio.me,https://rai3445.github.io,http://localhost:8000'
} = process.env;

const origins = ALLOWED_ORIGINS.split(',').map(o => o.trim());
const app = express();
app.set('trust proxy', 1); // Render runs behind a proxy
app.disable('x-powered-by');
app.use(cors({ origin: origins, methods: ['GET', 'POST'] }));

app.get('/api/health', (req, res) => res.json({ ok: true }));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many messages. Please try again in 15 minutes.' }
});

const clean = v => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '').trim() : '');
const recent = new Map(); // blocks identical resubmissions for 10 minutes

app.post('/api/contact', limiter, express.json({ limit: '20kb' }), async (req, res) => {
  if (!origins.includes(req.get('origin'))) return res.status(403).json({ error: 'Origin not allowed.' });

  const body = req.body || {};
  if (body.website) return res.json({ ok: true }); // honeypot: silently drop bots

  const name = clean(body.name).replace(/\s+/g, ' ');
  const email = clean(body.email);
  const message = clean(body.message);

  if (name.length < 2 || name.length > 80) return res.status(400).json({ error: 'Name must be 2-80 characters.' });
  if (email.length > 254 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (message.length < 10 || message.length > 3000) return res.status(400).json({ error: 'Message must be 10-3000 characters.' });

  const key = JSON.stringify([email, message]);
  if (recent.has(key)) return res.status(409).json({ error: 'This message was already submitted.' });
  recent.set(key, true);
  setTimeout(() => recent.delete(key), 10 * 60 * 1000).unref();

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: [CONTACT_TO],
        reply_to: email,
        subject: `Portfolio contact from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`
      }),
      signal: AbortSignal.timeout(15000)
    });
    if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
    res.json({ ok: true });
  } catch (err) {
    recent.delete(key);
    console.error(err.message);
    res.status(502).json({ error: 'Could not send your message. Please email me directly.' });
  }
});

app.use((err, req, res, next) => res.status(err.status || 500).json({ error: 'Invalid request.' }));

if (!RESEND_API_KEY) { console.error('Missing RESEND_API_KEY'); process.exit(1); }
app.listen(PORT, () => console.log(`API listening on ${PORT}`));
