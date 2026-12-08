const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

const signToken = (u) =>
  jwt.sign(
    { sub: u.id, tenantId: u.tenant_id, role: u.role, email: u.email },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

const publicUser = (u) => ({
  id: u.id, email: u.email, name: u.name, role: u.role, tenantId: u.tenant_id,
});

// Creates a tenant and its first admin in one transaction
router.post('/register-tenant', async (req, res) => {
  const { tenantName, slug, email, password, name } = req.body;
  if (!tenantName || !slug || !email || !password || password.length < 8) {
    return res.status(400).json({ error: 'tenantName, slug, email and password (8+ chars) are required' });
  }
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [t] = await conn.execute('INSERT INTO tenants (name, slug) VALUES (?, ?)', [tenantName, slug]);
    const hash = await bcrypt.hash(password, 12);
    const [u] = await conn.execute(
      'INSERT INTO users (tenant_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?)',
      [t.insertId, email, hash, name ?? email, 'admin']
    );
    await conn.commit();
    const user = { id: u.insertId, tenant_id: t.insertId, email, name: name ?? email, role: 'admin' };
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

router.post('/login', async (req, res) => {
  const { tenantSlug, email, password } = req.body;
  const [rows] = await db.execute(
    `SELECT u.* FROM users u
       JOIN tenants t ON t.id = u.tenant_id
      WHERE t.slug = ? AND u.email = ?`,
    [tenantSlug ?? '', email ?? '']
  );
  const u = rows[0];
  if (!u || !(await bcrypt.compare(password ?? '', u.password_hash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  res.json({ token: signToken(u), user: publicUser(u) });
});

// Admin creates a client user inside their own tenant
router.post('/users', authenticate, authorize('admin'), async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || password.length < 8) {
    return res.status(400).json({ error: 'email and password (8+ chars) are required' });
  }
  const hash = await bcrypt.hash(password, 12);
  const [r] = await db.execute(
    'INSERT INTO users (tenant_id, email, password_hash, name, role) VALUES (?, ?, ?, ?, ?)',
    [req.user.tenantId, email, hash, name ?? email, 'client']
  );
  res.status(201).json({ id: r.insertId, email, role: 'client' });
});

module.exports = router;
