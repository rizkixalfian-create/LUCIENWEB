import express from 'express';
const router = express.Router();
router.get('/', async (req, res) => res.json({ premium_users: 0, premium_active: 0 }));
router.post('/:userId/activate', async (req, res) => res.json({ activated: true, user_id: req.params.userId }));
router.post('/:userId/deactivate', async (req, res) => res.json({ deactivated: true, user_id: req.params.userId }));
router.put('/settings', async (req, res) => res.json({ updated: true, settings: req.body }));
export default router;
