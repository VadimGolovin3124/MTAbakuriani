import { guest, googleReady } from '@worker/lib/guest-auth';
import { requestContext } from '@worker/lib/context';
import { themeDb, json, error, sameOrigin, payload, clean, admin } from '@worker/lib/server';
import { normalizePhone } from '@worker/lib/whatsapp';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    const u = await guest();
    if (!u) return json({ user: null, googleReady: googleReady() });
    const stores = requestContext.getStore()!.databases;
    const bookings = (await Promise.all(Object.entries(stores).map(async ([house, store]) => {
      const b = await store
      .prepare(
        'SELECT id,start,end,name,contact,guests,note,locale,status,created,nightly_gel,nights_count,total_gel FROM bookings WHERE guest_id=? ORDER BY created DESC LIMIT 100',
      )
      .bind(u.id)
      .all<{created:string}>();
      return b.results.map(row => ({...row,house}));
    }))).flat().sort((a,b)=>b.created.localeCompare(a.created));
    return json({
      user: u,
      isAdmin: Boolean(await admin()),
      bookings,
      googleReady: googleReady(),
    });
  } catch (e) {
    return error(e);
  }
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  try {
    const u = await guest();
    if (!u) return json({ error: 'sign_in_required' }, 401);
    const p = await payload(req);
    const phone = normalizePhone(clean(p.phone, 50));
    if (!phone) throw Error('invalid_details');
    await themeDb()
      .prepare('UPDATE guests SET phone=? WHERE id=?')
      .bind('+' + phone, u.id)
      .run();
    return json({ ok: true });
  } catch (e) {
    return error(e);
  }
}
