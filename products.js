const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

function validate(body) {
  if (!body.name || !Number.isInteger(body.price_cents) || body.price_cents < 0) {
    return 'name and a non-negative integer price_cents are required';
  }
  return null;
}

router.get('/', async (req, res) => {
  const [rows] = await db.execute(
    'SELECT id, name, description, price_cents, image_url FROM products WHERE tenant_id = ? ORDER BY created_at DESC',
    [req.user.tenantId]
  );
  res.json(rows);
});

router.post('/', authorize('admin'), async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ error });
  const { name, description, price_cents, image_url } = req.body;
  const [r] = await db.execute(
    'INSERT INTO products (tenant_id, name, description, price_cents, image_url) VALUES (?, ?, ?, ?, ?)',
    [req.user.tenantId, name, description ?? null, price_cents, image_url ?? null]
  );
  res.status(201).json({ id: r.insertId });
});

router.put('/:id', authorize('admin'), async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ error });
  const { name, description, price_cents, image_url } = req.body;
  const [r] = await db.execute(
    'UPDATE products SET name = ?, description = ?, price_cents = ?, image_url = ? WHERE id = ? AND tenant_id = ?',
    [name, description ?? null, price_cents, image_url ?? null, req.params.id, req.user.tenantId]
  );
  if (!r.affectedRows) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

router.delete('/:id', authorize('admin'), async (req, res) => {
  const [r] = await db.execute(
    'DELETE FROM products WHERE id = ? AND tenant_id = ?',
    [req.params.id, req.user.tenantId]
  );
  if (!r.affectedRows) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

module.exports = router;
