// Calls the dashboard API (API Gateway + Lambda). Every call carries the owner's Firebase ID token.
// With no NEXT_PUBLIC_API_BASE_URL the dashboard falls back to the mock data in mock/.
import { auth } from './firebase';

const BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || '').replace(/\/$/, '');
export const apiConfigured = Boolean(BASE);

async function call(method, path) {
  const token = await auth?.currentUser?.getIdToken();  // refreshes itself when expired
  const r = await fetch(BASE + path, { method, headers: token ? { authorization: `Bearer ${token}` } : {} });
  if (!r.ok) throw new Error(`${method} ${path} -> ${r.status}`);
  return r.json();
}

export const apiGet = (path) => call('GET', path);
export const apiPost = (path) => call('POST', path);
