import { db } from './server';

import { requestContext } from './context';
const recipients = ['host-chat'];

export function notificationStatements(id: string, kind: string) {
  return recipients.map(recipient => db().prepare(
    "INSERT OR IGNORE INTO notifications (id,booking_id,kind,recipient,status,attempts,created,error) SELECT ?,?,?,?,?,0,?,'' WHERE EXISTS (SELECT 1 FROM bookings WHERE id=? AND status=?)",
  ).bind(`tg:${id}:${kind}:${recipient}`, id, kind, recipient, requestContext.getStore()?.telegram ? "pending" : "demo", new Date().toISOString(), id, kind));
}

export async function flushNotifications() {
  const {telegram,house} = requestContext.getStore()!;
  if (!telegram) return;
  const queue = await db().prepare(
    "SELECT n.id AS event,n.kind,b.id,b.name,b.contact,b.start,b.end,b.guests,b.total_gel,b.nightly_gel,b.nights_count FROM notifications n JOIN bookings b ON b.id=n.booking_id WHERE n.recipient='host-chat' AND n.status='pending' ORDER BY n.created LIMIT 10"
  ).all<{event:string;kind:string;id:string;name:string;contact:string;start:string;end:string;guests:number;total_gel:number|null;nightly_gel:number;nights_count:number}>();
  for (const b of queue.results) {
    const claim = await db().prepare("UPDATE notifications SET status='unknown', attempts=attempts+1 WHERE id=? AND status='pending'").bind(b.event).run();
    if (!claim.meta.changes) continue;
    const text = [
      (house==='les'?'Лес':'Ель')+' · '+({pending:'Новая заявка',confirmed:'Подтверждено',cancelled:'Отмена',blocked:'Закрыто'}[b.kind] || b.kind),
      '#'+b.id, b.start+' → '+b.end, 'Гостей '+b.guests,
      b.total_gel == null ? '' : b.nights_count+' × '+b.nightly_gel+' ₾ = '+b.total_gel+' ₾',
      b.name,b.contact
    ].filter(Boolean).join('\n');
    try {
      const response = await fetch('https://api.telegram.org/bot'+telegram.token+'/sendMessage',{
        method:'POST',redirect:'manual',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({chat_id:telegram.chat,text}),signal:AbortSignal.timeout(4500)
      });
      const result = await response.json() as {ok:boolean};
      const status = response.ok && result.ok ? 'sent' : response.status>=500 ? 'unknown' : 'failed';
      await db().prepare('UPDATE notifications SET status=? WHERE id=?').bind(status,b.event).run();
    } catch { /* Unknown delivery must be reconciled manually. */ }
  }
}
