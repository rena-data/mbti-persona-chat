import { describe, it, expect } from 'vitest'
import {
  CHOICE_CONFIDENCE,
  STRONG_INTENSITY,
  LEAN_INTENSITY,
  emptyScores,
  applyAnswer,
  nextQuestion,
  estimateTotal,
  deriveType,
  getUncertainAxes,
  axisConfidence,
  axisDetails,
} from '../src/lib/diagnosis.js'
import { AXES, SKELETON, SPARE_POOL, MAX_QUESTIONS, questionById } from '../src/lib/questions.js'
import { CHARACTER_META } from '../src/components/PersonaEmblem.jsx'
import { PERSONAS } from '../src/lib/personas.js'

describe('진단 질문 데이터 무결성 (12문항 균형)', () => {
  const allQuestions = [...SKELETON, ...Object.values(SPARE_POOL).flat()]

  it('축당 3문항 총 12문항이 모두 2지선다이며 양극과 일치하고 가중치를 가진다', () => {
    expect(SKELETON).toHaveLength(12)
    expect(allQuestions).toHaveLength(12)
    expect(MAX_QUESTIONS).toBe(12)
    for (const axis of AXES) {
      expect(SKELETON.filter((q) => q.axis === axis.key)).toHaveLength(3)
    }
    for (const q of allQuestions) {
      const { poles } = AXES.find((a) => a.key === q.axis)
      expect(q.options).toHaveLength(2)
      expect(q.weight).toBeGreaterThan(0.5)
      expect(q.options.map((o) => o.pole).sort()).toEqual([...poles].sort())
      for (const o of q.options) {
        expect(o.label.length).toBeGreaterThan(2)
        expect(o.react.length).toBeGreaterThan(2)
      }
    }
  })

  it('회귀 테스트: TF-0 선택지 해결책=T, 공감=F 매핑 유지', () => {
    const tf0 = questionById('TF-0')
    expect(tf0.options.find((o) => o.label.includes('해결책')).pole).toBe('T')
    expect(tf0.options.find((o) => o.label.includes('공감')).pole).toBe('F')
  })

  it('questionById가 12문항 모두를 찾고 없는 ID는 undefined 반환', () => {
    expect(questionById('EI-0')?.axis).toBe('EI')
    expect(questionById('JP-2')?.axis).toBe('JP')
    expect(questionById('UNKNOWN-9')).toBeUndefined()
  })

  it('16개 MBTI 유형 모두 고유 캐릭터 일러스트 메타(CHARACTER_META)를 가진다', () => {
    for (const t of Object.keys(PERSONAS)) {
      expect(CHARACTER_META[t]).toBeTruthy()
      expect(CHARACTER_META[t].hair).toBeTruthy()
      expect(CHARACTER_META[t].prop).toBeTruthy()
    }
  })
})

describe('진단 엔진 흐름 & 질문 분기', () => {
  it('12문항을 순차 진행하면 종료(null)하고 정확한 유형을 도출한다', () => {
    let scores = emptyScores()
    const asked = []
    const target = { EI: 'E', SN: 'N', TF: 'F', JP: 'P' }
    let q
    while ((q = nextQuestion(asked, scores))) {
      asked.push(q.id)
      scores = applyAnswer(scores, q.axis, target[q.axis], CHOICE_CONFIDENCE * q.weight)
    }
    expect(asked).toHaveLength(12)
    expect(nextQuestion(asked, scores)).toBeNull()
    expect(deriveType(scores)).toBe('ENFP')
  })

  it('전부 반반으로 답해도 총 질문 상한(12개)을 넘지 않는다', () => {
    const scores = emptyScores()
    const asked = []
    let q
    while ((q = nextQuestion(asked, scores))) asked.push(q.id)
    expect(asked).toHaveLength(MAX_QUESTIONS)
  })

  it('estimateTotal이 진행 중 항상 12문항 기준을 유지한다', () => {
    const scores = emptyScores()
    expect(estimateTotal(['EI-0'], scores)).toBe(12)
    expect(estimateTotal(['EI-0', 'SN-0', 'TF-0', 'JP-0'], scores)).toBe(12)
  })
})

describe('확신도 분화 & 동점 편향 제거 & 양극 스펙트럼', () => {
  it('축당 3문항에서 강도(확실히/약간/혼합)에 따라 4축 수치가 서로 다르게 분화된다', () => {
    let scores = emptyScores()
    const answers = []
    // EI: 3문항 모두 확실히 E -> 96%
    for (const id of ['EI-0', 'EI-1', 'EI-2']) {
      const w = questionById(id).weight
      scores = applyAnswer(scores, 'EI', 'E', CHOICE_CONFIDENCE * w * STRONG_INTENSITY)
      answers.push({ questionId: id, axis: 'EI', pole: 'E' })
    }
    // SN: 2문항 확실히 N + 1문항 약간 N -> ~89%
    for (const [id, inten] of [
      ['SN-0', STRONG_INTENSITY],
      ['SN-1', STRONG_INTENSITY],
      ['SN-2', LEAN_INTENSITY],
    ]) {
      const w = questionById(id).weight
      scores = applyAnswer(scores, 'SN', 'N', CHOICE_CONFIDENCE * w * inten)
      answers.push({ questionId: id, axis: 'SN', pole: 'N' })
    }
    // TF: 2문항 T + 1문항 F (혼합) -> ~67%
    for (const [id, pole] of [
      ['TF-0', 'T'],
      ['TF-1', 'T'],
      ['TF-2', 'F'],
    ]) {
      const w = questionById(id).weight
      scores = applyAnswer(scores, 'TF', pole, CHOICE_CONFIDENCE * w * STRONG_INTENSITY)
      answers.push({ questionId: id, axis: 'TF', pole })
    }
    // JP: 3문항 모두 약간 P -> ~75%
    for (const id of ['JP-0', 'JP-1', 'JP-2']) {
      const w = questionById(id).weight
      scores = applyAnswer(scores, 'JP', 'P', CHOICE_CONFIDENCE * w * LEAN_INTENSITY)
      answers.push({ questionId: id, axis: 'JP', pole: 'P' })
    }

    const details = axisDetails(scores, answers, 'ENTP')
    const pcts = details.map((d) => d.pct)
    expect(new Set(pcts).size).toBe(4) // 4축 모두 서로 다른 수치!
    expect(pcts[0]).toBeGreaterThan(pcts[1])
    expect(pcts[1]).toBeGreaterThan(pcts[3])
    expect(pcts[3]).toBeGreaterThan(pcts[2])
  })

  it('동점(score === 0) 축은 정확히 0.5(50%)와 uncertainAxes로 감지된다', () => {
    const scores = emptyScores()
    const conf = axisConfidence(scores, [])
    expect(conf).toEqual({ EI: 0.5, SN: 0.5, TF: 0.5, JP: 0.5 })
    expect(getUncertainAxes(scores)).toEqual(['EI', 'SN', 'TF', 'JP'])
  })

  it('score === 0 동점 시 무조건 ESTJ로 고정되지 않고 시드에 따라 균형 분기한다', () => {
    const scores = emptyScores()
    const types = new Set()
    for (let i = 0; i < 40; i++) {
      types.add(deriveType(scores, { seed: `session-${i}` }))
    }
    expect(types.size).toBeGreaterThan(4)
    expect(deriveType(scores, { seed: 'fixed-seed' })).toBe(deriveType(scores, { seed: 'fixed-seed' }))
  })

  it('rng 주입 시 score === 0 분기를 제어할 수 있다', () => {
    expect(deriveType(emptyScores(), { rng: () => 0.9 })).toBe('INFP')
    expect(deriveType(emptyScores(), { rng: () => 0.1 })).toBe('ESTJ')
  })

  it('axisDetails가 양극 스펙트럼 좌표를 정확히 계산한다 (좌극 < 50, 균형 = 50, 우극 > 50)', () => {
    let scores = emptyScores()
    scores = applyAnswer(scores, 'EI', 'E', CHOICE_CONFIDENCE)
    scores = applyAnswer(scores, 'SN', 'N', CHOICE_CONFIDENCE)
    scores = applyAnswer(scores, 'JP', 'P', CHOICE_CONFIDENCE)

    const details = axisDetails(
      scores,
      [
        { axis: 'EI', pole: 'E' },
        { axis: 'SN', pole: 'N' },
        { axis: 'JP', pole: 'P' },
      ],
      'ENTP'
    )

    const byKey = Object.fromEntries(details.map((d) => [d.key, d]))
    expect(byKey.EI.position).toBeLessThan(20)
    expect(byKey.EI.uncertain).toBe(false)
    expect(byKey.SN.position).toBeGreaterThan(80)
    expect(byKey.TF.position).toBe(50)
    expect(byKey.TF.uncertain).toBe(true)
    expect(byKey.JP.position).toBeGreaterThan(80)
  })
})
