import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUp, MessageCircle, X, Sparkles } from 'lucide-react';
import type { Lang } from '@/lib/i18n';
import { apiFetch } from '@/lib/firebase-client';
import './assistant-preview.css';

const text = {
  ru: { help:'Помощь', title:'Ваш помощник', sub:'MTA · BAKURIANI', hello:'Здравствуйте! Я помогу разобраться с вопросами о квартире и бронировании.', placeholder:'Спросите о квартире…', send:'Отправить', close:'Закрыть чат', demo:'Тестовый режим · ответы-примеры', chips:['Сколько гостей?','Какие спальные места?','Можно с животными?'], guests:'В квартире могут разместиться до 4 гостей.', beds:'В квартире есть одна двуспальная кровать, две односпальные и раскладной диван.', unknown:'Эту информацию пока нужно уточнить у хозяйки. Я не буду её предполагать.', other:'Извините, я помогаю только с вопросами о квартире MTA в Бакуриани и её аренде.' },
  en: { help:'Help', title:'Your assistant', sub:'MTA · BAKURIANI', hello:'Hello! I can help with questions about the apartment and your stay.', placeholder:'Ask about the apartment…', send:'Send', close:'Close chat', demo:'Preview · example answers', chips:['How many guests?','What beds are there?','Are pets allowed?'], guests:'The apartment accommodates up to 4 guests.', beds:'There is one double bed, two single beds and a sofa bed.', unknown:'Please check this detail with the host; it has not been confirmed yet.', other:'Sorry, I can only help with questions about the MTA apartment in Bakuriani and renting it.' },
  ka: { help:'დახმარება', title:'თქვენი ასისტენტი', sub:'MTA · BAKURIANI', hello:'გამარჯობა! დაგეხმარებით ბინისა და დაჯავშნის შესახებ კითხვებზე.', placeholder:'იკითხეთ ბინის შესახებ…', send:'გაგზავნა', close:'ჩატის დახურვა', demo:'სატესტო რეჟიმი · პასუხების მაგალითები', chips:['რამდენი სტუმარი?','როგორი საწოლებია?','შეიძლება ცხოველები?'], guests:'ბინაში შესაძლებელია 4 სტუმრის განთავსება.', beds:'ბინაში არის ერთი ორადგილიანი საწოლი, ორი ერთადგილიანი საწოლი და გასაშლელი დივანი.', unknown:'ეს ინფორმაცია ჯერ მასპინძელთან უნდა დაზუსტდეს.', other:'უკაცრავად, მე მხოლოდ ბაკურიანში MTA ბინისა და მისი დაჯავშნის შესახებ კითხვებზე ვპასუხობ.' },
};
type Citation = {end:number;url:string;title:string};
type Message = { role:'user'|'assistant'; content:string; citations?:Citation[] };
function renderInline(text:string):React.ReactNode[] {
  const nodes:React.ReactNode[]=[]; const pattern=/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*/g; let last=0; let match:RegExpExecArray|null;
  while((match=pattern.exec(text))){nodes.push(text.slice(last,match.index)); if(match[1]) nodes.push(<a className="assistant-source" key={match.index} href={match[2]} target="_blank" rel="noopener noreferrer">{match[1]}</a>); else nodes.push(<strong key={match.index}>{match[3]}</strong>);last=pattern.lastIndex;} nodes.push(text.slice(last));return nodes;
}
function answerWithCitations(message:Message) {
  const links=(message.citations||[]).filter(c=>Number.isInteger(c.end)&&c.end>=0&&c.end<=message.content.length&&/^https?:\/\//i.test(c.url)).sort((a,b)=>a.end-b.end);
  let at=0; const nodes:React.ReactNode[]=[];
  links.forEach((c,i)=>{nodes.push(<span key={`text${i}`}>{renderInline(message.content.slice(at,c.end))}</span>); nodes.push(<a className="assistant-source" key={i} href={c.url} target="_blank" rel="noopener noreferrer" title={c.title}>[{i+1}]</a>); at=c.end;});
  nodes.push(<span key="tail">{renderInline(message.content.slice(at))}</span>); return nodes;
}
type Placement = 'right' | 'left' | 'calendar' | 'edge';
export default function AssistantPreview({lang,winter=false,calendarHelp,modalOpen}:{
  lang:Lang; winter?:boolean; calendarHelp:HTMLDivElement|null; modalOpen:boolean;
}) {
  const t=text[lang];
  const [placement,setPlacement]=useState<Placement>('edge');
  const [open,setOpen]=useState(false), [value,setValue]=useState(''), [messages,setMessages]=useState<Message[]>([]), [sending,setSending]=useState(false), [error,setError]=useState('');
  const widget=useRef<HTMLDivElement>(null), launch=useRef<HTMLButtonElement>(null);
  const inlineLaunch=useRef<HTMLButtonElement>(null), close=useRef<HTMLButtonElement>(null);
  const opener=useRef<HTMLButtonElement|null>(null), body=useRef<HTMLDivElement>(null);
  const [exitSide,setExitSide]=useState<'left'|'right'|null>(null);
  const previousPlacement=useRef<Placement>('edge');
  const floating=placement==='left'||placement==='right';
  const leaving=!modalOpen && placement==='edge' && !!exitSide;
  const panelOpen=open && !modalOpen;
  useLayoutEffect(()=>{
    const previous=previousPlacement.current;
    previousPlacement.current=placement;
    if (modalOpen || placement!=='edge') {setExitSide(null);return}
    if (previous!=='left' && previous!=='right') return;
    setExitSide(previous);
    const timer=window.setTimeout(()=>setExitSide(null),800);
    return()=>window.clearTimeout(timer);
  },[placement,modalOpen]);
  useEffect(()=>{
    const root=widget.current;
    const button=launch.current;
    const calendar=calendarHelp?.closest('.booking-card');
    if (!root || !button || !calendar) return;
    const footer=[...root.closest('main')!.querySelectorAll('footer a')];
    let frame=0;
    function measure() {
      frame=0;
      const width=document.documentElement.clientWidth, height=window.innerHeight;
      const inset=width<=600 ? 16 : 28;
      const hitArea={w:button!.offsetWidth+6,h:button!.offsetHeight+10};
      const left=inset-3, right=width-inset+3;
      const bottom=height-inset+3, top=bottom-hitArea.h;
      const intersects=(rect:DOMRect,x:number)=>
        rect.top<bottom && rect.bottom>top && rect.left<x+hitArea.w && rect.right>x;
      const nearFooter=footer.some(link=>intersects(link.getBoundingClientRect(),right-hitArea.w));
      if (window.scrollY<=2 || window.scrollY+height>=document.documentElement.scrollHeight-2 || nearFooter) {
        setPlacement('edge');
        return;
      }
      const card=calendar!.getBoundingClientRect();
      if (!intersects(card,right-hitArea.w)) setPlacement('right');
      else setPlacement(intersects(card,left)?'calendar':'left');
    }
    const schedule=()=>{if (!frame) frame=requestAnimationFrame(measure)};
    const observer=new ResizeObserver(schedule);
    observer.observe(calendar);
    observer.observe(button);
    observer.observe(document.documentElement);
    window.addEventListener('scroll',schedule,{passive:true});
    window.addEventListener('resize',schedule);
    schedule();
    return()=>{
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
    };
  },[calendarHelp]);
  useEffect(()=>{if(modalOpen)setOpen(false)},[modalOpen]);
  useEffect(()=>{if(panelOpen)close.current?.focus({preventScroll:true})},[panelOpen]);
  useEffect(()=>{if(panelOpen&&body.current)body.current.scrollTop=body.current.scrollHeight},[messages,panelOpen]);
  function show(button:HTMLButtonElement) {
    opener.current=button;
    setOpen(true);
  }
  function dismiss() {
    setOpen(false);
    const target=opener.current===inlineLaunch.current || !floating ? inlineLaunch : launch;
    target.current?.focus({preventScroll:true});
  }
  async function send(input:string) {
    const q=input.trim(); if(!q || sending)return;
    const next:Message[]=[...messages,{role:'user',content:q}]; setMessages(next); setValue(''); setError(''); setSending(true);
    try {
      const response=await apiFetch('/api/assistant',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({lang,messages:next.slice(-12).map(m=>({role:m.role,content:m.content.slice(0,500)}))})});
      const result=await response.json() as {error?:string; answer?:string; citations?:Citation[]};
      if(!response.ok || !result.answer) throw new Error(result.error || 'server_error');
      const answer=result.answer; setMessages(m=>[...m,{role:'assistant',content:answer,citations:result.citations}]);
    } catch(e) {
      setMessages(messages); setValue(q);
      const missing=e instanceof Error && e.message==='not_configured';
      const limited=e instanceof Error && e.message==='rate_limit';
      setError(({ru:missing?'Помощник временно недоступен.':limited?'Слишком много запросов. Попробуйте позже.':'Не удалось получить ответ. Попробуйте ещё раз.',en:missing?'The assistant is temporarily unavailable.':limited?'Too many requests. Please try later.':'Could not get a response. Please try again.',ka:missing?'ასისტენტი დროებით მიუწვდომელია.':limited?'ძალიან ბევრი მოთხოვნაა. სცადეთ მოგვიანებით.':'პასუხის მიღება ვერ მოხერხდა. სცადეთ ხელახლა.'})[lang]);
    } finally {setSending(false)}
  }
  const widgetVisible=!modalOpen && (floating||panelOpen);
  return <>
  {calendarHelp && createPortal(
    <button ref={inlineLaunch} type="button" className="assistant-inline" aria-expanded={panelOpen} onClick={event=>panelOpen?dismiss():show(event.currentTarget)}>
      <MessageCircle size={17} aria-hidden="true"/>{t.help}
    </button>,calendarHelp
  )}
  <div ref={widget} className={'assistant-widget '+(widgetVisible?'is-visible':leaving?'is-leaving':'')+(placement==='left'||exitSide==='left'?' is-left':'')}
    aria-hidden={!widgetVisible} inert={!widgetVisible}
    onKeyDown={event=>{if(event.key==='Escape'&&panelOpen){event.preventDefault();event.stopPropagation();dismiss()}}}>
    {panelOpen && <section className="assistant-panel" aria-label={t.title}>
      <header className="assistant-header"><span className="assistant-mark"><Sparkles size={19}/></span><div><small>{t.sub}</small><strong>{t.title}</strong></div><button ref={close} className="assistant-close" onClick={dismiss} aria-label={t.close}><X size={19}/></button></header>
      <div ref={body} className="assistant-body" aria-live="polite"><div className="assistant-bubble bot">{t.hello}</div>{messages.length===0 && <div className="assistant-chips">{[...t.chips,({ru:'Что рядом с домом?',en:'What is nearby?',ka:'რა არის ახლოს?'})[lang]].map(c=><button key={c} disabled={sending} onClick={()=>void send(c)}>{c}</button>)}</div>}{messages.map((m,i)=><div key={i} className={'assistant-bubble '+(m.role==='user'?'user':'bot')}>{answerWithCitations(m)}</div>)}{sending&&<div className="assistant-bubble bot">…</div>}{error&&<div className="assistant-error" role="alert">{error}</div>}</div>
      <form className="assistant-compose" onSubmit={e=>{e.preventDefault();void send(value)}}><input value={value} onChange={e=>setValue(e.target.value)} placeholder={t.placeholder} maxLength={500} aria-label={t.placeholder} disabled={sending}/><button aria-label={t.send} disabled={!value.trim()||sending}><ArrowUp size={18}/></button></form><div className="assistant-disclaimer">{t.demo}</div>
    </section>}
    {winter && leaving && !panelOpen && <div className="assistant-snowburst" aria-hidden="true">{Array.from({length:12},(_,i)=><i key={i} style={{'--i':i} as React.CSSProperties}>{i%3===0?'✦':'❄'}</i>)}</div>}
    <button ref={launch} className={'assistant-launch'+((!modalOpen&&(floating||leaving))?'':' is-parked')} tabIndex={floating&&!modalOpen?0:-1}
      onClick={event=>panelOpen?dismiss():show(event.currentTarget)} aria-expanded={panelOpen} aria-label={panelOpen?t.close:t.help}>{panelOpen?<X size={20}/>:<MessageCircle size={20}/>}<span>{t.help}</span></button>
  </div></>;
}
