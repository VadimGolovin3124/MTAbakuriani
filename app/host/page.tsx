import { useLogout } from '../use-logout';
import { useEffect, useState } from 'react';
import Host from './panel';
import { apiFetch, signInGoogle } from '@/lib/firebase-client';
import { houseFromUrl, houseWords, selectorPath } from '@/lib/houses';

export default function Page() {
  const [email, setEmail] = useState<string | null | undefined>();
  const [failed, setFailed] = useState(false);
  const [allowed, setAllowed] = useState(false);
  const url = new URL(location.href);
  const requested = url.searchParams.get('lang');
  const lang = requested === 'ka' || requested === 'en' ? requested : 'ru';
  const exit = useLogout(lang);
  const house = houseFromUrl(url);
  useEffect(() => {
    void apiFetch('/api/profile').then(r => r.json())
      .then(data => { setEmail((data as { user?: { email: string } }).user?.email ?? null); setAllowed((data as { isAdmin?: boolean }).isAdmin === true); })
      .catch(() => setEmail(null));
  }, []);
  if (email === undefined) return <main className="profile-page" aria-busy="true" />;
  if (!email || !allowed) return <main className="profile-page" lang={lang}>
    <a href={`${selectorPath(lang)}?house=${house}`}>← Mta · Bakuriani</a>
    <h1>{houseWords[lang].setting}</h1>
    <p>{({ru: 'Войдите в аккаунт хозяйки.', en: 'Sign in with the owner account.', ka: 'შედით მფლობელის ანგარიშით.'})[lang]}</p>
    {email && <p role="status">{({ru:'Этот аккаунт не имеет доступа к панели.',en:'This account does not have access to the owner panel.',ka:'ამ ანგარიშს მართვის პანელზე წვდომა არ აქვს.'})[lang]}</p>}
    {email && <button className="button" disabled={exit.pending} onClick={exit.logout}>{({ru:'Выйти',en:'Sign out',ka:'გასვლა'})[lang]}</button>}
    <button className="button" onClick={() => void signInGoogle().catch(() => setFailed(true))}>{({ru:'Войти через Google',en:'Sign in with Google',ka:'Google-ით შესვლა'})[lang]}</button>
    {exit.warning && <p role="alert">{exit.warning}</p>}
    {failed && <p role="alert">{({ ru: 'Не удалось войти. Попробуйте ещё раз.', en: 'Sign-in failed. Try again.', ka: 'შესვლა ვერ მოხერხდა. სცადეთ ხელახლა.' })[lang]}</p>}
  </main>;
  return <Host email={email} />;
}

