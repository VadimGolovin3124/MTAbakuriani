import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, type Auth } from 'firebase/auth';
import { houseFromUrl, type HouseId } from './houses';

const preview = import.meta.env.BASE_URL === '/MTAbakuriani/';
const endpoints = new Set(['/api/admin','/api/admin/notifications','/api/assistant','/api/auth/logout',
  '/api/availability','/api/bookings','/api/bookings/cancel','/api/profile']);
let instance: Auth | null | undefined;
function auth(): Auth | null {
  if (preview) return null;
  if (instance !== undefined) return instance;
  const { VITE_FIREBASE_API_KEY: apiKey, VITE_FIREBASE_AUTH_DOMAIN: authDomain, VITE_FIREBASE_PROJECT_ID: projectId } = import.meta.env;
  if (!apiKey || !authDomain || !projectId) return instance = null;
  return instance = getAuth(getApps()[0] ?? initializeApp({apiKey, authDomain, projectId}));
}
export async function apiFetch(path: string, init: RequestInit = {}, house?: HouseId) {
  if (!endpoints.has(path)) throw Error('invalid_api_path');
  // Pages shares an origin with other repositories and has no backend.
  if (preview) return Response.json({error:'preview_only'}, {status:503});
  const current = new URL(location.href);
  const url = new URL(path, location.origin);
  url.searchParams.set('house', house ?? houseFromUrl(current));
  const a = auth();
  if (path === '/api/auth/logout') {
    if (!a) throw Error('auth_not_configured');
    await a.authStateReady();
    const user = a.currentUser;
    if (!user) return Response.json({ok:true});
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${await user.getIdToken()}`);
    const response = await fetch(url, { ...init, headers, credentials: 'same-origin', cache: 'no-store', redirect:'error', signal:AbortSignal.timeout(12000) });
    if (response.ok && (await response.json() as {ok?:boolean} | null)?.ok === true) {
      await signOut(a);
      return Response.json({ok:true});
    }
    throw Error('logout_not_confirmed');
  }
  const headers = new Headers(init.headers);
  if (a) {
    await a.authStateReady();
    if (a.currentUser) headers.set('Authorization', `Bearer ${await a.currentUser.getIdToken()}`);
  }
  return fetch(url, { ...init, headers, credentials: 'same-origin', cache:'no-store', redirect:'error', mode:'same-origin' });
}
let popupOpen = false;
let attempts: number[] = [];
export async function signInGoogle(reload = true) {
  const a = auth();
  if (!a) throw Error('auth_not_configured');
  const now = Date.now();
  attempts = attempts.filter(at => now - at < 60000);
  if (popupOpen || attempts.length >= 5) throw Error('login_rate_limit');
  attempts.push(now);
  popupOpen = true;
  try {
    await signInWithPopup(a, new GoogleAuthProvider());
    attempts = [];
  } finally {
    popupOpen = false;
  }
  if (reload) location.reload();
}
