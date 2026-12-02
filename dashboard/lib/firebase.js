// Firebase Auth only (Spark plan). Config comes from .env.local (CLAUDE.md rule 3).
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, setPersistence, browserSessionPersistence } from 'firebase/auth';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const OWNER_EMAIL = (process.env.NEXT_PUBLIC_OWNER_EMAIL || '').trim().toLowerCase();
export const configured = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId && OWNER_EMAIL);
export const auth = configured ? getAuth(getApps()[0] || initializeApp(config)) : null;
// Login lasts only for this tab: a fresh visit always starts at the login screen
if (auth) setPersistence(auth, browserSessionPersistence);
export const isOwner = (user) => Boolean(user?.email) && user.email.toLowerCase() === OWNER_EMAIL;
