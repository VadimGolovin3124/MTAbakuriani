import { db } from './server';
import { requestContext } from './context';

export const accounts = {
  host: { id: 'beta-host', email: 'host@example.test', name: 'Demo Host' },
  guest: { id: 'beta-guest', email: 'guest@example.test', name: 'Demo Guest' },
  guest2: { id: 'beta-guest2', email: 'guest2@example.test', name: 'Demo Guest 2' },
} as const;

export const googleReady = () => true;
export type Guest = { id: string; email: string; name: string; phone: string };

export async function guest(): Promise<Guest | null> {
  const context = requestContext.getStore();
  if (!context) return null;
  return context.identity ??= resolve(context.request);
}

async function resolve(req: Request): Promise<Guest | null> {
  const key = req.headers.get('cookie')?.match(/(?:^|;\s*)mta_beta=(host|guest2|guest)(?=;|$)/)?.[1];
  if (key !== 'host' && key !== 'guest' && key !== 'guest2') return null;
  const account = accounts[key];
  const existing = await db().prepare('SELECT phone FROM guests WHERE id=?').bind(account.id).first<{ phone: string }>();
  if (!existing) {
    await db().prepare("INSERT OR IGNORE INTO guests (id,email,name,phone,created) VALUES (?,?,?,'',?)")
      .bind(account.id, account.email, account.name, new Date().toISOString()).run();
  }
  return { ...account, phone: existing?.phone ?? '' };
}
