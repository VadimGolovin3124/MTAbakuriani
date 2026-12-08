import { useEffect, useState } from 'react';
import Host from './panel';
import { apiFetch, signInGoogle } from '@/lib/firebase-client';
import { houseFromUrl, houseWords, selectorPath } from '@/lib/houses';

export default function Page() {
  const [email, setEmail] = useState<string | null | undefined>();
  const [failed, setFailed] = useState(false);
  const url = new URL(location.href);
  const requested = url.searchParams.get('lang');
  const lang = requested === 'ka' || requested === 'en' ? requested : 'ru';
  const house = houseFromUrl(url);
  useEffect(() => {
    void apiFetch('/api/profile').then(r => r.json())
      .then(data => setEmail((data as { user?: { email: string } }).user?.email ?? null))
      .catch(() => setEmail(null));
  }, []);
  if (email === undefined) return <main className="profile-page" aria-busy="true" />;
  if (email !== 'host@example.test') return <main className="profile-page" lang={lang}>
    <a href={`${selectorPath(lang)}?house=${house}`}>← Mta · Bakuriani</a>
    <h1>{houseWords[lang].setting}</h1>
    <p>{houseWords[lang].demo}</p>
    <button className="button" onClick={() => void signInGoogle().catch(() => setFailed(true))}>{houseWords[lang].demoHost}</button>
    {failed && <p role="alert">{({ ru: 'Не удалось войти. Попробуйте ещё раз.', en: 'Sign-in failed. Try again.', ka: 'შესვლა ვერ მოხერხდა. სცადეთ ხელახლა.' })[lang]}</p>}
  </main>;
  return <Host email={email} />;
}
