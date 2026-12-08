import { admin, db, json, sameOrigin, payload } from '@worker/lib/server';

export async function GET() {
  if (!(await admin())) return json({ error: 'forbidden' }, 403);
  const { results } = await db().prepare(
    "SELECT id,booking_id,kind,recipient,status FROM notifications WHERE history_hidden=0 ORDER BY created DESC LIMIT 50",
  ).all();
  return json({ notifications: results });
}

export async function POST(req: Request) {
  if (!sameOrigin(req) || !(await admin())) return json({ error: 'forbidden' }, 403);
  if ((await payload(req)).action !== 'clear_history') return json({ error:'invalid_details' }, 400);
  await db().prepare('UPDATE notifications SET history_hidden=1 WHERE history_hidden=0').run();
  return json({ ok: true });
}
