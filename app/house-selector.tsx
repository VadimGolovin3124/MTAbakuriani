import { RowLighting } from './row-lighting';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BedDouble, Mountain, Map as PlanIcon, TreePine, Trees, Snowflake, Users, Ruler } from 'lucide-react';
import { apiFetch } from '@/lib/firebase-client';
import type { Lang } from '@/lib/i18n';
import { cachedTheme, cacheTheme, houses, houseDefaults, houseNames, housePath, houseWords, isHouse, selectorPath, themeCacheKey, type HouseId } from '@/lib/houses';
import { WorldAtmosphere, WorldLife } from './world-scene';
import './complex.css';
import './house-selector.css';
import './panorama.css';

type HouseSettings = { area: number; beds: string; maxGuests: number; nightlyPriceGel: number };
type CameraTurn = { from: HouseId; to: HouseId; direction: 'right' | 'left' };
const turnDuration = 1720;
const revealProgress = .80;
const cameraPose = (id: HouseId) => id === 'les' ? 'translateX(-34.6%)' : 'translateX(-57.8%)';

export default function HouseSelector({ lang }: { lang: Lang }) {
  const selected = new URLSearchParams(location.search).get('house');
  const [house, setHouse] = useState<HouseId>(isHouse(selected) ? selected : 'les');
  const [winter, setWinter] = useState(cachedTheme);
  const [motion, setMotion] = useState<CameraTurn | null>(null);
  const [paused, setPaused] = useState(document.hidden);
  const [settings, setSettings] = useState<Partial<Record<HouseId, HouseSettings>>>({});
  const swipe = useRef<{x:number;y:number} | null>(null);
  const map = useRef<HTMLDialogElement>(null);
  const panorama = useRef<HTMLDivElement>(null);
  const turnRow = useRef<HTMLDivElement>(null);
  const turnButton = useRef<HTMLButtonElement>(null);
  const restoreArrowFocus = useRef(false);
  const currentHouse = useRef(house);
  const pendingTurn = useRef<CameraTurn | null>(null);
  const scene = motion?.from ?? house;
  const destination = motion?.to ?? (house === 'les' ? 'el' : 'les');
  const t = houseWords[lang];
  const name = houseNames[house][lang];
  const model = settings[house] ?? houseDefaults[house];

  useEffect(() => {
    let active = true;
    function refresh() {
      void Promise.allSettled(houses.map(async (id) => {
        const response = await apiFetch('/api/availability', {}, id);
        if (!response.ok) throw Error('availability');
        const { settings } = await response.json() as { settings: HouseSettings & { winterTheme: boolean } };
        return { id, settings };
      })).then(results => {
        if (!active) return;
        for (const result of results) {
          if (result.status !== 'fulfilled') continue;
          const { id, settings } = result.value;
          setSettings(prev => ({ ...prev, [id]: settings }));
          setWinter(settings.winterTheme);
          cacheTheme(settings.winterTheme);
        }
      });
    }
    refresh();
    window.addEventListener('focus', refresh);
    const themeChange = (event: StorageEvent) => {
      if (event.key === themeCacheKey) refresh();
    };
    window.addEventListener('storage', themeChange);
    const timer = window.setInterval(refresh, 30_000);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('storage', themeChange);
    };
  }, []);

  useEffect(() => {
    document.title = `Mta Bakuriani · ${t.identify}`;
    document.documentElement.lang = lang;
  }, [lang, t.identify]);

  const reveal = useCallback((next: HouseId) => {
    currentHouse.current = next;
    setHouse(next);
    const url = new URL(location.href);
    url.searchParams.set('house', next);
    history.replaceState(null, '', url);
  }, []);

  const settle = useCallback(() => {
    const current = pendingTurn.current;
    if (!current) return;
    pendingTurn.current = null;
    reveal(current.to);
    setMotion(null);
  }, [reveal]);

  const turn = useCallback((keyboard: boolean) => {
    if (pendingTurn.current) return;
    const from = currentHouse.current;
    const next = from === 'les' ? 'el' : 'les';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      reveal(next);
      if (keyboard) turnButton.current?.focus({ preventScroll: true });
      return;
    }
    restoreArrowFocus.current = keyboard;
    if (keyboard) turnRow.current?.focus({ preventScroll: true });
    const current: CameraTurn = { from, to: next, direction: from === 'les' ? 'right' : 'left' };
    pendingTurn.current = current;
    setMotion(current);
  }, [reveal]);

  useLayoutEffect(() => {
    if (motion || !restoreArrowFocus.current) return;
    restoreArrowFocus.current = false;
    if (document.activeElement === turnRow.current) turnButton.current?.focus({ preventScroll: true });
  }, [motion]);

  useLayoutEffect(() => {
    if (!motion || pendingTurn.current !== motion) return;
    const element = panorama.current;
    if (!element?.animate) { settle(); return; }
    const animation = element.animate(
      [{ transform: cameraPose(motion.from) }, { transform: cameraPose(motion.to) }],
      { duration: turnDuration, easing: 'cubic-bezier(.38,.01,.22,1)', fill: 'both' },
    );
    let frame = 0;
    const destination = motion.to;
    let revealed = false;
    function updateView() {
      if (pendingTurn.current !== motion) return;
      const progress = animation.effect?.getComputedTiming().progress ?? 0;
      if (!revealed && progress >= revealProgress) {
        revealed = true;
        reveal(destination);
      }
      frame = requestAnimationFrame(updateView);
    }
    frame = requestAnimationFrame(updateView);
    void animation.finished.then(() => {
      if (pendingTurn.current === motion) settle();
    }).catch(() => {});
    return () => { cancelAnimationFrame(frame); animation.cancel(); };
  }, [motion, reveal, settle]);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const onPreference = () => { if (media.matches) settle(); };
    const onVisibility = () => {
      setPaused(document.hidden);
      if (document.hidden) settle();
    };
    media.addEventListener('change', onPreference);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      media.removeEventListener('change', onPreference);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [settle]);

  useEffect(() => {
    function key(event: KeyboardEvent) {
      if (map.current?.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
      if (event.target instanceof HTMLElement && !event.target.closest('.world-turn') &&
        event.target.closest('a,button,input,select,textarea,[contenteditable]')) return;
      const facing = currentHouse.current;
      if ((facing === 'les' && event.key === 'ArrowRight') || (facing === 'el' && event.key === 'ArrowLeft')) {
        event.preventDefault();
        turn(true);
      }
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [turn]);

  function chooseOnMap(id: HouseId) {
    map.current?.close();
    if (id !== house) turn(false);
  }
  const planLabel = {ru:'На плане', en:'Site plan', ka:'გეგმაზე'}[lang];
  return (
    <main
      className={`houses-world ${winter ? 'world-winter' : ''} ${lang === 'ka' ? 'lang-ka' : ''}`}
      data-house={motion?.to ?? house}
      onTouchStart={e=>{swipe.current=e.touches.length===1 && !map.current?.open ? {x:e.touches[0].clientX,y:e.touches[0].clientY} : null}}
      onTouchEnd={e=>{
        if(swipe.current===null)return;
        const delta=e.changedTouches[0].clientX-swipe.current.x;
        const vertical=Math.abs(e.changedTouches[0].clientY-swipe.current.y);
        swipe.current=null;
        if(Math.abs(delta)>vertical*1.6 && (house==='les'?delta< -55:delta>55)) turn(false);
      }}
      data-turn={motion?.direction}
      data-revealed={!!motion && house === motion.to}
      data-scene-paused={paused}
    >
      <div className="world-camera" aria-hidden="true">
        <div className="row-dolly">
          <div className="row-film" ref={panorama} style={{transform:cameraPose(house)}}>
            <div className="facade-view">
            <img src={import.meta.env.BASE_URL+'exteriors/row-'+(winter?'winter':'summer')+'.png'} alt="" fetchPriority="high" />
            <RowLighting winter={winter} active={motion?.to ?? house}/>
            <WorldLife winter={winter}/>
            <div className={'row-focus '+house}/>
            <div className="hearth-glow" />
            </div>
          </div>
        </div>
      </div>
      <WorldAtmosphere winter={winter} />
      <div className="world-vignette" aria-hidden="true" />
      <header className="world-head">
        <a className="world-brand" href={selectorPath(lang)}><Mountain size={25} strokeWidth={1.3}/><span>mta <small>BAKURIANI</small></span></a>
        <nav className="house-rail" aria-label={t.switchHouse}>
          {houses.map(id=><button key={id} type="button" aria-pressed={house===id} onClick={()=>{if(id!==house) turn(false)}}>
            {id==='el'?<TreePine/>:<Trees/>}{houseNames[id][lang]}
          </button>)}
        </nav>
        <button className="plan-open" disabled={!!motion} onClick={()=>map.current?.showModal()}><PlanIcon size={17}/>{planLabel}</button>
        <div className="world-langs" aria-label="Language / Язык / ენა">
          {(['ru', 'en', 'ka'] as const).map(id => <a href={`${selectorPath(id)}?house=${house}`} aria-current={id === lang ? 'page' : undefined} key={id}>{id === 'ka' ? 'GE' : id.toUpperCase()}</a>)}
        </div>
      </header>
      <div className="world-turn-row" ref={turnRow} tabIndex={-1}>
        <button
          ref={turnButton}
          className={`world-turn ${scene === 'les' ? 'turn-right' : 'turn-left'}`}
          type="button" onClick={event => turn(event.detail === 0)}
          disabled={!!motion} aria-hidden={!!motion}
          aria-label={`${t.homeSelect} · ${houseNames[destination][lang]}`}
        >
          {scene === 'les' ? <ArrowRight size={21} /> : <ArrowLeft size={21} />}
          <span>{houseNames[destination][lang]}</span>
        </button>
      </div>

      <section className="world-info" aria-live="polite">
        <div className="world-title" key={house}>
          <p>{winter && <Snowflake size={15} />}{t.identify}</p>
          <h1>{name}</h1>
          <span>{house === 'les' ? t.forest : t.fir}</span>
        </div>
      </section>
      <div className="stay-strip">
        <dl className="world-facts">
          <div><dt><Ruler size={15} />{t.area}</dt><dd>{model.area} m²</dd></div>
          <div><dt><Users size={15} />{t.capacity}</dt><dd>{model.maxGuests || t.unknown}</dd></div>
          <div className="world-beds"><dt><BedDouble size={15} />{t.beds}</dt><dd>{model.beds || (house === 'les' ? t.forestBeds : t.firBeds)}</dd></div>
        </dl>
      <div className="world-action">
        <a className="world-choose" href={housePath(lang, house)} aria-disabled={!!motion} tabIndex={motion ? -1 : undefined}
          onClick={event => { if (pendingTurn.current) event.preventDefault(); }}>{t.choose}<ArrowUpRight size={18}/></a>
        <span><strong>{model.nightlyPriceGel} ₾</strong>{t.night}</span>
      </div>
      </div>
      <dialog ref={map} className="estate site-plan" aria-label={planLabel} onClick={e=>{if(e.target===map.current) map.current?.close()}}>
        <button type="button" className="plan-close" aria-label={({ru:'Закрыть',en:'Close',ka:'დახურვა'})[lang]} onClick={()=>map.current?.close()}>×</button>
      <figure>
        <div className="estate-map">
          <img src={import.meta.env.BASE_URL+'exteriors/complex.png'} alt={t.caption} width="1048" height="716" loading="lazy"/>
          <svg viewBox="0 0 1048 716" aria-hidden="true">
            {houses.map(id => <g key={id} className={id} data-active={house===id}>
              <path onClick={()=>chooseOnMap(id)} d={id==='les'?'M440 338 L491 286 L548 300 L548 349 L593 377 L529 431 L529 557 L459 530 L459 412 L440 405 Z':'M529 431 L593 377 L651 399 L600 459 L598 584 L529 557 Z'}/>
              <polyline points={id==='les'?'487,386 418,163 305,163':'565,456 810,355 902,355'}/>
              <circle cx={id==='les'?487:565} cy={id==='les'?386:456} r="8"/>
            </g>)}
          </svg>
          {houses.map(id=><button type="button" className={'pin '+id} key={id} aria-pressed={house===id} onClick={()=>chooseOnMap(id)}>{houseNames[id][lang]}</button>)}
        </div>
        <figcaption>{{ru:'Исходный план MONS до объединения секций. У «Леса» одна терраса без перегородки и один дымоход.',en:'Original MONS layout before the units were joined. Forest has one continuous terrace and one chimney.',ka:'MONS-ის თავდაპირველი გეგმა სექციების გაერთიანებამდე. „ტყეს“ აქვს ერთი მთლიანი ტერასა და ერთი საკვამური.'}[lang]}</figcaption>
      </figure>
        <p>{t.neighbours}</p>
      </dialog>
      <footer className="world-foot">
        <span>{t.caption}</span>
        <a href={`${import.meta.env.BASE_URL}host?house=${house}&lang=${lang}`}>{({ ru: 'Для хозяйки', en: 'Host panel', ka: 'მასპინძლისთვის' })[lang]}</a>
      </footer>
    </main>
  );
}
