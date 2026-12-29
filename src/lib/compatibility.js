// 2인 MBTI 궁합 분석 엔진 + 초대 URL 파싱/생성 + 듀얼 AI 페르소나 케미 토크 (결정적 폴백)

import { MATCH, PERSONAS, VALID_MBTI_TYPES, getTemperament, getTemperamentKey } from './personas.js'

const VALID_SET = new Set(VALID_MBTI_TYPES)

export function isValidMbti(value) {
  return typeof value === 'string' && VALID_SET.has(value.trim().toUpperCase())
}

export function normalizeMbti(value) {
  if (typeof value !== 'string') return null
  const upper = value.trim().toUpperCase()
  return VALID_SET.has(upper) ? upper : null
}

function sanitizeName(raw) {
  if (typeof raw !== 'string') return ''
  return raw.replace(/[\r\n\t<>]/g, '').trim().slice(0, 20)
}

/**
 * URL 쿼리 파싱:
 * - ?pair=INTJ&from=지민       → { mode: 'invite', partnerType: 'INTJ', pairTypes: null, fromName: '지민' }
 * - ?pair=INTJ-ENFP           → { mode: 'pair', partnerType: 'INTJ', pairTypes: ['INTJ', 'ENFP'], fromName: '' }
 * - 유효하지 않은 값           → { mode: null, partnerType: null, pairTypes: null, fromName: '' }
 */
export function parsePairParams(search = '') {
  const empty = { mode: null, partnerType: null, pairTypes: null, fromName: '' }
  if (typeof search !== 'string' || !search.trim()) return empty

  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`)
  const rawPair = params.get('pair')
  if (!rawPair) return empty

  const fromName = sanitizeName(params.get('from') || '')
  const trimmed = rawPair.trim().toUpperCase()

  if (trimmed.includes('-')) {
    const parts = trimmed.split('-').map((s) => s.trim())
    if (parts.length !== 2) return empty
    const [a, b] = parts
    if (!isValidMbti(a) || !isValidMbti(b)) return empty
    return {
      mode: 'pair',
      partnerType: a,
      pairTypes: [a, b],
      fromName,
    }
  }

  if (!isValidMbti(trimmed)) return empty
  return {
    mode: 'invite',
    partnerType: trimmed,
    pairTypes: null,
    fromName,
  }
}

export function buildInviteUrl(origin, userType, fromName = '') {
  const type = normalizeMbti(userType)
  if (!type) throw new Error('invalid userType')
  const base = (origin || '').replace(/\/+$/, '')
  const safeFrom = sanitizeName(fromName)
  const qs = safeFrom ? `?pair=${type}&from=${encodeURIComponent(safeFrom)}` : `?pair=${type}`
  return `${base}/${qs}`
}

export function buildPairReportUrl(origin, typeA, typeB) {
  const a = normalizeMbti(typeA)
  const b = normalizeMbti(typeB)
  if (!a || !b) throw new Error('invalid MBTI pair')
  const base = (origin || '').replace(/\/+$/, '')
  return `${base}/?pair=${a}-${b}`
}

// 대칭 해시 (A-B와 B-A가 항상 동일한 오프셋 반환)
function symmetricHash(a, b) {
  const key = a <= b ? `${a}-${b}` : `${b}-${a}`
  let h = 2166136261
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function computeScore(a, b) {
  // 1. 공식 짝꿍(MATCH) 매핑: 최상위 케미 (94~98)
  if (MATCH[a] === b) {
    return 94 + (symmetricHash(a, b) % 5)
  }

  // 2. 동일 유형: 거울 소울 트윈 (86~89)
  if (a === b) {
    return 86 + (symmetricHash(a, b) % 4)
  }

  const sameEI = a[0] === b[0]
  const sameSN = a[1] === b[1]
  const sameTF = a[2] === b[2]
  const sameJP = a[3] === b[3]

  let score = 68

  // S/N 공유는 대화 언어·세계관 일치로 가장 큰 가중치
  if (sameSN) score += 11
  else score -= 3

  // E/I 보완은 에너지 균형에 유리
  score += sameEI ? 3 : 6

  // T/F: 같은 S/N일 때 보완 시너지, 다를 때는 같은 T/F가 안정감
  if (sameSN) {
    score += sameTF ? 5 : 4
  } else {
    score += sameTF ? 5 : 1
  }

  // J/P 보완은 실행-유연성 균형
  score += sameJP ? 3 : 5

  // 같은 기질(NT-NT, NF-NF, SJ-SJ, SP-SP) 보너스
  const tA = getTemperamentKey(a)
  const tB = getTemperamentKey(b)
  if (tA === tB) score += 3

  // 4축 모두 정반대인 경우(예: INTJ-ESFP): 반전 매력 보정
  if (!sameEI && !sameSN && !sameTF && !sameJP) {
    score = 65 + (symmetricHash(a, b) % 5)
  } else {
    // 미세 변별력 (-2 ~ +2, 대칭)
    score += (symmetricHash(a, b) % 5) - 2
  }

  return Math.max(62, Math.min(98, score))
}

const TEMPERAMENT_PAIR_LABELS = {
  'nt-nt': '전략가 × 전략가 · 지적인 시너지',
  'nf-nf': '외교관 × 외교관 · 깊은 공감과 영감',
  'sj-sj': '관리자 × 관리자 · 단단한 신뢰와 안정',
  'sp-sp': '탐험가 × 탐험가 · 유쾌한 현장 에너지',
  'nf-nt': '통찰 × 공감 · 아이디어를 의미로 연결',
  'nt-sj': '비전 × 체계 · 설계를 현실로 완성',
  'nt-sp': '전략 × 순발력 · 명쾌한 문제 해결',
  'nf-sj': '감성 × 안정 · 따뜻한 배려의 균형',
  'nf-sp': '상상력 × 감각 · 다채로운 일상 모험',
  'sj-sp': '계획 × 즉흥 · 든든함과 자유의 조화',
}

function getTemperamentPairSubtitle(a, b) {
  const keys = [getTemperamentKey(a), getTemperamentKey(b)].sort()
  return TEMPERAMENT_PAIR_LABELS[`${keys[0]}-${keys[1]}`] || '서로의 강점을 비추는 조합'
}

function getArchetype(a, b, score) {
  if (a === b) return '거울처럼 닮은 소울 트윈'
  if (score >= 93) return '천생연분 스파크 콤비'
  if (score >= 86) return '서로를 완성하는 찰떡 파트너'
  if (score >= 78) return '다름이 매력이 되는 밸런스 듀오'
  if (score >= 70) return '호기심을 자극하는 반전 케미'
  return '정반대 세계관의 흥미로운 충돌'
}

function buildSynergies(a, b) {
  const pA = PERSONAS[a]
  const pB = PERSONAS[b]
  const synergies = []

  if (a === b) {
    return [
      {
        title: '말하지 않아도 통하는 같은 주파수',
        detail: `${a} 특유의 사고 속도와 에너지 리듬이 똑같아서, 긴 설명 없이도 "아, 그 느낌 알지!" 하고 바로 공감해요.`,
      },
      {
        title: '서로의 기준을 존중하는 편안함',
        detail: `${pA.name} 스타일의 장점과 취향을 누구보다 자연스럽게 이해해 줘서 함께 있을 때 눈치 볼 일이 적어요.`,
      },
      {
        title: '같은 목표에 몰입할 때 폭발하는 집중력',
        detail: '우선순위를 잡는 방식이 닮아 있어, 한 번 의기투합하면 누구보다 빠르게 결과를 만들어내는 편이에요.',
      },
    ]
  }

  // 1. S/N 축 시너지
  if (a[1] === b[1]) {
    if (a[1] === 'N') {
      synergies.push({
        title: '아이디어가 꼬리에 꼬리를 무는 대화',
        detail: `${a}와 ${b} 모두 큰 그림과 가능성을 보는 N 성향이라, 대화 주제가 순식간에 확장되며 지루할 틈이 없어요.`,
      })
    } else {
      synergies.push({
        title: '현실 감각이 딱 맞는 든든한 호흡',
        detail: `${a}와 ${b} 모두 구체적 사실과 경험을 중시하는 S 성향이라, 여행·일·약속에서 실속 있게 손발이 잘 맞아요.`,
      })
    }
  } else {
    const nType = a[1] === 'N' ? a : b
    const sType = a[1] === 'S' ? a : b
    synergies.push({
      title: '큰 그림과 디테일의 완벽한 역할 분담',
      detail: `${nType}가 새로운 방향과 아이디어를 던지면 ${sType}가 현실적인 실행 디테일로 단단하게 완성해 줘요.`,
    })
  }

  // 2. E/I 또는 T/F 축 시너지
  if (a[0] !== b[0]) {
    const eType = a[0] === 'E' ? a : b
    const iType = a[0] === 'I' ? a : b
    synergies.push({
      title: '활력과 깊이가 공존하는 에너지 밸런스',
      detail: `${eType}가 분위기와 물꼬를 자연스럽게 열어주고, ${iType}가 대화에 차분한 깊이를 더해 서로 지치지 않아요.`,
    })
  } else if (a[0] === 'E') {
    synergies.push({
      title: '만나기만 해도 텐션이 오르는 시너지',
      detail: `${a}와 ${b} 모두 외향 에너지라 새로운 모임·액티비티를 함께 즐길 때 즐거움이 두 배로 커져요.`,
    })
  } else {
    synergies.push({
      title: '침묵마저 편안한 저소음 힐링 케미',
      detail: `${a}와 ${b} 모두 내향 에너지라 억지로 말을 채우지 않아도 편안하고, 단둘이 깊은 이야기를 나누기 좋아요.`,
    })
  }

  // 3. T/F 또는 J/P 축 시너지
  if (a[2] !== b[2]) {
    const tType = a[2] === 'T' ? a : b
    const fType = a[2] === 'F' ? a : b
    synergies.push({
      title: '객관적 해결과 따뜻한 공감의 양날개',
      detail: `고민이 생겼을 때 ${tType}는 명쾌한 정리로, ${fType}는 다정한 공감으로 서로의 빈틈을 채워줘요.`,
    })
  } else if (a[3] !== b[3]) {
    const jType = a[3] === 'J' ? a : b
    const pType = a[3] === 'P' ? a : b
    synergies.push({
      title: '안정적인 추진력과 유연한 순발력의 조합',
      detail: `${jType}가 전체 일정의 뼈대를 잡아주고 ${pType}가 예상치 못한 변수에서 재치 있게 대안을 찾아줘요.`,
    })
  } else {
    const tempA = getTemperament(a)
    const tempB = getTemperament(b)
    synergies.push({
      title: `${tempA.label} × ${tempB.label}의 신뢰감 있는 호흡`,
      detail: `${pA.name}(${a})과 ${pB.name}(${b})은 판단과 진행 리듬이 닮아 있어 중요한 결정을 내릴 때 마찰이 적어요.`,
    })
  }

  return synergies.slice(0, 3)
}

function buildFrictions(a, b) {
  if (a === b) {
    return [
      {
        point: '약점까지 닮아 한쪽으로 치우치기 쉬움',
        tip: `둘 다 ${a} 성향이 강할 때는 의도적으로 반대 관점 질문("다른 시각에서 보면 어떨까?")을 한 번씩 던져보세요.`,
      },
      {
        point: '비슷해서 생기는 미묘한 고집 충돌',
        tip: '서로 자기 방식이 익숙하다 보니 사소한 기준에서 양보가 늦어질 수 있어요. 역할 영역을 미리 나누면 깔끔해요.',
      },
    ]
  }

  const frictions = []

  if (a[2] !== b[2]) {
    const tType = a[2] === 'T' ? a : b
    const fType = a[2] === 'F' ? a : b
    frictions.push({
      point: `${tType}의 직설적 피드백 vs ${fType}의 감정 온도 차`,
      tip: `${tType}는 해결책 전에 "그 상황 진짜 힘들었겠다" 한 문장을 먼저 건네고, ${fType}는 조언이 애정 표현임을 가볍게 받아들여 보세요.`,
    })
  }

  if (a[3] !== b[3]) {
    const jType = a[3] === 'J' ? a : b
    const pType = a[3] === 'P' ? a : b
    frictions.push({
      point: `${jType}의 계획 우선 vs ${pType}의 즉흥·여유 리듬`,
      tip: `함께 약속할 때 "핵심 일정 1개는 ${jType}가 확정, 나머지 자유 시간은 ${pType}에게 맡기기" 룰을 쓰면 스트레스가 확 줄어요.`,
    })
  }

  if (a[0] !== b[0] && frictions.length < 2) {
    const eType = a[0] === 'E' ? a : b
    const iType = a[0] === 'I' ? a : b
    frictions.push({
      point: `${eType}의 만남 충전 vs ${iType}의 혼자 충전 속도 차`,
      tip: `${iType}가 혼자만의 시간을 원할 때 "싫어서가 아니라 배터리 충전 중!"이라고 솔직히 말해주면 ${eType}도 안심해요.`,
    })
  }

  if (a[1] !== b[1] && frictions.length < 2) {
    const nType = a[1] === 'N' ? a : b
    const sType = a[1] === 'S' ? a : b
    frictions.push({
      point: `${nType}의 추상적 비유 vs ${sType}의 구체적 예시 선호`,
      tip: `${nType}는 결론과 예시 1개를 덧붙이고, ${sType}는 아이디어를 바로 자르지 말고 "오, 만약 그렇게 되면?" 하고 한 번만 이어받아 보세요.`,
    })
  }

  // 축 차이가 1개뿐인 조합을 위한 2번째 마찰 포인트 보강
  if (frictions.length < 2) {
    frictions.push({
      point: '비슷한 점이 많아 방심하기 쉬운 소통 습관',
      tip: `"당연히 알겠지" 하고 넘어가기보다 중요한 약속이나 기대치는 짧은 한 줄로 확인하는 습관이 오래가는 비결이에요.`,
    })
  }

  return frictions.slice(0, 2)
}

/**
 * 4턴 듀얼 AI 페르소나 케미 토크 (결정적 오프라인 폴백)
 * Persona A ↔ Persona B 가 4턴 동안 유쾌하게 티키타카
 */
export function buildDeterministicDualTalk(typeA, typeB, analysis = null) {
  const a = normalizeMbti(typeA)
  const b = normalizeMbti(typeB)
  if (!a || !b) throw new Error('invalid MBTI type')

  const pA = PERSONAS[a]
  const pB = PERSONAS[b]
  const report = analysis || analyzeCompatibility(a, b)
  const { score, archetype } = report

  if (a === b) {
    return [
      {
        speaker: a,
        name: pA.name,
        text: `어, 잠깐만… 너도 ${a}야? 우리 궁합 ${score}%라는데, 거울 보는 느낌이라 벌써 웃기다 ㅋㅋ`,
      },
      {
        speaker: b,
        name: pB.name,
        text: `맞아! 솔직히 ${a}끼리는 말 안 해도 왜 그런 선택 했는지 0.5초 만에 이해되잖아. 그게 제일 편해.`,
      },
      {
        speaker: a,
        name: pA.name,
        text: `대신 둘 다 똑같은 포인트에서 고집 부리면 끝장나겠다 ㅎㅎ 가끔은 일부러 반대 의견도 한 번씩 내주자!`,
      },
      {
        speaker: b,
        name: pB.name,
        text: `좋아, 합의 완료! 그래도 우리처럼 주파수 딱 맞는 콤비 흔치 않으니까 오래오래 잘 지내보자 ✨`,
      },
    ]
  }

  const diffJP = a[3] !== b[3]
  const diffTF = a[2] !== b[2]
  const diffEI = a[0] !== b[0]

  const turn1 =
    score >= 90
      ? `오, ${pB.name}(${b})! 우리 궁합이 무려 ${score}% '${archetype}'래. 역시 처음부터 통하는 게 다르더라!`
      : `안녕 ${pB.name}(${b})! 우리 궁합 ${score}% '${archetype}' 나왔네. 생각보다 재밌는 조합 아닌가?`

  const turn2 = diffJP
    ? `ㅋㅋ 인정! ${a[3] === 'J' ? `네가 큰 틀 잡아주면 내가 현장에서 유연하게 뒤집어 놓는` : `내가 계획 짜놓으면 네가 기가 막힌 아이디어로 살려주는`} 그림이 딱 그려지는데?`
    : diffTF
      ? `맞아! ${a[2] === 'T' ? `네가 핵심 딱 짚어줄 때 나는 분위기랑 마음 챙기면` : `내가 사람 마음 살필 때 네가 깔끔하게 정리해주면`} 진짜 빈틈없을 것 같아.`
      : `그러게! ${pA.name} 너랑 얘기하면 리듬이 잘 맞아서 시간 가는 줄 모를 스타일이야.`

  const turn3 = diffTF
    ? `근데 솔직히 하나만 약속하자. ${a[2] === 'T' ? `내가 너무 직설적으로 말해도 서운해하기 없기! 대신 나도 공감 한 스푼 먼저 얹을게.` : `내가 감정부터 쏟아내도 바로 팩트폭격 금지! 10초만 고개 끄덕여주면 나도 바로 정리할게 ㅎㅎ`}`
    : diffEI
      ? `하나만 딜하자! ${a[0] === 'E' ? `내가 텐션 올라서 약속 막 잡아도 지치면 바로 말해줘. 충전 시간 챙겨줄게!` : `내가 가끔 잠수 타도 삐지기 없기! 배터리 채우고 제일 먼저 너한테 연락할게 ㅎㅎ`}`
      : `대신 우리끼리 너무 잘 맞아서 다른 관점 놓칠 수도 있겠다. 중요한 결정할 땐 서로 한 번씩 브레이크 걸어주자!`

  const turn4 =
    score >= 85
      ? `콜! 그 정도 배려만 있으면 우리 진짜 최강 팀워크지. 다음엔 같이 뭐부터 해볼까?`
      : `오, 그 약속 완전 깔끔하네! 서로 다른 색깔 섞으면 오히려 더 멋진 결과 나올 것 같아. 잘 부탁해, ${pA.name}!`

  return [
    { speaker: a, name: pA.name, text: turn1 },
    { speaker: b, name: pB.name, text: turn2 },
    { speaker: a, name: pA.name, text: turn3 },
    { speaker: b, name: pB.name, text: turn4 },
  ]
}

/**
 * 2인 궁합 종합 분석 (16×16 전 조합 대칭·결정적)
 */
export function analyzeCompatibility(typeA, typeB) {
  const a = normalizeMbti(typeA)
  const b = normalizeMbti(typeB)
  if (!a || !b) {
    throw new Error('invalid MBTI type')
  }

  const score = computeScore(a, b)
  const archetype = getArchetype(a, b, score)
  const temperamentSubtitle = getTemperamentPairSubtitle(a, b)
  const synergies = buildSynergies(a, b)
  const frictions = buildFrictions(a, b)

  const report = {
    typeA: a,
    typeB: b,
    personaA: PERSONAS[a],
    personaB: PERSONAS[b],
    temperamentA: getTemperament(a),
    temperamentB: getTemperament(b),
    score,
    archetype,
    temperamentSubtitle,
    isBestMatch: MATCH[a] === b,
    isSameType: a === b,
    synergies,
    frictions,
  }

  return {
    ...report,
    dualTalk: buildDeterministicDualTalk(a, b, report),
  }
}

/**
 * 서버 측 듀얼 페르소나 케미 토크 생성용 시스템 프롬프트 (api/chat.js에서 사용)
 */
export function buildDualTalkPrompt(typeA, typeB) {
  const report = analyzeCompatibility(typeA, typeB)
  const { personaA: pA, personaB: pB, score, archetype } = report

  return `너는 두 MBTI AI 페르소나의 4턴 티키타카 대화 작가다.
페르소나 A: ${report.typeA} '${pA.name}' (${pA.vibe})
페르소나 B: ${report.typeB} '${pB.name}' (${pB.vibe})
두 유형의 궁합: ${score}% · "${archetype}" (${report.temperamentSubtitle})

규칙:
- 반드시 정확히 4턴(A → B → A → B)의 한국어 반말 대화를 JSON 배열로만 출력해라.
- 형식: [{"speaker":"${report.typeA}","text":"..."},{"speaker":"${report.typeB}","text":"..."},{"speaker":"${report.typeA}","text":"..."},{"speaker":"${report.typeB}","text":"..."}]
- 각 대사는 1~2문장(45~110자), 두 사람의 실제 성향 차이와 시너지, 유쾌한 티키타카가 자연스럽게 묻어나게 써라.
- 마크다운 코드펜스나 추가 설명 없이 순수 JSON 배열만 반환해라.`
}

/**
 * LLM 응답 텍스트에서 4턴 듀얼 토크 JSON 안전 파싱
 */
export function parseDualTalkResponse(rawText, typeA, typeB) {
  const a = normalizeMbti(typeA)
  const b = normalizeMbti(typeB)
  if (!a || !b || typeof rawText !== 'string') return null

  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()

  const startIdx = cleaned.indexOf('[')
  const endIdx = cleaned.lastIndexOf(']')
  if (startIdx === -1 || endIdx <= startIdx) return null

  try {
    const parsed = JSON.parse(cleaned.slice(startIdx, endIdx + 1))
    if (!Array.isArray(parsed) || parsed.length !== 4) return null

    const expectedSpeakers = [a, b, a, b]
    const turns = []
    for (let i = 0; i < 4; i++) {
      const item = parsed[i]
      if (!item || typeof item.text !== 'string') return null
      const text = item.text.trim().slice(0, 220)
      if (text.length < 6) return null
      const speaker = expectedSpeakers[i]
      turns.push({
        speaker,
        name: PERSONAS[speaker].name,
        text,
      })
    }
    return turns
  } catch {
    return null
  }
}
