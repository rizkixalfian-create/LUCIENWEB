import express from 'express';
import passport from 'passport';
import { hasGoogleOAuthConfig } from '../auth/passport.js';

const router = express.Router();

const frontendUrl = () =>
  (process.env.FRONTEND_URL || process.env.BASE_URL || '/').replace(/\/$/, '');

router.get('/google', (req, res, next) => {
  if (!hasGoogleOAuthConfig()) {
    return res.status(503).json({
      error: 'Google Login belum dikonfigurasi.',
      required: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_CALLBACK_URL'],
    });
  }

  return passport.authenticate('google', {
    scope: ['profile', 'email'],
    prompt: 'select_account',
  })(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  passport.authenticate('google', { failureRedirect: '/' }, (error, user) => {
    if (error || !user) {
      console.error('[LUCIEN] Google OAuth callback error:', error?.message || 'No user returned');
      return res.redirect(`${frontendUrl()}/?login=failed`);
    }

    req.logIn(user, (loginError) => {
      if (loginError) {
        console.error('[LUCIEN] Session login error:', loginError.message);
        return res.redirect(`${frontendUrl()}/?login=failed`);
      }

      req.session.save((saveError) => {
        if (saveError) {
          console.error('[LUCIEN] Session save error:', saveError.message);
          return res.redirect(`${frontendUrl()}/?login=failed`);
        }
        return res.redirect(`${frontendUrl()}/?login=success`);
      });
    });
  })(req, res, next);
});

router.get('/profile', (req, res) => {
  if (!req.isAuthenticated?.()) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  const { id, name, email, avatar, role, is_premium, premium_expires_at } = req.user;
  return res.json({
    user: { id, name, email, avatar, role, is_premium, premium_expires_at },
  });
});

router.post('/logout', (req, res) => {
  req.logout((error) => {
    if (error) return res.status(500).json({ error: 'Gagal logout.' });
    req.session.destroy((destroyError) => {
      if (destroyError) return res.status(500).json({ error: 'Gagal menghapus sesi.' });
      res.clearCookie('lucien.sid');
      return res.json({ message: 'Logged out' });
    });
  });
});

export default router;
