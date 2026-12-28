import { getTemperament } from '../lib/personas.js'

// 16유형 기하학 SVG 엠블럼 — 4기질(NT/NF/SJ/SP) 패밀리 × 유형별 고유 기하학 구성
export default function PersonaEmblem({ type = 'ENFP', size = 44, className = '' }) {
  const temp = getTemperament(type)
  const isE = type[0] === 'E'
  const isJ = type[3] === 'J'
  const code = temp.code

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`persona-emblem ${className}`}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="44" height="44" rx="14" fill={temp.accentSoft} stroke={temp.accent} strokeWidth="1.6" />

      {code === 'NT' && (
        <>
          <polygon
            points="24,9 37,24 24,39 11,24"
            stroke={temp.accent}
            strokeWidth="2"
            fill={isE ? temp.accent : 'none'}
            fillOpacity={isE ? '0.16' : '0'}
          />
          {isJ ? (
            <rect x="19" y="19" width="10" height="10" fill={temp.accentDeep} rx="2" />
          ) : (
            <circle cx="24" cy="24" r="5" fill={temp.accentDeep} />
          )}
          <line x1="24" y1="9" x2="24" y2="15" stroke={temp.accentDeep} strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {code === 'NF' && (
        <>
          <circle cx="20" cy="24" r="9.5" stroke={temp.accent} strokeWidth="2" fill={temp.accent} fillOpacity="0.14" />
          <circle cx="28" cy="24" r="9.5" stroke={temp.accentDeep} strokeWidth="2" fill="none" />
          {isE ? (
            <circle cx="24" cy="14" r="2.8" fill={temp.accentDeep} />
          ) : (
            <circle cx="24" cy="24" r="3.2" fill={temp.accentDeep} />
          )}
          {isJ && <line x1="16" y1="35" x2="32" y2="35" stroke={temp.accent} strokeWidth="2" strokeLinecap="round" />}
        </>
      )}

      {code === 'SJ' && (
        <>
          <rect
            x="12"
            y="12"
            width="24"
            height="24"
            rx="6"
            stroke={temp.accent}
            strokeWidth="2"
            fill={temp.accent}
            fillOpacity="0.12"
          />
          <line x1="12" y1="24" x2="36" y2="24" stroke={temp.accent} strokeWidth="1.8" />
          <line x1="24" y1="12" x2="24" y2="36" stroke={temp.accent} strokeWidth="1.8" />
          <circle cx={isE ? 30 : 18} cy={type[2] === 'T' ? 18 : 30} r="3.2" fill={temp.accentDeep} />
        </>
      )}

      {code === 'SP' && (
        <>
          <polygon
            points="24,10 38,34 10,34"
            stroke={temp.accent}
            strokeWidth="2"
            strokeLinejoin="round"
            fill={temp.accent}
            fillOpacity="0.14"
          />
          {isE ? (
            <polygon points="24,18 31,30 17,30" fill={temp.accentDeep} />
          ) : (
            <circle cx="24" cy="26" r="4.5" fill={temp.accentDeep} />
          )}
          {type[2] === 'F' && <circle cx="24" cy="10" r="2.5" fill={temp.accentDeep} />}
        </>
      )}
    </svg>
  )
}
