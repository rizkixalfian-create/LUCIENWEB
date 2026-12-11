import express from 'express';
const router = express.Router();

router.get('/google', (req, res, next) => {
  next();
});

router.get('/google/callback', (req, res, next) => {
  next();
});

router.get('/profile', (req, res) => {
  if (!req.isAuthenticated || !req.isAuthenticated()) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json({ user: req.user });
});

router.get('/logout', (req, res) => {
  req.logout((err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Logged out' });
  });
});

export default router;
