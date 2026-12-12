import { verifyFirebaseIdentity } from '../../lib/guest-auth';
import { requestContext } from '../../lib/context';
import { json, sameOrigin } from '../../lib/server';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  const identity = await verifyFirebaseIdentity(req);
  if (!identity) return json({ error: 'sign_in_required' }, 401);
  const database = requestContext.getStore()?.commonDatabase;
  if (!database) return json({ error: 'server_error' }, 500);

  try {
    await database.prepare(
      `INSERT INTO auth_session_revocations (uid,revoked_auth_time,revoked_at)
       VALUES (?,?,?)
       ON CONFLICT(uid) DO UPDATE SET
         revoked_auth_time=MAX(auth_session_revocations.revoked_auth_time,excluded.revoked_auth_time),
         revoked_at=excluded.revoked_at`,
    ).bind(identity.id, identity.authTime, new Date().toISOString()).run();
    return json({ ok: true });
  } catch {
    return json({ error: 'server_error' }, 500);
  }
}
