// Okaziyo — marketplace for used products
// Run: npm start  (then open http://localhost:3000)

const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const cookieParser = require('cookie-parser');
const { DatabaseSync } = require('node:sqlite');

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ---------- Database ----------
const db = new DatabaseSync(path.join(DATA_DIR, 'okaziyo.db'));
db.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    location TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Other',
    condition TEXT NOT NULL DEFAULT 'Used - Good',
    location TEXT NOT NULL,
    images TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

const CATEGORIES = ['Phones', 'Electronics', 'Computers', 'Fashion', 'Home & Furniture', 'Vehicles', 'Books', 'Sports', 'Other'];
const CONDITIONS = ['Like new', 'Used - Good', 'Used - Fair', 'For parts'];

// ---------- Helpers ----------
// Store phone numbers as digits in international format (what wa.me needs).
function normalizePhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('0') && digits.length === 10) digits = '250' + digits.slice(1); // local Rwanda format
  return digits;
}

function publicUser(u) {
  return u && { id: u.id, name: u.name, phone: u.phone, location: u.location, created_at: u.created_at };
}

function rowToProduct(r) {
  return {
    id: r.id,
    name: r.name,
    price: r.price,
    description: r.description,
    category: r.category,
    condition: r.condition,
    location: r.location,
    images: JSON.parse(r.images || '[]'),
    created_at: r.created_at,
    user_id: r.user_id,
  };
}

function createSession(res, userId) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare('INSERT INTO sessions (token, user_id) VALUES (?, ?)').run(token, userId);
  res.cookie('sid', token, { httpOnly: true, sameSite: 'lax', maxAge: 30 * 24 * 3600 * 1000 });
}

// ---------- App ----------
const app = express();
app.use(express.json());
app.use(cookieParser());

app.use((req, _res, next) => {
  const token = req.cookies.sid;
  if (token) {
    req.user = db.prepare(
      'SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?'
    ).get(token);
  }
  next();
});

function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: 'Please log in first.' });
  next();
}

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }[file.mimetype] || '.img';
      cb(null, crypto.randomBytes(12).toString('hex') + ext);
    },
  }),
  limits: { fileSize: 6 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, cb) => {
    if (/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, WEBP or GIF images are allowed.'));
  },
});

// --- Auth ---
app.post('/api/register', (req, res) => {
  const name = String(req.body.name || '').trim();
  const location = String(req.body.location || '').trim();
  const password = String(req.body.password || '');
  const phone = normalizePhone(req.body.phone);

  if (name.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
  if (phone.length < 9 || phone.length > 15) return res.status(400).json({ error: 'Enter a valid WhatsApp number, e.g. +250 788 123 456.' });
  if (location.length < 2) return res.status(400).json({ error: 'Please enter your location.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (db.prepare('SELECT id FROM users WHERE phone = ?').get(phone)) {
    return res.status(409).json({ error: 'An account with this number already exists. Log in instead.' });
  }

  const hash = bcrypt.hashSync(password, 10);
  const info = db.prepare('INSERT INTO users (name, phone, location, password_hash) VALUES (?, ?, ?, ?)')
    .run(name, phone, location, hash);
  createSession(res, Number(info.lastInsertRowid));
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  res.json({ user: publicUser(user) });
});

app.post('/api/login', (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
  if (!user || !bcrypt.compareSync(String(req.body.password || ''), user.password_hash)) {
    return res.status(401).json({ error: 'Wrong phone number or password.' });
  }
  createSession(res, user.id);
  res.json({ user: publicUser(user) });
});

app.post('/api/logout', (req, res) => {
  if (req.cookies.sid) db.prepare('DELETE FROM sessions WHERE token = ?').run(req.cookies.sid);
  res.clearCookie('sid');
  res.json({ ok: true });
});

app.get('/api/me', (req, res) => res.json({ user: publicUser(req.user) || null }));

app.get('/api/meta', (_req, res) => res.json({ categories: CATEGORIES, conditions: CONDITIONS }));

// --- Products ---
app.get('/api/products', (req, res) => {
  const q = String(req.query.q || '').trim();
  const category = String(req.query.category || '').trim();
  const where = [];
  const params = [];
  if (q) {
    where.push('(name LIKE ? OR description LIKE ? OR location LIKE ?)');
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (category && CATEGORIES.includes(category)) {
    where.push('category = ?');
    params.push(category);
  }
  const sql = `SELECT * FROM products ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC, id DESC LIMIT 200`;
  res.json({ products: db.prepare(sql).all(...params).map(rowToProduct) });
});

app.get('/api/my-products', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM products WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
  res.json({ products: rows.map(rowToProduct) });
});

app.get('/api/products/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: 'Product not found.' });
  const seller = db.prepare('SELECT * FROM users WHERE id = ?').get(row.user_id);
  res.json({ product: rowToProduct(row), seller: publicUser(seller), isOwner: !!req.user && req.user.id === row.user_id });
});

app.post('/api/products', requireAuth, (req, res) => {
  upload.array('images', 5)(req, res, (err) => {
    const cleanup = () => (req.files || []).forEach((f) => fs.unlink(f.path, () => {}));
    if (err) {
      cleanup();
      const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Each image must be under 6 MB.'
        : err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE' ? 'You can upload up to 5 images.'
        : err.message;
      return res.status(400).json({ error: msg });
    }

    const name = String(req.body.name || '').trim();
    const price = Math.round(Number(String(req.body.price || '').replace(/[^\d.]/g, '')));
    const description = String(req.body.description || '').trim().slice(0, 3000);
    const category = CATEGORIES.includes(req.body.category) ? req.body.category : 'Other';
    const condition = CONDITIONS.includes(req.body.condition) ? req.body.condition : 'Used - Good';
    const location = String(req.body.location || '').trim() || req.user.location;

    let error = null;
    if (!req.files || req.files.length === 0) error = 'Add at least one photo of your product.';
    else if (name.length < 2) error = 'Please enter the product name.';
    else if (!Number.isFinite(price) || price <= 0) error = 'Please enter a valid price.';
    if (error) { cleanup(); return res.status(400).json({ error }); }

    const images = req.files.map((f) => '/uploads/' + f.filename);
    const info = db.prepare(
      'INSERT INTO products (user_id, name, price, description, category, condition, location, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).run(req.user.id, name.slice(0, 120), price, description, category, condition, location.slice(0, 120), JSON.stringify(images));
    res.json({ id: Number(info.lastInsertRowid) });
  });
});

app.delete('/api/products/:id', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(req.params.id));
  if (!row) return res.status(404).json({ error: 'Product not found.' });
  if (row.user_id !== req.user.id) return res.status(403).json({ error: 'You can only delete your own products.' });
  db.prepare('DELETE FROM products WHERE id = ?').run(row.id);
  JSON.parse(row.images || '[]').forEach((img) => fs.unlink(path.join(UPLOAD_DIR, path.basename(img)), () => {}));
  res.json({ ok: true });
});

// --- Static files ---
app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));

app.listen(PORT, () => console.log(`Okaziyo running at http://localhost:${PORT}`));
