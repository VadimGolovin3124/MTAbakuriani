import { houseDefaults } from '../../lib/houses';
import { accounts, guest } from './guest-auth';
import { requestContext } from './context';
export function db() {
  return requestContext.getStore()!.database;
}
export const themeDb = () => requestContext.getStore()!.commonDatabase;
export async function settings() {
  const { house } = requestContext.getStore()!;
  const [row, theme] = await Promise.all([
    db().prepare('SELECT value FROM settings WHERE id=1').first<string>('value'),
    themeDb().prepare('SELECT value FROM settings WHERE id=2').first<string>('value'),
  ]);
  const defaults = houseDefaults[house];
  const saved = (row ? JSON.parse(row) : {}) as Partial<typeof defaults>;
  return { ...defaults, ...saved, winterTheme: theme === null ? true : theme === 'true' };
}
export async function admin() {
  const u = await guest();
  if (!u) return null;
  if (u.id === accounts.host.id) return u;
  const row = await db()
    .prepare('SELECT email FROM owners WHERE email=?')
    .bind(u.email.toLowerCase())
    .first();
  return row ? u : null;
}
export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
export function sameOrigin(req: Request) {
  return ['http://127.0.0.1:5185', 'http://localhost:5185'].includes(req.headers.get('origin') ?? '');
}
export function error(e: unknown) {
  const m = e instanceof Error ? e.message : '';
  return json(
    {
      error: [
        'invalid_dates',
        'invalid_details',
        'unavailable',
        'not_ready',
        'rate_limit',
      ].includes(m)
        ? m
        : 'server_error',
    },
    m === 'unavailable'
      ? 409
      : m === 'rate_limit'
        ? 429
        : m === 'not_ready'
          ? 503
          : m.startsWith('invalid')
            ? 400
            : 500,
  );
}
export async function payload(req: Request) {
  const raw = await req.text();
  if (raw.length > 12000) throw new Error('invalid_details');
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('invalid_details');
  }
}
export function clean(v: unknown, max: number) {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}
