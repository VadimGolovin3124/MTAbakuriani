import { requestContext } from '@worker/lib/context';
import { notificationStatements, flushNotifications } from '@worker/lib/local-outbox';
import {
  db,
  settings,
  json,
  error,
  sameOrigin,
  payload,
  clean,
  admin,
  themeDb,
} from '@worker/lib/server';
import { stayNights, todayInGeorgia } from '@worker/lib/dates';
export const dynamic = 'force-dynamic';
export async function GET() {
  try {
    if (!(await admin())) return json({ error: 'forbidden' }, 403);
    const r = await db()
      .prepare(
        'SELECT id,start,end,name,contact,guests,note,locale,status,created,nightly_gel,nights_count,total_gel,(SELECT email FROM guests WHERE guests.id=bookings.guest_id) AS email FROM bookings WHERE history_hidden=0 ORDER BY created DESC LIMIT 500',
      )
      .all();
    const owners = await db().prepare('SELECT email FROM owners').all();
    return json({
      bookings: r.results,
      calendar: (await Promise.all(Object.entries(requestContext.getStore()!.databases).map(async ([house,store])=>{
        const nights = await store.prepare(
          "SELECT n.date,b.status,b.id FROM nights n JOIN bookings b ON b.id=n.booking_id WHERE n.date>=? ORDER BY n.date"
        ).bind(todayInGeorgia()).all();
        return nights.results.map(row=>({...row,house}));
      }))).flat(),
      today: todayInGeorgia(),
      settings: await settings(),
      owners: owners.results,
    });
  } catch (e) {
    return error(e);
  }
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  try {
    const p = await payload(req);
    if(p.action==='setup')return json({error:'already_setup'},409);
    if (!(await admin())) return json({ error: 'forbidden' }, 403);
    if (p.action === 'clear_history') {
      await db().prepare("UPDATE bookings SET history_hidden=1 WHERE history_hidden=0 AND (status='cancelled' OR end<=?)").bind(todayInGeorgia()).run();
      return json({ok:true});
    }
    if (p.action === 'settings') {
      const previous=await settings();
      const price=p.nightlyPriceGel===undefined?previous.nightlyPriceGel:Number(p.nightlyPriceGel);
      if (!Number.isInteger(price) || price < 1 || price > 100000) throw new Error('invalid_details');
      const s = {
        name: clean(p.name, 80) || 'Mta · Bakuriani',
        contact: clean(p.contact, 160) || previous.contact,
        address: clean(p.address, 240),
        maxGuests: Number(p.maxGuests),
        nightlyPriceGel: price,
        area: p.area === undefined ? previous.area : Number(p.area),
        beds: clean(p.beds, 200),
        calendarReady: p.calendarReady === true,
      };
      if (!Number.isInteger(s.maxGuests) || s.maxGuests < 0 || s.maxGuests > 30 ||
          !Number.isFinite(s.area) || s.area <= 0 || s.area > 10000)
        throw new Error('invalid_details');
      await db()
        .prepare(
          'INSERT INTO settings (id,value) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value',
        )
        .bind(JSON.stringify(s))
        .run();
      if (s.contact !== previous.contact) await themeDb().prepare('INSERT OR REPLACE INTO settings (id,value) VALUES (3,?)').bind(s.contact).run();
      return json({ ok: true });
    }
    if (p.action === 'theme' && typeof p.winterTheme === 'boolean') {
      await themeDb().prepare(
        'INSERT INTO settings (id,value) VALUES (2,?) ON CONFLICT(id) DO UPDATE SET value=excluded.value',
      ).bind(String(p.winterTheme)).run();
      return json({ ok: true });
    }
    if (p.action === 'block') {
      const dates = stayNights(p.start, p.end),
        id = crypto.randomUUID();
      try {
        await db().batch([
          db()
            .prepare(
              "INSERT INTO bookings (id,start,end,name,contact,guests,note,locale,status,created,source) VALUES (?,?,?,'','','0',?,'ru','blocked',?,'')",
            )
            .bind(
              id,
              p.start,
              p.end,
              clean(p.note, 1000),
              new Date().toISOString(),
            ),
          ...dates.map((date) =>
            db()
              .prepare('INSERT INTO nights (date,booking_id) VALUES (?,?)')
              .bind(date, id),
          ),
          ...notificationStatements(id, 'blocked'),
        ]);
      } catch (e) {
        if (String(e).includes('UNIQUE')) throw new Error('unavailable');
        throw e;
      }
      await flushNotifications().catch(() => {});
      return json({ ok: true });
    }
    const b = await db()
      .prepare('SELECT * FROM bookings WHERE id=?')
      .bind(clean(p.id, 100))
      .first<any>();
    if (!b) return json({ error: 'not_found' }, 404);
    if (p.action === 'confirm') {
      if (b.status !== 'pending') return json({ error: 'state_changed' }, 409);
      const dates = stayNights(b.start, b.end);
      try {
        const res = await db().batch([
          ...dates.map((date) =>
            db()
              .prepare(
                "INSERT INTO nights (date,booking_id) SELECT ?,? WHERE EXISTS (SELECT 1 FROM bookings WHERE id=? AND status='pending')",
              )
              .bind(date, b.id, b.id),
          ),
          db()
            .prepare(
              "UPDATE bookings SET status='confirmed' WHERE id=? AND status='pending'",
            )
            .bind(b.id),
          ...notificationStatements(b.id, 'confirmed'),
        ]);
        if (!res[dates.length]?.meta.changes)
          return json({ error: 'state_changed' }, 409);
      } catch (e) {
        if (String(e).includes('UNIQUE')) throw new Error('unavailable');
        throw e;
      }
      await flushNotifications().catch(() => {});
      return json({ ok: true });
    }
    if (p.action === 'cancel') {
      await db().batch([
        db().prepare('DELETE FROM nights WHERE booking_id=?').bind(b.id),
        db()
          .prepare("UPDATE bookings SET status='cancelled' WHERE id=?")
          .bind(b.id),
        ...notificationStatements(b.id, 'cancelled'),
      ]);
      await flushNotifications().catch(() => {});
      return json({ ok: true });
    }
    return json({ error: 'invalid_details' }, 400);
  } catch (e) {
    return error(e);
  }
}
