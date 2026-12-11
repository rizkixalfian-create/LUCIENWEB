import express from 'express';
const router = express.Router();
router.get('/', async (req, res) => res.json({ sessions: [], connected: 0, disconnected: 0 }));
router.get('/:id/status', async (req, res) => res.json({ status: 'connected', session_id: req.params.id }));
router.post('/:id/connect', async (req, res) => res.json({ connected: true }));
router.post('/:id/disconnect', async (req, res) => res.json({ disconnected: true }));
router.post('/:id/restart', async (req, res) => res.json({ restarted: true }));
export default router;
