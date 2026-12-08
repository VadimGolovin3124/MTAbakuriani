import { guest } from '@worker/lib/guest-auth';
import { db, json, error, sameOrigin, payload, clean } from '@worker/lib/server';
import { notificationStatements, flushNotifications } from '@worker/lib/local-outbox';
import { todayInGeorgia } from '@worker/lib/dates';
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  try {
    const u = await guest();
    if (!u) return json({ error: 'sign_in_required' }, 401);
    const p = await payload(req),
      id = clean(p.id, 100);
    const b = await db()
      .prepare('SELECT status,start FROM bookings WHERE id=? AND guest_id=?')
      .bind(id, u.id)
      .first<{ status: string; start: string }>();
    if (!b) return json({ error: 'not_found' }, 404);
    if (b.status === 'cancelled') return json({ ok: true });
    if (
      !['pending', 'confirmed'].includes(b.status) ||
      b.start < todayInGeorgia()
    )
      return json({ error: 'cannot_cancel' }, 409);
    const result = await db().batch([
      db()
        .prepare(
          "DELETE FROM nights WHERE booking_id=? AND EXISTS (SELECT 1 FROM bookings WHERE id=? AND guest_id=? AND status IN ('pending','confirmed'))",
        )
        .bind(id, id, u.id),
      db()
        .prepare(
          "UPDATE bookings SET status='cancelled' WHERE id=? AND guest_id=? AND status IN ('pending','confirmed')",
        )
        .bind(id, u.id),
      ...notificationStatements(id, 'cancelled'),
    ]);
    if (!result[1].meta.changes) return json({ error: 'state_changed' }, 409);
    await flushNotifications().catch(() => {});
    return json({ ok: true });
  } catch (e) {
    return error(e);
  }
}
