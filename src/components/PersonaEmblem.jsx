import { getTemperament } from '../lib/personas.js'

// 16개 MBTI 유형별 에디토리얼 일러스트 캐릭터 초상화
// 4기질(NT/NF/SJ/SP) 배경 + 고유 헤어·의상·표정·소품(안경·헤드폰·베레모·목도리·귀걸이·비니 등)
export const CHARACTER_META = {
  INTJ: { hair: 'sleek', expr: 'calm', outfit: 'blazer', prop: 'glasses-chess', title: '전략가', hairColor: '#1E293B' },
  INTP: { hair: 'messy', expr: 'curious', outfit: 'hoodie', prop: 'round-specs', title: '사색가', hairColor: '#27303F' },
  ENTJ: { hair: 'parted', expr: 'confident', outfit: 'blazer', prop: 'star-pin', title: '지휘관', hairColor: '#1A2433' },
  ENTP: { hair: 'spiky', expr: 'smirk', outfit: 'jacket', prop: 'bolt', title: '발명가', hairColor: '#243447' },
  INFJ: { hair: 'long-soft', expr: 'gentle', outfit: 'turtleneck', prop: 'moon', title: '상담가', hairColor: '#3B2824' },
  INFP: { hair: 'wavy', expr: 'dreamy', outfit: 'cardigan', prop: 'leaf', title: '몽상가', hairColor: '#4A3228' },
  ENFJ: { hair: 'bob-warm', expr: 'bright', outfit: 'collar', prop: 'earrings', title: '멘토', hairColor: '#4E2E24' },
  ENFP: { hair: 'curly', expr: 'sparkle', outfit: 'sweater', prop: 'spark', title: '아이디어러', hairColor: '#5C3323' },
  ISTJ: { hair: 'neat', expr: 'steady', outfit: 'collar', prop: 'square-specs', title: '원칙가', hairColor: '#1F2A3A' },
  ISFJ: { hair: 'soft-bun', expr: 'warm', outfit: 'cardigan', prop: 'scarf', title: '수호자', hairColor: '#3B2E2A' },
  ESTJ: { hair: 'crisp', expr: 'sharp', outfit: 'blazer', prop: 'badge', title: '관리자', hairColor: '#1D2939' },
  ESFJ: { hair: 'ribbon-bob', expr: 'cheerful', outfit: 'collar', prop: 'ribbon', title: '사교가', hairColor: '#47302A' },
  ISTP: { hair: 'side-cut', expr: 'cool', outfit: 'hoodie', prop: 'headphones', title: '메이커', hairColor: '#26292E' },
  ISFP: { hair: 'fluffy', expr: 'soft', outfit: 'sweater', prop: 'beret', title: '예술가', hairColor: '#4B3427' },
  ESTP: { hair: 'swept', expr: 'bold', outfit: 'jacket', prop: 'shades', title: '모험가', hairColor: '#2B2420' },
  ESFP: { hair: 'twin-wave', expr: 'wink', outfit: 'sweater', prop: 'confetti', title: '엔터테이너', hairColor: '#5A3524' },
}

function Outfit({ style, accent, accentDeep }) {
  switch (style) {
    case 'blazer':
      return (
        <g>
          <path d="M13 60 C15 47 22 44 32 44 C42 44 49 47 51 60 Z" fill={accentDeep} />
          <path d="M26 44 L32 54 L38 44 Z" fill="#FFFFFF" opacity="0.92" />
          <path d="M24 44 L29 53 L26 55 L21 47 Z" fill={accent} />
          <path d="M40 44 L35 53 L38 55 L43 47 Z" fill={accent} />
        </g>
      )
    case 'turtleneck':
      return (
        <g>
          <path d="M14 60 C16 48 22 45 32 45 C42 45 48 48 50 60 Z" fill={accent} />
          <rect x="26.5" y="41" width="11" height="7" rx="3" fill={accentDeep} />
          <line x1="27.5" y1="44.5" x2="36.5" y2="44.5" stroke="#FFFFFF" strokeOpacity="0.28" strokeWidth="1" />
        </g>
      )
    case 'hoodie':
      return (
        <g>
          <path d="M14 60 C15 48 22 44 32 44 C42 44 49 48 50 60 Z" fill={accent} />
          <path d="M23 45 Q32 51 41 45" stroke={accentDeep} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <line x1="28" y1="48" x2="27.5" y2="55" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" opacity="0.85" />
          <line x1="36" y1="48" x2="36.5" y2="55" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" opacity="0.85" />
        </g>
      )
    case 'cardigan':
      return (
        <g>
          <path d="M14 60 C16 47 22 44 32 44 C42 44 48 47 50 60 Z" fill={accent} />
          <path d="M27 44 L32 57 L37 44 Z" fill="#FFFDF9" />
          <circle cx="32" cy="54" r="1.2" fill={accentDeep} />
        </g>
      )
    case 'jacket':
      return (
        <g>
          <path d="M13 60 C15 47 22 44 32 44 C42 44 49 47 51 60 Z" fill={accentDeep} />
          <rect x="28" y="45" width="8" height="15" fill="#FFFFFF" opacity="0.9" />
          <path d="M23 45 L28 50 L28 45 Z" fill={accent} />
          <path d="M41 45 L36 50 L36 45 Z" fill={accent} />
        </g>
      )
    case 'collar':
      return (
        <g>
          <path d="M14 60 C16 48 22 44 32 44 C42 44 48 48 50 60 Z" fill={accent} />
          <polygon points="26,44 32,49 28,51 23,46" fill="#FFFFFF" />
          <polygon points="38,44 32,49 36,51 41,46" fill="#FFFFFF" />
        </g>
      )
    default: // sweater
      return (
        <g>
          <path d="M14 60 C16 48 22 45 32 45 C42 45 48 48 50 60 Z" fill={accent} />
          <path d="M25 45 Q32 50 39 45" stroke="#FFFFFF" strokeWidth="2.2" fill="none" opacity="0.82" />
        </g>
      )
  }
}

function HairBack({ style, color }) {
  switch (style) {
    case 'long-soft':
      return <path d="M15 47 C14 25 18 12 32 12 C46 12 50 25 49 47 L43 47 C44 32 43 21 32 21 C21 21 20 32 21 47 Z" fill={color} />
    case 'wavy':
      return (
        <path
          d="M14 45 C12 36 15 13 32 13 C49 13 52 36 50 45 C47 44 45 39 46 31 C45 21 40 19 32 19 C24 19 19 21 18 31 C19 39 17 44 14 45 Z"
          fill={color}
        />
      )
    case 'bob-warm':
    case 'ribbon-bob':
      return <path d="M15 41 C14 22 20 12 32 12 C44 12 50 22 49 41 L44 39 C44 27 42 20 32 20 C22 20 20 27 20 39 Z" fill={color} />
    case 'curly':
      return (
        <g fill={color}>
          <circle cx="17" cy="24" r="6.2" />
          <circle cx="47" cy="24" r="6.2" />
          <circle cx="16" cy="34" r="5.5" />
          <circle cx="48" cy="34" r="5.5" />
        </g>
      )
    case 'soft-bun':
      return <circle cx="32" cy="10.5" r="5.8" fill={color} />
    case 'twin-wave':
      return (
        <g fill={color}>
          <circle cx="15.5" cy="35" r="5.6" />
          <circle cx="48.5" cy="35" r="5.6" />
          <circle cx="14.5" cy="41" r="4" />
          <circle cx="49.5" cy="41" r="4" />
        </g>
      )
    default:
      return null
  }
}

function HairFront({ style, color }) {
  switch (style) {
    case 'sleek':
      return (
        <g>
          <path d="M18 30 C18 16 24 12 32 12 C40 12 46 16 46 30 C43 21 38 19 32 19 C25 19 21 22 18 30 Z" fill={color} />
          <path d="M24 15 Q31 13 38 16" stroke="#FFFFFF" strokeOpacity="0.18" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )
    case 'messy':
      return (
        <path
          d="M17 31 C16 17 23 11 32 12 C38 10 47 15 47 31 C44 23 41 20 37 21 L34 17 L30 23 L25 18 C22 22 19 25 17 31 Z"
          fill={color}
        />
      )
    case 'parted':
      return (
        <path
          d="M18 29 C18 15 24 11 33 11 C41 11 46 16 46 29 C43 20 38 18 30 18 L27 23 C23 22 20 24 18 29 Z"
          fill={color}
        />
      )
    case 'spiky':
      return (
        <path
          d="M17 30 L20 15 L26 18 L31 10 L36 17 L43 13 L47 30 C43 21 38 19 32 19 C26 19 21 22 17 30 Z"
          fill={color}
        />
      )
    case 'curly':
      return (
        <g fill={color}>
          <circle cx="21" cy="18" r="5.5" />
          <circle cx="28" cy="14.5" r="6" />
          <circle cx="36" cy="14.5" r="6" />
          <circle cx="43" cy="18" r="5.5" />
        </g>
      )
    case 'neat':
      return <path d="M19 28 C19 16 24 13 32 13 C40 13 45 16 45 28 C42 21 37 19 32 19 C27 19 22 21 19 28 Z" fill={color} />
    case 'crisp':
      return <path d="M18 28 L20 14 C24 11 40 11 44 14 L46 28 C42 20 37 18 32 18 C27 18 22 20 18 28 Z" fill={color} />
    case 'side-cut':
      return <path d="M18 30 C17 17 24 12 33 12 C41 12 46 17 46 29 C42 21 35 19 24 23 Z" fill={color} />
    case 'fluffy':
      return <path d="M17 31 C16 18 22 12 32 12 C42 12 48 18 47 31 C43 24 39 20 32 21 C25 20 21 24 17 31 Z" fill={color} />
    case 'swept':
      return <path d="M18 29 C18 16 25 11 35 12 C43 13 47 18 46 29 C41 19 33 17 23 22 Z" fill={color} />
    default:
      return <path d="M18 29 C19 16 25 13 32 13 C39 13 45 16 46 29 C42 21 37 19 32 20 C27 20 22 22 18 29 Z" fill={color} />
  }
}

function Face({ expr, ink, accent }) {
  const wink = expr === 'wink'
  const happyEyes = expr === 'sparkle' || expr === 'cheerful'
  const smile = ['bright', 'sparkle', 'cheerful', 'warm', 'gentle', 'soft', 'dreamy'].includes(expr)
  const smirk = expr === 'smirk' || expr === 'bold' || expr === 'confident'

  return (
    <g>
      {/* 눈썹 */}
      <path
        d={smirk ? 'M23.5 26.8 Q26.5 25.5 29.2 26.6' : 'M23.8 27 Q26.5 26 29 27'}
        stroke={ink}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path
        d={smirk ? 'M34.8 26.2 Q37.5 25 40.5 26.5' : 'M35 27 Q37.5 26 40.2 27'}
        stroke={ink}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* 눈 */}
      {happyEyes ? (
        <>
          <path d="M24.2 31.2 Q26.5 28.8 28.8 31.2" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M35.2 31.2 Q37.5 28.8 39.8 31.2" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />
        </>
      ) : (
        <>
          <circle cx="26.5" cy="31" r="2.1" fill={ink} />
          <circle cx="27.2" cy="30.3" r="0.65" fill="#FFFFFF" />
          {wink ? (
            <path d="M35 31.2 Q37.5 28.8 40 31.2" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" />
          ) : (
            <>
              <circle cx="37.5" cy="31" r="2.1" fill={ink} />
              <circle cx="38.2" cy="30.3" r="0.65" fill="#FFFFFF" />
            </>
          )}
        </>
      )}

      {/* 볼터치 */}
      {(smile || wink) && (
        <>
          <ellipse cx="22.3" cy="34.8" rx="2.6" ry="1.6" fill={accent} opacity="0.24" />
          <ellipse cx="41.7" cy="34.8" rx="2.6" ry="1.6" fill={accent} opacity="0.24" />
        </>
      )}

      {/* 입 */}
      {smile || wink ? (
        <path d="M28 36.4 Q32 40.3 36 36.4" stroke={ink} strokeWidth="1.85" strokeLinecap="round" fill="none" />
      ) : smirk ? (
        <path d="M29 37.3 Q33.5 38.8 36.8 35.6" stroke={ink} strokeWidth="1.85" strokeLinecap="round" fill="none" />
      ) : (
        <path d="M29.2 37.2 Q32 38.3 34.8 37.2" stroke={ink} strokeWidth="1.75" strokeLinecap="round" fill="none" />
      )}
    </g>
  )
}

function Prop({ prop, accent, accentDeep }) {
  switch (prop) {
    case 'glasses-chess':
    case 'square-specs':
      return (
        <g stroke={accentDeep} strokeWidth="1.6" fill="rgba(255,255,255,0.28)">
          <rect x="21.2" y="28" width="8.8" height="6.2" rx="1.8" />
          <rect x="34" y="28" width="8.8" height="6.2" rx="1.8" />
          <line x1="30" y1="31" x2="34" y2="31" />
        </g>
      )
    case 'round-specs':
      return (
        <g stroke={accentDeep} strokeWidth="1.6" fill="rgba(255,255,255,0.28)">
          <circle cx="26" cy="31" r="4.4" />
          <circle cx="38" cy="31" r="4.4" />
          <line x1="30.4" y1="31" x2="33.6" y2="31" />
        </g>
      )
    case 'shades':
      return (
        <g fill={accentDeep}>
          <rect x="20.8" y="27.8" width="9.8" height="6" rx="2.4" />
          <rect x="33.4" y="27.8" width="9.8" height="6" rx="2.4" />
          <line x1="30.6" y1="30.4" x2="33.4" y2="30.4" stroke={accentDeep} strokeWidth="1.8" />
          <line x1="22.8" y1="29.5" x2="25.5" y2="29.5" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round" />
        </g>
      )
    case 'headphones':
      return (
        <g>
          <path d="M15.5 31 C15.5 16.5 22 10.5 32 10.5 C42 10.5 48.5 16.5 48.5 31" stroke={accentDeep} strokeWidth="2.5" fill="none" />
          <rect x="13" y="27" width="4.8" height="9.2" rx="2.3" fill={accent} stroke={accentDeep} strokeWidth="1" />
          <rect x="46.2" y="27" width="4.8" height="9.2" rx="2.3" fill={accent} stroke={accentDeep} strokeWidth="1" />
        </g>
      )
    case 'beret':
      return (
        <g>
          <path d="M16 20 C19 10.5 42 9.5 47.5 19 C41 21.2 22.5 22 16 20 Z" fill={accent} />
          <path d="M31 11 L33 8.5" stroke={accentDeep} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )
    case 'earrings':
      return (
        <g fill={accent} stroke="#FFFFFF" strokeWidth="0.8">
          <circle cx="18.2" cy="35.5" r="2.1" />
          <circle cx="45.8" cy="35.5" r="2.1" />
        </g>
      )
    case 'moon':
      return <path d="M50 11 A5 5 0 1 0 54 17 A3.8 3.8 0 1 1 50 11 Z" fill={accent} />
    case 'bolt':
      return <polygon points="50.5,9.5 46.5,16.5 50,16.5 48,22.5 54.5,14.5 51,14.5" fill={accent} />
    case 'spark':
      return (
        <g fill={accent}>
          <path d="M50 9.5 L51.4 13.6 L55.5 15 L51.4 16.4 L50 20.5 L48.6 16.4 L44.5 15 L48.6 13.6 Z" />
          <circle cx="14" cy="15" r="2" fill={accentDeep} opacity="0.7" />
        </g>
      )
    case 'star-pin':
      return <polygon points="50,11 51.5,14.5 55,15 52.3,17.2 53,20.8 50,18.9 47,20.8 47.7,17.2 45,15 48.5,14.5" fill={accent} />
    case 'leaf':
      return (
        <g>
          <path d="M46 18 C46 12 52 10 55 11 C54 16 51 19 46 18 Z" fill={accent} />
          <line x1="46.5" y1="17.8" x2="52.5" y2="12.5" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1" />
        </g>
      )
    case 'ribbon':
      return (
        <g fill={accent}>
          <polygon points="45.5,15.5 50,18 45.5,20.5" />
          <polygon points="54.5,15.5 50,18 54.5,20.5" />
          <circle cx="50" cy="18" r="1.7" fill={accentDeep} />
        </g>
      )
    case 'scarf':
      return (
        <g>
          <path d="M21 44 Q32 49.5 43 44 L45 50.5 Q32 54.5 19 50.5 Z" fill={accentDeep} />
          <rect x="35" y="48" width="5.5" height="9" rx="2" fill={accent} />
        </g>
      )
    case 'badge':
      return (
        <g>
          <circle cx="49.5" cy="15.5" r="4.2" fill={accent} stroke="#FFFFFF" strokeWidth="1.4" />
          <path d="M47.6 15.6 L49 17 L51.6 14.2" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      )
    case 'confetti':
      return (
        <g>
          <circle cx="14" cy="15" r="2.2" fill={accent} />
          <circle cx="50.5" cy="14" r="2.6" fill={accentDeep} />
          <rect x="48" y="20.5" width="3.6" height="3.6" rx="1" fill={accent} transform="rotate(20 50 22)" />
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
      {/* 에디토리얼 배경 프레임 */}
      <rect x="2" y="2" width="60" height="60" rx="18" fill={temp.accentSoft} stroke={temp.accent} strokeWidth="1.8" />
      <circle cx="32" cy="34" r="21.5" fill="#FFFFFF" opacity="0.68" />

      {/* 뒷머리 레이어 */}
      <HairBack style={meta.hair} color={meta.hairColor} />

      {/* 상체(유형별 에디토리얼 의상) */}
      <Outfit style={meta.outfit} accent={temp.accent} accentDeep={temp.accentDeep} />

      {/* 목 & 귀 & 얼굴 */}
      <rect x="28.5" y="40" width="7" height="6" rx="3" fill="#F4D7BE" />
      <circle cx="19.2" cy="32" r="2.4" fill="#F9DFCA" />
      <circle cx="44.8" cy="32" r="2.4" fill="#F9DFCA" />
      <circle cx="32" cy="31.5" r="12.8" fill="#FDE8D7" stroke="#E8C7AD" strokeWidth="1" />

      {/* 앞머리 */}
      <HairFront style={meta.hair} color={meta.hairColor} />

      {/* 표정 */}
      <Face expr={meta.expr} ink={ink} accent={temp.accent} />

      {/* 유형 상징 소품 */}
      <Prop prop={meta.prop} accent={temp.accent} accentDeep={temp.accentDeep} />
    </svg>
  )
}
