import { useCallback, useEffect, useState } from 'react';
import type { Lang } from '@/lib/i18n';
import { apiFetch } from '@/lib/firebase-client';
import ClearHistory from './clear-history';

const words = {
  ru: { title:'Тестовые уведомления', info:'Доставка хозяйке и менеджеру имитируется локально.', empty:'Уведомлений пока нет.', error:'Не удалось загрузить уведомления.', host:'Хозяйка', manager:'Менеджер', pending:'Заявка', confirmed:'Подтверждение', cancelled:'Отмена', blocked:'Даты закрыты', refresh:'Обновить' },
  en: { title:'Test notifications', info:'Delivery to the host and manager is simulated locally.', empty:'No notifications yet.', error:'Could not load notifications.', host:'Host', manager:'Manager', pending:'Request', confirmed:'Confirmation', cancelled:'Cancellation', blocked:'Dates blocked', refresh:'Refresh' },
  ka: { title:'სატესტო შეტყობინებები', info:'მასპინძელთან და მენეჯერთან მიწოდება ლოკალურად იმიტირდება.', empty:'შეტყობინებები ჯერ არ არის.', error:'შეტყობინებები ვერ ჩაიტვირთა.', host:'მასპინძელი', manager:'მენეჯერი', pending:'განაცხადი', confirmed:'დადასტურება', cancelled:'გაუქმება', blocked:'თარიღები დაიბლოკა', refresh:'განახლება' },
};
type Event = { id: string; booking_id: string; kind: 'pending' | 'confirmed' | 'cancelled' | 'blocked'; recipient: string };

export default function Integrations({lang}: {lang: Lang}) {
  const [events, setEvents] = useState<Event[] | null>(null);
  const [failed, setFailed] = useState(false);
  const t = words[lang];
  const load = useCallback(async () => {
    try {
      setFailed(false);
      const response = await apiFetch('/api/admin/notifications');
      if (!response.ok) throw Error('notifications');
      const data = await response.json() as {notifications: Event[]};
      setEvents(data.notifications);
    } catch { setFailed(true); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  return <section className="host-box">
    <h2>{t.title}</h2><p>{t.info}</p>
    <div className="reservation-actions">
      <ClearHistory kind="notifications" lang={lang} onCleared={load}/>
      <button className="text-button" onClick={load}>{t.refresh}</button>
    </div>
    {failed && <p className="form-error" role="alert">{t.error}</p>}
    {events?.length === 0 && <p>{t.empty}</p>}
    {events && events.length > 0 && <ul className="notification-list">{events.map(event =>
      <li key={event.id}>#{event.booking_id.slice(0,8).toUpperCase()} · {t[event.kind]} · {event.recipient === 'demo-host' ? t.host : t.manager}</li>
    )}</ul>}
  </section>;
}
