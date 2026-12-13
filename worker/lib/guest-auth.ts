import { createRemoteJWKSet, jwtVerify } from 'jose';
import { db } from './server';
import { requestContext } from './context';
const keys = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'));
export const googleReady = () => Boolean(requestContext.getStore()?.firebaseProjectId);
export type Guest = { id: string; email: string; name: string; phone: string };
export type FirebaseIdentity = Guest & { authTime: number };
export async function guest(): Promise<Guest | null> {
  const context = requestContext.getStore();
  if (!context) return null;
  return context.identity ??= resolve(context.request);
}
export async function verifyFirebaseIdentity(req: Request): Promise<FirebaseIdentity | null> {
  const project = requestContext.getStore()?.firebaseProjectId;
  const token = req.headers.get('authorization')?.match(/^Bearer ([^\s]+)$/)?.[1];
  if (!project || !token || token.length > 16384) return null;
  try {
    const {payload} = await jwtVerify(token, keys, { issuer: `https://securetoken.google.com/${project}`, audience: project, algorithms: ['RS256'], requiredClaims: ['exp','iat','auth_time','sub'] });
    const now = Math.floor(Date.now()/1000);
    if (
      typeof payload.iat !== 'number' ||
      payload.iat > now ||
      typeof payload.auth_time !== 'number' ||
      payload.auth_time > payload.iat ||
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      payload.sub.length > 128 ||
      payload.email_verified !== true ||
      typeof payload.email !== 'string' ||
      (payload.firebase as { sign_in_provider?: string } | undefined)?.sign_in_provider !== 'google.com'
    ) return null;
    return {
      id: payload.sub,
      email: payload.email.slice(0, 320),
      name: typeof payload.name === 'string' ? payload.name.slice(0,100) : payload.email.slice(0,100),
      phone: '',
      authTime: payload.auth_time,
    };
  } catch { return null; }
}
async function resolve(req: Request): Promise<Guest | null> {
  const checked = requestContext.getStore()?.verified;
  const identity = checked === undefined ? await verifyFirebaseIdentity(req) : checked;
  if (!identity) return null;
  const commonDatabase = requestContext.getStore()?.commonDatabase;
  if (!commonDatabase) return null;
  const revoked = await commonDatabase
    .prepare('SELECT revoked_auth_time FROM auth_session_revocations WHERE uid=?')
    .bind(identity.id)
    .first<{ revoked_auth_time: number }>();
  if (revoked && identity.authTime <= revoked.revoked_auth_time) return null;

  const existing = await commonDatabase.prepare('SELECT phone FROM guests WHERE id=?').bind(identity.id).first<{phone:string}>();
  const { authTime: _authTime, ...profile } = identity;
  const user = { ...profile, phone: existing?.phone || '' };
  await commonDatabase.prepare("INSERT INTO guests (id,email,name,phone,created) VALUES (?,?,?,'',?) ON CONFLICT(id) DO UPDATE SET email=excluded.email,name=excluded.name").bind(user.id,user.email,user.name,new Date().toISOString()).run();
  return user;
}

// The beta only listens on loopback. Never trust a caller-supplied forwarding header.
export async function checkCredentials(req: Request, database: D1Database) {
  const now = Math.floor(Date.now()/1000);
  const until = now - 60;
  const bucket = 'local:failed-token';
  const verified = await verifyFirebaseIdentity(req);
  requestContext.getStore()!.verified = verified;
  if (verified) return 0;
  const [,insert,oldest] = await database.batch([
    database.prepare('DELETE FROM beta_login_attempts WHERE account=? AND created<=?').bind(bucket,until),
    database.prepare(
      'INSERT INTO beta_login_attempts (account,created) SELECT ?,? WHERE (SELECT COUNT(*) FROM beta_login_attempts WHERE account=?) < 10'
    ).bind(bucket,now,bucket),
    database.prepare('SELECT MIN(created) AS first_failure FROM beta_login_attempts WHERE account=?').bind(bucket),
  ]);
  return insert.meta.changes ? 0 : Math.max(1, (oldest.results[0] as {first_failure:number}).first_failure + 60 - now);
}
