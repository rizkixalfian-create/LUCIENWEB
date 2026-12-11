import express from 'express';
const router = express.Router();
router.get('/conversations', async (req, res) => res.json({ conversations: [] }));
router.get('/messages/:convId', async (req, res) => res.json({ messages: [], conversation_id: req.params.convId }));
router.post('/send', async (req, res) => res.json({ sent: true, message: req.body }));
export default router;
