import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { languageFromPath } from './lib/seo';
import { housePath, isHouse } from './lib/houses';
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

if (!route && ['#booking','#space','#gallery','#apartment-3d','#winter-experiences','#location'].includes(locationUrl.hash)) {
  window.location.replace(housePath(lang, 'el') + locationUrl.hash);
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
      {!route ? <Selector lang={lang} /> : route === 'profile' ? <Profile /> : route === 'host' ? <Host /> :
        route === 'privacy' ? <Privacy /> : isHouse(route) && localPath.length === 1 ? <Stay house={route} /> :
        <main className="profile-page"><h1>404</h1><a href="/">Mta Bakuriani</a></main>}
    </Suspense>,
  );
}
