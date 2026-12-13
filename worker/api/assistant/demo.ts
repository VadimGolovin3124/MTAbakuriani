import { houseNames, houseWords } from '../../../lib/houses';
import { requestContext } from '../../lib/context';
import { todayInGeorgia, stayNights } from '../../lib/dates';
import { db, json, payload, sameOrigin, settings } from '../../lib/server';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: 'forbidden' }, 403);
  const { lang, messages } = await payload(req);
  const locale = lang === 'ka' ? 'ka' : lang === 'en' ? 'en' : 'ru';
  const terms = houseWords[locale];
  const house = requestContext.getStore()!.house;
  const info = await settings();
  const name = houseNames[house][locale];
  const question = String(messages?.at?.(-1)?.content ?? '').toLowerCase();
  const dates = question.match(/\d{4}-\d{2}-\d{2}/g) ?? [];
  let answer = {
    ru: 'Я отвечаю на вопросы о доме, цене, спальных местах и свободных датах.',
    en: 'I can help with the home, nightly rate, sleeping arrangements and availability.',
    ka: 'დაგეხმარებით სახლის, ფასის, საძილე ადგილებისა და თავისუფალი თარიღების შესახებ.',
  }[locale];
  if (dates.length === 2) {
    try {
      const nights = stayNights(dates[0], dates[1], todayInGeorgia());
      const busy = await db().prepare('SELECT date FROM nights WHERE date>=? AND date<? LIMIT 1')
        .bind(nights[0], dates[1]).first();
      answer = `${name} · ${dates.join(' → ')} · ${busy ? {ru:'занято',en:'unavailable',ka:'დაკავებულია'}[locale] : {ru:'свободно',en:'available',ka:'თავისუფალია'}[locale]}`;
    } catch {
      answer = {ru:'Проверьте даты заезда и выезда.',en:'Check the arrival and departure dates.',ka:'შეამოწმეთ შესვლისა და გასვლის თარიღები.'}[locale];
    }
  } else if (/price|cost|цен|стоим|ფას/.test(question)) answer = `${name} · ${info.nightlyPriceGel} ₾ ${terms.night}`;
  else if (house === 'les' && /двор|парков|террас|удобств|yard|parking|terrace|amenities|ეზო|პარკინგ|ტერას/.test(question)) answer = terms.forestFeatures.join(' · ');
  else if (/beds?|sleep|кроват|спаль|საწოლ|საძილ/.test(question)) answer = info.beds || (house === 'les' ? terms.forestBeds : terms.firBeds);
  else if (/guests?|capacity|гост|человек|სტუმ|ტევად/.test(question)) answer = `${terms.capacity} · ${info.maxGuests || terms.unknown}`;
  else if (/address|адрес|მისამართ/.test(question)) answer = info.address || terms.addressPending;
  else if (/date|availab|дат|свобод|თარიღ/.test(question)) answer = {
    ru: 'Напишите даты заезда и выезда в формате ГГГГ-ММ-ДД, и я проверю календарь.',
    en: 'Enter check-in and check-out dates as YYYY-MM-DD and I’ll check the calendar.',
    ka: 'მიუთითეთ შესვლისა და გასვლის თარიღები ფორმატით YYYY-MM-DD.',
  }[locale];
  return json({ answer, citations: [] });
}
