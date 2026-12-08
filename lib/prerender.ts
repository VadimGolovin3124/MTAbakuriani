import { copy, type Lang } from './i18n';
import { seoCopy, localizedPath, SITE_ORIGIN } from './seo';
import { tourCopy } from '../app/tour-copy';

function escapeHtml(value: string) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

// Public, stable information only. Prices and calendar availability come from the API.
export function prerenderPage(lang: Lang) {
  const t = copy[lang];
  const tour = tourCopy[lang];
  const e = escapeHtml;
  const bookNotice = {
    ru: 'Чтобы выбрать даты и отправить заявку, включите JavaScript.',
    en: 'Enable JavaScript to choose dates and send a booking request.',
    ka: 'თარიღების ასარჩევად და მოთხოვნის გასაგზავნად ჩართეთ JavaScript.',
  }[lang];
  const languages = (['ru', 'en', 'ka'] as const).map(language =>
    `<a href="${localizedPath(language)}" hreflang="${language}">${language === 'ka' ? 'GE' : language.toUpperCase()}</a>`
  ).join(' ');
  const pictures = ['kitchen.webp', 'lounge.webp', 'bedroom.webp', 'bunk.webp', 'desk.webp', 'christmas-kitchen.jpg'];
  const photos = pictures.map((image, i) =>
    `<figure><img src="/images/${pictures[i]}" alt="${e(t.photoNames[i])}" loading="lazy" width="480" height="480"><figcaption>${e(t.photoNames[i])}</figcaption></figure>`
  ).join('');
  return `<div class="prerender-page">
    <header><a class="prerender-brand" href="${localizedPath(lang)}">mta <small>BAKURIANI</small></a>
    <nav aria-label="${e(t.space)}"><a href="#space">${e(t.space)}</a><a href="#gallery">${e(t.photos)}</a><a href="#booking">${e(t.dates)}</a><span>${languages}</span></nav></header>
    <main><section class="prerender-hero"><img src="/images/kitchen.webp" alt="${e(t.photoNames[0])}" width="900" height="1600" fetchpriority="high">
    <div><small>${e(t.where)}</small><h1>${e(t.hero1)} <em>${e(t.hero2)}</em></h1><p>${e(t.heroText)}</p><a class="prerender-button" href="#booking">${e(t.choose)}</a></div></section>
    <section id="space"><h2>${e(t.intro1)} ${e(t.intro2)}</h2><h3>${e(t.rentalHeading)}</h3><p>${e(t.intro)}</p><h3>${e(t.sleepingTitle)}</h3><p>${e(t.sleeping)}</p></section>
    <section id="gallery"><h2>${e(t.gallery1)} ${e(t.gallery2)}</h2><p>${e(t.galleryText)}</p><div class="prerender-gallery">${photos}</div></section>
    <section id="booking"><h2>${e(t.booking1)} ${e(t.booking2)}</h2><p>${e(t.bookingText)}</p><p>${e(bookNotice)}</p></section>
    <section id="apartment-3d"><h2>${e(tour.heading)} ${e(tour.headingEm)}</h2><p>${e(tour.intro)}</p></section>
    <section id="location"><h2>${e(t.location1)} ${e(t.location2)}</h2><p>${e(t.locationText)}</p><p>Raymond (Guram) Gogoladze Street 42, Bakuriani, Georgia</p></section>
    </main><footer><p>${e(t.footer)}</p><a href="/privacy">${lang === 'ru' ? 'Конфиденциальность' : lang === 'en' ? 'Privacy' : 'კონფიდენციალურობა'}</a></footer>
    </div>`;
}

export function localizedMetadata(template: string, lang: Lang) {
  const meta = seoCopy[lang];
  const canonical = SITE_ORIGIN + localizedPath(lang);
  const alternateLinks = (['ru', 'en', 'ka'] as const).map(language =>
    `<link rel="alternate" hreflang="${language}" href="${SITE_ORIGIN}${localizedPath(language)}">`
  ).join('') + `<link rel="alternate" hreflang="x-default" href="${SITE_ORIGIN}/">`;
  const locale = { ru: 'ru-RU', en: 'en', ka: 'ka-GE' }[lang];
  const ogLocale = { ru: 'ru_RU', en: 'en_GB', ka: 'ka_GE' }[lang];
  return template.replace(/<html\s+lang="[^"]*">/i, `<html lang="${locale}">`)
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/i, `<meta name="description" content="${escapeHtml(meta.description)}">`)
    .replace(/<meta\s+property="og:title"[^>]*>/i, `<meta property="og:title" content="${escapeHtml(meta.title)}">`)
    .replace(/<meta\s+property="og:description"[^>]*>/i, `<meta property="og:description" content="${escapeHtml(meta.description)}">`)
    .replace(/<meta\s+property="og:url"[^>]*>/i, `<meta property="og:url" content="${canonical}">`)
    .replace(/<meta\s+property="og:locale"[^>]*>/i, `<meta property="og:locale" content="${ogLocale}">`)
    .replace(/<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${canonical}">`)
    .replace(/<link\s+rel="alternate"[^>]*>/gi, '')
    .replace('</head>', alternateLinks + '</head>')
    .replace('<div id="root"></div>', `<div id="root">${prerenderPage(lang)}</div>`);
}
