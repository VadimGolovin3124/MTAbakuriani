import type { Lang } from './i18n';

export const SITE_ORIGIN = 'https://bakurianimta.web.app';

export const seoCopy: Record<Lang, { title: string; description: string }> = {
  ru: {
    title: 'Аренда квартиры в Бакуриани | Mta',
    description: 'Аренда квартиры в Бакуриани: фотографии, 3D-тур и календарь свободных дат. Узнайте стоимость за ночь и отправьте заявку хозяйке без онлайн-оплаты.',
  },
  en: {
    title: 'Bakuriani apartment rental | Mta',
    description: 'Check available dates and the nightly rate for the Mta apartment in Bakuriani. Send a booking request with no online payment.',
  },
  ka: {
    title: 'ბინის ქირაობა ბაკურიანში | Mta',
    description: 'შეამოწმეთ თავისუფალი თარიღები და ღამის ფასი ბაკურიანში. გაგზავნეთ ჯავშნის მოთხოვნა ონლაინ გადახდის გარეშე.',
  },
};

export const localizedPath = (lang: Lang) => (lang === 'ru' ? '/' : `/${lang}/`);

export function languageFromPath(pathname: string): Lang {
  const base = import.meta.env?.BASE_URL;
  if (base && pathname.startsWith(base)) pathname = '/' + pathname.slice(base.length);
  if (pathname === '/en' || pathname.startsWith('/en/')) return 'en';
  if (pathname === '/ka' || pathname.startsWith('/ka/')) return 'ka';
  return 'ru';
}

const htmlLang: Record<Lang, string> = { ru: 'ru-RU', en: 'en', ka: 'ka-GE' };
const ogLocale: Record<Lang, string> = { ru: 'ru_RU', en: 'en_GB', ka: 'ka_GE' };

function setMeta(selector: string, attribute: 'name' | 'property', key: string, value: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = value;
}

function setLink(rel: string, href: string, hreflang?: string) {
  const selector = hreflang
    ? `link[rel="${rel}"][hreflang="${hreflang}"]`
    : `link[rel="${rel}"]`;
  let element = document.head.querySelector<HTMLLinkElement>(selector);
  if (!element) {
    element = document.createElement('link');
    element.rel = rel;
    if (hreflang) element.hreflang = hreflang;
    document.head.appendChild(element);
  }
  element.href = href;
}

export function updateSeoMetadata(lang: Lang, _nightlyPriceGel?: number) {
  const copy = seoCopy[lang];
  const title = copy.title;
  const description = copy.description;
  const pageUrl = `${SITE_ORIGIN}${localizedPath(lang)}`;

  document.documentElement.lang = htmlLang[lang];
  document.title = title;
  setMeta('meta[name="description"]', 'name', 'description', description);
  setMeta('meta[name="robots"]', 'name', 'robots', 'max-image-preview:large');
  setMeta('meta[property="og:type"]', 'property', 'og:type', 'website');
  setMeta('meta[property="og:site_name"]', 'property', 'og:site_name', 'Mta · Bakuriani');
  setMeta('meta[property="og:title"]', 'property', 'og:title', title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', description);
  setMeta('meta[property="og:url"]', 'property', 'og:url', pageUrl);
  setMeta('meta[property="og:image"]', 'property', 'og:image', `${SITE_ORIGIN}/images/lounge.jpg`);
  setMeta('meta[property="og:locale"]', 'property', 'og:locale', ogLocale[lang]);
  setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
  setLink('canonical', pageUrl);

  const languageUrls: Record<Lang, string> = {
    ru: SITE_ORIGIN,
    en: `${SITE_ORIGIN}/en/`,
    ka: `${SITE_ORIGIN}/ka/`,
  };
  for (const alternate of Object.keys(languageUrls) as Lang[]) {
    setLink('alternate', languageUrls[alternate], alternate);
  }
  setLink('alternate', SITE_ORIGIN, 'x-default');
}
