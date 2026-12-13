const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const DIR = path.join(__dirname, 'data');
const FILE = path.join(DIR, 'submissions.json');
fs.mkdirSync(DIR, { recursive: true });

const load = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return []; } };
const save = (rows) => fs.writeFileSync(FILE, JSON.stringify(rows, null, 2));
const clean = (v, n) => String(v || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n);
const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

app.set('trust proxy', 1);
app.use((req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); next(); });
app.use(express.json({ limit: '10kb' }));

// Simple rate limit: 10 form posts per IP per 15 minutes
const hits = new Map();
function limit(req, res, next) {
  const now = Date.now();
  const recent = (hits.get(req.ip) || []).filter((t) => now - t < 15 * 60 * 1000);
  if (recent.length >= 10) return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  recent.push(now);
  hits.set(req.ip, recent);
  next();
}

function handler(kind) {
  return (req, res) => {
    const b = req.body || {};
    const name = clean(b['full name'] || b.name, 100);
    const email = clean(b.email, 150);
    const message = clean(b.message, 2000);
    if (!name) return res.status(400).json({ error: 'Please enter your name.' });
    if (!validEmail(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
    if (kind === 'contact' && message.length < 5) return res.status(400).json({ error: 'Please write a short message.' });
    const rows = load();
    rows.push({ id: crypto.randomUUID(), kind, name, email, message, at: new Date().toISOString() });
    save(rows);
    res.json({ message: kind === 'join' ? 'Thank you. Your interest has been registered.' : 'Message received. We will reply soon.' });
  };
}
app.post('/api/join', limit, handler('join'));
app.post('/api/contact', limit, handler('contact'));

// Admin area (HTTP Basic auth, any username, password from ADMIN_PASSWORD)
function auth(req, res, next) {
  if (!ADMIN_PASSWORD) return res.status(503).send('Set the ADMIN_PASSWORD environment variable to enable the admin area.');
  const given = Buffer.from((req.headers.authorization || '').split(' ')[1] || '', 'base64').toString().split(':').slice(1).join(':');
  const a = Buffer.from(given), b = Buffer.from(ADMIN_PASSWORD);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
  res.set('WWW-Authenticate', 'Basic realm="RG Admin"').status(401).send('Login required');
}
app.get('/api/admin/submissions', auth, (req, res) => res.json(load()));
app.get('/admin', auth, (req, res) => {
  const rows = load().reverse().map((r) =>
    `<tr><td>${esc(r.at.slice(0, 16).replace('T', ' '))}</td><td>${esc(r.kind)}</td><td>${esc(r.name)}</td><td>${esc(r.email)}</td><td>${esc(r.message)}</td></tr>`).join('');
  res.send(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>RG Admin</title>
<style>body{font:15px system-ui;margin:24px;background:#0a1020;color:#f3ecdc}table{border-collapse:collapse;width:100%}td,th{border:1px solid #2a3350;padding:8px;text-align:left;vertical-align:top}th{color:#c9a55a}</style>
<h1>Submissions (${rows ? load().length : 0})</h1><div style="overflow-x:auto"><table><tr><th>Time (UTC)</th><th>Type</th><th>Name</th><th>Email</th><th>Message</th></tr>${rows}</table></div>`);
});

app.use(express.static(path.join(__dirname, 'public')));
app.listen(PORT, () => console.log(`Routersdor Royal Guards running on http://localhost:${PORT}`));
