import express from 'express';
const router = express.Router();
router.get('/', async (req, res) => res.json({ orders: [], total: 0, pending: 0, completed: 0, rejected: 0 }));
router.get('/:id', async (req, res) => res.json({ order: { id: req.params.id, order_code: 'LC-2026-' + req.params.id, status: 'pending' } }));
router.post('/', async (req, res) => res.json({ created: true, order: { ...req.body, order_code: 'LC-2026-' + Date.now() } }));
router.put('/:id/status', async (req, res) => res.json({ updated: true, status: req.body.status }));
export default router;
