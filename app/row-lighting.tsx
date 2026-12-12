import { useId } from 'react';

// Both seasonal panoramas share the same 2172 × 724 facade coordinates.
// Keep the eaves, fences and snow outside the unoccupied bays.
export function RowLighting({ winter, align = 50, active = "les" }: { active?: "les" | "el"; winter: boolean; align?: number }) {
  const id = useId().replace(/:/g, '');
  const src = import.meta.env.BASE_URL + 'exteriors/row-' + (winter ? 'winter' : 'summer') + '.png';
  return (
    <svg aria-hidden="true" viewBox="0 0 2172 724" style={{
      position:'absolute', pointerEvents:'none', top:'50%', left:align+'%',
      width:'max(100%, 300cqh)', height:'auto', maxWidth:'none',
      transform:'translate(-'+align+'%, -50%)'
    }}>
      <defs>
        <mask id={id+'-bays'} maskUnits="userSpaceOnUse" x="0" y="0" width="2172" height="724" fill="white">
          <path d="M83 285 H408 V507 L346 521 V599 H100 V502 L83 505 Z
                   M750 285 H1084 V600 H768 V502 L750 509 Z
                   M1763 295 H2090 V506 L2075 503 V601 H1831 V519 L1763 504 Z"/>
          <path className="bay-shade" opacity={active === 'el' ? 0 : 1}
            d="M408 285 H750 V509 L720 520 V600 H431 V502 L408 507 Z"/>
          <path className="bay-shade" opacity={active === 'les' ? 0 : 1}
            d="M1084 295 H1763 V504 L1831 519 V626 H1084 Z"/>
        </mask>
        <filter id={id+'-dusk'} colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          {/* Retain blue skylight reflections and compress the amber lamp highlights. */}
          <feColorMatrix values={winter
            ? '.012 .045 .16 0 .035  .012 .055 .20 0 .05  .013 .065 .27 0 .075  0 0 0 1 0'
            : '.07 .08 .17 0 .054  .04 .08 .19 0 .051  .02 .07 .21 0 .048  0 0 0 1 0'} />
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0 .125 .16 .17 .18 .19 .20 .21 .22"/>
            <feFuncG type="table" tableValues="0 .125 .185 .20 .21 .22 .23 .24 .25"/>
            <feFuncB type="table" tableValues="0 .125 .22 .26 .27 .28 .29 .30 .31"/>
          </feComponentTransfer>
        </filter>
      </defs>
      <g mask={'url(#'+id+'-bays)'}>
        <image href={src} width="2172" height="724" filter={'url(#'+id+'-dusk)'}/>
      </g>
    </svg>
  );
}
