import type { Lang } from './i18n';

export const houses = ['les', 'el'] as const;
export type HouseId = typeof houses[number];
export const isHouse = (value: unknown): value is HouseId => value === 'les' || value === 'el';

export const houseNames = {
  les: { ru: 'Лес', en: 'Forest', ka: 'ტყე' },
  el: { ru: 'Ель', en: 'Fir', ka: 'ნაძვი' },
};

const complexAddress = 'Raymond (Guram) Gogoladze Street 42, Bakuriani, Georgia';
export const houseDefaults = {
  les: { name: 'Лес', nightlyPriceGel: 1000, area: 105, maxGuests: 8, beds: '', contact: '+972 54-792-7001', address: complexAddress, calendarReady: true },
  el: { name: 'Ель', nightlyPriceGel: 400, area: 55, maxGuests: 5, beds: '', contact: '+972 54-792-7001',
    address: complexAddress, calendarReady: true },
};

export const houseWords = {
  ru: {
    switchHouse: 'Все дома', choose: 'Выбрать дом', identify: 'Таунхаусы в Бакуриани', setting: 'Настройки дома',
    caption: 'Проектная визуализация комплекса. Фактический вид может отличаться.' , area: 'Площадь', beds: 'Спальные места', capacity: 'Вместимость',
    unknown: 'Уточняется', estimate: 'По чертежу', night: 'за ночь', forest: 'Две объединённые секции с единой террасой', fir: 'Одна двухэтажная секция',
    forestIntro: 'На первом этаже — гостиная и кухня. Из дома можно выйти на террасу и в собственный дворик.',
    neighbours: 'Если смотреть на фасад, «Лес» слева, а «Ель» сразу справа. У домов общая стена.',
    forestFeatures: ['Свой дворик','Подземная парковка','Терраса'],
    forestBeds: '1 двуспальная и 6 односпальных кроватей',
    firBeds: 'Двуспальная, две односпальные и раскладной диван',
    gallery: 'Фотографии отретушированы, чтобы убрать людей и надписи.',
    galleryTitle: 'Интерьер «Леса»', addressPending: 'Адрес уточняется', locate: 'Открыть на карте',
    guestNotice: 'Даты можно посмотреть. Приём заявок откроется после уточнения вместимости.',
    demoLogin: 'Войти через Google', demoHost: 'Войти через Google', demo: 'Локальная бета',
    bedsHint: 'Например, две двуспальные кровати', homeSelect: 'Другой дом', tourNote: 'Модель по чертежам',
  },
  en: {
    switchHouse: 'All homes', choose: 'Choose this home', identify: 'Townhouses in Bakuriani', setting: 'Home settings',
    caption: 'Project rendering. The actual complex may look different.', area: 'Floor area', beds: 'Sleeping arrangements', capacity: 'Capacity',
    unknown: 'To be confirmed', estimate: 'Plan estimate', night: 'per night', forest: 'Two joined sections with one continuous terrace', fir: 'One two-storey section',
    forestIntro: 'The ground floor has a living room and kitchen, with access to a terrace and private yard.',
    neighbours: 'Facing the building, Forest is on the left and Fir immediately to its right. The two homes share a wall.',
    forestFeatures: ['Private yard','Underground parking','Terrace'],
    forestBeds: '1 double bed and 6 single beds',
    firBeds: 'One double, two singles and a sofa bed',
    gallery: 'Photos retouched to remove people and text.',
    galleryTitle: 'Inside Forest', addressPending: 'Address to be confirmed', locate: 'Open in maps',
    guestNotice: 'You can browse dates. Requests will open once capacity is confirmed.',
    demoLogin: 'Sign in with Google', demoHost: 'Sign in with Google', demo: 'Local beta',
    bedsHint: 'For example, two double beds', homeSelect: 'Other home', tourNote: 'Model based on floor plans',
  },
  ka: {
    switchHouse: 'ყველა სახლი', choose: 'ამ სახლის არჩევა', identify: 'თაუნჰაუსები ბაკურიანში', setting: 'სახლის პარამეტრები',
    caption: 'კომპლექსის ვიზუალიზაცია. რეალური იერსახე შესაძლოა განსხვავდებოდეს.', area: 'ფართობი', beds: 'საძილე ადგილები', capacity: 'ტევადობა',
    unknown: 'დასაზუსტებელია', estimate: 'ნახაზის მიხედვით', night: 'ღამეში', forest: 'ორი გაერთიანებული სექცია ერთი ტერასით', fir: 'ერთი ორსართულიანი სექცია',
    forestIntro: 'პირველ სართულზე მისაღები ოთახი და სამზარეულოა. სახლიდან ტერასასა და საკუთარ ეზოში გახვალთ.',
    neighbours: 'ფასადის მხრიდან „ტყე“ მარცხნივაა, „ნაძვი“ კი მის მარჯვნივ. სახლებს საერთო კედელი აქვთ.',
    forestFeatures: ['საკუთარი ეზო','მიწისქვეშა პარკინგი','ტერასა'],
    forestBeds: '1 ორადგილიანი და 6 ერთადგილიანი საწოლი',
    firBeds: 'ერთი ორადგილიანი, ორი ერთადგილიანი და გასაშლელი დივანი',
    gallery: 'ფოტოებიდან ადამიანები და წარწერები რეტუშითაა ამოღებული.',
    galleryTitle: 'ტყის სახლის ინტერიერი', addressPending: 'მისამართი დასაზუსტებელია', locate: 'რუკაზე გახსნა',
    guestNotice: 'თარიღების ნახვა შესაძლებელია. განაცხადები ტევადობის დაზუსტების შემდეგ გაიხსნება.',
    demoLogin: 'Google-ით შესვლა', demoHost: 'Google-ით შესვლა', demo: 'ლოკალური ბეტა',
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

