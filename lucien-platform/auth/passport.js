import express from 'express';
import session from 'express-session';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import cors from 'cors';

const DB_PATH = process.env.DATABASE_URL?.replace('sqlite:', './lucien-platform/database/') || './lucien-platform/database/lucien.db';

export const configurePassport = () => {
  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id, done) => {
    try {
      const db = await open({ filename: DB_PATH, driver: sqlite3.Database });
      const user = await db.get('SELECT * FROM users WHERE id = ?', id);
      done(null, user || null);
    } catch (e) {
      done(e, null);
    }
  });

  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    callbackURL: process.env.GOOGLE_CALLBACK_URL || 'http://localhost:3000/auth/google/callback',
    passReqToCallback: true,
  }, async (req, accessToken, refreshToken, profile, done) => {
    try {
      const db = await open({ filename: DB_PATH, driver: sqlite3.Database });
      let user = await db.get('SELECT * FROM users WHERE google_id = ?', profile.id);
      if (!user) {
        await db.run(
          'INSERT INTO users (google_id, name, email, avatar, role) VALUES (?, ?, ?, ?, ?)',
          [profile.id, profile.displayName, profile.emails?.[0]?.value || '', profile.photos?.[0]?.value || '', 'user']
        );
        user = await db.get('SELECT * FROM users WHERE google_id = ?', profile.id);
      }
      done(null, user);
    } catch (e) {
      done(e, null);
    }
  }));
};
