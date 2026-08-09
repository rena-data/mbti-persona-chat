// 진단 엔진 — 설계서 §3, §4 (2026-08-08 변경: 2지선다 선택형)
// 점수: 축별 signed 누적. pole이 poles[0]이면 +confidence, poles[1]이면 -confidence (가중치 = confidence)
// 꼬리질문: 골격 4개 소진 후 |score|가 임계 미만인 축만 여분 풀에서 1개씩 추가, 총 상한 7개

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
  return { ...scores, [axis]: scores[axis] + sign * confidence }
}

// askedIds 기준 다음 질문. 없으면 null(진단 종료)
export function nextQuestion(askedIds, scores) {
  const skeleton = SKELETON.find((q) => !askedIds.includes(q.id))
  if (skeleton) return skeleton
  if (askedIds.length >= MAX_QUESTIONS) return null

  // 확신 낮은 축부터, 축당 1개까지만 추가 (여분 풀에서 안 쓴 것)
  const weak = AXES.filter((a) => Math.abs(scores[a.key]) < FOLLOWUP_THRESHOLD)
    .sort((a, b) => Math.abs(scores[a.key]) - Math.abs(scores[b.key]))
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
  if (skeletonLeft > 0) return askedIds.length + skeletonLeft // 골격 진행 중엔 4개 기준
  const weak = AXES.filter(
    (a) =>
      Math.abs(scores[a.key]) < FOLLOWUP_THRESHOLD &&
      !askedIds.some((id) => id.startsWith(a.key) && !id.endsWith('-0'))
  ).length
  return Math.min(MAX_QUESTIONS, askedIds.length + weak)
}

// 4축 점수 → 유형 문자열. score >= 0 → poles[0]
export function deriveType(scores) {
  return AXES.map((a) => (scores[a.key] >= 0 ? a.poles[0] : a.poles[1])).join('')
}

// 축별 확신도 0~1 (그 축에 답한 질문 수 대비 |누적점수|)
export function axisConfidence(scores, answers) {
  const out = {}
  for (const a of AXES) {
    const n = answers.filter((ans) => ans.axis === a.key).length || 1
    out[a.key] = Math.min(1, Math.abs(scores[a.key]) / n)
  }
  return out
}
