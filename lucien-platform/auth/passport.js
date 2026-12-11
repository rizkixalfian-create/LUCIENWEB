import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { getDB } from '../database/init.js';

export const hasGoogleOAuthConfig = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function configurePassport() {
  passport.serializeUser((user, done) => done(null, user.id));

  passport.deserializeUser(async (id, done) => {
    let db;
    try {
      db = await getDB();
      const user = await db.get(
        'SELECT id, google_id, name, email, avatar, role, is_premium, premium_expires_at, created_at FROM users WHERE id = ?',
        [id]
      );
      done(null, user || false);
    } catch (error) {
      done(error);
    } finally {
      if (db) await db.close().catch(() => {});
    }
  });

  if (!hasGoogleOAuthConfig()) {
    console.warn('[LUCIEN] Google OAuth nonaktif: GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET belum diisi.');
    return false;
  }

  passport.use('google', new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:25569/auth/google/callback',
    passReqToCallback: true,
  }, async (req, accessToken, refreshToken, profile, done) => {
    let db;
    try {
      db = await getDB();
      const email = profile.emails?.[0]?.value?.toLowerCase();
      if (!email) throw new Error('Google tidak mengirim alamat email akun.');

      let user = await db.get('SELECT * FROM users WHERE google_id = ?', [profile.id]);

      if (!user) {
        user = await db.get('SELECT * FROM users WHERE lower(email) = ?', [email]);
        if (user) {
          await db.run(
            'UPDATE users SET google_id = ?, name = ?, avatar = ? WHERE id = ?',
            [profile.id, profile.displayName || user.name, profile.photos?.[0]?.value || user.avatar, user.id]
          );
        } else {
          const result = await db.run(
            'INSERT INTO users (google_id, name, email, avatar, role) VALUES (?, ?, ?, ?, ?)',
            [profile.id, profile.displayName || 'User', email, profile.photos?.[0]?.value || '', 'user']
          );
          user = await db.get('SELECT * FROM users WHERE id = ?', [result.lastID]);
        }
      } else {
        await db.run(
          'UPDATE users SET name = ?, email = ?, avatar = ? WHERE id = ?',
          [profile.displayName || user.name, email, profile.photos?.[0]?.value || user.avatar, user.id]
        );
        user = await db.get('SELECT * FROM users WHERE id = ?', [user.id]);
      }

      done(null, user);
    } catch (error) {
      done(error);
    } finally {
      if (db) await db.close().catch(() => {});
    }
  }));

  console.log('[LUCIEN] Google OAuth strategy aktif.');
  return true;
}
