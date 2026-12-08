import type { Lang } from './i18n';

export const houses = ['les', 'el'] as const;
export type HouseId = typeof houses[number];
export const isHouse = (value: unknown): value is HouseId => value === 'les' || value === 'el';

export const houseNames = {
  les: { ru: 'Лес', en: 'Forest', ka: 'ტყე' },
  el: { ru: 'Ель', en: 'Fir', ka: 'ნაძვი' },
};

export const houseDefaults = {
  les: { name: 'Лес', nightlyPriceUsd: 400, area: 105, maxGuests: 0, beds: '', contact: '', address: '', calendarReady: true },
  el: { name: 'Ель', nightlyPriceUsd: 150, area: 55, maxGuests: 5, beds: '', contact: '+972 54-792-7001',
    address: 'Raymond (Guram) Gogoladze Street 42, Bakuriani, Georgia', calendarReady: true },
};

export const houseWords = {
  ru: {
    switchHouse: 'Все дома', choose: 'Выбрать дом', identify: 'Два дома в Бакуриани', setting: 'Настройки дома',
    caption: 'Визуализация фасада', area: 'Площадь', beds: 'Спальные места', capacity: 'Вместимость',
    unknown: 'Уточняется', estimate: 'По чертежу', night: 'за ночь', forest: 'Два этажа среди сосен', fir: 'Тихий уголок среди елей',
    forestIntro: 'Камин и общая гостиная на первом этаже. Наверху — четыре спальные зоны и две ванные комнаты по проекту.',
    forestHero: 'Двухэтажный дом с гостиной, камином и четырьмя спальными зонами по проекту.',
    forestFeatures: ['Два этажа', '4 спальные зоны', 'Камин'],
    forestBeds: 'Четыре спальные зоны по проекту. Кровати уточняются.',
    firBeds: 'Двуспальная, две односпальные и раскладной диван',
    gallery: 'Здесь появятся фотографии интерьера «Леса». Пока можно посмотреть планировку в 3D.',
    galleryTitle: 'Интерьер «Леса»', addressPending: 'Адрес уточняется', locate: 'Открыть на карте',
    guestNotice: 'Даты можно посмотреть. Приём заявок откроется после уточнения вместимости.',
    demoLogin: 'Войти тестовым гостем', demoHost: 'Войти тестовой хозяйкой', demo: 'Локальная бета',
    bedsHint: 'Например, две двуспальные кровати', homeSelect: 'Другой дом', tourNote: 'Модель по чертежам',
  },
  en: {
    switchHouse: 'All homes', choose: 'Choose this home', identify: 'Two homes in Bakuriani', setting: 'Home settings',
    caption: 'Exterior concept', area: 'Floor area', beds: 'Sleeping arrangements', capacity: 'Capacity',
    unknown: 'To be confirmed', estimate: 'Plan estimate', night: 'per night', forest: 'Two floors among the pines', fir: 'A quiet spot among the firs',
    forestIntro: 'A fireplace and shared living room downstairs. The upper floor has four sleeping areas and two bathrooms in the plans.',
    forestHero: 'A two-storey home with a living room, a fireplace and four planned sleeping areas.',
    forestFeatures: ['Two floors', '4 sleeping areas', 'Fireplace'],
    forestBeds: 'Four sleeping areas in the plans. Beds to be confirmed.',
    firBeds: 'One double, two singles and a sofa bed',
    gallery: 'Photos of Forest will appear here. You can already explore the floor plan in 3D.',
    galleryTitle: 'Inside Forest', addressPending: 'Address to be confirmed', locate: 'Open in maps',
    guestNotice: 'You can browse dates. Requests will open once capacity is confirmed.',
    demoLogin: 'Continue as test guest', demoHost: 'Continue as test host', demo: 'Local beta',
    bedsHint: 'For example, two double beds', homeSelect: 'Other home', tourNote: 'Model based on floor plans',
  },
  ka: {
    switchHouse: 'ყველა სახლი', choose: 'ამ სახლის არჩევა', identify: 'ორი სახლი ბაკურიანში', setting: 'სახლის პარამეტრები',
    caption: 'ფასადის ვიზუალიზაცია', area: 'ფართობი', beds: 'საძილე ადგილები', capacity: 'ტევადობა',
    unknown: 'დასაზუსტებელია', estimate: 'ნახაზის მიხედვით', night: 'ღამეში', forest: 'ორსართულიანი სახლი ფიჭვებს შორის', fir: 'მყუდრო სახლი ნაძვებს შორის',
    forestIntro: 'პირველ სართულზე ბუხარი და მისაღებია. პროექტით ზედა სართულზე ოთხი საძილე ზონა და ორი სააბაზანოა.',
    forestHero: 'ორსართულიანი სახლი მისაღებით, ბუხრით და პროექტით გათვალისწინებული ოთხი საძილე ზონით.',
    forestFeatures: ['ორი სართული', '4 საძილე ზონა', 'ბუხარი'],
    forestBeds: 'პროექტით ოთხი საძილე ზონაა. საწოლები დასაზუსტებელია.',
    firBeds: 'ერთი ორადგილიანი, ორი ერთადგილიანი და გასაშლელი დივანი',
    gallery: 'აქ ტყის სახლის ფოტოები გამოჩნდება. გეგმას უკვე შეგიძლიათ 3D-ში გაეცნოთ.',
    galleryTitle: 'ტყის სახლის ინტერიერი', addressPending: 'მისამართი დასაზუსტებელია', locate: 'რუკაზე გახსნა',
    guestNotice: 'თარიღების ნახვა შესაძლებელია. განაცხადები ტევადობის დაზუსტების შემდეგ გაიხსნება.',
    demoLogin: 'შესვლა სატესტო სტუმრად', demoHost: 'შესვლა სატესტო მასპინძლად', demo: 'ლოკალური ბეტა',
    bedsHint: 'მაგალითად, ორი ორადგილიანი საწოლი', homeSelect: 'სხვა სახლი', tourNote: 'ნახაზების მიხედვით აგებული მოდელი',
  },
} as const;

export function selectorPath(lang: Lang) {
  const base = import.meta.env.BASE_URL;
  return lang === 'ru' ? base : `${base}${lang}/`;
}

export function exterior(house: HouseId, winter: boolean, format: 'wide' | 'portrait' = 'wide') {
  return `${import.meta.env.BASE_URL}exteriors/${house}-${winter ? 'winter' : 'summer'}-${format}.webp`;
}

export const themeCacheKey = 'mta-two-homes-winter';
export const cachedTheme = () => localStorage.getItem(themeCacheKey) !== 'off';
export const cacheTheme = (winter: boolean) => localStorage.setItem(themeCacheKey, winter ? 'on' : 'off');

export function housePath(lang: Lang, house: HouseId) {
  return `${selectorPath(lang)}${house}/`;
}

export function houseFromUrl(url: URL): HouseId {
  const parts = url.pathname.split('/').filter(Boolean);
  const last = parts.at(-1);
  if (isHouse(last)) return last;
  const selected = url.searchParams.get('house');
  return isHouse(selected) ? selected : 'el';
}
