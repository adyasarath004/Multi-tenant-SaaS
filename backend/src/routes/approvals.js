const router = require('express').Router();
const db = require('../db');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

// Admins see all tenant requests; clients see only their own
router.get('/', async (req, res) => {
  const isAdmin = req.user.role === 'admin';
  const params = [req.user.tenantId];
  let sql = `SELECT a.id, a.status, a.qty, a.created_at, a.reviewed_at,
                    u.email AS user_email, p.name AS product_name
               FROM approvals a
               JOIN users u ON u.id = a.user_id
               JOIN products p ON p.id = a.product_id
              WHERE a.tenant_id = ?`;
  if (!isAdmin) {
    sql += ' AND a.user_id = ?';
    params.push(req.user.sub);
  }
  sql += ' ORDER BY a.created_at DESC LIMIT 200';
  const [rows] = await db.execute(sql, params);
  res.json(rows);
});

// Only pending requests can be decided, and only within the admin's tenant
router.patch('/:id', authorize('admin'), async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'status must be approved or rejected' });
  }
  const [r] = await db.execute(
    `UPDATE approvals SET status = ?, reviewed_by = ?, reviewed_at = NOW()
      WHERE id = ? AND tenant_id = ? AND status = 'pending'`,
    [status, req.user.sub, req.params.id, req.user.tenantId]
  );
  if (!r.affectedRows) return res.status(409).json({ error: 'Not found or already reviewed' });
  res.json({ id: Number(req.params.id), status });
});

module.exports = router;
