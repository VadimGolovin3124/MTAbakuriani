import { preview, notice } from '@/lib/preview';
import { houseFromUrl, housePath } from '@/lib/houses';

export default function BetaPrivacy() {
  const url = new URL(location.href);
  const requested = url.searchParams.get('lang');
  const lang = requested === 'en' ? 'en' : requested === 'ka' ? 'ka' : 'ru';
  const t = ({
    ru: { title:'Данные в локальной бете', back:'К дому', data:'Используйте вымышленные имя и номер. Тестовые заявки и настройки хранятся на этом компьютере.', service:'Вход выполняется через Google и отдельный тестовый проект Firebase. При подключении Telegram данные заявки передаются в чат хозяйки.' },
    en: { title:'Data in the local beta', back:'Back to the home', data:'Use a fictional name and phone number. Test requests and settings stay on this computer.', service:'Sign-in uses Google and a separate Firebase test project. When Telegram is connected, request details go to the host chat.' },
    ka: { title:'მონაცემები ლოკალურ ბეტაში', back:'სახლთან დაბრუნება', data:'გამოიყენეთ გამოგონილი სახელი და ნომერი. სატესტო განაცხადები და პარამეტრები ამ კომპიუტერზე ინახება.', service:'შესვლა ხდება Google-ით და Firebase-ის ცალკეული სატესტო პროექტით. Telegram-ის ჩართვისას განაცხადი იგზავნება მასპინძლის ჩატში.' },
  })[lang];
  return <main className="profile-page" lang={lang}>
    <a href={housePath(lang, houseFromUrl(url))}>← {t.back}</a>
    {preview ? <><h1>{{ru:'Конфиденциальность',en:'Privacy',ka:'კონფიდენციალურობა'}[lang]}</h1><p>{notice[lang]}</p><p>{{ru:'Выбор языка сохраняется в браузере. Страницы обслуживает GitHub Pages.',en:'Your browser stores your language preference. Hosted by GitHub Pages.',ka:'ენა ინახება ბრაუზერში. საიტი განთავსებულია GitHub Pages-ზე.'}[lang]}</p></> : <><h1>{t.title}</h1><p>{t.data}</p><p>{t.service}</p></>}
  </main>;
}
