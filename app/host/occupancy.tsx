'use client';
import {useMemo,useState} from 'react';
import type {Lang} from '@/lib/i18n';
import {houseNames,type HouseId} from '@/lib/houses';

export type Night={date:string;status:string;id:string;house:HouseId};
const labels={
  ru:{el:'Ель',les:'Лес',previous:'Назад',next:'Вперёд',legend:'Занято'},
  en:{el:'Fir',les:'Forest',previous:'Previous',next:'Next',legend:'Occupied'},
  ka:{el:'ნაძვი',les:'ტყე',previous:'წინა',next:'შემდეგი',legend:'დაკავებულია'},
};
const locale={ru:'ru-RU',en:'en-GB',ka:'ka-GE'} as const;
export default function Occupancy({nights,lang,today}:{nights:Night[];lang:Lang;today:string}) {
  const [offset,setOffset]=useState(0);
  const [year,month]=useMemo(()=>{
    const date=new Date(today+'T12:00:00');
    date.setDate(1);
    date.setMonth(date.getMonth()+offset);
    return [date.getFullYear(),date.getMonth()];
  },[today,offset]);
  const first=new Date(year,month,1);
  const start=(first.getDay()+6)%7;
  const days=new Date(year,month+1,0).getDate();
  const byDate=new Map<string,Night[]>();
  for(const night of nights){const group=byDate.get(night.date)||[];group.push(night);byDate.set(night.date,group);}
  const heading=new Intl.DateTimeFormat(locale[lang],{month:'long',year:'numeric'}).format(first);
  const weekdays=Array.from({length:7},(_,i)=>new Intl.DateTimeFormat(locale[lang],{weekday:'short'}).format(new Date(2026,0,5+i)));
  return <section className="shared-occupancy" aria-label={lang==='ru'?'Календарь двух домов':lang==='en'?'Calendar for both homes':'ორივე სახლის კალენდარი'}>
    <div className="shared-occupancy-heading">
      <button type="button" className="text-button" aria-label={labels[lang].previous} onClick={()=>setOffset(offset-1)}>←</button>
      <h3>{heading}</h3>
      <button type="button" className="text-button" aria-label={labels[lang].next} onClick={()=>setOffset(offset+1)}>→</button>
    </div>
    <div className="shared-occupancy-grid" role="grid">
      {weekdays.map((name,i)=><span className="occupancy-weekday" role="columnheader" key={i}>{name}</span>)}
      {Array.from({length:42},(_,i)=>{
        const n=i-start+1;
        if(n<1||n>days)return <span className="occupancy-empty" role="gridcell" key={i}/>;
        const key=year+'-'+String(month+1).padStart(2,'0')+'-'+String(n).padStart(2,'0');
        const marks=byDate.get(key)||[];
        const homes=[...new Set(marks.map(mark=>mark.house))];
        const title=homes.map(home=>houseNames[home][lang]).join(' + ');
        return <span className="occupancy-day" role="gridcell" aria-label={n+(title?' · '+title:'')} title={title||undefined} key={i}>
          {n}<span className="occupancy-marks">{homes.map(home=><i key={home} className={'occupancy-mark '+home} aria-label={labels[lang][home]}/>)}</span>
        </span>;
      })}
    </div>
    <div className="occupancy-legend">{(['el','les'] as const).map(home=><span key={home}><i className={'occupancy-mark '+home}/>{labels[lang][home]}</span>)}<span className="occupancy-note">{labels[lang].legend}</span></div>
  </section>;
}
