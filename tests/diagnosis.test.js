import { describe, it, expect } from 'vitest'
import {
  CHOICE_CONFIDENCE,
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

describe('진단 질문 데이터 무결성', () => {
  const allQuestions = [...SKELETON, ...Object.values(SPARE_POOL).flat()]

  it('골격 4문항과 여분 풀 8문항이 모두 2지선다이며 축의 양극과 일치한다', () => {
    expect(SKELETON).toHaveLength(4)
    expect(allQuestions).toHaveLength(12)
    for (const q of allQuestions) {
      const { poles } = AXES.find((a) => a.key === q.axis)
      expect(q.options).toHaveLength(2)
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

  it('questionById가 골격과 여분 풀 모두를 찾고 없는 ID는 undefined 반환', () => {
    expect(questionById('EI-0')?.axis).toBe('EI')
    expect(questionById('JP-2')?.axis).toBe('JP')
    expect(questionById('UNKNOWN-9')).toBeUndefined()
  })
})

describe('진단 엔진 흐름 & 질문 분기', () => {
  it('4축 모두 명확히 답하면 꼬리질문 없이 4문항으로 종료한다', () => {
    let scores = emptyScores()
    const asked = []
    const picks = [
      ['EI', 'E'],
      ['SN', 'N'],
      ['TF', 'F'],
      ['JP', 'P'],
    ]
    for (const [axis, pole] of picks) {
      const q = nextQuestion(asked, scores)
      expect(q.axis).toBe(axis)
      asked.push(q.id)
      scores = applyAnswer(scores, axis, pole, CHOICE_CONFIDENCE)
    }
    expect(nextQuestion(asked, scores)).toBeNull()
    expect(deriveType(scores)).toBe('ENFP')
  })

  it('반반(0점)으로 답한 축에만 여분 질문 1개를 추가한다', () => {
    let scores = emptyScores()
    const asked = []
    for (const [axis, pole] of [
      ['EI', 'I'],
      ['SN', 'N'],
      ['TF', null],
      ['JP', 'J'],
    ]) {
      const q = nextQuestion(asked, scores)
      asked.push(q.id)
      if (pole) scores = applyAnswer(scores, axis, pole, CHOICE_CONFIDENCE)
    }
    const follow = nextQuestion(asked, scores)
    expect(follow?.axis).toBe('TF')
    asked.push(follow.id)
    scores = applyAnswer(scores, 'TF', 'T', CHOICE_CONFIDENCE)
    expect(nextQuestion(asked, scores)).toBeNull()
    expect(deriveType(scores)).toBe('INTJ')
  })

  it('전부 반반으로 답해도 총 질문 상한(7개)을 넘지 않는다', () => {
    const scores = emptyScores()
    const asked = []
    let q
    while ((q = nextQuestion(asked, scores))) asked.push(q.id)
    expect(asked).toHaveLength(MAX_QUESTIONS)
  })

  it('estimateTotal이 골격 진행 중에는 4, 반반 발생 시 상한 이내로 동적 증가한다', () => {
    const scores = emptyScores()
    expect(estimateTotal(['EI-0'], scores)).toBe(4)
    expect(estimateTotal(['EI-0', 'SN-0', 'TF-0', 'JP-0'], scores)).toBe(MAX_QUESTIONS)
  })
})

describe('확신도 정규화 & 동점 편향 제거 & 양극 스펙트럼', () => {
  it('명확한 단일 응답은 85~100% 범위의 정규화된 확신도를 반환한다 (기존 70% 상한 해소)', () => {
    let scores = emptyScores()
    scores = applyAnswer(scores, 'EI', 'E', CHOICE_CONFIDENCE)
    const conf = axisConfidence(scores, [{ axis: 'EI', pole: 'E' }])
    expect(conf.EI).toBeGreaterThanOrEqual(0.85)
    expect(conf.EI).toBeLessThanOrEqual(1.0)
  })

  it('2문항 일관 응답은 100%(1.0) 확신도를 반환한다', () => {
    let scores = emptyScores()
    scores = applyAnswer(scores, 'SN', 'N', CHOICE_CONFIDENCE)
    scores = applyAnswer(scores, 'SN', 'N', CHOICE_CONFIDENCE)
    const conf = axisConfidence(scores, [
      { axis: 'SN', pole: 'N' },
      { axis: 'SN', pole: 'N' },
    ])
    expect(conf.SN).toBe(1)
  })

  it('반반 + 명확 1회 응답은 55~85% 사이의 중간 확신도를 반환한다', () => {
    let scores = emptyScores()
    scores = applyAnswer(scores, 'TF', 'F', CHOICE_CONFIDENCE)
    const conf = axisConfidence(scores, [
      { axis: 'TF', pole: null },
      { axis: 'TF', pole: 'F' },
    ])
    expect(conf.TF).toBeGreaterThan(0.55)
    expect(conf.TF).toBeLessThan(0.85)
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
    // 같은 시드는 결정론적 재현 가능
    expect(deriveType(scores, { seed: 'fixed-seed' })).toBe(deriveType(scores, { seed: 'fixed-seed' }))
  })

  it('rng 주입 시 score === 0 분기를 제어할 수 있다', () => {
    expect(deriveType(emptyScores(), { rng: () => 0.9 })).toBe('INFP')
    expect(deriveType(emptyScores(), { rng: () => 0.1 })).toBe('ESTJ')
  })

  it('axisDetails가 양극 스펙트럼 좌표를 정확히 계산한다 (좌극 < 50, 균형 = 50, 우극 > 50)', () => {
    let scores = emptyScores()
    scores = applyAnswer(scores, 'EI', 'E', CHOICE_CONFIDENCE) // poles[0] -> left (<50)
    scores = applyAnswer(scores, 'SN', 'N', CHOICE_CONFIDENCE) // poles[1] -> right (>50)
    // TF = 0 -> center (50)
    scores = applyAnswer(scores, 'JP', 'P', CHOICE_CONFIDENCE) // poles[1] -> right (>50)

    const details = axisDetails(scores, [
      { axis: 'EI', pole: 'E' },
      { axis: 'SN', pole: 'N' },
      { axis: 'JP', pole: 'P' },
    ], 'ENTP')

    const byKey = Object.fromEntries(details.map((d) => [d.key, d]))
    expect(byKey.EI.position).toBeLessThan(20)
    expect(byKey.EI.uncertain).toBe(false)
    expect(byKey.SN.position).toBeGreaterThan(80)
    expect(byKey.TF.position).toBe(50)
    expect(byKey.TF.uncertain).toBe(true)
    expect(byKey.JP.position).toBeGreaterThan(80)
  })
})
