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

const routes: Record<string, Record<string, unknown>> = {
  '/api/availability': availability,
  '/api/profile': profile,
  '/api/bookings': bookings,
  '/api/bookings/cancel': cancel,
  '/api/admin': admin,
  '/api/admin/notifications': notifications,
  '/api/assistant': assistant,
};

type BetaEnvironment = { DB_EL: D1Database; DB_LES: D1Database };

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
      house,
      database: house === 'les' ? env.DB_LES : env.DB_EL,
      commonDatabase: env.DB_EL,
    }, async () => {
      try {
        if (req.method === 'POST' && (url.pathname === '/api/auth/demo' || url.pathname === '/api/auth/logout')) {
          if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
          const deleting = url.pathname.endsWith('logout');
          const account = deleting ? '' : (await payload(req)).account;
          if (!deleting && account !== 'host' && account !== 'guest' && account !== 'guest2') {
            return json({ error: 'invalid_details' }, 400);
          }
          return Response.json({ ok: true }, {
            headers: { 'Set-Cookie': `mta_beta=${account}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${deleting ? 0 : 86400}` },
          });
        }
        const handler = routes[url.pathname]?.[req.method];
        return typeof handler === 'function' ? await handler(req) : json({ error: 'not_found' }, 404);
      } catch (cause) {
        console.error('Local API request failed', url.pathname, cause);
        return json({ error: 'server_error' }, 500);
      }
    });
  },
};
