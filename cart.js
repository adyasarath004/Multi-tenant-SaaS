const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate, authorize('client'));

router.get('/', async (req, res) => {
  const [rows] = await db.execute(
    `SELECT c.product_id, c.qty, p.name, p.price_cents, p.image_url
       FROM cart_items c
       JOIN products p ON p.id = c.product_id AND p.tenant_id = c.tenant_id
      WHERE c.user_id = ? AND c.tenant_id = ?`,
    [req.user.sub, req.user.tenantId]
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const productId = Number(req.body.productId);
  const qty = Math.max(1, Math.min(Number(req.body.qty) || 1, 99));
  const [p] = await db.execute('SELECT id FROM products WHERE id = ? AND tenant_id = ?', [productId, req.user.tenantId]);
  if (!p.length) return res.status(404).json({ error: 'Product not found' });

  await db.execute(
    `INSERT INTO cart_items (tenant_id, user_id, product_id, qty) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE qty = LEAST(qty + ?, 99)`,
    [req.user.tenantId, req.user.sub, productId, qty, qty]
  );
  res.status(201).json({ ok: true });
});

router.delete('/:productId', async (req, res) => {
  await db.execute(
    'DELETE FROM cart_items WHERE user_id = ? AND tenant_id = ? AND product_id = ?',
    [req.user.sub, req.user.tenantId, req.params.productId]
  );
  res.json({ ok: true });
});

// Turns cart items into pending approval requests, atomically
router.post('/checkout', async (req, res) => {
  const { sub: userId, tenantId } = req.user;
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [items] = await conn.execute(
      'SELECT product_id, qty FROM cart_items WHERE user_id = ? AND tenant_id = ? FOR UPDATE',
      [userId, tenantId]
    );
    if (!items.length) {
      await conn.rollback();
      return res.status(400).json({ error: 'Cart is empty' });
    }
    for (const it of items) {
      await conn.execute(
        'INSERT INTO approvals (tenant_id, user_id, product_id, qty, status) VALUES (?, ?, ?, ?, ?)',
        [tenantId, userId, it.product_id, it.qty, 'pending']
      );
    }
    await conn.execute('DELETE FROM cart_items WHERE user_id = ? AND tenant_id = ?', [userId, tenantId]);
    await conn.commit();
    res.status(201).json({ submitted: items.length });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

module.exports = router;
