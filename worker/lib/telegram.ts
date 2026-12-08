import { env } from 'cloudflare:workers';
import { db } from './server';
export const BOT_ACCOUNTS = ['972547927001', '972509158565'] as const;
export function telegramConfig() {
  const e = env as unknown as Record<string, string>;
  return {
    token: e.TELEGRAM_BOT_TOKEN || '',
    username: e.TELEGRAM_BOT_USERNAME || '',
    webhookSecret: e.TELEGRAM_WEBHOOK_SECRET || '',
    invites: [e.TELEGRAM_HOST_INVITE || '', e.TELEGRAM_VADIM_INVITE || ''],
  };
}
export function telegramReady() {
  const c = telegramConfig();
  return !!(c.token && c.webhookSecret && c.username);
}
export async function telegramSend(chatId: string, text: string) {
  const c = telegramConfig();
  if (!c.token) throw Error('not_configured');
  const r = await fetch(`https://api.telegram.org/bot${c.token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: text.slice(0, 4000),
      protect_content: true,
      link_preview_options: { is_disabled: true },
    }),
    signal: AbortSignal.timeout(8000),
  });
  const result = (await r.json()) as {
    ok: boolean;
    result?: { message_id: number };
    error_code?: number;
  };
  return {
    ok: r.ok && result.ok,
    id: result.result?.message_id,
    error: result.error_code || r.status,
  };
}
export function notificationStatements(id: string, kind: string) {
  return BOT_ACCOUNTS.map((to) =>
    db()
      .prepare(
        "INSERT OR IGNORE INTO notifications (id,booking_id,kind,recipient,status,attempts,created,error) SELECT ?,?,?,?,'pending',0,?,'' WHERE EXISTS (SELECT 1 FROM bookings WHERE id=? AND status=?)",
      )
      .bind(
        `tg:${id}:${kind}:${to}`,
        id,
        kind,
        to,
        new Date().toISOString(),
        id,
        kind,
      ),
  );
}
export async function flushNotifications(limit = 2) {
  if (!telegramReady()) return;
  const entries = await db()
    .prepare(
      "SELECT n.id FROM notifications n JOIN telegram_accounts a ON a.phone=n.recipient WHERE n.id LIKE 'tg:%' AND n.status IN ('pending','failed') AND n.attempts<3 ORDER BY n.created LIMIT ?",
    )
    .bind(Math.min(5, limit))
    .all<{ id: string }>();
  await Promise.all(
    entries.results.map(async (entry) => {
      const job = await db()
        .prepare(
          "UPDATE notifications SET status='sending',attempts=attempts+1,error='' WHERE id=? AND status IN ('pending','failed') AND attempts<3 RETURNING booking_id,kind,recipient",
        )
        .bind(entry.id)
        .first<{ booking_id: string; kind: string; recipient: string }>();
      if (!job) return;
      const account = BOT_ACCOUNTS.includes(
        job.recipient as (typeof BOT_ACCOUNTS)[number],
      )
        ? await db()
            .prepare('SELECT chat_id FROM telegram_accounts WHERE phone=?')
            .bind(job.recipient)
            .first<{ chat_id: string }>()
        : null;
      if (!account) {
        await db()
          .prepare(
            "UPDATE notifications SET status='pending',attempts=attempts-1 WHERE id=?",
          )
          .bind(entry.id)
          .run();
        return;
      }
      const b = await db()
        .prepare(
          'SELECT name,contact,start,end,guests,(SELECT email FROM guests WHERE guests.id=bookings.guest_id) AS email FROM bookings WHERE id=?',
        )
        .bind(job.booking_id)
        .first<{
          name: string;
          contact: string;
          email: string | null;
          start: string;
          end: string;
          guests: number;
        }>();
      if (!b) return;
      const event =
        (
          {
            pending: 'Новая заявка',
            confirmed: 'Бронь подтверждена',
            cancelled: 'Бронь отменена',
            blocked: 'Хозяйка закрыла даты',
          } as Record<string, string>
        )[job.kind] || job.kind;
      try {
        const result = await telegramSend(
          account.chat_id,
          b.guests ? `${event} · Mta Bakuriani\n\nГость: ${b.name}\nТелефон: ${b.contact}${b.email ? '\nEmail: '+b.email : ''}\nДаты: ${b.start} — ${b.end}\nГостей: ${b.guests}\nБронь: #${job.booking_id.slice(0, 8).toUpperCase()}` : `${job.kind==='cancelled'?'Хозяйка открыла даты':event} · Mta Bakuriani\n\n${b.start} — ${b.end}`,
        );
        await db()
          .prepare(
            'UPDATE notifications SET status=?,provider_id=?,error=? WHERE id=?',
          )
          .bind(
            result.ok ? 'sent' : 'failed',
            result.id ? `tg:${account.chat_id}:${result.id}` : null,
            result.ok ? '' : `telegram_${result.error}`,
            entry.id,
          )
          .run();
      } catch {
        await db()
          .prepare(
            "UPDATE notifications SET status='uncertain',error='delivery_unknown' WHERE id=?",
          )
          .bind(entry.id)
          .run();
      }
    }),
  );
}
export function validWebhookSecret(s: string) {
  const expected = telegramConfig().webhookSecret;
  if (!expected || s.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < s.length; i++)
    diff |= s.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
