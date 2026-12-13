import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { languageFromPath } from './lib/seo';
import { preview, notice } from './lib/preview';
import { houseFromUrl, housePath, isHouse } from './lib/houses';
import Privacy from './app/privacy/page';
import './app/globals.css';
import './app/house-detail.css';

const Stay = lazy(() => import('./app/stay'));
const Selector = lazy(() => import('./app/house-selector'));
const Profile = lazy(() => import('./app/profile/profile'));
const Host = lazy(() => import('./app/host/page'));

const locationUrl = new URL(window.location.href);
const sitePath = locationUrl.pathname.startsWith(import.meta.env.BASE_URL)
  ? '/' + locationUrl.pathname.slice(import.meta.env.BASE_URL.length)
  : locationUrl.pathname;
const lang = languageFromPath(sitePath);
const parts = sitePath.split('/').filter(Boolean);
const localPath = parts[0] === 'en' || parts[0] === 'ka' ? parts.slice(1) : parts;
const route = localPath[0];
const requested = locationUrl.searchParams.get('lang');
const accountLang = requested === 'en' || requested === 'ka' ? requested : lang;

if (!route && ['#booking','#space','#gallery','#apartment-3d','#winter-experiences','#location'].includes(locationUrl.hash)) {
  window.location.replace(housePath(lang, houseFromUrl(locationUrl)) + locationUrl.hash);
} else {
  if (!route) {
    document.documentElement.classList.add('house-picker');
    document.querySelector('meta[name="viewport"]')?.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover');
    const theme = document.createElement('meta');
    theme.name = 'theme-color';
    theme.content = '#091713';
    document.head.appendChild(theme);
  }
  createRoot(document.getElementById('root')!).render(
    <Suspense fallback={<main className="beta-loading" aria-busy="true" />}>
      {!route ? <Selector lang={lang} /> : preview && (route === 'profile' || route === 'host') ?
        <main lang={accountLang} className="profile-page"><a href={housePath(accountLang, houseFromUrl(locationUrl))}>← Mta Bakuriani</a><p>{notice[accountLang]}</p></main> : route === 'profile' ? <Profile /> : route === 'host' ? <Host /> :
        route === 'privacy' ? <Privacy /> : isHouse(route) && localPath.length === 1 ? <Stay house={route} /> :
        <main className="profile-page"><h1>404</h1><a href={import.meta.env.BASE_URL}>Mta Bakuriani</a></main>}
    </Suspense>,
  );
}
