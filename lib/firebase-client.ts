import { houseFromUrl, type HouseId } from './houses';

export async function apiFetch(path: string, init: RequestInit = {}, house?: HouseId) {
  const current = new URL(location.href);
  const url = new URL(path, location.origin);
  url.searchParams.set('house', house ?? houseFromUrl(current));
  return fetch(url, { ...init, credentials: 'same-origin' });
}

export async function signInGoogle(reload = true) {
  const account = location.pathname.startsWith('/host') ? 'host' : 'guest';
  const response = await apiFetch('/api/auth/demo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ account }),
  });
  if (!response.ok) throw Error('sign_in_failed');
  if (reload) location.reload();
}
