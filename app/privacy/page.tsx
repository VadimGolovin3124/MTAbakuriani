import { houseFromUrl, housePath } from '@/lib/houses';

export default function BetaPrivacy() {
  const url = new URL(location.href);
  const requested = url.searchParams.get('lang');
  const lang = requested === 'en' ? 'en' : requested === 'ka' ? 'ka' : 'ru';
  const t = ({
    ru: { title:'Данные в локальной бете', back:'К дому', data:'Используйте вымышленные имя и номер. Тестовые заявки и настройки хранятся на этом компьютере.', service:'Вход, уведомления и ответы помощника работают локально.' },
    en: { title:'Data in the local beta', back:'Back to the home', data:'Use a fictional name and phone number. Test requests and settings stay on this computer.', service:'Sign-in, notifications and assistant replies run locally.' },
    ka: { title:'მონაცემები ლოკალურ ბეტაში', back:'სახლთან დაბრუნება', data:'გამოიყენეთ გამოგონილი სახელი და ნომერი. სატესტო განაცხადები და პარამეტრები ამ კომპიუტერზე ინახება.', service:'შესვლა, შეტყობინებები და ასისტენტის პასუხები ლოკალურად მუშაობს.' },
  })[lang];
  return <main className="profile-page" lang={lang}>
    <a href={housePath(lang, houseFromUrl(url))}>← {t.back}</a>
    <h1>{t.title}</h1><p>{t.data}</p><p>{t.service}</p>
  </main>;
}
