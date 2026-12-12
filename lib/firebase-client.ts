import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, type Auth } from 'firebase/auth';
import { houseFromUrl, type HouseId } from './houses';

let instance: Auth | null | undefined;
function auth(): Auth | null {
  if (instance !== undefined) return instance;
  const { VITE_FIREBASE_API_KEY: apiKey, VITE_FIREBASE_AUTH_DOMAIN: authDomain, VITE_FIREBASE_PROJECT_ID: projectId } = import.meta.env;
  if (!apiKey || !authDomain || !projectId) return instance = null;
  return instance = getAuth(getApps()[0] ?? initializeApp({apiKey, authDomain, projectId}));
}
export async function apiFetch(path: string, init: RequestInit = {}, house?: HouseId) {
  if (!path.startsWith('/api/')) throw Error('invalid_api_path');
  const current = new URL(location.href);
  const url = new URL(path, location.origin);
  url.searchParams.set('house', house ?? houseFromUrl(current));
  const a = auth();
  if (path === '/api/auth/logout') {
    if (!a) return Response.json({ok:true});
    await a.authStateReady();
    const user = a.currentUser;
    if (!user) return Response.json({ok:true});
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${await user.getIdToken()}`);
    const response = await fetch(url, { ...init, headers, credentials: 'same-origin', cache: 'no-store' });
    if (response.ok || response.status === 401) {
      await signOut(a);
      return Response.json({ok:true});
    }
    return response;
  }
  const headers = new Headers(init.headers);
  if (a) {
    await a.authStateReady();
    if (a.currentUser) headers.set('Authorization', `Bearer ${await a.currentUser.getIdToken()}`);
  }
  return fetch(url, { ...init, headers, credentials: 'same-origin' });
}
export async function signInGoogle(reload = true) {
  const a = auth();
  if (!a) throw Error('auth_not_configured');
  await signInWithPopup(a, new GoogleAuthProvider());
  if (reload) location.reload();
}
