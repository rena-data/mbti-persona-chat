import { getTemperament } from '../lib/personas.js'

// 16개 MBTI 유형별 고유 캐릭터 SVG 초상화 (에디토리얼 4기질 컬러 + 유형별 헤어·표정·소품)
export const CHARACTER_META = {
  INTJ: { hair: 'sleek', expr: 'calm', prop: 'glasses-chess', title: '전략가' },
  INTP: { hair: 'messy', expr: 'curious', prop: 'round-specs', title: '사색가' },
  ENTJ: { hair: 'parted', expr: 'confident', prop: 'star-pin', title: '지휘관' },
  ENTP: { hair: 'spiky', expr: 'smirk', prop: 'bolt', title: '발명가' },
  INFJ: { hair: 'long-soft', expr: 'gentle', prop: 'moon', title: '통찰가' },
  INFP: { hair: 'wavy', expr: 'dreamy', prop: 'leaf', title: '몽상가' },
  ENFJ: { hair: 'bob-warm', expr: 'bright', prop: 'heart-pin', title: '멘토' },
  ENFP: { hair: 'curly', expr: 'sparkle', prop: 'star-band', title: '탐험가' },
  ISTJ: { hair: 'neat', expr: 'steady', prop: 'square-specs', title: '원칙가' },
  ISFJ: { hair: 'soft-bun', expr: 'warm', prop: 'scarf', title: '수호자' },
  ESTJ: { hair: 'crisp', expr: 'sharp', prop: 'badge', title: '관리자' },
  ESFJ: { hair: 'ribbon-bob', expr: 'cheerful', prop: 'ribbon', title: '사교가' },
  ISTP: { hair: 'side-cut', expr: 'cool', prop: 'headphones', title: '장인' },
  ISFP: { hair: 'fluffy', expr: 'soft', prop: 'beret', title: '예술가' },
  ESTP: { hair: 'swept', expr: 'bold', prop: 'shades', title: '모험가' },
  ESFP: { hair: 'twin-wave', expr: 'wink', prop: 'confetti', title: '엔터테이너' },
}

function Hair({ style, color }) {
  switch (style) {
    case 'sleek':
      return <path d="M18 29 C18 16 24 12 32 12 C40 12 46 16 46 29 C43 21 38 18 32 19 C25 19 21 22 18 29 Z" fill={color} />
    case 'messy':
      return <path d="M17 30 C16 17 23 11 32 12 C38 10 47 15 47 30 C44 23 41 20 37 21 L34 17 L30 22 L25 18 C22 21 19 25 17 30 Z" fill={color} />
    case 'parted':
      return <path d="M18 28 C18 15 24 11 33 11 C41 11 46 16 46 28 C43 20 38 18 30 18 L27 23 C23 22 20 24 18 28 Z" fill={color} />
    case 'spiky':
      return <path d="M17 29 L20 15 L26 18 L31 10 L36 17 L43 13 L47 29 C43 21 38 19 32 19 C26 19 21 22 17 29 Z" fill={color} />
    case 'long-soft':
      return (
        <>
          <path d="M16 44 C15 25 18 12 32 12 C46 12 49 25 48 44 L44 44 C45 30 44 20 32 20 C20 20 19 30 20 44 Z" fill={color} />
          <path d="M19 27 C21 17 27 14 32 14 C38 14 43 17 45 27 C41 20 36 19 32 20 C27 20 23 21 19 27 Z" fill={color} />
        </>
      )
    case 'wavy':
      return (
        <>
          <path d="M16 42 C14 33 16 13 32 13 C48 13 50 33 48 42 C45 40 44 35 45 28 C44 20 39 18 32 18 C25 18 20 20 19 28 C20 35 19 40 16 42 Z" fill={color} />
        </>
      )
    case 'bob-warm':
      return <path d="M16 38 C15 22 20 12 32 12 C44 12 49 22 48 38 C45 37 44 33 44 27 C43 19 38 18 32 18 C26 18 21 19 20 27 C20 33 19 37 16 38 Z" fill={color} />
    case 'curly':
      return (
        <>
          <circle cx="20" cy="21" r="6" fill={color} />
          <circle cx="27" cy="15" r="6.5" fill={color} />
          <circle cx="36" cy="15" r="6.5" fill={color} />
          <circle cx="44" cy="21" r="6" fill={color} />
          <circle cx="17" cy="29" r="5" fill={color} />
          <circle cx="47" cy="29" r="5" fill={color} />
        </>
      )
    case 'neat':
      return <path d="M19 27 C19 16 24 13 32 13 C40 13 45 16 45 27 C42 21 37 19 32 19 C27 19 22 21 19 27 Z" fill={color} />
    case 'soft-bun':
      return (
        <>
          <circle cx="32" cy="10" r="5.5" fill={color} />
          <path d="M18 30 C18 17 24 13 32 13 C40 13 46 17 46 30 C43 22 38 19 32 19 C26 19 21 22 18 30 Z" fill={color} />
        </>
      )
    case 'crisp':
      return <path d="M18 27 L20 14 C24 11 40 11 44 14 L46 27 C42 20 37 18 32 18 C27 18 22 20 18 27 Z" fill={color} />
    case 'ribbon-bob':
      return <path d="M16 39 C16 21 21 12 32 12 C43 12 48 21 48 39 L44 37 C44 25 42 19 32 19 C22 19 20 25 20 37 Z" fill={color} />
    case 'side-cut':
      return <path d="M18 29 C17 17 24 12 33 12 C41 12 46 17 46 28 C42 21 35 19 24 23 Z" fill={color} />
    case 'fluffy':
      return <path d="M17 31 C16 18 22 12 32 12 C42 12 48 18 47 31 C43 24 39 20 32 21 C25 20 21 24 17 31 Z" fill={color} />
    case 'swept':
      return <path d="M18 28 C18 16 25 11 35 12 C43 13 47 18 46 28 C41 19 33 17 23 22 Z" fill={color} />
    default:
      return (
        <>
          <circle cx="16" cy="34" r="5" fill={color} />
          <circle cx="48" cy="34" r="5" fill={color} />
          <path d="M18 29 C18 16 24 12 32 12 C40 12 46 16 46 29 C42 21 37 19 32 19 C27 19 22 21 18 29 Z" fill={color} />
        </>
      )
  }
}

function Face({ expr, ink, accent }) {
  const wink = expr === 'wink'
  const smile = ['bright', 'sparkle', 'cheerful', 'warm', 'gentle', 'soft'].includes(expr)
  const smirk = expr === 'smirk' || expr === 'bold' || expr === 'confident'
  return (
    <>
      {/* 눈 */}
      <circle cx="26.5" cy="31" r="2" fill={ink} />
      {wink ? (
        <path d="M35 31 Q37.5 28.8 40 31" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />
      ) : (
        <circle cx="37.5" cy="31" r="2" fill={ink} />
      )}
      {/* 볼터치 */}
      {(smile || wink) && (
        <>
          <circle cx="22.5" cy="34.5" r="2.2" fill={accent} opacity="0.22" />
          <circle cx="41.5" cy="34.5" r="2.2" fill={accent} opacity="0.22" />
        </>
      )}
      {/* 입 */}
      {smile || wink ? (
        <path d="M28 36.5 Q32 40.2 36 36.5" stroke={ink} strokeWidth="1.9" strokeLinecap="round" fill="none" />
      ) : smirk ? (
        <path d="M29 37.2 Q33.5 38.8 36.5 35.8" stroke={ink} strokeWidth="1.9" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M29 37.2 Q32 38.4 35 37.2" stroke={ink} strokeWidth="1.8" strokeLinecap="round" fill="none" />
      )}
    </>
  )
}

function Prop({ prop, accent, accentDeep }) {
  switch (prop) {
    case 'glasses-chess':
    case 'square-specs':
      return (
        <g stroke={accentDeep} strokeWidth="1.6" fill="rgba(255,255,255,0.28)">
          <rect x="21.5" y="28" width="8.5" height="6" rx="1.8" />
          <rect x="34" y="28" width="8.5" height="6" rx="1.8" />
          <line x1="30" y1="31" x2="34" y2="31" />
        </g>
      )
    case 'round-specs':
      return (
        <g stroke={accentDeep} strokeWidth="1.6" fill="rgba(255,255,255,0.28)">
          <circle cx="26" cy="31" r="4.3" />
          <circle cx="38" cy="31" r="4.3" />
          <line x1="30.3" y1="31" x2="33.7" y2="31" />
        </g>
      )
    case 'shades':
      return (
        <g fill={accentDeep}>
          <rect x="21" y="28" width="9.5" height="5.8" rx="2.4" />
          <rect x="33.5" y="28" width="9.5" height="5.8" rx="2.4" />
          <line x1="30.5" y1="30.5" x2="33.5" y2="30.5" stroke={accentDeep} strokeWidth="1.8" />
        </g>
      )
    case 'headphones':
      return (
        <g>
          <path d="M16 31 C16 17 22 11 32 11 C42 11 48 17 48 31" stroke={accentDeep} strokeWidth="2.4" fill="none" />
          <rect x="13.5" y="27" width="4.5" height="9" rx="2.2" fill={accent} />
          <rect x="46" y="27" width="4.5" height="9" rx="2.2" fill={accent} />
        </g>
      )
    case 'beret':
      return <path d="M17 20 C20 11 42 10 47 19 C41 21 23 22 17 20 Z" fill={accent} />
    case 'moon':
      return <path d="M49 12 A5 5 0 1 0 53 18 A3.8 3.8 0 1 1 49 12 Z" fill={accent} />
    case 'bolt':
      return <polygon points="50,10 46,17 49.5,17 47.5,23 54,15 50.5,15" fill={accent} />
    case 'star-pin':
    case 'star-band':
      return <polygon points="50,11 51.5,14.5 55,15 52.3,17.2 53,20.8 50,18.9 47,20.8 47.7,17.2 45,15 48.5,14.5" fill={accent} />
    case 'leaf':
      return <path d="M46 18 C46 12 52 10 55 11 C54 16 51 19 46 18 Z" fill={accent} />
    case 'heart-pin':
      return <path d="M50 19 C47 16.5 45 14.5 46.5 12.8 C47.7 11.5 49.4 12.2 50 13.4 C50.6 12.2 52.3 11.5 53.5 12.8 C55 14.5 53 16.5 50 19 Z" fill={accent} />
    case 'ribbon':
      return (
        <g fill={accent}>
          <polygon points="46,16 50,18 46,20" />
          <polygon points="54,16 50,18 54,20" />
          <circle cx="50" cy="18" r="1.6" fill={accentDeep} />
        </g>
      )
    case 'scarf':
      return <path d="M21 44 Q32 49 43 44 L45 50 Q32 54 19 50 Z" fill={accent} />
    case 'badge':
      return <circle cx="49" cy="16" r="4" fill={accent} stroke="#fff" strokeWidth="1.4" />
    case 'confetti':
      return (
        <g>
          <circle cx="14" cy="15" r="2.2" fill={accent} />
          <circle cx="50" cy="14" r="2.6" fill={accentDeep} />
          <rect x="48" y="21" width="3.5" height="3.5" rx="1" fill={accent} transform="rotate(20 50 22)" />
        </g>
      )
    default:
      return null
  }
}

export default function PersonaEmblem({ type = 'ENFP', size = 44, className = '' }) {
  const temp = getTemperament(type)
  const meta = CHARACTER_META[type] || CHARACTER_META.ENFP
  const ink = '#1F2328'

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`persona-emblem ${className}`}
      aria-hidden="true"
    >
      {/* 배경 프레임 */}
      <rect x="2" y="2" width="60" height="60" rx="18" fill={temp.accentSoft} stroke={temp.accent} strokeWidth="1.8" />
      <circle cx="32" cy="34" r="21" fill="#FFFFFF" opacity="0.62" />

      {/* 상체(어깨/옷) */}
      <path d="M16 58 C17 47 23 44 32 44 C41 44 47 47 48 58 Z" fill={temp.accent} />
      <path d="M27 44 L32 50 L37 44" fill="#FFFFFF" opacity="0.88" />

      {/* 목 & 얼굴 */}
      <rect x="28.5" y="40" width="7" height="6" rx="3" fill="#F6DEC8" />
      <circle cx="32" cy="31.5" r="13" fill="#FDE8D7" stroke="#E8C7AD" strokeWidth="1" />

      {/* 헤어 */}
      <Hair style={meta.hair} color={temp.accentDeep} />

      {/* 표정 */}
      <Face expr={meta.expr} ink={ink} accent={temp.accent} />

      {/* 유형 상징 소품 */}
      <Prop prop={meta.prop} accent={temp.accent} accentDeep={temp.accentDeep} />
    </svg>
  )
}
