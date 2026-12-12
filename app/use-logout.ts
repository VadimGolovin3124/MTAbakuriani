import { useState } from 'react';
import { apiFetch } from '@/lib/firebase-client';

export function useLogout(lang: 'ru'|'en'|'ka') {
  const [pending,setPending] = useState(false);
  const [failed,setFailed] = useState(false);
  const warning = failed ? {
    ru:'Выход не подтверждён. Сессия может быть активна. Проверьте соединение и повторите выход.',
    en:'Sign-out was not confirmed. Your session may still be active. Check your connection and try again.',
    ka:'გასვლა ვერ დადასტურდა. სესია შესაძლოა აქტიური იყოს. შეამოწმეთ კავშირი და სცადეთ ხელახლა.',
  }[lang] : '';
  async function logout() {
    if (pending) return;
    setPending(true);
    setFailed(false);
    try {
      await apiFetch('/api/auth/logout',{method:'POST'});
      location.reload();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }
  return { pending, warning, logout };
}
