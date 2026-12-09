import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, BedDouble, Mountain, Snowflake, Users, Ruler } from 'lucide-react';
import { apiFetch } from '@/lib/firebase-client';
import type { Lang } from '@/lib/i18n';
import { cachedTheme, cacheTheme, houses, houseDefaults, houseNames, housePath, houseWords, isHouse, selectorPath, themeCacheKey, type HouseId } from '@/lib/houses';
import { WorldAtmosphere, WorldLife, WorldPanorama } from './world-scene';
import { createWorldLens, houseYaw } from './world-lens';
import './house-selector.css';

type HouseSettings = { area: number; beds: string; maxGuests: number; nightlyPriceUsd: number };
type CameraTurn = { from: HouseId; to: HouseId; direction: 'right' | 'left' };
const turnDuration = 1650;
const revealProgress = .80;
const cameraPose = (id: HouseId) => `translate3d(calc(-1 * var(--look-${id})), var(--look-y), 0)`;

export default function HouseSelector({ lang }: { lang: Lang }) {
  const selected = new URLSearchParams(location.search).get('house');
  const [house, setHouse] = useState<HouseId>(isHouse(selected) ? selected : 'les');
  const [winter, setWinter] = useState(cachedTheme);
  const [motion, setMotion] = useState<CameraTurn | null>(null);
  const [paused, setPaused] = useState(document.hidden);
  const [settings, setSettings] = useState<Partial<Record<HouseId, HouseSettings>>>({});
  const camera = useRef<HTMLDivElement>(null);
  const panorama = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const texture = useRef<HTMLImageElement>(null);
  const life = useRef<HTMLDivElement>(null);
  const lens = useRef<ReturnType<typeof createWorldLens>>(null);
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
    if (!camera.current || !canvas.current || !texture.current || !life.current) return;
    lens.current = createWorldLens(camera.current, canvas.current, texture.current, life.current, houseYaw(currentHouse.current));
    return () => { lens.current?.dispose(); lens.current = null; };
  }, []);

  useLayoutEffect(() => {
    if (!motion) lens.current?.look(houseYaw(house));
  }, [house, motion]);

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
      { duration: turnDuration, delay: matchMedia('(min-width: 1024px) and (orientation: landscape)').matches ? 260 : 0, easing: 'cubic-bezier(.42,.05,.49,.98)', fill: 'both' },
    );
    let frame = 0;
    const destination = motion.to;
    const start = houseYaw(motion.from);
    const end = houseYaw(destination);
    let revealed = false;
    function updateView() {
      if (pendingTurn.current !== motion) return;
      const progress = animation.effect?.getComputedTiming().progress ?? 0;
      lens.current?.look(start + (end - start) * progress, .033 * Math.sin(Math.PI * progress));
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
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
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

  return (
    <main
      className={`houses-world ${winter ? 'world-winter' : ''} ${lang === 'ka' ? 'lang-ka' : ''}`}
      data-turn={motion?.direction}
      data-revealed={!!motion && house === motion.to}
      data-scene-paused={paused}
    >
      <div className="world-camera" aria-hidden="true" ref={camera}>
        <div ref={panorama} className="world-panorama" data-facing={motion?.to ?? house}>
          <WorldPanorama winter={winter} texture={texture} />
        </div>
        <div className="world-projector">
          <canvas ref={canvas} />
          <WorldLife winter={winter} projection={life} />
        </div>
      </div>
      <div className={`world-desktop-detail detail-${house}-${winter ? 'winter' : 'summer'}`} aria-hidden="true" />
      <WorldAtmosphere winter={winter} />
      <div className="world-vignette" aria-hidden="true" />
      <header className="world-head">
        <a className="world-brand" href={selectorPath(lang)}><Mountain size={25} strokeWidth={1.3}/><span>mta <small>BAKURIANI</small></span></a>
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
          <p>{winter && <Snowflake size={14} />}{t.identify}</p>
          <h1>{name}</h1>
          <span>{house === 'les' ? t.forest : t.fir}</span>
        </div>
        <dl className="world-facts">
          <div><dt><Ruler size={15} />{t.area}</dt><dd>{model.area} m²</dd></div>
          <div><dt><Users size={15} />{t.capacity}</dt><dd>{model.maxGuests || t.unknown}</dd></div>
          <div className="world-beds"><dt><BedDouble size={15} />{t.beds}</dt><dd>{model.beds || (house === 'les' ? t.forestBeds : t.firBeds)}</dd></div>
        </dl>
      </section>
      <div className="world-action">
        <a className="world-choose" href={housePath(lang, house)} aria-disabled={!!motion} tabIndex={motion ? -1 : undefined}
          onClick={event => { if (pendingTurn.current) event.preventDefault(); }}>{t.choose}<ArrowUpRight size={18}/></a>
        <span>${model.nightlyPriceUsd} {t.night}</span>
      </div>
      <footer className="world-foot">
        <span>{t.caption}{house === 'les' && model.area === houseDefaults.les.area && ` · ${t.estimate}`}</span>
        <a href={`${import.meta.env.BASE_URL}host?house=${house}&lang=${lang}`}>{({ ru: 'Для хозяйки', en: 'Host panel', ka: 'მასპინძლისთვის' })[lang]}</a>
      </footer>
    </main>
  );
}
