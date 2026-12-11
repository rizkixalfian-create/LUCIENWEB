import express from 'express';
const router = express.Router();
router.get('/dashboard', async (req, res) => res.json({ total_users: 0, total_premium: 0, total_free: 0, total_sessions: 0, online: 0, offline: 0, pending_payments: 0 }));
router.get('/users', async (req, res) => res.json({ users: [] }));
router.get('/orders', async (req, res) => res.json({ orders: [] }));
router.get('/conversations', async (req, res) => res.json({ conversations: [] }));
router.get('/settings', async (req, res) => res.json({ settings: {} }));
router.put('/settings', async (req, res) => res.json({ updated: true, settings: req.body }));
export default router;
