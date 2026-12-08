import { db, json, settings } from '@worker/lib/server';
import {
  BOT_ACCOUNTS,
  telegramConfig,
  telegramSend,
  validWebhookSecret,
  flushNotifications,
} from '@worker/lib/telegram';
import { todayInGeorgia } from '@worker/lib/dates';
export async function POST(req: Request) {
  if (
    !validWebhookSecret(
      req.headers.get('x-telegram-bot-api-secret-token') || '',
    )
  )
    return json({ error: 'forbidden' }, 403);
  const raw = await req.text();
  if (raw.length > 65536) return json({ error: 'too_large' }, 413);
  let update;
  try {
    update = JSON.parse(raw);
  } catch {
    return json({ error: 'invalid_payload' }, 400);
  }
  const m = update.message;
  if (
    !Number.isSafeInteger(update.update_id) ||
    !m ||
    m.chat?.type !== 'private' ||
    !Number.isSafeInteger(m.from?.id) ||
    m.from.id !== m.chat.id ||
    m.from.is_bot ||
    typeof m.text !== 'string'
  )
    return json({ ok: true });
  const chatId = String(m.chat.id);
  const text = m.text.trim();
  const c = telegramConfig();
  let account = await db()
    .prepare('SELECT phone FROM telegram_accounts WHERE chat_id=?')
    .bind(chatId)
    .first<{ phone: string }>();
  if (!account) {
    const invite = /^\/start ([A-Za-z0-9_-]{32,64})$/.exec(text)?.[1];
    const index = invite
      ? c.invites.findIndex((x) => x.length >= 32 && x === invite)
      : -1;
    if (index < 0) return json({ ok: true });
    await db()
      .prepare(
        'INSERT OR IGNORE INTO telegram_accounts (phone,chat_id,created) VALUES (?,?,?)',
      )
      .bind(BOT_ACCOUNTS[index], chatId, new Date().toISOString())
      .run();
    account = await db()
      .prepare('SELECT phone FROM telegram_accounts WHERE chat_id=?')
      .bind(chatId)
      .first<{ phone: string }>();
    if (!account) return json({ ok: true });
  }
  if (!BOT_ACCOUNTS.includes(account.phone as (typeof BOT_ACCOUNTS)[number]))
    return json({ ok: true });
  const seen = await db()
    .prepare('INSERT OR IGNORE INTO webhook_messages (id,created) VALUES (?,?)')
    .bind(`tg:${update.update_id}`, new Date().toISOString())
    .run();
  if (!seen.meta.changes) return json({ ok: true });
  let reply =
    'Mta · Bakuriani\n\nВы подключены к уведомлениям о заявках, подтверждениях и отменах.\n/dates — подтверждённые брони\n/requests — заявки\n/calendar — все занятые даты\n/status — состояние сайта\n/help — подсказка';
  const command = text.toLowerCase().split(/\s/)[0].split('@')[0];
  if (
    ['/dates', 'даты', 'dates', '/requests', 'заявки', 'requests'].includes(
      command,
    )
  ) {
    const status = ['/requests', 'заявки', 'requests'].includes(command)
      ? 'pending'
      : 'confirmed';
    const rows = await db()
      .prepare(
        'SELECT name,contact,start,end,guests,(SELECT email FROM guests WHERE guests.id=bookings.guest_id) AS email FROM bookings WHERE status=? AND end>? ORDER BY start LIMIT 10',
      )
      .bind(status, todayInGeorgia())
      .all<{
        name: string;
        contact: string;
          email: string | null;
        start: string;
        end: string;
        guests: number;
      }>();
    reply =
      (status === 'pending'
        ? 'Ожидают подтверждения'
        : 'Подтверждённые брони') +
      '\n\n' +
      (rows.results.length
        ? rows.results
            .map(
              (b) =>
                `${b.start} — ${b.end}\n${b.name} · ${b.contact}${b.email ? '\nEmail: '+b.email : ''}\nГостей: ${b.guests}`,
            )
            .join('\n\n')
        : 'Пока нет записей.') +
      '\n\nПоказано до 10 записей. Полный список в кабинете:\nhttps://bakurianimta.web.app/host';
  }
  if (command === '/calendar') {
    const rows = await db().prepare("SELECT start,end,status FROM bookings WHERE status IN ('confirmed','blocked') AND end>? ORDER BY start LIMIT 30").bind(todayInGeorgia()).all<{start:string;end:string;status:string}>();
    reply = 'Календарь · Mta Bakuriani\n\n'+(rows.results.length ? rows.results.map(b=>`${b.start} — ${b.end} · ${b.status==='blocked'?'Закрыто хозяйкой':'Подтверждённая бронь'}`).join('\n') : 'Все будущие даты свободны.')+'\n\nДень выезда свободен для следующего заезда. Показано до 30 записей.\nhttps://bakurianimta.web.app/host';
  }
  if (command === '/status') {
    const s=await settings();
    const counts=await db().prepare("SELECT status,count(*) AS n FROM bookings WHERE end>? AND status!='cancelled' GROUP BY status").bind(todayInGeorgia()).all<{status:string;n:number}>();
    const n=Object.fromEntries(counts.results.map(r=>[r.status,r.n]));
    const failures=await db().prepare("SELECT count(*) AS n FROM notifications WHERE status IN ('failed','uncertain','sending')").first<{n:number}>();
    reply=`Mta Bakuriani · Состояние сайта\n\nПриём заявок: ${s.calendarReady&&s.maxGuests>0?'открыт':'пока закрыт'}\nВместимость: ${s.maxGuests>0?s.maxGuests:'ожидает уточнения'}\nЗаявок: ${n.pending||0}\nПодтверждённых броней: ${n.confirmed||0}\nЗакрытых периодов: ${n.blocked||0}\nУведомлений, требующих проверки: ${failures?.n||0}\n\n${s.address}\nhttps://bakurianimta.web.app/host`;
  }
  const sent=await telegramSend(chatId, reply).catch(() => null);
  if(!sent?.ok){await db().prepare('DELETE FROM webhook_messages WHERE id=?').bind(`tg:${update.update_id}`).run();return json({error:'delivery_failed'},503)}
  await flushNotifications(2).catch(() => {});
  return json({ ok: true });
}
