// 진단 엔진 — 12문항(축당 3문항) 4단계 뉘앙스 강도(1.0/0.55) + 문항 가중치 기반 정밀 양극 스펙트럼 계산

import { AXES, SKELETON, MAX_QUESTIONS, questionById } from './questions.js'

// 선택 강도 계수: 강한 선택(1.0) / 부드러운 선택(0.55) / 반반(0)
export const CHOICE_CONFIDENCE = 0.7
export const STRONG_INTENSITY = 1.0
export const LEAN_INTENSITY = 0.55

export function emptyScores() {
  return { EI: 0, SN: 0, TF: 0, JP: 0 }
}

export function applyAnswer(scores, axis, pole, confidence) {
  const { poles } = AXES.find((a) => a.key === axis)
  const sign = pole === poles[0] ? 1 : -1
  return { ...scores, [axis]: Number((scores[axis] + sign * confidence).toFixed(4)) }
}

// askedIds 기준 다음 질문. 12문항 순차 진행 후 null(진단 종료)
export function nextQuestion(askedIds, _scores) {
  if (askedIds.length >= MAX_QUESTIONS) return null
  const skeleton = SKELETON.find((q) => !askedIds.includes(q.id))
  if (skeleton) return skeleton
  return null
}

// 총 문항 수 (진행률 표시용)
export function estimateTotal(askedIds, _scores) {
  const skeletonLeft = SKELETON.filter((q) => !askedIds.includes(q.id)).length
  return Math.min(MAX_QUESTIONS, Math.max(SKELETON.length, askedIds.length + skeletonLeft))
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

// 4축 점수 → 유형 문자열 (동점 시 seed 기반 균형 분기)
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

// 축별 정밀 확신도 (0.50 균형, 비균형 시 0.52 ~ 0.96 범위):
// - 문항별 weight × 강도(1.0 / 0.55)의 실제 누적 비율 반영
// - 3문항 응답 조합에 따라 54% · 62% · 71% · 76% · 84% · 90% · 96% 등으로 자연스럽게 분화
export function axisConfidence(scores, answers = []) {
  const out = {}
  for (const a of AXES) {
    const score = Math.abs(scores[a.key] || 0)
    if (score === 0) {
      out[a.key] = 0.5
      continue
    }
    const axisAnswers = answers.filter((ans) => ans.axis === a.key)
    let maxPossible = 0
    if (axisAnswers.length > 0) {
      for (const ans of axisAnswers) {
        const q = ans.questionId ? questionById(ans.questionId) : null
        const w = q?.weight || 1.0
        maxPossible += w * CHOICE_CONFIDENCE
      }
    } else {
      // answers 없이 scores만 전달된 경우 (레거시/단위 테스트 호환)
      maxPossible = Math.max(CHOICE_CONFIDENCE, score)
    }
    const rawRatio = Math.min(1, score / Math.max(0.0001, maxPossible))
    // 비균형 축은 52% ~ 96% 구간으로 현실적으로 매핑
    const span = axisAnswers.length >= 3 ? 0.44 : axisAnswers.length === 2 ? 0.39 : 0.34
    const mapped = Math.max(0.52, Math.min(0.96, 0.52 + rawRatio * span))
    out[a.key] = Number(mapped.toFixed(3))
  }
  return out
}

// 양극 스펙트럼 바(E ◀━━●━━▶ I) 렌더링용 상세 메타
export function axisDetails(scores, answers = [], mbti = '') {
  const conf = axisConfidence(scores, answers)
  return AXES.map((a, idx) => {
    const score = scores[a.key] || 0
    const uncertain = score === 0
    const confidence = conf[a.key]
    const dominant = mbti?.[idx] || (score >= 0 ? a.poles[0] : a.poles[1])
    const offset = uncertain ? 0 : (confidence - 0.5) * 100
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
