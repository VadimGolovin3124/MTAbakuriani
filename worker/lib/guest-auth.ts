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
  const identity = await verifyFirebaseIdentity(req);
  if (!identity) return null;
  const commonDatabase = requestContext.getStore()?.commonDatabase;
  if (!commonDatabase) return null;
  const revoked = await commonDatabase
    .prepare('SELECT revoked_auth_time FROM auth_session_revocations WHERE uid=?')
    .bind(identity.id)
    .first<{ revoked_auth_time: number }>();
  if (revoked && identity.authTime <= revoked.revoked_auth_time) return null;

  const existing = await db().prepare('SELECT phone FROM guests WHERE id=?').bind(identity.id).first<{phone:string}>();
  const { authTime: _authTime, ...profile } = identity;
  const user = { ...profile, phone: existing?.phone || '' };
  await db().prepare("INSERT INTO guests (id,email,name,phone,created) VALUES (?,?,?,'',?) ON CONFLICT(id) DO UPDATE SET email=excluded.email,name=excluded.name").bind(user.id,user.email,user.name,new Date().toISOString()).run();
  return user;
}
