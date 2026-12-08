import type { CSSProperties, Ref } from 'react';

const point = (x: number, y: number) => ({
  'data-world-x': x, 'data-world-y': y,
  style: { '--panorama-x': `${x * 100}%`, '--panorama-y': `${y * 100}%` } as CSSProperties,
});

export function WorldLife({ winter, projection }: { winter: boolean; projection?: Ref<HTMLDivElement> }) {
  return (
    <div className={'world-life' + (projection ? ' in-lens' : '')} ref={projection}>
      <i className="world-cloud world-cloud-high" {...point(.11,.10)} />
      <i className="world-cloud world-cloud-low" {...point(.42,.25)} />
      <i className="world-valley-mist world-mist-far" {...point(.37,.48)} />
      <i className="world-valley-mist world-mist-near" {...point(.31,.57)} />
      <i className="world-window-light world-light-les" {...point(.21,.49)} />
      <i className="world-window-light world-light-el" {...point(.79,.41)} />
      {[[.262,.288],[.838,.288]].map(([x,y]) => (
        <div key={x} className="world-roof-smoke" {...point(x,y)}>
          {Array.from({ length: 7 }, (_, i) => <i key={i} style={{ '--puff': i } as CSSProperties} />)}
        </div>
      ))}
      {(projection ? [[.06,.25],[.36,.26],[.68,.24]] : [[-.02,.26]]).map(([x,y],group) => (
        <div className="world-flock-point" key={x} {...point(x,y)}>
          <div className="world-flock" style={{ '--flight-delay': `${-4-group*9}s` } as CSSProperties}>
            {Array.from({ length: winter ? 3 : 5 }, (_, i) => (
              <span className="world-flight-bird" key={i} style={{'--bird': i} as CSSProperties}><i /><i /></span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function WorldPanorama({ winter, texture }: { winter: boolean; texture: Ref<HTMLImageElement> }) {
  const source = `${import.meta.env.BASE_URL}exteriors/ridge-${winter ? 'winter' : 'summer'}-photo`;
  return (
    <>
      <img ref={texture} className="world-landscape" src={`${source}.webp`}
        srcSet={`${source}.webp 2172w, ${source}-detail.webp 6516w`}
        sizes="(orientation: portrait) 400vw, 300vw"
        alt="" width={2172} height={724} fetchPriority="high" draggable={false} />
      <WorldLife winter={winter} />
    </>
  );
}

const particles = Array.from({ length: 30 }, (_, i) => ({
  x: (i * 43 + 7) % 100,
  drift: i % 2 ? 34 + i * 2 : 78 + i * 2,
  size: 1.5 + (i % 5) * .65,
  depth: i % 3,
  delay: -(i * 2.27 + 1.3),
}));

export function WorldAtmosphere({ winter }: { winter: boolean }) {
  return (
    <div className={`world-weather ${winter ? 'weather-winter' : 'weather-summer'}`} aria-hidden="true">
      {particles.slice(0, winter ? particles.length : 12).map((p, i) => (
        <i key={i} className={`world-grain world-grain-${p.depth}`} style={{
          '--x': `${p.x}%`,
          '--wait': `${p.delay}s`,
          '--speed': `${winter ? 11 + (2 - p.depth) * 4 + i % 4 : 18 + i % 5}s`,
          '--size': `${p.size}px`,
          '--drift': `${p.drift}px`,
        } as CSSProperties} />
      ))}
    </div>
  );
}
