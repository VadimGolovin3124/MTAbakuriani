import { normalizePhone } from '@worker/lib/whatsapp';
import { guest } from '@worker/lib/guest-auth';
import { notificationStatements, flushNotifications } from '@worker/lib/local-outbox';
import {
  db, themeDb,
  settings,
  json,
  error,
  sameOrigin,
  payload,
  clean,
} from '@worker/lib/server';
import { stayNights } from '@worker/lib/dates';
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  try {
    const user = await guest();
    if (!user) return json({ error: 'sign_in_required' }, 401);
    const p = await payload(req);
    const key = p.requestKey;
    if (typeof key !== 'string' || !/^[a-zA-Z0-9_-]{16,80}$/.test(key)) throw Error('invalid_details');
    const replay = () => db().prepare('SELECT id,status,total_gel FROM bookings WHERE guest_id=? AND request_key=?').bind(user.id,key).first();
    const existing = key && await replay();
    if (existing) return json(existing);
    const
      s = await settings();
    if (!s.calendarReady || !Number.isInteger(s.maxGuests) || s.maxGuests < 1) throw new Error('not_ready');
    const dates = stayNights(p.start, p.end),
      name = clean(p.name, 100),
      contact = clean(p.contact, 160),
      note = clean(p.note, 1000);
    if (
      p.website ||
      name.length < 2 ||
      !normalizePhone(contact) ||
      !Number.isInteger(p.guests) ||
      p.guests < 1 ||
      p.guests > Math.max(1, s.maxGuests)
    )
      throw new Error('invalid_details');
    const cutoff = new Date(Date.now() - 3600000).toISOString();
    const count = await db()
      .prepare(
        'SELECT count(*) AS n FROM bookings WHERE created>? AND guest_id=?',
      )
      .bind(cutoff, user.id)
      .first<{ n: number }>();
    if ((count?.n || 0) >= 5) throw new Error('rate_limit');
    const id = crypto.randomUUID(),
      created = new Date().toISOString();
    const insert = db()
      .prepare(
        "INSERT OR IGNORE INTO bookings (id,start,end,name,contact,guests,note,locale,status,created,source,guest_id,request_key,nightly_gel,nights_count,total_gel) SELECT ?,?,?,?,?,?,?,?,'pending',?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM nights WHERE date>=? AND date<?)",
      )
      .bind(
        id,
        p.start,
        p.end,
        name,
        contact,
        p.guests,
        note,
        ['ru', 'en', 'ka'].includes(p.locale) ? p.locale : 'ru',
        created,
        'local-beta',
        user.id, key, s.nightlyPriceGel, dates.length, dates.length*s.nightlyPriceGel,
        dates[0],
        p.end,
      );
    const results = await db().batch([
      insert,
      ...notificationStatements(id, 'pending'),

    ]);
    const result = results[0];
    if (!result.meta.changes) {
      const duplicate = key && await replay();
      if (duplicate) return json(duplicate);
      throw new Error('unavailable');
    }
    await themeDb().prepare('UPDATE guests SET phone=? WHERE id=?').bind('+'+normalizePhone(contact),user.id).run();
    await flushNotifications().catch(() => {});
    return json({ id, status: 'pending', total_gel:dates.length*s.nightlyPriceGel }, 201);
  } catch (e) {
    return error(e);
  }
}
