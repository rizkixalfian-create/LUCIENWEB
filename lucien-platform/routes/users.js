import express from 'express';
const router = express.Router();

router.get('/', async (req, res) => {
  res.json({ users: [], total: 0, premium: 0, free: 0 });
});

router.get('/:id', async (req, res) => {
  res.json({ user: { id: req.params.id, name: 'User' } });
});

router.post('/', async (req, res) => {
  res.json({ created: true, user: req.body });
});

router.put('/:id', async (req, res) => {
  res.json({ updated: true, id: req.params.id });
});

router.delete('/:id', async (req, res) => {
  res.json({ deleted: true, id: req.params.id });
});

export default router;
