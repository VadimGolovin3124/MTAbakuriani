import type { CSSProperties, Ref } from 'react';

const point = (x: number, y: number) => ({
  'data-world-x': x, 'data-world-y': y,
  style: { '--panorama-x': `${x * 100}%`, '--panorama-y': `${y * 100}%` } as CSSProperties,
});

export function WorldLife({ winter, projection }: { winter: boolean; projection?: Ref<HTMLDivElement> }) {
  return (
    <div className={'world-life' + (projection ? ' in-lens' : '')} ref={projection}>
      {[[.4645,winter?.232:.235],[.665,winter?.248:.251]].map(([x,y]) => (
        <div key={x} className="world-roof-smoke" {...point(x,y)}>
          {Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--puff': i } as CSSProperties} />)}
        </div>
      ))}
      {(projection ? [[.06,.25],[.36,.26],[.68,.24]] : [[.37,.12],[.62,.16]]).map(([x,y],group) => (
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
  const source = `${import.meta.env.BASE_URL}exteriors/${winter ? 'world-winter-matched' : 'world-summer-reconstruction'}`;
  return (
    <>
      <img ref={texture} className="world-landscape" src={`${source}.webp`}
        
        sizes="(orientation: portrait) 400vw, 300vw"
        alt="" width={2172} height={724} fetchPriority="high" draggable={false} />
      <WorldLife winter={winter} />
    </>
  );
}

const particles = Array.from({ length: 62 }, (_, i) => ({
  x: (i * 43 + 7) % 100,
  drift: i % 2 ? 34 + i * 2 : 78 + i * 2,
  size: 1.3 + (i % 5) * .75,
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
          '--speed': `${winter ? 8 + (2 - p.depth) * 5 + i % 4 : 18 + i % 5}s`,
          '--size': `${p.size}px`,
          '--drift': `${p.drift}px`,
        } as CSSProperties} />
      ))}
    </div>
  );
}
