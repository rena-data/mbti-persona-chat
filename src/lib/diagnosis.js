// 진단 엔진 — 2지선다 선택형 + 정규화 확신도(55~100%) + 동점 편향 제거 + 양극 스펙트럼 계산

import { AXES, SKELETON, SPARE_POOL, MAX_QUESTIONS } from './questions.js'

// 선택지를 고르면 그 극에 이 확신도로 가산 / '반반'은 0 → 그 축만 여분 질문 추가됨
export const CHOICE_CONFIDENCE = 0.7

// 축 확신이 이보다 낮으면 그 축에 여분 질문 1개 추가
const FOLLOWUP_THRESHOLD = 0.45

export function emptyScores() {
  return { EI: 0, SN: 0, TF: 0, JP: 0 }
}

export function applyAnswer(scores, axis, pole, confidence) {
  const { poles } = AXES.find((a) => a.key === axis)
  const sign = pole === poles[0] ? 1 : -1
  return { ...scores, [axis]: Number((scores[axis] + sign * confidence).toFixed(4)) }
}

// askedIds 기준 다음 질문. 없으면 null(진단 종료)
export function nextQuestion(askedIds, scores) {
  const skeleton = SKELETON.find((q) => !askedIds.includes(q.id))
  if (skeleton) return skeleton
  if (askedIds.length >= MAX_QUESTIONS) return null

  // 확신 낮은 축부터, 축당 1개까지만 추가 (여분 풀에서 안 쓴 것)
  const weak = AXES.filter((a) => Math.abs(scores[a.key]) < FOLLOWUP_THRESHOLD).sort(
    (a, b) => Math.abs(scores[a.key]) - Math.abs(scores[b.key])
  )
  for (const axis of weak) {
    const alreadyExtra = askedIds.some((id) => id.startsWith(axis.key) && !id.endsWith('-0'))
    if (alreadyExtra) continue
    const spare = SPARE_POOL[axis.key].find((q) => !askedIds.includes(q.id))
    if (spare) return spare
  }
  return null
}

// 남은 질문 수 추정(진행률 표시용): 골격 잔여 + 현재 확신 낮은 축 수(상한 반영)
export function estimateTotal(askedIds, scores) {
  const skeletonLeft = SKELETON.filter((q) => !askedIds.includes(q.id)).length
  if (skeletonLeft > 0) return askedIds.length + skeletonLeft
  const weak = AXES.filter(
    (a) =>
      Math.abs(scores[a.key]) < FOLLOWUP_THRESHOLD &&
      !askedIds.some((id) => id.startsWith(a.key) && !id.endsWith('-0'))
  ).length
  return Math.min(MAX_QUESTIONS, askedIds.length + weak)
}

// 점수가 정확히 0(동점/반반)인 축 목록
export function getUncertainAxes(scores) {
  return AXES.filter((a) => (scores[a.key] || 0) === 0).map((a) => a.key)
}

function hashTie(seed, axisKey) {
  const str = `${axisKey}#${seed}#${axisKey}`
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  h ^= h >>> 16
  h = Math.imul(h, 0x85ebca6b)
  h ^= h >>> 13
  return (h >>> 0) % 2
}

// 4축 점수 → 유형 문자열.
// score === 0(동점)일 때 무조건 poles[0](ESTJ)으로 쏠리지 않도록 seed 기반 또는 무작위 균형 분기
export function deriveType(scores, options = {}) {
  const { seed, rng } = options
  return AXES.map((a) => {
    const s = scores[a.key] || 0
    if (s > 0) return a.poles[0]
    if (s < 0) return a.poles[1]
    if (seed !== undefined && seed !== null) {
      return a.poles[hashTie(seed, a.key)]
    }
    const rand = typeof rng === 'function' ? rng() : Math.random()
    return rand < 0.5 ? a.poles[0] : a.poles[1]
  }).join('')
}

// 축별 확신도 정규화:
// - score === 0 (동점/균형) → 0.50 (50%)
// - 명확한 답변 → 0.55 ~ 1.00 범위 (1문항 명확 선택 = 93%, 2문항 일관 선택 = 100%, 반반+명확 = 78%)
export function axisConfidence(scores, answers = []) {
  const out = {}
  for (const a of AXES) {
    const score = Math.abs(scores[a.key] || 0)
    const n = answers.filter((ans) => ans.axis === a.key).length || 1
    if (score === 0) {
      out[a.key] = 0.5
      continue
    }
    const rawRatio = Math.min(1, score / (n * CHOICE_CONFIDENCE))
    const span = n >= 2 ? 0.45 : 0.38
    out[a.key] = Number(Math.min(1, 0.55 + rawRatio * span).toFixed(3))
  }
  return out
}

// 양극 스펙트럼 바(E ◀━━●━━▶ I) 렌더링용 상세 메타
// position: 0 = 왼쪽 극(poles[0]) 100%, 50 = 정중앙(균형), 100 = 오른쪽 극(poles[1]) 100%
export function axisDetails(scores, answers = [], mbti = '') {
  const conf = axisConfidence(scores, answers)
  return AXES.map((a, idx) => {
    const score = scores[a.key] || 0
    const uncertain = score === 0
    const confidence = conf[a.key]
    const dominant = mbti?.[idx] || (score >= 0 ? a.poles[0] : a.poles[1])
    // confidence(0.5~1.0)를 중앙(50)에서 해당 극 방향(0 또는 100)으로 매핑
    const offset = uncertain ? 0 : (confidence - 0.5) * 100 // 0 ~ 50
    const position = uncertain ? 50 : score > 0 ? Math.max(4, 50 - offset) : Math.min(96, 50 + offset)
    return {
      key: a.key,
      poles: a.poles,
      score,
      confidence,
      pct: Math.round(confidence * 100),
      dominant,
      uncertain,
      position: Math.round(position),
    }
  })
}
