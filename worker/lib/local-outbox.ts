import { db } from './server';

const demoRecipients = ['demo-host', 'demo-manager'];

export function notificationStatements(id: string, kind: string) {
  return demoRecipients.map(recipient => db().prepare(
    "INSERT OR IGNORE INTO notifications (id,booking_id,kind,recipient,status,attempts,created,error) SELECT ?,?,?,?,'pending',0,?,'' WHERE EXISTS (SELECT 1 FROM bookings WHERE id=? AND status=?)",
  ).bind(`tg:${id}:${kind}:${recipient}`, id, kind, recipient, new Date().toISOString(), id, kind));
}

export async function flushNotifications() {
  await db().prepare(
    "UPDATE notifications SET status='sent',attempts=attempts+1 WHERE recipient IN ('demo-host','demo-manager') AND status IN ('pending','failed')",
  ).run();
}
