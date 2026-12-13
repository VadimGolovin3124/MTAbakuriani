import { isHouse } from '../lib/houses';
import { requestContext } from './lib/context';
import { json, payload, sameOrigin } from './lib/server';
import * as availability from './api/availability/route';
import * as profile from './api/profile/route';
import * as bookings from './api/bookings/route';
import * as cancel from './api/bookings/cancel/route';
import * as admin from './api/admin/route';
import * as notifications from './api/admin/notifications/route';
import * as assistant from './api/assistant/demo';
import { checkCredentials } from './lib/guest-auth';
import * as logout from './api/auth/logout';

const routes: Record<string, Record<string, unknown>> = {
  '/api/auth/logout': logout,
  '/api/availability': availability,
  '/api/profile': profile,
  '/api/bookings': bookings,
  '/api/bookings/cancel': cancel,
  '/api/admin': admin,
  '/api/admin/notifications': notifications,
  '/api/assistant': assistant,
};

type BetaEnvironment = { DB_EL: D1Database; DB_LES: D1Database; FIREBASE_PROJECT_ID?: string; OWNER_UID?: string; TELEGRAM_BOT_TOKEN?: string; TELEGRAM_CHAT_ID?: string };

export default {
  async fetch(req: Request, env: BetaEnvironment): Promise<Response> {
    const url = new URL(req.url);
    if (url.hostname !== '127.0.0.1' && url.hostname !== 'localhost') {
      return json({ error: 'local_beta_only' }, 403);
    }
    const house = url.searchParams.get('house');
    if (!isHouse(house)) return json({ error: 'unknown_house' }, 404);

    return requestContext.run({
      request: req,
      firebaseProjectId: env.FIREBASE_PROJECT_ID,
      ownerUid: env.OWNER_UID,
      house,
      database: house === 'les' ? env.DB_LES : env.DB_EL,
      databases: { el:env.DB_EL, les:env.DB_LES },
      telegram: env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHAT_ID ? {token:env.TELEGRAM_BOT_TOKEN,chat:env.TELEGRAM_CHAT_ID} : undefined,
      commonDatabase: env.DB_EL,
    }, async () => {
      try {
        const handler = routes[url.pathname]?.[req.method];
        if (handler && req.method !== 'GET' && !sameOrigin(req)) return json({error:'forbidden'},403);
        if (handler && req.headers.has('authorization') && url.pathname !== '/api/auth/logout') {
          const retry = await checkCredentials(req, env.DB_EL);
          if (retry) {
            const response = json({error:'rate_limit',retryAfter:retry},429);
            response.headers.set('Retry-After',String(retry));
            return response;
          }
        }
        return typeof handler === 'function' ? await handler(req) : json({ error: 'not_found' }, 404);
      } catch {
        console.error('Local API request failed', Object.hasOwn(routes,url.pathname) ? url.pathname : 'unknown');
        return json({ error: 'server_error' }, 500);
      }
    });
  },
};
